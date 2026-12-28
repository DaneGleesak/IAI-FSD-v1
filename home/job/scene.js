/* Turns floors, feet and bridges into boxes for the renderer. One unit is ten feet.
   Heights and floor counts come from the record. The footprint is a sketch, not a survey.
   Every part carries a zone, so the page can light up one part of the job at a time. */
var IAIScene = (function () {
  'use strict';
  var DARK = [.030, .034, .044], SLAB = [.060, .062, .072], RAIL = [.16, .20, .25], WOOD = [.30, .155, .075], BRONZE = [.105, .080, .072];
  function part(z, x0, x1, y0, y1, z0, z1, k, c, more) { return Object.assign({ z: z, x: (x0 + x1) / 2, y: y0, d: (z0 + z1) / 2, s: [x1 - x0, y1 - y0, z1 - z0], k: k, c: c || [0, 0, 0], a: 0, fh: 1, seed: 11, lit: 0 }, more); }
  /* A tower with one corner cut away for balconies. side is which way that corner faces: 1 right, -1 left. */
  function tower(o, x, w, d, h, floors, side, seed) {
    var fh = h / floors, n = 2.0, xl = x - w / 2, xr = x + w / 2, zf = d / 2, zb = -d / 2, top = h - fh, i, a, b, glass = { fh: fh, seed: seed, lit: .34 };
    a = side > 0 ? [xl, xr - n] : [xl + n, xr]; b = side > 0 ? [xr - n, xr] : [xl, xl + n];
    o.push(part('glass', a[0], a[1], 0, top, zb, zf, 1, null, glass), part('glass', b[0], b[1], 0, top, zb, zf - n, 1, null, glass));
    o.push(part('glass', xl + .7, xr - .7, top, h - .10, zb + .7, zf - .7, 1, null, { fh: fh, seed: seed + 2, lit: .5 }), part('frame', xl - .15, xr + .15, h - .16, h + .10, zb - .15, zf + .15, 7, DARK), part('frame', xl - .05, xr + .05, top - .10, top + .08, zb - .05, zf + .05, 7, DARK), part('frame', x - 1.6, x + 1.4, h + .10, h + .62, -1.5, 1.6, 7, DARK));
    /* dark metal frames, two floors tall, with the uprights shifted from one pair of floors to the next */
    for (i = 0; i * 2 < floors - 1; i++) {
      var y0 = i * 2 * fh, y1 = Math.min(top, y0 + 2 * fh), off = i % 2 * .5, st = 1.06, p, t = .055;
      o.push(part('frame', a[0] - t, a[1] + (side > 0 ? 0 : t), y0 - .05, y0 + .05, zf - .02, zf + .10, 7, DARK), part('frame', xr - .02, xr + .10, y0 - .05, y0 + .05, zb, side > 0 ? zf - n : zf, 7, DARK), part('frame', xl - .10, xl + .02, y0 - .05, y0 + .05, zb, side > 0 ? zf : zf - n, 7, DARK), part('frame', xl, xr, y0 - .05, y0 + .05, zb - .10, zb + .02, 7, DARK));
      for (p = a[0] + off * st; p <= a[1] + .01; p += st) o.push(part('frame', p - t, p + t, y0, y1, zf - .02, zf + .10, 7, DARK), part('frame', p - t, p + t, y0, y1, zb - .10, zb + .02, 7, DARK));
      for (p = zb + off * st; p <= zf + .01; p += st) { if (p <= (side > 0 ? zf - n : zf) + .01) o.push(part('frame', xr - .02, xr + .10, y0, y1, p - t, p + t, 7, DARK)); if (p <= (side > 0 ? zf : zf - n) + .01) o.push(part('frame', xl - .10, xl + .02, y0, y1, p - t, p + t, 7, DARK)); }
    }
    for (i = 2; i < floors - 1; i++) {
      var y = i * fh, r0 = side > 0 ? b[0] : b[0] - .22, r1 = side > 0 ? b[1] + .22 : b[1]; o.push(part('balcony', r0, r1, y - .09, y + .05, zf - n, zf + .22, 7, SLAB));
      o.push(part('balcony', r0, r1, y + .05, y + .40, zf + .15, zf + .21, 6, RAIL), side > 0 ? part('balcony', r1 - .06, r1, y + .05, y + .40, zf - n, zf + .21, 6, RAIL) : part('balcony', r0, r0 + .06, y + .05, y + .40, zf - n, zf + .21, 6, RAIL));
    }
  }
  function build(j) {
    var o = [], T = j.towers, a = T[0], b = T[1], fhA = (a.feet ? a.feet / 10 : a.floors * .95) / a.floors, hA = fhA * a.floors, hB = 0, w = 8.6, d = 8.4, gap = 4.2, box;
    if (b) {
      hB = b.feet ? b.feet / 10 : fhA * b.floors; var xa = gap / 2 + w / 2, xb = -xa;
      tower(o, xa, w, d, hA, a.floors, 1, 11); tower(o, xb, w, d, hB, b.floors, -1, 11);
      for (var i = 0; i < Math.min(3, j.bridges || 0); i++) { var f = Math.round(b.floors * (i ? .74 : .40)), y0 = f * fhA, y1 = y0 + 2 * fhA; o.push(part('bridge', -gap / 2 - .5, gap / 2 + .5, y0, y1, -1.9, 2.7, 1, null, { fh: fhA, seed: 17 + i, lit: .42 }), part('bridge', -gap / 2 - .7, gap / 2 + .7, y1 - .02, y1 + .20, -2.1, 2.9, 7, BRONZE), part('bridge', -gap / 2 - .7, gap / 2 + .7, y0 - .20, y0 + .02, -2.1, 2.9, 7, BRONZE)); for (var p = -gap / 2 - .4; p < gap / 2 + .5; p += .86) o.push(part('bridge', p - .06, p + .06, y0, y1, 2.66, 2.80, 7, BRONZE)); o.push(part('bridge', -gap / 2 - .4, gap / 2 + .4, y1 + .20, y1 + .55, 2.7, 2.76, 6, RAIL)); }
      box = { left: xb - w / 2, high: gap / 2, right: xa + w / 2, half: d / 2 };
    } else { tower(o, 0, w, d, hA, a.floors, 1, 11); box = { left: -w / 2, high: -w / 2, right: w / 2, half: d / 2 }; }
    /* the ground floor: lobby glass under a wood-look band */
    var l = box.left - .8, r = box.right + .8; o.push(part('lobby', l, r, 0, 1.45, -box.half - .3, box.half + 1.1, 1, null, { fh: 1.45, seed: 23, lit: .95 }), part('lobby', l - .1, r + .1, 1.42, 1.86, -box.half - .4, box.half + 1.25, 7, WOOD)); for (var q = l + .3; q < r; q += 2.1) o.push(part('lobby', q - .12, q + .12, 0, 1.45, box.half + 1.05, box.half + 1.22, 7, WOOD));
    return { parts: o, top: hA, low: hB || hA, box: box, solids: (b ? [[xa, 0, 0, w, hA, d], [xb, 0, 0, w, hB, d]] : [[0, 0, 0, w, hA, d]]).concat([[0, 0, .4, r - l, 1.6, d + 1.4]]) };
  }
  /* st: { acc: rgb, power, lit, dim, zone (or null), flag } */
  function pack(o, m, st, at) {
    m.parts.forEach(function (p) { var on = !st.zone || p.z === st.zone, frame = p.z === 'frame', hot = st.zone && on, k = on ? 1 : frame ? .34 : .16, c = p.k === 1 ? st.acc : hot ? st.acc.map(function (v, i) { return p.c[i] * .4 + v * .6; }) : p.c, a = p.k === 1 ? st.power * (hot ? 1.2 : 1) : hot ? .55 : p.a; o.push(at[0] + p.x, p.y, at[1] + p.d, p.s[0], p.s[1], p.s[2], p.fh, p.seed, p.k, p.k === 1 ? Math.min(1, p.lit * st.lit * (hot ? 1.8 : 1)) : 0, c[0], c[1], c[2], a, k * st.dim, 2, 0, 0); });
  }
  return { build: build, pack: pack };
})();
