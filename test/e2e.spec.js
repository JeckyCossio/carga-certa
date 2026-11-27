const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ART = '/opt/cursor/artifacts';

async function offline(page, context) {
  await page.goto('/index.html');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#rede')).toHaveText('OFFLINE');
}

test('fluxo offline: código, SMS, plausibilidade, manifesto e recibo', async ({ page, context }, info) => {
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await offline(page, context);
  const pasta = path.join(ART, info.project.name);
  fs.mkdirSync(pasta, { recursive: true });

  await page.screenshot({ path: path.join(pasta, 'abrigo.png'), fullPage: true });
  await page.click('#gerar');
  const cod = (await page.textContent('#codRel')).trim();
  await expect(page.locator('#dita')).toContainText('controle ' + cod.slice(-2).split('').join(' '));
  const esperado = await page.evaluate(() => CC.codificarRelato(CENARIO.novoRelatoC));
  expect(cod).toBe(esperado);
  const href = await page.getAttribute('#sms', 'href');
  expect(href.startsWith('sms:')).toBe(true);
  expect(decodeURIComponent(href)).toContain(cod);

  await page.click('#mostrarQR');
  const qr = await page.evaluate(() => {
    const s = document.querySelector('#qrTela svg').getBoundingClientRect();
    return { w: s.width, vw: innerWidth, vh: innerHeight, mod: +document.getElementById('qrTela').dataset.modulos, txt: document.getElementById('qrTela').dataset.texto };
  });
  expect(qr.mod).toBe(25);
  expect(qr.txt).toBe(cod.replace(/-/g, ''));
  expect(qr.w).toBeGreaterThan(0.7 * Math.min(qr.vw, qr.vh));
  await page.screenshot({ path: path.join(pasta, 'qr.png') });
  await page.click('#tela');

  await page.click('#abaCentral');
  await expect(page.locator('#cards article[data-id="A"] .nec')).toContainText('estoque cobre as 24 h');
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('190 L');
  await page.screenshot({ path: path.join(pasta, 'central.png'), fullPage: true });

  const compacto = cod.replace(/-/g, '');
  expect(compacto.length).toBe(30);
  await expect(page.locator('.lead')).toContainText('30 símbolos');
  await expect(page.locator('.lead')).toContainText('dois caracteres de eco');
  await expect(page.locator('.ficha')).toHaveText('cenário fictício');

  await page.fill('#cIn', compacto + '0');
  await page.click('#receber');
  await expect(page.locator('#cMsg')).toContainText('Recusado: controle não confere');
  await expect(page.locator('#gate')).toBeHidden();

  await page.fill('#cIn', cod.replace('A60', 'A600'));
  await page.click('#receber');
  await expect(page.locator('#cMsg')).toContainText('Recusado');

  await page.fill('#smsIn', 'Carga Certa, do abrigo: ' + cod + '. Pode seguir.');
  await page.click('#smsExtrair');
  await expect(page.locator('#gate')).toBeVisible();
  await expect(page.locator('#gateLista')).toContainText('Água');
  await expect(page.locator('#gateLista')).toContainText('Refeições');
  await page.fill('#cIn', compacto + '0');
  await page.click('#receber');
  await expect(page.locator('#gate')).toBeHidden();
  await expect(page.locator('#cMsg')).toContainText('Recusado: controle não confere, peça para repetir');
  await page.fill('#smsIn', 'Carga Certa, do abrigo: ' + cod + '. Pode seguir.');
  await page.click('#smsExtrair');
  await expect(page.locator('#gate')).toBeVisible();
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('190 L');
  await page.click('#confirmo');
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('300 L');
  await expect(page.locator('#manDepois tr[data-id="B"] .leva')).toHaveText('300 L');
  await expect(page.locator('#manDepois tr[data-id="D"] .leva')).toHaveText('100 L');
  await expect(page.locator('#cards article[data-id="C"] .nec')).toContainText('332 L');
  await expect(page.locator('#cards article[data-id="C"] .nec')).toContainText('429 L');
  await expect(page.locator('#cards article[data-id="C"]')).toContainText('60 L');
  await page.screenshot({ path: path.join(pasta, 'manifesto.png'), fullPage: true });

  await page.locator('details').filter({ hasText: 'Detalhes / parâmetros' }).locator('summary').click();
  await page.selectOption('#pAgua', '15');
  await expect(page.locator('#manDepois tr[data-id="B"] .leva')).toHaveText('300 L');
  await expect(page.locator('#manDepois tr[data-id="D"] .leva')).toHaveText('250 L');
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('150 L');
  await expect(page.locator('#manDepois tr[data-id="A"] .leva')).toHaveText('0 L');
  await expect(page.locator('#cards article[data-id="B"]')).toContainText('0,0–0,0');
  await expect(page.locator('#cards article[data-id="D"]')).toContainText('0,0–0,0');
  await expect(page.locator('#cards article[data-id="C"]')).toContainText('0,6–1,3');
  await expect(page.locator('#cards article[data-id="A"]')).toContainText('2,8–3,8');
  await page.selectOption('#pAgua', '3');
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('300 L');

  await page.click('#visto');
  const vis = (await page.textContent('#codVis')).trim();
  const visOk = await page.evaluate(eco => CC.codificarVisto({ abrigo: 'C', n: 17, eco, A: 300, hora: 22, min: 15, M: 2 }), cod.slice(-2));
  expect(vis).toBe(visOk);
  await page.screenshot({ path: path.join(pasta, 'recibo.png'), fullPage: false });

  await page.click('#abaAbrigo');
  await page.fill('#vIn', vis);
  await page.click('#conferir');
  await expect(page.locator('#vMsg')).toContainText('Recibo conferido');
  await expect(page.locator('#vMsg')).toContainText('eco');

  const spell = await page.locator('#cIn, #vIn, #smsIn').evaluateAll(els => els.map(el => el.getAttribute('spellcheck') === 'false' && el.getAttribute('autocomplete') === 'off' && el.getAttribute('autocorrect') === 'off'));
  expect(spell).toEqual([true, true, true]);
  expect(erros).toEqual([]);
});

test('roteiro da demo, só com o que a tela gera', async ({ page, context }) => {
  await offline(page, context);
  await expect(page.locator('.lead')).toContainText('código de 30 símbolos');
  await expect(page.locator('.lead')).toContainText('recibo curto; dois caracteres de eco conferem o relato');
  await expect(page.locator('#fAb')).toHaveValue('C');
  await expect(page.locator('#fN')).toHaveValue('17');
  await expect(page.locator('#fP')).toHaveValue('120');
  await expect(page.locator('#fA')).toHaveValue('60');
  await expect(page.locator('#fT')).toHaveValue('21:45');
  await page.click('#gerar');
  await expect(page.locator('#dita')).toContainText('QR com 30 símbolos');
  await expect(page.locator('#dita')).toContainText('controle M 4');
  const href = await page.getAttribute('#sms', 'href');
  const body = decodeURIComponent(href.split(/[?&]body=/)[1]);
  expect(body.startsWith('Carga Certa ')).toBe(true);

  await page.click('#abaCentral');
  await expect(page.locator('.ficha')).toHaveText('cenário fictício');
  await expect(page.locator('#pAgua')).toHaveValue('3');
  await expect(page.locator('#cards article[data-id="C"]')).toContainText('30,0');
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('190 L');
  await expect(page.locator('body')).toContainText('Faixa pessimista');
  await expect(page.locator('body')).toContainText('Eco: 2 caracteres');

  await page.fill('#smsIn', body);
  await page.click('#smsExtrair');
  await expect(page.locator('#gate')).toBeVisible();
  await expect(page.locator('#gateLista')).toContainText('Água');
  await expect(page.locator('#gateLista')).toContainText('Refeições');
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('190 L');
  await page.click('#confirmo');
  await expect(page.locator('#cMsg')).toContainText('Entrou no manifesto');
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('300 L');
  await expect(page.locator('#manDepois tr[data-id="B"] .leva')).toHaveText('300 L');
  await expect(page.locator('#manDepois tr[data-id="D"] .leva')).toHaveText('100 L');
  await expect(page.locator('#manDepois tr[data-id="A"] .leva')).toHaveText('0 L');
  await expect(page.locator('#cards article[data-id="C"]')).toContainText('332 L');
  await expect(page.locator('#cards article[data-id="C"]')).toContainText('429 L');
  await expect(page.locator('#cards article[data-id="C"]')).toContainText('60 L');

  await page.locator('details').filter({ hasText: 'Detalhes / parâmetros' }).locator('summary').click();
  await page.selectOption('#pAgua', '15');
  await expect(page.locator('#cards article[data-id="B"]')).toContainText('0,0–0,0');
  await expect(page.locator('#cards article[data-id="D"]')).toContainText('0,0–0,0');
  await expect(page.locator('#cards article[data-id="C"]')).toContainText('0,6–1,3');
  await expect(page.locator('#cards article[data-id="A"]')).toContainText('2,8–3,8');
  await expect(page.locator('#manDepois tr[data-id="B"] .leva')).toHaveText('300 L');
  await expect(page.locator('#manDepois tr[data-id="D"] .leva')).toHaveText('250 L');
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('150 L');
  await expect(page.locator('#manDepois tr[data-id="A"] .leva')).toHaveText('0 L');
  await page.selectOption('#pAgua', '3');
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('300 L');
  await page.fill('#sai', '22:15');
  await page.fill('#vM', '2');
  await page.click('#visto');
  await expect(page.locator('#codVis')).toContainText('A300');

  const vis = (await page.textContent('#codVis')).trim();
  await page.click('#abaAbrigo');
  await page.fill('#vIn', vis);
  await page.click('#conferir');
  await expect(page.locator('#vMsg')).toContainText('Recibo conferido');
  await expect(page.locator('#vMsg')).toContainText('2 caracteres de eco');
});

test('horário no futuro não entra no manifesto', async ({ page, context }) => {
  await offline(page, context);
  await page.fill('#fT', '21:50');
  await page.click('#gerar');
  const href = await page.getAttribute('#sms', 'href');
  const body = decodeURIComponent(href.split(/[?&]body=/)[1]);
  await page.click('#abaCentral');
  await page.fill('#smsIn', body);
  await page.click('#smsExtrair');
  await expect(page.locator('#cMsg')).toHaveText('Recusado: horário no futuro: confira o relógio');
  await expect(page.locator('#cMsg')).not.toContainText('Entrou no manifesto');
  await expect(page.locator('#gate')).toBeHidden();
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('190 L');
});

test('sem rolagem horizontal em larguras de celular', async ({ page }) => {
  await page.goto('/index.html');
  for (const w of [375, 390, 430, 440]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const aba of ['#abaAbrigo', '#abaCentral']) {
      await page.click(aba);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra, `${aba} ${w}px`).toBe(0);
    }
  }
});
