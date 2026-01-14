// src/systems/FogSystem.js
// Version: 3.0 (Expanded Vision)
// Descrição: Aumenta o raio de visão para reduzir a sensação de claustrofobia.

window.FogSystem = {
    lastUpdate: 0, 
    updateInterval: 50, // Reduzido de 100ms para 50ms (luz acompanha melhor o movimento rápido)
    
    update() {
        const now = Date.now(); 
        if (now - this.lastUpdate < this.updateInterval) return; 
        this.lastUpdate = now;
        
        const GS = window.GameState; 
        if (!GS.fowMap || GS.fowMap.length === 0) return;
        const CONFIG = window.CONFIG;
        
        // 1. DECAIMENTO: O que era visível vira memória (Visitado)
        // Isso garante que se você sair de perto, a área escurece levemente, mas não some.
        for(let y = 0; y < CONFIG.MAP_SIZE; y++) {
            for(let x = 0; x < CONFIG.MAP_SIZE; x++) { 
                if(GS.fowMap[y][x] === 2) {
                    GS.fowMap[y][x] = 1; 
                }
            }
        }
        
        // 2. NOVA VISÃO (Valores Aumentados!)
        
        // Jogador (Heroi): Aumentado de 8 para 16
        // Agora você enxerga muito mais longe ao redor do personagem.
        if (GS.player) {
            this.revealArea(GS.player.x, GS.player.y, 16); 
        }
        
        // Nexus: Aumentado de 12 para 22
        // A base deve ser um local seguro e bem iluminado.
        if (GS.nexusPos) {
            this.revealArea(GS.nexusPos.x, GS.nexusPos.y, 22);
        }

        // Unidades e Estruturas
        GS.entities.forEach(e => { 
            if (e.hp <= 0) return;

            let radius = 6; // Padrão aumentado de 5 para 6
            
            // Estruturas iluminam bem mais agora
            if (e.role === 'structure') {
                if (e.type === 'tower') radius = 14; // Torres são faróis
                else if (e.type === 'temple') radius = 12;
                else if (e.type === 'stockpile') radius = 10;
                else radius = 8; // Outras construções
            }
            
            // Companheiros/Guardas veem mais longe
            if (e.role === 'companion' || e.role === 'scout') radius = 12;

            this.revealArea(e.x, e.y, radius); 
        });
    },
    
    revealArea(worldX, worldY, radius) {
        const CONFIG = window.CONFIG;
        const TILE = CONFIG.TILE_SIZE;
        
        // Converte pixel do mundo para grid
        const cx = Math.floor(worldX / TILE); 
        const cy = Math.floor(worldY / TILE); 
        
        // Otimização: Pré-calcula quadrado do raio
        const r2 = radius * radius;
        
        // Define limites (Bounding Box) para não checar o mapa todo
        const minX = Math.max(0, cx - radius);
        const maxX = Math.min(CONFIG.MAP_SIZE - 1, cx + radius);
        const minY = Math.max(0, cy - radius);
        const maxY = Math.min(CONFIG.MAP_SIZE - 1, cy + radius);

        for(let y = minY; y <= maxY; y++) {
            for(let x = minX; x <= maxX; x++) {
                // Cálculo de distância circular (mais orgânico que quadrado)
                // Se estiver dentro do círculo...
                if((x - cx)**2 + (y - cy)**2 <= r2) {
                    // ...Define como Visão Ativa (2)
                    // Isso "acende" a luz totalmente no RenderSystem
                    window.GameState.fowMap[y][x] = 2; 
                }
            }
        }
    }
};