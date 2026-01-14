// src/systems/NarrativeSystem.js
// Version: 5.5.0 (The Master Director - Full Logic)
// Descrição: Gerencia diálogos, câmeras, títulos e inputs narrativos.
// Sincronizado com CampaignSystem v11.0 e WorldSystem v2.0.

window.NarrativeSystem = {
    version: "5.5.0",
    active: false,
    queue: [],
    currentStep: null,
    isTyping: false,
    canAdvance: false,

    // Configurações de "Feel"
    typingSpeed: 25,
    bubbleEl: null,
    textEl: null,
    nameEl: null,
    overlayEl: null,

    // =========================================================================
    // 1. INICIALIZAÇÃO E INFRAESTRUTURA
    // =========================================================================

    init() {
        console.group("%c[NarrativeSystem] Inicializando Diretor Cinemático...", "color: #c5a059; font-weight: bold;");
        this.createUI();
        this.setupEventListeners();
        console.log("[Narrative] UI e Listeners prontos.");
        console.groupEnd();
    },

    createUI() {
        if (document.getElementById('narrative-overlay')) return;

        // Overlay de Fundo (Escurece o mundo)
        const overlay = document.createElement('div');
        overlay.id = 'narrative-overlay';
        overlay.style.cssText = `
            position: fixed; inset: 0; pointer-events: none; z-index: 9000;
            display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
            padding-bottom: 100px; transition: background 1.5s ease;
            background: rgba(0,0,0,0);
        `;

        // Balão de Fala Estilo "Grimório"
        const bubble = document.createElement('div');
        bubble.id = 'narrative-bubble';
        bubble.style.cssText = `
            width: 600px; background: rgba(5, 5, 8, 0.98); border: 1px solid #c5a059;
            padding: 30px; position: relative; opacity: 0; transform: translateY(30px);
            transition: all 0.6s cubic-bezier(0.23, 1, 0.32, 1); pointer-events: auto;
            box-shadow: 0 20px 60px #000, inset 0 0 30px rgba(197, 160, 89, 0.1);
            border-radius: 2px;
        `;

        bubble.innerHTML = `
            <div id="narr-name" style="color:#c5a059; font-family:'Cinzel'; font-size:0.8rem; letter-spacing:4px; margin-bottom:12px; border-bottom:1px solid #333; padding-bottom:8px; text-transform:uppercase;">LORDE PÁLIDO</div>
            <div id="narr-text" style="color:#ddd; font-family:'Cormorant Garamond'; font-size:1.5rem; line-height:1.3; font-style:italic; min-height:80px;"></div>
            <div id="narr-prompt" style="position:absolute; bottom:15px; right:20px; color:#444; font-size:0.6rem; letter-spacing:2px; opacity:0; transition:0.3s;">[ CLIQUE OU ESPAÇO ]</div>
        `;

        overlay.appendChild(bubble);
        document.body.appendChild(overlay);

        this.overlayEl = overlay;
        this.bubbleEl = bubble;
        this.textEl = document.getElementById('narr-text');
        this.nameEl = document.getElementById('narr-name');
    },

    setupEventListeners() {
        // Interação para avançar diálogos
        window.addEventListener('mousedown', (e) => {
            if (this.active && !e.target.closest('.ui-interactive')) this.handleInput();
        });
        window.addEventListener('keydown', (e) => {
            if (this.active && (e.code === 'Space' || e.code === 'Enter')) {
                e.preventDefault();
                this.handleInput();
            }
        });
    },

    // =========================================================================
    // 2. SISTEMA DE GATILHOS (SCENE DEFINITIONS)
    // =========================================================================

    trigger(sceneId) {
        console.group(`%c[Narrative] Trigger: ${sceneId}`, "color: #00ffff;");
        const GS = window.GameState;
        const hero = GS.player;

        if (!hero) {
            console.warn("[Narrative] Lorde não encontrado. Postergando cena...");
            setTimeout(() => this.trigger(sceneId), 500);
            console.groupEnd();
            return;
        }

        this.queue = [];

        // =========================================================================
        // INTRODUÇÃO E CHEGADA
        // =========================================================================
        'INTRO': (GS, hero) => [
            { type: 'title', title: "NECRO", sub: "A VONTADE DO VAZIO" },
            { type: 'cam', target: hero, zoom: 2.2, duration: 3000 },
            { type: 'speak', name: "Lorde Pálido", text: "Meus átomos finalmente se estabilizaram... mas este plano está sendo digerido pelo Vazio." },
            { type: 'speak', name: "Lorde Pálido", text: "Minha vontade é a única âncora que impede o nada absoluto. Servos! Arrastem a matéria para o Nexus!" },
            { type: 'input', placeholder: "Reivindique o Nome da Legião..." },
            { type: 'speak', name: "Lorde Pálido", text: "Sim... que o domínio da {brigadeName} seja eterno." },
            { type: 'cam', target: hero, zoom: 0.6, duration: 2000 },
            { type: 'finish' }
        ],

            'SWAMP_ARRIVAL': (GS, hero) => [
                { type: 'title', title: "ATO II", sub: "PÂNTANO DA PESTE" },
                { type: 'cam', target: hero, zoom: 1.6, duration: 2500 },
                { type: 'speak', name: "Lorde Pálido", text: "O ar aqui é pesado... saturado de doença. Uma matéria perfeitamente instável para nossas mutações." },
                { type: 'finish' }
            ],

                // =========================================================================
                // EVOLUÇÃO DO NEXUS
                // =========================================================================
                'NEXUS_EVOLVED_2': (GS, hero) => [
                    { type: 'cam', target: window.NarrativeData._getNexusTarget(GS) || hero, zoom: 1.5, duration: 2000 },
                    { type: 'title', title: "A FUNDAÇÃO DE OSSOS", sub: "NEXUS NÍVEL II" },
                    { type: 'speak', name: "Lorde Pálido", text: "O sacrifício agiu como argamassa. A estrutura física agora suporta processos mais complexos." },
                    { type: 'speak', name: "Lorde Pálido", text: "Não podemos mais depender de matéria bruta. Precisamos refinar a carne e o ferro." },
                    { type: 'speak', name: "Lorde Pálido", text: "Construam o Talho e a Câmara Rúnica. A indústria da morte começa agora." },
                    { type: 'cam', target: hero, zoom: 0.8, duration: 1500 },
                    { type: 'finish' }
                ],

                    'NEXUS_EVOLVED_3': (GS, hero) => [
                        { type: 'cam', target: window.NarrativeData._getNexusTarget(GS) || hero, zoom: 1.3, duration: 2500 },
                        { type: 'title', title: "O CORAÇÃO PULSANTE", sub: "NEXUS NÍVEL III" },
                        { type: 'speak', name: "Lorde Pálido", text: "Sinto as linhas ley deste mundo convergindo para este ponto. A Âncora está pesada." },
                        { type: 'speak', name: "Lorde Pálido", text: "A luz das estrelas mortas começa a incomodar nossos inimigos. Eles virão com mais força." },
                        { type: 'speak', name: "Lorde Pálido", text: "Ergam as Torres de Obsidiana e protejam nosso núcleo." },
                        { type: 'cam', target: hero, zoom: 0.8, duration: 1500 },
                        { type: 'finish' }
                    ],

                        'NEXUS_EVOLVED_4': (GS, hero) => [
                            { type: 'cam', target: window.NarrativeData._getNexusTarget(GS) || hero, zoom: 1.2, duration: 3000 },
                            { type: 'title', title: "A CIDADELA NEGRA", sub: "NEXUS NÍVEL IV" },
                            { type: 'speak', name: "Lorde Pálido", text: "A realidade se dobra ao meu redor. Não somos mais sobreviventes... somos conquistadores." },
                            { type: 'speak', name: "Lorde Pálido", text: "Preparem os Assassinos e acumulem Aço Sombrio. O Portal para o próximo plano deve ser aberto." },
                            { type: 'cam', target: hero, zoom: 0.8, duration: 1500 },
                            { type: 'finish' }
                        ],

                            'NEXUS_EVOLVED_5': (GS, hero) => [
                                { type: 'cam', target: window.NarrativeData._getNexusTarget(GS) || hero, zoom: 1.0, duration: 4000 },
                                { type: 'title', title: "O TRONO DO VAZIO", sub: "ASCENSÃO COMPLETA" },
                                { type: 'speak', name: "Lorde Pálido", text: "Perfeito. A geometria deste lugar agora é uma extensão da minha própria mente." },
                                { type: 'speak', name: "Lorde Pálido", text: "Nada neste bioma pode nos ameaçar. Eu sou o Arquiteto, e este mundo é meu jardim de ossos." },
                                { type: 'speak', name: "Lorde Pálido", text: "A Ascensão está completa." },
                                { type: 'cam', target: hero, zoom: 0.6, duration: 2000 },
                                { type: 'finish' }
                            ],

                                // =========================================================================
                                // QUESTS E EVENTOS ESPECÍFICOS
                                // =========================================================================
                                'MEMORY_OF_FIRE': (GS, hero) => [
                                    { type: 'cam', target: hero, zoom: 2.0, duration: 2000 },
                                    { type: 'speak', name: "Lorde Pálido", text: "Estranho... o som viajou longe demais. As árvores... elas tremeram?" },
                                    {
                                        type: 'overlay',
                                        title: "A ALQUIMIA DO MEDO",
                                        text: "O Vazio é o silêncio, mas o medo é o grito.<br>A <b>Fagulha Ancestral</b> foi reacendida.",
                                        tutorial: ["Nova Magia: Fagulha Ancestral (Tecla Q)", "Use o fogo para se defender."],
                                        image: null
                                    }
                                ],

                                    'NYXARA_SUMMONED': (GS, hero) => [
                                        { type: 'title', title: "NYXARA", sub: "A GUARDIÃ DO SILÊNCIO" },
                                        { type: 'cam', target: GS.activeBoss || hero, zoom: 1.5, duration: 4000 },
                                        { type: 'speak', name: "Lorde Pálido", text: "Olhe para ela... enrolada em mentiras de seda prateada. Nyxara! Suas teias não podem prender minha consciência!" },
                                        { type: 'finish' }
                                    ],

                                        'NYXARA_DEATH_DIALOGUE': (GS, hero) => {
                                            const deathSpot = (GS.questData && GS.questData.motherTreeLocation) ? GS.questData.motherTreeLocation : hero;
                                            return [
                                                { type: 'cam', target: deathSpot, zoom: 1.8, duration: 2000 },
                                                { type: 'speak', name: "Lorde Pálido", text: "O silêncio dela é absoluto agora. A teia foi rompida." },
                                                { type: 'title', title: "ATO I CONCLUÍDO", sub: "O CAMINHO PARA O PÂNTANO ESTÁ ABERTO" },
                                                { type: 'finish' }
                                            ];
                                        },

                                            'MANTLE_CHOICE_READY': (GS, hero) => [
                                                { type: 'cam', target: hero, zoom: 2.0, duration: 1500 },
                                                { type: 'speak', name: "Lorde Pálido", text: "Minha vontade cresceu além dos limites deste corpo." },
                                                { type: 'speak', name: "Lorde Pálido", text: "É hora de escolher um aspecto. Devo ser um General, um Feiticeiro ou um Tirano?" },
                                                { type: 'finish' }
                                            ],

                                                'FIRST_BELL_RUNG': (GS, hero) => [
                                                    { type: 'cam', target: hero, zoom: 1.8, duration: 1500 },
                                                    { type: 'speak', name: "Lorde Pálido", text: "Eu ouvi... o primeiro estalo. A realidade rangeu sob a vibração deste osso." },
                                                    { type: 'speak', name: "Lorde Pálido", text: "A Tecelã agora sabe que a Âncora se move. Continuem o ritual!" },
                                                    { type: 'finish' }
                                                ]
    ,



    if(this.queue.length > 0) this.start();
    console.groupEnd();
},

    // =========================================================================
    // 3. EXECUÇÃO CINEMÁTICA
    // =========================================================================

    start() {
    console.log("[Narrative] Iniciando sequência...");
    this.active = true;
    window.GameState.isPaused = true;
    this.bubbleEl.style.display = 'block'; // Garante que existe
    setTimeout(() => this.bubbleEl.classList.add('active'), 10);
    this.overlayEl.style.background = "rgba(0,0,0,0.5)";
    this.next();
},

next() {
    if (this.queue.length === 0) {
        this.end();
        return;
    }

    this.canAdvance = false;
    this.currentStep = this.queue.shift();
    this.processStep(this.currentStep);
},

handleInput() {
    if (this.isTyping) {
        this.completeTyping();
    } else if (this.canAdvance) {
        this.next();
    }
},

// =========================================================================
// 4. PROCESSAMENTO DE CADA TIPO DE PASSO
// =========================================================================

processStep(step) {
    console.log(`[NarrativeStep] Tipo: ${step.type}`);

    switch (step.type) {
        case 'speak':
            this.showDialogue(step);
            break;

        case 'cam':
            this.animateCamera(step);
            break;

        case 'title':
            this.showLargeTitle(step);
            break;

        case 'input':
            this.showInputPanel(step);
            break;

        // --- INTEGRAÇÃO COM LORE OVERLAY (ATUALIZADO) ---
        case 'overlay':
            console.log("[Narrative] Transição para LoreOverlay.");

            if (window.LoreOverlay) {
                // 1. Limpa a UI da Narrativa (Balão e Fundo Escuro)
                // Fazemos isso manualmente para não chamar this.end() que resetaria o 'isPaused'
                this.bubbleEl.style.opacity = "0";
                this.overlayEl.style.background = "rgba(0,0,0,0)";
                this.overlayEl.style.pointerEvents = "none";

                // 2. Transfere o controle para o LoreOverlay
                window.LoreOverlay.show(step.title, step.text, step.tutorial, step.image);

                // 3. Marca a Narrativa como inativa internamente, mas deixa o LoreOverlay cuidar do unpause
                this.active = false;
            } else {
                console.error("❌ ERRO: LoreOverlay não carregado. Encerrando narrativa.");
                this.end();
            }
            break;

        case 'finish':
            this.end();
            break;

        default:
            this.next();
    }
},

// =========================================================================
// 4. MÉTODOS DE AÇÃO (VISUAIS E LÓGICOS)
// =========================================================================

showDialogue(step) {
    this.nameEl.innerText = step.name;

    // Substituição dinâmica de variáveis (ex: {brigadeName})
    let rawText = step.text;
    if (window.GameState.brigadeName) {
        rawText = rawText.replace(/{brigadeName}/g, window.GameState.brigadeName.toUpperCase());
    }

    this.textEl.innerHTML = "";
    this.bubbleEl.style.opacity = "1";
    this.bubbleEl.style.transform = "translateY(0)";
    document.getElementById('narr-prompt').style.opacity = "0";

    this.isTyping = true;
    this.fullText = rawText;
    this.charIndex = 0;
    this.typeLoop();
},

typeLoop() {
    if (!this.isTyping) return;
    if (this.charIndex < this.fullText.length) {
        this.textEl.innerHTML += this.fullText.charAt(this.charIndex);
        this.charIndex++;
        setTimeout(() => this.typeLoop(), this.typingSpeed);
    } else {
        this.completeTyping();
    }
},

completeTyping() {
    this.isTyping = false;
    this.textEl.innerHTML = this.fullText;
    this.canAdvance = true;
    document.getElementById('narr-prompt').style.opacity = "1";
},

showInputPanel(step) {
    this.isTyping = false;
    this.canAdvance = false;
    this.bubbleEl.style.opacity = "1";
    this.bubbleEl.style.transform = "translateY(0)";

    this.textEl.innerHTML = `
            <div style="margin-top:15px; display:flex; flex-direction:column; align-items:center; gap:15px;">
                <input type="text" id="legion-name-input" placeholder="${step.placeholder}" maxlength="20"
                style="background:#000; border:1px solid #c5a059; color:#fff; font-family:'Cinzel'; padding:12px; width:90%; text-align:center; font-size:1.2rem; outline:none; box-shadow: 0 0 10px rgba(197,160,89,0.2);">
                <button id="confirm-name-btn" class="btn-gothic" 
                style="padding:12px 40px; cursor:pointer; background:#c5a059; color:#000; border:none; font-weight:bold; font-family:'Cinzel'; transition:0.2s;">REIVINDICAR IDENTIDADE</button>
            </div>
        `;

    const input = document.getElementById('legion-name-input');
    input.focus();

    document.getElementById('confirm-name-btn').onclick = () => {
        const val = input.value.trim();
        if (val.length >= 3) {
            window.GameState.brigadeName = val;
            window.GameState.saveGame();
            console.log(`[Narrative] Nome definido: ${val}`);
            this.next();
        } else {
            if (window.Notify) window.Notify.show("O nome deve ter ao menos 3 caracteres.", "error");
        }
    };
},

animateCamera(step) {
    const GS = window.GameState;
    const RS = window.RenderSystem;
    if (!step.target || !RS) { this.next(); return; }

    const startX = GS.camera.x;
    const startY = GS.camera.y;
    const startZoom = GS.camera.zoom;

    // Pega as coordenadas isométricas do alvo
    const targetIso = RS.gridToIsoFromPixel(step.target.x, step.target.y);

    const duration = step.duration || 2000;
    let startTime = null;

    const anim = (now) => {
        if (!startTime) startTime = now;
        const progress = Math.min(1, (now - startTime) / duration);
        const ease = 1 - Math.pow(1 - progress, 3); // EaseOutCubic

        GS.camera.x = startX + (targetIso.x - startX) * ease;
        GS.camera.y = startY + (targetIso.y - startY) * ease;
        if (step.zoom) GS.camera.zoom = startZoom + (step.zoom - startZoom) * ease;

        if (progress < 1) requestAnimationFrame(anim);
        else this.next();
    };
    requestAnimationFrame(anim);
},

showLargeTitle(step) {
    const titleWrap = document.createElement('div');
    titleWrap.id = "narrative-title-event";
    titleWrap.style.cssText = `
            position: fixed; inset: 0; display: flex; flex-direction: column;
            align-items: center; justify-content: center; z-index: 9500;
            background: rgba(0,0,0,0.85); opacity: 0; transition: opacity 1.5s;
            pointer-events: none; text-align: center;
        `;

    titleWrap.innerHTML = `
            <h1 style="color:#fff; font-family:'Cinzel'; font-size:4.5rem; letter-spacing:25px; margin:0; text-shadow:0 0 40px #c5a059;">${step.title}</h1>
            <p style="color:#c5a059; font-family:'Cinzel'; font-size:1.3rem; letter-spacing:12px; margin-top:30px; font-weight:bold;">${step.sub || ""}</p>
        `;

    document.body.appendChild(titleWrap);

    if (window.AudioSystem) window.AudioSystem.play('logon');

    setTimeout(() => titleWrap.style.opacity = "1", 100);
    setTimeout(() => {
        titleWrap.style.opacity = "0";
        setTimeout(() => {
            titleWrap.remove();
            this.next();
        }, 1500);
    }, 3500);
},


end() {
    console.log("[Narrative] Finalizando sequência.");
    this.active = false;

    // Esconde visualmente
    this.bubbleEl.classList.remove('active');
    this.bubbleEl.style.opacity = "0";
    this.bubbleEl.style.transform = "translateY(30px)";

    // Libera o mouse
    this.bubbleEl.style.pointerEvents = "none";
    this.overlayEl.style.background = "rgba(0,0,0,0)";
    this.overlayEl.style.pointerEvents = "none";

    setTimeout(() => {
        if (!this.active) this.bubbleEl.style.display = 'none';
    }, 500);

    window.GameState.isPaused = false;

    if (window.CampaignSystem) window.CampaignSystem.renderUI();
},

// --- ADICIONE ESTA FUNÇÃO PARA CORRIGIR O CRASH ---
update() {
    // Função placeholder para compatibilidade com o GameEngine.
    // A lógica de animação atual é baseada em eventos/timers internos,
    // mas o GameLoop precisa que este método exista para não travar.
}

}; // Fim do Objeto NarrativeSystem

window.NarrativeSystem.init();