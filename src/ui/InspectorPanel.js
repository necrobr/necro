/**
 * @file src/ui/InspectorPanel.js
 * @version 0.60 - Veteran Integration & Dynamic Stats
 * @description Central de Inspeção. Exibe nomes customizados, medalhas de veterano e stats evoluídos.
 */

window.InspectorPanel = {
    el: null,
    contentEl: null,
    actionsEl: null,
    customUiEl: null,
    currentEntity: null,
    refreshInterval: null,

    // Ícones para recursos
    resourceIcons: {
        souls: "👻",
        wood: "🪓",
        iron: "⛏️",
        corpses: "🧟",
        meat: "🥩",
        bone: "🦴",
        essence_impure: "🟣",
        essence_pure: "✨",
        dark_steel: "⬛",
        runic_bone: "💀"
    },

    // =========================================================================
    // 1. INICIALIZAÇÃO
    // =========================================================================
    init() {
        if (this.el) return;
        this.createDOM();

        // Loop de atualização (10 FPS) para barras de HP e Status em tempo real
        if (this.refreshInterval) clearInterval(this.refreshTimer);
        this.refreshInterval = setInterval(() => this.updateRealtimeValues(), 100);

        console.log("[InspectorPanel] v0.60 - Sistema de Diagnóstico Ativado.");
    },

    createDOM() {
        const div = document.createElement('div');
        div.id = 'side-inspector';
        div.className = 'side-panel left hidden ui-interactive';
        // Estilos inline básicos para estrutura, o visual pesado deve estar no panels.css
        div.style.cssText = `
            position: fixed; left: 0; top: 80px; bottom: 120px; width: 320px;
            background: rgba(8, 8, 12, 0.98); border-right: 2px solid #c5a059;
            display: flex; flex-direction: column; z-index: 1000;
            box-shadow: 5px 0 30px rgba(0,0,0,0.9); transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            color: #eee; font-family: 'Cinzel', serif;
        `;

        div.innerHTML = `
            <!-- HEADER -->
            <div class="panel-header" style="background:#15151a; border-bottom:1px solid #333; color:#c5a059; display:flex; justify-content:space-between; align-items:center; padding: 12px 15px;">
                <span style="letter-spacing:2px; font-weight:bold; font-size:0.85rem;">VISOR DE ESSÊNCIA</span>
                <button onclick="window.InspectorPanel.hide()" style="background:none; border:none; color:#666; cursor:pointer; font-size:1.8rem; line-height:1; transition:0.2s;">&times;</button>
            </div>
            
            <div class="inspector-scroll-area" style="padding: 18px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:18px; scrollbar-width: thin;">
                
                <!-- SEÇÃO 1: IDENTIDADE -->
                <div id="inspect-identity-card" style="display:flex; align-items:center; gap:14px; background:rgba(255,255,255,0.03); padding:12px; border-radius:4px; border: 1px solid rgba(197,160,89,0.1);">
                    <div id="inspect-avatar-container" style="width:60px; height:60px; background:#000; border:1px solid #444; display:flex; align-items:center; justify-content:center; overflow:hidden; position:relative;">
                        <img id="inspect-img" src="" style="width:100%; height:100%; object-fit:contain; image-rendering:pixelated; display:none;">
                        <span id="inspect-icon-fallback" style="font-size:2rem;">❓</span>
                    </div>
                    <div style="flex:1">
                        <!-- O innerHTML aqui é crucial para o badge funcionar -->
                        <h3 id="inspect-name" style="font-size:1.1rem; margin:0; color:#fff; letter-spacing:1px; line-height:1.2;">...</h3>
                        <div id="inspect-role-tag" style="color:#c5a059; font-size:0.6rem; text-transform:uppercase; letter-spacing:1.5px; margin-top:4px;">...</div>
                    </div>
                </div>

                <!-- SEÇÃO 2: INTEGRIDADE (HP) -->
                <div class="stat-block" style="background:rgba(0,0,0,0.2); padding:10px; border-radius:4px;">
                    <div style="display:flex; justify-content:space-between; font-size:0.6rem; color:#888; margin-bottom:6px; letter-spacing:1px;">
                        <span>INTEGRIDADE MÁTRICA</span><span id="inspect-hp-text">0/0</span>
                    </div>
                    <div style="width:100%; height:8px; background:#111; border-radius:4px; overflow:hidden; border:1px solid #333;">
                        <div id="inspect-hp-bar" style="width:0%; height:100%; background:#4caf50; transition: width 0.4s;"></div>
                    </div>
                </div>

                <!-- SEÇÃO 3: DIAGNÓSTICO DE IA -->
                <div id="inspect-status-box" style="display:none; padding:12px; border-left:3px solid #4db6ac; background:rgba(77,182,172,0.05); border-radius:0 4px 4px 0;">
                    <div id="inspect-status-label" style="color:#4db6ac; font-size:0.55rem; text-transform:uppercase; font-weight:bold; margin-bottom:4px; letter-spacing:1px;">ATIVIDADE ATUAL</div>
                    <div id="inspect-status-text" style="color:#eee; font-size:0.85rem; font-style:italic; font-family: 'Cormorant Garamond', serif;">Ocioso</div>
                    <div id="inspect-cargo-display" style="margin-top:8px; border-top:1px solid rgba(255,255,255,0.05); padding-top:6px; display:none;"></div>
                </div>

                <!-- SEÇÃO 4: LORE -->
                <div id="inspect-lore-box" style="font-size:0.8rem; color:#aaa; font-style:italic; line-height:1.5; background:rgba(0,0,0,0.3); padding:12px; border-radius:4px; font-family: 'Cormorant Garamond', serif; border: 1px solid rgba(255,255,255,0.03);">
                    <p id="inspect-desc-text" style="margin:0;"></p>
                </div>

                <!-- SEÇÃO 5: ATRIBUTOS TÉCNICOS -->
                <div id="inspect-details" style="display:flex; flex-direction:column; gap:6px;"></div>
                
                <!-- SEÇÃO 6: UI CONTEXTUAL -->
                <div id="inspect-custom-ui" style="display:flex; flex-direction:column; gap:12px;"></div>
                
                <!-- SEÇÃO 7: AÇÕES -->
                <div id="inspect-actions" style="margin-top:auto; display:flex; flex-direction:column; gap:8px; padding-top:18px; border-top:1px solid #333;"></div>
            </div>
        `;

        document.body.appendChild(div);
        this.el = div;
        this.contentEl = document.getElementById('inspect-details');
        this.customUiEl = document.getElementById('inspect-custom-ui');
        this.actionsEl = document.getElementById('inspect-actions');
    },

    // =========================================================================
    // 2. CONTROLE DE EXIBIÇÃO
    // =========================================================================
    show(entity) {
        if (!this.el) this.init();
        if (!entity) return;

        this.currentEntity = entity;
        this.el.classList.remove('hidden');
        this.el.style.transform = "translateX(0)";

        if (window.AudioSystem) window.AudioSystem.play('click', 0.5);

        this.renderFullInfo();
    },

    hide() {
        if (this.el) {
            this.el.classList.add('hidden');
            this.el.style.transform = "translateX(-100%)";
        }
        this.currentEntity = null;
    },

    // =========================================================================
    // 3. RENDERIZAÇÃO COMPLETA (A LÓGICA ATUALIZADA)
    // =========================================================================
    renderFullInfo() {
        const ent = this.currentEntity;
        if (!ent) return;

        const GS = window.GameState;
        // Busca Definição Estática
        const dbKey = ent.role || ent.type;
        const dbInfo = (window.DB.servants[dbKey] || window.DB.buildings[dbKey] || {});

        // --- 1. NOME E BADGE (UPDATE) ---
        // Prioridade: Nome Renomeado > Nome Instância > Nome Database
        const displayName = ent.customName || ent.name || dbInfo.name || "Entidade";

        let badgeHtml = "";
        // Verifica se é veterano para adicionar o badge
        if (ent.traits && ent.traits.includes('veteran_rank_1')) {
            // A classe 'inspect-veteran-badge' deve estar no panels.css
            badgeHtml = `<span class="inspect-veteran-badge" title="Veterano: +15% Dano, +20 HP" style="margin-left:8px; font-size:0.7rem; color:#ffd700; border:1px solid #ffd700; padding:1px 4px; border-radius:4px;">🎖️ VETERANO</span>`;
        }

        // Usa innerHTML para processar o span do badge
        document.getElementById('inspect-name').innerHTML = `${displayName.toUpperCase()} ${badgeHtml}`;

        // --- 2. TAG DE FUNÇÃO ---
        let roleTag = "Objeto";
        if (ent.role === 'hero') roleTag = "Soberano Pálido";
        else if (ent.role === 'enemy') roleTag = "Invasor";
        else if (ent.role === 'structure') roleTag = "Estrutura";
        else if (ent.isProp) roleTag = "Recurso Natural";
        else if (ent.role) roleTag = dbInfo.recipe ? "Artesão" : "Servo da Legião";

        document.getElementById('inspect-role-tag').innerText = roleTag;

        // --- 3. AVATAR ---
        const imgEl = document.getElementById('inspect-img');
        const fallbackEl = document.getElementById('inspect-icon-fallback');
        const spriteKey = ent.spriteId || dbInfo.spriteId;

        if (spriteKey && window.Boot && window.Boot.manifest[spriteKey]) {
            imgEl.src = window.Boot.manifest[spriteKey];
            imgEl.style.display = 'block';
            fallbackEl.style.display = 'none';
        } else {
            imgEl.style.display = 'none';
            fallbackEl.innerText = ent.icon || dbInfo.icon || "👁️";
            fallbackEl.style.display = 'block';
        }

        // --- 4. DESCRIÇÃO ---
        document.getElementById('inspect-desc-text').innerText = ent.desc || dbInfo.desc || "Uma manifestação da vontade no plano físico.";

        // --- 5. ATRIBUTOS (STATS REAIS) ---
        let statsHtml = '';
        // Usa os valores da instância (ent), pois eles podem ter buffs de veterano
        if (ent.damage) statsHtml += this.createStatRow("Poder Ofensivo", ent.damage, "#ff7043");
        if (ent.defense) statsHtml += this.createStatRow("Blindagem", ent.defense, "#90a4ae");
        if (ent.speed) statsHtml += this.createStatRow("Celeridade", Number(ent.speed).toFixed(1), "#29b6f6");

        // Capacidade de Carga
        const cap = ent.maxCapacity || dbInfo.maxCapacity;
        if (cap) statsHtml += this.createStatRow("Carga Máxima", cap, "#c5a059");

        this.contentEl.innerHTML = statsHtml;

        // --- 6. INTERFACES ESPECÍFICAS (Custom UI) ---
        this.customUiEl.innerHTML = '';

        // Artesão (Receita)
        if (dbInfo.recipe && dbInfo.recipe.input) {
            this.customUiEl.innerHTML += this.renderArtisanWorkflow(ent, dbInfo);
        }

        // Nexus (Evolução)
        if (ent.type === 'nexus' || (ent.struct && ent.struct.type === 'nexus')) {
            this.renderNexusUpgradeUI(GS);
        }
        // Estoques (Filtro)
        else if (ent.type === 'stockpile' || ent.type === 'despojos') {
            this.renderStockpileFilterUI(ent);
        }
        // Workstations Genéricas
        else if (dbInfo.isWorkstation && !dbInfo.recipe) {
            this.renderWorkstationUI(ent, dbInfo);
        }

        // --- 7. BOTÕES DE AÇÃO ---
        this.renderActions(ent, dbInfo);
    },

    // =========================================================================
    // 4. ATUALIZAÇÃO EM TEMPO REAL
    // =========================================================================
    updateRealtimeValues() {
        if (!this.currentEntity || this.el.classList.contains('hidden')) return;
        const ent = this.currentEntity;

        // Se a entidade sumiu
        if (ent.role === 'removed' || ent.hp <= -100) {
            this.hide(); return;
        }

        // Barra de HP
        const max = ent.maxHp || 100;
        const cur = Math.max(0, Math.floor(ent.hp || 0));
        const pct = Math.min(100, (cur / max) * 100);

        document.getElementById('inspect-hp-text').innerText = ent.isProp ? "MATÉRIA" : `${cur}/${max}`;
        const bar = document.getElementById('inspect-hp-bar');
        bar.style.width = ent.isProp ? "100%" : `${pct}%`;

        // Cor da barra
        if (pct > 60) bar.style.background = "#4caf50";
        else if (pct > 25) bar.style.background = "#ffa726";
        else bar.style.background = "#f44336";

        // Status de IA
        const statusBox = document.getElementById('inspect-status-box');
        const statusLabel = document.getElementById('inspect-status-label');
        const statusText = document.getElementById('inspect-status-text');
        const cargoBox = document.getElementById('inspect-cargo-display');

        // Mostra status apenas para servos ativos
        const isServant = ent.role && !['structure', 'enemy', 'hero', 'prop'].includes(ent.role);

        if (isServant) {
            statusBox.style.display = 'block';

            // Lê mensagem da FSM
            let msg = ent.statusMessage || "PROCESSANDO...";
            statusText.innerText = msg;

            // Cor do status
            if (msg.includes("FALTA") || msg.includes("ERRO")) {
                statusBox.style.borderColor = "#f44336";
                statusLabel.style.color = "#f44336";
            } else if (msg.includes("ORDEM")) {
                statusBox.style.borderColor = "#ffeb3b";
                statusLabel.style.color = "#ffeb3b";
            } else {
                statusBox.style.borderColor = "#4db6ac";
                statusLabel.style.color = "#4db6ac";
            }

            // Carga
            if (ent.heldResource) {
                const icon = this.resourceIcons[ent.heldResource.type] || "📦";
                cargoBox.style.display = 'block';
                cargoBox.innerHTML = `<span style="font-size:0.65rem; color:#aaa;">CARGA:</span> <span style="color:#fff;">${icon} ${ent.heldResource.amount}</span>`;
            } else {
                cargoBox.style.display = 'none';
            }
        } else {
            statusBox.style.display = 'none';
        }

        // Barra de Progresso Artesão
        const progBar = document.getElementById('artisan-progress-bar');
        if (progBar && ent.workTimer > 0) {
            const strat = window.JobSystem?.getStrategy(ent.role);
            if (strat) {
                const maxT = strat.workTime || 100;
                const pctWork = 100 - ((ent.workTimer / maxT) * 100);
                progBar.style.width = `${pctWork}%`;
            }
        } else if (progBar) {
            progBar.style.width = "0%";
        }
    },

    // =========================================================================
    // 5. COMPONENTES DE UI
    // =========================================================================

    renderStockpileFilterUI(ent) {
        if (!ent.customData) ent.customData = {};
        const currentPrio = ent.customData.priority || 'all';

        const div = document.createElement('div');
        div.style.cssText = "background:rgba(197,160,89,0.05); padding:10px; border:1px solid rgba(197,160,89,0.3); border-radius:4px;";

        const options = [
            { id: 'all', name: 'FLUXO UNIVERSAL' },
            { id: 'corpses', name: 'SOMENTE CORPOS' },
            { id: 'wood', name: 'SOMENTE MADEIRA' },
            { id: 'iron', name: 'SOMENTE FERRO' },
            { id: 'meat', name: 'CARNE E OSSOS' }
        ];

        let html = `<label style="font-size:0.6rem; color:#c5a059; display:block; margin-bottom:5px;">LOGÍSTICA DE ARMAZENAMENTO:</label>`;
        html += `<select style="width:100%; background:#000; color:#fff; border:1px solid #444; padding:5px; font-family:'Cinzel';">`;
        options.forEach(opt => {
            html += `<option value="${opt.id}" ${currentPrio === opt.id ? 'selected' : ''}>${opt.name}</option>`;
        });
        html += `</select>`;

        div.innerHTML = html;
        div.querySelector('select').onchange = (e) => {
            ent.customData.priority = e.target.value;
            if (window.Notify) window.Notify.show(`Filtro definido: ${e.target.value.toUpperCase()}`, "info");
        };
        this.customUiEl.appendChild(div);
    },

    renderArtisanWorkflow(ent, dbInfo) {
        const recipe = dbInfo.recipe;
        let inputHtml = '', outputHtml = '';

        for (let res in recipe.input) inputHtml += `<div>${this.resourceIcons[res] || ''} ${recipe.input[res]}</div>`;
        for (let res in recipe.output) outputHtml += `<div>${this.resourceIcons[res] || ''} ${recipe.output[res]}</div>`;

        return `
            <div style="background:rgba(0,0,0,0.4); padding:10px; border:1px solid #333; margin-top:5px;">
                <div style="font-size:0.6rem; color:#888; margin-bottom:5px;">CADEIA DE REFINO:</div>
                <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
                    <div style="font-size:0.8rem;">${inputHtml}</div>
                    <div style="flex:1; height:2px; background:#444; position:relative;">
                        <div id="artisan-progress-bar" style="position:absolute; left:0; top:0; height:100%; background:#c5a059; width:0%;"></div>
                    </div>
                    <div style="font-size:0.8rem;">${outputHtml}</div>
                </div>
            </div>
        `;
    },

    renderNexusUpgradeUI(GS) {
        const lvl = GS.nexusLevel || 1;
        const div = document.createElement('div');
        div.style.cssText = "background:linear-gradient(to bottom, rgba(197,160,89,0.1), transparent); padding:10px; border:1px solid #c5a059;";

        const costs = {
            1: { souls: 500, meat: 100 },
            2: { souls: 1500, dark_steel: 50 },
            3: { souls: 5000, essence_pure: 10 }
        };
        const req = costs[lvl];

        if (!req) {
            div.innerHTML = `<div style="text-align:center; color:#c5a059;">NEXUS MÁXIMO</div>`;
        } else {
            let canAfford = true;
            let html = `<div style="font-size:0.7rem; color:#c5a059; text-align:center; margin-bottom:5px;">ASCENSÃO (Lvl ${lvl} -> ${lvl + 1})</div>`;

            for (let r in req) {
                const has = GS.resources[r] || 0;
                const ok = has >= req[r];
                if (!ok) canAfford = false;
                html += `<div style="display:flex; justify-content:space-between; font-size:0.75rem; color:${ok ? '#fff' : '#f44336'};">
                    <span>${r.toUpperCase()}</span><span>${Math.floor(has)}/${req[r]}</span>
                </div>`;
            }

            html += `<button id="btn-nexus-up" style="width:100%; margin-top:10px; padding:8px; background:${canAfford ? '#c5a059' : '#222'}; color:${canAfford ? '#000' : '#555'}; border:none; cursor:${canAfford ? 'pointer' : 'default'}; font-weight:bold;">INICIAR RITUAL</button>`;

            div.innerHTML = html;
            if (canAfford) {
                div.querySelector('#btn-nexus-up').onclick = () => {
                    if (GS.upgradeNexus()) this.renderFullInfo();
                };
            }
        }
        this.customUiEl.appendChild(div);
    },

    renderWorkstationUI(ent, dbInfo) {
        // Placeholder para futuras workstations sem receita complexa
        const div = document.createElement('div');
        div.innerHTML = `<div style="color:#666; font-size:0.7rem;">Estação Operacional</div>`;
        this.customUiEl.appendChild(div);
    },

    // =========================================================================
    // 6. AÇÕES E BOTÕES
    // =========================================================================
// src/ui/InspectorPanel.js

    renderActions(ent, dbInfo) {
        this.actionsEl.innerHTML = '';
        const GS = window.GameState;
        const player = GS.player;

        if (!player) return;

        // --- CORREÇÃO CRÍTICA: NORMALIZAÇÃO DE COORDENADAS ---
        // Se o X for pequeno (menor que o tamanho do mapa), é Grid. Converta para Pixel.
        let targetX = ent.x;
        let targetY = ent.y;
        
        const mapLimit = window.CONFIG ? window.CONFIG.MAP_SIZE : 200;

        // Se for estrutura ou prop (coordenadas de grid), converte para o centro do tile em pixels
        if (ent.x < mapLimit && ent.y < mapLimit) {
            targetX = ent.x * 64 + 32;
            targetY = ent.y * 64 + 32;
        }

        // Calcula a distância real em pixels
        const dist = Math.hypot(player.x - targetX, player.y - targetY);
        
        // Debug para você ver no console
        // console.log(`Distância Alvo: ${Math.floor(dist)}px (Perto < 220)`);

        // Raio de interação aumentado um pouco para facilitar (220px = ~3.5 tiles)
        const interactRange = 220; 
        const isClose = dist < interactRange;

        // 1. VENDEDORES (Mercado)
        if (ent.isVendorPOI) {
            if (ent.isActivated) {
                this.createActionButton("🤝 NEGOCIAR", "#c5a059", () => {
                    GS.activeVendorId = ent.type;
                    window.InventoryPanel.show();
                    this.hide();
                });
            } else {
                if (isClose) {
                    this.createActionButton("🔔 VINCULAR MERCADO", "#4caf50", () => {
                        window.GameEngine.discoverVendor(ent);
                        ent.isActivated = true;
                        this.renderFullInfo();
                    });
                } else {
                    this.createActionButton(`LONGE DEMAIS (${Math.floor(dist)}m)`, "#555", null);
                }
            }
        }

        // 2. QUESTS (Sinos de Ossos / Altares)
        if (ent.isQuestTarget && !ent.isActivated) {
            if (isClose) {
                // Perto: Botão Ativo Roxo
                this.createActionButton("🔮 INICIAR RITUAL", "#a020f0", () => {
                    window.GameEngine.ringBell(ent);
                    this.hide();
                });
            } else {
                // Longe: Botão Cinza (Informativo)
                this.createActionButton(`APROXIME-SE (${Math.floor(dist)}m)`, "#555", () => {
                    window.Notify.show("Você precisa estar ao lado do objeto.", "warn");
                });
            }
        }

        // 3. ESTRUTURAS (Reparo/Demolição)
        if (ent.role === 'structure') {
            // Botão de Reparo
            if (ent.hp < ent.maxHp) {
                const repairCost = Math.ceil((ent.maxHp - ent.hp) * 0.15);
                this.createActionButton(`🛠️ RESTAURAR (${repairCost} MAD)`, "#ffa726", () => {
                    if (GS.resources.wood >= repairCost) {
                        GS.addResource('wood', -repairCost);
                        ent.hp = ent.maxHp;
                        window.Notify.show("Integridade restaurada.", "success");
                        this.renderFullInfo();
                    } else {
                        window.Notify.show("Madeira insuficiente.", "error");
                    }
                });
            }

            // Botão de Demolição (Exceto Nexus)
            if (ent.type !== 'nexus') {
                this.createActionButton("💣 DISSIPAR MATÉRIA", "#8a0b0b", () => {
                    if (confirm("Dissipar esta construção no Vazio?")) {
                        window.GameEngine.demolishEntity(ent);
                        this.hide();
                    }
                });
            }
        }

        // 4. PORTAL (Viagem)
        if (ent.type === 'void_gate') {
            this.createActionButton("🌀 VIAJAR PELO VAZIO", "#00ffff", () => {
                if (confirm("Mover a Âncora de Realidade? Sua base atual será perdida.")) {
                    if (window.WorldSystem && window.WorldSystem.travelToNextBiome) {
                        window.WorldSystem.travelToNextBiome();
                    }
                }
            });
        }
    },

    // Helpers Visuais
    createStatRow(label, val, color) {
        return `<div style="display:flex; justify-content:space-between; border-bottom:1px solid rgba(255,255,255,0.05); padding:4px 0; font-size:0.75rem;">
            <span style="color:#888;">${label.toUpperCase()}</span>
            <span style="color:${color}; font-weight:bold;">${val}</span>
        </div>`;
    },

    createActionButton(text, color, onClick) {
        const btn = document.createElement('button');
        btn.innerText = text;
        btn.className = 'btn-gothic';
        btn.style.cssText = `width:100%; border:1px solid ${color}; color:${color}; padding:10px; font-size:0.7rem; background:rgba(0,0,0,0.5); margin-top:5px; cursor:pointer; text-transform:uppercase;`;

        if (onClick) {
            btn.onclick = onClick;
            btn.onmouseover = () => { btn.style.background = color; btn.style.color = "#000"; };
            btn.onmouseout = () => { btn.style.background = "rgba(0,0,0,0.5)"; btn.style.color = color; };
        } else {
            btn.style.opacity = "0.5";
            btn.style.cursor = "not-allowed";
        }
        this.actionsEl.appendChild(btn);
    }
};