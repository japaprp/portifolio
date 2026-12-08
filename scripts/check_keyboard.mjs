import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:8080/';
const browser = await chromium.launch();
const gaps = [];
const isFocused = locator => locator.evaluate(el => el.ownerDocument.activeElement === el);

async function tabTo(page, locator) {
  for (let i = 0; i < 32; i++) {
    if (await isFocused(locator)) return i;
    await page.keyboard.press('Tab');
  }
  assert.fail('O controle não foi alcançado em 32 passos de Tab.');
}

try {
  for (const width of [375, 1280]) {
    const context = await browser.newContext({viewport:{width,height:800}, reducedMotion:'reduce'});
    const page = await context.newPage();
    await page.goto(new URL('?teclado=inicio',base).href);
    const skip = page.getByRole('link', {name:'Ir para o conteúdo'});
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(skip));
    const box = await skip.boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= 800, 'Atalho de conteúdo precisa aparecer ao receber foco.');
    await page.keyboard.press('Enter');
    assert.ok(await isFocused(page.getByRole('main')));

    if (width === 375) {
      await page.goto(new URL('?teclado=menu',base).href);
      const menu = page.getByRole('button',{name:'Menu'});
      const nav = page.getByRole('navigation',{name:'Navegação principal'});
      await tabTo(page, menu);
      assert.equal(await menu.getAttribute('aria-expanded'),'false');
      assert.equal(await nav.count(),0);
      await page.keyboard.press('Enter');
      assert.equal(await menu.getAttribute('aria-expanded'),'true');
      const tree = await nav.ariaSnapshot();
      assert.match(tree,/navigation "Navegação principal"/);
      assert.match(tree,/link "Catálogo"/);
      await page.keyboard.press('Tab');
      assert.ok(await isFocused(nav.getByRole('link',{name:'Projetos',exact:true})));
      await page.keyboard.press('Escape');
      if (await menu.getAttribute('aria-expanded') !== 'false' || !(await isFocused(menu))) {
        gaps.push('O menu não fechou com Esc retornando o foco ao botão.');
        await page.goto(new URL('?teclado=menu-retry',base).href);
        await tabTo(page, menu);
      }
      await page.keyboard.press('Enter');
      await tabTo(page, nav.getByRole('link',{name:'Catálogo',exact:true}));
      await page.keyboard.press('Enter');
      assert.equal(await menu.getAttribute('aria-expanded'),'false');
      await page.waitForURL(url => url.hash === '#catalogo');
      if (!(await isFocused(page.locator('#catalogo')))) {
        gaps.push('Ao ativar Catálogo, o foco não foi transferido à seção de destino.');
      }
      console.log('375 px: atalho de conteúdo; árvore do menu com nome e links; navegação de foco da abertura ao destino conferida.');
      await page.goto(new URL('?teclado=modal',base).href);
    }

    const trigger = page.getByRole('button',{name:'Explorar Portal RH'});
    const steps = await tabTo(page, trigger);
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog',{name:/Portal RH/});
    await dialog.waitFor();
    const close = dialog.getByRole('button',{name:'Fechar apresentação'});
    const prev = dialog.getByRole('button',{name:'Tela anterior'});
    const next = dialog.getByRole('button',{name:'Próxima tela'});
    const tree = await dialog.ariaSnapshot();
    for (const name of [/dialog "Portal RH/, /button "Fechar apresentação"/, /button "Tela anterior"/, /button "Próxima tela"/, /img "Dashboard real do Portal RH"/]) {
      assert.match(tree,name);
    }
    const cdp = await context.newCDPSession(page);
    const {nodes} = await cdp.send('Accessibility.getFullAXTree');
    assert.ok(!nodes.some(node => !node.ignored && node.role?.value === 'main'),
      'O plano de fundo inerte do modal não deve aparecer na árvore nativa do Chromium.');
    await cdp.detach();
    assert.ok(await isFocused(close));
    await page.keyboard.press('Shift+Tab');
    assert.ok(await isFocused(next));
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(close));
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(prev));
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(next));
    await page.keyboard.press('Enter');
    assert.equal(await dialog.locator('#screen-counter').textContent(),'02 / 03');
    await page.keyboard.press('Escape');
    assert.equal(await dialog.count(),0);
    assert.ok(await isFocused(trigger));
    console.log(`${width} px: modal RH alcançado com Tab (${steps} passos), nome/descrição de imagem/controles na árvore, foco contido, tela avançada e foco devolvido com Esc.`);

    await page.goto(new URL('demos/lanchonete/',base).href);
    const landmarks = await page.locator('body').ariaSnapshot();
    assert.match(landmarks,/heading "Cardápio, caixa e operação multi-PDV para crescer sem perder controle" \[level=1\]/);
    assert.match(landmarks,/link "Abrir painel completo"/);
    assert.match(landmarks,/img "Preview do cardápio digital da lanchonete"/);
    if (!/(?:^|\n)\s*- main(?::|\s|$)/.test(landmarks)) {
      gaps.push(`${width} px: a demo não expõe o landmark principal na árvore acessível.`);
    } else {
      await page.keyboard.press('Tab');
      assert.ok(await isFocused(page.getByRole('link',{name:'Ir para o conteúdo'})));
      await page.keyboard.press('Enter');
      assert.ok(await isFocused(page.getByRole('main')));
    }
    const link = page.getByRole('link',{name:'Abrir painel completo'});
    await tabTo(page, link);
    await page.keyboard.press('Enter');
    await page.waitForURL('**/demos/lanchonete/painel-operacao.html');
    console.log(`${width} px: demo com título e imagem nomeados na árvore; navegação por teclado até o painel local.`);
    await context.close();
  }
} finally {
  await browser.close();
}

if (gaps.length) throw new Error(gaps.join('\n'));
