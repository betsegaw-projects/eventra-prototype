// Usage: node routes.mjs <app> [--shots]   Sweeps every route of an app at 3 viewports: console, h-overflow, axe.
import { launch, watchConsole, runAxe, BASE, VIEWPORTS } from './lib.mjs';
import fs from 'node:fs';
const app = process.argv[2]; const shots = process.argv.includes('--shots');
const R = JSON.parse(fs.readFileSync(`routes.${app}.json`, 'utf8'));
fs.mkdirSync('out', { recursive: true });
const b = await launch(); let bad = 0, n = 0;
for (const [vn, vp] of Object.entries(VIEWPORTS)) {
  const ctx = await b.newContext({ viewport: vp }); 
  await ctx.addInitScript(R.init || '');
  for (const r of R.routes) {
    const page = await ctx.newPage(); const logs = []; watchConsole(page, logs);
    await page.goto(`${BASE}/${r.url}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(350);
    if (r.after) { try { await page.evaluate(r.after); await page.waitForTimeout(200); } catch (e) { logs.push('[after] ' + e.message); } }
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const ax = await runAxe(page);
    n++;
    const problems = [];
    if (ov > 0) problems.push(`hscroll ${ov}px`);
    if (logs.length) problems.push(...logs);
    if (ax.length) problems.push('axe: ' + JSON.stringify(ax));
    if (shots) await page.screenshot({ path: `out/${app}-${r.id}-${vn}.png`, fullPage: false });
    if (problems.length) { bad++; console.log(`FAIL ${vn} ${r.id}\n   ` + problems.join('\n   ')); }
    await page.close();
  }
  await ctx.close();
}
await b.close();
console.log(`${app}: ${n} page-views checked, ${bad} with problems`);
process.exit(bad ? 1 : 0);
