// src/systems/WorldSystem.js
// Version: 2.1 (Fix: Narrative API Update)
// Descrição: Gerencia a transição entre biomas, persistência de herói e narrativas de chegada.

window.WorldSystem = {
    // Definição dos Biomas (Atos) conforme o GDD
    biomes: {
        'dark_forest': { 
            name: "Floresta Negra", 
            next: 'swamp', 
            difficulty: 1.0, 
            resMult: 1.0, 
            desc: "Onde o silêncio de Nyxara foi quebrado." 
        },
        'swamp': { 
            name: "Pântano da Peste", 
            next: 'wasteland', 
            difficulty: 1.8, 
            resMult: 1.2, 
            desc: "Terreno tóxico onde a matéria sofre mutações." 
        },
        'wasteland': { 
            name: "Terras Mortas", 
            next: null, 
            difficulty: 3.0, 
            resMult: 2.0, 
            desc: "O fim da realidade. Apenas o metal e a medula restam." 
        }
    },

    init() {
        console.log("[WorldSystem] V2.1 - Motor Interplanar ativo.");
    },

    /**
     * Helper para viajar automaticamente para o próximo bioma na sequência linear.
     */
    travelToNextBiome() {
        const GS = window.GameState;
        const currentData = this.biomes[GS.mapType];
        
        if (currentData && currentData.next) {
            this.travelTo(currentData.next);
        } else {
            window.Notify.show("Não há mais planos conhecidos para além deste.", "warn");
        }
    },

    /**
     * Inicia a sequência de viagem cinematográfica e prepara os dados de persistência.
     */
    travelTo(biomeKey) {
        const GS = window.GameState;
        if (!GS || !this.biomes[biomeKey]) return;

        console.log(`[WorldSystem] Iniciando migração para: ${biomeKey}...`);
        
        // 1. PAUSA O MUNDO E FEEDBACK SONORO
        GS.isPaused = true;
        if (window.AudioSystem) window.AudioSystem.play('void');

        // 2. COLETA DE LEGADO (O que o Vazio não pode consumir)
        const persistence = {
            playerStats: { 
                level: GS.playerStats?.level || 1,
                xp: GS.playerStats?.xp || 0,
                will: GS.playerStats?.will || 0,
                nextLevelWill: GS.playerStats?.nextLevelWill || 500,
                mantlePoints: GS.mantlePoints || 0
            },
            rpg: {
                activeMantle: GS.activeMantle,
                mantleLevels: { ...GS.mantleLevels }
            },
            inventory: [...(GS.inventory || [])],
            equipped: { ...GS.equipped },
            techs: [...(GS.techs || [])],
            unlocked: [...(GS.unlocked || [])], // Mantém blueprints (incluindo os do Arquiteto)
            
            // Economia: Leva apenas recursos raros e 50% das almas (Carry Over)
            resources: {
                souls: Math.floor((GS.resources.souls || 0) * 0.5),
                dark_steel: GS.resources.dark_steel || 0,
                essence_pure: GS.resources.essence_pure || 0,
                essence_impure: GS.resources.essence_impure || 0
            },
            
            stats: { ...GS.stats },
            brigadeName: GS.brigadeName
        };

        // 3. EFEITO VISUAL DE TRANSIÇÃO
        if (window.UI) window.UI.showLoading(`Estabilizando Âncora no ${this.biomes[biomeKey].name}...`);
        
        if (window.Launcher) {
            window.Launcher.fadeTitle(true);
            const gameCont = document.getElementById('game-container');
            if (gameCont) gameCont.style.opacity = "0";
        }

        // Delay para simular a travessia do Vazio
        setTimeout(() => {
            this.executeMigration(biomeKey, persistence);
        }, 2500);
    },

    /**
     * Limpa o estado atual e reconstrói a realidade no novo bioma.
     */
    executeMigration(biomeKey, data) {
        const GS = window.GameState;
        const biomeData = this.biomes[biomeKey];

        // 1. LIMPEZA TOTAL DO MAPA E ENTIDADES (BASE RESET)
        GS.entities = [];
        GS.enemies = [];
        GS.particles = [];
        GS.map = [];
        GS.fowMap = [];
        GS.activeBoss = null;

        // 2. ATUALIZAÇÃO DE BIOMA E DIFICULDADE
        GS.mapType = biomeKey;
        GS.difficulty = biomeData.difficulty;

        // 3. RESTAURAÇÃO DE RECURSOS (Básicos resetam, Raros ficam)
        GS.resources = { 
            ...window.CONFIG.INITIAL_RESOURCES, 
            ...data.resources 
        };

        // 4. RESTAURAÇÃO DE RPG E PROGRESSÃO
        GS.playerStats = data.playerStats;
        GS.mantlePoints = data.playerStats.mantlePoints;
        GS.mantleLevels = data.rpg.mantleLevels;
        GS.activeMantle = data.rpg.activeMantle;
        GS.techs = data.techs;
        GS.unlocked = data.unlocked;
        GS.inventory = data.inventory;
        GS.equipped = data.equipped;
        GS.stats = data.stats;
        GS.brigadeName = data.brigadeName;

        // 5. GERAÇÃO DO NOVO MUNDO
        if (window.MapSystem) {
            window.MapSystem.generate(biomeKey);
        }

        // 6. REINICIALIZAÇÃO DO HERÓI (Cura e Stats)
        if (GS.player) {
            GS.player.hp = GS.player.maxHp;
            // Reposiciona o player no novo Nexus (Setado pelo MapSystem)
            if (GS.nexusPos) {
                GS.player.x = GS.nexusPos.x;
                GS.player.y = GS.nexusPos.y + 128;
            }
        }

        if (window.EquipmentSystem) {
            window.EquipmentSystem.recalculatePlayerStats();
        }

        // 7. FINALIZAÇÃO CINEMATOGRÁFICA
        if (window.Launcher) {
            window.Launcher.fadeTitle(false);
            const gameCont = document.getElementById('game-container');
            if (gameCont) gameCont.style.opacity = "1";
        }
        
        window.UI.hideLoading();
        GS.isPaused = false;
        GS.saveGame(); // Ancoragem forçada do novo estado

        console.log(`[WorldSystem] Migração concluída: Bem-vindo ao ${biomeData.name}.`);

        // 8. DISPARA NARRATIVA DE CHEGADA
        if (window.NarrativeSystem) {
            setTimeout(() => this.playArrivalNarrative(biomeKey), 1000);
        }
    },

    /**
     * Controla os diálogos iniciais de cada bioma para imersão narrativa.
     */
    playArrivalNarrative(biomeKey) {
        const NS = window.NarrativeSystem;
        const GS = window.GameState;
        const hero = GS.player;

        const dialogues = {
            'swamp': [
                { name: "Lorde Pálido", text: "O ar aqui é pesado... saturado de doença e decadência." },
                { name: "Arrastador", text: "Muitos corpos antigos sob o lodo, mestre... matéria abundante para o Talho." },
                { name: "Lorde Pálido", text: "Encontrem os poços de ácido. Nossa evolução exige a mutação deste pântano." }
            ],
            'wasteland': [
                { name: "Lorde Pálido", text: "Apenas poeira e metal retorcido. O fim dos tempos chegou aqui primeiro." },
                { name: "Lorde Pálido", text: "Preparem as defesas. Sinto a consciência do Arquiteto me observando." }
            ],
            'dark_forest': [
                { name: "Lorde Pálido", text: "Retornamos à origem... mas as sombras parecem mais densas agora." }
            ]
        };

        const script = dialogues[biomeKey] || dialogues['dark_forest'];

        NS.queue = [
            { type: 'cam_focus', target: hero, zoom: 1.5, duration: 1500 }
        ];

        script.forEach(line => {
            let speaker = hero;
            if (line.name === "Arrastador") speaker = GS.entities.find(e => e.role === 'harvester') || hero;
            
            NS.queue.push({ 
                type: 'speak', 
                entity: speaker, 
                name: line.name, 
                text: line.text, 
                duration: 4500 
            });
        });

        NS.queue.push({ type: 'cam_reset', zoom: 0.6, duration: 2000 });
        NS.queue.push({ type: 'finish' });

        NS.active = true;
        GS.isPaused = true;
        
        // --- CORREÇÃO AQUI: Mudou de nextStep() para next() ---
        NS.next(); 
    }
};

console.log("[WorldSystem] v2.1 carregado (Narrativa Corrigida).");