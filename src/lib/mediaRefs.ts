import type { AnimeWorld } from '@/types';
import type { LocalizedText, SupportedLocale } from '@/types/i18n';
import { getLocalizedText } from '@/utils/localization';

/**
 * Riferimenti a capitoli/episodi dei dataset (`mangaChapters`, `animeEpisodes`)
 * scritti in una notazione neutra e mostrati nella lingua della pagina:
 *
 *   [~][opera ][ep.|ch.|covers|Part ]numeri[ (nota)]
 *
 *   "1-7" · "~111" · "1126-" · "Shippuden ep. 141-143" · "DBS ch. 1-6" ·
 *   "Film (2018)" · "covers 304-339" · "88 (flashback)" · "-108 → -97"
 *
 * `opera` è un supporto generico (`MEDIA_LABELS`) oppure un'opera del mondo,
 * etichettata da `WorldConfig.sourceLabels`. Una stringa fuori notazione è
 * mostrata così com'è (`parseMediaRef` → `null`; `i18n:audit` la segnala).
 */

type Labels = Readonly<Record<string, Required<LocalizedText>>>;

/** Supporti comuni a ogni opera. */
const MEDIA_LABELS: Labels = {
  Film: { it: 'Film', en: 'Film', es: 'Película', fr: 'Film', de: 'Film', ja: '劇場版' },
  'TV special': { it: 'Speciale TV', en: 'TV special', es: 'Especial de TV', fr: 'Spécial TV', de: 'TV-Special', ja: 'TVスペシャル' },
  OAD: { it: 'OAD', en: 'OAD', es: 'OAD', fr: 'OAD', de: 'OAD', ja: 'OAD' },
  'Spin-off': { it: 'Spin-off', en: 'Spin-off', es: 'Spin-off', fr: 'Spin-off', de: 'Spin-off', ja: 'スピンオフ' },
  'One-shot': { it: 'One-shot', en: 'One-shot', es: 'One-shot', fr: 'One-shot', de: 'One-Shot', ja: '読み切り' },
};

/** Unità numerate. In giapponese l'unità sta nei contatori (第…話), vedi `numbersJa`. */
const UNIT_LABELS: Labels = {
  'ep.': { it: 'ep.', en: 'ep.', es: 'ep.', fr: 'ép.', de: 'Ep.', ja: '' },
  'ch.': { it: 'cap.', en: 'ch.', es: 'cap.', fr: 'chap.', de: 'Kap.', ja: '' },
  covers: { it: 'copertine', en: 'covers', es: 'portadas', fr: 'couvertures', de: 'Cover', ja: '扉絵連載' },
  Part: { it: 'Parte', en: 'Part', es: 'Parte', fr: 'Partie', de: 'Teil', ja: 'パート' },
};

const NOTE_LABELS: Labels = {
  filler: { it: 'filler', en: 'filler', es: 'relleno', fr: 'filler', de: 'Filler', ja: 'アニメオリジナル' },
  flashback: { it: 'flashback', en: 'flashback', es: 'flashback', fr: 'flashback', de: 'Rückblende', ja: '回想' },
  'extra pages': { it: 'pagine aggiunte', en: 'extra pages', es: 'páginas añadidas', fr: 'pages ajoutées', de: 'Zusatzseiten', ja: '加筆ページ' },
};

const NUM = String.raw`-?\d+(?:\.\d+)?`;
const RANGE = String.raw`~?${NUM}(?:\s*(?:-|→)\s*~?${NUM}|\+|-(?!\d))?`;
const REF = new RegExp(
  String.raw`^(~)?(?:([^()~]*?[^()~\s])\s+)??(?:(ep\.|ch\.|covers|Part)\s+)?(${RANGE}(?:,\s*${RANGE})*)?(?:\s*\(([^()]+)\))?$`,
);
/** "Film (2018)", "One-shot (2021)": un'opera senza numeri, con o senza nota. */
const TITLE_ONLY = /^([^()\d~]*[^()\d~\s])(?:\s*\(([^()]+)\))?$/;
const YEARS = /^\d{4}(?:-\d{4})?$/;

export interface MediaRef {
  approx: boolean;
  source?: string;
  unit?: string;
  numbers?: string;
  note?: string;
}

/** Scompone un riferimento, o `null` se non segue la notazione. */
export function parseMediaRef(raw: string): MediaRef | null {
  const ref = raw.trim();
  const title = TITLE_ONLY.exec(ref);
  if (title) return { approx: false, source: title[1], note: title[2] };
  const m = REF.exec(ref);
  if (!m || !m[4]) return null;
  return { approx: !!m[1], source: m[2], unit: m[3], numbers: m[4], note: m[5] };
}

function sourceLabel(source: string, world: AnimeWorld | undefined, locale: SupportedLocale): string | undefined {
  const own = world?.config?.sourceLabels?.find((o) => o.id === source);
  return own ? getLocalizedText(own.label, locale) : MEDIA_LABELS[source]?.[locale];
}

/** Vero se ogni parola del riferimento ha un'etichetta: il controllo di `i18n:audit`. */
export function isKnownMediaRef(raw: string, world: AnimeWorld | undefined): boolean {
  const ref = parseMediaRef(raw);
  if (!ref) return false;
  const noteOk = !ref.note || YEARS.test(ref.note) || ref.note in NOTE_LABELS;
  return noteOk && (!ref.source || sourceLabel(ref.source, world, 'en') !== undefined);
}

/** "1-7" → "第1〜7話"; i film si contano in 作, le parti con パート. */
function numbersJa({ numbers = '', source, unit }: MediaRef): string {
  return numbers
    .split(/,\s*/)
    .map((range) => {
      const approx = range.includes('~');
      const open = /(?:\+|\d-)$/.test(range);
      const n = range
        .replace(/~/g, '')
        .replace(/[+-]$/, '')
        .replace(/\s*→\s*/, '〜')
        .replace(/(\d)-(?=\d)/, '$1〜');
      const counted = unit === 'Part' ? `パート${n}` : `第${n}${source === 'Film' ? '作' : '話'}`;
      return `${counted}${approx ? '頃' : ''}${open ? '〜' : ''}`;
    })
    .join('、');
}

const approximateLast = (numbers: string) => numbers.replace(/[^,\s][^,]*$/, (last) => (last.includes('~') ? last : `~${last}`));

function formatJa(ref: MediaRef, label: string | undefined): string {
  const unit = ref.unit === 'covers' ? UNIT_LABELS.covers.ja : undefined;
  // "~ep. 3-13": l'approssimazione vale per tutto il riferimento, in giapponese va in coda (頃).
  const numbers = ref.numbers && numbersJa(ref.approx ? { ...ref, numbers: approximateLast(ref.numbers) } : ref);
  const note = !ref.note
    ? ''
    : YEARS.test(ref.note)
      ? `（${ref.note.replace('-', '〜')}年）`
      : `（${NOTE_LABELS[ref.note]?.ja ?? ref.note}）`;
  return [label, unit, numbers].filter(Boolean).join(' ') + note;
}

/** Un riferimento nella lingua richiesta. */
export function formatMediaRef(raw: string, world: AnimeWorld | undefined, locale: SupportedLocale): string {
  const ref = parseMediaRef(raw);
  if (!ref) return raw;
  const label = ref.source && (sourceLabel(ref.source, world, locale) ?? ref.source);
  if (locale === 'ja') return formatJa(ref, label || undefined);
  const text = [label, ref.unit && UNIT_LABELS[ref.unit][locale], ref.numbers].filter(Boolean).join(' ');
  const note = ref.note ? ` (${NOTE_LABELS[ref.note]?.[locale] ?? ref.note})` : '';
  return `${ref.approx ? '~' : ''}${text}${note}`;
}

/** Elenco di riferimenti pronto da mostrare; `undefined` se vuoto. */
export function formatMediaRefs(
  refs: readonly string[] | undefined,
  world: AnimeWorld | undefined,
  locale: SupportedLocale,
): string | undefined {
  if (!refs?.length) return undefined;
  return refs.map((r) => formatMediaRef(r, world, locale)).join(locale === 'ja' ? '、' : ', ');
}
