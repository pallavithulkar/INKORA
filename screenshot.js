const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox'],
    executablePath: 'C:\\Users\\Thulkar\\AppData\\Local\\ms-playwright\\chromium-1234\\chrome-win64\\chrome.exe'
  });

  const pages = [
    { url: 'http://localhost:8080/index.html', name: 'home' },
    { url: 'http://localhost:8080/about.html', name: 'about' },
    { url: 'http://localhost:8080/services.html', name: 'services' },
    { url: 'http://localhost:8080/showcase.html', name: 'showcase' },
    { url: 'http://localhost:8080/contact.html', name: 'contact' },
  ];

  const viewports = [
    { width: 1440, height: 900, name: 'desktop' },
    { width: 768, height: 1024, name: 'tablet' },
    { width: 390, height: 844, name: 'mobile' },
  ];

  for (const vp of viewports) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();

    for (const p of pages) {
      try {
        await page.goto(p.url, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForTimeout(1500);
        // Disable autoplay video to keep screenshots clean
        await page.evaluate(() => {
          document.querySelectorAll('video').forEach(v => { v.pause(); v.currentTime = 0; });
        });
        await page.screenshot({
          path: `E:/INKORA/screenshots/${p.name}-${vp.name}.png`,
          fullPage: false,
        });
        console.log(`✓ ${p.name} ${vp.name}`);
      } catch (e) {
        console.log(`✗ ${p.name} ${vp.name}: ${e.message}`);
      }
    }
    await context.close();
  }

  // Full page screenshot for desktop
  const fullCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const fullPage = await fullCtx.newPage();
  for (const p of pages) {
    try {
      await fullPage.goto(p.url, { waitUntil: 'domcontentloaded', timeout: 15000 });
      await fullPage.waitForTimeout(2000);
      await fullPage.evaluate(() => {
        document.querySelectorAll('video').forEach(v => { v.pause(); v.currentTime = 0; });
      });
      await fullPage.screenshot({
        path: `E:/INKORA/screenshots/${p.name}-full.png`,
        fullPage: true,
      });
      console.log(`✓ ${p.name} full-page`);
    } catch (e) {
      console.log(`✗ ${p.name} full-page: ${e.message}`);
    }
  }
  await fullCtx.close();

  await browser.close();
  console.log('\n✅ Screenshots complete');
})().catch(e => { console.error('Failed:', e.message); process.exit(1); });
