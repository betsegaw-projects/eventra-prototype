// Behavioural checks. Each assertion prints PASS/FAIL; exit 1 on any FAIL. Uses system Chrome via playwright-core.
import { launch, watchConsole, BASE } from './lib.mjs';
let fails = 0, total = 0;
const ok = (c, name, extra = '') => { total++; if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}${!c && extra ? '  -> ' + extra : ''}`); };
const b = await launch();
async function fresh(vp = { width: 390, height: 844 }, session = true) {
  const ctx = await b.newContext({ viewport: vp, acceptDownloads: true }); if (session) await ctx.addInitScript("if(!localStorage.getItem('evproto:session')) localStorage.setItem('evproto:session','true')");
  const page = await ctx.newPage(); const logs = []; watchConsole(page, logs); return { ctx, page, logs };
}

/* 1. Onboarding validation */
{ const { ctx, page, logs } = await fresh({ width: 390, height: 844 }, false);
  await page.goto(`${BASE}/customer/index.html?step=2#/onboarding`); await page.waitForSelector('#phone');
  await page.click('#ph-form button[type=submit]');
  ok(await page.locator('.error-summary').count() === 1, 'empty phone shows error summary');
  ok(await page.evaluate(() => document.activeElement.classList.contains('error-summary')), 'focus moves to error summary');
  ok((await page.locator('.error-summary a').first().textContent()).includes('Enter'), 'summary message is specific');
  await page.click('.error-summary a'); ok(await page.evaluate(() => document.activeElement.id === 'phone'), 'summary link focuses the field');
  ok(await page.getAttribute('#phone', 'aria-invalid') === 'true', 'field marked aria-invalid');
  await page.fill('#phone', '0911000000'); await page.click('#ph-form button[type=submit]'); await page.waitForSelector('#otp');
  await page.fill('#otp', '000000'); await page.click('#otp-form button[type=submit]');
  ok((await page.locator('.error-summary').textContent()).includes('not right'), 'wrong OTP rejected');
  await page.fill('#otp', '123456'); await page.click('#otp-form button[type=submit]');
  ok((await page.locator('.error-summary').textContent()).includes('privacy'), 'consent required');
  await page.check('input[name=consent]', { force: true }).catch(async () => page.click('.choice')); await page.click('#otp-form button[type=submit]');
  await page.waitForSelector('#hero-t'); ok(page.url().endsWith('#/home'), 'valid OTP + consent reaches home');
  ok(logs.length === 0, 'no console errors in onboarding', logs.join('|')); await ctx.close(); }

/* 2. Quote -> accept -> record payment; privacy + no "Pay now" */
{ const { ctx, page, logs } = await fresh();
  await page.goto(`${BASE}/customer/index.html#/vendor/v9`); await page.waitForSelector('h1');
  ok((await page.content()).includes('shown after your booking is confirmed'), 'vendor phone hidden before confirmation (BR-04)');
  ok(!(await page.textContent('body')).includes('+251 000'), 'no vendor phone digits in DOM before confirmation');
  await page.goto(`${BASE}/customer/index.html#/vendor/v1`); await page.waitForSelector('h1');
  ok((await page.textContent('body')).includes('+251 000'), 'vendor phone visible once booking confirmed'); ok(await page.locator('a[href^="tel:"]').count() === 0, 'no tel: links (fictional numbers must not be dialable)');
  await page.goto(`${BASE}/customer/index.html#/booking/b2`); await page.waitForSelector('#acc');
  await page.click('#acc'); await page.waitForSelector('dialog[open]');
  ok(await page.evaluate(() => document.activeElement.textContent.includes('Not yet')), 'confirm dialog focuses the safe option');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => document.activeElement.id === 'acc'), 'Escape returns focus to the opener');
  await page.click('#acc'); await page.click('dialog [data-close=yes]'); await page.waitForTimeout(300);
  ok((await page.locator('.badge', { hasText: 'Awaiting deposit' }).count()) > 0 && (await page.locator('#acc').count()) === 0, 'accepting moves booking to Awaiting deposit and removes the Accept button');
  await page.goto(`${BASE}/customer/index.html#/pay/b2`); await page.waitForSelector('#pf');
  const txt = (await page.textContent('body')).toLowerCase();
  ok(!/pay now|checkout|pay with/.test(txt), 'no "Pay now" / checkout control (D-03: Eventra holds no funds)');
  ok(txt.includes('does not hold your money'), 'payment screen states Eventra does not hold money');
  await page.fill('#am', '999999'); await page.fill('#rf', 'TB7K29XQ1'); await page.click('#pf button[type=submit]');
  const msgs = await page.locator('.error-summary').textContent(); ok(msgs.includes('more than') && msgs.includes('already recorded'), 'over-amount and duplicate reference both caught', msgs);
  await page.fill('#am', '7000'); await page.fill('#rf', 'TB-NEW-0001'); await page.click('#pf button[type=submit]'); await page.waitForSelector('text=We recorded your payment');
  ok(true, 'valid payment recorded and receipt shown');
  ok((await page.textContent('#main')).includes('Pending'), 'new payment shows pending (needs vendor confirmation)');
  ok(!(await page.textContent('#main')).includes('Booking confirmed'), 'a pending payment does not show "Booking confirmed" (FR-BKG-07)');
  await page.goto(`${BASE}/customer/index.html#/vendor/v9`); await page.waitForSelector('h1'); ok(!(await page.textContent('body')).includes('+251 000'), 'vendor phone stays hidden after a pending payment (BR-04)');
  ok(logs.length === 0, 'no console errors in booking/payment flow', logs.join('|')); await ctx.close(); }

/* 2b. Radio-group validation must not crash (RSVP + review) */
{ const { ctx, page, logs } = await fresh();
  await page.goto(`${BASE}/customer/rsvp.html`); await page.waitForSelector('#rf'); await page.click('#rf button[type=submit]');
  ok(await page.locator('.error-summary').count() === 1 && (await page.locator('.error-summary li').count()) === 2, 'RSVP: empty submit shows summary with 2 errors (name + reply)');
  await page.fill('#nm', 'Test Guest'); await page.click('#rf button[type=submit]'); ok((await page.locator('.error-summary li').count()) === 1, 'RSVP: only the missing reply remains');
  await page.click('.error-summary a'); ok(await page.evaluate(() => document.activeElement.name === 'rs'), 'RSVP: summary link focuses the first radio');
  await page.click('label.choice-card >> nth=0'); await page.click('#rf button[type=submit]'); await page.waitForSelector('#done:not([hidden])'); ok(true, 'RSVP: valid reply is accepted');
  await page.goto(`${BASE}/customer/index.html#/review/b1`); await page.waitForSelector('#rvf'); await page.click('#rvf button[type=submit]');
  ok(await page.locator('.error-summary').count() === 1, 'review: submitting without a rating shows an error summary');
  ok(logs.length === 0, 'no console errors from radio-group validation', logs.join('|')); await ctx.close(); }

/* 3. Dual calendar picker sync (17 Apr 2027 = 9 Miazia 2019 E.C.) */
{ const { ctx, page } = await fresh();
  await page.goto(`${BASE}/customer/index.html#/event/new`); await page.waitForSelector('#ddg');
  ok((await page.textContent('#ddo')).includes('9 Miazia 2019') || (await page.textContent('#ddo')).includes('Miyazya 2019') || /\b9 .+ 2019/.test(await page.textContent('#ddo')), 'Gregorian 17 Apr 2027 shows Ethiopian 9 ... 2019', await page.textContent('#ddo'));
  await page.selectOption('#ddm', '13'); await page.selectOption('#ddy', '2019'); await page.waitForTimeout(100);
  const daysEnabled = await page.$$eval('#ddd option:not([disabled])', o => o.length); ok(daysEnabled === 6, 'Pagume 2019 (leap) offers 6 days', String(daysEnabled));
  await page.selectOption('#ddy', '2020'); await page.waitForTimeout(100);
  const d2 = await page.$$eval('#ddd option:not([disabled])', o => o.length); ok(d2 === 5, 'Pagume 2020 offers 5 days', String(d2));
  await page.selectOption('#ddm', '1'); await page.selectOption('#ddd', '1'); await page.waitForTimeout(100);
  ok(await page.inputValue('#ddg') === '2027-09-12', 'Ethiopian 1 Meskerem 2020 -> 2027-09-12', await page.inputValue('#ddg'));
  await page.fill('#en', ''); await page.click('#ef button[type=submit]:not(#draft)');
  ok((await page.locator('.error-summary').textContent()).includes('name'), 'event name required'); await ctx.close(); }

/* 4. Customer: state switches */
{ const { ctx, page } = await fresh();
  for (const [u, sel, name] of [['?state=error#/category/venue', '#retry', 'error state with retry'], ['?state=empty#/category/venue', '.empty', 'empty state'], ['?state=loading#/category/venue', '[aria-label=Loading]', 'loading skeleton'], ['?net=offline#/home', '.banner.warning', 'offline banner']]) {
    await page.goto(`${BASE}/customer/index.html${u}`); await page.waitForTimeout(500); ok(await page.locator(sel).count() > 0, `customer ${name}`); }
  await page.goto(`${BASE}/customer/index.html?lang=xx#/home`); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'pseudo-locale (+40% text) causes no horizontal scroll'); await ctx.close(); }

/* 5. Admin: permissions, act-as banner, vendor approval, CSV guard */
{ const { ctx, page, logs } = await fresh({ width: 1280, height: 800 }, false);
  await page.goto(`${BASE}/admin/index.html?role=analyst#/settings`); await page.waitForSelector('h1');
  ok((await page.textContent('#main')).includes('do not have access'), 'role without permission sees permission-denied state');
  await page.goto(`${BASE}/admin/index.html?role=analyst#/finance?tab=comm`); await page.waitForSelector('h1');
  ok((await page.textContent('#main')).includes('No permission') && (await page.locator('[data-inv]').count()) === 0, 'view-only role sees no commission actions, only a No permission label');
  await page.goto(`${BASE}/admin/index.html?role=operations#/bookings/b2`); await page.waitForSelector('#act'); await page.click('#act'); await page.waitForSelector('dialog[open]');
  await page.click('dialog button[type=submit]'); ok((await page.locator('dialog .error-summary').count()) === 1, 'act-as-vendor requires a reason');
  await page.fill('#ar', 'Vendor phoned with the quote'); await page.click('dialog button[type=submit]'); await page.waitForTimeout(300);
  ok((await page.textContent('#banner')).includes('Acting as'), 'acting-as banner appears'); 
  await page.goto(`${BASE}/admin/index.html?role=super_admin#/audit`); await page.waitForSelector('#at table');
  ok((await page.textContent('#at')).includes('booking.act_as_vendor'), 'acting-as action recorded in audit log');
  await page.goto(`${BASE}/admin/index.html?role=operations#/vendors/v24`); await page.waitForSelector('[data-ap]');
  ok(await page.getAttribute('#appr', 'aria-disabled') === 'true', 'vendor approve blocked until all documents approved');
  for (let i = 0; i < 3; i++) { await page.click('[data-ap]'); await page.waitForTimeout(150); }
  await page.click('#appr'); await page.waitForTimeout(250); ok((await page.locator('#appr').count()) === 0 && (await page.locator('.page-title .badge', { hasText: 'Approved' }).count()) === 1, 'vendor status badge becomes Approved and the Approve button is gone');
  const csv = await page.evaluate(() => EV.csv('t.csv', ['a'], [['=HYPERLINK("x")'], ['+1'], ['@cmd'], ['ok,with comma']]));
  ok(csv.includes("'=HYPERLINK") && csv.includes("'+1") && csv.includes("'@cmd") && csv.includes('"ok,with comma"'), 'CSV export neutralises formula injection and escapes commas');
  await page.goto(`${BASE}/admin/index.html?role=finance#/finance?tab=comm`); await page.waitForSelector('#cexp');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#cexp')]); ok(dl.suggestedFilename() === 'commissions.csv', 'commissions CSV downloads');
  ok(logs.length === 0, 'no console errors in admin flows', logs.join('|')); await ctx.close(); }

/* 6. Keyboard-only: Tab order on customer home, visible focus ring everywhere */
{ const { ctx, page } = await fresh();
  await page.goto(`${BASE}/customer/index.html#/home`); await page.waitForSelector('#hero-t');
  const seen = []; let missing = 0;
  for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement === document.body)) break; const r = await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { t: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 28), ring: cs.boxShadow !== 'none' || cs.outlineStyle !== 'none', tag: e.tagName }; }); seen.push(r.t); if (!r.ring) missing++; }
  ok(await page.evaluate(() => { const f = document.querySelector('a[href], button, input, select, textarea, [tabindex="0"]'); return f.classList.contains('skip-link'); }), 'skip link is the first focusable element in the page');
  ok(missing === 0, 'every Tab stop on the home screen shows a focus indicator', String(missing));
  ok(new Set(seen).size > 15, 'Tab order moves through distinct controls (no trap)', seen.join(' | ')); await ctx.close(); }

/* 7. Reflow at 320 CSS px (equiv. 400% zoom of 1280) and 200% zoom of 640 */
{ const { ctx, page } = await fresh({ width: 320, height: 700 });
  let bad = [];
  for (const u of ['customer/index.html#/home', 'customer/index.html#/vendor/v1', 'customer/index.html#/booking/b1', 'customer/index.html#/event/e1?tab=guests', 'customer/index.html#/pay/b1']) { await page.goto(`${BASE}/${u}`); await page.waitForTimeout(250); if (await page.evaluate(() => document.getElementById('main').scrollWidth > document.getElementById('main').clientWidth + 1)) bad.push(u); }
  ok(bad.length === 0, 'customer pages reflow at 320px without sideways scroll', bad.join(',')); 
  for (const u of ['admin/index.html#/dashboard', 'admin/index.html#/bookings', 'admin/index.html?role=super_admin#/staff', 'vendor/index.html#/inbox/r1']) { await page.goto(`${BASE}/${u}`); await page.waitForTimeout(300); if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) bad.push(u); }
  ok(bad.length === 0, 'console pages reflow at 320px (tables scroll inside their own region)', bad.join(',')); await ctx.close(); }

/* 7b. file:// opens (README claim) */
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage(); const logs = []; watchConsole(page, logs);
  const root = new URL('../', import.meta.url).pathname;
  for (const u of ['index.html', 'customer/index.html', 'vendor/index.html', 'admin/index.html']) { await page.goto(`file://${root}${u}`); await page.waitForTimeout(500); ok((await page.locator('h1, #hero-t').count()) > 0, `file:// ${u} renders`); }
  ok(logs.length === 0, 'file:// loads without console errors', logs.join('|')); await ctx.close(); }

/* 8. Slow 4G load + payload */
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await ctx.addInitScript("localStorage.setItem('evproto:session','true')"); const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8 });
  let bytes = 0; page.on('response', async r => { try { bytes += (await r.body()).length; } catch {} });
  const t0 = Date.now(); await page.goto(`${BASE}/customer/index.html#/home`, { waitUntil: 'load' }); await page.waitForSelector('#hero-t'); const ms = Date.now() - t0;
  ok(bytes < 300 * 1024, `customer home payload ${(bytes / 1024).toFixed(0)} KB (< 300 KB)`); ok(ms < 8000, `customer home usable in ${ms} ms on emulated slow 4G (< 8 s)`); await ctx.close(); }

await b.close(); console.log(`\n${total - fails}/${total} passed`); process.exit(fails ? 1 : 0);
