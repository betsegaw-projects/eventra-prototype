/* Eventra prototype: console shell + data table + CSV export. Depends on icons.js, ui.js. */
(function (g) {
  var EV = g.EV = g.EV || {}, $ = EV.$, esc = EV.esc, I = EV.icon;

  /* CSV with formula-injection guard (cells starting = + - @ get a leading apostrophe) */
  EV.csv = function (name, header, rows) {
    function cell(v) { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    var text = '\ufeff' + [header].concat(rows).map(function (r) { return r.map(cell).join(','); }).join('\r\n');
    var url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    return text;
  };

  /* Sortable, paginated table. cols: [{key,label,r:true,render(row)->html,sort(row)->value,text(row)->csv text}] */
  EV.dataTable = function (host, o) {
    var state = { sort: o.sort || null, dir: o.dir || 'asc', page: 1 }, size = o.pageSize || 10, uid = 'dt' + Math.random().toString(36).slice(2, 7);
    function sorted() { var rows = o.rows.slice(); if (state.sort) { var c = o.cols.filter(function (x) { return x.key === state.sort; })[0], f = c.sort || function (r) { return r[c.key]; }; rows.sort(function (a, b) { var x = f(a), y = f(b); return (x > y ? 1 : x < y ? -1 : 0) * (state.dir === 'asc' ? 1 : -1); }); } return rows; }
    function draw(focusSel) {
      var rows = sorted(), pages = Math.max(1, Math.ceil(rows.length / size)); state.page = Math.min(state.page, pages);
      var slice = rows.slice((state.page - 1) * size, state.page * size);
      var h = '<div class="table-wrap" tabindex="0" role="region" aria-label="' + esc(o.caption) + ', scrolls sideways"><table class="table"><caption class="sr-only">' + esc(o.caption) + '</caption><thead><tr>' +
        o.cols.map(function (c) { var s = state.sort === c.key, ar = s ? (state.dir === 'asc' ? 'ascending' : 'descending') : 'none'; return '<th scope="col" class="' + (c.r ? 'r' : '') + '"' + (c.sort !== false && c.key ? ' aria-sort="' + ar + '"' : '') + '>' + (c.sort !== false && c.key ? '<button class="th-btn" type="button" data-sort="' + esc(c.key) + '">' + esc(c.label) + (s ? I(state.dir === 'asc' ? 'chevron-up' : 'chevron-down', 16) : '<span style="width:16px"></span>') + '</button>' : esc(c.label)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        (slice.length ? slice.map(function (r) { return '<tr' + (o.rowAttr ? ' ' + o.rowAttr(r) : '') + '>' + o.cols.map(function (c, i) { var v = c.render ? c.render(r) : esc(r[c.key]); return i === 0 && o.rowHeader !== false ? '<th scope="row" style="position:static;background:none;font-weight:700">' + v + '</th>' : '<td class="' + (c.r ? 'r num' : '') + '">' + v + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + o.cols.length + '"><div class="empty" style="padding:24px"><p>' + esc(o.emptyText || 'Nothing to show for these filters.') + '</p></div></td></tr>') +
        '</tbody>' + (o.foot ? '<tfoot>' + o.foot(rows) + '</tfoot>' : '') + '</table></div>' +
        '<div class="pager"><span class="tiny weak" role="status">' + (rows.length ? 'Showing ' + ((state.page - 1) * size + 1) + ' to ' + Math.min(rows.length, state.page * size) + ' of ' + rows.length : '0 results') + '</span>' + (pages > 1 ? '<div class="btn-row"><button class="btn btn-secondary btn-sm" data-pg="-1" type="button"' + (state.page === 1 ? ' disabled' : '') + '>Previous</button><span class="tiny">Page ' + state.page + ' of ' + pages + '</span><button class="btn btn-secondary btn-sm" data-pg="1" type="button"' + (state.page === pages ? ' disabled' : '') + '>Next</button></div>' : '') + '</div>';
      host.innerHTML = h;
      if (focusSel) { var f = host.querySelector(focusSel); if (f) f.focus(); }
    }
    host.addEventListener('click', function (e) {
      var s = e.target.closest('[data-sort]'), p = e.target.closest('[data-pg]');
      if (s) { var k = s.getAttribute('data-sort'); if (state.sort === k) state.dir = state.dir === 'asc' ? 'desc' : 'asc'; else { state.sort = k; state.dir = 'asc'; } state.page = 1; draw('[data-sort="' + k + '"]'); EV.announce('Sorted by ' + s.textContent.trim() + ', ' + (state.dir === 'asc' ? 'ascending' : 'descending')); }
      if (p) { state.page += +p.getAttribute('data-pg'); draw(); EV.announce('Page ' + state.page); }
    });
    draw();
    return { set: function (rows) { o.rows = rows; state.page = 1; draw(); }, rows: function () { return sorted(); } };
  };

  /* Console shell. cfg: {product, sub, nav:[{group, items:[{id,label,icon,badge}]}], views:{id:fn(arg,query)->{title,crumbs}}, user:{name,role}, banner:fn()->html}. */
  EV.console = function (cfg) {
    var body = document.body; body.classList.add('console');
    body.insertAdjacentHTML('beforeend',
      '<div class="c-layout"><aside class="c-side" id="side" aria-label="' + esc(cfg.product) + ' navigation"><a class="c-brand" href="#/' + cfg.home + '"><i aria-hidden="true">E</i><span>Eventra<small>' + esc(cfg.sub) + '</small></span></a><nav class="c-nav" id="cnav" aria-label="Main">' +
      cfg.nav.map(function (gp) { return '<h2>' + esc(gp.group) + '</h2><ul>' + gp.items.map(function (it) { return '<li><a href="#/' + it.id + '" data-nav="' + it.id + '">' + I(it.icon, 20) + '<span>' + esc(it.label) + '</span>' + (it.badge ? '<span class="pill ' + (it.warn ? 'warn' : '') + '"><span class="sr-only">' + it.badge + ' waiting: </span>' + it.badge + '</span>' : '') + '</a></li>'; }).join('') + '</ul>'; }).join('') +
      '</nav><div class="c-user"><span class="avatar" aria-hidden="true">' + esc(cfg.user.name.split(' ').map(function (x) { return x[0]; }).join('').slice(0, 2)) + '</span><div class="grow"><b class="truncate" style="display:block">' + esc(cfg.user.name) + '</b><span class="tiny weak">' + esc(cfg.user.role) + '</span></div></div></aside>' +
      '<div class="c-main"><div id="banner">' + (cfg.banner ? cfg.banner() : '') + '</div><header class="c-top"><button class="btn btn-tertiary btn-icon menu-btn" id="menu" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="side">' + I('menu', 24) + '</button><span class="grow"></span>' + (cfg.topRight || '') + '</header><main id="main" class="c-content" tabindex="-1"></main></div></div><div class="scrim" id="scrim"></div>');
    var main = $('#main'), menu = $('#menu');
    function setNav(open) { body.classList.toggle('nav-open', open); menu.setAttribute('aria-expanded', open); if (open) { var a = $('[aria-current="page"]', $('#side')) || $('#cnav a'); a.focus(); } else menu.focus(); }
    menu.addEventListener('click', function () { setNav(!body.classList.contains('nav-open')); });
    $('#scrim').addEventListener('click', function () { setNav(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('nav-open')) setNav(false); });
    function route(keep) {
      var raw = location.hash.replace(/^#\/?/, ''), qi = raw.indexOf('?'), q = qi >= 0 ? raw.slice(qi + 1) : '', path = (qi >= 0 ? raw.slice(0, qi) : raw).split('/'), id = path[0] || cfg.home;
      EV.$$('[data-nav]').forEach(function (a) { var on = a.getAttribute('data-nav') === (cfg.navOf ? cfg.navOf(id) : id); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      var fn = cfg.views[id] || cfg.views.notfound, r = fn(main, path[1], new URLSearchParams(q), path.slice(2)) || {};
      document.title = (r.title || 'Eventra') + ' | ' + cfg.product + ' prototype';
      if (body.classList.contains('nav-open')) { body.classList.remove('nav-open'); menu.setAttribute('aria-expanded', 'false'); }
      if (!keep) { window.scrollTo(0, 0); var h = $('h1', main); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } EV.announce(r.title || 'Page loaded'); }
    }
    g.addEventListener('hashchange', function () { route(); });
    EV.protoBar('../index.html'); EV.skip('main');
    route();
    return { route: route, main: main };
  };
  EV.pageTitle = function (title, crumbs, actionsHtml) {
    return '<div class="page-title"><div>' + (crumbs ? '<nav class="crumbs" aria-label="Breadcrumb">' + crumbs.map(function (c, i) { return c[1] && i < crumbs.length - 1 ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span' + (i === crumbs.length - 1 ? ' aria-current="page"' : '') + '>' + esc(c[0]) + '</span>'; }).join(' / ') + '</nav>' : '') + '<h1>' + esc(title) + '</h1></div>' + (actionsHtml ? '<div class="btn-row">' + actionsHtml + '</div>' : '') + '</div>';
  };
})(window);
