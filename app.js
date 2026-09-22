/* ============================================================
   BLT DESIGN LAB — Built Like This
   Vanilla JS + Fabric.js. No build step, no backend, no API keys.
   ============================================================ */
(function () {
  'use strict';

  var LS_NOTES = 'blt_notes_v1';
  var LS_DESIGNS = 'blt_designs_v1';

  /* ---------------- helpers ---------------- */
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var toastT;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.hidden = true; }, 2400);
  }
  function load(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { toast('Browser storage is full or blocked'); return false; }
  }
  function today() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function open2(url) { window.open(url, '_blank', 'noopener'); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------------- tabs ---------------- */
  $$('.tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      $$('.tab').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      $$('.panel').forEach(function (p) {
        p.classList.toggle('is-active', p.id === 'tab-' + btn.dataset.tab);
      });
      if (btn.dataset.tab === 'designer') fitCanvas();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  /* ============================================================
     1. TREND RESEARCH
     ============================================================ */
  $('#openAmazon').addEventListener('click', function () {
    open2('https://www.amazon.com/Best-Sellers-Novelty-T-Shirts/zgbs/fashion/9056987011');
  });
  $('#openErank').addEventListener('click', function () {
    open2('https://erank.com/keyword-tool');
  });
  function kw() {
    var v = $('#kw').value.trim();
    if (!v) { toast('Type a keyword first'); $('#kw').focus(); }
    return v;
  }
  $('#openTrends').addEventListener('click', function () {
    var v = kw(); if (!v) return;
    open2('https://trends.google.com/trends/explore?date=today%2012-m&geo=US&q=' + encodeURIComponent(v));
  });
  $('#openTikTok').addEventListener('click', function () {
    var v = kw(); if (!v) return;
    open2('https://www.tiktok.com/search?q=' + encodeURIComponent(v));
  });

  var notes = load(LS_NOTES, []);
  $('#nDate').value = today();

  function renderNotes() {
    var tb = $('#notesTable tbody');
    tb.innerHTML = notes.map(function (n, i) {
      var stars = '\u2605'.repeat(n.rating) + '\u2606'.repeat(5 - n.rating);
      return '<tr><td>' + esc(n.phrase) + '</td><td>' + esc(n.source) + '</td><td>' +
        esc(n.date) + '</td><td class="stars" title="' + n.rating + ' / 5">' + stars +
        '</td><td><button class="rowdel" data-i="' + i + '" aria-label="Delete note">\u2715</button></td></tr>';
    }).join('');
    $('#notesEmpty').hidden = notes.length > 0;
    $('#notesTable').hidden = notes.length === 0;
    save(LS_NOTES, notes);
  }
  $('#notesTable').addEventListener('click', function (e) {
    var b = e.target.closest('.rowdel');
    if (!b) return;
    notes.splice(+b.dataset.i, 1);
    renderNotes();
  });
  $('#noteForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var phrase = $('#nPhrase').value.trim();
    if (!phrase) return;
    notes.unshift({
      phrase: phrase, source: $('#nSource').value,
      date: $('#nDate').value || today(), rating: +$('#nRating').value
    });
    $('#nPhrase').value = '';
    renderNotes();
    toast('Note saved');
  });
  $('#clearNotes').addEventListener('click', function () {
    if (!notes.length) return;
    if (confirm('Delete all ' + notes.length + ' notes? This cannot be undone.')) {
      notes = []; renderNotes(); toast('Notes cleared');
    }
  });
  $('#exportNotes').addEventListener('click', function () {
    if (!notes.length) { toast('Nothing to export yet'); return; }
    var q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; };
    var csv = 'Phrase,Source,Date,Rating\n' + notes.map(function (n) {
      return [q(n.phrase), q(n.source), q(n.date), n.rating].join(',');
    }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'blt-trend-notes.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  renderNotes();

  /* ============================================================
     2. IDEA GENERATOR — templates + word banks
     ============================================================ */
  var BANK = {
    verbAdj: ['Built', 'Wired', 'Forged', 'Made', 'Raised', 'Carved', 'Welded'],
    hardAdj: ['Heavy', 'Rough', 'Loud', 'Feral', 'Undefeated', 'Unbothered', 'Relentless', 'Certified', 'Professionally Tired'],
    fuel: ['caffeine', 'spite', 'protein', 'gas station coffee', 'bad decisions', 'pure stubbornness', 'zero sleep', 'unpaid overtime'],
    lackOf: ['patience', 'small talk', 'excuses', 'rest days', 'chill', 'backup plans', 'supervision', 'sympathy'],
    mood: ['Still Here', 'Not Done', 'Zero Notes', 'No Comment', 'Fine. Totally Fine.', 'Running On Fumes', 'Emotionally Load-Bearing'],
    grim: ['the void', 'the group chat', 'my last nerve', 'the abyss', 'my sleep schedule', 'the will to respond'],
    ranks: ['Certified', 'Licensed', 'Retired', 'Off-Duty', 'Semi-Professional', 'Locally Feared', 'Court-Ordered'],
    misc: ['Establishment', 'Local Legend', 'Bare Minimum', 'Character Development', 'Cardio Optional'],
    obj: ['trophies', 'receipts', 'group projects', 'motivational posters', 'warning labels', 'apologies']
  };

  var TEMPLATES = {
    deadpan: [
      function (c) { return 'Reluctant ' + c.S; },
      function (c) { return c.S + '. Apparently.'; },
      function (c) { return 'Technically A ' + c.S; },
      function (c) { return 'Ask Me About ' + c.P + '. Or Don\'t.'; },
      function (c) { return 'I\'m A ' + c.S + '. That\'s The Whole Bit.'; },
      function (c) { return 'Running On ' + cap(pick(BANK.fuel)); },
      function (c) { return 'Fresh Out Of ' + cap(pick(BANK.lackOf)); },
      function (c) { return c.P + ' Present. Enthusiasm Pending.'; },
      function (c) { return 'Peak ' + c.S + ' Performance'; },
      function (c) { return pick(BANK.mood); },
      function (c) { return 'Off-Duty ' + c.S; },
      function (c) { return 'This Is My ' + c.S + ' Shirt. There Are Others.'; },
      function (c) { return 'Mildly Committed ' + c.S; },
      function (c) { return c.S + ': A Series Of Unforced Errors'; },
      function (c) { return 'Sure. ' + c.P + '.'; },
      function (c) { return 'World\'s Okayest ' + c.S; },
      function (c) { return 'Low Effort. High ' + c.S + '.'; },
      function (c) { return 'No Notes On Being A ' + c.S; }
    ],
    bold: [
      function (c) { return 'BUILT LIKE A ' + c.SU; },
      function (c) { return c.PU + ' DON\'T QUIT'; },
      function (c) { return pick(BANK.verbAdj).toUpperCase() + ' FOR ' + c.PU; },
      function (c) { return 'RAISED ON ' + pick(BANK.fuel).toUpperCase(); },
      function (c) { return 'ALL ' + c.SU + '. NO ' + pick(BANK.lackOf).toUpperCase() + '.'; },
      function (c) { return c.SU + ' MODE: ON'; },
      function (c) { return 'EARN IT. ' + c.PU + ' KNOW.'; },
      function (c) { return pick(BANK.hardAdj).toUpperCase() + ' ' + c.SU; },
      function (c) { return c.PU + ' AGAINST THE WORLD'; },
      function (c) { return 'FORGED, NOT GIVEN \u2014 ' + c.SU; },
      function (c) { return 'ONE MORE REP, ONE MORE ' + c.SU; },
      function (c) { return c.SU + ' BY BLOOD'; },
      function (c) { return 'RESPECT THE ' + c.SU; },
      function (c) { return 'NO DAYS OFF FOR ' + c.PU; },
      function (c) { return c.PU + ' BUILT THIS'; },
      function (c) { return 'STILL STANDING \u2014 ' + c.SU; },
      function (c) { return 'MADE HEAVY. ' + c.SU + ' HEAVY.'; },
      function (c) { return 'BORN ' + c.SU + '. STAYED ' + c.SU + '.'; }
    ],
    dark: [
      function (c) { return c.S + ' Until The Lights Go Out'; },
      function (c) { return 'Staring Into ' + cap(pick(BANK.grim)) + ' Like A ' + c.S; },
      function (c) { return pick(BANK.ranks) + ' ' + c.S; },
      function (c) { return 'My Therapist Knows About The ' + c.P; },
      function (c) { return c.S + ' By Day. Problem By Night.'; },
      function (c) { return 'Emotionally Unavailable, Extremely ' + c.S; },
      function (c) { return 'I\'d Quit, But The ' + c.P + ' Need Me'; },
      function (c) { return 'Dead Inside, ' + c.S + ' Outside'; },
      function (c) { return c.P + ': Because Screaming Is Frowned Upon'; },
      function (c) { return 'Running On ' + cap(pick(BANK.fuel)) + ' And ' + cap(pick(BANK.grim)); },
      function (c) { return 'Send Help. Or Another ' + c.S + '.'; },
      function (c) { return 'It\'s Not A Hobby, It\'s A Coping Mechanism \u2014 ' + c.S; },
      function (c) { return 'Out Of ' + cap(pick(BANK.lackOf)) + ', Full Of ' + cap(pick(BANK.grim)); },
      function (c) { return 'The ' + c.P + ' Made Me Like This'; },
      function (c) { return 'Warning: ' + c.S + ' With No ' + cap(pick(BANK.lackOf)); },
      function (c) { return 'Emotional Damage, ' + c.S + ' Edition'; },
      function (c) { return 'Emotionally Load-Bearing ' + c.S; },
      function (c) { return 'Last ' + c.S + ' Standing. Unfortunately.'; }
    ]
  };

  function cap(s) { return s.replace(/\b\w/g, function (m) { return m.toUpperCase(); }); }
  function titleize(s) {
    return s.replace(/\s+/g, ' ').trim().replace(/\b[a-z]/g, function (m) { return m.toUpperCase(); });
  }
  function singularize(s) {
    if (/(ches|shes|sses|xes)$/i.test(s)) return s.slice(0, -2);
    if (/ies$/i.test(s)) return s.slice(0, -3) + 'y';
    if (/(men)$/i.test(s)) return s.slice(0, -3) + 'man';
    if (/ss$/i.test(s) || /us$/i.test(s)) return s;
    if (/s$/i.test(s)) return s.slice(0, -1);
    return s;
  }
  function pluralize(s) {
    if (/s$/i.test(s)) return s;
    if (/(ch|sh|x|z|ss)$/i.test(s)) return s + 'es';
    if (/[^aeiou]y$/i.test(s)) return s.slice(0, -1) + 'ies';
    if (/man$/i.test(s)) return s.slice(0, -3) + 'men';
    return s + 's';
  }

  function generate(tribeRaw, tone) {
    var tribe = titleize(tribeRaw || 'Lifters');
    var last = tribe.split(' ').pop();
    var head = tribe.split(' ').slice(0, -1).join(' ');
    var S = (head ? head + ' ' : '') + singularize(last);
    var P = (head ? head + ' ' : '') + pluralize(last);
    var ctx = { S: S, P: P, SU: S.toUpperCase(), PU: P.toUpperCase() };
    var out = [], seen = {}, pool = shuffle(TEMPLATES[tone]), guard = 0;
    while (out.length < 20 && guard < 400) {
      guard++;
      var fn = pool[guard % pool.length];
      var line = fn(ctx).replace(/\s+/g, ' ').trim();
      var k = line.toLowerCase();
      if (!seen[k]) { seen[k] = 1; out.push(line); }
    }
    return out;
  }

  function renderIdeas(list) {
    $('#ideaList').innerHTML = list.map(function (s, i) {
      return '<label class="idea" data-i="' + i + '"><input type="checkbox" /><span>' + esc(s) + '</span></label>';
    }).join('');
    $('#ideaActions').hidden = list.length === 0;
  }
  $('#ideaList').addEventListener('change', function (e) {
    var l = e.target.closest('.idea');
    if (l) l.classList.toggle('sel', e.target.checked);
  });
  $('#genBtn').addEventListener('click', function () {
    var t = $('#tribe').value.trim();
    if (!t) { toast('Enter a target tribe'); $('#tribe').focus(); return; }
    renderIdeas(generate(t, $('#tone').value));
  });
  $('#tribe').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#genBtn').click(); });
  $('#selectNone').addEventListener('click', function () {
    $$('#ideaList .idea').forEach(function (l) {
      l.classList.remove('sel'); l.querySelector('input').checked = false;
    });
  });
  $('#saveFaves').addEventListener('click', function () {
    var sel = $$('#ideaList .idea').filter(function (l) { return l.querySelector('input').checked; });
    if (!sel.length) { toast('Check some favorites first'); return; }
    sel.forEach(function (l) {
      notes.unshift({
        phrase: l.querySelector('span').textContent,
        source: 'Idea Generator', date: today(), rating: 4
      });
    });
    renderNotes();
    toast(sel.length + ' saved to trend notes');
  });

  /* ============================================================
     3. SHIRT DESIGNER — Fabric.js
     ============================================================ */
  var CW = 700, CH = 800;
  var PA = { left: 200, top: 196, width: 300, height: 360 }; // 5:6 → 4500×5400
  var EXPORT_MULT = 4500 / PA.width;

  var SHIRT_PATH = 'M225,40 C245,84 355,84 375,40 L470,78 C500,90 520,110 532,140 ' +
    'L578,240 C582,252 576,262 564,266 L506,286 C494,290 484,284 482,272 L470,228 ' +
    'L470,648 C470,662 460,672 446,674 C380,684 220,684 154,674 ' +
    'C140,672 130,662 130,648 L130,228 L118,272 C116,284 106,290 94,286 ' +
    'L36,266 C24,262 18,252 22,240 L68,140 C80,110 100,90 130,78 Z';
  var SHIRT_TF = { left: 8, top: 22, scaleX: 1.14, scaleY: 1.14 };

  var canvas = new fabric.Canvas('c', {
    backgroundColor: null,
    preserveObjectStacking: true,
    selection: true
  });
  fabric.Object.prototype.transparentCorners = false;
  fabric.Object.prototype.cornerColor = '#d7ff33';
  fabric.Object.prototype.cornerStrokeColor = '#0a0a0b';
  fabric.Object.prototype.borderColor = '#d7ff33';
  fabric.Object.prototype.cornerSize = 11;
  fabric.Object.prototype.padding = 2;

  var shirt = new fabric.Path(SHIRT_PATH, {
    fill: '#141414', stroke: '#2f2f36', strokeWidth: 2,
    left: SHIRT_TF.left, top: SHIRT_TF.top, scaleX: SHIRT_TF.scaleX, scaleY: SHIRT_TF.scaleY,
    selectable: false, evented: false, excludeFromExport: true, id: 'shirt'
  });
  canvas.add(shirt);

  var printBox = new fabric.Rect({
    left: PA.left, top: PA.top, width: PA.width, height: PA.height,
    fill: 'rgba(0,0,0,0)', stroke: '#d7ff33', strokeWidth: 1.5,
    strokeDashArray: [7, 6], selectable: false, evented: false,
    excludeFromExport: true, id: 'printbox'
  });
  canvas.add(printBox);

  function keepChrome() {
    canvas.sendToBack(printBox);
    canvas.sendToBack(shirt);
    canvas.requestRenderAll();
  }
  keepChrome();

  /* responsive canvas scaling */
  function fitCanvas() {
    var stage = $('.stage');
    if (!stage) return;
    var avail = stage.clientWidth - 24;
    var z = Math.min(1, avail / CW);
    canvas.setZoom(z);
    canvas.setDimensions({ width: CW * z, height: CH * z });
    canvas.requestRenderAll();
  }
  window.addEventListener('resize', fitCanvas);

  /* ---- shirt colors ---- */
  $$('.sw').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.sw').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      shirt.set('fill', b.dataset.color);
      canvas.requestRenderAll();
    });
  });
  $$('.sw')[0].classList.add('on');

  /* ---- curved / flat text builder ---- */
  var measurer = null;
  function charWidth(ch, font, size, spacing) {
    if (!measurer) measurer = document.createElement('canvas').getContext('2d');
    measurer.font = '400 ' + size + 'px "' + font + '", sans-serif';
    return measurer.measureText(ch).width + (spacing / 1000) * size;
  }

  function buildText(d, keep) {
    var obj;
    if (!d.curve) {
      obj = new fabric.Text(d.text, {
        fontFamily: d.font, fontSize: d.size, fill: d.fill,
        charSpacing: d.spacing, originX: 'center', originY: 'center'
      });
    } else {
      var chars = d.text.split('');
      var R = 40000 / Math.abs(d.curve);
      var sign = d.curve > 0 ? 1 : -1;
      var widths = chars.map(function (ch) { return charWidth(ch, d.font, d.size, d.spacing); });
      var total = widths.reduce(function (a, b) { return a + b; }, 0);
      var run = 0, parts = [];
      for (var i = 0; i < chars.length; i++) {
        var mid = run + widths[i] / 2;
        run += widths[i];
        if (chars[i] === ' ') continue;
        var th = (mid - total / 2) / R;
        var x = R * Math.sin(th);
        var y = sign * (R - R * Math.cos(th));
        parts.push(new fabric.Text(chars[i], {
          fontFamily: d.font, fontSize: d.size, fill: d.fill,
          left: x, top: y, originX: 'center', originY: 'center',
          angle: (sign * th * 180) / Math.PI
        }));
      }
      obj = new fabric.Group(parts, { originX: 'center', originY: 'center' });
    }
    obj.set({
      left: keep ? keep.left : PA.left + PA.width / 2,
      top: keep ? keep.top : PA.top + PA.height / 2,
      angle: d.rot || 0
    });
    obj.bltType = 'text';
    obj.bltData = d;
    return obj;
  }

  function addText() {
    var d = {
      text: 'BUILT LIKE THIS', font: 'Anton', size: 54,
      fill: '#ffffff', curve: 0, spacing: 0, rot: 0
    };
    var o = buildText(d);
    canvas.add(o);
    canvas.setActiveObject(o);
    keepChrome();
    syncTools();
  }
  $('#addText').addEventListener('click', addText);

  /* ---- shapes ---- */
  function place(o) {
    o.set({ left: PA.left + PA.width / 2, top: PA.top + PA.height / 2, originX: 'center', originY: 'center' });
    canvas.add(o);
    canvas.setActiveObject(o);
    keepChrome();
    syncTools();
  }
  $('#addRect').addEventListener('click', function () {
    place(new fabric.Rect({ width: 180, height: 60, fill: '#d7ff33' }));
  });
  $('#addCircle').addEventListener('click', function () {
    place(new fabric.Circle({ radius: 70, fill: '#ffffff' }));
  });
  $('#addLine').addEventListener('click', function () {
    place(new fabric.Rect({ width: 220, height: 8, fill: '#ffffff' }));
  });
  $('#addStar').addEventListener('click', function () {
    var pts = [], R = 80, r = 34;
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 ? r : R, a = (Math.PI / 5) * i - Math.PI / 2;
      pts.push({ x: rad * Math.cos(a), y: rad * Math.sin(a) });
    }
    place(new fabric.Polygon(pts, { fill: '#d7ff33' }));
  });

  /* ---- upload ---- */
  $('#upload').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function (ev) {
      fabric.Image.fromURL(ev.target.result, function (img) {
        var s = Math.min(PA.width / img.width, PA.height / img.height, 1);
        img.set({ originX: 'center', originY: 'center', scaleX: s, scaleY: s });
        place(img);
        toast('Image added');
      });
    };
    r.readAsDataURL(f);
    e.target.value = '';
  });

  /* ---- selection-aware tool panels ---- */
  var lock = false;
  function syncTools() {
    var o = canvas.getActiveObject();
    var isText = !!(o && o.bltType === 'text');
    $('#textTools').hidden = !isText;
    $('#colorTools').hidden = !o;
    if (isText) {
      lock = true;
      var d = o.bltData;
      $('#tText').value = d.text;
      $('#tFont').value = d.font;
      $('#tSize').value = d.size; $('#tSizeV').textContent = d.size;
      $('#tRot').value = Math.round(o.angle) || 0; $('#tRotV').textContent = Math.round(o.angle) || 0;
      $('#tCurve').value = d.curve; $('#tCurveV').textContent = d.curve;
      $('#tSpace').value = d.spacing; $('#tSpaceV').textContent = d.spacing;
      lock = false;
    }
  }
  canvas.on('selection:created', syncTools);
  canvas.on('selection:updated', syncTools);
  canvas.on('selection:cleared', syncTools);
  canvas.on('object:rotating', function () {
    var o = canvas.getActiveObject();
    if (o && o.bltType === 'text') {
      $('#tRot').value = Math.round(o.angle);
      $('#tRotV').textContent = Math.round(o.angle);
    }
  });

  function rebuild(changes) {
    var o = canvas.getActiveObject();
    if (!o || o.bltType !== 'text' || lock) return;
    var d = Object.assign({}, o.bltData, changes);
    var keep = { left: o.left, top: o.top };
    var sx = o.scaleX, sy = o.scaleY;
    canvas.remove(o);
    var n = buildText(d, keep);
    n.set({ scaleX: sx, scaleY: sy });
    canvas.add(n);
    canvas.setActiveObject(n);
    keepChrome();
  }

  $('#tText').addEventListener('input', function () { rebuild({ text: this.value || ' ' }); });
  $('#tFont').addEventListener('change', function () { rebuild({ font: this.value }); });
  $('#tSize').addEventListener('input', function () {
    $('#tSizeV').textContent = this.value; rebuild({ size: +this.value });
  });
  $('#tCurve').addEventListener('input', function () {
    $('#tCurveV').textContent = this.value; rebuild({ curve: +this.value });
  });
  $('#tSpace').addEventListener('input', function () {
    $('#tSpaceV').textContent = this.value; rebuild({ spacing: +this.value });
  });
  $('#tRot').addEventListener('input', function () {
    $('#tRotV').textContent = this.value;
    var o = canvas.getActiveObject();
    if (!o) return;
    o.rotate(+this.value);
    if (o.bltType === 'text') o.bltData.rot = +this.value;
    canvas.requestRenderAll();
  });

  function setFill(color) {
    var o = canvas.getActiveObject();
    if (!o) { toast('Select something first'); return; }
    if (o.bltType === 'text') { rebuild({ fill: color }); return; }
    if (o.type === 'group') o.getObjects().forEach(function (x) { x.set('fill', color); });
    else o.set('fill', color);
    canvas.requestRenderAll();
  }
  $$('.fc').forEach(function (b) {
    b.addEventListener('click', function () { setFill(b.dataset.color); });
  });
  $('#customColor').addEventListener('input', function () { setFill(this.value); });

  /* ---- layers ---- */
  $('#toFront').addEventListener('click', function () {
    var o = canvas.getActiveObject(); if (o) { canvas.bringToFront(o); keepChrome(); }
  });
  $('#toBack').addEventListener('click', function () {
    var o = canvas.getActiveObject(); if (o) { canvas.sendToBack(o); keepChrome(); }
  });
  $('#dupe').addEventListener('click', function () {
    var o = canvas.getActiveObject(); if (!o) return;
    o.clone(function (c) {
      c.set({ left: o.left + 18, top: o.top + 18 });
      c.bltType = o.bltType;
      c.bltData = o.bltData ? Object.assign({}, o.bltData) : undefined;
      canvas.add(c); canvas.setActiveObject(c); keepChrome();
    });
  });
  function delSel() {
    canvas.getActiveObjects().forEach(function (o) { canvas.remove(o); });
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    syncTools();
  }
  $('#del').addEventListener('click', delSel);
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Delete' || e.key === 'Backspace') &&
      !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
      delSel();
    }
  });
  $('#showBox').addEventListener('change', function () {
    printBox.set('visible', this.checked);
    canvas.requestRenderAll();
  });

  /* ---- save / load designs ---- */
  var PROPS = ['bltType', 'bltData', 'id', 'selectable', 'evented', 'excludeFromExport'];
  function designs() { return load(LS_DESIGNS, {}); }
  function renderDesignList() {
    var d = designs(), keys = Object.keys(d).sort();
    $('#designList').innerHTML = keys.length
      ? keys.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('')
      : '<option disabled>No saved designs</option>';
  }
  renderDesignList();

  $('#saveDesign').addEventListener('click', function () {
    var name = ($('#designName').value || '').trim();
    if (!name) { toast('Name your design first'); $('#designName').focus(); return; }
    var all = designs();
    all[name] = { shirt: shirt.fill, json: canvas.toJSON(PROPS) };
    if (save(LS_DESIGNS, all)) { renderDesignList(); toast('Saved "' + name + '"'); }
  });
  $('#loadDesign').addEventListener('click', function () {
    var name = $('#designList').value, all = designs();
    if (!name || !all[name]) { toast('Pick a saved design'); return; }
    canvas.loadFromJSON(all[name].json, function () {
      shirt = null; printBox = null;
      canvas.getObjects().forEach(function (o) {
        if (o.id === 'shirt') shirt = o;
        if (o.id === 'printbox') printBox = o;
      });
      if (!shirt) { shirt = new fabric.Path(SHIRT_PATH, { fill: all[name].shirt, left: SHIRT_TF.left, top: SHIRT_TF.top, scaleX: SHIRT_TF.scaleX, scaleY: SHIRT_TF.scaleY, selectable: false, evented: false, excludeFromExport: true, id: 'shirt' }); canvas.add(shirt); }
      if (!printBox) { printBox = new fabric.Rect({ left: PA.left, top: PA.top, width: PA.width, height: PA.height, fill: 'rgba(0,0,0,0)', stroke: '#d7ff33', strokeWidth: 1.5, strokeDashArray: [7, 6], selectable: false, evented: false, excludeFromExport: true, id: 'printbox' }); canvas.add(printBox); }
      shirt.set({ selectable: false, evented: false, excludeFromExport: true, fill: all[name].shirt || shirt.fill });
      printBox.set({ selectable: false, evented: false, excludeFromExport: true, visible: $('#showBox').checked });
      canvas.backgroundColor = null;
      keepChrome();
      fitCanvas();
      $('#designName').value = name;
      toast('Loaded "' + name + '"');
    });
  });
  $('#delDesign').addEventListener('click', function () {
    var name = $('#designList').value, all = designs();
    if (!name || !all[name]) return;
    delete all[name];
    save(LS_DESIGNS, all);
    renderDesignList();
    toast('Deleted');
  });
  $('#clearCanvas').addEventListener('click', function () {
    canvas.getObjects().slice().forEach(function (o) {
      if (o !== shirt && o !== printBox) canvas.remove(o);
    });
    canvas.discardActiveObject();
    keepChrome();
    syncTools();
  });

  /* ---- PNG 300 DPI metadata (pHYs chunk = 11811 px/metre) ---- */
  var CRC_T = (function () {
    var t = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = CRC_T[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function set300dpi(dataUrl) {
    try {
      var b64 = dataUrl.split(',')[1];
      var bin = atob(b64);
      var src = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) src[i] = bin.charCodeAt(i);
      var ppm = 11811; // 300 dpi
      var chunk = new Uint8Array(21);
      var dv = new DataView(chunk.buffer);
      dv.setUint32(0, 9);
      chunk[4] = 0x70; chunk[5] = 0x48; chunk[6] = 0x59; chunk[7] = 0x73; // pHYs
      dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
      dv.setUint32(17, crc32(chunk.subarray(4, 17)));
      var at = 8 + 8 + 13 + 4; // after IHDR
      var out = new Uint8Array(src.length + chunk.length);
      out.set(src.subarray(0, at), 0);
      out.set(chunk, at);
      out.set(src.subarray(at), at + chunk.length);
      return new Blob([out], { type: 'image/png' });
    } catch (e) { return null; }
  }

  /* ---- export 4500 × 5400 transparent PNG ---- */
  $('#exportPng').addEventListener('click', function () {
    var art = canvas.getObjects().filter(function (o) { return o !== shirt && o !== printBox; });
    if (!art.length) { toast('Add some artwork first'); return; }

    var z = canvas.getZoom();
    var shirtVis = shirt.visible, boxVis = printBox.visible;
    canvas.discardActiveObject();
    shirt.visible = false;
    printBox.visible = false;
    canvas.setZoom(1);
    canvas.renderAll();

    var url;
    try {
      url = canvas.toDataURL({
        format: 'png',
        left: PA.left, top: PA.top, width: PA.width, height: PA.height,
        multiplier: EXPORT_MULT, enableRetinaScaling: false
      });
    } catch (err) {
      toast('Export blocked — re-add uploaded images and retry');
      url = null;
    }

    shirt.visible = shirtVis;
    printBox.visible = boxVis;
    canvas.setZoom(z);
    canvas.renderAll();
    fitCanvas();
    if (!url) return;

    var name = (($('#designName').value || 'blt-design').trim()
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'blt-design');
    var blob = set300dpi(url);
    var a = document.createElement('a');
    a.href = blob ? URL.createObjectURL(blob) : url;
    a.download = name + '-4500x5400-300dpi.png';
    a.click();
    if (blob) setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast('Exported 4500 \u00d7 5400 PNG at 300 DPI');
  });

  /* ---- boot ---- */
  function boot() {
    fitCanvas();
    canvas.requestRenderAll();
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      canvas.getObjects().forEach(function (o) { if (o.bltType === 'text') o.dirty = true; });
      boot();
    });
  }
  boot();
})();
