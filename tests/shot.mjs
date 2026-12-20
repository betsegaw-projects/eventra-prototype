// Usage: node shot.mjs <path-or-url> [outPrefix] [--axe] [--full]  -> screenshots at 360/768/1280, console, optional axe
import { launch, watchConsole, runAxe, BASE, VIEWPORTS } from './lib.mjs';
import fs from 'node:fs';
const [target, prefix = 'shot', ...flags] = process.argv.slice(2);
const url = target.startsWith('http') ? target : `${BASE}/${target}`;
fs.mkdirSync('out', { recursive: true });
const b = await launch();
let failed = false;
for (const [name, vp] of Object.entries(VIEWPORTS)) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const logs = [];
  watchConsole(page, logs);
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const f = `out/${prefix}-${name}.png`;
  await page.screenshot({ path: f, fullPage: flags.includes('--full') });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  let ax = '';
  if (flags.includes('--axe')) { const v = await runAxe(page); ax = ` axe=${v.length}`; if (v.length) { failed = true; console.log(JSON.stringify(v, null, 1)); } }
  console.log(`${name} ${f} hscroll=${overflow}px console=${logs.length}${ax}`);
  logs.forEach(l => console.log('   ', l)); if (logs.length) failed = true;
  await ctx.close();
}
await b.close();
process.exit(failed ? 1 : 0);
