// Master Interface Manager
// Version: 6.2.0 (Sync & Optimization)

window.UI = {
    version: "6.2.0",
    els: {},
    refreshInterval: null,
    activeCategory: 'infra',
    tooltipTimeout: null,

    // =========================================================================
    // 1. INICIALIZAÇÃO
    // =========================================================================
    init() {
        console.log(`%c[UI] Inicializando Master Interface v${this.version}`, "color: #c5a059; font-weight: bold;");

        // Inicializa elementos base
        this.injectStyles();
        this.createBossUI();
        this.createVeinsOverlay();
        this.setupZoomControls();
        // ADICIONE ESTA LINHA:
        if (window.InventoryPanel) window.InventoryPanel.init();
        // Mapeamento de Elementos da HUD
        this.els = {
            resSouls: document.getElementById('res-souls'),
            resWood: document.getElementById('res-wood'),
            resIron: document.getElementById('res-iron'),
            resMeat: document.getElementById('res-meat'),
            resPop: document.getElementById('res-pop'),
            uiDay: document.getElementById('ui-day'),
            cycleFill: document.getElementById('cycle-fill'),
            bottomBar: document.getElementById('bottom-bar'),
            hotbarGrid: document.getElementById('hotbar-grid'),
            tooltip: document.getElementById('ui-tooltip'),
            hpBar: document.getElementById('hud-hp-bar'),
            thirstBar: document.getElementById('hud-thirst-bar'),
            mantleNotif: document.getElementById('mantle-notif')
        };

        // Inicialização de Sub-Painéis
        if (window.InspectorPanel) window.InspectorPanel.init();
        if (window.ArchitectPanel) window.ArchitectPanel.init();
        if (window.OverseerPanel) window.OverseerPanel.init();
        if (window.TechTreePanel) window.TechTreePanel.init();
        if (window.MantlePanel) window.MantlePanel.init();
        if (window.CampaignPanel) window.CampaignPanel.init();

        this.createCategoryMenu();
        this.setupCommandButtons();
        this.renderCategoryItems(this.activeCategory);
        this.setupEventListeners();

        // Loop de Atualização (4 FPS para performance)
        if (this.refreshInterval) clearInterval(this.refreshInterval);
        this.refreshInterval = setInterval(() => this.updateLoop(), 250);

        console.log("[UI] Master Interface Pronta.");
    },

    // =========================================================================
    // 2. CRIAÇÃO DE ELEMENTOS (DOM)
    // =========================================================================
    createBossUI() {
        if (document.getElementById('boss-hud')) return;

        const bossDiv = document.createElement('div');
        bossDiv.id = 'boss-hud';
        bossDiv.innerHTML = `
            <div id="boss-name">NYXARA</div>
            <div class="boss-hp-bg">
                <div id="boss-hp-fill"></div>
            </div>
        `;
        document.body.appendChild(bossDiv);

        if (!document.getElementById('bell-tracker')) {
            const bellDiv = document.createElement('div');
            bellDiv.id = 'bell-tracker';
            bellDiv.innerHTML = `
                <span class="bell-icon" id="bell-0">🔔</span>
                <span class="bell-icon" id="bell-1">🔔</span>
                <span class="bell-icon" id="bell-2">🔔</span>
            `;
            document.body.appendChild(bellDiv);
        }
    },

    createVeinsOverlay() {
        if (document.getElementById('veins-overlay')) return;
        const div = document.createElement('div');
        div.id = 'veins-overlay';
        div.style.cssText = `position:fixed; inset:0; pointer-events:none; z-index:9000; opacity:0; transition:opacity 1.5s; background: radial-gradient(circle, transparent 40%, rgba(20,0,30,0.8) 100%);`;
        document.body.appendChild(div);
    },

    // =========================================================================
    // 3. ATUALIZAÇÃO (LOOP)
    // =========================================================================
    updateLoop() {
        const GS = window.GameState;
        if (!GS || !GS.resources) return;

        // 1. Recursos e Dia
        if (this.els.resSouls) this.els.resSouls.innerText = Math.floor(GS.resources.souls);
        if (this.els.resWood) this.els.resWood.innerText = Math.floor(GS.resources.wood);
        if (this.els.resIron) this.els.resIron.innerText = Math.floor(GS.resources.iron);
        if (this.els.resMeat) this.els.resMeat.innerText = Math.floor(GS.resources.meat);
        if (this.els.uiDay) this.els.uiDay.innerText = GS.stats.days + 1;
        if (this.els.cycleFill) this.els.cycleFill.style.width = `${GS.dayNight}%`;
        // 1. Recursos e Dia
        if (this.els.resSouls) this.els.resSouls.innerText = Math.floor(GS.resources.souls);
        if (this.els.resWood) this.els.resWood.innerText = Math.floor(GS.resources.wood);
        if (this.els.resIron) this.els.resIron.innerText = Math.floor(GS.resources.iron);
        if (this.els.resMeat) this.els.resMeat.innerText = Math.floor(GS.resources.meat);
        if (this.els.uiDay) this.els.uiDay.innerText = GS.stats.days + 1;
        if (this.els.cycleFill) this.els.cycleFill.style.width = `${GS.dayNight}%`;

        // 2. População
        if (this.els.resPop) {
            const cur = Math.floor(GS.resources.pop);
            const max = Math.floor(GS.resources.maxPop || 5);
            this.els.resPop.innerText = `${cur}/${max}`;
            this.els.resPop.style.color = cur >= max ? '#ff5555' : '#e0e0e0';
        }

        // 3. Status do Lorde
        if (GS.player) {
            const hpPct = Math.max(0, (GS.player.hp / GS.player.maxHp) * 100);
            if (this.els.hpBar) this.els.hpBar.style.width = `${hpPct}%`;

            const thirstPct = Math.max(0, Math.min(100, GS.soulThirst));
            if (this.els.thirstBar) {
                this.els.thirstBar.style.width = `${thirstPct}%`;
                this.updateThirstLabel(GS, thirstPct);
                this.updateVeinsEffect(thirstPct);
            }

        }
        this.updateSpellIcon();
        // 4. Hotbar e Boss
        this.updateHotbarVisuals();
        this.updateBossUI();
    },


    // O GameEngine chama isso quando o dia vira. Redirecionamos para o loop atual.
    updateLabels() {
        this.updateLoop();
    },
    updateSpellIcon() {
        const GS = window.GameState;
        const spellId = GS.activeSpellId;
        const iconEl = document.getElementById('hud-spell-icon');
        const cooldownEl = document.getElementById('hud-spell-cooldown');

        if (!iconEl) return;

        if (spellId && window.DB.spells[spellId]) {
            const spell = window.DB.spells[spellId];
            iconEl.innerText = spell.icon;
            iconEl.style.opacity = "1";

            // Lógica de Cooldown Visual (Barra subindo/descendo no ícone)
            if (GS.player && GS.player.magicCooldown > 0 && cooldownEl) {
                const maxCooldown = spell.cooldown;
                const pct = (GS.player.magicCooldown / maxCooldown) * 100;
                cooldownEl.style.height = `${pct}%`;
            } else if (cooldownEl) {
                cooldownEl.style.height = "0%";
            }
        } else {
            // Estado bloqueado/sem magia
            iconEl.innerText = "🔒";
            iconEl.style.opacity = "0.3";
            if (cooldownEl) cooldownEl.style.height = "0%";
        }
    },

    // Adicionar ao UIManager.js

    buyItem(itemId) {
        const GS = window.GameState;
        const item = window.DB.items[itemId];

        if (GS.checkCost(item.cost)) {
            GS.payCost(item.cost);
            if (!GS.inventory) GS.inventory = [];
            GS.inventory.push(itemId);
            window.Notify.show(`${item.name} adquirido!`, "success");
            window.AudioSystem.play('coin');
            this.switchInvTab('market'); // Atualiza a tela
        } else {
            window.Notify.show("Almas ou materiais insuficientes.", "error");
        }
    },
    //-------------------------------------------------------------------------
    // Equipa um item do inventário
    //-------------------------------------------------------------------------
    equipItem(itemId) {
        const GS = window.GameState;
        const item = window.DB.items[itemId];

        if (!GS.equipped) GS.equipped = {};

        // Se já tem um item no slot, devolve pra mochila
        const oldItem = GS.equipped[item.type];
        if (oldItem) GS.inventory.push(oldItem);

        // Remove o novo item da mochila e equipa
        GS.inventory = GS.inventory.filter(i => i !== itemId);
        GS.equipped[item.type] = itemId;

        window.Notify.show(`${item.name} equipado.`, "info");
        window.EquipmentSystem.recalculatePlayerStats(); // Aplica os bônus
        this.switchInvTab('items'); // Atualiza a tela
    },

    updateDebugStates() {
        let debugEl = document.getElementById('debug-campaign-state');
        if (!debugEl) {
            debugEl = document.createElement('div');
            debugEl.id = 'debug-campaign-state';
            debugEl.style.cssText = "position:fixed; bottom:10px; left:10px; font-size:10px; color:#0f0; background:rgba(0,0,0,0.7); padding:5px; pointer-events:none; z-index:10000;";
            document.body.appendChild(debugEl);
        }

        const GS = window.GameState;
        const CS = window.CampaignSystem;
        const currentMain = CS.mainStory.find(q => !CS.completedQuestIds.has(q.id));

        debugEl.innerHTML = `
        DEBUG SISTEMA:<br>
        LEGIAO: ${GS.brigadeName || 'N/A'}<br>
        MAPA: ${GS.mapType}<br>
        SAGA ATIVA: ${currentMain ? currentMain.id : 'NENHUMA'}<br>
        BOSS HP: ${GS.activeBoss ? GS.activeBoss.hp : 'OFF'}
    `;
    },

// =========================================================================
    // 10. RELATÓRIO DE EXPEDIÇÃO (O Painel Faltante)
    // =========================================================================
    showExpeditionReport(report) {
        // Remove relatório anterior se houver
        const oldModal = document.getElementById('expedition-report-modal');
        if (oldModal) oldModal.remove();

        const div = document.createElement('div');
        div.id = 'expedition-report-modal';
        div.className = 'modal-overlay active';
        div.style.zIndex = "6000"; // Acima de tudo
        
        // Cores baseadas no sucesso
        const titleColor = report.success ? '#4caf50' : '#f44336';
        const titleText = report.success ? "VITÓRIA NAS SOMBRAS" : "FRACASSO DA LEGIÃO";

        // HTML dos Recursos (Loot)
        let lootHtml = '';
        if (report.loot && Object.keys(report.loot).length > 0) {
            lootHtml = `<div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin: 20px 0;">`;
            for (let res in report.loot) {
                const icon = this.resourceIcons[res] || '📦'; // Usa o mapa de ícones do InspectorPanel se disponível ou fallback
                const amount = report.loot[res];
                if (amount > 0) {
                    lootHtml += `
                        <div style="background:rgba(255,255,255,0.05); padding:10px; border:1px solid #333; display:flex; justify-content:space-between; align-items:center;">
                            <span>${icon} ${res.toUpperCase()}</span>
                            <span style="color:#ffd700; font-weight:bold;">+${amount}</span>
                        </div>
                    `;
                }
            }
            lootHtml += `</div>`;
        } else {
            lootHtml = `<div style="color:#666; font-style:italic; padding:20px; text-align:center;">Nenhum espólio recuperado.</div>`;
        }

        // HTML das Baixas (Mortes)
        let casualtyHtml = '';
        if (report.casualties && report.casualties.length > 0) {
            casualtyHtml = `<div style="margin-top:15px; border-top:1px solid #550000; padding-top:10px;">
                <div style="color:#f44336; font-size:0.8rem; margin-bottom:5px;">BAIXAS DA LEGIÃO:</div>
                <div style="display:flex; gap:5px; flex-wrap:wrap;">`;
            
            report.casualties.forEach(name => {
                casualtyHtml += `<span style="background:#330000; color:#ff8888; padding:2px 6px; font-size:0.7rem; border:1px solid #550000;">† ${name}</span>`;
            });
            casualtyHtml += `</div></div>`;
        }

        div.innerHTML = `
            <div style="width: 500px; background: #0b0b0d; border: 2px solid ${titleColor}; padding: 30px; box-shadow: 0 0 50px rgba(0,0,0,0.8); font-family: 'Cinzel', serif; text-align: center;">
                <h2 style="color: ${titleColor}; margin: 0 0 10px 0; letter-spacing: 3px; font-size: 1.8rem;">${titleText}</h2>
                <div style="color: #888; font-size: 0.9rem; margin-bottom: 20px;">${report.riftName}</div>
                
                <div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 4px; text-align: left;">
                    <div style="color: #c5a059; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #333; padding-bottom: 5px;">Espólios de Guerra</div>
                    ${lootHtml}
                </div>

                ${casualtyHtml}

                <button class="btn-gothic" style="width: 100%; margin-top: 25px; padding: 15px; font-size: 1rem; cursor: pointer; background: #1a1a1a; color: #fff; border: 1px solid #444;" onclick="document.getElementById('expedition-report-modal').remove()">
                    REIVINDICAR
                </button>
            </div>
        `;

        document.body.appendChild(div);
        if (window.AudioSystem) window.AudioSystem.play(report.success ? 'victory' : 'error');
    },
    
    
    updateThirstLabel(GS, thirstPct) {
        let thirstLabel = document.getElementById('thirst-state-label');
        if (!thirstLabel) {
            thirstLabel = document.createElement('div');
            thirstLabel.id = 'thirst-state-label';
            thirstLabel.style.cssText = "position:absolute; top:-18px; left:0; font-size:0.6rem; letter-spacing:1px; font-weight:bold;";
            this.els.thirstBar.parentElement.appendChild(thirstLabel);
        }

        const state = GS.activeThirstState || "ESTÁVEL";
        thirstLabel.innerText = `ESTADO: ${state}`;

        if (state === "FLUXO") thirstLabel.style.color = "#00e5ff";
        else if (state === "FARDO") thirstLabel.style.color = "#ff9100";
        else if (state === "CRÍTICA") thirstLabel.style.color = "#ff1744";
        else thirstLabel.style.color = "#aaa";
    },

    updateBossUI() {
        const GS = window.GameState;
        const bossHud = document.getElementById('boss-hud');
        if (!bossHud) return;

        // 1. Barra de Vida do Boss
        if (GS.activeBoss && GS.activeBoss.hp > 0) {
            bossHud.style.display = 'flex';
            const pct = Math.max(0, (GS.activeBoss.hp / GS.activeBoss.maxHp) * 100);
            const fill = document.getElementById('boss-hp-fill');
            const nameLabel = document.getElementById('boss-name');
            if (fill) fill.style.width = `${pct}%`;
            if (nameLabel) nameLabel.innerText = GS.activeBoss.name.toUpperCase();
        } else {
            bossHud.style.display = 'none';
        }

        // 2. Sinos de Quest
        if (GS.questData) {
            for (let i = 0; i < 3; i++) {
                const bell = document.getElementById(`bell-${i}`);
                if (bell) {
                    const isRung = i < GS.questData.bellsRung;
                    bell.style.opacity = isRung ? "1" : "0.2";
                    bell.style.filter = isRung ? "grayscale(0)" : "grayscale(1)";
                    if (isRung) bell.classList.add('active');
                }
            }
        }
    },

    // =========================================================================
    // 4. OUTROS SISTEMAS 
    // =========================================================================
    setupEventListeners() {
        if (!window.EventBus) return;
        window.EventBus.on('resource_change', () => this.updateLoop());
        window.EventBus.on('storage_updated', () => this.updateLoop());
        window.EventBus.on('database_updated', () => {
            this.createCategoryMenu();
            this.renderCategoryItems(this.activeCategory);
        });
        window.EventBus.on('game_loaded', () => {
            this.updateLoop();
            this.renderCategoryItems(this.activeCategory);
            this.hideLoading();
        });
    },

updateHotbarVisuals() {
        // CORREÇÃO: Define o grid usando a referência armazenada na inicialização
        const grid = this.els.hotbarGrid; 
        
        // Segurança: Se o grid ainda não existe (UI carregando), sai sem erro
        if (!grid) return;

        const GS = window.GameState;
        
        // Varre os botões já existentes no DOM
        const slots = grid.querySelectorAll('.slot');
        slots.forEach(slot => {
            const key = slot.dataset.key;
            // Procura no DB (pode ser prédio ou servo)
            const item = window.DB.buildings[key] || window.DB.servants[key];
            
            if (item && item.cost) {
                // Checa custo silenciosamente (sem notificação)
                // Se pode pagar, remove o visual "cinza". Se não, adiciona.
                if (GS.checkCost(item.cost)) {
                    slot.classList.remove('too-expensive');
                } else {
                    slot.classList.add('too-expensive');
                }
            }
        });
    },

    updateVeinsEffect(thirst) {
        const overlay = document.getElementById('veins-overlay');
        if (overlay) overlay.style.opacity = thirst > 70 ? (thirst - 70) / 30 : 0;
    },

    injectStyles() {
        if (document.getElementById('ui-master-styles')) return;
        const style = document.createElement('style');
        style.id = 'ui-master-styles';
        style.innerHTML = `
            .slot.too-expensive { opacity: 0.3; filter: grayscale(100%); cursor: not-allowed; border-color: #5d1818; }
            .slot.active { border-color: #fff !important; box-shadow: 0 0 15px #c5a059 !important; }
            
            #boss-hud {
                position: fixed; top: 30px; left: 50%; transform: translateX(-50%);
                width: 600px; display: none; flex-direction: column; align-items: center;
                z-index: 2000; pointer-events: none;
            }
            #boss-name { font-family: 'Cinzel', serif; color: #fff; text-shadow: 0 0 10px #ff00ff; margin-bottom: 8px; letter-spacing: 3px; }
            .boss-hp-bg { width: 100%; height: 12px; background: rgba(0,0,0,0.8); border: 1px solid #5d1818; }
            #boss-hp-fill { height: 100%; background: linear-gradient(90deg, #5d1818, #ff00ff); transition: width 0.3s; }

            #bell-tracker { position: fixed; top: 120px; left: 20px; display: flex; gap: 10px; z-index: 1000; }
            .bell-icon { font-size: 1.5rem; transition: 0.5s; }
            .bell-icon.active { text-shadow: 0 0 10px #a020f0; }
        `;
        document.head.appendChild(style);
    },


    // =========================================================================
    // 5. NAVEGAÇÃO E CENAS
    // =========================================================================
    switchScene(sceneId) {
        console.log(`[UI] Trocando para cena: ${sceneId}`);
        document.querySelectorAll('.ui-layer, .scene').forEach(layer => {
            layer.classList.add('hidden');
            layer.classList.remove('active');
        });

        const target = document.getElementById(sceneId);
        if (target) {
            target.classList.remove('hidden');
            target.classList.add('active');
        }
    },

    // =========================================================================
    // 6. GRIMÓRIO (MENUS DE CONSTRUÇÃO E SPAWN)
    // =========================================================================
    // Localize no seu UIManager.js
    createCategoryMenu() {
        const tabsContainer = document.getElementById('cat-tabs');
        if (!tabsContainer) return;
        tabsContainer.innerHTML = '';

        const categories = window.DB.categories;

        for (let key in categories) {
            const btn = document.createElement('button');
            // Adicionamos classes vitais
            btn.className = `cat-btn ui-interactive ${this.activeCategory === key ? 'active' : ''}`;
            btn.innerHTML = `<span>${categories[key].icon}</span>`;
            btn.setAttribute('data-label', categories[key].label.toUpperCase());

            // --- CHAMADA DE CLICK COM DEBUG ---
            btn.onclick = (e) => {
                // Evita que o clique passe para o mapa de fundo
                e.preventDefault();
                e.stopPropagation();

                console.log(`%c[UI CLICK] Categoria detectada: ${key}`, "background: #c5a059; color: #000; font-weight: bold;");

                // 1. Atualiza a categoria ativa
                this.activeCategory = key;

                // 2. Renderiza os itens (construções/unidades)
                this.renderCategoryItems(key);

                // 3. Limpa visual dos botões e ativa o novo
                document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Som de feedback
                if (window.AudioSystem) window.AudioSystem.play('click');
            };

            tabsContainer.appendChild(btn);
        }
    },

    // =========================================================================
    // 3. VERIFICAÇÃO DO setupCommandButtons()
    // =========================================================================
    // src/ui/UIManager.js

    setupCommandButtons() {
        const container = document.querySelector('.command-buttons');
        if (!container) return;

        // Limpa antes de recriar para evitar duplicatas
        container.innerHTML = '';

        // Definição dos botões para facilitar a manutenção
        const buttons = [
            {
                label: "🎒 INV",
                action: "window.UI.toggleInventory()",
                color: ""
            },
            {
                label: "📜 SERVOS",
                action: "window.OverseerPanel ? window.OverseerPanel.toggle() : console.error('OverseerPanel não carregado!')",
                id: "btn-overseer",
                color: ""
            },
            {
                label: "🔮 FORJA",
                action: "window.TechTreePanel ? window.TechTreePanel.toggle() : console.error('TechTreePanel não carregado!')",
                color: "color:#4db6ac;"
            },
            {
                label: "⚙️ ARQUITETO",
                action: "window.ArchitectPanel ? window.ArchitectPanel.toggle() : console.error('ArchitectPanel não carregado!')",
                color: "",
                specialClass: "special"
            }
        ];

        buttons.forEach(btn => {
            const div = document.createElement('div');
            div.className = `cmd-btn ${btn.specialClass || ''} ui-interactive`; // Força classe interativa
            div.innerHTML = btn.label;
            if (btn.id) div.id = btn.id;
            if (btn.color) div.style.cssText = btn.color;

            // Adiciona o evento de clique via JS puro (mais seguro que string onclick)
            div.onclick = (e) => {
                e.stopPropagation(); // Impede que o clique passe para o mapa
                if (window.AudioSystem) window.AudioSystem.play('click');

                // Executa a função como código
                try {
                    new Function(btn.action)();
                } catch (err) {
                    console.error("[UI] Erro ao clicar no botão:", btn.label, err);
                }
            };

            container.appendChild(div);
        });

        console.log("[UI] Botões de Comando renderizados.");
    },

    renderCategoryItems(category) {
        const grid = this.els.hotbarGrid;
        if (!grid) return;

        const GS = window.GameState;
        const DB = window.DB;

        // Limpa o grid antes de renderizar
        grid.innerHTML = '';
        this.activeCategory = category;

        console.log(`[UI] Renderizando Categoria: ${category.toUpperCase()}`);

        let items = [];

        // 1. FILTRAGEM: Busca Construções desbloqueadas
        for (let key in DB.buildings) {
            const b = DB.buildings[key];
            if (b.cat === category && (GS.unlocked.includes(key) || key.startsWith('custom_'))) {
                items.push({ key, data: b, type: 'build' });
            }
        }

        // 2. FILTRAGEM: Busca Servos desbloqueados (excluindo hero/enemy)
        for (let key in DB.servants) {
            const s = DB.servants[key];
            if (s.cat === category && s.role !== 'enemy' && s.role !== 'hero' && (GS.unlocked.includes(key) || key.startsWith('custom_'))) {
                items.push({ key, data: s, type: 'spawn' });
            }
        }

        // 3. RENDERIZAÇÃO DOS SLOTS
        items.forEach(item => {
            const slot = document.createElement('div');
            slot.className = 'slot ui-interactive';
            slot.dataset.key = item.key;

            // --- LÓGICA DE FEEDBACK VISUAL ---

            // A. Verifica se pode pagar (Custo em tempo real)
            const canAfford = GS.checkCost(item.data.cost);
            if (!canAfford) {
                slot.classList.add('too-expensive');
            }

            // B. Lógica de "Novo Item" (Glow Dourado)
            // Se o item foi desbloqueado nos últimos 2 minutos ou está marcado como novo
            if (GS.newlyUnlocked && GS.newlyUnlocked.includes(item.key)) {
                slot.classList.add('new-unlock-glow');
            }

            // C. Conteúdo Visual (Sprite ou Ícone)
            const spriteKey = item.data.spriteId;
            if (spriteKey && window.Boot && window.Boot.manifest[spriteKey]) {
                slot.innerHTML = `<img src="${window.Boot.manifest[spriteKey]}" class="pixel-art" style="width:100%; height:100%; object-fit:contain;">`;
            } else {
                slot.innerHTML = `<span style="font-size:1.5rem;">${item.data.icon || '?'}</span>`;
            }

            // --- EVENTOS INTERATIVOS ---

            // Ao clicar: Seleciona para construir/invocar
            slot.onclick = () => {
                // O 'true' força o GameState a mostrar a mensagem exata do que falta
                if (!GS.checkCost(item.data.cost, true)) {
                    if (window.AudioSystem) window.AudioSystem.play('error');
                    return; // Para aqui se não tiver recurso
                }

                // 2. Se passou, executa a ação
                if (window.AudioSystem) window.AudioSystem.play('click');

                // Remove seleção visual dos outros
                document.querySelectorAll('.slot').forEach(s => s.classList.remove('active'));
                slot.classList.add('active');

                if (item.type === 'build') {
                    window.InputSystem.setBuildMode(item.key);
                    window.Notify.show(`Projetando ${item.data.name.toUpperCase()}...`, "info");
                } else {
                    window.InputSystem.setSpawnMode(item.key);
                    window.Notify.show(`Preparando invocação...`, "info");
                }
            };

            // Tooltip detalhado
            slot.onmouseenter = (e) => this.showTooltip(item.data, e);
            slot.onmouseleave = () => this.hideTooltip();

            grid.appendChild(slot);
        });

        // Se a categoria estiver vazia (ex: no início do jogo)
        if (items.length === 0) {
            grid.innerHTML = `<div style="color:#444; font-size:0.7rem; text-align:center; width:100%; padding-top:20px; font-style:italic;">Nenhum conhecimento ancorado nesta categoria ainda.</div>`;
        }
    },


// ---
setupZoomControls() {
        if (document.getElementById('zoom-controls')) return;

        // Injeta o CSS específico para o Necro
        const style = document.createElement('style');
        style.innerHTML = `
            #zoom-controls {
                position: fixed; right: 20px; bottom: 220px;
                display: flex; flex-direction: column; gap: 8px; z-index: 5500;
                background: rgba(0,0,0,0.6); padding: 10px; border-radius: 4px;
                border: 1px solid rgba(197, 160, 89, 0.3);
            }
            .zoom-btn {
                width: 35px; height: 35px; background: #0a0a0c;
                border: 1px solid #c5a059; color: #c5a059;
                font-family: 'Cinzel', serif; font-size: 1.2rem;
                cursor: pointer; transition: 0.2s;
            }
            .zoom-btn:hover { background: #c5a059; color: #000; }
            #zoom-val-text {
                color: #fff; font-size: 10px; text-align: center;
                font-family: monospace; margin-bottom: 5px;
            }
        `;
        document.head.appendChild(style);

        // Cria a estrutura HTML
        const div = document.createElement('div');
        div.id = 'zoom-controls';
        div.className = 'ui-interactive'; 
        div.innerHTML = `
            <div id="zoom-val-text">Zoom</div>
            <button class="zoom-btn" onclick="window.UI.applyZoom(window.GameState.camera.zoom + 0.1)">+</button>
            <button class="zoom-btn" onclick="window.UI.applyZoom(window.GameState.camera.zoom - 0.1)">-</button>
        `;
        document.body.appendChild(div);

        // Comando via Console
        window.setZoom = (val) => this.applyZoom(val);
        window.getZoom = () => window.GameState.camera.zoom.toFixed(2);
        
        // Aplica o zoom inicial (por exemplo, 0.80 para começar equilibrado)
        this.applyZoom(window.GameState.camera.zoom || 0.80);
    },

    applyZoom(value) {
        const GS = window.GameState;
        if (!GS) return;

        // RESTRICÃO SOLICITADA: Min 0.40 | Max 1.80
        const minZ = 0.80;
        const maxZ = 1.80;

        // Clamp: impede que passe dos limites
        GS.camera.zoom = Math.max(minZ, Math.min(maxZ, value));

        // Atualiza o display visual
        const txt = document.getElementById('zoom-val-text');
        if (txt) txt.innerText = GS.camera.zoom.toFixed(2) + "x";

        console.log(`%c[Camera] Zoom ajustado para: ${GS.camera.zoom.toFixed(2)}`, "color: #4db6ac");
    },

    changeZoom(delta) {
        const GS = window.GameState;
        this.applyZoom(GS.camera.zoom + delta);
    },

    applyZoom(value) {
        const GS = window.GameState;
        
        // LIMITADORES (Min e Max)
        const minZoom = 0.3; // Bem longe
        const maxZoom = 2.5; // Bem perto
        
        // Clamp: Garante que fique entre o min e max
        GS.camera.zoom = Math.max(minZoom, Math.min(maxZoom, value));

        // Atualiza o texto na UI
        const display = document.getElementById('zoom-display');
        if (display) {
            display.innerText = `ZOOM: ${GS.camera.zoom.toFixed(1)}`;
        }

        console.log(`[Camera] Zoom ajustado para: ${GS.camera.zoom.toFixed(2)}`);
    },

    // =========================================================================
    // 7. INSPEÇÃO E TOOLTIPS
    // =========================================================================
    showInspection(entity) {
        if (window.InspectorPanel) window.InspectorPanel.show(entity);
    },

    hideInspection() {
        if (window.InspectorPanel) window.InspectorPanel.hide();
        if (window.GameState) window.GameState.selectedEntities = [];
    },

    closeAllPanels() {
        if (window.InventoryPanel) window.InventoryPanel.hide();
        if (window.MantlePanel) window.MantlePanel.hide();
        if (window.TechTreePanel) window.TechTreePanel.hide();
        if (window.ArchitectPanel) window.ArchitectPanel.hide();
        if (window.OverseerPanel) window.OverseerPanel.hide();
    },
    showTooltip(item, event) {
        const tt = this.els.tooltip;
        if (!tt || !item) return;

        // DEBUG: Abra o console (F12) e veja se os dados aparecem aqui
        console.log("Dados recebidos pelo Tooltip:", item);

        // 1. Extração de dados com "Fallbacks" (valores padrão caso falte algo)
        const name = item.name || "Item sem Nome";
        const desc = item.desc || "Sem descrição disponível.";

        // 2. Construção do HTML de Custos
        let costHtml = '';
        if (item.cost) {
            Object.entries(item.cost).forEach(([resource, amount]) => {
                const has = window.GameState.resources[resource] || 0;
                const canAfford = has >= amount;
                const color = canAfford ? '#81c784' : '#e57373'; // Verde ou Vermelho

                costHtml += `
                <div style="color:${color}; font-size:0.7rem; border:1px solid rgba(255,255,255,0.1); padding:2px 4px; background:rgba(0,0,0,0.3);">
                    ${resource.toUpperCase()}: ${amount}
                </div>
            `;
            });
        }

        // 3. Injeção do Conteúdo no HTML
        tt.innerHTML = `
        <div style="min-width: 200px;">
            <div style="color: #c5a059; font-weight: bold; border-bottom: 1px solid #5c4d30; margin-bottom: 6px; padding-bottom: 2px; font-family: 'Cinzel', serif; font-size: 0.9rem;">
                ${name.toUpperCase()}
            </div>
            <div style="font-size: 0.8rem; color: #aaa; margin-bottom: 10px; font-family: 'Roboto Condensed', sans-serif; font-style: italic; line-height: 1.2;">
                ${desc}
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
                ${costHtml}
            </div>
        </div>
    `;

        // 4. Exibição e Posicionamento
        tt.style.display = 'block';

        const scale = 0.75;
        let x = (event.clientX / scale) + 20;
        let y = (event.clientY / scale) - 40;

        // Prevenção: Não deixa o tooltip sair para fora da tela no lado direito
        if (x > (window.innerWidth / scale) - 220) {
            x = (event.clientX / scale) - 230;
        }

        tt.style.left = `${x}px`;
        tt.style.top = `${y}px`;
    },

    hideTooltip() {
        if (this.els.tooltip) this.els.tooltip.style.display = 'none';
    },

    // =========================================================================
    // 8. MODAIS E SANDBOX
    // =========================================================================
    showLoading(text = "Invocando Realidade...") {
        let loader = document.getElementById('loading-overlay');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'loading-overlay';
            loader.style.cssText = `position:fixed; inset:0; background:#000; z-index:99999; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#c5a059; font-family:'Cinzel'; transition:opacity 1s;`;
            loader.innerHTML = `<div style="font-size:2.5rem; letter-spacing:10px; margin-bottom:20px;">NECRO</div><div id="loading-msg" style="font-size:0.9rem; color:#666;">${text}</div>`;
            document.body.appendChild(loader);
        }
        loader.style.display = 'flex';
        loader.style.opacity = '1';
    },

    hideLoading() {
        const loader = document.getElementById('loading-overlay');
        if (loader) {
            loader.style.opacity = '0';
            setTimeout(() => loader.style.display = 'none', 1000);
        }
    },
    // =========================================================================
    // 2. ATUALIZAÇÃO DO MÉTODO toggleInventory()
    // =========================================================================
    /**
     * @description Abre o novo Cofre da Legião e Mercado (v2.0)
     */
    toggleInventory() {
        // Verifica se o objeto existe
        if (window.InventoryPanel) {
            window.InventoryPanel.toggle();
        } else {
            console.error("[UI] InventoryPanel não carregado. Certifique-se de incluir InventoryPanel.js no seu index.html");
            // Fallback para não travar o jogo
            window.Notify.show("ERRO: Grimório de Itens não sincronizado.", "error");
        }
    },

    // =========================================================================
    // 3. RENDERIZAÇÃO DE LISTAS (MERCADO E MOCHILA)
    // =========================================================================

    renderMarketList() {
        let html = '';
        for (let id in window.DB.items) {
            const item = window.DB.items[id];
            html += `
            <div class="market-item-row" onclick="window.UI.buyItem('${id}')">
                <span class="item-icon-small">${item.icon}</span>
                <div class="item-text">
                    <div class="item-n">${item.name.toUpperCase()}</div>
                    <div class="item-p">${this.formatCost(item.cost)}</div>
                </div>
            </div>
        `;
        }
        return html;
    },

    renderBackpackGrid() {
        const GS = window.GameState;
        let html = '';
        // Garante 24 slots fixos
        for (let i = 0; i < 24; i++) {
            const itemId = GS.inventory[i];
            if (itemId) {
                const item = window.DB.items[itemId];
                html += `<div class="grid-slot" onclick="window.UI.handleBackpackClick('${itemId}')">${item.icon}</div>`;
            } else {
                html += `<div class="grid-slot"></div>`;
            }
        }
        return html;
    },

    formatCost(cost) {
        let html = '';
        const icons = { souls: '👻', iron: '⛓️', bone: '🦴' };
        for (let r in cost) {
            html += `<span>${icons[r] || ''}${cost[r]} </span>`;
        }
        return html;
    },

    getEquipIcon(slot) {
        const GS = window.GameState;
        const itemId = GS.equipped ? GS.equipped[slot] : null;
        return itemId ? window.DB.items[itemId].icon : '';
    },

    renderMarketList() {
        let html = '';
        for (let id in window.DB.items) {
            const item = window.DB.items[id];
            html += `
                <div class="market-item-row" onclick="window.UI.buyItem('${id}')">
                    <span class="item-icon-small">${item.icon}</span>
                    <div class="item-text">
                        <div class="item-n">${item.name}</div>
                        <div class="item-p">${this.formatCost(item.cost)}</div>
                    </div>
                </div>
            `;
        }
        return html;
    },

    renderBackpackGrid() {
        const GS = window.GameState;
        let html = '';
        // Criamos 24 slots (4x6) para parecer um grid real
        for (let i = 0; i < 24; i++) {
            const itemId = GS.inventory[i];
            if (itemId) {
                const item = window.DB.items[itemId];
                html += `<div class="grid-slot filled" onclick="window.UI.handleBackpackClick('${itemId}', ${i})">${item.icon}</div>`;
            } else {
                html += `<div class="grid-slot"></div>`;
            }
        }
        return html;
    },

    getEquipIcon(slot) {
        const GS = window.GameState;
        const itemId = GS.equipped?.[slot];
        return itemId ? window.DB.items[itemId].icon : '';
    },

    switchInvTab(tab) {
        const content = document.getElementById('inv-content-main');
        const GS = window.GameState;

        if (tab === 'items') {
            this.renderLordeProfile(content, GS);
        } else {
            this.renderMarket(content, GS);
        }

        // Atualiza botões ativos
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.innerText.toLowerCase().includes(tab));
        });
    },

    // --- SUB-TELA: PERFIL E EQUIPAMENTO ---
    renderLordeProfile(container, GS) {
        container.innerHTML = `
            <div class="lord-inv-layout">
                <div class="lord-stats-panel">
                    <div class="lord-preview">
                        <img src="assets/sprites/hero/hero_idle.png" class="pixel-art">
                    </div>
                    <div class="stats-list">
                        <div>Dano: <b style="color:#ff5555">${GS.player.damage}</b></div>
                        <div>Velocidade: <b style="color:#29b6f6">${GS.player.speed.toFixed(1)}</b></div>
                        <div>Carga: <b style="color:#c5a059">${GS.player.carryCapacity}</b></div>
                    </div>
                </div>

                <div class="equipment-grid">
                    <h4>EQUIPAMENTO ATIVO</h4>
                    <div class="equip-slots">
                        <div class="slot-item" title="Arma">${GS.equipped?.weapon ? window.DB.items[GS.equipped.weapon].icon : '🗡️'}</div>
                        <div class="slot-item" title="Manto">${GS.activeMantle ? '🧥' : '❔'}</div>
                        <div class="slot-item" title="Relíquia">${GS.equipped?.relic ? '📿' : '💍'}</div>
                    </div>
                    
                    <h4>MOCHILA (LOOT)</h4>
                    <div id="backpack-grid" class="loot-grid">
                        ${this.renderBackpack(GS)}
                    </div>
                </div>
            </div>
        `;
    },

    // --- SUB-TELA: MERCADO ---
    renderMarket(container, GS) {
        let itemsHtml = '';
        for (let id in window.DB.items) {
            const item = window.DB.items[id];
            itemsHtml += `
                <div class="market-card">
                    <div class="item-icon">${item.icon}</div>
                    <div class="item-info">
                        <b>${item.name}</b>
                        <p>${item.desc}</p>
                        <div class="price-tag">${this.formatCost(item.cost)}</div>
                    </div>
                    <button class="buy-btn" onclick="window.UI.buyItem('${id}')">ADQUIRIR</button>
                </div>
            `;
        }
        container.innerHTML = `<div class="market-grid">${itemsHtml}</div>`;
    },

    renderBackpack(GS) {
        if (!GS.inventory || GS.inventory.length === 0) return '<div class="empty">Vazio</div>';
        return GS.inventory.map(itemId => `
            <div class="slot-item loot" onclick="window.UI.equipItem('${itemId}')">
                ${window.DB.items[itemId].icon}
            </div>
        `).join('');
    },

    toggleSandbox() {
        if (window.ArchitectPanel) window.ArchitectPanel.toggle();
    },

    // =========================================================================
    // 9. LÓRDE & EQUIPAMENTOS
    // =========================================================================

    // --- NOVA ESTÉTICA DE CUSTO ---
    formatCost(cost) {
        let html = '';
        for (let res in cost) {
            const icons = { souls: '👻', iron: '⛓️', bone: '🦴', meat: '🥩', essence_pure: '✨' };
            html += `<span style="margin-right:8px;">${icons[res] || ''}${cost[res]}</span>`;
        }
        return html;
    },


    // Adicionar ao UIManager.js

    handleBackpackClick(itemId, index) {
        // Se clicar em um item da mochila, abre uma pequena confirmação: Equipar ou Vender?
        const item = window.DB.items[itemId];
        if (confirm(`Deseja EQUIPAR ${item.name} ou VENDER por ${this.formatCost(item.sell)}?`)) {
            this.equipItem(itemId);
        } else {
            this.sellItem(itemId);
        }
    },
    //-------------------------------------------------------------------------
    // Vende um item do inventário
    //-------------------------------------------------------------------------

    sellItem(itemId) {
        const GS = window.GameState;
        const item = window.DB.items[itemId];

        if (item.sell) {
            // Remove da mochila
            GS.inventory = GS.inventory.filter(i => i !== itemId);
            // Adiciona recursos de volta
            for (let res in item.sell) {
                GS.addResource(res, item.sell[res]);
            }
            window.Notify.show(`${item.name} vendido!`, "info");
            window.AudioSystem.play('coin');
            this.toggleInventory(); // Refresh
            this.toggleInventory();
        }
    },
    // --- RENDERIZAÇÃO DA ABA LORDE & EQUIPES ---
    renderLordeProfile(container, GS) {
        const slots = ['weapon', 'armor', 'relic', 'boots'];

        let slotsHtml = slots.map(slot => {
            const itemId = GS.equipped?.[slot];
            const item = window.DB.items[itemId];
            return `
                <div class="equip-slot-box" onclick="window.UI.unequipItem('${slot}')">
                    <div class="slot-label">${slot.toUpperCase()}</div>
                    <div class="slot-icon">${item ? item.icon : '∅'}</div>
                    <div class="slot-name">${item ? item.name : 'Vazio'}</div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="lord-rpg-view">
                <div class="lord-portrait-area">
                    <div class="portrait-frame">
                        <img src="assets/sprites/hero/hero_idle.png" class="pixel-art">
                    </div>
                    <div class="lord-stats-list">
                        <div class="stat-row">⚔️ Dano: <span>${GS.player.damage}</span></div>
                        <div class="stat-row">🛡️ Defesa: <span>${GS.player.defense}</span></div>
                        <div class="stat-row">❤️ Vida: <span>${Math.floor(GS.player.hp)}/${GS.player.maxHp}</span></div>
                        <div class="stat-row">⚡ Vel.: <span>${GS.player.speed.toFixed(1)}</span></div>
                    </div>
                </div>

                <div class="lord-gear-area">
                    <div class="slots-container">${slotsHtml}</div>
                    <h4 class="mochila-title">MOCHILA DE ESPÓLIOS</h4>
                    <div class="backpack-grid">
                        ${this.renderBackpack(GS)}
                    </div>
                </div>
            </div>
        `;
    },

    // --- LÓGICA DE INTERAÇÃO ---
    unequipItem(slot) {
        const GS = window.GameState;
        if (!GS.equipped?.[slot]) return;

        const itemId = GS.equipped[slot];
        GS.inventory.push(itemId);
        GS.equipped[slot] = null;

        window.EquipmentSystem.recalculatePlayerStats();
        this.switchInvTab('items'); // Refresh
        window.AudioSystem.play('armor');
    },

 setCameraTarget(id) {
        const GS = window.GameState;
        if (!GS) return;

        // 1. Tenta encontrar em Unidades Móveis (Servos, Inimigos ou Player)
        let target = GS.entities.find(e => e.id === id) ||
            GS.enemies.find(e => e.id === id) ||
            (GS.player && GS.player.id === id ? GS.player : null);

        // 2. Se não encontrou, procura em ESTRUTURAS
        if (!target) {
            // A. Procura primeiro no Cache de construções importantes (mais rápido)
            target = GS.cache.stockpiles.find(s => s.id === id);

            // B. Se ainda não encontrou (ex: uma Torre ou Muralha que não vai para o cache)
            if (!target) {
                // Faz uma varredura rápida nas raízes das estruturas do mapa
                outerLoop: for (let y = 0; y < GS.map.length; y++) {
                    for (let x = 0; x < GS.map[y].length; x++) {
                        const cell = GS.map[y][x];
                        if (cell.struct && cell.struct.id === id) {
                            // Cria um objeto temporário com coordenadas de pixel para a câmera
                            target = {
                                x: x * 64 + 32,
                                y: y * 64 + 32,
                                name: cell.struct.type,
                                hp: cell.struct.hp
                            };
                            break outerLoop;
                        }
                    }
                }
            }
        }

        if (target) {
            // Define o alvo da câmera (O RenderSystem cuidará do movimento suave)
            GS.cameraTarget = target;

            // Feedback Visual
            const name = target.name || target.role || target.type || "Alvo";
            if (window.Notify) window.Notify.show(`Rastreando: ${name.toUpperCase()}`, "info");
            if (window.AudioSystem) window.AudioSystem.play('click', 0.5);

            console.log(`[UI] Câmera focada em: ${id} (${name})`);
        } else {
            console.warn(`[UI] Entidade ou Estrutura com ID ${id} não encontrada no domínio.`);
            // Se o objeto sumiu (destruído), volta para o Lorde
            GS.cameraTarget = GS.player;
        }
    },

    // =========================================================================
    // 9. FOCO NO LORDE (ÂNCORA)
    // =========================================================================
    focusOnLord() {
        const GS = window.GameState;
        if (!GS || !GS.player) return;

        // Centraliza a câmera no Lorde
        GS.cameraTarget = GS.player;

        // Se houver pontos de manto, abre o painel de talentos automaticamente
        if (GS.playerStats && GS.playerStats.mantlePoints > 0) {
            if (window.MantlePanel) window.MantlePanel.show();
        } else {
            window.Notify.show("Foco da Âncora restaurado.", "info");
        }

        if (window.AudioSystem) window.AudioSystem.play('click');
    }


};

window.UI.init();