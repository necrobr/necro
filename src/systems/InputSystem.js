/**
 * @file src/systems/InputSystem.js
 * @version 0.56 - RTS Multi-Select & Precision Walk
 * @description Gerenciador de entradas. Controla seleção, ordens de movimento, 
 * construção e a lógica de memória de trabalho dos servos.
 */

window.InputSystem = {
    mouseGrid: { x: 0, y: 0 },
    mouseWorld: { wx: 0, wy: 0 },
    screenPos: { x: 0, y: 0 },
    buildMode: null,
    spawnMode: null,
    isBoxSelecting: false,
    selectionStart: { x: 0, y: 0 },
    keys: {},
    lastHoveredObject: null,

    // =========================================================================
    // 1. INICIALIZAÇÃO
    // =========================================================================
    init(canvasElement) {
        const targetCanvas = canvasElement || (window.RenderSystem?.app?.view);
        if (!targetCanvas) {
            console.error("❌ [InputSystem] Erro: Canvas não encontrado.");
            return;
        }

        // Desativa menu de contexto padrão para liberar o botão direito
        window.oncontextmenu = (e) => { e.preventDefault(); return false; };

        // Listeners do Mouse
        targetCanvas.onmousedown = (e) => this.onDown(e);
        window.onmousemove = (e) => this.onMove(e);
        window.onmouseup = (e) => this.onUp(e);
        targetCanvas.onwheel = (e) => this.onWheel(e);

        // Listeners do Teclado
        window.addEventListener('keydown', (e) => { this.keys[e.key] = true; this.onKey(e, true); });
        window.addEventListener('keyup', (e) => { this.keys[e.key] = false; this.onKey(e, false); });

        this.injectCursorStyles();
        console.log("✅ [InputSystem] v0.56 - RTS Seleção e Movimento Ativado.");
    },

    // =========================================================================
    // 2. ATUALIZAÇÃO DE COORDENADAS E CURSOR
    // =========================================================================
    updateCoords(clientX, clientY) {
        if (!window.InputHelper) return;
        const coords = window.InputHelper.screenToGrid(clientX, clientY);
        this.mouseGrid = { x: coords.gx, y: coords.gy };
        this.mouseWorld = { wx: coords.wx, wy: coords.wy };
        this.screenPos = { x: clientX, y: clientY };
    },

    // ------
    // CURSOR
    
    updateCursor(hovered) {
        const body = document.body;

        if (this.buildMode || this.spawnMode) {
            body.className = "cursor-build";
            return;
        }

        if (hovered) {
            // Se for Inimigo: Espada
            if (hovered.role === 'enemy') {
                body.className = "cursor-attack";
            }
            // Se for Estrutura ou Recurso: Engrenagem
            else if (hovered.role === 'structure' || hovered.isProp || hovered.isQuestTarget) {
                body.className = "cursor-work";
            }
            else {
                body.className = "cursor-pointer";
            }
        } else {
            body.className = "cursor-default";
        }
    },

    // =========================================================================
    // 3. EVENTOS DE MOUSE
    // =========================================================================
    // =========================================================================
    // 3. EVENTOS DE MOUSE (COMPLETO V0.60)
    // =========================================================================
    onDown(e) {
        // --- 1. BLOQUEIO DE INTERFACE (PROTEÇÃO CRÍTICA) ---
        // Se o clique atingiu qualquer elemento com a classe .ui-interactive, 
        // o InputSystem para aqui e deixa o HTML/UIManager tratar o clique.
        if (e.target.closest('.ui-interactive')) {
            // console.log("[InputSystem] Clique interceptado pela Interface.");
            return;
        }

        // --- 2. ATUALIZAÇÃO DE COORDENADAS ---
        this.updateCoords(e.clientX, e.clientY);
        const GS = window.GameState;
        if (!GS) return;
        if (e.target.closest('.ui-interactive')) {
            return; // PARA TUDO AQUI. Não calcula grid, não move player.
        }
        // Tenta detectar o que está sob o mouse no mundo 2.5D
        const hovered = window.InputHelper.findObjectUnderMouse(
            this.mouseGrid.x, this.mouseGrid.y,
            this.mouseWorld.wx, this.mouseWorld.wy
        );

        // --- 3. BOTÃO ESQUERDO (Ações e Seleção) ---
        if (e.button === 0) {
            // A. Modo de Construção Ativo
            if (this.buildMode) {
                this.executeBuild();
                return;
            }

            // B. Modo de Invocação (Spawn) Ativo
            if (this.spawnMode) {
                this.executeSpawn();
                return;
            }

            // C. Seleção de Unidades/Objetos
            if (hovered) {
                // Se não estiver segurando SHIFT, limpa a seleção anterior
                if (!this.keys['Shift']) GS.clearSelection();

                GS.selectEntity(hovered);

                if (window.InspectorPanel) window.InspectorPanel.show(hovered);
                if (window.AudioSystem) window.AudioSystem.play('unit_select');

                console.log(`[InputSystem] Selecionado: ${hovered.role || hovered.type}`);
            }
            else {
                // D. Início de Seleção em Caixa (Drag Select)
                this.isBoxSelecting = true;
                this.selectionStart = { x: e.clientX, y: e.clientY };

                if (!this.keys['Shift']) {
                    GS.clearSelection();
                    if (window.InspectorPanel) window.InspectorPanel.hide();
                }
            }
        }

        // --- 4. BOTÃO DIREITO (Ordens e Interação de Quest) ---
        if (e.button === 2) {
            // A. INTERAÇÃO DE QUEST (Sinos de Ossos / Altares)
            // Prioridade total para o Lorde se o alvo for um objetivo de campanha
            if (hovered && hovered.isQuestTarget) {
                const tx = (hovered.x < 100) ? (hovered.x * 64 + 32) : hovered.x;
                const ty = (hovered.y < 100) ? (hovered.y * 64 + 32) : hovered.y;
                const dist = Math.hypot(GS.player.x - tx, GS.player.y - ty);

                console.log(`[Quest] Interagindo com: ${hovered.id} | Distância: ${Math.floor(dist)}px`);

                if (dist < 200) {
                    // Já está perto: Toca o sino imediatamente
                    window.GameEngine.ringBell(hovered);
                    hovered.isActivated = true;
                } else {
                    // Está longe: Manda o Lorde caminhar até lá e prepara o "pendingRitual"
                    window.Notify.show("Aproximando Lorde para o Ritual...", "info");
                    GS.player.destination = { x: tx, y: ty };
                    GS.player.pendingRitual = { ...hovered, x: tx, y: ty, rawEntity: hovered };
                }
                return;
            }

            // B. COMANDOS RTS (Para unidades selecionadas)
            const controllableUnits = GS.selectedEntities.filter(u => u && u.fsm);
            if (controllableUnits.length === 0) return;

            if (hovered) {
                // Ordem de Alvo (Atacar Inimigo, Colher Recurso, Trabalhar em Prédio)
                console.log(`[InputSystem] Ordem de Alvo ->`, hovered);
                window.GameEngine?.spawnParticle(this.mouseWorld.wx, this.mouseWorld.wy, "⭕", "#00ffaa");

                controllableUnits.forEach(unit => {
                    this.injectBehaviorPriority(unit, hovered); // Define se deve focar em madeira, carne, etc.
                    if (unit.issueManualOrder) unit.issueManualOrder(hovered);
                });
            }
            else {
                // Ordem de Movimento no Chão (Caminhada Livre)
                console.log(`[InputSystem] Ordem de Marcha -> ${this.mouseGrid.x}, ${this.mouseGrid.y}`);
                window.GameEngine?.spawnParticle(this.mouseWorld.wx, this.mouseWorld.wy, "📍", "#ffffff");

                controllableUnits.forEach((unit, i) => {
                    // Formação simples com offset para não ficarem em cima um do outro
                    const spacing = 40;
                    const offsetX = (i % 3) * spacing - spacing;
                    const offsetY = Math.floor(i / 3) * spacing - spacing;

                    const groundTarget = {
                        x: this.mouseWorld.wx + offsetX,
                        y: this.mouseWorld.wy + offsetY,
                        isPositionOnly: true,
                        id: null
                    };

                    if (unit.issueManualOrder) unit.issueManualOrder(groundTarget);
                });
            }

            // Som de confirmação de ordem
            if (window.AudioSystem) window.AudioSystem.play('unit_confirm');
        }
    },

    onMove(e) {
        this.updateCoords(e.clientX, e.clientY);
        const hovered = window.InputHelper.findObjectUnderMouse(
            this.mouseGrid.x, this.mouseGrid.y,
            this.mouseWorld.wx, this.mouseWorld.wy
        );
        this.lastHoveredObject = hovered;
        this.updateCursor(hovered);
    },

    onUp(e) {
        if (e.button === 0 && this.isBoxSelecting) {
            const dragDist = Math.hypot(e.clientX - this.selectionStart.x, e.clientY - this.selectionStart.y);
            if (dragDist > 10) {
                this.performBoxSelection();
            }
            this.isBoxSelecting = false;
        }
    },

    // =========================================================================
    // 4. LÓGICA DE COMANDOS E MEMÓRIA
    // =========================================================================

    injectBehaviorPriority(unit, target) {
        if (unit.role === 'harvester') return;

        const type = (target.propType || target.type || target.role || "").toLowerCase();

        if (type.includes('tree')) unit.behaviorPriority = 'tree';
        else if (type.includes('rock') || type.includes('iron')) unit.behaviorPriority = 'rock';
        else if (type === 'corpse') unit.behaviorPriority = 'corpse';
        else if (target.role === 'enemy') unit.behaviorPriority = 'combat';
        else unit.behaviorPriority = null;
    },

    issueMoveCommand(unit, index, total) {
        if (!unit || !unit.fsm) return;

        const spacing = 45;
        const cols = Math.ceil(Math.sqrt(total));
        const dest = {
            x: this.mouseWorld.wx + (index % cols - cols / 2) * spacing,
            y: this.mouseWorld.wy + (Math.floor(index / cols) - cols / 2) * spacing
        };

        if (window.ServantStates.MoveToLocation) {
            unit.fsm.changeState(new window.ServantStates.MoveToLocation(dest));
        }
    },

    // =========================================================================
    // 5. CONSTRUÇÃO E SPAWN
    // =========================================================================


    executeBuild() {
        const GS = window.GameState;
        const db = window.DB.buildings[this.buildMode];
        if (!db) return;

        // 1. VERIFICAÇÃO DE RAIO DE VONTADE (ÂNCORA)
        // O jogador só pode construir perto do Lorde ou perto do Nexus
        // Se ainda não tiver Nexus (inicio do jogo), permite construir onde quiser (para o primeiro Nexus)
        if (GS.nexusPos) {
            const distToLord = Math.hypot(this.mouseWorld.wx - GS.player.x, this.mouseWorld.wy - GS.player.y);
            const distToNexus = Math.hypot(this.mouseWorld.wx - GS.nexusPos.x, this.mouseWorld.wy - GS.nexusPos.y);
            const maxBuildDist = 450;

            // Se estiver longe de ambos, bloqueia
            if (distToLord > maxBuildDist && distToNexus > maxBuildDist) {
                window.Notify.show("O VAZIO É MUITO FORTE AQUI. Aproxime o Lorde.", "error");
                window.GameEngine.spawnParticle(this.mouseWorld.wx, this.mouseWorld.wy, "❌", "#ff0000");
                return;
            }
        }

        // 2. VERIFICAÇÃO DE CUSTO (Com Auto-Notificação corrigida)
        // Passamos 'true' para que o GameState diga: "Falta Ferro Vil"
        if (!GS.checkCost(db.cost, true)) {
            if (window.AudioSystem) window.AudioSystem.play('error');
            return;
        }

        // 3. VERIFICAÇÃO DE TERRENO (Colisão)
        const w = db.size?.w || 1;
        const h = db.size?.h || 1;
        let canPlace = true;

        for (let iy = 0; iy < h; iy++) {
            for (let ix = 0; ix < w; ix++) {
                const tx = this.mouseGrid.x + ix;
                const ty = this.mouseGrid.y + iy;

                // Limites do mapa
                if (tx < 0 || ty < 0 || tx >= window.CONFIG.MAP_SIZE || ty >= window.CONFIG.MAP_SIZE) {
                    canPlace = false; break;
                }

                const cell = GS.map[ty][tx];

                // Bloqueia se tiver estrutura, prop (árvore/pedra) ou água
                // Nota: 'cuttree' (toco) e 'corpse' não bloqueiam construção, eles são esmagados
                if (cell.struct || (cell.propType && !['cuttree', 'corpse'].includes(cell.propType)) || cell.terrain === 'ocean') {
                    canPlace = false; break;
                }
            }
        }

        // 4. EXECUÇÃO
        if (canPlace) {
            GS.payCost(db.cost);

            // Limpa o terreno antes de registrar (esmaga tocos e corpos)
            for (let iy = 0; iy < h; iy++) {
                for (let ix = 0; ix < w; ix++) {
                    const cell = GS.map[this.mouseGrid.y + iy][this.mouseGrid.x + ix];
                    if (cell.propType) {
                        cell.propType = null; // Limpa o dado lógico
                        if (window.RenderSystem) window.RenderSystem.removePropSprite(cell); // Limpa o visual
                    }
                }
            }

            GS.registerBuilding(this.mouseGrid.x, this.mouseGrid.y, this.buildMode);

            // Cria o sprite visual da construção
            if (window.RenderSystem) {
                window.RenderSystem.addBuildingSprite(this.mouseGrid.x, this.mouseGrid.y, this.buildMode);
            }

            if (window.AudioSystem) window.AudioSystem.play('build');
            window.GameEngine.spawnParticle(this.mouseWorld.wx, this.mouseWorld.wy, "CONSTRUÍDO", "#00ff00");

            // Se não segurar SHIFT, sai do modo construção
            if (!this.keys['Shift']) {
                this.buildMode = null;
                document.body.className = "cursor-default";
            }
        } else {
            window.Notify.show("Solo obstruído ou instável.", "error");
            if (window.AudioSystem) window.AudioSystem.play('error');
        }
    },

    executeSpawn() {
        const GS = window.GameState;
        const db = window.DB.servants[this.spawnMode];
        if (GS.checkCost(db.cost)) {
            window.GameEngine?.buyServant(this.spawnMode, this.mouseWorld.wx, this.mouseWorld.wy);
            if (!this.keys['Shift']) this.spawnMode = null;
        } else {
            window.Notify?.show("Faltam almas ou materiais para o nascimento.", "error");
        }
    },

    // =========================================================================
    // 6. UTILITÁRIOS E ESTILOS
    // =========================================================================
    setSpawnMode(role) { this.buildMode = null; this.spawnMode = role; },
    setBuildMode(type) { this.spawnMode = null; this.buildMode = type; },

    onWheel(e) {
        // Bloqueia se o mouse estiver sobre algum painel de UI
        if (e.target.closest('.ui-interactive')) return;

        e.preventDefault();

        if (window.GameState && window.UI) {
            // Se rodar o scroll para cima (e.deltaY < 0), aumenta zoom. Para baixo, diminui.
            const direction = (e.deltaY < 0) ? 0.1 : -0.1;
            window.UI.applyZoom(window.GameState.camera.zoom + direction);
        }
    },

    onKey(e, down) {
        this.keys[e.key] = down;
        if (down && e.key === 'Escape') {
            this.buildMode = null;
            this.spawnMode = null;
            window.GameState.clearSelection();
            if (window.InspectorPanel) window.InspectorPanel.hide();
        }
        if (e.key === 'F9') return; // NÃO bloqueie o F9, deixe o DebugSystem ouvir!

        if (down && e.key.toLowerCase() === 'q') {
            const GS = window.GameState;
            // O jogador usa a magia que ele tiver "equipada" ou a última desbloqueada
            if (GS.unlockedSpells && GS.unlockedSpells.length > 0) {
                const activeSpell = GS.unlockedSpells[GS.unlockedSpells.length - 1];
                GS.player.castSpell(activeSpell);
            }
        }
    },

    performBoxSelection() {
        const GS = window.GameState;
        const RS = window.RenderSystem;
        if (!GS || !RS.worldContainer) return;

        const startWorld = RS.worldContainer.toLocal(new PIXI.Point(this.selectionStart.x, this.selectionStart.y));
        const endWorld = RS.worldContainer.toLocal(new PIXI.Point(this.screenPos.x, this.screenPos.y));

        const left = Math.min(startWorld.x, endWorld.x);
        const right = Math.max(startWorld.x, endWorld.x);
        const top = Math.min(startWorld.y, endWorld.y);
        const bottom = Math.max(startWorld.y, endWorld.y);

        let count = 0;
        GS.entities.forEach(ent => {
            if (ent.hp <= 0 || ent.role === 'structure' || ent.role === 'enemy') return;
            const iso = RS.gridToIsoFromPixel(ent.x, ent.y);
            if (iso.x >= left && iso.x <= right && iso.y >= top && iso.y <= bottom) {
                GS.selectEntity(ent);
                count++;
            }
        });
        console.log(`[InputSystem] Seleção em caixa finalizada. Unidades selecionadas: ${count}`);
    },

    // =========================================================================
    // 7. INJEÇÃO DE ESTILOS DE CURSOR
    // =========================================================================

    injectCursorStyles() {
        // 1. Localiza a DIV que o JS usa para o cursor (se existir)
        // Se o seu ID for diferente de 'seu-cursor', ajuste aqui.
        const customCursorDiv = document.querySelector('[id*="cursor"]');
        if (customCursorDiv) {
            customCursorDiv.style.pointerEvents = 'none'; // Impede a DIV de bloquear o clique
            customCursorDiv.style.position = 'fixed';
            customCursorDiv.style.zIndex = '999999';
        }

        if (document.getElementById('cursor-styles')) return;

        const style = document.createElement('style');
        style.id = 'cursor-styles';
        style.innerHTML = `
        /* 1. O CORPO DO JOGO: Deve permitir cliques e definir o cursor visual */
        body, html {
            cursor: url('assets/ui/cursor_arrow.png'), auto !important;
            margin: 0; padding: 0;
        }

        /* 2. O CANVAS (O JOGO): Deve estar acessível e herdar o cursor */
        canvas {
            pointer-events: auto !important;
            z-index: 1;
            cursor: inherit;
        }

        /* 3. A CAMADA DE UI: Deve ser um 'fantasma' (clique passa através dela) */
        #ui-layer {
            pointer-events: none !important;
            z-index: 1000;
        }

        /* 4. ELEMENTOS INTERATIVOS: Devem 'capturar' o clique de volta */
        .ui-interactive, 
        .cat-btn, 
        .slot, 
        .cmd-btn, 
        button, 
        .slot-mystic, 
        .grid-slot,
        .slot-box {
            pointer-events: auto !important;
            cursor: url('assets/ui/cursor_hand.png'), pointer !important;
        }

        /* 5. CURSORES ESPECÍFICOS */
        .cursor-work    { cursor: url('assets/ui/cursor_gear.png') 16 16, cell !important; }
        .cursor-attack  { cursor: url('assets/ui/cursor_sword.png') 16 16, crosshair !important; }
        .cursor-build   { cursor: url('assets/ui/cursor_hammer.png') 16 16, crosshair !important; }
    `;
        document.head.appendChild(style);
    },
};