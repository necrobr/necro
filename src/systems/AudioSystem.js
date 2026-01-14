
// src/systems/AudioSystem.js
// Version: 46.0 (Night Ambience, Crows & Crickets Fix)
// Status: Crash Fixed (setMood restored) + Night Mode Added

window.AudioSystem = {
    ctx: null,
    masterGain: null,
    musicGain: null,
    sfxGain: null,

    // Estado
    initialized: false,
    isPlaying: false,
    currentMood: 'default', // Restaurado para controlar Dia/Noite

    // Sequenciador
    baseBpm: 65,
    currentBpm: 65,
    nextNoteTime: 0,
    beatCount: 0,
    barCount: 0,

    // Frequências (Orquestra Dark Fantasy)
    N: {
        'A0': 27.50, 'C1': 32.70, 'D1': 36.71, 'E1': 41.20, 'F1': 43.65, 'G1': 49.00, 'A1': 55.00, 'B1': 61.74,
        'C2': 65.41, 'E2': 82.41, 'F2': 87.31, 'G2': 98.00, 'A2': 110.00, 'B2': 123.47,
        'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00, 'B3': 246.94,
        'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00, 'B4': 493.88,
        'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.00
    },

    // =========================================================================
    // 1. INICIALIZAÇÃO
    // =========================================================================

    init() {
        if (this.initialized) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();

        // Master Chain
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.6;
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.ratio.value = 10;
        this.masterGain.connect(comp);
        comp.connect(this.ctx.destination);

        // Music Chain
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.5;

        const reverb = this.ctx.createDelay();
        reverb.delayTime.value = 0.4;
        const reverbGain = this.ctx.createGain();
        reverbGain.gain.value = 0.4;
        const reverbFilter = this.ctx.createBiquadFilter();
        reverbFilter.type = 'lowpass'; reverbFilter.frequency.value = 2000;

        this.musicGain.connect(this.masterGain);
        this.musicGain.connect(reverb);
        reverb.connect(reverbFilter);
        reverbFilter.connect(reverbGain);
        reverbGain.connect(reverb);
        reverbGain.connect(this.masterGain);

        // SFX Chain (MANTIDO)
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.7;
        this.sfxGain.connect(this.masterGain);
        if (window.SFXLibrary) window.SFXLibrary.init(this.ctx, this.sfxGain);

        this.initialized = true;
        console.log("[AudioSystem] v46.0 Night Ambience & Crash Fix Ready.");
        this.updateVolumes(); // Garante que inicia respeitando o Launcher

        const unlock = () => {
            this.tryResume();
            window.removeEventListener('click', unlock);
            window.removeEventListener('keydown', unlock);
        };
        window.addEventListener('click', unlock);
        window.addEventListener('keydown', unlock);
    },

    // Adicione dentro do window.AudioSystem
    updateVolumes() {
        const settings = JSON.parse(localStorage.getItem('necrocity_settings') || '{}');
        const master = settings.masterVolume !== undefined ? settings.masterVolume : 0.5;
        const musicOn = settings.musicEnabled !== undefined ? settings.musicEnabled : true;
        const sfxOn = settings.sfxEnabled !== undefined ? settings.sfxEnabled : true;

        if (this.masterGain) this.masterGain.gain.setTargetAtTime(master, this.ctx.currentTime, 0.1);

        // Se música estiver off, ganho vai a 0. Se on, fica em 0.6 do master.
        if (this.musicGain) {
            const targetMusicVol = musicOn ? 0.6 : 0;
            this.musicGain.gain.setTargetAtTime(targetMusicVol, this.ctx.currentTime, 0.1);
        }

        if (this.sfxGain) {
            const targetSfxVol = sfxOn ? 1.0 : 0;
            this.sfxGain.gain.setTargetAtTime(targetSfxVol, this.ctx.currentTime, 0.1);
        }
    },




    tryResume() {
        if (!this.ctx) this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume().then(() => this.startMusicLoop());
        else if (!this.isPlaying) this.startMusicLoop();
    },

    // --- CORREÇÃO DO CRASH: API REQUERIDA PELO GAME ENGINE ---

    // O RaidSystem chama isso quando anoitece
    setMood(mood) {
        if (this.currentMood === mood) return;
        console.log(`[AudioSystem] Mood mudou para: ${mood}`);
        this.currentMood = mood;

        // Se for combate ou noite, reseta o compasso para impacto imediato
        if (mood === 'night' || mood === 'combat' || mood === 'raid') {
            this.barCount = 0;
            this.beatCount = 0;
        }
    },

    // O GameEngine chama isso para SFX
    play(sfxName) {
        if (!this.initialized) return;
        if (this.ctx.state === 'suspended') this.tryResume();
        if (window.SFXLibrary && typeof window.SFXLibrary[sfxName] === 'function') {
            window.SFXLibrary[sfxName]();
        }
    },

    setVolume(val) {
        if (this.masterGain) this.masterGain.gain.setTargetAtTime(parseFloat(val), this.ctx.currentTime, 0.1);
    },

    // =========================================================================
    // 2. SEQUENCIADOR
    // =========================================================================

    startMusicLoop() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.nextNoteTime = this.ctx.currentTime + 0.1;
        this.scheduler();
    },

    scheduler() {
        if (this.ctx.state === 'closed') return;
        while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
            this.processBeat();
        }
        window.setTimeout(() => this.scheduler(), 25);
    },

    processBeat() {
        const secondsPerBeat = 60.0 / this.currentBpm;
        this.nextNoteTime += secondsPerBeat;

        const t = this.nextNoteTime;
        const b = secondsPerBeat;

        // Se for NOITE (Raid), toca o loop de ambiente noturno
        if (this.currentMood === 'night' || this.currentMood === 'raid') {
            this.playNightLoop(t, b);
        } else {
            // Se for DIA, toca a Suíte Orquestral (Versão 45)
            this.playDayLoop(t, b);
        }

        this.beatCount++;
        this.barCount = Math.floor(this.beatCount / 4);
    },

    // =========================================================================
    // 3. LOOPS PRINCIPAIS (DIA vs NOITE)
    // =========================================================================

    playNightLoop(t, b) {
        const beatInMeasure = this.beatCount % 4;

        // 1. AMBIENTE DE TENSÃO (Fundo constante)
        if (beatInMeasure === 0) {
            this.inst_WindAmbience(t, 4 * b); // Vento forte
            this.inst_OrchestralBass(this.N['E1'], t, 4 * b); // Drone muito grave e tenso
        }

        // 2. GRILOS (Som agudo pulsante)
        // Tocam em tempos quebrados para parecer natural
        if (beatInMeasure % 2 === 0) {
            this.inst_Cricket(t);
            this.inst_Cricket(t + 0.5 * b);
            this.inst_Cricket(t + 0.75 * b);
        }

        // 3. CORVOS (Aleatório, mas frequente na noite)
        if (Math.random() > 0.7) {
            const crowTime = t + (Math.random() * b);
            this.inst_Crow(crowTime);
            // Às vezes um segundo corvo responde
            if (Math.random() > 0.5) this.inst_Crow(crowTime + 0.3);
        }

        // 4. ELEMENTOS MUSICAIS (Minimalista)
        // Apenas um sino ou cello ocasional, nada de melodia feliz
        if (this.barCount % 4 === 0 && beatInMeasure === 0) {
            this.inst_RitualBell(this.N['E2'], t);
        }
    },

    playDayLoop(t, b) {
        // A Suíte do Necrolorde (V45)
        const totalBarsInLoop = 32;
        const currentBar = this.barCount % totalBarsInLoop;
        const beatInMeasure = this.beatCount % 4;

        if (currentBar < 8) {
            this.section_IntroAtmosphere(t, b, currentBar, beatInMeasure);
        } else if (currentBar >= 8 && currentBar < 16) {
            this.section_MainThemeSolo(t, b, currentBar, beatInMeasure);
        } else if (currentBar >= 16 && currentBar < 24) {
            this.section_HeavyMarch(t, b, currentBar, beatInMeasure);
        } else {
            this.section_GrandFinale(t, b, currentBar, beatInMeasure);
        }
    },

    // =========================================================================
    // 4. SEÇÕES MUSICAIS DO DIA (Mantidas da V45)
    // =========================================================================

    section_IntroAtmosphere(t, b, bar, beat) {
        if (beat === 0) {
            this.inst_OrchestralBass(this.N['E1'], t, 4 * b);
            this.inst_DarkPad(this.N['E2'], t, 4 * b, 0.1);
            if (bar % 2 === 0) this.inst_RitualBell(this.N['B3'], t);
        }
    },

    section_MainThemeSolo(t, b, bar, beat) {
        if (beat === 0) {
            this.inst_OrchestralBass(this.N['E1'], t, 4 * b);
            this.inst_DarkPad(this.N['E2'], t, 4 * b, 0.15);
            const localBar = bar - 8;
            this.phrase_NecrolordTheme(t, b, localBar, 'cello');
        }
    },

    section_HeavyMarch(t, b, bar, beat) {
        if (beat === 0) {
            this.inst_Timpani(t); this.inst_Timpani(t + 1.5 * b); this.inst_Timpani(t + 3 * b);
            this.inst_OrchestralSnare(t + 2 * b);
            const localBar = bar - 16;
            this.phrase_NecrolordTheme(t, b, localBar, 'full');
            this.inst_StringsTremolo(this.N['E4'], t, 4 * b);
        }
    },

    section_GrandFinale(t, b, bar, beat) {
        if (beat === 0) {
            this.inst_PipeOrgan(this.N['E2'], t, 4 * b); this.inst_PipeOrgan(this.N['B2'], t, 4 * b);
            this.inst_GhostChoir(this.N['E4'], t, 4 * b); this.inst_GhostChoir(this.N['G4'], t, 4 * b);
            this.inst_Timpani(t); this.inst_Timpani(t + b); this.inst_Timpani(t + 2 * b); this.inst_Timpani(t + 3 * b);
            this.inst_OrchestralSnare(t + 2 * b);
            this.inst_RitualBell(this.N['E5'], t);
            const localBar = bar - 24;
            this.phrase_NecrolordTheme(t, b, localBar, 'full');
        }
    },

    phrase_NecrolordTheme(t, b, localBar, intensity) {
        const play = (note, time, dur) => {
            const freq = this.N[note];
            if (intensity === 'cello') this.inst_SoloCello(freq, time, dur);
            else if (intensity === 'full') {
                this.inst_SoloCello(freq, time, dur);
                this.inst_SoloCello(freq * 2, time, dur);
            }
        };
        if (localBar === 0) { play('E3', t, 2.0 * b); play('G3', t + 2.0 * b, 1.0 * b); play('B3', t + 3.0 * b, 1.0 * b); }
        else if (localBar === 1) { play('C4', t, 3.0 * b); play('B3', t + 3.0 * b, 1.0 * b); }
        else if (localBar === 2) { play('A3', t, 1.5 * b); play('G3', t + 1.5 * b, 1.0 * b); play('F3', t + 2.5 * b, 1.5 * b); }
        else if (localBar === 3) { play('E3', t, 4.0 * b); }
        else if (localBar === 4) { play('E3', t, 1.0 * b); play('B3', t + 1.0 * b, 1.0 * b); play('C4', t + 2.0 * b, 1.0 * b); play('D4', t + 3.0 * b, 1.0 * b); }
        else if (localBar === 5) { play('E4', t, 3.0 * b); play('D4', t + 3.0 * b, 1.0 * b); }
        else if (localBar === 6) { play('C4', t, 1.0 * b); play('B3', t + 1.0 * b, 1.0 * b); play('A3', t + 2.0 * b, 2.0 * b); }
        else if (localBar === 7) { play('G3', t, 1.0 * b); play('F3', t + 1.0 * b, 1.0 * b); play('E3', t + 2.0 * b, 2.0 * b); }
    },

    // =========================================================================
    // 5. INSTRUMENTOS (AMBIENTE NOTURNO ADICIONADO)
    // =========================================================================

    // --- SOM DE GRILO (CRICKET) ---
    inst_Cricket(t) {
        // Grilos são pulsos agudos de tom puro
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const mod = this.ctx.createOscillator(); // Modulador para o "trill"
        const modG = this.ctx.createGain();

        o.type = 'sine';
        o.frequency.value = 4500 + (Math.random() * 500); // Frequencia aguda variada

        mod.type = 'square';
        mod.frequency.value = 40; // Velocidade do trinado
        modG.gain.value = 500;

        mod.connect(modG);
        modG.connect(o.frequency);

        // Envelope curto
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.05, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

        o.connect(g); g.connect(this.masterGain); // Vai direto pro master (menos reverb)
        o.start(t); o.stop(t + 0.2);
        mod.start(t); mod.stop(t + 0.2);
    },

    // --- SOM DE CORVO (CROW) ---
    inst_Crow(t) {
        // Corvo é um som áspero (sawtooth) que cai o pitch
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const f = this.ctx.createBiquadFilter();

        o.type = 'sawtooth';
        o.frequency.setValueAtTime(900, t); // Começa agudo
        o.frequency.exponentialRampToValueAtTime(500, t + 0.3); // Cai rápido (Caw!)

        f.type = 'bandpass';
        f.frequency.value = 800;
        f.Q.value = 1;

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.15, t + 0.05);
        g.gain.linearRampToValueAtTime(0, t + 0.35); // Som curto

        // Adiciona um pouco de ruído para textura de "garganta"
        const noise = this.ctx.createBufferSource();
        const buff = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.4, this.ctx.sampleRate);
        const dat = buff.getChannelData(0); for (let i = 0; i < buff.length; i++) dat[i] = Math.random() * 2 - 1;
        noise.buffer = buff;
        const nGain = this.ctx.createGain();
        nGain.gain.value = 0.1;

        o.connect(f); f.connect(g); g.connect(this.masterGain);
        noise.connect(f); // Ruído passa pelo mesmo filtro

        o.start(t); o.stop(t + 0.4);
        noise.start(t); noise.stop(t + 0.4);
    },

    // --- INSTRUMENTOS DA ORQUESTRA (DIA) ---

    inst_SoloCello(f, t, d) {
        if (!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        const lfo = this.ctx.createOscillator(); const lfoG = this.ctx.createGain();
        lfo.frequency.value = 4.5; lfoG.gain.value = 3; lfo.connect(lfoG); lfoG.connect(o.frequency);
        const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass';
        filter.frequency.setValueAtTime(300, t); filter.frequency.linearRampToValueAtTime(800, t + (d / 2));
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.4, t + 0.3); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(filter); filter.connect(g); g.connect(this.musicGain);
        o.start(t); o.stop(t + d); lfo.start(t); lfo.stop(t + d);
    },

    inst_OrchestralBass(f, t, d) {
        if (!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 150;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.5); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(filter); filter.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + d);
    },

    inst_GhostChoir(f, t, d) {
        if (!Number.isFinite(f)) return;
        const v = (det) => {
            const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
            o.type = 'triangle'; o.frequency.value = f; o.detune.value = det;
            const fil = this.ctx.createBiquadFilter(); fil.type = 'lowpass'; fil.frequency.value = 600;
            g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 1); g.gain.linearRampToValueAtTime(0, t + d);
            o.connect(fil); fil.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + d);
        }; v(-8); v(8);
    },

    inst_Timpani(t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
        g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.6);
        o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + 0.6);
    },

    inst_OrchestralSnare(t) {
        const n = this.ctx.createBufferSource();
        const b = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
        const d = b.getChannelData(0); for (let i = 0; i < b.length; i++) d[i] = Math.random() * 2 - 1;
        n.buffer = b;
        const g = this.ctx.createGain(); const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 1500;
        g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.25);
        n.connect(f); f.connect(g); g.connect(this.musicGain); n.start(t);
    },

    inst_RitualBell(f, t) {
        if (!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'square'; o.frequency.value = f;
        const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f * 4;
        g.gain.setValueAtTime(0, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 3);
        o.connect(fl); fl.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + 3);
    },

    inst_PipeOrgan(f, t, d) {
        if (!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'square'; o.frequency.value = f;
        const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 2500;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.1); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(fl); fl.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + d);
    },

    inst_DarkPad(f, t, d, vol) {
        if (!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 1); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + d);
    },

    inst_StringsTremolo(f, t, d) {
        if (!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        const l = this.ctx.createOscillator(); const lG = this.ctx.createGain();
        l.frequency.value = 9; lG.gain.value = 0.2; l.connect(lG); lG.connect(g.gain);
        const fl = this.ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 1); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(fl); fl.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + d); l.start(t); l.stop(t + d);
    },

    inst_WindAmbience(t, d) {
        const n = this.ctx.createBufferSource();
        const b = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
        const da = b.getChannelData(0); for (let i = 0; i < b.length; i++) da[i] = Math.random() * 2 - 1;
        n.buffer = b; n.loop = true;
        const g = this.ctx.createGain(); const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.value = 300; f.Q.value = 2;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + d / 2); g.gain.linearRampToValueAtTime(0, t + d);
        n.connect(f); f.connect(g); g.connect(this.musicGain); n.start(t); n.stop(t + d);
    }
};
