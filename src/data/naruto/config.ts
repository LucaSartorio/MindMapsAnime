import type { SeriesConfig } from '@/types';

/**
 * Le "serie" di Naruto (blocchi narrativi: Parte 1 · Shippuden · Boruto · Film)
 * per il filtro "Serie" (`WorldConfig.series`, letto da `src/lib/series.ts`).
 *
 * Convenzione:
 *  - Naruto Parte 1 (anime episodi 1-220)   → 'naruto'      arc-order 0-5
 *  - Naruto Shippuden  (Parte 2)            → 'shippuden'   arc-order 6-22
 *  - Boruto (Next Generations / TBV)        → 'boruto'      arc-order 23+
 *  - Film standalone                        → 'movies'      canonStatus 'movie'
 *
 * Per gli archi cuspide (es. arc-the-last è movie ma narrato nel periodo
 * Shippuden / Boruto-prequel) si elencano più serie.
 */
export const NARUTO_SERIES: SeriesConfig = {
  options: ['naruto', 'shippuden', 'boruto', 'movies'],
  arcOrder: [
    { maxOrder: 5, series: 'naruto' },
    { maxOrder: 22, series: 'shippuden' },
    { series: 'boruto' },
  ],
  movieSeries: 'movies',
  // Tag manuali rapidi: i nuovi batch usano 'boruto-era'.
  tagSeries: { 'boruto-era': 'boruto' },
  arcOverrides: {
    // The Last è un film ma cronologicamente è ponte tra Shippuden e Boruto.
    'arc-the-last': ['movies', 'shippuden', 'boruto'],
    // Naruto Hokage e Post-war preparano l'era Boruto.
    'arc-naruto-hokage': ['shippuden', 'boruto'],
    'arc-post-war': ['shippuden', 'boruto'],
  },
};
