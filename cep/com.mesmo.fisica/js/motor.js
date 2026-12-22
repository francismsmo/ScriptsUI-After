/* Mesmo Física - motor: cena do After + ajustes -> quadros -> keyframes */
(function (root) {
  'use strict';
  var no = typeof module !== 'undefined';
  var pl = no ? require('../lib/planck.min.js') : root.planck, dec = no ? require('../lib/decomp.min.js') : root.decomp, G = no ? require('./geometria.js') : root.MFGeo;
  var PPM = 50, V = function (x, y) { return new pl.Vec2(x, y); }, RAD = Math.PI / 180;
  pl.Settings.maxTranslation = 8;

  var M = {};
  M.corpoPadrao = function () {
    return { tipo: 'dinamico', forma: 'auto', dens: 1, atr: 0.4, qui: 0.3, grav: 100, amort: 0, vx: 0, vy: 0, vr: 0, semGiro: false, atraso: 0,
      grupo: 1, colide: 'todos', ima: 0, imaRaio: 400, expl: 'nao', explT: 1, explRaio: 400, explForca: 100, explSome: true, acao: 'nada', portal: '', arrasto: 2 };
  };
  M.geralPadrao = function () {
    return { grav: 100, ang: 90, sub: 4, tol: 0.5, parede: { cima: 'aberta', baixo: 'fechada', esq: 'fechada', dir: 'fechada' }, atr: 0.4, qui: 0.2 };
  };
  M.juntaPadrao = function (tipo) {
    return { tipo: tipo, a: '', b: '', ancora: tipo === 'roda' ? 'b' : 'a', px: 0, py: 0, freq: tipo === 'mole' ? 4 : tipo === 'solda' || tipo === 'distancia' ? 0 : 3, amort: 0.4, eixo: tipo === 'roda' ? 90 : 0,
      limite: false, min: tipo === 'pistao' ? -100 : -45, max: tipo === 'pistao' ? 100 : 45, motor: false, vel: 180, forca: 100, colidem: false, pressao: 100, corpos: [] };
  };

  // polígonos convexos e círculos relativos à âncora, em pixels da comp
  M.formas = function (L, forma) {
    var m = L.m, anc = G.aplica(m, L.anc[0], L.anc[1]), rel = function (p) { return [p[0] - anc[0], p[1] - anc[1]]; };
    var r = L.rect, caixa = [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]].map(function (p) { return G.aplica(m, p[0], p[1]); });
    var res = { polis: [], circs: [], borda: [] };
    if (forma === 'circulo') {
      var c = G.aplica(m, r[0] + r[2] / 2, r[1] + r[3] / 2), esc = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
      res.circs.push([rel(c), Math.max(1, (r[2] + r[3]) / 4 * esc)]); return res;
    }
    var fech = [], abertos = [];
    if (forma !== 'caixa') (L.paths || []).forEach(function (p) {
      var mm = p.m ? G.mult(m, p.m) : m, sc = Math.sqrt(Math.abs(mm[0] * mm[3] - mm[1] * mm[2])), sw = (p.sw || 0) * sc;
      if (p.el) {
        var e = p.el, sx = Math.hypot(mm[0], mm[1]) * e[2], sy = Math.hypot(mm[2], mm[3]) * e[3], orto = Math.abs(mm[0] * mm[2] + mm[1] * mm[3]) < 1e-3 * (sc * sc + 1e-9);
        if (forma === 'auto' && orto && Math.abs(sx - sy) < 0.01 * sx) { res.circs.push([rel(G.aplica(mm, e[0], e[1])), Math.max(1, sx + sw / 2)]); return; }
        for (var q = [], i = 0; i < 28; i++) q.push(G.aplica(mm, e[0] + e[2] * Math.cos(i * Math.PI / 14), e[1] + e[3] * Math.sin(i * Math.PI / 14)));
        fech.push([q, sw]); return;
      }
      var pts = p.pts ? p.pts.map(function (v) { return G.aplica(mm, v[0], v[1]); }) : G.achata(p.k, p.f, mm);
      if (pts.length < 2) return;
      pts = G.simplifica(pts, p.tol ? p.tol * sc : 0.75, p.f);
      (p.f && pts.length > 2 ? fech : abertos).push([pts, sw]);
    });
    if (!fech.length && !abertos.length && !res.circs.length) fech.push([caixa, 0]);
    if (forma === 'envoltorio') {
      var tudo = []; fech.concat(abertos).forEach(function (f) { tudo = tudo.concat(f[0]); });
      var h = G.envoltorio(tudo);
      if (h.length > 2) { fech = [[h, 0]]; abertos = []; }
    }
    if (forma === 'oco') {
      abertos = abertos.concat(fech.map(function (f) { return [f[0].concat([f[0][0]]), Math.max(f[1], 4)]; })); fech = [];
    }
    fech = fech.map(function (f) { return G.engorda(f[0], f[1] / 2); });
    // furos (a barriga do "o") ficam dentro de outro contorno: não geram corpo
    fech = fech.filter(function (p, i) {
      return !fech.some(function (q, j) { return j !== i && Math.abs(G.area(q)) > Math.abs(G.area(p)) && p.every(function (v) { return G.dentro(q, v[0], v[1]); }); });
    });
    fech.forEach(function (p) { G.convexos(p.map(rel), dec).forEach(function (q) { res.polis.push(q); }); });
    abertos.forEach(function (f) { G.linha(f[0].map(rel), f[1], false).forEach(function (q) { res.polis.push(q); }); });
    if (!res.polis.length && !res.circs.length) res.polis.push(G.envoltorio(caixa.map(rel)));
    res.polis = res.polis.filter(function (q) { return q.length > 2; });
    return res;
  };

  function Sim(cena, cfg) {
    var self = this, g = cfg.geral, P = PPM;
    this.cena = cena; this.cfg = cfg; this.n = Math.max(1, Math.round(cena.dur * cena.fps)); this.quadros = []; this.eventos = []; this.saltos = {}; this.some = {};
    var ga = g.ang * RAD, gm = 20 * g.grav / 100; // 100% = 1000 px/s²
    this.g = V(Math.cos(ga) * gm, Math.sin(ga) * gm);
    var w = this.w = new pl.World({ gravity: this.g, allowSleep: true });
    var chao = this.chao = w.createBody(); chao.setUserData(-1);
    var W = cena.w / P, H = cena.h / P, E = 4;
    function parede(cx, cy, hw, hh) { chao.createFixture(new pl.Box(hw, hh, V(cx, cy), 0), { friction: g.atr, restitution: g.qui, filterCategoryBits: 1, filterMaskBits: 0xFFFF }); }
    if (g.parede.cima === 'fechada') parede(W / 2, -E, W / 2 + 2 * E, E);
    if (g.parede.baixo === 'fechada') parede(W / 2, H + E, W / 2 + 2 * E, E);
    if (g.parede.esq === 'fechada') parede(-E, H / 2, E, H / 2 + 2 * E);
    if (g.parede.dir === 'fechada') parede(W + E, H / 2, E, H / 2 + 2 * E);

    this.itens = []; this.porId = {};
    cena.camadas.forEach(function (L) {
      var c = Object.assign(M.corpoPadrao(), cfg.corpos[L.id] || {});
      if (c.tipo === 'ignorar') return;
      var pos = G.aplica(L.m, L.anc[0], L.anc[1]), f = M.formas(L, c.forma);
      var movel = c.tipo === 'dinamico' || c.tipo === 'dormente', sensor = c.tipo === 'agua' || c.tipo === 'portal';
      var on = Math.max(0, Math.round((L.ini - cena.ini) * cena.fps)), off = Math.round((L.fim - cena.ini) * cena.fps), solta = on + Math.round(c.atraso * cena.fps);
      var b = w.createBody({ type: movel ? (solta > on ? 'static' : 'dynamic') : (L.amostras && c.tipo !== 'fixo' ? 'kinematic' : 'static'), position: V(pos[0] / P, pos[1] / P),
        linearDamping: c.amort, angularDamping: c.amort, gravityScale: c.grav / 100, fixedRotation: !!c.semGiro, awake: c.tipo !== 'dormente' });
      var bit = 1 << Math.max(1, Math.min(8, c.grupo | 0)), mask = c.colide === 'todos' ? 0xFFFF : c.colide === 'mesmo' ? bit | 1 : c.colide === 'outros' ? 0xFFFF & ~bit : 1;
      var fd = { density: Math.max(0.001, c.dens), friction: c.atr, restitution: c.qui, isSensor: sensor, filterCategoryBits: bit, filterMaskBits: sensor ? 0xFFFF : mask };
      f.polis.forEach(function (q) { try { b.createFixture(new pl.Polygon(q.map(function (v) { return V(v[0] / P, v[1] / P); })), fd); } catch (e) { } });
      f.circs.forEach(function (q) { b.createFixture(new pl.Circle(V(q[0][0] / P, q[0][1] / P), q[1] / P), fd); });
      var raio = 0; f.polis.forEach(function (q) { q.forEach(function (v) { raio = Math.max(raio, Math.hypot(v[0], v[1])); }); });
      f.circs.forEach(function (q) { raio = Math.max(raio, Math.hypot(q[0][0], q[0][1]) + q[1]); });
      var it = { i: self.itens.length, L: L, c: c, b: b, f: f, movel: movel, on: on, off: off, solta: solta, raio: raio / P, passou: null };
      b.setUserData(it.i); b.setActive(on === 0 && off > 0);
      if (movel && b.isDynamic()) self.lanca(it);
      if (c.tipo === 'dormente') b.setAwake(false);
      self.itens.push(it); self.porId[L.id] = it;
    });
    this.moles = [];
    (cfg.juntas || []).forEach(function (j) { self.junta(j); });
    this.fila = [];
    w.on('begin-contact', function (ct) {
      var A = self.itens[ct.getFixtureA().getBody().getUserData()], B = self.itens[ct.getFixtureB().getBody().getUserData()];
      if (ct.getFixtureA().isSensor() || ct.getFixtureB().isSensor()) return;
      var a = ct.getFixtureA().getBody(), b = ct.getFixtureB().getBody(), wm = ct.getWorldManifold(null), p = wm && wm.points[0], nn = wm && wm.normal;
      var va = a.getLinearVelocityFromWorldPoint(p || a.getPosition()), vb = b.getLinearVelocityFromWorldPoint(p || b.getPosition());
      var vel = nn ? Math.abs((va.x - vb.x) * nn.x + (va.y - vb.y) * nn.y) : 0;
      [[A, B], [B, A]].forEach(function (q) {
        if (!q[0]) return;
        if (q[0].c.expl === 'toque' && q[1] && !q[0].explodiu) self.fila.push(q[0]);
        if (vel > 1) self.eventos.push({ q: self.quadros.length, i: q[0].i, vel: vel });
      });
    });
    this.grava();
  }
  Sim.prototype.lanca = function (it) {
    var c = it.c, P = PPM;
    if (c.vx || c.vy) it.b.setLinearVelocity(V(c.vx / P, c.vy / P));
    if (c.vr) it.b.setAngularVelocity(c.vr * RAD);
  };
  Sim.prototype.junta = function (j) {
    var P = PPM, w = this.w, self = this;
    if (j.tipo === 'mole') {
      var c = j.corpos.map(function (id) { return self.porId[id]; }).filter(function (x) { return x && x.movel; });
      if (c.length < 3) return;
      var mx = 0, my = 0; c.forEach(function (x) { var p = x.b.getPosition(); mx += p.x / c.length; my += p.y / c.length; });
      c.sort(function (a, b) { var p = a.b.getPosition(), q = b.b.getPosition(); return Math.atan2(p.y - my, p.x - mx) - Math.atan2(q.y - my, q.x - mx); });
      var n = c.length, liga = function (a, b, f) { w.createJoint(new pl.DistanceJoint({ frequencyHz: f, dampingRatio: j.amort, collideConnected: true }, a.b, b.b, a.b.getPosition(), b.b.getPosition())); };
      for (var i = 0; i < n; i++) { liga(c[i], c[(i + 1) % n], j.freq * 2); if (n > 3 && i < Math.floor(n / 2)) liga(c[i], c[i + Math.floor(n / 2)], j.freq * 0.5); }
      this.moles.push({ c: c, a0: Math.abs(this.areaMole(c)), k: j.pressao / 100 }); return;
    }
    var A = this.porId[j.a], B = this.porId[j.b];
    if (!A || A === B) return;
    var a = A.b, b = B ? B.b : this.chao, pa = a.getPosition().clone(), pb = B ? b.getPosition().clone() : V(j.px / P, j.py / P);
    var anc = !B ? (j.ancora === 'ponto' ? pb : pa) : j.ancora === 'b' ? pb : j.ancora === 'meio' ? V((pa.x + pb.x) / 2, (pa.y + pb.y) / 2) : pa;
    var base = { collideConnected: !!j.colidem }, eixo = V(Math.cos(j.eixo * RAD), Math.sin(j.eixo * RAD)), torque = j.forca * 10, J;
    if (j.tipo === 'distancia' || j.tipo === 'mola') J = new pl.DistanceJoint(Object.assign(base, { frequencyHz: j.freq, dampingRatio: j.amort }), a, b, pa, pb);
    else if (j.tipo === 'pivo') J = new pl.RevoluteJoint(Object.assign(base, { enableLimit: j.limite, lowerAngle: Math.min(j.min, j.max) * RAD, upperAngle: Math.max(j.min, j.max) * RAD, enableMotor: j.motor, motorSpeed: j.vel * RAD, maxMotorTorque: torque }), b, a, anc);
    else if (j.tipo === 'pistao') J = new pl.PrismaticJoint(Object.assign(base, { enableLimit: j.limite, lowerTranslation: Math.min(j.min, j.max) / P, upperTranslation: Math.max(j.min, j.max) / P, enableMotor: j.motor, motorSpeed: j.vel / P, maxMotorForce: torque }), b, a, anc, eixo);
    else if (j.tipo === 'roda') J = new pl.WheelJoint(Object.assign(base, { frequencyHz: j.freq, dampingRatio: j.amort, enableMotor: j.motor, motorSpeed: j.vel * RAD, maxMotorTorque: torque }), a, b, anc, eixo);
    else if (j.tipo === 'solda') J = new pl.WeldJoint(Object.assign(base, { frequencyHz: j.freq, dampingRatio: j.amort }), a, b, anc);
    if (J) w.createJoint(J);
  };
  Sim.prototype.areaMole = function (c) { return G.area(c.map(function (x) { var p = x.b.getPosition(); return [p.x, p.y]; })); };
  Sim.prototype.explode = function (it, q) {
    if (it.explodiu || !it.b.isActive()) return;
    it.explodiu = true;
    var o = it.b.getPosition(), R = it.c.explRaio / PPM;
    this.itens.forEach(function (x) {
      if (x === it || !x.movel || !x.b.isActive() || !x.b.isDynamic()) return;
      var p = x.b.getWorldCenter(), dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 0.01;
      if (d > R) return;
      var i = x.b.getMass() * it.c.explForca / 100 * 25 * (1 - d / R) / d;
      x.b.applyLinearImpulse(V(dx * i, dy * i), V(p.x, p.y - 0.1 * x.raio), true);
    });
    this.eventos.push({ q: q, i: it.i, vel: 99 });
    if (it.c.explSome) { this.some[it.i] = q; it.b.setActive(false); }
  };
  Sim.prototype.forcas = function () {
    var itens = this.itens, g = this.g, i, k;
    for (i = 0; i < itens.length; i++) {
      var im = itens[i]; if (!im.b.isActive()) continue;
      if (im.c.ima) {
        var o = im.b.getWorldCenter(), R = im.c.imaRaio / PPM;
        for (k = 0; k < itens.length; k++) {
          var x = itens[k]; if (k === i || !x.movel || !x.b.isDynamic() || !x.b.isActive() || (x.c.tipo === 'dormente' && !x.b.isAwake())) continue;
          var p = x.b.getWorldCenter(), dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy);
          if (d > R || d < 0.02) continue;
          var F = x.b.getMass() * im.c.ima / 100 * 40 * (1 - d / R) / d; x.b.applyForceToCenter(V(dx * F, dy * F), true);
        }
      }
      if (im.c.tipo === 'agua') this.agua(im, g);
    }
    this.moles.forEach(function (m) {
      var A = m.c.map(function (x) { return x.b.getPosition(); }), n = A.length, ar = 0, j;
      for (j = 0; j < n; j++) ar += A[j].x * A[(j + 1) % n].y - A[(j + 1) % n].x * A[j].y;
      ar /= 2; var s = ar < 0 ? -1 : 1, falta = (m.a0 - Math.abs(ar)) / m.a0;
      var massa = m.c.reduce(function (t, x) { return t + x.b.getMass(); }, 0) / n, f = Math.max(-1, Math.min(1, falta)) * m.k * massa * 150;
      for (j = 0; j < n; j++) {
        var a = A[(j + n - 1) % n], b = A[(j + 1) % n], nx = (b.y - a.y) * s, ny = -(b.x - a.x) * s, l = Math.hypot(nx, ny) || 1;
        m.c[j].b.applyForceToCenter(V(nx / l * f, ny / l * f), true);
      }
    });
  };
  function mundo(it) {
    var b = it.b, P = PPM, out = [];
    it.f.polis.forEach(function (q) { out.push(q.map(function (v) { var u = b.getWorldPoint(V(v[0] / P, v[1] / P)); return [u.x, u.y]; })); });
    it.f.circs.forEach(function (c) { var u = b.getWorldPoint(V(c[0][0] / P, c[0][1] / P)), r = []; for (var i = 0; i < 14; i++) r.push([u.x + c[1] / P * Math.cos(i * Math.PI / 7), u.y + c[1] / P * Math.sin(i * Math.PI / 7)]); out.push(r); });
    return out;
  }
  Sim.prototype.agua = function (ag, g) {
    var zona = mundo(ag), itens = this.itens, op = ag.b.getPosition();
    for (var k = 0; k < itens.length; k++) {
      var x = itens[k]; if (!x.movel || !x.b.isDynamic() || !x.b.isActive() || (x.c.tipo === 'dormente' && !x.b.isAwake())) continue;
      var bp = x.b.getPosition(); if (Math.hypot(bp.x - op.x, bp.y - op.y) > x.raio + ag.raio) continue;
      var ps = mundo(x);
      for (var i = 0; i < ps.length; i++) for (var j = 0; j < zona.length; j++) {
        var r = G.recorta(ps[i], zona[j]); if (r.length < 3) continue;
        var ar = Math.abs(G.area(r)); if (ar < 1e-5) continue;
        var c = G.centro(r), pc = V(c[0], c[1]), v = x.b.getLinearVelocityFromWorldPoint(pc), d = ag.c.arrasto * ar * ag.c.dens;
        x.b.applyForce(V(-g.x * ar * ag.c.dens - v.x * d, -g.y * ar * ag.c.dens - v.y * d), pc, true);
        x.b.applyTorque(-x.b.getAngularVelocity() * d * x.raio * x.raio * 0.5, true);
      }
    }
  };
  Sim.prototype.salta = function (it, x, y, q) {
    it.b.setTransform(V(x, y), it.b.getAngle()); it.b.setAwake(true);
    (this.saltos[it.i] = this.saltos[it.i] || {})[q] = 1;
  };
  Sim.prototype.grava = function () {
    var a = new Float64Array(this.itens.length * 3);
    this.itens.forEach(function (it, i) { var p = it.b.getPosition(); a[i * 3] = p.x * PPM; a[i * 3 + 1] = p.y * PPM; a[i * 3 + 2] = it.b.getAngle() / RAD; });
    this.quadros.push(a);
  };
  Sim.prototype.pronta = function () { return this.quadros.length >= this.n; };
  Sim.prototype.avanca = function () {
    if (this.pronta()) return false;
    var self = this, q = this.quadros.length, sub = Math.max(1, this.cfg.geral.sub | 0), dt = 1 / this.cena.fps / sub, pd = this.cfg.geral.parede, W = this.cena.w / PPM, H = this.cena.h / PPM;
    this.itens.forEach(function (it) {
      var vivo = q > it.on && q <= it.off && self.some[it.i] === undefined;
      if (it.on === 0) vivo = q <= it.off && self.some[it.i] === undefined;
      if (vivo !== it.b.isActive()) it.b.setActive(vivo);
      if (it.movel && it.b.isStatic() && q > it.solta) { it.b.setDynamic(); if (it.c.tipo === 'dormente') it.b.setAwake(false); else { it.b.setAwake(true); self.lanca(it); } }
      if (it.b.isKinematic()) {
        var s = it.L.amostras, t = s[Math.min(q, s.length - 1)], o = s[0], p = it.b.getPosition();
        it.b.setLinearVelocity(V((t[0] / PPM - p.x) / (dt * sub), (t[1] / PPM - p.y) / (dt * sub)));
        it.b.setAngularVelocity(((t[2] - o[2]) * RAD - it.b.getAngle()) / (dt * sub));
      }
      if (it.c.expl === 'tempo' && !it.explodiu && q >= Math.round(it.c.explT * self.cena.fps)) self.explode(it, q);
    });
    for (var k = 0; k < sub; k++) {
      this.forcas(); this.w.step(dt, 8, 4);
      while (this.fila.length) this.explode(this.fila.pop(), q);
    }
    this.itens.forEach(function (it) {
      if (!it.movel || !it.b.isActive()) return;
      var p = it.b.getPosition(), r = it.raio, x = p.x, y = p.y;
      if (pd.esq === 'portal' && x < -r) x = W + r; else if (pd.dir === 'portal' && x > W + r) x = -r;
      if (pd.cima === 'portal' && y < -r) y = H + r; else if (pd.baixo === 'portal' && y > H + r) y = -r;
      if (x !== p.x || y !== p.y) { self.salta(it, x, y, q); return; }
      var dentroDe = null;
      self.itens.forEach(function (po) {
        if (dentroDe || po.c.tipo !== 'portal' || !po.b.isActive()) return;
        var c = it.b.getWorldCenter();
        if (mundo(po).some(function (z) { return G.dentro(z, c.x, c.y); })) dentroDe = po;
      });
      if (!dentroDe) { it.passou = null; return; }
      var dest = self.porId[dentroDe.c.portal];
      if (!dest || it.passou === dentroDe) return;
      var a = dentroDe.b.getPosition(), b = dest.b.getPosition();
      self.salta(it, x + b.x - a.x, y + b.y - a.y, q); it.passou = dest;
    });
    this.grava();
    return !this.pronta();
  };

  // quadros -> keyframes, com redução dentro da tolerância
  function reduz(n, val, tol, cortes) {
    var k = {}, ini = 0, lim = Object.keys(cortes || {}).map(Number).sort(function (a, b) { return a - b; });
    function trecho(a, b) {
      k[a] = k[b] = 1; if (tol <= 0) { for (var z = a; z <= b; z++) k[z] = 1; return; }
      var st = [[a, b]];
      while (st.length) {
        var s = st.pop(), m = 0, mi = -1, A = val(s[0]), B = val(s[1]);
        for (var i = s[0] + 1; i < s[1]; i++) { var u = (i - s[0]) / (s[1] - s[0]), v = val(i), e = 0; for (var d = 0; d < v.length; d++) { var w = v[d] - A[d] - (B[d] - A[d]) * u; e += w * w; } if (e > m) { m = e; mi = i; } }
        if (m > tol * tol) { k[mi] = 1; st.push([s[0], mi], [mi, s[1]]); }
      }
    }
    lim.forEach(function (c) { if (c > ini) trecho(ini, c - 1); ini = c; });
    trecho(ini, n - 1);
    return Object.keys(k).map(Number).sort(function (a, b) { return a - b; });
  }
  var ar = function (x) { return Math.round(x * 1000) / 1000; };
  M.keyframes = function (sim) {
    var out = [], tol = sim.cfg.geral.tol, fps = sim.cena.fps, n = sim.quadros.length;
    sim.itens.forEach(function (it, i) {
      var Q = sim.quadros, o = { idx: it.L.idx, id: it.L.id, nome: it.L.nome }, algo = false;
      if (it.movel) {
        var mexeP = Q.some(function (q) { return Math.hypot(q[i * 3] - Q[0][i * 3], q[i * 3 + 1] - Q[0][i * 3 + 1]) > 0.05; }), mexeR = Q.some(function (q) { return Math.abs(q[i * 3 + 2] - Q[0][i * 3 + 2]) > 0.05; });
        var saltos = sim.saltos[i] || {};
        if (mexeP) { var kp = reduz(n, function (f) { return [Q[f][i * 3], Q[f][i * 3 + 1]]; }, tol, saltos); o.pq = kp; o.pv = kp.map(function (f) { return [ar(Q[f][i * 3]), ar(Q[f][i * 3 + 1])]; }); o.ph = Object.keys(saltos).map(function (f) { return kp.indexOf(f - 1); }).filter(function (x) { return x >= 0; }); algo = true; }
        if (mexeR) { var kr = reduz(n, function (f) { return [Q[f][i * 3 + 2]]; }, Math.min(tol, tol * 60 / Math.max(20, it.raio * PPM)), null); o.rq = kr; o.rv = kr.map(function (f) { return ar(Q[f][i * 3 + 2]); }); algo = true; }
      }
      if (sim.some[i] !== undefined) { o.some = sim.some[i]; algo = true; }
      if (it.c.acao !== 'nada') {
        var ult = -1e9, ev = []; sim.eventos.forEach(function (e) { if (e.i === i && e.q < n && e.q - ult >= Math.round(fps * 0.3)) { ev.push(e.q); ult = e.q; } });
        if (ev.length) { o.acao = it.c.acao; o.ev = ev; algo = true; }
      }
      if (algo) out.push(o);
    });
    return out;
  };
  M.criar = function (cena, cfg) { return new Sim(cena, cfg); };
  M.contaKeys = function (l) { return l.reduce(function (s, o) { return s + (o.pq ? o.pq.length : 0) + (o.rq ? o.rq.length : 0); }, 0); };
  root.MFMotor = M;
  if (no) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
