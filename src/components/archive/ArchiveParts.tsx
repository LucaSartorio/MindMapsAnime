import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FilterChip } from '@/components/filters/FilterChip';
import { FilterSearchField } from '@/components/filters/FilterSearchField';
import { SectionHeading } from '@/components/seo/SectionHeading';
import { cn } from '@/lib/cn';

export type ArchiveView = 'grid' | 'list';

/** Selettore nativo coerente con il campo di ricerca (`.field`). */
export const ARCHIVE_SELECT = 'field w-auto';

/** Griglia dell'archivio: `list` = una colonna (stesso markup, altre classi). */
export function archiveGridClass(view: ArchiveView, cols: string) {
  return cn('grid gap-3', view === 'grid' && cols);
}

/** Testata V15 delle pagine archivio: eyebrow, h1 sans (testo SEO invariato) e lead. */
export function ArchiveHead({ eyebrow, title, lead }: { eyebrow: string; title: string; lead: ReactNode }) {
  return (
    <header className="space-y-3">
      <SectionHeading as="h1" large eyebrow={eyebrow} id="page-title" title={title} />
      <p className="text-sm text-fg max-w-2xl">{lead}</p>
    </header>
  );
}

/** Interruttore griglia/elenco: due pulsanti `aria-pressed` in un gruppo etichettato. */
export function ViewToggle({ view, onChange }: { view: ArchiveView; onChange: (v: ArchiveView) => void }) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t('archive.view')} className="flex gap-1.5">
      <FilterChip className="h-9 px-3.5" active={view === 'grid'} onToggle={() => onChange('grid')}>
        {t('archive.viewGrid')}
      </FilterChip>
      <FilterChip className="h-9 px-3.5" active={view === 'list'} onToggle={() => onChange('list')}>
        {t('archive.viewList')}
      </FilterChip>
    </div>
  );
}

/** Barra filtri: ricerca, selettori (children), conteggio e vista, in una riga che va a capo. */
export function ArchiveToolbar({
  query,
  onQuery,
  placeholder,
  shown,
  total,
  view,
  onView,
  children,
}: {
  query: string;
  onQuery: (q: string) => void;
  placeholder: string;
  shown: number;
  total: number;
  view?: ArchiveView;
  onView?: (v: ArchiveView) => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="min-w-[200px] flex-1">
        <FilterSearchField
          value={query}
          onChange={onQuery}
          placeholder={placeholder}
          label={placeholder}
          clearLabel={t('filters.clearSearch')}
        />
      </div>
      {children}
      {view && onView && <ViewToggle view={view} onChange={onView} />}
      <p role="status" className="w-full text-xs text-fg">
        {t('archive.count', { shown, total })}
      </p>
    </div>
  );
}
