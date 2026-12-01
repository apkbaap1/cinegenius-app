const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  await p.goto('file://' + __dirname + '/guide.html', { waitUntil: 'networkidle' });
  await p.evaluate(async () => {
    await document.fonts.ready;
    for (const f of ['800 40px "Baloo Tammudu 2"', '400 20px "Noto Sans Telugu"', '700 20px "Noto Sans Telugu"']) await document.fonts.load(f, 'తెలుగు ఇది కాదు');
  });
  await p.waitForTimeout(800);
  await p.pdf({ path: __dirname + '/Architecture-Studio-Guide.pdf', width: '1080px', height: '1350px', printBackground: true, preferCSSPageSize: true });
  const pages = await p.$$('section.page');
  for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: `${__dirname}/pg${String(i + 1).padStart(2, '0')}.png` });
  console.log('pages', pages.length);
  await b.close();
})();
