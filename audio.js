// ============================================================================
// Motor de Áudio Multitimbral (Nota Única & Acordes na Escala + Drum Machine)
// ============================================================================
(function () {
  const NS = (window.PinkRadar = window.PinkRadar || {});

  NS.NOTE_NAMES_PT = [
    { key: 'C', label: 'C (Dó)', short: 'Dó' },
    { key: 'C#', label: 'C# (Dó#)', short: 'Dó#' },
    { key: 'D', label: 'D (Ré)', short: 'Ré' },
    { key: 'D#', label: 'D# (Ré#)', short: 'Ré#' },
    { key: 'E', label: 'E (Mi)', short: 'Mi' },
    { key: 'F', label: 'F (Fá)', short: 'Fá' },
    { key: 'F#', label: 'F# (Fá#)', short: 'Fá#' },
    { key: 'G', label: 'G (Sol)', short: 'Sol' },
    { key: 'G#', label: 'G# (Sol#)', short: 'Sol#' },
    { key: 'A', label: 'A (Lá)', short: 'Lá' },
    { key: 'A#', label: 'A# (Lá#)', short: 'Lá#' },
    { key: 'B', label: 'B (Si)', short: 'Si' },
  ];

  NS.MUSICAL_SCALES = {
    minor_pentatonic: {
      name: 'Pentatônica Menor (House/Club)',
      intervals: [0, 3, 5, 7, 10],
    },
    major_pentatonic: {
      name: 'Pentatônica Maior',
      intervals: [0, 2, 4, 7, 9],
    },
    dorian: {
      name: 'Dórico (Deep House / Jazz)',
      intervals: [0, 2, 3, 5, 7, 9, 10],
    },
    natural_minor: {
      name: 'Menor Natural (Dub / Rave)',
      intervals: [0, 2, 3, 5, 7, 8, 10],
    },
    phrygian: {
      name: 'Frígio (Acid Hipnótico)',
      intervals: [0, 1, 3, 5, 7, 8, 10],
    },
    major: {
      name: 'Maior (Piano Anthems)',
      intervals: [0, 2, 4, 5, 7, 9, 11],
    },
    lydian: {
      name: 'Lídio (Sonhador)',
      intervals: [0, 2, 4, 6, 7, 9, 11],
    },
    hirajoshi: {
      name: 'Hirajoshi (16-Bit JP)',
      intervals: [0, 2, 3, 7, 8],
    },
    insen: {
      name: 'Sakura / In Sen',
      intervals: [0, 1, 5, 7, 10],
    },
    whole_tone: {
      name: 'Tons Inteiros (Espacial)',
      intervals: [0, 2, 4, 6, 8, 10],
    },
    maj7_arp: {
      name: 'Acorde Sétima Maior (Maj7)',
      intervals: [0, 4, 7, 11],
    },
    chromatic: {
      name: 'Cromática (12 Notas)',
      intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    },
    continuous: {
      name: 'Livre / Contínua (Qualquer Hz)',
      intervals: null,
    },
  };

  NS.TIMBRE_GROUPS = [
    {
      group: 'House, Club & Rave (90s)',
      items: [
        { id: 'house_piano_chord', name: 'Piano House M1 (90s)', defaultEcho: 0.30 },
        { id: 'house_piano_riff', name: 'Piano Italo Brilhante', defaultEcho: 0.26 },
        { id: 'house_organ', name: 'Órgão M1 / UK Garage', defaultEcho: 0.18 },
        { id: 'rhodes_ep', name: 'Rhodes Deep House (E.Piano)', defaultEcho: 0.38 },
        { id: 'clavinet_funk', name: 'Clavinet Funky (Disco 70s)', defaultEcho: 0.18 },
        { id: 'club_pizz', name: 'Pizzicato Club 90s (Insomnia)', defaultEcho: 0.54 },
        { id: 'rave_supersaw', name: 'SuperSaw Anthem (Rave/Trance)', defaultEcho: 0.44 },
        { id: 'hoover_rave', name: 'Hoover Rave (Alpha Juno)', defaultEcho: 0.32 },
        { id: 'sync_lead', name: 'Sync Lead (Electro / Daft)', defaultEcho: 0.28 },
        { id: 'analog_brass', name: 'Brass French House (Prophet)', defaultEcho: 0.28 },
        { id: 'balearic_mallet', name: 'Marimba / Steel Drum (Ibiza)', defaultEcho: 0.34 },
      ],
    },
    {
      group: 'Acid & Baixos Pesados',
      items: [
        { id: 'acid_303', name: 'Acid TB-303 (Saw Squelch)', defaultEcho: 0.28 },
        { id: 'acid_square', name: 'Acid 303 Hollow (Square)', defaultEcho: 0.32 },
        { id: 'donk_bass', name: 'Donk Bass (UK Bassline FM)', defaultEcho: 0.12 },
        { id: 'moog_funk', name: 'Moog Funk Bass (Synth-Pop)', defaultEcho: 0.14 },
        { id: 'sub_pluck', name: 'Sub Pluck (Deep / Afro House)', defaultEcho: 0.16 },
        { id: 'sub_808', name: 'Sub Bass 808 Naval', defaultEcho: 0.05 },
        { id: 'reese_bass', name: 'Reese Bass (Analógico)', defaultEcho: 0.12 },
        { id: 'wobble_bass', name: 'Wobble Bass (UKG / LFO)', defaultEcho: 0.10 },
        { id: 'fm_slap_bass', name: 'Baixo FM Slap (DX7 / Sega)', defaultEcho: 0.15 },
      ],
    },
    {
      group: 'Dub, Cordas & Pads Espaciais',
      items: [
        { id: 'dub_chord', name: 'Dub Techno Stab (Tape Echo)', defaultEcho: 0.62 },
        { id: 'dub_pad', name: 'Pad de Dub Profundo', defaultEcho: 0.58 },
        { id: 'solina_strings', name: 'Strings 90s (Solina / Detroit)', defaultEcho: 0.46 },
        { id: 'choir_pad', name: 'Choir / Vox Pad (32-Bit Ahh)', defaultEcho: 0.52 },
        { id: 'rose_pad', name: 'Pad Sideral 32-Bit', defaultEcho: 0.42 },
      ],
    },
    {
      group: 'Kawaii, Consoles 16-Bit & Cristais',
      items: [
        { id: 'kawaii_whistle', name: 'Whistle Kawaii (Doce / Glide)', defaultEcho: 0.34 },
        { id: 'music_box', name: 'Caixinha de Música / Celesta', defaultEcho: 0.38 },
        { id: 'fm_bell', name: 'Sino FM 16-Bit', defaultEcho: 0.22 },
        { id: 'chip_pulse', name: 'Chiptune Pulse (NES/GB)', defaultEcho: 0.18 },
        { id: 'super_pluck', name: 'Pluck Koto / SNES', defaultEcho: 0.30 },
        { id: 'crystal_harp', name: 'Harpa Cristal', defaultEcho: 0.28 },
        { id: 'gameboy_arp', name: 'Arpejo Game Boy (8-Bit)', defaultEcho: 0.24 },
        { id: 'nes_triangle', name: 'Flauta / Baixo NES (Tri)', defaultEcho: 0.22 },
        { id: 'coin_blip', name: 'Moeda / Power-Up (Arcade)', defaultEcho: 0.28 },
        { id: 'snes_ocarina', name: 'Ocarina RPG (SNES)', defaultEcho: 0.42 },
        { id: 'kawaii_meow', name: 'Toy Synth Kawaii (Miau)', defaultEcho: 0.32 },
        { id: 'kalimba_toy', name: 'Kalimba / Toy Piano Doce', defaultEcho: 0.36 },
        { id: 'gba_chiptune', name: 'Lead GBA / Mega Drive FM', defaultEcho: 0.26 },
      ],
    },
  ];

  NS.getTimbreMeta = function (timbreId) {
    for (const g of NS.TIMBRE_GROUPS) {
      for (const item of g.items) {
        if (item.id === timbreId) return item;
      }
    }
    return NS.TIMBRE_GROUPS[0].items[0];
  };

  NS.midiToFreq = function (midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  };

  NS.formatMidiNote = function (midi) {
    const rounded = Math.round(midi);
    const noteObj = NS.NOTE_NAMES_PT[((rounded % 12) + 12) % 12];
    const octave = Math.floor(rounded / 12) - 1;
    return `${noteObj.key}${octave}`;
  };

  function makeDistortionCurve(amount = 3.2) {
    const n = 1024;
    const curve = new Float32Array(n);
    const norm = Math.tanh(amount);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(amount * x) / norm;
    }
    return curve;
  }

  const CYMBAL_RATIOS = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];

  class RetroAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.drumBusGain = null;
      this.compressor = null;
      this.delayInput = null;
      this.delayNode = null;
      this.delayFeedback = null;
      this.delayWet = null;
      this.noiseBuffer = null;

      this.acidDriveCurve = makeDistortionCurve(4.2);
      this.warmDriveCurve = makeDistortionCurve(2.0);

      this.enabled = true;
      this.currentBeatHz = 2.0;
      this.lastBassFreqBySynth = new Array(10).fill(110);

      this.drumEnabled = true;
      this.drumKit = '909';
      this.drumVolume = 0.85;
      this.lastOpenHatEnv = null;

      this.isMobile = Boolean(
        (window.matchMedia &&
          window.matchMedia('(max-width: 920px), (pointer: coarse)').matches) ||
          /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
      );
      this.maxVoices = this.isMobile ? 12 : 24;
      this.activeVoices = [];
      this.activeDrumSources = [];
      this.synthLfos = new Array(10).fill(null);
      this.bakedDrums = {};
      this.bakingKits = new Set();

      // Cache multi-sample (C2, C3, C4, C5) c/ fila sequencial leve (1 buffer por vez, sem pico de CPU!)
      this.bakedSynths = new Map();
      this.bakingSynths = new Set();
      this._bakingEchoOut = null;
      this._bakeQueue = [];
      this._isBakingJobRunning = false;
    }

    _enqueueBakeJob(jobFn) {
      this._bakeQueue.push(jobFn);
      this._runNextBakeJob();
    }

    _runNextBakeJob() {
      if (this._isBakingJobRunning || this._bakeQueue.length === 0) return;
      this._isBakingJobRunning = true;
      const job = this._bakeQueue.shift();
      Promise.resolve()
        .then(() => job())
        .catch(() => {})
        .finally(() => {
          setTimeout(() => {
            this._isBakingJobRunning = false;
            this._runNextBakeJob();
          }, this.isMobile ? 18 : 4);
        });
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        try {
          // No Android/mobile, 'balanced' evita buffer underruns (engasgos) em CPUs mais lentas!
          this.ctx = new AudioCtx({
            latencyHint: this.isMobile ? 'balanced' : 'interactive',
          });
        } catch (_) {
          this.ctx = new AudioCtx();
        }
        const now = this.ctx.currentTime;

        const bufLen = Math.floor(this.ctx.sampleRate * 0.5);
        this.noiseBuffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMobile ? 0.62 : 0.76, now);

        // No mobile, conecta masterGain direto na saída (zero custo de compressor/waveshaper contínuo!)
        if (this.isMobile) {
          this.finalMixNode = this.masterGain;
          this.masterGain.connect(this.ctx.destination);
        } else {
          this.compressor = this.ctx.createDynamicsCompressor();
          this.compressor.threshold.setValueAtTime(-13, now);
          this.compressor.knee.setValueAtTime(14, now);
          this.compressor.ratio.setValueAtTime(7.5, now);
          this.compressor.attack.setValueAtTime(0.002, now);
          this.compressor.release.setValueAtTime(0.16, now);
          this.masterGain.connect(this.compressor);
          this.compressor.connect(this.ctx.destination);
          this.finalMixNode = this.compressor;
        }
        this.recDest = null;

        this.drumBusGain = this.ctx.createGain();
        this.drumBusGain.gain.setValueAtTime(1.0, now);
        this.drumBusGain.connect(this.masterGain);

        this.delayInput = this.ctx.createGain();
        this.delayInput.gain.setValueAtTime(1.0, now);

        this.delayNode = this.ctx.createDelay(2.5);
        this.delayNode.delayTime.setValueAtTime(0.375, now);

        const delayLp = this.ctx.createBiquadFilter();
        delayLp.type = 'lowpass';
        delayLp.frequency.setValueAtTime(1650, now);
        delayLp.Q.setValueAtTime(0.9, now);

        const delayHp = this.ctx.createBiquadFilter();
        delayHp.type = 'highpass';
        delayHp.frequency.setValueAtTime(165, now);

        this.delayFeedback = this.ctx.createGain();
        this.delayFeedback.gain.setValueAtTime(0.56, now);

        this.delayWet = this.ctx.createGain();
        this.delayWet.gain.setValueAtTime(0.78, now);

        this.delayInput.connect(this.delayNode);
        this.delayNode.connect(delayLp);
        delayLp.connect(delayHp);
        delayHp.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delayNode);
        delayHp.connect(this.delayWet);
        this.delayWet.connect(this.masterGain);

        this._ensureDrumKitBaked(this.drumKit);
      }

      if (this.ctx && this.ctx.state !== 'running') {
        try {
          this.ctx.resume();
        } catch (_) {}
      }
      return this.isReady();
    }

    isReady() {
      return Boolean(this.ctx && this.ctx.state === 'running');
    }

    unlockOnGesture() {
      if (!this.enabled) return false;
      return this.init();
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.init();
        this.playUiClick(true);
      }
      return this.enabled;
    }

    /**
     * Cancela notas/batidas pré-agendadas no futuro próximo (usado ao clicar em Pausar / Reiniciar)
     */
    cancelPendingLookahead() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      while (this.activeVoices.length > 0) {
        const v = this.activeVoices.pop();
        if (v && !v.cleaned) {
          v.cleaned = true;
          try {
            v.vGain.gain.cancelScheduledValues(now);
            v.vGain.gain.setTargetAtTime(0.0001, now, 0.006);
            setTimeout(() => {
              try {
                v.vGain.disconnect();
                if (v.send) v.send.disconnect();
              } catch (_) {}
            }, 35);
          } catch (_) {}
        }
      }

      while (this.activeDrumSources.length > 0) {
        const d = this.activeDrumSources.pop();
        try {
          d.env.gain.cancelScheduledValues(now);
          d.env.gain.setTargetAtTime(0.0001, now, 0.005);
          d.src.stop(now + 0.02);
        } catch (_) {}
      }
    }

    /**
     * Limpa a cauda do Dub Echo antes da contagem regressiva de gravação
     */
    flushEchoTail() {
      if (!this.ctx || !this.delayFeedback || !this.delayWet) return;
      const now = this.ctx.currentTime;
      try {
        this.delayFeedback.gain.cancelScheduledValues(now);
        this.delayWet.gain.cancelScheduledValues(now);
        this.delayFeedback.gain.setValueAtTime(0, now);
        this.delayWet.gain.setValueAtTime(0, now);
        this.delayFeedback.gain.setValueAtTime(0.56, now + 0.25);
        this.delayWet.gain.setValueAtTime(0.78, now + 0.25);
      } catch (_) {}
    }

    /**
     * Retorna o MediaStream limpo da saída mestre p/ MediaRecorder (PC, Android e iOS)
     */
    getOrCreateRecordingStream() {
      if (!this.ctx) this.init();
      if (!this.ctx || typeof this.ctx.createMediaStreamDestination !== 'function') {
        return null;
      }
      if (!this.recDest && this.finalMixNode) {
        this.recDest = this.ctx.createMediaStreamDestination();
        this.finalMixNode.connect(this.recDest);
      }
      return this.recDest ? this.recDest.stream : null;
    }

    /**
     * Toca o bipe da contagem 3-2-1 direto nos alto-falantes (fora do barramento de gravação!)
     */
    playCountInBeep(countNum) {
      if (!this.ctx) this.init();
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const freq = countNum === 1 ? 880 : 659.25;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.14, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
      osc.connect(env);
      env.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.10);
    }

    setDrumVolume(val) {
      this.drumVolume = Math.max(0, Math.min(1.25, val));
    }

    syncDelayToSweep(sweepSpeedRadPerSec, beatsPerBar = 4) {
      const barSec = (Math.PI * 2) / Math.max(0.25, sweepSpeedRadPerSec);
      const beatSec = barSec / beatsPerBar;
      this.currentBeatHz = 1 / Math.max(0.15, beatSec);

      if (!this.delayNode || !this.ctx) return;
      const dottedEighth = Math.max(0.11, Math.min(0.95, beatSec * 0.75));
      this.delayNode.delayTime.setTargetAtTime(dottedEighth, this.ctx.currentTime, 0.06);
    }

    // ========================================================================
    // DRUM MACHINE: 8 KITS COMPLETOS COM PRÉ-RENDERIZAÇÃO OFFLINE ("BAKE")
    // Kits: '909' | '808' | '16bit' | 'linn80s' | 'jungle' | 'lofi' | 'baile' | 'kawaii'
    // ========================================================================
    _renderDrumPieceOnContext(
      targetCtx,
      noiseBuf,
      kit,
      piece,
      velocity = 1.0,
      startAt = 0,
      destNode = null
    ) {
      const now = startAt;
      const out = destNode || targetCtx.destination;

      const triggerClick = (centerFreq, q, peakGain, durSec = 0.025) => {
        if (!noiseBuf) return;
        const src = targetCtx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = targetCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(Math.min(8500, centerFreq), now);
        bp.Q.setValueAtTime(q, now);
        const g = targetCtx.createGain();
        g.gain.setValueAtTime(peakGain, now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + durSec);
        src.connect(bp);
        bp.connect(g);
        g.connect(out);
        src.start(now);
        src.stop(now + durSec + 0.01);
      };

      if (piece === 'kick') {
        if (kit === '909') {
          const osc = targetCtx.createOscillator();
          const shaper = targetCtx.createWaveShaper();
          const env = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(195, now);
          osc.frequency.exponentialRampToValueAtTime(68, now + 0.032);
          osc.frequency.exponentialRampToValueAtTime(49, now + 0.26);
          shaper.curve = this.warmDriveCurve;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.46 * velocity, now + 0.002);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
          osc.connect(shaper);
          shaper.connect(env);
          env.connect(out);
          triggerClick(2600, 1.5, 0.16 * velocity);
          osc.start(now);
          osc.stop(now + 0.32);
        } else if (kit === '808') {
          const osc = targetCtx.createOscillator();
          const env = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(145, now);
          osc.frequency.exponentialRampToValueAtTime(52, now + 0.045);
          osc.frequency.exponentialRampToValueAtTime(42, now + 0.48);
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.50 * velocity, now + 0.003);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.50);
          osc.connect(env);
          env.connect(out);
          osc.start(now);
          osc.stop(now + 0.52);
        } else if (kit === 'linn80s') {
          const osc = targetCtx.createOscillator();
          const shaper = targetCtx.createWaveShaper();
          const env = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(175, now);
          osc.frequency.exponentialRampToValueAtTime(58, now + 0.038);
          osc.frequency.exponentialRampToValueAtTime(47, now + 0.22);
          shaper.curve = this.warmDriveCurve;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.48 * velocity, now + 0.002);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.connect(shaper);
          shaper.connect(env);
          env.connect(out);
          triggerClick(2100, 1.8, 0.18 * velocity, 0.018);
          osc.start(now);
          osc.stop(now + 0.26);
        } else if (kit === 'jungle') {
          const osc = targetCtx.createOscillator();
          const shaper = targetCtx.createWaveShaper();
          const env = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(245, now);
          osc.frequency.exponentialRampToValueAtTime(66, now + 0.026);
          osc.frequency.exponentialRampToValueAtTime(52, now + 0.15);
          shaper.curve = this.warmDriveCurve;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.46 * velocity, now + 0.002);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
          osc.connect(shaper);
          shaper.connect(env);
          env.connect(out);
          triggerClick(3100, 1.4, 0.20 * velocity, 0.016);
          osc.start(now);
          osc.stop(now + 0.19);
        } else if (kit === 'lofi') {
          const osc = targetCtx.createOscillator();
          const lp = targetCtx.createBiquadFilter();
          const env = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(118, now);
          osc.frequency.exponentialRampToValueAtTime(46, now + 0.048);
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(340, now);
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.48 * velocity, now + 0.006);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
          osc.connect(lp);
          lp.connect(env);
          env.connect(out);
          triggerClick(520, 1.2, 0.11 * velocity, 0.028);
          osc.start(now);
          osc.stop(now + 0.29);
        } else if (kit === 'baile') {
          const osc = targetCtx.createOscillator();
          const throat = targetCtx.createOscillator();
          const shaper = targetCtx.createWaveShaper();
          const env = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(165, now);
          osc.frequency.exponentialRampToValueAtTime(48, now + 0.040);
          osc.frequency.exponentialRampToValueAtTime(41, now + 0.44);
          throat.type = 'triangle';
          throat.frequency.setValueAtTime(290, now);
          throat.frequency.exponentialRampToValueAtTime(92, now + 0.055);
          const thGain = targetCtx.createGain();
          thGain.gain.setValueAtTime(0.22 * velocity, now);
          thGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
          shaper.curve = this.warmDriveCurve;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.50 * velocity, now + 0.003);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
          osc.connect(shaper);
          shaper.connect(env);
          throat.connect(thGain);
          thGain.connect(out);
          env.connect(out);
          osc.start(now);
          throat.start(now);
          osc.stop(now + 0.48);
          throat.stop(now + 0.085);
        } else if (kit === 'kawaii') {
          const osc = targetCtx.createOscillator();
          const pop = targetCtx.createOscillator();
          const env = targetCtx.createGain();
          const popEnv = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(280, now);
          osc.frequency.exponentialRampToValueAtTime(64, now + 0.042);
          pop.type = 'triangle';
          pop.frequency.setValueAtTime(760, now);
          pop.frequency.exponentialRampToValueAtTime(240, now + 0.028);
          popEnv.gain.setValueAtTime(0.16 * velocity, now);
          popEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.45 * velocity, now + 0.003);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(env);
          env.connect(out);
          pop.connect(popEnv);
          popEnv.connect(out);
          osc.start(now);
          pop.start(now);
          osc.stop(now + 0.24);
          pop.stop(now + 0.04);
        } else {
          const osc = targetCtx.createOscillator();
          const env = targetCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
          env.gain.setValueAtTime(0.44 * velocity, now);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(env);
          env.connect(out);
          triggerClick(1800, 2.0, 0.14 * velocity);
          osc.start(now);
          osc.stop(now + 0.20);
        }
        return;
      }

      if (piece === 'snare') {
        if (kit === 'linn80s') {
          [190, 315].forEach((f, idx) => {
            const osc = targetCtx.createOscillator();
            const g = targetCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f * 1.4, now);
            osc.frequency.exponentialRampToValueAtTime(f, now + 0.03);
            g.gain.setValueAtTime((idx === 0 ? 0.24 : 0.14) * velocity, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.connect(g);
            g.connect(out);
            osc.start(now);
            osc.stop(now + 0.13);
          });
          if (noiseBuf) {
            const src = targetCtx.createBufferSource();
            src.buffer = noiseBuf;
            const bp = targetCtx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(2200, now);
            bp.Q.setValueAtTime(0.75, now);
            const nEnv = targetCtx.createGain();
            nEnv.gain.setValueAtTime(0.26 * velocity, now);
            nEnv.gain.setValueAtTime(0.19 * velocity, now + 0.14);
            nEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            src.connect(bp);
            bp.connect(nEnv);
            nEnv.connect(out);
            src.start(now);
            src.stop(now + 0.24);
          }
          return;
        }

        if (kit === 'jungle') {
          [245, 420].forEach((f, idx) => {
            const osc = targetCtx.createOscillator();
            const g = targetCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f * 1.45, now);
            osc.frequency.exponentialRampToValueAtTime(f, now + 0.024);
            g.gain.setValueAtTime((idx === 0 ? 0.22 : 0.16) * velocity, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
            osc.connect(g);
            g.connect(out);
            osc.start(now);
            osc.stop(now + 0.095);
          });
          if (noiseBuf) {
            const src = targetCtx.createBufferSource();
            src.buffer = noiseBuf;
            const hp = targetCtx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(1750, now);
            const nEnv = targetCtx.createGain();
            nEnv.gain.setValueAtTime(0.28 * velocity, now);
            nEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            src.connect(hp);
            hp.connect(nEnv);
            nEnv.connect(out);
            src.start(now);
            src.stop(now + 0.145);
          }
          return;
        }

        if (kit === 'lofi') {
          const osc = targetCtx.createOscillator();
          const g = targetCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(210, now);
          osc.frequency.exponentialRampToValueAtTime(155, now + 0.03);
          g.gain.setValueAtTime(0.22 * velocity, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
          osc.connect(g);
          g.connect(out);
          osc.start(now);
          osc.stop(now + 0.095);
          if (noiseBuf) {
            const src = targetCtx.createBufferSource();
            src.buffer = noiseBuf;
            const bp = targetCtx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(1650, now);
            bp.Q.setValueAtTime(1.1, now);
            const nEnv = targetCtx.createGain();
            nEnv.gain.setValueAtTime(0.22 * velocity, now);
            nEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
            src.connect(bp);
            bp.connect(nEnv);
            nEnv.connect(out);
            src.start(now);
            src.stop(now + 0.125);
          }
          return;
        }

        if (kit === 'baile') {
          [235, 395].forEach((f, idx) => {
            const osc = targetCtx.createOscillator();
            const g = targetCtx.createGain();
            osc.type = idx === 0 ? 'triangle' : 'square';
            osc.frequency.setValueAtTime(f * 1.3, now);
            osc.frequency.exponentialRampToValueAtTime(f, now + 0.025);
            g.gain.setValueAtTime((idx === 0 ? 0.22 : 0.10) * velocity, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            osc.connect(g);
            g.connect(out);
            osc.start(now);
            osc.stop(now + 0.10);
          });
          triggerClick(2450, 1.3, 0.28 * velocity, 0.095);
          return;
        }

        if (kit === 'kawaii') {
          const osc = targetCtx.createOscillator();
          const g = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(420, now);
          osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
          g.gain.setValueAtTime(0.20 * velocity, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
          osc.connect(g);
          g.connect(out);
          osc.start(now);
          osc.stop(now + 0.085);
          triggerClick(4800, 1.8, 0.22 * velocity, 0.08);
          return;
        }

        const is909 = kit === '909';
        const is16 = kit === '16bit';
        [is909 ? 185 : 175, is909 ? 330 : 295].forEach((f, idx) => {
          const osc = targetCtx.createOscillator();
          const g = targetCtx.createGain();
          osc.type = is16 ? 'square' : 'triangle';
          osc.frequency.setValueAtTime(f * 1.35, now);
          osc.frequency.exponentialRampToValueAtTime(f, now + 0.035);
          g.gain.setValueAtTime((idx === 0 ? 0.20 : 0.12) * velocity, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          osc.connect(g);
          g.connect(out);
          osc.start(now);
          osc.stop(now + 0.12);
        });
        if (noiseBuf) {
          const src = targetCtx.createBufferSource();
          src.buffer = noiseBuf;
          const hp = targetCtx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(is909 ? 1400 : 1900, now);
          const lp = targetCtx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(is16 ? 5500 : 8500, now);
          const nEnv = targetCtx.createGain();
          const snDur = is909 ? 0.20 : 0.15;
          nEnv.gain.setValueAtTime(0.24 * velocity, now);
          nEnv.gain.exponentialRampToValueAtTime(0.001, now + snDur);
          src.connect(hp);
          hp.connect(lp);
          lp.connect(nEnv);
          nEnv.connect(out);
          src.start(now);
          src.stop(now + snDur + 0.02);
        }
        return;
      }

      if (piece === 'clap') {
        if (kit === 'kawaii') {
          const osc = targetCtx.createOscillator();
          const env = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(460, now);
          osc.frequency.exponentialRampToValueAtTime(1480, now + 0.055);
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.26 * velocity, now + 0.008);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
          osc.connect(env);
          env.connect(out);
          osc.start(now);
          osc.stop(now + 0.085);
          return;
        }

        if (kit === 'lofi') {
          const osc = targetCtx.createOscillator();
          const oEnv = targetCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(2150, now);
          osc.frequency.exponentialRampToValueAtTime(1050, now + 0.022);
          oEnv.gain.setValueAtTime(0.22 * velocity, now);
          oEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
          osc.connect(oEnv);
          oEnv.connect(out);
          osc.start(now);
          osc.stop(now + 0.04);
          triggerClick(2300, 3.8, 0.20 * velocity, 0.045);
          return;
        }

        if (!noiseBuf) return;
        const src = targetCtx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = targetCtx.createBiquadFilter();
        bp.type = 'bandpass';
        const clapFreq =
          kit === '808'
            ? 1150
            : kit === 'linn80s'
            ? 1020
            : kit === 'jungle'
            ? 1850
            : kit === 'baile'
            ? 1520
            : 1350;
        bp.frequency.setValueAtTime(clapFreq, now);
        bp.Q.setValueAtTime(kit === '16bit' ? 2.8 : kit === 'jungle' ? 2.2 : 1.6, now);
        const env = targetCtx.createGain();
        const peak = 0.28 * velocity;
        const tailDur = kit === 'jungle' ? 0.11 : kit === 'baile' ? 0.14 : 0.21;
        env.gain.setValueAtTime(peak, now);
        env.gain.exponentialRampToValueAtTime(0.03, now + 0.010);
        env.gain.setValueAtTime(peak * 0.9, now + 0.011);
        env.gain.exponentialRampToValueAtTime(0.03, now + 0.021);
        env.gain.setValueAtTime(peak * 0.85, now + 0.022);
        env.gain.exponentialRampToValueAtTime(0.04, now + 0.033);
        env.gain.setValueAtTime(peak * 0.75, now + 0.034);
        env.gain.exponentialRampToValueAtTime(0.001, now + tailDur);
        src.connect(bp);
        bp.connect(env);
        env.connect(out);
        src.start(now);
        src.stop(now + tailDur + 0.02);
        return;
      }

      if (piece === 'rim') {
        if (kit === 'baile') {
          const osc = targetCtx.createOscillator();
          const env = targetCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(670, now);
          osc.frequency.exponentialRampToValueAtTime(565, now + 0.055);
          env.gain.setValueAtTime(0.28 * velocity, now);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.072);
          osc.connect(env);
          env.connect(out);
          triggerClick(2900, 2.5, 0.18 * velocity, 0.02);
          osc.start(now);
          osc.stop(now + 0.08);
          return;
        }

        if (kit === 'kawaii') {
          [1760, 3520].forEach((f, idx) => {
            const osc = targetCtx.createOscillator();
            const env = targetCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now);
            env.gain.setValueAtTime((idx === 0 ? 0.18 : 0.08) * velocity, now);
            env.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
            osc.connect(env);
            env.connect(out);
            osc.start(now);
            osc.stop(now + 0.082);
          });
          return;
        }

        const osc1 = targetCtx.createOscillator();
        const osc2 = targetCtx.createOscillator();
        const bp = targetCtx.createBiquadFilter();
        const env = targetCtx.createGain();
        osc1.type = 'triangle';
        osc2.type = kit === 'lofi' ? 'sine' : 'square';
        const f1 =
          kit === '808' ? 1750 : kit === 'jungle' ? 2250 : kit === 'lofi' ? 1180 : 1580;
        const f2 =
          kit === '808' ? 520 : kit === 'jungle' ? 1120 : kit === 'lofi' ? 680 : 480;
        osc1.frequency.setValueAtTime(f1, now);
        osc2.frequency.setValueAtTime(f2, now);
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(kit === 'lofi' ? 1050 : 1650, now);
        bp.Q.setValueAtTime(3.2, now);
        env.gain.setValueAtTime(0.24 * velocity, now);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc1.connect(bp);
        osc2.connect(bp);
        bp.connect(env);
        env.connect(out);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.055);
        osc2.stop(now + 0.055);
        return;
      }

      if (piece === 'ch' || piece === 'oh') {
        const isOpen = piece === 'oh';
        const dur = isOpen
          ? kit === 'lofi'
            ? 0.16
            : kit === 'kawaii'
            ? 0.18
            : kit === '909'
            ? 0.27
            : 0.23
          : kit === '16bit' || kit === 'kawaii'
          ? 0.036
          : 0.052;
        const filt = targetCtx.createBiquadFilter();
        const env = targetCtx.createGain();
        if (kit === 'lofi') {
          filt.type = 'bandpass';
          filt.frequency.setValueAtTime(4600, now);
          filt.Q.setValueAtTime(1.1, now);
        } else {
          filt.type = 'highpass';
          filt.frequency.setValueAtTime(
            kit === 'jungle'
              ? 5400
              : kit === 'linn80s'
              ? 6000
              : kit === '909'
              ? 6800
              : 7600,
            now
          );
        }
        const metalLevel =
          kit === 'lofi' ? 0.015 : kit === '16bit' || kit === 'kawaii' ? 0.028 : 0.048;
        const ratioMult =
          kit === 'kawaii' ? 1.35 : kit === 'jungle' ? 0.92 : kit === '909' ? 1.08 : 1.0;
        CYMBAL_RATIOS.forEach((f) => {
          const sq = targetCtx.createOscillator();
          const g = targetCtx.createGain();
          sq.type = kit === 'kawaii' ? 'triangle' : 'square';
          sq.frequency.setValueAtTime(Math.min(11500, f * ratioMult), now);
          g.gain.setValueAtTime(metalLevel, now);
          sq.connect(g);
          g.connect(filt);
          sq.start(now);
          sq.stop(now + dur + 0.015);
        });
        if (noiseBuf) {
          const nSrc = targetCtx.createBufferSource();
          nSrc.buffer = noiseBuf;
          const nGain = targetCtx.createGain();
          nGain.gain.setValueAtTime(isOpen ? 0.22 : 0.17, now);
          nSrc.connect(nGain);
          nGain.connect(filt);
          nSrc.start(now);
          nSrc.stop(now + dur + 0.015);
        }
        const peak = (isOpen ? 0.22 : 0.16) * velocity;
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(peak, now + 0.002);
        env.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        filt.connect(env);
        env.connect(out);
      }
    }

    _ensureDrumKitBaked(kit) {
      if (this.bakedDrums[kit] || this.bakingKits.has(kit) || !this.ctx) return;
      const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OfflineCtx) return;

      this.bakingKits.add(kit);
      const sr = this.isMobile ? 24000 : this.ctx.sampleRate || 44100;
      const durations = { kick: 0.52, snare: 0.26, clap: 0.24, rim: 0.09, ch: 0.07, oh: 0.29 };
      const echoAmounts = { kick: 0, snare: 0.45, clap: 0.65, rim: 0.85, ch: 0.05, oh: 0.20 };
      const kitStore = {};
      this.bakedDrums[kit] = kitStore; // disponibiliza cada peça assim que ela terminar individualmente!

      const pieces = Object.keys(durations);
      let remaining = pieces.length;

      pieces.forEach((piece) => {
        this._enqueueBakeJob(() => {
          const len = Math.ceil(sr * durations[piece]);
          const offCtx = new OfflineCtx(1, len, sr);
          const nLen = Math.min(len, Math.floor(sr * 0.3));
          const localNoise = offCtx.createBuffer(1, nLen, sr);
          const nData = localNoise.getChannelData(0);
          const srcData = this.noiseBuffer ? this.noiseBuffer.getChannelData(0) : null;
          for (let i = 0; i < nLen; i++) {
            nData[i] = srcData ? srcData[i % srcData.length] : Math.random() * 2 - 1;
          }

          this._renderDrumPieceOnContext(offCtx, localNoise, kit, piece, 1.0);
          return offCtx.startRendering().then((renderedBuffer) => {
            kitStore[piece] = {
              buffer: renderedBuffer,
              echoAmt: echoAmounts[piece],
            };
            remaining--;
            if (remaining <= 0) {
              this.bakingKits.delete(kit);
            }
          });
        });
      });
    }

    playDrumHit(
      piece,
      velocity = 1.0,
      sendToDubEcho = false,
      whenTime = null,
      drumOverride = null
    ) {
      const dEnabled =
        drumOverride && drumOverride.enabled !== undefined
          ? drumOverride.enabled
          : this.drumEnabled;
      const dVol =
        drumOverride && drumOverride.volume !== undefined
          ? drumOverride.volume
          : this.drumVolume;
      if (!this.enabled || !dEnabled || dVol <= 0.001) return;
      if (!this.ctx) this.init();
      if (!this.ctx || this.ctx.state !== 'running') return;

      const now =
        whenTime !== null && whenTime > this.ctx.currentTime
          ? whenTime
          : this.ctx.currentTime;
      const kit = (drumOverride && drumOverride.kit) || this.drumKit;
      this._ensureDrumKitBaked(kit);
      const effVel = velocity * dVol;

      // Choke realista do Open Hi-Hat quando o Closed Hi-Hat toca
      if (piece === 'ch' && this.lastOpenHatEnv) {
        try {
          this.lastOpenHatEnv.gain.cancelScheduledValues(now);
          this.lastOpenHatEnv.gain.setTargetAtTime(0.0001, now, 0.008);
        } catch (_) {}
        this.lastOpenHatEnv = null;
      }

      const baked = this.bakedDrums[kit] && this.bakedDrums[kit][piece];
      if (baked && baked.buffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = baked.buffer;
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(effVel, now);
        src.connect(env);
        env.connect(this.drumBusGain);

        let echoSendNode = null;
        if (sendToDubEcho && baked.echoAmt > 0 && this.delayInput) {
          echoSendNode = this.ctx.createGain();
          echoSendNode.gain.setValueAtTime(baked.echoAmt * 0.45, now);
          env.connect(echoSendNode);
          echoSendNode.connect(this.delayInput);
        }

        if (piece === 'oh') {
          this.lastOpenHatEnv = env;
        }

        const drumEntry = { src, env };
        this.activeDrumSources.push(drumEntry);

        src.onended = () => {
          const dIdx = this.activeDrumSources.indexOf(drumEntry);
          if (dIdx !== -1) this.activeDrumSources.splice(dIdx, 1);
          try {
            src.disconnect();
            env.disconnect();
            if (echoSendNode) echoSendNode.disconnect();
          } catch (_) {}
          if (this.lastOpenHatEnv === env) {
            this.lastOpenHatEnv = null;
          }
        };

        src.start(now);
        return;
      }

      // Fallback instantâneo nos primeiros milissegundos enquanto o bake em segundo plano conclui:
      const echoAmounts = { kick: 0, snare: 0.45, clap: 0.65, rim: 0.85, ch: 0.05, oh: 0.20 };
      const fbBus = this.ctx.createGain();
      fbBus.gain.setValueAtTime(1.0, now);
      fbBus.connect(this.drumBusGain);
      const echoAmt = echoAmounts[piece] || 0;
      if (sendToDubEcho && echoAmt > 0 && this.delayInput) {
        const s = this.ctx.createGain();
        s.gain.setValueAtTime(echoAmt * 0.45, now);
        fbBus.connect(s);
        s.connect(this.delayInput);
      }
      if (piece === 'oh') {
        this.lastOpenHatEnv = fbBus;
      }
      this._renderDrumPieceOnContext(this.ctx, this.noiseBuffer, kit, piece, effVel, now, fbBus);
      setTimeout(() => {
        try {
          fbBus.disconnect();
        } catch (_) {}
      }, 650);
    }

    // ========================================================================
    // SÍNTESE MULTITIMBRAL COM SAMPLE BAKING, POLIFONIA E AGENDAMENTO PRECISO
    // ========================================================================
    _getTimbreBakeDuration(timbre) {
      switch (timbre) {
        case 'dub_pad':
          return 1.56;
        case 'choir_pad':
        case 'solina_strings':
          return 1.24;
        case 'rose_pad':
          return 1.04;
        case 'rhodes_ep':
          return 0.96;
        case 'music_box':
        case 'crystal_harp':
        case 'snes_ocarina':
        case 'kalimba_toy':
          return 0.78;
        case 'reese_bass':
        case 'fm_bell':
        case 'kawaii_whistle':
        case 'kawaii_meow':
        case 'nes_triangle':
          return 0.68;
        case 'analog_brass':
        case 'sub_808':
        case 'hoover_rave':
        case 'gameboy_arp':
        case 'gba_chiptune':
          return 0.62;
        case 'house_piano_chord':
        case 'house_piano_riff':
        case 'wobble_bass':
        case 'super_pluck':
        case 'sync_lead':
        case 'moog_funk':
          return 0.54;
        case 'rave_supersaw':
        case 'balearic_mallet':
        case 'fm_slap_bass':
        case 'chip_pulse':
        case 'dub_chord':
        case 'clavinet_funk':
        case 'sub_pluck':
        case 'donk_bass':
        case 'coin_blip':
          return 0.46;
        default:
          return 0.38;
      }
    }

    _quantizeCutMod(cutMod) {
      return Math.round(Math.max(0.25, Math.min(2.4, cutMod ?? 1.0)) * 4) / 4;
    }

    warmSynthPatch(synthPatch) {
      if (!synthPatch || !this.ctx) return;
      const timbre = synthPatch.timbre || 'house_piano_chord';
      const isHp = synthPatch.filterType === 'highpass';
      const qCut = isHp ? 1.25 : this._quantizeCutMod(synthPatch.cutoff);
      this._ensureTimbreBaked(timbre, qCut);
    }

    _ensureTimbreBaked(timbre, qCut) {
      const key = `${timbre}_${qCut.toFixed(2)}`;
      if (this.bakedSynths.has(key) || this.bakingSynths.has(key) || !this.ctx) return;
      const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OfflineCtx) return;

      this.bakingSynths.add(key);
      // 24 kHz no mobile = metade do custo de renderização/memória e estética 16-bit autêntica!
      const sr = this.isMobile ? 24000 : this.ctx.sampleRate || 44100;
      const dur = this._getTimbreBakeDuration(timbre);
      const len = Math.ceil(sr * dur);

      const refFreqs = this.isMobile
        ? [82.407, 220.0, 523.251] // 3 referências bem espaçadas no mobile (E2, A3, C5) = 25% menos jobs!
        : [65.406, 130.813, 261.626, 523.251];
      const samples = [];
      let remaining = refFreqs.length;
      let capturedEchoMult = 0.75;

      refFreqs.forEach((rf) => {
        this._enqueueBakeJob(() => {
          const offCtx = new OfflineCtx(1, len, sr);
          const nLen = Math.min(len, Math.floor(sr * 0.1));
          const localNoise = offCtx.createBuffer(1, nLen, sr);
          const nData = localNoise.getChannelData(0);
          const srcData = this.noiseBuffer ? this.noiseBuffer.getChannelData(0) : null;
          for (let i = 0; i < nLen; i++) {
            nData[i] = srcData ? srcData[i % srcData.length] : Math.random() * 2 - 1;
          }

          const realCtx = this.ctx;
          const realNoise = this.noiseBuffer;
          const realMaster = this.masterGain;
          const bakeHolder = { echoMult: 0.75 };
          try {
            this.ctx = offCtx;
            this.noiseBuffer = localNoise;
            this.masterGain = offCtx.destination;
            this._bakingEchoOut = bakeHolder;
            this._playTimbreEngine(timbre, rf, false, [rf], 0, qCut, 1.0, 0, 0, 0);
            capturedEchoMult = bakeHolder.echoMult;
          } finally {
            this.ctx = realCtx;
            this.noiseBuffer = realNoise;
            this.masterGain = realMaster;
            this._bakingEchoOut = null;
          }

          return offCtx.startRendering().then((renderedBuf) => {
            samples.push({ freq: rf, buffer: renderedBuf });
            remaining--;
            if (remaining <= 0) {
              const maxBanks = this.isMobile ? 8 : 14;
              if (this.bakedSynths.size >= maxBanks) {
                const oldestKey = this.bakedSynths.keys().next().value;
                if (oldestKey) this.bakedSynths.delete(oldestKey);
              }
              this.bakedSynths.set(key, {
                samples,
                dur,
                echoMult: capturedEchoMult,
              });
              this.bakingSynths.delete(key);
            }
          });
        });
      });
    }

    _pickNearestBakedSample(samples, targetFreq) {
      let best = samples[0];
      let bestDist = Math.abs(Math.log2(targetFreq / best.freq));
      for (let i = 1; i < samples.length; i++) {
        const s = samples[i];
        const d = Math.abs(Math.log2(targetFreq / s.freq));
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
      return best;
    }

    _buildPhaseShiftedLfoWave(waveType, phaseDeg) {
      if (!this.ctx || typeof this.ctx.createPeriodicWave !== 'function') return null;
      const phi = ((Number(phaseDeg) || 0) * Math.PI) / 180;
      const maxH = 12;
      const real = new Float32Array(maxH + 1);
      const imag = new Float32Array(maxH + 1);

      for (let n = 1; n <= maxH; n++) {
        let bn = 0;
        if (waveType === 'sine') {
          if (n === 1) bn = 1.0;
        } else if (waveType === 'triangle') {
          if (n % 2 === 1) {
            const sign = ((n - 1) / 2) % 2 === 0 ? 1 : -1;
            bn = (sign * 0.81057) / (n * n);
          }
        } else if (waveType === 'sawtooth') {
          bn = ((n % 2 === 1 ? 1 : -1) * 0.63662) / n;
        } else if (waveType === 'square') {
          if (n % 2 === 1) {
            bn = 1.27324 / n;
          }
        } else if (n === 1) {
          bn = 1.0;
        }
        if (bn !== 0) {
          real[n] = bn * Math.sin(n * phi);
          imag[n] = bn * Math.cos(n * phi);
        }
      }
      return this.ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    }

    syncSynthLfo(sIdx, synthPatch) {
      if (!this.ctx || sIdx < 0 || sIdx >= 10 || !synthPatch) return null;
      const depth = Math.max(0, Math.min(1, Number(synthPatch.lfoDepth) || 0));
      let lfo = this.synthLfos[sIdx];

      if (!lfo && depth <= 0.005) {
        return null;
      }

      const now = this.ctx.currentTime;
      if (!lfo) {
        const osc = this.ctx.createOscillator();
        const filterDepth = this.ctx.createGain();
        const volDepth = this.ctx.createGain();
        const pitchDepth = this.ctx.createGain();
        const echoDepth = this.ctx.createGain();

        osc.connect(filterDepth);
        osc.connect(volDepth);
        osc.connect(pitchDepth);
        osc.connect(echoDepth);
        osc.start(now);

        lfo = {
          osc,
          filterDepth,
          volDepth,
          pitchDepth,
          echoDepth,
          waveKey: '',
        };
        this.synthLfos[sIdx] = lfo;
      }

      const rate = Math.max(0.1, Math.min(16.0, Number(synthPatch.lfoRate) || 2.0));
      const wave = synthPatch.lfoWave || 'sine';
      const phase = Math.max(0, Math.min(360, Number(synthPatch.lfoPhase) || 0));
      const targets = synthPatch.lfoTargets || {};

      lfo.osc.frequency.setTargetAtTime(rate, now, 0.015);
      const nextWaveKey = `${wave}_${phase}`;
      if (lfo.waveKey !== nextWaveKey) {
        lfo.waveKey = nextWaveKey;
        const pWave = this._buildPhaseShiftedLfoWave(wave, phase);
        if (pWave) {
          lfo.osc.setPeriodicWave(pWave);
        } else {
          lfo.osc.type = wave;
        }
      }

      const volBase = Math.max(0.1, Number(synthPatch.volume) || 0.85);
      lfo.filterDepth.gain.setTargetAtTime(
        targets.filter ? depth * 1800 : 0,
        now,
        0.015
      );
      lfo.volDepth.gain.setTargetAtTime(
        targets.volume ? depth * volBase * 0.48 : 0,
        now,
        0.015
      );
      lfo.pitchDepth.gain.setTargetAtTime(
        targets.pitch ? depth * 120 : 0,
        now,
        0.015
      );
      lfo.echoDepth.gain.setTargetAtTime(
        targets.echo ? depth * 0.55 : 0,
        now,
        0.015
      );
      return lfo;
    }

    _evaluateLfoValue(synthPatch, timeSec) {
      const rate = Math.max(0.1, Math.min(16.0, Number(synthPatch && synthPatch.lfoRate) || 2.0));
      const phaseDeg = Math.max(0, Math.min(360, Number(synthPatch && synthPatch.lfoPhase) || 0));
      const wave = (synthPatch && synthPatch.lfoWave) || 'sine';
      const cyc = (timeSec * rate + phaseDeg / 360) % 1;
      const t = cyc < 0 ? cyc + 1 : cyc;

      if (wave === 'triangle') {
        return t < 0.25 ? t * 4 : t < 0.75 ? 2 - t * 4 : (t - 1) * 4;
      }
      if (wave === 'sawtooth') {
        return 2 * t - 1;
      }
      if (wave === 'square') {
        return t < 0.5 ? 1 : -1;
      }
      return Math.sin(t * Math.PI * 2);
    }

    _scheduleAdsrGain(gainParam, peakLevel, now, envParams) {
      const targetVol = Math.max(0, peakLevel);
      if (!envParams || targetVol <= 0.0001) {
        gainParam.setValueAtTime(targetVol, now);
        return;
      }
      const atk = Math.max(0.002, Math.min(0.6, envParams.attack ?? 0.003));
      const dec = Math.max(0.015, Math.min(1.0, envParams.decay ?? 0.25));
      const sus = Math.max(0, Math.min(1.0, envParams.sustain ?? 1.0));
      const rel = Math.max(0.015, Math.min(1.5, envParams.release ?? 0.40));
      const gate = Math.max(0.02, Math.min(1.5, envParams.gate ?? 0.50));
      const susGain = Math.max(0.0001, targetVol * sus);

      if (atk <= 0.004) {
        gainParam.setValueAtTime(targetVol, now);
      } else {
        gainParam.setValueAtTime(0.0001, now);
        gainParam.linearRampToValueAtTime(targetVol, now + atk);
      }

      if (gate > atk) {
        gainParam.setTargetAtTime(susGain, now + atk, Math.max(0.008, dec / 3.2));
      }

      gainParam.setTargetAtTime(0.0001, now + gate, Math.max(0.008, rel / 3.5));
    }

    _cleanupVoiceEntry(voiceEntry) {
      if (!voiceEntry || voiceEntry.cleaned) return;
      voiceEntry.cleaned = true;
      const idx = this.activeVoices.indexOf(voiceEntry);
      if (idx !== -1) this.activeVoices.splice(idx, 1);
      try {
        if (voiceEntry.lfoDisconnects) {
          for (let i = 0; i < voiceEntry.lfoDisconnects.length; i++) {
            const [gNode, param] = voiceEntry.lfoDisconnects[i];
            try {
              gNode.disconnect(param);
            } catch (_) {}
          }
        }
        if (voiceEntry.lfoNodesToFree) {
          for (let i = 0; i < voiceEntry.lfoNodesToFree.length; i++) {
            try {
              voiceEntry.lfoNodesToFree[i].disconnect();
            } catch (_) {}
          }
        }
        if (voiceEntry.postFilter) voiceEntry.postFilter.disconnect();
        voiceEntry.vGain.disconnect();
        if (voiceEntry.send) voiceEntry.send.disconnect();
      } catch (_) {}
    }

    _routeSynthVoice(
      node,
      patchVolume,
      patchEchoSend,
      voiceEchoMult = 1.0,
      approxDur = 0.75,
      startTime = null,
      filterType = 'lowpass',
      cutMod = 1.0,
      manualCleanup = false,
      envParams = null,
      lfoState = null,
      lfoTargets = null,
      pitchNodes = null
    ) {
      if (this._bakingEchoOut) {
        this._bakingEchoOut.echoMult = voiceEchoMult;
        node.connect(this.masterGain);
        return null;
      }

      const curTime = this.ctx.currentTime;
      const now = startTime !== null && startTime > curTime ? startTime : curTime;

      // Controle de polifonia (Voice Stealing suave para não estourar CPU mobile)
      while (this.activeVoices.length >= this.maxVoices) {
        const oldest = this.activeVoices.shift();
        if (oldest && !oldest.cleaned) {
          oldest.cleaned = true;
          try {
            oldest.vGain.gain.cancelScheduledValues(curTime);
            oldest.vGain.gain.setTargetAtTime(0.0001, curTime, 0.008);
            setTimeout(() => {
              try {
                if (oldest.postFilter) oldest.postFilter.disconnect();
                oldest.vGain.disconnect();
                if (oldest.send) oldest.send.disconnect();
              } catch (_) {}
            }, 45);
          } catch (_) {}
        }
      }

      let postFilter = null;
      const lfoWantsFilter = Boolean(lfoState && lfoTargets && lfoTargets.filter);
      if (filterType === 'highpass') {
        postFilter = this.ctx.createBiquadFilter();
        postFilter.type = 'highpass';
        postFilter.Q.setValueAtTime(2.0, now);
        const norm = Math.max(0, Math.min(1, (cutMod - 0.3) / 1.9));
        const hpFreq = Math.min(4200, 40 * Math.pow(95, Math.pow(norm, 0.82)));
        postFilter.frequency.setValueAtTime(hpFreq, now);
      } else if (cutMod < 0.98 || lfoWantsFilter) {
        postFilter = this.ctx.createBiquadFilter();
        postFilter.type = 'lowpass';
        postFilter.Q.setValueAtTime(1.6, now);
        const normLp = Math.max(0, Math.min(1, (cutMod - 0.3) / 0.68));
        const lpFreq = cutMod >= 0.98 ? 4200 : 180 * Math.pow(62, normLp);
        postFilter.frequency.setValueAtTime(lpFreq, now);
      }

      const vGain = this.ctx.createGain();
      this._scheduleAdsrGain(vGain.gain, Math.max(0, patchVolume), now, envParams);
      if (postFilter) {
        node.connect(postFilter);
        postFilter.connect(vGain);
      } else {
        node.connect(vGain);
      }
      vGain.connect(this.masterGain);

      let send = null;
      const totalEcho = patchEchoSend * voiceEchoMult;
      const lfoWantsEcho = Boolean(lfoState && lfoTargets && lfoTargets.echo);
      if (this.delayInput && (totalEcho > 0.005 || lfoWantsEcho) && patchVolume > 0.005) {
        send = this.ctx.createGain();
        send.gain.setValueAtTime(Math.min(1.2, totalEcho), now);
        vGain.connect(send);
        send.connect(this.delayInput);
      }

      const lfoDisconnects = [];
      if (lfoState && lfoTargets) {
        if (lfoTargets.filter && postFilter) {
          lfoState.filterDepth.connect(postFilter.frequency);
          lfoDisconnects.push([lfoState.filterDepth, postFilter.frequency]);
        }
        if (lfoTargets.volume) {
          lfoState.volDepth.connect(vGain.gain);
          lfoDisconnects.push([lfoState.volDepth, vGain.gain]);
        }
        if (lfoTargets.echo && send) {
          lfoState.echoDepth.connect(send.gain);
          lfoDisconnects.push([lfoState.echoDepth, send.gain]);
        }
        if (lfoTargets.pitch && Array.isArray(pitchNodes)) {
          for (let i = 0; i < pitchNodes.length; i++) {
            const pNode = pitchNodes[i];
            if (pNode && pNode.detune) {
              lfoState.pitchDepth.connect(pNode.detune);
              lfoDisconnects.push([lfoState.pitchDepth, pNode.detune]);
            }
          }
        }
      }

      const voiceEntry = {
        vGain,
        send,
        postFilter,
        lfoDisconnects,
        cleaned: false,
      };
      this.activeVoices.push(voiceEntry);

      if (!manualCleanup) {
        const aheadSec = Math.max(0, now - curTime);
        setTimeout(() => {
          this._cleanupVoiceEntry(voiceEntry);
        }, Math.ceil((aheadSec + approxDur + 0.14) * 1000));
      }
      return voiceEntry;
    }

    _toBassRegister(freqHz) {
      // Preserva fielmente a oitava escolhida + deslocamento do Synth!
      let f = freqHz;
      while (f > 2400) f *= 0.5;
      while (f < 22) f *= 2.0;
      return f;
    }

    _toMidRegister(freqHz) {
      // Preserva fielmente a oitava escolhida + deslocamento do Synth!
      let f = freqHz;
      while (f > 3800) f *= 0.5;
      while (f < 22) f *= 2.0;
      return f;
    }

    _triggerTransientClick(now, centerFreq, q, peakGain, destNode) {
      if (!this.noiseBuffer || !this.ctx) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(8000, centerFreq), now);
      bp.Q.setValueAtTime(q, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(peakGain, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.025);

      src.connect(bp);
      bp.connect(g);
      g.connect(destNode);
      src.start(now);
      src.stop(now + 0.032);
    }

    _triggerM1PianoString(freq, now, peakGain, cutMod, dur, outNode) {
      const saw = this.ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq, now);
      saw.detune.setValueAtTime(-3.5, now);

      let tri = null;
      let triMix = null;
      if (!this.isMobile) {
        tri = this.ctx.createOscillator();
        tri.type = 'triangle';
        tri.frequency.setValueAtTime(freq * 2, now);
        tri.detune.setValueAtTime(3.5, now);

        triMix = this.ctx.createGain();
        triMix.gain.setValueAtTime(0.55, now);
      }

      const fmCarrier = this.ctx.createOscillator();
      const fmMod = this.ctx.createOscillator();
      const fmModGain = this.ctx.createGain();
      fmCarrier.type = 'sine';
      fmCarrier.frequency.setValueAtTime(freq, now);
      fmMod.type = 'sine';
      fmMod.frequency.setValueAtTime(freq * 3.0, now);
      fmModGain.gain.setValueAtTime(freq * 2.4 * cutMod, now);
      fmModGain.gain.exponentialRampToValueAtTime(freq * 0.05, now + 0.075);

      const voiceFilter = this.ctx.createBiquadFilter();
      voiceFilter.type = 'lowpass';
      const startCut = Math.min(9500, freq * 11 * cutMod);
      const sustainCut = Math.max(350, freq * 2.4 * cutMod);
      voiceFilter.frequency.setValueAtTime(startCut, now);
      voiceFilter.frequency.exponentialRampToValueAtTime(sustainCut, now + 0.22);

      const env = this.ctx.createGain();
      const adjPeak = this.isMobile ? peakGain * 1.15 : peakGain;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(adjPeak, now + 0.003);
      env.gain.exponentialRampToValueAtTime(adjPeak * 0.36, now + 0.13);
      env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      saw.connect(voiceFilter);
      if (tri && triMix) {
        tri.connect(triMix);
        triMix.connect(voiceFilter);
      }
      fmMod.connect(fmModGain);
      fmModGain.connect(fmCarrier.frequency);
      fmCarrier.connect(voiceFilter);

      voiceFilter.connect(env);
      env.connect(outNode);

      saw.start(now);
      if (tri) tri.start(now);
      fmMod.start(now);
      fmCarrier.start(now);

      const stopAt = now + dur + 0.02;
      saw.stop(stopAt);
      if (tri) tri.stop(stopAt);
      fmMod.stop(stopAt);
      fmCarrier.stop(stopAt);
    }

    playUiClick(high = true) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx || this.ctx.state !== 'running') return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(high ? 880 : 520, now);
      osc.frequency.exponentialRampToValueAtTime(high ? 1320 : 340, now + 0.04);

      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    /**
     * Toca Nota Única (isChord = false) OU Acorde Diatônico da Escala (isChord = true)
     * em QUALQUER um dos 21 timbres!
     */
    playNoteBloom(
      freqHz,
      isChord = false,
      chordFreqs = null,
      synthPatch = null,
      whenTime = null
    ) {
      if (!this.enabled) return;
      if (!this.ctx) this.init();
      if (!this.ctx || this.ctx.state !== 'running') return;

      const sIdx = synthPatch && synthPatch.synthIdx !== undefined ? synthPatch.synthIdx : 0;
      const timbre = (synthPatch && synthPatch.timbre) || 'house_piano_chord';
      const filterType =
        synthPatch && synthPatch.filterType === 'highpass' ? 'highpass' : 'lowpass';
      const cutMod = Math.max(0.25, Math.min(2.4, (synthPatch && synthPatch.cutoff) ?? 1.0));
      const echoSend = Math.max(0, Math.min(0.85, (synthPatch && synthPatch.echoSend) ?? 0.3));
      const volume = Math.max(0, Math.min(1.25, (synthPatch && synthPatch.volume) ?? 0.9));
      if (volume <= 0.001) return;

      const octShift = Math.max(
        -2,
        Math.min(2, Math.round((synthPatch && synthPatch.octaveShift) || 0))
      );
      const octMult = Math.pow(2, octShift);

      const baseNow =
        whenTime !== null && whenTime > this.ctx.currentTime
          ? whenTime
          : this.ctx.currentTime;

      const freq = Math.max(24, Math.min(4200, freqHz * octMult));
      let triad;
      if (chordFreqs && chordFreqs.length >= 3) {
        triad = chordFreqs.map((cf) => Math.max(24, Math.min(4200, cf * octMult)));
        // Se o Synth desceu oitava e levou a fundamental do acorde p/ subgrave (<130Hz), abre 3ª e 5ª!
        if (octShift < 0 && triad[0] < 130 && triad[1] < triad[0] * 1.9) {
          triad[1] = Math.min(4200, triad[1] * 2);
          triad[2] = Math.min(4200, triad[2] * 2);
        }
      } else {
        const openMult = freq < 130 ? 2.0 : 1.0;
        triad = [freq, freq * 1.1892 * openMult, freq * 1.4983 * openMult];
      }

      const envParams = {
        attack: Math.max(0.002, Math.min(0.5, Number(synthPatch && synthPatch.envAttack) || 0.003)),
        decay: Math.max(0.02, Math.min(0.9, Number(synthPatch && synthPatch.envDecay) || 0.25)),
        sustain: Math.max(
          0,
          Math.min(
            1,
            synthPatch && synthPatch.envSustain !== undefined
              ? Number(synthPatch.envSustain)
              : 1.0
          )
        ),
        release: Math.max(0.02, Math.min(1.2, Number(synthPatch && synthPatch.envRelease) || 0.4)),
        gate: Math.max(0.03, Math.min(1.2, Number(synthPatch && synthPatch.envGate) || 0.5)),
      };
      const envTotalDur = Math.max(0.05, envParams.gate + envParams.release * 1.15 + 0.05);

      const lfoTargets = (synthPatch && synthPatch.lfoTargets) || null;
      const lfoDepth = Number(synthPatch && synthPatch.lfoDepth) || 0;
      const lfoState =
        lfoDepth > 0.005 ? this.syncSynthLfo(sIdx, synthPatch) : null;

      if (
        lfoDepth > 0.005 &&
        lfoTargets &&
        (lfoTargets.attack ||
          lfoTargets.decay ||
          lfoTargets.sustain ||
          lfoTargets.release ||
          lfoTargets.gate)
      ) {
        const lfoMod = this._evaluateLfoValue(synthPatch, baseNow) * lfoDepth;
        if (lfoTargets.attack) {
          envParams.attack = Math.max(0.002, Math.min(0.6, envParams.attack * (1 + lfoMod * 0.85)));
        }
        if (lfoTargets.decay) {
          envParams.decay = Math.max(0.015, Math.min(1.0, envParams.decay * (1 + lfoMod * 0.85)));
        }
        if (lfoTargets.sustain) {
          envParams.sustain = Math.max(0.0, Math.min(1.0, envParams.sustain + lfoMod * 0.45));
        }
        if (lfoTargets.release) {
          envParams.release = Math.max(0.015, Math.min(1.5, envParams.release * (1 + lfoMod * 0.85)));
        }
        if (lfoTargets.gate) {
          envParams.gate = Math.max(0.02, Math.min(1.5, envParams.gate * (1 + lfoMod * 0.85)));
        }
      }
      const finalEnvTotalDur = Math.max(0.05, envParams.gate + envParams.release * 1.15 + 0.05);

      // Caminho rápido via Sample Baking (em High-Pass usa banco brilhante e filtra em tempo real!)
      const qCut = filterType === 'highpass' ? 1.25 : this._quantizeCutMod(cutMod);
      const engineCut = filterType === 'highpass' ? 1.25 : cutMod;
      this._ensureTimbreBaked(timbre, qCut);
      const bankKey = `${timbre}_${qCut.toFixed(2)}`;
      const bank = this.bakedSynths.get(bankKey);

      if (bank && bank.samples && bank.samples.length > 0) {
        if (!isChord) {
          const ref = this._pickNearestBakedSample(bank.samples, freq);
          const rate = Math.max(0.25, Math.min(4.0, freq / ref.freq));
          const src = this.ctx.createBufferSource();
          src.buffer = ref.buffer;
          src.playbackRate.setValueAtTime(rate, baseNow);
          const voiceEntry = this._routeSynthVoice(
            src,
            volume,
            echoSend,
            bank.echoMult,
            Math.min(bank.dur / rate, finalEnvTotalDur),
            baseNow,
            filterType,
            cutMod,
            true,
            envParams,
            lfoState,
            lfoTargets,
            [src]
          );
          src.onended = () => {
            try {
              src.disconnect();
            } catch (_) {}
            this._cleanupVoiceEntry(voiceEntry);
          };
          src.start(baseNow);
          try {
            src.stop(baseNow + finalEnvTotalDur);
          } catch (_) {}
          return;
        }

        const chordBus = this.ctx.createGain();
        chordBus.gain.setValueAtTime(0.58, baseNow);
        let maxTail = Math.min(bank.dur, finalEnvTotalDur);
        let remainingVoices = triad.length;
        const chordSources = [];
        const chordVoiceRefs = triad.map((vf) => {
          const clampedF = Math.max(24, Math.min(4200, vf));
          const ref = this._pickNearestBakedSample(bank.samples, clampedF);
          const rate = Math.max(0.25, Math.min(4.0, clampedF / ref.freq));
          const src = this.ctx.createBufferSource();
          src.buffer = ref.buffer;
          src.playbackRate.setValueAtTime(rate, baseNow);
          src.connect(chordBus);
          chordSources.push(src);
          return { src, rate };
        });

        const voiceEntry = this._routeSynthVoice(
          chordBus,
          volume,
          echoSend,
          bank.echoMult,
          maxTail,
          baseNow,
          filterType,
          cutMod,
          true,
          envParams,
          lfoState,
          lfoTargets,
          chordSources
        );

        chordVoiceRefs.forEach(({ src, rate }, vIdx) => {
          src.onended = () => {
            try {
              src.disconnect();
            } catch (_) {}
            remainingVoices--;
            if (remainingVoices <= 0) {
              try {
                chordBus.disconnect();
              } catch (_) {}
              this._cleanupVoiceEntry(voiceEntry);
            }
          };
          const vStart = baseNow + vIdx * 0.004;
          src.start(vStart);
          try {
            src.stop(vStart + finalEnvTotalDur);
          } catch (_) {}
          const voiceTail = bank.dur / rate;
          if (voiceTail > maxTail) maxTail = voiceTail;
        });
        return;
      }

      // Fallback em tempo real caso o banco ainda esteja renderizando nos primeiros milissegundos:
      const nativePolyTimbres = new Set([
        'house_piano_chord',
        'rhodes_ep',
        'rave_supersaw',
        'analog_brass',
        'dub_chord',
        'dub_pad',
        'solina_strings',
        'choir_pad',
      ]);

      if (nativePolyTimbres.has(timbre) || !isChord) {
        this._playTimbreEngine(
          timbre,
          freq,
          isChord,
          isChord ? triad : [freq],
          sIdx,
          engineCut,
          volume,
          echoSend,
          0,
          baseNow,
          filterType,
          cutMod,
          envParams
        );
      } else {
        triad.forEach((vf, vIdx) => {
          this._playTimbreEngine(
            timbre,
            vf,
            vIdx === 0,
            [vf],
            sIdx,
            engineCut,
            volume * 0.56,
            echoSend,
            vIdx * 0.004,
            baseNow,
            filterType,
            cutMod,
            envParams
          );
        });
      }
    }

    _playTimbreEngine(
      timbre,
      freq,
      isAccentOrChord,
      voices,
      sIdx,
      cutMod,
      volume,
      echoSend,
      startOffsetSec = 0,
      explicitBaseTime = null,
      filterType = 'lowpass',
      postCutMod = 1.0,
      envParams = null
    ) {
      const refNow =
        explicitBaseTime !== null ? explicitBaseTime : this.ctx.currentTime;
      const now = refNow + startOffsetSec;
      const isMultiVoice = voices.length > 1;
      const connectOut = (node, echoMult = 1.0, approxDur = 0.85) => {
        this._routeSynthVoice(
          node,
          volume,
          echoSend,
          echoMult,
          approxDur,
          now,
          filterType,
          postCutMod,
          false,
          envParams
        );
      };

      switch (timbre) {
        case 'house_piano_chord': {
          const rootMid = this._toMidRegister(voices[0], 520, 196);
          const scaleRatio = rootMid / voices[0];

          const bus = this.ctx.createGain();
          bus.gain.setValueAtTime(1.0, now);
          connectOut(bus, 0.85);

          this._triggerTransientClick(
            now,
            3200 * cutMod,
            1.8,
            isMultiVoice ? 0.15 : 0.12,
            bus
          );

          const dur = isMultiVoice ? 0.60 : 0.46;
          const perVoiceGain = isMultiVoice ? 0.085 : 0.135;

          voices.forEach((vf, idx) => {
            const noteStart = now + idx * 0.004;
            this._triggerM1PianoString(
              vf * scaleRatio,
              noteStart,
              perVoiceGain,
              cutMod,
              dur,
              bus
            );
          });

          if (isMultiVoice && !this.isMobile) {
            this._triggerM1PianoString(rootMid * 0.5, now, 0.07, cutMod, dur * 1.05, bus);
          }
          break;
        }

        case 'house_piano_riff': {
          const midF = this._toMidRegister(freq, 880, 174);
          const bus = this.ctx.createGain();
          bus.gain.setValueAtTime(1.0, now);
          connectOut(bus, 0.75);

          this._triggerTransientClick(now, 3400 * cutMod, 2.0, 0.13, bus);
          const dur = 0.45;
          this._triggerM1PianoString(midF, now, 0.125, cutMod, dur, bus);
          if (isAccentOrChord) {
            this._triggerM1PianoString(midF * 2, now + 0.003, 0.05, cutMod, dur * 0.85, bus);
          }
          break;
        }

        case 'house_organ': {
          const orgF = this._toBassRegister(freq, 330, 73);
          const ratios = [0.5, 1.0, 1.4983, 2.0];
          const levels = [0.42, 0.55, 0.45, 0.28];

          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(Math.min(5500, orgF * 8.5 * cutMod), now);
          lp.frequency.exponentialRampToValueAtTime(
            Math.max(220, orgF * 3.2 * cutMod),
            now + 0.18
          );

          const env = this.ctx.createGain();
          const dur = 0.30;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.19, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.06, now + 0.12);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          ratios.forEach((r, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = idx === 2 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(orgF * r, now);
            g.gain.setValueAtTime(levels[idx], now);
            osc.connect(g);
            g.connect(lp);
            osc.start(now);
            osc.stop(now + dur + 0.02);
          });

          this._triggerTransientClick(now, orgF * 6, 3.0, 0.08, lp);

          lp.connect(env);
          connectOut(env, 0.55);
          break;
        }

        case 'rhodes_ep': {
          const rootMid = this._toMidRegister(voices[0], 480, 165);
          const ratio = rootMid / voices[0];

          const bus = this.ctx.createGain();
          const dur = isMultiVoice ? 0.92 : 0.70;
          bus.gain.setValueAtTime(0.001, now);
          bus.gain.linearRampToValueAtTime(isMultiVoice ? 0.125 : 0.18, now + 0.008);
          bus.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          const tremLfo = this.ctx.createOscillator();
          const tremDepth = this.ctx.createGain();
          tremLfo.frequency.setValueAtTime(4.8, now);
          tremDepth.gain.setValueAtTime(0.022, now);
          tremLfo.connect(tremDepth);
          tremDepth.connect(bus.gain);
          tremLfo.start(now);
          tremLfo.stop(now + dur + 0.03);

          voices.forEach((vf, idx) => {
            const f = vf * ratio;
            const carrier = this.ctx.createOscillator();
            const bodyMod = this.ctx.createOscillator();
            const bodyGain = this.ctx.createGain();
            const tineMod = this.ctx.createOscillator();
            const tineGain = this.ctx.createGain();

            carrier.type = 'sine';
            carrier.frequency.setValueAtTime(f, now);
            carrier.detune.setValueAtTime((idx - 1) * 3, now);

            bodyMod.type = 'sine';
            bodyMod.frequency.setValueAtTime(f, now);
            bodyGain.gain.setValueAtTime(f * (isMultiVoice ? 1.25 : 0.9) * cutMod, now);
            bodyGain.gain.exponentialRampToValueAtTime(f * 0.18, now + 0.35);

            tineMod.type = 'sine';
            tineMod.frequency.setValueAtTime(f * 7.0, now);
            tineGain.gain.setValueAtTime(f * 1.1 * cutMod, now);
            tineGain.gain.exponentialRampToValueAtTime(0.5, now + 0.09);

            bodyMod.connect(bodyGain);
            bodyGain.connect(carrier.frequency);
            tineMod.connect(tineGain);
            tineGain.connect(carrier.frequency);
            carrier.connect(bus);

            bodyMod.start(now);
            tineMod.start(now);
            carrier.start(now);
            bodyMod.stop(now + dur + 0.03);
            tineMod.stop(now + dur + 0.03);
            carrier.stop(now + dur + 0.03);
          });

          connectOut(bus, 1.0);
          break;
        }

        case 'club_pizz': {
          const midF = this._toMidRegister(freq, 980, 196);
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(2.8, now);
          filter.frequency.setValueAtTime(Math.min(8500, midF * 12 * cutMod), now);
          filter.frequency.exponentialRampToValueAtTime(
            Math.max(240, midF * 1.4),
            now + 0.095
          );

          const dur = 0.25;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.15, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          [-10, 0, 10].forEach((cents, idx) => {
            const osc = this.ctx.createOscillator();
            osc.type = idx === 1 ? 'triangle' : 'sawtooth';
            osc.frequency.setValueAtTime(idx === 1 ? midF * 2 : midF, now);
            osc.detune.setValueAtTime(cents, now);
            osc.connect(filter);
            osc.start(now);
            osc.stop(now + dur + 0.02);
          });

          this._triggerTransientClick(now, midF * 4.5, 2.2, 0.11, filter);

          filter.connect(env);
          connectOut(env, 1.35);
          break;
        }

        case 'rave_supersaw': {
          const filter = this.ctx.createBiquadFilter();
          const hp = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          hp.type = 'highpass';
          hp.frequency.setValueAtTime(125, now);

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(3.2, now);
          filter.frequency.setValueAtTime(Math.min(9500, 5200 * cutMod), now);
          filter.frequency.exponentialRampToValueAtTime(
            Math.max(450, 1400 * cutMod),
            now + 0.42
          );

          const detunes = this.isMobile
            ? isMultiVoice
              ? [-16, 16]
              : [-18, 0, 18]
            : isMultiVoice
            ? [-20, 0, 20]
            : [-24, -11, 0, 11, 24];
          const vGain = this.isMobile
            ? isMultiVoice
              ? 0.062
              : 0.088
            : isMultiVoice
            ? 0.048
            : 0.068;
          const dur = isMultiVoice ? 0.50 : 0.38;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(vGain, now + 0.01);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);
          voices.forEach((vf) => {
            const f = this._toMidRegister(vf, 880, 174);
            detunes.forEach((cents) => {
              const osc = this.ctx.createOscillator();
              osc.type = 'sawtooth';
              osc.frequency.setValueAtTime(f, now);
              osc.detune.setValueAtTime(cents, now);
              osc.connect(hp);
              osc.start(now);
              osc.stop(now + dur + 0.02);
            });
          });

          hp.connect(filter);
          filter.connect(env);
          connectOut(env, 1.15);
          break;
        }

        case 'analog_brass': {
          const rootMid = this._toMidRegister(voices[0], 480, 146);
          const ratio = rootMid / voices[0];

          const filter = this.ctx.createBiquadFilter();
          const shaper = this.ctx.createWaveShaper();
          const env = this.ctx.createGain();

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(4.0, now);
          const peakF = Math.min(6200, (isMultiVoice ? 3400 : 2500) * cutMod);
          filter.frequency.setValueAtTime(190, now);
          filter.frequency.exponentialRampToValueAtTime(peakF, now + 0.055);
          filter.frequency.exponentialRampToValueAtTime(
            Math.max(260, 620 * cutMod),
            now + 0.55
          );

          shaper.curve = this.warmDriveCurve;

          const dur = 0.60;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(isMultiVoice ? 0.095 : 0.145, now + 0.035);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          voices.forEach((vf, idx) => {
            const osc = this.ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(vf * ratio, now);
            osc.detune.setValueAtTime((idx - 1) * 8, now);
            osc.connect(filter);
            osc.start(now);
            osc.stop(now + dur + 0.02);
          });

          filter.connect(shaper);
          shaper.connect(env);
          connectOut(env, 0.75);
          break;
        }

        case 'balearic_mallet': {
          const midF = this._toMidRegister(freq, 1046, 196);
          const bodyOsc = this.ctx.createOscillator();
          const metalOsc = this.ctx.createOscillator();
          const metalGain = this.ctx.createGain();
          const env = this.ctx.createGain();

          bodyOsc.type = 'triangle';
          bodyOsc.frequency.setValueAtTime(midF, now);

          metalOsc.type = 'sine';
          metalOsc.frequency.setValueAtTime(midF * 2.98, now);
          metalGain.gain.setValueAtTime(0.45 * cutMod, now);
          metalGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

          const dur = 0.42;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.17, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          bodyOsc.connect(env);
          metalOsc.connect(metalGain);
          metalGain.connect(env);
          this._triggerTransientClick(now, midF * 3.5, 2.5, 0.07, env);

          connectOut(env, 0.9);
          bodyOsc.start(now);
          metalOsc.start(now);
          bodyOsc.stop(now + dur + 0.02);
          metalOsc.stop(now + 0.08);
          break;
        }

        case 'acid_303':
        case 'acid_square': {
          const bassF = this._toBassRegister(freq, 310, 52);
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const shaper = this.ctx.createWaveShaper();
          const env = this.ctx.createGain();

          osc.type = timbre === 'acid_303' ? 'sawtooth' : 'square';
          const prevF = this.lastBassFreqBySynth[sIdx] || bassF;
          const startF = isAccentOrChord ? prevF : bassF;
          osc.frequency.setValueAtTime(startF, now);
          if (isAccentOrChord && Math.abs(startF - bassF) > 1) {
            osc.frequency.exponentialRampToValueAtTime(bassF, now + 0.055);
          }
          if (startOffsetSec === 0) {
            this.lastBassFreqBySynth[sIdx] = bassF;
          }

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(isAccentOrChord ? 18.0 : 12.5, now);
          const baseCut = Math.max(110, bassF * 1.35 * cutMod);
          const peakCut = Math.min(
            7500,
            bassF * (isAccentOrChord ? 14.0 : 8.2) * cutMod
          );
          filter.frequency.setValueAtTime(peakCut, now);
          filter.frequency.exponentialRampToValueAtTime(
            baseCut,
            now + (isAccentOrChord ? 0.22 : 0.16)
          );

          shaper.curve = this.acidDriveCurve;
          shaper.oversample = this.isMobile ? 'none' : '2x';

          const dur = isAccentOrChord ? 0.34 : 0.25;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.18, now + 0.005);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          osc.connect(filter);
          filter.connect(shaper);
          shaper.connect(env);
          connectOut(env, 0.85);

          osc.start(now);
          osc.stop(now + dur + 0.02);
          break;
        }

        case 'sub_808': {
          const subF = this._toBassRegister(freq, 175, 44);
          const osc = this.ctx.createOscillator();
          const tri = this.ctx.createOscillator();
          const shaper = this.ctx.createWaveShaper();
          const lp = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(subF * 1.65, now);
          osc.frequency.exponentialRampToValueAtTime(subF, now + 0.045);

          tri.type = 'triangle';
          tri.frequency.setValueAtTime(subF, now);
          const triGain = this.ctx.createGain();
          triGain.gain.setValueAtTime(0.32, now);

          shaper.curve = this.warmDriveCurve;
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(Math.min(900, subF * 4.5 * cutMod), now);

          const dur = 0.56;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.28, now + 0.008);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          osc.connect(shaper);
          tri.connect(triGain);
          triGain.connect(shaper);
          shaper.connect(lp);
          lp.connect(env);
          connectOut(env, 0.08);

          osc.start(now);
          tri.start(now);
          osc.stop(now + dur + 0.02);
          tri.stop(now + dur + 0.02);
          break;
        }

        case 'reese_bass': {
          const bassF = this._toBassRegister(freq, 196, 46);
          const filter = this.ctx.createBiquadFilter();
          const shaper = this.ctx.createWaveShaper();
          const env = this.ctx.createGain();

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(4.2, now);
          const peakF = Math.min(2400, bassF * 6.0 * cutMod);
          const endF = Math.max(95, bassF * 1.8 * cutMod);
          filter.frequency.setValueAtTime(endF, now);
          filter.frequency.linearRampToValueAtTime(peakF, now + 0.05);
          filter.frequency.exponentialRampToValueAtTime(endF, now + 0.58);

          shaper.curve = this.warmDriveCurve;

          const dur = 0.65;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.17, now + 0.025);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          [-14, 14].forEach((cents) => {
            const saw = this.ctx.createOscillator();
            saw.type = 'sawtooth';
            saw.frequency.setValueAtTime(bassF, now);
            saw.detune.setValueAtTime(cents, now);
            saw.connect(filter);
            saw.start(now);
            saw.stop(now + dur + 0.02);
          });

          const sub = this.ctx.createOscillator();
          const subGain = this.ctx.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(bassF, now);
          subGain.gain.setValueAtTime(0.55, now);
          sub.connect(subGain);
          subGain.connect(env);
          sub.start(now);
          sub.stop(now + dur + 0.02);

          filter.connect(shaper);
          shaper.connect(env);
          connectOut(env, 0.2);
          break;
        }

        case 'wobble_bass': {
          const bassF = this._toBassRegister(freq, 185, 46);
          const saw = this.ctx.createOscillator();
          const sq = this.ctx.createOscillator();
          const sub = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const lfo = this.ctx.createOscillator();
          const lfoGain = this.ctx.createGain();
          const shaper = this.ctx.createWaveShaper();
          const env = this.ctx.createGain();

          saw.type = 'sawtooth';
          saw.frequency.setValueAtTime(bassF, now);
          sq.type = 'square';
          sq.frequency.setValueAtTime(bassF * 2, now);
          const sqMix = this.ctx.createGain();
          sqMix.gain.setValueAtTime(0.28, now);

          sub.type = 'sine';
          sub.frequency.setValueAtTime(bassF, now);
          const subMix = this.ctx.createGain();
          subMix.gain.setValueAtTime(0.6, now);

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(8.5, now);
          const centerCut = Math.min(2200, Math.max(220, bassF * 5.5 * cutMod));
          filter.frequency.setValueAtTime(centerCut, now);

          lfo.type = 'sine';
          const wobbleRate = this.currentBeatHz * 2;
          lfo.frequency.setValueAtTime(Math.max(3.5, Math.min(14, wobbleRate)), now);
          lfoGain.gain.setValueAtTime(centerCut * 0.72, now);

          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);

          shaper.curve = this.acidDriveCurve;

          const dur = 0.50;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.17, now + 0.015);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          saw.connect(filter);
          sq.connect(sqMix);
          sqMix.connect(filter);
          filter.connect(shaper);
          shaper.connect(env);
          sub.connect(subMix);
          subMix.connect(env);

          connectOut(env, 0.15);

          saw.start(now);
          sq.start(now);
          sub.start(now);
          lfo.start(now);
          const stopAt = now + dur + 0.02;
          saw.stop(stopAt);
          sq.stop(stopAt);
          sub.stop(stopAt);
          lfo.stop(stopAt);
          break;
        }

        case 'fm_slap_bass': {
          const bassF = this._toBassRegister(freq, 220, 48);
          const carrier = this.ctx.createOscillator();
          const mod = this.ctx.createOscillator();
          const modGain = this.ctx.createGain();
          const env = this.ctx.createGain();

          carrier.type = 'sine';
          carrier.frequency.setValueAtTime(bassF, now);

          mod.type = 'sine';
          mod.frequency.setValueAtTime(bassF * 2.0, now);

          modGain.gain.setValueAtTime(bassF * 4.5 * cutMod, now);
          modGain.gain.exponentialRampToValueAtTime(bassF * 0.35, now + 0.09);

          const dur = 0.42;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.22, now + 0.005);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          mod.connect(modGain);
          modGain.connect(carrier.frequency);
          carrier.connect(env);
          connectOut(env, 0.25);

          mod.start(now);
          carrier.start(now);
          mod.stop(now + dur + 0.02);
          carrier.stop(now + dur + 0.02);
          break;
        }

        case 'dub_chord': {
          const factor = voices[0] > 2200 ? 0.5 : 1.0;
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(6.5, now);
          const peakCut = Math.min(4800, 2100 * cutMod);
          filter.frequency.setValueAtTime(220, now);
          filter.frequency.exponentialRampToValueAtTime(peakCut, now + 0.022);
          filter.frequency.exponentialRampToValueAtTime(280 * cutMod, now + 0.32);

          const dur = 0.40;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(isMultiVoice ? 0.12 : 0.19, now + 0.012);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          voices.forEach((vf, idx) => {
            const osc = this.ctx.createOscillator();
            osc.type = idx === 0 ? 'sawtooth' : 'square';
            osc.frequency.setValueAtTime(vf * factor, now);
            osc.detune.setValueAtTime((idx - 1) * 6, now);
            osc.connect(filter);
            osc.start(now);
            osc.stop(now + dur + 0.02);
          });

          filter.connect(env);
          connectOut(env, 1.45);
          break;
        }

        case 'dub_pad': {
          const factor = voices[0] > 2200 ? 0.5 : 1.0;
          const filter = this.ctx.createBiquadFilter();
          const lfo = this.ctx.createOscillator();
          const lfoGain = this.ctx.createGain();
          const env = this.ctx.createGain();

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(3.8, now);
          const centerCut = Math.min(2800, Math.max(240, 680 * cutMod));
          filter.frequency.setValueAtTime(centerCut * 0.55, now);
          filter.frequency.linearRampToValueAtTime(centerCut * 1.35, now + 0.45);
          filter.frequency.exponentialRampToValueAtTime(centerCut * 0.45, now + 1.45);

          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(3.2, now);
          lfoGain.gain.setValueAtTime(centerCut * 0.25, now);
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);

          const dur = 1.5;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(isMultiVoice ? 0.08 : 0.13, now + 0.16);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          voices.forEach((vf, idx) => {
            const osc = this.ctx.createOscillator();
            osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
            osc.frequency.setValueAtTime(vf * factor, now);
            osc.detune.setValueAtTime((idx - 1) * 9, now);
            osc.connect(filter);
            osc.start(now);
            osc.stop(now + dur + 0.03);
          });

          const subOsc = this.ctx.createOscillator();
          subOsc.type = 'sine';
          subOsc.frequency.setValueAtTime(voices[0] * factor * 0.5, now);
          subOsc.connect(filter);
          subOsc.start(now);
          subOsc.stop(now + dur + 0.03);

          lfo.start(now);
          lfo.stop(now + dur + 0.03);

          filter.connect(env);
          connectOut(env, 1.25, 1.6);
          break;
        }

        case 'super_pluck': {
          const osc1 = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          osc1.type = 'sawtooth';
          osc2.type = 'square';
          osc1.frequency.setValueAtTime(freq, now);
          osc2.frequency.setValueAtTime(freq * 2, now);
          osc2.detune.setValueAtTime(4, now);

          const g2 = this.ctx.createGain();
          g2.gain.setValueAtTime(0.35, now);

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(2.5, now);
          filter.frequency.setValueAtTime(Math.min(7000, freq * 9 * cutMod), now);
          filter.frequency.exponentialRampToValueAtTime(
            Math.max(180, freq * 1.2),
            now + 0.24
          );

          const dur = 0.46;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.14, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          osc1.connect(filter);
          osc2.connect(g2);
          g2.connect(filter);
          filter.connect(env);
          connectOut(env, 0.9);

          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + dur + 0.02);
          osc2.stop(now + dur + 0.02);
          break;
        }

        case 'fm_bell': {
          const carrier = this.ctx.createOscillator();
          const modulator = this.ctx.createOscillator();
          const modGain = this.ctx.createGain();
          const env = this.ctx.createGain();

          carrier.type = 'sine';
          carrier.frequency.setValueAtTime(freq, now);

          modulator.type = 'sine';
          modulator.frequency.setValueAtTime(freq * 2.0, now);

          modGain.gain.setValueAtTime(freq * 1.35 * cutMod, now);
          modGain.gain.exponentialRampToValueAtTime(freq * 0.08, now + 0.28);

          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.14, now + 0.008);
          env.gain.exponentialRampToValueAtTime(0.0008, now + 0.62);

          modulator.connect(modGain);
          modGain.connect(carrier.frequency);
          carrier.connect(env);
          connectOut(env, 0.75);

          modulator.start(now);
          carrier.start(now);
          modulator.stop(now + 0.65);
          carrier.stop(now + 0.65);

          this._playSparkleOvertone(
            freq * 2,
            now + 0.035,
            0.024 * cutMod * volume,
            0.22,
            'triangle'
          );
          break;
        }

        case 'chip_pulse': {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          osc.type = 'square';
          osc.frequency.setValueAtTime(freq, now);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(Math.min(9000, 3800 * cutMod), now);

          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.085, now + 0.006);
          env.gain.exponentialRampToValueAtTime(0.025, now + 0.12);
          env.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

          osc.connect(filter);
          filter.connect(env);
          connectOut(env, 0.6);
          osc.start(now);
          osc.stop(now + 0.44);

          this._playSparkleOvertone(
            freq * 2,
            now + 0.045,
            0.03 * volume,
            0.16,
            'square'
          );
          break;
        }

        case 'crystal_harp': {
          const osc = this.ctx.createOscillator();
          const env = this.ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);

          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.16, now + 0.006);
          env.gain.exponentialRampToValueAtTime(0.0008, now + 0.72);

          osc.connect(env);
          connectOut(env, 0.85);
          osc.start(now);
          osc.stop(now + 0.75);

          this._playSparkleOvertone(
            freq * 2,
            now + 0.02,
            0.03 * cutMod * volume,
            0.3,
            'sine'
          );
          break;
        }

        case 'hoover_rave': {
          const baseF = this._toMidRegister(freq);
          const filter = this.ctx.createBiquadFilter();
          const shaper = this.ctx.createWaveShaper();
          const env = this.ctx.createGain();

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(3.2, now);
          filter.frequency.setValueAtTime(Math.min(7200, baseF * 10 * cutMod), now);
          filter.frequency.exponentialRampToValueAtTime(
            Math.max(280, baseF * 2.8 * cutMod),
            now + 0.52
          );
          shaper.curve = this.warmDriveCurve;

          const dur = 0.56;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.16, now + 0.018);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          [-18, 0, 18].forEach((cents, idx) => {
            const osc = this.ctx.createOscillator();
            osc.type = idx === 1 ? 'square' : 'sawtooth';
            const mult = idx === 1 ? 0.5 : 1.0;
            osc.frequency.setValueAtTime(baseF * mult * 0.78, now);
            osc.frequency.exponentialRampToValueAtTime(baseF * mult * 1.07, now + 0.075);
            osc.frequency.exponentialRampToValueAtTime(baseF * mult, now + 0.21);
            osc.detune.setValueAtTime(cents, now);
            osc.connect(filter);
            osc.start(now);
            osc.stop(now + dur + 0.02);
          });

          filter.connect(shaper);
          shaper.connect(env);
          connectOut(env, 0.85, dur);
          break;
        }

        case 'sync_lead': {
          const baseF = this._toMidRegister(freq);
          const saw = this.ctx.createOscillator();
          const syncOsc = this.ctx.createOscillator();
          const bp = this.ctx.createBiquadFilter();
          const shaper = this.ctx.createWaveShaper();
          const env = this.ctx.createGain();

          saw.type = 'sawtooth';
          saw.frequency.setValueAtTime(baseF, now);

          syncOsc.type = 'sawtooth';
          syncOsc.frequency.setValueAtTime(Math.min(7500, baseF * 4.2 * cutMod), now);
          syncOsc.frequency.exponentialRampToValueAtTime(baseF * 1.98, now + 0.22);

          bp.type = 'lowpass';
          bp.Q.setValueAtTime(5.5, now);
          bp.frequency.setValueAtTime(Math.min(8000, baseF * 9.5 * cutMod), now);
          bp.frequency.exponentialRampToValueAtTime(
            Math.max(350, baseF * 2.5 * cutMod),
            now + 0.35
          );
          shaper.curve = this.acidDriveCurve;

          const dur = 0.48;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.14, now + 0.006);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          saw.connect(bp);
          syncOsc.connect(bp);
          bp.connect(shaper);
          shaper.connect(env);
          connectOut(env, 0.75, dur);

          saw.start(now);
          syncOsc.start(now);
          saw.stop(now + dur + 0.02);
          syncOsc.stop(now + dur + 0.02);
          break;
        }

        case 'kawaii_whistle': {
          const osc = this.ctx.createOscillator();
          const tri = this.ctx.createOscillator();
          const vib = this.ctx.createOscillator();
          const vibGain = this.ctx.createGain();
          const env = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * 0.93, now);
          osc.frequency.exponentialRampToValueAtTime(freq, now + 0.032);

          tri.type = 'triangle';
          tri.frequency.setValueAtTime(freq * 2, now);
          const triMix = this.ctx.createGain();
          triMix.gain.setValueAtTime(0.12 * cutMod, now);

          vib.type = 'sine';
          vib.frequency.setValueAtTime(6.2, now);
          vibGain.gain.setValueAtTime(0.001, now);
          vibGain.gain.linearRampToValueAtTime(freq * 0.016, now + 0.14);
          vib.connect(vibGain);
          vibGain.connect(osc.frequency);

          const dur = 0.62;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.18, now + 0.02);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          osc.connect(env);
          tri.connect(triMix);
          triMix.connect(env);
          connectOut(env, 0.85, dur);

          osc.start(now);
          tri.start(now);
          vib.start(now);
          const stopAt = now + dur + 0.02;
          osc.stop(stopAt);
          tri.stop(stopAt);
          vib.stop(stopAt);
          break;
        }

        case 'solina_strings': {
          const factor = voices[0] > 1800 ? 0.5 : 1.0;
          const filter = this.ctx.createBiquadFilter();
          const hp = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          hp.type = 'highpass';
          hp.frequency.setValueAtTime(140, now);

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(1.8, now);
          filter.frequency.setValueAtTime(Math.min(6200, 2600 * cutMod), now);

          const dur = 1.18;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(isMultiVoice ? 0.095 : 0.14, now + 0.09);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          voices.forEach((vf) => {
            [-11, 11].forEach((cents) => {
              const osc = this.ctx.createOscillator();
              osc.type = 'sawtooth';
              osc.frequency.setValueAtTime(vf * factor, now);
              osc.detune.setValueAtTime(cents, now);
              osc.connect(hp);
              osc.start(now);
              osc.stop(now + dur + 0.03);
            });
          });

          hp.connect(filter);
          filter.connect(env);
          connectOut(env, 1.05, dur);
          break;
        }

        case 'choir_pad': {
          const factor = voices[0] > 1600 ? 0.5 : 1.0;
          const f1 = this.ctx.createBiquadFilter();
          const f2 = this.ctx.createBiquadFilter();
          const bedLp = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          f1.type = 'bandpass';
          f1.frequency.setValueAtTime(760 * Math.min(1.4, cutMod), now);
          f1.Q.setValueAtTime(4.2, now);

          f2.type = 'bandpass';
          f2.frequency.setValueAtTime(1220 * Math.min(1.5, cutMod), now);
          f2.Q.setValueAtTime(4.8, now);

          bedLp.type = 'lowpass';
          bedLp.frequency.setValueAtTime(620 * cutMod, now);
          const bedGain = this.ctx.createGain();
          bedGain.gain.setValueAtTime(0.45, now);

          const dur = 1.18;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(isMultiVoice ? 0.14 : 0.21, now + 0.11);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          voices.forEach((vf, idx) => {
            const saw = this.ctx.createOscillator();
            saw.type = 'sawtooth';
            saw.frequency.setValueAtTime(vf * factor, now);
            saw.detune.setValueAtTime((idx - 1) * 8, now);
            saw.connect(f1);
            saw.connect(f2);
            saw.connect(bedLp);
            saw.start(now);
            saw.stop(now + dur + 0.03);
          });

          f1.connect(env);
          f2.connect(env);
          bedLp.connect(bedGain);
          bedGain.connect(env);
          connectOut(env, 1.15, dur);
          break;
        }

        case 'donk_bass': {
          const bassF = this._toBassRegister(freq);
          const carrier = this.ctx.createOscillator();
          const mod = this.ctx.createOscillator();
          const modGain = this.ctx.createGain();
          const env = this.ctx.createGain();

          carrier.type = 'sine';
          carrier.frequency.setValueAtTime(bassF * 1.12, now);
          carrier.frequency.exponentialRampToValueAtTime(bassF, now + 0.018);

          mod.type = 'sine';
          mod.frequency.setValueAtTime(bassF * 3.0, now);

          modGain.gain.setValueAtTime(bassF * 5.8 * cutMod, now);
          modGain.gain.exponentialRampToValueAtTime(bassF * 0.08, now + 0.11);

          const dur = 0.38;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.25, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          mod.connect(modGain);
          modGain.connect(carrier.frequency);
          carrier.connect(env);
          connectOut(env, 0.25, dur);

          mod.start(now);
          carrier.start(now);
          mod.stop(now + dur + 0.02);
          carrier.stop(now + dur + 0.02);
          break;
        }

        case 'moog_funk': {
          const bassF = this._toBassRegister(freq);
          const osc1 = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          const sub = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const shaper = this.ctx.createWaveShaper();
          const env = this.ctx.createGain();

          osc1.type = 'sawtooth';
          osc1.frequency.setValueAtTime(bassF, now);
          osc2.type = 'sawtooth';
          osc2.frequency.setValueAtTime(bassF, now);
          osc2.detune.setValueAtTime(8, now);
          sub.type = 'square';
          sub.frequency.setValueAtTime(bassF * 0.5, now);
          const subG = this.ctx.createGain();
          subG.gain.setValueAtTime(0.42, now);

          filter.type = 'lowpass';
          filter.Q.setValueAtTime(6.8, now);
          filter.frequency.setValueAtTime(Math.min(4800, bassF * 11 * cutMod), now);
          filter.frequency.exponentialRampToValueAtTime(
            Math.max(120, bassF * 1.9 * cutMod),
            now + 0.17
          );
          shaper.curve = this.warmDriveCurve;

          const dur = 0.48;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.20, now + 0.005);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          osc1.connect(filter);
          osc2.connect(filter);
          sub.connect(subG);
          subG.connect(filter);
          filter.connect(shaper);
          shaper.connect(env);
          connectOut(env, 0.22, dur);

          osc1.start(now);
          osc2.start(now);
          sub.start(now);
          const stopAt = now + dur + 0.02;
          osc1.stop(stopAt);
          osc2.stop(stopAt);
          sub.stop(stopAt);
          break;
        }

        case 'sub_pluck': {
          const bassF = this._toBassRegister(freq);
          const body = this.ctx.createOscillator();
          const wood = this.ctx.createOscillator();
          const woodEnv = this.ctx.createGain();
          const env = this.ctx.createGain();

          body.type = 'sine';
          body.frequency.setValueAtTime(bassF * 1.85, now);
          body.frequency.exponentialRampToValueAtTime(bassF, now + 0.026);

          wood.type = 'triangle';
          wood.frequency.setValueAtTime(bassF * 2.92, now);
          woodEnv.gain.setValueAtTime(0.16 * cutMod, now);
          woodEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

          const dur = 0.42;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.26, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          body.connect(env);
          wood.connect(woodEnv);
          woodEnv.connect(env);
          connectOut(env, 0.28, dur);

          body.start(now);
          wood.start(now);
          body.stop(now + dur + 0.02);
          wood.stop(now + 0.08);
          break;
        }

        case 'clavinet_funk': {
          const midF = this._toMidRegister(freq);
          const saw = this.ctx.createOscillator();
          const sq = this.ctx.createOscillator();
          const hp = this.ctx.createBiquadFilter();
          const lp = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          saw.type = 'sawtooth';
          saw.frequency.setValueAtTime(midF, now);
          sq.type = 'square';
          sq.frequency.setValueAtTime(midF * 2, now);
          const sqG = this.ctx.createGain();
          sqG.gain.setValueAtTime(0.32, now);

          hp.type = 'highpass';
          hp.frequency.setValueAtTime(Math.max(220, midF * 0.9), now);

          lp.type = 'lowpass';
          lp.Q.setValueAtTime(4.5, now);
          lp.frequency.setValueAtTime(Math.min(7500, midF * 12 * cutMod), now);
          lp.frequency.exponentialRampToValueAtTime(
            Math.max(450, midF * 2.8 * cutMod),
            now + 0.16
          );

          const dur = 0.38;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.18, now + 0.003);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          saw.connect(hp);
          sq.connect(sqG);
          sqG.connect(hp);
          hp.connect(lp);
          lp.connect(env);
          this._triggerTransientClick(now, 3600 * cutMod, 2.5, 0.11, env);
          connectOut(env, 0.48, dur);

          saw.start(now);
          sq.start(now);
          saw.stop(now + dur + 0.02);
          sq.stop(now + dur + 0.02);
          break;
        }

        case 'music_box': {
          const fundamental = this.ctx.createOscillator();
          const tine = this.ctx.createOscillator();
          const tineEnv = this.ctx.createGain();
          const env = this.ctx.createGain();

          fundamental.type = 'sine';
          fundamental.frequency.setValueAtTime(freq, now);

          tine.type = 'sine';
          tine.frequency.setValueAtTime(Math.min(9500, freq * 5.38), now);
          tineEnv.gain.setValueAtTime(0.09 * cutMod, now);
          tineEnv.gain.exponentialRampToValueAtTime(0.0005, now + 0.045);

          const dur = 0.72;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.19, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          fundamental.connect(env);
          tine.connect(tineEnv);
          tineEnv.connect(env);
          connectOut(env, 0.90, dur);

          fundamental.start(now);
          tine.start(now);
          fundamental.stop(now + dur + 0.02);
          tine.stop(now + 0.06);
          break;
        }

        case 'gameboy_arp': {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          osc.type = 'square';
          const arpMults = [1.0, 1.4983, 2.0, 1.4983, 1.0, 2.0, 1.4983, 1.0];
          const stepSec = 0.048;
          for (let i = 0; i < arpMults.length; i++) {
            osc.frequency.setValueAtTime(
              Math.min(7200, freq * arpMults[i]),
              now + i * stepSec
            );
          }

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(Math.min(6800, freq * 6.5 * cutMod), now);

          const dur = 0.48;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.14, now + 0.005);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          osc.connect(filter);
          filter.connect(env);
          connectOut(env, 0.62, dur);

          osc.start(now);
          osc.stop(now + dur + 0.02);
          break;
        }

        case 'nes_triangle': {
          const tri = this.ctx.createOscillator();
          const sub = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          tri.type = 'triangle';
          tri.frequency.setValueAtTime(freq, now);

          sub.type = 'sine';
          sub.frequency.setValueAtTime(freq * 2, now);
          const subG = this.ctx.createGain();
          subG.gain.setValueAtTime(0.16 * cutMod, now);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(Math.min(5400, freq * 4.5 * cutMod), now);

          const dur = 0.56;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.24, now + 0.008);
          env.gain.exponentialRampToValueAtTime(0.001, now + dur);

          tri.connect(filter);
          sub.connect(subG);
          subG.connect(filter);
          filter.connect(env);
          connectOut(env, 0.55, dur);

          tri.start(now);
          sub.start(now);
          tri.stop(now + dur + 0.02);
          sub.stop(now + dur + 0.02);
          break;
        }

        case 'coin_blip': {
          const sq = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          sq.type = 'square';
          sq.frequency.setValueAtTime(freq, now);
          sq.frequency.setValueAtTime(Math.min(7200, freq * 1.4983), now + 0.052);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(Math.min(7600, freq * 7.2 * cutMod), now);

          const dur = 0.36;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.14, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          sq.connect(filter);
          filter.connect(env);
          connectOut(env, 0.72, dur);

          sq.start(now);
          sq.stop(now + dur + 0.02);
          break;
        }

        case 'snes_ocarina': {
          const sine = this.ctx.createOscillator();
          const tri = this.ctx.createOscillator();
          const vib = this.ctx.createOscillator();
          const vibG = this.ctx.createGain();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          sine.type = 'sine';
          sine.frequency.setValueAtTime(freq * 0.96, now);
          sine.frequency.exponentialRampToValueAtTime(freq, now + 0.028);

          tri.type = 'triangle';
          tri.frequency.setValueAtTime(freq * 2, now);
          const triG = this.ctx.createGain();
          triG.gain.setValueAtTime(0.11 * cutMod, now);

          vib.type = 'sine';
          vib.frequency.setValueAtTime(5.4, now);
          vibG.gain.setValueAtTime(0.001, now);
          vibG.gain.linearRampToValueAtTime(freq * 0.012, now + 0.16);
          vib.connect(vibG);
          vibG.connect(sine.frequency);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(Math.min(4600, freq * 4.2 * cutMod), now);

          const dur = 0.72;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.20, now + 0.032);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          sine.connect(filter);
          tri.connect(triG);
          triG.connect(filter);
          filter.connect(env);
          this._triggerTransientClick(now, Math.min(4800, freq * 3.5), 2.2, 0.055, env);
          connectOut(env, 1.05, dur);

          sine.start(now);
          tri.start(now);
          vib.start(now);
          const stopAt = now + dur + 0.02;
          sine.stop(stopAt);
          tri.stop(stopAt);
          vib.stop(stopAt);
          break;
        }

        case 'kawaii_meow': {
          const saw = this.ctx.createOscillator();
          const f1 = this.ctx.createBiquadFilter();
          const f2 = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          saw.type = 'sawtooth';
          saw.frequency.setValueAtTime(freq * 0.86, now);
          saw.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.065);
          saw.frequency.exponentialRampToValueAtTime(freq, now + 0.18);

          f1.type = 'bandpass';
          f1.Q.setValueAtTime(4.0, now);
          f1.frequency.setValueAtTime(Math.min(3400, 720 * cutMod), now);
          f1.frequency.exponentialRampToValueAtTime(Math.min(4200, 1180 * cutMod), now + 0.11);

          f2.type = 'bandpass';
          f2.Q.setValueAtTime(4.5, now);
          f2.frequency.setValueAtTime(Math.min(4600, 1450 * cutMod), now);
          f2.frequency.exponentialRampToValueAtTime(Math.min(5400, 2150 * cutMod), now + 0.11);

          const dur = 0.56;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.22, now + 0.018);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          saw.connect(f1);
          saw.connect(f2);
          f1.connect(env);
          f2.connect(env);
          connectOut(env, 0.82, dur);

          saw.start(now);
          saw.stop(now + dur + 0.02);
          break;
        }

        case 'kalimba_toy': {
          const body = this.ctx.createOscillator();
          const tine = this.ctx.createOscillator();
          const tineEnv = this.ctx.createGain();
          const clickLp = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          body.type = 'sine';
          body.frequency.setValueAtTime(freq, now);

          tine.type = 'triangle';
          tine.frequency.setValueAtTime(Math.min(8200, freq * 3.98), now);
          tineEnv.gain.setValueAtTime(0.11 * cutMod, now);
          tineEnv.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);

          clickLp.type = 'lowpass';
          clickLp.frequency.setValueAtTime(Math.min(6200, freq * 5.2 * cutMod), now);

          const dur = 0.68;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.22, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          body.connect(clickLp);
          tine.connect(tineEnv);
          tineEnv.connect(clickLp);
          clickLp.connect(env);
          connectOut(env, 0.86, dur);

          body.start(now);
          tine.start(now);
          body.stop(now + dur + 0.02);
          tine.stop(now + 0.07);
          break;
        }

        case 'gba_chiptune': {
          const carrier = this.ctx.createOscillator();
          const mod = this.ctx.createOscillator();
          const modG = this.ctx.createGain();
          const lp = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          carrier.type = 'square';
          carrier.frequency.setValueAtTime(freq, now);

          mod.type = 'sine';
          mod.frequency.setValueAtTime(freq * 2.0, now);
          modG.gain.setValueAtTime(freq * 2.6 * cutMod, now);
          modG.gain.exponentialRampToValueAtTime(freq * 0.25, now + 0.14);

          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(Math.min(7200, freq * 5.8 * cutMod), now);

          const dur = 0.52;
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.14, now + 0.006);
          env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          mod.connect(modG);
          modG.connect(carrier.frequency);
          carrier.connect(lp);
          lp.connect(env);
          connectOut(env, 0.65, dur);

          mod.start(now);
          carrier.start(now);
          const stopAt = now + dur + 0.02;
          mod.stop(stopAt);
          carrier.stop(stopAt);
          break;
        }

        default: {
          [-6, 6].forEach((cents) => {
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const env = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now);
            osc.detune.setValueAtTime(cents, now);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(6500, freq * 3.8 * cutMod), now);
            filter.frequency.exponentialRampToValueAtTime(
              Math.max(200, freq * 1.2 * cutMod),
              now + 0.85
            );

            env.gain.setValueAtTime(0.001, now);
            env.gain.linearRampToValueAtTime(0.06, now + 0.05);
            env.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);

            osc.connect(filter);
            filter.connect(env);
            connectOut(env, 1.0);
            osc.start(now);
            osc.stop(now + 0.98);
          });
          break;
        }
      }
    }

    _playSparkleOvertone(freq, startTime, peakGain, duration, waveType) {
      if (freq > 8000 || peakGain <= 0.001 || !this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = waveType;
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.0005, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }

    playScalePreview(scaleNotes) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx || this.ctx.state !== 'running' || !scaleNotes || !scaleNotes.length) return;

      const count = Math.min(4, scaleNotes.length);
      for (let i = 0; i < count; i++) {
        const note = scaleNotes[i];
        setTimeout(() => {
          if (this.enabled && this.ctx) {
            this._playSparkleOvertone(note.freq, this.ctx.currentTime, 0.04, 0.14, 'triangle');
          }
        }, i * 55);
      }
    }
  }

  NS.RetroAudio = RetroAudio;
})();
