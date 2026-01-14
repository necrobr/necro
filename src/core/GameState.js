// src/core/GameState.js
// Version: 6.1 (Debug Persistence & Audio Safe Mode)
// Descrição: Gerenciador de Estado Global. Corrige reset do F9 e erro de som no cálculo offline.

window.GameState = {
    CURRENT_VERSION: '6.1',

    // --- TRAVA DE SEGURANÇA ---
    // Impede que um carregamento falho sobrescreva um save bom.
    isLoadedSafely: false,

    // --- DADOS DE MERCADO ---
    discoveredVendors: [], // IDs dos vendedores encontrados (ex: ['bone_caravan'])
    activeVendorId: null,  // Vendedor selecionado no momento
    inventory: [],         // Itens na mochila
    equipped: { head: null, weapon: null, armor: null, relic: null, boots: null },
    purchaseCooldowns: {}, // Delay para os itens chegarem

    // --- DADOS DE MISSÃO ---
    brigadeName: null, // O nome que o jogador escolher
    firstTimeStarted: false, // Flag para saber se já rodou a intro

    // --- DADOS DO MUNDO ---
    map: [],
    fowMap: [],
    entities: [],
    enemies: [],
    particles: [],
    nextLevelWill: 500,
    mantlePoints: 0,
    // --- ECONOMIA & JOGADOR ---
    resources: {},
    nexusPos: { x: 1, y: 64 },

    player: null,

    // --- MECÂNICA DE SOBREVIVÊNCIA ---
    soulThirst: 0,
    MAX_THIRST: 100,

    // --- PROGRESSÃO ---
    nexusLevel: 1,
    techs: [], // Tecnologias pesquisadas

    // --- CACHES & OTIMIZAÇÃO ---
    cache: { stockpiles: [] },

    // --- SELEÇÃO RTS ---
    selectedEntities: [],

    // --- ESTADOS DO SISTEMA ---
    isPaused: false,
    dayNight: 0,
    daySpeed: 0.035,
    inDungeon: false,
    dungeonFloor: 1,
    camera: { x: 0, y: 0, zoom: 1.0 },
    cameraTarget: null,

    // --- EVENTOS E PRAGAS ---
    activePlague: null,
    activeWeatherBonus: null,
    activeBoss: null, // Referência para a instância do Boss (Nyxara/Ghal'Guroth)


    // --- INPUT (Estado) ---
    input: {
        buildMode: null,
        dragStart: null,
        mouseTile: null,
        hoveredStruct: null,
        screenPos: { x: 0, y: 0 },
        targetSelectionMode: null
    },

    // --- DESBLOQUEIOS ---
    unlocked: ['builder', 'lumberjack', 'harvester', 'stockpile', 'road', 'shack'],

    stats: { days: 0, enemiesKilled: 0, buildingsBuilt: 0, soulsCollected: 0 },

    // --- CONFIGURAÇÕES ---
    debugMode: false,
    disableEnemies: false,
    difficulty: 1.0,
    mapType: 'dark_forest',

    // Dados temporários para Hidratação (Load)
    _entityData: null,
    _enemyData: null,
    _playerData: null,

    /**
     * Localiza a estrutura de armazenamento mais próxima que aceite o recurso especificado.
     * @param {number} x - Posição X do servo (Pixels)
     * @param {number} y - Posição Y do servo (Pixels)
     * @param {string} resourceType - Tipo de recurso (ex: 'wood', 'iron', 'corpses')
     * @returns {Object|null} A estrutura encontrada ou null
     */

    // =========================================================================
    // 1. INICIALIZAÇÃO (NOVO JOGO)
    // =========================================================================
    init() {
        this.mantleLevels = {
            'general': 0,
            'sorcerer': 3, // Coloque 3 para testar agora, depois mude para 0
            'tyrant': 0
        };
        console.log("[GameState] Inicializando (Fresh Start)...");

        // Em um novo jogo, consideramos que o carregamento é seguro
        this.isLoadedSafely = true;
        this.questData = {
            bellsRung: 0,
            nyxaraSpawned: false,
            nyxaraDefeated: false,
            motherTreeLocation: { x: 0, y: 0 }
        };
        const CONFIG = window.CONFIG || { INITIAL_RESOURCES: {}, MAP_SIZE: 100 };

        // --- CORREÇÃO DO F9: Carrega configurações imediatamente ---
        const settings = JSON.parse(localStorage.getItem('necrocity_settings') || '{}');
        this.debugMode = !!settings.debugEnabled;
        this.disableEnemies = !!settings.disableEnemies;

        // Clona recursos iniciais
        this.resources = JSON.parse(JSON.stringify(CONFIG.INITIAL_RESOURCES));

        // Garante campos zerados
        ['souls', 'wood', 'iron', 'corpses', 'meat', 'bone', 'essence_impure', 'essence_pure', 'dark_steel', 'runic_bone', 'coins'].forEach(r => {
            if (this.resources[r] === undefined) this.resources[r] = 0;
        });

        if (!this.resources.maxPop || this.resources.maxPop < 5) this.resources.maxPop = 5;
        if (this.resources.pop === undefined) this.resources.pop = 0;

        // Inventário
        this.inventory = [];
        this.equipped = { weapon: null, armor: null, relic: null, boots: null };

        // Reseta Arrays
        this.map = [];
        this.fowMap = [];
        this.entities = [];
        this.enemies = [];
        this.particles = [];
        this.selectedEntities = [];
        this.techs = [];
        this.playerStats = {
            level: 1,
            xp: 0,
            nextLevelXp: 1000
        };
        this.mantlePoints = 0; // Pontos disponíveis para gastar
        this.activeMantle = null; // 'general', 'sorcerer' ou 'tyrant'
        this.mantleLevels = {
            general: 0,  // Nível atual neste manto (0 a 3)
            sorcerer: 0,
            tyrant: 0
        };
        this.dayNight = 0;
        this.nexusLevel = 1;
        this.soulThirst = 0;
        this.activePlague = null;
        this.activeBoss = null;

        this.stats = { days: 0, enemiesKilled: 0, buildingsBuilt: 0, soulsCollected: 0 };
        this.cache = { stockpiles: [] };
        this.player = null;

        console.log(`[GameState] Estado resetado (v${this.CURRENT_VERSION}). Debug: ${this.debugMode}`);
    },

    // =========================================================================
    // 2. SISTEMAS DE ENTIDADES E SELEÇÃO
    // =========================================================================
    selectEntity(ent) {
        if (!ent) return;
        if (!this.selectedEntities.includes(ent)) this.selectedEntities.push(ent);
        if (window.UI) window.UI.showInspection(ent);
    },

    clearSelection() {
        this.selectedEntities = [];
        if (window.UI) window.UI.hideInspection();
    },

    deselectEntity(ent) {
        this.selectedEntities = this.selectedEntities.filter(e => e !== ent);
        if (this.selectedEntities.length === 0 && window.UI) window.UI.hideInspection();
    },

    // =========================================================================
    // 3. GERENCIAMENTO DE MAPA E ESTRUTURAS
    // =========================================================================
    /**
     * Registra uma estrutura no mapa lógico e nos sistemas de suporte (IA/Economia).
     * Suporta construções multi-tile e calcula o centro de massa para navegação.
     */
    registerBuilding(x, y, type) {
        const DB = window.DB.buildings;
        const structInfo = DB[type];

        if (!structInfo) {
            console.error(`[BUILD-SYSTEM] Erro: Tipo de estrutura "${type}" não encontrado no Database.`);
            return;
        }

        // 1. DETERMINAÇÃO DE TAMANHO (Suporte a evolução de nível ou tamanho fixo)
        let w = 1, h = 1;
        if (type === 'nexus') {
            const levelData = structInfo.sizeByLevel[this.nexusLevel] || structInfo.sizeByLevel[1];
            w = levelData.w;
            h = levelData.h;
        } else {
            w = structInfo.size ? structInfo.size.w : 1;
            h = structInfo.size ? structInfo.size.h : 1;
        }

        const structId = `struct_${x}_${y}_${Date.now()}`;

        // 2. RESERVA DE ESPAÇO NO GRID (Lógica Multi-tile)
        for (let iy = y; iy < y + h; iy++) {
            for (let ix = x; ix < x + w; ix++) {
                // Verifica se o tile existe (limite do mapa)
                if (this.map[iy] && this.map[iy][ix]) {
                    const isRoot = (iy === y && ix === x);

                    if (isRoot) {
                        // Célula Raiz: Contém os dados mestre da construção
                        this.map[iy][ix].struct = {
                            id: structId,
                            type: type,
                            role: 'structure',
                            hp: structInfo.hp,
                            maxHp: structInfo.hp,
                            x: x, y: y, // Coordenadas de grid
                            root: { x: x, y: y },
                            size: { w, h },
                            spriteId: structInfo.spriteId,
                            isWorkstation: !!structInfo.isWorkstation,
                            customData: { priority: 'all' } // Para filtros de entrega
                        };
                    } else {
                        // Célula de Ocupação (Proxy): Redireciona para a raiz
                        this.map[iy][ix].struct = {
                            type: 'occupied_tile',
                            root: { x: x, y: y },
                            parentType: type
                        };
                    }

                    // Avisa ao Pathfinder que este tile agora está ocupado
                    if (window.Pathfinder && window.Pathfinder.updateTile) {
                        window.Pathfinder.updateTile(ix, iy, 0); // 0 = Bloqueado (ou 1 se você usa open walk)
                    }
                }
            }
        }

        // 3. CACHE PARA INTELIGÊNCIA ARTIFICIAL (Navegação de Retorno)
        // Se a estrutura aceita recursos (Nexus/Despojos/Workstation), adicionamos ao cache de busca rápida.
        if (structInfo.storageBonus || structInfo.isWorkstation || type === 'nexus' || type === 'stockpile' || type === 'despojos') {

            // CÁLCULO DO PONTO DE CHEGADA (Centro da Estrutura em pixels)
            // Isso impede que servos tentem entregar recursos na "quina" do prédio.
            const pixelCenterX = (x * 64) + (w * 64 / 2);
            const pixelCenterY = (y * 64) + (h * 64 / 2);

            // Criamos uma referência rápida para o JobSystem e ServantStates
            const aiRef = {
                id: structId,
                type: type,
                role: 'structure',
                x: pixelCenterX,
                y: pixelCenterY,
                gx: x,
                gy: y,
                customData: { priority: 'all' }
            };

            // Adiciona ao cache de depósitos (usado pelo findNearestStockpile)
            if (!this.cache.stockpiles) this.cache.stockpiles = [];
            this.cache.stockpiles.push(aiRef);

            // Registra no JobSystem se for uma estação de trabalho (ex: Talho)
            if (structInfo.isWorkstation && window.JobSystem) {
                window.JobSystem.registerTarget(type, pixelCenterX, pixelCenterY, structId, aiRef);
            }
        }

        // 4. ATUALIZAÇÃO DE ESTADO GLOBAL
        this.stats.buildingsBuilt++;

        // Recalcula limites de população e capacidade de armazenamento
        this.recalculateStorage();

        // 5. NOTIFICAÇÃO DE EVENTOS
        if (window.EventBus) {
            window.EventBus.emit('building_registered', { type, x, y });
            window.EventBus.emit('resource_change'); // Atualiza a UI (população)
        }

        console.log(`[BUILD-SYSTEM] ${type.toUpperCase()} registrado com sucesso em ${x},${y} (Tamanho: ${w}x${h})`);
    },

    //===========================================================================
    // 4. LÓGICA DE JOGO E RECURSOS
    //===========================================================================

    recalculateStorage() {
        if (!this.map || this.map.length === 0) return;
        const CONFIG = window.CONFIG;
        const DB = window.DB;

        // Começa com os valores base do Config
        let newStorage = JSON.parse(JSON.stringify(CONFIG.INITIAL_RESOURCES.storage || {}));
        let basePop = CONFIG.INITIAL_RESOURCES.maxPop || 5;
        let bonusPop = 0;

        // Varre todas as estruturas registradas no mapa (Via Cache é mais rápido)
        // Mas para garantir, vamos varrer o mapa se o cache estiver vazio

        // Vamos usar uma abordagem híbrida: Varrer o Cache de Stockpiles + Uma lista de estruturas passivas
        // Se você não tem cache de Shacks, a melhor forma é varrer o mapa UMA VEZ

        const size = this.map.length;
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const cell = this.map[y][x];
                // Verifica se é uma estrutura RAIZ (não occupied_tile)
                if (cell.struct && cell.struct.root && cell.struct.root.x === x && cell.struct.root.y === y) {
                    const type = cell.struct.type;
                    const dbInfo = DB.buildings[type];

                    if (dbInfo) {
                        // Soma Bônus de População
                        if (dbInfo.popBonus) {
                            bonusPop += dbInfo.popBonus;
                        }

                        // Soma Bônus de Armazenamento
                        if (dbInfo.storageBonus) {
                            for (let res in dbInfo.storageBonus) {
                                if (!newStorage[res]) newStorage[res] = 0;
                                newStorage[res] += dbInfo.storageBonus[res];
                            }
                        }
                    }
                }
            }
        }

        // Aplica os valores finais
        this.resources.storage = newStorage;
        this.resources.maxPop = basePop + bonusPop;

        // Notifica a UI para atualizar o texto "6/8"
        if (window.EventBus) window.EventBus.emit('resource_change');
        console.log(`[GameState] População Recalculada: ${this.resources.maxPop} (Base: ${basePop} + Bônus: ${bonusPop})`);
    },



    // Localize a função updateThirst no GameState.js e atualize:

    updateThirst() {
        if (this.debugMode || this.freezeThirst) return;

        const popFactor = Math.max(0, this.resources.pop || 0) * 0.005;
        this.soulThirst += (0.02 + popFactor);

        if (this.player) {
            // RESET de modificadores de velocidade (para não acumular erro)
            this.player.speedModifier = 1.0;

            if (this.soulThirst <= 30) {
                this.activeThirstState = "FLUXO";
                this.player.carryMultiplier = 1.5; // Bônus GDD
            } else if (this.soulThirst <= 70) {
                this.activeThirstState = "ESTÁVEL";
                this.player.carryMultiplier = 1.0;
            } else if (this.soulThirst < 100) {
                this.activeThirstState = "FARDO";
                this.player.carryMultiplier = 0.5; // Penalidade GDD
            } else {
                this.activeThirstState = "CRÍTICO";
                this.player.carryMultiplier = 0.0; // Não carrega nada
                this.player.hp -= 0.1; // Dano passivo
            }
        }
    },


    findNearestStockpile(x, y, resourceType) {
        let best = null;
        let minDist = Infinity;

        // Nexus sempre aceita tudo e tem prioridade de backup
        // Mas verificamos os stockpiles primeiro para otimizar logística local
        const candidates = [...this.cache.stockpiles];

        // Adiciona o Nexus à lista de candidatos se ele existir
        if (this.nexusPos) {
            candidates.push({
                x: this.nexusPos.x,
                y: this.nexusPos.y + 64, // Ajuste para o centro
                type: 'nexus',
                customData: { priority: 'all' }
            });
        }

        for (let s of candidates) {
            // 1. Verifica Filtro de Prioridade (A Lógica do GDD)
            const prio = s.customData?.priority || 'all';

            // Se o depósito estiver marcado para 'corpses', ele rejeita 'wood'
            if (prio !== 'all' && prio !== resourceType) continue;

            // 2. (Opcional) Poderíamos verificar se está cheio aqui, 
            // mas como o estoque é global, focamos na distância.

            const dist = (s.x - x) ** 2 + (s.y - y) ** 2; // Distância ao quadrado é mais rápida
            if (dist < minDist) {
                minDist = dist;
                best = s;
            }
        }
        return best;

    },



    // =========================================================================
    // 4. LÓGICA DE JOGO E RECURSOS
    // =========================================================================
    // Localize no GameState.js a função updateThirst e substitua o bloco de efeitos:

    updateThirst() {
        if (this.debugMode || this.freezeThirst) return;
        const popFactor = Math.max(0, this.resources.pop || 0) * 0.005;
        this.soulThirst += (0.02 + popFactor);

        if (this.player) {
            // RESET de modificadores (Thirst não afeta mais velocidade)
            this.player.speedModifier = 1.0;

            // NOVO: Afeta a Carga (Carry Capacity)
            // 0-30% (Fluxo): Carrega 150% do normal
            // 70-99% (Fardo): Carrega 50% do normal
            // 100% (Crítica): Não consegue carregar nada (só solta)
            if (this.soulThirst <= 30) {
                this.activeThirstState = "FLUXO";
                this.player.carryMultiplier = 1.5;
            } else if (this.soulThirst >= 71) {
                this.activeThirstState = this.soulThirst >= 100 ? "CRÍTICA" : "FARDO";
                this.player.carryMultiplier = this.soulThirst >= 100 ? 0 : 0.5;
            } else {
                this.activeThirstState = "ESTÁVEL";
                this.player.carryMultiplier = 1.0;
            }
        }
    },

    performSacrifice() {
        if ((this.resources.corpses || 0) >= 1) {
            this.addResource('corpses', -1);
            this.soulThirst = Math.max(0, this.soulThirst - 25); // Reduz fome
            this.addResource('souls', 50);

            if (window.AudioSystem) window.AudioSystem.play('spawn');
            if (window.Notify) window.Notify.show("Ritual Completo: Alma Extraída.", "success");

            if (window.GameEngine && this.player) {
                window.GameEngine.spawnParticle(this.player.x, this.player.y, "+50 ALMAS", "#00ffff");
                window.GameEngine.spawnParticle(this.player.x, this.player.y - 30, "-FOME", "#4db6ac");
            }
            return true;
        } else {
            if (window.Notify) window.Notify.show("Você precisa de CORPOS para o ritual!", "warn");
            return false;
        }
    },

    addResource(type, amount) {
        if (!this.resources[type]) this.resources[type] = 0;

        if (this.resources.storage && this.resources.storage[type] !== undefined && amount > 0) {
            const current = this.resources[type];
            const max = this.resources.storage[type];
            this.resources[type] += Math.min(amount, max - current);
        } else {
            this.resources[type] += amount;
        }

        if (this.resources[type] < 0) this.resources[type] = 0;

        if (type === 'souls' && amount > 0) this.stats.soulsCollected += amount;
        if (window.EventBus) window.EventBus.emit('resource_change', { type, amount, total: this.resources[type] });
    },

    // =========================================================================
    // VERIFICAÇÃO DE CUSTOS (COM DIAGNÓSTICO)
    // =========================================================================

    /**
     * Verifica se o jogador pode pagar.
     * @param {Object} cost - Objeto de custo (ex: {wood: 100, iron: 50})
     * @param {boolean} autoNotify - Se true, exibe notificação de erro na UI.
     */
    checkCost(cost, autoNotify = false) {
        if (this.debugMode) return true;

        for (let res in cost) {
            const current = parseFloat(this.resources[res] || 0);
            const required = parseFloat(cost[res]);

            if (current < required) {
                if (autoNotify && window.Notify) {
                    // Tradução rápida para a mensagem
                    const names = {
                        souls: "Vontade (Almas)",
                        wood: "Madeira Negra",
                        iron: "Ferro Vil",
                        meat: "Carne",
                        bone: "Ossos",
                        essence_impure: "Essência Impura",
                        dark_steel: "Aço Sombrio"
                    };
                    const resName = names[res] || res.toUpperCase();
                    window.Notify.show(`Recurso Insuficiente: ${resName} (${Math.floor(current)}/${required})`, "error");
                }
                return false;
            }
        }
        return true;
    },


    // Desconta os recursos e Atualiza a UI
    payCost(cost) {
        if (this.debugMode) return;

        for (let res in cost) {
            if (this.resources[res] !== undefined) {
                let current = parseFloat(this.resources[res]);
                let price = parseFloat(cost[res]);

                // Subtração segura com 2 casas decimais para evitar 0.0000001
                let newVal = current - price;
                this.resources[res] = Math.max(0, parseFloat(newVal.toFixed(2)));
            }
        }

        // FORÇA A ATUALIZAÇÃO DA UI IMEDIATAMENTE
        if (window.UI && window.UI.updateLoop) {
            window.UI.updateLoop();
            window.UI.updateHotbarVisuals(); // Atualiza cores dos botões
        }
    },


    // ------------------------------------
    
    checkUnlockables() {
        const hasTable = this.cache.stockpiles.some(s => s.type === 'butcher_table') ||
            this.map.some(row => row.some(c => c.struct && c.struct.type === 'butcher_table'));

        if (hasTable && !this.unlocked.includes('butcher')) {
            this.unlocked.push('butcher');
            if (window.Notify) window.Notify.show("Nova Unidade: Esfolador!", "success");
            if (window.EventBus) window.EventBus.emit('database_updated');
        }

        if (this.nexusLevel >= 2) ['sawmill', 'temple', 'assassin', 'companion'].forEach(u => { if (!this.unlocked.includes(u)) this.unlocked.push(u); });
        if (this.nexusLevel >= 3) ['tower', 'wall_dark'].forEach(u => { if (!this.unlocked.includes(u)) this.unlocked.push(u); });
    },




    triggerPlague(type) {
        this.activePlague = type;
        if (type === 'rot') {
            const meatLoss = Math.ceil(this.resources.meat * 0.2);
            if (meatLoss > 0) {
                this.addResource('meat', -meatLoss);
                if (window.Notify) window.Notify.show(`A PRAGA APODRECEU SEUS ESTOQUES!`, "error");
            }
        }
        else if (type === 'shadow') {
            this.enemies.forEach(en => {
                en.damage = (en.damage || 10) * 1.5;
                if (en.visual) en.visual.tint = 0x550055;
            });
            if (window.Notify) window.Notify.show("AS SOMBRAS FORTALECEM OS INIMIGOS!", "error");
        }
        else {
            this.activePlague = null;
            this.enemies.forEach(en => { if (en.visual) en.visual.tint = 0xFFFFFF; });
        }
    },
    // Verifica se está dia (0-49) ou noite (50-99)
    isDay() { return this.dayNight < 50; },

    // =========================================================================
    // 6. PERSISTÊNCIA (SAVE / LOAD BLINDADO)
    // =========================================================================


    saveGame() {
        // 1. TRAVA DE SEGURANÇA: Impede que um estado corrompido sobrescreva um save saudável
        if (!this.isLoadedSafely) {
            console.warn("[GameState] Save bloqueado: Carregamento anterior falhou ou dados instáveis.");
            if (window.Notify) window.Notify.show("ERRO: Instabilidade na Âncora (Save Bloqueado)", "error");
            return;
        }

        console.log("[GameState] Ancorando realidade no armazenamento local...");

        // Sincroniza caches logísticos antes de converter para JSON
        this.recalculateStorage();

        // 2. CAPTURA DE BLUEPRINTS CUSTOMIZADOS (Conteúdo do Arquiteto)
        const customBlueprints = {
            servants: {},
            buildings: {}
        };
        if (window.DB) {
            for (let key in window.DB.servants) {
                if (key.startsWith('custom_')) customBlueprints.servants[key] = window.DB.servants[key];
            }
            for (let key in window.DB.buildings) {
                if (key.startsWith('custom_')) customBlueprints.buildings[key] = window.DB.buildings[key];
            }
        }

        // 3. SANITIZAÇÃO DE ENTIDADES (Transforma objetos complexos com métodos em dados puros)
        const cleanEntities = this.entities.map(e => ({
            role: e.role,
            type: e.type,
            x: e.x,
            y: e.y,
            hp: e.hp,
            maxHp: e.maxHp,
            state: e.state,
            // Salva apenas o ID do alvo para evitar referências circulares no JSON
            targetId: (e.target && e.target.id) ? e.target.id : null,
            assignedTargetId: e.assignedTargetId || null, // Especial para Assassinos
            heldResource: e.heldResource || null,
            spriteId: e.spriteId,
            customData: e.customData || {},
            traits: e.traits || []
        }));

        // 4. MONTAGEM DO PACOTE DE DADOS (saveData)
        const saveData = {
            version: this.CURRENT_VERSION,
            timestamp: Date.now(),
            brigadeName: "Legião    ", // Valor padrão essencial

            brigadeName: this.brigadeName, // Nome da Legião definido na narrativa

            // ECONOMIA E PROGRESSÃO GLOBAL
            resources: this.resources,
            stats: this.stats,
            unlocked: this.unlocked, // IDs de Blueprints liberados
            techs: this.techs,       // Tecnologias da Forja
            inventory: this.inventory,
            equipped: this.equipped,

            // SISTEMA DE RPG (VONTADE E MANTOS)
            playerStats: this.playerStats, // Level, XP, Will
            mantlePoints: this.mantlePoints,
            mantleLevels: this.mantleLevels,
            activeMantle: this.activeMantle,

            // ESTADO DO MUNDO E BIOMA
            dayNight: this.dayNight,
            nexusLevel: this.nexusLevel,
            soulThirst: this.soulThirst,
            activeThirstState: this.activeThirstState,
            mapType: this.mapType,
            nexusPos: this.nexusPos,

            // DADOS ESPECÍFICOS DO ATO I (Nyxara Quest)
            questData: this.questData, // bellsRung, nyxaraSpawned, etc.

            // UNIDADES VIVAS
            entities: cleanEntities,
            enemies: this.enemies.map(e => ({
                type: e.type,
                x: e.x,
                y: e.y,
                hp: e.hp,
                maxHp: e.maxHp,
                isBleeding: e.isBleeding // Persiste status de efeito
            })),

            // MAPA PROCEDURAL OTIMIZADO
            mapData: this.map.map(row => row.map(c => ({
                t: c.terrain,
                p: c.propType,
                s: c.struct ? {
                    type: c.struct.type,
                    hp: c.struct.hp,
                    id: c.struct.id,
                    root: c.struct.root,
                    customData: c.struct.customData
                } : null
            }))),

            // DADOS DE VISUALIZAÇÃO E INTERFACE
            fowMap: this.fowMap, // Névoa de Guerra
            camera: {
                x: this.camera.x,
                y: this.camera.y,
                zoom: this.camera.zoom
            },
            player: this.player ? {
                x: this.player.x,
                y: this.player.y,
                hp: this.player.hp,
                maxHp: this.player.maxHp
            } : null,

            // CONTEÚDO GERADO PELO JOGADOR
            customBlueprints: customBlueprints
        };

        // 5. EXECUÇÃO DA PERSISTÊNCIA
        try {
            const jsonString = JSON.stringify(saveData);
            localStorage.setItem('necrocity_save', jsonString);

            console.log("[GameState] Realidade ancorada com sucesso.");
            if (window.Notify) window.Notify.show("DOMÍNIO ANCORADO", "success");
            if (window.EventBus) window.EventBus.emit('game_saved', { timestamp: saveData.timestamp });

        } catch (e) {
            console.error("[GameState] ERRO CRÍTICO AO SALVAR:", e);
            if (window.Notify) window.Notify.show("FALHA NA ANCORAGEM (Disco Cheio?)", "error");
        }
    },

    // Carrega o jogo do localStorage. Retorna true se bem-sucedido.

    // =========================================================================
    // CARREGAMENTO DO JOGO (COM PROTEÇÃO CONTRA CRASH)
    // =========================================================================
    // src/core/GameState.js

    // =========================================================================
    // CARREGAMENTO DO JOGO (COM PROTEÇÃO CONTRA CRASH E MAPA VAZIO)
    // =========================================================================
    loadGame() {
        console.log("[GameState] Iniciando LoadGame...");
        this.isLoadedSafely = false;

        const saved = localStorage.getItem('necrocity_save');
        if (!saved) {
            console.log("[GameState] Nenhum registro encontrado. Iniciando nova linha temporal.");
            return false;
        }

        try {
            const data = JSON.parse(saved);

            if (!data) return false;

            // --- 1. RESTAURAÇÃO DE DADOS BÁSICOS E ECONOMIA ---
            // Usa spread operator para garantir compatibilidade com novos recursos no CONFIG
            this.resources = { ...window.CONFIG.INITIAL_RESOURCES, ...data.resources };

            this.stats = data.stats || this.stats;
            this.unlocked = data.unlocked || this.unlocked;
            this.techs = data.techs || [];
            this.inventory = data.inventory || [];
            this.equipped = data.equipped || {};
            this.brigadeName = data.brigadeName || null;

            // Dados RPG & Progressão
            this.playerStats = data.playerStats || this.playerStats;
            this.mantlePoints = data.mantlePoints || 0;
            this.mantleLevels = data.mantleLevels || { general: 0, sorcerer: 0, tyrant: 0 };
            this.activeMantle = data.activeMantle || null;

            // Estado do Mundo
            this.dayNight = data.dayNight || 0;
            this.nexusLevel = data.nexusLevel || 1;
            this.soulThirst = data.soulThirst || 0;
            this.nexusPos = data.nexusPos || this.nexusPos;
            this.mapType = data.mapType || 'dark_forest';

            // Restaura Câmera com verificação de segurança
            if (data.camera && typeof data.camera.x === 'number') {
                this.camera = {
                    x: data.camera.x,
                    y: data.camera.y,
                    zoom: data.camera.zoom || 1.0
                };
            } else {
                this.camera = { x: 0, y: 0, zoom: 1.0 };
            }

            // --- 2. RESTAURAÇÃO DO MAPA (CRÍTICO) ---
            // Verifica se o mapa existe no save. Se estiver vazio ou corrompido, 
            // inicializa como array vazio para que o GameEngine detecte e regenere.
            if (data.mapData && data.mapData.length > 0) {
                this.restoreMapFromData(data.mapData); // Reconstrói do formato otimizado
            } else if (data.map && data.map.length > 0) {
                this.map = data.map; // Formato antigo (Raw)
            } else {
                console.warn("[GameState] Mapa vazio ou inexistente no Save. Marcando para regeneração.");
                this.map = [];
            }

            // --- 3. RESTAURAÇÃO DA NÉVOA DE GUERRA (FOW) ---
            // Inicializa como array vazio se não existir para evitar crash no RenderSystem.
            if (data.fowMap && data.fowMap.length > 0) {
                this.fowMap = data.fowMap;
            } else {
                this.fowMap = [];
            }

            // --- 4. PREPARAÇÃO PARA HIDRATAÇÃO ---
            // Salva os dados brutos. As classes reais (new Enemy, new Player) 
            // serão instanciadas em 'hydrateEntities' no GameEngine.js.
            this._entityData = data.entities || [];
            this._enemyData = data.enemies || [];
            this._playerData = data.player;

            // --- 5. DADOS DE QUESTS E CAMPANHA ---
            if (data.questData) {
                this.questData = data.questData;
            } else {
                this.questData = {
                    bellsRung: 0,
                    nyxaraSpawned: false,
                    nyxaraDefeated: false,
                    motherTreeLocation: { x: 0, y: 0 }
                };
            }

            // Marca o carregamento como seguro
            this.isLoadedSafely = true;

            if (window.EventBus) window.EventBus.emit('game_loaded', {});

            return true; // Sucesso

        } catch (e) {
            console.error("[GameState] ERRO CRÍTICO AO PROCESSAR JSON DO SAVE:", e);
            return false;
        }
    },




    // Restaura o mapa a partir dos dados salvos (mapData)
    restoreMapFromData(mapData) {
        // Reconstrói o mapa célula a célula
        this.map = mapData.map((row, y) => {
            return row.map((c, x) => {
                const cell = { terrain: c.t, propType: c.p, struct: null };
                if (c.s) {
                    // Restaura estrutura
                    const dbInfo = window.DB.buildings[c.s.type];
                    cell.struct = {
                        type: c.s.type,
                        hp: c.s.hp,
                        maxHp: dbInfo ? dbInfo.hp : 1000,
                        id: c.s.id || `struct_${x}_${y}`,
                        root: c.s.root,
                        role: 'structure',
                        customData: c.s.customData || {},
                        // Força o tamanho e o offset a virem do DB atual, não do Save antigo
                        size: dbInfo ? dbInfo.size : { w: 1, h: 1 },
                        visualOffset: dbInfo ? dbInfo.visualOffset : { x: 0, y: 0 }, // <--- FORÇA O DB
                        spriteId: dbInfo ? dbInfo.spriteId : null
                    };

                    // Adiciona ao cache de stockpiles
                    if (['stockpile', 'despojos', 'nexus', 'butcher_table'].includes(c.s.type) && (!c.s.root || (c.s.root.x === x && c.s.root.y === y))) {
                        // Injeta coordenadas para cache
                        cell.struct.x = x * 64 + 32;
                        cell.struct.y = y * 64 + 32;
                        this.cache.stockpiles.push(cell.struct);
                    }
                }
                return cell;
            });
        });
    },

    hydrateEntities() {
        console.log("[GameState] Hidratando Entidades...");
        this.entities = [];
        this.enemies = [];

        // 1. Recria Servos
        if (this._entityData) {
            this._entityData.forEach(e => {
                try {
                    let ent = null;
                    if (e.role === 'assassin' && window.Assassin) ent = new window.Assassin(e.role, e.x, e.y);
                    else if (e.role === 'companion' && window.Companion) ent = new window.Companion(e.role, e.x, e.y);
                    else if (window.Servant) ent = new window.Servant(e.role, e.x, e.y);

                    if (ent) {
                        ent.hp = e.hp;
                        ent.state = e.state || 'idle';
                        ent.heldResource = e.heldResource;
                        ent._savedTargetId = e.targetId; // Guarda ID

                        // Restaura dados customizados
                        if (e.spriteId) ent.spriteId = e.spriteId;
                        if (e.customData) ent.customData = e.customData;

                        this.entities.push(ent);
                    }
                } catch (err) { console.error("Erro ao hidratar servo:", err); }
            });
        }

        // 2. Recria Inimigos
        if (this._enemyData && window.Enemy) {
            this._enemyData.forEach(e => {
                const en = new window.Enemy(e.type, e.x, e.y);
                en.hp = e.hp;
                this.enemies.push(en);
            });
        }

        // 3. Recria Player
        if (this._playerData && window.Player) {
            this.player = new window.Player(this._playerData.x, this._playerData.y);
            this.player.hp = this._playerData.hp;
            if (window.EquipmentSystem) window.EquipmentSystem.recalculatePlayerStats();
        }

        // 4. Reconecta Alvos
        this.reconnectTargets();
    },

    reconnectTargets() {
        // Faz a ligação Lógica: Entidade -> Alvo
        this.entities.forEach(ent => {
            if (ent._savedTargetId) {
                // Tenta achar em entidades
                let target = this.entities.find(t => t.id === ent._savedTargetId);

                // Se não achar, tenta em inimigos
                if (!target) target = this.enemies.find(t => t.id === ent._savedTargetId);

                // Se não achar, tenta em estruturas (Stockpiles cacheados)
                if (!target && this.cache.stockpiles) {
                    target = this.cache.stockpiles.find(s => s.id === ent._savedTargetId);
                }

                // Fallback: Tenta achar ID de props estáticos (prop_x_y)
                if (!target && ent._savedTargetId.startsWith('prop_')) {
                    // Reconstrói objeto dummy para props
                    const parts = ent._savedTargetId.split('_');
                    if (parts.length >= 3) {
                        const px = parseInt(parts[1]) * 64 + 32;
                        const py = parseInt(parts[2]) * 64 + 32;
                        target = { id: ent._savedTargetId, x: px, y: py, type: 'tree' }; // Tipo genérico
                    }
                }

                if (target) {
                    ent.target = target;
                } else {
                    ent.state = 'idle';
                    ent.target = null;
                }
                delete ent._savedTargetId;
            }
        });
    },

    calculateOfflineProgress(lastTime) {
        const now = Date.now();
        const diffSeconds = (now - lastTime) / 1000;

        if (diffSeconds < 60) return;

        console.log(`[Offline] ${Math.floor(diffSeconds)}s passados.`);

        let gains = { wood: 0, souls: 0, iron: 0, corpses: 0 };

        this.entities.forEach(ent => {
            if (ent.state === 'working' || ent.state === 'moving_to_job') {
                if (ent.role === 'lumberjack' || (ent.role === 'builder' && ent.target && ent.target.type && ent.target.type.includes('tree'))) {
                    gains.wood += 0.1;
                }
                if (ent.role === 'harvester' || (ent.role === 'builder' && ent.target && ent.target.type === 'corpse')) {
                    gains.corpses += 0.05;
                }
            }
        });

        // Máximo 8 horas
        const effectiveTime = Math.min(diffSeconds, 28800);

        const totalWood = Math.floor(gains.wood * effectiveTime);
        const totalCorpses = Math.floor(gains.corpses * effectiveTime);

        if (totalWood > 0) this.addResource('wood', totalWood);
        if (totalCorpses > 0) this.addResource('corpses', totalCorpses);

        setTimeout(() => {
            if (window.Notify && (totalWood > 0 || totalCorpses > 0)) {
                window.Notify.show(`OFFLINE: +${totalWood} Madeira, +${totalCorpses} Corpos`, 'success');
                // CORREÇÃO DE ÁUDIO: Só tenta tocar se o contexto estiver rodando
                if (window.AudioSystem && window.AudioSystem.ctx && window.AudioSystem.ctx.state === 'running') {
                    window.AudioSystem.play('coin');
                }
            }
        }, 2000);
    }
};


// Nova função para ganhar Vontade (XP)
window.GameState.addWill = function (amount) {
    this.playerStats.will += amount;
    if (this.playerStats.will >= this.playerStats.nextLevelWill) {
        this.levelUp();
    }
    if (window.EventBus) window.EventBus.emit('will_change');
};

window.GameState.levelUp = function () {
    this.playerStats.level++;
    this.playerStats.will -= this.playerStats.nextLevelWill;
    this.playerStats.nextLevelWill = Math.floor(this.playerStats.nextLevelWill * 1.5);
    this.playerStats.mantlePoints++;

    if (window.Notify) window.Notify.show(`VONTADE ELEVADA: NÍVEL ${this.playerStats.level}`, "success");
    if (window.AudioSystem) window.AudioSystem.play('success');

    // Ato II: Se chegar ao nível 5, avisa sobre os Mantos
    if (this.playerStats.level === 5) {
        window.NarrativeSystem.trigger('MANTLE_CHOICE_READY');
    }
};

// Funções de Utilitário no Protótipo para IA
window.GameState.getMostNeededResource = function () {
    const res = this.resources;
    const store = this.resources.storage;

    const woodPct = res.wood / (store.wood || 1);
    const ironPct = res.iron / (store.iron || 1);
    const corpsePct = res.corpses / (store.corpses || 1);

    if (woodPct <= ironPct && woodPct <= corpsePct) return 'tree';
    if (ironPct <= woodPct && ironPct <= corpsePct) return 'rock';
    return 'corpse';
};


// 1. Salvar Blueprints Customizados junto com o save
window.GameState.saveGame = function () {
    if (!this.isLoadedSafely) return;

    // Captura blueprints criados pelo Arquiteto que estão no DB mas não são nativos
    const customBlueprints = {
        servants: {},
        buildings: {}
    };

    for (let key in window.DB.servants) {
        if (key.startsWith('custom_')) customBlueprints.servants[key] = window.DB.servants[key];
    }
    for (let key in window.DB.buildings) {
        if (key.startsWith('custom_')) customBlueprints.buildings[key] = window.DB.buildings[key];
    }

    const saveData = {
        // ... (seus dados de save atuais)
        customBlueprints: customBlueprints,
        nexusLevel: this.nexusLevel,
        // ...
    };
    localStorage.setItem('necrocity_save', JSON.stringify(saveData));
};

// 2. Lógica de Evolução do Nexus com "Empurrão"
// src/core/GameState.js

window.GameState.upgradeNexus = function () {
    const level = this.nexusLevel;
    const db = window.DB.buildings.nexus;
    let cost = {}; 
    let sacrificeCount = 0;

    // 1. DEFINIÇÃO DE CUSTOS
    if (level === 1) { 
        cost = { souls: 500, meat: 100, bone: 100 }; 
        sacrificeCount = 0; 
    }
    else if (level === 2) { 
        // ATENÇÃO: Requer Essência Impura (do Talho)
        cost = { souls: 1500, essence_impure: 50, bone: 500 }; 
        sacrificeCount = 2; 
    }
    else if (level === 3) { 
        // ATENÇÃO: Requer Aço Sombrio (da Forja) e Essência Pura (do Templo)
        cost = { souls: 5000, essence_pure: 10, dark_steel: 200 }; 
        sacrificeCount = 5; 
    }
    else if (level === 4) { 
        cost = { souls: 15000, essence_pure: 50, dark_steel: 1000 }; 
        sacrificeCount = 10; 
    }
    else {
        window.Notify.show("Nível Máximo Alcançado.", "info");
        return false;
    }

    // 2. VALIDAÇÃO DE RECURSOS (Com aviso na tela)
    if (!this.checkCost(cost)) {
        // Encontra o que falta para avisar o jogador
        for(let r in cost) {
            if((this.resources[r] || 0) < cost[r]) {
                window.Notify.show(`Falta: ${r.toUpperCase()}`, "error");
                // Toca som de erro
                if(window.AudioSystem) window.AudioSystem.play('error');
                return false; 
            }
        }
        return false;
    }

    // 3. VALIDAÇÃO DE BIOMASSA (SACRIFÍCIO)
    // Filtra apenas servos úteis (não conta o herói, nem prédios, nem inimigos)
    let candidates = this.entities.filter(e => e.role !== 'hero' && e.role !== 'structure' && e.hp > 0);
    
    if (candidates.length < sacrificeCount) {
        window.Notify.show(`FALTAM ${sacrificeCount - candidates.length} SERVOS VIVOS PARA O SACRIFÍCIO!`, "error");
        if(window.AudioSystem) window.AudioSystem.play('error');
        return false;
    }

    // --- SE PASSOU TUDO, EXECUTA O RITUAL ---
    
    this.payCost(cost);
    const wasPaused = this.isPaused;
    this.isPaused = true; 

    // Função de finalização (após matar os servos)
    const finalizeUpgrade = () => {
        const nextLevel = this.nexusLevel + 1;
        const rootX = Math.floor(this.nexusPos.x / 64);
        const rootY = Math.floor(this.nexusPos.y / 64);
        const newSpecs = db.sizeByLevel[nextLevel] || db.sizeByLevel[level];

        // Limpa terreno ao redor
        for (let iy = 0; iy < newSpecs.h; iy++) {
            for (let ix = 0; ix < newSpecs.w; ix++) {
                const tx = rootX + ix;
                const ty = rootY + iy;
                if (this.map[ty] && this.map[ty][tx]) {
                    const cell = this.map[ty][tx];
                    if (cell.struct && cell.struct.type !== 'nexus') {
                        window.GameEngine.demolishEntity(cell.struct);
                    }
                    if (cell.propType) {
                        cell.propType = null;
                        if (window.RenderSystem) window.RenderSystem.removePropSprite(cell);
                    }
                }
            }
        }

        // Destroi visual antigo
        const currentCell = this.map[rootY][rootX];
        if (currentCell.struct && currentCell.struct.visual) {
            currentCell.struct.visual.destroy();
        }

        // Atualiza Lógica
        this.nexusLevel = nextLevel;
        this.registerBuilding(rootX, rootY, 'nexus');

        // Atualiza Visual
        if (window.RenderSystem) {
            window.RenderSystem.addBuildingSprite(rootX, rootY, 'nexus');
        }

        // Narrativa
        if (window.NarrativeSystem) {
            window.NarrativeSystem.trigger(`NEXUS_EVOLVED_${this.nexusLevel}`);
        }

        this.isPaused = wasPaused;
        this.checkUnlockables();
        this.saveGame();
        
        if (window.AudioSystem) window.AudioSystem.play('victory');
        window.GameEngine.triggerImpact(30);
    };

    // Sequência de Mortes
    const processSacrifices = (count) => {
        if (count >= sacrificeCount || candidates.length === 0) {
            setTimeout(finalizeUpgrade, 500);
            return;
        }

        const idx = Math.floor(Math.random() * candidates.length);
        const victim = candidates[idx];
        candidates.splice(idx, 1); 

        victim.hp = -999;
        if (victim.handleDeath) victim.handleDeath();

        if (window.GameEngine) {
            window.GameEngine.spawnParticle(victim.x, victim.y, "SACRIFÍCIO", "#a020f0");
            for(let k=0; k<5; k++) window.GameEngine.spawnVisualParticle(victim.x, victim.y, 'void_mist');
        }
        if (window.AudioSystem) window.AudioSystem.play('squish');

        setTimeout(() => processSacrifices(count + 1), 300);
    };

    processSacrifices(0);
    return true;
};
