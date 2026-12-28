import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { SearchResult, SearchResultKind, WorldDataset } from '@/types';
import { relatedResults, searchDataset } from '@/lib/search';
import { useMapStore, useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { getAbilityTerm } from '@/lib/worldConfig';
import { SearchResults } from './SearchResults';
import { useSearchIndex } from './searchIndexClient';
import { searchIndex, type IndexKind } from '@/lib/searchIndex';
import { mapPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';

interface GlobalSearchDropdownProps {
  /** Dataset del mondo corrente: il suo gruppo viene per primo. Assente in home e nelle pagine statiche. */
  dataset?: WorldDataset | null;
  /** Mostra il bottone "/" hint nel placeholder se vero (desktop). */
  showKbHint?: boolean;
  /** Mette il focus sull'input al mount (usato dall'overlay di ricerca). */
  autoFocus?: boolean;
  /** Chiamato dopo la selezione di un risultato o alla chiusura (Escape). */
  onClose?: () => void;
}

/**
 * Ricerca unica del sito (M7-A). Nelle pagine di un mondo il suo gruppo viene per primo (ricerca sul dataset caricato +
 * relazioni, con le azioni su mappa/modali di sempre); poi i gruppi per categoria dell'indice globale (altri mondi),
 * scaricato alla prima apertura. Risultati in dropdown sotto l'input → non sposta il layout.
 *
 * Click su risultato:
 *  - location → apre LocationDetailsModal + centra il nodo sulla mappa
 *  - character/event/arc/faction/route → apre la rispettiva modal
 *  - nation → naviga alla mappa
 */
export function GlobalSearchDropdown({
  dataset,
  showKbHint = false,
  autoFocus = false,
  onClose,
}: GlobalSearchDropdownProps) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const navigate = useNavigate();
  const seoLang = useSeoLang();

  // Query differita: il tasto digitato dipinge subito, la ricerca (pesante sui
  // dataset grandi, es. One Piece) gira in un render a bassa priorità → INP basso.
  const deferredQuery = useDeferredValue(query);
  const { index, error: indexError } = useSearchIndex(seoLang);
  const worldTitle = dataset ? getLocalizedText(dataset.world.title, locale) : '';
  const results = useMemo(() => {
    if (!deferredQuery) return [];
    let local: SearchResult[] = [];
    if (dataset) {
      const direct = searchDataset(deferredQuery, dataset, locale).slice(0, 10);
      local = direct;
      // Solo su un match forte (nome esatto/prefisso) la ricerca si estende alle
      // relazioni del risultato in cima: evita rumore sulle query generiche.
      const top = direct[0];
      if (top && top.score >= 70) {
        const related = relatedResults(dataset, top.kind, top.id, locale, top.title).filter(
          (r) => !direct.some((d) => d.kind === r.kind && d.id === r.id),
        );
        local = [...direct, ...related];
      }
      local = local.map((r) => ({ ...r, group: worldTitle }));
    }
    const groupLabel: Record<IndexKind, string> = {
      world: t('search.groups.worlds'),
      character: t('nav.characters'),
      location: t('nav.locations'),
      faction: t('nav.clansFactions'),
      jutsu: t('search.groups.abilities'),
      arc: t('nav.arcs'),
      route: t('nav.journeys'),
    };
    const global: SearchResult[] = index
      ? searchIndex(index, deferredQuery, { excludeWorldId: dataset?.world.id }).flatMap((g) =>
          g.hits.map((h) => ({
            id: h.href,
            href: h.href,
            kind: h.kind as SearchResultKind,
            worldId: h.worldId,
            title: h.name,
            subtitle: h.kind === 'world' ? h.matchedAlias : [h.matchedAlias, h.worldTitle].filter(Boolean).join(' · '),
            score: h.score,
            group: groupLabel[g.kind],
            kindLabel: t(`search.kinds.${h.kind}`, { term: h.term }),
          })),
        )
      : [];
    return [...local, ...global];
  }, [deferredQuery, dataset, locale, index, worldTitle, t]);
  const indexPending = !!deferredQuery && !index && !indexError;

  // Focus automatico quando aperto via overlay.
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Ogni nuova ricerca riparte dal primo risultato.
  useEffect(() => {
    setActiveIndex(0);
  }, [results]);

  const optionId = (index: number) => `search-opt-${index}`;

  // Navigazione da tastiera del listbox (pattern combobox WAI-ARIA):
  // ↑/↓ spostano l'evidenziazione, Invio apre, Home/End vanno agli estremi.
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setOpen(true);
        setActiveIndex((i) => Math.min(i + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(results.length - 1);
        break;
      case 'Enter': {
        const r = results[activeIndex];
        if (open && r) {
          e.preventDefault();
          handleSelect(r);
        }
        break;
      }
      default:
        break;
    }
  }

  // Click fuori → chiude
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Scorciatoia "/" per mettere focus
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        e.key === '/' &&
        tag !== 'INPUT' &&
        tag !== 'TEXTAREA' &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        inputRef.current?.blur();
        setOpen(false);
        onCloseRef.current?.();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  function handleSelect(r: SearchResult) {
    const ui = useUiStore.getState();
    const map = useMapStore.getState();
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
    onCloseRef.current?.();

    // Risultato dell'indice globale: pagina reale (URL costruito al build dagli helper SEO).
    if (r.href) {
      navigate(r.href);
      return;
    }
    if (!dataset) return;

    switch (r.kind) {
      case 'location': {
        const loc = dataset.locations.find((l) => l.id === r.id);
        if (loc) {
          map.setActiveMapLevel(loc.mapLevelId);
          map.setSelectedLocation(loc.id);
          navigate(mapPath(seoLang, dataset));
          ui.openLocationModal(loc.id);
        }
        break;
      }
      case 'character':
        navigate(mapPath(seoLang, dataset));
        ui.openCharacterModal(r.id);
        break;
      case 'faction':
        navigate(mapPath(seoLang, dataset));
        ui.openFactionModal(r.id);
        break;
      case 'jutsu':
        navigate(mapPath(seoLang, dataset));
        ui.openJutsuModal(r.id);
        break;
      case 'arc':
        navigate(mapPath(seoLang, dataset));
        ui.openArcModal(r.id);
        break;
      case 'event': {
        const ev = dataset.events.find((e) => e.id === r.id);
        if (ev) {
          if (ev.locationId) {
            const loc = dataset.locations.find((l) => l.id === ev.locationId);
            if (loc) {
              map.setActiveMapLevel(loc.mapLevelId);
              map.setSelectedLocation(loc.id);
            }
          }
          navigate(mapPath(seoLang, dataset));
          ui.openEventModal(ev.id);
        }
        break;
      }
      case 'route':
        map.setSelectedRoute(r.id);
        navigate(mapPath(seoLang, dataset));
        ui.openRouteModal(r.id);
        break;
      case 'nation':
        navigate(mapPath(seoLang, dataset));
        ui.openNationModal(r.id);
        break;
      case 'boundary': {
        const b = dataset.boundaries?.find((x) => x.id === r.id);
        if (b) {
          map.setActiveMapLevel(b.mapLevelId);
          map.setSelectedBoundary(b.id);
          navigate(mapPath(seoLang, dataset));
          ui.openBoundaryModal(b.id);
        }
        break;
      }
      default:
        break;
    }
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <label htmlFor="global-search" className="sr-only">
        {t('search.labelAll')}
      </label>
      <div className="relative">
        <span
          aria-hidden
          className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted"
        >
          ⌕
        </span>
        <input
          ref={inputRef}
          id="global-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={t('search.placeholderAll')}
          className="w-full panel-soft bg-overlay pl-8 pr-10 py-2 text-sm placeholder-fg-muted focus:border-interactive"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && results.length > 0}
          aria-controls="search-listbox"
          aria-activedescendant={
            open && results.length > 0 ? optionId(activeIndex) : undefined
          }
        />
        {showKbHint && !query && (
          <kbd
            aria-hidden
            className="hidden sm:inline-block absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-fg-muted border border-line px-1.5 py-0.5 rounded"
          >
            /
          </kbd>
        )}
      </div>
      {open && query && (
        <div className="absolute z-[55] mt-2 left-0 right-0 panel bg-overlay overflow-hidden">
          <div className="max-h-80 overflow-auto">
            <SearchResults
              results={results}
              onSelect={handleSelect}
              techniqueTerm={getAbilityTerm(dataset?.world, locale)}
              pending={indexPending}
              activeIndex={activeIndex}
              optionId={optionId}
              onActiveIndexChange={setActiveIndex}
            />
          </div>
          <div aria-live="polite" className="px-3 py-1.5 text-xs text-fg empty:hidden">
            {indexError ? t('search.loadError') : indexPending && results.length > 0 ? t('search.loading') : null}
          </div>
          {results.length > 0 && (
            <div className="hidden border-t border-line px-3 py-1.5 font-mono text-[10px] text-fg-muted sm:block">
              {t('search.navHint')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
