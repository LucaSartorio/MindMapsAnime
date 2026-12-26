import { ART_BASE } from 'virtual:entity-art';
import { cn } from '@/lib/cn';
import { useWorldStore } from '@/store/useWorldStore';
import { resolveDropInImage, type EntityImageKind } from '@/utils/entityImage';

interface EntityImageProps {
  kind: EntityImageKind;
  id: string;
  name: string;
  className?: string;
  /**
   * Mondo di appartenenza. Di norma si risolve da solo dal mondo attivo: passalo
   * solo per mostrare entità di un mondo diverso da quello aperto.
   */
  worldSlug?: string;
  /** Immagine principale della pagina: caricata subito invece che all'avvicinarsi. */
  eager?: boolean;
}

/**
 * Immagine di un'entità, a riempimento del contenitore. Se esiste un file drop-in
 * (`src/assets/worlds/<slug>/<folder>/<id>.<ext>`) mostra quello, altrimenti il
 * disegno dell'entità: un SVG statico generato al build da `scripts/art/` con i dati
 * di `src/data/<mondo>/{looks,art}.ts` (ogni entità di ogni mondo ne ha sempre uno).
 */
export function EntityImage({ kind, id, name, className, worldSlug, eager }: EntityImageProps) {
  const activeSlug = useWorldStore((s) => s.worldSlug);
  return (
    <img
      src={resolveDropInImage(kind, id) ?? `${ART_BASE}/${worldSlug ?? activeSlug}/${id}.svg`}
      alt={name}
      loading={eager ? undefined : 'lazy'}
      decoding="async"
      // I ritratti sono verticali: nei riquadri larghi il ritaglio resta sul volto.
      style={kind === 'character' ? { objectPosition: '50% 28%' } : undefined}
      className={cn('block h-full w-full object-cover', className)}
    />
  );
}
