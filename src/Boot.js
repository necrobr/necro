
// src/Boot.js
// Version: 5.0 (Asset Manifest Alignment & Full Logic)
// Descrição: Responsável por carregar todos os assets gráficos e inicializar a sequência de boot do jogo.

window.Boot = {
    // Lista de Assets (Chave -> Caminho do Arquivo)
    manifest: {

        // --- 1. UI & EFEITOS ---
        'img_edge_bottom': 'assets/mapa/img_edge_bottom.png',
        'img_road': 'assets/mapa/road_struct.png',
        'img_cuttree': 'assets/mapa/props/cuttree.png',
        'img_death': 'assets/death.png', // Usado para cadáveres genéricos
        'img_corpse': 'assets/death.png', // Usado para cadáveres genéricos



        // ==========================================================================   

        // --- 3. BIOMA: PÂNTANO (Swamp) ---
        'tile_swamp_water': 'assets/mapa/tile_swamp_water.png',
        'tile_swamp_mud': 'assets/mapa/tile_swamp_marsh.png',
        'tile_swamp_land': 'assets/mapa/tile_swamp_land.png',
        'img_tree_twisted': 'assets/mapa/tree_twisted.png',
        'img_bush_thorns': 'assets/mapa/bush_thorns.png',
        'img_corruption_bulb': 'assets/mapa/corruption_eggs.png',
        'img_vine_thorny': 'assets/mapa/vine_thorny.png',
        'img_mushrooms': 'assets/mapa/mushrooms.png',

        // --- 4. BIOMA: TERRAS MORTAS (Wasteland) ---
        'tile_waste_ground': 'assets/mapa/tile_waste_ground.png',
        'img_ruin_pillar': 'assets/mapa/ruins_pillar.png',
        'img_ruin_arch': 'assets/mapa/ruins_arch.png',
        'img_rubble': 'assets/mapa/rubble.png',
        'img_bone_ribs': 'assets/mapa/bones_ribs.png',
        'img_bone_skull_pile': 'assets/mapa/bones_skulls.png',
        'img_rock_cluster': 'assets/mapa/rock_cluster.png',


        // --- 6. BIOMA: FLORESTA NEGRA (Dark Forest) ---
        'tile_dark_mix': 'assets/mapa/tile_dark_mix.png',
        'tile_dark_grass': 'assets/mapa/tile_dark_forest.png',
        'tile_dark_center_1': 'assets/mapa/tile_dark_center_1.png',
        'tile_dark_center_2': 'assets/mapa/tile_dark_center_2.png',
        'tile_dark_center_3': 'assets/mapa/tile_dark_center_3.png',
        'tile_dark_center_4': 'assets/mapa/tile_dark_center_4.png',
        'ocean': 'assets/mapa/tile_swamp_water.png',
        'img_grass_tuft': 'assets/mapa/props/grass_tuft.png', // O tufo 3D



        // --- 3. ROCHAS E MINÉRIOS (VARIAÇÕES) ---
        'img_rock_dark': 'assets/mapa/props/rock_dark.png',

        'img_rock_dark_1': 'assets/mapa/props/rock_small.png',
        'img_rock_dark_2': 'assets/mapa/props/rock_medium.png',
        'img_rock_dark_3': 'assets/mapa/props/rock_large.png',
        'img_border_rock': 'assets/mapa/props/rock_large_border.png',



        // --- 4. VEGETAÇÃO MORTA (VARIAÇÕES) ---
        'img_tree_dead_small_1': 'assets/mapa/props/tree_s1.png',
        'img_tree_dead_small_2': 'assets/mapa/props/tree_s2.png',
        'img_tree_dead_tall_1': 'assets/mapa/props/tree_t1.png',
        'img_tree_dead_tall_2': 'assets/mapa/props/tree_t2.png',
        'img_bush_dry': 'assets/mapa/props/bush_dry.png',

        // --- 5. OBJETIVOS DE CAMPANHA & BOSSES ---
        'img_bone_bell': 'assets/mapa/props/bone_bell.png',   // Sino de Ossos
        'img_mother_tree': 'assets/mapa/props/mother_tree.png', // Trono de Nyxara
        'img_nyxara_idle': 'assets/sprites/boss/nyxara_idle.png',




        // Bordas
        'tile_dark_edge_n': 'assets/mapa/tile_dark_edge_n.png',
        'tile_dark_edge_s': 'assets/mapa/tile_dark_edge_s.png',
        'tile_dark_edge_w': 'assets/mapa/tile_dark_edge_w.png',
        'tile_dark_edge_e': 'assets/mapa/tile_dark_edge_e.png',


        // Dê um nome fácil (chave) para usar depois
        'img_border_rock': 'assets/mapa/rocha_borda.png',

        // Se quiser um chão específico para a borda (opcional)
        '': 'assets/mapa/chao_escuro.png',

        // Props (Árvores/Pedras)
        'Crystal_shadow1_4': 'assets/mapa/Crystal_shadow1_4.png',
        'tree2': 'assets/mapa/tree2.png',
        'old_path': 'assets/mapa/old_path.png',
        'bush_dry': 'assets/mapa/bush_dry.png',
        'tree_dead_small': 'assets/mapa/tree_dead_small.png',
        'tree_dead_tall': 'assets/mapa/tree_dead_tall.png',
        'img_rock_dark': 'assets/mapa/rocks_dark.png',
        'border_rock': 'assets/mapa/rocha_borda.png',
        'border_tree': 'assets/mapa/rocks_dark.png',


        // --- 5. ESTRUTURAS ---
        'img_struct_road': 'assets/state/road_struct.png',
        'img_struct_wall': 'assets/state/wall_struct.png',
        'img_struct_gate': 'assets/state/gate.png',
        'shack': 'assets/state/shack.png',
        'stockpile': 'assets/state/stockpile.png',
        'img_cript_1': 'assets/state/img_cript_1.png',
        'img_nexus': 'assets/state/nexus.png',       // Nível 1
        'img_nexus_2': 'assets/state/img_nexus_2.png', // Nível 2 (Chave ÚNICA)
        'img_nexus_3': 'assets/state/img_nexus_3.png', // Nível 3 (Chave ÚNICA)
        'img_nexus_4': 'assets/state/img_nexus_4.png', // Nível 4 (Chave ÚNICA)

        'despojos': 'assets/state/despojos.png',
        'talho': 'assets/state/talho.png',
        'grave': 'assets/state/grave.png', // Fallback se não tiver no mapa
        'img_struct_caravan': 'assets/state/caravan.png',

        // --- 6. PLAYER (HERÓI) ---
        // Idle
        'img_hero_dark_idle': 'assets/sprites/hero/hero_idle.png',

        // Movimento (Ortogonal)
        'img_hero_move_down': 'assets/sprites/hero/hero_walk_front.png',
        'img_hero_move_up': 'assets/sprites/hero/hero_walk_back.png',
        'img_hero_move_side': 'assets/sprites/hero/hero_walk_side.png',

        // Corrida (Reutiliza ou usa assets específicos se existirem)
        'img_hero_run_down': 'assets/sprites/hero/hero_run_front.png',
        'img_hero_run_up': 'assets/sprites/hero/hero_run_back.png',
        'img_hero_run_side': 'assets/sprites/hero/hero_run_side.png',

        // Movimento (Diagonal - Fallback para Side/Front se não tiver específico)
        'img_hero_move_diag_down': 'assets/sprites/hero/img_hero_move_diag_down.png',
        'img_hero_move_diag_up': 'assets/sprites/hero/img_hero_move_diag_up.png',

        // Ações
        'img_hero_attack': 'assets/sprites/hero/hero_attack2.png',
        'img_hero_harvest_tree': 'assets/sprites/hero/img_hero_harvest_tree.png',
        'img_hero_harvest_iron': 'assets/sprites/hero/img_hero_harvest_iron.png',
        'img_hero_work': 'assets/sprites/hero/hero_attack2.png',
        'img_hero_cast': 'assets/sprites/hero/hero_attack2.png', // Player levantando a mão
        'img_fireball': 'assets/fx/fireball.png',            // O projétil voando


        // --- 7. SERVOS E UNIDADES ---


        // Lumberjack
        'img_lumberjack_idle': 'assets/sprites/servos/lumberjack_idle.png',
        'img_lumberjack_walk': 'assets/sprites/servos/lumberjack_walk.png',
        'img_lumberjack_work': 'assets/sprites/servos/lumberjack_work.png',
        'img_lumberjack_death': 'assets/sprites/servos/lumberjack_death.png',


        // Butcher
        'img_butcher': 'assets/sprites/servos/butcher_idle.png', // Fallback base
        'img_butcher_idle': 'assets/sprites/servos/butcher_idle.png',
        'img_butcher_walk': 'assets/sprites/servos/butcher_walk.png',
        'img_butcher_work': 'assets/sprites/servos/butcher_work.png',
        'img_butcher_death': 'assets/sprites/servos/butcher_death.png',

        // Harvester (Arrastador)
        'img_harvester': 'assets/sprites/servos/img_harvester_walk.png', // Fallback base
        'img_harvester_idle': 'assets/sprites/servos/img_harvester_idle.png',
        'img_harvester_walk': 'assets/sprites/servos/img_harvester_walk.png',
        'img_harvester_work': 'assets/sprites/servos/img_harvester_work.png',

        // Cultist / Hierophant
        'img_hierofantes_walk': 'assets/img_hierofantes_walk.png',

        // Military
        'img_monster': 'assets/sprites/servos/golem_walk.png',       // Base para Golem/Skeleton
        'img_golem_idle': 'assets/sprites/servos/golem_walk.png',       // Base para Golem/Skeleton
        'img_golem_walk': 'assets/sprites/servos/golem_walk.png',       // Base para Golem/Skeleton
        'img_golem_dead': 'assets/sprites/servos/golem_death.png',      // Base para Golem/Skeleton
        'img_golem_atack': 'assets/sprites/servos/golem_atack.png',       // Base para Golem/Skeleton

        'img_sombrios_walk': 'assets/img_sombrios_walk.png', // Assassino
        'img_heroi_idle': 'assets/sprites/hero/hero_idle.png',    // Companion/Daemon

        // --- 8. INIMIGOS (Chaves alinhadas com Database.js) ---

        // Scavenger (Verme)
        'img_scavenger': 'assets/sprites/enemy/Scavenger_walk.png',
        'img_scavenger_idle': 'assets/sprites/enemy/Scavenger_walk.png',
        'img_scavenger_walk': 'assets/sprites/enemy/Scavenger_walk.png',
        'img_scavenger_attack': 'assets/sprites/enemy/Scavenger_walk.png',
        'img_scavenger_death': 'assets/sprites/enemy/Scavenger_death.png',


        // Void Tank (Golias) - Reutilizando Monster temporariamente
        'img_void_tank': 'assets/sprites/enemy/Scavenger_walk.png',
        'img_void_tank_idle': 'assets/img_monster.png',
        'img_void_tank_walk': 'assets/sprites/enemy/Scavenger_walk.png',
        'img_void_tank_attack': 'assets/img_monster.png',

        // Void Caster (Mago) - Reutilizando Hierophant temporariamente
        'img_void_caster': 'assets/sprites/enemy/VoidTank_death.png',
        'img_void_caster_idle': 'assets/sprites/enemy/VoidTank_idle.png',
        'img_void_caster_walk': 'assets/sprites/enemy/VoidTank_walk.png',
        'img_void_caster_attack': 'assets/sprites/enemy/VoidTank_attack.png',
        'img_void_tank_death': 'assets/sprites/enemy/VoidTank_death.png',

        // Extras / Mods
        'img_pet_walk': 'assets/pet.png',
        'img_pet2_walk': 'assets/sprDragon.png'

    },
    // =========================================================================
    // INICIALIZAÇÃO DO SISTEMA
    // =========================================================================
    // src/Boot.js -> init()

    async init() {
        console.log("=== BOOT INICIADO v5.3 (Secure Map Load) ===");

        // 1. Validação de Dependências Críticas
        if (!window.RenderSystem) { console.error("FATAL: RenderSystem.js não carregado."); return; }
        if (!window.GameState) { console.error("FATAL: GameState.js não carregado."); return; }
        if (!window.GameEngine) { console.error("FATAL: GameEngine.js não carregado."); return; }

        // 2. Inicializa o Renderizador (PixiJS)
        if (!window.RenderSystem.app) {
            const ok = await window.RenderSystem.init();
            if (!ok) { console.error("FATAL: Falha ao iniciar RenderSystem."); return; }
        }

        // 3. Carrega Assets Gráficos
        await this.loadAssets();

        // 4. Inicializa o Estado Global (Garante arrays e 'unlocked' padrão)
        window.GameState.init();

        // 5. Tenta Carregar Save do LocalStorage
        const saveKey = 'necrocity_save';
        const hasSaveRaw = localStorage.getItem(saveKey);
        let loadedSuccessfully = false;

        if (hasSaveRaw) {
            console.log("[Boot] Save detectado. Restaurando estado...");
            try {
                loadedSuccessfully = window.GameState.loadGame();
            } catch (e) {
                console.error("[Boot] Erro ao carregar save:", e);
                loadedSuccessfully = false;
            }
        }

        // 6. Inicializa Interface
        if (window.UI) window.UI.init();

        // 7. Configura os Sistemas de Entrada (Input)
        if (window.InputSystem && window.RenderSystem.app) {
            window.InputSystem.init(window.RenderSystem.app.view);
        }

        // 8. Prepara o Mundo
        const mapType = (window.GameState && window.GameState.mapType)
            ? window.GameState.mapType
            : (localStorage.getItem('necrocity_map_type') || 'forest');

        if (loadedSuccessfully) {
            console.log("[Boot] Hidratando entidades e reconstruindo mundo...");
            window.GameState.hydrateEntities();
            window.GameState.recalculateStorage();

            if (window.GameState.map && window.GameState.map.length > 0) {
                await window.RenderSystem.buildWorld(window.GameState);

                // --- CORREÇÃO AQUI ---
                // Só chama o updateGrid se o mapa realmente existir
                if (window.Pathfinder) {
                    console.log("[Boot] Atualizando Pathfinder...");
                    window.Pathfinder.updateGrid(window.GameState);
                }
            } else {
                console.warn("[Boot] Save carregado mas mapa vazio. Regenerando...");
                // Fallback: Se o save não tinha mapa, gera um novo
                window.GameEngine.selectMap(mapType);
                return; // Sai para não iniciar o loop duas vezes
            }

            // Inicia o Loop
            window.GameEngine.started = true;
            window.GameEngine.running = true;
            window.GameEngine.loop();

        } else {
            console.log("[Boot] Iniciando Novo Domínio...");
            window.GameEngine.selectMap(mapType);
        }

        // 9. Dispara Narrativa Inicial se for novo jogo
        if (!loadedSuccessfully) {
            setTimeout(() => {
                if (window.NarrativeSystem && window.NarrativeSystem.trigger) {
                    window.NarrativeSystem.trigger('INTRO');
                }
            }, 1500);
        } else {
            console.log(`[Boot] Bem-vindo de volta, soberano da Legião ${window.GameState.brigadeName || 'Pálida'}.`);
        }

        if (window.EventBus) window.EventBus.emit('game_ready');

        setTimeout(() => {
            if (window.CampaignSystem) window.CampaignSystem.update();
        }, 1000);
    },

    // =========================================================================
    // CARREGADOR DE ASSETS (PIXI ASSETS V7)
    // =========================================================================
    async loadAssets() {
        const bundle = Object.keys(this.manifest).map(k => ({ alias: k, src: this.manifest[k] }));

        if (!PIXI.Assets.resolver.hasBundle('gameBundle')) {
            PIXI.Assets.addBundle('gameBundle', bundle);
        }

        try {
            console.log(`[Boot] Carregando ${bundle.length} texturas...`);
            const textures = await PIXI.Assets.loadBundle('gameBundle');
            if (window.RenderSystem) window.RenderSystem.textures = textures;
            console.log(`[Boot] Assets carregados com sucesso.`);
        } catch (e) {
            console.error("[Boot] ERRO AO CARREGAR ASSETS:", e);
        }
    }
};