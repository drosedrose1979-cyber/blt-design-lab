/* Built Like This roofing add-on. Runs after tl-engine.js.
   Adds: motion, roof cost estimate calculator, video slot, optional Pay deposit button.
   Reads window.SITE.roof. No network calls, no storage, no forms. */
(function () {
  'use strict';
  var S = window.SITE, R = S.roof || {}, TL = window.TL || {};
  var DEMO = S.mode !== 'live';
  var NAME = S.business.name;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'cls') n.className = v; else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    });
    (kids || []).forEach(function (c) { if (c == null) return; n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function usd(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function okLink(u) { return typeof u === 'string' && /^https:\/\//.test(u) && !/PLACEHOLDER|example\.com|your-/i.test(u); }
  var main = document.getElementById('main'); if (!main) return;
  var hero = main.querySelector('.hero');

  // 1. Honest demo labels for a real business's mockup
  if (DEMO) {
    var strip = document.querySelector('.demo-strip');
    if (strip) { strip.textContent = ''; strip.appendChild(h('strong', { text: 'DEMO' })); strip.appendChild(document.createTextNode(' Sample site made for ' + NAME + ' by Built Like This. Not ' + NAME + '’s official site. Booking, estimates and payments here are samples: nothing is booked, sent or charged.')); }
    var small = document.querySelector('.foot .small');
    if (small) small.textContent = 'Demo built for ' + NAME + ' by Built Like This, from details on ' + NAME + '’s public website. Sample availability and sample rates. Not affiliated with or approved by ' + NAME + ' until they say so.';
  }
  // price text for no-charge inspection
  function fixPrices(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n; while ((n = walker.nextNode())) if (n.nodeValue.indexOf('$0.00') !== -1) n.nodeValue = n.nodeValue.replace('$0.00', R.freeInspection ? 'No charge' : 'Priced at visit');
  }
  fixPrices(document.getElementById('app'));
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (x) { if (x.nodeType === 1) fixPrices(x); }); }); })
    .observe(document.body, { childList: true, subtree: true });

  // 2. Animated roof art in the hero
  var art = hero && hero.querySelector('.hero-art');
  if (art) {
    art.removeAttribute('style');
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 320 220'); svg.setAttribute('class', 'roof-svg');
    function el(t, a) { var e = document.createElementNS(NS, t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); svg.appendChild(e); return e; }
    el('rect', { x: 60, y: 120, width: 200, height: 90, rx: 4, 'class': 'rs-wall' });
    el('rect', { x: 140, y: 160, width: 40, height: 50, rx: 3, 'class': 'rs-door' });
    for (var i = 0; i < 6; i++) {
      var y = 40 + i * 14, inset = 100 - i * 16;
      el('path', { d: 'M' + (160 - (60 + i * 18)) + ' ' + (y + 14) + ' L' + (160 + 60 + i * 18) + ' ' + (y + 14) + ' L' + (160 + 46 + i * 18) + ' ' + y + ' L' + (160 - 46 - i * 18) + ' ' + y + ' Z', 'class': 'rs-row', style: 'animation-delay:' + (0.15 * i) + 's' });
    }
    el('path', { d: 'M160 18 L286 128 L34 128 Z', 'class': 'rs-outline' });
    for (var d = 0; d < 7; d++) el('line', { x1: 30 + d * 45, y1: -10, x2: 22 + d * 45, y2: 6, 'class': 'rs-drop', style: 'animation-delay:' + (d * 0.37) + 's' });
    art.innerHTML = ''; art.appendChild(svg);
  }

  // 3. Trust strip (only claims taken from the roofer's own site)
  var sections = [];
  if ((R.claims || []).length) {
    sections.push(h('section', { cls: 'trust', 'aria-label': 'Why ' + NAME }, [h('div', { cls: 'wrap trust-in' },
      R.claims.map(function (c) { return h('span', { cls: 'chip', text: c }); }))]));
  }

  // 4. Estimate calculator
  var C = R.calc || {};
  var mats = C.materials || [
    { id: 'arch', name: 'Architectural shingle', perSq: 520 }, { id: '3tab', name: '3-tab shingle', perSq: 430 },
    { id: 'metal', name: 'Standing-seam metal', perSq: 1150 }, { id: 'flat', name: 'Flat roof (TPO / EPDM)', perSq: 800 }];
  var pitches = [{ id: 'low', name: 'Low (walkable)', f: 1.05 }, { id: 'med', name: 'Medium (most homes)', f: 1.15 }, { id: 'steep', name: 'Steep', f: 1.35 }];
  var stories = [{ id: '1', name: '1 story', f: 1 }, { id: '2', name: '2 stories', f: 1.08 }, { id: '3', name: '3+ stories', f: 1.15 }];
  var st = { sqft: 1800, mat: mats[0].id, pitch: 'med', story: '1', layers: 1 };
  var out = h('p', { cls: 'calc-num', 'aria-live': 'polite', text: '' });
  var outSub = h('p', { cls: 'calc-sub', text: '' });
  var bar = h('div', { cls: 'calc-bar' }, [h('span')]);
  var shown = 0, raf;
  function calc() {
    var m = mats.filter(function (x) { return x.id === st.mat; })[0];
    var p = pitches.filter(function (x) { return x.id === st.pitch; })[0];
    var s = stories.filter(function (x) { return x.id === st.story; })[0];
    var squares = st.sqft * p.f * 1.1 / 100;
    var mid = squares * m.perSq * s.f + squares * (C.tearOffPerSqPerLayer || 90) * st.layers;
    return { lo: mid * 0.88, hi: mid * 1.12, mid: mid, squares: squares };
  }
  function paint() {
    var r = calc(), target = r.mid;
    outSub.textContent = 'About ' + r.squares.toFixed(1) + ' squares of roof. Range ' + usd(r.lo) + ' to ' + usd(r.hi) + '.';
    bar.firstChild.style.width = Math.min(100, r.mid / 400) + '%';
    if (reduce) { out.textContent = usd(r.lo) + ' – ' + usd(r.hi); return; }
    cancelAnimationFrame(raf); var start = shown, t0 = null;
    function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 450); shown = start + (target - start) * (1 - Math.pow(1 - k, 3));
      out.textContent = usd(shown * 0.88) + ' – ' + usd(shown * 1.12); if (k < 1) raf = requestAnimationFrame(step); }
    raf = requestAnimationFrame(step);
  }
  function seg(key, list, label) {
    var g = h('div', { cls: 'seg', role: 'radiogroup', 'aria-label': label });
    list.forEach(function (o) {
      var b = h('button', { type: 'button', role: 'radio', cls: 'seg-b', 'aria-checked': String(st[key] === o.id), text: o.name, onclick: function () {
        st[key] = o.id; Array.prototype.forEach.call(g.children, function (c) { c.setAttribute('aria-checked', String(c === b)); }); paint(); } });
      g.appendChild(b);
    });
    return h('div', { cls: 'calc-field' }, [h('p', { cls: 'calc-lab', text: label }), g]);
  }
  var sqOut = h('output', { cls: 'calc-val', text: '1,800 sq ft' });
  var range = h('input', { type: 'range', min: '600', max: '5000', step: '50', value: '1800', id: 'calc-sqft', 'aria-describedby': 'calc-sqft-help' });
  range.addEventListener('input', function () { st.sqft = +range.value; sqOut.textContent = st.sqft.toLocaleString('en-US') + ' sq ft'; paint(); });
  var layer = h('input', { type: 'checkbox', id: 'calc-layers' });
  layer.addEventListener('change', function () { st.layers = layer.checked ? 2 : 1; paint(); });
  var hasBook = (TL.visibleActions || []).indexOf('book') !== -1, hasQuote = (TL.visibleActions || []).indexOf('quote') !== -1;
  function act(id, text, cls) {
    if (DEMO) return h('button', { type: 'button', cls: 'btn ' + cls, text: text, onclick: function (e) { TL.open && TL.open(id, null, e.currentTarget); } });
    var a = (S.actions || []).filter(function (x) { return x.id === id; })[0];
    return a && okLink(a.live && a.live.url) ? h('a', { cls: 'btn ' + cls, href: a.live.url, target: '_blank', rel: 'noopener noreferrer', text: text }) : null;
  }
  sections.push(h('section', { id: 'estimate', cls: 'sec sec-estimate', 'aria-labelledby': 'estimate-h' }, [h('div', { cls: 'wrap' }, [
    h('h2', { id: 'estimate-h', text: 'What will my roof cost?' }),
    h('p', { cls: 'sec-sub', text: 'Move the slider and tap your options. You get a rough range in seconds. ' + NAME + ' confirms the real price after an inspection.' }),
    h('div', { cls: 'calc' }, [
      h('div', { cls: 'calc-in' }, [
        h('div', { cls: 'calc-field' }, [h('label', { 'for': 'calc-sqft', cls: 'calc-lab', text: 'Home footprint' }), sqOut, range,
          h('p', { id: 'calc-sqft-help', cls: 'small', text: 'The ground floor area of the house. A guess is fine.' })]),
        seg('mat', mats, 'Roof material'), seg('pitch', pitches, 'Roof steepness'), seg('story', stories, 'Height'),
        h('label', { cls: 'calc-check', 'for': 'calc-layers' }, [layer, ' There are 2 old layers to tear off'])
      ]),
      h('div', { cls: 'calc-out' }, [
        h('p', { cls: 'calc-lab', text: 'Rough estimate' }), out, bar, outSub,
        h('p', { cls: 'calc-note', text: DEMO ? 'Estimate only, using sample rates. ' + NAME + ' sets its own rates before this goes live. This is not a quote or an offer.' : 'Estimate only. Not a quote. Your price is set after an inspection.' }),
        h('div', { cls: 'calc-btns' }, [hasBook ? act('book', 'Book an inspection', 'btn-accent') : null, hasQuote ? act('quote', 'Get an exact quote', 'btn-ghost') : null])
      ])
    ])
  ])]));

  // 5. Video slot
  var V = R.video || {};
  var vidBox = V.src ? h('video', { cls: 'vid-el', controls: '', preload: 'none', playsinline: '', src: V.src, poster: V.poster || null })
    : h('div', { cls: 'vid-ph', role: 'img', 'aria-label': 'Video placeholder' }, [h('span', { cls: 'vid-play', 'aria-hidden': 'true' }),
        h('p', { cls: 'vid-cap', text: DEMO ? 'Your video goes here: a 60-second walk-through of how ' + NAME + ' inspects and replaces a roof, filmed on your own job.' : 'Video coming soon.' })]);
  sections.push(h('section', { id: 'video', cls: 'sec sec-video', 'aria-labelledby': 'video-h' }, [h('div', { cls: 'wrap' }, [
    h('h2', { id: 'video-h', text: V.title || 'See how a roof job works' }),
    h('p', { cls: 'sec-sub', text: 'Inspection, written quote, install, clean-up. One short video answers the questions homeowners ask most.' }),
    h('div', { cls: 'vid' }, [vidBox])
  ])]));

  // insert after hero
  var anchor = hero; sections.forEach(function (s) { anchor.insertAdjacentElement('afterend', s); anchor = s; });

  // 6. Optional Pay deposit (turn off with roof.deposit.enabled = false)
  var DP = R.deposit || {};
  if (DP.enabled) {
    var live = okLink(DP.url);
    var msg = h('p', { cls: 'dep-msg', role: 'status', hidden: '' });
    var btn = !DEMO ? (live ? h('a', { cls: 'btn btn-accent btn-lg', href: DP.url, target: '_blank', rel: 'noopener noreferrer', text: 'Pay deposit' }) : null)
      : h('button', { type: 'button', cls: 'btn btn-accent btn-lg', text: 'Pay deposit (demo)', onclick: function () {
          msg.hidden = false; msg.textContent = 'DEMO: on the live site this button opens ' + NAME + '’s own secure Stripe payment page (card, Apple Pay or Google Pay, no account needed). Nothing was charged.'; } });
    if (btn) {
      var depSec = h('section', { id: 'deposit', cls: 'sec sec-deposit', 'aria-labelledby': 'deposit-h' }, [h('div', { cls: 'wrap dep' }, [
        h('div', null, [h('h2', { id: 'deposit-h', text: 'Approved your quote? Pay the deposit.' }),
          h('p', { cls: 'sec-sub', text: (DP.note || 'One tap opens a secure payment page. Card, Apple Pay or Google Pay. No account to make.') })]),
        h('div', null, [btn, msg])
      ])]);
      var contact = document.getElementById('contact');
      if (contact) contact.insertAdjacentElement('beforebegin', depSec); else main.appendChild(depSec);
    }
  }

  // 7. Scroll reveal
  var secs = main.querySelectorAll('.sec, .trust');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12 });
    Array.prototype.forEach.call(secs, function (s) { s.classList.add('reveal'); io.observe(s); });
  }
  // 8. No street address on file: drop empty map links and the stray separators
  if (!(S.business.address || '').trim()) {
    Array.prototype.forEach.call(document.querySelectorAll('a[href*="google.com/maps"]'), function (a) {
      var card = a.closest('.card');
      if (card && card.querySelector('h3') && card.querySelector('h3').textContent === 'Visit') { card.parentNode.removeChild(card); return; }
      var prev = a.previousSibling;
      if (prev && prev.nodeType === 3 && /\u00b7\s*$/.test(prev.nodeValue)) prev.nodeValue = prev.nodeValue.replace(/\s*\u00b7\s*$/, '');
      a.parentNode.removeChild(a);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.foot p'), function (p) {
      var last = null;
      Array.prototype.slice.call(p.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && !n.nodeValue.trim()) { p.removeChild(n); return; }
        var dot = n.nodeType === 3 && /^\s*\u00b7\s*$/.test(n.nodeValue);
        if (dot && last) { p.removeChild(n); return; }
        last = dot;
      });
    });
  }
  paint();
  TL.roof = { calc: calc, state: st };
})();
