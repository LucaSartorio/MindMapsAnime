/**
 * Artwork Hero del mondo (`src/assets/worlds/art/<slug>/hero-*.avif`, generati da `scripts/world-art.py`), trovati
 * per nome con un glob eager di soli URL: nessun import dei dati della home (`virtual:home-data`), quindi il costo
 * JS del mondo resta una manciata di stringhe. Un mondo senza artwork completo → `undefined` (fallback: mappa).
 */
const HERO_ART = import.meta.glob('../../assets/worlds/art/*/hero-*.avif', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export interface WorldHeroArt {
  /** 640×800 (mobile), 1280×550 e 1920×820. */
  mobile: string;
  w1280: string;
  w1920: string;
}

export function worldHeroArt(slug: string): WorldHeroArt | undefined {
  const url = (file: string) => HERO_ART[`../../assets/worlds/art/${slug}/hero-${file}.avif`];
  const mobile = url('640x800');
  const w1280 = url('1280x550');
  const w1920 = url('1920x820');
  return mobile && w1280 && w1920 ? { mobile, w1280, w1920 } : undefined;
}
