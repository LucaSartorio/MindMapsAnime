/**
 * Layout dei «Portali» (`MultiverseSection`), emesso in un `<style>` accanto alla lista come `worldTabsCss`: serve solo
 * alla home, quindi non pesa sul foglio globale bloccante di tutte le altre pagine. Costante: identico su server e client.
 *
 * Base: fisarmonica verticale. Da 1024 px fila orizzontale in cui le fette si spostano solo con `transform` (nessun
 * layout shift quando si aprono al passaggio del mouse). `--u` = larghezza di una fetta chiusa, quella aperta vale 5,2
 * volte; `--n` fette totali, `--i` posizione, `--after` 1 se segue quella aperta. Senza unità `cqw` resta la fisarmonica.
 */
const ACCENT = 'rgb(var(--wa-ui,var(--c-interactive)))';

export const PORTALS_CSS = [
  '.mv-frame{container-type:inline-size}',
  '.mv-portals{overflow-anchor:none}',
  '.mv-portal{height:4rem;scroll-margin:5rem 0 1rem}',
  `.mv-portal[data-open]{height:auto;box-shadow:0 0 0 2px ${ACCENT},0 18px 50px -20px ${ACCENT}}`,
  '.mv-veil{background:linear-gradient(90deg,rgb(5 8 14/.88),rgb(5 8 14/.6) 55%,transparent)}',
  // Il velo arriva a 0,8 dopo 5 rem e il testo non inizia mai prima (padding sotto): AA con titoli di ogni lunghezza.
  '[data-open] .mv-veil{background:linear-gradient(rgb(5 8 14/.1),rgb(5 8 14/.8) 5rem,rgb(5 8 14/.95) 75%)}',
  '.mv-name{transition:opacity .2s}',
  '[data-open] .mv-name{opacity:0}',
  '.mv-panel{position:absolute;inset:auto 0 0;visibility:hidden;opacity:0}',
  '[data-open] .mv-panel{position:relative;min-height:16rem;visibility:visible;opacity:1;transition:opacity .35s .05s}',
  '[data-open] :where(.theme-dark) .mv-panel{padding-top:5rem}',
  '@supports (width:1cqw){@media (min-width:1024px){',
  '.mv-portals{--u:calc((100cqw - (var(--n) - 1)*8px)/(var(--n) + 4.2));position:relative;height:32.5rem}',
  '.mv-portal,.mv-portal[data-open]{position:absolute;width:var(--u);height:100%;transform:translateX(calc(var(--i)*(var(--u) + 8px) + var(--after)*4.2*var(--u)));transition:width .4s ease,transform .4s ease}',
  '.mv-portal[data-open]{width:calc(var(--u)*5.2)}',
  '.mv-portal .mv-veil{background:linear-gradient(transparent 15%,rgb(5 8 14/.75) 50%,rgb(5 8 14/.95) 80%)}',
  '.mv-name{position:absolute;left:0;bottom:1.25rem;width:var(--u);line-height:var(--u);padding:0;white-space:nowrap;writing-mode:vertical-rl;text-orientation:sideways;transform:rotate(180deg)}',
  '.mv-panel,[data-open] .mv-panel{position:absolute;width:calc(var(--u)*5.2);max-height:100%;min-height:0;overflow-y:auto;justify-content:flex-start;padding:1.5rem}',
  '}}',
].join('');
