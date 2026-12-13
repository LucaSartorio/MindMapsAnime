// Controlli UX-02 propri di `audit:a11y` (axe non li copre), eseguiti NELLA PAGINA con `page.evaluate(fn)`.
// Ogni funzione esportata è autosufficiente (nessuna chiusura su variabili del modulo: Playwright la serializza).
// Test di regressione su pagine sintetiche: `node --test scripts/a11y-own-checks.test.mjs`.

/**
 * Violazioni UX-02 nello stesso formato di axe (`{ id, impact, help, n, sample, sampleHtml }`).
 *  1) area cliccabile dei pin ≥ 24×24 (WCAG 2.5.8);
 *  2) pin focusabili con nome accessibile;
 *  3) link/pulsanti del footer coperti da un altro elemento (es. la bottom bar), senza overlay aperti.
 *     Si campiona la porzione EFFETTIVAMENTE VISIBILE del controllo (centro e 4 punti interni): il suo rettangolo
 *     intersecato con la finestra e con ogni contenitore antenato che ritaglia il contenuto (`overflow` ≠ visible). Un link tagliato dal bordo della
 *     finestra o del contenitore di scroll non è "coperto" (si raggiunge scorrendo: vedi `focusedControlProblems` e
 *     lo scenario di fine scroll); un link la cui parte visibile è sotto un altro elemento resta segnalato.
 */
export function ownChecks() {
  const out = [];
  const inView = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  /** Rettangolo visibile: elemento ∩ finestra ∩ antenati che ritagliano. `null` se vuoto. */
  const visibleRect = (el) => {
    const r = el.getBoundingClientRect();
    let left = Math.max(r.left, 0), top = Math.max(r.top, 0), right = Math.min(r.right, innerWidth), bottom = Math.min(r.bottom, innerHeight);
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.display === 'contents' || cs.display === 'inline') continue; // overflow non si applica agli inline
      const clipX = cs.overflowX !== 'visible', clipY = cs.overflowY !== 'visible';
      if (!clipX && !clipY) continue;
      const ar = a.getBoundingClientRect();
      if (clipX) { left = Math.max(left, ar.left + a.clientLeft); right = Math.min(right, ar.left + a.clientLeft + a.clientWidth); }
      if (clipY) { top = Math.max(top, ar.top + a.clientTop); bottom = Math.min(bottom, ar.top + a.clientTop + a.clientHeight); }
    }
    return right - left >= 1 && bottom - top >= 1 ? { left, top, right, bottom } : null;
  };
  // 1) Pin della mappa: area cliccabile ≥ 24×24 (WCAG 2.5.8).
  const smallPins = [...document.querySelectorAll('.react-flow__node-map-node .pointer-events-auto > div')]
    .map((e) => ({ e, r: e.getBoundingClientRect() }))
    .filter(({ r }) => inView(r) && (r.width < 24 || r.height < 24));
  if (smallPins.length)
    out.push({ id: 'ux02-pin-target-size', impact: 'serious', help: 'Area cliccabile del pin della mappa sotto 24×24 px (WCAG 2.5.8)', n: smallPins.length,
      sample: smallPins[0].e.textContent.trim().slice(0, 40), sampleHtml: `${Math.round(smallPins[0].r.width)}×${Math.round(smallPins[0].r.height)}` });
  // 2) Pin focusabili (role="group" di React Flow) senza nome accessibile.
  const unnamed = [...document.querySelectorAll('.react-flow__node-map-node')].filter((n) => !(n.getAttribute('aria-label') || '').trim());
  if (unnamed.length)
    out.push({ id: 'ux02-pin-name', impact: 'serious', help: 'Pin della mappa focusabile senza nome accessibile', n: unnamed.length,
      sample: unnamed[0].getAttribute('data-id') ?? '', sampleHtml: unnamed[0].outerHTML.slice(0, 120) });
  // 3) Link del footer coperti. I drawer chiusi restano nel DOM come dialog `inert`: non contano come overlay.
  const overlayOpen = [...document.querySelectorAll('[role="dialog"], #mobile-world-nav')].some((e) => !e.closest('[inert]'));
  if (!overlayOpen) {
    const covered = [...document.querySelectorAll('footer a, footer button')].filter((e) => {
      const v = visibleRect(e);
      if (!v) return false; // fuori vista: non valutabile qui
      // Centro e 4 punti interni della parte visibile: basta un punto sotto un altro elemento (es. una barra che ne
      // copre solo la fascia alta) per segnalarlo.
      const w = v.right - v.left, h = v.bottom - v.top;
      return [[0.5, 0.5], [0.2, 0.25], [0.8, 0.25], [0.2, 0.75], [0.8, 0.75]].some(([fx, fy]) => {
        const t = document.elementFromPoint(v.left + w * fx, v.top + h * fy);
        return !t || !(t === e || e.contains(t));
      });
    });
    if (covered.length)
      out.push({ id: 'ux02-footer-obscured', impact: 'serious', help: 'Link del footer coperti da un altro elemento', n: covered.length,
        sample: (covered[0].textContent || covered[0].getAttribute('aria-label') || '').trim().slice(0, 40), sampleHtml: covered[0].outerHTML.slice(0, 120) });
  }
  return out;
}

/**
 * Problemi del controllo che ha il focus (WCAG 2.4.11 focus non oscurato, 4.1.2 nome): `[]` se va bene.
 * Il controllo deve essere INTERAMENTE dentro la finestra e i contenitori che lo ritagliano (lo scroll automatico al
 * focus deve portarlo in vista) e i punti campione (centro e 4 punti interni) non devono essere sotto un altro
 * elemento, ad esempio una barra fissa.
 */
export function focusedControlProblems() {
  const el = document.activeElement;
  if (!el || el === document.body) return ['nessun elemento con il focus'];
  const problems = [];
  const name = (el.getAttribute('aria-label') || el.textContent || '').trim();
  if (!name) problems.push('senza nome accessibile');
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return [...problems, 'senza dimensioni'];
  let left = 0, top = 0, right = innerWidth, bottom = innerHeight;
  for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const cs = getComputedStyle(a);
    if (cs.display === 'contents' || cs.display === 'inline') continue;
    const ar = a.getBoundingClientRect();
    if (cs.overflowX !== 'visible') { left = Math.max(left, ar.left + a.clientLeft); right = Math.min(right, ar.left + a.clientLeft + a.clientWidth); }
    if (cs.overflowY !== 'visible') { top = Math.max(top, ar.top + a.clientTop); bottom = Math.min(bottom, ar.top + a.clientTop + a.clientHeight); }
  }
  const eps = 0.5;
  if (r.left < left - eps || r.top < top - eps || r.right > right + eps || r.bottom > bottom + eps)
    problems.push(`non interamente visibile (${Math.round(r.top)}–${Math.round(r.bottom)} px, area visibile ${Math.round(top)}–${Math.round(bottom)} px)`);
  const pts = [[0.5, 0.5], [0.2, 0.25], [0.8, 0.25], [0.2, 0.75], [0.8, 0.75]];
  const coveredBy = pts
    .map(([fx, fy]) => document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy))
    .find((t) => !t || !(t === el || el.contains(t)));
  if (coveredBy !== undefined) problems.push(`coperto da ${coveredBy ? coveredBy.tagName.toLowerCase() + (coveredBy.id ? '#' + coveredBy.id : '') : 'nulla (fuori finestra)'}`);
  return problems;
}

/**
 * Footer raggiungibile scorrendo fino in fondo: dopo lo scroll del contenitore, il footer termina dentro l'area
 * visibile (sopra le barre fisse in basso) e ogni suo link ha il centro libero. Ritorna i problemi (`[]` se va bene).
 */
export function footerEndProblems() {
  const f = document.querySelector('footer');
  if (!f) return ['footer assente'];
  const problems = [];
  const r = f.getBoundingClientRect();
  // Limite inferiore utile: la finestra, meno le barre fisse in basso visibili (es. la bottom bar mobile).
  const fixedBottom = [...document.querySelectorAll('body *')].filter((e) => {
    const cs = getComputedStyle(e);
    if (cs.position !== 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') return false;
    const b = e.getBoundingClientRect();
    return b.width > innerWidth / 2 && b.height > 0 && b.bottom >= innerHeight - 1 && b.top > innerHeight / 2;
  });
  const limit = Math.min(innerHeight, ...fixedBottom.map((e) => e.getBoundingClientRect().top));
  // Il contenuto del footer (non il suo padding inferiore che fa spazio alla barra) deve finire sopra il limite.
  const pb = parseFloat(getComputedStyle(f).paddingBottom) || 0;
  if (r.bottom - pb > limit + 0.5) problems.push(`contenuto del footer oltre l'area utile (${Math.round(r.bottom - pb)} > ${Math.round(limit)} px)`);
  for (const e of f.querySelectorAll('a, button')) {
    const b = e.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) continue;
    const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    if (!t || !(t === e || e.contains(t))) problems.push(`link coperto o fuori vista: ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}`);
  }
  return problems;
}
