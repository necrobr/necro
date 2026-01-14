// src/ui/ArchitectPanel.js
// Version: 12.0 (Final Stable: Worker Categories, Lore Names & Full Logic)

window.ArchitectPanel = {
    el: null,
    isActive: false,
    currentTab: 'unit',
    selectedSprite: null,
    calculatedCost: 0,

    // =========================================================================
    // CONFIGURAÇÕES E DADOS (BALANCEAMENTO)
    // =========================================================================

    // 1. TRAITS (Habilidades Especiais)
    traits: {
        regen: { name: "Regeneração", cost: 50, desc: "Recupera HP passivamente fora de combate." },
        giant: { name: "Colosso", cost: 150, desc: "HP +50%, Tamanho +20%, mas -20% Velocidade." },
        vampire: { name: "Vampirismo", cost: 200, desc: "Cura 10% do dano causado." },
        swift: { name: "Ligeiro", cost: 40, desc: "+50% Velocidade de Movimento." },
        stealth: { name: "Furtivo", cost: 100, desc: "Menor raio de detecção pelos inimigos." },
        thorns: { name: "Espinhos", cost: 80, desc: "Inimigos recebem dano ao atacar esta unidade." },
        reinforced: { name: "Reforçado", cost: 100, desc: "+50% HP Maximo (Estruturas)." }
    },

    // 2. CLASSES DE UNIDADE (IA Base)
    unitClasses: {
        soldier: { name: "Guerreiro", cost: 0, desc: "IA Padrão. Patrulha e ataca inimigos." },
        companion: { name: "Guarda-Costas", cost: 80, desc: "Segue e protege o Lorde/Herói." },
        worker: { name: "Trabalhador", cost: 20, desc: "Especialista em tarefas manuais e produção." },
        assassin: { name: "Assassino", cost: 150, desc: "Aceita Contratos de Morte via Inspector." },
        courier: { name: "Explorador", cost: 50, desc: "Alta velocidade para revelar o mapa." }
    },

    // 3. FUNÇÕES DE ESTRUTURA
    structFunctions: {
        decor: { name: "Decorativo", cost: 0, desc: "Bloqueio físico simples." },
        hab: { name: "Habitação", cost: 100, desc: "Aumenta o limite populacional (+2 Pop)." },
        storage: { name: "Armazém", cost: 150, desc: "Aumenta estoque global de recursos." },
        wall: { name: "Defesa", cost: 50, desc: "Alta resistência. Prioridade baixa para inimigos." },
        production: { name: "Manufatura", cost: 120, desc: "Local onde servos processam recursos." },
        tower: { name: "Torre", cost: 200, desc: "Ataca inimigos próximos automaticamente." }
    },

    // =========================================================================
    // 1. INICIALIZAÇÃO E ESTRUTURA
    // =========================================================================

    init() {
        if (this.el) return;
        this.injectStyles();
        this.createDOM();
        console.log("[ArchitectPanel] Grimório de Criação Inicializado v12.0");
    },

    injectStyles() {
        if (document.getElementById('arch-styles-v12')) return;
        const style = document.createElement('style');
        style.id = 'arch-styles-v12';
        style.innerHTML = `
            .arch-col { display: flex; flex-direction: column; gap: 10px; }
            .arch-section { background: rgba(0,0,0,0.3); border: 1px solid #333; padding: 10px; border-radius: 4px; }
            .btn-tiny { background: #222; border: 1px solid #444; color: #888; font-size: 0.7rem; padding: 4px 8px; cursor: pointer; transition:0.2s; }
            .btn-tiny:hover { background: #444; color: #fff; border-color: var(--c-gold); }
            
            .trait-item { display: flex; align-items: flex-start; gap: 10px; padding: 6px; border-bottom: 1px dotted #222; }
            .trait-item:hover { background: rgba(255,255,255,0.05); }
            
            .sprite-grid {
                display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; 
                align-content: start; overflow-y: auto; 
                background: #080808; border: 1px solid #333; padding: 5px;
            }

            .sprite-item {
                height: 64px; border: 1px solid #333; background: #141414;
                display: flex; align-items: center; justify-content: center;
                cursor: pointer; transition: 0.2s;
            }
            .sprite-item:hover { border-color: #666; }
            .sprite-item.selected { border-color: var(--c-gold); background: #2a2a2a; box-shadow: 0 0 10px rgba(197, 160, 89, 0.2); }
            .sprite-item img { max-width: 90%; max-height: 90%; image-rendering: pixelated; }
            
            .input-label { color:#888; font-size:0.8rem; text-transform:uppercase; display:block; margin-bottom:4px; }
            .job-group { border-top: 1px solid #444; margin-top: 10px; padding-top: 10px; }
            
            /* TABS */
            .arch-tab-btn { flex:1; background:#111; border:none; border-bottom:2px solid #333; color:#666; padding:15px; cursor:pointer; font-family:'Cinzel'; transition:0.2s; font-size: 0.9rem; }
            .arch-tab-btn:hover { background:#1a1a1a; color:#aaa; }
            .arch-tab-btn.active { border-color:var(--c-gold); color:#fff; background:#222; font-weight: bold; }
            
            .input-gothic {
                background: #0f0f0f; border: 1px solid #444; color: #ddd; padding: 5px; width: 100%; box-sizing: border-box; font-family: 'Roboto Condensed';
            }
            .input-gothic:focus { border-color: var(--c-gold); outline: none; }
        `;
        document.head.appendChild(style);
    },

    createDOM() {
        const div = document.createElement('div');
        div.id = 'architect-overlay';
        div.className = 'modal-overlay';

        div.innerHTML = `
            <div class="architect-modal ui-interactive" style="width: 1000px; height: 800px; display:flex; flex-direction:column; background:#111; border:2px solid var(--c-gold); box-shadow:0 0 80px rgba(0,0,0,0.95);">
                
                <!-- HEADER -->
                <div style="height:60px; background:#151515; border-bottom:1px solid #444; display:flex; align-items:center; justify-content:space-between; padding:0 25px;">
                    <div style="color:var(--c-gold); font-weight:bold; letter-spacing:2px; font-family:'Cinzel'; font-size:1.3rem; text-shadow: 0 0 10px rgba(197, 160, 89, 0.3);">
                        GRIMÓRIO DE CRIAÇÃO
                    </div>
                    <button onclick="window.ArchitectPanel.hide()" style="background:none; border:none; color:#666; font-size:2rem; cursor:pointer; line-height: 1;">&times;</button>
                </div>

                <!-- TABS DE NAVEGAÇÃO -->
                <div style="display:flex; border-bottom: 1px solid #222;">
                    <button class="arch-tab-btn" onclick="window.ArchitectPanel.switchTab('unit')" id="tab-unit">PROJETAR UNIDADE</button>
                    <button class="arch-tab-btn" onclick="window.ArchitectPanel.switchTab('struct')" id="tab-struct">PROJETAR ESTRUTURA</button>
                </div>

                <!-- CORPO PRINCIPAL (CONTEÚDO DINÂMICO) -->
                <div id="arch-content" style="display:flex; gap:20px; padding:20px; flex:1; overflow:hidden; background: #0e0e0e;">
                    <!-- Conteúdo injetado via JS -->
                </div>
            </div>
        `;

        document.body.appendChild(div);
        this.el = div;
    },

    // =========================================================================
    // 2. NAVEGAÇÃO E TABS
    // =========================================================================

    switchTab(tab) {
        this.currentTab = tab;

        // Atualiza estilo dos botões
        document.querySelectorAll('.arch-tab-btn').forEach(b => b.classList.remove('active'));
        const activeBtn = document.getElementById(`tab-${tab}`);
        if (activeBtn) activeBtn.classList.add('active');

        const content = document.getElementById('arch-content');
        content.innerHTML = ''; // Limpa conteúdo anterior

        this.renderCreator(content, tab);
    },

    // =========================================================================
    // 3. RENDERIZAÇÃO DO CRIADOR (UNIDADES E ESTRUTURAS)
    // =========================================================================

    renderCreator(container, mode) {
        container.innerHTML = `
            <!-- COLUNA 1: VISUAL (Sprites) -->
            <div class="arch-col" style="width:25%;">
                <label class="input-label">Visualização</label>
                
                <div style="display:flex; gap:5px; margin-bottom:5px;">
                    <button class="btn-tiny" onclick="window.ArchitectPanel.filterSprites('unit')">Vivos</button>
                    <button class="btn-tiny" onclick="window.ArchitectPanel.filterSprites('struct')">Prédios</button>
                    <button class="btn-tiny" onclick="window.ArchitectPanel.filterSprites('prop')">Natureza</button>
                </div>

                <div id="arch-sprite-grid" class="sprite-grid" style="flex:1;">
                    <!-- Sprites injetados via JS -->
                </div>
                
                <div id="arch-selected-name" style="text-align:center; color:var(--c-gold); font-size:0.7rem; margin-top:5px; min-height:15px;">Selecione um sprite...</div>
            </div>

            <!-- COLUNA 2: ATRIBUTOS (Stats) -->
            <div class="arch-col" style="width:30%; overflow-y:auto; padding-right: 5px;">
                <div class="arch-section">
                    <label class="input-label">Identificação</label>
                    <input type="text" id="arch-name" class="input-gothic" placeholder="Nome (Ex: Guarda Real)" style="width:100%; margin-top:5px;">
                </div>

                <div class="arch-section">
                    <label class="input-label">Atributos Básicos</label>
                    
                    <!-- HP -->
                    <div style="margin-top:10px;">
                        <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:#ccc;">
                            <span>Vida Máxima</span>
                            <span id="val-hp" style="color:#4caf50;">100</span>
                        </div>
                        <input type="range" id="arch-hp" min="50" max="3000" step="50" value="100" style="width:100%; accent-color:#4caf50;" oninput="window.ArchitectPanel.updateCost()">
                    </div>

                    <!-- Painel Unit (Dano/Speed) -->
                    <div id="panel-unit-stats" style="display:${mode === 'unit' ? 'block' : 'none'};">
                        <div style="margin-top:15px;">
                            <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:#ccc;">
                                <span>Dano de Ataque</span>
                                <span id="val-dmg" style="color:#f44336;">10</span>
                            </div>
                            <input type="range" id="arch-dmg" min="0" max="300" step="5" value="10" style="width:100%; accent-color:#f44336;" oninput="window.ArchitectPanel.updateCost()">
                        </div>

                        <div style="margin-top:15px;">
                            <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:#ccc;">
                                <span>Velocidade</span>
                                <span id="val-spd" style="color:#29b6f6;">3.0</span>
                            </div>
                            <input type="range" id="arch-spd" min="1.0" max="8.0" step="0.5" value="3.0" style="width:100%; accent-color:#29b6f6;" oninput="window.ArchitectPanel.updateCost()">
                        </div>
                    </div>
                </div>

                <!-- TRAITS -->
                <div class="arch-section" style="flex:1; display:flex; flex-direction:column; overflow:hidden;">
                    <label class="input-label">Traits (Modificadores)</label>
                    <div id="arch-traits-list" style="flex:1; overflow-y:auto; margin-top:5px; padding-right:5px;">
                        <!-- Checkboxes Injetados via JS -->
                    </div>
                </div>
            </div>

            <!-- COLUNA 3: LÓGICA E ECONOMIA -->
            <div class="arch-col" style="width:45%;">
                
                <div class="arch-section">
                    <label class="input-label" style="color:var(--c-gold); font-weight:bold;">Definição de Função</label>
                    
                    <!-- SELETOR DE CLASSE (UNIT) -->
                    <div id="logic-unit-class" style="margin-top:10px; display:${mode === 'unit' ? 'block' : 'none'};">
                        <label class="input-label">Classe Base (IA)</label>
                        <select id="arch-unit-class" class="input-gothic" style="width:100%;" onchange="window.ArchitectPanel.updateDescription()">
                            <!-- Injetado via JS -->
                        </select>
                        <div id="arch-class-desc" style="font-size:0.75rem; color:#666; margin:5px 0 10px 0; font-style:italic;">...</div>

                        <!-- SISTEMA DE PROFISSÃO (RECEITAS) -->
                        <div class="job-group">
                            <label class="input-label" style="color:var(--c-gold);">Profissão / Produção</label>
                            <select id="arch-job-type" class="input-gothic" style="width:100%; margin-bottom:8px;" onchange="window.ArchitectPanel.updateJobOptions()">
                                <option value="none">Nenhum (Apenas Militar/Combate)</option>
                                <option value="gather">Coletor (Recurso Natural)</option>
                                <option value="process">Artesão (Workstation)</option>
                            </select>
                            
                            <!-- Opções de Coleta -->
                            <div id="job-options-gather" style="display:none; background:#151515; padding:8px; border:1px dashed #444;">
                                <label class="input-label">Alvo da Coleta:</label>
                                <select id="arch-gather-target" class="input-gothic" style="width:100%;">
                                    <option value="tree">Madeira (Árvore)</option>
                                    <option value="rock">Ferro (Rocha)</option>
                                    <option value="corpse">Corpo/Cova (Cadáveres)</option>
                                </select>
                            </div>

                            <!-- Opções de Processamento -->
                            <div id="job-options-process" style="display:none; background:#151515; padding:8px; border:1px dashed #444;">
                                <label class="input-label">Local de Trabalho:</label>
                                <select id="arch-process-station" class="input-gothic" style="width:100%; margin-bottom:8px;">
                                    <option value="butcher_table">Talho dos Exumados</option>
                                    <option value="sawmill">Câmara Rúnica</option>
                                    <option value="nexus">Nexus (Altar)</option>
                                </select>
                                
                                <div style="display:flex; gap:10px;">
                                    <div style="flex:1;">
                                        <label class="input-label">Consome (Input):</label>
                                        <select id="arch-process-in" class="input-gothic" style="width:100%;">
                                            <option value="corpses">Corpo</option>
                                            <option value="wood">Madeira</option>
                                            <option value="iron">Ferro</option>
                                            <option value="souls">Almas</option>
                                            <option value="none">Nada (Gera do nada)</option>
                                        </select>
                                    </div>
                                    <div style="flex:1;">
                                        <label class="input-label">Produz (Output):</label>
                                        <select id="arch-process-out" class="input-gothic" style="width:100%;">
                                            <option value="meat">Carne</option>
                                            <option value="bone">Ossos</option>
                                            <option value="souls">Almas</option>
                                            <option value="wood">Madeira Refinada</option>
                                            <option value="dark_steel">Aço Sombrio</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- SELETOR DE FUNÇÃO (STRUCT) -->
                    <div id="logic-struct-func" style="margin-top:10px; display:${mode === 'struct' ? 'block' : 'none'};">
                        <label class="input-label">Função Predial</label>
                        <select id="arch-struct-func" class="input-gothic" style="width:100%;" onchange="window.ArchitectPanel.updateDescription()">
                            <!-- Injetado via JS -->
                        </select>
                        <div id="arch-struct-desc" style="font-size:0.75rem; color:#666; margin-top:5px; font-style:italic;">...</div>
                    </div>
                </div>

                <!-- CUSTO FINAL E BOTÃO SALVAR -->
                <div style="background:#1a1a1a; padding:20px; border:2px solid var(--c-gold); text-align:center; border-radius:4px; margin-top:auto;">
                    <div style="color:#888; font-size:0.7rem; text-transform:uppercase; letter-spacing:1px;">Custo de Invocação</div>
                    <div style="font-size:2.5rem; color:var(--c-gold); font-weight:bold; text-shadow:0 0 15px rgba(197,160,89,0.3); margin:5px 0;">
                        <span id="arch-final-cost">0</span> 👻
                    </div>
                    
                    <button class="btn-gothic" style="width:100%; margin-top:10px; border-color:var(--c-gold); color:var(--c-gold); font-size:1rem; padding:10px; cursor: pointer; background: #000; border: 1px solid var(--c-gold);" onclick="window.ArchitectPanel.createBlueprint()">
                        CRIAR BLUEPRINT
                    </button>
                </div>

            </div>
        `;

        // Inicializa Listas e Filtros
        this.populateSelects();
        this.renderTraits();
        this.filterSprites(mode === 'unit' ? 'unit' : 'struct');
        this.updateDescription();
    },

    populateSelects() {
        // Classes de Unidade
        const uSel = document.getElementById('arch-unit-class');
        if (uSel) {
            uSel.innerHTML = '';
            for (let k in this.unitClasses) {
                const opt = document.createElement('option');
                opt.value = k; opt.innerText = this.unitClasses[k].name;
                uSel.appendChild(opt);
            }
        }
        // Funções de Estrutura
        const sSel = document.getElementById('arch-struct-func');
        if (sSel) {
            sSel.innerHTML = '';
            for (let k in this.structFunctions) {
                const opt = document.createElement('option');
                opt.value = k; opt.innerText = this.structFunctions[k].name;
                sSel.appendChild(opt);
            }
        }
    },

    filterSprites(category) {
        const grid = document.getElementById('arch-sprite-grid');
        if (!grid) return;
        grid.innerHTML = '';

        if (!window.Boot || !window.Boot.manifest) return;
        const keys = Object.keys(window.Boot.manifest);

        keys.forEach(key => {
            let match = false;
            if (category === 'unit') {
                if (key.includes('walk') || key.includes('idle') || key.includes('hero') || key.includes('monster') || key.includes('servant')) match = true;
            } else if (category === 'struct') {
                if (key.includes('struct') || key.includes('shack') || key.includes('tower') || key.includes('wall') || key.includes('gate') || key.includes('stockpile') || key.includes('table')) match = true;
            } else if (category === 'prop') {
                if (key.includes('tree') || key.includes('rock') || key.includes('bone') || key.includes('bush') || key.includes('ruin')) match = true;
            }

            if (match) {
                const div = document.createElement('div');
                div.className = 'sprite-item';
                div.innerHTML = `<img src="${window.Boot.manifest[key]}" style="max-width:90%; max-height:90%; image-rendering:pixelated;">`;
                div.onclick = () => {
                    Array.from(grid.children).forEach(child => child.classList.remove('selected'));
                    div.classList.add('selected');
                    this.selectedSprite = key;
                    document.getElementById('arch-selected-name').innerText = key;
                };
                grid.appendChild(div);
            }
        });
    },

    renderTraits() {
        const container = document.getElementById('arch-traits-list');
        if (!container) return;
        container.innerHTML = '';

        for (let key in this.traits) {
            const t = this.traits[key];
            let show = false;

            if (this.currentTab === 'unit') {
                if (!['thorns', 'reinforced'].includes(key)) show = true;
            } else {
                if (['thorns', 'reinforced', 'regen'].includes(key)) show = true;
            }

            if (show) {
                const div = document.createElement('div');
                div.className = 'trait-item';
                div.innerHTML = `
                    <input type="checkbox" class="trait-cb" value="${key}" onchange="window.ArchitectPanel.updateCost()" style="margin-top:4px; accent-color:var(--c-gold);">
                    <div>
                        <div style="font-weight:bold; font-size:0.85rem; color:#e0e0e0;">${t.name} <span style="color:#f44336; font-size:0.7rem;">+${t.cost}</span></div>
                        <div style="font-size:0.7rem; color:#888;">${t.desc}</div>
                    </div>
                `;
                container.appendChild(div);
            }
        }
    },

    updateJobOptions() {
        const typeEl = document.getElementById('arch-job-type');
        if (!typeEl) return;

        const type = typeEl.value;
        const gatherOpt = document.getElementById('job-options-gather');
        const processOpt = document.getElementById('job-options-process');

        if (gatherOpt) gatherOpt.style.display = (type === 'gather') ? 'block' : 'none';
        if (processOpt) processOpt.style.display = (type === 'process') ? 'block' : 'none';
    },

    updateDescription() {
        const descEl = this.currentTab === 'unit'
            ? document.getElementById('arch-class-desc')
            : document.getElementById('arch-struct-desc');

        if (this.currentTab === 'unit') {
            const cls = document.getElementById('arch-unit-class').value;
            if (this.unitClasses[cls] && descEl) descEl.innerText = this.unitClasses[cls].desc;
        } else {
            const func = document.getElementById('arch-struct-func').value;
            if (this.structFunctions[func] && descEl) descEl.innerText = this.structFunctions[func].desc;
        }
        this.updateCost();
    },

    // =========================================================================
    // 3. CÁLCULO E ATUALIZAÇÃO DO CUSTO
    // =========================================================================        

    updateCost() {
        const hp = parseInt(document.getElementById('arch-hp')?.value) || 100;
        const dmg = parseInt(document.getElementById('arch-dmg')?.value) || 0;
        const spd = parseFloat(document.getElementById('arch-spd')?.value) || 3.0;

        // 1. CÁLCULO DE RECURSOS (Sincronizado com GDD)
        let costs = {
            souls: 20, // Base para ancorar a consciência
            meat: 0,   // Massa biológica (HP/Dano)
            bone: 0    // Estrutura (HP/Defesa)
        };

        if (this.currentTab === 'unit') {
            costs.bone = Math.floor(hp * 0.4); // Mais HP exige mais ossos
            costs.meat = Math.floor(dmg * 2.5 + hp * 0.2); // Dano exige músculos (carne)
            costs.souls += Math.floor(spd * 10); // Velocidade exige mais esforço da Vontade
        } else {
            costs.bone = Math.floor(hp * 0.2);
            costs.meat = 0;
            costs.souls += 50;
        }

        // 2. ADICIONAL POR TRAITS
        document.querySelectorAll('.trait-cb:checked').forEach(cb => {
            const t = this.traits[cb.value];
            if (t) {
                costs.souls += t.cost; // Traits custam almas extras
                if (cb.value === 'giant') { costs.meat += 100; costs.bone += 100; }
                if (cb.value === 'vampire') { costs.meat += 50; }
            }
        });

        this.calculatedCosts = costs; // Salva o objeto de custos

        // 3. ATUALIZAÇÃO VISUAL NA UI
        const costDisplay = document.getElementById('arch-final-cost-container');
        if (costDisplay) {
            costDisplay.innerHTML = `
            <span style="color:#00ffff;">${costs.souls} 👻</span>
            <span style="color:#ff5555; margin:0 10px;">${costs.meat} 🥩</span>
            <span style="color:#aaaaaa;">${costs.bone} 🦴</span>
        `;
        }
    },

    // =========================================================================    
    // 4. CRIAÇÃO DO BLUEPRINT E SALVAMENTO NO DATABASE
    // =========================================================================    
    createBlueprint() {
        const name = document.getElementById('arch-name')?.value || "Nova Mutação";
        if (!this.selectedSprite) { window.Notify.show("Escolha uma forma física.", "error"); return; }

        const id = 'custom_' + name.toLowerCase().replace(/\s/g, '_') + '_' + Date.now();

        // Cria a entrada no Database com custo triplo
        const newEntry = {
            name: name,
            role: id,
            type: id,
            cat: this.currentTab === 'unit' ? 'mil' : 'infra',
            cost: this.calculatedCosts, // OBJETO: {souls, meat, bone}
            hp: parseInt(document.getElementById('arch-hp').value),
            maxHp: parseInt(document.getElementById('arch-hp').value),
            damage: parseInt(document.getElementById('arch-dmg')?.value || 0),
            speed: parseFloat(document.getElementById('arch-spd')?.value || 3.0),
            spriteId: this.selectedSprite,
            traits: Array.from(document.querySelectorAll('.trait-cb:checked')).map(cb => cb.value),
            desc: "Uma abominação projetada pelo Lorde Pálido."
        };

        // Registra e Desbloqueia
        window.DB[this.currentTab === 'unit' ? 'servants' : 'buildings'][id] = newEntry;
        window.GameState.unlocked.push(id);

        if (window.EventBus) window.EventBus.emit('database_updated');
        window.Notify.show(`Blueprint "${name}" gravado no Grimório.`, "success");
        this.hide();
    },

    show() { if (!this.el) this.init(); this.el.classList.add('active'); this.isActive = true; this.switchTab('unit'); },

    hide() {
        if (this.el) this.el.classList.remove('active');
        this.isActive = false;
    },

    toggle() { this.isActive ? this.hide() : this.show(); }
};