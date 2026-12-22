/* Eventra customer app prototype. Traces: FR-AUTH, FR-CAT, FR-DSC, FR-EVT, FR-BKG, FR-PAY, FR-GST, FR-REV, FR-I18N (docs/SRS.md).
   Rules enforced on purpose: no "Pay now" (Eventra does not hold funds, D-03); vendor phone hidden until booking confirmed (BR-04). */
(function () {
  'use strict';
  var D = EV.data, $ = EV.$, esc = EV.esc, I = EV.icon, S = EV.store, cal = EV.cal;
  var main = $('#main'), top = $('#topbar'), tabbar = $('#tabbar');
  var P = EV.params();
  var ME_EVENT = 'e1';

  /* ---------- persisted demo state ---------- */
  function st(k, d) { var v = S.get(k); return v == null ? d : v; }
  function calPrimary() { return st('calPrimary', 'ethiopian'); }
  function bookings() { var ov = st('bkOverride', {}), extra = st('newBookings', []); return D.bookings.concat(extra).map(function (b) { var o = ov[b.id]; if (!o) return b; var c = {}; for (var k in b) c[k] = b[k]; for (var k2 in o) c[k2] = o[k2]; return c; }); }
  function bk(id) { return bookings().filter(function (b) { return b.id === id; })[0]; }
  function setBk(id, patch) { var ov = st('bkOverride', {}); ov[id] = Object.assign(ov[id] || {}, patch); S.set('bkOverride', ov); }
  function myBookings() { return bookings().filter(function (b) { return b.event === ME_EVENT; }); }
  function paymentsFor(bid) { return D.payments.concat(st('newPayments', [])).filter(function (p) { return p.booking === bid; }); }
  function paidSum(bid) { return paymentsFor(bid).reduce(function (a, p) { return a + (p.status === 'successful' || p.status === 'pending' ? p.amount : 0); }, 0); }
  function dstate() { return P.state || 'normal'; }
  function lang() { return EV.lang === 'am' ? 'am' : 'en'; }
  function dt(iso) { var b = cal.both(iso, calPrimary(), lang()); return '<span class="num">' + esc(b.main) + '</span> <span class="weak tiny">(' + esc(b.sub) + ')</span>'; }
  function dtMain(iso) { return esc(cal.both(iso, calPrimary(), lang()).main); }
  var T = EV.t;

  /* ---------- chrome ---------- */
  function setTop(title, back, right) {
    top.innerHTML = (back ? '<a class="btn btn-tertiary btn-icon" href="' + back + '" aria-label="' + T('cta.back', 'Back') + '">' + I('arrow-left', 24) + '</a>' : '<a class="logo" href="#/home"><i aria-hidden="true">E</i>Eventra</a>') +
      (back ? '<h1 id="page-title">' + esc(title) + '</h1>' : '<span class="grow"></span>') + (right || '') +
      '<button class="btn btn-tertiary btn-icon" id="demo-btn" aria-label="Demo settings" type="button">' + I('sliders', 24) + '</button>';
    $('#demo-btn').addEventListener('click', demoSettings);
  }
  function setTabs(active) {
    var unread = notifs().filter(function (n) { return !n.read; }).length;
    var items = [['home', 'home', T('nav.home', 'Home')], ['events', 'calendar', T('nav.events', 'My events')], ['alerts', 'bell', T('nav.alerts', 'Alerts')], ['me', 'user', T('nav.me', 'Me')]];
    tabbar.hidden = !active;
    tabbar.innerHTML = items.map(function (i) { return '<a href="#/' + i[0] + '"' + (active === i[0] ? ' aria-current="page"' : '') + '>' + I(i[1], 24) + '<span>' + esc(i[2]) + '</span>' + (i[0] === 'alerts' && unread ? '<span class="count" aria-label="' + unread + ' unread">' + unread + '</span>' : '') + '</a>'; }).join('');
  }
  function demoSettings() {
    var net = EV.net(), ds = dstate();
    var html = '<h2 id="dlg-title">Demo settings</h2><p class="weak tiny">Prototype only. These switch states so you can see every screen.</p>' +
      '<form id="dsf" class="stack" style="margin-top:16px">' +
      sel('ds-net', 'Network', [['online', 'Online'], ['slow', 'Slow connection'], ['offline', 'Offline']], net) +
      sel('ds-state', 'Data', [['normal', 'Normal'], ['empty', 'Empty (new user)'], ['error', 'Error'], ['loading', 'Loading']], ds) +
      sel('ds-lang', 'Language', [['en', 'English'], ['am', 'አማርኛ (draft, needs native review)'], ['xx', 'Pseudo-language (layout test)']], EV.lang) +
      sel('ds-cal', 'Show first', [['ethiopian', 'Ethiopian calendar'], ['gregorian', 'Gregorian calendar']], calPrimary()) +
      '<div class="modal-actions"><button class="btn btn-primary" data-close="apply" type="submit">Apply</button><button class="btn btn-tertiary" type="button" data-close="x">Cancel</button></div></form>';
    var d = EV.dialog(html);
    $('#dsf', d).addEventListener('submit', function (e) {
      e.preventDefault();
      S.set('net', $('#ds-net', d).value); S.set('calPrimary', $('#ds-cal', d).value); EV.setLang($('#ds-lang', d).value);
      var u = new URL(location.href); u.searchParams.delete('net'); u.searchParams.delete('lang');
      var s2 = $('#ds-state', d).value; if (s2 === 'normal') u.searchParams.delete('state'); else u.searchParams.set('state', s2);
      location.href = u.toString(); if (u.search === location.search) location.reload();
    });
    function sel(id, label, opts, cur) { return '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'; }
  }
  function draftNote() { return EV.lang === 'am' ? '<div class="banner info notice-draft" role="note" style="margin-bottom:16px">' + I('info', 20) + '<div>Amharic text is a draft and needs native-speaker review.</div></div>' : ''; }
  function offlineNote() { return EV.net() === 'offline' ? '<div style="margin-bottom:16px">' + EV.offlineBanner() + '</div>' : ''; }

  /* ---------- notifications (derived) ---------- */
  function notifs() {
    var read = st('notifRead', {});
    var base = [
      { id: 'n1', icon: 'file', title: 'Lens and Light Studio sent a quote', body: 'ETB 35,000 for the Classic package. Valid until 27 Dec 2026.', at: '2 hours ago', href: '#/booking/b2' },
      { id: 'n2', icon: 'check-circle', title: 'Sheba Garden Hall confirmed your booking', body: 'The venue phone number is now visible.', at: '1 Nov', href: '#/booking/b1' },
      { id: 'n3', icon: 'clock', title: 'Task due soon: agree the guest list', body: 'Due 10 Jan 2027.', at: 'Yesterday', href: '#/event/e1' }
    ];
    if (dstate() === 'empty') return [];
    return base.map(function (n) { n.read = !!read[n.id]; return n; });
  }

  /* ---------- views ---------- */
  var views = {};

  views.onboarding = function () {
    if (P.step && !window.__obInit) { S.set('obStep', +P.step); } window.__obInit = true;
    var step = +st('obStep', 1);
    setTop('', null); tabbar.hidden = true; top.hidden = true;
    var c = '<div class="stack-l" style="padding-top:24px"><div class="steps" aria-hidden="true">' + [1, 2, 3].map(function (i) { return '<span class="' + (i <= step ? 'on' : '') + '"></span>'; }).join('') + '</div>';
    if (step === 1) {
      c += '<div><span class="logo" style="display:flex;gap:8px;align-items:center;font-weight:700;font-size:24px"><i aria-hidden="true" style="display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--brand);color:#fff;font-style:normal">E</i>Eventra</span></div>' +
        '<div><h1>Plan your wedding with trusted vendors</h1><p class="long-text weak" style="margin-top:8px">Compare vendors in Addis Ababa, get quotes and keep every booking in one place.</p></div>' +
        '<fieldset class="field"><legend>Language</legend>' + ['en:English', 'am:አማርኛ (draft)'].map(function (l) { var p = l.split(':'); return '<label class="choice choice-card"><input type="radio" name="lang" value="' + p[0] + '"' + (EV.lang === p[0] ? ' checked' : '') + '><span class="box"></span><span class="choice-text">' + esc(p[1]) + '</span></label>'; }).join('') + '</fieldset>' +
        '<div class="btn-row"><button class="btn btn-primary btn-block" id="ob-next" type="button">Continue ' + I('arrow-right', 20) + '</button></div>';
    } else if (step === 2) {
      c += '<div><h1>Your phone number</h1><p class="weak" style="margin-top:8px">We send a 6-digit code by SMS. No password to remember.</p></div>' +
        '<form id="ph-form" novalidate><div class="field"><label for="phone">Phone number</label><span class="hint" id="ph-h">Ethiopian mobile number, for example 0911 000 000</span><div class="input-group"><span class="input-affix" aria-hidden="true">+251</span><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" aria-describedby="ph-h"></div></div>' +
        '<div class="btn-row"><button class="btn btn-primary btn-block" type="submit">Send code</button></div></form>' +
        '<p class="tiny weak">Prototype: no SMS is sent. Any valid-looking number works, and the code is 123456.</p>';
    } else if (step === 3) {
      c += '<div><h1>Enter the code</h1><p class="weak" style="margin-top:8px">We sent a code to your phone.</p></div>' +
        '<form id="otp-form" novalidate><div class="field"><label for="otp">6-digit code</label><span class="hint" id="otp-h">Prototype code: 123456</span><input id="otp" name="otp" class="w-sm" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="otp-h"></div>' +
        '<div class="field"><label class="choice"><input type="checkbox" name="consent"><span class="box"></span><span class="choice-text">I agree to the <a href="#/legal" data-stop>privacy notice</a> and that Eventra shares my name and phone with a vendor only when I ask for a quote.</span></label></div>' +
        '<div class="btn-row"><button class="btn btn-primary btn-block" type="submit">Verify and continue</button></div></form>';
    }
    main.innerHTML = c + '</div>';
    if (step === 1) $('#ob-next').addEventListener('click', function () { var l = $('input[name=lang]:checked', main).value; EV.setLang(l); S.set('obStep', 2); route(); });
    if (step === 2) { var f = $('#ph-form'); EV.clearOnInput(f); f.addEventListener('submit', function (e) { e.preventDefault(); if (EV.validate(f, [{ name: 'phone', label: 'phone number', required: true, test: function (v) { return /^(\+?251|0)?9\d{8}$/.test(v.replace(/\s/g, '')) ? null : 'Enter a mobile number like 0911 000 000'; } }])) { S.set('obStep', 3); route(); } }); }
    if (step === 3) {
      var f2 = $('#otp-form'); EV.clearOnInput(f2);
      f2.addEventListener('submit', function (e) { e.preventDefault(); if (EV.validate(f2, [{ name: 'otp', label: 'code', required: true, requiredMsg: 'Enter the 6-digit code', test: function (v) { return v === '123456' ? null : 'That code is not right. Check the SMS and try again'; } }, { name: 'consent', label: 'consent', required: true, requiredMsg: 'Agree to the privacy notice to continue' }])) { S.set('session', true); S.set('obStep', 1); top.hidden = false; location.hash = '#/home'; } });
    }
    return { title: 'Welcome' };
  };

  views.home = function () {
    setTop('', null); setTabs('home');
    var ds = dstate(), ev = ds === 'empty' ? null : D.eventById(ME_EVENT), nxt = myBookings().filter(function (b) { return b.status === 'quoted'; })[0];
    var html = offlineNote() + draftNote() + '<div class="stack-l">';
    html += '<section class="hero" aria-labelledby="hero-t"><p class="tiny weak">Hello Abel</p><h1 id="hero-t">' + esc(T('home.title', 'Plan your wedding with trusted vendors')) + '</h1>' +
      '<form role="search" id="home-search" style="margin-top:16px"><div class="field" style="margin:0"><label for="q" class="sr-only">Search vendors</label><div class="input-group"><input id="q" type="search" placeholder="Search venue, caterer, photographer" style="min-width:0"><button class="btn btn-primary" type="submit" aria-label="Search">' + I('search', 20) + '</button></div></div></form></section>';
    if (ev) {
      var days = Math.round((Date.parse(ev.date) - Date.parse(D.TODAY)) / 86400000);
      html += '<section aria-labelledby="my-ev"><h2 id="my-ev" class="sr-only">Your event</h2><a class="card card-link" href="#/event/e1"><div class="row between top"><div><p class="tiny weak">Your wedding</p><p class="date-big">' + dtMain(ev.date) + '</p><p class="tiny weak">' + esc(cal.both(ev.date, calPrimary() === 'ethiopian' ? 'gregorian' : 'ethiopian', lang()).main) + '</p></div><div style="text-align:right"><p class="hero-num" style="font-size:2rem;line-height:2.5rem">' + days + '</p><p class="tiny weak">days to go</p></div></div>' +
        '<div style="margin-top:16px"></div><div class="row between tiny"><span>' + myBookings().filter(function (b) { return b.status === 'confirmed'; }).length + ' of ' + D.categories.length + ' vendor types booked</span><span class="btn btn-tertiary btn-sm" aria-hidden="true">Open ' + I('chevron-right', 16) + '</span></div></a></section>';
      if (nxt) html += '<section class="banner warning" role="note">' + I('file', 20) + '<div><b>A quote is waiting</b><br>' + esc(D.vById[nxt.vendor].name) + ' sent you ' + esc(EV.money(nxt.quote)) + '. <a href="#/booking/' + nxt.id + '">Review the quote</a></div></section>';
    } else {
      html += '<section class="card fill"><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Start your wedding plan</h2><p class="weak" style="margin:8px 0 16px">Tell us your date and guest count. We suggest what to book and when.</p><a class="btn btn-primary" href="#/event/new">Plan my wedding</a></section>';
    }
    html += '<section aria-labelledby="cats-t"><div class="row between" style="margin-bottom:16px"><h2 id="cats-t" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Find vendors</h2></div><div class="cat-grid">' +
      D.categories.map(function (c) { return '<a class="card card-link cat-tile" href="#/category/' + c.id + '"><span class="ci">' + I(c.icon, 24) + '</span><b>' + esc(c.name) + '</b><span class="tiny weak">' + D.vendors.filter(function (v) { return v.cat === c.id && v.status === 'approved'; }).length + ' vendors</span></a>'; }).join('') + '</div></section>';
    html += '<section class="card fill"><div class="row top">' + I('phone', 24) + '<div><b>Prefer to talk?</b><p class="weak">Our planning team can contact vendors for you. Call us or ask for a callback.</p><div class="btn-row" style="margin-top:8px"><button class="btn btn-secondary btn-sm" id="callback" type="button">Request a callback</button></div></div></div></section>';
    main.innerHTML = html + '</div>';
    $('#home-search').addEventListener('submit', function (e) { e.preventDefault(); location.hash = '#/category/all?q=' + encodeURIComponent($('#q').value); });
    $('#callback').addEventListener('click', function () { EV.toast('Callback requested. We will call you within 2 hours (demo).'); });
    return { title: 'Home' };
  };

  views.category = function (id, q) {
    var cat = D.catById[id] || { id: 'all', name: 'All vendors' }, qs = new URLSearchParams(q || '');
    setTop(cat.name, '#/home'); setTabs('home');
    var f = { sub: qs.get('sub') || '', sort: qs.get('sort') || 'rating', q: qs.get('q') || '' };
    var wrap = '<div class="stack">' + offlineNote() +
      '<form id="flt" class="stack-s" role="search" aria-label="Filter vendors"><div class="field" style="margin:0"><label for="fq" class="sr-only">Search by name</label><input id="fq" type="search" placeholder="Search by name" value="' + esc(f.q) + '"></div>' +
      '<div class="row wrap" style="gap:8px"><div class="field" style="margin:0;flex:1;min-width:140px"><label for="fsub" class="sr-only">Sub-city</label><select id="fsub"><option value="">All sub-cities</option>' + D.subcities.map(function (s) { return '<option' + (f.sub === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field" style="margin:0;flex:1;min-width:140px"><label for="fsort" class="sr-only">Sort by</label><select id="fsort">' + [['rating', 'Top rated'], ['priceasc', 'Price: low to high'], ['pricedesc', 'Price: high to low']].map(function (o) { return '<option value="' + o[0] + '"' + (f.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div></div></form>' +
      '<p class="weak tiny" id="res-count" role="status"></p><div id="list"></div></div>';
    main.innerHTML = wrap;
    function renderList() {
      var ds = dstate(), el = $('#list'); if (ds === 'loading') { el.innerHTML = EV.skeletonList(3); $('#res-count').textContent = ''; return; }
      if (ds === 'error') { el.innerHTML = EV.errorState('retry'); $('#retry').addEventListener('click', function () { var u = new URL(location.href); u.searchParams.delete('state'); location.href = u; location.reload(); }); return; }
      var list = D.vendors.filter(function (v) { return v.status === 'approved' && (id === 'all' || v.cat === id) && (!f.sub || v.subcity === f.sub) && (!f.q || v.name.toLowerCase().indexOf(f.q.toLowerCase()) >= 0); });
      if (ds === 'empty') list = [];
      list.sort(function (a, b) { return f.sort === 'priceasc' ? a.price - b.price : f.sort === 'pricedesc' ? b.price - a.price : (b.rating - a.rating) || (b.reviews - a.reviews); });
      $('#res-count').textContent = list.length + (list.length === 1 ? ' vendor' : ' vendors');
      if (!list.length) { el.innerHTML = EV.emptyState('No vendors match', 'Try another sub-city or clear the search. Or let our team suggest vendors for you.', '<button class="btn btn-secondary" id="clr" type="button">Clear filters</button>', 'search'); var c = $('#clr'); if (c) c.addEventListener('click', function () { location.hash = '#/category/' + id; }); return; }
      el.innerHTML = '<ul role="list" class="plain-list stack">' + list.map(function (v) { return '<li><a class="card card-link vcard" href="#/vendor/' + v.id + '">' + EV.artBox(v.id, D.catById[v.cat].art) + '<div class="body"><div class="row between top"><b class="grow">' + esc(v.name) + '</b>' + (v.verified ? '<span class="badge badge-success">' + I('shield', 14) + 'Verified</span>' : '') + '</div><p class="weak tiny row" style="gap:4px;margin-top:4px">' + I('pin', 14) + esc(v.subcity) + '<span class="dot-sep"></span>' + EV.stars(v.rating, v.reviews) + '</p><p style="margin-top:8px"><span class="weak tiny">From</span> <span class="price num">' + EV.money(v.price) + '</span> <span class="weak tiny">' + esc(v.unit) + '</span></p></div></a></li>'; }).join('') + '</ul>';
    }
    function apply() { var u = '#/category/' + id + '?' + new URLSearchParams({ sub: $('#fsub').value, sort: $('#fsort').value, q: $('#fq').value }).toString(); history.replaceState(null, '', u); f = { sub: $('#fsub').value, sort: $('#fsort').value, q: $('#fq').value }; renderList(); }
    $('#fsub').addEventListener('change', apply); $('#fsort').addEventListener('change', apply); $('#fq').addEventListener('input', apply); $('#flt').addEventListener('submit', function (e) { e.preventDefault(); });
    EV.delay(250).then(renderList);
    return { title: cat.name };
  };

  views.vendor = function (id) {
    var v = D.vById[id]; if (!v) return views.notfound();
    setTop(v.name, '#/category/' + v.cat); setTabs('home');
    var mine = myBookings().filter(function (b) { return b.vendor === id && ['confirmed', 'in_service', 'completed'].indexOf(b.status) >= 0; })[0];
    var existing = myBookings().filter(function (b) { return b.vendor === id; })[0];
    var rv = D.reviewsText;
    var html = '<div class="stack-l">' + offlineNote() + '<div class="art-box" style="height:200px;margin:-8px -16px 0;border-radius:0">' + EV.art(v.id, D.catById[v.cat].art, { eager: true, sizes: '100vw' }) + '<span class="art-tag">Sample image (fictional vendor)</span></div>' +
      '<div><div class="row top between"><h1 style="font-size:var(--fs-h3);line-height:var(--lh-h3)" class="grow">' + esc(v.name) + '</h1></div><p class="row wrap weak" style="gap:6px 12px;margin-top:8px">' + (v.verified ? '<span class="badge badge-success">' + I('shield', 14) + 'Verified by Eventra</span>' : '') + EV.stars(v.rating, v.reviews) + '<span class="row" style="gap:4px">' + I('pin', 16) + esc(v.subcity) + ', Addis Ababa</span></p>' +
      (v.responds ? '<p class="tiny weak" style="margin-top:8px">' + I('clock', 14) + ' ' + esc(v.responds) + '</p>' : '') + '</div>' +
      '<section><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">About</h2><p class="long-text" style="margin-top:8px">' + esc(v.about) + '</p><dl class="kv" style="margin-top:16px"><dt>Experience</dt><dd>' + v.years + ' years</dd><dt>Languages</dt><dd>' + esc(v.lang.join(', ')) + '</dd>' + (v.capMax ? '<dt>Capacity</dt><dd>' + v.capMin + ' to ' + v.capMax + ' guests</dd>' : '') + '</dl></section>' +
      '<section aria-labelledby="pk-t"><h2 id="pk-t" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Packages</h2><p class="tiny weak" style="margin:4px 0 16px">Prices are a guide. The vendor confirms an exact quote for your date.</p><ul role="list" class="plain-list stack">' + v.packages.map(function (p, i) { return '<li class="card flat' + (i === 1 ? '" style="border-color:var(--brand)"' : '"') + '><div class="row between top"><div><b>' + esc(p.name) + '</b>' + (i === 1 ? ' <span class="badge badge-info">Popular</span>' : '') + '<p class="tiny weak">' + esc(p.note) + '</p></div><b class="num">' + EV.money(p.price) + '</b></div></li>'; }).join('') + '</ul></section>' +
      '<section aria-labelledby="av-t"><h2 id="av-t" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Check your date</h2><div class="field" style="margin-top:8px"><label for="avd">Event date</label><input id="avd" type="date" value="2027-04-17" class="w-md"></div><p id="av-res" role="status" class="banner info">' + I('info', 20) + '<span>Pick a date to see if the vendor is free.</span></p></section>' +
      '<section aria-labelledby="ct-t"><h2 id="ct-t" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Contact</h2>' + (mine ? '<p class="row" style="gap:8px;margin-top:8px">' + I('phone', 20) + '<span class="num">' + esc(v.phone) + '</span> <span class="tiny weak">(fictional number)</span></p>' : '<div class="banner info" style="margin-top:8px">' + I('lock', 20) + '<div>The phone number is shown after your booking is confirmed. This protects vendors and you. Message them any time through Eventra.</div></div>') + '</section>' +
      '<section aria-labelledby="rv-t"><h2 id="rv-t" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Reviews</h2>' + (v.reviews < 3 ? '<p class="weak" style="margin-top:8px">This vendor is new. Ratings appear after 3 reviews.</p>' : '<ul role="list" class="plain-list stack" style="margin-top:16px">' + rv.map(function (r) { return '<li class="card flat"><div class="row between"><b>' + esc(r[0]) + '</b><span class="rating">' + I('star', 16) + r[1] + '<span class="sr-only"> out of 5</span></span></div><p style="margin-top:4px">' + esc(r[2]) + '</p><p class="tiny weak" style="margin-top:4px">' + dt(r[3]) + ' · Verified booking</p></li>'; }).join('') + '</ul>') + '</section></div>' +
      '<div class="sticky-cta">' + (existing ? '<a class="btn btn-secondary grow" href="#/booking/' + existing.id + '">View your request</a>' : '<a class="btn btn-primary grow" href="#/quote/' + v.id + '">' + esc(T('cta.request', 'Request a quote')) + '</a>') + '</div>';
    main.innerHTML = html;
    $('#avd').addEventListener('change', function () {
      var d = this.value, res = $('#av-res'); if (!d) return;
      var busy = (v.id === 'v1' && d === '2027-04-17') ? false : (parseInt(d.slice(-2), 10) % 7 === 0);
      res.className = 'banner ' + (busy ? 'warning' : 'success'); res.innerHTML = I(busy ? 'alert' : 'check-circle', 20) + '<span>' + (busy ? 'This date looks taken. Ask the vendor for another date.' : 'This date looks free. The vendor confirms it when they reply.') + '</span>';
    });
    return { title: v.name };
  };

  views.quote = function (vid) {
    var v = D.vById[vid]; if (!v) return views.notfound();
    setTop('Request a quote', '#/vendor/' + vid); tabbar.hidden = true;
    var ev = D.eventById(ME_EVENT);
    main.innerHTML = '<div class="stack-l"><div class="card fill row">' + EV.artBox(v.id, D.catById[v.cat].art, '', { sizes: '64px' }).replace('class="art-box ', 'style="width:64px;height:64px;flex:none" class="art-box ') + '<div><b>' + esc(v.name) + '</b><p class="tiny weak">' + esc(D.catById[v.cat].name) + ' · ' + esc(v.subcity) + '</p></div></div>' +
      '<form id="qf" novalidate><div class="field"><label for="qd">Event date</label><span class="hint">From your wedding plan</span><input id="qd" name="qd" type="date" value="' + ev.date + '" class="w-md"></div>' +
      '<div class="field"><label for="qg">Number of guests</label><input id="qg" name="qg" type="number" min="1" inputmode="numeric" class="w-sm" value="' + ev.guests + '"></div>' +
      '<fieldset class="field"><legend>Package you are interested in</legend>' + v.packages.map(function (p, i) { return '<label class="choice choice-card"><input type="radio" name="pk" value="' + p.name + '"' + (i === 1 ? ' checked' : '') + '><span class="box"></span><span class="choice-text">' + esc(p.name) + ' <small>' + EV.money(p.price) + ' · ' + esc(p.note) + '</small></span></label>'; }).join('') + '</fieldset>' +
      '<div class="field"><label for="qn">Notes for the vendor <span class="opt">(optional)</span></label><span class="hint">Anything special, like fasting-day menus or a venue visit.</span><textarea id="qn" name="qn" rows="4" maxlength="500"></textarea></div>' +
      '<div class="banner info" style="margin-bottom:24px">' + I('lock', 20) + '<div>Eventra shares your name and event date with this vendor. Your phone number stays private until you confirm a booking.</div></div>' +
      '<div class="btn-row"><button class="btn btn-primary btn-block" type="submit">Send request</button></div></form></div>';
    var f = $('#qf'); EV.clearOnInput(f);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!EV.validate(f, [{ name: 'qd', label: 'event date', required: true, requiredMsg: 'Choose your event date', test: function (x) { return x < D.TODAY ? 'Choose a date in the future' : null; } }, { name: 'qg', label: 'guest count', required: true, requiredMsg: 'Enter how many guests', test: function (x) { return +x >= 1 && +x <= 5000 ? null : 'Enter a number between 1 and 5,000'; } }])) return;
      if (EV.net() === 'offline') { EV.toast('You are offline. Your request is saved and will send when you reconnect.'); }
      var nb = st('newBookings', []); var id = 'bn' + (nb.length + 1);
      nb.push({ id: id, ref: 'EVT-26' + (100 + nb.length), event: ME_EVENT, vendor: vid, status: 'requested', total: 0, deposit: 0, paid: 0, date: $('#qd').value, pkg: $('input[name=pk]:checked', f).value, requestedAt: D.TODAY, via: 'self' });
      S.set('newBookings', nb); location.hash = '#/booking/' + id + '?sent=1';
    });
    return { title: 'Request a quote' };
  };

  var phases = [['requested', 'Request sent'], ['quoted', 'Quote received'], ['awaiting_deposit', 'Deposit'], ['confirmed', 'Confirmed'], ['completed', 'Completed']];
  views.booking = function (id, q) {
    var b = bk(id); if (!b) return views.notfound();
    var v = D.vById[b.vendor], qs = new URLSearchParams(q || '');
    setTop(v.name, '#/event/' + b.event); setTabs('events');
    var paid = paidSum(b.id), due = Math.max(0, b.total - paid), depDue = Math.max(0, b.deposit - paid);
    var idx = { requested: 0, quoted: 1, awaiting_deposit: 2, confirmed: 3, in_service: 3, completed: 4 }[b.status];
    var html = '<div class="stack-l">' + offlineNote() + (qs.get('sent') ? '<div class="banner success" role="status">' + I('check-circle', 20) + '<div><b>Request sent.</b> ' + esc(v.name) + ' usually replies ' + esc((v.responds || 'within a day').replace('Usually replies ', '')) + '. We will notify you.</div></div>' : '') +
      '<div class="row between top"><div><p class="tiny weak">Booking ' + esc(b.ref) + '</p><h1 style="font-size:var(--fs-h3);line-height:var(--lh-h3)">' + esc(v.name) + '</h1><p class="weak">' + esc(b.pkg || 'Package') + ' · ' + dt(b.date) + '</p></div>' + EV.badge(b.status) + '</div>';
    if (idx != null) html += '<ol class="timeline" aria-label="Booking progress">' + phases.map(function (p, i) { return '<li class="' + (i < idx ? 'done' : i === idx ? 'now' : '') + '"><span class="tl-dot" aria-hidden="true">' + (i < idx ? I('check', 14) : '') + '</span><b>' + esc(p[1]) + '</b>' + (i === idx ? ' <span class="sr-only">(current step)</span>' : '') + '</li>'; }).join('') + '</ol>';
    if (b.status === 'requested') html += '<div class="banner info">' + I('clock', 20) + '<div><b>Waiting for the vendor.</b> They have received your request. Our team follows up if they are slow.' + (b.via === 'concierge' ? ' <span class="badge badge-neutral">Handled by planning team</span>' : '') + '</div></div>';
    if (b.status === 'quoted') {
      html += '<section class="card" aria-labelledby="qt"><h2 id="qt" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Quote</h2><dl class="kv" style="margin-top:16px"><dt>' + esc(b.pkg || 'Package') + '</dt><dd class="num">' + EV.money(b.quote) + '</dd><dt>Deposit to confirm (20%)</dt><dd class="num">' + EV.money(b.deposit) + '</dd><dt>Valid until</dt><dd>' + dtMain(b.quoteValid || '2026-12-27') + '</dd></dl><div class="banner info" style="margin-top:16px">' + I('info', 20) + '<div>You pay the vendor directly. Eventra does not hold your money.</div></div>' +
        '<div class="btn-row" style="margin-top:24px"><button class="btn btn-primary" id="acc" type="button">Accept this quote</button><button class="btn btn-secondary" id="dec" type="button">Decline</button></div></section>';
    }
    if (['awaiting_deposit', 'confirmed', 'in_service', 'completed'].indexOf(b.status) >= 0) {
      html += '<section class="card" aria-labelledby="pm"><h2 id="pm" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Payments</h2><dl class="kv" style="margin:16px 0"><dt>Agreed price</dt><dd class="num">' + EV.money(b.total) + '</dd><dt>Recorded so far</dt><dd class="num">' + EV.money(paid) + '</dd><dt>Still to pay vendor</dt><dd class="num">' + EV.money(due) + '</dd></dl>' + EV.charts.segments([{ name: 'Recorded', value: Math.max(paid, 0.0001), color: 'var(--brand)' }, { name: 'Remaining', value: Math.max(due, 0.0001), color: 'var(--stroke-weak)' }], 'Payment progress').outerHTML +
        (paymentsFor(b.id).length ? '<ul role="list" class="plain-list" style="margin-top:16px">' + paymentsFor(b.id).map(function (p) { return '<li class="row between" style="padding:8px 0;border-top:1px solid var(--stroke-weak)"><span>' + esc(EV.methods[p.method]) + ' <span class="weak tiny">' + esc(p.ref) + ' · ' + dtMain(p.date) + '</span></span><span class="row" style="gap:8px"><b class="num">' + EV.money(p.amount) + '</b>' + EV.badge(p.status) + '</span></li>'; }).join('') + '</ul>' : '') +
        (due > 0 ? '<div class="btn-row" style="margin-top:16px"><a class="btn btn-primary" href="#/pay/' + b.id + '">Record a payment</a></div><p class="tiny weak" style="margin-top:8px">Paid the vendor already? Tell us here so your plan stays correct.</p>' : '') + '</section>';
    }
    if (b.status === 'disputed') html += '<div class="banner error">' + I('alert', 20) + '<div><b>Dispute open.</b> ' + esc(b.dispute) + ' Our team will contact you within 1 working day.</div></div>';
    /* messages */
    var msgs = (D.messages[b.id] || []).concat(st('msgs:' + b.id, []));
    html += '<section aria-labelledby="ms-t"><h2 id="ms-t" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Messages</h2><ul role="list" class="plain-list stack" id="msgs" style="margin:16px 0">' + (msgs.length ? msgs.map(msgHtml).join('') : '<li class="weak">No messages yet. Ask the vendor a question.</li>') + '</ul>' +
      '<form id="mf" novalidate><div class="field"><label for="mt">Message to ' + esc(v.name) + '</label><span class="hint">Do not share bank or card details in messages.</span><textarea id="mt" name="mt" rows="3" maxlength="1000"></textarea></div><button class="btn btn-secondary" type="submit">' + I('send', 18) + ' Send message</button></form></section>';
    if (['confirmed', 'awaiting_deposit', 'requested', 'quoted'].indexOf(b.status) >= 0) html += '<section class="stack-s"><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Need to change something?</h2><div class="btn-row"><button class="btn btn-tertiary" id="cancel" type="button">Cancel this booking</button><button class="btn btn-tertiary" id="report" type="button">Report a problem</button></div></section>';
    if (b.status === 'completed') html += '<section class="card fill"><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">How was ' + esc(v.name) + '?</h2><p class="weak" style="margin:8px 0 16px">Your review helps other couples. Only verified bookings can review.</p><a class="btn btn-primary" href="#/review/' + b.id + '">Write a review</a></section>';
    main.innerHTML = html + '</div>';
    function msgHtml(m) { return '<li class="card flat" style="' + (m.from === 'customer' ? 'background:var(--brand-tint);border-color:var(--brand-tint-3);margin-left:24px' : 'margin-right:24px') + '"><p class="tiny weak"><b>' + esc(m.who) + '</b> · ' + esc(m.at) + '</p><p>' + esc(m.text) + '</p></li>'; }
    var acc = $('#acc'); if (acc) acc.addEventListener('click', function () { EV.confirm({ title: 'Accept this quote?', body: 'The vendor holds your date. You then pay the ' + EV.money(b.deposit) + ' deposit directly to them and record it here.', confirm: 'Accept quote', cancel: 'Not yet' }).then(function (ok) { if (ok) { setBk(b.id, { status: 'awaiting_deposit' }); EV.toast('Quote accepted. Date held for 3 days.'); route(); } }); });
    var dec = $('#dec'); if (dec) dec.addEventListener('click', function () { EV.confirm({ title: 'Decline this quote?', body: 'The vendor will be told. You can request another quote later.', confirm: 'Decline quote', cancel: 'Keep quote', danger: true }).then(function (ok) { if (ok) { setBk(b.id, { status: 'declined' }); EV.toast('Quote declined'); route(); } }); });
    var can = $('#cancel'); if (can) can.addEventListener('click', function () {
      var penalty = paid > 0 ? (Date.parse(b.date) - Date.parse(D.TODAY) > 14 * 86400000 ? 0 : Math.round(paid * 0.3)) : 0;
      EV.confirm({ title: 'Cancel this booking?', bodyHtml: (paid > 0 ? 'You paid ' + esc(EV.money(paid)) + '. Based on the cancellation terms, the vendor keeps <b>' + esc(EV.money(penalty)) + '</b> and refunds <b>' + esc(EV.money(paid - penalty)) + '</b> to you. Eventra helps follow it up, but the refund comes from the vendor.' : 'No money has been recorded, so there is no cost to cancel.') + ' This cannot be undone.', confirm: 'Yes, cancel booking', cancel: 'Keep booking', danger: true }).then(function (ok) { if (ok) { setBk(b.id, { status: 'cancelled' }); EV.toast('Booking cancelled'); route(); } });
    });
    var rep = $('#report'); if (rep) rep.addEventListener('click', function () { var d = EV.dialog('<h2 id="dlg-title">Report a problem</h2><form id="rf" novalidate><div class="field"><label for="rt">What happened?</label><textarea id="rt" name="rt" rows="4"></textarea></div><div class="modal-actions"><button class="btn btn-primary" type="submit">Send report</button><button class="btn btn-tertiary" type="button" data-close="x">Cancel</button></div></form>'); var rf = $('#rf', d); rf.addEventListener('submit', function (e) { e.preventDefault(); if (EV.validate(rf, [{ name: 'rt', label: 'a description', required: true, requiredMsg: 'Describe the problem so we can help' }])) { setBk(b.id, { status: 'disputed', dispute: $('#rt', d).value.trim() }); d.close('ok'); EV.toast('Report sent. A team member will contact you.'); route(); } }); });
    var mf = $('#mf'); mf.addEventListener('submit', function (e) { e.preventDefault(); if (!EV.validate(mf, [{ name: 'mt', label: 'a message', required: true, requiredMsg: 'Write a message first' }])) return; var a = st('msgs:' + b.id, []); a.push({ from: 'customer', who: 'You', text: $('#mt').value.trim(), at: 'Just now' }); S.set('msgs:' + b.id, a); EV.toast(EV.net() === 'offline' ? 'Offline: message will send when you reconnect' : 'Message sent'); route(); });
    return { title: 'Booking ' + b.ref };
  };

  views.pay = function (id) {
    var b = bk(id); if (!b) return views.notfound(); var v = D.vById[b.vendor];
    setTop('Record a payment', '#/booking/' + id); tabbar.hidden = true;
    var due = Math.max(0, b.total - paidSum(b.id));
    main.innerHTML = '<div class="stack-l"><div class="banner info" role="note">' + I('info', 20) + '<div><b>Eventra does not hold your money.</b> Pay ' + esc(v.name) + ' yourself, then record it here. Never send money to an Eventra staff member.</div></div>' +
      '<dl class="kv"><dt>Vendor</dt><dd>' + esc(v.name) + '</dd><dt>Still to pay vendor</dt><dd class="num">' + EV.money(due) + '</dd></dl>' +
      '<form id="pf" novalidate><div class="field"><label for="am">Amount you paid (ETB)</label><input id="am" name="am" type="number" inputmode="decimal" min="1" step="0.01" class="w-md"></div>' +
      '<fieldset class="field"><legend>How did you pay?</legend>' + Object.keys(EV.methods).map(function (k, i) { return '<label class="choice choice-card"><input type="radio" name="pm" value="' + k + '"' + (i === 0 ? ' checked' : '') + '><span class="box"></span><span class="choice-text">' + esc(EV.methods[k]) + '</span></label>'; }).join('') + '</fieldset>' +
      '<div class="field"><label for="rf">Transaction reference</label><span class="hint" id="rf-h">The code in your Telebirr, CBE Birr or bank message. Cash payments: write the receipt number.</span><input id="rf" name="rf" type="text" class="w-md" autocomplete="off" aria-describedby="rf-h"></div>' +
      '<div class="field"><label for="pd">Date paid</label><input id="pd" name="pd" type="date" value="' + D.TODAY + '" max="' + D.TODAY + '" class="w-md"></div>' +
      '<div class="field"><label for="ph">Photo of receipt <span class="opt">(optional)</span></label><span class="hint">Helps our team check it faster. JPG or PNG, up to 5 MB.</span><input id="ph" name="ph" type="file" accept="image/jpeg,image/png"></div>' +
      '<div class="btn-row"><button class="btn btn-primary btn-block" type="submit">Record payment</button></div><p class="tiny weak" style="margin-top:8px">The vendor is asked to confirm. Until then it shows as pending.</p></form></div>';
    var f = $('#pf'); EV.clearOnInput(f);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var dup = D.payments.concat(st('newPayments', [])).some(function (p) { return p.ref.toLowerCase() === (f.elements.rf.value || '').trim().toLowerCase(); });
      if (!EV.validate(f, [{ name: 'am', label: 'amount', required: true, requiredMsg: 'Enter the amount you paid', test: function (x) { return +x > 0 ? (+x * 100 > due + 1 ? 'That is more than the ' + EV.money(due) + ' still to pay' : null) : 'Enter an amount above 0'; } },
        { name: 'rf', label: 'reference', required: true, requiredMsg: 'Enter the transaction reference', test: function (x) { return dup ? 'This reference is already recorded. Check the code in your payment message' : (x.length < 4 ? 'The reference looks too short' : null); } },
        { name: 'pd', label: 'date', required: true, requiredMsg: 'Choose the date you paid' }])) return;
      var np = st('newPayments', []); np.push({ id: 'pn' + (np.length + 1), booking: b.id, amount: Math.round(+f.elements.am.value * 100), method: $('input[name=pm]:checked', f).value, ref: f.elements.rf.value.trim(), date: f.elements.pd.value, status: 'pending', paidTo: 'vendor' });
      S.set('newPayments', np);
      /* FR-BKG-07: only payments the vendor or staff confirmed can confirm the booking. A new payment is pending, so the booking stays awaiting_deposit. */
      var okNow = paymentsFor(b.id).reduce(function (t, x) { return t + (x.status === 'successful' ? x.amount : 0); }, 0); if (b.status === 'awaiting_deposit' && okNow >= b.deposit) setBk(b.id, { status: 'confirmed' });
      location.hash = '#/receipt/' + b.id;
    });
    return { title: 'Record a payment' };
  };

  views.receipt = function (id) {
    var b = bk(id), v = D.vById[b.vendor], last = paymentsFor(id).slice(-1)[0];
    setTop('Payment recorded', null); setTabs('events');
    main.innerHTML = '<div class="stack-l" style="text-align:center;padding-top:24px"><div style="color:var(--success)">' + I('check-circle', 64) + '</div><div><h1 style="font-size:var(--fs-h3);line-height:var(--lh-h3)">We recorded your payment</h1><p class="weak" style="margin-top:8px">' + esc(v.name) + ' will confirm it. Until then it shows as pending.</p></div>' +
      '<div class="card" style="text-align:left"><dl class="kv"><dt>Amount</dt><dd class="num">' + EV.money(last.amount) + '</dd><dt>Method</dt><dd>' + esc(EV.methods[last.method]) + '</dd><dt>Reference</dt><dd class="num">' + esc(last.ref) + '</dd><dt>Status</dt><dd>' + EV.badge(last.status) + '</dd></dl></div>' +
      (b.status === 'confirmed' ? '<div class="banner success" style="text-align:left">' + I('check-circle', 20) + '<div><b>Booking confirmed.</b> Deposit received. The vendor phone number is now visible on their page.</div></div>' : '') +
      '<div class="btn-row" style="justify-content:center"><a class="btn btn-primary" href="#/booking/' + id + '">Back to booking</a></div></div>';
    return { title: 'Payment recorded' };
  };

  views.events = function () {
    setTop('', null); setTabs('events');
    var ds = dstate();
    var html = '<div class="page-head"><h1>My events</h1></div>';
    if (ds === 'empty') html += EV.emptyState('No events yet', 'Create your wedding plan and we will suggest what to book and when.', '<a class="btn btn-primary" href="#/event/new">Plan my wedding</a>', 'calendar');
    else { var ev = D.eventById(ME_EVENT); html += '<a class="card card-link" href="#/event/e1"><div class="row between top"><div><b>' + esc(ev.name) + '</b><p class="weak">' + dt(ev.date) + '</p><p class="tiny weak">' + ev.guests + ' guests · ' + esc(ev.subcity) + '</p></div>' + EV.badge(ev.status) + '</div></a><div style="margin-top:24px"><a class="btn btn-secondary" href="#/event/new">' + I('plus', 20) + ' New event</a></div>'; }
    main.innerHTML = offlineNote() + html;
    return { title: 'My events' };
  };

  /* Dual-calendar date field: Gregorian date input + Ethiopian day/month/year selects, kept in sync */
  function dualDate(idp, iso) {
    var e = cal.gregToEth.apply(null, iso.split('-').map(Number)), names = cal.ethMonthNames(lang());
    return '<fieldset class="field" id="' + idp + '"><legend>Event date</legend><span class="hint">Pick in either calendar. We show both.</span><div class="datepair"><div class="field" style="margin:0"><label for="' + idp + 'g">Gregorian</label><input type="date" id="' + idp + 'g" name="' + idp + 'g" value="' + iso + '" class="w-md" min="' + D.TODAY + '"></div>' +
      '<div><span class="label" style="display:block;font-weight:700;margin-bottom:4px" id="' + idp + 'el">Ethiopian (E.C.)</span><div class="row" style="gap:8px;flex-wrap:wrap" role="group" aria-labelledby="' + idp + 'el"><div><label for="' + idp + 'd" class="sr-only">Day</label><select id="' + idp + 'd" style="min-width:72px" class="input">' + Array.apply(null, Array(30)).map(function (_, i) { return '<option' + (i + 1 === e.d ? ' selected' : '') + '>' + (i + 1) + '</option>'; }).join('') + '</select></div><div><label for="' + idp + 'm" class="sr-only">Month</label><select id="' + idp + 'm" class="input">' + names.map(function (n, i) { return '<option value="' + (i + 1) + '"' + (i + 1 === e.m ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div><div><label for="' + idp + 'y" class="sr-only">Year</label><select id="' + idp + 'y" class="input" style="min-width:96px">' + [2019, 2020, 2021].map(function (y) { return '<option' + (y === e.y ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select></div></div></div></div><p id="' + idp + 'o" class="banner info" role="status" style="margin-top:16px">' + I('calendar', 20) + '<span></span></p></fieldset>';
  }
  function wireDual(idp) {
    var g = $('#' + idp + 'g'), d = $('#' + idp + 'd'), m = $('#' + idp + 'm'), y = $('#' + idp + 'y'), o = $('#' + idp + 'o span');
    function out() { var iso = g.value; o.textContent = iso ? cal.fmtGreg(iso, 'en-GB') + ' = ' + cal.fmtEth(iso, lang()) + ' E.C.' : 'Choose a date'; }
    function fixDays() { var n = cal.daysInEthMonth(+y.value, +m.value); Array.prototype.forEach.call(d.options, function (op) { op.hidden = +op.value > n; op.disabled = +op.value > n; }); if (+d.value > n) d.value = n; }
    g.addEventListener('change', function () { if (!g.value) return out(); var e = cal.gregToEth.apply(null, g.value.split('-').map(Number)); y.value = e.y; m.value = e.m; fixDays(); d.value = e.d; out(); });
    [d, m, y].forEach(function (x) { x.addEventListener('change', function () { fixDays(); var gr = cal.ethToGreg(+y.value, +m.value, +d.value); g.value = cal.isoOf(gr.y, gr.m, gr.d); out(); }); });
    fixDays(); out();
  }

  views.newevent = function () {
    setTop('Plan your wedding', '#/events'); tabbar.hidden = true;
    var step = +(P.step || 1);
    main.innerHTML = '<div class="stack-l"><form id="ef" novalidate><div class="field"><label for="en">Event name</label><span class="hint">For example, “Abel and Meron’s wedding”</span><input id="en" name="en" type="text" autocomplete="off"></div>' + dualDate('dd', '2027-04-17') +
      '<div class="field"><label for="eg">Estimated guests</label><span class="hint">A guess is fine. You can change it later.</span><div class="stepper"><button type="button" class="btn btn-secondary btn-icon" id="gm" aria-label="50 fewer guests">' + I('minus', 20) + '</button><input id="eg" name="eg" type="number" class="w-xs" value="300" min="1" style="text-align:center"><button type="button" class="btn btn-secondary btn-icon" id="gp" aria-label="50 more guests">' + I('plus', 20) + '</button></div></div>' +
      '<div class="field"><label for="es">Area</label><select id="es" name="es">' + D.subcities.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="eb">Budget (ETB) <span class="opt">(optional)</span></label><span class="hint">We use it to suggest a split across vendor types.</span><input id="eb" name="eb" type="number" inputmode="numeric" class="w-md"></div>' +
      '<div class="btn-row"><button class="btn btn-primary btn-block" type="submit">Create my plan</button><button type="submit" class="btn btn-tertiary" id="draft" formnovalidate>Save as draft</button></div></form></div>';
    wireDual('dd');
    $('#gm').addEventListener('click', function () { var i = $('#eg'); i.value = Math.max(1, (+i.value || 0) - 50); }); $('#gp').addEventListener('click', function () { var i = $('#eg'); i.value = (+i.value || 0) + 50; });
    var f = $('#ef'); EV.clearOnInput(f); var asDraft = false; $('#draft').addEventListener('click', function () { asDraft = true; });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var dr = asDraft; asDraft = false;
      if (dr) { EV.toast('Saved as draft. Finish it any time from My events.'); location.hash = '#/events'; return; }
      if (!EV.validate(f, [{ name: 'en', label: 'event name', required: true, requiredMsg: 'Give your event a name' }, { name: 'ddg', label: 'date', required: true, requiredMsg: 'Choose your event date', test: function (x) { return x < D.TODAY ? 'Choose a date in the future' : null; } }, { name: 'eg', label: 'guests', required: true, requiredMsg: 'Enter the number of guests', test: function (x) { return +x >= 1 ? null : 'Enter at least 1 guest'; } }])) return;
      EV.toast('Plan created. Here is your checklist.'); location.hash = '#/event/e1';
    });
    return { title: 'Plan your wedding' };
  };

  views.event = function (id, q) {
    if (id === 'new') return views.newevent();
    var ev = D.eventById(id); if (!ev || id !== ME_EVENT) return views.notfound();
    setTop(ev.name, '#/events'); setTabs('events');
    var tab = (new URLSearchParams(q || '').get('tab')) || 'overview', ds = dstate();
    var tabs = [['overview', 'Overview'], ['vendors', 'Vendors'], ['tasks', 'Tasks'], ['budget', 'Budget'], ['guests', 'Guests']];
    main.innerHTML = '<div class="stack">' + offlineNote() + '<div class="tabs" role="tablist" aria-label="Event sections">' + tabs.map(function (t) { return '<button role="tab" id="tab-' + t[0] + '" aria-controls="pnl" aria-selected="' + (t[0] === tab) + '" tabindex="' + (t[0] === tab ? 0 : -1) + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div id="pnl" role="tabpanel" aria-labelledby="tab-' + tab + '" tabindex="0"></div></div>';
    var pnl = $('#pnl'), bs = myBookings().filter(function (b) { return !['declined', 'expired'].includes(b.status); });
    var doneT = st('tasksDone', {}); var tasks = D.tasks.map(function (t) { return Object.assign({}, t, { done: t.done || !!doneT[t.id] }); });
    if (ds === 'loading') pnl.innerHTML = EV.skeletonList(2);
    else if (ds === 'error') { pnl.innerHTML = EV.errorState('retry'); $('#retry').addEventListener('click', function () { var u = new URL(location.href); u.searchParams.delete('state'); location.href = u; location.reload(); }); }
    else if (tab === 'overview') {
      var spent = D.budgetLines.reduce(function (a, l) { return a + l.actual; }, 0), days = Math.round((Date.parse(ev.date) - Date.parse(D.TODAY)) / 86400000);
      pnl.innerHTML = '<div class="stack-l" style="margin-top:16px"><div class="card"><p class="tiny weak">Event date</p><p class="date-big">' + dtMain(ev.date) + '</p><p class="weak">' + esc(cal.both(ev.date, calPrimary() === 'ethiopian' ? 'gregorian' : 'ethiopian', lang()).main) + ' · <b>' + days + ' days to go</b></p><p class="weak tiny" style="margin-top:8px">' + ev.guests + ' guests · ' + esc(ev.subcity) + '</p></div>' +
        '<div class="card"><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Budget</h2><p class="weak" style="margin:4px 0 16px"><b class="num">' + EV.money(spent) + '</b> recorded of ' + EV.money(ev.budget) + '</p></div>' +
        '<div><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Next steps</h2><ul role="list" class="plain-list card list-card" style="margin-top:12px">' + tasks.filter(function (t) { return !t.done; }).slice(0, 3).map(function (t) { return '<li><a class="list-item" href="#/event/e1?tab=tasks">' + I('clock', 24) + '<span class="grow"><b>' + esc(t.title) + '</b><br><span class="tiny weak">Due ' + dtMain(t.due) + '</span></span>' + I('chevron-right', 20) + '</a></li>'; }).join('') + '</ul></div>' +
        '<div><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Still to find</h2><p class="weak" style="margin:4px 0 12px">You have not requested these yet.</p><div class="chip-row">' + D.categories.filter(function (c) { return !bs.some(function (b) { return D.vById[b.vendor].cat === c.id; }); }).map(function (c) { return '<a class="chip" href="#/category/' + c.id + '" style="text-decoration:none">' + I(c.icon, 16) + esc(c.name) + '</a>'; }).join('') + '</div></div></div>';
    } else if (tab === 'vendors') {
      pnl.innerHTML = '<div style="margin-top:16px">' + (bs.length ? '<ul role="list" class="plain-list card list-card">' + bs.map(function (b) { var v = D.vById[b.vendor]; return '<li><a class="list-item" href="#/booking/' + b.id + '"><span class="avatar" aria-hidden="true">' + esc(v.name.slice(0, 2)) + '</span><span class="grow"><b>' + esc(v.name) + '</b><br><span class="tiny weak">' + esc(D.catById[v.cat].name) + (b.total ? ' · ' + EV.money(b.total) : '') + '</span></span>' + EV.badge(b.status) + '</a></li>'; }).join('') + '</ul>' : EV.emptyState('No vendors yet', 'Request quotes to start building your team.', '<a class="btn btn-primary" href="#/home">Find vendors</a>', 'store')) + '</div>';
    } else if (tab === 'tasks') {
      pnl.innerHTML = '<div style="margin-top:16px"><p class="weak" id="tprog" role="status"></p><div id="tbar"></div><fieldset class="field" style="margin-top:16px"><legend class="sr-only">Planning tasks</legend>' + tasks.map(function (t) { return '<label class="choice"><input type="checkbox" data-task="' + t.id + '"' + (t.done ? ' checked' : '') + '><span class="box"></span><span class="choice-text"><span' + (t.done ? ' style="text-decoration:line-through;color:var(--text-weak)"' : '') + '>' + esc(t.title) + '</span><small>' + esc(t.phase) + ' · due ' + dtMain(t.due) + '</small></span></label>'; }).join('') + '</fieldset></div>';
      var upd = function () { var n = EV.$$('[data-task]', pnl).filter(function (x) { return x.checked; }).length; $('#tprog').textContent = n + ' of ' + tasks.length + ' done'; var bar = $('#tbar'); bar.innerHTML = ''; bar.appendChild(EV.charts.meter(n, tasks.length, 'Tasks done')); };
      upd();
      EV.$$('[data-task]', pnl).forEach(function (c) { c.addEventListener('change', function () { var d = st('tasksDone', {}); d[c.getAttribute('data-task')] = c.checked; S.set('tasksDone', d); route(); setTimeout(function () { var el = $('[data-task="' + c.getAttribute('data-task') + '"]'); if (el) el.focus(); }, 0); }); });
    } else if (tab === 'budget') {
      var tot = D.budgetLines.reduce(function (a, l) { return a + l.planned; }, 0);
      pnl.innerHTML = '<div class="stack-l" style="margin-top:16px"><div class="card"><p class="tiny weak">Planned budget</p><p class="date-big num">' + EV.money(tot) + '</p><p class="weak tiny">Suggested split for a ' + ev.guests + '-guest wedding. Edit it to match your plan.</p></div><ul role="list" class="plain-list stack">' + D.budgetLines.map(function (l) { var c = D.catById[l.cat], p = Math.round(l.actual / l.planned * 100); return '<li class="card flat"><div class="row between"><b>' + esc(c.name) + '</b><span class="num tiny">' + EV.money(l.actual, { bare: true }) + ' of ' + EV.money(l.planned) + '</span></div><div style="margin-top:8px" data-meter="' + l.actual + ':' + l.planned + ':' + esc(c.name) + '"></div></li>'; }).join('') + '</ul></div>';
      EV.$$('[data-meter]', pnl).forEach(function (m) { var p = m.getAttribute('data-meter').split(':'); m.appendChild(EV.charts.meter(+p[0], +p[1], p[2] + ' budget used')); });
    } else if (tab === 'guests') {
      var gs = D.guests, ci = st('checkins', {}); var counts = { accepted: 0, declined_rsvp: 0, tentative: 0, pending: 0 }; gs.forEach(function (g) { counts[g.status] += g.party; });
      pnl.innerHTML = '<div class="stack-l" style="margin-top:16px"><div class="card"><div class="row between wrap"><div><p class="tiny weak">Replies (people)</p><p class="date-big">' + counts.accepted + ' coming</p></div><div class="btn-row"><button class="btn btn-secondary btn-sm" id="share" type="button">' + I('share', 18) + ' Share invite</button><a class="btn btn-secondary btn-sm" href="rsvp.html?ev=e1" target="_blank" rel="noopener">' + I('external', 18) + ' Preview invite<span class="sr-only"> (opens in a new tab)</span></a></div></div><div style="margin-top:16px" id="gseg"></div><p class="tiny weak" style="margin-top:8px">' + counts.accepted + ' coming · ' + counts.tentative + ' maybe · ' + counts.declined_rsvp + ' declined · ' + counts.pending + ' no reply</p></div>' +
        '<div class="btn-row"><a class="btn btn-primary" href="#/checkin/e1">' + I('qr', 20) + ' Check-in mode</a></div>' +
        '<div class="table-wrap" tabindex="0" role="region" aria-label="Guest list, scrolls sideways"><table class="table"><caption class="sr-only">Guest list (fictional names)</caption><thead><tr><th scope="col">Guest</th><th scope="col">Reply</th></tr></thead><tbody>' + gs.map(function (g) { return '<tr><th scope="row" style="position:static;background:none;font-weight:700">' + esc(g.name) + '<br><span class="tiny weak" style="font-weight:400">' + esc(g.side) + ' · party of ' + g.party + (g.table ? ' · table ' + esc(g.table.slice(1)) : '') + '</span></th><td>' + EV.badge(g.status) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
      $('#gseg').appendChild(EV.charts.segments([{ name: 'Coming', value: counts.accepted, color: 'var(--success)' }, { name: 'Maybe', value: counts.tentative, color: 'var(--warning-stroke)' }, { name: 'Declined', value: counts.declined_rsvp, color: 'var(--error-stroke)' }, { name: 'No reply', value: counts.pending, color: 'var(--stroke-weak)' }], 'Guest replies'));
      $('#share').addEventListener('click', function () { var link = 'https://eventra.example/rsvp/DEMO-' + ev.id; EV.dialog('<h2 id="dlg-title">Share your invitation</h2><p class="weak">Opens your phone’s share sheet so you can send it by WhatsApp, Telegram or SMS. This demo link goes nowhere.</p><div class="field" style="margin-top:16px"><label for="lk">Invitation link</label><input id="lk" type="text" readonly value="' + esc(link) + '"></div><div class="modal-actions"><button class="btn btn-primary" id="cp" type="button">' + I('copy', 18) + ' Copy link</button><button class="btn btn-tertiary" type="button" data-close="x">Close</button></div>'); $('#cp').addEventListener('click', function () { EV.toast('Link copied (demo)'); }); });
    }
    var tl = EV.tabs($('.tabs', main), function (t) { var u = '#/event/' + id + '?tab=' + t.getAttribute('data-t'); if (location.hash !== u) { history.replaceState(null, '', u); route(true); setTimeout(function () { var x = $('#tab-' + t.getAttribute('data-t')); if (x) x.focus(); }, 0); } });
    return { title: ev.name };
  };

  views.checkin = function (id) {
    setTop('Check-in', '#/event/e1?tab=guests'); tabbar.hidden = true;
    var ci = st('checkins', {}), gs = D.guests.filter(function (g) { return g.status === 'accepted'; });
    var n = Object.keys(ci).length;
    main.innerHTML = '<div class="stack-l"><div class="banner info" role="note">' + I('wifi-off', 20) + '<div><b>Works offline.</b> The guest list is saved on this phone. Check-ins sync when you are back online.</div></div><div class="card"><p class="tiny weak">Arrived</p><p class="date-big"><span id="cn">' + n + '</span> of ' + gs.length + ' invited parties</p></div>' +
      '<div class="card fill" style="text-align:center"><svg class="qr" viewBox="0 0 29 29" role="img" aria-label="Sample QR code placeholder" shape-rendering="crispEdges"><rect width="29" height="29" fill="#fff"/>' + qrArt() + '</svg><p class="tiny weak" style="margin-top:8px">Sample code. Real QR scanning is not part of this prototype.</p></div>' +
      '<div class="field"><label for="gs">Find a guest</label><input id="gs" type="search" placeholder="Type a name"></div><ul role="list" class="plain-list card list-card" id="gl"></ul></div>';
    function draw() { var term = ($('#gs').value || '').toLowerCase(), ci2 = st('checkins', {}); $('#gl').innerHTML = gs.filter(function (g) { return g.name.toLowerCase().indexOf(term) >= 0; }).map(function (g) { var on = !!ci2[g.id]; return '<li class="list-item"><span class="grow"><b>' + esc(g.name) + '</b><br><span class="tiny weak">Party of ' + g.party + (g.table ? ' · table ' + esc(g.table.slice(1)) : '') + '</span></span><button class="btn ' + (on ? 'btn-secondary' : 'btn-primary') + ' btn-sm" data-ci="' + g.id + '" aria-pressed="' + on + '" type="button">' + (on ? I('check', 18) + ' Arrived' : 'Check in') + '<span class="sr-only"> ' + esc(g.name) + '</span></button></li>'; }).join('') || '<li class="empty">No guest with that name</li>'; $('#cn').textContent = Object.keys(ci2).length; }
    draw(); $('#gs').addEventListener('input', draw);
    $('#gl').addEventListener('click', function (e) { var b = e.target.closest('[data-ci]'); if (!b) return; var c = st('checkins', {}), k = b.getAttribute('data-ci'); if (c[k]) delete c[k]; else c[k] = 1; S.set('checkins', c); draw(); var nb = $('[data-ci="' + k + '"]'); if (nb) nb.focus(); EV.announce(c[k] ? 'Checked in' : 'Check-in removed'); });
    return { title: 'Check-in' };
  };
  function qrArt() { var s = '', h = 7; function f(x, y) { s += '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#211a3d"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#211a3d"/>'; } f(1, 1); f(21, 1); f(1, 21); var r = 7; for (var y = 0; y < 29; y++) for (var x = 0; x < 29; x++) { if ((x < 9 && y < 9) || (x > 19 && y < 9) || (x < 9 && y > 19)) continue; r = (Math.imul(r, 1103515245) + 12345) >>> 0; if ((r >> 16) & 1) s += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#211a3d"/>'; } return s; }

  views.review = function (id) {
    var b = bk(id), v = D.vById[b.vendor]; setTop('Write a review', '#/booking/' + id); tabbar.hidden = true;
    main.innerHTML = '<form id="rvf" novalidate class="stack-l"><p class="weak">Reviewing <b>' + esc(v.name) + '</b>. Only people with a completed booking can review.</p><fieldset class="field"><legend>Your rating</legend>' + [5, 4, 3, 2, 1].map(function (n) { return '<label class="choice"><input type="radio" name="rt" value="' + n + '"><span class="box"></span><span class="choice-text">' + n + (n === 5 ? ' · Excellent' : n === 1 ? ' · Poor' : '') + '</span></label>'; }).join('') + '</fieldset><div class="field"><label for="rx">Your review <span class="opt">(optional)</span></label><span class="hint">Be specific and fair. Do not include phone numbers.</span><textarea id="rx" name="rx" rows="5" maxlength="1000"></textarea></div><button class="btn btn-primary" type="submit">Submit review</button></form>';
    var f = $('#rvf'); f.addEventListener('submit', function (e) { e.preventDefault(); if (!$('input[name=rt]:checked', f)) { EV.validate(f, [{ name: 'rt', label: 'rating', required: true, requiredMsg: 'Choose a rating from 1 to 5' }]); return; } EV.toast('Thank you. Your review will appear after a quick check.'); location.hash = '#/booking/' + id; });
    return { title: 'Write a review' };
  };

  views.alerts = function () {
    setTop('', null); var list = notifs(); setTabs('alerts');
    var html = '<div class="page-head row between"><h1>Alerts</h1>' + (list.some(function (n) { return !n.read; }) ? '<button class="btn btn-tertiary btn-sm" id="mark" type="button">Mark all read</button>' : '') + '</div>';
    html += list.length ? '<ul role="list" class="plain-list card list-card">' + list.map(function (n) { return '<li><a class="list-item" href="' + n.href + '" data-n="' + n.id + '"><span style="color:var(--brand)">' + I(n.icon, 24) + '</span><span class="grow"><b' + (n.read ? ' style="font-weight:400"' : '') + '>' + esc(n.title) + '</b>' + (n.read ? '' : '<span class="badge badge-info" style="margin-left:8px">New</span>') + '<br><span class="tiny weak">' + esc(n.body) + ' · ' + esc(n.at) + '</span></span></a></li>'; }).join('') + '</ul>' : EV.emptyState('You are all caught up', 'We tell you here when a vendor replies or a task is due. You also get an SMS.', '', 'bell');
    main.innerHTML = offlineNote() + html;
    var m = $('#mark'); if (m) m.addEventListener('click', function () { var r = {}; notifs().forEach(function (n) { r[n.id] = 1; }); S.set('notifRead', r); route(); EV.announce('All alerts marked read'); });
    return { title: 'Alerts' };
  };

  views.me = function () {
    setTop('', null); setTabs('me');
    main.innerHTML = draftNote() + '<div class="page-head row" style="gap:16px"><span class="avatar lg" aria-hidden="true">AT</span><div><h1 style="font-size:var(--fs-h3);line-height:var(--lh-h3)">' + esc(D.me.name) + '</h1><p class="weak num">' + esc(D.me.phone) + '</p></div></div>' +
      '<form id="pf2" class="stack-l"><fieldset class="field"><legend>Language</legend>' + [['en', 'English'], ['am', 'አማርኛ (draft, needs native review)']].map(function (l) { return '<label class="choice"><input type="radio" name="lg" value="' + l[0] + '"' + (EV.lang === l[0] ? ' checked' : '') + '><span class="box"></span><span class="choice-text">' + esc(l[1]) + '</span></label>'; }).join('') + '</fieldset>' +
      '<fieldset class="field"><legend>Show dates in</legend><span class="hint">We always show both. This sets which comes first.</span>' + [['ethiopian', 'Ethiopian calendar first'], ['gregorian', 'Gregorian calendar first']].map(function (l) { return '<label class="choice"><input type="radio" name="cp" value="' + l[0] + '"' + (calPrimary() === l[0] ? ' checked' : '') + '><span class="box"></span><span class="choice-text">' + esc(l[1]) + '</span></label>'; }).join('') + '</fieldset>' +
      '<fieldset class="field"><legend>Tell me by</legend><label class="switch"><span>SMS</span><input type="checkbox" role="switch" checked><span class="track"></span></label><label class="switch"><span>Push notification</span><input type="checkbox" role="switch" checked><span class="track"></span></label><label class="switch"><span>Telegram</span><input type="checkbox" role="switch"><span class="track"></span></label></fieldset></form>' +
      '<div class="stack"><a class="btn btn-secondary btn-block" href="#/legal">Privacy and data</a><button class="btn btn-tertiary" id="out" type="button">' + I('logout', 20) + ' Sign out</button></div>';
    EV.$$('input[name=lg]', main).forEach(function (r) { r.addEventListener('change', function () { EV.setLang(r.value); route(); }); });
    EV.$$('input[name=cp]', main).forEach(function (r) { r.addEventListener('change', function () { S.set('calPrimary', r.value); EV.toast('Dates now show ' + r.value + ' first'); }); });
    $('#out').addEventListener('click', function () { S.set('session', false); location.hash = '#/onboarding'; });
    return { title: 'Me' };
  };

  views.legal = function () {
    setTop('Privacy and data', '#/me'); tabbar.hidden = true;
    main.innerHTML = '<div class="stack-l"><p class="long-text">This is a prototype placeholder. The real notice is written with Ethiopian legal counsel before launch (open question Q-02).</p><div class="card"><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">What we plan to say</h2><ul style="padding-left:24px;margin:8px 0 0"><li>We keep your name, phone and event details to run your bookings.</li><li>Vendors see your name and date only when you send a request.</li><li>Eventra does not hold your money.</li><li>You can export or delete your data from this page.</li></ul></div><div class="card"><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Photo credits</h2><p class="tiny weak" style="margin-top:8px">Sample stock photos from Pexels (Pexels License), cropped and resized. They are not the work of the fictional vendors. Catering, photo and beauty cards still use drawn placeholders.</p><ul class="tiny" style="padding-left:24px;margin:8px 0 0"><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/33852468/">Venues photo 1, Pexels 33852468</a> by Raj</li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/29703684/">Venues photo 2, Pexels 29703684</a> by Valerie</li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/41416184/">Venues photo 3, Pexels 41416184</a></li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/16120198/">Decoration photo 1, Pexels 16120198</a></li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/17315423/">Decoration photo 2, Pexels 17315423</a> by Matheus Bertelli</li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/29624022/">Decoration photo 3, Pexels 29624022</a> by Masood Aslami</li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/27022892/">Cakes photo 1, Pexels 27022892</a></li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/28259729/">Cakes photo 2, Pexels 28259729</a></li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/35556947/">Cakes photo 3, Pexels 35556947</a></li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/27880483/">Wedding cars photo 1, Pexels 27880483</a> by Huy Nguyễn</li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/129065/">Wedding cars photo 2, Pexels 129065</a> by freestocks.org</li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/15488686/">Wedding cars photo 3, Pexels 15488686</a> by Brunxs</li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/38097863/">Music and DJ photo 1, Pexels 38097863</a></li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/4222683/">Music and DJ photo 2, Pexels 4222683</a> by Stefan Lobont</li><li><a style="display:inline-block;padding:14px 0" href="https://www.pexels.com/photo/2111015/">Music and DJ photo 3, Pexels 2111015</a> by Francesco Paggiaro</li></ul></div><div class="btn-row"><button class="btn btn-secondary" id="exp" type="button">' + I('download', 18) + ' Export my data</button><button class="btn btn-tertiary" style="color:var(--error)" id="del" type="button">Delete my account</button></div></div>';
    $('#exp').addEventListener('click', function () { EV.toast('Export requested. We will notify you when it is ready (demo).'); });
    $('#del').addEventListener('click', function () { EV.confirm({ title: 'Delete your account?', body: 'Your profile, events and guest lists are removed after 30 days. Booking and payment records are kept where the law requires. You can cancel within 30 days.', confirm: 'Delete my account', cancel: 'Keep my account', danger: true }).then(function (ok) { if (ok) EV.toast('Deletion scheduled (demo)'); }); });
    return { title: 'Privacy and data' };
  };

  views.notfound = function () { setTop('Not found', '#/home'); setTabs('home'); main.innerHTML = EV.emptyState('We could not find that page', 'The link may be old. Go back to the home page to continue.', '<a class="btn btn-primary" href="#/home">Go to home</a>', 'search'); return { title: 'Not found' }; };

  /* ---------- router ---------- */
  function route(keepFocus) {
    var raw = location.hash.replace(/^#\/?/, ''), qi = raw.indexOf('?'), q = qi >= 0 ? raw.slice(qi + 1) : '', path = (qi >= 0 ? raw.slice(0, qi) : raw).split('/');
    var name = path[0] || (st('session', false) ? 'home' : 'onboarding'), arg = path[1];
    if (!st('session', false) && name !== 'onboarding' && name !== 'legal') { location.hash = '#/onboarding'; return; }
    if (name === 'onboarding' && st('session', false) && !P.step) { location.hash = '#/home'; return; }
    top.hidden = false;
    var fn = views[name === 'category' ? 'category' : name === 'event' ? 'event' : name] || views.notfound, r;
    r = fn(arg, q);
    document.title = (r && r.title ? r.title : 'Eventra') + ' | Eventra prototype';
    if (!keepFocus) { main.scrollTop = 0; window.scrollTo(0, 0); var h = $('h1', main) || $('#page-title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } EV.announce((r && r.title) || 'Page loaded'); }
  }
  window.addEventListener('hashchange', function () { route(); });
  EV.protoBar('../index.html'); EV.skip('main');
  route();
})();
