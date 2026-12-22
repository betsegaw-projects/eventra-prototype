import { launch, watchConsole, runAxe } from './lib.mjs';
const B = 'https://betsegaw-projects.github.io/eventra-prototype/';
const b = await launch(); let bad = 0;
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); await ctx.addInitScript("localStorage.setItem('evproto:session','true')");
for (const u of ['', 'customer/index.html#/category/venue', 'customer/index.html#/category/cake', 'customer/index.html#/vendor/v1', 'customer/index.html#/legal', 'vendor/index.html#/inbox/r1', 'admin/index.html#/dashboard', 'styleguide.html']) {
  const p = await ctx.newPage(); const logs = []; watchConsole(p, logs); await p.goto(B + u, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(400);
  const ax = await runAxe(p); const imgs = await p.evaluate(() => [...document.images].filter(i => i.classList.contains('art-img')).map(i => i.complete && i.naturalWidth > 0)); const ext = await p.evaluate(() => performance.getEntriesByType('resource').filter(r => !r.name.startsWith(location.origin)).length);
  if (ax.length || logs.length || ext) bad++; console.log(`${ax.length || logs.length || ext ? 'FAIL' : 'PASS'} ${u || '/'} axe=${ax.length} console=${logs.length} external-requests=${ext} photos=${imgs.filter(Boolean).length}/${imgs.length}`); await p.close(); }
const r = await (await ctx.request.get(B + 'robots.txt')).text(); console.log('robots.txt:', r.trim().replace(/\n/g, ' '));
await b.close(); process.exit(bad ? 1 : 0);
