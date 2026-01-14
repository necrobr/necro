/**
 * @file src/core/Database.js
 * @version 5.0 - Logistics & Refinement Update
 * @description Banco de dados mestre. Define unidades, estruturas, receitas e custos.
 * Inclui a nova hierarquia: Coletores (Tier 0) -> Refinadores (Tier 1).
 */

window.DB = {
    // =========================================================================
    // 1. CATEGORIAS DE UI (Abas do Grimório)
    // =========================================================================
    categories: {
        infra: { label: 'INFRA', icon: '🏗️', desc: 'Logística, Extração e Armazenamento.' },
        prod: { label: 'REFINO', icon: '🥩', desc: 'Processamento de Matéria e Essência.' },
        mil: { label: 'LEGIÃO', icon: '⚔️', desc: 'Unidades de Combate e Defesa.' },
        magic: { label: 'RITUAL', icon: '🔮', desc: 'Estruturas de Poder e Ascensão.' },
        special: { label: 'ELITE', icon: '👑', desc: 'Comandantes e Guardas Pessoais.' }
    },

    // =========================================================================
    // 2. SERVOS E UNIDADES (A LEGIÃO)
    // =========================================================================
    servants: {
        // --- TIER 0: COLETORES (Rápidos e Exploradores) ---

        lumberjack: {
            name: 'Serviçal Acorrentado',
            role: 'lumberjack',
            tier: 0, // COLETOR
            cat: 'infra',
            spriteId: 'img_lumberjack',
            icon: '🪓',
            cost: { souls: 20 },
            hp: 120,
            speed: 3.8, // Veloz para buscar madeira longe
            maxCapacity: 15,
            frameCount: 3,
            popWeight: 1,
            recipe: { workstation: 'tree' },
            desc: 'Coleta Madeira Negra nos confins da floresta.'
        },

        builder: {
            name: 'Minerador Vil',
            role: 'builder',
            cat: 'infra',
            spriteId: 'img_harvester',
            tier: 0, // COLETOR
            popWeight: 1,
            icon: '⛏️',
            cost: { souls: 25 },
            hp: 150,
            speed: 3.5,
            maxCapacity: 10,
            frameCount: 3,
            desc: 'Extrai Ferro Vil das rochas profundas.'
        },

        harvester: {
            name: 'Arrastador',
            role: 'harvester',
            cat: 'infra',
            spriteId: 'img_harvester',
            icon: '🧟',
            tier: 0, // COLETOR
            cost: { souls: 30 },
            hp: 180,
            popWeight: 1,
            speed: 3.2,
            maxCapacity: 1, // Carrega apenas um corpo por vez
            frameCount: 3,
            recipe: { workstation: 'corpse' },
            desc: 'Recolhe a matéria orgânica (Corpos) dos campos de batalha.'
        },

        // --- TIER 1: REFINADORES (Lentos, focados em logística interna) ---

        butcher: {
            name: 'O Esfolador',
            role: 'butcher',
            cat: 'prod',
            spriteId: 'img_butcher',
            icon: '🔪',
            cost: { souls: 60, wood: 20 },
            hp: 150,
            tier: 1, // REFINADOR
            popWeight: 1,
            speed: 2.8, // Lento, circula apenas dentro da base
            maxCapacity: 1,
            frameCount: 3,
            recipe: {
                input: { corpses: 1 },
                output: { meat: 6, bone: 4, essence_impure: 1 },
                workstation: 'butcher_table'
            },
            desc: 'Trabalha no Talho. Converte Corpos em Carne e Ossos.'
        },

        runic_smith: {
            name: 'Forjador de Sombras',
            role: 'runic_smith',
            cat: 'prod',
            spriteId: 'img_butcher', // Placeholder visual
            icon: '🔥',
            cost: { souls: 100, iron: 30 },
            hp: 200,
            tier: 1, // REFINADOR
            speed: 2.6,
            popWeight: 1,
            maxCapacity: 5,
            frameCount: 3,
            recipe: {
                input: { iron: 5 },
                output: { dark_steel: 1 },
                workstation: 'sawmill' // Nome interno da estrutura Câmara Rúnica
            },
            desc: 'Trabalha na Câmara Rúnica. Refina Ferro em Aço Sombrio.'
        },

        cultist: {
            name: 'Sacerdote Sangrento',
            role: 'cultist',
            cat: 'prod',
            spriteId: 'img_hierofantes_walk',
            icon: '🩸',
            popWeight: 1,
            cost: { souls: 150, meat: 50 },
            hp: 100,
            tier: 1, // REFINADOR
            speed: 2.4,
            maxCapacity: 2,
            frameCount: 3,
            recipe: {
                input: { essence_impure: 5 },
                output: { essence_pure: 1 },
                workstation: 'temple'
            },
            desc: 'Trabalha no Templo. Purifica almas em Essência Pura.'
        },

        // --- MILITAR E ELITE ---

        skeleton: {
            name: 'Falange de Ossos', role: 'skeleton', cat: 'mil',
            spriteId: 'img_monster', icon: '💀',
            cost: { souls: 40, bone: 15 },
            hp: 350, damage: 22, speed: 3.4,
            popWeight: 1,
            desc: 'Infantaria básica de ossos reanimados.'
        },

        flesh_golem: {
            name: 'Monstro Amassado', role: 'flesh_golem', cat: 'mil',
            spriteId: 'img_monster', icon: '🧟‍♂️',
            cost: { souls: 90, meat: 80 },
            hp: 1300, damage: 45, speed: 2.0,
            popWeight: 2,
            desc: 'Tanque massivo de carne podre. Absorve grande dano.'
        },

        assassin: {
            name: 'O Ceifador', role: 'assassin', cat: 'special',
            spriteId: 'img_sombrios_walk', icon: '🗡️',
            cost: { souls: 500, dark_steel: 20, essence_pure: 1 },
            hp: 650, damage: 130, speed: 6.0,
            popWeight: 3,
            desc: 'Unidade de Elite. Executa contratos de morte em alvos específicos.'
        },

        companion: {
            name: 'O Devoto', role: 'companion', cat: 'special',
            spriteId: 'img_heroi_idle', icon: '👹',
            cost: { souls: 600, dark_steel: 10, essence_pure: 2 },
            hp: 900, damage: 70, speed: 5.0,
            popWeight: 4,
            desc: 'O Companheiro oficial. Leal e protetor do Lorde Pálido.'
        }
    },


    // Adicionar ao src/core/Database.js dentro de window.DB = { ... }

    items: {
        // --- ARMAS ---
        'rusty_sword': {
            name: "Espada Enferrujada",
            type: "weapon",
            icon: "🗡️",
            cost: { souls: 50, iron: 10 },
            stats: { damage: 5 },
            desc: "Uma lâmina velha, mas melhor que nada."
        },
        'bone_blade': {
            name: "Lâmina de Osso",
            type: "weapon",
            icon: "🦴",
            cost: { bone: 200 },
            tier: 2,
            cost: { souls: 2000, bone: 1000 },
            stats: { damage: 12, speed: 0.1 },
            bleedChance: 0.35,  // 35% de chance
            bleedDamage: 5,     // Dano por tick
            bleedDuration: 180, // 3 segundos
            desc: 'As runas esculpidas em osso impedem que as feridas do Vazio se fechem.'
        },
        'dark_steel_blade': {
            name: "Lâmina de Aço Sombrio",
            type: "weapon",
            icon: "⚔️",
            stats: { damage: 25, lifesteal: 0.05 },
            desc: "Corta a carne e a alma."
        },

        // --- ARMADURAS ---
        'ragged_tunic': {
            name: "Túnica Esfarrapada",
            type: "armor",
            icon: "👕",
            cost: { souls: 50, iron: 10 },
            stats: { defense: 2, maxHp: 50 },
            desc: "Pouca proteção contra o frio do Vazio."
        },
        'bone_plate': {
            name: "Peitoral de Ossos",
            type: "armor",
            icon: "🩻",
            cost: { souls: 200, iron: 10 },
            stats: { defense: 8, maxHp: 150 },
            desc: "Ossos fundidos oferecem resistência sólida."
        },

        // --- ARTEFATOS/RELICS ---
        'ring_of_greed': {
            name: "Anel da Ganância",
            type: "relic",
            icon: "💍",
            cost: { souls: 200, iron: 10 },
            stats: { speed: 0.2 },
            desc: "Você sente uma vontade de correr..."
        },
        'nyxara_eye': {
            name: "Olho de Nyxara",
            type: "relic",
            icon: "🧿",
            cost: { souls: 2000, bone: 100, iron: 10 },
            stats: { magic_power: 10, lifesteal: 0.02 },
            desc: "Ainda se move..."
        },
        // AdicIONAIS ITENS NOVOS PARA A VERSÃO 5.0
        // --- ARMAS ---
        'iron_scythe': { name: "Gadanho de Ferro Vil", type: 'weapon', stats: { damage: 15 }, cost: { souls: 200, iron: 10 }, icon: '⚔️', desc: "Uma lâmina pesada infundida com essência vil." },
        'void_blade': { name: "Lâmina do Vazio", type: 'weapon', stats: { damage: 45, lifesteal: 0.05 }, cost: { souls: 1000, essence_pure: 2 }, icon: '🗡️', desc: "Corta através da própria estrutura da realidade." },

        // --- RELÍQUIAS / ACESSÓRIOS ---
        'soul_pendant': { name: "Pendente de Almas", type: 'relic', stats: { maxWill: 100 }, cost: { souls: 500, bone: 20 }, icon: '📿', desc: "Aumenta o limite de Vontade do Lorde." },
        'cinder_boots': { name: "Botas de Cinza", type: 'boots', stats: { speed: 0.5 }, cost: { souls: 300, meat: 50 }, icon: '🥾', desc: "Permite caminhar sobre o lodo sem afundar." },

        // src/core/Database.js
        // --- TIER 1: FLORESTA ---
        'bone_plate': { name: "Peitoral de Ossos", type: 'armor', stats: { defense: 5, maxHp: 100 }, cost: { souls: 200, bone: 50 }, icon: '🩻', desc: "Ossos fundidos oferecem proteção básica." },

        // --- TIER 2: PÂNTANO ---
        'caustic_blade': { name: "Lâmina Cáustica", type: 'weapon', stats: { damage: 25, bleedChance: 0.2 }, cost: { souls: 600, iron: 40 }, icon: '🧪', desc: "Infundida com bile, causa feridas que não fecham." },
        'void_relic': { name: "Relíquia do Vazio", type: 'relic', stats: { magicPower: 1.5, thirstRate: -0.1 }, cost: { souls: 1000, essence_pure: 2 }, icon: '🧿', desc: "Sua sede de almas cresce mais devagar." },
        'swamp_boots': { name: "Passo do Lodo", type: 'boots', stats: { speed: 0.8 }, cost: { souls: 400, meat: 100 }, icon: '🥾', desc: "Botas pesadas para não afundar no pântano." }

    },
    // =========================================================================
    // 3. ESTRUTURAS (O DOMÍNIO)
    // =========================================================================
    buildings: {
        nexus: {
            name: 'Fonte de Poder Primordial',
            type: 'nexus',
            cat: 'magic',
            spriteId: 'img_nexus',
            icon: '🏰',
            hp: 50000,
        sizeByLevel: {
            1: { w: 1, h: 1, sprite: 'img_nexus' },
            2: { w: 3, h: 3, sprite: 'img_nexus_2' }, // Certifique-se de ter esses assets no Boot
            3: { w: 4, h: 4, sprite: 'img_nexus_3' }
        },

            // NOVO: Ajuste Visual (Pixels)
            // Se o prédio parece torto para a esquerda, aumente X.
            // Se o prédio parece "enterrado", diminua Y.
            // Precisa descer MUITO. Tente valores como 32, 48 ou 64.
            visualOffset: {  x: 2, y: 30 }, isWorkstation: true,
            desc: 'O Coração do Domínio. Hub central de todas as almas.'
        },

        stockpile: {
            name: 'Câmara dos Despojos',
            type: 'despojos',
            cat: 'infra',
            spriteId: 'despojos',
            icon: '📦',
            cost: { wood: 100 },
            hp: 2500,
            size: { w: 3, h: 3},
            visualOffset: {x: 0, y: 102 },

            storageBonus: { wood: 1000, iron: 500, corpses: 50, meat: 1000, bone: 1000 },
            desc: 'Pilha de organização. Pode ser filtrada para tipos específicos de recurso.'
        },

        butcher_table: {
            name: 'Talho dos Exumados',
            type: 'talho',
            cat: 'prod',
            spriteId: 'talho',
            icon: '🥩',
            cost: { wood: 150, iron: 20 },
            hp: 1200,
            size: { w: 0, h: 24 },
            isWorkstation: true,
            desc: 'Onde o Esfolador processa corpos em Carne e Ossos.'
        },

        sawmill: {
            name: 'Câmara Rúnica',
            type: 'sawmill',
            cat: 'prod',
            spriteId: 'shack',
            icon: '✨',
            cost: { iron: 200, souls: 300, wood: 100 },
            hp: 2200,
            size: { w: 2, h: 2 },
            isWorkstation: true,
            desc: 'Onde o Forjador de Sombras refina Ferro em Aço Sombrio.'
        },

        temple: {
            name: 'Templo da Devoção Sangrenta',
            type: 'temple',
            cat: 'prod',
            spriteId: 'img_ruin_arch',
            icon: '⛩️',
            cost: { bone: 400, essence_impure: 50 },
            hp: 4500,
            size: { w: 3, h: 3 },
            isWorkstation: true,
            desc: 'Onde o Sacerdote Sangrento cria Essência de Alma Pura.'
        },

        furnace: {
            name: 'Fornalha de Ossos',
            type: 'furnace',
            cat: 'mil',
            spriteId: 'img_ruin_pillar',
            icon: '🔥',
            cost: { iron: 80, bone: 50 },
            hp: 3000,
            size: { w: 2, h: 2 },
            isWorkstation: true,
            desc: 'Moldes profanos para criar a Infantaria e Golems.'
        },

        shack: {
            name: 'Cela Santuário',
            type: 'shack',
            cat: 'infra',
            spriteId: 'shack',
            icon: '🛖',
            cost: { wood: 120 },
            hp: 800,
            popBonus: 3,
            size: { w: 1, h: 1 }, 
    visualOffset: { x: 0, y: 0 },

            desc: 'Aumenta o limite populacional da Legião (+3 Servos).'
        },

        tower: {
            name: 'Torre de Obsidiana',
            type: 'tower',
            cat: 'mil',
            spriteId: 'img_ruin_pillar',
            icon: '⚡',
            cost: { dark_steel: 40, runic_bone: 20, souls: 500 },
            hp: 3500,
            size: { w: 1, h: 1 },
                        size: { w: 0, h: 16 },

            desc: 'Defesa Automática. Dispara raios de energia do Vazio.'
        },
        mother_tree: {
            name: 'A Árvore Mãe',
            type: 'mother_tree',
            cat: 'special',
            spriteId: 'img_tree_dead_tall_1', // Use um asset existente
            hp: 5000,
            size: { w: 4, h: 4 },
            desc: 'O trono de Nyxara, a Tecelã.'
        },

        bone_bell: {
            name: 'Sino de Ossos',
            type: 'bone_bell',
            cat: 'special',
            spriteId: 'img_ruin_pillar', // Use um asset existente
            hp: 1000,
            size: { w: 1, h: 1 },
            desc: 'Um sino profano que ecoa no Vazio.'
        },

        void_gate: {
            name: "Portal das Fendas",
            type: "void_gate",
            cat: "magic",
            spriteId: "img_struct_gate",
            icon: "🌀",
            cost: { souls: 1000, dark_steel: 10 },
            hp: 5000,
            size: { w: 3, h: 3 },
            desc: "Estrutura interplanar capaz de mover a Âncora de Realidade para outro bioma."
        },


        ley_node: {
            name: 'Nodo de Linha Ley',
            type: 'ley_node',
            cat: 'special',
            spriteId: 'img_ruin_pillar', // Reutilizando sprite de ruína por enquanto
            icon: '✨',
            size: { w: 2, h: 2 },
            hp: 9999,
            desc: 'Um ponto de convergência mágica natural.',
            isQuestTarget: true, // Pode ser usado em quests futuras
            isActivated: false
        },


        // --- MERCADORES (Físico no Mapa) ---
        'bone_caravan': {
            name: 'Caravana de Ossos',
            type: 'bone_caravan',
            cat: 'special',
            spriteId: 'img_struct_caravan', // Imagem que aparece no MAPA
            size: { w: 2, h: 2 },
            hp: 5000,
            desc: 'Mercadores nômades. Aproxime-se para negociar.'
        },

        'void_altar': {
            name: 'Altar do Vazio',
            type: 'void_altar',
            cat: 'special',
            spriteId: 'img_struct_altar',
            size: { w: 2, h: 2 },
            hp: 8000,
            desc: 'Um monumento que permite trocas de essências raras.'
        },

        // --- NOVOS POIs (Pontos de Interesse) ---
        ancient_obelisk: {
            name: 'Obelisco Arcaico',
            type: 'ancient_obelisk',
            cat: 'special',
            spriteId: 'img_struct_obelisk',
            size: { w: 1, h: 1 },
            hp: 2000,
            isQuestTarget: true, // Pode ser usado para dar buffs ou XP
            desc: 'Um monumento que pulsa com energia residual do Arquiteto.'
        },
        soul_well: {
            name: 'Poço de Almas',
            type: 'soul_well',
            cat: 'special',
            spriteId: 'img_struct_well',
            size: { w: 2, h: 2 },
            hp: 3000,
            desc: 'Um reservatório natural de almas perdidas.'
        },
        collapsed_crypt: {
            name: 'Cripta Desmoronada',
            type: 'collapsed_crypt',
            cat: 'special',
            spriteId: 'img_struct_crypt',
            size: { w: 3, h: 3 },
            hp: 15000,
            desc: 'Ruínas perigosas. Pode conter tesouros ou emboscadas.'
        }
    },

    // =========================================================================    
    // 4. INIMIGOS (CRIATURAS DO VAZIO)                         
    // =========================================================================

    enemies: {
        // =========================================================================
        // ATO I: FLORESTA NEGRA (Sombras e Decadência)
        // =========================================================================
        scavenger: {
            name: 'Abutre do Vazio',
            role: 'enemy',
            biome: 'dark_forest',
            spriteId: 'img_abutre',
            hp: 80, damage: 8, speed: 4.0, frameCount: 6,
            desc: 'Sombras aladas que cercam servos isolados.'
        },
        void_caster: {
            name: 'Arauto do Vazio',
            role: 'enemy',
            biome: 'dark_forest',
            spriteId: 'img_arauto',
            hp: 350, damage: 25, speed: 2.5, frameCount: 6,
            desc: 'Sacerdote sem rosto que dispara agulhas de energia.'
        },
        void_tank: {
            name: 'Golias de Obsidiana',
            role: 'enemy',
            biome: 'dark_forest',
            spriteId: 'img_golias',
            hp: 850, damage: 45, speed: 1.5, frameCount: 6,
            desc: 'Massa de pedra e ossos imune a knockback leve.'
        },
        corrupted_echo: {
            name: 'Eco Corrompido',
            role: 'enemy',
            biome: 'dark_forest',
            spriteId: 'img_eco',
            hp: 150, damage: 30, speed: 5.5, frameCount: 6,
            desc: 'Assassino invisível que ataca quando a Sede está alta.'
        },

        // =========================================================================
        // ATO II: PÂNTANO DA PESTE (Químico e Tóxico)
        // =========================================================================
        larval_worm: {
            name: 'Verme Larvar',
            role: 'enemy',
            biome: 'swamp',
            spriteId: 'img_verme',
            hp: 120, damage: 12, speed: 3.5, frameCount: 6,
            special: 'acid_death', // Explode em ácido ao morrer
            desc: 'Criatura inchada que derrete ao ser abatida.'
        },
        ether_sucker: {
            name: 'Sugador de Éter',
            role: 'enemy',
            biome: 'swamp',
            spriteId: 'img_sugador',
            hp: 400, damage: 5, speed: 2.8, frameCount: 6,
            special: 'will_drain', // Drena Vontade do Lorde
            desc: 'Vincula-se ao Lorde para impedir a conjuração de magias.'
        },
        void_sentinel: {
            name: 'Sentinela do Nada',
            role: 'enemy',
            biome: 'swamp',
            spriteId: 'img_sentinela',
            hp: 1500, damage: 60, speed: 1.2, frameCount: 6,
            special: 'silence_aura', // Impede rituais perto dele
            desc: 'Sua presença impede que almas sejam sacrificadas.'
        },

        // =========================================================================
        // ATO III: TERRAS MORTAS (Body Horror Total)
        // =========================================================================
        the_spasm: {
            name: 'O Espasmo',
            role: 'enemy',
            biome: 'wasteland',
            spriteId: 'img_spasm',
            hp: 200, damage: 20, speed: 6.5, frameCount: 6,
            desc: 'Massa de braços desarticulados. Extremamente veloz.'
        },
        the_murmur: {
            name: 'O Murmúrio',
            role: 'enemy',
            biome: 'wasteland',
            spriteId: 'img_murmur',
            hp: 600, damage: 40, speed: 2.0, frameCount: 6,
            special: 'stun_sound', // Atordoa unidades com som
            desc: 'Coluna de bocas que dispara ondas sônicas de agonia.'
        },
        the_amalgam: {
            name: 'A Amálgama',
            role: 'enemy',
            biome: 'wasteland',
            spriteId: 'img_amalgama',
            hp: 2500, damage: 70, speed: 1.0, frameCount: 6,
            special: 'split_on_death', // Divide-se em 2 Espasmos ao morrer
            desc: 'Pilha de corpos fundidos que rola sobre a base.'
        },
        minor_reflection: {
            name: 'Reflexo Menor',
            role: 'enemy',
            biome: 'wasteland',
            spriteId: 'img_reflection',
            hp: 800, damage: 50, speed: 4.5, frameCount: 6,
            special: 'mimic_spell', // Usa Bola de Fogo Lvl 1
            desc: 'Uma cópia instável do Lorde Pálido.'
        }
    },

    // =========================================================================
    // 5. MANTOS (ÁRVORES DE TALENTO - RPG)
    // =========================================================================
    mantles: {
        general: {
            name: "Manto do General",
            color: "#81c784",
            icon: "⚔️",
            desc: "Foco em quantidade, logística e controle de território.",
            tiers: [
                { level: 1, name: "Logística Óssea", effect: { type: 'stat', stat: 'maxPop', value: 5 }, desc: "+5 População Máxima." },
                { level: 2, name: "Marcha Forçada", effect: { type: 'stat', stat: 'aura_speed', value: 1.15 }, desc: "Servos próximos ao Lorde movem 15% mais rápido." },
                { level: 3, name: "Legião Eterna", effect: { type: 'unlock', skill: 'mass_resurrect' }, desc: "Habilidade: Reanima todos os corpos próximos." }
            ]
        },
        sorcerer: {
            name: "Manto do Feiticeiro",
            color: "#64b5f6",
            icon: "🔮",
            desc: "Foco em manipulação do Vazio e magias de destruição.",
            tiers: [
                { level: 1, name: "Mente Fria", effect: { type: 'stat', stat: 'thirst_rate', value: 0.8 }, desc: "Sede de Almas cresce 20% mais devagar." },
                { level: 2, name: "Eco Arcano", effect: { type: 'stat', stat: 'magic_power', value: 1.3 }, desc: "+30% Dano de Magias." },
                { level: 3, name: "Singularidade", effect: { type: 'unlock', skill: 'void_hole' }, desc: "Habilidade: Cria um buraco negro que suga inimigos." }
            ]
        },
        tyrant: {
            name: "Manto do Tirano",
            color: "#e57373",
            icon: "🩸",
            desc: "Foco no combate direto do Lorde e dano massivo.",
            tiers: [
                { level: 1, name: "Lâmina Sedenta", effect: { type: 'stat', stat: 'lifesteal', value: 0.15 }, desc: "15% do Dano do Lorde vira Vida." },
                { level: 2, name: "Golpe Titânico", effect: { type: 'stat', stat: 'cleave_damage', value: 1.0 }, desc: "Ataques básicos atingem todos em volta." },
                { level: 3, name: "Avatar", effect: { type: 'unlock', skill: 'giant_form' }, desc: "Habilidade: Transforma-se em um Colosso invulnerável." }
            ]
        }


    },

    // =========================================================================
    // 6. ARTES SOMBRIAS (MAGIAS E CONJURAÇÕES)
    // =========================================================================
    spells: {


        // --- ATO I: FLORESTA NEGRA (O Despertar) ---
        'ancient_spark': {
            name: "Fagulha Ancestral",
            act: 1,
            icon: "🔥",
            spriteId: "img_fireball",
            cost: { souls: 15 },
            cooldown: 60, // 1 segundo a 60fps
            damage: 45,
            speed: 12,
            area: 60,
            color: 0xff8800,
            desc: "Uma memória de calor recuperada do mundo antes da entropia.",
            lore: "O Lorde Pálido não cria fogo; ele lembra o plano físico de como era queimar."
        },
        'shadow_grasp': {
            name: "Abraço das Sombras",
            act: 1,
            icon: "🌿",
            type: "instant",
            cost: { souls: 25 },
            cooldown: 180,
            damage: 20,
            area: 120,
            color: 0x220033,
            effect: "slow",
            duration: 120, // 2 segundos
            desc: "Raízes de puro vazio emergem para prender os impuros.",
            lore: "A floresta se curva não por lealdade, mas por medo da Âncora."
        },

        // --- ATO II: PÂNTANO DA PESTE (A Mutação) ---
        'caustic_mist': {
            name: "Névoa Cáustica",
            act: 2,
            icon: "🤢",
            spriteId: "img_fireball", // Reutilizar com tint verde
            cost: { souls: 40 },
            cooldown: 240,
            damage: 15, // Dano por tick (DoT)
            area: 200,
            color: 0x77ff00,
            type: "cloud", // Fica no chão por um tempo
            duration: 300,
            desc: "Libera uma nuvem de bile ácida que derrete armaduras.",
            lore: "A biologia é uma falha que o ácido corrige com prazer."
        },
        'bone_splinter': {
            name: "Estilhaço de Medula",
            act: 2,
            icon: "🦴",
            cost: { souls: 35, bone: 2 }, // Custo Composto!
            cooldown: 90,
            damage: 120,
            speed: 18,
            area: 30,
            color: 0xeeeeee,
            desc: "Dispara um projétil de osso denso que atravessa inimigos.",
            lore: "Sua própria estrutura torna-se munição nas mãos de um Tirano."
        },

        // --- ATO III: TERRAS MORTAS (A Ascensão) ---
        'void_singularity': {
            name: "Singularidade",
            act: 3,
            icon: "🕳️",
            cost: { souls: 150, essence_pure: 1 },
            cooldown: 600, // 10 segundos
            damage: 10, // Dano por frame de sucção
            area: 300,
            color: 0xa020f0,
            type: "vortex",
            desc: "Um buraco negro que tritura a matéria e a devolve ao nada.",
            lore: "O Arquiteto criou o mundo; o Lorde Pálido o desfaz para construir algo melhor."
        },
        'reality_fracture': {
            name: "Fratura da Realidade",
            act: 3,
            icon: "⚡",
            type: "instant",
            cost: { souls: 200 },
            cooldown: 1200, // Ultimate
            damage: 1000,
            area: 500,
            color: 0xffffff,
            desc: "O Lorde retira sua âncora por um milissegundo, colapsando a área.",
            lore: "Por um instante, o Vazio vence. E nesse instante, tudo o que não é o Lorde deixa de ser."
        }
    },

    // ======================================================================
    // 7. VENDEDORES (Mercados de Troca)
    // ======================================================================
    vendors: {
        bone_caravan: {
            name: "Caravana de Ossos",
            spriteId: "img_avatar_caravan", // Avatar que aparece na UI do inventário
            icon: "🚛",
            desc: "Mercadores nômades que trocam restos por equipamentos básicos.",
            act: 1,
            items: ['rusty_sword', 'bone_plate', 'ragged_tunic']
        },
        void_altar: {
            name: "Altar dos Deuses Demônios",
            spriteId: "img_avatar_altar",
            icon: "👁️",
            desc: "Trocas de alto nível por essências puras.",
            act: 1,
            items: ['caustic_blade', 'void_relic', 'soul_pendant']
        }
    },

    // =========================================================================
    // 7. TECNOLOGIAS (ÁRVORE DE PESQUISA)
    // =========================================================================

    techs: {
        'skeleton_mastery': {
            name: "Maestria de Ossos",
            icon: "💀",
            desc: "Aumenta a vida de todos os esqueletos em 20%.",
            cost: { souls: 100 },
            req: [],
            category: 'mil'
        },
        'soul_efficiency': {
            name: "Eficiência de Almas",
            icon: "💎",
            desc: "Refinadores produzem 10% mais essência.",
            cost: { souls: 150 },
            req: ['skeleton_mastery'],
            category: 'prod'
        },

        // --- RAMO DE ARTES SOMBRIAS (MAGIA) ---
        'ancient_spark_mastery': {
            name: "Domínio da Fagulha",
            icon: "🔥",
            desc: "Aumenta o dano da Fagulha Ancestral em 20%.",
            cost: { souls: 50, essence_impure: 5 }, // Custo misto: Almas + Essência do Talho
            req: [], // Pré-requisito: Ter a magia base (verificado via código)
            category: 'magic',
            effect: { type: 'buff_spell', spellId: 'ancient_spark', stat: 'damage', value: 1.2 }
        },
        'pyromancer_memory': {
            name: "Memória do Piromante",
            icon: "☄️",
            desc: "A Fagulha agora explode ao impacto, causando dano em área.",
            cost: { souls: 100, essence_impure: 20 },
            req: ['ancient_spark_mastery'],
            category: 'magic',
            effect: { type: 'buff_spell', spellId: 'ancient_spark', stat: 'area', value: 1.5 }
        }
    },

    // =========================================================================
    // 8. PROPS E RECURSOS NATURAIS (Mundo Físico)
    // =========================================================================
    props: {
        // --- FLORESTA NEGRA (Dark Forest) ---
        'tree_dead_small': {
            name: "Árvore Morta (Pequena)",
            size: { w: 1, h: 1 },
            walkable: false,
            blockVision: false,
            harvest: { type: 'wood', amount: 5, tool: 'axe' },
            desc: "Madeira podre, mas útil para construção."
        },
        'tree_dead_tall': {
            name: "Árvore Morta (Alta)",
            size: { w: 1, h: 1 }, // A base é 1x1, o sprite que é alto
            walkable: false,
            blockVision: true, // Bloqueia visão por ser alta
            harvest: { type: 'wood', amount: 10, tool: 'axe' },
            desc: "Um pilar de madeira negra."
        },
        'tree_dead_giant': { // Exemplo de Prop Grande (2x2)
            name: "Carvalho Ancestral",
            size: { w: 2, h: 2 },
            walkable: false,
            blockVision: true,
            harvest: { type: 'wood', amount: 40, tool: 'axe' },
            desc: "Suas raízes ocupam muito espaço."
        },
        'rock_dark': {
            name: "Rocha Vulcânica",
            size: { w: 1, h: 1 },
            walkable: false,
            harvest: { type: 'iron', amount: 5, tool: 'pickaxe' },
            desc: "Rica em ferro vil."
        },
        'rock_cluster': {
            name: "Afloramento de Ferro",
            size: { w: 2, h: 1 }, // Ocupa 2 de largura, 1 de altura
            walkable: false,
            harvest: { type: 'iron', amount: 15, tool: 'pickaxe' },
            desc: "Uma veia exposta de minério."
        },
        'bush_dry': {
            name: "Arbusto Seco",
            size: { w: 4, h: 4 },
            walkable: true, // Jogador pode andar por cima
            harvest: null,  // Apenas decoração
            desc: "Folhas estaladiças."
        },

        // --- PÂNTANO (Swamp) ---
        'tree_twisted': {
            name: "Salgueiro Retorcido",
            size: { w: 1, h: 1 },
            walkable: false,
            harvest: { type: 'wood', amount: 12, tool: 'axe' }
        },
        'mushrooms': {
            name: "Fungos Brilhantes",
            size: { w: 1, h: 1 },
            walkable: true,
            harvest: { type: 'essence_impure', amount: 1, tool: 'hands' }
        },
        'corruption_bulb': {
            name: "Bulbo de Corrupção",
            size: { w: 1, h: 1 },
            walkable: false, // Bloqueia caminho
            harvest: { type: 'essence_impure', amount: 5, tool: 'scythe' }
        },

        // --- TERRAS MORTAS (Wasteland) ---
        'ruin_pillar': {
            name: "Pilar em Ruínas",
            size: { w: 1, h: 1 },
            walkable: false,
            harvest: { type: 'bone', amount: 5, tool: 'pickaxe' } // Extrai osso de ruínas antigas
        },
        'bone_ribs': {
            name: "Costelas de Titã",
            size: { w: 2, h: 2 }, // Grande
            walkable: false,
            harvest: { type: 'bone', amount: 25, tool: 'pickaxe' }
        },

        // --- ESTADOS ESPECIAIS & DECORAÇÃO ---
        'cuttree': {
            name: "Toco",
            size: { w: 1, h: 1 },
            walkable: true, // Importante: Permite andar depois de cortar
            harvest: null,
            desc: "Restos de uma árvore derrubada."
        },
        'corpse': {
            name: "Cadáver Fresco",
            size: { w: 1, h: 1 },
            walkable: true,
            harvest: { type: 'corpses', amount: 1, tool: 'hands' },
            desc: "Matéria prima para o Talho."
        },
        'grass_tuft': {
            name: "Grama",
            size: { w: 1, h: 1 },
            walkable: true,
            harvest: null
        },
        'old_path': {
            name: "Estrada Antiga",
            size: { w: 1, h: 1 },
            walkable: true,
            harvest: null
        }
    },

    // src/core/Database.js

    // ... (dentro de window.DB)

    // =========================================================================
    // TABELAS DE LOOT (RECOMPENSAS DE INIMIGOS)
    // =========================================================================
    lootTables: {
        'scavenger': [
            { type: 'resource', id: 'bone', min: 1, max: 2, chance: 0.4 },
            { type: 'resource', id: 'souls', min: 5, max: 10, chance: 1.0 },
            { type: 'item', id: 'rusty_sword', chance: 0.05 },
            { type: 'item', id: 'ragged_tunic', chance: 0.05 }
        ],
        'void_caster': [
            { type: 'resource', id: 'essence_impure', min: 1, max: 3, chance: 0.6 },
            { type: 'resource', id: 'souls', min: 20, max: 40, chance: 1.0 },
            { type: 'item', id: 'ring_of_greed', chance: 0.02 }
        ],
        'void_tank': [
            { type: 'resource', id: 'iron', min: 5, max: 10, chance: 0.8 },
            { type: 'resource', id: 'dark_steel', min: 1, max: 1, chance: 0.1 },
            { type: 'resource', id: 'souls', min: 50, max: 100, chance: 1.0 },
            { type: 'item', id: 'bone_plate', chance: 0.08 }
        ],
        'boss_nyxara': [
            { type: 'resource', id: 'dark_steel', min: 10, max: 20, chance: 1.0 },
            { type: 'resource', id: 'essence_pure', min: 5, max: 10, chance: 1.0 },
            { type: 'item', id: 'nyxara_eye', chance: 1.0 } // 100% de chance
        ],
        // Adicione aqui outros inimigos conforme necessário
    },

    // ... (resto do arquivo)

};



// Congela o objeto para evitar modificações acidentais em tempo de execução
Object.freeze(window.DB);