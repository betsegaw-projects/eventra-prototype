(function () {
  var EV = window.EV, A = window.A, S = EV.store, D = EV.data, I = EV.icon;
  function banner() {
    var id = S.get('actingAs'); if (!id) return '';
    return '<div class="acting-banner" role="status">' + I('alert', 20) + '<span><b>Acting as ' + EV.esc(D.vById[id].name) + '.</b> Your actions are recorded as staff actions on behalf of this vendor.</span><button class="btn btn-secondary btn-sm" id="stop" type="button">Stop acting</button></div>';
  }
  var shell;
  function refreshBanner() { var b = EV.$('#banner'); b.innerHTML = banner(); var s = EV.$('#stop'); if (s) s.addEventListener('click', function () { S.set('actingAs', null); refreshBanner(); EV.toast('Stopped acting as vendor'); shell.route(true); }); }
  var pendingV = A.vendors().filter(function (v) { return v.status === 'pending_review'; }).length;
  var roles = D.roles.map(function (r) { return '<option value="' + r + '"' + (r === A.role() ? ' selected' : '') + '>' + EV.esc(A.roleLabel(r)) + '</option>'; }).join('');
  shell = EV.console({
    product: 'Back office', sub: 'Back office', home: 'dashboard', user: { name: 'Biruk Hailu (demo)', role: A.roleLabel(A.role()) },
    nav: [
      { group: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard', icon: 'home' }, { id: 'ops', label: 'Operations board', icon: 'list', badge: 3, warn: true }] },
      { group: 'Marketplace', items: [{ id: 'vendors', label: 'Vendors', icon: 'store', badge: pendingV || 0 }, { id: 'bookings', label: 'Bookings', icon: 'file' }, { id: 'calendar', label: 'Calendar', icon: 'calendar' }, { id: 'customers', label: 'Customers', icon: 'users' }] },
      { group: 'Money and insight', items: [{ id: 'finance', label: 'Finance', icon: 'wallet' }, { id: 'reports', label: 'Reports', icon: 'chart' }] },
      { group: 'Platform', items: [{ id: 'content', label: 'Content', icon: 'edit' }, { id: 'settings', label: 'Settings', icon: 'sliders' }, { id: 'staff', label: 'Staff and roles', icon: 'shield' }, { id: 'audit', label: 'Audit log', icon: 'history' }] }
    ],
    views: A.views, banner: banner, navOf: function (id) { return id; },
    topRight: '<div class="field" style="margin:0;display:flex;align-items:center;gap:8px"><label for="rolesel" class="tiny weak" style="margin:0;font-weight:400;white-space:nowrap">Demo: view as</label><select id="rolesel" style="min-height:44px;padding:4px 12px;width:auto">' + roles + '</select></div>'
  });
  A.shell = shell; shell.refreshBanner = refreshBanner; refreshBanner();
  EV.$('#rolesel').addEventListener('change', function () { S.set('adminRole', this.value); var u = new URL(location.href); u.searchParams.delete('role'); location.href = u; location.reload(); });
})();
