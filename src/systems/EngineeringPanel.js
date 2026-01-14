

window.Engineering = {
    active: false,
    panel: null,
    graphics: null,
    initialized: false,
    
    // Estado do Drag & Drop
    dragState: {
        active: false,
        currentX: 0, currentY: 0,
        initialX: 0, initialY: 0,
        xOffset: 0, yOffset: 0
    },

    // Estado do Debug (Opções)
    tab: 'world', 
    showGrid: false,
    showFootprints: false,
    showPivots: false,
    showSprites: false,

    init() {
        if (this.initialized) return;
        this.initialized = true;

        console.log("[Engineering] Painel de Debug v1.4 (Cheats & Gizmos Fix) iniciado.");
        
        if (!document.getElementById('eng-panel')) {
            this.createDOM();
        } else {
            this.panel = document.getElementById('eng-panel');
            this.setupDrag(); 
        }
        
        // Atalho F1
        window.addEventListener('keydown', (e) => {
            if (e.key === 'F1' || e.code === 'F1') {
                e.preventDefault();
                e.stopPropagation();
                this.toggle();
            }
        }, { capture: true });

        // Hook no GameLoop para desenhar linhas
        if (window.GameEngine && !window.GameEngine._hookedByEngineering) {
            const originalLoop = window.GameEngine.loop;
            window.GameEngine.loop = () => {
                if (originalLoop) originalLoop.apply(window.GameEngine);
                if (window.Engineering.active) window.Engineering.renderGizmos();
            };
            window.GameEngine._hookedByEngineering = true;
        }
    },

    toggle() {
        this.active = !this.active;
        if (!this.panel) this.createDOM();

        if (this.panel) {
            this.panel.style.display = this.active ? 'flex' : 'none';
        }
        
        if (this.active) {
            this.initGraphics();
            // Força um render imediato para não esperar o próximo frame
            this.renderGizmos(); 
        } else {
            this.clearGraphics();
        }
    },

    initGraphics() {
        if (!window.RenderSystem || !window.RenderSystem.worldContainer) return;
        if (!this.graphics) {
            this.graphics = new PIXI.Graphics();
            this.graphics.zIndex = 999999;
            window.RenderSystem.worldContainer.addChild(this.graphics);
        }
        this.graphics.visible = true;
    },

    clearGraphics() {
        if (this.graphics) {
            this.graphics.clear();
            this.graphics.visible = false;
        }
    },



unlockAll() {
    const keys = [
        'stockpile', 'shack', 'nexus', 'butcher_table', 'sawmill', 'temple', 'furnace', 'tower', 'wall', 'void_gate',
        'builder', 'lumberjack', 'harvester', 'butcher', 'runic_smith', 'cultist', 
        'skeleton', 'flesh_golem', 'assassin', 'companion'
    ];
    window.GameState.unlocked = keys;
    window.UI.renderCategoryItems(window.UI.activeCategory);
    if(window.Notify) window.Notify.show("GOD MODE: Tudo Liberado", "success");
},

    // =========================================================================
    // IMPLEMENTAÇÃO DOS CHEATS (Corrigido o erro do Console)
    // =========================================================================
    
    cheatResources() {
        const GS = window.GameState;
        if (!GS) return;
        GS.addResource('wood', 1000);
        GS.addResource('iron', 1000);
        GS.addResource('souls', 1000);
        GS.addResource('meat', 1000);
        GS.addResource('bone', 1000);
        GS.addResource('essence_pure', 50);
        GS.addResource('dark_steel', 1000);
        if(window.Notify) window.Notify.show("MODO CRIATIVO: Recursos Adicionados", "success");
    },

    healAll() {
        const GS = window.GameState;
        if (!GS) return;
        
        if (GS.player) GS.player.hp = GS.player.maxHp;
        GS.entities.forEach(e => e.hp = e.maxHp);
        
        if(window.Notify) window.Notify.show("Milagre da Carne: Todos Curados", "success");
    },

    killEnemies() {
        const GS = window.GameState;
        if (!GS) return;
        
        let count = 0;
        GS.enemies.forEach(e => {
            e.hp = 0;
            count++;
        });
        
        if(window.Notify) window.Notify.show(`Apocalipse: ${count} Inimigos Mortos`, "warn");
    },

    // =========================================================================
    // RENDERIZAÇÃO DE GIZMOS (VISUALIZAÇÃO)
    // =========================================================================

    getTypeColor(type) {
        if (!type) return 0xFFFFFF;
        const t = type.toLowerCase();
        // Natureza
        if (t.includes('tree') || t.includes('bush') || t.includes('plant')) return 0x00FF00; // Verde
        if (t.includes('rock') || t.includes('iron') || t.includes('stone')) return 0x0088FF; // Azul
        // Morte / Orgânico
        if (t.includes('corpse') || t.includes('dead') || t.includes('meat')) return 0xFF0000; // Vermelho
        // Estruturas
        if (t.includes('shack') || t.includes('house')) return 0xFFD700; // Dourado
        if (t.includes('tower') || t.includes('wall') || t.includes('stockpile')) return 0xFF4500; // Laranja
        if (t.includes('nexus')) return 0xA020F0; // Roxo
        // Unidades
        if (t === 'hero') return 0xFFFFFF;
        if (t === 'enemy') return 0xFF0044;
        
        return 0xFF00FF; // Magenta (Desconhecido)
    },

    renderGizmos() {
        if (!this.graphics || !window.GameState) return;
        const g = this.graphics;
        const GS = window.GameState;
        const RS = window.RenderSystem;
        
        g.clear();

        const size = window.CONFIG.MAP_SIZE;
        const camX = Math.floor(GS.camera.x / 64);
        const camY = Math.floor(GS.camera.y / 64);
        const viewDist = 40; // Aumentado o raio de visão do debug

        // 1. VARREDURA DE MAPA (ESTRUTURAS E PROPS)
        for (let y = Math.max(0, camY - viewDist); y < Math.min(size, camY + viewDist); y++) {
            for (let x = Math.max(0, camX - viewDist); x < Math.min(size, camX + viewDist); x++) {
                const cell = GS.map[y] ? GS.map[y][x] : null;
                if (!cell) continue;

                // --- DEBUG DE COLISÃO (Grid Vermelho no Chão) ---
                if (this.showGrid) {
                    // Verifica colisão no Pathfinder ou na própria célula
                    let isBlocked = false;
                    
                    // Checa Pathfinder se disponível
                    if (window.Pathfinder && window.Pathfinder.collisionCache) {
                        if (window.Pathfinder.collisionCache[y * size + x] === 0) isBlocked = true;
                    } 
                    // Fallback: Checa propriedades da célula
                    else if (cell.struct || cell.propType || cell.terrain === 'ocean') {
                        isBlocked = true;
                    }

                    if (isBlocked) {
                        const iso = RS.gridToIso(x, y);
                        g.lineStyle(2, 0xFF0000, 0.4);
                        this.drawIsoShape(g, iso.x, iso.y);
                    }
                }

                // --- DEBUG DE OBJETOS ---
                if (this.showSprites || this.showPivots || this.showFootprints) {
                    
                    // A. ESTRUTURAS (Construções)
                    if (cell.struct && cell.struct.root && cell.struct.root.x === x && cell.struct.root.y === y) {
                        this.drawEntityDebug(g, RS, cell.struct, cell.struct.type, cell.struct.visual);
                    }

                    // B. PROPS (Árvores, Rochas, Corpos)
                    // Verifica se tem visualProp ou se é um prop lógico
                    if (cell.visualProp || (cell.propType && cell.propType !== 'occupied_prop')) {
                        // Cria um objeto fake para props lógicos se não tiver visual carregado ainda
                        const visual = cell.visualProp || null;
                        this.drawEntityDebug(g, RS, { size: {w:1, h:1}, x: x, y: y }, cell.propType, visual);
                    }
                }
            }
        }

        // 2. UNIDADES MÓVEIS
        if (this.showSprites || this.showPivots) {
            const all = [...GS.entities, ...GS.enemies];
            if (GS.player) all.push(GS.player);
            
            all.forEach(ent => {
                if(ent.hp <= 0) return;
                this.drawEntityDebug(g, RS, ent, ent.role, ent.visual);
            });
        }
    },

    drawEntityDebug(g, RS, logicData, typeString, visualSprite) {
        const color = this.getTypeColor(typeString);

        // 1. FOOTPRINT (Base lógica no grid - Losango)
        if (this.showFootprints) {
            // Se tem x/y de grid (Estruturas/Props)
            if (logicData.x !== undefined && logicData.x < 10000) {
                const w = logicData.size ? logicData.size.w : 1;
                const h = logicData.size ? logicData.size.h : 1;
                this.drawIsoRect(g, logicData.x, logicData.y, w, h, color, 0.5);
            }
            // Se tem x/y de pixel (Unidades)
            else if (logicData.x > 10000 || (visualSprite && visualSprite.x)) {
                // Converte pixel para grid para desenhar o losango no pé
                const gx = Math.floor(logicData.x / 64);
                const gy = Math.floor(logicData.y / 64);
                this.drawIsoRect(g, gx, gy, 1, 1, color, 0.5);
            }
        }

        // 2. SPRITE BOX (Retângulo ao redor da imagem)
        if (this.showSprites && visualSprite) {
            const b = visualSprite.getBounds();
            const p = RS.worldContainer.toLocal(new PIXI.Point(b.x, b.y));
            
            // Desenha retângulo
            g.lineStyle(1, color, 0.9);
            g.drawRect(p.x, p.y, b.width / RS.worldContainer.scale.x, b.height / RS.worldContainer.scale.y);
        }

        // 3. PIVÔ (Ponto Zero)
        if (this.showPivots) {
            let vx, vy;
            if (visualSprite) {
                vx = visualSprite.x;
                vy = visualSprite.y;
            } else if (logicData.x < 10000) {
                // Calcula posição visual se não tiver sprite
                const iso = RS.gridToIso(logicData.x, logicData.y);
                vx = iso.x; vy = iso.y;
            }

            if (vx !== undefined) {
                g.lineStyle(2, 0xFFFF00, 1);
                g.moveTo(vx - 5, vy); g.lineTo(vx + 5, vy);
                g.moveTo(vx, vy - 5); g.lineTo(vx, vy + 5);
            }
        }
    },

    drawIsoShape(g, x, y) {
        g.moveTo(x, y - 16); g.lineTo(x + 32, y);
        g.lineTo(x, y + 16); g.lineTo(x - 32, y); g.closePath();
    },

    drawIsoRect(g, gx, gy, w, h, color, alpha) {
        if(!window.RenderSystem) return;
        const RS = window.RenderSystem;
        if (gx > 10000 || gy > 10000) return; // Segurança

        const p1 = RS.gridToIso(gx, gy);
        const p2 = RS.gridToIso(gx + w, gy);
        const p3 = RS.gridToIso(gx + w, gy + h);
        const p4 = RS.gridToIso(gx, gy + h);

        g.lineStyle(2, color, alpha || 0.5);
        g.moveTo(p1.x, p1.y - 16); 
        g.lineTo(p2.x + 32, p2.y); 
        g.lineTo(p3.x, p3.y + 16); 
        g.lineTo(p4.x - 32, p4.y); 
        g.closePath();
    },

    // =========================================================================
    // UI E DRAG & DROP
    // =========================================================================
    createDOM() {
        const div = document.createElement('div');
        div.id = 'eng-panel';
        div.style.cssText = `
            position: fixed; top: 100px; left: 100px;
            width: 500px; height: 350px; background: #111; border: 2px solid #00ff00;
            display: none; flex-direction: column; z-index: 10000; font-family: monospace;
            box-shadow: 0 0 50px rgba(0,255,0,0.2); user-select: none;
        `;

        div.innerHTML = `
            <div id="eng-header" style="background:#003300; padding:10px; color:#0f0; font-weight:bold; display:flex; justify-content:space-between; cursor: move;">
                <span>🛠️ ENGINEERING CONSOLE v1.4</span>
                <span style="cursor:pointer;" onclick="window.Engineering.toggle()">[X]</span>
            </div>
            
            <div style="display:flex; border-bottom:1px solid #333;">
                <button class="eng-tab active" onclick="window.Engineering.setTab('world', this)">MUNDO</button>
                <button class="eng-tab" onclick="window.Engineering.setTab('entities', this)">ENTIDADES</button>
                <button class="eng-tab" onclick="window.Engineering.setTab('cheats', this)">CHEATS</button>
            </div>

            <div id="eng-content" style="flex:1; padding:15px; color:#ccc; overflow-y:auto;"></div>
        `;

        // CSS Inject
        const style = document.createElement('style');
        style.innerHTML = `
            .eng-tab { flex:1; background:#111; border:none; color:#666; padding:10px; cursor:pointer; border-bottom:2px solid transparent; }
            .eng-tab:hover { background:#222; }
            .eng-tab.active { color:#0f0; border-bottom-color:#0f0; background:#1a1a1a; }
            .eng-row { display:flex; align-items:center; margin-bottom:8px; }
            .eng-row label { cursor:pointer; display:flex; align-items:center; width:100%; }
            .eng-row input { margin-right:10px; }
            .eng-btn { width:100%; background:#222; border:1px solid #444; color:#0f0; padding:8px; cursor:pointer; margin-top:5px; }
            .eng-btn:hover { background:#004400; border-color:#0f0; }
            .eng-btn.danger { color:#f55; border-color:#522; }
            .eng-btn.danger:hover { background:#400; border-color:#f00; }
        `;
        document.head.appendChild(style);
        document.body.appendChild(div);
        
        this.panel = div;
        this.setTab('world', div.querySelector('.eng-tab'));
        this.setupDrag();
    },

    setupDrag() {
        const header = document.getElementById('eng-header');
        const panel = this.panel;
        if (!header || !panel) return;

        header.addEventListener("mousedown", dragStart);
        window.addEventListener("mouseup", dragEnd);
        window.addEventListener("mousemove", drag);

        const self = this;

        function dragStart(e) {
            if (e.target.closest('span')) return; 
            self.dragState.initialX = e.clientX - self.dragState.xOffset;
            self.dragState.initialY = e.clientY - self.dragState.yOffset;
            if (e.target === header || header.contains(e.target)) self.dragState.active = true;
        }

        function dragEnd(e) {
            self.dragState.initialX = self.dragState.currentX;
            self.dragState.initialY = self.dragState.currentY;
            self.dragState.active = false;
        }

        function drag(e) {
            if (self.dragState.active) {
                e.preventDefault();
                self.dragState.currentX = e.clientX - self.dragState.initialX;
                self.dragState.currentY = e.clientY - self.dragState.initialY;
                self.dragState.xOffset = self.dragState.currentX;
                self.dragState.yOffset = self.dragState.currentY;
                panel.style.transform = "translate3d(" + self.dragState.currentX + "px, " + self.dragState.currentY + "px, 0)";
            }
        }
    },

    setTab(tab, btn) {
        this.tab = tab;
        this.panel.querySelectorAll('.eng-tab').forEach(b => b.classList.remove('active'));
        if(btn) btn.classList.add('active');
        this.renderContent();
    },

    // CORREÇÃO: Atualizei as chamadas onclick para usar window.Engineering
    renderContent() {
        const c = document.getElementById('eng-content');
        c.innerHTML = '';

        if (this.tab === 'world') {
            c.innerHTML = `
                <div class="eng-row"><label><input type="checkbox" onchange="window.Engineering.showGrid=this.checked" ${this.showGrid?'checked':''}> <span style="color:#f55">Grid Colisão (Chão)</span></label></div>
                <div class="eng-row"><label><input type="checkbox" onchange="window.Engineering.showFootprints=this.checked" ${this.showFootprints?'checked':''}> <span style="color:#0ff">Pegada Lógica (Base)</span></label></div>
                <div class="eng-row"><label><input type="checkbox" onchange="window.Engineering.showPivots=this.checked" ${this.showPivots?'checked':''}> <span style="color:#ff0">Pivôs (Ponto Zero)</span></label></div>
                <div class="eng-row"><label><input type="checkbox" onchange="window.Engineering.showSprites=this.checked" ${this.showSprites?'checked':''}> <span style="color:#f0f">Borda da Imagem (Box)</span></label></div>
                <hr style="border-color:#333">
                <div style="font-size:0.7rem; color:#888;">
                    LEGENDA:<br>
                    <span style="color:#00FF00">■ Natureza</span> | 
                    <span style="color:#0088FF">■ Rochas</span> | 
                    <span style="color:#FF0000">■ Inimigos</span> | 
                    <span style="color:#FFD700">■ Prédios</span>
                </div>
                <hr style="border-color:#333">
                <button class="eng-btn" onclick="window.Engineering.fixMap()">🔨 RECALCULAR MAPA</button>
            `;
        } 
        else if (this.tab === 'entities') {
            const count = (window.GameState.entities.length + window.GameState.enemies.length);
            c.innerHTML = `
                <div>Entidades Ativas: <b>${count}</b></div>
                <div style="font-size:10px; color:#666; margin-bottom:10px;">ID do Player: ${window.GameState.player?.id}</div>
                <button class="eng-btn" onclick="window.Engineering.healAll()">❤️ CURAR TODOS</button>
                <button class="eng-btn" onclick="window.GameState.soulThirst=0">💧 LIMPAR SEDE</button>
            `;
        }
        else if (this.tab === 'cheats') {
            c.innerHTML = `
                <button class="eng-btn" onclick="window.Engineering.cheatResources()">💰 +1000 RECURSOS</button>
                <button class="eng-btn" onclick="window.RenderSystem.drawVisitedTiles(window.GameState)">👁️ REVELAR MAPA</button>
                <button class="eng-btn" onclick="window.RaidSystem.startNightRaid(window.GameState)">⚔️ FORÇAR RAID</button>
                <button class="eng-btn danger" onclick="window.Engineering.killEnemies()">☠️ MATAR INIMIGOS</button>
                <button class="eng-btn" onclick="window.Engineering.unlockAll()">🔓 DESBLOQUEAR TUDO</button>

            `;
        }
    },

    fixMap() {
        console.log("Recalculando colisão...");
        if(window.GameEngine) window.GameEngine.fixStructuralAlignment(window.GameState);
        if(window.Pathfinder) window.Pathfinder.updateGrid(window.GameState);
        if(window.Notify) window.Notify.show("Mapa Realinhado!", "info");
    }
};

const bootEng = () => {
    if(window.GameEngine) window.Engineering.init();
    else setTimeout(bootEng, 500);
};
bootEng();


// ==========================================
// CALIBRADOR DE ESTRUTURAS v2.0 (MODO DEBUG)
// ==========================================
window.Calibrator = {
    targetType: 'nexus', 
    targetSprite: null,
    baseIso: { x: 0, y: 0 },
    active: false,
    
    init(type = 'nexus') {
        this.targetType = type;
        const GS = window.GameState;

        if (!GS) {
            console.error("[CALIBRADOR] GameState não encontrado.");
            return;
        }

        // 1. BLOQUEIA O JOGO (Para o player não andar)
        GS.isPaused = true;
        this.active = true;

        console.clear();
        console.log(`%c 🛠️ MODO CALIBRAÇÃO ATIVADO: ${this.targetType.toUpperCase()}`, "background:#004400; color:#0f0; font-weight:bold; font-size:16px; padding:5px;");
        console.log("%c O mundo está pausado para precisão. Use as SETAS. Segure SHIFT (x10).", "color:#aaa;");
        console.log("%c Digite 'Calibrator.stop()' para voltar ao jogo.", "color:#ff9800; font-style:italic;");
        
        this.findTarget();
        this.setupListeners();
    },

    setupListeners() {
        // Remove listener antigo se existir para não acumular cliques
        window.removeEventListener('keydown', this.handleKeys);
        
        this.handleKeys = (e) => {
            if(!this.active || !this.targetSprite) return;
            
            const step = e.shiftKey ? 10 : 1;
            let moved = false;

            // Bloqueia as setas de moverem a página ou o player
            if(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                e.stopPropagation();
            }

            if(e.key === 'ArrowUp')    { this.targetSprite.y -= step; moved = true; }
            if(e.key === 'ArrowDown')  { this.targetSprite.y += step; moved = true; }
            if(e.key === 'ArrowLeft')  { this.targetSprite.x -= step; moved = true; }
            if(e.key === 'ArrowRight') { this.targetSprite.x += step; moved = true; }

            if(moved) {
                this.logOffset();
                // Força um brilho no objeto para saber que ele está selecionado
                if (this.targetSprite.filters === null || this.targetSprite.filters.length === 0) {
                    const colorMatrix = new PIXI.filters.ColorMatrixFilter();
                    colorMatrix.brightness(1.5);
                    this.targetSprite.filters = [colorMatrix];
                }
            }
        };

        window.addEventListener('keydown', this.handleKeys);
    },

    findTarget() {
        const GS = window.GameState;
        const RS = window.RenderSystem;
        let found = false;
        
        // Varredura no mapa
        for(let y=0; y < GS.map.length; y++) {
            for(let x=0; x < GS.map[y].length; x++) {
                const cell = GS.map[y][x];
                // Verifica se é a raiz da estrutura
                if(cell.struct && cell.struct.type === this.targetType && cell.struct.visual && cell.struct.root.x === x) {
                    this.targetSprite = cell.struct.visual;
                    
                    // Ponto Zero Lógico (Onde o motor acha que o prédio deveria estar)
                    const iso = RS.gridToIso(x, y);
                    // Adicionamos +16 porque o RenderSystem finca o pé no centro do losango
                    this.baseIso = { x: iso.x, y: iso.y + 16 };
                    
                    // Marcador visual de auxílio (X-Ray de debug)
                    if (this.marker) this.marker.destroy();
                    this.marker = new PIXI.Graphics();
                    this.marker.lineStyle(2, 0xFF0000, 1);
                    this.marker.drawCircle(0, 0, 8);
                    this.marker.moveTo(-15, 0); this.marker.lineTo(15, 0);
                    this.marker.moveTo(0, -15); this.marker.lineTo(0, 15);
                    this.marker.x = this.baseIso.x; 
                    this.marker.y = this.baseIso.y;
                    this.marker.zIndex = 999999;
                    RS.worldContainer.addChild(this.marker);
                    
                    found = true;
                    console.log(`[Calibrator] Alvo '${this.targetType}' fixado em Grid(${x},${y})`);
                    break;
                }
            }
            if(found) break;
        }
        if(!found) console.warn(`[Calibrator] Nenhuma estrutura '${this.targetType}' encontrada.`);
    },

    logOffset() {
        // Calcula a diferença entre a posição atual do sprite e o ponto zero
        const offX = Math.round(this.targetSprite.x - this.baseIso.x);
        const offY = Math.round(this.targetSprite.y - this.baseIso.y);
        
        console.clear();
        console.log(`%c CONFIGURAÇÃO PARA DATABASE.JS:`, "color:#ffd700; font-weight:bold;");
        console.log(`%c ${this.targetType}: {`, "color:#fff");
        console.log(`%c    visualOffset: { x: ${offX}, y: ${offY} },`, "color:#0f0; font-weight:bold;");
        console.log(`%c }`, "color:#fff");
    },

    stop() {
        this.active = false;
        window.GameState.isPaused = false;
        if(this.targetSprite) this.targetSprite.filters = [];
        if(this.marker) this.marker.visible = false;
        window.removeEventListener('keydown', this.handleKeys);
        console.log("%c [Calibrator] Finalizado. Player liberado.", "color:#4caf50;");
    }
};

// Como usar:
// 1. Digite no console: Calibrator.init('nexus') ou Calibrator.init('despojos')
// 2. Ajuste com as setas.
// 3. Digite: Calibrator.stop()

