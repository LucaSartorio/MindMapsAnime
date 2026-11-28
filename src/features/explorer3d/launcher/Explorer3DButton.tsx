import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { EXPLORER_MIN_BROWSERS, findLocationScene, probeExplorerSupport, type ExplorerSupport } from './registry';
import { useExplorer3dStore } from './store';
import { preloadExplorerViewer } from './Explorer3DHost';

interface Explorer3DButtonProps {
  worldId: string;
  locationId: string;
  /** Called right before the viewer opens (the location scheda closes: the viewer is full screen). */
  onOpen: () => void;
}

/**
 * "Explore in 3D" entry point. Renders nothing when the location has no enabled scene, so locations without 3D get
 * no dead button. The first render depends only on build-time data (same output on server and client); right after
 * hydration the browser is probed (no 3D download). On an unsupported browser/device the button stays visible but
 * `aria-disabled`, with a tooltip (hover/focus) and, on tap, a status line saying why and what to update.
 */
export function Explorer3DButton({ worldId, locationId, onOpen }: Explorer3DButtonProps) {
  const { t } = useTranslation();
  const open = useExplorer3dStore((s) => s.open);
  const scene = findLocationScene(worldId, locationId);
  const [support, setSupport] = useState<ExplorerSupport | null>(null);
  const [showReason, setShowReason] = useState(false);
  useEffect(() => {
    if (scene) setSupport(probeExplorerSupport());
  }, [scene]);
  if (!scene) return null;

  const blocked = support === 'browser' || support === 'webgl';
  const reasonId = `explorer3d-unsupported-${scene.id}`;
  const reason = support === 'browser' ? t('explorer3d.errors.browser', { browsers: EXPLORER_MIN_BROWSERS }) : t('explorer3d.errors.webgl');

  return (
    <>
      <span className="group relative inline-flex" data-explorer3d-support={support ?? 'pending'}>
        <Button
          variant="ghost"
          aria-disabled={blocked || undefined}
          aria-describedby={blocked ? reasonId : undefined}
          className={blocked ? 'cursor-not-allowed opacity-60' : undefined}
          onClick={() => {
            const s = support ?? probeExplorerSupport();
            if (s !== 'ok') {
              setSupport(s);
              setShowReason(true);
              return;
            }
            performance.mark('explorer3d:open');
            // Start the download on click (not on hover/idle: ordinary visits must not fetch any 3D byte).
            void preloadExplorerViewer();
            onOpen();
            open(scene.id, locationId);
          }}
        >
          {/* Not colour-only: the glyph changes too when the 3D is unavailable. */}
          <span aria-hidden className="mr-1">{blocked ? '⚠' : '◈'}</span>
          {t('explorer3d.open')}
          {scene.status === 'prototype' && (
            <span className="ml-1.5 rounded bg-ember-700/80 px-1 text-[10px] uppercase tracking-wide text-white">
              {t('explorer3d.prototypeBadge')}
            </span>
          )}
        </Button>
        {blocked && (
          <span
            id={reasonId}
            role="tooltip"
            className="pointer-events-none absolute bottom-full left-0 z-20 mb-2 hidden w-72 max-w-[80vw] rounded-md bg-ink-900 px-3 py-2 text-left text-xs leading-snug text-ink-100 shadow-lg ring-1 ring-ink-500 group-focus-within:block group-hover:block"
          >
            {reason}
          </span>
        )}
      </span>
      {blocked && showReason && (
        <p role="status" className="basis-full text-xs text-yellow-200">
          {reason}
        </p>
      )}
    </>
  );
}
