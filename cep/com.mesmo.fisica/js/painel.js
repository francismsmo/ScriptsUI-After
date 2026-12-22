/* Mesmo Física v1.10 - janela */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, M = window.MFMotor, G = window.MFGeo;
  var TIPOS = { dinamico: ['Dinâmico', '#5aa9ff'], fixo: ['Fixo', '#9a9a9a'], segue: ['Segue keyframes', '#ffb84d'], dormente: ['Dormente', '#b58cff'], agua: ['Água', '#2fb8c6'], portal: ['Portal', '#ff7ac0'], ignorar: ['Ignorar', '#4a4a4a'] };
  var JUNTAS = { distancia: 'Distância', pivo: 'Pivô', pistao: 'Pistão', mola: 'Mola', roda: 'Roda', solda: 'Solda', mole: 'Corpo mole' };
  var cena = null, cfg = null, sim = null, sel = [], aba = 'corpo', q = 0, tocando = true, ult = 0, acum = 0, hist = [], pos = -1, jsel = -1, ocupado = false;

  function msg(t, c) { $('msg').textContent = t; $('msg').className = c || ''; }
  function host(f, args) {
    var s = 'MF.' + f + '(' + args.map(function (a) { return JSON.stringify(a).replace(/[\u007f-\uffff]/g, function (c) { return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4); }); }).join(',') + ')';
    return new Promise(function (ok, no) {
      var volta = function (r) {
        var o; try { o = JSON.parse(r); } catch (e) { no(new Error('O After não respondeu como esperado: ' + r)); return; }
        if (o.ok) ok(o.r); else no(new Error(o.erro + (o.linha ? ' (linha ' + o.linha + ')' : '')));
      };
      if (window.__adobe_cep__) window.__adobe_cep__.evalScript(s, volta);
      else if (window.MF_TESTE) volta(window.MF_TESTE(f, args)); else no(new Error('Abra esta janela dentro do After Effects.'));
    });
  }
  function trava(p) {
    ocupado = true; document.querySelectorAll('header button').forEach(function (b) { b.disabled = true; });
    var fim = function () { ocupado = false; document.querySelectorAll('header button').forEach(function (b) { b.disabled = false; }); $('gravar').disabled = !cena; botoesHist(); };
    return p.then(function (r) { fim(); return r; }, function (e) { fim(); msg(e.message, 'erro'); });
  }

  // ---- ajustes ----
  var chave = function () { return 'mesmofisica:' + cena.proj + ':' + cena.id; };
  function corpo(id) { return cfg.corpos[id]; }
  function camada(id) { return cena.camadas.filter(function (c) { return c.id === id; })[0]; }
  function padrao(L) {
    var c = M.corpoPadrao(), cobre = L.rect, a = G.aplica(L.m, cobre[0], cobre[1]), b = G.aplica(L.m, cobre[0] + cobre[2], cobre[1] + cobre[3]);
    var fundo = Math.abs(b[0] - a[0]) >= cena.w * 0.98 && Math.abs(b[1] - a[1]) >= cena.h * 0.98;
    var aberta = L.paths.length > 0 && L.paths.every(function (p) { return p.f === false; }); // linha aberta costuma ser rampa
    c.tipo = L.trava || L.nulo || fundo ? 'ignorar' : L.amostras ? 'segue' : aberta ? 'fixo' : 'dinamico';
    return c;
  }
  function guarda() {
    var s = JSON.stringify(cfg);
    if (hist[pos] !== s) { hist = hist.slice(0, pos + 1); hist.push(s); if (hist.length > 80) hist.shift(); pos = hist.length - 1; }
    try { localStorage.setItem(chave(), s); } catch (e) { }
    botoesHist();
  }
  function botoesHist() { $('desfaz').disabled = !cena || pos <= 0; $('refaz').disabled = !cena || pos >= hist.length - 1; }
  function vai(d) { if (!hist[pos + d]) return; pos += d; cfg = JSON.parse(hist[pos]); try { localStorage.setItem(chave(), hist[pos]); } catch (e) { } contornosNaCena(); refaz(); tudo(); botoesHist(); }
  var tmr; function mudou(lista) { guarda(); clearTimeout(tmr); tmr = setTimeout(refaz, 50); if (lista) pintaLista(); }
  function refaz() {
    if (!cena) return;
    try { sim = M.criar(cena, cfg); } catch (e) { sim = null; msg('Erro na simulação: ' + e.message, 'erro'); return; }
    q = 0; acum = 0; $('tempo').max = sim.n - 1;
  }
  function contornosNaCena() { cena.camadas.forEach(function (L) { if (cfg.contornos[L.id] && L.tipo === 'imagem' && !L.masc) L.paths = corpo(L.id).forma === 'png' ? cfg.contornos[L.id] : []; }); }

  // ---- ler / gravar ----
  function ler() {
    msg('Lendo a comp...');
    return trava(host('ler', []).then(function (r) {
      cena = r; var salvo = null; try { salvo = JSON.parse(localStorage.getItem(chave())); } catch (e) { }
      cfg = salvo && salvo.geral ? salvo : { geral: M.geralPadrao(), corpos: {}, juntas: [], contornos: {} };
      cena.camadas.forEach(function (L) { L.masc = L.tipo === 'imagem' && L.paths.length > 0; cfg.corpos[L.id] = cfg.corpos[L.id] ? Object.assign(padrao(L), cfg.corpos[L.id]) : padrao(L); });
      contornosNaCena();
      sel = cena.camadas.filter(function (c) { return c.sel; }).map(function (c) { return c.id; });
      hist = []; pos = -1; jsel = -1; guarda(); $('nome').textContent = cena.nome; tocando = true; refaz(); tudo();
      var n = cena.camadas.filter(function (c) { return corpo(c.id).tipo !== 'ignorar'; }).length;
      msg(n + ' de ' + cena.camadas.length + ' camadas na simulação. ' + cena.avisos.join(' '), cena.avisos.length ? 'erro' : '');
    }));
  }
  function gravar() {
    if (!sim) return;
    while (sim.avanca());
    var ks = M.keyframes(sim), n = M.contaKeys(ks);
    if (!ks.length) { msg('Nada se moveu, então não há o que gravar.', 'erro'); return; }
    ks.forEach(function (k) { delete k.nome; });
    msg('Gravando ' + n + ' keyframes em ' + ks.length + ' camadas...');
    trava(host('gravar', [{ comp: cena.id, ini: cena.ini, fps: cena.fps, camadas: ks }]).then(function (r) { msg('Pronto: "' + r.comp + '" com ' + r.keys + ' keyframes. Um Ctrl+Z no After desfaz tudo.', 'bom'); }));
  }
  function contornoPng(ids) {
    msg('Lendo a transparência...');
    var L = ids.map(camada).filter(function (l) { return l && l.tipo === 'imagem' && !l.masc; });
    if (!L.length) { msg('O contorno automático vale para imagens, vídeos e pré-comps sem máscara.', 'erro'); return; }
    trava(L.reduce(function (p, l) {
      return p.then(function () { return host('png', [cena.id, l.idx]); }).then(function (r) {
        return imagem(r.arq).then(function (im) {
          var e = Math.min(1, 320 / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * e)), h = Math.max(1, Math.round(im.height * e)), c = document.createElement('canvas');
          c.width = w; c.height = h; var x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
          var d = x.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (var i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
          var cs = G.contornos(a, w, h, 100, Math.max(6, w * h * 0.0008));
          if (!cs.length) throw new Error('"' + l.nome + '" está toda transparente neste quadro.');
          cfg.contornos[l.id] = cs.map(function (p) { return { pts: p.map(function (v) { return [v[0] * r.w / w, v[1] * r.h / h]; }), f: true, tol: 1.1 * r.w / w }; });
          corpo(l.id).forma = 'png';
        });
      });
    }, Promise.resolve()).then(function () { contornosNaCena(); mudou(); pintaProps(); msg('Contorno pronto.', 'bom'); }));
  }
  function imagem(arq) {
    return new Promise(function (ok, no) {
      var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error('Não consegui abrir a imagem do contorno.')); };
      if (window.cep && window.cep.fs) { var r = window.cep.fs.readFile(arq, window.cep.encoding.Base64); if (r.err) { no(new Error('Não consegui ler a imagem do contorno.')); return; } im.src = 'data:image/png;base64,' + r.data; window.cep.fs.deleteFile(arq); }
      else im.src = arq;
    });
  }

  // ---- tela ----
  var tela = $('tela'), cx = tela.getContext('2d'), vista = { e: 1, x: 0, y: 0 };
  function desenha() {
    var dp = window.devicePixelRatio || 1, W = tela.clientWidth, H = tela.clientHeight;
    if (tela.width !== Math.round(W * dp) || tela.height !== Math.round(H * dp)) { tela.width = Math.round(W * dp); tela.height = Math.round(H * dp); }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, tela.width, tela.height);
    if (!cena || !sim) return;
    var e = vista.e = Math.min(W / cena.w, H / cena.h) * 0.9; vista.x = (W - cena.w * e) / 2; vista.y = (H - cena.h * e) / 2;
    cx.setTransform(e * dp, 0, 0, e * dp, vista.x * dp, vista.y * dp);
    cx.fillStyle = '#262626'; cx.fillRect(0, 0, cena.w, cena.h);
    var g = cfg.geral.parede; cx.lineWidth = 2 / e;
    [['cima', 0, 0, cena.w, 0], ['baixo', 0, cena.h, cena.w, cena.h], ['esq', 0, 0, 0, cena.h], ['dir', cena.w, 0, cena.w, cena.h]].forEach(function (p) {
      cx.strokeStyle = g[p[0]] === 'fechada' ? '#c8c8c8' : g[p[0]] === 'portal' ? TIPOS.portal[1] : '#484848'; cx.beginPath(); cx.moveTo(p[1], p[2]); cx.lineTo(p[3], p[4]); cx.stroke();
    });
    var Q = sim.quadros[Math.min(q, sim.quadros.length - 1)];
    var ordem = sim.itens.slice().reverse();
    ordem.forEach(function (it) {
      if (it.on > q || it.off < q || (sim.some[it.i] !== undefined && q >= sim.some[it.i])) return;
      var x = Q[it.i * 3], y = Q[it.i * 3 + 1], a = Q[it.i * 3 + 2] * Math.PI / 180, s = sel.indexOf(it.L.id) >= 0;
      cx.save(); cx.translate(x, y); cx.rotate(a); cx.beginPath();
      it.f.polis.forEach(function (p) { p.forEach(function (v, i) { if (i) cx.lineTo(v[0], v[1]); else cx.moveTo(v[0], v[1]); }); cx.closePath(); });
      it.f.circs.forEach(function (c) { cx.moveTo(c[0][0] + c[1], c[0][1]); cx.arc(c[0][0], c[0][1], c[1], 0, 7); });
      var cor = TIPOS[it.c.tipo][1]; cx.globalAlpha = it.c.tipo === 'agua' || it.c.tipo === 'portal' ? 0.35 : 0.85; cx.fillStyle = cor; cx.strokeStyle = s ? '#fff' : cor; cx.lineWidth = (s ? 2 : 0.6) / e; cx.fill(); cx.stroke();
      cx.globalAlpha = 1; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, 2 / e, 0, 7); cx.fill();
      if (it.f.circs.length) { cx.strokeStyle = 'rgba(0,0,0,.45)'; cx.lineWidth = 1.5 / e; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(it.f.circs[0][0][0] + it.f.circs[0][1], it.f.circs[0][0][1]); cx.stroke(); }
      cx.restore();
      [['ima', it.c.ima, it.c.imaRaio], ['expl', it.c.expl !== 'nao', it.c.explRaio]].forEach(function (r) { if (r[1] && s) { cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.setLineDash([6 / e, 5 / e]); cx.lineWidth = 1 / e; cx.beginPath(); cx.arc(x, y, r[2], 0, 7); cx.stroke(); cx.setLineDash([]); } });
    });
    cfg.juntas.forEach(function (j, k) {
      var P = function (id) { var it = sim.porId[id]; return it ? [Q[it.i * 3], Q[it.i * 3 + 1]] : null; }, pts = j.tipo === 'mole' ? j.corpos.map(P).filter(Boolean) : [P(j.a), j.b ? P(j.b) : (j.ancora === 'ponto' || j.tipo === 'mola' || j.tipo === 'distancia') ? [j.px, j.py] : null].filter(Boolean);
      if (!pts.length) return;
      cx.strokeStyle = cx.fillStyle = k === jsel ? '#fff' : '#ffe08a'; cx.lineWidth = (k === jsel ? 2.5 : 1.5) / e; cx.beginPath();
      pts.forEach(function (p, i) { if (i) cx.lineTo(p[0], p[1]); else cx.moveTo(p[0], p[1]); }); if (j.tipo !== 'mole') cx.stroke();
      pts.forEach(function (p) { cx.beginPath(); cx.arc(p[0], p[1], 4 / e, 0, 7); cx.fill(); });
    });
  }
  function laco(t) {
    requestAnimationFrame(laco);
    var dt = Math.min(0.1, (t - ult) / 1000); ult = t;
    if (sim && !ocupado) {
      var lim = performance.now() + 10;
      try { while (performance.now() < lim && sim.avanca()); } catch (e) { msg('Erro na simulação: ' + e.message, 'erro'); sim = null; return; }
      if (tocando) { acum += dt * cena.fps; var p = Math.floor(acum); acum -= p; q += p; if (q >= sim.quadros.length) q = sim.pronta() ? 0 : sim.quadros.length - 1; $('tempo').value = q; }
      $('rel').textContent = (q / cena.fps).toFixed(2) + ' s · q ' + q;
    }
    desenha();
  }
  tela.addEventListener('mousedown', function (ev) {
    if (!sim) return;
    var x = (ev.offsetX - vista.x) / vista.e, y = (ev.offsetY - vista.y) / vista.e, Q = sim.quadros[Math.min(q, sim.quadros.length - 1)], achou = null;
    sim.itens.forEach(function (it) {
      if (achou) return; var a = -Q[it.i * 3 + 2] * Math.PI / 180, dx = x - Q[it.i * 3], dy = y - Q[it.i * 3 + 1], u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a);
      if (it.f.polis.some(function (p) { return G.dentro(p, u, v); }) || it.f.circs.some(function (c) { return Math.hypot(u - c[0][0], v - c[0][1]) < c[1]; })) achou = it.L.id;
    });
    escolhe(achou, ev.ctrlKey || ev.shiftKey);
  });
  function escolhe(id, soma) {
    if (!id) { if (!soma) sel = []; } else if (soma) { var i = sel.indexOf(id); if (i >= 0) sel.splice(i, 1); else sel.push(id); } else sel = [id];
    pintaLista(); pintaProps();
  }

  // ---- interface ----
  function el(t, a, f) { var e = document.createElement(t); Object.keys(a || {}).forEach(function (k) { if (k in e) e[k] = a[k]; else e.setAttribute(k, a[k]); }); (f || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
  function pintaLista() {
    var L = $('lista'); L.textContent = ''; if (!cena) return;
    cena.camadas.forEach(function (c) {
      var t = TIPOS[corpo(c.id).tipo], d = el('div', { className: 'cam' + (sel.indexOf(c.id) >= 0 ? ' sel' : ''), title: c.nome + ' - ' + t[0] }, [el('i'), el('span', { textContent: c.nome }), el('small', { textContent: c.idx })]);
      d.firstChild.style.background = t[1];
      d.addEventListener('click', function (ev) {
        if (ev.shiftKey && sel.length) { var ids = cena.camadas.map(function (x) { return x.id; }), a = ids.indexOf(sel[sel.length - 1]), b = ids.indexOf(c.id); sel = ids.slice(Math.min(a, b), Math.max(a, b) + 1); pintaLista(); pintaProps(); }
        else escolhe(c.id, ev.ctrlKey);
      });
      L.appendChild(d);
    });
  }
  function linha(rot, campo, dica) { var id = 'c' + Math.random().toString(36).slice(2); campo.id = id; return el('div', { className: 'lin', title: dica || '' }, [el('label', { htmlFor: id, textContent: rot }), campo]); }
  function num(alvos, k, rot, passo, min, max, dica) {
    var v = alvos[0][k], igual = alvos.every(function (a) { return a[k] === v; }), i = el('input', { type: 'number', step: passo });
    i.value = igual ? v : ''; if (!igual) i.placeholder = 'vários';
    i.addEventListener('change', function () { var n = parseFloat(i.value); if (!isFinite(n)) { i.value = alvos[0][k]; return; } n = Math.max(min, Math.min(max, n)); i.value = n; alvos.forEach(function (a) { a[k] = n; }); mudou(); });
    return linha(rot, i, dica);
  }
  function lista(alvos, k, rot, ops, depois) {
    var v = alvos[0][k], igual = alvos.every(function (a) { return a[k] === v; }), s = el('select');
    if (!igual) s.appendChild(el('option', { value: '__', textContent: 'vários' }));
    ops.forEach(function (o) { s.appendChild(el('option', { value: o[0], textContent: o[1] })); }); s.value = igual ? v : '__';
    s.addEventListener('change', function () { if (s.value === '__') return; if (depois && depois(s.value) === false) return; alvos.forEach(function (a) { a[k] = s.value; }); mudou(true); pintaProps(); });
    return linha(rot, s);
  }
  function check(alvos, k, rot) { var c = el('input', { type: 'checkbox', checked: !!alvos[0][k] }); c.addEventListener('change', function () { alvos.forEach(function (a) { a[k] = c.checked; }); mudou(); pintaProps(); }); return linha(rot, c); }
  var sec = function (t) { return el('div', { className: 'sec', textContent: t }); }, nota = function (t) { return el('div', { className: 'nota', textContent: t }); };

  function propsCorpo(D) {
    if (!sel.length) { D.appendChild(nota('Clique em uma camada na lista ou na prévia. Use Ctrl para somar.')); return; }
    var A = sel.map(corpo), T = A[0].tipo, add = function (x) { D.appendChild(x); };
    add(sec(sel.length > 1 ? sel.length + ' camadas' : camada(sel[0]).nome));
    add(lista(A, 'tipo', 'Tipo', Object.keys(TIPOS).map(function (k) { return [k, TIPOS[k][0]]; })));
    if (T === 'ignorar') { add(nota('Fica fora da simulação.')); return; }
    if (T === 'dormente') add(nota('Fica parado até ser tocado.'));
    if (T === 'segue') add(nota('Move-se pelos seus keyframes e empurra os outros.'));
    add(lista(A, 'forma', 'Forma', [['auto', 'Contorno'], ['caixa', 'Caixa'], ['circulo', 'Círculo'], ['envoltorio', 'Envoltório'], ['oco', 'Oca (recipiente)'], ['png', 'Transparência']], function (v) {
      if (v === 'png') { contornoPng(sel.slice()); pintaProps(); return false; }
      sel.forEach(function (id) { if (cfg.contornos[id] && !camada(id).masc) camada(id).paths = []; });
    }));
    if (T === 'portal') {
      add(lista(A, 'portal', 'Sai em', [['', 'escolha']].concat(cena.camadas.filter(function (c) { return corpo(c.id).tipo === 'portal' && sel.indexOf(c.id) < 0; }).map(function (c) { return [c.id, c.nome]; }))));
      add(nota('Marque duas camadas como Portal e ligue uma à outra.')); return;
    }
    if (T === 'agua') { add(num(A, 'dens', 'Densidade', 0.1, 0.01, 100, 'Corpos menos densos que a água boiam')); add(num(A, 'arrasto', 'Arrasto', 0.5, 0, 100)); return; }
    var movel = T === 'dinamico' || T === 'dormente';
    add(sec('Material'));
    if (movel) add(num(A, 'dens', 'Densidade', 0.1, 0.01, 100));
    add(num(A, 'atr', 'Atrito', 0.1, 0, 5)); add(num(A, 'qui', 'Quique', 0.1, 0, 1.2));
    if (movel) {
      add(num(A, 'grav', 'Gravidade %', 10, -1000, 1000)); add(num(A, 'amort', 'Resistência do ar', 0.1, 0, 50)); add(check(A, 'semGiro', 'Não girar'));
      add(sec('Início')); add(num(A, 'vx', 'Velocidade X px/s', 50, -20000, 20000)); add(num(A, 'vy', 'Velocidade Y px/s', 50, -20000, 20000)); add(num(A, 'vr', 'Giro °/s', 30, -7200, 7200)); add(num(A, 'atraso', 'Espera (s)', 0.1, 0, 3600));
    }
    add(sec('Colisão')); add(num(A, 'grupo', 'Grupo (1 a 8)', 1, 1, 8));
    add(lista(A, 'colide', 'Colide com', [['todos', 'Todos'], ['mesmo', 'Mesmo grupo'], ['outros', 'Outros grupos'], ['nada', 'Só as paredes']]));
    add(lista(A, 'acao', 'Ao colidir', [['nada', 'Nada'], ['marcador', 'Criar marcador'], ['pulso', 'Pulsar escala'], ['piscar', 'Piscar']]));
    add(sec('Ímã')); add(num(A, 'ima', 'Força %', 10, -1000, 1000, 'Negativo repele')); add(num(A, 'imaRaio', 'Alcance px', 50, 1, 20000));
    add(sec('Explosão')); add(lista(A, 'expl', 'Explode', [['nao', 'Não'], ['tempo', 'No tempo'], ['toque', 'Ao toque']]));
    if (A[0].expl !== 'nao') { if (A[0].expl === 'tempo') add(num(A, 'explT', 'Tempo (s)', 0.1, 0, 3600)); add(num(A, 'explForca', 'Força %', 10, 0, 2000)); add(num(A, 'explRaio', 'Alcance px', 50, 1, 20000)); add(check(A, 'explSome', 'Sumir ao explodir')); }
  }
  function nomeDe(id) { var c = id && camada(id); return c ? c.nome : id ? '(removida)' : 'Comp'; }
  function propsLigas(D) {
    var b = el('div', { className: 'bts' });
    Object.keys(JUNTAS).forEach(function (t) { var k = el('button', { textContent: '+ ' + JUNTAS[t] }); k.addEventListener('click', function () { novaJunta(t); }); b.appendChild(k); });
    D.appendChild(nota('Selecione as camadas e clique na ligação. Com uma só camada, ela é presa à comp.')); D.appendChild(b);
    cfg.juntas.forEach(function (j, i) {
      var cab = el('div', {}, [el('span', { textContent: JUNTAS[j.tipo] + ': ' + (j.tipo === 'mole' ? j.corpos.length + ' camadas' : nomeDe(j.a) + ' + ' + nomeDe(j.b)) }), el('button', { className: 'mini', textContent: 'Excluir' })]);
      cab.lastChild.addEventListener('click', function (ev) { ev.stopPropagation(); cfg.juntas.splice(i, 1); jsel = -1; mudou(); pintaProps(); });
      cab.addEventListener('click', function () { jsel = jsel === i ? -1 : i; pintaProps(); });
      var d = el('div', { className: 'jt' + (i === jsel ? ' on' : '') }, [cab]); D.appendChild(d);
      if (i !== jsel) return;
      var c = el('div', { className: 'corpo' }), J = [j], add = function (x) { c.appendChild(x); }; d.appendChild(c);
      if (j.tipo === 'mole') { add(num(J, 'freq', 'Rigidez', 0.5, 0.1, 30)); add(num(J, 'amort', 'Amortecimento', 0.1, 0, 5)); add(num(J, 'pressao', 'Volume %', 10, 0, 1000)); return; }
      var elast = j.tipo === 'mola' || j.tipo === 'distancia', dist = elast;
      if (!dist) add(lista(J, 'ancora', 'Ponto da ligação', j.b ? [['a', 'Âncora da 1ª'], ['b', 'Âncora da 2ª'], ['meio', 'Meio']] : [['a', 'Âncora da camada'], ['ponto', 'Ponto X, Y']]));
      if (!j.b && (dist || j.ancora === 'ponto')) { add(num(J, 'px', 'Ponto X', 10, -20000, 20000)); add(num(J, 'py', 'Ponto Y', 10, -20000, 20000)); }
      if (elast || j.tipo === 'roda' || j.tipo === 'solda') { add(num(J, 'freq', 'Elasticidade (Hz)', 0.5, 0, 30, '0 = rígida')); add(num(J, 'amort', 'Amortecimento', 0.1, 0, 5)); }
      if (j.tipo === 'pistao' || j.tipo === 'roda') add(num(J, 'eixo', 'Ângulo do eixo °', 5, -360, 360));
      if (j.tipo === 'pivo' || j.tipo === 'pistao') { add(check(J, 'limite', 'Limitar')); if (j.limite) { add(num(J, 'min', j.tipo === 'pivo' ? 'Mínimo °' : 'Mínimo px', 5, -20000, 20000)); add(num(J, 'max', j.tipo === 'pivo' ? 'Máximo °' : 'Máximo px', 5, -20000, 20000)); } }
      if (j.tipo !== 'solda' && !dist) { add(check(J, 'motor', 'Motor')); if (j.motor) { add(num(J, 'vel', j.tipo === 'pistao' ? 'Velocidade px/s' : 'Velocidade °/s', 30, -20000, 20000)); add(num(J, 'forca', 'Força %', 10, 0, 100000)); } }
      add(check(J, 'colidem', 'As duas colidem entre si'));
    });
  }
  function novaJunta(t) {
    var ids = sel.filter(function (id) { return corpo(id).tipo !== 'ignorar'; }), j = M.juntaPadrao(t);
    if (t === 'mole') { if (ids.length < 3) { msg('Corpo mole precisa de 3 ou mais camadas selecionadas.', 'erro'); return; } j.corpos = ids; cfg.juntas.push(j); }
    else {
      if (!ids.length || ids.length > 2 && t === 'roda') { msg(t === 'roda' ? 'Selecione o chassi e depois uma roda.' : 'Selecione uma ou mais camadas antes.', 'erro'); return; }
      if (ids.length === 1) {
        if (t === 'roda') { msg('Selecione o chassi e depois uma roda.', 'erro'); return; }
        var L = camada(ids[0]), p = G.aplica(L.m, L.anc[0], L.anc[1]); j.a = ids[0]; j.px = Math.round(p[0]); j.py = Math.round(p[1] - (t === 'mola' || t === 'distancia' ? 200 : 0)); cfg.juntas.push(j);
      } else for (var i = 0; i + 1 < ids.length; i++) cfg.juntas.push(Object.assign({}, j, { a: ids[i], b: ids[i + 1], corpos: [] })); // corrente
    }
    jsel = cfg.juntas.length - 1; mudou(); pintaProps(); msg(JUNTAS[t] + ' criada.');
  }
  function propsComp(D) {
    var g = [cfg.geral], P = [cfg.geral.parede], o = [['fechada', 'Fechada'], ['aberta', 'Aberta'], ['portal', 'Portal']];
    [sec('Gravidade'), num(g, 'grav', 'Força %', 10, -2000, 2000), num(g, 'ang', 'Direção °', 15, -360, 360, '90 = para baixo'), sec('Bordas da comp'), lista(P, 'cima', 'Cima', o), lista(P, 'baixo', 'Baixo', o), lista(P, 'esq', 'Esquerda', o), lista(P, 'dir', 'Direita', o),
      num(g, 'atr', 'Atrito', 0.1, 0, 5), num(g, 'qui', 'Quique', 0.1, 0, 1.2), sec('Gravação'), num(g, 'sub', 'Precisão', 1, 1, 20, 'Passos por quadro'), num(g, 'tol', 'Redução de keys (px)', 0.1, 0, 20, '0 = um keyframe por quadro'),
      nota('A simulação usa a área de trabalho da comp e respeita o início e o fim de cada camada.')].forEach(function (x) { D.appendChild(x); });
  }
  function pintaProps() {
    var D = $('props'), y = D.scrollTop; D.textContent = ''; if (!cena) return;
    (aba === 'corpo' ? propsCorpo : aba === 'ligas' ? propsLigas : propsComp)(D); D.scrollTop = y;
  }
  function tudo() { pintaLista(); pintaProps(); }

  $('ler').addEventListener('click', ler); $('gravar').addEventListener('click', gravar);
  $('letras').addEventListener('click', function () { trava(host('letras', [])).then(function (r) { if (r) ler().then(function () { msg(r.letras + ' letras separadas em "' + r.comp + '". Sua comp original não mudou.', 'bom'); }); }); });
  $('limpar').addEventListener('click', function () { trava(host('limpar', [cena ? cena.id : 0])).then(function (r) { if (r) msg(r.apagadas ? r.apagadas + ' resultado(s) apagado(s). Ctrl+Z no After traz de volta.' : 'Nenhum resultado gravado desta comp.', r.apagadas ? 'bom' : ''); }); });
  $('desfaz').addEventListener('click', function () { vai(-1); }); $('refaz').addEventListener('click', function () { vai(1); });
  $('todas').addEventListener('click', function () { if (cena) { sel = sel.length === cena.camadas.length ? [] : cena.camadas.map(function (c) { return c.id; }); pintaLista(); pintaProps(); } });
  $('toca').addEventListener('click', function () { tocando = !tocando; $('toca').textContent = tocando ? '❚❚' : '▶'; });
  $('volta').addEventListener('click', function () { q = 0; acum = 0; $('tempo').value = 0; });
  $('tempo').addEventListener('input', function () { tocando = false; $('toca').textContent = '▶'; if (sim) q = Math.min(+$('tempo').value, sim.quadros.length - 1); });
  document.querySelectorAll('nav button').forEach(function (b) { b.addEventListener('click', function () { aba = b.dataset.aba; document.querySelectorAll('nav button').forEach(function (x) { x.className = x === b ? 'on' : ''; }); pintaProps(); }); });
  botoesHist(); requestAnimationFrame(laco);
  window.MFPainel = { estado: function () { return { cena: cena, cfg: cfg, sim: sim, sel: sel }; } };
})();
