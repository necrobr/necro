// src/ui/LoreOverlay.js
// Version: 1.0 (Artistic Narrative Interface)

window.LoreOverlay = {
    el: null,
    isActive: false,

    init() {
        if (this.el) return;
        this.injectStyles();
        this.createDOM();
    },

    injectStyles() {
        const id = 'lore-overlay-styles';
        if (document.getElementById(id)) return;
        const style = document.createElement('style');
        style.id = id;
        style.innerHTML = `
            #lore-modal {
                position: fixed; inset: 0; z-index: 9000;
                background: #000; display: none; opacity: 0;
                transition: opacity 1s ease-in-out;
                font-family: 'Cormorant Garamond', serif;
                color: #e0e0e0;
            }
            #lore-modal.active { display: flex; opacity: 1; }

            /* Imagem de Fundo Atmosférica */
            #lore-bg-art {
                position: absolute; inset: 0; background-size: cover;
                background-position: center; opacity: 0.4;
                filter: grayscale(0.8) sepia(0.2) contrast(1.2);
                mask-image: radial-gradient(circle, black 40%, transparent 100%);
            }

            .lore-content {
                position: relative; z-index: 10; display: flex;
                width: 100%; height: 100%; align-items: center;
                justify-content: center; gap: 50px;
                background: radial-gradient(circle, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.95) 90%);
            }

            /* Coluna da História (Esquerda) */
            .lore-text-col {
                width: 500px; text-align: left;
                border-left: 4px solid #c5a059; padding-left: 30px;
            }
            .lore-title {
                font-family: 'Cinzel', serif; font-size: 3rem;
                color: #c5a059; margin-bottom: 20px; letter-spacing: 4px;
                text-shadow: 0 0 20px rgba(197, 160, 89, 0.4);
            }
            .lore-body {
                font-size: 1.4rem; line-height: 1.6; font-style: italic;
                color: #ccc;
            }

            /* Coluna de Tutorial (Direita) */
            .lore-meta-col {
                width: 300px; background: rgba(20, 20, 25, 0.8);
                border: 1px solid #444; padding: 25px;
                border-radius: 4px; font-family: 'Cinzel', serif;
            }
            .meta-header {
                color: #4caf50; font-size: 0.9rem; letter-spacing: 2px;
                border-bottom: 1px solid #444; padding-bottom: 10px; margin-bottom: 15px;
            }
            .meta-list li {
                margin-bottom: 10px; font-size: 0.85rem; color: #aaa;
                list-style: none; position: relative; padding-left: 20px;
            }
            .meta-list li::before {
                content: '◈'; position: absolute; left: 0; color: #c5a059;
            }

            .btn-continue {
                margin-top: 30px; background: transparent; border: 1px solid #c5a059;
                color: #c5a059; padding: 15px 40px; font-family: 'Cinzel';
                font-size: 1rem; cursor: pointer; transition: 0.3s;
                text-transform: uppercase; letter-spacing: 2px;
            }
            .btn-continue:hover {
                background: #c5a059; color: #000; box-shadow: 0 0 30px #c5a059;
            }
        `;
        document.head.appendChild(style);
    },

    createDOM() {
        const div = document.createElement('div');
        div.id = 'lore-modal';
        div.innerHTML = `
            <div id="lore-bg-art"></div>
            <div class="lore-content">
                <div class="lore-text-col">
                    <div id="lore-title" class="lore-title">TÍTULO DO EVENTO</div>
                    <div id="lore-body" class="lore-body">Texto descritivo aqui...</div>
                    <button class="btn-continue" onclick="window.LoreOverlay.hide()">ACEITAR O CONHECIMENTO</button>
                </div>
                
                <div class="lore-meta-col" id="lore-meta-panel">
                    <div class="meta-header">SISTEMA ATUALIZADO</div>
                    <ul id="lore-meta-list" class="meta-list">
                        <!-- Itens do tutorial -->
                    </ul>
                </div>
            </div>
        `;
        document.body.appendChild(div);
        this.el = div;
    },

    /**
     * Exibe o overlay narrativo.
     * @param {string} title - Título da cena.
     * @param {string} text - Texto literário (Lore).
     * @param {string[]} tutorialPoints - Lista de dicas de gameplay.
     * @param {string} bgImage - (Opcional) URL da imagem de fundo.
     */
    show(title, text, tutorialPoints, bgImage = null) {
        if (!this.el) this.init();

        document.getElementById('lore-title').innerText = title;
        document.getElementById('lore-body').innerHTML = text; // Permite HTML (<br>)
        
        const list = document.getElementById('lore-meta-list');
        list.innerHTML = tutorialPoints.map(p => `<li>${p}</li>`).join('');

        const bg = document.getElementById('lore-bg-art');
        if (bgImage) {
            // Se tiver imagem, usa
            bg.style.backgroundImage = `url('${bgImage}')`;
        } else {
            // Fallback: Gradiente abstrato
            bg.style.backgroundImage = 'radial-gradient(circle, #222, #000)';
        }

        // Pausa o jogo
        window.GameState.isPaused = true;
        
        this.el.style.display = 'flex';
        // Delay para animação de fade
        setTimeout(() => this.el.classList.add('active'), 10);
        this.isActive = true;

        
        this.el.style.display = 'flex';
        // Reativa interação
        this.el.style.pointerEvents = "auto";
        
        setTimeout(() => this.el.classList.add('active'), 10);
        // ...
    
        if (window.AudioSystem) window.AudioSystem.play('victory'); // Som solene
    },

// src/ui/LoreOverlay.js

    hide() {
        if (!this.el) return;
        this.el.classList.remove('active');
        
        // Bloqueia interação imediatamente
        this.el.style.pointerEvents = "none";

        setTimeout(() => {
            this.el.style.display = 'none';
            window.GameState.isPaused = false; 
        }, 1000);
        this.isActive = false;
    },


};