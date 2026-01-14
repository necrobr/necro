
// src/entities/Enemy.js
// Version: 25.0 (Sprite Fix & Safe Frame Count)
// Descrição: Lógica dos Inimigos.
// CORREÇÃO CRÍTICA: Agora lê 'frameCount' do Database. Se não existir, assume 1 (evita sprite achatado).

window.Enemy = class Enemy {
    constructor(type, x, y) {
        // --- IDENTIDADE ---
        this.id = 'enemy_' + Math.random().toString(36).substr(2, 9);
        this.role = 'enemy';
        this.type = type || 'scavenger';
        this.x = x;
        this.y = y;

        // --- ATRIBUTOS (Do Database) ---
        // Se falhar em carregar, usa valores padrão seguros
        // --- MUDANÇA AQUI: Busca em DB.enemies em vez de DB.servants ---
        const dbInfo = (window.DB && window.DB.enemies[this.type]) ? window.DB.enemies[this.type] : {};
        
        this.hp = dbInfo.hp || 100;
        this.maxHp = this.hp;
        this.damage = dbInfo.damage || 10;
        this.speed = dbInfo.speed || 3.0;
        this.frameCount = dbInfo.frameCount || 1; // Agora lê os 6 frames corretamente
        this.spriteId = dbInfo.spriteId || 'img_scavenger';
        this.special = dbInfo.special || null; // Guarda mecânicas especiais (split, drain, etc)
        // Dados Visuais
        this.spriteId = dbInfo.spriteId || 'img_scavenger';
        this.visualOffset = dbInfo.visualOffset || { x: 0, y: 0 };

        // --- IMPORTANTE: LÊ OS FRAMES DO DB ---
        // Se for undefined, usa 1 (imagem estática) para não achatar o sprite.
        this.frameCount = (dbInfo.frameCount !== undefined) ? dbInfo.frameCount : 1;

        this.facingRight = true;

        // --- ESTADOS E IA ---
        this.state = 'idle';
        this.target = null;
        this.attackCooldown = 0;

        // Navegação
        this.path = [];
        this.aiTimer = Math.floor(Math.random() * 30); // Desync para performance
        this.repathTimer = 0;

        // --- ÁUDIO ---
        this.sfx = {
            attack: 'bite',
            death: 'squish',
            idle: 'growl'
        };

        // Personalização sonora simples
        if (this.type === 'void_tank') {
            this.sfx.attack = 'boom';
            this.sfx.idle = 'breathing';
        }

        // --- ANIMAÇÃO ---
        this.setupSpriteAnimator();
    }

    // =========================================================================
    // 1. CONFIGURAÇÃO DE ANIMAÇÃO (CORRIGIDA)
    // =========================================================================
    // Em src/entities/Enemy.js

    setupSpriteAnimator() {
        if (typeof window.SpriteAnimator === 'undefined') return;

        const base = this.spriteId;

        // Função para buscar o sprite específico (ex: img_scavenger_death)
        const getAsset = (suffix, fallback) => {
            const key = base + suffix;
            if (window.Boot && window.Boot.manifest && window.Boot.manifest[key]) return key;
            return fallback;
        };

        // Busca os assets (se não achar, usa o base)
        const idleAsset = getAsset('_idle', base);
        const walkAsset = getAsset('_walk', base);
        const attackAsset = getAsset('_attack', base);

        // Tenta pegar '_death'. Se não existir, usa 'img_death' genérico
        const deathAsset = getAsset('_death', 'img_death');

        // Se estiver usando o 'img_death' genérico (caveira), geralmente são 6 frames.
        // Se for o sprite específico do inimigo, você disse que são 3 frames.
        const isGenericDeath = (deathAsset === 'img_death');
        const deathFrames = isGenericDeath ? 6 : 3; // <--- LÓGICA AUTOMÁTICA

        this.animator = new window.SpriteAnimator({
            default: 'idle',
            animations: {
                idle: { assetId: idleAsset, frames: this.frameCount, speed: 12, loopDelay: 40 },
                move: { assetId: walkAsset, frames: this.frameCount, speed: 10 },
                attack: { assetId: attackAsset, frames: this.frameCount, speed: 8, loop: false },

                // Define 3 frames para morte específica, ou 6 para a genérica
                death: { assetId: deathAsset, frames: deathFrames, speed: 10, loop: false }
            }
        });
    }

    // =========================================================================
    // 2. LOOP PRINCIPAL (UPDATE)
    // =========================================================================
    update() {
        // Morte tem prioridade total
        if (this.hp <= 0) {
            this.handleDeath();
            return;
        }

        if (window.GameState.questData.nyxaraDefeated && this.isSummon) {
            this.hp = -1; // Morre instantaneamente se o Boss caiu
        }

        const GS = window.GameState;
        if (!GS || GS.isPaused) return;

        if (this.attackCooldown > 0) this.attackCooldown--;

        // IA (Roda menos frequente para performance)
        this.aiTimer++;
        if (this.aiTimer > 15) {
            this.aiTimer = 0;
            this.think(GS);

            // Som ambiente raro
            if (this.state === 'idle' && Math.random() < 0.05) {
                if (window.AudioSystem) window.AudioSystem.play(this.sfx.idle);
            }
        }

        // Executa Movimento
        if (this.state === 'moving' && this.target) {
            this.executeMove();
        }

        // Atualiza Animação
        this.updateAnimationState();
        if (this.animator) this.animator.update();
    }

    // =========================================================================
    // 3. MORTE E CADÁVERES
    // =========================================================================
    handleDeath() {
        if (this.state !== 'dead') {
            this.state = 'dead';
            if (this.animator) this.animator.play('death');
            if (window.AudioSystem) window.AudioSystem.play(this.sfx.death);
            this.turnToCorpse();
            // --- CÓDIGO NOVO: DROP DE LOOT ---
            if (window.GameEngine && window.GameEngine.generateLoot) {
                window.GameEngine.generateLoot(this);
            }
            // ---------------------------------


        }

        if (this.animator) this.animator.update();
        if (this.target && this.target.id) {
            window.JobSystem?.releaseJob(this.target.id);
        }
        // Quando a animação acabar, vira "corpse" no mapa
        if (this.animator && this.animator.finished) {
            this.turnToCorpse();
            if (window.GameState && window.GameState.addWill) {
                let xpGain = 20; // Scavenger
                if (this.type === 'void_tank') xpGain = 150;
                if (this.type === 'void_caster') xpGain = 60;

                window.GameState.addWill(xpGain);
            }
            this.role = 'removed'; // Marca para o GameEngine limpar da memória
        }
    }


    turnToCorpse() {
        const GS = window.GameState;
        const TILE = 64;
        const tx = Math.floor(this.x / TILE);
        const ty = Math.floor(this.y / TILE);

        // Verifica limites do mapa
        if (ty >= 0 && ty < window.CONFIG.MAP_SIZE && tx >= 0 && tx < window.CONFIG.MAP_SIZE) {
            const cell = GS.map[ty][tx];

            // Não cria corpo na água ou dentro de paredes/estruturas
            if (!cell || cell.terrain === 'ocean' || cell.struct) return;

            // 1. LIMPEZA VISUAL ANTIGA
            // Remove sprite antigo se houver (mato, pedra)
            if (window.RenderSystem && window.RenderSystem.removePropSprite) {
                window.RenderSystem.removePropSprite(cell);
            }

            // 2. LÓGICA DO MAPA
            cell.propType = 'corpse';

            // 3. LÓGICA VISUAL (O Último Frame)
            const deathAnim = this.animator.animations['death'];
            if (deathAnim) {
                cell.corpseData = {
                    spriteId: deathAnim.assetId,
                    totalFrames: deathAnim.frames || 1 // Garante 1 se undefined
                };
            }

            // Atualiza o visual no RenderSystem imediatamente
            if (window.RenderSystem && window.RenderSystem.createStaticProp) {
                const iso = window.RenderSystem.gridToIso(tx, ty);
                window.RenderSystem.createStaticProp(cell, tx, ty, iso);
            }

            // 4. LÓGICA DE IA (CORREÇÃO AQUI) -> Avisa os Servos
            if (window.JobSystem) {
                const id = `${tx},${ty}`; // ID único baseado na posição do grid
                const pixelX = tx * 64 + 32; // Centro do tile em pixels
                const pixelY = ty * 64 + 32;

                // Registra o alvo para o Arrastador/Esfolador
                window.JobSystem.registerTarget('corpse', pixelX, pixelY, id);
            }
        }
    }

    // =========================================================================
    // 4. INTELIGÊNCIA ARTIFICIAL (THINK)
    // =========================================================================
    think(GS) {
        // Validação do Alvo
        if (this.target) {
            const targetDead = this.target.hp <= 0;
            const targetRemoved = !GS.entities.includes(this.target) && this.target !== GS.player && this.target.role !== 'structure';

            // Se afastar demais, desiste
            const distSq = (this.target.x - this.x) ** 2 + (this.target.y - this.y) ** 2;
            const giveUpDist = 700 * 700;

            if (targetDead || targetRemoved || distSq > giveUpDist) {
                this.target = null;
                this.state = 'idle';
            }
        }

        // Se não tem alvo, procura
        if (!this.target) {
            this.findTarget(GS);
        }

        // Decisão: Atacar ou Perseguir
        if (this.target) {
            const distSq = (this.target.x - this.x) ** 2 + (this.target.y - this.y) ** 2;
            const rangeSq = this.attackRange * this.attackRange;

            if (distSq <= rangeSq) {
                this.state = 'combat';
                this.facingRight = (this.target.x > this.x);
                if (this.attackCooldown <= 0) {
                    this.performAttack();
                }
            } else {
                this.state = 'moving';
                this.planPath(this.target, distSq);
            }
        } else {
            this.state = 'idle';
        }
    }

    findTarget(GS) {
        // 1. Prioridade: Quem estiver muito perto (Auto-Defesa)
        let nearest = null;
        let minD = 200 * 200; // Visão curta

        // Verifica Player
        if (GS.player && GS.player.hp > 0) {
            const dp = (GS.player.x - this.x) ** 2 + (GS.player.y - this.y) ** 2;
            if (dp < minD) {
                minD = dp;
                nearest = GS.player;
            }
        }

        // Verifica Unidades (Soldados/Trabalhadores)
        for (let ent of GS.entities) {
            if (ent.hp > 0) {
                const d = (ent.x - this.x) ** 2 + (ent.y - this.y) ** 2;
                if (d < minD) {
                    minD = d;
                    nearest = ent;
                }
            }
        }

        if (nearest) {
            this.target = nearest;
            return;
        }

        // 2. Objetivo Global: Nexus
        if (GS.nexusPos) {
            this.target = {
                x: GS.nexusPos.x,
                y: GS.nexusPos.y + 64,
                hp: 99999,
                role: 'structure',
                id: 'nexus_base'
            };
        }
    }

    // =========================================================================
    // 5. MOVIMENTO (PATHFINDING)
    // =========================================================================
    planPath(target, distSq) {
        // Se perto (linha reta), não usa pathfinder pesado
        if (distSq < 25000) {
            this.path = [];
            return;
        }

        this.repathTimer++;
        if (this.repathTimer > 25 && window.Pathfinder) {
            this.repathTimer = 0;
            const newPath = window.Pathfinder.findPath(
                { x: this.x, y: this.y },
                { x: target.x, y: target.y }
            );
            if (newPath && newPath !== 'WAIT') this.path = newPath;
        }
    }


    //> executeMove
    executeMove() {
        if (!this.target) return;

        let destX = this.target.x;
        let destY = this.target.y;

        if (this.path && this.path.length > 0) {
            const node = this.path[0];
            destX = node.x; destY = node.y;
            if (((destX - this.x) ** 2 + (destY - this.y) ** 2) < 400) this.path.shift();
        }

        const angle = Math.atan2(destY - this.y, destX - this.x);

        // Variável de "Erro Coletivo" para cercar o alvo
        // Inimigos não tentam ir exatamente no centro do player, mas ao redor
        const offsetAngle = Math.sin(Date.now() * 0.001 + (this.id.length)) * 0.5;

        const vx = Math.cos(angle + offsetAngle) * this.speed;
        const vy = Math.sin(angle + offsetAngle) * this.speed;

        this.x += vx;
        this.y += vy;

        if (vx > 0.1) this.facingRight = true;
        else if (vx < -0.1) this.facingRight = false;
    }

    // =========================================================================
    // 6. COMBATE
    // =========================================================================
    performAttack() {
        if (!this.target) return;
        this.attackCooldown = this.attackSpeed;

        if (window.AudioSystem) window.AudioSystem.play(this.sfx.attack);

        if (this.target.hp) {
            if (window.GameEngine && window.GameEngine.applyDamage) {
                window.GameEngine.applyDamage(this.target, this.damage, this);
            } else {
                this.target.hp -= this.damage;
            }
        }
    }


    updateEnemyEffects(enemy) {
        if (enemy.isBleeding && enemy.hp > 0) {
            enemy.bleedTimer--;

            // Causa dano a cada 30 frames (meio segundo)
            if (enemy.bleedTimer % 30 === 0) {
                enemy.hp -= enemy.bleedTickDamage;

                // Partícula de sangue saindo do inimigo
                window.GameEngine.spawnVisualParticle(enemy.x, enemy.y, 'blood_drip');
            }

            // Fim do efeito
            if (enemy.bleedTimer <= 0) {
                enemy.isBleeding = false;
                if (enemy.visual) enemy.visual.tint = 0xffffff; // Volta à cor normal
            }
        }
    }
    // =========================================================================
    // 7. CONTROLE VISUAL
    // =========================================================================
    updateAnimationState() {
        if (!this.animator) return;

        if (this.state === 'dead') {
            if (this.animator.currentAnim !== 'death') this.animator.play('death');
            return;
        }

        if (this.state === 'combat') this.animator.play('attack');
        else if (this.state === 'moving') this.animator.play('move');
        else this.animator.play('idle');
    }
};

