// src/entities/Player.js
// Version: 17.0 (Precision Isometric Interaction & Harvest Fix)
// Descrição: Corrigido o cálculo de colisão e colheita para o grid 2:1 rotacionado.

window.Player = class Player {
    constructor(x, y) {
        this.id = 'hero';
        this.role = 'hero';
        this.x = x || 0;
        this.y = y || 0;

        // Status Base
        this.hp = 1500; this.maxHp = 1500;
        this.speed = 10.0; this.runSpeed = 13.5;
        this.damage = 100; this.defense = 15;
        this.attackRange = 95;
        this.lifesteal = 0.0; this.decayRate = 0.45;

        // Controle
        this.state = 'idle';
        this.facingRight = true;
        this.currentDirection = 'down';
        this.isRunning = false;

        // Timers
        this.attackCooldown = 0;
        this.magicCooldown = 0;
        this.workTimer = 0;
        this.stepTimer = 0;
        this.kbX = 0; this.kbY = 0;

        this.pendingHarvest = null;
        this.setupSpriteAnimator();
    }

    setupSpriteAnimator() {
        if (typeof window.SpriteAnimator === 'undefined') return;
        this.animator = new window.SpriteAnimator({
            default: 'idle',
            animations: {
                idle: { assetId: 'img_hero_dark_idle', frames: 7, speed: 13, loopDelay: 90 },
                move_down: { assetId: 'img_hero_move_down', frames: 3, speed: 6 },
                move_up: { assetId: 'img_hero_move_up', frames: 6, speed: 6 },
                move_side: { assetId: 'img_hero_move_side', frames: 3, speed: 8 },
                move_diag_down: { assetId: 'img_hero_move_diag_down', frames: 7, speed: 8 },
                move_diag_up: { assetId: 'img_hero_move_diag_up', frames: 7, speed: 8 },
                combat: { assetId: 'img_hero_attack', frames: 3, speed: 2, loop: false },
                cast: { assetId: 'img_hero_cast', frames: 3, speed: 3, loop: false },
                harvest_tree: { assetId: 'img_hero_harvest_tree', frames: 4, speed: 4 },
                harvest_iron: { assetId: 'img_hero_harvest_iron', frames: 3, speed: 4 },
                work: { assetId: 'img_hero_work', frames: 3, speed: 6 }
            }
        });
    }

    update() {
        const GS = window.GameState;
        if (!GS || GS.isPaused) return;



        if (this.pendingRitual) {
            const pr = this.pendingRitual;
            const dist = Math.hypot(this.x - pr.x, this.y - pr.y);

            // Agora o log deve mostrar algo como "Distância Real: 250px" diminuindo para "40px"
            console.log(`[RITUAL DEBUG] Distância Real: ${Math.floor(dist)}px | Alvo: ${pr.id}`);

            if (dist < 180) { // Raio de ativação
                console.log("%c[RITUAL] GATILHO ATIVADO!", "color: #00ff00; font-weight: bold;");

                // Passamos o rawEntity se existir para o ringBell
                window.GameEngine.ringBell(pr.rawEntity || pr);

                if (pr.rawEntity) pr.rawEntity.isActivated = true;
                this.pendingRitual = null;
                this.destination = null;
                this.state = 'idle';
            }
        }
        // Regen e Timers
        if (this.hp > 1) this.hp -= this.decayRate;
        if (GS.nexusPos && Math.hypot(this.x - GS.nexusPos.x, this.y - GS.nexusPos.y) < 350) this.hp = Math.min(this.hp + 3, this.maxHp);
        if (this.attackCooldown > 0) this.attackCooldown--;
        if (this.magicCooldown > 0) this.magicCooldown--;

        // Trava de Animação
        if ((this.state === 'combat' || this.state === 'cast') && this.animator) {
            if (this.animator.finished) this.state = 'idle';
            else { this.updateAnimator(); return; }
        }

        // Lógica de Trabalho
        if (this.state === 'work') {
            if (this.checkMovementInput()) {
                this.state = 'idle'; this.pendingHarvest = null;
            } else {
                this.handleWorkState(GS);
                this.updateAnimator();
                return;
            }
        }

        this.handleMovement(GS);

        // Física
        if (Math.abs(this.kbX) > 0.1 || Math.abs(this.kbY) > 0.1) {
            this.x += this.kbX; this.y += this.kbY;
            this.kbX *= 0.85; this.kbY *= 0.85;
        }

        if (this.state === 'idle' && this.attackCooldown <= 0) this.checkForAutoAttack(GS);
        if (window.PhysicsTool) window.PhysicsTool.resolve(this);
        this.updateAnimator();
    }

    handleMovement(GS) {
        const keys = window.InputSystem.keys;
        if (!keys) return;

        // Combate e Magia
        if (keys[' '] || keys['Space']) { this.executeSweepAttack(GS); return; }
        if ((keys.e || keys.E) && GS.activeMantle === 'tyrant') { this.executeTyrantBurst(); return; }

        // 1. INPUT DA TELA
        let sx = 0; let sy = 0;
        if (keys.w || keys.ArrowUp) sy -= 1;
        if (keys.s || keys.ArrowDown) sy += 1;
        if (keys.a || keys.ArrowLeft) sx -= 1;
        if (keys.d || keys.ArrowRight) sx += 1;

        if (sx === 0 && sy === 0) {
            this.state = 'idle';
            return;
        }

        // 2. VISUAL (Sprites)
        this.updateDirectionName(sx, sy);
        this.facingRight = sx >= 0;

        // 3. TRADUÇÃO ISOMÉTRICA (A mágica do 2:1)
        let vx = sx + sy;
        let vy = sy - sx;

        // 4. COMPENSAÇÃO DE ROTAÇÃO (Essencial para a colheita)
        const rot = GS.cameraRotation || 0;
        for (let i = 0; i < rot; i++) {
            let tx = vx; vx = vy; vy = -tx;
        }

        // 5. VELOCIDADE
        const mag = Math.hypot(vx, vy);
        this.isRunning = !!keys.Shift;
        const currentSpeed = this.isRunning ? this.runSpeed : this.speed;
        const dx = (vx / mag) * currentSpeed;
        const dy = (vy / mag) * currentSpeed;

        // 6. COLISÃO E PROVA DE INTERAÇÃO (FIX AQUI)
        // O "probe" deve olhar um pouco mais longe (70px) para garantir que atinge o tile da árvore
        if (this.canMoveTo(this.x + dx, this.y + dy, GS)) {
            this.x += dx;
            this.y += dy;
            this.state = 'moving';
            this.processFootsteps();
        } else {
            // Se travou, projetamos um ponto de interação à frente
            const probeDist = 70; // Aumentado de 45 para 70
            const probeX = this.x + (vx / mag) * probeDist;
            const probeY = this.y + (vy / mag) * probeDist;

            if (this.checkInteractionAt(probeX, probeY, GS)) {
                this.state = 'work';
            } else {
                // Deslizamento se não for recurso
                if (this.canMoveTo(this.x + dx, this.y, GS)) this.x += dx;
                else if (this.canMoveTo(this.x, this.y + dy, GS)) this.y += dy;
            }
        }
    }

    // =========================================================================
    // LÓGICA DE COLETA (O FIX DO RECURSO)
    // =========================================================================
    checkInteractionAt(px, py, GS) {
        const tx = Math.floor(px / 64);
        const ty = Math.floor(py / 64);

        if (tx < 0 || ty < 0 || tx >= window.CONFIG.MAP_SIZE || ty >= window.CONFIG.MAP_SIZE) return false;

        const cell = GS.map[ty][tx];

        // Verifica se é um recurso colhível
        if (cell && cell.propType && !['cuttree', 'corpse', 'old_path'].includes(cell.propType)) {
            this.pendingHarvest = { tx, ty, type: cell.propType };
            this.workTimer = 50;
            // Vira o player para o recurso
            this.facingRight = (tx * 64 + 32 > this.x);
            return true;
        }
        return false;
    }

    handleWorkState(GS) {
        if (!this.pendingHarvest) return;
        this.workTimer--;

        if (this.workTimer % 15 === 0) {
            if (window.AudioSystem) window.AudioSystem.play('pickaxe');
            window.GameEngine.spawnParticle(this.x + (this.facingRight ? 30 : -30), this.y - 25, "⛏️", "#fff");
            window.GameEngine.triggerImpact(1);
        }

        if (this.workTimer <= 0) this.completeHarvest(GS);
    }

    completeHarvest(GS) {
        if (!this.pendingHarvest) return;
        const { tx, ty, type } = this.pendingHarvest;
        const cell = GS.map[ty][tx];

        if (cell) {
            if (window.RenderSystem) window.RenderSystem.removePropSprite(cell);

            if (type.includes('tree')) {
                cell.propType = 'cuttree';
                cell.cutDay = GS.stats.days;
                GS.addResource('wood', 10);
                window.GameEngine.spawnParticle(tx * 64 + 32, ty * 64 + 32, "+10 MADEIRA", "#8d6e63");
            } else {
                cell.propType = null;
                GS.addResource('iron', 5);
                window.GameEngine.spawnParticle(tx * 64 + 32, ty * 64 + 32, "+5 FERRO", "#9e9e9e");
            }

            // Atualiza visual e pathfinding
            if (window.MathUtils && window.MathUtils.rotatePoint) {
                const rot = GS.cameraRotation || 0;
                const rPos = window.MathUtils.rotatePoint(tx, ty, window.CONFIG.MAP_SIZE, rot);
                window.RenderSystem.createStaticProp(cell, rPos.x, rPos.y, window.RenderSystem.gridToIso(rPos.x, rPos.y), rot);
            }
            if (window.Pathfinder) window.Pathfinder.updateTile(tx, ty, 1);
        }
        this.pendingHarvest = null;
        this.state = 'idle';
    }

    // =========================================================================
    // COMBATE (MANTIDO COMPLETO)
    // =========================================================================
    executeSweepAttack(GS) {
        if (this.attackCooldown > 0) return;
        this.state = 'combat'; this.attackCooldown = 30;
        if (this.animator) this.animator.play('combat', true);
        if (window.AudioSystem) window.AudioSystem.play('sword');

        const range = 100;
        const hitX = this.x + (this.facingRight ? 50 : -50);

        GS.enemies.forEach(en => {
            if (en.hp > 0 && Math.hypot(en.x - hitX, en.y - this.y) < range) {
                this.applyDamageToTarget(en);
            }
        });
        window.GameEngine.triggerImpact(10);
    }

    executeTyrantBurst() {
        const GS = window.GameState;
        if (GS.soulThirst < 40) { window.Notify.show("Vontade Insuficiente!", "warn"); return; }
        GS.soulThirst -= 40;
        this.state = 'cast'; this.attackCooldown = 60;
        window.GameEngine.triggerImpact(40);
        if (window.AudioSystem) window.AudioSystem.play('void');

        GS.enemies.forEach(en => {
            if (en.hp > 0 && Math.hypot(en.x - this.x, en.y - this.y) < 300) {
                const revenge = (this.maxHp - this.hp) * 0.4;
                window.GameEngine.applyDamage(en, (this.damage * 4) + revenge, this);
                if (window.PhysicsTool) window.PhysicsTool.applyKnockback(en, this, 50);
                window.GameEngine.spawnParticle(en.x, en.y, "VOID CRUSH", "#a020f0");
            }
        });
    }


    applyDamageToTarget(target) {
        if (!target || target.hp <= 0) return;

        // 1. Aplica o Dano Base (calculado pelo EquipmentSystem)
        window.GameEngine.applyDamage(target, this.damage, this);

        // 2. Lógica de Efeitos Especiais da Arma Equipada
        const equippedWeaponId = window.EquipmentSystem?.equipped?.weapon;
        const weaponData = window.DB.items[equippedWeaponId];

        // Verificação de Segurança: A arma existe e tem efeito de sangramento?
        if (weaponData && weaponData.bleedChance !== undefined) {
            if (Math.random() < weaponData.bleedChance) {
                this.applyBleedEffect(target, weaponData);
            }
        }

        // 3. Lógica de Lifesteal (Vampirismo)
        if (this.lifesteal > 0) {
            const heal = this.damage * this.lifesteal;
            this.hp = Math.min(this.maxHp, this.hp + heal);
            window.GameEngine.spawnParticle(this.x, this.y, "+❤️", "#4caf50");
        }

        // 4. Knockback (Impulso físico)
        if (window.PhysicsTool && window.PhysicsTool.applyKnockback) {
            window.PhysicsTool.applyKnockback(target, this, 25);
        }
    }


    // =========================================================================
    // MAGIA
    // =========================================================================        
    // Tenta conjurar uma magia pelo ID
    // src/entities/Player.js

    // Tenta conjurar uma magia pelo ID
    castSpell(spellId) {
        const GS = window.GameState;

        // 1. Busca os dados no Database
        const spellData = window.DB.spells[spellId];

        // Verificações de Segurança
        if (!spellData) return;
        if (this.magicCooldown > 0) return;

        // Verifica se pode pagar ANTES de executar
        if (!GS.checkCost(spellData.cost)) {
            window.Notify.show("Almas insuficientes para conjurar!", "warn");
            return;
        }

        // 2. Pagamento e Cooldown
        GS.payCost(spellData.cost);
        this.magicCooldown = spellData.cooldown;
        this.state = 'cast'; // Ativa animação

        // 3. Mira
        const target = this.getAimPoint();

        // 4. Execução da Lógica (CORREÇÃO: Usando 'spellData' em vez de 'data')
        if (spellData.type === 'instant') {
            // Raios ou ataques instantâneos
            if (window.ProjectileSystem && window.ProjectileSystem.spawnLightning) {
                window.ProjectileSystem.spawnLightning(this, target, spellData);
            }
        } else {
            // Projéteis físicos (Bola de Fogo, etc)
            if (window.ProjectileSystem && window.ProjectileSystem.spawn) {
                window.ProjectileSystem.spawn(this, target, spellData);
            }
        }

        // Feedback Visual e Sonoro
        if (window.GameEngine) {
            window.GameEngine.spawnParticle(this.x, this.y - 100, spellData.name.toUpperCase(), spellData.color || "#ffffff");
        }
        if (window.AudioSystem) window.AudioSystem.play('void');
    }

    // Pega o ponto para onde o Lorde está olhando ou o mouse
    getAimPoint() {
        if (window.InputSystem.mouseWorld) {
            return { x: window.InputSystem.mouseWorld.wx, y: window.InputSystem.mouseWorld.wy };
        }
        // Fallback: Atira na frente do personagem
        return { x: this.x + (this.facingRight ? 300 : -300), y: this.y };
    }

    getAimPoint() {
        // Se o mouse estiver no grid, atira no mouse. Senão, atira para onde está olhando.
        if (window.InputSystem && window.InputSystem.mouseGrid) {
            return {
                x: window.InputSystem.mouseGrid.x * 64 + 32,
                y: window.InputSystem.mouseGrid.y * 64 + 32
            };
        }
        return { x: this.x + (this.facingRight ? 300 : -300), y: this.y };
    }


    /**
         * @method canMoveTo
         * @version 3.0 (Database Aware & Multi-Tile Collision)
         * @description Verifica se uma coordenada de pixel é válida para movimento.
         * Consulta terreno, estruturas e a nova lógica de props centralizada.
         */
    canMoveTo(px, py, GS) {
        // 1. CONVERSÃO E LIMITES
        const tx = Math.floor(px / 64);
        const ty = Math.floor(py / 64);
        const mapSize = window.CONFIG.MAP_SIZE;

        // Bloqueia se estiver fora do array do mapa
        if (tx < 0 || ty < 0 || tx >= mapSize || ty >= mapSize) return false;

        const cell = GS.map[ty][tx];
        if (!cell) return false; // Segurança contra tiles nulos

        // 2. CAMADA DE TERRENO (Água e Vazio)
        const blockedTerrains = ['ocean', 'tile_swamp_water', 'void'];
        if (blockedTerrains.includes(cell.terrain)) return false;

        // 3. CAMADA DE ESTRUTURAS (Buildings)
        if (cell.struct) {
            const type = cell.struct.type;

            // Lista de estruturas que permitem passagem (Chão construído)
            const walkableStructs = [
                'road',
                'bridge',
                'gate_open',
                'corpse_pile_decor',
                'floor_stone'
            ];

            // Se não for uma das exceções, é sólido (Nexus, Muralha, Torre, etc)
            if (!walkableStructs.includes(type)) {
                return false;
            }
        }

        // 4. CAMADA DE PROPS (Objetos Naturais)
        if (cell.propType) {
            // A. TILE FANTASMA (Parte de um objeto grande)
            // Se o tile está marcado como ocupado por um vizinho, é parede sólida.
            if (cell.propType === 'occupied_prop') return false;

            // B. CONSULTA AO DATABASE (Fonte da Verdade)
            const propInfo = (window.DB.props && window.DB.props[cell.propType])
                ? window.DB.props[cell.propType]
                : null;

            if (propInfo) {
                // Se existe no DB, respeita a propriedade 'walkable'.
                // Se não tiver 'walkable' definido, assume false (bloqueado) por segurança.
                if (propInfo.walkable !== true) return false;
            }
            else {
                // C. FALLBACK LEGADO (Para props antigos sem DB)
                // Apenas estes são permitidos se não houver dados no DB
                const legacyWalkable = [
                    'cuttree',      // Toco
                    'corpse',       // Cadáver
                    'old_path',     // Caminho decorativo
                    'blood_stain',  // Sangue
                    'grass_tuft',   // Grama
                    'pebbles',      // Pedrinhas
                    'mushrooms'     // Cogumelos (Geralmente passáveis)
                ];

                // Se não está na lista branca, bloqueia
                if (!legacyWalkable.includes(cell.propType)) return false;
            }
        }

        // Se passou por todas as checagens, o tile é livre
        return true;
    }

    updateDirectionName(sx, sy) {
        if (sx !== 0 && sy !== 0) this.currentDirection = sy < 0 ? 'diag_up' : 'diag_down';
        else {
            if (sy < 0) this.currentDirection = 'up';
            else if (sy > 0) this.currentDirection = 'down';
            else if (sx !== 0) this.currentDirection = 'side';
        }
    }

    checkMovementInput() {
        const k = window.InputSystem.keys;
        return (k.w || k.s || k.a || k.d || k.ArrowUp || k.ArrowDown);
    }

    processFootsteps() {
        this.stepTimer++;
        if (this.stepTimer > (this.isRunning ? 12 : 20)) {
            this.stepTimer = 0; if (window.AudioSystem) window.AudioSystem.play('step');
        }
    }

    updateVocals() {
        this.vocalTimer++;
        if (this.vocalTimer > 400 && Math.random() < 0.1) {
            this.vocalTimer = 0; if (window.AudioSystem) window.AudioSystem.play('voice_grunt');
        }
    }

    checkForAutoAttack(GS) {
        const range = this.attackRange - 10;
        const nearest = GS.enemies.find(en => en.hp > 0 && Math.hypot(en.x - this.x, en.y - this.y) < range);
        if (nearest) {
            this.state = 'combat'; this.facingRight = (nearest.x > this.x);
            if (window.AudioSystem) window.AudioSystem.play('sword');

            this.applyDamageToTarget(nearest);
        }
    }

    updateAnimator() {
        if (!this.animator) return;
        const prefix = this.isRunning ? 'run' : 'move';
        if (this.state === 'combat') this.animator.play('combat');
        else if (this.state === 'cast') this.animator.play('cast');
        else if (this.state === 'work') this.animator.play(this.pendingHarvest?.type.includes('rock') ? 'harvest_iron' : 'harvest_tree');
        else if (this.state === 'moving') {
            const animKey = `${prefix}_${this.currentDirection}`;
            this.animator.play(this.animator.hasAnim(animKey) ? animKey : `${prefix}_side`);
        } else this.animator.play('idle');
        this.animator.update();
    }


    applyBleedEffect(target, weapon) {
        // Adiciona uma flag de sangramento ao inimigo
        target.isBleeding = true;
        target.bleedTimer = weapon.bleedDuration;
        target.bleedTickDamage = weapon.bleedDamage;

        // Feedback Visual de Body Horror
        window.GameEngine.spawnParticle(target.x, target.y, "🩸 SANGRANDO", "#8a0b0b");
        if (target.visual) target.visual.tint = 0xff0000; // Deixa o inimigo vermelho
    }
};
