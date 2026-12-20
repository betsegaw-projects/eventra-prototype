/* Eventra prototype: SYNTHETIC data. Every business, person and phone number is fictional.
   Phones use +251 000 000 0NN (000 is not a valid mobile prefix) so they cannot be dialled; never render them as tel: links.
   Deterministic (seeded) so screenshots and tests are repeatable. Money is integer santim (1 ETB = 100). */
(function (g) {
  var EV = g.EV = g.EV || {};
  var seed = 20261220;
  function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  var ETB = 100;

  var TODAY = '2026-12-20';   /* fixed demo "today" so the data always makes sense */

  var subcities = ['Bole', 'Yeka', 'Kirkos', 'Arada', 'Lideta', 'Nifas Silk-Lafto', 'Kolfe Keranio', 'Gullele', 'Addis Ketema', 'Akaky Kaliti', 'Lemi Kura'];

  var categories = [
    { id: 'venue',    name: 'Venues',          icon: 'pin',     art: 'venue',    unit: 'per event' },
    { id: 'catering', name: 'Catering',        icon: 'gift',    art: 'catering', unit: 'per guest' },
    { id: 'photo',    name: 'Photo and video', icon: 'camera',  art: 'photo',    unit: 'per package' },
    { id: 'decor',    name: 'Decoration',      icon: 'sparkle', art: 'decor',    unit: 'per package' },
    { id: 'music',    name: 'Music and DJ',    icon: 'mic',     art: 'music',    unit: 'per event' },
    { id: 'car',      name: 'Wedding cars',    icon: 'car',     art: 'car',      unit: 'per day' },
    { id: 'cake',     name: 'Cakes',           icon: 'heart',   art: 'cake',     unit: 'per cake' },
    { id: 'beauty',   name: 'Beauty and attire', icon: 'user',  art: 'beauty',   unit: 'per person' }
  ];
  var catById = {}; categories.forEach(function (c) { catById[c.id] = c; });

  /* Fictional names only. Any resemblance to real businesses is coincidence. */
  var vendorSeed = [
    ['venue', 'Sheba Garden Hall (fictional)', 'Bole', 400, 1200, 8500000, 4.7, 41, 'approved'],
    ['venue', 'Lalibela Court (fictional)', 'Kirkos', 250, 600, 4200000, 4.4, 27, 'approved'],
    ['venue', 'Entoto View Terrace (fictional)', 'Yeka', 150, 400, 3100000, 4.8, 19, 'approved'],
    ['venue', 'Meskel Square Hall (fictional)', 'Arada', 600, 1500, 11000000, 4.1, 12, 'approved'],
    ['catering', 'Injera and Co. (fictional)', 'Bole', 100, 1000, 45000, 4.6, 63, 'approved'],
    ['catering', 'Habesha Feast Catering (fictional)', 'Lideta', 80, 800, 38000, 4.3, 35, 'approved'],
    ['catering', 'Tsion Kitchen (fictional)', 'Yeka', 50, 400, 52000, 4.9, 22, 'approved'],
    ['catering', 'Gursha Events (fictional)', 'Kolfe Keranio', 100, 900, 34000, 0, 1, 'approved'],
    ['photo', 'Lens and Light Studio (fictional)', 'Bole', 0, 0, 3500000, 4.8, 54, 'approved'],
    ['photo', 'Selam Frames (fictional)', 'Kirkos', 0, 0, 2400000, 4.5, 31, 'approved'],
    ['photo', 'Abay Visuals (fictional)', 'Nifas Silk-Lafto', 0, 0, 1800000, 4.2, 14, 'approved'],
    ['decor', 'Zewditu Decor (fictional)', 'Bole', 0, 0, 2800000, 4.7, 38, 'approved'],
    ['decor', 'Blossom and Bloom (fictional)', 'Yeka', 0, 0, 1900000, 4.4, 17, 'approved'],
    ['decor', 'Tadias Styling (fictional)', 'Gullele', 0, 0, 1200000, 4.0, 9, 'approved'],
    ['music', 'Addis Groove DJs (fictional)', 'Bole', 0, 0, 1500000, 4.6, 44, 'approved'],
    ['music', 'Azmari Nights (fictional)', 'Arada', 0, 0, 2200000, 4.9, 26, 'approved'],
    ['music', 'Kebero Live Band (fictional)', 'Kirkos', 0, 0, 3000000, 4.5, 15, 'approved'],
    ['car', 'Royal Rides Addis (fictional)', 'Bole', 0, 0, 900000, 4.3, 29, 'approved'],
    ['car', 'Gonder Limo (fictional)', 'Lideta', 0, 0, 1400000, 4.6, 18, 'approved'],
    ['cake', 'Sweet Tizita Bakery (fictional)', 'Kirkos', 0, 0, 450000, 4.8, 47, 'approved'],
    ['cake', 'Dessert Garden (fictional)', 'Bole', 0, 0, 380000, 4.2, 21, 'approved'],
    ['beauty', 'Hiwot Bridal Studio (fictional)', 'Bole', 0, 0, 600000, 4.7, 33, 'approved'],
    ['beauty', 'Mekdes Habesha Libs (fictional)', 'Arada', 0, 0, 750000, 4.5, 24, 'approved'],
    ['catering', 'Nyala Caterers (fictional)', 'Akaky Kaliti', 100, 600, 30000, 0, 0, 'pending_review'],
    ['decor', 'Wegen Decor (fictional)', 'Addis Ketema', 0, 0, 900000, 0, 0, 'pending_review'],
    ['photo', 'Dire Studio (fictional)', 'Lemi Kura', 0, 0, 1500000, 0, 0, 'pending_review'],
    ['venue', 'Old Town Hall (fictional)', 'Arada', 200, 500, 3600000, 3.2, 6, 'suspended']
  ];
  var blurbs = {
    venue: 'Indoor hall with a garden, stage, parking and a bridal room. Setup help included on the day.',
    catering: 'Traditional and international menus, cooked fresh. Tasting session available before you book.',
    photo: 'Full-day coverage, edited gallery in 14 days, printed album option. Two photographers.',
    decor: 'Stage, tables, flowers and lighting in your colour theme. Setup the evening before.',
    music: 'Sound system and lights included. Traditional and modern playlists, MC on request.',
    car: 'Decorated cars with a driver for the full day. Photos at a stop of your choice.',
    cake: 'Custom designs, delivered and set up at your venue. Tasting box available.',
    beauty: 'Bridal makeup, hair and traditional attire fitting. Trial session before the day.'
  };
  var vendors = vendorSeed.map(function (v, i) {
    var cat = v[0], avgPrice = v[5];
    return {
      id: 'v' + (i + 1), cat: cat, name: v[1], subcity: v[2], capMin: v[3], capMax: v[4], price: avgPrice, unit: catById[cat].unit,
      rating: v[6], reviews: v[7], status: v[8], verified: v[8] === 'approved' && v[7] > 3,
      phone: '+251 000 000 0' + (10 + i), about: blurbs[cat],
      responds: (v[8] === 'approved') ? pick(['Usually replies in 3 hours', 'Usually replies in 1 day', 'Usually replies in 6 hours']) : '',
      years: ri(2, 14), lang: ['Amharic', 'English'].concat(rnd() > .6 ? ['Afaan Oromo'] : []),
      packages: [
        { id: 'p' + i + 'a', name: 'Essential', price: Math.round(avgPrice * 0.7 / 100) * 100, note: 'Core service, standard setup' },
        { id: 'p' + i + 'b', name: 'Classic', price: avgPrice, note: 'Most popular. Adds extras and a coordinator' },
        { id: 'p' + i + 'c', name: 'Premium', price: Math.round(avgPrice * 1.4 / 100) * 100, note: 'Full service with priority setup' }
      ],
      commissionBps: 1000, joined: '2026-0' + ri(1, 9) + '-' + ('0' + ri(1, 28)).slice(-2)
    };
  });
  var vById = {}; vendors.forEach(function (v) { vById[v.id] = v; });

  var reviewsText = [
    ['Abeba T.', 5, 'Everything was on time and the team was kind to our elders. We would book again.', '2026-10-12'],
    ['Dawit M.', 4, 'Good quality. Setup started a little late but they made up for it.', '2026-09-28'],
    ['Rahel G.', 5, 'They listened to what we wanted and stayed within our budget.', '2026-09-03'],
    ['Samuel K.', 4, 'Professional and clear about prices. The final bill matched the quote.', '2026-08-17']
  ];

  /* ---- People (synthetic) ---- */
  var firstNames = ['Abel', 'Meron', 'Yonas', 'Selam', 'Hanna', 'Kaleb', 'Liya', 'Dagim', 'Bethel', 'Nahom', 'Saron', 'Eyob', 'Tigist', 'Biruk', 'Mahlet', 'Henok', 'Rediet', 'Fitsum', 'Bezawit', 'Amanuel'];
  var lastNames = ['Tadesse', 'Bekele', 'Haile', 'Alemu', 'Girma', 'Desta', 'Kebede', 'Wolde', 'Mulugeta', 'Assefa'];
  var customers = [];
  for (var i = 0; i < 18; i++) customers.push({ id: 'c' + (i + 1), name: firstNames[i] + ' ' + lastNames[i % 10], phone: '+251 000 000 0' + (20 + i), joined: '2026-1' + (i % 3) + '-' + ('0' + (1 + (i * 3) % 28)).slice(-2), lang: i % 4 === 0 ? 'am' : 'en' });

  /* ---- The demo customer's event ---- */
  var me = { id: 'c1', name: 'Abel Tadesse', phone: '+251 000 000 020', lang: 'en' };

  var events = [
    { id: 'e1', owner: 'c1', name: 'Abel and Meron’s wedding', type: 'wedding', date: '2027-04-17', guests: 320, budget: 85000000, subcity: 'Bole', status: 'in_preparation', created: '2026-11-02' },
    { id: 'e2', owner: 'c2', name: 'Meron and Yonas', type: 'wedding', date: '2027-01-23', guests: 180, budget: 52000000, subcity: 'Yeka', status: 'in_preparation', created: '2026-10-11' },
    { id: 'e3', owner: 'c3', name: 'Yonas’ wedding', type: 'wedding', date: '2027-02-06', guests: 450, budget: 120000000, subcity: 'Kirkos', status: 'under_planning', created: '2026-11-20' },
    { id: 'e4', owner: 'c4', name: 'Selam and Hanna', type: 'wedding', date: '2026-12-26', guests: 250, budget: 70000000, subcity: 'Bole', status: 'in_progress', created: '2026-08-14' },
    { id: 'e5', owner: 'c5', name: 'Hanna and Kaleb', type: 'wedding', date: '2026-11-14', guests: 200, budget: 61000000, subcity: 'Arada', status: 'completed', created: '2026-06-02' }
  ];

  /* ---- Bookings (the customer's event first) ---- */
  function bk(id, ev, vid, status, total, deposit, paid, date, extra) {
    var o = { id: id, ref: 'EVT-' + (26000 + parseInt(id.slice(1), 10)), event: ev, vendor: vid, status: status, total: total, deposit: deposit, paid: paid, date: date, via: 'self' };
    for (var k in (extra || {})) o[k] = extra[k]; return o;
  }
  var bookings = [
    bk('b1', 'e1', 'v1', 'confirmed', 8500000, 2550000, 2550000, '2027-04-17', { pkg: 'Classic', requestedAt: '2026-11-05', quote: 8500000 }),
    bk('b2', 'e1', 'v9', 'quoted', 3500000, 700000, 0, '2027-04-17', { pkg: 'Classic', requestedAt: '2026-11-18', quote: 3500000, quoteValid: '2026-12-27' }),
    bk('b3', 'e1', 'v5', 'requested', 0, 0, 0, '2027-04-17', { pkg: 'Classic', requestedAt: '2026-12-17', via: 'concierge' }),
    bk('b4', 'e2', 'v3', 'confirmed', 3100000, 930000, 3100000, '2027-01-23', {}),
    bk('b5', 'e2', 'v6', 'awaiting_deposit', 6840000, 2052000, 0, '2027-01-23', {}),
    bk('b6', 'e3', 'v4', 'quoted', 11000000, 3300000, 0, '2027-02-06', {}),
    bk('b7', 'e3', 'v8', 'requested', 0, 0, 0, '2027-02-06', { via: 'concierge' }),
    bk('b8', 'e4', 'v12', 'in_service', 2800000, 840000, 2800000, '2026-12-26', {}),
    bk('b9', 'e4', 'v15', 'confirmed', 1500000, 450000, 1500000, '2026-12-26', {}),
    bk('b10', 'e4', 'v20', 'disputed', 380000, 114000, 380000, '2026-12-26', { dispute: 'Delivered cake did not match the agreed design.' }),
    bk('b11', 'e5', 'v2', 'completed', 4200000, 1260000, 4200000, '2026-11-14', {}),
    bk('b12', 'e5', 'v11', 'completed', 1800000, 540000, 1800000, '2026-11-14', {}),
    bk('b13', 'e5', 'v19', 'cancelled', 1400000, 420000, 420000, '2026-11-14', { cancelReason: 'Customer cancelled 20 days before' }),
    bk('b14', 'e2', 'v16', 'declined', 0, 0, 0, '2027-01-23', {}),
    bk('b15', 'e3', 'v21', 'expired', 0, 0, 0, '2027-02-06', {})
  ];

  var payments = [
    { id: 'pay1', booking: 'b1', amount: 2550000, method: 'telebirr', ref: 'TB7K29XQ1', date: '2026-11-09', status: 'successful', paidTo: 'vendor' },
    { id: 'pay2', booking: 'b4', amount: 930000, method: 'cbe_birr', ref: 'CB3921877', date: '2026-11-03', status: 'successful', paidTo: 'vendor' },
    { id: 'pay3', booking: 'b4', amount: 2170000, method: 'bank_transfer', ref: 'FT26113041', date: '2026-12-01', status: 'successful', paidTo: 'vendor' },
    { id: 'pay4', booking: 'b8', amount: 840000, method: 'telebirr', ref: 'TB5W81JK2', date: '2026-10-02', status: 'successful', paidTo: 'vendor' },
    { id: 'pay5', booking: 'b8', amount: 1960000, method: 'cash', ref: 'CASH-0412', date: '2026-12-10', status: 'reconciliation_required', paidTo: 'vendor' },
    { id: 'pay6', booking: 'b9', amount: 1500000, method: 'telebirr', ref: 'TB9A00ZE4', date: '2026-11-21', status: 'successful', paidTo: 'vendor' },
    { id: 'pay7', booking: 'b10', amount: 380000, method: 'cbe_birr', ref: 'CB3877120', date: '2026-11-22', status: 'successful', paidTo: 'vendor' },
    { id: 'pay8', booking: 'b11', amount: 4200000, method: 'bank_transfer', ref: 'FT26100934', date: '2026-10-30', status: 'successful', paidTo: 'vendor' },
    { id: 'pay9', booking: 'b12', amount: 1800000, method: 'telebirr', ref: 'TB2Q74MM8', date: '2026-10-28', status: 'successful', paidTo: 'vendor' },
    { id: 'pay10', booking: 'b13', amount: 420000, method: 'telebirr', ref: 'TB8X11PL0', date: '2026-10-10', status: 'pending', paidTo: 'vendor' }
  ];

  var commissions = [
    { id: 'cm1', booking: 'b11', vendor: 'v2', base: 4200000, bps: 1000, amount: 420000, status: 'accrued', accruedAt: '2026-11-15' },
    { id: 'cm2', booking: 'b12', vendor: 'v11', base: 1800000, bps: 1000, amount: 180000, status: 'invoiced', accruedAt: '2026-11-15' },
    { id: 'cm3', booking: 'b4', vendor: 'v3', base: 3100000, bps: 1000, amount: 310000, status: 'accrued', accruedAt: '2026-12-01' },
    { id: 'cm4', booking: 'b9', vendor: 'v15', base: 1500000, bps: 1000, amount: 150000, status: 'accrued', accruedAt: '2026-12-15' },
    { id: 'cm5', booking: 'b13', vendor: 'v19', base: 420000, bps: 1000, amount: 42000, status: 'waived', accruedAt: '2026-11-14' }
  ];

  var tasks = [
    { id: 't1', event: 'e1', title: 'Pick the venue', due: '2026-12-31', done: true, phase: '4 months before' },
    { id: 't2', event: 'e1', title: 'Agree the guest list with both families', due: '2027-01-10', done: false, phase: '3 months before' },
    { id: 't3', event: 'e1', title: 'Choose the caterer and book a tasting', due: '2027-01-15', done: false, phase: '3 months before' },
    { id: 't4', event: 'e1', title: 'Book photographer and videographer', due: '2027-01-20', done: false, phase: '3 months before' },
    { id: 't5', event: 'e1', title: 'Order invitations', due: '2027-02-15', done: false, phase: '2 months before' },
    { id: 't6', event: 'e1', title: 'Final fitting for wedding attire', due: '2027-03-30', done: false, phase: '2 weeks before' },
    { id: 't7', event: 'e1', title: 'Confirm numbers with the venue', due: '2027-04-10', done: false, phase: '1 week before' }
  ];

  var budgetLines = [
    { cat: 'venue', planned: 20000000, actual: 8500000 }, { cat: 'catering', planned: 24000000, actual: 0 }, { cat: 'photo', planned: 6000000, actual: 3500000 },
    { cat: 'decor', planned: 6000000, actual: 0 }, { cat: 'music', planned: 3000000, actual: 0 }, { cat: 'car', planned: 1500000, actual: 0 },
    { cat: 'cake', planned: 800000, actual: 0 }, { cat: 'beauty', planned: 4000000, actual: 0 }
  ];

  var guestStatuses = ['accepted', 'accepted', 'accepted', 'declined_rsvp', 'tentative', 'pending'];
  var guests = [];
  for (var gI = 0; gI < 24; gI++) guests.push({ id: 'g' + (gI + 1), name: firstNames[(gI + 3) % 20] + ' ' + lastNames[(gI * 3) % 10], party: ri(1, 4), status: guestStatuses[gI % 6], side: gI % 2 ? 'Bride' : 'Groom', table: gI % 5 === 4 ? '' : 'T' + (1 + (gI % 8)), checkedIn: false });

  var messages = {
    b1: [
      { from: 'vendor', who: 'Sheba Garden Hall', text: 'Your date is held. Please send the deposit when you are ready.', at: '2026-11-06 10:12' },
      { from: 'customer', who: 'You', text: 'Sent the deposit with Telebirr. Reference TB7K29XQ1.', at: '2026-11-09 18:40' },
      { from: 'vendor', who: 'Sheba Garden Hall', text: 'Received. Your booking is confirmed. We will call you about the tasting.', at: '2026-11-10 09:05' }
    ]
  };

  /* ---- Staff / management ---- */
  var staff = [
    { id: 's1', name: 'Tigist Alemayehu (demo)', role: 'super_admin', email: 'tigist@example.test', mfa: true, last: '2026-12-20 08:12', status: 'active' },
    { id: 's2', name: 'Biruk Hailu (demo)', role: 'operations', email: 'biruk@example.test', mfa: true, last: '2026-12-20 07:58', status: 'active' },
    { id: 's3', name: 'Mahlet Gebre (demo)', role: 'concierge', email: 'mahlet@example.test', mfa: true, last: '2026-12-19 17:30', status: 'active' },
    { id: 's4', name: 'Henok Teshome (demo)', role: 'finance', email: 'henok@example.test', mfa: true, last: '2026-12-19 15:02', status: 'active' },
    { id: 's5', name: 'Rediet Worku (demo)', role: 'content', email: 'rediet@example.test', mfa: false, last: '2026-12-02 11:40', status: 'active' },
    { id: 's6', name: 'Fitsum Negash (demo)', role: 'support', email: 'fitsum@example.test', mfa: true, last: '2026-11-28 09:15', status: 'inactive' }
  ];
  var roles = ['super_admin', 'operations', 'concierge', 'finance', 'content', 'support', 'analyst'];
  var perms = ['vendor.approve', 'booking.view', 'booking.act_as_vendor', 'payment.reconcile', 'commission.manage', 'report.view', 'report.export_pii', 'content.edit', 'settings.edit', 'staff.manage', 'audit.view'];
  var permMatrix = {
    super_admin: perms.slice(),
    operations: ['vendor.approve', 'booking.view', 'booking.act_as_vendor', 'report.view', 'audit.view'],
    concierge: ['booking.view', 'booking.act_as_vendor', 'report.view'],
    finance: ['booking.view', 'payment.reconcile', 'commission.manage', 'report.view', 'report.export_pii'],
    content: ['content.edit', 'report.view'],
    support: ['booking.view', 'report.view'],
    analyst: ['report.view']
  };

  var audit = [
    ['2026-12-20 08:41', 'Biruk Hailu (demo)', 'vendor.approve', 'Vendor “Nyala Caterers (fictional)” moved to pending_review → approved (undone: no)', '10.0.0.12'],
    ['2026-12-20 08:20', 'Mahlet Gebre (demo)', 'booking.act_as_vendor', 'Sent quotation on behalf of Lens and Light Studio (fictional) for EVT-26002. Reason: vendor phoned', '10.0.0.15'],
    ['2026-12-19 17:05', 'Henok Teshome (demo)', 'payment.reconcile', 'Payment CASH-0412 marked needs review; note: no receipt photo', '10.0.0.21'],
    ['2026-12-19 15:02', 'Henok Teshome (demo)', 'report.export_pii', 'Exported commissions CSV (5 rows, vendor contact columns included)', '10.0.0.21'],
    ['2026-12-18 11:30', 'Tigist Alemayehu (demo)', 'settings.edit', 'Setting payment.hold_funds left false; commission default 1000 bps confirmed', '10.0.0.4'],
    ['2026-12-17 16:44', 'Rediet Worku (demo)', 'content.edit', 'Updated wedding planning template v4 → v5', '10.0.0.30'],
    ['2026-12-16 09:10', 'Biruk Hailu (demo)', 'vendor.suspend', 'Suspended Old Town Hall (fictional): 3 unresolved complaints', '10.0.0.12']
  ];

  /* ---- Analytics series (12 weeks, synthetic and labelled as such in the UI) ---- */
  var weeks = []; var d0 = Date.UTC(2026, 9, 5);
  for (var w = 0; w < 12; w++) { var dt = new Date(d0 + w * 7 * 86400000); weeks.push(dt.toISOString().slice(0, 10)); }
  function series(base, growth, noise) { var o = []; for (var w2 = 0; w2 < 12; w2++) o.push(Math.max(0, Math.round(base + growth * w2 + (rnd() - .5) * noise))); return o; }
  var analytics = {
    weeks: weeks,
    requests: series(22, 3.2, 8), bookings: series(7, 1.4, 4), gmv: series(9000000, 1500000, 3000000).map(function (v) { return Math.round(v / 10000) * 10000; }), commission: series(900000, 150000, 300000).map(function (v) { return Math.round(v / 10000) * 10000; })
  };
  var funnel = [
    { step: 'Visited vendor page', value: 4820 }, { step: 'Requested a quote', value: 612 }, { step: 'Received a quote', value: 468 }, { step: 'Accepted a quote', value: 214 }, { step: 'Paid a deposit', value: 171 }
  ];
  var byCategory = categories.map(function (c, i) { return { id: c.id, name: c.name, bookings: [58, 71, 49, 33, 28, 19, 22, 24][i], gmv: [41000000, 38500000, 14200000, 9800000, 6100000, 2800000, 1900000, 4400000][i] }; });
  var bySubcity = subcities.map(function (s, i) { return { name: s, bookings: [64, 41, 38, 27, 22, 19, 15, 11, 9, 6, 4][i] }; });

  var moderation = [
    { id: 'r1', vendor: 'v20', author: 'Anonymous', rating: 2, text: 'The cake arrived late and the design was different from what we agreed.', status: 'flagged', at: '2026-12-18' },
    { id: 'r2', vendor: 'v5', author: 'Dawit M.', rating: 5, text: 'Excellent food and portions were generous.', status: 'published', at: '2026-12-15' },
    { id: 'r3', vendor: 'v26', author: 'Hanna S.', rating: 1, text: 'Hall was not ready on time. Poor communication.', status: 'flagged', at: '2026-12-14' }
  ];
  var faqs = [
    ['How do I pay a vendor?', 'Pay the vendor directly by Telebirr, CBE Birr or bank transfer, then record the reference in Eventra. Eventra does not take your money.', 'published'],
    ['Can I change my event date?', 'Yes. Ask in your event page. Vendors confirm if they are free on the new date.', 'published'],
    ['What if a vendor cancels?', 'We help you find a replacement and note it on the vendor’s record.', 'draft']
  ];
  var docsQueue = [
    { vendor: 'v24', docs: [['Trade licence', 'pending'], ['Tax ID (TIN)', 'pending'], ['Owner ID', 'pending']], submitted: '2026-12-17', age: 3 },
    { vendor: 'v25', docs: [['Trade licence', 'pending'], ['Owner ID', 'pending']], submitted: '2026-12-18', age: 2 },
    { vendor: 'v26', docs: [['Trade licence', 'pending'], ['Tax ID (TIN)', 'pending'], ['Owner ID', 'pending']], submitted: '2026-12-19', age: 1 }
  ];

  EV.data = {
    TODAY: TODAY, categories: categories, catById: catById, subcities: subcities, vendors: vendors, vById: vById, customers: customers, me: me, events: events, bookings: bookings,
    payments: payments, commissions: commissions, tasks: tasks, budgetLines: budgetLines, guests: guests, messages: messages, staff: staff, roles: roles, perms: perms, permMatrix: permMatrix,
    audit: audit, analytics: analytics, funnel: funnel, byCategory: byCategory, bySubcity: bySubcity, reviewsText: reviewsText, moderation: moderation, faqs: faqs, docsQueue: docsQueue, ETB: ETB
  };
  EV.data.eventById = function (id) { return events.filter(function (e) { return e.id === id; })[0]; };
  EV.data.custById = function (id) { return customers.filter(function (c) { return c.id === id; })[0]; };
  EV.data.bookingById = function (id) { return bookings.filter(function (b) { return b.id === id; })[0]; };
  EV.methods = { telebirr: 'Telebirr', cbe_birr: 'CBE Birr', bank_transfer: 'Bank transfer', cash: 'Cash' };
})(window);
