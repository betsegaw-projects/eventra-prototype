/* Admin back office: shared helpers. Traces FR-MGT-* in docs/SRS.md. All people and businesses are fictional. */
(function (g) {
  var EV = g.EV, D = EV.data, S = EV.store, cal = EV.cal, esc = EV.esc, I = EV.icon;
  var A = g.A = { views: {} };
  A.role = function () { return EV.params().role || S.get('adminRole') || 'operations'; };
  A.can = function (p) { return (D.permMatrix[A.role()] || []).indexOf(p) >= 0; };
  A.roleLabel = function (r) { return { super_admin: 'Super admin', operations: 'Operations', concierge: 'Concierge', finance: 'Finance', content: 'Content editor', support: 'Support', analyst: 'Analyst' }[r] || r; };
  /* Date in both calendars: Gregorian first for staff, Ethiopian beneath */
  A.dd = function (iso) { if (!iso) return '<span class="weak">None</span>'; var d = iso.slice(0, 10), b = cal.both(d, 'gregorian', 'en'); return '<span class="num">' + esc(b.main) + '</span><br><span class="tiny weak">' + esc(b.sub) + '</span>'; };
  A.ddText = function (iso) { var b = cal.both(iso.slice(0, 10), 'gregorian', 'en'); return b.main + ' / ' + b.sub; };
  A.vend = function (id) { return D.vById[id]; };
  A.link = function (href, text) { return '<a class="row-link" href="' + href + '">' + esc(text) + '</a>'; };
  A.ds = function () { return EV.params().state || 'normal'; };
  /* Standard page states: loading / error / permission denied. Returns true if it rendered a state and the view should stop. */
  A.guard = function (el, perm, title) {
    var ds = A.ds();
    if (perm && !A.can(perm)) { el.innerHTML = EV.pageTitle(title) + '<div class="card">' + EV.emptyState('You do not have access to this page', 'Your role (' + A.roleLabel(A.role()) + ') does not include the “' + perm + '” permission. Ask a super admin to change your role if you need it.', '<a class="btn btn-secondary" href="#/dashboard">Back to dashboard</a>', 'lock') + '</div>'; return true; }
    if (ds === 'loading') { el.innerHTML = EV.pageTitle(title) + '<div class="grid kpis">' + [1, 2, 3, 4].map(function () { return '<div class="card" aria-hidden="true"><div class="skeleton" style="height:16px;width:50%"></div><div class="skeleton" style="height:36px;margin-top:12px;width:70%"></div></div>'; }).join('') + '</div><p role="status" class="sr-only">Loading</p>'; return true; }
    if (ds === 'error') { el.innerHTML = EV.pageTitle(title) + '<div class="card">' + EV.errorState('retry') + '</div>'; EV.$('#retry').addEventListener('click', function () { var u = new URL(location.href); u.searchParams.delete('state'); location.href = u; location.reload(); }); return true; }
    return false;
  };
  A.denied = function (what) { return '<p class="tiny weak row" style="gap:6px">' + I('lock', 16) + 'You need the “' + esc(what) + '” permission for this action.</p>'; };
  A.audit = function (action, detail) { var a = S.get('auditNew') || []; a.unshift([new Date().toISOString().slice(0, 16).replace('T', ' '), A.roleLabel(A.role()) + ' (you, demo)', action, detail, '10.0.0.99']); S.set('auditNew', a.slice(0, 50)); };
  A.bookingOv = function () { return S.get('admBk') || {}; };
  A.bookings = function () { var ov = A.bookingOv(); return D.bookings.map(function (b) { return ov[b.id] ? Object.assign({}, b, ov[b.id]) : b; }); };
  A.setBooking = function (id, patch) { var ov = A.bookingOv(); ov[id] = Object.assign(ov[id] || {}, patch); S.set('admBk', ov); };
  A.vendorOv = function () { return S.get('admVen') || {}; };
  A.vendors = function () { var ov = A.vendorOv(); return D.vendors.map(function (v) { return ov[v.id] ? Object.assign({}, v, ov[v.id]) : v; }); };
  A.cust = function (b) { var e = D.eventById(b.event); return e ? D.custById(e.owner) : null; };
  A.paidFor = function (id) { return D.payments.filter(function (p) { return p.booking === id && (p.status === 'successful'); }).reduce(function (a, p) { return a + p.amount; }, 0); };
  A.hoursAgo = function (n) { return n < 24 ? n + ' h' : Math.round(n / 24) + ' d'; };
  A.sla = function (h, limit) { var r = h / limit; return r >= 1 ? '<span class="badge badge-error">' + I('alert', 14) + 'Over SLA ' + A.hoursAgo(h) + '</span>' : r >= .7 ? '<span class="badge badge-warning">' + I('clock', 14) + 'Due soon ' + A.hoursAgo(h) + '</span>' : '<span class="badge badge-success">' + I('check', 14) + 'On time ' + A.hoursAgo(h) + '</span>'; };
  A.range = function () { var w = +(EV.params().weeks || S.get('weeks') || 12); return [4, 8, 12].indexOf(w) >= 0 ? w : 12; };
  A.slice = function (arr, w) { return arr.slice(arr.length - w); };
  A.shortDate = function (d) { var p = d.split('-'); return +p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][p[1] - 1]; };
  A.prev = function (arr, w) { return arr.length >= 2 * w ? A.sum(arr.slice(arr.length - 2 * w, arr.length - w)) : null; };
  A.pct = function (cur, prev) { return prev ? Math.round((cur - prev) / prev * 100) : null; };
  A.sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  A.filterRow = function (extra) {
    var w = A.range();
    return '<form class="filters" role="search" aria-label="Filters" id="flt"><fieldset class="field" style="border:0;padding:0"><legend class="tiny weak" style="font-weight:400">Date range</legend><div class="segmented" role="group" aria-label="Date range">' + [[4, 'Last 4 weeks'], [8, 'Last 8 weeks'], [12, 'Last 12 weeks']].map(function (o) { return '<button type="button" data-w="' + o[0] + '" aria-pressed="' + (o[0] === w) + '">' + o[1] + '</button>'; }).join('') + '</div></fieldset>' + (extra || '') + '<p class="tiny weak" style="margin-left:auto;align-self:center">Synthetic data. Weeks start Monday.</p></form>';
  };
  A.wireFilter = function (el, redraw) { EV.$$('[data-w]', el).forEach(function (b) { b.addEventListener('click', function () { S.set('weeks', +b.getAttribute('data-w')); redraw(); var nb = EV.$('[data-w="' + b.getAttribute('data-w') + '"]'); if (nb) nb.focus(); EV.announce('Showing last ' + b.getAttribute('data-w') + ' weeks'); }); }); };
})(window);
