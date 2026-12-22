#!/usr/bin/env python3
"""
Gera MesmoTools_EN.jsx (versão em inglês) a partir de MesmoTools.jsx.

Como usar (na raiz do repositório):
    python3 tools/build_en.py

- Só troca textos de interface (strings) que estão na tabela TR, sempre o
  texto inteiro, para não mexer em nomes internos do After (matchNames etc.).
- A biblioteca de expressões é trocada pela versão em inglês de
  tools/i18n/expression_library_en.js.
- No fim, lista strings que parecem ter sobrado em português.

Sempre edite o MesmoTools.jsx (português) e rode este script de novo.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "MesmoTools.jsx")
DST = os.path.join(ROOT, "MesmoTools_EN.jsx")
LIB_EN = os.path.join(ROOT, "tools", "i18n", "expression_library_en.js")

HEADER_EN = '''/*
    MesmoTools_EN.jsx
    MESMO TOOLS - single ScriptUI panel for Adobe After Effects (English).

    GENERATED FILE: edit MesmoTools.jsx (Portuguese) and run
    tools/build_en.py to rebuild this file.
    Same version number as the Portuguese file (see SCRIPT_VERSION and
    CHANGELOG.md).

    Tabs:
    - Animation = Curves + Explode + Font Randomizer (on the same screen)
    - Layers = Create + Anchor Point + Extract + Beats
    - Comps = Settings + Duplicate + 3D / Blur (on the same screen)
    - Effects = Center Line + Tracking + Physics (Windows only)
    - Expressions: ready-made shortcuts + your favorite expressions

    Files saved in Folder.userData/MesmoTools/ (shared with the
    Portuguese version):
    - speed_curves.txt          (curves)
    - expression_favorites.txt  (expressions)
*/

'''

TR = {
    # ---- geral
    "Clique para recolher ou expandir": "Click to collapse or expand",
    "\\n\\nConfira em Preferências > Scripting & Expressions se a opção ": "\\n\\nCheck in Preferences > Scripting & Expressions that ",
    "\\\"Allow Scripts to Write Files and Access Network\\\" está ativada.": "\\\"Allow Scripts to Write Files and Access Network\\\" is enabled.",
    "Error: ": "Error: ",
    "Nenhum projeto aberto.": "No project open.",
    "Abra uma composição primeiro.": "Open a composition first.",
    "Selecione uma ou mais camadas.": "Select one or more layers.",

    # ---- comps / ajustes
    "Duração inválida. Use 0:00:00:00, segundos (10s) ou frames (250f).": "Invalid duration. Use 0:00:00:00, seconds (10s) or frames (250f).",
    "O campo de frames (": "The frames field (",
    ") precisa ser menor que ": ") must be less than ",
    " para ": " for ",
    "A duração precisa ser maior que zero.": "Duration must be greater than zero.",
    "O After Effects limita composições a 3 horas.": "After Effects limits compositions to 3 hours.",
    "Selecione comps no Project.": "Select comps in the Project panel.",
    "Ler 1ª Comp": "Read 1st Comp",
    "Carrega os valores da primeira comp selecionada": "Loads the values of the first selected comp",
    "Resolução": "Resolution",
    "Aplicar Resize": "Apply Resize",
    "Travar proporção": "Lock aspect ratio",
    "Aplicar Frame Rate": "Apply Frame Rate",
    "FPS custom inválido. Use um valor de 4 a 300 com até 2 casas decimais.": "Invalid custom FPS. Use a value from 4 to 300 with up to 2 decimals.",
    "O FPS precisa estar entre 4 e 300.": "FPS must be between 4 and 300.",
    "Duração": "Duration",
    "Aplicar Duração": "Apply Duration",
    "Tempo:": "Time:",
    "ou 10s / 250f": "or 10s / 250f",
    "Timecode H:MM:SS:FF, segundos (10s) ou frames (250f)": "Timecode H:MM:SS:FF, seconds (10s) or frames (250f)",
    "Renderer 3D": "3D Renderer",
    "Aplicar 3D Renderer": "Apply 3D Renderer",
    "APLICAR NAS COMPS SELECIONADAS": "APPLY TO SELECTED COMPS",
    "Nenhuma alteração aplicada ainda.": "No changes applied yet.",
    "Nenhuma composição selecionada.": "No composition selected.",
    " comps selecionadas.": " comps selected.",
    "Selecione pelo menos uma composição no painel Project.": "Select at least one composition in the Project panel.",
    "Valores carregados de: ": "Values loaded from: ",
    "Ative pelo menos uma opção para aplicar.": "Enable at least one option to apply.",
    "W e H precisam ser inteiros entre 4 e 30000 px.": "W and H must be whole numbers between 4 and 30000 px.",
    "O After Effects não aceitou ": "After Effects did not accept ",
    " fps nesta composição.": " fps in this composition.",
    " não está disponível nesta instalação do After Effects.": " is not available in this After Effects installation.",
    " comp atualizada.": " comp updated.",
    " comps atualizadas.": " comps updated.",
    " atualizada(s), ": " updated, ",
    " com erro.": " with errors.",
    "Processo concluído com alguns erros:\\n\\n": "Finished with some errors:\\n\\n",

    # ---- duplicar
    "Nome das cópias": "Copy names",
    "Sufixo": "Suffix",
    "Prefixo": "Prefix",
    "Buscar": "Search",
    "trocar por": "replace with",
    "Opções": "Options",
    "Organizar na pasta": "Organize in folder",
    "Vazio = usa o sufixo sem o \\\"_\\\" (ex.: _v02 vira v02)": "Empty = uses the suffix without the \\\"_\\\" (e.g. _v02 becomes v02)",
    "Separar as precomps numa subpasta PRECOMPS": "Put precomps in a PRECOMPS subfolder",
    "Separar as precomps numa subpasta ": "Put precomps in subfolder ",
    "Atualizar expressões": "Update expressions",
    "Cópias": "Copies",
    "Resultado: ": "Result: ",
    "  (na mesma pasta da original)": "  (same folder as the original)",
    "Resultado:  [": "Result:  [",
    "Cópias:": "Copies:",
    "DUPLICAR SELECIONADAS": "DUPLICATE SELECTED",
    "Selecione uma ou mais comps no Project.": "Select one or more comps in the Project panel.",
    "Selecione pelo menos uma composição no Project.": "Select at least one composition in the Project panel.",
    "Cópias precisa ser um número entre 1 e 999.": "Copies must be a number between 1 and 999.",
    "A seleção não contém composições.": "The selection has no compositions.",
    " comp(s) duplicada(s)": " comp(s) duplicated",
    " em \\\"": " in \\\"",

    # ---- explode
    "Informe uma expressão regular.": "Enter a regular expression.",
    "texto vertical não é suportado.": "vertical text is not supported.",
    "texto justificado não é suportado.": "justified text is not supported.",
    "Abra uma composição e selecione uma ou mais camadas de texto.": "Open a composition and select one or more text layers.",
    "Nenhuma camada de texto selecionada.": "No text layer selected.",
    "' foi ignorada: ": "' was skipped: ",
    "Erro em '": "Error in '",
    "Dividir": "Split",
    "Dividir em:": "Split into:",
    "Letras": "Characters",
    "Palavras": "Words",
    "Linhas": "Lines",
    "Palavra específica": "Specific word",
    "Expressão regular (regex)": "Regular expression (regex)",
    "Valor:": "Value:",
    "Excluir camada original": "Delete original layer",
    "Texto RTL (direita para esquerda)": "RTL text (right to left)",
    "Ordem das layers:": "Layer order:",
    "De cima para baixo": "Top to bottom",
    "De baixo para cima": "Bottom to top",
    "EXPLODIR TEXTO": "EXPLODE TEXT",
    "Selecione uma ou mais camadas de texto.": "Select one or more text layers.",
    "Palavra:": "Word:",
    "Digite a palavra que deseja isolar.": "Type the word you want to isolate.",
    "Digite uma expressão regular.": "Type a regular expression.",
    " layer(s) criada(s)": " layer(s) created",
    " ignorada(s)": " skipped",
    " peça(s) falharam": " piece(s) failed",
    "Algumas peças não puderam ser criadas, então ": "Some pieces could not be created, so ",
    " camada(s) original(is) foram mantidas para você não perder o texto.": " original layer(s) were kept so you don't lose the text.",

    # ---- 3D / blur
    "Comps selecionadas no Project (ou a comp aberta).": "Comps selected in the Project panel (or the open comp).",
    "Se nada estiver selecionado no Project, age na comp que está aberta.": "If nothing is selected in the Project panel, it acts on the open comp.",
    "Processar precomps": "Process precomps",
    "Processar camadas bloqueadas": "Process locked layers",
    "Camadas 3D": "3D Layers",
    "ATIVAR 3D": "ENABLE 3D",
    "DESATIVAR 3D": "DISABLE 3D",
    "Ligar a chave de Motion Blur da comp": "Also switch the comp's Motion Blur",
    "Sem a chave da comp ligada, o blur das camadas não aparece no preview nem no render.": "Without the comp switch on, layer blur shows in neither preview nor render.",
    "LIGAR MOTION BLUR": "MOTION BLUR ON",
    "DESLIGAR MOTION BLUR": "MOTION BLUR OFF",
    "Selecione pelo menos uma composição no Project (ou abra uma comp).": "Select at least one composition in the Project panel (or open a comp).",
    "Ligar ": "Enable ",
    "Desligar ": "Disable ",
    " ligado": " on",
    " desligado": " off",
    " camada(s) em ": " layer(s) in ",
    " | chave da comp ": " | comp switch ",
    "ligada": "on",
    "desligada": "off",
    " em ": " in ",

    # ---- expressões
    "Não foi possível abrir o arquivo de favoritos.": "Could not open the favorites file.",
    "Não foi possível salvar os favoritos:\\n": "Could not save favorites:\\n",
    "Todas": "All",
    "★ Minhas": "★ Mine",
    "Atalhos e favoritas": "Shortcuts and favorites",
    "Buscar por nome ou descrição": "Search by name or description",
    "Expressão": "Expression",
    "Aplicar em": "Apply to",
    "Nome:": "Name:",
    "Nova": "New",
    "Limpa o editor": "Clears the editor",
    "Salvar": "Save",
    "Salva nas suas favoritas (★ Minhas)": "Saves to your favorites (★ Mine)",
    "Excluir": "Delete",
    "Exclui uma das suas favoritas": "Deletes one of your favorites",
    "Capturar": "Capture",
    "Copia a expressão da propriedade selecionada": "Copies the expression from the selected property",
    "Aplicar": "Apply",
    "Criar Slider Control na camada se a expressão precisar": "Create the Slider Control on the layer if the expression needs it",
    "APLICAR NAS PROPRIEDADES SELECIONADAS": "APPLY TO SELECTED PROPERTIES",
    "Clique num atalho para ver o tutorial. Duplo clique aplica direto.": "Click a shortcut to see its tutorial. Double-click applies it.",
    "Expressão salva por você.": "Expression saved by you.",
    "Aplicar em: ": "Apply to: ",
    "   ·   Precisa de: ": "   ·   Needs: ",
    "Atalho: ": "Shortcut: ",
    "Favorita: ": "Favorite: ",
    "A expressão está vazia.": "The expression is empty.",
    "Selecione uma ou mais propriedades que aceitem expressão.": "Select one or more properties that accept expressions.",
    "Mesmo Tools - Expressão": "Mesmo Tools - Expression",
    "Propriedade": "Property",
    " propriedade(s) atualizada(s)": " propert(ies) updated",
    " Slider Control criado(s)": " Slider Control(s) created",
    " erro(s)": " error(s)",
    " com erro de expressão": " with expression errors",
    "Não foi possível aplicar em:\\n": "Could not apply to:\\n",
    "Aplicada, mas a expressão deu erro em:\\n": "Applied, but the expression has an error in:\\n",
    "\\n\\nConfira o tutorial no topo da expressão: às vezes falta ": "\\n\\nCheck the tutorial at the top of the expression: you may need to ",
    "renomear uma camada ou criar um controle.": "rename a layer or create a control.",
    "Nova expressão: escreva ou capture, dê um nome e salve.": "New expression: write or capture it, name it and save.",
    "Dê um nome para a expressão.": "Give the expression a name.",
    " (minha)": " (mine)",
    "Salva em ★ Minhas: ": "Saved to ★ Mine: ",
    "Os atalhos do Mesmo não podem ser excluídos. Só as suas favoritas (★ Minhas).": "Mesmo shortcuts can't be deleted. Only your favorites (★ Mine).",
    "Selecione uma das suas favoritas para excluir.": "Select one of your favorites to delete.",
    "Excluir a expressão \\\"": "Delete the expression \\\"",
    "Expressão excluída: ": "Expression deleted: ",
    "Selecione uma propriedade com expressão.": "Select a property with an expression.",
    "A primeira propriedade selecionada não tem expressão.": "The first selected property has no expression.",
    "Expressão capturada. Dê um nome e salve.": "Expression captured. Name it and save.",

    # ---- curvas
    "Básicas": "Basics",
    "Minhas": "Mine",
    "Não foi possível abrir o arquivo.": "Could not open the file.",
    "# Mesmo Tools speed curves v1 | nome<TAB>categoria<TAB>x1,y1,x2,y2<TAB>favorita": "# Mesmo Tools speed curves v1 | name<TAB>category<TAB>x1,y1,x2,y2<TAB>favorite",
    "Não foi possível salvar as curvas:\\n": "Could not save curves:\\n",
    "tipo de propriedade não suportado.": "unsupported property type.",
    "Escolha uma curva: ela já é aplicada nas keyframes selecionadas": "Pick a curve: it is applied to the selected keyframes right away",
    "Favoritar / desfavoritar (favoritas aparecem no topo)": "Favorite / unfavorite (favorites show at the top)",
    "Arraste as alças: as keyframes selecionadas mudam na hora. Shift arredonda.": "Drag the handles: selected keyframes update live. Shift rounds values.",
    "Gráfico:": "Graph:",
    "Valor": "Value",
    "Curva de valor (como o Value Graph)": "Value curve (like the Value Graph)",
    "Velocidade": "Speed",
    "Curva de velocidade (como o Speed Graph): alças = influência e speed": "Speed curve (like the Speed Graph): handles = influence and speed",
    "x1, y1, x2, y2 — pode colar do cubic-bezier.com. Enter aplica.": "x1, y1, x2, y2 — you can paste from cubic-bezier.com. Enter applies.",
    "Influência (%) e velocidade (× a velocidade média do trecho) de cada keyframe.": "Influence (%) and speed (× the segment's average speed) of each keyframe.",
    "Categoria:": "Category:",
    "Digite uma categoria existente ou crie uma nova": "Type an existing category or create a new one",
    "Salva na biblioteca (atualiza se o nome já existir)": "Saves to the library (updates if the name exists)",
    "Ao vivo nas keyframes selecionadas": "Live on selected keyframes",
    "Selecione keyframes e mexa no editor.": "Select keyframes and use the editor.",
    "Ao vivo desligado.": "Live is off.",
    "Selecione keyframes para ver a curva na timeline.": "Select keyframes to see the curve on the timeline.",
    "Ao vivo: ": "Live: ",
    " trecho(s)": " segment(s)",
    " falharam": " failed",
    " propriedade(s) não suportada(s)": " unsupported propert(ies)",
    "Mesmo Tools - Curva (arrastar)": "Mesmo Tools - Curve (drag)",
    "— curva personalizada —": "— custom curve —",
    "— escolha uma curva —": "— pick a curve —",
    "Saída ": "Out ",
    "Entrada ": "In ",
    "Mesmo Tools - Curva ": "Mesmo Tools - Curve ",
    "Use 4 números: x1, y1, x2, y2 (ex.: 0.4, 0, 0.2, 1).": "Use 4 numbers: x1, y1, x2, y2 (e.g. 0.4, 0, 0.2, 1).",
    "Mesmo Tools - Curva": "Mesmo Tools - Curve",
    "Dê um nome para a curva.": "Give the curve a name.",
    "Curva salva: ": "Curve saved: ",
    "Curva atualizada: ": "Curve updated: ",
    "Escolha (ou salve) uma curva da biblioteca primeiro.": "Pick (or save) a library curve first.",
    "Favoritada: ": "Favorited: ",
    "Desfavoritada: ": "Unfavorited: ",
    "Escolha uma curva da biblioteca para excluir.": "Pick a library curve to delete.",
    "Excluir a curva \\\"": "Delete the curve \\\"",
    "Curva excluída: ": "Curve deleted: ",

    # ---- curvas: clássico
    "Clássico": "Classic",
    "Entrada: influência do lado que chega em cada keyframe": "In: influence on the incoming side of each keyframe",
    "Saída: influência do lado que sai de cada keyframe": "Out: influence on the outgoing side of each keyframe",
    "Ambos: entrada e saída com a mesma influência": "Both: same influence on in and out",
    "Abra uma comp e selecione keyframes.": "Open a comp and select keyframes.",
    "Selecione keyframes para aplicar o ease clássico.": "Select keyframes to apply the classic ease.",
    "Mesmo Tools - Ease clássico": "Mesmo Tools - Classic ease",
    "Mesmo Tools - Ease clássico (arrastar)": "Mesmo Tools - Classic ease (drag)",
    "Entrada e saída ": "In and out ",
    "Clássico: ": "Classic: ",
    " keyframe(s).": " keyframe(s).",
    " (0,1 a 100)": " (0.1 to 100)",
    "Aplicar ": "Apply ",
    "na entrada": "to the in side",
    "na saída": "to the out side",
    "nos dois lados": "to both sides",
    " das keyframes selecionadas": " of the selected keyframes",

    # ---- camadas
    "Mesmo Tools - Criar camada": "Mesmo Tools - Create layer",
    "Texto": "Text",
    "Sólido": "Solid",
    "Câmera": "Camera",
    "Luz": "Light",
    "// Segue o null ": "// Follows the null ",
    "não é shape layer": "not a shape layer",
    "tem menos de 2 grupos": "has fewer than 2 groups",
    "Não achei o comando \\\"Convert Audio to Keyframes\\\" do After.": "Couldn't find After Effects' \\\"Convert Audio to Keyframes\\\" command.",
    "O After não criou a camada Audio Amplitude.": "After Effects did not create the Audio Amplitude layer.",
    "Camada de texto": "Text layer",
    "Adjustment Layer do tamanho da comp": "Comp-sized Adjustment Layer",
    "Sólido do tamanho da comp (escolha a cor)": "Comp-sized solid (pick a color)",
    "Shape Layer vazia": "Empty Shape Layer",
    "Câmera centralizada": "Centered camera",
    "Luz (Point) centralizada": "Centered (Point) light",
    "Criada: ": "Created: ",
    "NULL NA POSITION": "NULL TO POSITION",
    "Selecione uma ou mais camadas: cria um null no ponto delas e linka a Position ao null. Várias camadas = um único null que move todas.": "Select one or more layers: creates a null at their point and links Position to it. Several layers = one single null that moves them all.",
    "Clique para criar na comp aberta.": "Click to create in the open comp.",
    "Mesmo Tools - Null na position": "Mesmo Tools - Null to position",
    "Não foi possível criar o null:\\n": "Could not create the null:\\n",
    "Null criado: ": "Null created: ",
    " camadas)": " layers)",
    "Topo esquerdo": "Top left",
    "Topo": "Top",
    "Topo direito": "Top right",
    "Esquerda": "Left",
    "Centro": "Center",
    "Direita": "Right",
    "Base esquerda": "Bottom left",
    "Base": "Bottom",
    "Base direita": "Bottom right",
    "Anchor em \\\"": "Anchor at \\\"",
    "\\\" em ": "\\\" on ",
    " camada(s).": " layer(s).",
    "Move o Anchor Point para a quina, borda ou centro da camada sem tirá-la do lugar.": "Moves the Anchor Point to the corner, edge or center of the layer without moving it.",
    "Selecione camadas e clique num ponto.": "Select layers and click a point.",
    "Separa cada grupo da shape layer em uma camada.": "Splits each shape-layer group into its own layer.",
    "Cada grupo do Contents vira uma camada própria, na mesma posição.": "Each group in Contents becomes its own layer, in the same position.",
    "Centralizar o anchor de cada peça": "Center each piece's anchor",
    "Apagar a original (senão só esconde)": "Delete the original (otherwise just hide it)",
    "EXTRAIR FORMAS": "EXTRACT SHAPES",
    "Selecione shape layers com 2 ou mais grupos.": "Select shape layers with 2 or more groups.",
    "Selecione uma ou mais shape layers.": "Select one or more shape layers.",
    " camada(s) criada(s)": " layer(s) created",
    "Nada para extrair:\\n\\n": "Nothing to extract:\\n\\n",
    "Sensibilidade:": "Sensitivity:",
    "Mais alto = mais batidas (pega as mais fracas também)": "Higher = more beats (catches weaker ones too)",
    "Intervalo mínimo:": "Minimum gap:",
    "Apagar os marcadores antigos da camada": "Delete the layer's old markers",
    "Numerar os marcadores (1, 2, 3...)": "Number the markers (1, 2, 3...)",
    "MARCAR BATIDAS": "MARK BEATS",
    "Selecione uma camada com áudio.": "Select a layer with audio.",
    "Selecione uma camada de áudio (só uma).": "Select one audio layer (just one).",
    "A camada \\\"": "The layer \\\"",
    "\\\" não tem áudio.": "\\\" has no audio.",
    "Analisando o áudio...": "Analyzing audio...",
    "Mesmo Tools - Marcar batidas": "Mesmo Tools - Mark beats",
    "Não foi possível analisar.": "Could not analyze.",
    " batida(s) marcada(s) em \\\"": " beat(s) marked on \\\"",

    # ---- erros
    " — algo deu errado em \\\"": " — something went wrong in \\\"",
    "\\\":\\n\\n": "\\\":\\n\\n",
    "\\n(linha ": "\\n(line ",

    # ---- v2.14 (interface compacta)
    "Excluir original": "Delete original",
    "Texto RTL": "RTL text",
    "Dividir em": "Split into",
    "Ligar a chave de Motion Blur da comp. Sem a chave da comp ligada, o blur das camadas não aparece no preview nem no render.": "Also switch the comp's Motion Blur. Without the comp switch on, layer blur shows in neither preview nor render.",
    "Ligar": "On",
    "Desligar": "Off",
    "Precomps": "Precomps",
    "Bloqueadas": "Locked",
    "Chave da comp": "Comp switch",
    "Age nas comps selecionadas no Project. Se nada estiver selecionado, age na comp que está aberta.": "Acts on comps selected in the Project panel. If nothing is selected, acts on the open comp.",
    "Salvar a curva do editor na biblioteca (atualiza se o nome já existir)": "Save the editor curve to the library (updates if the name exists)",
    "Excluir a curva escolhida da biblioteca": "Delete the chosen curve from the library",
    "Easy ease clássico: influência de entrada e saída, velocidade 0": "Classic easy ease: in and out influence, speed 0",
    "Texto: camada de texto": "Text: text layer",
    "Apagar original": "Delete original",
    "Centralizar anchor": "Center anchor",
    "EXTRAIR": "EXTRACT",
    "Separa cada grupo da shape layer em uma camada. Cada grupo do Contents vira uma camada própria, na mesma posição.": "Splits each shape-layer group into its own layer, in the same position.",
    "Apagar antigos": "Delete old",
    "Numerar": "Number",
    "Clique num ponto.": "Click a point.",
    "Anchor · Extract": "Anchor · Extract",

    # ---- v2.15 (expressões compactas)
    "— escolha uma expressão —": "— pick an expression —",
    "Categoria": "Category",
    "Escolha uma expressão para ver o tutorial e aplicar": "Pick an expression to see its tutorial and apply it",
    "Nome (para salvar nas suas favoritas)": "Name (to save to your favorites)",
    "Nova: limpa o editor": "New: clears the editor",
    "Capturar: copia a expressão da propriedade selecionada": "Capture: copies the expression from the selected property",
    "Salvar nas suas favoritas (★ Minhas)": "Save to your favorites (★ Mine)",
    "Excluir uma das suas favoritas": "Delete one of your favorites",
    "Criar controles": "Create controls",
    "APLICAR": "APPLY",
    "Aplicar nas propriedades selecionadas": "Apply to the selected properties",
    "Escolha uma expressão. O tutorial vem no topo do código.": "Pick an expression. The tutorial is at the top of the code.",

    # ---- navegação
    "Animação": "Animation",
    "Curvas de velocidade + Explode de texto": "Speed curves + text Explode",
    "Curvas": "Curves",
    "Camadas": "Layers",
    "Criar camadas, null no atributo, anchor point, extract e batidas": "Create layers, null to position, anchor point, extract and beats",
    "Criar": "Create",
    "Batidas": "Beats",
    "Ajustes de comp + Duplicar + 3D / Motion Blur": "Comp settings + Duplicate + 3D / Motion Blur",
    "Ajustes": "Settings",
    "Duplicar": "Duplicate",
    "Expressões": "Expressions",
    "Atalhos de expressões e suas favoritas": "Expression shortcuts and your favorites",
    "Lado a lado": "Side by side",
    "Empilhado": "Stacked",
    "Disposição das ferramentas: ": "Tool layout: ",
    "\\n(clique para alternar: Auto → Lado a lado → Empilhado)": "\\n(click to cycle: Auto → Side by side → Stacked)",
    # ---- v2.16 (expressões em lista)
    "Position das camadas: seguem o parent com atraso.": "Layers' Position: follows the parent with a delay.",
    "Rotation das camadas: seguem o parent com atraso.": "Layers' Rotation: follows the parent with a delay.",
    "Scale das camadas: seguem o parent com atraso.": "Layers' Scale: follows the parent with a delay.",
    "Scale das camadas selecionadas.": "Scale of the selected layers.",
    "Rotation das camadas selecionadas.": "Rotation of the selected layers.",
    "Propriedade selecionada (ou Position).": "Selected property (or Position).",
    "Textos: cria o animator e revela letra por letra.": "Text layers: creates the animator and reveals letter by letter.",
    "2+ textos: cada um anima depois do anterior, na ordem em que foram selecionados.": "2+ text layers: each one animates after the previous, in selection order.",
    "Source Text dos textos (cria o Slider Control).": "Source Text of the text layers (creates the Slider Control).",
    "Anchor Point dos textos (centraliza no texto).": "Text layers' Anchor Point (centered on the text).",
    "Selecione o texto e a shape: a caixa acompanha o texto.": "Select the text and the shape: the box follows the text.",
    "Shapes: Size do retângulo por dois sliders na camada.": "Shapes: rectangle Size from two sliders on the layer.",
    "Scale das camadas (liga o 3D).": "Layers' Scale (turns 3D on).",
    "Selecione uma ou mais camadas de texto.": "Select one or more text layers.",
    "Selecione 2 ou mais camadas de texto, na ordem em que devem animar.": "Select 2 or more text layers, in the order they should animate.",
    "Selecione a camada de texto e a shape da caixa.": "Select the text layer and the box shape layer.",
    "Selecione uma ou mais shape layers.": "Select one or more shape layers.",
    "Selecione as propriedades onde a expressão vai.": "Select the properties the expression goes on.",
    "Selecione uma ou mais camadas.": "Select one or more layers.",
    ": Position com dimensões separadas": ": Position has separated dimensions",
    "Escolha uma expressão, selecione as camadas e clique em APLICAR (ou dê dois cliques)": "Pick an expression, select the layers and click APPLY (or double-click)",
    "Aplicar nas camadas selecionadas": "Apply to the selected layers",
    "Selecione as camadas e clique em APLICAR.": "Select the layers and click APPLY.",
    "Expressão salva por você: vai nas propriedades selecionadas.": "Saved by you: goes on the selected properties.",
    "Escolha uma expressão na lista.": "Pick an expression from the list.",
    "Abra uma composição.": "Open a composition.",
    "Mesmo Tools - Expressão ": "Mesmo Tools - Expression ",
    " camada(s) ignorada(s)": " layer(s) skipped",
    " aplicada(s)": " applied",
    "★ Minhas": "★ Mine",
    "Propriedade": "Property",
    # ---- v2.17 (align, resetar curva, adicionar expressões)
    "Propriedade selecionada": "Selected property",
    "Source Text (texto)": "Source Text (text)",
    "Adicionar uma expressão sua": "Add your own expression",
    "Excluir a expressão sua escolhida na lista": "Delete your expression picked in the list",
    "Onde a expressão vai quando você clicar em APLICAR": "Where the expression goes when you click APPLY",
    "Cole aqui o código da expressão": "Paste the expression code here",
    "SALVAR": "SAVE",
    "Salvar na lista (★ Minhas)": "Save to the list (★ Mine)",
    "Sua expressão: vai em ": "Your expression: goes on ",
    "Dê um nome, escolha onde vai, cole o código e clique em SALVAR.": "Name it, pick where it goes, paste the code and click SAVE.",
    "Cole o código da expressão.": "Paste the expression code.",
    "Escolha uma expressão sua (★ Minhas) para excluir. Os atalhos do Mesmo não podem ser excluídos.": "Pick one of your expressions (★ Mine) to delete. Mesmo shortcuts can't be deleted.",
    "Dê um nome para a expressão.": "Give the expression a name.",
    "Nome:": "Name:",
    "Vai em:": "Goes on:",
    "Cancelar": "Cancel",
    "Adicionada: ": "Added: ",
    "Atualizada: ": "Updated: ",
    "Expressão excluída: ": "Expression deleted: ",
    "Resetar a curva (0.333, 0, 0.667, 1) e aplicar nas keyframes selecionadas": "Reset the curve (0.333, 0, 0.667, 1) and apply it to the selected keyframes",
    "Arraste as alças: as keyframes selecionadas mudam na hora. Shift trava o eixo (só para os lados ou só para cima/baixo).": "Drag the handles: the selected keyframes update right away. Shift locks the axis (only sideways or only up/down).",
    "Mesmo Tools - Resetar curva": "Mesmo Tools - Reset curve",
    "Mesmo Tools - Resetar ease": "Mesmo Tools - Reset ease",
    "Anchor · Extract · Align": "Anchor · Extract · Align",
    "Align": "Align",
    "Alinhar em:": "Align to:",
    "Seleção": "Selection",
    "Composição": "Composition",
    "Seleção: alinha as camadas entre si. Composição: alinha na comp.": "Selection: aligns the layers to each other. Composition: aligns to the comp.",
    "Alinhar à esquerda": "Align left",
    "Centralizar na horizontal": "Align horizontal center",
    "Alinhar à direita": "Align right",
    "Alinhar no topo": "Align top",
    "Centralizar na vertical": "Align vertical center",
    "Alinhar na base": "Align bottom",
    "Distribuir pelo topo": "Distribute top",
    "Distribuir pelo centro vertical": "Distribute vertical center",
    "Distribuir pela base": "Distribute bottom",
    "Distribuir pela esquerda": "Distribute left",
    "Distribuir pelo centro horizontal": "Distribute horizontal center",
    "Distribuir pela direita": "Distribute right",
    "Distribuir:": "Distribute:",
    "Abra uma composição e selecione as camadas.": "Open a composition and select the layers.",
    "Mesmo Tools - Alinhar": "Mesmo Tools - Align",
    "Mesmo Tools - Distribuir": "Mesmo Tools - Distribute",
    " camada(s) alinhada(s)": " layer(s) aligned",
    " na composição.": " to the composition.",
    " na seleção.": " to the selection.",
    "Nenhuma camada para alinhar (câmeras, luzes e bloqueadas ficam de fora).": "No layers to align (cameras, lights and locked layers are left out).",
    "Selecione 3 ou mais camadas para distribuir.": "Select 3 or more layers to distribute.",
    " camada(s) distribuída(s).": " layer(s) distributed.",
    "Selecione as camadas e clique num botão.": "Select the layers and click a button.",
    # ---- v2.19 (bounce)
    "Bounce Frequência": "Bounce Frequency",
    "Bounce Decaimento": "Bounce Decay",
    "Quique Elasticidade": "Ball Elasticity",
    "Quique Duração": "Ball Duration",
    "Quique Máximo": "Ball Max Bounces",
    " (quique)": " (ball)",
    " (elástico)": " (elastic)",
    "Elástico": "Elastic",
    "Quique": "Ball",
    "Elástico: passa do ponto e balança até parar.\\nQuique: bate no valor final e quica de volta, como uma bola.": "Elastic: overshoots and wobbles until it settles.\\nBall: hits the final value and bounces back, like a ball.",
    "Coloca a expressão de bounce na propriedade selecionada (Scale, Position, Rotation, Opacity, efeitos…) e cria os sliders de ajuste na camada": "Adds the bounce expression to the selected property (Scale, Position, Rotation, Opacity, effects…) and creates the adjustment sliders on the layer",
    "Tirar o bounce das propriedades selecionadas": "Remove the bounce from the selected properties",
    "Mesmo Tools - Tirar bounce": "Mesmo Tools - Remove bounce",
    "Selecione a propriedade que vai ter o bounce (Scale, Position, Rotation…).": "Select the property that gets the bounce (Scale, Position, Rotation…).",
    "Bounce ": "Bounce ",
    "quique": "ball",
    "elástico": "elastic",
    " em ": " on ",
    " propriedade(s)": " property(ies)",
    " com menos de 2 keyframes (o bounce precisa de movimento chegando na key)": " with fewer than 2 keyframes (the bounce needs motion arriving at the key)",
    "A expressão deu erro em:\\n": "The expression failed on:\\n",
    "Selecione as propriedades que têm o bounce.": "Select the properties that have the bounce.",
    "Bounce removido de ": "Bounce removed from ",
    " propriedade(s). Os sliders continuam na camada.": " property(ies). The sliders stay on the layer.",
    "Nenhuma propriedade selecionada tinha o bounce.": "None of the selected properties had the bounce.",
    # ---- v2.20 (font randomizer)
    "Curvas de velocidade + Explode de texto + Font Randomizer": "Speed curves + text Explode + Font Randomizer",
    "camada bloqueada.": "locked layer.",
    "o Source Text tem uma expressão.": "Source Text has an expression.",
    "texto em caixa não é suportado (use texto de clique).": "paragraph (box) text is not supported (use point text).",
    "camada sem texto.": "layer has no text.",
    " já tem keyframes de Source Text. Substituir por fontes aleatórias?\\n(o Limpar não traz essas keyframes de volta, só o Ctrl+Z)": " already has Source Text keyframes. Replace them with random fonts?\\n(Clear does not bring those keyframes back, only Ctrl+Z does)",
    " tem uma expressão no Anchor Point. Substituir?\\n(o Limpar devolve a expressão)": " has an expression on the Anchor Point. Replace it?\\n(Clear restores the expression)",
    "pulada.": "skipped.",
    "não consegui medir a letra.": "could not measure the text.",
    "nenhuma fonte serve para esse texto.": "no font works for this text.",
    "Frames:": "Frames:",
    "Quantos frames cada fonte fica na tela": "How many frames each font stays on screen",
    "Variações:": "Variations:",
    "Quantas fontes diferentes sortear": "How many different fonts to pick",
    "Loop até o fim": "Loop to the end",
    "Repete as variações até o fim da camada": "Repeats the variations until the end of the layer",
    "Voltar à original": "Back to original",
    "Depois da última variação volta para a fonte original.\\nCom o loop ligado, ela aparece no fim de cada ciclo.": "Goes back to the original font after the last variation.\\nWith the loop on, it shows at the end of each cycle.",
    "Sorteia fontes nas camadas de texto selecionadas, a partir do início de cada camada. Clicar de novo faz outro sorteio.": "Picks random fonts for the selected text layers, starting at each layer's in point. Click again for a new pick.",
    "Limpar: tira as variações e devolve a fonte, o tamanho e o Anchor Point originais": "Clear: removes the variations and restores the original font, size and Anchor Point",
    " camada(s), ": " layer(s), ",
    " keyframe(s).": " keyframe(s).",
    " Só achei ": " Only found ",
    " fonte(s).": " font(s).",
    "Camadas puladas:\\n": "Skipped layers:\\n",
    "Mesmo Tools - Limpar fontes": "Mesmo Tools - Clear fonts",
    " camada(s) com a fonte original de volta.": " layer(s) back to the original font.",
    "Nenhuma camada selecionada tinha variações.": "No selected layer had variations.",
    # ---- v3.00 (efeitos)
    # Nomes de camadas/efeitos de dados do Rastreio ("Rastreio ", " dados", " centro"...) ficam em português.
    " Ative Allow Scripts to Write Files and Access Network em Preferences > Scripting & Expressions.": " Turn on Allow Scripts to Write Files and Access Network in Preferences > Scripting & Expressions.",
    "Erro: ": "Error: ",
    " (linha ": " (line ",
    "Abra uma comp e selecione a camada.": "Open a comp and select the layer.",
    "Esta ferramenta funciona só no Windows.": "This tool only works on Windows.",
    "Não consegui gravar arquivos.": "Could not write files.",
    "Não consegui criar a pasta ": "Could not create the folder ",
    "Mesmo Tools - Linha Central - ": "Mesmo Tools - Center Line - ",
    "Selecione a camada de traços criada pelo painel.": "Select the stroke layer created by the panel.",
    "O After não salvou o frame em PNG.": "After Effects did not save the frame as PNG.",
    "O PowerShell não devolveu resultado. ": "PowerShell returned no result. ",
    "A camada está vazia neste frame.": "The layer is empty on this frame.",
    "A detecção falhou: ": "Detection failed: ",
    "Linha Central - ": "Center Line - ",
    "Traço ": "Stroke ",
    "A camada não tem traços para animar.": "The layer has no strokes to animate.",
    ": use um valor de ": ": use a value from ",
    " a ": " to ",
    "Sensibilidade": "Sensitivity",
    "Suavização": "Smoothing",
    "Limpar pontas": "Clean ends",
    "Espessura": "Thickness",
    "Criar traços": "Create strokes",
    "Selecione só a camada do desenho.": "Select only the drawing layer.",
    "Esta já é uma camada de traços. Selecione o desenho original.": "This is already a stroke layer. Select the original drawing.",
    "Esta camada não tem imagem.": "This layer has no image.",
    "Selecione uma imagem, um texto ou um shape.": "Select an image, a text or a shape.",
    "Leve o cursor de tempo para um frame em que o desenho aparece.": "Move the time cursor to a frame where the drawing is visible.",
    "Procurando as linhas...": "Looking for lines...",
    "Não achei nenhuma linha. Aumente a sensibilidade ou marque Inverter.": "No lines found. Raise the sensitivity or check Invert.",
    " traço(s) criados": " stroke(s) created",
    ". Havia ": ". There were ",
    "; fiquei com os maiores.": "; kept the longest ones.",
    "A lista foi atualizada para esta camada. Escolha o traço e repita.": "The list was updated for this layer. Pick the stroke and try again.",
    "Selecione a camada de traços e clique em Ler.": "Select the stroke layer and click Read.",
    "Reordenar": "Reorder",
    "Traço agora é o número ": "Stroke is now number ",
    "Inverter sentido": "Reverse direction",
    "Sentido invertido.": "Direction reversed.",
    "Juntar traços": "Join strokes",
    "Escolha dois traços diferentes para juntar.": "Pick two different strokes to join.",
    "Traço fechado não pode ser juntado.": "A closed stroke cannot be joined.",
    "Traços juntados.": "Strokes joined.",
    "Excluir traço": "Delete stroke",
    "Este é o único traço. Apague a camada.": "This is the only stroke. Delete the layer.",
    "Traço excluído.": "Stroke deleted.",
    "Refazer animação": "Redo animation",
    "Animação refeita.": "Animation redone.",
    "Limpar": "Clear",
    "Keyframes removidos. Os traços ficaram inteiros.": "Keyframes removed. The strokes are whole.",
    "Ler camada": "Read layer",
    " traço(s) na camada.": " stroke(s) on the layer.",
    "Ler por": "Read by",
    "Automático": "Automatic",
    "Transparência": "Transparency",
    "Claro / escuro": "Light / dark",
    "Scan com sombra": "Scan with shadow",
    "Automático usa a transparência; se a imagem for opaca, usa claro e escuro.": "Automatic uses transparency; if the image is opaque, it uses light and dark.",
    "Inverter": "Invert",
    "Troca o que é linha e o que é fundo (só em claro / escuro).": "Swaps line and background (light / dark only).",
    "50 é automático. Mais alto pega linhas mais fracas.": "50 is automatic. Higher picks up fainter lines.",
    "Mais alto dá curvas mais lisas e menos pontos.": "Higher gives smoother curves and fewer points.",
    "Mais alto remove rebarbas e pedaços maiores.": "Higher removes larger burrs and bits.",
    "Do desenho": "From drawing",
    "Todos juntos": "All together",
    "Desligado: um traço depois do outro, no tempo proporcional ao tamanho.": "Off: one stroke after another, timed by length.",
    "Ordem": "Order",
    "Esquerda para direita": "Left to right",
    "Cima para baixo": "Top to bottom",
    "Maior primeiro": "Longest first",
    "CRIAR TRAÇOS": "CREATE STROKES",
    "Selecione a camada do desenho e clique. A original não muda.": "Select the drawing layer and click. The original is not changed.",
    "Corrigir traços": "Fix strokes",
    "Traço": "Stroke",
    "O traço escolhido fica destacado na comp.": "The chosen stroke is highlighted in the comp.",
    "Juntar com": "Join with",
    "Usado só pelo botão Juntar.": "Only used by the Join button.",
    "Ler": "Read",
    "Lista os traços da camada selecionada.": "Lists the strokes of the selected layer.",
    "Subir": "Up",
    "O traço entra antes na animação.": "The stroke comes earlier in the animation.",
    "Descer": "Down",
    "O traço entra depois na animação.": "The stroke comes later in the animation.",
    "Inverte o sentido do traço.": "Reverses the stroke direction.",
    "Juntar": "Join",
    "Une dois traços pelas pontas mais próximas.": "Joins two strokes at their nearest ends.",
    "Apaga o traço escolhido.": "Deletes the chosen stroke.",
    "Aplica a duração atual aos traços da camada.": "Applies the current duration to the layer's strokes.",
    "Remove os keyframes e deixa os traços inteiros.": "Removes the keyframes and leaves the strokes whole.",
    "Selecione a camada do desenho.": "Select the drawing layer.",
    "Mesmo Tools - Rastreio - ": "Mesmo Tools - Tracking - ",
    "Mesmo Tools - Rastreio": "Mesmo Tools - Tracking",
    "Cancelado. Nada foi criado.": "Canceled. Nothing was created.",
    "A camada não aparece na área de trabalho da comp.": "The layer is not visible in the comp's work area.",
    "Lendo quadro ": "Reading frame ",
    " de ": " of ",
    "O After não salvou todos os quadros. Tente com menos quadros ou outra qualidade.": "After Effects did not save all frames. Try fewer frames or another quality.",
    "Esperando o After gravar os quadros": "Waiting for After Effects to write the frames",
    "O trecho tem quadros demais. Diminua a área de trabalho ou aumente \\\"1 a cada\\\".": "Too many frames. Shorten the work area or raise \\\"1 in every\\\".",
    "Seguindo as regiões (o After pode parar de responder um pouco)": "Tracking the regions (After Effects may stop responding for a moment)",
    "Seguindo as regiões": "Tracking the regions",
    "Não há rastreio nesta comp. Selecione a camada do vídeo e clique em RASTREAR.": "There is no tracking in this comp. Select the video layer and click TRACK.",
    "Há mais de um rastreio nesta comp. Selecione uma camada dele.": "There is more than one tracking in this comp. Select one of its layers.",
    "Criando keyframes ": "Creating keyframes ",
    "Margem": "Margin",
    "Espaço da hachura": "Hatch spacing",
    "Curva da ligação": "Link curve",
    "Espaço da grade": "Grid spacing",
    "Cor da caixa": "Box color",
    "Espessura da caixa": "Box thickness",
    "Cor do preenchimento": "Fill color",
    "Opacidade do preenchimento": "Fill opacity",
    "Espessura da hachura": "Hatch thickness",
    "Cor do marcador": "Marker color",
    "Tamanho do marcador": "Marker size",
    "Rotação do marcador": "Marker rotation",
    "Espessura do marcador": "Marker thickness",
    "Cor da ligação": "Link color",
    "Espessura da ligação": "Link thickness",
    "Cor da grade": "Grid color",
    "Espessura da grade": "Grid thickness",
    "Opacidade da grade": "Grid opacity",
    "Marcador ": "Marker ",
    "Desenhando ": "Drawing ",
    "Caixa ": "Box ",
    "Preenchimento ": "Fill ",
    "Ligação ": "Link ",
    "Grade": "Grid",
    " texto ": " text ",
    "Rastrear": "Track",
    "Selecione uma única camada: a do vídeo que será analisado.": "Select a single layer: the video to analyze.",
    "Essa camada foi criada pelo painel. Selecione a camada do vídeo.": "This layer was created by the panel. Select the video layer.",
    "A camada selecionada não tem imagem.": "The selected layer has no image.",
    "Preparando": "Preparing",
    "Nenhuma região encontrada. Aumente a sensibilidade, diminua o tamanho mínimo": "No region found. Raise the sensitivity, lower the minimum size",
    " ou confira a cor": " or check the color",
    " região(ões) em ": " region(s) in ",
    " passaram do máximo": " went over the maximum",
    "Atualizar visual": "Update look",
    "A camada de dados deste rastreio foi apagada. Rastreie de novo.": "This tracking's data layer was deleted. Track again.",
    "A camada de dados foi renomeada. O nome precisa terminar em \\\" dados\\\".": "The data layer was renamed. Its name must end with \\\" dados\\\".",
    "Visual de ": "Look of ",
    " atualizado, sem analisar de novo.": " updated, without analyzing again.",
    " camada(s) do rastreio removida(s).": " tracking layer(s) removed.",
    "HUD verde": "Green HUD",
    "Mínimo": "Minimal",
    "Alvo vermelho": "Red target",
    "Rede de pontos": "Dot network",
    "Hachura amarela": "Yellow hatch",
    "Circuito azul": "Blue circuit",
    "Análise completa": "Full analysis",
    "Nome do preset": "Preset name",
    "Meu preset": "My preset",
    "Esse nome é de um preset pronto. Escolha outro.": "That name belongs to a built-in preset. Pick another.",
    "\\\" salvo.": "\\\" saved.",
    "Só dá para excluir os presets que você salvou.": "You can only delete presets you saved.",
    "Excluir o preset?": "Delete the preset?",
    "Esta versão do After não informa as fontes. Troque a fonte nas camadas de texto.": "This After Effects version does not list fonts. Change the font on the text layers.",
    "Arial (padrão)": "Arial (default)",
    " famílias de fonte.": " font families.",
    "Escolher a cor": "Pick the color",
    "Detecção": "Detection",
    "O que procurar no vídeo": "What to look for in the video",
    "Visual": "Look",
    "Caixas, marcadores, ligações e grade": "Boxes, markers, links and grid",
    "Textos": "Text",
    "Informações escritas ao lado de cada caixa": "Information written next to each box",
    "Seguir por": "Track by",
    "Cor": "Color",
    "Movimento (câmera parada)": "Motion (still camera)",
    "Movimento compara cada quadro com o fundo parado.": "Motion compares each frame with the still background.",
    "Mais alto pega diferenças menores, ou cores mais distantes da escolhida.": "Higher picks up smaller differences, or colors further from the chosen one.",
    "Juntar partes": "Merge parts",
    "Mais alto une pedaços próximos em uma caixa só.": "Higher merges nearby pieces into one box.",
    "Mais alto deixa as caixas mais estáveis.": "Higher makes the boxes steadier.",
    "Tamanho mín.": "Min. size",
    "Ignora regiões menores que um quadrado com este lado.": "Ignores regions smaller than a square with this side.",
    "Máx. de caixas": "Max. boxes",
    "Caixas ao mesmo tempo, até 30.": "Boxes at the same time, up to 30.",
    "Vida mín.": "Min. life",
    "Ignora regiões que duram menos quadros que isto.": "Ignores regions that last fewer frames than this.",
    "Qualidade": "Quality",
    "Rápida": "Fast",
    "Fina": "Fine",
    "Tamanho da imagem usada na análise.": "Size of the image used in the analysis.",
    "1 a cada": "1 in every",
    "Analisa um quadro a cada N. Acelera vídeos longos.": "Analyzes one frame in every N. Speeds up long videos.",
    "Caixa": "Box",
    "Retângulo": "Rectangle",
    "Quadrado": "Square",
    "Elipse": "Ellipse",
    "Círculo": "Circle",
    "Nenhuma": "None",
    "Folga em volta da região, em pixels.": "Padding around the region, in pixels.",
    "Preencher": "Fill",
    "Nada": "None",
    "Liso": "Solid",
    "Hachura": "Hatch",
    "Opacidade": "Opacity",
    "Distância entre as linhas da hachura.": "Distance between hatch lines.",
    "Marcador": "Marker",
    "Nenhum": "None",
    "Ponto": "Dot",
    "Mais": "Plus",
    "Cruz": "Cross",
    "Polígono": "Polygon",
    "Tamanho": "Size",
    "Lados": "Sides",
    "Ligações": "Links",
    "Retas": "Straight",
    "Degrau": "Step",
    "Distância entre as linhas da grade.": "Distance between grid lines.",
    "Coordenadas": "Coordinates",
    "Área": "Area",
    "% da comp": "% of comp",
    "Acima": "Above",
    "Abaixo": "Below",
    "Fonte": "Font",
    "Listar": "List",
    "Carrega as fontes instaladas.": "Loads the installed fonts.",
    "Salva o visual atual como preset.": "Saves the current look as a preset.",
    "Exclui um preset salvo por você.": "Deletes a preset you saved.",
    "RASTREAR": "TRACK",
    "Selecione a camada do vídeo. Usa a área de trabalho da comp.": "Select the video layer. Uses the comp's work area.",
    "Refaz as camadas com o visual atual, sem analisar de novo.": "Rebuilds the layers with the current look, without analyzing again.",
    "Remove as camadas, os keyframes e as expressões do rastreio.": "Removes the tracking's layers, keyframes and expressions.",
    "Selecione a camada do vídeo.": "Select the video layer.",
    "ABRIR FÍSICA": "OPEN PHYSICS",
    "Gravidade, colisões, ligações, água e portais, com prévia ao vivo. Abre em uma janela separada.": "Gravity, collisions, joints, water and portals, with live preview. Opens in a separate window (in Portuguese for now).",
    "Abre em uma janela separada.": "Opens in a separate window.",
    "A janela do Física não está instalada.": "The Physics window is not installed.",
    "A janela do Física não está instalada.\\n\\nFeche o After, rode \\\"Instalar Mesmo Tools - Windows.bat\\\" e abra de novo. Só no Windows.": "The Physics window is not installed.\\n\\nClose After Effects, run \\\"Instalar Mesmo Tools - Windows.bat\\\" and open it again. Windows only.",
    "Janela do Física aberta.": "Physics window opened.",
    "Efeitos": "Effects",
    "Linha Central, Rastreio e Física (só Windows)": "Center Line, Tracking and Physics (Windows only)",
    "Linha Central": "Center Line",
    "Rastreio": "Tracking",
    "Física": "Physics",
}

# Nomes do After que NÃO podem ser traduzidos (procurados no After em PT).
KEEP = {
    "' + nome + ' dados",
    "' + nome + '",
    "Ambos os canais",
    "Converter áudio em quadros-chave",
    "Convertir audio en fotogramas clave",
    "Convertir l'audio en images clés",
    "Audio in Keyframes konvertieren",
    "Converti audio in fotogrammi chiave",
}

STRING_RE = re.compile(r'"((?:\\.|[^"\\\n])*)"')
PT_HINT = re.compile(
    r"[ãõáéíóúâêôçÃÕÁÉÍÓÚÂÊÔÇ]|\b(selecione|camada|camadas|curva|nenhum|nenhuma|aplicar|"
    r"salvar|excluir|nome|pasta|abra|composição|ligar|desligar|propriedade|valor|velocidade|"
    r"entrada|saída|criar|apagar|buscar|trocar|opções|todas|minhas|batidas|marcadores)\b",
    re.I,
)


def split_code_comments(text):
    """Divide o texto em pedaços [(é_código, trecho)] separando comentários."""
    out = []
    i = 0
    n = len(text)
    buf = []
    while i < n:
        c = text[i]
        if c == '"':
            # string: copia até fechar
            j = i + 1
            while j < n and text[j] != '"':
                if text[j] == "\\":
                    j += 1
                if text[j] == "\n":
                    break
                j += 1
            buf.append(text[i:j + 1])
            i = j + 1
            continue
        if text.startswith("/*", i):
            out.append((True, "".join(buf)))
            buf = []
            j = text.find("*/", i + 2)
            j = n if j == -1 else j + 2
            out.append((False, text[i:j]))
            i = j
            continue
        if text.startswith("//", i) and (i == 0 or text[i - 1] != ":"):
            out.append((True, "".join(buf)))
            buf = []
            j = text.find("\n", i)
            j = n if j == -1 else j
            out.append((False, text[i:j]))
            i = j
            continue
        buf.append(c)
        i += 1
    out.append((True, "".join(buf)))
    return out


def translate_code(code, used):
    def sub(m):
        s = m.group(1)
        if s in TR and s not in KEEP:
            used.add(s)
            return '"' + TR[s] + '"'
        return m.group(0)
    return STRING_RE.sub(sub, code)


def main():
    src = open(SRC, encoding="utf-8").read()

    # 1) cabeçalho em inglês
    start = src.index("(function MesmoTools(thisObj) {")
    body = src[start:]

    # 2) biblioteca de expressões em inglês (só se o painel ainda tiver uma)
    if "    var EXPRESSION_LIBRARY = [" in body:
        lib_start = body.index("    var EXPRESSION_LIBRARY = [")
        lib_end = body.index("\n    ];\n", lib_start) + len("\n    ];\n")
        lib_en = open(LIB_EN, encoding="utf-8").read()
        if not lib_en.endswith("\n"):
            lib_en += "\n"
        comment_start = body.rfind("    // ================================================================\n    // BIBLIOTECA", 0, lib_start)
        if comment_start != -1:
            lib_start = comment_start
        body = body[:lib_start] + lib_en + body[lib_end:]

    # 3) strings da interface
    used = set()
    parts = split_code_comments(body)
    out = []
    for is_code, chunk in parts:
        out.append(translate_code(chunk, used) if is_code else chunk)
    result = HEADER_EN + "".join(out)

    open(DST, "w", encoding="utf-8").write(result)

    # 4) relatório: strings que ainda parecem português
    leftovers = []
    check = result
    if "    var EXPRESSION_LIBRARY = [" in result:
        lib_s = result.index("    var EXPRESSION_LIBRARY = [")
        lib_e = result.index("\n    ];\n", lib_s)
        check = result[:lib_s] + result[lib_e:]
    # o C# e o PowerShell embutidos têm comentários em português: não são interface
    check = re.sub(r"// <(\w+_(?:CS|PS))>.*?// </\1>", "", check, flags=re.S)
    for is_code, chunk in split_code_comments(check):
        if not is_code:
            continue
        for m in STRING_RE.finditer(chunk):
            s = m.group(1)
            if s in KEEP or s in TR.values():
                continue
            if PT_HINT.search(s) and s not in leftovers:
                leftovers.append(s)

    unused = sorted(set(TR) - used)
    print("MesmoTools_EN.jsx gerado: %d textos traduzidos." % len(used))
    if unused and "-v" in sys.argv:
        print("Entradas da tabela que não apareceram no código (ok se o texto saiu):")
        for s in unused:
            print("   -", s)
    if leftovers:
        print("ATENÇÃO, possíveis textos em português sobrando:")
        for s in leftovers:
            print("   *", s)
        sys.exit(1)


if __name__ == "__main__":
    main()
