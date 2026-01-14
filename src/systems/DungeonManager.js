/**
 * @file src/systems/DungeonManager.js
 * @version 14.0 - Name Persistence & Cinematic Return
 * @description Corrige salvamento de nomes e adia o spawn para após o fechamento do modal.
 */

window.DungeonManager = {
    version: "14.0",
    lastCheckDay: -1,

    init() {
        if (!window.DungeonData) {
            console.error("[DungeonManager] DungeonData.js não carregado!");
            return;
        }
        console.log(`[DungeonManager] v${this.version} carregado.`);
        
        if (window.GameState) {
            if (!window.GameState.dungeonCooldowns) window.GameState.dungeonCooldowns = {};
            if (!window.GameState.dynamicItems) window.GameState.dynamicItems = {};
            this.lastCheckDay = window.GameState.stats.days;
        }
        this.processOfflineProgress();
    },

    update() {
        const GS = window.GameState;
        if (!GS) return;

        // Reset Diário
        if (GS.stats.days > this.lastCheckDay) {
            this.lastCheckDay = GS.stats.days;
            if (window.Notify) window.Notify.show("☀️ Novo Dia: Missões resetadas!", "info");
            if (window.OverseerPanel && window.OverseerPanel.isActive) window.OverseerPanel.updateContent();
        }

        // Checa Tempo (Sem alterar estado, apenas libera UI)
        if (GS.activeExpeditions && GS.activeExpeditions.length > 0) {
            const now = Date.now();
            let hasChanges = false;
            
            GS.activeExpeditions.forEach(exp => {
                // Se acabou o tempo e ainda não está marcado como "pronto para coleta"
                if (!exp.finished && now >= exp.returnTime) {
                    exp.finished = true; // Isso libera o botão "RESGATAR" no painel
                    hasChanges = true;
                    if (window.Notify) window.Notify.show(`Retorno: "${exp.riftName}"`, "success");
                    if (window.AudioSystem) window.AudioSystem.play('portal');
                }
            });

            if (hasChanges && window.OverseerPanel && window.OverseerPanel.isActive) {
                window.OverseerPanel.updateContent();
            }
        }
    },

    processOfflineProgress() {
        const GS = window.GameState;
        if (!GS || !GS.activeExpeditions) return;
        const now = Date.now();
        GS.activeExpeditions.forEach(exp => {
            if (!exp.returnTime) exp.returnTime = exp.startTime + exp.totalDuration;
            if (!exp.finished && now >= exp.returnTime) exp.finished = true;
        });
    },

    // =========================================================================
    // 1. INICIAR (COM SALVAMENTO ROBUSTO DE NOME)
    // =========================================================================
    startExpedition(riftId, squadIds) {
        const GS = window.GameState;
        const rift = window.DungeonData.rifts[riftId];
        if (!rift) return;

        if (rift.isDaily && GS.dungeonCooldowns && GS.dungeonCooldowns[riftId] === GS.stats.days) {
            window.Notify.show("Rotina diária já concluída.", "warn");
            return;
        }

        const squadData = [];
        let totalPower = 0;
        let speedBonus = 1.0;
        
        // Loop Reverso para remover do mapa
        for (let i = GS.entities.length - 1; i >= 0; i--) {
            const unit = GS.entities[i];
            if (squadIds.includes(unit.id)) {
                if (unit.role === 'assassin') speedBonus -= 0.15;
                
                // --- PONTO CRÍTICO: SALVAMENTO DE DADOS ---
                squadData.push({
                    id: unit.id, 
                    role: unit.role, 
                    // Salva explicitamente o customName se existir
                    customName: unit.customName || null, 
                    name: unit.name, 
                    
                    hp: unit.hp, 
                    maxHp: unit.maxHp, 
                    spriteId: unit.spriteId, 
                    damage: unit.damage, 
                    traits: [...(unit.traits || [])], 
                    survived: true // Padrão inicial
                });
                
                totalPower += (unit.damage || 10) + ((unit.maxHp || 100) / 10);
                if (unit.visual) unit.visual.destroy();
                GS.entities.splice(i, 1);
            }
        }

        const duration = rift.duration * Math.max(0.5, speedBonus);
        const startTime = Date.now();

        const expedition = {
            id: `exp_${Date.now()}`,
            riftId: rift.id, 
            riftName: rift.name, 
            riftTier: rift.tier,
            visuals: rift.visuals,
            startTime, 
            returnTime: startTime + duration, 
            totalDuration: duration,
            squad: squadData, 
            power: Math.floor(totalPower), 
            finished: false, 
            loot: [],
            casualties: [], // Lista de mortos
            survivors: []   // Lista de vivos (preenchida no resolve)
        };

        if (!GS.activeExpeditions) GS.activeExpeditions = [];
        GS.activeExpeditions.push(expedition);

        if (window.AudioSystem) { 
            window.AudioSystem.play('portal'); 
            setTimeout(() => window.AudioSystem.play('void'), 400); 
        }
        window.Notify.show(`A Legião partiu para ${rift.name}.`, "info");
        
        if (window.OverseerPanel) {
            window.OverseerPanel.pendingSquadIds = [];
            window.OverseerPanel.pendingSquadPower = 0;
            window.OverseerPanel.updateContent();
        }
        GS.saveGame();
    },

    // =========================================================================
    // 2. CÁLCULO DE RESULTADO (MAS NÃO SPAWNA AINDA)
    // =========================================================================
    resolveExpedition(expeditionId) {
        const GS = window.GameState;
        const exp = GS.activeExpeditions.find(e => e.id === expeditionId);
        if (!exp) return;

        const rift = window.DungeonData.rifts[exp.riftId];
        
        // Se já calculou (clicou duas vezes), só mostra o relatório
        if (exp.isCalculated) {
            this.showReport(exp);
            return;
        }

        // 1. Cálculo de Sobrevivência
        let survivalChance = 1.0 - (rift.baseRisk || 0.1); 
        if (exp.power > rift.difficulty) survivalChance += 0.15;
        const hasStealth = exp.squad.some(u => u.traits.includes('stealth'));
        if (hasStealth) survivalChance += 0.1;

        exp.squad.forEach(u => {
            let personalChance = survivalChance;
            if (u.traits.includes('veteran_rank_1')) personalChance += 0.1;
            if (Math.random() > personalChance) u.survived = false;
        });

        // Separa Vivos e Mortos
        exp.survivors = exp.squad.filter(u => u.survived);
        exp.casualties = exp.squad.filter(u => !u.survived);

        // 2. Geração de Loot (Baseado nos Vivos)
        exp.loot = [];
        if (exp.survivors.length > 0) {
            const rolls = exp.survivors.length * 2;
            for(let i=0; i<rolls; i++) {
                const entry = this.pickLoot(rift.lootTable);
                if (entry) {
                    if (entry.type === 'resource') {
                        const amt = Math.floor(Math.random() * (entry.max - entry.min + 1)) + entry.min;
                        this.addLootToStack(exp.loot, 'resource', entry.id, amt, this.translate(entry.id));
                    } 
                    else if (entry.type === 'item') {
                        const item = this.generateDynamicItem(entry.baseId, rift.tier);
                        this.addLootToStack(exp.loot, 'item', item.uniqueId, 1, item.name, item);
                    }
                }
            }
        }

        // 3. Trava Diária
        if (rift.isDaily) {
            if (!GS.dungeonCooldowns) GS.dungeonCooldowns = {};
            GS.dungeonCooldowns[rift.id] = GS.stats.days;
        }

        // 4. Marca como calculado para não rolar dados de novo
        exp.isCalculated = true; 

        // 5. Exibe Modal (O Spawn acontece só depois)
        this.showReport(exp);
    },

    // =========================================================================
    // 3. FINALIZAR (CHAMADO PELO BOTÃO DO MODAL)
    // =========================================================================
    finalizeReturn(expeditionId) {
        const GS = window.GameState;
        const exp = GS.activeExpeditions.find(e => e.id === expeditionId);
        
        // Remove Modal
        const modal = document.getElementById('dungeon-report-modal');
        if (modal) modal.remove();

        if (!exp) return;

        // 1. Processa Loot e Recursos
        exp.loot.forEach(l => {
            if (l.type === 'item') window.EquipmentSystem?.addItem(l.id);
            else GS.addResource(l.id, l.amount);
        });

        // 2. Spawn Visual no Mapa (Com atraso para ver o efeito)
        this.returnSquadToMap(exp);

        // 3. Remove da lista ativa
        GS.activeExpeditions = GS.activeExpeditions.filter(e => e.id !== expeditionId);
        
        // 4. Salva
        GS.saveGame();
        if (window.OverseerPanel) window.OverseerPanel.updateContent();
    },

    // =========================================================================
    // 4. SPAWN FÍSICO (COM RESTAURAÇÃO DE NOME CORRIGIDA)
    // =========================================================================
    returnSquadToMap(exp) {
        const GS = window.GameState;
        const survivors = exp.survivors;

        // Localiza Ponto de Spawn
        let spawnX = 500, spawnY = 500;
        const portal = GS.entities.find(e => e.type === 'void_gate');
        if (portal) { spawnX = portal.x; spawnY = portal.y + 80; }
        else if (GS.nexusPos) { spawnX = GS.nexusPos.x; spawnY = GS.nexusPos.y + 120; }

        // Efeito de Loot no Portal
        if (window.GameEngine && exp.loot.length > 0) {
            window.GameEngine.spawnParticle(spawnX, spawnY - 60, "ESPÓLIOS!", "#ffd700");
        }

        // Spawn Unidades
        survivors.forEach((uData, i) => {
            // Aplica Buff de Veterano antes de criar
            if (!uData.traits.includes('veteran_rank_1')) {
                uData.traits.push('veteran_rank_1');
                uData.damage = Math.floor((uData.damage || 10) * 1.15);
                uData.maxHp = Math.floor((uData.maxHp || 100) + 20);
            }

            const angle = (Math.PI * 2 * i) / Math.max(1, survivors.length);
            const sx = spawnX + Math.cos(angle) * 70;
            const sy = spawnY + Math.sin(angle) * 70;

            // Factory
            let ent = null;
            try {
                if (uData.role === 'assassin' && window.Assassin) ent = new window.Assassin(uData.role, sx, sy);
                else if (uData.role === 'companion' && window.Companion) ent = new window.Companion(uData.role, sx, sy);
                else if (window.Servant) ent = new window.Servant(uData.role, sx, sy);
            } catch(e) { console.error(e); }

            if (ent) {
                // --- RESTAURAÇÃO DE DADOS ---
                ent.hp = uData.maxHp; 
                ent.maxHp = uData.maxHp; 
                
                // Nome Original (Database)
                ent.name = uData.name; 
                
                // Nome Customizado (Renomeado) - A CORREÇÃO
                if (uData.customName) {
                    ent.customName = uData.customName;
                }

                ent.traits = [...uData.traits];
                ent.damage = uData.damage;
                
                GS.entities.push(ent);

                // Efeitos Visuais (VFX)
                if(window.GameEngine) {
                    for(let k=0; k<5; k++) window.GameEngine.spawnVisualParticle(sx, sy, 'void_mist');
                    
                    // Texto Veterano
                    if(ent.traits.includes('veteran_rank_1')) {
                        setTimeout(() => window.GameEngine.spawnParticle(sx, sy-40, "🎖️ VETERANO", "#ffd700"), 400);
                    }
                }
            }
        });
    },

    // =========================================================================
    // 5. MODAL DE RELATÓRIO
    // =========================================================================
    showReport(exp) {
        // Remove antigo
        const old = document.getElementById('dungeon-report-modal');
        if(old) old.remove();

        const modal = document.createElement('div');
        modal.id = 'dungeon-report-modal';
        modal.className = 'modal-overlay active';
        modal.style.zIndex = "9999";

        // Gera HTML de Loot
        let lootHtml = exp.loot.length > 0 
            ? exp.loot.map(l => {
                const color = l.type==='item' ? (l.data.color || '#ffd700') : '#81c784';
                return `<div style="border:1px solid ${color}; color:${color}; padding:5px; margin:2px; background:rgba(0,0,0,0.5); font-size:0.8rem; display:inline-block;">
                            ${l.type==='item' ? '★' : '+'} ${l.amount} ${l.name}
                        </div>`;
            }).join('')
            : '<div style="color:#666; font-style:italic;">Nenhum espólio recuperado.</div>';

        // Gera HTML de Baixas
        let deadHtml = exp.casualties.length > 0
            ? `<div style="margin-top:15px; border-top:1px solid #500; padding-top:10px;">
                <div style="color:#f44336; font-size:0.8rem; margin-bottom:5px;">BAIXAS:</div>
                ${exp.casualties.map(c => `<span style="color:#f44336; background:#200; padding:2px 5px; font-size:0.7rem;">† ${c.customName || c.name}</span>`).join(' ')}
               </div>`
            : `<div style="color:#4caf50; margin-top:10px; font-size:0.8rem;">Todos sobreviveram.</div>`;

        // Botão chama o finalizeReturn passando o ID
        modal.innerHTML = `
            <div style="width:400px; background:#0b0b0d; border:2px solid #c5a059; padding:20px; font-family:'Cinzel'; text-align:center; box-shadow:0 0 50px #000;">
                <h2 style="color:#c5a059; margin:0 0 10px 0;">RELATÓRIO DA FENDA</h2>
                <div style="color:#888; font-size:0.9rem; margin-bottom:15px;">${exp.riftName}</div>
                
                <div style="background:#111; padding:10px; border-radius:4px; margin-bottom:10px;">
                    ${lootHtml}
                </div>
                ${deadHtml}

                <button class="btn-gothic" style="width:100%; margin-top:20px; border-color:#c5a059; color:#c5a059;" 
                    onclick="window.DungeonManager.finalizeReturn('${exp.id}')">
                    ACEITAR RETORNO
                </button>
            </div>
        `;
        document.body.appendChild(modal);
        if(window.AudioSystem) window.AudioSystem.play(exp.casualties.length === 0 ? 'victory' : 'error');
    },

    // Helpers
    pickLoot(table) {
        if (!table) return null;
        for (let entry of table) {
            if (Math.random() <= entry.chance) return entry;
        }
        return null;
    },

    addLootToStack(arr, type, id, amount, name, data = null) {
        const exist = arr.find(l => l.type === type && l.id === id);
        if (exist && type !== 'item') { exist.amount += amount; } 
        else { arr.push({ type, id, amount, name, data }); }
    },

    translate(id) {
        const dict = { wood:'Madeira', iron:'Ferro', bone:'Ossos', souls:'Almas', dark_steel:'Aço Sombrio', essence_pure:'Essência' };
        return dict[id] || id;
    },

       generateDynamicItem(baseId, riftTier) {
        const baseItem = window.DB.items[baseId];
        // Fallback robusto
        if (!baseItem) return { uniqueId: `junk_${Date.now()}`, name: "Destroços", rarity: "common", icon: "🗑️" };

        const rng = Math.random();
        let prefix = null;
        let rarity = 'common';
        
        // --- MUDANÇA: Usa DungeonData para afixos ---
        const affixes = window.DungeonData.affixes;

        if (rng < 0.35 && affixes && affixes.prefixes) {
            prefix = affixes.prefixes[Math.floor(Math.random() * affixes.prefixes.length)];
            rarity = 'rare';
        }

        const newItem = JSON.parse(JSON.stringify(baseItem));
        newItem.uniqueId = `item_${Date.now()}_${Math.floor(Math.random() * 99999)}`;
        
        if (prefix) {
            newItem.name = `${prefix.name} ${baseItem.name}`;
            newItem.rarity = rarity;
            newItem.color = prefix.color;
            newItem.desc += ` (${prefix.desc})`; // Adiciona descrição do afixo
            
            if (newItem.stats) {
                for (let statKey in prefix.mod) {
                    if (newItem.stats[statKey]) {
                        newItem.stats[statKey] = Math.floor(newItem.stats[statKey] * prefix.mod[statKey]);
                    }
                }
            }
        }

        if (window.GameState) window.GameState.dynamicItems[newItem.uniqueId] = newItem;
        
        return newItem;
    },


};