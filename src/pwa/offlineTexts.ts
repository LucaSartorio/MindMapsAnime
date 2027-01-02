/**
 * Testi della pagina offline del service worker (M8-B). Importato SOLO dal plugin di build
 * (`scripts/vite/serviceWorkerPlugin.ts`): non entra nei bundle del sito e non sta in `src/i18n/resources/*`.
 * Lingua scelta dal prefisso dell'URL (/it, /en, /es, /fr, /de, /jp: la chiave è il SEGMENTO, non il codice lingua); qualunque altro percorso usa l'inglese.
 */
export interface OfflineText {
  lang: string;
  title: string;
  body: string;
  retry: string;
  home: string;
}

export const OFFLINE_TEXTS: Record<'it' | 'en' | 'es' | 'fr' | 'de' | 'jp', OfflineText> = {
  it: {
    lang: 'it',
    title: 'Sei offline',
    body: 'Non riusciamo a raggiungere AniMapVerse. Controlla la connessione e riprova.',
    retry: 'Riprova',
    home: 'Vai alla home',
  },
  en: {
    lang: 'en',
    title: "You're offline",
    body: "We can't reach AniMapVerse right now. Check your connection and try again.",
    retry: 'Try again',
    home: 'Go to home',
  },
  es: {
    lang: 'es',
    title: 'Sin conexión',
    body: 'No podemos acceder a AniMapVerse. Comprueba tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar',
    home: 'Ir al inicio',
  },
  fr: {
    lang: 'fr',
    title: 'Vous êtes hors ligne',
    body: 'Impossible de joindre AniMapVerse. Vérifiez votre connexion et réessayez.',
    retry: 'Réessayer',
    home: "Aller à l'accueil",
  },
  de: {
    lang: 'de',
    title: 'Du bist offline',
    body: 'AniMapVerse ist gerade nicht erreichbar. Prüfe deine Verbindung und versuche es erneut.',
    retry: 'Erneut versuchen',
    home: 'Zur Startseite',
  },
  jp: {
    lang: 'ja',
    title: 'オフラインです',
    body: 'AniMapVerseに接続できません。通信環境を確認して、もう一度お試しください。',
    retry: '再試行',
    home: 'ホームへ',
  },
};
