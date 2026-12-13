import type { Location } from '@/types';

/**
 * Collegamenti narrativi dei luoghi minori del dataset One Piece.
 *
 * I luoghi (sotto-mappe, isole citate) erano stati definiti con la sola nazione: qui si aggiungono, in modo
 * centralizzato, archi, personaggi presenti ed eventi che li coinvolgono davvero (verificati sul manga).
 * Il merge è additivo — unisce gli array senza sovrascrivere quanto già dichiarato — e non tocca i testi.
 * Ogni id referenziato esiste nel dataset (verificato da `validate:data`).
 */
interface LocationLinkPatch {
  characterIds?: string[];
  arcIds?: string[];
  eventIds?: string[];
}

const c = (...ids: string[]) => ids.map((i) => `char-op-${i}`);
const a = (...ids: string[]) => ids.map((i) => `arc-op-${i}`);
const e = (...ids: string[]) => ids.map((i) => `evt-op-${i}`);

const P = (arcs?: string[], chars?: string[], events?: string[]): LocationLinkPatch => ({
  ...(arcs ? { arcIds: a(...arcs) } : {}),
  ...(chars ? { characterIds: c(...chars) } : {}),
  ...(events ? { eventIds: e(...events) } : {}),
});

export const onepieceLocationLinks: Record<string, LocationLinkPatch> = {
  /* ---------- Isole e regni citati ---------- */
  'loc-op-island-rare-animals': P(['syrup-village'], ['luffy', 'nami']), // incontro con Gaimon (cap. 22)
  'loc-op-erumalu': P(undefined, ['vivi', 'luffy']),
  'loc-op-weatheria': P(undefined, ['nami']),
  'loc-op-baldimore': P(undefined, ['franky', 'vegapunk']),
  'loc-op-kano-country': P(undefined, ['chinjao']),
  'loc-op-torino-kingdom': P(undefined, ['chopper']),
  'loc-op-foodvalten': P(undefined, ['whitebeard', 'big-mom']),
  'loc-op-namakura-island': P(undefined, ['brook']),

  /* ---------- Skypiea ---------- */
  'loc-op-sky-heavens-gate': P(['skypiea'], ['luffy', 'nami']),
  'loc-op-sky-cloud-end': P(['skypiea']),
  'loc-op-sky-giant-jack': P(['skypiea'], ['luffy']),
  'loc-op-sky-ordeals': P(['skypiea'], undefined, ['upper-yard-ordeals']),
  'loc-op-sky-vearth': P(['skypiea'], ['wiper']),
  'loc-op-sky-maxim': P(['skypiea'], ['luffy']),
  'loc-op-sky-lovely-street': P(['skypiea'], ['pagaya']),

  /* ---------- Dressrosa ---------- */
  'loc-op-dr-acacia': P(['dressrosa'], ['luffy']),
  'loc-op-dr-tontatta': P(['dressrosa'], ['leo', 'mansherry', 'gancho']),
  'loc-op-dr-sunflower': P(['dressrosa']),
  'loc-op-dr-toy-house': P(['dressrosa']),
  'loc-op-dr-flower-hill': P(['dressrosa']),

  /* ---------- Wano ---------- */
  'loc-op-wn-hakumai': P(['wano']),
  'loc-op-wn-kibi': P(['wano']),
  'loc-op-wn-bakura': P(['wano']),
  'loc-op-wn-amigasa': P(['wano']),
  'loc-op-wn-okobore': P(['wano']),
  'loc-op-wn-mt-atama': P(['wano']),

  /* ---------- Totland e Germa ---------- */
  'loc-op-tl-seducing-woods': P(['whole-cake'], ['luffy', 'nami', 'chopper', 'brook']),
  'loc-op-tl-prisoner-library': P(['whole-cake'], ['mont-dor']),
  'loc-op-gk-snail-ships': P(['whole-cake'], ['judge']),
  'loc-op-gk-barracks': P(['whole-cake'], ['judge']),
  'loc-op-gk-sora': P(['whole-cake'], ['sora']),

  /* ---------- Alabasta ---------- */
  'loc-op-al-sandora': P(['alabasta']),
  'loc-op-katorea': P(undefined, ['vivi']),
  'loc-op-al-spiders-cafe': P(['alabasta'], ['daz-bones', 'miss-doublefinger', 'bon-clay', 'mr-4', 'miss-merry-christmas']),
  'loc-op-al-desert': P(['alabasta'], ['luffy', 'vivi']),

  /* ---------- Sabaody ---------- */
  'loc-op-sb-park': P(['sabaody']),
  'loc-op-sb-marine-base': P(['sabaody']),
  'loc-op-sb-lawless': P(['sabaody'], ['luffy']),
  'loc-op-sb-mangroves': P(['sabaody'], ['luffy']),
  'loc-op-sb-grove-13': P(['sabaody']),
  'loc-op-sb-chambord': P(['sabaody']),
  'loc-op-sb-auction-house': P(['sabaody'], ['charloss', 'camie']),

  /* ---------- Marineford ---------- */
  'loc-op-mf-walls': P(['marineford'], undefined, ['marineford-war']),
  'loc-op-mf-justice-tower': P(['marineford']),
  'loc-op-mf-frozen-bay': P(['marineford']),
  'loc-op-mf-drawbridges': P(['marineford'], undefined, ['marineford-war']),

  /* ---------- Egghead ---------- */
  'loc-op-eg-vegaforce': P(['egghead'], undefined, ['egghead-attack']),
  'loc-op-eg-frontier-gate': P(['egghead'], undefined, ['egghead-attack']),

  /* ---------- Isola degli Uomini-Pesce ---------- */
  'loc-op-fm-coral-hill': P(['fishman-island']),
  'loc-op-fm-gyoverly': P(['fishman-island']),
  'loc-op-fm-mermaid-cove': P(['fishman-island'], ['camie']),

  /* ---------- Impel Down ---------- */
  'loc-op-id-entrance': P(['impel-down'], ['hannyabal', 'sadi']),
  'loc-op-id-l1': P(['impel-down'], ['luffy']),
  'loc-op-id-l2': P(['impel-down']),
  'loc-op-id-l3': P(['impel-down'], ['luffy']),
  'loc-op-id-l5': P(['impel-down'], ['luffy']),

  /* ---------- Enies Lobby ---------- */
  'loc-op-el-gates': P(['enies-lobby'], undefined, ['el-gates-justice']),
  'loc-op-el-bridge': P(['enies-lobby'], ['luffy', 'robin']),
  'loc-op-el-courthouse': P(['enies-lobby']),
  'loc-op-el-station': P(['enies-lobby'], ['robin', 'lucci']),

  /* ---------- Water Seven ---------- */
  'loc-op-ws-dock1': P(['water-seven']),
  'loc-op-ws-blue-station': P(['water-seven'], ['kokoro']),
  'loc-op-ws-aqua-laguna': P(['water-seven']),

  /* ---------- Thriller Bark ---------- */
  'loc-op-tb-forest': P(['thriller-bark'], ['luffy']),
  'loc-op-tb-graveyard': P(['thriller-bark'], ['moria']),
  'loc-op-tb-wonder-garden': P(['thriller-bark']),
  'loc-op-tb-brook-room': P(['thriller-bark']),

  /* ---------- Zou ---------- */
  'loc-op-zo-right-belly': P(['zou']),
  'loc-op-zo-guardians': P(['zou'], undefined, ['fight-jack-minks']),
  'loc-op-zo-spine': P(['zou'], ['zunesha']),

  /* ---------- Punk Hazard ---------- */
  'loc-op-ph-fire': P(['punk-hazard'], undefined, ['ph-dragon']),
  'loc-op-ph-ice': P(['punk-hazard'], ['brownbeard']),
  'loc-op-ph-biscuits-room': P(['punk-hazard']),
  'loc-op-ph-gas-lake': P(['punk-hazard'], undefined, ['ph-caesar-gas']),

  /* ---------- Amazon Lily ---------- */
  'loc-op-am-arena': P(['amazon-lily'], ['hancock']),
  'loc-op-am-bath': P(['amazon-lily'], ['luffy', 'hancock']),
  'loc-op-am-village': P(['amazon-lily'], ['hancock']),
  'loc-op-am-forest': P(['amazon-lily'], ['luffy']),

  /* ---------- Drum ---------- */
  'loc-op-dm-rockies': P(['drum'], ['kureha', 'luffy']),
  'loc-op-dm-bighorn': P(['drum']),
  'loc-op-dm-cocoa-weed': P(['drum']),
  'loc-op-dm-robelle': P(['drum']),
  'loc-op-dm-gyasta': P(['drum']),

  /* ---------- Mary Geoise, Dawn Island, Loguetown ---------- */
  'loc-op-mg-slaves': P(undefined, undefined, ['fisher-tiger-raid']),
  'loc-op-mg-red-port': P(['reverie'], undefined, ['reverie']),
  'loc-op-dw-goa': P(undefined, undefined, ['sabo-shot']),
  'loc-op-lt-main-street': P(['loguetown'], ['luffy']),
  'loc-op-lt-port': P(['loguetown']),

  /* ---------- Jaya ---------- */
  'loc-op-jy-cricket-house': P(['jaya'], ['cricket']),
  'loc-op-jy-knock-up': P(['skypiea'], undefined, ['sky-knock-up']),
  'loc-op-jy-south-half': P(['jaya', 'skypiea']),
  'loc-op-jy-bar': P(['jaya'], ['luffy', 'bellamy'], ['jaya-bellamy']),

  /* ---------- Ohara e God Valley ---------- */
  'loc-op-oh-archaeology': P(['ohara']),
  'loc-op-oh-lake': P(['ohara'], ['saul', 'aokiji']),
  'loc-op-oh-olvia-lab': P(['ohara']),
  'loc-op-gv-village': P(['god-valley'], undefined, ['god-valley-incident']),
  'loc-op-gv-forest': P(['god-valley'], undefined, ['god-valley-incident']),
};

const uniq = (...lists: (string[] | undefined)[]): string[] | undefined => {
  const merged = [...new Set(lists.flatMap((l) => l ?? []))];
  return merged.length ? merged : undefined;
};

/** Aggancia ai luoghi i collegamenti centralizzati (additivo, senza duplicati). */
export function withLocationLinks(locations: Location[]): Location[] {
  return locations.map((l) => {
    const patch = onepieceLocationLinks[l.id];
    if (!patch) return l;
    const characterIds = uniq(l.characterIds, patch.characterIds);
    const arcIds = uniq(l.arcIds, patch.arcIds);
    const eventIds = uniq(l.eventIds, patch.eventIds);
    return {
      ...l,
      ...(characterIds ? { characterIds } : {}),
      ...(arcIds ? { arcIds } : {}),
      ...(eventIds ? { eventIds } : {}),
    };
  });
}
