/**
 * @file src/data/DungeonData.js
 * @description Banco de dados exclusivo para Fendas, Afixos e Tabelas de Loot.
 * Inclui referências visuais para UI.
 */

window.DungeonData = {
    
    // =========================================================================
    // 1. AFIXOS (MODIFICADORES DE ITENS)
    // =========================================================================
    affixes: {
        prefixes: [
            { 
                name: "Cáustico", 
                mod: { damage: 1.2 }, 
                color: "#77ff00",
                desc: "Goteja ácido corrosivo."
            },
            { 
                name: "Rúnico", 
                mod: { magic: 1.3 }, 
                color: "#a020f0",
                desc: "Pulsa com energia arcana."
            },
            { 
                name: "Vigante", 
                mod: { defense: 1.2 }, 
                color: "#4caf50",
                desc: "Reforçado com placas vivas."
            },
            { 
                name: "Sombrio", 
                mod: { damage: 1.4, speed: 1.1 }, 
                color: "#555555",
                desc: "Quase invisível na escuridão."
            },
            { 
                name: "Ancestral", 
                mod: { damage: 2.0, defense: 1.5 }, 
                color: "#ffd700",
                desc: "Relíquia de uma era esquecida."
            }
        ]
    },

    // =========================================================================
    // 2. FENDAS (BIOMAS E MISSÕES)
    // =========================================================================
    rifts: {
        'forest_outskirts': {
            id: 'forest_outskirts',
            tier: 1,
            name: 'Margem da Floresta',
            desc: 'Rotina Diária. Baixo risco, vital para manutenção.',
            
            // Dados Visuais (Novos Campos)
            visuals: {
                icon: "🌲", 
                cardBg: "linear-gradient(135deg, #1a2e1a 0%, #051005 100%)", // Fundo esverdeado
                spriteId: "img_rift_forest" // Para uso futuro no mapa
            },

            // Dados Mecânicos
            difficulty: 80,
            baseRisk: 0.10,
            duration: 20000,
            minSquad: 2,
            isDaily: true,

            // Tabela de Loot
            lootTable: [
                { type: 'resource', id: 'wood', min: 50, max: 100, chance: 1.0 },
                { type: 'resource', id: 'bone', min: 20, max: 40, chance: 1.0 },
                { type: 'item', baseId: 'rusty_sword', chance: 0.2 }
            ]
        },

        'crypt_forgotten': {
            id: 'crypt_forgotten',
            tier: 2,
            name: 'Cripta Esquecida',
            desc: 'Ruínas antigas infestadas. Pode conter aço e artefatos.',
            
            visuals: {
                icon: "⚰️",
                cardBg: "linear-gradient(135deg, #2e2e2e 0%, #0a0a0a 100%)", // Fundo cinza
                spriteId: "img_rift_crypt"
            },

            difficulty: 300,
            baseRisk: 0.35,
            duration: 45000,
            minSquad: 3,

            lootTable: [
                { type: 'resource', id: 'iron', min: 20, max: 50, chance: 1.0 },
                { type: 'resource', id: 'souls', min: 100, max: 300, chance: 1.0 },
                { type: 'resource', id: 'dark_steel', min: 1, max: 3, chance: 0.4 },
                { type: 'item', baseId: 'bone_plate', chance: 0.12 }
            ]
        },

        'void_abyss': {
            id: 'void_abyss',
            tier: 3,
            name: 'Abismo do Vazio',
            desc: 'Expedição suicida. Apenas para a elite.',
            
            visuals: {
                icon: "🌀",
                cardBg: "linear-gradient(135deg, #1a051a 0%, #050005 100%)", // Fundo roxo profundo
                spriteId: "img_rift_void"
            },

            difficulty: 1000,
            baseRisk: 0.60,
            duration: 90000,
            minSquad: 4,

            lootTable: [
                { type: 'resource', id: 'essence_pure', min: 5, max: 15, chance: 1.0 },
                { type: 'resource', id: 'dark_steel', min: 10, max: 40, chance: 1.0 },
                { type: 'item', baseId: 'void_blade', chance: 0.2 },
                { type: 'item', baseId: 'nyxara_eye', chance: 0.05 }
            ]
        }
    }
};