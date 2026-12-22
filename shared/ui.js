/* Eventra prototype: shared UI helpers (no dependencies). Depends on icons.js. */
(function (g) {
  var EV = g.EV = g.EV || {};
  var doc = document;

  /* ---------- basics ---------- */
  EV.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  EV.$ = function (sel, root) { return (root || doc).querySelector(sel); };
  EV.$$ = function (sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); };
  EV.params = function () { var o = {}; new URLSearchParams(location.search).forEach(function (v, k) { o[k] = v; }); return o; };
  EV.sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  /* Network simulation: ?net=slow adds latency, ?net=offline fails. Used to exercise loading/offline states. */
  EV.net = function () { return EV.params().net || (EV.store.get('net') || 'online'); };
  EV.delay = function (ms) { var n = EV.net(); return EV.sleep(n === 'slow' ? ms * 8 : ms); };
  EV.pick = function (obj) { return obj; };

  /* ---------- local state (demo flow only; prefixed so Reset can clear it) ---------- */
  var PFX = 'evproto:';
  EV.store = {
    get: function (k) { try { var v = localStorage.getItem(PFX + k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch (e) { /* storage unavailable: demo still works in memory */ } },
    reset: function () { try { Object.keys(localStorage).filter(function (k) { return k.indexOf(PFX) === 0; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {} }
  };

  /* ---------- money: integer santim, never floats ---------- */
  EV.money = function (santim, opts) {
    var neg = santim < 0, a = Math.abs(Math.round(santim)), whole = Math.floor(a / 100), cents = a % 100;
    var s = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (cents) s += '.' + (cents < 10 ? '0' : '') + cents;
    return (neg ? '−' : '') + ((opts && opts.bare) ? '' : 'ETB ') + s;
  };
  EV.compact = function (n) { return n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };

  /* ---------- i18n (en + DRAFT am + pseudo-locale for expansion tests) ---------- */
  EV.dict = EV.dict || { en: {}, am: {} };
  EV.lang = EV.params().lang || EV.store.get('lang') || 'en';
  EV.setLang = function (l) { EV.lang = l; EV.store.set('lang', l); doc.documentElement.lang = l === 'xx' ? 'en' : l; };
  EV.t = function (key, fallback) {
    var en = EV.dict.en[key]; if (en == null) en = fallback != null ? fallback : key;
    if (EV.lang === 'am') return EV.dict.am[key] != null ? EV.dict.am[key] : en;
    if (EV.lang === 'xx') { /* pseudo-locale: ~40% longer + accented, brackets reveal truncation */
      var map = { a: 'á', e: 'é', i: 'í', o: 'ö', u: 'ü', c: 'ç', n: 'ñ' };
      var p = en.replace(/[aeioucn]/g, function (c) { return map[c]; });
      return '[' + p + ' ' + new Array(Math.ceil(en.length * 0.4) + 1).join('~') + ']';
    }
    return en;
  };
  doc.documentElement.lang = EV.lang === 'xx' ? 'en' : EV.lang;

  /* ---------- status badges: colour + icon + text, never colour alone ---------- */
  var ST = {
    requested: ['neutral', 'clock', 'Requested'], quoted: ['info', 'file', 'Quote received'], awaiting_deposit: ['warning', 'wallet', 'Awaiting deposit'],
    confirmed: ['success', 'check-circle', 'Confirmed'], in_service: ['info', 'refresh', 'In service'], completed: ['success', 'check', 'Completed'],
    cancelled: ['neutral', 'x', 'Cancelled'], declined: ['error', 'x-circle', 'Declined'], expired: ['neutral', 'clock', 'Expired'], disputed: ['error', 'alert', 'Disputed'],
    draft: ['neutral', 'edit', 'Draft'], submitted: ['warning', 'clock', 'Submitted'], under_planning: ['info', 'list', 'Under planning'],
    in_preparation: ['info', 'list', 'In preparation'], in_progress: ['info', 'refresh', 'In progress'], archived: ['neutral', 'inbox', 'Archived'],
    approved: ['success', 'shield', 'Approved'], rejected: ['error', 'x-circle', 'Rejected'], suspended: ['error', 'alert', 'Suspended'],
    pending: ['warning', 'clock', 'Pending'], successful: ['success', 'check-circle', 'Confirmed'], failed: ['error', 'x-circle', 'Failed'],
    refunded: ['neutral', 'refresh', 'Refunded'], partially_refunded: ['neutral', 'refresh', 'Part refunded'], reconciliation_required: ['warning', 'alert', 'Needs review'],
    accrued: ['info', 'percent', 'Accrued'], invoiced: ['warning', 'file', 'Invoiced'], paid: ['success', 'check-circle', 'Paid'], waived: ['neutral', 'minus', 'Waived'],
    accepted: ['success', 'check-circle', 'Accepted'], declined_rsvp: ['error', 'x-circle', 'Declined'], tentative: ['warning', 'clock', 'Maybe'],
    open: ['warning', 'alert', 'Open'], investigating: ['info', 'search', 'Investigating'], resolved: ['success', 'check', 'Resolved'],
    active: ['success', 'check-circle', 'Active'], inactive: ['neutral', 'minus', 'Inactive'], pending_review: ['warning', 'clock', 'In review'],
    sent: ['info', 'send', 'Sent'], superseded: ['neutral', 'history', 'Replaced'], published: ['success', 'check-circle', 'Published'], hidden: ['neutral', 'eye', 'Hidden'], flagged: ['warning', 'flag', 'Flagged']
  };
  EV.badge = function (status, labelOverride) {
    var s = ST[status] || ['neutral', 'info', status];
    return '<span class="badge badge-' + s[0] + '">' + EV.icon(s[1], 14) + EV.esc(labelOverride || EV.t('st.' + status, s[2])) + '</span>';
  };
  EV.stars = function (avg, count) {
    if (!count || count < 3) return '<span class="badge badge-neutral">' + EV.t('new', 'New') + '</span>';
    return '<span class="rating">' + EV.icon('star', 16) + '<span>' + avg.toFixed(1) + '</span><span class="weak" style="font-weight:400">(' + count + ')</span><span class="sr-only"> ' + EV.t('ratingOf5', 'out of 5, from reviews') + '</span></span>';
  };

  /* ---------- live region + toast ---------- */
  var live;
  function ensureRegions() {
    if (live) return;
    live = doc.createElement('div'); live.className = 'sr-only'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); live.id = 'ev-live';
    doc.body.appendChild(live);
    var tr = doc.createElement('div'); tr.className = 'toast-region'; tr.id = 'ev-toasts'; doc.body.appendChild(tr);
  }
  EV.announce = function (msg) { ensureRegions(); live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); };
  EV.toast = function (msg, type) {
    ensureRegions();
    var t = doc.createElement('div'); t.className = 'toast';
    t.innerHTML = EV.icon(type === 'error' ? 'x-circle' : 'check-circle', 20) + '<span></span>';
    t.lastChild.textContent = msg;
    EV.$('#ev-toasts').appendChild(t);
    EV.announce(msg);
    setTimeout(function () { t.remove(); }, 4500);
  };

  /* ---------- dialogs (native <dialog>: focus trap + Esc + focus return) ---------- */
  EV.dialog = function (html, opts) {
    opts = opts || {};
    var d = doc.createElement('dialog'); d.className = 'modal' + (opts.sheet ? ' sheet' : '');
    d.setAttribute('aria-labelledby', 'dlg-title');
    d.innerHTML = '<div class="modal-body">' + html + '</div>';
    doc.body.appendChild(d);
    var opener = doc.activeElement;
    d.addEventListener('close', function () { d.remove(); if (opener && opener.focus) opener.focus(); if (opts.onClose) opts.onClose(d.returnValue); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close('dismiss'); });
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    var first = EV.$('[data-autofocus]', d) || EV.$('h2', d);
    if (first) { if (!first.hasAttribute('tabindex') && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(first.tagName)) first.setAttribute('tabindex', '-1'); first.focus(); }
    EV.$$('[data-close]', d).forEach(function (b) { b.addEventListener('click', function () { d.close(b.getAttribute('data-close')); }); });
    return d;
  };
  /* Destructive actions get friction: explicit consequence + confirm button naming the action (book: "add friction") */
  EV.confirm = function (o) {
    return new Promise(function (resolve) {
      var html = '<h2 id="dlg-title">' + EV.esc(o.title) + '</h2><p>' + (o.bodyHtml || EV.esc(o.body || '')) + '</p>' +
        '<div class="modal-actions"><button class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-close="yes">' + EV.esc(o.confirm || 'Confirm') + '</button>' +
        '<button class="btn btn-tertiary" data-close="no" data-autofocus>' + EV.esc(o.cancel || 'Keep it') + '</button></div>';
      EV.dialog(html, { onClose: function (v) { resolve(v === 'yes'); } });
    });
  };

  /* ---------- forms: validate on submit, summary at top with links, errors above fields ---------- */
  EV.validate = function (form, rules) {
    EV.$$('.field.invalid', form).forEach(function (f) { f.classList.remove('invalid'); EV.$$('input,select,textarea', f).forEach(function (i) { i.removeAttribute('aria-invalid'); }); });
    var old = EV.$('.error-summary', form); if (old) old.remove();
    var errs = [];
    rules.forEach(function (r) {
      var group = form.elements[r.name]; if (!group) return;
      var isGroup = !group.tagName;
      var el = isGroup ? group[0] : group;
      var val = isGroup ? (group.value || '') : (el.type === 'checkbox') ? el.checked : (el.value || '').trim();
      var msg = null;
      if (r.required && (val === '' || val === false)) msg = r.requiredMsg || ('Enter ' + (r.label || r.name).toLowerCase());
      else if (r.test && val !== '' && val !== false) msg = r.test(val);
      if (msg) {
        var field = el.closest('.field'); if (field) {
          field.classList.add('invalid');
          var e = EV.$('.err', field); if (!e) { e = doc.createElement('span'); e.className = 'err'; var lbl = EV.$('label,legend,.label', field); (lbl || field).insertAdjacentElement(lbl ? 'afterend' : 'afterbegin', e); }
          if (!e.id) e.id = 'err-' + r.name;
          e.innerHTML = EV.icon('x-circle', 16) + '<span></span>'; e.lastChild.textContent = msg;
          if (isGroup) { var fs = el.closest('fieldset'); if (fs) { fs.setAttribute('aria-describedby', e.id); } EV.$$('input', fs || field).forEach(function (x) { x.setAttribute('aria-invalid', 'true'); }); } else { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', e.id); }
        }
        if (!el.id) el.id = 'f-' + r.name;
        errs.push({ id: el.id, msg: msg });
      }
    });
    if (errs.length) {
      var s = doc.createElement('div'); s.className = 'error-summary'; s.setAttribute('role', 'alert'); s.tabIndex = -1;
      s.innerHTML = '<h2>' + EV.icon('alert', 20) + EV.esc(errs.length === 1 ? 'Fix 1 problem to continue' : 'Fix ' + errs.length + ' problems to continue') + '</h2><ul></ul>';
      errs.forEach(function (e) { var li = doc.createElement('li'), a = doc.createElement('a'); a.href = '#' + e.id; a.textContent = e.msg; a.addEventListener('click', function (ev) { ev.preventDefault(); var t = doc.getElementById(e.id); if (t) t.focus(); }); li.appendChild(a); EV.$('ul', s).appendChild(li); });
      form.insertBefore(s, form.firstChild); s.focus();
      return false;
    }
    return true;
  };
  EV.clearOnInput = function (form) {
    form.addEventListener('input', function (e) { var f = e.target.closest && e.target.closest('.field.invalid'); if (f) { f.classList.remove('invalid'); EV.$$('input,select,textarea', f).forEach(function (i) { i.removeAttribute('aria-invalid'); }); } });
  };

  /* ---------- tabs with roving tabindex + arrow keys ---------- */
  EV.tabs = function (list, onSelect) {
    var tabs = EV.$$('[role=tab]', list);
    function select(t, focus) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; var p = doc.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on; });
      if (t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (focus) t.focus(); if (onSelect) onSelect(t);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight') n = tabs[(i + 1) % tabs.length]; else if (k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (k === 'Home') n = tabs[0]; else if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    return { select: function (i) { select(tabs[i]); } };
  };

  /* ---------- prototype bar + page frame ---------- */
  EV.protoBar = function (backHref) {
    var b = doc.createElement('div'); b.className = 'proto-bar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Prototype notice');
    b.innerHTML = '<span><b>Prototype.</b> Fictional data. Nothing is saved or sent.</span>' +
      (backHref ? '<a href="' + backHref + '">All prototypes</a>' : '') + '<button type="button" id="ev-reset">Reset demo</button>';
    doc.body.insertBefore(b, doc.body.firstChild);
    EV.$('#ev-reset', b).addEventListener('click', function () { EV.store.reset(); EV.toast('Demo reset'); setTimeout(function () { location.href = location.pathname; }, 400); });
    var m = doc.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; doc.head.appendChild(m);
  };
  EV.skip = function (target) {
    var a = doc.createElement('a'); a.className = 'skip-link'; a.href = '#' + target; a.textContent = 'Skip to main content';
    a.addEventListener('click', function (e) { e.preventDefault(); var t = doc.getElementById(target); if (t) { t.setAttribute('tabindex', '-1'); t.focus(); } });
    doc.body.insertBefore(a, doc.body.firstChild);
  };
  EV.focusMain = function (main) { var h = EV.$('h1', main) || main; h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); doc.title = (h.textContent || 'Eventra').trim() + ' | Eventra prototype'; };

  /* ---------- placeholder art (decorative, deterministic). Real photography replaces this. ---------- */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  var PAL = [['#d8d0f7', '#907be0', '#5a3dcc'], ['#fde7d9', '#f6a77c', '#d1561a'], ['#d6f4ec', '#6fd3b9', '#0b8a6c'], ['#fcefc8', '#f2c75a', '#a87400'], ['#fadcea', '#ee9dc0', '#b0366f'], ['#dbe7fb', '#82acef', '#2a5db0']];
  var IMG = (doc.currentScript && doc.currentScript.src || '').replace(/ui\.js.*$/, '') + 'img/';
  var PHOTOS = { venue: 3, decor: 3, cake: 3, car: 3, music: 3 }; /* photos per category in shared/img; others keep the SVG */
  EV.art = function (seed, kind, opts) {
    var h = hash(seed + (kind || '')), p = PAL[h % PAL.length], r = (h >> 3) % 40;
    var m = '';
    switch (kind) {
      case 'venue': m = '<path d="M60 200V90a60 60 0 0 1 120 0v110" fill="none" stroke="' + p[2] + '" stroke-width="6" opacity=".55"/><path d="M90 200V100a30 30 0 0 1 60 0v100" fill="' + p[1] + '" opacity=".5"/>'; break;
      case 'photo': m = '<rect x="90" y="60" width="140" height="96" rx="14" fill="' + p[1] + '" opacity=".6"/><circle cx="160" cy="108" r="30" fill="' + p[0] + '"/><circle cx="160" cy="108" r="16" fill="' + p[2] + '" opacity=".6"/>'; break;
      case 'catering': m = '<circle cx="160" cy="110" r="52" fill="' + p[1] + '" opacity=".55"/><circle cx="160" cy="110" r="34" fill="' + p[0] + '"/><path d="M96 70v80M232 70v80" stroke="' + p[2] + '" stroke-width="6" opacity=".5" stroke-linecap="round"/>'; break;
      case 'decor': m = '<circle cx="110" cy="120" r="36" fill="' + p[1] + '" opacity=".55"/><circle cx="165" cy="95" r="44" fill="' + p[2] + '" opacity=".4"/><circle cx="215" cy="130" r="30" fill="' + p[1] + '" opacity=".5"/>'; break;
      case 'music': m = '<path d="M20 120 q30 -50 60 0 t60 0 t60 0 t60 0 t60 0" fill="none" stroke="' + p[2] + '" stroke-width="6" opacity=".5"/><path d="M20 140 q30 -30 60 0 t60 0 t60 0 t60 0 t60 0" fill="none" stroke="' + p[1] + '" stroke-width="6" opacity=".7"/>'; break;
      case 'car': m = '<rect x="70" y="100" width="180" height="40" rx="14" fill="' + p[2] + '" opacity=".55"/><path d="M100 100l20-28h80l20 28z" fill="' + p[1] + '" opacity=".7"/><circle cx="115" cy="142" r="14" fill="' + p[2] + '"/><circle cx="205" cy="142" r="14" fill="' + p[2] + '"/>'; break;
      case 'cake': m = '<rect x="105" y="110" width="110" height="46" rx="8" fill="' + p[1] + '" opacity=".7"/><rect x="125" y="80" width="70" height="34" rx="8" fill="' + p[0] + '"/><path d="M160 80V62" stroke="' + p[2] + '" stroke-width="5" stroke-linecap="round"/>'; break;
      case 'beauty': m = '<path d="M140 150c-30-10-40-50-10-70 20 20 40 30 30 70z" fill="' + p[1] + '" opacity=".6"/><circle cx="200" cy="100" r="30" fill="' + p[0] + '"/><circle cx="200" cy="100" r="12" fill="' + p[2] + '" opacity=".55"/>'; break;
      default: m = '<circle cx="' + (80 + r * 3) + '" cy="110" r="46" fill="' + p[1] + '" opacity=".55"/><circle cx="' + (230 - r * 2) + '" cy="90" r="64" fill="' + p[2] + '" opacity=".28"/>';
    }
    var svg = '<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="320" height="200" fill="' + p[0] + '"/>' +
      '<circle cx="' + (40 + r * 5) + '" cy="30" r="90" fill="' + p[1] + '" opacity=".22"/>' + m + '</svg>';
    var n = PHOTOS[kind]; if (!n) return svg;
    var i = ((parseInt(String(seed).replace(/\D/g, ""), 10) || hash(seed)) % n) + 1, b = IMG + kind + '-' + i, o = opts || {};
    /* Decorative photo over the SVG: the card already carries the vendor name, so alt is empty. A missing file removes the img and the SVG shows. */
    return svg + '<img class="art-img" src="' + b + '-480.webp" srcset="' + b + '-480.webp 480w, ' + b + '-960.webp 960w" sizes="' + (o.sizes || '(max-width: 480px) 100vw, 480px') + '" width="960" height="600" alt="" decoding="async"' + (o.eager ? '' : ' loading="lazy"') + ' onerror="this.remove()">';
  };
  EV.artBox = function (seed, kind, extra, opts) { return '<div class="art-box ' + (extra || '') + '">' + EV.art(seed, kind, opts) + '</div>'; };

  EV.emptyState = function (title, body, actionHtml, icon) {
    return '<div class="empty"><div class="ill">' + EV.icon(icon || 'inbox', 96) + '</div><h2>' + EV.esc(title) + '</h2><p>' + EV.esc(body) + '</p>' + (actionHtml || '') + '</div>';
  };
  EV.errorState = function (retryId) {
    return '<div class="empty" role="alert"><div class="ill" style="color:var(--error)">' + EV.icon('alert', 96) + '</div><h2>Something went wrong</h2><p>We could not load this page. Your data is safe. Check your connection and try again.</p><button class="btn btn-primary" id="' + (retryId || 'retry') + '">Try again</button></div>';
  };
  EV.offlineBanner = function () { return '<div class="banner warning" role="status">' + EV.icon('wifi-off', 20) + '<div><b>You are offline.</b> You can read what you already opened. New requests will wait until you reconnect.</div></div>'; };
  EV.skeletonList = function (n) { var s = ''; for (var i = 0; i < (n || 3); i++) s += '<div class="card flat" aria-hidden="true"><div class="skeleton" style="height:120px"></div><div class="skeleton" style="height:20px;margin-top:12px;width:60%"></div><div class="skeleton" style="height:16px;margin-top:8px;width:40%"></div></div>'; return '<div class="stack" role="status" aria-label="Loading">' + s + '</div>'; };
})(window);
