import type { SupportedLocale } from '@/types/i18n';

/** Separatore delle migliaia e prima lunghezza (in cifre) in cui compare: 1559 in it/es, 1,559 in en. */
const GROUPING: Record<SupportedLocale, readonly [separator: string, minDigits: number]> = {
  it: ['.', 5],
  en: [',', 4],
  ja: [',', 4],
  fr: ['\u202f', 4],
  de: ['.', 4],
  es: ['.', 5],
};

/**
 * Numero intero non negativo nella lingua UI, SENZA `Intl.NumberFormat`: le regole di `Intl` dipendono dalla versione
 * del browser (in italiano 1559 era «1.559» fino a CLDR 45, «1559» da CLDR 46). Un testo diverso da quello
 * pre-renderizzato fa ricreare a React l'intera pagina durante l'idratazione.
 */
export function formatNumber(n: number, locale: SupportedLocale): string {
  const digits = String(n);
  const [separator, minDigits] = GROUPING[locale];
  return digits.length < minDigits ? digits : digits.replace(/\B(?=(?:\d{3})+$)/g, separator);
}
