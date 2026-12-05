import { familyKit, type FamilyLinks } from '../shared/familyKit';

const { p, s } = familyKit('char-sl-');

/**
 * Famiglia Sung (albero genealogico nella scheda personaggio): solo i legami fra i personaggi del dataset.
 * Sung Ilhwan e Park Kyunghye sono marito e moglie e genitori di Jinwoo e Jinah; i fratelli e i figli sono ricavati da
 * questi legami (`familyTree`).
 *
 * Non sono nell'albero: i matrimoni della linea temporale rivista dell'epilogo (Jinwoo e Cha Hae-In, Jinah e
 * Yoo Jinho), perché `spouses` non distingue una linea temporale rivista e un dato a fonte singola finirebbe nella
 * scheda come fatto acquisito; restano nelle `relationships` dei personaggi, con l'etichetta «linea temporale
 * rivista». Yoo Myunghan, padre di Yoo Jinho, non ha ancora una scheda (batch 10); il figlio Suho appartiene a
 * Ragnarok, fuori dal perimetro.
 */
export const slFamily: Record<string, FamilyLinks> = {
  'sung-jinwoo': p(['sung-ilhwan', 'park-kyunghye']),
  'sung-jinah': p(['sung-ilhwan', 'park-kyunghye']),
  'sung-ilhwan': s('park-kyunghye'),
};
