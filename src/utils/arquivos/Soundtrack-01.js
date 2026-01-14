// --- START OF FILE Soundtrack.js ---

/**
 * GameSoundtrack - Epic Dark Fantasy Orquestral (V6)
 * Estilo: Dark Souls / Skyrim / Ziggurath
 * Campo Harmônico: Sol Menor Harmônico (G - A - Bb - C - D - Eb - F# - G)
 */

window.GameSoundtrack = {
    ctx: null,
    masterGain: null,
    verbGain: null,
    isPlaying: false,
    timerID: null,
    currentMode: 'base', // 'base' ou 'refracao'
    
    // BPM Solene e Épico
    BPM: 48, 
    currentMeasure: 0,
    nextMeasureTime: 0,

    // Escala Sol Menor Harmônico (F# é a nota de tensão medieval)
    N: {
        'G1': 49.00, 'D2': 73.42, 'G2': 98.00, 'A2': 110.00, 'Bb2': 116.54,
        'C3': 130.81, 'D3': 146.83, 'Eb3': 155.56, 'F#3': 185.00, 'G3': 196.00,
        'A3': 220.00, 'Bb3': 233.08, 'C4': 261.63, 'D4': 293.66, 'Eb4': 311.13,
        'F#4': 369.99, 'G4': 392.00, 'A4': 440.00, 'Bb4': 466.16, 'C5': 523.25,
        'D5': 587.33, 'Eb5': 622.25, 'F#5': 739.99, 'G5': 783.99
    },

    // Inicialização robusta
    init() {
        if (this.ctx && this.ctx.state !== 'closed') return;

        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.6;
        this.masterGain.connect(this.ctx.destination);

        // Reverb Orquestral (Ambiente de Catedral/Castelo)
        this.verbGain = this.ctx.createGain();
        this.verbGain.gain.value = 0.5;
        
        const delay = this.ctx.createDelay();
        delay.delayTime.value = 0.9;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.4;

        this.verbGain.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(this.masterGain);
        
        console.log("Orquestra Dark Fantasy Inicializada.");
    },

    // Funções de gatilho
    play() { this.playBase(); },
    
    playBase() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.currentMode = 'base';
        if (!this.isPlaying) {
            this.isPlaying = true;
            this.currentMeasure = 0;
            this.nextMeasureTime = this.ctx.currentTime + 0.1;
            this.scheduler();
        }
    },

    playRefracao() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.currentMode = 'refracao';
        if (!this.isPlaying) {
            this.isPlaying = true;
            this.currentMeasure = 0;
            this.nextMeasureTime = this.ctx.currentTime + 0.1;
            this.scheduler();
        }
    },

    stop() {
        this.isPlaying = false;
        if (this.timerID) clearTimeout(this.timerID);
        if (this.masterGain) {
            this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
        }
    },

    scheduler() {
        if (!this.isPlaying) return;
        while (this.nextMeasureTime < this.ctx.currentTime + 0.1) {
            const beatDur = 60.0 / this.BPM;
            this.playMeasure(this.currentMeasure, this.nextMeasureTime, beatDur);
            this.nextMeasureTime += beatDur * 4;
            this.currentMeasure = (this.currentMeasure + 1) % 64;
        }
        this.timerID = setTimeout(() => this.scheduler(), 50);
    },

    playMeasure(m, t, b) {
        if (this.currentMode === 'base') {
            this.logic_EpicCombat(m, t, b);
        } else {
            this.logic_DarkExploration(m, t, b);
        }
    },

    // --- LÓGICA 1: BASE (ESTILO DARK SOULS / CHEFE ÉPICO) ---
    logic_EpicCombat(m, t, b) {
        // 1. Timpani (Bumbos de Pedal Pesados)
        this.drum(55, t, 0.8, 1.2); // Batida principal
        if (m % 2 === 1) this.drum(48, t + b * 2, 0.5, 0.8);

        // 2. Shinas (Pratos de Metal Distantes)
        if (m % 4 === 3) {
            this.synth(1200, t + b * 2, b * 4, 'sine', 0.04, 1.0, 5000);
        }

        // 3. Metais Majestosos (Brass de Escala Longa)
        if (m >= 2) {
            let p = m % 16;
            let cresc = 0.2 + (m / 100); // Crescida épica
            
            // Harmonias longas e poderosas
            if (p === 0) this.brass(this.N['G2'], t, b * 8, cresc);
            if (p === 0) this.brass(this.N['D3'], t, b * 8, cresc * 0.6);
            
            if (p === 8) this.brass(this.N['Bb3'], t, b * 4, cresc);
            if (p === 12) this.brass(this.N['F#3'], t, b * 4, cresc);
        }
    },

    // --- LÓGICA 2: REFRACAO (ESTILO SKYRIM / EXPLORAÇÃO SOMBRIA) ---
    logic_DarkExploration(m, t, b) {
        // 1. Cordas Graves (Cello em Staccato)
        const cello = (note, start) => this.synth(this.N[note], t + start * b, 0.5, 'sawtooth', 0.15, 0.05, 500);
        cello('G2', 0); 
        cello('G2', 1); 
        cello('Bb2', 2); 
        cello('A2', 3);

        // 2. Saltério Medieval (Dulcimer de Madeira)
        if (m % 2 === 1) {
            this.synth(this.N['D4'], t + b, b * 2, 'square', 0.08, 0.1, 1500);
            this.synth(this.N['G4'], t + b * 2.5, b, 'square', 0.05, 0.1, 1500);
        }

        // 3. Ambiência de Profundeza
        this.synth(this.N['G1'], t, b * 4, 'sine', 0.1, 1.5, 200);
    },

    // --- INSTRUMENTOS ORQUESTRADOS ---

    // Metais (Brass) - Som potente e majestoso
    brass(freq, time, dur, vol) {
        if (!freq || !isFinite(freq)) return;
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const f = this.ctx.createBiquadFilter();

        osc.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        osc2.frequency.setValueAtTime(freq * 1.005, time); // Detune orquestral

        f.type = 'lowpass';
        f.frequency.setValueAtTime(300, time);
        f.frequency.exponentialRampToValueAtTime(1200, time + 0.5); // Brilho de metal soprando
        f.frequency.exponentialRampToValueAtTime(500, time + dur);

        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(vol, time + 1.0); // Ataque solene
        g.gain.linearRampToValueAtTime(0, time + dur);

        osc.connect(f); osc2.connect(f); f.connect(g);
        g.connect(this.verbGain);
        osc.start(time); osc2.start(time);
        osc.stop(time + dur); osc2.stop(time + dur);
    },

    // Sintetizador genérico para cordas/leads
    synth(freq, time, dur, type, vol, attack, filterFreq = 1000) {
        if (!freq || !isFinite(freq)) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const f = this.ctx.createBiquadFilter();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, time);
        
        f.type = 'lowpass';
        f.frequency.value = filterFreq;

        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(vol, time + attack);
        g.gain.linearRampToValueAtTime(0, time + dur);

        osc.connect(f); f.connect(g);
        g.connect(this.verbGain);
        osc.start(time);
        osc.stop(time + dur);
    },

    // Timpani / Bumbo de Guerra
    drum(freq, time, vol, dur) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.frequency.setValueAtTime(freq, time);
        osc.frequency.exponentialRampToValueAtTime(0.01, time + dur);
        
        g.gain.setValueAtTime(vol, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);
        
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 150;

        osc.connect(f); f.connect(g);
        g.connect(this.masterGain);
        osc.start(time);
        osc.stop(time + dur);
    }
};

// --- END OF FILE Soundtrack.js ---