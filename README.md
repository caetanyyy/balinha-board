# 🌸🦈 Balinha Board

![HTML5 Canvas](https://img.shields.io/badge/HTML5-Canvas_2D-ff4da6?style=flat-square)
![Web Audio API](https://img.shields.io/badge/Web_Audio_API-Sintetizador_Real--Time-38ccff?style=flat-square)
![Zero Dependencies](https://img.shields.io/badge/Depend%C3%AAncias-Zero_(Vanilla_JS)-66ffaa?style=flat-square)
![Estética](https://img.shields.io/badge/Est%C3%A9tica-16--Bit_%2F_CRT_Pink-ffe066?style=flat-square)
![License](https://img.shields.io/badge/Licen%C3%A7a-MIT-ffb3df?style=flat-square)

**Balinha Board** é um radar naval musical retrô (estética **16-bit / 32-bit cor-de-rosa** com dithering Bayer 4×4) combinado com uma **groovebox radial polifônica** feita 100% em HTML, CSS e JavaScript puro — sem bibliotecas externas e sem arquivos de áudio pré-gravados.

À medida que o feixe radial gira pelo radar, cada alvo detectado se transforma em uma **florzinha em bits** (ou em um **tubarãozinho**), dispara notas ou acordes sintetizados em tempo real na escala musical escolhida e passa a habitar o **Jardim** ou **Aquário** no visor superior.

---

## ✨ Funcionalidades

### 📡 Radar Musical & Habitats em Pixel-Art
- **Órbitas de Escala Musical:** a posição radial no radar corresponde à altura da nota, quantizada automaticamente para escalas como *Pentatônica Menor/Maior*, *Menor Natural*, *Dórica*, *Frígia*, *Lídia*, *Blues*, *Hirajoshi*, *Árabe*, entre outras (ou modo de frequência contínua livre).
- **2 Temas Visuais Interativos:**
  - 🌸 **Flores (Jardim das Descobertas):** alvos viram flores pixeladas coloridas que brotam e crescem no jardim acima do radar.
  - 🦈 **Tubarões (Aquário dos Tubarõezinhos):** alvos viram tubarõezinhos em pixel-art que nadam entre algas e bolhas no aquário superior.
  - **Limite FIFO Otimizado:** máximo fixo de `10` flores/tubarões no Jardim/Aquário e `12` sprites simultâneas no radar (com duração fixa de `1.0s`), onde os mais antigos abrem espaço suavemente para os novos.
- **Renderização Retrô Autêntica:** matriz de dithering **Bayer 4×4** em tempo real, scanlines CRT sutis, modo de alvos furtivos e plantio direto de notas clicando no radar.

### 🎹 3 Synths Simultâneos (21 Timbres Web Audio)
- **3 Abas Independentes (`SYNTH 1`, `SYNTH 2`, `SYNTH 3`):** ligue/desligue cada synth individualmente e combine baixos, acordes e leads na mesma escala global.
- **21 Timbres Sintetizados em Tempo Real:**
  - *Clássicos de Pista & House:* House Piano M1, Classic Rhodes, Organ Garage, Chord Stab.
  - *Acid & Analógicos:* Acid TB-303, Hoover Rave, SuperSaw Lead, Synth Brass.
  - *Baixos:* Sub 808, Reese Bass, Acid Bass, FM House Bass, Pluck Bass.
  - *Dub & Atmosféricos:* Dub Chord Delay, Warm Pad, Space Choir, Glass Bell.
  - *Retrô 16-Bit:* Pulse Chiptune, Harp Bit, Kalimba Pixel, Crystal Marimba.
- **Controles por Synth:** Volume, Filtro (`Cutoff`) e mandada de **Eco Dub** estéreo.

### 🎼 Sequenciador por Passo, Acordes Diatônicos & Poisson
- **Tamanho de Compasso Independente:** escolha entre **`4`, `8`, `16` ou `32` passos** separadamente para cada Synth.
- **Seleção de Nota por Posição do Compasso:**
  - Escolha qualquer **nota válida da escala selecionada** para fixar em cada passo do compasso.
  - Alterne cada passo entre **`● NOTA ÚNICA`** e **`◆ ACORDE`** (tríade diatônica de 1º, 3º e 5º graus gerada estritamente dentro da escala ativa).
  - Mantenha passos em **`AUTO`** para delegar a escolha das notas ao seletor **Melodia das Batidas** (*Sorteio na Escala*, *Onda*, *Arpejo Subindo* ou *Arpejo Descendo*), podendo misturar passos fixos e automáticos no mesmo compasso.
- **3 Modos de Geração por Synth:**
  - **Ritmo Fixo:** sequenciador por passos com presets (*House*, *UK Garage 2-Step*, *Acid Line*, *Dub Offbeat*, *Baião*, *Bossa Clave*, *Samba*, *Euclidiano*, etc.).
  - **Aleatório (`X` rad):** alvos surgem segundo um **Processo de Poisson** com taxa média de 1 alvo a cada `X` radianos.
  - **Misto:** combina o padrão rítmico fixo com alvos espontâneos em Poisson.

### 🥁 Drum Machine Integrada (TR-909 / TR-808 / 16-Bit)
- **3 Kits Sintetizados:** *Roland TR-909 (House)*, *Roland TR-808 (Sub/Dub)* e *16-Bit Arcade*.
- **Sequenciador Próprio (`4`, `8`, `16` ou `32` passos):** programe manualmente os 6 canais (`KICK`, `SNARE`, `CLAP`, `C-HAT`, `O-HAT`, `RIM`) com suporte a acento (`◆` com botão direito) ou use presets prontos — incluindo o modo **Seguir Padrão Synth 1 (Auto)**.

---

## 🚀 Como Rodar Localmente

O projeto não exige etapa de build (`npm`, `webpack`, etc.). Você pode executá-lo de duas formas:

1. **Abrindo direto no navegador:**
   Basta dar duplo clique no arquivo `index.html`.
2. **Usando um servidor HTTP local (opcional):**
   ```bash
   # Com Python 3
   python -m http.server 8080
   ```
   Depois acesse `http://localhost:8080` no navegador.

> 💡 **Nota sobre áudio nos navegadores:** por política dos navegadores modernos, o motor da *Web Audio API* inicia no primeiro clique na página (no botão de áudio, em qualquer nota/passo ou diretamente sobre o radar).

---

## 🌐 Como Publicar no GitHub Pages

Como o **Balinha Board** é 100% estático e já inclui `.nojekyll`, publicá-lo gratuitamente no **GitHub Pages** leva menos de 1 minuto:

1. Suba os arquivos deste repositório para o seu GitHub.
2. No repositório no GitHub, acesse **Settings** → **Pages**.
3. Em **Build and deployment** → **Source**, selecione **Deploy from a branch**.
4. Escolha a branch **`main`** e a pasta **`/ (root)`**, depois clique em **Save**.
5. Em alguns instantes seu site estará no ar em `https://<seu-usuario>.github.io/<nome-do-repo>/`.

*(Também funciona instantaneamente arrastando a pasta ou conectando o repositório na **Vercel**, **Netlify** ou **Cloudflare Pages**, sem precisar configurar comando de build).*

---

## 📁 Estrutura do Projeto

| Arquivo | Descrição |
| :--- | :--- |
| `index.html` | Estrutura da interface retrô, visores Canvas e painéis dos Synths e Drum Machine. |
| `style.css` | Estilização 16-bit cor-de-rosa, molduras chanfradas, scanlines CRT e responsividade. |
| `sprites.js` | Paletas, sprites em pixel-art (flores e tubarõezinhos), algoritmos Bresenham/Midpoint e matriz Bayer 4×4. |
| `audio.js` | Motor de síntese polifônica em *Web Audio API* (21 timbres de synth, eco dub e kits TR-909/TR-808/16-Bit). |
| `radar.js` | Loop principal do radar, física do jardim/aquário, escalas musicais, tríades diatônicas e sequenciadores. |
| `favicon.svg` | Ícone vetorial em pixel-art para a aba do navegador. |

---

## 📄 Licença

Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
