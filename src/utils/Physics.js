/**
 * @file src/utils/Physics.js
 * @version 4.0 - Open World Edition
 * @description Gerencia separação de unidades e knockback. 
 * Removida colisão física com estruturas para permitir "Open Walk".
 */

window.Physics = {
    spatialHash: {},
    cellSize: 128,

    clear() { this.spatialHash = {}; },

    addToHash(entity) {
        const key = this.getKey(entity.x, entity.y);
        if (!this.spatialHash[key]) this.spatialHash[key] = [];
        this.spatialHash[key].push(entity);
    },

    getKey(x, y) {
        const cx = Math.floor(x / this.cellSize);
        const cy = Math.floor(y / this.cellSize);
        return `${cx},${cy}`;
    },

    rebuildHash(entities) {
        this.clear();
        for(let e of entities) {
            // Apenas entidades vivas e móveis entram no cálculo de separação
            if(e.hp > 0 && e.role !== 'structure' && e.state !== 'dead') {
                this.addToHash(e);
            }
        }
    },

    /**
     * Aplica uma força de empurrão (combate)
     */
    applyKnockback(target, source, power = 15) {
        if (!target || !source) return;
        
        const angle = Math.atan2(target.y - source.y, target.x - source.x);
        target.kbX = Math.cos(angle) * power;
        target.kbY = Math.sin(angle) * power;
        
        // Feedback visual de pulo
        if (target.visual) target.visual.y -= 5;
    },

    /**
     * Resolve o movimento final, aplicando knockback e separação de unidades
     */
// src/utils/Physics.js

    resolve(entity) {
        if (!entity || entity.state === 'dead') return;
        const GS = window.GameState;

        // 1. Aplica Velocidade/Knockback
        let nextX = entity.x + (entity.kbX || 0);
        let nextY = entity.y + (entity.kbY || 0);

        // 2. VERIFICAÇÃO DE COLISÃO SÓLIDA (A Nova Lógica)
        if (this.isSolid(nextX, nextY, GS)) {
            // Se vai bater, tenta deslizar (Slide)
            if (!this.isSolid(nextX, entity.y, GS)) {
                nextY = entity.y; // Bloqueia Y, move X
            } else if (!this.isSolid(entity.x, nextY, GS)) {
                nextX = entity.x; // Bloqueia X, move Y
            } else {
                // Beco sem saída: Cancela movimento
                nextX = entity.x;
                nextY = entity.y;
            }
        }

        // 3. Aplica Posição Final
        entity.x = nextX;
        entity.y = nextY;

        // 4. Decaimento do Knockback
        if (entity.kbX) entity.kbX *= 0.8;
        if (entity.kbY) entity.kbY *= 0.8;
        if (Math.abs(entity.kbX) < 0.1) entity.kbX = 0;
        if (Math.abs(entity.kbY) < 0.1) entity.kbY = 0;

        // 5. Separação de Unidades (Soft Collision)
        this.resolveUnitSeparation(entity);
    },

    // Nova função auxiliar para checar parede
    isSolid(px, py, GS) {
        const tx = Math.floor(px / 64);
        const ty = Math.floor(py / 64);
        
        // Fora do mapa = Sólido
        if (tx < 0 || ty < 0 || tx >= window.CONFIG.MAP_SIZE || ty >= window.CONFIG.MAP_SIZE) return true;
        
        const cell = GS.map[ty][tx];
        
        // Estrutura = Sólido (exceto estradas)
        if (cell.struct && !['road', 'bridge', 'gate_open'].includes(cell.struct.type)) return true;
        
        // Prop Sólido (Árvore, Pedra)
        if (cell.propType && !['cuttree', 'corpse'].includes(cell.propType)) return true;
        
        // Água
        if (cell.terrain === 'ocean') return true;

        return false;
    },

    /**
     * Faz com que unidades próximas se empurrem levemente para não ficarem "coladas"
     */
    resolveUnitSeparation(entity) {
        const cx = Math.floor(entity.x / this.cellSize);
        const cy = Math.floor(entity.y / this.cellSize);
        
        let neighbors = [];
        for(let y = cy - 1; y <= cy + 1; y++) {
            for(let x = cx - 1; x <= cx + 1; x++) {
                const key = `${x},${y}`;
                if (this.spatialHash[key]) neighbors = neighbors.concat(this.spatialHash[key]);
            }
        }

        // O Herói empurra mais os outros do que é empurrado
        const pushStrength = (entity.role === 'hero') ? 0.1 : 0.25;

        for (let other of neighbors) {
            if (other === entity) continue;
            
            // Se ambos estiverem trabalhando no mesmo recurso, ignoramos a separação 
            // para que possam minerar/cortar juntos no mesmo tile.
            if (entity.state === 'working' && other.state === 'working') continue;

            const dx = entity.x - other.x;
            const dy = entity.y - other.y;
            const distSq = dx*dx + dy*dy;
            const minDist = 30; // Raio de conforto da unidade

            if (distSq < minDist * minDist) {
                let dist = Math.sqrt(distSq);
                if (dist < 0.1) dist = 0.1;
                
                const force = (minDist - dist) * pushStrength;
                entity.x += (dx / dist) * force; 
                entity.y += (dy / dist) * force;
            }
        }
    }
};

// Vincula ao sistema global usado pelos Servos e Player
window.PhysicsTool = window.Physics;