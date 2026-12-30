// ============================================================================
// Balinha Board — Notas por Passo na Escala (Nota Única / Acorde / Auto)
// ============================================================================
(function () {
  const NS = window.PinkRadar;
  const {
    BAYER_4X4,
    FLOWER_PALETTES,
    SHARK_PALETTES,
    BUD_SPRITE,
    FIN_SPRITE,
    FLOWER_TEMPLATES,
    SHARK_TEMPLATES,
    drawPixelSprite,
    drawGardenPlant,
    drawAquariumShark,
    drawPixelLine,
    drawPixelCircle,
    RetroAudio,
    NOTE_NAMES_PT,
    MUSICAL_SCALES,
    TIMBRE_GROUPS,
    getTimbreMeta,
    midiToFreq,
    formatMidiNote,
  } = NS;

  const TWO_PI = Math.PI * 2;
  const CANVAS_SIZE = 256;
  const CENTER = CANVAS_SIZE / 2; // 128
  const RADAR_RADIUS = 116;

  const GARDEN_W = 256;
  const GARDEN_H = 56;

  const MIN_NOTE_RADIUS = 18;
  const MAX_NOTE_RADIUS = 108;

  // Limites fixos e constantes de otimização mobile
  const MAX_HABITAT_ITEMS = 10;      // Limite fixo de 10 flores/tubarões no Jardim/Aquário
  const MAX_RADAR_SPRITES = 12;      // Limite máximo de sprites simultâneas renderizadas no radar
  const MAX_RANDOM_TARGETS = 36;     // Limite máximo de bolinhas aleatórias pendentes no radar
  const MAX_RADAR_PARTICLES = 32;    // Limite máximo de partículas no radar
  const MAX_HABITAT_PARTICLES = 18;  // Limite máximo de partículas/bolhas no habitat
  const FIXED_SPRITE_DURATION = 1.0; // Duração fixa de 1.0s para sprites no radar

  const ANGLE_QUANT_SIZE = 4096;
  const ANGLE_QUANT_MASK = 4095;
  const AUDIO_LOOKAHEAD_SEC = 0.095; // Agenda áudio ~95ms adiantado no clock de hardware!
  const AUDIO_SCHEDULER_MS = 25;     // Timer independente de VSync p/ áudio nunca atrasar

  const DRUM_SAMPLES = ['kick', 'snare', 'clap', 'ch', 'oh', 'rim'];

  const SYNTH_VISUALS = [
    {
      name: 'SYNTH 1',
      tag: 'S1',
      halo: '#991f66',
      outer: '#ff2994',
      fill: '#ff99d6',
      fillDim: '#ff5cb8',
      rootFill: '#ffd1eb',
    },
    {
      name: 'SYNTH 2',
      tag: 'S2',
      halo: '#145880',
      outer: '#1fb2ff',
      fill: '#99ecff',
      fillDim: '#47c8ff',
      rootFill: '#d9f8ff',
    },
    {
      name: 'SYNTH 3',
      tag: 'S3',
      halo: '#166e4a',
      outer: '#29e694',
      fill: '#b3ffe0',
      fillDim: '#57f2b0',
      rootFill: '#e0fff2',
    },
  ];

  // Nos presets dos Synths: 0 = silêncio, 1 = Nota Única (●), 2 = Acorde na Escala (◆)
  const RHYTHM_PRESETS = {
    house_piano_90s: {
      name: 'Piano House 90s (Clássico)',
      pattern: [2, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 1, 2, 0, 1, 0],
    },
    uk_garage_2step: {
      name: 'UK Garage / 2-Step Organ',
      pattern: [1, 0, 0, 1, 0, 1, 0, 2, 0, 0, 1, 0, 1, 0, 0, 1],
    },
    baiao_16: {
      name: 'Baião / Tresillo (3-3-2)',
      pattern: [2, 0, 0, 1, 0, 0, 1, 0, 2, 0, 0, 1, 0, 0, 1, 0],
    },
    pulso_4: {
      name: 'Pulso 4/4 (Techno / Dub)',
      pattern: [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],
    },
    acid_line: {
      name: 'Linha Acid 303 (Sincopada)',
      pattern: [1, 1, 0, 1, 2, 0, 1, 1, 0, 1, 1, 0, 1, 0, 2, 1],
    },
    dub_offbeat: {
      name: 'Dub Skank / Offbeat',
      pattern: [0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 1, 2, 0],
    },
    colcheias_8: {
      name: 'Colcheias Regulares (8/8)',
      pattern: [2, 0, 1, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 0],
    },
    bossa_clave: {
      name: 'Bossa / Clave (5 em 16)',
      pattern: [2, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 2, 0, 0, 0],
    },
    samba_16: {
      name: 'Samba Sincopado',
      pattern: [2, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0],
    },
    euclid_5_8: {
      name: 'Euclidiano 5/8 (Cinquillo)',
      pattern: [2, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    },
    galope_rpg: {
      name: 'Galope 16-Bit (Batalha RPG)',
      pattern: [2, 0, 1, 1, 1, 0, 1, 1, 2, 0, 1, 1, 1, 0, 1, 1],
    },
    semicolcheias_16: {
      name: 'Sequência Contínua (Cheia)',
      pattern: [2, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1],
    },
  };

  const DRUM_PRESET_PATTERNS = {
    house_4x4: {
      kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      clap:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ch:    [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
      oh:    [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      rim:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
    acid_techno: {
      kick:  [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 1, 0],
      snare: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
      clap:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ch:    [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
      oh:    [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      rim:   [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
    },
    uk_2step: {
      kick:  [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      clap:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ch:    [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0],
      oh:    [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      rim:   [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
    },
    electro_808: {
      kick:  [2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      clap:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ch:    [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1],
      oh:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      rim:   [0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    },
    dub_onedrop: {
      kick:  [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
      clap:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ch:    [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      oh:    [0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0],
      rim:   [0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
    },
    brazil_sync: {
      kick:  [1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      clap:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ch:    [1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
      oh:    [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      rim:   [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
    },
    minimal_hats: {
      kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      clap:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ch:    [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      oh:    [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      rim:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
  };

  function adaptPatternToLength(srcPattern, targetLen) {
    const srcLen = srcPattern.length;
    if (srcLen === targetLen) return [...srcPattern];

    const out = new Array(targetLen).fill(0);
    if (targetLen > srcLen) {
      for (let i = 0; i < srcLen; i++) {
        if (srcPattern[i] <= 0) continue;
        const destIdx = Math.round((i / srcLen) * targetLen) % targetLen;
        out[destIdx] = Math.max(out[destIdx], srcPattern[i]);
      }
      return out;
    }

    for (let k = 0; k < targetLen; k++) {
      const start = Math.floor((k / targetLen) * srcLen);
      const end = Math.max(start + 1, Math.floor(((k + 1) / targetLen) * srcLen));
      let val = srcPattern[start];
      if (val === 0) {
        for (let j = start + 1; j < end; j++) {
          if (srcPattern[j] > val) val = srcPattern[j];
        }
      }
      out[k] = val;
    }
    return out;
  }

  /**
   * Redimensiona o array de notas fixas por passo (null = AUTO, int = índice na escala)
   * preservando as notas gravadas ao alternar entre 4, 8, 16 e 32 passos!
   */
  function adaptStepNotesToLength(srcNotes, targetLen) {
    const srcLen = srcNotes.length;
    if (srcLen === targetLen) return [...srcNotes];

    const out = new Array(targetLen).fill(null);
    if (targetLen > srcLen) {
      for (let i = 0; i < srcLen; i++) {
        if (srcNotes[i] === null || srcNotes[i] === undefined) continue;
        const destIdx = Math.round((i / srcLen) * targetLen) % targetLen;
        out[destIdx] = srcNotes[i];
      }
      return out;
    }

    for (let k = 0; k < targetLen; k++) {
      const start = Math.floor((k / targetLen) * srcLen);
      const end = Math.max(start + 1, Math.floor(((k + 1) / targetLen) * srcLen));
      let found = srcNotes[start];
      if (found === null || found === undefined) {
        for (let j = start + 1; j < end; j++) {
          if (srcNotes[j] !== null && srcNotes[j] !== undefined) {
            found = srcNotes[j];
            break;
          }
        }
      }
      out[k] = found ?? null;
    }
    return out;
  }

  /**
   * Ajusta um array quando o usuário muda o TAMANHO DO LOOP (π = ½x, 2π = 1x, 4π = 2x):
   * - Se aumentou (ex.: 1x -> 2x), duplica as linhas atuais abaixo ([...compasso1, ...compasso1])
   *   mantendo exatamente a mesma velocidade de cada passo!
   * - Se reduziu (ex.: 1x -> ½x ou 2x -> 1x), mantém a 1ª metade sem espremer/acelerar!
   */
  function resizeArrayByLoopLength(srcArr, targetLen, fallbackVal = 0) {
    const srcLen = srcArr.length;
    if (srcLen === targetLen) return [...srcArr];
    if (targetLen < srcLen) {
      return srcArr.slice(0, targetLen);
    }
    const out = new Array(targetLen).fill(fallbackVal);
    if (srcLen === 0) return out;
    for (let i = 0; i < targetLen; i++) {
      out[i] = srcArr[i % srcLen];
    }
    return out;
  }

  function computeGridCols(baseSteps, totalSteps) {
    if (baseSteps === 4) return totalSteps === 2 ? 2 : 4;
    if (baseSteps === 8) return totalSteps === 4 ? 4 : 8;
    if (baseSteps === 16) return 8;
    return 16; // baseSteps === 32 -> 2 linhas de 16 em 1x, 4 linhas de 16 em 2x, 1 linha de 16 em ½x
  }

  function hexToAbgr(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return (255 << 24) | (b << 16) | (g << 8) | r;
  }

  const PHOSPHOR_SHADES = [
    hexToAbgr('#1a0615'),
    hexToAbgr('#2e0b25'),
    hexToAbgr('#521240'),
    hexToAbgr('#871c66'),
    hexToAbgr('#c72c91'),
    hexToAbgr('#ff5cb8'),
    hexToAbgr('#ffb3df'),
  ];

  const COLOR_OUTSIDE = hexToAbgr('#11030d');
  const COLOR_BEZEL_DARK = hexToAbgr('#3b0e2e');
  const COLOR_BEZEL_MID = hexToAbgr('#7a1f5c');
  const COLOR_BEZEL_LIGHT = hexToAbgr('#d95ca8');
  const COLOR_GRID = hexToAbgr('#421134');
  const COLOR_GRID_BRIGHT = hexToAbgr('#781f5c');
  const COLOR_GRID_LIT = hexToAbgr('#ff8cd1');

  class RadarEngine {
    constructor() {
      this.canvas = document.getElementById('radar-canvas');
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.canvas.width = CANVAS_SIZE;
      this.canvas.height = CANVAS_SIZE;
      this.ctx.imageSmoothingEnabled = false;

      this.gardenCanvas = document.getElementById('garden-canvas');
      this.gardenCtx = this.gardenCanvas.getContext('2d', { alpha: false });
      this.gardenCanvas.width = GARDEN_W;
      this.gardenCanvas.height = GARDEN_H;
      this.gardenCtx.imageSmoothingEnabled = false;

      this.audio = new RetroAudio();

      this.config = {
        themeMode: 'flowers',
        sweepSpeedRadPerSec: 3.14, // ~120 BPM
        trailArcRad: 1.15,
        ditherEnabled: true,
        stealthTargets: false,
        flowerDuration: FIXED_SPRITE_DURATION,
        paused: false,
        maxHabitatItems: MAX_HABITAT_ITEMS,
        // Escala Musical Global (centro sempre grave -> borda aguda; padrão X3 + 2 oitavas)
        rootSemitone: 0,
        scaleKey: 'minor_pentatonic',
        baseOctave: 3,
        octaves: 2,
        // Drum Machine
        drumStyle: 'follow',
      };

      this.activeSynthIdx = 0;

      // Pincel de edição de passos do Synth:
      // synthBrushType: 1 = Nota Única (●), 2 = Acorde na Escala (◆)
      // synthBrushNoteIdx: null = AUTO (usa Melodia das Batidas), ou 0..N-1 = índice em this.scaleNotes
      this.synthBrushType = 1;
      this.synthBrushNoteIdx = null;

      // Os 3 Synths independentes:
      // baseSteps = passos por volta de 2π (4, 8, 16, 32 -> define a velocidade/divisão fixa!)
      // loopFactor = tamanho do loop (0.5 = π rad, 1 = 2π rad, 2 = 4π rad)
      // rhythmSteps = baseSteps * loopFactor (total de botões/linhas na grade!)
      this.synths = [
        {
          synthIdx: 0,
          enabled: true,
          timbre: 'house_piano_chord',
          volume: 0.90,
          cutoff: 1.00,
          echoSend: 0.30,
          spawnMode: 'rhythm',
          rhythmPresetKey: 'house_piano_90s',
          baseSteps: 16,
          loopFactor: 1,
          rhythmSteps: 16,
          rhythmPattern: [...RHYTHM_PRESETS.house_piano_90s.pattern],
          stepNotes: new Array(16).fill(null),
          melodyMotion: 'random_scale',
          arpCursor: 0,
          arpDirection: 1,
          meanRadiansPerTarget: 0.85,
          unitExpRemaining: this.sampleUnitExponential(),
        },
        {
          synthIdx: 1,
          enabled: true,
          timbre: 'acid_303',
          volume: 0.78,
          cutoff: 0.95,
          echoSend: 0.24,
          spawnMode: 'rhythm',
          rhythmPresetKey: 'uk_garage_2step',
          baseSteps: 16,
          loopFactor: 1,
          rhythmSteps: 16,
          rhythmPattern: [...RHYTHM_PRESETS.uk_garage_2step.pattern],
          stepNotes: new Array(16).fill(null),
          melodyMotion: 'wave',
          arpCursor: 0,
          arpDirection: 1,
          meanRadiansPerTarget: 1.10,
          unitExpRemaining: this.sampleUnitExponential(),
        },
        {
          synthIdx: 2,
          enabled: false,
          timbre: 'dub_pad',
          volume: 0.80,
          cutoff: 1.05,
          echoSend: 0.58,
          spawnMode: 'random',
          rhythmPresetKey: 'dub_offbeat',
          baseSteps: 8,
          loopFactor: 1,
          rhythmSteps: 8,
          rhythmPattern: adaptPatternToLength(RHYTHM_PRESETS.dub_offbeat.pattern, 8),
          stepNotes: new Array(8).fill(null),
          melodyMotion: 'arp_up',
          arpCursor: 0,
          arpDirection: 1,
          meanRadiansPerTarget: 1.60,
          unitExpRemaining: this.sampleUnitExponential(),
        },
      ];

      this.drumBaseSteps = 16;   // Passos por volta de 2π (4, 8, 16, 32)
      this.drumLoopFactor = 1;   // 0.5 = π rad, 1 = 2π rad, 2 = 4π rad
      this.drumSteps = 16;       // drumBaseSteps * drumLoopFactor
      this.lastDrumGlobalStep = -1;
      this.lastScheduledDrumGlobalStep = -1;
      this.selectedDrumSample = 'kick';
      this.drumTracks = {
        kick: new Array(16).fill(0),
        snare: new Array(16).fill(0),
        clap: new Array(16).fill(0),
        ch: new Array(16).fill(0),
        oh: new Array(16).fill(0),
        rim: new Array(16).fill(0),
      };
      this.lastDrumPlayhead = -1;

      this.northAngle = Math.PI * 1.5;
      this.sweepAngle = this.northAngle;
      this.totalRadiansSwept = 0;
      this.elapsedTime = 0;

      this.scaleNotes = [];
      this.targets = [];
      this.flowers = [];
      this.particles = [];

      this.gardenPlants = [];
      this.gardenParticles = [];
      this.gardenStars = [];

      this.aquariumSharks = [];
      this.aquariumBubbles = [];
      this.kelpStalks = [
        { x: 18, h: 16, phase: 0.2, c1: '#17734d', c2: '#3df2a3' },
        { x: 22, h: 11, phase: 1.1, c1: '#17734d', c2: '#3df2a3' },
        { x: 96, h: 14, phase: 2.3, c1: '#1c8064', c2: '#57ffd1' },
        { x: 164, h: 17, phase: 0.8, c1: '#17734d', c2: '#3df2a3' },
        { x: 236, h: 15, phase: 1.9, c1: '#1c8064', c2: '#57ffd1' },
        { x: 240, h: 10, phase: 2.9, c1: '#17734d', c2: '#3df2a3' },
      ];

      this.hoverOrbit = null;
      this.lastHighlightedStep = -1;

      this.kickPulse = 0;
      this.drumLedTimers = { kick: 0, snare: 0, clap: 0, ch: 0, oh: 0, rim: 0 };
      this.drumLedLitState = { kick: false, snare: false, clap: false, ch: false, oh: false, rim: false };

      this.hudTimer = 0.2;
      this.hudCache = {};
      this.isViewportVisible = true;
      this.lastRenderTimestamp = 0;
      this.isMobile = Boolean(
        (window.matchMedia &&
          window.matchMedia('(max-width: 920px), (pointer: coarse)').matches) ||
          /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
      );
      // No mobile, renderiza a ~36fps estáveis p/ deixar CPU livre ao áudio; no desktop ~60fps
      this.minRenderIntervalMs = this.isMobile ? 1000 / 36 - 0.8 : 1000 / 60 - 0.8;
      this.noteTagCache = new Map();

      this.stats = {
        spawned: 0,
        bloomed: 0,
        lastDetectionText: 'AGUARDANDO...',
        lastFlowerName: '---',
      };

      this.applyDrumPreset('follow', false);
      this.initGardenBackdrop();
      this.initAquariumBackdrop();
      this.initBaseLookupTables();
      this.rebuildScaleOrbits(false);
      this.bindUI();

      for (let i = 0; i < this.synths.length; i++) {
        this.seedSynthInitialState(i);
      }

      this.lastSimMs = performance.now();
      this.schedulerIntervalId = setInterval(() => {
        if (!document.hidden && !this.config.paused) {
          this.stepSimulation();
        }
      }, AUDIO_SCHEDULER_MS);

      requestAnimationFrame((ts) => this.loop(ts));
    }

    warmActiveSynths() {
      if (!this.audio.ctx) return;
      for (let i = 0; i < this.synths.length; i++) {
        if (this.synths[i].enabled) {
          this.audio.warmSynthPatch(this.synths[i]);
        }
      }
    }

    getActiveSynth() {
      return this.synths[this.activeSynthIdx];
    }

    // ========================================================================
    // 1. JARDIM 16-BIT & 2. AQUÁRIO 16-BIT
    // ========================================================================
    initGardenBackdrop() {
      this.gardenBgCanvas = document.createElement('canvas');
      this.gardenBgCanvas.width = GARDEN_W;
      this.gardenBgCanvas.height = GARDEN_H;
      const gCtx = this.gardenBgCanvas.getContext('2d');
      gCtx.imageSmoothingEnabled = false;

      const skyBands = ['#130310', '#1f0619', '#2e0b25', '#421034', '#591645'];

      for (let y = 0; y < 46; y++) {
        const pos = (y / 45) * (skyBands.length - 1);
        const idx = Math.floor(pos);
        const frac = pos - idx;

        for (let x = 0; x < GARDEN_W; x++) {
          const bayer = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
          const cIdx = Math.min(skyBands.length - 1, idx + (frac > bayer ? 1 : 0));
          gCtx.fillStyle = skyBands[cIdx];
          gCtx.fillRect(x, y, 1, 1);
        }
      }

      const mx = 232;
      const my = 11;
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const dOuter = Math.hypot(dx, dy);
          const dInner = Math.hypot(dx - 2.1, dy - 0.8);
          if (dOuter <= 4.2 && dInner > 3.1) {
            gCtx.fillStyle = dx < 0 ? '#ffeaf6' : '#ffb8e0';
            gCtx.fillRect(mx + dx, my + dy, 1, 1);
          }
        }
      }

      for (let x = 0; x < GARDEN_W; x++) {
        const hillH =
          Math.round(Math.sin(x * 0.045) * 2.5 + Math.cos(x * 0.11) * 1.5) + 42;
        for (let y = hillH; y < 46; y++) {
          gCtx.fillStyle = y === hillH ? '#731d58' : '#29081f';
          gCtx.fillRect(x, y, 1, 1);
        }
      }

      for (let x = 0; x < GARDEN_W; x++) {
        const bladeTop = 45 - ((x * 7 + 3) % 3 === 0 ? 1 : 0);
        gCtx.fillStyle = (x & 1) === 0 ? '#39bf73' : '#268c53';
        gCtx.fillRect(x, bladeTop, 1, 2);

        gCtx.fillStyle = (x * 13) % 11 === 0 ? '#ff66b3' : '#195937';
        gCtx.fillRect(x, 47, 1, 2);

        for (let y = 49; y < GARDEN_H; y++) {
          const b = BAYER_4X4[y & 3][x & 3];
          gCtx.fillStyle = y < 52 ? (b > 7 ? '#330d26' : '#24081b') : '#180412';
          gCtx.fillRect(x, y, 1, 1);
        }
      }

      this.gardenStars = [];
      for (let i = 0; i < 16; i++) {
        this.gardenStars.push({
          x: 8 + ((i * 17 + 11) % 212),
          y: 4 + ((i * 23 + 5) % 26),
          phase: i * 1.3,
          color: i % 3 === 0 ? '#ffe066' : i % 2 === 0 ? '#ffb8e0' : '#99ffdd',
        });
      }
    }

    plantFlowerInGarden(palette, template, accented = false) {
      const living = this.gardenPlants.filter((p) => p.state === 'living');

      while (living.length >= this.config.maxHabitatItems && living.length > 0) {
        const oldest = living.shift();
        oldest.state = 'fading';
        oldest.fadeAge = 0;
        this.spawnGardenBurst(
          oldest.x,
          oldest.groundY - oldest.stemHeight - 4,
          oldest.palette,
          4
        );
      }

      let bestX = 14 + Math.random() * (GARDEN_W - 28);
      if (living.length > 0) {
        let bestMinDist = -1;
        for (let c = 0; c < 14; c++) {
          const candidateX = 13 + Math.random() * (GARDEN_W - 26);
          let minDist = Infinity;
          for (let i = 0; i < living.length; i++) {
            const d = Math.abs(candidateX - living[i].x);
            if (d < minDist) minDist = d;
          }
          if (minDist > bestMinDist) {
            bestMinDist = minDist;
            bestX = candidateX;
          }
        }
      }

      const groundY = 46 + Math.floor(Math.random() * 4);
      const stemHeight = accented
        ? 14 + Math.floor(Math.random() * 8)
        : 7 + Math.floor(Math.random() * 11);

      const newPlant = {
        x: Math.round(bestX),
        groundY,
        stemHeight,
        palette,
        template,
        age: 0,
        growDuration: 0.42,
        state: 'living',
        fadeAge: 0,
        fadeDuration: 0.65,
        swayPhase: Math.random() * TWO_PI,
      };

      this.gardenPlants.push(newPlant);
      // Ordena apenas no momento da inserção (evita clonar e ordenar array 60x/s no render!)
      this.gardenPlants.sort(
        (a, b) => a.groundY - b.groundY || b.stemHeight - a.stemHeight
      );
      this.spawnGardenBurst(newPlant.x, newPlant.groundY - 2, palette, 3);
    }

    spawnGardenBurst(x, y, palette, count) {
      const colors = [palette.P2, palette.P3, palette.C2, palette.L2, '#ffffff'];
      for (let i = 0; i < count; i++) {
        if (this.gardenParticles.length >= MAX_HABITAT_PARTICLES) {
          this.gardenParticles.shift();
        }
        const ang = -Math.PI * Math.random();
        const spd = 5 + Math.random() * 12;
        this.gardenParticles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 3,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.4,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }

    initAquariumBackdrop() {
      this.aquariumBgCanvas = document.createElement('canvas');
      this.aquariumBgCanvas.width = GARDEN_W;
      this.aquariumBgCanvas.height = GARDEN_H;
      const aCtx = this.aquariumBgCanvas.getContext('2d');
      aCtx.imageSmoothingEnabled = false;

      aCtx.fillStyle = '#140514';
      aCtx.fillRect(0, 0, GARDEN_W, 3);

      const waterBands = ['#1a5c8a', '#164773', '#14355e', '#1a2752', '#261842'];
      for (let y = 3; y < 47; y++) {
        const pos = ((y - 3) / 43) * (waterBands.length - 1);
        const idx = Math.floor(pos);
        const frac = pos - idx;

        for (let x = 0; x < GARDEN_W; x++) {
          const bayer = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
          let cIdx = Math.min(waterBands.length - 1, idx + (frac > bayer ? 1 : 0));

          const sunbeam = Math.sin((x + y * 0.65) * 0.09);
          if (sunbeam > 0.82 && y < 34 && ((x + y) & 1) === 0) {
            cIdx = Math.max(0, cIdx - 1);
          }

          aCtx.fillStyle = waterBands[cIdx];
          aCtx.fillRect(x, y, 1, 1);
        }
      }

      for (let x = 0; x < GARDEN_W; x++) {
        aCtx.fillStyle = x % 5 === 0 ? '#ffffff' : x % 2 === 0 ? '#8cf0ff' : '#ffb8e6';
        aCtx.fillRect(x, 3, 1, 1);
      }

      for (let x = 0; x < GARDEN_W; x++) {
        const sandTop = 47 + Math.round(Math.sin(x * 0.07) * 1.1);
        for (let y = sandTop; y < GARDEN_H; y++) {
          const b = BAYER_4X4[y & 3][x & 3];
          if (y === sandTop) {
            aCtx.fillStyle = '#ffe0a3';
          } else if (y < 52) {
            aCtx.fillStyle = b > 7 ? '#d99b66' : '#c27e4c';
          } else {
            aCtx.fillStyle = '#85482b';
          }
          aCtx.fillRect(x, y, 1, 1);
        }
      }

      const drawCoral = (cx, baseY, cDark, cLight) => {
        const pts = [
          [0, 0], [0, -1], [0, -2], [0, -3], [0, -4],
          [-1, -2], [-2, -3], [-2, -4], [-2, -5],
          [1, -2], [2, -3], [2, -4], [0, -5],
        ];
        pts.forEach(([dx, dy]) => {
          aCtx.fillStyle = dy <= -4 ? cLight : cDark;
          aCtx.fillRect(cx + dx, baseY + dy, 1, 1);
        });
      };

      drawCoral(44, 47, '#cc297a', '#ff80bf');
      drawCoral(128, 48, '#ff4d6a', '#ffb3c1');
      drawCoral(198, 47, '#8533ff', '#d1b3ff');

      const starX = 76;
      const starY = 50;
      aCtx.fillStyle = '#ff4da6';
      aCtx.fillRect(starX - 1, starY, 3, 1);
      aCtx.fillRect(starX, starY - 1, 1, 3);
      aCtx.fillStyle = '#ffe066';
      aCtx.fillRect(starX, starY, 1, 1);
    }

    spawnSharkInAquarium(palette, template, accented = false) {
      const living = this.aquariumSharks.filter((s) => s.state === 'living');

      while (living.length >= this.config.maxHabitatItems && living.length > 0) {
        const oldest = living.shift();
        oldest.state = 'fading';
        oldest.fadeAge = 0;
        this.spawnAquariumBubbles(oldest.x, oldest.y, 4);
      }

      const x = 18 + Math.random() * (GARDEN_W - 36);
      const y = 13 + Math.random() * 26;
      const facingRight = Math.random() < 0.5;
      const speed = (accented ? 15 : 10) + Math.random() * 11;

      const shark = {
        x,
        y,
        facingRight,
        speed,
        palette,
        template,
        age: 0,
        state: 'living',
        fadeAge: 0,
        fadeDuration: 0.65,
        wagPhase: Math.random() * TWO_PI,
        wagSpeed: 6.8 + Math.random() * 3.0,
        bubbleTimer: 0.6 + Math.random() * 1.8,
      };

      this.aquariumSharks.push(shark);
      this.spawnAquariumBubbles(x, y, 3);
    }

    spawnAquariumBubbles(x, y, count = 2) {
      for (let i = 0; i < count; i++) {
        if (this.aquariumBubbles.length >= MAX_HABITAT_PARTICLES) {
          this.aquariumBubbles.shift();
        }
        this.aquariumBubbles.push({
          x: x + (Math.random() - 0.5) * 5,
          y: y + (Math.random() - 0.5) * 3,
          vy: -(7 + Math.random() * 8),
          phase: Math.random() * TWO_PI,
          big: Math.random() < 0.28,
        });
      }
    }

    enforceHabitatLimits() {
      const maxLim = this.config.maxHabitatItems;

      const livingPlants = this.gardenPlants.filter((p) => p.state === 'living');
      while (livingPlants.length > maxLim) {
        const oldest = livingPlants.shift();
        oldest.state = 'fading';
        oldest.fadeAge = 0;
      }

      const livingSharks = this.aquariumSharks.filter((s) => s.state === 'living');
      while (livingSharks.length > maxLim) {
        const oldest = livingSharks.shift();
        oldest.state = 'fading';
        oldest.fadeAge = 0;
        this.spawnAquariumBubbles(oldest.x, oldest.y, 3);
      }
    }

    updateHabitat(dt) {
      // Compactação in-place (zero alocação de arrays p/ Garbage Collector!)
      let wPlants = 0;
      for (let i = 0; i < this.gardenPlants.length; i++) {
        const p = this.gardenPlants[i];
        p.age += dt;
        if (p.state === 'fading') {
          p.fadeAge += dt;
          if (p.fadeAge >= p.fadeDuration) continue;
        }
        this.gardenPlants[wPlants++] = p;
      }
      this.gardenPlants.length = wPlants;

      let wGParts = 0;
      for (let i = 0; i < this.gardenParticles.length; i++) {
        const pt = this.gardenParticles[i];
        pt.life += dt;
        if (pt.life < pt.maxLife) {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy -= 4 * dt;
          this.gardenParticles[wGParts++] = pt;
        }
      }
      this.gardenParticles.length = wGParts;

      let wSharks = 0;
      for (let i = 0; i < this.aquariumSharks.length; i++) {
        const sh = this.aquariumSharks[i];
        sh.age += dt;

        if (sh.state === 'fading') {
          sh.fadeAge += dt;
          if (sh.fadeAge >= sh.fadeDuration) continue;
        }

        sh.x += (sh.facingRight ? 1 : -1) * sh.speed * dt;
        if (sh.x >= GARDEN_W - 11) {
          sh.x = GARDEN_W - 11;
          sh.facingRight = false;
        } else if (sh.x <= 11) {
          sh.x = 11;
          sh.facingRight = true;
        }

        sh.bubbleTimer -= dt;
        if (sh.bubbleTimer <= 0 && this.aquariumBubbles.length < MAX_HABITAT_PARTICLES) {
          sh.bubbleTimer = 1.6 + Math.random() * 2.4;
          const mouthX = sh.x + (sh.facingRight ? 6 : -6);
          this.spawnAquariumBubbles(mouthX, sh.y - 1, 1);
        }

        this.aquariumSharks[wSharks++] = sh;
      }
      this.aquariumSharks.length = wSharks;

      let wBubbles = 0;
      for (let i = 0; i < this.aquariumBubbles.length; i++) {
        const b = this.aquariumBubbles[i];
        b.y += b.vy * dt;
        b.x += Math.sin(this.elapsedTime * 5 + b.phase) * 4 * dt;
        if (b.y > 4.5) {
          this.aquariumBubbles[wBubbles++] = b;
        }
      }
      this.aquariumBubbles.length = wBubbles;
    }

    renderHabitat() {
      const gCtx = this.gardenCtx;

      if (this.config.themeMode === 'sharks') {
        gCtx.drawImage(this.aquariumBgCanvas, 0, 0);

        const shimmerShift = Math.floor(this.elapsedTime * 6);
        for (let x = 0; x < GARDEN_W; x += 8) {
          const sx = (x + shimmerShift) % GARDEN_W;
          gCtx.fillStyle = '#ffffff';
          gCtx.fillRect(sx, 3, 2, 1);
        }

        for (let k = 0; k < this.kelpStalks.length; k++) {
          const klp = this.kelpStalks[k];
          for (let h = 0; h < klp.h; h++) {
            const sway = Math.round(
              Math.sin(this.elapsedTime * 2.4 + klp.phase + h * 0.35) * (h > 4 ? 1.2 : 0.4)
            );
            gCtx.fillStyle = h % 2 === 0 ? klp.c2 : klp.c1;
            gCtx.fillRect(klp.x + sway, 47 - h, 1, 1);
          }
        }

        for (let i = 0; i < this.aquariumSharks.length; i++) {
          drawAquariumShark(gCtx, this.aquariumSharks[i], this.elapsedTime);
        }

        for (let i = 0; i < this.aquariumBubbles.length; i++) {
          const b = this.aquariumBubbles[i];
          const bx = Math.round(b.x);
          const by = Math.round(b.y);
          if (b.big) {
            gCtx.fillStyle = '#70e8ff';
            gCtx.fillRect(bx, by, 2, 2);
            gCtx.fillStyle = '#ffffff';
            gCtx.fillRect(bx, by, 1, 1);
          } else {
            gCtx.fillStyle = '#c4f7ff';
            gCtx.fillRect(bx, by, 1, 1);
          }
        }
        return;
      }

      gCtx.drawImage(this.gardenBgCanvas, 0, 0);

      for (let i = 0; i < this.gardenStars.length; i++) {
        const st = this.gardenStars[i];
        if (Math.sin(this.elapsedTime * 2.6 + st.phase) > -0.3) {
          gCtx.fillStyle = st.color;
          gCtx.fillRect(st.x, st.y, 1, 1);
        }
      }

      for (let i = 0; i < this.gardenPlants.length; i++) {
        drawGardenPlant(gCtx, this.gardenPlants[i], this.elapsedTime);
      }

      for (let i = 0; i < this.gardenParticles.length; i++) {
        const pt = this.gardenParticles[i];
        if (pt.life / pt.maxLife > 0.7 && (Math.floor(pt.life * 28) & 1) === 1) continue;
        gCtx.fillStyle = pt.color;
        gCtx.fillRect(Math.round(pt.x), Math.round(pt.y), 1, 1);
      }
    }

    // ========================================================================
    // DRUM MACHINE SEQUENCER
    // ========================================================================
    sampleUnitExponential() {
      let u = Math.random();
      if (u >= 0.999999) u = 0.999999;
      return -Math.log(1 - u);
    }

    stepToAngle(stepIndex, totalSteps, loopFactor = 1) {
      const loopSpan = loopFactor * TWO_PI;
      return (this.northAngle + (stepIndex / totalSteps) * loopSpan) % TWO_PI;
    }

    getSynthStepRadarAngles(synth, stepIndex) {
      const baseAng = this.stepToAngle(stepIndex, synth.rhythmSteps, synth.loopFactor);
      if (synth.loopFactor === 0.5) {
        return [baseAng, (baseAng + Math.PI) % TWO_PI];
      }
      return [baseAng];
    }

    snapAngleToSynthStep(angle, synth) {
      const totalSteps = synth.rhythmSteps;
      const lf = synth.loopFactor || 1;
      const rel = (angle - this.northAngle + TWO_PI) % TWO_PI;

      if (lf === 0.5) {
        const halfOffset = rel >= Math.PI ? Math.PI : 0;
        const relHalf = rel - halfOffset;
        const sIdx = Math.round((relHalf / Math.PI) * totalSteps) % totalSteps;
        const snappedAngle =
          (this.northAngle + halfOffset + (sIdx / totalSteps) * Math.PI) % TWO_PI;
        return { sIdx, snappedAngle };
      }

      if (lf === 2) {
        const curRel = this.totalRadiansSwept % TWO_PI;
        const ahead = (rel - curRel + TWO_PI) % TWO_PI;
        const uPoint = this.totalRadiansSwept + ahead;
        const phase4Pi = uPoint % (4 * Math.PI);
        const sIdx = Math.round((phase4Pi / (4 * Math.PI)) * totalSteps) % totalSteps;
        const snappedAngle = this.stepToAngle(sIdx, totalSteps, 2);
        return { sIdx, snappedAngle };
      }

      const sIdx = Math.round((rel / TWO_PI) * totalSteps) % totalSteps;
      const snappedAngle = this.stepToAngle(sIdx, totalSteps, 1);
      return { sIdx, snappedAngle };
    }

    sweptToCurrentStepFloor(totalSteps, loopFactor = 1) {
      const loopSpan = (loopFactor || 1) * TWO_PI;
      const phase = this.totalRadiansSwept % loopSpan;
      return Math.floor((phase / loopSpan) * totalSteps) % totalSteps;
    }

    resolveBaseDrumPresetKey(styleKey) {
      if (styleKey !== 'follow') return styleKey;

      const synth1 = this.synths[0];
      if (synth1.spawnMode === 'random') return 'house_4x4';

      switch (synth1.rhythmPresetKey) {
        case 'uk_garage_2step':
          return 'uk_2step';
        case 'acid_line':
          return 'acid_techno';
        case 'dub_offbeat':
          return 'dub_onedrop';
        case 'baiao_16':
        case 'bossa_clave':
        case 'samba_16':
        case 'euclid_5_8':
          return 'brazil_sync';
        case 'galope_rpg':
          return 'electro_808';
        default:
          return 'house_4x4';
      }
    }

    applyDrumPreset(styleKey, refreshUI = true) {
      this.config.drumStyle = styleKey;

      if (styleKey !== 'custom') {
        const resolved = this.resolveBaseDrumPresetKey(styleKey);
        const template = DRUM_PRESET_PATTERNS[resolved] || DRUM_PRESET_PATTERNS.house_4x4;

        DRUM_SAMPLES.forEach((sample) => {
          // Adapta o preset de 1 volta (2π) p/ a divisão drumBaseSteps e duplica/corta conforme drumLoopFactor!
          const oneTurn = adaptPatternToLength(template[sample], this.drumBaseSteps);
          this.drumTracks[sample] = resizeArrayByLoopLength(oneTurn, this.drumSteps, 0);
        });
      }

      if (refreshUI) {
        this.syncDrumSequencerUI();
      }
    }

    setDrumCompassoSteps(newBaseSteps) {
      if (newBaseSteps === this.drumBaseSteps) return;
      this.drumBaseSteps = newBaseSteps;
      const newTotal = Math.max(2, Math.round(this.drumBaseSteps * this.drumLoopFactor));
      this.drumSteps = newTotal;

      const drumStepRad = (this.drumLoopFactor * TWO_PI) / this.drumSteps;
      this.lastDrumGlobalStep = Math.floor(this.totalRadiansSwept / drumStepRad);
      this.lastScheduledDrumGlobalStep = this.lastDrumGlobalStep;

      if (this.config.drumStyle === 'custom') {
        DRUM_SAMPLES.forEach((sample) => {
          this.drumTracks[sample] = adaptPatternToLength(this.drumTracks[sample], newTotal);
        });
      } else {
        this.applyDrumPreset(this.config.drumStyle, false);
      }

      this.buildDrumStepGridUI();
      this.syncDrumSequencerUI();
    }

    setDrumLoopFactor(newFactor) {
      if (![0.5, 1, 2].includes(newFactor) || newFactor === this.drumLoopFactor) return;
      this.drumLoopFactor = newFactor;
      const newTotal = Math.max(2, Math.round(this.drumBaseSteps * this.drumLoopFactor));

      DRUM_SAMPLES.forEach((sample) => {
        this.drumTracks[sample] = resizeArrayByLoopLength(
          this.drumTracks[sample],
          newTotal,
          0
        );
      });

      this.drumSteps = newTotal;
      const drumStepRad = (this.drumLoopFactor * TWO_PI) / this.drumSteps;
      this.lastDrumGlobalStep = Math.floor(this.totalRadiansSwept / drumStepRad);
      this.lastScheduledDrumGlobalStep = this.lastDrumGlobalStep;

      this.buildDrumStepGridUI();
      this.syncDrumSequencerUI();
    }

    _fireDrumVisuals(piece) {
      if (!this.audio.enabled || !this.audio.drumEnabled || !this.audio.isReady()) return;
      if (piece === 'kick') {
        this.kickPulse = 1.0;
      }
      if (this.drumLedTimers[piece] !== undefined) {
        this.drumLedTimers[piece] = piece === 'oh' ? 0.18 : 0.12;
      }
    }

    _fireDrum(piece, velocity = 1.0, echo = false, whenTime = null) {
      this.audio.playDrumHit(piece, velocity, echo, whenTime);
      if (whenTime === null) {
        this._fireDrumVisuals(piece);
      }
    }

    scheduleDrumStepAudio(stepIdx, whenTime) {
      if (!this.audio.drumEnabled) return;
      for (let i = 0; i < DRUM_SAMPLES.length; i++) {
        const sample = DRUM_SAMPLES[i];
        const level = this.drumTracks[sample][stepIdx] || 0;
        if (level <= 0) continue;
        const isAccented = level >= 2;
        const vel = isAccented ? 1.15 : 0.92;
        this.audio.playDrumHit(sample, vel, isAccented, whenTime);
      }
    }

    triggerDrumStepVisualOnly(stepIdx) {
      if (!this.audio.drumEnabled) return;
      for (let i = 0; i < DRUM_SAMPLES.length; i++) {
        const sample = DRUM_SAMPLES[i];
        if ((this.drumTracks[sample][stepIdx] || 0) > 0) {
          this._fireDrumVisuals(sample);
        }
      }
    }

    triggerDrumStep(stepIdx) {
      if (!this.audio.drumEnabled) return;

      for (let i = 0; i < DRUM_SAMPLES.length; i++) {
        const sample = DRUM_SAMPLES[i];
        const level = this.drumTracks[sample][stepIdx] || 0;
        if (level <= 0) continue;

        const isAccented = level >= 2;
        const vel = isAccented ? 1.15 : 0.92;
        this._fireDrum(sample, vel, isAccented);
      }
    }

    // ========================================================================
    // ESCALA GLOBAL, TRÍADES NA ESCALA E SELETOR DE NOTA POR PASSO
    // ========================================================================
    initBaseLookupTables() {
      const totalPixels = CANVAS_SIZE * CANVAS_SIZE;
      this.pixelDist = new Float32Array(totalPixels);
      this.pixelAngle = new Float32Array(totalPixels);
      this.pixelAngleQuant = new Uint16Array(totalPixels);
      this.pixelBayer = new Uint8Array(totalPixels);
      this.basePixelType = new Uint8Array(totalPixels);
      this.pixelType = new Uint8Array(totalPixels);

      this.imageData = this.ctx.createImageData(CANVAS_SIZE, CANVAS_SIZE);
      this.frameBuffer = new Uint32Array(this.imageData.data.buffer);

      // Tabela pré-computada em ponto fixo (x16) para o decaimento do rastro do radar!
      this.trailScaled16LUT = new Uint8Array(ANGLE_QUANT_SIZE);
      const numLevels = PHOSPHOR_SHADES.length - 1;
      const trailArc = this.config.trailArcRad;
      for (let q = 0; q < ANGLE_QUANT_SIZE; q++) {
        const diffRad = (q / ANGLE_QUANT_SIZE) * TWO_PI;
        if (diffRad < trailArc) {
          const norm = 1 - diffRad / trailArc;
          const intensity = norm * norm;
          this.trailScaled16LUT[q] = Math.round(intensity * numLevels * 16);
        } else {
          this.trailScaled16LUT[q] = 0;
        }
      }

      const interiorList = [];

      for (let y = 0; y < CANVAS_SIZE; y++) {
        const dy = y - CENTER + 0.5;
        const bayerRow = BAYER_4X4[y & 3];
        for (let x = 0; x < CANVAS_SIZE; x++) {
          const dx = x - CENTER + 0.5;
          const idx = y * CANVAS_SIZE + x;
          const dist = Math.hypot(dx, dy);
          let angle = Math.atan2(dy, dx);
          if (angle < 0) angle += TWO_PI;

          this.pixelDist[idx] = dist;
          this.pixelAngle[idx] = angle;
          this.pixelAngleQuant[idx] =
            Math.floor((angle / TWO_PI) * ANGLE_QUANT_SIZE) & ANGLE_QUANT_MASK;
          this.pixelBayer[idx] = bayerRow[x & 3];

          if (dist > RADAR_RADIUS + 5) {
            this.basePixelType[idx] = 0;
            this.frameBuffer[idx] = COLOR_OUTSIDE;
            continue;
          }

          if (dist > RADAR_RADIUS) {
            let pType;
            if (dist <= RADAR_RADIUS + 1.4) {
              pType = 6;
            } else if (dist <= RADAR_RADIUS + 3.6) {
              pType = dx + dy < 0 ? 5 : 4;
            } else {
              pType = 4;
            }
            this.basePixelType[idx] = pType;
            this.frameBuffer[idx] =
              pType === 6
                ? COLOR_BEZEL_LIGHT
                : pType === 5
                ? COLOR_BEZEL_MID
                : COLOR_BEZEL_DARK;
            continue;
          }

          let type = 1;

          if (Math.abs(dx) < 0.55 || Math.abs(dy) < 0.55) {
            if ((Math.floor(dist) & 3) === 0) {
              type = 2;
            }
          }

          if (dist > RADAR_RADIUS - 4) {
            const deg = (angle * 180) / Math.PI;
            const nearest15 = Math.round(deg / 15) * 15;
            if (Math.abs(deg - nearest15) < 0.55) {
              const isMajor = nearest15 % 45 === 0;
              if (isMajor || dist > RADAR_RADIUS - 2.5) {
                type = 3;
              }
            }
          }

          this.basePixelType[idx] = type;
          interiorList.push(idx);
        }
      }

      // Apenas os pixels internos ao disco do radar (~42k em vez de 65.5k) são atualizados por frame!
      this.interiorIndices = new Uint32Array(interiorList);
    }

    clampScaleOctaveBounds() {
      // Base permitida: 1..5 (X1..X5); oitavas acima: 1..4, nunca ultrapassando a oitava 6 (X6)!
      this.config.baseOctave = Math.max(1, Math.min(5, this.config.baseOctave || 3));
      const maxOctavesAbove = Math.min(4, 6 - this.config.baseOctave);
      this.config.octaves = Math.max(1, Math.min(maxOctavesAbove, this.config.octaves || 2));
      return maxOctavesAbove;
    }

    syncScaleOctaveSelectorsUI() {
      const maxOctavesAbove = this.clampScaleOctaveBounds();
      const rootKey = (NOTE_NAMES_PT[this.config.rootSemitone] || NOTE_NAMES_PT[0]).key;

      const selectBaseOct = document.getElementById('select-base-octave');
      if (selectBaseOct) {
        const descByOct = {
          1: 'Subgrave',
          2: 'Grave',
          3: 'Padrão',
          4: 'Médio',
          5: 'Agudo',
        };
        Array.from(selectBaseOct.options).forEach((opt) => {
          const octVal = parseInt(opt.value, 10);
          opt.textContent = `${rootKey}${octVal} (${descByOct[octVal] || ''})`;
        });
        selectBaseOct.value = String(this.config.baseOctave);
      }

      const selectOctaves = document.getElementById('select-octaves');
      if (selectOctaves) {
        Array.from(selectOctaves.options).forEach((opt) => {
          const spanVal = parseInt(opt.value, 10);
          const targetOct = this.config.baseOctave + spanVal;
          if (spanVal <= maxOctavesAbove) {
            opt.disabled = false;
            opt.textContent = `+${spanVal} ${
              spanVal === 1 ? 'Oitava' : 'Oitavas'
            } (até ${rootKey}${targetOct})`;
          } else {
            opt.disabled = true;
            opt.textContent = `+${spanVal} Oitavas (máx ${rootKey}6)`;
          }
        });
        selectOctaves.value = String(this.config.octaves);
      }
    }

    rebuildScaleOrbits(snapExisting = true) {
      this.syncScaleOctaveSelectorsUI();
      const scaleDef = MUSICAL_SCALES[this.config.scaleKey] || MUSICAL_SCALES.minor_pentatonic;
      const baseOctave = this.config.baseOctave;
      const baseMidi = (baseOctave + 1) * 12 + this.config.rootSemitone;
      const totalSemitones = this.config.octaves * 12;

      this.scaleNotes = [];

      // Mesmo no modo contínuo, gera pontos de referência cromáticos caso o usuário use notas fixas,
      // e em qualquer escala musical gera estritamente apenas as notas pertencentes àquela escala!
      const intervals = scaleDef.intervals || [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

      for (let s = 0; s <= totalSemitones; s++) {
        const semitoneInOct = s % 12;
        const degreeIdx = intervals.indexOf(semitoneInOct);
        if (degreeIdx === -1) continue;

        const pitchNorm = s / totalSemitones;
        const r = MIN_NOTE_RADIUS + pitchNorm * (MAX_NOTE_RADIUS - MIN_NOTE_RADIUS);
        const midi = baseMidi + s;
        const freq = midiToFreq(midi);

        this.scaleNotes.push({
          scaleIdx: this.scaleNotes.length,
          r,
          midi,
          freq,
          label: formatMidiNote(midi),
          isRoot: semitoneInOct === 0,
          degreeIdx,
        });
      }

      const maxIdx = Math.max(0, this.scaleNotes.length - 1);
      if (this.synthBrushNoteIdx !== null && this.synthBrushNoteIdx > maxIdx) {
        this.synthBrushNoteIdx = maxIdx;
      }

      // Garante que qualquer nota fixa nos passos permaneça dentro da escala atualizada!
      this.synths.forEach((syn) => {
        if (syn.arpCursor >= this.scaleNotes.length) {
          syn.arpCursor = 0;
        }
        for (let i = 0; i < syn.stepNotes.length; i++) {
          if (syn.stepNotes[i] !== null && syn.stepNotes[i] > maxIdx) {
            syn.stepNotes[i] = maxIdx;
          }
        }
      });

      this.rebuildRadarGrid();

      if (snapExisting && this.targets.length > 0) {
        for (let i = 0; i < this.targets.length; i++) {
          const t = this.targets[i];
          let noteInfo = null;

          // Se este alvo veio de um passo com nota fixa escolhida, atualiza exatamente p/ o grau correspondente na nova escala!
          if (t.rhythmStep !== null) {
            const syn = this.synths[t.synthIdx];
            const fixedIdx = syn && syn.stepNotes[t.rhythmStep];
            if (fixedIdx !== null && fixedIdx !== undefined && this.scaleNotes[fixedIdx]) {
              noteInfo = this.scaleNotes[fixedIdx];
            }
          }
          if (!noteInfo) {
            noteInfo = this.quantizeRadiusToScale(t.r);
          }

          t.r = noteInfo.r;
          t.x = CENTER + Math.cos(t.angle) * t.r;
          t.y = CENTER + Math.sin(t.angle) * t.r;
          t.midi = noteInfo.midi;
          t.freq = noteInfo.freq;
          t.noteLabel = noteInfo.label;
          t.isRoot = noteInfo.isRoot;
          t.degreeIdx = noteInfo.degreeIdx;
          t.scaleIdx = noteInfo.scaleIdx;
        }
      }

      this.updateScaleSummaryUI();
      this.buildNotePickerBarUI();
      if (this.stepButtons) {
        for (let s = 0; s < this.stepButtons.length; s++) {
          this.refreshStepButtonVisual(this.stepButtons[s], s);
        }
      }
    }

    /**
     * Monta tríade estritamente dentro das notas da escala selecionada (1º, 3º e 5º graus da escala)!
     */
    buildDiatonicChord(targetOrNote) {
      const scaleDef = MUSICAL_SCALES[this.config.scaleKey];
      const intervals =
        (scaleDef && scaleDef.intervals) || [0, 3, 5, 7, 10];
      const M = intervals.length;

      if (targetOrNote && targetOrNote.midi !== undefined && targetOrNote.degreeIdx >= 0) {
        const deg = targetOrNote.degreeIdx % M;
        const midi1 = targetOrNote.midi;

        const deg2 = (deg + 2) % M;
        const wrap2 = Math.floor((deg + 2) / M) * 12;
        let midi2 = midi1 + (intervals[deg2] + wrap2 - intervals[deg]);

        const deg3 = (deg + 4) % M;
        const wrap3 = Math.floor((deg + 4) / M) * 12;
        let midi3 = midi1 + (intervals[deg3] + wrap3 - intervals[deg]);

        // Acordes abaixo de C3 (MIDI 48): abre o voicing (+1 oitava na 3ª e 5ª) p/ não embolar o grave!
        if (midi1 < 48) {
          midi2 += 12;
          midi3 += 12;
        }

        return [midiToFreq(midi1), midiToFreq(midi2), midiToFreq(midi3)];
      }

      const baseFreq = (targetOrNote && targetOrNote.freq) || 130.81;
      const openMult = baseFreq < 130 ? 2.0 : 1.0;
      return [baseFreq, baseFreq * 1.1892 * openMult, baseFreq * 1.4983 * openMult];
    }

    rebuildRadarGrid() {
      this.pixelType.set(this.basePixelType);

      const scaleDef = MUSICAL_SCALES[this.config.scaleKey];
      const orbitRadii =
        scaleDef && scaleDef.intervals && this.scaleNotes.length > 0
          ? this.scaleNotes.map((n) => ({ r: n.r, isRoot: n.isRoot }))
          : [
              { r: 29, isRoot: false },
              { r: 58, isRoot: true },
              { r: 87, isRoot: false },
            ];

      // 1. Plota diretamente as circunferências das órbitas (~750x mais rápido que varrer 65k pixels!)
      for (let k = 0; k < orbitRadii.length; k++) {
        const { r, isRoot } = orbitRadii[k];
        if (r <= 1) continue;
        const steps = Math.max(64, Math.ceil(TWO_PI * r * 1.6));
        const dTheta = TWO_PI / steps;
        for (let s = 0; s < steps; s++) {
          const theta = s * dTheta;
          const x = Math.floor(CENTER + Math.cos(theta) * r);
          const y = Math.floor(CENTER + Math.sin(theta) * r);
          if (x < 0 || x >= CANVAS_SIZE || y < 0 || y >= CANVAS_SIZE) continue;
          const idx = y * CANVAS_SIZE + x;
          const bType = this.basePixelType[idx];
          if (bType === 0 || bType >= 4) continue;

          if (isRoot) {
            if ((x + y) % 3 !== 0) this.pixelType[idx] = 3;
          } else if (((x + y) & 1) === 0 && (x & 1) === 0) {
            if (this.pixelType[idx] < 2) this.pixelType[idx] = 2;
          }
        }
      }

      // 2. Plota diretamente os raios dos passos ativos do Synth selecionado
      const curSynth = this.getActiveSynth();
      const showRhythmSpokes = curSynth.enabled && curSynth.spawnMode !== 'random';
      if (showRhythmSpokes) {
        const minR = MIN_NOTE_RADIUS - 3;
        const maxR = MAX_NOTE_RADIUS + 4;
        for (let s = 0; s < curSynth.rhythmSteps; s++) {
          const val = curSynth.rhythmPattern[s];
          if (val <= 0) continue;
          const angles = this.getSynthStepRadarAngles(curSynth, s);
          const isChord = val >= 2;

          for (let aIdx = 0; aIdx < angles.length; aIdx++) {
            const cosA = Math.cos(angles[aIdx]);
            const sinA = Math.sin(angles[aIdx]);

            for (let stepPx = minR; stepPx <= maxR; stepPx++) {
              const targetType = isChord
                ? stepPx % 3 === 0
                  ? 3
                  : 0
                : stepPx % 4 === 0
                ? 2
                : 0;
              if (targetType === 0) continue;

              const x = Math.floor(CENTER + cosA * stepPx);
              const y = Math.floor(CENTER + sinA * stepPx);
              if (x < 0 || x >= CANVAS_SIZE || y < 0 || y >= CANVAS_SIZE) continue;
              const idx = y * CANVAS_SIZE + x;
              const bType = this.basePixelType[idx];
              if (bType === 0 || bType >= 4) continue;
              if (targetType > this.pixelType[idx]) {
                this.pixelType[idx] = targetType;
              }
            }
          }
        }
      }
    }

    quantizeRadiusToScale(rawRadius) {
      const clampedR = Math.max(MIN_NOTE_RADIUS, Math.min(MAX_NOTE_RADIUS, rawRadius));
      const scaleDef = MUSICAL_SCALES[this.config.scaleKey];

      if (scaleDef && scaleDef.intervals && this.scaleNotes.length > 0) {
        let best = this.scaleNotes[0];
        let bestDist = Math.abs(clampedR - best.r);
        for (let i = 1; i < this.scaleNotes.length; i++) {
          const d = Math.abs(clampedR - this.scaleNotes[i].r);
          if (d < bestDist) {
            bestDist = d;
            best = this.scaleNotes[i];
          }
        }
        return best;
      }

      this.clampScaleOctaveBounds();
      const baseOctave = this.config.baseOctave;
      const baseMidi = (baseOctave + 1) * 12 + this.config.rootSemitone;
      const totalSemitones = this.config.octaves * 12;
      const radialNorm = (clampedR - MIN_NOTE_RADIUS) / (MAX_NOTE_RADIUS - MIN_NOTE_RADIUS);
      const midiFloat = baseMidi + radialNorm * totalSemitones;
      const freq = midiToFreq(midiFloat);

      return {
        scaleIdx: -1,
        r: clampedR,
        midi: midiFloat,
        freq,
        label: formatMidiNote(midiFloat),
        isRoot: false,
        degreeIdx: Math.floor(((midiFloat % 12) + 12) % 12),
      };
    }

    pickNextMelodyNoteForSynth(synth) {
      const scaleDef = MUSICAL_SCALES[this.config.scaleKey];
      if (!scaleDef || !scaleDef.intervals || this.scaleNotes.length === 0) {
        const u = Math.random();
        const rawR = MIN_NOTE_RADIUS + u * (MAX_NOTE_RADIUS - MIN_NOTE_RADIUS);
        return this.quantizeRadiusToScale(rawR);
      }

      const len = this.scaleNotes.length;
      const motion = synth.melodyMotion;

      if (motion === 'arp_up') {
        const note = this.scaleNotes[synth.arpCursor % len];
        synth.arpCursor = (synth.arpCursor + 1) % len;
        return note;
      }

      if (motion === 'arp_down') {
        if (synth.arpCursor < 0 || synth.arpCursor >= len) synth.arpCursor = len - 1;
        const note = this.scaleNotes[synth.arpCursor];
        synth.arpCursor = (synth.arpCursor - 1 + len) % len;
        return note;
      }

      if (motion === 'wave') {
        const idx = Math.max(0, Math.min(len - 1, synth.arpCursor));
        const note = this.scaleNotes[idx];
        if (len > 1) {
          if (idx + synth.arpDirection >= len || idx + synth.arpDirection < 0) {
            synth.arpDirection *= -1;
          }
          synth.arpCursor = idx + synth.arpDirection;
        }
        return note;
      }

      const idx = Math.floor(Math.random() * len);
      return this.scaleNotes[idx];
    }

    getSynthStepRad(synth) {
      return ((synth.loopFactor || 1) * TWO_PI) / synth.rhythmSteps;
    }

    hasPendingGlobalStep(synthIdx, globalStep) {
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (t.synthIdx === synthIdx && t.globalStep === globalStep) return true;
      }
      return false;
    }

    spawnGlobalRhythmStep(synthIdx, globalStep) {
      const synth = this.synths[synthIdx];
      if (!synth || !synth.enabled) return;

      const totalSteps = synth.rhythmSteps;
      const stepIndex = ((globalStep % totalSteps) + totalSteps) % totalSteps;
      const level = synth.rhythmPattern[stepIndex] || 0;
      if (level <= 0) return;
      if (this.hasPendingGlobalStep(synthIdx, globalStep)) return;

      const stepRad = this.getSynthStepRad(synth);
      const targetSwept = globalStep * stepRad;
      const angle = (this.northAngle + targetSwept) % TWO_PI;
      const isChord = level >= 2;

      const fixedNoteIdx = synth.stepNotes[stepIndex];
      let noteInfo;
      if (
        fixedNoteIdx !== null &&
        fixedNoteIdx !== undefined &&
        this.scaleNotes.length > 0
      ) {
        const clamped = Math.max(0, Math.min(this.scaleNotes.length - 1, fixedNoteIdx));
        noteInfo = this.scaleNotes[clamped];
      } else {
        noteInfo = this.pickNextMelodyNoteForSynth(synth);
      }

      this._pushTarget(synthIdx, noteInfo, angle, stepIndex, isChord, globalStep, targetSwept);
    }

    _pushTarget(
      synthIdx,
      noteInfo,
      angle,
      rhythmStep = null,
      isChord = false,
      globalStep = null,
      targetSwept = null
    ) {
      const r = noteInfo.r;
      const x = CENTER + Math.cos(angle) * r;
      const y = CENTER + Math.sin(angle) * r;

      let resolvedSwept = targetSwept;
      if (resolvedSwept === null || resolvedSwept === undefined) {
        const ahead = (angle - this.sweepAngle + TWO_PI) % TWO_PI;
        resolvedSwept =
          this.totalRadiansSwept + (ahead < 0.001 ? TWO_PI : ahead);
      }

      this.targets.push({
        synthIdx,
        x,
        y,
        r,
        angle,
        rhythmStep,
        globalStep,
        targetSwept: resolvedSwept,
        audioScheduled: false,
        isChord,
        midi: noteInfo.midi,
        scaleIdx: noteInfo.scaleIdx,
        freq: noteInfo.freq,
        noteLabel: noteInfo.label,
        isRoot: noteInfo.isRoot,
        degreeIdx: noteInfo.degreeIdx,
        age: 0,
        pulseOffset: Math.random() * TWO_PI,
      });
      this.stats.spawned++;
    }

    populateRhythmStepsForSynth(synthIdx, onlyStepIndex = null) {
      const synth = this.synths[synthIdx];
      if (!synth) return;

      if (onlyStepIndex === null) {
        this.targets = this.targets.filter(
          (t) =>
            t.synthIdx !== synthIdx ||
            t.rhythmStep === null ||
            (synth.enabled &&
              t.rhythmStep < synth.rhythmSteps &&
              synth.rhythmPattern[t.rhythmStep] > 0)
        );
      }

      if (!synth.enabled) return;

      const stepRad = this.getSynthStepRad(synth);
      const S = this.totalRadiansSwept;
      const gStart = S === 0 ? 0 : Math.floor(S / stepRad) + 1;
      const maxWindow = S === 0 ? TWO_PI - 0.0001 : S + TWO_PI - 0.02;
      const gEnd = Math.floor(maxWindow / stepRad);

      for (let g = gStart; g <= gEnd; g++) {
        const sIdx = g % synth.rhythmSteps;
        if (onlyStepIndex !== null && sIdx !== onlyStepIndex) continue;
        if (synth.rhythmPattern[sIdx] > 0) {
          this.spawnGlobalRhythmStep(synthIdx, g);
        }
      }
    }

    seedSynthInitialState(synthIdx) {
      const synth = this.synths[synthIdx];
      if (!synth || !synth.enabled) {
        this.targets = this.targets.filter((t) => t.synthIdx !== synthIdx);
        return;
      }

      if (synth.spawnMode === 'random') {
        this.targets = this.targets.filter(
          (t) => !(t.synthIdx === synthIdx && t.rhythmStep !== null)
        );
        const curCount = this.targets.filter((t) => t.synthIdx === synthIdx).length;
        for (let i = curCount; i < 3; i++) {
          this.spawnRandomTargetForSynth(synthIdx, null);
        }
      } else if (synth.spawnMode === 'rhythm') {
        this.targets = this.targets.filter(
          (t) => !(t.synthIdx === synthIdx && t.rhythmStep === null)
        );
        this.populateRhythmStepsForSynth(synthIdx);
      } else {
        this.populateRhythmStepsForSynth(synthIdx);
      }
    }

    setSynthCompassoSteps(synthIdx, newBaseSteps) {
      const syn = this.synths[synthIdx];
      if (!syn || syn.baseSteps === newBaseSteps) return;

      syn.baseSteps = newBaseSteps;
      const newTotal = Math.max(2, Math.round(syn.baseSteps * syn.loopFactor));
      syn.rhythmPattern = adaptPatternToLength(syn.rhythmPattern, newTotal);
      syn.stepNotes = adaptStepNotesToLength(syn.stepNotes, newTotal);
      syn.rhythmSteps = newTotal;

      this.targets = this.targets.filter(
        (t) => !(t.synthIdx === synthIdx && t.rhythmStep !== null)
      );
      this.populateRhythmStepsForSynth(synthIdx);

      if (synthIdx === this.activeSynthIdx) {
        this.syncActiveSynthUI();
      }
      this.audio.playUiClick(true);
    }

    setSynthLoopFactor(synthIdx, newFactor) {
      const syn = this.synths[synthIdx];
      if (!syn || ![0.5, 1, 2].includes(newFactor) || syn.loopFactor === newFactor) return;

      syn.loopFactor = newFactor;
      const newTotal = Math.max(2, Math.round(syn.baseSteps * syn.loopFactor));
      syn.rhythmPattern = resizeArrayByLoopLength(syn.rhythmPattern, newTotal, 0);
      syn.stepNotes = resizeArrayByLoopLength(syn.stepNotes, newTotal, null);
      syn.rhythmSteps = newTotal;

      this.targets = this.targets.filter(
        (t) => !(t.synthIdx === synthIdx && t.rhythmStep !== null)
      );
      if (syn.spawnMode !== 'random' && syn.enabled) {
        this.populateRhythmStepsForSynth(synthIdx);
      }

      if (synthIdx === this.activeSynthIdx) {
        this.syncActiveSynthUI();
      }
      this.audio.playUiClick(true);
    }

    countRandomTargets() {
      let c = 0;
      for (let i = 0; i < this.targets.length; i++) {
        if (this.targets[i].rhythmStep === null) c++;
      }
      return c;
    }

    spawnRandomTargetForSynth(synthIdx, customPos = null) {
      const synth = this.synths[synthIdx];
      if (!synth || !synth.enabled) return;
      const randCount = this.countRandomTargets();
      if (!customPos && randCount >= MAX_RANDOM_TARGETS) return;
      if (customPos && randCount >= MAX_RANDOM_TARGETS) {
        const rIdx = this.targets.findIndex((t) => t.rhythmStep === null);
        if (rIdx !== -1) this.targets.splice(rIdx, 1);
      }

      if (customPos) {
        const dx = customPos.x - CENTER;
        const dy = customPos.y - CENTER;
        const rawR = Math.hypot(dx, dy);
        let angle = Math.atan2(dy, dx);
        if (angle < 0) angle += TWO_PI;

        if (synth.spawnMode === 'rhythm') {
          const snapped = this.snapAngleToSynthStep(angle, synth);
          angle = snapped.snappedAngle;
        }

        const noteInfo = this.quantizeRadiusToScale(rawR);
        // Respeita se o pincel está em Nota Única (1) ou Acorde (2) ao clicar no radar!
        this._pushTarget(synthIdx, noteInfo, angle, null, this.synthBrushType >= 2);
        return;
      }

      const angle = Math.random() * TWO_PI;
      const noteInfo = this.pickNextMelodyNoteForSynth(synth);
      // No modo aleatório, usa o modo do pincel ou 25% de chance de acorde p/ riqueza musical
      const randomChord = this.synthBrushType >= 2 || Math.random() < 0.22;
      this._pushTarget(synthIdx, noteInfo, angle, null, randomChord);
    }

    transformTargetIntoEntity(target) {
      const synth = this.synths[target.synthIdx];
      if (!synth || !synth.enabled) return;

      const isShark = this.config.themeMode === 'sharks';
      const palettes = isShark ? SHARK_PALETTES : FLOWER_PALETTES;
      const templates = isShark ? SHARK_TEMPLATES : FLOWER_TEMPLATES;

      const paletteIndex =
        Math.abs((target.degreeIdx ?? 0) + target.synthIdx * 2) % palettes.length;
      const palette = palettes[paletteIndex];
      const templateIndex = Math.floor(Math.random() * templates.length);
      const template = templates[templateIndex];
      const isChord = Boolean(target.isChord);
      const flipX = isShark ? Math.random() < 0.5 : false;

      const displayTag = isChord ? `${target.noteLabel}◆` : target.noteLabel;

      // Limite fixo de sprites simultâneas renderizadas no radar (FIFO)
      while (this.flowers.length >= MAX_RADAR_SPRITES) {
        this.flowers.shift();
      }

      this.flowers.push({
        kind: isShark ? 'shark' : 'flower',
        flipX,
        x: Math.round(target.x),
        y: Math.round(target.y),
        palette,
        paletteIndex,
        template,
        noteLabel: displayTag,
        synthTag: SYNTH_VISUALS[target.synthIdx].tag,
        freq: target.freq,
        age: 0,
        duration: FIXED_SPRITE_DURATION,
        bobPhase: Math.random() * TWO_PI,
        burstSpawned: false,
      });

      if (isShark) {
        this.spawnSharkInAquarium(palette, template, isChord || target.isRoot);
      } else {
        this.plantFlowerInGarden(palette, template, isChord || target.isRoot);
      }

      this.spawnPixelsBurst(target.x, target.y, palette, isChord ? 6 : 4, isShark);

      const bearingDeg = Math.round((((target.angle * 180) / Math.PI) + 90) % 360);
      const sTag = SYNTH_VISUALS[target.synthIdx].tag;
      this.stats.bloomed++;
      this.stats.lastDetectionText = `[${sTag}] ${displayTag} • ${target.freq.toFixed(1)} Hz`;
      this.stats.lastFlowerName = `${palette.name} (${String(bearingDeg).padStart(3, '0')}°)`;

      // Se o Lookahead Scheduler já agendou esta nota c/ precisão de amostra, não duplica o som!
      if (!target.audioScheduled) {
        const chordFreqs = this.buildDiatonicChord(target);
        this.audio.playNoteBloom(target.freq, isChord, chordFreqs, synth);
      }
    }

    spawnPixelsBurst(x, y, palette, count, isBubble = false) {
      const colors = isBubble
        ? ['#8cf0ff', '#ffffff', palette.P2, palette.P3]
        : [palette.P2, palette.P3, palette.C2, '#ffffff', '#ff99dd'];
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= MAX_RADAR_PARTICLES) {
          this.particles.shift();
        }
        const ang = (TWO_PI * i) / count + (Math.random() - 0.5) * 0.6;
        const spd = 8 + Math.random() * 18;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (isBubble ? 8 : 4),
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: Math.random() < 0.35 ? 2 : 1,
        });
      }
    }

    /**
     * Avança a simulação pelo relógio real (performance.now) + agenda áudio ~95ms adiantado
     * diretamente no AudioContext.currentTime! Assim, mesmo se a tela atrasar frames no Android,
     * as notas e batidas saem 100% cravadas no tempo sem engasgos!
     */
    stepSimulation() {
      const nowMs = performance.now();
      const rawDt = (nowMs - this.lastSimMs) / 1000;
      if (rawDt <= 0.0004) return 0;
      this.lastSimMs = nowMs;
      const dt = Math.min(0.1, Math.max(0, rawDt));

      this.update(dt);
      this.scheduleUpcomingAudio();
      return dt;
    }

    scheduleUpcomingAudio() {
      if (this.config.paused || !this.audio.enabled || !this.audio.isReady()) return;

      const omega = this.config.sweepSpeedRadPerSec;
      if (omega <= 0.01) return;

      const audioNow = this.audio.ctx.currentTime;
      const sNow = this.totalRadiansSwept;
      const sMax = sNow + omega * AUDIO_LOOKAHEAD_SEC;

      // 1. Pré-agenda batidas da Drum Machine nos próximos ~95ms
      if (this.audio.drumEnabled) {
        const drumStepRad = (this.drumLoopFactor * TWO_PI) / this.drumSteps;
        const curG = Math.floor(sNow / drumStepRad);
        let gStart = this.lastScheduledDrumGlobalStep + 1;
        if (this.lastScheduledDrumGlobalStep < 0 || gStart < curG) {
          gStart = curG;
        }
        const gEnd = Math.floor(sMax / drumStepRad);
        for (let g = gStart; g <= gEnd; g++) {
          const hitSwept = g * drumStepRad;
          const delaySec = Math.max(0, (hitSwept - sNow) / omega);
          this.scheduleDrumStepAudio(g % this.drumSteps, audioNow + delaySec);
          this.lastScheduledDrumGlobalStep = g;
        }
      }

      // 2. Pré-agenda notas/acordes dos alvos dos Synths nos próximos ~95ms
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (t.audioScheduled) continue;
        if (t.targetSwept === null || t.targetSwept === undefined) continue;
        if (t.targetSwept <= sMax) {
          const synth = this.synths[t.synthIdx];
          if (synth && synth.enabled) {
            const delaySec = Math.max(0, (t.targetSwept - sNow) / omega);
            const chordFreqs = this.buildDiatonicChord(t);
            this.audio.playNoteBloom(
              t.freq,
              Boolean(t.isChord),
              chordFreqs,
              synth,
              audioNow + delaySec
            );
          }
          t.audioScheduled = true;
        }
      }
    }

    update(dt) {
      this.elapsedTime += dt;
      this.updateHabitat(dt);

      if (this.config.paused) return;

      const prevAngle = this.sweepAngle;
      const prevSwept = this.totalRadiansSwept;
      const dTheta = this.config.sweepSpeedRadPerSec * dt;
      this.sweepAngle = (this.sweepAngle + dTheta) % TWO_PI;
      this.totalRadiansSwept += dTheta;
      const newSwept = this.totalRadiansSwept;

      this.kickPulse = Math.max(0, this.kickPulse - dt * 6.5);
      for (let i = 0; i < DRUM_SAMPLES.length; i++) {
        const k = DRUM_SAMPLES[i];
        this.drumLedTimers[k] = Math.max(0, this.drumLedTimers[k] - dt);
      }

      // 0. Relógio Angular Contínuo da Drum Machine (se o áudio já foi pré-agendado, dispara só os LEDs/pulso!)
      const drumStepRad = (this.drumLoopFactor * TWO_PI) / this.drumSteps;
      const curDrumGlobal = Math.floor(newSwept / drumStepRad);
      if (this.lastDrumGlobalStep < 0) {
        if (this.lastScheduledDrumGlobalStep >= 0) {
          this.triggerDrumStepVisualOnly(0);
        } else {
          this.triggerDrumStep(0);
          this.lastScheduledDrumGlobalStep = curDrumGlobal;
        }
        this.lastDrumGlobalStep = curDrumGlobal;
      } else if (curDrumGlobal > this.lastDrumGlobalStep) {
        const startG = Math.max(this.lastDrumGlobalStep + 1, curDrumGlobal - 8);
        for (let g = startG; g <= curDrumGlobal; g++) {
          const sIdx = g % this.drumSteps;
          if (g <= this.lastScheduledDrumGlobalStep) {
            this.triggerDrumStepVisualOnly(sIdx);
          } else {
            this.triggerDrumStep(sIdx);
            this.lastScheduledDrumGlobalStep = g;
          }
        }
        this.lastDrumGlobalStep = curDrumGlobal;
      }

      // 1. Detectar bolinhas cruzadas pela reta radial (compactação in-place)
      const origTargetLen = this.targets.length;
      let wTargets = 0;
      for (let i = 0; i < origTargetLen; i++) {
        const t = this.targets[i];
        t.age += dt;

        let isHit = false;
        if (t.targetSwept !== null && t.targetSwept !== undefined) {
          isHit = t.targetSwept <= newSwept;
        } else {
          const relAngle = (t.angle - prevAngle + TWO_PI) % TWO_PI;
          isHit = relAngle <= dTheta || dTheta >= TWO_PI;
        }

        if (isHit) {
          this.transformTargetIntoEntity(t);
        } else {
          this.targets[wTargets++] = t;
        }
      }
      // Preserva eventuais alvos adicionados ao final durante o loop, se houver
      for (let i = origTargetLen; i < this.targets.length; i++) {
        this.targets[wTargets++] = this.targets[i];
      }
      this.targets.length = wTargets;

      // 2. Reposição Rítmica (π, 2π ou 4π rad no horizonte +π) e/ou Aleatória dos 3 Synths
      const prevHorizon = prevSwept + Math.PI;
      const newHorizon = newSwept + Math.PI;

      for (let sIdx = 0; sIdx < this.synths.length; sIdx++) {
        const syn = this.synths[sIdx];
        if (!syn.enabled) continue;

        if (syn.spawnMode === 'rhythm' || syn.spawnMode === 'hybrid') {
          const stepRad = this.getSynthStepRad(syn);
          const gPrev = Math.floor(prevHorizon / stepRad);
          const gNew = Math.floor(newHorizon / stepRad);
          if (gNew > gPrev) {
            const startG = Math.max(gPrev + 1, gNew - 16);
            for (let g = startG; g <= gNew; g++) {
              this.spawnGlobalRhythmStep(sIdx, g);
            }
          }
        }

        if (syn.spawnMode === 'random' || syn.spawnMode === 'hybrid') {
          const meanRad = Math.max(0.05, syn.meanRadiansPerTarget);
          syn.unitExpRemaining -= dTheta / meanRad;
          let safety = 0;
          while (syn.unitExpRemaining <= 0 && safety < 20) {
            this.spawnRandomTargetForSynth(sIdx, null);
            syn.unitExpRemaining += this.sampleUnitExponential();
            safety++;
          }
        }
      }

      // 3. Atualizar flores/tubarõezinhos no radar (in-place, sem alocar array)
      let wFlowers = 0;
      for (let i = 0; i < this.flowers.length; i++) {
        const f = this.flowers[i];
        f.age += dt;

        if (!f.burstSpawned && f.age >= f.duration * 0.68) {
          f.burstSpawned = true;
          this.spawnPixelsBurst(f.x, f.y, f.palette, 3, f.kind === 'shark');
        }

        if (f.age < f.duration) {
          this.flowers[wFlowers++] = f;
        }
      }
      this.flowers.length = wFlowers;

      // 4. Atualizar partículas (in-place, sem alocar array)
      let wParts = 0;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life < p.maxLife) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy -= 6 * dt;
          this.particles[wParts++] = p;
        }
      }
      this.particles.length = wParts;
    }

    renderBackgroundAndSweep() {
      const buf = this.frameBuffer;
      const sweepQ =
        Math.floor((this.sweepAngle / TWO_PI) * ANGLE_QUANT_SIZE) & ANGLE_QUANT_MASK;
      const useDither = this.config.ditherEnabled;
      const numLevels = PHOSPHOR_SHADES.length - 1;
      const interior = this.interiorIndices;
      const pTypes = this.pixelType;
      const angQ = this.pixelAngleQuant;
      const bayerArr = this.pixelBayer;
      const trailLUT = this.trailScaled16LUT;

      for (let k = 0, len = interior.length; k < len; k++) {
        const idx = interior[k];
        const diffQ = (sweepQ - angQ[idx]) & ANGLE_QUANT_MASK;
        const scaled16 = trailLUT[diffQ];

        let shadeIdx = 0;
        if (scaled16 > 0) {
          shadeIdx = useDither ? (scaled16 + bayerArr[idx]) >> 4 : (scaled16 + 8) >> 4;
          if (shadeIdx > numLevels) shadeIdx = numLevels;
        }

        const pType = pTypes[idx];
        if (pType === 3) {
          buf[idx] = shadeIdx >= 4 ? COLOR_GRID_LIT : COLOR_GRID_BRIGHT;
        } else if (pType === 2) {
          buf[idx] =
            shadeIdx >= 3
              ? PHOSPHOR_SHADES[shadeIdx < numLevels ? shadeIdx + 1 : numLevels]
              : COLOR_GRID;
        } else {
          buf[idx] = PHOSPHOR_SHADES[shadeIdx];
        }
      }

      this.ctx.putImageData(this.imageData, 0, 0);
    }

    renderHoverOrbitGuide() {
      if (!this.hoverOrbit) return;
      const ctx = this.ctx;
      const { r, x, y, snappedAngle } = this.hoverOrbit;
      const curVis = SYNTH_VISUALS[this.activeSynthIdx];

      drawPixelCircle(ctx, CENTER, CENTER, r, curVis.fill, 3);

      if (this.getActiveSynth().spawnMode === 'rhythm' && snappedAngle !== undefined) {
        const sx = CENTER + Math.cos(snappedAngle) * MAX_NOTE_RADIUS;
        const sy = CENTER + Math.sin(snappedAngle) * MAX_NOTE_RADIUS;
        drawPixelLine(ctx, CENTER, CENTER, sx, sy, curVis.outer, 3);
      }

      const px = Math.round(x);
      const py = Math.round(y);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(px - 2, py, 2, 1);
      ctx.fillRect(px + 1, py, 2, 1);
      ctx.fillRect(px, py - 2, 1, 2);
      ctx.fillRect(px, py + 1, 1, 2);
    }

    renderTargets() {
      const ctx = this.ctx;
      const stealth = this.config.stealthTargets;

      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        const vis = SYNTH_VISUALS[t.synthIdx] || SYNTH_VISUALS[0];
        const px = Math.round(t.x);
        const py = Math.round(t.y);
        const pulse = Math.sin(t.age * 5.5 + t.pulseOffset);

        if (stealth) {
          if (pulse > 0.35) {
            ctx.fillStyle = vis.halo;
            ctx.fillRect(px, py, 1, 1);
          }
          continue;
        }

        if (t.age < 0.14) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px - 1, py - 1, 3, 3);
          continue;
        }

        // Quando o passo é um ACORDE (isChord), mostra mini-ecos harmônicos na 3ª e 5ª órbitas do raio!
        if (t.isChord && t.scaleIdx >= 0 && this.scaleNotes.length >= 3) {
          const cosA = Math.cos(t.angle);
          const sinA = Math.sin(t.angle);
          [2, 4].forEach((offset) => {
            const hNote = this.scaleNotes[(t.scaleIdx + offset) % this.scaleNotes.length];
            const hx = Math.round(CENTER + cosA * hNote.r);
            const hy = Math.round(CENTER + sinA * hNote.r);
            ctx.fillStyle = vis.outer;
            ctx.fillRect(hx - 1, hy - 1, 2, 2);
            ctx.fillStyle = '#ffe066';
            ctx.fillRect(hx, hy, 1, 1);
          });
        }

        if (pulse > 0.25) {
          ctx.fillStyle = vis.halo;
          ctx.fillRect(px - 2, py - 1, 5, 3);
          ctx.fillRect(px - 1, py - 2, 3, 5);
        }

        ctx.fillStyle = vis.outer;
        ctx.fillRect(px - 1, py - 2, 3, 5);
        ctx.fillRect(px - 2, py - 1, 5, 3);

        ctx.fillStyle = t.isChord
          ? '#ffe066'
          : t.isRoot
          ? vis.rootFill
          : pulse > -0.2
          ? vis.fill
          : vis.fillDim;
        ctx.fillRect(px - 1, py - 1, 3, 3);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 1, py - 1, 1, 1);
      }
    }

    renderDetectedEntities() {
      const ctx = this.ctx;

      for (let i = 0; i < this.flowers.length; i++) {
        const f = this.flowers[i];
        const progress = f.age / f.duration;
        const isShark = f.kind === 'shark';

        if (f.age < 0.11) {
          const pingT = f.age / 0.11;
          const ringRadius = Math.round(3 + pingT * 8);
          drawPixelCircle(ctx, f.x, f.y, ringRadius, isShark ? '#8cf0ff' : '#ffd6f0', 1);

          ctx.fillStyle = isShark ? '#38ccff' : '#ff66c4';
          ctx.fillRect(f.x - 2, f.y - 2, 5, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(f.x - 1, f.y - 1, 3, 3);
          continue;
        }

        if (f.age < 0.28) {
          const ringT = (f.age - 0.11) / 0.17;
          const r2 = Math.round(9 + ringT * 6);
          drawPixelCircle(ctx, f.x, f.y, r2, isShark ? '#2a6b99' : '#992673', 2);
        }

        if (f.age < 0.23) {
          const stageSprite = isShark ? FIN_SPRITE : BUD_SPRITE;
          drawPixelSprite(ctx, stageSprite, f.palette, f.x, f.y, 1, 1, f.flipX);
        } else {
          let visibility = 1;
          const fadeStart = 0.68;
          if (progress > fadeStart) {
            visibility = Math.max(0, 1 - (progress - fadeStart) / (1 - fadeStart));
          }

          const bobY = Math.round(Math.sin(f.age * 6.5 + f.bobPhase) * 0.9);
          const swimX = isShark
            ? Math.round((f.flipX ? -1 : 1) * (f.age - 0.23) * 4.2)
            : 0;
          const riseY =
            !isShark && progress > fadeStart
              ? -Math.round(((progress - fadeStart) / (1 - fadeStart)) * 3)
              : 0;

          drawPixelSprite(
            ctx,
            f.template,
            f.palette,
            f.x + swimX,
            f.y + bobY + riseY,
            1,
            visibility,
            f.flipX
          );
        }

        if (f.noteLabel && f.age >= 0.10 && f.age < 0.88) {
          const tagY = Math.max(10, f.y - 10 - Math.round((f.age - 0.10) * 6));
          const tagColor = isShark ? '#8cf0ff' : f.palette.C2 || '#ffe066';
          const tagCanvas = this._getCachedNoteTagCanvas(f.noteLabel, tagColor);
          ctx.drawImage(tagCanvas, Math.round(f.x - 19), tagY - 9);
        }
      }
    }

    _getCachedNoteTagCanvas(label, color) {
      const key = `${label}_${color}`;
      let cached = this.noteTagCache.get(key);
      if (cached) return cached;

      cached = document.createElement('canvas');
      cached.width = 38;
      cached.height = 12;
      const tCtx = cached.getContext('2d');
      tCtx.font = '8px monospace';
      tCtx.textAlign = 'center';
      tCtx.fillStyle = '#24061b';
      tCtx.fillText(label, 20, 10);
      tCtx.fillStyle = color;
      tCtx.fillText(label, 19, 9);

      if (this.noteTagCache.size >= 160) {
        const firstKey = this.noteTagCache.keys().next().value;
        if (firstKey) this.noteTagCache.delete(firstKey);
      }
      this.noteTagCache.set(key, cached);
      return cached;
    }

    renderParticles() {
      const ctx = this.ctx;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const lifeRatio = p.life / p.maxLife;
        if (lifeRatio > 0.7 && (Math.floor(p.life * 30) & 1) === 1) continue;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
    }

    renderSweepBeamAndHub() {
      const ctx = this.ctx;
      const endX = CENTER + Math.cos(this.sweepAngle) * (RADAR_RADIUS - 1);
      const endY = CENTER + Math.sin(this.sweepAngle) * (RADAR_RADIUS - 1);

      const perpX = -Math.sin(this.sweepAngle) * 0.9;
      const perpY = Math.cos(this.sweepAngle) * 0.9;
      drawPixelLine(ctx, CENTER + perpX, CENTER + perpY, endX + perpX, endY + perpY, '#ff4da6', 2);
      drawPixelLine(ctx, CENTER, CENTER, endX, endY, '#fff0f8', 1);

      if (this.scaleNotes.length > 0 && this.scaleNotes.length <= 25) {
        const cosA = Math.cos(this.sweepAngle);
        const sinA = Math.sin(this.sweepAngle);
        for (let i = 0; i < this.scaleNotes.length; i++) {
          const n = this.scaleNotes[i];
          if (!n.isRoot && this.scaleNotes.length > 16) continue;
          const nx = Math.round(CENTER + cosA * n.r);
          const ny = Math.round(CENTER + sinA * n.r);
          ctx.fillStyle = n.isRoot ? '#ffe066' : '#ff99dd';
          ctx.fillRect(nx, ny, 1, 1);
        }
      }

      const curSynth = this.getActiveSynth();
      const curVis = SYNTH_VISUALS[this.activeSynthIdx];
      if (curSynth.enabled && curSynth.spawnMode !== 'random') {
        for (let s = 0; s < curSynth.rhythmSteps; s++) {
          const val = curSynth.rhythmPattern[s];
          if (val <= 0) continue;
          const angles = this.getSynthStepRadarAngles(curSynth, s);
          for (let aIdx = 0; aIdx < angles.length; aIdx++) {
            const ang = angles[aIdx];
            const tx = Math.round(CENTER + Math.cos(ang) * (RADAR_RADIUS - 2));
            const ty = Math.round(CENTER + Math.sin(ang) * (RADAR_RADIUS - 2));
            if (val >= 2) {
              ctx.fillStyle = '#ffe066';
              ctx.fillRect(tx - 1, ty - 1, 2, 2);
            } else if (val === 1) {
              ctx.fillStyle = curVis.fill;
              ctx.fillRect(tx, ty, 1, 1);
            }
          }
        }
      }

      ctx.fillStyle = '#ffb3df';
      ctx.fillRect(CENTER - 1, 4, 2, 4);
      ctx.fillRect(CENTER - 1, CANVAS_SIZE - 8, 2, 4);
      ctx.fillRect(4, CENTER - 1, 4, 2);
      ctx.fillRect(CANVAS_SIZE - 8, CENTER - 1, 4, 2);

      if (this.kickPulse > 0.15) {
        const ringR = Math.round(5 + (1 - this.kickPulse) * 8);
        drawPixelCircle(ctx, CENTER, CENTER, ringR, '#ff66be', 1);
      }

      const hubGrow = this.kickPulse > 0.4 ? 1 : 0;
      ctx.fillStyle = '#4a0e35';
      ctx.fillRect(CENTER - 3 - hubGrow, CENTER - 3 - hubGrow, 6 + hubGrow * 2, 6 + hubGrow * 2);
      ctx.fillStyle = this.kickPulse > 0.4 ? '#ffe066' : '#ff4da6';
      ctx.fillRect(CENTER - 2, CENTER - 2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(CENTER - 1, CENTER - 1, 2, 2);
    }

    // ========================================================================
    // UI: SELETOR DE NOTAS DA ESCALA (NOTA ÚNICA / ACORDE / AUTO) & GRADES
    // ========================================================================
    syncThemeUI() {
      const isShark = this.config.themeMode === 'sharks';

      document.querySelectorAll('.theme-switch-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.theme === this.config.themeMode);
      });

      const gardenTitle = document.getElementById('habitat-title');
      if (gardenTitle) {
        gardenTitle.textContent = isShark
          ? 'AQUÁRIO DOS TUBARÕEZINHOS'
          : 'JARDIM DAS DESCOBERTAS';
      }

      const headerStatus = document.getElementById('header-status-text');
      if (headerStatus) {
        headerStatus.textContent = isShark ? 'MODO TUBARÕES ATIVO' : 'MODO FLORES ATIVO';
      }
    }

    updateScaleSummaryUI() {
      const notesPill = document.getElementById('scale-notes-preview');
      const rangePill = document.getElementById('scale-freq-range');
      if (!notesPill || !rangePill) return;

      const scaleDef = MUSICAL_SCALES[this.config.scaleKey];
      if (!scaleDef || !scaleDef.intervals) {
        notesPill.textContent = 'FREQUÊNCIA CONTÍNUA LIVRE NA RETA';
        const lowInfo = this.quantizeRadiusToScale(MIN_NOTE_RADIUS);
        const highInfo = this.quantizeRadiusToScale(MAX_NOTE_RADIUS);
        rangePill.textContent = `Centro: ${lowInfo.freq.toFixed(0)} Hz → Borda: ${highInfo.freq.toFixed(0)} Hz`;
        return;
      }

      const noteNames = scaleDef.intervals.map((semi) => {
        const idx = (this.config.rootSemitone + semi) % 12;
        return NOTE_NAMES_PT[idx].key;
      });
      notesPill.textContent = `NOTAS: ${noteNames.join(' · ')} (${this.scaleNotes.length} órbitas)`;

      if (this.scaleNotes.length >= 2) {
        const innerNote = this.scaleNotes[0];
        const outerNote = this.scaleNotes[this.scaleNotes.length - 1];
        rangePill.textContent = `Centro (Grave): ${innerNote.label} → Borda (Agudo): ${outerNote.label}`;
      }
    }

    /**
     * Constrói a barra de notas clicáveis apenas com as notas válidas da escala selecionada
     * (+ o botão AUTO que delega para a "Melodia das Batidas"!)
     */
    buildNotePickerBarUI() {
      const container = document.getElementById('synth-note-pills');
      if (!container) return;
      container.innerHTML = '';

      // 1. Pílula AUTO (usa Melodia das Batidas!)
      const autoBtn = document.createElement('button');
      autoBtn.type = 'button';
      autoBtn.className = 'note-pill auto-pill';
      autoBtn.textContent = 'AUTO';
      autoBtn.title = 'Sem nota fixa: usa a opção de Melodia das Batidas';
      autoBtn.classList.toggle('active', this.synthBrushNoteIdx === null);
      autoBtn.addEventListener('click', () => {
        this.synthBrushNoteIdx = null;
        this.syncNoteBrushUI();
        this.audio.playUiClick(true);
      });
      container.appendChild(autoBtn);

      // 2. Pílulas para cada nota pertencente à escala selecionada!
      for (let i = 0; i < this.scaleNotes.length; i++) {
        const n = this.scaleNotes[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'note-pill';
        if (n.isRoot) btn.classList.add('is-root-note');
        btn.dataset.noteIdx = String(i);
        btn.textContent = n.label;
        btn.title = `${n.label} (${n.freq.toFixed(1)} Hz) — Clique para selecionar e aplicar nos passos`;
        btn.classList.toggle('active', this.synthBrushNoteIdx === i);

        btn.addEventListener('click', () => {
          this.synthBrushNoteIdx = i;
          this.syncNoteBrushUI();
          // Pré-escuta a nota (ou acorde, se ◆ Acorde estiver marcado!) no timbre do Synth atual!
          this.audio.init();
          const curSynth = this.getActiveSynth();
          const isChord = this.synthBrushType >= 2;
          const chordFreqs = this.buildDiatonicChord(n);
          this.audio.playNoteBloom(n.freq, isChord, chordFreqs, curSynth);
          this.syncAudioButtonState();
        });

        container.appendChild(btn);
      }

      this.syncNoteBrushUI();
    }

    syncNoteBrushUI() {
      document.querySelectorAll('.brush-type-btn').forEach((btn) => {
        const tVal = parseInt(btn.dataset.brushType, 10);
        btn.classList.toggle('active', tVal === this.synthBrushType);
      });

      document.querySelectorAll('#synth-note-pills .note-pill').forEach((btn) => {
        if (btn.classList.contains('auto-pill')) {
          btn.classList.toggle('active', this.synthBrushNoteIdx === null);
        } else {
          const idx = parseInt(btn.dataset.noteIdx, 10);
          btn.classList.toggle('active', idx === this.synthBrushNoteIdx);
        }
      });
    }

    buildStepGridUI() {
      const container = document.getElementById('step-grid');
      if (!container) return;
      const curSynth = this.getActiveSynth();
      const total = curSynth.rhythmSteps;
      const cols = computeGridCols(curSynth.baseSteps, total);
      const turn2StartRow =
        curSynth.loopFactor === 2 ? Math.floor(curSynth.baseSteps / cols) : -1;

      container.innerHTML = '';
      container.dataset.synthColor = String(this.activeSynthIdx);
      container.dataset.steps = String(total);
      container.dataset.cols = String(cols);

      this.stepButtons = [];
      for (let s = 0; s < total; s++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'step-pad';
        if (curSynth.loopFactor === 2 && s >= curSynth.baseSteps) {
          btn.classList.add('is-turn2');
          if (Math.floor(s / cols) === turn2StartRow) {
            btn.classList.add('is-turn2-first-row');
          }
        }
        btn.dataset.step = String(s);
        this.refreshStepButtonVisual(btn, s, cols);

        // Clique esquerdo: aplica (Nota escolhida ou AUTO + Nota Única ou Acorde) ou desliga se já for igual!
        btn.addEventListener('click', () => {
          const syn = this.getActiveSynth();
          const curLevel = syn.rhythmPattern[s] || 0;
          const curNote = syn.stepNotes[s];
          const bType = this.synthBrushType;
          const bNote = this.synthBrushNoteIdx;

          if (curLevel === 0) {
            this.setSynthStepData(this.activeSynthIdx, s, bType, bNote, true);
          } else if (curNote !== bNote || curLevel !== bType) {
            this.setSynthStepData(this.activeSynthIdx, s, bType, bNote, true);
          } else {
            this.setSynthStepData(this.activeSynthIdx, s, 0, null, false);
          }
        });

        // Clique direito: alterna rapidamente este passo entre Nota Única (●) e Acorde (◆) mantendo a nota!
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          const syn = this.getActiveSynth();
          const curLevel = syn.rhythmPattern[s] || 0;
          const keepNote =
            curLevel > 0 ? syn.stepNotes[s] : this.synthBrushNoteIdx;
          const nextLevel = curLevel === 2 ? 1 : 2;
          this.setSynthStepData(this.activeSynthIdx, s, nextLevel, keepNote, true);
        });

        container.appendChild(btn);
        this.stepButtons.push(btn);
      }
      this.lastHighlightedStep = -1;
    }

    refreshStepButtonVisual(
      btn,
      stepIndex,
      cols = computeGridCols(
        this.getActiveSynth().baseSteps,
        this.getActiveSynth().rhythmSteps
      )
    ) {
      const curSynth = this.getActiveSynth();
      const val = curSynth.rhythmPattern[stepIndex] || 0;
      const fixedIdx = curSynth.stepNotes[stepIndex];
      const hasFixed =
        val > 0 &&
        fixedIdx !== null &&
        fixedIdx !== undefined &&
        this.scaleNotes[fixedIdx] !== undefined;

      btn.classList.toggle('is-active', val === 1);
      btn.classList.toggle('is-accent', val >= 2);
      btn.classList.toggle('has-fixed-note', hasFixed);

      const numLabel = String(stepIndex + 1).padStart(2, '0');
      const modeSym = val >= 2 ? '◆' : val === 1 ? '●' : '';
      const compactCols = cols >= 16;

      if (hasFixed) {
        const nLabel = this.scaleNotes[fixedIdx].label;
        btn.textContent = compactCols ? nLabel : `${nLabel}${modeSym}`;
        btn.title = `Passo ${numLabel}: ${nLabel} (${val >= 2 ? 'Acorde' : 'Nota Única'})`;
      } else {
        btn.textContent = compactCols ? numLabel : `${numLabel}${modeSym}`;
        btn.title =
          val > 0
            ? `Passo ${numLabel}: AUTO / Melodia (${val >= 2 ? 'Acorde' : 'Nota Única'})`
            : `Passo ${numLabel}: Vazio`;
      }
    }

    setSynthStepData(synthIdx, stepIndex, newLevel, newNoteIdx, playPreview = false) {
      const synth = this.synths[synthIdx];
      synth.rhythmPattern[stepIndex] = newLevel;
      synth.stepNotes[stepIndex] = newLevel > 0 ? newNoteIdx : null;

      if (synthIdx === this.activeSynthIdx && this.stepButtons && this.stepButtons[stepIndex]) {
        const cols = computeGridCols(synth.baseSteps, synth.rhythmSteps);
        this.refreshStepButtonVisual(this.stepButtons[stepIndex], stepIndex, cols);
      }

      // Substitui o alvo pendente deste passo no radar com a nova nota/modo!
      this.targets = this.targets.filter(
        (t) => !(t.synthIdx === synthIdx && t.rhythmStep === stepIndex)
      );

      if (newLevel > 0 && synth.enabled) {
        this.populateRhythmStepsForSynth(synthIdx, stepIndex);
      }

      if (playPreview && newLevel > 0) {
        this.audio.init();
        if (newNoteIdx !== null && this.scaleNotes[newNoteIdx]) {
          const n = this.scaleNotes[newNoteIdx];
          const chordFreqs = this.buildDiatonicChord(n);
          this.audio.playNoteBloom(n.freq, newLevel >= 2, chordFreqs, synth);
        } else {
          this.audio.playUiClick(true);
        }
        this.syncAudioButtonState();
      } else if (newLevel === 0) {
        this.audio.playUiClick(false);
      }

      this.rebuildRadarGrid();
    }

    buildDrumStepGridUI() {
      const container = document.getElementById('drum-step-grid');
      if (!container) return;
      const total = this.drumSteps;
      const cols = computeGridCols(this.drumBaseSteps, total);
      const turn2StartRow =
        this.drumLoopFactor === 2 ? Math.floor(this.drumBaseSteps / cols) : -1;

      container.innerHTML = '';
      container.dataset.steps = String(total);
      container.dataset.cols = String(cols);

      this.drumStepButtons = [];
      for (let s = 0; s < total; s++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'step-pad drum-pad';
        if (this.drumLoopFactor === 2 && s >= this.drumBaseSteps) {
          btn.classList.add('is-turn2');
          if (Math.floor(s / cols) === turn2StartRow) {
            btn.classList.add('is-turn2-first-row');
          }
        }
        btn.dataset.step = String(s);
        this.refreshDrumStepPadVisual(btn, s, cols);

        btn.addEventListener('click', () => {
          const curTrack = this.drumTracks[this.selectedDrumSample];
          const next = curTrack[s] > 0 ? 0 : 1;
          this.setDrumStepValue(s, next);
        });

        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          const curTrack = this.drumTracks[this.selectedDrumSample];
          const next = curTrack[s] === 2 ? 1 : 2;
          this.setDrumStepValue(s, next);
        });

        container.appendChild(btn);
        this.drumStepButtons.push(btn);
      }
      this.lastDrumPlayhead = -1;
    }

    refreshDrumStepPadVisual(
      btn,
      stepIndex,
      cols = computeGridCols(this.drumBaseSteps, this.drumSteps)
    ) {
      const val = this.drumTracks[this.selectedDrumSample][stepIndex] || 0;
      btn.classList.toggle('is-active', val === 1);
      btn.classList.toggle('is-accent', val >= 2);
      const numLabel = String(stepIndex + 1).padStart(2, '0');
      if (cols >= 16) {
        btn.textContent = numLabel;
      } else {
        btn.textContent = val >= 2 ? `${numLabel}◆` : val === 1 ? `${numLabel}●` : numLabel;
      }
    }

    setDrumStepValue(stepIndex, newVal) {
      this.drumTracks[this.selectedDrumSample][stepIndex] = newVal;

      if (this.config.drumStyle !== 'custom') {
        this.config.drumStyle = 'custom';
        const sel = document.getElementById('select-drum-style');
        if (sel) sel.value = 'custom';
      }

      if (this.drumStepButtons && this.drumStepButtons[stepIndex]) {
        const cols = computeGridCols(this.drumBaseSteps, this.drumSteps);
        this.refreshDrumStepPadVisual(this.drumStepButtons[stepIndex], stepIndex, cols);
      }

      this.syncDrumSampleButtonsUI();

      if (newVal > 0) {
        this.audio.init();
        this._fireDrum(this.selectedDrumSample, newVal >= 2 ? 1.15 : 0.9, newVal >= 2);
      } else {
        this.audio.playUiClick(false);
      }
    }

    syncDrumSampleButtonsUI() {
      document.querySelectorAll('.drum-sample-btn').forEach((btn) => {
        const samp = btn.dataset.sample;
        const hasAny = this.drumTracks[samp] && this.drumTracks[samp].some((v) => v > 0);
        btn.classList.toggle('is-selected', samp === this.selectedDrumSample);
        btn.classList.toggle('has-steps', Boolean(hasAny));
      });
    }

    syncDrumSequencerUI() {
      const selectDrumStyle = document.getElementById('select-drum-style');
      if (selectDrumStyle) selectDrumStyle.value = this.config.drumStyle;

      document.querySelectorAll('.drum-size-btn').forEach((btn) => {
        btn.classList.toggle(
          'active',
          parseInt(btn.dataset.drumSteps, 10) === this.drumBaseSteps
        );
      });

      document.querySelectorAll('.drum-loop-btn').forEach((btn) => {
        btn.classList.toggle(
          'active',
          Math.abs(parseFloat(btn.dataset.drumLoop) - this.drumLoopFactor) < 0.01
        );
      });

      this.syncDrumSampleButtonsUI();

      const cols = computeGridCols(this.drumBaseSteps, this.drumSteps);
      if (
        !this.drumStepButtons ||
        this.drumStepButtons.length !== this.drumSteps
      ) {
        this.buildDrumStepGridUI();
      } else {
        for (let s = 0; s < this.drumSteps; s++) {
          this.refreshDrumStepPadVisual(this.drumStepButtons[s], s, cols);
        }
      }
    }

    syncActiveSynthUI() {
      const idx = this.activeSynthIdx;
      const syn = this.synths[idx];

      document.querySelectorAll('.synth-tab-item').forEach((item) => {
        const sIdx = parseInt(item.dataset.synth, 10);
        const sObj = this.synths[sIdx];
        item.classList.toggle('is-selected', sIdx === idx);
        item.classList.toggle('is-disabled', !sObj.enabled);

        const pwrBtn = item.querySelector('.synth-tab-power');
        if (pwrBtn) {
          pwrBtn.textContent = sObj.enabled ? 'ON' : 'OFF';
          pwrBtn.classList.toggle('is-on', sObj.enabled);
        }
      });

      const editorShell = document.getElementById('synth-editor-box');
      if (editorShell) {
        editorShell.dataset.synthIdx = String(idx);
        editorShell.classList.toggle('synth-is-off', !syn.enabled);
      }

      const btnSynthEnable = document.getElementById('btn-synth-enable');
      if (btnSynthEnable) {
        btnSynthEnable.textContent = syn.enabled
          ? `● SYNTH ${idx + 1}: ATIVO`
          : `○ SYNTH ${idx + 1}: DESATIVADO`;
        btnSynthEnable.classList.toggle('is-on', syn.enabled);
      }

      const selectTimbre = document.getElementById('select-timbre');
      if (selectTimbre) selectTimbre.value = syn.timbre;

      const inputSynthVol = document.getElementById('input-synth-vol');
      const valSynthVol = document.getElementById('val-synth-vol');
      if (inputSynthVol && valSynthVol) {
        inputSynthVol.value = String(syn.volume);
        valSynthVol.textContent = `${Math.round(syn.volume * 100)}%`;
      }

      const inputCutoff = document.getElementById('input-cutoff');
      const valCutoff = document.getElementById('val-cutoff');
      if (inputCutoff && valCutoff) {
        inputCutoff.value = String(syn.cutoff);
        valCutoff.textContent = `${Math.round(syn.cutoff * 100)}%`;
      }

      const inputEcho = document.getElementById('input-echo');
      const valEcho = document.getElementById('val-echo');
      if (inputEcho && valEcho) {
        inputEcho.value = String(syn.echoSend);
        valEcho.textContent = `${Math.round((syn.echoSend / 0.85) * 100)}%`;
      }

      document.querySelectorAll('.mode-tab').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mode === syn.spawnMode);
      });

      const rhythmBox = document.getElementById('panel-rhythm-box');
      const randomBox = document.getElementById('panel-random-box');
      if (rhythmBox) rhythmBox.classList.toggle('is-hidden', syn.spawnMode === 'random');
      if (randomBox) randomBox.classList.toggle('is-hidden', syn.spawnMode === 'rhythm');

      document.querySelectorAll('.synth-size-btn').forEach((btn) => {
        btn.classList.toggle('active', parseInt(btn.dataset.steps, 10) === syn.baseSteps);
      });

      document.querySelectorAll('.synth-loop-btn').forEach((btn) => {
        btn.classList.toggle(
          'active',
          Math.abs(parseFloat(btn.dataset.loopFactor) - syn.loopFactor) < 0.01
        );
      });

      const selectRhythm = document.getElementById('select-rhythm');
      if (selectRhythm) selectRhythm.value = syn.rhythmPresetKey;

      const selectMotion = document.getElementById('select-motion');
      if (selectMotion) selectMotion.value = syn.melodyMotion;

      const rateSlider = document.getElementById('input-rate-rad');
      const rateNumber = document.getElementById('input-rate-number');
      if (rateSlider && rateNumber) {
        rateSlider.value = String(Math.min(6.28, syn.meanRadiansPerTarget));
        rateNumber.value = syn.meanRadiansPerTarget.toFixed(2);
        document.querySelectorAll('.preset-btn').forEach((btn) => {
          const pVal = parseFloat(btn.dataset.rad);
          btn.classList.toggle('active', Math.abs(pVal - syn.meanRadiansPerTarget) < 0.03);
        });
      }

      const btnSeed = document.getElementById('btn-seed');
      if (btnSeed) {
        btnSeed.textContent = `+5 NOTAS (S${idx + 1})`;
      }

      this.syncNoteBrushUI();
      this.buildStepGridUI();
      this.rebuildRadarGrid();
    }

    toggleSynthPower(synthIdx) {
      const syn = this.synths[synthIdx];
      if (!syn) return;
      syn.enabled = !syn.enabled;
      this.seedSynthInitialState(synthIdx);
      this.syncActiveSynthUI();
      this.audio.playUiClick(syn.enabled);
    }

    syncSpeedLabel() {
      const speedVal = document.getElementById('val-speed');
      const v = this.config.sweepSpeedRadPerSec;
      const bpm = Math.round((v / TWO_PI) * 60 * 4);
      if (speedVal) {
        speedVal.textContent = `${bpm} BPM (${v.toFixed(2)} rad/s)`;
      }
      this.audio.syncDelayToSweep(v, 4);
    }

    syncAudioButtonState() {
      const btnAudio = document.getElementById('btn-audio');
      if (!btnAudio) return;
      if (!this.audio.enabled) {
        btnAudio.textContent = 'SOM GERAL: OFF';
        btnAudio.classList.remove('is-on');
      } else if (this.audio.isReady()) {
        btnAudio.textContent = 'SOM GERAL: ON';
        btnAudio.classList.add('is-on');
      } else {
        btnAudio.textContent = 'CLIQUE P/ SOM';
        btnAudio.classList.add('is-on');
      }
    }

    _setHudText(key, el, val) {
      if (!el || this.hudCache[key] === val) return;
      this.hudCache[key] = val;
      el.textContent = val;
    }

    updateHUD(dt = 0.016) {
      if (!this.hudElements) return;

      // 1. LEDs da bateria: só toca no classList quando o estado booleano muda!
      if (this.drumSampleBtns) {
        for (let i = 0; i < this.drumSampleBtns.length; i++) {
          const btn = this.drumSampleBtns[i];
          const samp = btn.dataset.sample;
          const isLit = this.drumLedTimers[samp] > 0;
          if (this.drumLedLitState[samp] !== isLit) {
            this.drumLedLitState[samp] = isLit;
            btn.classList.toggle('lit', isLit);
          }
        }
      }

      // 2. Playheads das grades: já só atualizam quando o índice do passo muda
      const curSynth = this.getActiveSynth();
      if (curSynth.spawnMode !== 'random' && this.stepButtons && this.stepButtons.length > 0) {
        const curStep = this.sweptToCurrentStepFloor(
          curSynth.rhythmSteps,
          curSynth.loopFactor
        );
        if (curStep !== this.lastHighlightedStep) {
          if (
            this.lastHighlightedStep >= 0 &&
            this.stepButtons[this.lastHighlightedStep]
          ) {
            this.stepButtons[this.lastHighlightedStep].classList.remove('is-playhead');
          }
          if (this.stepButtons[curStep]) {
            this.stepButtons[curStep].classList.add('is-playhead');
          }
          this.lastHighlightedStep = curStep;
        }
      }

      if (this.drumStepButtons && this.drumStepButtons.length > 0) {
        const curDrumStep = this.sweptToCurrentStepFloor(
          this.drumSteps,
          this.drumLoopFactor
        );
        if (curDrumStep !== this.lastDrumPlayhead) {
          if (
            this.lastDrumPlayhead >= 0 &&
            this.drumStepButtons[this.lastDrumPlayhead]
          ) {
            this.drumStepButtons[this.lastDrumPlayhead].classList.remove('is-playhead');
          }
          if (this.drumStepButtons[curDrumStep]) {
            this.drumStepButtons[curDrumStep].classList.add('is-playhead');
          }
          this.lastDrumPlayhead = curDrumStep;
        }
      }

      // 3. Contadores leves de interface (~10 Hz e apenas quando mudam!)
      this.hudTimer += dt;
      if (this.hudTimer < 0.10) return;
      this.hudTimer = 0;

      if (this.hudElements.gardenCount) {
        const activeArr =
          this.config.themeMode === 'sharks' ? this.aquariumSharks : this.gardenPlants;
        let livingCount = 0;
        for (let i = 0; i < activeArr.length; i++) {
          if (activeArr[i].state === 'living') livingCount++;
        }
        this._setHudText(
          'gardenCount',
          this.hudElements.gardenCount,
          `${livingCount} / ${MAX_HABITAT_ITEMS}`
        );
      }

      const expectedPerTurn = (TWO_PI / curSynth.meanRadiansPerTarget).toFixed(1);
      this._setHudText(
        'expected',
        this.hudElements.expectedPerTurn,
        `~${expectedPerTurn} alvos / volta (2π)`
      );
    }

    bindUI() {
      this.hudElements = {
        expectedPerTurn: document.getElementById('expected-per-turn'),
        radarHint: document.getElementById('radar-hint'),
        gardenCount: document.getElementById('garden-count'),
      };

      const unlockHandler = () => {
        if (this.audio.enabled && !this.audio.isReady()) {
          this.audio.unlockOnGesture();
          this.warmActiveSynths();
          this.syncSpeedLabel();
          setTimeout(() => {
            this.warmActiveSynths();
            this.syncAudioButtonState();
          }, 60);
        }
      };
      window.addEventListener('pointerdown', unlockHandler, { passive: true });
      window.addEventListener('keydown', unlockHandler, { passive: true });

      document.querySelectorAll('.theme-switch-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const chosen = btn.dataset.theme;
          if (chosen === this.config.themeMode) return;
          this.config.themeMode = chosen;
          this.syncThemeUI();
          this.audio.playUiClick(true);
        });
      });

      // IntersectionObserver: pausa apenas a renderização dos Canvases quando saem da tela no scroll mobile!
      if ('IntersectionObserver' in window) {
        const viewportPanel = document.querySelector('.radar-viewport-panel');
        if (viewportPanel) {
          const io = new IntersectionObserver(
            (entries) => {
              if (entries[0]) {
                this.isViewportVisible = entries[0].isIntersecting;
              }
            },
            { threshold: 0.02 }
          );
          io.observe(viewportPanel);
        }
      }

      // Escala Global
      const selectRoot = document.getElementById('select-root');
      NOTE_NAMES_PT.forEach((n, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = n.label;
        if (idx === this.config.rootSemitone) opt.selected = true;
        selectRoot.appendChild(opt);
      });

      const selectScale = document.getElementById('select-scale');
      Object.entries(MUSICAL_SCALES).forEach(([key, def]) => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = def.name;
        if (key === this.config.scaleKey) opt.selected = true;
        selectScale.appendChild(opt);
      });

      const selectBaseOctave = document.getElementById('select-base-octave');
      const selectOctaves = document.getElementById('select-octaves');

      selectRoot.addEventListener('change', (e) => {
        this.config.rootSemitone = parseInt(e.target.value, 10) || 0;
        this.rebuildScaleOrbits(true);
        this.audio.playScalePreview(this.scaleNotes);
        this.syncAudioButtonState();
      });

      selectScale.addEventListener('change', (e) => {
        this.config.scaleKey = e.target.value;
        this.rebuildScaleOrbits(true);
        this.audio.playScalePreview(this.scaleNotes);
        this.syncAudioButtonState();
      });

      selectBaseOctave.addEventListener('change', (e) => {
        this.config.baseOctave = parseInt(e.target.value, 10) || 3;
        this.clampScaleOctaveBounds();
        this.rebuildScaleOrbits(true);
        this.audio.playScalePreview(this.scaleNotes);
        this.syncAudioButtonState();
      });

      selectOctaves.addEventListener('change', (e) => {
        this.config.octaves = parseInt(e.target.value, 10) || 2;
        this.clampScaleOctaveBounds();
        this.rebuildScaleOrbits(true);
        this.audio.playUiClick(true);
      });

      this.syncScaleOctaveSelectorsUI();

      // 3 Abas de Synth
      document.querySelectorAll('.synth-tab-select').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.synthSelect, 10);
          if (idx === this.activeSynthIdx) return;
          this.activeSynthIdx = idx;
          this.syncActiveSynthUI();
          this.audio.playUiClick(true);
        });
      });

      document.querySelectorAll('.synth-tab-power').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = parseInt(btn.dataset.synthPower, 10);
          this.toggleSynthPower(idx);
        });
      });

      const btnSynthEnable = document.getElementById('btn-synth-enable');
      btnSynthEnable.addEventListener('click', () => {
        this.toggleSynthPower(this.activeSynthIdx);
      });

      const btnSynthClear = document.getElementById('btn-synth-clear');
      btnSynthClear.addEventListener('click', () => {
        const syn = this.getActiveSynth();
        syn.rhythmPattern.fill(0);
        syn.stepNotes.fill(null);
        this.targets = this.targets.filter((t) => t.synthIdx !== this.activeSynthIdx);
        this.syncActiveSynthUI();
        this.audio.playUiClick(false);
      });

      btnSynthClear.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.synths.forEach((syn) => {
          syn.rhythmPattern.fill(0);
          syn.stepNotes.fill(null);
        });
        this.targets = [];
        this.syncActiveSynthUI();
        this.audio.playUiClick(false);
      });

      // Seletor Nota Única (●) vs Acorde (◆) e botão Reset Notas -> AUTO
      document.querySelectorAll('.brush-type-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.synthBrushType = parseInt(btn.dataset.brushType, 10) || 1;
          this.syncNoteBrushUI();

          // Se já tiver uma nota da escala selecionada no pincel, pré-escuta no novo modo (Nota vs Acorde)!
          if (this.synthBrushNoteIdx !== null && this.scaleNotes[this.synthBrushNoteIdx]) {
            this.audio.init();
            const n = this.scaleNotes[this.synthBrushNoteIdx];
            const chordFreqs = this.buildDiatonicChord(n);
            this.audio.playNoteBloom(
              n.freq,
              this.synthBrushType >= 2,
              chordFreqs,
              this.getActiveSynth()
            );
            this.syncAudioButtonState();
          } else {
            this.audio.playUiClick(true);
          }
        });
      });

      const btnResetAutoNotes = document.getElementById('btn-reset-step-notes');
      btnResetAutoNotes.addEventListener('click', () => {
        const syn = this.getActiveSynth();
        syn.stepNotes.fill(null);
        this.synthBrushNoteIdx = null;
        this.targets = this.targets.filter(
          (t) => !(t.synthIdx === this.activeSynthIdx && t.rhythmStep !== null)
        );
        this.populateRhythmStepsForSynth(this.activeSynthIdx);
        this.syncActiveSynthUI();
        this.audio.playUiClick(false);
      });

      // Tamanho do Compasso (4, 8, 16, 32) e Tamanho Angular do Loop (π, 2π, 4π) de cada Synth
      document.querySelectorAll('.synth-size-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const newSteps = parseInt(btn.dataset.steps, 10);
          this.setSynthCompassoSteps(this.activeSynthIdx, newSteps);
        });
      });

      document.querySelectorAll('.synth-loop-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const newFactor = parseFloat(btn.dataset.loopFactor);
          this.setSynthLoopFactor(this.activeSynthIdx, newFactor);
        });
      });

      // Timbres & Presets Rítmicos
      const selectTimbre = document.getElementById('select-timbre');
      selectTimbre.innerHTML = '';
      TIMBRE_GROUPS.forEach((grp) => {
        const optGroup = document.createElement('optgroup');
        optGroup.label = grp.group;
        grp.items.forEach((item) => {
          const opt = document.createElement('option');
          opt.value = item.id;
          opt.textContent = item.name;
          optGroup.appendChild(opt);
        });
        selectTimbre.appendChild(optGroup);
      });

      const selectRhythm = document.getElementById('select-rhythm');
      Object.entries(RHYTHM_PRESETS).forEach(([key, def]) => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = def.name;
        selectRhythm.appendChild(opt);
      });

      const selectMotion = document.getElementById('select-motion');
      const inputSynthVol = document.getElementById('input-synth-vol');
      const valSynthVol = document.getElementById('val-synth-vol');
      const inputCutoff = document.getElementById('input-cutoff');
      const valCutoff = document.getElementById('val-cutoff');
      const inputEcho = document.getElementById('input-echo');
      const valEcho = document.getElementById('val-echo');

      selectTimbre.addEventListener('change', (e) => {
        const syn = this.getActiveSynth();
        const timbreId = e.target.value;
        const meta = getTimbreMeta(timbreId);
        syn.timbre = timbreId;
        syn.echoSend = meta.defaultEcho;

        this.audio.init();
        this.audio.warmSynthPatch(syn);
        this.syncActiveSynthUI();

        const midIdx = Math.floor(this.scaleNotes.length / 2);
        const midNote =
          this.scaleNotes.length > 0
            ? this.scaleNotes[midIdx]
            : { freq: 261.63, midi: 60, degreeIdx: 0 };
        const chord = this.buildDiatonicChord(midNote);
        this.audio.playNoteBloom(
          midNote.freq,
          this.synthBrushType >= 2,
          chord,
          syn
        );
        this.syncAudioButtonState();
      });

      inputSynthVol.addEventListener('input', (e) => {
        const syn = this.getActiveSynth();
        syn.volume = parseFloat(e.target.value);
        valSynthVol.textContent = `${Math.round(syn.volume * 100)}%`;
      });

      inputCutoff.addEventListener('input', (e) => {
        const syn = this.getActiveSynth();
        syn.cutoff = parseFloat(e.target.value);
        valCutoff.textContent = `${Math.round(syn.cutoff * 100)}%`;
      });

      inputCutoff.addEventListener('change', () => {
        this.audio.warmSynthPatch(this.getActiveSynth());
      });

      inputEcho.addEventListener('input', (e) => {
        const syn = this.getActiveSynth();
        syn.echoSend = parseFloat(e.target.value);
        valEcho.textContent = `${Math.round((syn.echoSend / 0.85) * 100)}%`;
      });

      document.querySelectorAll('.mode-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          const syn = this.getActiveSynth();
          const newMode = tab.dataset.mode;
          if (newMode === syn.spawnMode) return;
          syn.spawnMode = newMode;
          this.seedSynthInitialState(this.activeSynthIdx);
          this.syncActiveSynthUI();
          if (this.activeSynthIdx === 0 && this.config.drumStyle === 'follow') {
            this.applyDrumPreset('follow', true);
          }
          this.audio.playUiClick(true);
        });
      });

      selectRhythm.addEventListener('change', (e) => {
        const syn = this.getActiveSynth();
        const key = e.target.value;
        const preset = RHYTHM_PRESETS[key];
        if (!preset) return;
        syn.rhythmPresetKey = key;
        const oneTurn = adaptPatternToLength(preset.pattern, syn.baseSteps);
        syn.rhythmPattern = resizeArrayByLoopLength(oneTurn, syn.rhythmSteps, 0);
        syn.stepNotes = new Array(syn.rhythmSteps).fill(null);

        this.targets = this.targets.filter(
          (t) => !(t.synthIdx === this.activeSynthIdx && t.rhythmStep !== null)
        );
        this.populateRhythmStepsForSynth(this.activeSynthIdx);
        this.syncActiveSynthUI();

        if (this.activeSynthIdx === 0 && this.config.drumStyle === 'follow') {
          this.applyDrumPreset('follow', true);
        }
        this.audio.playUiClick(true);
      });

      selectMotion.addEventListener('change', (e) => {
        const syn = this.getActiveSynth();
        syn.melodyMotion = e.target.value;
        syn.arpCursor = 0;
        syn.arpDirection = 1;
        // Re-sorteia apenas os passos que estão em AUTO (sem nota fixa)!
        if (syn.spawnMode !== 'random' && syn.enabled) {
          this.targets = this.targets.filter(
            (t) =>
              !(
                t.synthIdx === this.activeSynthIdx &&
                t.rhythmStep !== null &&
                syn.stepNotes[t.rhythmStep] === null
              )
          );
          this.populateRhythmStepsForSynth(this.activeSynthIdx);
        }
        this.audio.playUiClick(true);
      });

      // Taxa X radianos por Synth
      const rateSlider = document.getElementById('input-rate-rad');
      const rateNumber = document.getElementById('input-rate-number');

      const syncSynthRate = (val) => {
        const parsed = parseFloat(val);
        if (Number.isNaN(parsed)) return;
        const clamped = Math.min(12.56, Math.max(0.08, parsed));
        const syn = this.getActiveSynth();
        syn.meanRadiansPerTarget = clamped;
        rateSlider.value = String(Math.min(6.28, clamped));
        rateNumber.value = clamped.toFixed(2);
        document.querySelectorAll('.preset-btn').forEach((btn) => {
          const pVal = parseFloat(btn.dataset.rad);
          btn.classList.toggle('active', Math.abs(pVal - syn.meanRadiansPerTarget) < 0.03);
        });
      };

      rateSlider.addEventListener('input', (e) => syncSynthRate(e.target.value));
      rateNumber.addEventListener('change', (e) => syncSynthRate(e.target.value));

      document.querySelectorAll('.preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playUiClick(true);
          syncSynthRate(btn.dataset.rad);
        });
      });

      // Drum Machine
      const btnDrumToggle = document.getElementById('btn-drum-toggle');
      const selectDrumKit = document.getElementById('select-drum-kit');
      const selectDrumStyle = document.getElementById('select-drum-style');
      const inputDrumVol = document.getElementById('input-drum-vol');
      const valDrumVol = document.getElementById('val-drum-vol');
      const btnDrumClearTrack = document.getElementById('btn-drum-clear-track');

      this.drumSampleBtns = Array.from(document.querySelectorAll('.drum-sample-btn'));
      this.drumSampleBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const samp = btn.dataset.sample;
          this.selectedDrumSample = samp;
          this.syncDrumSequencerUI();
          this.audio.init();
          this._fireDrum(samp, 0.85, false);
          this.syncAudioButtonState();
        });
      });

      document.querySelectorAll('.drum-size-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const newSteps = parseInt(btn.dataset.drumSteps, 10);
          this.setDrumCompassoSteps(newSteps);
          this.audio.playUiClick(true);
        });
      });

      document.querySelectorAll('.drum-loop-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const newFactor = parseFloat(btn.dataset.drumLoop);
          this.setDrumLoopFactor(newFactor);
          this.audio.playUiClick(true);
        });
      });

      btnDrumClearTrack.addEventListener('click', () => {
        this.drumTracks[this.selectedDrumSample].fill(0);
        this.config.drumStyle = 'custom';
        this.syncDrumSequencerUI();
        this.audio.playUiClick(false);
      });

      btnDrumClearTrack.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        DRUM_SAMPLES.forEach((samp) => this.drumTracks[samp].fill(0));
        this.config.drumStyle = 'custom';
        this.syncDrumSequencerUI();
        this.audio.playUiClick(false);
      });

      btnDrumToggle.addEventListener('click', () => {
        this.audio.drumEnabled = !this.audio.drumEnabled;
        this.audio.init();
        btnDrumToggle.textContent = this.audio.drumEnabled ? 'BATERIA: ON' : 'BATERIA: OFF';
        btnDrumToggle.classList.toggle('is-on', this.audio.drumEnabled);
        if (this.audio.drumEnabled) {
          this._fireDrum('kick', 0.9);
        }
        this.syncAudioButtonState();
      });

      selectDrumKit.addEventListener('change', (e) => {
        this.audio.drumKit = e.target.value;
        this.audio.init();
        this._fireDrum('kick', 0.9);
        setTimeout(() => this._fireDrum('clap', 0.8), 110);
        setTimeout(() => this._fireDrum('oh', 0.8), 220);
        this.syncAudioButtonState();
      });

      selectDrumStyle.addEventListener('change', (e) => {
        this.applyDrumPreset(e.target.value, true);
        this.audio.playUiClick(true);
      });

      inputDrumVol.addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        this.audio.setDrumVolume(v);
        valDrumVol.textContent = `${Math.round(v * 100)}%`;
      });

      // Sistema Global
      const speedSlider = document.getElementById('input-speed');

      speedSlider.addEventListener('input', (e) => {
        this.config.sweepSpeedRadPerSec = parseFloat(e.target.value);
        this.syncSpeedLabel();
      });

      const btnAudio = document.getElementById('btn-audio');
      btnAudio.addEventListener('click', () => {
        if (this.audio.enabled && !this.audio.isReady()) {
          this.audio.init();
          this.warmActiveSynths();
          this.audio.playUiClick(true);
        } else {
          this.audio.toggle();
          if (this.audio.enabled) this.warmActiveSynths();
        }
        this.syncAudioButtonState();
      });

      const btnPause = document.getElementById('btn-pause');
      btnPause.addEventListener('click', () => {
        this.config.paused = !this.config.paused;
        this.audio.playUiClick(!this.config.paused);
        btnPause.textContent = this.config.paused ? 'RETOMAR VARREDURA' : 'PAUSAR RADAR';
        btnPause.classList.toggle('is-paused', this.config.paused);
      });

      const btnDither = document.getElementById('btn-dither');
      btnDither.addEventListener('click', () => {
        this.config.ditherEnabled = !this.config.ditherEnabled;
        this.audio.playUiClick(this.config.ditherEnabled);
        btnDither.textContent = this.config.ditherEnabled
          ? 'DITHER BAYER: ON'
          : 'DITHER BAYER: OFF';
        btnDither.classList.toggle('is-on', this.config.ditherEnabled);
      });

      const btnStealth = document.getElementById('btn-stealth');
      btnStealth.addEventListener('click', () => {
        this.config.stealthTargets = !this.config.stealthTargets;
        this.audio.playUiClick(this.config.stealthTargets);
        btnStealth.textContent = this.config.stealthTargets
          ? 'BOLINHAS: FURTIVAS'
          : 'BOLINHAS: VISÍVEIS';
        btnStealth.classList.toggle('is-on', !this.config.stealthTargets);
      });

      const btnBurst = document.getElementById('btn-seed');
      btnBurst.addEventListener('click', () => {
        const syn = this.getActiveSynth();
        if (!syn.enabled) {
          syn.enabled = true;
          this.seedSynthInitialState(this.activeSynthIdx);
          this.syncActiveSynthUI();
        }
        this.audio.playUiClick(true);
        for (let i = 0; i < 5; i++) {
          this.spawnRandomTargetForSynth(this.activeSynthIdx, null);
        }
      });

      const btnClear = document.getElementById('btn-clear');
      btnClear.addEventListener('click', () => {
        this.audio.playUiClick(false);
        this.targets = [];
        this.flowers = [];
        this.particles = [];
        this.gardenPlants.forEach((p) => {
          if (p.state === 'living') {
            p.state = 'fading';
            p.fadeAge = 0;
          }
        });
        this.aquariumSharks.forEach((s) => {
          if (s.state === 'living') {
            s.state = 'fading';
            s.fadeAge = 0;
          }
        });
        this.synths.forEach((syn) => {
          if (syn.spawnMode !== 'random') {
            syn.rhythmPattern.fill(0);
            syn.stepNotes.fill(null);
          }
        });
        DRUM_SAMPLES.forEach((samp) => this.drumTracks[samp].fill(0));
        this.config.drumStyle = 'custom';
        this.syncActiveSynthUI();
        this.syncDrumSequencerUI();
      });

      const getCanvasCoords = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = CANVAS_SIZE / rect.width;
        const scaleY = CANVAS_SIZE / rect.height;
        return {
          cx: (e.clientX - rect.left) * scaleX,
          cy: (e.clientY - rect.top) * scaleY,
        };
      };

      this.canvas.addEventListener('pointermove', (e) => {
        const { cx, cy } = getCanvasCoords(e);
        const dx = cx - CENTER;
        const dy = cy - CENTER;
        const dist = Math.hypot(dx, dy);

        if (dist <= RADAR_RADIUS - 2 && dist >= 6) {
          let angle = Math.atan2(dy, dx);
          if (angle < 0) angle += TWO_PI;

          const curSynth = this.getActiveSynth();
          let snappedAngle;
          let stepInfo = '';
          if (curSynth.spawnMode === 'rhythm') {
            const snapped = this.snapAngleToSynthStep(angle, curSynth);
            snappedAngle = snapped.snappedAngle;
            angle = snappedAngle;
            stepInfo = ` • PASSO ${String(snapped.sIdx + 1).padStart(2, '0')}`;
          }

          const snapped = this.quantizeRadiusToScale(dist);
          this.hoverOrbit = {
            r: snapped.r,
            label: snapped.label,
            freq: snapped.freq,
            snappedAngle,
            x: CENTER + Math.cos(angle) * snapped.r,
            y: CENTER + Math.sin(angle) * snapped.r,
          };
          if (this.hudElements.radarHint) {
            const mText = this.synthBrushType >= 2 ? 'ACORDE ◆' : 'NOTA ●';
            this.hudElements.radarHint.textContent = `[S${this.activeSynthIdx + 1}] ${
              snapped.label
            } (${mText})${stepInfo} — CLIQUE P/ PLANTAR`;
          }
        } else {
          this.hoverOrbit = null;
          if (this.hudElements.radarHint) {
            this.hudElements.radarHint.textContent =
              'PASSE O MOUSE OU CLIQUE NO RADAR PARA PLANTAR NOTAS!';
          }
        }
      });

      this.canvas.addEventListener('pointerleave', () => {
        this.hoverOrbit = null;
        if (this.hudElements.radarHint) {
          this.hudElements.radarHint.textContent =
            'PASSE O MOUSE OU CLIQUE NO RADAR PARA PLANTAR NOTAS!';
        }
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        const { cx, cy } = getCanvasCoords(e);
        const dist = Math.hypot(cx - CENTER, cy - CENTER);
        if (dist <= RADAR_RADIUS - 2) {
          this.audio.unlockOnGesture();
          const curSynth = this.getActiveSynth();
          if (!curSynth.enabled) {
            curSynth.enabled = true;
            this.syncActiveSynthUI();
          }
          this.spawnRandomTargetForSynth(this.activeSynthIdx, { x: cx, y: cy });
          this.syncAudioButtonState();
        }
      });

      this.buildNotePickerBarUI();
      this.buildDrumStepGridUI();
      this.syncActiveSynthUI();
      this.syncDrumSequencerUI();
      this.syncSpeedLabel();
      this.syncThemeUI();
      this.updateScaleSummaryUI();
      this.syncAudioButtonState();
    }

    loop(timestamp) {
      const dt = this.stepSimulation();

      const shouldRender =
        !document.hidden &&
        this.isViewportVisible &&
        timestamp - this.lastRenderTimestamp >= this.minRenderIntervalMs;

      if (shouldRender) {
        this.lastRenderTimestamp = timestamp;
        this.renderHabitat();
        this.renderBackgroundAndSweep();
        this.renderHoverOrbitGuide();
        this.renderTargets();
        this.renderDetectedEntities();
        this.renderParticles();
        this.renderSweepBeamAndHub();
      }

      if (!document.hidden && dt > 0) {
        this.updateHUD(dt);
      }

      requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new RadarEngine();
  });
})();
