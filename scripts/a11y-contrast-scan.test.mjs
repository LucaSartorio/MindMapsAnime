// Regressione della misura di `audit:contrast` su pagine sintetiche (nessun server):
//   node --test scripts/a11y-contrast-scan.test.mjs
// Dimostrano che distinguere coperti / parzialmente visibili / sotto velo NON indebolisce il controllo:
// un testo insufficiente resta insufficiente anche se in parte coperto o sotto un velo, i casi indeterminabili
// restano "da verificare", un testo coperto non è mai contato come conforme.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { launchChromium } from './chromium-launch.mjs';
import { measurePass, resetScan, collectRecords } from './a11y-contrast-scan.mjs';

let browser;
let page;
before(async () => {
  browser = await launchChromium(chromium);
  page = await browser.newPage({ viewport: { width: 800, height: 600 } });
});
after(async () => {
  await browser?.close();
});

const BASE_CSS = '<style>*{margin:0;box-sizing:border-box}body{background:#fff;font:16px/1.5 sans-serif}.t{display:inline-block;padding:4px}</style>';
// Immagine di sfondo scura (sfondo "ignoto" per il calcolo: si campionano i pixel).
// Apici singoli: finisce dentro un attributo `style="..."`.
const DARK_IMG = `url('data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#101418"/></svg>')}')`;

/** Misura la pagina e ritorna il record del testo indicato. */
async function recordOf(html, text) {
  await page.setContent(BASE_CSS + html);
  await resetScan(page);
  await measurePass(page, { scenario: 'fixture', viewport: 'test', focusOnly: false }, PNG);
  const recs = await collectRecords(page);
  const rec = recs.find((r) => r.text === text);
  assert.ok(rec, `nessun record per "${text}": ${JSON.stringify(recs.map((r) => r.text))}`);
  return rec;
}

test('testo interamente coperto da un pannello opaco: "coperto", mai "ok"', async () => {
  const rec = await recordOf(
    '<p class="t" style="color:#111">Testo nascosto</p><div style="position:fixed;left:0;top:0;width:400px;height:100px;background:#fff"></div>',
    'Testo nascosto',
  );
  assert.equal(rec.status, 'coperto');
});

test('testo insufficiente in parte coperto: resta "insufficiente" (porzione visibile misurata)', async () => {
  const rec = await recordOf(
    '<p class="t" style="color:#999;background:#aaa;width:400px">Grigio su grigio parzialmente coperto</p>' +
      '<div style="position:fixed;left:0;top:0;width:200px;height:100px;background:#000"></div>',
    'Grigio su grigio parzialmente coperto',
  );
  assert.equal(rec.partial, true);
  assert.equal(rec.status, 'insufficiente');
});

test('testo chiaro su immagine scura, metà sotto un banner bianco opaco: "ok" sulla porzione visibile', async () => {
  // Prima della correzione la foto dei pixel includeva il banner bianco → falso "insufficiente".
  const rec = await recordOf(
    `<div style="position:absolute;top:40px;left:0;width:600px;height:60px;background-image:${DARK_IMG};background-size:cover">` +
      '<p class="t" style="color:#f4f4f4;width:600px">Titolo della card sopra la copertina</p></div>' +
      '<div style="position:fixed;left:0;top:58px;width:800px;height:200px;background:#fff"></div>',
    'Titolo della card sopra la copertina',
  );
  assert.equal(rec.partial, true);
  assert.equal(rec.status, 'ok', JSON.stringify(rec));
  assert.match(rec.bg, /porzione visibile/);
});

test('bordo del pannello dentro una cella: la foto della porzione visibile non include il pannello', async () => {
  // Il banner bianco inizia poco sotto il centro della prima riga di celle (la griglia è 5×2 sul rettangolo del
  // testo): con celle intere la foto della riga visibile includerebbe il bordo bianco del banner.
  for (const off of [2.5, 3.5]) {
    await page.setContent(
      BASE_CSS +
        `<div style="position:absolute;top:40px;left:0;width:600px;height:60px;background-image:${DARK_IMG};background-size:cover">` +
        '<p class="t" style="color:#f4f4f4;width:600px">Titolo della card sopra la copertina</p></div>' +
        '<div id="banner" style="position:fixed;left:0;width:800px;height:200px;background:#fff;top:600px"></div>',
    );
    await page.evaluate((f) => {
      const n = document.querySelector('p').firstChild;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      const r = rg.getClientRects()[0];
      // Centro della prima riga di celle (¼ dell'altezza) + `off` px: la riga resta "visibile" ma il banner ne
      // occupa la parte bassa.
      document.querySelector('#banner').style.top = `${r.top + r.height * 0.25 + f}px`;
    }, off);
    await resetScan(page);
    await measurePass(page, { scenario: 'fixture', viewport: 'test', focusOnly: false }, PNG);
    const rec = (await collectRecords(page)).find((x) => x.text === 'Titolo della card sopra la copertina');
    assert.equal(rec.partial, true, JSON.stringify(rec));
    assert.equal(rec.status, 'ok', `${off}: ${JSON.stringify(rec)}`);
  }
});

test('bordo del pannello dentro una cella, sopra / a sinistra / a destra: la foto non include il pannello', async () => {
  // Stessa verifica del caso precedente sugli altri tre lati della ricerca del bordo. Il banner lascia visibile il
  // centro della cella adiacente ma ne copre una parte (griglia 5×2: centri delle colonne al 10/30/50/70/90 %,
  // delle righe al 25/75 %).
  const place = {
    top: (r, f) => ({ left: '0px', width: '800px', top: '0px', height: `${r.top + r.height * 0.75 - f}px` }),
    left: (r, f) => ({ top: '0px', height: '600px', left: '0px', width: `${r.left + r.width * 0.3 - f}px` }),
    right: (r, f) => ({ top: '0px', height: '600px', left: `${r.left + r.width * 0.7 + f}px`, width: '800px' }),
  };
  for (const side of Object.keys(place)) {
    for (const off of [2.5, 3.5]) {
      await page.setContent(
        BASE_CSS +
          `<div style="position:absolute;top:40px;left:0;width:600px;height:60px;background-image:${DARK_IMG};background-size:cover">` +
          '<p class="t" style="color:#f4f4f4;width:600px">Titolo della card sopra la copertina</p></div>' +
          '<div id="banner" style="position:fixed;background:#fff;left:0;top:600px;width:10px;height:10px"></div>',
      );
      await page.evaluate(
        ([fn, f]) => {
          const rg = document.createRange();
          rg.selectNodeContents(document.querySelector('p').firstChild);
          const r = rg.getClientRects()[0];
          Object.assign(document.querySelector('#banner').style, new Function('r', 'f', `return (${fn})(r, f)`)(r, f));
        },
        [place[side].toString(), off],
      );
      await resetScan(page);
      await measurePass(page, { scenario: 'fixture', viewport: 'test', focusOnly: false }, PNG);
      const rec = (await collectRecords(page)).find((x) => x.text === 'Titolo della card sopra la copertina');
      assert.equal(rec.partial, true, `${side} ${off}: ${JSON.stringify(rec)}`);
      assert.equal(rec.status, 'ok', `${side} ${off}: ${JSON.stringify(rec)}`);
    }
  }
});

test('testo ritagliato dal contenitore di scroll: misurata la parte visibile, insufficiente resta tale', async () => {
  const rec = await recordOf(
    '<div style="height:30px;overflow:hidden;background:#ccc"><div style="height:18px"></div><p style="color:#bbb;font-size:20px">Tagliato in basso</p></div>',
    'Tagliato in basso',
  );
  assert.equal(rec.partial, true);
  assert.equal(rec.status, 'insufficiente');
});

test('velo semitrasparente sopra il testo: contrasto composto con il velo', async () => {
  // Bianco su nero = 21:1 senza velo; un velo bianco all'85 % lo porta sotto 4,5:1.
  const veiled = await recordOf(
    '<p class="t" style="color:#fff;background:#000">Sotto un velo chiaro</p>' +
      '<div style="position:fixed;inset:0;background:rgba(255,255,255,.85)"></div>',
    'Sotto un velo chiaro',
  );
  assert.ok(veiled.overlay);
  assert.equal(veiled.status, 'insufficiente', JSON.stringify(veiled));
  // Velo leggero: il testo resta leggibile.
  const light = await recordOf(
    '<p class="t" style="color:#fff;background:#000">Sotto un velo leggero</p>' +
      '<div style="position:fixed;inset:0;background:rgba(0,0,0,.2)"></div>',
    'Sotto un velo leggero',
  );
  assert.ok(light.overlay);
  assert.equal(light.status, 'ok');
});

test('pannello con sfocatura sopra il testo: coperto (non leggibile come testo)', async () => {
  const rec = await recordOf(
    '<p class="t" style="color:#000">Dietro il vetro</p>' +
      '<div style="position:fixed;inset:0;background:rgba(255,255,255,.3);backdrop-filter:blur(8px)"></div>',
    'Dietro il vetro',
  );
  assert.equal(rec.status, 'coperto');
});

test('pannello quasi opaco (α 0,9) sopra il testo: coperto; velo al 75 %: misurato', async () => {
  const panel = await recordOf(
    '<p class="t" style="color:#eee;background:#111">Sotto il pannello</p>' +
      '<div style="position:fixed;left:0;top:0;width:300px;height:60px;background:rgba(17,18,22,.9)"></div>',
    'Sotto il pannello',
  );
  assert.equal(panel.status, 'coperto');
  const veil = await recordOf(
    '<p class="t" style="color:#eee;background:#111">Sotto lo scrim</p>' +
      '<div style="position:fixed;inset:0;background:rgba(0,0,0,.75)"></div>',
    'Sotto lo scrim',
  );
  assert.ok(veil.overlay);
  assert.equal(veil.status, 'insufficiente', JSON.stringify(veil));
});

test('velo su una sola parte del testo: misurato il caso peggiore, ovunque cada il centro', async () => {
  // Il testo è largo ~400 px: il velo ne copre il primo terzo oppure gli ultimi due terzi.
  for (const side of ['left:0;width:150px', 'left:250px;width:500px']) {
    const rec = await recordOf(
      '<p class="t" style="color:#fff;background:#000;width:700px">Velo su metà del testo, una frase lunga abbastanza</p>' +
        `<div style="position:fixed;top:0;${side};height:100px;background:rgba(255,255,255,.85)"></div>`,
      'Velo su metà del testo, una frase lunga abbastanza',
    );
    assert.match(rec.overlay ?? '', /su parte del testo/, JSON.stringify(rec));
    assert.equal(rec.status, 'insufficiente', `${side}: ${JSON.stringify(rec)}`);
  }
});

test('pannello e velo con pointer-events:none sono visti dalla misura', async () => {
  const panel = await recordOf(
    '<p class="t" style="color:#111;background:#fff">Sotto un pannello pe-none</p>' +
      '<div style="position:fixed;inset:0;background:#fff;pointer-events:none"></div>',
    'Sotto un pannello pe-none',
  );
  assert.equal(panel.status, 'coperto');
  const veil = await recordOf(
    '<p class="t" style="color:#fff;background:#000">Sotto un velo pe-none</p>' +
      '<div style="position:fixed;inset:0;background:rgba(255,255,255,.85);pointer-events:none"></div>',
    'Sotto un velo pe-none',
  );
  assert.ok(veil.overlay);
  assert.equal(veil.status, 'insufficiente');
});

test('antenato inline con overflow: non ritaglia, il testo è misurato per intero', async () => {
  const rec = await recordOf('<span style="overflow:hidden"><span style="color:#777;background:#888">Inline overflow</span></span>', 'Inline overflow');
  assert.equal(rec.status, 'insufficiente');
  assert.equal(rec.partial, undefined);
});

test('contrasto realmente insufficiente: "insufficiente"', async () => {
  const rec = await recordOf('<p class="t" style="color:#777;background:#888">Poco contrasto</p>', 'Poco contrasto');
  assert.equal(rec.status, 'insufficiente');
  assert.ok(rec.ratio < 4.5);
});

test('immagine sotto il testo e velo sopra: "da verificare", mai "ok"', async () => {
  // Bianco sotto un velo bianco al 40 %: su un'immagine nera passerebbe, su una bianca no → indeterminabile.
  const rec = await recordOf(
    `<div style="background-image:${DARK_IMG};padding:8px"><p class="t" style="color:#fff">Indeterminabile</p></div>` +
      '<div style="position:fixed;inset:0;background:rgba(255,255,255,.4)"></div>',
    'Indeterminabile',
  );
  assert.equal(rec.status, 'da verificare');
});

test('testo SVG con alone: "da verificare"', async () => {
  const rec = await recordOf(
    '<svg width="300" height="60"><text x="10" y="40" fill="#777" stroke="#fff" stroke-width="3" font-size="20">Etichetta mappa</text></svg>',
    'Etichetta mappa',
  );
  assert.equal(rec.status, 'da verificare');
});

test('coperto in un passaggio e visibile dopo lo scroll: misurato, non "coperto"', async () => {
  await page.setContent(
    BASE_CSS +
      '<div id="s" style="height:600px;overflow:auto"><div style="height:560px"></div><p class="t" style="color:#111">Dopo lo scroll</p><div style="height:600px"></div></div>' +
      '<div style="position:fixed;left:0;right:0;bottom:0;height:100px;background:#fff"></div>',
  );
  await resetScan(page);
  const opts = { scenario: 'fixture', viewport: 'test', focusOnly: false };
  await measurePass(page, opts, PNG);
  await page.evaluate(() => { document.querySelector('#s').scrollTop = 300; });
  await measurePass(page, opts, PNG);
  const rec = (await collectRecords(page)).find((r) => r.text === 'Dopo lo scroll');
  assert.equal(rec.status, 'ok');
});
