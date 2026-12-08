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

async function checkPerifa(width) {
  const context = await browser.newContext({viewport:{width,height:800}, reducedMotion:'no-preference'});
  try {
    const page = await context.newPage();
    // Keep the exact page and keyboard events; control only media timing and outcome.
    await page.addInitScript(() => {
      window.introPlays = [];
      const nativePlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.id !== 'perifa-intro') return nativePlay.call(this);
        return new Promise((resolve, reject) => window.introPlays.push({resolve, reject}));
      };
    });
    const time = new Date('2026-01-01T12:00:00Z');
    await page.clock.install({time});
    await page.clock.pauseAt(new Date(time.getTime() + 1000));
    await page.goto(new URL('?teclado=perifa',base).href);
    const trigger = page.getByRole('button',{name:/Explorar Perifa Pro/});
    const dialog = page.getByRole('dialog',{name:/Perifa Pro/});
    const skipIntro = dialog.getByRole('button',{name:'Pular introdução e ver telas'});
    const close = dialog.getByRole('button',{name:'Fechar apresentação'});
    const title = dialog.getByRole('heading',{name:'Perifa Pro'});
    const prev = dialog.getByRole('button',{name:'Tela anterior'});
    const next = dialog.getByRole('button',{name:'Próxima tela'});
    const status = dialog.getByRole('status');
    const video = dialog.locator('#perifa-intro');
    const playCount = () => page.evaluate(() => window.introPlays.length);
    const emitEnded = () => video.evaluate(el => {
      Object.defineProperty(el,'ended',{value:true,configurable:true});
      el.dispatchEvent(new Event('ended'));
      delete el.ended;
    });
    const openPerifa = async () => {
      await page.keyboard.press('Enter');
      assert.ok(await isFocused(close),'A abertura precisa focar Fechar.');
      assert.equal(await skipIntro.count(),1,'A introdução precisa ter um controle acessível para pular.');
      assert.equal(await next.evaluate(el => el.parentElement.inert),true,'Os controles da galeria precisam ficar inertes durante o vídeo.');
      const cdp = await context.newCDPSession(page);
      const {nodes} = await cdp.send('Accessibility.getFullAXTree');
      await cdp.detach();
      assert.ok(!nodes.some(node => !node.ignored && node.role?.value === 'button' && ['Tela anterior','Próxima tela'].includes(node.name?.value)),
        'A árvore nativa do Chromium não deve expor controles inertes.');
    };
    const closePerifa = async () => {
      await page.keyboard.press('Escape');
      assert.equal(await dialog.count(),0);
      assert.ok(await isFocused(trigger),'Esc precisa devolver o foco ao cartão Perifa.');
    };

    await tabTo(page,trigger);
    await openPerifa();
    await page.clock.runFor(450);
    assert.equal(await video.isVisible(),true);
    assert.match(await dialog.ariaSnapshot(),/button "Pular introdução e ver telas"/);
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(skipIntro));
    const skipBox = await skipIntro.boundingBox();
    assert.ok(skipBox && skipBox.y >= 0 && skipBox.y + skipBox.height <= 800,'Pular precisa aparecer na tela.');
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(close));
    await page.keyboard.press('Shift+Tab');
    assert.ok(await isFocused(skipIntro));
    await page.keyboard.press('Enter');
    assert.equal(await skipIntro.count(),0);
    assert.ok(await isFocused(title),'Pular precisa posicionar o foco no título da galeria.');
    assert.equal(await status.textContent(),'Tela 1 de 8: Tela inicial do Perifa Pro');
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(dialog.getByRole('button',{name:'Ampliar tela'})));
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(prev));
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(next));
    await page.keyboard.press('Enter');
    assert.equal(await status.textContent(),'Tela 2 de 8: Agenda do Perifa Pro');
    assert.match(await status.ariaSnapshot(),/Tela 2 de 8: Agenda do Perifa Pro/);
    assert.match(await dialog.ariaSnapshot(),/img "Agenda do Perifa Pro"/);
    await page.clock.runFor(2000);
    assert.equal(await playCount(),0,'Pular antes da reprodução deve cancelar o timer do vídeo.');
    await emitEnded();
    await video.locator('source').evaluate(el => el.dispatchEvent(new Event('error')));
    assert.equal(await status.textContent(),'Tela 2 de 8: Agenda do Perifa Pro');
    assert.ok(await isFocused(next),'Eventos tardios não devem mover o foco.');
    await closePerifa();

    if (width === 1280) {
      // Reject an already pending play() from an earlier opening.
      await openPerifa();
      await page.clock.runFor(1701);
      assert.equal(await playCount(),1);
      await closePerifa();
      await openPerifa();
      await page.evaluate(() => window.introPlays[0].reject(new Error('Teste de reprodução interrompida')));
      assert.equal(await skipIntro.count(),1,'Uma rejeição antiga não deve encerrar a nova introdução.');

      // Preserve natural end and error fallbacks, moving focus off a disappearing skip.
      await page.keyboard.press('Tab');
      assert.ok(await isFocused(skipIntro));
      await emitEnded();
      assert.ok(await isFocused(title));
      assert.equal(await skipIntro.count(),0);
      await closePerifa();

      await openPerifa();
      await page.keyboard.press('Tab');
      assert.ok(await isFocused(skipIntro));
      await video.locator('source').evaluate(el => el.dispatchEvent(new Event('error')));
      assert.ok(await isFocused(title));
      assert.equal(await status.textContent(),'Tela 1 de 8: Tela inicial do Perifa Pro');
      await closePerifa();

      await page.emulateMedia({reducedMotion:'reduce'});
      await page.keyboard.press('Enter');
      assert.equal(await skipIntro.count(),0);
      assert.equal(await video.isVisible(),false);
      assert.equal(await status.textContent(),'Tela 1 de 8: Tela inicial do Perifa Pro');
      await closePerifa();
    }

    console.log(width + ' px: Perifa sem redução de movimento; pular, avançar e fechar com o teclado. Legenda da tela na árvore acessível, sem simular leitura em voz.');
  } finally {
    await context.close();
  }
}

try {
  for (const width of [375, 1280]) await checkPerifa(width);
  for (const width of [375, 1280]) {
    const context = await browser.newContext({viewport:{width,height:800}, reducedMotion:'reduce'});
    const page = await context.newPage();
    await page.goto(new URL('?teclado=inicio',base).href);
    const skip = page.getByRole('link', {name:'Ir para o conteúdo'});
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(skip));
    await skip.evaluate(el => el.ownerDocument.fonts.ready.then(() => true));
    await page.waitForFunction(() => {
      const el = document.querySelector('.skip-link:focus');
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= innerHeight;
    }, null, {timeout:2000});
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
    for (const name of [/dialog "Portal RH/, /button "Fechar apresentação"/, /button "Ampliar tela"/, /button "Tela anterior"/, /button "Próxima tela"/, /img "Demonstração do Portal RH:/]) {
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
    const zoom = dialog.locator('#screen-zoom');
    assert.ok(await isFocused(zoom));
    const before = await dialog.locator('#laptop-display').boundingBox();
    await page.keyboard.press('Enter');
    assert.equal(await zoom.getAttribute('aria-pressed'),'true');
    const after = await dialog.locator('#laptop-display').boundingBox();
    assert.ok(after.width > before.width + 100, 'A ampliação precisa aumentar a área da imagem.');
    if (width === 375) {
      const pane = dialog.locator('.laptop-bezel');
      assert.ok(await pane.evaluate(el=>el.scrollWidth > el.clientWidth));
      await page.keyboard.press('Shift+Tab');
      assert.ok(await isFocused(pane));
    }
    await page.keyboard.press('Escape');
    assert.ok(await isFocused(zoom));
    assert.equal(await zoom.getAttribute('aria-pressed'),'false');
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
    assert.match(landmarks,/img "Cardápio ilustrativo com três fotos de hambúrgueres"/);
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
