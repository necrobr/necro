// src/utils/launcher.js
// Version: 16.0 (High Density Visuals & Logic Retention)

const Launcher = {
    app: null,
    titleContainer: null,
    titleBaseX: 0, 
    titleBaseY: 0, 
    titleAlphaTarget: 1, 
    time: 0,
    
    // Configurações Padrão (Persistência)
    settings: { 
        masterVolume: 0.5, 
        musicEnabled: true, 
        sfxEnabled: true, 
        debugEnabled: false,
        hitboxEnabled: false,
        fogEnabled: true,
        disableEnemies: false
    },
    
    audioUnlocked: false,

    init: function() {
        console.log("[Launcher] Necro City v16.0 Iniciado.");
        this.loadSettings();
        this.setupAudio();
        this.initVisuals(); // PixiJS e Partículas
        this.checkSaveGame();
        this.bindEvents();
    },

    // =========================================================================
    // 1. VISUAIS (PIXI.JS + PARTICULAS "HIGH DENSITY")
    // =========================================================================
    initVisuals: function() {
        if (typeof PIXI === 'undefined') {
            console.error("ERRO CRÍTICO: PixiJS não carregou.");
            return;
        }

        // Configuração do Canvas (Fundo)
        this.app = new PIXI.Application({
            resizeTo: window, 
            backgroundColor: 0x050505,
            resolution: window.devicePixelRatio || 1, // Alta densidade
            autoDensity: true,
            antialias: true
        });
        
        const view = this.app.view;
        view.style.position = 'fixed';
        view.style.top = '0'; view.style.left = '0';
        view.style.width = '100%'; view.style.height = '100%';
        view.style.zIndex = '-1'; 
        view.style.pointerEvents = 'none';
        document.body.appendChild(view);

        const w = window.innerWidth; 
        const h = window.innerHeight;
        
        // Centraliza o Stage
        this.app.stage.position.set(w/2, h/2);
        this.app.stage.pivot.set(w/2, h/2);

        // --- A. BACKGROUND SHADER (Névoa Volumétrica) ---
        // Shader ajustado para ser mais "Dark" e menos intrusivo na UI
        const fogFrag = `precision mediump float; uniform float uTime; uniform vec2 uResolution;
        float random (in vec2 _st) { return fract(sin(dot(_st.xy, vec2(12.9898,78.233))) * 43758.5453123); }
        float noise (in vec2 _st) { vec2 i = floor(_st); vec2 f = fract(_st); float a = random(i); float b = random(i + vec2(1.0, 0.0)); float c = random(i + vec2(0.0, 1.0)); float d = random(i + vec2(1.0, 1.0)); vec2 u = f * f * (3.0 - 2.0 * f); return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y; }
        float fbm ( in vec2 _st) { float v = 0.0; float a = 0.5; mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.50)); for (int i = 0; i < 5; ++i) { v += a * noise(_st); _st = rot * _st * 2.0 + vec2(100.0); a *= 0.5; } return v; }
        void main() { 
            vec2 st = gl_FragCoord.xy/uResolution.xy; 
            st.x *= uResolution.x/uResolution.y; 
            
            // Movimento lento da névoa
            vec2 q = vec2(0.); 
            q.x = fbm( st + 0.02 * uTime); 
            q.y = fbm( st + vec2(1.0)); 
            vec2 r = vec2(0.); 
            r.x = fbm( st + 1.0*q + vec2(1.7,9.2)+ 0.10*uTime ); 
            r.y = fbm( st + 1.0*q + vec2(8.3,2.8)+ 0.08*uTime); 
            float f = fbm(st+r); 
            
            // Cores mais escuras para contraste com texto branco
            vec3 color = mix(vec3(0.01, 0.01, 0.02), vec3(0.08, 0.09, 0.11), clamp((f*f)*4.0, 0.0, 1.0)); 
            
            // Vinheta
            vec2 uv = gl_FragCoord.xy / uResolution.xy; 
            uv *=  1.0 - uv.yx; 
            float vig = pow(uv.x*uv.y * 15.0, 0.25); 
            gl_FragColor = vec4(color * vig, 1.0); 
        }`;
        
        const bg = new PIXI.Sprite(PIXI.Texture.WHITE);
        bg.width = w * 2; bg.height = h * 2; 
        bg.anchor.set(0.5); bg.position.set(w/2, h/2);
        const uniforms = { uTime: 0, uResolution: [w, h] };
        bg.filters = [new PIXI.Filter(null, fogFrag, uniforms)];
        this.app.stage.addChild(bg);

        // --- B. SISTEMA DE PARTÍCULAS (Cinzas Finas) ---
        // Aumentado para 500 mas com tamanho menor para efeito "HD"
        const particleCount = 500; 
        const pCont = new PIXI.ParticleContainer(particleCount, { scale:true, position:true, alpha:true, tint:true });
        this.app.stage.addChild(pCont);
        
        // Textura suave
        const cvs = document.createElement('canvas'); cvs.width=8; cvs.height=8; 
        const ctx = cvs.getContext('2d'); 
        const grd=ctx.createRadialGradient(4,4,0,4,4,4); 
        grd.addColorStop(0,'rgba(255,255,255,0.9)'); 
        grd.addColorStop(1,'rgba(255,255,255,0)'); 
        ctx.fillStyle=grd; ctx.fillRect(0,0,8,8);
        const pTex = PIXI.Texture.from(cvs);
        
        const parts = [];
        for(let i=0; i<particleCount; i++) {
            const p = new PIXI.Sprite(pTex); 
            p.anchor.set(0.5);
            p.x = (Math.random() * w * 1.5) - (w * 0.25); 
            p.y = Math.random() * h * 1.2; 
            
            p.vy = 0.1 + Math.random() * 0.5; // Queda lenta
            p.vx = (Math.random() - 0.5) * 0.15;
            p.life = Math.random() * 2.0; 
            p.maxLife = 2.0 + Math.random(); 
            p.offset = Math.random() * 100;
            p.scaleBase = 0.2 + Math.random() * 0.6; // Partículas menores e mais finas
            p.tint = 0xaaaaaa; 
            
            parts.push(p); 
            pCont.addChild(p);
        }

        // --- C. TÍTULO RENDERIZADO (NECRO) ---
        // Posicionado para alinhar com o .left-panel do novo CSS
        const tCont = new PIXI.Container();
        
        // Estilo principal mais nítido
        const tStyle = new PIXI.TextStyle({ 
            fontFamily:'Cinzel', fontSize:110, // Levemente menor para caber no layout compacto 
            fill:['#ffffff', '#a0a0a0'], // Gradiente metálico
            fillGradientType:1, 
            dropShadow:true, dropShadowBlur:5, dropShadowColor:'#000000', dropShadowDistance:5,
            fontWeight:'900', letterSpacing: 5
        });
        
        // Subtítulo
        const sStyle = new PIXI.TextStyle({ 
            fontFamily:'Cinzel', fontSize:24, 
            fill:'#8a0b0b', letterSpacing:12, fontWeight:'bold' 
        });
        
        const txt = new PIXI.Text('NECRO', tStyle); 
        const sub = new PIXI.Text('DARKEST EDITION', sStyle);
        
        txt.anchor.set(0, 0.5); 
        sub.anchor.set(0, 0.5); 
        sub.position.set(5, 70); // Ajuste fino
        
        tCont.addChild(txt); tCont.addChild(sub);
        
        // Posição baseada no padding do CSS (.left-panel padding-left: 60px)
        this.titleBaseX = 60; 
        this.titleBaseY = h * 0.25; // 25% da altura
        tCont.position.set(this.titleBaseX, this.titleBaseY);
        
        // Filtros de Glitch
        const dispF = new PIXI.filters.DisplacementFilter(new PIXI.Sprite(PIXI.Texture.WHITE)); 
        dispF.scale.set(0);
        tCont.filters = [dispF];
        
        this.app.stage.addChild(tCont);
        this.titleContainer = tCont;

        // --- LOOP DE ANIMAÇÃO ---
        this.app.ticker.add((delta) => {
            this.time += 0.01 * delta; 
            uniforms.uTime += 0.005 * delta;
            
            // Atualiza Partículas
            for (const p of parts) {
                p.y += p.vy * delta; 
                p.x += p.vx * delta + Math.sin(this.time + p.offset) * 0.05;
                
                p.life -= 0.002 * delta; 
                
                let alpha = 1;
                if (p.life > p.maxLife * 0.8) alpha = (p.maxLife - p.life) / (p.maxLife * 0.2); 
                else if (p.life < 0.5) alpha = p.life / 0.5; 
                
                p.alpha = alpha * 0.5; 
                p.scale.set(p.scaleBase * (0.9 + Math.sin(this.time * 3 + p.offset) * 0.1));

                if(p.life <= 0 || p.y > h + 20) { 
                    p.y = -20; 
                    p.life = p.maxLife; 
                    p.x = (Math.random() * w * 1.5) - (w * 0.25); 
                }
            }

            // Efeito Glitch/Tremor no Título
            if (tCont.visible && this.titleAlphaTarget > 0) {
                tCont.alpha = (0.9 + Math.sin(this.time)*0.1) * this.titleAlphaTarget;
                
                // Glitch ocasional
                if (Math.random() > 0.995) { 
                    dispF.scale.set(20, 5); 
                    tCont.x = this.titleBaseX + (Math.random()*4-2); 
                    tCont.alpha = 0.5;
                } else { 
                    dispF.scale.set(0); 
                    tCont.x = this.titleBaseX; 
                }
            }
        });
        
        // Responsividade
        window.addEventListener('resize', () => {
            const nw=window.innerWidth; const nh=window.innerHeight; 
            this.app.renderer.resize(nw, nh);
            this.app.stage.position.set(nw/2, nh/2); 
            this.app.stage.pivot.set(nw/2, nh/2);
            uniforms.uResolution=[nw, nh]; 
            bg.width=nw*2; bg.height=nh*2; 
            bg.position.set(nw/2, nh/2);
            // Reposiciona título
            if(this.titleContainer) {
                this.titleContainer.y = nh * 0.25;
            }
        });
    },

    // =========================================================================
    // 2. LÓGICA DE NAVEGAÇÃO E EVENTOS DOM
    // =========================================================================
    bindEvents: function() {
        const getEl = (id) => document.getElementById(id);
        const play = (snd) => this.playSound(snd);

        // Mapas
        ['forest','swamp','wasteland'].forEach(m => {
            if(getEl(`map-${m}`)) getEl(`map-${m}`).onclick = () => this.confirmMapSelection(m);
        });

        // Botão NOVO JOGO
        if(getEl('btn-new')) getEl('btn-new').onclick = () => {
            play('click');
            // Verifica save existente
            if (localStorage.getItem('necrocity_save')) {
                // Pequeno delay para som tocar
                if (!confirm("Isso apagará seu progresso atual. Deseja iniciar um novo domínio?")) return;
                localStorage.removeItem('necrocity_save');
                localStorage.removeItem('necro_campaign_step');
            }
            this.fadeTitle(false);
            this.switchScreen('screen-menu', 'screen-map');
        };

        // Botão CONTINUAR
        if(getEl('btn-continue')) getEl('btn-continue').onclick = () => {
            play('click');
            this.fadeTitle(false);
            // Pula seleção de mapa e vai pro loading
            this.startLoadingSequence(true);
        };

        // Botão PREFERÊNCIAS
        if(getEl('btn-settings')) getEl('btn-settings').onclick = () => {
            play('click');
            this.openSettingsModal();
        };

        // Botão SAIR (Apenas som, o HTML fecha a janela)
        if(getEl('btn-exit')) getEl('btn-exit').addEventListener('click', () => play('click'));

        // Configurações: Salvar
        if(getEl('btn-close-settings')) getEl('btn-close-settings').onclick = () => {
            play('back');
            this.saveAndCloseSettings();
        };

        // Configurações: Apagar Save
        if(getEl('btn-delete-save')) getEl('btn-delete-save').onclick = () => {
            try { play('error'); } catch(e){}
            if(confirm("ATENÇÃO: Isso destruirá permanentemente seu progresso.")) {
                localStorage.clear();
                window.location.reload();
            }
        };

        // Botão VOLTAR (Mapa -> Menu)
        if(getEl('btn-back-map')) getEl('btn-back-map').onclick = () => {
            play('back');
            this.fadeTitle(true);
            this.switchScreen('screen-map', 'screen-menu');
        };

        // Efeitos Sonoros de Hover Genéricos
        document.querySelectorAll('.btn-gothic, .map-card, input[type="range"]').forEach(el => {
            el.addEventListener('mouseenter', () => play('hover'));
        });
    },

    // --- TRANSIÇÕES DE TELA ---
    switchScreen: function(hideId, showId) {
        const h = document.getElementById(hideId);
        const s = document.getElementById(showId);
        
        if(h) {
            h.classList.remove('active');
            h.classList.add('hidden');
            // Remove display:flex após transição para não bloquear cliques
            setTimeout(() => { if(h.classList.contains('hidden')) h.style.display = 'none'; }, 600); 
        }
        
        if(s) {
            s.style.display = 'flex'; // Garante layout flex
            s.classList.remove('hidden');
            // Pequeno delay para permitir o display:flex renderizar antes da opacidade
            requestAnimationFrame(() => {
                s.classList.add('active');
            });
        }
    },

    // Fade do Título PixiJS
    fadeTitle: function(show) {
        if (!this.titleContainer) return;
        const step = 0.05;
        if (show) this.titleContainer.visible = true;
        
        const animate = () => {
            if (show) {
                if (this.titleAlphaTarget < 1) { 
                    this.titleAlphaTarget += step; 
                    requestAnimationFrame(animate); 
                } else {
                    this.titleAlphaTarget = 1;
                }
            } else {
                if (this.titleAlphaTarget > 0) { 
                    this.titleAlphaTarget -= step; 
                    requestAnimationFrame(animate); 
                } else { 
                    this.titleAlphaTarget = 0; 
                    this.titleContainer.visible = false; 
                }
            }
        };
        animate();
    },

    // =========================================================================
    // 3. SELEÇÃO DE MAPA E CARREGAMENTO
    // =========================================================================
    confirmMapSelection: function(type) {
        // Salva mapa escolhido
        localStorage.setItem('necrocity_map_type', type);
        
        this.playSound('boom');
        this.fadeTitle(false);
        this.startLoadingSequence(false, type);
    },

    startLoadingSequence: function(isContinue, mapType) {
        const prevScreen = isContinue ? 'screen-menu' : 'screen-map';
        this.switchScreen(prevScreen, 'screen-loading');
        
        // Frases de carregamento temáticas
        let phrases = ["Sincronizando Almas...", "O Vazio te observa...", "Despertando o Nexus."];
        if (mapType === 'swamp') phrases = ["Drenando o lodo...", "Cuidado com os gases...", "Entrando no Pântano."];
        if (mapType === 'wasteland') phrases = ["Montando ossos...", "O vento uiva...", "Entrando nas Terras Mortas."];
        if (isContinue) phrases = ["Ressuscitando estado...", "Recuperando memórias...", "Retornando."];
        
        this.playNarrative(phrases, 0);
    },

    playNarrative: function(phrases, idx) {
        const txt = document.getElementById('loading-text');
        const bar = document.getElementById('loading-bar-fill');
        
        // FIM DO LOAD
        if(idx >= phrases.length) {
            // Fade out música do menu
            if(window.GameSoundtrack) window.GameSoundtrack.stop();
            
            // Redireciona
            const gotoGame = () => window.location.href = "game.html";
            
            if(window.AudioSystem && window.AudioSystem.ctx) {
                // Tenta fechar contexto para limpar buffer
                window.AudioSystem.ctx.close().then(gotoGame).catch(gotoGame);
            } else {
                gotoGame();
            }
            return;
        }

        if(idx > 0) this.playSound('step');
        
        // Atualiza Texto com Fade rápido
        if(txt) {
            txt.style.opacity = 0; 
            setTimeout(() => {
                txt.innerText = phrases[idx];
                txt.style.opacity = 1;
            }, 200);
        }
        
        // Atualiza Barra
        const pct = ((idx + 1) / phrases.length) * 100; 
        if(bar) bar.style.width = `${pct}%`;
        
        // Tempo entre frases (Simula load)
        setTimeout(() => this.playNarrative(phrases, idx + 1), 1200);
    },

    // =========================================================================
    // 4. CONFIGURAÇÕES & SAVE
    // =========================================================================
    loadSettings: function() { 
        const s = localStorage.getItem('necrocity_settings'); 
        if(s) { 
            try { this.settings = { ...this.settings, ...JSON.parse(s) }; } 
            catch(e){ console.warn("Settings corrompidas, resetando."); } 
        } 
    },

    openSettingsModal: function() {
        const getEl = (id) => document.getElementById(id);
        
        // Popula campos com valores atuais
        if(getEl('inp-vol')) getEl('inp-vol').value = this.settings.masterVolume;
        if(getEl('inp-music-toggle')) getEl('inp-music-toggle').checked = this.settings.musicEnabled;
        if(getEl('inp-sfx-toggle')) getEl('inp-sfx-toggle').checked = this.settings.sfxEnabled;
        if(getEl('inp-debug-enabled')) getEl('inp-debug-enabled').checked = this.settings.debugEnabled;
        if(getEl('inp-hitbox')) getEl('inp-hitbox').checked = this.settings.hitboxEnabled;
        if(getEl('inp-fog')) getEl('inp-fog').checked = this.settings.fogEnabled;
        // Lógica invertida na UI: Check = Habilitar Inimigos (disable = false)
        if(getEl('inp-enemies-toggle')) getEl('inp-enemies-toggle').checked = !this.settings.disableEnemies;

        const m = document.getElementById('modal-settings');
        m.style.display = 'flex'; 
        requestAnimationFrame(() => m.classList.add('active'));
    },

    saveAndCloseSettings: function() {
        const getEl = (id) => document.getElementById(id);
        
        // Lê valores
        if(getEl('inp-vol')) this.settings.masterVolume = parseFloat(getEl('inp-vol').value);
        if(getEl('inp-music-toggle')) this.settings.musicEnabled = getEl('inp-music-toggle').checked;
        if(getEl('inp-sfx-toggle')) this.settings.sfxEnabled = getEl('inp-sfx-toggle').checked;
        if(getEl('inp-debug-enabled')) this.settings.debugEnabled = getEl('inp-debug-enabled').checked;
        if(getEl('inp-hitbox')) this.settings.hitboxEnabled = getEl('inp-hitbox').checked;
        if(getEl('inp-fog')) this.settings.fogEnabled = getEl('inp-fog').checked;
        if(getEl('inp-enemies-toggle')) this.settings.disableEnemies = !getEl('inp-enemies-toggle').checked;

        // Persiste
        localStorage.setItem('necrocity_settings', JSON.stringify(this.settings));
        
        this.applyAudioSettings();
        
        const m = document.getElementById('modal-settings');
        m.classList.remove('active'); 
        setTimeout(() => m.style.display = 'none', 300);
    },

    checkSaveGame: function() { 
        const has = localStorage.getItem('necrocity_save'); 
        const btn = document.getElementById('btn-continue'); 
        if(btn) { 
            if(has) { 
                btn.style.display = 'block'; 
                try { 
                    const d = JSON.parse(has); 
                    // Mostra dia no botão
                    if(d.stats) btn.innerHTML = `RETORNAR AO VAZIO <small style="float:right; opacity:0.6; font-size:0.7em; margin-top:4px;">DIA ${d.stats.days}</small>`; 
                } catch(e){} 
            } else { 
                btn.style.display = 'none'; 
            } 
        } 
    },

    // =========================================================================
    // 5. SISTEMA DE ÁUDIO
    // =========================================================================
    setupAudio: function() {
        // Desbloqueio de AudioContext no primeiro clique (Política de Browsers)
        const unlock = () => { 
            if (!this.audioUnlocked) { 
                if(window.AudioSystem) window.AudioSystem.init(); 
                if(window.GameSoundtrack) { 
                    window.GameSoundtrack.init(); 
                    if(this.settings.musicEnabled) window.GameSoundtrack.play(); 
                } 
                this.applyAudioSettings(); 
                this.audioUnlocked = true; 
            } 
            document.removeEventListener('click', unlock); 
            document.removeEventListener('keydown', unlock); 
        }; 
        document.addEventListener('click', unlock); 
        document.addEventListener('keydown', unlock); 
    },

    applyAudioSettings: function() { 
        if (window.AudioSystem && window.AudioSystem.masterGain) {
            window.AudioSystem.masterGain.gain.value = this.settings.masterVolume;
        }
        if (window.GameSoundtrack && window.GameSoundtrack.masterGain) { 
            // Música um pouco mais baixa que SFX por padrão
            const v = this.settings.musicEnabled ? this.settings.masterVolume * 0.6 : 0; 
            window.GameSoundtrack.masterGain.gain.value = v; 
        } 
    },

    playSound: function(t) { 
        if(window.AudioSystem && this.audioUnlocked && this.settings.sfxEnabled) {
            window.AudioSystem.play(t); 
        }
    }
};

// Auto-start
document.addEventListener('DOMContentLoaded', () => Launcher.init());