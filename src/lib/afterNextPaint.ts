/**
 * Esegue `fn` subito DOPO il prossimo fotogramma dipinto (rAF → task successivo).
 * Serve all'INP: il click mostra subito il suo feedback leggero (es. pin selezionato
 * + focus mode) e il lavoro pesante (montare una scheda) va in un task separato,
 * invece di ritardare il paint della risposta al click.
 * Restituisce la funzione che annulla l'esecuzione se non è ancora avvenuta.
 * Solo nel browser (handler di eventi), mai durante il render.
 */
export function afterNextPaint(fn: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const raf = requestAnimationFrame(() => {
    timer = setTimeout(fn, 0);
  });
  return () => {
    cancelAnimationFrame(raf);
    if (timer !== undefined) clearTimeout(timer);
  };
}
