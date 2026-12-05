import type { BattleOutcome } from '@/types';
import { battleKit } from '../shared/battleKit';

const { win, stop } = battleKit('char-sl-');
const L = (it: string, en: string) => ({ it, en });

/**
 * Esiti degli scontri di Solo Leveling (bilancio nella scheda personaggio), solo dove la descrizione
 * dell'evento (webtoon, fonti del manifesto S1/S3, tutte `needs_verification`) dichiara lo scontro e l'esito.
 * Non compaiono: scontri con avversari senza scheda (Kasaka, Baruka, Kargalgan, Kang Taeshik, boss del Doppio
 * Dungeon, orchi, Giganti), allenamenti (Cha Hae-In contro Igris e Beru), uccisioni senza scontro descritto
 * (Reed, Go Gunhee), la quarta incursione di Jeju (il Re delle Formiche non ha scheda propria) e l'invasione di
 * Antares (nessun combattimento nel testo). `sides` ⊂ `characterIds` di ogni evento: nessun evento è stato modificato.
 */
export const slBattles: Record<string, BattleOutcome> = {
  'evt-sl-igris-first-shadow': win(
    ['sung-jinwoo'],
    ['igris'],
    L('Igris, sconfitto nella prova, diventa la prima ombra con nome di Jinwoo.', 'Igris, defeated in the trial, becomes Jinwoo\'s first named shadow.'),
  ),
  'evt-sl-baran-defeated': win(['sung-jinwoo'], ['baran']),
  'evt-sl-ant-king-beru': win(
    ['sung-jinwoo'],
    ['beru'],
    L('Beru è l\'ombra estratta dal Re delle Formiche, che non ha una scheda propria: lo scontro è contro di lui.', 'Beru is the shadow extracted from the Ant King, who has no page of his own: the fight is against the Ant King.'),
  ),
  'evt-sl-legia-king-of-giants-killed': win(['sung-jinwoo'], ['legia']),
  'evt-sl-hwang-dongsoo-becomes-greed': win(['sung-jinwoo'], ['hwang-dongsoo']),
  'evt-sl-jinwoo-beats-thomas-andre': win(['sung-jinwoo'], ['thomas-andre']),
  'evt-sl-monarchs-close-in-on-jinwoo': stop(
    ['sung-jinwoo'],
    ['rakan', 'querehsha', 'sillad'],
    L('Jinwoo uccide Querehsha, ma Rakan e Sillad lo abbattono; interviene poi Ashborn (evento successivo).', 'Jinwoo kills Querehsha, but Rakan and Sillad bring him down; Ashborn then steps in (next event).'),
  ),
  'evt-sl-jinwoo-kills-rakan-and-sillad': win(
    ['sung-jinwoo', 'sung-ilhwan'],
    ['rakan', 'sillad'],
    L('Sung Ilhwan trattiene i due Monarchi finché Jinwoo si risveglia e li uccide.', 'Sung Ilhwan holds the two Monarchs off until Jinwoo awakens and kills them.'),
  ),
  'evt-sl-rulers-kill-antares': win(
    ['sung-jinwoo'],
    ['antares'],
    L('Jinwoo da solo non basta: il colpo mortale ad Antares lo infliggono i Sovrani, che non hanno una scheda.', 'Jinwoo cannot do it alone: the killing blow to Antares is dealt by the Rulers, who have no page.'),
  ),
  'evt-sl-antares-defeated-again': win(['sung-jinwoo'], ['antares']),
};
