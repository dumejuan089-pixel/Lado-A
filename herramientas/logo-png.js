const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:8787/redaccion'); await p.waitForFunction(()=>window.Placas && window.LADOA_MARCA);
  const u = await p.evaluate(async () => { await Placas.listo();
    const d=40, c=document.createElement('canvas'); c.width=200; c.height=80; const x=c.getContext('2d');
    const w=LADOA_MARCA.dibujarLogo(x, 4, 20, d, '#FFFFFF');
    const out=document.createElement('canvas'); out.width=Math.ceil(w)+8; out.height=d+40; out.getContext('2d').drawImage(c,0,0);
    return out.toDataURL('image/png'); });
  fs.writeFileSync(process.argv[2], Buffer.from(u.split(',')[1],'base64')); await b.close();
})();
