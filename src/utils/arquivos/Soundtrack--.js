window.GameSoundtrack = {
    ctx: null, masterGain: null, analyser: null, isPlaying: false, timerID: null,
    BPM: 52, // Mais lento, para dar peso e mistério
    currentMeasure: 0, nextMeasureTime: 0, totalMeasures: 32,
    
    // Frequências para uma Bruxa (D Menor / Dórico / Tons Sombrios)
    N: {
        'D2': 73.42, 'A2': 110.00, 'D3': 146.83, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94, 'C4': 261.63,
        'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88, 'C5': 523.25,
        'D5': 587.33, 'F5': 698.46, 'G#5': 830.61, 'A5': 880.00 // G#5 para tensão "amaldiçoada"
    },

    // Progressão: Dm -> G/D (Dórico) -> Bb -> A (Ciganos/Bruxaria)
    chords: [
        ['D2', 'F3', 'A3'], ['D2', 'G3', 'B3'], ['Bb2', 'D4', 'F4'], ['A2', 'C#4', 'E4']
    ],

    init() {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.5;

        // Efeito de Reverb/Eco "Caverna da Bruxa"
        const delay = this.ctx.createDelay();
        delay.delayTime.value = 0.6;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.4;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 900;

        this.masterGain.connect(this.ctx.destination);
        this.masterGain.connect(delay);
        delay.connect(filter); filter.connect(feedback); feedback.connect(delay);
        delay.connect(this.ctx.destination);
    },

    // --- INSTRUMENTOS TEMÁTICOS DA BRUXA ---

    // 1. O Caldeirão (Drone grave e instável)
    inst_Cauldron(f, t, d) {
        if (!f) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const lfo = this.ctx.createOscillator();
        const lfoG = this.ctx.createGain();

        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, t);
        
        // LFO para fazer o som "tremer" como fogo
        lfo.frequency.value = 0.5;
        lfoG.gain.value = 5;
        lfo.connect(lfoG); lfoG.connect(o.frequency);

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.08, t + 1);
        g.gain.setValueAtTime(0.08, t + d - 1);
        g.gain.linearRampToValueAtTime(0, t + d);

        o.connect(g).connect(this.masterGain);
        o.start(t); o.stop(t + d); lfo.start(t);
    },

    // 2. Flauta de Ossos (Melodia espectral)
    inst_BoneFlute(f, t, d, vol=0.15) {
        if (!f) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const noise = this.ctx.createBufferSource(); // Sopro de vento
        
        o.type = 'sine';
        o.frequency.setValueAtTime(f, t);
        // Vibrato de "medo"
        const vib = this.ctx.createOscillator();
        const vibG = this.ctx.createGain();
        vib.frequency.value = 4.5; vibG.gain.value = f * 0.03;
        vib.connect(vibG); vibG.connect(o.frequency);

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.2);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);

        o.connect(g).connect(this.masterGain);
        o.start(t); o.stop(t + d); vib.start(t);
    },

    // 3. Batida Ritual (Tambor de pele seco)
    inst_RitualDrum(t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.frequency.setValueAtTime(80, t);
        o.frequency.exponentialRampToValueAtTime(0.01, t + 0.5);
        g.gain.setValueAtTime(0.6, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
        o.connect(g).connect(this.masterGain);
        o.start(t); o.stop(t + 0.5);
    },

    // 4. Sinos de Prata (Avisos do destino)
    inst_SilverBell(f, t) {
        if (!f) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f * 2, t);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.1, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 4);
        o.connect(g).connect(this.masterGain);
        o.start(t); o.stop(t + 4.1);
    },

    play() {
        if (this.isPlaying) return;
        if (!this.ctx) this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.isPlaying = true;
        this.nextMeasureTime = this.ctx.currentTime + 0.1;
        this.scheduler();
    },

    scheduler() {
        if (!this.isPlaying) return;
        while (this.nextMeasureTime < this.ctx.currentTime + 0.1) {
            this.playMeasure(this.currentMeasure);
            const b = 60.0 / this.BPM;
            this.nextMeasureTime += b * 4;
            this.currentMeasure = (this.currentMeasure + 1) % this.totalMeasures;
        }
        this.timerID = setTimeout(() => this.scheduler(), 50);
    },

    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;
        const chord = this.chords[Math.floor(m / 4) % this.chords.length];

        // Camada 1: O Caldeirão (Sempre no fundo)
        this.inst_Cauldron(this.N[chord[0]], t, b * 4.2);
        
        // Camada 2: Ritmo Ritual (Entra após o compasso 4)
        if (m >= 4) {
            this.inst_RitualDrum(t);
            if (m % 2 === 0) this.inst_RitualDrum(t + 3 * b);
        }

        // Camada 3: Melodia da Bruxa (Inspirada e Aleatória)
        if (m % 2 === 0) {
            const melody = ['D5', 'F5', 'A5', 'G#5', 'F5', 'D5'];
            melody.forEach((note, i) => {
                if (Math.random() > 0.4) {
                    this.inst_BoneFlute(this.N[note], t + i * 0.7 * b, b * 1.5, 0.1);
                }
            });
        }

        // Camada 4: Sinos (Apenas em momentos específicos para clima)
        if (m % 8 === 0) this.inst_SilverBell(this.N['A4'], t + b);
        if (m % 8 === 4) this.inst_SilverBell(this.N['D5'], t + 3 * b);
    },

    stop() {
        this.isPlaying = false;
        if(this.timerID) clearTimeout(this.timerID);
        this.masterGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 2);
    }
};