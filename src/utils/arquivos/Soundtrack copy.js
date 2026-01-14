window.GameSoundtrack = {
    ctx: null, masterGain: null, isPlaying: false, timerID: null,
    
    // Configurações Globais (Masterizadas)
    BPM: 56, 
    currentMeasure: 0, startTime: 0, nextMeasureTime: 0, totalMeasures: 32,

    // Frequências (D Menor)
    N: {
        'D2': 73.42, 'E2': 82.41, 'F2': 87.31, 'G2': 98.00, 'A2': 110.00,
        'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'Bb3': 233.08, 'C4': 261.63,
        'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'Bb4': 466.16,
        'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.00, 'Bb5': 932.33
    },

    init() {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.5;

        // AMBIÊNCIA (Reverb + Delay) - Nível de envio: 0.4
        const delay = this.ctx.createDelay();
        delay.delayTime.value = 0.8;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.5;
        const verbFilter = this.ctx.createBiquadFilter();
        verbFilter.type = 'lowpass'; verbFilter.frequency.value = 800;
        
        // FX Bus Gain
        const fxOut = this.ctx.createGain();
        fxOut.gain.value = 0.4;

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
        setTimeout(() => { this.masterGain.gain.value = 0.5; }, 3500);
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
        
        if (m !== 19) this.inst_DronePad(this.N['D2'], t, b * 4);

        if (m < 8) {
            this.phrase_MysticCello(t, b, m % 4);
            this.phrase_Arpeggios(t, b);
            if (m % 2 === 0) this.inst_DeepKick(t);
        } else if (m >= 8 && m < 16) {
            this.phrase_MysticCello(t, b, (m % 4) + 10);
            this.phrase_ChoirPad(t, b);
            this.inst_DeepKick(t); this.inst_DeepKick(t + 2.5*b); this.inst_RitualSnare(t + 2*b);
        } else if (m >= 16 && m < 20) {
            if (m === 16) this.inst_Bell(this.N['A4'], t);
            if (m === 18) this.inst_Bell(this.N['D4'], t);
        } else if (m >= 20 && m < 28) {
            this.phrase_EtherealSolo(t, b, m - 20);
            this.phrase_Arpeggios(t, b, 0.6);
        } else {
            this.phrase_MysticCello(t, b, m % 4);
            this.inst_DeepKick(t); this.inst_RitualSnare(t + 2*b);
        }
    },

    // FRASES (Inalteradas)
    phrase_MysticCello(t, b, v) {
        const play = (n, s, d) => this.inst_Cello(this.N[n], t + s*b, d*b);
        if (v === 0 || v === 2) { play('A3', 0, 1); play('G3', 1, 0.5); play('A3', 1.5, 0.5); play('F3', 2, 1); play('E3', 3, 1); } 
        else if (v === 1) { play('D3', 0, 1.5); play('F3', 1.5, 0.5); play('E3', 2, 2); }
        else if (v >= 10) { play('D4', 0, 1); play('Bb3', 1, 1); play('A3', 2, 1); play('G3', 3, 1); }
        else { play('F3', 0, 0.5); play('E3', 0.5, 0.5); play('D3', 1, 3); }
    },
    phrase_EtherealSolo(t, b, bar) {
        const play = (n, s, d) => this.inst_SpiritFlute(this.N[n], t + s*b, d*b);
        if (bar % 4 === 0) { play('A5', 0, 1); play('G5', 1, 0.5); play('F5', 1.5, 0.5); play('E5', 2, 2); }
        else if (bar % 4 === 1) { play('F5', 0, 1); play('G5', 1, 1); play('A5', 2, 2); }
        else if (bar % 4 === 2) { play('Bb5', 0, 0.5); play('A5', 0.5, 0.5); play('G5', 1, 0.5); play('F5', 1.5, 0.5); play('E5', 2, 2); }
        else { play('D5', 0, 4); }
    },
    phrase_Arpeggios(t, b, v=1.0) {
        this.inst_Pluck(this.N['D3'], t, v); this.inst_Pluck(this.N['F3'], t + 1*b, v);
        this.inst_Pluck(this.N['A3'], t + 2*b, v); this.inst_Pluck(this.N['E4'], t + 3*b, v);
    },
    phrase_ChoirPad(t, b) { this.inst_Choir(this.N['D3'], t, 4*b); this.inst_Choir(this.N['F3'], t, 4*b); },

    // INSTRUMENTOS MASTERIZADOS
    inst_Cello(f, t, d) {
        if(!f) return;
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain(); const fl = this.ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f;
        fl.type = 'lowpass'; 
        fl.frequency.setValueAtTime(650, t); // Master Tone
        fl.frequency.linearRampToValueAtTime(850, t + 0.5);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.1, t + 0.4); // Master Vol
        g.gain.setValueAtTime(0.1, t + d - 0.2);
        g.gain.linearRampToValueAtTime(0, t + d + 0.5);
        o.connect(fl); fl.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + d + 0.5);
    },
    inst_SpiritFlute(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain(); 
        const v = this.ctx.createOscillator(); const vg = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        v.frequency.value = 6; vg.gain.value = 8; // Master Vib
        v.connect(vg); vg.connect(o.frequency);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.25, t + 0.5); // Master Vol
        g.gain.linearRampToValueAtTime(0, t + d + 1.0);
        o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + d + 1); v.start(t); v.stop(t + d + 1);
    },
    inst_Choir(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain(); const fl = this.ctx.createBiquadFilter();
        o.type = 'triangle'; o.frequency.value = f;
        fl.type = 'bandpass'; fl.frequency.value = 400; fl.Q.value = 1;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.21, t + 1.0); // Master Vol
        g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(fl); fl.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + d);
    },
    inst_DronePad(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain(); const fl = this.ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f;
        fl.type = 'lowpass'; fl.frequency.value = 120; // Master Tone
        g.gain.setValueAtTime(0.37, t); // Master Vol
        g.gain.linearRampToValueAtTime(0.37, t + d - 0.1);
        g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(fl); fl.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + d);
    },
    inst_DeepKick(t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.frequency.setValueAtTime(100, t); o.frequency.exponentialRampToValueAtTime(0.01, t + 0.8);
        g.gain.setValueAtTime(0.8, t); // Master Vol
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.8);
        o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + 0.8);
    },
    inst_RitualSnare(t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain(); const fl = this.ctx.createBiquadFilter();
        o.type = 'square'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(100, t + 0.1);
        g.gain.setValueAtTime(0.2, t); // Master Vol
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
        fl.type = 'lowpass'; fl.frequency.value = 600;
        o.connect(fl); fl.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + 0.4);
    },
    inst_Pluck(f, t, v) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.2 * v, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + 2.0);
        o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + 2.0);
    },
    inst_Bell(f, t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 3.0);
        const m = this.ctx.createOscillator(); const mg = this.ctx.createGain();
        m.frequency.value = f * 2.5; mg.gain.value = f * 0.5;
        m.connect(mg); mg.connect(o.frequency);
        o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + 3.5); m.start(t); m.stop(t + 3.5);
    }
};