import { familyKit, type FamilyLinks } from '../shared/familyKit';

const { p, s } = familyKit('char-tsr-');

/**
 * Genitori e coniugi (albero genealogico nella scheda personaggio): solo i legami dichiarati fra personaggi con
 * scheda. Fratelli e sorelle sono ricavati da `familyTree` solo dai genitori comuni (Gabiru/Souka): i legami fra
 * Benimaru e Shuna, Veldora/Velzard e Louis/Roy restano nelle `relationships`, perché i genitori non hanno scheda,
 * come il legame nonno/nipote fra Granville e Mariabel. Hakuro e Kaede: marito o ex amante secondo le fonti, e
 * Kaede non ha scheda, quindi resta il solo padre di Momiji.
 */
export const tsrFamily: Record<string, FamilyLinks> = {
  rigur: p(['rigurd']),
  gabiru: p(['abil']),
  souka: p(['abil']),
  geld: p(['orc-disaster']),
  momiji: p(['hakuro']),
  'milim-nava': p(['veldanava']),
  'elen-grimwald': p(['elalude-grimwald']),
  youm: s('mjurran'),
};
