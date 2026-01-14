// src/core/Config.js
window.CONFIG = {
    TILE_SIZE: 64,
    MAP_SIZE: 100,
    SCALE_UNITS: 0.6,
    SCALE_STRUCTS: 0.9,
    SCALE_PROPS: 0.9,
    INITIAL_ZOOM: 0.5,

    INITIAL_RESOURCES: {
        souls: 150, // Um pouco mais de almas para garantir testes
        wood: 60,
        iron: 0,

        pop: 3,
        maxPop: 8, // AUMENTADO de 5 para 8 para evitar "População Cheia" no início

        corpses: 0,
        meat: 0,
        bone: 0,
        essence_impure: 0,
        essence_pure: 0,
        dark_steel: 0,
        runic_bone: 0,

        storage: {
            wood: 1000, iron: 1000, souls: 10000, corpses: 1000,
            meat: 1000, bone: 1000, essence_impure: 1000,
            essence_pure: 1000, dark_steel: 1000, runic_bone: 1000
        }
    }


};