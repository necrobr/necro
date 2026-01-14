// src/utils/RenderGizmos.js
// Version: 1.0 (Auxiliary Draw Tools)

window.RenderGizmos = {
    
    // Desenha as Setas 3D (Eixos X, Y, Z) no cursor
    drawAxes(g, isoX, isoY, size = 40) {
        // Eixo Z (AZUL) - Altura
        g.lineStyle(3, 0x0088FF, 1);
        g.moveTo(isoX, isoY);
        g.lineTo(isoX, isoY - size);
        // Ponta Z
        g.lineTo(isoX - 3, isoY - size + 5);
        g.moveTo(isoX, isoY - size);
        g.lineTo(isoX + 3, isoY - size + 5);

        // Eixo X (VERMELHO) - Direita-Baixo
        g.lineStyle(3, 0xFF0000, 1);
        g.moveTo(isoX, isoY);
        g.lineTo(isoX + size, isoY + (size/2));

        // Eixo Y (VERDE) - Esquerda-Baixo
        g.lineStyle(3, 0x00FF00, 1);
        g.moveTo(isoX, isoY);
        g.lineTo(isoX - size, isoY + (size/2));
    },

    // Desenha um Grid ao redor do cursor no modo construção
    drawLocalGrid(g, gridX, gridY, radius = 5) {
        const GS = window.GameState;
        const CONFIG = window.CONFIG;
        const RS = window.RenderSystem; // Para usar o gridToIso dele

        g.lineStyle(1, 0xFFFFFF, 0.15); // Linha branca bem suave

        const startX = Math.max(0, gridX - radius);
        const endX = Math.min(CONFIG.MAP_SIZE, gridX + radius);
        const startY = Math.max(0, gridY - radius);
        const endY = Math.min(CONFIG.MAP_SIZE, gridY + radius);

        // Desenha os losangos da área
        for (let y = startY; y <= endY; y++) {
            for (let x = startX; x <= endX; x++) {
                const iso = RS.gridToIso(x, y);
                this.drawIsoRect(g, iso.x, iso.y);
            }
        }
    },

    // Helper de desenho de retângulo isométrico
    drawIsoRect(g, isoX, isoY, widthTiles = 1, heightTiles = 1, color = null, alpha = 0.3) {
        // TILE_W = 64, TILE_H = 32
        // Cálculo para suporte a multitiles (2x2, 4x4) rotacionados
        
        // Vértice Topo (0,0 lógico visual)
        const topX = isoX; 
        const topY = isoY - 16; // -16 é o topo do losango padrão 64x32

        // Vetores de direção isométrica
        const vecX_dx = 32; const vecX_dy = 16;
        const vecY_dx = -32; const vecY_dy = 16;

        // 4 Pontos do Losango Gigante
        const p1 = { x: isoX, y: isoY - 16 }; // Top
        
        // Direita (ponto final do eixo X)
        const p2 = { 
            x: p1.x + (vecX_dx * widthTiles), 
            y: p1.y + (vecX_dy * widthTiles) 
        };
        
        // Baixo (Soma dos vetores X e Y)
        const p3 = { 
            x: p1.x + (vecX_dx * widthTiles) + (vecY_dx * heightTiles), 
            y: p1.y + (vecX_dy * widthTiles) + (vecY_dy * heightTiles) 
        };
        
        // Esquerda (ponto final do eixo Y)
        const p4 = { 
            x: p1.x + (vecY_dx * heightTiles), 
            y: p1.y + (vecY_dy * heightTiles) 
        };

        if (color !== null) g.beginFill(color, alpha);
        
        g.moveTo(p1.x, p1.y);
        g.lineTo(p2.x, p2.y);
        g.lineTo(p3.x, p3.y);
        g.lineTo(p4.x, p4.y);
        g.lineTo(p1.x, p1.y);

        if (color !== null) g.endFill();
    }
};