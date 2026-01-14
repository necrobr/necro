// src/systems/JobSystem.js
// Version: 3.0 (Database Driven Harvest & Multi-tile Clear)

window.JobSystem = {
    // Filas de trabalho disponíveis
    queues: {
        tree: [],
        rock: [],
        corpse: [],
        build: [] 
    },
    
    // Cache de estações de trabalho (Nexus, Talho, etc)
    workstations: {},

    // IDs de tarefas já atribuídas para evitar duplicidade
    assignedJobs: new Set(),

    init() {
        console.log("[JobSystem] Sistema de Despacho v3.0 (DB Integration) iniciado.");
    },

    // =========================================================================
    // 1. REGISTRO E VARREDURA
    // =========================================================================
    
    registerTarget(type, x, y, id, extraData = {}) {
        // Se for recurso natural (Árvore, Pedra, Corpo)
        if (this.queues[type]) {
            const exists = this.queues[type].some(j => j.id === id);
            if (!exists) {
                this.queues[type].push({ x, y, id, type, ...extraData });
            }
        }
        // Se for Estação de Trabalho (Prédio)
        else {
            if (!this.workstations[type]) this.workstations[type] = [];
            const exists = this.workstations[type].some(w => w.id === id);
            if (!exists) {
                this.workstations[type].push({ x, y, id, type, ...extraData });
            }
        }
    },

    unregisterTarget(type, id) {
        if (this.queues[type]) {
            this.queues[type] = this.queues[type].filter(j => j.id !== id);
        }
        this.assignedJobs.delete(id);
    },

    /**
     * Varre o mapa inteiro para encontrar trabalhos.
     * Chamado ao carregar o jogo ou periodicamente.
     */
    scanMap() {
        console.log("[JobSystem] Realizando varredura do mapa...");
        const GS = window.GameState;
        if (!GS || !GS.map) return;

        // Limpa filas atuais
        this.queues.tree = [];
        this.queues.rock = [];
        this.queues.corpse = [];
        this.assignedJobs.clear();

        const size = GS.map.length;

        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const cell = GS.map[y][x];
                if (!cell) continue;
                
                // Coordenada em Pixels (Centro do Tile)
                const px = x * 64 + 32;
                const py = y * 64 + 32;

                // 1. Recursos Naturais (Props)
                if (cell.propType) {
                    // Ignora tiles "fantasmas" (apenas a raiz registra o trabalho)
                    if (cell.propType === 'occupied_prop') continue;

                    const id = `prop_${x}_${y}`;
                    
                    // Verifica no DB se é colhível ou usa lógica de string
                    const dbProp = window.DB.props && window.DB.props[cell.propType];
                    
                    // ÁRVORES
                    if (cell.propType.includes('tree') && !cell.propType.includes('cuttree')) {
                        this.registerTarget('tree', px, py, id);
                    } 
                    // ROCHAS / MINÉRIOS
                    else if (cell.propType.includes('rock') || cell.propType.includes('iron') || cell.propType.includes('cluster')) {
                        this.registerTarget('rock', px, py, id);
                    } 
                    // CORPOS
                    else if (cell.propType === 'corpse') {
                        this.registerTarget('corpse', px, py, id);
                    }
                    // GENÉRICO DO DB (Se tiver 'harvest' definido)
                    else if (dbProp && dbProp.harvest) {
                        // Mapeia ferramenta para fila: axe->tree, pickaxe->rock, hands->corpse
                        let queueType = 'rock'; // Default
                        if (dbProp.harvest.tool === 'axe') queueType = 'tree';
                        if (dbProp.harvest.tool === 'hands') queueType = 'corpse';
                        this.registerTarget(queueType, px, py, id);
                    }
                }

                // 2. Estruturas de Trabalho
                if (cell.struct && cell.struct.root && cell.struct.root.x === x && cell.struct.root.y === y) {
                    const type = cell.struct.type;
                    const dbInfo = window.DB.buildings[type];
                    // Registra se for workstation, nexus ou stockpile
                    if (dbInfo && (dbInfo.isWorkstation || type === 'nexus' || type === 'stockpile' || type === 'despojos')) {
                        this.registerTarget(type, px, py, cell.struct.id);
                    }
                }
            }
        }
    },

    // =========================================================================
    // 2. SISTEMA DE ATRIBUIÇÃO (DESPACHO)
    // =========================================================================
    
    requestJob(workerRole, workerX, workerY, searchRadius = 2500) {
        let targetType = null;
        if (workerRole === 'lumberjack') targetType = 'tree';
        else if (workerRole === 'builder') targetType = 'rock'; 
        else if (workerRole === 'harvester') targetType = 'corpse';

        if (!targetType || !this.queues[targetType]) return null;

        let bestJob = null;
        let minScore = Infinity; 

        // Algoritmo de Busca: Proximidade
        for (let job of this.queues[targetType]) {
            if (this.assignedJobs.has(job.id)) continue;
            
            const distSq = (job.x - workerX)**2 + (job.y - workerY)**2;
            
            // Só aceita se estiver dentro do raio de visão logística
            if (distSq <= searchRadius**2 && distSq < minScore) {
                minScore = distSq;
                bestJob = job;
            }
        }

        if (bestJob) {
            this.assignedJobs.add(bestJob.id);
            return bestJob;
        }
        return null;
    },

    getJobBySpecificType(type, workerX, workerY, range) {
        if (!this.queues[type]) return null;
        let best = null;
        let minD = Infinity;
        for (let job of this.queues[type]) {
            if (this.assignedJobs.has(job.id)) continue;
            const d = (job.x - workerX)**2 + (job.y - workerY)**2;
            if (d < range**2 && d < minD) { minD = d; best = job; }
        }
        if (best) this.assignedJobs.add(best.id);
        return best;
    },

    releaseJob(jobId) {
        if (jobId) this.assignedJobs.delete(jobId);
    },

    // =========================================================================
    // 3. ESTRATÉGIAS DE TRABALHO (A LÓGICA INTELIGENTE)
    // =========================================================================
    
    getStrategy(role) {
        const strategies = {
            
            // --- LENHADOR (Corta árvore -> Vira Toco) ---
            lumberjack: {
                workTime: 80,
                onComplete: (servant, target, GS) => {
                    const tx = Math.floor(target.x / 64);
                    const ty = Math.floor(target.y / 64);
                    const cell = GS.map[ty] ? GS.map[ty][tx] : null;
                    
                    // Busca dados de colheita no DB ou usa fallback
                    const propType = cell ? cell.propType : 'tree';
                    const dbProp = (window.DB.props && window.DB.props[propType]) ? window.DB.props[propType] : null;
                    
                    const resourceType = (dbProp && dbProp.harvest) ? dbProp.harvest.type : 'wood';
                    const amount = (dbProp && dbProp.harvest) ? dbProp.harvest.amount : servant.maxCapacity;

                    if (cell) {
                        // Transforma em Toco
                        cell.propType = 'cuttree';
                        cell.cutDay = GS.stats.days;
                        
                        this.unregisterTarget('tree', target.id);
                        
                        // Atualiza Visual
                        if(window.RenderSystem) {
                            window.RenderSystem.removePropSprite(cell);
                            const iso = window.RenderSystem.gridToIso(tx, ty);
                            window.RenderSystem.createStaticProp(cell, tx, ty, iso);
                        }
                        
                        // Atualiza Colisão (Tocos são andáveis)
                        if(window.Pathfinder) window.Pathfinder.updateTile(tx, ty, 1);
                    }
                    
                    // Entrega recurso ao servo
                    servant.heldResource = { type: resourceType, amount: amount };
                }
            },

            // --- MINERADOR (Quebra Rocha -> Limpa Área) ---
            builder: {
                workTime: 100,
                onComplete: (servant, target, GS) => {
                    const tx = Math.floor(target.x / 64);
                    const ty = Math.floor(target.y / 64);
                    const cell = GS.map[ty] ? GS.map[ty][tx] : null;

                    if (cell) {
                        const propType = cell.propType;
                        const dbProp = (window.DB.props && window.DB.props[propType]) ? window.DB.props[propType] : null;
                        
                        const resourceType = (dbProp && dbProp.harvest) ? dbProp.harvest.type : 'iron';
                        const amount = (dbProp && dbProp.harvest) ? dbProp.harvest.amount : servant.maxCapacity;
                        
                        // Determina tamanho para limpar tiles fantasmas
                        const w = dbProp ? dbProp.size.w : 1;
                        const h = dbProp ? dbProp.size.h : 1;

                        // Limpeza de Área (Remove Raiz e Ocupados)
                        for(let iy=0; iy<h; iy++) {
                            for(let ix=0; ix<w; ix++) {
                                const subX = tx + ix;
                                const subY = ty + iy;
                                if(GS.map[subY] && GS.map[subY][subX]) {
                                    const subCell = GS.map[subY][subX];
                                    subCell.propType = null; // Limpa lógico
                                    
                                    if(window.RenderSystem) window.RenderSystem.removePropSprite(subCell);
                                    if(window.Pathfinder) window.Pathfinder.updateTile(subX, subY, 1); // Libera caminho
                                }
                            }
                        }
                        
                        this.unregisterTarget('rock', target.id);
                        servant.heldResource = { type: resourceType, amount: amount };
                    }
                }
            },

            // --- ARRASTADOR (Pega Corpo -> Limpa 1x1) ---
            harvester: {
                workTime: 60,
                onComplete: (servant, target, GS) => {
                    const tx = Math.floor(target.x / 64);
                    const ty = Math.floor(target.y / 64);
                    const cell = GS.map[ty] ? GS.map[ty][tx] : null;

                    if (cell) {
                        cell.propType = null; // Remove corpo do chão
                        if(cell.corpseData) delete cell.corpseData;
                        
                        this.unregisterTarget('corpse', target.id);
                        if(window.RenderSystem) window.RenderSystem.removePropSprite(cell);
                    }
                    
                    // Arrastador carrega corpos inteiros
                    servant.heldResource = { type: 'corpses', amount: 1 };
                }
            },

            // --- REFINADORES (Processamento em Mesa) ---
            butcher: {
                workTime: 180,
                onComplete: (servant, target, GS) => {
                    const info = window.DB.servants['butcher'];
                    const output = info.recipe.output;
                    
                    // Adiciona produção direto ao estoque (abstração)
                    GS.addResource('meat', output.meat);
                    GS.addResource('bone', output.bone);
                    GS.addResource('essence_impure', output.essence_impure);
                    
                    window.GameEngine.spawnParticle(target.x, target.y - 40, "+CARNE", "#e57373");
                    servant.heldResource = null; // Já depositou
                }
            },
            runic_smith: {
                workTime: 200,
                onComplete: (servant, target, GS) => {
                    GS.addResource('dark_steel', 1);
                    window.GameEngine.spawnParticle(target.x, target.y - 40, "+AÇO", "#a020f0");
                    servant.heldResource = null;
                }
            },
            cultist: {
                workTime: 300,
                onComplete: (servant, target, GS) => {
                    GS.addResource('essence_pure', 1);
                    window.GameEngine.spawnParticle(target.x, target.y - 40, "+ESSÊNCIA", "#ffd700");
                    servant.heldResource = null;
                }
            }
        };

        return strategies[role] || { workTime: 100, onComplete: () => {} };
    },

    update() {}
};