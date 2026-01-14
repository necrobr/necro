/**
 * @file src/ui/OverseerPanel.js
 * @version 8.1 - Data Integration Fix
 * @description Lê rifts de DungeonData e corrige crash se dados estiverem ausentes.
 */

window.OverseerPanel = {
    el: null,
    isActive: false,
    currentTab: 'units',
    refreshTimer: null,
    isEditing: false, 
    
    pendingSquadIds: [],
    pendingSquadPower: 0,

    init() {
        if (this.el) return;
        this.createDOM();
    },

    createDOM() {
        const div = document.createElement('div');
        div.id = 'overseer-panel';
        div.className = 'ui-interactive'; 
        div.innerHTML = `
            <div class="os-header">
                <div class="os-title">REGENTE</div>
                <button onclick="window.OverseerPanel.hide()" style="background:none; border:none; color:#666; font-size:1.5rem; cursor:pointer;">&times;</button>
            </div>
            <div class="os-tabs">
                <button class="os-tab active" onclick="window.OverseerPanel.switchTab('units')" id="tab-units">EXÉRCITO</button>
                <button class="os-tab" onclick="window.OverseerPanel.switchTab('bastions')" id="tab-bastions">BASTILHAS</button>
                <button class="os-tab" onclick="window.OverseerPanel.switchTab('dungeon')" id="tab-dungeon">FENDAS</button>
            </div>
            <div id="os-scroll-area"></div>
            <div id="os-footer">
                <div id="footer-dynamic-content" style="width:100%; display:flex; justify-content:space-between; align-items:center;"></div>
            </div>
        `;
        document.body.appendChild(div);
        this.el = div;
    },

    toggle() { this.isActive ? this.hide() : this.show(); },

    show() {
        if (!this.el) this.init();
        this.el.style.transform = 'translateX(0)';
        this.isActive = true;
        this.updateContent();
        
        if (this.refreshTimer) clearInterval(this.refreshTimer);
        this.refreshTimer = setInterval(() => {
            if (!this.isEditing) this.updateContent();
        }, 1000);

        if(window.AudioSystem) window.AudioSystem.play('ui_open');
    },

    hide() {
        if (this.el) this.el.style.transform = 'translateX(-110%)';
        this.isActive = false;
        if (this.refreshTimer) clearInterval(this.refreshTimer);
    },

    switchTab(tab) {
        this.currentTab = tab;
        document.querySelectorAll('.os-tab').forEach(b => b.classList.remove('active'));
        const btn = document.getElementById(`tab-${tab}`);
        if(btn) btn.classList.add('active');
        
        if (tab === 'bastions') {
            this.pendingSquadIds = [];
            this.pendingSquadPower = 0;
        }
        
        this.updateContent();
    },

    updateContent() {
        if (!this.isActive || this.isEditing) return;
        
        const container = document.getElementById('os-scroll-area');
        const footer = document.getElementById('footer-dynamic-content');
        if (!container) return;

        if (this.currentTab === 'units') this.renderUnitsTab(container, footer);
        else if (this.currentTab === 'bastions') this.renderBastionsTab(container, footer);
        else if (this.currentTab === 'dungeon') this.renderDungeonTab(container, footer);
    },

    // =========================================================================
    // RENDER: EXÉRCITO
    // =========================================================================
    renderUnitsTab(container, footer) {
        const GS = window.GameState;
        const units = GS.entities.filter(e => e.role && e.role !== 'structure' && e.role !== 'hero' && e.role !== 'removed');
        
        if (units.length === 0) {
            container.innerHTML = `<div class="empty-state-msg">Nenhum servo convocado.</div>`;
        } else {
            let html = '';
            units.forEach(u => {
                const isSelected = this.pendingSquadIds.includes(u.id);
                const isVeteran = u.traits && u.traits.some(t => t.startsWith('veteran') || t === 'sole_survivor');
                const displayName = u.customName || u.role.toUpperCase();

                const nameHtml = `
                    <div class="unit-name-container" style="display:flex; align-items:center; gap:5px;">
                        <span id="name-display-${u.id}" 
                              style="font-weight:bold; color:${u.customName ? 'var(--os-accent)' : '#fff'}; cursor:text;"
                              onclick="window.OverseerPanel.startRenaming('${u.id}')">
                              ${displayName}
                        </span>
                        <input type="text" id="name-input-${u.id}" class="os-name-input" value="${displayName}" 
                               style="display:none;" 
                               onblur="window.OverseerPanel.finishRenaming('${u.id}')"
                               onkeydown="if(event.key==='Enter') this.blur()">
                    </div>
                `;

                html += `
                    <div class="os-card ${isSelected ? 'selected' : ''}">
                        ${isVeteran ? `<div class="badge-veteran" title="Veterano">🎖️</div>` : ''}
                        <div class="os-avatar"><img src="${this.getIcon(u.spriteId)}"></div>
                        <div style="flex:1;">
                            ${nameHtml}
                            <div style="font-size:0.75rem; color:#888;">
                                HP: <span style="color:${this.getHpColor(u)}">${Math.floor(u.hp)}</span> 
                                <span style="margin-left:8px; font-size:0.7rem;">⚔️ ${u.damage || 10}</span>
                            </div>
                        </div>
                        <div style="display:flex; gap:10px; align-items:center;">
                            <button onclick="window.UI.setCameraTarget('${u.id}')" style="background:none; border:none; color:#666; cursor:pointer; font-size:1.2rem;">👁️</button>
                            <input type="checkbox" class="squad-checkbox" 
                                onchange="window.OverseerPanel.toggleSelection('${u.id}', this.checked)" 
                                ${isSelected ? 'checked' : ''}>
                        </div>
                    </div>
                `;
            });
            container.innerHTML = html;
        }

        footer.innerHTML = `
            <div>
                <div class="footer-label">Esquadrão</div>
                <div class="footer-value">${this.pendingSquadIds.length} <span style="font-size:0.8rem">Unidades</span></div>
            </div>
            <button class="btn-gothic" onclick="window.OverseerPanel.switchTab('dungeon')" ${this.pendingSquadIds.length === 0 ? 'disabled' : ''}>
                ABRIR PORTAL
            </button>
        `;
    },

    // =========================================================================
    // RENDER: BASTILHAS
    // =========================================================================
    renderBastionsTab(container, footer) {
        const GS = window.GameState;
        const structures = [];
        const size = GS.map.length;
        
        for(let y=0; y<size; y++) {
            for(let x=0; x<size; x++) {
                const cell = GS.map[y][x];
                if (cell.struct && cell.struct.root && cell.struct.root.x === x && cell.struct.root.y === y) {
                    const s = cell.struct;
                    if (!s.isDiscovery && !s.isVendorPOI) structures.push(s);
                    else if (s.isActivated) structures.push(s);
                }
            }
        }

        if (structures.length === 0) {
            container.innerHTML = `<div class="empty-state-msg">Domínio Vazio.</div>`;
            return;
        }

        let html = '';
        structures.forEach(s => {
            const db = window.DB.buildings[s.type] || { name: s.type, icon: '🏗️' };
            const isActive = s.isWorkstation || s.type === 'tower';
            let status = isActive ? `<span class="st-active">● Ativo</span>` : `<span class="st-idle">● Passivo</span>`;
            if(s.hp < s.maxHp) status = `<span style="color:#f44336">● Danificado</span>`;

            let imgHtml = `<div class="struct-placeholder">${db.icon}</div>`;
            if (s.spriteId && window.Boot && window.Boot.manifest[s.spriteId]) {
                imgHtml = `<img src="${window.Boot.manifest[s.spriteId]}">`;
            }

            html += `
                <div class="os-card" onclick="window.UI.setCameraTarget('${s.id}')" style="cursor:pointer;">
                    <div class="os-avatar">${imgHtml}</div>
                    <div style="flex:1;">
                        <div style="color:#fff; font-weight:bold;">${db.name}</div>
                        <div style="font-size:0.7rem; color:#888;">${status} | HP: ${Math.floor(s.hp)}</div>
                    </div>
                    <div style="font-size:1.2rem; color:#444;">›</div>
                </div>
            `;
        });
        container.innerHTML = html;
        footer.innerHTML = `<div style="color:#666; font-size:0.8rem;">${structures.length} Estruturas</div>`;
    },

    // =========================================================================
    // RENDER: FENDAS (CORREÇÃO DE DADOS)
    // =========================================================================
    renderDungeonTab(container, footer) {
        // --- 1. SEGURANÇA: Verifica se DungeonData existe ---
        if (!window.DungeonData || !window.DungeonData.rifts) {
            container.innerHTML = `<div class="empty-state-msg" style="color:#f44336;">ERRO: Dados de Fenda não carregados.<br><small>Verifique DungeonData.js no index.html</small></div>`;
            return;
        }

        // AGORA SIM: Lê do local correto
        const rifts = window.DungeonData.rifts;
        const GS = window.GameState;
        
        const brigadeName = GS.brigadeName || "Legião Sem Nome";
        let html = `
            <div style="text-align:center; padding:10px; border-bottom:1px solid #333; margin-bottom:15px; background:linear-gradient(to right, transparent, #1a0500, transparent);">
                <div style="color:#888; font-size:0.7rem; letter-spacing:2px; text-transform:uppercase;">Força Expedicionária</div>
                <div style="color:var(--os-accent); font-size:1.1rem; font-weight:bold;">${brigadeName.toUpperCase()}</div>
                <div style="font-size:0.8rem; color:#fff;">Poder de Combate: <span style="color:${this.pendingSquadPower > 0 ? '#4caf50' : '#f44336'}">${this.pendingSquadPower}</span></div>
            </div>
        `;

        for (let key in rifts) {
            const rift = rifts[key];
            const isDailyDone = rift.isDaily && (GS.dungeonCooldowns && GS.dungeonCooldowns[rift.id] === GS.stats.days);
            const activeExp = GS.activeExpeditions ? GS.activeExpeditions.find(e => e.riftId === rift.id) : null;

            let btnClass = "btn-gothic";
            let btnText = "INICIAR RITUAL";
            let action = `window.OverseerPanel.launchDungeon('${rift.id}')`;
            let cardStyle = ""; 
            
            // Ícone do DungeonData
            let icon = rift.visuals ? rift.visuals.icon : "🌀";

            if (isDailyDone) {
                btnText = "ESGOTADO (VOLTE AMANHÃ)";
                btnClass += " disabled"; 
                action = "";
                cardStyle = "opacity: 0.6; filter: grayscale(0.8);";
            } 
            else if (activeExp) {
                const now = Date.now();
                const timeLeft = Math.ceil((activeExp.returnTime - now) / 1000);
                
                if (activeExp.finished || timeLeft <= 0) {
                    btnText = "RESGATAR ESPÓLIOS";
                    btnClass = "btn-claim"; 
                    action = `window.DungeonManager.resolveExpedition('${activeExp.id}')`;
                } else {
                    const mins = Math.floor(timeLeft / 60);
                    const secs = (timeLeft % 60).toString().padStart(2, '0');
                    btnText = `AGUARDANDO... ${mins}:${secs}`;
                    btnClass += " disabled";
                    action = "";
                }
            } 
            else if (this.pendingSquadIds.length < rift.minSquad) {
                btnText = `REQUER ${rift.minSquad} SERVOS`;
            }

            html += `
                <div class="rift-card" style="${cardStyle}">
                    <div class="rift-header">
                        <h3>${icon} ${rift.name.toUpperCase()}</h3>
                        <span style="color:${this.getDifficultyColor(rift.difficulty, this.pendingSquadPower)}">Dif: ${rift.difficulty}</span>
                    </div>
                    <p style="color:#aaa; font-size:0.8rem; margin-bottom:10px; font-style:italic;">${rift.desc}</p>
                    
                    <div style="display:flex; justify-content:space-between; font-size:0.7rem; color:#666; margin-bottom:10px; border-top:1px solid #333; padding-top:5px;">
                        <span>⏳ ${rift.duration / 1000}s</span>
                        <span>💀 Risco Base: ${(rift.baseRisk * 100)}%</span>
                    </div>

                    <button class="${btnClass}" style="width:100%;" onclick="${action}" ${action === "" ? 'disabled' : ''}>
                        ${btnText}
                    </button>
                </div>
            `;
        }
        container.innerHTML = html;

        footer.innerHTML = `
            <div style="font-size:0.7rem; color:#666; font-style:italic; width:100%; text-align:center;">
                ${this.pendingSquadIds.length > 0 ? "Pronto para o Vazio." : "Selecione servos na aba 'Exército'."}
            </div>
        `;
    },

    // --- UTILS ---
    toggleSelection(id, isChecked) {
        if (isChecked) { if(!this.pendingSquadIds.includes(id)) this.pendingSquadIds.push(id); }
        else { this.pendingSquadIds = this.pendingSquadIds.filter(i => i !== id); }
        this.recalcPower();
        this.updateContent();
    },

    recalcPower() {
        let p = 0;
        const GS = window.GameState;
        this.pendingSquadIds.forEach(id => {
            const u = GS.entities.find(e => e.id === id);
            if(u) {
                let unitPower = (u.damage || 10) + (u.hp / 10);
                if (u.role === 'assassin') unitPower *= 1.5;
                if (u.traits && u.traits.some(t => t.includes('veteran'))) unitPower *= 1.2;
                p += unitPower;
            }
        });
        this.pendingSquadPower = Math.floor(p);
    },

    launchDungeon(id) {
        if(this.pendingSquadIds.length === 0) { 
            window.Notify.show("Selecione um esquadrão primeiro!", "warn"); 
            return; 
        }
        window.DungeonManager.startExpedition(id, this.pendingSquadIds);
        this.pendingSquadIds = [];
        this.pendingSquadPower = 0;
        this.updateContent();
    },

    startRenaming(id) {
        this.isEditing = true;
        document.getElementById(`name-display-${id}`).style.display = 'none';
        const input = document.getElementById(`name-input-${id}`);
        input.style.display = 'block';
        input.focus();
    },

    finishRenaming(id) {
        const input = document.getElementById(`name-input-${id}`);
        if (input) {
            const val = input.value.trim();
            const unit = window.GameState.entities.find(e => e.id === id);
            if (unit && val.length > 0) unit.customName = val;
        }
        this.isEditing = false;
        this.updateContent();
    },

    getIcon(id) {
        if(window.Boot && window.Boot.manifest && window.Boot.manifest[id]) return window.Boot.manifest[id];
        return 'assets/ui/icon_placeholder.png';
    },

    getHpColor(u) {
        const pct = u.hp / u.maxHp;
        return pct > 0.6 ? '#4caf50' : (pct > 0.3 ? '#ff9800' : '#f44336');
    },

    getDifficultyColor(diff, power) {
        if (power >= diff) return '#4caf50'; 
        if (power >= diff * 0.7) return '#ff9800'; 
        return '#f44336'; 
    }
};