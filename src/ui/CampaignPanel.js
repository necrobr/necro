// src/ui/CampaignPanel.js
// Version: 3.5.0 (The Chronicler's UI - Full Integration)
// Descrição: Interface imersiva para o acompanhamento da Saga, Ecos e Vontade.
// Sincronizado com CampaignSystem v11.0 e NarrativeSystem v5.5.

window.CampaignPanel = {
    version: "3.5.0",
    isActive: false,
    el: null,
    debugMode: true,

    // =========================================================================
    // 1. INICIALIZAÇÃO E INFRAESTRUTURA
    // =========================================================================

    init() {
        console.group("%c[CampaignPanel] Inicializando Relicário de Crônicas...", "color: #c5a059; font-weight: bold;");
        this.injectStyles();
        this.createButton();
        this.createModal();
        console.log("[CampaignPanel] UI construída com sucesso.");
        console.groupEnd();
    },

    injectStyles() {
        if (document.getElementById('camp-panel-styles-v3-5')) return;
        const style = document.createElement('style');
        style.id = 'camp-panel-styles-v3-5';
        style.innerHTML = `
            /* Botão 📜 no HUD */
            #btn-campaign-log {
                position: fixed; bottom: 130px; right: 25px;
                width: 55px; height: 55px;
                background: radial-gradient(circle, #1a1a1a 0%, #050505 100%);
                border: 2px solid #c5a059; border-radius: 50%;
                cursor: pointer; z-index: 2500;
                display: flex; align-items: center; justify-content: center;
                box-shadow: 0 0 20px rgba(0,0,0,0.9), inset 0 0 10px rgba(197,160,89,0.2);
                transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                font-size: 1.4rem;
            }
            #btn-campaign-log:hover { transform: scale(1.1) rotate(10deg); border-color: #fff; box-shadow: 0 0 30px rgba(197,160,89,0.4); }
            
            /* Notificação de Nova Crônica */
            #btn-campaign-log.new-alert::after {
                content: ''; position: absolute; top: 0; right: 0; width: 15px; height: 15px;
                background: #ff1744; border-radius: 50%; border: 2px solid #000;
                animation: pulse-red 1.5s infinite;
            }

            /* Modal Principal */
            #campaign-modal {
                position: fixed; inset: 0; background: rgba(0,0,0,0.95);
                display: none; align-items: center; justify-content: center;
                z-index: 5000; backdrop-filter: blur(15px);
                opacity: 0; transition: opacity 0.4s ease;
            }
            #campaign-modal.active { display: flex; opacity: 1; }

            .chronicle-container {
                width: 950px; height: 85vh;
                background: #08080a; border: 1px solid #c5a059;
                display: flex; box-shadow: 0 0 100px #000;
                font-family: 'Cinzel', serif; overflow: hidden;
            }

            /* Sidebar: Identidade e Poder */
            .chronicle-sidebar {
                width: 280px; background: #050507; border-right: 1px solid #222;
                padding: 40px 25px; display: flex; flex-direction: column; gap: 30px;
            }
            .sidebar-title { color: #c5a059; font-size: 1.8rem; letter-spacing: 5px; text-align: center; margin: 0; }
            .sidebar-brigade { font-size: 0.7rem; color: #888; text-align: center; letter-spacing: 2px; text-transform: uppercase; margin-top: 5px; }

            /* Grid de Mantos */
            .mantle-display { margin-top: 20px; }
            .mantle-label { color: #555; font-size: 0.6rem; letter-spacing: 2px; margin-bottom: 10px; display: block; }
            .mantle-badges { display: flex; gap: 15px; justify-content: center; }
            .mantle-badge {
                width: 60px; height: 60px; border: 1px solid #333; background: #111;
                display: flex; align-items: center; justify-content: center; font-size: 1.5rem;
                border-radius: 4px; grayscale: 1; opacity: 0.3; transition: 0.5s;
            }
            .mantle-badge.unlocked { grayscale: 0; opacity: 1; border-color: #c5a059; box-shadow: 0 0 15px rgba(197,160,89,0.3); }

            /* Conteúdo Principal */
            .chronicle-main { flex: 1; display: flex; flex-direction: column; background: #0b0b0d; }
            .main-header { padding: 30px 40px; border-bottom: 1px solid #222; display: flex; justify-content: space-between; align-items: center; }
            .main-scroll { flex: 1; padding: 0 40px 40px 40px; overflow-y: auto; scrollbar-width: thin; scrollbar-color: #c5a059 #000; }

            /* Categorias de Quest */
            .quest-category-section { margin-top: 40px; }
            .cat-header { 
                display: flex; align-items: center; gap: 15px; margin-bottom: 20px;
                border-bottom: 1px solid rgba(197,160,89,0.2); padding-bottom: 10px;
            }
            .cat-header h4 { margin: 0; color: #fff; letter-spacing: 3px; font-size: 1rem; }
            .cat-header .line { flex: 1; height: 1px; background: linear-gradient(90deg, #c5a059, transparent); }

            /* Card de Crônica */
            .chronicle-card {
                background: rgba(255,255,255,0.02); border-left: 3px solid #333;
                padding: 20px; margin-bottom: 15px; position: relative;
                transition: 0.3s;
            }
            .chronicle-card.active { border-left-color: #c5a059; background: rgba(197,160,89,0.05); }
            .chronicle-card.completed { border-left-color: #4caf50; opacity: 0.7; }
            
            .ch-card-title { display: block; color: #c5a059; font-size: 0.9rem; font-weight: bold; margin-bottom: 8px; }
            .ch-card-lore { 
                font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; 
                color: #ccc; line-height: 1.3; font-style: italic; 
            }
            .ch-card-obj { margin-top: 12px; font-size: 0.7rem; color: #888; text-transform: uppercase; letter-spacing: 1px; }
            .ch-card-obj b { color: #fff; }

            @keyframes pulse-red { 0% { box-shadow: 0 0 0 0 rgba(255, 23, 68, 0.7); } 70% { box-shadow: 0 0 0 10px rgba(255, 23, 68, 0); } 100% { box-shadow: 0 0 0 0 rgba(255, 23, 68, 0); } }
        `;
        document.head.appendChild(style);
    },

    createButton() {
        if (document.getElementById('btn-campaign-log')) return;
        const btn = document.createElement('div');
        btn.id = 'btn-campaign-log';
        btn.className = 'ui-interactive';
        btn.innerHTML = '📜';
        btn.title = "Abrir Crônicas do Vazio";
        btn.onclick = () => this.toggle();
        document.body.appendChild(btn);
    },

    createModal() {
        if (document.getElementById('campaign-modal')) return;
        const modal = document.createElement('div');
        modal.id = 'campaign-modal';
        modal.innerHTML = `
            <div class="chronicle-container ui-interactive">
                <!-- LATERAL: STATUS DO LORDE -->
                <div class="chronicle-sidebar">
                    <h2 class="sidebar-title">NECRO</h2>
                    <div id="ch-brigade-name" class="sidebar-brigade">Buscando Identidade...</div>
                    
                    <div class="mantle-display">
                        <span class="mantle-label">MANTOS DESPERTOS</span>
                        <div class="mantle-badges">
                            <div class="mantle-badge" id="ch-m-general" title="Manto do General">⚔️</div>
                            <div class="mantle-badge" id="ch-m-sorcerer" title="Manto do Feiticeiro">🔮</div>
                            <div class="mantle-badge" id="ch-m-tyrant" title="Manto do Tirano">🩸</div>
                        </div>
                    </div>

                    <div style="margin-top: auto; border-top: 1px solid #222; padding-top: 20px;">
                        <div id="ch-current-biome" style="color: #4caf50; font-size: 0.75rem; margin-bottom: 5px;">📍 FLORESTA NEGRA</div>
                        <div id="ch-days-count" style="color: #666; font-size: 0.7rem;">ESTABILIDADE: DIA 1</div>
                    </div>
                </div>

                <!-- PRINCIPAL: LISTA DE EVENTOS -->
                <div class="chronicle-main">
                    <div class="main-header">
                        <div style="color: #fff; letter-spacing: 2px; font-size: 1.2rem;">CRÔNICAS DA ENTROPIA</div>
                        <div id="ch-completion-stats" style="font-size: 0.7rem; color: #888;">0 / 0 ANCORADAS</div>
                    </div>
                    
                    <div class="main-scroll" id="chronicle-content-list">
                        <!-- Conteúdo injetado via render() -->
                    </div>

                    <div style="padding: 20px 40px; background: #050507; border-top: 1px solid #222;">
                        <button class="btn-gothic" style="width: 100%; padding: 12px;" onclick="window.CampaignPanel.toggle()">FECHAR REGISTRO</button>
                    </div>
                </div>
            </div>
        `;
        
        // Clique fora para fechar
        modal.onclick = (e) => { if (e.target === modal) this.toggle(); };
        document.body.appendChild(modal);
        this.el = modal;
    },

    // =========================================================================
    // 2. LÓGICA DE CONTROLE E VISIBILIDADE
    // =========================================================================

    setAlert(active) {
        const btn = document.getElementById('btn-campaign-log');
        if (btn) active ? btn.classList.add('new-alert') : btn.classList.remove('new-alert');
    },

    toggle() {
        this.isActive = !this.isActive;
        if (this.isActive) {
            this.setAlert(false);
            this.render();
            this.el.style.display = 'flex';
            setTimeout(() => this.el.classList.add('active'), 10);
            if (window.AudioSystem) window.AudioSystem.play('click');
        } else {
            this.el.classList.remove('active');
            setTimeout(() => this.el.style.display = 'none', 400);
        }
    },

    // =========================================================================
    // 3. RENDERIZAÇÃO E VERIFICAÇÃO DE ESTADOS (O CORAÇÃO)
    // =========================================================================

    render() {
        const GS = window.GameState;
        const CS = window.CampaignSystem;
        
        if (!GS || !CS) {
            console.error("[CampaignPanel] Falha Crítica: GameState ou CampaignSystem ausente.");
            return;
        }

        if (this.debugMode) console.group("[CampaignPanel] Renderizando Crônicas...");

        // 1. Atualizar Identidade e Status Lateral
        document.getElementById('ch-brigade-name').innerText = (GS.brigadeName || "Identidade Perdida").toUpperCase();
        document.getElementById('ch-current-biome').innerText = `📍 ${GS.mapType.replace('_', ' ').toUpperCase()}`;
        document.getElementById('ch-days-count').innerText = `ESTABILIDADE: DIA ${GS.stats.days + 1}`;

        // 2. Atualizar Mantos (Verificação)
        const mantles = ['general', 'sorcerer', 'tyrant'];
        mantles.forEach(m => {
            const badge = document.getElementById(`ch-m-${m}`);
            if (GS.mantleLevels && GS.mantleLevels[m] > 0) {
                badge.classList.add('unlocked');
            } else {
                badge.classList.remove('unlocked');
            }
        });

        // 3. Renderizar Listas de Missões por Categorias
        const list = document.getElementById('chronicle-content-list');
        list.innerHTML = '';

        // --- SEÇÃO: SAGA (HISTÓRIA PRINCIPAL) ---
        this.renderCategory(list, "SAGA DA ÂNCORA", CS.mainStory, CS);

        // --- SEÇÃO: ECOS (SIDE QUESTS) ---
        if (CS.sideQuests && CS.sideQuests.length > 0) {
            this.renderCategory(list, "ECOS DO MUNDO", CS.sideQuests, CS);
        }

        // --- SEÇÃO: VONTADE (DESAFIOS TÉCNICOS) ---
        if (CS.basicTasks && CS.basicTasks.length > 0) {
            this.renderCategory(list, "PROVAS DE VONTADE", CS.basicTasks, CS);
        }

        // Atualizar estatísticas de conclusão
        const totalQuests = CS.mainStory.length + (CS.sideQuests?.length || 0);
        document.getElementById('ch-completion-stats').innerText = `${CS.completedQuestIds.size} / ${totalQuests} CRÔNICAS ANCORADAS`;

        if (this.debugMode) {
            console.log(`- Saga: ${CS.mainStory.length} itens`);
            console.log(`- Completas: ${CS.completedQuestIds.size} itens`);
            console.groupEnd();
        }

        // Scroll suave para a última quest ativa
        setTimeout(() => {
            const lastActive = list.querySelector('.chronicle-card.active');
            if (lastActive) lastActive.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
    },

    /**
     * Renderiza uma seção de categoria (Saga, Ecos ou Vontade)
     */
    renderCategory(container, label, questArray, CS) {
        // Verifica se há pelo menos uma quest desta categoria iniciada ou completa para mostrar a seção
        const relevantQuests = questArray.filter(q => 
            CS.completedQuestIds.has(q.id) || CS.activeQuests.find(active => active.id === q.id)
        );

        if (relevantQuests.length === 0) return;

        const section = document.createElement('div');
        section.className = 'quest-category-section';
        section.innerHTML = `
            <div class="cat-header">
                <h4>${label}</h4>
                <div class="line"></div>
            </div>
        `;

        relevantQuests.forEach(quest => {
            const isCompleted = CS.completedQuestIds.has(quest.id);
            const isActive = CS.activeQuests.find(q => q.id === quest.id);

            const card = document.createElement('div');
            card.className = `chronicle-card ${isCompleted ? 'completed' : 'active'}`;
            
            card.innerHTML = `
                <span class="ch-card-title">${quest.title} ${isCompleted ? '✓' : ''}</span>
                <div class="ch-card-lore">"${quest.narrative || "..."}"</div>
                ${!isCompleted ? `<div class="ch-card-obj">OBJETIVO: <b>${quest.objective}</b></div>` : ''}
            `;
            section.appendChild(card);
        });

        container.appendChild(section);
    }
};

window.CampaignPanel.init();