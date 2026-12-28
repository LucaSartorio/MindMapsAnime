/**
 * Version of the drawing code (templates, components, timelines). Bump it when the same data would
 * give a visibly different video: it is written in the manifest and stops the batch from reusing an
 * interrupted render made by older code. It never re-renders published content.
 * 3 = "1 story arc" in the singular.
 * 1 = videos before the V15 branding (no version in their manifest).
 */
export const RENDERING_VERSION = 3;
