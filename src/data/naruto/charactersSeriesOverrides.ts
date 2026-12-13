import type { Series } from '@/types';

/**
 * Serie (filtro "Serie", vedi `NARUTO_SERIES` in `config.ts`) dei personaggi
 * che attraversano più epoche e che nel dataset non hanno tutti gli arcIds
 * collegati. Esposte come `WorldDataset.seriesOverrides.characters` (vedi
 * `index.ts`): valgono solo se il personaggio non ha già un `series`
 * esplicito, così il filtro Serie non li nasconde quando l'utente seleziona,
 * p.es., "solo Naruto".
 *
 * Lista volutamente minimal: solo la "core cast" che il pubblico si aspetta di
 * vedere in ogni era. Le presenze occasionali si gestiscono con il proprio
 * campo `series` sull'entità. Sta nel dataset (caricato solo con Naruto) e non
 * in `WorldConfig`, che è nel JS iniziale di ogni pagina.
 */
export const NARUTO_SERIES_OVERRIDES: Record<string, Series[]> = {
  // Konoha 12 (originale + Sai), Konohamaru e mentori che appaiono in tutte e tre.
  'char-naruto': ['naruto', 'shippuden', 'boruto', 'movies'],
  'char-sasuke': ['naruto', 'shippuden', 'boruto', 'movies'],
  'char-sakura': ['naruto', 'shippuden', 'boruto', 'movies'],
  'char-kakashi': ['naruto', 'shippuden', 'boruto', 'movies'],
  'char-hinata': ['naruto', 'shippuden', 'boruto', 'movies'],
  'char-shikamaru': ['naruto', 'shippuden', 'boruto', 'movies'],
  'char-ino': ['naruto', 'shippuden', 'boruto'],
  'char-choji': ['naruto', 'shippuden', 'boruto'],
  'char-kiba': ['naruto', 'shippuden', 'boruto'],
  'char-shino': ['naruto', 'shippuden', 'boruto'],
  'char-rock-lee': ['naruto', 'shippuden', 'boruto'],
  'char-tenten': ['naruto', 'shippuden', 'boruto'],
  'char-konohamaru': ['naruto', 'shippuden', 'boruto', 'movies'],
  'char-sai': ['shippuden', 'boruto'],
  'char-yamato': ['shippuden', 'boruto'],
  'char-tsunade': ['naruto', 'shippuden', 'boruto'],
  'char-iruka': ['naruto', 'shippuden', 'boruto'],
  // Suna siblings (presenze ricorrenti fino a Boruto).
  'char-gaara': ['naruto', 'shippuden', 'boruto', 'movies'],
  'char-temari': ['naruto', 'shippuden', 'boruto'],
  'char-kankuro': ['naruto', 'shippuden', 'boruto'],
  // Akatsuki / antagonisti debuttati in Naruto P1 ma rilevanti anche dopo.
  'char-itachi': ['naruto', 'shippuden'],
  'char-kabuto': ['naruto', 'shippuden', 'boruto'],
  'char-orochimaru': ['naruto', 'shippuden', 'boruto'],
  'char-jiraiya': ['naruto', 'shippuden'],
  // Kage tradizionali ricorrenti.
  'char-killer-b': ['shippuden', 'boruto'],
  'char-a': ['shippuden', 'boruto'],
  'char-mei': ['shippuden', 'boruto'],
  'char-chojuro': ['shippuden', 'boruto'],
  'char-darui': ['shippuden', 'boruto'],
  'char-kurotsuchi': ['shippuden', 'boruto'],
  // Personaggi di Konoha presenti nell'era Boruto.
  'char-guy': ['naruto', 'shippuden', 'boruto'],
  'char-asuma': ['naruto', 'shippuden'],
  'char-kurenai': ['naruto', 'shippuden', 'boruto'],
};
