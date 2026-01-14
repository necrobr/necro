// src/entities/Companion.js
// Version: 3.0 (Strict Bodyguard)

window.Companion = class Companion extends window.Military {
    constructor(role, x, y) {
        super(role, x, y); 
        this.role = 'companion';
        this.followDist = 190; // Fica bem perto
        this.leashDist = 450; // Se passar disso, corre pro dono
    }

    think(GS) {
        const player = GS.player;
        if (!player || player.hp <= 0) {
            super.think(GS); // Se o dono morrer, age como soldado normal
            return;
        }

        const distToPlayer = Math.hypot(player.x - this.x, player.y - this.y);

        // 1. REGRA DE OURO: A TRELA
        // Se o dono está longe, ignora combate e corre
        if (distToPlayer > this.leashDist) {
            this.target = null; // Esquece inimigos
            this.state = 'moving';
            // Usa pathfinder para voltar rápido
            this.moveAlongPath(player);
            return;
        }

        // 2. Combate Defensivo
        // Só ataca se o inimigo estiver perto DO JOGADOR, não dele
        if (this.target && this.target.hp > 0) {
            const distTargetToPlayer = Math.hypot(player.x - this.target.x, player.y - this.target.y);
            
            // Se o alvo fugiu do jogador, deixa ele ir
            if (distTargetToPlayer > 500) {
                this.target = null;
            } else {
                // Combate normal
                const distSq = this.getDistSq(this.target);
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

        // 3. Aquisição de Alvo (Prioriza quem bate no Lorde)
        // Procura inimigo mais próximo do PLAYER
        let bestTarget = null;
        let minD = 400 * 400; // Raio de proteção

        for (let en of GS.enemies) {
            const d = (en.x - player.x)**2 + (en.y - player.y)**2;
            if (d < minD) {
                minD = d;
                bestTarget = en;
            }
        }

        if (bestTarget) {
            this.target = bestTarget;
        } else {
            // 4. Formação
            if (distToPlayer > this.followDist) {
                this.state = 'moving';
                this.moveAlongPath(player);
            } else {
                this.state = 'idle';
            }
        }
    }
};