// Misura del contrasto di `audit:contrast` (scripts/a11y-contrast.mjs), separata per i test di regressione su pagine
// sintetiche: `node --test scripts/a11y-contrast-scan.test.mjs`.
//
// Ogni testo visibile riceve UNO stato:
//   ok · insufficiente · da verificare (sfondo non determinabile: blocca l'audit, mai "conforme") · esente
//   (aria-hidden, role="img", disabilitato) · non conformità nota · coperto (coperto da pannelli opachi in OGNI
//   passaggio dello scenario: non misurabile in quello stato, elencato a parte, mai contato come conforme).
// E due attributi che dicono COME è stato misurato:
//   partial  — testo parzialmente visibile (ritagliato da finestra/contenitore o in parte sotto un pannello opaco):
//              si misura SOLO la porzione visibile (punto di composizione e foto dei pixel limitati a quella);
//   overlay  — testo sotto uno o più strati semitrasparenti: testo e sfondo sono composti con quegli strati prima
//              del rapporto, come li vede l'utente. Con sfondo ignoto (immagine) sotto un velo → "da verificare".
// Un pannello copre il testo se il suo fondo ha alpha ≥ 0,9 (opacità degli antenati compresa), se sfoca ciò che ha
// sotto (`backdrop-filter`) o se è un'immagine/canvas/SVG: il testo sotto non è leggibile come testo. Gli strati
// più trasparenti sono veli: il contrasto si misura attraverso di essi.

/** Eseguito nella pagina (`page.evaluate(scanVisibleText, opts)`): valuta i testi visibili nella viewport corrente. */
export function scanVisibleText(opts) {
  // `elementsFromPoint` ignora gli elementi con `pointer-events: none` (scrim, gradienti, livelli della mappa): durante
  // la misura tutti tornano "colpibili", altrimenti un pannello o un velo con pe-none sarebbe invisibile alla misura.
  if (!document.querySelector('style[data-contrast-scan]')) {
    const st = document.createElement('style');
    st.setAttribute('data-contrast-scan', '');
    st.textContent = '*{pointer-events:auto !important}';
    document.head.appendChild(st);
  }
  const seen = (window.__contrastSeen ??= new WeakSet());
  const out = (window.__contrastOut ??= []);
  const coveredMap = (window.__contrastCovered ??= new Map());
  const parse = (s) => {
    const m = s && s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (top, bottom) => {
    const a = top.a + bottom.a * (1 - top.a);
    if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
    const c = (k) => (top[k] * top.a + bottom[k] * bottom.a * (1 - top.a)) / a;
    return { r: c('r'), g: c('g'), b: c('b'), a };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (x, y) => { const [a, b] = [lum(x), lum(y)].sort((m, n) => n - m); return (a + 0.05) / (b + 0.05); };
  const hex = ({ r, g, b }) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const opacityOf = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const label = (el) => {
    const cls = (el.getAttribute('class') || '').split(/\s+/).filter((c) => /^(text-|bg-|opacity|placeholder)/.test(c)).join(' ');
    const host = el.closest('[data-component],[aria-label],nav,header,footer,aside,[role="dialog"],main,section');
    return `${el.tagName.toLowerCase()}${cls ? '.' + cls.replace(/\s+/g, '.') : ''} in ${host ? host.tagName.toLowerCase() + (host.getAttribute('aria-label') ? `[${host.getAttribute('aria-label')}]` : '') : 'body'}`;
  };
  /** Strato di un elemento: fondo pieno e/o stop di gradiente (con l'opacità), o `unknown` se è un'immagine. */
  const layerOf = (e) => {
    const ecs = getComputedStyle(e);
    const op = opacityOf(e);
    const layer = {};
    const solid = parse(ecs.backgroundColor);
    if (solid && solid.a > 0) layer.solid = { ...solid, a: solid.a * op };
    const bi = ecs.backgroundImage;
    if (bi && bi !== 'none') {
      if (/url\(/.test(bi)) layer.unknown = `immagine di sfondo su ${e.tagName.toLowerCase()}`;
      else layer.stops = (bi.match(/rgba?\([^)]*\)/g) || []).map(parse).filter(Boolean).map((c) => ({ ...c, a: c.a * op }));
    }
    layer.blur = ecs.backdropFilter && ecs.backdropFilter !== 'none';
    return layer;
  };
  /**
   * Cosa c'è SOPRA il testo in un punto: `opaque` (pannello pieno, sfocatura, immagine), oppure gli strati
   * semitrasparenti estranei al testo (dal più vicino al testo al più lontano).
   */
  const above = (el, x, y) => {
    const stack = document.elementsFromPoint(x, y);
    const idx = stack.findIndex((e) => e === el || el.contains(e) || e.contains(el));
    if (idx < 0) return { opaque: true, stack, idx };
    const veils = [];
    for (const e of stack.slice(0, idx).reverse()) {
      if (el.contains(e) || e.contains(el)) continue;
      if (['IMG', 'CANVAS', 'VIDEO'].includes(e.tagName)) return { opaque: true, stack, idx };
      if (e instanceof SVGElement) {
        // La radice <svg> non dipinge nulla: contano le forme con riempimento o tratto (es. un'icona sopra il testo).
        if (e instanceof SVGSVGElement) continue;
        const ecs = getComputedStyle(e);
        if (ecs.fill === 'none' && ecs.stroke === 'none') continue;
        return { opaque: true, stack, idx };
      }
      const l = layerOf(e);
      const visibleLayer = (l.solid && l.solid.a > 0.001) || l.stops?.some((s) => s.a > 0.001) || l.unknown;
      if (!visibleLayer) continue;
      // Pannello (α ≥ 0,9, es. i controlli zoom `bg-ink-900/90` sopra i pin): il testo sotto non è leggibile, è
      // occlusione e non un velo. Sotto 0,9 è un velo (scrim, vetro): si misura attraverso. Prima di questa
      // classificazione ogni strato oltre 0,6 bastava a scartare il testo.
      if (l.blur || l.unknown || (l.solid && l.solid.a >= 0.9)) return { opaque: true, stack, idx };
      const cls = (e.getAttribute('class') || '').split(/\s+/).filter((c) => /^(bg-|backdrop|opacity|fixed|absolute)/.test(c)).join('.');
      l.desc = `${e.tagName.toLowerCase()}${cls ? '.' + cls : ''}${e.getAttribute('aria-label') ? `[${e.getAttribute('aria-label')}]` : ''} α${(l.solid?.a ?? 0).toFixed(2)}`;
      veils.push(l);
    }
    return { opaque: false, veils, stack, idx };
  };

  const vw = innerWidth, vh = innerHeight;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.nodeValue.trim();
    if (!text) continue;
    const el = n.parentElement;
    if (!el || seen.has(el) || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TITLE'].includes(el.tagName)) continue;
    if (opts.focusOnly && el !== document.activeElement && !el.contains(document.activeElement) && !document.activeElement?.contains(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility !== 'visible' || cs.display === 'none') continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const raw = [...range.getClientRects()].find((r) => r.width > 1 && r.height > 1);
    if (!raw) continue;
    // Parte VISIBILE del testo: intersezione con la viewport e con i ritagli (overflow ≠ visible) degli antenati.
    let [l, t, r, b] = [raw.left, raw.top, raw.right, raw.bottom];
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const acs = getComputedStyle(a);
      if (acs.display === 'contents' || acs.display === 'inline') continue; // overflow non si applica agli inline
      if (acs.overflowX !== 'visible' || acs.overflowY !== 'visible') {
        const ar = a.getBoundingClientRect();
        if (acs.overflowX !== 'visible') { l = Math.max(l, ar.left); r = Math.min(r, ar.right); }
        if (acs.overflowY !== 'visible') { t = Math.max(t, ar.top); b = Math.min(b, ar.bottom); }
      }
    }
    l = Math.max(l, 0); t = Math.max(t, 0); r = Math.min(r, vw); b = Math.min(b, vh);
    if (r - l < 2 || b - t < 2) continue; // non visibile qui (fuori viewport o ritagliato): prossimo passaggio
    const clipped = l > raw.left + 0.5 || t > raw.top + 0.5 || r < raw.right - 0.5 || b < raw.bottom - 0.5;
    // Testo nascosto con clip (sr-only) o tagliato a 1px.
    if (cs.clip === 'rect(0px, 0px, 0px, 0px)' || (el.offsetWidth <= 1 && el.offsetHeight <= 1)) continue;
    const opacity = opacityOf(el);
    if (opacity < 0.01) continue;
    const size = parseFloat(cs.fontSize);
    const weight = Number(cs.fontWeight) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    // Solo simboli (ⓘ ⤢ → ✓…): componente grafico, soglia 3:1 (WCAG 1.4.11).
    const symbol = /^[\p{S}\s]+$/u.test(text); // ⓘ ⤢ → ✓ (simboli), non la punteggiatura ( · / —
    const need = large || symbol ? 3 : 4.5;
    const rec = { scenario: opts.scenario, viewport: opts.viewport, text: text.slice(0, 60), where: label(el), size: Math.round(size * 10) / 10, weight, need };

    if (el.closest('[aria-hidden="true"]')) rec.exempt = 'aria-hidden (decorativo)';
    else if (el.closest('[role="img"]')) rec.exempt = 'testo dentro un\'immagine (role="img")';
    // (UX-02) Nessuna eccezione per i pin attenuati dalla modalità focus. `rec.known` resta il meccanismo per
    // eventuali non conformità note future (oggi nessuna).
    else if (el.closest(':disabled, [aria-disabled="true"]')) rec.exempt = 'controllo disabilitato';
    // Occlusione su una griglia 5×2 della parte visibile: celle sotto un pannello opaco = non visibili.
    const COLS = 5, ROWS = 2;
    const cw = (r - l) / COLS, ch = (b - t) / ROWS;
    const grid = [];
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const x = Math.min(Math.max(l + cw * (i + 0.5), 0), vw - 1), y = Math.min(Math.max(t + ch * (j + 0.5), 0), vh - 1);
      const res = above(el, x, y);
      grid.push({ i, j, vis: !res.opaque, veils: res.opaque ? null : res.veils });
    }
    const visCount = grid.filter((c) => c.vis).length;
    if (!visCount) {
      // Coperto da pannelli opachi: NON segnato come visto, si riprova nei passaggi successivi; se resta coperto in
      // tutti, a fine scenario è riportato come "coperto" (non misurato, mai conforme).
      if (!coveredMap.has(el)) coveredMap.set(el, { ...rec, status: 'coperto', reason: 'coperto da un pannello opaco in ogni passaggio' });
      continue;
    }
    // Porzione visibile da misurare: la corsa più lunga di colonne interamente visibili; altrimenti la riga
    // interamente visibile; altrimenti la prima cella visibile.
    const colVis = [...Array(COLS)].map((_, i) => grid.filter((c) => c.i === i).every((c) => c.vis));
    let sub = null;
    for (let i = 0, best = 0; i < COLS; ) {
      if (!colVis[i]) { i++; continue; }
      let k = i; while (k < COLS && colVis[k]) k++;
      if (k - i > best) { best = k - i; sub = { left: l + cw * i, right: l + cw * k, top: t, bottom: b }; }
      i = k;
    }
    if (!sub) {
      const row = [...Array(ROWS)].findIndex((_, j) => grid.filter((c) => c.j === j).every((c) => c.vis));
      if (row >= 0) sub = { left: l, right: r, top: t + ch * row, bottom: t + ch * (row + 1) };
      else { const c = grid.find((g) => g.vis); sub = { left: l + cw * c.i, right: l + cw * (c.i + 1), top: t + ch * c.j, bottom: t + ch * (c.j + 1) }; }
    }
    // Bordi della porzione verso le celle coperte: la griglia sa solo che il CENTRO della cella vicina è coperto, il
    // bordo del pannello sta fra i due centri. Ricerca binaria lungo l'asse, così la foto dei pixel non include mai il
    // pannello (es. il bordo del banner cookie sotto metà riga).
    if (visCount < grid.length) {
      const midX = (sub.left + sub.right) / 2, midY = (sub.top + sub.bottom) / 2;
      const free = (x, y) => !above(el, Math.min(Math.max(x, 0), vw - 1), Math.min(Math.max(y, 0), vh - 1)).opaque;
      const edge = (inside, outside, at) => { // ultimo punto libero fra `inside` (libero) e `outside` (coperto)
        let a = inside, z = outside;
        for (let k = 0; k < 7; k++) { const m = (a + z) / 2; if (at(m)) a = m; else z = m; }
        return a;
      };
      if (sub.bottom < b - 0.5 && !free(midX, sub.bottom + 0.5)) {
        const c = Math.max(sub.top, sub.bottom - ch / 2);
        if (free(midX, c)) sub.bottom = edge(c, Math.min(b, sub.bottom + ch / 2), (y) => free(midX, y));
      }
      if (sub.top > t + 0.5 && !free(midX, sub.top - 0.5)) {
        const c = Math.min(sub.bottom, sub.top + ch / 2);
        if (free(midX, c)) sub.top = edge(c, Math.max(t, sub.top - ch / 2), (y) => free(midX, y));
      }
      if (sub.right < r - 0.5 && !free(sub.right + 0.5, midY)) {
        const c = Math.max(sub.left, sub.right - cw / 2);
        if (free(c, midY)) sub.right = edge(c, Math.min(r, sub.right + cw / 2), (x) => free(x, midY));
      }
      if (sub.left > l + 0.5 && !free(sub.left - 0.5, midY)) {
        const c = Math.min(sub.right, sub.left + cw / 2);
        if (free(c, midY)) sub.left = edge(c, Math.max(l, sub.left - cw / 2), (x) => free(x, midY));
      }
      // Margine di 1 px dal bordo trovato (antialiasing del bordo del pannello).
      if (sub.bottom < b - 0.5) sub.bottom -= 1;
      if (sub.top > t + 0.5) sub.top += 1;
      if (sub.right < r - 0.5) sub.right -= 1;
      if (sub.left > l + 0.5) sub.left += 1;
    }
    // Fasce di bordo (ultima occlusione parziale non vista): la griglia campiona solo i centri delle celle, quindi un
    // pannello o un velo che copre la fascia fra il bordo del testo e la prima fila di centri (meno di mezza cella)
    // sfugge: i pixel di un pannello finirebbero nella foto, un velo non entrerebbe nel caso peggiore. Si sonda ogni
    // bordo della porzione a 1 px: prima sopra e sotto (una sonda per colonna), poi a sinistra e a destra (una per
    // riga) sulla porzione già ristretta:
    //  - pannello opaco: la ricerca binaria trova il suo bordo partendo dal centro della porzione e la porzione si
    //    ferma 1 px prima, come per le celle coperte;
    //  - velo: la sua configurazione si aggiunge a quelle misurate (caso peggiore);
    //  - sonda coperta anche al centro della porzione: lì c'è un occlusore che attraversa il testo (un'icona sopra
    //    l'etichetta), gestito come oggi dalla griglia e dal campionamento dei pixel; se però TUTTE le sonde di un
    //    lato sono così, una fascia attraversa il testo fino al centro e la porzione visibile non è determinabile:
    //    riprovato nei passaggi successivi, poi "da verificare", mai "ok";
    //  - porzione che le sonde riducono sotto 2 px: trattata come coperta in questo passaggio.
    // Nessuna eccezione per pagina, componente o testo.
    const edgeVeils = [];
    let edgeHit = false, edgeUnresolved = false;
    const pre = { w: sub.right - sub.left, h: sub.bottom - sub.top };
    {
      const probe = (x, y) => above(el, Math.min(Math.max(x, 0), vw - 1), Math.min(Math.max(y, 0), vh - 1));
      const lastFree = (inside, outside, at) => { // ultimo punto libero fra `inside` (libero) e `outside` (coperto)
        let a = inside, z = outside;
        for (let k = 0; k < 7; k++) { const m = (a + z) / 2; if (!probe(...at(m)).opaque) a = m; else z = m; }
        return a;
      };
      // Un lato: sonde sul bordo; dove il bordo è coperto, il nuovo limite (verso l'interno di 1 px) dalla sonda.
      const side = (probes) => {
        let hit = 0, through = 0, limit = null;
        for (const pr of probes) {
          const res = probe(...pr.at);
          if (!res.opaque) { if (res.veils.length) edgeVeils.push(res.veils); continue; }
          hit++;
          if (probe(...pr.centre).opaque) { through++; continue; }
          const v = lastFree(pr.from, pr.to, pr.move) + pr.inward;
          limit = limit === null ? v : pr.inward > 0 ? Math.max(limit, v) : Math.min(limit, v);
        }
        if (hit) edgeHit = true;
        if (through === probes.length) edgeUnresolved = true;
        return limit;
      };
      const cols = () => [...Array(COLS)].map((_, i) => sub.left + ((sub.right - sub.left) / COLS) * (i + 0.5));
      const rows = () => [...Array(ROWS)].map((_, j) => sub.top + ((sub.bottom - sub.top) / ROWS) * (j + 0.5));
      const cy = (sub.top + sub.bottom) / 2;
      const [st, sb] = [sub.top, sub.bottom];
      const top = side(cols().map((x) => ({ at: [x, st + 1], centre: [x, cy], move: (m) => [x, m], from: cy, to: st, inward: 1 })));
      const bottom = side(cols().map((x) => ({ at: [x, sb - 1], centre: [x, cy], move: (m) => [x, m], from: cy, to: sb, inward: -1 })));
      if (top !== null) sub.top = Math.max(sub.top, top);
      if (bottom !== null) sub.bottom = Math.min(sub.bottom, bottom);
      const cx = (sub.left + sub.right) / 2;
      const [sl, sr] = [sub.left, sub.right];
      const left = side(rows().map((y) => ({ at: [sl + 1, y], centre: [cx, y], move: (m) => [m, y], from: cx, to: sl, inward: 1 })));
      const right = side(rows().map((y) => ({ at: [sr - 1, y], centre: [cx, y], move: (m) => [m, y], from: cx, to: sr, inward: -1 })));
      if (left !== null) sub.left = Math.max(sub.left, left);
      if (right !== null) sub.right = Math.min(sub.right, right);
    }
    if (edgeUnresolved && !rec.exempt) {
      // Come per i testi coperti: si riprova nei passaggi successivi; se non si risolve mai, resta "da verificare".
      coveredMap.set(el, { ...rec, partial: true, status: 'da verificare', reason: 'pannello opaco su un bordo del testo, porzione visibile non determinabile' });
      continue;
    }
    if ((pre.w >= 2 && sub.right - sub.left < 2) || (pre.h >= 2 && sub.bottom - sub.top < 2)) {
      if (!coveredMap.has(el)) coveredMap.set(el, { ...rec, status: 'coperto', reason: 'coperto da un pannello opaco in ogni passaggio' });
      continue;
    }
    const partial = clipped || visCount < grid.length || edgeHit;
    seen.add(el);
    coveredMap.delete(el);
    if (partial) rec.partial = true;
    if (symbol) rec.symbol = true;

    const x = Math.min(Math.max((sub.left + sub.right) / 2, 0), vw - 1);
    const y = Math.min(Math.max((sub.top + sub.bottom) / 2, 0), vh - 1);
    const pt = above(el, x, y);
    // Veli: si raccolgono su OGNI cella visibile (un velo può coprire solo una parte del testo) e si misura il caso
    // peggiore fra le configurazioni trovate (senza velo, con un velo, con due…).
    const configs = new Map();
    for (const c of grid) if (c.vis) configs.set(c.veils.map((v) => v.desc).join(' + '), c.veils);
    for (const veils of edgeVeils) configs.set(veils.map((v) => v.desc).join(' + '), veils); // veli sui bordi
    const veiled = [...configs.keys()].filter(Boolean);
    if (veiled.length) rec.overlay = veiled.join(' | ') + (configs.has('') ? ' (su parte del testo)' : '');
    // Sfondo: elementi sotto il testo, dall'alto, fino al primo opaco. Ogni livello è un colore pieno (con alpha)
    // e/o un gradiente (tutti i suoi stop). Sotto un contenuto ignoto (immagine, canvas, SVG) si valutano i due
    // estremi, nero e bianco: il risultato è un INTERVALLO.
    const stack = pt.stack, idx = Math.max(pt.idx, 0);
    const layers = [];
    let unknown = null;
    for (const e of stack.slice(idx)) {
      const foreign = e !== el && !e.contains(el);
      if (foreign && ['IMG', 'CANVAS', 'VIDEO'].includes(e.tagName)) { unknown = `${e.tagName.toLowerCase()} sotto il testo`; break; }
      if (foreign && e instanceof SVGElement) { unknown = 'svg sotto il testo'; break; }
      const layer = layerOf(e);
      if (layer.unknown) { if (layer.solid) layers.push({ solid: layer.solid }); unknown = layer.unknown; break; }
      if (layer.solid || layer.stops) layers.push(layer);
      if (layer.solid && layer.solid.a >= 0.999) break;
    }
    const last = layers.at(-1);
    let cands;
    if (last && last.solid && last.solid.a >= 0.999) {
      const base = { ...last.solid, a: 1 };
      cands = last.stops?.length ? last.stops.map((st) => over(st, base)) : [base];
      layers.pop();
    } else if (unknown) {
      cands = [{ r: 0, g: 0, b: 0, a: 1 }, { r: 255, g: 255, b: 255, a: 1 }];
    } else {
      cands = [{ r: 255, g: 255, b: 255, a: 1 }]; // nessuno sfondo: bianco del browser
    }
    for (const layer of layers.reverse()) {
      cands = cands.flatMap((c) => {
        const bg = layer.solid ? over(layer.solid, c) : c;
        return layer.stops?.length ? layer.stops.map((st) => over(st, bg)) : [bg];
      });
      if (cands.length > 32) cands = cands.slice(0, 32);
    }
    const isSvgText = el instanceof SVGElement;
    const fgRaw = parse(isSvgText ? cs.fill : cs.color);
    if (!fgRaw) { rec.status = rec.exempt ? 'esente' : 'da verificare'; rec.reason = `colore non rgb: ${isSvgText ? cs.fill : cs.color}`; out.push(rec); continue; }
    const fg = { ...fgRaw, a: fgRaw.a * opacity };
    rec.fg = hex(fgRaw) + (fg.a < 0.999 ? ` @${fg.a.toFixed(2)}` : '');
    // Coppie (testo, sfondo) come appaiono: testo composto sullo sfondo, poi entrambi sotto ogni velo.
    const base = cands.map((c) => ({ f: over(fg, c), b: c }));
    const pairs = [...configs.values()].flatMap((veils) => {
      let ps = base;
      for (const v of veils) {
        ps = ps.flatMap((p) => (v.stops?.length ? v.stops : [null]).map((st) => {
          let f = p.f, bb = p.b;
          if (v.solid) { f = over(v.solid, f); bb = over(v.solid, bb); }
          if (st) { f = over(st, f); bb = over(st, bb); }
          return { f, b: bb };
        }));
        if (ps.length > 64) ps = ps.slice(0, 64);
      }
      return ps;
    });
    const ratios = pairs.map((p) => ratio(p.f, p.b));
    const worst = Math.min(...ratios), best = Math.max(...ratios);
    const worstBg = pairs[ratios.indexOf(worst)].b;
    rec.bg = hex(worstBg) + (pairs.length > 1 ? ` (${pairs.length} casi${unknown ? ', ' + unknown : ', gradiente'})` : '');
    rec.ratio = Math.round(worst * 100) / 100;
    rec.ratioBest = Math.round(best * 100) / 100;
    if (isSvgText && cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0) { rec.status = rec.exempt ? 'esente' : 'da verificare'; rec.reason = 'testo SVG con alone (stroke)'; out.push(rec); continue; }
    if (rec.exempt) rec.status = 'esente';
    else if (rec.known && worst < need) rec.status = 'non conformità nota';
    else if (worst >= need) rec.status = 'ok';
    else if (best < need) rec.status = 'insufficiente';
    else if (unknown && veiled.length) {
      // Immagine sotto il testo E un velo sopra: la foto dei pixel include il velo sopra lo sfondo ma non sotto il
      // testo, quindi non è una misura affidabile. Resta da verificare a mano.
      rec.status = 'da verificare';
      rec.reason = `${unknown} sotto un overlay semitrasparente`;
    } else {
      rec.status = 'da verificare';
      rec.reason = unknown ?? 'gradiente che attraversa la soglia';
      // Campionamento dei pixel reali (vedi samplePixels): SOLO la porzione visibile del testo + il colore.
      el.setAttribute('data-contrast-sample', JSON.stringify({ i: out.length, rect: [sub.left, sub.top, sub.right - sub.left, sub.bottom - sub.top], fg }));
    }
    out.push(rec);
  }
  return out.length;
}

/**
 * Testi con sfondo indeterminabile (immagine/SVG/gradiente sotto il testo): si nasconde il testo, si fotografa la
 * sua porzione VISIBILE e si misura il contrasto contro i pixel reali dello sfondo (sfocatura compresa). Si usa il
 * 10° percentile dei rapporti, così pochi pixel anomali (un'icona vicina) non decidono l'esito.
 */
export async function samplePixels(page, PNG) {
  const items = await page.evaluate(() =>
    [...document.querySelectorAll('[data-contrast-sample]')].map((el, k) => {
      el.setAttribute('data-contrast-k', String(k));
      return { k, ...JSON.parse(el.getAttribute('data-contrast-sample')) };
    }),
  );
  const results = [];
  const vp = page.viewportSize();
  for (const it of items) {
    const [x, y, w, h] = it.rect;
    const clip = { x: Math.max(0, x), y: Math.max(0, y), width: Math.min(w, vp.width - Math.max(0, x)), height: Math.min(h, vp.height - Math.max(0, y)) };
    if (clip.width < 2 || clip.height < 2) continue;
    await page.evaluate((k) => {
      const el = document.querySelector(`[data-contrast-k="${k}"]`);
      for (const [prop, val] of [['color', 'transparent'], ['-webkit-text-fill-color', 'transparent'], ['fill', 'transparent'], ['stroke', 'transparent'], ['text-shadow', 'none']]) el.style.setProperty(prop, val, 'important');
      // L'ombra/anello di un overlay fisso (es. `ring-2` del banner cookie) è disegnata FUORI dal suo box:
      // durante la foto si spengono le ombre degli overlay fissi che NON contengono il testo.
      for (const o of document.querySelectorAll('body *')) {
        if (getComputedStyle(o).position === 'fixed' && !o.contains(el)) o.setAttribute('data-contrast-overlay', '');
      }
      if (!document.getElementById('contrast-overlay-style')) {
        const st = document.createElement('style');
        st.id = 'contrast-overlay-style';
        st.textContent = '[data-contrast-overlay],[data-contrast-overlay] *{box-shadow:none !important}';
        document.head.appendChild(st);
      }
    }, it.k);
    const png = PNG.sync.read(await page.screenshot({ clip, animations: 'disabled', caret: 'hide' }));
    await page.evaluate((k) => {
      const el = document.querySelector(`[data-contrast-k="${k}"]`);
      for (const prop of ['color', '-webkit-text-fill-color', 'fill', 'stroke', 'text-shadow']) el.style.removeProperty(prop);
      el.removeAttribute('data-contrast-sample');
      el.removeAttribute('data-contrast-k');
      for (const o of document.querySelectorAll('[data-contrast-overlay]')) o.removeAttribute('data-contrast-overlay');
    }, it.k);
    const lum = (r, g, b) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratios = [];
    let worstBg = null, worst = Infinity;
    const fg = it.fg;
    for (let i = 0; i < png.data.length; i += 4) {
      const [r, g, b] = [png.data[i], png.data[i + 1], png.data[i + 2]];
      const fr = fg.r * fg.a + r * (1 - fg.a), fgG = fg.g * fg.a + g * (1 - fg.a), fb = fg.b * fg.a + b * (1 - fg.a);
      const [l1, l2] = [lum(fr, fgG, fb), lum(r, g, b)].sort((m, n) => n - m);
      const q = (l1 + 0.05) / (l2 + 0.05);
      ratios.push(q);
      if (q < worst) { worst = q; worstBg = [r, g, b]; }
    }
    ratios.sort((a, b) => a - b);
    results.push({ i: it.i, p10: ratios[Math.floor(ratios.length * 0.1)], min: worst, worstBg });
  }
  return results;
}

/** Un passaggio: scansione dei testi visibili + campionamento dei pixel per i casi con sfondo ignoto. */
export async function measurePass(page, opts, PNG) {
  await page.evaluate(scanVisibleText, opts);
  for (const s of await samplePixels(page, PNG)) {
    await page.evaluate(({ i, p10, min, worstBg }) => {
      const r = window.__contrastOut[i];
      r.sampled = Math.round(p10 * 100) / 100;
      r.sampledMin = Math.round(min * 100) / 100;
      r.bg = '#' + worstBg.map((v) => v.toString(16).padStart(2, '0')).join('') + ' (pixel reali' + (r.partial ? ', porzione visibile' : '') + ')';
      r.ratio = r.sampled;
      r.status = r.exempt ? 'esente' : p10 >= r.need ? 'ok' : 'insufficiente';
      r.reason = (r.reason ?? '') + ' → campionato dai pixel';
    }, s);
  }
}

/** Inizio scenario: azzera lo stato della pagina. */
export async function resetScan(page) {
  await page.evaluate(() => { window.__contrastSeen = new WeakSet(); window.__contrastOut = []; window.__contrastCovered = new Map(); });
}

/** Fine scenario: record misurati + testi rimasti coperti in ogni passaggio (stato "coperto"). */
export async function collectRecords(page) {
  return page.evaluate(() => {
    const covered = [...(window.__contrastCovered ?? new Map()).entries()].filter(([el]) => !window.__contrastSeen.has(el)).map(([, rec]) => rec);
    return [...window.__contrastOut, ...covered];
  });
}
