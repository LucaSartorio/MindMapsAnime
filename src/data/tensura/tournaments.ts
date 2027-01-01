import type { Tournament } from '@/types';
import { L, tournamentKit } from '../shared/tournamentKit';

/** Il torneo di combattimento del festival di fondazione di Tempest. */
const { side, group, match, char } = tournamentKit('char-tsr-');
const eventId = 'evt-tsr-fighting-tournament';

export const tsrTournaments: Tournament[] = [
  {
    id: 'tourn-tsr-martial-arts-tournament',
    worldId: 'world-tensura',
    name: 'Martial Arts Tournament',
    localizedName: L('Il torneo di combattimento', 'Martial Arts Tournament'),
    locationId: 'loc-tsr-arena',
    arcId: 'arc-tsr-founders-festival',
    order: 1,
    format: 'bracket',
    description: L(
      "Durante il festival di fondazione, otto contendenti si sfidano nell'arena di Tempest. Chi vince può entrare fra i Quattro d'élite oppure affrontare Rimuru; Shion, Diablo e Benimaru restano fuori gara perché vincerebbero troppo facilmente.",
      "During the founding festival, eight contenders face each other in Tempest's arena. The winner may join the Elite Four or challenge Rimuru; Shion, Diablo and Benimaru are kept out because they would win too easily.",
    ),
    rounds: [
      {
        name: L('Quarti di finale', 'Quarter-finals'),
        matches: [
          match(group(L('Gozul', 'Gozul')), group(L('Mezul', 'Mezul')), 0, {
            eventId,
            note: L('Si affrontano il capo degli uomini toro e quello degli uomini cavallo.', 'The chiefs of the bull folk and of the horse folk face each other.'),
          }),
          match(side('masayuki-honjo'), group(L('Jinrai', 'Jinrai')), 0, {
            eventId,
            note: L('Jinrai rinuncia per far avanzare Masayuki.', 'Jinrai forfeits so that Masayuki goes through.'),
          }),
          match(side('gobta'), group(L('Gaiye', 'Gaiye')), 0, {
            eventId,
            note: L("Gaiye domina a lungo, poi Gobta vince con l'aiuto di Ranga.", 'Gaiye has the upper hand until Gobta wins with the help of Ranga.'),
          }),
          match(side('geld'), side('carrion', L('Lion Mask', 'Lion Mask')), 1, {
            eventId,
            note: L('Geld riconosce la sconfitta. Dietro la maschera di Lion Mask c’è Carrion.', 'Geld concedes. Behind the Lion Mask disguise is Carrion.'),
          }),
        ],
      },
      {
        name: L('Semifinali', 'Semi-finals'),
        matches: [
          match(group(L('Gozul', 'Gozul')), side('masayuki-honjo'), 1, {
            eventId,
            note: L('Dopo un discorso di Masayuki, Gozul rinuncia e rimanda la sfida al labirinto.', 'After a speech by Masayuki, Gozul forfeits and puts off the challenge to the labyrinth.'),
          }),
          match(side('gobta'), side('carrion', L('Lion Mask', 'Lion Mask')), 0, {
            eventId,
            note: L("Lion Mask è in vantaggio, ma con l'aiuto di Rimuru e Ranga Gobta ottiene che si ritiri.", 'Lion Mask has the upper hand, but with help from Rimuru and Ranga, Gobta gets the masked fighter to forfeit.'),
          }),
        ],
      },
      {
        name: L('Finale', 'Final'),
        matches: [
          match(side('masayuki-honjo'), side('gobta'), 1, {
            eventId,
            note: L('Gobta, fuso con Ranga, manca il bersaglio, ma Masayuki preferisce ritirarsi.', 'Gobta, fused with Ranga, misses the target, but Masayuki chooses to forfeit.'),
          }),
        ],
      },
    ],
    winnerIds: [char('gobta')],
    outcome: L("Gobta vince per l'abbandono di Masayuki ed entra fra i Quattro d'élite.", "Gobta wins by Masayuki's forfeit and joins the Elite Four."),
    mangaChapters: ['113', '115'],
    animeEpisodes: ['ep. 69', 'ep. 70'],
    canonStatus: 'canon',
    referenceStatus: 'verified',
    tags: ['festival'],
  },
];
