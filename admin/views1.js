/* Admin views, part 1: dashboard, operations board, vendors, bookings. */
(function (g) {
  var EV = g.EV, D = EV.data, A = g.A, S = EV.store, esc = EV.esc, I = EV.icon, $ = EV.$;
  var V = A.views;

  /* ---------- Dashboard (FR-MGT-01) ---------- */
  V.dashboard = function (el) {
    if (A.guard(el, 'report.view', 'Dashboard')) return { title: 'Dashboard' };
    function draw() {
      var w = A.range(), an = D.analytics, gmv = A.slice(an.gmv, w), req = A.slice(an.requests, w), bkg = A.slice(an.bookings, w), com = A.slice(an.commission, w), labs = A.slice(an.weeks, w);
      var pendingV = D.docsQueue.length, recon = D.payments.filter(function (p) { return p.status === 'reconciliation_required' || p.status === 'pending'; }).length, disputes = A.bookings().filter(function (b) { return b.status === 'disputed'; }).length;
      var cg = A.sum(gmv), chg = A.pct(cg, A.prev(an.gmv, w)), rchg = A.pct(A.sum(req), A.prev(an.requests, w));
      el.innerHTML = EV.pageTitle('Dashboard', null, '<a class="btn btn-secondary" href="#/reports">' + I('chart', 20) + ' Open reports</a>') + A.filterRow() +
        '<div class="grid" style="gap:24px"><div class="grid hero-grid"><section class="card" aria-labelledby="hero-l"><p class="weak" id="hero-l">Booked value, last ' + w + ' weeks</p><p class="hero-num" style="margin:8px 0;overflow-wrap:anywhere">' + EV.money(cg, { bare: true }) + ' <span class="weak" style="font-size:1.25rem;font-weight:400">ETB</span></p>' + (chg == null ? '<p class="tiny weak">No earlier period to compare yet</p>' : '<p class="tiny" style="display:inline-flex;gap:4px;font-weight:700;color:' + (chg >= 0 ? 'var(--success)' : 'var(--error)') + '">' + I(chg >= 0 ? 'arrow-up' : 'arrow-down', 14) + Math.abs(chg) + '% vs previous ' + w + ' weeks</p>') + '<p class="tiny weak" style="margin-top:16px">Value of confirmed bookings. Eventra does not hold this money. It is paid to vendors directly.</p></section>' +
        '<div class="grid kpis kpis-2" id="kpis"></div></div>' +
        '<div class="grid two"><section class="card" id="c1"></section><section class="card" id="c2"></section></div>' +
        '<div class="grid two"><section class="card" id="c3"></section><section class="card" id="c4"></section></div>' +
        '<section class="card" aria-labelledby="att"><div class="card-h"><h2 id="att">Needs attention</h2><a href="#/ops" class="btn btn-tertiary btn-sm">Open operations board</a></div><ul role="list" class="plain-list" style="display:grid;gap:8px">' +
        [['vendors?tab=queue', 'shield', pendingV + ' vendors waiting for approval', 'Oldest waiting 3 days', pendingV ? 'warning' : 'success'], ['ops', 'clock', '3 quote requests over the 4-hour reply target', 'Assign a concierge or nudge the vendor', 'error'], ['finance?tab=recon', 'wallet', recon + ' payments need review', 'Cash and unconfirmed payments', 'warning'], ['bookings?status=disputed', 'alert', disputes + ' open dispute', 'Cake did not match design', disputes ? 'error' : 'success']].map(function (r) { return '<li><a class="card flat row" style="text-decoration:none;color:inherit;gap:16px;padding:16px" href="#/' + r[0] + '"><span class="badge badge-' + r[4] + '" style="padding:6px">' + I(r[1], 18) + '</span><span class="grow"><b>' + esc(r[2]) + '</b><br><span class="tiny weak">' + esc(r[3]) + '</span></span>' + I('chevron-right', 20) + '</a></li>'; }).join('') + '</ul></section></div>';
      var k = $('#kpis', el);
      [{ label: 'Quote requests', value: String(A.sum(req)), delta: rchg == null ? { text: 'No earlier period yet', dir: 'flat' } : { text: Math.abs(rchg) + '% vs previous', dir: rchg >= 0 ? 'up' : 'down', good: rchg >= 0 }, spark: req },
       { label: 'Bookings confirmed', value: String(A.sum(bkg)), delta: { text: 'Quote to booking 46%', dir: 'flat' }, spark: bkg },
       { label: 'Commission accrued', value: EV.money(A.sum(com), { bare: true }), delta: { text: 'ETB, not yet invoiced', dir: 'flat' }, spark: com },
       { label: 'Median vendor reply', value: '5.2 h', delta: { text: '0.8 h slower than target', dir: 'up', good: false } }].forEach(function (s) { k.appendChild(EV.charts.stat(s)); });
      EV.charts.line($('#c1', el), { title: 'Requests and bookings per week', subtitle: 'Both are counts, same axis', labels: labs, series: [{ name: 'Requests', values: req }, { name: 'Bookings', values: bkg }], labelFmt: A.shortDate, xHead: 'Week starting', caption: 'Synthetic data for the prototype.' });
      EV.charts.line($('#c2', el), { title: 'Booked value per week (ETB)', labels: labs, series: [{ name: 'Booked value', values: gmv }], area: true, labelFmt: A.shortDate, fmt: function (v) { return EV.compact(v / 100); }, fmtFull: function (v) { return EV.money(v); }, xHead: 'Week starting', caption: 'Synthetic data for the prototype.' });
      EV.charts.funnel($('#c3', el), { title: 'Customer booking funnel', subtitle: 'Last ' + w + ' weeks, scaled', rows: D.funnel.map(function (r) { return { step: r.step, value: Math.round(r.value * w / 12) }; }), caption: 'Synthetic data. Stages are in order, so darker means later.' });
      EV.charts.bars($('#c4', el), { title: 'Bookings by category', rows: D.byCategory.map(function (c) { return { name: c.name, value: Math.round(c.bookings * w / 12) }; }).sort(function (a, b) { return b.value - a.value; }), xHead: 'Category', valHead: 'Bookings', caption: 'Synthetic data. Ranked high to low.' });
      A.wireFilter(el, draw);
    }
    draw();
    return { title: 'Dashboard' };
  };

  /* ---------- Operations board (FR-MGT-02 SLA ageing) ---------- */
  V.ops = function (el) {
    if (A.guard(el, 'booking.view', 'Operations board')) return { title: 'Operations board' };
    var ages = { b3: 26, b7: 6, b2: 20, b6: 51, b5: 30, b10: 40, b15: 80 }, bs = A.bookings();
    var cols = [
      ['New requests', 'Vendor should reply in 4 hours', ['requested'], 4], ['Quote sent', 'Customer should answer in 72 hours', ['quoted'], 72],
      ['Awaiting deposit', 'Date held for 72 hours', ['awaiting_deposit'], 72], ['Needs action', 'Disputes and cancellations', ['disputed'], 24]
    ];
    el.innerHTML = EV.pageTitle('Operations board', null, '<button class="btn btn-secondary" id="mine" type="button" aria-pressed="false">' + I('user', 20) + ' Show only mine</button>') +
      '<p class="long-text weak" style="margin-bottom:24px">Every open booking, grouped by what has to happen next. Cards show how long they have waited.</p><div class="kanban">' +
      cols.map(function (c, ci) { var items = bs.filter(function (b) { return c[2].indexOf(b.status) >= 0; }); return '<section class="kcol" aria-labelledby="kc' + ci + '"><h2 id="kc' + ci + '"><span>' + esc(c[0]) + '</span><span class="badge badge-neutral">' + items.length + '</span></h2><p class="tiny weak" style="padding:0 8px 8px">' + esc(c[1]) + '</p>' + (items.length ? items.map(function (b) { var v = D.vById[b.vendor], h = ages[b.id] || 8; return '<a class="kcard" href="#/bookings/' + b.id + '"><div class="row between top"><b>' + esc(b.ref) + '</b>' + (b.via === 'concierge' ? '<span class="badge badge-info">Concierge</span>' : '') + '</div><p class="truncate">' + esc(v.name) + '</p><p class="tiny weak">' + esc(D.catById[v.cat].name) + '</p><div style="margin-top:8px">' + A.sla(h, c[3]) + '</div></a>'; }).join('') : '<p class="tiny weak" style="padding:8px">Nothing here. Good.</p>') + '</section>'; }).join('') + '</div>';
    var m = $('#mine', el); m.addEventListener('click', function () { var on = m.getAttribute('aria-pressed') !== 'true'; m.setAttribute('aria-pressed', on); EV.toast(on ? 'Showing only items assigned to you (demo: none assigned)' : 'Showing all'); });
    return { title: 'Operations board' };
  };

  /* ---------- Vendors: list + approval queue + detail (FR-MGT-03) ---------- */
  V.vendors = function (el, arg, q) {
    if (arg) return V.vendorDetail(el, arg);
    if (A.guard(el, 'booking.view', 'Vendors')) return { title: 'Vendors' };
    var tab = q.get('tab') || 'queue', vs = A.vendors();
    var counts = { queue: vs.filter(function (v) { return v.status === 'pending_review'; }).length };
    el.innerHTML = EV.pageTitle('Vendors') + '<div class="tabs" role="tablist" aria-label="Vendor lists">' + [['queue', 'Approval queue (' + counts.queue + ')'], ['all', 'All vendors']].map(function (t) { return '<button role="tab" id="tb-' + t[0] + '" aria-selected="' + (tab === t[0]) + '" tabindex="' + (tab === t[0] ? 0 : -1) + '" aria-controls="vp" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div id="vp" role="tabpanel" aria-labelledby="tb-' + tab + '" tabindex="0" style="margin-top:24px"></div>';
    var vp = $('#vp', el);
    if (tab === 'queue') {
      var q2 = vs.filter(function (v) { return v.status === 'pending_review'; });
      vp.innerHTML = q2.length ? '<div class="grid three">' + q2.map(function (v) { var qd = D.docsQueue.filter(function (d) { return d.vendor === v.id; })[0] || { age: 1, docs: [] }; return '<a class="card card-link" href="#/vendors/' + v.id + '"><div class="row between top"><b>' + esc(v.name) + '</b>' + EV.badge('pending_review') + '</div><p class="tiny weak" style="margin:4px 0 12px">' + esc(D.catById[v.cat].name) + ' · ' + esc(v.subcity) + '</p><p class="tiny">' + I('file', 14) + ' ' + qd.docs.length + ' documents to review</p><p style="margin-top:8px">' + A.sla(qd.age * 24, 72) + '</p></a>'; }).join('') + '</div>' : '<div class="card">' + EV.emptyState('Queue is empty', 'No vendors are waiting for approval.', '', 'check-circle') + '</div>';
    } else {
      vp.innerHTML = '<form class="filters" role="search"><div class="field grow"><label for="vq">Search vendors</label><input id="vq" type="search" placeholder="Name"></div><div class="field"><label for="vc">Category</label><select id="vc"><option value="">All</option>' + D.categories.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('') + '</select></div><div class="field"><label for="vs">Status</label><select id="vs"><option value="">All</option>' + ['approved', 'pending_review', 'suspended'].map(function (s) { return '<option value="' + s + '">' + s.replace('_', ' ') + '</option>'; }).join('') + '</select></div></form><div id="vt"></div>';
      var t = EV.dataTable($('#vt', el), { caption: 'Vendors', pageSize: 10, sort: 'name', rows: vs, cols: [
        { key: 'name', label: 'Vendor', render: function (v) { return A.link('#/vendors/' + v.id, v.name); } },
        { key: 'cat', label: 'Category', render: function (v) { return esc(D.catById[v.cat].name); } }, { key: 'subcity', label: 'Sub-city' },
        { key: 'rating', label: 'Rating', r: true, render: function (v) { return v.reviews < 3 ? '<span class="weak">New</span>' : v.rating.toFixed(1) + ' <span class="weak">(' + v.reviews + ')</span>'; } },
        { key: 'status', label: 'Status', render: function (v) { return EV.badge(v.status); } }] });
      function f() { var qq = $('#vq').value.toLowerCase(), c = $('#vc').value, s = $('#vs').value; t.set(vs.filter(function (v) { return (!qq || v.name.toLowerCase().indexOf(qq) >= 0) && (!c || v.cat === c) && (!s || v.status === s); })); }
      ['input', 'change'].forEach(function (e) { $('#vq').addEventListener(e, f); $('#vc').addEventListener(e, f); $('#vs').addEventListener(e, f); });
    }
    EV.tabs($('.tabs', el), function (t) { var u = '#/vendors?tab=' + t.getAttribute('data-t'); history.replaceState(null, '', u); A.shell.route(true); setTimeout(function () { var x = $('#tb-' + t.getAttribute('data-t')); if (x) x.focus(); }, 0); });
    return { title: 'Vendors' };
  };

  V.vendorDetail = function (el, id) {
    var v = A.vendors().filter(function (x) { return x.id === id; })[0]; if (!v) return V.notfound(el);
    var qd = D.docsQueue.filter(function (d) { return d.vendor === id; })[0], docState = S.get('docs:' + id) || {};
    var docs = qd ? qd.docs.map(function (d) { return { name: d[0], st: docState[d[0]] || 'pending', why: (docState[d[0] + ':why'] || '') }; }) : [];
    var allOk = docs.length && docs.every(function (d) { return d.st === 'approved'; }), canA = A.can('vendor.approve');
    el.innerHTML = EV.pageTitle(v.name, [['Vendors', '#/vendors'], [v.name]], EV.badge(v.status)) +
      '<div class="grid two"><section class="card" aria-labelledby="pf"><h2 id="pf" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Profile</h2><dl class="kv" style="margin-top:16px"><dt>Category</dt><dd>' + esc(D.catById[v.cat].name) + '</dd><dt>Sub-city</dt><dd>' + esc(v.subcity) + '</dd><dt>Contact</dt><dd class="num">' + esc(v.phone) + '</dd><dt>Languages</dt><dd>' + esc(v.lang.join(', ')) + '</dd><dt>Commission</dt><dd>' + (v.commissionBps / 100) + '% (placeholder)</dd><dt>Joined</dt><dd>' + A.dd(v.joined) + '</dd></dl></section>' +
      '<section class="card" aria-labelledby="dc"><h2 id="dc" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Documents</h2>' + (docs.length ? '<ul role="list" class="plain-list" style="margin-top:16px">' + docs.map(function (d, i) { return '<li class="row between wrap" style="padding:12px 0;border-top:1px solid var(--stroke-weak)"><span><b>' + esc(d.name) + '</b><br>' + EV.badge(d.st) + (d.why ? '<br><span class="tiny weak">Reason: ' + esc(d.why) + '</span>' : '') + '</span>' + (d.st === 'pending' && canA ? '<span class="btn-row"><button class="btn btn-secondary btn-sm" data-ap="' + i + '" type="button">Approve<span class="sr-only"> ' + esc(d.name) + '</span></button><button class="btn btn-tertiary btn-sm" data-rj="' + i + '" type="button">Reject<span class="sr-only"> ' + esc(d.name) + '</span></button></span>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="weak" style="margin-top:8px">No documents waiting. This vendor is already reviewed.</p>') + (!canA ? '<div style="margin-top:16px">' + A.denied('vendor.approve') + '</div>' : '') + '</section></div>' +
      (v.status === 'pending_review' ? '<div class="card" style="margin-top:24px"><div class="row between wrap"><div><b>Decision</b><p class="weak tiny">Approve only after every document is approved. The vendor is told by SMS.</p></div><div class="btn-row"><button class="btn btn-primary" id="appr" type="button"' + (allOk && canA ? '' : ' aria-disabled="true"') + '>Approve vendor</button></div></div>' + (!allOk ? '<p class="tiny weak" style="margin-top:8px" id="why-dis">' + I('info', 14) + ' Approve every document first.</p>' : '') + '</div>' : '') +
      (v.status === 'approved' && canA ? '<div style="margin-top:24px"><button class="btn btn-secondary" id="susp" type="button">Suspend vendor</button></div>' : '');
    function setDoc(i, st, why) { var ds = S.get('docs:' + id) || {}; ds[docs[i].name] = st; if (why) ds[docs[i].name + ':why'] = why; S.set('docs:' + id, ds); A.audit('vendor.doc.' + st, docs[i].name + ' for ' + v.name + (why ? '. Reason: ' + why : '')); A.shell.route(true); }
    EV.$$('[data-ap]', el).forEach(function (b) { b.addEventListener('click', function () { setDoc(+b.getAttribute('data-ap'), 'approved'); EV.toast('Document approved'); }); });
    EV.$$('[data-rj]', el).forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-rj'); var d = EV.dialog('<h2 id="dlg-title">Reject ' + esc(docs[i].name) + '</h2><form id="rjf" novalidate><div class="field"><label for="rr">Reason the vendor will see</label><textarea id="rr" name="rr" rows="3"></textarea></div><div class="modal-actions"><button class="btn btn-danger" type="submit">Reject document</button><button class="btn btn-tertiary" type="button" data-close="x">Cancel</button></div></form>'); var f = $('#rjf', d); f.addEventListener('submit', function (e) { e.preventDefault(); if (EV.validate(f, [{ name: 'rr', label: 'a reason', required: true, requiredMsg: 'Give a reason so the vendor can fix it' }])) { d.close('ok'); setDoc(i, 'rejected', $('#rr', d).value.trim()); EV.toast('Document rejected'); } }); }); });
    var ap = $('#appr', el); if (ap) ap.addEventListener('click', function () { if (ap.getAttribute('aria-disabled') === 'true') { EV.toast(canA ? 'Approve every document first' : 'You need the vendor.approve permission', 'error'); return; } var ov = A.vendorOv(); ov[id] = { status: 'approved' }; S.set('admVen', ov); A.audit('vendor.approve', v.name + ' pending_review → approved'); EV.toast('Vendor approved. They are told by SMS.'); A.shell.route(true); });
    var su = $('#susp', el); if (su) su.addEventListener('click', function () { var d = EV.dialog('<h2 id="dlg-title">Suspend ' + esc(v.name) + '?</h2><p>They disappear from search. Existing confirmed bookings stay and our team contacts those customers.</p><form id="sf" novalidate><div class="field" style="margin-top:16px"><label for="sr">Reason (kept in the audit log)</label><textarea id="sr" name="sr" rows="3"></textarea></div><div class="modal-actions"><button class="btn btn-danger" type="submit">Suspend vendor</button><button class="btn btn-tertiary" type="button" data-close="x" data-autofocus>Keep active</button></div></form>'); var f = $('#sf', d); f.addEventListener('submit', function (e) { e.preventDefault(); if (EV.validate(f, [{ name: 'sr', label: 'a reason', required: true }])) { var ov = A.vendorOv(); ov[id] = { status: 'suspended' }; S.set('admVen', ov); A.audit('vendor.suspend', 'Suspended ' + v.name + '. Reason: ' + $('#sr', d).value.trim()); d.close('ok'); EV.toast('Vendor suspended'); A.shell.route(true); } }); });
    return { title: v.name };
  };

  /* ---------- Bookings list + detail (FR-MGT-04) ---------- */
  V.bookings = function (el, arg, q) {
    if (arg) return V.bookingDetail(el, arg);
    if (A.guard(el, 'booking.view', 'Bookings')) return { title: 'Bookings' };
    var bs = A.bookings(), st0 = q.get('status') || '';
    el.innerHTML = EV.pageTitle('Bookings', null, '<button class="btn btn-secondary" id="exp" type="button">' + I('download', 20) + ' Export CSV</button>') +
      '<form class="filters" role="search"><div class="field grow"><label for="bq">Search reference, customer or vendor</label><input id="bq" type="search"></div><div class="field"><label for="bs">Status</label><select id="bs"><option value="">All</option>' + ['requested', 'quoted', 'awaiting_deposit', 'confirmed', 'in_service', 'completed', 'cancelled', 'declined', 'expired', 'disputed'].map(function (s) { return '<option value="' + s + '"' + (s === st0 ? ' selected' : '') + '>' + s.replace(/_/g, ' ') + '</option>'; }).join('') + '</select></div></form><div id="bt"></div>';
    var t = EV.dataTable($('#bt', el), { caption: 'Bookings', pageSize: 10, sort: 'date', dir: 'desc', rows: bs, cols: [
      { key: 'ref', label: 'Reference', render: function (b) { return A.link('#/bookings/' + b.id, b.ref); } },
      { key: 'cust', label: 'Customer', sort: function (b) { var c = A.cust(b); return c ? c.name : ''; }, render: function (b) { var c = A.cust(b); return esc(c ? c.name : ''); } },
      { key: 'vendor', label: 'Vendor', sort: function (b) { return D.vById[b.vendor].name; }, render: function (b) { return esc(D.vById[b.vendor].name); } },
      { key: 'date', label: 'Event date', sort: function (b) { return b.date; }, render: function (b) { return A.dd(b.date); } },
      { key: 'status', label: 'Status', render: function (b) { return EV.badge(b.status); } },
      { key: 'total', label: 'Value (ETB)', r: true, render: function (b) { return b.total ? EV.money(b.total, { bare: true }) : '<span class="weak">Not quoted</span>'; } },
      { key: 'paid', label: 'Recorded (ETB)', r: true, sort: function (b) { return A.paidFor(b.id); }, render: function (b) { return EV.money(A.paidFor(b.id), { bare: true }); } }] });
    function f() { var qq = $('#bq').value.toLowerCase(), s = $('#bs').value; t.set(bs.filter(function (b) { var c = A.cust(b); return (!s || b.status === s) && (!qq || (b.ref + ' ' + (c ? c.name : '') + ' ' + D.vById[b.vendor].name).toLowerCase().indexOf(qq) >= 0); })); }
    $('#bq').addEventListener('input', f); $('#bs').addEventListener('change', f); if (st0) f();
    $('#exp').addEventListener('click', function () {
      if (!A.can('report.export_pii')) { EV.toast('Exporting without customer names (you lack report.export_pii)'); }
      var pii = A.can('report.export_pii');
      EV.csv('bookings.csv', ['Reference', pii ? 'Customer' : 'Customer (hidden)', 'Vendor', 'Event date (Gregorian)', 'Event date (Ethiopian)', 'Status', 'Value ETB', 'Recorded ETB'], t.rows().map(function (b) { var c = A.cust(b); return [b.ref, pii && c ? c.name : '', D.vById[b.vendor].name, b.date, EV.cal.fmtEth(b.date, 'en'), b.status, b.total / 100, A.paidFor(b.id) / 100]; }));
      A.audit('report.export', 'Bookings CSV, ' + t.rows().length + ' rows' + (pii ? ', with customer names' : ', names hidden'));
    });
    return { title: 'Bookings' };
  };

  V.bookingDetail = function (el, id) {
    var b = A.bookings().filter(function (x) { return x.id === id; })[0]; if (!b) return V.notfound(el);
    var v = D.vById[b.vendor], c = A.cust(b), paid = A.paidFor(b.id), ev = D.eventById(b.event);
    var flow = ['requested', 'quoted', 'awaiting_deposit', 'confirmed', 'in_service', 'completed'], idx = flow.indexOf(b.status);
    var acting = S.get('actingAs') === v.id;
    var hist = [[b.requestedAt || '2026-11-01', 'Customer requested a quote', 'requested'], ['', 'Vendor replied with a quote', 'quoted'], ['', 'Customer accepted, date held', 'awaiting_deposit'], ['', 'Deposit recorded and confirmed', 'confirmed']];
    el.innerHTML = EV.pageTitle(b.ref, [['Bookings', '#/bookings'], [b.ref]], '<button class="btn btn-secondary" id="act" type="button">' + I('user', 20) + (acting ? ' Acting as vendor' : ' Act as vendor') + '</button>') +
      '<div class="row wrap" style="margin:-8px 0 24px;gap:8px">' + EV.badge(b.status) + (b.via === 'concierge' ? '<span class="badge badge-info">Concierge-led</span>' : '') + '</div>' +
      '<div class="grid two"><section class="card" aria-labelledby="s1"><h2 id="s1" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Summary</h2><dl class="kv" style="margin-top:16px"><dt>Customer</dt><dd>' + esc(c ? c.name : '') + '</dd><dt>Customer phone</dt><dd class="num">' + esc(c ? c.phone : '') + '</dd><dt>Vendor</dt><dd><a href="#/vendors/' + v.id + '">' + esc(v.name) + '</a></dd><dt>Event</dt><dd>' + esc(ev.name) + '</dd><dt>Event date</dt><dd>' + A.dd(b.date) + '</dd><dt>Agreed value</dt><dd class="num">' + (b.total ? EV.money(b.total) : 'Not quoted') + '</dd><dt>Payments recorded</dt><dd class="num">' + EV.money(paid) + '</dd><dt>Deposit</dt><dd class="num">' + EV.money(b.deposit) + '</dd></dl></section>' +
      '<section class="card" aria-labelledby="s2"><h2 id="s2" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Progress</h2>' + (idx >= 0 ? '<ol class="timeline" style="margin-top:16px">' + flow.map(function (s, i) { return '<li class="' + (i < idx ? 'done' : i === idx ? 'now' : '') + '"><span class="tl-dot" aria-hidden="true">' + (i < idx ? I('check', 14) : '') + '</span><b>' + esc(s.replace(/_/g, ' ')) + '</b>' + (i === idx ? ' <span class="sr-only">(current)</span>' : '') + '</li>'; }).join('') + '</ol>' : '<p class="weak" style="margin-top:12px">This booking ended as ' + esc(b.status) + '. ' + esc(b.cancelReason || b.dispute || '') + '</p>') + '</section></div>' +
      '<section class="card" style="margin-top:24px" aria-labelledby="s3"><h2 id="s3" style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Payments recorded</h2><p class="tiny weak" style="margin:4px 0 12px">Customers pay vendors directly. These are records, not money held by Eventra.</p>' + (D.payments.filter(function (p) { return p.booking === b.id; }).length ? '<div class="table-wrap" tabindex="0" role="region" aria-label="Payments for this booking, scrolls sideways"><table class="table"><thead><tr><th scope="col">Date</th><th scope="col">Method</th><th scope="col">Reference</th><th scope="col" class="r">Amount (ETB)</th><th scope="col">Status</th></tr></thead><tbody>' + D.payments.filter(function (p) { return p.booking === b.id; }).map(function (p) { return '<tr><td>' + A.dd(p.date) + '</td><td>' + esc(EV.methods[p.method]) + '</td><td class="num">' + esc(p.ref) + '</td><td class="r num">' + EV.money(p.amount, { bare: true }) + '</td><td>' + EV.badge(p.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="weak">No payments recorded yet.</p>') + '</section>' +
      '<section class="card" style="margin-top:24px"><h2 style="font-size:var(--fs-h4);line-height:var(--lh-h4)">Staff actions</h2><div class="btn-row" style="margin-top:16px">' + (A.can('booking.act_as_vendor') ? '<button class="btn btn-secondary" id="rem" type="button">Send reminder to vendor</button>' : '') + (['confirmed', 'awaiting_deposit', 'requested', 'quoted'].indexOf(b.status) >= 0 && A.can('booking.act_as_vendor') ? '<button class="btn btn-tertiary" style="color:var(--error)" id="cx" type="button">Cancel booking</button>' : '') + '</div>' + (!A.can('booking.act_as_vendor') ? '<div style="margin-top:8px">' + A.denied('booking.act_as_vendor') + '</div>' : '') + '</section>';
    $('#act', el).addEventListener('click', function () {
      if (!A.can('booking.act_as_vendor')) { EV.toast('You need the booking.act_as_vendor permission', 'error'); return; }
      if (acting) { S.set('actingAs', null); A.shell.refreshBanner(); EV.toast('Stopped acting as vendor'); A.shell.route(true); return; }
      var d = EV.dialog('<h2 id="dlg-title">Act as ' + esc(v.name) + '</h2><p>Everything you do is recorded as staff action on behalf of the vendor. The vendor can see it.</p><form id="af" novalidate><div class="field" style="margin-top:16px"><label for="ar">Why are you acting for them?</label><span class="hint">For example: vendor phoned with the quote.</span><textarea id="ar" name="ar" rows="3"></textarea></div><div class="modal-actions"><button class="btn btn-primary" type="submit">Start acting as vendor</button><button class="btn btn-tertiary" type="button" data-close="x">Cancel</button></div></form>');
      var f = $('#af', d); f.addEventListener('submit', function (e) { e.preventDefault(); if (EV.validate(f, [{ name: 'ar', label: 'a reason', required: true, requiredMsg: 'Give a reason. It is saved in the audit log' }])) { S.set('actingAs', v.id); A.audit('booking.act_as_vendor', 'Started acting as ' + v.name + ' on ' + b.ref + '. Reason: ' + $('#ar', d).value.trim()); d.close('ok'); A.shell.refreshBanner(); EV.toast('You are now acting as ' + v.name); A.shell.route(true); } });
    });
    var r = $('#rem', el); if (r) r.addEventListener('click', function () { A.audit('booking.remind', 'Reminder sent to ' + v.name + ' for ' + b.ref); EV.toast('Reminder sent by SMS (demo)'); });
    var cx = $('#cx', el); if (cx) cx.addEventListener('click', function () { var d = EV.dialog('<h2 id="dlg-title">Cancel ' + esc(b.ref) + '?</h2><p>The customer and vendor are told. ' + (paid ? 'The customer paid ' + esc(EV.money(paid)) + ' to the vendor. A refund is arranged with the vendor and followed up here.' : 'No payment is recorded.') + ' This cannot be undone.</p><form id="cf" novalidate><div class="field" style="margin-top:16px"><label for="cr">Reason</label><textarea id="cr" name="cr" rows="3"></textarea></div><div class="modal-actions"><button class="btn btn-danger" type="submit">Yes, cancel booking</button><button class="btn btn-tertiary" type="button" data-close="x" data-autofocus>Keep booking</button></div></form>'); var f = $('#cf', d); f.addEventListener('submit', function (e) { e.preventDefault(); if (EV.validate(f, [{ name: 'cr', label: 'a reason', required: true }])) { A.setBooking(b.id, { status: 'cancelled', cancelReason: $('#cr', d).value.trim() }); A.audit('booking.cancel', b.ref + ' cancelled. Reason: ' + $('#cr', d).value.trim()); d.close('ok'); EV.toast('Booking cancelled'); A.shell.route(true); } }); });
    return { title: b.ref };
  };

  V.notfound = function (el) { el.innerHTML = EV.pageTitle('Page not found') + '<div class="card">' + EV.emptyState('Nothing here', 'The link may be old.', '<a class="btn btn-primary" href="#/dashboard">Go to dashboard</a>', 'search') + '</div>'; return { title: 'Not found' }; };
})(window);
