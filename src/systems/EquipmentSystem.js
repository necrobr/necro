// src/systems/EquipmentSystem.js
// Version: 2.1 (Inventory Management Added)

window.EquipmentSystem = {
    
    init() {
        console.log("[EquipmentSystem] Sincronizando arsenal do Lorde...");
    },

    // =========================================================================
    // 1. GERENCIAMENTO DE INVENTÁRIO (A função que faltava)
    // =========================================================================
    addItem(itemId) {
        const GS = window.GameState;
        if (!GS) return;

        // Garante que o inventário existe
        if (!GS.inventory) GS.inventory = [];

        // Adiciona o item à lista
        GS.inventory.push(itemId);

        // Feedback Visual (Tenta pegar nome do DB ou dos Itens Dinâmicos)
        const itemData = window.DB.items[itemId] || (GS.dynamicItems ? GS.dynamicItems[itemId] : null);
        const name = itemData ? itemData.name : "Item Desconhecido";

        if (window.Notify) window.Notify.show(`Obtido: ${name}`, "success");
        
        // Atualiza UI se estiver aberta
        if (window.InventoryPanel && window.InventoryPanel.isActive) {
            window.InventoryPanel.render();
        }
    },

    // =========================================================================
    // 2. CÁLCULO DE STATS
    // =========================================================================
    recalculatePlayerStats() {
        const GS = window.GameState;
        const player = GS.player;
        if (!player) return;

        // 1. STATS BASE DO LORDE
        let finalStats = {
            damage: 60,
            maxHp: 1500,
            defense: 10,
            speed: 4.0,
            lifesteal: 0,
            magicPower: 1.0,
            thirstRate: 1.0
        };

        // 2. APLICA BÔNUS DOS MANTOS
        if (GS.activeMantle === 'tyrant') finalStats.damage += 30;
        if (GS.activeMantle === 'sorcerer') finalStats.magicPower += 0.5;

        // 3. VARRE ITENS EQUIPADOS
        if (GS.equipped) {
            for (let slot in GS.equipped) {
                const itemId = GS.equipped[slot];
                // Busca no DB estático OU no dinâmico (GameState)
                const itemData = window.DB.items[itemId] || (GS.dynamicItems ? GS.dynamicItems[itemId] : null);
                
                if (itemData && itemData.stats) {
                    for (let stat in itemData.stats) {
                        if (stat === 'magicPower' || stat === 'thirstRate') {
                            finalStats[stat] *= itemData.stats[stat]; // Multiplicadores
                        } else {
                            finalStats[stat] += itemData.stats[stat]; // Aditivos
                        }
                    }
                }
            }
        }

        // 4. INJETA NO PLAYER EM TEMPO REAL
        player.damage = Math.floor(finalStats.damage);
        player.maxHp = Math.floor(finalStats.maxHp);
        player.defense = Math.floor(finalStats.defense);
        player.speed = finalStats.speed;
        player.lifesteal = finalStats.lifesteal;
        
        // Se o HP atual for maior que o novo Max, corta.
        if (player.hp > player.maxHp) player.hp = player.maxHp;

        console.log(`[StatsUpdate] Dano: ${player.damage} | HP: ${player.maxHp}`);
    },

    // Atalhos para desequipar/equipar (usados pela UI)
    equipItem(itemId) {
        if(window.InventoryPanel) window.InventoryPanel.equipItem(itemId);
    },
    
    unequipItem(slot) {
        if(window.InventoryPanel) window.InventoryPanel.unequipItem(slot);
    }
};