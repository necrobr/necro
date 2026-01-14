/**
 * @file src/entities/ServantStates.js
 * @version 0.59 - JobSystem API Fix
 * @description Gerenciador de estados da FSM.
 */

window.ServantStates = window.ServantStates || {};

// =========================================================================
// 1. ESTADO: IDLE (TOMADA DE DECISÃO / GUARDA)
// =========================================================================
window.ServantStates.Idle = class extends window.State {
    constructor(wait = 0) { super(); this.name = 'idle'; this.wait = wait; }

    enter(servant) {
        servant.target = null;
    }

    execute(servant) {
        const GS = window.GameState;
        // Segurança: Se o servo foi deletado do DB, usa objeto vazio
        const info = window.DB.servants[servant.role] || {};

        // 1. Verifica se há insumos para produção (Refinadores)
        if (info.recipe && info.recipe.input) {
            const inputType = Object.keys(info.recipe.input)[0];
            if ((window.GameState.resources[inputType] || 0) < info.recipe.input[inputType]) {
                servant.statusMessage = `⚠️ PARALISADO: FALTA DE ${inputType.toUpperCase()}`;
                this.wait = 180;
                return;
            }
        }

        // 2. Processa tempo de espera
        if (this.wait > 0) {
            this.wait--;
            if (servant.behaviorPriority === 'standby') {
                servant.statusMessage = "EM GUARDA (STANDBY)";
            } else if (info.recipe?.input) {
                servant.statusMessage = "AGUARDANDO INSUMOS";
            } else {
                servant.statusMessage = "AGUARDANDO ORDENS";
            }
            return;
        }

        // Fim do standby manual
        if (servant.behaviorPriority === 'standby') {
            servant.behaviorPriority = null;
        }

        // --- CASO 1: ENTREGA PENDENTE (Mochila Cheia) ---
        if (servant.heldResource) {
            servant.statusMessage = "CARGA IDENTIFICADA: BUSCANDO DEPÓSITO";
            servant.fsm.changeState(new window.ServantStates.Return());
            return;
        }

        // --- CASO 2: MEMÓRIA DE PRIORIDADE (MANUAL) ---
        if (servant.behaviorPriority) {
            let job = null;
            
            if (servant.behaviorPriority === 'combat') {
                // Busca inimigo próximo
                job = GS.enemies.find(en => en.hp > 0 && Math.hypot(en.x - servant.x, en.y - servant.y) < 1000);
            } else {
                // Busca trabalho específico (Ex: Cliquei numa árvore específica)
                // OBS: JobSystem v2.1 suporta getJobBySpecificType
                if (window.JobSystem && window.JobSystem.getJobBySpecificType) {
                    job = window.JobSystem.getJobBySpecificType(servant.behaviorPriority, servant.x, servant.y, 2000);
                }
            }

            if (job) {
                servant.target = job;
                servant.statusMessage = `ORDEM DIRETA: ${servant.behaviorPriority.toUpperCase()}`;
                servant.fsm.changeState(new window.ServantStates.MoveToJob());
                return;
            } else {
                servant.behaviorPriority = null; // Desiste se não achou
            }
        }

        // --- CASO 3: REFINADORES (LOGÍSTICA) ---
        if (info.recipe?.input) {
            const inputType = Object.keys(info.recipe.input)[0];
            if ((GS.resources[inputType] || 0) >= (info.recipe.input[inputType] || 1)) {
                servant.fsm.changeState(new window.ServantStates.FetchingIngredients(inputType));
                return;
            }
        }

        // --- CASO 4: COLETORES (AUTONOMIA) ---
        // AQUI ESTAVA O ERRO: Mudamos de getNearestJob para requestJob
        let autoJob = null;
        if (window.JobSystem && window.JobSystem.requestJob) {
            autoJob = window.JobSystem.requestJob(servant.role, servant.x, servant.y, 2500);
        }

        if (autoJob) {
            servant.target = autoJob;
            servant.fsm.changeState(new window.ServantStates.MoveToJob());
        } else {
            servant.statusMessage = "NENHUM TRABALHO DISPONÍVEL";
            this.wait = 60; // Espera 1 segundo antes de tentar de novo
        }
    }
};

// src/entities/ServantStates.js

// =========================================================================
// 2. ESTADO: FETCHING INGREDIENTS (BUSCA NO ESTOQUE)
// =========================================================================
window.ServantStates.FetchingIngredients = class extends window.State {
    constructor(res) { super(); this.name = 'fetching_ingredients'; this.resourceType = res; }
    
    execute(servant) {
        servant.statusMessage = `BUSCANDO ${this.resourceType.toUpperCase()}`;

        // Usa a mesma lógica de filtro: Procura um stockpile que ACEITA (e portanto contém) o recurso
        const storage = window.GameState.findNearestStockpile(servant.x, servant.y, this.resourceType);
        
        if (storage) {
            servant.moveTo(storage, 40);
            if (servant.hasArrived(storage, 50)) {
                const info = window.DB.servants[servant.role];
                const amount = info.recipe.input[this.resourceType];
                
                // Verifica estoque global
                if ((window.GameState.resources[this.resourceType] || 0) >= amount) {
                    window.GameState.addResource(this.resourceType, -amount);
                    servant.heldResource = { type: this.resourceType, amount: amount };
                    servant.fsm.changeState(new window.ServantStates.MoveToWorkstation());
                } else {
                    servant.statusMessage = "FALTA NO ESTOQUE GLOBAL";
                    servant.fsm.changeState(new window.ServantStates.Idle(60));
                }
            }
        } else {
            servant.statusMessage = "ERRO: SEM DEPÓSITO COMPATÍVEL";
            // Se não achar depósito específico, fica parado
            servant.fsm.changeState(new window.ServantStates.Idle(100));
        }
    }
};

// =========================================================================
// 3. ESTADO: MOVE TO WORKSTATION (IDA PARA A MESA)
// =========================================================================
window.ServantStates.MoveToWorkstation = class extends window.State {
    constructor() { super(); this.name = 'moving_to_workstation'; }
    execute(servant) {
        const info = window.DB.servants[servant.role];
        const stationType = info?.recipe?.workstation || "nexus";
        servant.statusMessage = `INDO PARA: ${stationType.toUpperCase()}`;

        // Busca a estação de trabalho nas filas do JobSystem
        let station = null;
        if (window.JobSystem.workstations[stationType] && window.JobSystem.workstations[stationType].length > 0) {
            // Pega a primeira disponível (poderia ser a mais próxima)
            station = window.JobSystem.workstations[stationType][0];
        }

        if (station) {
            servant.moveTo(station, 40);
            if (servant.hasArrived(station, 55)) {
                servant.target = station;
                servant.fsm.changeState(new window.ServantStates.Working());
            }
        } else {
            servant.statusMessage = "ERRO: SEM MESA DE TRABALHO";
            servant.fsm.changeState(new window.ServantStates.Idle(120));
        }
    }
};

// =========================================================================
// 4. ESTADO: WORKING (PROCESSAMENTO)
// =========================================================================
window.ServantStates.Working = class extends window.State {
    constructor() { super(); this.name = 'working'; }
    enter(servant) {
        // Tenta pegar o tempo de trabalho do JobSystem ou usa padrão
        const strat = window.JobSystem.getStrategy ? window.JobSystem.getStrategy(servant.role) : null;
        servant.workTimer = strat ? strat.workTime : 100;
    }
    execute(servant) {
        if (!servant.target) { servant.fsm.changeState(new window.ServantStates.Idle()); return; }

        servant.statusMessage = "TRABALHANDO...";
        servant.workTimer--;

        // Efeito visual periódico
        if (servant.workTimer % 30 === 0) {
            window.GameEngine?.playWorkFeedback(servant.target.x, servant.target.y, servant.target.type || servant.target.propType);
        }

        if (servant.workTimer <= 0) {
            servant.completeJob(window.GameState);
            // Se tem recurso na mão, vai entregar. Se não, volta pro Idle.
            servant.fsm.changeState(servant.heldResource ? new window.ServantStates.Return() : new window.ServantStates.Idle(10));
        }
    }
};

// =========================================================================
// 5. ESTADO: RETURN (ENTREGA)
// =========================================================================
window.ServantStates.Return = class extends window.State {
    constructor() { super(); this.name = 'returning'; }
    execute(servant) {
        servant.statusMessage = "DESCARREGANDO";
        
        // Se por algum erro ele não tiver recurso, volta ao Idle
        if (!servant.heldResource) {
            servant.fsm.changeState(new window.ServantStates.Idle());
            return;
        }

        const storage = window.GameState.findNearestStockpile(servant.x, servant.y, servant.heldResource.type);
        if (storage) {
            servant.moveTo(storage, 45);
            if (servant.hasArrived(storage, 60)) {
                servant.depositResource(window.GameState);
                servant.fsm.changeState(new window.ServantStates.Idle(20));
            }
        } else {
            servant.statusMessage = "SEM DEPÓSITO VÁLIDO";
            // Tenta ir para o Nexus como fallback
            if (window.GameState.nexusPos) {
                servant.moveTo(window.GameState.nexusPos, 45);
                if (servant.hasArrived(window.GameState.nexusPos, 80)) {
                    servant.depositResource(window.GameState);
                    servant.fsm.changeState(new window.ServantStates.Idle(20));
                }
            }
        }
    }
};

// =========================================================================
// 6. ESTADO: MOVE TO JOB (COLETA NO MUNDO)
// =========================================================================
window.ServantStates.MoveToJob = class extends window.State {
    constructor() { super(); this.name = 'moving_to_job'; }
    execute(servant) {
        // Validação: Se o alvo sumiu ou foi destruído
        if (!servant.target) { 
            servant.fsm.changeState(new window.ServantStates.Idle()); 
            return; 
        }

        // Se for inimigo
        if (servant.target.role === 'enemy') {
            servant.statusMessage = "ATACANDO";
            servant.moveTo(servant.target, 40);
            if (servant.hasArrived(servant.target, 50)) {
                window.GameEngine?.applyDamage(servant.target, servant.damage, servant);
                servant.workTimer = 40; // Cooldown de ataque
            }
            if (servant.target.hp <= 0) { 
                servant.target = null; 
                servant.fsm.changeState(new window.ServantStates.Idle(20)); 
            }
        } else {
            // Recurso normal
            servant.statusMessage = `INDO ATÉ ${servant.target.type || "RECURSO"}`;
            servant.moveTo(servant.target, 45);
            if (servant.hasArrived(servant.target, 55)) {
                servant.fsm.changeState(new window.ServantStates.Working());
            }
        }
    }
};

// =========================================================================
// 7. ESTADO: MOVE TO LOCATION (CAMINHADA LIVRE)
// =========================================================================
window.ServantStates.MoveToLocation = class extends window.State {
    constructor(dest) { super(); this.name = 'moving_to_location'; this.dest = dest; }
    execute(servant) {
        servant.statusMessage = "MOVENDO-SE";
        if (!this.dest) { servant.fsm.changeState(new window.ServantStates.Idle()); return; }

        servant.moveTo(this.dest, 10);
        if (servant.hasArrived(this.dest, 15)) {
            // Entra em standby longo
            servant.fsm.changeState(new window.ServantStates.Idle(9999));
            servant.statusMessage = "EM POSIÇÃO";
        }
    }
};

// =========================================================================
// 8. ESTADO: MANUAL ACTION (AÇÃO DIRETA)
// =========================================================================
window.ServantStates.ManualAction = class extends window.State {
    constructor(t) { super(); this.name = 'manual_action'; this.target = t; }
    execute(servant) {
        if (!this.target) { servant.fsm.changeState(new window.ServantStates.Idle()); return; }
        
        servant.statusMessage = "ORDEM PRIORITÁRIA";

        if (Math.hypot(this.target.x - servant.x, this.target.y - servant.y) > 70) {
            servant.moveTo(this.target, 60);
        } else {
            // Chegou, trabalha
            if (servant.workTimer <= 0) servant.workTimer = 100;
            servant.workTimer--;

            if (servant.workTimer % 30 === 0) {
                window.GameEngine?.playWorkFeedback(this.target.x, this.target.y, this.target.type || this.target.propType);
            }

            if (servant.workTimer <= 0) {
                servant.completeJob(window.GameState);
                servant.target = null;
                servant.fsm.changeState(servant.heldResource ? new window.ServantStates.Return() : new window.ServantStates.Idle(30));
            }
        }
    }
};