// src/ui/MantlePanel.js

window.MantlePanel = {
    el: null,
    isActive: false,

    init() {
        this.createDOM();
    },

    createDOM() {
        const div = document.createElement('div');
        div.id = 'mantle-panel';
        div.className = 'modal-overlay ui-interactive';
        div.style.cssText = `
            display:none; position:fixed; inset:0; background:rgba(0,0,0,0.85);
            z-index:5000; align-items:center; justify-content:center;
            font-family:'Cinzel', serif; backdrop-filter: blur(5px);
        `;
        
        div.innerHTML = `
            <div style="width:900px; background:#0a0a0a; border:2px solid #c5a059; padding:30px; position:relative; box-shadow: 0 0 50px #000;">
                <button onclick="window.MantlePanel.hide()" style="position:absolute; top:10px; right:15px; background:none; border:none; color:#666; font-size:1.5rem; cursor:pointer;">&times;</button>
                
                <h2 style="text-align:center; color:#c5a059; margin-top:0; letter-spacing:4px;">OS MANTOS DA ETERNIDADE</h2>
                <div style="text-align:center; color:#888; font-size:0.8rem; margin-bottom:30px;">
                    PONTOS DE VONTADE DISPONÍVEIS: <span id="mantle-points-count" style="color:#fff; font-weight:bold; font-size:1.2rem;">0</span>
                </div>

                <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:20px;" id="mantle-grid">
                    <!-- Colunas General, Sorcerer, Tyrant injetadas aqui -->
                </div>
            </div>
        `;
        document.body.appendChild(div);
        this.el = div;
    },

    show() {
        this.render();
        this.el.style.display = 'flex';
        this.isActive = true;
    },

    hide() {
        this.el.style.display = 'none';
        this.isActive = false;
    },

    render() {
        const GS = window.GameState;
        const DB = window.DB.mantles;
        const grid = document.getElementById('mantle-grid');
        document.getElementById('mantle-points-count').innerText = GS.playerStats.mantlePoints;
        
        grid.innerHTML = '';

        for (let key in DB) {
            const mantle = DB[key];
            const currentLevel = GS.mantleLevels[key] || 0;

            const col = document.createElement('div');
            col.style.cssText = `background:rgba(20,20,20,0.8); border:1px solid #333; padding:15px; display:flex; flex-direction:column;`;
            
            let tiersHtml = '';
            mantle.tiers.forEach((tier, index) => {
                const isUnlocked = currentLevel > index;
                const canUnlock = currentLevel === index && GS.playerStats.mantlePoints > 0;
                const opacity = isUnlocked ? 1 : 0.4;
                const border = isUnlocked ? `1px solid ${mantle.color}` : '1px solid #222';

                tiersHtml += `
                    <div style="margin-bottom:15px; padding:10px; background:#000; border:${border}; opacity:${opacity}; position:relative;">
                        <div style="color:${mantle.color}; font-size:0.7rem; font-weight:bold;">TIER ${tier.level}</div>
                        <div style="color:#fff; font-size:0.9rem;">${tier.name}</div>
                        <div style="color:#888; font-size:0.75rem; font-style:italic;">${tier.desc}</div>
                        ${canUnlock ? `<button onclick="window.MantlePanel.buy('${key}', ${index})" style="margin-top:10px; width:100%; background:${mantle.color}; border:none; color:#000; font-family:'Cinzel'; cursor:pointer; font-weight:bold;">REIVINDICAR</button>` : ''}
                        ${isUnlocked ? `<div style="position:absolute; top:5px; right:5px; color:#4caf50;">✓</div>` : ''}
                    </div>
                `;
            });

            col.innerHTML = `
                <div style="text-align:center; margin-bottom:20px;">
                    <div style="font-size:2.5rem;">${mantle.icon}</div>
                    <h3 style="color:${mantle.color}; margin:5px 0;">${mantle.name}</h3>
                    <p style="font-size:0.7rem; color:#666;">${mantle.desc}</p>
                </div>
                <div style="flex:1;">${tiersHtml}</div>
            `;
            grid.appendChild(col);
        }
    },

    buy(mantleKey, tierIndex) {
        const GS = window.GameState;
        const tierData = window.DB.mantles[mantleKey].tiers[tierIndex];

        if (GS.playerStats.mantlePoints > 0) {
            GS.playerStats.mantlePoints--;
            GS.mantleLevels[mantleKey] = (GS.mantleLevels[mantleKey] || 0) + 1;
            
            this.applyEffect(tierData.effect);
            
            if (window.AudioSystem) window.AudioSystem.play('success');
            if (window.Notify) window.Notify.show(`VONTADE APLICADA: ${tierData.name}`, "success");
            
            this.render();
            GS.saveGame();
        }
    },

    applyEffect(effect) {
        const GS = window.GameState;
        if (effect.type === 'stat') {
            // Aplica bônus diretos no GameState ou Player
            if (effect.stat === 'maxPop') {
                GS.resources.maxPop += effect.value;
                GS.recalculateStorage();
            }
            if (effect.stat === 'lifesteal' && GS.player) {
                GS.player.lifesteal = effect.value;
            }
            // Adicione outras lógicas de stats conforme necessário
        }
        if (effect.type === 'unlock') {
            GS.unlocked.push(effect.skill);
        }
    }
};