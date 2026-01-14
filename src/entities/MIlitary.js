// src/entities/Military.js
// Version: 17.0 (Smart Patrol & Anti-Stuck)

window.Military = class Military {
    constructor(role, x, y) {
        this.id = 'mil_' + Math.random().toString(36).substr(2, 9);
        this.role = role || 'skeleton'; 
        this.x = x; 
        this.y = y;
        
        // Ponto de Guarda (Onde ele nasceu ou foi mandado)
        this.guardPost = { x: x, y: y }; 
        
        const stats = (window.DB && window.DB.servants[this.role]) ? window.DB.servants[this.role] : {};
        
        this.hp = stats.hp || 100;
        this.maxHp = this.hp;
        this.damage = stats.damage || 15;
        this.speed = stats.speed || 2.5;
        this.attackRange = stats.attackRange || 50; 
        this.attackSpeed = stats.attackSpeed || 60; // Frames entre ataques
        this.spriteId = stats.spriteId;
        
        this.state = 'idle';        
        this.target = null;
        this.attackCooldown = 0;
        
        // Navegação Avançada
        this.path = [];
        this.repathTimer = 0;
        this.stuckTimer = 0;
        this.lastPos = { x: x, y: y };

        this.setupSpriteAnimator();
    }

    setupSpriteAnimator() {
        if (typeof window.SpriteAnimator === 'undefined') return;
        let asset = this.spriteId || 'img_monster';
        if (!this.spriteId && (this.role === 'guard' || this.role === 'companion')) asset = 'img_heroi_idle';

        this.animator = new window.SpriteAnimator({
            default: 'idle',
            animations: {
                idle:   { assetId: asset, frames: 6, speed: 10 },
                move:   { assetId: asset, frames: 6, speed: 10 },
                attack: { assetId: asset, frames: 6, speed: 5 },
                death:  { assetId: 'img_death', frames: 6, speed: 8, loop: false }
            }
        });
    }

    update() {
        if (this.hp <= 0) { this.handleDeath(); return; }

        const GS = window.GameState;
        if (!GS || GS.isPaused) return;

        if (this.attackCooldown > 0) this.attackCooldown--;
        
        // Regeneração lenta fora de combate
        if (!this.target && this.hp < this.maxHp) this.hp += 0.02; 

        // IA Central
        this.think(GS);
        
        // Execução de Movimento
        if (this.state === 'moving') {
            this.executeMove();
        }

        this.updateAnimation();
    }

    think(GS) {
        // 1. Valida Alvo Atual
        if (this.target) {
            const targetDead = this.target.hp <= 0;
            const distSq = this.getDistSq(this.target);
            
            // Se o alvo morreu ou fugiu muito longe do posto de guarda (1200px), desiste
            const distFromPost = (this.target.x - this.guardPost.x)**2 + (this.target.y - this.guardPost.y)**2;
            
            if (targetDead || distFromPost > 1440000) { 
                this.target = null;
                this.state = 'returning';
            } else {
                // Combate ou Perseguição
                if (distSq <= (this.attackRange * this.attackRange)) {
                    this.state = 'combat';
                    if (this.attackCooldown <= 0) this.performAttack();
                } else {
                    this.state = 'moving';
                    this.moveAlongPath(this.target);
                }
                return;
            }
        }

        // 2. Sem Alvo: Procura Inimigos Próximos
        const enemy = this.findNearestEnemy(GS, 400); // Visão de 400px
        if (enemy) {
            this.target = enemy;
            return;
        }

        // 3. Sem Inimigos: Volta para o Posto de Guarda
        const distToPost = (this.x - this.guardPost.x)**2 + (this.y - this.guardPost.y)**2;
        if (distToPost > 10000) { // Se longe > 100px
            this.state = 'moving';
            this.moveAlongPath(this.guardPost);
        } else {
            this.state = 'idle';
        }
    }

    findNearestEnemy(GS, range) {
        let nearest = null;
        let minD = range * range;

        for (let en of GS.enemies) {
            if (en.hp > 0) {
                const d = (en.x - this.x)**2 + (en.y - this.y)**2;
                if (d < minD) {
                    minD = d;
                    nearest = en;
                }
            }
        }
        return nearest;
    }

    moveAlongPath(target) {
        // Usa Pathfinder se estiver longe (> 200px) para evitar paredes
        const distSq = (target.x - this.x)**2 + (target.y - this.y)**2;
        
        if (distSq > 40000) { // 200px
            this.repathTimer++;
            if (this.repathTimer > 20 && window.Pathfinder) { // Recalcula a cada ~0.3s
                this.repathTimer = 0;
                const newPath = window.Pathfinder.findPath({x:this.x, y:this.y}, {x:target.x, y:target.y});
                if (newPath && newPath.length > 0) this.path = newPath;
            }
        } else {
            // Perto: Vai direto
            this.path = [{x: target.x, y: target.y}];
        }
    }

    executeMove() {
        let destX, destY;

        // Se tem caminho calculado, segue os nós
        if (this.path && this.path.length > 0) {
            const node = this.path[0];
            destX = node.x; destY = node.y;
            
            // Se chegou no nó, remove
            if ((this.x - destX)**2 + (this.y - destY)**2 < 400) {
                this.path.shift();
            }
        } else if (this.target) {
            // Fallback: vai direto no alvo
            destX = this.target.x; destY = this.target.y;
        } else {
            return;
        }

        // Anti-Stuck: Se não andou nada em 30 frames, teleporta levemente pro lado (deslize)
        if (Math.abs(this.x - this.lastPos.x) < 0.5 && Math.abs(this.y - this.lastPos.y) < 0.5) {
            this.stuckTimer++;
            if (this.stuckTimer > 30) {
                this.x += (Math.random() - 0.5) * 20;
                this.y += (Math.random() - 0.5) * 20;
                this.stuckTimer = 0;
            }
        } else {
            this.stuckTimer = 0;
        }
        this.lastPos = {x: this.x, y: this.y};

        // Movimento Físico
        const angle = Math.atan2(destY - this.y, destX - this.x);
        this.x += Math.cos(angle) * this.speed;
        this.y += Math.sin(angle) * this.speed;
        
        this.facingRight = (destX > this.x);
    }

    performAttack() {
        if (!this.target) return;
        this.attackCooldown = this.attackSpeed;
        
        if (window.GameEngine) window.GameEngine.applyDamage(this.target, this.damage, this);
        if (window.AudioSystem) window.AudioSystem.play('attack');
        
        // Pequeno avanço visual no ataque
        const angle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
        this.x += Math.cos(angle) * 5;
        this.y += Math.sin(angle) * 5;
    }

    // Comandos Manuais (RTS)
    issueManualOrder(target) {
        this.target = null; // Limpa alvo antigo
        if (target.role === 'enemy') {
            this.target = target;
        } else {
            // Se clicou no chão, define novo posto de guarda
            this.guardPost = { x: target.x, y: target.y };
            this.state = 'moving';
        }
    }

    handleDeath() { /* ... Lógica padrão igual ao anterior ... */ 
        if (this.state !== 'dead') {
            this.state = 'dead';
            if (this.animator) this.animator.play('death');
        }
        if (this.animator) this.animator.update();
        if (this.animator && this.animator.finished) {
            this.turnToCorpse();
            this.role = 'removed';
        }
    }
    
    turnToCorpse() { /* ... Lógica padrão igual ao anterior ... */ 
        const GS = window.GameState;
        const tx = Math.floor(this.x / 64);
        const ty = Math.floor(this.y / 64);
        if (GS.map[ty] && GS.map[ty][tx]) {
            const cell = GS.map[ty][tx];
            if (!cell.struct && cell.terrain !== 'ocean') {
                if(window.RenderSystem) window.RenderSystem.removePropSprite(cell);
                cell.propType = 'corpse';
                if(window.RenderSystem) window.RenderSystem.createStaticProp(cell, tx, ty, window.RenderSystem.gridToIso(tx, ty));
            }
        }
    }

    updateAnimation() {
        if (!this.animator) return;
        if (this.state === 'dead') { if(this.animator.currentAnim !== 'death') this.animator.play('death'); }
        else if (this.state === 'combat') this.animator.play('attack');
        else if (this.state === 'moving') this.animator.play('move');
        else this.animator.play('idle');
        this.animator.update();
    }
    
    getDistSq(t) { return (t.x-this.x)**2 + (t.y-this.y)**2; }
};