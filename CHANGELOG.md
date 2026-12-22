# Mesmo Tools — histórico de versões

A versão aparece no canto do cabeçalho do painel (ex.: `v3.00-Alfa`). Cada alteração sobe o número: 2.13 → 2.14 → 2.15...
A versão em inglês (`MesmoTools_EN.jsx`) tem sempre o mesmo número da portuguesa.

## v3.00-Alfa — 22/12/2026
Versão de teste. A estável continua sendo a v2.20. As ferramentas novas funcionam só no Windows; o resto do painel continua funcionando no Mac.

- **Nova aba Efeitos:**
  - **Linha Central:** acha a linha central de uma imagem, texto ou shape e cria uma shape layer com um path por traço, já animada com Trim Paths. Dá para reordenar, inverter, juntar e excluir traços.
  - **Rastreio:** segue regiões de um vídeo por cor ou movimento e desenha caixas, marcadores, ligações, grade e textos em camadas editáveis. Tem 7 presets prontos e os que você salvar.
  - **Física:** botão que abre a janela Mesmo Fisica (física 2D com prévia ao vivo). A janela está só em português.
  - Os painéis avulsos *Mesmo Linha Central*, *Mesmo Rastreio* e *Mesmo Física* continuam funcionando, e um edita as camadas criadas pelo outro.
- **Instaladores do Windows** também copiam a janela do Física e ligam o modo de desenvolvedor das extensões da Adobe (CEP), porque a janela não é assinada.
- **Correções:** o After lê escolhas encadeadas sem parênteses (`a ? b : c ? d : e`) em outra ordem. Isso podia:
  - desenhar errado os ícones do **Align** e do **Distribute**;
  - mandar uma expressão para a propriedade errada na aba **Expressões** (por exemplo, a de Position ir para Rotation);
  - trocar os textos do modo **Clássico** das Curvas (entrada, saída, ambos);
  - recarregar errado os presets salvos no **Rastreio** (o painel avulso v1.00 ainda tem esse erro).

## v2.20 — 22/12/2026
- **Font Randomizer** (aba Animação, junto de Curvas e Explode): selecione camadas de texto e clique em **RANDOMIZE FONT**. A fonte troca a cada X frames, a partir do início da camada.
  - Toda fonte fica com a **mesma altura em pixels** da original, e o centro da letra não sai do lugar (expressão no Anchor Point; Position animada continua funcionando).
  - Ajustes: frames por variação, número de variações, **Loop até o fim** da camada e **Voltar à original**.
  - Clicar de novo faz outro sorteio. A lixeira (Limpar) devolve a fonte, o tamanho e o Anchor Point originais; também desfaz camadas feitas com o script avulso `Font Randomizer.jsx`.
  - Só texto de clique: texto em caixa, camadas bloqueadas e Source Text com expressão são pulados, com aviso.
  - No After 2024 ou mais novo sorteia entre todas as fontes instaladas, sem as de símbolo e as que não têm os caracteres do texto. Em versões anteriores usa uma lista de fontes comuns do Windows.
- Com três ferramentas na aba Animação, o modo *Auto* só as põe lado a lado com o painel mais largo. Para forçar, use o botão ⇆.

## v2.19 — 15/12/2026
- **Bounce** (aba Animação, embaixo do editor de curvas): selecione a propriedade (Scale, Position, Rotation, Opacity, parâmetro de efeito…) e clique em **BOUNCE**. Funciona em várias propriedades e camadas de uma vez.
  - **Elástico:** depois de cada keyframe a propriedade passa do ponto e balança até parar. Sliders na camada: *Bounce Amplitude*, *Bounce Frequência* e *Bounce Decaimento*.
  - **Quique:** bate no valor da keyframe e quica de volta, como uma bola, sem passar do ponto. Sliders: *Quique Elasticidade* (quanto sobra a cada quique), *Quique Duração* (frames do primeiro quique) e *Quique Máximo* (número de quiques).
  - O bounce usa a velocidade que chega na keyframe: precisa de pelo menos 2 keys com movimento.
  - A lixeira ao lado tira o bounce das propriedades selecionadas (só as expressões criadas por esse botão; os sliders ficam).

## v2.18 — 09/11/2026
- **After Effects 27.0 (2027):** revisado para a versão nova. A Adobe não mudou nada no ExtendScript/ScriptUI que o painel usa, então tudo continua igual. Dois ajustes de segurança:
  - avisos longos (listas de erros) agora são encurtados, porque no After 27 para Windows o `alert()` pode cortar mensagens grandes no meio;
  - **Batidas** acha o comando *Convert Audio to Keyframes* também com o After em espanhol, francês, alemão e italiano.
- **Instalador** (pasta `instalador/`):
  - `Instalar Mesmo Tools.jsx`: rode dentro do After (*File > Scripts > Run Script File*). Instala na versão aberta, escolhe o idioma, liga a permissão de gravar arquivos e, se a pasta do programa estiver bloqueada, instala na pasta de scripts do usuário.
  - `Instalar Mesmo Tools - Windows.bat` e `Instalar Mesmo Tools - Mac.command`: dois cliques, instala em todas as versões do After encontradas (pede administrador/senha).
  - Os dois apagam o `CompManager_Mesmo.jsx` antigo.
- `tools/build_release.py` gera o zip pronto para distribuir (painel PT e EN + instaladores + LEIA-ME).

## v2.17 — 28/10/2026
- **Align** (Camadas, embaixo do Anchor Point), igual ao painel Align do After:
  - "Alinhar em": **Seleção** ou **Composição** (com uma camada só, alinha na comp);
  - 6 botões de alinhar: esquerda, centro horizontal, direita, topo, centro vertical, base;
  - 6 botões de distribuir (3 ou mais camadas): topo, centro vertical, base, esquerda, centro horizontal, direita.
  - Usa o retângulo visível da camada (com escala, rotação e parent). Se a Position tem keyframes, a animação inteira é deslocada junto. Câmeras, luzes e camadas bloqueadas ficam de fora.
- **Curvas:**
  - botão **Resetar** ao lado do dropdown: volta a curva para 0.333, 0, 0.667, 1 e aplica nas keyframes selecionadas (no modo Clássico, volta a influência para 33,33%);
  - **Shift trava o eixo** ao arrastar uma alça: arrastando para os lados mexe só na horizontal, para cima/baixo só na vertical (vale para Valor e Velocidade). O Shift não arredonda mais os valores.
- **Expressões:** botão **+** para adicionar uma expressão sua (nome, onde ela vai e o código; se uma propriedade com expressão estiver selecionada, o código já vem preenchido) e lixeira para excluir. As suas ficam no topo da lista, em ★ Minhas, e também aplicam direto nas camadas selecionadas quando você escolhe Position, Scale, Rotation, Opacity, Anchor Point ou Source Text.

## v2.16 — 28/10/2026
- **Expressões em lista:** todos os atalhos numa lista só, separados por categoria. Escolha um, selecione as camadas e clique em **APLICAR** (ou dê dois cliques na lista).
- Não precisa abrir a propriedade: o painel acha onde cada expressão vai (Position, Rotation, Scale, Source Text, Anchor Point, Start do texto, Size do retângulo) e prepara o que faltar:
  - cria os Slider Control que a expressão usa;
  - nos textos, cria o animator de Opacity 0 com o Range Selector;
  - na shape, cria um retângulo se não tiver; os sliders de Largura/Altura já nascem com o tamanho atual;
  - liga o 3D quando a expressão precisa.
- Expressões que citavam camadas por nome agora usam as camadas selecionadas: **Caixa reativa** (selecione o texto e a shape) e **Encadear texto** (selecione 2 ou mais textos, na ordem em que devem animar).
- O tutorial não vai mais para a propriedade; só o código. Saíram o campo de código e os botões de nova/capturar/salvar/excluir. Expressões que você já tinha salvo continuam na lista (★ Minhas) e vão nas propriedades selecionadas.
- Pequena dica de uma linha embaixo da lista dizendo onde a expressão vai.

## v2.15 — 28/10/2026
- **Volta a aba Expressões**, em versão compacta:
  - dropdown de categoria + dropdown de expressão (no lugar da lista grande);
  - uma linha com "Aplicar em" e "Precisa de" (a descrição completa aparece ao passar o mouse);
  - campo de código menor;
  - Nova, Capturar, Salvar e Excluir em ícones; "Criar controles" e APLICAR na mesma linha.
- Os 18 atalhos com tutorial e as suas favoritas (★ Minhas) voltam como estavam.

## v2.14 — 28/10/2026
- **Interface mais compacta:** botões, dropdowns, campos e checkboxes mais baixos e com menos espaço entre eles; cabeçalho e abas mais justos.
- **Curvas:** o Clássico virou um modo ao lado do gráfico: **Clássico | Valor | Velocidade**, com ícones. Favoritar, salvar e excluir viraram ícones ao lado do dropdown.
- **Explode:** "Dividir" e "Opções" lado a lado.
- **Camadas:** Anchor Point e Extract juntos num bloco só, lado a lado. Criar virou uma linha de ícones (Texto, Adjustment, Null, Sólido, Shape, Câmera, Luz; o nome aparece ao passar o mouse). Batidas mais compacta.
- **3D / Blur:** opções numa linha só e botões de ícone Ligar/Desligar para 3D e Motion Blur.
- **Saiu:** o botão "Ler 1ª Comp" (e a aba Expressões, que voltou compacta na v2.15).

## v2.13 — 26/10/2026
- **Curvas > Clássico:** easy ease do After com influência ajustável, por keyframe (velocidade 0, como o F9).
  - **<** Entrada, **>** Saída e **×** Ambos, cada um com slider (0,1 a 100), campo numérico e botão de aplicar.
  - Aplica ao vivo enquanto arrasta o slider; o lado que você não mexe fica como estava.

## v2.12 — 21/10/2026
- **Curvas:** arrastar ficou mais leve. Cada trecho é preparado uma vez no clique, e no arraste só o ease é reaplicado (e só quando a curva muda).
- **Curvas:** passa a funcionar em paths de máscara e de shape e em outros parâmetros que aceitam ease. A velocidade média é lida do próprio After.
- Trechos encadeados (3 keys seguidas) não se sobrescrevem mais.

## v2.11 — 19/10/2026
- **Criar > Texto:** a primeira camada não vira mais "Texto 2".
- Mensagem de status corrigida na versão em inglês ("comps updated").
- Se algum botão der erro, o painel mostra a mensagem exata e a linha, em vez de não fazer nada.

## v2.10 — 19/10/2026
- **Versão em inglês:** `MesmoTools_EN.jsx`, gerada a partir da portuguesa por `tools/build_en.py`.
- **Null na Position:** só Position; basta selecionar as camadas. Com várias camadas, cria um único null que move todas.

## v2.09 — 16/10/2026
- **Novo painel Camadas:** Criar (Texto, Adjustment, Null, Sólido, Shape, Câmera, Luz), Null no atributo, Anchor Point 3×3, Extract de grupos de shape e marcadores nas Batidas do áudio.

## v2.08 — 16/10/2026
- **Curvas:** modo Velocidade (speed graph) no editor.
- Arrastar a alça para fora do editor solta o clique (não fica mais "preso").
- Campos de texto acompanham a largura do painel.
- Desempenho: recolher/expandir e trocar de aba recalculam só a aba aberta.

## v2.07 — 15/10/2026
- Barra de rolagem: o painel pode ficar pequeno e o conteúdo rola.

## v2.06 — 15/10/2026
- **Curvas:** biblioteca em dropdown e editor que aplica ao vivo; saíram Aplicar, Capturar, Importar/Exportar e Restaurar.

## v2.05 — 15/10/2026
- Cada aba mostra todas as suas ferramentas ao mesmo tempo (lado a lado ou empilhadas, botão ⇆), com cabeçalhos que recolhem/expandem.

## v2.04 — 15/10/2026
- Visual lilás, abas agrupadas, miniaturas de curva quadradas e menores.

## v2.03 — 15/10/2026
- **3D / Blur:** liga/desliga Motion Blur em todas as camadas possíveis (e a chave da comp).

## v2.02 — 15/10/2026
- Corrige o erro "Illegal use of reserved word" ao abrir o painel.
- **Expressões:** 18 atalhos do repositório After-effects-Expressions, com descrição e tutorial em comentário.

## v2.01 — 15/10/2026
- **Duplicar:** organiza em pasta da cópia + subpasta `PRECOMPS_<sufixo>`.

## v2.0 — 15/10/2026
- Tudo num arquivo só (`MesmoTools.jsx`), visual novo e aba Curvas.

## v1.1 — 15/10/2026
- Correções: timecode em 23,976/29,97/59,94, Duplicar sem precomps repetidas, Explode mais seguro, 3D ignora câmeras/luzes/áudio, aviso de erro de expressão.
