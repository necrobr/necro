// Adicione isto ao window.DebugSystem ou cole no console para rodar agora:

window.auditSave = function() {
    const GS = window.GameState;
    if (!GS) { console.error("❌ GameState não encontrado!"); return; }

    console.group("%c📊 AUDITORIA DE SAVE STATE", "color: #00ffff; font-size: 14px; font-weight: bold; background: #222; padding: 4px;");

    // 1. DADOS GERAIS
    console.groupCollapsed("📝 Identidade e Progresso");
    console.log(`Legião: "${GS.brigadeName || 'Sem Nome'}"`);
    console.log(`Dia: ${GS.stats.days} | Ciclo: ${Math.floor(GS.dayNight)}%`);
    console.log(`Nexus Nível: ${GS.nexusLevel} | Posição: [${GS.nexusPos?.x}, ${GS.nexusPos?.y}]`);
    console.log(`Mapa Atual: ${GS.mapType}`);
    console.groupEnd();

    // 2. PLAYER
    console.groupCollapsed("👤 Lorde (Player)");
    if (GS.player) {
        console.log(`HP: ${GS.player.hp}/${GS.player.maxHp}`);
        console.log(`Posição: [${Math.floor(GS.player.x)}, ${Math.floor(GS.player.y)}]`);
        console.log(`Level: ${GS.playerStats?.level || 1} | XP: ${GS.playerStats?.will || 0}`);
        console.log("Equipamentos:", GS.equipped);
        console.log("Inventário:", GS.inventory);
    } else {
        console.error("❌ PLAYER NÃO ENCONTRADO NA MEMÓRIA!");
    }
    console.groupEnd();

    // 3. ECONOMIA
    console.groupCollapsed("💰 Recursos");
    console.table(GS.resources);
    console.log("Capacidade de Armazenamento:", GS.resources.storage);
    console.groupEnd();

    // 4. ENTIDADES (Servos e Inimigos)
    console.groupCollapsed(`🧟 Entidades (${GS.entities.length} Servos, ${GS.enemies.length} Inimigos)`);
    
    // Contagem por Tipo
    const counts = {};
    GS.entities.forEach(e => { counts[e.role] = (counts[e.role] || 0) + 1; });
    console.log("Servos por Função:", counts);

    // Validação de IA
    const brokenAI = GS.entities.filter(e => !e.fsm && e.role !== 'structure');
    if (brokenAI.length > 0) console.warn(`⚠️ ${brokenAI.length} Servos sem Cérebro (IA Quebrada)!`, brokenAI);
    else console.log("✅ Toda IA Operacional.");
    
    console.log("Inimigos Ativos:", GS.enemies.map(e => e.type));
    console.groupEnd();

    // 5. MAPA E ESTRUTURAS
    console.groupCollapsed("🏗️ Mapa e Estruturas");
    if (GS.map && GS.map.length > 0) {
        console.log(`Tamanho do Grid: ${GS.map.length}x${GS.map[0].length}`);
        
        let structCount = 0;
        let ghostCount = 0;
        
        GS.map.forEach(row => row.forEach(cell => {
            if (cell.struct) {
                if (cell.struct.type === 'occupied_tile') {
                    // Verifica se a raiz existe
                    const root = cell.struct.root;
                    if (!GS.map[root.y][root.x].struct) ghostCount++;
                } else {
                    structCount++;
                }
            }
        }));
        
        console.log(`Estruturas Reais: ${structCount}`);
        if (ghostCount > 0) console.error(`❌ ${ghostCount} Tiles Fantasmas Detectados (Erro de Colisão)`);
        else console.log("✅ Integridade Estrutural: 100%");
        
    } else {
        console.error("❌ MAPA VAZIO OU NÃO INICIALIZADO!");
    }
    console.groupEnd();

    // 6. TECHS E QUESTS
    console.groupCollapsed("📜 Conhecimento e Saga");
    console.log("Desbloqueados (Arquiteto):", GS.unlocked);
    console.log("Techs (Forja):", GS.techs);
    console.log("Progresso da Quest:", GS.questData);
    console.groupEnd();

    console.groupEnd(); // Fim do Relatório Principal
    return "Auditoria Concluída.";
};