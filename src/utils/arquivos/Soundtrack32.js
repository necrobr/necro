// src/systems/Soundtrack.js
// Version: 2.0 (The Tablature Necromancy)
// Descrição: Trilha sonora Dark Fantasy baseada nas partituras fornecidas.
// Duração do Loop: ~1m 30s
// BPM: 95 (Lento e Misterioso)

window.GameSoundtrack = {
    ctx: null,
    masterGain: null,
    isPlaying: false,
    timerID: null,
    
    // Configurações da Música
    BPM: 95,
    measures: 0,
    startTime: 0,
    lookahead: 0.1, 
    nextNoteTime: 0.0,
    queue: [],

    // Frequências Estendidas (Abrangendo as oitavas da Guitarra/Baixo)
    Notes: {
        'C2': 65.41, 'C#2': 69.30, 'D2': 73.42, 'D#2': 77.78, 'E2': 82.41, 'F2': 87.31, 'F#2': 92.50, 'G2': 98.00, 'G#2': 103.83, 'A2': 110.00, 'A#2': 116.54, 'B2': 123.47,
        'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'D#3': 155.56, 'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00, 'A#3': 233.08, 'B3': 246.94,
        'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
        'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F#5': 739.99
    },

    init() {
        const AC = window.AudioContext || window.webkitAudioContext;
        // Tenta reusar contexto ou cria novo
        if (window.AudioSystem && window.AudioSystem.ctx) {
            this.ctx = window.AudioSystem.ctx;
        } else {
            this.ctx = new AC();
        }

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.5;
        
        // Compressor para "colar" os instrumentos e evitar distorção digital
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -24;
        compressor.knee.value = 30;
        compressor.ratio.value = 12;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.25;

        this.masterGain.connect(compressor);
        compressor.connect(this.ctx.destination);
    },

    play() {
        if (this.isPlaying) return;
        if (!this.ctx) this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        this.isPlaying = true;
        this.measures = 0;
        this.nextNoteTime = this.ctx.currentTime + 0.1;

        console.log("[Soundtrack] Iniciando Tema Dark Fantasy ...");
        this.scheduler();
    },

    stop() {
        this.isPlaying = false;
        if (this.timerID) clearTimeout(this.timerID);
        // Fade out
        const curr = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(curr);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, curr);
        this.masterGain.gain.linearRampToValueAtTime(0, curr + 2);
        
        setTimeout(() => { 
            this.masterGain.gain.value = 0.5; 
        }, 2500);
    },

    // =========================================================================
    // 1. O MAESTRO (Loop Principal)
    // =========================================================================
    
    scheduler() {
        if (!this.isPlaying) return;

        // Enquanto houver notas para tocar nos próximos instantes, agende-as
        while (this.nextNoteTime < this.ctx.currentTime + this.lookahead) {
            this.scheduleMeasure();
            this.nextMeasure();
        }

        this.timerID = setTimeout(() => this.scheduler(), 25);
    },

    nextMeasure() {
        const secondsPerBeat = 60.0 / this.BPM;
        this.nextNoteTime += secondsPerBeat * 4; // 4/4 time signature
        this.measures++;
    },

    scheduleMeasure() {
        const m = this.measures; // Compasso atual (0, 1, 2...)
        const time = this.nextNoteTime;
        const beat = 60.0 / this.BPM;

        // Estrutura da Música (Total ~34 compassos para 1m30s)
        // 0-3: Intro (Pad Atmosférico)
        // 4-11: Parte A (Arpejos Dedilhados - Baseado nas Imagens 1 e 3)
        // 12-19: Parte B (Arpejos + Variação Melódica)
        // 20-27: Parte C (Heavy/Distortion - Baseado na Imagem 2)
        // 28-33: Outro (Retorno ao Pad + Fade)
        
        const loopMeasure = m % 34;

        // --- 1. PAD ATMOSFÉRICO (Fundo) ---
        if (loopMeasure < 4 || loopMeasure >= 28) {
            // Intro/Outro: Etereo
            this.inst_EtherealPad(this.Notes['E2'], time, beat * 4);
            if (loopMeasure % 2 === 0) this.inst_WindFX(time); // Efeito de vento
        } else if (loopMeasure < 20) {
            // Durante os arpejos: Pad mais grave sustentando
            let root = (loopMeasure % 4 === 0) ? 'E2' : (loopMeasure % 4 === 2 ? 'C2' : 'D2');
            this.inst_EtherealPad(this.Notes[root], time, beat * 4, 0.15);
        } else if (loopMeasure >= 20 && loopMeasure < 28) {
            // Parte pesada: Drone grave
            this.inst_DoomBass(this.Notes['E1'] || 41.2, time, beat * 4);
        }

        // --- 2. GUITARRA CLEAN (Arpejos - Imagens 1 e 3) ---
        // Padrão "Let Ring" - dedilhado rápido
        if (loopMeasure >= 4 && loopMeasure < 20) {
            const patternClean = this.getArpeggioPattern(loopMeasure);
            patternClean.forEach(noteData => {
                this.inst_NylonGuitar(this.Notes[noteData.note], time + (noteData.beat * beat), 2.5);
            });
        }

        // --- 3. GUITARRA DISTORCIDA (Riff Pesado - Imagem 2) ---
        // Power Chords e Cromatismo
        if (loopMeasure >= 20 && loopMeasure < 28) {
            const patternDist = this.getHeavyRiffPattern(loopMeasure);
            patternDist.forEach(noteData => {
                this.inst_DistortedSynth(this.Notes[noteData.note], time + (noteData.beat * beat), noteData.dur * beat);
            });
        }

        // --- 4. PERCUSSÃO (Bateria Orquestral) ---
        if (loopMeasure >= 12 && loopMeasure < 28) {
            // Batida básica lenta
            this.inst_OrchestralDrum(time, 'kick'); // Beat 1
            if (loopMeasure >= 20) {
                // Mais agressivo na parte distorcida
                this.inst_OrchestralDrum(time + beat * 2, 'snare');
                this.inst_OrchestralDrum(time + beat * 3.5, 'kick');
            } else {
                // Mais sutil na parte dedilhada
                 this.inst_OrchestralDrum(time + beat * 2.5, 'kick_soft');
            }
        }
    },

    // =========================================================================
    // 2. PADRÕES MUSICAIS (Transcrições das Tabs)
    // =========================================================================

    getArpeggioPattern(m) {
        // Simula o dedilhado das Imagens 1 e 3 (Em, C, D, F#m context)
        // 16th notes (0, 0.25, 0.5, 0.75...)
        
        const phrase = (m - 4) % 8;
        
        // Padrão A (Baseado em Em9 - Imagem 1)
        if (phrase === 0 || phrase === 4) {
            return [
                {beat:0.0, note:'E2'}, {beat:0.5, note:'B2'}, {beat:1.0, note:'E3'}, 
                {beat:1.5, note:'G3'}, {beat:2.0, note:'B3'}, {beat:2.5, note:'G3'}, 
                {beat:3.0, note:'E3'}, {beat:3.5, note:'B2'}
            ];
        }
        // Padrão B (Baseado em F#m add - Imagem 3)
        if (phrase === 1 || phrase === 5) {
            return [
                {beat:0.0, note:'F#2'}, {beat:0.5, note:'C#3'}, {beat:1.0, note:'F#3'}, 
                {beat:1.5, note:'A3'}, {beat:2.0, note:'C#4'}, {beat:2.5, note:'A3'},
                {beat:3.0, note:'F#3'}, {beat:3.5, note:'C#3'}
            ];
        }
        // Padrão C (Baseado em G e Variações)
        if (phrase === 2 || phrase === 6) {
             return [
                {beat:0.0, note:'G2'}, {beat:0.5, note:'D3'}, {beat:1.0, note:'G3'}, 
                {beat:1.5, note:'B3'}, {beat:2.0, note:'D4'}, {beat:2.5, note:'B3'},
                {beat:3.0, note:'G3'}, {beat:3.5, note:'D3'}
            ];
        }
        // Padrão D (Final da frase - Cromatismo descendente)
        return [
            {beat:0.0, note:'D3'}, {beat:0.5, note:'A3'}, {beat:1.0, note:'D4'}, 
            {beat:1.5, note:'F#4'}, {beat:2.0, note:'F4'}, {beat:3.0, note:'E4'} // Tensão
        ];
    },

    getHeavyRiffPattern(m) {
        // Baseado na Imagem 2 (Power Chords Cromáticos)
        // Riff: Bb5 -> A5 -> F#5 (Tensão Dark)
        const riffBeat = (m - 20) % 4;

        if (riffBeat === 0) {
            // A#2 (Sib) -> F#2
            return [
                {beat:0, note:'A#2', dur:1.0}, {beat:0, note:'A#3', dur:1.0}, // Power chord
                {beat:1.5, note:'A#2', dur:0.5},
                {beat:2.0, note:'F#2', dur:2.0}, {beat:2.0, note:'F#3', dur:2.0} // Resolve em F#
            ];
        }
        if (riffBeat === 1) {
            // Cromatismo G -> G#
            return [
                {beat:0, note:'G2', dur:0.5}, {beat:0.5, note:'G2', dur:0.5},
                {beat:1.5, note:'G#2', dur:1.5}, 
                {beat:3.0, note:'F2', dur:1.0} // F (Tritone do Si)
            ];
        }
        if (riffBeat === 2) {
            // Slide Imagem 2 (9/11 -> 8/6)
             return [
                {beat:0, note:'B2', dur:0.5}, {beat:0.5, note:'A#2', dur:0.5},
                {beat:1.0, note:'A#2', dur:1.0},
                {beat:2.5, note:'F#2', dur:0.5}, {beat:3.0, note:'F#2', dur:1.0}
            ];
        }
        // Final do bloco pesado
        return [{beat:0, note:'E2', dur:4.0}, {beat:0, note:'B2', dur:4.0}];
    },

    // =========================================================================
    // 3. INSTRUMENTOS (Design Sonoro)
    // =========================================================================

    // Guitarra de Nylon/Acústica (Para os dedilhados)
    inst_NylonGuitar(freq, time, duration) {
        if (!freq) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        // Mistura de Senoide (corpo) e Triângulo (corda)
        osc.type = 'triangle'; 
        osc.frequency.value = freq;

        // Filtro Lowpass simulando o "dedo" nas cordas (som menos brilhante que palheta)
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, time);
        filter.frequency.exponentialRampToValueAtTime(300, time + 0.5);

        // Envelope: Ataque rápido mas suave, decaimento longo (Let Ring)
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.3, time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.01, time + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(time);
        osc.stop(time + duration);
    },

    // Sintetizador Distorcido (Para a parte pesada)
    inst_DistortedSynth(freq, time, duration) {
        if (!freq) return;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const drive = this.ctx.createWaveShaper();
        const filter = this.ctx.createBiquadFilter();

        osc1.type = 'sawtooth';
        osc1.frequency.value = freq;
        
        osc2.type = 'sawtooth';
        osc2.frequency.value = freq * 1.01; // Leve detune para "chorus"

        // Curva de Distorção
        drive.curve = this.makeDistortionCurve(400); // Valor alto de distorção
        drive.oversample = '4x';

        // Filtro para tirar o "abelha" da distorção
        filter.type = 'lowpass';
        filter.frequency.value = 2000;

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.15, time + 0.05);
        gain.gain.setValueAtTime(0.15, time + duration - 0.05);
        gain.gain.linearRampToValueAtTime(0, time + duration);

        osc1.connect(drive);
        osc2.connect(drive);
        drive.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc1.start(time); osc1.stop(time + duration);
        osc2.start(time); osc2.stop(time + duration);
    },

    inst_EtherealPad(freq, time, duration, vol = 0.2) {
        if (!freq) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.value = freq;
        
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(200, time);
        filter.frequency.linearRampToValueAtTime(600, time + duration/2);
        
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(vol, time + 1.5);
        gain.gain.linearRampToValueAtTime(0, time + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(time); osc.stop(time + duration);
    },

    inst_DoomBass(freq, time, duration) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'square'; // Onda quadrada para sub-grave definido
        osc.frequency.value = freq;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 120; // Apenas subgrave

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.4, time + 0.1);
        gain.gain.linearRampToValueAtTime(0, time + duration);

        osc.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
        osc.start(time); osc.stop(time + duration);
    },

    inst_OrchestralDrum(time, type) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        if (type === 'kick' || type === 'kick_soft') {
            osc.frequency.setValueAtTime(150, time);
            osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
            gain.gain.setValueAtTime(type === 'kick' ? 0.8 : 0.5, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);
        } else if (type === 'snare') {
            // Ruído branco sintetizado via buffer seria ideal, mas usaremos oscilador ruidoso
            // Para simplificar sem carregar buffers externos:
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(200, time);
            osc.frequency.linearRampToValueAtTime(100, time + 0.1);
            // Simula noise misturando com harmônicos (simplificado)
            gain.gain.setValueAtTime(0.4, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
        }

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(time);
        osc.stop(time + 0.5);
    },

    inst_WindFX(time) {
        // Gera ruído branco
        const bufferSize = this.ctx.sampleRate * 3; // 3 segundos
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 1;
        filter.frequency.setValueAtTime(400, time);
        filter.frequency.linearRampToValueAtTime(800, time + 1.5);
        filter.frequency.linearRampToValueAtTime(300, time + 3);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.05, time + 1);
        gain.gain.linearRampToValueAtTime(0, time + 3);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        noise.start(time);
    },

    // Utilitário para Distorção
    makeDistortionCurve(amount) {
        const k = typeof amount === 'number' ? amount : 50,
            n_samples = 44100,
            curve = new Float32Array(n_samples),
            deg = Math.PI / 180;
        let x;
        for (let i = 0; i < n_samples; ++i) {
            x = i * 2 / n_samples - 1;
            curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
        }
        return curve;
    }
};