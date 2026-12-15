import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Drawer } from '@/components/common/Drawer';
import { ToggleRow } from '@/components/filters/ToggleRow';
import { useSearchIndex } from '@/components/search/searchIndexClient';
import { SurpriseButton } from '@/components/myuniverse/SurpriseButton';
import { useMyUniverse } from '@/store/useMyUniverse';
import { FAV_CATEGORIES, type FavCategory, type HistoryKind } from '@/lib/myUniverseCore';
import {
  BACKUP_MAX_BYTES,
  backupFileName,
  buildBackup,
  buildLookup,
  entryKey,
  mergeData,
  parseBackup,
} from '@/lib/myUniverse';
import type { IndexKind } from '@/lib/searchIndex';
import { useSeoLang } from '@/seo/useSeoLang';

const CATEGORY_KIND: Record<FavCategory, IndexKind> = {
  worlds: 'world',
  characters: 'character',
  locations: 'location',
  factions: 'faction',
  abilities: 'jutsu',
};
const HISTORY_KIND: Record<HistoryKind, IndexKind> = {
  world: 'world',
  character: 'character',
  location: 'location',
  faction: 'faction',
  ability: 'jutsu',
};
/** Titoli delle sezioni: chiavi UI già esistenti (nessuna stringa nuova). */
const CATEGORY_LABEL: Record<FavCategory, string> = {
  worlds: 'search.groups.worlds',
  characters: 'nav.characters',
  locations: 'nav.locations',
  factions: 'nav.clansFactions',
  abilities: 'search.groups.abilities',
};

const row = 'flex items-center gap-1';
const linkClass =
  'flex min-h-11 min-w-0 flex-1 items-center rounded-md px-2 text-sm text-fg-strong hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive';
const smallBtn =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-semibold text-fg-strong hover:border-interactive focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive disabled:opacity-50';

type Notice = { kind: 'ok' | 'error'; text: string } | null;

/**
 * My Universe (M7-B): pannello laterale (chunk lazy, caricato al clic sull'icona dell'header). Preferiti per categoria,
 * cronologia (svuota / disattiva), backup JSON (esporta / importa con unione) e "Sorprendimi". Nessun URL proprio.
 * I nomi e gli id conosciuti vengono dall'indice di ricerca della lingua (nessun dataset caricato).
 */
export function MyUniverseDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const lang = useSeoLang();
  const store = useMyUniverse();
  const { index } = useSearchIndex(lang);
  const lookup = useMemo(() => (index ? buildLookup(index) : null), [index]);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => useMyUniverse.getState().load(), []);

  const exportBackup = () => {
    // Prima della lettura dei dati salvati si esporterebbe un backup vuoto.
    if (!useMyUniverse.getState().loaded) return;
    const { favourites, history, historyEnabled } = useMyUniverse.getState();
    const now = new Date();
    const blob = new Blob([JSON.stringify(buildBackup({ favourites, history, historyEnabled }, now), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName(now);
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Revoca differita: alcuni browser annullano il download se l'URL viene revocato nello stesso tick.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  // Selettore file creato al clic e MAI inserito nel DOM: così non entra nel ciclo del Tab del pannello.
  const pickFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = () => void importBackup(input.files?.[0]);
    input.click();
  };

  const importBackup = async (file: File | undefined) => {
    if (!file) return;
    const fail = (key: string) => setNotice({ kind: 'error', text: t(key) });
    // Dimensione controllata PRIMA di leggere il contenuto.
    if (file.size > BACKUP_MAX_BYTES) return fail('myUniverse.error.tooLarge');
    // Indice dei nomi non ancora scaricato o dati salvati non ancora letti: mai fondere con uno stato vuoto.
    if (!lookup || !useMyUniverse.getState().loaded) return fail('myUniverse.error.noIndex');
    let text: string;
    try {
      text = await file.text();
    } catch {
      return fail('myUniverse.error.malformed');
    }
    const res = parseBackup(text, lookup.known, file.size);
    if (!res.ok) return fail(`myUniverse.error.${res.error}`);
    const { favourites, history, historyEnabled } = useMyUniverse.getState();
    const { data, added } = mergeData({ favourites, history, historyEnabled }, res.data);
    store.replace(data);
    setNotice({ kind: 'ok', text: t('myUniverse.importResult', { imported: added, skipped: res.imported + res.skipped - added }) });
  };

  const nameOf = (kind: IndexKind, worldId: string, slug: string, fallback: string) =>
    lookup?.byKey.get(entryKey(kind, worldId, slug))?.name ?? fallback;

  return (
    <Drawer open={open} side="right" onClose={onClose} ariaLabel={t('myUniverse.title')} className="w-[92vw] sm:max-w-sm">
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h2 className="font-display text-base text-fg-strong">{t('myUniverse.title')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('myUniverse.close')}
            className="grid h-11 w-11 place-items-center rounded-md text-fg-muted transition hover:bg-surface-raised hover:text-fg-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-auto px-4 py-4 text-sm text-fg">
          <div className="flex flex-wrap items-center gap-3">
            <SurpriseButton className={smallBtn} onDone={onClose} />
          </div>

          <section aria-labelledby="mu-fav" className="space-y-4">
            <h3 id="mu-fav" className="font-display text-sm text-fg-strong">
              {t('myUniverse.favourites')}
            </h3>
            {FAV_CATEGORIES.map((category) => {
              const keys = store.favourites[category];
              return (
                <div key={category}>
                  <h4 className="font-mono text-[11px] uppercase tracking-[0.08em] text-fg">
                    {t(CATEGORY_LABEL[category])} <span className="tabular-nums">({keys.length})</span>
                  </h4>
                  {keys.length === 0 ? (
                    <p className="px-2 py-2 text-fg">{t('myUniverse.empty')}</p>
                  ) : (
                    <ul>
                      {keys.map((key) => {
                        const i = key.indexOf('/');
                        const worldId = i < 0 ? key : key.slice(0, i);
                        const slug = i < 0 ? '' : key.slice(i + 1);
                        const entry = lookup?.byKey.get(entryKey(CATEGORY_KIND[category], worldId, slug));
                        const name = entry?.name ?? (slug || worldId);
                        return (
                          <li key={key} className={row}>
                            {entry ? (
                              <Link to={entry.href} onClick={onClose} className={linkClass}>
                                {name}
                              </Link>
                            ) : (
                              <span className={linkClass}>{name || worldId}</span>
                            )}
                            <button
                              type="button"
                              onClick={() => store.remove(category, key)}
                              aria-label={t('myUniverse.remove', { name: name || worldId })}
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-fg-muted hover:bg-surface-raised hover:text-fg-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                              </svg>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </section>

          <section aria-labelledby="mu-hist" className="space-y-2">
            <h3 id="mu-hist" className="font-display text-sm text-fg-strong">
              {t('myUniverse.history')} <span className="tabular-nums">({store.history.length})</span>
            </h3>
            <ToggleRow checked={store.historyEnabled} onChange={store.setHistoryEnabled} label={t('myUniverse.historyKeep')} description={t('myUniverse.historyNote')} />
            {store.history.length === 0 ? (
              <p className="px-2 py-2 text-fg">{t('myUniverse.historyEmpty')}</p>
            ) : (
              <ul>
                {store.history.map((h) => {
                  const entry = lookup?.byKey.get(entryKey(HISTORY_KIND[h.kind], h.worldId, h.slug));
                  return (
                    <li key={h.path} className={row}>
                      <Link to={entry?.href ?? h.path} onClick={onClose} className={linkClass}>
                        {nameOf(HISTORY_KIND[h.kind], h.worldId, h.slug, h.name || h.slug || h.worldId)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <button type="button" onClick={store.clearHistory} disabled={store.history.length === 0} className={smallBtn}>
              {t('myUniverse.historyClear')}
            </button>
          </section>

          <section aria-labelledby="mu-backup" className="space-y-2">
            <h3 id="mu-backup" className="font-display text-sm text-fg-strong">
              {t('myUniverse.backup')}
            </h3>
            <p className="text-fg">{t('myUniverse.backupNote')}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={exportBackup} className={smallBtn}>
                {t('myUniverse.export')}
              </button>
              <button type="button" onClick={pickFile} className={smallBtn}>
                {t('myUniverse.import')}
              </button>
            </div>
            <p role="status" className="min-h-5 text-fg-strong">
              {notice?.text}
            </p>
          </section>
        </div>
      </div>
    </Drawer>
  );
}
