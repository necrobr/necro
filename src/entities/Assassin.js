// src/entities/Assassin.js
// Version: 4.0 (Smart Hunter)

window.Assassin = class Assassin extends window.Military { 
    constructor(role, x, y, targetId = null) {
        super(role, x, y);
        this.role = 'assassin';
        this.assignedTargetId = targetId; 
        this.speed = 5.5; // Muito Rápido
        this.damage = 60; // Letal
        this.attackRange = 40; // Corpo a corpo curto
    }

    think(GS) {
        // 1. Prioridade Absoluta: Contrato
        if (this.assignedTargetId) {
            let contract = GS.enemies.find(e => e.id === this.assignedTargetId);
            if (contract && contract.hp > 0) {
                this.target = contract;
            } else {
                // Contrato cumprido ou alvo sumiu
                this.assignedTargetId = null;
                if(window.Notify) window.Notify.show("Alvo eliminado.", "success");
            }
        }

        // 2. Se tem alvo (seja contrato ou agro)
        if (this.target && this.target.hp > 0) {
            const distSq = this.getDistSq(this.target);
            
            if (distSq <= (this.attackRange * this.attackRange)) {
                this.state = 'combat';
                this.facingRight = (this.target.x > this.x);
                if (this.attackCooldown <= 0) {
                    // Dano Crítico (Backstab)
                    const isBackstab = (this.target.facingRight === this.facingRight);
                    const dmg = isBackstab ? this.damage * 2 : this.damage;
                    
                    window.GameEngine.applyDamage(this.target, dmg, this);
                    if(isBackstab) window.GameEngine.spawnParticle(this.target.x, this.target.y, "CRÍTICO!", "#ff0000");
                    
                    this.attackCooldown = this.attackSpeed;
                    if(window.AudioSystem) window.AudioSystem.play('attack');
                }
            } else {
                this.state = 'moving';
                this.moveAlongPath(this.target);
            }
        } 
        else {
            // 3. Modo Caça Livre (Hunt Mode)
            // Diferente do soldado, o assassino procura no mapa TODO, não só perto
            const victim = this.findNearestEnemy(GS, 2000); // Raio enorme
            if (victim) {
                this.target = victim;
            } else {
                // Se não tem ninguém, volta pro Lorde (não pro posto)
                if (GS.player) {
                    const distToLord = this.getDistSq(GS.player);
                    if (distToLord > 25000) { // 150px
                        this.state = 'moving';
                        this.moveAlongPath(GS.player);
                    } else {
                        this.state = 'idle';
                    }
                }
            }
        }
    }
};