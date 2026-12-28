import { Dash } from './homeStyle';

interface SectionHeadProps {
  /** Numerazione della sezione ("01"). */
  index: string;
  eyebrow: string;
  /** Id dell'`<h2>`: la `<section>` lo usa per `aria-labelledby` e le ancore. */
  id: string;
  title: string;
  lead?: string;
}

/** Testata di sezione della home: eyebrow numerato (mono), titolo (Inter 700) e, a destra da md, un lead. */
export function SectionHead({ index, eyebrow, id, title, lead }: SectionHeadProps) {
  return (
    <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-8">
      <div>
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.17em] text-interactive">
          <Dash />
          {index} / {eyebrow}
        </p>
        <h2
          id={id}
          // Bersaglio delle ancore dell'header: focalizzabile solo via script (HomePage), mai nel Tab.
          tabIndex={-1}
          className="mt-2.5 font-sans font-bold text-3xl md:text-[2.5rem] leading-[1.08] tracking-tight text-fg-strong scroll-mt-20"
        >
          {title}
        </h2>
      </div>
      {lead && <p className="max-w-[25rem] text-sm text-fg">{lead}</p>}
    </header>
  );
}
