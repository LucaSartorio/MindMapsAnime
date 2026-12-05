import { factionKit, L, type FactionExtras } from '../shared/factionKit';

const { m, x, g, succ } = factionKit('char-sl-');

/**
 * Organigrammi e successioni (scheda e pagina della fazione). `m()` = personaggio del dataset; `x()` = persona senza
 * scheda (solo il nome: gli altri capigilda, gli ispettori, i membri delle squadre). Solo gerarchie dichiarate dalle
 * fonti: nessuna gerarchia è inventata per le gilde di cui si conosce il solo capo.
 */
export const slStructure: Record<string, FactionExtras> = {
  'faction-sl-korean-hunters-association': {
    succession: [succ(L('Presidente', 'Chairman'), [m('go-gunhee', L('muore nella guerra con i Monarchi', 'dies in the war with the Monarchs')), m('woo-jinchul', L('gli succede', 'succeeds him'))])],
    structure: [
      g(L('Squadra di sorveglianza', 'Surveillance team'), [
        m('woo-jinchul', L('ispettore capo, prima di diventare presidente', 'chief inspector, before becoming chairman')),
        m('kang-taeshik', L('ispettore, in segreto un sicario', 'inspector, secretly a hitman')),
      ]),
    ],
  },
  'faction-sl-hunters-guild': {
    structure: [
      g(L('Vertice', 'Leadership'), [
        m('choi-jongin', L('capogilda', 'guild master')),
        m('cha-hae-in', L('vicecapogilda', 'vice guild master')),
      ]),
      g(L("Squadra d'assalto B", 'Strike Team B'), [
        m('son-kihoon', L('capo squadra', 'team leader')),
        x('Lee Bora'),
        x('Gina'),
        x('Han Semi'),
        x('Seo Jiwoo'),
      ]),
    ],
  },
  'faction-sl-white-tiger-guild': {
    structure: [
      g(L('Vertice', 'Leadership'), [m('baek-yoonho', L('capogilda', 'guild master'))]),
      g(L('Reparti e membri', 'Departments and members'), [
        m('ahn-sangmin', L('capo del secondo reparto di gestione', 'chief of the 2nd Division Management Department')),
        m('iron', L('Kim Chul, tank di rango A: muore nel Red Gate e diventa un\'ombra', 'Kim Chul, A-rank tank: dies in the Red Gate and becomes a shadow')),
      ]),
    ],
  },
  'faction-sl-ahjin-guild': {
    structure: [
      g(L('Vertice', 'Leadership'), [
        m('sung-jinwoo', L('fondatore e capogilda', 'founder and guild master')),
        m('yoo-jinho', L('vicepresidente', 'vice-chairman')),
      ]),
      g(L('Altri membri', 'Other members'), [
        x('Yoo Soohyun', L('Hunter di rango A', 'A-rank Hunter')),
        m('cha-hae-in', L('si unisce più avanti', 'joins later')),
      ]),
    ],
  },
  'faction-sl-scavenger-guild': {
    structure: [
      g(L('Vertice', 'Leadership'), [m('thomas-andre', L('capo della gilda', 'head of the guild'))]),
      g(L('Hunter', 'Hunters'), [m('hwang-dongsoo', L('Hunter coreano di rango S', 'Korean S-rank Hunter'))]),
    ],
  },
  'faction-sl-draw-sword-guild': {
    succession: [succ(L('Capogilda', 'Guild master'), [m('goto-ryuji', L('muore nella quarta incursione di Jeju', 'dies in the fourth Jeju raid')), m('sugimoto-reiji', L('gli succede', 'succeeds him'))])],
  },
  'faction-sl-shadow-army': {
    structure: [
      g(L('Padroni', 'Masters'), [
        m('sung-jinwoo', L('Monarca delle Ombre', 'Shadow Monarch')),
        m('ashborn', L('padrone originale', 'original master')),
      ]),
      g(L('Gran Maresciallo', 'Grand Marshal'), [m('bellion', L('la più forte tra le ombre', 'the strongest of the shadows'))]),
      g(L('Marescialli', 'Marshals'), [
        m('igris', L("già cavaliere di Ashborn", "formerly Ashborn's knight")),
        m('beru', L('prima generale, poi maresciallo', 'first a general, later a marshal')),
      ]),
      g(L('Soldati', 'Soldiers'), [
        m('iron', L('ombra di Kim Chul', "Kim Chul's shadow")),
        m('tank', L('ombra di un orso di ghiaccio', 'shadow of an ice bear')),
        m('hwang-dongsoo', L('Greed', 'Greed')),
        m('kaisel', L('viverna, usata per volare', 'wyvern, used for flight')),
        m('kargalgan', L('sciamano degli orchi, ombra di rango S (Fang o Tusk)', 'orc shaman, S-rank-level shadow (Fang or Tusk)')),
      ]),
    ],
  },
  'faction-sl-monarchs': {
    structure: [
      g(L('Capo', 'Leader'), [m('antares', L('Re dei Draghi', 'King of Dragons'))]),
      g(L('Monarchi originali', 'Original Monarchs'), [
        m('baran', L('Re dei Demoni', 'King of Demons')),
        m('legia', L('Re dei Giganti', 'King of Giants')),
        m('rakan', L('Re delle Bestie', 'King of Beasts')),
        m('sillad', L('Re del Popolo della Neve', 'King of Snow Folk')),
        m('querehsha', L('Regina degli Insetti', 'Queen of Insects')),
        m('tarnak', L('Re degli Umanoidi Mostruosi', 'King of Monstrous Humanoids')),
        m('yogumunt', L('Re degli Spettri Demoniaci', 'King of Demonic Spectres')),
      ]),
    ],
  },
  'faction-sl-rulers': {
    structure: [
      g(L('«Vasi» umani noti', 'Known human vessels'), [
        m('thomas-andre', L('primo tra gli Hunter di livello nazionale', 'first among the National Level Hunters')),
        m('liu-zhigang', L('secondo tra gli Hunter di livello nazionale', 'second among the National Level Hunters')),
        m('christopher-reed', L('il primo vaso a morire', 'the first vessel to die')),
        m('siddharth-bachchan', L('quarto tra gli Hunter di livello nazionale', 'fourth among the National Level Hunters')),
        m('go-gunhee', L("presidente dell'Associazione Hunter coreana", 'chairman of the Korean Hunters Association')),
        m('sung-ilhwan', L('padre di Jinwoo', "Jinwoo's father")),
      ]),
    ],
  },
};
