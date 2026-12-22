// Mesmo Fisica v1.10 - lado do After Effects (le a comp e grava os keyframes)
var MF = (function () {
    var VERSAO = "1.10", MARCA = "MesmoFisica|";

    function str(s) {
        s = String(s); var o = '"', i, c;
        for (i = 0; i < s.length; i++) {
            c = s.charCodeAt(i);
            if (c === 34 || c === 92) o += "\\" + s.charAt(i);
            else if (c < 32 || c > 126) o += "\\u" + ("0000" + c.toString(16)).slice(-4);
            else o += s.charAt(i);
        }
        return o + '"';
    }
    function json(v) {
        var i, p = [], k;
        if (v === null || v === undefined) return "null";
        if (typeof v === "number") return isFinite(v) ? String(Math.round(v * 1e5) / 1e5) : "0";
        if (typeof v === "boolean") return String(v);
        if (v instanceof Array) { for (i = 0; i < v.length; i++) p.push(json(v[i])); return "[" + p.join(",") + "]"; }
        if (typeof v === "object") { for (k in v) if (v.hasOwnProperty(k)) p.push(str(k) + ":" + json(v[k])); return "{" + p.join(",") + "}"; }
        return str(v);
    }
    function seguro(f) {
        return function (a, b) {
            try { return json({ ok: true, r: f(a, b) }); }
            catch (e) { return json({ ok: false, erro: e.message || String(e), linha: e.line || 0 }); }
        };
    }
    function comUndo(nome, f) {
        return function (a, b) {
            app.beginUndoGroup(nome);
            try { return f(a, b); } finally { app.endUndoGroup(); }
        };
    }
    function compAtiva() {
        var c = app.project ? app.project.activeItem : null;
        if (!(c instanceof CompItem)) throw new Error("Abra uma composição e clique nela antes.");
        return c;
    }
    function porId(id) {
        var i, it;
        for (i = 1; i <= app.project.numItems; i++) { it = app.project.item(i); if (it.id === id) return it; }
        return null;
    }
    function mult(a, b) {
        return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
            a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
    }
    function trs(p, r, s, a) {
        var c = Math.cos(r * Math.PI / 180), n = Math.sin(r * Math.PI / 180), sx = s[0] / 100, sy = s[1] / 100;
        return mult([c, n, -n, c, p[0], p[1]], [sx, 0, 0, sy, -a[0] * sx, -a[1] * sy]);
    }
    function T(l) { return l.property("ADBE Transform Group"); }
    function posEm(l, t) {
        var g = T(l), p = g.property("ADBE Position");
        if (p.dimensionsSeparated) return [g.property("ADBE Position_0").valueAtTime(t, false), g.property("ADBE Position_1").valueAtTime(t, false)];
        return p.valueAtTime(t, false);
    }
    function matriz(l, t) {
        var g = T(l), m = trs(posEm(l, t), g.property("ADBE Rotate Z").valueAtTime(t, false), g.property("ADBE Scale").valueAtTime(t, false), g.property("ADBE Anchor Point").valueAtTime(t, false));
        return l.parent ? mult(matriz(l.parent, t), m) : m;
    }
    function animada(l) {
        var g = T(l), p = g.property("ADBE Position"), i;
        var q = p.dimensionsSeparated ? [g.property("ADBE Position_0"), g.property("ADBE Position_1")] : [p];
        q.push(g.property("ADBE Rotate Z"));
        for (i = 0; i < q.length; i++) if (q[i].isTimeVarying) return true;
        return l.parent ? animada(l.parent) : false;
    }

    // ---- caminhos ----
    function caminho(s) {
        var v = s.vertices, a = s.inTangents, b = s.outTangents, k = [], i;
        for (i = 0; i < v.length; i++) k.push(v[i][0], v[i][1], v[i][0] + a[i][0], v[i][1] + a[i][1], v[i][0] + b[i][0], v[i][1] + b[i][1]);
        return k;
    }
    function arredondado(cx, cy, w, h, r) {
        var x = w / 2, y = h / 2; r = Math.min(r, x, y);
        if (r < 0.5) return { pts: [[cx - x, cy - y], [cx + x, cy - y], [cx + x, cy + y], [cx - x, cy + y]], f: true };
        var p = [], q = [[x - r, -y + r, -90], [x - r, y - r, 0], [-x + r, y - r, 90], [-x + r, -y + r, 180]], i, j, g;
        for (i = 0; i < 4; i++) for (j = 0; j <= 6; j++) { g = (q[i][2] + j * 15) * Math.PI / 180; p.push([cx + q[i][0] + r * Math.cos(g), cy + q[i][1] + r * Math.sin(g)]); }
        return { pts: p, f: true };
    }
    function grupo(g, t, m) {
        var out = [], sw = 0, i, j, p, n, s, sub, c, tipo, pts, k, ang, ra;
        for (i = 1; i <= g.numProperties; i++) {
            p = g.property(i); if (!p.enabled) continue; n = p.matchName;
            if (n === "ADBE Vector Group") {
                var tr = p.property("ADBE Vector Transform Group");
                var mm = trs(tr.property("ADBE Vector Position").valueAtTime(t, false), tr.property("ADBE Vector Rotation").valueAtTime(t, false), tr.property("ADBE Vector Scale").valueAtTime(t, false), tr.property("ADBE Vector Anchor").valueAtTime(t, false));
                sub = grupo(p.property("ADBE Vectors Group"), t, mult(m, mm));
                for (j = 0; j < sub.length; j++) out.push(sub[j]);
            } else if (n === "ADBE Vector Shape - Group") {
                s = p.property("ADBE Vector Shape").valueAtTime(t, false);
                if (s.vertices.length > 1) out.push({ k: caminho(s), f: s.closed, m: m });
            } else if (n === "ADBE Vector Shape - Rect") {
                s = p.property("ADBE Vector Rect Size").valueAtTime(t, false); c = p.property("ADBE Vector Rect Position").valueAtTime(t, false);
                s = arredondado(c[0], c[1], s[0], s[1], p.property("ADBE Vector Rect Roundness").valueAtTime(t, false)); s.m = m; out.push(s);
            } else if (n === "ADBE Vector Shape - Ellipse") {
                s = p.property("ADBE Vector Ellipse Size").valueAtTime(t, false); c = p.property("ADBE Vector Ellipse Position").valueAtTime(t, false);
                out.push({ el: [c[0], c[1], s[0] / 2, s[1] / 2], m: m });
            } else if (n === "ADBE Vector Shape - Star") {
                tipo = p.property("ADBE Vector Star Type").value; c = p.property("ADBE Vector Star Position").valueAtTime(t, false);
                k = Math.max(3, Math.round(p.property("ADBE Vector Star Points").valueAtTime(t, false))); ang = p.property("ADBE Vector Star Rotation").valueAtTime(t, false) - 90;
                ra = p.property("ADBE Vector Star Outer Radius").valueAtTime(t, false); pts = [];
                var ri = tipo === 1 ? p.property("ADBE Vector Star Inner Radius").valueAtTime(t, false) : 0, tot = tipo === 1 ? k * 2 : k, a, rr;
                for (j = 0; j < tot; j++) { a = (ang + j * 360 / tot) * Math.PI / 180; rr = tipo === 1 && j % 2 ? ri : ra; pts.push([c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)]); }
                out.push({ pts: pts, f: true, m: m });
            } else if (n === "ADBE Vector Graphic - Stroke" || n === "ADBE Vector Graphic - G-Stroke") {
                sw = Math.max(sw, p.property("ADBE Vector Stroke Width").valueAtTime(t, false));
            }
        }
        if (sw) for (i = 0; i < out.length; i++) if (!out[i].sw) out[i].sw = sw;
        return out;
    }
    function mascaras(l, t) {
        var g = l.property("ADBE Mask Parade"), out = [], i, k, s;
        if (!g) return out;
        for (i = 1; i <= g.numProperties; i++) {
            k = g.property(i); if (k.maskMode === MaskMode.NONE || k.maskMode === MaskMode.SUBTRACT || k.inverted) continue;
            s = k.property("ADBE Mask Shape").valueAtTime(t, false);
            if (s.closed && s.vertices.length > 2) out.push({ k: caminho(s), f: true });
        }
        return out;
    }

    function lerCena() {
        var c = compAtiva(), out, i, l, t, r, o, j, n, m, ant, a, avisos = [], sel = false, tresD = 0;
        if (c.comment.indexOf(MARCA + "gravado") === 0) throw new Error("Esta comp já é um resultado gravado. Abra a comp original.");
        out = { proj: app.project.file ? app.project.file.fsName : "sem-nome", id: c.id, nome: c.name, w: c.width, h: c.height, fps: c.frameRate, ini: c.workAreaStart, dur: c.workAreaDuration, camadas: [] };
        n = Math.round(out.dur * out.fps);
        for (i = 1; i <= c.numLayers; i++) {
            l = c.layer(i);
            if (!(l instanceof AVLayer || l instanceof TextLayer || l instanceof ShapeLayer)) continue;
            if (!l.hasVideo || l.guideLayer || l.adjustmentLayer || (!l.enabled && !l.nullLayer) || l.isTrackMatte) continue;
            if (l.threeDLayer) { tresD++; continue; }
            if (l.outPoint <= out.ini || l.inPoint >= out.ini + out.dur) continue;
            t = Math.max(out.ini, l.inPoint);
            r = l.sourceRectAtTime(t, false);
            o = { id: String(l.id), idx: i, nome: l.name, sel: l.selected, trava: l.locked, nulo: l.nullLayer, ini: l.inPoint, fim: l.outPoint, rect: [r.left, r.top, r.width, r.height], m: matriz(l, t) };
            a = T(l).property("ADBE Anchor Point").valueAtTime(t, false); o.anc = [a[0], a[1]];
            // sem ternario encadeado: o ExtendScript avalia da esquerda para a direita
            if (l instanceof TextLayer) o.tipo = "texto";
            else if (l instanceof ShapeLayer) o.tipo = "shape";
            else if (l.source && l.source.mainSource instanceof SolidSource) o.tipo = "solido";
            else o.tipo = "imagem";
            o.paths = o.tipo === "shape" ? grupo(l.property("ADBE Root Vectors Group"), t, [1, 0, 0, 1, 0, 0]) : [];
            m = mascaras(l, t); if (m.length) o.paths = m;
            o.cor = l.label;
            if (animada(l)) {
                o.amostras = []; ant = null;
                for (j = 0; j <= n; j++) {
                    m = matriz(l, out.ini + j / out.fps); r = Math.atan2(m[1], m[0]) * 180 / Math.PI;
                    if (ant !== null) { while (r - ant > 180) r -= 360; while (r - ant < -180) r += 360; } ant = r;
                    o.amostras.push([m[0] * a[0] + m[2] * a[1] + m[4], m[1] * a[0] + m[3] * a[1] + m[5], r]);
                }
            }
            out.camadas.push(o);
        }
        if (tresD) avisos.push(tresD + " camada(s) 3D ignorada(s): a física é só 2D.");
        out.avisos = avisos;
        return out;
    }

    // renderiza a fonte da camada sozinha, para achar o contorno pelo alfa
    function quadroPng(compId, idx) {
        var c = porId(compId), l = c.layer(idx), s = l.source, tmp, f, i, ant = -1, tam, pasta, t;
        if (!s) throw new Error("Só imagens, vídeos e pré-comps têm contorno por transparência.");
        t = Math.max(c.workAreaStart, l.inPoint) - l.startTime;
        app.beginUndoGroup("Mesmo Física: contorno");
        try {
            tmp = app.project.items.addComp("MesmoFisica_tmp", s.width, s.height, 1, Math.max(1, s.duration || 1), c.frameRate);
            tmp.layers.add(s);
            pasta = new Folder(Folder.temp.fsName + "/MesmoFisica"); pasta.create();
            f = new File(pasta.fsName + "/contorno_" + new Date().getTime() + ".png");
            tmp.saveFrameToPng(Math.max(0, Math.min(t, tmp.duration - tmp.frameDuration)), f);
            for (i = 0; i < 150; i++) { f = new File(f.fsName); tam = f.exists ? f.length : 0; if (tam > 0 && tam === ant) break; ant = tam; $.sleep(60); }
        } finally { if (tmp) tmp.remove(); app.endUndoGroup(); }
        if (!f.exists) throw new Error("O After não gerou a imagem do contorno. Confira se scripts podem gravar arquivos (Preferences > Scripting & Expressions).");
        return { arq: f.fsName, w: s.width, h: s.height };
    }

    function copia(c, sufixo, marca) {
        var i, n = 1, nome = c.name + sufixo, usados = {};
        for (i = 1; i <= app.project.numItems; i++) usados["_" + app.project.item(i).name] = true;
        while (usados["_" + nome]) { n++; nome = c.name + sufixo + " " + n; }
        var d = c.duplicate(); d.name = nome; d.comment = MARCA + marca + "|" + c.id + "|v" + VERSAO;
        return d;
    }

    // cria uma cópia da comp com cada letra dos textos em uma camada própria
    function separarLetras() {
        var c = compAtiva(), alvos = [], i, j, k, l, d, sh, ant, raiz, dup, r, p, m, total = 0, cmd = 3781, fonte;
        for (i = 1; i <= c.numLayers; i++) { l = c.layer(i); if (l instanceof TextLayer && l.enabled && (c.selectedLayers.length === 0 || l.selected)) alvos.push(i); }
        if (!alvos.length) throw new Error("Nenhum texto encontrado. Selecione um texto ou tire a seleção para usar todos.");
        if (c.comment.indexOf(MARCA + "letras") === 0) d = c; else d = copia(c, " - letras", "letras");
        d.openInViewer(); d.time = c.time;
        for (k = alvos.length - 1; k >= 0; k--) {
            for (i = 1; i <= d.numLayers; i++) d.layer(i).selected = false;
            l = d.layer(alvos[k]); if (l.locked) l.locked = false; l.selected = true; fonte = l.name; ant = d.numLayers;
            app.executeCommand(cmd);
            if (d.numLayers !== ant + 1) throw new Error("O After não converteu o texto \"" + fonte + "\" em shapes.");
            sh = d.selectedLayers[0]; raiz = sh.property("ADBE Root Vectors Group");
            var n = raiz.numProperties;
            for (j = n; j >= 1; j--) {
                dup = sh.duplicate(); r = dup.property("ADBE Root Vectors Group");
                for (i = n; i >= 1; i--) if (i !== j) r.property(i).remove();
                dup.name = r.property(1).name + " (" + fonte + " " + j + ")"; dup.enabled = true;
                r = dup.sourceRectAtTime(d.time, false);
                if (r.width < 0.01 && r.height < 0.01) { dup.remove(); continue; }
                p = [r.left + r.width / 2, r.top + r.height / 2];
                var tr = T(dup), a0 = tr.property("ADBE Anchor Point").value, s0 = tr.property("ADBE Scale").value, g0 = tr.property("ADBE Rotate Z").value * Math.PI / 180;
                var dx = (p[0] - a0[0]) * s0[0] / 100, dy = (p[1] - a0[1]) * s0[1] / 100, q = tr.property("ADBE Position").value;
                if (tr.property("ADBE Anchor Point").numKeys === 0 && tr.property("ADBE Position").numKeys === 0) {
                    tr.property("ADBE Anchor Point").setValue([p[0], p[1]]);
                    tr.property("ADBE Position").setValue([q[0] + dx * Math.cos(g0) - dy * Math.sin(g0), q[1] + dx * Math.sin(g0) + dy * Math.cos(g0)]);
                }
                total++;
            }
            sh.remove();
        }
        for (i = 1; i <= d.numLayers; i++) d.layer(i).selected = false;
        return { comp: d.name, letras: total };
    }

    function limpaApartir(p, t) { for (var i = p.numKeys; i >= 1; i--) if (p.keyTime(i) >= t - 1e-4) p.removeKey(i); }
    function linear(p, a, b) { for (var i = a; i <= b; i++) p.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); }

    function gravar(D) {
        var c = porId(D.comp), d, i, j, o, l, g, p, r, t, base, r0, v, keys = 0, fd, trava, n0, linhas = [], pares = [], semMov = 0;
        if (!c || !(c instanceof CompItem)) throw new Error("A comp original não foi encontrada. Clique em Ler comp de novo.");
        for (i = 0; i < D.camadas.length; i++) {
            o = D.camadas[i];
            if (o.idx > c.numLayers || String(c.layer(o.idx).id) !== o.id) throw new Error("A comp mudou desde a leitura. Clique em Ler comp de novo.");
        }
        d = copia(c, " - física", "gravado"); d.time = D.ini; fd = 1 / D.fps;
        for (i = 0; i < D.camadas.length; i++) pares.push(d.layer(D.camadas[i].idx));
        // solta os pais primeiro, no instante inicial de cada camada
        for (i = 0; i < pares.length; i++) {
            l = pares[i]; o = D.camadas[i]; o.trava = l.locked; if (l.locked) l.locked = false;
            if (l.parent && (o.pq || o.rq)) { d.time = Math.max(D.ini, l.inPoint); l.parent = null; }
        }
        for (i = 0; i < pares.length; i++) {
            l = pares[i]; o = D.camadas[i]; g = T(l);
            if (o.pq) {
                p = g.property("ADBE Position");
                if (p.dimensionsSeparated) { g.property("ADBE Position_0").expression = ""; g.property("ADBE Position_1").expression = ""; p.dimensionsSeparated = false; }
                if (p.expression) p.expression = "";
                limpaApartir(p, D.ini); n0 = p.numKeys; t = [];
                for (j = 0; j < o.pq.length; j++) t.push(D.ini + o.pq[j] * fd);
                p.setValuesAtTimes(t, o.pv);
                for (j = n0 + 1; j <= p.numKeys; j++) { p.setSpatialAutoBezierAtKey(j, false); p.setSpatialContinuousAtKey(j, false); p.setSpatialTangentsAtKey(j, [0, 0, 0], [0, 0, 0]); }
                linear(p, n0 + 1, p.numKeys);
                for (j = 0; j < o.ph.length; j++) p.setInterpolationTypeAtKey(n0 + 1 + o.ph[j], KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.HOLD);
                keys += t.length;
            }
            if (o.rq) {
                r = g.property("ADBE Rotate Z"); r0 = r.valueAtTime(Math.max(D.ini, l.inPoint), false); if (r.expression) r.expression = "";
                limpaApartir(r, D.ini); n0 = r.numKeys; t = []; v = [];
                for (j = 0; j < o.rq.length; j++) { t.push(D.ini + o.rq[j] * fd); v.push(r0 + o.rv[j]); }
                r.setValuesAtTimes(t, v); linear(r, n0 + 1, r.numKeys); keys += t.length;
            }
            if (o.ev) keys += acao(l, o, D.ini, fd);
            if (o.some !== undefined && o.some !== null) {
                p = g.property("ADBE Opacity"); if (p.expression) p.expression = ""; t = D.ini + o.some * fd; base = p.valueAtTime(t - fd, false);
                limpaApartir(p, t - fd); p.setValueAtTime(t - fd, base); p.setValueAtTime(t, 0); keys += 2;
                p.setInterpolationTypeAtKey(p.nearestKeyIndex(t - fd), KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.HOLD);
            }
            if (o.trava) l.locked = true;
        }
        d.time = D.ini; d.openInViewer();
        return { comp: d.name, keys: keys, camadas: pares.length };
    }
    function acao(l, o, ini, fd) {
        var i, t, p, b, n = 0, q, mk;
        if (o.acao === "marcador") {
            for (i = 0; i < o.ev.length; i++) l.property("ADBE Marker").setValueAtTime(ini + o.ev[i] * fd, new MarkerValue("colisão"));
            return o.ev.length;
        }
        p = T(l).property(o.acao === "pulso" ? "ADBE Scale" : "ADBE Opacity"); if (p.expression) p.expression = "";
        b = p.valueAtTime(ini, false); limpaApartir(p, ini); p.setValueAtTime(ini, b);
        q = o.acao === "pulso" ? [b[0] * 1.18, b[1] * 1.18] : b * 0.25;
        for (i = 0; i < o.ev.length; i++) {
            t = ini + o.ev[i] * fd;
            p.setValuesAtTimes([t, t + 2 * fd, t + 7 * fd], [b, q, b]); n += 3;
        }
        return n;
    }

    // apaga as cópias gravadas a partir da comp ativa (ou o próprio resultado, se ele estiver aberto)
    function limpar(id) {
        var a = app.project.activeItem, alvo = id, i, it, n = 0, orig;
        if (a instanceof CompItem) { var m = a.comment.split("|"); alvo = m[0] + "|" === MARCA && m[1] === "gravado" ? Number(m[2]) : a.id; }
        if (!alvo) throw new Error("Abra a comp original ou o resultado gravado.");
        orig = porId(alvo);
        for (i = app.project.numItems; i >= 1; i--) {
            it = app.project.item(i);
            if (it instanceof CompItem && it.comment.indexOf(MARCA + "gravado|" + alvo + "|") === 0) { it.remove(); n++; }
        }
        if (orig instanceof CompItem) orig.openInViewer();
        return { apagadas: n };
    }
    function selecionar(compId, idxs) {
        var c = app.project.activeItem, i; if (!(c instanceof CompItem) || c.id !== compId) return 0;
        for (i = 1; i <= c.numLayers; i++) c.layer(i).selected = false;
        for (i = 0; i < idxs.length; i++) if (idxs[i] <= c.numLayers) c.layer(idxs[i]).selected = true;
        return idxs.length;
    }
    return {
        versao: VERSAO, ler: seguro(lerCena), png: seguro(quadroPng), letras: seguro(comUndo("Mesmo Física: separar letras", separarLetras)),
        gravar: seguro(comUndo("Mesmo Física: gravar", gravar)), limpar: seguro(comUndo("Mesmo Física: limpar", limpar)), selecionar: seguro(selecionar)
    };
})();
