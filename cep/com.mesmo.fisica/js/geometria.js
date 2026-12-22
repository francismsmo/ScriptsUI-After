/* Mesmo Física - geometria: caminhos do After -> polígonos convexos */
(function (root) {
  'use strict';
  var G = {};
  G.aplica = function (m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; };
  G.mult = function (a, b) {
    return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
      a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  };
  G.area = function (p) { for (var s = 0, i = 0, n = p.length; i < n; i++) { var a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  G.centro = function (p) {
    var A = 0, x = 0, y = 0, n = p.length, ox = p[0][0], oy = p[0][1];
    for (var i = 0; i < n; i++) {
      var a = p[i], b = p[(i + 1) % n], ax = a[0] - ox, ay = a[1] - oy, bx = b[0] - ox, by = b[1] - oy, c = ax * by - bx * ay;
      A += c; x += (ax + bx) * c; y += (ay + by) * c;
    }
    return Math.abs(A) < 1e-9 ? [ox, oy] : [ox + x / (3 * A), oy + y / (3 * A)];
  };
  G.dentro = function (p, x, y) {
    for (var r = false, i = 0, j = p.length - 1; i < p.length; j = i++) {
      var a = p[i], b = p[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r;
    }
    return r;
  };
  // k = lista [x,y, entradaX,entradaY, saidaX,saidaY] por vértice, tudo em coordenadas absolutas
  G.achata = function (k, fechado, m) {
    var n = k.length / 6, out = [], i, j, S = 12;
    function P(i, o) { return G.aplica(m, k[i * 6 + o], k[i * 6 + o + 1]); }
    for (i = 0; i < n; i++) {
      var a = P(i, 0); out.push(a);
      if (i === n - 1 && !fechado) break;
      var q = (i + 1) % n, c1 = P(i, 4), c2 = P(q, 2), b = P(q, 0);
      if (Math.abs(c1[0] - a[0]) + Math.abs(c1[1] - a[1]) + Math.abs(c2[0] - b[0]) + Math.abs(c2[1] - b[1]) < 0.01) continue;
      for (j = 1; j < S; j++) {
        var t = j / S, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t;
        out.push([A * a[0] + B * c1[0] + C * c2[0] + D * b[0], A * a[1] + B * c1[1] + C * c2[1] + D * b[1]]);
      }
    }
    return out;
  };
  function dseg(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  G.simplifica = function (p, tol, fechado) {
    if (p.length < 4) return p.slice();
    function rdp(q) {
      var k = {}, st = [[0, q.length - 1]]; k[0] = k[q.length - 1] = 1;
      while (st.length) {
        var s = st.pop(), m = 0, mi = -1;
        for (var i = s[0] + 1; i < s[1]; i++) { var d = dseg(q[i], q[s[0]], q[s[1]]); if (d > m) { m = d; mi = i; } }
        if (m > tol) { k[mi] = 1; st.push([s[0], mi], [mi, s[1]]); }
      }
      return q.filter(function (_, i) { return k[i]; });
    }
    if (!fechado) return rdp(p);
    var far = 0, fd = -1;
    p.forEach(function (v, i) { var d = Math.hypot(v[0] - p[0][0], v[1] - p[0][1]); if (d > fd) { fd = d; far = i; } });
    var a = rdp(p.slice(0, far + 1)), b = rdp(p.slice(far).concat([p[0]]));
    return a.concat(b.slice(1, -1));
  };
  G.envoltorio = function (pts) {
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function meia(q) {
      var h = [];
      q.forEach(function (v) {
        while (h.length > 1) {
          var a = h[h.length - 2], b = h[h.length - 1];
          if ((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0]) <= 0) h.pop(); else break;
        }
        h.push(v);
      });
      h.pop(); return h;
    }
    return meia(p).concat(meia(p.slice().reverse()));
  };
  // engorda um polígono fechado (metade da espessura do traço)
  G.engorda = function (p, d) {
    if (d <= 0 || p.length < 3) return p;
    var s = G.area(p) > 0 ? 1 : -1, n = p.length;
    return p.map(function (v, i) {
      var a = p[(i + n - 1) % n], b = p[(i + 1) % n];
      var e1 = [v[0] - a[0], v[1] - a[1]], e2 = [b[0] - v[0], b[1] - v[1]], l1 = Math.hypot(e1[0], e1[1]) || 1, l2 = Math.hypot(e2[0], e2[1]) || 1;
      var nx = e1[1] / l1 + e2[1] / l2, ny = -e1[0] / l1 - e2[0] / l2, l = Math.hypot(nx, ny);
      if (l < 1e-6) return v;
      var f = Math.min(2 / l, 2.5) * d / l * s; // junta em canto, limitada
      return [v[0] + nx * f, v[1] + ny * f];
    });
  };
  // linha com espessura -> uma caixa por trecho
  G.linha = function (p, esp, fechado) {
    var out = [], h = Math.max(esp, 2) / 2, n = p.length;
    for (var i = 0; i < n - (fechado ? 0 : 1); i++) {
      var a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      if (l < 0.5) continue;
      var nx = -dy / l * h, ny = dx / l * h;
      out.push([[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]]);
    }
    return out;
  };
  G.convexos = function (p, decomp, maxV) {
    maxV = maxV || 8;
    if (p.length < 3 || Math.abs(G.area(p)) < 1) return [];
    p = p.map(function (v) { return [v[0], v[1]]; });
    var partes;
    try {
      decomp.makeCCW(p); decomp.removeDuplicatePoints(p, 0.05); decomp.removeCollinearPoints(p, 0.01);
      partes = p.length < 3 ? [] : decomp.isSimple(p) ? decomp.quickDecomp(p) : [];
    } catch (e) { partes = []; }
    var soma = partes.reduce(function (s, q) { return s + Math.abs(G.area(q)); }, 0), total = Math.abs(G.area(p));
    if (!partes.length || Math.abs(soma - total) > total * 0.05) partes = [G.envoltorio(p)];
    var out = [];
    partes.forEach(function (q) {
      for (var i = 1; i < q.length - 1; i += maxV - 2) out.push([q[0]].concat(q.slice(i, i + maxV - 1)));
    });
    return out.filter(function (q) { return q.length > 2 && Math.abs(G.area(q)) > 0.5; });
  };
  // recorta polígono p pelo convexo c (Sutherland-Hodgman)
  G.recorta = function (p, c) {
    var s = G.area(c) > 0 ? 1 : -1, out = p;
    for (var i = 0; i < c.length && out.length; i++) {
      var a = c[i], b = c[(i + 1) % c.length], inp = out; out = [];
      var lado = function (v) { return s * ((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])); };
      for (var j = 0; j < inp.length; j++) {
        var u = inp[j], w = inp[(j + 1) % inp.length], du = lado(u), dw = lado(w);
        if (du >= 0) out.push(u);
        if ((du >= 0) !== (dw >= 0)) { var t = du / (du - dw); out.push([u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t]); }
      }
    }
    return out;
  };
  // contorno externo de cada mancha opaca de uma imagem (alfa 0..255)
  G.contornos = function (alfa, w, h, limiar, areaMin) {
    var rot = new Int32Array(w * h), n = 0, out = [], pilha = [];
    function op(x, y) { return x >= 0 && y >= 0 && x < w && y < h && alfa[y * w + x] > limiar; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (!op(x, y) || rot[y * w + x]) continue;
      n++; var cont = 0; pilha.push(y * w + x); rot[y * w + x] = n;
      while (pilha.length) {
        var q = pilha.pop(), qx = q % w, qy = (q - qx) / w; cont++;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var a = qx + d[0], b = qy + d[1];
          if (op(a, b) && !rot[b * w + a]) { rot[b * w + a] = n; pilha.push(b * w + a); }
        });
      }
      if (cont < areaMin) continue;
      // anda pelas bordas dos pixels, com a mancha sempre à direita
      var dentro = function (a, b) { return a >= 0 && b >= 0 && a < w && b < h && rot[b * w + a] === n; };
      var px = x, py = y, dir = 0, pts = [], D = [[1, 0], [0, 1], [-1, 0], [0, -1]], guarda = 0;
      do {
        pts.push([px, py]);
        px += D[dir][0]; py += D[dir][1];
        // pixels à frente: esquerda e direita do sentido
        var F = [[[px, py - 1], [px, py]], [[px, py], [px - 1, py]], [[px - 1, py], [px - 1, py - 1]], [[px - 1, py - 1], [px, py - 1]]][dir];
        if (!dentro(F[1][0], F[1][1])) dir = (dir + 1) % 4;
        else if (dentro(F[0][0], F[0][1])) dir = (dir + 3) % 4;
      } while ((px !== x || py !== y || dir !== 0) && ++guarda < 4 * w * h);
      out.push(pts);
    }
    return out;
  };
  root.MFGeo = G;
  if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
