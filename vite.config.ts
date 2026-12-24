import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { entityArt } from './scripts/vite/entityArtPlugin';
import { explorer3dGuard } from './scripts/vite/explorer3dGuard';
import { homeData } from './scripts/vite/homeDataPlugin';
import { searchIndex } from './scripts/vite/searchIndexPlugin';
import { serviceWorker } from './scripts/vite/serviceWorkerPlugin';

// Configurazione Vite per Mappe Interattive
export default defineConfig(({ command, isSsrBuild }) => {
  const isBuild = command === 'build';
  // 3D explorer: `prototype` scenes exist only in `npm run dev` and in builds with VITE_EXPLORER_3D=1. Production
  // builds leave the flag off, so prototype scene code is dropped by Rollup (docs/3D_EXPLORER.md).
  const explorerPrototypes = command === 'serve' || process.env.VITE_EXPLORER_3D === '1';

  return {
    plugins: [react(), homeData({ root: __dirname, build: isBuild, ssr: !!isSsrBuild }), searchIndex({ root: __dirname }), entityArt({ root: __dirname, build: isBuild, ssr: !!isSsrBuild }), explorer3dGuard({ enabled: explorerPrototypes, ssr: !!isSsrBuild, root: __dirname }), serviceWorker({ build: isBuild, ssr: !!isSsrBuild })],
    define: {
      __EXPLORER_3D_PROTOTYPES__: JSON.stringify(explorerPrototypes),
    },
    resolve: {
      alias: [
        // Bundle client (dev e build, non SSR): le lingue extra del registro mondi non entrano nel bundle
        // iniziale, arrivano col chunk della lingua (src/data/worldTexts/eager.ts spiega il perché).
        ...(isSsrBuild
          ? []
          : [{ find: /^(@\/data|\.)\/worldTexts\/eager(\.ts)?$/, replacement: path.resolve(__dirname, './src/data/worldTexts/eager.client.ts') }]),
        { find: '@', replacement: path.resolve(__dirname, './src') },
      ],
    },
    server: {
      port: 5173,
      host: true,
    },
    // Hardening leggero del bundle di produzione. Nota: il frontend non è mai
    // "protetto" davvero (tutto ciò che arriva al browser è leggibile), ma:
    //  - in build rimuoviamo console.* e debugger (niente rumore/leak in prod);
    //  - NON tocchiamo i commenti di licenza dei pacchetti terzi (rimuoverli
    //    violerebbe licenze tipo MIT che richiedono di preservare la nota).
    // In dev (command === 'serve') il drop NON si applica, così il logging resta.
    esbuild: isBuild ? { drop: ['console', 'debugger'] } : undefined,
    build: {
      // Nessun source map in produzione: pubblichiamo solo bundle minificati,
      // senza mappa per risalire al sorgente originale (default Vite, reso
      // esplicito e intenzionale).
      sourcemap: false,
      // Il manifest serve SOLO a scripts/prerender.ts (modulepreload dei chunk
      // di ogni rotta); il prerender lo rimuove da dist/ a fine build.
      manifest: !isSsrBuild,
      // La build SSR (`src/entry-server.tsx` → dist-server/) serve solo al
      // pre-rendering: non copiamo di nuovo `public/` (mappe pesanti).
      copyPublicDir: !isSsrBuild,
    },
    // NB: niente `manualChunks` custom. Un tentativo di vendor-chunking manuale
    // ha creato import circolari tra chunk (react ⇄ vendor) rompendo l'init dei
    // moduli al boot (pagina bianca). Lo splitting che conta è già garantito dai
    // confini async naturali: dataset per-mondo (import() nel registry) e pagina
    // mappa lazy (React Flow viaggia nel suo chunk). Lasciare decidere Rollup.
  };
});
