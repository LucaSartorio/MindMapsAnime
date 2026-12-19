/**
 * Scroll-spy della home (chunk lazy, caricato solo sulla home dopo il mount): riporta la chiave della sezione
 * visibile. Lo scroll avviene in `#app-scroll`, non nella window. In cima (hero) → `null` (= Home).
 */
export function watchHomeSections(
  sections: ReadonlyArray<readonly [key: string, id: string]>,
  onChange: (key: string | null) => void,
): () => void {
  const root = document.getElementById('app-scroll');
  const target: HTMLElement | Window = root ?? window;
  let raf = 0;
  const update = () => {
    raf = 0;
    const box = root?.getBoundingClientRect();
    const top = box?.top ?? 0;
    const height = box?.height ?? window.innerHeight;
    const line = top + height * 0.4;
    let active: string | null = null;
    for (const [key, id] of sections) {
      const el = document.getElementById(id);
      const sec = el?.closest('section') ?? el;
      if (sec && sec.getBoundingClientRect().top <= line) active = key;
    }
    onChange(active);
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  target.addEventListener('scroll', onScroll, { passive: true });
  update();
  return () => {
    target.removeEventListener('scroll', onScroll);
    if (raf) cancelAnimationFrame(raf);
  };
}
