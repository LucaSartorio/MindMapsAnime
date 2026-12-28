import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { useActiveEntityPagePath } from '@/seo/useEntityPage';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** Titolo visualizzato (anche aria-label se manca) */
  title?: string;
  /** Eyebrow opzionale sopra il titolo (es. "Luogo · Villaggio") */
  eyebrow?: ReactNode;
  /** Badge/azioni accanto al titolo */
  badges?: ReactNode;
  /** Banner/immagine opzionale renderizzato in cima alla modale */
  media?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Larghezza max della modale */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Footer opzionale (azioni primarie) */
  footer?: ReactNode;
  /**
   * Mostra il pulsante "copia link" nell'header. Attivo di default: l'URL
   * riflette la modale aperta (deep-link), quindi è sempre condivisibile.
   */
  shareable?: boolean;
  /**
   * `docked` (default) = pannello ancorato a destra su desktop / bottom-sheet su
   * mobile: la scheda non copre la mappa, così non si perde il contesto.
   * `center` = card centrata classica (per contesti non-mappa).
   */
  placement?: 'docked' | 'center';
}

/** Larghezza della card centrata (fallback `placement="center"`). */
const CENTER_SIZE: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
};

/** Larghezza del pannello ancorato su desktop (mobile è sempre full-width). */
const DOCK_WIDTH: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'sm:w-[23rem]',
  md: 'sm:w-[27rem]',
  lg: 'sm:w-[32rem]',
  xl: 'sm:w-[36rem]',
};

/**
 * Modale "card flottante" con overlay leggero.
 * - chiusura: X, ESC, click sull'overlay
 * - focus iniziale sul pulsante chiudi (focus trap base)
 * - scroll interno se il contenuto è lungo
 * - non sposta il layout: posizione fixed
 */
export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  badges,
  media,
  children,
  className,
  size = 'lg',
  footer,
  shareable = true,
  placement = 'docked',
}: ModalProps) {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  // Link alla pagina completa (indicizzabile) dell'entità della scheda aperta.
  const entityPage = useActiveEntityPagePath(shareable);
  const { pathname } = useLocation();
  const pagePath = entityPage && entityPage.split('#')[0] !== pathname ? entityPage : undefined;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard non disponibile (contesto non sicuro): nessuna azione
    }
  }

  // ESC + scroll lock + ripristino del focus alla chiusura
  useEffect(() => {
    if (!open) return;
    // Elemento che aveva il focus prima dell'apertura (il pin / il pulsante che
    // ha aperto la scheda): ci torna il focus alla chiusura (WCAG 2.4.3).
    const previouslyFocused = document.activeElement as HTMLElement | null;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const root = dialogRef.current;
        if (!root) return;
        const focusable = root.querySelectorAll<HTMLElement>(
          'button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // focus iniziale leggermente differito per evitare race con il portal
    const id = setTimeout(() => closeRef.current?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      clearTimeout(id);
      // Ripristina il focus al trigger (se è ancora nel DOM). Nei cross-link a
      // catena i ripristini si compongono e il focus finisce sull'ultima scheda.
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const docked = placement === 'docked';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={cn(
        'fixed inset-0 z-[60] flex',
        docked
          ? 'items-end justify-center sm:items-stretch sm:justify-end'
          : 'items-end justify-center sm:items-center p-0 sm:p-4',
      )}
    >
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          'absolute inset-0 animate-[fadeIn_120ms_ease-out] bg-black/55 backdrop-blur-[2px]',
          // Su desktop il pannello ancorato lascia intravedere la mappa: scrim
          // più leggero e senza blur.
          docked && 'sm:bg-black/25 sm:backdrop-blur-0',
        )}
      />
      <div
        ref={dialogRef}
        className={cn(
          // Sfondo più coprente del `.panel` (70 %): la scheda ancorata sta sopra la
          // mappa, e al 90 % il testo secondario (ink-300) resta ≥ 4,5:1 anche sopra
          // le zone più chiare dell'immagine (UX-01).
          'panel relative z-10 flex w-full flex-col bg-ink-900/90 shadow-2xl',
          docked
            ? cn(
                'max-h-[92dvh] rounded-t-2xl animate-slideUp',
                'sm:h-full sm:max-h-none sm:rounded-none sm:rounded-l-2xl sm:border-l sm:animate-slideInRight',
                DOCK_WIDTH[size],
              )
            : cn(
                'max-h-[92dvh] rounded-t-2xl animate-slideUp sm:max-h-[85dvh] sm:rounded-2xl sm:animate-popIn',
                CENTER_SIZE[size],
              ),
          className,
        )}
      >
        {(title || eyebrow || badges || media) && (
          // Griglia: su telefono i badge hanno una riga intera, da sm in su stanno accanto all'immagine.
          <header className="px-5 py-4 border-b border-ink-700/60 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 shrink-0 rounded-t-2xl sm:grid-rows-[auto_1fr]">
            {media && (
              <div className="sm:row-span-2 relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-xl border border-ink-700/60 bg-ink-900 shadow-lg">
                {media}
              </div>
            )}
            <div className={cn('min-w-0', !media && 'col-span-2')}>
              {eyebrow && (
                <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-chakra-300 mb-1">
                  {eyebrow}
                </p>
              )}
              {title && (
                <h2 className="font-display text-xl sm:text-2xl text-ink-100 leading-tight">
                  {title}
                </h2>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {pagePath && (
                <Link
                  to={pagePath}
                  aria-label={t('seoPages.openPage')}
                  title={t('seoPages.openPage')}
                  className="h-8 w-8 grid place-items-center rounded-md text-ink-300 hover:text-fg-strong hover:bg-ink-800/70"
                >
                  <span aria-hidden>↗</span>
                </Link>
              )}
              {shareable && (
                <button
                  type="button"
                  aria-label={copied ? t('common.linkCopied') : t('common.copyLink')}
                  title={copied ? t('common.linkCopied') : t('common.copyLink')}
                  onClick={handleCopyLink}
                  className={cn(
                    'h-8 w-8 grid place-items-center rounded-md hover:bg-ink-800/70',
                    copied
                      ? 'text-chakra-300'
                      : 'text-ink-300 hover:text-fg-strong',
                  )}
                >
                  {copied ? '✓' : '🔗'}
                </button>
              )}
              <button
                ref={closeRef}
                type="button"
                aria-label={t('common.close')}
                onClick={onClose}
                className="h-8 w-8 grid place-items-center rounded-md text-ink-300 hover:text-fg-strong hover:bg-ink-800/70"
              >
                ×
              </button>
            </div>
            {badges && (
              <div className={cn('col-span-full mt-2 flex flex-wrap gap-1.5', media && 'sm:col-start-2')}>{badges}</div>
            )}
          </header>
        )}
        <div className="flex-1 overflow-auto px-5 py-4 text-sm text-ink-200 space-y-5">
          {children}
        </div>
        {footer && (
          <footer className="px-5 py-3 border-t border-ink-700/60 shrink-0 flex flex-wrap items-center justify-end gap-2">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
