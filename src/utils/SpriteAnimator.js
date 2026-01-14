// src/utils/SpriteAnimator.js
// Version: 3.0 (Organic Idle & Loop Delays)
// Descrição: Suporta 'loopDelay' para pausar entre repetições de animação.

window.SpriteAnimator = class SpriteAnimator {
    constructor(config) {
        this.animations = config.animations || {};
        this.currentAnim = config.default || 'idle';
        
        // Estado da Animação
        this.frameIndex = 0;
        this.tickCount = 0;
        this.finished = false;
        
        // Estado do Delay (Pausa Orgânica)
        this.isWaiting = false;
        this.waitTimer = 0;
    }

    play(animName, forceReset = false) {
        // Fallback se não existir
        if (!this.animations[animName]) {
            if (this.animations['idle']) animName = 'idle';
            else return;
        }

        // Se mudou de animação (ex: Idle -> Walk), cancela qualquer espera imediatamente
        if (this.currentAnim !== animName || forceReset) {
            this.currentAnim = animName;
            this.frameIndex = 0;
            this.tickCount = 0;
            this.finished = false;
            this.isWaiting = false; // Cancela pausa
            this.waitTimer = 0;
        }
    }

    update() {
        const anim = this.animations[this.currentAnim];
        if (!anim) return;

        // 1. LÓGICA DE ESPERA (DELAY)
        if (this.isWaiting) {
            this.waitTimer--;
            if (this.waitTimer <= 0) {
                // Acabou o tempo, recomeça a animação
                this.isWaiting = false;
                this.frameIndex = 0; 
                this.tickCount = 0;
            }
            return; // Não atualiza frame enquanto espera
        }

        // 2. LÓGICA PADRÃO DE FRAMES
        if (anim.loop === false && this.finished) return;

        this.tickCount++;
        const speed = anim.speed || 10;

        if (this.tickCount > speed) {
            this.tickCount = 0;
            
            if (this.frameIndex < anim.frames - 1) {
                // Avança frame
                this.frameIndex++;
            } else {
                // Fim da animação
                if (anim.loop === false) {
                    this.finished = true;
                } else {
                    // Loop: Verifica se tem delay configurado
                    if (anim.loopDelay) {
                        this.isWaiting = true;
                        
                        // Adiciona variação aleatória para que exércitos não respirem em sincronia
                        // Ex: loopDelay 60 frames + 0 a 40 frames aleatórios
                        const variance = Math.floor(Math.random() * 40); 
                        this.waitTimer = anim.loopDelay + variance;
                        
                        // Volta para o frame 0 (Neutro) enquanto espera
                        this.frameIndex = 0; 
                    } else {
                        // Loop imediato (Walk/Work)
                        this.frameIndex = 0; 
                    }
                }
            }
        }
    }

    getCurrentInfo() { return this.animations[this.currentAnim]; }
    is(animName) { return this.currentAnim === animName; }
    hasAnim(animName) { return !!this.animations[animName]; }
};