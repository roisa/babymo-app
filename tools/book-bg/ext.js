const { chromium } = require('playwright'); const fs=require('fs');
(async () => { const br = await chromium.launch(); const ctx = await br.newContext({ viewport:{width:430,height:900} });
  await ctx.addInitScript(() => { localStorage.setItem('bm_lang','id'); localStorage.setItem('bm_onboarded','1'); });
  const want = {'babymo-kebun-ais':['svg.hm-scene','svg.bg'],'babymo-tenis-adam':['svg.ac-bg','svg.court'],'babymo-sahabat-hewan':['svg.hm-scene','svg.bg','svg.life']};
  for (const g in want) { const p = await ctx.newPage(); await p.goto('http://127.0.0.1:8815/'+g+'.html'); await p.waitForTimeout(2500);
    for (const sel of want[g]) { const h = await p.evaluate(s=>{ const e=document.querySelector(s); if(!e) return null;
        // copy computed CSS that matters? just outerHTML; collect page <style> too
        return { svg: e.outerHTML, css: [...document.querySelectorAll('style')].map(x=>x.textContent).join('\n') }; }, sel);
      if (!h) { console.log('miss',g,sel); continue; }
      const name = g.replace('babymo-','')+'-'+sel.split('.')[1]; fs.writeFileSync(process.env.S+'/bgx/'+name+'.svg', h.svg); fs.writeFileSync(process.env.S+'/bgx/'+g+'.css', h.css);
      console.log(name, h.svg.length); }
    await p.close(); }
  await br.close(); })();
