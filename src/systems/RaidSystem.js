// src/systems/RaidSystem.js
// Version: 1.0 (Narrative Driven Raids)
// Descrição: Gerencia ondas de inimigos baseadas no ciclo dia/noite e progresso da campanha.

window.RaidSystem = {
    raidActive: false,
    raidCooldown: 0,
    lastRaidDay: -1,

    // Configuração de Inimigos e seus "Custos" de dificuldade
    enemyCost: {
        'scavenger': 1,   // Barato, bucha de canhão
        'void_caster': 3, // Médio, dano à distância
        'void_tank': 8    // Caro, exige exército para matar
    },

    init() {
        console.log("[RaidSystem] Defesas em alerta...");
        // Se conecta ao loop principal ou eventos se necessário
        if (window.EventBus) {
            window.EventBus.on('day_night_cycle', (percent) => this.checkRaidStatus(percent));
        }
    },

    update() {
        const GS = window.GameState;
        if (!GS || GS.isPaused) return;

        // Verifica o horário para iniciar a Raid (Ex: Ao anoitecer, 75% do ciclo)
        if (GS.dayNight >= 75 && GS.dayNight < 76) {
            if (this.lastRaidDay !== GS.stats.days) {
                this.startNightRaid(GS);
                this.lastRaidDay = GS.stats.days;
            }
        }
    },

    startNightRaid(GS) {
        // Calcula o "Orçamento" da Raid (Pontos de Perigo)
        let threatLevel = this.calculateThreatLevel(GS);
        
        console.log(`[RaidSystem] INICIANDO RAID! Dia: ${GS.stats.days}, Ameaça: ${threatLevel}`);
        
        if (window.Notify) window.Notify.show("A NOITE TRAZ ORORES...", "warn");
        if (window.AudioSystem) window.AudioSystem.setMood('combat');

        // Gera a lista de inimigos baseada no orçamento
        const wave = this.generateWave(threatLevel, GS);
        
        // Spawna os inimigos com um pequeno intervalo entre eles
        let delay = 0;
        wave.forEach(enemyType => {
            setTimeout(() => {
                this.spawnRaider(enemyType, GS);
            }, delay);
            delay += 1500; // 1.5s entre cada spawn para não empilhar sprites
        });
    },

    calculateThreatLevel(GS) {
        const day = GS.stats.days || 0;
        const campaignStep = window.CampaignSystem ? window.CampaignSystem.currentStepIndex : 0;

        // --- CASO ESPECIAL: TUTORIAL (Dia 0 ou Passo 0) ---
        // Objetivo: Apenas fornecer corpos para o Arrastador
        if (day === 0 || campaignStep === 0) {
            return 2; // Custo exato de 2 Scavengers (1+1)
        }

        // --- FÓRMULA DE PROGRESSÃO ---
        // Base: 2 pontos + 2 pontos por dia
        let points = 2 + (day * 2.5);

        // Limiter baseado na Campanha (Evita monstros T3 se o jogador ainda está no T1)
        // Se ainda não construiu exército (Passo < 2), limita a dificuldade
        if (campaignStep < 2) {
            points = Math.min(points, 6); // Maximo 6 Scavengers ou 2 Casters
        } 
        else if (campaignStep < 4) {
            points = Math.min(points, 20); // Cap para Nível 2
        }

        return Math.floor(points);
    },

    generateWave(points, GS) {
        const wave = [];
        const day = GS.stats.days;

        // Lógica de Composição
        // Prioriza unidades mais fortes conforme o jogo avança
        
        while (points > 0) {
            // Dia 5+ permite Tanques
            if (day >= 5 && points >= this.enemyCost.void_tank && Math.random() > 0.7) {
                wave.push('void_tank');
                points -= this.enemyCost.void_tank;
            }
            // Dia 2+ permite Casters
            else if (day >= 2 && points >= this.enemyCost.void_caster && Math.random() > 0.5) {
                wave.push('void_caster');
                points -= this.enemyCost.void_caster;
            }
            // Sempre preenche o resto com Scavengers (bucha)
            else {
                wave.push('scavenger');
                points -= this.enemyCost.scavenger;
            }
        }
        
        return wave;
    },

// Alteração em RaidSystem.js -> spawnRaider
spawnRaider(type, GS) {
    // Escolhe um "Ponto de Invasão" comum para o grupo
    if (!this.currentRaidOrigin) {
        const angle = Math.random() * Math.PI * 2;
        this.currentRaidOrigin = {
            x: GS.nexusPos.x + Math.cos(angle) * 1000,
            y: GS.nexusPos.y + Math.sin(angle) * 1000
        };
    }

    // Spawn com pequeno offset do ponto de origem do grupo
    const offsetX = Math.random() * 100 - 50;
    const offsetY = Math.random() * 100 - 50;
    
    const enemy = new window.Enemy(type, this.currentRaidOrigin.x + offsetX, this.currentRaidOrigin.y + offsetY);
    GS.enemies.push(enemy);
}
};