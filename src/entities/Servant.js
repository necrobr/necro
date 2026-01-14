/**
 * @file src/entities/Servant.js
 * @version 0.57 - Specialist RTS Logic & Diagnostics
 * @description Classe base para todos os servos. Implementa:
 * - Memória de prioridade (Standby para movimentação livre).
 * - Sistema de mensagens de diagnóstico para o Inspector Panel.
 * - Física de carga e penalidade de velocidade.
 */

window.Servant = class Servant {
    constructor(role, x, y) {
        // --- IDENTIDADE ---
        this.id = 'serv_' + Math.random().toString(36).substr(2, 9);
        this.role = role || 'builder';
        this.x = x;
        this.y = y;

        // --- ATRIBUTOS (Carregados do Database.js) ---
        const stats = window.DB.servants[this.role] || {};
        this.name = stats.name || "Servo";
        this.hp = stats.hp || 150;
        this.maxHp = this.hp;
        this.speed = stats.speed || 3.5;
        this.damage = stats.damage || 10;
        this.spriteId = stats.spriteId || `img_${this.role}`;
        this.maxCapacity = stats.maxCapacity || 10;

        // --- ESTADO DE TRABALHO E DIAGNÓSTICO ---
        this.facingRight = true;
        this.workTimer = 0;
        this.heldResource = null; 
        this.target = null;
        this.behaviorPriority = null; 
        this.statusMessage = "CONECTANDO À ALMA..."; // Para o InspectorPanel
        
        // --- INICIALIZAÇÃO DA IA (FSM) ---
        if (window.StateMachine && window.ServantStates.Idle) {
            this.fsm = new window.StateMachine(this);
            this.fsm.changeState(new window.ServantStates.Idle());
        }

        this.setupSpriteAnimator();
    }

    setupSpriteAnimator() {
        if (typeof window.SpriteAnimator === 'undefined') return;
        const base = this.spriteId;
        this.animator = new window.SpriteAnimator({
            default: 'idle',
            animations: {
                idle:  { assetId: `${base}_idle`,  frames: 3, speed: 14, loopDelay: 40 },
                move:  { assetId: `${base}_walk`,  frames: 3, speed: 4 },
                work:  { assetId: `${base}_work`,  frames: 3, speed: 4 },
                death: { assetId: 'img_death',     frames: 3, speed: 3, loop: false }
            }
        });
    }

    update() {
        if (this.hp <= 0) {
            this.handleDeath();
            return;
        }

        const GS = window.GameState;
        if (!GS || GS.isPaused) return;

        if (this.fsm) this.fsm.update();

        this.updateAnimation();
    }

    updateAnimation() {
        if (!this.animator) return;
        const stateName = this.fsm?.currentState?.name || 'idle';

        if (stateName === 'working' || stateName === 'manual_action') {
            this.animator.play('work');
        } else if (stateName.includes('moving') || stateName === 'returning' || stateName === 'fetching_ingredients') {
            this.animator.play('move');
        } else if (this.hp <= 0) {
            this.animator.play('death');
        } else {
            this.animator.play('idle');
        }
        this.animator.update();
    }

    /**
     * @notificação Função ATUALIZADA v0.57
     * Implementa suporte para movimentação livre (isPositionOnly) e standby.
     */
// Localize o método issueManualOrder no seu Servant.js e atualize a lógica de decisão:

    issueManualOrder(target) {
        if (!target) return;

        // 1. Liberação de Reservas e Limpeza de Estado
        if (this.target && this.target.id) window.JobSystem?.releaseJob(this.target.id);
        this.heldResource = null;
        this.target = target;
        this.workTimer = 0;

        // 2. Lógica de Diferenciação: Solo (incluindo tile_probe) vs Objeto
        // ATUALIZADO: Agora verifica se o papel é 'tile_probe' ou se é 'isTile'
        if (target.isPositionOnly || target.isTile || target.role === 'tile_probe') {
            this.behaviorPriority = 'standby'; 
            this.statusMessage = "ORDEM DE MARCHA: PONTO ESTRATÉGICO";
            this.fsm.changeState(new window.ServantStates.MoveToLocation(target));
            
            window.GameEngine?.spawnParticle(this.x, this.y - 40, "MARCHANDO", "#ffffff");
        } 
        else {
            // Caso: Clique em Recurso, Inimigo ou Estrutura
            const type = (target.type || target.propType || target.role || "").toLowerCase();
            
            if (type.includes('tree')) this.behaviorPriority = 'tree';
            else if (type.includes('rock') || type.includes('iron')) this.behaviorPriority = 'rock';
            else if (type === 'corpse') this.behaviorPriority = 'corpse';
            else if (target.role === 'enemy') this.behaviorPriority = 'combat';
            else this.behaviorPriority = null;

            this.statusMessage = `ORDEM DIRETA: ALVO IDENTIFICADO`;
            this.fsm.changeState(new window.ServantStates.ManualAction(target));
            
            const label = this.behaviorPriority ? `FOCO: ${this.behaviorPriority.toUpperCase()}` : "ORDEM DIRETA";
            window.GameEngine?.spawnParticle(this.x, this.y - 40, label, "#ffd700");
        }
    }

    getActualSpeed() {
        let finalSpeed = this.speed;
        if (this.heldResource) {
            const weightRatio = (this.heldResource.type === 'corpses') ? 1 : (this.heldResource.amount / this.maxCapacity);
            finalSpeed *= (1 - (weightRatio * 0.4));
        }
        if (window.GameState?.mantleLevels?.general >= 2) finalSpeed *= 1.15;
        return finalSpeed;
    }

    /**
     * @notificação Função ATUALIZADA v0.57
     * Melhora a precisão do pathing e atualiza statusMessage em tempo real.
     */
    moveTo(dest, stopDist = 10) {
        if (!dest) return;

        const dx = dest.x - this.x;
        const dy = dest.y - this.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= stopDist) return;

        const currentSpeed = this.getActualSpeed();
        const angle = Math.atan2(dy, dx);
        
        this.x += Math.cos(angle) * currentSpeed;
        this.y += Math.sin(angle) * currentSpeed;

        if (dx > 0.1) this.facingRight = true;
        else if (dx < -0.1) this.facingRight = false;

        if (window.PhysicsTool) window.PhysicsTool.resolve(this);
    }

    hasArrived(dest, dist) {
        if (!dest) return false;
        return Math.hypot(dest.x - this.x, dest.y - this.y) < dist;
    }

    depositResource(GS) {
        if (!this.heldResource) return;
        GS.addResource(this.heldResource.type, this.heldResource.amount);
        window.GameEngine?.spawnParticle(this.x, this.y - 45, `+${this.heldResource.amount} ${this.heldResource.type.toUpperCase()}`, "#00ffaa");
        window.AudioSystem?.play('coin');
        this.heldResource = null;
    }

    performActionOnTarget(target) {
        const GS = window.GameState;
        if (!target || !GS) return;
        const strategy = window.JobSystem?.getStrategy(this.role);
        if (strategy?.onComplete) strategy.onComplete(this, target, GS);
        const tType = (target.propType || target.type || "").toLowerCase();
        window.GameEngine?.playWorkFeedback(target.x, target.y, tType);
    }

    completeJob(GS) {
        if (!this.target) return;
        this.performActionOnTarget(this.target);
    }

    handleDeath() {
        if (this.state === 'dead') return;
        this.state = 'dead';
        if (this.target?.id) window.JobSystem?.releaseJob(this.target.id);
        if (this.animator) this.animator.play('death');
        if (window.GameState) window.GameState.resources.pop = Math.max(0, window.GameState.resources.pop - 1);
        setTimeout(() => { this.role = 'removed'; }, 2000);
    }
};

console.log("[Servant] v0.57 Master Logic carregado.");