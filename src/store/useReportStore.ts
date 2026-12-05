import { create } from 'zustand';

/** Stato del modale "Segnala un bug / Proponi una miglioria". */
interface ReportState {
  isOpen: boolean;
  /**
   * Pagina da cui il lettore è arrivato con il link "Segnala un errore" della nota fonti (→ About#corrections):
   * il modulo la invia al posto dell'URL di About, così la correzione indica l'entità sbagliata.
   */
  sourcePage: string | null;
  open: () => void;
  close: () => void;
  setSourcePage: (url: string | null) => void;
}

export const useReportStore = create<ReportState>((set) => ({
  isOpen: false,
  sourcePage: null,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  setSourcePage: (sourcePage) => set({ sourcePage }),
}));
