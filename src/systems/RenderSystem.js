// src/systems/RenderSystem.js
// Version: 3.1 (The Will Update - Visual Refinement)
// Descrição: Engine gráfica PIXI.JS. Gerencia camadas, filtros de Sede e iluminação.

window.RenderSystem = {
    thirstBlur: new PIXI.filters.BlurFilter(),
    thirstMatrix: new PIXI.ColorMatrixFilter(),
    app: null,
    textures: {},
    corpseTextureCache: null,

    // Containers
    worldContainer: null,
    layers: { terrain: null, sorted: null, fx: null, fog: null, ui: null },

    // Objetos Visuais
    dayNightFilter: null,
    hoverFilter: null,
    selectorGraphics: null,
    selectionBoxGraphics: null,
    hpBarsGraphics: null,
    pathGraphics: null,

    // Fog & Luz
    fogOverlay: null,
    lightTexture: null,
    lightPool: [],
    activeLights: [],
    visitedGraphics: null,

    // Performance Tools
    textPool: [],
    globalTime: 0,
    lastHoveredSprite: null,



    // =========================================================================
    // FUNÇÃO DE OBTENÇÃO DE SPRITE DE LUZ (REUTILIZAÇÃO DE POOL)
    // =========================================================================
    getLightSprite() {
        let sprite = null;
        // Verifica se o pool existe e tem algo
        if (this.lightPool && this.lightPool.length > 0) {
            sprite = this.lightPool.pop();
        } else {
            // Cria um novo se o pool estiver vazio
            sprite = new PIXI.Sprite(this.lightTexture);
            sprite.anchor.set(0.5);
            sprite.blendMode = PIXI.BLEND_MODES.DST_OUT;
        }
        return sprite;
    },

    updateLighting(GS) {
        // Limpeza de luzes ativas para reciclagem
        while (this.activeLights.length > 0) {
            const light = this.activeLights.pop();
            this.layers.fog.removeChild(light);
            this.lightPool.push(light);
        }

        // Checagem de segurança para o Launcher
        let fogEnabled = true;
        const savedSettings = JSON.parse(localStorage.getItem('necrocity_settings') || '{}');
        if (window.Launcher && window.Launcher.settings) {
            fogEnabled = window.Launcher.settings.fogEnabled;
        } else if (savedSettings.fogEnabled !== undefined) {
            fogEnabled = savedSettings.fogEnabled;
        }

        this.fogOverlay.visible = fogEnabled;
        if (!fogEnabled) return;

        this.fogOverlay.width = this.app.screen.width;
        this.fogOverlay.height = this.app.screen.height;

        const lightsToDraw = [];
        if (GS.player) lightsToDraw.push({ x: GS.player.x, y: GS.player.y, radius: 3.5, flicker: true });

        // Coleta luzes das torres e nexus
        GS.entities.forEach(ent => {
            if (Math.abs(ent.x - GS.camera.x) > 2000) return;
            if (ent.role === 'tower') lightsToDraw.push({ x: ent.x, y: ent.y, radius: 5.0, flicker: false });
            if (ent.type === 'nexus') {
                const pulse = Math.sin(this.globalTime * 3) * 1.5;
                lightsToDraw.push({ x: ent.x, y: ent.y, radius: 8.0 + pulse, flicker: false });
            }
        });

        // Desenha as luzes usando a função que estava faltando
        const zoom = GS.camera.zoom;
        lightsToDraw.forEach(src => {
            const isoPos = this.gridToIsoFromPixel(src.x, src.y);
            const worldPoint = new PIXI.Point(isoPos.x, isoPos.y - 32);
            const screenPoint = this.worldContainer.toGlobal(worldPoint);

            if (screenPoint.x < -300 || screenPoint.x > this.app.screen.width + 300 ||
                screenPoint.y < -300 || screenPoint.y > this.app.screen.height + 300) return;

            // CHAMADA SEGURA DA FUNÇÃO:
            const lightSprite = this.getLightSprite();

            lightSprite.x = screenPoint.x;
            lightSprite.y = screenPoint.y;
            let baseScale = src.radius * zoom;
            if (src.flicker) baseScale += Math.sin(this.globalTime * 5) * (0.05 * zoom);

            lightSprite.scale.set(baseScale, baseScale * 0.6);
            this.layers.fog.addChild(lightSprite);
            this.activeLights.push(lightSprite);
        });
    },
    // =========================================================================
    // INICIALIZAÇÃO DO SISTEMA DE RENDERIZAÇÃO
    // =========================================================================
    async init() {
        console.log("[RenderSystem] Engine Gráfica v3.1 (The Will Edition) Iniciada.");

        if (typeof PIXI === 'undefined') return false;
        const container = document.getElementById('game-container');
        if (!container) return false;

        const oldCanvas = document.getElementById("render-canvas");
        if (oldCanvas) oldCanvas.remove();

        const canvasElement = document.createElement('canvas');
        canvasElement.id = "render-canvas";
        canvasElement.style.width = "100%";
        canvasElement.style.height = "100%";
        canvasElement.oncontextmenu = (e) => { e.preventDefault(); return false; };
        container.appendChild(canvasElement);

        PIXI.settings.SCALE_MODE = PIXI.SCALE_MODES.NEAREST;
        PIXI.settings.ROUND_PIXELS = true;
        PIXI.utils.skipHello();

        this.app = new PIXI.Application({
            view: canvasElement,
            resizeTo: window,
            backgroundColor: 0x050505,
            autoDensity: true,
            resolution: window.devicePixelRatio || 1,
            antialias: false,
        });

        if (this.app.renderer.type === PIXI.RENDERER_TYPE.WEBGL) {
            const ColorMatrix = PIXI.ColorMatrixFilter || PIXI.filters.ColorMatrixFilter;
            this.hoverFilter = new ColorMatrix();
            this.hoverFilter.brightness(1.4, false);
        }

        this.generateLightTexture();
        this.setupLayers();
        this.setupSelectionGraphics();

        window.addEventListener('resize', () => {
            if (this.app && this.app.renderer) {
                this.app.renderer.resize(window.innerWidth, window.innerHeight);
                this.resizeFogOverlay();
            }
        });

        if (window.WeatherSystem && window.WeatherSystem.initShaders) window.WeatherSystem.initShaders();
        return true;
    },
    // =========================================================================
    // CONFIGURAÇÃO DA CAIXA DE SELEÇÃO RTS
    //  =========================================================================
    setupSelectionGraphics() {
        if (this.selectionBoxGraphics) this.selectionBoxGraphics.destroy();
        this.selectionBoxGraphics = new PIXI.Graphics();
        this.selectionBoxGraphics.zIndex = 9999;
        this.app.stage.addChild(this.selectionBoxGraphics);
    },
    // =========================================================================
    // CONFIGURAÇÃO DAS CAMADAS DE RENDERIZAÇÃO
    // =========================================================================
    setupLayers() {
        if (!this.app) return;
        if (this.worldContainer) {
            this.app.stage.removeChild(this.worldContainer);
            this.worldContainer.destroy({ children: true });
        }

        this.worldContainer = new PIXI.Container();
        this.worldContainer.sortableChildren = true;
        this.app.stage.addChild(this.worldContainer);

        this.layers.terrain = new PIXI.Container(); this.layers.terrain.zIndex = 0;
        this.layers.sorted = new PIXI.Container(); this.layers.sorted.sortableChildren = true; this.layers.sorted.zIndex = 1;
        this.layers.fx = new PIXI.Container(); this.layers.fx.zIndex = 2;
        this.layers.ui = new PIXI.Container(); this.layers.ui.zIndex = 3;

        this.worldContainer.addChild(this.layers.terrain);
        this.worldContainer.addChild(this.layers.sorted);
        this.worldContainer.addChild(this.layers.fx);
        this.worldContainer.addChild(this.layers.ui);

        this.layers.fog = new PIXI.Container(); this.layers.fog.zIndex = 100;
        this.app.stage.addChild(this.layers.fog);

        this.fogOverlay = new PIXI.Graphics();
        this.layers.fog.addChild(this.fogOverlay);
        this.resizeFogOverlay();

        this.visitedGraphics = new PIXI.Graphics();
        this.visitedGraphics.blendMode = PIXI.BLEND_MODES.DST_OUT;
        this.layers.fog.addChild(this.visitedGraphics);

        if (this.app.renderer.type === PIXI.RENDERER_TYPE.WEBGL) {
            const Blur = PIXI.BlurFilter || PIXI.filters.BlurFilter;
            const blur = new Blur();
            blur.blur = 16;
            blur.quality = 1;
            this.layers.fog.filters = [blur];

            const ColorMatrix = PIXI.ColorMatrixFilter || PIXI.filters.ColorMatrixFilter;
            if (ColorMatrix) {
                this.dayNightFilter = new ColorMatrix();
                this.worldContainer.filters = [this.dayNightFilter];
            }
        }

        this.selectorGraphics = new PIXI.Graphics();
        this.layers.fx.addChild(this.selectorGraphics);
        this.hpBarsGraphics = new PIXI.Graphics();
        this.layers.ui.addChild(this.hpBarsGraphics);
        this.pathGraphics = new PIXI.Graphics();
        this.layers.fx.addChild(this.pathGraphics);
    },
    // =========================================================================
    // GERA TEXTURA DE LUZ RADIAL
    // =========================================================================
    generateLightTexture() {
        const r = 128; const c = document.createElement('canvas'); c.width = r * 2; c.height = r * 2;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(r, r, 0, r, r, r);
        g.addColorStop(0, 'rgba(255, 255, 255, 1.0)'); g.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
        this.lightTexture = PIXI.Texture.from(c);
    },
    // =========================================================================
    // REDIMENSIONA A SOBREPOSIÇÃO DE NÉVOA
    // =========================================================================
    resizeFogOverlay() {
        if (!this.fogOverlay || !this.app) return;
        this.fogOverlay.clear();
        this.fogOverlay.beginFill(0x050515, 0.65);
        this.fogOverlay.drawRect(0, 0, this.app.screen.width, this.app.screen.height);
        this.fogOverlay.endFill();
    },

    // =========================================================================
    // LOOP DE RENDERIZAÇÃO (SYNC)
    // =========================================================================

    sync(GS) {
        if (!this.app || !this.worldContainer) return;
        this.globalTime += 0.05;

        // Centralização da Câmera
        const cx = this.app.screen.width / 2;
        const cy = this.app.screen.height / 2;
        this.worldContainer.position.set(cx, cy);
        this.worldContainer.pivot.set(GS.camera.x, GS.camera.y);
        this.worldContainer.scale.set(GS.camera.zoom);

        // Core Sync
        this.updateHoverEffects(GS);
        this.updateBuildSelector(GS);
        this.syncEntities(GS);
        this.syncParticles(GS);
        this.updateOcclusion(GS);
        this.updateHealthBars(GS);
        this.drawUnitPaths(GS);
        this.updateLighting(GS);
        this.drawVisitedTiles(GS);
        this.updateSelectionBox();
        this.drawSelectionCircles(GS);

        // Desenha a caixa de seleção RTS
        if (this.selectionBoxGraphics) {
            this.selectionBoxGraphics.clear();
            const input = window.InputSystem;

            // Segurança: Verifica se está selecionando E se o ponto inicial existe
            if (input.isBoxSelecting && input.selectionStart) {
                const start = input.selectionStart;
                const current = input.screenPos; // Correção: usamos screenPos em vez de selectionEnd

                if (start && current) {
                    this.selectionBoxGraphics.lineStyle(1, 0x00FF00, 0.8);
                    this.selectionBoxGraphics.beginFill(0x00FF00, 0.2);
                    this.selectionBoxGraphics.drawRect(
                        start.x,
                        start.y,
                        current.x - start.x,
                        current.y - start.y
                    );
                    this.selectionBoxGraphics.endFill();
                }
            }
        }
        // Clima
        if (window.WeatherSystem && window.WeatherSystem.updateShaders) window.WeatherSystem.updateShaders();

        this.updateHealthBars(GS);
        this.updateLighting(GS);

        // --- ADICIONE ESTA LINHA AQUI ---
        this.applyThirstFX(GS);

        // O Clima geralmente é processado por último
        if (window.WeatherSystem && window.WeatherSystem.updateShaders) window.WeatherSystem.updateShaders();
    },

    // No init do RenderSystem.js, adicione um DisplacementFilter ou um Blur sutil
    // para a camada de névoa (FOG)

    setupFogFilter() {
        if (!this.layers.fog) return;

        // Filtro de Ruído para a névoa parecer fumaça se movendo
        const noiseFilter = new PIXI.filters.NoiseFilter();
        noiseFilter.noise = 0.2;
        noiseFilter.seed = Math.random();

        // Filtro de Desfoque apenas para as bordas (Vignette)
        this.layers.fog.filters = [noiseFilter];
    },

    // =========================================================================
    // EFEITOS VISUAIS DE SEDE]
    // =========================================================================

    applyThirstFX(GS) {
        const thirst = GS.soulThirst || 0;
        const matrix = this.dayNightFilter;

        if (!matrix) return;

        // 1. BASE DE COR "BLEAK" (SILENT HILL)
        // Começamos sempre um pouco desaturado para dar o clima Dark Fantasy
        matrix.reset();

        // A saturação base é 0.7 (clima frio). 
        // Quando a sede aumenta, ela cai até 0.1 (quase preto e branco)
        const satValue = Math.max(0.1, 0.7 - (thirst / 150));
        matrix.saturate(satValue);

        // 2. CONTRASTE E BRILHO
        // Conforme a sede aumenta, o mundo perde contraste (fica "lavado" e cinza)
        const contrast = Math.max(0.5, 1 - (thirst / 200));
        matrix.contrast(contrast);

        // 3. ELIMINANDO O AZUL HORRÍVEL (Correção de Tom)
        // Se estiver de noite, aplicamos um azul acinzentado MUITO sutil, não vibrante.
        this.applyNormalDayNight(GS, matrix);

        // 4. NÉVOA VOLUMÉTRICA (Efeito Silent Hill via PixiJS)
        // Em vez de usar CSS, vamos mexer na névoa do RenderSystem
        if (this.fogOverlay) {
            // A névoa (fog) fica mais densa conforme a sede aumenta
            // 0 sede = 0.4 opacidade | 100 sede = 0.85 opacidade
            const fogIntensity = 0.4 + (thirst / 200);
            this.fogOverlay.alpha = Math.min(0.9, fogIntensity);

            // Se a sede for alta, a névoa "fecha" o raio de visão
            if (thirst > 70 && window.FogSystem) {
                window.FogSystem.updateInterval = 200; // Névoa fica "instável"
            }
        }
    },

    // Movi a lógica original de Dia/Noite para cá para limpar o código
    applyNormalDayNight(GS, matrix) {
        const dayNight = GS.dayNight; // 0 a 100

        // Lógica: 
        // 0-40 (Dia - Amarelado Pálido)
        // 40-60 (Transição)
        // 60-90 (Noite - Cinza Azulado Escuro)

        if (dayNight > 50) {
            // NOITE (Estilo Silent Hill: Cinza Escuro, não Azul Neon)
            const nightFactor = Math.min(1, (dayNight - 50) / 20);

            // Reduzimos o canal Azul (B) para não ficar aquele azul elétrico
            // matrix.matrix = [ R, 0, 0, 0, offset, G, ..., B, ...]
            matrix.matrix[4] -= 0.1 * nightFactor; // Menos vermelho
            matrix.matrix[9] -= 0.1 * nightFactor; // Menos verde
            matrix.matrix[14] += 0.05 * nightFactor; // Apenas um toque de azul frio

            matrix.brightness(1 - (0.4 * nightFactor), false);
        } else {
            // DIA (Luz de "Inverno" - Fria e Pálida)
            matrix.brightness(1.1, false);
        }
    },

    updateVignette(thirst) {
        // Procura o elemento de Overlay no HTML
        let v = document.getElementById('vignette-overlay');
        if (!v) {
            v = document.createElement('div');
            v.id = 'vignette-overlay';
            v.style.cssText = `
            position:fixed; inset:0; pointer-events:none; z-index:9000;
            background: radial-gradient(circle, transparent 50%, black 150%);
            opacity:0; transition: opacity 0.5s;
        `;
            document.body.appendChild(v);
        }

        if (thirst > 70) {
            // Aumenta a escuridão das bordas conforme a sede
            v.style.opacity = ((thirst - 70) / 30) * 0.8;
        } else {
            v.style.opacity = "0";
        }
    },

    // =========================================================================
    // VISUALIZAÇÃO DE CAMINHOS E BARS
    // =========================================================================
    drawUnitPaths(GS) {
        if (!this.pathGraphics) return;
        const g = this.pathGraphics;
        g.clear();
        if (GS.selectedEntities && GS.selectedEntities.length > 0) {
            GS.selectedEntities.forEach(ent => {
                if (ent.path && ent.path.length > 0) {
                    const color = (ent.role === 'enemy') ? 0xFF8800 : 0x00FFFF;
                    g.lineStyle(2, color, 0.5);
                    const startIso = this.gridToIsoFromPixel(ent.x, ent.y);
                    g.moveTo(startIso.x, startIso.y);
                    for (let i = 0; i < ent.path.length; i++) {
                        const iso = this.gridToIsoFromPixel(ent.path[i].x, ent.path[i].y);
                        g.lineTo(iso.x, iso.y);
                    }
                }
            });
        }
    },

    updateHealthBars(GS) {
        if (!this.hpBarsGraphics) return;
        const g = this.hpBarsGraphics;
        g.clear();

        const selected = GS.selectedEntities || [];
        // Garante que as listas de unidades existam antes de concatenar
        const entities = GS.entities || [];
        const enemies = GS.enemies || [];
        const units = [...entities, ...enemies];

        if (GS.player) units.push(GS.player);

        units.forEach(u => {
            if (!u || u.hp <= 0 || !u.visual || !u.visual.visible) return;
            if (u.hp < u.maxHp || selected.includes(u) || this.lastHoveredSprite === u.visual) {
                const width = 40, height = 4;
                const x = u.visual.x - width / 2;
                const y = u.visual.y - u.visual.height - 10;
                g.beginFill(0x000000); g.drawRect(x, y, width, height); g.endFill();
                const pct = Math.max(0, u.hp / u.maxHp);
                const color = (u.role === 'enemy') ? 0xFF0000 : 0x00FF00;
                g.beginFill(color); g.drawRect(x, y, width * pct, height); g.endFill();
            }
        });
    },

    // =========================================================================
    // CONSTRUÇÃO DO MUNDO
    // =========================================================================
    // src/systems/RenderSystem.js

    // =========================================================================
    // CONSTRUÇÃO DO MUNDO (Variação de Tiles & Pivô Central)
    // =========================================================================

    /**
     * @method buildWorld
     * @version 4.0 (Variations 1-4 & Center Pivot)
     * @description Reconstrói visualmente o terreno. Utiliza um hash matemático
     * para variar os tiles de chão sem sobrecarregar o save data.
     */
    buildWorld(GS) {
        // 1. Validação de Segurança
        if (!GS || !GS.map || GS.map.length === 0) {
            console.warn("[RenderSystem] Abortando buildWorld: Mapa não inicializado.");
            return;
        }

        // 2. Limpeza das Camadas Estáticas (Terrain e Sorted)
        if (!this.layers.terrain || !this.layers.sorted) {
            console.error("[RenderSystem] Camadas de renderização não encontradas.");
            return;
        }
        this.layers.terrain.removeChildren();
        this.layers.sorted.removeChildren();

        const MAP_SIZE = GS.map.length;
        const mapType = GS.mapType || 'dark_forest';

        console.log(`[RenderSystem] Materializando Bioma: ${mapType.toUpperCase()}`);

        // 3. Iteração Principal do Grid
        for (let y = 0; y < MAP_SIZE; y++) {
            if (!GS.map[y]) continue;

            for (let x = 0; x < GS.map[y].length; x++) {
                const cell = GS.map[y][x];
                if (!cell) continue;

                // Coordenada Isométrica Visual (Pivô Central)
                const iso = this.gridToIso(x, y);

                // --- LÓGICA DE TERRENO E VARIAÇÕES ---
                let texName = cell.terrain;

                // A. Variação Determinística para Tiles de Chão "Sólido"
                // Aplicamos variações (1 a 4) para Floresta, Pântano e Wasteland
                if (texName.includes('_center') || texName.includes('_land') || texName.includes('_ground')) {
                    // Cálculo de Hash para manter o mesmo tile no mesmo lugar sempre
                    const variantIndex = ((x * 7) + (y * 13)) % 4 + 1;
                    const variantName = `${texName}_${variantIndex}`;

                    // Se a textura variante existir no Boot.js, usamos ela. Caso contrário, usamos a base.
                    if (this.textures[variantName]) {
                        texName = variantName;
                    }
                }

                // B. Tratamento Especial para Água/Lodo (Não rotacionar)
                const isLiquid = texName.includes('water') || texName.includes('mud') || texName === 'ocean';

                // C. Criação do Sprite do Chão
                if (this.textures[texName]) {
                    const tileSprite = new PIXI.Sprite(this.textures[texName]);

                    // Pivô centralizado (32, 32 em um asset 64x64)
                    tileSprite.anchor.set(0.5, 0.5);
                    tileSprite.x = iso.x;
                    tileSprite.y = iso.y;

                    // Rotaciona tiles de "Mix/Grama" para quebrar o padrão visual (menos água/lodo)
                    if (!isLiquid && (texName.includes('mix') || texName.includes('grass'))) {
                        tileSprite.rotation = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2][(x + y) % 4];
                    }

                    this.layers.terrain.addChild(tileSprite);
                }

                // --- LÓGICA DE PROPS E ESTRUTURAS (Camada Sorted) ---
                // Se a célula contém uma estrutura real ou um prop (árvore, pedra, corpo)
                if (cell.struct || cell.propType) {
                    this.createStaticProp(cell, x, y, iso);
                }
            }
        }

        // 4. Finalização
        console.log(`[RenderSystem] buildWorld concluído: ${this.layers.terrain.children.length} tiles processados.`);
    },



    // ============================================================================
    // ADICIONA O SPRITE DA ESTRUTURA
    // ============================================================================
    // ============================================================================
    // ADICIONA O SPRITE DA ESTRUTURA (CORRIGIDO)
    // ============================================================================
    /**
         * @method addBuildingSprite
         * @description Materializa a representação visual de uma estrutura no mundo.
         * Inclui suporte a evolução de sprites do Nexus, alinhamento isométrico de precisão e efeitos de "Juice".
         */
    // src/systems/RenderSystem.js

    addBuildingSprite(gx, gy, type) {
        const GS = window.GameState;
        const dbInfo = window.DB.buildings[type];

        if (!dbInfo) {
            console.error(`[RenderSystem] Estrutura '${type}' não existe no Database.`);
            return;
        }

        // 1. DETERMINAÇÃO DA TEXTURA (Lógica de Evolução)
        let textureName = dbInfo.spriteId || type;

        // SE FOR NEXUS: Olha para o nível atual e pega o sprite específico
        if (type === 'nexus') {
            const currentLevel = GS.nexusLevel || 1;
            const levelData = dbInfo.sizeByLevel[currentLevel];

            if (levelData && levelData.sprite) {
                textureName = levelData.sprite;
                console.log(`[Render] Nexus Nível ${currentLevel} detectado. Usando sprite: ${textureName}`);
            }
        }

        // 2. BUSCA NO CACHE DE TEXTURAS
        // Tenta encontrar a chave exata ou com prefixo 'img_'
        let finalKey = null;
        if (this.textures[textureName]) {
            finalKey = textureName;
        } else if (this.textures['img_' + textureName]) {
            finalKey = 'img_' + textureName;
        }

        if (!finalKey) {
            console.error(`[RenderSystem] TEXTURA FALTANDO: ${textureName} (Level ${GS.nexusLevel})`);
            // Fallback visual para não crashar (quadrado branco)
            const sprite = new PIXI.Sprite(PIXI.Texture.WHITE);
            sprite.tint = 0xFF00FF; // Magenta para indicar erro
            this.finishSpriteSetup(sprite, gx, gy, type, dbInfo);
            return;
        }

        const sprite = new PIXI.Sprite(this.textures[finalKey]);
        this.finishSpriteSetup(sprite, gx, gy, type, dbInfo);
    },

    // Função auxiliar para evitar repetição de código
    finishSpriteSetup(sprite, gx, gy, type, dbInfo) {
        const GS = window.GameState;

        // 3. TAMANHO E POSICIONAMENTO
        const size = (type === 'nexus') ?
            (dbInfo.sizeByLevel[GS.nexusLevel] || { w: 1, h: 1 }) :
            (dbInfo.size || { w: 1, h: 1 });

        const topIso = this.gridToIso(gx, gy);
        const botIso = this.gridToIso(gx + size.w, gy + size.h);

        const centerX = (topIso.x + botIso.x) / 2;
        const centerY = (topIso.y + botIso.y) / 2;

        sprite.x = centerX;
        sprite.y = centerY;

        // 4. ANCORAGEM E OFFSET
        sprite.anchor.set(0.5, 1.0);

        if (dbInfo.visualOffset) {
            sprite.x += dbInfo.visualOffset.x || 0;
            sprite.y += dbInfo.visualOffset.y || 0;
        }

        // 5. CAMADAS E REFERÊNCIAS
        sprite.zIndex = sprite.y;
        sprite.isStructure = true;
        sprite.dbType = type;

        this.layers.sorted.addChild(sprite);

        if (GS.map[gy] && GS.map[gy][gx].struct) {
            // Se já tinha um visual antes (ex: do nível anterior), destrói para não duplicar
            if (GS.map[gy][gx].struct.visual) {
                try { GS.map[gy][gx].struct.visual.destroy(); } catch (e) { }
            }
            GS.map[gy][gx].struct.visual = sprite;
        }

        // 6. EFEITO DE NASCIMENTO (POP)
        sprite.scale.set(0);
        const targetScale = 1.0;
        let progress = 0;

        const popAnim = () => {
            progress += 0.08;
            const s = Math.sin(progress * Math.PI) * 0.2 + targetScale;
            if (progress >= 0.5) {
                sprite.scale.set(targetScale);
            } else {
                sprite.scale.set(s);
                requestAnimationFrame(popAnim);
            }
        };
        requestAnimationFrame(popAnim);
    },

    // =========================================================================
    // ADICIONA PROPS ESTÁTICOS (CORPOS, MÓVEIS, ETC)
    // =========================================================================

    createStaticProp(cell, x, y, iso) {
        // Ignora tiles fantasmas (ocupados por estruturas multi-tile)
        if (cell.propType === 'occupied_prop') return;
        if (cell.struct && cell.struct.type === 'occupied_tile') return;

        let texName = null;
        let isFloorDecal = false; // Se true, desenha centralizado e no fundo (ex: cadáveres)
        let dbData = null;

        // 1. Identifica se é Estrutura ou Prop Natural
        if (cell.struct) {
            const s = cell.struct;
            dbData = window.DB.buildings[s.type];
            // Prioridade de textura: SpriteId da instância > SpriteId do Banco > Tipo
            texName = s.spriteId || (dbData ? dbData.spriteId : s.type);
        } else if (cell.propType) {
            dbData = window.DB.props[cell.propType];
            texName = cell.propType;
            // Corpos são tratados como "Decalques de Chão" (não bloqueiam visão, ficam no pé)
            if (texName === 'corpse') isFloorDecal = true;
        }

        // 2. Validação da Textura no Manifesto
        if (!texName) return;

        // Tenta achar a textura com prefixo 'img_' se não achar a direta
        let finalTexture = this.textures[texName] || this.textures[`img_${texName}`];
        if (!finalTexture) return;

        const sprite = new PIXI.Sprite(finalTexture);

        // 3. Configuração de Pivô (Ancoragem)
        // isFloorDecal (Cadáver): Centro (0.5, 0.5)
        // Estrutura/Árvore: Pé da imagem (0.5, 1.0)
        sprite.anchor.set(0.5, isFloorDecal ? 0.5 : 1.0);

        // 4. Aplicação de Offsets (Ajuste fino de posição do Database)
        let offX = 0;
        let offY = 0;

        if (dbData && dbData.visualOffset) {
            offX = dbData.visualOffset.x || 0;
            offY = dbData.visualOffset.y || 0;
        }

        // 5. Posicionamento Final
        sprite.x = iso.x + offX;
        // Se for objeto em pé, ajustamos +16 para alinhar a base com o centro do losango isomérico
        sprite.y = (isFloorDecal ? iso.y : iso.y + 16) + offY;

        // 6. Ordenação (Z-Index)
        // Cadáveres ficam na camada 1 (acima do chão, abaixo de tudo)
        // Objetos em pé usam sua posição Y como profundidade
        if (isFloorDecal) {
            sprite.zIndex = 1;
            this.layers.terrain.addChild(sprite); // Desenha na camada de terreno para otimização
        } else {
            sprite.zIndex = sprite.y;
            this.layers.sorted.addChild(sprite);

            // Registra flags para o sistema de oclusão (X-Ray)
            sprite.isStructure = !!cell.struct;
        }

        // 7. Vinculação de Referência (Para permitir remoção posterior)
        if (cell.struct) cell.struct.visual = sprite;
        if (cell.propType) cell.visualProp = sprite;

        // 8. Tratamento Especial para Animação de Corpos (Cadáveres)
        if (isFloorDecal && cell.corpseData) {
            this.applyCorpseFrame(sprite, cell.corpseData);
        }
    },


    /**
     * @method applyCorpseFrame
     * @description Garante que o corpo morto exiba o último frame da animação de morte.
     */
    applyCorpseFrame(sprite, data) {
        const tex = sprite.texture;
        if (!tex || !data.totalFrames) return;

        const frameW = tex.baseTexture.width / data.totalFrames;
        const frameH = tex.baseTexture.height;

        // Define o frame como o último da tira (geralmente o frame de "caído")
        sprite.texture = new PIXI.Texture(
            tex.baseTexture,
            new PIXI.Rectangle((data.totalFrames - 1) * frameW, 0, frameW, frameH)
        );
    },


    // =========================================================================
    // ENTIDADES E LUZ
    // =========================================================================
    syncEntities(GS) {
        const all = [...GS.entities, ...GS.enemies];
        if (GS.player) all.push(GS.player);
        const now = Date.now();

        all.forEach(ent => {
            if (!ent || ent.role === 'removed') return;

            const iso = this.gridToIsoFromPixel(ent.x, ent.y);

            // Culling simples: Não processa se estiver muito longe da câmera
            if (ent !== GS.player && (Math.abs(iso.x - GS.camera.x) > 2000)) {
                if (ent.visual) ent.visual.visible = false;
                return;
            }

            if (!ent.visual) this.createUnitSprite(ent);
            const spr = ent.visual;
            spr.visible = true;
            spr.x = iso.x;
            spr.y = iso.y;
            spr.zIndex = spr.y; // Unidade mais pra baixo desenha por cima da de cima

            // Feedback de Hit
            if (ent.lastHitTime && (now - ent.lastHitTime < 150)) {
                spr.tint = 0xFF0000;
            } else {
                spr.tint = ent.originalTint || 0xFFFFFF;
            }

            // Controla se o sprite está virado para a direita ou esquerda
            if (ent.facingRight !== undefined) {
                spr.scale.x = ent.facingRight ? Math.abs(spr.scale.x) : -Math.abs(spr.scale.x);
            }

            // --- NOVO: ÍCONE DE VETERANO NO MAPA ---
            // Verifica se a entidade tem o trait
            if (ent.traits && ent.traits.includes('veteran_rank_1')) {
                const g = this.hpBarsGraphics; // Reusa o graphics da UI
                if (g) {
                    // Posição: Acima da barra de vida (que fica acima do sprite)
                    // spr.y é o pé. spr.height é a altura.
                    const badgeX = spr.x;
                    const badgeY = spr.y - spr.height - 25; 

                    // Desenha um Losango Dourado (Estrela Simplificada)
                    g.lineStyle(1, 0x000000, 1); // Borda preta
                    g.beginFill(0xFFD700);       // Ouro
                    
                    // Desenho geométrico
                    g.moveTo(badgeX, badgeY - 4);       // Topo
                    g.lineTo(badgeX + 4, badgeY);       // Direita
                    g.lineTo(badgeX, badgeY + 4);       // Baixo
                    g.lineTo(badgeX - 4, badgeY);       // Esquerda
                    g.closePath();
                    g.endFill();
                    
                    // (Opcional) Brilho interno simples
                    g.beginFill(0xFFFFFF, 0.5);
                    g.drawCircle(badgeX - 1, badgeY - 1, 1);
                    g.endFill();
                }
            }
            // Animator (se existir)
            if (ent.animator) this.animateSprite(ent, spr);
        });
    },

    //=========================================================================
    // CRIA O SPRITE DA UNIDADE
    //=========================================================================

    createUnitSprite(ent) {
        let texName = ent.spriteId || 'img_monster';
        const sprite = new PIXI.Sprite(this.textures[texName] || PIXI.Texture.WHITE);
        sprite.anchor.set(0.5, 1.0);
        sprite.scale.set(window.CONFIG.SCALE_UNITS || 0.85);
        this.layers.sorted.addChild(sprite);
        ent.visual = sprite;
    },

    animateSprite(ent, sprite) {
        const info = ent.animator.getCurrentInfo();
        if (!info || !this.textures[info.assetId]) return;

        const tex = this.textures[info.assetId];

        // PEGA O FRAME COUNT DO DB OU DO ANIMATOR
        const dbInfo = window.DB.servants[ent.role] || {};
        const totalFrames = dbInfo.frameCount || info.frames || 6;
        // Atualiza a textura se mudou o asset
        if (sprite.texture.baseTexture !== tex.baseTexture) {
            sprite.texture = new PIXI.Texture(tex.baseTexture);
        }
        // Calcula a largura e altura de cada frame
        const fw = Math.floor(tex.baseTexture.width / totalFrames);
        const fh = tex.baseTexture.height;
        // Garante que o frameIndex não ultrapasse o total
        const currentFrame = ent.animator.frameIndex % totalFrames;
        // Aplica o frame correto
        sprite.texture.frame = new PIXI.Rectangle(currentFrame * fw, 0, fw, fh);
    },

    // =========================================================================
    // SISTEMA DE ILUMINAÇÃO (FOG OF WAR)
    // =========================================================================    
    updateLighting(GS) {
        // 1. Limpeza de luzes antigas (Pool system)
        while (this.activeLights.length > 0) {
            const light = this.activeLights.pop();
            this.layers.fog.removeChild(light);
            this.lightPool.push(light);
        }

        // 2. VERIFICAÇÃO SEGURA: Busca no localStorage se o Launcher não existir
        let fogEnabled = true; // Padrão é ativado
        if (window.Launcher && window.Launcher.settings) {
            fogEnabled = window.Launcher.settings.fogEnabled;
        } else {
            // Se o Launcher sumiu (estamos no game.html), tenta ler o que foi salvo no menu
            const savedSettings = JSON.parse(localStorage.getItem('necrocity_settings') || '{}');
            if (savedSettings.fogEnabled !== undefined) {
                fogEnabled = savedSettings.fogEnabled;
            }
        }

        // Se o jogador desativou o Fog, esconde a camada escura e sai
        this.fogOverlay.visible = fogEnabled;
        if (!fogEnabled) return;

        // Ajusta o tamanho da camada de névoa para a tela atual
        this.fogOverlay.width = this.app.screen.width;
        this.fogOverlay.height = this.app.screen.height;
        // Prepara a lista de luzes para desenhar
        const lightsToDraw = [];

        // --- LUZ DO PLAYER ---
        if (GS.player) {
            lightsToDraw.push({ x: GS.player.x, y: GS.player.y, radius: 3.5, flicker: true });
        }

        // --- LUZ DAS ESTRUTURAS ---
        GS.entities.forEach(ent => {
            // Otimização: Só processa luzes perto da câmera
            if (Math.abs(ent.x - GS.camera.x) > 2000) return;
            // Luzes específicas por tipo de estrutura
            if (ent.role === 'tower') {
                lightsToDraw.push({ x: ent.x, y: ent.y, radius: 5.0, flicker: false });
            }
            if (ent.type === 'nexus') { // Corrigido de role para type
                const thirst = GS.soulThirst || 0;
                const speed = 3 + (thirst * 0.1);
                const pulse = Math.sin(this.globalTime * speed) * 1.5;
                lightsToDraw.push({ x: ent.x, y: ent.y, radius: 8.0 + pulse, flicker: false });
            }
        });

        const zoom = GS.camera.zoom;

        // 3. RENDERIZA AS "LUZES" (Que funcionam apagando o preto do Fog)
        lightsToDraw.forEach(src => {
            const isoPos = this.gridToIsoFromPixel(src.x, src.y);
            // Offset visual para a luz sair do peito/centro e não dos pés
            const worldPoint = new PIXI.Point(isoPos.x, isoPos.y - 32);
            const screenPoint = this.worldContainer.toGlobal(worldPoint);

            // Culling de luz (não desenha se estiver fora da tela)
            if (screenPoint.x < -300 || screenPoint.x > this.app.screen.width + 300 ||
                screenPoint.y < -300 || screenPoint.y > this.app.screen.height + 300) return;

            const lightSprite = window.RenderSystem.getLightSprite();
            lightSprite.x = screenPoint.x;
            lightSprite.y = screenPoint.y;

            let baseScale = src.radius * zoom;
            if (src.flicker) {
                baseScale += Math.sin(this.globalTime * 5 + src.x) * (0.05 * zoom);
            }

            // Aplica escala (luzes isométricas são chatas, 1.0 largura x 0.6 altura)
            lightSprite.scale.set(baseScale, baseScale * 0.6);

            this.layers.fog.addChild(lightSprite);
            this.activeLights.push(lightSprite);
        });
    },


    gridToIso(gx, gy) {
        return {
            x: (gx - gy) * 32,
            y: (gx + gy) * 16
        };
    },

    gridToIsoFromPixel(px, py) {
        // 1. Converte pixels brutos para posição na grade lógica (grid)
        // Usamos 64 porque é o seu TILE_SIZE definido no CONFIG.js
        const gx = px / 64;
        const gy = py / 64;
        // 2. Aplica a fórmula isométrica 2:1
        // 32 é a metade da largura visual do tile (64 / 2)
        // 16 é a metade da altura visual do tile (32 / 2)
        return {
            x: (gx - gy) * 32,
            y: (gx + gy) * 16
        };
    },

    // =========================================================================
    // PARTÍCULAS E TEXTOS FLUTUANTES
    // =========================================================================
    // =========================================================================
    // PARTÍCULAS (VERSÃO LIMPA & DEFINITIVA)
    // =========================================================================
    syncParticles(GS) {
        if (!this.layers.fx) return;

        // 1. Limpeza de Sprites Órfãos (Garbage Collection Visual)
        // Varre os filhos do container FX para ver se a partícula lógica ainda existe
        for (let i = this.layers.fx.children.length - 1; i >= 0; i--) {
            const child = this.layers.fx.children[i];

            // Se o sprite tem um dono (dataRef), verifica se o dono morreu
            if (child.dataRef) {
                if (child.dataRef.life <= 0) {
                    this.recycleVisual(child); // Manda para Pool ou Destrói
                }
            }
            // Se for um rastro estático antigo (legacy)
            else if (child.alpha <= 0) {
                this.layers.fx.removeChild(child);
                child.destroy();
            }
        }

        // 2. Renderização / Criação
        GS.particles.forEach(p => {
            if (p.life <= 0) return;

            // A. INICIALIZAÇÃO VISUAL (Se ainda não tem sprite)
            if (!p.visual) {
                if (p.isText) {
                    p.visual = this.createFloatingText(p);
                } else {
                    p.visual = this.createParticleSprite(p);
                }
                p.visual.dataRef = p; // Link reverso
                this.layers.fx.addChild(p.visual);
            }

            // B. SINCRONIZAÇÃO DE PROPRIEDADES (Lerp Visual)
            const iso = this.gridToIsoFromPixel(p.x, p.y);
            p.visual.x = iso.x;
            p.visual.y = iso.y - (p.zHeight || 0); // Suporte a altura 3D simulada

            p.visual.alpha = Math.min(1, p.life * 2); // Fade out no final
            p.visual.scale.set(p.scale);
            p.visual.rotation = p.rotation;
        });
    },

    // --- FÁBRICAS DE VISUAIS (Separadas para organização) ---

    createFloatingText(p) {
        // Tenta pegar do Pool para performance
        let txt = this.textPool.pop();

        const style = new PIXI.TextStyle({
            fontFamily: 'Cinzel',
            fontSize: p.fontSize || 18,
            fill: p.color || '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
            fontWeight: 'bold',
            dropShadow: !!p.glow,
            dropShadowColor: p.color,
            dropShadowBlur: 4,
            dropShadowDistance: 0
        });

        if (!txt) {
            txt = new PIXI.Text(p.text, style);
        } else {
            txt.text = p.text;
            txt.style = style;
            txt.visible = true;
            txt.alpha = 1;
        }
        txt.anchor.set(0.5);
        return txt;
    },

    createParticleSprite(p) {
        // Fallback se não tiver spriteId ou textura
        let texture = PIXI.Texture.WHITE;
        if (p.spriteId && this.textures[p.spriteId]) {
            texture = this.textures[p.spriteId];
        } else if (p.spriteId === 'particle_smoke') {
            // Se não tiver textura de fumaça, usa a de luz que geramos no init
            texture = this.lightTexture || PIXI.Texture.WHITE;
        }

        const sprite = new PIXI.Sprite(texture);
        sprite.anchor.set(0.5);
        sprite.tint = p.tint || 0xFFFFFF;
        sprite.blendMode = PIXI.BLEND_MODES.ADD; // Geralmente partículas ficam melhor com ADD
        return sprite;
    },

    recycleVisual(child) {
        child.visible = false;
        this.layers.fx.removeChild(child);

        if (child instanceof PIXI.Text) {
            this.textPool.push(child); // Reusa textos
        } else {
            child.destroy(); // Destrói sprites (ou criar pool de sprites depois)
        }
    },

    // =========================================================================
    // ENTIDADES (COM O BADGE DE VETERANO)
    // =========================================================================
    syncEntities(GS) {
        const all = [...GS.entities, ...GS.enemies];
        if (GS.player) all.push(GS.player);
        const now = Date.now();

        all.forEach(ent => {
            if (!ent || ent.role === 'removed') return;

            const iso = this.gridToIsoFromPixel(ent.x, ent.y);

            // Culling (Otimização)
            if (ent !== GS.player && (Math.abs(iso.x - GS.camera.x) > 2000)) {
                if (ent.visual) ent.visual.visible = false;
                return;
            }

            if (!ent.visual) this.createUnitSprite(ent);
            const spr = ent.visual;
            spr.visible = true;
            spr.x = iso.x;
            spr.y = iso.y;
            spr.zIndex = iso.y;

            // ANIMAÇÃO DE MATERIALIZAÇÃO (POP-UP) ---
            if (typeof ent.spawnProgress === 'number' && ent.spawnProgress < 1) {
                // Aumenta o progresso (velocidade do efeito)
                ent.spawnProgress += 0.08;

                // Efeito Elástico (Overshoot): Vai até 1.2x e volta para 1.0
                let scaleFactor = Math.sin(ent.spawnProgress * Math.PI * 0.8);

                // Garante que pare em 1
                if (ent.spawnProgress >= 1) {
                    ent.spawnProgress = 1;
                    scaleFactor = 1.0;
                    // Opcional: Spawnar uma poeira no chão quando termina de "bater"
                    if (window.ParticleSystem) window.ParticleSystem.spawn(ent.x, ent.y, 'dust_puff');
                }

                // Aplica a escala (mantendo a direção do facingRight)
                const baseScale = window.CONFIG.SCALE_UNITS || 0.85;
                const currentScale = baseScale * scaleFactor;

                spr.scale.set(
                    ent.facingRight ? currentScale : -currentScale,
                    currentScale
                );

                // Efeito de brilho durante o spawn (opcional)
                spr.tint = (ent.spawnProgress < 0.8) ? 0xaa00ff : (ent.originalTint || 0xFFFFFF);

            } else {
                // Lógica normal de escala e tint se não estiver spawnando
                if (ent.facingRight !== undefined) {
                    const baseScale = window.CONFIG.SCALE_UNITS || 0.85;
                    spr.scale.x = ent.facingRight ? baseScale : -baseScale;
                    spr.scale.y = baseScale;
                }

                // Feedback de Hit (Mantém a lógica existente)
                if (ent.lastHitTime && (now - ent.lastHitTime < 150)) {
                    spr.tint = 0xFF0000;
                } else {
                    spr.tint = ent.originalTint || 0xFFFFFF;
                }
            }


            // Feedback de Hit
            if (ent.lastHitTime && (now - ent.lastHitTime < 150)) {
                spr.tint = 0xFF0000;
            } else {
                spr.tint = ent.originalTint || 0xFFFFFF;
            }

            // Direção
            if (ent.facingRight !== undefined) {
                spr.scale.x = ent.facingRight ? Math.abs(spr.scale.x) : -Math.abs(spr.scale.x);
            }

            // Animator
            if (ent.animator) this.animateSprite(ent, spr);

            // --- DESENHO DE UI SOBRE A CABEÇA (HP + BADGE) ---
            // Usa o graphics da UI para desenhar (mais leve que criar sprites novos)
            if (this.hpBarsGraphics) {
                const g = this.hpBarsGraphics;

                // Barra de HP (Apenas se ferido ou selecionado ou mouse over)
                const isSelected = GS.selectedEntities.includes(ent);
                const isHovered = this.lastHoveredSprite === ent.visual;

                if (ent.hp < ent.maxHp || isSelected || isHovered) {
                    const width = 40, height = 4;
                    const bx = spr.x - width / 2;
                    const by = spr.y - spr.height - 10;

                    g.beginFill(0x000000); g.drawRect(bx, by, width, height); g.endFill();
                    const pct = Math.max(0, ent.hp / ent.maxHp);
                    const color = (ent.role === 'enemy') ? 0xFF0000 : 0x00FF00;
                    g.beginFill(color); g.drawRect(bx, by, width * pct, height); g.endFill();
                }

                // BADGE DE VETERANO (A CORREÇÃO DO LOCAL)
                // Verifica se a entidade tem o trait de veterano
                if (ent.traits && ent.traits.some(t => t.includes('veteran'))) {
                    const badgeX = spr.x;
                    const badgeY = spr.y - spr.height - 25; // Acima da barra de HP

                    g.beginFill(0xFFD700); // Dourado
                    g.lineStyle(1, 0x000000, 1);

                    // Desenha losango (estrela simplificada)
                    g.moveTo(badgeX, badgeY - 4);
                    g.lineTo(badgeX + 3, badgeY);
                    g.lineTo(badgeX, badgeY + 4);
                    g.lineTo(badgeX - 3, badgeY);
                    g.closePath();
                    g.endFill();
                }
            }
        });
    },

    // =========================================================================
    // OCLUSÃO INTELIGENTE (X-RAY)
    // =========================================================================
    updateOcclusion(GS) {
        if (!this.layers.sorted) return;

        // 1. RESET: Restaura a opacidade de todas as estruturas
        // Precisamos iterar pelos filhos do container 'sorted'
        for (let child of this.layers.sorted.children) {
            if (child.isStructure) {
                // Se estava transparente, faz o fade in de volta ao normal
                if (child.alpha < 1) child.alpha += 0.05;
                if (child.alpha > 1) child.alpha = 1;
            }
        }

        // 2. DETECÇÃO: Quem precisa ver atrás das paredes?
        // Geralmente apenas o Player e unidades selecionadas
        const unitsToCheck = [GS.player, ...GS.selectedEntities];

        unitsToCheck.forEach(unit => {
            if (!unit || unit.hp <= 0) return;

            // Pega a posição do Grid da unidade
            const gx = Math.floor(unit.x / 64);
            const gy = Math.floor(unit.y / 64);

            // AIsométrico: Olhamos para os tiles que estão "na frente" visualmente (Sul, Sudeste, Sudoeste)
            // Se tiver uma parede NESSES tiles, ela está tapando a unidade.
            const occlusionTiles = [
                { x: gx, y: gy },       // O próprio tile (se for portal/arco)
                { x: gx + 1, y: gy + 1 }, // Exatamente na frente
                { x: gx, y: gy + 1 },     // Frente Esquerda
                { x: gx + 1, y: gy }      // Frente Direita
            ];

            occlusionTiles.forEach(tile => {
                // Verifica limites
                if (tile.y >= GS.map.length || tile.x >= GS.map.length) return;

                const cell = GS.map[tile.y][tile.x];

                // Se tem estrutura
                if (cell && cell.struct) {
                    let structData = cell.struct;

                    // Se for tile ocupado, busca a raiz para pegar o sprite certo
                    if (structData.type === 'occupied_tile' && structData.root) {
                        structData = GS.map[structData.root.y][structData.root.x].struct;
                    }

                    // Se achou a estrutura e ela tem visual
                    if (structData && structData.visual) {
                        const dbInfo = window.DB.buildings[structData.type];

                        // REGRA: Só oculta se for GRANDE (> 2x2 ou alta como Torre/Muralha)
                        // Pequenas como 'shack' (1x1) geralmente não tapam o player o suficiente para atrapalhar
                        const isBig = (dbInfo && dbInfo.size && (dbInfo.size.w * dbInfo.size.h >= 4));
                        const isTall = ['tower', 'wall', 'gate', 'nexus', 'mother_tree'].includes(structData.type);

                        if (isBig || isTall) {
                            structData.visual.alpha = 0.4; // Fica transparente
                        }
                    }
                }
            });
        });
    },

    // =========================================================================
    // INTERFACE RTS (SELEÇÃO)
    // =========================================================================
    updateSelectionBox() {
        const g = this.selectionBoxGraphics;
        const input = window.InputSystem;
        g.clear();

        if (input && input.isBoxSelecting && input.selectionStart) {
            const start = input.selectionStart;
            const end = input.screenPos;

            g.lineStyle(1, 0x00FF00, 0.8);
            g.beginFill(0x00FF00, 0.1);
            g.drawRect(start.x, start.y, end.x - start.x, end.y - start.y);
            g.endFill();
        }
    },

    //==
    // DESTAQUES DE SELEÇÃO E OBJETIVOS
    //==    
    // 1. O Maestro do Desenho (Substitua a função inteira)
    drawSelectionCircles(GS) {
        const g = this.selectorGraphics;
        if (!g) return;
        g.clear(); // Limpa o que foi desenhado no frame anterior

        // --- A. UNIDADES SELECIONADAS (VERDE) ---
        GS.selectedEntities.forEach(ent => {
            if (!ent || ent.hp <= 0) return;
            const iso = this.gridToIsoFromPixel(ent.x, ent.y);

            // Efeito de pulso (respiração do brilho)
            const pulse = 0.5 + Math.sin(this.globalTime * 6) * 0.2;

            // Desenha com um leve preenchimento (Glow)
            this.drawIsoEllipse(g, iso.x, iso.y, 35, 0x00FF00, pulse, 0.2);
        });

        // --- B. OBJETO SOB O MOUSE (HOVER) ---
        const hovered = window.InputSystem.lastHoveredObject;
        if (hovered) {
            // Se for tile/recurso usamos o centro do tile
            const iso = (hovered.isProp || hovered.isTile || hovered.role === 'tile_probe') ?
                this.gridToIso(hovered.gx + 0.5, hovered.gy + 0.5) : // +0.5 garante o centro exato
                this.gridToIsoFromPixel(hovered.x, hovered.y);

            let color = 0xFFFFFF; // Branco
            let radius = 42;

            if (hovered.role === 'enemy') { color = 0xFF3333; radius = 48; } // Vermelho
            else if (hovered.isProp) { color = 0xFFD700; radius = 38; }      // Dourado
            else if (hovered.role && hovered.role !== 'structure') { color = 0x00E5FF; } // Ciano

            this.drawIsoEllipse(g, iso.x, iso.y, radius, color, 0.6, 0.1);
        }
    },

    // 2. A Ferramenta de Desenho (Substitua a drawIsoEllipse)
    drawIsoEllipse(g, x, y, radius, color, alphaLine, alphaFill) {
        // Preenchimento central (Glow)
        if (alphaFill > 0) {
            g.beginFill(color, alphaFill);
            g.drawEllipse(x, y, radius, radius / 2);
            g.endFill();
        }

        // Linha de contorno
        g.lineStyle(2, color, alphaLine);
        g.drawEllipse(x, y, radius, radius / 2);
    },


    // =========================================================================
    // EFEITOS DE HOVER E CONSTRUÇÃO
    // =========================================================================
    // No RenderSystem.js, localize o método updateHoverEffects ou adicione:

    updateHoverEffects(GS) {
        const input = window.InputSystem;
        if (!input || input.buildMode) return;

        // Resetar o brilho do objeto anterior
        if (this.lastHoveredSprite) {
            this.lastHoveredSprite.filters = [];
            this.lastHoveredSprite = null;
        }

        // Encontrar o que está sob o mouse usando o InputHelper
        const hovered = window.InputHelper.findObjectUnderMouse(
            input.mouseGrid.gx, input.mouseGrid.gy,
            input.mouseWorld.wx, input.mouseWorld.wy
        );

        if (hovered) {
            let spriteToHighlight = null;

            // Se for Unidade
            if (hovered.visual) spriteToHighlight = hovered.visual;
            // Se for Estrutura (pega a raiz visual)
            else if (hovered.type && hovered.root) {
                const rootCell = GS.map[hovered.root.y][hovered.root.x];
                if (rootCell.struct && rootCell.struct.visual) spriteToHighlight = rootCell.struct.visual;
            }

            if (spriteToHighlight) {
                // Aplica o filtro de brilho (HoverFilter já deve estar no seu init)
                spriteToHighlight.filters = [this.hoverFilter];
                this.lastHoveredSprite = spriteToHighlight;
            }
        }
    },
    // =========================================================================
    // MODO DE CONSTRUÇÃO       
    // =========================================================================
    updateBuildSelector(GS) {
        const g = this.selectorGraphics; // Reutiliza camada de FX
        const input = window.InputSystem;
        if (!input.buildMode) {
            if (this.buildGhost) this.buildGhost.visible = false;
            return;
        }

        const item = window.DB.buildings[input.buildMode];
        const gx = input.mouseGrid.x;
        const gy = input.mouseGrid.y;
        const iso = this.gridToIso(gx, gy);

        // Validação básica
        const canAfford = GS.checkCost(item.cost);
        const isFree = GS.map[gy] && GS.map[gy][gx] && !GS.map[gy][gx].struct;
        const color = (canAfford && isFree) ? 0x00FF00 : 0xFF0000;

        // Ghost do Prédio
        if (!this.buildGhost) {
            this.buildGhost = new PIXI.Sprite();
            this.layers.fx.addChild(this.buildGhost);
        }
        this.buildGhost.texture = this.textures[item.spriteId] || PIXI.Texture.WHITE;
        this.buildGhost.visible = true;
        this.buildGhost.anchor.set(0.5, 1.0);
        this.buildGhost.x = iso.x;
        this.buildGhost.y = iso.y;
        this.buildGhost.alpha = 0.6;
        this.buildGhost.tint = color;

        // Grid do chão
        g.lineStyle(2, color, 0.8);
        this.drawIsoRect(g, gx, gy, item.size.w, item.size.h, color, 0.2);
    },

    // Helper para desenhar retângulos no grid
    drawIsoRect(g, gx, gy, w, h, color, alpha) {
        const p1 = this.gridToIso(gx, gy);
        const p2 = this.gridToIso(gx + w, gy);
        const p3 = this.gridToIso(gx + w, gy + h);
        const p4 = this.gridToIso(gx, gy + h);

        g.beginFill(color, alpha);
        g.moveTo(p1.x, p1.y - 16); // Top
        g.lineTo(p2.x + 32, p2.y); // Right
        g.lineTo(p3.x, p3.y + 16); // Bottom
        g.lineTo(p4.x - 32, p4.y); // Left
        g.closePath();
        g.endFill();
    },

    // =========================================================================
    // FOG OF WAR (VISITADOS)
    // =========================================================================

    drawVisitedTiles(GS) {
        // Verificação de segurança: Se o mapa de névoa não existe ou está vazio, não desenha nada.
        if (!this.visitedGraphics || !GS.fowMap || GS.fowMap.length === 0) return;

        const g = this.visitedGraphics;
        g.clear();
        g.beginFill(0xFFFFFF, 1.0);

        // Usa o tamanho REAL do array carregado, não o CONFIG fixo.
        // Isso evita o crash se o CONFIG mudou de tamanho entre saves.
        const sizeY = GS.fowMap.length;

        for (let y = 0; y < sizeY; y++) {
            // SEGURANÇA EXTRA: Se a linha Y não existir, pula.
            if (!GS.fowMap[y]) continue;

            const sizeX = GS.fowMap[y].length;

            for (let x = 0; x < sizeX; x++) {
                // Se o tile foi visitado (valor > 0)
                if (GS.fowMap[y][x] > 0) {
                    const iso = this.gridToIso(x, y);
                    // Desenha o tile revelado (Losango)
                    g.moveTo(iso.x, iso.y - 16);
                    g.lineTo(iso.x + 32, iso.y);
                    g.lineTo(iso.x, iso.y + 16);
                    g.lineTo(iso.x - 32, iso.y);
                    g.closePath();
                }
            }
        }
        g.endFill();
    },
    // =========================================================================
    // FOG OF WAR PRINCIPAL
    // =========================================================================
    drawFogOfWar(GS) {
        this.drawVisitedTiles(GS);
    },
    // =========================================================================
    // REMOÇÃO DE SPRITES DE PROPS
    // =========================================================================
    removePropSprite(cell) {
        // Limpa o sprite de recursos (árvores, pedras, corpos)
        if (cell.visualProp) {
            cell.visualProp.destroy({ children: true, texture: false });
            cell.visualProp = null;
            console.log("[Render] Sprite de recurso destruído.");
        }

        // Limpa o sprite de corpos específicos (se houver cache separado)
        if (cell.corpseVisual) {
            cell.corpseVisual.destroy();
            cell.corpseVisual = null;
        }

        // Se o tile virou 'cuttree', o RenderSystem precisa recriar o visual do toco
        // mas se o objetivo é sumir (como o corpo), garantimos o alpha 0
    }
};