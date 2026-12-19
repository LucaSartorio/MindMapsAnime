// Tipi generici per Mappe Interattive
// Pensati per essere riutilizzabili da qualsiasi opera (Naruto, One Piece, HxH, ...)

import type { Localizable, SupportedLocale } from './i18n';

export type { Localizable } from './i18n';
export type { LocalizedText, SupportedLocale } from './i18n';

export type WorldStatus = 'available' | 'coming_soon' | 'hidden';

export type LocationType =
  | 'village'
  | 'city'
  | 'nation'
  | 'landmark'
  | 'battlefield'
  | 'hideout'
  | 'sacred_place'
  | 'training_area'
  | 'region'
  | 'ruins'
  | 'bridge'
  | 'forest'
  | 'mountain'
  | 'cave'
  // --- Dragon Ball: luoghi cosmici (pianeti, dimensioni/aldilà) ---
  | 'planet'
  | 'dimension';

export type Importance = 'main' | 'secondary' | 'minor';

export type CanonStatus =
  | 'canon'
  | 'anime_only'
  | 'movie'
  | 'filler'
  | 'novel'
  | 'uncertain';

export type ReferenceStatus =
  | 'verified'
  | 'needs_verification'
  | 'unknown';

export type CharacterStatus =
  | 'alive'
  | 'deceased'
  | 'unknown'
  | 'varies_by_era';

/**
 * Importanza del personaggio nell'opera.
 * Usata per filtri e gerarchia visiva nell'archivio.
 */
export type CharacterImportance =
  | 'main'
  | 'major'
  | 'supporting'
  | 'minor'
  | 'background';

/**
 * Ruoli narrativi universali. Le `Character.role` sono `string` libere: questi
 * sono i ruoli "noti" con etichetta localizzata di default (vedi
 * `getCharacterRoleLabel`). I ruoli specifici di un'opera (es. Naruto: kage,
 * jinchuriki, akatsuki) si etichettano via `WorldConfig.characterRoles`.
 */
export type CharacterRole =
  | 'protagonist'
  | 'antagonist'
  | 'supporting'
  | 'mentor'
  | 'villain'
  | 'ally'
  | 'neutral'
  | 'background';

export type FactionType =
  | 'clan'
  | 'organization'
  | 'village'
  | 'army'
  | 'group';

/* --------------------------- Ninja Rank ---------------------------- */

/**
 * Gradi "noti" di Naruto, usati come etichette di default da
 * `getNinjaRankLabel`. Il campo `Character.ninjaRank` è una `string` libera:
 * ogni mondo definisce il proprio sistema di gradi via
 * `WorldConfig.characterRank`.
 */
export type NinjaRank =
  | 'academy_student'
  | 'genin'
  | 'chunin'
  | 'tokubetsu_jonin'
  | 'jonin'
  | 'anbu'
  | 'sannin'
  | 'kage'
  | 'missing_nin'
  | 'other';

/* ------------------------------ Razza / specie ------------------------------ */

/**
 * Razze/specie "note", usate come etichette di default da `getRaceLabel`.
 * Il campo `Character.race` è una `string` libera: qualsiasi mondo può
 * popolarlo con un id proprio (fallback: `humanizeId`). Introdotto per
 * Dragon Ball (Saiyan, Namecciano, Majin, …) ma riutilizzabile da altri mondi.
 */
export type Race =
  | 'saiyan'
  | 'homunculus'
  | 'saiyan_hybrid'
  | 'human'
  | 'namekian'
  | 'majin'
  | 'android'
  | 'demon'
  | 'angel'
  | 'god_of_destruction'
  | 'kaioshin'
  | 'frost_demon'
  | 'dragon'
  | 'alien'
  | 'fusion'
  | 'divine_entity'
  | 'tuffle'
  | 'machine_mutant'
  | 'cerealian'
  | 'animal'
  | 'monster'
  | 'eldian'
  | 'ackerman'
  | 'marleyan'
  | 'hizurian'
  | 'shinigami'
  | 'quincy'
  | 'fullbringer'
  | 'mod_soul'
  | 'hollow'
  | 'visored'
  | 'bount'
  | 'arrancar'
  | 'cursed_corpse'
  | 'cursed_spirit'
  | 'incarnated'
  | 'cursed_womb'
  | 'shikigami'
  | 'dwarf_hybrid'
  | 'devil'
  | 'elf'
  | 'spirit'
  | 'unknown';

/* ------------------------------ Jutsu ------------------------------ */

export type JutsuType =
  | 'ninjutsu'
  | 'taijutsu'
  | 'genjutsu'
  | 'fuinjutsu'
  | 'senjutsu'
  | 'kenjutsu'
  | 'ijutsu'
  | 'hiden'
  | 'doujutsu'
  | 'tailed_beast'
  | 'cooperation'
  // --- Hunter x Hunter · Nen ---
  // Categoria di Nen ("Hatsu") + un valore generico per i fondamentali
  // (Ten, Zetsu, Ren, Hatsu, Gyo, In, En, Shu, Ko, Ken, Ryu).
  | 'nen'
  | 'enhancement'
  | 'transmutation'
  | 'conjuration'
  | 'emission'
  | 'manipulation'
  | 'specialization';

export type ChakraNature =
  | 'fire'
  | 'water'
  | 'earth'
  | 'lightning'
  | 'wind'
  | 'yin'
  | 'yang'
  | 'yin_yang'
  | 'wood'
  | 'ice'
  | 'lava'
  | 'boil'
  | 'magnet'
  | 'explosion'
  | 'storm'
  | 'dust'
  | 'scorch'
  | 'crystal'
  | 'dark'
  | 'swift'
  | 'steel'
  | 'shadow'
  | 'sand';

export type HandSeal =
  | 'Bird'
  | 'Boar'
  | 'Dog'
  | 'Dragon'
  | 'Hare'
  | 'Horse'
  | 'Monkey'
  | 'Ox'
  | 'Ram'
  | 'Rat'
  | 'Serpent'
  | 'Tiger'
  | 'Tiger-Horse-Dog'
  | 'None';

export type JutsuClassification =
  | 'kekkei_genkai'
  | 'kekkei_mora'
  | 'space_time'
  | 'medical'
  | 'barrier'
  | 'clone'
  | 'transformation'
  | 'summoning'
  | 'sealing'
  | 'cursed_seal'
  | 'senjutsu'
  | 'tailed_beast'
  | 'dojutsu'
  | 'reincarnation'
  | 'supplementary'
  | 'offensive'
  | 'defensive';

/* ------------------------------ Boundaries / Regioni ------------------------------ */

export type BoundaryType =
  | 'great_nation'
  | 'minor_nation'
  | 'region'
  | 'island'
  | 'special_area'
  | 'unknown';

/**
 * MapBoundary: path SVG cliccabile per una nazione/regione del mondo.
 * Coordinate nel sistema del viewBox della mappa di riferimento
 * (per Naruto: 1500 x 882.2204).
 */
export interface MapBoundary {
  id: string;
  worldId: string;
  mapLevelId: string;
  /** Slug usato per chiavi/lookup */
  slug: string;
  name: string;
  /** Nome localizzato per UI (opzionale). */
  localizedName?: Localizable;
  japaneseName?: string;
  type: BoundaryType;
  canonStatus: CanonStatus;
  referenceStatus: ReferenceStatus;
  /** Attributo `d` del path SVG che delimita il territorio */
  svgPathD: string;
  /** Punto consigliato per la label/centratura, in coord. viewBox */
  labelPosition: { x: number; y: number };
  /** Eventuale riferimento alla `Nation` corrispondente */
  nationId?: string;
  relatedLocationIds?: string[];
  relatedCharacterIds?: string[];
  relatedArcIds?: string[];
  relatedEventIds?: string[];
  descriptionShort: Localizable;
  descriptionLong?: Localizable;
  /** Colore principale del territorio (riempimento overlay) */
  color?: string;
  tags?: string[];
}

/* ------------------------------ Tema mondo ------------------------------ */

export interface WorldTheme {
  /** Colore primario CSS (es. hex o nome tailwind custom) */
  primary: string;
  /** Colore secondario di accento */
  accent: string;
  /** Colore alert/evidenza */
  highlight: string;
  /** Colore sfondo specifico (opzionale, fallback al tema dark globale) */
  background?: string;
  /**
   * Fattore di scala del logo sulla card della homepage (default 1).
   * Serve a uniformare l'impatto visivo di loghi con margini interni
   * diversi: es. un logo con molto spazio trasparente attorno può usare
   * 1.15-1.3 per "pareggiare" gli altri. Non incide sul layout, è solo
   * un transform: scale() applicato all'immagine.
   */
  logoScale?: number;
}

/* ------------------------------ Asset ------------------------------ */

export interface AssetReference {
  id: string;
  worldId: string;
  /** Nome leggibile dell'asset */
  name: string;
  /** Tipo asset */
  kind: 'image' | 'svg' | 'audio' | 'map' | 'icon' | 'placeholder';
  /** Path locale (es. /assets/worlds/naruto/...) o esterno */
  url?: string;
  /** Autore o studio */
  author?: string;
  /** Licenza (es. CC-BY, fair use, placeholder) */
  license: string;
  /** Sorgente originale */
  source?: string;
  /** Note (localizzabili). */
  notes?: Localizable;
}

/* ------------------------------ SEO slug ------------------------------ */

/**
 * Campi opzionali per il sistema di slug SEO (`src/seo/slug.ts`). Di norma lo
 * slug si DERIVA dal nome inglese dell'entità: questi campi servono solo a
 * fissarlo (`slug`) o a non perdere gli URL dopo una rinomina (`previousSlugs`
 * → pagine di redirect generate al build).
 */
export interface SeoSlugFields {
  /** Slug pubblico fissato a mano (kebab-case ASCII). */
  slug?: string;
  /** Slug precedenti: generano un redirect permanente verso quello attuale. */
  previousSlugs?: string[];
}

/**
 * Registro degli slug PUBBLICATI di un mondo (`src/data/<world>/slugs.ts`,
 * generato da `npm run seo:slugs`). Una volta pubblicato uno slug è congelato:
 * tradurre o rinominare un'entità non cambia più il suo URL.
 */
export interface SeoSlugLock {
  /** categoria SEO → id entità → slug pubblicato. Mai rimuovere voci. */
  slugs: Record<string, Record<string, string>>;
  /** categoria SEO → slug precedente → id entità (redirect permanenti). */
  redirects?: Record<string, Record<string, string>>;
}

/* ------------------------------ Mondo / Anime ------------------------------ */

export interface AnimeWorld {
  id: string;
  /**
   * Id-slug interno e permanente del mondo (cartelle dati/asset, registry,
   * cursori). NON è necessariamente lo slug dell'URL: vedi `urlSlug`.
   */
  slug: string;
  /**
   * Segmento pubblico dell'URL (`/{lang}/{urlSlug}`), leggibile e separato da
   * trattini (es. `hunter-x-hunter`). Se assente coincide con `slug`.
   * È PERMANENTE: cambiarlo rompe URL indicizzati (serve un redirect).
   */
  urlSlug?: string;
  /**
   * Titolo dell'opera. `Localizable` perché molti titoli cambiano da lingua a
   * lingua (Attack on Titan → L'Attacco dei Giganti → 進撃の巨人), mentre altri
   * restano identici ovunque (Naruto, One Piece): in quel caso basta una
   * stringa semplice e vale per tutte le lingue.
   */
  title: Localizable;
  /** Sottotitolo. Può essere stringa o LocalizedText. */
  subtitle?: Localizable;
  /** Descrizione del mondo. Può essere stringa o LocalizedText. */
  description: Localizable;
  status: WorldStatus;
  /** Asset di copertina (id di un AssetReference) */
  coverAssetId?: string;
  /** Tema visivo specifico del mondo */
  theme: WorldTheme;
  /** Map level di default da aprire */
  defaultMapLevelId?: string;
  /** Lista dei map level supportati */
  availableMapLevelIds: string[];
  tags: string[];
  metadata?: Record<string, string | number | boolean | null>;
  /**
   * Configurazione dinamica per-mondo (sistema di poteri, gradi, facet).
   * Rende la UI adattabile a ogni anime senza hardcoding di Naruto.
   */
  config?: WorldConfig;
  /**
   * Lingue AGGIUNTIVE (oltre alle sorgenti it/en) in cui il dataset del mondo
   * è tradotto con un overlay `src/data/<slug>/i18n/<lingua>.ts`. Solo per
   * queste lingue il mondo ha URL propri (`/es/naruto/...`): altrove i link
   * ricadono su `/en`. Vedi `src/data/shared/translations.ts` e docs/SEO.md.
   */
  translatedLocales?: readonly SupportedLocale[];
}

/* ------------------------------ Map Level ------------------------------ */

export interface MapLevel {
  id: string;
  worldId: string;
  /** Slug locale (es. "world", "konoha") */
  slug: string;
  name: string;
  localizedName?: Localizable;
  description?: Localizable;
  /** Mappa "padre" — utile per drill-down (world > nation > village) */
  parentLevelId?: string;
  /** Eventuale luogo che apre questo livello (es. Konoha apre sottomappa) */
  triggerLocationId?: string;
  /** Asset di sfondo opzionale */
  backgroundAssetId?: string;
  /** Dimensioni logiche del piano (per coordinate) */
  width: number;
  height: number;
}

/* ------------------------------ Nation ------------------------------ */

export interface Nation extends SeoSlugFields {
  id: string;
  worldId: string;
  name: string;
  /** Nome localizzato visualizzato in UI (opzionale, fallback su `name`). */
  localizedName?: Localizable;
  /** Nome locale/originale (romaji) o glossa: localizzabile se cambia con la lingua. */
  nameLocal?: Localizable;
  japaneseName?: string;
  /** Classificazione canon per la nazione */
  type?:
    | 'great_nation'
    | 'minor_nation'
    | 'neutral_land'
    | 'anime_only'
    | 'movie_only'
    | 'uncertain';
  description: Localizable;
  descriptionLong?: Localizable;
  capitalLocationId?: string;
  /** Villaggi nascosti che appartengono a questa nazione */
  hiddenVillageIds?: string[];
  relatedLocationIds?: string[];
  relatedArcIds?: string[];
  relatedEventIds?: string[];
  /** Boundary cliccabile associato (path SVG) */
  boundaryId?: string;
  /**
   * Posizione consigliata per la label di nazione sull'overlay (coord. viewBox
   * del world map). Usata dal layer "nomi nazioni" quando il mondo non ha
   * boundary con labelPosition (es. One Piece: i nomi dei Mari).
   */
  labelPosition?: { x: number; y: number };
  canonStatus?: CanonStatus;
  referenceStatus?: ReferenceStatus;
  color?: string;
  tags?: string[];
}

/* ------------------------------ Location ------------------------------ */

export interface Location extends SeoSlugFields {
  id: string;
  worldId: string;
  mapLevelId: string;
  name: string;
  /** Nome localizzato per UI. */
  localizedName?: Localizable;
  /** Nome locale/originale (romaji) o glossa: localizzabile se cambia con la lingua. */
  nameLocal?: Localizable;
  type: LocationType;
  /** Coordinate nella mappa (0..mapLevel.width) */
  x: number;
  y: number;
  shortDescription: Localizable;
  longDescription?: Localizable;
  nationId?: string;
  clanIds?: string[];
  characterIds?: string[];
  eventIds?: string[];
  arcIds?: string[];
  importance: Importance;
  /** Riferimenti manga/anime opzionali */
  mangaChapters?: string[];
  animeEpisodes?: string[];
  canonStatus?: CanonStatus;
  referenceStatus?: ReferenceStatus;
  /** Eventuale boundary di appartenenza */
  boundaryId?: string;
  /** Eventuale sottomappa esplorabile */
  subMapLevelId?: string;
  assetIds?: string[];
  /** Macro-serie / blocchi narrativi in cui compare il luogo. */
  series?: Series[];
  /** Eventuale Poneglyph presente/trovato/letto/rubato in questo luogo (One Piece). */
  poneglyph?: PoneglyphRef;
  tags?: string[];
}

/** Tipo di Poneglyph (One Piece). */
export type PoneglyphKind = 'road' | 'information' | 'rio';

/** Riferimento a un Poneglyph collocato in un luogo. */
export interface PoneglyphRef {
  kind: PoneglyphKind;
  /** Contesto: dove/quando è stato trovato, letto o rubato. */
  note?: Localizable;
  /** Traduzione / significato di ciò che vi è inciso. */
  inscription?: Localizable;
}

/* ------------------------------ Character ------------------------------ */

/** Una voce della progressione delle taglie di un personaggio. */
export interface BountyEntry {
  /** Importo della taglia in Berry (stringa formattata, es. "1.500.000.000"). */
  amount: string;
  /** Capitolo del manga in cui la taglia è mostrata. */
  mangaChapter?: string;
  /** Episodio dell'anime in cui la taglia è mostrata. */
  animeEpisode?: string;
  /** Contesto opzionale (es. "dopo Enies Lobby"). */
  note?: Localizable;
}

/**
 * Tipo di potenziamento di una `CharacterTransformation`: distingue una
 * trasformazione fisica vera e propria da un power-up/tecnica temporanea,
 * una fusione o uno stato speciale. Puramente descrittivo (badge in UI).
 */
export type TransformationKind = 'transformation' | 'power_up' | 'fusion' | 'state';

/**
 * Una trasformazione o power-up ottenuto da un personaggio (es. Dragon Ball:
 * Super Saiyan, Kaio-ken, Ultra Istinto…). Elencate su `Character.transformations`
 * in ordine cronologico/di potenza crescente tramite `order`.
 */
export interface CharacterTransformation {
  id: string;
  name: string;
  localizedName?: Localizable;
  /** Ordine cronologico/di potenza crescente (più basso = prima/più debole). */
  order: number;
  /** Trasformazione fisica, power-up temporaneo, fusione o stato speciale. */
  kind?: TransformationKind;
  description?: Localizable;
  /** Arco narrativo in cui viene ottenuta/mostrata per la prima volta. */
  arcId?: string;
  canonStatus?: CanonStatus;
}

/** Capigliature note del ritratto (stringa libera: un id ignoto ricade su `short`). */
export type HairStyle =
  | 'short'
  | 'spiky'
  | 'saiyan'
  | 'messy'
  | 'swept'
  | 'long'
  | 'long_spiky'
  | 'hime'
  | 'bob'
  | 'ponytail'
  | 'bun'
  | 'twin_tails'
  | 'slick'
  | 'buzz'
  | 'mohawk'
  | 'afro'
  | 'bald'
  | 'dome'
  | 'crest';

/** Segni distintivi / accessori del ritratto (stringa libera: un id ignoto è ignorato). */
export type PortraitMark =
  | 'headband'
  | 'strawhat'
  | 'hat'
  | 'bandana'
  | 'goggles'
  | 'glasses'
  | 'sunglasses'
  | 'eyepatch'
  | 'blindfold'
  | 'mask_lower'
  | 'scar_eye'
  | 'scar_cheek'
  | 'scar_nose'
  | 'stitches'
  | 'whiskers'
  | 'cheek_marks'
  | 'eye_lines'
  | 'forehead_mark'
  | 'forehead_tattoo'
  | 'third_eye'
  | 'horns'
  | 'antennae'
  | 'animal_ears'
  | 'halo'
  | 'crown'
  | 'earrings'
  | 'beard'
  | 'mustache'
  | 'fur_collar'
  | 'bone_fragment'
  | 'split_face'
  | 'cyclops';

/**
 * Aspetto simbolico di un personaggio, da cui si compone il ritratto SVG.
 * I colori sono nomi della palette (`PORTRAIT_COLORS` in `src/lib/portrait.ts`,
 * es. `black`, `blond`, `tan`) o hex. Tutto facoltativo.
 */
export interface CharacterAppearance {
  hair?: string;
  hairStyle?: HairStyle | (string & {});
  eyes?: string;
  skin?: string;
  outfit?: string;
  /** Colore di cappelli, fasce, segni sul viso… */
  accent?: string;
  marks?: (PortraitMark | (string & {}))[];
  /** `beast`: testa animale (pelo = `hair`); default umanoide. */
  species?: 'humanoid' | 'beast';
  /**
   * Ritratto DETTAGLIATO (se presente): volto anime con occhi/sopracciglia/naso/
   * bocca propri del personaggio, abiti veri e capigliatura disegnata a mano.
   * Destra/sinistra (`eyeL`/`eyeR`) sono dal punto di vista di chi guarda.
   */
  face?: PortraitFace;
  /** Abito: vest_open, robe, tank, overalls, suit, tshirt, coat, cloak, haori, jacket… */
  clothes?: string;
  /** Colori secondari dell'abito (camicia, cravatta, fodera…). */
  outfit2?: string;
  outfit3?: string;
  /** Sagome dei capelli disegnate a mano (path SVG nel viewBox 100×100): davanti e dietro la testa. */
  hairFront?: string;
  hairBack?: string;
  /** Ciocche: linee interne dei capelli (path SVG, solo tratto). */
  hairDetail?: string;
  /** Secondo colore dei capelli, sulla metà destra (capelli bicolore). */
  hair2?: string;
  /** Colore dell'occhio di destra quando differisce dal sinistro (es. Sharingan + Rinnegan). */
  eyes2?: string;
  /** Colore del collo di pelliccia (`fur_collar`), se diverso da `accent`. */
  fur?: string;
}

export interface PortraitFace {
  /** male (default) · female · round · square · long */
  shape?: string;
  /** round · sharp · big · small · narrow · closed · hidden */
  eyes?: string;
  eyeL?: string;
  eyeR?: string;
  /** normal · thick · angry · thin · raised · spiral · none */
  brows?: string;
  /** small · long · flat · none */
  nose?: string;
  /** grin · smile · neutral · smirk · lips · open */
  mouth?: string;
}

export interface Character extends SeoSlugFields {
  id: string;
  worldId: string;
  name: string;
  /**
   * Nome localizzato, quando cambia da lingua a lingua: i doppiaggi
   * rinominano molti personaggi (Crilin / Krillin / クリリン). Come per le
   * altre entità, `getEntityDisplayName` lo preferisce a `name`; se assente
   * si ricade su `japaneseName` (per il giapponese) e infine su `name`.
   */
  localizedName?: Localizable;
  /**
   * Soprannomi/varianti (es. "Yellow Flash", "Kyuubi no Naruto"). Un epiteto che
   * cambia da lingua a lingua è un `{ it, en }`; una stringa semplice vale per
   * tutte le lingue (è comunque traducibile dagli overlay: chiave `aliases[i]`).
   */
  aliases?: Localizable[];
  /** Nome locale/originale (romaji) o glossa: localizzabile se cambia con la lingua. */
  nameLocal?: Localizable;
  japaneseName?: string;
  /** Importanza narrativa (filtra archivio personaggi) */
  importance?: CharacterImportance;
  /**
   * Razza/specie del personaggio (libera; noti in `Race`). Es. Dragon Ball:
   * Saiyan, Namecciano, Majin, Androide… Etichetta risolta via `getRaceLabel`.
   */
  race?: string;
  /** Trasformazioni e power-up ottenuti (Dragon Ball: Super Saiyan, Kaio-ken…). */
  transformations?: CharacterTransformation[];
  /**
   * Ruoli narrativi (uno o più). String libera per essere adattabile a ogni
   * opera; etichetta risolta via `getCharacterRoleLabel` / `WorldConfig`.
   */
  role?: string[];
  villageLocationId?: string;
  nationId?: string;
  clanIds?: string[];
  factionIds?: string[];
  /** Team specifici (Team 7, Team Guy, Sound Four, ...) */
  teamIds?: string[];
  /** Grado/titolo descrittivo libero (es. "Hokage (Settimo)"), mostrato se manca `ninjaRank`. */
  rank?: Localizable;
  /**
   * Id del grado del personaggio (Naruto: grado ninja). String libera: ogni
   * mondo definisce i propri gradi e le etichette via `WorldConfig.characterRank`.
   */
  ninjaRank?: string;
  /**
   * Categoria del sistema di potere del mondo, se applicabile al personaggio.
   * Per Hunter x Hunter è la categoria Nen (enhancement, transmutation,
   * conjuration, emission, manipulation, specialization). Risolta in UI via
   * `getAbilityCategoryLabel`. Stringa libera per estensibilità tra mondi.
   */
  abilityCategory?: string;
  /** Generazione narrativa (es. "Konoha 11", "Sannin", "Founders") */
  generation?: string;
  gender?: string;
  firstMangaAppearance?: string;
  firstAnimeAppearance?: string;
  /**
   * Progressione delle taglie (One Piece): in ordine cronologico crescente,
   * con il capitolo/episodio in cui ciascuna taglia viene mostrata. L'ultima
   * voce è la taglia attuale.
   */
  bounties?: BountyEntry[];
  shortDescription: Localizable;
  longDescription?: Localizable;
  /** Abilità o tecniche caratteristiche (testo libero, localizzabile) */
  abilities?: Localizable[];
  /** Kekkei Genkai posseduti (nomi mostrati: localizzabili) */
  kekkeiGenkai?: Localizable[];
  /** Nature del chakra del personaggio. Se omesso, il selettore può
   * dedurlo dai jutsu collegati. Vedi `getCharacterChakraNatures`. */
  chakraNatures?: ChakraNature[];
  /** Jutsu noti (riferimenti a Jutsu.id) */
  jutsuIds?: string[];
  /** Contratti di evocazione */
  summons?: string[];
  /** Maestri */
  teachers?: string[];
  /** Allievi */
  students?: string[];
  /** Famiglia (parenti) */
  family?: string[];
  /** Genitori (biologici o adottivi): alimentano l'albero genealogico, insieme a `spouses`. */
  parents?: string[];
  /** Coniugi / compagni con cui ha avuto figli. */
  spouses?: string[];
  /**
   * Aspetto per il ritratto SVG generato (nessuna immagine reale): colori e
   * capigliatura simbolici, scritti in `src/data/<world>/appearance.ts`.
   */
  appearance?: CharacterAppearance;
  /** Alleati ricorrenti */
  allies?: string[];
  /** Nemici principali */
  enemies?: string[];
  locationIds?: string[];
  eventIds?: string[];
  arcIds?: string[];
  /** Route principali in cui il personaggio è coinvolto */
  routeIds?: string[];
  /** Relazioni narrative principali (mentore, rivale, ...) */
  relationships?: CharacterRelationship[];
  assetIds?: string[];
  status: CharacterStatus;
  canonStatus?: CanonStatus;
  referenceStatus?: ReferenceStatus;
  /** Macro-serie / blocchi narrativi in cui appare il personaggio. */
  series?: Series[];
  /** Curiosità da SBS / copertine (One Piece): fatti extra mostrati come elenco. */
  trivia?: Localizable[];
  tags?: string[];
}

export interface CharacterRelationship {
  targetCharacterId: string;
  /** Etichetta della relazione (localizzabile: mostrata nelle schede e nel grafo). */
  label: Localizable;
  notes?: string;
}

/* ------------------------------ Clan / Faction ------------------------------ */

export interface Faction extends SeoSlugFields {
  id: string;
  worldId: string;
  /** Tipo di fazione. String libera per nuovi mondi; i tipi "noti" sono in `FactionType`. */
  type: FactionType | (string & {});
  name: string;
  localizedName?: Localizable;
  /** Nome locale/originale (romaji) o glossa: localizzabile se cambia con la lingua. */
  nameLocal?: Localizable;
  japaneseName?: string;
  nationId?: string;
  villageLocationId?: string;
  description: Localizable;
  longDescription?: Localizable;
  signatureAbilities?: Localizable[];
  kekkeiGenkai?: Localizable;
  /** Jutsu / tecniche firma del clan o fazione (riferimenti a Jutsu.id) */
  jutsuIds?: string[];
  /** Leader / capi noti */
  leaderIds?: string[];
  characterIds?: string[];
  locationIds?: string[];
  eventIds?: string[];
  arcIds?: string[];
  /** Route collegate (route di fazione, es. spostamenti dell'Akatsuki) */
  routeIds?: string[];
  /** Organigramma: gruppi interni (divisioni, coppie, numeri, squadre). */
  structure?: FactionGroup[];
  /** Successioni di una carica (Hokage, capitani di una divisione…), in ordine. */
  succession?: FactionSuccession[];
  canonStatus?: CanonStatus;
  referenceStatus?: ReferenceStatus;
  /** Macro-serie / blocchi narrativi in cui è attivo il clan/fazione. */
  series?: Series[];
  tags?: string[];
}

/** Un membro dell'organigramma: un personaggio del dataset o un'etichetta, con il suo ruolo. */
export interface FactionMember {
  characterId?: string;
  label?: Localizable;
  role?: Localizable;
}

export interface FactionGroup {
  name: Localizable;
  members: FactionMember[];
  note?: Localizable;
}

export interface FactionSuccession {
  /** La carica (es. "Hokage", "Capitano della Quinta Divisione"). */
  title: Localizable;
  /** I titolari in ordine cronologico (`role` = nota sul mandato). */
  holders: FactionMember[];
}

/** Alias semantico: "clans" è solo una vista filtrata di Faction.type==='clan' */
export type Clan = Faction;

/* ------------------------------ Story Arc ------------------------------ */

export interface StoryArc extends SeoSlugFields {
  id: string;
  worldId: string;
  name: string;
  localizedName?: Localizable;
  saga?: Localizable;
  period?: Localizable;
  description: Localizable;
  longDescription?: Localizable;
  /** Ordine cronologico narrativo */
  order: number;
  locationIds?: string[];
  nationIds?: string[];
  boundaryIds?: string[];
  characterIds?: string[];
  clanIds?: string[];
  factionIds?: string[];
  eventIds?: string[];
  routeIds?: string[];
  mangaChapters?: string[];
  animeEpisodes?: string[];
  /** Alias di compatibilità: usare `canonStatus` preferibilmente. */
  canon: CanonStatus;
  canonStatus?: CanonStatus;
  referenceStatus?: ReferenceStatus;
  /** Macro-serie / blocchi narrativi a cui appartiene l'arco. */
  series?: Series[];
  tags?: string[];
}

/* ------------------------------ Timeline Event ------------------------------ */

export interface TimelineEvent {
  id: string;
  worldId: string;
  title: Localizable;
  description: Localizable;
  longDescription?: Localizable;
  /** Periodo narrativo (es. "Naruto Parte I") */
  period: Localizable;
  arcId?: string;
  /** Luogo principale (legacy). */
  locationId?: string;
  /** Tutti i luoghi coinvolti se l'evento si svolge in più posti. */
  locationIds?: string[];
  boundaryIds?: string[];
  nationIds?: string[];
  characterIds?: string[];
  clanIds?: string[];
  factionIds?: string[];
  routeIds?: string[];
  mangaChapters?: string[];
  animeEpisodes?: string[];
  /** Link YouTube dello scontro (mostra un player nel modale evento). */
  battleVideoUrl?: string;
  /** Esito dello scontro: chi combatte da che parte e chi vince (bilancio nella scheda personaggio). */
  battle?: BattleOutcome;
  /** Ordine cronologico numerico (più basso = prima) */
  order: number;
  /** Alias legacy; preferire `canonStatus`. */
  canon: CanonStatus;
  canonStatus?: CanonStatus;
  referenceStatus: ReferenceStatus;
  /** Macro-serie / blocchi narrativi in cui rientra l'evento. */
  series?: Series[];
  tags?: string[];
}

/**
 * Esito di uno scontro. `sides` = i personaggi di ogni schieramento (tutti
 * presenti in `characterIds`); `winner` = indice dello schieramento vincitore.
 * Senza vincitore: `result` dice se è finito in parità o è stato interrotto.
 */
export interface BattleOutcome {
  sides: string[][];
  winner?: number;
  result?: 'draw' | 'interrupted';
  note?: Localizable;
}

/* ------------------------------ Routes / Percorsi ------------------------------ */

export interface RouteStep {
  /** Posizione nello step (1-indexed) */
  order: number;
  locationId: string;
  /** id step opzionale per riferimento esterno */
  id?: string;
  eventId?: string;
  arcId?: string;
  label?: Localizable;
  /** Titolo dello step in UI; se assente usa label */
  title?: Localizable;
  description?: Localizable;
  approximateTimeLabel?: Localizable;
  canonStatus?: CanonStatus;
  referenceStatus?: ReferenceStatus;
  notes?: Localizable;
}

export type RouteType =
  | 'narrative'
  | 'character'
  | 'faction'
  | 'war_front'
  | 'training'
  | 'mission';

export type RouteLineStyle = 'solid' | 'dashed' | 'dotted';

export interface Route extends SeoSlugFields {
  id: string;
  worldId: string;
  type?: RouteType;
  name: string;
  localizedName?: Localizable;
  /** Raggruppamento tematico del percorso (es. "Storia principale", "Supernove"). */
  group?: Localizable;
  description: Localizable;
  longDescription?: Localizable;
  /** Personaggio o gruppo protagonista del percorso (legacy). */
  protagonistCharacterIds: string[];
  /** Alias semantico per `protagonistCharacterIds` quando preferito. */
  primaryCharacterIds?: string[];
  relatedCharacterIds?: string[];
  /** Arco narrativo principale */
  arcId?: string;
  relatedArcIds?: string[];
  relatedEventIds?: string[];
  relatedLocationIds?: string[];
  steps: RouteStep[];
  color?: string;
  lineStyle?: RouteLineStyle;
  mangaChapters?: string[];
  animeEpisodes?: string[];
  canonStatus?: CanonStatus;
  referenceStatus?: ReferenceStatus;
  tags?: string[];
}

/* ------------------------------ Teams ------------------------------ */

/**
 * Team: piccolo gruppo operativo (es. Team 7, Team Guy, Sound Four).
 * È una specializzazione di Faction con type='group' ma rappresentato
 * come entità a sé per chiarezza semantica.
 */
export interface Team {
  id: string;
  worldId: string;
  name: string;
  localizedName?: Localizable;
  japaneseName?: string;
  description: Localizable;
  longDescription?: Localizable;
  /** Sensei o leader del team */
  leaderId?: string;
  memberIds: string[];
  villageLocationId?: string;
  nationId?: string;
  arcIds?: string[];
  eventIds?: string[];
  routeIds?: string[];
  canonStatus?: CanonStatus;
  referenceStatus?: ReferenceStatus;
  /** Macro-serie / blocchi narrativi in cui opera il team. */
  series?: Series[];
  tags?: string[];
}

/* ------------------------------ Jutsu ------------------------------ */

/**
 * Illustrazione di un'abilità a forma di frutto/oggetto (One Piece: i Frutti del
 * Diavolo), disegnata da `FruitArt`. Forme e dettagli sono id noti al renderer
 * (stringa libera: un id ignoto ricade su `round` / viene ignorato).
 */
export interface FruitLook {
  /** Sagoma: round, melon, pear, heart, apple, peach, flames, cloud, cactus, paw, flower, … */
  body: string;
  /** Colore principale (hex). */
  color: string;
  /** Colori secondari (interno, gambo del fungo, seconda metà…). */
  color2?: string;
  color3?: string;
  /** Colore delle spirali (default: tono scuro del colore principale). */
  swirl?: string;
  /** Stelo: curl, T, leaves, crown, fuse, zigzag, needle, drip, heart, twin, bush, seven, double, eight, none. */
  stem?: string;
  stemColor?: string;
  /** Dettagli sovrapposti: cracks, sparks, ears, spots, horns, collar, ribs, … */
  features?: string[];
}

export interface Jutsu extends SeoSlugFields {
  id: string;
  worldId: string;
  name: string;
  localizedName?: Localizable;
  japaneseName?: string;
  /**
   * Categoria principale della tecnica. String libera (Naruto: ninjutsu…;
   * HxH: enhancement…; altri mondi: i propri id). Etichetta risolta via
   * `getAbilityCategoryLabel` / `WorldConfig.ability.categories`.
   * I valori "noti" sono in `JutsuType`.
   */
  type: JutsuType | (string & {});
  /** Classificazioni aggiuntive (libere; note in `JutsuClassification`). */
  classification?: (JutsuClassification | (string & {}))[];
  /**
   * Attributo secondario (Naruto: natura del chakra). String libera: ogni mondo
   * lo definisce via `WorldConfig.ability.attribute`. Noti in `ChakraNature`.
   */
  chakraNature?: (ChakraNature | (string & {}))[];
  /** Sequenza di sigilli delle mani (in ordine, specifico di Naruto) */
  handSeals?: HandSeal[];
  /** Rango ufficiale E/D/C/B/A/S */
  rank?: 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  /** Personaggi che usano/possiedono questo jutsu */
  characterIds?: string[];
  /** Clan a cui questa tecnica è associata (hiden, kekkei genkai, …) */
  clanIds?: string[];
  shortDescription: Localizable;
  longDescription?: Localizable;
  canonStatus?: CanonStatus;
  referenceStatus?: ReferenceStatus;
  /** Macro-serie / blocchi narrativi in cui appare la tecnica. */
  series?: Series[];
  tags?: string[];
  /** Aspetto illustrato (frutto) per l'immagine generata, quando è noto. */
  fruit?: FruitLook;
}

/* ------------------------------ World Config ------------------------------ */

/** Coppia `id → etichetta localizzata`, riusabile per categorie, gradi, opzioni. */
export interface LabeledOption {
  id: string;
  label: Localizable;
}

/**
 * Attributo secondario di una tecnica.
 * Naruto: natura del chakra. Altri mondi possono usarlo per "tipo di frutto",
 * "elemento", ecc. Omettere l'intero attributo nasconde il relativo filtro.
 */
export interface AbilityAttributeConfig {
  /** Etichetta del facet (es. "Natura del chakra", "Tipo di frutto"). */
  term: Localizable;
  /** Etichette esplicite dei valori; se assenti si usa il fallback legacy. */
  options?: LabeledOption[];
}

/**
 * Sistema di "poteri" di un mondo, reso dinamico per anime.
 *  - Naruto → Jutsu
 *  - Hunter x Hunter → Nen
 *  - Dragon Ball → Tecniche
 *  - One Piece → Frutti del Diavolo
 * IDs/slug degli oggetti tecnica restano invariati: cambia solo la UI.
 */
export interface AbilitySystemConfig {
  /** Termine UI del sistema (nav, modali, titolo archivio). */
  term: Localizable;
  /** Etichetta del filtro categoria nell'archivio (default: "Tipo"). */
  categoryTerm?: Localizable;
  /** Etichette per id-categoria; se assenti, fallback alla mappa globale. */
  categories?: LabeledOption[];
  /** Attributo secondario (natura del chakra, …). Omesso = facet nascosto. */
  attribute?: AbilityAttributeConfig;
  /** Mostra la sequenza di sigilli delle mani (specifico di Naruto). */
  showHandSeals?: boolean;
  /** Mostra il badge del rango ufficiale E…S. */
  showRank?: boolean;
}

/**
 * Sistema di gradi dei personaggi (Naruto: gradi ninja; altri: Hunter, ecc.).
 * Le `options`, se presenti, definiscono anche l'ORDINE di presentazione del
 * filtro; se assenti si usa l'ordine noto di Naruto.
 */
export interface RankSystemConfig {
  /** Etichetta del facet (es. "Grado ninja", "Grado Hunter"). */
  term: Localizable;
  /** Etichette+ordine per id-grado; se assenti, fallback alla mappa globale. */
  options?: LabeledOption[];
}

/** Liste curate "in evidenza" mostrate nelle pagine archivio. */
export interface WorldFeaturedConfig {
  /** Id tecniche da mettere in vetrina nell'archivio tecniche. */
  abilities?: string[];
  /** Id clan/fazioni da mettere in vetrina nell'archivio fazioni. */
  factions?: string[];
}

/**
 * Configurazione per-mondo: centralizza tutte le "voci" che cambiano da un
 * anime all'altro (sistema di poteri, gradi, ruoli, vetrine, etichette dei
 * facet), così la UI resta generica e adattabile a ogni opera. Tutti i campi
 * sono opzionali: in assenza si applicano default generici.
 */
export interface WorldConfig {
  /** Sistema di poteri/tecniche del mondo. */
  ability?: AbilitySystemConfig;
  /** Sistema di gradi dei personaggi. */
  characterRank?: RankSystemConfig;
  /**
   * Etichette dei ruoli specifici dell'opera (es. Naruto: kage, jinchuriki,
   * akatsuki). I ruoli universali sono già localizzati di default.
   */
  characterRoles?: LabeledOption[];
  /** Etichetta del facet "nazione" (es. "Nazione", "Continente", "Mare"). */
  nationTerm?: Localizable;
  /**
   * Etichetta del facet "luoghi/villaggi" (sezione filtro e toggle layer).
   * Naruto: "villaggi"; One Piece: "luoghi". Minuscolo: i titoli di sezione lo
   * rendono maiuscolo via CSS, i toggle lo usano in frase. Fallback i18n.
   */
  placesTerm?: Localizable;
  /**
   * Etichetta dell'archivio fazioni / voce di navigazione (es. Naruto:
   * "Clan & Fazioni"; One Piece: "Ciurme & Fazioni"). Se assente si usa
   * l'etichetta i18n generica.
   */
  factionsTerm?: Localizable;
  /** Liste curate per le vetrine delle pagine archivio. */
  featured?: WorldFeaturedConfig;
  /**
   * Marcatori mappa derivati dagli eventi (es. Dragon Ball: i desideri del
   * Drago). Un luogo che ospita almeno un evento con `eventTag` può essere
   * evidenziato in rosso dal filtro dedicato, come i Poneglyph di One Piece.
   */
  mapMarkers?: MapMarkerConfig[];
  /**
   * Filtro "Serie" (blocchi narrativi dell'opera, es. Naruto: Parte 1 ·
   * Shippuden · Boruto · Film). Assente = il mondo non ha il filtro.
   */
  series?: SeriesConfig;
}

/** Un tipo di marcatore mappa derivato dai tag degli eventi. */
export interface MapMarkerConfig {
  /** Id stabile del marcatore (chiave del filtro). */
  id: string;
  /** Tag degli eventi che "marcano" il loro luogo. */
  eventTag: string;
  /** Etichetta del toggle nei filtri (es. "Evidenzia i desideri del Drago"). */
  filterLabel: Localizable;
  /** Titolo della sezione nella scheda del luogo (es. "Desideri esauditi qui"). */
  sectionTitle: Localizable;
  /** Simbolo decorativo mostrato accanto al titolo. */
  icon?: string;
}

/* ------------------------------ Tornei ------------------------------ */

/**
 * Un lato di un incontro: uno o più personaggi (coppie, squadre) oppure,
 * quando il partecipante non ha una scheda, un'etichetta libera.
 */
export interface TournamentSide {
  characterIds?: string[];
  /** Nome mostrato quando non ci sono personaggi (o per dare un nome alla squadra). */
  label?: Localizable;
}

/** Un incontro del tabellone. */
export interface TournamentMatch {
  /** I due (o più, nelle battaglie a più contendenti) lati che si affrontano. */
  sides: TournamentSide[];
  /** Indice in `sides` del vincitore; omesso se non c'è un vincitore (pareggio, interrotto…). */
  winner?: number;
  /** Evento della timeline che racconta l'incontro. */
  eventId?: string;
  /** Esito o dettaglio (es. "ring-out", "vince per abbandono"). */
  note?: Localizable;
}

/** Un turno del torneo (quarti, semifinale, finale, blocco A…). */
export interface TournamentRound {
  name: Localizable;
  matches: TournamentMatch[];
}

/**
 * Torneo o competizione a incontri (Torneo Tenkaichi, esame Chūnin…).
 * `format: 'bracket'` = eliminazione diretta (ogni turno ha la metà degli
 * incontri del precedente) → disegnato come tabellone SVG; `'rounds'` = turni
 * liberi (preliminari, gironi, prove a squadre) → elenco per turno.
 */
export interface Tournament {
  id: string;
  worldId: string;
  name: string;
  localizedName?: Localizable;
  /** Luogo che ospita il torneo: la scheda di quel pin mostra il tabellone. */
  locationId: string;
  arcId?: string;
  /** Ordine cronologico fra i tornei dello stesso luogo/mondo. */
  order: number;
  format: 'bracket' | 'rounds';
  description: Localizable;
  rounds: TournamentRound[];
  /** Vincitore del torneo (personaggi), se esiste. */
  winnerIds?: string[];
  /** Esito testuale quando il vincitore non è un personaggio o il torneo non si conclude. */
  outcome?: Localizable;
  mangaChapters?: string[];
  animeEpisodes?: string[];
  canonStatus: CanonStatus;
  referenceStatus: ReferenceStatus;
  tags?: string[];
}

/* ------------------------------ WorldDataset ------------------------------ */

/**
 * Aggregato completo dei dati per un singolo mondo/anime.
 * Ogni nuovo anime aggiunto deve esporre un WorldDataset
 * dalla propria cartella src/data/<slug>/index.ts.
 */
export interface WorldDataset {
  world: AnimeWorld;
  mapLevels: MapLevel[];
  nations: Nation[];
  /** Boundary path cliccabili (overlay SVG). Opzionale per mondi senza mappa con regioni. */
  boundaries?: MapBoundary[];
  locations: Location[];
  characters: Character[];
  factions: Faction[];
  /** Team specifici (Team 7, Sound Four, ...) — opzionale. */
  teams?: Team[];
  arcs: StoryArc[];
  events: TimelineEvent[];
  routes: Route[];
  /** Tecniche ninja (ninjutsu, taijutsu, genjutsu, …). Opzionale. */
  jutsu?: Jutsu[];
  /** Tornei/competizioni con il loro tabellone, mostrati nella scheda del luogo che li ospita. */
  tournaments?: Tournament[];
  assets: AssetReference[];
  /** Slug pubblicati congelati (vedi `SeoSlugLock`). Obbligatorio per i mondi disponibili. */
  seoSlugs?: SeoSlugLock;
  /**
   * Serie esplicite per il filtro "Serie" (`WorldConfig.series`) di entità che
   * il dataset non collega a tutti gli archi in cui compaiono. Valgono solo per
   * l'entità stessa (non per le tecniche dedotte dai suoi utilizzatori) e solo
   * se l'entità non ha già un `series`. Stanno nel dataset, caricato solo con
   * il mondo, invece che in `WorldConfig`, che è nel JS iniziale di ogni pagina.
   */
  seriesOverrides?: { characters?: Record<string, Series[]> };
}

/* ------------------------------ Ricerca ------------------------------ */

export type SearchResultKind =
  | 'world'
  | 'location'
  | 'character'
  | 'faction'
  | 'arc'
  | 'event'
  | 'nation'
  | 'boundary'
  | 'route'
  | 'jutsu';

export interface SearchResult {
  id: string;
  worldId?: string;
  kind: SearchResultKind;
  title: string;
  subtitle?: string;
  score: number;
  /** Tag che hanno matchato, utile per debug/UX */
  matchedTags?: string[];
  /**
   * Se valorizzato, il risultato NON è un match diretto sul testo ma una entità
   * collegata (dal knowledge graph) al match in cima: contiene il titolo di
   * quest'ultimo, così la UI può raggrupparlo sotto "Correlate a …".
   */
  relatedTo?: string;
  /** Intestazione del gruppo (ricerca globale): un'intestazione per ogni cambio di `group`. */
  group?: string;
  /** Risultato dell'indice globale: URL della pagina di destinazione (navigazione diretta). */
  href?: string;
  /** Etichetta del chip tipo già risolta (sostituisce quella derivata da `kind`). */
  kindLabel?: string;
}

/* ------------------------------ Filtri ------------------------------ */

/**
 * Macro-serie / blocchi narrativi di Naruto. Usati come filtro globale:
 * "voglio vedere solo Naruto Parte 1", "solo Boruto", "tutti i film", ecc.
 * Una stessa entità può appartenere a più serie (es. Naruto e Shippuden).
 *  - 'naruto'    → Naruto (Parte 1, archi 1-9 circa)
 *  - 'shippuden' → Naruto Shippuden (Parte 2)
 *  - 'boruto'    → Boruto: Naruto Next Generations / Two Blue Vortex
 *  - 'movies'    → Lungometraggi (The Last, Boruto: Naruto the Movie, ecc.)
 */
export type Series = 'naruto' | 'shippuden' | 'boruto' | 'movies';

/**
 * Come un mondo deriva le serie delle sue entità (`WorldConfig.series`,
 * letto da `src/lib/series.ts`). Ordine di precedenza: `series` scritto
 * sull'entità → `WorldDataset.seriesOverrides` → serie degli archi collegati
 * (+ tag e film); se nulla è inferibile l'entità appartiene a tutte le `options`.
 */
export interface SeriesConfig {
  /** Serie offerte dal filtro, nell'ordine dei chip. */
  options: Series[];
  /**
   * Fasce di `StoryArc.order`: vince la prima con `order <= maxOrder`;
   * l'ultima senza `maxOrder` copre il resto.
   */
  arcOrder: { maxOrder?: number; series: Series }[];
  /** Serie aggiunta ai contenuti con `canonStatus: 'movie'`. */
  movieSeries?: Series;
  /** Tag di entità che aggiungono una serie (es. 'boruto-era' → 'boruto'). */
  tagSeries?: Record<string, Series>;
  /** Archi con serie esplicite (archi "ponte" fra due epoche). */
  arcOverrides?: Record<string, Series[]>;
}

export interface MapFilters {
  locationTypes: LocationType[];
  nationIds: string[];
  arcIds: string[];
  characterIds: string[];
  factionIds: string[];
  periods: string[];
  importance: Importance[];
  /** Serie / blocco narrativo. Vuoto = nessun filtro (tutte le serie). */
  series: Series[];
  canonOnly: boolean;
  /** Mostra anche gli elementi con referenceStatus 'needs_verification'
   * (nascosti di default sulla mappa). */
  showUnverified: boolean;
  showRoutes: boolean;
  showEvents: boolean;
  showFactions: boolean;
  /** Evidenzia in rosso i luoghi che contengono un Poneglyph (One Piece). */
  highlightPoneglyphs: boolean;
  /** Marcatori di mondo attivi (id di `WorldConfig.mapMarkers`), evidenziati in rosso. */
  highlightMarkers: string[];
  /** Momento della storia: mostra solo ciò che è apparso fino a quest'arco (anti-spoiler). */
  untilArcId: string | null;
}

/**
 * Layer visibili sulla mappa.
 * Ogni layer è indipendente; default sensato per non sovraccaricare l'utente.
 */
export interface VisibleLayers {
  boundaries: boolean;
  nationLabels: boolean;
  mainVillages: boolean;
  minorVillages: boolean;
  specialPlaces: boolean;
  routesCanon: boolean;
  routesNonCanon: boolean;
  eventsCanon: boolean;
  eventsNonCanon: boolean;
  arcsCanon: boolean;
  arcsNonCanon: boolean;
}

export const defaultFilters: MapFilters = {
  locationTypes: [],
  nationIds: [],
  arcIds: [],
  characterIds: [],
  factionIds: [],
  periods: [],
  importance: [],
  series: [],
  canonOnly: false,
  showUnverified: false,
  showRoutes: true,
  showEvents: true,
  showFactions: true,
  highlightPoneglyphs: false,
  highlightMarkers: [],
  untilArcId: null,
};

export const defaultLayers: VisibleLayers = {
  boundaries: true,
  // La world map PNG ha già le etichette delle nazioni stampate sopra:
  // di default NON sovrapponiamo le label dell'overlay (evita duplicati).
  // L'utente può riattivarle dai filtri.
  nationLabels: false,
  mainVillages: true,
  minorVillages: true,
  specialPlaces: true,
  routesCanon: true,
  routesNonCanon: false,
  eventsCanon: true,
  eventsNonCanon: false,
  arcsCanon: true,
  arcsNonCanon: false,
};
