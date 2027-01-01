import { familyKit, type FamilyLinks } from '../shared/familyKit';

const { p, s } = familyKit('char-tsr-');

/**
 * Genitori e coniugi (albero genealogico nella scheda personaggio): solo i legami dichiarati fra personaggi con
 * scheda. Fratelli e sorelle sono ricavati da `familyTree` solo dai genitori comuni (Gabiru/Souka): i legami fra
 * Benimaru e Shuna, Veldora/Velzard e Louis/Roy restano nelle `relationships`, perché i genitori non hanno scheda,
 * come il legame nonno/nipote fra Granville e Mariabel, quello fra Edmaris ed Edward o fra le gemelle Frey e Nazim.
 * Hakuro e Kaede: marito o ex amante secondo le fonti, quindi genitori di Momiji ma non coniugi.
 */
export const tsrFamily: Record<string, FamilyLinks> = {
  rigur: p(['rigurd']),
  gabiru: p(['abil']),
  souka: p(['abil']),
  geld: p(['orc-disaster']),
  momiji: p(['hakuro', 'kaede']),
  'milim-nava': p(['veldanava', 'lucia-nasca']),
  'elmesia-el-ru-thalion': p(['sylvia']),
  'elen-grimwald': p(['elalude-grimwald']),
  youm: s('mjurran'),
  'granville-rozzo': s('maria-rozzo'),
  veldanava: s('lucia-nasca'),
};
