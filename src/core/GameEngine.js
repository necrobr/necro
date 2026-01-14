// src/core/GameEngine.js
// Version: 23.0 (Performance Optimized: No Array Spreading)

window.GameEngine = {
    // --- ESTADO GERAL ---
    running: false,
    started: false,
    selectedMapType: 'forest',
    inDungeon: false,

    // --- CONTROLE DE SPAWN E TEMPO ---
    spawnTimer: 0,
    spawnRate: 600,
    maxEnemies: 60,

    // --- EFEITOS ---
    hitStop: 0.5,
    screenShake: 1,

    // =========================================================================
    // CONFIGURAÇÃO DE LOOT (DROP TABLES) - NOVO
    // =========================================================================
    lootTables: {
        'scavenger': [
            { type: 'resource', id: 'bone', min: 1, max: 2, chance: 0.4 },
            { type: 'resource', id: 'souls', min: 5, max: 10, chance: 1.0 },
            { type: 'item', id: 'rusty_sword', chance: 0.05 }, // 5% de chance
            { type: 'item', id: 'ragged_tunic', chance: 0.05 }
        ],
        'void_caster': [
            { type: 'resource', id: 'essence_impure', min: 1, max: 3, chance: 0.6 },
            { type: 'resource', id: 'souls', min: 20, max: 40, chance: 1.0 },
            { type: 'item', id: 'ring_of_greed', chance: 0.02 } // Raro
        ],
        'void_tank': [
            { type: 'resource', id: 'iron', min: 5, max: 10, chance: 0.8 },
            { type: 'resource', id: 'dark_steel', min: 1, max: 1, chance: 0.1 },
            { type: 'resource', id: 'souls', min: 50, max: 100, chance: 1.0 },
            { type: 'item', id: 'bone_plate', chance: 0.08 }
        ],
        'boss_nyxara': [
            { type: 'resource', id: 'dark_steel', min: 10, max: 20, chance: 1.0 },
            { type: 'resource', id: 'essence_pure', min: 5, max: 10, chance: 1.0 },
            { type: 'item', id: 'nyxara_eye', chance: 1.0 } // Garantido
        ]
    },
    // =========================================================================
    // INICIALIZAÇÃO DO GAME ENGINE
    //  ========================================================================
    init() {
        console.log("[GameEngine] Engine v23.0 (Otimizada) carregada.");
    },

    // Aplica as configurações salvas no Launcher (Debug, Fog, Inimigos)
    applyLauncherSettings() {
        const settingsRaw = localStorage.getItem('necrocity_settings');
        if (!settingsRaw) return;

        const settings = JSON.parse(settingsRaw);

        // Aplica o Modo Debug Global
        if (settings.debugEnabled) {
            window.GameState.debugMode = true;
            if (window.DebugSystem) {
                window.DebugSystem.active = true;
                window.DebugSystem.toggle(); // Garante que o painel apareça no boot se on
            }
        }

        // Aplica neblina
        window.CONFIG.FOG_ENABLED = settings.fogEnabled;

        // Aplica inimigos
        window.GameState.disableEnemies = settings.disableEnemies;
    },
    // =========================================================================
    // SISTEMA DE LOOT (NOVO)
    // =========================================================================
    generateLoot(enemy) {
        // Agora busca no Database centralizado
        const table = window.DB.lootTables[enemy.type];
        if (!table) return;

        const GS = window.GameState;

        table.forEach(entry => {
            if (Math.random() <= entry.chance) {
                // --- DROP DE ITEM (EQUIPAMENTO) ---
                if (entry.type === 'item') {
                    if (window.EquipmentSystem) {
                        window.EquipmentSystem.addItem(entry.id);

                        // Efeito Visual Épico para Itens
                        if (this.spawnVisualParticle) {
                            this.spawnVisualParticle(enemy.x, enemy.y, 'loot_beam');
                        }
                        this.spawnParticle(enemy.x, enemy.y - 60, "ITEM RARO!", "#ffd700");
                        if (window.AudioSystem) window.AudioSystem.play('victory');

                        // Notificação na UI
                        const itemName = window.DB.items[entry.id]?.name || entry.id;
                        if (window.Notify) window.Notify.show(`Drop: ${itemName}`, "success");
                    }
                }
                // --- DROP DE RECURSO ---
                else if (entry.type === 'resource') {
                    const amount = Math.floor(Math.random() * (entry.max - entry.min + 1)) + entry.min;
                    GS.addResource(entry.id, amount);

                    // Cores por tipo de recurso
                    let color = "#ffffff";
                    if (entry.id === 'souls') color = "#00ffff"; // Ciano
                    if (entry.id === 'dark_steel') color = "#a020f0"; // Roxo Vazio
                    if (entry.id === 'bone') color = "#aaaaaa"; // Cinza
                    if (entry.id === 'essence_pure') color = "#ffd700"; // Dourado

                    this.spawnParticle(enemy.x + (Math.random() * 40 - 20), enemy.y - 30, `+${amount}`, color);
                }
            }
        });
    },
    /**
         * Sincroniza a colisão do grid com os tamanhos atuais das estruturas no Database.
         * Resolve o problema de "tiles fantasmas" e atualiza o tamanho do Nexus conforme o nível.
         * @param {Object} GS - Referência ao GameState
         */

    fixStructuralAlignment(GS) {
        // SEGURANÇA: Se o mapa não existe ou está vazio, aborta.
        if (!GS || !GS.map || GS.map.length === 0) {
            console.warn("[GameEngine] Mapa vazio. Pulando realinhamento estrutural.");
            return;
        }

        const map = GS.map;
        const size = map.length; // Usa o tamanho real do array, não o CONFIG
        const DB = window.DB.buildings;

        console.log("[GameEngine] Realinhando integridade estrutural...");

        // PASSO 1: Limpeza de Segurança
        for (let y = 0; y < size; y++) {
            // Segurança extra para linha vazia
            if (!map[y]) continue;

            for (let x = 0; x < size; x++) {
                if (map[y][x].struct && map[y][x].struct.type === 'occupied_tile') {
                    map[y][x].struct = null;
                }
            }
        }

        // PASSO 2: Re-mapeamento
        for (let y = 0; y < size; y++) {
            if (!map[y]) continue;

            for (let x = 0; x < size; x++) {
                const cell = map[y][x];

                if (cell.struct && cell.struct.type !== 'occupied_tile') {
                    const type = cell.struct.type;
                    const structInfo = DB[type];

                    if (!structInfo) continue;

                    // Determina tamanho
                    let w = 1, h = 1;
                    if (type === 'nexus') {
                        const lvlData = structInfo.sizeByLevel[GS.nexusLevel] || structInfo.sizeByLevel[1];
                        w = lvlData.w; h = lvlData.h;
                    } else {
                        w = structInfo.size ? structInfo.size.w : 1;
                        h = structInfo.size ? structInfo.size.h : 1;
                    }

                    // Preenche ocupação
                    for (let iy = 0; iy < h; iy++) {
                        for (let ix = 0; ix < w; ix++) {
                            if (iy === 0 && ix === 0) continue;

                            const targetX = x + ix;
                            const targetY = y + iy;

                            // Verifica limites antes de escrever
                            if (targetY < size && targetX < size && map[targetY] && map[targetY][targetX]) {
                                map[targetY][targetX].struct = {
                                    type: 'occupied_tile',
                                    root: { x: x, y: y },
                                    parentType: type
                                };
                            }
                        }
                    }
                    GS.registerBuilding(x, y, type);
                }
            }
        }
        console.log("[GameEngine] Realinhamento concluído.");
    },


    // =========================================================================
    // SELEÇÃO DE TIPO DE MAPA ANTES DO INÍCIO
    // =========================================================================
    selectMap(type) {
        console.log(`[GameEngine] selectMap chamado com: ${type}`);
        this.selectedMapType = type;
        localStorage.setItem('necrocity_map_type', type);

        if (window.UI) window.UI.switchScene('scene-game');
        if (window.AudioSystem) window.AudioSystem.tryResume();

        setTimeout(() => this.start(), 100);
    },
    // =========================================================================
    // sistema de som do boss de sino
    // =========================================================================
    ringBell(bellEntity) {
        const GS = window.GameState;

        // 1. Validação
        if (bellEntity.isActivated) return;

        bellEntity.isActivated = true;
        GS.questData.bellsRung = (GS.questData.bellsRung || 0) + 1;

        // 2. Feedback Visual e Sonoro
        if (GS.player) {
            GS.player.state = 'cast'; // Animação de conjuração
            this.spawnParticle(GS.player.x, GS.player.y - 100, "RITUAL!", "#ffffff");
        }

        // Efeito no Sino (Muda a cor para Roxo/Ativado)
        if (bellEntity.visual) {
            bellEntity.visual.tint = 0xa020f0;
            // Opcional: Adicionar um brilho pulsante via shader ou partícula persistente
            this.spawnVisualParticle(bellEntity.x, bellEntity.y, 'ritual_glow');
        }

        this.triggerImpact(25); // Screen shake médio
        if (window.AudioSystem) window.AudioSystem.play('thunder');
        if (window.AudioSystem) window.AudioSystem.play('bell');


        // =========================================================
        // LÓGICA DO PRIMEIRO SINO (DESBLOQUEIO DE MAGIA)
        // =========================================================

        if (GS.questData.bellsRung === 1) {

            // Efeito visual imediato no sino (vibração)
            if (bellEntity.visual) {
                // Simulação de vibração visual rápida (escala sobe e desce)
                let vibrate = setInterval(() => {
                    bellEntity.visual.scale.x = (Math.random() * 0.1) + 0.9;
                }, 50);
                setTimeout(() => { clearInterval(vibrate); bellEntity.visual.scale.set(1); }, 1500);
            }

            // Som de "Resposta" da floresta (longe)
            setTimeout(() => {
                if (window.AudioSystem) window.AudioSystem.play('nyxara_roar'); // Som de monstro distante
                this.triggerImpact(15); // Tremor leve na tela
            }, 800);

            // Inicia a Narrativa após o susto
            setTimeout(() => {
                // Desbloqueia magia
                if (!GS.unlockedSpells) GS.unlockedSpells = [];
                if (!GS.unlockedSpells.includes('ancient_spark')) {
                    GS.unlockedSpells.push('ancient_spark');
                    GS.activeSpellId = 'ancient_spark';
                }

                if (window.NarrativeSystem) {
                    window.NarrativeSystem.trigger('MEMORY_OF_FIRE');
                }

                if (window.CampaignSystem) window.CampaignSystem.startQuest('saga_forge_memory', 'main');

            }, 2000); // Delay maior para deixar o clima pesar
        }

        // Lógica dos outros sinos (2 e 3)...
        if (GS.questData.bellsRung >= 3) {
            setTimeout(() => this.triggerBossManifestation(), 2000);
        }

        // Atualiza UI e Salva
        if (window.UI) window.UI.updateBossUI(); // Atualiza os ícones de sino na HUD
        GS.saveGame();
    },

    async triggerBossManifestation() {
        const GS = window.GameState;
        if (GS.questData.nyxaraSpawned) return;

        GS.questData.nyxaraSpawned = true;
        GS.isPaused = true; // Pausa a IA comum para a cinemática

        window.Notify.show("O SILÊNCIO FOI QUEBRADO. ELA VEM.", "error");

        // 1. Focar câmera na Árvore Mãe
        const motherTree = GS.entities.find(e => e.type === 'mother_tree');
        if (motherTree && window.NarrativeSystem) {
            await window.NarrativeSystem.animateCamera(motherTree, 1.5, 3000);
        }

        // 2. Spawn da Nyxara
        if (window.BossNyxara) {
            const spawnX = motherTree ? motherTree.x : GS.nexusPos.x;
            const spawnY = motherTree ? motherTree.y + 100 : GS.nexusPos.y;

            const nyxara = new window.BossNyxara(spawnX, spawnY);
            GS.enemies.push(nyxara);
            GS.activeBoss = nyxara; // UI agora sabe que deve mostrar a barra de HP
        }

        // 3. Efeitos de Clima (Troca para VOID imediatamente)
        if (window.WeatherSystem) window.WeatherSystem.setWeather('void');

        // 4. Retomar Jogo
        setTimeout(() => {
            GS.isPaused = false;
            if (window.AudioSystem) window.AudioSystem.setMood('combat');
        }, 2000);
    },


    // Discover a new vendor POI
    discoverVendor(poi) {
        const GS = window.GameState;
        const vendorId = poi.type; // ex: 'bone_caravan'

        if (!GS.discoveredVendors.includes(vendorId)) {
            GS.discoveredVendors.push(vendorId);
            GS.activeVendorId = vendorId; // Torna o último encontrado o ativo

            // Feedback Narrativo
            window.GameEngine.spawnParticle(poi.x, poi.y - 60, "🤝 CONEXÃO ESTABELECIDA", "#c5a059");
            window.Notify.show(`Novo Vendedor: ${window.DB.vendors[vendorId].name}`, "success");

            if (window.AudioSystem) window.AudioSystem.play('victory');

            // Abre o inventário automaticamente para mostrar o novo mercado
            setTimeout(() => window.UI.toggleInventory(), 1000);
        }
    },

    // =========================================================================
    // INICIALIZAÇÃO DO JOGO (VERSÃO FINAL BLINDADA)
    // =========================================================================
    async start() {
        if (this.started) return;

        // Feedback visual inicial
        if (window.UI) window.UI.showLoading("Ancorando Realidade...");

        const forcedMap = localStorage.getItem('necrocity_map_type');
        if (forcedMap) this.selectedMapType = forcedMap;

        // Validação de Dependências
        if (!window.MapSystem || !window.GameState || !window.RenderSystem) {
            console.error("FATAL: Sistemas críticos não carregados.");
            return;
        }

        this.started = true;
        this.running = true;

        console.log("[GameEngine] Boot iniciado...");

        try {
            // 1. Inicializa Sistemas
            if (!window.RenderSystem.app) await window.RenderSystem.init();
            if (window.InputSystem) window.InputSystem.init(window.RenderSystem.app.view);
            if (window.AudioSystem) window.AudioSystem.init();
            if (window.UI) window.UI.init();
            if (window.DebugSystem) window.DebugSystem.init();

            // 2. Carrega Save
            this.applySettings();
            let hasSave = false;
            try { hasSave = window.GameState.loadGame(); } catch (e) { console.error("Erro Load:", e); }

            // Delay técnico
            await new Promise(r => setTimeout(r, 100));

            // =================================================================
            // LOGICA DE RESTAURAÇÃO
            // =================================================================
            if (hasSave && window.GameState.isLoadedSafely) {
                console.log("[GameEngine] Save encontrado.");

                // A. Validação do Mapa
                if (!window.GameState.map || window.GameState.map.length === 0) {
                    console.warn("[GameEngine] Mapa vazio. Regenerando...");
                    window.MapSystem.generate(window.GameState.mapType || this.selectedMapType);

                    // Reposiciona Player
                    if (window.GameState.nexusPos && window.GameState._playerData) {
                        window.GameState._playerData.x = window.GameState.nexusPos.x;
                        window.GameState._playerData.y = window.GameState.nexusPos.y + 128;
                    }
                } else {
                    this.fixStructuralAlignment(window.GameState);
                }

                // B. Hidratação
                window.GameState.hydrateEntities();

            } else {
                // NOVO JOGO
                console.log("[GameEngine] Novo Jogo.");
                window.GameState.init();
                window.MapSystem.generate(this.selectedMapType);
            }

            // =================================================================
            // PREPARAÇÃO PRÉ-LOOP (CORREÇÕES)
            // =================================================================

            // 1. Player Fallback
            if (!window.GameState.player) {
                const nx = window.GameState.nexusPos ? window.GameState.nexusPos.x : 500;
                const ny = window.GameState.nexusPos ? window.GameState.nexusPos.y : 500;
                window.GameState.player = new window.Player(nx, ny + 128);
            }

            // 2. Logística
            window.GameState.recalculateStorage();

            // 3. Grid de Colisão (Pathfinder)
            if (window.Pathfinder && window.Pathfinder.updateGrid) {
                if (window.GameState.map && window.GameState.map.length > 0) {
                    window.Pathfinder.updateGrid(window.GameState);
                }
            }

            // 4. Física (Hash Espacial)
            if (window.PhysicsTool && window.PhysicsTool.rebuildHash) {
                const allUnits = [...window.GameState.entities, ...window.GameState.enemies];
                if (window.GameState.player) allUnits.push(window.GameState.player);
                window.PhysicsTool.rebuildHash(allUnits);
            }

            // 5. Renderização Inicial (Com Proteção de UI)
            // --- CORREÇÃO DO ERRO AQUI ---
            if (window.UI) {
                const loaderTxt = document.getElementById('loading-text');
                if (loaderTxt) loaderTxt.innerText = "Materializando Mundo...";
            }

            if (window.RenderSystem && window.RenderSystem.buildWorld) {
                await window.RenderSystem.buildWorld(window.GameState);
            }

            // 6. Jobs e Câmera
            if (window.JobSystem) window.JobSystem.scanMap();

            if (window.GameState.player) {
                const p = window.GameState.player;
                if (window.RenderSystem.gridToIsoFromPixel) {
                    const iso = window.RenderSystem.gridToIsoFromPixel(p.x, p.y);
                    window.GameState.camera.x = iso.x;
                    window.GameState.camera.y = iso.y;
                }
            }

            // =================================================================
            // INÍCIO DO LOOP
            // =================================================================
            console.log("[GameEngine] Entrando no Loop.");

            requestAnimationFrame(() => this.loop());

            if (window.UI) window.UI.hideLoading();
            if (window.DebugSystem && window.GameState.debugMode) window.DebugSystem.updateVisuals();

        } catch (err) {
            console.error("FATAL ERROR IN START:", err);
            // Tenta remover o loading para não travar a tela preta
            if (window.UI) window.UI.hideLoading();
        }
    },


    // =========================================================================
    // APLICA CONFIGURAÇÕES SALVAS DO LAUNCHER
    // =========================================================================
    // src/core/GameEngine.js

    applySettings() {
        const settingsRaw = localStorage.getItem('necrocity_settings');
        if (settingsRaw) {
            try {
                const s = JSON.parse(settingsRaw);

                window.GameState.disableEnemies = !!s.disableEnemies;
                // --- logica de audio --
                if (window.AudioSystem && window.AudioSystem.initialized) {
                    window.AudioSystem.updateVolumes();
                }


                // --- NOVA LÓGICA UNIFICADA ---
                if (s.debugEnabled) {
                    console.log("[GameEngine] Engineering Mode ATIVADO.");
                    window.GameState.debugMode = true;

                    // Chama o novo painel unificado
                    if (window.Engineering) {
                        window.Engineering.active = true;
                        // Força abertura visual
                        if (window.Engineering.panel) window.Engineering.panel.style.display = 'flex';
                        window.Engineering.initGraphics();
                    }
                }

                // Configurações de Áudio
                if (window.AudioSystem && s.masterVolume !== undefined) {
                    window.AudioSystem.setVolume(s.masterVolume);
                }

            } catch (e) {
                console.error("Erro config:", e);
            }
        }
    },


    // =========================================================================
    // GAME LOOP (FRAME A FRAME)
    // =========================================================================
    loop() {
        if (!this.running) return;

        // Monitor de Performance (Opcional)
        if (window.Perf) window.Perf.tick(window.GameState);

        try {
            // HitStop (Congelamento de impacto para "Juice")
            if (this.hitStop > 0) {
                this.hitStop--;
                if (window.RenderSystem) window.RenderSystem.sync(window.GameState);
                requestAnimationFrame(() => this.loop());
                return;
            }

            // --- LÓGICA (UPDATE) ---
            if (window.Perf) window.Perf.startLogic();
            this.update();
            if (window.Perf) window.Perf.endLogic();

            // --- RENDERIZAÇÃO ---
            if (window.RenderSystem && window.RenderSystem.sync) {
                // Screen Shake (Tremor de Tela)
                if (this.screenShake > 0) {
                    const power = this.screenShake;
                    const dx = (Math.random() - 0.5) * power;
                    const dy = (Math.random() - 0.5) * power;
                    if (window.RenderSystem.worldContainer) {
                        window.RenderSystem.worldContainer.position.x += dx;
                        window.RenderSystem.worldContainer.position.y += dy;
                    }
                    this.screenShake *= 0.85; // Decaimento
                    if (this.screenShake < 0.5) this.screenShake = 0;
                }

                // Sincroniza estado visual
                window.RenderSystem.sync(window.GameState);
            }
            if (window.Perf) window.Perf.endRender();

        } catch (e) {
            console.error("FATAL: GameEngine Crash:", e);
            // Tenta recuperar em vez de travar tudo
            // this.running = false; 
        }

        requestAnimationFrame(() => this.loop());
    },

    // src/core/GameEngine.js

    // ... (código anterior mantido) ...

    // =========================================================================
    // UPDATE PRINCIPAL (LÓGICA DE JOGO)
    // =========================================================================
    update() {
        // 1. ESTA LINHA DEVE SER A PRIMEIRA!
        const GS = window.GameState;
        if (!GS) return;

        this.spawnTimer++;

        // 2. Pausa (Exceto na Dungeon)
        if (GS.isPaused && !this.inDungeon) return;

        // 3. Sobrevivência
        if (GS.updateThirst) GS.updateThirst();

        // 4. Projéteis e Cooldowns
        if (window.ProjectileSystem) {
            window.ProjectileSystem.update();
            if (window.ProjectileSystem.updateSingularities) window.ProjectileSystem.updateSingularities();
        }
        if (window.InputSystem && window.InputSystem.updateCooldowns) {
            window.InputSystem.updateCooldowns();
        }

        // 5. Combate Periódico
        if (this.spawnTimer % 60 === 0) {
            this.updateCombatLogic(GS);
        }

        // 6. Efeitos Visuais Periódicos
        if (this.spawnTimer % 120 === 0) {
            if (GS.resources.essence_impure > 0) {
                GS.entities.forEach(ent => {
                    if (ent.role === 'structure' && ent.type === 'temple') {
                        this.spawnParticle(ent.x, ent.y - 40, "✨", "#00ffff");
                    }
                });
            }
        }

        // 7. Dungeon Manager
        if (window.DungeonManager && window.DungeonManager.update) {
            window.DungeonManager.update();
        }

        // 8. Reset Pathfinder
        if (window.Pathfinder && window.Pathfinder.resetFrame) window.Pathfinder.resetFrame();

        // 9. Física Otimizada
        if (window.PhysicsTool && GS.entities) {
            const activeUnits = [];
            const checkPhysics = (u) => {
                if (u && u.hp > 0 && u.role !== 'structure' && u.state !== 'dead') {
                    activeUnits.push(u);
                }
            };
            GS.entities.forEach(checkPhysics);
            GS.enemies.forEach(checkPhysics);
            if (GS.player) checkPhysics(GS.player);

            window.PhysicsTool.rebuildHash(activeUnits);
        }

        // 10. Ciclo Dia/Noite
        GS.dayNight += (this.daySpeed || 0.005);
        if (GS.dayNight >= 100) {
            GS.dayNight = 0;
            GS.stats.days++;
            if (window.MapSystem && window.MapSystem.checkRespawn) window.MapSystem.checkRespawn(GS);
            if (window.WeatherSystem && window.WeatherSystem.checkWeather) window.WeatherSystem.checkWeather(GS);
            if (window.UI) window.UI.updateLabels();
        }

        // 11. Sistemas Auxiliares
        if (window.JobSystem) window.JobSystem.update();
        if (window.FogSystem) window.FogSystem.update();

        // 12. Player e Câmera
        if (GS.player) {
            GS.player.update();
            let camTarget = GS.player;
            if (GS.cameraTarget && GS.cameraTarget.hp > 0) {
                camTarget = GS.cameraTarget;
            } else {
                GS.cameraTarget = null;
            }
            const isoX = (camTarget.x / 64 - camTarget.y / 64) * 32;
            const isoY = (camTarget.x / 64 + camTarget.y / 64) * 16;
            GS.camera.x += (isoX - GS.camera.x) * 0.1;
            GS.camera.y += (isoY - GS.camera.y) * 0.1;
        }

        // 13. Inimigos
        if (!GS.disableEnemies) {
            if (window.RaidSystem) window.RaidSystem.update();
            else if (Math.random() < 0.001) this.spawnRoamingEnemy();

            for (let i = GS.enemies.length - 1; i >= 0; i--) {
                let en = GS.enemies[i];
                if (en.update) en.update();
                if (en.hp > 0 && en.state !== 'dead' && window.PhysicsTool) window.PhysicsTool.resolve(en);
                if (en.role === 'removed') {
                    if (en.visual) { en.visual.destroy(); en.visual = null; }
                    GS.enemies.splice(i, 1);
                    GS.stats.enemiesKilled++;
                }
            }
        }

        // 14. Entidades
        for (let i = GS.entities.length - 1; i >= 0; i--) {
            let ent = GS.entities[i];
            if (ent.update) ent.update();
            if (ent.hp > 0 && ent.state !== 'dead' && ent.role !== 'structure' && window.PhysicsTool) {
                window.PhysicsTool.resolve(ent);
            }
            if (ent.role === 'removed') {
                if (ent.visual) { ent.visual.destroy(); ent.visual = null; }
                GS.entities.splice(i, 1);
            }
        }

        // 15. Partículas
        if (window.ParticleSystem) window.ParticleSystem.update();

        // 16. Narrativa (Pausa Lógica se ativo)
        if (window.NarrativeSystem && window.NarrativeSystem.active) {
            window.NarrativeSystem.update();
            return;
        }

        // 17. Lógicas de Manto (General/Tyrant)
        if (GS.mantleLevels['general'] >= 2) {
            GS.entities.forEach(ent => {
                if (ent.role !== 'hero' && ent.role !== 'structure') {
                    const dist = Math.hypot(ent.x - GS.player.x, ent.y - GS.player.y);
                    ent.speedMultiplier = (dist < 300) ? 1.2 : 1.0;
                }
            });
        }

        // 18. Checagem de Boss (Nyxara)
        if (GS.questData && GS.questData.bellsRung >= 3 && !GS.questData.nyxaraSpawned && !GS.questData.nyxaraDefeated) {
            this.triggerBossManifestation();
        }

        // 19. Pressão da Floresta (Ambiente)
        this.updateNyxarasPressure();

    }, // <--- FIM DA FUNÇÃO UPDATE

    // =========================================================================
    // FUNÇÕES AUXILIARES (FORA DO UPDATE)
    // =========================================================================

    updateNyxarasPressure() {
        const GS = window.GameState;
        if (GS.mapType !== 'dark_forest') return;

        // A cada 30 segundos de jogo (aprox 1800 frames)
        if (this.spawnTimer % 1800 === 0) {
            this.triggerImpact(15);
            window.Notify.show("A FLORESTA GRITA...", "error");

            GS.enemies.forEach(en => {
                en.speed *= 1.2;
                if (en.visual) en.visual.tint = 0xff00ff;
            });

            setTimeout(() => {
                GS.enemies.forEach(en => {
                    en.speed /= 1.2;
                    if (en.visual) en.visual.tint = 0xffffff;
                });
            }, 5000);
        }
    },

    // =========================================================================
    // LÓGICA DE COMBATE
    // =========================================================================
    updateCombatLogic(GS) {
        // Torres Atiram
        for (let i = 0; i < GS.entities.length; i++) {
            const ent = GS.entities[i];
            if (ent.role === 'structure' && ent.type === 'tower') this.towerLogic(ent, GS);
        }

        // Magos Inimigos Atiram
        for (let i = 0; i < GS.enemies.length; i++) {
            const en = GS.enemies[i];
            if (en.type === 'void_caster') this.casterLogic(en, GS);
        }
    },
    // LÓGICA DE TORRE DE DEFESA
    towerLogic(tower, GS) {
        let target = null;
        let minD = 300 * 300;

        for (let i = 0; i < GS.enemies.length; i++) {
            const en = GS.enemies[i];
            if (en.hp > 0) {
                const d = (en.x - tower.x) ** 2 + (en.y - tower.y) ** 2;
                if (d < minD) { minD = d; target = en; }
            }
        }

        if (target && window.ProjectileSystem && window.DB.buildings['tower']) {
            const stats = window.DB.buildings['tower'].projectile || { speed: 8, damage: 30, color: 0x00FFFF };
            window.ProjectileSystem.spawn(tower, target, stats);
        }
    },

    casterLogic(caster, GS) {
        if (caster.state === 'dead' || caster.hp <= 0) return;

        let target = GS.player;
        let distPlayer = Infinity;
        if (target) distPlayer = (caster.x - target.x) ** 2 + (caster.y - target.y) ** 2;

        // Se o player estiver longe, ataca servos
        if (!target || distPlayer > 300 * 300) {
            target = GS.entities.find(e => e.hp > 0 && e.role !== 'structure' && (e.x - caster.x) ** 2 + (e.y - caster.y) ** 2 < 300 * 300);
        }

        if (target && window.ProjectileSystem && window.DB.servants['void_caster']) {
            const stats = window.DB.servants['void_caster'].projectile || { speed: 6, damage: 15, color: 0x8800FF };
            window.ProjectileSystem.spawn(caster, target, stats);
        }
    },

    // =========================================================================
    // UTILITÁRIOS DE JOGO
    // =========================================================================

    triggerImpact(intensity = 6) {
        // Reduzimos drasticamente o congelamento (de intensity/2 para intensity/5)
        // Se intensity for 10, o jogo para apenas 2 frames (imperceptível, mas dá impacto)
        this.hitStop = Math.floor(intensity / 5);

        // Mantemos o tremor de tela, que não trava a lógica
        this.screenShake = intensity * 1.5;
    },
    // Aplica dano a uma entidade alvo
    applyDamage(target, amount, source = null) {
        if (!target || target.hp <= 0) return;

        const defense = target.defense || 0;
        const finalDamage = Math.max(1, amount - defense);
        target.hp -= finalDamage;
        // Feedback de dano
        this.spawnParticle(target.x, target.y - 20, `-${Math.floor(finalDamage)}`, '#ff4444');

        if (source && window.PhysicsTool) {
            const power = (source.role === 'hero') ? 22 : 8;
            window.PhysicsTool.applyKnockback(target, source, power);
        }

        if (target.role === 'hero' || finalDamage > 50) {
            this.triggerImpact(finalDamage / 4);
            if (window.AudioSystem) window.AudioSystem.play('voice_hit'); // Som de dor
        }

        if (target.hp <= 0 && target.handleDeath) target.handleDeath();
    },


    // =========================================================================
    // SISTEMA DE PARTÍCULAS
    // =========================================================================

    spawnParticle(x, y, txt, color) {
        // Redireciona para o sistema centralizado
        if (window.ParticleSystem) {
            // Se for texto com cor, passa direto
            window.ParticleSystem.spawn(x, y, txt, color);
        }
    },
    // Partículas Visuais (sem texto)
    spawnVisualParticle(x, y, type) {
        // Cria partículas complexas (Ex: void_mist)
        if (window.ParticleSystem) {
            window.ParticleSystem.spawn(x, y, type);
        }
    },

    // =========================================================================
    // SPAWN DE INIMIGOS ERRANTES
    // =========================================================================
    spawnRoamingEnemy() {
        const GS = window.GameState;
        if (!GS.nexusPos) return;

        let angle = Math.random() * Math.PI * 2;
        let dist = 1200 + Math.random() * 500;

        const spawnX = GS.nexusPos.x + Math.cos(angle) * dist;
        const spawnY = GS.nexusPos.y + Math.sin(angle) * dist;

        const rng = Math.random();
        let type = 'scavenger';
        if (rng > 0.85) type = 'void_caster';
        else if (rng > 0.60) type = 'void_tank';

        if (window.Enemy) {
            GS.enemies.push(new window.Enemy(type, spawnX, spawnY));
        }
    },

    // =========================================================================
    // FEEDBACK VISUAL E SONORO DE TRABALHO
    // =========================================================================
    playWorkFeedback(x, y, type) {
        if (!type) return;

        let sound = 'chop'; // Som padrão
        let icon = "🪓";    // Ícone padrão
        let color = "#8d6e63"; // Cor padrão (Marrom Madeira)

        const t = type.toLowerCase();

        // 1. Mineração (Pedra, Ferro, Ouro)
        if (t.includes('rock') || t.includes('iron') || t.includes('stone') || t.includes('ore')) {
            sound = 'pickaxe';
            icon = "⛏️";
            color = "#9e9e9e"; // Cinza Pedra
        }
        // 2. Coleta de Corpos (Necromancia)
        else if (t.includes('corpse') || t.includes('death') || t.includes('body')) {
            sound = 'grab'; // Som de "pegar" ou tecido
            icon = "🦴";
            color = "#81d4fa"; // Azul Pálido
        }
        // 3. Processamento de Carne (Talho)
        else if (t.includes('talho') || t.includes('butcher') || t.includes('meat')) {
            sound = 'squish'; // Som de carne
            icon = "🥩";
            color = "#f44336"; // Vermelho Sangue
        }
        // 4. Corte de Madeira (Árvores) - Redundante mas explícito
        else if (t.includes('tree') || t.includes('wood') || t.includes('log')) {
            sound = 'chop';
            icon = "🪓";
            color = "#8d6e63"; // Marrom
        }
        // 5. Construção Genérica
        else if (t.includes('build') || t.includes('construct')) {
            sound = 'build';
            icon = "🔨";
            color = "#ffb74d"; // Laranja
        }

        // Executa o Áudio (com verificação de segurança)
        if (window.AudioSystem && window.AudioSystem.play) {
            // Pequena variação de pitch (0.1) é tratada dentro do AudioSystem se implementado
            window.AudioSystem.play(sound);
        }

        // Executa a Partícula Flutuante
        // SpawnParticle(x, y, texto, cor)
        this.spawnParticle(x, y - 25, icon, color);
    },
    // =========================================================================
    // COMPRA DE SERVOS
    // =========================================================================


    // =========================================================================
    // COMPRA E SPAWN DE SERVOS (Lógica Completa)
    // =========================================================================
    // NOVO

    buyServant(role, clickX, clickY) {
        const GS = window.GameState;
        const info = window.DB.servants[role];

        if (!info) {
            console.error(`[GameEngine] Erro: Servo '${role}' não encontrado.`);
            return;
        }

        // 1. Verificações (População e Custo)
        if ((GS.resources.pop || 0) >= (GS.resources.maxPop || 5)) {
            if (window.Notify) window.Notify.show("LIMITE DE ALMAS ALCANÇADO.", "error");
            if (window.AudioSystem) window.AudioSystem.play('error');
            return;
        }

        if (GS.checkCost(info.cost)) {
            GS.payCost(info.cost);
            GS.resources.pop++;

            const sx = clickX || (GS.nexusPos ? GS.nexusPos.x : 500);
            const sy = clickY || (GS.nexusPos ? GS.nexusPos.y + 80 : 500);

            // 2. Instanciação (Factory)
            let ent;
            try {
                if (role === 'assassin' && window.Assassin) ent = new window.Assassin(role, sx, sy);
                else if (role === 'companion' && window.Companion) ent = new window.Companion(role, sx, sy);
                else if (window.Servant) ent = new window.Servant(role, sx, sy);
            } catch (e) { console.error(e); }

            if (!ent) return;

            // --- NOVO: Configuração de Animação de Spawn ---
            // Marcamos uma propriedade que o RenderSystem vai ler para fazer o efeito de crescimento
            ent.spawnProgress = 0;

            GS.entities.push(ent);

            // 3. EFEITOS VISUAIS (O "JUICE")
            if (window.ParticleSystem) {
                // Explosão de Névoa do Vazio (Purple Mist)
                for (let i = 0; i < 8; i++) {
                    // Espalha aleatoriamente ao redor do ponto
                    const ox = (Math.random() - 0.5) * 40;
                    const oy = (Math.random() - 0.5) * 20;
                    window.ParticleSystem.spawn(sx + ox, sy + oy, 'void_mist');
                }

                // Texto Flutuante
                window.ParticleSystem.spawn(sx, sy - 50, "CONVOCADO", "#ffffff");
            }

            // Efeito Sonoro de Invocação Mágica
            if (window.AudioSystem) window.AudioSystem.play('spawn');

            if (window.Notify) window.Notify.show(`${info.name} materializado.`, "success");

            // Atualiza UI
            if (window.UI) window.UI.updateLoop();

        } else {
            if (window.Notify) window.Notify.show("Vontade insuficiente!", "error");
            if (window.AudioSystem) window.AudioSystem.play('error');
        }
    },

    // =========================================================================
    // EXECUÇÃO DO SPAWN DE SERVOS (MODO CONSTRUÇÃO)
    // =========================================================================
    executeSpawn() {
        const GS = window.GameState;
        const db = window.DB.servants[this.spawnMode];
        if (!db) return;

        if (GS.checkCost(db.cost)) {
            // Envia mouseWorld.x e mouseWorld.y para o buyServant
            window.GameEngine.buyServant(this.spawnMode, this.mouseWorld.x, this.mouseWorld.y);
            if (!this.keys['Shift']) this.cancelBuildMode();
        } else {
            window.Notify.show("Vontade insuficiente!", "error");
        }
    },
    // =========================================================================
    // EXPLOSÃO (DANO EM ÁREA)
    // =========================================================================
    createExplosion(x, y, damage, range) {
        this.triggerImpact(8);
        for (let i = 0; i < 10; i++) this.spawnParticle(x + (Math.random() * 60 - 30), y + (Math.random() * 60 - 30), "BOOM", "#00ffff");
        if (window.AudioSystem) window.AudioSystem.play('boom');

        // Dano em área
        const targets = [...window.GameState.enemies, ...window.GameState.entities, window.GameState.player];
        targets.forEach(t => {
            if (!t || t.hp <= 0) return;
            const dist = Math.hypot(t.x - x, t.y - y);
            if (dist <= range) this.applyDamage(t, damage);
        });
    },
    // =========================================================================
    // DEMOLIÇÃO DE ENTIDADE (UNIDADE OU ESTRUTURA)
    // =========================================================================
    demolishEntity(entity) {
        const GS = window.GameState;
        if (!entity || !GS) return;

        if (entity.role === 'structure' || (entity.type && !entity.role)) {
            if (entity.type === 'nexus') {
                if (window.Notify) window.Notify.show("O Nexus é eterno!", "error");
                return;
            }
            const dbInfo = window.DB.buildings[entity.type];

            // Explosão ao morrer (se configurado)
            if (dbInfo && dbInfo.explodeOnDeath) {
                let ex = entity.root ? (entity.root.x * 64 + 32) : entity.x;
                let ey = entity.root ? (entity.root.y * 64 + 32) : entity.y;
                this.createExplosion(ex, ey, dbInfo.explosionDamage, dbInfo.explosionRange);
            }

            // Limpa o Grid Lógico
            let w = 1, h = 1;
            if (entity.size) { w = entity.size.w; h = entity.size.h; }
            else if (dbInfo && dbInfo.size) { w = dbInfo.size.w; h = dbInfo.size.h; }

            const rootX = entity.root ? entity.root.x : Math.floor(entity.x / 64);
            const rootY = entity.root ? entity.root.y : Math.floor(entity.y / 64);

            for (let dy = 0; dy < h; dy++) {
                for (let dx = 0; dx < w; dx++) {
                    if (GS.map[rootY + dy] && GS.map[rootY + dy][rootX + dx]) {
                        GS.map[rootY + dy][rootX + dx].struct = null;
                        // Atualiza pathfinder
                        if (window.Pathfinder && window.Pathfinder.updateTile) {
                            window.Pathfinder.updateTile(rootX + dx, rootY + dy, 1);
                        }
                    }
                }
            }

            // Remove do Cache de Stockpiles
            if (GS.cache && GS.cache.stockpiles) {
                GS.cache.stockpiles = GS.cache.stockpiles.filter(s => s.id !== entity.id);
                GS.recalculateStorage();
            }

            // Remove Visual
            if (entity.visual) { entity.visual.destroy(); entity.visual = null; }
        }
        else {
            // Demolição de Unidade (Morte instantânea)
            entity.hp = 0; entity.role = 'removed';
            const idx = GS.entities.indexOf(entity);
            if (idx > -1) GS.entities.splice(idx, 1);
            if (entity.visual) { entity.visual.destroy(); entity.visual = null; }
        }

        if (window.AudioSystem) window.AudioSystem.play('boom');
        this.spawnParticle(entity.x, entity.y, "DEMOLIDO", "#ff0000");
    },
    // =========================================================================
    // SAÍDA DA DUNGEON
    // =========================================================================
    exitDungeon() {
        const GS = window.GameState;
        this.inDungeon = false;

        if (GS.nexusPos) {
            GS.player.x = GS.nexusPos.x;
            GS.player.y = GS.nexusPos.y + 100;
        }

        const dungeonPanel = document.getElementById('side-dungeon');
        if (dungeonPanel) dungeonPanel.classList.add('hidden');

        if (window.DungeonManager) window.DungeonManager.stop();
        if (window.AudioSystem) window.AudioSystem.setMood('calm');
    },
    // =========================================================================
    // FINALIZAÇÃO DE CONSTRUÇÃO (Lógica Completa)
    // =========================================================================
    finishBuildManual(type, gx, gy) {
        const GS = window.GameState;
        const db = window.DB.buildings[type];

        // Segurança
        if (!db) return;

        // 1. Verificação Final de Custo (Double Check)
        if (!GS.checkCost(db.cost)) {
            if (window.Notify) window.Notify.show("Recursos insuficientes no momento da construção!", "error");
            if (window.AudioSystem) window.AudioSystem.play('error');
            return;
        }

        // 2. Determinar Tamanho da Estrutura
        // Se for Nexus, pega o tamanho do nível atual, senão pega do DB ou padrão 1x1
        const w = db.size ? db.size.w : 1;
        const h = db.size ? db.size.h : 1;

        // 3. Verificação de Terreno (Colisão)
        for (let iy = 0; iy < h; iy++) {
            for (let ix = 0; ix < w; ix++) {
                const tx = gx + ix;
                const ty = gy + iy;

                // Fora do mapa
                if (tx < 0 || ty < 0 || tx >= window.CONFIG.MAP_SIZE || ty >= window.CONFIG.MAP_SIZE) return;

                const cell = GS.map[ty][tx];

                // A. Bloqueio Absoluto: Água ou Outra Estrutura
                if (cell.terrain === 'ocean' || cell.struct) {
                    if (window.Notify) window.Notify.show("Solo inválido ou obstruído!", "error");
                    return;
                }

                // B. Bloqueio Condicional: Props Sólidos
                // Permite construir sobre: 'cuttree' (toco), 'corpse' (corpo), 'blood_stain'
                // Bloqueia: Árvores vivas, Pedras
                if (cell.propType && !['cuttree', 'corpse', 'blood_stain', 'old_path'].includes(cell.propType)) {
                    if (window.Notify) window.Notify.show("Limpe o terreno (Árvores/Pedras) antes de construir.", "warn");
                    return;
                }
            }
        }

        // 4. Pagamento
        GS.payCost(db.cost);

        // 5. Limpeza de Terreno (Esmagamento de Props)
        // Remove visualmente e logicamente qualquer coisa que esteja embaixo da nova construção
        for (let iy = 0; iy < h; iy++) {
            for (let ix = 0; ix < w; ix++) {
                const tx = gx + ix;
                const ty = gy + iy;
                const cell = GS.map[ty][tx];

                if (cell.propType) {
                    // Remove do RenderSystem (Sprite)
                    if (window.RenderSystem) window.RenderSystem.removePropSprite(cell);

                    // Remove Tarefas do JobSystem associadas a esse prop (para servos não tentarem coletar algo que sumiu)
                    if (window.JobSystem) {
                        const propId = `prop_${tx}_${ty}`;
                        window.JobSystem.unregisterTarget('tree', propId);
                        window.JobSystem.unregisterTarget('rock', propId);
                        window.JobSystem.unregisterTarget('corpse', propId);
                    }

                    // Limpa dado lógico
                    cell.propType = null;
                }
            }
        }

        // 6. Registro Lógico da Estrutura
        GS.registerBuilding(gx, gy, type);

        // 7. CORREÇÃO CRÍTICA: Recalculo de População e Estoque
        // Isso garante que a Cela Santuário aumente o limite (ex: 6/8 -> 6/11) instantaneamente
        GS.recalculateStorage();

        // 8. Renderização Visual
        if (window.RenderSystem) {
            window.RenderSystem.addBuildingSprite(gx, gy, type);
        }

        // 9. Feedback (Audio e Partículas)
        if (window.AudioSystem) window.AudioSystem.play('build');

        // Calcula o centro em pixels para spawnar a partícula e efeito
        const pixelX = (gx * 64) + (w * 32);
        const pixelY = (gy * 64) + (h * 32);

        this.spawnParticle(pixelX, pixelY - 40, "CONSTRUÍDO", "#4caf50");

        // Efeito visual extra (Fumaça de construção)
        if (this.spawnVisualParticle) {
            this.spawnVisualParticle(pixelX, pixelY, 'smoke_puff');
        }

        if (window.Notify) window.Notify.show(`${db.name} Erguido com sucesso.`, "success");

        // 10. Controle de Input
        // Se o jogador NÃO estiver segurando Shift, sai do modo de construção
        if (window.InputSystem && !window.InputSystem.keys['Shift']) {
            window.InputSystem.cancelBuildMode();
        }
    },
};

window.GameState.getMostNeededResource = function () {
    const res = this.resources;
    const store = this.resources.storage;

    // Calculamos a porcentagem de preenchimento de cada recurso
    const woodPct = res.wood / (store.wood || 1);
    const ironPct = res.iron / (store.iron || 1);
    const corpsePct = res.corpses / (store.corpses || 1);

    // Retorna o que tiver a menor porcentagem (o mais vazio)
    if (woodPct <= ironPct && woodPct <= corpsePct) return 'tree';
    if (ironPct <= woodPct && ironPct <= corpsePct) return 'rock';
    return 'corpse';
};
