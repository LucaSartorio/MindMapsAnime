import type { CharacterAppearance } from '@/types';
import { appearanceKit, fc } from '../shared/appearanceKit';

const { a } = appearanceKit();

/** Ombra: corpo e armatura dei soldati d'ombra sono resi come una sagoma scura con occhi viola (S53, S3). */
const SHADOW = '#26232f';

/**
 * Aspetto dei personaggi principali per i ritratti SVG generati: disegni propri ricostruiti SOLO da
 * descrizioni testuali (S3, S4, S53-S56 nel manifest); i dettagli senza fonte sono omessi (il kit ricade
 * sui valori neutri). Le fonti di dettaglio sono wiki/guide di community (S53-S55, S25-like): tutto
 * `needs_verification`, da riconfrontare con il webtoon (vedi ledger). Per chi ha un aspetto
 * «a riposo» e uno «in potere» (occhi che brillano) si usa quello a riposo. Il webtoon è a colori ma qui
 * non si trae nulla dalle immagini. Chiave = id senza `char-sl-`.
 *
 * Senza voce (restano al motivo del mondo): Bellion (nessuna descrizione fisica consultata).
 */
export const slAppearance: Record<string, CharacterAppearance> = {
  // --- Famiglia Sung ---
  // Capelli neri con frangia all'altezza degli occhi, occhi grigi, corporatura alta; abiti scuri / cappotti lunghi (S54, S53).
  'sung-jinwoo': a('black', 'short', {
    eyes: 'gray',
    face: fc('male sharp thin neutral'),
    clothes: 'coat',
    outfit: '#1f1f27',
  }),
  // Capelli castani (nel manga; viola nell'anime) raccolti in coda con ciuffi ai lati, carnagione chiara (S54).
  'sung-jinah': a('brown', 'ponytail', { skin: 'fair', face: fc('female round normal smile') }),
  // Mezza età, occhi neri, capelli ricci scuri, un po' di barba (S53); lo stile ricciolo non esiste nel kit: «messy».
  'sung-ilhwan': a('black', 'messy', { eyes: 'black', face: fc('male narrow thick neutral') }),

  // --- Hunter coreani ---
  // Caschetto biondo corto, occhi grigi; in raid armatura rossa (S53, S54).
  'cha-hae-in': a('blond', 'bob', {
    eyes: 'gray',
    clothes: 'armor',
    outfit: '#a52c2c',
    outfit2: '#7a1f1f',
    face: fc('female sharp normal neutral'),
  }),
  // Capelli color crema rasati sui lati, occhi grigi, viso da ragazzo (S54): «buzz» è l'approssimazione più vicina.
  'yoo-jinho': a('#ecd48c', 'buzz', { eyes: 'gray', face: fc('male round normal smile') }),
  // Capelli biondo scuro all'indietro con una ciocca ribelle, occhi neri; abito nero (S54). Fonti discordanti sul colore (ledger).
  'woo-jinchul': a('#c9a45a', 'slick', {
    eyes: 'black',
    clothes: 'suit',
    outfit: '#1c1c22',
    face: fc('male sharp normal neutral'),
  }),
  // Anziano muscoloso, capelli grigi, occhi grigio-verdi, molte vecchie cicatrici, abbigliamento formale (S54, S56).
  'go-gunhee': a('gray', 'short', {
    eyes: '#7f9a8a',
    marks: ['scar_cheek'],
    clothes: 'suit',
    outfit: '#25262e',
    face: fc('square narrow thick neutral'),
  }),
  // Capelli a punte e occhi arancioni, basette, canini evidenti, smoking nero (S54).
  'baek-yoonho': a('orange', 'spiky', {
    eyes: 'orange',
    clothes: 'suit',
    outfit: '#18181c',
    face: fc('square sharp thick grin'),
  }),
  // Magro, capelli rossi a tendina, completo (S55); occhi non descritti: default.
  'choi-jongin': a('red', 'swept', { clothes: 'suit', outfit: '#6a5a44', face: fc('male narrow thin smile') }),

  // --- Hunter stranieri ---
  // Capelli lunghi biondi, pizzetto biondo, occhi rossi, tatuaggi neri, enorme (S54): i tatuaggi non sono rappresentabili.
  'thomas-andre': a('blond', 'long', {
    eyes: 'red',
    marks: ['beard'],
    face: fc('square sharp thick grin'),
  }),
  // Capelli neri rasati, maglietta rossa in borghese (S54); occhi rossi solo quando usa il potere: non usati.
  'hwang-dongsoo': a('black', 'buzz', { clothes: 'tshirt', outfit: '#b42b2b', face: fc('square sharp thick neutral') }),
  // Capelli neri arruffati, barba nera curata (S54).
  'goto-ryuji': a('black', 'messy', { marks: ['beard'], face: fc('male sharp thick neutral') }),

  // --- Ombre ---
  // Armatura nera con piumetto rosso che si estende dall'elmo (S3, S53). L'elmo è reso come testa scura
  // senza volto (pelle = colore dell'armatura, occhi viola stretti), il piumetto come «capelli» (sagoma propria).
  igris: a('#b3262e', 'bald', {
    skin: SHADOW,
    eyes: 'violet',
    clothes: 'armor',
    outfit: SHADOW,
    outfit2: '#3a3646',
    hairBack: 'M45 26 C38 10 52 -1 70 6 C61 9 58 16 57 26 Z',
    face: fc('male narrow none none none'),
  }),
  // Formica (re delle formiche); come le altre ombre ha fluorescenza viola e occhi al neon (S3, S53). Il kit ha le
  // antenne ma nessuna sagoma «insetto»: figura approssimata (senza capelli, antenne, pelle scura).
  beru: a(undefined, 'bald', {
    skin: SHADOW,
    eyes: 'violet',
    marks: ['antennae'],
    face: fc('male sharp angry neutral none'),
  }),

  // --- Monarchi ---
  // Forma d'ombra: capelli viola come fiamme, occhi viola, due corna nere, artigli, armatura nera con mantello lungo (S54).
  ashborn: a('purple', 'long_spiky', {
    eyes: 'violet',
    marks: ['horns'],
    accent: '#26232f',
    clothes: 'cloak',
    outfit: '#1b1a22',
    outfit2: '#26232f',
    face: fc('male sharp angry neutral'),
  }),
  // Forma umana: uomo maturo robusto, lunghi capelli rossi, barba corta rossa, occhi cremisi, armatura rossastra con colletto alto (S4, S54).
  antares: a('red', 'long', {
    eyes: 'crimson',
    marks: ['beard'],
    clothes: 'armor',
    outfit: '#b08080',
    outfit2: '#8a5a4a',
    face: fc('male sharp thick neutral'),
  }),
  // Demone dalla pelle grigia, occhi bianchi, capelli come fiamma pallida, quattro corna (ne esistono due nel kit), armatura giallo pallido ed elmo grigio (S54).
  baran: a('white', 'long_spiky', {
    skin: '#8e929c',
    eyes: 'white',
    marks: ['horns'],
    clothes: 'armor',
    outfit: '#d8c98a',
    outfit2: '#8e929c',
    face: fc('square sharp angry neutral'),
  }),
  // Gigante dalla pelle grigio-azzurra, lunghi capelli neri spettinati, barba rada, occhi rossi, solo un perizoma bianco (S54).
  legia: a('black', 'long', {
    skin: '#8fa0b4',
    eyes: 'red',
    marks: ['beard'],
    clothes: 'shirtless',
    face: fc('square sharp angry grin'),
  }),
};
