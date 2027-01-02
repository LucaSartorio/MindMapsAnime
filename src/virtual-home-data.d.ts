// Moduli virtuali generati al build da `scripts/vite/homeDataPlugin.ts` (calcolati da `scripts/home-data.ts`).
declare module 'virtual:home-data' {
  import type { HomeData } from '@/lib/homeDiscovery';
  const data: HomeData;
  export default data;
}

declare module 'virtual:home-discovery' {
  import type { DiscoverPool } from '@/lib/homeDiscovery';
  const pool: DiscoverPool;
  export default pool;
}

// Generato da `scripts/vite/searchIndexPlugin.ts`: URL (asset con hash) dell'indice di ricerca per lingua SEO.
declare module 'virtual:search-index' {
  const urls: Record<'it' | 'en' | 'es' | 'fr' | 'de' | 'ja', string>;
  export default urls;
}
