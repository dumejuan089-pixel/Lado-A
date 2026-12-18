const { chromium } = require('playwright'); const fs = require('fs');
const [,, salida, l1, l2] = process.argv;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:8787/redaccion'); await p.waitForFunction(()=>window.Placas);
  const u = await p.evaluate(async ([l1,l2]) => { await Placas.listo();
    const c=document.createElement('canvas'); c.width=1080; c.height=270; const x=c.getContext('2d');
    x.textAlign='center'; x.fillStyle='#FF9A00'; x.font='700 26px Inter'; 
    x.letterSpacing='4px'; x.fillText(l1, 540, 112); x.letterSpacing='0px';
    x.fillStyle='#FFFFFF'; x.font='700 48px "Courier Prime"'; x.fillText(l2, 540, 180);
    return c.toDataURL('image/png'); }, [l1,l2]);
  fs.writeFileSync(salida, Buffer.from(u.split(',')[1],'base64')); await b.close();
})();
