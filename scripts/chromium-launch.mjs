import { existsSync, readdirSync } from 'node:fs';

/**
 * Avvia Chromium per gli audit nel browser (`audit:a11y`, `audit:contrast`).
 *
 * Ordine: `PW_CHROME` se impostata → il browser di default di Playwright → un
 * qualsiasi chromium già presente in `PLAYWRIGHT_BROWSERS_PATH`. L'ultimo passo
 * copre gli ambienti (es. le sessioni Cloud) in cui il numero di build scaricato
 * non combacia con la versione di Playwright installata: senza, gli audit
 * fallivano subito con "Executable doesn't exist". Stessa logica di `smoke.ts`.
 * Le build recenti usano `chrome-linux64/` (prima `chrome-linux/`).
 */
export function findInstalledChromium() {
  const dir = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (!dir || !existsSync(dir)) return undefined;
  // Build più recente prima (`chromium-1243` prima di `chromium-1091`): è la più
  // probabile compatibile con il protocollo del Playwright installato.
  const builds = readdirSync(dir)
    .filter((entry) => /^chromium-\d+$/.test(entry))
    .sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)));
  for (const entry of builds) {
    for (const sub of ['chrome-linux', 'chrome-linux64']) {
      const exe = `${dir}/${entry}/${sub}/chrome`;
      if (existsSync(exe)) return exe;
    }
  }
  return undefined;
}

export async function launchChromium(chromium, options = {}) {
  const explicit = process.env.PW_CHROME;
  if (explicit) return chromium.launch({ ...options, executablePath: explicit });
  try {
    return await chromium.launch(options);
  } catch (err) {
    const executablePath = findInstalledChromium();
    if (executablePath) return chromium.launch({ ...options, executablePath });
    throw err;
  }
}
