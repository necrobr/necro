// src/utils/MathUtils.js

window.MathUtils = {
    // 1. Rotação (A que causou o crash anterior)
    rotatePoint(x, y, size, rotation) {
        const N = size - 1;
        switch (rotation) {
            case 1: return { x: N - y, y: x };
            case 2: return { x: N - x, y: N - y };
            case 3: return { x: y, y: N - x };
            default: return { x: x, y: y };
        }
    }, // <--- CERTIFIQUE-SE DE QUE ESTA VÍRGULA EXISTE

    // 2. Distância
    getDist(x1, y1, x2, y2) {
        return Math.hypot(x2 - x1, y2 - y1);
    }, // <--- E ESTA TAMBÉM

    // 3. Interpolação
    lerp(start, end, amt) {
        return (1 - amt) * start + amt * end;
    }, // <--- E ESTA

    // 4. Gerador de ID (A que deu erro de Syntax)
    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    } // A última não precisa de vírgula, mas pode ter.
};