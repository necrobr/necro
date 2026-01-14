// --- START OF FILE Soundtrack.js ---

window.GameSoundtrack = {
    ctx: null, masterGain: null, isPlaying: false, timerID: null,
    
    // [MODIFICADO] BPM mais lento para tensão
    BPM: 48, 
    currentMeasure: 0, startTime: 0, nextMeasureTime: 0, totalMeasures: 32,

    // Frequências (D Menor + Trítono G# para dissonância macabra)
    N: {
        'D1': 36.71, 'E1': 41.20, // Graves profundos
        'D2': 73.42, 'E2': 82.41, 'F2': 87.31, 'G2': 98.00, 'G#2': 103.83, 'A2': 110.00,
        'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00, 'Bb3': 233.08, 'C4': 261.63,
        'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G#4': 415.30, 'A4': 440.00,
        'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'A5': 880.00
    },

    init() {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.6; // Leve aumento no ganho geral

        // [MODIFICADO] FX Bus: Reverb muito mais longo e sombrio
        const delay = this.ctx.createDelay();
        delay.delayTime.value = 0.9; // Delay longo
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.7; // Muito feedback (eco infinito)
        const verbFilter = this.ctx.createBiquadFilter();
        verbFilter.type = 'lowpass'; verbFilter.frequency.value = 600; // Abafado
        
        const fxOut = this.ctx.createGain();
        fxOut.gain.value = 0.5;

        this.masterGain.connect(this.ctx.destination);
        this.masterGain.connect(delay);
        delay.connect(verbFilter); verbFilter.connect(feedback); feedback.connect(delay);
        delay.connect(fxOut); fxOut.connect(this.ctx.destination);
    },

    play() {
        if (this.isPlaying) return;
        if (!this.ctx) this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.isPlaying = true;
        this.currentMeasure = 0;
        this.nextMeasureTime = this.ctx.currentTime + 0.1;
        this.scheduler();
    },

    stop() {
        this.isPlaying = false;
        if(this.timerID) clearTimeout(this.timerID);
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 3);
        setTimeout(() => { this.masterGain.gain.value = 0.6; }, 3500);
    },

    scheduler() {
        if (!this.isPlaying) return;
        while (this.nextMeasureTime < this.ctx.currentTime + 0.1) {
            this.playMeasure(this.currentMeasure);
            const secondsPerBeat = 60.0 / this.BPM;
            this.nextMeasureTime += secondsPerBeat * 4;
            this.currentMeasure++;
            if (this.currentMeasure >= this.totalMeasures) this.currentMeasure = 0;
        }
        this.timerID = setTimeout(() => this.scheduler(), 50);
    },

    // [NOVA COMPOSIÇÃO] Noturna e Macabra
    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;
        
        // 1. Drone de Fundo (Constante e assustador)
        // Alterna entre D1 (Grave) e G#1 (Dissonante) a cada 8 compassos
        const droneNote = (m % 16 < 8) ? this.N['D1'] : this.N['G#2']; 
        this.inst_DarkDrone(droneNote, t, b * 4);

        // 2. Batimento Cardíaco (Kick abafado)
        // Tum... Tum... (Ritmo de coração)
        this.inst_Heartbeat(t);
        this.inst_Heartbeat(t + 0.75); // Batida secundária rápida

        // 3. Atmosfera Aleatória (Vento/Ruído)
        if (Math.random() > 0.6) this.inst_WindNoise(t, b*4);

        // 4. Frases Melódicas
        if (m < 8) {
            // Introdução silenciosa, apenas sinos distantes e errados
            if (m % 2 === 0) this.inst_DiscordantBell(this.N['G#4'], t + 2*b);
        } 
        else if (m >= 8 && m < 16) {
            // Tensão crescente
            this.phrase_HorrorPiano(t, b, m % 4);
        } 
        else if (m >= 16 && m < 24) {
            // Clímax do medo (Violoncelo grave e distorcido)
            this.phrase_DarkCello(t, b, m % 4);
            // Sinos tocando aleatoriamente
            if (Math.random() > 0.5) this.inst_DiscordantBell(this.N['D5'], t + (Math.random()*3)*b);
        } 
        else {
            // Resolução não resolvida (Volta ao silêncio inquietante)
            if (m % 4 === 0) this.inst_GhostPad(this.N['D3'], t, 4*b);
        }
    },

    // --- FRASES MUSICAIS MACABRAS ---
    
    phrase_HorrorPiano(t, b, v) {
        // Notas agudas, espaçadas e tristes
        const play = (n, s) => this.inst_Piano(this.N[n], t + s*b);
        if (v === 0) { play('A4', 0); play('G#4', 1.5); } // Intervalo de semitom (Tensão)
        if (v === 1) { play('F4', 0); play('E4', 2); }
        if (v === 2) { play('D4', 0); play('G#3', 1); play('A3', 3); } // O Trítono aparece aqui
    },

    phrase_DarkCello(t, b, v) {
        // Melodia lenta e grave
        const play = (n, s, d) => this.inst_Cello(this.N[n], t + s*b, d*b);
        if (v === 0) { play('D2', 0, 4); }
        if (v === 1) { play('C#2', 0, 3); play('D2', 3, 1); } // C# em D menor cria muita tensão
        if (v === 2) { play('Bb3', 0, 2); play('A3', 2, 2); }
        if (v === 3) { play('G#2', 0, 4); } // Nota do diabo sustentada
    },

    // --- INSTRUMENTOS (SOUND DESIGN) ---

    // Drone Profundo e Oscilante
    inst_DarkDrone(f, t, d) {
        if(!f) return;
        const o = this.ctx.createOscillator(); 
        const g = this.ctx.createGain(); 
        const fl = this.ctx.createBiquadFilter();
        
        // Dois osciladores desafinados para efeito "Chorus" assustador
        const o2 = this.ctx.createOscillator();
        
        o.type = 'sawtooth'; o.frequency.value = f;
        o2.type = 'triangle'; o2.frequency.value = f * 1.01; // Leve desafinação

        fl.type = 'lowpass'; 
        fl.frequency.setValueAtTime(80, t);
        fl.frequency.linearRampToValueAtTime(120, t + d); // O filtro abre devagar (respiração)

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.4, t + 1);
        g.gain.linearRampToValueAtTime(0, t + d);

        o.connect(fl); o2.connect(fl);
        fl.connect(g); g.connect(this.masterGain);
        o.start(t); o2.start(t); 
        o.stop(t + d); o2.stop(t + d);
    },

    // Piano Frio e Agudo
    inst_Piano(f, t) {
        if(!f) return;
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.15, t + 0.05); // Ataque suave
        g.gain.exponentialRampToValueAtTime(0.001, t + 3.0); // Cauda longa
        o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + 3.0);
    },

    // Sino Dissonante (Inarmônico)
    inst_DiscordantBell(f, t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        
        // Modulador de anel para criar som metálico/estranho
        const mod = this.ctx.createOscillator();
        const modG = this.ctx.createGain();
        mod.frequency.value = f * 1.43; // Relação não-inteira gera dissonância
        modG.gain.value = 500;
        
        mod.connect(modG); modG.connect(o.frequency);

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.1, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 4.0);

        o.connect(g); g.connect(this.masterGain);
        o.start(t); o.stop(t + 4.0);
        mod.start(t); mod.stop(t + 4.0);
    },

    // Violoncelo Áspero
    inst_Cello(f, t, d) {
        if(!f) return;
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        
        // Tremolo Lento
        const lfo = this.ctx.createOscillator();
        lfo.frequency.value = 4; 
        const lfoG = this.ctx.createGain();
        lfoG.gain.value = 5;
        lfo.connect(lfoG); lfoG.connect(o.frequency);

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.15, t + 0.5);
        g.gain.linearRampToValueAtTime(0, t + d);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 400;

        o.connect(filter); filter.connect(g); g.connect(this.masterGain);
        o.start(t); o.stop(t + d); lfo.start(t); lfo.stop(t+d);
    },

    // Batida de Coração
    inst_Heartbeat(t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.frequency.setValueAtTime(60, t); 
        o.frequency.exponentialRampToValueAtTime(30, t + 0.1);
        g.gain.setValueAtTime(0.6, t); 
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(g); g.connect(this.masterGain); 
        o.start(t); o.stop(t + 0.25);
    },

    // Ruído de Vento Espectral
    inst_WindNoise(t, d) {
        const bufferSize = this.ctx.sampleRate * 2; // 2 segundos
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(200, t);
        filter.frequency.linearRampToValueAtTime(600, t + d); // Vento uivando
        
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.05, t + d/2);
        g.gain.linearRampToValueAtTime(0, t + d);

        noise.connect(filter); filter.connect(g); g.connect(this.masterGain);
        noise.start(t); noise.stop(t + d);
    },

    // Pad Fantasma (Senoide pura com muito reverb)
    inst_GhostPad(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.1, t + 2);
        g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + d);
    }
};