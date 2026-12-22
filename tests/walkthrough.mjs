// Captures the walkthrough screenshots by driving the real prototype, and records what each screen says.
import { launch, BASE } from './lib.mjs';
import fs from 'node:fs';
const DOCS = fs.existsSync('../../docs') ? '../../docs' : '../docs'; /* private repo: prototype/tests; public repo: tests */
const OUT = `${DOCS}/walkthrough/img`; fs.mkdirSync(OUT, { recursive: true });
const facts = {}; const b = await launch();
async function ctxFor(w, h, session) { const c = await b.newContext({ viewport: { width: w, height: h } }); if (session) await c.addInitScript("if(!localStorage.getItem('evproto:session')) localStorage.setItem('evproto:session','true')"); return c; }
const quiet = p => p.waitForFunction(() => !document.querySelector('.toast'), null, { timeout: 12000 }).catch(() => {});
async function snap(page, id, opts = {}) {
  await page.waitForTimeout(opts.wait ?? 500); const text = await page.evaluate(() => document.body.innerText); if (!opts.toast) await quiet(page);
  facts[id] = await page.evaluate((text) => ({ text, url: location.pathname.split('/').slice(-2).join('/') + location.hash, title: document.title, h1: (document.querySelector('h1') || {}).textContent, h2: [...document.querySelectorAll('main h2, #main h2')].map(e => e.textContent.trim()).slice(0, 8), badges: [...new Set([...document.querySelectorAll('.badge')].map(e => e.textContent.trim()))].slice(0, 8), errors: [...document.querySelectorAll('.error-summary li')].map(e => e.textContent.trim()) }), text);
  await page.screenshot({ path: `${OUT}/${id}.png` });
}
const go = async (page, p) => { await page.goto(`${BASE}/${p}`); await page.waitForSelector('h1'); };
// ---- hub
{ const c = await ctxFor(1280, 800, false), p = await c.newPage(); await go(p, 'index.html'); await snap(p, '00-hub'); await c.close(); }
// ---- customer, phone
{ const c = await ctxFor(390, 844, false), p = await c.newPage();
  await go(p, 'customer/index.html'); await snap(p, '01-onboarding-language');
  await p.click('text=Continue'); await p.waitForSelector('#phone'); await snap(p, '02-phone');
  await p.click('#ph-form button[type=submit]'); await snap(p, '03-phone-error');
  await p.fill('#phone', '0911000000'); await p.click('#ph-form button[type=submit]'); await p.waitForSelector('#otp'); await p.fill('#otp', '123456'); await snap(p, '04-code-consent');
  await p.click('.choice'); await p.click('#otp-form button[type=submit]'); await p.waitForSelector('#hero-t'); await snap(p, '05-home');
  await go(p, 'customer/index.html#/category/venue'); await snap(p, '06-venues');
  await go(p, 'customer/index.html#/vendor/v9'); await snap(p, '07-vendor-phone-hidden');
  await go(p, 'customer/index.html#/vendor/v1'); await snap(p, '08-vendor-phone-shown');
  await go(p, 'customer/index.html#/booking/b2'); await snap(p, '09-quote-received');
  await p.click('#acc'); await p.waitForSelector('dialog[open]'); await snap(p, '10-accept-confirm');
  await p.click('dialog [data-close=yes]'); await snap(p, '11-awaiting-deposit', { wait: 700, toast: true });
  await go(p, 'customer/index.html#/pay/b2'); await snap(p, '12-record-payment');
  await p.fill('#am', '999999'); await p.fill('#rf', 'TB7K29XQ1'); await p.click('#pf button[type=submit]'); await snap(p, '13-payment-errors');
  await p.fill('#am', '7000'); await p.fill('#rf', 'TB-NEW-0001'); await p.click('#pf button[type=submit]'); await p.waitForSelector('text=We recorded your payment'); await snap(p, '14-receipt');
  await go(p, 'customer/index.html#/event/e1'); await snap(p, '15-event');
  await go(p, 'customer/index.html#/event/e1?tab=budget'); await snap(p, '16-budget');
  await go(p, 'customer/index.html#/event/e1?tab=guests'); await snap(p, '17-guests');
  await go(p, 'customer/index.html#/checkin/e1'); await snap(p, '18-checkin');
  await go(p, 'customer/rsvp.html'); await snap(p, '19-rsvp');
  await go(p, 'customer/index.html?state=error#/category/venue'); await snap(p, '20-error-state');
  await go(p, 'customer/index.html?lang=am#/me'); await snap(p, '21-amharic-draft');
  await c.close(); }
// ---- vendor, desktop
{ const c = await ctxFor(1280, 800, false), p = await c.newPage();
  await go(p, 'vendor/index.html#/dashboard'); await snap(p, '30-vendor-dashboard');
  await go(p, 'vendor/index.html#/inbox/r1'); await snap(p, '31-vendor-request');
  await p.fill('#pp', '450'); await p.click('#qf button[type=submit]'); await snap(p, '32-vendor-quote-sent', { wait: 700, toast: true });
  await go(p, 'vendor/index.html#/calendar'); await snap(p, '33-vendor-availability');
  await go(p, 'vendor/index.html#/earnings'); await snap(p, '34-vendor-earnings');
  await c.close(); }
// ---- admin, desktop
{ const c = await ctxFor(1280, 800, false), p = await c.newPage();
  await go(p, 'admin/index.html#/dashboard'); await snap(p, '40-admin-dashboard');
  await go(p, 'admin/index.html#/ops'); await snap(p, '41-admin-ops');
  await go(p, 'admin/index.html#/vendors'); await snap(p, '42-admin-vendor-queue');
  await go(p, 'admin/index.html#/vendors/v24'); await snap(p, '43-admin-vendor-review');
  for (let i = 0; i < 3; i++) { await p.click('[data-ap]'); await p.waitForTimeout(150); } await quiet(p); await p.click('#appr'); await snap(p, '44-admin-vendor-approved', { wait: 700, toast: true });
  await go(p, 'admin/index.html?role=finance#/finance'); await snap(p, '45-admin-finance');
  await p.click('[data-ok]'); await snap(p, '45b-admin-payment-confirmed', { wait: 700, toast: true });
  await go(p, 'admin/index.html#/reports?r=category'); await snap(p, '46-admin-report');
  await go(p, 'admin/index.html?role=analyst#/settings'); await snap(p, '47-admin-denied');
  await go(p, 'admin/index.html?role=operations#/bookings/b2'); await p.click('#act'); await p.waitForSelector('dialog[open]'); await snap(p, '48-admin-act-as-reason');
  await p.fill('#ar', 'Vendor phoned with the quote'); await p.click('dialog button[type=submit]'); await snap(p, '49-admin-acting-banner', { wait: 700, toast: true });
  await go(p, 'admin/index.html?role=super_admin#/audit'); await snap(p, '50-admin-audit');
  await c.close(); }
await b.close(); fs.writeFileSync(`${DOCS}/walkthrough/facts.json`, JSON.stringify(facts, null, 1)); console.log(Object.keys(facts).length, 'screens');
