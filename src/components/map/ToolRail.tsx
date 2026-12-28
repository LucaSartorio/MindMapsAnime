import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { useMapStore, useUiStore } from '@/store';

/** Icone stroke minimali (24x24), coerenti col resto della UI. */
const IconFilters = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <line x1="4" y1="6" x2="20" y2="6" /><line x1="7" y1="12" x2="17" y2="12" /><line x1="10" y1="18" x2="14" y2="18" />
  </svg>
);
const IconLayers = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
    <path d="M12 3 3 8l9 5 9-5-9-5Z" /><path d="M3 13l9 5 9-5" /><path d="M3 18l9 5 9-5" />
  </svg>
);
const IconLegend = <span aria-hidden className="text-[15px]">⌖</span>;
const IconTimeline = <span aria-hidden className="text-[15px]">⌛</span>;
const IconRoutes = <span aria-hidden className="text-[16px]">↯</span>;
const IconDeselect = <span aria-hidden className="text-[15px]">⊘</span>;
const IconHelp = <span aria-hidden className="text-[15px] font-semibold">?</span>;

interface Tool {
  key: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
  /** Presente solo per i tool che aprono un pannello (stato toggle). */
  active?: boolean;
}

/**
 * Tool rail: home unica e accessibile per gli strumenti mappa.
 * - Desktop: barra verticale flottante a sinistra (icon-only + tooltip/aria).
 * - Mobile: bottom nav con i tool "drawer" (icona + etichetta, target ≥ 44px).
 *
 * Ogni tool che apre un pannello espone `aria-pressed` con lo stato reale (i
 * drawer Filtri/Livelli sono mutuamente esclusivi via lo store).
 */
export function ToolRail() {
  const { t } = useTranslation();
  const isFiltersOpen = useUiStore((s) => s.isFiltersDrawerOpen);
  const toggleFilters = useUiStore((s) => s.toggleFiltersDrawer);
  const isLayersOpen = useUiStore((s) => s.isLayersDrawerOpen);
  const toggleLayers = useUiStore((s) => s.toggleLayersDrawer);
  const isLegendOpen = useUiStore((s) => s.isLegendOpen);
  const toggleLegend = useUiStore((s) => s.toggleLegend);
  const isTimelineOpen = useUiStore((s) => s.isTimelineOpen);
  const toggleTimeline = useUiStore((s) => s.toggleTimeline);
  const isRoutesOpen = useUiStore((s) => s.isRoutesPanelOpen);
  const toggleRoutes = useUiStore((s) => s.toggleRoutesPanel);
  const isHelpOpen = useUiStore((s) => s.isHelpOpen);
  const toggleHelp = useUiStore((s) => s.toggleHelp);
  const setLegend = useUiStore((s) => s.setLegend);
  const setTimeline = useUiStore((s) => s.setTimeline);
  const setRoutesPanel = useUiStore((s) => s.setRoutesPanel);
  const resetSelections = useMapStore((s) => s.resetSelections);

  // Su mobile i pannelli galleggianti si aprono UNO ALLA VOLTA (bottom-sheet):
  // aprirne uno chiude gli altri, così non si impilano sopra la mappa. Su
  // desktop restano invece i toggle indipendenti (pill ai vari angoli).
  const FLOATING = new Set(['legend', 'timeline', 'routes']);
  function onMobileToolClick(tool: Tool) {
    if (!FLOATING.has(tool.key)) return tool.onClick();
    const willOpen = !tool.active;
    setLegend(tool.key === 'legend' && willOpen);
    setTimeline(tool.key === 'timeline' && willOpen);
    setRoutesPanel(tool.key === 'routes' && willOpen);
  }

  const panelTools: Tool[] = [
    { key: 'filters', label: t('map.tools.filters'), icon: IconFilters, onClick: toggleFilters, active: isFiltersOpen },
    { key: 'layers', label: t('map.tools.layers'), icon: IconLayers, onClick: toggleLayers, active: isLayersOpen },
    { key: 'legend', label: t('map.tools.legend'), icon: IconLegend, onClick: toggleLegend, active: isLegendOpen },
    { key: 'timeline', label: t('map.tools.timeline'), icon: IconTimeline, onClick: toggleTimeline, active: isTimelineOpen },
    { key: 'routes', label: t('map.tools.routes'), icon: IconRoutes, onClick: toggleRoutes, active: isRoutesOpen },
  ];
  // Nota: niente "reset vista" qui — il quadrato fit-view dei Controls React Flow
  // (in alto a sinistra) ricentra già la mappa, sarebbe un doppione.
  const actionTools: Tool[] = [
    { key: 'resetSel', label: t('map.tools.resetSelections'), icon: IconDeselect, onClick: resetSelections },
    { key: 'help', label: t('map.tools.help'), icon: IconHelp, onClick: toggleHelp, active: isHelpOpen },
  ];

  return (
    <>
      {/* Desktop: rail verticale a sinistra, ancorata IN ALTO (sotto i Controls
          zoom) così non si sovrappone alla legenda in basso a sinistra. Su schermi larghi ma bassi
          (telefono in orizzontale) il pannello della rail scorre (altezza massima sul viewport: header + top-44 + footer) invece di uscire dal riquadro: ogni strumento resta raggiungibile. */}
      <nav
        aria-label={t('map.tools.rail')}
        className="pointer-events-auto absolute left-3 top-44 z-10 hidden md:block"
      >
        <div className="panel flex max-h-[calc(100dvh-16.5rem)] flex-col gap-1 overflow-y-auto bg-overlay p-1 shadow-panel scrollbar-none">
          {panelTools.map((tool) => (
            <RailButton key={tool.key} tool={tool} />
          ))}
          <hr className="my-1 border-line" />
          {actionTools.map((tool) => (
            <RailButton key={tool.key} tool={tool} />
          ))}
        </div>
      </nav>

      {/* Mobile: bottom nav a tutta larghezza con TUTTI i pannelli (legenda,
          timeline, percorsi inclusi) + aiuto. Così su mobile quei pannelli non
          galleggiano sulla mappa: si aprono da qui, uno alla volta. */}
      <nav
        aria-label={t('map.tools.rail')}
        className="pointer-events-auto fixed bottom-[calc(0.5rem+env(safe-area-inset-bottom))] left-[max(0.5rem,env(safe-area-inset-left))] right-[max(0.5rem,env(safe-area-inset-right))] z-30 md:hidden"
      >
        <div className="panel flex items-stretch gap-0.5 rounded-2xl bg-overlay p-1 shadow-panel">
          {[...panelTools, actionTools[actionTools.length - 1]].map((tool) => (
            <button
              key={tool.key}
              type="button"
              onClick={() => onMobileToolClick(tool)}
              aria-label={tool.label}
              {...(tool.active !== undefined ? { 'aria-pressed': tool.active } : {})}
              className={cn(
                'flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 transition',
                tool.active
                  ? 'bg-surface-raised text-interactive'
                  : 'text-fg hover:bg-surface-raised hover:text-fg-strong',
              )}
            >
              <span className="grid h-5 place-items-center">{tool.icon}</span>
              <span className="max-w-full truncate text-[9px] font-medium">{tool.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}

function RailButton({ tool }: { tool: Tool }) {
  return (
    <button
      type="button"
      onClick={tool.onClick}
      title={tool.label}
      aria-label={tool.label}
      {...(tool.active !== undefined ? { 'aria-pressed': tool.active } : {})}
      className={cn(
        'grid h-11 w-11 place-items-center rounded-lg transition',
        tool.active
          ? 'bg-surface-raised text-interactive ring-1 ring-interactive/60'
          : 'text-fg hover:bg-surface-raised hover:text-fg-strong',
      )}
    >
      {tool.icon}
    </button>
  );
}
