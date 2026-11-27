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
  await expect(page.locator('#manDepois tr[data-id="C"] .leva')).toHaveText('190 L');
  await page.screenshot({ path: path.join(pasta, 'central.png'), fullPage: true });

  await page.fill('#cIn', cod.replace('A60', 'A600'));
  await page.click('#receber');
  await expect(page.locator('#cMsg')).toContainText('Recusado');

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
  await page.screenshot({ path: path.join(pasta, 'manifesto.png'), fullPage: true });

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
