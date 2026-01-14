// src/ui/InventoryPanel.js
// Version: 5.0 (Stacking, Rich Tooltips & Resource Pouch)

window.InventoryPanel = {
    isActive: false,
    selectedItemSlot: null, // Para menu de contexto

    init() {
        console.log("%c[Inventory] Grimório V5.0 Carregado.", "color: #a020f0; font-weight: bold;");
        this.createTooltipDOM();
    },

    createTooltipDOM() {
        if (!document.getElementById('inventory-tooltip')) {
            const tt = document.createElement('div');
            tt.id = 'inventory-tooltip';
            document.body.appendChild(tt);
        }
    },

    toggle() { this.isActive ? this.hide() : this.show(); },

    show() {
        this.isActive = true;
        this.render();
        const overlay = document.getElementById('inventory-modal-overlay');
        if (overlay) overlay.classList.add('active');
        if (window.AudioSystem) window.AudioSystem.play('ui_open');
    },

    hide() {
        this.isActive = false;
        const overlay = document.getElementById('inventory-modal-overlay');
        if (overlay) overlay.classList.remove('active');
        this.hideTooltip();
        this.closeContextMenu();
    },

    // =========================================================================
    // 1. RENDERIZAÇÃO MESTRA
    // =========================================================================
    render() {
        const GS = window.GameState;
        const DB = window.DB;

        // Cria modal se não existir
        let overlay = document.getElementById('inventory-modal-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'inventory-modal-overlay';
            overlay.className = 'modal-overlay ui-interactive';
            overlay.onclick = (e) => {
                if (e.target.id === 'inventory-modal-overlay') this.hide();
            };
            document.getElementById('ui-layer').appendChild(overlay);
        }

        const vendorId = GS.activeVendorId;
        const activeVendor = vendorId ? DB.vendors[vendorId] : null;

        overlay.innerHTML = `
            <div class="diablo-inventory mega-panel ui-interactive">
                <button class="close-panel-btn" onclick="window.InventoryPanel.hide()">&times;</button>

                <!-- COLUNA 1: MERCADO -->
                <div class="inv-column">
                    <div class="column-header">${activeVendor ? activeVendor.name.toUpperCase() : 'MERCADO'}</div>
                    <div class="market-list">
                        ${activeVendor ? this.renderMarketItems(activeVendor) : this.renderLockedMarket()}
                    </div>
                </div>

                <!-- COLUNA 2: PERFIL DO LORDE -->
                <div class="inv-column character-preview large-preview">
                    <!-- Pentagrama decorativo -->
                    <svg class="pentagram-svg mega-pentagram" viewBox="0 0 100 100">
                        <polygon points="50,5 20,95 95,35 5,35 80,95" fill="none" stroke="#c5a059" stroke-width="0.3"/>
                        <circle cx="50" cy="50" r="48" fill="none" stroke="#c5a059" stroke-width="0.1"/>
                    </svg>

                    <div class="mystic-container">
                        <div class="lord-center-nexus mega-nexus">
                             <img src="${window.Boot.manifest['img_hero_dark_idle'] || ''}" alt="Lorde">
                        </div>
                        ${this.renderEquipSlot('head', '🪖')}
                        ${this.renderEquipSlot('weapon', '🗡️')}
                        ${this.renderEquipSlot('armor', '🛡️')}
                        ${this.renderEquipSlot('relic', '🧿')}
                        ${this.renderEquipSlot('boots', '🥾')}
                    </div>
                    
                    <div class="lord-stats-footer">
                        <div title="Dano Físico">⚔️ ${GS.player ? GS.player.damage : 0}</div>
                        <div title="Defesa">🛡️ ${GS.player ? GS.player.defense : 0}</div>
                        <div title="Velocidade">⚡ ${GS.player ? GS.player.speed.toFixed(1) : 0}</div>
                    </div>
                </div>

                <!-- COLUNA 3: MOCHILA E RECURSOS -->
                <div class="inv-column">
                    <div class="column-header">MOCHILA DE ESPÓLIOS</div>
                    
                    <!-- Grid de Itens (Com Stacking) -->
                    <div class="backpack-grid large-grid">
                        ${this.renderBackpack()}
                    </div>

                    <!-- Bolsa de Materiais (Recursos Brutos) -->
                    <div class="material-pouch">
                        <div class="pouch-header">MATERIAIS BRUTOS</div>
                        <div class="pouch-grid">
                            ${this.renderResourceSlot('wood', 'Madeira', '🌲')}
                            ${this.renderResourceSlot('iron', 'Ferro Vil', '⛓️')}
                            ${this.renderResourceSlot('bone', 'Ossos', '🦴')}
                            ${this.renderResourceSlot('meat', 'Carne', '🥩')}
                            ${this.renderResourceSlot('souls', 'Almas', '👻')}
                            ${this.renderResourceSlot('essence_pure', 'Essência', '✨')}
                        </div>
                    </div>
                </div>
            </div>
            <!-- Container do Menu de Contexto (Invisível por padrão) -->
            <div id="inv-context-menu" class="context-menu" style="display:none;"></div>
        `;
    },

    // =========================================================================
    // 2. LOGICA DE EMPILHAMENTO (STACKING)
    // =========================================================================
    getCompressedInventory() {
        const GS = window.GameState;
        const stacked = [];
        const map = new Map();

        // Agrupa por ID
        GS.inventory.forEach(itemId => {
            if (map.has(itemId)) {
                map.set(itemId, map.get(itemId) + 1);
            } else {
                map.set(itemId, 1);
            }
        });

        // Converte para array de objetos
        map.forEach((count, id) => {
            stacked.push({ id, count });
        });

        return stacked;
    },

    renderBackpack() {
        const items = this.getCompressedInventory();
        let html = '';
        const totalSlots = 24;

        // Renderiza itens existentes
        items.forEach((slotData, index) => {
            const item = window.DB.items[slotData.id];
            if (!item) return;

            html += `
            <div class="grid-slot filled ui-interactive" 
                 onmouseenter="window.InventoryPanel.showTooltip('${slotData.id}', event, true)" 
                 onmouseleave="window.InventoryPanel.hideTooltip()"
                 onclick="window.InventoryPanel.openContextMenu(event, '${slotData.id}', ${slotData.count})">
                <span class="slot-icon">${item.icon}</span>
                ${slotData.count > 1 ? `<span class="slot-count">${slotData.count}</span>` : ''}
            </div>`;
        });

        // Preenche slots vazios
        for (let i = items.length; i < totalSlots; i++) {
            html += `<div class="grid-slot empty"></div>`;
        }
        return html;
    },

    renderResourceSlot(resKey, name, icon) {
        const amount = Math.floor(window.GameState.resources[resKey] || 0);
        return `
            <div class="res-slot ui-interactive" 
                 onmouseenter="window.InventoryPanel.showResourceTooltip('${resKey}', '${name}', '${icon}', event)"
                 onmouseleave="window.InventoryPanel.hideTooltip()">
                <div class="res-icon">${icon}</div>
                <div class="res-amount">${amount}</div>
            </div>
        `;
    },

    // =========================================================================
    // 3. TOOLTIPS RICOS (DETALHES)
    // =========================================================================
    showTooltip(itemId, event, isInventoryItem = false) {
     const item = window.DB.items[itemId] || (window.GameState.dynamicItems ? window.GameState.dynamicItems[itemId] : null);

        const tooltip = document.getElementById('inventory-tooltip');
        tooltip.style.display = 'block';

        // Posicionamento inteligente (evita sair da tela)
        const x = event.clientX + 15;
        const y = event.clientY + 15;
        tooltip.style.left = `${x}px`;
        tooltip.style.top = `${y}px`;

        // Renderização dos Stats
        let statsHtml = '';
        if (item.stats) {
            for (let key in item.stats) {
                let val = item.stats[key];
                let label = key.toUpperCase();
                let color = '#ffd700'; // Dourado padrão

                if (key === 'damage') { label = 'DANO'; color = '#ff5555'; }
                if (key === 'defense') { label = 'ARMADURA'; color = '#4db6ac'; }

                statsHtml += `<div class="tt-stat"><span style="color:${color}">${label}</span> <span>+${val}</span></div>`;
            }
        }

        // Valor de Venda
        let sellPrice = item.sell ? this.formatCostSimple(item.sell) : "Intransferível";

        tooltip.innerHTML = `
            <div class="tt-header ${item.tier >= 2 ? 'rare' : 'common'}">${item.name.toUpperCase()}</div>
            <div class="tt-type">${item.type.toUpperCase()}</div>
            <div class="tt-desc">"${item.desc}"</div>
            ${statsHtml ? `<div class="tt-stats-box">${statsHtml}</div>` : ''}
            <div class="tt-footer">Valor: ${sellPrice}</div>
            ${isInventoryItem ? '<div class="tt-hint"><small>Clique para Ações</small></div>' : ''}
        `;
    },

    showResourceTooltip(key, name, icon, event) {
        const tooltip = document.getElementById('inventory-tooltip');
        tooltip.style.display = 'block';
        tooltip.style.left = (event.clientX + 15) + 'px';
        tooltip.style.top = (event.clientY + 15) + 'px';

        tooltip.innerHTML = `
            <div class="tt-header resource">${icon} ${name.toUpperCase()}</div>
            <div class="tt-desc">Recurso bruto utilizado para construção e refino.</div>
            <div class="tt-footer">Quantidade: ${Math.floor(window.GameState.resources[key] || 0)}</div>
        `;
    },

    // =========================================================================
    // 4. MENU DE CONTEXTO (EQUIPAR / VENDER)
    // =========================================================================
    openContextMenu(event, itemId, count) {
        event.stopPropagation();
        const menu = document.getElementById('inv-context-menu');
        const item = window.DB.items[itemId];

        menu.style.display = 'block';
        menu.style.left = `${event.clientX}px`;
        menu.style.top = `${event.clientY}px`;

        let html = `
            <div class="ctx-header">${item.name}</div>
            <div class="ctx-item" onclick="window.InventoryPanel.equipItem('${itemId}'); window.InventoryPanel.closeContextMenu()">🗡️ Equipar</div>
        `;

        if (item.sell) {
            const sellVal = this.formatCostSimple(item.sell);
            html += `<div class="ctx-item" onclick="window.InventoryPanel.sellItem('${itemId}', 1)">💰 Vender 1 (${sellVal})</div>`;
            if (count > 1) {
                html += `<div class="ctx-item" onclick="window.InventoryPanel.sellItem('${itemId}', 'all')">💰 Vender Tudo (x${count})</div>`;
            }
        } else {
            html += `<div class="ctx-item disabled">🚫 Invendável</div>`;
        }

        menu.innerHTML = html;

        // Fecha menu ao clicar fora
        document.addEventListener('click', this.closeContextMenu, { once: true });
    },

    closeContextMenu() {
        const menu = document.getElementById('inv-context-menu');
        if (menu) menu.style.display = 'none';
    },

    // =========================================================================
    // 5. TRANSAÇÕES
    // =========================================================================
    buyItem(itemId) {
        const GS = window.GameState;
        const item = window.DB.items[itemId];

        if (GS.checkCost(item.cost)) {
            GS.payCost(item.cost);
            GS.inventory.push(itemId);
            window.Notify.show(`${item.name} comprado!`, "success");
            if (window.AudioSystem) window.AudioSystem.play('coin');
            this.render();
        } else {
            window.Notify.show("Recursos insuficientes.", "error");
            if (window.AudioSystem) window.AudioSystem.play('error');
        }
    },

    sellItem(itemId, amount) {
        const GS = window.GameState;
        const item = window.DB.items[itemId];
        let soldCount = 0;

        // Vender 1
        if (amount === 1) {
            const idx = GS.inventory.indexOf(itemId);
            if (idx > -1) {
                GS.inventory.splice(idx, 1);
                this.addSellResources(item.sell, 1);
                soldCount = 1;
            }
        }
        // Vender Tudo
        else if (amount === 'all') {
            const initialLen = GS.inventory.length;
            GS.inventory = GS.inventory.filter(id => id !== itemId);
            soldCount = initialLen - GS.inventory.length;
            this.addSellResources(item.sell, soldCount);
        }

        if (soldCount > 0) {
            window.Notify.show(`${soldCount}x ${item.name} vendidos.`, "info");
            if (window.AudioSystem) window.AudioSystem.play('coin');
            this.closeContextMenu();
            this.render();
        }
    },

    addSellResources(costObj, multiplier) {
        for (let res in costObj) {
            window.GameState.addResource(res, costObj[res] * multiplier);
        }
    },

    // --- UTILS ---
    renderEquipSlot(slot, fallbackIcon) {
        const itemId = window.GameState.equipped[slot];
        const icon = (itemId && window.DB.items[itemId]) ? window.DB.items[itemId].icon : fallbackIcon;
        return `
            <div class="slot-mystic ${slot}" 
                 onmouseenter="window.InventoryPanel.showEquipTooltip('${slot}', event)" 
                 onmouseleave="window.InventoryPanel.hideTooltip()"
                 onclick="window.InventoryPanel.unequipItem('${slot}')">
                ${icon}
            </div>`;
    },

    renderMarketItems(vendor) {
        if (!vendor || !vendor.items) return '<div class="empty-market">Sem estoque.</div>';
        return vendor.items.map(id => {
            const item = window.DB.items[id];
            if (!item || !item.cost) return '';
            return `
                <div class="market-item-row ui-interactive" onclick="window.InventoryPanel.buyItem('${id}')">
                    <span class="item-icon-small">${item.icon || '❓'}</span>
                    <div class="item-text">
                        <div class="item-n">${item.name}</div>
                        <div class="item-p">${this.formatCost(item.cost)}</div>
                    </div>
                </div>`;
        }).join('');
    },

    renderLockedMarket() {
        return `<div style="text-align:center; padding:40px; color:#666; font-style:italic;">Encontre Mercadores pelo mundo.</div>`;
    },

    // Helpers
    formatCost(cost) {
        const icons = { souls: '👻', iron: '⛓️', bone: '🦴', meat: '🥩' };
        let html = '';
        for (let r in cost) {
            let color = window.GameState.resources[r] >= cost[r] ? '#81c784' : '#e57373';
            html += `<span style="margin-right:8px; color:${color}">${icons[r] || ''} ${cost[r]}</span>`;
        }
        return html;
    },

    formatCostSimple(cost) {
        // Retorna string simples para tooltips
        let str = [];
        for (let r in cost) str.push(`${cost[r]} ${r.toUpperCase()}`);
        return str.join(', ');
    },

    equipItem(itemId) {
        // Lógica simplificada: remove 1 da mochila e equipa
        const GS = window.GameState;
        const item = window.DB.items[itemId];

        // Remove 1 da mochila
        const idx = GS.inventory.indexOf(itemId);
        if (idx > -1) GS.inventory.splice(idx, 1);

        // Se tinha item equipado, devolve pra mochila
        if (GS.equipped[item.type]) GS.inventory.push(GS.equipped[item.type]);

        GS.equipped[item.type] = itemId;
        if (window.EquipmentSystem) window.EquipmentSystem.recalculatePlayerStats();

        window.AudioSystem.play('armor');
        this.closeContextMenu();
        this.render();
    },

    unequipItem(slot) {
        const GS = window.GameState;
        if (GS.equipped[slot]) {
            GS.inventory.push(GS.equipped[slot]);
            GS.equipped[slot] = null;
            if (window.EquipmentSystem) window.EquipmentSystem.recalculatePlayerStats();
            this.render();
        }
    },

    showEquipTooltip(slot, event) {
        const itemId = window.GameState.equipped[slot];
        if (itemId) this.showTooltip(itemId, event, false);
    },

    hideTooltip() {
        const tt = document.getElementById('inventory-tooltip');
        if (tt) tt.style.display = 'none';
    }
};