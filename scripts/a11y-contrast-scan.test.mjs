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

// Fasce di bordo: un pannello o un velo che copre il testo dal bordo fino a meno della prima fila (o colonna) di
// centri della griglia 5×2 (righe al 25/75 %, colonne al 10/30/50/70/90 %) non tocca nessun centro. Prima della sonda
// sui bordi la griglia lo ignorava: i pixel del pannello entravano nella foto, il velo non entrava nel caso peggiore.
// `band(side, r, cover)` è il rettangolo del pannello: dal bordo `side` del testo fino a `cover` px prima della prima
// fila/colonna di centri.
const band = {
  top: (r, g) => ({ left: '0px', width: '800px', top: '0px', height: `${r.top + r.height * 0.25 - g}px` }),
  bottom: (r, g) => ({ left: '0px', width: '800px', top: `${r.bottom - r.height * 0.25 + g}px`, height: '600px' }),
  left: (r, g) => ({ top: '0px', height: '600px', left: '0px', width: `${r.left + r.width * 0.1 - g}px` }),
  right: (r, g) => ({ top: '0px', height: '600px', left: `${r.right - r.width * 0.1 + g}px`, width: '800px' }),
};

/** Pagina con il testo `text` dentro `inner` e un pannello `#p` (stile `panelCss`) posato sulla fascia `side`. */
async function bandRecord(inner, text, side, panelCss, gap = 2) {
  await page.setContent(BASE_CSS + inner + `<div id="p" style="position:fixed;${panelCss};left:0;top:600px;width:10px;height:10px"></div>`);
  await page.evaluate(
    ([fn, g]) => {
      const n = [...document.querySelectorAll('p')].find((p) => p.dataset.t === '1').firstChild;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      const r = rg.getClientRects()[0];
      Object.assign(document.querySelector('#p').style, new Function('r', 'g', `return (${fn})(r, g)`)(r, g));
    },
    [band[side].toString(), gap],
  );
  await resetScan(page);
  await measurePass(page, { scenario: 'fixture', viewport: 'test', focusOnly: false }, PNG);
  const rec = (await collectRecords(page)).find((x) => x.text === text);
  assert.ok(rec, `${side}: nessun record`);
  return rec;
}

const ON_IMAGE = (color, text) =>
  `<div style="position:absolute;top:40px;left:0;width:600px;height:60px;background-image:${DARK_IMG};background-size:cover">` +
  `<p class="t" data-t="1" style="color:${color};width:600px;font-size:20px">${text}</p></div>`;

test('fascia di bordo sotto un pannello opaco, sui quattro lati: misurata solo la porzione visibile', async () => {
  // Testo chiaro su immagine scura (≈ 16:1). Con i pixel del pannello bianco nella foto risultava "insufficiente".
  for (const side of Object.keys(band)) {
    for (const panel of ['background:#fff', 'background:rgba(255,255,255,.95)']) {
      const rec = await bandRecord(ON_IMAGE('#f4f4f4', 'Titolo sopra la copertina'), 'Titolo sopra la copertina', side, panel);
      assert.equal(rec.partial, true, `${side} ${panel}: ${JSON.stringify(rec)}`);
      assert.equal(rec.status, 'ok', `${side} ${panel}: ${JSON.stringify(rec)}`);
      assert.match(rec.bg, /porzione visibile/, `${side} ${panel}`);
    }
  }
});

test('fascia di bordo coperta, contrasto realmente insufficiente: resta "insufficiente" sui quattro lati', async () => {
  for (const side of Object.keys(band)) {
    // Sfondo noto (colore pieno): il calcolo non dipende dai pixel.
    const solid = await bandRecord('<p class="t" data-t="1" style="color:#777;background:#888;width:600px;margin-top:40px">Grigio su grigio</p>', 'Grigio su grigio', side, 'background:#000');
    assert.equal(solid.partial, true, `${side}: ${JSON.stringify(solid)}`);
    assert.equal(solid.status, 'insufficiente', `${side}: ${JSON.stringify(solid)}`);
    // Sfondo ignoto (immagine scura) campionato dai pixel: testo scuro, il pannello bianco non lo "salva".
    const img = await bandRecord(ON_IMAGE('#333', 'Scuro su scuro'), 'Scuro su scuro', side, 'background:#fff');
    assert.equal(img.partial, true, `${side}: ${JSON.stringify(img)}`);
    assert.equal(img.status, 'insufficiente', `${side}: ${JSON.stringify(img)}`);
  }
});

test('velo traslucido solo sulla fascia di bordo: entra nel caso peggiore, sui quattro lati', async () => {
  // Bianco su #101418 (≈ 18:1) ma un velo bianco all'85 % copre la fascia: lì il testo è quasi invisibile.
  // Il velo entra sempre fra le configurazioni misurate; l'esito segue poi la regola esistente dei pixel reali
  // (10° percentile): la fascia alta/bassa (≈ 20 % dell'area) decide, quella laterale (< 10 % per costruzione)
  // resta sotto la tolleranza ma il pixel peggiore la registra.
  for (const side of Object.keys(band)) {
    const rec = await bandRecord('<p class="t" data-t="1" style="color:#fff;background:#101418;width:600px;margin-top:40px">Sotto il velo</p>', 'Sotto il velo', side, 'background:rgba(255,255,255,.85)');
    assert.match(rec.overlay ?? '', /α0\.85/, `${side}: ${JSON.stringify(rec)}`);
    assert.ok(rec.sampledMin < 4.5, `${side}: ${JSON.stringify(rec)}`);
    if (side === 'top' || side === 'bottom') assert.equal(rec.status, 'insufficiente', `${side}: ${JSON.stringify(rec)}`);
  }
  // Un velo leggero sulla fascia (nero al 20 % su testo nero su bianco) non rende insufficiente un testo conforme.
  for (const side of Object.keys(band)) {
    const rec = await bandRecord('<p class="t" data-t="1" style="color:#111;background:#fff;width:600px;margin-top:40px">Velo leggero</p>', 'Velo leggero', side, 'background:rgba(0,0,0,.2)');
    assert.equal(rec.status, 'ok', `${side}: ${JSON.stringify(rec)}`);
  }
});

test('bordo coperto e centro della porzione coperto (porzione non determinabile): "da verificare", mai "ok"', async () => {
  // Due pannelli: fascia alta (sotto il 25 %) e fascia centrale (45-55 %). I centri della griglia (25/75 %) restano
  // liberi, ma il bordo alto non si può risolvere partendo dal centro della porzione.
  await page.setContent(
    BASE_CSS + ON_IMAGE('#f4f4f4', 'Frammentato') +
      '<div id="a" style="position:fixed;background:#fff;left:0;width:800px"></div><div id="b" style="position:fixed;background:#fff;left:0;width:800px"></div>',
  );
  await page.evaluate(() => {
    const rg = document.createRange();
    rg.selectNodeContents(document.querySelector('p').firstChild);
    const r = rg.getClientRects()[0];
    Object.assign(document.querySelector('#a').style, { top: '0px', height: `${r.top + r.height * 0.25 - 2}px` });
    Object.assign(document.querySelector('#b').style, { top: `${r.top + r.height * 0.45}px`, height: `${r.height * 0.1}px` });
  });
  await resetScan(page);
  await measurePass(page, { scenario: 'fixture', viewport: 'test', focusOnly: false }, PNG);
  const rec = (await collectRecords(page)).find((x) => x.text === 'Frammentato');
  assert.equal(rec.status, 'da verificare', JSON.stringify(rec));
});

test('icona stretta sopra l\'etichetta, dal bordo fin oltre il centro, su una sola colonna: misurata come oggi, non "da verificare"', async () => {
  // Una sola sonda del bordo alto è coperta fino al centro: è un occlusore che attraversa il testo, non una fascia.
  // L'esito resta quello del caso senza icona (sfondo pieno noto, contrasto alto).
  await page.setContent(
    BASE_CSS + '<p class="t" style="color:#fff;background:#101418;width:600px;margin-top:40px">Etichetta con icona</p>' +
      '<div id="i" style="position:fixed;background:#fff;width:8px"></div>',
  );
  await page.evaluate(() => {
    const rg = document.createRange();
    rg.selectNodeContents(document.querySelector('p').firstChild);
    const r = rg.getClientRects()[0];
    // Fra il centro della 4ª e della 5ª colonna (70 % e 90 %), dal bordo alto fino al 70 % dell'altezza.
    Object.assign(document.querySelector('#i').style, { left: `${r.left + r.width * 0.8}px`, top: '0px', height: `${r.top + r.height * 0.7}px` });
  });
  await resetScan(page);
  await measurePass(page, { scenario: 'fixture', viewport: 'test', focusOnly: false }, PNG);
  const rec = (await collectRecords(page)).find((x) => x.text === 'Etichetta con icona');
  assert.equal(rec.status, 'ok', JSON.stringify(rec));
});

test('fascia coperta su metà del lato alto: le colonne visibili restano misurate (problema reale a destra rilevato)', async () => {
  // Testo chiaro; sotto la metà sinistra del testo un'immagine scura, sotto la metà destra un'immagine chiara (lì il
  // contrasto è insufficiente). Il pannello copre la fascia alta (sotto la prima fila di centri) solo sulla metà
  // sinistra. La porzione misurata perde la fascia, non le colonne di destra: il problema reale resta
  // "insufficiente". Con la metà destra scura lo stesso testo è "ok".
  const LIGHT_IMG = `url('data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#e8e8e8"/></svg>')}')`;
  for (const [right, expected] of [[LIGHT_IMG, 'insufficiente'], [DARK_IMG, 'ok']]) {
    await page.setContent(
      BASE_CSS +
        `<div id="bg" style="position:absolute;top:40px;left:0;width:600px;height:60px;background-image:${DARK_IMG},${right};background-repeat:no-repeat">` +
        '<p class="t" style="color:#f4f4f4;font-size:20px">Metà lato coperto</p></div>' +
        '<div id="p" style="position:fixed;background:#fff;left:0;top:0"></div>',
    );
    await page.evaluate(() => {
      const rg = document.createRange();
      rg.selectNodeContents(document.querySelector('p').firstChild);
      const r = rg.getClientRects()[0];
      const mid = r.left + r.width / 2;
      document.querySelector('#bg').style.backgroundSize = `${mid}px 60px, 600px 60px`;
      Object.assign(document.querySelector('#p').style, { width: `${mid}px`, height: `${r.top + r.height * 0.25 - 2}px` });
    });
    await resetScan(page);
    await measurePass(page, { scenario: 'fixture', viewport: 'test', focusOnly: false }, PNG);
    const rec = (await collectRecords(page)).find((x) => x.text === 'Metà lato coperto');
    assert.equal(rec.partial, true, JSON.stringify(rec));
    assert.equal(rec.status, expected, JSON.stringify(rec));
  }
});

test('striscia visibile sottile fra due pannelli: mai "ok"; striscia ampia: misurata', async () => {
  // Pannello A: fascia alta fino a 1 px sopra il centro della riga alta (25 %, la griglia non lo vede). Pannello B:
  // copre la riga bassa a partire da `bTop` (frazione dell'altezza). Con B subito sotto il centro della riga alta resta
  // una striscia di ~1 px: la porzione non è determinabile ("da verificare") o è coperta, mai "ok". Con B al 60 % il
  // centro della porzione è libero: le sonde tolgono la fascia di A e il testo è misurato ("ok", parziale). La regola
  // "porzione ridotta sotto 2 px → coperto" scatta quando il centro è libero ma i limiti trovati da colonne diverse si
  // incrociano (caso reale: etichetta di mappa sotto un altro pannello nell'audit completo).
  for (const [bTop, accepted] of [[0.25, ['da verificare', 'coperto']], [0.6, ['ok']]]) {
    await page.setContent(
      BASE_CSS + '<p class="t" style="color:#111;background:#fff;font-size:40px;margin-top:40px">Striscia</p>' +
        '<div id="a" style="position:fixed;background:#000;left:0;top:0;width:800px"></div>' +
        '<div id="b" style="position:fixed;background:#000;left:0;width:800px;height:400px"></div>',
    );
    await page.evaluate((f) => {
      const rg = document.createRange();
      rg.selectNodeContents(document.querySelector('p').firstChild);
      const r = rg.getClientRects()[0];
      document.querySelector('#a').style.height = `${r.top + r.height * 0.25 - 1}px`;
      document.querySelector('#b').style.top = `${r.top + r.height * f + (f === 0.25 ? 1.2 : 0)}px`;
    }, bTop);
    await resetScan(page);
    await measurePass(page, { scenario: 'fixture', viewport: 'test', focusOnly: false }, PNG);
    const rec = (await collectRecords(page)).find((x) => x.text === 'Striscia');
    assert.ok(accepted.includes(rec.status), `${bTop}: ${JSON.stringify(rec)}`);
    if (bTop === 0.6) assert.equal(rec.partial, true, JSON.stringify(rec));
  }
});
