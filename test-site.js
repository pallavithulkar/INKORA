const { chromium } = require('playwright');

const BASE_URL = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/+$/, '');

const PAGES = [
  'index.html',
  'about.html',
  'services.html',
  'showcase.html',
  'contact.html',
];

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

async function verifyPage(browser, vp, file) {
  const url = `${BASE_URL}/${file}`;
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400) {
      httpErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
  const status = resp ? resp.status() : 0;
  if (status !== 200) {
    throw new Error(`[${vp.name}] ${url} returned HTTP ${status}`);
  }

  // Scroll through page to trigger lazy-loaded images & reveal animations, then await image decoding
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('img'));
    for (const img of imgs) {
      img.scrollIntoView({ behavior: 'instant', block: 'center' });
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((resolve) => {
          const t = setTimeout(resolve, 4000);
          img.addEventListener('load', () => { clearTimeout(t); resolve(); }, { once: true });
          img.addEventListener('error', () => { clearTimeout(t); resolve(); }, { once: true });
        });
      })
    );
  });
  await page.waitForTimeout(400);

  const metrics = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const imgs = Array.from(document.querySelectorAll('img'));
    const brokenImgs = imgs
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute('src'));

    const video = document.querySelector('video');
    const videoInfo = video
      ? {
          src: video.currentSrc || video.querySelector('source')?.getAttribute('src'),
          readyState: video.readyState,
          error: video.error ? video.error.message : null,
        }
      : null;

    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;

    return {
      title: document.title,
      h1: h1 ? h1.innerText.trim() : '',
      imgCount: imgs.length,
      brokenImgs,
      videoInfo,
      overflow,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });

  const issues = [];
  if (!metrics.h1) issues.push('Missing H1');
  if (metrics.brokenImgs.length) issues.push(`Broken images: ${metrics.brokenImgs.join(', ')}`);
  if (metrics.videoInfo && metrics.videoInfo.error) {
    issues.push(`Video error: ${metrics.videoInfo.error}`);
  }
  if (metrics.overflow) {
    issues.push(`Horizontal overflow: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`);
  }
  if (consoleErrors.length) issues.push(`Console errors: ${consoleErrors.join('; ')}`);
  if (pageErrors.length) issues.push(`Page errors: ${pageErrors.join('; ')}`);
  if (httpErrors.length) issues.push(`HTTP >=400: ${httpErrors.join('; ')}`);

  await context.close();

  console.log(
    `[${vp.name}] ${file} -> HTTP ${status} | imgs=${metrics.imgCount} | overflow=${metrics.overflow} | issues=${issues.length}`
  );
  if (issues.length) {
    issues.forEach((i) => console.error(`  FAIL: ${i}`));
  }
  return issues;
}

async function verifyInteractions(browser) {
  const failures = [];

  // 1. Mobile menu interaction
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobCtx.newPage();
  await mobPage.goto(`${BASE_URL}/index.html`, { waitUntil: 'domcontentloaded' });
  await mobPage.click('.menu-toggle');
  const menuOpen = await mobPage.evaluate(() => ({
    toggleExpanded: document.querySelector('.menu-toggle')?.getAttribute('aria-expanded'),
    menuHidden: document.querySelector('.mobile-menu')?.getAttribute('aria-hidden'),
    hasOpenClass: document.querySelector('.mobile-menu')?.classList.contains('is-open'),
  }));
  if (menuOpen.toggleExpanded !== 'true' || menuOpen.menuHidden !== 'false' || !menuOpen.hasOpenClass) {
    failures.push(`Mobile menu did not open properly: ${JSON.stringify(menuOpen)}`);
  }
  await mobPage.keyboard.press('Escape');
  const menuClosed = await mobPage.evaluate(() => ({
    toggleExpanded: document.querySelector('.menu-toggle')?.getAttribute('aria-expanded'),
    menuHidden: document.querySelector('.mobile-menu')?.getAttribute('aria-hidden'),
    hasOpenClass: document.querySelector('.mobile-menu')?.classList.contains('is-open'),
  }));
  if (menuClosed.toggleExpanded !== 'false' || menuClosed.menuHidden !== 'true' || menuClosed.hasOpenClass) {
    failures.push(`Mobile menu did not close on Escape: ${JSON.stringify(menuClosed)}`);
  }
  await mobCtx.close();

  // 2. Showcase filter interaction
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/showcase.html`, { waitUntil: 'domcontentloaded' });
  const totalCards = await page.locator('.showcase-card').count();
  await page.click('.filter-chip[data-filter="binding"]');
  const visibleAfterFilter = await page.locator('.showcase-card:not(.is-hidden)').count();
  const bindingSelected = await page.getAttribute('.filter-chip[data-filter="binding"]', 'aria-selected');
  if (totalCards < 5 || visibleAfterFilter === 0 || visibleAfterFilter >= totalCards || bindingSelected !== 'true') {
    failures.push(`Showcase filter failed: total=${totalCards}, visible=${visibleAfterFilter}, aria-selected=${bindingSelected}`);
  }

  // 3. Services page cards
  await page.goto(`${BASE_URL}/services.html`, { waitUntil: 'domcontentloaded' });
  const serviceCards = await page.locator('.service-card').count();
  if (serviceCards < 8) {
    failures.push(`Expected >=8 service cards on services.html, got ${serviceCards}`);
  }

  // 4. Contact form validation + submission
  await page.goto(`${BASE_URL}/contact.html`, { waitUntil: 'domcontentloaded' });
  await page.locator('.contact-form').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.click('.contact-form button[type="submit"]');
  const errorCountEmpty = await page.locator('.form-field.has-error').count();
  if (errorCountEmpty < 3) {
    failures.push(`Contact form empty validation expected >=3 errors, got ${errorCountEmpty}`);
  }
  await page.fill('#f-name', 'Test User');
  await page.fill('#f-phone', 'abc');
  await page.fill('#f-email', 'test@example.com');
  await page.selectOption('#f-service', 'color-printing');
  await page.fill('#f-message', 'Need 50 brochures printed.');
  await page.click('.contact-form button[type="submit"]');
  const phoneError = await page.locator('#f-phone').evaluate((el) => el.closest('.form-field')?.classList.contains('has-error'));
  if (!phoneError) {
    failures.push('Contact form invalid phone did not trigger .has-error');
  }
  await page.fill('#f-phone', '+91 98765 43210');
  await page.click('.contact-form button[type="submit"]');
  await page.waitForSelector('.form-success.is-visible', { timeout: 5000 });

  await ctx.close();
  console.log(`Interactions verified (showcase=${visibleAfterFilter}/${totalCards}, services=${serviceCards}) -> failures=${failures.length}`);
  if (failures.length) {
    failures.forEach((f) => console.error(`  FAIL: ${f}`));
  }
  return failures;
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const allIssues = [];

  try {
    for (const vp of VIEWPORTS) {
      for (const file of PAGES) {
        const issues = await verifyPage(browser, vp, file);
        allIssues.push(...issues);
      }
    }
    const interactionFailures = await verifyInteractions(browser);
    allIssues.push(...interactionFailures);
  } finally {
    await browser.close();
  }

  if (allIssues.length > 0) {
    console.error(`\n❌ Verification failed with ${allIssues.length} issue(s).`);
    process.exit(1);
  }
  console.log('\n✅ All desktop, mobile, asset, and interaction checks passed!');
})().catch((err) => {
  console.error('Test runner crashed:', err);
  process.exit(1);
});
