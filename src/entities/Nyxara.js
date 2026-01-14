// src/entities/Nyxara.js
// Version: 2.0 (Full Boss Logic & Animation Integration)

window.BossNyxara = class BossNyxara {
    constructor(x, y) {
        // --- IDENTIDADE ---
        this.id = 'boss_nyxara';
        this.role = 'enemy'; // Para ser atacável
        this.type = 'boss';  // Para lógica de UI e loot
        this.name = "Nyxara, a Tecelã";
        this.x = x; 
        this.y = y;

        // --- STATUS ---
        this.hp = 60000; 
        this.maxHp = 60000;
        this.damage = 45;
        this.speed = 1.5;
        this.defense = 20;

        // --- ESTADOS DE COMBATE ---
        this.phase = 1;
        this.isInvulnerable = true;
        this.state = 'idle'; // idle, move, cast, attack, dead
        
        // Timers
        this.abilityTimer = 0;
        this.actionCooldown = 0; // Tempo travado após usar skill

        // --- VISUAL ---
        this.spriteId = 'img_nyxara_idle'; // Asset base
        this.visualOffset = { x: 0, y: -40 }; // Ajuste para o pé ficar no chão
        this.facingRight = false;

        // Inicializa o sistema de animação
        this.setupSpriteAnimator();
    }

    // 1. Configuração das Animações (Requer Assets no Boot.js)
    setupSpriteAnimator() {
        if (typeof window.SpriteAnimator === 'undefined') return;

        this.animator = new window.SpriteAnimator({
            default: 'idle',
            animations: {
                // Fase 1: Casulo Fechado
                cocoon: { assetId: 'img_nyxara_cocoon', frames: 1, speed: 0 }, 
                
                // Fase 2: Aberta
                idle:   { assetId: 'img_nyxara_idle',   frames: 3, speed: 12 },
                move:   { assetId: 'img_nyxara_move',   frames: 3, speed: 8 },
                cast:   { assetId: 'img_nyxara_cast',   frames: 3, speed: 6, loop: false }, // Conjuração
                attack: { assetId: 'img_nyxara_attack', frames: 3, speed: 5, loop: false }, // Ataque físico
                death:  { assetId: 'img_nyxara_death',  frames: 3, speed: 6, loop: false }
            }
        });
        
        // Começa no modo Casulo
        this.animator.play('cocoon');
    }

    update() {
        const GS = window.GameState;
        
        // 1. Checagem de Morte
        if (this.hp <= 0) {
            this.handleDeath();
            this.updateAnimator(); // Garante que a animação de morte rode
            return;
        }

        if (GS.isPaused) return;

        this.abilityTimer++;
        if (this.actionCooldown > 0) this.actionCooldown--;

        // --- FASE 1: CASULO (Passiva) ---
        if (this.phase === 1) {
            this.state = 'idle';
            this.isInvulnerable = true;
            
            // Se os 3 sinos tocaram, acorda
            if (GS.questData.bellsRung >= 3) {
                this.transitionToPhase2();
            } else {
                // Mecânica passiva: Invoca minions periodicamente
                if (this.abilityTimer % 400 === 0) this.summonMinions();
                this.updateAnimator();
                return;
            }
        }

        // --- FASE 2: MANIFESTAÇÃO (Ativa) ---
        this.isInvulnerable = false;

        // Se está em cooldown de animação (ex: castando), não move
        if (this.actionCooldown > 0) {
            this.updateAnimator();
            return;
        }

        const distToPlayer = Math.hypot(this.x - GS.player.x, this.y - GS.player.y);

        // IA DE COMBATE
        if (this.abilityTimer % 600 === 0) {
            this.castSoulThread();
        } 
        else if (this.abilityTimer % 350 === 0) {
            this.castRootPull();
        }
        else if (distToPlayer < 120) {
            // Se o player está muito perto, ataque físico
            this.performMeleeAttack(GS.player);
        }
        else if (distToPlayer < 600) {
            // Se está no raio de visão, persegue
            this.moveTowards(GS.player);
        } else {
            this.state = 'idle';
        }

        this.updateAnimator();
    }

    // --- MÉTODOS DE MOVIMENTO E ANIMAÇÃO ---

    moveTowards(target) {
        this.state = 'move';
        const angle = Math.atan2(target.y - this.y, target.x - this.x);
        
        this.x += Math.cos(angle) * this.speed;
        this.y += Math.sin(angle) * this.speed;

        // Vira o sprite
        this.facingRight = (target.x > this.x);
    }

    updateAnimator() {
        if (!this.animator) return;

        // Sincroniza estado lógico com animação visual
        if (this.phase === 1) {
            this.animator.play('cocoon');
        } else if (this.state === 'dead') {
            this.animator.play('death');
        } else if (this.state === 'cast') {
            this.animator.play('cast');
        } else if (this.state === 'attack') {
            this.animator.play('attack');
        } else if (this.state === 'move') {
            this.animator.play('move');
        } else {
            this.animator.play('idle');
        }

        this.animator.update();
    }

    // --- HABILIDADES ---

    performMeleeAttack(target) {
        this.state = 'attack';
        this.actionCooldown = 40; // Trava por 40 frames
        window.GameEngine.applyDamage(target, this.damage, this);
        if (window.AudioSystem) window.AudioSystem.play('monster_growl');
    }

    castRootPull() {
        const GS = window.GameState;
        if (!GS.player) return;

        this.state = 'cast';
        this.actionCooldown = 60; // Animação longa

        window.Notify.show("AS RAÍZES SE AGITAM!", "error");
        window.GameEngine.triggerImpact(15);

        // Puxa o Lorde (Knockback negativo)
        const angle = Math.atan2(this.y - GS.player.y, this.x - GS.player.x);
        GS.player.kbX = Math.cos(angle) * 25;
        GS.player.kbY = Math.sin(angle) * 25;

        window.GameEngine.applyDamage(GS.player, 20, this);
        if (window.AudioSystem) window.AudioSystem.play('grab');
    }

    castSoulThread() {
        const GS = window.GameState;
        this.state = 'cast';
        this.actionCooldown = 60;

        const candidates = GS.entities.filter(e => e.role !== 'hero' && e.role !== 'structure' && e.hp > 0);
        if (candidates.length === 0) return;

        const victim = candidates[Math.floor(Math.random() * candidates.length)];
        
        // Efeito Visual de Fio (ProjectileSystem)
        if (window.ProjectileSystem?.spawnControlThread) {
            window.ProjectileSystem.spawnControlThread(this, victim);
        }

        // Lógica de Controle Mental
        victim.originalRole = victim.role;
        victim.role = 'enemy'; // Vira inimigo temporariamente
        if (victim.visual) victim.visual.tint = 0xff00ff;

        window.Notify.show(`${victim.name} CORROMPIDO!`, "warn");

        setTimeout(() => {
            if (victim.hp > 0) {
                victim.role = victim.originalRole;
                if (victim.visual) victim.visual.tint = 0xffffff;
            }
        }, 8000);
    }

    summonMinions() {
        const GS = window.GameState;
        // Efeito visual apenas
        this.state = 'cast';
        this.actionCooldown = 30;

        const angle = Math.random() * Math.PI * 2;
        // Spawna um inimigo básico
        if(window.Enemy) {
            const en = new window.Enemy('scavenger', this.x + Math.cos(angle) * 150, this.y + Math.sin(angle) * 150);
            en.isSummon = true;
            GS.enemies.push(en);
            window.GameEngine.spawnVisualParticle(en.x, en.y, 'void_mist');
        }
    }

    transitionToPhase2() {
        this.phase = 2;
        this.isInvulnerable = false;
        
        // Regenera um pouco de vida para a luta real
        this.hp = this.maxHp; 
        
        window.Notify.show("NYXARA DESPERTOU!", "error");
        window.GameEngine.triggerImpact(30);
        if (window.AudioSystem) window.AudioSystem.play('nyxara_roar');
    }

    // --- MORTE E FINALIZAÇÃO ---

    handleDeath() {
        if (this.state === 'dead') {
            // Se já está morta, só atualiza a animação até acabar
            if (this.animator && this.animator.finished && this.role !== 'removed') {
                this.finalizeDeath();
            }
            return;
        }

        // 1. Inicia o processo de morte
        this.state = 'dead';
        this.role = 'removed_pending'; // Impede ser atacada, mas ainda desenha
        
        window.GameEngine.triggerImpact(60); 
        window.AudioSystem.play('victory');
    }

    finalizeDeath() {
        const GS = window.GameState;
        this.role = 'removed'; // Remove do loop de renderização/física

        // 1. Loot
        if (window.EquipmentSystem) {
            window.EquipmentSystem.addItem('nyxara_eye');
            window.Notify.show("RELIQUIA: OLHO DE NYXARA", "success");
        }

        // 2. Limpa Invocados
        GS.enemies.forEach(en => { if (en.isSummon) en.hp = -1; });

        // 3. Atualiza Quest
        GS.questData.nyxaraDefeated = true;
        GS.activeBoss = null;

        // 4. Cinemática
        if (window.NarrativeSystem) {
            window.NarrativeSystem.trigger('NYXARA_DEATH_DIALOGUE');
        }

        // 5. Desbloqueio
        if (!GS.unlocked.includes('void_gate')) {
            GS.unlocked.push('void_gate');
            if (window.EventBus) window.EventBus.emit('database_updated');
        }
    }
};