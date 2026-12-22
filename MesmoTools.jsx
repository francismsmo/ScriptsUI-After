/*
    MesmoTools.jsx
    MESMO TOOLS - painel ScriptUI único para Adobe After Effects.

    Abas:
    - Animação = Curvas + Explode + Font Randomizer (juntos na mesma tela)
    - Camadas = Criar + Anchor Point + Extract + Batidas
    - Comps = Ajustes + Duplicar + 3D / Blur (juntos na mesma tela)
    - Expressões: atalhos prontos + suas expressões favoritas

    Arquivos salvos em Folder.userData/MesmoTools/:
    - speed_curves.txt          (curvas)
    - expression_favorites.txt  (expressões)

    Versão atual: v2.20 (mude SCRIPT_VERSION a cada alteração: 2.21, 2.22...)
    Histórico completo em CHANGELOG.md.

    v2.20 - Font Randomizer na aba Animação: troca a fonte do texto a cada
            X frames, com a mesma altura em pixels e o centro no lugar.
    v2.19 - Botão BOUNCE nas Curvas: expressão de bounce (Elástico ou
            Quique) na propriedade selecionada, com sliders de ajuste.
    v2.18 - Pronto para o After Effects 27.0 (2027). Avisos longos são
            encurtados (o alert do After 27 no Windows corta mensagens
            grandes) e o Batidas acha o comando de áudio em mais idiomas.
            Novo instalador (pasta instalador/).
    v2.17 - Align/Distribute embaixo do Anchor Point; botão de resetar a
            curva; Shift trava o eixo no editor de curvas; adicionar e
            excluir expressões suas na aba Expressões.
    v2.16 - Expressões em lista: escolha, selecione as camadas e clique
            em APLICAR. O painel acha a propriedade e cria o que faltar.
    v2.15 - Volta a aba Expressões, compacta: dropdowns de categoria e
            expressão, código menor e ações em ícones.
    v2.14 - Interface compacta: botões e dropdowns menores, ícones; Curvas
            com modos Clássico | Valor | Velocidade; Explode e
            Anchor·Extract lado a lado; Criar e 3D/Blur com ícones; sai a
            aba Expressões e o botão Ler 1ª Comp.
    v2.13 - Curvas > Clássico: Entrada (<), Saída (>) e Ambos (×) com
            slider, campo e botão; easy ease por keyframe, ao vivo.
    v2.12 - Curvas: arraste mais leve; paths de máscara/shape e outros
            parâmetros com ease passam a funcionar.
    v2.11 - Criar Texto não vira mais "Texto 2"; erros dos botões
            aparecem com mensagem e linha.
    v2.10 - Versão em inglês (MesmoTools_EN.jsx); Null na Position com
            seleção só da camada e um único null para várias camadas.
    v2.09 - Novo painel Camadas: Criar, Null no atributo, Anchor Point
            3x3, Extract e Batidas.
    v2.08 - Curvas: modo Velocidade (speed graph); alça solta ao sair do
            editor; campos responsivos; desempenho.
    v2.07 - Barra de rolagem.
    v2.06 - Curvas: biblioteca em dropdown e editor ao vivo.
    v2.05 - Ferramentas de cada aba na mesma tela (lado a lado/empilhado,
            recolher/expandir).
    v2.04 - Visual lilás, abas agrupadas, miniaturas de curva quadradas.
    v2.03 - 3D/Blur: liga/desliga Motion Blur.
    v2.02 - Corrige erro ao abrir ("short" reservado); 18 atalhos de
            expressões com tutorial.
    v2.01 - Duplicar organiza em pasta + subpasta PRECOMPS_<sufixo>.
    v2.0  - Tudo num arquivo só, visual novo, aba Curvas.

    v1.1
    - Comps: timecode em 23,976 / 29,97 / 59,94 não perde mais frames
      ao ler e reaplicar a duração; aceita também "10s" e "250f".
    - Duplica: precomps repetidas são duplicadas uma vez só por cópia;
      com várias cópias, as comps do topo são numeradas.
    - Explode: layer auxiliar sempre removida; a original nunca é excluída
      se alguma peça falhar; as peças novas ficam selecionadas.
    - 3D: ignora câmeras, luzes e layers de áudio; conta só o que mudou.
    - Expressions: avisa quando a expressão aplicada dá erro no AE.
    - Comps: resumo da seleção atualiza ao voltar para a aba.
*/

(function MesmoTools(thisObj) {

    var SCRIPT_NAME = "Mesmo Tools";
    var SCRIPT_VERSION = "2.20";
    var suppressResizeSync = false;
    var lockedRatio = 16 / 9;

    function trimString(s) {
        return String(s).replace(/^\s+|\s+$/g, "");
    }

    function isComp(item) {
        return item && (item instanceof CompItem);
    }

    function getSelectedComps() {
        var out = [];
        if (!app.project) return out;

        var sel = app.project.selection;
        for (var i = 0; i < sel.length; i++) {
            if (isComp(sel[i])) out.push(sel[i]);
        }
        return out;
    }

    function pad2(n) {
        n = Math.floor(Math.abs(n));
        return (n < 10 ? "0" : "") + n;
    }

    function parseLocalizedNumber(s) {
        return parseFloat(trimString(s).replace(",", "."));
    }

    function isValidCustomFPSString(s) {
        return /^\d+([.,]\d{1,2})?$/.test(trimString(s));
    }

    function addStatus(parent, text) {
        var status = parent.add("statictext", undefined, text || "");
        status.alignment = ["fill", "top"];
        status.preferredSize.width = 40;
        uiColorText(status, THEME.textDim);
        return status;
    }

    // ================================================================
    // UI KIT — visual do Mesmo Tools
    // Tudo é desenhado com onDraw do ScriptUI: botões, navegação, seções.
    // Para mudar a cara do painel, comece pelas cores em THEME.
    // ================================================================

    var THEME = {
        accent:       [0.73, 0.60, 0.98, 1],  // lilás #BA99FA
        accentHover:  [0.82, 0.72, 1.00, 1],
        accentDown:   [0.60, 0.47, 0.86, 1],
        accentSoft:   [0.73, 0.60, 0.98, 0.25],
        text:         [0.91, 0.90, 0.94, 1],
        textDim:      [0.60, 0.58, 0.66, 1],
        textOnAccent: [0.11, 0.08, 0.17, 1],
        surface:      [0.22, 0.21, 0.25, 1],
        surfaceHover: [0.28, 0.26, 0.32, 1],
        surfaceDown:  [0.16, 0.15, 0.19, 1],
        well:         [0.13, 0.12, 0.15, 1],
        line:         [0.32, 0.30, 0.37, 1],
        grid:         [0.19, 0.18, 0.22, 1]
    };

    var FONT_CACHE = {};

    function uiFont(style, size) {
        var key = style + "_" + size;

        if (FONT_CACHE[key] === undefined) {
            try {
                FONT_CACHE[key] = ScriptUI.newFont(
                    "dialog",
                    ScriptUI.FontStyle[style] || ScriptUI.FontStyle.REGULAR,
                    size
                );
            } catch (e) {
                FONT_CACHE[key] = null;
            }
        }

        return FONT_CACHE[key];
    }

    function uiBrush(g, c) {
        return g.newBrush(g.BrushType.SOLID_COLOR, c);
    }

    function uiPen(g, c, w) {
        return g.newPen(g.PenType.SOLID_COLOR, c, w || 1);
    }

    function uiRoundRect(g, x, y, w, h, r) {
        r = Math.max(0, Math.min(r, w / 2, h / 2));
        g.newPath();

        if (r < 1) {
            g.rectPath(x, y, w, h);
            return;
        }

        var corners = [
            [x + w - r, y + r, -90],
            [x + w - r, y + h - r, 0],
            [x + r, y + h - r, 90],
            [x + r, y + r, 180]
        ];
        var steps = 2;
        var first = true;

        for (var c = 0; c < corners.length; c++) {
            for (var i = 0; i <= steps; i++) {
                var a = (corners[c][2] + 90 * i / steps) * Math.PI / 180;
                var px = corners[c][0] + r * Math.cos(a);
                var py = corners[c][1] + r * Math.sin(a);

                if (first) {
                    g.moveTo(px, py);
                    first = false;
                } else {
                    g.lineTo(px, py);
                }
            }
        }

        g.closePath();
    }

    // Medir texto é caro no ScriptUI: guarda o resultado por fonte + texto.
    var MEASURE_CACHE = {};
    var MEASURE_COUNT = 0;

    function uiMeasure(g, s, font) {
        var key = (font ? (font.name + font.size + font.style) : "") + "|" + s;
        var hit = MEASURE_CACHE[key];
        if (hit) return hit;

        var m = g.measureString(s, font);
        hit = [m[0], m[1]];

        if (MEASURE_COUNT > 2000) {
            MEASURE_CACHE = {};
            MEASURE_COUNT = 0;
        }
        MEASURE_CACHE[key] = hit;
        MEASURE_COUNT++;
        return hit;
    }

    function uiFit(g, s, font, maxW) {
        s = String(s);
        if (maxW <= 0) return "";
        if (uiMeasure(g, s, font)[0] <= maxW) return s;

        while (s.length > 1 && uiMeasure(g, s + "…", font)[0] > maxW) {
            s = s.substring(0, s.length - 1);
        }

        return s + "…";
    }

    function uiText(g, s, font, color, x, y, w, h, align) {
        var sz = uiMeasure(g, s, font);
        var tx = x + (w - sz[0]) / 2;

        if (align === "left") tx = x;
        else if (align === "right") tx = x + w - sz[0];

        g.drawString(s, uiPen(g, color), tx, y + (h - sz[1]) / 2, font);
    }

    // Força o ScriptUI a chamar onDraw de novo.
    function uiRedraw(el) {
        try {
            el.hide();
            el.show();
        } catch (e) {}
    }

    function uiColorText(st, color) {
        try {
            st.graphics.foregroundColor = st.graphics.newPen(
                st.graphics.PenType.SOLID_COLOR,
                color,
                1
            );
        } catch (e) {}
        return st;
    }

    /*
        Deixa o elemento encolher/esticar com o painel: sem largura mínima
        vinda do texto, ele ocupa o espaço que sobrar na linha.
    */
    function uiFlex(el, minW) {
        try {
            el.preferredSize.width = minW || 40;
            el.alignment = ["fill", el.alignment && el.alignment[1] ? el.alignment[1] : "center"];
        } catch (e) {}
        return el;
    }

    /*
        Aviso do After, mas curto: listas longas são cortadas.
        No After 27 (Windows), alert() pode cortar mensagens grandes no meio.
    */
    function uiAlert(msg) {
        var text = String(msg);
        var lines = text.split("\n");
        var MAX_LINES = 14;

        if (lines.length > MAX_LINES) {
            var rest = lines.length - (MAX_LINES - 1);
            lines = lines.slice(0, MAX_LINES - 1);
            lines.push("… (+" + rest + ")");
            text = lines.join("\n");
        }

        if (text.length > 900) text = text.substring(0, 880) + "…";

        alert(text, SCRIPT_NAME);
    }

    function uiLabel(parent, text) {
        return uiColorText(parent.add("statictext", undefined, text), THEME.textDim);
    }

    /*
        Botão desenhado.
        opts.primary: botão de ação principal (laranja)
        opts.width / opts.height / opts.tip
    */
    function uiButton(parent, label, opts) {
        opts = opts || {};

        var b = parent.add("button", undefined, label);
        b.mesmoPrimary = !!opts.primary;
        b.preferredSize.height = opts.height || (opts.primary ? 24 : 20);

        if (opts.width) b.preferredSize.width = opts.width;
        if (opts.tip) b.helpTip = opts.tip;

        b.onDraw = function (state) {
            var g = this.graphics;
            var w = this.size[0];
            var h = this.size[1];
            var bg;
            var fg;

            if (!this.enabled) {
                bg = THEME.surfaceDown;
                fg = THEME.textDim;
            } else if (this.mesmoPrimary) {
                bg = state.leftButtonPressed
                    ? THEME.accentDown
                    : (state.mouseOver ? THEME.accentHover : THEME.accent);
                fg = THEME.textOnAccent;
            } else {
                bg = state.leftButtonPressed
                    ? THEME.surfaceDown
                    : (state.mouseOver ? THEME.surfaceHover : THEME.surface);
                fg = THEME.text;
            }

            uiRoundRect(g, 0, 0, w, h, 4);
            g.fillPath(uiBrush(g, bg));

            if (!this.mesmoPrimary) {
                uiRoundRect(g, 0.5, 0.5, w - 1, h - 1, 4);
                g.strokePath(uiPen(g, state.mouseOver ? THEME.textDim : THEME.line, 1));
            }

            var font = uiFont(this.mesmoPrimary ? "BOLD" : "REGULAR", this.mesmoPrimary ? 12 : 11);
            uiText(g, uiFit(g, this.text, font, w - 10), font, fg, 0, 0, w, h);
        };

        return b;
    }


    // ---------------- ícones desenhados ----------------
    // Cada ícone desenha dentro de um quadrado (x, y, s) com a cor c.

    function iconPoly(g, pts, c, fill, w) {
        g.newPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
        g.closePath();
        if (fill) g.fillPath(uiBrush(g, c));
        else g.strokePath(uiPen(g, c, w || 1.5));
    }

    function iconStarPts(cx, cy, r1, r2, n) {
        var pts = [];
        for (var i = 0; i < n * 2; i++) {
            var r = i % 2 === 0 ? r1 : r2;
            var a = -Math.PI / 2 + i * Math.PI / n;
            pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
        }
        return pts;
    }

    var ICONS = {
        star: function (g, x, y, s, c) {
            iconPoly(g, iconStarPts(x + s / 2, y + s / 2 + 0.5, s * 0.5, s * 0.22, 5), c, true);
        },
        save: function (g, x, y, s, c) {
            g.newPath();
            g.rectPath(x + 1, y + 1, s - 2, s - 2);
            g.strokePath(uiPen(g, c, 1.5));
            g.newPath();
            g.rectPath(x + s * 0.3, y + 1, s * 0.4, s * 0.3);
            g.fillPath(uiBrush(g, c));
            g.newPath();
            g.rectPath(x + s * 0.25, y + s * 0.6, s * 0.5, s * 0.3);
            g.fillPath(uiBrush(g, c));
        },
        trash: function (g, x, y, s, c) {
            g.newPath();
            g.rectPath(x + 1, y + s * 0.18, s - 2, 1.6);
            g.rectPath(x + s * 0.38, y, s * 0.24, s * 0.18);
            g.fillPath(uiBrush(g, c));
            iconPoly(g, [[x + s * 0.18, y + s * 0.3], [x + s * 0.82, y + s * 0.3], [x + s * 0.74, y + s], [x + s * 0.26, y + s]], c, false, 1.5);
        },
        // easy ease do After: ampulheta
        classic: function (g, x, y, s, c) {
            iconPoly(g, [[x + 1, y + 1], [x + s - 1, y + 1], [x + s / 2, y + s / 2]], c, true);
            iconPoly(g, [[x + 1, y + s - 1], [x + s - 1, y + s - 1], [x + s / 2, y + s / 2]], c, true);
        },
        // curva de valor: S
        value: function (g, x, y, s, c) {
            uiStrokeCurve(g, {x1: 0.7, y1: 0, x2: 0.3, y2: 1}, x, y, s, s, [0, 1], c, 2);
        },
        // curva de velocidade: sino
        speed: function (g, x, y, s, c) {
            g.newPath();
            for (var i = 0; i <= 16; i++) {
                var t = i / 16;
                var v = Math.exp(-Math.pow((t - 0.5) * 3.6, 2));
                var px = x + t * s;
                var py = y + s - v * s;
                if (i === 0) g.moveTo(px, py);
                else g.lineTo(px, py);
            }
            g.strokePath(uiPen(g, c, 2));
        },
        text: function (g, x, y, s, c) {
            g.newPath();
            g.rectPath(x + 1, y + 1, s - 2, s * 0.2);
            g.rectPath(x + s / 2 - s * 0.11, y + 1, s * 0.22, s - 2);
            g.fillPath(uiBrush(g, c));
        },
        adjust: function (g, x, y, s, c) {
            g.newPath();
            g.ellipsePath(x + 1, y + 1, s - 2, s - 2);
            g.strokePath(uiPen(g, c, 1.5));
            var r = (s - 2) / 2;
            var cx = x + s / 2;
            var cy = y + s / 2;
            var pts = [];
            for (var i = 0; i <= 12; i++) {
                var a = -Math.PI / 2 + Math.PI * i / 12;
                pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
            }
            iconPoly(g, pts, c, true);
        },
        nullLayer: function (g, x, y, s, c) {
            g.newPath();
            g.rectPath(x + 1, y + 1, s - 2, s - 2);
            g.strokePath(uiPen(g, c, 1.5));
            g.newPath();
            g.rectPath(x + s / 2 - 0.75, y + s * 0.3, 1.5, s * 0.4);
            g.rectPath(x + s * 0.3, y + s / 2 - 0.75, s * 0.4, 1.5);
            g.fillPath(uiBrush(g, c));
        },
        solid: function (g, x, y, s, c) {
            uiRoundRect(g, x + 1, y + 1, s - 2, s - 2, 2);
            g.fillPath(uiBrush(g, c));
        },
        shape: function (g, x, y, s, c) {
            var pts = [];
            for (var i = 0; i < 5; i++) {
                var a = -Math.PI / 2 + i * 2 * Math.PI / 5;
                pts.push([x + s / 2 + s * 0.48 * Math.cos(a), y + s / 2 + 0.5 + s * 0.48 * Math.sin(a)]);
            }
            iconPoly(g, pts, c, true);
        },
        camera: function (g, x, y, s, c) {
            uiRoundRect(g, x, y + s * 0.25, s * 0.66, s * 0.5, 1.5);
            g.fillPath(uiBrush(g, c));
            iconPoly(g, [[x + s * 0.7, y + s / 2], [x + s, y + s * 0.25], [x + s, y + s * 0.75]], c, true);
        },
        light: function (g, x, y, s, c) {
            var cx = x + s / 2;
            var cy = y + s / 2;
            g.newPath();
            g.ellipsePath(cx - s * 0.2, cy - s * 0.2, s * 0.4, s * 0.4);
            g.fillPath(uiBrush(g, c));
            g.newPath();
            for (var i = 0; i < 8; i++) {
                var a = i * Math.PI / 4;
                g.moveTo(cx + Math.cos(a) * s * 0.32, cy + Math.sin(a) * s * 0.32);
                g.lineTo(cx + Math.cos(a) * s * 0.5, cy + Math.sin(a) * s * 0.5);
            }
            g.strokePath(uiPen(g, c, 1.5));
        },
        cube: function (g, x, y, s, c) {
            var cx = x + s / 2;
            var t = y + 1;
            var m = y + s * 0.3;
            var b = y + s - 1;
            var mid = y + s * 0.6;
            g.newPath();
            g.moveTo(cx, t); g.lineTo(x + s - 1, m); g.lineTo(x + s - 1, mid + s * 0.1);
            g.lineTo(cx, b); g.lineTo(x + 1, mid + s * 0.1); g.lineTo(x + 1, m); g.closePath();
            g.moveTo(x + 1, m); g.lineTo(cx, y + s * 0.55); g.lineTo(x + s - 1, m);
            g.moveTo(cx, y + s * 0.55); g.lineTo(cx, b);
            g.strokePath(uiPen(g, c, 1.5));
        },
        blur: function (g, x, y, s, c) {
            g.newPath();
            g.ellipsePath(x + s * 0.45, y + s * 0.2, s * 0.55, s * 0.6);
            g.fillPath(uiBrush(g, c));
            g.newPath();
            g.rectPath(x, y + s * 0.3, s * 0.38, 1.6);
            g.rectPath(x + s * 0.1, y + s * 0.5 - 0.8, s * 0.3, 1.6);
            g.rectPath(x, y + s * 0.7 - 1.6, s * 0.38, 1.6);
            g.fillPath(uiBrush(g, c));
        },
        explode: function (g, x, y, s, c) {
            var cells = [[0, 0], [0.55, 0], [0, 0.55], [0.55, 0.55]];
            for (var i = 0; i < cells.length; i++) {
                g.newPath();
                g.rectPath(x + cells[i][0] * s, y + cells[i][1] * s, s * 0.42, s * 0.42);
                g.fillPath(uiBrush(g, c));
            }
        },
        plus: function (g, x, y, s, c) {
            g.newPath();
            g.rectPath(x + s / 2 - 1, y + 1, 2, s - 2);
            g.rectPath(x + 1, y + s / 2 - 1, s - 2, 2);
            g.fillPath(uiBrush(g, c));
        },
        // capturar: mira
        capture: function (g, x, y, s, c) {
            g.newPath();
            g.ellipsePath(x + s * 0.18, y + s * 0.18, s * 0.64, s * 0.64);
            g.strokePath(uiPen(g, c, 1.5));
            g.newPath();
            g.rectPath(x + s / 2 - 0.75, y, 1.5, s * 0.3);
            g.rectPath(x + s / 2 - 0.75, y + s * 0.7, 1.5, s * 0.3);
            g.rectPath(x, y + s / 2 - 0.75, s * 0.3, 1.5);
            g.rectPath(x + s * 0.7, y + s / 2 - 0.75, s * 0.3, 1.5);
            g.fillPath(uiBrush(g, c));
        },
        beats: function (g, x, y, s, c) {
            var hs = [0.35, 0.8, 0.5, 1, 0.4];
            for (var i = 0; i < hs.length; i++) {
                g.newPath();
                g.rectPath(x + i * s / 5 + 0.5, y + s * (1 - hs[i]), s / 5 - 1.5, s * hs[i]);
                g.fillPath(uiBrush(g, c));
            }
        }
    };

    // Ícones do Align: barra de referência + dois blocos (como no painel Align do After).
    // axis "x" = alinha na horizontal (esquerda/centro/direita), "y" = na vertical.
    function iconAlign(g, x, y, s, c, axis, pos) {
        var b = uiBrush(g, c);
        var lens = [s * 0.82, s * 0.5];
        var th = Math.max(2, Math.round(s * 0.24));
        var off = [Math.round(s * 0.14), Math.round(s * 0.58)];
        var line = pos === 0 ? 0 : pos === 1 ? s - 1.5 : s / 2 - 0.75;

        g.newPath();
        if (axis === "x") g.rectPath(x + line, y, 1.5, s);
        else g.rectPath(x, y + line, s, 1.5);
        g.fillPath(b);

        for (var i = 0; i < 2; i++) {
            var len = lens[i];
            var start = pos === 0 ? 2 : pos === 1 ? s - 2 - len : (s - len) / 2;
            g.newPath();
            if (axis === "x") g.rectPath(x + start, y + off[i], len, th);
            else g.rectPath(x + off[i], y + start, th, len);
            g.fillPath(b);
        }
    }

    // Ícones do Distribute: dois blocos e uma linha passando na borda/centro de cada um.
    function iconDistribute(g, x, y, s, c, axis, pos) {
        var b = uiBrush(g, c);
        var th = Math.max(3, Math.round(s * 0.26));
        var len = s * 0.6;
        var starts = [Math.round(s * 0.08), Math.round(s * 0.66) - th + 2];

        for (var i = 0; i < 2; i++) {
            var st = starts[i];
            var ref = pos === 0 ? st : pos === 1 ? st + th - 1.5 : st + th / 2 - 0.75;

            g.newPath();
            if (axis === "y") {
                g.rectPath(x + (s - len) / 2, y + st, len, th);
            } else {
                g.rectPath(x + st, y + (s - len) / 2, th, len);
            }
            g.fillPath(b);

            g.newPath();
            if (axis === "y") g.rectPath(x, y + ref, s, 1.5);
            else g.rectPath(x + ref, y, 1.5, s);
            g.fillPath(b);
        }
    }

    (function () {
        var defs = [
            ["alignL", "x", 0, 0], ["alignHC", "x", 2, 0], ["alignR", "x", 1, 0],
            ["alignT", "y", 0, 0], ["alignVC", "y", 2, 0], ["alignB", "y", 1, 0],
            ["distT", "y", 0, 1], ["distVC", "y", 2, 1], ["distB", "y", 1, 1],
            ["distL", "x", 0, 1], ["distHC", "x", 2, 1], ["distR", "x", 1, 1]
        ];

        function make(d) {
            return function (g, x, y, s, c) {
                if (d[3]) iconDistribute(g, x, y, s, c, d[1], d[2]);
                else iconAlign(g, x, y, s, c, d[1], d[2]);
            };
        }

        for (var i = 0; i < defs.length; i++) ICONS[defs[i][0]] = make(defs[i]);
    })();

    // Resetar: seta circular.
    // Bounce: bolinha quicando em arcos cada vez menores.
    ICONS.bounce = function (g, x, y, s, c) {
        var floor = y + s - 1.5;
        var arcs = [[x + 1, x + s * 0.52, s * 0.78], [x + s * 0.52, x + s * 0.8, s * 0.38], [x + s * 0.8, x + s - 0.5, s * 0.16]];
        var pen = uiPen(g, c, 1.4);

        g.newPath();
        for (var a = 0; a < arcs.length; a++) {
            var x0 = arcs[a][0];
            var x1 = arcs[a][1];
            var hgt = arcs[a][2];
            for (var i = 0; i <= 8; i++) {
                var t = i / 8;
                var px = x0 + (x1 - x0) * t;
                var py = floor - hgt * 4 * t * (1 - t);
                if (a === 0 && i === 0) g.moveTo(px, py);
                else g.lineTo(px, py);
            }
        }
        g.strokePath(pen);

        g.newPath();
        g.ellipsePath(x + s * 0.5 - 2.5, floor - 5, 5, 5);
        g.fillPath(uiBrush(g, c));
    };

    ICONS.reset = function (g, x, y, s, c) {
        var cx = x + s / 2;
        var cy = y + s / 2 + 0.5;
        var r = s * 0.38;
        var i;

        g.newPath();
        for (i = 0; i <= 14; i++) {
            var a = (-60 + i * 20) * Math.PI / 180;
            var px = cx + r * Math.cos(a);
            var py = cy + r * Math.sin(a);
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }
        g.strokePath(uiPen(g, c, 1.6));

        // ponta da seta no começo do arco (lá em cima, à direita)
        var a0 = -60 * Math.PI / 180;
        var tx = cx + r * Math.cos(a0);
        var ty = cy + r * Math.sin(a0);
        g.newPath();
        g.moveTo(tx + 3, ty - 3.5);
        g.lineTo(tx + 1.5, ty + 2.5);
        g.lineTo(tx - 3.5, ty - 1);
        g.closePath();
        g.fillPath(uiBrush(g, c));
    };

    // Traço diagonal por cima: versão "desligar" do ícone.
    function iconSlash(g, x, y, s, c, bg) {
        g.newPath();
        g.moveTo(x - 1, y + s + 1);
        g.lineTo(x + s + 1, y - 1);
        g.strokePath(uiPen(g, bg, 4));
        g.newPath();
        g.moveTo(x - 1, y + s + 1);
        g.lineTo(x + s + 1, y - 1);
        g.strokePath(uiPen(g, c, 1.5));
    }

    /*
        Botão com ícone (e texto opcional ao lado).
        opts: {icon, label, tip, width, height, primary, off}
        off = desenha o ícone riscado (ação de desligar).
    */
    function uiIconButton(parent, opts) {
        var b = parent.add("button", undefined, opts.label || "");
        b.mesmoIcon = opts.icon;
        b.mesmoOff = !!opts.off;
        b.mesmoPrimary = !!opts.primary;
        b.preferredSize = [opts.width || 24, opts.height || 22];
        if (opts.tip) b.helpTip = opts.tip;

        b.onDraw = function (state) {
            var g = this.graphics;
            var w = this.size[0];
            var h = this.size[1];
            var bg;
            var fg;

            if (this.mesmoPrimary) {
                bg = state.leftButtonPressed ? THEME.accentDown : (state.mouseOver ? THEME.accentHover : THEME.accent);
                fg = THEME.textOnAccent;
            } else {
                bg = state.leftButtonPressed ? THEME.surfaceDown : (state.mouseOver ? THEME.surfaceHover : THEME.surface);
                fg = state.mouseOver ? THEME.text : THEME.textDim;
            }

            uiRoundRect(g, 0, 0, w, h, 4);
            g.fillPath(uiBrush(g, bg));

            var s = Math.min(h - 8, 14);
            var font = uiFont(this.mesmoPrimary ? "BOLD" : "REGULAR", 11);
            var label = this.text ? uiFit(g, this.text, font, w - s - 16) : "";
            var lw = label ? uiMeasure(g, label, font)[0] + 5 : 0;
            var ix = Math.round((w - s - lw) / 2);
            var iy = Math.round((h - s) / 2);

            if (ICONS[this.mesmoIcon]) ICONS[this.mesmoIcon](g, ix, iy, s, fg);
            if (this.mesmoOff) iconSlash(g, ix, iy, s, fg, bg);
            if (label) uiText(g, label, font, fg, ix + s + 5, 0, lw, h, "left");
        };

        return b;
    }

    /*
        Controle segmentado (um ativo por vez), com ícone + texto.
        items: [{value, label, icon, tip}]
    */
    function uiSegmented(parent, items, onSelect) {
        var row = parent.add("group");
        row.orientation = "row";
        row.alignment = ["fill", "top"];
        row.alignChildren = ["fill", "fill"];
        row.spacing = 2;

        var seg = {value: items[0].value, buttons: []};

        for (var i = 0; i < items.length; i++) {
            var b = row.add("button", undefined, items[i].label);
            b.mesmoValue = items[i].value;
            b.mesmoIcon = items[i].icon;
            b.preferredSize = [30, 22];
            b.helpTip = items[i].tip || items[i].label;

            b.onDraw = function (state) {
                var g = this.graphics;
                var w = this.size[0];
                var h = this.size[1];
                var active = seg.value === this.mesmoValue;
                var bg = active ? THEME.accent : (state.mouseOver ? THEME.surfaceHover : THEME.surface);
                var fg = active ? THEME.textOnAccent : (state.mouseOver ? THEME.text : THEME.textDim);

                uiRoundRect(g, 0, 0, w, h, 4);
                g.fillPath(uiBrush(g, bg));

                var s = 12;
                var font = uiFont(active ? "BOLD" : "REGULAR", 11);
                var label = uiFit(g, this.text, font, w - s - 14);
                if (label.length < 3) label = ""; // estreito: só o ícone
                var lw = label ? uiMeasure(g, label, font)[0] + 5 : 0;
                var ix = Math.round((w - s - lw) / 2);

                if (ICONS[this.mesmoIcon]) ICONS[this.mesmoIcon](g, ix, Math.round((h - s) / 2), s, fg);
                if (label) uiText(g, label, font, fg, ix + s + 5, 0, lw, h, "left");
            };

            b.onClick = function () {
                seg.select(this.mesmoValue);
            };

            seg.buttons.push(b);
        }

        seg.select = function (v, silent) {
            seg.value = v;
            uiRedraw(row);
            if (!silent && onSelect) onSelect(v);
        };

        return seg;
    }

    // Mostra/esconde sem deixar o espaço reservado (o ScriptUI guarda o espaço).
    function uiSetShown(el, shown) {
        el.visible = shown;
        el.maximumSize = shown ? [10000, 10000] : [10000, 0];
    }

    // As ferramentas pedem para o painel se reorganizar (ex.: trocar de modo).
    var RELAYOUT_HOOK = null;
    function requestRelayout() {
        if (RELAYOUT_HOOK) {
            try { RELAYOUT_HOOK(); } catch (e) {}
        }
    }

    /*
        Deixa tudo mais compacto: campos, dropdowns e checkboxes mais baixos
        e grupos com espaçamento menor (só onde ficou o padrão do ScriptUI).
    */
    function uiCompact(container) {
        var kids = container.children;
        for (var i = 0; i < kids.length; i++) {
            var k = kids[i];
            try {
                var t = k.type;
                if (t === "dropdownlist") {
                    k.preferredSize.height = 20;
                } else if (t === "edittext" && !(k.properties && k.properties.multiline)) {
                    k.preferredSize.height = 20;
                } else if (t === "checkbox") {
                    k.preferredSize.height = 18;
                } else if ((t === "group" || t === "panel") && k.spacing === 10) {
                    k.spacing = 4;
                }
            } catch (e) {}
            try {
                if (k.children && k.children.length) uiCompact(k);
            } catch (e2) {}
        }
    }

    /*
        Seção com título em caixa alta, marcador laranja e linha fina.
        Devolve o grupo de conteúdo (use como se fosse um panel).
    */
    function uiSection(parent, title) {
        var wrap = parent.add("group");
        wrap.orientation = "column";
        wrap.alignment = ["fill", "top"];
        wrap.alignChildren = ["fill", "top"];
        wrap.spacing = 3;
        wrap.margins = [0, 2, 0, 0];

        var head = wrap.add("group");
        head.alignment = ["fill", "top"];
        head.preferredSize = [100, 14];
        head.mesmoTitle = String(title).toUpperCase();

        head.onDraw = function () {
            var g = this.graphics;
            var w = this.size[0];
            var h = this.size[1];
            var font = uiFont("BOLD", 10);
            var sz = uiMeasure(g, this.mesmoTitle, font);

            g.newPath();
            g.rectPath(0, Math.round((h - 9) / 2), 3, 9);
            g.fillPath(uiBrush(g, THEME.accent));

            g.drawString(this.mesmoTitle, uiPen(g, THEME.textDim), 9, (h - sz[1]) / 2, font);

            var lx = 9 + sz[0] + 8;
            if (lx < w) {
                var ly = Math.round(h / 2) + 0.5;
                g.newPath();
                g.moveTo(lx, ly);
                g.lineTo(w, ly);
                g.strokePath(uiPen(g, THEME.line, 1));
            }
        };

        var body = wrap.add("group");
        body.orientation = "column";
        body.alignment = ["fill", "top"];
        body.alignChildren = ["fill", "top"];
        body.spacing = 4;
        body.margins = [2, 0, 0, 0];

        return body;
    }

    function bezierPoint(c, t) {
        var mt = 1 - t;
        var a = 3 * mt * mt * t;
        var b = 3 * mt * t * t;
        var d = t * t * t;

        return [a * c.x1 + b * c.x2 + d, a * c.y1 + b * c.y2 + d];
    }

    function curveYRange(c) {
        var lo = 0;
        var hi = 1;

        for (var i = 0; i <= 24; i++) {
            var p = bezierPoint(c, i / 24);
            if (p[1] < lo) lo = p[1];
            if (p[1] > hi) hi = p[1];
        }

        return [lo, hi];
    }

    function uiStrokeCurve(g, c, x, y, w, h, range, color, width) {
        var lo = range[0];
        var span = (range[1] - range[0]) || 1;

        g.newPath();

        for (var i = 0; i <= 40; i++) {
            var p = bezierPoint(c, i / 40);
            var px = x + p[0] * w;
            var py = y + h - (p[1] - lo) / span * h;

            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }

        g.strokePath(uiPen(g, color, width));
    }

    function uiHeader(parent) {
        var head = parent.add("group");
        head.alignment = ["fill", "top"];
        head.preferredSize = [200, 26];

        var logoCurve = {x1: 0.7, y1: 0, x2: 0.3, y2: 1};

        head.onDraw = function () {
            var g = this.graphics;
            var w = this.size[0];
            var h = this.size[1];
            var fBold = uiFont("BOLD", 14);
            var fReg = uiFont("REGULAR", 14);
            var fSmall = uiFont("REGULAR", 10);
            var ly = Math.round((h - 20) / 2);

            uiRoundRect(g, 0, ly, 20, 20, 5);
            g.fillPath(uiBrush(g, THEME.accent));
            uiStrokeCurve(g, logoCurve, 4, ly + 4, 12, 12, [0, 1], THEME.textOnAccent, 2);

            var s1 = "MESMO";
            var sz1 = uiMeasure(g, s1, fBold);
            g.drawString(s1, uiPen(g, THEME.text), 28, (h - sz1[1]) / 2, fBold);
            g.drawString("TOOLS", uiPen(g, THEME.accent), 28 + sz1[0] + 4, (h - sz1[1]) / 2, fReg);

            var v = "v" + SCRIPT_VERSION;
            var sv = uiMeasure(g, v, fSmall);
            g.drawString(v, uiPen(g, THEME.textDim), w - sv[0] - 2, (h - sv[1]) / 2, fSmall);
        };

        return head;
    }

    /*
        Navegação principal. items: [{label, abbr, tip}]
        Quando o painel fica estreito, cada aba mostra o rótulo curto.
    */
    function uiNav(parent, items, onSelect) {
        var row = parent.add("group");
        row.orientation = "row";
        row.alignment = ["fill", "top"];
        row.alignChildren = ["fill", "fill"];
        row.spacing = 2;
        row.margins = 0;

        var nav = {buttons: [], index: 0};

        for (var i = 0; i < items.length; i++) {
            var b = row.add("button", undefined, items[i].label);
            b.mesmoShort = items[i].abbr || items[i].label;
            b.mesmoIndex = i;
            b.preferredSize = [30, 24];
            b.helpTip = items[i].tip || items[i].label;

            b.onDraw = function (state) {
                var g = this.graphics;
                var w = this.size[0];
                var h = this.size[1];
                var active = nav.index === this.mesmoIndex;

                if (active) {
                    uiRoundRect(g, 0, 0, w, h - 3, 3);
                    g.fillPath(uiBrush(g, THEME.surface));
                    g.newPath();
                    g.rectPath(0, h - 3, w, 3);
                    g.fillPath(uiBrush(g, THEME.accent));
                } else {
                    if (state.mouseOver) {
                        uiRoundRect(g, 0, 0, w, h - 3, 3);
                        g.fillPath(uiBrush(g, THEME.surfaceDown));
                    }
                    g.newPath();
                    g.rectPath(0, h - 1, w, 1);
                    g.fillPath(uiBrush(g, THEME.line));
                }

                var font = uiFont(active ? "BOLD" : "REGULAR", 11);
                var s = this.text;
                if (uiMeasure(g, s, font)[0] > w - 8) s = this.mesmoShort;

                uiText(
                    g,
                    uiFit(g, s, font, w - 4),
                    font,
                    (active || state.mouseOver) ? THEME.text : THEME.textDim,
                    0, 0, w, h - 3
                );
            };

            b.onClick = function () {
                nav.select(this.mesmoIndex);
            };

            nav.buttons.push(b);
        }

        nav.select = function (idx) {
            nav.index = idx;
            uiRedraw(row);
            if (onSelect) onSelect(idx);
        };

        return nav;
    }

    /*
        Cabeçalho de ferramenta (clicável): seta + título.
        Clique recolhe/expande o conteúdo da ferramenta.
    */
    function uiToolHeader(parent, title) {
        var b = parent.add("button", undefined, title);
        b.alignment = ["fill", "top"];
        b.preferredSize = [120, 22];
        b.mesmoOpen = true;
        b.helpTip = "Clique para recolher ou expandir";

        b.onDraw = function (state) {
            var g = this.graphics;
            var w = this.size[0];
            var h = this.size[1];

            uiRoundRect(g, 0, 0, w, h, 4);
            g.fillPath(uiBrush(g, state.mouseOver ? THEME.surfaceHover : THEME.surface));

            g.newPath();
            g.rectPath(0, 0, 3, h);
            g.fillPath(uiBrush(g, THEME.accent));

            // seta: ▼ aberto, ▶ fechado
            var cx = 13;
            var cy = h / 2;
            g.newPath();
            if (this.mesmoOpen) {
                g.moveTo(cx - 4, cy - 2);
                g.lineTo(cx + 4, cy - 2);
                g.lineTo(cx, cy + 3);
            } else {
                g.moveTo(cx - 2, cy - 4);
                g.lineTo(cx + 3, cy);
                g.lineTo(cx - 2, cy + 4);
            }
            g.closePath();
            g.fillPath(uiBrush(g, THEME.accent));

            var font = uiFont("BOLD", 11);
            uiText(g, uiFit(g, this.text.toUpperCase(), font, w - 32), font, THEME.text, 24, 0, w - 28, h, "left");
        };

        return b;
    }

    var SETTINGS_SECTION = "MesmoTools";

    function loadSetting(key, fallback) {
        try {
            if (app.settings.haveSetting(SETTINGS_SECTION, key)) {
                return app.settings.getSetting(SETTINGS_SECTION, key);
            }
        } catch (e) {}
        return fallback;
    }

    function saveSetting(key, value) {
        try {
            app.settings.saveSetting(SETTINGS_SECTION, key, String(value));
        } catch (e) {}
    }

    var WRITE_HELP =
        "\n\nConfira em Preferências > Scripting & Expressions se a opção " +
        "\"Allow Scripts to Write Files and Access Network\" está ativada.";


    /*
        Timecode non-drop-frame, igual ao After Effects:
        os campos contam frames NOMINAIS (30 para 29,97; 24 para 23,976...),
        e a duração real em segundos é totalFrames / fps.
        Formatar e ler usando a mesma base garante ida e volta sem perder frames.
    */
    function parseTimecode(tc, fps) {
        tc = trimString(tc);

        var nominalFPS = Math.max(1, Math.round(fps));
        var totalFrames;

        // Atalhos: "10" ou "10s" = segundos; "250f" = frames.
        var mSec = tc.match(/^(\d+(?:[.,]\d+)?)\s*s?$/i);
        var mFrm = tc.match(/^(\d+)\s*f$/i);

        if (mFrm) {
            totalFrames = parseInt(mFrm[1], 10);
        } else if (mSec) {
            totalFrames = Math.round(parseLocalizedNumber(mSec[1]) * fps);
        } else {
            var m = tc.match(/^(\d+):([0-5]\d):([0-5]\d)[:;](\d{1,3})$/);
            if (!m) {
                throw new Error(
                    "Duração inválida. Use 0:00:00:00, segundos (10s) ou frames (250f)."
                );
            }

            var h = parseInt(m[1], 10);
            var min = parseInt(m[2], 10);
            var sec = parseInt(m[3], 10);
            var fr = parseInt(m[4], 10);

            if (fr >= nominalFPS) {
                throw new Error(
                    "O campo de frames (" + fr + ") precisa ser menor que " +
                    nominalFPS + " para " + fps + " fps."
                );
            }

            totalFrames = ((h * 3600) + (min * 60) + sec) * nominalFPS + fr;
        }

        var duration = totalFrames / fps;

        if (duration <= 0) {
            throw new Error("A duração precisa ser maior que zero.");
        }

        if (duration > 10800) {
            throw new Error("O After Effects limita composições a 3 horas.");
        }

        return duration;
    }

    function findRenderer(comp, friendlyName) {
        var available = comp.renderers;
        var candidates = [];

        if (friendlyName === "Classic 3D") {
            candidates = ["ADBE Advanced 3d", "ADBE Classic 3d", "Classic 3D"];
        } else if (friendlyName === "Advanced 3D") {
            candidates = ["ADBE Calder", "Advanced 3D"];
        } else if (friendlyName === "Cinema 4D") {
            candidates = ["ADBE Ernst", "ADBE Cinema 4d", "Cinema 4D"];
        }

        var i, j;
        for (i = 0; i < candidates.length; i++) {
            for (j = 0; j < available.length; j++) {
                if (available[j] === candidates[i]) return available[j];
            }
        }

        for (j = 0; j < available.length; j++) {
            var low = String(available[j]).toLowerCase();

            if (friendlyName === "Advanced 3D" && low.indexOf("calder") !== -1) {
                return available[j];
            }

            if (
                friendlyName === "Cinema 4D" &&
                (low.indexOf("ernst") !== -1 || low.indexOf("cinema") !== -1)
            ) {
                return available[j];
            }

            if (friendlyName === "Classic 3D" && low.indexOf("classic") !== -1) {
                return available[j];
            }
        }

        return null;
    }

    function buildCompsTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 5;
        tab.margins = [0, 3, 0, 0];

        var header = tab.add("group");
        header.orientation = "row";
        header.alignChildren = ["fill", "center"];

        var selectionText = uiFlex(header.add("statictext", undefined, "Selecione comps no Project."));

        var resizePanel = uiSection(tab, "Resolução");
        resizePanel.orientation = "column";
        resizePanel.alignChildren = ["fill", "top"];

        var cbResize = resizePanel.add("checkbox", undefined, "Aplicar Resize");

        var sizeRow = resizePanel.add("group");
        sizeRow.orientation = "row";
        sizeRow.alignChildren = ["left", "center"];

        uiLabel(sizeRow, "W:");
        var txtW = sizeRow.add("edittext", undefined, "1920");
        txtW.characters = 6;

        uiLabel(sizeRow, "H:");
        var txtH = sizeRow.add("edittext", undefined, "1080");
        txtH.characters = 6;

        uiLabel(sizeRow, "px");

        var cbLockRatio = resizePanel.add("checkbox", undefined, "Travar proporção");
        cbLockRatio.value = true;

        function updateLockedRatioFromFields() {
            var w = parseInt(txtW.text, 10);
            var h = parseInt(txtH.text, 10);
            if (w > 0 && h > 0) lockedRatio = w / h;
        }

        txtW.onChange = function () {
            if (suppressResizeSync || !cbLockRatio.value) return;
            var w = parseInt(txtW.text, 10);
            if (!isNaN(w) && w > 0 && lockedRatio > 0) {
                suppressResizeSync = true;
                txtH.text = String(Math.round(w / lockedRatio));
                suppressResizeSync = false;
            }
        };

        txtH.onChange = function () {
            if (suppressResizeSync || !cbLockRatio.value) return;
            var h = parseInt(txtH.text, 10);
            if (!isNaN(h) && h > 0 && lockedRatio > 0) {
                suppressResizeSync = true;
                txtW.text = String(Math.round(h * lockedRatio));
                suppressResizeSync = false;
            }
        };

        cbLockRatio.onClick = function () {
            if (cbLockRatio.value) updateLockedRatioFromFields();
        };

        updateLockedRatioFromFields();

        var fpsPanel = uiSection(tab, "Frame Rate");
        fpsPanel.orientation = "column";
        fpsPanel.alignChildren = ["fill", "top"];

        var cbFPS = fpsPanel.add("checkbox", undefined, "Aplicar Frame Rate");

        var fpsRow = fpsPanel.add("group");
        fpsRow.orientation = "row";
        fpsRow.alignChildren = ["left", "center"];

        uiLabel(fpsRow, "FPS:");

        var ddFPS = fpsRow.add(
            "dropdownlist",
            undefined,
            ["23,976", "24", "29,97", "30", "59,94", "60", "Custom"]
        );
        ddFPS.selection = 3;

        var txtCustomFPS = fpsRow.add("edittext", undefined, "30");
        txtCustomFPS.characters = 7;
        txtCustomFPS.enabled = false;

        function presetFPSFromIndex(index) {
            if (index === 0) return 23.976;
            if (index === 1) return 24;
            if (index === 2) return 29.97;
            if (index === 3) return 30;
            if (index === 4) return 59.94;
            if (index === 5) return 60;
            return null;
        }

        ddFPS.onChange = function () {
            var idx = ddFPS.selection ? ddFPS.selection.index : 3;
            var preset = presetFPSFromIndex(idx);
            txtCustomFPS.enabled = (preset === null);
            if (preset !== null) txtCustomFPS.text = String(preset).replace(".", ",");
        };

        function getRequestedFPS() {
            var idx = ddFPS.selection ? ddFPS.selection.index : 3;
            var preset = presetFPSFromIndex(idx);

            if (preset !== null) return preset;

            if (!isValidCustomFPSString(txtCustomFPS.text)) {
                throw new Error(
                    "FPS custom inválido. Use um valor de 4 a 300 com até 2 casas decimais."
                );
            }

            var fps = parseLocalizedNumber(txtCustomFPS.text);
            if (fps < 4 || fps > 300) {
                throw new Error("O FPS precisa estar entre 4 e 300.");
            }

            return fps;
        }

        var durationPanel = uiSection(tab, "Duração");
        durationPanel.orientation = "column";
        durationPanel.alignChildren = ["fill", "top"];

        var cbDuration = durationPanel.add("checkbox", undefined, "Aplicar Duração");

        var durationRow = durationPanel.add("group");
        durationRow.orientation = "row";
        durationRow.alignChildren = ["left", "center"];

        uiLabel(durationRow, "Tempo:");
        var txtDuration = durationRow.add("edittext", undefined, "0:00:10:00");
        uiFlex(txtDuration);
        uiLabel(durationRow, "ou 10s / 250f").helpTip = "Timecode H:MM:SS:FF, segundos (10s) ou frames (250f)";

        var rendererPanel = uiSection(tab, "Renderer 3D");
        rendererPanel.orientation = "column";
        rendererPanel.alignChildren = ["fill", "top"];

        var cbRenderer = rendererPanel.add("checkbox", undefined, "Aplicar 3D Renderer");

        var rendererRow = rendererPanel.add("group");
        rendererRow.orientation = "row";
        rendererRow.alignChildren = ["left", "center"];
        uiLabel(rendererRow, "Renderer:");

        var ddRenderer = rendererRow.add(
            "dropdownlist",
            undefined,
            ["Classic 3D", "Advanced 3D", "Cinema 4D"]
        );
        ddRenderer.selection = 0;

        var btnApply = uiButton(tab, "APLICAR NAS COMPS SELECIONADAS", {primary: true});

        var status = addStatus(tab, "Nenhuma alteração aplicada ainda.");

        function refreshSelectionText() {
            var comps = getSelectedComps();
            if (comps.length === 0) {
                selectionText.text = "Nenhuma composição selecionada.";
            } else if (comps.length === 1) {
                selectionText.text = "1 comp: " + comps[0].name;
            } else {
                selectionText.text = comps.length + " comps selecionadas.";
            }
        }


        btnApply.onClick = function () {
            var comps = getSelectedComps();

            if (comps.length === 0) {
                uiAlert("Selecione pelo menos uma composição no painel Project.");
                return;
            }

            if (!cbResize.value && !cbFPS.value && !cbDuration.value && !cbRenderer.value) {
                uiAlert("Ative pelo menos uma opção para aplicar.");
                return;
            }

            var newW = null;
            var newH = null;
            var requestedFPS = null;
            var requestedRenderer = null;

            if (cbResize.value) {
                newW = parseInt(txtW.text, 10);
                newH = parseInt(txtH.text, 10);

                if (
                    isNaN(newW) || isNaN(newH) ||
                    newW < 4 || newH < 4 ||
                    newW > 30000 || newH > 30000
                ) {
                    uiAlert("W e H precisam ser inteiros entre 4 e 30000 px.");
                    return;
                }
            }

            if (cbFPS.value) {
                try {
                    requestedFPS = getRequestedFPS();
                } catch (fpsErr) {
                    uiAlert(fpsErr.toString().replace("Error: ", ""));
                    return;
                }
            }

            if (cbRenderer.value) {
                requestedRenderer = ddRenderer.selection
                    ? ddRenderer.selection.text
                    : "Classic 3D";
            }

            var success = 0;
            var errors = [];

            app.beginUndoGroup("Mesmo Tools - Comps");

            try {
                for (var i = 0; i < comps.length; i++) {
                    var comp = comps[i];

                    try {
                        if (cbResize.value) {
                            comp.width = newW;
                            comp.height = newH;
                        }

                        var fpsForDuration = comp.frameRate;

                        if (cbFPS.value) {
                            comp.frameRate = requestedFPS;
                            fpsForDuration = comp.frameRate;

                            if (Math.abs(comp.frameRate - requestedFPS) > 0.01) {
                                throw new Error(
                                    "O After Effects não aceitou " +
                                    requestedFPS + " fps nesta composição."
                                );
                            }
                        }

                        if (cbDuration.value) {
                            var durationSeconds = parseTimecode(
                                txtDuration.text,
                                fpsForDuration
                            );

                            comp.duration = durationSeconds;

                            try {
                                if (
                                    comp.workAreaStart +
                                    comp.workAreaDuration >
                                    comp.duration
                                ) {
                                    comp.workAreaStart = 0;
                                    comp.workAreaDuration = comp.duration;
                                }
                            } catch (workErr) {}
                        }

                        if (cbRenderer.value) {
                            var rendererInternal = findRenderer(comp, requestedRenderer);

                            if (!rendererInternal) {
                                throw new Error(
                                    requestedRenderer +
                                    " não está disponível nesta instalação do After Effects."
                                );
                            }

                            comp.renderer = rendererInternal;
                        }

                        success++;

                    } catch (compErr) {
                        errors.push(
                            comp.name + ": " +
                            compErr.toString().replace("Error: ", "")
                        );
                    }
                }
            } finally {
                app.endUndoGroup();
            }

            refreshSelectionText();

            if (errors.length === 0) {
                status.text =
                    success + (success === 1 ? " comp atualizada." : " comps atualizadas.");
            } else {
                status.text =
                    success + " atualizada(s), " + errors.length + " com erro.";

                uiAlert(
                    "Processo concluído com alguns erros:\n\n" +
                    errors.join("\n")
                );
            }
        };

        tab.addEventListener("mouseover", refreshSelectionText);
        refreshSelectionText();

        return {refresh: refreshSelectionText};
    }

    function buildDuplicaTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 5;
        tab.margins = [0, 3, 0, 0];

        var pnlNaming = uiSection(tab, "Nome das cópias");
        pnlNaming.orientation = "column";
        pnlNaming.alignChildren = ["fill", "top"];

        var grpSfx = pnlNaming.add("group");
        var cbSfx = grpSfx.add("checkbox", undefined, "");
        cbSfx.value = true;

        var ddType = grpSfx.add("dropdownlist", undefined, ["Sufixo", "Prefixo"]);
        ddType.selection = 0;

        var txtSfx = grpSfx.add("edittext", undefined, "_Copy");
        uiFlex(txtSfx);

        var grpSrch = pnlNaming.add("group");
        var cbSrch = grpSrch.add("checkbox", undefined, "Buscar");

        var txtSrch = grpSrch.add("edittext", undefined, "");
        uiFlex(txtSrch);

        uiLabel(grpSrch, "trocar por");

        var txtRpl = grpSrch.add("edittext", undefined, "");
        uiFlex(txtRpl);

        var pnlOpts = uiSection(tab, "Opções");
        pnlOpts.orientation = "column";
        pnlOpts.alignChildren = ["fill", "top"];

        var folderRow = pnlOpts.add("group");
        folderRow.orientation = "row";
        folderRow.alignChildren = ["fill", "center"];

        var cbFolder = folderRow.add("checkbox", undefined, "Organizar na pasta");
        var txtFolderName = folderRow.add("edittext", undefined, "");
        txtFolderName.alignment = ["fill", "center"];
        uiFlex(txtFolderName);
        txtFolderName.helpTip = "Vazio = usa o sufixo sem o \"_\" (ex.: _v02 vira v02)";

        var cbPrecompFolder = pnlOpts.add(
            "checkbox",
            undefined,
            "Separar as precomps numa subpasta PRECOMPS"
        );
        uiFlex(cbPrecompFolder);

        var previewText = uiFlex(uiLabel(pnlOpts, ""));

        var cbExp = pnlOpts.add("checkbox", undefined, "Atualizar expressões");

        // Lembra as escolhas entre sessões.
        cbSfx.value = loadSetting("dupNaming", "1") === "1";
        ddType.selection = loadSetting("dupNameMode", "0") === "1" ? 1 : 0;
        txtSfx.text = loadSetting("dupAffix", "_v02");
        cbFolder.value = loadSetting("dupFolderOn", "1") === "1";
        txtFolderName.text = loadSetting("dupFolderName", "");
        cbPrecompFolder.value = loadSetting("dupPrecompFolder", "1") === "1";
        cbExp.value = loadSetting("dupExpressions", "1") === "1";

        function rememberDupSettings() {
            saveSetting("dupNaming", cbSfx.value ? "1" : "0");
            saveSetting("dupNameMode", ddType.selection && ddType.selection.index === 1 ? "1" : "0");
            saveSetting("dupAffix", txtSfx.text);
            saveSetting("dupFolderOn", cbFolder.value ? "1" : "0");
            saveSetting("dupFolderName", txtFolderName.text);
            saveSetting("dupPrecompFolder", cbPrecompFolder.value ? "1" : "0");
            saveSetting("dupExpressions", cbExp.value ? "1" : "0");
        }

        function usingSuffix() {
            return cbSfx.value && txtSfx.text !== "" &&
                !(ddType.selection && ddType.selection.index === 1);
        }

        function usingPrefix() {
            return cbSfx.value && txtSfx.text !== "" &&
                ddType.selection && ddType.selection.index === 1;
        }

        // "_v02" -> "v02"; vazio -> "Cópias"
        function resolvedFolderName() {
            var name = trimString(txtFolderName.text);
            if (name !== "") return name;

            if (cbSfx.value) {
                name = trimString(txtSfx.text).replace(/^[\s_\-.]+|[\s_\-.]+$/g, "");
                if (name !== "") return name;
            }

            return "Cópias";
        }

        function precompFolderName() {
            if (usingSuffix()) return "PRECOMPS" + txtSfx.text;
            if (usingPrefix()) return txtSfx.text + "PRECOMPS";
            return "PRECOMPS";
        }

        function refreshDupUI() {
            txtFolderName.enabled = cbFolder.value;
            cbPrecompFolder.enabled = cbFolder.value;
            cbPrecompFolder.text = "Separar as precomps numa subpasta " + precompFolderName();

            var sel = app.project ? app.project.selection : [];
            var sample = "Comp";
            for (var i = 0; sel && i < sel.length; i++) {
                if (sel[i] instanceof CompItem) {
                    sample = sel[i].name;
                    break;
                }
            }

            var compName = processName(sample);

            if (!cbFolder.value) {
                previewText.text = "Resultado: " + compName + "  (na mesma pasta da original)";
            } else if (cbPrecompFolder.value) {
                previewText.text =
                    "Resultado:  [" + resolvedFolderName() + "]  →  " + compName +
                    "  +  [" + precompFolderName() + "]";
            } else {
                previewText.text =
                    "Resultado:  [" + resolvedFolderName() + "]  →  " + compName + " + precomps";
            }

            previewText.helpTip = previewText.text; // texto completo ao passar o mouse
        }

        cbFolder.onClick = refreshDupUI;
        cbPrecompFolder.onClick = refreshDupUI;
        cbSfx.onClick = refreshDupUI;
        ddType.onChange = refreshDupUI;
        txtSfx.onChanging = refreshDupUI;
        txtFolderName.onChanging = refreshDupUI;
        cbSrch.onClick = refreshDupUI;
        txtSrch.onChanging = refreshDupUI;
        txtRpl.onChanging = refreshDupUI;

        var bottomGrp = tab.add("group");
        bottomGrp.orientation = "row";
        bottomGrp.alignment = ["fill", "top"];

        uiLabel(bottomGrp, "Cópias:");

        var copyCount = bottomGrp.add("edittext", undefined, "1");
        copyCount.characters = 4;

        var btnRun = uiButton(bottomGrp, "DUPLICAR SELECIONADAS", {primary: true});
        btnRun.alignment = ["fill", "center"];

        var status = addStatus(tab, "Selecione uma ou mais comps no Project.");

        function processName(oldName) {
            var newName = oldName;

            if (cbSrch.value && txtSrch.text !== "") {
                newName = newName.split(txtSrch.text).join(txtRpl.text);
            }

            if (usingPrefix()) newName = txtSfx.text + newName;
            else if (usingSuffix()) newName = newName + txtSfx.text;

            return newName;
        }

        /*
            cache: { compId: cópia } compartilhado durante UMA cópia completa.
            Uma precomp usada em várias layers (ou em várias comps selecionadas)
            é duplicada uma única vez e reaproveitada.
        */
        /*
            folders.top     -> pasta da comp principal (ou null = fica onde o AE pôs)
            folders.nested() -> pasta das precomps (criada só quando precisar)
        */
        function deepDupe(item, folders, cache, nameOverride, isTop) {
            if (!(item instanceof CompItem)) return item;

            var key = "c" + item.id;
            if (cache[key]) return cache[key];

            var newItem = item.duplicate();
            newItem.name = nameOverride || processName(item.name);
            cache[key] = newItem;

            var dest = isTop ? folders.top : folders.nested();
            if (dest) newItem.parentFolder = dest;

            for (var i = 1; i <= newItem.numLayers; i++) {
                var curLayer = newItem.layer(i);

                try {
                    if (curLayer.source instanceof CompItem) {
                        curLayer.replaceSource(
                            deepDupe(curLayer.source, folders, cache, null, false),
                            cbExp.value
                        );
                    }
                } catch (e) {}
            }

            return newItem;
        }

        function makeFolders(baseName, parent) {
            var folders = {top: null, sub: null};

            if (!cbFolder.value) {
                folders.nested = function () { return null; };
                return folders;
            }

            folders.top = app.project.items.addFolder(baseName);
            try { folders.top.parentFolder = parent; } catch (eP) {}

            folders.nested = function () {
                if (!cbPrecompFolder.value) return folders.top;
                if (!folders.sub) {
                    folders.sub = app.project.items.addFolder(precompFolderName());
                    folders.sub.parentFolder = folders.top;
                }
                return folders.sub;
            };

            return folders;
        }

        btnRun.onClick = function () {
            if (!app.project) {
                uiAlert("Nenhum projeto aberto.");
                return;
            }

            var sel = app.project.selection;

            if (!sel || sel.length === 0) {
                uiAlert("Selecione pelo menos uma composição no Project.");
                return;
            }

            var num = parseInt(copyCount.text, 10);
            if (isNaN(num) || num < 1 || num > 999) {
                uiAlert("Cópias precisa ser um número entre 1 e 999.");
                return;
            }

            var valid = [];
            for (var i = 0; i < sel.length; i++) {
                if (sel[i] instanceof CompItem) valid.push(sel[i]);
            }

            if (valid.length === 0) {
                uiAlert("A seleção não contém composições.");
                return;
            }

            app.beginUndoGroup("Duplica Mesmo");

            var made = 0;
            var precomps = 0;
            var baseFolder = resolvedFolderName();
            var parentFolder = app.project.rootFolder;
            try { parentFolder = valid[0].parentFolder; } catch (eParent) {}

            rememberDupSettings();

            try {
                // Cada rodada de cópia tem o próprio cache e as próprias pastas.
                // Com mais de 1 cópia, comps e pastas do topo ganham número.
                for (var c = 0; c < num; c++) {
                    var cache = {};
                    var tag = num > 1 ? " " + (c + 1) : "";
                    var folders = makeFolders(baseFolder + tag, parentFolder);

                    for (i = 0; i < valid.length; i++) {
                        deepDupe(valid[i], folders, cache, processName(valid[i].name) + tag, true);
                        made++;
                    }

                    for (var k in cache) {
                        if (cache.hasOwnProperty(k)) precomps++;
                    }
                }
            } finally {
                app.endUndoGroup();
            }

            precomps -= made;

            status.text =
                made + " comp(s) duplicada(s)" +
                (precomps > 0 ? " + " + precomps + " precomp(s)" : "") +
                (cbFolder.value ? " em \"" + baseFolder + "\"" : "") + ".";
        };
        tab.addEventListener("mouseover", function () {
            try { refreshDupUI(); } catch (e) {}
        });
        refreshDupUI();

        return {refresh: refreshDupUI};
    }

    function isTextLayer(layer) {
        if (!layer) return false;

        try {
            return layer.property("ADBE Text Properties") !== null &&
                   layer.property("ADBE Text Properties")
                        .property("ADBE Text Document") !== null;
        } catch (e) {
            return false;
        }
    }

    function getSourceTextProp(layer) {
        return layer
            .property("ADBE Text Properties")
            .property("ADBE Text Document");
    }

    function getTextDocAtTime(layer, t) {
        var p = getSourceTextProp(layer);

        try {
            return p.valueAtTime(t, false);
        } catch (e) {
            return p.value;
        }
    }

    function hasCharacterRange(doc) {
        try {
            return doc && typeof doc.characterRange === "function";
        } catch (e) {
            return false;
        }
    }

    function hasComposedLineRange(doc) {
        try {
            return doc &&
                   typeof doc.composedLineRange === "function" &&
                   typeof doc.composedLineCount !== "undefined";
        } catch (e) {
            return false;
        }
    }

    function isWhitespaceOnly(s) {
        return /^\s*$/.test(s);
    }

    function isLineBreakChar(ch) {
        return ch === "\r" || ch === "\n";
    }

    function nextUnicodeCharEnd(s, i) {
        var c1 = s.charCodeAt(i);

        if (c1 >= 0xD800 && c1 <= 0xDBFF && i + 1 < s.length) {
            var c2 = s.charCodeAt(i + 1);
            if (c2 >= 0xDC00 && c2 <= 0xDFFF) return i + 2;
        }

        return i + 1;
    }

    function cloneRangeDoc(layer, t, startIndex, endIndex) {
        var doc = getTextDocAtTime(layer, t);
        var originalText = doc.text;

        startIndex = Math.max(0, Math.min(startIndex, originalText.length));
        endIndex = Math.max(startIndex, Math.min(endIndex, originalText.length));

        if (hasCharacterRange(doc)) {
            try {
                if (endIndex < originalText.length) {
                    doc.characterRange(endIndex, -1).text = "";
                }

                if (startIndex > 0) {
                    doc.characterRange(0, startIndex).text = "";
                }

                return doc;
            } catch (e1) {}
        }

        doc.text = originalText.substring(startIndex, endIndex);
        return doc;
    }

    function setStaticSourceText(layer, doc) {
        var prop = getSourceTextProp(layer);

        try {
            while (prop.numKeys > 0) prop.removeKey(prop.numKeys);
        } catch (e) {}

        try {
            prop.expression = "";
        } catch (e2) {}

        prop.setValue(doc);
    }

    function getBaselineStartAndEnd(layer) {
        var doc = getSourceTextProp(layer).value;
        var b = null;

        try {
            b = doc.baselineLocs;
        } catch (e) {}

        if (
            b &&
            b.length >= 4 &&
            Math.abs(b[0]) < 1e30 &&
            Math.abs(b[1]) < 1e30
        ) {
            return {
                start: [b[0], b[1]],
                end: [b[2], b[3]]
            };
        }

        var r = layer.sourceRectAtTime(layer.containingComp.time, false);

        return {
            start: [r.left, r.top + r.height],
            end: [r.left + r.width, r.top + r.height]
        };
    }

    function getLineRanges(doc) {
        var text = doc.text;
        var out = [];
        var i, range, s, e;

        if (hasComposedLineRange(doc)) {
            try {
                for (i = 0; i < doc.composedLineCount; i++) {
                    range = doc.composedLineRange(i, i + 1);
                    s = range.characterStart;
                    e = range.characterEnd;

                    while (e > s && isLineBreakChar(text.charAt(e - 1))) e--;
                    while (s < e && isLineBreakChar(text.charAt(s))) s++;

                    out.push({
                        start: s,
                        end: e,
                        lineIndex: i
                    });
                }

                return out;
            } catch (e1) {
                out = [];
            }
        }

        var start = 0;

        for (i = 0; i <= text.length; i++) {
            if (i === text.length || isLineBreakChar(text.charAt(i))) {
                out.push({
                    start: start,
                    end: i,
                    lineIndex: out.length
                });

                if (text.charAt(i) === "\r" && text.charAt(i + 1) === "\n") i++;
                start = i + 1;
            }
        }

        return out;
    }

    function getOriginalLineBaseline(doc, lineIndex, layer) {
        var b = null;

        try {
            b = doc.baselineLocs;
        } catch (e) {}

        var k = lineIndex * 4;

        if (
            b &&
            b.length >= k + 4 &&
            Math.abs(b[k]) < 1e30 &&
            Math.abs(b[k + 1]) < 1e30
        ) {
            return {
                start: [b[k], b[k + 1]],
                end: [b[k + 2], b[k + 3]]
            };
        }

        var r = layer.sourceRectAtTime(layer.containingComp.time, false);

        return {
            start: [r.left, r.top + r.height],
            end: [r.left + r.width, r.top + r.height]
        };
    }

    function findLineForIndex(lineRanges, index) {
        for (var i = 0; i < lineRanges.length; i++) {
            if (index >= lineRanges[i].start && index < lineRanges[i].end) {
                return lineRanges[i];
            }
        }

        if (
            lineRanges.length &&
            index === lineRanges[lineRanges.length - 1].end
        ) {
            return lineRanges[lineRanges.length - 1];
        }

        return null;
    }

    function splitRangeAcrossLines(range, lineRanges) {
        var out = [];

        for (var i = 0; i < lineRanges.length; i++) {
            var s = Math.max(range.start, lineRanges[i].start);
            var e = Math.min(range.end, lineRanges[i].end);

            if (e > s) {
                out.push({
                    start: s,
                    end: e,
                    lineIndex: lineRanges[i].lineIndex,
                    lineStart: lineRanges[i].start,
                    lineEnd: lineRanges[i].end
                });
            }
        }

        return out;
    }

    function makeCharacterSegments(text, lines) {
        var out = [];
        var i = 0;

        while (i < text.length) {
            var e = nextUnicodeCharEnd(text, i);
            var chunk = text.substring(i, e);

            if (!isWhitespaceOnly(chunk)) {
                var line = findLineForIndex(lines, i);

                if (line) {
                    out.push({
                        start: i,
                        end: e,
                        lineIndex: line.lineIndex,
                        lineStart: line.start,
                        lineEnd: line.end
                    });
                }
            }

            i = e;
        }

        return out;
    }

    function makeWordSegments(text, lines) {
        var out = [];
        var re = /\S+/g;
        var m;

        while ((m = re.exec(text)) !== null) {
            var pieces = splitRangeAcrossLines(
                {start: m.index, end: m.index + m[0].length},
                lines
            );

            for (var i = 0; i < pieces.length; i++) out.push(pieces[i]);

            if (m[0].length === 0) re.lastIndex++;
        }

        return out;
    }

    function makeLineSegments(lines) {
        var out = [];

        for (var i = 0; i < lines.length; i++) {
            if (lines[i].end > lines[i].start) {
                out.push({
                    start: lines[i].start,
                    end: lines[i].end,
                    lineIndex: lines[i].lineIndex,
                    lineStart: lines[i].start,
                    lineEnd: lines[i].end
                });
            }
        }

        return out;
    }

    function pushCustomChunks(out, text, fromIndex, matchStart, matchEnd) {
        if (
            matchStart > fromIndex &&
            !isWhitespaceOnly(text.substring(fromIndex, matchStart))
        ) {
            out.push({start: fromIndex, end: matchStart});
        }

        if (
            matchEnd > matchStart &&
            !isWhitespaceOnly(text.substring(matchStart, matchEnd))
        ) {
            out.push({start: matchStart, end: matchEnd});
        }
    }

    function makeCustomWordRanges(text, word) {
        var out = [];
        var cursor = 0;
        var at;

        if (!word) return out;

        while ((at = text.indexOf(word, cursor)) !== -1) {
            pushCustomChunks(out, text, cursor, at, at + word.length);
            cursor = at + word.length;
        }

        if (
            cursor < text.length &&
            !isWhitespaceOnly(text.substring(cursor))
        ) {
            out.push({start: cursor, end: text.length});
        }

        return out;
    }

    function parseRegexInput(input) {
        if (!input) throw new Error("Informe uma expressão regular.");

        var pattern = input;
        var flags = "g";
        var lastSlash;

        if (input.charAt(0) === "/") {
            lastSlash = input.lastIndexOf("/");

            if (lastSlash > 0) {
                pattern = input.substring(1, lastSlash);
                flags = input.substring(lastSlash + 1);

                if (flags.indexOf("g") === -1) flags += "g";
            }
        }

        flags = flags.replace(/[^gim]/g, "");
        if (flags.indexOf("g") === -1) flags += "g";

        return new RegExp(pattern, flags);
    }

    function makeRegexRanges(text, input) {
        var re = parseRegexInput(input);
        var out = [];
        var cursor = 0;
        var m;

        while ((m = re.exec(text)) !== null) {
            var start = m.index;
            var end = m.index + m[0].length;

            pushCustomChunks(out, text, cursor, start, end);
            cursor = end;

            if (m[0].length === 0) {
                re.lastIndex++;
                cursor = Math.max(cursor, re.lastIndex);
            }
        }

        if (
            cursor < text.length &&
            !isWhitespaceOnly(text.substring(cursor))
        ) {
            out.push({start: cursor, end: text.length});
        }

        return out;
    }

    function normalizeCustomRangesToLines(ranges, lines) {
        var out = [];

        for (var i = 0; i < ranges.length; i++) {
            var pieces = splitRangeAcrossLines(ranges[i], lines);

            for (var j = 0; j < pieces.length; j++) {
                out.push(pieces[j]);
            }
        }

        return out;
    }

    function buildExplodeSegments(doc, mode, customValue) {
        var text = doc.text;
        var lines = getLineRanges(doc);

        if (mode === "characters") return makeCharacterSegments(text, lines);
        if (mode === "words") return makeWordSegments(text, lines);
        if (mode === "lines") return makeLineSegments(lines);

        if (mode === "custom word") {
            return normalizeCustomRangesToLines(
                makeCustomWordRanges(text, customValue),
                lines
            );
        }

        if (mode === "custom regular expression") {
            return normalizeCustomRangesToLines(
                makeRegexRanges(text, customValue),
                lines
            );
        }

        return [];
    }

    function measurePrefixAdvance(helper, sourceLayer, t, lineStart, segmentStart) {
        if (segmentStart <= lineStart) return [0, 0];

        var prefixDoc = cloneRangeDoc(sourceLayer, t, lineStart, segmentStart);
        setStaticSourceText(helper, prefixDoc);

        var b = getBaselineStartAndEnd(helper);

        return [
            b.end[0] - b.start[0],
            b.end[1] - b.start[1]
        ];
    }

    function offsetArrayProperty(prop, delta) {
        try {
            var i, v, nv;

            if (prop.numKeys > 0) {
                for (i = 1; i <= prop.numKeys; i++) {
                    v = prop.keyValue(i);

                    if (v instanceof Array) {
                        nv = v.slice(0);
                        if (nv.length > 0) nv[0] += delta[0];
                        if (nv.length > 1) nv[1] += delta[1];
                        if (nv.length > 2 && delta.length > 2) nv[2] += delta[2];
                        prop.setValueAtKey(i, nv);
                    }
                }
            } else {
                v = prop.value;

                if (v instanceof Array) {
                    nv = v.slice(0);
                    if (nv.length > 0) nv[0] += delta[0];
                    if (nv.length > 1) nv[1] += delta[1];
                    if (nv.length > 2 && delta.length > 2) nv[2] += delta[2];
                    prop.setValue(nv);
                }
            }
        } catch (e) {}
    }

    function shiftAnchorByLocalDelta(layer, visualDelta) {
        var anchor = layer
            .property("ADBE Transform Group")
            .property("ADBE Anchor Point");

        offsetArrayProperty(
            anchor,
            [-visualDelta[0], -visualDelta[1], 0]
        );
    }

    function cleanPieceName(pieceText) {
        var s = pieceText
            .replace(/[\r\n\t]+/g, " ")
            .replace(/^\s+|\s+$/g, "");

        if (s.length > 28) s = s.substring(0, 25) + "...";

        return s || "Text";
    }

    function createExplodedPiece(sourceLayer, helper, originalDoc, segment, t) {
        var lineBaseline = getOriginalLineBaseline(
            originalDoc,
            segment.lineIndex,
            sourceLayer
        );

        var prefixAdvance = measurePrefixAdvance(
            helper,
            sourceLayer,
            t,
            segment.lineStart,
            segment.start
        );

        var desiredBaseline = [
            lineBaseline.start[0] + prefixAdvance[0],
            lineBaseline.start[1] + prefixAdvance[1]
        ];

        var pieceDoc = cloneRangeDoc(
            sourceLayer,
            t,
            segment.start,
            segment.end
        );

        var newLayer = sourceLayer.duplicate();
        setStaticSourceText(newLayer, pieceDoc);

        var natural = getBaselineStartAndEnd(newLayer).start;

        shiftAnchorByLocalDelta(
            newLayer,
            [
                desiredBaseline[0] - natural[0],
                desiredBaseline[1] - natural[1]
            ]
        );

        try {
            newLayer.name = cleanPieceName(pieceDoc.text);
        } catch (e) {}

        return newLayer;
    }

    function reorderExplodedLayers(created, sourceLayer, layerOrder, rtlText) {
        var ordered = created.slice(0);
        var i;

        if (rtlText) ordered.reverse();

        if (layerOrder === "topToBottom") {
            var anchorTop = sourceLayer;

            for (i = ordered.length - 1; i >= 0; i--) {
                try {
                    ordered[i].moveBefore(anchorTop);
                    anchorTop = ordered[i];
                } catch (e1) {}
            }
        } else {
            var anchorBottom = sourceLayer;

            for (i = 0; i < ordered.length; i++) {
                try {
                    ordered[i].moveBefore(anchorBottom);
                    anchorBottom = ordered[i];
                } catch (e2) {}
            }
        }
    }

    function isUnsupportedText(doc) {
        try {
            if (
                typeof LineOrientation !== "undefined" &&
                doc.lineOrientation !== LineOrientation.HORIZONTAL
            ) {
                return "texto vertical não é suportado.";
            }
        } catch (e1) {}

        try {
            var j = doc.justification;
            var PJ = ParagraphJustification;
            if (
                j === PJ.FULL_JUSTIFY_LASTLINE_LEFT ||
                j === PJ.FULL_JUSTIFY_LASTLINE_RIGHT ||
                j === PJ.FULL_JUSTIFY_LASTLINE_CENTER ||
                j === PJ.FULL_JUSTIFY_LASTLINE_FULL ||
                j === PJ.MULTIPLE_JUSTIFICATIONS
            ) {
                return "texto justificado não é suportado.";
            }
        } catch (e2) {}

        return null;
    }

    function explodeSelectedText(opts) {
        var comp = app.project ? app.project.activeItem : null;

        if (!isComp(comp)) {
            uiAlert("Abra uma composição e selecione uma ou mais camadas de texto.");
            return {pieces: 0, skipped: 0, failed: 0, keptOriginals: 0};
        }

        var selected = comp.selectedLayers;
        var textLayers = [];

        for (var i = 0; i < selected.length; i++) {
            if (isTextLayer(selected[i])) textLayers.push(selected[i]);
        }

        if (textLayers.length === 0) {
            uiAlert("Nenhuma camada de texto selecionada.");
            return {pieces: 0, skipped: selected.length, failed: 0, keptOriginals: 0};
        }

        var totalPieces = 0;
        var skipped = 0;
        var failedPieces = 0;
        var keptOriginals = 0;
        var allCreated = [];

        app.beginUndoGroup("Explode Mesmo");

        try {
            for (i = 0; i < textLayers.length; i++) {
                var layer = textLayers[i];
                var doc = getTextDocAtTime(layer, comp.time);
                var segments;
                var unsupported = isUnsupportedText(doc);

                if (unsupported) {
                    skipped++;
                    uiAlert("'" + layer.name + "' foi ignorada: " + unsupported);
                    continue;
                }

                try {
                    segments = buildExplodeSegments(
                        doc,
                        opts.split,
                        opts.splitWord
                    );
                } catch (segErr) {
                    skipped++;
                    uiAlert(
                        "Erro em '" + layer.name + "':\n" +
                        segErr.toString().replace("Error: ", "")
                    );
                    continue;
                }

                if (!segments || segments.length === 0) {
                    skipped++;
                    continue;
                }

                var helper = layer.duplicate();
                var created = [];

                try {
                    try {
                        helper.name = "__EXPLODE_MESMO_MEASURE__";
                        helper.shy = true;
                    } catch (e0) {}

                    for (var j = 0; j < segments.length; j++) {
                        try {
                            created.push(
                                createExplodedPiece(
                                    layer,
                                    helper,
                                    doc,
                                    segments[j],
                                    comp.time
                                )
                            );
                        } catch (pieceErr) {
                            failedPieces++;
                        }
                    }
                } finally {
                    // A layer auxiliar nunca pode sobrar na comp.
                    try { helper.remove(); } catch (e1) {}
                }

                if (created.length === 0) {
                    // Nada foi criado: preserva a original mesmo com "Excluir" ativo.
                    skipped++;
                    continue;
                }

                reorderExplodedLayers(
                    created,
                    layer,
                    opts.layerOrder,
                    opts.rtlText
                );

                totalPieces += created.length;
                for (var k = 0; k < created.length; k++) allCreated.push(created[k]);

                if (opts.deleteOriginal && created.length === segments.length) {
                    try {
                        layer.remove();
                    } catch (e2) {}
                } else if (opts.deleteOriginal) {
                    keptOriginals++;
                }
            }

            // Deixa selecionadas só as peças novas, prontas para animar.
            try {
                for (i = 0; i < textLayers.length; i++) {
                    try { textLayers[i].selected = false; } catch (eSel) {}
                }
                for (i = 0; i < allCreated.length; i++) allCreated[i].selected = true;
            } catch (eSel2) {}

        } finally {
            app.endUndoGroup();
        }

        return {
            pieces: totalPieces,
            skipped: skipped,
            failed: failedPieces,
            keptOriginals: keptOriginals
        };
    }

    function buildExplodeTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 5;
        tab.margins = [0, 3, 0, 0];

        // Duas colunas: o que dividir | opções
        var cols = tab.add("group");
        cols.orientation = "row";
        cols.alignChildren = ["fill", "top"];
        cols.spacing = 10;

        var splitPanel = uiSection(cols, "Dividir");
        splitPanel.orientation = "column";
        splitPanel.alignChildren = ["fill", "top"];
        splitPanel.parent.preferredSize.width = 60;

        var ddMode = splitPanel.add(
            "dropdownlist",
            undefined,
            [
                "Letras",
                "Palavras",
                "Linhas",
                "Palavra específica",
                "Expressão regular (regex)"
            ]
        );
        ddMode.selection = 0;
        uiFlex(ddMode);
        ddMode.helpTip = "Dividir em";

        var customGroup = splitPanel.add("group");
        customGroup.orientation = "row";
        customGroup.alignChildren = ["fill", "center"];
        customGroup.spacing = 4;

        var customLabel = uiLabel(customGroup, "Valor:");

        var txtCustom = customGroup.add("edittext", undefined, "");
        uiFlex(txtCustom);

        var optionsPanel = uiSection(cols, "Opções");
        optionsPanel.orientation = "column";
        optionsPanel.alignChildren = ["fill", "top"];
        optionsPanel.parent.preferredSize.width = 60;

        var cbDelete = uiFlex(optionsPanel.add("checkbox", undefined, "Excluir original"));
        cbDelete.helpTip = "Excluir camada original";

        var cbRTL = uiFlex(optionsPanel.add("checkbox", undefined, "Texto RTL"));
        cbRTL.helpTip = "Texto RTL (direita para esquerda)";

        var ddOrder = optionsPanel.add(
            "dropdownlist",
            undefined,
            ["De cima para baixo", "De baixo para cima"]
        );
        ddOrder.selection = 0;
        uiFlex(ddOrder);
        ddOrder.helpTip = "Ordem das layers:";

        var btnApply = uiIconButton(tab, {icon: "explode", label: "EXPLODIR TEXTO", primary: true, height: 24});
        btnApply.alignment = ["fill", "top"];

        var status = addStatus(tab, "Selecione uma ou mais camadas de texto.");

        function refreshCustomState() {
            var idx = ddMode.selection ? ddMode.selection.index : 0;

            customGroup.enabled = idx >= 3;

            if (idx === 3) customLabel.text = "Palavra:";
            else if (idx === 4) customLabel.text = "Regex:";
            else customLabel.text = "Valor:";
        }

        function modeFromIndex(idx) {
            if (idx === 1) return "words";
            if (idx === 2) return "lines";
            if (idx === 3) return "custom word";
            if (idx === 4) return "custom regular expression";
            return "characters";
        }

        ddMode.onChange = refreshCustomState;
        refreshCustomState();

        btnApply.onClick = function () {
            var mode = modeFromIndex(
                ddMode.selection ? ddMode.selection.index : 0
            );

            if (
                (mode === "custom word" ||
                 mode === "custom regular expression") &&
                txtCustom.text === ""
            ) {
                uiAlert(
                    mode === "custom word"
                        ? "Digite a palavra que deseja isolar."
                        : "Digite uma expressão regular."
                );
                return;
            }

            var result = explodeSelectedText({
                split: mode,
                splitWord: txtCustom.text,
                rtlText: cbRTL.value,
                deleteOriginal: cbDelete.value,
                layerOrder:
                    ddOrder.selection && ddOrder.selection.index === 1
                        ? "bottomToTop"
                        : "topToBottom"
            });

            status.text =
                result.pieces + " layer(s) criada(s)" +
                (result.skipped ? " | " + result.skipped + " ignorada(s)" : "") +
                (result.failed ? " | " + result.failed + " peça(s) falharam" : "") +
                ".";

            if (result.keptOriginals) {
                uiAlert(
                    "Algumas peças não puderam ser criadas, então " +
                    result.keptOriginals +
                    " camada(s) original(is) foram mantidas para você não perder o texto."
                );
            }
        };
    }

    // ================================================================
    // FONT RANDOMIZER — troca a fonte do texto a cada X frames
    // Cada fonte é medida (sourceRectAtTime) e o tamanho corrigido, para a
    // letra ficar sempre com a mesma altura em pixels da original. Uma
    // expressão no Anchor Point mantém o centro da letra no lugar.
    // FONT_MARK e FONT_EXPR_TAG são os mesmos do script avulso
    // "Font Randomizer.jsx": o Limpar também desfaz o que ele criou.
    // ================================================================

    var FONT_MARK = "[FontRandomizer]";
    var FONT_EXPR_TAG = "// FontRandomizer";
    var FONT_MAX_VARIATIONS = 500;

    // Fontes de símbolo/ícone, que não desenham letras.
    var FONT_SYMBOL_RE = /wingding|webding|symbol|marlett|dingbat|mdl2|fluent icons|emoji|bookshelf|mt extra|font ?awesome|material icons|ornament|\bicons?\b/i;

    // Usada só quando o After não tem app.fonts (antes do 2024).
    var FONT_FALLBACK = [
        "ArialMT", "Arial-BoldMT", "Arial-ItalicMT", "Arial-Black",
        "TimesNewRomanPSMT", "TimesNewRomanPS-BoldMT", "TimesNewRomanPS-ItalicMT",
        "Georgia", "Georgia-Bold", "Georgia-Italic",
        "Verdana", "Verdana-Bold", "Tahoma", "Tahoma-Bold",
        "TrebuchetMS", "TrebuchetMS-Bold", "CourierNewPSMT", "CourierNewPS-BoldMT",
        "Impact", "ComicSansMS", "ComicSansMS-Bold",
        "SegoeUI", "SegoeUI-Bold", "SegoeUI-Black", "SegoeUI-Light", "SegoePrint", "SegoeScript",
        "Calibri", "Calibri-Bold", "Cambria", "Cambria-Bold", "Candara", "Candara-Bold",
        "Consolas", "Consolas-Bold", "Constantia", "Constantia-Bold", "Corbel", "Corbel-Bold",
        "FranklinGothic-Medium", "PalatinoLinotype-Roman", "PalatinoLinotype-Bold",
        "Gabriola", "LucidaConsole", "Bahnschrift", "InkFree", "Ebrima", "Gadugi",
        "SitkaText", "SitkaText-Bold", "Sylfaen", "MVBoli", "LeelawadeeUI", "NirmalaUI"
    ];

    function fontAnchorProp(layer) {
        return layer.property("ADBE Transform Group").property("ADBE Anchor Point");
    }

    function fontMeasure(layer, t) {
        var r = layer.sourceRectAtTime(t, false);
        return {
            w: r.width,
            h: r.height,
            cx: r.left + r.width / 2,
            cy: r.top + r.height / 2
        };
    }

    function fontRemoveKeys(prop) {
        for (var k = prop.numKeys; k >= 1; k--) prop.removeKey(k);
    }

    // ---- fonte, tamanho e expressão originais, guardados no comentário da camada

    function fontCommentLines(layer) {
        return String(layer.comment || "").split(/\r\n|\r|\n/);
    }

    function fontReadMark(layer) {
        var lines = fontCommentLines(layer);
        for (var i = 0; i < lines.length; i++) {
            if (lines[i].indexOf(FONT_MARK) !== 0) continue;

            var data = {};
            var pairs = lines[i].substr(FONT_MARK.length).split("&");
            for (var p = 0; p < pairs.length; p++) {
                var kv = pairs[p].split("=");
                if (kv.length === 2) data[kv[0]] = decodeURIComponent(kv[1]);
            }
            return {
                font: data.font,
                size: parseFloat(data.size),
                expr: data.expr || "",
                exprOn: data.exprOn === "1"
            };
        }
        return null;
    }

    function fontStripMark(layer) {
        var lines = fontCommentLines(layer);
        var out = [];
        for (var i = 0; i < lines.length; i++) {
            if (lines[i].indexOf(FONT_MARK) !== 0) out.push(lines[i]);
        }
        layer.comment = out.join("\n").replace(/\n+$/, "");
    }

    function fontWriteMark(layer, font, size, expr, exprOn) {
        fontStripMark(layer);
        var line = FONT_MARK +
            "font=" + encodeURIComponent(font) +
            "&size=" + encodeURIComponent(String(size)) +
            "&expr=" + encodeURIComponent(expr || "") +
            "&exprOn=" + (exprOn ? "1" : "0");
        var c = String(layer.comment || "");
        layer.comment = c.length ? (c + "\n" + line) : line;
    }

    // Nomes PostScript instalados, já sem símbolos, ausentes e a fonte original.
    // O teste de glifo fica para a hora do sorteio (é lento com muitas fontes).
    function fontCandidates(excludePS) {
        var list = [];
        var seen = {};
        var groups = null;
        try { groups = app.fonts.allFonts; } catch (e) {}

        for (var g = 0; groups && g < groups.length; g++) {
            var grp = groups[g];
            var items = (grp && grp.postScriptName === undefined && grp.length !== undefined) ? grp : [grp];

            for (var f = 0; f < items.length; f++) {
                try {
                    var fo = items[f];
                    var ps = fo.postScriptName;
                    if (fo.isSubstitute || !ps || ps === excludePS || seen["_" + ps]) continue;
                    if (ps.charAt(0) === "@") continue; // fontes verticais do Windows
                    if (FONT_SYMBOL_RE.test(String(fo.familyName || "")) || FONT_SYMBOL_RE.test(ps)) continue;
                    seen["_" + ps] = true;
                    list.push({ps: ps, obj: fo});
                } catch (e2) {}
            }
        }

        if (!list.length) {
            for (var i = 0; i < FONT_FALLBACK.length; i++) {
                if (FONT_FALLBACK[i] !== excludePS) list.push({ps: FONT_FALLBACK[i], obj: null});
            }
        }

        for (var n = list.length - 1; n > 0; n--) {
            var j = Math.floor(Math.random() * (n + 1));
            var tmp = list[n];
            list[n] = list[j];
            list[j] = tmp;
        }
        return list;
    }

    function fontHasGlyphs(fontObj, chars) {
        try {
            if (fontObj && typeof fontObj.hasGlyphsFor === "function") return !!fontObj.hasGlyphsFor(chars);
        } catch (e) {}
        return true; // sem como saber: a medição decide
    }

    function clearFontLayer(layer) {
        var info = fontReadMark(layer);
        if (!info) return false;

        var st = getSourceTextProp(layer);
        var anchor = fontAnchorProp(layer);

        fontRemoveKeys(st);
        var d = st.value;
        d.font = info.font;
        d.fontSize = info.size;
        st.setValue(d);

        if (String(anchor.expression).indexOf(FONT_EXPR_TAG) === 0) {
            anchor.expression = info.expr;
            if (info.expr) anchor.expressionEnabled = info.exprOn;
        }

        fontStripMark(layer);
        return true;
    }

    // Devolve {fonts, keys} ou lança Error com o motivo de ter pulado a camada.
    function randomizeFontLayer(layer, comp, opts) {
        var st = getSourceTextProp(layer);
        var anchor = fontAnchorProp(layer);
        var start = layer.inPoint;

        if (layer.locked) throw new Error("camada bloqueada.");
        if (st.expression && st.expressionEnabled) {
            throw new Error("o Source Text tem uma expressão.");
        }

        var already = !!fontReadMark(layer);
        var doc = already || !st.numKeys ? st.value : st.valueAtTime(start, false);

        if (doc.boxText) throw new Error("texto em caixa não é suportado (use texto de clique).");
        var chars = String(doc.text).replace(/[\s\u0003]/g, "");
        if (!chars.length) throw new Error("camada sem texto.");

        if (already) {
            clearFontLayer(layer); // novo sorteio, a partir da fonte original
        } else {
            if (st.numKeys > 0 && !confirm(
                "\"" + layer.name + "\"" + " já tem keyframes de Source Text. Substituir por fontes aleatórias?\n(o Limpar não traz essas keyframes de volta, só o Ctrl+Z)"
            )) throw new Error("pulada.");

            if (anchor.expression && !confirm(
                "\"" + layer.name + "\"" + " tem uma expressão no Anchor Point. Substituir?\n(o Limpar devolve a expressão)"
            )) throw new Error("pulada.");

            if (st.numKeys > 0) {
                fontRemoveKeys(st);
                st.setValue(doc);
            }
        }

        doc = st.value;
        var origFont = doc.font;
        var origSize = doc.fontSize;
        var m0 = fontMeasure(layer, start);
        if (m0.h <= 0.0001) throw new Error("não consegui medir a letra.");

        // Gravado antes de mexer: se algo falhar no meio, dá para desfazer.
        fontWriteMark(layer, origFont, origSize, anchor.expression, anchor.expressionEnabled);

        try {
            var list = fontCandidates(origFont);
            var chosen = [];

            for (var i = 0; i < list.length && chosen.length < opts.count; i++) {
                if (!fontHasGlyphs(list[i].obj, chars)) continue;

                try {
                    doc.font = list[i].ps;
                    doc.fontSize = origSize;
                    st.setValue(doc);
                    if (st.value.font !== list[i].ps) continue; // não instalada

                    var size = origSize;
                    var ok = true;

                    // 1ª medida acha o tamanho; a 2ª corrige o arredondamento.
                    for (var pass = 0; pass < 2 && ok; pass++) {
                        var m = fontMeasure(layer, start);
                        ok = m.h > 0.5 && m.w > 0.5;
                        if (!ok) break;
                        size = size * (m0.h / m.h);
                        ok = size >= 0.1 && size <= 1296; // limites do After
                        if (!ok) break;
                        doc.fontSize = size;
                        st.setValue(doc);
                    }

                    if (ok) chosen.push({font: list[i].ps, size: size});
                } catch (eFont) {}
            }

            if (!chosen.length) throw new Error("nenhuma fonte serve para esse texto.");

            var fonts = chosen.length;
            if (opts.back) chosen.push({font: origFont, size: origSize});

            doc.font = origFont;
            doc.fontSize = origSize;
            st.setValue(doc);

            var step = opts.frames * comp.frameDuration;
            var total = chosen.length;
            if (opts.loop) {
                total = Math.max(1, Math.ceil((layer.outPoint - start) / step - 0.001));
            }

            // Keyframes de Source Text são sempre hold.
            for (var k = 0; k < total; k++) {
                var item = chosen[k % chosen.length];
                doc.font = item.font;
                doc.fontSize = item.size;
                st.setValueAtTime(start + k * step, doc);
            }

            anchor.expression =
                FONT_EXPR_TAG + " (Mesmo Tools)\n" +
                "var r = sourceRectAtTime(time, false);\n" +
                "var dx = r.left + r.width / 2 - (" + m0.cx.toFixed(4) + ");\n" +
                "var dy = r.top + r.height / 2 - (" + m0.cy.toFixed(4) + ");\n" +
                "value.length > 2 ? [value[0] + dx, value[1] + dy, value[2]] : [value[0] + dx, value[1] + dy];";
            anchor.expressionEnabled = true;

            return {fonts: fonts, keys: total};
        } catch (e) {
            try { clearFontLayer(layer); } catch (eClear) {}
            throw e;
        }
    }

    function buildFontTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 4;
        tab.margins = [0, 3, 0, 0];

        var numRow = tab.add("group");
        numRow.orientation = "row";
        numRow.alignChildren = ["left", "center"];
        numRow.spacing = 4;

        uiLabel(numRow, "Frames:");
        var txtFrames = numRow.add("edittext", undefined, loadSetting("fontFrames", "2"));
        txtFrames.characters = 4;
        txtFrames.helpTip = "Quantos frames cada fonte fica na tela";

        uiLabel(numRow, "Variações:");
        var txtCount = numRow.add("edittext", undefined, loadSetting("fontCount", "8"));
        txtCount.characters = 4;
        txtCount.helpTip = "Quantas fontes diferentes sortear";

        var optRow = tab.add("group");
        optRow.orientation = "row";
        optRow.alignChildren = ["fill", "center"];
        optRow.spacing = 8;

        var cbLoop = uiFlex(optRow.add("checkbox", undefined, "Loop até o fim"));
        cbLoop.value = loadSetting("fontLoop", "0") === "1";
        cbLoop.helpTip = "Repete as variações até o fim da camada";

        var cbBack = uiFlex(optRow.add("checkbox", undefined, "Voltar à original"));
        cbBack.value = loadSetting("fontBack", "1") === "1";
        cbBack.helpTip = "Depois da última variação volta para a fonte original.\nCom o loop ligado, ela aparece no fim de cada ciclo.";

        var btnRow = tab.add("group");
        btnRow.orientation = "row";
        btnRow.alignChildren = ["fill", "center"];
        btnRow.spacing = 4;

        var btnGo = uiIconButton(btnRow, {icon: "text", label: "RANDOMIZE FONT", primary: true, height: 24,
            tip: "Sorteia fontes nas camadas de texto selecionadas, a partir do início de cada camada. Clicar de novo faz outro sorteio."});
        btnGo.alignment = ["fill", "center"];
        var btnClear = uiIconButton(btnRow, {icon: "trash", height: 24,
            tip: "Limpar: tira as variações e devolve a fonte, o tamanho e o Anchor Point originais"});
        btnClear.alignment = ["right", "center"];

        var status = addStatus(tab, "Selecione uma ou mais camadas de texto.");

        function readInt(field, fallback, max) {
            var v = parseInt(field.text, 10);
            if (isNaN(v) || v < 1) v = fallback;
            v = Math.min(v, max);
            field.text = String(v);
            return v;
        }

        // Roda fn em cada camada de texto selecionada; uma falha não para as outras.
        function eachTextLayer(undoName, fn) {
            var comp = activeCompOrAlert();
            if (!comp) return null;

            var layers = [];
            var sel = comp.selectedLayers;
            for (var i = 0; i < sel.length; i++) {
                if (isTextLayer(sel[i])) layers.push(sel[i]);
            }
            if (!layers.length) {
                uiAlert("Nenhuma camada de texto selecionada.");
                return null;
            }

            var problems = [];
            app.beginUndoGroup(undoName);
            try {
                for (i = 0; i < layers.length; i++) {
                    try {
                        fn(layers[i], comp);
                    } catch (e) {
                        problems.push(layers[i].name + ": " + e.toString().replace("Error: ", ""));
                    }
                }
            } finally {
                app.endUndoGroup();
            }
            return problems;
        }

        btnGo.onClick = function () {
            var opts = {
                frames: readInt(txtFrames, 2, 9999),
                count: readInt(txtCount, 8, FONT_MAX_VARIATIONS),
                loop: cbLoop.value,
                back: cbBack.value
            };
            saveSetting("fontFrames", opts.frames);
            saveSetting("fontCount", opts.count);
            saveSetting("fontLoop", opts.loop ? "1" : "0");
            saveSetting("fontBack", opts.back ? "1" : "0");

            var done = 0;
            var keys = 0;
            var fewest = opts.count;

            var problems = eachTextLayer("Mesmo Tools - Font Randomizer", function (layer, comp) {
                var r = randomizeFontLayer(layer, comp, opts);
                done++;
                keys += r.keys;
                fewest = Math.min(fewest, r.fonts);
            });
            if (!problems) return;

            status.text = done + " camada(s), " + keys + " keyframe(s)." +
                (done && fewest < opts.count ? " Só achei " + fewest + " fonte(s)." : "");
            if (problems.length) uiAlert("Camadas puladas:\n" + problems.join("\n"));
        };

        btnClear.onClick = function () {
            var done = 0;
            var problems = eachTextLayer("Mesmo Tools - Limpar fontes", function (layer) {
                if (clearFontLayer(layer)) done++;
            });
            if (!problems) return;

            status.text = done
                ? done + " camada(s) com a fonte original de volta."
                : "Nenhuma camada selecionada tinha variações.";
            if (problems.length) uiAlert("Camadas puladas:\n" + problems.join("\n"));
        };
    }

    function build3DTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 5;
        tab.margins = [0, 3, 0, 0];

        // opções numa linha só
        var optRow = tab.add("group");
        optRow.orientation = "row";
        optRow.alignChildren = ["fill", "center"];
        optRow.spacing = 6;

        var recursiveCheckbox = uiFlex(optRow.add("checkbox", undefined, "Precomps"));
        recursiveCheckbox.value = loadSetting("layersRecursive", "1") === "1";
        recursiveCheckbox.helpTip = "Processar precomps";

        var lockedCheckbox = uiFlex(optRow.add("checkbox", undefined, "Bloqueadas"));
        lockedCheckbox.value = loadSetting("layersLocked", "1") === "1";
        lockedCheckbox.helpTip = "Processar camadas bloqueadas";

        var compMBCheckbox = uiFlex(optRow.add("checkbox", undefined, "Chave da comp"));
        compMBCheckbox.value = loadSetting("mbCompSwitch", "1") === "1";
        compMBCheckbox.helpTip =
            "Ligar a chave de Motion Blur da comp. Sem a chave da comp ligada, o blur das camadas não aparece no preview nem no render.";

        // uma linha por recurso: nome + ligar + desligar (ícones)
        function toggleRow(label, icon, tipOn, tipOff) {
            var r = tab.add("group");
            r.orientation = "row";
            r.alignChildren = ["fill", "center"];
            r.spacing = 4;

            var l = uiLabel(r, label);
            l.preferredSize.width = 76;

            var on = uiIconButton(r, {icon: icon, label: "Ligar", primary: true, height: 24, tip: tipOn});
            uiFlex(on, 40);
            var off = uiIconButton(r, {icon: icon, label: "Desligar", off: true, height: 24, tip: tipOff});
            uiFlex(off, 40);
            return {on: on, off: off};
        }

        var row3D = toggleRow("Camadas 3D", "cube", "ATIVAR 3D", "DESATIVAR 3D");
        var make3DButton = row3D.on;
        var disable3DButton = row3D.off;

        var rowMB = toggleRow("Motion Blur", "blur", "LIGAR MOTION BLUR", "DESLIGAR MOTION BLUR");
        var mbOnButton = rowMB.on;
        var mbOffButton = rowMB.off;

        var status = addStatus(tab, "Selecione comps no Project.");
        status.helpTip = "Age nas comps selecionadas no Project. Se nada estiver selecionado, age na comp que está aberta.";

        // Câmeras, luzes e camadas só de áudio não têm switch 3D.
        function canBe3D(layer) {
            if (layer instanceof CameraLayer || layer instanceof LightLayer) return false;
            try {
                if (layer.hasVideo === false) return false;
            } catch (eV) {}
            return true;
        }

        // Motion Blur: tudo que aparece na imagem (null não renderiza).
        function canBlur(layer) {
            if (!canBe3D(layer)) return false;
            try {
                if (layer.nullLayer) return false;
            } catch (eN) {}
            return true;
        }

        var MODES = {
            threeD: {
                label: "3D",
                canApply: canBe3D,
                get: function (layer) { return layer.threeDLayer; },
                set: function (layer, v) { layer.threeDLayer = v; }
            },
            motionBlur: {
                label: "Motion Blur",
                canApply: canBlur,
                get: function (layer) { return layer.motionBlur; },
                set: function (layer, v) { layer.motionBlur = v; },
                onComp: function (comp, v) {
                    if (!compMBCheckbox.value) return false;
                    if (comp.motionBlur === v) return false;
                    comp.motionBlur = v;
                    return true;
                }
            }
        };

        function targetComps() {
            var out = getSelectedComps();

            if (out.length === 0 && app.project && isComp(app.project.activeItem)) {
                out.push(app.project.activeItem);
            }

            return out;
        }

        function processSelection(mode, enable) {
            if (!app.project) {
                uiAlert("Nenhum projeto aberto.");
                return;
            }

            var comps = targetComps();

            if (comps.length === 0) {
                uiAlert("Selecione pelo menos uma composição no Project (ou abra uma comp).");
                return;
            }

            var recursive = recursiveCheckbox.value;
            var processLocked = lockedCheckbox.value;
            var processed = {};
            var compCount = 0;
            var compSwitches = 0;
            var layerCount = 0;

            saveSetting("layersRecursive", recursive ? "1" : "0");
            saveSetting("layersLocked", processLocked ? "1" : "0");
            saveSetting("mbCompSwitch", compMBCheckbox.value ? "1" : "0");

            function processComp(comp) {
                if (!(comp instanceof CompItem)) return;

                var key = "c" + comp.id;
                if (processed[key]) return;

                processed[key] = true;
                compCount++;

                if (mode.onComp) {
                    try { if (mode.onComp(comp, enable)) compSwitches++; } catch (eC) {}
                }

                for (var i = 1; i <= comp.numLayers; i++) {
                    var layer = comp.layer(i);

                    try {
                        if (mode.canApply(layer) && mode.get(layer) !== enable) {
                            var wasLocked = layer.locked;

                            if (wasLocked && processLocked) layer.locked = false;

                            if (!layer.locked) {
                                try {
                                    mode.set(layer, enable);
                                    layerCount++;
                                } catch (e0) {}
                            }

                            if (wasLocked && processLocked) layer.locked = true;
                        }
                    } catch (e1) {}

                    if (recursive) {
                        try {
                            if (layer.source instanceof CompItem) processComp(layer.source);
                        } catch (e2) {}
                    }
                }
            }

            app.beginUndoGroup((enable ? "Ligar " : "Desligar ") + mode.label);

            try {
                for (var i = 0; i < comps.length; i++) processComp(comps[i]);
            } finally {
                app.endUndoGroup();
            }

            status.text =
                mode.label + (enable ? " ligado" : " desligado") + ": " +
                layerCount + " camada(s) em " + compCount + " comp(s)" +
                (compSwitches ? " | chave da comp " + (enable ? "ligada" : "desligada") + " em " + compSwitches : "") +
                ".";
        }

        make3DButton.onClick = function () { processSelection(MODES.threeD, true); };
        disable3DButton.onClick = function () { processSelection(MODES.threeD, false); };
        mbOnButton.onClick = function () { processSelection(MODES.motionBlur, true); };
        mbOffButton.onClick = function () { processSelection(MODES.motionBlur, false); };
    }

    function getExpressionStoreFile() {
        var dir = new Folder(Folder.userData.fsName + "/MesmoTools");

        if (!dir.exists) {
            try {
                dir.create();
            } catch (e) {}
        }

        return new File(dir.fsName + "/expression_favorites.txt");
    }

    function loadExpressionFavorites() {
        var out = [];
        var f = getExpressionStoreFile();

        if (!f.exists) return out;

        try {
            f.encoding = "UTF-8";

            if (!f.open("r")) return out;

            while (!f.eof) {
                var line = f.readln();

                if (line === "") continue;

                var tabIndex = line.indexOf("\t");
                if (tabIndex === -1) continue;

                // nome \t código [\t onde aplicar]
                var parts = line.split("\t");

                try {
                    out.push({
                        name: decodeURIComponent(parts[0]),
                        code: decodeURIComponent(parts[1]),
                        target: parts.length > 2 ? decodeURIComponent(parts[2]) : "user"
                    });
                } catch (decodeErr) {}
            }

            f.close();
        } catch (e) {
            try { f.close(); } catch (closeErr) {}
        }

        return out;
    }

    function saveExpressionFavorites(favorites) {
        var f = getExpressionStoreFile();

        try {
            f.encoding = "UTF-8";

            if (!f.open("w")) {
                throw new Error("Não foi possível abrir o arquivo de favoritos.");
            }

            for (var i = 0; i < favorites.length; i++) {
                f.writeln(
                    encodeURIComponent(favorites[i].name) +
                    "\t" +
                    encodeURIComponent(favorites[i].code) +
                    "\t" +
                    encodeURIComponent(favorites[i].target || "user")
                );
            }

            f.close();
            return true;

        } catch (e) {
            try { f.close(); } catch (closeErr) {}
            uiAlert(
                "Não foi possível salvar os favoritos:\n" +
                e.toString().replace("Error: ", "") + WRITE_HELP
            );
            return false;
        }
    }

    function findFavoriteIndex(favorites, name) {
        for (var i = 0; i < favorites.length; i++) {
            if (favorites[i].name === name) return i;
        }

        return -1;
    }

    function collectSelectedExpressionProperties() {
        var out = [];
        var comp = app.project ? app.project.activeItem : null;

        if (!isComp(comp)) return out;

        function addProp(p) {
            if (!p) return;

            var canSet = false;

            try {
                canSet = p.canSetExpression === true;
            } catch (e0) {}

            if (!canSet) return;

            for (var k = 0; k < out.length; k++) {
                if (out[k] === p) return;
            }

            out.push(p);
        }

        try {
            var compProps = comp.selectedProperties;

            if (compProps && compProps.length) {
                for (var i = 0; i < compProps.length; i++) {
                    addProp(compProps[i]);
                }
            }
        } catch (e1) {}

        try {
            var layers = comp.selectedLayers;

            for (var j = 0; j < layers.length; j++) {
                var props = layers[j].selectedProperties;

                if (!props) continue;

                for (var p = 0; p < props.length; p++) {
                    addProp(props[p]);
                }
            }
        } catch (e2) {}

        return out;
    }

    // ================================================================
    // BIBLIOTECA DE EXPRESSÕES DO MESMO
    // Gerada a partir de github.com/francismsmo/After-effects-Expressions.
    // Cada atalho traz descrição, onde aplicar e um tutorial em comentário.
    // ================================================================

    var EXPRESSION_LIBRARY = [
        {
            name: "Delay do Control — Position",
            cat: "Delay",
            target: "Position",
            desc: "A camada segue a Position do pai (parent) com alguns frames de atraso. Use valores de delay diferentes em cada camada para um efeito em cascata.",
            needs: [],
            code: [
                "/* ============================================================",
                "   DELAY DO CONTROL — POSITION",
                "   Aplicar em: Position da camada que vai seguir o Control",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   A camada repete o movimento da camada pai (parent), só que alguns",
                "   frames atrasada. Dá aquele efeito de \"arrasto\" / follow-through",
                "   em cascata.",
                "",
                "   Como usar:",
                "   1. Crie uma camada de controle (ex.: um Null chamado \"Control\")",
                "      e anime a Position dela.",
                "   2. Faça o parent das camadas que vão seguir para o Control",
                "      (pick whip do Parent & Link).",
                "   3. Cole esta expressão na Position de cada camada filha.",
                "   4. Ajuste delayFrames abaixo. Use valores diferentes em cada",
                "      camada (3, 6, 9...) para o efeito de cascata.",
                "",
                "   Observações:",
                "   - Sem parent, a camada fica parada no próprio valor.",
                "   - Funciona melhor com o Control sem rotação e com escala 100%,",
                "     porque o atraso é somado no espaço do pai.",
                "   ============================================================ */",
                "",
                "var delayFrames = 3; // Ajuste aqui quantos frames de atraso você quer",
                "var delayTime = framesToTime(delayFrames);",
                "",
                "// Definimos o alvo (o seu objeto Control)",
                "var target = parent;",
                "",
                "if (target != null) {",
                "    // Calculamos onde o Control estava há 'X' frames atrás",
                "    var delayedPos = target.transform.position.valueAtTime(time - delayTime);",
                "",
                "    // Calculamos onde o Control está AGORA",
                "    var currentPos = target.transform.position.valueAtTime(time);",
                "",
                "    // Diferença de movimento (Delta)",
                "    var delta = delayedPos - currentPos;",
                "",
                "    // Aplica o movimento ao valor original da camada (mantendo o layout)",
                "    value + delta;",
                "} else {",
                "    value;",
                "}"
            ].join("\n")
        },
        {
            name: "Delay do Control — Rotation",
            cat: "Delay",
            target: "Rotation",
            desc: "A camada repete a rotação do pai (parent) com alguns frames de atraso.",
            needs: [],
            code: [
                "/* ============================================================",
                "   DELAY DO CONTROL — ROTATION",
                "   Aplicar em: Rotation da camada que vai seguir o Control",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   A camada repete a rotação da camada pai (parent), só que alguns",
                "   frames atrasada. Dá aquele efeito de \"arrasto\" / follow-through",
                "   em cascata.",
                "",
                "   Como usar:",
                "   1. Crie uma camada de controle (ex.: um Null chamado \"Control\")",
                "      e anime a Rotation dela.",
                "   2. Faça o parent das camadas que vão seguir para o Control",
                "      (pick whip do Parent & Link).",
                "   3. Cole esta expressão na Rotation de cada camada filha.",
                "   4. Ajuste delayFrames abaixo. Use valores diferentes em cada",
                "      camada (3, 6, 9...) para o efeito de cascata.",
                "",
                "   Observações:",
                "   - Sem parent, a camada fica parada no próprio valor.",
                "   - Em camadas 3D, aplique na Z Rotation.",
                "   ============================================================ */",
                "",
                "var delayFrames = 3; // Quantos frames de atraso",
                "var delayTime = framesToTime(delayFrames);",
                "var target = parent;",
                "",
                "if (target != null) {",
                "    // Calcula a diferença de rotação do pai",
                "    var rotaPaiAtrasada = target.transform.rotation.valueAtTime(time - delayTime);",
                "    var rotaPaiAgora = target.transform.rotation.valueAtTime(time);",
                "    var delta = rotaPaiAtrasada - rotaPaiAgora;",
                "",
                "    // Rotação própria da camada + o atraso do pai",
                "    value + delta;",
                "} else {",
                "    value;",
                "}"
            ].join("\n")
        },
        {
            name: "Delay do Control — Scale",
            cat: "Delay",
            target: "Scale",
            desc: "A camada repete a escala do pai (parent) com alguns frames de atraso. Ótimo para pops em cascata.",
            needs: [],
            code: [
                "/* ============================================================",
                "   DELAY DO CONTROL — SCALE",
                "   Aplicar em: Scale da camada que vai seguir o Control",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   A camada repete a escala da camada pai (parent), só que alguns",
                "   frames atrasada. Dá aquele efeito de \"arrasto\" / follow-through",
                "   em cascata.",
                "",
                "   Como usar:",
                "   1. Crie uma camada de controle (ex.: um Null chamado \"Control\")",
                "      e anime a Scale dela.",
                "   2. Faça o parent das camadas que vão seguir para o Control",
                "      (pick whip do Parent & Link).",
                "   3. Cole esta expressão na Scale de cada camada filha.",
                "   4. Ajuste delayFrames abaixo. Use valores diferentes em cada",
                "      camada (3, 6, 9...) para o efeito de cascata.",
                "",
                "   Observações:",
                "   - Sem parent, a camada fica parada no próprio valor.",
                "   - Funciona melhor com escala uniforme no Control (X = Y)",
                "     e em animações rápidas, tipo pops.",
                "   ============================================================ */",
                "",
                "var delayFrames = 3; // Quantos frames de atraso",
                "var delayTime = framesToTime(delayFrames);",
                "var target = parent;",
                "",
                "if (target != null) {",
                "    // Calcula a diferença de escala do pai",
                "    var escalaPaiAtrasada = target.transform.scale.valueAtTime(time - delayTime);",
                "    var escalaPaiAgora = target.transform.scale.valueAtTime(time);",
                "    var delta = escalaPaiAtrasada - escalaPaiAgora;",
                "",
                "    // Escala própria da camada + o atraso do pai",
                "    value + delta;",
                "} else {",
                "    value;",
                "}"
            ].join("\n")
        },
        {
            name: "Wiggle crescente",
            cat: "Wiggle",
            target: "Scale",
            desc: "Wiggle que começa parado e vai ficando mais forte com o tempo, sem limite. Mantém a proporção da escala.",
            needs: [],
            code: [
                "/* ============================================================",
                "   WIGGLE CRESCENTE (sem limite)",
                "   Aplicar em: Scale",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   A intensidade do wiggle começa em 0 e aumenta growthRate a",
                "   cada segundo. Usa o mesmo valor em X e Y, então a camada",
                "   pulsa sem distorcer.",
                "",
                "   Como usar:",
                "   1. Cole na Scale da camada.",
                "   2. growthRate = quanto a intensidade cresce por segundo.",
                "   3. O 0.5 dentro do wiggle é a frequência (tremidas por segundo).",
                "",
                "   Observações:",
                "   - Conta a partir do início da comp (time = 0). Se a camada",
                "     começa depois, troque time por (time - inPoint).",
                "   - Quer um teto? Use o atalho \"Wiggle crescente com limite\".",
                "   ============================================================ */",
                "",
                "// Rate defines how much the wiggle intensity increases per second",
                "var growthRate = 10;",
                "var dynamicAmount = time * growthRate;",
                "",
                "// Wiggle(frequency, amplitude)",
                "var w = wiggle(0.5, dynamicAmount);",
                "",
                "// Mesmo valor em X e Y = mantém a proporção",
                "[w[0], w[0]]"
            ].join("\n")
        },
        {
            name: "Wiggle crescente com limite",
            cat: "Wiggle",
            target: "Scale",
            desc: "Igual ao wiggle crescente, mas para de crescer quando chega no limite.",
            needs: [],
            code: [
                "/* ============================================================",
                "   WIGGLE CRESCENTE COM LIMITE",
                "   Aplicar em: Scale",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   A intensidade do wiggle cresce growthRate por segundo até",
                "   chegar em limit, e daí em diante fica constante. Mantém a",
                "   proporção da escala.",
                "",
                "   Como usar:",
                "   1. Cole na Scale da camada.",
                "   2. growthRate = quanto cresce por segundo.",
                "   3. limit = intensidade máxima.",
                "      Ex.: growthRate 10 e limit 30 -> chega no máximo em 3 s.",
                "",
                "   Observação: conta a partir do início da comp. Se a camada",
                "   começa depois, troque time por (time - inPoint).",
                "   ============================================================ */",
                "",
                "var growthRate = 10; // Increases by 10 every second",
                "var limit = 30;      // Intensidade máxima",
                "",
                "// This will grow until it hits 30, then stay there",
                "var dynamicAmount = Math.min(time * growthRate, limit);",
                "",
                "var w = wiggle(0.5, dynamicAmount);",
                "",
                "// Mesmo valor em X e Y = mantém a proporção",
                "[w[0], w[0]]"
            ].join("\n")
        },
        {
            name: "Wiggle diminuindo",
            cat: "Wiggle",
            target: "Rotation",
            desc: "Wiggle que começa forte e vai acalmando até parar. Bom para algo que balança e se estabiliza.",
            needs: [],
            code: [
                "/* ============================================================",
                "   WIGGLE DIMINUINDO (amortecido)",
                "   Aplicar em: Rotation (funciona em qualquer propriedade)",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Começa com intensidade startAmount e perde decayRate por",
                "   segundo até chegar em 0, quando a camada para de tremer.",
                "",
                "   Como usar:",
                "   1. Cole na Rotation da camada.",
                "   2. startAmount = intensidade inicial (graus, na Rotation).",
                "   3. decayRate = quanto perde por segundo.",
                "      Ex.: 30 e 10 -> para totalmente em 3 s.",
                "",
                "   Observações:",
                "   - Em Position e Scale também funciona; o wiggle devolve o",
                "     valor completo da propriedade.",
                "   - Conta a partir do início da comp. Se a camada começa",
                "     depois, troque time por (time - inPoint).",
                "   ============================================================ */",
                "",
                "var startAmount = 30; // Intensidade inicial",
                "var decayRate = 10;   // Quanto diminui por segundo",
                "",
                "// Nunca fica negativo: para em 0",
                "var dynamicAmount = Math.max(startAmount - (time * decayRate), 0);",
                "",
                "// Em Rotation, o wiggle já retorna o valor final direto",
                "wiggle(0.5, dynamicAmount);"
            ].join("\n")
        },
        {
            name: "Wiggle em loop",
            cat: "Wiggle",
            target: "Qualquer propriedade",
            desc: "Wiggle que se repete perfeitamente a cada X segundos, sem pulo no ponto do loop. Ideal para vídeos em loop e GIFs.",
            needs: [],
            code: [
                "/* ============================================================",
                "   WIGGLE EM LOOP PERFEITO",
                "   Aplicar em: qualquer propriedade (Position, Rotation, Scale...)",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Mistura dois wiggles iguais deslocados de loopTime. O final",
                "   do ciclo encaixa exatamente no começo, então dá para repetir",
                "   sem \"pulo\".",
                "",
                "   Como usar:",
                "   1. Cole na propriedade.",
                "   2. freq = quantas vezes por segundo se mexe.",
                "   3. amp = tamanho do movimento (px, graus ou %).",
                "   4. loopTime = duração do loop em segundos. Use a duração",
                "      da comp (ou uma fração dela) para o loop fechar certinho.",
                "   ============================================================ */",
                "",
                "// --- CONFIGURAÇÕES ---",
                "freq = 2;       // Frequência (quantas vezes se move por segundo)",
                "amp = 50;       // Amplitude (distância/tamanho da variação)",
                "loopTime = 10;  // Duração do loop em segundos",
                "",
                "// --- CÁLCULO DO LOOP ---",
                "t = time % loopTime;",
                "w1 = wiggle(freq, amp, 1, 0.5, t);",
                "w2 = wiggle(freq, amp, 1, 0.5, t - loopTime);",
                "",
                "// Interpolação entre o primeiro e o segundo wiggle",
                "linear(t, 0, loopTime, w1, w2);"
            ].join("\n")
        },
        {
            name: "Wiggle na escala proporcional",
            cat: "Wiggle",
            target: "Scale",
            desc: "Wiggle na Scale sem distorcer: largura e altura variam juntas.",
            needs: [],
            code: [
                "/* ============================================================",
                "   WIGGLE NA ESCALA MANTENDO A PROPORÇÃO",
                "   Aplicar em: Scale",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Um wiggle normal na Scale sorteia X e Y separados e a camada",
                "   \"estica\". Aqui o X é usado nos dois eixos, então ela só cresce",
                "   e encolhe por igual.",
                "",
                "   Como usar:",
                "   1. Cole na Scale.",
                "   2. wiggle(5, 30): 5 = frequência (vezes por segundo),",
                "      30 = intensidade (em %).",
                "   ============================================================ */",
                "",
                "//This Wiggle on Scale keep the aspect ratio the same.",
                "w = wiggle(5, 30);",
                "",
                "// Mesmo valor em X e Y",
                "[w[0], w[0]]"
            ].join("\n")
        },
        {
            name: "Revelar texto letra por letra",
            cat: "Texto",
            target: "Range Selector > Start",
            desc: "Revela o texto uma letra por frame, do jeito máquina de escrever. A duração se ajusta sozinha ao tamanho do texto.",
            needs: [],
            code: [
                "/* ============================================================",
                "   REVELAR TEXTO LETRA POR LETRA",
                "   Aplicar em: Start do Range Selector de um animator de Opacity",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Anima o Start de 0 a 100 em tantos frames quantas letras o",
                "   texto tiver: 1 letra por frame. Se o texto muda, a duração",
                "   acompanha.",
                "",
                "   Como usar:",
                "   1. Na camada de texto: Animate > Opacity.",
                "   2. No animator criado, coloque Opacity = 0%.",
                "   3. Abra o Range Selector 1 e cole esta expressão no Start.",
                "   4. O texto aparece da esquerda para a direita.",
                "",
                "   Dicas:",
                "   - Mais lento: troque framesToTime(numChars) por",
                "     framesToTime(numChars * 2) (2 frames por letra).",
                "   - Começa no início da comp. Para começar quando a camada",
                "     entra, troque time por (time - inPoint).",
                "   ============================================================ */",
                "",
                "//Inserir seguinte animação - Opacity 0% e inserir esse código no Start",
                "",
                "var numChars = text.sourceText.length;  // quantas letras o texto tem",
                "var finalTime = framesToTime(numChars); // 1 frame por letra",
                "linear(time, 0, finalTime, 0, 100);"
            ].join("\n")
        },
        {
            name: "Encadear textos em sequência",
            cat: "Texto",
            target: "Range Selector > Start (camada APOIO)",
            desc: "Faz a animação da camada APOIO começar sozinha assim que a camada PRINCIPAL termina de animar (Start chega em 100).",
            needs: [],
            code: [
                "/* ============================================================",
                "   ENCADEAR TEXTO: APOIO COMEÇA QUANDO O PRINCIPAL TERMINA",
                "   Aplicar em: Start do Range Selector da camada APOIO",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Fica olhando o Start do Range Selector da camada PRINCIPAL.",
                "   Quando ele chega em 100 (animação terminou), o Start da APOIO",
                "   vai de 0 a 100 em 15 frames. Se você mudar o timing do",
                "   PRINCIPAL, a APOIO acompanha sozinha.",
                "",
                "   Como usar:",
                "   1. Tenha duas camadas de texto chamadas PRINCIPAL e APOIO,",
                "      cada uma com \"Animator 1\" > \"Range Selector 1\".",
                "   2. Anime (ou use expressão) no Start da PRINCIPAL indo até 100.",
                "   3. Cole esta expressão no Start do Range Selector da APOIO.",
                "   4. Ajuste a duração em framesToTime(15).",
                "",
                "   Observações:",
                "   - Os nomes das camadas, do animator e do selector precisam",
                "     ser exatamente esses. Se renomear, troque aqui também.",
                "   - A expressão procura para trás frame a frame; em comps muito",
                "     longas pode deixar o preview um pouco mais lento.",
                "   ============================================================ */",
                "",
                "// Aplicar no Start do Range Selector da camada APOIO",
                "// A animação começa quando o Start da camada PRINCIPAL chega a 100.",
                "",
                "var anterior = thisComp",
                "    .layer(\"PRINCIPAL\")",
                "    .text",
                "    .animator(\"Animator 1\")",
                "    .selector(\"Range Selector 1\")",
                "    .start;",
                "",
                "var duracao = framesToTime(15); // duração da animação da APOIO",
                "",
                "if (anterior < 100){",
                "    0; // PRINCIPAL ainda animando: APOIO espera",
                "}else{",
                "    var inicio = time;",
                "",
                "    // Volta no tempo até achar o frame em que o PRINCIPAL chegou a 100",
                "    for (var t = time; t >= 0; t -= thisComp.frameDuration){",
                "        var v = thisComp",
                "            .layer(\"PRINCIPAL\")",
                "            .text",
                "            .animator(\"Animator 1\")",
                "            .selector(\"Range Selector 1\")",
                "            .start",
                "            .valueAtTime(t);",
                "",
                "        if (v < 100){",
                "            inicio = t + thisComp.frameDuration;",
                "            break;",
                "        }",
                "    }",
                "",
                "    // A partir dali, anima de 0 a 100",
                "    linear(time, inicio, inicio + duracao, 0, 100);",
                "}"
            ].join("\n")
        },
        {
            name: "Contador com 2 dígitos (00–99)",
            cat: "Números",
            target: "Source Text",
            desc: "Mostra o valor de um Slider como número inteiro com zero à esquerda (00, 01... 10). Para contadores e placares.",
            needs: ["Slider Control"],
            code: [
                "/* ============================================================",
                "   CONTADOR COM 2 DÍGITOS (00, 01, 02... 10, 11...)",
                "   Aplicar em: Source Text de uma camada de texto",
                "   Precisa de: efeito \"Slider Control\" na mesma camada",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Arredonda o valor do Slider e coloca um zero na frente dos",
                "   números menores que 10.",
                "",
                "   Como usar:",
                "   1. Na camada de texto, adicione Effect > Expression Controls",
                "      > Slider Control (o painel cria sozinho se faltar).",
                "   2. Cole esta expressão no Source Text.",
                "   3. Anime o Slider (ex.: de 0 a 10) e o texto conta.",
                "   ============================================================ */",
                "",
                "s = Math.round(effect(\"Slider Control\")(\"Slider\"));",
                "",
                "// Menor que 10 ganha um zero na frente",
                "if (s < 10) { \"0\" + s } else { s.toString() }"
            ].join("\n")
        },
        {
            name: "Contador com 6 dígitos (000.000)",
            cat: "Números",
            target: "Source Text",
            desc: "Mostra o valor de um Slider com 6 dígitos e ponto de milhar (000.000). Para contadores de views, valores, etc.",
            needs: ["Slider Control"],
            code: [
                "/* ============================================================",
                "   CONTADOR COM 6 DÍGITOS (000.000)",
                "   Aplicar em: Source Text de uma camada de texto",
                "   Precisa de: efeito \"Slider Control\" na mesma camada",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Arredonda o Slider, completa com zeros até 6 dígitos e põe um",
                "   ponto no meio. Ex.: 1234 -> \"001.234\".",
                "",
                "   Como usar:",
                "   1. Adicione um Slider Control na camada de texto (o painel",
                "      cria sozinho se faltar).",
                "   2. Cole esta expressão no Source Text.",
                "   3. Anime o Slider de 0 até o valor final (máx. 999999).",
                "",
                "   Observação: números negativos e acima de 999.999 não cabem",
                "   no formato.",
                "   ============================================================ */",
                "",
                "s = Math.round(effect(\"Slider Control\")(\"Slider\"));",
                "",
                "// Completa com zeros à esquerda e pega os 6 últimos dígitos",
                "txt = (\"000000\" + s).slice(-6);",
                "",
                "// Ponto separando os milhares",
                "txt.slice(0, 3) + \".\" + txt.slice(3);"
            ].join("\n")
        },
        {
            name: "Timecode de câmera (00:00:SS:FF)",
            cat: "Números",
            target: "Source Text",
            desc: "Simula o timecode de câmera a partir de um Slider que conta frames (30 fps): mostra 00:00:segundos:frames.",
            needs: ["Slider Control"],
            code: [
                "/* ============================================================",
                "   TIMECODE DE CÂMERA (00:00:SS:FF a 30 fps)",
                "   Aplicar em: Source Text de uma camada de texto",
                "   Precisa de: efeito \"Slider Control\" na mesma camada",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   O Slider é um contador de FRAMES. A expressão divide por 30 e",
                "   mostra segundos e frames no formato de timecode de câmera:",
                "   \"00:00:\" fixo + SS:FF.",
                "   (No código, \"minutos\" guarda os segundos e \"segundos\" guarda",
                "   os frames.)",
                "",
                "   Como usar:",
                "   1. Adicione um Slider Control na camada de texto (o painel",
                "      cria sozinho se faltar).",
                "   2. Cole esta expressão no Source Text.",
                "   3. Anime o Slider. Ex.: 0 -> 300 em 10 s faz o timecode",
                "      andar em tempo real a 30 fps.",
                "      Atalho: no Slider, use a expressão  time * 30",
                "",
                "   Dica: para outro fps, troque os dois 30 pelo fps desejado.",
                "   ============================================================ */",
                "",
                "v = Math.floor(effect(\"Slider Control\")(\"Slider\")); // total de frames",
                "",
                "minutos = Math.floor(v / 30); // segundos (30 frames = 1 s)",
                "segundos = v % 30;            // frames que sobram",
                "",
                "minTxt = (minutos < 10) ? (\"0\" + minutos) : minutos.toString();",
                "segTxt = (segundos < 10) ? (\"0\" + segundos) : segundos.toString();",
                "",
                "// texto fixo + timecode",
                "\"00:00:\" + minTxt + \":\" + segTxt;"
            ].join("\n")
        },
        {
            name: "Caixa reativa — Anchor Point do texto",
            cat: "Layout",
            target: "Anchor Point (camada de texto)",
            desc: "Parte 1 da caixa reativa: centraliza o Anchor Point do texto, para o texto e a caixa ficarem alinhados pelo centro.",
            needs: [],
            code: [
                "/* ============================================================",
                "   CAIXA REATIVA — PARTE 1: ANCHOR POINT DO TEXTO",
                "   Aplicar em: Anchor Point da camada de TEXTO",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Coloca o Anchor Point exatamente no centro do texto, seja qual",
                "   for o tamanho. Assim o texto cresce para os dois lados e fica",
                "   alinhado com a caixa.",
                "",
                "   Como usar (junto com a Parte 2):",
                "   1. Troque \"nome da camada\" pelo nome da sua camada de texto",
                "      (pode ser a própria camada: thisLayer também funciona).",
                "   2. Cole no Anchor Point do texto.",
                "   3. Na caixa (shape), use o atalho \"Caixa reativa — Size da",
                "      caixa\".",
                "   4. Alinhe texto e caixa na mesma posição (ou faça parent).",
                "   ============================================================ */",
                "",
                "///Camada de texto - Anchor Point:",
                "",
                "a = thisComp.layer(\"nome da camada\").sourceRectAtTime();",
                "",
                "Height = a.height;",
                "Width = a.width;",
                "Left = a.left;",
                "Top = a.top;",
                "",
                "// Centro do retângulo do texto",
                "x = Left + Width / 2;",
                "y = Top + Height / 2;",
                "",
                "[x, y]"
            ].join("\n")
        },
        {
            name: "Caixa reativa — Size da caixa",
            cat: "Layout",
            target: "Rectangle Path > Size (shape da caixa)",
            desc: "Parte 2 da caixa reativa: a caixa (shape) muda de tamanho sozinha conforme o texto, com margem controlada por um Slider.",
            needs: ["Slider Control"],
            code: [
                "/* ============================================================",
                "   CAIXA REATIVA — PARTE 2: SIZE DA CAIXA",
                "   Aplicar em: Size do Rectangle Path da camada de SHAPE (caixa)",
                "   Precisa de: efeito \"Slider Control\" na camada da caixa",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Lê o tamanho do texto e faz o retângulo ter esse tamanho mais",
                "   uma margem (o valor do Slider). Mudou o texto, a caixa",
                "   acompanha.",
                "",
                "   Como usar:",
                "   1. Crie um retângulo (shape layer > Rectangle).",
                "   2. Adicione um Slider Control na camada da caixa (o painel",
                "      cria sozinho se faltar). Ele é a margem em px.",
                "   3. Troque \"nome da camada\" pelo nome da camada de texto.",
                "   4. Cole no Size do Rectangle Path.",
                "   5. Use a Parte 1 no Anchor Point do texto para centralizar.",
                "",
                "   Dica: a margem é somada no total; com Slider 40 sobram 20 px",
                "   de cada lado.",
                "   ============================================================ */",
                "",
                "///Camada da Box - Size dentro dos parâmetros:",
                "",
                "a = thisComp.layer(\"nome da camada\").sourceRectAtTime();",
                "",
                "Height = a.height;",
                "Width = a.width;",
                "",
                "p = effect(\"Slider Control\")(\"Slider\"); // margem",
                "x = Width + p;",
                "y = Height + p;",
                "",
                "[x, y]"
            ].join("\n")
        },
        {
            name: "Tamanho por sliders (Largura/Altura)",
            cat: "Layout",
            target: "Rectangle Path > Size",
            desc: "Controla o tamanho de um retângulo por dois sliders numa camada CONTROLES. Bom para centralizar vários controles num lugar só.",
            needs: [],
            code: [
                "/* ============================================================",
                "   TAMANHO POR SLIDERS",
                "   Aplicar em: Size do Rectangle Path (ou qualquer valor [x, y])",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Pega a largura e a altura de dois Sliders numa camada de",
                "   controle. Várias caixas podem usar os mesmos sliders e mudar",
                "   juntas.",
                "",
                "   Como usar:",
                "   1. Crie um Null chamado CONTROLES.",
                "   2. Adicione dois Slider Control nele e renomeie para",
                "      \"Largura\" e \"Altura\".",
                "   3. Cole esta expressão no Size do Rectangle Path da caixa.",
                "   4. Mexa nos sliders do CONTROLES.",
                "   ============================================================ */",
                "",
                "w = thisComp.layer(\"CONTROLES\").effect(\"Largura\")(\"Slider\");",
                "h = thisComp.layer(\"CONTROLES\").effect(\"Altura\")(\"Slider\");",
                "",
                "[w, h]"
            ].join("\n")
        },
        {
            name: "Escala constante pela câmera (Scale x Z)",
            cat: "3D",
            target: "Scale (camada 3D)",
            desc: "Mantém o tamanho aparente da camada igual mesmo quando ela se aproxima ou se afasta da câmera.",
            needs: [],
            code: [
                "/* ============================================================",
                "   ESCALA CONSTANTE PELA CÂMERA (Scale x Position Z)",
                "   Aplicar em: Scale de uma camada 3D",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Calcula a distância entre a camada e a câmera ativa e corrige",
                "   a escala na mesma proporção. Resultado: a camada parece",
                "   sempre do mesmo tamanho na tela, mesmo mudando o Z ou com a",
                "   câmera se movendo. Ótimo para textos, ícones e marcadores",
                "   que acompanham uma cena 3D.",
                "",
                "   Como usar:",
                "   1. Ligue o 3D da camada e tenha uma câmera na comp.",
                "   2. Cole esta expressão na Scale.",
                "   3. A escala fica 100% quando a camada está à distância do",
                "      Zoom da câmera.",
                "",
                "   Observações:",
                "   - Sem câmera na comp, a escala original é mantida.",
                "   - Use em camadas sem parent (a posição usada é a local).",
                "   ============================================================ */",
                "",
                "try {",
                "    // Busca a câmera ativa na composição",
                "    cam = thisComp.activeCamera;",
                "",
                "    // Calcula a distância da câmera até o Ponto de Ancoragem da camada",
                "    distance = length(sub(position, cam.position));",
                "",
                "    // Calcula a distância focal da câmera (ponto onde a escala é 100%)",
                "    zoom = cam.zoom;",
                "",
                "    // Cria o fator de escala invertido",
                "    scaleFactor = (distance / zoom) * 100;",
                "",
                "    // Aplica o fator nos eixos X, Y e Z",
                "    [scaleFactor, scaleFactor, scaleFactor];",
                "} catch(err) {",
                "    // Caso não haja câmera na cena, mantém a escala original para não dar erro",
                "    value;",
                "}"
            ].join("\n")
        },
        {
            name: "Desacelerar até parar",
            cat: "Movimento",
            target: "Rotation (ou qualquer valor 1D)",
            desc: "Movimento que começa rápido e vai freando até parar, como uma roda girando. Física de movimento uniformemente variado.",
            needs: [],
            code: [
                "/* ============================================================",
                "   DESACELERAR ATÉ PARAR",
                "   Aplicar em: Rotation (ou qualquer propriedade de 1 valor:",
                "               opacidade, X Position separado, Slider...)",
                "   ------------------------------------------------------------",
                "   O que faz:",
                "   Simula algo que começa com velocidade vInicial e vai freando",
                "   (desaceleracao por segundo) até parar, e depois fica parado.",
                "   Ex.: uma roleta girando e parando.",
                "",
                "   Como usar:",
                "   1. Cole na Rotation da camada.",
                "   2. vInicial = velocidade no começo (graus por segundo).",
                "   3. desaceleracao = quanto a velocidade cai por segundo.",
                "      Ex.: 150 e 20 -> para em 7,5 s, depois de girar 562,5°.",
                "",
                "   Observações:",
                "   - O valor substitui o da propriedade. Para somar à rotação",
                "     que você já tem, troque a última linha por",
                "     value + (vInicial * t) - (desaceleracao * Math.pow(t, 2) / 2);",
                "   - Em Position (2D), separe as dimensões e use no X ou no Y.",
                "   ============================================================ */",
                "",
                "var vInicial = 150;     // Velocidade no início",
                "var desaceleracao = 20; // Quanto diminui por segundo",
                "var tOriginal = Math.max(0, time); // Garante que o tempo não seja negativo",
                "",
                "// 1. Calcula em quanto tempo a velocidade chega a zero",
                "var tempoParaParar = vInicial / desaceleracao;",
                "",
                "// 2. Garante que o tempo usado no cálculo nunca ultrapasse o ponto de parada",
                "var t = Math.min(tOriginal, tempoParaParar);",
                "",
                "// 3. Aplica a fórmula de deslocamento (MUV)",
                "(vInicial * t) - (desaceleracao * Math.pow(t, 2) / 2);"
            ].join("\n")
        }
    ];

    // Caminho de uma propriedade a partir da layer (índices), para reencontrar
    // a propriedade depois de adicionar efeitos (o AE invalida as referências).
    function propertyPath(prop) {
        var path = [];
        var p = prop;

        while (p.parentProperty) {
            path.unshift(p.propertyIndex);
            p = p.parentProperty;
        }

        return {layer: p, path: path};
    }

    function resolvePropertyPath(ref) {
        var p = ref.layer;
        for (var i = 0; i < ref.path.length; i++) p = p.property(ref.path[i]);
        return p;
    }

    // Garante que a layer tenha um Slider Control com esse nome.
    function ensureSliderControl(layer, name) {
        var parade = layer.property("ADBE Effect Parade");
        if (!parade) return false;
        if (parade.property(name)) return false;

        var fx = parade.addProperty("ADBE Slider Control");
        fx.name = name;
        return true;
    }

    /*
        Aba Expressões (lista).
        Escolha um atalho na lista, selecione as camadas e clique em APLICAR.
        O painel acha a propriedade certa em cada camada e cria o que faltar:
        Slider Control, animator de texto, retângulo na shape, chave 3D.
    */

    // Onde cada atalho da biblioteca vai (mesma ordem de EXPRESSION_LIBRARY).
    var EXPRESSION_TARGETS = [
        "position", "rotation", "scale",
        "scale", "scale", "rotation", "any", "scale",
        "textStart", "textChain",
        "sourceText", "sourceText", "sourceText",
        "anchorBox", "rectBox", "rectSliders",
        "scale3d", "rotation"
    ];

    // Dica de uma linha mostrada embaixo da lista.
    var EXPRESSION_HINTS = [
        "Position das camadas: seguem o parent com atraso.",
        "Rotation das camadas: seguem o parent com atraso.",
        "Scale das camadas: seguem o parent com atraso.",
        "Scale das camadas selecionadas.",
        "Scale das camadas selecionadas.",
        "Rotation das camadas selecionadas.",
        "Propriedade selecionada (ou Position).",
        "Scale das camadas selecionadas.",
        "Textos: cria o animator e revela letra por letra.",
        "2+ textos: cada um anima depois do anterior, na ordem em que foram selecionados.",
        "Source Text dos textos (cria o Slider Control).",
        "Source Text dos textos (cria o Slider Control).",
        "Source Text dos textos (cria o Slider Control).",
        "Anchor Point dos textos (centraliza no texto).",
        "Selecione o texto e a shape: a caixa acompanha o texto.",
        "Shapes: Size do retângulo por dois sliders na camada.",
        "Scale das camadas (liga o 3D).",
        "Rotation das camadas selecionadas."
    ];

    var EXPRESSION_NEED_MSG = {
        textStart: "Selecione uma ou mais camadas de texto.",
        sourceText: "Selecione uma ou mais camadas de texto.",
        anchorBox: "Selecione uma ou mais camadas de texto.",
        textChain: "Selecione 2 ou mais camadas de texto, na ordem em que devem animar.",
        rectBox: "Selecione a camada de texto e a shape da caixa.",
        rectSliders: "Selecione uma ou mais shape layers.",
        user: "Selecione as propriedades onde a expressão vai."
    };

    // Tira o bloco de tutorial do topo: só o código vai para a propriedade.
    function stripExpressionTutorial(code) {
        return String(code).replace(/^\s*\/\*[\s\S]*?\*\/\s*/, "");
    }

    function quoteExpr(s) {
        return "\"" + String(s).replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\"";
    }

    function isTextLayer(l) {
        try { return l instanceof TextLayer; } catch (e) { return false; }
    }

    function isShapeLayer(l) {
        try { return l instanceof ShapeLayer; } catch (e) { return false; }
    }

    function findPropByMatch(group, mn) {
        if (!group) return null;
        var n = 0;
        try { n = group.numProperties; } catch (e) { return null; }

        for (var i = 1; i <= n; i++) {
            var p = group.property(i);
            if (!p) continue;
            if (p.matchName === mn) return p;
            if (p.numProperties !== undefined) {
                var hit = findPropByMatch(p, mn);
                if (hit) return hit;
            }
        }

        return null;
    }

    function textAnimators(layer) {
        return layer.property("ADBE Text Properties").property("ADBE Text Animators");
    }

    // Animator com Opacity 0 e um Range Selector (reaproveita se já existir).
    // Depois de cada addProperty o After invalida as referências, por isso
    // tudo é buscado de novo pelo índice.
    function ensureTextReveal(layer) {
        var anims = textAnimators(layer);
        var i;

        for (i = 1; i <= anims.numProperties; i++) {
            var an = anims.property(i);
            var sels = an.property("ADBE Text Selectors");
            var props = an.property("ADBE Text Animator Properties");
            if (sels && sels.numProperties > 0 && props && props.property("ADBE Text Opacity")) {
                return {ai: i, anim: an.name, sel: sels.property(1).name};
            }
        }

        var ai = anims.addProperty("ADBE Text Animator").propertyIndex;
        textAnimators(layer).property(ai).property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity");
        textAnimators(layer).property(ai).property("ADBE Text Animator Properties").property("ADBE Text Opacity").setValue(0);
        textAnimators(layer).property(ai).property("ADBE Text Selectors").addProperty("ADBE Text Selector");

        var made = textAnimators(layer).property(ai);
        return {ai: ai, anim: made.name, sel: made.property("ADBE Text Selectors").property(1).name};
    }

    function textStartProp(layer, info) {
        return textAnimators(layer).property(info.ai)
            .property("ADBE Text Selectors").property(1)
            .property("ADBE Text Percent Start");
    }

    // Garante um retângulo na shape (cria Rectangle + Fill se não tiver).
    function ensureRectangle(layer) {
        var root = layer.property("ADBE Root Vectors Group");
        if (findPropByMatch(root, "ADBE Vector Rect Size")) return;

        root.addProperty("ADBE Vector Shape - Rect");
        layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Graphic - Fill");
    }

    function rectSizeProp(layer) {
        return findPropByMatch(layer.property("ADBE Root Vectors Group"), "ADBE Vector Rect Size");
    }

    function transformProp(layer, mn) {
        try {
            return layer.property("ADBE Transform Group").property(mn);
        } catch (e) {
            return null;
        }
    }

    // Nomes de Slider Control usados pela própria camada: effect("X")("Slider").
    function sliderNamesIn(code) {
        var out = [];
        var re = /effect\("([^"]+)"\)\("Slider"\)/g;
        var m;

        while ((m = re.exec(code)) !== null) {
            var seen = false;
            for (var i = 0; i < out.length; i++) if (out[i] === m[1]) seen = true;
            if (!seen) out.push(m[1]);
        }

        return out;
    }

    function setSliderValue(layer, name, v) {
        try {
            layer.property("ADBE Effect Parade").property(name).property(1).setValue(v);
        } catch (e) {}
    }

    // Aplica um atalho nas camadas selecionadas. Devolve {applied, skipped, errors, warnings, msg}.
    function applyExpressionToLayers(entry, comp) {
        var res = {applied: 0, skipped: 0, errors: [], warnings: [], msg: ""};
        var kind = entry.target;
        var base = stripExpressionTutorial(entry.code);
        var layers = [];
        var i;

        try {
            var sel = comp.selectedLayers;
            for (i = 0; i < sel.length; i++) layers.push(sel[i]);
        } catch (eSel) {}

        function put(prop, code, label) {
            if (!prop) {
                res.skipped++;
                return;
            }

            try {
                prop.expression = code;
                res.applied++;

                var err = "";
                try { err = prop.expressionError; } catch (eE) {}
                if (err) res.warnings.push(label + ": " + err);
            } catch (e) {
                res.errors.push(label + ": " + e.toString().replace("Error: ", ""));
            }
        }

        // Cria os Slider Control que o código usa e devolve quais eram novos.
        function sliders(layer, code) {
            var names = sliderNamesIn(code);
            var created = [];
            for (var s = 0; s < names.length; s++) {
                try {
                    if (ensureSliderControl(layer, names[s])) created.push(names[s]);
                } catch (eFx) {}
            }
            return created;
        }

        // "user" = vai nas propriedades selecionadas; "any" = idem, ou Position.
        if (kind === "user" || kind === "any") {
            var props = collectSelectedExpressionProperties();

            if (props.length) {
                for (i = 0; i < props.length; i++) {
                    var pn = "Propriedade";
                    try { pn = props[i].name; } catch (eN) {}
                    put(props[i], base, pn);
                }
                return res;
            }

            if (kind === "user") {
                res.msg = EXPRESSION_NEED_MSG.user;
                return res;
            }

            kind = "position";
        }

        if (layers.length === 0) {
            res.msg = "Selecione uma ou mais camadas.";
            return res;
        }

        if (kind === "position" || kind === "rotation" || kind === "scale" || kind === "scale3d" ||
                kind === "opacity" || kind === "anchor") {
            var mn = kind === "position" ? "ADBE Position" : kind === "rotation" ? "ADBE Rotate Z" :
                kind === "opacity" ? "ADBE Opacity" : kind === "anchor" ? "ADBE Anchor Point" : "ADBE Scale";

            for (i = 0; i < layers.length; i++) {
                var L = layers[i];
                if (kind === "scale3d") {
                    try { if (!L.threeDLayer) L.threeDLayer = true; } catch (e3) {}
                }
                sliders(L, base);

                var tp = transformProp(L, mn);
                if (tp && kind === "position") {
                    var sep = false;
                    try { sep = tp.dimensionsSeparated; } catch (eSep) {}
                    if (sep) {
                        res.errors.push(L.name + ": Position com dimensões separadas");
                        continue;
                    }
                }
                put(tp, base, L.name);
            }

            return res;
        }

        if (kind === "sourceText" || kind === "anchorBox" || kind === "textStart") {
            for (i = 0; i < layers.length; i++) {
                var T = layers[i];
                if (!isTextLayer(T)) {
                    res.skipped++;
                    continue;
                }

                var code = base;
                if (kind === "anchorBox") code = code.replace(/thisComp\.layer\("[^"]*"\)/g, "thisLayer");

                var info = kind === "textStart" ? ensureTextReveal(T) : null;
                sliders(T, code);

                var target =
                    kind === "sourceText" ? T.property("ADBE Text Properties").property("ADBE Text Document") :
                    kind === "anchorBox" ? transformProp(T, "ADBE Anchor Point") :
                    textStartProp(T, info);

                put(target, code, T.name);
            }

            if (res.applied === 0 && !res.errors.length) res.msg = EXPRESSION_NEED_MSG[kind];
            return res;
        }

        if (kind === "textChain") {
            var texts = [];
            for (i = 0; i < layers.length; i++) {
                if (isTextLayer(layers[i])) texts.push(layers[i]);
                else res.skipped++;
            }

            if (texts.length < 2) {
                res.msg = EXPRESSION_NEED_MSG.textChain;
                return res;
            }

            var infos = [];
            for (i = 0; i < texts.length; i++) infos.push(ensureTextReveal(texts[i]));

            for (i = 1; i < texts.length; i++) {
                var prev = texts[i - 1];
                var c2 = base
                    .replace(/\.layer\("[^"]*"\)/g, ".layer(" + quoteExpr(prev.name) + ")")
                    .replace(/\.animator\("[^"]*"\)/g, ".animator(" + quoteExpr(infos[i - 1].anim) + ")")
                    .replace(/\.selector\("[^"]*"\)/g, ".selector(" + quoteExpr(infos[i - 1].sel) + ")");

                put(textStartProp(texts[i], infos[i]), c2, texts[i].name);
            }

            return res;
        }

        if (kind === "rectBox" || kind === "rectSliders") {
            var textRef = null;
            var shapes = [];

            for (i = 0; i < layers.length; i++) {
                if (isShapeLayer(layers[i])) shapes.push(layers[i]);
                else if (isTextLayer(layers[i]) && !textRef) textRef = layers[i];
                else res.skipped++;
            }

            if (shapes.length === 0 || (kind === "rectBox" && !textRef)) {
                res.msg = EXPRESSION_NEED_MSG[kind];
                return res;
            }

            for (i = 0; i < shapes.length; i++) {
                var S = shapes[i];
                ensureRectangle(S);

                var c3 = kind === "rectBox"
                    ? base.replace(/thisComp\.layer\("[^"]*"\)/g, "thisComp.layer(" + quoteExpr(textRef.name) + ")")
                    : base.replace(/thisComp\.layer\("[^"]*"\)\.effect/g, "effect");

                var size = [100, 100];
                try { size = rectSizeProp(S).value; } catch (eSz) {}

                var made = sliders(S, c3);
                var names = sliderNamesIn(c3);

                for (var k = 0; k < made.length; k++) {
                    if (kind === "rectBox") setSliderValue(S, made[k], 40); // margem
                    else for (var nn = 0; nn < names.length && nn < 2; nn++) {
                        if (names[nn] === made[k]) setSliderValue(S, made[k], size[nn]);
                    }
                }

                put(rectSizeProp(S), c3, S.name);
            }

            return res;
        }

        return res;
    }

    // Onde as expressões que você adiciona podem ir.
    var EXPRESSION_USER_TARGETS = [
        ["user", "Propriedade selecionada"],
        ["position", "Position"],
        ["scale", "Scale"],
        ["rotation", "Rotation"],
        ["opacity", "Opacity"],
        ["anchor", "Anchor Point"],
        ["sourceText", "Source Text (texto)"]
    ];

    function userTargetLabel(t) {
        for (var i = 0; i < EXPRESSION_USER_TARGETS.length; i++) {
            if (EXPRESSION_USER_TARGETS[i][0] === t) return EXPRESSION_USER_TARGETS[i][1];
        }
        return EXPRESSION_USER_TARGETS[0][1];
    }

    function buildExpressionsTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 4;
        tab.margins = [0, 3, 0, 0];

        var rows = []; // linha da lista → entrada (null = título de categoria)
        var favorites = loadExpressionFavorites();

        var list = tab.add("listbox", undefined, [], {multiselect: false});
        list.alignment = ["fill", "top"];
        list.preferredSize = [60, 300];
        list.helpTip = "Escolha uma expressão, selecione as camadas e clique em APLICAR (ou dê dois cliques)";

        var hint = uiFlex(uiLabel(tab, ""), 60);

        var actRow = tab.add("group");
        actRow.orientation = "row";
        actRow.alignChildren = ["left", "center"];
        actRow.spacing = 3;

        var btnAdd = uiIconButton(actRow, {icon: "plus", tip: "Adicionar uma expressão sua"});
        var btnDel = uiIconButton(actRow, {icon: "trash", tip: "Excluir a expressão sua escolhida na lista"});
        var btnApply = uiIconButton(actRow, {icon: "value", label: "APLICAR", primary: true, height: 24,
            tip: "Aplicar nas camadas selecionadas"});
        uiFlex(btnApply, 60);
        btnApply.alignment = ["fill", "center"];

        // ----- nova expressão (aparece ao clicar no +) -----
        var addBox = tab.add("group");
        addBox.orientation = "column";
        addBox.alignment = ["fill", "top"];
        addBox.alignChildren = ["fill", "top"];
        addBox.spacing = 3;
        addBox.margins = [0, 4, 0, 2];

        var nameRow = addBox.add("group");
        nameRow.orientation = "row";
        nameRow.alignChildren = ["left", "center"];
        nameRow.spacing = 4;
        uiLabel(nameRow, "Nome:").preferredSize.width = 44;
        var txtName = uiFlex(nameRow.add("edittext", undefined, ""));
        txtName.alignment = ["fill", "center"];

        var tgtRow = addBox.add("group");
        tgtRow.orientation = "row";
        tgtRow.alignChildren = ["left", "center"];
        tgtRow.spacing = 4;
        uiLabel(tgtRow, "Vai em:").preferredSize.width = 44;
        var tgtNames = [];
        for (var ti = 0; ti < EXPRESSION_USER_TARGETS.length; ti++) tgtNames.push(EXPRESSION_USER_TARGETS[ti][1]);
        var ddTarget = uiFlex(tgtRow.add("dropdownlist", undefined, tgtNames), 60);
        ddTarget.alignment = ["fill", "center"];
        ddTarget.selection = 0;
        ddTarget.helpTip = "Onde a expressão vai quando você clicar em APLICAR";

        var txtCode = addBox.add("edittext", undefined, "", {multiline: true, scrolling: true, wantReturn: true});
        txtCode.alignment = ["fill", "top"];
        txtCode.preferredSize = [60, 90];
        txtCode.helpTip = "Cole aqui o código da expressão";

        var saveRow = addBox.add("group");
        saveRow.orientation = "row";
        saveRow.alignChildren = ["fill", "center"];
        saveRow.spacing = 4;
        var btnSave = uiIconButton(saveRow, {icon: "save", label: "SALVAR", primary: true, tip: "Salvar na lista (★ Minhas)"});
        uiFlex(btnSave, 60);
        var btnCancel = uiButton(saveRow, "Cancelar");

        uiSetShown(addBox, false);

        var status = addStatus(tab, "Selecione as camadas e clique em APLICAR.");

        function fill(keepName) {
            var lastCat = null;
            var i;

            list.removeAll();
            rows = [];

            function header(t) {
                list.add("item", "— " + t.toUpperCase() + " —");
                rows.push(null);
            }

            // as suas primeiro
            if (favorites.length) {
                header("★ Minhas");
                for (i = 0; i < favorites.length; i++) {
                    var tg = favorites[i].target || "user";
                    list.add("item", "   " + favorites[i].name);
                    rows.push({name: favorites[i].name, code: favorites[i].code, target: tg, mine: true,
                        hint: "Sua expressão: vai em " + userTargetLabel(tg) + "."});
                }
            }

            for (i = 0; i < EXPRESSION_LIBRARY.length; i++) {
                var e = EXPRESSION_LIBRARY[i];
                if (e.cat !== lastCat) {
                    header(e.cat);
                    lastCat = e.cat;
                }
                list.add("item", "   " + e.name);
                rows.push({name: e.name, code: e.code, target: EXPRESSION_TARGETS[i] || "any",
                    hint: EXPRESSION_HINTS[i] || ""});
            }

            var keep = keepName || loadSetting("exprPick", "");
            var pick = 1;
            for (i = 0; i < rows.length; i++) {
                if (rows[i] && rows[i].name === keep) pick = i;
            }
            list.selection = pick;
            showHint();
        }

        function current() {
            if (!list.selection) return null;
            return rows[list.selection.index] || null;
        }

        function showHint() {
            var e = current();
            hint.text = e ? e.hint : "";
        }

        var moving = false;
        list.onChange = function () {
            if (moving || !list.selection) return;
            var idx = list.selection.index;

            // título de categoria: pula para a primeira expressão dele
            if (!rows[idx] && idx + 1 < rows.length) {
                moving = true;
                list.selection = idx + 1;
                moving = false;
            }

            var e = current();
            if (e) saveSetting("exprPick", e.name);
            showHint();
        };

        function apply() {
            var e = current();
            if (!e) {
                uiAlert("Escolha uma expressão na lista.");
                return;
            }

            var comp = app.project ? app.project.activeItem : null;
            if (!isComp(comp)) {
                uiAlert("Abra uma composição.");
                return;
            }

            var res;
            app.beginUndoGroup("Mesmo Tools - Expressão " + e.name);
            try {
                res = applyExpressionToLayers(e, comp);
            } finally {
                app.endUndoGroup();
            }

            if (res.applied === 0 && res.msg) {
                status.text = res.msg;
                uiAlert(res.msg);
                return;
            }

            status.text =
                e.name + ": " + res.applied + " aplicada(s)" +
                (res.skipped ? " | " + res.skipped + " camada(s) ignorada(s)" : "") +
                (res.errors.length ? " | " + res.errors.length + " erro(s)" : "") + ".";

            if (res.errors.length || res.warnings.length) {
                var msg = "";
                if (res.errors.length) msg += "Não foi possível aplicar em:\n" + res.errors.join("\n");
                if (res.warnings.length) {
                    if (msg) msg += "\n\n";
                    msg += "Aplicada, mas a expressão deu erro em:\n" + res.warnings.join("\n");
                }
                uiAlert(msg);
            }
        }

        function openAddBox(show) {
            uiSetShown(addBox, show);
            requestRelayout();
        }

        btnAdd.onClick = function () {
            if (addBox.visible && addBox.maximumSize[1] > 0) {
                openAddBox(false);
                return;
            }

            txtName.text = "";
            txtCode.text = "";
            ddTarget.selection = 0;

            // Se uma propriedade com expressão estiver selecionada, já traz o código dela.
            var props = collectSelectedExpressionProperties();
            for (var i = 0; i < props.length; i++) {
                var ex = "";
                try { ex = props[i].expression; } catch (eEx) {}
                if (trimString(ex) !== "") {
                    txtCode.text = ex;
                    try { txtName.text = props[i].name; } catch (eNm) {}
                    break;
                }
            }

            openAddBox(true);
            status.text = "Dê um nome, escolha onde vai, cole o código e clique em SALVAR.";
        };

        btnCancel.onClick = function () {
            openAddBox(false);
            status.text = "Selecione as camadas e clique em APLICAR.";
        };

        btnSave.onClick = function () {
            var name = trimString(txtName.text);
            var code = txtCode.text;

            if (name === "") {
                uiAlert("Dê um nome para a expressão.");
                return;
            }
            if (trimString(code) === "") {
                uiAlert("Cole o código da expressão.");
                return;
            }

            // Um atalho do Mesmo nunca é sobrescrito: vira uma cópia sua.
            for (var i = 0; i < EXPRESSION_LIBRARY.length; i++) {
                if (EXPRESSION_LIBRARY[i].name === name) {
                    name += " (minha)";
                    break;
                }
            }

            var target = EXPRESSION_USER_TARGETS[ddTarget.selection ? ddTarget.selection.index : 0][0];
            var idx = findFavoriteIndex(favorites, name);

            if (idx === -1) favorites.push({name: name, code: code, target: target});
            else {
                favorites[idx].code = code;
                favorites[idx].target = target;
            }

            if (saveExpressionFavorites(favorites)) {
                fill(name);
                openAddBox(false);
                status.text = (idx === -1 ? "Adicionada: " : "Atualizada: ") + name;
            }
        };

        btnDel.onClick = function () {
            var e = current();
            if (!e || !e.mine) {
                uiAlert("Escolha uma expressão sua (★ Minhas) para excluir. Os atalhos do Mesmo não podem ser excluídos.");
                return;
            }

            if (!confirm("Excluir a expressão \"" + e.name + "\"?")) return;

            var idx = findFavoriteIndex(favorites, e.name);
            if (idx === -1) return;

            favorites.splice(idx, 1);
            if (saveExpressionFavorites(favorites)) {
                fill(null);
                status.text = "Expressão excluída: " + e.name;
            }
        };

        list.onDoubleClick = apply;
        btnApply.onClick = apply;

        fill(null);
    }

    // ================================================================
    // CURVAS — biblioteca de curvas de velocidade
    // Cada curva é um cubic-bezier normalizado (x1, y1, x2, y2), igual ao
    // CSS e ao cubic-bezier.com. Na hora de aplicar, ele é convertido para
    // speed + influence das keyframes do After Effects.
    // ================================================================

    var CURVE_DEFAULTS = [
        // nome, categoria, x1, y1, x2, y2, favorita
        ["Linear", "Básicas", 0.333, 0.333, 0.667, 0.667, 0],
        ["Easy Ease (AE)", "Básicas", 0.333, 0, 0.667, 1, 1],
        ["Easy Ease In (AE)", "Básicas", 0.167, 0.167, 0.667, 1, 0],
        ["Easy Ease Out (AE)", "Básicas", 0.333, 0, 0.833, 0.833, 0],
        ["In Sine", "Sine", 0.12, 0, 0.39, 0, 0],
        ["Out Sine", "Sine", 0.61, 1, 0.88, 1, 0],
        ["InOut Sine", "Sine", 0.37, 0, 0.63, 1, 0],
        ["In Cubic", "Cubic", 0.32, 0, 0.67, 0, 0],
        ["Out Cubic", "Cubic", 0.33, 1, 0.68, 1, 0],
        ["InOut Cubic", "Cubic", 0.65, 0, 0.35, 1, 1],
        ["In Quint", "Quint", 0.64, 0, 0.78, 0, 0],
        ["Out Quint", "Quint", 0.22, 1, 0.36, 1, 0],
        ["InOut Quint", "Quint", 0.83, 0, 0.17, 1, 0],
        ["In Expo", "Expo", 0.7, 0, 0.84, 0, 0],
        ["Out Expo", "Expo", 0.16, 1, 0.3, 1, 1],
        ["InOut Expo", "Expo", 0.87, 0, 0.13, 1, 0],
        ["In Back", "Back", 0.36, 0, 0.66, -0.56, 0],
        ["Out Back", "Back", 0.34, 1.56, 0.64, 1, 0],
        ["InOut Back", "Back", 0.68, -0.6, 0.32, 1.6, 0],
        ["Standard", "Material", 0.4, 0, 0.2, 1, 1],
        ["Emphasized Out", "Material", 0.05, 0.7, 0.1, 1, 0],
        ["Emphasized In", "Material", 0.3, 0, 0.8, 0.15, 0]
    ];

    function round3(v) {
        return Math.round(v * 1000) / 1000;
    }

    function makeCurve(name, cat, x1, y1, x2, y2, fav) {
        return {
            name: String(name),
            cat: String(cat || "Minhas"),
            x1: round3(Math.max(0, Math.min(1, x1))),
            y1: round3(y1),
            x2: round3(Math.max(0, Math.min(1, x2))),
            y2: round3(y2),
            fav: !!fav
        };
    }

    function defaultCurves() {
        var out = [];
        for (var i = 0; i < CURVE_DEFAULTS.length; i++) {
            var d = CURVE_DEFAULTS[i];
            out.push(makeCurve(d[0], d[1], d[2], d[3], d[4], d[5], d[6]));
        }
        return out;
    }

    function curveValuesText(c) {
        return c.x1 + ", " + c.y1 + ", " + c.x2 + ", " + c.y2;
    }

    // Aceita "0.4, 0, 0.2, 1", "cubic-bezier(.4,0,.2,1)" ou "0,4; 0; 0,2; 1".
    function parseCurveValues(s) {
        s = String(s);
        var nums = [];
        var i;

        if (s.indexOf(";") !== -1) {
            var parts = s.replace(/[^\d.,;\-]/g, "").split(";");
            for (i = 0; i < parts.length; i++) {
                if (parts[i] !== "") nums.push(parseFloat(parts[i].replace(",", ".")));
            }
        } else {
            var m = s.match(/-?\d*\.?\d+/g) || [];
            for (i = 0; i < m.length; i++) nums.push(parseFloat(m[i]));
        }

        if (nums.length !== 4) return null;
        for (i = 0; i < 4; i++) if (isNaN(nums[i])) return null;

        return nums;
    }

    // ---------- leitura e gravação ----------

    function getCurveStoreFile() {
        var dir = new Folder(Folder.userData.fsName + "/MesmoTools");
        if (!dir.exists) {
            try { dir.create(); } catch (e) {}
        }
        return new File(dir.fsName + "/speed_curves.txt");
    }

    function readCurveFile(f) {
        if (!f || !f.exists) return null;

        var out = [];

        try {
            f.encoding = "UTF-8";
            if (!f.open("r")) return null;

            while (!f.eof) {
                var line = f.readln();
                if (line === "" || line.charAt(0) === "#") continue;

                var fields = line.split("\t");
                if (fields.length < 3) continue;

                try {
                    var v = parseCurveValues(fields[2]);
                    if (!v) continue;

                    out.push(makeCurve(
                        decodeURIComponent(fields[0]),
                        decodeURIComponent(fields[1]),
                        v[0], v[1], v[2], v[3],
                        fields[3] === "1"
                    ));
                } catch (lineErr) {}
            }

            f.close();
        } catch (e) {
            try { f.close(); } catch (closeErr) {}
            return null;
        }

        return out;
    }

    function writeCurveFile(f, curves) {
        try {
            f.encoding = "UTF-8";
            f.lineFeed = "Unix";

            if (!f.open("w")) throw new Error("Não foi possível abrir o arquivo.");

            f.writeln("# Mesmo Tools speed curves v1 | nome<TAB>categoria<TAB>x1,y1,x2,y2<TAB>favorita");

            for (var i = 0; i < curves.length; i++) {
                var c = curves[i];
                f.writeln(
                    encodeURIComponent(c.name) + "\t" +
                    encodeURIComponent(c.cat) + "\t" +
                    c.x1 + "," + c.y1 + "," + c.x2 + "," + c.y2 + "\t" +
                    (c.fav ? "1" : "0")
                );
            }

            f.close();
            return true;
        } catch (e) {
            try { f.close(); } catch (closeErr) {}
            uiAlert(
                "Não foi possível salvar as curvas:\n" +
                e.toString().replace("Error: ", "") + WRITE_HELP
            );
            return false;
        }
    }

    function findCurveIndex(curves, name) {
        for (var i = 0; i < curves.length; i++) {
            if (curves[i].name === name) return i;
        }
        return -1;
    }

    // ---------- conversão bezier <-> keyframes do AE ----------

    // Fica de fora só o que o After não deixa ter ease (só Hold).
    // Paths de máscara/shape, cores e parâmetros de efeito entram.
    function isCurveCompatibleProperty(p) {
        try {
            if (p.propertyType !== PropertyType.PROPERTY) return false;
            if (!p.canVaryOverTime || p.numKeys < 2) return false;

            var vt = p.propertyValueType;
            if (
                vt === PropertyValueType.NO_VALUE ||
                vt === PropertyValueType.TEXT_DOCUMENT ||
                vt === PropertyValueType.MARKER ||
                vt === PropertyValueType.LAYER_INDEX ||
                vt === PropertyValueType.MASK_INDEX
            ) {
                return false;
            }

            return true;
        } catch (e) {
            return false;
        }
    }

    // Diferença de valor entre duas keys, no formato que o ease espera:
    // 1 dimensão -> [delta]; espacial (ease único) -> [distância]; N dims -> [d1, d2...]
    function keyDeltas(prop, k1, k2, easeLen) {
        var v1 = prop.keyValue(k1);
        var v2 = prop.keyValue(k2);
        var i;

        if (typeof v1 === "number") return [v2 - v1];

        if (v1 instanceof Array) {
            if (easeLen === 1) {
                var sum = 0;
                for (i = 0; i < v1.length; i++) {
                    sum += (v2[i] - v1[i]) * (v2[i] - v1[i]);
                }
                return [Math.sqrt(sum)];
            }

            var out = [];
            for (i = 0; i < easeLen; i++) out.push((v2[i] || 0) - (v1[i] || 0));
            return out;
        }

        return null;
    }

    /*
        Velocidade média do trecho por dimensão, nas unidades do After.
        - Números/vetores: (v2 - v1) / tempo.
        - Paths de máscara e de shape (e outros tipos sem número): o próprio
          After calcula. O trecho fica linear por um instante e a velocidade
          que ele mostra é a média.
    */
    function segmentAverageSpeeds(prop, k1, k2, easeLen, dt) {
        var out = [];
        var d;
        var deltas = keyDeltas(prop, k1, k2, easeLen);

        if (deltas) {
            for (d = 0; d < easeLen; d++) out.push(deltas[d] / dt);
            return out;
        }

        var LIN = KeyframeInterpolationType.LINEAR;
        prop.setInterpolationTypeAtKey(k1, prop.keyInInterpolationType(k1), LIN);
        prop.setInterpolationTypeAtKey(k2, LIN, prop.keyOutInterpolationType(k2));

        var e = prop.keyOutTemporalEase(k1);
        for (d = 0; d < easeLen; d++) out.push(e[d] ? e[d].speed : 0);
        return out;
    }

    /*
        Prepara um trecho UMA vez (no clique): interpolação Bezier, sem
        auto-bezier/continuous e velocidade média. Durante o arraste só o
        ease é reaplicado, o que é bem mais leve para o After.
    */
    function prepareCurveSegment(prop, k1, k2) {
        var dt = prop.keyTime(k2) - prop.keyTime(k1);
        if (dt <= 0) return null;

        var easeLen = prop.keyOutTemporalEase(k1).length;
        var avg = segmentAverageSpeeds(prop, k1, k2, easeLen, dt);
        var BEZ = KeyframeInterpolationType.BEZIER;

        prop.setInterpolationTypeAtKey(k1, prop.keyInInterpolationType(k1), BEZ);
        prop.setInterpolationTypeAtKey(k2, BEZ, prop.keyOutInterpolationType(k2));

        try { prop.setTemporalContinuousAtKey(k1, false); } catch (e1) {}
        try { prop.setTemporalAutoBezierAtKey(k1, false); } catch (e2) {}
        try { prop.setTemporalContinuousAtKey(k2, false); } catch (e3) {}
        try { prop.setTemporalAutoBezierAtKey(k2, false); } catch (e4) {}

        return {prop: prop, k1: k1, k2: k2, easeLen: easeLen, avg: avg};
    }

    /*
        Conversão (mesma ideia do Flow):
        saída da 1ª key:   influence = x1 * 100,       speed = (y1 / x1) * velocidadeMédia
        entrada da 2ª key: influence = (1 - x2) * 100, speed = ((1 - y2) / (1 - x2)) * velocidadeMédia
        mode: "both" | "out" | "in"
    */
    function applyPreparedCurve(seg, c, mode) {
        var x1 = Math.max(0.001, Math.min(1, c.x1));
        var x2 = Math.max(0, Math.min(0.999, c.x2));
        var outInf = Math.max(0.1, Math.min(100, x1 * 100));
        var inInf = Math.max(0.1, Math.min(100, (1 - x2) * 100));
        var outEase = [];
        var inEase = [];

        for (var d = 0; d < seg.easeLen; d++) {
            outEase.push(new KeyframeEase((c.y1 / x1) * seg.avg[d], outInf));
            inEase.push(new KeyframeEase(((1 - c.y2) / (1 - x2)) * seg.avg[d], inInf));
        }

        // o outro lado de cada key é lido na hora: trechos encadeados
        // (k1-k2, k2-k3) não sobrescrevem um ao outro
        if (mode !== "in") {
            seg.prop.setTemporalEaseAtKey(seg.k1, seg.prop.keyInTemporalEase(seg.k1), outEase);
        }
        if (mode !== "out") {
            seg.prop.setTemporalEaseAtKey(seg.k2, inEase, seg.prop.keyOutTemporalEase(seg.k2));
        }

        return true;
    }

    function applyCurveToSegment(prop, k1, k2, c, mode) {
        var seg = prepareCurveSegment(prop, k1, k2);
        if (!seg) return false;
        return applyPreparedCurve(seg, c, mode);
    }

    // Keyframes selecionadas: [{prop, keys:[...]}] nas propriedades que aceitam ease.
    function collectSelectedKeyframes(comp) {
        var props = [];
        var out = [];
        var i;

        function addProp(p) {
            if (!p) return;
            for (var k = 0; k < props.length; k++) if (props[k] === p) return;
            props.push(p);
        }

        try {
            var cp = comp.selectedProperties;
            for (i = 0; i < cp.length; i++) addProp(cp[i]);
        } catch (e1) {}

        try {
            var layers = comp.selectedLayers;
            for (i = 0; i < layers.length; i++) {
                var lp = layers[i].selectedProperties;
                for (var j = 0; j < lp.length; j++) addProp(lp[j]);
            }
        } catch (e2) {}

        for (i = 0; i < props.length; i++) {
            try {
                if (props[i].propertyType !== PropertyType.PROPERTY) continue;
                var keys = props[i].selectedKeys;
                if (!keys || keys.length === 0) continue;
                if (!isCurveCompatibleProperty(props[i])) continue;
                out.push({prop: props[i], keys: keys});
            } catch (e3) {}
        }

        return out;
    }

    /*
        Easy ease clássico, por keyframe (como o F9 / Keyframe Velocity):
        velocidade 0 e só a influência muda.
        side: "in" (lado que chega), "out" (lado que sai) ou "both".
    */
    function applyClassicEase(entries, side, inInf, outInf) {
        var BEZ = KeyframeInterpolationType.BEZIER;
        var count = 0;

        inInf = Math.max(0.1, Math.min(100, inInf));
        outInf = Math.max(0.1, Math.min(100, outInf));

        for (var i = 0; i < entries.length; i++) {
            var p = entries[i].prop;
            var keys = entries[i].keys;

            for (var j = 0; j < keys.length; j++) {
                var k = keys[j];
                var curIn = p.keyInTemporalEase(k);
                var curOut = p.keyOutTemporalEase(k);
                var newIn = curIn;
                var newOut = curOut;
                var d;

                if (side !== "out") {
                    newIn = [];
                    for (d = 0; d < curIn.length; d++) newIn.push(new KeyframeEase(0, inInf));
                }
                if (side !== "in") {
                    newOut = [];
                    for (d = 0; d < curOut.length; d++) newOut.push(new KeyframeEase(0, outInf));
                }

                p.setInterpolationTypeAtKey(
                    k,
                    side !== "out" ? BEZ : p.keyInInterpolationType(k),
                    side !== "in" ? BEZ : p.keyOutInterpolationType(k)
                );
                try { p.setTemporalContinuousAtKey(k, false); } catch (e1) {}
                try { p.setTemporalAutoBezierAtKey(k, false); } catch (e2) {}

                p.setTemporalEaseAtKey(k, newIn, newOut);
                count++;
            }
        }

        return count;
    }

    // Segmentos [prop, k1, k2] a partir das keyframes selecionadas na comp ativa.
    function collectCurveSegments(comp) {
        var props = [];
        var segments = [];
        var skipped = 0;
        var i;

        function addProp(p) {
            if (!p) return;
            for (var k = 0; k < props.length; k++) if (props[k] === p) return;
            props.push(p);
        }

        try {
            var cp = comp.selectedProperties;
            for (i = 0; i < cp.length; i++) addProp(cp[i]);
        } catch (e1) {}

        try {
            var layers = comp.selectedLayers;
            for (i = 0; i < layers.length; i++) {
                var lp = layers[i].selectedProperties;
                for (var j = 0; j < lp.length; j++) addProp(lp[j]);
            }
        } catch (e2) {}

        for (i = 0; i < props.length; i++) {
            var p = props[i];
            var keys;

            try {
                if (p.propertyType !== PropertyType.PROPERTY) continue;
                keys = p.selectedKeys;
                if (!keys || keys.length === 0) continue;
            } catch (e3) {
                continue;
            }

            if (!isCurveCompatibleProperty(p)) {
                skipped++;
                continue;
            }

            keys = keys.slice(0).sort(function (a, b) { return a - b; });

            if (keys.length === 1) {
                if (keys[0] < p.numKeys) segments.push([p, keys[0], keys[0] + 1]);
                else segments.push([p, keys[0] - 1, keys[0]]);
                continue;
            }

            for (var s = 0; s < keys.length - 1; s++) {
                if (keys[s + 1] === keys[s] + 1) segments.push([p, keys[s], keys[s + 1]]);
            }
        }

        return {segments: segments, skipped: skipped};
    }

    // ---------- aba ----------
    // Tudo ao vivo: escolher uma curva no dropdown, arrastar as alças ou
    // digitar os valores já muda as keyframes selecionadas na timeline.

    // ---------- bounce ----------

    var BOUNCE_TAG = "// Mesmo Tools - Bounce";

    // Sliders de cada tipo: [nome, valor inicial]. Os nomes vão para a expressão.
    var BOUNCE_ELASTIC_SLIDERS = [
        ["Bounce Amplitude", 8],
        ["Bounce Frequência", 2.5],
        ["Bounce Decaimento", 5]
    ];
    var BOUNCE_BALL_SLIDERS = [
        ["Quique Elasticidade", 70],
        ["Quique Duração", 8],
        ["Quique Máximo", 8]
    ];

    function bounceExpression(kind) {
        var S = kind === "ball" ? BOUNCE_BALL_SLIDERS : BOUNCE_ELASTIC_SLIDERS;
        var fx = function (i) { return "effect(\"" + S[i][0] + "\")(\"Slider\")"; };

        // Acha a última keyframe antes do tempo atual.
        var head =
            BOUNCE_TAG + (kind === "ball" ? " (quique)" : " (elástico)") + "\n" +
            "var n = 0;\n" +
            "if (numKeys > 0) {\n" +
            "    n = nearestKey(time).index;\n" +
            "    if (key(n).time > time) n--;\n" +
            "}\n";

        if (kind !== "ball") {
            // Passa do ponto depois da keyframe e balança até parar.
            return head +
                "var amp = " + fx(0) + " / 100;\n" +
                "var freq = " + fx(1) + ";\n" +
                "var decay = " + fx(2) + ";\n" +
                "var t = n > 0 ? time - key(n).time : 0;\n" +
                "if (n > 0 && t > 0) {\n" +
                "    var v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);\n" +
                "    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\n" +
                "} else {\n" +
                "    value;\n" +
                "}";
        }

        // Bate no valor da keyframe e quica de volta, sem passar do ponto.
        return head +
            "var e = Math.max(0, Math.min(0.99, " + fx(0) + " / 100));\n" +
            "var dur = Math.max(1, " + fx(1) + ") * thisComp.frameDuration;\n" +
            "var nMax = Math.max(1, Math.round(" + fx(2) + "));\n" +
            "if (n > 0 && time > key(n).time) {\n" +
            "    var t = time - key(n).time;\n" +
            "    var v = -velocityAtTime(key(n).time - 0.001) * e;\n" +
            "    var vl = length(v);\n" +
            "    var vu = (value instanceof Array) ? (vl > 0 ? normalize(v) : v * 0) : (v < 0 ? -1 : 1);\n" +
            "    var tCur = 0;\n" +
            "    var segDur = dur;\n" +
            "    var g = vl > 0 ? 2 * vl / segDur : 1;\n" +
            "    var tNext = segDur;\n" +
            "    var nb = 1;\n" +
            "    while (tNext < t && nb <= nMax) {\n" +
            "        vl *= e;\n" +
            "        segDur *= e;\n" +
            "        tCur = tNext;\n" +
            "        tNext += segDur;\n" +
            "        nb++;\n" +
            "    }\n" +
            "    if (nb <= nMax) {\n" +
            "        var d = t - tCur;\n" +
            "        value + vu * d * (vl - g * d / 2);\n" +
            "    } else {\n" +
            "        value;\n" +
            "    }\n" +
            "} else {\n" +
            "    value;\n" +
            "}";
    }

    function isBounceExpression(code) {
        return String(code).indexOf(BOUNCE_TAG) === 0;
    }

    /*
        Coloca o bounce nas propriedades selecionadas e cria os sliders na camada.
        Devolve {applied, noKeys, errors}.
    */
    function applyBounce(kind) {
        var res = {applied: 0, noKeys: 0, errors: []};
        var props = collectSelectedExpressionProperties();
        var S = kind === "ball" ? BOUNCE_BALL_SLIDERS : BOUNCE_ELASTIC_SLIDERS;
        var code = bounceExpression(kind);
        var refs = [];
        var i;

        if (props.length === 0) return null;

        // Adicionar efeitos invalida as referências: guarda o caminho de cada propriedade.
        for (i = 0; i < props.length; i++) {
            try { refs.push(propertyPath(props[i])); } catch (eRef) {}
        }

        for (i = 0; i < refs.length; i++) {
            var layer = refs[i].layer;
            for (var k = 0; k < S.length; k++) {
                try {
                    if (ensureSliderControl(layer, S[k][0])) {
                        layer.property("ADBE Effect Parade").property(S[k][0]).property(1).setValue(S[k][1]);
                    }
                } catch (eFx) {}
            }
        }

        for (i = 0; i < refs.length; i++) {
            var p = null;
            var label = "Propriedade";

            try {
                p = resolvePropertyPath(refs[i]);
                label = refs[i].layer.name + " › " + p.name;
            } catch (eRes) {}

            if (!p) continue;

            try {
                p.expression = code;
                res.applied++;
                if (p.numKeys < 2) res.noKeys++;

                var err = "";
                try { err = p.expressionError; } catch (eE) {}
                if (err) res.errors.push(label + ": " + err);
            } catch (eSet) {
                res.errors.push(label + ": " + eSet.toString().replace("Error: ", ""));
            }
        }

        return res;
    }

    // Tira o bounce (só as expressões criadas por este botão).
    function removeBounce() {
        var props = collectSelectedExpressionProperties();
        var removed = 0;

        for (var i = 0; i < props.length; i++) {
            try {
                if (isBounceExpression(props[i].expression)) {
                    props[i].expression = "";
                    removed++;
                }
            } catch (e) {}
        }

        return props.length ? removed : -1;
    }

    function buildCurvesTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 5;
        tab.margins = [0, 3, 0, 0];

        var ED_RANGE = [-0.6, 1.6];
        var ED_PAD = 12;
        var LIVE_INTERVAL = 100; // ms entre aplicações durante o arraste

        var curves = readCurveFile(getCurveStoreFile());
        if (!curves) {
            curves = defaultCurves();
            try { writeCurveFile(getCurveStoreFile(), curves); } catch (eSeed) {}
        }

        var lib = {
            selected: null,
            edit: makeCurve("", "Minhas", 0.333, 0, 0.667, 1, false),
            busy: false,
            ddMap: []
        };

        // ----- Biblioteca (dropdown) -----
        var libRow = tab.add("group");
        libRow.orientation = "row";
        libRow.alignChildren = ["fill", "center"];
        libRow.spacing = 4;

        var ddCurves = libRow.add("dropdownlist", undefined, []);
        ddCurves.alignment = ["fill", "center"];
        ddCurves.helpTip = "Escolha uma curva: ela já é aplicada nas keyframes selecionadas";

        var btnFav = uiIconButton(libRow, {icon: "star", tip: "Favoritar / desfavoritar (favoritas aparecem no topo)"});
        var btnSave = uiIconButton(libRow, {icon: "save", tip: "Salvar a curva do editor na biblioteca (atualiza se o nome já existir)"});
        var btnDelete = uiIconButton(libRow, {icon: "trash", tip: "Excluir a curva escolhida da biblioteca"});
        var btnReset = uiIconButton(libRow, {icon: "reset", tip: "Resetar a curva (0.333, 0, 0.667, 1) e aplicar nas keyframes selecionadas"});

        // ----- Modo: Clássico | Valor | Velocidade -----
        var modeSeg = uiSegmented(tab, [
            {value: "classic", label: "Clássico", icon: "classic", tip: "Easy ease clássico: influência de entrada e saída, velocidade 0"},
            {value: "value", label: "Valor", icon: "value", tip: "Curva de valor (como o Value Graph)"},
            {value: "speed", label: "Velocidade", icon: "speed", tip: "Curva de velocidade (como o Speed Graph): alças = influência e speed"}
        ], function (v) { setMode(v); });

        // ----- Editor -----
        var edRow = tab.add("group");
        edRow.orientation = "row";
        edRow.alignChildren = ["left", "top"];
        edRow.spacing = 6;

        var editor = edRow.add("group");
        editor.alignment = ["left", "top"];
        editor.preferredSize = [128, 128];
        editor.helpTip = "Arraste as alças: as keyframes selecionadas mudam na hora. Shift trava o eixo (só para os lados ou só para cima/baixo).";

        var edSide = edRow.add("group");
        edSide.orientation = "column";
        edSide.alignment = ["fill", "top"];
        edSide.alignChildren = ["fill", "top"];
        edSide.spacing = 3;

        function sideRow(label) {
            var r = edSide.add("group");
            r.orientation = "row";
            r.alignChildren = ["fill", "center"];
            var l = uiLabel(r, label);
            l.preferredSize.width = 54;
            return r;
        }

        var txtValues = uiFlex(sideRow("Bezier:").add("edittext", undefined, ""));
        txtValues.helpTip = "x1, y1, x2, y2 — pode colar do cubic-bezier.com. Enter aplica.";

        var infoText = uiFlex(uiLabel(edSide, ""));
        infoText.helpTip = "Influência (%) e velocidade (× a velocidade média do trecho) de cada keyframe.";

        var txtName = sideRow("Nome:").add("edittext", undefined, "");
        uiFlex(txtName);

        var txtCat = sideRow("Categoria:").add("edittext", undefined, "Minhas");
        uiFlex(txtCat);
        txtCat.helpTip = "Digite uma categoria existente ou crie uma nova";

        // ----- Clássico (easy ease com influência ajustável) -----
        var classicSec = tab.add("group");
        classicSec.orientation = "column";
        classicSec.alignment = ["fill", "top"];
        classicSec.alignChildren = ["fill", "top"];
        classicSec.spacing = 2;
        var classic = {
            "in": parseFloat(loadSetting("classicIn", "33.33")),
            "out": parseFloat(loadSetting("classicOut", "33.33")),
            "both": parseFloat(loadSetting("classicBoth", "33.33")),
            last: 0
        };
        var CLASSIC_ROWS = [
            {side: "in", glyph: "<", tip: "Entrada: influência do lado que chega em cada keyframe"},
            {side: "out", glyph: ">", tip: "Saída: influência do lado que sai de cada keyframe"},
            {side: "both", glyph: "×", tip: "Ambos: entrada e saída com a mesma influência"}
        ];
        var classicCtl = {};

        function fmtInf(v) {
            v = Math.max(0.1, Math.min(100, v));
            return v < 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v));
        }

        // Ícone do botão de aplicar: quadrado, meio-diamante e círculo, como na referência.
        function drawClassicIcon(state) {
            var g = this.graphics;
            var w = this.size[0];
            var h = this.size[1];
            var c = state.leftButtonPressed ? THEME.accentDown : (state.mouseOver ? THEME.accentHover : THEME.accent);
            var cx = w / 2;
            var cy = h / 2;
            var r = 5;

            if (state.mouseOver) {
                uiRoundRect(g, 0, 0, w, h, 4);
                g.fillPath(uiBrush(g, THEME.surface));
            }

            g.newPath();
            if (this.mesmoSide === "in") {
                uiRoundRect(g, cx - r, cy - r, r * 2, r * 2, 2);
            } else if (this.mesmoSide === "out") {
                g.moveTo(cx, cy - r - 1);
                g.lineTo(cx + r + 1, cy);
                g.lineTo(cx, cy + r + 1);
                g.lineTo(cx - r - 1, cy);
                g.closePath();
                g.fillPath(uiBrush(g, c));
                // metade "vazada": ease só de um lado
                g.newPath();
                g.moveTo(cx, cy - r + 3);
                g.lineTo(cx - r + 2, cy);
                g.lineTo(cx, cy + r - 3);
                g.closePath();
                g.fillPath(uiBrush(g, THEME.well));
                return;
            } else {
                g.ellipsePath(cx - r, cy - r, r * 2, r * 2);
            }
            g.fillPath(uiBrush(g, c));
        }

        function drawGlyph() {
            var g = this.graphics;
            var font = uiFont("BOLD", 13);
            uiText(g, this.mesmoGlyph, font, THEME.textDim, 0, 0, this.size[0], this.size[1]);
        }

        function classicApply(side, undoName) {
            var comp = app.project ? app.project.activeItem : null;
            if (!isComp(comp)) {
                status.text = "Abra uma comp e selecione keyframes.";
                return;
            }

            var entries = collectSelectedKeyframes(comp);
            if (entries.length === 0) {
                status.text = "Selecione keyframes para aplicar o ease clássico.";
                return;
            }

            var inInf = side === "both" ? classic.both : classic["in"];
            var outInf = side === "both" ? classic.both : classic.out;
            var n = 0;

            app.beginUndoGroup(undoName || "Mesmo Tools - Ease clássico");
            try {
                n = applyClassicEase(entries, side, inInf, outInf);
            } finally {
                app.endUndoGroup();
            }

            var label = side === "in" ? "Entrada " + fmtInf(inInf) + "%"
                : side === "out" ? "Saída " + fmtInf(outInf) + "%"
                : "Entrada e saída " + fmtInf(inInf) + "%";
            status.text = "Clássico: " + label + " em " + n + " keyframe(s).";
        }

        function setClassicValue(side, v, fromSlider) {
            v = Math.max(0.1, Math.min(100, v));
            classic[side] = v;
            saveSetting(side === "in" ? "classicIn" : side === "out" ? "classicOut" : "classicBoth", v);

            var ctl = classicCtl[side];
            ctl.field.text = fmtInf(v);
            if (!fromSlider) ctl.slider.value = v;

            // "Ambos" acompanha: mexer nele ajusta também os outros dois
            if (side === "both") {
                classic["in"] = v;
                classic.out = v;
                classicCtl["in"].slider.value = v;
                classicCtl["in"].field.text = fmtInf(v);
                classicCtl.out.slider.value = v;
                classicCtl.out.field.text = fmtInf(v);
            }
        }

        for (var cr = 0; cr < CLASSIC_ROWS.length; cr++) {
            var def = CLASSIC_ROWS[cr];
            var rowC = classicSec.add("group");
            rowC.orientation = "row";
            rowC.alignChildren = ["fill", "center"];
            rowC.spacing = 4;

            var glyph = rowC.add("group");
            glyph.preferredSize = [12, 20];
            glyph.mesmoGlyph = def.glyph;
            glyph.onDraw = drawGlyph;
            glyph.helpTip = def.tip;

            var sl = rowC.add("slider", undefined, classic[def.side], 0.1, 100);
            sl.alignment = ["fill", "center"];
            sl.preferredSize.width = 60;
            sl.helpTip = def.tip;

            var fld = rowC.add("edittext", undefined, fmtInf(classic[def.side]));
            fld.characters = 4;
            fld.helpTip = def.tip + " (0,1 a 100)";

            var ico = rowC.add("button", undefined, "");
            ico.preferredSize = [22, 20];
            ico.mesmoSide = def.side;
            ico.onDraw = drawClassicIcon;
            ico.helpTip = "Aplicar " + (def.side === "in" ? "na entrada" : def.side === "out" ? "na saída" : "nos dois lados") + " das keyframes selecionadas";

            classicCtl[def.side] = {slider: sl, field: fld};

            (function (side, slider, field, icon) {
                // arrastando: aplica ao vivo, no máximo a cada 100 ms
                slider.onChanging = function () {
                    setClassicValue(side, slider.value, true);
                    if (cbLive.value && new Date().getTime() - classic.last >= 100) {
                        classic.last = new Date().getTime();
                        classicApply(side, "Mesmo Tools - Ease clássico (arrastar)");
                    }
                };
                // soltou: valor final exato
                slider.onChange = function () {
                    setClassicValue(side, slider.value, true);
                    if (cbLive.value) classicApply(side);
                };
                field.onChange = function () {
                    var v = parseFloat(String(field.text).replace(",", "."));
                    if (isNaN(v)) {
                        field.text = fmtInf(classic[side]);
                        return;
                    }
                    setClassicValue(side, v, false);
                    if (cbLive.value) classicApply(side);
                };
                icon.onClick = function () {
                    classicApply(side);
                };
            })(def.side, sl, fld, ico);
        }

        var cbLive = uiFlex(tab.add("checkbox", undefined, "Ao vivo nas keyframes selecionadas"));
        cbLive.value = loadSetting("curvesLive", "1") === "1";

        // ----- bounce -----
        var bounceRow = tab.add("group");
        bounceRow.orientation = "row";
        bounceRow.alignment = ["fill", "top"];
        bounceRow.alignChildren = ["left", "center"];
        bounceRow.spacing = 3;

        var ddBounce = bounceRow.add("dropdownlist", undefined, ["Elástico", "Quique"]);
        ddBounce.preferredSize.width = 84;
        ddBounce.selection = loadSetting("bounceKind", "elastic") === "ball" ? 1 : 0;
        ddBounce.helpTip = "Elástico: passa do ponto e balança até parar.\nQuique: bate no valor final e quica de volta, como uma bola.";
        ddBounce.onChange = function () {
            if (ddBounce.selection) saveSetting("bounceKind", ddBounce.selection.index === 1 ? "ball" : "elastic");
        };

        var btnBounce = uiIconButton(bounceRow, {icon: "bounce", label: "BOUNCE", primary: true,
            tip: "Coloca a expressão de bounce na propriedade selecionada (Scale, Position, Rotation, Opacity, efeitos…) e cria os sliders de ajuste na camada"});
        uiFlex(btnBounce, 60);
        btnBounce.alignment = ["fill", "center"];

        var btnUnbounce = uiIconButton(bounceRow, {icon: "trash", tip: "Tirar o bounce das propriedades selecionadas"});

        btnBounce.onClick = function () {
            var kind = ddBounce.selection && ddBounce.selection.index === 1 ? "ball" : "elastic";
            var res;

            app.beginUndoGroup("Mesmo Tools - Bounce");
            try {
                res = applyBounce(kind);
            } finally {
                app.endUndoGroup();
            }

            if (!res) {
                uiAlert("Selecione a propriedade que vai ter o bounce (Scale, Position, Rotation…).");
                return;
            }

            status.text = "Bounce " + (kind === "ball" ? "quique" : "elástico") + " em " + res.applied + " propriedade(s)" +
                (res.noKeys ? " | " + res.noKeys + " com menos de 2 keyframes (o bounce precisa de movimento chegando na key)" : "") + ".";

            if (res.errors.length) uiAlert("A expressão deu erro em:\n" + res.errors.join("\n"));
        };

        btnUnbounce.onClick = function () {
            var n;

            app.beginUndoGroup("Mesmo Tools - Tirar bounce");
            try {
                n = removeBounce();
            } finally {
                app.endUndoGroup();
            }

            if (n < 0) {
                uiAlert("Selecione as propriedades que têm o bounce.");
                return;
            }

            status.text = n ? "Bounce removido de " + n + " propriedade(s). Os sliders continuam na camada." : "Nenhuma propriedade selecionada tinha o bounce.";
        };

        var status = addStatus(tab, "Selecione keyframes e mexa no editor.");

        // ----- desenho do editor -----

        lib.view = loadSetting("curvesGraph", "value");
        if (lib.view !== "speed" && lib.view !== "classic") lib.view = "value";
        lib.mode = lib.view === "speed" ? "speed" : "value";

        function edBox() {
            var w = editor.size[0];
            var h = editor.size[1];
            return {x: ED_PAD, y: ED_PAD, w: w - ED_PAD * 2, h: h - ED_PAD * 2};
        }

        // Velocidades relativas à velocidade média do trecho (1 = média).
        function speedsOf(c) {
            var x1 = Math.max(0.001, c.x1);
            var x2 = Math.min(0.999, c.x2);
            return {s1: c.y1 / x1, s2: (1 - c.y2) / (1 - x2)};
        }

        // Velocidade ao longo do tempo: pontos [x, v] amostrados da bezier.
        function speedSamples(c) {
            var out = [];
            for (var i = 0; i <= 40; i++) {
                var t = i / 40;
                var mt = 1 - t;
                var dx = 3 * mt * mt * c.x1 + 6 * mt * t * (c.x2 - c.x1) + 3 * t * t * (1 - c.x2);
                var dy = 3 * mt * mt * c.y1 + 6 * mt * t * (c.y2 - c.y1) + 3 * t * t * (1 - c.y2);
                if (Math.abs(dx) < 1e-6) continue;
                out.push([bezierPoint(c, t)[0], dy / dx]);
            }
            return out;
        }

        function speedRangeOf(c) {
            var sp = speedsOf(c);
            var lo = Math.min(0, sp.s1, sp.s2);
            var hi = Math.max(2, sp.s1, sp.s2);
            var smp = speedSamples(c);
            for (var i = 0; i < smp.length; i++) {
                if (smp[i][1] < lo) lo = smp[i][1];
                if (smp[i][1] > hi) hi = smp[i][1];
            }
            var pad = (hi - lo) * 0.12;
            return [lo - pad, hi + pad];
        }

        // Faixa vertical: fixa no modo Valor; no modo Velocidade acompanha a
        // curva, mas fica congelada durante o arraste (senão a alça "foge").
        function yRange() {
            if (lib.mode !== "speed") return ED_RANGE;
            if (!lib.frozenRange) lib.speedRange = speedRangeOf(lib.edit);
            return lib.speedRange;
        }

        function edX(v, b) { return b.x + v * b.w; }
        function edY(v, b) { var r = yRange(); return b.y + b.h - (v - r[0]) / (r[1] - r[0]) * b.h; }
        function edInvX(px, b) { return (px - b.x) / b.w; }
        function edInvY(py, b) { var r = yRange(); return r[0] + (b.y + b.h - py) / b.h * (r[1] - r[0]); }

        // Onde estão as duas alças (em pixels) no modo atual.
        function handlePoints(b) {
            var e = lib.edit;
            if (lib.mode === "speed") {
                var sp = speedsOf(e);
                return [[edX(e.x1, b), edY(sp.s1, b)], [edX(e.x2, b), edY(sp.s2, b)]];
            }
            return [[edX(e.x1, b), edY(e.y1, b)], [edX(e.x2, b), edY(e.y2, b)]];
        }

        var drag = 0;
        var dragStart = null;

        function drawFrame(g, b, w, h) {
            uiRoundRect(g, 0, 0, w, h, 5);
            g.fillPath(uiBrush(g, THEME.well));

            g.newPath();
            g.rectPath(b.x, b.y, b.w, b.h);
            g.fillPath(uiBrush(g, THEME.grid));

            g.newPath();
            for (var i = 1; i < 4; i++) {
                var gx = Math.round(edX(i / 4, b)) + 0.5;
                g.moveTo(gx, b.y);
                g.lineTo(gx, b.y + b.h);
            }
            g.strokePath(uiPen(g, THEME.surface, 1));
        }

        function drawHandles(g, pts, anchors) {
            var i;

            g.newPath();
            for (i = 0; i < 2; i++) {
                g.moveTo(anchors[i][0], anchors[i][1]);
                g.lineTo(pts[i][0], pts[i][1]);
            }
            g.strokePath(uiPen(g, THEME.textDim, 1));

            for (i = 0; i < 2; i++) {
                g.newPath();
                g.rectPath(anchors[i][0] - 3, anchors[i][1] - 3, 6, 6);
                g.fillPath(uiBrush(g, THEME.text));
            }

            for (i = 0; i < 2; i++) {
                g.newPath();
                g.ellipsePath(pts[i][0] - 5, pts[i][1] - 5, 10, 10);
                g.fillPath(uiBrush(g, drag === i + 1 ? THEME.accent : THEME.text));
                g.newPath();
                g.ellipsePath(pts[i][0] - 5, pts[i][1] - 5, 10, 10);
                g.strokePath(uiPen(g, THEME.well, 2));
            }
        }

        editor.onDraw = function () {
            var g = this.graphics;
            var b = edBox();
            var e = lib.edit;
            var pts = handlePoints(b);
            var i;

            drawFrame(g, b, this.size[0], this.size[1]);

            if (lib.mode === "speed") {
                var sp = speedsOf(e);
                var y0 = Math.round(edY(0, b)) + 0.5;
                var yAvg = Math.round(edY(1, b)) + 0.5;

                // linha de velocidade zero e da velocidade média
                g.newPath();
                g.moveTo(b.x, y0);
                g.lineTo(b.x + b.w, y0);
                g.strokePath(uiPen(g, THEME.line, 1));

                g.newPath();
                for (i = 0; i < b.w; i += 6) {
                    g.moveTo(b.x + i, yAvg);
                    g.lineTo(b.x + Math.min(i + 3, b.w), yAvg);
                }
                g.strokePath(uiPen(g, THEME.surfaceHover, 1));

                var smp = speedSamples(e);
                g.newPath();
                for (i = 0; i < smp.length; i++) {
                    var px = edX(smp[i][0], b);
                    var py = edY(smp[i][1], b);
                    if (i === 0) g.moveTo(px, py);
                    else g.lineTo(px, py);
                }
                g.strokePath(uiPen(g, THEME.accent, 2.5));

                drawHandles(g, pts, [[edX(0, b), edY(sp.s1, b)], [edX(1, b), edY(sp.s2, b)]]);
            } else {
                var top = edY(1, b);
                var bottom = edY(0, b);

                g.newPath();
                g.moveTo(b.x, Math.round(bottom) + 0.5);
                g.lineTo(b.x + b.w, Math.round(bottom) + 0.5);
                g.moveTo(b.x, Math.round(top) + 0.5);
                g.lineTo(b.x + b.w, Math.round(top) + 0.5);
                g.strokePath(uiPen(g, THEME.surface, 1));

                g.newPath();
                g.moveTo(edX(0, b), bottom);
                g.lineTo(edX(1, b), top);
                g.strokePath(uiPen(g, THEME.line, 1));

                uiStrokeCurve(g, e, b.x, b.y, b.w, b.h, ED_RANGE, THEME.accent, 2.5);

                drawHandles(g, pts, [[edX(0, b), bottom], [edX(1, b), top]]);
            }
        };

        function setMode(m) {
            var classicMode = m === "classic";
            lib.mode = classicMode ? (lib.mode === "speed" ? "speed" : "value") : m;
            lib.view = m;
            saveSetting("curvesGraph", m);
            modeSeg.select(m, true);

            // Clássico troca o editor pelos sliders de influência
            uiSetShown(edRow, !classicMode);
            uiSetShown(classicSec, classicMode);
            uiRedraw(editor);
            requestRelayout();
        }

        // ----- aplicar ao vivo -----

        var live = {segments: null, skipped: 0, last: 0};

        function now() {
            return new Date().getTime();
        }

        function findSegments() {
            var comp = app.project ? app.project.activeItem : null;
            if (!isComp(comp)) return {segments: [], skipped: 0};
            return collectCurveSegments(comp);
        }

        // Prepara os trechos (uma vez). Os que falharem são contados.
        function prepareSegments(raw) {
            var out = [];
            var failed = 0;

            for (var i = 0; i < raw.length; i++) {
                try {
                    var seg = prepareCurveSegment(raw[i][0], raw[i][1], raw[i][2]);
                    if (seg) out.push(seg);
                } catch (e) {
                    failed++;
                }
            }

            return {segments: out, failed: failed};
        }

        // Aplica a curva do editor nos trechos já preparados.
        function applyToSegments(prepared, failedBefore) {
            var ok = 0;
            var failed = failedBefore || 0;

            for (var i = 0; i < prepared.length; i++) {
                try {
                    if (applyPreparedCurve(prepared[i], lib.edit, "both")) ok++;
                } catch (e) {
                    failed++;
                }
            }

            return {ok: ok, failed: failed};
        }

        function liveStatus(r, skipped) {
            if (!cbLive.value) {
                status.text = "Ao vivo desligado.";
            } else if (!r || (r.ok === 0 && r.failed === 0)) {
                status.text = "Selecione keyframes para ver a curva na timeline.";
            } else {
                status.text =
                    "Ao vivo: " + r.ok + " trecho(s)" +
                    (r.failed ? " | " + r.failed + " falharam" : "") +
                    (skipped ? " | " + skipped + " propriedade(s) não suportada(s)" : "") + ".";
            }
        }

        // Aplicação única (dropdown, campo Bezier): um Undo por mudança.
        function applyOnce(undoName) {
            if (!cbLive.value) {
                liveStatus(null, 0);
                return;
            }

            var found = findSegments();
            if (found.segments.length === 0) {
                liveStatus(null, 0);
                return;
            }

            var r;
            app.beginUndoGroup(undoName);
            try {
                var prep = prepareSegments(found.segments);
                r = applyToSegments(prep.segments, prep.failed);
            } finally {
                app.endUndoGroup();
            }

            liveStatus(r, found.skipped);
        }

        // Cada atualização fecha o próprio Undo: nada fica aberto se o mouse
        // for solto fora do painel.
        function applyLive() {
            // nada mudou desde a última vez: não incomoda o After
            var sig = curveValuesText(lib.edit);
            if (sig === live.lastSig) return;
            live.lastSig = sig;

            var r;
            app.beginUndoGroup("Mesmo Tools - Curva (arrastar)");
            try {
                r = applyToSegments(live.segments, live.failed);
            } finally {
                app.endUndoGroup();
            }
            liveStatus(r, live.skipped);
        }

        // ----- mouse no editor -----

        editor.addEventListener("mousedown", function (ev) {
            var b = edBox();
            var pts = handlePoints(b);
            var d1 = Math.sqrt(Math.pow(ev.clientX - pts[0][0], 2) + Math.pow(ev.clientY - pts[0][1], 2));
            var d2 = Math.sqrt(Math.pow(ev.clientX - pts[1][0], 2) + Math.pow(ev.clientY - pts[1][1], 2));

            drag = Math.min(d1, d2) <= 12 ? (d1 <= d2 ? 1 : 2) : 0;
            if (!drag) return;

            // Ponto de partida, para o Shift travar o eixo.
            var hp = pts[drag - 1];
            dragStart = {mx: ev.clientX, my: ev.clientY, vx: edInvX(hp[0], b), vy: edInvY(hp[1], b)};

            lib.frozenRange = true; // escala do gráfico parada enquanto arrasta

            // Pega as keyframes uma vez, no começo do arraste.
            live.segments = null;

            if (cbLive.value) {
                var found = findSegments();
                if (found.segments.length) {
                    // prepara uma vez (interpolação, velocidade média)
                    app.beginUndoGroup("Mesmo Tools - Curva (arrastar)");
                    try {
                        var prep = prepareSegments(found.segments);
                        live.segments = prep.segments;
                        live.failed = prep.failed;
                    } finally {
                        app.endUndoGroup();
                    }
                    live.skipped = found.skipped;
                    live.lastSig = "";
                }
            }

            uiRedraw(editor);
        });

        editor.addEventListener("mousemove", function (ev) {
            if (!drag) return;

            var b = edBox();
            var r = yRange();
            var vx = Math.max(0, Math.min(1, edInvX(ev.clientX, b)));
            var vy = Math.max(r[0], Math.min(r[1], edInvY(ev.clientY, b)));

            // Shift: trava no eixo em que o mouse andou mais desde o clique.
            var shift = !!ev.shiftKey;
            if (!shift) {
                try { shift = ScriptUI.environment.keyboardState.shiftKey === true; } catch (eKb) {}
            }

            if (shift && dragStart) {
                if (Math.abs(ev.clientX - dragStart.mx) >= Math.abs(ev.clientY - dragStart.my)) {
                    vy = Math.max(r[0], Math.min(r[1], dragStart.vy));
                } else {
                    vx = Math.max(0, Math.min(1, dragStart.vx));
                }
            }

            var e = lib.edit;

            if (lib.mode === "speed") {
                // alça = (influência, velocidade), como no Speed Graph do AE
                if (drag === 1) {
                    e.x1 = round3(Math.max(0.01, vx));
                    e.y1 = round3(vy * e.x1);
                } else {
                    e.x2 = round3(Math.min(0.99, vx));
                    e.y2 = round3(1 - vy * (1 - e.x2));
                }
            } else if (drag === 1) {
                e.x1 = round3(vx);
                e.y1 = round3(vy);
            } else {
                e.x2 = round3(vx);
                e.y2 = round3(vy);
            }

            lib.selected = null;
            syncEditorFields();
            uiRedraw(editor);

            if (live.segments && now() - live.last >= LIVE_INTERVAL) {
                live.last = now();
                applyLive();
            }
        });

        function endDrag() {
            if (!drag) return;
            drag = 0;
            lib.frozenRange = false;

            if (live.segments) applyLive(); // posição final exata
            else liveStatus(null, 0);

            live.segments = null;
            uiRedraw(editor);
        }

        editor.addEventListener("mouseup", endDrag);
        tab.addEventListener("mouseup", endDrag);

        // Saiu da área do editor segurando o clique: solta a alça ali mesmo.
        // (Confere a posição: o redesenho do editor também dispara "mouseout",
        // mas com o mouse ainda dentro, e esse caso é ignorado.)
        editor.addEventListener("mouseout", function (ev) {
            if (!drag) return;
            var w = editor.size[0];
            var h = editor.size[1];
            var x = ev.clientX;
            var y = ev.clientY;
            if (x <= 0 || y <= 0 || x >= w - 1 || y >= h - 1) endDrag();
        });

        // ----- biblioteca -----

        function refreshDropdown() {
            lib.busy = true;
            ddCurves.removeAll();
            lib.ddMap = [];

            var pick = -1;
            var i;

            function addItem(c, label) {
                ddCurves.add("item", label);
                lib.ddMap.push(c);
                if (c && c.name === lib.selected) pick = lib.ddMap.length - 1;
            }

            function addSeparator() {
                ddCurves.add("separator");
                lib.ddMap.push(null);
            }

            addItem(null, lib.selected ? "— curva personalizada —" : "— escolha uma curva —");

            var favs = [];
            for (i = 0; i < curves.length; i++) if (curves[i].fav) favs.push(curves[i]);

            if (favs.length) {
                addSeparator();
                for (i = 0; i < favs.length; i++) addItem(favs[i], "★ " + favs[i].name);
            }

            var cats = [];
            var seen = {};
            for (i = 0; i < curves.length; i++) {
                if (!seen["k" + curves[i].cat]) {
                    seen["k" + curves[i].cat] = true;
                    cats.push(curves[i].cat);
                }
            }

            for (var c = 0; c < cats.length; c++) {
                addSeparator();
                for (i = 0; i < curves.length; i++) {
                    if (curves[i].cat === cats[c] && !curves[i].fav) {
                        addItem(curves[i], cats[c] + "  ·  " + curves[i].name);
                    }
                }
            }

            ddCurves.selection = pick === -1 ? 0 : pick;
            lib.busy = false;
        }

        function syncEditorFields() {
            var e = lib.edit;
            txtValues.text = curveValuesText(e);
            var sp = speedsOf(e);
            infoText.text =
                "Saída " + Math.round(e.x1 * 100) + "% · " + (Math.round(sp.s1 * 10) / 10) + "×   " +
                "Entrada " + Math.round((1 - e.x2) * 100) + "% · " + (Math.round(sp.s2 * 10) / 10) + "×";
        }

        function loadIntoEditor(c) {
            lib.selected = c ? c.name : null;
            lib.edit = c
                ? makeCurve(c.name, c.cat, c.x1, c.y1, c.x2, c.y2, c.fav)
                : makeCurve("", txtCat.text || "Minhas", 0.333, 0, 0.667, 1, false);

            if (c) {
                txtName.text = c.name;
                txtCat.text = c.cat;
            }

            syncEditorFields();
            uiRedraw(editor);
        }

        function persist() {
            return writeCurveFile(getCurveStoreFile(), curves);
        }

        ddCurves.onChange = function () {
            if (lib.busy || !ddCurves.selection) return;

            var c = lib.ddMap[ddCurves.selection.index];
            if (!c) return;

            loadIntoEditor(c);
            applyOnce("Mesmo Tools - Curva " + c.name);
        };

        txtValues.onChange = function () {
            var v = parseCurveValues(txtValues.text);

            if (!v) {
                uiAlert("Use 4 números: x1, y1, x2, y2 (ex.: 0.4, 0, 0.2, 1).");
                syncEditorFields();
                return;
            }

            var e = lib.edit;
            lib.edit = makeCurve(e.name, e.cat, v[0], v[1], v[2], v[3], e.fav);
            lib.selected = null;
            syncEditorFields();
            uiRedraw(editor);
            applyOnce("Mesmo Tools - Curva");
        };

        cbLive.onClick = function () {
            saveSetting("curvesLive", cbLive.value ? "1" : "0");
            if (cbLive.value) applyOnce("Mesmo Tools - Curva");
            else liveStatus(null, 0);
        };

        btnSave.onClick = function () {
            var name = trimString(txtName.text);
            var cat = trimString(txtCat.text) || "Minhas";

            if (name === "") {
                uiAlert("Dê um nome para a curva.");
                return;
            }

            var e = lib.edit;
            var idx = findCurveIndex(curves, name);
            var fav = idx !== -1 ? curves[idx].fav : false;
            var c = makeCurve(name, cat, e.x1, e.y1, e.x2, e.y2, fav);

            if (idx === -1) curves.push(c);
            else curves[idx] = c;

            if (persist()) {
                lib.selected = name;
                lib.edit = makeCurve(name, cat, c.x1, c.y1, c.x2, c.y2, fav);
                refreshDropdown();
                status.text = (idx === -1 ? "Curva salva: " : "Curva atualizada: ") + name;
            }
        };

        btnReset.onClick = function () {
            if (lib.view === "classic") {
                setClassicValue("both", 33.33, false);
                classicApply("both", "Mesmo Tools - Resetar ease");
                return;
            }

            lib.selected = null;
            lib.edit = makeCurve("", txtCat.text || "Minhas", 0.333, 0, 0.667, 1, false);
            txtName.text = "";
            syncEditorFields();
            uiRedraw(editor);

            lib.busy = true;
            try { ddCurves.selection = null; } catch (eSel) {}
            lib.busy = false;

            applyOnce("Mesmo Tools - Resetar curva");
        };

        btnFav.onClick = function () {
            var idx = lib.selected === null ? -1 : findCurveIndex(curves, lib.selected);
            if (idx === -1) {
                uiAlert("Escolha (ou salve) uma curva da biblioteca primeiro.");
                return;
            }

            curves[idx].fav = !curves[idx].fav;
            if (persist()) {
                refreshDropdown();
                status.text = curves[idx].fav ? "Favoritada: " + curves[idx].name : "Desfavoritada: " + curves[idx].name;
            }
        };

        btnDelete.onClick = function () {
            var idx = lib.selected === null ? -1 : findCurveIndex(curves, lib.selected);
            if (idx === -1) {
                uiAlert("Escolha uma curva da biblioteca para excluir.");
                return;
            }

            var name = curves[idx].name;
            if (!confirm("Excluir a curva \"" + name + "\"?")) return;

            curves.splice(idx, 1);
            if (persist()) {
                lib.selected = null;
                refreshDropdown();
                status.text = "Curva excluída: " + name;
            }
        };

        refreshDropdown();
        loadIntoEditor(null);
        setMode(lib.view);

    }

    // ================================================================
    // CAMADAS — criar camadas, null no atributo, anchor point, extract
    // e marcadores nas batidas do áudio.
    // ================================================================

    function activeCompOrAlert() {
        var comp = app.project ? app.project.activeItem : null;
        if (!isComp(comp)) {
            uiAlert("Abra uma composição primeiro.");
            return null;
        }
        return comp;
    }

    function layerNameExists(comp, name) {
        for (var i = 1; i <= comp.numLayers; i++) {
            if (comp.layer(i).name === name) return true;
        }
        return false;
    }

    // "Null", "Null 2", "Null 3"...
    function uniqueLayerName(comp, base) {
        var name = base;
        var n = 2;
        while (layerNameExists(comp, name)) {
            name = base + " " + n;
            n++;
        }
        return name;
    }

    function selectOnly(comp, layers) {
        try {
            var sel = comp.selectedLayers;
            for (var i = 0; i < sel.length; i++) sel[i].selected = false;
            for (i = 0; i < layers.length; i++) layers[i].selected = true;
        } catch (e) {}
    }

    function colorFromInt(c) {
        return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
    }

    function colorToInt(rgb) {
        return (Math.round(rgb[0] * 255) << 16) | (Math.round(rgb[1] * 255) << 8) | Math.round(rgb[2] * 255);
    }

    // ---------- criar camadas ----------

    function createLayerOfKind(kind) {
        var comp = activeCompOrAlert();
        if (!comp) return null;

        var sel = comp.selectedLayers;
        var ref = sel.length ? sel[0] : null;
        var w = comp.width;
        var h = comp.height;
        var center = [w / 2, h / 2];
        var layer = null;

        var solidColor = null;
        if (kind === "solid") {
            var last = parseInt(loadSetting("lastSolidColor", String(colorToInt([0.73, 0.60, 0.98]))), 10);
            var picked = -1;
            try { picked = $.colorPicker(last); } catch (eCp) { picked = last; }
            if (picked < 0) return null; // cancelou
            saveSetting("lastSolidColor", picked);
            solidColor = colorFromInt(picked);
        }

        app.beginUndoGroup("Mesmo Tools - Criar camada");

        try {
            if (kind === "text") {
                var textName = uniqueLayerName(comp, "Texto");
                layer = comp.layers.addText("Texto");
                layer.name = textName;
            } else if (kind === "adjustment") {
                layer = comp.layers.addSolid([1, 1, 1], uniqueLayerName(comp, "Adjustment Layer"),
                    w, h, comp.pixelAspect, comp.duration);
                layer.adjustmentLayer = true;
            } else if (kind === "nullLayer") {
                layer = comp.layers.addNull(comp.duration);
                layer.name = uniqueLayerName(comp, "Null");
            } else if (kind === "solid") {
                layer = comp.layers.addSolid(solidColor, uniqueLayerName(comp, "Sólido"),
                    w, h, comp.pixelAspect, comp.duration);
            } else if (kind === "shape") {
                layer = comp.layers.addShape();
                layer.name = uniqueLayerName(comp, "Shape");
            } else if (kind === "camera") {
                layer = comp.layers.addCamera(uniqueLayerName(comp, "Câmera"), center);
            } else if (kind === "light") {
                layer = comp.layers.addLight(uniqueLayerName(comp, "Luz"), center);
                try { layer.lightType = LightType.POINT; } catch (eLt) {}
            }

            // Como o After: a camada nova entra logo acima da selecionada.
            if (layer && ref) {
                try { layer.moveBefore(ref); } catch (eMv) {}
            }
            if (layer) selectOnly(comp, [layer]);
        } finally {
            app.endUndoGroup();
        }

        return layer;
    }

    // ---------- null na position ----------

    function exprLayerRef(name) {
        return "thisComp.layer(\"" + String(name).replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\")";
    }

    function arrayLiteral(v) {
        var parts = [];
        for (var i = 0; i < v.length; i++) parts.push(String(v[i]));
        return "[" + parts.join(", ") + "]";
    }

    // Converte o valor da Position (espaço do parent) para a comp no tempo t,
    // usando o próprio After (expressão temporária no null). Devolve [x, y, z].
    function worldPositionAt(nullLayer, srcLayer, value, t) {
        var pos = nullLayer.property("ADBE Transform Group").property("ADBE Position");
        var v = arrayLiteral(value);

        pos.expression =
            "var L = thisComp.layer(" + srcLayer.index + ");" +
            " var r = L.hasParent ? L.parent.toComp(" + v + ") : " + v + ";" +
            (nullLayer.threeDLayer ? " [r[0], r[1], (r.length > 2 ? r[2] : 0)]" : " [r[0], r[1]]");

        var out = pos.valueAtTime(t, false);
        pos.expression = "";
        return [out[0], out[1], out.length > 2 ? out[2] : 0];
    }

    // Position combinada + as partes X/Y/Z quando as dimensões estão separadas.
    function positionPropsOf(layer) {
        var tg = layer.property("ADBE Transform Group");
        var pos = tg.property("ADBE Position");
        var parts = null;

        if (pos.dimensionsSeparated) {
            parts = [tg.property("ADBE Position_0"), tg.property("ADBE Position_1")];
            if (layer.threeDLayer) parts.push(tg.property("ADBE Position_2"));
        }

        return {combined: pos, parts: parts};
    }

    // Camadas selecionadas + donas de uma Position selecionada na timeline.
    function layersForNull(comp) {
        var out = [];
        var i;

        function add(l) {
            for (var k = 0; k < out.length; k++) if (out[k] === l) return;
            out.push(l);
        }

        var ls = comp.selectedLayers;
        for (i = 0; i < ls.length; i++) add(ls[i]);

        var props = selectedPropertiesOf(comp);
        for (i = 0; i < props.length; i++) {
            try {
                if (String(props[i].matchName).indexOf("ADBE Position") === 0) {
                    add(props[i].propertyGroup(props[i].propertyDepth));
                }
            } catch (e) {}
        }

        // só camadas que têm Position
        var valid = [];
        for (i = 0; i < out.length; i++) {
            try {
                if (out[i].property("ADBE Transform Group").property("ADBE Position")) valid.push(out[i]);
            } catch (e2) {}
        }
        return valid;
    }

    /*
        Cria UM null para todas as camadas.
        - 1 camada com keyframes na Position: a animação passa para o null e a
          Position segue o null exatamente.
        - Demais casos: o null nasce no centro das camadas; cada Position mantém
          a própria animação e soma o quanto o null se mexer.
    */
    function createPositionNull(comp, layers) {
        var t = comp.time;
        var any3D = false;
        var top = layers[0];
        var i;

        for (i = 0; i < layers.length; i++) {
            if (layers[i].threeDLayer) any3D = true;
            if (layers[i].index < top.index) top = layers[i];
        }

        var baseName = layers.length === 1
            ? layers[0].name
            : layers[0].name + "+" + (layers.length - 1);

        var nul = comp.layers.addNull(comp.duration);
        nul.name = uniqueLayerName(comp, baseName + "-position-null");
        if (any3D) nul.threeDLayer = true;
        try { nul.label = 9; } catch (eLb) {}
        try { nul.moveBefore(top); } catch (eMv) {}

        var npos = nul.property("ADBE Transform Group").property("ADBE Position");
        var ref = exprLayerRef(nul.name);
        var first = positionPropsOf(layers[0]);
        var k;

        // 1 camada animada: leva os keyframes para o null
        if (layers.length === 1 && !first.parts && first.combined.numKeys > 0) {
            var p = first.combined;
            var times = [];
            var values = [];

            for (k = 1; k <= p.numKeys; k++) {
                var w = worldPositionAt(nul, layers[0], p.keyValue(k), p.keyTime(k));
                times.push(p.keyTime(k));
                values.push(any3D ? w : [w[0], w[1]]);
            }

            npos.setValuesAtTimes(times, values);

            for (k = 1; k <= p.numKeys; k++) {
                try {
                    npos.setInterpolationTypeAtKey(k, p.keyInInterpolationType(k), p.keyOutInterpolationType(k));
                    npos.setTemporalEaseAtKey(k, p.keyInTemporalEase(k), p.keyOutTemporalEase(k));
                } catch (eEase) {}
            }

            p.expression =
                "// Segue o null " + nul.name + " (Mesmo Tools)\n" +
                "var n = " + ref + ";\n" +
                "var p = n.toComp(n.anchorPoint);\n" +
                "var r = hasParent ? parent.fromComp(p) : p;\n" +
                (p.value.length > 2 ? "r;" : "[r[0], r[1]];");

            return nul;
        }

        // null no centro das posições atuais
        var sum = [0, 0, 0];
        for (i = 0; i < layers.length; i++) {
            var wp = worldPositionAt(nul, layers[i], positionPropsOf(layers[i]).combined.valueAtTime(t, false), t);
            sum[0] += wp[0];
            sum[1] += wp[1];
            sum[2] += wp[2];
        }

        var c = [sum[0] / layers.length, sum[1] / layers.length, sum[2] / layers.length];
        npos.setValue(any3D ? c : [c[0], c[1]]);

        var head =
            "// Segue o null " + nul.name + " (Mesmo Tools)\n" +
            "var n = " + ref + ";\n" +
            "var q = n.toComp(n.anchorPoint);\n" +
            "var d = [q[0] - " + c[0] + ", q[1] - " + c[1] + ", (q.length > 2 ? q[2] : 0) - " + (any3D ? c[2] : 0) + "];\n" +
            "var v = hasParent ? parent.fromCompVec(d) : d;\n";

        for (i = 0; i < layers.length; i++) {
            var pp = positionPropsOf(layers[i]);

            if (pp.parts) {
                for (k = 0; k < pp.parts.length; k++) {
                    pp.parts[k].expression = head + "value + v[" + k + "];";
                }
            } else {
                pp.combined.expression = head +
                    (pp.combined.value.length > 2 ? "value + [v[0], v[1], v[2]];" : "value + [v[0], v[1]];");
            }
        }

        return nul;
    }

    // Propriedades selecionadas na comp ativa (sem repetir).
    function selectedPropertiesOf(comp) {
        var out = [];

        function add(p) {
            for (var i = 0; i < out.length; i++) if (out[i] === p) return;
            out.push(p);
        }

        try {
            var cp = comp.selectedProperties;
            for (var i = 0; i < cp.length; i++) add(cp[i]);
        } catch (e1) {}

        try {
            var ls = comp.selectedLayers;
            for (var j = 0; j < ls.length; j++) {
                var lp = ls[j].selectedProperties;
                for (var k = 0; k < lp.length; k++) add(lp[k]);
            }
        } catch (e2) {}

        return out;
    }

    // ---------- anchor point ----------

    function offsetScalarProperty(prop, delta) {
        try {
            if (prop.numKeys > 0) {
                for (var i = 1; i <= prop.numKeys; i++) prop.setValueAtKey(i, prop.keyValue(i) + delta);
            } else {
                prop.setValue(prop.value + delta);
            }
        } catch (e) {}
    }

    /*
        Move o anchor para um ponto do retângulo da camada (fx, fy de 0 a 1)
        sem mexer onde a camada aparece: a Position é compensada usando a
        escala e a rotação no tempo atual.
    */
    function setAnchorToRect(layer, fx, fy, t) {
        if (layer instanceof CameraLayer || layer instanceof LightLayer) return false;

        var r;
        try { r = layer.sourceRectAtTime(t, false); } catch (eR) { return false; }
        if (!r) return false;

        var tg = layer.property("ADBE Transform Group");
        var ap = tg.property("ADBE Anchor Point");
        var cur = ap.valueAtTime(t, false);
        var d = [r.left + r.width * fx - cur[0], r.top + r.height * fy - cur[1]];

        if (Math.abs(d[0]) < 1e-4 && Math.abs(d[1]) < 1e-4) return true;

        var sc = tg.property("ADBE Scale").valueAtTime(t, false);
        var rot = 0;
        try { rot = tg.property("ADBE Rotate Z").valueAtTime(t, false); } catch (eRot) {}

        var sx = d[0] * sc[0] / 100;
        var sy = d[1] * sc[1] / 100;
        var a = rot * Math.PI / 180;
        var pd = [sx * Math.cos(a) - sy * Math.sin(a), sx * Math.sin(a) + sy * Math.cos(a)];

        offsetArrayProperty(ap, [d[0], d[1], 0]);

        var pos = tg.property("ADBE Position");
        if (pos.dimensionsSeparated) {
            offsetScalarProperty(tg.property("ADBE Position_0"), pd[0]);
            offsetScalarProperty(tg.property("ADBE Position_1"), pd[1]);
        } else {
            offsetArrayProperty(pos, [pd[0], pd[1], 0]);
        }

        return true;
    }

    // ---------- extract ----------

    function extractShapeGroups(layer, deleteOriginal, centerAnchor) {
        if (!(layer instanceof ShapeLayer)) return {pieces: 0, reason: "não é shape layer"};

        var comp = layer.containingComp;
        var contents = layer.property("ADBE Root Vectors Group");
        var groups = [];
        var i;

        for (i = 1; i <= contents.numProperties; i++) {
            if (contents.property(i).matchName === "ADBE Vector Group") {
                groups.push({index: i, name: contents.property(i).name});
            }
        }

        if (groups.length < 2) return {pieces: 0, reason: "tem menos de 2 grupos"};

        var created = [];

        // Cada cópia nasce logo acima da original: a ordem final fica igual à dos grupos.
        for (var g = 0; g < groups.length; g++) {
            var dup = layer.duplicate();
            var c = dup.property("ADBE Root Vectors Group");

            // remove os OUTROS grupos; fills/strokes soltos no topo continuam valendo
            for (var k = c.numProperties; k >= 1; k--) {
                if (k !== groups[g].index && c.property(k).matchName === "ADBE Vector Group") {
                    c.property(k).remove();
                }
            }

            dup.name = uniqueLayerName(comp, layer.name + " - " + groups[g].name);
            dup.enabled = true;

            if (centerAnchor) setAnchorToRect(dup, 0.5, 0.5, comp.time);

            created.push(dup);
        }

        if (deleteOriginal) layer.remove();
        else layer.enabled = false;

        selectOnly(comp, created);
        return {pieces: created.length, reason: null};
    }

    // ---------- batidas ----------

    function findAmplitudeSlider(ampLayer) {
        var fx = ampLayer.property("ADBE Effect Parade");
        var names = ["Both Channels", "Ambos os canais"];
        for (var i = 0; i < names.length; i++) {
            var e = fx.property(names[i]);
            if (e) return e.property(1);
        }
        // fallback: primeiro slider do layer
        if (fx.numProperties > 0) return fx.property(1).property(1);
        return null;
    }

    /*
        Detecta onsets: picos locais que passam da média ao redor (k vezes)
        e de um piso de 12% do máximo, respeitando um intervalo mínimo.
        values: amplitude por frame. Devolve índices dos frames com batida.
    */
    function detectBeatFrames(values, fps, sensitivity, minGapFrames) {
        var n = values.length;
        var out = [];
        if (n < 3) return out;

        var vmax = 0;
        var i;
        for (i = 0; i < n; i++) if (values[i] > vmax) vmax = values[i];
        if (vmax <= 0) return out;

        var k = 2.0 - (Math.max(1, Math.min(10, sensitivity)) - 1) * 0.1; // 1 → 2.0 ... 10 → 1.1
        var floor = vmax * 0.12;
        var win = Math.max(2, Math.round(fps * 0.4));
        var last = -1e9;

        for (i = 0; i < n; i++) {
            var v = values[i];
            var prev = i > 0 ? values[i - 1] : -1;
            var next = i < n - 1 ? values[i + 1] : -1;

            if (v < floor) continue;
            if (!(v >= prev && v > next)) continue; // pico local

            var a = Math.max(0, i - win);
            var b = Math.min(n - 1, i + win);
            var sum = 0;
            for (var j = a; j <= b; j++) sum += values[j];
            var mean = sum / (b - a + 1);

            if (v >= mean * k && i - last >= minGapFrames) {
                out.push(i);
                last = i;
            }
        }

        return out;
    }

    function markBeats(layer, opts) {
        var comp = layer.containingComp;
        var keepSel = comp.selectedLayers;

        selectOnly(comp, [layer]);
        try { comp.openInViewer(); } catch (eV) {}

        // O nome do comando muda com o idioma do After: tenta os mais comuns.
        var MENU_NAMES = [
            "Convert Audio to Keyframes",
            "Converter áudio em quadros-chave",
            "Convertir audio en fotogramas clave",
            "Convertir l'audio en images clés",
            "Audio in Keyframes konvertieren",
            "Converti audio in fotogrammi chiave"
        ];
        var cmd = 0;
        for (var mi = 0; mi < MENU_NAMES.length && !cmd; mi++) {
            try { cmd = app.findMenuCommandId(MENU_NAMES[mi]); } catch (eC) { cmd = 0; }
        }
        if (!cmd) throw new Error("Não achei o comando \"Convert Audio to Keyframes\" do After.");

        var before = comp.numLayers;
        app.executeCommand(cmd);

        if (comp.numLayers <= before) throw new Error("O After não criou a camada Audio Amplitude.");

        var amp = comp.layer(1);
        var slider = findAmplitudeSlider(amp);
        var values = [];
        var times = [];

        if (slider) {
            for (var k = 1; k <= slider.numKeys; k++) {
                values.push(slider.keyValue(k));
                times.push(slider.keyTime(k));
            }
        }

        // limpa a camada temporária e o sólido dela
        var src = null;
        try { src = amp.source; } catch (eS) {}
        amp.remove();
        try { if (src && src.usedIn.length === 0) src.remove(); } catch (eSr) {}

        selectOnly(comp, keepSel);

        var frames = detectBeatFrames(values, comp.frameRate, opts.sensitivity, opts.minGap);
        var markers = layer.property("ADBE Marker");

        if (opts.clear) {
            while (markers.numKeys > 0) markers.removeKey(1);
        }

        for (var f = 0; f < frames.length; f++) {
            var mv = new MarkerValue(opts.numbered ? String(f + 1) : "");
            markers.setValueAtTime(times[frames[f]], mv);
        }

        return frames.length;
    }

    // ---------- abas ----------

    function buildCreateTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 4;
        tab.margins = [0, 3, 0, 0];

        // Uma linha de ícones (o nome aparece ao passar o mouse)
        var KINDS = [
            {k: "text", icon: "text", tip: "Texto: camada de texto"},
            {k: "adjustment", icon: "adjust", tip: "Adjustment Layer do tamanho da comp"},
            {k: "nullLayer", icon: "nullLayer", tip: "Null Object"},
            {k: "solid", icon: "solid", tip: "Sólido do tamanho da comp (escolha a cor)"},
            {k: "shape", icon: "shape", tip: "Shape Layer vazia"},
            {k: "camera", icon: "camera", tip: "Câmera centralizada"},
            {k: "light", icon: "light", tip: "Luz (Point) centralizada"}
        ];

        var status;

        var row = tab.add("group");
        row.orientation = "row";
        row.alignChildren = ["fill", "center"];
        row.spacing = 3;

        for (var c = 0; c < KINDS.length; c++) {
            var b = uiIconButton(row, {icon: KINDS[c].icon, tip: KINDS[c].tip, height: 24});
            uiFlex(b, 24);
            b.mesmoKind = KINDS[c].k;
            b.onClick = function () {
                var layer = createLayerOfKind(this.mesmoKind);
                if (layer) status.text = "Criada: " + layer.name;
            };
        }

        var btnNull = uiIconButton(tab, {
            icon: "nullLayer",
            label: "NULL NA POSITION",
            primary: true,
            height: 24,
            tip: "Selecione uma ou mais camadas: cria um null no ponto delas e linka a Position ao null. Várias camadas = um único null que move todas."
        });
        btnNull.alignment = ["fill", "top"];

        status = addStatus(tab, "Clique para criar na comp aberta.");

        btnNull.onClick = function () {
            var comp = activeCompOrAlert();
            if (!comp) return;

            var layers = layersForNull(comp);
            if (layers.length === 0) {
                uiAlert("Selecione uma ou mais camadas.");
                return;
            }

            var nul = null;
            app.beginUndoGroup("Mesmo Tools - Null na position");
            try {
                nul = createPositionNull(comp, layers);
                selectOnly(comp, [nul]);
            } catch (e) {
                uiAlert("Não foi possível criar o null:\n" + e.toString().replace("Error: ", ""));
            } finally {
                app.endUndoGroup();
            }

            if (nul) {
                status.text = "Null criado: " + nul.name +
                    (layers.length > 1 ? " (" + layers.length + " camadas)" : "");
            }
        };
    }

    function buildAnchorTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 4;
        tab.margins = [0, 3, 0, 0];

        var CELL = 24;
        var NAMES = [
            ["Topo esquerdo", "Topo", "Topo direito"],
            ["Esquerda", "Centro", "Direita"],
            ["Base esquerda", "Base", "Base direita"]
        ];

        var row0 = tab.add("group");
        row0.orientation = "row";
        row0.alignChildren = ["left", "top"];
        row0.spacing = 10;

        var gridBox = row0.add("group");
        gridBox.orientation = "column";
        gridBox.alignChildren = ["left", "top"];
        gridBox.spacing = 3;

        var status;

        // Célula: quadrado lilás com a marquinha do ponto (quina, borda ou centro).
        function drawCell(state) {
            var g = this.graphics;
            var w = this.size[0];
            var h = this.size[1];
            var fx = this.mesmoFx;
            var fy = this.mesmoFy;
            var fill = state.leftButtonPressed ? THEME.accentDown : (state.mouseOver ? THEME.accentHover : THEME.accent);
            var mark = [1, 1, 1, 0.85];
            var m = 4;   // margem da marca
            var L = 8;   // tamanho da perna do "L"
            var s = 3;   // espessura

            uiRoundRect(g, 0, 0, w, h, 3);
            g.fillPath(uiBrush(g, fill));

            var brush = uiBrush(g, mark);

            if (fx === 0.5 && fy === 0.5) {
                g.newPath();
                g.rectPath(w / 2 - 6, h / 2 - 6, 12, 12);
                g.strokePath(uiPen(g, mark, 2.5));
                return;
            }

            var x = fx === 0 ? m : (fx === 1 ? w - m : w / 2);
            var y = fy === 0 ? m : (fy === 1 ? h - m : h / 2);

            g.newPath();
            if (fx !== 0.5 && fy !== 0.5) {
                // quina: L apontando para o canto
                var dx = fx === 0 ? 1 : -1;
                var dy = fy === 0 ? 1 : -1;
                g.rectPath(Math.min(x, x + dx * L), Math.min(y, y + dy * s), L, s);
                g.rectPath(Math.min(x, x + dx * s), Math.min(y, y + dy * L), s, L);
            } else if (fx === 0.5) {
                // borda de cima/baixo: barra horizontal
                g.rectPath(w / 2 - L / 2 - 2, fy === 0 ? m : h - m - s, L + 4, s);
            } else {
                // borda esquerda/direita: barra vertical
                g.rectPath(fx === 0 ? m : w - m - s, h / 2 - L / 2 - 2, s, L + 4);
            }
            g.fillPath(brush);
        }

        function onCell() {
            var comp = activeCompOrAlert();
            if (!comp) return;

            var layers = comp.selectedLayers;
            if (layers.length === 0) {
                uiAlert("Selecione uma ou mais camadas.");
                return;
            }

            var ok = 0;
            app.beginUndoGroup("Mesmo Tools - Anchor Point");
            try {
                for (var i = 0; i < layers.length; i++) {
                    try { if (setAnchorToRect(layers[i], this.mesmoFx, this.mesmoFy, comp.time)) ok++; } catch (e) {}
                }
            } finally {
                app.endUndoGroup();
            }

            status.text = "Anchor em \"" + this.mesmoName + "\" em " + ok + " camada(s).";
        }

        for (var r = 0; r < 3; r++) {
            var row = gridBox.add("group");
            row.orientation = "row";
            row.spacing = 3;

            for (var c = 0; c < 3; c++) {
                var cell = row.add("button", undefined, "");
                cell.preferredSize = [CELL, CELL];
                cell.mesmoFx = c / 2;
                cell.mesmoFy = r / 2;
                cell.mesmoName = NAMES[r][c];
                cell.helpTip = "Anchor Point: " + NAMES[r][c];
                cell.onDraw = drawCell;
                cell.onClick = onCell;
            }
        }

        gridBox.helpTip = "Move o Anchor Point para a quina, borda ou centro da camada sem tirá-la do lugar.";

        status = addStatus(tab, "Clique num ponto.");
        status.helpTip = "Selecione camadas e clique num ponto.";
    }

    function buildExtractTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 4;
        tab.margins = [0, 3, 0, 0];

        var cbCenter = uiFlex(tab.add("checkbox", undefined, "Centralizar anchor"));
        cbCenter.value = loadSetting("extractCenter", "1") === "1";
        cbCenter.helpTip = "Centralizar o anchor de cada peça";

        var cbDelete = uiFlex(tab.add("checkbox", undefined, "Apagar original"));
        cbDelete.value = loadSetting("extractDelete", "0") === "1";
        cbDelete.helpTip = "Apagar a original (senão só esconde)";

        var btn = uiIconButton(tab, {
            icon: "explode", label: "EXTRAIR", primary: true, height: 24,
            tip: "Separa cada grupo da shape layer em uma camada. Cada grupo do Contents vira uma camada própria, na mesma posição."
        });
        btn.alignment = ["fill", "top"];
        var status = addStatus(tab, "Selecione shape layers com 2 ou mais grupos.");

        btn.onClick = function () {
            var comp = activeCompOrAlert();
            if (!comp) return;

            var layers = comp.selectedLayers;
            if (layers.length === 0) {
                uiAlert("Selecione uma ou mais shape layers.");
                return;
            }

            saveSetting("extractCenter", cbCenter.value ? "1" : "0");
            saveSetting("extractDelete", cbDelete.value ? "1" : "0");

            var total = 0;
            var skipped = [];

            app.beginUndoGroup("Mesmo Tools - Extract");
            try {
                // copia a lista: a seleção muda durante o processo
                var list = [];
                for (var i = 0; i < layers.length; i++) list.push(layers[i]);

                for (i = 0; i < list.length; i++) {
                    var name = list[i].name;
                    try {
                        var res = extractShapeGroups(list[i], cbDelete.value, cbCenter.value);
                        if (res.pieces) total += res.pieces;
                        else skipped.push(name + " (" + res.reason + ")");
                    } catch (e) {
                        skipped.push(name + " (" + e.toString().replace("Error: ", "") + ")");
                    }
                }
            } finally {
                app.endUndoGroup();
            }

            status.text = total + " camada(s) criada(s)" + (skipped.length ? " | " + skipped.length + " ignorada(s)" : "") + ".";
            if (skipped.length && total === 0) uiAlert("Nada para extrair:\n\n" + skipped.join("\n"));
        };
    }

    // ---------- align / distribute ----------

    // Matriz 2D da camada (espaço da camada -> espaço da comp), com os parents.
    // x' = a*x + c*y + e ; y' = b*x + d*y + f
    function layerMatrix2D(layer, t, depth) {
        var tg = layer.property("ADBE Transform Group");
        var ap = tg.property("ADBE Anchor Point").valueAtTime(t, false);
        var pos;
        var posProp = tg.property("ADBE Position");

        if (posProp.dimensionsSeparated) {
            pos = [tg.property("ADBE Position_0").valueAtTime(t, false), tg.property("ADBE Position_1").valueAtTime(t, false)];
        } else {
            pos = posProp.valueAtTime(t, false);
        }

        var sc = [100, 100];
        try { sc = tg.property("ADBE Scale").valueAtTime(t, false); } catch (eS) {}
        var rot = 0;
        try { rot = tg.property("ADBE Rotate Z").valueAtTime(t, false); } catch (eR) {}

        var ang = rot * Math.PI / 180;
        var sx = sc[0] / 100;
        var sy = sc[1] / 100;
        var m = {
            a: Math.cos(ang) * sx, b: Math.sin(ang) * sx,
            c: -Math.sin(ang) * sy, d: Math.cos(ang) * sy
        };
        m.e = pos[0] - (m.a * ap[0] + m.c * ap[1]);
        m.f = pos[1] - (m.b * ap[0] + m.d * ap[1]);

        var par = null;
        try { par = layer.parent; } catch (eP) {}

        if (par && (depth || 0) < 50) {
            var pm = layerMatrix2D(par, t, (depth || 0) + 1);
            m = {
                a: pm.a * m.a + pm.c * m.b, b: pm.b * m.a + pm.d * m.b,
                c: pm.a * m.c + pm.c * m.d, d: pm.b * m.c + pm.d * m.d,
                e: pm.a * m.e + pm.c * m.f + pm.e, f: pm.b * m.e + pm.d * m.f + pm.f
            };
        }

        return m;
    }

    // Retângulo visível da camada na comp: {l, t, r, b}.
    function layerCompBounds(layer, t) {
        var rc;
        try { rc = layer.sourceRectAtTime(t, false); } catch (e) { rc = null; }
        if (!rc || (rc.width === 0 && rc.height === 0)) {
            try {
                if (layer.nullLayer) rc = {left: 0, top: 0, width: 100, height: 100};
            } catch (eN) {}
        }
        if (!rc) return null;

        var m = layerMatrix2D(layer, t, 0);
        var pts = [
            [rc.left, rc.top], [rc.left + rc.width, rc.top],
            [rc.left, rc.top + rc.height], [rc.left + rc.width, rc.top + rc.height]
        ];
        var bx = {l: Infinity, t: Infinity, r: -Infinity, b: -Infinity};

        for (var i = 0; i < 4; i++) {
            var x = m.a * pts[i][0] + m.c * pts[i][1] + m.e;
            var y = m.b * pts[i][0] + m.d * pts[i][1] + m.f;
            if (x < bx.l) bx.l = x;
            if (x > bx.r) bx.r = x;
            if (y < bx.t) bx.t = y;
            if (y > bx.b) bx.b = y;
        }

        return bx;
    }

    // Move a camada (dx, dy) em pixels da comp, convertendo para o espaço do parent.
    function moveLayerInComp(layer, dx, dy, t) {
        if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4) return;

        var par = null;
        try { par = layer.parent; } catch (eP) {}

        if (par) {
            var pm = layerMatrix2D(par, t, 0);
            var det = pm.a * pm.d - pm.b * pm.c;
            if (Math.abs(det) > 1e-9) {
                var lx = (pm.d * dx - pm.c * dy) / det;
                var ly = (-pm.b * dx + pm.a * dy) / det;
                dx = lx;
                dy = ly;
            }
        }

        var tg = layer.property("ADBE Transform Group");
        var pos = tg.property("ADBE Position");

        if (pos.dimensionsSeparated) {
            offsetScalarProperty(tg.property("ADBE Position_0"), dx);
            offsetScalarProperty(tg.property("ADBE Position_1"), dy);
        } else {
            offsetArrayProperty(pos, [dx, dy, 0]);
        }
    }

    function alignableLayers(comp) {
        var out = [];
        var sel = comp.selectedLayers;

        for (var i = 0; i < sel.length; i++) {
            var l = sel[i];
            if (l instanceof CameraLayer || l instanceof LightLayer) continue;
            try { if (l.locked) continue; } catch (eL) {}
            var bx = layerCompBounds(l, comp.time);
            if (bx) out.push({layer: l, box: bx});
        }

        return out;
    }

    /*
        Alinha as camadas selecionadas.
        mode: "alignL", "alignHC", "alignR", "alignT", "alignVC", "alignB"
        toComp: true = na composição; false = na seleção (com 1 camada, usa a comp).
    */
    function alignLayers(comp, mode, toComp) {
        var items = alignableLayers(comp);
        if (items.length === 0) return 0;

        var T;
        var i;

        if (toComp || items.length === 1) {
            T = {l: 0, t: 0, r: comp.width, b: comp.height};
        } else {
            T = {l: Infinity, t: Infinity, r: -Infinity, b: -Infinity};
            for (i = 0; i < items.length; i++) {
                var bx = items[i].box;
                T.l = Math.min(T.l, bx.l);
                T.t = Math.min(T.t, bx.t);
                T.r = Math.max(T.r, bx.r);
                T.b = Math.max(T.b, bx.b);
            }
        }

        for (i = 0; i < items.length; i++) {
            var b = items[i].box;
            var dx = 0;
            var dy = 0;

            if (mode === "alignL") dx = T.l - b.l;
            else if (mode === "alignHC") dx = (T.l + T.r) / 2 - (b.l + b.r) / 2;
            else if (mode === "alignR") dx = T.r - b.r;
            else if (mode === "alignT") dy = T.t - b.t;
            else if (mode === "alignVC") dy = (T.t + T.b) / 2 - (b.t + b.b) / 2;
            else if (mode === "alignB") dy = T.b - b.b;

            moveLayerInComp(items[i].layer, dx, dy, comp.time);
        }

        return items.length;
    }

    /*
        Distribui as camadas selecionadas (3 ou mais): a primeira e a última
        ficam onde estão e as do meio ficam com o mesmo espaço entre elas.
        mode: "distT", "distVC", "distB", "distL", "distHC", "distR"
    */
    function distributeLayers(comp, mode) {
        var items = alignableLayers(comp);
        if (items.length < 3) return -1;

        var vertical = mode === "distT" || mode === "distVC" || mode === "distB";

        function ref(b) {
            if (mode === "distT") return b.t;
            if (mode === "distVC") return (b.t + b.b) / 2;
            if (mode === "distB") return b.b;
            if (mode === "distL") return b.l;
            if (mode === "distHC") return (b.l + b.r) / 2;
            return b.r;
        }

        items.sort(function (p, q) { return ref(p.box) - ref(q.box); });

        var first = ref(items[0].box);
        var last = ref(items[items.length - 1].box);
        var step = (last - first) / (items.length - 1);

        for (var i = 1; i < items.length - 1; i++) {
            var d = first + step * i - ref(items[i].box);
            moveLayerInComp(items[i].layer, vertical ? 0 : d, vertical ? d : 0, comp.time);
        }

        return items.length;
    }

    function buildAlignTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 4;
        tab.margins = [0, 3, 0, 0];

        var toRow = tab.add("group");
        toRow.orientation = "row";
        toRow.alignChildren = ["left", "center"];
        toRow.spacing = 6;

        uiLabel(toRow, "Alinhar em:");
        var ddTo = uiFlex(toRow.add("dropdownlist", undefined, ["Seleção", "Composição"]), 60);
        ddTo.selection = loadSetting("alignTo", "0") === "1" ? 1 : 0;
        ddTo.helpTip = "Seleção: alinha as camadas entre si. Composição: alinha na comp.";
        ddTo.onChange = function () {
            if (ddTo.selection) saveSetting("alignTo", String(ddTo.selection.index));
        };

        var ALIGN = [
            ["alignL", "Alinhar à esquerda"], ["alignHC", "Centralizar na horizontal"], ["alignR", "Alinhar à direita"],
            ["alignT", "Alinhar no topo"], ["alignVC", "Centralizar na vertical"], ["alignB", "Alinhar na base"]
        ];
        var DIST = [
            ["distT", "Distribuir pelo topo"], ["distVC", "Distribuir pelo centro vertical"], ["distB", "Distribuir pela base"],
            ["distL", "Distribuir pela esquerda"], ["distHC", "Distribuir pelo centro horizontal"], ["distR", "Distribuir pela direita"]
        ];

        function iconRow(defs, onPick) {
            var r = tab.add("group");
            r.orientation = "row";
            r.alignChildren = ["fill", "center"];
            r.spacing = 3;

            for (var i = 0; i < defs.length; i++) {
                var b = uiIconButton(r, {icon: defs[i][0], tip: defs[i][1]});
                uiFlex(b, 20);
                b.mesmoMode = defs[i][0];
                b.onClick = function () { onPick(this.mesmoMode); };
            }

            return r;
        }

        function activeComp() {
            var comp = app.project ? app.project.activeItem : null;
            if (!isComp(comp)) {
                uiAlert("Abra uma composição e selecione as camadas.");
                return null;
            }
            if (comp.selectedLayers.length === 0) {
                uiAlert("Selecione uma ou mais camadas.");
                return null;
            }
            return comp;
        }

        iconRow(ALIGN, function (mode) {
            var comp = activeComp();
            if (!comp) return;

            var toComp = ddTo.selection && ddTo.selection.index === 1;
            var n = 0;

            app.beginUndoGroup("Mesmo Tools - Alinhar");
            try {
                n = alignLayers(comp, mode, toComp);
            } finally {
                app.endUndoGroup();
            }

            status.text = n
                ? n + " camada(s) alinhada(s)" + (toComp || n === 1 ? " na composição." : " na seleção.")
                : "Nenhuma camada para alinhar (câmeras, luzes e bloqueadas ficam de fora).";
        });

        uiLabel(tab, "Distribuir:");

        iconRow(DIST, function (mode) {
            var comp = activeComp();
            if (!comp) return;

            var n = 0;

            app.beginUndoGroup("Mesmo Tools - Distribuir");
            try {
                n = distributeLayers(comp, mode);
            } finally {
                app.endUndoGroup();
            }

            if (n < 0) {
                uiAlert("Selecione 3 ou mais camadas para distribuir.");
                return;
            }

            status.text = n + " camada(s) distribuída(s).";
        });

        var status = addStatus(tab, "Selecione as camadas e clique num botão.");
    }

    // Anchor Point e Extract juntos, lado a lado; Align embaixo.
    function buildAnchorExtractTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 6;
        tab.margins = [0, 3, 0, 0];

        var top = tab.add("group");
        top.orientation = "row";
        top.alignChildren = ["fill", "top"];
        top.spacing = 12;
        top.margins = 0;

        var left = uiSection(top, "Anchor Point");
        left.parent.alignment = ["left", "top"];
        var right = uiSection(top, "Extract");
        right.parent.preferredSize.width = 60;

        buildAnchorTab(left);
        buildExtractTab(right);

        buildAlignTab(uiSection(tab, "Align"));
    }

    function buildBeatsTab(tab) {
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 4;
        tab.margins = [0, 3, 0, 0];

        var sensRow = tab.add("group");
        sensRow.orientation = "row";
        sensRow.alignChildren = ["fill", "center"];
        sensRow.spacing = 4;

        uiLabel(sensRow, "Sensibilidade:");
        var sens = sensRow.add("slider", undefined, parseFloat(loadSetting("beatSens", "5")), 1, 10);
        sens.alignment = ["fill", "center"];
        sens.preferredSize.width = 60;
        sens.helpTip = "Mais alto = mais batidas (pega as mais fracas também)";
        var sensVal = uiLabel(sensRow, "");
        sensVal.preferredSize.width = 22;

        // intervalo + opções na mesma linha
        var gapRow = tab.add("group");
        gapRow.orientation = "row";
        gapRow.alignChildren = ["left", "center"];
        gapRow.spacing = 4;

        uiLabel(gapRow, "Intervalo mínimo:");
        var txtGap = gapRow.add("edittext", undefined, loadSetting("beatGap", "6"));
        txtGap.characters = 3;
        uiLabel(gapRow, "frames");

        var optRow = tab.add("group");
        optRow.orientation = "row";
        optRow.alignChildren = ["fill", "center"];
        optRow.spacing = 8;

        var cbClear = uiFlex(optRow.add("checkbox", undefined, "Apagar antigos"));
        cbClear.value = loadSetting("beatClear", "1") === "1";
        cbClear.helpTip = "Apagar os marcadores antigos da camada";

        var cbNumber = uiFlex(optRow.add("checkbox", undefined, "Numerar"));
        cbNumber.value = loadSetting("beatNumber", "0") === "1";
        cbNumber.helpTip = "Numerar os marcadores (1, 2, 3...)";

        var btn = uiIconButton(tab, {icon: "beats", label: "MARCAR BATIDAS", primary: true, height: 24});
        btn.alignment = ["fill", "top"];
        var status = addStatus(tab, "Selecione uma camada com áudio.");

        function syncSens() {
            sens.value = Math.round(sens.value);
            sensVal.text = String(sens.value);
        }

        sens.onChanging = syncSens;
        syncSens();

        btn.onClick = function () {
            var comp = activeCompOrAlert();
            if (!comp) return;

            var layers = comp.selectedLayers;
            if (layers.length !== 1) {
                uiAlert("Selecione uma camada de áudio (só uma).");
                return;
            }

            var layer = layers[0];
            var hasAudio = false;
            try { hasAudio = layer.hasAudio; } catch (eA) {}
            if (!hasAudio) {
                uiAlert("A camada \"" + layer.name + "\" não tem áudio.");
                return;
            }

            var gap = parseInt(txtGap.text, 10);
            if (isNaN(gap) || gap < 1) gap = 1;

            saveSetting("beatSens", sens.value);
            saveSetting("beatGap", gap);
            saveSetting("beatClear", cbClear.value ? "1" : "0");
            saveSetting("beatNumber", cbNumber.value ? "1" : "0");

            status.text = "Analisando o áudio...";

            var count = 0;
            app.beginUndoGroup("Mesmo Tools - Marcar batidas");
            try {
                count = markBeats(layer, {
                    sensitivity: sens.value,
                    minGap: gap,
                    clear: cbClear.value,
                    numbered: cbNumber.value
                });
            } catch (e) {
                status.text = "Não foi possível analisar.";
                uiAlert(e.toString().replace("Error: ", ""));
                return;
            } finally {
                app.endUndoGroup();
            }

            status.text = count + " batida(s) marcada(s) em \"" + layer.name + "\".";
        };
    }

    function buildUI(thisObj) {
        var win = (thisObj instanceof Panel)
            ? thisObj
            : new Window("palette", SCRIPT_NAME, undefined, {resizeable: true});

        win.orientation = "column";
        win.alignChildren = ["fill", "top"];
        win.spacing = 4;
        win.margins = [8, 6, 8, 8];

        uiHeader(win);

        // Abas principais. Cada aba mostra TODAS as suas ferramentas ao mesmo
        // tempo: lado a lado quando o painel é largo, empilhadas quando é estreito.
        var GROUPS = [
            {
                label: "Animação", abbr: "Anim", tip: "Curvas de velocidade + Explode de texto + Font Randomizer",
                tools: [
                    {label: "Curvas", build: buildCurvesTab, width: 330},
                    {label: "Explode", build: buildExplodeTab, width: 290},
                    {label: "Font Randomizer", build: buildFontTab, width: 250}
                ]
            },
            {
                label: "Camadas", abbr: "Lyr", tip: "Criar camadas, null no atributo, anchor point, extract e batidas",
                tools: [
                    {label: "Criar", build: buildCreateTab, width: 260},
                    {label: "Anchor · Extract · Align", build: buildAnchorExtractTab, width: 300},
                    {label: "Batidas", build: buildBeatsTab, width: 260}
                ]
            },
            {
                label: "Comps", abbr: "Comp", tip: "Ajustes de comp + Duplicar + 3D / Motion Blur",
                tools: [
                    {label: "Ajustes", build: buildCompsTab, width: 300},
                    {label: "Duplicar", build: buildDuplicaTab, width: 300},
                    {label: "3D / Blur", build: build3DTab, width: 270}
                ]
            },
            {
                label: "Expressões", abbr: "Expr", tip: "Atalhos de expressões e suas favoritas",
                tools: [
                    {label: "Expressões", build: buildExpressionsTab, width: 340, noHeader: true}
                ]
            }
        ];

        var BIG = 10000;
        var groupViews = [];

        function setCollapsed(body, collapsed) {
            body.visible = !collapsed;
            // ScriptUI reserva espaço para itens escondidos: zera o tamanho máximo.
            body.maximumSize = collapsed ? [BIG, 0] : [BIG, BIG];
        }

        function buildGroup(page, group, gIndex) {
            page.orientation = "column";
            page.alignChildren = ["fill", "top"];
            page.margins = [0, 4, 0, 0];

            var row = page.add("group");
            row.orientation = "row";
            row.alignment = ["fill", "fill"];
            row.alignChildren = ["fill", "top"];
            row.spacing = 10;

            var view = {row: row, tools: [], hooks: [], minWide: 0, pendingCollapse: []};

            function makeToggle(h, b, k) {
                return function () {
                    h.mesmoOpen = !h.mesmoOpen;
                    uiRedraw(h);
                    setCollapsed(b, !h.mesmoOpen);
                    saveSetting(k, h.mesmoOpen ? "1" : "0");
                    relayout();
                };
            }

            for (var t = 0; t < group.tools.length; t++) {
                var tool = group.tools[t];
                var key = "open_" + gIndex + "_" + t;

                var block = row.add("group");
                block.orientation = "column";
                block.alignment = ["fill", "top"];
                block.alignChildren = ["fill", "top"];
                block.spacing = 3;
                block.mesmoWidth = tool.width;

                var header = tool.noHeader ? null : uiToolHeader(block, tool.label);

                var body = block.add("group");
                body.alignment = ["fill", "top"];

                if (header) {
                    header.onClick = makeToggle(header, body, key);

                    if (loadSetting(key, "1") === "0") {
                        header.mesmoOpen = false;
                        view.pendingCollapse.push(body);
                    }
                }

                view.hooks.push(tool.build(body) || null);
                view.tools.push(block);
                view.minWide += tool.width + 12;
            }

            view.refresh = function () {
                for (var i = 0; i < view.hooks.length; i++) {
                    try { if (view.hooks[i] && view.hooks[i].refresh) view.hooks[i].refresh(); } catch (e) {}
                }
            };

            return view;
        }

        var layoutMode = loadSetting("layoutMode", "auto"); // auto | wide | stacked

        // Escolhe lado a lado ou empilhado conforme a largura do painel.
        function applyResponsive() {
            var w = 0;
            try { w = win.size[0]; } catch (e) {}
            var changed = false;

            for (var i = 0; i < groupViews.length; i++) {
                var v = groupViews[i];
                var wide = layoutMode === "wide" || (layoutMode === "auto" && w >= v.minWide);
                var want = wide ? "row" : "column";

                if (v.row.orientation !== want) {
                    v.row.orientation = want;
                    changed = true;
                }

                // Lado a lado: cada coluna com sua largura. Empilhado: ocupa tudo.
                for (var t = 0; t < v.tools.length; t++) {
                    try {
                        v.tools[t].preferredSize.width = wide ? v.tools[t].mesmoWidth : -1;
                    } catch (eW) {}
                }
            }

            return changed;
        }

        var relaying = false;

        // Recalcular a janela inteira é lento (centenas de controles, todas
        // as abas). Aqui só a aba ativa é recalculada e encaixada na área.
        function fitActivePage() {
            var p = pages[activeGroup];
            p.layout.layout(true);

            var w = viewport.size[0];
            var h = p.preferredSize[1];

            stack.preferredSize = [-1, h];
            content.preferredSize = [-1, h + 6];

            content.size = [w, h + 6];
            stack.size = [w, h];
            p.size = [w, h];
            p.layout.resize();
        }

        function relayout() {
            if (relaying) return;
            relaying = true;
            try {
                applyResponsive();
                fitActivePage();
            } catch (e) {
                // plano B: recalcula tudo
                try {
                    win.layout.layout(true);
                    win.layout.resize();
                } catch (e2) {}
            }
            updateScroll();
            relaying = false;
        }

        var topRow = win.add("group");
        topRow.orientation = "row";
        topRow.alignment = ["fill", "top"];
        topRow.alignChildren = ["fill", "fill"];
        topRow.spacing = 6;

        var stack;
        var pages = [];

        var nav = uiNav(topRow, GROUPS, function (idx) {
            for (var i = 0; i < pages.length; i++) pages[i].visible = (i === idx);
            saveSetting("lastGroup", idx);
            try { groupViews[idx].refresh(); } catch (e) {}

            // cada aba começa do topo, já encaixada
            activeGroup = idx;
            try { scrollbar.value = 0; } catch (eS) {}
            if (started) relayout();
            else updateScroll();
        });

        var LAYOUT_LABELS = {auto: "Auto", wide: "Lado a lado", stacked: "Empilhado"};
        var btnLayout = uiButton(topRow, "⇆", {width: 28, height: 28});
        btnLayout.alignment = ["right", "fill"];
        btnLayout.helpTip = "Disposição das ferramentas: " + LAYOUT_LABELS[layoutMode] +
            "\n(clique para alternar: Auto → Lado a lado → Empilhado)";

        btnLayout.onClick = function () {
            layoutMode = layoutMode === "auto" ? "wide" : (layoutMode === "wide" ? "stacked" : "auto");
            saveSetting("layoutMode", layoutMode);
            btnLayout.helpTip = "Disposição das ferramentas: " + LAYOUT_LABELS[layoutMode] +
                "\n(clique para alternar: Auto → Lado a lado → Empilhado)";
            relayout();
        };

        // ----- área com rolagem -----
        // viewport: janela visível (tamanho do painel); content: tudo, mais alto
        // que o viewport quando o painel é pequeno; scrollbar move o content.
        var scrollRow = win.add("group");
        scrollRow.orientation = "row";
        scrollRow.alignment = ["fill", "fill"];
        scrollRow.alignChildren = ["fill", "fill"];
        scrollRow.spacing = 4;
        scrollRow.margins = 0;

        var viewport = scrollRow.add("group");
        viewport.orientation = "column";
        viewport.alignment = ["fill", "fill"];
        viewport.alignChildren = ["fill", "top"];
        viewport.margins = 0;
        viewport.preferredSize = [260, 160]; // não deixa o conteúdo ditar o tamanho do painel

        var content = viewport.add("group");
        content.orientation = "column";
        content.alignment = ["fill", "top"];
        content.alignChildren = ["fill", "top"];
        content.margins = [0, 0, 0, 6];

        var scrollbar = scrollRow.add("scrollbar", undefined, 0, 0, 100);
        scrollbar.alignment = ["right", "fill"];
        scrollbar.preferredSize.width = 14;
        scrollbar.stepdelta = 30;

        stack = content.add("group");
        stack.orientation = "stack";
        stack.alignment = ["fill", "top"];
        stack.alignChildren = ["fill", "top"];

        for (var i = 0; i < GROUPS.length; i++) {
            var page = stack.add("group");
            page.alignment = ["fill", "fill"];
            groupViews.push(buildGroup(page, GROUPS[i], i));
            page.visible = false;
            pages.push(page);
        }

        var startGroup = parseInt(loadSetting("lastGroup", "0"), 10);
        if (isNaN(startGroup) || startGroup < 0 || startGroup >= GROUPS.length) startGroup = 0;

        // Ferramentas que estavam recolhidas da última vez.
        for (i = 0; i < groupViews.length; i++) {
            var pend = groupViews[i].pendingCollapse;
            for (var p = 0; p < pend.length; p++) setCollapsed(pend[p], true);
        }

        var activeGroup = startGroup;
        var started = false;

        // Altura real da aba ativa (as outras abas do stack não contam).
        function contentHeight() {
            var h = 0;
            try { h = pages[activeGroup].preferredSize[1]; } catch (e) {}
            if (!h || h < 0) {
                try { h = content.size[1]; } catch (e2) {}
            }
            return h + 6;
        }

        function scrollTo(v) {
            try {
                content.location = [content.location[0], -Math.round(v)];
            } catch (e) {}
        }

        function updateScroll() {
            try {
                var viewH = viewport.size[1];
                var max = Math.max(0, contentHeight() - viewH);

                scrollbar.maxvalue = Math.max(1, max);
                if (scrollbar.value > max) scrollbar.value = max;
                scrollbar.jumpdelta = Math.max(30, Math.round(viewH * 0.9));
                scrollbar.enabled = max > 0;

                scrollTo(max > 0 ? scrollbar.value : 0);
            } catch (e) {}
        }

        scrollbar.onChanging =
        scrollbar.onChange = function () {
            scrollTo(this.value);
        };

        // tudo mais baixo e com menos espaço vazio
        uiCompact(win);

        applyResponsive();
        win.layout.layout(true);
        nav.select(startGroup);

        // ferramentas que trocam de modo (ex.: Curvas > Clássico) reorganizam a aba
        RELAYOUT_HOOK = relayout;

        // Janela flutuante: abre num tamanho confortável, rolando o resto.
        if (win instanceof Window) {
            try {
                win.size = [Math.max(win.size[0], 380), Math.min(Math.max(contentHeight() + 120, 300), 760)];
                win.layout.resize();
            } catch (eSize) {}
        }

        updateScroll();

        started = true;

        var lastWidth = -1;

        // Durante o resize: só reposiciona e atualiza a rolagem (leve).
        // Lado a lado/empilhado só é reavaliado quando a largura muda.
        win.onResizing =
        win.onResize = function () {
            var w = 0;
            try { w = this.size[0]; } catch (eW) {}

            if (w !== lastWidth) {
                lastWidth = w;
                if (applyResponsive()) {
                    relayout();
                    return;
                }
            }

            this.layout.resize();
            updateScroll();
        };

        return win;
    }

    /*
        Dentro de painéis, o After às vezes engole erros dos botões e a ação
        simplesmente "não acontece". Aqui todo handler ganha um try/catch que
        mostra a mensagem exata (com a linha) para dar para corrigir.
    */
    function reportUIError(ctrl, e) {
        var label = "";
        try { label = ctrl.text || ctrl.helpTip || ctrl.type; } catch (eL) {}
        try { app.endUndoGroup(); } catch (eU) {}

        uiAlert(
            SCRIPT_NAME + " — algo deu errado em \"" + String(label).substring(0, 60) + "\":\n\n" +
            (e && e.message ? e.message : String(e)) +
            (e && e.line ? "\n(linha " + e.line + ")" : "")
        );
    }

    function guardHandlers(container) {
        var kids = container.children;
        var events = ["onClick", "onChange", "onChanging", "onDoubleClick"];

        for (var i = 0; i < kids.length; i++) {
            var k = kids[i];

            for (var j = 0; j < events.length; j++) {
                var fn = k[events[j]];
                if (typeof fn === "function" && !fn.mesmoGuarded) {
                    k[events[j]] = (function (ctrl, f) {
                        var g = function () {
                            try {
                                return f.apply(this, arguments);
                            } catch (e) {
                                reportUIError(ctrl, e);
                            }
                        };
                        g.mesmoGuarded = true;
                        return g;
                    })(k, fn);
                }
            }

            try {
                if (k.children && k.children.length) guardHandlers(k);
            } catch (eC) {}
        }
    }

    // API para outros scripts / KBar:
    // explodeMesmo({split: "words", deleteOriginal: true, layerOrder: "topToBottom"})
    $.global.explodeMesmo = function (options) {
        options = options || {};
        return explodeSelectedText({
            split: options.split || "characters",
            splitWord: options.splitWord || "",
            rtlText: !!options.rtlText,
            deleteOriginal: !!options.deleteOriginal,
            layerOrder: options.layerOrder === "bottomToTop" ? "bottomToTop" : "topToBottom"
        });
    };

    var panel = buildUI(thisObj);
    try { guardHandlers(panel); } catch (eGuard) {}

    if (panel instanceof Window) {
        panel.center();
        panel.show();
    }

})(this);
