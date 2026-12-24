import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { WorldDataset } from '@/types';
import type { EntityRef } from '@/lib/graph';
import { entityRefLabel } from '@/lib/graphRefs';
import { getLocalizedText } from '@/utils/localization';
import { useLocaleStore } from '@/store/useLocaleStore';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { EntityImage } from '@/components/common/EntityImage';
import { SectionHeading } from '@/components/seo/SectionHeading';
import { cn } from '@/lib/cn';
import type { EntityImageKind } from '@/utils/entityImage';
import { refPath } from '@/seo/links';
import type { ResolvedPage } from '@/seo/metadata';
import { aboutCorrectionsPath, categoryPath, timelinePath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useReportStore } from '@/store/useReportStore';

/**
 * Mattoni condivisi delle pagine SEO (landing, entità, directory, timeline).
 * Solo HTML semantico e link reali: `<article>`, un solo `<h1>`, `<section>`
 * con `<h2>`, `<dl>` per i dati, `<a href>` per ogni relazione.
 */

export function PageShell({
  resolved,
  eyebrow,
  title,
  subtitle,
  lead,
  actions,
  media,
  mediaFirst,
  children,
}: {
  resolved: ResolvedPage;
  eyebrow?: ReactNode;
  title: string;
  subtitle?: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  media?: ReactNode;
  /** Ritratto a sinistra (schede entità V15); impilato sopra su mobile. */
  mediaFirst?: boolean;
  children?: ReactNode;
}) {
  return (
    <article className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs resolved={resolved} />
      <header
        className={cn(
          'grid gap-6',
          media && (mediaFirst ? 'md:grid-cols-[16rem_minmax(0,1fr)] md:items-start md:gap-8' : 'md:grid-cols-[minmax(0,1fr)_14rem] md:items-start'),
        )}
      >
        {mediaFirst && media}
        <div className="space-y-3 min-w-0">
          <SectionHeading as="h1" large eyebrow={eyebrow} id="page-title" title={title} />
          {subtitle && <p className="text-sm text-fg italic">{subtitle}</p>}
          {lead && <div className="text-base text-fg leading-relaxed max-w-[70ch] space-y-3">{lead}</div>}
          {actions && <div className="flex flex-wrap gap-3 pt-1">{actions}</div>}
        </div>
        {!mediaFirst && media}
      </header>
      {children}
    </article>
  );
}

export function Section({
  id,
  title,
  count,
  children,
  more,
  eyebrow,
  panel,
  wide,
  className,
}: {
  id: string;
  title: string;
  count?: number;
  children: ReactNode;
  more?: ReactNode;
  /** Se presente: testata V15 (eyebrow + titolo sans); altrimenti la testata Cinzel delle altre pagine. */
  eyebrow?: string;
  /** Scheda V15: sezione come pannello a token (griglia a 2 colonne nelle schede entità). */
  panel?: boolean;
  /** Con `panel`: occupa entrambe le colonne. */
  wide?: boolean;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn(
        'space-y-3',
        panel && 'min-w-0 rounded-xl border border-line bg-surface p-5',
        panel && wide && 'lg:col-span-2',
        className,
      )}
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        {eyebrow ? (
          <SectionHeading eyebrow={eyebrow} id={`${id}-title`} title={title} count={count} />
        ) : (
          <h2
            id={`${id}-title`}
            className="font-sans text-xl font-bold tracking-tight text-fg-strong"
          >
            {title}
            {count != null && <span className="ml-2 text-sm font-medium text-fg">({count})</span>}
          </h2>
        )}
        {more}
      </div>
      {children}
    </section>
  );
}

/** Elenco di entità collegate come link reali (chip). */
export function RefLinks({
  dataset,
  lang,
  refs,
  limit,
}: {
  dataset: WorldDataset;
  lang: ResolvedPage['lang'];
  refs: EntityRef[];
  limit?: number;
}) {
  const locale = useLocaleStore((s) => s.locale);
  const shown = limit ? refs.slice(0, limit) : refs;
  return (
    <ul className="flex flex-wrap gap-2">
      {shown.map((ref) => {
        const href = refPath(lang, dataset, ref);
        const label = entityRefLabel(dataset, ref, locale);
        return (
          <li key={`${ref.type}:${ref.id}`}>
            {href ? (
              <Link to={href} className="chip hover:border-interactive hover:text-fg-strong">
                {label}
              </Link>
            ) : (
              <span className="chip">{label}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Elenco "ricco": link + una riga di descrizione (per indici e landing). */
export function LinkCards({
  items,
  list,
}: {
  /** `image`: tipo di entità di cui mostrare il disegno (id = `key`). */
  items: { key: string; href: string; title: string; description?: string; meta?: string; image?: EntityImageKind }[];
  /** Vista a elenco (una colonna): stesso markup, altra griglia. */
  list?: boolean;
}) {
  return (
    <ul className={cn('grid gap-3', !list && 'sm:grid-cols-2 lg:grid-cols-3')}>
      {items.map((it) => (
        <li key={it.key} className="cv-auto">
          <Link
            to={it.href}
            className="block h-full rounded-xl border border-line bg-surface p-4 transition hover:border-wa-ui"
          >
            <span className="flex items-center gap-3">
              {it.image && (
                <span className="block h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
                  <EntityImage kind={it.image} id={it.key} name={it.title} />
                </span>
              )}
              <span className="block min-w-0 flex-1">
                <span className="block font-sans text-base font-bold text-fg-strong">{it.title}</span>
                {it.meta && <span className="block text-[11px] font-mono uppercase tracking-wide text-wa-text mt-0.5">{it.meta}</span>}
              </span>
            </span>
            {it.description && (
              <span className="block text-sm text-fg leading-relaxed mt-1.5 line-clamp-3">{it.description}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function FactList({ items }: { items: { label: string; value: ReactNode }[] }) {
  const shown = items.filter((i) => i.value !== undefined && i.value !== null && i.value !== '');
  if (shown.length === 0) return null;
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
      {shown.map((i) => (
        <div key={i.label} className="min-w-0 rounded-lg border border-line bg-surface px-3 py-2">
          <dt className="font-mono text-[11px] uppercase tracking-wide text-fg">{i.label}</dt>
          <dd className="mt-0.5 min-w-0 font-medium text-fg-strong [&_a]:text-wa-text [&_a]:hover:underline">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MapCta({ to, label, secondary, accent }: { to: string; label: string; secondary?: boolean; accent?: boolean }) {
  return (
    <Link
      to={to}
      className={cn(
        accent ? 'btn bg-wa-fill text-wa-on hover:brightness-110' : secondary ? 'btn-ghost' : 'btn-primary',
        'inline-flex items-center gap-2',
      )}
    >
      <span aria-hidden>◈</span> {label}
    </Link>
  );
}

/** Nota su fonti e titolarità dell'opera (niente markup che suggerisca ufficialità). */
export function SourceNote({ dataset }: { dataset: WorldDataset }) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const title = getLocalizedText(dataset.world.title, locale);
  const md = dataset.world.metadata ?? {};
  const owners = [md.author, md.publisher].filter((x): x is string => typeof x === 'string').join(' / ');
  return (
    <aside className="text-xs text-fg leading-relaxed border-t border-line pt-4">
      {t('seoPages.sourceNote', { world: title, owners: owners || title })}{' '}
      <Link
        to={aboutCorrectionsPath(lang)}
        onClick={() => useReportStore.getState().setSourcePage(window.location.href)}
        className="text-wa-text underline"
      >
        {t('seoPages.reportError')}
      </Link>
    </aside>
  );
}

/** Link "vedi tutti" verso un indice. */
export function SeeAll({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="text-sm font-semibold text-wa-text hover:underline">
      {label} →
    </Link>
  );
}

/** Paginazione con link reali (`/page/N`), crawlabili, ognuna con canonical propria. */
export function Pagination({ resolved }: { resolved: ResolvedPage }) {
  const { t } = useTranslation();
  const p = resolved.page;
  if (p.kind !== 'category' && p.kind !== 'timeline') return null;
  if (p.pageCount <= 1) return null;
  const href = (n: number) =>
    p.kind === 'timeline'
      ? timelinePath(resolved.lang, p.dataset, n)
      : categoryPath(resolved.lang, p.dataset, p.category, n);
  return (
    <nav aria-label={t('seoPages.pagination')} className="flex flex-wrap items-center gap-2 text-sm">
      {Array.from({ length: p.pageCount }, (_, i) => i + 1).map((n) =>
        n === p.page ? (
          <span key={n} aria-current="page" className="chip border-chakra-500/60 text-chakra-100">
            {t('seoPages.page', { n })}
          </span>
        ) : (
          <Link key={n} to={href(n)} className="chip hover:border-chakra-500/60">
            {t('seoPages.page', { n })}
          </Link>
        ),
      )}
    </nav>
  );
}
