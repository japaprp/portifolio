import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:8080/';
const browser = await chromium.launch();
try {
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
    const buttons = page.locator('[data-open-project]');
    assert.equal(await buttons.count(),5);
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
