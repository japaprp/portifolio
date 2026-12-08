import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:8080/';
const browser = await chromium.launch();
try {
  const motionPage = await browser.newPage({viewport:{width:375,height:800}, reducedMotion:'no-preference'});
  await motionPage.goto(base, {waitUntil:'domcontentloaded'});
  const motion = await motionPage.locator('.hero-flight-plane').evaluate(el => {
    const [flight] = el.getAnimations();
    return flight && {duration:flight.effect.getTiming().duration, iterations:flight.effect.getTiming().iterations};
  });
  assert.deepEqual(motion, {duration:3400,iterations:1}, 'O voo termina em menos de cinco segundos');
  await motionPage.close();
  for (const width of [375, 1280]) {
    const context = await browser.newContext({viewport:{width,height:800}, reducedMotion:'reduce'});
    const page = await context.newPage();
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(base) && response.status() >= 400) {
        failures.push(response.status() + ' ' + response.url());
      }
    });
    assert.equal((await page.goto(base)).status(), 200);
    assert.equal(await page.locator('h1').count(), 1);
    const hero = await page.locator('.hero').boundingBox();
    const heading = await page.locator('.hero h1').boundingBox();
    const art = await page.locator('.hero-flight').boundingBox();
    assert.ok(hero && heading && art, 'A abertura e o avião devem aparecer sem depender do movimento');
    assert.ok(heading.y - hero.y < (width === 375 ? 105 : 145), 'A abertura não deve começar com um grande vazio');
    assert.ok(art.x >= 0 && art.x + art.width <= width && art.y + art.height < hero.y + hero.height);
    assert.equal(await page.locator('.hero-flight').getAttribute('aria-hidden'), 'true');
    assert.equal(await page.locator('.hero-flight-plane').evaluate(el => el.getAnimations().length), 0);
    if (width === 375) assert.ok(art.y > heading.y + heading.height);
    else assert.ok(art.x >= heading.x + heading.width, 'A animação não cobre o título no desktop');
    assert.equal(await page.locator('#perifa-intro').evaluate(video => video.paused), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    if (width === 375) {
      const menu = page.getByRole('button',{name:'Menu'});
      await menu.click();
      assert.equal(await menu.getAttribute('aria-expanded'), 'true');
      await page.locator('#nav-links a[href="#catalogo"]').click();
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    }
    assert.equal(await page.locator('#catalogo h3').count(), 4);
    assert.equal(await page.locator('#engenharia .featured-card').count(), 3);
    for (const id of ['engenharia','amorim-pdv','barbearia']){
      const target=page.locator(`#engenharia a[href$="#${id}"]`);
      assert.equal(await target.count(),1);
      const link=new URL(await target.getAttribute('href'),base);
      const result=await page.request.get(link.href);
      assert.ok(result.ok(),link.href);
      assert.match(await result.text(),new RegExp(`<article[^>]*id="${id}"`));
    }
    const buttons = page.locator('[data-open-project]');
    assert.equal(await buttons.count(),5);
    const optimized = {
      varejao: {preview: 'hort-fruit-home-card.webp', detail: 'hort-fruit-home.png', legacyPng: 'hort-fruit-home.png', dimensions: [960, 480], maxBytes: 80000, detailWidth: 1800},
      lanchonete: {preview: 'hamburgueria-cardapio-demo.webp', detail: 'hamburgueria-cardapio-demo.webp', legacyPng: 'hamburgueria-cardapio.png', dimensions: [1280, 720], maxBytes: 110000, detailWidth: 1280},
    };
    let previewBytes = 0;
    for (const [slug, spec] of Object.entries(optimized)) {
      const preview = page.locator(`[data-open-project="${slug}"] img`);
      await preview.scrollIntoViewIfNeeded();
      const metrics = await preview.evaluate(async img => {
        await img.decode();
        const entry = performance.getEntriesByName(img.currentSrc, 'resource')[0];
        return {url: img.currentSrc, dimensions: [img.naturalWidth, img.naturalHeight], bytes: entry?.encodedBodySize};
      });
      assert.ok(metrics.url.endsWith(`/${spec.preview}`));
      assert.deepEqual(metrics.dimensions, spec.dimensions);
      assert.ok(metrics.bytes > 0 && metrics.bytes <= spec.maxBytes, `Peso de ${slug}: ${metrics.bytes}`);
      previewBytes += metrics.bytes;
    }
    for (const spec of Object.values(optimized)) {
      const url = new URL(`assets/projetos/${spec.legacyPng}`, base).href;
      assert.equal(await page.evaluate(url => performance.getEntriesByName(url, 'resource').length, url), 0);
    }
    console.log('Pré-visualizações WebP:', width, 'px —', previewBytes, 'bytes; PNGs completos não carregados na home.');
    for (const button of await buttons.all()) {
      const slug = await button.getAttribute('data-open-project');
      await button.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      assert.equal(await page.locator('#close-experience').evaluate(el => el === document.activeElement), true);
      if (slug === 'perifa') {
        assert.equal(await page.locator('#screen-counter').textContent(), '01 / 08');
        await page.keyboard.press('ArrowRight');
        assert.equal(await page.locator('#screen-counter').textContent(), '02 / 08');
      }
      if (optimized[slug]) {
        const {detail, detailWidth} = optimized[slug];
        const display = await page.locator('#laptop-display').evaluate(async img => {
          await img.decode();
          return {url: img.currentSrc, width: img.naturalWidth};
        });
        assert.ok(display.url.endsWith(`/${detail}`));
        assert.equal(display.width, detailWidth);
      }
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      assert.equal(await button.evaluate(el => el === document.activeElement), true);
    }
    for (const path of ['comercial/estudos-caso.html','produtos/perifa-pro.html','demos/lanchonete/','demos/rh/','demos/leitor-codigo/']) {
      assert.equal((await page.goto(new URL(path,base).href)).status(), 200);
      assert.equal(await page.locator('h1').count(), 1);
    }
    assert.deepEqual(failures, []);
    console.log('Chromium OK:', width, 'px — home, navegação, cinco casos e demos.');
    await context.close();
  }
} finally {
  await browser.close();
}
