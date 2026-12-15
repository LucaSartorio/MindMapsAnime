import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSeoLang } from '@/seo/useSeoLang';

/** Carica la logica (e, con essa, l'indice della lingua) solo su intento: hover/focus la anticipano, il clic la richiede. */
const load = () => import('@/lib/surpriseRun');

/**
 * "Sorprendimi" (M7-B): propone una pagina casuale e indicizzabile (mondo, personaggio, luogo, abilità), nel rispetto del
 * momento della storia. Nel bundle iniziale c'è solo questo pulsante: la scelta casuale avviene al clic, dopo
 * l'idratazione, e mai durante il render.
 */
export function SurpriseButton({ className, onDone }: { className: string; onDone?: () => void }) {
  const { t } = useTranslation();
  const lang = useSeoLang();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');

  const run = async () => {
    setState('busy');
    try {
      const href = await (await load()).surpriseHref(lang, pathname);
      if (!href) throw new Error('no candidate');
      setState('idle');
      onDone?.();
      navigate(href);
    } catch {
      setState('error');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={run}
        onPointerEnter={() => void load()}
        onFocus={() => void load()}
        aria-busy={state === 'busy'}
        disabled={state === 'busy'}
        className={className}
      >
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0">
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
        </svg>
        {t('myUniverse.surprise')}
      </button>
      <span role="status" className={state === 'error' ? 'text-sm text-fg' : 'sr-only'}>
        {state === 'error' ? t('myUniverse.surpriseError') : ''}
      </span>
    </>
  );
}
