/**
 * Eventi già esistenti marcati per i filtri della mappa (`WorldConfig.mapMarkers`, vedi `worlds.ts`).
 * Un evento è marcato solo se la sua descrizione lo dice; i marcatori si accendono solo sui luoghi degli eventi
 * collocati (`locationId`): gli eventi senza luogo restano marcati ma non compaiono sulla mappa.
 * I tag hanno nomi propri (`morte`, `apertura-gate`, `ombra-estratta`) per non confondersi con i tag tematici
 * già presenti negli eventi (`gate`, `ombre`, ...).
 */
export const slMarkerTags: Record<string, string[]> = {
  // Morte di un personaggio con scheda (o della sua forma precedente, es. Kim Chul → Iron, Re delle Formiche → Beru).
  morte: [
    'evt-sl-red-gate-incident', 'evt-sl-jeju-fourth-raid-goto-dies', 'evt-sl-ant-king-beru',
    'evt-sl-legia-king-of-giants-killed', 'evt-sl-hwang-dongsoo-becomes-greed', 'evt-sl-christopher-reed-killed',
    'evt-sl-go-gunhee-killed-woo-jinchul-chairman', 'evt-sl-monarchs-close-in-on-jinwoo',
    'evt-sl-jinwoo-kills-rakan-and-sillad', 'evt-sl-ilhwan-dies-in-jinwoos-arms', 'evt-sl-rulers-kill-antares',
  ],
  // Un Gate si apre, compare o si trasforma (Red Gate).
  'apertura-gate': [
    'evt-sl-gates-appear', 'evt-sl-kamish-first-s-rank-gate', 'evt-sl-red-gate-incident',
    'evt-sl-guild-gate-turns-red-kargalgan', 'evt-sl-tokyo-s-rank-gate-appears', 'evt-sl-jinwoo-crosses-to-japan',
    'evt-sl-seoul-gate-and-shadow-army',
  ],
  // Jinwoo estrae o risveglia un'ombra con scheda.
  'ombra-estratta': [
    'evt-sl-igris-first-shadow', 'evt-sl-red-gate-incident', 'evt-sl-tank-joins',
    'evt-sl-ant-king-beru', 'evt-sl-hwang-dongsoo-becomes-greed',
  ],
};
