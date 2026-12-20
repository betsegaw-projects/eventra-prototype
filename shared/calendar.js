/* Eventra prototype: Ethiopian <-> Gregorian conversion (port of tools/calendar/verify.py reference algorithm).
   Storage is always Gregorian; Ethiopian is a display layer. Month names come from the browser's ICU (Intl) at runtime,
   with an English transliteration fallback only if Intl lacks the ethiopic calendar. Tested in tests/calendar.test.mjs
   against the same ICU dump as the spec (every day 1900-2100). */
(function (g) {
  var OFFSET = 1723856;
  function floorDiv(a, b) { return Math.floor(a / b); }
  function mod(a, b) { return ((a % b) + b) % b; }
  function isLeapEth(y) { return mod(y, 4) === 3; }
  function ethToJdn(y, m, d) { return (OFFSET + 365) + 365 * (y - 1) + floorDiv(y, 4) + 30 * m + d - 31; }
  function jdnToEth(j) {
    var r = mod(j - OFFSET, 1461), n = (r % 365) + 365 * floorDiv(r, 1460);
    var y = 4 * floorDiv(j - OFFSET, 1461) + floorDiv(r, 365) - floorDiv(r, 1460);
    return { y: y, m: floorDiv(n, 30) + 1, d: (n % 30) + 1 };
  }
  function gregToJdn(y, m, d) { /* proleptic Gregorian -> JDN (same as python toordinal()+1721425) */
    var a = floorDiv(14 - m, 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + floorDiv(153 * mm + 2, 5) + 365 * yy + floorDiv(yy, 4) - floorDiv(yy, 100) + floorDiv(yy, 400) - 32045;
  }
  function jdnToGreg(j) {
    var a = j + 32044, b = floorDiv(4 * a + 3, 146097), c = a - floorDiv(146097 * b, 4);
    var d = floorDiv(4 * c + 3, 1461), e = c - floorDiv(1461 * d, 4), m = floorDiv(5 * e + 2, 153);
    return { y: 100 * b + d - 4800 + floorDiv(m, 10), m: m + 3 - 12 * floorDiv(m, 10), d: e - floorDiv(153 * m + 2, 5) + 1 };
  }
  function validEth(y, m, d) { return m >= 1 && m <= 13 && d >= 1 && d <= (m <= 12 ? 30 : (isLeapEth(y) ? 6 : 5)); }
  function validGreg(y, m, d) { if (m < 1 || m > 12 || d < 1) return false; var j = gregToJdn(y, m, d), x = jdnToGreg(j); return x.y === y && x.m === m && x.d === d; }

  var EN_FALLBACK = ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miazia', 'Genbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'];
  var cache = {};
  function ethMonthNames(locale) {
    if (cache[locale]) return cache[locale];
    var names = [];
    try {
      var f = new Intl.DateTimeFormat(locale + '-u-ca-ethiopic', { month: 'long', timeZone: 'UTC' });
      for (var m = 1; m <= 13; m++) { var j = ethToJdn(2018, m, 1), gr = jdnToGreg(j); names.push(f.format(new Date(Date.UTC(gr.y, gr.m - 1, gr.d)))); }
      if (names.some(function (n) { return /^\d+$/.test(n); })) throw new Error('no ethiopic month names');
    } catch (e) { names = EN_FALLBACK.slice(); }
    return (cache[locale] = names);
  }
  var cal = {
    ethToJdn: ethToJdn, jdnToEth: jdnToEth, gregToJdn: gregToJdn, jdnToGreg: jdnToGreg, isLeapEth: isLeapEth, validEth: validEth, validGreg: validGreg,
    gregToEth: function (y, m, d) { return jdnToEth(gregToJdn(y, m, d)); },
    ethToGreg: function (y, m, d) { return jdnToGreg(ethToJdn(y, m, d)); },
    ethMonthNames: ethMonthNames,
    daysInEthMonth: function (y, m) { return m <= 12 ? 30 : (isLeapEth(y) ? 6 : 5); },
    daysInGregMonth: function (y, m) { return [31, (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; },
    /* Weekday of a Gregorian date, 0 = Sunday. Same in both calendars. */
    weekday: function (y, m, d) { return mod(gregToJdn(y, m, d) + 1, 7); },
    fmtGreg: function (iso, locale) { var p = iso.split('-').map(Number); return new Intl.DateTimeFormat(locale || 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(p[0], p[1] - 1, p[2]))); },
    fmtEth: function (iso, locale) { var p = iso.split('-').map(Number), e = cal.gregToEth(p[0], p[1], p[2]); return e.d + ' ' + ethMonthNames(locale || 'en')[e.m - 1] + ' ' + e.y; },
    /* Ethiopian-calendar view of an ISO date: used for "Date shown in both calendars" */
    both: function (iso, primary, locale) { var gr = cal.fmtGreg(iso, 'en-GB'), et = cal.fmtEth(iso, locale); return primary === 'ethiopian' ? { main: et + ' E.C.', sub: gr } : { main: gr, sub: et + ' E.C.' }; },
    isoOf: function (y, m, d) { return y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d; },
    todayISO: function () { var n = new Date(); return cal.isoOf(n.getFullYear(), n.getMonth() + 1, n.getDate()); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = cal;
  g.EV = g.EV || {}; g.EV.cal = cal;
})(typeof window !== 'undefined' ? window : globalThis);
