// src/systems/MapSystem.js
// Version: 7.0 (Cosmic Blending & Nyxara Quest - Full Logic)
// Descrição: Gerador de mundo procedural com suporte a transição de terrenos, 
// variações de assets e objetivos de campanha.

window.MapSystem = {
    // =========================================================================
    // 1. GERAÇÃO PRINCIPAL
    // =========================================================================
    generate(mapType) {
        const CONFIG = window.CONFIG;
        const GS = window.GameState;
        //  Configuração do tamanho do mapa
        const size = CONFIG.MAP_SIZE || 200;

        // Limpeza de estado para novo mapa     
        GS.map = [];
        GS.fowMap = [];
        GS.enemies = [];
        GS.entities = [];
        GS.particles = [];
        GS.questData = { bellsRung: 0, totalBells: 3, nyxaraDefeated: false };

        // Normalização do Bioma
        if (!mapType || mapType === 'forest') mapType = 'dark_forest';
        GS.mapType = mapType;

        console.log(`[MapSystem] Tecendo Bioma v7.0: ${mapType.toUpperCase()}...`);

        // --- GERAÇÃO DO GRID ---
        for (let y = 0; y < size; y++) {
            let row = [];
            let fowRow = [];
            for (let x = 0; x < size; x++) {

                // A. BORDAS DO MAPA (Limites intransponíveis)
                if (x <= 3 || x >= size - 4 || y <= 3 || y >= size - 4) {
                    let ground = 'tile_dark_center';
                    // REMOVA o prefixo 'img_' daqui, pois o RenderSystem agora coloca automático
                    let obs = (x + y) % 2 === 0 ? 'tree_dead_tall_1' : 'border_rock';

                    row.push({ terrain: ground, struct: null, propType: obs });
                    fowRow.push(0);
                    continue;
                }

                // B. CÁLCULO DE RUÍDO (Formas Biológicas)
                const noise = this.calculateShape(x, y, mapType);

                // C. DEFINIÇÃO DE TERRENO (Lógica de Blending/Clusters)
                let terrainType = 'tile_dark_center'; // Padrão: Grama Verde

                if (mapType === 'dark_forest') {
                    // Se o ruído estiver entre 0.4 e 0.7, cria uma "ilha" de terra (Mix)
                    // Isso permite que o RenderSystem faça a fusão visual.
                    if (noise > 0.4 && noise < 0.7) {
                        terrainType = 'tile_dark_mix';
                    }
                } else if (mapType === 'swamp') {
                    if (noise < -0.3) terrainType = 'tile_swamp_water';
                    else if (noise < 0.2) terrainType = 'tile_swamp_mud';
                    else terrainType = 'tile_swamp_land';
                } else if (mapType === 'wasteland') {
                    terrainType = 'tile_waste_ground';
                }

                // D. ESCOLHA DE PROPS (Com Variações)
                let propType = this.getBiomeProp(noise, mapType);


                // Segurança: Se for prop pesada, força o terreno adequado
                if (propType && (propType.includes('tree') || propType.includes('rock'))) {
                    // ... Forçamos o chão a ser 'mix' para dar o efeito de raízes/terra revirada
                    terrainType = 'tile_dark_mix';
                }



                // Segurança: Proibir props pesados na água
                if (terrainType === 'tile_swamp_water' || terrainType === 'ocean') propType = null;

                // E. REGISTRO NO JOB SYSTEM (IA de Coleta)
                if (propType && window.JobSystem) {
                    const id = `${x},${y}`;
                    const px = x * 64 + 32;
                    const py = y * 64 + 32;

                    if (propType.includes('tree') && !propType.includes('cuttree')) {
                        window.JobSystem.registerTarget('tree', px, py, id);
                    } else if (propType.includes('rock')) {
                        window.JobSystem.registerTarget('rock', px, py, id);
                    }
                }

                row.push({ terrain: terrainType, struct: null, propType: propType });
                fowRow.push(0);
            }
            GS.map.push(row);
            GS.fowMap.push(fowRow);
        }


        // --- CONFIGURAÇÃO DE LOCAIS FIXOS ---
        const cx = Math.floor(size / 2);
        const cy = Math.floor(size / 2);

        this.clearArea(cx, cy, 8, mapType);
        GS.registerBuilding(cx - 1, cy - 1, 'nexus');
        GS.nexusPos = { x: cx * 64, y: cy * 64 };

        this.spawnBaseLayout(cx, cy, mapType);

        // --- NOVO: GERAÇÃO DE MERCADORES E TESOUROS ---
        this.spawnVendors(size, mapType);
        this.spawnHiddenLoot(size);

        if (mapType === 'dark_forest') {
            this.spawnBlackForestObjectives(size);
        } else {
            this.spawnPOI(size, mapType);
        }

        console.log("[MapSystem] Geração v7.5 Concluída com Mercados e Loot.");
    },

    // =========================================================================
    // NOVO: SPAWN DE MERCADORES (POIs de Troca)
    // =========================================================================
    spawnVendors(size, mapType) {
        const GS = window.GameState;
        // Definimos quantos mercadores queremos por mapa
        const vendorCount = (mapType === 'dark_forest') ? 1 : 2;

        for (let i = 0; i < vendorCount; i++) {
            // Tenta achar um lugar longe do Nexus (distância > 30 tiles)
            let tx, ty, attempts = 0;
            do {
                tx = 10 + Math.floor(Math.random() * (size - 20));
                ty = 10 + Math.floor(Math.random() * (size - 20));
                attempts++;
            } while (Math.hypot(tx - 50, ty - 50) < 30 && attempts < 50);

            this.clearArea(tx, ty, 2, mapType);

            // Registra a estrutura no Grid
            GS.registerBuilding(tx, ty, 'bone_caravan');

            // Configura como um POI de Vendedor para o Inspector
            const cell = GS.map[ty][tx];
            if (cell.struct) {
                cell.struct.isVendorPOI = true;
                cell.struct.isActivated = false; // Fica como "Oculto" até chegar perto
                cell.struct.type = 'bone_caravan'; // ID do Database.js
                cell.struct.desc = "Uma caravana nômade que negocia equipamentos por almas.";
            }
        }
    },
    // =========================================================================
    // NOVO: SPAWN DE PONTOS DE INTERESSE DE EXPLORAÇÃO
    // =========================================================================

    spawnExplorationPOIs(size) {
        const GS = window.GameState;
        const pois = ['ancient_obelisk', 'soul_well', 'collapsed_crypt'];

        pois.forEach(poiId => {
            // Sorteia posição
            const tx = 5 + Math.floor(Math.random() * (size - 10));
            const ty = 5 + Math.floor(Math.random() * (size - 10));

            // Limpa e registra
            this.clearArea(tx, ty, 2, GS.mapType);
            GS.registerBuilding(tx, ty, poiId);

            // Configura interatividade especial
            const cell = GS.map[ty][tx];
            if (cell.struct) {
                cell.struct.isDiscovery = true; // Flag para o jogador ganhar XP ao achar
                cell.struct.isActivated = false;
            }
        });
    },

    // =========================================================================
    // NOVO: SPAWN DE TESOUROS ESCONDIDOS (Loot Móvel)
    // =========================================================================
    spawnHiddenLoot(size) {
        const GS = window.GameState;
        const lootCount = 5; // 5 baús por mapa

        for (let i = 0; i < lootCount; i++) {
            let tx = 5 + Math.floor(Math.random() * (size - 10));
            let ty = 5 + Math.floor(Math.random() * (size - 10));

            const cell = GS.map[ty][tx];
            if (!cell.struct && !cell.propType) {
                // Coloca um baú como um Prop colhível
                cell.propType = 'iron_chest';

                // Registra no JobSystem se quiser que servos abram, 
                // ou deixe apenas para o Player coletar no clique.
                if (window.JobSystem) {
                    const id = `chest_${tx}_${ty}`;
                    window.JobSystem.registerTarget('rock', tx * 64 + 32, ty * 64 + 32, id);
                }
            }
        }
        console.log("[MapSystem] Geração Concluída.");

    },


    // =========================================================================
    // 2. LÓGICA DE RUÍDO E VARIAÇÕES
    // =========================================================================

    calculateShape(x, y, type) {
        if (type === 'swamp') {
            return Math.sin(x / 6) + Math.cos(y / 10) + (Math.random() * 0.4);
        }
        if (type === 'wasteland') {
            return Math.cos(x / 4) * Math.sin(y / 4) + ((Math.random() * 1.5) - 0.75);
        }
        // Dark Forest: Padrão mais coeso para caminhos
        return Math.sin(x / 12) + Math.cos(y / 12) + Math.sin((x - y) / 20);
    },

    getVariation(baseName, max) {
        const num = Math.floor(Math.random() * max) + 1;
        return `${baseName}_${num}`;
    },

    getBiomeProp(val, mapType) {
        const rng = Math.random();

        if (mapType === 'dark_forest') {
            if (rng > 0.99) return 'Crystal_shadow1_4';

            // Rochas com variação (1, 2 ou 3)
            if (rng > 0.94) return this.getVariation('rock_dark', 3);

            // Árvores com variação
            if (val > 1.1) {
                if (rng > 0.85) return this.getVariation('tree_dead_tall', 2);
                if (rng > 0.60) return this.getVariation('tree_dead_small', 2);
                return 'bush_dry';
            }

            // Detalhes passáveis (Micro-props)
            if (rng > 0.96) return 'img_grass_tuft';
        }

        if (mapType === 'swamp') {
            if (val > 1.2) return 'tree_twisted';
            if (val > 0.4) return 'mushrooms';
            if (rng > 0.97) return 'corruption_bulb';
        }

        if (mapType === 'wasteland') {
            if (val > 1.1) return rng > 0.5 ? 'ruin_pillar' : 'ruin_arch';
            if (rng > 0.95) return 'bone_skull_pile';
            if (rng > 0.80) return 'rock_cluster';
        }

        return null;
    },

    // =========================================================================
    // 3. LAYOUT DE BASE E QUESTS
    // =========================================================================

    spawnBaseLayout(cx, cy, mapType) {
        const GS = window.GameState;

        // A. CÂMARA DOS DESPOJOS (Y+4 para não colidir com o Nexus 4x4)
        const stockY = cy + 5;
        this.clearArea(cx, stockY, 3, mapType);
        GS.registerBuilding(cx - 1, stockY - 1, 'stockpile');

        // B. UNIDADES INICIAIS
        const spawnY = cy + 8;
        const centerX = cx * 64;
        const centerY = spawnY * 64;

        if (window.Player) GS.player = new window.Player(centerX, centerY);

        if (window.Servant) {
            GS.entities.push(new window.Servant('builder', centerX - 120, centerY));
            GS.entities.push(new window.Servant('lumberjack', centerX + 120, centerY));
            GS.entities.push(new window.Servant('harvester', centerX, centerY + 80));
        }

        // C. RECURSOS DE TUTORIAL (Próximos à base)
        this.placeResource(cx + 4, cy + 8, 'corpse');
        this.placeResource(cx - 5, cy + 2, 'tree_dead_small_1');
        this.placeResource(cx + 5, cy + 2, 'rock_dark_2');
    },

    spawnBlackForestObjectives(size) {
        const GS = window.GameState;
        console.log("[MapSystem] Posicionando domínios de Nyxara...");

        // 1. O TRONO DA TECELÃ (Árvore Mãe) - Sempre ao Norte profundo
        const throneX = Math.floor(size / 2);
        const throneY = 12;
        this.clearArea(throneX, throneY, 6, 'dark_forest');
        GS.registerBuilding(throneX - 2, throneY - 2, 'mother_tree');

        // 2. OS 3 SINOS DE OSSOS (Posições extremas para forçar exploração)
        const bellPositions = [
            { x: 15, y: 15 },           // Noroeste
            { x: size - 16, y: 15 },    // Nordeste
            { x: 15, y: size - 16 }     // Sudoeste
        ];

        bellPositions.forEach((pos, i) => {
            this.clearArea(pos.x, pos.y, 2, 'dark_forest');
            GS.registerBuilding(pos.x, pos.y, 'bone_bell');

            // Adiciona guardiões Arautos perto dos sinos
            if (window.Enemy) {
                GS.enemies.push(new window.Enemy('void_caster', pos.x * 64 + 100, pos.y * 64));
            }
        });
    },

    spawnPOI(size, mapType) {
        const GS = window.GameState;
        let tx = Math.floor(size / 2);
        let ty = 10; // Norte distante

        this.clearArea(tx, ty, 4, mapType);
        GS.registerBuilding(tx - 1, ty - 1, 'ley_node');
    },



    // =========================================================================
    // 4. UTILITÁRIOS DE TILE E RECURSOS
    // =========================================================================

    clearArea(centerX, centerY, radius, mapType) {
        const GS = window.GameState;
        const size = window.CONFIG.MAP_SIZE;
        let safeGround = 'tile_dark_center';
        if (mapType === 'swamp') safeGround = 'tile_swamp_land';
        if (mapType === 'wasteland') safeGround = 'tile_waste_ground';

        for (let y = centerY - radius; y <= centerY + radius; y++) {
            for (let x = centerX - radius; x <= centerX + radius; x++) {
                if (y >= 0 && y < size && x >= 0 && x < size) {
                    const cell = GS.map[y][x];

                    // Unregister resources from JobSystem
                    if (cell.propType && window.JobSystem) {
                        window.JobSystem.unregisterTarget('tree', `${x},${y}`);
                        window.JobSystem.unregisterTarget('rock', `${x},${y}`);
                    }

                    cell.struct = null;
                    cell.propType = null;
                    if (cell.terrain !== 'ocean' && cell.terrain !== 'tile_swamp_water') {
                        cell.terrain = safeGround;
                    }
                }
            }
        }
    },


// =========================================================================
    // LÓGICA DE COLOCAÇÃO DE PROPS (COM TAMANHO VARIÁVEL)
    // =========================================================================

    /**
     * Tenta colocar um prop no mapa respeitando o tamanho definido no DB.
     * Cria tiles "fantasmas" (occupied_prop) para objetos maiores que 1x1.
     */
    placeProp(x, y, type) {
        const GS = window.GameState;
        
        // 1. Busca dados de tamanho no Database (Fallback para 1x1 se não existir)
        const propData = (window.DB.props && window.DB.props[type]) 
                         ? window.DB.props[type] 
                         : { size: { w: 1, h: 1 } };
                         
        const w = propData.size.w;
        const h = propData.size.h;
        const size = window.CONFIG.MAP_SIZE;

        // 2. VERIFICAÇÃO DE ESPAÇO (Colisão)
        // Verifica se a área inteira (w * h) está livre
        for (let iy = 0; iy < h; iy++) {
            for (let ix = 0; ix < w; ix++) {
                const tx = x + ix;
                const ty = y + iy;

                // Limites do mapa
                if (tx >= size || ty >= size || tx < 0 || ty < 0) return false;
                
                const cell = GS.map[ty][tx];
                
                // Bloqueios: Estruturas, Outros Props, Água ou Tiles de Vazio
                if (!cell || cell.struct || cell.propType || cell.terrain === 'ocean' || cell.terrain === 'void') {
                    return false;
                }
            }
        }

        // 3. APLICAÇÃO NO GRID
        for (let iy = 0; iy < h; iy++) {
            for (let ix = 0; ix < w; ix++) {
                const tx = x + ix;
                const ty = y + iy;
                const cell = GS.map[ty][tx];

                if (ix === 0 && iy === 0) {
                    // --- TILE RAIZ (0,0) ---
                    // É aqui que o sprite é desenhado e o JobSystem registra o trabalho
                    cell.propType = type;
                    cell.propData = { w, h, root: true }; 
                    
                    // Registro Automático no JobSystem (Apenas na Raiz)
                    this.registerJobForProp(tx, ty, type);
                } else {
                    // --- TILE OCUPADO (Fantasma) ---
                    // Bloqueia movimento e construção, mas não desenha nada
                    cell.propType = 'occupied_prop';
                    cell.propData = { parentX: x, parentY: y };
                }
            }
        }
        return true; // Sucesso
    },

    /**
     * Função legado atualizada para usar a lógica de placeProp.
     * Mantida para compatibilidade com o resto do código que chama placeResource.
     */
    placeResource(x, y, type) {
        // Agora delega para a função inteligente que checa tamanho
        this.placeProp(x, y, type);
    },

    /**
     * Helper para registrar no JobSystem
     */
    registerJobForProp(x, y, type) {
        if (!window.JobSystem) return;

        const id = `prop_${x}_${y}`;
        const px = x * 64 + 32;
        const py = y * 64 + 32;

        // Verifica o tipo de recurso baseado no nome (ou poderia ler do DB harvest)
        if (type.includes('tree') && !type.includes('cuttree')) {
            window.JobSystem.registerTarget('tree', px, py, id);
        }
        else if (type.includes('rock') || type.includes('iron') || type.includes('cluster')) {
            window.JobSystem.registerTarget('rock', px, py, id);
        }
        else if (type === 'corpse') {
            window.JobSystem.registerTarget('corpse', px, py, id);
        }
    },


    checkRespawn(GS) {
        const day = GS.stats.days;
        const size = window.CONFIG.MAP_SIZE;

        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const cell = GS.map[y][x];
                // Árvores renascem após 7 dias se forem tocos
                if (cell.propType === 'cuttree' && cell.cutDay !== undefined) {
                    if (day >= cell.cutDay + 7) {
                        const newTree = this.getVariation('tree_dead_small', 2);
                        cell.propType = newTree;
                        cell.cutDay = null;

                        // Atualiza visual e IA
                        if (window.RenderSystem && window.RenderSystem.removePropSprite) {
                            window.RenderSystem.removePropSprite(cell);
                            const iso = window.RenderSystem.gridToIso(x, y);
                            window.RenderSystem.createStaticProp(cell, x, y, iso);
                        }
                        this.placeResource(x, y, newTree);
                    }
                }
            }
        }
    }

};


// src/systems/MapSystem.js

window.MapSystem.spawnBlackForestObjectives = function (size) {
    const GS = window.GameState;
    console.log("[MapSystem] Tecendo os Nós de Quest de Nyxara...");

    // 1. A Árvore Mãe (Arena Final)
    const tx = Math.floor(size / 2);
    const ty = 12;
    this.clearArea(tx, ty, 6, 'dark_forest');
    GS.registerBuilding(tx - 2, ty - 2, 'mother_tree');

    // Salva a localização para o GameEngine saber onde spawnar o Boss
    GS.questData.motherTreeLocation = { x: tx * 64, y: ty * 64 };

    // 2. Os 3 Sinos de Ossos (PONTOS DE INTERAÇÃO)
    const bellPositions = [
        { x: 15, y: 15 },           // Noroeste
        { x: size - 16, y: 15 },    // Nordeste
        { x: size / 2, y: size - 15 } // Sul
    ];

    bellPositions.forEach((pos, i) => {
        this.clearArea(pos.x, pos.y, 2, 'dark_forest');

        // Registra o Sino como uma estrutura especial
        GS.registerBuilding(pos.x, pos.y, 'bone_bell');

        // --- NOVO: Adiciona flag de Interação ---
        const cell = GS.map[pos.y][pos.x];
        if (cell.struct) {
            cell.struct.isQuestTarget = true; // <--- OBRIGATÓRIO
            cell.struct.isActivated = false;  // <--- OBRIGATÓRIO
            cell.struct.id = `bell_${i}`;
            cell.struct.desc = "Um sino de ossos antigos. Toque-o para quebrar o silêncio de Nyxara.";
        }

        // Adiciona guardiões mais fortes perto de cada sino
        if (window.Enemy) {
            const guard = new window.Enemy('void_caster', pos.x * 64, pos.y * 64 + 120);
            guard.isGuard = true; // Não sai de perto do sino
            GS.enemies.push(guard);
        }
    });
};