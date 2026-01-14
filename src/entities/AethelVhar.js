// src/entities/AethelVhar.js

window.BossAethelVhar = class BossAethelVhar {
    constructor(x, y) {
        this.id = 'boss_final';
        this.role = 'enemy';
        this.type = 'boss';
        this.name = "Aethel-Vhar, o Arquiteto";
        this.x = x; this.y = y;
        this.hp = 500000; this.maxHp = 500000;
        this.phase = 1;
        this.abilityTimer = 0;
        this.spriteId = 'img_void_catedral'; // Cathedral of bone/nerves
        this.visualOffset = { x: 128, y: 128 };
    }

    update() {
        if (this.hp <= 0) return this.handleDeath();
        this.abilityTimer++;
        const GS = window.GameState;

        // MECÂNICA PASSIVA: PRESSÃO ATMOSFÉRICA
        // Reduz a velocidade de todos os servos no bioma
        GS.entities.forEach(e => e.speedMultiplier = 0.6);

        // HABILIDADE 1: ESPASMO DE MASSA (Transforma chão em inimigo)
        if (this.abilityTimer % 500 === 0) {
            this.triggerMassSpasm();
        }

        // HABILIDADE 2: DRENO DE REALIDADE (Crítico)
        // Se o Lorde ficar perto, sua SEDE cai. Se chegar a 0, o Lorde se dissolve.
        const distToPlayer = Math.hypot(this.x - GS.player.x, this.y - GS.player.y);
        if (distToPlayer < 400) {
            GS.soulThirst = Math.max(0, GS.soulThirst - 0.1);
            if (GS.soulThirst <= 0) {
                window.GameEngine.applyDamage(GS.player, 9999, this);
                window.Notify.show("VOCÊ PERDEU SUA COESÃO... O VAZIO TE ABSORVEU.", "error");
            }
        }

        // FASE FINAL: COLAPSO DO MAPA (Abaixo de 20% HP)
        if (this.hp < this.maxHp * 0.2) {
            this.phase = 3;
            if (this.abilityTimer % 120 === 0) this.collapseRandomTile();
        }
    }

    triggerMassSpasm() {
        window.Notify.show("O SOLO TENTA TE DEVORAR!", "warn");
        window.GameEngine.triggerImpact(20);
        // Spawna 5 "Espasmos" (Scavengers rápidos) ao redor do jogador
        for (let i = 0; i < 5; i++) {
            const angle = Math.random() * Math.PI * 2;
            const sx = window.GameState.player.x + Math.cos(angle) * 200;
            const sy = window.GameState.player.y + Math.sin(angle) * 200;
            const spasm = new window.Enemy('body_horror_fast', sx, sy);
            window.GameState.enemies.push(spasm);
        }
    }

    collapseRandomTile() {
        const GS = window.GameState;
        // Escolhe um tile aleatório perto da luta e o transforma em buraco negro
        const tx = Math.floor(this.x / 64) + Math.floor(Math.random() * 10 - 5);
        const ty = Math.floor(this.y / 64) + Math.floor(Math.random() * 10 - 5);
        
        if (GS.map[ty] && GS.map[ty][tx]) {
            GS.map[ty][tx].terrain = 'void_hole'; // Tile de morte instantânea
            window.RenderSystem.updateTileVisual(tx, ty); // Atualiza o sprite para o "Nada"
        }
    }

    handleDeath() {
        window.Notify.show("AETHEL-VHAR FOI SUBJUGADO. VOCÊ É O NOVO ARQUITETO.", "success");
        window.GameState.isVictory = true;
        // Destrava o final do jogo
        window.CampaignSystem.completeQuest('final_ascension');
        this.role = 'removed';
    }
};