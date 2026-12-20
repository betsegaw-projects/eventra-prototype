/* Eventra prototype: accessible charts (vanilla SVG/HTML). Follows the dataviz skill:
   thin 2px lines, 4px rounded bar ends, hairline solid grid, direct end labels, legend for >= 2 series,
   crosshair tooltip + keyboard arrows, a table view on every chart, text in text tokens (never series colour),
   labels inserted with textContent only. Data shown is SYNTHETIC and each chart says so in its caption. */
(function (g) {
  var EV = g.EV = g.EV || {}, C = EV.charts = {};
  var NS = 'http://www.w3.org/2000/svg', uid = 0;
  function svg(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function h(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  var SERIES = ['#5a3dcc', '#f47230', '#00b894', '#f2a600'];   /* fixed order; never cycled (validated: no FAIL) */
  var RAMP = ['#b2a4eb', '#907be0', '#6f56d6', '#553ac2', '#3b239e'];   /* ordinal ramp, validated --ordinal */

  function niceMax(v) { if (v <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; var m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10; return m * p; }
  function tick(v, fmt) { return fmt ? fmt(v) : EV.compact(v); }

  /* figure frame: title, caption, table-view toggle, legend */
  function frame(el, o) {
    var id = 'ch' + (++uid);
    el.textContent = '';
    var fig = h('figure', 'chart', null, el); fig.style.margin = '0';
    var head = h('div', 'row between top wrap', null, fig); head.style.marginBottom = '8px';
    var tw = h('div', 'grow', null, head);
    var ti = h('h2', null, o.title, tw); ti.id = id + '-t'; ti.style.fontSize = '1rem'; ti.style.lineHeight = '1.5rem';
    if (o.subtitle) { var st = h('p', 'weak tiny', o.subtitle, tw); }
    var tog = h('button', 'btn btn-tertiary btn-sm', 'View as table', head); tog.type = 'button'; tog.setAttribute('aria-pressed', 'false'); tog.setAttribute('aria-controls', id + '-tbl');
    var vis = h('div', 'chart-vis', null, fig);
    var tbl = h('div', 'chart-tbl', null, fig); tbl.id = id + '-tbl'; tbl.hidden = true;
    tog.addEventListener('click', function () { var on = tog.getAttribute('aria-pressed') !== 'true'; tog.setAttribute('aria-pressed', on); tog.textContent = on ? 'View as chart' : 'View as table'; vis.hidden = on; tbl.hidden = !on; });
    var cap = h('figcaption', 'weak tiny', o.caption || 'Synthetic prototype data.', fig); cap.style.marginTop = '8px';
    return { id: id, fig: fig, vis: vis, tbl: tbl };
  }
  function tableView(host, o, cols, rows) {
    var w = h('div', 'table-wrap', null, host); w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', o.title + ' table, scrolls sideways'); var t = h('table', 'table', null, w);
    var cp = h('caption', 'sr-only', o.title + ' (table view)', t);
    var th = h('thead', null, null, t), tr = h('tr', null, null, th);
    cols.forEach(function (c, i) { var x = h('th', i ? 'r' : '', c, tr); x.scope = 'col'; });
    var tb = h('tbody', null, null, t);
    rows.forEach(function (r) { var tr2 = h('tr', null, null, tb); r.forEach(function (c, i) { if (i === 0) { var hd = h('th', null, c, tr2); hd.scope = 'row'; hd.style.fontWeight = '400'; hd.style.background = 'transparent'; hd.style.position = 'static'; } else h('td', 'r num', c, tr2); }); });
  }

  /* ---- Stat tile with optional sparkline. delta: {text, dir:'up'|'down'|'flat', good:boolean} ---- */
  C.stat = function (o) {
    var d = document.createElement('div'); d.className = 'card stat';
    h('span', 'stat-label', o.label, d);
    h('span', 'stat-value num-prop', o.value, d);
    if (o.delta) {
      var cls = o.delta.dir === 'flat' ? 'flat' : (o.delta.good ? 'good' : 'bad');
      var de = h('span', 'stat-delta ' + cls, null, d);
      de.innerHTML = EV.icon(o.delta.dir === 'up' ? 'arrow-up' : o.delta.dir === 'down' ? 'arrow-down' : 'minus', 14);
      de.appendChild(document.createTextNode(o.delta.text));
      var sr = h('span', 'sr-only', o.delta.good ? ' (good)' : o.delta.dir === 'flat' ? '' : ' (needs attention)', de);
    }
    if (o.spark && o.spark.length > 1) {
      var W = 120, H = 32, mx = Math.max.apply(null, o.spark), mn = Math.min.apply(null, o.spark), rg = (mx - mn) || 1;
      var s = svg('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', focusable: 'false', style: 'margin-top:8px;max-width:100%' }, d);
      var pts = o.spark.map(function (v, i) { return [2 + i * (W - 8) / (o.spark.length - 1), H - 4 - (v - mn) / rg * (H - 10)]; });
      svg('polyline', { points: pts.map(function (p) { return p.join(','); }).join(' '), fill: 'none', stroke: '#c9c5d8', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s);
      var last = pts[pts.length - 1]; svg('circle', { cx: last[0], cy: last[1], r: 4, fill: '#5a3dcc', stroke: '#fff', 'stroke-width': 2 }, s);
    }
    return d;
  };

  /* ---- Line / area chart (1-4 series). o: {title, subtitle, labels[], series:[{name,values}], fmt, area, caption, labelFmt} ---- */
  C.line = function (el, o) {
    var f = frame(el, o), W = Math.max(300, Math.min(760, el.clientWidth || 640)), H = 260, m = { l: 44, r: W < 480 ? (o.series.length > 1 ? 70 : 20) : 96, t: 12, b: 32 }, n = o.labels.length;
    var all = [].concat.apply([], o.series.map(function (s) { return s.values; })), mx = niceMax(Math.max.apply(null, all) * 1.05);
    var pw = W - m.l - m.r, ph = H - m.t - m.b;
    function X(i) { return m.l + (n === 1 ? pw / 2 : i * pw / (n - 1)); } function Y(v) { return m.t + ph - v / mx * ph; }
    var box = h('div', null, null, f.vis); box.style.position = 'relative';
    var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', role: 'group', tabindex: '0', 'aria-labelledby': f.id + '-t', 'aria-describedby': f.id + '-help', style: 'display:block;height:auto;overflow:visible;touch-action:pan-y' }, box);
    h('p', 'sr-only', 'Use left and right arrow keys to move between points. A table view is available.', box).id = f.id + '-help';
    for (var i = 0; i <= 4; i++) { var v = mx * i / 4, y = Y(v); svg('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, stroke: i === 0 ? '#c9c5d8' : '#e7e5ef', 'stroke-width': 1 }, s); var tt = svg('text', { x: m.l - 8, y: y + 4, 'text-anchor': 'end', fill: '#60597a', 'font-size': 12 }, s); tt.textContent = tick(v, o.fmt); }
    var step = Math.ceil(n / 6);
    o.labels.forEach(function (l, i2) { if ((i2 % step === 0 && (n - 1 - i2) >= step) || i2 === n - 1) { var t2 = svg('text', { x: X(i2), y: H - 8, 'text-anchor': i2 === 0 ? 'start' : i2 === n - 1 ? 'end' : 'middle', fill: '#60597a', 'font-size': 12 }, s); t2.textContent = o.labelFmt ? o.labelFmt(l) : l; } });
    o.series.forEach(function (se, k) {
      var col = SERIES[k], pts = se.values.map(function (v, i3) { return X(i3) + ',' + Y(v); });
      if (o.area && o.series.length === 1) svg('polygon', { points: X(0) + ',' + Y(0) + ' ' + pts.join(' ') + ' ' + X(n - 1) + ',' + Y(0), fill: col, opacity: .1 }, s);
      svg('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, s);
      var lx = X(n - 1), ly = Y(se.values[n - 1]);
      svg('circle', { cx: lx, cy: ly, r: 4, fill: col, stroke: '#fff', 'stroke-width': 2 }, s);
      if (o.series.length > 1 || o.endLabel) { var dl = svg('text', { x: lx + 10, y: ly + 4, fill: '#211a3d', 'font-size': 12, 'font-weight': 700 }, s); dl.textContent = se.name; }   /* text token, colour sits on the mark */
    });
    var cross = svg('line', { y1: m.t, y2: m.t + ph, stroke: '#7d7699', 'stroke-width': 1, visibility: 'hidden' }, s);
    var dots = o.series.map(function (se, k) { return svg('circle', { r: 4, fill: SERIES[k], stroke: '#fff', 'stroke-width': 2, visibility: 'hidden' }, s); });
    var tip = h('div', 'chart-tip', null, box); tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
    tip.style.cssText = 'position:absolute;pointer-events:none;background:#fff;border:1px solid #c9c5d8;border-radius:8px;box-shadow:0 4px 16px rgba(33,26,61,.16);padding:8px 12px;font-size:14px;line-height:20px;min-width:140px;z-index:5;white-space:nowrap';
    var cur = -1;
    function show(i4) {
      cur = i4; var x = X(i4);
      cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
      o.series.forEach(function (se, k) { dots[k].setAttribute('cx', x); dots[k].setAttribute('cy', Y(se.values[i4])); dots[k].setAttribute('visibility', 'visible'); });
      tip.textContent = '';
      var hd = h('div', 'weak', o.labelFmt ? o.labelFmt(o.labels[i4]) : o.labels[i4], tip);
      o.series.forEach(function (se, k) {
        var r = h('div', 'row', null, tip); r.style.gap = '8px';
        var key = h('span', null, null, r); key.style.cssText = 'display:inline-block;width:14px;height:2px;background:' + SERIES[k] + ';border-radius:2px';
        var val = h('b', 'num', (o.fmtFull || o.fmt || EV.compact)(se.values[i4]), r);
        if (o.series.length > 1) h('span', 'weak', se.name, r);
      });
      tip.hidden = false;
      var bw = box.clientWidth, px = x / W * bw, tw2 = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(bw - tw2, px + 12 > bw - tw2 ? px - tw2 - 12 : px + 12)) + 'px'; tip.style.top = '0px';
      s.setAttribute('aria-label', (o.labelFmt ? o.labelFmt(o.labels[i4]) : o.labels[i4]) + ': ' + o.series.map(function (se) { return se.name + ' ' + (o.fmtFull || o.fmt || EV.compact)(se.values[i4]); }).join(', '));
    }
    function hide() { cross.setAttribute('visibility', 'hidden'); dots.forEach(function (d) { d.setAttribute('visibility', 'hidden'); }); tip.hidden = true; cur = -1; }
    s.addEventListener('pointermove', function (e) { var r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; var i5 = Math.round((x - m.l) / (pw / Math.max(1, n - 1))); show(Math.max(0, Math.min(n - 1, i5))); });
    s.addEventListener('pointerleave', function () { if (document.activeElement !== s) hide(); });
    s.addEventListener('focus', function () { show(cur < 0 ? n - 1 : cur); });
    s.addEventListener('blur', hide);
    s.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(Math.max(0, Math.min(n - 1, (cur < 0 ? n - 1 : cur) + (e.key === 'ArrowRight' ? 1 : -1)))); } else if (e.key === 'Escape') hide(); });
    if (o.series.length > 1) {
      var lg = h('ul', 'plain-list row wrap', null, f.vis); lg.style.marginTop = '8px'; lg.setAttribute('aria-label', 'Legend');
      o.series.forEach(function (se, k) { var li = h('li', 'row tiny', null, lg); li.style.gap = '6px'; var sw = h('span', null, null, li); sw.style.cssText = 'display:inline-block;width:16px;height:2px;background:' + SERIES[k]; h('span', null, se.name, li); });
    }
    tableView(f.tbl, o, [o.xHead || 'Period'].concat(o.series.map(function (x) { return x.name; })), o.labels.map(function (l, i6) { return [o.labelFmt ? o.labelFmt(l) : l].concat(o.series.map(function (se) { return (o.fmtFull || o.fmt || EV.compact)(se.values[i6]); })); }));
  };

  /* ---- Ranked horizontal bars (one hue; value at the tip; table view). rows: [{name, value, note}] ---- */
  C.bars = function (el, o) {
    var f = frame(el, o), mx = Math.max.apply(null, o.rows.map(function (r) { return r.value; })) || 1;
    var ul = h('ul', 'plain-list', null, f.vis); ul.setAttribute('aria-label', o.title);
    o.rows.forEach(function (r) {
      var li = h('li', null, null, ul); li.style.cssText = 'display:grid;grid-template-columns:minmax(96px,30%) 1fr auto;gap:12px;align-items:center;min-height:32px;padding:4px 0';
      li.title = r.name + ': ' + (o.fmt ? o.fmt(r.value) : r.value);
      var nm = h('span', 'truncate', r.name, li);
      var tr = h('span', null, null, li); tr.style.cssText = 'display:block;height:16px;position:relative';
      var bar = h('span', null, null, tr); bar.style.cssText = 'display:block;height:16px;border-radius:0 4px 4px 0;background:' + (r.hi ? '#5a3dcc' : (o.emphasis ? '#c9c5d8' : '#5a3dcc')) + ';width:' + Math.max(2, r.value / mx * 100) + '%;transition:width 150ms';
      h('span', 'num', o.fmt ? o.fmt(r.value) : String(r.value), li).style.fontWeight = '700';
    });
    tableView(f.tbl, o, [o.xHead || 'Item', o.valHead || 'Value'], o.rows.map(function (r) { return [r.name, o.fmt ? o.fmt(r.value) : String(r.value)]; }));
  };

  /* ---- Funnel as an ordinal ramp (stages are ordered). rows: [{step, value}] ---- */
  C.funnel = function (el, o) {
    var f = frame(el, o), top = o.rows[0].value;
    var ul = h('ol', 'plain-list', null, f.vis); ul.setAttribute('aria-label', o.title);
    o.rows.forEach(function (r, i) {
      var li = h('li', null, null, ul); li.style.cssText = 'display:grid;grid-template-columns:minmax(120px,30%) 1fr;gap:12px;align-items:center;padding:4px 0;min-height:40px';
      h('span', null, r.step, li);
      var wrap = h('span', null, null, li); wrap.style.cssText = 'display:flex;align-items:center;gap:8px';
      var bar = h('span', null, null, wrap); bar.style.cssText = 'display:block;height:24px;border-radius:4px;background:' + RAMP[Math.min(i, 4)] + ';width:' + Math.max(3, r.value / top * 70) + '%';
      var lab = h('span', 'num', null, wrap);
      var b = h('b', null, EV.compact(r.value), lab);
      var pct = i === 0 ? '' : ' · ' + Math.round(r.value / o.rows[i - 1].value * 100) + '% of previous step';
      h('span', 'weak tiny', pct, lab);
    });
    tableView(f.tbl, o, ['Step', 'Count', '% of previous'], o.rows.map(function (r, i) { return [r.step, EV.compact(r.value), i === 0 ? '' : Math.round(r.value / o.rows[i - 1].value * 100) + '%']; }));
  };

  /* ---- Thin segmented bar (part-to-whole) with legend and swatch text ---- */
  C.segments = function (parts, label) {
    var tot = parts.reduce(function (a, p) { return a + p.value; }, 0) || 1;
    var d = document.createElement('div');
    var bar = h('div', null, null, d); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', label + ': ' + parts.map(function (p) { return p.name + ' ' + Math.round(p.value / tot * 100) + '%'; }).join(', '));
    bar.style.cssText = 'display:flex;gap:2px;height:8px;border-radius:999px;overflow:hidden';
    parts.forEach(function (p, i) { var s = h('span', null, null, bar); s.style.cssText = 'flex:' + p.value + ';background:' + (p.color || SERIES[i]) + ';min-width:2px'; });
    return d;
  };

  /* ---- Meter: ratio against a limit; same-ramp track ---- */
  C.meter = function (value, max, label, tone) {
    var d = document.createElement('div'); var p = Math.min(100, Math.round(value / max * 100));
    d.innerHTML = '<div class="progress' + (tone ? ' ' + tone : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '" aria-label="' + EV.esc(label) + '"><span style="width:' + p + '%"></span></div>';
    return d;
  };
  C.SERIES = SERIES; C.RAMP = RAMP;
})(window);
