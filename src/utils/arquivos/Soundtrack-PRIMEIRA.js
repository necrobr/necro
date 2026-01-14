// src/systems/Soundtrack.js
// Version: 1.0 (The Necromancer Symphony)
// Descrição: Trilha sonora completa composta via código.
// Estilo: Dark Fantasy / Dungeon Synth / Atmospheric.

window.GameSoundtrack = {
    ctx: null,
    masterGain: null,
    isPlaying: false,
    timerID: null,
    
    // Configurações da Música
    BPM: 110,
    measures: 0,
    startTime: 0,

    // Tabela de Frequências (Para facilitar a composição)
    Notes: {
        'E2': 82.41,  'F2': 87.31,  'G2': 98.00,  'A2': 110.00, 'B2': 123.47,
        'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94,
        'C4': 261.63, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63, 'F#4': 369.99, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88
    },

    init() {
        // Usa o mesmo contexto do AudioSystem se disponível, ou cria um novo
        const AC = window.AudioContext || window.webkitAudioContext;
        if (window.AudioSystem && window.AudioSystem.ctx) {
            this.ctx = window.AudioSystem.ctx;
        } else {
            this.ctx = new AC();
        }

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.4; // Volume geral da trilha
        this.masterGain.connect(this.ctx.destination);
    },

    play() {
        if (this.isPlaying) return;
        if (!this.ctx) this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        this.isPlaying = true;
        this.startTime = this.ctx.currentTime;
        this.measures = 0;

        console.log("[Soundtrack] Iniciando Sinfonia do Vazio...");
        this.scheduleNextMeasure();
    },

    stop() {
        this.isPlaying = false;
        if (this.timerID) clearTimeout(this.timerID);
        // Fade out rápido
        this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1);
        setTimeout(() => { 
            this.masterGain.gain.value = 0.4; 
        }, 1500);
    },

    // =========================================================================
    // 1. O COMPOSITOR (Sequenciador)
    // =========================================================================
    
    scheduleNextMeasure() {
        if (!this.isPlaying) return;

        const secondsPerBeat = 60.0 / this.BPM;
        const measureDuration = secondsPerBeat * 4; // Compasso 4/4
        const time = this.startTime + (this.measures * measureDuration);
        
        // Loop da música a cada 32 compassos
        const m = this.measures % 32;

        // --- ARQUITETURA DA MÚSICA ---
        
        // 1. DRONE ETEREO (Fundo constante)
        // Toca acordes longos a cada 4 compassos
        if (m % 4 === 0) {
            let root = 'E2';
            if (m >= 16 && m < 24) root = 'C3'; // Mudança para C na parte B
            
            this.inst_EtherealPad(this.Notes[root], time, measureDuration * 4);
            this.inst_EtherealPad(this.Notes[root] * 1.5, time, measureDuration * 4); // Quinta
        }

        // 2. DARK PLUCK (O Riff da Tablatura)
        // Entra no compasso 4 e fica até o fim
        if (m >= 4) {
            // Padrão A: E -> G -> A -> G (Estilo Dungeon)
            const pattern = [
                {n:'E3', t:0}, {n:'E3', t:0.5}, {n:'G3', t:1.5}, {n:'E3', t:2.0}, 
                {n:'A3', t:2.5}, {n:'G3', t:3.0}, {n:'E3', t:3.5}
            ];
            
            // Variação B (Cromatismo da Tablatura) nos compassos 8, 16, 24...
            const patternChromatic = [
                {n:'E3', t:0}, {n:'D#3', t:1.0}, {n:'D3', t:2.0}, {n:'B2', t:3.0} 
            ];

            const currentPat = (m % 4 === 3) ? patternChromatic : pattern;

            currentPat.forEach(note => {
                this.inst_DarkPluck(this.Notes[note.n], time + (note.t * secondsPerBeat));
            });
        }

        // 3. DUNGEON LEAD (Melodia Principal - Flauta/Synth)
        // Entra no compasso 8
        if (m >= 8 && m < 24) {
            // Melodia lenta e triste
            if (m % 8 === 0) {
                this.inst_DungeonLead(this.Notes['B3'], time, 2 * secondsPerBeat);
                this.inst_DungeonLead(this.Notes['C4'], time + 2 * secondsPerBeat, 2 * secondsPerBeat);
            }
            if (m % 8 === 1) {
                this.inst_DungeonLead(this.Notes['B3'], time, 4 * secondsPerBeat);
            }
            if (m % 8 === 2) {
                this.inst_DungeonLead(this.Notes['G3'], time, 1.5 * secondsPerBeat);
                this.inst_DungeonLead(this.Notes['A3'], time + 1.5 * secondsPerBeat, 1 * secondsPerBeat);
                this.inst_DungeonLead(this.Notes['F#3'], time + 2.5 * secondsPerBeat, 1.5 * secondsPerBeat);
            }
        }

        // 4. DOOM BASS & DRUMS (Parte Pesada)
        // Entra no compasso 16 (Climax)
        if (m >= 16) {
            // Baixo marcando a tônica
            this.inst_DoomBass(this.Notes['E2'], time);
            this.inst_DoomBass(this.Notes['E2'], time + 2 * secondsPerBeat);

            // Percussão Lenta (Dungeon Style)
            this.inst_DungeonKick(time);
            this.inst_DungeonSnare(time + 2 * secondsPerBeat);
            // Hihats
            for(let i=0; i<4; i++) this.inst_DungeonHat(time + i * secondsPerBeat);
        }

        // Agendamento do próximo compasso
        const nextMeasureTime = (time + measureDuration) - this.ctx.currentTime;
        this.timerID = setTimeout(() => {
            this.measures++;
            this.scheduleNextMeasure();
        }, nextMeasureTime * 1000);
    },

    // =========================================================================
    // 2. OS INSTRUMENTOS
    // =========================================================================

    // ---------------------------------------------------------
    // INSTRUMENTO 1: ETHEREAL PAD (Atmosfera Gelada)
    // ---------------------------------------------------------
    inst_EtherealPad(freq, time, duration) {
        if (!freq) return;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        // Duas ondas triangulares levemente desafinadas para efeito "Chorus"
        osc1.type = 'triangle';
        osc1.frequency.value = freq;
        
        osc2.type = 'triangle';
        osc2.frequency.value = freq;
        osc2.detune.value = 8; // Centésimos de semitom

        // Filtro Lowpass abrindo lentamente
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(200, time);
        filter.frequency.linearRampToValueAtTime(800, time + (duration / 2));
        filter.frequency.linearRampToValueAtTime(200, time + duration);

        // Envelope Suave (Pad)
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.15, time + 2.0); // Ataque lento (2s)
        gain.gain.setValueAtTime(0.15, time + duration - 2.0);
        gain.gain.linearRampToValueAtTime(0, time + duration); // Release lento

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc1.start(time); osc1.stop(time + duration);
        osc2.start(time); osc2.stop(time + duration);
    },

    // ---------------------------------------------------------
    // INSTRUMENTO 2: DARK PLUCK (A Guitarra/Cítara Sombria)
    // ---------------------------------------------------------
    inst_DarkPluck(freq, time) {
        if (!freq) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        // Sawtooth para harmonicos ricos (timbre de corda metálica)
        osc.type = 'sawtooth';
        osc.frequency.value = freq;

        // Filtro percussivo (Lowpass com envelope rápido)
        filter.type = 'lowpass';
        filter.Q.value = 5; // Ressonância metálica
        filter.frequency.setValueAtTime(200, time);
        filter.frequency.exponentialRampToValueAtTime(2000, time + 0.02); // Ataque
        filter.frequency.exponentialRampToValueAtTime(500, time + 0.5);   // Decay

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.2, time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 1.0); // Som curto

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(time);
        osc.stop(time + 1.2);
    },

    // ---------------------------------------------------------
    // INSTRUMENTO 3: DUNGEON LEAD (Synth Medieval)
    // ---------------------------------------------------------
    inst_DungeonLead(freq, time, duration) {
        if (!freq) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const vibrato = this.ctx.createOscillator();
        const vGain = this.ctx.createGain();

        // Onda Quadrada (Som clássico de dungeon 8-bit/16-bit)
        osc.type = 'square';
        osc.frequency.value = freq;

        // Vibrato
        vibrato.frequency.value = 5; // 5Hz
        vGain.gain.value = 4; // Profundidade do vibrato
        vibrato.connect(vGain);
        vGain.connect(osc.frequency);

        // Envelope
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.12, time + 0.1);
        gain.gain.setValueAtTime(0.12, time + duration - 0.1);
        gain.gain.linearRampToValueAtTime(0, time + duration);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(time); osc.stop(time + duration);
        vibrato.start(time); vibrato.stop(time + duration);
    },

    // ---------------------------------------------------------
    // INSTRUMENTO 4: DOOM BASS (Baixo Pesado)
    // ---------------------------------------------------------
    inst_DoomBass(freq, time) {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc1.type = 'sawtooth';
        osc1.frequency.value = freq;
        
        osc2.type = 'square';
        osc2.frequency.value = freq / 2; // Sub-bass

        // Filtro bem fechado para ser "pesado" e não irritante
        filter.type = 'lowpass';
        filter.frequency.value = 150;

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.5, time + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 1.5);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc1.start(time); osc1.stop(time + 1.6);
        osc2.start(time); osc2.stop(time + 1.6);
    },

    // ---------------------------------------------------------
    // PERCUSSÃO (Drums)
    // ---------------------------------------------------------
    inst_DungeonKick(time) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(100, time);
        osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
        gain.gain.setValueAtTime(0.8, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(time); osc.stop(time + 0.6);
    },

    inst_DungeonSnare(time) {
        const noiseBuffer = window.SFXLibrary ? window.SFXLibrary.noiseBuffer : null;
        if(!noiseBuffer) return;

        const src = this.ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 800;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.4, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
        
        src.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
        src.start(time); src.stop(time + 0.3);
    },

    inst_DungeonHat(time) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square'; // Metalico
        osc.frequency.value = 8000;
        gain.gain.setValueAtTime(0.05, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
        osc.connect(gain); gain.connect(this.masterGain);
        osc.start(time); osc.stop(time + 0.1);
    }
};