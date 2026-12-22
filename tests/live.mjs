import { launch, watchConsole, runAxe } from './lib.mjs';
const B = 'https://betsegaw-projects.github.io/eventra-prototype/';
const b = await launch(); let bad = 0;
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); await ctx.addInitScript("localStorage.setItem('evproto:session','true')");
for (const u of ['', 'customer/index.html#/home', 'customer/index.html#/booking/b2', 'vendor/index.html#/inbox/r1', 'admin/index.html#/dashboard', 'admin/index.html#/reports', 'styleguide.html']) {
  const p = await ctx.newPage(); const logs = []; watchConsole(p, logs); await p.goto(B + u, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(400);
  const ax = await runAxe(p); const ext = await p.evaluate(() => performance.getEntriesByType('resource').filter(r => !r.name.startsWith(location.origin)).length);
  if (ax.length || logs.length || ext) bad++; console.log(`${ax.length || logs.length || ext ? 'FAIL' : 'PASS'} ${u || '/'} axe=${ax.length} console=${logs.length} external-requests=${ext}`); await p.close(); }
const r = await (await ctx.request.get(B + 'robots.txt')).text(); console.log('robots.txt:', r.trim().replace(/\n/g, ' '));
await b.close(); process.exit(bad ? 1 : 0);
