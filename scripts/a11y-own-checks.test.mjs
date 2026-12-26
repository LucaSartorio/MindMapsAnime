// Regressione dei controlli UX-02 di `audit:a11y` su pagine sintetiche (nessun server):
//   node --test scripts/a11y-own-checks.test.mjs
// Garantiscono che la correzione dei falsi positivi NON indebolisca il controllo: un link tagliato dalla finestra o
// da un contenitore di scroll non è "coperto", un link sotto un overlay reale lo è sempre.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { launchChromium } from './chromium-launch.mjs';
import { ownChecks, focusedControlProblems, footerEndProblems } from './a11y-own-checks.mjs';

let browser;
let page;
before(async () => {
  browser = await launchChromium(chromium);
  page = await browser.newPage({ viewport: { width: 800, height: 600 } });
});
after(async () => {
  await browser?.close();
});

const STYLE = '<style>*{box-sizing:border-box;margin:0}a{display:inline-block;height:40px;line-height:40px;padding:0 8px;background:#eee}</style>';
const footerFindings = async (html) => {
  await page.setContent(STYLE + html);
  return (await page.evaluate(ownChecks)).filter((v) => v.id === 'ux02-footer-obscured');
};

test('link tagliato dal bordo inferiore della finestra: nessun falso positivo', async () => {
  // Il centro geometrico del link (y = 610) è fuori dalla finestra di 600 px.
  const f = await footerFindings('<div style="height:590px"></div><footer><a href="/x">Privacy</a></footer>');
  assert.deepEqual(f, []);
});

test('link tagliato da un contenitore di scroll: nessun falso positivo', async () => {
  // Il contenitore ritaglia a 300 px; sotto c'è un altro elemento DENTRO la finestra: campionare il centro del
  // rettangolo intero (anche limitato alla sola finestra) colpirebbe quell'elemento.
  const f = await footerFindings(
    '<div style="height:300px;overflow:auto"><div style="height:280px"></div><footer><a href="/x">Privacy</a></footer></div>' +
      '<div style="height:300px;background:#ccc">altro</div>',
  );
  assert.deepEqual(f, []);
});

test('link interamente fuori vista nel contenitore di scroll: non valutato', async () => {
  const f = await footerFindings('<div style="height:300px;overflow:auto"><div style="height:900px"></div><footer><a href="/x">Privacy</a></footer></div>');
  assert.deepEqual(f, []);
});

test('link interamente visibile coperto da un overlay fisso: segnalato', async () => {
  const f = await footerFindings(
    '<footer style="padding-top:100px"><a href="/x">Privacy</a></footer>' +
      '<div style="position:fixed;left:0;right:0;top:80px;height:80px;background:#333"></div>',
  );
  assert.equal(f.length, 1);
  assert.equal(f[0].n, 1);
});

test('link parzialmente visibile la cui parte visibile è coperta: segnalato', async () => {
  // Link a cavallo del bordo della finestra; la barra fissa copre la parte visibile (come una bottom bar).
  const f = await footerFindings(
    '<div style="height:575px"></div><footer><a href="/x">Privacy</a></footer>' +
      '<nav style="position:fixed;left:0;right:0;bottom:0;height:60px;background:#333"></nav>',
  );
  assert.equal(f.length, 1);
});

test('link nel contenitore di scroll coperto da una barra fissa: segnalato', async () => {
  const f = await footerFindings(
    '<div style="height:600px;overflow:auto"><div style="height:520px"></div><footer><a href="/x">Privacy</a></footer><div style="height:400px"></div></div>' +
      '<nav style="position:fixed;left:0;right:0;bottom:0;height:60px;background:#333"></nav>',
  );
  assert.equal(f.length, 1);
});

test('link coperto solo nella fascia alta da una barra: segnalato', async () => {
  const f = await footerFindings(
    '<footer style="padding-top:100px"><a href="/x">Privacy</a></footer>' +
      '<div style="position:fixed;left:0;right:0;top:0;height:112px;background:#333"></div>',
  );
  assert.equal(f.length, 1);
});

test('antenato inline con overflow (non ritaglia): il link coperto resta segnalato', async () => {
  const f = await footerFindings(
    '<footer style="padding-top:100px"><span style="overflow:hidden"><a href="/x">Privacy</a></span></footer>' +
      '<div style="position:fixed;left:0;right:0;top:80px;height:80px;background:#333"></div>',
  );
  assert.equal(f.length, 1);
});

test('con un dialog aperto il controllo del footer non si applica (overlay atteso)', async () => {
  const f = await footerFindings(
    '<footer style="padding-top:100px"><a href="/x">Privacy</a></footer>' +
      '<div role="dialog" style="position:fixed;inset:0;background:#333"></div>',
  );
  assert.deepEqual(f, []);
});

test('focus: controllo finito sotto una barra fissa è segnalato, con spazio riservato no', async () => {
  // Il contenuto finisce subito dopo il link: lo scroll al focus non può portarlo sopra la barra (60 px) se il
  // footer non riserva lo spazio (come `max-md:pb-*` del footer reale).
  const html = (pb) =>
    STYLE +
    `<div style="height:600px;overflow:auto"><div style="height:2000px"></div><footer style="padding-bottom:${pb}px"><a id="l" href="/x">Privacy</a></footer></div>` +
    '<nav style="position:fixed;left:0;right:0;bottom:0;height:60px;background:#333"></nav>';
  await page.setContent(html(0));
  await page.focus('#l');
  const bad = await page.evaluate(focusedControlProblems);
  assert.ok(bad.some((p) => p.startsWith('coperto')), bad.join('; '));
  await page.setContent(html(70));
  await page.focus('#l');
  assert.deepEqual(await page.evaluate(focusedControlProblems), []);
});

test('focus: controllo tagliato dal contenitore di scroll è segnalato', async () => {
  await page.setContent(
    STYLE + '<div id="s" style="height:300px;overflow:hidden"><div style="height:280px"></div><footer><a id="l" href="/x">Privacy</a></footer></div>',
  );
  await page.evaluate(() => { document.querySelector('#s').scrollTop = 0; document.querySelector('#l').focus({ preventScroll: true }); });
  assert.ok((await page.evaluate(focusedControlProblems)).some((p) => p.startsWith('non interamente visibile')));
});

test('focus: controllo senza nome accessibile è segnalato', async () => {
  await page.setContent(STYLE + '<footer><a id="l" href="/x"></a></footer>');
  await page.focus('#l');
  assert.ok((await page.evaluate(focusedControlProblems)).includes('senza nome accessibile'));
});

test('fine scroll: footer sotto la bottom bar senza spazio riservato è segnalato, con padding no', async () => {
  const html = (pb) =>
    STYLE +
    `<div id="app-scroll" style="height:600px;overflow:auto"><div style="height:1500px"></div><footer style="padding-bottom:${pb}px"><a href="/x">Privacy</a></footer></div>` +
    '<nav style="position:fixed;left:0;right:0;bottom:0;height:60px;background:#333"></nav>';
  const end = async () => page.evaluate(() => { const s = document.querySelector('#app-scroll'); s.scrollTop = s.scrollHeight; });
  await page.setContent(html(0));
  await end();
  assert.ok((await page.evaluate(footerEndProblems)).length > 0);
  await page.setContent(html(60));
  await end();
  assert.deepEqual(await page.evaluate(footerEndProblems), []);
});
