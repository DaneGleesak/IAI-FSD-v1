/* The map: one hub in the middle, up to six circles around it. Tap a circle and it moves to the middle.
   Moving dots only run toward something that is late or waiting. */
var IAIMap = (function () {
  'use strict';
  var calm = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches; };
  function places(n, W, tight) {
    var small = W < 350, d = small ? 86 : 98, hub = small ? 112 : 126, B = tight ? 134 : n > 2 ? 148 : 140, a = [], i, most = 0;
    for (i = 0; i < n; i++) { a.push((-90 + i * 360 / n) * Math.PI / 180); most = Math.max(most, Math.abs(Math.cos(a[i]))); }
    var A = most > .05 ? (W / 2 - d / 2 - 9) / most : 0, H = B * 2 + d + 14;
    return { d: d, hub: hub, W: W, H: H, x: W / 2, y: H / 2, at: a.map(function (t) { return [W / 2 + Math.cos(t) * A, H / 2 + Math.sin(t) * B]; }) };
  }
  function html(hub, kids, esc, icon, tight) {
    var W = Math.min(520, document.documentElement.clientWidth), l = kids.slice(0, 6), p = places(l.length, W, tight), still = calm(), box = function (x, y, d) { return 'left:' + (x - d / 2).toFixed(1) + 'px;top:' + (y - d / 2).toFixed(1) + 'px;width:' + d + 'px;height:' + d + 'px'; };
    var lines = l.map(function (k, i) {
      var q = p.at[i], dx = q[0] - p.x, dy = q[1] - p.y, len = Math.sqrt(dx * dx + dy * dy) || 1, s = [p.x + dx / len * p.hub / 2, p.y + dy / len * p.hub / 2], e = [q[0] - dx / len * p.d / 2, q[1] - dy / len * p.d / 2], bend = 7, m = [(s[0] + e[0]) / 2 - dy / len * bend, (s[1] + e[1]) / 2 + dx / len * bend], path = 'M' + s[0].toFixed(1) + ' ' + s[1].toFixed(1) + 'Q' + m[0].toFixed(1) + ' ' + m[1].toFixed(1) + ' ' + e[0].toFixed(1) + ' ' + e[1].toFixed(1);
      return '<g class="k-' + k.k + '"><path d="' + path + '"/><circle cx="' + s[0].toFixed(1) + '" cy="' + s[1].toFixed(1) + '" r="4.5"/><circle cx="' + e[0].toFixed(1) + '" cy="' + e[1].toFixed(1) + '" r="4.5"/>' + (k.hot && !still ? '<circle class="run" r="4"><animateMotion dur="2.2s" begin="-' + (i * .35).toFixed(2) + 's" repeatCount="indefinite" path="' + path + '"/></circle>' : '') + '</g>';
    }).join('');
    return '<div class="map" style="height:' + p.H + 'px;width:' + W + 'px;margin-left:calc(50% - ' + W / 2 + 'px)"><svg viewBox="0 0 ' + W + ' ' + p.H + '" aria-hidden="true">' + lines + '</svg>' +
      l.map(function (k, i) { return '<button type="button" class="nd k-' + k.k + (k.act === 'bcard' || k.act === 'jump' ? ' rec' : '') + '"' + (k.act === 'facet' ? ' aria-pressed="' + !!k.on + '"' : '') + ' style="' + box(p.at[i][0], p.at[i][1], p.d) + '" data-do="' + k.act + '" data-a="' + esc(k.arg) + '" aria-label="' + esc(k.name + (k.big ? ', ' + k.big : '') + (k.late ? ', ' + k.late + ' late' : '')) + '">' + (k.icon ? icon(k.icon) : '') + (k.big && !k.icon ? '<em class="num">' + esc(k.big) + '</em>' : '') + '<span>' + esc(k.nick || k.name) + '</span>' + (k.icon && k.big ? '<small class="num">' + esc(k.big) + '</small>' : '') + (k.late ? '<i class="num">' + k.late + '</i>' : '') + '</button>'; }).join('') +
      (hub.pic ? '<' + (hub.href ? 'a href="' + hub.href + '"' : 'div') + ' class="nd hub pic k-' + hub.k + '" style="' + box(p.x, p.y, p.hub) + '">' + hub.pic + '</' + (hub.href ? 'a' : 'div') + '>' :
        '<button type="button" class="nd hub k-' + hub.k + '" style="' + box(p.x, p.y, p.hub) + '" data-do="up" aria-label="' + esc(hub.name) + ', tap to go back">' + (hub.icon ? icon(hub.icon) : '') + '<span>' + esc(hub.nick || hub.name) + '</span><small>‹ Back</small></button>') + '</div>';
  }
  /* from: where the tapped circle was on screen. It glides to the middle and its own circles open out from there. */
  function fly(root, from) {
    var m = root.querySelector('.map'); if (!m || calm() || !m.animate) return;
    var hub = m.querySelector('.hub'), h = hub.getBoundingClientRect(), cx = h.left + h.width / 2, cy = h.top + h.height / 2, ease = 'cubic-bezier(.2,.85,.25,1)';
    if (from) hub.animate([{ transform: 'translate(' + (from.left + from.width / 2 - cx) + 'px,' + (from.top + from.height / 2 - cy) + 'px) scale(' + (from.width / h.width) + ')' }, { transform: 'none' }], { duration: 420, easing: ease });
    else hub.animate([{ transform: 'scale(.72)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: ease });
    Array.prototype.forEach.call(m.querySelectorAll('.nd:not(.hub)'), function (n, i) { var r = n.getBoundingClientRect(); n.animate([{ transform: 'translate(' + (cx - r.left - r.width / 2) + 'px,' + (cy - r.top - r.height / 2) + 'px) scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 440, delay: 60 + i * 35, easing: ease, fill: 'backwards' }); });
    m.querySelector('svg').animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: 620 });
  }
  return { html: html, fly: fly, places: places };
})();
