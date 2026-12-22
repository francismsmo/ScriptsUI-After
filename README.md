# Mesmo Tools — painel ScriptUI para After Effects

Um painel só (`MesmoTools.jsx`) com tudo o que eu uso no dia a dia para acelerar o After Effects.

**Versão atual: v3.00-Alfa** (versão de teste, para o After Effects 2024 a 2027 / 27.0; a estável é a v2.20) — o número aparece no cabeçalho do painel. Veja o que mudou em cada versão no [CHANGELOG](CHANGELOG.md).

> **English:** `MesmoTools_EN.jsx` is the same panel with the whole interface in English. Install it the same way. See [English version](#english-version) below.

O painel tem 5 abas principais, e cada uma mostra **todas as suas ferramentas ao mesmo tempo**:

- **Animação** = Curvas + Explode + Font Randomizer
- **Camadas** = Criar + Anchor Point · Extract · Align + Batidas
- **Comps** = Ajustes + Duplicar + 3D / Blur
- **Efeitos** = Linha Central + Rastreio + Física (só Windows)
- **Expressões** (lista: escolha, selecione as camadas e aplique)

Com o painel largo, as ferramentas ficam lado a lado em colunas; estreito, ficam empilhadas. O botão **⇆** ao lado das abas troca entre *Auto*, *Lado a lado* e *Empilhado*. Clicar no cabeçalho de uma ferramenta recolhe ou expande ela, e o painel lembra o que ficou recolhido.

A barra de rolagem à direita deixa você diminuir o painel o quanto quiser e ainda alcançar todos os botões. O cabeçalho e as abas ficam fixos no topo; a barra só fica ativa quando o conteúdo não cabe.

As cores ficam todas em `THEME`, no começo do arquivo (o destaque padrão é lilás).

| Ferramenta | O que faz |
|---|---|
| **Curvas** | Biblioteca de curvas de velocidade num dropdown (favoritas no topo, depois por categoria) e três modos: **Clássico** (easy ease com influência ajustável), **Valor** e **Velocidade** (editor ao vivo): escolher uma curva, arrastar as alças ou digitar os valores já muda as keyframes selecionadas na timeline. Salve, favorite, exclua e resete suas curvas. Botão **BOUNCE** (Elástico ou Quique) coloca bounce na propriedade selecionada, com sliders de ajuste. |
| **Criar** | Uma linha de ícones para criar Texto, Adjustment Layer, Null, Sólido (com seletor de cor), Shape, Câmera e Luz na comp aberta, logo acima da camada selecionada. **Null na Position:** selecione uma ou mais camadas (não precisa abrir a Position) e ele cria um único null que controla a Position de todas. O nome segue `NomeDaCamada-position-null`. |
| **Anchor Point** | Grade 3×3: move o Anchor Point para uma quina, borda ou o centro das camadas selecionadas sem tirá-las do lugar. |
| **Align** | Alinha as camadas selecionadas na seleção ou na composição (esquerda, centro, direita, topo, meio, base) e distribui 3 ou mais camadas com o mesmo espaço, como o painel Align do After. Animações de Position são deslocadas inteiras. |
| **Extract** | Separa cada grupo de uma shape layer em uma camada própria, na mesma posição e ordem. Fills e strokes soltos no topo vão junto em cada peça. Pode centralizar o anchor de cada peça e apagar ou só esconder a original. |
| **Batidas** | Analisa o áudio da camada selecionada e cria um marcador em cada batida. Tem ajuste de sensibilidade, intervalo mínimo entre marcadores, opção de apagar os marcadores antigos e de numerar. |
| **Ajustes** | Muda em lote resolução (com trava de proporção), frame rate, duração e renderer 3D das comps selecionadas no Project. |
| **Duplicar** | Duplica comps "a fundo": as precomps internas também viram cópias independentes. Sufixo/prefixo, buscar e trocar no nome e atualização de expressões. Organiza tudo numa pasta própria, com as precomps numa subpasta `PRECOMPS_<sufixo>`. |
| **Explode** | Divide camadas de texto em letras, palavras, linhas, palavra específica ou regex, mantendo a posição visual de cada peça. |
| **Font Randomizer** | Troca a fonte das camadas de texto selecionadas a cada X frames, com fontes sorteadas entre as instaladas. A letra mantém a altura em pixels e o centro da original. Tem loop até o fim da camada, volta à fonte original e um Limpar que desfaz tudo. Só texto de clique (texto em caixa é pulado). |
| **Linha Central** | Acha a linha central de um desenho (imagem, texto ou shape) no frame atual e cria uma shape layer com um path por traço, animada com Trim Paths. |
| **Rastreio** | Segue regiões de um vídeo por cor ou movimento e desenha caixas, marcadores, ligações, grade e textos em camadas editáveis, com presets. |
| **Física** | Abre a janela Mesmo Fisica: física 2D com prévia ao vivo, gravada em keyframes numa cópia da comp. |
| **Expressões** | Lista com 18 atalhos (delay, wiggle, texto, contadores, caixa reativa, 3D…). Escolha um, selecione as camadas e clique em **APLICAR**: o painel acha a propriedade certa e cria o que faltar (Slider Control, animator de texto, retângulo, 3D). Caixa reativa: selecione o texto e a shape. Encadear texto: selecione os textos na ordem. Com o **+** você adiciona as suas (nome, onde vai e o código); a lixeira exclui. |
| **3D / Blur** | Botões de ícone Ligar/Desligar para o switch 3D ou o **Motion Blur** em todas as camadas possíveis das comps selecionadas (ou da comp aberta), opcionalmente entrando nas precomps e em camadas bloqueadas. O Motion Blur também liga a chave da própria comp, para o blur aparecer no preview e no render. Câmeras, luzes, nulls e camadas só de áudio são ignoradas no blur. |

## Instalação

### Jeito fácil: instalador

Baixe o zip da versão (ou a pasta do repositório) e deixe o instalador na mesma pasta que `MesmoTools.jsx` e `MesmoTools_EN.jsx`.

- **Dentro do After (Windows e Mac, recomendado):** *File > Scripts > Run Script File…* e escolha `Instalar Mesmo Tools.jsx`.
  - Instala na versão do After que está aberta e deixa você escolher Português, English ou os dois.
  - Liga sozinho *Allow Scripts to Write Files and Access Network*. Se o After não deixar, ele abre a tela de preferências para você marcar.
  - Se a pasta do programa estiver protegida, instala na pasta de scripts do seu usuário, que o After também lê (não precisa de administrador).
- **Windows, por fora do After:** dois cliques em `Instalar Mesmo Tools - Windows.bat`. Pede administrador e instala em todas as versões do After em `C:\Program Files\Adobe`.
- **Mac, por fora do After:** dois cliques em `Instalar Mesmo Tools - Mac.command` (se o macOS bloquear: botão direito > Abrir). Pode pedir a senha do Mac.

Depois, reinicie o After Effects e abra em **Window → MesmoTools.jsx**. Todos os instaladores apagam o `CompManager_Mesmo.jsx` antigo.

No Windows, os instaladores também copiam a janela do Física (`cep/com.mesmo.fisica`) para `%APPDATA%\Adobe\CEP\extensions` e ligam o modo de desenvolvedor do CEP (`PlayerDebugMode`), porque a janela não é assinada pela Adobe. Para tirar só a janela, use `Desinstalar janela do Fisica.bat`.

### Jeito manual

1. Copie `MesmoTools.jsx` para a pasta de painéis do After Effects:
   - **Windows:** `C:\Program Files\Adobe\Adobe After Effects <versão>\Support Files\Scripts\ScriptUI Panels\`
   - **macOS:** `/Applications/Adobe After Effects <versão>/Scripts/ScriptUI Panels/`
2. Se você tinha o `CompManager_Mesmo.jsx` instalado, apague ele da pasta (ele foi substituído).
3. Reinicie o After Effects e abra pelo menu **Window → MesmoTools.jsx**.
4. Para salvar curvas e expressões, ative **Preferências → Scripting & Expressions → Allow Scripts to Write Files and Access Network**.

### After Effects 27.0 (2027)

Funciona igual. O After 27 só roda em Windows 11 (24H2 ou mais novo) e em Mac com Apple Silicon (macOS 15 ou mais novo); em Mac Intel, continue no After 26.x, onde o painel também funciona.

### Gerar o zip para distribuir

```
python3 tools/build_deteccao.py   # só se mudou algo em tools/deteccao/ (C# e PowerShell)
python3 tools/build_en.py         # atualiza a versão em inglês
python3 tools/build_release.py    # cria dist/MesmoTools-v<versão>.zip
```

## Curvas de velocidade

As curvas são guardadas como **cubic-bezier** (`x1, y1, x2, y2`), o mesmo formato do CSS e do [cubic-bezier.com](https://cubic-bezier.com). Dá para colar valores de lá direto no campo *Bezier*.

- **Selecione as keyframes** (duas ou mais vizinhas, em uma ou várias propriedades) e mexa no editor: a timeline atualiza na hora. Com uma keyframe só, a curva vai no trecho até a próxima.
- **Dropdown:** escolher uma curva já aplica.
- **Alças:** arraste para ajustar ao vivo; segurando Shift, a alça só anda no eixo em que você arrastou mais (só para os lados ou só para cima/baixo). Se o mouse sair do editor, a alça é solta ali.
- **Modos Clássico / Valor / Velocidade** (seletor com ícones acima do editor). *Valor* e *Velocidade*: *Valor* mostra a curva bezier; *Velocidade* mostra o speed graph, como no Graph Editor do After. Nele, cada alça é a influência (para os lados) e a velocidade da keyframe (para cima e para baixo). A linha tracejada é a velocidade média do trecho (1×).
- **★ / Salvar / Excluir / Resetar** (ícones ao lado do dropdown): guarda a curva do editor com nome e categoria, marca como favorita (vai pro topo do dropdown), apaga, ou volta para a curva padrão (0.333, 0, 0.667, 1) aplicando nas keys.
- **Clássico:** troca o gráfico por três sliders: o easy ease do After com a influência ajustável, keyframe por keyframe (velocidade 0, como o F9).
  - **<** Entrada: influência do lado que chega em cada keyframe.
  - **>** Saída: influência do lado que sai.
  - **×** Ambos: mesma influência nos dois lados (ajusta os outros dois sliders junto).
  - O slider aplica ao vivo enquanto você arrasta; o campo aceita de 0,1 a 100; o botão da direita de cada linha reaplica nas keys selecionadas.
- **Bounce:** selecione a propriedade (Scale, Position, Rotation, Opacity, efeitos…) e clique em **BOUNCE**. *Elástico* passa do ponto e balança até parar; *Quique* bate no valor da keyframe e volta, como uma bola. A expressão cria os sliders na camada (amplitude, frequência e decaimento, ou elasticidade, duração do primeiro quique em frames e número de quiques). Precisa de 2 keys com movimento. A lixeira ao lado tira o bounce.
- **Aplicar ao vivo:** desmarque se quiser só desenhar a curva sem mexer nas keys.
- Cada atualização entra no Undo; enquanto você arrasta, o After registra alguns passos por segundo.

Funciona em qualquer propriedade que aceite ease: posição, escala, rotação, opacidade, cor, parâmetros de efeito e também **paths de máscara e de shape**. Para paths, a velocidade média do trecho é lida do próprio After. Só ficam de fora as que o After deixa apenas em Hold, como Source Text.
Em **Position** com caminho espacial, curvas que passam do limite (tipo *Back*) não ultrapassam o ponto final. Para esse efeito, use **Separate Dimensions**.

## Camadas: detalhes

- **Null na Position** funciona só com a Position. Basta selecionar as camadas (ou a própria Position, se preferir).
  - **1 camada:** o null nasce exatamente no ponto da camada. Se a Position tiver keyframes, eles vão para o null (com os eases) e a camada passa a seguir o null.
  - **Várias camadas:** cria um único null no centro delas (nome `PrimeiraCamada+N-position-null`). Cada camada mantém a própria animação e soma o movimento do null, então mover o null move todas juntas.
  - Funciona com ou sem parent, em 2D e 3D, e com as dimensões da Position separadas.
- **Anchor Point** usa o tamanho da camada no tempo atual. A compensação da posição considera escala e rotação; em camadas 3D com rotação em X/Y ou Orientation, o resultado pode deslocar um pouco.
- **Batidas** usa o comando *Convert Audio to Keyframes* do próprio After para ler o volume, encontra os picos e depois apaga a camada temporária. Sensibilidade baixa pega só as batidas fortes; alta pega também as fracas. O intervalo mínimo evita marcadores grudados.

## Efeitos: detalhes

- **Linha Central** e **Rastreio** salvam quadros em PNG na pasta temporária e chamam o PowerShell do Windows, que compila e roda o código C# embutido no painel. Nada usa a internet. PC de empresa pode bloquear o PowerShell.
- **Linha Central** lê um frame só. Três ou mais linhas emboladas, serifas e letras muito grossas pedem retoque. No máximo 300 traços.
- **Rastreio** usa a área de trabalho da comp. O modo Movimento é para câmera parada; pessoas encostadas viram uma caixa só. Até 30 caixas e 3000 quadros. Não mude o final ` dados` do nome da camada de dados.
- **Física** é só 2D. A gravação sai em uma cópia da comp e não acompanha mudanças feitas depois.

## Duplicar com pastas

Com **Organizar na pasta** e **Separar as precomps** ligados, duplicar a comp `Executar` com sufixo `_v02` gera:

```
📁 v02
   Executar_v02
   📁 PRECOMPS_v02
      (todas as precomps usadas dentro de Executar_v02)
```

- Deixando o nome da pasta vazio, ele usa o sufixo sem o `_` (`_v02` → `v02`).
- A pasta é criada ao lado da comp original.
- Com mais de uma cópia, cada uma ganha sua pasta numerada (`v02 1`, `v02 2`…).
- A linha "Resultado" mostra como vai ficar antes de duplicar, e o painel lembra suas escolhas.

## Dicas

- **Duração** aceita timecode (`0:00:10:00`), segundos (`10s`) ou frames (`250f`).
- **Explode** funciona melhor no After Effects 24.3+, que preserva estilos por caractere. Texto justificado e vertical não são suportados.
- Outros scripts e o KBar podem chamar `explodeMesmo({split: "words", deleteOriginal: true})` depois que o painel foi aberto uma vez.
- Todas as ações entram num único Undo (Ctrl+Z desfaz a operação inteira).
- O painel lembra a última aba aberta, a disposição escolhida e as ferramentas recolhidas.

Os arquivos salvos ficam em `Folder.userData/MesmoTools/` (no Windows, `%APPDATA%\MesmoTools\`).

## Pasta `legacy/`

Versões avulsas antigas, mantidas só como referência. Tudo o que elas fazem já está no Mesmo Tools.

## English version

`MesmoTools_EN.jsx` is generated from the Portuguese file, so both always have the same features:

```
python3 tools/build_en.py          # rebuilds MesmoTools_EN.jsx
```

- Always edit `MesmoTools.jsx`, then run `tools/build_en.py`. The UI translations live in the `TR` table inside that script; it fails and lists any Portuguese text left untranslated.
- Both versions share the same saved curves, favorite expressions and settings.
- Code comments inside the file stay in Portuguese; everything shown in After Effects is in English.

## Prévia no navegador (para desenvolvimento)

`tools/preview/` roda o mesmo `MesmoTools.jsx` no navegador, com o ScriptUI e um projeto do After simulados, para ver o layout e clicar sem abrir o After:

```
python3 tools/preview/build_preview.py      # gera tools/preview/MesmoTools_preview.html
```

É uma aproximação: tamanhos e fontes podem diferir um pouco, e as ações rodam num projeto de mentira.
