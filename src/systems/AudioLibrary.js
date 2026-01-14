

// src/systems/AudioLibrary.js
// Version: 2.2 (biblioteca de musicas , elas seram geradas em mp3 e colocadas para Doownload)
// Total de Faixas: 4

window.AudioLibrary = {
    // Afinação Dark Fantasy
    N: {
        'A0': 27.50, 'C1': 32.70, 'E1': 41.20, 'F1': 43.65, 'G1': 49.00, 'A1': 55.00, 'A#1': 58.27, 'B1': 61.74,
        'C2': 65.41, 'E2': 82.41, 'F2': 87.31, 'G2': 98.00, 'A2': 110.00, 'B2': 123.47,
        'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'A#3': 233.08, 'B3': 246.94,
        'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
        'C5': 523.25, 'E5': 659.25, 'G5': 783.99
    },

    // Lista de faixas para o DJ (AudioSystem)
    trackList: ['track_theme_solo', 'track_march_heavy', 'track_ritual_dark', 'track_souls_boss'],

    // =========================================================
    // PARTITURAS
    // =========================================================
    tracks: {
        
        // FAIXA 1: O TEMA (Violoncelo Solitário)
        'track_theme_solo': {
            length: 32, 
            play: function(sys, t, b, bar, beat) {
                const N = window.AudioLibrary.N;
                if (beat === 0) {
                    sys.inst_OrchestralBass(N['E1'], t, 4*b);
                    sys.inst_DarkPad(N['E2'], t, 4*b, 0.15);
                    const localBar = bar % 8;
                    window.AudioLibrary.playNecrolordMelody(sys, t, b, localBar, N);
                }
            }
        },

        // FAIXA 2: A MARCHA (Militar/Doom)
        'track_march_heavy': {
            length: 32,
            play: function(sys, t, b, bar, beat) {
                const N = window.AudioLibrary.N;
                if (beat === 0) {
                    sys.inst_Timpani(t); sys.inst_Timpani(t + 1.5*b); sys.inst_Timpani(t + 3.0*b);
                    sys.inst_OrchestralSnare(t + 2.0*b);
                    const localBar = bar % 8;
                    window.AudioLibrary.playNecrolordMelody(sys, t, b, localBar, N, true);
                    if (bar >= 16) sys.inst_StringsTremolo(N['E5'], t, 4*b);
                }
            }
        },

        // FAIXA 3: O RITUAL (Místico)
        'track_ritual_dark': {
            length: 32,
            play: function(sys, t, b, bar, beat) {
                const N = window.AudioLibrary.N;
                if (beat === 0) {
                    if (bar % 2 === 0) sys.inst_RitualBell(N['B3'], t);
                    sys.inst_GhostChoir(N['E3'], t, 4*b);
                    if (bar >= 16) {
                        sys.inst_PipeOrgan(N['E2'], t, 4*b);
                        sys.inst_PipeOrgan(N['B2'], t, 4*b);
                    }
                }
            }
        },

        // FAIXA 4: SOULS BOSS (Nova! - Estilo Dark Souls)
        'track_souls_boss': {
            length: 32,
            play: function(sys, t, b, bar, beat) {
                const N = window.AudioLibrary.N;

                if (beat === 0) {
                    // 1. A Muralha de Vozes (Coro Tenso)
                    // Alterna entre E (Tônica) e F (Tensão Frígia) a cada compasso
                    const root = (bar % 2 === 0) ? N['E3'] : N['F3'];
                    sys.inst_GhostChoir(root, t, 4*b);
                    
                    // Dobra o coro uma oitava acima para "gritar"
                    if (bar >= 8) sys.inst_GhostChoir(root * 2, t, 4*b);

                    // 2. Órgão Gótico Rápido
                    sys.inst_PipeOrgan(root / 2, t, 4*b); // Baixo do Órgão

                    // 3. Percussão "Esmagadora" (Bumbo Duplo)
                    sys.inst_Timpani(t);
                    sys.inst_Timpani(t + 0.5*b); // Tum-tum rápido
                    sys.inst_Timpani(t + 1.5*b);
                    sys.inst_OrchestralSnare(t + 2.0*b); // Caixa forte no 3

                    // 4. Clímax de Tensão (Violinos Tremendo)
                    // No final da frase (compasso 4 ou 8), toca o Trítono (A# / Bb)
                    if (bar % 4 === 3) {
                        sys.inst_StringsTremolo(N['A#4'], t, 4*b); // O intervalo do diabo
                        sys.inst_RitualBell(N['E5'], t); // Sino de alerta
                    } else {
                        sys.inst_StringsTremolo(N['E5'], t, 4*b);
                    }
                }
            }
        }
    },

    // =========================================================
    // MELODIA PRINCIPAL (Auxiliar)
    // =========================================================
    playNecrolordMelody: function(sys, t, b, localBar, N, isFull = false) {
        const note = (n, time, dur) => {
            sys.inst_SoloCello(n, time, dur);
            if (isFull) sys.inst_SoloCello(n * 2, time, dur);
        };
        // A MELODIA (Mantida igual para consistência narrativa)
        if (localBar === 0) { note(N['E3'], t, 2.0*b); note(N['G3'], t + 2.0*b, 1.0*b); note(N['B3'], t + 3.0*b, 1.0*b); } 
        else if (localBar === 1) { note(N['C4'], t, 3.0*b); note(N['B3'], t + 3.0*b, 1.0*b); }
        else if (localBar === 2) { note(N['A3'], t, 1.5*b); note(N['G3'], t + 1.5*b, 1.0*b); note(N['F3'], t + 2.5*b, 1.5*b); }
        else if (localBar === 3) { note(N['E3'], t, 4.0*b); }
        else if (localBar === 4) { note(N['E3'], t, 1.0*b); note(N['B3'], t + 1.0*b, 1.0*b); note(N['C4'], t + 2.0*b, 1.0*b); note(N['D4'], t + 3.0*b, 1.0*b); }
        else if (localBar === 5) { note(N['E4'], t, 3.0*b); note(N['D4'], t + 3.0*b, 1.0*b); }
        else if (localBar === 6) { note(N['C4'], t, 1.0*b); note(N['B3'], t + 1.0*b, 1.0*b); note(N['A3'], t + 2.0*b, 2.0*b); }
        else if (localBar === 7) { note(N['G3'], t, 1.0*b); note(N['F3'], t + 1.0*b, 1.0*b); note(N['E3'], t + 2.0*b, 2.0*b); }
    },

    getRandomTrack() {
        const idx = Math.floor(Math.random() * this.trackList.length);
        return this.trackList[idx];
    }
};