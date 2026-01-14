
// src/systems/AudioSystem.js
// Version: 35.0 (Medieval & Dark Funeral Doom Edition)

window.AudioSystem = {
    ctx: null,
    masterGain: null,
    musicGain: null,
    musicFilter: null,
    sfxGain: null,
    
    // Estado
    initialized: false,
    isPlaying: false,
    currentMood: 'intro',
    
    // Sequenciador
    baseBpm: 60, // Base mais lenta para o estilo Doom
    currentBpm: 60,
    nextNoteTime: 0,
    beatCount: 0,
    barCount: 0,
    
    // Controle de Situação
    moodLockedTimer: 0,
    battleCooldown: 0,
    isLowHealth: false,

    // Frequências (Afinação Padrão + Notas Dark Adicionais)
    N: {
        // Oitava 1 (Graves Profundos - Doom Foundation)
        'C1': 32.70, 'D1': 36.71, 'E1': 41.20, 'F1': 43.65, 'F#1': 46.25, 'G1': 49.00, 'A1': 55.00, 'A#1': 58.27, 'B1': 61.74,
        
        // Oitavas 2 a 6
        'C2': 65.41, 'D2': 73.42, 'E2': 82.41, 'F2': 87.31, 'F#2': 92.50, 'G2': 98.00, 'A#2': 116.54, 'A2': 110.00, 'B2': 123.47,
        'C3': 130.81, 'D3': 146.83, 'D#3': 155.56, 'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94,
        'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88,
        'C5': 523.25, 'D#5': 622.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'A5': 880.00, 'B5': 987.77,
        'C6': 1046.50, 'E6': 1318.51
    },

    // =========================================================================
    // 1. INICIALIZAÇÃO
    // =========================================================================
    
    init() {
        if (this.initialized) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();

        // --- Master Chain ---
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.5;
        
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.ratio.value = 12;
        this.masterGain.connect(comp);
        comp.connect(this.ctx.destination);

        // --- Music Chain ---
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.45;

        this.musicFilter = this.ctx.createBiquadFilter();
        this.musicFilter.type = 'lowpass';
        this.musicFilter.frequency.value = 22000;
        this.musicFilter.Q.value = 1;

        // Delay / Reverb Simples (Aumentado para atmosfera Dark)
        const delay = this.ctx.createDelay();
        delay.delayTime.value = 0.4; // Delay mais longo
        const delayGain = this.ctx.createGain();
        delayGain.gain.value = 0.4; 
        
        this.musicGain.connect(this.musicFilter);
        this.musicFilter.connect(this.masterGain);
        this.musicFilter.connect(delay);
        delay.connect(delayGain);
        delayGain.connect(this.masterGain);

        // --- SFX Chain ---
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.7;
        this.sfxGain.connect(this.masterGain);

        if (window.SFXLibrary) window.SFXLibrary.init(this.ctx, this.sfxGain);

        this.initialized = true;
        console.log("[AudioSystem] v35.0 Medieval/Doom Ready.");

        const unlock = () => { 
            this.tryResume(); 
            window.removeEventListener('click', unlock);
            window.removeEventListener('keydown', unlock);
        };
        window.addEventListener('click', unlock);
        window.addEventListener('keydown', unlock);
    },

    tryResume() { 
        if (!this.ctx) this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume().then(() => this.startMusicLoop());
        else if (!this.isPlaying) this.startMusicLoop();
    },

    setVolume(val) {
        if (this.masterGain) this.masterGain.gain.setTargetAtTime(parseFloat(val), this.ctx.currentTime, 0.1);
    },

    play(sfxName) {
        if (this.ctx && this.ctx.state === 'suspended') this.tryResume();
        if (window.SFXLibrary && window.SFXLibrary[sfxName]) window.SFXLibrary[sfxName]();
    },

    // =========================================================================
    // 2. SEQUENCIADOR CENTRAL
    // =========================================================================

    startMusicLoop() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.nextNoteTime = this.ctx.currentTime + 0.1;
        this.scheduler();
    },

    scheduler() {
        if(this.ctx.state === 'closed') return;
        
        while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
            this.processBeat();
        }
        
        if (window.GameState) this.checkGameState();
        window.setTimeout(() => this.scheduler(), 25);
    },

    processBeat() {
        const secondsPerBeat = 60.0 / this.currentBpm;
        this.nextNoteTime += secondsPerBeat;

        const t = this.nextNoteTime;
        const b = secondsPerBeat;
        
        this.beatCount++;
        this.barCount = Math.floor(this.beatCount / 4);

        // --- ROTEAMENTO DE SITUAÇÃO ---
        
        if (this.currentMood === 'boss') {
            this.playBossLoop(t, b);
        }
        else if (this.currentMood === 'combat') {
            this.playCombatLoop(t, b);
        }
        else if (this.currentMood === 'mystery') {
            this.playMysteryLoop(t, b); 
        }
        else if (this.currentMood === 'victory' || this.currentMood === 'night') {
            this.playFullSong(t, b); 
        } 
        else {
            this.playCalmLoop(t, b);
        }

        if (window.VisualFX && this.beatCount % 4 === 0 && window.VisualFX.pulse) window.VisualFX.pulse(t);
    },

    // =========================================================================
    // 3. COMPOSIÇÃO & VARIAÇÕES (DARK / MEDIEVAL / DOOM)
    // =========================================================================

    // A MÚSICA PRINCIPAL: Agora com progressão lenta e melancólica
    playFullSong(t, b) {
        const measure = this.barCount % 32;
        const beatInMeasure = this.beatCount % 4; 

        if (beatInMeasure === 0) {
            
            // --- FASE 1: LAMENTO MEDIEVAL (0-8) ---
            if (measure < 8) {
                this.phrase_IntroClean(t, b, measure % 2); // Mantém o arpejo limpo
                this.inst_Pad(this.N['E2'], t, b * 4);
                if (measure % 2 === 0) this.inst_Bell(this.N['B4'], t, b*3);
            }

            // --- FASE 2: PREPARAÇÃO DO DOOM (8-16) ---
            else if (measure >= 8 && measure < 16) {
                this.phrase_IntroClean(t, b, 0); 
                this.inst_Bass(this.N['E1'], t, b * 4); // Baixo desce para oitava 1
                // Bateria entra lenta
                this.inst_Kick(t);
                this.inst_Hihat(t, 0.1); this.inst_Hihat(t+2*b, 0.1);
            }

            // --- FASE 3: PESO FUNERAL (16-24) ---
            else if (measure >= 16 && measure < 24) {
                this.phrase_MainRiffPowerChords(t, b, measure); // Riff pesado E1
                this.phrase_SoloMelody(t, b, measure - 16); // Melodia medieval
                this.inst_Bass(this.N['E1'], t, b * 4);
                this.phrase_DrumsHeavy(t, b); 
            }

            // --- FASE 4: CLÍMAX DISSONANTE (24-32) ---
            else if (measure >= 24) {
                this.phrase_MainRiffPowerChords(t, b, measure, 1.2); 
                this.phrase_ArpeggioHigh(t, b); 
                
                // Baixo tocando F1 (Segunda menor) para tensão máxima
                const bassNote = (measure % 2 === 0) ? this.N['E1'] : this.N['F1'];
                this.inst_Bass(bassNote, t, b * 4); 
                this.phrase_DrumsHeavy(t, b);
            }
        }
    },

    playMysteryLoop(t, b) {
        const beatInMeasure = this.beatCount % 4;
        const measure = this.barCount % 8;

        if (beatInMeasure === 0) {
            this.inst_Pad(this.N['E2'], t, b * 4);
            if (measure === 0) this.inst_Bass(this.N['E1'], t, b*4);
            if (measure % 2 === 0) {
                this.phrase_MelancholyLead(t, b, measure);
            }
        }
    },

    // Loop de Chefe: Lento, Trítonos, Marcha da Morte
    playBossLoop(t, b) {
        const beatInMeasure = this.beatCount % 4;
        
        if (beatInMeasure === 0) {
            // Riff: E1 (Tônica) contra A#1 (Trítono - O intervalo do diabo)
            this.inst_DistortedGuitar(this.N['E1'], t, 2*b, 1.2);
            this.inst_DistortedGuitar(this.N['A#1'], t + 2*b, 2*b, 1.1);

            // Bateria Tribal/Guerra
            this.inst_Kick(t);
            this.inst_Kick(t + 0.5*b); // Bumbo duplo lento
            
            this.inst_Snare(t + 2*b); // Caixa com muito reverb (implícito no som)
            
            // Pratos constantes criando uma "parede de som"
            this.inst_Hihat(t, 0.2);
            this.inst_Hihat(t + 1*b, 0.2);
            this.inst_Hihat(t + 2*b, 0.2);
            this.inst_Hihat(t + 3*b, 0.2);
        }
    },

    // Loop de Combate: Doom Metal Clássico
    playCombatLoop(t, b) {
        const beatInMeasure = this.beatCount % 4;
        
        if (beatInMeasure === 0) {
            // Riff
            if (this.barCount % 4 === 3) {
                this.phrase_FillRiff(t, b, 0); 
            } else {
                this.phrase_MainRiffPowerChords(t, b, this.barCount); 
            }
            
            // Baixo acompanhando o bumbo (Deep Bass)
            const note = (this.barCount % 2 !== 0 && this.beatCount % 4 >= 2) ? this.N['F1'] : this.N['E1'];
            this.inst_Bass(note, t, b * 4);
            
            // Bateria de Doom Metal: Espaçada e Pesada
            this.inst_Kick(t); 
            this.inst_Snare(t + 2*b); // Caixa apenas no 3
            
            // Chimbal arrastado
            this.inst_Hihat(t, 0.3);      
            this.inst_Hihat(t + 1*b, 0.1); 
            this.inst_Hihat(t + 2*b, 0.3); 
            this.inst_Hihat(t + 3*b, 0.1); 
        }
    },

    playCalmLoop(t, b) {
        const beatInMeasure = this.beatCount % 4;
        if (beatInMeasure === 0) {
            const m = Math.floor(this.beatCount / 4) % 8;
            if (m % 2 === 0) this.phrase_IntroClean(t, b, Math.random() > 0.7 ? 1 : 0);
            this.inst_Pad(this.N['E2'], t, b * 4);
            if (Math.random() > 0.8) {
                this.inst_Bell(this.N['E5'], t + b, 2.0);
            }
        }
    },

    // =========================================================================
    // 4. FRASES MUSICAIS (REESCRITAS PARA MEDIEVAL / DOOM)
    // =========================================================================

    phrase_MelancholyLead(t, b, variation) {
        const n = (note, time, dur) => this.inst_LeadSolo(this.N[note], time, dur, 0.2); 
        if (variation === 0) {
            n('E5', t, 1.5*b); n('F#5', t + 1.5*b, 0.5*b); n('G5', t + 2.0*b, 2.0*b);
        } else if (variation === 2) {
            n('B5', t, 1.5*b); n('A5', t + 1.5*b, 0.5*b); n('F#5', t + 2.0*b, 2.0*b); 
        } else {
            n('E5', t + 0.5*b, 3.0*b);
        }
    },

    phrase_IntroClean(t, b, variation) {
        // Arpejo lento e triste
        if (variation === 0) {
            this.inst_CleanGuitar(this.N['E3'], t, 0.5);
            this.inst_CleanGuitar(this.N['B3'], t + 0.5*b, 0.5);
            this.inst_CleanGuitar(this.N['E4'], t + 1.0*b, 0.5);
            this.inst_CleanGuitar(this.N['G4'], t + 1.5*b, 0.5);
            this.inst_CleanGuitar(this.N['B4'], t + 2.0*b, 2.0); 
        } else {
            this.inst_CleanGuitar(this.N['D#3'], t, 1.0); 
            this.inst_CleanGuitar(this.N['C3'], t + 1.0*b, 1.0); 
            this.inst_CleanGuitar(this.N['B2'], t + 2.0*b, 2.0);
        }
    },

    phrase_MainRiffPowerChords(t, b, measure, vol=1.0) {
        // Riff estilo Funeral Doom: Acordes longos, graves e dissonantes (E1 / F1)
        const playDoomChord = (root, time, duration) => {
            this.inst_DistortedGuitar(root, time, duration, vol);
            this.inst_DistortedGuitar(root * 1.5, time, duration, vol * 0.8);
            this.inst_DistortedGuitar(root * 2, time, duration, vol * 0.3); // Oitava "suja"
        };

        if (measure % 2 === 0) {
            // Mi grave (E1) sustentado (Drone)
            playDoomChord(this.N['E1'], t, 4*b);
        } else {
            // Tensão: E1 -> F1 (Frígio)
            playDoomChord(this.N['E1'], t, 2*b);
            playDoomChord(this.N['F1'], t + 2*b, 2*b);
        }
    },

    phrase_SoloMelody(t, b, bar, variation=0) {
        // Melodia Medieval (Modo Menor Harmônico) - Lenta e Expressiva
        const n = (note, off, dur) => this.inst_LeadSolo(this.N[note], t + off*b, dur*b, 0.15);
        
        if (bar % 4 === 0) {
            // Lamento ascendente
            n('E4', 0, 1.0); n('B4', 1, 1.0); n('C5', 2, 1.5); n('B4', 3.5, 0.5);
        } else if (bar % 4 === 1) {
            // Resposta descendente cromática
            n('A4', 0, 1.0); n('G4', 1, 1.0); n('F#4', 2, 1.0); n('E4', 3, 1.0);
        } else {
            // Clímax sombrio (Sustentação)
            n('E5', 0, 2.0); n('D#5', 2, 2.0); // D# contra E cria tensão forte
        }
    },
    
    phrase_ArpeggioHigh(t, b) {
        // Arpejo mais lento e dissonante para atmosfera
        const notes = ['E5', 'G5', 'A#5', 'B5']; // Nota A# (trítono) inclusa
        for (let i = 0; i < 8; i++) { 
            const note = notes[i % 4];
            this.inst_CleanGuitar(this.N[note] || this.N['E5'], t + (i * 0.5 * b), 0.3); 
        }
    },

    phrase_HighHarmony(t, b) {
        this.inst_Bell(this.N['E5'], t, b);
        this.inst_Bell(this.N['G5'], t + b, b);
        this.inst_Bell(this.N['B5'], t + 2*b, b*2);
    },

    phrase_DrumsSimple(t, b, openHihat = false) {
        this.inst_Kick(t);
        this.inst_Snare(t + 2*b);
        for(let i=0; i<4; i++) this.inst_Hihat(t + i*b, openHihat ? 0.15 : 0.05);
    },

    phrase_DrumsHeavy(t, b) {
        // Bateria Doom "Esmagadora"
        this.inst_Kick(t); this.inst_Kick(t+0.5*b);
        this.inst_Snare(t+2*b);
        this.inst_Hihat(t, 0.25);
        this.inst_Hihat(t+1*b, 0.1);
        this.inst_Hihat(t+2*b, 0.25);
        this.inst_Hihat(t+3*b, 0.1);
    },

    phrase_FillRiff(t, b, idx) {
        // Descida Cromática Lenta (G1 -> F#1 -> F1 -> E1)
        const notes = ['G1', 'F#1', 'F1', 'E1']; 
        const root = this.N[notes[idx % 4]] || this.N['E1'];
        
        // Acorde único e pesado
        this.inst_DistortedGuitar(root, t, 3*b, 1.2); 
        this.inst_DistortedGuitar(root * 1.5, t + 3*b, 1*b, 0.5); // Feedback final
    },

    // =========================================================================
    // 5. INSTRUMENTOS
    // =========================================================================

    inst_CleanGuitar(f, t, d, volMultiplier=1.0) {
        if(!f || !Number.isFinite(f)) return; 
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.25 * volMultiplier, t + 0.05); // Ataque um pouco mais lento
        g.gain.exponentialRampToValueAtTime(0.01, t + d);
        
        o.connect(g); g.connect(this.musicGain);
        o.start(t); o.stop(t + d + 0.1);
    },

    inst_DistortedGuitar(f, t, d, vol) {
        if(!f || !Number.isFinite(f)) return; 
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const shaper = this.ctx.createWaveShaper();
        const filter = this.ctx.createBiquadFilter();

        o.type = 'sawtooth'; o.frequency.value = f;
        // Curva de distorção mais agressiva para o Doom
        shaper.curve = new Float32Array([-0.95, 0.95]); 
        shaper.oversample = '4x';
        filter.type = 'lowpass'; filter.frequency.value = 2000; // Som mais "abafado" e pesado

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.20 * vol, t + 0.1); // Ataque lento
        g.gain.linearRampToValueAtTime(0, t + d);

        o.connect(shaper); shaper.connect(filter); filter.connect(g); g.connect(this.musicGain);
        o.start(t); o.stop(t + d);
    },

    inst_LeadSolo(f, t, d, attack=0.1) {
        if(!f || !Number.isFinite(f)) return; 
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        
        // Vibrato mais lento e profundo para simular instrumento antigo
        const lfo = this.ctx.createOscillator();
        const lfoG = this.ctx.createGain();
        lfo.frequency.value = 3.5; lfoG.gain.value = 8; 
        lfo.connect(lfoG); lfoG.connect(o.frequency);

        o.type = 'square'; o.frequency.value = f;
        
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.15, t + attack); 
        g.gain.linearRampToValueAtTime(0, t + d);

        o.connect(g); g.connect(this.musicGain);
        o.start(t); o.stop(t + d); lfo.start(t); lfo.stop(t + d);
    },

    inst_Bell(f, t, d) {
        if(!f || !Number.isFinite(f)) return; 
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t);
        g.gain.exponentialRampToValueAtTime(0.3, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(this.musicGain);
        o.start(t); o.stop(t + d);
    },

    inst_Bass(f, t, d) {
        if (!f || !Number.isFinite(f)) return;

        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f; // Sub-grave
        
        const o2 = this.ctx.createOscillator();
        o2.type = 'sawtooth'; o2.frequency.value = f;
        const g2 = this.ctx.createGain();
        g2.gain.value = 0.15; // Mais "ronco" no baixo
        
        g.gain.setValueAtTime(0.4, t);
        g.gain.linearRampToValueAtTime(0, t + d);
        
        o.connect(g); g.connect(this.masterGain);
        o2.connect(g2); g2.connect(g);
        o.start(t); o.stop(t + d); o2.start(t); o2.stop(t + d);
    },

    inst_Pad(f, t, d) {
        if(!f || !Number.isFinite(f)) return; 
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        const o2 = this.ctx.createOscillator();
        o2.type = 'triangle'; o2.frequency.value = f + 1.5;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.08, t + 1);
        g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(g); o2.connect(g); g.connect(this.musicGain);
        o.start(t); o.stop(t + d); o2.start(t); o2.stop(t + d);
    },

    inst_Kick(t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.frequency.setValueAtTime(120, t); // Kick um pouco mais grave
        o.frequency.exponentialRampToValueAtTime(0.01, t + 0.6); // Decay longo
        g.gain.setValueAtTime(0.85, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.6);
        o.connect(g); g.connect(this.masterGain);
        o.start(t); o.stop(t + 0.6);
    },

    inst_Snare(t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(180, t); // Caixa mais grave/profunda
        g.gain.setValueAtTime(0.4, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.25);
        
        // Adiciona ruído branco para "chiado" da caixa
        const noise = this.ctx.createBufferSource();
        const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.2, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < buffer.length; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buffer;
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.2, t);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, t+0.2);
        
        o.connect(g); g.connect(this.masterGain);
        noise.connect(noiseGain); noiseGain.connect(this.masterGain);
        
        o.start(t); o.stop(t + 0.25);
        noise.start(t);
    },

    inst_Hihat(t, vol=0.05) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const f = this.ctx.createBiquadFilter();
        o.type = 'square'; o.frequency.value = 8000;
        f.type = 'highpass'; f.frequency.value = 7000;
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
        o.connect(f); f.connect(g); g.connect(this.masterGain);
        o.start(t); o.stop(t + 0.1);
    },

    // =========================================================================
    // 6. GESTÃO DE ESTADO
    // =========================================================================

    checkGameState() {
        const GS = window.GameState;
        if (!GS) return;
        
        const now = this.ctx.currentTime;
        
        if (GS.player && GS.player.hp !== undefined && GS.player.maxHp) {
            const hpPercent = GS.player.hp / GS.player.maxHp;
            const targetFreq = hpPercent < 0.3 ? 400 : 22000; // Low pass mais fechado em low health
            if (this.musicFilter) this.musicFilter.frequency.setTargetAtTime(targetFreq, now, 0.5);
            this.isLowHealth = hpPercent < 0.3;
        }

        if (now < this.moodLockedTimer && this.currentMood !== 'boss') return;

        let target = 'calm'; 
        const enemyInfo = this.checkEnemyProximity(GS);

        if (enemyInfo.isBoss) target = 'boss';
        else if (enemyInfo.isNear) target = 'combat';
        else if (GS.inDungeon) target = 'mystery'; 
        else if (GS.dayNight > 70 || GS.dayNight < 20) target = 'night'; 

        if (this.currentMood !== target) this.setMood(target);
    },

    checkEnemyProximity(GS) {
        if (!GS.player || !GS.enemies) return { isNear: false, isBoss: false };
        let enemiesNear = false;
        let isBoss = false;
        
        for(let en of GS.enemies) {
            if (Math.hypot(en.x - GS.player.x, en.y - GS.player.y) < 450) { 
                enemiesNear = true; 
                if (en.type === 'boss' || en.hp > 500) isBoss = true;
                break; 
            }
        }
        
        if (enemiesNear) this.battleCooldown = 250; 
        else if (this.battleCooldown > 0) this.battleCooldown--;
        
        return { isNear: this.battleCooldown > 0, isBoss: isBoss };
    },

    setMood(mood) {
        if (this.currentMood === mood) return;
        
        console.log(`[Audio] Mood Change: ${this.currentMood} -> ${mood}`);
        this.currentMood = mood;
        
        if (mood === 'combat' || mood === 'boss') {
             this.beatCount = 0;
             this.barCount = 0;
        }

        if (mood === 'night' || mood === 'victory') {
            this.currentBpm = 60; 
            this.moodLockedTimer = this.ctx.currentTime + 20; 
        } 
        else if (mood === 'mystery') {
            this.currentBpm = 55; // Muito lento e tenso
            this.moodLockedTimer = this.ctx.currentTime + 15;
        }
        else if (mood === 'combat') {
            this.currentBpm = 60; // Funeral Doom
            this.moodLockedTimer = this.ctx.currentTime + 10;
        }
        else if (mood === 'boss') {
            this.currentBpm = 50; // Marcha lenta da morte
            this.moodLockedTimer = this.ctx.currentTime + 10;
        }
        else {
            this.currentBpm = 65;
            this.moodLockedTimer = this.ctx.currentTime + 10;
        }
    }
};