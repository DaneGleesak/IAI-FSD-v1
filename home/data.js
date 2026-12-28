/* Reads the owner's file and this phone's saved taps. Shared by the app and the city, so both always see the same thing. */
var IAIData = (function () {
  'use strict';
  var K = 'iai-home-v1';
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var S = function (t, n) { return typeof t === 'string' ? t.slice(0, n || 240) : ''; }, N = function (n) { return typeof n === 'number' && isFinite(n) && n > 0 ? Math.round(n) : 0; }, L = function (l, n) { return Array.isArray(l) ? l.slice(0, n) : []; };
  var get = function (k) { try { return JSON.parse(localStorage.getItem(K + '-' + k)); } catch (e) { return null; } }, put = function (k, v) { try { if (v == null) localStorage.removeItem(K + '-' + k); else localStorage.setItem(K + '-' + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  var usd = function (n) { return n ? '$' + Math.round(n).toLocaleString('en-US') : 'No price'; }, short = function (n) { return n >= 1e6 ? '$' + (n / 1e6).toFixed(2).replace(/0$/, '') + 'M' : n >= 1e4 ? '$' + Math.round(n / 1e3) + 'k' : usd(n); }, days = function (n) { return n + (n === 1 ? ' day' : ' days'); }, many = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };

  /* ---------- the file: only ever read as plain text and numbers ---------- */
  var when = function (v) { return typeof v === 'number' && isFinite(v) ? Math.round(v) : /^\d{4}-\d\d-\d\d$/.test(v) ? v : null; };
  /* One job's own story: its shape, what is on file for each step, and what is still to do. All of it is plain text and numbers from the file. */
  var F = function (n, m) { return typeof n === 'number' && isFinite(n) && n > 0 ? Math.min(m, n) : 0; }, STEP = ['find', 'lead', 'reach', 'meet', 'quote', 'won', 'plan', 'date', 'crew', 'done', 'bill', 'paid'];
  function process(p) { p = p || {}; return { wind: F(p.wind, 60), gust: F(p.gust, 80), rain: F(p.rain, 100), water: F(p.water, 2000), deposit: F(p.deposit, 100), net: F(p.net, 180), from: S(p.from, 140) }; }
  function job(j) {
    if (!j || typeof j !== 'object') return null; var o = { towers: L(j.towers, 2).map(function (t) { return { floors: Math.min(60, N(t && t.floors)), feet: F(t && t.feet, 1500) }; }).filter(function (t) { return t.floors; }), bridges: Math.min(3, N(j.bridges)), alt: j.alt && F(j.alt.feet, 1500) ? { feet: F(j.alt.feet, 1500), from: S(j.alt.from, 40) } : null, near: j.near && N(j.near.floors) ? { name: S(j.near.name, 30), floors: Math.min(40, N(j.near.floors)) } : null, parts: L(j.parts, 5).map(function (x) { return [['glass', 'balcony', 'bridge', 'lobby'].indexOf(x[0]) >= 0 ? x[0] : 'glass', S(x[1], 24), S(x[2], 160)]; }), steps: {}, todo: {}, msg: j.msg ? { to: S(j.msg.to, 30), t: S(j.msg.t, 900) } : null };
    STEP.forEach(function (k) { var s = j.steps && j.steps[k], t = j.todo && j.todo[k]; if (s) o.steps[k] = { h: S(s.h, 60), p: S(s.p, 260), src: S(s.src, 160), when: S(s.when, 24), done: s.done === true ? true : s.done === false ? false : s.done === '?' ? '?' : null }; if (Array.isArray(t)) o.todo[k] = L(t, 10).map(function (x) { return { id: S(x.id, 20), t: S(x.t, 70), who: S(x.who, 24), note: S(x.note, 220), kind: x.kind === 'height' || x.kind === 'date' ? x.kind : 'check', extra: x.extra === true }; }).filter(function (x) { return x.id && x.t; }); });
    return o;
  }
  function clean(d) {
    if (!d || d.kind !== 'iai-home' || !Array.isArray(d.cards) || !(Array.isArray(d.quotes) || Array.isArray(d.clocks))) return null;
    var owners = L(d.owners, 3).map(function (o) { return S(o, 14); }).filter(Boolean), b = d.band || {}; if (!owners.length) return null;
    var cards = L(d.cards, 200).map(function (c) { return { id: S(c.id, 40), owner: S(c.owner, 14), name: S(c.name, 60), place: S(c.place, 40), short: S(c.short, 24), floors: Math.min(60, N(c.floors)), feet: Math.min(1500, N(c.feet)), ask: S(c.ask, 60), why: S(c.why, 300), a: S(c.a, 28), b: S(c.b, 28), da: S(c.da, 140), db: S(c.db, 140), price: c.price === true, drop: c.drop === true, later: c.later === true, join: S(c.join, 20), bars: L(c.bars, 8).map(function (x) { return [S(x[0], 20), N(x[1])]; }), choices: L(c.choices, 3).map(function (x) { return [S(x[0], 12), S(x[1], 12), S(x[2], 16), S(x[3], 16)]; }) }; }).filter(function (c) { return c.id && c.name && owners.indexOf(c.owner) >= 0; });
    var old = !Array.isArray(d.quotes), rows = old ? d.clocks.concat(cards.filter(function (c) { return c.floors && !d.clocks.some(function (k) { return k && k.id === c.id; }); })) : d.quotes; // build 1 files still open
    var quotes = L(rows, 1000).map(function (q) {
      q = q || {}; var c = old && cards.filter(function (x) { return x.id === q.id; })[0] || {}, m = /^\$([\d,]+)$/.exec(old && (q.amount || q.short) || '');
      return { id: S(q.id, 40), name: S(q.name, 80), nick: S(q.nick, 26), place: S(q.place || c.place, 40), area: S(q.area, 24), owner: owners.indexOf(q.owner || c.owner) >= 0 ? q.owner || c.owner : owners[0], amount: old ? m ? +m[1].replace(/,/g, '') : 0 : N(q.amount), state: q.state === 'won' || q.state === 'ready' ? q.state : 'open', sent: when(q.sent), ends: when(q.ends != null ? q.ends : q.days), floors: Math.min(60, N(q.floors)), feet: Math.min(1500, N(q.feet || c.feet)), company: S(q.company, 80), who: S(q.who, 50), address: S(q.address, 120), tel: S(q.tel, 20).replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''), telOf: S(q.telOf, 30), text: S(q.text, 220), after: S(q.after, 220), call: S(q.call, 28), first: S(q.first, 40), note: S(q.note, 200), soft: q.soft === true, hold: S(q.hold, 80), job: job(q.job) };
    }).filter(function (q) { return q.id && q.name; });
    return { demo: d.demo === true, old: old, as_of: S(d.as_of, 60), owners: owners, band: { won: S(b.won, 8), collected: S(b.collected, 8) }, cards: cards, quotes: quotes, process: process(d.process) };
  }

  /* ---------- dates ---------- */
  var today = function () { var t = new Date(); return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()); }, utc = function (v) { var p = v.split('-'); return Date.UTC(+p[0], p[1] - 1, +p[2]); };
  var left = function (q) { return q.ends == null ? null : typeof q.ends === 'number' ? q.ends : Math.round((utc(q.ends) - today()) / 864e5); }, age = function (q) { return q.sent == null ? null : typeof q.sent === 'number' ? q.sent : Math.round((today() - utc(q.sent)) / 864e5); };
  var date = function (back) { var t = new Date(today() - back * 864e5); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][t.getUTCMonth()] + ' ' + t.getUTCDate(); };
  return { E: E, S: S, N: N, L: L, get: get, put: put, usd: usd, short: short, days: days, many: many, clean: clean, today: today, left: left, age: age, date: date };
})();
