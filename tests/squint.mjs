import { launch, BASE } from './lib.mjs';
const b = await launch(); const out = [];
for (const [id, url, vp] of [['c', 'customer/index.html#/booking/b2', { width: 390, height: 844 }], ['a', 'admin/index.html#/dashboard', { width: 1280, height: 800 }]]) {
  const ctx = await b.newContext({ viewport: vp }); await ctx.addInitScript("localStorage.setItem('evproto:session','true')"); const p = await ctx.newPage(); await p.goto(`${BASE}/${url}`); await p.waitForTimeout(500);
  await p.addStyleTag({ content: 'body{filter:blur(4px)}' }); await p.screenshot({ path: `out/squint-${id}.png` }); await ctx.close(); }
await b.close();
