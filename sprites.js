// ============================================================================
// Sprites 16-bit / 32-bit (Flores & Tubarõezinhos) — Balinha Board
// ============================================================================
(function () {
  const NS = (window.PinkRadar = window.PinkRadar || {});

  // Matriz de Bayer 4x4 (0..15) para dithering clássico de 16/32-bit
  NS.BAYER_4X4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  // Paletas vibrantes 16-bit/32-bit para as florzinhas
  NS.FLOWER_PALETTES = [
    {
      name: 'Sakura Neon',
      O: '#4a0e2e',
      P1: '#d92b7a',
      P2: '#ff66b3',
      P3: '#ffc2e2',
      C1: '#cc7a00',
      C2: '#ffe066',
      L1: '#1e7a46',
      L2: '#4ce887',
    },
    {
      name: 'Ciano Celeste',
      O: '#13284c',
      P1: '#1a75ff',
      P2: '#38ccff',
      P3: '#b8f2ff',
      C1: '#d96b00',
      C2: '#fff078',
      L1: '#1d7857',
      L2: '#57eb9c',
    },
    {
      name: 'Girassol Solar',
      O: '#472108',
      P1: '#e67300',
      P2: '#ffcc00',
      P3: '#fff599',
      C1: '#592316',
      C2: '#9e472a',
      L1: '#267326',
      L2: '#66cc44',
    },
    {
      name: 'Violeta Ametista',
      O: '#2a0d47',
      P1: '#7a29cc',
      P2: '#b85cff',
      P3: '#e8bfff',
      C1: '#cc9900',
      C2: '#ffff80',
      L1: '#1f6e58',
      L2: '#52e0a8',
    },
    {
      name: 'Coral Tropical',
      O: '#4d1218',
      P1: '#d92638',
      P2: '#ff5c4d',
      P3: '#ffb899',
      C1: '#cc8800',
      C2: '#ffee77',
      L1: '#1f7a4c',
      L2: '#5ce68a',
    },
    {
      name: 'Menta Estelar',
      O: '#0f3b36',
      P1: '#17a689',
      P2: '#3df2c2',
      P3: '#c4ffef',
      C1: '#cc297a',
      C2: '#ff85c2',
      L1: '#26734d',
      L2: '#70db94',
    },
    {
      name: 'Íris Arco-Íris',
      O: '#361038',
      P1: '#ff3385',
      P2: '#4dd2ff',
      P3: '#ffff99',
      C1: '#ff8000',
      C2: '#ffffff',
      L1: '#208040',
      L2: '#66ff99',
    },
  ];

  // Paletas 16-bit para os Tubarõezinhos
  NS.SHARK_PALETTES = [
    {
      name: 'Tubarão Chiclete',
      O: '#420c2c',
      P1: '#cc297a',
      P2: '#ff66b5',
      P3: '#ffc2e2',
      C1: '#d9b3c9',
      C2: '#fff2fa',
      L1: '#1e7a46',
      L2: '#ff3385',
    },
    {
      name: 'Tubarão Azul Recife',
      O: '#0f2342',
      P1: '#1d63b8',
      P2: '#3db8ff',
      P3: '#b3ecff',
      C1: '#b8d4e8',
      C2: '#f5fcff',
      L1: '#1d7857',
      L2: '#ff77bb',
    },
    {
      name: 'Tubarão Lavanda',
      O: '#260d42',
      P1: '#6c29b3',
      P2: '#a866ff',
      P3: '#e2ccff',
      C1: '#cfc2e6',
      C2: '#faf5ff',
      L1: '#1f6e58',
      L2: '#ff66be',
    },
    {
      name: 'Tubarão Menta',
      O: '#0c3630',
      P1: '#169980',
      P2: '#3df2c2',
      P3: '#c2fff0',
      C1: '#bde6dc',
      C2: '#f5fffa',
      L1: '#26734d',
      L2: '#ff70b8',
    },
    {
      name: 'Tubarão Limão Solar',
      O: '#422208',
      P1: '#d97b00',
      P2: '#ffcc29',
      P3: '#fff599',
      C1: '#e6d5b8',
      C2: '#fffdf2',
      L1: '#267326',
      L2: '#ff5599',
    },
    {
      name: 'Tubarão Melancia',
      O: '#471018',
      P1: '#cc243b',
      P2: '#ff5964',
      P3: '#ffb8be',
      C1: '#e6c3c6',
      C2: '#fff5f6',
      L1: '#1f7a4c',
      L2: '#ff99cc',
    },
    {
      name: 'Tubarão Algodão-Doce',
      O: '#2b123d',
      P1: '#ff4da6',
      P2: '#5ce1ff',
      P3: '#ffe6f7',
      C1: '#ffd1eb',
      C2: '#ffffff',
      L1: '#208040',
      L2: '#ff3399',
    },
  ];

  // Paletas 16-bit para as Balinhas em Pacotinhos Fofos
  NS.CANDY_PALETTES = [
    {
      name: 'Balinha de Morango',
      O: '#470b2c',
      P1: '#d92678',
      P2: '#ff66b5',
      P3: '#ffcce8',
      C1: '#e09900',
      C2: '#fff280',
      L1: '#b81d62',
      L2: '#ff99d6',
    },
    {
      name: 'Pacotinho Menta Doce',
      O: '#0d3b33',
      P1: '#15a383',
      P2: '#47f5c8',
      P3: '#c9fff0',
      C1: '#d93883',
      C2: '#ff99cc',
      L1: '#127a63',
      L2: '#ff66b8',
    },
    {
      name: 'Balinha Uva Fizz',
      O: '#2a0d47',
      P1: '#7529cc',
      P2: '#b366ff',
      P3: '#ebd1ff',
      C1: '#e09b00',
      C2: '#ffee75',
      L1: '#591c9e',
      L2: '#ff77cc',
    },
    {
      name: 'Algodão-Doce Celeste',
      O: '#112a4a',
      P1: '#1c78db',
      P2: '#4dd2ff',
      P3: '#ccf3ff',
      C1: '#ff4da6',
      C2: '#ffb8e2',
      L1: '#175ca8',
      L2: '#ff77bb',
    },
    {
      name: 'Caramelo de Pêssego',
      O: '#4a1d0c',
      P1: '#e05a2b',
      P2: '#ff945c',
      P3: '#ffdcc4',
      C1: '#d99b00',
      C2: '#fff59e',
      L1: '#b8431d',
      L2: '#ff5c99',
    },
    {
      name: 'Chiclete Framboesa',
      O: '#420a36',
      P1: '#cc1f99',
      P2: '#ff52d4',
      P3: '#ffc7f2',
      C1: '#19a8cc',
      C2: '#8cf0ff',
      L1: '#991473',
      L2: '#ff85bf',
    },
    {
      name: 'Tutti-Frutti Estelar',
      O: '#361038',
      P1: '#ff3d94',
      P2: '#ffcc33',
      P3: '#fff7b8',
      C1: '#24b8e6',
      C2: '#a8f5ff',
      L1: '#cc2973',
      L2: '#ff70b8',
    },
  ];

  // Paletas 16-bit em tons rosados/vermelhos pastéis e terrosos para as Minhoquinhas
  NS.WORM_PALETTES = [
    {
      name: 'Minhoca Morango Pastel',
      O: '#42141c',
      P1: '#bf4b5e',
      P2: '#f08090',
      P3: '#ffd1d8',
      C1: '#d49b7e',
      C2: '#ffe4cf',
      L1: '#267846',
      L2: '#ff6b8b',
    },
    {
      name: 'Minhoca Terracota Fofa',
      O: '#401914',
      P1: '#bd5546',
      P2: '#eb8878',
      P3: '#ffd6cc',
      C1: '#cf9e76',
      C2: '#ffebd4',
      L1: '#2d8048',
      L2: '#ff7a7a',
    },
    {
      name: 'Minhoquinha Framboesa',
      O: '#3d1224',
      P1: '#b54369',
      P2: '#e8799e',
      P3: '#ffcce0',
      C1: '#c98ca3',
      C2: '#ffebf3',
      L1: '#247a52',
      L2: '#ff6699',
    },
    {
      name: 'Minhoca Maçã Suave',
      O: '#421515',
      P1: '#c44949',
      P2: '#f07d7d',
      P3: '#ffcccc',
      C1: '#d9a679',
      C2: '#ffefd6',
      L1: '#2b8544',
      L2: '#ff6666',
    },
    {
      name: 'Minhoquinha Pêssego',
      O: '#421e14',
      P1: '#c7664c',
      P2: '#f59b82',
      P3: '#ffe0d4',
      C1: '#d98c99',
      C2: '#ffd9e0',
      L1: '#2b824c',
      L2: '#ff7b8b',
    },
    {
      name: 'Minhoca Ameixa Doce',
      O: '#361329',
      P1: '#9c4875',
      P2: '#d47da9',
      P3: '#f7d2e4',
      C1: '#cfa188',
      C2: '#ffeadb',
      L1: '#267a56',
      L2: '#ff80ab',
    },
    {
      name: 'Minhoquinha Melancia',
      O: '#3d141b',
      P1: '#c2465a',
      P2: '#f2798d',
      P3: '#ffd1d9',
      C1: '#2d8a53',
      C2: '#9ef0bc',
      L1: '#247846',
      L2: '#ff5c7a',
    },
  ];

  // Estágio 1 das Flores: Brotinho nascendo (9x9)
  NS.BUD_SPRITE = [
    '....O....',
    '...O3O...',
    '..O232O..',
    '..O121O..',
    '...OGO...',
    '.OOgGgOO.',
    'OGGgGgGGO',
    '.OO.g.OO.',
    '....O....',
  ];

  // Variedades de flores 16-bit completas (13x13)
  NS.FLOWER_TEMPLATES = [
    [
      '....OO.OO....',
      '...O33O33O...',
      '..O232O232O..',
      '.OO1221221OO.',
      'O32O2CCC2O23O',
      'O322CcCCc223O',
      '.OO2CCcCC2OO.',
      'O122ccccc221O',
      'O12O21112O21O',
      '.OO121O121OO.',
      '..OO1OOO1OO..',
      '..OGg.g.gGO..',
      '...OO.O.OO...',
    ],
    [
      '...OO...OO...',
      '..O32O.O23O..',
      '..O322O223O..',
      '.O233232332O.',
      '.O223222322O.',
      '.O1222C2221O.',
      '..O1211121O..',
      '...OO111OO...',
      '....OOGOO....',
      '.OOO.gGg.OOO.',
      'OGGGggGggGGGO',
      '.OOgg.g.ggOO.',
      '.....OOO.....',
    ],
    [
      '.....OOO.....',
      '....O333O....',
      '.OO.O232O.OO.',
      'O32OO121OO23O',
      'O2222CCC2222O',
      '.O12CCcCC21O.',
      'O322CcCCc223O',
      '.O12ccccc21O.',
      'O22221212222O',
      'O12OO212OO21O',
      '.OO.O111O.OO.',
      '...OGgOgGO...',
      '...OO...OO...',
    ],
    [
      '....OOOOO....',
      '..OO33333OO..',
      '.O322O3O223O.',
      'O32O23332O23O',
      'O22O32C23O22O',
      'O2122CcC2212O',
      'O112O2c2O211O',
      '.O112OOO211O.',
      '..OO11111OO..',
      '..OGOOOOOGO..',
      '.OGGg.g.gGGO.',
      '..OO..g..OO..',
      '......O......',
    ],
  ];

  // Estágio 1 dos Tubarões no radar: Barbatana cortando a água c/ espuminha (9x9)
  NS.FIN_SPRITE = [
    '....O....',
    '...O3O...',
    '..O23O...',
    '.O122O...',
    '.O1222O..',
    'OO11221OO',
    'WWWWWWWWW',
    '.cC.W.Cc.',
    '.........',
  ];

  // 4 Espécies de Tubarõezinhos 16-Bit (16x11, olhando para a direita por padrão)
  NS.SHARK_TEMPLATES = [
    // 0: Tubarãozinho Clássico de Recife
    [
      '.......OO.......',
      '......O23O......',
      '.OO..O1232O.....',
      'O23O.O12232OOO..',
      '.O12OO22223322O.',
      '..O12222222EW22O',
      '.O12cc2222BCCC2O',
      'O11O.OccccCCCCO.',
      '.OO...OO121OOO..',
      '.......O12O.....',
      '........OO......',
    ],
    // 1: Tubarãozinho-Baleia Pintadinho
    [
      '.......OO.......',
      '......O22O......',
      '.OO..OO122OOO...',
      'O22OO2W22W232OO.',
      '.O12222W222W232O',
      '..O12W222222EW2O',
      '.O122cccc22BCCCO',
      'O12O.OccccccCCOO',
      '.OO...OO1122OO..',
      '.......OO11O....',
      '........OOO.....',
    ],
    // 2: Tubarãozinho-Martelo
    [
      '......OO........',
      '.....O23O...OOO.',
      '.OO..O122O.O3EWO',
      'O23O.O1223OO223O',
      '.O12OO222223322O',
      '..O122222222EW2O',
      '.O12cc2222BCCC2O',
      'O11O.OccccCCCCO.',
      '.OO...OO122OOO..',
      '.......O12O.....',
      '........OO......',
    ],
    // 3: Tubarãozinho-Raposa (Cauda Longa)
    [
      '.OOO............',
      'O232O...OO......',
      '.O12O..O23O.....',
      '..O12O.O123OO...',
      '...O12OO22332OO.',
      '...O1222222EW32O',
      '..O12cc222BCCC2O',
      '..OO.OccccCCCCO.',
      '......OO121OOO..',
      '.......O11O.....',
      '........OO......',
    ],
  ];

  // Estágio 1 das Balinhas no radar: Brilho de açúcar / mini balinha abrindo (9x9)
  NS.CANDY_POP_SPRITE = [
    '....W....',
    '.O..C..O.',
    'O3OOOOO3O',
    '.O23W32O.',
    'WC23C32CW',
    '.O12221O.',
    'O1OOOOO1O',
    '.O..C..O.',
    '....W....',
  ];

  // 4 Modelos de Balinhas em Pacotinhos Fofos 16-Bit (16x11)
  NS.CANDY_TEMPLATES = [
    // 0: Balinha Torcidinha Kawaii (abas torcidas nas pontas + rostinho fofo no centro)
    [
      '................',
      '.OO...OOOO...OO.',
      'O32O.O3333O.O23O',
      'O23OO3WW332OO32O',
      '.O12c222222c21O.',
      '.O12c2E22E2c21O.',
      'O21OO2BccB2OO12O',
      'O12O.O1221O.O21O',
      '.OO...OOOO...OO.',
      '................',
      '................',
    ],
    // 1: Pacotinho Almofadinha c/ Coração (embalagem picotada fofa c/ coração brilhante)
    [
      '..O.O.OOOO.O.O..',
      '.O3O3O3333O3O3O.',
      '..O233WWWW332O..',
      '..O223CC.CC22O..',
      '..O22CCCCCCC2O..',
      '..O122CCCCC21O..',
      '..O1222CCC221O..',
      '..O11222C2211O..',
      '.O1O1O1111O1O1O.',
      '..O.O.OOOO.O.O..',
      '................',
    ],
    // 2: Balinha Listradinha de Doceria (pacote clássico c/ fitas diagonais e brilho)
    [
      '................',
      'OO....OOOO....OO',
      'O3O..O33C3O..O3O',
      'O23OO3WWCC2OO32O',
      '.O12C22CC22C21O.',
      '.O12C2CC22CC21O.',
      'O21OO1CC2C1OO21O',
      'O1O..O1121O..O1O',
      'OO....OOOO....OO',
      '................',
      '................',
    ],
    // 3: Saquinho Doce c/ Lacinho (pacotinho amarrado no topo c/ laço e carinha feliz)
    [
      '....OO.OO.OO....',
      '...O33O22O33O...',
      '....OOcCCcOO....',
      '...OOCCCCCCOO...',
      '..O33WW222333O..',
      '..O2322222223O..',
      '..O22E2222E22O..',
      '..O12B2cc2B21O..',
      '..O1122222211O..',
      '...OOOOOOOOOO...',
      '................',
    ],
  ];

  // Estágio 1 das Minhocas no radar: cabecinha saindo do montinho de terra (9x9)
  NS.WORM_PEEK_SPRITE = [
    '....OO...',
    '...O32O..',
    '...O2EWO.',
    '..O122BO.',
    '..O1CC1O.',
    '.OO1221OO',
    'OccOOOOcc',
    'cCcOOOOcC',
    '.........',
  ];

  // 4 Modelos de Minhoquinhas 16-Bit (16x10, olhando para a direita por padrão)
  NS.WORM_TEMPLATES = [
    // 0: Minhoquinha Clássica Sorridente c/ anelzinho claro (clitelo)
    [
      '................',
      '...........OOO..',
      '..........O332O.',
      '....OOOO..O2EW2O',
      '...O33CCOO222B2O',
      '.OO22CcC221222O.',
      'O3211OccO11OOO..',
      'O11OO.OO.OO.....',
      '.OO.............',
      '................',
    ],
    // 1: Minhoquinha Jardineira (com brotinho verde na cabeça!)
    [
      '..........gG.Gg.',
      '...........gGg..',
      '...........OOO..',
      '....OOOO..O332O.',
      '...O3223OO22EW2O',
      '.OO21CCc22122B2O',
      'O321OOccO11222O.',
      'O11O..OO..OOOO..',
      '.OO.............',
      '................',
    ],
    // 2: Minhoquinha Anelada Listradinha
    [
      '................',
      '...........OOO..',
      '..........O332O.',
      '...OOOOO..O2EW2O',
      '..O3C2C3OO222B2O',
      '.O21c2c1221222O.',
      'O31O.O.OO11OOO..',
      'O1O......OO.....',
      '.O..............',
      '................',
    ],
    // 3: Minhoquinha de Boina / Cogumelinho Fofo
    [
      '..........OOOO..',
      '.........O2W2WO.',
      '.........OCCCCO.',
      '....OOOO..O332O.',
      '...O3322OO22EW2O',
      '.OO221CC22122B2O',
      'O321OOccO11222O.',
      'O11O..OO..OOOO..',
      '.OO.............',
      '................',
    ],
  ];

  function mapTokenToColor(token, palette) {
    switch (token) {
      case 'O': return palette.O;
      case '1': return palette.P1;
      case '2': return palette.P2;
      case '3': return palette.P3;
      case 'c': return palette.C1;
      case 'C': return palette.C2;
      case 'g': return palette.L1;
      case 'G': return palette.L2;
      case 'B': return palette.L2 || '#ff66b8'; // bochecha rosada fofa
      case 'E': return '#120312'; // olhinho escuro
      case 'W': return '#ffffff'; // brilho do olho / pintinhas / espuma
      default: return null;
    }
  }

  // ==========================================================================
  // CACHE OFFSCREEN DE SPRITES (1 drawImage em vez de ~110 fillRect por frame!)
  // ==========================================================================
  let nextUid = 1;
  const objUidMap = new WeakMap();
  function getObjUid(obj) {
    let id = objUidMap.get(obj);
    if (!id) {
      id = nextUid++;
      objUidMap.set(obj, id);
    }
    return id;
  }

  const spriteCanvasCache = new Map();
  const sharkPoseCache = new Map();
  const wormPoseCache = new Map();

  function getCachedSpriteCanvas(matrix, palette, flipX, scale) {
    const key = `${getObjUid(matrix)}_${getObjUid(palette)}_${flipX ? 1 : 0}_${scale}`;
    let cached = spriteCanvasCache.get(key);
    if (cached) return cached;

    const rows = matrix.length;
    const cols = matrix[0].length;
    cached = document.createElement('canvas');
    cached.width = cols * scale;
    cached.height = rows * scale;
    const cCtx = cached.getContext('2d');
    cCtx.imageSmoothingEnabled = false;

    for (let r = 0; r < rows; r++) {
      const rowStr = matrix[r];
      for (let c = 0; c < cols; c++) {
        const ch = rowStr[c];
        if (ch === '.') continue;
        const color = mapTokenToColor(ch, palette);
        if (!color) continue;
        const drawCol = flipX ? cols - 1 - c : c;
        cCtx.fillStyle = color;
        cCtx.fillRect(drawCol * scale, r * scale, scale, scale);
      }
    }

    spriteCanvasCache.set(key, cached);
    return cached;
  }

  function getCachedSharkCanvas(template, palette, facingRight, wagFrame) {
    const key = `${getObjUid(template)}_${getObjUid(palette)}_${facingRight ? 1 : 0}_${wagFrame}`;
    let cached = sharkPoseCache.get(key);
    if (cached) return cached;

    const rows = template.length;
    const cols = template[0].length;
    // 1px de margem vertical em cima e embaixo para acomodar o balanço da cauda (-1..+1)
    cached = document.createElement('canvas');
    cached.width = cols;
    cached.height = rows + 2;
    const cCtx = cached.getContext('2d');
    cCtx.imageSmoothingEnabled = false;

    for (let r = 0; r < rows; r++) {
      const rowStr = template[r];
      for (let c = 0; c < cols; c++) {
        const ch = rowStr[c];
        if (ch === '.') continue;
        const color = mapTokenToColor(ch, palette);
        if (!color) continue;

        const drawCol = facingRight ? c : cols - 1 - c;
        let wagOffsetY = 0;
        if (c < 5 && wagFrame !== 0) {
          wagOffsetY = c < 3 ? wagFrame : (c === 3 ? wagFrame : 0);
        }
        cCtx.fillStyle = color;
        cCtx.fillRect(drawCol, r + 1 + wagOffsetY, 1, 1);
      }
    }

    sharkPoseCache.set(key, cached);
    return cached;
  }

  NS.drawPixelSprite = function (
    ctx,
    matrix,
    palette,
    cx,
    cy,
    scale = 1,
    visibility = 1,
    flipX = false
  ) {
    if (visibility <= 0) return;
    const rows = matrix.length;
    const cols = matrix[0].length;
    const startX = Math.round(cx - (cols * scale) / 2);
    const startY = Math.round(cy - (rows * scale) / 2);

    if (visibility >= 0.99) {
      const cached = getCachedSpriteCanvas(matrix, palette, flipX, scale);
      ctx.drawImage(cached, startX, startY);
      return;
    }

    const threshold = visibility * 16;

    for (let r = 0; r < rows; r++) {
      const rowStr = matrix[r];
      for (let c = 0; c < cols; c++) {
        const ch = rowStr[c];
        if (ch === '.') continue;

        const drawCol = flipX ? cols - 1 - c : c;
        const bayerVal = NS.BAYER_4X4[r & 3][drawCol & 3];
        if (bayerVal >= threshold) continue;

        const color = mapTokenToColor(ch, palette);
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(startX + drawCol * scale, startY + r * scale, scale, scale);
      }
    }
  };

  /**
   * Desenha uma plantinha completa no Jardim 16-Bit
   */
  NS.drawGardenPlant = function (ctx, plant, timeSec) {
    const {
      x,
      groundY,
      stemHeight,
      palette,
      template,
      age,
      growDuration,
      state,
      fadeAge,
      fadeDuration,
      swayPhase,
    } = plant;

    let visibility = 1;
    if (state === 'fading') {
      visibility = Math.max(0, 1 - fadeAge / fadeDuration);
      if (visibility <= 0) return;
    }
    const threshold = visibility * 16;

    const putDitheredPx = (px, py, color) => {
      const ix = Math.round(px);
      const iy = Math.round(py);
      if (visibility < 1) {
        if (NS.BAYER_4X4[iy & 3][ix & 3] >= threshold) return;
      }
      ctx.fillStyle = color;
      ctx.fillRect(ix, iy, 1, 1);
    };

    const growT = Math.min(1, age / growDuration);
    if (growT < 0.18) {
      putDitheredPx(x, groundY, palette.L1);
      putDitheredPx(x, groundY - 1, palette.L2);
      putDitheredPx(x - 1, groundY - 1, palette.L1);
      return;
    }

    const curStemH = Math.max(3, Math.round(stemHeight * Math.min(1, (growT - 0.1) / 0.55)));
    const sway =
      growT >= 0.55 ? Math.round(Math.sin(timeSec * 2.1 + swayPhase) * 1.1) : 0;

    for (let i = 0; i < curStemH; i++) {
      const py = groundY - i;
      const ratio = i / Math.max(1, curStemH);
      const offsetX = ratio > 0.5 ? sway : 0;
      const px = x + offsetX;

      putDitheredPx(px, py, i % 2 === 0 ? palette.L2 : palette.L1);
      if (i < curStemH - 2 && i % 3 === 0) {
        putDitheredPx(px + 1, py, palette.O);
      }
    }

    if (curStemH >= 6) {
      const leafY1 = groundY - Math.floor(curStemH * 0.38);
      putDitheredPx(x - 1, leafY1, palette.L1);
      putDitheredPx(x - 2, leafY1 - 1, palette.L2);
      putDitheredPx(x - 1, leafY1 - 1, palette.L2);
    }
    if (curStemH >= 10) {
      const leafY2 = groundY - Math.floor(curStemH * 0.65);
      const lx = x + (0.65 > 0.5 ? sway : 0);
      putDitheredPx(lx + 1, leafY2, palette.L1);
      putDitheredPx(lx + 2, leafY2 - 1, palette.L2);
      putDitheredPx(lx + 1, leafY2 - 1, palette.L2);
    }

    const headX = x + sway;
    const headY = groundY - curStemH - 4;

    if (growT < 0.62) {
      NS.drawPixelSprite(ctx, NS.BUD_SPRITE, palette, headX, headY + 1, 1, visibility);
    } else {
      NS.drawPixelSprite(ctx, template, palette, headX, headY, 1, visibility);
    }
  };

  /**
   * Desenha um Tubarãozinho nadando no Aquário 16-Bit com movimento real de cauda!
   */
  NS.drawAquariumShark = function (ctx, shark, timeSec) {
    const {
      x,
      y,
      facingRight,
      palette,
      template,
      age,
      state,
      fadeAge,
      fadeDuration,
      wagPhase,
      wagSpeed,
    } = shark;

    let visibility = 1;
    if (state === 'fading') {
      visibility = Math.max(0, 1 - fadeAge / fadeDuration);
      if (visibility <= 0) return;
    }

    // No 1º instante de entrada no aquário, mostra a barbatana mergulhando
    if (age < 0.16) {
      NS.drawPixelSprite(ctx, NS.FIN_SPRITE, palette, x, y, 1, visibility, !facingRight);
      return;
    }

    const rows = template.length;
    const cols = template[0].length;
    const bobY = Math.round(Math.sin(timeSec * 2.8 + wagPhase) * 1.2);
    const startX = Math.round(x - cols / 2);
    const startY = Math.round(y + bobY - rows / 2);

    if (visibility >= 0.99) {
      const wagSin = Math.sin(timeSec * wagSpeed + wagPhase);
      const wagFrame = wagSin > 0.38 ? 1 : wagSin < -0.38 ? -1 : 0;
      const cached = getCachedSharkCanvas(template, palette, facingRight, wagFrame);
      ctx.drawImage(cached, startX, startY - 1);
      return;
    }

    const threshold = visibility * 16;

    for (let r = 0; r < rows; r++) {
      const rowStr = template[r];
      for (let c = 0; c < cols; c++) {
        const ch = rowStr[c];
        if (ch === '.') continue;

        const drawCol = facingRight ? c : cols - 1 - c;

        // Colunas 0..4 da matriz base representam a cauda — balança suavemente ao nadar!
        let wagOffsetY = 0;
        if (c < 5) {
          wagOffsetY = Math.round(
            Math.sin(timeSec * wagSpeed + wagPhase + c * 0.45) * (c < 3 ? 1.1 : 0.6)
          );
        }

        const px = startX + drawCol;
        const py = startY + r + wagOffsetY;

        if (visibility < 1) {
          if (NS.BAYER_4X4[py & 3][px & 3] >= threshold) continue;
        }

        const color = mapTokenToColor(ch, palette);
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(px, py, 1, 1);
      }
    }
  };

  /**
   * Cache de poses de rastejamento sanfoninha (-1, 0, +1) para cada Minhoquinha
   */
  function getCachedWormCanvas(template, palette, facingRight, crawlFrame) {
    const key = `${getObjUid(template)}_${getObjUid(palette)}_${facingRight ? 1 : 0}_${crawlFrame}`;
    let cached = wormPoseCache.get(key);
    if (cached) return cached;

    const rows = template.length;
    const cols = template[0].length;
    cached = document.createElement('canvas');
    cached.width = cols;
    cached.height = rows + 2;
    const cCtx = cached.getContext('2d');
    cCtx.imageSmoothingEnabled = false;

    for (let r = 0; r < rows; r++) {
      const rowStr = template[r];
      for (let c = 0; c < cols; c++) {
        const ch = rowStr[c];
        if (ch === '.') continue;
        const color = mapTokenToColor(ch, palette);
        if (!color) continue;

        const drawCol = facingRight ? c : cols - 1 - c;
        let archY = 0;
        if (crawlFrame !== 0) {
          if (c >= 4 && c <= 9) {
            archY = -crawlFrame; // arqueia o meio do corpinho
          } else if (c <= 2) {
            archY = crawlFrame > 0 ? 1 : 0; // apoia a pontinha da cauda
          }
        }
        cCtx.fillStyle = color;
        cCtx.fillRect(drawCol, r + 1 + archY, 1, 1);
      }
    }

    wormPoseCache.set(key, cached);
    return cached;
  }

  /**
   * Desenha uma Minhoquinha rastejando na terra com movimento ondulante!
   */
  NS.drawSoilWorm = function (ctx, worm, timeSec) {
    const {
      x,
      y,
      facingRight,
      palette,
      template,
      age,
      state,
      fadeAge,
      fadeDuration,
      crawlPhase,
      crawlSpeed,
    } = worm;

    let visibility = 1;
    if (state === 'fading') {
      visibility = Math.max(0, 1 - fadeAge / fadeDuration);
      if (visibility <= 0) return;
    }

    // No 1º instante ao brotar na terra, mostra a cabecinha saindo do montinho!
    if (age < 0.2) {
      NS.drawPixelSprite(ctx, NS.WORM_PEEK_SPRITE, palette, x, y, 1, visibility, !facingRight);
      return;
    }

    const rows = template.length;
    const cols = template[0].length;
    const startX = Math.round(x - cols / 2);
    const startY = Math.round(y - rows / 2);

    const wave = Math.sin(timeSec * crawlSpeed + crawlPhase);
    const crawlFrame = wave > 0.36 ? 1 : wave < -0.36 ? -1 : 0;

    if (visibility >= 0.99) {
      const cached = getCachedWormCanvas(template, palette, facingRight, crawlFrame);
      ctx.drawImage(cached, startX, startY - 1);
      return;
    }

    const threshold = visibility * 16;
    for (let r = 0; r < rows; r++) {
      const rowStr = template[r];
      for (let c = 0; c < cols; c++) {
        const ch = rowStr[c];
        if (ch === '.') continue;
        const drawCol = facingRight ? c : cols - 1 - c;
        let archY = 0;
        if (crawlFrame !== 0) {
          if (c >= 4 && c <= 9) archY = -crawlFrame;
          else if (c <= 2) archY = crawlFrame > 0 ? 1 : 0;
        }
        const px = startX + drawCol;
        const py = startY + r + archY;
        if (NS.BAYER_4X4[py & 3][px & 3] >= threshold) continue;
        const color = mapTokenToColor(ch, palette);
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(px, py, 1, 1);
      }
    }
  };

  /**
   * Desenha uma Balinha em pacotinho fofo dentro do Pote de Vidro 16-Bit!
   */
  NS.drawJarCandy = function (ctx, candy) {
    const {
      x,
      y,
      flipX,
      palette,
      template,
      state,
      fadeAge,
      fadeDuration,
    } = candy;

    let visibility = 1;
    if (state === 'fading') {
      visibility = Math.max(0, 1 - fadeAge / fadeDuration);
      if (visibility <= 0) return;
    }

    NS.drawPixelSprite(ctx, template, palette, x, y, 1, visibility, flipX);
  };

  NS.drawPixelLine = function (ctx, x0, y0, x1, y1, color, step = 1) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);

    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let count = 0;

    ctx.fillStyle = color;
    while (true) {
      if (count % step === 0) {
        ctx.fillRect(x0, y0, 1, 1);
      }
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
      count++;
    }
  };

  NS.drawPixelCircle = function (ctx, cx, cy, radius, color, dashMod = 1) {
    cx = Math.round(cx);
    cy = Math.round(cy);
    radius = Math.round(radius);
    if (radius <= 0) return;

    let x = radius;
    let y = 0;
    let err = 1 - x;
    let step = 0;

    ctx.fillStyle = color;
    while (x >= y) {
      if (step % dashMod === 0) {
        ctx.fillRect(cx + x, cy + y, 1, 1);
        ctx.fillRect(cx + y, cy + x, 1, 1);
        ctx.fillRect(cx - y, cy + x, 1, 1);
        ctx.fillRect(cx - x, cy + y, 1, 1);
        ctx.fillRect(cx - x, cy - y, 1, 1);
        ctx.fillRect(cx - y, cy - x, 1, 1);
        ctx.fillRect(cx + y, cy - x, 1, 1);
        ctx.fillRect(cx + x, cy - y, 1, 1);
      }
      y++;
      step++;
      if (err < 0) {
        err += 2 * y + 1;
      } else {
        x--;
        err += 2 * (y - x + 1);
      }
    }
  };
})();
