/*
  Built Like This template library: pure logic (no DOM, no network).
  Works in the browser (window.TLLogic) and in Node (module.exports).
  All money is in whole cents to avoid rounding errors.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TLLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Flows that pick a time first (never "pay-now"), flows that only take payment, flows that are requests only.
  var SCHEDULED = ['appointment', 'stay', 'table'];
  var PAY_ONLY = ['order', 'paynow', 'deposit'];
  var REQUEST_ONLY = ['consult', 'quote'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // ---------- money ----------
  function money(cents, currency) {
    var c = Math.round(Number(cents) || 0);
    var neg = c < 0; c = Math.abs(c);
    var s = '$' + Math.floor(c / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + String(c % 100).padStart(2, '0');
    if (currency && currency !== 'USD') s = currency + ' ' + s.slice(1);
    return (neg ? '-' : '') + s;
  }

  // Deposit rule: {type:'none'|'full'|'fixed'|'percent', amount}
  //   fixed amount is cents; percent amount is 0-100. Result never exceeds total.
  function splitPayment(totalCents, rule) {
    var total = Math.max(0, Math.round(totalCents || 0));
    var r = rule || { type: 'full' };
    var now;
    if (r.type === 'none') now = 0;
    else if (r.type === 'fixed') now = Math.round(r.amount || 0);
    else if (r.type === 'percent') now = Math.round(total * (Number(r.amount) || 0) / 100);
    else now = total;
    now = Math.min(Math.max(now, 0), total);
    return { total: total, dueNow: now, dueLater: total - now };
  }

  function taxOf(subtotalCents, ratePct) {
    return Math.round((subtotalCents || 0) * (Number(ratePct) || 0) / 100);
  }

  // ---------- dates and times (local time, keys are YYYY-MM-DD) ----------
  function pad(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function isDateKey(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var d = fromKey(s);
    return dateKey(d) === s; // rejects 2026-02-30 etc.
  }
  function fromKey(k) { var p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(k, n) { var d = fromKey(k); d.setDate(d.getDate() + n); return dateKey(d); }
  function daysBetween(a, b) { return Math.round((fromKey(b) - fromKey(a)) / 86400000); }
  function dayName(k) { return DAYS[fromKey(k).getDay()]; }
  function toMin(hm) { var p = String(hm).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function fromMin(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function fmtTime(hm) {
    var m = toMin(hm), h = Math.floor(m / 60) % 24, mm = m % 60;
    return ((h + 11) % 12 + 1) + ':' + pad(mm) + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  function fmtDate(k, long) {
    var d = fromKey(k);
    var mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
    return (long ? DAYS[d.getDay()] : DAYS[d.getDay()].slice(0, 3)) + ', ' + mon + ' ' + d.getDate();
  }

  // hours: [{day:'Monday', open:'09:00', close:'19:00'} | {day:'Monday', closed:true}]
  function hoursFor(k, hours, closedDates) {
    if ((closedDates || []).indexOf(k) !== -1) return null;
    var name = dayName(k);
    var h = (hours || []).filter(function (x) { return x.day === name; })[0];
    if (!h || h.closed || !h.open || !h.close) return null;
    return { open: h.open, close: h.close };
  }

  // Deterministic fake "busy" pattern so demo availability is stable and testable.
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0);
  }
  function demoBusy(seed, key, busyPct) {
    return (hash(seed + '|' + key) % 100) < (busyPct == null ? 35 : busyPct);
  }

  // Slots for one day. opts: {dateKey, hours, closedDates, slotMinutes, durationMinutes,
  //   now(Date), leadMinutes, seed, busyPct, fullyBooked:[keys]}
  function slotsFor(opts) {
    var h = hoursFor(opts.dateKey, opts.hours, opts.closedDates);
    if (!h) return { closed: true, slots: [] };
    var step = opts.slotMinutes || 30, dur = opts.durationMinutes || step;
    var open = toMin(h.open), close = toMin(h.close);
    var now = opts.now || new Date();
    var todayK = dateKey(now), nowMin = now.getHours() * 60 + now.getMinutes();
    var out = [];
    for (var m = open; m + dur <= close; m += step) {
      var t = fromMin(m);
      var past = opts.dateKey < todayK || (opts.dateKey === todayK && m < nowMin + (opts.leadMinutes || 0));
      if (past) continue;
      var busy = (opts.fullyBooked || []).indexOf(opts.dateKey) !== -1 ||
        demoBusy(opts.seed || 'demo', opts.dateKey + 'T' + t, opts.busyPct);
      out.push({ time: t, available: !busy });
    }
    return { closed: false, slots: out };
  }

  function openNow(hours, now) {
    var k = dateKey(now), h = hoursFor(k, hours);
    var m = now.getHours() * 60 + now.getMinutes();
    if (h && m >= toMin(h.open) && m < toMin(h.close)) return { open: true, until: h.close };
    for (var i = 0; i < 8; i++) {
      var dk = addDays(k, i), hh = hoursFor(dk, hours);
      if (hh && (i > 0 || m < toMin(hh.open))) return { open: false, nextDay: dk, nextOpen: hh.open, today: i === 0 };
    }
    return { open: false };
  }

  // ---------- hotel ----------
  function validateStay(checkIn, checkOut, todayK, maxAheadDays, maxNights) {
    if (!isDateKey(checkIn)) return 'Pick a valid check-in date.';
    if (!isDateKey(checkOut)) return 'Pick a valid check-out date.';
    if (checkIn < todayK) return 'Check-in can\'t be in the past.';
    if (maxAheadDays && daysBetween(todayK, checkIn) > maxAheadDays) return 'Check-in is too far ahead for online booking.';
    var n = daysBetween(checkIn, checkOut);
    if (n < 1) return 'Check-out must be after check-in.';
    if (maxNights && n > maxNights) return 'Stays longer than ' + maxNights + ' nights need a call to the front desk.';
    return '';
  }
  function stayTotals(rateCents, nights, taxPct, feeCentsPerNight) {
    var room = rateCents * nights, fees = (feeCentsPerNight || 0) * nights;
    var tax = taxOf(room + fees, taxPct);
    return { room: room, fees: fees, tax: tax, total: room + fees + tax };
  }

  // ---------- restaurant cart ----------
  // cart: {itemId: qty}; menu: [{id, priceCents}]
  function cartTotals(cart, menu, taxPct) {
    var sub = 0, count = 0;
    Object.keys(cart || {}).forEach(function (id) {
      var q = cart[id] | 0; if (q <= 0) return;
      var it = (menu || []).filter(function (m) { return m.id === id; })[0];
      if (!it) return;
      sub += it.priceCents * q; count += q;
    });
    var tax = taxOf(sub, taxPct);
    return { count: count, subtotal: sub, tax: tax, total: sub + tax };
  }

  // ---------- links and config ----------
  // A live provider link counts as configured only if it is https and not a placeholder.
  function isLiveUrl(u) {
    if (typeof u !== 'string' || !u) return false;
    if (/PLACEHOLDER|example\.(com|org|net)|your-|<|>|\s/i.test(u)) return false;
    return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/|$|\?|#)/i.test(u);
  }

  function validateConfig(S) {
    var e = [];
    if (!S) return ['site-config.js is missing or has a typo (check commas and quotes).'];
    if (S.mode !== 'demo' && S.mode !== 'live') e.push('mode must be "demo" or "live".');
    if (!S.business || !S.business.name) e.push('business.name is missing.');
    if (!Array.isArray(S.actions) || !S.actions.length) e.push('actions list is missing.');
    (S.actions || []).forEach(function (a) {
      if (!a.id || !a.label || !a.flow) e.push('every action needs id, label and flow.');
      if (['book', 'book-pay', 'pay-now'].indexOf(a.mode) === -1) e.push('action "' + a.id + '" mode must be book, book-pay or pay-now.');
      if (a.live && a.live.paymentUrl) e.push('action "' + a.id + '": live.paymentUrl is not allowed. Book & Pay must use one provider link that handles both (live.url).');
      if (a.mode === 'pay-now' && SCHEDULED.indexOf(a.flow) !== -1) e.push('action "' + a.id + '": flow "' + a.flow + '" needs a time picked first, so use mode "book-pay", not "pay-now".');
      if (a.mode !== 'pay-now' && PAY_ONLY.indexOf(a.flow) !== -1) e.push('action "' + a.id + '": flow "' + a.flow + '" takes payment, so use mode "pay-now".');
      if (a.mode !== 'book' && REQUEST_ONLY.indexOf(a.flow) !== -1) e.push('action "' + a.id + '": flow "' + a.flow + '" is a request, so use mode "book" (no payment).');
    });
    if (!Array.isArray(S.business && S.business.hours)) e.push('business.hours is missing.');
    return e;
  }

  return {
    DAYS: DAYS, money: money, splitPayment: splitPayment, taxOf: taxOf,
    dateKey: dateKey, fromKey: fromKey, isDateKey: isDateKey, addDays: addDays, daysBetween: daysBetween,
    dayName: dayName, toMin: toMin, fromMin: fromMin, fmtTime: fmtTime, fmtDate: fmtDate,
    hoursFor: hoursFor, demoBusy: demoBusy, slotsFor: slotsFor, openNow: openNow,
    validateStay: validateStay, stayTotals: stayTotals, cartTotals: cartTotals,
    isLiveUrl: isLiveUrl, validateConfig: validateConfig, hash: hash
  };
});
