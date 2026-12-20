// Shared test helpers: static server (python http.server is started by run scripts), browser launch, axe, console collection.
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
export const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
export const BASE = process.env.BASE || 'http://127.0.0.1:8099';
export const VIEWPORTS = { mobile: { width: 360, height: 760 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1280, height: 800 } };

export async function launch() {
  return chromium.launch({ channel: 'chrome', headless: true });
}
export function watchConsole(page, sink) {
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) sink.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', e => sink.push(`[pageerror] ${e.message}`));
  page.on('requestfailed', r => sink.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
}
export async function runAxe(page) {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
    return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n').slice(0, 3).join(' | ')) }));
  });
}
