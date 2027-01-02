// ============================================================================
// Balinha Board — Notas por Passo na Escala (Nota Única / Acorde / Auto)
// ============================================================================
(function () {
  const NS = window.PinkRadar;
  const {
    BAYER_4X4,
    FLOWER_PALETTES,
    SHARK_PALETTES,
    CANDY_PALETTES,
    WORM_PALETTES,
    BUD_SPRITE,
    FIN_SPRITE,
    CANDY_POP_SPRITE,
    WORM_PEEK_SPRITE,
    FLOWER_TEMPLATES,
    SHARK_TEMPLATES,
    CANDY_TEMPLATES,
    WORM_TEMPLATES,
    drawPixelSprite,
    drawGardenPlant,
    drawAquariumShark,
    drawJarCandy,
    drawSoilWorm,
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
  const AUDIO_LOOKAHEAD_SEC = 0.20;        // Janela de 200ms c/ relógio PLL p/ zero atraso no Android!
  const AUDIO_SAFETY_FLOOR_SEC = 0.005;    // Margem mínima de 5ms à frente do ponteiro da thread de áudio
  const MIN_LIVE_SCENES = 4;
  const MAX_LIVE_SCENES = 12;
  const MIN_SYNTHS = 4;
  const MAX_SYNTHS = 12;
  const MAX_RECORDING_SECONDS = 300; // Limite seguro de 5 minutos (~5-6 MB) no celular/PC
  const LIVE_SET_STORAGE_KEY = 'balinha_board_liveset_v6';

  function utf8ToBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    let out = btoa(bin).split('+').join('-').split('/').join('_');
    while (out.endsWith('=')) {
      out = out.slice(0, -1);
    }
    return out;
  }

  function base64UrlToUtf8(b64url) {
    let b64 = b64url.split('-').join('+').split('_').join('/');
    while (b64.length % 4 !== 0) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  const MIN_RENDER_INTERVAL_MS = 1000 / 60 - 1.5; // VSync liso em 60Hz (só limita telas de 120Hz)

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
    {
      name: 'SYNTH 4',
      tag: 'S4',
      halo: '#8a4b14',
      outer: '#ff9f43',
      fill: '#ffd8ad',
      fillDim: '#ffb86c',
      rootFill: '#fff0db',
    },
    {
      name: 'SYNTH 5',
      tag: 'S5',
      halo: '#4b2380',
      outer: '#b56eff',
      fill: '#e3c7ff',
      fillDim: '#c78cff',
      rootFill: '#f5ebff',
    },
    {
      name: 'SYNTH 6',
      tag: 'S6',
      halo: '#801f33',
      outer: '#ff5e78',
      fill: '#ffc2cc',
      fillDim: '#ff8599',
      rootFill: '#ffe6ea',
    },
    {
      name: 'SYNTH 7',
      tag: 'S7',
      halo: '#476b12',
      outer: '#a8e838',
      fill: '#dcff9e',
      fillDim: '#bfff5e',
      rootFill: '#f2ffd9',
    },
    {
      name: 'SYNTH 8',
      tag: 'S8',
      halo: '#14666b',
      outer: '#5ce1e6',
      fill: '#bdf9fc',
      fillDim: '#80edf2',
      rootFill: '#e8feff',
    },
    {
      name: 'SYNTH 9',
      tag: 'S9',
      halo: '#755911',
      outer: '#ffd166',
      fill: '#fff0bd',
      fillDim: '#ffe08a',
      rootFill: '#fffae6',
    },
    {
      name: 'SYNTH 10',
      tag: 'S10',
      halo: '#7a1962',
      outer: '#ff66d9',
      fill: '#ffc2f0',
      fillDim: '#ff8ce3',
      rootFill: '#ffe8fa',
    },
    {
      name: 'SYNTH 11',
      tag: 'S11',
      halo: '#6e2e14',
      outer: '#ff7f50',
      fill: '#ffcbb8',
      fillDim: '#ff9e7a',
      rootFill: '#ffece6',
    },
    {
      name: 'SYNTH 12',
      tag: 'S12',
      halo: '#244780',
      outer: '#6699ff',
      fill: '#c2d6ff',
      fillDim: '#8cb3ff',
      rootFill: '#ebf0ff',
    },
  ];

  const CUSTOM_PALETTES = {
    default: {
      id: 'default',
      name: 'Padrão',
      accent: null,
      contrastText: null,
      panelBg: null,
      insetBg: null,
      borderDim: null,
      stepBg: null,
    },
    berry: {
      id: 'berry',
      name: 'Framboesa',
      accent: '#ff4da6',
      contrastText: '#081f1a',
      panelBg: '#26081a',
      insetBg: '#190511',
      borderDim: '#6e194b',
      stepBg: '#7a1953',
    },
    cyber: {
      id: 'cyber',
      name: 'Ciano',
      accent: '#38ccff',
      contrastText: '#26090e',
      panelBg: '#081d2b',
      insetBg: '#05131c',
      borderDim: '#1b5375',
      stepBg: '#12547d',
    },
    mint: {
      id: 'mint',
      name: 'Menta',
      accent: '#52f2a8',
      contrastText: '#240718',
      panelBg: '#082419',
      insetBg: '#051710',
      borderDim: '#195e42',
      stepBg: '#126342',
    },
    sunset: {
      id: 'sunset',
      name: 'Solar',
      accent: '#ff9f43',
      contrastText: '#0a1630',
      panelBg: '#261407',
      insetBg: '#1a0d04',
      borderDim: '#733e13',
      stepBg: '#854612',
    },
    violet: {
      id: 'violet',
      name: 'Ametista',
      accent: '#b56eff',
      contrastText: '#142107',
      panelBg: '#1b0b2b',
      insetBg: '#12071c',
      borderDim: '#522482',
      stepBg: '#5a2394',
    },
  };

  const THEME_DEFAULT_VISUAL = {
    flowers: {
      outer: '#ff4da6',
      inner: '#ffb3df',
      halo: '#6e1953',
      contrastText: '#081f1a',
      fill: 'rgba(255, 77, 166, 0.25)',
      rootFill: '#ffeaf6',
    },
    candies: {
      outer: '#ffd580',
      inner: '#ffe6b3',
      halo: '#543f35',
      contrastText: '#160d2e',
      fill: 'rgba(255, 213, 128, 0.25)',
      rootFill: '#fff6e8',
    },
    sharks: {
      outer: '#3db8f5',
      inner: '#a8dfff',
      halo: '#1c4c78',
      contrastText: '#260b08',
      fill: 'rgba(61, 184, 245, 0.25)',
      rootFill: '#e8f6ff',
    },
    worms: {
      outer: '#f08080',
      inner: '#ffc4c4',
      halo: '#4f2e35',
      contrastText: '#08211e',
      fill: 'rgba(240, 128, 128, 0.25)',
      rootFill: '#fff2f2',
    },
  };

  // Nos presets dos Synths: 0 = silêncio, 1 = Nota Única (●), 2 = Acorde na Escala (◆)
  // Quando "semitones" é definido, cada passo ativo já vem preenchido com uma nota fixa da escala!
  const RHYTHM_PRESETS = {
    // --- MELODIAS & PROGRESSÕES PRONTAS (NOTAS FIXAS DE EXEMPLO) ---
    mel_house_prog: {
      group: 'Melodias & Progressões Prontas (Notas Fixas)',
      name: '★ Progressão House 90s (Acordes I-VI-III-VII)',
      pattern:   [2, 0, 0, 1, 0, 0, 2, 0, 2, 0, 0, 1, 0, 1, 2, 0],
      semitones: [0, null, null, 0, null, null, 8, null, 3, null, null, 3, null, 7, 10, null],
    },
    mel_kawaii_hook: {
      group: 'Melodias & Progressões Prontas (Notas Fixas)',
      name: '★ Tema Kawaii / Balinha (Melodia Doce)',
      pattern:   [1, 0, 1, 1, 0, 1, 2, 0, 1, 0, 1, 1, 2, 0, 1, 0],
      semitones: [12, null, 15, 19, null, 17, 15, null, 12, null, 10, 12, 19, null, 15, null],
    },
    mel_acid_hypno: {
      group: 'Melodias & Progressões Prontas (Notas Fixas)',
      name: '★ Riff Acid 303 Hipnótico (Oitavado)',
      pattern:   [1, 1, 0, 1, 2, 0, 1, 1, 1, 0, 1, 1, 2, 1, 0, 1],
      semitones: [0, 0, null, 12, 10, null, 7, 0, 0, null, 12, 15, 12, 10, null, 7],
    },
    mel_ukg_chords: {
      group: 'Melodias & Progressões Prontas (Notas Fixas)',
      name: '★ Deep Garage / 2-Step Soul (Acordes)',
      pattern:   [2, 0, 0, 2, 0, 1, 0, 2, 0, 0, 2, 0, 1, 0, 1, 0],
      semitones: [0, null, null, 5, null, 12, null, 7, null, null, 3, null, 10, null, 7, null],
    },
    mel_walking_funk: {
      group: 'Melodias & Progressões Prontas (Notas Fixas)',
      name: '★ Baixo Funk / Synth-Pop (Groove Fixo)',
      pattern:   [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 2, 0, 1, 1],
      semitones: [0, null, 12, null, 7, null, 5, 7, 0, null, 12, null, 10, null, 7, 5],
    },
    mel_trance_gate: {
      group: 'Melodias & Progressões Prontas (Notas Fixas)',
      name: '★ Hino Rave / Trance Arpejado',
      pattern:   [2, 1, 1, 1, 1, 1, 2, 1, 2, 1, 1, 1, 2, 1, 1, 1],
      semitones: [0, 7, 12, 15, 12, 7, 8, 12, 3, 7, 10, 15, 10, 7, 5, 3],
    },
    mel_dub_echo: {
      group: 'Melodias & Progressões Prontas (Notas Fixas)',
      name: '★ Stabs Dub / Tape Echo (Contratempo)',
      pattern:   [0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 1, 2, 0],
      semitones: [null, null, 0, null, null, null, 5, null, null, null, 0, null, null, 12, 7, null],
    },
    mel_arcade_boss: {
      group: 'Melodias & Progressões Prontas (Notas Fixas)',
      name: '★ Fase 16-Bit / Boss Battle',
      pattern:   [2, 0, 1, 1, 1, 0, 1, 1, 2, 0, 1, 1, 2, 0, 2, 0],
      semitones: [0, null, 0, 3, 5, null, 7, 10, 12, null, 10, 7, 8, null, 7, null],
    },

    // --- PADRÕES RÍTMICOS PUROS (NOTAS EM AUTO / MELODIA DAS BATIDAS) ---
    house_piano_90s: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Piano House 90s (Ritmo AUTO)',
      pattern: [2, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 1, 2, 0, 1, 0],
    },
    uk_garage_2step: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'UK Garage / 2-Step Organ',
      pattern: [1, 0, 0, 1, 0, 1, 0, 2, 0, 0, 1, 0, 1, 0, 0, 1],
    },
    baiao_16: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Baião / Tresillo (3-3-2)',
      pattern: [2, 0, 0, 1, 0, 0, 1, 0, 2, 0, 0, 1, 0, 0, 1, 0],
    },
    pulso_4: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Pulso 4/4 (Techno / Dub)',
      pattern: [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],
    },
    acid_line: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Linha Acid 303 (Sincopada)',
      pattern: [1, 1, 0, 1, 2, 0, 1, 1, 0, 1, 1, 0, 1, 0, 2, 1],
    },
    dub_offbeat: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Dub Skank / Offbeat',
      pattern: [0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 1, 2, 0],
    },
    colcheias_8: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Colcheias Regulares (8/8)',
      pattern: [2, 0, 1, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 0],
    },
    bossa_clave: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Bossa / Clave (5 em 16)',
      pattern: [2, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 2, 0, 0, 0],
    },
    samba_16: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Samba Sincopado',
      pattern: [2, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0],
    },
    euclid_5_8: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Euclidiano 5/8 (Cinquillo)',
      pattern: [2, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    },
    galope_rpg: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
      name: 'Galope 16-Bit (Batalha RPG)',
      pattern: [2, 0, 1, 1, 1, 0, 1, 1, 2, 0, 1, 1, 1, 0, 1, 1],
    },
    semicolcheias_16: {
      group: 'Padrões Rítmicos (Notas em AUTO)',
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
    jungle_amen: {
      kick:  [2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 2, 0, 0, 1, 0, 1, 0, 0, 2, 0, 0, 1],
      clap:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ch:    [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0],
      oh:    [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1],
      rim:   [0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0],
    },
    synthwave_80s: {
      kick:  [2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
      clap:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      ch:    [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      oh:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      rim:   [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
    },
    baile_funk: {
      kick:  [2, 0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0],
      clap:  [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ch:    [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      oh:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      rim:   [1, 0, 0, 2, 0, 1, 2, 0, 0, 1, 0, 2, 0, 0, 2, 0],
    },
    reggaeton_dembow: {
      kick:  [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 2, 0, 0, 1, 0],
      clap:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      ch:    [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
      oh:    [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
      rim:   [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0],
    },
    breakbeat_90s: {
      kick:  [2, 0, 0, 1, 0, 0, 0, 0, 0, 0, 2, 0, 0, 1, 0, 0],
      snare: [0, 0, 0, 0, 2, 0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0],
      clap:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ch:    [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
      oh:    [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
      rim:   [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0],
    },
    afro_tribal: {
      kick:  [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      clap:  [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      ch:    [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0],
      oh:    [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      rim:   [0, 0, 0, 2, 0, 0, 1, 0, 0, 2, 0, 0, 2, 0, 0, 1],
    },
    lofi_boombap: {
      kick:  [2, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
      clap:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ch:    [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
      oh:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      rim:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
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

  function buildRadarThemePalette(cfg) {
    return {
      phosphor: cfg.phosphor.map(hexToAbgr),
      outside: hexToAbgr(cfg.outside),
      bezelDark: hexToAbgr(cfg.bezelDark),
      bezelMid: hexToAbgr(cfg.bezelMid),
      bezelLight: hexToAbgr(cfg.bezelLight),
      grid: hexToAbgr(cfg.grid),
      gridBright: hexToAbgr(cfg.gridBright),
      gridLit: hexToAbgr(cfg.gridLit),
      beamGlow: cfg.beamGlow,
      beamCore: cfg.beamCore,
      orbitDot: cfg.orbitDot,
      cardinalTick: cfg.cardinalTick,
      kickRing: cfg.kickRing,
      hubBase: cfg.hubBase,
      hubCenter: cfg.hubCenter,
      metaTheme: cfg.metaTheme,
    };
  }

  const RADAR_THEME_PALETTES = {
    candies: buildRadarThemePalette({
      phosphor: ['#1a1412', '#281f1b', '#42322b', '#6b4f41', '#9c755c', '#d6a97c', '#ffd580'],
      outside: '#140f0e',
      bezelDark: '#362923',
      bezelMid: '#705445',
      bezelLight: '#e3b888',
      grid: '#382a24',
      gridBright: '#6b5041',
      gridLit: '#ffd580',
      beamGlow: '#ffd580',
      beamCore: '#fff9ed',
      orbitDot: '#ffe5b8',
      cardinalTick: '#ffe7b8',
      kickRing: '#ffc89e',
      hubBase: '#402e26',
      hubCenter: '#ffd580',
      metaTheme: '#ffd580',
    }),
    flowers: buildRadarThemePalette({
      phosphor: ['#1a0615', '#2e0b25', '#521240', '#871c66', '#c72c91', '#ff5cb8', '#ffb3df'],
      outside: '#11030d',
      bezelDark: '#3b0e2e',
      bezelMid: '#7a1f5c',
      bezelLight: '#d95ca8',
      grid: '#421134',
      gridBright: '#781f5c',
      gridLit: '#ff8cd1',
      beamGlow: '#ff4da6',
      beamCore: '#fff0f8',
      orbitDot: '#ff99dd',
      cardinalTick: '#ffb3df',
      kickRing: '#ff66be',
      hubBase: '#4a0e35',
      hubCenter: '#ff4da6',
      metaTheme: '#ff4da6',
    }),
    sharks: buildRadarThemePalette({
      phosphor: ['#061320', '#0c2238', '#143b61', '#1e5d96', '#2b88d1', '#5cc0fa', '#bfeaff'],
      outside: '#050e17',
      bezelDark: '#0c2842',
      bezelMid: '#1e5c8c',
      bezelLight: '#6bc2f2',
      grid: '#0f304f',
      gridBright: '#1d598a',
      gridLit: '#82d4ff',
      beamGlow: '#3db8f5',
      beamCore: '#ebf8ff',
      orbitDot: '#8cd4ff',
      cardinalTick: '#a8dfff',
      kickRing: '#5cd6ff',
      hubBase: '#0b2c47',
      hubCenter: '#3db8f5',
      metaTheme: '#2589cc',
    }),
    worms: buildRadarThemePalette({
      phosphor: ['#1a0f11', '#2b181b', '#47272c', '#733d45', '#a65863', '#db7b85', '#ffb8bf'],
      outside: '#130b0d',
      bezelDark: '#381a1f',
      bezelMid: '#75363f',
      bezelLight: '#e68a92',
      grid: '#3d1d22',
      gridBright: '#70343d',
      gridLit: '#ffa8b0',
      beamGlow: '#f08080',
      beamCore: '#fff2f2',
      orbitDot: '#ffb8be',
      cardinalTick: '#ffc4c4',
      kickRing: '#ff9999',
      hubBase: '#421b20',
      hubCenter: '#f08080',
      metaTheme: '#f08080',
    }),
  };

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
      this.isMobile = Boolean(
        (window.matchMedia &&
          window.matchMedia('(max-width: 920px), (pointer: coarse)').matches) ||
          /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
      );

      this.welcomeOpen = true;
      this.config = {
        themeMode: 'flowers',
        sweepSpeedRadPerSec: 3.1416, // 120 BPM
        trailArcRad: 1.15,
        // No mobile, Dither Bayer fica sempre OFF (elimina leitura extra da matriz 65KB por pixel e facilita compressão da GPU)
        ditherEnabled: !this.isMobile,
        flowerDuration: FIXED_SPRITE_DURATION,
        paused: true, // Aguarda o clique em "Entrar" no banner inicial p/ já sair tocando!
        maxHabitatItems: MAX_HABITAT_ITEMS,
        // Escala Musical Global (centro sempre grave -> borda aguda; padrão X3 + 2 oitavas)
        rootSemitone: 0,
        scaleKey: 'minor_pentatonic',
        baseOctave: 3,
        octaves: 2,
      };
      this.activeRadarColors = RADAR_THEME_PALETTES.flowers;

      this.activeSynthIdx = 0;
      this.activeSynthSubTab = 'effects';

      // Pincel de edição de passos do Synth:
      // synthBrushType: 1 = Nota Única (●), 2 = Acorde na Escala (◆)
      // synthBrushNoteIdx: null = AUTO (usa Melodia das Batidas), ou 0..N-1 = índice em this.scaleNotes
      this.synthBrushType = 1;
      this.synthBrushNoteIdx = null;

      // ======================================================================
      // LIVE SET: 3 QUADRADINHOS DE PRESET (cada um c/ 3 Synths + Drum Machine)
      // ======================================================================
      this.scenes = this._createDefaultScenes();
      this.playingSceneIdx = 0;
      this.editingSceneIdx = 0;
      this.copyMode = null; // null | 'from' | 'to' | 'remove'
      this.sceneRemoveCandidate = null;
      this.synthActionMode = null; // null | 'copy_from' | 'copy_to' | 'remove'
      this.synthRemoveCandidate = null;
      this.sceneDrawerTab = null; // null | 'rename' | 'color'
      this.synthDrawerTab = null; // null | 'rename' | 'color'
      this._bgAudioTimer = null;
      this._bgLastPerfMs = 0;
      this.queuedSceneIdx = null;
      this.queuedSwitchSwept = null;
      this.queuedNextTargets = null;
      this.queuedNextDrumStepScheduled = -1;
      this.sceneAnchorSwept = 0;

      this.lastDrumGlobalStep = -1;
      this.lastScheduledDrumGlobalStep = -1;
      this.selectedDrumSample = 'kick';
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
      this.jarCandies = [];
      this.jarSparkles = [];
      this.soilWorms = [];
      this.soilCrumbs = [];
      this.wormFireflies = [];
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
      this.noteTagCache = new Map();
      this._autosaveTimer = null;
      this._ioFeedbackTimer = null;
      this._initialBootSource = 'factory';

      this.undoStack = [];
      this._lastStableUndoSnap = null;
      this._isRestoringUndo = false;

      // Estado do Gravador Nativo (MediaRecorder) + Relógio Mestre PLL de Áudio + Confirmações
      this.recState = 'idle'; // 'idle' | 'countin' | 'recording'
      this.mediaRecorder = null;
      this.recChunks = [];
      this.recMimeType = '';
      this.recExt = 'webm';
      this.recStartTime = 0;
      this._lastRecUiSec = -1;
      this._countInTimers = [];
      this._wakeLockSentinel = null;

      this._audioAnchorSec = null;
      this._perfAnchorSec = 0;

      this._confirmFactoryArmed = false;
      this._confirmFactoryTimer = null;
      this._confirmClearArmed = false;
      this._confirmClearTimer = null;
      this._shareBtnTimer = null;

      this.stats = {
        spawned: 0,
        bloomed: 0,
        lastDetectionText: 'AGUARDANDO...',
        lastFlowerName: '---',
      };

      // Inicializa presets rítmicos de bateria nas 3 cenas de Live Set
      for (let scIdx = 0; scIdx < this.scenes.length; scIdx++) {
        this.applyDrumPresetToScene(this.scenes[scIdx], this.scenes[scIdx].drumStyle);
      }

      // Carrega automaticamente da URL (#set=...) ou do último Auto-Save no navegador (localStorage)
      this._loadInitialSavedOrSharedState();
      this._syncAudioDrumFromPlayScene();
      this._lastStableUndoSnap = this._captureUndoSnapshotString();

      this.initCandyJarBackdrop();
      this.initGardenBackdrop();
      this.initAquariumBackdrop();
      this.initWormSoilBackdrop();
      this.initBaseLookupTables();
      this.rebuildScaleOrbits(false);
      this.bindUI();

      this.targets = this.buildInitialTargetsForScene(this.playingSceneIdx, 0);

      this.lastTimestamp = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    _resolvePresetStepNotes(preset, baseSteps, rhythmSteps) {
      if (!preset || !Array.isArray(preset.semitones)) {
        return new Array(rhythmSteps).fill(null);
      }
      const scaleDef = MUSICAL_SCALES[this.config.scaleKey];
      const intervals = scaleDef && scaleDef.intervals;
      if (!intervals || intervals.length === 0) {
        return new Array(rhythmSteps).fill(null);
      }

      const maxSemitones = Math.max(1, this.config.octaves) * 12;
      const scaleOffsets = [];
      for (let s = 0; s <= maxSemitones; s++) {
        if (intervals.includes(s % 12)) {
          scaleOffsets.push(s);
        }
      }
      if (scaleOffsets.length === 0) {
        return new Array(rhythmSteps).fill(null);
      }

      const rawMapped = preset.semitones.map((semi) => {
        if (semi === null || semi === undefined) return null;
        let bestIdx = 0;
        let bestDist = Math.abs(scaleOffsets[0] - semi);
        for (let i = 1; i < scaleOffsets.length; i++) {
          const d = Math.abs(scaleOffsets[i] - semi);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        return bestIdx;
      });

      const oneTurnNotes = adaptStepNotesToLength(rawMapped, baseSteps);
      return resizeArrayByLoopLength(oneTurnNotes, rhythmSteps, null);
    }

    _makeSynthState(synthIdx, opts) {
      const baseSteps = opts.baseSteps || 16;
      const loopFactor = opts.loopFactor || 1;
      const rhythmSteps = Math.max(2, Math.round(baseSteps * loopFactor));
      const presetKey = opts.rhythmPresetKey || 'mel_house_prog';
      const preset = RHYTHM_PRESETS[presetKey] || RHYTHM_PRESETS.house_piano_90s;
      const oneTurn = adaptPatternToLength(preset.pattern, baseSteps);
      return {
        synthIdx,
        enabled: Boolean(opts.enabled),
        customName: typeof opts.customName === 'string' ? opts.customName.slice(0, 14) : '',
        colorPalette: CUSTOM_PALETTES[opts.colorPalette] ? opts.colorPalette : 'default',
        timbre: opts.timbre || 'house_piano_chord',
        volume: opts.volume ?? 0.85,
        cutoff: opts.cutoff ?? 1.0,
        filterType: opts.filterType === 'highpass' ? 'highpass' : 'lowpass',
        octaveShift: Math.max(-2, Math.min(2, Math.round(opts.octaveShift ?? 0))),
        echoSend: opts.echoSend ?? 0.3,
        envAttack: opts.envAttack ?? 0.003,
        envDecay: opts.envDecay ?? 0.25,
        envSustain: opts.envSustain ?? 1.0,
        envRelease: opts.envRelease ?? 0.40,
        envGate: opts.envGate ?? 0.50,
        lfoWave: opts.lfoWave || 'sine',
        lfoRate: opts.lfoRate ?? 2.0,
        lfoPhase: opts.lfoPhase ?? 0,
        lfoDepth: opts.lfoDepth ?? 0,
        lfoTargets: {
          filter: opts.lfoTargets ? Boolean(opts.lfoTargets.filter) : true,
          volume: opts.lfoTargets ? Boolean(opts.lfoTargets.volume) : false,
          pitch: opts.lfoTargets ? Boolean(opts.lfoTargets.pitch) : false,
          echo: opts.lfoTargets ? Boolean(opts.lfoTargets.echo) : false,
          attack: opts.lfoTargets ? Boolean(opts.lfoTargets.attack) : false,
          decay: opts.lfoTargets ? Boolean(opts.lfoTargets.decay) : false,
          sustain: opts.lfoTargets ? Boolean(opts.lfoTargets.sustain) : false,
          release: opts.lfoTargets ? Boolean(opts.lfoTargets.release) : false,
          gate: opts.lfoTargets ? Boolean(opts.lfoTargets.gate) : false,
        },
        spawnMode: opts.spawnMode || 'rhythm',
        rhythmPresetKey: presetKey,
        baseSteps,
        loopFactor,
        rhythmSteps,
        rhythmPattern: resizeArrayByLoopLength(oneTurn, rhythmSteps, 0),
        stepNotes: this._resolvePresetStepNotes(preset, baseSteps, rhythmSteps),
        melodyMotion: opts.melodyMotion || 'random_scale',
        arpCursor: 0,
        arpDirection: 1,
        meanRadiansPerTarget: opts.meanRadiansPerTarget ?? 1.0,
        unitExpRemaining: this.sampleUnitExponential(),
      };
    }

    _makeDefaultDrumPieceVolumes() {
      return {
        kick: 1.0,
        snare: 1.0,
        clap: 1.0,
        ch: 1.0,
        oh: 1.0,
        rim: 1.0,
      };
    }

    _createDefaultScenes() {
      const makeEmptyTracks = (len = 16) => ({
        kick: new Array(len).fill(0),
        snare: new Array(len).fill(0),
        clap: new Array(len).fill(0),
        ch: new Array(len).fill(0),
        oh: new Array(len).fill(0),
        rim: new Array(len).fill(0),
      });

      return [
        // PRESET 1: House Clássico 90s c/ Progressão de Acordes Fixos (Piano M1 + Moog Funk + Strings 90s + TR-909)
        {
          sceneIdx: 0,
          synths: [
            this._makeSynthState(0, {
              enabled: true,
              timbre: 'house_piano_chord',
              volume: 0.90,
              cutoff: 1.05,
              echoSend: 0.30,
              rhythmPresetKey: 'mel_house_prog',
              baseSteps: 16,
              melodyMotion: 'random_scale',
              meanRadiansPerTarget: 0.85,
            }),
            this._makeSynthState(1, {
              enabled: true,
              timbre: 'moog_funk',
              volume: 0.82,
              cutoff: 1.0,
              octaveShift: -1,
              echoSend: 0.14,
              rhythmPresetKey: 'mel_walking_funk',
              baseSteps: 16,
              melodyMotion: 'wave',
              meanRadiansPerTarget: 1.10,
            }),
            this._makeSynthState(2, {
              enabled: false,
              timbre: 'solina_strings',
              volume: 0.72,
              cutoff: 1.05,
              echoSend: 0.48,
              rhythmPresetKey: 'pulso_4',
              baseSteps: 8,
              melodyMotion: 'arp_up',
              meanRadiansPerTarget: 1.60,
            }),
            this._makeSynthState(3, {
              enabled: false,
              timbre: 'crystal_harp',
              volume: 0.70,
              cutoff: 1.15,
              octaveShift: 1,
              echoSend: 0.42,
              rhythmPresetKey: 'contratempo',
              baseSteps: 16,
              melodyMotion: 'arp_up',
              meanRadiansPerTarget: 1.45,
            }),
          ],
          drumEnabled: true,
          drumKit: '909',
          drumVolume: 0.85,
          drumPieceVolumes: this._makeDefaultDrumPieceVolumes(),
          drumStyle: 'follow',
          drumBaseSteps: 16,
          drumLoopFactor: 1,
          drumSteps: 16,
          drumTracks: makeEmptyTracks(16),
        },
        // PRESET 2: Kawaii Candy Pop (Whistle Kawaii + Sub Pluck + Caixinha de Música + Kit Kawaii)
        {
          sceneIdx: 1,
          synths: [
            this._makeSynthState(0, {
              enabled: true,
              timbre: 'kawaii_whistle',
              volume: 0.86,
              cutoff: 1.10,
              echoSend: 0.34,
              rhythmPresetKey: 'mel_kawaii_hook',
              baseSteps: 16,
              melodyMotion: 'wave',
              meanRadiansPerTarget: 0.95,
            }),
            this._makeSynthState(1, {
              enabled: true,
              timbre: 'sub_pluck',
              volume: 0.84,
              cutoff: 1.0,
              echoSend: 0.16,
              rhythmPresetKey: 'baiao_16',
              baseSteps: 16,
              melodyMotion: 'arp_down',
              meanRadiansPerTarget: 1.15,
            }),
            this._makeSynthState(2, {
              enabled: true,
              timbre: 'music_box',
              volume: 0.68,
              cutoff: 1.10,
              echoSend: 0.40,
              rhythmPresetKey: 'mel_dub_echo',
              baseSteps: 8,
              melodyMotion: 'arp_up',
              meanRadiansPerTarget: 1.50,
            }),
            this._makeSynthState(3, {
              enabled: false,
              timbre: 'balearic_mallet',
              volume: 0.72,
              cutoff: 1.10,
              echoSend: 0.36,
              rhythmPresetKey: 'contratempo',
              baseSteps: 16,
              melodyMotion: 'wave',
              meanRadiansPerTarget: 1.30,
            }),
          ],
          drumEnabled: true,
          drumKit: 'kawaii',
          drumVolume: 0.88,
          drumPieceVolumes: this._makeDefaultDrumPieceVolumes(),
          drumStyle: 'uk_2step',
          drumBaseSteps: 16,
          drumLoopFactor: 1,
          drumSteps: 16,
          drumTracks: makeEmptyTracks(16),
        },
        // PRESET 3: Peak Rave & Acid (Hoover Rave + Acid 303 Hipnótico + Dub Chord + TR-909 Acid Techno)
        {
          sceneIdx: 2,
          synths: [
            this._makeSynthState(0, {
              enabled: true,
              timbre: 'hoover_rave',
              volume: 0.82,
              cutoff: 1.15,
              echoSend: 0.34,
              rhythmPresetKey: 'mel_trance_gate',
              baseSteps: 16,
              melodyMotion: 'arp_up',
              meanRadiansPerTarget: 0.80,
            }),
            this._makeSynthState(1, {
              enabled: true,
              timbre: 'acid_303',
              volume: 0.86,
              cutoff: 1.30,
              echoSend: 0.28,
              rhythmPresetKey: 'mel_acid_hypno',
              baseSteps: 16,
              melodyMotion: 'wave',
              meanRadiansPerTarget: 0.90,
            }),
            this._makeSynthState(2, {
              enabled: true,
              timbre: 'dub_chord',
              volume: 0.72,
              cutoff: 1.0,
              echoSend: 0.60,
              rhythmPresetKey: 'mel_dub_echo',
              baseSteps: 16,
              melodyMotion: 'random_scale',
              meanRadiansPerTarget: 1.40,
            }),
            this._makeSynthState(3, {
              enabled: false,
              timbre: 'sync_lead',
              volume: 0.74,
              cutoff: 1.15,
              octaveShift: 1,
              echoSend: 0.30,
              rhythmPresetKey: 'euclid_5_8',
              baseSteps: 16,
              melodyMotion: 'arp_up',
              meanRadiansPerTarget: 1.25,
            }),
          ],
          drumEnabled: true,
          drumKit: '909',
          drumVolume: 0.90,
          drumPieceVolumes: this._makeDefaultDrumPieceVolumes(),
          drumStyle: 'acid_techno',
          drumBaseSteps: 16,
          drumLoopFactor: 1,
          drumSteps: 16,
          drumTracks: makeEmptyTracks(16),
        },
        // PRESET 4: Jungle & Arcade 16-Bit (Chiptune Boss + Donk Bass + Choir 32-Bit + Jungle Amen)
        {
          sceneIdx: 3,
          synths: [
            this._makeSynthState(0, {
              enabled: true,
              timbre: 'chip_pulse',
              volume: 0.84,
              cutoff: 1.10,
              echoSend: 0.22,
              rhythmPresetKey: 'mel_arcade_boss',
              baseSteps: 16,
              melodyMotion: 'arp_up',
              meanRadiansPerTarget: 0.85,
            }),
            this._makeSynthState(1, {
              enabled: true,
              timbre: 'donk_bass',
              volume: 0.84,
              cutoff: 1.05,
              echoSend: 0.14,
              rhythmPresetKey: 'uk_garage_2step',
              baseSteps: 16,
              melodyMotion: 'arp_down',
              meanRadiansPerTarget: 1.05,
            }),
            this._makeSynthState(2, {
              enabled: true,
              timbre: 'choir_pad',
              volume: 0.66,
              cutoff: 1.10,
              echoSend: 0.48,
              rhythmPresetKey: 'pulso_4',
              baseSteps: 8,
              melodyMotion: 'wave',
              meanRadiansPerTarget: 1.35,
            }),
            this._makeSynthState(3, {
              enabled: false,
              timbre: 'fm_bell',
              volume: 0.70,
              cutoff: 1.15,
              octaveShift: 1,
              echoSend: 0.36,
              rhythmPresetKey: 'galope_rpg',
              baseSteps: 16,
              melodyMotion: 'arp_up',
              meanRadiansPerTarget: 1.40,
            }),
          ],
          drumEnabled: true,
          drumKit: 'jungle',
          drumVolume: 0.88,
          drumPieceVolumes: this._makeDefaultDrumPieceVolumes(),
          drumStyle: 'jungle_amen',
          drumBaseSteps: 16,
          drumLoopFactor: 1,
          drumSteps: 16,
          drumTracks: makeEmptyTracks(16),
        },
      ];
    }

    _createEmptyFallbackScene(scIdx) {
      const makeEmptyTracks = (len = 16) => ({
        kick: new Array(len).fill(0),
        snare: new Array(len).fill(0),
        clap: new Array(len).fill(0),
        ch: new Array(len).fill(0),
        oh: new Array(len).fill(0),
        rim: new Array(len).fill(0),
      });
      const sc = {
        sceneIdx: scIdx,
        customName: '',
        colorPalette: 'default',
        synths: [
          this._makeSynthState(0, {
            enabled: true,
            timbre: 'house_piano_chord',
            volume: 0.85,
            cutoff: 1.05,
            echoSend: 0.30,
            rhythmPresetKey: 'mel_house_prog',
            baseSteps: 16,
            melodyMotion: 'random_scale',
            meanRadiansPerTarget: 0.90,
          }),
          this._makeSynthState(1, {
            enabled: false,
            timbre: 'moog_funk',
            volume: 0.80,
            cutoff: 1.0,
            octaveShift: -1,
            echoSend: 0.14,
            rhythmPresetKey: 'contratempo',
            baseSteps: 16,
            melodyMotion: 'wave',
            meanRadiansPerTarget: 1.15,
          }),
          this._makeSynthState(2, {
            enabled: false,
            timbre: 'solina_strings',
            volume: 0.72,
            cutoff: 1.05,
            echoSend: 0.45,
            rhythmPresetKey: 'pulso_4',
            baseSteps: 8,
            melodyMotion: 'arp_up',
            meanRadiansPerTarget: 1.50,
          }),
          this._makeSynthState(3, {
            enabled: false,
            timbre: 'crystal_harp',
            volume: 0.70,
            cutoff: 1.10,
            octaveShift: 1,
            echoSend: 0.40,
            rhythmPresetKey: 'contratempo',
            baseSteps: 16,
            melodyMotion: 'arp_up',
            meanRadiansPerTarget: 1.40,
          }),
        ],
        drumEnabled: true,
        drumKit: '909',
        drumVolume: 0.85,
        drumPieceVolumes: this._makeDefaultDrumPieceVolumes(),
        drumStyle: 'house_4x4',
        drumBaseSteps: 16,
        drumLoopFactor: 1,
        drumSteps: 16,
        drumTracks: makeEmptyTracks(16),
      };
      this.applyDrumPresetToScene(sc, sc.drumStyle);
      return sc;
    }

    cloneSceneInto(srcScene, destIdx) {
      const clonedSynths = srcScene.synths.map((s) => ({
        ...s,
        lfoTargets: s.lfoTargets ? { ...s.lfoTargets } : { filter: true },
        rhythmPattern: [...s.rhythmPattern],
        stepNotes: [...s.stepNotes],
        arpCursor: 0,
        arpDirection: 1,
        unitExpRemaining: this.sampleUnitExponential(),
      }));
      const clonedDrums = {};
      const clonedPieceVols = {};
      DRUM_SAMPLES.forEach((samp) => {
        clonedDrums[samp] = [...srcScene.drumTracks[samp]];
        clonedPieceVols[samp] =
          srcScene.drumPieceVolumes && srcScene.drumPieceVolumes[samp] !== undefined
            ? srcScene.drumPieceVolumes[samp]
            : 1.0;
      });
      this.scenes[destIdx] = {
        sceneIdx: destIdx,
        customName: srcScene.customName || '',
        colorPalette: srcScene.colorPalette || 'default',
        synths: clonedSynths,
        drumEnabled: srcScene.drumEnabled,
        drumKit: srcScene.drumKit,
        drumVolume: srcScene.drumVolume,
        drumPieceVolumes: clonedPieceVols,
        drumStyle: srcScene.drumStyle,
        drumBaseSteps: srcScene.drumBaseSteps,
        drumLoopFactor: srcScene.drumLoopFactor,
        drumSteps: srcScene.drumSteps,
        drumTracks: clonedDrums,
      };
    }

    getEditScene() {
      return this.scenes[this.editingSceneIdx];
    }

    getPlayScene() {
      return this.scenes[this.playingSceneIdx];
    }

    isEditingLive() {
      return this.editingSceneIdx === this.playingSceneIdx;
    }

    _syncAudioDrumFromPlayScene() {
      const ps = this.getPlayScene();
      this.audio.drumEnabled = ps.drumEnabled;
      this.audio.drumKit = ps.drumKit;
      this.audio.setDrumVolume(ps.drumVolume);
    }

    warmSceneAudio(scene) {
      if (!this.audio.ctx || !scene) return;
      this.audio._ensureDrumKitBaked(scene.drumKit);
      for (let i = 0; i < scene.synths.length; i++) {
        if (scene.synths[i].enabled) {
          this.audio.warmSynthPatch(scene.synths[i]);
        }
      }
    }

    warmActiveSynths() {
      this.warmSceneAudio(this.getPlayScene());
      if (this.queuedSceneIdx !== null) {
        this.warmSceneAudio(this.scenes[this.queuedSceneIdx]);
      }
    }

    getActiveSynth() {
      const sc = this.getEditScene();
      if (this.activeSynthIdx >= sc.synths.length) {
        this.activeSynthIdx = Math.max(0, sc.synths.length - 1);
      }
      return sc.synths[this.activeSynthIdx];
    }

    // ========================================================================
    // PERSISTÊNCIA DO LIVE SET: ARQUIVO .JSON + AUTO-SAVE + LINK NA URL (#set=)
    // ========================================================================
    showLiveIoFeedback(msg, tone = 'ok', durationMs = 3000) {
      const el = document.getElementById('live-io-feedback');
      if (!el) return;
      if (this._ioFeedbackTimer) {
        clearTimeout(this._ioFeedbackTimer);
        this._ioFeedbackTimer = null;
      }
      el.textContent = msg;
      el.classList.toggle('is-ok', tone === 'ok');
      el.classList.toggle('is-warn', tone === 'warn');
      el.classList.toggle('is-rec', tone === 'rec');
      if (durationMs > 0) {
        this._ioFeedbackTimer = setTimeout(() => {
          this._ioFeedbackTimer = null;
          if (this.recState === 'recording') return;
          el.textContent = 'AUTO-SAVE NO NAVEGADOR ATIVO • ARRASTE UM .JSON P/ IMPORTAR';
          el.classList.remove('is-ok', 'is-warn', 'is-rec');
        }, durationMs);
      }
    }

    // ========================================================================
    // GRAVAÇÃO DE ÁUDIO NATIVA (CONTAGEM 3-2-1 + MEDIARECORDER + WAKE LOCK)
    // ========================================================================
    _pickBestRecordingFormat() {
      if (typeof window.MediaRecorder === 'undefined') return null;
      const candidates = [
        { mime: 'audio/mp4;codecs=mp4a.40.2', ext: 'm4a' },
        { mime: 'audio/mp4', ext: 'm4a' },
        { mime: 'audio/webm;codecs=opus', ext: 'webm' },
        { mime: 'audio/webm', ext: 'webm' },
        { mime: 'audio/ogg;codecs=opus', ext: 'ogg' },
      ];
      if (typeof window.MediaRecorder.isTypeSupported === 'function') {
        for (let i = 0; i < candidates.length; i++) {
          if (window.MediaRecorder.isTypeSupported(candidates[i].mime)) {
            return candidates[i];
          }
        }
      }
      return { mime: '', ext: 'webm' };
    }

    async _acquireWakeLock() {
      try {
        if ('wakeLock' in navigator && navigator.wakeLock && !this._wakeLockSentinel) {
          this._wakeLockSentinel = await navigator.wakeLock.request('screen');
          this._wakeLockSentinel.addEventListener('release', () => {
            this._wakeLockSentinel = null;
          });
        }
      } catch (_) {
        // Ignora caso o aparelho/navegador não permita Wake Lock
      }
    }

    _releaseWakeLock() {
      if (this._wakeLockSentinel) {
        try {
          this._wakeLockSentinel.release();
        } catch (_) {}
        this._wakeLockSentinel = null;
      }
    }

    syncPauseButtonUI() {
      const btnPause = document.getElementById('btn-pause');
      if (!btnPause) return;
      btnPause.textContent = this.config.paused ? 'RETOMAR' : 'PAUSAR';
      btnPause.classList.toggle('is-paused', this.config.paused);
    }

    syncRecButtonUI(customLabel = null) {
      const btnRec = document.getElementById('btn-rec-set');
      if (!btnRec) return;
      btnRec.classList.toggle('is-countin', this.recState === 'countin');
      btnRec.classList.toggle('is-recording', this.recState === 'recording');
      if (customLabel !== null) {
        btnRec.textContent = customLabel;
      } else if (this.recState === 'idle') {
        btnRec.textContent = '⏺ REC';
      }
    }

    _clearCountInTimers() {
      while (this._countInTimers.length > 0) {
        clearTimeout(this._countInTimers.pop());
      }
    }

    toggleLiveRecording() {
      if (this.recState === 'recording') {
        this.stopLiveRecording();
        return;
      }
      if (this.recState === 'countin') {
        this._clearCountInTimers();
        this.recState = 'idle';
        this._releaseWakeLock();
        this.syncRecButtonUI();
        this.showLiveIoFeedback('GRAVAÇÃO CANCELADA', 'warn', 2400);
        this.audio.playUiClick(false);
        return;
      }

      const format = this._pickBestRecordingFormat();
      if (!format) {
        this.showLiveIoFeedback('⚠ SEU NAVEGADOR NÃO SUPORTA GRAVAÇÃO NATIVA', 'warn', 3600);
        return;
      }

      // 1. Garante áudio ativo e pré-aquece todos os 4 presets durante a contagem!
      this.audio.enabled = true;
      this.audio.init();
      this.syncAudioButtonState();
      const stream = this.audio.getOrCreateRecordingStream();
      if (!stream) {
        this.showLiveIoFeedback('⚠ SAÍDA DE GRAVAÇÃO INDISPONÍVEL NESTE DISPOSITIVO', 'warn', 3600);
        return;
      }

      for (let i = 0; i < this.scenes.length; i++) {
        this.warmSceneAudio(this.scenes[i]);
      }

      // 2. Pausa o som atual, limpa caudas de eco e posiciona no Preset selecionado desde o marco 000° N!
      const startSceneIdx = this.editingSceneIdx;
      this.copyMode = null;
      this.config.paused = true;
      this.syncPauseButtonUI();
      this.audio.cancelPendingLookahead();
      this.audio.flushEchoTail();
      this.activateSceneImmediately(startSceneIdx);
      this.restartAllCompassos();

      this._acquireWakeLock();

      // 3. Contagem regressiva 3... 2... 1... no andamento do BPM atual (limitada p/ conforto entre 380ms e 850ms)
      this.recState = 'countin';
      const beatSec = (TWO_PI / Math.max(0.4, this.config.sweepSpeedRadPerSec)) / 4;
      const stepMs = Math.round(Math.max(380, Math.min(850, beatSec * 1000)));

      const runCountBeat = (num) => {
        if (this.recState !== 'countin') return;
        this.syncRecButtonUI(`⏳ ${num}...`);
        this.showLiveIoFeedback(
          `PREPARANDO GRAVAÇÃO DO PRESET #${startSceneIdx + 1}: ${num}...`,
          'warn',
          0
        );
        this.audio.playCountInBeep(num);
      };

      runCountBeat(3);
      this._countInTimers.push(setTimeout(() => runCountBeat(2), stepMs));
      this._countInTimers.push(setTimeout(() => runCountBeat(1), stepMs * 2));
      this._countInTimers.push(
        setTimeout(() => {
          if (this.recState !== 'countin') return;
          this._startMediaRecorderNow(stream, format);
        }, stepMs * 3)
      );
    }

    _startMediaRecorderNow(stream, format) {
      this._clearCountInTimers();
      this.recChunks = [];
      let recorder;
      try {
        const opts = format.mime
          ? { mimeType: format.mime, audioBitsPerSecond: 160000 }
          : { audioBitsPerSecond: 160000 };
        recorder = new window.MediaRecorder(stream, opts);
      } catch (_) {
        try {
          recorder = new window.MediaRecorder(stream);
        } catch (err) {
          this.recState = 'idle';
          this._releaseWakeLock();
          this.syncRecButtonUI();
          this.showLiveIoFeedback('⚠ ERRO AO INICIAR GRAVADOR DE ÁUDIO', 'warn', 3500);
          return;
        }
      }

      const rawMime = (recorder.mimeType || format.mime || 'audio/webm').toLowerCase();
      this.recMimeType = rawMime;
      if (rawMime.includes('mp4') || rawMime.includes('aac') || rawMime.includes('m4a')) {
        this.recExt = 'm4a';
        this.recCleanMime = 'audio/mp4';
      } else if (rawMime.includes('ogg')) {
        this.recExt = 'ogg';
        this.recCleanMime = 'audio/ogg';
      } else {
        this.recExt = 'webm';
        this.recCleanMime = 'audio/webm';
      }

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          this.recChunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const chunks = this.recChunks;
        this.recChunks = [];
        this.mediaRecorder = null;
        this._releaseWakeLock();

        if (!chunks || chunks.length === 0) {
          this.showLiveIoFeedback('⚠ GRAVAÇÃO VAZIA', 'warn', 2800);
          return;
        }

        const cleanMime = this.recCleanMime || 'audio/webm';
        const blob = new Blob(chunks, { type: cleanMime });
        const bpm = Math.round((this.config.sweepSpeedRadPerSec / TWO_PI) * 60 * 4);
        const noteKey = (NOTE_NAMES_PT[this.config.rootSemitone]?.key || 'C').replace('#', 's');
        const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
        const baseName = `balinha-rec-${bpm}bpm-${noteKey}-${stamp}`;

        this.showLiveIoFeedback(
          '🎵 GRAVAÇÃO PRONTA! ESCOLHA O NOME E ONDE SALVAR',
          'ok',
          4500
        );
        this.openSaveFileModal({
          title: '🎵 SALVAR GRAVAÇÃO DE ÁUDIO',
          suggestedBaseName: baseName,
          ext: this.recExt,
          mimeType: cleanMime,
          pickerDesc: `Áudio Gravado (.${this.recExt})`,
          blob,
        });
      };

      this.mediaRecorder = recorder;
      this.recState = 'recording';
      this.recStartTime = performance.now();
      this._lastRecUiSec = -1;

      // Dispara gravador e solta o radar cravado no tempo 1 (000° N)!
      recorder.start(1000);
      this.restartAllCompassos();
      this.config.paused = false;
      this.syncPauseButtonUI();
      this._updateRecordingTimerUI();
      this.scheduleUpcomingAudio();
    }

    stopLiveRecording(reachedMaxLimit = false) {
      this._clearCountInTimers();
      if (this.recState !== 'recording') {
        this.recState = 'idle';
        this._releaseWakeLock();
        this.syncRecButtonUI();
        return;
      }

      this.recState = 'idle';
      this.config.paused = true;
      this.audio.cancelPendingLookahead();
      for (let i = 0; i < this.targets.length; i++) {
        this.targets[i].audioScheduled = false;
      }
      this.lastScheduledDrumGlobalStep = this.lastDrumGlobalStep;
      this.syncPauseButtonUI();
      this.syncRecButtonUI();

      if (reachedMaxLimit) {
        this.showLiveIoFeedback('⏱ LIMITE DE 5 MIN ATINGIDO — FINALIZANDO ARQUIVO...', 'warn', 3000);
      }

      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        try {
          this.mediaRecorder.stop();
        } catch (_) {
          this._releaseWakeLock();
        }
      } else {
        this._releaseWakeLock();
      }
    }

    _updateRecordingTimerUI() {
      if (this.recState !== 'recording') return;
      const elapsedSec = Math.max(0, Math.floor((performance.now() - this.recStartTime) / 1000));
      if (elapsedSec >= MAX_RECORDING_SECONDS) {
        this.stopLiveRecording(true);
        return;
      }
      if (elapsedSec === this._lastRecUiSec) return;
      this._lastRecUiSec = elapsedSec;

      const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
      const ss = String(elapsedSec % 60).padStart(2, '0');
      const maxMm = String(Math.floor(MAX_RECORDING_SECONDS / 60)).padStart(2, '0');
      const maxSs = String(MAX_RECORDING_SECONDS % 60).padStart(2, '0');
      this.syncRecButtonUI(`⏹ ${mm}:${ss}`);
      this.showLiveIoFeedback(
        `🔴 GRAVANDO (${mm}:${ss} / ${maxMm}:${maxSs}) — CLIQUE EM ⏹ P/ PARAR E BAIXAR`,
        'rec',
        0
      );
    }

    serializeLiveSetPayload() {
      return {
        app: 'balinha-board',
        version: 1,
        savedAt: new Date().toISOString(),
        global: {
          sweepSpeedRadPerSec: Number(this.config.sweepSpeedRadPerSec.toFixed(4)),
          rootSemitone: this.config.rootSemitone,
          scaleKey: this.config.scaleKey,
          baseOctave: this.config.baseOctave,
          octaves: this.config.octaves,
          themeMode: this.config.themeMode,
        },
        activeSceneIdx: this.playingSceneIdx,
        scenes: this.scenes.map((sc, scIdx) => ({
          sceneIdx: scIdx,
          customName: sc.customName || '',
          colorPalette: sc.colorPalette || 'default',
          synths: sc.synths.map((s, sIdx) => ({
            synthIdx: sIdx,
            enabled: Boolean(s.enabled),
            customName: s.customName || '',
            colorPalette: s.colorPalette || 'default',
            timbre: s.timbre,
            volume: Number(s.volume.toFixed(3)),
            cutoff: Number(s.cutoff.toFixed(3)),
            filterType: s.filterType === 'highpass' ? 'highpass' : 'lowpass',
            octaveShift: s.octaveShift || 0,
            echoSend: Number(s.echoSend.toFixed(3)),
            envAttack: Number((s.envAttack ?? 0.003).toFixed(3)),
            envDecay: Number((s.envDecay ?? 0.25).toFixed(3)),
            envSustain: Number((s.envSustain ?? 1.0).toFixed(2)),
            envRelease: Number((s.envRelease ?? 0.40).toFixed(3)),
            envGate: Number((s.envGate ?? 0.50).toFixed(3)),
            lfoWave: s.lfoWave || 'sine',
            lfoRate: Number((s.lfoRate ?? 2.0).toFixed(2)),
            lfoPhase: Math.round(s.lfoPhase ?? 0),
            lfoDepth: Number((s.lfoDepth ?? 0).toFixed(2)),
            lfoTargets: {
              filter: Boolean(s.lfoTargets && s.lfoTargets.filter),
              volume: Boolean(s.lfoTargets && s.lfoTargets.volume),
              pitch: Boolean(s.lfoTargets && s.lfoTargets.pitch),
              echo: Boolean(s.lfoTargets && s.lfoTargets.echo),
              attack: Boolean(s.lfoTargets && s.lfoTargets.attack),
              decay: Boolean(s.lfoTargets && s.lfoTargets.decay),
              sustain: Boolean(s.lfoTargets && s.lfoTargets.sustain),
              release: Boolean(s.lfoTargets && s.lfoTargets.release),
              gate: Boolean(s.lfoTargets && s.lfoTargets.gate),
            },
            spawnMode: s.spawnMode,
            rhythmPresetKey: s.rhythmPresetKey,
            baseSteps: s.baseSteps,
            loopFactor: s.loopFactor,
            rhythmPattern: [...s.rhythmPattern],
            stepNotes: [...s.stepNotes],
            melodyMotion: s.melodyMotion,
            meanRadiansPerTarget: Number(s.meanRadiansPerTarget.toFixed(3)),
          })),
          drumEnabled: Boolean(sc.drumEnabled),
          drumKit: sc.drumKit,
          drumVolume: Number(sc.drumVolume.toFixed(3)),
          drumPieceVolumes: DRUM_SAMPLES.reduce((acc, k) => {
            const pv =
              sc.drumPieceVolumes && sc.drumPieceVolumes[k] !== undefined
                ? sc.drumPieceVolumes[k]
                : 1.0;
            acc[k] = Number(pv.toFixed(2));
            return acc;
          }, {}),
          drumStyle: sc.drumStyle,
          drumBaseSteps: sc.drumBaseSteps,
          drumLoopFactor: sc.drumLoopFactor,
          drumTracks: {
            kick: [...sc.drumTracks.kick],
            snare: [...sc.drumTracks.snare],
            clap: [...sc.drumTracks.clap],
            ch: [...sc.drumTracks.ch],
            oh: [...sc.drumTracks.oh],
            rim: [...sc.drumTracks.rim],
          },
        })),
      };
    }

    encodeCompactLiveSetToken(payload = this.serializeLiveSetPayload()) {
      const timbreList = [];
      TIMBRE_GROUPS.forEach((grp) => grp.items.forEach((it) => timbreList.push(it.id)));
      const scaleList = Object.keys(MUSICAL_SCALES);
      const rhythmList = Object.keys(RHYTHM_PRESETS);
      const modeList = ['rhythm', 'random', 'hybrid'];
      const motionList = ['random_scale', 'arp_up', 'arp_down', 'wave'];
      const kitList = ['909', '808', '16bit', 'linn80s', 'jungle', 'lofi', 'baile', 'kawaii'];
      const styleList = ['follow', 'custom', ...Object.keys(DRUM_PRESET_PATTERNS)];

      const idxOrStr = (list, val) => {
        const idx = list.indexOf(val);
        return idx >= 0 ? idx : val;
      };

      const g = payload.global || {};
      const compactScenes = (payload.scenes || []).map((sc) => {
        const cSynths = (sc.synths || []).map((s) => {
          const patStr = (s.rhythmPattern || [])
            .map((v) => Math.max(0, Math.min(2, Number(v) || 0)))
            .join('');
          const sparseNotes = [];
          (s.stepNotes || []).forEach((nVal, idx) => {
            if (nVal !== null && nVal !== undefined && Number.isInteger(nVal)) {
              sparseNotes.push([idx, nVal]);
            }
          });
          return [
            s.enabled ? 1 : 0,
            idxOrStr(timbreList, s.timbre),
            Math.round((s.volume ?? 0.85) * 100),
            Math.round((s.cutoff ?? 1.0) * 100),
            Math.round((s.echoSend ?? 0.3) * 100),
            idxOrStr(modeList, s.spawnMode),
            idxOrStr(rhythmList, s.rhythmPresetKey),
            s.baseSteps,
            s.loopFactor,
            patStr,
            sparseNotes,
            idxOrStr(motionList, s.melodyMotion),
            Number((s.meanRadiansPerTarget ?? 1.0).toFixed(2)),
            s.octaveShift ?? 0,
            s.filterType === 'highpass' ? 1 : 0,
            [
              Math.round((s.envAttack ?? 0.003) * 1000),
              Math.round((s.envDecay ?? 0.25) * 1000),
              Math.round((s.envSustain ?? 1.0) * 100),
              Math.round((s.envRelease ?? 0.40) * 1000),
              Math.round((s.envGate ?? 0.50) * 1000),
            ],
            [
              ['sine', 'triangle', 'sawtooth', 'square'].indexOf(s.lfoWave || 'sine'),
              Math.round((s.lfoRate ?? 2.0) * 10),
              Math.round(s.lfoPhase ?? 0),
              Math.round((s.lfoDepth ?? 0) * 100),
              (s.lfoTargets && s.lfoTargets.filter ? 1 : 0) |
                (s.lfoTargets && s.lfoTargets.volume ? 2 : 0) |
                (s.lfoTargets && s.lfoTargets.pitch ? 4 : 0) |
                (s.lfoTargets && s.lfoTargets.echo ? 8 : 0) |
                (s.lfoTargets && s.lfoTargets.attack ? 16 : 0) |
                (s.lfoTargets && s.lfoTargets.decay ? 32 : 0) |
                (s.lfoTargets && s.lfoTargets.sustain ? 64 : 0) |
                (s.lfoTargets && s.lfoTargets.release ? 128 : 0) |
                (s.lfoTargets && s.lfoTargets.gate ? 256 : 0),
            ],
            s.customName || '',
            s.colorPalette || 'default',
          ];
        });
        const trackStrs = DRUM_SAMPLES.map((k) =>
          ((sc.drumTracks && sc.drumTracks[k]) || [])
            .map((v) => Math.max(0, Math.min(2, Number(v) || 0)))
            .join('')
        );
        const pieceVolArr = DRUM_SAMPLES.map((k) =>
          Math.round(
            (sc.drumPieceVolumes && sc.drumPieceVolumes[k] !== undefined
              ? sc.drumPieceVolumes[k]
              : 1.0) * 100
          )
        );
        return [
          cSynths,
          [
            sc.drumEnabled ? 1 : 0,
            idxOrStr(kitList, sc.drumKit),
            Math.round((sc.drumVolume ?? 0.85) * 100),
            idxOrStr(styleList, sc.drumStyle),
            sc.drumBaseSteps,
            sc.drumLoopFactor,
            trackStrs,
            pieceVolArr,
          ],
          sc.customName || '',
          sc.colorPalette || 'default',
        ];
      });

      const compactRoot = [
        2,
        [
          Number((g.sweepSpeedRadPerSec ?? 3.14).toFixed(3)),
          g.rootSemitone ?? 0,
          idxOrStr(scaleList, g.scaleKey || 'minor_pentatonic'),
          g.baseOctave ?? 3,
          g.octaves ?? 2,
          g.themeMode === 'sharks'
            ? 1
            : g.themeMode === 'flowers'
            ? 2
            : g.themeMode === 'worms'
            ? 3
            : 0,
          payload.activeSceneIdx ?? 0,
        ],
        compactScenes,
      ];
      return utf8ToBase64Url(JSON.stringify(compactRoot));
    }

    decodeCompactLiveSetToken(token) {
      const parsed = JSON.parse(base64UrlToUtf8(token));
      const ver = Array.isArray(parsed) ? parsed[0] : 0;
      if ((ver !== 1 && ver !== 2) || !Array.isArray(parsed[2])) {
        throw new Error('Token de URL inválido');
      }

      const timbreList = [];
      TIMBRE_GROUPS.forEach((grp) => grp.items.forEach((it) => timbreList.push(it.id)));
      const scaleList = Object.keys(MUSICAL_SCALES);
      const rhythmList = Object.keys(RHYTHM_PRESETS);
      const modeList = ['rhythm', 'random', 'hybrid'];
      const motionList = ['random_scale', 'arp_up', 'arp_down', 'wave'];
      const kitList = ['909', '808', '16bit', 'linn80s', 'jungle', 'lofi', 'baile', 'kawaii'];
      const styleList = ['follow', 'custom', ...Object.keys(DRUM_PRESET_PATTERNS)];

      const resolveDict = (list, val, fallback) => {
        if (typeof val === 'number' && list[val] !== undefined) return list[val];
        if (typeof val === 'string') return val;
        return fallback;
      };

      const gArr = parsed[1] || [];
      const scenes = parsed[2].map((scTuple, scIdx) => {
        const synArr = scTuple[0] || [];
        const dArr = scTuple[1] || [];
        const synths = synArr.map((sa, sIdx) => {
          const baseSteps = [4, 8, 16, 32].includes(sa[7]) ? sa[7] : 16;
          const loopFactor = [0.5, 1, 2].includes(sa[8]) ? sa[8] : 1;
          const totalSteps = Math.max(2, Math.round(baseSteps * loopFactor));
          const patStr = typeof sa[9] === 'string' ? sa[9] : '';
          const rhythmPattern = new Array(totalSteps).fill(0);
          for (let i = 0; i < Math.min(totalSteps, patStr.length); i++) {
            rhythmPattern[i] = Math.max(0, Math.min(2, parseInt(patStr[i], 10) || 0));
          }
          const stepNotes = new Array(totalSteps).fill(null);
          if (Array.isArray(sa[10])) {
            sa[10].forEach((pair) => {
              if (
                Array.isArray(pair) &&
                pair[0] >= 0 &&
                pair[0] < totalSteps &&
                Number.isInteger(pair[1]) &&
                pair[1] >= 0
              ) {
                stepNotes[pair[0]] = pair[1];
              }
            });
          }
          const envArr = Array.isArray(sa[15]) ? sa[15] : null;
          const lfoArr = Array.isArray(sa[16]) ? sa[16] : null;
          const lfoWaves = ['sine', 'triangle', 'sawtooth', 'square'];
          const lfoMask = lfoArr ? Number(lfoArr[4]) || 0 : 1;
          return {
            synthIdx: sIdx,
            enabled: Boolean(sa[0]),
            timbre: resolveDict(timbreList, sa[1], 'house_piano_chord'),
            volume: ver === 2 ? Number(sa[2]) / 100 : sa[2],
            cutoff: ver === 2 ? Number(sa[3]) / 100 : sa[3],
            filterType: sa[14] === 1 ? 'highpass' : 'lowpass',
            octaveShift: Number.isInteger(sa[13]) ? sa[13] : 0,
            echoSend: ver === 2 ? Number(sa[4]) / 100 : sa[4],
            envAttack: envArr ? Number(envArr[0]) / 1000 : 0.003,
            envDecay: envArr ? Number(envArr[1]) / 1000 : 0.25,
            envSustain: envArr ? Number(envArr[2]) / 100 : 1.0,
            envRelease: envArr ? Number(envArr[3]) / 1000 : 0.40,
            envGate: envArr ? Number(envArr[4]) / 1000 : 0.50,
            lfoWave: lfoArr ? lfoWaves[lfoArr[0]] || 'sine' : 'sine',
            lfoRate: lfoArr ? Number(lfoArr[1]) / 10 : 2.0,
            lfoPhase: lfoArr ? Number(lfoArr[2]) || 0 : 0,
            lfoDepth: lfoArr ? Number(lfoArr[3]) / 100 : 0,
            lfoTargets: {
              filter: Boolean(lfoMask & 1),
              volume: Boolean(lfoMask & 2),
              pitch: Boolean(lfoMask & 4),
              echo: Boolean(lfoMask & 8),
              attack: Boolean(lfoMask & 16),
              decay: Boolean(lfoMask & 32),
              sustain: Boolean(lfoMask & 64),
              release: Boolean(lfoMask & 128),
              gate: Boolean(lfoMask & 256),
            },
            spawnMode: resolveDict(modeList, sa[5], 'rhythm'),
            customName: typeof sa[17] === 'string' ? sa[17].slice(0, 14) : '',
            colorPalette: CUSTOM_PALETTES[sa[18]] ? sa[18] : 'default',
            rhythmPresetKey: resolveDict(rhythmList, sa[6], 'mel_house_prog'),
            baseSteps,
            loopFactor,
            rhythmPattern,
            stepNotes,
            melodyMotion: resolveDict(motionList, sa[11], 'random_scale'),
            meanRadiansPerTarget: sa[12],
          };
        });

        const dBase = [4, 8, 16, 32].includes(dArr[4]) ? dArr[4] : 16;
        const dLoop = [0.5, 1, 2].includes(dArr[5]) ? dArr[5] : 1;
        const dTotal = Math.max(2, Math.round(dBase * dLoop));
        const drumTracks = {};
        const drumPieceVolumes = {};
        const trackStrs = Array.isArray(dArr[6]) ? dArr[6] : [];
        const pieceVolArr = Array.isArray(dArr[7]) ? dArr[7] : [];
        DRUM_SAMPLES.forEach((samp, kIdx) => {
          const tStr = typeof trackStrs[kIdx] === 'string' ? trackStrs[kIdx] : '';
          const arr = new Array(dTotal).fill(0);
          for (let i = 0; i < Math.min(dTotal, tStr.length); i++) {
            arr[i] = Math.max(0, Math.min(2, parseInt(tStr[i], 10) || 0));
          }
          drumTracks[samp] = arr;
          const rawPv = Number(pieceVolArr[kIdx]);
          const pv = ver === 2 ? rawPv / 100 : rawPv;
          drumPieceVolumes[samp] = Number.isFinite(pv)
            ? Math.max(0, Math.min(1.4, pv))
            : 1.0;
        });

        return {
          sceneIdx: scIdx,
          customName: typeof scTuple[2] === 'string' ? scTuple[2].slice(0, 14) : '',
          colorPalette: CUSTOM_PALETTES[scTuple[3]] ? scTuple[3] : 'default',
          synths,
          drumEnabled: Boolean(dArr[0]),
          drumKit: resolveDict(kitList, dArr[1], '909'),
          drumVolume: ver === 2 ? Number(dArr[2]) / 100 : dArr[2],
          drumPieceVolumes,
          drumStyle: resolveDict(styleList, dArr[3], 'custom'),
          drumBaseSteps: dBase,
          drumLoopFactor: dLoop,
          drumTracks,
        };
      });

      return {
        app: 'balinha-board',
        version: 1,
        global: {
          sweepSpeedRadPerSec: gArr[0],
          rootSemitone: gArr[1],
          scaleKey: resolveDict(scaleList, gArr[2], 'minor_pentatonic'),
          baseOctave: gArr[3],
          octaves: gArr[4],
          themeMode:
            gArr[5] === 1
              ? 'sharks'
              : gArr[5] === 0
              ? 'candies'
              : gArr[5] === 3
              ? 'worms'
              : 'flowers',
        },
        activeSceneIdx: gArr[6] ?? 0,
        scenes,
      };
    }

    _sanitizeAndBuildScenesFromPayload(payload) {
      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.scenes) || payload.scenes.length === 0) {
        throw new Error('Formato de Live Set inválido.');
      }

      const validTimbres = new Set();
      TIMBRE_GROUPS.forEach((grp) => grp.items.forEach((it) => validTimbres.add(it.id)));
      const validModes = new Set(['rhythm', 'random', 'hybrid']);
      const validMotions = new Set(['random_scale', 'arp_up', 'arp_down', 'wave']);
      const validKits = new Set([
        '909',
        '808',
        '16bit',
        'linn80s',
        'jungle',
        'lofi',
        'baile',
        'kawaii',
      ]);

      const fallbackScenes = this._createDefaultScenes();
      for (let i = 0; i < fallbackScenes.length; i++) {
        this.applyDrumPresetToScene(fallbackScenes[i], fallbackScenes[i].drumStyle);
      }

      const builtScenes = [];
      const targetSceneCount = Math.max(
        MIN_LIVE_SCENES,
        Math.min(MAX_LIVE_SCENES, payload.scenes.length)
      );
      for (let scIdx = 0; scIdx < targetSceneCount; scIdx++) {
        const fbDefaultSc =
          scIdx < MIN_LIVE_SCENES
            ? fallbackScenes[scIdx]
            : this._createEmptyFallbackScene(scIdx);
        const rawSc = payload.scenes[scIdx];
        if (!rawSc || typeof rawSc !== 'object') {
          builtScenes.push(fbDefaultSc);
          continue;
        }

        const builtSynths = [];
        const targetCount = Array.isArray(rawSc.synths)
          ? Math.max(MIN_SYNTHS, Math.min(MAX_SYNTHS, rawSc.synths.length))
          : MIN_SYNTHS;
        for (let sIdx = 0; sIdx < targetCount; sIdx++) {
          const fbSyn =
            sIdx < MIN_SYNTHS
              ? fbDefaultSc.synths[sIdx]
              : this._makeSynthState(sIdx, { enabled: false });
          const rs = Array.isArray(rawSc.synths) ? rawSc.synths[sIdx] : null;
          if (!rs || typeof rs !== 'object') {
            builtSynths.push(fbSyn);
            continue;
          }

          const baseSteps = [4, 8, 16, 32].includes(Number(rs.baseSteps))
            ? Number(rs.baseSteps)
            : fbSyn.baseSteps;
          const loopFactor = [0.5, 1, 2].includes(Number(rs.loopFactor))
            ? Number(rs.loopFactor)
            : fbSyn.loopFactor;
          const rhythmSteps = Math.max(2, Math.round(baseSteps * loopFactor));

          const rhythmPattern = new Array(rhythmSteps).fill(0);
          if (Array.isArray(rs.rhythmPattern)) {
            for (let i = 0; i < rhythmSteps; i++) {
              const v = Number(rs.rhythmPattern[i]) || 0;
              rhythmPattern[i] = Math.max(0, Math.min(2, Math.round(v)));
            }
          }

          const stepNotes = new Array(rhythmSteps).fill(null);
          if (Array.isArray(rs.stepNotes)) {
            for (let i = 0; i < rhythmSteps; i++) {
              const nv = rs.stepNotes[i];
              if (nv !== null && nv !== undefined && Number.isInteger(Number(nv)) && Number(nv) >= 0) {
                stepNotes[i] = Number(nv);
              }
            }
          }

          const clampNum = (val, minV, maxV, defV) => {
            const n = Number(val);
            return Number.isFinite(n) ? Math.max(minV, Math.min(maxV, n)) : defV;
          };

          const rawOctShift = Number(rs.octaveShift);
          const octaveShift = Number.isFinite(rawOctShift)
            ? Math.max(-2, Math.min(2, Math.round(rawOctShift)))
            : fbSyn.octaveShift;
          const filterType = rs.filterType === 'highpass' ? 'highpass' : 'lowpass';

          builtSynths.push({
            synthIdx: sIdx,
            enabled: Boolean(rs.enabled),
            customName:
              typeof rs.customName === 'string' ? rs.customName.trim().slice(0, 14) : '',
            colorPalette: CUSTOM_PALETTES[rs.colorPalette] ? rs.colorPalette : 'default',
            timbre: validTimbres.has(rs.timbre) ? rs.timbre : fbSyn.timbre,
            volume: clampNum(rs.volume, 0, 1.2, fbSyn.volume),
            cutoff: clampNum(rs.cutoff, 0.3, 2.2, fbSyn.cutoff),
            filterType,
            octaveShift,
            echoSend: clampNum(rs.echoSend, 0, 0.85, fbSyn.echoSend),
            envAttack: clampNum(rs.envAttack, 0.002, 0.5, fbSyn.envAttack),
            envDecay: clampNum(rs.envDecay, 0.02, 0.9, fbSyn.envDecay),
            envSustain: clampNum(rs.envSustain, 0, 1.0, fbSyn.envSustain),
            envRelease: clampNum(rs.envRelease, 0.02, 1.2, fbSyn.envRelease),
            envGate: clampNum(rs.envGate, 0.03, 1.2, fbSyn.envGate),
            lfoWave: ['sine', 'triangle', 'sawtooth', 'square'].includes(rs.lfoWave)
              ? rs.lfoWave
              : fbSyn.lfoWave,
            lfoRate: clampNum(rs.lfoRate, 0.1, 16.0, fbSyn.lfoRate),
            lfoPhase: clampNum(rs.lfoPhase, 0, 345, fbSyn.lfoPhase),
            lfoDepth: clampNum(rs.lfoDepth, 0, 1.0, fbSyn.lfoDepth),
            lfoTargets:
              rs.lfoTargets && typeof rs.lfoTargets === 'object'
                ? {
                    filter: Boolean(rs.lfoTargets.filter),
                    volume: Boolean(rs.lfoTargets.volume),
                    pitch: Boolean(rs.lfoTargets.pitch),
                    echo: Boolean(rs.lfoTargets.echo),
                    attack: Boolean(rs.lfoTargets.attack),
                    decay: Boolean(rs.lfoTargets.decay),
                    sustain: Boolean(rs.lfoTargets.sustain),
                    release: Boolean(rs.lfoTargets.release),
                    gate: Boolean(rs.lfoTargets.gate),
                  }
                : { ...fbSyn.lfoTargets },
            spawnMode: validModes.has(rs.spawnMode) ? rs.spawnMode : fbSyn.spawnMode,
            rhythmPresetKey: RHYTHM_PRESETS[rs.rhythmPresetKey]
              ? rs.rhythmPresetKey
              : fbSyn.rhythmPresetKey,
            baseSteps,
            loopFactor,
            rhythmSteps,
            rhythmPattern,
            stepNotes,
            melodyMotion: validMotions.has(rs.melodyMotion) ? rs.melodyMotion : fbSyn.melodyMotion,
            arpCursor: 0,
            arpDirection: 1,
            meanRadiansPerTarget: clampNum(
              rs.meanRadiansPerTarget,
              0.08,
              12.56,
              fbSyn.meanRadiansPerTarget
            ),
            unitExpRemaining: this.sampleUnitExponential(),
          });
        }

        const fbSc = fbDefaultSc;
        const drumBaseSteps = [4, 8, 16, 32].includes(Number(rawSc.drumBaseSteps))
          ? Number(rawSc.drumBaseSteps)
          : fbSc.drumBaseSteps;
        const drumLoopFactor = [0.5, 1, 2].includes(Number(rawSc.drumLoopFactor))
          ? Number(rawSc.drumLoopFactor)
          : fbSc.drumLoopFactor;
        const drumSteps = Math.max(2, Math.round(drumBaseSteps * drumLoopFactor));

        const drumTracks = {};
        const drumPieceVolumes = {};
        DRUM_SAMPLES.forEach((samp) => {
          const arr = new Array(drumSteps).fill(0);
          const srcArr = rawSc.drumTracks && rawSc.drumTracks[samp];
          if (Array.isArray(srcArr)) {
            for (let i = 0; i < drumSteps; i++) {
              const v = Number(srcArr[i]) || 0;
              arr[i] = Math.max(0, Math.min(2, Math.round(v)));
            }
          }
          drumTracks[samp] = arr;

          const rawPv =
            rawSc.drumPieceVolumes && rawSc.drumPieceVolumes[samp] !== undefined
              ? Number(rawSc.drumPieceVolumes[samp])
              : 1.0;
          drumPieceVolumes[samp] = Number.isFinite(rawPv)
            ? Math.max(0, Math.min(1.4, rawPv))
            : 1.0;
        });

        const dVol = Number(rawSc.drumVolume);
        const rawStyle = rawSc.drumStyle;
        const validStyle =
          rawStyle === 'follow' ||
          rawStyle === 'custom' ||
          Boolean(DRUM_PRESET_PATTERNS[rawStyle]);

        builtScenes.push({
          sceneIdx: scIdx,
          customName:
            typeof rawSc.customName === 'string' ? rawSc.customName.trim().slice(0, 14) : '',
          colorPalette: CUSTOM_PALETTES[rawSc.colorPalette] ? rawSc.colorPalette : 'default',
          synths: builtSynths,
          drumEnabled:
            rawSc.drumEnabled !== undefined ? Boolean(rawSc.drumEnabled) : fbSc.drumEnabled,
          drumKit: validKits.has(rawSc.drumKit) ? rawSc.drumKit : fbSc.drumKit,
          drumVolume: Number.isFinite(dVol) ? Math.max(0, Math.min(1.2, dVol)) : fbSc.drumVolume,
          drumPieceVolumes,
          drumStyle: validStyle ? rawStyle : 'custom',
          drumBaseSteps,
          drumLoopFactor,
          drumSteps,
          drumTracks,
        });
      }

      return builtScenes;
    }

    applyLiveSetPayload(
      payload,
      { persistLocal = true, syncUI = true, restartNeedle = true } = {}
    ) {
      const builtScenes = this._sanitizeAndBuildScenesFromPayload(payload);
      const g = payload.global || {};

      const spd = Number(g.sweepSpeedRadPerSec);
      if (Number.isFinite(spd)) {
        this.config.sweepSpeedRadPerSec = Math.max(0.392, Math.min(6.284, spd));
      }
      const root = parseInt(g.rootSemitone, 10);
      if (Number.isInteger(root) && root >= 0 && root <= 11) {
        this.config.rootSemitone = root;
      }
      if (g.scaleKey && MUSICAL_SCALES[g.scaleKey]) {
        this.config.scaleKey = g.scaleKey;
      }
      const bOct = parseInt(g.baseOctave, 10);
      if (Number.isInteger(bOct) && bOct >= 1 && bOct <= 5) {
        this.config.baseOctave = bOct;
      }
      const octs = parseInt(g.octaves, 10);
      if (Number.isInteger(octs) && octs >= 1 && octs <= 5) {
        this.config.octaves = octs;
      }
      this.clampScaleOctaveBounds();

      if (
        g.themeMode === 'candies' ||
        g.themeMode === 'sharks' ||
        g.themeMode === 'flowers' ||
        g.themeMode === 'worms'
      ) {
        this.config.themeMode = g.themeMode;
      }

      const activeIdx = parseInt(payload.activeSceneIdx, 10);
      const targetIdx =
        Number.isInteger(activeIdx) && activeIdx >= 0 && activeIdx < builtScenes.length
          ? activeIdx
          : 0;

      this.scenes = builtScenes;
      this.playingSceneIdx = targetIdx;
      this.editingSceneIdx = targetIdx;
      this.copyMode = null;
      this.sceneRemoveCandidate = null;
      this.synthActionMode = null;
      this.synthRemoveCandidate = null;
      this.queuedSceneIdx = null;
      this.queuedSwitchSwept = null;
      this.queuedNextTargets = null;
      this.queuedNextDrumStepScheduled = -1;

      this._syncAudioDrumFromPlayScene();

      if (syncUI) {
        const speedSlider = document.getElementById('input-speed');
        if (speedSlider) speedSlider.value = String(this.config.sweepSpeedRadPerSec);
        const selectRoot = document.getElementById('select-root');
        if (selectRoot) selectRoot.value = String(this.config.rootSemitone);
        const selectScale = document.getElementById('select-scale');
        if (selectScale) selectScale.value = this.config.scaleKey;

        this.syncScaleOctaveSelectorsUI();
        this.rebuildScaleOrbits(false);
        this.warmActiveSynths();
        if (restartNeedle) {
          this.restartAllCompassos();
        } else {
          this.audio.cancelPendingLookahead();
          this.targets = [];
          const pCount = this.getPlayScene().synths.length;
          for (let sIdx = 0; sIdx < pCount; sIdx++) {
            this.populateRhythmStepsForSynth(sIdx);
          }
        }
        this.syncThemeUI();
        this.syncScenePadsUI();
        this.syncActiveSynthUI();
        this.syncDrumSequencerUI();
        this.syncSpeedLabel();
      }

      if (persistLocal) {
        this.saveToLocalStorageNow();
      }
    }

    _captureUndoSnapshotString() {
      const payload = this.serializeLiveSetPayload();
      delete payload.savedAt;
      return JSON.stringify(payload);
    }

    syncUndoButtonUI() {
      const btnUndo = document.getElementById('btn-undo');
      if (!btnUndo) return;
      const hasUndo =
        this.undoStack.length > 0 ||
        (this._autosaveTimer !== null &&
          this._lastStableUndoSnap !== null &&
          this._captureUndoSnapshotString() !== this._lastStableUndoSnap);
      btnUndo.disabled = !hasUndo;
    }

    _commitUndoCheckpoint() {
      if (this._isRestoringUndo) return;
      const curSnap = this._captureUndoSnapshotString();
      if (this._lastStableUndoSnap === null) {
        this._lastStableUndoSnap = curSnap;
        return;
      }
      if (curSnap !== this._lastStableUndoSnap) {
        this.undoStack.push(this._lastStableUndoSnap);
        if (this.undoStack.length > 30) {
          this.undoStack.shift();
        }
        this._lastStableUndoSnap = curSnap;
        this.syncUndoButtonUI();
      }
    }

    undoLastAction() {
      this._disarmClearConfirm();
      this._disarmFactoryConfirm();

      // Se havia uma edição recente ainda no debounce do autosave, desfaz direto p/ _lastStableUndoSnap!
      let targetSnap = null;
      const curSnap = this._captureUndoSnapshotString();
      if (
        this._autosaveTimer !== null &&
        this._lastStableUndoSnap !== null &&
        curSnap !== this._lastStableUndoSnap
      ) {
        clearTimeout(this._autosaveTimer);
        this._autosaveTimer = null;
        targetSnap = this._lastStableUndoSnap;
      } else if (this.undoStack.length > 0) {
        targetSnap = this.undoStack.pop();
        this._lastStableUndoSnap = targetSnap;
      }

      if (!targetSnap) {
        this.syncUndoButtonUI();
        return;
      }

      try {
        const payload = JSON.parse(targetSnap);
        this._isRestoringUndo = true;
        this.applyLiveSetPayload(payload, {
          persistLocal: true,
          syncUI: true,
          restartNeedle: false,
        });
        this._lastStableUndoSnap = this._captureUndoSnapshotString();
        this.syncUndoButtonUI();
        this.showLiveIoFeedback('↶ AÇÃO DESFEITA!', 'ok', 2200);
        this.audio.playUiClick(true);
      } catch (_) {
        this.showLiveIoFeedback('⚠ NÃO FOI POSSÍVEL DESFAZER', 'warn', 2400);
      } finally {
        this._isRestoringUndo = false;
      }
    }

    saveToLocalStorageNow() {
      if (this._autosaveTimer) {
        clearTimeout(this._autosaveTimer);
        this._autosaveTimer = null;
      }
      this._commitUndoCheckpoint();
      try {
        const json = JSON.stringify(this.serializeLiveSetPayload());
        window.localStorage.setItem(LIVE_SET_STORAGE_KEY, json);
      } catch (_) {
        // Ignora silenciosamente caso o navegador esteja em modo restrito sem storage
      }
    }

    scheduleAutosave() {
      if (this._autosaveTimer) {
        clearTimeout(this._autosaveTimer);
      }
      this._autosaveTimer = setTimeout(() => {
        this._autosaveTimer = null;
        this.saveToLocalStorageNow();
      }, 400);
      this.syncUndoButtonUI();
    }

    _loadInitialSavedOrSharedState() {
      // 1ª Prioridade: Link compartilhável na URL (?s=... ou legado #set=...)
      let urlToken = '';
      try {
        const params = new URLSearchParams(window.location.search || '');
        urlToken = (params.get('s') || '').trim();
      } catch (_) {}
      if (!urlToken) {
        const hash = window.location.hash || '';
        if (hash.startsWith('#set=')) {
          urlToken = hash.slice(5).trim();
        }
      }

      if (urlToken) {
        try {
          const decoded = this.decodeCompactLiveSetToken(urlToken);
          this.applyLiveSetPayload(decoded, { persistLocal: true, syncUI: false });
          this._initialBootSource = 'url';
          return;
        } catch (_) {
          // Se o link estiver truncado, tenta o localStorage abaixo
        }
      }

      // 2ª Prioridade: Última sessão salva automaticamente no navegador (localStorage)
      try {
        const raw = window.localStorage.getItem(LIVE_SET_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.applyLiveSetPayload(parsed, { persistLocal: false, syncUI: false });
          this._initialBootSource = 'autosave';
        }
      } catch (_) {
        // Mantém presets de fábrica
      }
    }

    _buildShareableFileIfSupported(blob, fullFileName, mimeType) {
      if (typeof File !== 'function' || !navigator.canShare || !navigator.share) {
        return null;
      }
      const mimeCandidates = [mimeType];
      if (mimeType === 'application/json') {
        mimeCandidates.push('text/plain');
      }
      for (let i = 0; i < mimeCandidates.length; i++) {
        try {
          const f = new File([blob], fullFileName, { type: mimeCandidates[i] });
          if (navigator.canShare({ files: [f] })) {
            return f;
          }
        } catch (_) {}
      }
      return null;
    }

    _getSanitizedModalFileName() {
      const opts = this._pendingSaveModal;
      if (!opts) return 'balinha-arquivo.json';
      const inputEl = document.getElementById('input-save-filename');
      let raw = inputEl ? String(inputEl.value || '').trim() : '';
      // Remove caracteres inválidos em sistemas de arquivos Windows/macOS/Android/iOS
      raw = raw.replace(/[\x00-\x1F<>:\x22/\\|?*]/g, '-').trim();
      const suffix = `.${opts.ext}`.toLowerCase();
      if (raw.toLowerCase().endsWith(suffix)) {
        raw = raw.slice(0, -suffix.length).trim();
      }
      raw = raw.replace(/\.+$/, '').trim();
      if (!raw) {
        raw = opts.suggestedBaseName || 'balinha-arquivo';
      }
      return `${raw}.${opts.ext}`;
    }

    openSaveFileModal(opts) {
      this._pendingSaveModal = opts;
      const modal = document.getElementById('save-file-modal');
      const titleEl = document.getElementById('save-modal-title');
      const inputEl = document.getElementById('input-save-filename');
      const extEl = document.getElementById('save-modal-ext');
      const hintEl = document.getElementById('save-modal-hint');
      const btnPicker = document.getElementById('btn-save-modal-picker');
      const btnDirect = document.getElementById('btn-save-modal-direct');

      if (!modal || !inputEl) {
        // Fallback de segurança caso o modal não exista
        this._triggerAnchorDownload(opts.blob, `${opts.suggestedBaseName}.${opts.ext}`);
        return;
      }

      if (titleEl) titleEl.textContent = opts.title || '💾 SALVAR ARQUIVO';
      inputEl.value = opts.suggestedBaseName || 'balinha-board';
      if (extEl) extEl.textContent = `.${opts.ext}`;

      const hasDesktopPicker = typeof window.showSaveFilePicker === 'function';
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
      const canMobileShareFile =
        !hasDesktopPicker &&
        this._buildShareableFileIfSupported(
          opts.blob,
          `${opts.suggestedBaseName}.${opts.ext}`,
          opts.mimeType
        ) !== null;

      if (btnPicker && btnDirect) {
        if (hasDesktopPicker) {
          btnPicker.hidden = false;
          btnPicker.textContent = '📁 ESCOLHER PASTA E SALVAR';
          btnDirect.textContent = '⬇ SALVAR EM DOWNLOADS';
          if (hintEl) {
            hintEl.textContent =
              'Edite o nome acima e escolha a pasta no computador ou baixe direto.';
          }
        } else if (canMobileShareFile) {
          btnPicker.hidden = false;
          btnPicker.textContent = '📁 ESCOLHER PASTA / ARQUIVOS';
          btnDirect.textContent = '⬇ BAIXAR EM DOWNLOADS';
          if (hintEl) {
            hintEl.textContent = isIOS
              ? 'Edite o nome e toque em "Escolher Pasta / Arquivos" → "Salvar em Arquivos".'
              : 'Edite o nome e escolha a pasta/app em "Escolher Pasta" ou baixe em Downloads.';
          }
        } else {
          btnPicker.hidden = true;
          btnDirect.textContent = '💾 SALVAR ARQUIVO';
          if (hintEl) {
            hintEl.textContent = 'Edite o nome acima para baixar o arquivo no seu dispositivo.';
          }
        }
      }

      modal.hidden = false;
      setTimeout(() => {
        try {
          inputEl.focus();
          inputEl.select();
        } catch (_) {}
      }, 30);
    }

    closeSaveFileModal() {
      const modal = document.getElementById('save-file-modal');
      if (modal) modal.hidden = true;
      this._pendingSaveModal = null;
    }

    _triggerAnchorDownload(blob, fileName) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }

    async _confirmSaveModalWithPicker() {
      const opts = this._pendingSaveModal;
      if (!opts) return;
      const fileName = this._getSanitizedModalFileName();

      // 1. PC (Chrome / Edge / Opera): janela nativa "Salvar Como..." p/ escolher qualquer pasta!
      if (typeof window.showSaveFilePicker === 'function') {
        try {
          const acceptMap = {};
          acceptMap[opts.mimeType] = [`.${opts.ext}`];
          const handle = await window.showSaveFilePicker({
            suggestedName: fileName,
            types: [
              {
                description: opts.pickerDesc || `Arquivo (.${opts.ext})`,
                accept: acceptMap,
              },
            ],
          });
          const writable = await handle.createWritable();
          await writable.write(opts.blob);
          await writable.close();
          this.closeSaveFileModal();
          this.showLiveIoFeedback(`💾 SALVO EM: ${handle.name || fileName}`, 'ok', 3800);
          this.audio.playUiClick(true);
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') {
            return;
          }
        }
      }

      // 2. Celular (iOS "Salvar em Arquivos" e Android "Gerenciador de Arquivos / Drive / Apps"):
      const shareFile = this._buildShareableFileIfSupported(opts.blob, fileName, opts.mimeType);
      if (shareFile) {
        try {
          await navigator.share({
            files: [shareFile],
            title: fileName,
          });
          this.closeSaveFileModal();
          this.showLiveIoFeedback(`💾 SALVO: ${fileName}`, 'ok', 3500);
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') {
            return;
          }
        }
      }

      // 3. Fallback caso o seletor nativo não esteja disponível
      this._confirmSaveModalDirectDownload();
    }

    _confirmSaveModalDirectDownload() {
      const opts = this._pendingSaveModal;
      if (!opts) return;
      const fileName = this._getSanitizedModalFileName();
      this._triggerAnchorDownload(opts.blob, fileName);
      this.closeSaveFileModal();
      this.showLiveIoFeedback(`💾 BAIXADO: ${fileName}`, 'ok', 3800);
      this.audio.playUiClick(true);
    }

    downloadLiveSetFile() {
      const payload = this.serializeLiveSetPayload();
      const jsonStr = JSON.stringify(payload, null, 2);
      const bpm = Math.round((this.config.sweepSpeedRadPerSec / TWO_PI) * 60 * 4);
      const noteKey = (NOTE_NAMES_PT[this.config.rootSemitone]?.key || 'C').replace('#', 's');
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      const baseName = `balinha-set-${bpm}bpm-${noteKey}-${stamp}`;

      this.saveToLocalStorageNow();
      this.audio.playUiClick(true);

      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      this.openSaveFileModal({
        title: '💾 SALVAR LIVE SET (.JSON)',
        suggestedBaseName: baseName,
        ext: 'json',
        mimeType: 'application/json',
        pickerDesc: 'Balinha Board Live Set (.json)',
        blob,
      });
    }

    importLiveSetFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result || '').trim();
          const parsed = JSON.parse(text);
          this.applyLiveSetPayload(parsed, { persistLocal: true, syncUI: true });
          if (window.location.search.includes('s=') || window.location.hash.startsWith('#set=')) {
            history.replaceState(null, '', window.location.pathname);
          }
          this.showLiveIoFeedback(`📂 SET CARREGADO: ${file.name}`, 'ok', 3500);
          this.audio.playUiClick(true);
        } catch (_) {
          this.showLiveIoFeedback('⚠ ARQUIVO .JSON INVÁLIDO OU CORROMPIDO', 'warn', 3800);
          this.audio.playUiClick(false);
        }
      };
      reader.onerror = () => {
        this.showLiveIoFeedback('⚠ ERRO AO LER O ARQUIVO', 'warn', 3500);
        this.audio.playUiClick(false);
      };
      reader.readAsText(file, 'utf-8');
    }

    copyShareableLiveSetLink() {
      try {
        const token = this.encodeCompactLiveSetToken();
        const baseClean = window.location.href.split('?')[0].split('#')[0];
        const shareUrl = `${baseClean}?s=${token}`;

        // 1. Copia sincronamente no mesmo tick do toque (100% compatível c/ Safari e Chrome no iPhone!)
        const syncOk = this._copyTextSyncIOS(shareUrl);

        // 2. Também grava pela Clipboard API moderna sem bloquear a resposta visual
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(shareUrl).catch(() => {});
        }

        // 3. Atualiza a barra de endereço usando ?s= (preservado em redirecionamentos iOS/Chrome)
        try {
          history.replaceState(null, '', `?s=${token}`);
        } catch (_) {}

        this.saveToLocalStorageNow();

        const btnShare = document.getElementById('btn-share-set');
        if (btnShare) {
          if (this._shareBtnTimer) clearTimeout(this._shareBtnTimer);
          btnShare.textContent = '✓ COPIADO!';
          btnShare.classList.add('is-copied');
          this._shareBtnTimer = setTimeout(() => {
            btnShare.textContent = 'LINK';
            btnShare.classList.remove('is-copied');
          }, 2200);
        }

        this.showLiveIoFeedback(
          syncOk || (navigator.clipboard && navigator.clipboard.writeText)
            ? '🔗 LINK DO SET COPIADO! SÓ COLAR E ENVIAR'
            : '🔗 LINK GERADO NA BARRA DE ENDEREÇO ACIMA!',
          'ok',
          3500
        );
        this.audio.playUiClick(true);
      } catch (_) {
        this.showLiveIoFeedback('⚠ NÃO FOI POSSÍVEL GERAR O LINK', 'warn', 3200);
      }
    }

    _copyTextSyncIOS(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      // Evita zoom automático do iOS (fontSize >= 16px) e contorna body { user-select: none } no WebKit!
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.width = '2em';
      ta.style.height = '2em';
      ta.style.padding = '0';
      ta.style.border = 'none';
      ta.style.outline = 'none';
      ta.style.boxShadow = 'none';
      ta.style.background = 'transparent';
      ta.style.opacity = '0.01';
      ta.style.fontSize = '16px';
      ta.style.userSelect = 'text';
      ta.style.webkitUserSelect = 'text';
      document.body.appendChild(ta);

      let copied = false;
      try {
        ta.focus({ preventScroll: true });
        ta.select();
        ta.setSelectionRange(0, text.length);
        copied = Boolean(document.execCommand('copy'));
      } catch (_) {
        copied = false;
      }
      document.body.removeChild(ta);
      return copied;
    }

    _disarmFactoryConfirm() {
      this._confirmFactoryArmed = false;
      if (this._confirmFactoryTimer) {
        clearTimeout(this._confirmFactoryTimer);
        this._confirmFactoryTimer = null;
      }
      const btn = document.getElementById('btn-factory-set');
      if (btn) {
        btn.classList.remove('is-confirming');
        btn.textContent = 'FÁBRICA';
      }
    }

    _disarmClearConfirm() {
      this._confirmClearArmed = false;
      if (this._confirmClearTimer) {
        clearTimeout(this._confirmClearTimer);
        this._confirmClearTimer = null;
      }
      const btn = document.getElementById('btn-clear');
      if (btn) {
        btn.classList.remove('is-confirming');
        btn.textContent = 'LIMPAR TUDO';
      }
    }

    restoreFactoryLiveSet() {
      this._disarmFactoryConfirm();
      const defaultScenes = this._createDefaultScenes();
      for (let i = 0; i < defaultScenes.length; i++) {
        this.applyDrumPresetToScene(defaultScenes[i], defaultScenes[i].drumStyle);
      }
      const factoryPayload = {
        app: 'balinha-board',
        version: 1,
        global: {
          sweepSpeedRadPerSec: Math.PI,
          rootSemitone: 0,
          scaleKey: 'minor_pentatonic',
          baseOctave: 3,
          octaves: 2,
          themeMode: this.config.themeMode,
        },
        activeSceneIdx: 0,
        scenes: defaultScenes,
      };
      this.applyLiveSetPayload(factoryPayload, { persistLocal: true, syncUI: true });
      if (window.location.search.includes('s=') || window.location.hash.startsWith('#set=')) {
        history.replaceState(null, '', window.location.pathname);
      }
      this.showLiveIoFeedback('↺ PRESETS DE FÁBRICA RESTAURADOS!', 'ok', 3200);
      this.audio.playUiClick(true);
    }

    // ========================================================================
    // 0. POTE DE VIDRO DE BALINHAS 16-BIT + 1. JARDIM + 2. AQUÁRIO
    // ========================================================================
    _getJarSpanAtY(y) {
      // Boca aberta no topo (y=2..6), pescoço (y=7..9), corpo arredondado largo (y=10..48), fundo curvo (y=49..50)
      if (y < 2 || y > 50) return null;
      if (y <= 5) return [56, 200]; // Aro de vidro largo da boca do pote
      if (y <= 8) return [60, 196]; // Pescoço do pote
      if (y === 9) return [54, 202];
      if (y === 10) return [50, 206];
      if (y === 11) return [48, 208];
      if (y <= 45) return [46, 210]; // Corpo largo de vidro
      if (y === 46) return [48, 208];
      if (y === 47) return [50, 206];
      if (y === 48) return [54, 202];
      if (y === 49) return [60, 196];
      return [68, 188]; // Base espessa apoiada na prateleira
    }

    initCandyJarBackdrop() {
      // 1) Fundo opaco da doceria retrô + parede traseira do pote de vidro
      this.candyJarBgCanvas = document.createElement('canvas');
      this.candyJarBgCanvas.width = GARDEN_W;
      this.candyJarBgCanvas.height = GARDEN_H;
      const bCtx = this.candyJarBgCanvas.getContext('2d');
      bCtx.imageSmoothingEnabled = false;

      // Papel de parede listradinho pastel/cacau suave de confeitaria (256x50)
      for (let y = 0; y < 50; y++) {
        for (let x = 0; x < GARDEN_W; x++) {
          const stripe = Math.floor(x / 10) % 2 === 0;
          const b = BAYER_4X4[y & 3][x & 3];
          if (y < 14) {
            bCtx.fillStyle = stripe ? '#241c19' : '#1b1412';
          } else {
            bCtx.fillStyle = stripe
              ? b > 9
                ? '#2e2320'
                : '#261d1a'
              : '#1d1614';
          }
          bCtx.fillRect(x, y, 1, 1);
        }
      }

      // Estrelinhas doces pastel nas laterais fora do pote
      const sideTwinkles = [
        [16, 12, '#ffd580'],
        [30, 28, '#ffc8b8'],
        [20, 40, '#a3e4f5'],
        [238, 14, '#ffd580'],
        [225, 30, '#a8ebd0'],
        [240, 41, '#ffc8b8'],
      ];
      sideTwinkles.forEach(([sx, sy, col]) => {
        bCtx.fillStyle = col;
        bCtx.fillRect(sx - 1, sy, 3, 1);
        bCtx.fillRect(sx, sy - 1, 1, 3);
        bCtx.fillStyle = '#ffffff';
        bCtx.fillRect(sx, sy, 1, 1);
      });

      // Prateleira de madeira biscoito/pêssego suave na base (y = 50..55)
      for (let x = 0; x < GARDEN_W; x++) {
        bCtx.fillStyle = x % 4 === 0 ? '#ffd580' : '#d1a377';
        bCtx.fillRect(x, 50, 1, 1);
        bCtx.fillStyle = '#75533d';
        bCtx.fillRect(x, 51, 1, 2);
        bCtx.fillStyle = (x + 2) % 16 === 0 ? '#261b16' : '#422f25';
        bCtx.fillRect(x, 53, 1, 3);
      }

      // Sombra do pote na prateleira
      bCtx.fillStyle = '#261a14';
      bCtx.fillRect(58, 51, 140, 1);

      // Interior traseiro translúcido do pote de vidro + bordas laterais
      for (let y = 2; y <= 50; y++) {
        const span = this._getJarSpanAtY(y);
        if (!span) continue;
        const [xL, xR] = span;

        for (let x = xL; x <= xR; x++) {
          const edgeDist = Math.min(x - xL, xR - x);
          if (edgeDist === 0) {
            bCtx.fillStyle = '#73bfe6';
          } else if (edgeDist === 1) {
            bCtx.fillStyle = y <= 5 || y >= 48 ? '#d6f7ff' : '#3d7fa8';
          } else if (y >= 48) {
            // Fundo espesso de vidro do pote
            bCtx.fillStyle = y === 48 ? '#4a8cb5' : '#8ce6ff';
          } else if (y <= 4) {
            // Parede traseira do aro aberto da boca do pote
            bCtx.fillStyle = y === 2 ? '#c9f5ff' : '#263b54';
          } else {
            // Vidro escuro levemente azulado/rosado p/ alto contraste das balinhas!
            const b = BAYER_4X4[y & 3][x & 3];
            bCtx.fillStyle = b > 10 ? '#241633' : '#1a0d26';
          }
          bCtx.fillRect(x, y, 1, 1);
        }
      }

      // 2) Camada frontal transparente do Vidro (desenhada POR CIMA das balinhas!)
      this.candyJarFgCanvas = document.createElement('canvas');
      this.candyJarFgCanvas.width = GARDEN_W;
      this.candyJarFgCanvas.height = GARDEN_H;
      const fCtx = this.candyJarFgCanvas.getContext('2d');
      fCtx.imageSmoothingEnabled = false;

      // Aro frontal reluzente da boca aberta do pote (as balinhas passam por dentro!)
      fCtx.fillStyle = '#8ce6ff';
      fCtx.fillRect(56, 5, 145, 1);
      fCtx.fillStyle = '#ffffff';
      fCtx.fillRect(62, 5, 38, 1);
      fCtx.fillRect(166, 5, 24, 1);

      // Brilho especular vertical curvo na parede esquerda e direita do pote
      for (let y = 12; y <= 44; y++) {
        fCtx.fillStyle = y < 38 ? 'rgba(255, 255, 255, 0.78)' : 'rgba(140, 230, 255, 0.55)';
        fCtx.fillRect(51, y, 2, 1);
        if (y % 2 === 0 && y < 34) {
          fCtx.fillStyle = 'rgba(180, 245, 255, 0.35)';
          fCtx.fillRect(54, y, 1, 1);
        }
        fCtx.fillStyle = 'rgba(140, 230, 255, 0.45)';
        fCtx.fillRect(205, y, 1, 1);
      }

      // Reflexos diagonais sutis na frente do vidro (passam por cima dos pacotinhos!)
      fCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      for (let i = 0; i < 22; i++) {
        fCtx.fillRect(88 + i, 15 + i, 2, 1);
        if (i < 14) {
          fCtx.fillRect(148 + i, 20 + i, 1, 1);
        }
      }

      // Base de vidro espessa na frente das balinhas mais baixas
      fCtx.fillStyle = 'rgba(180, 245, 255, 0.55)';
      fCtx.fillRect(62, 49, 132, 1);
      fCtx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      fCtx.fillRect(72, 49, 44, 1);
    }

    spawnCandySparkles(x, y, palette, count = 3) {
      const colors = ['#ffffff', '#fff280', palette.P3, palette.C2 || '#ffb8e6'];
      for (let i = 0; i < count; i++) {
        if (this.jarSparkles.length >= MAX_HABITAT_PARTICLES) {
          this.jarSparkles.shift();
        }
        const ang = -Math.PI * (0.15 + Math.random() * 0.7);
        const spd = 8 + Math.random() * 14;
        this.jarSparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 4,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.3,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }

    dropCandyInJar(palette, template, accented = false) {
      const living = this.jarCandies.filter((c) => c.state === 'living');

      while (living.length >= this.config.maxHabitatItems && living.length > 0) {
        const oldest = living.shift();
        oldest.state = 'fading';
        oldest.fadeAge = 0;
        this.spawnCandySparkles(oldest.x, oldest.y, oldest.palette, 3);
      }

      // Escolhe X dentro da boca do pote (66..190) espalhando de forma equilibrada
      let bestX = 68 + Math.random() * 120;
      if (living.length > 0) {
        let bestScore = -Infinity;
        for (let attempt = 0; attempt < 10; attempt++) {
          const candX = 64 + Math.random() * 128;
          let minDx = Infinity;
          let stackCount = 0;
          for (let i = 0; i < living.length; i++) {
            const dx = Math.abs(candX - living[i].x);
            if (dx < minDx) minDx = dx;
            if (dx < 14) stackCount++;
          }
          const score = minDx - stackCount * 12;
          if (score > bestScore) {
            bestScore = score;
            bestX = candX;
          }
        }
      }

      // Calcula altura de repouso empilhando suavemente sobre outras balinhas próximas no fundo do pote
      let targetY = 42 + Math.floor(Math.random() * 2);
      for (let i = 0; i < living.length; i++) {
        const other = living[i];
        const dx = Math.abs(bestX - other.x);
        if (dx < 12) {
          const stackedY = other.targetY - (dx < 7 ? 7 : 5);
          if (stackedY < targetY) {
            targetY = stackedY;
          }
        }
      }
      targetY = Math.max(20, Math.min(43, targetY));

      this.jarCandies.push({
        x: Math.round(bestX),
        y: -4,
        vy: accented ? 36 : 24,
        targetY,
        bounces: 0,
        settled: false,
        flipX: Math.random() < 0.5,
        palette,
        template,
        age: 0,
        state: 'living',
        fadeAge: 0,
        fadeDuration: 0.55,
      });
    }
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

    initWormSoilBackdrop() {
      this.wormSoilBgCanvas = document.createElement('canvas');
      this.wormSoilBgCanvas.width = GARDEN_W;
      this.wormSoilBgCanvas.height = GARDEN_H;
      const wCtx = this.wormSoilBgCanvas.getContext('2d');
      wCtx.imageSmoothingEnabled = false;

      // 1) Céu entardecer rosado-pastel aconchegante acima da grama (y = 0..14)
      const duskSky = ['#241215', '#33191d', '#452227', '#592d32'];
      for (let y = 0; y < 15; y++) {
        const pos = (y / 14) * (duskSky.length - 1);
        const idx = Math.floor(pos);
        const frac = pos - idx;
        for (let x = 0; x < GARDEN_W; x++) {
          const bayer = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
          const cIdx = Math.min(duskSky.length - 1, idx + (frac > bayer ? 1 : 0));
          wCtx.fillStyle = duskSky[cIdx];
          wCtx.fillRect(x, y, 1, 1);
        }
      }

      // 2) Corte transversal de terra rica em camadas com túneis sutis (y = 15..55)
      const soilLayers = ['#5c3424', '#4a291c', '#3d2016', '#301810', '#24110b'];
      for (let y = 15; y < GARDEN_H; y++) {
        const wave = Math.sin(y * 0.25) * 1.2;
        const pos = ((y - 15) / (GARDEN_H - 16)) * (soilLayers.length - 1);
        const idx = Math.floor(pos);
        const frac = pos - idx;

        for (let x = 0; x < GARDEN_W; x++) {
          const bayer = (BAYER_4X4[y & 3][(x + Math.round(wave)) & 3] + 0.5) / 16;
          let cIdx = Math.min(soilLayers.length - 1, idx + (frac > bayer ? 1 : 0));

          // Galeria/túnel sinuoso suave na terra onde as minhocas adoram passear
          const tunnelA = Math.abs(y - (28 + Math.sin(x * 0.055) * 4.5));
          const tunnelB = Math.abs(y - (42 + Math.cos(x * 0.042 + 1.4) * 3.8));
          if (tunnelA < 2.2 || tunnelB < 2.0) {
            cIdx = Math.min(soilLayers.length - 1, cIdx + 1);
          }

          wCtx.fillStyle = soilLayers[cIdx];
          wCtx.fillRect(x, y, 1, 1);
        }
      }

      // 3) Graminha fofa na superfície + raízes fininhas descendo na terra
      for (let x = 0; x < GARDEN_W; x++) {
        const surfY = 14 + ((x * 5 + 2) % 3 === 0 ? 0 : 1);
        const bladeH = (x * 7) % 4 === 0 ? 3 : 2;
        wCtx.fillStyle = (x & 1) === 0 ? '#46b868' : '#2f8c4c';
        wCtx.fillRect(x, surfY - bladeH + 1, 1, bladeH);
        wCtx.fillStyle = '#6e3f2c';
        wCtx.fillRect(x, surfY + 1, 1, 1);

        // Raízes delicadas a cada alguns pixels
        if ((x + 5) % 23 === 0) {
          const rLen = 4 + (x % 5);
          let rx = x;
          for (let r = 0; r < rLen; r++) {
            wCtx.fillStyle = r < 2 ? '#8c583a' : '#694029';
            wCtx.fillRect(rx, 16 + r, 1, 1);
            if (r % 2 === 1) rx += x % 2 === 0 ? 1 : -1;
          }
        }
      }

      // 4) Pedrinhas enterradas e 2 mini-cogumelos vermelhinhos na superfície!
      const pebbles = [
        [28, 24], [64, 36], [102, 48], [144, 23], [182, 39], [224, 31], [242, 47],
      ];
      pebbles.forEach(([px, py]) => {
        wCtx.fillStyle = '#8c7670';
        wCtx.fillRect(px, py, 2, 1);
        wCtx.fillStyle = '#baa59e';
        wCtx.fillRect(px, py, 1, 1);
      });

      const drawMushroom = (mx, my) => {
        wCtx.fillStyle = '#fff0e6';
        wCtx.fillRect(mx, my - 2, 2, 2);
        wCtx.fillStyle = '#e85d68';
        wCtx.fillRect(mx - 1, my - 4, 4, 2);
        wCtx.fillRect(mx, my - 5, 2, 1);
        wCtx.fillStyle = '#ffffff';
        wCtx.fillRect(mx - 1, my - 4, 1, 1);
        wCtx.fillRect(mx + 1, my - 5, 1, 1);
      };
      drawMushroom(38, 14);
      drawMushroom(214, 14);

      this.wormFireflies = [];
      for (let i = 0; i < 10; i++) {
        this.wormFireflies.push({
          x: 12 + ((i * 27 + 9) % (GARDEN_W - 24)),
          y: 3 + ((i * 7 + 2) % 8),
          phase: i * 1.4,
          color: i % 2 === 0 ? '#ffe0a3' : '#ffb8c2',
        });
      }
    }

    spawnSoilCrumbs(x, y, count = 3) {
      const colors = ['#8c563c', '#6e3f2b', '#b57b5e', '#d9a384'];
      for (let i = 0; i < count; i++) {
        if (this.soilCrumbs.length >= MAX_HABITAT_PARTICLES) {
          this.soilCrumbs.shift();
        }
        const ang = -Math.PI * (0.15 + Math.random() * 0.7);
        const spd = 6 + Math.random() * 11;
        this.soilCrumbs.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 3,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }

    spawnWormInSoil(palette, template, accented = false) {
      const living = this.soilWorms.filter((w) => w.state === 'living');

      while (living.length >= this.config.maxHabitatItems && living.length > 0) {
        const oldest = living.shift();
        oldest.state = 'fading';
        oldest.fadeAge = 0;
        this.spawnSoilCrumbs(oldest.x, oldest.y + 2, 3);
      }

      const x = 16 + Math.random() * (GARDEN_W - 32);
      // Algumas rastejam pertinho da grama (y ~ 15..18) e outras nos túneis subterrâneos (y ~ 22..48)!
      const onSurface = Math.random() < 0.28;
      const y = onSurface ? 14 + Math.random() * 3 : 21 + Math.random() * 27;
      const facingRight = Math.random() < 0.5;
      const speed = (accented ? 10.5 : 6.8) + Math.random() * 6.5;

      this.soilWorms.push({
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
        crawlPhase: Math.random() * TWO_PI,
        crawlSpeed: 5.5 + Math.random() * 2.8,
        crumbTimer: 0.7 + Math.random() * 1.6,
      });
      this.spawnSoilCrumbs(x, y + 2, 3);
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

      const livingCandies = this.jarCandies.filter((c) => c.state === 'living');
      while (livingCandies.length > maxLim) {
        const oldest = livingCandies.shift();
        oldest.state = 'fading';
        oldest.fadeAge = 0;
        this.spawnCandySparkles(oldest.x, oldest.y, oldest.palette, 3);
      }

      const livingWorms = this.soilWorms.filter((w) => w.state === 'living');
      while (livingWorms.length > maxLim) {
        const oldest = livingWorms.shift();
        oldest.state = 'fading';
        oldest.fadeAge = 0;
        this.spawnSoilCrumbs(oldest.x, oldest.y + 2, 3);
      }
    }

    updateHabitat(dt) {
      // Compactação in-place (zero alocação de arrays p/ Garbage Collector!)
      let wCandies = 0;
      for (let i = 0; i < this.jarCandies.length; i++) {
        const c = this.jarCandies[i];
        c.age += dt;
        if (c.state === 'fading') {
          c.fadeAge += dt;
          if (c.fadeAge >= c.fadeDuration) continue;
        }

        if (!c.settled) {
          c.vy += 175 * dt;
          c.y += c.vy * dt;
          if (c.y >= c.targetY) {
            c.y = c.targetY;
            if (c.bounces === 0) {
              this.spawnCandySparkles(c.x, c.y - 2, c.palette, 3);
            }
            if (Math.abs(c.vy) > 18 && c.bounces < 2) {
              c.vy = -c.vy * 0.34;
              c.bounces++;
            } else {
              c.vy = 0;
              c.settled = true;
            }
          }
        }
        this.jarCandies[wCandies++] = c;
      }
      this.jarCandies.length = wCandies;

      let wCSparks = 0;
      for (let i = 0; i < this.jarSparkles.length; i++) {
        const sp = this.jarSparkles[i];
        sp.life += dt;
        if (sp.life < sp.maxLife) {
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vy += 32 * dt;
          this.jarSparkles[wCSparks++] = sp;
        }
      }
      this.jarSparkles.length = wCSparks;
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

      let wWorms = 0;
      for (let i = 0; i < this.soilWorms.length; i++) {
        const wm = this.soilWorms[i];
        wm.age += dt;
        if (wm.state === 'fading') {
          wm.fadeAge += dt;
          if (wm.fadeAge >= wm.fadeDuration) continue;
        }

        // Movimento sanfoninha realista: estica mais rápido na fase positiva da onda!
        const pulse = 0.45 + 0.85 * Math.max(0, Math.sin(this.elapsedTime * wm.crawlSpeed + wm.crawlPhase));
        wm.x += (wm.facingRight ? 1 : -1) * wm.speed * pulse * dt;
        if (wm.x >= GARDEN_W - 11) {
          wm.x = GARDEN_W - 11;
          wm.facingRight = false;
        } else if (wm.x <= 11) {
          wm.x = 11;
          wm.facingRight = true;
        }

        wm.crumbTimer -= dt;
        if (wm.crumbTimer <= 0 && this.soilCrumbs.length < MAX_HABITAT_PARTICLES) {
          wm.crumbTimer = 1.4 + Math.random() * 2.2;
          const tailX = wm.x + (wm.facingRight ? -5 : 5);
          this.spawnSoilCrumbs(tailX, wm.y + 2, 1);
        }

        this.soilWorms[wWorms++] = wm;
      }
      this.soilWorms.length = wWorms;

      let wCrumbs = 0;
      for (let i = 0; i < this.soilCrumbs.length; i++) {
        const cr = this.soilCrumbs[i];
        cr.life += dt;
        if (cr.life < cr.maxLife) {
          cr.x += cr.vx * dt;
          cr.y += cr.vy * dt;
          cr.vy += 38 * dt;
          this.soilCrumbs[wCrumbs++] = cr;
        }
      }
      this.soilCrumbs.length = wCrumbs;
    }

    renderHabitat() {
      const gCtx = this.gardenCtx;

      if (this.config.themeMode === 'worms') {
        gCtx.drawImage(this.wormSoilBgCanvas, 0, 0);

        for (let i = 0; i < this.wormFireflies.length; i++) {
          const ff = this.wormFireflies[i];
          if (Math.sin(this.elapsedTime * 2.2 + ff.phase) > -0.1) {
            gCtx.fillStyle = ff.color;
            gCtx.fillRect(ff.x, ff.y, 1, 1);
          }
        }

        for (let i = 0; i < this.soilWorms.length; i++) {
          drawSoilWorm(gCtx, this.soilWorms[i], this.elapsedTime);
        }

        for (let i = 0; i < this.soilCrumbs.length; i++) {
          const cr = this.soilCrumbs[i];
          gCtx.fillStyle = cr.color;
          gCtx.fillRect(Math.round(cr.x), Math.round(cr.y), 1, 1);
        }
        return;
      }

      if (this.config.themeMode === 'candies') {
        gCtx.drawImage(this.candyJarBgCanvas, 0, 0);

        for (let i = 0; i < this.jarCandies.length; i++) {
          drawJarCandy(gCtx, this.jarCandies[i]);
        }

        for (let i = 0; i < this.jarSparkles.length; i++) {
          const sp = this.jarSparkles[i];
          if (sp.life / sp.maxLife > 0.7 && (Math.floor(sp.life * 28) & 1) === 1) continue;
          gCtx.fillStyle = sp.color;
          gCtx.fillRect(Math.round(sp.x), Math.round(sp.y), 1, 1);
        }

        // Vidro translúcido e reflexos na frente das balinhas!
        gCtx.drawImage(this.candyJarFgCanvas, 0, 0);
        return;
      }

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

    getSceneAnchorSweptForUI(sceneIdx = this.editingSceneIdx) {
      if (sceneIdx === this.playingSceneIdx) {
        return this.sceneAnchorSwept;
      }
      if (sceneIdx === this.queuedSceneIdx && this.queuedSwitchSwept !== null) {
        return this.queuedSwitchSwept;
      }
      return 0;
    }

    stepToAngle(stepIndex, totalSteps, loopFactor = 1, anchorSwept = null) {
      const anchor =
        anchorSwept !== null ? anchorSwept : this.getSceneAnchorSweptForUI();
      const baseAngle = (this.northAngle + (anchor % TWO_PI)) % TWO_PI;
      const loopSpan = loopFactor * TWO_PI;
      return (baseAngle + (stepIndex / totalSteps) * loopSpan) % TWO_PI;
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
      const anchor = this.getSceneAnchorSweptForUI();
      const baseAngle = (this.northAngle + (anchor % TWO_PI)) % TWO_PI;
      const rel = (angle - baseAngle + TWO_PI) % TWO_PI;

      if (lf === 0.5) {
        const halfOffset = rel >= Math.PI ? Math.PI : 0;
        const relHalf = rel - halfOffset;
        const sIdx = Math.round((relHalf / Math.PI) * totalSteps) % totalSteps;
        const snappedAngle =
          (baseAngle + halfOffset + (sIdx / totalSteps) * Math.PI) % TWO_PI;
        return { sIdx, snappedAngle };
      }

      if (lf === 2) {
        const sRelCur = Math.max(0, this.totalRadiansSwept - anchor);
        const curRel = sRelCur % TWO_PI;
        const ahead = (rel - curRel + TWO_PI) % TWO_PI;
        const uPoint = sRelCur + ahead;
        const phase4Pi = uPoint % (4 * Math.PI);
        const sIdx = Math.round((phase4Pi / (4 * Math.PI)) * totalSteps) % totalSteps;
        const snappedAngle = this.stepToAngle(sIdx, totalSteps, 2, anchor);
        return { sIdx, snappedAngle };
      }

      const sIdx = Math.round((rel / TWO_PI) * totalSteps) % totalSteps;
      const snappedAngle = this.stepToAngle(sIdx, totalSteps, 1, anchor);
      return { sIdx, snappedAngle };
    }

    sweptToCurrentStepFloor(totalSteps, loopFactor = 1) {
      const loopSpan = (loopFactor || 1) * TWO_PI;
      const sRel = Math.max(0, this.totalRadiansSwept - this.sceneAnchorSwept);
      const phase = sRel % loopSpan;
      return Math.floor((phase / loopSpan) * totalSteps) % totalSteps;
    }

    resolveBaseDrumPresetKeyForScene(scene, styleKey) {
      if (styleKey !== 'follow') return styleKey;

      const synth1 = scene.synths[0];
      if (synth1.spawnMode === 'random') return 'house_4x4';

      switch (synth1.rhythmPresetKey) {
        case 'uk_garage_2step':
        case 'mel_ukg_chords':
        case 'mel_kawaii_hook':
          return 'uk_2step';
        case 'acid_line':
        case 'mel_acid_hypno':
        case 'mel_trance_gate':
          return 'acid_techno';
        case 'dub_offbeat':
        case 'mel_dub_echo':
          return 'dub_onedrop';
        case 'mel_walking_funk':
          return 'synthwave_80s';
        case 'mel_arcade_boss':
          return 'jungle_amen';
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

    applyDrumPresetToScene(scene, styleKey) {
      scene.drumStyle = styleKey;
      if (styleKey !== 'custom') {
        const resolved = this.resolveBaseDrumPresetKeyForScene(scene, styleKey);
        const template = DRUM_PRESET_PATTERNS[resolved] || DRUM_PRESET_PATTERNS.house_4x4;
        DRUM_SAMPLES.forEach((sample) => {
          const oneTurn = adaptPatternToLength(template[sample], scene.drumBaseSteps);
          scene.drumTracks[sample] = resizeArrayByLoopLength(
            oneTurn,
            scene.drumSteps,
            0
          );
        });
      }
    }

    applyDrumPreset(styleKey, refreshUI = true) {
      const sc = this.getEditScene();
      this.applyDrumPresetToScene(sc, styleKey);
      if (!this.isEditingLive() && this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextDrumStepScheduled = -1;
      }
      if (refreshUI) {
        this.syncDrumSequencerUI();
      }
    }

    setDrumCompassoSteps(newBaseSteps) {
      const sc = this.getEditScene();
      if (newBaseSteps === sc.drumBaseSteps) return;
      sc.drumBaseSteps = newBaseSteps;
      const newTotal = Math.max(2, Math.round(sc.drumBaseSteps * sc.drumLoopFactor));
      sc.drumSteps = newTotal;

      if (this.isEditingLive()) {
        const drumStepRad = (sc.drumLoopFactor * TWO_PI) / sc.drumSteps;
        const sRel = Math.max(0, this.totalRadiansSwept - this.sceneAnchorSwept);
        this.lastDrumGlobalStep = Math.floor(sRel / drumStepRad);
        this.lastScheduledDrumGlobalStep = this.lastDrumGlobalStep;
        // Se havia troca agendada esperando o compasso atual terminar, mantém o mesmo fim de compasso
      } else if (this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextDrumStepScheduled = -1;
      }

      if (sc.drumStyle === 'custom') {
        DRUM_SAMPLES.forEach((sample) => {
          sc.drumTracks[sample] = adaptPatternToLength(sc.drumTracks[sample], newTotal);
        });
      } else {
        this.applyDrumPresetToScene(sc, sc.drumStyle);
      }

      this.buildDrumStepGridUI();
      this.syncDrumSequencerUI();
    }

    setDrumLoopFactor(newFactor) {
      const sc = this.getEditScene();
      if (![0.5, 1, 2].includes(newFactor) || newFactor === sc.drumLoopFactor) return;
      sc.drumLoopFactor = newFactor;
      const newTotal = Math.max(2, Math.round(sc.drumBaseSteps * sc.drumLoopFactor));

      DRUM_SAMPLES.forEach((sample) => {
        sc.drumTracks[sample] = resizeArrayByLoopLength(sc.drumTracks[sample], newTotal, 0);
      });

      sc.drumSteps = newTotal;

      if (this.isEditingLive()) {
        const drumStepRad = (sc.drumLoopFactor * TWO_PI) / sc.drumSteps;
        const sRel = Math.max(0, this.totalRadiansSwept - this.sceneAnchorSwept);
        this.lastDrumGlobalStep = Math.floor(sRel / drumStepRad);
        this.lastScheduledDrumGlobalStep = this.lastDrumGlobalStep;
      } else if (this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextDrumStepScheduled = -1;
      }

      this.buildDrumStepGridUI();
      this.syncDrumSequencerUI();
    }

    _fireDrumVisuals(piece, scene = this.getPlayScene()) {
      if (!this.audio.enabled || !scene.drumEnabled || !this.audio.isReady()) return;
      if (piece === 'kick') {
        this.kickPulse = 1.0;
      }
      if (this.drumLedTimers[piece] !== undefined) {
        this.drumLedTimers[piece] = piece === 'oh' ? 0.18 : 0.12;
      }
    }

    _getDrumPieceVol(scene, piece) {
      if (scene && scene.drumPieceVolumes && scene.drumPieceVolumes[piece] !== undefined) {
        return scene.drumPieceVolumes[piece];
      }
      return 1.0;
    }

    _fireDrum(piece, velocity = 1.0, echo = false, whenTime = null, scene = this.getEditScene()) {
      const pieceVol = this._getDrumPieceVol(scene, piece);
      if (pieceVol <= 0.001) return;
      const override = {
        enabled: scene.drumEnabled,
        kit: scene.drumKit,
        volume: scene.drumVolume,
      };
      this.audio.playDrumHit(piece, velocity * pieceVol, echo, whenTime, override);
      if (whenTime === null) {
        this._fireDrumVisuals(piece, scene);
      }
    }

    scheduleDrumStepAudioForScene(scene, stepIdx, whenTime) {
      if (!scene || !scene.drumEnabled) return;
      const override = {
        enabled: scene.drumEnabled,
        kit: scene.drumKit,
        volume: scene.drumVolume,
      };
      for (let i = 0; i < DRUM_SAMPLES.length; i++) {
        const sample = DRUM_SAMPLES[i];
        const level = scene.drumTracks[sample][stepIdx] || 0;
        if (level <= 0) continue;
        const pieceVol = this._getDrumPieceVol(scene, sample);
        if (pieceVol <= 0.001) continue;
        const isAccented = level >= 2;
        const vel = (isAccented ? 1.15 : 0.92) * pieceVol;
        this.audio.playDrumHit(sample, vel, isAccented, whenTime, override);
      }
    }

    triggerDrumStepVisualOnly(stepIdx) {
      const ps = this.getPlayScene();
      if (!ps.drumEnabled) return;
      for (let i = 0; i < DRUM_SAMPLES.length; i++) {
        const sample = DRUM_SAMPLES[i];
        if (
          (ps.drumTracks[sample][stepIdx] || 0) > 0 &&
          this._getDrumPieceVol(ps, sample) > 0.001
        ) {
          this._fireDrumVisuals(sample, ps);
        }
      }
    }

    triggerDrumStep(stepIdx) {
      const ps = this.getPlayScene();
      if (!ps.drumEnabled) return;

      for (let i = 0; i < DRUM_SAMPLES.length; i++) {
        const sample = DRUM_SAMPLES[i];
        const level = ps.drumTracks[sample][stepIdx] || 0;
        if (level <= 0) continue;

        const isAccented = level >= 2;
        const vel = isAccented ? 1.15 : 0.92;
        this._fireDrum(sample, vel, isAccented, null, ps);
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
      const pal = RADAR_THEME_PALETTES[this.config.themeMode] || RADAR_THEME_PALETTES.flowers;
      this.activeRadarColors = pal;
      const numLevels = pal.phosphor.length - 1;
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
      const exteriorList = [];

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
            this.frameBuffer[idx] = pal.outside;
            exteriorList.push(idx);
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
                ? pal.bezelLight
                : pType === 5
                ? pal.bezelMid
                : pal.bezelDark;
            exteriorList.push(idx);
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
      this.exteriorIndices = new Uint32Array(exteriorList);
    }

    applyRadarThemePalette(mode) {
      const pal = RADAR_THEME_PALETTES[mode] || RADAR_THEME_PALETTES.flowers;
      this.activeRadarColors = pal;
      if (!this.exteriorIndices || !this.frameBuffer || !this.basePixelType) return;
      const ext = this.exteriorIndices;
      const bTypes = this.basePixelType;
      const buf = this.frameBuffer;
      for (let k = 0, len = ext.length; k < len; k++) {
        const idx = ext[k];
        const pt = bTypes[idx];
        buf[idx] =
          pt === 0
            ? pal.outside
            : pt === 6
            ? pal.bezelLight
            : pt === 5
            ? pal.bezelMid
            : pal.bezelDark;
      }
      this.lastRenderTimestamp = 0;
    }

    clampScaleOctaveBounds() {
      // Base permitida: 1..5 (X1..X5); oitavas acima: 1..5, nunca ultrapassando a oitava 6 (X6)!
      this.config.baseOctave = Math.max(1, Math.min(5, this.config.baseOctave || 3));
      const maxOctavesAbove = Math.min(5, 6 - this.config.baseOctave);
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

      // Garante que qualquer nota fixa nos passos das 3 cenas permaneça dentro da escala atualizada!
      this.scenes.forEach((sc) => {
        sc.synths.forEach((syn) => {
          if (syn.arpCursor >= this.scaleNotes.length) {
            syn.arpCursor = 0;
          }
          for (let i = 0; i < syn.stepNotes.length; i++) {
            if (syn.stepNotes[i] !== null && syn.stepNotes[i] > maxIdx) {
              syn.stepNotes[i] = maxIdx;
            }
          }
        });
      });

      this.rebuildRadarGrid();

      const playScene = this.getPlayScene();
      if (snapExisting && this.targets.length > 0) {
        for (let i = 0; i < this.targets.length; i++) {
          const t = this.targets[i];
          let noteInfo = null;

          if (t.rhythmStep !== null) {
            const syn = playScene.synths[t.synthIdx];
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

    hasPendingGlobalStepInList(targetList, synthIdx, globalStep) {
      for (let i = 0; i < targetList.length; i++) {
        const t = targetList[i];
        if (t.synthIdx === synthIdx && t.globalStep === globalStep) return true;
      }
      return false;
    }

    _makeTargetObject(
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

      return {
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
      };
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
      this.targets.push(
        this._makeTargetObject(
          synthIdx,
          noteInfo,
          angle,
          rhythmStep,
          isChord,
          globalStep,
          targetSwept
        )
      );
      this.stats.spawned++;
    }

    spawnGlobalRhythmStepOnList(
      scene,
      targetList,
      anchorSwept,
      synthIdx,
      globalStep
    ) {
      const synth = scene.synths[synthIdx];
      if (!synth || !synth.enabled) return;

      const totalSteps = synth.rhythmSteps;
      const stepIndex = ((globalStep % totalSteps) + totalSteps) % totalSteps;
      const level = synth.rhythmPattern[stepIndex] || 0;
      if (level <= 0) return;
      if (this.hasPendingGlobalStepInList(targetList, synthIdx, globalStep)) return;

      const stepRad = this.getSynthStepRad(synth);
      const targetSwept = anchorSwept + globalStep * stepRad;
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

      targetList.push(
        this._makeTargetObject(
          synthIdx,
          noteInfo,
          angle,
          stepIndex,
          isChord,
          globalStep,
          targetSwept
        )
      );
    }

    spawnGlobalRhythmStep(synthIdx, globalStep) {
      if (this.queuedSceneIdx !== null && this.queuedSwitchSwept !== null) {
        const ps = this.getPlayScene();
        const syn = ps.synths[synthIdx];
        if (syn) {
          const tSwept = this.sceneAnchorSwept + globalStep * this.getSynthStepRad(syn);
          if (tSwept >= this.queuedSwitchSwept - 0.0005) return;
        }
      }
      this.spawnGlobalRhythmStepOnList(
        this.getPlayScene(),
        this.targets,
        this.sceneAnchorSwept,
        synthIdx,
        globalStep
      );
    }

    buildInitialTargetsForScene(sceneIdx, anchorSwept) {
      const sc = this.scenes[sceneIdx];
      const list = [];
      if (!sc) return list;

      for (let sIdx = 0; sIdx < sc.synths.length; sIdx++) {
        const syn = sc.synths[sIdx];
        syn.arpCursor = 0;
        syn.arpDirection = 1;
        syn.unitExpRemaining = this.sampleUnitExponential();
        if (!syn.enabled) continue;

        if (syn.spawnMode === 'rhythm' || syn.spawnMode === 'hybrid') {
          const stepRad = this.getSynthStepRad(syn);
          const gEnd = Math.floor((TWO_PI - 0.0001) / stepRad);
          for (let g = 0; g <= gEnd; g++) {
            if (syn.rhythmPattern[g % syn.rhythmSteps] > 0) {
              this.spawnGlobalRhythmStepOnList(sc, list, anchorSwept, sIdx, g);
            }
          }
        }

        if (syn.spawnMode === 'random') {
          for (let i = 0; i < 3; i++) {
            const ahead = 0.25 + Math.random() * (TWO_PI - 0.35);
            const tSwept = anchorSwept + ahead;
            const ang = (this.northAngle + tSwept) % TWO_PI;
            const noteInfo = this.pickNextMelodyNoteForSynth(syn);
            const rndChord = Math.random() < 0.22;
            list.push(
              this._makeTargetObject(sIdx, noteInfo, ang, null, rndChord, null, tSwept)
            );
          }
        }
      }
      return list;
    }

    populateRhythmStepsForSynth(synthIdx, onlyStepIndex = null) {
      if (!this.isEditingLive()) {
        if (this.queuedSceneIdx === this.editingSceneIdx) {
          this.queuedNextTargets = null;
        }
        return;
      }

      const playScene = this.getPlayScene();
      const synth = playScene.synths[synthIdx];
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
      const sRel = Math.max(0, this.totalRadiansSwept - this.sceneAnchorSwept);
      const gStart = sRel <= 0.0001 ? 0 : Math.floor(sRel / stepRad) + 1;
      const maxWindow = sRel <= 0.0001 ? TWO_PI - 0.0001 : sRel + TWO_PI - 0.02;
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
      if (!this.isEditingLive()) {
        if (this.queuedSceneIdx === this.editingSceneIdx) {
          this.queuedNextTargets = null;
        }
        return;
      }

      const synth = this.getPlayScene().synths[synthIdx];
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
      const sc = this.getEditScene();
      const syn = sc.synths[synthIdx];
      if (!syn || syn.baseSteps === newBaseSteps) return;

      syn.baseSteps = newBaseSteps;
      const newTotal = Math.max(2, Math.round(syn.baseSteps * syn.loopFactor));
      syn.rhythmPattern = adaptPatternToLength(syn.rhythmPattern, newTotal);
      syn.stepNotes = adaptStepNotesToLength(syn.stepNotes, newTotal);
      syn.rhythmSteps = newTotal;

      if (this.isEditingLive()) {
        this.targets = this.targets.filter(
          (t) => !(t.synthIdx === synthIdx && t.rhythmStep !== null)
        );
        this.populateRhythmStepsForSynth(synthIdx);
      } else if (this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextTargets = null;
      }

      if (synthIdx === this.activeSynthIdx) {
        this.syncActiveSynthUI();
      }
      this.audio.playUiClick(true);
    }

    setSynthLoopFactor(synthIdx, newFactor) {
      const sc = this.getEditScene();
      const syn = sc.synths[synthIdx];
      if (!syn || ![0.5, 1, 2].includes(newFactor) || syn.loopFactor === newFactor) return;

      syn.loopFactor = newFactor;
      const newTotal = Math.max(2, Math.round(syn.baseSteps * syn.loopFactor));
      syn.rhythmPattern = resizeArrayByLoopLength(syn.rhythmPattern, newTotal, 0);
      syn.stepNotes = resizeArrayByLoopLength(syn.stepNotes, newTotal, null);
      syn.rhythmSteps = newTotal;

      if (this.isEditingLive()) {
        this.targets = this.targets.filter(
          (t) => !(t.synthIdx === synthIdx && t.rhythmStep !== null)
        );
        if (syn.spawnMode !== 'random' && syn.enabled) {
          this.populateRhythmStepsForSynth(synthIdx);
        }
      } else if (this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextTargets = null;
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
      const scene = customPos ? this.getEditScene() : this.getPlayScene();
      const synth = scene.synths[synthIdx];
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
        const manualTarget = this._makeTargetObject(
          synthIdx,
          noteInfo,
          angle,
          null,
          this.synthBrushType >= 2
        );
        manualTarget.synthOverride = synth;
        this.targets.push(manualTarget);
        this.stats.spawned++;
        return;
      }

      const angle = Math.random() * TWO_PI;
      const noteInfo = this.pickNextMelodyNoteForSynth(synth);
      const randomChord = this.synthBrushType >= 2 || Math.random() < 0.22;
      this._pushTarget(synthIdx, noteInfo, angle, null, randomChord);
    }

    transformTargetIntoEntity(target) {
      const synth = target.synthOverride || this.getPlayScene().synths[target.synthIdx];
      if (!synth || (!target.synthOverride && !synth.enabled)) return;

      const mode = this.config.themeMode;
      const isShark = mode === 'sharks';
      const isCandy = mode === 'candies';
      const isWorm = mode === 'worms';
      const palettes = isCandy
        ? CANDY_PALETTES
        : isShark
        ? SHARK_PALETTES
        : isWorm
        ? WORM_PALETTES
        : FLOWER_PALETTES;
      const templates = isCandy
        ? CANDY_TEMPLATES
        : isShark
        ? SHARK_TEMPLATES
        : isWorm
        ? WORM_TEMPLATES
        : FLOWER_TEMPLATES;

      const paletteIndex =
        Math.abs((target.degreeIdx ?? 0) + target.synthIdx * 2) % palettes.length;
      const palette = palettes[paletteIndex];
      const templateIndex = Math.floor(Math.random() * templates.length);
      const template = templates[templateIndex];
      const isChord = Boolean(target.isChord);
      const flipX = isShark || isCandy || isWorm ? Math.random() < 0.5 : false;

      const displayTag = isChord ? `${target.noteLabel}◆` : target.noteLabel;

      // Limite fixo de sprites simultâneas renderizadas no radar (FIFO)
      while (this.flowers.length >= MAX_RADAR_SPRITES) {
        this.flowers.shift();
      }

      this.flowers.push({
        kind: isCandy ? 'candy' : isShark ? 'shark' : isWorm ? 'worm' : 'flower',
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

      if (isCandy) {
        this.dropCandyInJar(palette, template, isChord || target.isRoot);
      } else if (isShark) {
        this.spawnSharkInAquarium(palette, template, isChord || target.isRoot);
      } else if (isWorm) {
        this.spawnWormInSoil(palette, template, isChord || target.isRoot);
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

    // ========================================================================
    // TRANSIÇÃO DE LIVE SET SINCRONIZADA NO FIM DO COMPASSO DA DRUM MACHINE
    // ========================================================================
    toggleCopyPresetMode(mode = 'from') {
      const nextMode = this.copyMode === mode ? null : mode;
      this.copyMode = nextMode;
      this.sceneRemoveCandidate = null;
      if (nextMode) {
        this.sceneDrawerTab = null;
      }
      this.syncScenePadsUI();
      this.audio.playUiClick(Boolean(nextMode));
    }

    toggleSceneDrawerTab(tab) {
      const nextTab = this.sceneDrawerTab === tab ? null : tab;
      this.sceneDrawerTab = nextTab;
      if (nextTab) {
        this.copyMode = null;
        this.sceneRemoveCandidate = null;
      }
      this.syncScenePadsUI();
      if (nextTab === 'rename') {
        const inp = document.getElementById('input-scene-name');
        if (inp) {
          inp.focus();
          inp.select();
        }
      }
      this.audio.playUiClick(Boolean(nextTab));
    }

    applySceneRename(rawName) {
      const sc = this.getEditScene();
      sc.customName = typeof rawName === 'string' ? rawName.trim().slice(0, 16) : '';
      this.sceneDrawerTab = null;
      this.syncScenePadsUI();
      this.scheduleAutosave();
      this.audio.playUiClick(true);
      this.showLiveIoFeedback(
        sc.customName
          ? `✓ PRESET #${this.editingSceneIdx + 1} RENOMEADO: "${sc.customName}"`
          : `✓ NOME PADRÃO RESTAURADO NO PRESET #${this.editingSceneIdx + 1}`,
        'ok',
        2200
      );
    }

    applyScenePalette(paletteId) {
      const sc = this.getEditScene();
      sc.colorPalette = CUSTOM_PALETTES[paletteId] ? paletteId : 'default';
      this.syncScenePadsUI();
      this.syncDrumSequencerUI();
      this.scheduleAutosave();
      this.audio.playUiClick(true);
    }

    renderSceneMetaDrawer() {
      const drawer = document.getElementById('scene-meta-drawer');
      const renameRow = document.getElementById('scene-rename-row');
      const colorRow = document.getElementById('scene-color-row');
      if (!drawer || !renameRow || !colorRow) return;

      const tab = this.sceneDrawerTab;
      drawer.hidden = !tab;
      renameRow.hidden = tab !== 'rename';
      colorRow.hidden = tab !== 'color';

      const sc = this.getEditScene();
      if (tab === 'rename') {
        const inp = document.getElementById('input-scene-name');
        if (inp && document.activeElement !== inp) {
          inp.value = sc.customName || '';
        }
      } else if (tab === 'color') {
        const swatches = document.getElementById('scene-palette-swatches');
        if (swatches) {
          swatches.innerHTML = '';
          const activeId = sc.colorPalette || 'default';
          Object.values(CUSTOM_PALETTES).forEach((pal) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'palette-swatch-btn';
            if (pal.id === activeId) btn.classList.add('is-active');
            btn.dataset.paletteId = pal.id;

            const chip = document.createElement('span');
            chip.className = 'palette-swatch-chip';
            const themeDef =
              THEME_DEFAULT_VISUAL[this.config.themeMode] ||
              THEME_DEFAULT_VISUAL.flowers;
            chip.style.background = pal.accent || themeDef.outer;
            btn.appendChild(chip);
            btn.appendChild(document.createTextNode(pal.name));

            btn.addEventListener('click', () => {
              this.applyScenePalette(pal.id);
            });
            swatches.appendChild(btn);
          });
        }
      }
    }

    _afterSceneOverwritten(destIdx) {
      if (destIdx === this.playingSceneIdx) {
        this.audio.cancelPendingLookahead();
        this.lastScheduledDrumGlobalStep = this.lastDrumGlobalStep;
        this._syncAudioDrumFromPlayScene();
        this.warmSceneAudio(this.scenes[destIdx]);
        this.targets = [];
        for (let s = 0; s < this.scenes[destIdx].synths.length; s++) {
          this.seedSynthInitialState(s);
        }
      } else if (destIdx === this.queuedSceneIdx) {
        if (this.queuedNextTargets !== null) {
          this.audio.cancelPendingLookahead();
        }
        this.queuedNextTargets = null;
        this.queuedNextDrumStepScheduled = -1;
        this.warmSceneAudio(this.scenes[destIdx]);
      } else {
        this.warmSceneAudio(this.scenes[destIdx]);
      }

      this.syncScenePadsUI();
      this.syncActiveSynthUI();
      this.syncDrumSequencerUI();
      this.scheduleAutosave();
    }

    copyPresetFromSourceIntoCurrent(srcIdx) {
      const destIdx = this.editingSceneIdx;
      this.copyMode = null;

      if (srcIdx < 0 || srcIdx >= this.scenes.length || srcIdx === destIdx) {
        this.syncScenePadsUI();
        this.audio.playUiClick(false);
        return;
      }

      this.cloneSceneInto(this.scenes[srcIdx], destIdx);
      this._afterSceneOverwritten(destIdx);
      this.showLiveIoFeedback(
        `✓ PRESET #${srcIdx + 1} COPIADO PARA O PRESET #${destIdx + 1}!`,
        'ok',
        2800
      );
      this.audio.playUiClick(true);
    }

    copyCurrentPresetIntoTarget(destIdx) {
      const srcIdx = this.editingSceneIdx;
      this.copyMode = null;

      if (destIdx < 0 || destIdx >= this.scenes.length || destIdx === srcIdx) {
        this.syncScenePadsUI();
        this.audio.playUiClick(false);
        return;
      }

      this.cloneSceneInto(this.scenes[srcIdx], destIdx);
      this._afterSceneOverwritten(destIdx);
      this.showLiveIoFeedback(
        `✓ PRESET #${srcIdx + 1} COPIADO PARA O PRESET #${destIdx + 1}!`,
        'ok',
        2800
      );
      this.audio.playUiClick(true);
    }

    addLiveScene() {
      if (this.scenes.length >= MAX_LIVE_SCENES) {
        this.showLiveIoFeedback(
          `⚠ MÁXIMO DE ${MAX_LIVE_SCENES} PRESETS ATINGIDO`,
          'warn',
          2600
        );
        this.audio.playUiClick(false);
        return;
      }
      this.copyMode = null;
      this.sceneRemoveCandidate = null;
      this.sceneDrawerTab = null;
      const newIdx = this.scenes.length;
      const newSc = this._createEmptyFallbackScene(newIdx);
      this.scenes.push(newSc);
      this.editingSceneIdx = newIdx;
      this.warmSceneAudio(newSc);
      this.syncScenePadsUI();
      this.syncActiveSynthUI();
      this.syncDrumSequencerUI();
      this.scheduleAutosave();
      this.audio.playUiClick(true);
      this.showLiveIoFeedback(`+ PRESET #${newIdx + 1} ADICIONADO!`, 'ok', 2200);
    }

    removeLiveScene(rmIdx) {
      if (rmIdx < MIN_LIVE_SCENES || rmIdx >= this.scenes.length) return;
      this.copyMode = null;
      this.sceneRemoveCandidate = null;
      this.sceneDrawerTab = null;
      const wasPlayingRemoved = rmIdx === this.playingSceneIdx;
      const wasQueuedRemoved = rmIdx === this.queuedSceneIdx;

      this.scenes.splice(rmIdx, 1);
      for (let i = 0; i < this.scenes.length; i++) {
        this.scenes[i].sceneIdx = i;
      }

      if (wasPlayingRemoved) {
        this.playingSceneIdx = Math.max(0, rmIdx - 1);
        this.audio.cancelPendingLookahead();
        this._syncAudioDrumFromPlayScene();
        this.targets = [];
        for (let s = 0; s < this.getPlayScene().synths.length; s++) {
          this.seedSynthInitialState(s);
        }
      } else if (this.playingSceneIdx > rmIdx) {
        this.playingSceneIdx--;
      }

      if (wasQueuedRemoved) {
        this.queuedSceneIdx = null;
        this.queuedSwitchSwept = null;
        this.queuedNextTargets = null;
        this.queuedNextDrumStepScheduled = -1;
      } else if (this.queuedSceneIdx !== null && this.queuedSceneIdx > rmIdx) {
        this.queuedSceneIdx--;
      }

      if (this.editingSceneIdx >= this.scenes.length) {
        this.editingSceneIdx = this.scenes.length - 1;
      } else if (this.editingSceneIdx > rmIdx) {
        this.editingSceneIdx--;
      }

      this.syncScenePadsUI();
      this.syncActiveSynthUI();
      this.syncDrumSequencerUI();
      this.scheduleAutosave();
      this.audio.playUiClick(false);
    }

    requestSceneSwitch(targetIdx) {
      if (targetIdx < 0 || targetIdx >= this.scenes.length) return;

      if (this.copyMode === 'from') {
        this.copyPresetFromSourceIntoCurrent(targetIdx);
        return;
      }
      if (this.copyMode === 'to') {
        this.copyCurrentPresetIntoTarget(targetIdx);
        return;
      }
      if (this.copyMode === 'remove') {
        if (targetIdx < MIN_LIVE_SCENES) {
          this.showLiveIoFeedback(
            `⚠ OS ${MIN_LIVE_SCENES} PRESETS PADRÃO NÃO PODEM SER REMOVIDOS`,
            'warn',
            2600
          );
          this.audio.playUiClick(false);
          return;
        }
        if (this.sceneRemoveCandidate === targetIdx) {
          this.removeLiveScene(targetIdx);
          return;
        }
        this.sceneRemoveCandidate = targetIdx;
        this.syncScenePadsUI();
        this.audio.playUiClick(true);
        return;
      }

      this.editingSceneIdx = targetIdx;

      // Se clicou no quadradinho que JÁ está tocando: cancela qualquer troca pendente!
      if (targetIdx === this.playingSceneIdx) {
        if (this.queuedSceneIdx !== null) {
          if (this.queuedNextTargets !== null) {
            this.audio.cancelPendingLookahead();
          }
          this.queuedSceneIdx = null;
          this.queuedSwitchSwept = null;
          this.queuedNextTargets = null;
          this.queuedNextDrumStepScheduled = -1;
        }
        this.syncScenePadsUI();
        this.syncActiveSynthUI();
        this.syncDrumSequencerUI();
        this.audio.playUiClick(true);
        return;
      }

      // Se estiver pausado ou ainda no marco zero antes de iniciar, troca na hora p/ editar/tocar!
      if (this.config.paused || this.totalRadiansSwept <= 0.001) {
        this.activateSceneImmediately(targetIdx);
        this.audio.playUiClick(true);
        return;
      }

      // Se estiver tocando: agenda a entrada exatamente quando o compasso da Drum Machine
      // do quadradinho atual (playingScene) terminar!
      if (this.queuedSwitchSwept === null) {
        const curPlay = this.getPlayScene();
        const drumBarSpan = (curPlay.drumLoopFactor || 1) * TWO_PI;
        const relFromAnchor = Math.max(0, this.totalRadiansSwept - this.sceneAnchorSwept);
        const barsDone = Math.floor(Math.max(0, relFromAnchor - 0.0002) / drumBarSpan);
        this.queuedSwitchSwept = this.sceneAnchorSwept + (barsDone + 1) * drumBarSpan;
      } else if (this.queuedNextTargets !== null) {
        // Trocou de ideia nos últimos 100ms antes da virada: limpa pré-agendamento anterior
        this.audio.cancelPendingLookahead();
      }

      this.queuedSceneIdx = targetIdx;
      this.queuedNextTargets = null;
      this.queuedNextDrumStepScheduled = -1;

      this.warmSceneAudio(this.scenes[targetIdx]);
      this.syncScenePadsUI();
      this.syncActiveSynthUI();
      this.syncDrumSequencerUI();
      this.audio.playUiClick(true);
    }

    activateSceneImmediately(targetIdx) {
      this.audio.cancelPendingLookahead();
      this.playingSceneIdx = targetIdx;
      this.editingSceneIdx = targetIdx;
      this.queuedSceneIdx = null;
      this.queuedSwitchSwept = null;
      this.queuedNextTargets = null;
      this.queuedNextDrumStepScheduled = -1;
      this.sceneAnchorSwept = this.totalRadiansSwept;
      this.lastDrumGlobalStep = -1;
      this.lastScheduledDrumGlobalStep = -1;
      this._reanchorAudioClock();

      this._syncAudioDrumFromPlayScene();
      this.warmSceneAudio(this.scenes[targetIdx]);
      this.targets = this.buildInitialTargetsForScene(targetIdx, this.sceneAnchorSwept);

      this.syncScenePadsUI();
      this.syncActiveSynthUI();
      this.syncDrumSequencerUI();
      this.lastRenderTimestamp = 0;
    }

    commitQueuedSceneSwitch() {
      if (this.queuedSceneIdx === null || this.queuedSwitchSwept === null) return;
      const nextIdx = this.queuedSceneIdx;
      const switchAnchor = this.queuedSwitchSwept;

      this.playingSceneIdx = nextIdx;
      this.sceneAnchorSwept = switchAnchor;
      this.queuedSceneIdx = null;
      this.queuedSwitchSwept = null;

      this._syncAudioDrumFromPlayScene();

      this.targets =
        this.queuedNextTargets ||
        this.buildInitialTargetsForScene(nextIdx, switchAnchor);
      this.queuedNextTargets = null;

      this.lastDrumGlobalStep = -1;
      this.lastScheduledDrumGlobalStep = this.queuedNextDrumStepScheduled;
      this.queuedNextDrumStepScheduled = -1;
      this.lastHighlightedStep = -1;
      this.lastDrumPlayhead = -1;

      this.syncScenePadsUI();
      if (this.editingSceneIdx === this.playingSceneIdx) {
        this.rebuildRadarGrid();
      }
      this.scheduleAutosave();
    }

    syncScenePadsUI() {
      const grid = document.getElementById('live-scenes-grid');
      if (grid) {
        grid.innerHTML = '';
        for (let idx = 0; idx < this.scenes.length; idx++) {
          const sc = this.scenes[idx];
          const isPlaying = idx === this.playingSceneIdx;
          const isQueued = idx === this.queuedSceneIdx;
          const isEditing = idx === this.editingSceneIdx;
          const isCopyOption =
            (this.copyMode === 'from' || this.copyMode === 'to') && !isEditing;
          const isRemoveMode = this.copyMode === 'remove';
          const isLockedBase = isRemoveMode && idx < MIN_LIVE_SCENES;
          const isRemoveCandidate =
            isRemoveMode && this.sceneRemoveCandidate === idx;
          const isRemoveTarget =
            isRemoveMode && idx >= MIN_LIVE_SCENES && !isRemoveCandidate;

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'scene-square-btn';
          btn.dataset.scene = String(idx);
          btn.classList.toggle('is-playing', isPlaying);
          btn.classList.toggle('is-queued', isQueued);
          btn.classList.toggle('is-editing', isEditing);
          btn.classList.toggle('is-copy-source', isCopyOption);
          btn.classList.toggle('is-locked-base', isLockedBase);
          btn.classList.toggle('is-remove-target', isRemoveTarget);
          btn.classList.toggle('is-remove-candidate', isRemoveCandidate);

          const pal = CUSTOM_PALETTES[sc.colorPalette || 'default'];
          if (pal && pal.accent) {
            btn.style.setProperty('--preset-accent', pal.accent);
            btn.style.setProperty('--preset-card-bg', pal.panelBg);
          }

          const numSpan = document.createElement('span');
          numSpan.className = 'scene-sq-num';
          if (sc.customName) {
            numSpan.classList.add('has-custom-name');
            numSpan.textContent = sc.customName;
          } else {
            numSpan.textContent = String(idx + 1);
          }

          const badgeSpan = document.createElement('span');
          badgeSpan.className = 'scene-sq-state';
          if (this.copyMode === 'from') {
            badgeSpan.textContent = isEditing
              ? 'DESTINO'
              : `COPIAR → #${this.editingSceneIdx + 1}`;
          } else if (this.copyMode === 'to') {
            badgeSpan.textContent = isEditing
              ? 'ORIGEM'
              : `#${this.editingSceneIdx + 1} → AQUI`;
          } else if (isRemoveMode) {
            if (isLockedBase) {
              badgeSpan.textContent = 'PADRÃO';
            } else if (isRemoveCandidate) {
              badgeSpan.textContent = 'CONFIRMAR?';
            } else {
              badgeSpan.textContent = 'SELECIONAR';
            }
          } else if (isPlaying) {
            badgeSpan.textContent = '● NO AR';
          } else if (isQueued) {
            badgeSpan.textContent = '⏳ NA FILA';
          } else if (isEditing) {
            badgeSpan.textContent = 'EDITANDO';
          } else {
            badgeSpan.textContent = 'PRONTO';
          }

          btn.appendChild(numSpan);
          btn.appendChild(badgeSpan);

          btn.addEventListener('click', () => {
            this.audio.unlockOnGesture();
            this.requestSceneSwitch(idx);
            this.syncAudioButtonState();
          });

          grid.appendChild(btn);
        }
      }

      const statusEl = document.getElementById('live-scene-status');
      if (statusEl) {
        if (this.copyMode === 'from') {
          statusEl.hidden = false;
          statusEl.textContent = `CLIQUE NO PRESET P/ COPIAR → #${
            this.editingSceneIdx + 1
          }`;
          statusEl.classList.add('is-waiting');
        } else if (this.copyMode === 'to') {
          statusEl.hidden = false;
          statusEl.textContent = `CLIQUE ONDE SALVAR CÓPIA DO #${
            this.editingSceneIdx + 1
          }`;
          statusEl.classList.add('is-waiting');
        } else if (this.copyMode === 'remove') {
          statusEl.hidden = false;
          if (this.sceneRemoveCandidate !== null) {
            statusEl.textContent = `CLIQUE EM CONFIRMAR P/ EXCLUIR PRESET #${
              this.sceneRemoveCandidate + 1
            }`;
          } else {
            statusEl.textContent = `SELECIONE UM PRESET EXTRA (5–${this.scenes.length}) P/ REMOVER`;
          }
          statusEl.classList.add('is-waiting');
        } else if (this.queuedSceneIdx !== null) {
          statusEl.hidden = false;
          statusEl.textContent = `#${this.playingSceneIdx + 1} → #${
            this.queuedSceneIdx + 1
          } (FIM COMPASSO)`;
          statusEl.classList.add('is-waiting');
        } else {
          statusEl.hidden = true;
          statusEl.textContent = '';
          statusEl.classList.remove('is-waiting');
        }
      }

      const btnAddScene = document.getElementById('btn-add-scene');
      if (btnAddScene) {
        btnAddScene.disabled = this.scenes.length >= MAX_LIVE_SCENES;
        btnAddScene.title = `Adicionar Preset (${this.scenes.length}/${MAX_LIVE_SCENES})`;
      }

      const btnRemoveScene = document.getElementById('btn-remove-scene');
      if (btnRemoveScene) {
        const hasExtras = this.scenes.length > MIN_LIVE_SCENES;
        const armed = this.copyMode === 'remove';
        const hasCand = armed && this.sceneRemoveCandidate !== null;
        btnRemoveScene.disabled = !hasExtras && !armed;
        btnRemoveScene.classList.toggle('is-remove-armed', armed && !hasCand);
        btnRemoveScene.classList.toggle('is-remove-confirm', hasCand);
        btnRemoveScene.textContent = hasCand
          ? `⚠ CONFIRMAR #${this.sceneRemoveCandidate + 1}?`
          : armed
          ? '✕ CANCELAR'
          : '✕ REMOVER';
      }

      const btnCopyFrom = document.getElementById('btn-copy-from');
      if (btnCopyFrom) {
        const armed = this.copyMode === 'from';
        btnCopyFrom.classList.toggle('is-armed', armed);
        btnCopyFrom.textContent = armed ? '✕ CANCELAR' : 'COPIAR DE';
      }

      const btnCopyTo = document.getElementById('btn-copy-to');
      if (btnCopyTo) {
        const armed = this.copyMode === 'to';
        btnCopyTo.classList.toggle('is-armed', armed);
        btnCopyTo.textContent = armed ? '✕ CANCELAR' : 'COPIAR PARA';
      }

      const btnRenameScene = document.getElementById('btn-rename-scene');
      if (btnRenameScene) {
        btnRenameScene.classList.toggle('is-armed', this.sceneDrawerTab === 'rename');
      }

      const btnColorScene = document.getElementById('btn-color-scene');
      if (btnColorScene) {
        btnColorScene.classList.toggle('is-armed', this.sceneDrawerTab === 'color');
      }

      this.renderSceneMetaDrawer();
    }

    _reanchorAudioClock(frameTimeSec) {
      if (this.audio && this.audio.isReady() && !this.config.paused) {
        const refPerf =
          typeof frameTimeSec === 'number' ? frameTimeSec : performance.now() * 0.001;
        this._audioAnchorSec = this.audio.ctx.currentTime + 0.025;
        this._perfAnchorSec = refPerf;
      } else {
        this._audioAnchorSec = null;
      }
    }

    /**
     * Retorna o tempo contínuo do AudioContext sem os saltos em degrau de 20-40ms do Android
     * (usa PLL suave de 1.5% acima do piso do callback AAudio + mesmo timestamp do rAF p/ < 0.4ms de jitter!)
     */
    _getSmoothedAudioNow(frameTimeSec) {
      const rawAudioNow = this.audio.ctx.currentTime;
      const perfNow =
        typeof frameTimeSec === 'number' ? frameTimeSec : performance.now() * 0.001;
      const targetAudio = rawAudioNow + 0.025;
      if (this._audioAnchorSec === null) {
        this._audioAnchorSec = targetAudio;
        this._perfAnchorSec = perfNow;
        return targetAudio;
      }
      const estimated = this._audioAnchorSec + (perfNow - this._perfAnchorSec);
      const drift = targetAudio - estimated;
      if (Math.abs(drift) > 0.16) {
        this._audioAnchorSec = targetAudio;
        this._perfAnchorSec = perfNow;
        return targetAudio;
      }
      this._audioAnchorSec += drift * 0.015;
      const smoothed = this._audioAnchorSec + (perfNow - this._perfAnchorSec);
      return Math.max(rawAudioNow + 0.005, smoothed);
    }

    scheduleUpcomingAudio(frameTimeSec) {
      if (this.config.paused || !this.audio.enabled || !this.audio.isReady()) return;

      const omega = this.config.sweepSpeedRadPerSec;
      if (omega <= 0.01) return;

      const rawAudioNow = this.audio.ctx.currentTime;
      const smoothAudioNow = this._getSmoothedAudioNow(frameTimeSec);
      const minSafeTime = rawAudioNow + AUDIO_SAFETY_FLOOR_SEC;
      const sNow = this.totalRadiansSwept;
      const sMax = sNow + omega * AUDIO_LOOKAHEAD_SEC;

      const hasSwitch =
        this.queuedSceneIdx !== null && this.queuedSwitchSwept !== null;
      const switchS = hasSwitch ? this.queuedSwitchSwept : Infinity;
      const curSceneEndS = Math.min(sMax, switchS - 0.0005);

      const playScene = this.getPlayScene();

      // 1. Pré-agenda batidas do quadradinho ATUAL até o limite do seu compasso (curSceneEndS)
      if (playScene.drumEnabled && curSceneEndS >= sNow) {
        const drumStepRad = (playScene.drumLoopFactor * TWO_PI) / playScene.drumSteps;
        const sRelNow = Math.max(0, sNow - this.sceneAnchorSwept);
        const sRelEnd = Math.max(0, curSceneEndS - this.sceneAnchorSwept);
        const curG = Math.floor(sRelNow / drumStepRad);
        let gStart = this.lastScheduledDrumGlobalStep + 1;
        if (this.lastScheduledDrumGlobalStep < 0 || gStart < curG) {
          gStart = curG;
        }
        const gEnd = Math.floor(sRelEnd / drumStepRad);
        for (let g = gStart; g <= gEnd; g++) {
          const hitSwept = this.sceneAnchorSwept + g * drumStepRad;
          if (hitSwept >= switchS - 0.0005) break;
          const exactWhen = Math.max(
            minSafeTime,
            smoothAudioNow + (hitSwept - sNow) / omega
          );
          this.scheduleDrumStepAudioForScene(
            playScene,
            g % playScene.drumSteps,
            exactWhen
          );
          this.lastScheduledDrumGlobalStep = g;
        }
      }

      // 2. Pré-agenda notas dos Synths do quadradinho ATUAL até o limite da virada
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (t.audioScheduled) continue;
        if (t.targetSwept === null || t.targetSwept === undefined) continue;
        if (t.targetSwept >= switchS - 0.0005) continue;
        if (t.targetSwept <= sMax) {
          const synth = t.synthOverride || playScene.synths[t.synthIdx];
          if (synth && (t.synthOverride || synth.enabled)) {
            const exactWhen = Math.max(
              minSafeTime,
              smoothAudioNow + (t.targetSwept - sNow) / omega
            );
            const chordFreqs = this.buildDiatonicChord(t);
            this.audio.playNoteBloom(
              t.freq,
              Boolean(t.isChord),
              chordFreqs,
              synth,
              exactWhen
            );
          }
          t.audioScheduled = true;
        }
      }

      // 3. Se a virada de quadradinho está dentro dos próximos ~200ms, já pré-agenda o tempo 1 da NOVA cena!
      if (hasSwitch && sMax >= switchS) {
        const nextScene = this.scenes[this.queuedSceneIdx];
        if (!this.queuedNextTargets) {
          this.queuedNextTargets = this.buildInitialTargetsForScene(
            this.queuedSceneIdx,
            switchS
          );
        }

        if (nextScene.drumEnabled) {
          const nextDrumRad =
            (nextScene.drumLoopFactor * TWO_PI) / nextScene.drumSteps;
          const nextRelEnd = Math.max(0, sMax - switchS);
          const gStartNext = this.queuedNextDrumStepScheduled + 1;
          const gEndNext = Math.floor(nextRelEnd / nextDrumRad);
          for (let g = gStartNext; g <= gEndNext; g++) {
            const hitSwept = switchS + g * nextDrumRad;
            const exactWhen = Math.max(
              minSafeTime,
              smoothAudioNow + (hitSwept - sNow) / omega
            );
            this.scheduleDrumStepAudioForScene(
              nextScene,
              g % nextScene.drumSteps,
              exactWhen
            );
            this.queuedNextDrumStepScheduled = g;
          }
        }

        for (let i = 0; i < this.queuedNextTargets.length; i++) {
          const nt = this.queuedNextTargets[i];
          if (nt.audioScheduled) continue;
          if (nt.targetSwept <= sMax) {
            const nSynth = nextScene.synths[nt.synthIdx];
            if (nSynth && nSynth.enabled) {
              const exactWhen = Math.max(
                minSafeTime,
                smoothAudioNow + (nt.targetSwept - sNow) / omega
              );
              const chordFreqs = this.buildDiatonicChord(nt);
              this.audio.playNoteBloom(
                nt.freq,
                Boolean(nt.isChord),
                chordFreqs,
                nSynth,
                exactWhen
              );
            }
            nt.audioScheduled = true;
          }
        }
      }
    }

    update(dt) {
      this.elapsedTime += dt;
      this.updateHabitat(dt);

      if (this.config.paused) return;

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

      // Verifica se cruzou exatamente o fim do compasso da Drum Machine p/ trocar de Preset!
      if (
        this.queuedSceneIdx !== null &&
        this.queuedSwitchSwept !== null &&
        newSwept >= this.queuedSwitchSwept
      ) {
        // Antes de virar, processa eventuais alvos finais da cena antiga que ficaram < queuedSwitchSwept
        for (let i = 0; i < this.targets.length; i++) {
          const t = this.targets[i];
          if (t.targetSwept < this.queuedSwitchSwept - 0.0005) {
            this.transformTargetIntoEntity(t);
          }
        }
        this.commitQueuedSceneSwitch();
      }

      const playScene = this.getPlayScene();

      // 0. Relógio Angular Contínuo da Drum Machine relativo ao início da cena atual
      const drumStepRad = (playScene.drumLoopFactor * TWO_PI) / playScene.drumSteps;
      const sRelNew = Math.max(0, newSwept - this.sceneAnchorSwept);
      const curDrumGlobal = Math.floor(sRelNew / drumStepRad);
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
          const sIdx = g % playScene.drumSteps;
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

        if (t.targetSwept <= newSwept) {
          this.transformTargetIntoEntity(t);
        } else {
          this.targets[wTargets++] = t;
        }
      }
      for (let i = origTargetLen; i < this.targets.length; i++) {
        this.targets[wTargets++] = this.targets[i];
      }
      this.targets.length = wTargets;

      // 2. Reposição Rítmica e/ou Aleatória dos 3 Synths da cena em execução
      const prevRelHorizon = Math.max(0, prevSwept - this.sceneAnchorSwept) + Math.PI;
      const newRelHorizon = Math.max(0, newSwept - this.sceneAnchorSwept) + Math.PI;

      for (let sIdx = 0; sIdx < playScene.synths.length; sIdx++) {
        const syn = playScene.synths[sIdx];
        if (!syn.enabled) continue;

        if (syn.spawnMode === 'rhythm' || syn.spawnMode === 'hybrid') {
          const stepRad = this.getSynthStepRad(syn);
          const gPrev = Math.floor(prevRelHorizon / stepRad);
          const gNew = Math.floor(newRelHorizon / stepRad);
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
      const pal = this.activeRadarColors || RADAR_THEME_PALETTES.flowers;
      const phosphor = pal.phosphor;
      const cGrid = pal.grid;
      const cGridBright = pal.gridBright;
      const cGridLit = pal.gridLit;
      const numLevels = phosphor.length - 1;
      const interior = this.interiorIndices;
      const pTypes = this.pixelType;
      const angQ = this.pixelAngleQuant;
      const trailLUT = this.trailScaled16LUT;

      if (useDither) {
        const bayerArr = this.pixelBayer;
        for (let k = 0, len = interior.length; k < len; k++) {
          const idx = interior[k];
          const diffQ = (sweepQ - angQ[idx]) & ANGLE_QUANT_MASK;
          const scaled16 = trailLUT[diffQ];

          let shadeIdx = 0;
          if (scaled16 > 0) {
            shadeIdx = (scaled16 + bayerArr[idx]) >> 4;
            if (shadeIdx > numLevels) shadeIdx = numLevels;
          }

          const pType = pTypes[idx];
          if (pType === 3) {
            buf[idx] = shadeIdx >= 4 ? cGridLit : cGridBright;
          } else if (pType === 2) {
            buf[idx] =
              shadeIdx >= 3
                ? phosphor[shadeIdx < numLevels ? shadeIdx + 1 : numLevels]
                : cGrid;
          } else {
            buf[idx] = phosphor[shadeIdx];
          }
        }
      } else {
        // Caminho direto mobile sem Dither Bayer (zero acesso ao pixelBayer e bandas sólidas rápidas!)
        for (let k = 0, len = interior.length; k < len; k++) {
          const idx = interior[k];
          const diffQ = (sweepQ - angQ[idx]) & ANGLE_QUANT_MASK;
          const scaled16 = trailLUT[diffQ];

          let shadeIdx = 0;
          if (scaled16 > 0) {
            shadeIdx = (scaled16 + 8) >> 4;
            if (shadeIdx > numLevels) shadeIdx = numLevels;
          }

          const pType = pTypes[idx];
          if (pType === 3) {
            buf[idx] = shadeIdx >= 4 ? cGridLit : cGridBright;
          } else if (pType === 2) {
            buf[idx] =
              shadeIdx >= 3
                ? phosphor[shadeIdx < numLevels ? shadeIdx + 1 : numLevels]
                : cGrid;
          } else {
            buf[idx] = phosphor[shadeIdx];
          }
        }
      }

      this.ctx.putImageData(this.imageData, 0, 0);
    }

    renderHoverOrbitGuide() {
      if (!this.hoverOrbit) return;
      const ctx = this.ctx;
      const { r, x, y, snappedAngle } = this.hoverOrbit;
      const curVis = this._getEffectiveSynthVisual(
        this.getActiveSynth(),
        this.activeSynthIdx
      );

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

      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        const vis = this._getEffectiveSynthVisual(
          this.getPlayScene().synths[t.synthIdx],
          t.synthIdx
        );
        const px = Math.round(t.x);
        const py = Math.round(t.y);
        const pulse = Math.sin(t.age * 5.5 + t.pulseOffset);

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
        const isCandy = f.kind === 'candy';
        const isWorm = f.kind === 'worm';

        if (f.age < 0.11) {
          const pingT = f.age / 0.11;
          const ringRadius = Math.round(3 + pingT * 8);
          const pingRingCol = isShark
            ? '#8cf0ff'
            : isCandy
            ? '#fff099'
            : isWorm
            ? '#ffc4c4'
            : '#ffd6f0';
          drawPixelCircle(ctx, f.x, f.y, ringRadius, pingRingCol, 1);

          ctx.fillStyle = isShark
            ? '#38ccff'
            : isCandy
            ? '#ff85d0'
            : isWorm
            ? '#f08080'
            : '#ff66c4';
          ctx.fillRect(f.x - 2, f.y - 2, 5, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(f.x - 1, f.y - 1, 3, 3);
          continue;
        }

        if (f.age < 0.28) {
          const ringT = (f.age - 0.11) / 0.17;
          const r2 = Math.round(9 + ringT * 6);
          const r2Col = isShark
            ? '#2a6b99'
            : isCandy
            ? '#b83d8e'
            : isWorm
            ? '#9e474f'
            : '#992673';
          drawPixelCircle(ctx, f.x, f.y, r2, r2Col, 2);
        }

        if (f.age < 0.23) {
          const stageSprite = isCandy
            ? CANDY_POP_SPRITE
            : isShark
            ? FIN_SPRITE
            : isWorm
            ? WORM_PEEK_SPRITE
            : BUD_SPRITE;
          drawPixelSprite(ctx, stageSprite, f.palette, f.x, f.y, 1, 1, f.flipX);
        } else {
          let visibility = 1;
          const fadeStart = 0.68;
          if (progress > fadeStart) {
            visibility = Math.max(0, 1 - (progress - fadeStart) / (1 - fadeStart));
          }

          const bobY = Math.round(Math.sin(f.age * 6.5 + f.bobPhase) * 0.9);
          const swimX =
            isShark || isWorm
              ? Math.round((f.flipX ? -1 : 1) * (f.age - 0.23) * (isWorm ? 3.2 : 4.2))
              : 0;
          const riseY =
            !isShark && !isWorm && progress > fadeStart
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
      const pal = this.activeRadarColors || RADAR_THEME_PALETTES.flowers;
      const endX = CENTER + Math.cos(this.sweepAngle) * (RADAR_RADIUS - 1);
      const endY = CENTER + Math.sin(this.sweepAngle) * (RADAR_RADIUS - 1);

      const perpX = -Math.sin(this.sweepAngle) * 0.9;
      const perpY = Math.cos(this.sweepAngle) * 0.9;
      drawPixelLine(ctx, CENTER + perpX, CENTER + perpY, endX + perpX, endY + perpY, pal.beamGlow, 2);
      drawPixelLine(ctx, CENTER, CENTER, endX, endY, pal.beamCore, 1);

      if (this.scaleNotes.length > 0 && this.scaleNotes.length <= 25) {
        const cosA = Math.cos(this.sweepAngle);
        const sinA = Math.sin(this.sweepAngle);
        for (let i = 0; i < this.scaleNotes.length; i++) {
          const n = this.scaleNotes[i];
          if (!n.isRoot && this.scaleNotes.length > 16) continue;
          const nx = Math.round(CENTER + cosA * n.r);
          const ny = Math.round(CENTER + sinA * n.r);
          ctx.fillStyle = n.isRoot ? '#ffe066' : pal.orbitDot;
          ctx.fillRect(nx, ny, 1, 1);
        }
      }

      const curSynth = this.getActiveSynth();
      const curVis = this._getEffectiveSynthVisual(
        this.getActiveSynth(),
        this.activeSynthIdx
      );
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

      ctx.fillStyle = pal.cardinalTick;
      ctx.fillRect(CENTER - 1, 4, 2, 4);
      ctx.fillRect(CENTER - 1, CANVAS_SIZE - 8, 2, 4);
      ctx.fillRect(4, CENTER - 1, 4, 2);
      ctx.fillRect(CANVAS_SIZE - 8, CENTER - 1, 4, 2);

      if (this.kickPulse > 0.15) {
        const ringR = Math.round(5 + (1 - this.kickPulse) * 8);
        drawPixelCircle(ctx, CENTER, CENTER, ringR, pal.kickRing, 1);
      }

      const hubGrow = this.kickPulse > 0.4 ? 1 : 0;
      ctx.fillStyle = pal.hubBase;
      ctx.fillRect(CENTER - 3 - hubGrow, CENTER - 3 - hubGrow, 6 + hubGrow * 2, 6 + hubGrow * 2);
      ctx.fillStyle = this.kickPulse > 0.4 ? '#ffe066' : pal.hubCenter;
      ctx.fillRect(CENTER - 2, CENTER - 2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(CENTER - 1, CENTER - 1, 2, 2);
    }

    // ========================================================================
    // UI: SELETOR DE NOTAS DA ESCALA (NOTA ÚNICA / ACORDE / AUTO) & GRADES
    // ========================================================================
    syncThemeUI() {
      const mode = this.config.themeMode;

      if (document.body) {
        document.body.dataset.theme = mode;
      }

      const pal = RADAR_THEME_PALETTES[mode] || RADAR_THEME_PALETTES.flowers;
      const metaTheme = document.getElementById('meta-theme-color');
      if (metaTheme) {
        metaTheme.setAttribute('content', pal.metaTheme);
      }
      this.applyRadarThemePalette(mode);

      document.querySelectorAll('.theme-switch-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.theme === mode);
      });

      const gardenTitle = document.getElementById('habitat-title');
      if (gardenTitle) {
        if (mode === 'candies') {
          gardenTitle.textContent = 'POTE DE BALINHAS';
        } else if (mode === 'sharks') {
          gardenTitle.textContent = 'AQUÁRIO DOS TUBARÕEZINHOS';
        } else if (mode === 'worms') {
          gardenTitle.textContent = 'CANTINHO DAS MINHOCAS';
        } else {
          gardenTitle.textContent = 'JARDIM DAS FLORZINHAS';
        }
      }

      if (this.scenes && this.scenes.length) {
        this.syncScenePadsUI();
        this.syncActiveSynthUI();
        this.syncDrumSequencerUI();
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
      autoBtn.title = 'Sem nota fixa: usa a opção de Arpejo';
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
      const curVis = this._getEffectiveSynthVisual(curSynth, this.activeSynthIdx);
      container.style.setProperty('--active-synth-color', curVis.outer);
      container.style.setProperty('--active-synth-step-bg', curVis.halo);
      container.style.setProperty('--active-synth-accent-bg', curVis.outer);
      container.style.setProperty(
        '--active-synth-accent-text',
        curVis.contrastText || '#160d2e'
      );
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

        // Ciclo por toque (funciona no celular e PC!):
        // 1º clique: Nota Única (●) ou o modo selecionado | 2º clique: Acorde (◆) | 3º clique: Apaga!
        btn.addEventListener('click', () => {
          const syn = this.getActiveSynth();
          const curLevel = syn.rhythmPattern[s] || 0;
          const curNote = syn.stepNotes[s];
          const bType = this.synthBrushType;
          const bNote = this.synthBrushNoteIdx;

          if (curLevel === 0) {
            this.setSynthStepData(this.activeSynthIdx, s, bType, bNote, true);
          } else if (bNote !== null && curNote !== bNote) {
            this.setSynthStepData(this.activeSynthIdx, s, bType, bNote, true);
          } else if (curLevel === 1) {
            const keepNote = bNote !== null ? bNote : curNote;
            this.setSynthStepData(this.activeSynthIdx, s, 2, keepNote, true);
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
      const sc = this.getEditScene();
      const synth = sc.synths[synthIdx];
      synth.rhythmPattern[stepIndex] = newLevel;
      synth.stepNotes[stepIndex] = newLevel > 0 ? newNoteIdx : null;

      if (synthIdx === this.activeSynthIdx && this.stepButtons && this.stepButtons[stepIndex]) {
        const cols = computeGridCols(synth.baseSteps, synth.rhythmSteps);
        this.refreshStepButtonVisual(this.stepButtons[stepIndex], stepIndex, cols);
      }

      if (this.isEditingLive()) {
        this.targets = this.targets.filter(
          (t) => !(t.synthIdx === synthIdx && t.rhythmStep === stepIndex)
        );
        if (newLevel > 0 && synth.enabled) {
          this.populateRhythmStepsForSynth(synthIdx, stepIndex);
        }
      } else if (this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextTargets = null;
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
      this.scheduleAutosave();
    }

    buildDrumStepGridUI() {
      const container = document.getElementById('drum-step-grid');
      if (!container) return;
      const sc = this.getEditScene();
      const total = sc.drumSteps;
      const cols = computeGridCols(sc.drumBaseSteps, total);
      const turn2StartRow =
        sc.drumLoopFactor === 2 ? Math.floor(sc.drumBaseSteps / cols) : -1;

      container.innerHTML = '';
      container.dataset.steps = String(total);
      container.dataset.cols = String(cols);

      this.drumStepButtons = [];
      for (let s = 0; s < total; s++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'step-pad drum-pad';
        if (sc.drumLoopFactor === 2 && s >= sc.drumBaseSteps) {
          btn.classList.add('is-turn2');
          if (Math.floor(s / cols) === turn2StartRow) {
            btn.classList.add('is-turn2-first-row');
          }
        }
        btn.dataset.step = String(s);
        this.refreshDrumStepPadVisual(btn, s, cols);

        // Ciclo por toque (funciona no celular e PC!):
        // 1º clique: batida normal (●) | 2º clique: batida com Eco (◆) | 3º clique: apaga!
        btn.addEventListener('click', () => {
          const curTrack = this.getEditScene().drumTracks[this.selectedDrumSample];
          const curVal = curTrack[s] || 0;
          const next = curVal === 0 ? 1 : curVal === 1 ? 2 : 0;
          this.setDrumStepValue(s, next);
        });

        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          const curTrack = this.getEditScene().drumTracks[this.selectedDrumSample];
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
      cols = computeGridCols(
        this.getEditScene().drumBaseSteps,
        this.getEditScene().drumSteps
      )
    ) {
      const sc = this.getEditScene();
      const val = sc.drumTracks[this.selectedDrumSample][stepIndex] || 0;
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
      const sc = this.getEditScene();
      sc.drumTracks[this.selectedDrumSample][stepIndex] = newVal;

      if (sc.drumStyle !== 'custom') {
        sc.drumStyle = 'custom';
        const sel = document.getElementById('select-drum-style');
        if (sel) sel.value = 'custom';
      }

      if (!this.isEditingLive() && this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextDrumStepScheduled = -1;
      }

      if (this.drumStepButtons && this.drumStepButtons[stepIndex]) {
        const cols = computeGridCols(sc.drumBaseSteps, sc.drumSteps);
        this.refreshDrumStepPadVisual(this.drumStepButtons[stepIndex], stepIndex, cols);
      }

      this.syncDrumSampleButtonsUI();
      this.scheduleAutosave();

      if (newVal > 0) {
        this.audio.init();
        this._fireDrum(this.selectedDrumSample, newVal >= 2 ? 1.15 : 0.9, newVal >= 2, null, sc);
      } else {
        this.audio.playUiClick(false);
      }
    }

    syncDrumSampleButtonsUI() {
      const sc = this.getEditScene();
      document.querySelectorAll('.drum-sample-btn').forEach((btn) => {
        const samp = btn.dataset.sample;
        const hasAny = sc.drumTracks[samp] && sc.drumTracks[samp].some((v) => v > 0);
        const pVol = this._getDrumPieceVol(sc, samp);
        btn.classList.toggle('is-selected', samp === this.selectedDrumSample);
        btn.classList.toggle('has-steps', Boolean(hasAny));
        btn.classList.toggle('is-piece-muted', pVol <= 0.001);
      });

      document.querySelectorAll('.drum-piece-vol-slider').forEach((slider) => {
        const samp = slider.dataset.pieceVol;
        const pVol = this._getDrumPieceVol(sc, samp);
        slider.value = String(pVol);
        const badge = document.getElementById(`val-drum-piece-${samp}`);
        if (badge) {
          badge.textContent = `${Math.round(pVol * 100)}%`;
        }
      });
    }

    syncDrumSequencerUI() {
      const sc = this.getEditScene();

      const drumCard = document.getElementById('drum-machine-card');
      if (drumCard) {
        const pal =
          CUSTOM_PALETTES[sc.colorPalette || 'default'] ||
          CUSTOM_PALETTES.default;
        if (pal.panelBg) {
          drumCard.style.setProperty('--drum-accent', pal.accent);
          drumCard.style.setProperty('--drum-panel-bg', pal.panelBg);
          drumCard.style.setProperty('--drum-inset-bg', pal.insetBg);
          drumCard.style.setProperty('--drum-border-dim', pal.borderDim);
          drumCard.style.setProperty('--drum-step-bg', pal.stepBg);
          drumCard.classList.add('has-custom-palette');
        } else {
          drumCard.style.removeProperty('--drum-accent');
          drumCard.style.removeProperty('--drum-panel-bg');
          drumCard.style.removeProperty('--drum-inset-bg');
          drumCard.style.removeProperty('--drum-border-dim');
          drumCard.style.removeProperty('--drum-step-bg');
          drumCard.classList.remove('has-custom-palette');
        }
      }

      const btnDrumToggle = document.getElementById('btn-drum-toggle');
      if (btnDrumToggle) {
        btnDrumToggle.textContent = sc.drumEnabled ? 'ON' : 'OFF';
        btnDrumToggle.classList.toggle('is-on', sc.drumEnabled);
      }

      const selectDrumKit = document.getElementById('select-drum-kit');
      if (selectDrumKit) selectDrumKit.value = sc.drumKit;

      const inputDrumVol = document.getElementById('input-drum-vol');
      const valDrumVol = document.getElementById('val-drum-vol');
      if (inputDrumVol && valDrumVol) {
        inputDrumVol.value = String(sc.drumVolume);
        valDrumVol.textContent = `${Math.round(sc.drumVolume * 100)}%`;
      }

      const selectDrumStyle = document.getElementById('select-drum-style');
      if (selectDrumStyle) selectDrumStyle.value = sc.drumStyle;

      document.querySelectorAll('.drum-size-btn').forEach((btn) => {
        btn.classList.toggle(
          'active',
          parseInt(btn.dataset.drumSteps, 10) === sc.drumBaseSteps
        );
      });

      document.querySelectorAll('.drum-loop-btn').forEach((btn) => {
        btn.classList.toggle(
          'active',
          Math.abs(parseFloat(btn.dataset.drumLoop) - sc.drumLoopFactor) < 0.01
        );
      });

      this.syncDrumSampleButtonsUI();

      const cols = computeGridCols(sc.drumBaseSteps, sc.drumSteps);
      if (
        !this.drumStepButtons ||
        this.drumStepButtons.length !== sc.drumSteps
      ) {
        this.buildDrumStepGridUI();
      } else {
        for (let s = 0; s < sc.drumSteps; s++) {
          this.refreshDrumStepPadVisual(this.drumStepButtons[s], s, cols);
        }
      }
    }

    _getEffectiveSynthVisual(synth, sIdx) {
      const base = SYNTH_VISUALS[sIdx] || SYNTH_VISUALS[0];
      const themeDef =
        THEME_DEFAULT_VISUAL[this.config.themeMode] ||
        THEME_DEFAULT_VISUAL.flowers;
      const palId = (synth && synth.colorPalette) || 'default';
      const pal = CUSTOM_PALETTES[palId];
      if (!pal || !pal.accent) {
        return {
          ...base,
          outer: themeDef.outer,
          inner: themeDef.inner,
          halo: themeDef.halo,
          contrastText: themeDef.contrastText,
          fill: themeDef.fill,
          rootFill: themeDef.rootFill,
        };
      }
      return {
        ...base,
        outer: pal.accent,
        inner: pal.accent,
        halo: pal.stepBg || base.halo,
        contrastText: pal.contrastText || '#160d2e',
      };
    }

    cloneSynthInto(srcSynth, destScene, destIdx) {
      const len = destScene.synths[destIdx]
        ? destScene.synths[destIdx].rhythmSteps
        : srcSynth.rhythmSteps;
      const cloned = this._makeSynthState(destIdx, {
        ...srcSynth,
        rhythmPattern: (srcSynth.rhythmPattern || []).slice(),
        stepNotes: (srcSynth.stepNotes || []).slice(),
        lfoTargets: { ...(srcSynth.lfoTargets || {}) },
        customName: srcSynth.customName || '',
        colorPalette: srcSynth.colorPalette || 'default',
      });
      cloned.synthIdx = destIdx;
      destScene.synths[destIdx] = cloned;
      this.audio.warmSynthPatch(cloned);
      if (destScene === this.getPlayScene() && this.isEditingLive()) {
        this.populateRhythmStepsForSynth(destIdx);
      } else if (this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextTargets = null;
      }
      return len;
    }

    toggleSynthActionMode(mode) {
      const nextMode = this.synthActionMode === mode ? null : mode;
      this.synthActionMode = nextMode;
      this.synthRemoveCandidate = null;
      if (nextMode) {
        this.synthDrawerTab = null;
      }
      this.syncActiveSynthUI();
      this.audio.playUiClick(Boolean(nextMode));
    }

    copySynthFromSourceIntoCurrent(srcIdx) {
      const sc = this.getEditScene();
      const destIdx = this.activeSynthIdx;
      this.synthActionMode = null;
      if (srcIdx < 0 || srcIdx >= sc.synths.length || srcIdx === destIdx) {
        this.syncActiveSynthUI();
        this.audio.playUiClick(false);
        return;
      }
      this.cloneSynthInto(sc.synths[srcIdx], sc, destIdx);
      this.syncActiveSynthUI();
      this.scheduleAutosave();
      this.audio.playUiClick(true);
      this.showLiveIoFeedback(
        `✓ SYNTH ${srcIdx + 1} COPIADO PARA SYNTH ${destIdx + 1}!`,
        'ok',
        2400
      );
    }

    copyCurrentSynthIntoTarget(destIdx) {
      const sc = this.getEditScene();
      const srcIdx = this.activeSynthIdx;
      this.synthActionMode = null;
      if (destIdx < 0 || destIdx >= sc.synths.length || destIdx === srcIdx) {
        this.syncActiveSynthUI();
        this.audio.playUiClick(false);
        return;
      }
      this.cloneSynthInto(sc.synths[srcIdx], sc, destIdx);
      this.syncActiveSynthUI();
      this.scheduleAutosave();
      this.audio.playUiClick(true);
      this.showLiveIoFeedback(
        `✓ SYNTH ${srcIdx + 1} COPIADO PARA SYNTH ${destIdx + 1}!`,
        'ok',
        2400
      );
    }

    toggleSynthDrawerTab(tab) {
      const nextTab = this.synthDrawerTab === tab ? null : tab;
      this.synthDrawerTab = nextTab;
      if (nextTab) {
        this.synthActionMode = null;
        this.synthRemoveCandidate = null;
      }
      this.syncActiveSynthUI();
      if (nextTab === 'rename') {
        const inp = document.getElementById('input-synth-name');
        if (inp) {
          inp.focus();
          inp.select();
        }
      }
      this.audio.playUiClick(Boolean(nextTab));
    }

    applySynthRename(rawName) {
      const syn = this.getActiveSynth();
      syn.customName = typeof rawName === 'string' ? rawName.trim().slice(0, 14) : '';
      this.synthDrawerTab = null;
      this.syncActiveSynthUI();
      this.scheduleAutosave();
      this.audio.playUiClick(true);
      this.showLiveIoFeedback(
        syn.customName
          ? `✓ SYNTH ${this.activeSynthIdx + 1} RENOMEADO: "${syn.customName}"`
          : `✓ NOME PADRÃO RESTAURADO NO SYNTH ${this.activeSynthIdx + 1}`,
        'ok',
        2200
      );
    }

    applySynthPalette(paletteId) {
      const syn = this.getActiveSynth();
      syn.colorPalette = CUSTOM_PALETTES[paletteId] ? paletteId : 'default';
      this.syncActiveSynthUI();
      this.scheduleAutosave();
      this.audio.playUiClick(true);
    }

    renderSynthMetaDrawer() {
      const drawer = document.getElementById('synth-meta-drawer');
      const renameRow = document.getElementById('synth-rename-row');
      const colorRow = document.getElementById('synth-color-row');
      if (!drawer || !renameRow || !colorRow) return;

      const tab = this.synthDrawerTab;
      drawer.hidden = !tab;
      renameRow.hidden = tab !== 'rename';
      colorRow.hidden = tab !== 'color';

      const syn = this.getActiveSynth();
      if (tab === 'rename') {
        const inp = document.getElementById('input-synth-name');
        if (inp && document.activeElement !== inp) {
          inp.value = syn.customName || '';
        }
      } else if (tab === 'color') {
        const swatches = document.getElementById('synth-palette-swatches');
        if (swatches) {
          swatches.innerHTML = '';
          const activeId = syn.colorPalette || 'default';
          Object.values(CUSTOM_PALETTES).forEach((pal) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'palette-swatch-btn';
            if (pal.id === activeId) btn.classList.add('is-active');
            btn.dataset.paletteId = pal.id;

            const chip = document.createElement('span');
            chip.className = 'palette-swatch-chip';
            const themeDef =
              THEME_DEFAULT_VISUAL[this.config.themeMode] ||
              THEME_DEFAULT_VISUAL.flowers;
            chip.style.background = pal.accent || themeDef.outer;
            btn.appendChild(chip);
            btn.appendChild(document.createTextNode(pal.name));

            btn.addEventListener('click', () => {
              this.applySynthPalette(pal.id);
            });
            swatches.appendChild(btn);
          });
        }
      }
    }

    addSynthToEditScene() {
      const sc = this.getEditScene();
      if (sc.synths.length >= MAX_SYNTHS) {
        this.showLiveIoFeedback(`⚠ MÁXIMO DE ${MAX_SYNTHS} SYNTHS POR PRESET ATINGIDO`, 'warn', 2600);
        this.audio.playUiClick(false);
        return;
      }
      this.synthActionMode = null;
      this.synthRemoveCandidate = null;
      this.synthDrawerTab = null;
      const newIdx = sc.synths.length;
      const newSynth = this._makeSynthState(newIdx, {
        enabled: true,
        timbre: 'super_pluck',
        volume: 0.78,
        cutoff: 1.05,
        echoSend: 0.30,
        rhythmPresetKey: 'contratempo',
        baseSteps: 16,
        melodyMotion: 'arp_up',
        meanRadiansPerTarget: 1.25,
      });
      sc.synths.push(newSynth);
      this.activeSynthIdx = newIdx;
      this.audio.warmSynthPatch(newSynth);

      if (this.isEditingLive()) {
        this.populateRhythmStepsForSynth(newIdx);
      } else if (this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextTargets = null;
      }

      this.syncActiveSynthUI();
      this.scheduleAutosave();
      this.audio.playUiClick(true);
      this.showLiveIoFeedback(`+ SYNTH ${newIdx + 1} ADICIONADO AO PRESET!`, 'ok', 2200);
    }

    removeSynthFromEditScene(sIdx) {
      const sc = this.getEditScene();
      if (sIdx < MIN_SYNTHS || sIdx >= sc.synths.length) return;
      this.synthActionMode = null;
      this.synthRemoveCandidate = null;
      this.synthDrawerTab = null;
      sc.synths.splice(sIdx, 1);
      for (let i = 0; i < sc.synths.length; i++) {
        sc.synths[i].synthIdx = i;
      }
      if (this.activeSynthIdx >= sc.synths.length) {
        this.activeSynthIdx = sc.synths.length - 1;
      } else if (this.activeSynthIdx > sIdx) {
        this.activeSynthIdx--;
      }

      if (this.isEditingLive()) {
        this.targets = this.targets.filter((t) => t.rhythmStep === null);
        for (let i = 0; i < sc.synths.length; i++) {
          this.populateRhythmStepsForSynth(i);
        }
      } else if (this.queuedSceneIdx === this.editingSceneIdx) {
        this.queuedNextTargets = null;
      }

      this.syncActiveSynthUI();
      this.scheduleAutosave();
      this.audio.playUiClick(false);
    }

    renderSynthTabsBar() {
      const bar = document.getElementById('synth-tabs-bar');
      if (!bar) return;
      const editScene = this.getEditScene();
      if (this.activeSynthIdx >= editScene.synths.length) {
        this.activeSynthIdx = Math.max(0, editScene.synths.length - 1);
      }
      const idx = this.activeSynthIdx;
      const mode = this.synthActionMode;
      bar.innerHTML = '';

      editScene.synths.forEach((sObj, sIdx) => {
        const vis = this._getEffectiveSynthVisual(sObj, sIdx);
        const isLockedBase = mode === 'remove' && sIdx < MIN_SYNTHS;
        const isRemoveCandidate =
          mode === 'remove' && this.synthRemoveCandidate === sIdx;
        const isRemoveTarget =
          mode === 'remove' && sIdx >= MIN_SYNTHS && !isRemoveCandidate;
        const isCopyOption =
          (mode === 'copy_from' || mode === 'copy_to') && sIdx !== idx;

        const item = document.createElement('div');
        item.className = 'synth-tab-item';
        if (sIdx === idx) item.classList.add('is-selected');
        if (!sObj.enabled) item.classList.add('is-disabled');
        if (isCopyOption) item.classList.add('is-copy-source');
        if (isLockedBase) item.classList.add('is-locked-base');
        if (isRemoveTarget) item.classList.add('is-remove-target');
        if (isRemoveCandidate) item.classList.add('is-remove-candidate');
        item.dataset.synth = String(sIdx);
        item.style.setProperty('--active-synth-color', vis.outer);

        const selBtn = document.createElement('button');
        selBtn.type = 'button';
        selBtn.className = 'synth-tab-select';
        selBtn.dataset.synthSelect = String(sIdx);

        const dot = document.createElement('span');
        dot.className = 'synth-color-dot';
        dot.style.background = vis.outer;
        selBtn.appendChild(dot);

        const displayName = sObj.customName ? sObj.customName : `SYNTH ${sIdx + 1}`;
        selBtn.appendChild(document.createTextNode(` ${displayName}`));
        selBtn.addEventListener('click', () => {
          if (this.synthActionMode === 'copy_from') {
            this.copySynthFromSourceIntoCurrent(sIdx);
            return;
          }
          if (this.synthActionMode === 'copy_to') {
            this.copyCurrentSynthIntoTarget(sIdx);
            return;
          }
          if (this.synthActionMode === 'remove') {
            if (sIdx < MIN_SYNTHS) {
              this.showLiveIoFeedback(
                `⚠ OS ${MIN_SYNTHS} SYNTHS PADRÃO NÃO PODEM SER REMOVIDOS`,
                'warn',
                2600
              );
              this.audio.playUiClick(false);
              return;
            }
            if (this.synthRemoveCandidate === sIdx) {
              this.removeSynthFromEditScene(sIdx);
              return;
            }
            this.synthRemoveCandidate = sIdx;
            this.syncActiveSynthUI();
            this.audio.playUiClick(true);
            return;
          }
          if (sIdx === this.activeSynthIdx) return;
          this.activeSynthIdx = sIdx;
          this.syncActiveSynthUI();
          this.audio.playUiClick(true);
        });

        const pwrBtn = document.createElement('button');
        pwrBtn.type = 'button';
        pwrBtn.className = 'synth-tab-power';
        pwrBtn.dataset.synthPower = String(sIdx);
        pwrBtn.title = `Ligar/Desligar ${displayName}`;
        pwrBtn.textContent = sObj.enabled ? 'ON' : 'OFF';
        pwrBtn.classList.toggle('is-on', sObj.enabled);
        pwrBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggleSynthPower(sIdx);
          this.scheduleAutosave();
        });

        item.appendChild(selBtn);
        item.appendChild(pwrBtn);
        bar.appendChild(item);
      });
    }

    syncActiveSynthUI() {
      const editScene = this.getEditScene();
      if (this.activeSynthIdx >= editScene.synths.length) {
        this.activeSynthIdx = Math.max(0, editScene.synths.length - 1);
      }
      const idx = this.activeSynthIdx;
      const syn = editScene.synths[idx];
      const vis = this._getEffectiveSynthVisual(syn, idx);
      const pal = CUSTOM_PALETTES[syn.colorPalette || 'default'] || CUSTOM_PALETTES.default;

      this.renderSynthTabsBar();

      const editorShell = document.getElementById('synth-editor-box');
      if (editorShell) {
        editorShell.dataset.synthIdx = String(idx);
        editorShell.style.setProperty('--active-synth-color', vis.outer);
        editorShell.style.setProperty('--active-synth-step-bg', vis.halo);
        editorShell.style.setProperty('--active-synth-accent-bg', vis.outer);
        editorShell.style.setProperty(
          '--active-synth-accent-text',
          vis.contrastText || '#160d2e'
        );
        if (pal.panelBg) {
          editorShell.style.setProperty('--synth-panel-bg', pal.panelBg);
          editorShell.style.setProperty('--synth-inset-bg', pal.insetBg);
          editorShell.style.setProperty('--synth-border-dim', pal.borderDim);
          editorShell.classList.add('has-custom-palette');
        } else {
          editorShell.style.removeProperty('--synth-panel-bg');
          editorShell.style.removeProperty('--synth-inset-bg');
          editorShell.style.removeProperty('--synth-border-dim');
          editorShell.classList.remove('has-custom-palette');
        }
        editorShell.classList.toggle('synth-is-off', !syn.enabled);
      }

      const btnAddSynth = document.getElementById('btn-add-synth');
      if (btnAddSynth) {
        btnAddSynth.disabled = editScene.synths.length >= MAX_SYNTHS;
        btnAddSynth.title = `Adicionar Synth (${editScene.synths.length}/${MAX_SYNTHS})`;
      }

      const btnRemoveSynth = document.getElementById('btn-remove-synth');
      if (btnRemoveSynth) {
        const hasExtras = editScene.synths.length > MIN_SYNTHS;
        const armed = this.synthActionMode === 'remove';
        const hasCand = armed && this.synthRemoveCandidate !== null;
        btnRemoveSynth.disabled = !hasExtras && !armed;
        btnRemoveSynth.classList.toggle('is-remove-armed', armed && !hasCand);
        btnRemoveSynth.classList.toggle('is-remove-confirm', hasCand);
        btnRemoveSynth.textContent = hasCand
          ? `⚠ CONFIRMAR S${this.synthRemoveCandidate + 1}?`
          : armed
          ? '✕ CANCELAR'
          : '✕ REMOVER';
      }

      const btnCopySynthFrom = document.getElementById('btn-copy-synth-from');
      if (btnCopySynthFrom) {
        const armed = this.synthActionMode === 'copy_from';
        btnCopySynthFrom.classList.toggle('is-armed', armed);
        btnCopySynthFrom.textContent = armed ? '✕ CANCELAR' : 'COPIAR DE';
      }

      const btnCopySynthTo = document.getElementById('btn-copy-synth-to');
      if (btnCopySynthTo) {
        const armed = this.synthActionMode === 'copy_to';
        btnCopySynthTo.classList.toggle('is-armed', armed);
        btnCopySynthTo.textContent = armed ? '✕ CANCELAR' : 'COPIAR PARA';
      }

      const btnRenameSynth = document.getElementById('btn-rename-synth');
      if (btnRenameSynth) {
        btnRenameSynth.classList.toggle('is-armed', this.synthDrawerTab === 'rename');
      }

      const btnColorSynth = document.getElementById('btn-color-synth');
      if (btnColorSynth) {
        btnColorSynth.classList.toggle('is-armed', this.synthDrawerTab === 'color');
      }

      const synthStatusEl = document.getElementById('synth-action-status');
      if (synthStatusEl) {
        if (this.synthActionMode === 'copy_from') {
          synthStatusEl.hidden = false;
          synthStatusEl.textContent = `CLIQUE NO SYNTH P/ COPIAR → SYNTH ${idx + 1}`;
          synthStatusEl.classList.add('is-waiting');
        } else if (this.synthActionMode === 'copy_to') {
          synthStatusEl.hidden = false;
          synthStatusEl.textContent = `CLIQUE ONDE SALVAR CÓPIA DO SYNTH ${idx + 1}`;
          synthStatusEl.classList.add('is-waiting');
        } else if (this.synthActionMode === 'remove') {
          synthStatusEl.hidden = false;
          if (this.synthRemoveCandidate !== null) {
            synthStatusEl.textContent = `CLIQUE EM CONFIRMAR P/ EXCLUIR SYNTH ${
              this.synthRemoveCandidate + 1
            }`;
          } else {
            synthStatusEl.textContent = `SELECIONE UM SYNTH EXTRA (5–${editScene.synths.length}) P/ REMOVER`;
          }
          synthStatusEl.classList.add('is-waiting');
        } else {
          synthStatusEl.hidden = true;
          synthStatusEl.textContent = '';
          synthStatusEl.classList.remove('is-waiting');
        }
      }

      this.renderSynthMetaDrawer();

      const btnSynthEnable = document.getElementById('btn-synth-enable');
      if (btnSynthEnable) {
        const label = syn.customName ? syn.customName : `SYNTH ${idx + 1}`;
        btnSynthEnable.textContent = syn.enabled
          ? `● ${label}: ATIVO`
          : `○ ${label}: DESATIVADO`;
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

      document.querySelectorAll('.synth-filter-type-btn').forEach((btn) => {
        const fType = btn.dataset.filterType || 'lowpass';
        btn.classList.toggle('active', fType === (syn.filterType || 'lowpass'));
      });

      document.querySelectorAll('.synth-oct-btn').forEach((btn) => {
        const oct = parseInt(btn.dataset.octShift, 10) || 0;
        btn.classList.toggle('active', oct === (syn.octaveShift || 0));
      });

      const inputEcho = document.getElementById('input-echo');
      const valEcho = document.getElementById('val-echo');
      if (inputEcho && valEcho) {
        inputEcho.value = String(syn.echoSend);
        valEcho.textContent = `${Math.round((syn.echoSend / 0.85) * 100)}%`;
      }

      document.querySelectorAll('.synth-subtab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.synthSubtab === this.activeSynthSubTab);
      });
      const effectsSubPanel = document.getElementById('synth-subtab-effects');
      const envelopeSubPanel = document.getElementById('synth-subtab-envelope');
      const lfoSubPanel = document.getElementById('synth-subtab-lfo');
      if (effectsSubPanel) {
        effectsSubPanel.classList.toggle('is-hidden', this.activeSynthSubTab !== 'effects');
      }
      if (envelopeSubPanel) {
        envelopeSubPanel.classList.toggle('is-hidden', this.activeSynthSubTab !== 'envelope');
      }
      if (lfoSubPanel) {
        lfoSubPanel.classList.toggle('is-hidden', this.activeSynthSubTab !== 'lfo');
      }

      document.querySelectorAll('.lfo-wave-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.lfoWave === (syn.lfoWave || 'sine'));
      });
      const inLfoRate = document.getElementById('input-lfo-rate');
      const valLfoRate = document.getElementById('val-lfo-rate');
      if (inLfoRate) inLfoRate.value = String(syn.lfoRate ?? 2.0);
      if (valLfoRate) valLfoRate.textContent = `${(syn.lfoRate ?? 2.0).toFixed(1)} Hz`;

      const inLfoPhase = document.getElementById('input-lfo-phase');
      const valLfoPhase = document.getElementById('val-lfo-phase');
      if (inLfoPhase) inLfoPhase.value = String(syn.lfoPhase ?? 0);
      if (valLfoPhase) valLfoPhase.textContent = `${Math.round(syn.lfoPhase ?? 0)}°`;

      const inLfoDepth = document.getElementById('input-lfo-depth');
      const valLfoDepth = document.getElementById('val-lfo-depth');
      if (inLfoDepth) inLfoDepth.value = String(Math.round((syn.lfoDepth ?? 0) * 100));
      if (valLfoDepth) valLfoDepth.textContent = `${Math.round((syn.lfoDepth ?? 0) * 100)}%`;

      const lfoTargets = syn.lfoTargets || {};
      document.querySelectorAll('.lfo-target-btn').forEach((btn) => {
        const tgt = btn.dataset.lfoTarget;
        btn.classList.toggle('active', Boolean(lfoTargets[tgt]));
      });

      const envPairs = [
        ['input-env-attack', 'val-env-attack', syn.envAttack ?? 0.003, 'ms'],
        ['input-env-decay', 'val-env-decay', syn.envDecay ?? 0.25, 'ms'],
        ['input-env-sustain', 'val-env-sustain', syn.envSustain ?? 1.0, '%'],
        ['input-env-release', 'val-env-release', syn.envRelease ?? 0.40, 'ms'],
        ['input-env-gate', 'val-env-gate', syn.envGate ?? 0.50, 'ms'],
      ];
      envPairs.forEach(([inId, valId, v, unit]) => {
        const inp = document.getElementById(inId);
        const badge = document.getElementById(valId);
        if (inp) inp.value = String(v);
        if (badge) {
          badge.textContent =
            unit === '%' ? `${Math.round(v * 100)}%` : `${Math.round(v * 1000)} ms`;
        }
      });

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
        const notesPerTurn = TWO_PI / Math.max(0.08, syn.meanRadiansPerTarget);
        rateSlider.value = String(Math.max(0.5, Math.min(24, notesPerTurn)));
        rateNumber.value = notesPerTurn.toFixed(1).replace(/\.0$/, '');
        document.querySelectorAll('.preset-btn').forEach((btn) => {
          const pNotes = parseFloat(btn.dataset.notesPerTurn);
          btn.classList.toggle('active', Math.abs(pNotes - notesPerTurn) < 0.35);
        });
      }

      this.syncNoteBrushUI();
      this.buildStepGridUI();
      this.rebuildRadarGrid();
    }

    /**
     * Reinicia a agulha e todos os compassos (3 Synths + Drum Machine) do início (000° N / Volta 1),
     * sem apagar nenhum padrão rítmico, nota fixa ou configuração!
     */
    restartAllCompassos() {
      this.audio.cancelPendingLookahead();

      this.sweepAngle = this.northAngle;
      this.totalRadiansSwept = 0;
      this.sceneAnchorSwept = 0;
      this.lastDrumGlobalStep = -1;
      this.lastScheduledDrumGlobalStep = -1;
      this._reanchorAudioClock();

      if (this.queuedSceneIdx !== null) {
        const curPlay = this.getPlayScene();
        this.queuedSwitchSwept = (curPlay.drumLoopFactor || 1) * TWO_PI;
        this.queuedNextTargets = null;
        this.queuedNextDrumStepScheduled = -1;
      }

      if (
        this.lastHighlightedStep >= 0 &&
        this.stepButtons &&
        this.stepButtons[this.lastHighlightedStep]
      ) {
        this.stepButtons[this.lastHighlightedStep].classList.remove('is-playhead');
      }
      this.lastHighlightedStep = -1;

      if (
        this.lastDrumPlayhead >= 0 &&
        this.drumStepButtons &&
        this.drumStepButtons[this.lastDrumPlayhead]
      ) {
        this.drumStepButtons[this.lastDrumPlayhead].classList.remove('is-playhead');
      }
      this.lastDrumPlayhead = -1;

      this.flowers = [];
      this.particles = [];
      this.targets = this.buildInitialTargetsForScene(this.playingSceneIdx, 0);

      this.lastRenderTimestamp = 0;
      this.updateHUD(0.2);
    }

    toggleSynthPower(synthIdx) {
      const sc = this.getEditScene();
      const syn = sc.synths[synthIdx];
      if (!syn) return;
      syn.enabled = !syn.enabled;
      this.seedSynthInitialState(synthIdx);
      this.syncActiveSynthUI();
      this.audio.playUiClick(syn.enabled);
    }

    syncSpeedLabel({ skipNumberInput = false, skipSlider = false } = {}) {
      const bpmInput = document.getElementById('input-bpm-number');
      const speedSlider = document.getElementById('input-speed');
      const v = this.config.sweepSpeedRadPerSec;
      const bpm = Math.max(15, Math.min(240, Math.round((v / TWO_PI) * 60 * 4)));
      if (bpmInput && !skipNumberInput) {
        bpmInput.value = String(bpm);
      }
      if (speedSlider && !skipSlider) {
        speedSlider.value = String(v);
      }
      this.audio.syncDelayToSweep(v, 4);
    }

    syncAudioButtonState() {
      const btnAudio = document.getElementById('btn-audio');
      if (!btnAudio) return;
      if (!this.audio.enabled) {
        btnAudio.textContent = 'SOM: OFF';
        btnAudio.classList.remove('is-on');
        btnAudio.classList.add('is-muted');
      } else if (this.audio.isReady()) {
        btnAudio.textContent = 'SOM: ON';
        btnAudio.classList.add('is-on');
        btnAudio.classList.remove('is-muted');
      } else {
        btnAudio.textContent = 'LIGAR SOM';
        btnAudio.classList.add('is-on');
        btnAudio.classList.remove('is-muted');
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

      // 2. Playheads das grades: mostra andamento quando estamos vendo o quadradinho que está NO AR!
      const curSynth = this.getActiveSynth();
      const editScene = this.getEditScene();
      const showLivePlayhead = this.isEditingLive();

      if (
        showLivePlayhead &&
        curSynth.spawnMode !== 'random' &&
        this.stepButtons &&
        this.stepButtons.length > 0
      ) {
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
      } else if (!showLivePlayhead && this.lastHighlightedStep >= 0) {
        if (this.stepButtons && this.stepButtons[this.lastHighlightedStep]) {
          this.stepButtons[this.lastHighlightedStep].classList.remove('is-playhead');
        }
        this.lastHighlightedStep = -1;
      }

      if (showLivePlayhead && this.drumStepButtons && this.drumStepButtons.length > 0) {
        const curDrumStep = this.sweptToCurrentStepFloor(
          editScene.drumSteps,
          editScene.drumLoopFactor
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
      } else if (!showLivePlayhead && this.lastDrumPlayhead >= 0) {
        if (this.drumStepButtons && this.drumStepButtons[this.lastDrumPlayhead]) {
          this.drumStepButtons[this.lastDrumPlayhead].classList.remove('is-playhead');
        }
        this.lastDrumPlayhead = -1;
      }

      // 3. Contador leve de interface (~10 Hz e apenas quando muda!)
      if (this.recState === 'recording') {
        this._updateRecordingTimerUI();
      }
      this.hudTimer += dt;
      if (this.hudTimer < 0.10) return;
      this.hudTimer = 0;

      const expectedPerTurn = (TWO_PI / curSynth.meanRadiansPerTarget).toFixed(1);
      this._setHudText(
        'expected',
        this.hudElements.expectedPerTurn,
        `~${expectedPerTurn} notas / volta`
      );
    }

    enterFromWelcomeBanner() {
      if (!this.welcomeOpen) return;
      this.welcomeOpen = false;
      const welcomeModal = document.getElementById('welcome-modal');
      if (welcomeModal) {
        welcomeModal.hidden = true;
      }
      this.audio.enabled = true;
      this.audio.init();
      this.warmActiveSynths();
      this.config.paused = false;
      this.restartAllCompassos();
      this.syncAudioButtonState();
      this.syncPauseButtonUI();
      this.syncSpeedLabel();
    }

    bindUI() {
      this.hudElements = {
        expectedPerTurn: document.getElementById('expected-per-turn'),
        radarHint: document.getElementById('radar-hint'),
      };

      const welcomeModal = document.getElementById('welcome-modal');
      const btnWelcomeEnter = document.getElementById('btn-welcome-enter');
      if (btnWelcomeEnter) {
        btnWelcomeEnter.addEventListener('click', () => {
          this.enterFromWelcomeBanner();
        });
      }
      if (welcomeModal) {
        welcomeModal.addEventListener('click', (e) => {
          if (e.target === welcomeModal) {
            this.enterFromWelcomeBanner();
          }
        });
      }
      window.addEventListener('keydown', (e) => {
        if (this.welcomeOpen && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          this.enterFromWelcomeBanner();
        }
      });

      const unlockHandler = (e) => {
        if (this.welcomeOpen) {
          if (e && e.target && e.target.closest && e.target.closest('.welcome-ig-link')) {
            return;
          }
          return;
        }
        if (this.audio.enabled && !this.audio.isReady()) {
          this.audio.unlockOnGesture();
          this.warmActiveSynths();
          this.syncSpeedLabel();
          setTimeout(() => {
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

      // Live Set: Barra horizontal de ações (Adicionar, Remover c/ confirmação, Copiar, Renomear, Cor)
      const btnAddScene = document.getElementById('btn-add-scene');
      if (btnAddScene) {
        btnAddScene.addEventListener('click', () => {
          this.addLiveScene();
        });
      }
      const btnRemoveScene = document.getElementById('btn-remove-scene');
      if (btnRemoveScene) {
        btnRemoveScene.addEventListener('click', () => {
          if (this.copyMode === 'remove' && this.sceneRemoveCandidate !== null) {
            this.removeLiveScene(this.sceneRemoveCandidate);
          } else {
            this.toggleCopyPresetMode('remove');
          }
        });
      }
      const btnCopyFrom = document.getElementById('btn-copy-from');
      if (btnCopyFrom) {
        btnCopyFrom.addEventListener('click', () => {
          this.toggleCopyPresetMode('from');
        });
      }
      const btnCopyTo = document.getElementById('btn-copy-to');
      if (btnCopyTo) {
        btnCopyTo.addEventListener('click', () => {
          this.toggleCopyPresetMode('to');
        });
      }
      const btnRenameScene = document.getElementById('btn-rename-scene');
      if (btnRenameScene) {
        btnRenameScene.addEventListener('click', () => {
          this.toggleSceneDrawerTab('rename');
        });
      }
      const btnColorScene = document.getElementById('btn-color-scene');
      if (btnColorScene) {
        btnColorScene.addEventListener('click', () => {
          this.toggleSceneDrawerTab('color');
        });
      }
      const inputSceneName = document.getElementById('input-scene-name');
      const btnSceneNameOk = document.getElementById('btn-scene-name-ok');
      if (btnSceneNameOk && inputSceneName) {
        btnSceneNameOk.addEventListener('click', () => {
          this.applySceneRename(inputSceneName.value);
        });
        inputSceneName.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            this.applySceneRename(inputSceneName.value);
          }
        });
      }

      // Synths: Barra horizontal de ações (Adicionar, Remover c/ confirmação, Copiar, Renomear, Cor)
      const btnAddSynth = document.getElementById('btn-add-synth');
      if (btnAddSynth) {
        btnAddSynth.addEventListener('click', () => {
          this.addSynthToEditScene();
        });
      }
      const btnRemoveSynth = document.getElementById('btn-remove-synth');
      if (btnRemoveSynth) {
        btnRemoveSynth.addEventListener('click', () => {
          if (
            this.synthActionMode === 'remove' &&
            this.synthRemoveCandidate !== null
          ) {
            this.removeSynthFromEditScene(this.synthRemoveCandidate);
          } else {
            this.toggleSynthActionMode('remove');
          }
        });
      }
      const btnCopySynthFrom = document.getElementById('btn-copy-synth-from');
      if (btnCopySynthFrom) {
        btnCopySynthFrom.addEventListener('click', () => {
          this.toggleSynthActionMode('copy_from');
        });
      }
      const btnCopySynthTo = document.getElementById('btn-copy-synth-to');
      if (btnCopySynthTo) {
        btnCopySynthTo.addEventListener('click', () => {
          this.toggleSynthActionMode('copy_to');
        });
      }
      const btnRenameSynth = document.getElementById('btn-rename-synth');
      if (btnRenameSynth) {
        btnRenameSynth.addEventListener('click', () => {
          this.toggleSynthDrawerTab('rename');
        });
      }
      const btnColorSynth = document.getElementById('btn-color-synth');
      if (btnColorSynth) {
        btnColorSynth.addEventListener('click', () => {
          this.toggleSynthDrawerTab('color');
        });
      }
      const inputSynthName = document.getElementById('input-synth-name');
      const btnSynthNameOk = document.getElementById('btn-synth-name-ok');
      if (btnSynthNameOk && inputSynthName) {
        btnSynthNameOk.addEventListener('click', () => {
          this.applySynthRename(inputSynthName.value);
        });
        inputSynthName.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            this.applySynthRename(inputSynthName.value);
          }
        });
      }

      // Botões de Gravar (REC), Salvar (.json), Carregar (.json + Drag & Drop), Link (#set=) e Fábrica no topo
      const btnRecSet = document.getElementById('btn-rec-set');
      const btnSaveSet = document.getElementById('btn-save-set');
      const btnLoadSet = document.getElementById('btn-load-set');
      const inputLoadSetFile = document.getElementById('input-load-set-file');
      const btnShareSet = document.getElementById('btn-share-set');
      const btnFactorySet = document.getElementById('btn-factory-set');
      const projectIoHeader = document.getElementById('project-io-header');

      if (btnRecSet) {
        btnRecSet.addEventListener('click', () => {
          this.toggleLiveRecording();
        });
      }

      if (btnSaveSet) {
        btnSaveSet.addEventListener('click', () => {
          this.downloadLiveSetFile();
        });
      }

      if (btnLoadSet && inputLoadSetFile) {
        btnLoadSet.addEventListener('click', () => {
          inputLoadSetFile.value = '';
          inputLoadSetFile.click();
        });
        inputLoadSetFile.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (file) {
            this.audio.unlockOnGesture();
            this.importLiveSetFile(file);
            this.syncAudioButtonState();
          }
        });
      }

      if (btnShareSet) {
        btnShareSet.addEventListener('click', () => {
          this.copyShareableLiveSetLink();
        });
      }

      if (btnFactorySet) {
        btnFactorySet.addEventListener('click', () => {
          if (!this._confirmFactoryArmed) {
            this._confirmFactoryArmed = true;
            btnFactorySet.classList.add('is-confirming');
            btnFactorySet.textContent = '⚠ FÁBRICA?';
            this.showLiveIoFeedback(
              '⚠ TOQUE NOVAMENTE EM "⚠ FÁBRICA?" PARA RESTAURAR OS PRESETS DE FÁBRICA',
              'warn',
              3600
            );
            this.audio.playUiClick(false);
            this._confirmFactoryTimer = setTimeout(() => {
              this._disarmFactoryConfirm();
            }, 3600);
            return;
          }
          this.restoreFactoryLiveSet();
        });
      }

      // Eventos do Modal de Salvamento (Renomear + Escolher Local p/ .json e Áudio REC)
      const saveModal = document.getElementById('save-file-modal');
      const inputSaveFilename = document.getElementById('input-save-filename');
      const btnSaveModalPicker = document.getElementById('btn-save-modal-picker');
      const btnSaveModalDirect = document.getElementById('btn-save-modal-direct');
      const btnSaveModalCancel = document.getElementById('btn-save-modal-cancel');
      const btnSaveModalClose = document.getElementById('btn-save-modal-close');

      if (btnSaveModalPicker) {
        btnSaveModalPicker.addEventListener('click', () => {
          this._confirmSaveModalWithPicker();
        });
      }
      if (btnSaveModalDirect) {
        btnSaveModalDirect.addEventListener('click', () => {
          this._confirmSaveModalDirectDownload();
        });
      }
      if (btnSaveModalCancel) {
        btnSaveModalCancel.addEventListener('click', () => {
          this.closeSaveFileModal();
          this.audio.playUiClick(false);
        });
      }
      if (btnSaveModalClose) {
        btnSaveModalClose.addEventListener('click', () => {
          this.closeSaveFileModal();
          this.audio.playUiClick(false);
        });
      }
      if (saveModal) {
        saveModal.addEventListener('click', (e) => {
          if (e.target === saveModal) {
            this.closeSaveFileModal();
          }
        });
      }
      if (inputSaveFilename) {
        inputSaveFilename.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (btnSaveModalPicker && !btnSaveModalPicker.hidden) {
              this._confirmSaveModalWithPicker();
            } else {
              this._confirmSaveModalDirectDownload();
            }
          } else if (e.key === 'Escape') {
            e.preventDefault();
            this.closeSaveFileModal();
          }
        });
      }
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && saveModal && !saveModal.hidden) {
          this.closeSaveFileModal();
        }
      });

      // Suporte a Arrastar e Soltar (Drag & Drop) de arquivo .json em qualquer lugar da janela
      let dragDepth = 0;
      window.addEventListener('dragenter', (e) => {
        if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
          dragDepth++;
          if (projectIoHeader) projectIoHeader.classList.add('is-dragover');
          this.showLiveIoFeedback('📂 SOLTE O ARQUIVO .JSON PARA CARREGAR O LIVE SET!', 'ok', 0);
        }
      });
      window.addEventListener('dragover', (e) => {
        if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }
      });
      window.addEventListener('dragleave', () => {
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) {
          if (projectIoHeader) projectIoHeader.classList.remove('is-dragover');
          this.showLiveIoFeedback(
            'AUTO-SAVE NO NAVEGADOR ATIVO • ARRASTE UM .JSON P/ IMPORTAR',
            'neutral',
            0
          );
        }
      });
      window.addEventListener('drop', (e) => {
        if (!e.dataTransfer || !e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
        e.preventDefault();
        dragDepth = 0;
        if (projectIoHeader) projectIoHeader.classList.remove('is-dragover');
        const file = e.dataTransfer.files[0];
        this.audio.unlockOnGesture();
        this.importLiveSetFile(file);
        this.syncAudioButtonState();
      });

      window.addEventListener('hashchange', () => {
        const hash = window.location.hash || '';
        if (hash.startsWith('#set=')) {
          const token = hash.slice(5).trim();
          if (token) {
            try {
              const decoded = this.decodeCompactLiveSetToken(token);
              this.applyLiveSetPayload(decoded, { persistLocal: true, syncUI: true });
              this.showLiveIoFeedback('🔗 LIVE SET CARREGADO PELO LINK!', 'ok', 3500);
            } catch (_) {
              this.showLiveIoFeedback('⚠ LINK DE LIVE SET INVÁLIDO', 'warn', 3500);
            }
          }
        }
      });

      // Abas dinâmicas de Synth (4 a 10 synths) renderizadas por renderSynthTabsBar()

      const btnSynthEnable = document.getElementById('btn-synth-enable');
      btnSynthEnable.addEventListener('click', () => {
        this.toggleSynthPower(this.activeSynthIdx);
      });

      const btnSynthClear = document.getElementById('btn-synth-clear');
      btnSynthClear.addEventListener('click', () => {
        const syn = this.getActiveSynth();
        syn.rhythmPattern.fill(0);
        syn.stepNotes.fill(null);
        if (this.isEditingLive()) {
          this.targets = this.targets.filter((t) => t.synthIdx !== this.activeSynthIdx);
        } else if (this.queuedSceneIdx === this.editingSceneIdx) {
          this.queuedNextTargets = null;
        }
        this.syncActiveSynthUI();
        this.audio.playUiClick(false);
      });

      btnSynthClear.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const sc = this.getEditScene();
        sc.synths.forEach((syn) => {
          syn.rhythmPattern.fill(0);
          syn.stepNotes.fill(null);
        });
        if (this.isEditingLive()) {
          this.targets = [];
        } else if (this.queuedSceneIdx === this.editingSceneIdx) {
          this.queuedNextTargets = null;
        }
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
        if (this.isEditingLive()) {
          this.targets = this.targets.filter(
            (t) => !(t.synthIdx === this.activeSynthIdx && t.rhythmStep !== null)
          );
          this.populateRhythmStepsForSynth(this.activeSynthIdx);
        } else if (this.queuedSceneIdx === this.editingSceneIdx) {
          this.queuedNextTargets = null;
        }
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
      selectRhythm.innerHTML = '';
      const rhythmGroups = new Map();
      Object.entries(RHYTHM_PRESETS).forEach(([key, def]) => {
        const gLabel = def.group || 'Padrões';
        if (!rhythmGroups.has(gLabel)) {
          rhythmGroups.set(gLabel, []);
        }
        rhythmGroups.get(gLabel).push([key, def]);
      });
      rhythmGroups.forEach((entries, gLabel) => {
        const optGrp = document.createElement('optgroup');
        optGrp.label = gLabel;
        entries.forEach(([key, def]) => {
          const opt = document.createElement('option');
          opt.value = key;
          opt.textContent = def.name;
          optGrp.appendChild(opt);
        });
        selectRhythm.appendChild(optGrp);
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

      // Seletor de Tipo de Filtro (Low-Pass vs High-Pass) por Synth
      document.querySelectorAll('.synth-filter-type-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const syn = this.getActiveSynth();
          const nextType = btn.dataset.filterType === 'highpass' ? 'highpass' : 'lowpass';
          if (syn.filterType === nextType) return;
          syn.filterType = nextType;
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
      });

      // Seletor de Oitava Relativa (-2, -1, 0, +1, +2) por Synth
      document.querySelectorAll('.synth-oct-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const syn = this.getActiveSynth();
          const nextOct = Math.max(
            -2,
            Math.min(2, parseInt(btn.dataset.octShift, 10) || 0)
          );
          if (syn.octaveShift === nextOct) return;
          syn.octaveShift = nextOct;
          this.audio.init();
          this.syncActiveSynthUI();

          const baseNote =
            this.scaleNotes.length > 0
              ? this.scaleNotes[0]
              : { freq: 130.81, midi: 48, degreeIdx: 0 };
          const chord = this.buildDiatonicChord(baseNote);
          this.audio.playNoteBloom(
            baseNote.freq,
            this.synthBrushType >= 2,
            chord,
            syn
          );
          this.syncAudioButtonState();
        });
      });

      inputEcho.addEventListener('input', (e) => {
        const syn = this.getActiveSynth();
        syn.echoSend = parseFloat(e.target.value);
        valEcho.textContent = `${Math.round((syn.echoSend / 0.85) * 100)}%`;
      });

      // Sub-abas internas do Synth (Efeitos | Envelope | LFO)
      document.querySelectorAll('.synth-subtab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tab = btn.dataset.synthSubtab;
          const nextTab =
            tab === 'envelope' ? 'envelope' : tab === 'lfo' ? 'lfo' : 'effects';
          if (nextTab === this.activeSynthSubTab) return;
          this.activeSynthSubTab = nextTab;
          this.syncActiveSynthUI();
          this.audio.playUiClick(true);
        });
      });

      const bindEnvSlider = (inputId, valId, propName, unit) => {
        const inp = document.getElementById(inputId);
        const badge = document.getElementById(valId);
        if (!inp) return;
        inp.addEventListener('input', (e) => {
          const syn = this.getActiveSynth();
          const v = parseFloat(e.target.value);
          syn[propName] = v;
          if (badge) {
            badge.textContent =
              unit === '%' ? `${Math.round(v * 100)}%` : `${Math.round(v * 1000)} ms`;
          }
        });
      };
      bindEnvSlider('input-env-attack', 'val-env-attack', 'envAttack', 'ms');
      bindEnvSlider('input-env-decay', 'val-env-decay', 'envDecay', 'ms');
      bindEnvSlider('input-env-sustain', 'val-env-sustain', 'envSustain', '%');
      bindEnvSlider('input-env-release', 'val-env-release', 'envRelease', 'ms');
      bindEnvSlider('input-env-gate', 'val-env-gate', 'envGate', 'ms');

      // Controles do LFO (Onda, Frequência, Translação/Fase, Intensidade e Matriz de Destinos)
      document.querySelectorAll('.lfo-wave-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const syn = this.getActiveSynth();
          syn.lfoWave = btn.dataset.lfoWave || 'sine';
          this.audio.syncSynthLfo(this.activeSynthIdx, syn);
          this.syncActiveSynthUI();
          this.audio.playUiClick(true);
        });
      });

      const inLfoRate = document.getElementById('input-lfo-rate');
      const valLfoRate = document.getElementById('val-lfo-rate');
      if (inLfoRate) {
        inLfoRate.addEventListener('input', (e) => {
          const syn = this.getActiveSynth();
          syn.lfoRate = parseFloat(e.target.value);
          if (valLfoRate) valLfoRate.textContent = `${syn.lfoRate.toFixed(1)} Hz`;
          this.audio.syncSynthLfo(this.activeSynthIdx, syn);
        });
      }

      const inLfoPhase = document.getElementById('input-lfo-phase');
      const valLfoPhase = document.getElementById('val-lfo-phase');
      if (inLfoPhase) {
        inLfoPhase.addEventListener('input', (e) => {
          const syn = this.getActiveSynth();
          syn.lfoPhase = parseInt(e.target.value, 10) || 0;
          if (valLfoPhase) valLfoPhase.textContent = `${syn.lfoPhase}°`;
          this.audio.syncSynthLfo(this.activeSynthIdx, syn);
        });
      }

      const inLfoDepth = document.getElementById('input-lfo-depth');
      const valLfoDepth = document.getElementById('val-lfo-depth');
      if (inLfoDepth) {
        inLfoDepth.addEventListener('input', (e) => {
          const syn = this.getActiveSynth();
          syn.lfoDepth = (parseFloat(e.target.value) || 0) / 100;
          if (valLfoDepth) valLfoDepth.textContent = `${Math.round(syn.lfoDepth * 100)}%`;
          this.audio.syncSynthLfo(this.activeSynthIdx, syn);
        });
      }

      document.querySelectorAll('.lfo-target-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const syn = this.getActiveSynth();
          const tgt = btn.dataset.lfoTarget;
          if (!syn.lfoTargets) {
            syn.lfoTargets = { filter: true, volume: false, pitch: false, echo: false };
          }
          syn.lfoTargets[tgt] = !syn.lfoTargets[tgt];
          this.audio.syncSynthLfo(this.activeSynthIdx, syn);
          this.syncActiveSynthUI();
          this.audio.playUiClick(syn.lfoTargets[tgt]);
        });
      });

      document.querySelectorAll('.mode-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          const editSc = this.getEditScene();
          const syn = this.getActiveSynth();
          const newMode = tab.dataset.mode;
          if (newMode === syn.spawnMode) return;
          syn.spawnMode = newMode;
          this.seedSynthInitialState(this.activeSynthIdx);
          this.syncActiveSynthUI();
          if (this.activeSynthIdx === 0 && editSc.drumStyle === 'follow') {
            this.applyDrumPreset('follow', true);
          }
          this.audio.playUiClick(true);
        });
      });

      selectRhythm.addEventListener('change', (e) => {
        const editSc = this.getEditScene();
        const syn = this.getActiveSynth();
        const key = e.target.value;
        const preset = RHYTHM_PRESETS[key];
        if (!preset) return;
        syn.rhythmPresetKey = key;
        const oneTurn = adaptPatternToLength(preset.pattern, syn.baseSteps);
        syn.rhythmPattern = resizeArrayByLoopLength(oneTurn, syn.rhythmSteps, 0);
        syn.stepNotes = this._resolvePresetStepNotes(
          preset,
          syn.baseSteps,
          syn.rhythmSteps
        );

        if (this.isEditingLive()) {
          this.targets = this.targets.filter(
            (t) => !(t.synthIdx === this.activeSynthIdx && t.rhythmStep !== null)
          );
          this.populateRhythmStepsForSynth(this.activeSynthIdx);
        } else if (this.queuedSceneIdx === this.editingSceneIdx) {
          this.queuedNextTargets = null;
        }
        this.syncActiveSynthUI();

        if (this.activeSynthIdx === 0 && editSc.drumStyle === 'follow') {
          this.applyDrumPreset('follow', true);
        }
        this.audio.playUiClick(true);
      });

      selectMotion.addEventListener('change', (e) => {
        const syn = this.getActiveSynth();
        syn.melodyMotion = e.target.value;
        syn.arpCursor = 0;
        syn.arpDirection = 1;
        if (syn.spawnMode !== 'random' && syn.enabled) {
          if (this.isEditingLive()) {
            this.targets = this.targets.filter(
              (t) =>
                !(
                  t.synthIdx === this.activeSynthIdx &&
                  t.rhythmStep !== null &&
                  syn.stepNotes[t.rhythmStep] === null
                )
            );
            this.populateRhythmStepsForSynth(this.activeSynthIdx);
          } else if (this.queuedSceneIdx === this.editingSceneIdx) {
            this.queuedNextTargets = null;
          }
        }
        this.audio.playUiClick(true);
      });

      // Média de notas sorteadas por volta no Synth (convertida internamente p/ manter compatibilidade .json)
      const rateSlider = document.getElementById('input-rate-rad');
      const rateNumber = document.getElementById('input-rate-number');

      const syncSynthNotesPerTurn = (val) => {
        const parsed = parseFloat(val);
        if (Number.isNaN(parsed) || parsed <= 0) return;
        const clampedNotes = Math.min(36, Math.max(0.5, parsed));
        const syn = this.getActiveSynth();
        syn.meanRadiansPerTarget = Math.min(12.56, Math.max(0.08, TWO_PI / clampedNotes));
        rateSlider.value = String(Math.min(24, clampedNotes));
        rateNumber.value = clampedNotes.toFixed(1).replace(/\.0$/, '');
        document.querySelectorAll('.preset-btn').forEach((btn) => {
          const pNotes = parseFloat(btn.dataset.notesPerTurn);
          btn.classList.toggle('active', Math.abs(pNotes - clampedNotes) < 0.35);
        });
      };

      rateSlider.addEventListener('input', (e) => syncSynthNotesPerTurn(e.target.value));
      rateNumber.addEventListener('change', (e) => syncSynthNotesPerTurn(e.target.value));

      document.querySelectorAll('.preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playUiClick(true);
          syncSynthNotesPerTurn(btn.dataset.notesPerTurn);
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

      document.querySelectorAll('.drum-piece-vol-slider').forEach((slider) => {
        slider.addEventListener('input', (e) => {
          const samp = slider.dataset.pieceVol;
          const sc = this.getEditScene();
          if (!sc.drumPieceVolumes) {
            sc.drumPieceVolumes = this._makeDefaultDrumPieceVolumes();
          }
          const v = Math.max(0, Math.min(1.4, parseFloat(e.target.value) || 0));
          sc.drumPieceVolumes[samp] = v;
          const badge = document.getElementById(`val-drum-piece-${samp}`);
          if (badge) {
            badge.textContent = `${Math.round(v * 100)}%`;
          }
          if (!this.isEditingLive() && this.queuedSceneIdx === this.editingSceneIdx) {
            this.queuedNextDrumStepScheduled = -1;
          }
          this.syncDrumSampleButtonsUI();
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
        const sc = this.getEditScene();
        sc.drumTracks[this.selectedDrumSample].fill(0);
        sc.drumStyle = 'custom';
        if (!this.isEditingLive() && this.queuedSceneIdx === this.editingSceneIdx) {
          this.queuedNextDrumStepScheduled = -1;
        }
        this.syncDrumSequencerUI();
        this.audio.playUiClick(false);
      });

      btnDrumClearTrack.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const sc = this.getEditScene();
        DRUM_SAMPLES.forEach((samp) => sc.drumTracks[samp].fill(0));
        sc.drumStyle = 'custom';
        if (!this.isEditingLive() && this.queuedSceneIdx === this.editingSceneIdx) {
          this.queuedNextDrumStepScheduled = -1;
        }
        this.syncDrumSequencerUI();
        this.audio.playUiClick(false);
      });

      btnDrumToggle.addEventListener('click', () => {
        const sc = this.getEditScene();
        sc.drumEnabled = !sc.drumEnabled;
        if (this.isEditingLive()) {
          this.audio.drumEnabled = sc.drumEnabled;
        }
        this.audio.init();
        btnDrumToggle.textContent = sc.drumEnabled ? 'ON' : 'OFF';
        btnDrumToggle.classList.toggle('is-on', sc.drumEnabled);
        if (sc.drumEnabled) {
          this._fireDrum('kick', 0.9, false, null, sc);
        }
        this.syncAudioButtonState();
      });

      selectDrumKit.addEventListener('change', (e) => {
        const sc = this.getEditScene();
        sc.drumKit = e.target.value;
        if (this.isEditingLive()) {
          this.audio.drumKit = sc.drumKit;
        }
        this.audio.init();
        this.audio._ensureDrumKitBaked(sc.drumKit);
        this._fireDrum('kick', 0.9, false, null, sc);
        setTimeout(() => this._fireDrum('clap', 0.8, false, null, sc), 110);
        setTimeout(() => this._fireDrum('oh', 0.8, false, null, sc), 220);
        this.syncAudioButtonState();
      });

      selectDrumStyle.addEventListener('change', (e) => {
        this.applyDrumPreset(e.target.value, true);
        this.audio.playUiClick(true);
      });

      inputDrumVol.addEventListener('input', (e) => {
        const sc = this.getEditScene();
        const v = parseFloat(e.target.value);
        sc.drumVolume = v;
        if (this.isEditingLive()) {
          this.audio.setDrumVolume(v);
        }
        valDrumVol.textContent = `${Math.round(v * 100)}%`;
      });

      // Sistema Global (Slider de BPM + Campo Numérico de BPM sincronizados de 15 a 240 BPM)
      const speedSlider = document.getElementById('input-speed');
      const bpmNumberInput = document.getElementById('input-bpm-number');
      if (speedSlider) {
        speedSlider.value = String(this.config.sweepSpeedRadPerSec);
      }

      speedSlider.addEventListener('input', (e) => {
        this.config.sweepSpeedRadPerSec = parseFloat(e.target.value);
        this._reanchorAudioClock();
        this.syncSpeedLabel({ skipSlider: true });
        this.scheduleAutosave();
      });

      if (bpmNumberInput) {
        const applyTypedBpm = (rawStr, finalizeClamp) => {
          const parsed = parseFloat(String(rawStr).replace(',', '.'));
          if (Number.isNaN(parsed)) {
            if (finalizeClamp) {
              this.syncSpeedLabel();
            }
            return;
          }
          if (!finalizeClamp && (parsed < 15 || parsed > 240)) {
            // Enquanto digita (ex: digitando "1" para formar "128"), aguarda completar antes de limitar
            return;
          }
          const clampedBpm = Math.max(15, Math.min(240, Math.round(parsed)));
          this.config.sweepSpeedRadPerSec = (clampedBpm / 240) * TWO_PI;
          this._reanchorAudioClock();
          this.syncSpeedLabel({ skipNumberInput: !finalizeClamp });
          this.scheduleAutosave();
        };

        bpmNumberInput.addEventListener('input', (e) => {
          applyTypedBpm(e.target.value, false);
        });
        bpmNumberInput.addEventListener('change', (e) => {
          applyTypedBpm(e.target.value, true);
        });
        bpmNumberInput.addEventListener('blur', (e) => {
          applyTypedBpm(e.target.value, true);
        });
        bpmNumberInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            applyTypedBpm(e.target.value, true);
            bpmNumberInput.blur();
          }
        });
      }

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
        this._reanchorAudioClock();
        if (this.config.paused) {
          this.audio.cancelPendingLookahead();
          // Desmarca agendamento dos alvos que ainda não foram cruzados p/ tocarem normalmente ao retomar!
          for (let i = 0; i < this.targets.length; i++) {
            this.targets[i].audioScheduled = false;
          }
          if (this.queuedNextTargets) {
            for (let i = 0; i < this.queuedNextTargets.length; i++) {
              this.queuedNextTargets[i].audioScheduled = false;
            }
          }
          this.lastScheduledDrumGlobalStep = this.lastDrumGlobalStep;
          this.queuedNextDrumStepScheduled = -1;
        }
        this.audio.playUiClick(!this.config.paused);
        this.syncPauseButtonUI();
      });

      const btnRestart = document.getElementById('btn-restart');
      btnRestart.addEventListener('click', () => {
        this.restartAllCompassos();
        this.audio.playUiClick(true);
      });

      const btnUndo = document.getElementById('btn-undo');
      if (btnUndo) {
        btnUndo.addEventListener('click', () => {
          this.undoLastAction();
        });
      }

      window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
          const activeTag = document.activeElement ? document.activeElement.tagName : '';
          if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
          e.preventDefault();
          this.undoLastAction();
        }
      });

      const btnClear = document.getElementById('btn-clear');
      btnClear.addEventListener('click', () => {
        if (!this._confirmClearArmed) {
          this._confirmClearArmed = true;
          btnClear.classList.add('is-confirming');
          btnClear.textContent = '⚠ LIMPAR?';
          this.showLiveIoFeedback(
            `⚠ TOQUE NOVAMENTE EM "⚠ LIMPAR?" PARA LIMPAR O PRESET #${this.editingSceneIdx + 1}`,
            'warn',
            3600
          );
          this.audio.playUiClick(false);
          this._confirmClearTimer = setTimeout(() => {
            this._disarmClearConfirm();
          }, 3600);
          return;
        }

        this._disarmClearConfirm();
        this.audio.cancelPendingLookahead();
        this.audio.playUiClick(false);
        const editSc = this.getEditScene();
        editSc.synths.forEach((syn) => {
          if (syn.spawnMode !== 'random') {
            syn.rhythmPattern.fill(0);
            syn.stepNotes.fill(null);
          }
        });
        DRUM_SAMPLES.forEach((samp) => editSc.drumTracks[samp].fill(0));
        editSc.drumStyle = 'custom';

        if (this.isEditingLive()) {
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
          this.jarCandies.forEach((c) => {
            if (c.state === 'living') {
              c.state = 'fading';
              c.fadeAge = 0;
            }
          });
          this.soilWorms.forEach((w) => {
            if (w.state === 'living') {
              w.state = 'fading';
              w.fadeAge = 0;
            }
          });
        } else if (this.queuedSceneIdx === this.editingSceneIdx) {
          this.queuedNextTargets = null;
          this.queuedNextDrumStepScheduled = -1;
        }
        this.syncActiveSynthUI();
        this.syncDrumSequencerUI();
        this.scheduleAutosave();
        this.showLiveIoFeedback(`PRESET #${this.editingSceneIdx + 1} ZERADO!`, 'ok', 2500);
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
      this.syncScenePadsUI();
      this.syncActiveSynthUI();
      this.syncDrumSequencerUI();
      this.syncSpeedLabel();
      this.syncThemeUI();
      this.updateScaleSummaryUI();
      this.syncAudioButtonState();
      this.syncUndoButtonUI();

      if (this._initialBootSource === 'url') {
        this.showLiveIoFeedback('🔗 LIVE SET DO LINK CARREGADO!', 'ok', 3800);
      } else if (this._initialBootSource === 'autosave') {
        this.showLiveIoFeedback('✓ ÚLTIMA SESSÃO RESTAURADA AUTOMATICAMENTE', 'ok', 2800);
      }

      // Auto-save unificado p/ qualquer alteração de controles (sliders, selects, botões de ritmo/loop/tema)
      const consoleBody = document.querySelector('.console-body');
      if (consoleBody) {
        const triggerSaveIfEdit = (e) => {
          const t = e.target;
          if (!t || !t.closest) return;
          if (
            t.closest('#btn-audio') ||
            t.closest('#btn-pause') ||
            t.closest('#btn-restart') ||
            t.closest('#btn-clear') ||
            t.closest('#btn-rec-set') ||
            t.closest('#btn-save-set') ||
            t.closest('#btn-load-set') ||
            t.closest('#btn-share-set') ||
            t.closest('#btn-factory-set') ||
            t.closest('#btn-copy-from') ||
            t.closest('#btn-copy-to') ||
            t.closest('#btn-remove-scene') ||
            t.closest('#btn-rename-scene') ||
            t.closest('#btn-color-scene') ||
            t.closest('#btn-add-scene') ||
            t.closest('#btn-copy-synth-from') ||
            t.closest('#btn-copy-synth-to') ||
            t.closest('#btn-remove-synth') ||
            t.closest('#btn-rename-synth') ||
            t.closest('#btn-color-synth') ||
            t.closest('#btn-add-synth') ||
            t.closest('.synth-tab-select') ||
            t.closest('.drum-sample-btn')
          ) {
            return;
          }
          this.scheduleAutosave();
        };
        consoleBody.addEventListener('change', triggerSaveIfEdit);
        consoleBody.addEventListener('input', triggerSaveIfEdit);
        consoleBody.addEventListener('click', triggerSaveIfEdit);
        consoleBody.addEventListener('contextmenu', triggerSaveIfEdit);
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          // Mantém o sequenciador e o Lookahead Audio Scheduler vivos quando a aba vai p/ segundo plano
          if (!this._bgAudioTimer) {
            this._bgLastPerfMs = performance.now();
            this._bgAudioTimer = setInterval(() => {
              if (!document.hidden) return;
              const nowMs = performance.now();
              const rawDt = (nowMs - (this._bgLastPerfMs || nowMs)) / 1000;
              this._bgLastPerfMs = nowMs;
              const dt = Math.min(0.25, Math.max(0, rawDt));
              if (this.audio && this.audio.ctx && this.audio.ctx.state === 'suspended' && !this.config.paused) {
                this.audio.ctx.resume().catch(() => {});
              }
              this.update(dt);
              this.scheduleUpcomingAudio(nowMs * 0.001);
            }, 75);
          }
        } else {
          if (this._bgAudioTimer) {
            clearInterval(this._bgAudioTimer);
            this._bgAudioTimer = null;
          }
          this._reanchorAudioClock(performance.now() * 0.001);
          if (this.recState === 'recording') {
            this._acquireWakeLock();
          }
        }
      });

      window.addEventListener('pagehide', () => {
        if (this._autosaveTimer) {
          this.saveToLocalStorageNow();
        }
        this._releaseWakeLock();
      });
    }

    loop(timestamp) {
      const frameTimeSec = timestamp * 0.001;
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      if (rawDt > 0.1) {
        this._reanchorAudioClock(frameTimeSec);
      }
      const dt = Math.min(0.1, Math.max(0, rawDt));

      this.update(dt);
      this.scheduleUpcomingAudio(frameTimeSec);

      const shouldRender =
        !document.hidden &&
        this.isViewportVisible &&
        timestamp - this.lastRenderTimestamp >= MIN_RENDER_INTERVAL_MS;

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

      if (!document.hidden) {
        this.updateHUD(dt);
      }

      requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new RadarEngine();
  });
})();
