/**
 * @file src/systems/ParticleSystem.js
 * @version 1.0 - Centralized VFX Manager
 * @description Gerencia a lógica, física e ciclo de vida das partículas.
 * Separa a definição (Presets) da renderização.
 */

window.ParticleSystem = {
    // Definições de Comportamento (Presets)
    types: {
        'floating_text': {
            life: 1.0,
            decay: 0.015,
            speedY: -1.0, // Sobe devagar
            isText: true
        },
        'dust_puff': {
            life: 0.6,
            decay: 0.05,
            speedY: -0.5,
            scaleDelta: 0.02,
            tint: 0x888888, // Cinza
            spriteId: 'particle_smoke' // Reusa o sprite de fumaça
        },
        'void_mist': {
            life: 0.8,
            decay: 0.03,
            speedY: -1.5, // Sobe rápido
            scaleDelta: 0.05, // Cresce
            rotationSpeed: 0.1,
            tint: 0xa020f0, // Roxo
            spriteId: 'particle_smoke' // Precisa ter no RenderSystem ou usa fallback
        },
        'blood_drop': {
            life: 2.0, // Dura mais (fica no chão)
            decay: 0.02,
            gravity: 0.5, // Cai
            speedX: 'random', // Espalha
            speedY: 'random_up', // Pula pra cima e cai
            tint: 0x8a0b0b,
            spriteId: 'particle_pixel'
        },
        'level_up': {
            life: 2.0,
            decay: 0.01,
            speedY: -2.0,
            isText: true,
            color: '#ffd700',
            fontSize: 24,
            glow: true
        }
    },

    init() {
        // Garante que o array existe no GameState
        if (!window.GameState.particles) window.GameState.particles = [];
        console.log("[ParticleSystem] Gerenciador de VFX pronto.");
    },

    /**
     * Cria uma partícula baseada em um Preset ou dados customizados.
     */
    spawn(x, y, typeOrText, colorOverride = null) {
        const GS = window.GameState;

        // 1. Identifica se é um Texto simples (legado) ou um Tipo Complexo
        let config = {};

        if (this.types[typeOrText]) {
            // É um Preset (ex: 'void_mist')
            config = { ...this.types[typeOrText] }; // Clona para não alterar o original
            config.typeId = typeOrText;
        } else {
            // É um Texto Genérico (ex: "+10 Madeira")
            config = { ...this.types['floating_text'] };
            config.text = typeOrText;
            if (colorOverride) config.color = colorOverride;
        }

        // 2. Resolve Aleatoriedade (Randomness)
        let vx = 0, vy = 0;

        if (config.speedX === 'random') vx = (Math.random() - 0.5) * 4;
        else vx = config.vx || 0;

        if (config.speedY === 'random_up') vy = -(Math.random() * 5 + 2); // Pulo inicial
        else vy = config.speedY || 0;

        // 3. Cria a Entidade Lógica
        const particle = {
            x: x,
            y: y,
            vx: vx,
            vy: vy,
            life: config.life || 1.0,
            maxLife: config.life || 1.0,
            decay: config.decay || 0.02,

            // Dados Visuais para o RenderSystem ler
            isText: config.isText || false,
            text: config.text || "",
            color: config.color || "#ffffff",
            tint: config.tint || 0xFFFFFF,
            spriteId: config.spriteId || null,
            scale: config.scale || 1.0,
            scaleDelta: config.scaleDelta || 0,
            rotation: Math.random() * 6.28,
            rotationSpeed: config.rotationSpeed || 0,
            gravity: config.gravity || 0,

            visual: null // Será preenchido pelo RenderSystem
        };

        GS.particles.push(particle);
    },

    /**
     * Atualiza a física de todas as partículas.
     * Deve ser chamado no GameEngine.js -> update()
     */
    update() {
        const GS = window.GameState;
        if (!GS || !GS.particles) return;

        for (let i = GS.particles.length - 1; i >= 0; i--) {
            const p = GS.particles[i];

            // Física
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity; // Aplica gravidade

            // Evolução
            p.life -= p.decay;
            p.scale += p.scaleDelta;
            p.rotation += p.rotationSpeed;

            // Morte
            if (p.life <= 0) {
                // O RenderSystem vai limpar o visual no sync dele
                if (p.visual) {
                    p.visual.visible = false;
                    // Nota: A destruição real acontece no RenderSystem para evitar memory leaks de PIXI
                }
                GS.particles.splice(i, 1);
            }
        }
    },
    
};