import { Dash } from '@/components/home/homeStyle';

/**
 * Testata di sezione V15 delle pagine dei mondi: eyebrow mono con l'accento del mondo (variante di testo accessibile,
 * `text-wa-text`), titolo sans bold e, accanto, il conteggio. `focusable` rende il titolo bersaglio di uno scroll
 * da script (`tabIndex=-1`, mai nel Tab).
 */
export function SectionHeading({
  eyebrow,
  id,
  title,
  count,
  focusable,
  large,
}: {
  eyebrow: string;
  id: string;
  title: string;
  count?: number;
  focusable?: boolean;
  large?: boolean;
}) {
  return (
    <div>
      <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.17em] text-wa-text">
        <Dash />
        {eyebrow}
      </p>
      <h2
        id={id}
        tabIndex={focusable ? -1 : undefined}
        className={`mt-2 font-sans font-bold leading-[1.08] tracking-tight text-fg-strong ${large ? 'text-3xl md:text-[2.5rem]' : 'text-2xl md:text-3xl'}`}
      >
        {title}
        {count != null && <span className="ml-2 font-sans text-base font-medium text-fg">({count})</span>}
      </h2>
    </div>
  );
}
