# 🌸🍬🦈🪱 Balinha Board

![HTML5 Canvas](https://img.shields.io/badge/HTML5-Canvas_2D_(Pixel_Buffer)-ff4da6?style=flat-square)
![Web Audio API](https://img.shields.io/badge/Web_Audio_API-38_Synths_%2B_8_Drum_Kits-38ccff?style=flat-square)
![Live Set](https://img.shields.io/badge/Live_Set-4_Presets_Bar--Synced-66ffaa?style=flat-square)
![Zero Dependencies](https://img.shields.io/badge/Depend%C3%AAncias-Zero_(Vanilla_JS)-ffe066?style=flat-square)
![License](https://img.shields.io/badge/Licen%C3%A7a-MIT-ffb3df?style=flat-square)

**Balinha Board** é um radar naval musical retrô em estética **16-bit / 32-bit** combinado com uma **groovebox radial polifônica para Live Sets**, construído **100% em HTML5, CSS3 e JavaScript puro (Vanilla JS)** — sem frameworks, sem etapa de build e sem nenhum arquivo `.mp3`/`.wav` externo (todo som e toda arte pixelada são gerados matematicamente pelo código!).

Ao abrir o aplicativo, um **banner de entrada** apresenta o projeto e desbloqueia o áudio automaticamente no toque de **`▶ ENTRAR`**. À medida que a agulha radial gira pelo visor CRT do radar, cada alvo cruzado dispara notas ou acordes sintetizados na escala escolhida e ganha vida em um dos **4 mundos em pixel-art** acima do radar (cada um com sua própria paleta completa de cores na interface):
- 🌸 **Jardim das Florzinhas (Padrão):** paleta roxa/rosa retrô com florzinhas 16-bit que brotam e balançam ao vento;
- 🍬 **Pote de Balinhas:** paleta pastel suave em torno de *Light Orange* (`#ffd580`) com balinhas em pacotinhos fofos que caem pela boca de um pote de vidro translúcido e se empilham lá dentro;
- 🦈 **Aquário dos Tubarõezinhos:** paleta azul oceânica confortável com tubarõezinhos coloridos que nadam abanando a cauda e soltando bolhas;
- 🪱 **Cantinho das Minhocas:** paleta vermelha/coral pastel confortável com minhoquinhas que brotam de montinhos e rastejam em movimento sanfoninha por um terrário de terra e túneis subterrâneos.

---

## 📑 Índice

1. [Bibliotecas, Tecnologias e APIs Utilizadas](#-bibliotecas-tecnologias-e-apis-utilizadas)
2. [Funcionalidades Principais](#-funcionalidades-principais)
3. [Arquitetura e Funcionamento Interno do Código](#-arquitetura-e-funcionamento-interno-do-código)
4. [Guia de Modificações (Como Customizar e Expandir)](#-guia-de-modificações-como-customizar-e-expandir)
5. [Como Rodar Localmente e Publicar na Web](#-como-rodar-localmente-e-publicar-na-web)
6. [Licença](#-licença)

---

## 🧰 Bibliotecas, Tecnologias e APIs Utilizadas

O projeto foi desenhado deliberadamente com **zero dependências JavaScript externas** (sem React, Vue, Tone.js, PixiJS, Webpack ou Vite). Isso garante carregamento quase instantâneo, compatibilidade direta via `file://` ou qualquer hospedagem estática, e controle fino de memória e CPU em celulares Android e iOS.

### Fontes Tipográficas Externas (único recurso via CDN)
- **Google Fonts:**
  - `Press Start 2P`: títulos de cabeçalho e badges estilo arcade 8/16-bit.
  - `VT323`: mostradores numéricos, botões, notas e seletores inspirados em terminais CRT (com fallback imediato para `Consolas` / `Courier New` caso esteja offline).

### APIs Nativas do Navegador Utilizadas
| API Nativa | Onde é usada | Papel no projeto |
| :--- | :--- | :--- |
| **Web Audio API (`AudioContext`)** | `audio.js` | Síntese subtrativa, FM, formantes vocais, *wave-shaping*, filtros *Biquad* (`lowpass`, `highpass`, `bandpass`) e bus de *Dub Tape Echo* sincronizado ao BPM. |
| **`OfflineAudioContext`** | `audio.js` | **Sample Baking assíncrono em fila:** pré-renderiza em segundo plano os timbres e as peças dos 8 kits de bateria em `AudioBuffer` (`24 kHz` no mobile / `44.1–48 kHz` no PC), reduzindo dezenas de osciladores simultâneos a `1` único `AudioBufferSourceNode` por nota. |
| **Canvas 2D + `ImageData` (`Uint32Array`)** | `radar.js`, `sprites.js` | Renderização direta de pixels `256×256` (radar) e `256×56` (pote/jardim/aquário) com `imageSmoothingEnabled = false`, tabelas trigonométricas pré-calculadas (LUTs), dithering **Bayer 4×4** e cache offscreen de sprites. |
| **`requestAnimationFrame`** | `radar.js` | Loop unificado em `60 Hz` alinhado ao VSync da tela, dirigindo tanto a física visual quanto a janela de pré-agendamento de áudio (*Lookahead Scheduler*). |
| **`IntersectionObserver`** | `radar.js` | Pausa automaticamente o desenho dos canvases quando o usuário rola a tela para baixo no celular, mantendo o áudio 100% ativo sem gastar GPU. |
| **`Blob` + `FileReader` + `showSaveFilePicker` + `navigator.share`** | `radar.js` | Modal de salvamento com renomeação e escolha de pasta/destino no PC (*File System Access API*) e no celular (*Web Share API Level 2* / *Salvar em Arquivos*), além de importação via seletor ou *Drag & Drop*. |
| **`MediaStreamDestination` + `MediaRecorder` + `WakeLock`** | `audio.js`, `radar.js` | Gravação interna limpa de áudio ao vivo (`⏺ REC` → `.m4a` / `.webm` / `.ogg` até 5 min, zero microfone) mantendo a tela do celular acesa e abrindo o modal para renomear e escolher onde salvar ao finalizar. |
| **`localStorage` + `TextEncoder` / Base64URL (`?s=`)** | `radar.js` | Auto-save automático no navegador a cada edição e geração síncrona de links compactados por dicionário (`v2`) na URL (`?s=...`, retrocompatível com `#set=...`). |

---

## ✨ Funcionalidades Principais

### 🎛️ Live Set com 4 Presets Sincronizados & Persistência Completa
- **4 Quadradinhos de Cena (`#1`, `#2`, `#3`, `#4`):** cada preset armazena de forma independente os **4 Synths completos** + a **Drum Machine completa** (totalizando até **16 pistas de synth + 4 baterias** por projeto).
- **Virada Sincronizada no Fim do Compasso:** ao clicar em outro quadradinho durante a reprodução:
  - Os controles da interface mudam na hora para você inspecionar ou editar o preset clicado;
  - O preset atual (`● NO AR`) **continua tocando até a Drum Machine dele fechar o compasso atual** (`½x`, `1x` ou `2x`), enquanto o novo pisca em **`⏳ NA FILA`**;
  - No exato tempo 1 do compasso seguinte, o novo preset entra cravado em fase (já pré-agendado pelo *lookahead*).
- **Fluxo Rápido de `COPIAR PRESET`:** estando em um preset (ex.: `#1`), clique em **`COPIAR PRESET`** e depois clique no preset de origem (ex.: `#2`) para puxar todo o conteúdo do `#2` para dentro do `#1` sem sair dele.
- **Deck Superior em 2 Blocos Uniformes:**
  - **Bloco 1 (Controle & Limpeza):** **`SOM`**, **`PAUSAR`**, **`REINICIAR`**, **`LIMPAR TUDO`** e **`FÁBRICA`** (com proteção em **2 toques** contra esbarrões em `LIMPAR TUDO` e `FÁBRICA`).
  - **Bloco 2 (Estúdio & Projeto):** **`⏺ REC`**, **`SALVAR`**, **`CARREGAR`** e **`LINK`**.
  - **`⏺ REC` (Gravador de Áudio Nativo):** pausa o som atual, limpa caudas de eco, pré-aquece os 4 presets, faz a contagem regressiva **`3... 2... 1...`** no tempo do BPM (sem gravar os bipes!), dispara a gravação limpa direto do barramento mestre a partir do início no Preset selecionado (com `Wake Lock` para a tela do celular não apagar) e, ao clicar em **`⏹`** (ou atingir **5 minutos**), abre a janela para **renomear o arquivo** e **escolher onde salvar** (`.m4a`/`.webm`/`.ogg`) tanto no PC quanto no celular;
  - **`SALVAR`:** abre a janela de salvamento para **renomear** o `.json` e **escolher a pasta** (`showSaveFilePicker` no PC, *Salvar em Arquivos* / folha de compartilhamento no iOS e Android, ou download direto);
  - **`CARREGAR` + Drag & Drop:** restaura qualquer `.json` salvo via seletor de arquivo ou soltando o arquivo na janela;
  - **`LINK`:** compacta todo o Live Set em um token `v2` por dicionário (~55% mais curto) em `?s=...` (mantendo leitura de `#set=...` e conjuntos antigos de 3 synths) e copia sincronamente com feedback imediato no botão (`✓ COPIADO!`).

### 🎹 4 Synths Simultâneos, 38 Timbres, Envelope (ADSR + Gate) & LFO
- **Controles Individuais por Synth (`SYNTH 1`, `SYNTH 2`, `SYNTH 3`, `SYNTH 4`):**
  - Liga/Desliga (`ON`/`OFF`), **Deslocamento de Oitava (`-2..+2`)** em relação à oitava inicial global e 3 sub-abas organizadas:
    - **`EFEITOS`:** seletor **`Low Pass` / `High Pass`** + sliders de **VOLUME**, **FILTRO** e **ECO**.
    - **`ENVELOPE`:** sliders dedicados de **ATTACK**, **DECAY**, **SUSTAIN**, **RELEASE** e **GATE (Duração da Nota)** por Synth.
    - **`LFO`:** 1 oscilador LFO nativo por Synth com **Onda (`SINE`, `TRI`, `SAW`, `SQR`)**, **Frequência (`0.1–16 Hz`)**, **Translação / Fase (`0°–345°`)**, **Intensidade (`0%–100%`)** e **Matriz de Destinos** para escolher aplicar o LFO em **`FILTRO`**, **`VOLUME`**, **`PITCH`**, **`ECO`**, **`ATTACK`**, **`DECAY`**, **`SUSTAIN`**, **`RELEASE`** e/ou **`GATE`**.
- **38 Timbres divididos em 4 famílias:**
  - *House, Club & Rave (90s):* Piano House M1, Piano Italo, Órgão M1 / UKG, Rhodes Deep House, Clavinet Funky, Pizzicato Club 90s, SuperSaw Anthem, Hoover Rave (Alpha Juno), Sync Lead (Electro/Daft), Brass French House, Marimba / Steel Drum.
  - *Acid & Baixos Pesados:* Acid TB-303 (Saw), Acid 303 Hollow (Square), Donk Bass (UK Bassline FM), Moog Funk Bass, Sub Pluck (Deep/Afro House), Sub Bass 808, Reese Bass, Wobble Bass (LFO), Baixo FM Slap.
  - *Dub, Cordas & Pads Espaciais:* Dub Techno Stab, Pad de Dub Profundo, Strings 90s (Solina), Choir / Vox Pad (32-Bit Ahh), Pad Sideral 32-Bit.
  - *Kawaii, Consoles 16-Bit & Cristais:* Whistle Kawaii (Glide), Caixinha de Música / Celesta, Sino FM 16-Bit, Chiptune Pulse (NES/GB), Pluck Koto / SNES, Harpa Cristal, Arpejo Game Boy (8-Bit), Flauta / Baixo NES (Tri), Moeda / Power-Up (Arcade), Ocarina RPG (SNES), Toy Synth Kawaii (Miau), Kalimba / Toy Piano Doce, Lead GBA / Mega Drive FM.

### 🎼 BPM Híbrido, Escala Global, Notas Fixas por Passo, Acordes & Compassos Flexíveis
- **Batidas por Minuto (`15` a `240 BPM` — Slider + Teclado):** ajuste contínuo em slider ampliado para telas touch ou digite o valor exato de BPM diretamente pelo teclado (ambos sincronizados na mesma faixa de `15` a `240 BPM`).
- **Escala Global (`C1` até `C6`):** escolha a tônica (`C` a `B`), a escala (*Pentatônica Menor/Maior*, *Menor Natural*, *Maior*, *Dórica*, *Frígia*, *Lídia*, *Blues*, *Árabe*, *Hirajoshi*, *In Sen*, *Tons Inteiros*, *Maj7*, *Cromática* ou *Contínua Livre*), a **Oitava Inicial (`X1..X5`)** e quantas **Oitavas Acima (`+1..+5`, teto em `C6`)**. O centro do radar é sempre o grave e a borda o agudo.
- **20 Presets no Seletor de Padrão Rítmico:**
  - **8 Melodias & Progressões Prontas (`★`):** já preenchem automaticamente as notas fixas e acordes nos passos (adaptando os graus para qualquer escala escolhida!);
  - **12 Padrões Rítmicos (`AUTO`):** definem o ritmo e deixam as alturas a cargo do **Arpejo** (*Sorteio na Escala*, *Onda*, *Arpejo Subindo*, *Arpejo Descendo*).
- **Edição Passo a Passo por Toques Sucessivos (Mobile & PC) + Pincel de Notas:**
  - **1º toque** no passo = **`● NOTA ÚNICA`** → **2º toque** = **`◆ ACORDE`** (tríade diatônica com *open voicing* automático abaixo de `C3`) → **3º toque** = **apaga** (além dos botões `● NOTA ÚNICA` / `◆ ACORDE` para plantar acordes já no 1º toque e atalho no botão direito no PC).
- **Divisão (`4 | 8 | 16 | 32`) × Tamanho (`½x | 1x | 2x`):** alterar o tamanho do compasso não acelera nem espreme o pulso — ele reduz pela metade ou **adiciona novas linhas abaixo** mantendo a velocidade exata.

### 🥁 Drum Machine de 8 Máquinas, 14 Levadas e Mixer de 6 Canais
- **8 Kits Sintetizados:** `Roland TR-909`, `Roland TR-808`, `Kawaii Candy / Toy Kit`, `LinnDrum / Synthwave 80s`, `Jungle / Amen Breakkit`, `Lo-Fi Vinyl / Chillhop`, `Baile Funk / Tamborzão` e `16-Bit Arcade (SNES)`.
- **Mixer Individual por Peça (`0%` a `140%`):** sliders dedicados para `KICK`, `SNARE`, `CLAP`, `C-HAT`, `O-HAT` e `RIM` dentro de cada preset de Live Set, permitindo mutar ou destacar peças ao vivo.
- **14 Levadas Prontas + Modo `Seguir Synth 1` + Edição Manual por Toques:** **1º toque** = batida normal (`●`) → **2º toque** = acento + **Eco Dub** (`◆`) → **3º toque** = apaga (também acessível com clique direito no PC).

---

## 🧠 Arquitetura e Funcionamento Interno do Código

O projeto é dividido em **5 arquivos principais**, compartilhando um único namespace global `window.PinkRadar` (sem necessidade de ES Modules, o que permite abrir `index.html` direto do disco sem erro de CORS):

```text
radar/
├── index.html     # Estrutura semântica do console, barra I/O, visores Canvas e painéis
├── style.css      # 4 paletas completas (Flores, Balinhas, Tubarões, Minhocas) e layout responsivo
├── sprites.js     # Paletas, matrizes pixel-art (flores, balinhas, tubarões, minhocas) e cache GPU
├── audio.js       # Sintetizador Web Audio (38 timbres, 8 drum kits, baking offline, ADSR, LFO, LP/HP, Echo)
├── radar.js       # Engine principal: loop 60Hz, LUTs do radar, Live Set, lookahead e persistência
└── favicon.svg    # Ícone em pixel-art para a aba do navegador
```

### 1. `sprites.js` — Matrizes Pixel-Art, Bayer 4×4 e Cache Offscreen
- Cada sprite (balinhas em pacotinhos `16×11`, florzinhas `13×13`, tubarõezinhos `16×11` e estágios iniciais `9×9`) é declarada como um array legível de strings onde cada caractere representa um token de cor:
  - `.` = transparente | `O` = contorno escuro | `1, 2, 3` = sombras/luzes principais (`P1..P3`) | `c, C` = detalhes secundários (`C1, C2`) | `g, G` = folhas/detalhes (`L1, L2`) | `B` = bochecha kawaii | `E` = olhinho | `W` = brilho branco especular.
- **Otimização Crítica (`getCachedSpriteCanvas` / `getCachedSharkCanvas`):** em vez de executar mais de 120 chamadas `fillRect(1x1)` por sprite a cada frame, a primeira vez que uma combinação `(template, paleta, flipX, escala)` aparece com visibilidade cheia (`>= 0.99`), `sprites.js` desenha a sprite em um mini `<canvas>` em memória e guarda num `Map`. Nos frames seguintes, cada item custa apenas **1 única chamada `ctx.drawImage(...)`** acelerada por GPU. Quando um item antigo está sumindo (`state === 'fading'`), entra em cena a matriz **Bayer 4×4** dissolvendo os pixels de forma ordenada estilo Mega Drive / Saturn.

### 2. `audio.js` — Síntese Web Audio + Fila de *Sample Baking* + Filtro DJ
- **Desbloqueio iOS / Android (`init` & `unlockOnGesture`):** no Safari/iOS, o `AudioContext` precisa ser criado/resumido e alimentado com um buffer silencioso de 1 amostra dentro do próprio evento de toque, além de desativar `navigator.audioSession.type = 'playback'` quando disponível para ignorar a chave física de silencioso do iPhone. No mobile, o contexto usa `latencyHint: 'balanced'` para evitar *underruns* (engasgos do AAudio em aparelhos intermediários).
- **Fila Sequencial de Baking (`_enqueueBakeJob`):** sintetizar acordes complexos como o *Piano M1* ou *Choir Pad* em tempo real exigiria dezenas de osciladores e filtros simultâneos. Para deixar o celular leve, `audio.js` renderiza notas de referência (`E2, A3, C5` em `24 kHz` no mobile; `C2, C3, C4, C5` no desktop) em `OfflineAudioContext` **uma por vez em fila** (sem travar a thread principal!). Na hora de tocar (`playNoteBloom`), basta disparar **1 `AudioBufferSourceNode`** ajustando `playbackRate = freqAlvo / freqRef`.
- **Oitava e Filtro `LP/HP` em Tempo Real (`_routeSynthVoice`):**
  - `octaveShift` (`-2..+2`) multiplica a frequência final por $2^{\text{octaveShift}}$ (abrindo automaticamente a 3ª e a 5ª dos acordes caso a fundamental desça abaixo de `130 Hz`, evitando embolar o subgrave).
  - Em modo `highpass`, o synth usa o banco brilhante pré-renderizado e aplica 1 filtro `BiquadFilterNode` (`highpass`, `Q = 2.0`) na saída da voz, varrendo exponencialmente de `~40 Hz` até `~4.2 kHz` conforme o slider `FILTRO (HP)`. Em `lowpass`, valores abaixo de `100%` aplicam um corte suave até `180 Hz`.

### 3. `radar.js` — Pipeline Gráfico Inteiro, Lookahead de Áudio e Live Set
- **Visor CRT com Tabelas Pré-Calculadas (`initBaseLookupTables` & `renderBackgroundAndSweep`):**
  - O radar `256×256` manipula diretamente um `Uint32Array` (`this.frameBuffer`) sobre `ImageData`.
  - No boot, cada pixel dentro do círculo do radar tem sua distância ao centro, seu ângulo quantizado em `0..4095` (`ANGLE_QUANT_MASK`) e seu limiar Bayer salvos em *TypedArrays*.
  - A cada frame, o loop interno percorre apenas os pixels internos do círculo (`this.interiorIndices`), faz uma subtração inteira com máscara de bits `(sweepQ - angQ[idx]) & 4095` e consulta `this.trailScaled16LUT` — **zero `Math.atan2` ou `Math.hypot` por frame**! No desktop o Dither Bayer fica sempre ativo; no mobile usa bandas diretas ultra-rápidas.
- **Pote de Vidro em Duas Camadas (`initCandyJarBackdrop` & `renderHabitat`):**
  - Pré-renderiza dois canvases `256×56`: `candyJarBgCanvas` (papel de parede retrô, prateleira e fundo escuro translúcido do pote) e `candyJarFgCanvas` (aro frontal da boca, brilhos especulares curvos e reflexos diagonais semitransparentes). As balinhas são desenhadas **entre** os dois canvases, criando a sensação real de estarem atrás do vidro com custo de apenas 2 `drawImage` por frame.
- **Lookahead Audio Scheduler + Relógio PLL Suavizado (`scheduleUpcomingAudio` & `_getSmoothedAudioNow`):**
  - Em celulares Android (`latencyHint: 'balanced'`), `audioCtx.currentTime` avança em degraus de `~25–35ms` (quantum do callback AAudio). Para evitar qualquer micro-oscilação ao agendar notas, `_getSmoothedAudioNow()` aplica um filtro PLL suave ancorado ao `timestamp` do frame acima do piso do hardware.
  - A cada frame, `scheduleUpcomingAudio()` olha **`200ms` no futuro** (`sMax = sNow + omega * 0.20`), calcula o timestamp contínuo exato e pré-agenda batidas e notas com precisão sub-milissegundo (`< 1ms` de jitter mesmo com quedas de frame), enquanto `audio.js` recicla vozes via `onended` sem criar timers na thread principal!
- **Matemática da Troca de Preset no Fim do Compasso (`requestSceneSwitch` & `commitQueuedSceneSwitch`):**
  - Cada cena em execução tem uma âncora angular `sceneAnchorSwept` (o radiano acumulado exato em que ela começou).
  - Quando o usuário clica em outro preset enquanto toca, calcula-se a duração de 1 compasso da Drum Machine atual (`drumBarSpan = curPlay.drumLoopFactor * 2π`), quantos compassos inteiros já passaram desde `sceneAnchorSwept` e define-se a fronteira exata:
    $$\text{queuedSwitchSwept} = \text{sceneAnchorSwept} + (\text{barsDone} + 1) \cdot \text{drumBarSpan}$$
  - Nos últimos `200ms` antes de `queuedSwitchSwept`, `scheduleUpcomingAudio()` corta o agendamento da cena antiga exatamente em `queuedSwitchSwept` e **já pré-agenda o Passo 1 da nova cena** a partir de `queuedSwitchSwept`, garantindo transição sem engasgo nem sobreposição.

---

## 🛠️ Guia de Modificações (Como Customizar e Expandir)

Abaixo estão receitas diretas para alterar ou expandir qualquer parte do projeto:

### 1. Como adicionar um Novo Timbre de Synth
1. Abra `audio.js` e adicione o item em `NS.TIMBRE_GROUPS` (escolha o grupo desejado):
   ```javascript
   { id: 'meu_lead_novo', name: 'Meu Lead Espacial', defaultEcho: 0.35 },
   ```
2. Em `_getTimbreBakeDuration(timbre)` (ainda em `audio.js`), defina a duração em segundos do sample pré-renderizado (ex.: `0.54` para leads curtos ou `1.20` para pads longos).
3. Dentro do `switch (timbre)` de `_playTimbreEngine(...)`, crie o seu `case 'meu_lead_novo':` conectando o nó final em `connectOut(env, echoMult, dur)`:
   ```javascript
   case 'meu_lead_novo': {
     const osc = this.ctx.createOscillator();
     const env = this.ctx.createGain();
     const dur = 0.50;

     osc.type = 'sawtooth';
     osc.frequency.setValueAtTime(freq, now);

     env.gain.setValueAtTime(0.001, now);
     env.gain.linearRampToValueAtTime(0.18, now + 0.01);
     env.gain.exponentialRampToValueAtTime(0.0008, now + dur);

     osc.connect(env);
     connectOut(env, 0.85, dur);
     osc.start(now);
     osc.stop(now + dur + 0.02);
     break;
   }
   ```
   Pronto! Ele já aparecerá automaticamente no `<select>` dos 3 Synths, funcionará com acordes, oitavas `-2..+2`, filtro `LP/HP`, *sample baking* e salvamento `.json`/URL!

### 2. Como criar uma Nova Melodia Pronta com Notas Fixas
Abra `radar.js` e adicione uma entrada em `RHYTHM_PRESETS`:
- `pattern`: array de 16 posições (`0` = silêncio, `1` = nota única `●`, `2` = acorde `◆`).
- `semitones`: array de 16 posições (`null` nos passos vazios, ou deslocamento em semitons a partir da tônica: `0` = Tônica, `3` = 3ª menor, `4` = 3ª maior, `5` = 4ª, `7` = 5ª, `10` = 7ª, `12` = Oitava acima). O motor aproxima automaticamente cada valor para o grau mais próximo da escala ativa!
```javascript
mel_minha_melodia: {
  group: 'Melodias & Progressões Prontas (Notas Fixas)',
  name: '★ Minha Melodia Custom',
  pattern:   [2, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 2, 0, 1, 0],
  semitones: [0, null, 7, null, 12, null, 5, null, 7, null, 10, null, 3, null, 7, null],
},
```

### 3. Como adicionar uma Nova Levada ou Novo Kit na Drum Machine
- **Nova Levada (Preset de Bateria):**
  1. Em `radar.js`, adicione um objeto de 16 passos para cada peça (`kick`, `snare`, `clap`, `ch`, `oh`, `rim` com valores `0`, `1` ou `2` para acento/eco) dentro de `DRUM_PRESET_PATTERNS`.
  2. Em `index.html`, adicione `<option value="sua_chave">Nome da Levada</option>` dentro de `<select id="select-drum-style">`.
- **Novo Kit de Bateria:**
  1. Em `audio.js`, trate `kit === 'meu_kit'` para `kick`, `snare`, `clap`, `rim` e `ch/oh` dentro de `_renderDrumPieceOnContext(...)`.
  2. Em `radar.js`, adicione `'meu_kit'` no `Set` `validKits` dentro de `_sanitizeAndBuildScenesFromPayload`.
  3. Em `index.html`, adicione `<option value="meu_kit">Meu Kit Custom</option>` em `<select id="select-drum-kit">`.

### 4. Como desenhar Novas Balinhas, Flores ou Tubarões em Pixel-Art
Abra `sprites.js`:
- Para criar novas cores, adicione um objeto em `NS.CANDY_PALETTES`, `NS.FLOWER_PALETTES` ou `NS.SHARK_PALETTES`.
- Para desenhar um novo formato de pacotinho de balinha, adicione uma matriz de `11` linhas com `16` caracteres cada em `NS.CANDY_TEMPLATES` usando os tokens `.O123cCgGBEW` (mantenha todas as linhas da mesma matriz com exatamente a mesma largura).

### 5. Como ajustar Cores da Interface ou Limites de Performance Mobile
- **Cores do console:** edite as variáveis CSS no topo de `style.css` (`:root { --bg-deep, --bg-shell, --pink-neon, --cyan-neon, --mint-bloom, --gold-pixel }`).
- **Limites de entidades:** no topo de `radar.js`, ajuste constantes como `MAX_HABITAT_ITEMS` (padrão `10` itens simultâneos no pote/jardim/aquário), `MAX_RADAR_SPRITES` (`12`) e `FIXED_SPRITE_DURATION` (`1.0` segundo).
- **Anti-cache ao atualizar no servidor:** sempre que subir alterações em `.css` ou `.js` para produção, incremente o sufixo `?v=...` nas 4 tags (`style.css`, `sprites.js`, `audio.js`, `radar.js`) em `index.html` para garantir que celulares e navegadores baixem os arquivos novos imediatamente.

---

## 🚀 Como Rodar Localmente e Publicar na Web

### Rodando no seu Computador
Não é preciso instalar Node.js nem rodar `npm install`:
1. **Modo direto:** dê duplo clique em `index.html` para abrir no navegador.
2. **Servidor local (recomendado para testar links `?s=` e Mobile na rede local):**
   ```bash
   python -m http.server 8080
   ```
   Acesse `http://localhost:8080` no PC (ou `http://<IP-DO-SEU-PC>:8080` no celular conectado ao mesmo Wi-Fi).

> 💡 **Política de Áudio dos Navegadores (iOS / Android / Chrome):** navegadores bloqueiam som automático antes da primeira interação humana. Basta tocar em **`CLIQUE P/ SOM`**, em qualquer quadradinho/nota ou diretamente no visor do radar para liberar o sintetizador. No iPhone, caso não saia som na primeira tentativa, verifique também se a chave lateral de silencioso está desativada.

### Publicando Gratuitamente (Netlify, GitHub Pages, Vercel ou Cloudflare Pages)
O projeto é 100% estático e já inclui `.nojekyll`:
- **Netlify Drop:** arraste a pasta do projeto diretamente em `app.netlify.com/drop`.
- **GitHub Pages:** suba os arquivos para um repositório, vá em **Settings → Pages**, selecione **Deploy from a branch** (`main` / `root`) e salve.
- **Vercel / Cloudflare Pages:** conecte o repositório deixando **Build Command** em branco e **Output Directory** como `.` (raiz).

---

## 📄 Licença

Distribuído sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.
