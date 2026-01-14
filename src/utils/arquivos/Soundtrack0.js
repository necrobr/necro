
// src/systems/Soundtrack.js
// Version: 2.0 (The Battle Symphony)
// Descrição: Trilha sonora de COMBATE gerada proceduralmente.
// Estilo: Dark Action / War Drums / Aggressive Synth.

window.GameSoundtrack = {
    ctx: null,
    masterGain: null,
    isPlaying: false,
    timerID: null,
    
    // Configurações da Música (Acelerado para Combate)
    BPM: 135, 
    measures: 0,
    startTime: 0,

    // Tabela de Frequências
    Notes: {
        'C2': 65.41, 'D2': 73.42, 'E2': 82.41,  'F2': 87.31, 'G2': 98.00,  'A2': 110.00, 'Bb2': 116.54, 'B2': 123.47,
        'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'Bb3': 233.08, 'B3': 246.94,
        'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00
    },

    init() {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (window.AudioSystem && window.AudioSystem.ctx) {
            this.ctx = window.AudioSystem.ctx;
        } else {
            this.ctx = new AC();
        }

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.35; // Um pouco mais baixo pois os sons são agressivos
        this.masterGain.connect(this.ctx.destination);
    },

    play() {
        if (this.isPlaying) return;
        if (!this.ctx) this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        this.isPlaying = true;
        this.startTime = this.ctx.currentTime;
        this.measures = 0;

        console.log("[Soundtrack] Iniciando Tambores de Guerra...");
        this.scheduleNextMeasure();
    },

    stop() {
        this.isPlaying = false;
        if (this.timerID) clearTimeout(this.timerID);
        this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.5);
        setTimeout(() => { 
            this.masterGain.gain.value = 0.35; 
        }, 1000);
    },

    // =========================================================================
    // 1. O MAESTRO DE GUERRA (Sequenciador)
    // =========================================================================
    
    scheduleNextMeasure() {
        if (!this.isPlaying) return;

        const secondsPerBeat = 60.0 / this.BPM;
        const measureDuration = secondsPerBeat * 4; // 4/4
        const time = this.startTime + (this.measures * measureDuration);
        
        // Loop de 16 compassos para manter a tensão alta e repetitiva
        const m = this.measures % 16;

        // --- ARQUITETURA DA BATALHA ---
        
        // 1. WAR HORNS (O chamado para a guerra)
        // Toca no início dos blocos para impacto.
        if (m === 0 || m === 4 || m === 8 || m === 12) {
            // Acorde de Power Chord (Tônica + Quinta) agressivo
            this.inst_WarHorn(this.Notes['E2'], time, measureDuration * 2);
            this.inst_WarHorn(this.Notes['B2'], time, measureDuration * 2);
        }
        
        // Tensão com Tritono (Bb) no final do loop
        if (m === 14) {
            this.inst_WarHorn(this.Notes['Bb2'], time, measureDuration * 2);
        }

        // 2. BATTLE OSTINATO (Arpejo rápido e tenso - 16th notes)
        // Começa no compasso 2 e não para mais
        if (m >= 2) {
            // Padrão Frígio Rápido: E - F - E - G
            const riff = ['E3', 'F3', 'E3', 'G3', 'E3', 'F3', 'E3', 'Bb3'];
            
            // Toca 8 notas por compasso (colcheias) ou 16 (semicolcheias)
            // Aqui faremos colcheias rápidas
            for (let i = 0; i < 8; i++) {
                const noteTime = time + (i * (secondsPerBeat / 2));
                const noteName = riff[i % 8];
                this.inst_BattleOstinato(this.Notes[noteName], noteTime);
            }
        }

        // 3. WAR DRUMS (Percussão Militar)
        // Padrão de marcha agressiva
        // K = Kick, S = Snare, . = Pausa
        // Ritmo: K . K S . K S .
        
        // Kick (Bumbo pesado)
        this.inst_WarKick(time); // Beat 1
        this.inst_WarKick(time + 0.75 * secondsPerBeat); // Sincopado
        this.inst_WarKick(time + 2.0 * secondsPerBeat); // Beat 3
        
        // Snare (Caixa de impacto) - Entra no compasso 4
        if (m >= 4) {
            this.inst_WarSnare(time + 1.0 * secondsPerBeat); // Beat 2
            this.inst_WarSnare(time + 3.0 * secondsPerBeat); // Beat 4
            
            // Virada rápida no final de cada 4 compassos
            if (m % 4 === 3) {
                this.inst_WarSnare(time + 3.25 * secondsPerBeat);
                this.inst_WarSnare(time + 3.50 * secondsPerBeat);
                this.inst_WarSnare(time + 3.75 * secondsPerBeat);
            }
        }

        // Hi-Hats frenéticos (Semicoalheias) a partir do compasso 8
        if (m >= 8) {
            for(let i=0; i<16; i++) {
                // Acentua a cada 4
                const vol = (i % 4 === 0) ? 0.1 : 0.03;
                this.inst_MetallicHat(time + i * (secondsPerBeat / 4), vol);
            }
        }

        // 4. AGGRESSIVE BASS (Sub grave pulsante)
        if (m >= 4) {
            // Oitavas pulsantes no baixo
            for(let i=0; i<4; i++) {
                this.inst_AggroBass(this.Notes['E1'], time + i * secondsPerBeat);
            }
        }

        // Agendamento do próximo
        const nextMeasureTime = (time + measureDuration) - this.ctx.currentTime;
        this.timerID = setTimeout(() => {
            this.measures++;
            this.scheduleNextMeasure();
        }, Math.max(0, nextMeasureTime * 1000));
    },

    // =========================================================================
    // 2. OS INSTRUMENTOS DE GUERRA
    // =========================================================================

    // ---------------------------------------------------------
    // WAR HORN (Metais estilo "Braaam")
    // ---------------------------------------------------------
    inst_WarHorn(freq, time, duration) {
        if (!freq) return;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator(); // Detuned para peso
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        // Sawtooth para som rasgado de metais
        osc1.type = 'sawtooth';
        osc1.frequency.value = freq;
        
        osc2.type = 'sawtooth';
        osc2.frequency.value = freq;
        osc2.detune.value = 15; // Desafinação cria efeito de "coro" agressivo

        // Filtro Lowpass que "abre" (Swell)
        filter.type = 'lowpass';
        filter.Q.value = 2;
        filter.frequency.setValueAtTime(300, time);
        filter.frequency.exponentialRampToValueAtTime(3000, time + (duration * 0.4)); // Abre forte
        filter.frequency.exponentialRampToValueAtTime(300, time + duration); // Fecha

        // Envelope
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.4, time + 0.2); // Ataque médio
        gain.gain.setValueAtTime(0.3, time + duration - 0.5);
        gain.gain.linearRampToValueAtTime(0, time + duration);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc1.start(time); osc1.stop(time + duration);
        osc2.start(time); osc2.stop(time + duration);
    },

    // ---------------------------------------------------------
    // BATTLE OSTINATO (Strings/Synth Rápidos)
    // ---------------------------------------------------------
    inst_BattleOstinato(freq, time) {
        if (!freq) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'sawtooth';
        osc.frequency.value = freq;

        // Som curto e percussivo
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, time);
        filter.frequency.exponentialRampToValueAtTime(3000, time + 0.05);
        filter.frequency.exponentialRampToValueAtTime(500, time + 0.2);

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.2, time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25); // Muito curto

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(time);
        osc.stop(time + 0.3);
    },

    // ---------------------------------------------------------
    // AGGRO BASS (Baixo Distorcido)
    // ---------------------------------------------------------
    inst_AggroBass(freq, time) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'square'; // Onda quadrada para peso
        osc.frequency.value = freq || 50;

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(100, time);
        filter.frequency.linearRampToValueAtTime(600, time + 0.1); // "Wah" effect rápido
        filter.frequency.linearRampToValueAtTime(100, time + 0.3);

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.5, time + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(time); osc.stop(time + 0.5);
    },

    // ---------------------------------------------------------
    // PERCUSSÃO DE GUERRA
    // ---------------------------------------------------------
    inst_WarKick(time) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        // Kick com Pitch Envelope agressivo (Punch)
        osc.frequency.setValueAtTime(150, time);
        osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.3);
        
        gain.gain.setValueAtTime(0.9, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(time); osc.stop(time + 0.3);
    },

    inst_WarSnare(time) {
        // Usa buffer de ruído se disponível, senão gera ruído branco
        const noiseLen = 0.2;
        const bufferSize = this.ctx.sampleRate * noiseLen;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1000; // Foco nos médios para impacto

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.6, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15); // Seco e rápido

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        noise.start(time);
    },

    inst_MetallicHat(time, vol) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        // Onda quadrada + Highpass para som de metal batendo
        osc.type = 'square';
        osc.frequency.value = 4000;
        
        filter.type = 'highpass';
        filter.frequency.value = 6000;

        gain.gain.setValueAtTime(vol, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(time); osc.stop(time + 0.1);
    }
};