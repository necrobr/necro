// src/utils/InputHelper.js
// Version: 5.0 (Precision Sensor & World Mapping)
// Descrição: Utilitário de conversão de coordenadas e sensor de detecção de objetos.

window.InputHelper = {
    /**
     * Converte coordenadas da tela (clientX/Y) para coordenadas lógicas do Grid e do Mundo.
     * @param {number} clientX 
     * @param {number} clientY 
     * @returns {Object} gx, gy (grade) e wx, wy (pixels do mundo)
     */
    screenToGrid(clientX, clientY) {
        const RS = window.RenderSystem;
        if (!RS || !RS.worldContainer) {
            return { gx: 0, gy: 0, wx: 0, wy: 0 };
        }

        // 1. Converte a posição da tela para a posição local dentro do container PIXI (considera zoom/pan)
        const visualP = RS.worldContainer.toLocal(new PIXI.Point(clientX, clientY));

        // 2. Transforma coordenadas Isométricas em Grade Lógica (gx, gy)
        // Baseado na proporção 2:1 (64x32)
        const rawGx = (visualP.y / 16 + visualP.x / 32) / 2;
        const rawGy = (visualP.y / 16 - visualP.x / 32) / 2;

        const gx = Math.floor(rawGx);
        const gy = Math.floor(rawGy);

        // 3. Calcula wx/wy (centro do tile no mundo real para as unidades caminharem)
        const wx = gx * 64 + 32;
        const wy = gy * 64 + 32;

        return { gx, gy, wx, wy };
    },

    /**
     * Detecta o objeto sob as coordenadas informadas, funcionando como o SENSOR do jogador.
     * @param {number} gx - Grade X
     * @param {number} gy - Grade Y
     * @param {number} wx - Mundo X (pixels)
     * @param {number} wy - Mundo Y (pixels)
     * @returns {Object|null} Retorna a entidade ou um objeto sintético de recurso
     */
    // No InputHelper.js, atualize findObjectUnderMouse:

    findObjectUnderMouse(gx, gy, wx, wy) {
        const GS = window.GameState;
        if (!GS || !GS.map) return null;

        // 1. PRIORIDADE MÁXIMA: UNIDADES VIVAS (Heroi, Servos, Inimigos)
        const allUnits = [...GS.entities, ...GS.enemies];
        if (GS.player) allUnits.push(GS.player);
        for (let ent of allUnits) {
            if (ent.hp > 0 && ent.role !== 'removed') {
                const dist = Math.hypot(ent.x - wx, ent.y - wy);
                if (dist < 45) return ent;
            }
        }

        // 2. SEGUNDA PRIORIDADE: ESTRUTURAS (Nexus, Despojos, etc)
        if (gy >= 0 && gy < window.CONFIG.MAP_SIZE && gx >= 0 && gx < window.CONFIG.MAP_SIZE) {
            const cell = GS.map[gy][gx];
            if (cell && cell.struct) {
                let struct = cell.struct;
                // Se for um tile ocupado, redireciona para a raiz da estrutura
                if (struct.type === 'occupied_tile' && struct.root) {
                    struct = GS.map[struct.root.y][struct.root.x].struct;
                }
                return struct; // Retorna a estrutura para o Inspector
            }

            // 3. TERCEIRA PRIORIDADE: RECURSOS (Árvores, Pedras e CORPOS)
            if (cell && cell.propType) {
                return {
                    id: `prop_${gx}_${gy}`,
                    role: 'prop',
                    isProp: true,
                    gx: gx, gy: gy,
                    x: gx * 64 + 32, y: gy * 64 + 32,
                    propType: cell.propType,
                    name: cell.propType === 'corpse' ? "Cadáver" : "Recurso",
                    desc: cell.propType === 'corpse' ? "Matéria pronta para o Talho." : "Objeto do mundo."
                };
            }

            // 4. ÚLTIMA OPÇÃO: O TILE VAZIO (PROBE)
            return {
                id: `tile_${gx}_${gy}`,
                role: 'tile_probe',
                isTile: true,
                gx: gx, gy: gy,
                x: gx * 64 + 32, // ADICIONADO: Posição X em pixels
                y: gy * 64 + 32, // ADICIONADO: Posição Y em pixels
                terrain: cell.terrain,
                name: `Solo [${gx},${gy}]`
            };
        }
        return null;
    },

    /**
     * Verifica se um ponto (px, py) está dentro de um retângulo.
     * Útil para UI e colisões simples.
     */
    isInside(px, py, x, y, width, height) {
        return px >= x && px <= x + width && py >= y && py <= y + height;
    }
};

console.log("[InputHelper] v5.0 - Sensor de Mundo carregado com sucesso.");