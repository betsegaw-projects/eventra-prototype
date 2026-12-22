import { launch } from './lib.mjs';
const b = await launch();
for (const [n,w,h] of [['390',390,844]]) {
  const c = await b.newContext({ viewport:{width:w,height:h} }); await c.addInitScript("localStorage.setItem('evproto:session','true')");
  const p = await c.newPage();
  for (const [tag,hash] of [['car','#/category/car'],['music','#/category/music'],['legal','#/legal']]) {
    await p.goto(`http://127.0.0.1:8099/customer/index.html${hash}`); await p.waitForTimeout(1200);
    const info = await p.evaluate(() => [...document.querySelectorAll('img.art-img')].map(i => [i.complete && i.naturalWidth>0, i.currentSrc.split('/').pop()]));
    console.log(n, tag, JSON.stringify(info.slice(0,4)), 'hscroll', await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
    await p.screenshot({ path:`out/ph-${tag}-${n}.png` });
  }
  await c.close();
}
await b.close();
