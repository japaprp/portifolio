import { chromium } from 'playwright';
import axe from 'axe-core';

const base = process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:8080/';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const browser = await chromium.launch();
let total = 0;

async function audit(page, label) {
  await page.evaluate(() => document.fonts.ready);
  if (!(await page.evaluate(() => typeof window.axe?.run === 'function'))) {
    await page.addScriptTag({content: axe.source});
  }
  const result = await page.evaluate(async tags =>
    window.axe.run({runOnly:{type:'tag', values:tags}}), tags);
  console.log(`axe ${label}: ${result.passes.length} regras atendidas; ${result.violations.length} violações; ${result.incomplete.length} verificações manuais sugeridas.`);
  for (const item of result.incomplete) {
    console.log(`Revisão manual em ${label}: ${item.id} (${item.nodes.length} elementos)`);
  }
  for (const violation of result.violations) {
    total += violation.nodes.length;
    for (const node of violation.nodes) {
      const detail = violation.id === 'color-contrast' ? ' — ' + node.failureSummary.replace(/\s+/g, ' ') : '';
      console.error(`${label}: ${violation.id} (${violation.impact}) ${JSON.stringify(node.target)}${detail}`);
    }
  }
}

try {
  for (const width of [375, 1280]) {
    const context = await browser.newContext({viewport:{width,height:800}, reducedMotion:'reduce'});
    const page = await context.newPage();
    await page.goto(base, {waitUntil:'networkidle'});
    const suffix = `/${width}px`;
    await audit(page, 'home' + suffix);
    if (width === 375) {
      const menu = page.getByRole('button',{name:'Menu'});
      await menu.click();
      await audit(page, 'menu aberto' + suffix);
      await menu.click();
    }
    await page.locator('[data-open-project="rh"]').click();
    await page.getByRole('dialog').waitFor();
    await audit(page, 'apresentação Portal RH' + suffix);
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({state:'hidden'});
    if (width === 1280) {
      for (const path of ['comercial/estudos-caso.html', 'produtos/perifa-pro.html', 'demos/lanchonete/']) {
        await page.goto(new URL(path,base).href, {waitUntil:'networkidle'});
        await audit(page, path + suffix);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}

if (total) throw new Error(`${total} ocorrências de acessibilidade detectadas nos estados auditados.`);
