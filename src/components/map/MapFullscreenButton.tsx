import { useSyncExternalStore } from 'react';
import { ControlButton } from '@xyflow/react';
import { useTranslation } from 'react-i18next';

function subscribe(onChange: () => void): () => void {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
}
const isActive = () => document.fullscreenElement != null;
const isSupported = () =>
  document.fullscreenEnabled === true && typeof document.documentElement.requestFullscreen === 'function';
const no = () => false;
const noSubscribe = () => () => {};

/**
 * Schermo intero (Fullscreen API) come ultimo pulsante dei `Controls` React Flow. Il bersaglio è
 * `documentElement`, così ToolRail, pannelli galleggianti e modali (portali nel body) restano usabili;
 * Esc lo gestisce il browser e `fullscreenchange` tiene il pulsante allineato. Dove l'API manca (es.
 * iPhone Safari) il pulsante non viene reso. Il canvas è solo-client: nessun rischio di idratazione,
 * e `getServerSnapshot` = false lo esclude comunque dal render del server.
 */
export function MapFullscreenButton() {
  const { t } = useTranslation();
  const supported = useSyncExternalStore(noSubscribe, isSupported, no);
  const active = useSyncExternalStore(subscribe, isActive, no);
  if (!supported) return null;
  const label = t(active ? 'map.controls.fullscreenExit' : 'map.controls.fullscreenEnter');
  return (
    <ControlButton
      aria-label={label}
      title={label}
      onClick={() => {
        // Rifiutato (gesto non valido, policy del browser) o senza Promise (WebKit datati): lo stato resta quello reale.
        try {
          void Promise.resolve(
            active ? document.exitFullscreen() : document.documentElement.requestFullscreen(),
          ).catch(() => {});
        } catch {
          /* nessuna azione */
        }
      }}
    >
      {active ? (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
        </svg>
      )}
    </ControlButton>
  );
}
