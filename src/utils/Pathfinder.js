// src/utils/Pathfinder.js
// Version: 14.0 - Open Walk (Buildings do not block)

window.Pathfinder = {
    collisionCache: null, // 0: Bloqueio (Água/Vazio), 1: Livre (Chão/Construções)
    mapSize: 0,
    tileSize: 64,

    updateGrid(GS) {
        if (!window.CONFIG) return;
        const size = window.CONFIG.MAP_SIZE;
        this.mapSize = size;

        if (!this.collisionCache || this.collisionCache.length !== size * size) {
            this.collisionCache = new Uint8Array(size * size);
        }

        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const cell = GS.map[y][x];
                let type = 1; // TUDO É LIVRE POR PADRÃO

                // ÚNICO BLOQUEIO REAL: Limites do mundo ou Água
                if (!cell || cell.terrain === 'ocean' || cell.terrain === 'void') {
                    type = 0;
                }

                this.collisionCache[y * size + x] = type;
            }
        }
    },

    // Função necessária para evitar o erro do JobSystem
    updateTile(gx, gy, isWalkable) {
        if (!this.collisionCache) return;
        if (gx < 0 || gy < 0 || gx >= this.mapSize || gy >= this.mapSize) return;
        this.collisionCache[gy * this.mapSize + gx] = isWalkable ? 1 : 0;
    },
    // No Pathfinder.js, ajuste a função shouldBeTransparent:

    shouldBeTransparent(gx, gy) {
        const GS = window.GameState;
        if (!GS.map[gy] || !GS.map[gy][gx]) return false;

        const struct = GS.map[gy][gx].struct;
        if (!struct) return false;

        // Se for 'despojos' ou 'stockpile', NUNCA fica transparente (é baixo, não tampa o player)
        if (struct.type === 'despojos' || struct.type === 'stockpile' ||
            (struct.root && (GS.map[struct.root.y][struct.root.x].struct.type === 'despojos'))) {
            return false;
        }

        // Estruturas realmente altas (Area >= 4, ex: 2x2 do Nexus ou torres) ficam transparentes
        const db = window.DB.buildings[struct.type];
        if (db && db.size) {
            return (db.size.w * db.size.h) >= 4;
        }
        return false;
    },

    findPath(startPixel, endPixel) {
        // Como não há obstáculos, o "caminho" é uma linha reta direta ao destino
        return [{ x: endPixel.x, y: endPixel.y }];
    }
};