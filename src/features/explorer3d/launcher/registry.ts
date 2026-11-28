import type { SceneManifest } from '../types';
import { SCENE_MANIFESTS } from './manifests';
import { SCENE_LOADERS } from './loaders';

/** The enabled scene of a location, or `undefined` (no scene, or a prototype in a production build). */
export function findLocationScene(worldId: string, locationId: string): SceneManifest | undefined {
  return SCENE_MANIFESTS.find(
    (m) => m.worldId === worldId && m.locationId === locationId && SCENE_LOADERS[m.id] !== undefined,
  );
}

export function findSceneById(id: string): SceneManifest | undefined {
  return SCENE_MANIFESTS.find((m) => m.id === id && SCENE_LOADERS[m.id] !== undefined);
}

/**
 * Oldest browsers that run the 3D viewer: WebGL 2 (three.js r163+ dropped WebGL 1), ResizeObserver, Pointer Events,
 * on top of the site's own build target (Vite `modules`: Chrome 87, Edge 88, Firefox 78, Safari 14). Safari is the
 * binding one: WebGL 2 shipped in Safari 15. Browser names, not translated.
 */
export const EXPLORER_MIN_BROWSERS = 'Chrome 87, Edge 88, Firefox 78, Safari 15';

/**
 * `ok` · `browser`: the browser lacks the APIs the viewer needs (too old) · `webgl`: the APIs exist but no WebGL 2
 * context can be created (hardware acceleration off, GPU or driver blocklisted).
 */
export type ExplorerSupport = 'ok' | 'browser' | 'webgl';

let cachedSupport: ExplorerSupport | undefined;

/**
 * Cheap capability probe, run after hydration (never during render: SSR has no window) and BEFORE any 3D download,
 * so an unsupported device never pays for the chunks. Cached for the page: one throwaway WebGL 2 context at most,
 * released at once.
 */
export function probeExplorerSupport(): ExplorerSupport {
  if (cachedSupport) return cachedSupport;
  cachedSupport = detect();
  return cachedSupport;
}

function detect(): ExplorerSupport {
  const w = window as unknown as Record<string, unknown>;
  if (typeof w.WebGL2RenderingContext === 'undefined' || typeof w.ResizeObserver === 'undefined' || typeof w.PointerEvent === 'undefined') {
    return 'browser';
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return 'webgl';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return 'ok';
  } catch {
    return 'webgl';
  }
}
