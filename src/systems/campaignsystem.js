// src/systems/CampaignSystem.js
// Version: 11.5.0 (The Sovereign's Chronicles - Evolution Logic)
// Descrição: Orquestrador de evolução. Gerencia desbloqueios, recompensas e fluxo de Atos.

window.CampaignSystem = {
    version: "11.5.0",
    isProcessing: false,
    activeQuests: [],
    completedQuestIds: new Set(),
    checkInterval: null,
    debugMode: true,

    ui: { container: null },

    // =========================================================================
    // 1. DATABASE DE CRÔNICAS (Alinhado com a Escada de Evolução)
    // =========================================================================
    mainStory: [

        // ==========================================
        // ATO I: FLORESTA NEGRA (Fundação)
        // ==========================================
        {
            id: 'saga_arrival',
            category: 'SAGA',
            title: "O Despertar da Âncora",
            objective: "Inicie sua jornada movendo o Lorde.",
            check: (GS) => GS.stats.days >= 0,
            onStart: (GS) => window.CampaignSystem.playCinematic('INTRO')
        },
        {
            id: 'saga_reaping',
            category: 'SAGA',
            title: "A Colheita Primitiva",
            objective: "Obtenha 3 CORPOS de inimigos.",
            check: (GS) => GS.resources.corpses >= 3,
            // ESTA RECOMPENSA LIBERA O REFINO
            reward: {
                souls: 100,
                unlock: ['butcher_table', 'butcher'] // Libera a estrutura e o servo
            }
        },
  {
            id: 'saga_foundation',
            category: 'SAGA',
            title: "A Lei da Carne",
            objective: "Processe matéria orgânica. Tenha 10 CARNES e 10 OSSOS no estoque.",
            // A condição é ter os recursos processados pelo Talho
            check: (GS) => GS.resources.meat >= 10 && GS.resources.bone >= 10,
            
            // CORREÇÃO AQUI: Adicionado 'furnace' na lista de desbloqueios
            reward: { 
                souls: 200, 
                unlock: ['shack', 'skeleton', 'furnace'] 
            },
            onComplete: (GS) => {
                window.Notify.show("Nova Tecnologia Militar: Fornalha de Ossos", "success");
            }
        },

{
            id: 'quest_army_bones',
            category: 'LEGIÃO',
            title: "A Primeira Falange",
            objective: "Construa uma Fornalha de Ossos e invoque 3 Esqueletos.",
            check: (GS) => {
                // 1. Conta os Esqueletos (Unidades Móveis)
                const skeletonCount = GS.entities.filter(e => e.role === 'skeleton').length;

                // 2. Procura a Fornalha (Estrutura Fixa)
                // Verifica no Cache de Workstations OU varre o mapa se necessário
                const hasFurnace = (GS.cache.stockpiles && GS.cache.stockpiles.some(s => s.type === 'furnace')) ||
                                   GS.map.some(row => row.some(c => c.struct && c.struct.type === 'furnace'));

                // Retorna verdadeiro apenas se tiver AMBOS
                return hasFurnace && skeletonCount >= 3;
            },
            reward: { 
                souls: 300, 
                item: 'bone_blade' 
            },
            onComplete: (GS) => {
                window.Notify.show("O Exército se levanta!", "success");
            }
        },
        {
            id: 'saga_bells',
            category: 'SAGA',
            title: "O Grito de Nyxara",
            objective: "Desperte os 3 Sinos de Ossos no mapa.",
            check: (GS) => GS.questData && GS.questData.bellsRung >= 3,
            onComplete: (GS) => window.CampaignSystem.playCinematic('NYXARA_SUMMONED')
        },

        // src/systems/CampaignSystem.js -> dentro de mainStory (após a quest dos sinos)

        {
            id: 'saga_forge_memory',
            category: 'SAGA',
            title: "A Mente como Bigorna",
            objective: "Acesse a Forja (Botão Forja) e ancore a memória 'Domínio da Fagulha'.",
            // Checa se o jogador comprou o upgrade na TechTree
            check: (GS) => GS.techs.includes('ancient_spark_mastery'),
            reward: { 
                souls: 200, 
                mantlePoints: 1 
            },
            onComplete: (GS) => {
                // Dispara o novo LoreOverlay para explicar a evolução
                if (window.LoreOverlay) {
                    window.LoreOverlay.show(
                        "O FOGO OBDECE",
                        "A chama não é mais selvagem. Ela reconhece sua autoridade.<br><br>Você moldou a entropia. O que antes era apenas calor, agora é uma extensão da sua fúria.",
                        [
                            "Dano da Fagulha aumentado em 20%.",
                            "Novas memórias disponíveis na Forja."
                        ]
                    );
                }
            }
        },


        {
            id: 'saga_boss_nyxara',
            category: 'SAGA',
            title: "A Queda da Tecelã",
            objective: "Derrote Nyxara na Árvore Mãe.",
            check: (GS) => GS.questData.nyxaraDefeated === true,
            reward: { mantlePoints: 2, unlock: ['void_gate', 'sawmill', 'runic_smith'] }
        },

        {
            id: 'saga_dark_steel',
            category: 'SAGA', // Principal, pois precisa para o Portal
            title: "Aço do Vazio",
            objective: "Produza 5 barras de Aço Sombrio na Câmara Rúnica.",
            // Requisitos:
            // 1. Ter construído a Câmara (sawmill)
            // 2. Ter invocado o Forjador (runic_smith)
            // 3. Ter produzido o recurso (dark_steel)
            check: (GS) => GS.resources.dark_steel >= 5,
            onStart: (GS) => {
                window.Notify.show("Dica: O Forjador precisa de Ferro Vil para trabalhar.", "info");
            },
            reward: { 
                souls: 1000, 
                unlock: ['void_gate'] // Garante que o portal está liberado
            }
        },

        // ==========================================
        // ATO II: PÂNTANO DA PESTE (Mutação)
        // ==========================================
        {
            id: 'saga_swamp_arrival',
            category: 'SAGA',
            title: "Terras de Lodo",
            objective: "Viaje para o Pântano da Peste.",
            check: (GS) => GS.mapType === 'swamp',
            onStart: (GS) => window.CampaignSystem.playCinematic('SWAMP_ARRIVAL'),
            reward: { souls: 500, unlock: ['flesh_golem'] }
        },
        {
            id: 'saga_bile_extraction',
            category: 'SAGA',
            title: "Alquimia Tóxica",
            objective: "Acumule 100 unidades de Bile Ácida.",
            check: (GS) => GS.resources.bile >= 100,
            reward: { souls: 600, unlock: ['temple', 'cultist'] }
        },
        {
            id: 'saga_purification',
            category: 'SAGA',
            title: "Essência Destilada",
            objective: "Produza 5 Essências de Alma Pura (EAP).",
            check: (GS) => GS.resources.essence_pure >= 5,
            reward: { souls: 1000, unlock: ['tower'] }
        },
        {
            id: 'saga_boss_ghalguroth',
            category: 'SAGA',
            title: "O Quisto Expurgado",
            objective: "Derrote Ghal’Guroth no coração do lodo.",
            check: (GS) => GS.questData.ghalgurothDefeated === true,
            reward: { mantlePoints: 3, unlock: ['assassin'] }
        },

        // ==========================================
        // ATO III: TERRAS MORTAS (Ascensão)
        // ==========================================
        {
            id: 'saga_wasteland_arrival',
            category: 'SAGA',
            title: "O Fim da Matéria",
            objective: "Viaje para as Terras Mortas.",
            check: (GS) => GS.mapType === 'wasteland',
            reward: { souls: 2000, unlock: ['profane_mine'] }
        },
        {
            id: 'saga_dark_marrow',
            category: 'SAGA',
            title: "Medula do Mundo",
            objective: "Extraia 50 Medulas Escuras do solo orgânico.",
            check: (GS) => GS.resources.dark_marrow >= 50,
            reward: { souls: 3000, unlock: ['companion'] }
        },
        {
            id: 'saga_final_altar',
            category: 'SAGA',
            title: "O Arquiteto de Si Mesmo",
            objective: "Construa o Altar Interplanar (Nexus Lvl 5).",
            check: (GS) => GS.nexusLevel >= 5,
            reward: { souls: 10000 },
            onComplete: (GS) => window.Notify.show("O Vazio se curva à sua Vontade!", "success")
        }
    ],

    sideQuests: [
        {
            id: 'ecos_iron',
            category: 'ECOS',
            title: "Metalurgia Vil",
            objective: "Acumule 50 unidades de Ferro Vil.",
            check: (GS) => GS.resources.iron >= 50,
            reward: { souls: 300 }
        }
    ],

    // =========================================================================
    // 2. INICIALIZAÇÃO
    // =========================================================================
    init() {
        console.group("%c[CampaignSystem] Inicializando Orquestrador v11.5...", "color: #c5a059; font-weight: bold;");
        this.injectStyles();
        this.createUI();
        this.loadProgress();

        if (this.activeQuests.length === 0 && this.completedQuestIds.size === 0) {
            this.startQuest('saga_arrival', 'main');
        }

        if (this.checkInterval) clearInterval(this.checkInterval);
        this.checkInterval = setInterval(() => this.update(), 1500);

        console.log("[Campaign] Ciclo de verificação ativo.");
        console.groupEnd();
    },

    update() {
        const GS = window.GameState;
        if (!GS || GS.isPaused || this.isProcessing) return;

        // Atualização das quests ativas
        for (let i = this.activeQuests.length - 1; i >= 0; i--) {
            const quest = this.activeQuests[i];
            if (quest.def && quest.def.check(GS)) {
                this.completeQuest(quest, i);
            }
        }
    },

    // =========================================================================
    // 3. GESTÃO DE ESTADOS E RECOMPENSAS
    // =========================================================================
    startQuest(questId, type = 'main') {
        if (this.completedQuestIds.has(questId)) return;
        if (this.activeQuests.find(q => q.id === questId)) return;

        let questDef = this.mainStory.find(q => q.id === questId) || this.sideQuests.find(q => q.id === questId);
        if (!questDef) return;

        this.activeQuests.push({ id: questId, type, def: questDef });
        if (questDef.onStart) questDef.onStart(window.GameState);
        this.renderUI();
    },

    completeQuest(quest, index) {
        this.isProcessing = true;
        const GS = window.GameState;

        // Feedback Triplo (Visual, Sonoro, Log)
        if (window.AudioSystem) window.AudioSystem.play('victory');
        if (window.Notify) window.Notify.show(`CRÔNICA ANCORADA: ${quest.def.title}`, "success");
        if (window.CampaignPanel) window.CampaignPanel.setAlert(true);

        // Distribuir Recompensas
        if (quest.def.reward) this.distributeReward(quest.def.reward);

        // Callbacks Narrativos
        if (quest.def.onComplete) quest.def.onComplete(GS);

        // Mover para Concluídas
        this.activeQuests.splice(index, 1);
        this.completedQuestIds.add(quest.id);

        // Encadeamento da Saga
        if (quest.type === 'main') {
            const nextIdx = this.mainStory.findIndex(q => q.id === quest.id) + 1;
            const nextQuest = this.mainStory[nextIdx];
            if (nextQuest) setTimeout(() => this.startQuest(nextQuest.id, 'main'), 2000);
        }

        this.isProcessing = false;
        this.renderUI();
        this.saveProgress();
    },

    distributeReward(reward) {
        const GS = window.GameState;

        // 1. Recursos
        for (let key in reward) {
            if (GS.resources[key] !== undefined) GS.addResource(key, reward[key]);
        }

        // 2. Desbloqueios com Efeito de Brilho (Glow)
        if (reward.unlock) {
            const items = Array.isArray(reward.unlock) ? reward.unlock : [reward.unlock];

            if (!GS.newlyUnlocked) GS.newlyUnlocked = [];

            items.forEach(id => {
                if (!GS.unlocked.includes(id)) {
                    GS.unlocked.push(id);
                    GS.newlyUnlocked.push(id); // <--- Ativa o brilho na UI
                    console.log(`[Campaign] Novo Conhecimento: ${id}`);
                }
            });

            // Força a UI a atualizar para mostrar os novos itens com glow
            if (window.UI) {
                window.UI.renderCategoryItems(window.UI.activeCategory);
            }
            if (window.EventBus) window.EventBus.emit('database_updated');
        }

        if (reward.mantlePoints) GS.playerStats.mantlePoints += reward.mantlePoints;
        if (reward.item && window.EquipmentSystem) window.EquipmentSystem.addItem(reward.item);
    },

    // =========================================================================
    // 4. MÉTODOS AUXILIARES
    // =========================================================================
    playCinematic(sceneId) {
        if (window.NarrativeSystem) window.NarrativeSystem.trigger(sceneId);
    },

    renderUI() {
        if (!this.ui.container) return;
        const current = this.activeQuests.find(q => q.type === 'main') || this.activeQuests[0];
        if (current) {
            this.ui.container.innerHTML = `
                <div class="hud-q-cat">${current.def.category}</div>
                <div class="hud-q-title">${current.def.title}</div>
                <div class="hud-q-obj">◈ ${current.def.objective}</div>
            `;
            this.ui.container.style.display = 'block';
        } else {
            this.ui.container.style.display = 'none';
        }
    },

    saveProgress() {
        const data = {
            completedIds: Array.from(this.completedQuestIds),
            activeIds: this.activeQuests.map(q => ({ id: q.id, type: q.type }))
        };
        localStorage.setItem('necro_chronicles_v11', JSON.stringify(data));
    },

    loadProgress() {
        const raw = localStorage.getItem('necro_chronicles_v11');
        if (!raw) return;
        try {
            const data = JSON.parse(raw);
            this.completedQuestIds = new Set(data.completedIds || []);
            this.activeQuests = [];
            if (data.activeIds) {
                data.activeIds.forEach(saved => {
                    let def = this.mainStory.find(q => q.id === saved.id) || this.sideQuests.find(q => q.id === saved.id);
                    if (def) this.activeQuests.push({ id: saved.id, type: saved.type, def: def });
                });
            }
        } catch (e) { console.error("[Campaign] Erro loadProgress:", e); }
    },

    injectStyles() {
        if (document.getElementById('campaign-hud-style')) return;
        const css = `
            #quest-tracker-hud {
                position: fixed; top: 110px; right: 25px; width: 280px;
                background: rgba(10, 10, 15, 0.85); border-left: 3px solid #c5a059;
                padding: 15px; font-family: 'Cinzel', serif; color: #eee;
                pointer-events: none; z-index: 800; box-shadow: -10px 0 30px #000;
            }
            .hud-q-cat { font-size: 0.55rem; color: #888; text-transform: uppercase; letter-spacing: 2px; }
            .hud-q-title { font-size: 0.9rem; color: #c5a059; margin: 4px 0; font-weight: bold; }
            .hud-q-obj { font-family: 'Cormorant Garamond', serif; font-size: 1.1rem; color: #ccc; font-style: italic; }
        `;
        const style = document.createElement('style');
        style.id = 'campaign-hud-style';
        style.innerHTML = css;
        document.head.appendChild(style);
    },

    createUI() {
        if (document.getElementById('quest-tracker-hud')) return;
        const div = document.createElement('div');
        div.id = 'quest-tracker-hud';
        document.body.appendChild(div);
        this.ui.container = div;
    }
};

window.CampaignSystem.init();