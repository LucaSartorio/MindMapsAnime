import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHydrated } from '@/lib/useHydrated';
import { cn } from '@/lib/cn';
import {
  readThemePreference,
  setThemePreference,
  type ThemePreference,
} from '@/lib/theme';

const OPTIONS: ThemePreference[] = ['light', 'dark', 'system'];

function ThemeIcon({ pref }: { pref: ThemePreference | null }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px] shrink-0"
    >
      {pref === 'light' ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </>
      ) : pref === 'dark' ? (
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      ) : (
        <>
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M8 20h8M12 16v4" />
        </>
      )}
    </svg>
  );
}

/**
 * Selettore tema (chiaro / scuro / automatico). Prima dell'idratazione rende
 * lo stesso bottone con icona neutra: la preferenza (localStorage) si legge
 * solo dopo, in un effect. Stesso pattern ARIA di LanguageSwitcher.
 */
export function ThemeSwitcher() {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const [pref, setPref] = useState<ThemePreference>('system');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (hydrated) setPref(readThemePreference());
  }, [hydrated]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  function select(p: ThemePreference) {
    setThemePreference(p);
    setPref(p);
    setOpen(false);
    triggerRef.current?.focus();
  }

  const label = t('theme.label');
  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => hydrated && setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={hydrated ? `${label}: ${t(`theme.${pref}`)}` : label}
        className="inline-flex h-9 w-9 items-center justify-center rounded-[11px] border border-line bg-surface text-fg-muted transition hover:border-interactive/60 hover:text-fg-strong"
      >
        <ThemeIcon pref={hydrated ? pref : null} />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute right-0 z-50 mt-1.5 min-w-[150px] panel bg-surface"
        >
          {OPTIONS.map((o) => {
            const selected = o === pref;
            return (
              <button
                key={o}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => select(o)}
                className={cn(
                  'w-full text-left flex items-center gap-2 px-3 py-2 text-sm',
                  selected
                    ? 'bg-chakra-500/15 text-chakra-100'
                    : 'text-ink-200 hover:bg-ink-800/70',
                )}
              >
                <ThemeIcon pref={o} />
                <span className="flex-1">{t(`theme.${o}`)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
