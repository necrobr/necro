// src/systems/WeatherSystem.js
// Version: 16.0 (Enhanced Styles & Visual Effects)

window.WeatherSystem = {
    currentWeather: 'clear',
    lastWeatherChange: 0,
    changeInterval: 120000,

    types: {
        'clear': {
            color: [0.0, 0.0, 0.0], alpha: 0.0,
            msg: "O ar está estagnado."
        },
        'ash': {
            color: [0.6, 0.6, 0.65], alpha: 0.2,
            particle: { type: 'simple', color: 0xDDDDDD, speedY: 1.0, speedX: 0.8, size: 2, count: 120 },
            msg: "Cinzas caem do céu...",
            bonus: 'mining'
        },
        'blood': {
            color: [0.4, 0.0, 0.0], alpha: 0.25,
            particle: { type: 'simple', color: 0x8a0b0b, speedY: 7.0, speedX: -2.0, size: 1.5, count: 300 },
            msg: "O céu sangra.",
            bonus: 'damage'
        },
        'heavy_fog': {
            color: [0.75, 0.8, 0.85], alpha: 0.85,
            shaderMode: 'dense',
            msg: "Uma névoa branca engole o mundo...",
            bonus: 'darkness'
        },
        'void': {
            color: [0.05, 0.0, 0.1], alpha: 0.6,
            particle: { type: 'shadow_entity', count: 5 },
            msg: "A Sombra caminha entre nós.",
            bonus: 'terror'
        },
        // --- NOVOS ESTILOS ---
        'storm': {
            color: [0.05, 0.05, 0.2], alpha: 0.5,
            particle: { type: 'simple', color: 0xAAAAFF, speedY: 15.0, speedX: -4.0, size: 1, count: 450 },
            msg: "A tempestade se enfurece!",
            bonus: 'speed'
        },
        'toxic_spores': {
            color: [0.1, 0.3, 0.1], alpha: 0.4,
            particle: { type: 'simple', color: 0x77FF77, speedY: 0.4, speedX: 0.2, size: 3, count: 100 },
            msg: "Esporos venenosos flutuam no ar...",
            bonus: 'poison_resist'
        },
        'blizzard': {
            color: [0.9, 0.9, 1.0], alpha: 0.7,
            particle: { type: 'simple', color: 0xFFFFFF, speedY: 3.0, speedX: 10.0, size: 2, count: 600 },
            msg: "Uma nevasca cega a vista.",
            bonus: 'stamina_drain'
        },
        'plague': {
            color: [0.2, 0.15, 0.05], alpha: 0.3,
            particle: { type: 'shadow_entity', count: 12, texture: 'img_plague_fly' },
            msg: "O zumbido da praga se aproxima.",
            bonus: 'scavenge'
        }
    },

    weatherContainer: null,
    particles: [],
    fogFilter: null,
    fogSprite: null,

    init() {
        this.currentWeather = 'clear';
        this.lastWeatherChange = Date.now();
        this.setupVisuals();
    },

    setupVisuals() {
        const RS = window.RenderSystem;
        if (!RS || !RS.worldContainer) return;

        if (this.weatherContainer) this.weatherContainer.destroy({ children: true });

        this.weatherContainer = new PIXI.Container();
        this.weatherContainer.zIndex = 60;
        RS.worldContainer.addChild(this.weatherContainer);

        const fogFrag = `
            precision mediump float; varying vec2 vTextureCoord; uniform float uTime; uniform vec3 uColor;
            float hash(vec2 p) { return fract(1e4 * sin(17.0 * p.x + p.y * 0.1) * (0.1 + abs(sin(p.y * 13.0 + p.x)))); }
            float noise(vec2 x) {
                vec2 i = floor(x); vec2 f = fract(x);
                float a = hash(i); float b = hash(i + vec2(1.0, 0.0));
                float c = hash(i + vec2(0.0, 1.0)); float d = hash(i + vec2(1.0, 1.0));
                vec2 u = f * f * (3.0 - 2.0 * f);
                return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
            }
            void main() {
                vec2 uv = vTextureCoord;
                float n = noise(uv * 5.0 + vec2(uTime * 0.02, 0.0));
                gl_FragColor = vec4(uColor, 1.0) * (n * 0.5); 
            }
        `;

        this.fogSprite = new PIXI.Sprite(PIXI.Texture.WHITE);
        this.fogSprite.width = 10000; this.fogSprite.height = 10000;
        this.fogSprite.anchor.set(0.5);
        this.fogSprite.alpha = 0;

        if (PIXI.Filter) {
            this.fogFilter = new PIXI.Filter(null, fogFrag, { uTime: 0, uColor: [0, 0, 0] });
            this.fogSprite.filters = [this.fogFilter];
        }
        this.weatherContainer.addChild(this.fogSprite);
    },

    updateShaders() {
        if (!this.weatherContainer) { this.setupVisuals(); return; }
        if (this.fogFilter) this.fogFilter.uniforms.uTime += 0.01;

        const config = this.types[this.currentWeather];

        // Efeito Especial de Relâmpago para Tempestade
        if (this.currentWeather === 'storm') {
            if (Math.random() > 0.993) { // Chance de raio
                this.fogSprite.alpha = 0.05; // Clareia subitamente
                setTimeout(() => { if (this.currentWeather === 'storm') this.fogSprite.alpha = config.alpha; }, 60);
            }
        }

        if (config && config.particle) {
            if (config.particle.type === 'shadow_entity') {
                this.manageShadowEntities(config.particle);
            } else {
                this.manageSimpleParticles(config.particle);
            }
        } else {
            this.clearParticles();
        }
    },

    manageSimpleParticles(cfg) {
        if (this.particles.length < cfg.count) {
            const cam = window.GameState.camera;
            const p = new PIXI.Graphics();

            p.beginFill(cfg.color, 0.7);
            if (this.currentWeather === 'blood' || this.currentWeather === 'storm') {
                p.drawRect(0, 0, 1.5, 20); // Gotas longas
            } else if (this.currentWeather === 'blizzard') {
                p.drawRect(0, 0, 4, 1); // Neve horizontal
            } else {
                p.drawCircle(0, 0, cfg.size);
            }
            p.endFill();

            p.x = cam.x + (Math.random() * 2000 - 1000);
            p.y = cam.y + (Math.random() * 1200 - 600);
            p.vx = cfg.speedX + (Math.random() * 0.5 - 0.25);
            p.vy = cfg.speedY + (Math.random());
            p.isEntity = false;

            this.weatherContainer.addChild(p);
            this.particles.push(p);
        }

        const cam = window.GameState.camera;
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            if (p.isEntity) { this.particles.splice(i, 1); p.destroy(); continue; }

            // Lógica de Movimento
            if (this.currentWeather === 'toxic_spores') {
                p.x += p.vx + Math.sin(Date.now() * 0.002 + p.y) * 0.5;
                p.y += p.vy;
            } else {
                p.x += p.vx;
                p.y += p.vy;
            }

            // Reciclagem de Partículas
            if (p.y > cam.y + 600 || p.x > cam.x + 1000 || p.x < cam.x - 1000) {
                p.y = cam.y - 600;
                p.x = cam.x + (Math.random() * 2000 - 1000);
            }
        }
    },

    manageShadowEntities(cfg) {
        const active = this.particles.filter(p => p.isEntity).length;
        if (active < cfg.count) {
            if (Math.random() > 0.05) return;
            this.spawnShadow(cfg.texture);
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const s = this.particles[i];
            if (!s.isEntity) { this.particles.splice(i, 1); s.destroy(); continue; }

            s.lifeTimer--;

            // Fade In / Out
            if (s.lifeTimer > 100) s.alpha = Math.min(s.maxAlphaTarget, s.alpha + 0.02);
            else s.alpha -= 0.02;

            // Behavior por tipo
            if (this.currentWeather === 'plague') {
                // Insetos orbitam o ponto original
                s.x = s.baseX + Math.cos(Date.now() * 0.01 + s.seed) * 30;
                s.y = s.baseY + Math.sin(Date.now() * 0.01 + s.seed) * 30;
            } else {
                // Sombras respiram e tremem
                s.scale.y = s.baseScaleY + Math.sin(Date.now() * 0.005 + s.seed) * 0.05;
                if (Math.random() > 0.9) s.x = s.baseX + (Math.random() - 0.5) * 4;
                else s.x += (s.baseX - s.x) * 0.1;
            }

            if (s.lifeTimer <= 0 || s.alpha <= 0) {
                s.destroy();
                this.particles.splice(i, 1);
            }
        }
    },

    spawnShadow(customTexture) {
        const GS = window.GameState;
        const RS = window.RenderSystem;
        const cam = GS.camera;

        let targetX = 0, targetY = 0, found = false;
        for (let k = 0; k < 15; k++) {
            const rndX = Math.floor((cam.x + (Math.random() * 1200 - 600)) / 64);
            const rndY = Math.floor((cam.y + (Math.random() * 1000 - 500)) / 64);
            if (rndX >= 0 && rndY >= 0 && rndX < 100 && rndY < 100) {
                const cell = GS.map[rndY][rndX];
                if (cell && cell.propType) {
                    targetX = rndX * 64 + 32;
                    targetY = rndY * 64 + 32;
                    found = true; break;
                }
            }
        }
        if (!found) return;

        let texName = customTexture || 'img_void_entity';
        if (!RS.textures[texName]) texName = 'img_hero_dark_idle';

        if (RS.textures[texName]) {
            const s = new PIXI.Sprite(RS.textures[texName]);
            s.anchor.set(0.5, 1.0);
            s.x = targetX; s.y = targetY;
            s.baseX = s.x; s.baseY = s.y;

            s.tint = (this.currentWeather === 'plague') ? 0x332200 : 0x000000;
            s.alpha = 0;
            s.maxAlphaTarget = (this.currentWeather === 'plague') ? 1.0 : 0.7;

            const scaleVar = (this.currentWeather === 'plague') ? 0.3 : 0.8 + Math.random() * 0.4;
            s.scale.set(scaleVar);
            s.baseScaleY = scaleVar;
            if (Math.random() > 0.5) s.scale.x *= -1;

            s.isEntity = true;
            s.lifeTimer = 200 + Math.random() * 300;
            s.seed = Math.random() * 100;

            this.weatherContainer.addChild(s);
            this.particles.push(s);
        }
    },

    clearParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.alpha -= 0.05;
            if (p.alpha <= 0) {
                p.destroy();
                this.particles.splice(i, 1);
            }
        }
    },

    checkWeather(GS) {
        const now = Date.now();
        if (now - this.lastWeatherChange > this.changeInterval) {
            this.rollNewWeather();
            this.lastWeatherChange = now;
        }
        this.updateShaders();
    },

    rollNewWeather() {
        const r = Math.random();
        let next = 'clear';
        if (r > 0.90) next = 'void';
        // para evitar que o céu fique roxo ou azul logo de cara.
        if (window.GameState.stats.days < 1) {
            this.setWeather('ash'); // Clima Silent Hill padrão
            return;
        }
        else if (r > 0.80) next = 'storm';
        else if (r > 0.70) next = 'blizzard';
        else if (r > 0.60) next = 'plague';
        else if (r > 0.50) next = 'toxic_spores';
        else if (r > 0.40) next = 'heavy_fog';
        else if (r > 0.30) next = 'blood';
        else if (r > 0.15) next = 'ash';
        this.setWeather(next);
    },

    setWeather(type) {
        if (this.currentWeather === type) return;
        this.currentWeather = type;
        const config = this.types[type];

        if (window.Notify) window.Notify.show(config.msg, (type === 'clear' || type === 'ash') ? 'info' : 'warn');

        if (this.fogSprite && this.fogFilter) {
            this.fogFilter.uniforms.uColor = config.color;
            this.fogSprite.alpha = config.alpha;
        }

        if (window.GameState) {
            window.GameState.activeWeatherBonus = config.bonus;
            if (window.FogSystem) {
                const isDense = (type === 'void' || type === 'heavy_fog' || type === 'blizzard');
                window.FogSystem.updateInterval = isDense ? 200 : 50;
            }
        }
    }
};