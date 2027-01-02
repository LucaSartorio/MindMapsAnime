import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import type { WorldDataset } from '@/types';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EntityImage } from '@/components/common/EntityImage';
import { Button } from '@/components/common/Button';
import { RouteStepper } from '@/components/map/RouteStepper';
import { ReferencePill } from '@/components/common/StatusPill';
import { useMapStore, useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText, getEntityDisplayName } from '@/utils/localization';
import { formatMediaRefs } from '@/lib/mediaRefs';
import { findArc, findCharacter, findLocation, findRoute } from '@/lib/entities';
import { mapPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';

interface RouteDetailsModalProps {
  dataset: WorldDataset;
  routeId: string;
}

export function RouteDetailsModal({
  dataset,
  routeId,
}: RouteDetailsModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const { t } = useTranslation();
  const route = findRoute(dataset, routeId);
  const close = useUiStore((s) => s.closeModal);
  const openLocation = useUiStore((s) => s.openLocationModal);
  const openCharacter = useUiStore((s) => s.openCharacterModal);
  const openArc = useUiStore((s) => s.openArcModal);
  const openEvent = useUiStore((s) => s.openEventModal);
  const setSelectedRoute = useMapStore((s) => s.setSelectedRoute);
  const navigate = useNavigate();
  const seoLang = useSeoLang();

  // Tappa corrente condivisa con lo stepper: la lista sotto evidenzia la stessa
  // tappa (e segna come "fatte" quelle già passate) mentre la play avanza.
  const [activeStep, setActiveStep] = useState(0);
  const steps = useMemo(
    () => (route ? [...route.steps].sort((a, b) => a.order - b.order) : []),
    [route],
  );

  if (!route) {
    return (
      <Modal open onClose={close} title={t("modals.notFound")} size="sm">
        <p>{t("modals.invalidRef")}</p>
      </Modal>
    );
  }

  const protagonists = route.protagonistCharacterIds
    .map((id) => findCharacter(dataset, id))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const arc = findArc(dataset, route.arcId);

  return (
    <Modal
      open
      onClose={close}
      media={<EntityImage kind="route" id={route.id} name={getLocalizedText(route.localizedName, locale) || route.name} />}
      eyebrow={t("modals.route")}
      title={getLocalizedText(route.localizedName, locale) || route.name}
      badges={
        <>
          <Badge>{t('modals.stepCount', { count: steps.length })}</Badge>
          {arc && <Badge variant="accent">{getLocalizedText(arc.localizedName, locale) || arc.name}</Badge>}
          {route.referenceStatus && (
            <ReferencePill status={route.referenceStatus} />
          )}
        </>
      }
      footer={
        <>
          <Button
            variant="ember"
            onClick={() => {
              setSelectedRoute(route.id);
              navigate(mapPath(seoLang, dataset));
              close();
            }}
          >
            {t("modals.showOnMap")}
          </Button>
          <Button variant="primary" onClick={close}>
            {t("modals.close")}
          </Button>
        </>
      }
    >
      <p className="leading-relaxed">
        {getLocalizedText(route.description, locale)}
      </p>

      {/* "Segui il percorso": cammina la mappa tappa per tappa (Prev/Next/Play). */}
      {steps.length > 1 && (
        <RouteStepper
          dataset={dataset}
          routeId={route.id}
          steps={steps}
          activeIndex={activeStep}
          onActiveIndexChange={setActiveStep}
        />
      )}

      {((route.mangaChapters?.length ?? 0) > 0 || (route.animeEpisodes?.length ?? 0) > 0) && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('modals.references')}
          </h3>
          {route.mangaChapters?.length ? (
            <p className="text-ink-300">
              <strong>{t('modals.manga')}:</strong> {formatMediaRefs(route.mangaChapters, dataset.world, locale)}
            </p>
          ) : null}
          {route.animeEpisodes?.length ? (
            <p className="text-ink-300">
              <strong>{t('modals.anime')}:</strong> {formatMediaRefs(route.animeEpisodes, dataset.world, locale)}
            </p>
          ) : null}
        </section>
      )}

      {protagonists.length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('modals.protagonists')}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {protagonists.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => openCharacter(c.id)}
                className="chip hover:border-chakra-500/70 hover:text-fg-strong"
              >
                {getEntityDisplayName(c, locale)}
              </button>
            ))}
          </div>
        </section>
      )}

      {arc && (
        <button
          type="button"
          onClick={() => openArc(arc.id)}
          className="panel-soft p-3 w-full text-left hover:border-chakra-500/60"
        >
          <p className="text-[10px] uppercase tracking-widest text-chakra-300 font-mono">
            {t("modals.mainArc")}
          </p>
          <p className="text-ink-100 mt-0.5">{getLocalizedText(arc.localizedName, locale) || arc.name}</p>
        </button>
      )}

      <section>
        <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
          {t('modals.stepsOrder')}
        </h3>
        <ol className="space-y-1.5">
          {steps.map((s, i) => {
            const loc = findLocation(dataset, s.locationId);
            const ev = s.eventId
              ? dataset.events.find((e) => e.id === s.eventId)
              : undefined;
            // Con lo stepper attivo: la tappa corrente si illumina, quelle già
            // passate restano segnate → si capisce a colpo d'occhio dove si è.
            const isCurrent = steps.length > 1 && i === activeStep;
            const isDone = steps.length > 1 && i < activeStep;
            return (
              <li
                key={s.order}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'panel-soft px-3 py-2 flex items-center gap-2 transition',
                  isCurrent && 'border-chakra-400/70 bg-chakra-500/10 shadow-focus',
                )}
              >
                <Badge
                  variant={isCurrent ? 'accent' : 'default'}
                  className={isDone ? 'text-chakra-300' : undefined}
                >
                  {isDone ? '✓' : `#${s.order}`}
                </Badge>
                <div className="flex-1 min-w-0">
                  {loc ? (
                    <button
                      type="button"
                      onClick={() => openLocation(loc.id)}
                      // Tappe passate: ✓ + testo secondario (prima l'intera riga era
                      // al 60 % di opacità, sotto la soglia di contrasto). UX-01.
                      className={cn('text-left hover:text-chakra-200 truncate block', isDone ? 'text-ink-300' : 'text-ink-100')}
                    >
                      {getLocalizedText(s.title ?? s.label, locale) ||
                        getLocalizedText(loc.localizedName, locale) ||
                        (getLocalizedText(loc.localizedName, locale) || loc.name)}
                    </button>
                  ) : (
                    <span className={cn('truncate', isDone ? 'text-ink-300' : 'text-ink-100')}>
                      {getLocalizedText(s.title ?? s.label, locale) || '—'}
                    </span>
                  )}
                  {s.notes && (
                    <p className="text-[11px] text-ink-300">
                      {getLocalizedText(s.notes, locale)}
                    </p>
                  )}
                </div>
                {ev && (
                  <button
                    type="button"
                    onClick={() => openEvent(ev.id)}
                    className="chip text-[10px] hover:border-chakra-500/70 hover:text-fg-strong"
                  >
                    {t('modals.eventLink')}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </Modal>
  );
}
