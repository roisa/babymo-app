const { chromium } = require('playwright'); const fs=require('fs');
const B=process.env.S+'/bgx/';
(async () => { const br = await chromium.launch(); const ctx = await br.newContext({ viewport:{width:800,height:400} }); const p = await ctx.newPage();
  const css = n => fs.readFileSync(B+'babymo-'+n+'.css','utf8');
  async function load(file, cssn){ await p.setContent('<!doctype html><html><head><base href="http://127.0.0.1:8815/"><style>'+css(cssn)+'</style><script src="farm/farm-kit.js"></script></head><body>'+fs.readFileSync(B+file,'utf8')+'</body></html>'); await p.waitForTimeout(400); }
  const save = async n => fs.writeFileSync(B+'c-'+n+'.svg', await p.evaluate(()=>document.querySelector('svg').outerHTML));
  // garden: drop the game's planting patch (the story draws its own flower bed there)
  await load('kebun-ais-hm-scene.svg','kebun-ais'); await p.evaluate(()=>{ document.querySelectorAll('.hm-soil,.hm-fly,.fade').forEach(e=>e.remove()); }); await save('garden');
  // yard (tennis, "sore hari"): no beds, a warm late-afternoon sky
  await load('kebun-ais-hm-scene.svg','kebun-ais'); await p.evaluate(()=>{ document.querySelectorAll('.hm-soil,.hm-beds,.hm-fly,.fade').forEach(e=>e.remove());
    const st=[...document.querySelectorAll('#hmSky stop')], c=['#78BDF0','#B9DDF6','#FFE2B5','#FFF0D2']; st.forEach((s,i)=>s.setAttribute('stop-color',c[Math.min(i,c.length-1)])); }); await save('yard');
  // pets (Mimi's place in Sahabat Hewan)
  await load('sahabat-hewan-hm-scene.svg','sahabat-hewan'); await p.evaluate(()=>{ document.querySelectorAll('.hm-fly,.fade').forEach(e=>e.remove()); }); await save('pets');
  // farm: the barn from the farm game instead of the pet house, and farm animals in the back of the meadow
  await load('sahabat-hewan-hm-scene.svg','sahabat-hewan');
  await p.evaluate((barn)=>{ const s=document.querySelector('svg'), NS='http://www.w3.org/2000/svg'; document.querySelectorAll('.hm-fly,.fade').forEach(e=>e.remove());
    const h=s.querySelector('.hm-house'), g=document.createElementNS(NS,'g'); g.setAttribute('transform','translate(470 156) scale(.9)'); g.innerHTML=barn; h.replaceWith(g);
    const put=(svgStr,cx,gy,w)=>{ const t=document.createElement('div'); t.innerHTML=svgStr; const a=t.firstChild; const vb=a.getAttribute('viewBox').split(/\s+/).map(Number); const k=w/vb[2];
      a.removeAttribute('style'); a.setAttribute('width',w); a.setAttribute('height',vb[3]*k); a.setAttribute('x',cx-(-vb[0])*k- 0 + 0 - (vb[0]+(-vb[0]))*0); a.setAttribute('x',cx+vb[0]*k); a.setAttribute('y',gy+vb[1]*k);
      const before=s.querySelector('.hm-flowers'); s.insertBefore(a,before); };
    const F=window.FarmKit;
    put(F.animal('sapi',{}),705,300,104); put(F.animal('domba',{}),418,298,62); put(F.animal('kambing',{}),360,300,54);
    put(F.animal('ayam',{}),452,306,26); put(F.animal('ayam',{}),486,302,24); put(F.animal('anakAyam',{}),508,308,14);
    put(F.prop('jerami',{}),640,302,40);
  }, fs.readFileSync('babymo-sahabat-hewan.html','utf8').split('<!-- barn -->')[1].split('<!-- tree -->')[0].trim().replace(/^<g[^>]*>/,'').replace(/<\/g>\s*$/,''));
  await save('farm');
  await br.close(); })();
