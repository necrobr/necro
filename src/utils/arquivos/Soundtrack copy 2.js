
window.CriseydeSoundtrack = {
    ctx: null, masterGain: null, isPlaying: false, timerID: null,
    
    // Configurações: BPM mais lento para Dungeon Synth (atmosférico)
    BPM: 48, 
    currentMeasure: 0, startTime: 0, nextMeasureTime: 0, totalMeasures: 32,

    // Frequências (E Menor / Frígio para Dark Fantasy)
    N: {
        'E2': 82.41, 'F2': 87.31, 'G2': 98.00, 'A2': 110.00, 'B2': 123.47,
        'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94, 'C4': 261.63, 'D4': 293.66,
        'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88, 'C5': 523.25,
        'E5': 659.25, 'G5': 783.99, 'A5': 880.00, 'B5': 987.77
    },

    init() {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.4;

        // EFEITO DE MASMORRA (Reverb Longo e Escuro)
        const delay = this.ctx.createDelay();
        delay.delayTime.value = 0.6;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.6;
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
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 1);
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

    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;
        
        // Camada Base: Pad de Órgão Arruinado
        if (m % 8 < 4) this.inst_CathedralPad(this.N['E2'], t, b * 4);
        else this.inst_CathedralPad(this.N['F2'], t, b * 4);

        // Estrutura Narrativa (Lamento de Criseyde)
        if (m < 8) {
            // Introdução: Apenas atmosfera e um sino distante
            if (m % 4 === 0) this.inst_AbyssalDrum(t);
            if (m % 4 === 2) this.inst_HauntedBell(this.N['B4'], t);
        } else if (m >= 8 && m < 16) {
            // Melodia de Flauta Melancólica
            this.phrase_GhostlyFlute(t, b, m % 4);
            this.inst_AbyssalDrum(t);
        } else if (m >= 16 && m < 24) {
            // Clímax: Percussão ritual e coral baixo
            this.phrase_GhostlyFlute(t, b, (m % 4) + 4);
            this.inst_AbyssalDrum(t);
            this.inst_AbyssalDrum(t + b*2);
            this.inst_CathedralPad(this.N['E3'], t, b * 4, 0.1);
        } else {
            // Outro: O som some na escuridão
            this.inst_HauntedBell(this.N['E4'], t + b*2);
            if (m === 31) this.inst_AbyssalDrum(t);
        }
    },

    // FRASES
    phrase_GhostlyFlute(t, b, v) {
        const play = (n, s, d) => this.inst_AncientFlute(this.N[n], t + s*b, d*b);
        if (v === 0) { play('E4', 0, 2); play('G4', 2, 1); play('F4', 3, 1); }
        else if (v === 1) { play('E4', 0, 4); }
        else if (v === 2) { play('B4', 0, 2); play('C5', 2, 1); play('B4', 3, 1); }
        else if (v === 3) { play('A4', 0, 1); play('G4', 1, 1); play('F4', 2, 2); }
        // Variação Clímax
        else if (v === 4) { play('E5', 0, 2); play('G5', 2, 2); }
        else { play('F4', 0, 4); }
    },

    // INSTRUMENTOS CUSTOMIZADOS (Dungeon Synth Style)
    inst_CathedralPad(f, t, d, vol = 0.15) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const fl = this.ctx.createBiquadFilter();
        
        o.type = 'sawtooth'; // Som rico mas filtrado
        o.frequency.value = f;
        
        fl.type = 'lowpass';
        fl.frequency.setValueAtTime(200, t);
        fl.frequency.exponentialRampToValueAtTime(400, t + d/2);

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 1);
        g.gain.setValueAtTime(vol, t + d - 1);
        g.gain.linearRampToValueAtTime(0, t + d);

        o.connect(fl); fl.connect(g); g.connect(this.masterGain);
        o.start(t); o.stop(t + d);
    },

    inst_AncientFlute(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const noise = this.ctx.createOscillator(); // Adiciona um sopro "sujo"
        const noiseG = this.ctx.createGain();

        o.type = 'triangle';
        o.frequency.value = f;

        // Vibrato lento
        const v = this.ctx.createOscillator();
        const vg = this.ctx.createGain();
        v.frequency.value = 4; vg.gain.value = 5;
        v.connect(vg); vg.connect(o.frequency);

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.4);
        g.gain.exponentialRampToValueAtTime(0.001, t + d + 1);

        o.connect(g); g.connect(this.masterGain);
        o.start(t); o.stop(t + d + 1);
        v.start(t); v.stop(t + d + 1);
    },

    inst_AbyssalDrum(t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.frequency.setValueAtTime(80, t);
        o.frequency.exponentialRampToValueAtTime(0.01, t + 1.5);
        
        g.gain.setValueAtTime(0.6, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);

        o.connect(g); g.connect(this.masterGain);
        o.start(t); o.stop(t + 1.5);
    },

    inst_HauntedBell(f, t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        
        // Modulador para som metálico inarmônico
        const m = this.ctx.createOscillator();
        const mg = this.ctx.createGain();
        m.frequency.value = f * 1.618; // Proporção áurea para dissonância
        mg.gain.value = f * 0.5;
        
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.15, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 4);

        m.connect(mg); mg.connect(o.frequency);
        o.connect(g); g.connect(this.masterGain);
        o.start(t); o.stop(t + 4); m.start(t); m.stop(t + 4);
    }
};

// Para tocar no console: CriseydeSoundtrack.play();