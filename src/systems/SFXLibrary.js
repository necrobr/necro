

// src/systems/SFXLibrary.js
// Version: 5.0 (Sample-Based Audio Engine)
// Suporte: .WAV, .MP3, .OGG

window.SFXLibrary = {
    ctx: null,
    out: null,
    buffers: {}, // Armazena os áudios decodificados na memória
    loadedCount: 0,
    totalCount: 0,

    // =========================================================
    // 1. CONFIGURAÇÃO DOS ARQUIVOS (MANIFESTO)
    // =========================================================
    // Coloque aqui o caminho para os seus arquivos de áudio
    manifest: {
        // UI
        'click': 'assets/sfx/ui_click.wav',
        'hover': 'assets/sfx/ui_hover.wav',
        'error': 'assets/sfx/ui_error.wav',
        'back': 'assets/sfx/ui_back.wav',
        'success': 'assets/sfx/ui_success.wav',
        'spawn': 'assets/sfx/spawn.wav',
        'logon': 'assets/sfx/logon.wav',
        'coin': 'assets/sfx/coin.wav',
        'victory': 'assets/sfx/victory.wav',
        'portal': 'assets/sfx/portal.wav',
        'step_portal': 'assets/sfx/step_portal.wav',


        // HERÓI
        'step': 'assets/sfx/hero_step_stone.wav', // Passo
        'armor': 'assets/sfx/hero_armor_rattle.wav',
        'sword': 'assets/sfx/weapon_sword_swing.wav',
        'voice_atk': 'assets/sfx/hero_attack_shout.wav',
        'voice_hit': 'assets/sfx/hero_damage_grunt.wav',

        // MONSTROS
        'growl': 'assets/sfx/monster_growl.wav',
        'bite': 'assets/sfx/monster_bite.wav',
        'squish': 'assets/sfx/monster_death_squish.wav',
        'grab': 'assets/sfx/monster_death_squish.wav', // Som de pano/corpo sendo puxado
        //'Nyxara_death': 'assets/sfx/nyxara_death.wav',
        //'Nyxara_attack': 'assets/sfx/nyxara_attack.wav',
        'Nyxara_roar': 'assets/sfx/nyxara_roar.wav',




        // AMBIENTE
        'build': 'assets/sfx/env_build_complete.wav',
        'bell': 'assets/sfx/env_bell.wav',
        'boom': 'assets/sfx/env_explosion.wav',

        // MAGIAS 
        'fire': 'assets/sfx/env_explosion.wav',
        'thunder': 'assets/sfx/env_explosion.wav',
        'void': 'assets/sfx/env_explosion.wav',

        'unit_select': 'assets/sfx/unit_select.wav',  // Clique no servo
        'unit_confirm': 'assets/sfx/unit_confirm.wav', // Clique direito no chão
        'pickaxe': 'assets/sfx/iron_hit.wav',     // Som de metal na pedra
        'chop': 'assets/sfx/chop.wav',     // Som de machado na madeira


    },

    // =========================================================
    // 2. SISTEMA DE CARREGAMENTO
    // =========================================================S

    init(audioContext, destinationNode) {
        this.ctx = audioContext;
        this.out = destinationNode;
        this.buffers = {};
        this.loadAllSounds();
    },

    async loadAllSounds() {
        const fileList = Object.entries(this.manifest);
        this.totalCount = fileList.length;
        this.loadedCount = 0;

        console.log(`[SFXLibrary] Iniciando carregamento de ${this.totalCount} arquivos...`);

        const promises = fileList.map(async ([key, url]) => {
            try {
                const response = await fetch(url);
                if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                const arrayBuffer = await response.arrayBuffer();
                const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);

                this.buffers[key] = audioBuffer;
                this.loadedCount++;
                // console.log(`[SFX] Carregado: ${key}`);
            } catch (error) {
                console.warn(`[SFX] Falha ao carregar som: ${key} (${url})`, error);
            }
        });

        await Promise.all(promises);
        console.log(`[SFXLibrary] Carregamento concluído: ${this.loadedCount}/${this.totalCount} sons prontos.`);
    },

    // =========================================================
    // 3. ENGINE DE REPRODUÇÃO (SAMPLER)
    // =========================================================

    /**
     * Toca um som carregado.
     * @param {string} key - Nome do som no manifesto (ex: 'step')
     * @param {number} volume - Volume (0.0 a 1.0)
     * @param {number} pitchVar - Variação aleatória de tom (0.0 a 0.5). 
     *                            Ex: 0.1 significa +/- 10% de velocidade.
     *                            Isso evita o efeito "metralhadora" robótica.
     */
    playSample(key, volume = 1.0, pitchVar = 0) {
        if (!this.ctx || !this.buffers[key]) return;

        const source = this.ctx.createBufferSource();
        source.buffer = this.buffers[key];

        // Variação de Pitch (Humanização)
        if (pitchVar > 0) {
            // Calcula um valor aleatório entre (1 - pitchVar) e (1 + pitchVar)
            const randomRate = 1.0 + (Math.random() * pitchVar * 2 - pitchVar);
            source.playbackRate.value = randomRate;
        }

        // Controle de Volume
        const gainNode = this.ctx.createGain();
        gainNode.gain.value = volume;

        // Conexões: Source -> Gain -> AudioSystem Master
        source.connect(gainNode);
        gainNode.connect(this.out);

        source.start(0);
    },

    // =========================================================
    // 4. MAPEAMENTO DE MÉTODOS DO JOGO
    // =========================================================
    // O jogo chama estes métodos. Nós redirecionamos para o playSample.

    // --- UI ---
    click() { this.playSample('click', 0.8); },
    hover() { this.playSample('hover', 0.4); },
    error() { this.playSample('error', 0.6); },
    back() { this.playSample('back', 0.6); },

    // --- MOVIMENTO ---
    step() {
        // Variação de pitch alta (0.15) para passos soarem naturais
        this.playSample('step', 0.6, 0.15);

        // 40% de chance de tocar o barulho da armadura junto
        if (Math.random() > 0.6) this.armor();
    },
    nyxara_roar() {
        this.playSample('Nyxara_roar', 1.0, 0.05);
    },
    thunder() {
        this.playSample('thunder', 0.8, 0.1);
    },
    bell() {
        this.playSample('bell', 0.8, 0.1);
    },
    armor() {
        this.playSample('armor', 0.3, 0.1);
    },
    chop() {
        this.playSample('chop', 0.3, 0.1);
    },
    logon() {
        this.playSample('logon', 0.3, 0.1);
    },

    coin() {
        this.playSample('coin');
    },
    victory() {
        this.playSample('victory', 0.8, 0.1);
    },
    // --- FERRAMENTAS ---
    mine_rock() { this.playSample('pickaxe', 0.8, 0.1); },
    pickaxe() { this.mine_rock(); }, // Alias

    chop_wood() { this.playSample('chop', 0.8, 0.1); },

    // --- COMBATE HEROI ---
    sword() {
        this.playSample('sword', 0.7, 0.2);
    },

    voice_grunt() {
        // Esforço leve
        this.playSample('voice_atk', 0.4, 0.1);
    },

    voice_attack() {
        // Grito forte
        this.playSample('voice_atk', 0.8, 0.1);
    },

    // --- MONSTROS ---
    growl() {
        this.playSample('growl', 0.6, 0.2);
    },

    bite() {
        this.playSample('bite', 0.9, 0.1);
    },
    portal() {
        this.playSample('portal', 0.8, 0.1);
    },
    step_portal() {
        this.playSample('step_portal', 0.8, 0.1);
    },
    grab() {
        this.playSample('grab');
    },
    squish() {
        this.playSample('squish', 1.0, 0.1);
    },
    death() { this.squish(); },

    // --- AMBIENTE ---
    build() { this.playSample('build', 0.8); },
    success() { this.playSample('success', 0.7); },
    boom() { this.playSample('boom', 1.0, 0.2); }
};