/* The city: every building with a quote stands here, as tall as its record says. Lit means it is one of ours.
   A red beam is a quote past its end date. A gold beam is waiting on an owner. A glass outline has no floors on file.
   It reads the same file the app does, on this phone only, and sends nothing. */
(function () {
  'use strict';
  var X = IAIData, E = X.E, $ = function (i) { return document.getElementById(i); }, canvas = $('c'), LOT = 16, CEIL = 20, TAU = Math.PI * 2;
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches), look = X.get('look') === 'light' ? 1 : 0, D = X.clean(X.get('data')) || X.clean(DEMO), taps = X.get(D.demo ? 'taps-demo' : 'taps') || {}, done = taps.done || {};
  var gfx = null; try { gfx = CityGL.create(canvas); } catch (e) { if (window.console) console.warn(String(e.message || e).slice(0, 900)); gfx = null; }
  document.documentElement.setAttribute('data-look', look ? 'light' : 'dark');
  function frames2() { Array.prototype.forEach.call(document.querySelectorAll('iframe'), function (f) { f.remove(); }); } frames2(); document.addEventListener('DOMContentLoaded', frames2); window.addEventListener('load', function () { frames2(); setTimeout(frames2, 1500); });
  if (window.MutationObserver) new MutationObserver(frames2).observe(document.documentElement, { childList: true, subtree: true });
  /* No 3D here: show a picture of the made-up city, say why in plain words, and give a way on. */
  function sorry() {
    var m = /iP(?:hone|ad|od).*? OS (\d+)_/.exec(navigator.userAgent), old = m && +m[1] < 15; document.body.className = 'flat'; canvas.hidden = true; $('tags').innerHTML = '';
    $('ui').innerHTML = '<main class="sorry"><h1>' + (old ? 'Update your iPhone to fly this' : 'This phone can’t draw the city') + '</h1><p>' + (old ? 'It needs iOS 15 or newer. Open Settings, then General, then Software Update.' : 'This is a picture of it, with made-up buildings.') + ' Everything in it is also in the app.</p><a class="go" href="../">Open the app</a></main>';
  }
  if (!gfx) { sorry(); return; }

  /* ---------- quotes into buildings ---------- */
  function rnd(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  var cardFor = function (id) { return D.cards.filter(function (c) { return c.id === id; })[0]; }, waits = function (q) { var c = cardFor(q.id); return c && !done[c.id] ? c : null; };
  var list = [], byKey = {};
  D.quotes.forEach(function (q) { var c = cardFor(q.id); if (c && c.drop && done[q.id] === 'b') return; var k = (q.name + '|' + q.place).toLowerCase(), b = byKey[k]; if (!b) { b = byKey[k] = { key: k, q: [], name: q.name, nick: q.nick || q.name, place: q.place, area: q.area || q.place || 'No address', floors: 0, feet: 0 }; list.push(b); } b.q.push(q); b.floors = b.floors || q.floors; b.feet = b.feet || q.feet; });
  list.forEach(function (b) {
    var live = b.q.filter(function (q) { return q.state !== 'won'; }), r = rnd(b.key), end = live.filter(function (q) { return X.left(q) !== null; }).sort(function (x, y) { return X.left(x) - X.left(y); })[0];
    b.main = end || live.sort(function (x, y) { return y.amount - x.amount; })[0] || b.q[0]; b.state = !live.length ? 'won' : end ? X.left(end) < 0 ? 'late' : 'soon' : 'open'; b.ask = live.map(waits).filter(Boolean)[0] || null; b.r = r; b.seed = 1 + Math.floor(r() * 900) / 10;
    b.h = b.feet ? b.feet / 10 : b.floors ? b.floors * 1.16 : 8; b.ghost = !b.floors; var slim = b.h > 17; b.w = slim ? 8.4 + r() * 1.4 : 9.4 + r() * 2.2; b.d = slim ? 8 + r() * 1.4 : 7.6 + r() * 2.2; if (r() > .5) { var t = b.w; b.w = b.d; b.d = t; }
  });

  /* ---------- where everything stands ---------- */
  var areas = []; list.forEach(function (b) { var a = areas.filter(function (x) { return x.name === b.area; })[0]; if (!a) areas.push(a = { name: b.area, l: [] }); a.l.push(b); }); areas.sort(function (a, b) { return b.l.length - a.l.length; });
  /* A phone is tall and narrow, so the plan is too: the IAI tower stands at the end of a long pool, with every building along both banks.
     Each area keeps its buildings together. Ones with no floors on file stand at the back of their area. */
  var taken = {}, lotKey = function (i, j) { return i + ',' + j; }, reach = 30, FAR = 108 + list.length * 1.02, mall = Math.ceil((FAR - 26) / LOT), i0, j0; for (j0 = -1; j0 < mall + 3; j0++) for (i0 = -1; i0 < 1; i0++) taken[lotKey(i0, j0)] = 1;
  var banks = [1, -1].map(function (side) { var l = []; for (var j = mall; j > -30; j--) for (var c = 1; c < 8; c++) { var x = (c + .5) * LOT, z = (j + .5) * LOT; if (x - 5 < .262 * (FAR - z) && l.length < 400) l.push([side > 0 ? c : -c - 1, j]); } return { l: l, n: 0 }; });
  areas.forEach(function (a) {
    var bank = banks[0].n <= banks[1].n ? banks[0] : banks[1]; a.l.sort(function (p, q) { return (p.ghost ? 1 : 0) - (q.ghost ? 1 : 0) || p.h - q.h; }).forEach(function (b) { var l = bank.l[bank.n++]; taken[lotKey(l[0], l[1])] = 1; b.x = (l[0] + .5) * LOT + (b.r() - .5) * 1.4; b.z = (l[1] + .5) * LOT + (b.r() - .5) * 1.4; reach = Math.max(reach, Math.sqrt(b.x * b.x + b.z * b.z) + 8); });
    a.x = a.l.reduce(function (s, b) { return s + b.x; }, 0) / a.l.length; a.z = a.l.reduce(function (s, b) { return s + b.z; }, 0) / a.l.length; a.top = Math.max.apply(null, a.l.map(function (b) { return b.h; }));
  });
  var scenery = [], sr = rnd('scenery'), EXT = Math.max(210, reach + 120), n = Math.ceil(EXT / LOT);
  for (var gi = -n; gi < n; gi++) for (var gj = -n; gj < n; gj++) { var gx = (gi + .5) * LOT, gz = (gj + .5) * LOT, gd = Math.sqrt(gx * gx + gz * gz), v = sr(), v2 = sr(), v3 = sr(); if (taken[lotKey(gi, gj)] || gd > EXT || v < .13) continue; var out = Math.max(0, Math.min(1, (gd - reach) / 90)); scenery.push([gx + (v2 - .5) * 2, 0, gz + (v3 - .5) * 2, 8 + v2 * 3.6, 1.8 + v * 3.6 + out * v3 * v3 * 15, 8 + v3 * 3.6, v * 91]); if (v3 > .55) scenery.push([gx + (v2 - .5) * 3, 0, gz + (v3 - .7) * 3, 4.5 + v * 2, 3 + v * 5.4 + out * v2 * 9, 4.5 + v2 * 2.5, v2 * 77]); }

  /* ---------- colors ---------- */
  var TINT = [{ late: [1, .13, .10], soon: [.20, .58, 1], open: [.42, .74, 1], won: [.30, 1, .52], iai: [.16, .74, 1], ask: [1, .72, .20] }, { late: [.90, .20, .18], soon: [.10, .40, .94], open: [.44, .62, .88], won: [.13, .64, .36], iai: [.10, .27, .74], ask: [.80, .52, .02] }], POWER = [{ late: 1.5, soon: 1.15, open: .60, won: 1.25 }, { late: 1, soon: .92, open: .50, won: .95 }], LIT = { late: .30, soon: .46, open: .38, won: .90 };
  var show = { all: function () { return true; }, late: function (b) { return b.state === 'late'; }, soon: function (b) { return b.state === 'soon'; }, won: function (b) { return b.q.some(function (q) { return q.state === 'won'; }); } }, filter = 'all', sel = null, tour = [];

  /* ---------- the boxes and lights, rebuilt when something changes ---------- */
  function massing(b) { var h = b.h, w = b.w, d = b.d, t = b.seed % 1, l = []; if (b.ghost) return [[0, 0, 0, w, h, d, 1]]; if (b.floors <= 5) { l.push([0, 0, 0, w + 1.6, h, d, 1]); return l; } if (h > 15) { l.push([0, 0, 0, w + 2.6, h / b.floors * 2, d + 2.6, .25]); if (t > .5) { l.push([-w * .10, 0, 0, w * .8, h, d * .86, 1], [w * .24, 0, d * .06, w * .56, h - h / b.floors * Math.max(2, Math.round(b.floors * .16)), d * .98, .6]); } else l.push([0, 0, 0, w * .9, h, d * .9, 1]); return l; } if (t > .55) { l.push([-w * .22, 0, 0, w * .58, h, d, 1], [w * .26, 0, d * .10, w * .52, h - h / b.floors * Math.max(1, Math.round(b.floors * .25)), d * .8, .6]); } else l.push([0, 0, 0, w, h, d, 1]); return l; }
  function buildBoxes() {
    var o = [], add = function (p, s, m, c, x) { o.push(p[0], p[1], p[2], s[0], s[1], s[2], m[0], m[1], m[2], m[3], c[0], c[1], c[2], c[3], x[0], x[1], x[2], x[3]); }, T = TINT[look], Pw = POWER[look];
    scenery.forEach(function (s) { add([s[0], s[1], s[2]], [s[3], s[4], s[5]], [1.2, s[6], 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]); });
    [[13, 7.5, .5], [10.4, 25, .5], [7.4, 34, 1.2], [4.6, 37.5, 1.6]].forEach(function (s, i) { add([0, 0, 0], [s[0], s[1], s[0]], [1.25, 11 + i, 2, .80], T.iai.concat(look ? .92 : s[2]), [1, 0, .1 * i, 0]); }); add([0, 37.5, 0], [.5, 8, .5], [1, 3, 4, 0], [0, 0, 0, 0], [1, 0, 0, 0]);
    /* the rooftop sign: I A I */
    [[-4.5, 0, 1, 5.4], [4.5, 0, 1, 5.4], [-1.95, 0, .9, 1.9], [1.95, 0, .9, 1.9], [-1.35, 1.8, .9, 1.9], [1.35, 1.8, .9, 1.9], [-.62, 3.6, .85, 1.8], [.62, 3.6, .85, 1.8], [0, 1.55, 2.6, .8]].forEach(function (s) { add([s[0], 25.5 + s[1], 4.75], [s[2], s[3], .5], [1, 1, 5, 0], (look ? [.05, .30, .85] : [.62, .90, 1]).concat(1.35), [1, 0, 1.5, 0]); }); add([0, 24.95, 4.75], [10.4, .28, .5], [1, 1, 4, 0], [0, 0, 0, 0], [1, 0, 0, 0]);
    list.forEach(function (b) {
      var c = T[b.state], delay = .35 + Math.sqrt(b.x * b.x + b.z * b.z) / reach * 1.9, k = b.dim == null ? 1 : b.dim;
      massing(b).forEach(function (m, i) { add([b.x + m[0], m[1], b.z + m[2]], [m[3], m[4], m[5]], [b.floors ? b.h / b.floors : 1, b.seed, b.ghost ? 3 : 1, LIT[b.state]], c.concat(Pw[b.state] * (look ? 1 : m[6])), [k, sel === b ? 1 : 0, delay, b.feet > 200 ? CEIL : 0]); if (!b.ghost && i === (b.h > 15 ? 1 : 0)) { add([b.x + m[0] + m[3] * .12, m[4], b.z + m[2] - m[5] * .1], [m[3] * .42, .9 + (b.seed % 3) * .25, m[5] * .40], [1, b.seed, 4, 0], [0, 0, 0, 0], [k, 0, delay, 0]); add([b.x + m[0] - m[3] * .26, m[4], b.z + m[2] + m[5] * .2], [m[3] * .16, .7, m[5] * .2], [1, b.seed + 1, 4, 0], [0, 0, 0, 0], [k, 0, delay, 0]); } });
    });
    gfx.boxes(new Float32Array(o));
  }
  var strips = []; (function () { var far = EXT * 1.9; strips.push([[LOT, -far], [LOT, far]], [[-LOT, far], [-LOT, -far]], [[0, -far], [0, -LOT]], [[-far, -LOT], [far, -LOT]]); areas.forEach(function (a) { var z = Math.round(a.z / LOT) * LOT, d = a.x < 0 ? -1 : 1; strips.push([[LOT * d, z], [far * d, z]]); }); })();
  function quad(o, a, b, c, d, u, col, k) { [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]].forEach(function (p) { o.push(p[0][0], p[0][1], p[0][2], u[p[1]][0], u[p[1]][1], col[0], col[1], col[2], col[3], k[0], k[1], k[2], k[3]); }); }
  var SQ = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function buildLights(s) {
    var o = [], T = TINT[look], y = .05, w = 2.15; strips.forEach(function (p, i) { var a = p[0], b = p[1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz); if (!l) return; var nx = -dz / l * w, nz = dx / l * w, off = i * 137; quad(o, [a[0] - nx, y, a[1] - nz], [a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [[-1, off], [1, off], [1, off + l], [-1, off + l]], look ? [.10, .42, .95, .55] : [.20, .55, 1, i < 3 ? .85 : .6], [0, 0, 0, .1]); });
    var pool = function (x, z, r, c, a, dl) { quad(o, [x - r, .04, z - r], [x + r, .04, z - r], [x + r, .04, z + r], [x - r, .04, z + r], SQ, c.concat(a), [1, 0, 0, dl]); }; pool(0, 0, 34, T.iai, look ? .25 : .50, 0);
    list.forEach(function (b) { var k = b.dim == null ? 1 : b.dim, c = T[b.state], dl = .3 + Math.sqrt(b.x * b.x + b.z * b.z) / reach * 1.9; if (b.ghost) k *= .45; pool(b.x, b.z, 15, c, (b.state === 'late' ? .75 : b.state === 'won' ? .5 : .30) * k, dl); });
    if (sel && sel.feet) { var over = sel.feet > 200, e = Math.max(sel.w, sel.d) * .5 + 6.5, f = Math.min(1, s.close); quad(o, [sel.x - e, CEIL, sel.z - e], [sel.x + e, CEIL, sel.z - e], [sel.x + e, CEIL, sel.z + e], [sel.x - e, CEIL, sel.z + e], SQ, (over ? T.late : T.soon).concat((look ? .9 : .95) * f), [4, .012, 5, 0]); }
    var flat = o.length / 13;
    list.forEach(function (b) { var c = b.state === 'late' ? T.late : b.ask ? T.ask : null, k = b.dim == null ? 1 : b.dim; if (!c || k < .05) return; if (sel) k *= sel === b ? .60 : .10; var h = b.h - .2, t = h + (look ? 34 : 118), p = [b.x, h, b.z], q = [b.x, t, b.z]; quad(o, p, p, q, q, [[-1, 0], [1, 0], [1, 1], [-1, 1]], c.concat((look ? .95 : .80) * k), [2, look ? 1.5 : 4.4, b.seed, .4 + Math.sqrt(b.x * b.x + b.z * b.z) / reach * 1.9]); });
    if (s.spot) { var a = s.spot.p, d = s.spot.d, L = s.spot.len, rt = CityGL.norm([d[2], 0, -d[0]]), r0 = .15, r1 = L * .23, m = [a[0] + d[0] * L, a[1] + d[1] * L, a[2] + d[2] * L]; [rt, CityGL.norm([-d[1] * rt[2], d[0] * rt[2] - d[2] * rt[0], d[1] * rt[0]])].forEach(function (r) { quad(o, [a[0] - r[0] * r0, a[1] - r[1] * r0, a[2] - r[2] * r0], [a[0] + r[0] * r0, a[1] + r[1] * r0, a[2] + r[2] * r0], [m[0] + r[0] * r1, m[1] + r[1] * r1, m[2] + r[2] * r1], [m[0] - r[0] * r1, m[1] - r[1] * r1, m[2] - r[2] * r1], [[-1, 0], [1, 0], [1, 1], [-1, 1]], [.62, .78, 1, look ? .5 : .10], [3, 0, 0, 0]); }); }
    gfx.fx(new Float32Array(o), flat);
  }
  gfx.ground(scenery.map(function (s) { return s; }).concat([[0, 0, 0, 13, 30, 13]], list.filter(function (b) { return !b.ghost; }).map(function (b) { return [b.x, 0, b.z, b.w + 1, b.h, b.d + 1]; })), EXT);

  /* ---------- camera ---------- */
  var SUNYAW = -.627, home = function () { return { yaw: 0, pitch: .088, dist: FAR, x: 0, y: 15, z: 0 }; }, cam = home(), goal = null, spin = 0, touched = -9, clockT = 0, close = 0;
  var eyeOf = function (c) { return [c.x + Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist, Math.max(2.2, c.y + Math.sin(c.pitch) * c.dist), c.z + Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist]; };
  function hit(o, d, b, far) { var lo = [b[0] - b[3] / 2, b[1], b[2] - b[5] / 2], hi = [b[0] + b[3] / 2, b[1] + b[4], b[2] + b[5] / 2], t0 = 0, t1 = far; for (var i = 0; i < 3; i++) { var k = 1 / (d[i] || 1e-9), a = (lo[i] - o[i]) * k, c = (hi[i] - o[i]) * k; if (a > c) { var z = a; a = c; c = z; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return null; } return t0; }
  var solids = list.map(function (b) { return [b.x, 0, b.z, b.w + 1.5, b.h, b.d + 1.5, b]; }).concat([[0, 0, 0, 12, 34, 12, null]], scenery.map(function (s) { return s.slice(0, 6).concat([null]); }));
  function shotOf(b) {
    var best = null, top = b.h, dist = Math.max(43, top * 1.72 + 17, Math.max(b.w, b.d) * 3.4);
    for (var i = 0; i < 48; i++) { var yaw = i / 48 * TAU, c = { yaw: yaw, pitch: .115 + Math.min(.10, 2 / top), dist: dist, x: b.x, y: top * .50, z: b.z }, e = eyeOf(c), bad = 0; [[0, .25], [0, .55], [0, .9], [.4, .5], [-.4, .5], [.42, .15], [-.42, .15]].forEach(function (p) { var q = [b.x + Math.cos(yaw) * p[0] * b.w, p[1] * top, b.z - Math.sin(yaw) * p[0] * b.w], v = [q[0] - e[0], q[1] - e[1], q[2] - e[2]], l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), d = [v[0] / l, v[1] / l, v[2] / l]; for (var j = 0; j < solids.length; j++) { if (solids[j][6] === b) continue; var t = hit(e, d, solids[j], l - 1); if (t !== null) { bad += t < 8 ? 3 : 1; break; } } }); var off = Math.abs(Math.atan2(Math.sin(yaw - SUNYAW - .34), Math.cos(yaw - SUNYAW - .34))), corner = Math.abs(Math.sin(2 * yaw)); var score = bad * 1.1 + off * .85 - corner * .55; if (!best || score < best.s) best = { s: score, c: c }; }
    return best.c;
  }
  function flyTo(c, sec) { var y = c.yaw - cam.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); goal = { a: Object.assign({}, cam), b: Object.assign({}, c, { yaw: cam.yaw + y }), t: 0, s: calm ? .001 : sec || 1.9 }; spin = 0; }
  var ease = function (t) { return t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; };

  /* ---------- the drone ---------- */
  var bird = { p: [0, 48, 0], yaw: 0, tilt: 0 };
  function flyBird(dt) {
    var t = clockT, want, face, e = eyeOf(cam), k = calm ? 1 : 1 - Math.exp(-dt * 1.9);
    if (sel) { var a = Math.atan2(e[0] - sel.x, e[2] - sel.z) - .50, r = Math.max(sel.w, sel.d) * .5 + 7, y = Math.max(4.5, sel.h * .78); want = [sel.x + Math.sin(a) * r + Math.sin(t * .7) * .5, y + Math.sin(t * 1.3) * .35, sel.z + Math.cos(a) * r + Math.cos(t * .6) * .5]; face = Math.atan2(sel.x - bird.p[0], sel.z - bird.p[2]); } else { want = [Math.sin(t * .16 + .6) * 21, 43 + Math.sin(t * .9) * .8, Math.cos(t * .16 + .6) * 21]; face = t * .16 + .6 + Math.PI / 2; }
    var dx = want[0] - bird.p[0], dy = want[1] - bird.p[1], dz = want[2] - bird.p[2], far = Math.sqrt(dx * dx + dz * dz); bird.p = [bird.p[0] + dx * k, bird.p[1] + (dy + (far > 25 ? 9 : 0)) * k, bird.p[2] + dz * k]; var turn = Math.atan2(Math.sin(face - bird.yaw), Math.cos(face - bird.yaw)); bird.yaw += turn * (calm ? 1 : 1 - Math.exp(-dt * 3.2)); bird.tilt += ((Math.min(.42, far * .012)) - bird.tilt) * Math.min(1, dt * 3);
  }

  /* ---------- words ---------- */
  var liveQ = D.quotes.filter(function (q) { var c = cardFor(q.id); return q.state !== 'won' && !(c && c.drop && done[q.id] === 'b'); }), count = function (f) { return list.filter(show[f]).length; }, worth = function (q) { var c = cardFor(q.id), n = c && c.price && done[q.id] === 'a' ? parseFloat(String((taps.price || {})[q.id] || '').replace(/[^0-9.]/g, '')) : 0; return n > 0 ? n : q.amount; };
  var clockOf = function (b) { var q = b.main, d = X.left(q), a = X.age(q); return b.state === 'won' ? 'Won. No work date yet' : d !== null ? d < 0 ? X.days(-d) + ' past the end date' : d === 0 ? 'Ends today' : X.days(d) + ' left' + (q.state === 'ready' ? ', not sent yet' : '') : a !== null ? 'Out ' + X.days(a) + ', no end date' : 'No end date'; };
  var ICON = { sun: 'M16 10a6 6 0 110 12 6 6 0 010-12M16 3v3M16 26v3M3 16h3M26 16h3M7 7l2 2M23 23l2 2M25 7l-2 2M9 23l-2 2', moon: 'M26 19A11 11 0 1113 6a9 9 0 0013 13z', next: 'M12 6l10 10-10 10', prev: 'M20 6L10 16l10 10', x: 'M8 8l16 16M24 8L8 24', phone: 'M8 4l5 6-3 4c2 4 4 6 8 8l4-3 6 5-3 5C13 30 3 17 4 7z', app: 'M5 5h9v9H5zM18 5h9v9h-9zM5 18h9v9H5zM18 18h9v9h-9z' }, icon = function (n) { return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICON[n] + '"/></svg>'; };
  function words() {
    var lateN = count('late'), head = sel ? '' : '<h1>' + X.many(liveQ.length, 'quote') + '.' + (lateN ? '<br><em>' + lateN + (lateN === 1 ? ' is late.' : ' are late.') + '</em>' : '') + '</h1>', names = { all: 'All', late: 'Late', soon: 'Ending', won: 'Won' };
    var chips = '<div class="chips" role="group" aria-label="Which buildings light up">' + ['all', 'late', 'soon', 'won'].map(function (f) { return '<button type="button" data-do="light" data-a="' + f + '" aria-pressed="' + (f === filter) + '">' + names[f] + ' <b>' + count(f) + '</b></button>'; }).join('') + '</div>', body;
    if (sel) {
      var b = sel, q = b.main, i = tour.indexOf(b), n = worth(q), tall = b.feet > 200, facts = [b.floors ? X.many(b.floors, 'floor') : 'Floors not on file', b.feet ? b.feet + ' ft' : 'height not on file'].join(', '), act = b.ask ? '<button type="button" class="go" data-do="decide" data-a="' + E(b.ask.id) + '">' + E(b.ask.ask) + '</button>' : q.hold ? '<p class="hold">' + E(q.hold) + '</p>' : q.tel ? '<a class="go" href="tel:+1' + q.tel + '">' + icon('phone') + E(q.call || 'Call ' + (q.telOf || 'the building')) + '</a>' : '<button type="button" class="go" data-do="nocall">' + icon('phone') + E(q.call || 'Call') + '</button>';
      body = '<section class="card" aria-live="polite"><div class="row"><h2>' + E(b.name) + '</h2><strong>' + E(X.usd(n)) + '</strong></div><p class="sub">' + E([b.place, q.who].filter(Boolean).join('. ')) + (b.q.length > 1 ? '. ' + b.q.length + ' quotes' : '') + '</p><p class="st ' + b.state + '"><i></i>' + E(clockOf(b)) + '</p><p class="' + (tall ? 'tall' : 'sub') + '">' + E(facts) + (tall ? '. Over the 200 ft ceiling, so inspection only' : '') + '</p><div class="acts">' + act + '<button type="button" class="rd" data-do="step" data-a="-1" aria-label="Fly to the one before">' + icon('prev') + '</button><button type="button" class="rd" data-do="step" data-a="1" aria-label="Fly to the next one">' + icon('next') + '</button></div></section>';
    } else body = '<section class="card home"><button type="button" class="go" data-do="tour">' + (lateN ? 'Fly to the late ones' : 'Fly through every quote') + '</button><p class="sub">Drag to look around. Tap any lit building.</p></section>';
    $('ui').innerHTML = '<header><a class="hb" href="../" aria-label="Open the app">' + icon('app') + '</a>' + (D.demo ? '<button type="button" class="pill" data-do="load">Demo city. Load mine</button>' : '<span class="pill quiet">' + (sel ? (tour.indexOf(sel) + 1) + ' of ' + tour.length : 'Nothing sends from here') + '</span>') + (sel ? '<button type="button" class="hb" data-do="out" aria-label="Back to the whole city">' + icon('x') + '</button>' : '<button type="button" class="hb" data-do="look" aria-label="' + (look ? 'Switch to dusk' : 'Switch to the white model') + '">' + icon(look ? 'moon' : 'sun') + '</button>') + '</header>' + head + '<div class="low">' + chips + body + '</div>';
  }
  var tagEls = {};
  function tags(VP) {
    var w = canvas.clientWidth, h = canvas.clientHeight, put = [], used = {}, floorY = $('ui').querySelector('.low').getBoundingClientRect().top - 8, headEl = $('ui').querySelector('h1'), headB = headEl ? headEl.getBoundingClientRect().bottom + 4 : 60, cand = [];
    if (sel) { if (sel.feet) cand.push({ id: 'ceil' + (sel.feet > 200), t: '200 ft', x: sel.x + Math.cos(cam.yaw) * (sel.w * .5 + 5), y: CEIL, z: sel.z - Math.sin(cam.yaw) * (sel.w * .5 + 5), c: sel.feet > 200 ? 'ceil bad' : 'ceil' }); }
    else if (filter !== 'all') list.filter(show[filter]).sort(function (a, b) { return worth(b.main) - worth(a.main); }).forEach(function (b) { cand.push({ id: 'b' + b.key, t: b.nick, s: X.short(worth(b.main)), x: b.x, y: b.h + 2.5, z: b.z, c: 'tag ' + b.state }); });
    else { areas.forEach(function (a) { cand.push({ id: 'a' + a.name, t: a.name, s: String(a.l.length), x: a.x, y: a.top + 5, z: a.z, c: 'area' }); }); }
    cand.forEach(function (c) { var x = VP[0] * c.x + VP[4] * c.y + VP[8] * c.z + VP[12], y = VP[1] * c.x + VP[5] * c.y + VP[9] * c.z + VP[13], k = VP[3] * c.x + VP[7] * c.y + VP[11] * c.z + VP[15]; if (k < 1) return; x = (x / k * .5 + .5) * w; y = (.5 - y / k * .5) * h; var el = tagEls[c.id]; if (!el) { el = tagEls[c.id] = document.createElement('div'); el.className = c.c; el.innerHTML = '<span>' + E(c.t) + (c.s ? ' <b>' + E(c.s) + '</b>' : '') + '</span>'; $('tags').appendChild(el); el.w = el.offsetWidth; el.h = el.offsetHeight; } var x0 = x; if (el.w + 16 < w) x = Math.max(el.w / 2 + 8, Math.min(w - el.w / 2 - 8, x)); if (Math.abs(x - x0) > el.w * .5 + 8) return; var r = [x - el.w / 2, y - el.h, x + el.w / 2, y]; if (r[1] < headB || r[3] > floorY || put.some(function (p) { return r[0] < p[2] + 6 && r[2] > p[0] - 6 && r[1] < p[3] + 4 && r[3] > p[1] - 4; })) return; put.push(r); used[c.id] = 1; el.style.transform = 'translate(' + r[0].toFixed(1) + 'px,' + r[1].toFixed(1) + 'px)'; });
    Object.keys(tagEls).forEach(function (k) { var there = cand.some(function (c) { return c.id === k; }); if (!there) { tagEls[k].remove(); delete tagEls[k]; } else tagEls[k].style.opacity = used[k] && (intro < 0 || intro > 2.4) ? 1 : 0; });
  }

  /* ---------- choosing ---------- */
  function sorted(f) { return list.filter(show[f]).sort(function (a, b) { var x = X.left(a.main), y = X.left(b.main); return f === 'late' || f === 'soon' ? x - y : worth(b.main) - worth(a.main); }); }
  function pick(b, sec) { sel = b; if (tour.indexOf(b) < 0) tour = sorted(show[filter](b) ? filter : 'all'); flyTo(shotOf(b), sec || 2.1); dirty = true; words(); }
  function light(f) { filter = f; tour = sorted(f); dirty = true; if (sel && !show[f](sel)) { sel = null; flyTo(home(), 1.8); } words(); }
  function toast(t) { var x = $('toast'); x.textContent = t; x.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { x.hidden = true; }, 3400); }
  var DO = {
    light: function (a) { if (!count(a)) return toast(a === 'late' ? 'Nothing is late.' : a === 'soon' ? 'Nothing is ending soon.' : 'Nothing won is waiting on a date.'); if (sel) { sel = null; flyTo(home(), 1.8); } light(a); }, tour: function () { var f = count('late') ? 'late' : 'all'; filter = f; tour = sorted(f); if (tour[0]) pick(tour[0], 2.8); }, step: function (a) { if (tour.length < 2) return toast('That’s the only one here.'); pick(tour[(tour.indexOf(sel) + +a + tour.length) % tour.length], 2.4); }, out: function () { sel = null; flyTo(home(), 2); dirty = true; words(); },
    look: function () { look = look ? 0 : 1; X.put('look', look ? 'light' : 'dark'); document.documentElement.setAttribute('data-look', look ? 'light' : 'dark'); dirty = true; gfx.dirty(); words(); }, nocall: function () { toast(D.demo ? 'That’s a made-up building, so there’s no number.' : 'No phone number on file.'); },
    decide: function (id) { var c = cardFor(id); taps.tab = 'Needs you'; taps.who = c.owner; taps.open = taps.open || {}; taps.open[c.owner] = id; X.put(D.demo ? 'taps-demo' : 'taps', taps); location.href = '../'; }, load: function () { $('file').value = ''; $('file').click(); }
  };
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-do]'); if (t && DO[t.getAttribute('data-do')]) DO[t.getAttribute('data-do')](t.getAttribute('data-a')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sel) DO.out(); else if (sel && e.key === 'ArrowRight') DO.step(1); else if (sel && e.key === 'ArrowLeft') DO.step(-1); });
  $('file').addEventListener('change', function () { var f = this.files && this.files[0]; if (!f) return; if (f.size > 2e6) return toast('That file is too big to be the right one.'); var r = new FileReader(); r.onload = function () { var d = null; try { d = X.clean(JSON.parse(r.result)); } catch (e) { d = null; } if (!d) return toast('That isn’t an IAI Home file. Nothing changed.'); if (X.put('data', JSON.parse(r.result))) location.reload(); else toast('This phone isn’t letting the app save. Turn off Private Browsing.'); }; r.readAsText(f); });

  /* ---------- fingers ---------- */
  var ptr = {}, start = null, pinch = 0;
  canvas.addEventListener('pointerdown', function (e) { ptr[e.pointerId] = [e.clientX, e.clientY]; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* not a real pointer */ } var n = Object.keys(ptr).length; start = n === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), far: 0 } : null; pinch = 0; spin = 0; touched = clockT; });
  canvas.addEventListener('pointermove', function (e) { var p = ptr[e.pointerId]; if (!p) return; var k = Object.keys(ptr), dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr[e.pointerId] = [e.clientX, e.clientY]; touched = clockT; if (k.length === 1) { if (start) start.far = Math.max(start.far, Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y)); if (!start || start.far > 7) { goal = null; cam.yaw -= dx * .0062; spin = -dx * .0062 * 60; cam.pitch = Math.max(.045, Math.min(1.25, cam.pitch + dy * .0045)); } } else { var a = ptr[k[0]], b = ptr[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { goal = null; cam.dist = Math.max(22, Math.min(reach * 3 + 140, cam.dist * pinch / d)); } pinch = d; } });
  function lift(e) { var s = start; delete ptr[e.pointerId]; pinch = 0; start = null; if (s && e.type === 'pointerup' && s.far <= 7 && performance.now() - s.t < 450) tap(e.clientX, e.clientY); else if (calm) spin = 0; }
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('wheel', function (e) { e.preventDefault(); goal = null; touched = clockT; cam.dist = Math.max(22, Math.min(reach * 3 + 140, cam.dist * Math.exp(e.deltaY * .001))); }, { passive: false });
  function tap(px, py) {
    if (!lastVP) return; var w = canvas.clientWidth, h = canvas.clientHeight, best = null; list.forEach(function (b) { if (b.dim < .3) return; var lo = [1e9, 1e9], hi = [-1e9, -1e9], z = 0; for (var i = 0; i < 8; i++) { var p = [b.x + (i & 1 ? .5 : -.5) * b.w, i & 2 ? b.h : 0, b.z + (i & 4 ? .5 : -.5) * b.d], x = lastVP[0] * p[0] + lastVP[4] * p[1] + lastVP[8] * p[2] + lastVP[12], y = lastVP[1] * p[0] + lastVP[5] * p[1] + lastVP[9] * p[2] + lastVP[13], k = lastVP[3] * p[0] + lastVP[7] * p[1] + lastVP[11] * p[2] + lastVP[15]; if (k < 1) return; x = (x / k * .5 + .5) * w; y = (.5 - y / k * .5) * h; lo = [Math.min(lo[0], x), Math.min(lo[1], y)]; hi = [Math.max(hi[0], x), Math.max(hi[1], y)]; z += k; } var pad = Math.max(4, (40 - (hi[0] - lo[0])) / 2), dx = Math.max(lo[0] - px, 0, px - hi[0]), dy = Math.max(lo[1] - py, 0, py - hi[1]); if (dx <= pad && dy <= pad) { var s = (dx + dy) * 30 + z / 8; if (!best || s < best.s) best = { s: s, b: b }; } }); if (best && best.b !== sel) pick(best.b);
  }

  /* ---------- the loop ---------- */
  var intro = calm ? -1 : 0, dirty = true, last = 0, quality = 1, slow = 0, frames = 0, lastVP = null, hold = false;
  function fit() { var d = Math.min(window.devicePixelRatio || 1, 2) * quality; gfx.size(Math.max(2, Math.round(canvas.clientWidth * d)), Math.max(2, Math.round(canvas.clientHeight * d))); }
  function step(dt) {
    clockT += dt; if (intro >= 0) { intro += dt; dirty = true; if (intro > 5.4) { intro = -1; gfx.dirty(); } }
    if (goal) { goal.t += dt / goal.s; var t = Math.min(1, goal.t), k = ease(t), a = goal.a, b = goal.b, span = Math.hypot(a.x - b.x, a.z - b.z); ['yaw', 'pitch', 'dist', 'x', 'y', 'z'].forEach(function (p) { cam[p] = a[p] + (b[p] - a[p]) * k; }); var arc = Math.sin(Math.PI * k); cam.dist += arc * Math.min(46, span * .34); cam.pitch += arc * Math.min(.26, span * .0026); if (t >= 1) goal = null; touched = clockT; }
    else { if (Math.abs(spin) > .002 && !Object.keys(ptr).length) { cam.yaw += spin * dt; spin *= Math.exp(-dt * 3); } else if (!calm && !Object.keys(ptr).length && clockT - touched > 2.2) cam.yaw += Math.sin((clockT - touched - 2.2) * .13) * .016 * dt * Math.min(1, (clockT - touched - 2.2) * .5); }
    list.forEach(function (b) { var w = sel ? sel === b ? 1 : show[filter](b) ? .62 : .10 : show[filter](b) ? 1 : 0, d = b.dim == null ? w : b.dim, n = calm ? w : d + (w - d) * Math.min(1, dt * 4.5); if (Math.abs(n - w) < .004) n = w; if (n !== b.dim) { b.dim = n; dirty = true; } }); close += ((sel ? 1 : 0) - close) * Math.min(1, calm ? 1 : dt * 1.6); flyBird(dt);
  }
  function paint() {
    var s = { look: look, time: clockT % 900, intro: intro, eye: eyeOf(cam), at: [cam.x, cam.y, cam.z], fov: .92, shift: sel ? -.30 : -.16, lot: LOT, rad: reach, pool: [7.2, 14.5, FAR - 34], close: close, drone: null, spot: null }, near = Math.hypot(s.eye[0] - bird.p[0], s.eye[1] - bird.p[1], s.eye[2] - bird.p[2]);
    s.shift = -.16 - .14 * close; s.drone = { p: bird.p, yaw: bird.yaw, tilt: bird.tilt, size: Math.max(5.2, near * .036) }; if (sel && close > .03) { var t = [sel.x, sel.h * .52, sel.z], v = [t[0] - bird.p[0], t[1] - bird.p[1], t[2] - bird.p[2]], l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), d = CityGL.norm(v); s.spot = { p: [bird.p[0] + d[0] * .9, bird.p[1] - .7, bird.p[2] + d[2] * .9], d: d, k: 1.35 * close * Math.max(0, 1 - Math.max(0, l - 40) / 30), len: Math.max(4, l - Math.max(sel.w, sel.d) * .38) }; if (l > 60) s.spot = null; }
    if (dirty) { buildBoxes(); dirty = false; } buildLights(s); lastVP = gfx.frame(s); if (lastVP) tags(lastVP);
  }
  function loop(now) {
    if (hold) return; requestAnimationFrame(loop); if (document.hidden) { last = 0; return; } var idle = !goal && intro < 0 && !Object.keys(ptr).length && Math.abs(spin) < .01; if (idle && last && now - last < 30) return; var dt = last ? Math.min(.06, (now - last) / 1000) : .016; last = now; fit(); step(dt); paint();
    /* if this phone struggles, draw fewer dots rather than fewer frames */
    if (!idle) { frames++; slow += dt; if (frames >= 24) { if (slow / frames > .027 && quality > .5) { quality = Math.max(.5, quality - .14); } frames = 0; slow = 0; } }
  }
  window.addEventListener('resize', function () { fit(); }); canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); hold = true; }); canvas.addEventListener('webglcontextrestored', function () { location.reload(); }); window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
  tour = sorted('all'); words(); fit();
  /* Draw once and look. If nothing came out, try a simpler picture before giving up. */
  paint(); while (!gfx.drew()) { if (!gfx.simpler()) { hold = true; sorry(); return; } paint(); }
  /* For the tests and still pictures: stop the clock and ask for one exact moment. */
  window.IAICity = { plain: gfx.plain, buildings: list, cam: function () { return cam; }, spot: function (b) { var p = [b.x, b.h * .6, b.z], v = lastVP, k = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return [((v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / k * .5 + .5) * canvas.clientWidth, (.5 - (v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / k * .5) * canvas.clientHeight]; }, go: function (b) { pick(b, 2.8); }, tick: function (dt) { hold = true; step(dt); fit(); paint(); }, start: function (o) { hold = true; clockT = 0; touched = -9; intro = 0; quality = 1; look = o.look || 0; Object.assign(cam, home()); goal = null; bird.p = [0, 48, 0]; dirty = true; words(); }, still: function (o) { hold = true; if (o.quality) quality = o.quality; if (o.look != null) { look = o.look; document.documentElement.setAttribute('data-look', look ? 'light' : 'dark'); gfx.dirty(); } if (o.intro != null) intro = o.intro; if (o.filter) light(o.filter); if (o.pick != null) { var b = list.filter(function (x) { return x.q.some(function (q) { return q.id === o.pick; }); })[0]; if (b) pick(b); } var was = calm; calm = true; if (goal) goal.s = .001; for (var i = 0; i < 40; i++) step(.05); calm = was; if (o.cam) Object.assign(cam, o.cam); if (o.intro != null) intro = o.intro; dirty = true; words(); fit(); paint(); return { cam: cam, intro: intro, w: canvas.width, h: canvas.height, error: gfx.gl.getError(), samples: gfx.samples }; } };
  requestAnimationFrame(loop);
})();
