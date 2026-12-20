// node look.mjs <app> <w> <h> id1=url1 id2=url2 ... : screenshots with session set
import { launch, BASE } from './lib.mjs';
const [app, w, h, ...pairs] = process.argv.slice(2);
const b = await launch(); const ctx = await b.newContext({ viewport: { width: +w, height: +h } });
await ctx.addInitScript("localStorage.setItem('evproto:session','true');localStorage.setItem('evproto:admin','true')");
for (const p of pairs) { const i = p.indexOf('='); const id = p.slice(0, i), url = p.slice(i + 1); const pg = await ctx.newPage(); await pg.goto(`${BASE}/${url}`, { waitUntil: 'networkidle' }); await pg.waitForTimeout(400); await pg.screenshot({ path: `out/look-${app}-${id}.png` }); await pg.close(); }
await b.close();
