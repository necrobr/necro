// src/entities/GhalGuroth.js

window.BossGhalGuroth = class BossGhalGuroth {
    constructor(x, y) {
        this.id = 'boss_ghalguroth';
        this.role = 'enemy';
        this.type = 'boss';
        this.name = "Ghal’Guroth, o Quisto";
        this.x = x; this.y = y;
        this.hp = 120000; this.maxHp = 120000;
        this.state = 'gestation'; // gestation, manifest, frenzy
        this.abilityTimer = 0;
        this.spriteId = 'img_swamp_horror'; // Massa visceral e destroços
        this.isInvulnerable = true; 
    }

    update() {
        if (this.hp <= 0) return this.handleDeath();
        this.abilityTimer++;
        const GS = window.GameState;

        // FASE 1: GESTAÇÃO (Invocação de Tentáculos)
        if (this.state === 'gestation') {
            if (this.abilityTimer % 400 === 0) {
                this.summonIntestines();
            }
            // Se o Extrator atingir 500 bile ou HP cair de 90%, manifesta
            if (GS.resources.bile >= 500 || this.hp < this.maxHp * 0.9) {
                this.state = 'manifest';
                this.isInvulnerable = false;
                window.Notify.show("GHAL’GUROTH EMERGE DO LODO!", "error");
            }
        }

        // FASE 2: EVISCERAÇÃO (Vapores Ácidos)
        if (this.state === 'manifest' && this.abilityTimer % 350 === 0) {
            this.castAcidVapor();
        }

        // FASE 3: DIGESTÃO (Sucção Final)
        if (this.hp < this.maxHp * 0.30) {
            this.state = 'frenzy';
            if (this.abilityTimer % 10 === 0) this.executeSuction();
        }
    }

    summonIntestines() {
        const GS = window.GameState;
        // Spawna tentáculos perto do Extrator de Bile
        const spawnX = this.x + (Math.random() * 400 - 200);
        const spawnY = this.y + (Math.random() * 400 - 200);
        
        // Criado como inimigo comum mas estático
        const tentacle = new window.Enemy('scavenger', spawnX, spawnY);
        tentacle.name = "Tentáculo Intestinal";
        tentacle.hp = 1500;
        tentacle.isStationary = true;
        GS.enemies.push(tentacle);
    }

    castAcidVapor() {
        window.GameEngine.triggerImpact(15);
        // Dano em área que derrete ossos (Skeletons sofrem 2x dano)
        const GS = window.GameState;
        const allTargets = [...GS.entities, GS.player];
        
        allTargets.forEach(t => {
            if (!t || t.hp <= 0) return;
            const dist = Math.hypot(t.x - this.x, t.y - this.y);
            if (dist < 500) {
                let dmg = 80;
                if (t.role === 'skeleton') dmg *= 2.5; // Fraqueza ácida
                if (t.role === 'flesh_golem') dmg = 0; // Golem é curado/imune
                window.GameEngine.applyDamage(t, dmg, this);
            }
        });
    }

    executeSuction() {
        const GS = window.GameState;
        const pullRadius = 600;
        // Puxa tudo para o centro do Boss
        const targets = [...GS.entities, GS.player];
        targets.forEach(t => {
            const dist = Math.hypot(t.x - this.x, t.y - this.y);
            if (dist < pullRadius && dist > 50) {
                const angle = Math.atan2(this.y - t.y, this.x - t.x);
                t.x += Math.cos(angle) * 4;
                t.y += Math.sin(angle) * 4;
            }
        });
    }

    handleDeath() {
        window.Notify.show("O PÂNTANO SE CALA. A BILE PURA FOI REIVINDICADA.", "success");
        window.GameState.addResource('pure_bile', 100); // Recurso para Ato III
        window.GameState.unlockLaw('adaptation');
        this.role = 'removed';
    }
};