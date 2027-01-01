/**
 * Eventi già esistenti marcati per i filtri della mappa (`WorldConfig.mapMarkers`, vedi `worlds.ts`).
 * Un evento è marcato solo se la sua descrizione lo dice; i marcatori si accendono sui luoghi degli eventi collocati.
 * Il terzo filtro usa il tag `morte`, già presente negli eventi.
 */
export const tsrMarkerTags: Record<string, string[]> = {
  // Rimuru dà un nome a un mostro, a un demone o a un'intera tribù, che così evolve.
  'nome-dato': [
    'evt-tsr-pact-with-veldora', 'evt-tsr-goblin-village-defense', 'evt-tsr-ogres-receive-names',
    'evt-tsr-jura-forest-alliance', 'evt-tsr-veldora-released', 'evt-tsr-kumara-named', 'evt-tsr-black-numbers-founded',
  ],
  // Tempest stringe un'alleanza, un trattato, una pace o un accordo fra popoli e Paesi.
  patto: [
    'evt-tsr-jura-forest-alliance', 'evt-tsr-treaty-with-gazel', 'evt-tsr-trade-with-eurazania',
    'evt-tsr-alliance-with-dwargon', 'evt-tsr-monster-human-summit', 'evt-tsr-peace-with-lubelius',
    'evt-tsr-alliance-with-tengu', 'evt-tsr-tempest-joins-council', 'evt-tsr-masayuki-becomes-emperor',
  ],
};
