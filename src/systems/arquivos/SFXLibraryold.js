// src/systems/SFXLibrary.js
// Version: 4.0 (Complete Audio Suite: Hero, Monsters & Environment)
// Parte 1 de 2

window.SFXLibrary = {
    ctx: null,
    out: null,
    noiseBuffer: null,

    init(audioContext, destinationNode) {
        this.ctx = audioContext;
        this.out = destinationNode;
        // Pré-gera buffer de ruído para performance
        this.createNoiseBuffer();
    },

    createNoiseBuffer() {
        if (this.noiseBuffer) return this.noiseBuffer;
        const ctx = this.ctx;
        // 2 segundos de ruído branco (White Noise)
        const bufferSize = ctx.sampleRate * 2.0;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
        return buffer;
    },

    // =========================================================
    // 1. INTERFACE DE USUÁRIO (UI)
    // =========================================================
    
    // Click: Tom agudo e rápido (Confirmação)
    click() { this._tone(800, 1200, 0.1, 0.05, 'sine'); },
    
    // Hover: Tom suave e sutil (Feedback tátil)
    hover() { this._tone(400, 300, 0.03, 0.05, 'triangle'); },
    
    // Erro/Bloqueio: Dente de serra grave
    error() { this._tone(150, 100, 0.15, 0.2, 'sawtooth'); },
    
    // Voltar/Cancelar: Tom descendente suave
    back()  { this._tone(300, 100, 0.1, 0.15, 'sine'); },

    // =========================================================
    // 2. FÍSICA DO CAVALEIRO NEGRO (MOVIMENTO & MATERIAIS)
    // =========================================================

    // Passo Pesado: Bumbo (Peso) + Ruído (Chão) + Chance de Armadura
    step() {
        const t = this.ctx.currentTime;
        
        // Camada 1: Impacto no solo (Grave)
        const osc = this.ctx.createOscillator();
        const g1 = this.ctx.createGain();
        osc.frequency.setValueAtTime(90, t);
        osc.frequency.exponentialRampToValueAtTime(20, t + 0.1);
        g1.gain.setValueAtTime(0.4, t);
        g1.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        osc.connect(g1); g1.connect(this.out);
        osc.start(t); osc.stop(t + 0.1);

        // Camada 2: Textura do chão (Terra/Pedra)
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 400; // Som abafado
        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(0.15, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        src.connect(filter); filter.connect(g2); g2.connect(this.out);
        src.start(t); src.stop(t + 0.15);

        // Camada 3: Armadura (50% de chance de soar ao andar)
        if(Math.random() > 0.5) this.armor(0.1);
    },

    // Armadura: Colisão de placas metálicas (Idle ou Andando)
    armor(vol = 0.25) {
        const t = this.ctx.currentTime;
        // Gera 2 a 3 tilintares rápidos
        const count = 1 + Math.floor(Math.random() * 2);
        for(let i=0; i<count; i++) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            const delay = Math.random() * 0.04;
            
            osc.type = 'triangle'; // Som metálico fosco
            // Frequências agudas aleatórias (800Hz - 1400Hz)
            osc.frequency.value = 80 + Math.random() * 600; 
            
            g.gain.setValueAtTime(0, t + delay);
            g.gain.linearRampToValueAtTime(vol, t + delay + 0.01); // Ataque
            g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.1); // Decay rápido
            
            osc.connect(g); g.connect(this.out);
            osc.start(t + delay); osc.stop(t + delay + 0.12);
        }
    },

    // Picareta/Mineração: Impacto agudo com ressonância (Pedra/Ferro)
    mine_rock() { // Alias: pickaxe
        const t = this.ctx.currentTime;
        
        // Impacto Físico (Batida)
        const oscImp = this.ctx.createOscillator();
        const gImp = this.ctx.createGain();
        oscImp.frequency.setValueAtTime(200, t);
        oscImp.frequency.exponentialRampToValueAtTime(50, t + 0.05);
        gImp.gain.setValueAtTime(0.4, t);
        gImp.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
        oscImp.connect(gImp); gImp.connect(this.out);
        oscImp.start(t); oscImp.stop(t + 0.05);

        // Ressonância Metálica (O "Pinnng!")
        const oscRing = this.ctx.createOscillator();
        const gRing = this.ctx.createGain();
        oscRing.type = 'sine';
        oscRing.frequency.setValueAtTime(1800 + Math.random()*200, t);
        gRing.gain.setValueAtTime(0.15, t);
        gRing.gain.exponentialRampToValueAtTime(0.001, t + 0.4); // Longo decay
        oscRing.connect(gRing); gRing.connect(this.out);
        oscRing.start(t); oscRing.stop(t + 0.5);
    },
    
    // Alias para compatibilidade
    pickaxe() { this.mine_rock(); },

    // Cortar Madeira: Som seco e oco ("Thwack")
    chop_wood() {
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        // Filtro Bandpass focado nos médios (som de madeira)
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(350, t);
        filter.Q.value = 1.0;

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.7, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.15);

        src.connect(filter); filter.connect(g); g.connect(this.out);
        src.start(t); src.stop(t + 0.2);
    },

    // Espada/Combate: Whoosh de ar cortante
    sword() {
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        
        // Filtro varre de grave para agudo rapidamente
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 1;
        filter.frequency.setValueAtTime(100, t);
        filter.frequency.linearRampToValueAtTime(2500, t + 0.15); 
        filter.frequency.linearRampToValueAtTime(100, t + 0.3);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.4, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
        
        src.connect(filter); filter.connect(g); g.connect(this.out);
        src.start(t); src.stop(t + 0.3);
    },
// ... (Continuação da Parte 1)

    // =========================================================
    // 3. SÍNTESE DE VOZ (HUMANO & MONSTRO)
    // =========================================================

    // Voz do Herói: Grunhidos de esforço ("Hmph", "Ragh")
  voice_grunt() {

},


    // Grito de Ataque: Mais alto e agudo
    voice_attack() {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(90, t);
        osc.frequency.exponentialRampToValueAtTime(140, t + 0.25); // Pitch sobe

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(300, t);
        filter.frequency.linearRampToValueAtTime(1500, t + 0.15); // Boca bem aberta

        g.gain.setValueAtTime(0.4, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.4);

        osc.connect(filter); filter.connect(g); g.connect(this.out);
        osc.start(t); osc.stop(t + 0.4);
    },

    // Monstro: Rosnado (Growl) - Idle
    growl() {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();

        // Som áspero e grave
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(60, t);
        osc.frequency.linearRampToValueAtTime(30, t + 0.6);
        
        // Tremolo para dar textura "gutural"
        const lfo = this.ctx.createOscillator();
        lfo.frequency.value = 15; // Velocidade da vibração
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 500; // Intensidade
        lfo.connect(osc.frequency);
        lfo.start(t); lfo.stop(t+0.6);

        g.gain.setValueAtTime(0.15, t);
        g.gain.linearRampToValueAtTime(0, t + 0.6);
        
        osc.connect(g); g.connect(this.out);
        osc.start(t); osc.stop(t + 0.6);
    },

    // Monstro: Mordida (Ataque rápido)
    bite() {
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.3, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.1); // Muito curto
        
        src.connect(g); g.connect(this.out);
        src.start(t); src.stop(t + 0.12);
    },

    // Monstro: Morte (Esmagamento + Squish)
    squish() { // Alias: death
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, t);
        filter.frequency.exponentialRampToValueAtTime(50, t + 0.4); // Filtro fecha (som molhado)
        
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.4, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
        
        src.connect(filter); filter.connect(g); g.connect(this.out);
        src.start(t); src.stop(t + 0.45);
    },
    
    // Alias de morte
    death() { this.squish(); },

    // =========================================================
    // 4. FEEDBACK DE JOGO (AMBIENTE)
    // =========================================================
    
    // Construção Completada / Spawn
    build() {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(110, t);
        osc.frequency.exponentialRampToValueAtTime(220, t + 0.2); // Sobe o tom
        g.gain.setValueAtTime(0.1, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(g); g.connect(this.out);
        osc.start(t); osc.stop(t + 0.3);
    },
    
    // Coletar Almas / Sucesso
    success() {
        this._tone(440, 880, 0.1, 0.2, 'sine');
    },

    // Explosão / Impacto Grande
    boom() {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.frequency.setValueAtTime(120, t);
        osc.frequency.exponentialRampToValueAtTime(10, t + 0.8); // Queda longa
        g.gain.setValueAtTime(0.6, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
        osc.connect(g); g.connect(this.out);
        osc.start(t); osc.stop(t + 0.85);
    },

    // --- FUNÇÃO AUXILIAR GENÉRICA ---
    _tone(f1, f2, vol, dur, type='sine') {
        const t = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = type; 
        o.frequency.setValueAtTime(f1, t);
        if(f1 !== f2) o.frequency.exponentialRampToValueAtTime(f2, t+dur);
        g.gain.setValueAtTime(vol, t); 
        g.gain.exponentialRampToValueAtTime(0.001, t+dur);
        o.connect(g); g.connect(this.out); 
        o.start(t); o.stop(t+dur);
    }
};