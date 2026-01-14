// src/data/NarrativeData.js
// Descrição: Contém todos os roteiros, diálogos e definições de cenas.

window.NarrativeData = {
    
    // Helper para calcular posição da câmera no Nexus
    _getNexusTarget: (GS) => GS.nexusPos ? { x: GS.nexusPos.x, y: GS.nexusPos.y - 100 } : null,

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
};