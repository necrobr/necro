// src/ui/TechTreePanel.js
// Version: 5.0.0 (The Soul Forge - Full Integration)
// Descrição: Gerencia a Árvore de Tecnologias e Magias. 
// Sincronizado com: Database.js (Techs), CampaignSystem (Progresso) e Player.js (Spells).

window.TechTreePanel = {
    version: "5.0.0",
    el: null,
    container: null,
    svgContainer: null,
    detailsPanel: null,
    isActive: false,
    debugMode: true,

    // Estado da Câmera (Pan)
    pan: { x: 50, y: 50 },
    isDragging: false,
    dragStart: { x: 0, y: 0 },

    // Estado da Seleção
    selectedTechId: null,
    nodePositions: {},

    // =========================================================================
    // 1. INICIALIZAÇÃO E INFRAESTRUTURA
    // =========================================================================

    init() {
        if (this.el) return;
        console.group("%c[TechTreePanel] Forjando a Árvore do Conhecimento...", "color: #4db6ac; font-weight: bold;");
        this.injectStyles();
        this.createDOM();
        console.log("[TechTreePanel] Estrutura e Estilos prontos.");
        console.groupEnd();
    },

    injectStyles() {
        if (document.getElementById('techtree-master-styles')) return;
        const style = document.createElement('style');
        style.id = 'techtree-master-styles';
        style.innerHTML = `
            #tech-overlay {
                position: fixed; inset: 0; background: rgba(5, 5, 8, 0.96);
                z-index: 6000; display: none; opacity: 0; transition: opacity 0.4s;
                overflow: hidden; user-select: none; font-family: 'Cinzel', serif;
            }
            #tech-overlay.active { display: block; opacity: 1; }

            .tech-header {
                position: absolute; top: 0; left: 0; width: 100%; height: 70px;
                background: #0a0a0c; border-bottom: 2px solid #c5a059;
                display: flex; justify-content: space-between; align-items: center;
                padding: 0 30px; box-sizing: border-box; z-index: 100;
                box-shadow: 0 10px 30px #000;
            }

            /* Área de Navegação */
            #tech-canvas {
                position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                transform-origin: 0 0; cursor: grab; z-index: 10;
            }
            #tech-canvas:active { cursor: grabbing; }

            #tech-lines {
                position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                pointer-events: none; z-index: 5;
            }

            /* Estilo dos Nós */
            .tech-node {
                position: absolute; width: 70px; height: 70px;
                background: #151518; border: 2px solid #333; border-radius: 8px;
                display: flex; align-items: center; justify-content: center;
                font-size: 32px; cursor: pointer; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                box-shadow: 0 10px 20px #000; z-index: 20;
            }
            .tech-node:hover { transform: scale(1.1); border-color: #666; z-index: 50; }
            .tech-node.selected { border-color: #c5a059; box-shadow: 0 0 25px rgba(197, 160, 89, 0.4); transform: scale(1.15); z-index: 60; }
            
            /* Estados dos Nós */
            .tech-node.locked { filter: grayscale(1) contrast(0.5); opacity: 0.5; cursor: not-allowed; }
            .tech-node.available { border-color: #eee; background: #222; }
            .tech-node.purchased { border-color: #4caf50; background: #0d1a0d; box-shadow: 0 0 15px rgba(76, 175, 80, 0.2); }
            
            /* Destaque para Magia (GDD: Bola de Fogo / Mantos) */
            .tech-node.magic-node { border-radius: 50%; border-style: double; }
            .tech-node.magic-node.available { border-color: #a020f0; box-shadow: 0 0 15px rgba(160, 32, 240, 0.3); }
            .tech-node.magic-node.purchased { border-color: #a020f0; background: #1a0d1a; box-shadow: 0 0 25px #a020f0; }

            /* Painel de Detalhes Inferior */
            .tech-details {
                position: absolute; bottom: 0; left: 0; width: 100%; height: 220px;
                background: rgba(10, 10, 12, 0.98); border-top: 2px solid #c5a059;
                z-index: 1000; display: flex; padding: 25px 40px; box-sizing: border-box;
                gap: 30px; transform: translateY(110%); transition: transform 0.4s cubic-bezier(0.25, 1, 0.5, 1);
                box-shadow: 0 -15px 50px #000;
            }
            .tech-details.open { transform: translateY(0); }

            .detail-icon-frame {
                width: 120px; height: 120px; background: #000; border: 1px solid #c5a059;
                display: flex; align-items: center; justify-content: center;
                font-size: 60px; border-radius: 4px; box-shadow: inset 0 0 20px rgba(197, 160, 89, 0.1);
            }
            
            .detail-info { flex: 1; display: flex; flex-direction: column; gap: 8px; }
            .detail-title { font-size: 1.8rem; color: #fff; margin: 0; letter-spacing: 2px; }
            .detail-desc { color: #aaa; font-family: 'Cormorant Garamond'; font-size: 1.2rem; font-style: italic; line-height: 1.3; max-width: 700px; }
            
            .detail-costs { display: flex; gap: 15px; margin-top: 10px; }
            .cost-badge { 
                background: rgba(255,255,255,0.05); padding: 6px 12px; border-radius: 2px; 
                font-size: 0.8rem; border: 1px solid #333; 
            }
            .cost-badge.ok { color: #4caf50; border-color: #4caf50; }
            .cost-badge.fail { color: #ff1744; border-color: #ff1744; }

            .detail-actions { width: 250px; display: flex; flex-direction: column; justify-content: center; }
            .btn-forge {
                background: #c5a059; color: #000; border: none; padding: 18px;
                font-family: 'Cinzel'; font-weight: bold; font-size: 1.1rem;
                cursor: pointer; transition: 0.3s; letter-spacing: 2px;
            }
            .btn-forge:hover:not(:disabled) { background: #fff; box-shadow: 0 0 20px #fff; }
            .btn-forge:disabled { background: #222; color: #444; cursor: not-allowed; }
        `;
        document.head.appendChild(style);
    },

    createDOM() {
        const div = document.createElement('div');
        div.id = 'tech-overlay';
        div.innerHTML = `
            <div class="tech-header">
                <div style="color:#c5a059; font-size:1.5rem; letter-spacing:4px; font-weight:bold;">FORJA DAS ALMAS</div>
                <div style="color:#888; font-size:0.7rem;">[ ARRASTE PARA NAVEGAR ]</div>
                <button onclick="window.TechTreePanel.hide()" style="background:none; border:none; color:#666; font-size:2.5rem; cursor:pointer;">&times;</button>
            </div>
            
            <div id="tech-canvas">
                <svg id="tech-lines"></svg>
            </div>

            <div id="tech-details" class="tech-details">
                <div class="detail-icon-frame" id="tech-detail-icon">?</div>
                <div class="detail-info">
                    <h2 class="detail-title" id="tech-detail-title">Selecione uma Herança</h2>
                    <p class="detail-desc" id="tech-detail-desc">O conhecimento do Vazio está fragmentado nos átomos deste mundo.</p>
                    <div class="detail-costs" id="tech-detail-costs"></div>
                </div>
                <div class="detail-actions">
                    <button id="btn-forge-action" class="btn-forge" disabled>PESQUISAR</button>
                    <div id="tech-error-msg" style="color:#ff1744; font-size:0.6rem; text-align:center; margin-top:10px; text-transform:uppercase;"></div>
                </div>
            </div>
        `;
        document.body.appendChild(div);

        this.el = div;
        this.container = document.getElementById('tech-canvas');
        this.svgContainer = document.getElementById('tech-lines');
        this.detailsPanel = document.getElementById('tech-details');

        // Configura Eventos de Pan (Arraste)
        this.container.addEventListener('mousedown', (e) => this.onDragStart(e));
        window.addEventListener('mousemove', (e) => this.onDragMove(e));
        window.addEventListener('mouseup', (e) => this.onDragEnd(e));

        document.getElementById('btn-forge-action').onclick = () => this.purchaseSelected();
    },

    // =========================================================================
    // 2. CONTROLE DE VISIBILIDADE
    // =========================================================================

    toggle() { this.isActive ? this.hide() : this.show(); },

    show() {
        if (!this.el) this.init();
        this.el.style.display = 'block';
        setTimeout(() => this.el.classList.add('active'), 10);
        this.isActive = true;

        if (!window.GameState.techs) window.GameState.techs = [];

        this.selectedTechId = null;
        this.detailsPanel.classList.remove('open');

        this.renderTree();
        this.centerCamera();

        if (window.AudioSystem) window.AudioSystem.play('ui_open');
    },

    hide() {
        if (this.el) {
            this.el.classList.remove('active');
            setTimeout(() => this.el.style.display = 'none', 400);
        }
        this.isActive = false;
    },

    // =========================================================================
    // 3. RENDERIZAÇÃO LÓGICA (O CÉREBRO)
    // =========================================================================

    renderTree() {
        // Limpeza Total (Mantém apenas o SVG)
        this.container.innerHTML = `<svg id="tech-lines"></svg>`;
        this.svgContainer = document.getElementById('tech-lines');
        this.nodePositions = {};

        const DB = window.DB.techs;
        if (!DB) { console.error("[TechTree] Banco de dados de tecnologias não encontrado."); return; }

        const GS = window.GameState;

        // 1. Algoritmo de Profundidade para Layout Automático
        const layers = {};
        const getDepth = (key, visited = []) => {
            if (visited.includes(key)) return 0;
            visited.push(key);
            const tech = DB[key];
            if (!tech.req || tech.req.length === 0) return 0;
            let maxD = 0;
            tech.req.forEach(r => { if (DB[r]) maxD = Math.max(maxD, getDepth(r, visited)); });
            return maxD + 1;
        };

        const keys = Object.keys(DB);
        keys.forEach(key => {
            const d = getDepth(key);
            if (!layers[d]) layers[d] = [];
            layers[d].push(key);
        });

        // 2. Renderização dos Nós
        const startX = 150, startY = 200;
        const gapX = 250, gapY = 180;
        let maxCanvasW = 0, maxCanvasH = 0;

        for (let d in layers) {
            const depth = parseInt(d);
            layers[d].forEach((key, index) => {
                const tech = DB[key];

                // Cálculo de posição (Alternado para evitar linhas retas perfeitas/robóticas)
                const posX = startX + (depth * gapX);
                const posY = startY + (index * gapY) + ((depth % 2) * 60);

                this.nodePositions[key] = { x: posX + 35, y: posY + 35 };
                maxCanvasW = Math.max(maxCanvasW, posX + 400);
                maxCanvasH = Math.max(maxCanvasH, posY + 400);

                // Verificação de Estado
                const isUnlocked = GS.techs.includes(key);
                const requirementsMet = this.checkRequirements(tech.req);
                const isMagic = tech.category === 'magic';

                let stateClass = 'locked';
                if (isUnlocked) stateClass = 'purchased';
                else if (requirementsMet) stateClass = 'available';

                // Criação do Elemento
                const node = document.createElement('div');
                node.className = `tech-node ${stateClass} ${isMagic ? 'magic-node' : ''}`;
                node.id = `tnode-${key}`;
                node.style.left = `${posX}px`;
                node.style.top = `${posY}px`;
                node.innerHTML = tech.icon || '◈';

                if (key === this.selectedTechId) node.classList.add('selected');

                node.onclick = (e) => {
                    e.stopPropagation();
                    this.selectNode(key);
                };

                this.container.appendChild(node);
            });
        }

        // Ajuste dinâmico do tamanho do SVG
        this.svgContainer.setAttribute('width', maxCanvasW);
        this.svgContainer.setAttribute('height', maxCanvasH);

        // 3. Renderização das Conexões (Bezier)
        this.renderLines(DB, GS);
    },

    renderLines(DB, GS) {
        let linesHtml = '';
        for (let key in DB) {
            const tech = DB[key];
            if (tech.req && tech.req.length > 0) {
                const end = this.nodePositions[key];
                tech.req.forEach(reqKey => {
                    const start = this.nodePositions[reqKey];
                    if (start && end) {
                        const isPurchased = GS.techs.includes(key);
                        const canPurchase = GS.techs.includes(reqKey);

                        const color = isPurchased ? '#4caf50' : (canPurchase ? '#c5a059' : '#333');
                        const width = isPurchased ? 3 : 1.5;
                        const opacity = isPurchased ? 0.8 : 0.4;

                        // Curva Bezier Suave
                        const midX = (start.x + end.x) / 2;
                        const d = `M ${start.x} ${start.y} C ${midX} ${start.y}, ${midX} ${end.y}, ${end.x} ${end.y}`;

                        linesHtml += `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" opacity="${opacity}" stroke-dasharray="${isPurchased ? '0' : '5,5'}" />`;
                    }
                });
            }
        }
        this.svgContainer.innerHTML = linesHtml;
    },

    // =========================================================================
    // 4. INTERAÇÃO E COMPRA
    // =========================================================================

    selectNode(key) {
        document.querySelectorAll('.tech-node').forEach(n => n.classList.remove('selected'));
        const node = document.getElementById(`tnode-${key}`);
        if (node) node.classList.add('selected');

        this.selectedTechId = key;
        const tech = window.DB.techs[key];
        const isUnlocked = window.GameState.techs.includes(key);
        const requirementsMet = this.checkRequirements(tech.req);

        this.updateDetailsPanel(tech, isUnlocked, requirementsMet);
        this.detailsPanel.classList.add('open');

        if (window.AudioSystem) window.AudioSystem.play('click', 0.5);
    },

    updateDetailsPanel(tech, isUnlocked, requirementsMet) {
        document.getElementById('tech-detail-icon').innerText = tech.icon;
        document.getElementById('tech-detail-title').innerText = tech.name.toUpperCase();
        document.getElementById('tech-detail-desc').innerText = tech.desc;

        const costBox = document.getElementById('tech-detail-costs');
        costBox.innerHTML = '';
        const btn = document.getElementById('btn-forge-action');
        const errorMsg = document.getElementById('tech-error-msg');
        errorMsg.innerText = "";

        if (isUnlocked) {
            btn.innerText = "DOMINADO";
            btn.disabled = true;
            return;
        }

        if (!requirementsMet) {
            btn.innerText = "BLOQUEADO";
            btn.disabled = true;
            let missingNames = tech.req.filter(r => !window.GameState.techs.includes(r))
                .map(r => window.DB.techs[r]?.name || r).join(", ");
            errorMsg.innerText = `REQUER: ${missingNames}`;
            return;
        }

        // Verifica Custos
        let canAfford = true;
        for (let res in tech.cost) {
            const req = tech.cost[res];
            const has = window.GameState.resources[res] || 0;
            const badge = document.createElement('div');
            badge.className = `cost-badge ${has >= req ? 'ok' : 'fail'}`;
            badge.innerText = `${res.toUpperCase()}: ${has}/${req}`;
            costBox.appendChild(badge);
            if (has < req) canAfford = false;
        }

        btn.innerText = canAfford ? "PESQUISAR" : "RECURSOS INSUFICIENTES";
        btn.disabled = !canAfford;
    },


purchaseSelected() {
    if (!this.selectedTechId) return;
    const key = this.selectedTechId;
    const tech = window.DB.techs[key];
    const GS = window.GameState;

    if (GS.techs.includes(key) || !this.checkRequirements(tech.req)) return;
    if (!GS.checkCost(tech.cost)) return;

    // Efetua Transação
    GS.payCost(tech.cost);
    GS.techs.push(key);

    // --- CORREÇÃO DO ERRO ---
    // Definimos a variável 'effect' extraindo de 'tech'
    const effect = tech.effect; 

    if (effect) {
        this.applyTechEffect(effect);
        
        // Lógica de Magias
        if (effect.type === 'unlock_spell') {
            if (!window.GameState.unlockedSpells) window.GameState.unlockedSpells = [];

            // Agora 'effect' existe, então não dará erro
            if (!window.GameState.unlockedSpells.includes(effect.spellId)) {
                window.GameState.unlockedSpells.push(effect.spellId);
                window.GameState.activeSpellId = effect.spellId;
                window.Notify.show(`NOVA ARTE SOMBRIA: ${window.DB.spells[effect.spellId].name}`, "success");
            }
        }
    }

    if (window.AudioSystem) window.AudioSystem.play('success');
    if (window.Notify) window.Notify.show(`${tech.name} DESBLOQUEADO`, "success");

    GS.saveGame();
    this.renderTree();
    this.selectNode(key);
},

    checkRequirements(reqs) {
        if (!reqs || reqs.length === 0) return true;
        return reqs.every(r => window.GameState.techs.includes(r));
    },

    applyTechEffect(effect) {
        const GS = window.GameState;

        // Desbloqueio de Magias (Ex: Bola de Fogo)
        if (effect.type === 'unlock_spell') {
            if (!GS.unlockedSpells) GS.unlockedSpells = [];
            if (!GS.unlockedSpells.includes(effect.spellId)) {
                GS.unlockedSpells.push(effect.spellId);
                window.Notify.show(`MAGIA RELEMBRADA: ${effect.spellId.toUpperCase()}`, "info");
            }
        }

        // Bônus de Atributos Globais
        if (window.EquipmentSystem && window.EquipmentSystem.recalculatePlayerStats) {
            window.EquipmentSystem.recalculatePlayerStats();
        }
    },

    // =========================================================================
    // 5. CONTROLES DE CÂMERA (PAN/ZOOM SIMULADO)
    // =========================================================================

    centerCamera() {
        this.pan = { x: 80, y: 100 };
        this.updateTransform();
    },

    onDragStart(e) {
        if (e.button === 0) {
            this.isDragging = true;
            this.dragStart = { x: e.clientX - this.pan.x, y: e.clientY - this.pan.y };
            this.container.style.cursor = 'grabbing';
        }
    },

    onDragMove(e) {
        if (this.isDragging) {
            this.pan.x = e.clientX - this.dragStart.x;
            this.pan.y = e.clientY - this.dragStart.y;
            this.updateTransform();
        }
    },

    onDragEnd() {
        this.isDragging = false;
        this.container.style.cursor = 'grab';
    },

    updateTransform() {
        if (this.container) {
            this.container.style.transform = `translate(${this.pan.x}px, ${this.pan.y}px)`;
        }
    }
};

window.TechTreePanel.init();