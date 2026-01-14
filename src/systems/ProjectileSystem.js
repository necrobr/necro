



// src/systems/ProjectileSystem.js
// Version: 6.0 (Complete: Standard, Lightning & Void Singularity)
// Descrição: Gerencia projéteis, magias instantâneas e efeitos de sucção cósmica.

window.ProjectileSystem = {
    projectiles: [],
    beams: [],
    singularities: [],

    // =========================================================================
    // 1. LOOP PRINCIPAL (UPDATE)
    // =========================================================================
// src/systems/ProjectileSystem.js

update() {
    const GS = window.GameState;
    const RS = window.RenderSystem; // <--- CORREÇÃO AQUI
    
    if (!GS || GS.isPaused || !RS) return;

    // --- A. PROJÉTEIS PADRÃO ---
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);

        if (dist < p.speed) {
            this.explodeProjectile(p, GS);
            this.removeProjectile(i);
        } else {
            const angle = Math.atan2(dy, dx);
            p.x += Math.cos(angle) * p.speed;
            p.y += Math.sin(angle) * p.speed;

            // Sincroniza Visual Isométrico
            if (p.visual) {
                const iso = RS.gridToIsoFromPixel(p.x, p.y); // Agora RS está definido!
                p.visual.x = iso.x;
                p.visual.y = iso.y - (p.zHeight || 30);
                p.visual.zIndex = iso.y + 500;
                p.visual.rotation = angle + 0.785;

                // --- EFEITO DE RASTRO (GHOST TRAIL) ---
                if (Math.random() > 0.4) { // Gera rastro aleatoriamente para performance
                    const ghost = new PIXI.Sprite(p.visual.texture);
                    ghost.x = p.visual.x;
                    ghost.y = p.visual.y;
                    ghost.anchor.set(0.5);
                    ghost.scale.set(p.visual.scale.x * 0.9);
                    ghost.tint = 0x8800FF; // Roxo
                    ghost.alpha = 0.5;
                    ghost.blendMode = PIXI.BLEND_MODES.ADD;
                    RS.layers.fx.addChild(ghost);

                    const fade = () => {
                        ghost.alpha -= 0.05;
                        if (ghost.alpha <= 0) ghost.destroy();
                        else requestAnimationFrame(fade);
                    };
                    fade();
                }
            }
        }
    }

    // Processa Raios e Singularidades...
    if (this.updateSingularities) this.updateSingularities(GS);
},

    // =========================================================================
    // 2. SPAWNERS (DISPAROS)
    // =========================================================================

    // Projétil comum (Ex: Fireball do Player ou Agulha do Arauto)
// src/systems/ProjectileSystem.js

spawn(startPos, targetPos, data) {
    const p = {
        x: startPos.x, y: startPos.y,
        targetX: targetPos.x, targetY: targetPos.y,
        damage: data.damage || 20,
        speed: data.speed || 8,
        area: data.area || 30,
        color: data.color || 0xFFFFFF,
        zHeight: data.zHeight || 35,
        visual: null
    };

    if (window.RenderSystem && window.RenderSystem.layers) {
        let visual;
        
        // Verifica se existe o sprite no banco de texturas
        if (data.spriteId && window.RenderSystem.textures[data.spriteId]) {
            visual = new PIXI.Sprite(window.RenderSystem.textures[data.spriteId]);
        } else {
            // FALLBACK: Se o sprite sumiu ou não carregou, desenha um círculo
            visual = new PIXI.Graphics();
            visual.beginFill(p.color, 0.8);
            visual.drawCircle(0, 0, 6);
            visual.endFill();
        }

        // CORREÇÃO DO CRASH: Apenas Sprites têm 'anchor'. 
        // Graphics são desenhados a partir do centro (0,0) automaticamente se fizermos drawCircle(0,0).
        if (visual.anchor) {
            visual.anchor.set(0.5);
        }

        window.RenderSystem.layers.fx.addChild(visual);
        p.visual = visual;
    }

    this.projectiles.push(p);
},


// Fio de energia entre chefe e vítima (Ex: Boss Void Thread)
    spawnControlThread(boss, victim) {
        const g = new PIXI.Graphics();
        this.beams.push({
            visual: g,
            source: boss,
            target: victim,
            life: 1.0,
            type: 'thread'
        });
        window.RenderSystem.layers.fx.addChild(g);
    },

// Atualiza todos os feixes (raios e fios)
    updateBeams() {
        for (let i = this.beams.length - 1; i >= 0; i--) {
            const b = this.beams[i];
            b.life -= 0.02;

            if (b.life <= 0) {
                b.visual.destroy();
                this.beams.splice(i, 1);
                continue;
            }

            if (b.type === 'thread') {
                const start = window.RenderSystem.gridToIsoFromPixel(b.source.x, b.source.y);
                const end = window.RenderSystem.gridToIsoFromPixel(b.target.x, b.target.y);
                
                b.visual.clear();
                b.visual.lineStyle(2, 0xff00ff, b.life); // Roxo neon
                b.visual.moveTo(start.x, start.y - 40);
                b.visual.lineTo(end.x, end.y - 20);
                
                // Adiciona um "pulso" no fio
                const midX = (start.x + end.x) / 2;
                const midY = (start.y + end.y) / 2 - 50;
                b.visual.bezierCurveTo(midX, midY, midX, midY, end.x, end.y - 20);
            }
        }
    },

    // Magia de Raio (Ex: Tecla G - Trovoada)
    spawnLightning(startPos, targetPos, data) {
        const endIso = window.RenderSystem.gridToIsoFromPixel(targetPos.x, targetPos.y);
        
        // Dano Instantâneo em Área
        const GS = window.GameState;
        GS.enemies.forEach(en => {
            if (en.hp > 0 && Math.hypot(en.x - targetPos.x, en.y - targetPos.y) < (data.area || 100)) {
                window.GameEngine.applyDamage(en, data.damage || 100);
            }
        });

        // Visual: Linha de raio quebrada
        const g = new PIXI.Graphics();
        g.lineStyle(2, data.color || 0x00FFFF, 1);
        
        let startY = endIso.y - 600; // Vem do céu
        let curX = endIso.x;
        let curY = startY;

        g.moveTo(curX, curY);
        while (curY < endIso.y) {
            curX += (Math.random() - 0.5) * 40;
            curY += 40;
            g.lineTo(curX, curY);
        }
        
        g.zIndex = endIso.y + 1000;
        window.RenderSystem.layers.fx.addChild(g);
        this.beams.push({ visual: g, life: 1.0 });

        window.GameEngine.triggerImpact(10);
        if(window.AudioSystem) window.AudioSystem.play('thunder');
    },

    // Ultimate: Singularidade (Tecla H)
    spawnSingularity(pos, data) {
        const g = new PIXI.Graphics();
        
        // Desenho do Buraco Negro
        g.beginFill(0x8800FF, 0.2); // Brilho externo
        g.drawCircle(0, 0, data.radius || 250);
        g.endFill();
        g.lineStyle(3, 0xCC00FF, 0.8); // Anel
        g.drawCircle(0, 0, 60);
        g.beginFill(0x000000, 1.0); // Centro
        g.drawCircle(0, 0, 50);
        g.endFill();

        const iso = window.RenderSystem.gridToIsoFromPixel(pos.x, pos.y);
        g.x = iso.x; g.y = iso.y;
        g.zIndex = iso.y + 1000;
        window.RenderSystem.layers.fx.addChild(g);

        this.singularities.push({
            x: pos.x, y: pos.y,
            visual: g,
            radius: data.radius || 250,
            damage: data.damage || 8,
            duration: data.duration || 300,
            timer: 0
        });

        if(window.AudioSystem) window.AudioSystem.play('void');
    },

    // =========================================================================
    // 3. LÓGICA INTERNA
    // =========================================================================
    updateSingularities(GS) {
    // Tenta obter o GameState via argumento ou via window, caso seja undefined
    const state = GS || window.GameState;

    // Proteção Crítica: Se o estado não existir ou os arrays não estiverem inicializados, sai da função
    if (!state || !state.enemies) {
        console.warn("[ProjectileSystem] Tentativa de atualizar singularidades sem inimigos carregados.");
        return;
    }

    for (let i = this.singularities.length - 1; i >= 0; i--) {
        const s = this.singularities[i];
        if (!s) continue;
        
        s.timer++;

        // Visual: Rotação e Pulso
        if (s.visual) {
            s.visual.rotation -= 0.15;
            const pulse = 1 + Math.sin(s.timer * 0.2) * 0.05;
            s.visual.scale.set(pulse);
        }

        // Sucção de Inimigos - Agora usamos 'state.enemies' com segurança
        state.enemies.forEach(en => {
            if (en && en.hp > 0) {
                const dx = s.x - en.x;
                const dy = s.y - en.y;
                const dist = Math.hypot(dx, dy);

                if (dist < s.radius) {
                    const force = (s.radius - dist) / 20;
                    const angle = Math.atan2(dy, dx);
                    en.x += Math.cos(angle) * force;
                    en.y += Math.sin(angle) * force;

                    window.GameEngine.applyDamage(en, s.damage);

                    if (en.hp <= 0) {
                        state.addResource('essence_pure', 1);
                        window.GameEngine.spawnParticle(s.x, s.y - 50, "+1 ESSÊNCIA PURA", "#00ffff");
                    }
                }
            }
        });

        if (s.timer >= s.duration) {
            window.GameEngine.createExplosion(s.x, s.y, 600, s.radius);
            window.GameEngine.triggerImpact(25);
            if (s.visual) s.visual.destroy();
            this.singularities.splice(i, 1);
        }
    }
},

    explodeProjectile(p, GS) {
        if (window.GameEngine) {
            window.GameEngine.createExplosion(p.x, p.y, p.damage, p.area);
        }
    },

    removeProjectile(index) {
        const p = this.projectiles[index];
        if (p.visual) p.visual.destroy();
        this.projectiles.splice(index, 1);
    }



    


    
};