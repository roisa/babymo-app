const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
(async () => { const br = await chromium.launch(); const [,, file, css, W, H, out, scale] = process.argv;
  const ctx = await br.newContext({ viewport:{width:+W,height:+H}, deviceScaleFactor:+(scale||1) }); const p = await ctx.newPage();
  let svg = fs.readFileSync(file,'utf8');
  await p.setContent('<!doctype html><html><head><base href="http://127.0.0.1:8815/"><style>'+(css?fs.readFileSync(css,'utf8'):'')+'</style><style>*{animation:none!important;transition:none!important}html,body{margin:0;padding:0;background:#fff;overflow:hidden}#w{position:fixed;inset:0}#w>svg{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;transform:none!important;opacity:1!important;max-width:none!important;max-height:none!important}</style></head><body><div id="w">'+svg+'</div></body></html>');
  await p.waitForTimeout(800); await p.screenshot({ path: out }); await br.close(); })();
