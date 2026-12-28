/* IAI Home: what needs an owner, and which quotes to save or push. Taps and notes are kept on this phone only.
   The only request this page makes is for its own version.json, so the phone knows when a new build is ready. */
(function () {
  'use strict';
  var BUILD = 1, K = 'iai-home-v1', $ = function (i) { return document.getElementById(i); }, app = $('app'), toastTimer = 0, blocked = false;
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var S = function (t, n) { return typeof t === 'string' ? t.slice(0, n || 240) : ''; }, N = function (n) { return typeof n === 'number' && isFinite(n) && n > 0 ? Math.round(n) : 0; }, L = function (l, n) { return Array.isArray(l) ? l.slice(0, n) : []; };
  var get = function (k) { try { return JSON.parse(localStorage.getItem(K + '-' + k)); } catch (e) { return null; } }, put = function (k, v) { try { if (v == null) localStorage.removeItem(K + '-' + k); else localStorage.setItem(K + '-' + k, JSON.stringify(v)); } catch (e) { blocked = true; } };

  /* A loaded file is only ever read as plain text and numbers. */
  function clean(d) {
    if (!d || d.kind !== 'iai-home' || !Array.isArray(d.cards) || !Array.isArray(d.clocks)) return null;
    var owners = L(d.owners, 3).map(function (o) { return S(o, 14); }).filter(Boolean); if (!owners.length) return null;
    var b = d.band || {}, u = d.undated || {};
    return { demo: d.demo === true, as_of: S(d.as_of, 40), owners: owners, band: { open: S(b.open, 8), won: S(b.won, 8), collected: S(b.collected, 8) }, undated: { count: N(u.count), total: S(u.total, 14) },
      cards: L(d.cards, 200).map(function (c) { return { id: S(c.id, 40), owner: S(c.owner, 14), name: S(c.name, 60), place: S(c.place, 40), short: S(c.short, 24), floors: Math.min(60, N(c.floors)), feet: Math.min(1500, N(c.feet)), ask: S(c.ask, 60), why: S(c.why, 300), a: S(c.a, 28), b: S(c.b, 28), da: S(c.da, 140), db: S(c.db, 140), price: c.price === true, drop: c.drop === true, later: c.later === true, join: S(c.join, 20), bars: L(c.bars, 8).map(function (x) { return [S(x[0], 20), N(x[1])]; }), choices: L(c.choices, 3).map(function (x) { return [S(x[0], 12), S(x[1], 12), S(x[2], 16), S(x[3], 16)]; }) }; }).filter(function (c) { return c.id && c.name && owners.indexOf(c.owner) >= 0; }),
      clocks: L(d.clocks, 12).map(function (c) { return { id: S(c.id, 40), nick: S(c.nick, 12), name: S(c.name, 60), floors: Math.min(60, N(c.floors)) || 5, ends: /^\d{4}-\d\d-\d\d$/.test(c.ends) ? c.ends : '', days: typeof c.days === 'number' ? Math.round(c.days) : null, amount: S(c.amount, 24), text: S(c.text, 220), after: S(c.after, 220), call: S(c.call, 28), tel: S(c.tel, 20).replace(/\D/g, ''), first: S(c.first, 40) }; }).filter(function (c) { return c.id && c.name && (c.ends || c.days !== null); }) };
  }
  var D = clean(get('data')) || clean(DEMO), st, notes = L(get('notes'), 200), sheet = null;
  function fresh() { st = Object.assign({ who: D.owners[0], open: {}, done: {}, pick: {}, price: {}, sel: '', last: null, note: '' }, get(D.demo ? 'taps-demo' : 'taps') || {}); if (D.owners.indexOf(st.who) < 0) st.who = D.owners[0]; }
  function save() { put(D.demo ? 'taps-demo' : 'taps', st); }
  fresh();

  var day = function (t) { return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()); };
  function left(c) { if (!c.ends) return c.days; var p = c.ends.split('-'); return Math.round((Date.UTC(+p[0], p[1] - 1, +p[2]) - day(new Date())) / 864e5); }
  var mine = function (who) { return D.cards.filter(function (c) { return c.owner === who && !st.done[c.id]; }); };
  var cardOf = function (id) { return D.cards.filter(function (c) { return c.id === id; })[0]; };
  function now() { var l = mine(st.who); return l.filter(function (c) { return c.id === st.open[st.who]; })[0] || l[0]; }
  var priceOf = function (id) { var n = parseFloat(String(st.price[id] || '').replace(/[^0-9.]/g, '')); return n > 0 ? n : 0; };

  /* ---------- drawings ---------- */
  function win(x, y, w, h, rows, cols, keep) { var d = '', gx = w / cols, gy = h / rows, ww = (gx * .6).toFixed(1), wh = (gy * .56).toFixed(1); for (var r = 0; r < rows; r++) if (keep(r)) for (var c = 0; c < cols; c++) d += 'M' + (x + c * gx + gx * .2).toFixed(1) + ' ' + (y + h - (r + 1) * gy + gy * .22).toFixed(1) + 'h' + ww + 'v' + wh + 'h-' + ww + 'z'; return d; }
  function tower(c) {
    var G = 178, w = 116, x = 118, k = c.feet ? 150 / Math.max(c.feet * 1.02, 232) : 0, H = c.feet ? c.feet * k : Math.min(140, c.floors * 10), y = G - H, cy = G - 200 * k, over = function (r) { return c.feet > 200 && (r + .5) / c.floors * c.feet > 200; }, cut = Math.max(0, Math.min(66, Math.min(y, c.feet ? cy - 14 : y) - 24));
    return '<svg viewBox="0 ' + cut + ' 358 ' + (196 - cut) + '" role="img" aria-label="' + E(c.name + ', drawn from the record: ' + c.floors + ' floors, ' + (c.feet ? c.feet + ' feet, against a 200 foot ceiling' : 'height not on file')) + '"><path d="M0 178H358V196H0z" fill="#dbe2ec"/><path d="M' + (x + w) + ' ' + y + 'l10 6V' + G + 'h-10z" fill="#d0d9e6" stroke="#9fadc1"/><path d="M' + x + ' ' + y + 'h' + w + 'V' + G + 'h-' + w + 'z" fill="#fdfefe" stroke="#9fadc1" stroke-width="1.5"/><path d="' + win(x + 4, y + 3, w - 8, H - 5, c.floors, 8, function (r) { return !over(r); }) + '" fill="#0a5fee"/><path d="' + win(x + 4, y + 3, w - 8, H - 5, c.floors, 8, over) + '" fill="#c81e1e"/>' +
      (c.feet ? '<path d="M0 ' + cy + 'H358" fill="none" stroke="#c81e1e" stroke-width="2" stroke-dasharray="6 5"/><text x="12" y="' + (cy - 7) + '" font-size="13" font-weight="700" fill="#c81e1e">200 ft ceiling</text>' : '') +
      '<path d="M106 ' + y + 'V' + G + 'M101 ' + y + 'h10M101 ' + G + 'h10' + (c.feet ? 'M255 ' + y + 'V' + G + 'M250 ' + y + 'h10M250 ' + G + 'h10' : '') + '" fill="none" stroke="#0b1424" stroke-width="1.3"/><text x="98" y="150" text-anchor="end" font-size="22" font-weight="700" fill="#0b1424">' + c.floors + '</text><text x="98" y="167" text-anchor="end" font-size="13" fill="#4a556d">floors</text><text x="264" y="150" font-size="22" font-weight="700" fill="' + (c.feet > 200 ? '#c81e1e' : '#0b1424') + '">' + (c.feet || '?') + '</text><text x="264" y="167" font-size="13" fill="#4a556d">' + (c.feet ? 'feet' : 'ft unknown') + '</text></svg>';
  }
  function join(n) { var a = '', b = ''; for (var i = 0; i < 6; i++) { var y = 24 + i * 24; a += '<path d="M112 ' + y + 'C190 ' + y + ' 170 85 232 85" fill="none" stroke="#0a5fee" stroke-width="2"/>'; b += '<path d="M20 ' + (y - 9) + 'h92v18H20z" fill="#fdfefe" stroke="#9fadc1"/><text x="66" y="' + (y + 4) + '" text-anchor="middle" font-size="12" fill="#4a556d">won row ' + (i + 1) + '</text>'; } return '<svg viewBox="0 0 358 170" role="img" aria-label="Six won rows point at one paid invoice">' + a + b + '<path d="M232 50h106v70H232z" fill="#0a5fee"/><text x="285" y="81" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">' + E(n) + '</text><text x="285" y="101" text-anchor="middle" font-size="13" font-weight="600" fill="#fff">1 invoice, paid</text></svg>'; }
  var ICON = { Home: 'M4 14L16 4l12 10v14h-8v-8h-8v8H4z', Browse: 'M4 28V12h8v16M12 28V5h9v23M21 28V15h7v13M2 28h28M15 10h3M15 15h3M15 20h3', Scan: 'M4 10V5h6M22 5h6v5M28 22v5h-6M10 27H4v-5M11 23V11h10v12zM14 15h4M14 19h4', Money: 'M3 8h26v16H3zM16 12a4 4 0 100 8 4 4 0 000-8M7 12v.1M25 20v.1', Agents: 'M16 4v4M9 8h14a3 3 0 013 3v10a3 3 0 01-3 3H9a3 3 0 01-3-3V11a3 3 0 013-3zM12 15v.1M20 15v.1M12 20h8M3 14v4M29 14v4M11 24v4M21 24v4', phone: 'M8 4l5 6-3 4c2 4 4 6 8 8l4-3 6 5-3 5C13 30 3 17 4 7z', mic: 'M16 4a4 4 0 014 4v7a4 4 0 01-8 0V8a4 4 0 014-4zM7 15a9 9 0 0018 0M16 24v5M11 29h10' };
  var icon = function (n) { return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICON[n] + '"/></svg>'; };
  var B = function (t, act, arg, cls, more) { return '<button type="button" class="btn ' + (cls || '') + '" data-do="' + act + '" data-a="' + E(arg || '') + '"' + (more || '') + '>' + t + '</button>'; };

  /* ---------- the screen ---------- */
  function cardHtml(c) {
    var art = c.floors ? tower(c) : c.bars.length ? '<div class="bars">' + c.bars.map(function (b) { return '<div><span>' + E(b[0]) + '</span><i><i style="width:' + Math.max(2, b[1] / Math.max.apply(null, c.bars.map(function (z) { return z[1]; })) * 100) + '%"></i></i><b class="num">$' + b[1].toLocaleString('en-US') + '</b></div>'; }).join('') + '</div>' : c.join ? join(c.join) : '';
    var need = c.price ? !priceOf(c.id) : c.choices.some(function (q) { return !st.pick[c.id + ':' + q[0]]; });
    return '<section class="card">' + art + '<div class="in"><div class="top"><b>' + E(c.name) + '</b><span class="soft">' + E(c.place) + '</span></div><h2>' + E(c.ask) + '</h2><p>' + E(c.why) + '</p>' +
      c.choices.map(function (q) { var k = c.id + ':' + q[0]; return '<div class="pick"><span>' + E(q[1]) + '</span>' + ['a', 'b'].map(function (z, i) { return '<button type="button" data-do="pick" data-a="' + E(k + '|' + z) + '" aria-pressed="' + (st.pick[k] === z) + '">' + E(q[2 + i]) + '</button>'; }).join('') + '</div>'; }).join('') +
      (c.price ? '<label class="f" for="price">Your price, per cleaning</label><div class="money"><b>$</b><input id="price" inputmode="decimal" autocomplete="off" data-id="' + E(c.id) + '" value="' + E(st.price[c.id] || '') + '"></div>' : '') +
      '<div class="two">' + B(E(c.a), 'settle', c.id + '|a', 'pri', ' id="yes"' + (need ? ' disabled' : '')) + B(E(c.b), 'settle', c.id + '|b') + '</div></div></section>';
  }
  function clocksHtml() {
    var l = D.clocks.filter(function (c) { var k = cardOf(c.id); return !(k && k.drop && st.done[c.id] === 'b'); }).map(function (c) { return { c: c, d: left(c) }; }).sort(function (a, b) { return a.d - b.d; }); if (!l.length) return '';
    var sv = l.filter(function (x) { return x.d < 0; }), pu = l.filter(function (x) { return x.d >= 0; }), m = l.filter(function (x) { return x.c.id === st.sel; })[0] || pu[0] || l[0], k = cardOf(m.c.id), wait = m.c.first && k && !st.done[m.c.id];
    var one = function (x) { var H = Math.min(120, x.c.floors * 4), y = 125 - H, on = x === m; return '<button type="button" class="tw" data-do="sel" data-a="' + E(x.c.id) + '" aria-pressed="' + on + '" aria-label="' + E(x.c.name + ', ' + Math.abs(x.d) + (Math.abs(x.d) === 1 ? ' day' : ' days') + (x.d < 0 ? ' past' : ' left')) + '"><svg viewBox="0 0 40 126" aria-hidden="true"><path d="M6 ' + y + 'h28V125H6z" fill="#fff" stroke="' + (on ? '#0b1424' : '#9fadc1') + '" stroke-width="1.4"/><path d="' + win(8, y + 2, 24, H - 3, x.c.floors, 4, function () { return true; }) + '" fill="' + (x.d < 0 ? '#c81e1e' : '#0a5fee') + '"/></svg><hr><em class="num">' + Math.abs(x.d) + '</em><span>' + E(x.c.nick) + '</span></button>'; };
    var side = function (z, t, s, cls) { return z.length ? '<div class="side ' + cls + '"><b>' + t + '</b><span>' + s + '</span><div class="row">' + z.map(one).join('') + '</div></div>' : ''; };
    var p = priceOf(m.c.id), set = k && k.price && st.done[m.c.id] === 'a' && p;
    return '<h2 style="margin:30px 0 2px">' + E(D.owners[0]) + '’s quote clocks</h2><p class="soft" style="font-size:15px;margin-bottom:12px">Tap a building for its next move.</p><section class="clocks"><div style="display:grid;grid-template-columns:' + (sv.length && pu.length ? 'minmax(0,' + Math.max(2.85, sv.length) + 'fr) minmax(0,' + Math.max(2.85, pu.length) + 'fr)' : 'minmax(0,1fr)') + '">' + side(sv, 'Save now', 'Days past the end date', 's') + side(pu, 'Push now', 'Days left', 'p') + '</div><div class="in"><div class="top" style="font-size:16px"><b style="font-size:18px;font-weight:700">' + E(m.c.name) + '</b><b style="white-space:nowrap">' + E(set ? '$' + p.toLocaleString('en-US') : m.c.amount) + '</b></div><p style="margin:4px 0 12px">' + E(k && st.done[m.c.id] === 'a' && m.c.after ? m.c.after : m.c.text) + '</p>' +
      (wait ? B(E(m.c.first), 'jump', m.c.id, 'out') : m.c.tel ? '<a class="btn pri" href="tel:+1' + m.c.tel + '">' + icon('phone') + E(m.c.call) + '</a>' : B(icon('phone') + E(m.c.call || 'Call'), 'nocall', '', 'pri')) + '</div></section>';
  }
  function draw() {
    var c = now(), late = D.clocks.filter(function (x) { return left(x) < 0; }).length, b = D.band;
    app.innerHTML = '<header><div class="wrap"><div class="bar"><b>IAI</b><span class="pill">' + (D.demo ? 'Demo data' : 'Sending paused') + '</span><button type="button" id="say" data-do="notes">' + icon('mic') + 'Critique' + (notes.length ? ' ' + notes.length : '') + '</button></div><div class="band num"><div><b>' + E(b.open) + '</b><span>Quotes open</span></div><div><b>' + E(b.won) + '</b><span>Won</span></div><div><b>' + E(b.collected) + '</b><span>Collected</span></div><div><b class="' + (late ? 'late' : '') + '">' + late + '</b><span>' + E(D.owners[0]) + '’s late</span></div></div><div class="asof">' + (D.demo ? 'Invented buildings, for looking around.' : 'As of ' + E(D.as_of) + '. Never added together.') + '</div></div></header><main class="wrap">' +
      (D.demo ? '<div class="demo"><b>These buildings are made up</b><span class="soft">Load your own file to see yours. It stays on this phone.</span>' + B('Load my data', 'load', '', 'pri') + '</div>' : '') +
      '<h1 id="needs">Needs you</h1><div class="who">' + D.owners.map(function (o) { return '<button type="button" data-do="who" data-a="' + E(o) + '" aria-pressed="' + (o === st.who) + '">' + E(o) + '<i class="num">' + mine(o).length + '</i></button>'; }).join('') + '</div>' +
      (st.note ? '<div class="done" role="status"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#0a5fee"/><path d="M9 17l5 5 9-11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + E(st.note) + '</span><button type="button" data-do="undo">Undo</button></div>' : '') +
      (c ? cardHtml(c) + mine(st.who).filter(function (x) { return x !== c; }).map(function (x, i) { return '<button type="button" class="peek" style="z-index:' + (15 - Math.min(14, i)) + '" data-do="open" data-a="' + E(x.id) + '"><b>' + E(x.name) + '</b><span>' + E(x.short) + '</span></button>'; }).join('') : '<div class="clear"><h2>Nothing is waiting on ' + E(st.who) + '</h2><p class="soft" style="margin-top:6px">Go make a call.</p></div>') +
      clocksHtml() + (D.undated.count ? '<section class="none"><i class="num">' + D.undated.count + '</i><div><b>sent quotes have no end date</b><br><span class="soft" style="font-size:15px">' + E(D.undated.total) + ', with no clock to warn you.</span></div></section>' : '') +
      '<div class="foot">Build ' + BUILD + '. Taps are practice and stay on this phone.<br><button type="button" data-do="reload">Refresh</button><button type="button" data-do="again">Start over</button>' + (D.demo ? '' : '<button type="button" data-do="load">New file</button><button type="button" data-do="forget">Remove my data</button>') + '</div></main><nav aria-label="Main"><div>' + ['Home', 'Browse', 'Scan', 'Money', 'Agents'].map(function (t, i) { return '<button type="button" data-do="tab" data-a="' + t + '"' + (i ? '' : ' aria-current="page"') + '>' + icon(t) + t + '</button>'; }).join('') + '</div></nav>' + (sheet ? sheetHtml() : '');
  }
  function where() { var c = now(); return 'Build ' + BUILD + ', ' + st.who + (c ? ', ' + c.name + ' card open' : ', nothing waiting'); }
  function sheetHtml() {
    return '<div class="sheet" data-do="shut"><section role="dialog" aria-modal="true" aria-label="Critique"><div class="top"><h2>What should change?</h2><button type="button" data-do="shut" style="min-height:44px;padding:0 6px;color:var(--blue);font-weight:600">Close</button></div><p class="soft">Tap the mic on your keyboard and just talk.</p><textarea id="txt" aria-label="Your note" placeholder="Make the red calmer, move the call button up...">' + E(sheet.t) + '</textarea>' + B('Save note', 'keep', '', 'pri') +
      '<p style="margin-top:16px;font-weight:600">Grade this build</p><div class="grade">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<button type="button" data-do="grade" data-a="' + n + '" aria-pressed="' + (get('grade-' + BUILD) === n) + '">' + n + '</button>'; }).join('') + '</div>' +
      notes.map(function (n, i) { return '<div class="note"><p>' + E(n.t) + '<small>' + E(n.w) + '</small></p><button type="button" data-do="drop" data-a="' + i + '">Delete</button></div>'; }).join('') + (notes.length || get('grade-' + BUILD) ? '<div style="margin-top:12px">' + B('Copy it all for Claude', 'copy', '', 'out') + '</div>' : '') + '</section></div>';
  }
  function toast(t) { var x = $('toast'); x.textContent = t; x.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { x.hidden = true; }, 3600); }
  function hold() { var t = $('txt'); if (sheet && t) sheet.t = t.value; }

  var DO = {
    who: function (a) { st.who = a; st.note = ''; st.last = null; },
    open: function (a) { st.open[st.who] = a; st.note = ''; st.last = null; },
    pick: function (a) { var p = a.split('|'); st.pick[p[0]] = p[1]; },
    sel: function (a) { st.sel = a; },
    jump: function (a) { var c = cardOf(a); if (!c) return; st.who = c.owner; st.open[c.owner] = a; st.note = ''; setTimeout(function () { window.scrollTo(0, Math.max(0, $('needs').getBoundingClientRect().top + window.pageYOffset - 150)); }, 0); },
    settle: function (a) {
      var p = a.split('|'), c = cardOf(p[0]); if (!c) return;
      if (c.later && p[1] === 'b') { var l = mine(st.who), i = l.indexOf(c); st.open[st.who] = l[(i + 1) % l.length].id; st.note = ''; st.last = null; return; }
      st.done[c.id] = p[1]; st.last = { id: c.id, who: st.who }; st.note = (D.demo ? 'Practice only. ' : '') + (p[1] === 'a' ? c.da : c.db); st.open[st.who] = '';
    },
    undo: function () { var l = st.last; if (l) { delete st.done[l.id]; st.who = l.who; st.open[l.who] = l.id; } st.last = null; st.note = ''; },
    nocall: function () { toast(D.demo ? 'That’s a made-up building, so there’s no number.' : 'No phone number on file.'); return 1; },
    tab: function (a) { toast(a === 'Home' ? 'You’re on Home.' : a + ' isn’t in this build yet.'); return 1; },
    load: function () { $('file').value = ''; $('file').click(); return 1; },
    forget: function () { put('data', null); put('taps', null); D = clean(DEMO); fresh(); toast('Your data is off this phone.'); },
    again: function () { put(D.demo ? 'taps-demo' : 'taps', null); fresh(); toast('Started over.'); },
    reload: function () { location.reload(); return 1; },
    notes: function () { sheet = { t: '' }; }, shut: function () { sheet = null; },
    keep: function () { var t = (sheet.t || '').trim(); if (!t) { toast('Say or type something first.'); return 1; } notes.unshift({ t: t.slice(0, 1500), w: where() }); put('notes', notes); sheet.t = ''; toast('Note saved.'); },
    drop: function (a) { notes.splice(+a, 1); put('notes', notes); },
    grade: function (a) { put('grade-' + BUILD, +a); },
    copy: function () {
      var g = get('grade-' + BUILD), t = 'IAI Home, build ' + BUILD + (g ? '. My grade: ' + g + ' out of 10' : '') + '.\nPlease make these changes:\n' + notes.slice().reverse().map(function (n, i) { return (i + 1) + '. ' + n.t + ' (' + n.w + ')'; }).join('\n');
      var ok = function () { toast('Copied. Paste it to Claude.'); }, old = function () { var x = $('txt'), v = x.value; x.value = t; x.focus(); x.select(); var y = false; try { y = document.execCommand('copy'); } catch (e) { y = false; } x.value = v; if (y) ok(); else toast('Your phone blocked copying.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, old); else old(); return 1;
    }
  };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-do]'); if (!t) return;
    if (t.classList.contains('sheet') && e.target !== t) return;
    var f = DO[t.getAttribute('data-do')]; if (!f) return; hold();
    if (f(t.getAttribute('data-a') || '')) return; save(); draw(); if (blocked) { blocked = false; toast('This phone isn’t letting the app save. Turn off Private Browsing.'); }
  });
  document.addEventListener('input', function (e) { if (e.target.id !== 'price') return; var i = e.target.getAttribute('data-id'); st.price[i] = e.target.value.slice(0, 12); save(); $('yes').disabled = !priceOf(i); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet) { sheet = null; draw(); } });
  $('file').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return; if (f.size > 2e6) return toast('That file is too big to be the right one.');
    var r = new FileReader(); r.onerror = function () { toast('The phone couldn’t read that file.'); };
    r.onload = function () { var d = null; try { d = clean(JSON.parse(r.result)); } catch (e) { d = null; } if (!d) return toast('That isn’t an IAI Home file. Nothing changed.'); put('data', JSON.parse(r.result)); D = d; fresh(); draw(); window.scrollTo(0, 0); toast(blocked ? 'Loaded, but this phone won’t keep it.' : 'Your buildings are in.'); };
    r.readAsText(f);
  });

  /* When Claude puts up a new build, the phone says so. */
  function look() { fetch('version.json', { cache: 'no-store', credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) { if (v && v.build > BUILD) toast('Build ' + v.build + ' is ready. Tap Refresh at the bottom.'); }).catch(function () {}); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { if (!sheet) draw(); look(); } });
  /* This page has no frames of its own. Netlify adds one to preview links; it is blocked, so clear its empty box away. */
  function frames() { Array.prototype.forEach.call(document.querySelectorAll('iframe'), function (f) { f.remove(); }); }
  document.addEventListener('DOMContentLoaded', frames); window.addEventListener('load', frames);
  draw(); look();
})();
