import { factionKit, L, type FactionExtras } from '../shared/factionKit';

const { m, x, g } = factionKit('char-tsr-');

/**
 * Organigrammi (scheda e pagina della fazione). `m()` = personaggio del dataset; `x()` = persona senza scheda
 * (solo il nome). Si indicano solo i ruoli che le fonti dichiarano.
 */
export const tsrStructure: Record<string, FactionExtras> = {
  'faction-tsr-jura-tempest-federation': {
    structure: [
      g(L('Guida', 'Leadership'), [m('rimuru-tempest', L('fondatore e sovrano', 'founder and ruler'))]),
      g(L('Accanto a Rimuru', "At Rimuru's side"), [
        m('shion', L('segretaria e guardia del corpo', 'secretary and bodyguard')),
        m('diablo', L('Primordiale nero al suo servizio', "Black Primordial in Rimuru's service")),
        m('ranga', L('compagno fedele', 'faithful companion')),
      ]),
      g(L('Forze armate', 'Armed forces'), [
        m('benimaru', L('Samurai General, comanda le forze di Tempest', "Samurai General, leads Tempest's forces")),
        m('hakuro', L('istruttore', 'instructor')),
        m('gobta', L('cavalieri dei lupi', 'goblin riders')),
        m('geld', L('orchi e grandi lavori', 'orcs and construction works')),
        m('gabiru', L('dragonewt', 'dragonewts')),
      ]),
      g(L('Informazioni', 'Intelligence'), [
        m('souei', L('spia ed esploratore', 'spy and scout')),
        m('souka', L('nella squadra di Souei', "in Souei's team")),
      ]),
      g(L('Amministrazione e mestieri', 'Government and crafts'), [
        m('rigurd', L('regge la città in assenza di Rimuru', 'runs the town while Rimuru is away')),
        m('rigur', L('capo dei cacciatori', 'head of the hunting party')),
        m('shuna', L('tessitura e magia', 'clothmaking and magic')),
        m('gard-mjollmile', L('finanze e promozione', 'finance and advertising')),
        m('kurobe', L('fabbro', 'blacksmith')),
        m('kaijin', L('fabbro', 'blacksmith')),
        m('vesta', L('ricercatore', 'researcher')),
      ]),
      g(L('Labirinto', 'Labyrinth'), [
        m('veldora-tempest', L('ultimo guardiano', 'final guardian')),
        m('kumara', L('guardiana di un piano', 'floor guardian')),
        m('adalman', L('guardiano', 'guardian')),
      ]),
      g(L('Demoni al Concilio', 'Demons assigned to the Council'), [m('testarossa'), m('ultima'), m('carrera')]),
      g(L('Dal popolo dei tengu', 'From the tengu people'), [m('momiji')]),
    ],
  },
  'faction-tsr-six-surviving-ogres': {
    structure: [
      g(L('I sei', 'The six'), [
        m('benimaru', L('principe degli ogre, poi Samurai General', 'ogre prince, later Samurai General')),
        m('shuna', L('principessa, sorella di Benimaru', "princess, Benimaru's sister")),
        m('shion', L('poi segretaria di Rimuru', "later Rimuru's secretary")),
        m('souei', L('poi capo delle spie', 'later head of the spies')),
        m('hakuro', L('maestro di spada', 'sword master')),
        m('kurobe', L('fabbro', 'blacksmith')),
      ]),
    ],
  },
  'faction-tsr-elite-four': {
    structure: [
      g(L('I quattro', 'The four'), [
        m('benimaru'),
        m('shion'),
        m('diablo'),
        m('gobta', L('vincitore del torneo', 'winner of the tournament')),
      ]),
    ],
  },
  'faction-tsr-goblin-riders': {
    structure: [
      g(L('Comandante', 'Commander'), [m('gobta')]),
      g(L('Addestratore', 'Trainer'), [m('hakuro')]),
      g(L('Cavalieri', 'Riders'), [m('gobzo')]),
    ],
  },
  'faction-tsr-team-reborn': {
    structure: [
      g(L('Comandante', 'Commander'), [m('shion')]),
      g(L('Membri', 'Members'), [m('gobzo')]),
    ],
  },
  'faction-tsr-souei-spy-corps': {
    structure: [
      g(L('Capo', 'Leader'), [m('souei')]),
      g(L('Agenti', 'Agents'), [
        m('souka'),
        x(L('Touka')),
        x(L('Saika')),
        m('glenda-attley', L('passata al suo servizio dopo la cattura', 'enters his service after her capture')),
      ]),
    ],
  },
  'faction-tsr-black-numbers': {
    structure: [
      g(L('Comandante', 'Commander'), [m('diablo')]),
      g(L('I tre Primordiali', 'The three Primordials'), [
        m('testarossa', L('Bianco', 'White')),
        m('ultima', L('Viola', 'Violet')),
        m('carrera', L('Giallo', 'Yellow')),
      ]),
      g(L('Seguaci di Diablo', "Diablo's followers"), [m('venom')]),
      g(L('Seguaci di Testarossa', "Testarossa's followers"), [m('moss'), x(L('Cien'))]),
      g(L('Seguaci di Ultima', "Ultima's followers"), [
        m('veyron', L('maggiordomo', 'butler')),
        x(L('Zonda'), L('luogotenente', 'lieutenant')),
      ]),
      g(L('Seguaci di Carrera', "Carrera's followers"), [m('esprit'), m('agera')]),
    ],
  },
  'faction-tsr-tempest-army-corps': {
    structure: [
      g(L('Comando supremo', 'Supreme command'), [m('benimaru')]),
      g(L('Primo corpo', 'First corps'), [
        m('gobta', L('comandante', 'commander')),
        m('hakuro', L('consigliere militare', 'military adviser')),
      ]),
      g(L('Secondo corpo', 'Second corps'), [m('geld', L('comandante', 'commander'))]),
      g(L('Terzo corpo (Hiryu e legione blu)', 'Third corps (Hiryu and blue legion)'), [
        m('gabiru', L('comandante', 'commander')),
      ]),
      g(L('Quarto corpo (Kurenai e legione rossa)', 'Fourth corps (Kurenai and red legion)'), [
        m('benimaru', L('comandante', 'commander')),
        x(L('Gobwa'), L('guida la guardia Kurenai', 'leads the Kurenai guard')),
      ]),
    ],
  },
  'faction-tsr-labyrinth-ten': {
    structure: [
      g(L('Guardiani', 'Guardians'), [
        m('adalman'),
        m('kumara'),
        m('gadora'),
        m('albert'),
        m('apito'),
        m('zegion'),
      ]),
    ],
  },
  'faction-tsr-twelve-guardian-lords': {
    structure: [
      g(L('I dodici', 'The twelve'), [
        m('benimaru'),
        m('shion'),
        m('ranga'),
        m('geld'),
        m('gabiru'),
        m('diablo'),
        m('testarossa'),
        m('ultima'),
        m('carrera'),
        m('kumara'),
        m('zegion'),
        m('adalman'),
      ]),
    ],
  },
  'faction-tsr-jura-forest-alliance': {
    structure: [
      g(L('Guida', 'Head'), [m('rimuru-tempest')]),
      g(L('Rappresentanti', 'Representatives'), [
        m('treyni', L('driadi', 'dryads')),
        m('abil', L('Lizardmen')),
        m('rigurd', L('goblin', 'goblins')),
        m('geld', L('orchi', 'orcs')),
      ]),
    ],
  },
  'faction-tsr-lizardmen-tribe': {
    structure: [
      g(L('Capotribù', 'Chieftain'), [m('abil')]),
      g(L('Figli del capotribù', "The chieftain's children"), [
        m('gabiru', L('guerriero, poi bandito', 'warrior, later banished')),
        m('souka', L('capitana della guardia del padre', "captain of her father's guard")),
      ]),
    ],
  },
  'faction-tsr-orc-horde': {
    structure: [
      g(L('Signore', 'Lord'), [m('orc-disaster')]),
      g(L('Guardia del signore', "Lord's guard"), [
        m('geld', L('figlio e guardia del corpo', 'son and bodyguard')),
      ]),
    ],
  },
  'faction-tsr-ramiris-retinue': {
    structure: [
      g(L('Signora', 'Mistress'), [m('ramiris')]),
      g(L('Guardiano', 'Guardian'), [m('beretta')]),
      g(L('Driadi', 'Dryads'), [m('treyni'), m('trya'), x(L('Doris'))]),
    ],
  },
  'faction-tsr-ten-great-demon-lords': {
    structure: [
      g(L('I seggi', 'The seats'), [
        m('guy-crimson'),
        m('milim-nava'),
        m('ramiris'),
        m('leon-cromwell'),
        m('dagruel'),
        m('dino'),
        m('carrion'),
        m('frey'),
        m('clayman'),
        m('roy-valentine', L('controfigura in pubblico', 'public double')),
      ]),
      g(L('Titolare nascosta', 'Hidden holder'), [m('luminous-valentine')]),
    ],
  },
  'faction-tsr-octagram': {
    structure: [
      g(L('Gli otto', 'The eight'), [
        m('guy-crimson', L('Continente di Ghiaccio', 'Ice Continent')),
        m('milim-nava', L('est del Continente Magico', 'east of the Magic Continent')),
        m('ramiris', L('labirinto', 'labyrinth')),
        m('dagruel', L('ovest del Continente Magico', 'west of the Magic Continent')),
        m('luminous-valentine', L('Lubelius')),
        m('dino'),
        m('leon-cromwell', L('El Dorado')),
        m('rimuru-tempest', L('Grande Foresta di Jura', 'Great Forest of Jura')),
      ]),
    ],
  },
  'faction-tsr-guys-court': {
    structure: [
      g(L('Signore', 'Lord'), [m('guy-crimson')]),
      g(L('Confidente', 'Confidante'), [m('velzard')]),
      g(L('Al suo servizio', 'In his service'), [
        m('raine', L('Primordiale del Blu', 'Primordial of Blue')),
        m('misery', L('Primordiale del Verde', 'Primordial of Green')),
      ]),
    ],
  },
  'faction-tsr-moderate-harlequin-alliance': {
    structure: [
      g(L('Vertice', 'Leadership'), [
        m('kagali', L('fondatrice e presidente', 'founder and president')),
        m('laplace', L('vicepresidente', 'vice president')),
      ]),
      g(L('Membri', 'Members'), [
        m('clayman', L('re demone di Jistav', 'Demon Lord of Jistav')),
        m('footman', L('maschera della collera', 'mask of anger')),
        m('tear', L('maschera del pianto', 'weeping mask')),
        x(L('Eva'), L('anziana degli elfi oscuri', 'elder of the dark elves')),
      ]),
      g(L('Mandante', 'Employer'), [m('yuuki-kagurazaka')]),
    ],
  },
  'faction-tsr-five-fingers': {
    structure: [
      g(L('Padrone', 'Master'), [m('clayman')]),
      g(L('Le dita', 'The fingers'), [
        m('yamza', L('Medio, comandante delle truppe', 'Middle Finger, army commander')),
        m('adalman', L('Indice', 'Index Finger')),
        m('mjurran', L('Anulare', 'Ring Finger')),
        m('kumara'),
      ]),
    ],
  },
  'faction-tsr-three-beastketeers': {
    structure: [
      g(L('Signore', 'Liege'), [m('carrion')]),
      g(L('I tre', 'The three'), [m('albis', L('capo', 'leader')), m('phobio'), m('suphia')]),
    ],
  },
  'faction-tsr-dragon-faithful': {
    structure: [
      g(L('Divinità venerata', 'Worshipped deity'), [m('milim-nava')]),
      g(L('Clero', 'Priesthood'), [
        m('middray', L('capo dei sacerdoti', 'head priest')),
        x(L('Hermes'), L('assistente', 'assistant')),
      ]),
    ],
  },
  'faction-tsr-milim-army': {
    structure: [
      g(L('Sovrana', 'Sovereign'), [m('milim-nava')]),
      g(L('Cavalieri delle bestie volanti', 'Flying beast knights'), [
        m('carrion', L('comandante supremo', 'supreme commander')),
        m('suphia', L('capitana', 'captain')),
        m('phobio', L('vicecapitano', 'vice captain')),
      ]),
      g(L('Guardia di Milim', "Milim's guard"), [m('frey', L('comandante', 'commander'))]),
      g(L('Supporto', 'Support corps'), [
        m('middray', L('rappresentante', 'representative')),
        x(L('Hermes'), L('comando effettivo', 'acting commander')),
      ]),
    ],
  },
  'faction-tsr-western-holy-church': {
    structure: [
      g(L('Divinità venerata', 'Worshipped deity'), [m('luminous-valentine')]),
      g(L('Gerarchia', 'Hierarchy'), [
        m('louis-valentine', L('Sacro Imperatore', 'Holy Emperor')),
        m('nikolaus-spertus', L('cardinale', 'cardinal')),
        m('reyhiem', L('arcivescovo a Falmuth', 'archbishop in Falmuth')),
      ]),
      g(L('Braccio armato', 'Military arm'), [
        m('hinata-sakaguchi', L('comandante dei paladini', 'captain of the Crusaders')),
      ]),
    ],
  },
  'faction-tsr-crusaders': {
    structure: [
      g(L('Comando', 'Command'), [
        m('hinata-sakaguchi', L('comandante', 'captain')),
        m('leonard-jester', L('vicecomandante', 'vice captain')),
      ]),
      g(L('Capisquadra', 'Unit captains'), [
        m('arnaud-bauman', L('Spazio', 'Space')),
        m('bacchus', L('Terra', 'Earth')),
        m('litus', L('Acqua', 'Water')),
        x(L('Garde'), L('Fuoco', 'Fire')),
        m('fritz', L('Vento', 'Wind')),
      ]),
    ],
  },
  'faction-tsr-ten-great-saints': {
    structure: [
      g(L('Prima fra i Santi', 'Foremost of the Saints'), [m('hinata-sakaguchi')]),
      g(L('Ufficiali dei paladini', 'Crusader officers'), [
        m('leonard-jester'),
        m('arnaud-bauman'),
        m('bacchus'),
        m('litus'),
        x(L('Garde')),
        m('fritz'),
      ]),
      g(L('Tre saggi guerrieri', 'Three Battlesages'), [
        m('saare'),
        m('grigori'),
        m('glenda-attley', L('mercenaria Otherworlder', 'Otherworlder mercenary')),
      ]),
    ],
  },
  'faction-tsr-seven-luminaries': {
    structure: [
      g(L('I sette', 'The seven'), [
        m('granville-rozzo', L('Sole, Gran', 'Sun, Gran')),
        x(L('Dina'), L('Luna', 'Moon')),
        x(L('Ars'), L('Marte', 'Mars')),
        x(L('Meris'), L('Mercurio', 'Mercury')),
        x(L('Salun'), L('Giove', 'Jupiter')),
        x(L('Vina'), L('Venere', 'Venus')),
        x(L('Zaus'), L('Saturno', 'Saturn')),
      ]),
    ],
  },
  'faction-tsr-luminous-household': {
    structure: [
      g(L('Signora', 'Mistress'), [m('luminous-valentine')]),
      g(L('Controfigure', 'Stand-ins'), [
        m('louis-valentine', L('Sacro Imperatore', 'Holy Emperor')),
        m('roy-valentine', L('re demone di facciata', 'figurehead Demon Lord')),
      ]),
      g(L('Servitù', 'Household'), [m('gunther-strauss', L('maggiordomo', 'butler'))]),
    ],
  },
  'faction-tsr-free-guild': {
    structure: [
      g(L('Riorganizzazione', 'Reform'), [
        m('yuuki-kagurazaka', L('ne ha riformato la struttura', 'reformed the organisation')),
      ]),
      g(L('Filiale di Blumund', 'Blumund branch'), [m('fuze', L('capo della filiale', 'Guild Master'))]),
      g(L('Avventurieri', 'Adventurers'), [m('kabal'), m('elen-grimwald'), m('gido')]),
    ],
  },
  'faction-tsr-kabals-party': {
    structure: [
      g(L('Il gruppo', 'The party'), [
        m('kabal', L('guerriero e capo', 'fighter and leader')),
        m('elen-grimwald', L('maga', 'mage')),
        m('gido', L('ladro ed esploratore', 'thief and scout')),
      ]),
    ],
  },
  'faction-tsr-team-lightspeed': {
    structure: [
      g(L('Capo', 'Leader'), [m('masayuki-honjo')]),
      g(L('Compagni', 'Companions'), [
        m('jinrai', L('avanguardia', 'vanguard')),
        m('jiwu', L('guardia del corpo', 'bodyguard')),
        m('bernie', L('Otherworlder')),
      ]),
    ],
  },
  'faction-tsr-class-s': {
    structure: [
      g(L('Insegnanti', 'Teachers'), [
        m('shizue-izawa', L('prima insegnante', 'first teacher')),
        m('rimuru-tempest', L('subentra a Shizue', 'takes over from Shizue')),
        x(L('Tiss'), L('insegnante dopo Rimuru', 'teacher after Rimuru')),
      ]),
      g(L('Allievi', 'Pupils'), [
        m('kenya-misaki'),
        m('ryota-sekiguchi'),
        m('gale-gibson'),
        m('alice-rondo'),
        m('chloe-aubert'),
      ]),
    ],
  },
  'faction-tsr-council-of-the-west': {
    structure: [
      g(L('Presidenza', 'Chair'), [x(L('Lester'), L('presidente', 'chairman'))]),
      g(L('Fondatore', 'Founder'), [m('granville-rozzo')]),
      g(L('Per conto di Tempest', 'On behalf of Tempest'), [m('testarossa'), m('ultima'), m('carrera')]),
    ],
  },
  'faction-tsr-five-elders': {
    structure: [
      g(L('Guida', 'Leader'), [m('granville-rozzo')]),
      g(L('Altri anziani', 'Other elders'), [
        m('johann-rostia', L('duca di Rostia', 'duke of Rostia')),
        m('gaban', L('conte di Ingrassia', 'count of Ingrassia')),
        x(L('Il margravio del nord di Ingrassia', 'The northern margrave of Ingrassia')),
        x(L('Il re di Doran', 'The king of Doran')),
      ]),
    ],
  },
  'faction-tsr-rozzo-family': {
    structure: [
      g(L('Famiglia', 'Family'), [
        m('granville-rozzo', L('capofamiglia', 'head of the family')),
        m('maria-rozzo', L('moglie di Granville', "Granville's wife")),
        m('mariabel-rozzo', L('nipote di Granville', "Granville's granddaughter")),
      ]),
      g(L('Al loro servizio', 'In their service'), [
        m('razul', L('generale insettoide', 'insectoid general')),
        m('glenda-attley', L('vincolata da una maledizione', 'bound by a curse')),
        x(L('Muese'), L('duca', 'duke')),
      ]),
    ],
  },
  'faction-tsr-falmuth-court': {
    structure: [
      g(L('Corona', 'Crown'), [
        m('edmaris', L('re, poi deposto', 'king, later deposed')),
        m('edward-falmuth', L('fratello e successore', 'brother and successor')),
        x(L('Edgar'), L('figlio di Edmaris', "Edmaris's son")),
      ]),
      g(L('Consiglieri', 'Advisers'), [
        m('razen', L('mago di corte', 'court sorcerer')),
        m('reyhiem', L('arcivescovo', 'archbishop')),
      ]),
    ],
  },
  'faction-tsr-falmuth-otherworlders': {
    structure: [
      g(L('Gli Otherworlder', 'The Otherworlders'), [
        m('shogo-taguchi', L('Berserker')),
        m('kyoya-tachibana', L('spadaccino', 'swordsman')),
        m('kirara-mizutani', L('manipola con le parole', 'manipulates with words')),
      ]),
      g(L('Chi li impiega', 'Their handler'), [m('razen')]),
    ],
  },
  'faction-tsr-youm-company': {
    structure: [
      g(L('Capo', 'Leader'), [m('youm', L('capitano, poi re di Farmenas', 'captain, later king of Farmenas'))]),
      g(L('Compagni', 'Companions'), [m('mjurran', L('maga, poi regina', 'witch, later queen')), m('grucius')]),
    ],
  },
  'faction-tsr-pegasus-knights': {
    structure: [
      g(L('Comando', 'Command'), [
        m('gazel-dwargo', L('re di Dwargon', 'king of Dwargon')),
        x(L('Dolf'), L('capitano', 'captain')),
      ]),
    ],
  },
  'faction-tsr-cerberus': {
    structure: [
      g(L('I tre capi', 'The three heads'), [
        m('damrada', L('Oro', 'Gold')),
        m('misha', L('Donne', 'Women')),
        m('vega', L('Forza', 'Strength')),
      ]),
    ],
  },
  'faction-tsr-eastern-imperial-army': {
    structure: [
      g(L('Imperatore', 'Emperor'), [m('ludora')]),
      g(L('Guardia imperiale', 'Imperial guard'), [
        m('kondo', L('comandante', 'commander')),
        m('damrada', L('vicecomandante', 'vice commander')),
      ]),
      g(L('Comandanti di corpo', 'Corps commanders'), [
        m('caligulio', L('corpo corazzato', 'armoured corps')),
        m('gradim', L('corpo delle bestie magiche', 'magical beast corps')),
        m('yuuki-kagurazaka', L('corpo misto', 'mixed corps')),
      ]),
      g(L('Ufficiali', 'Officers'), [
        m('minitz', L('corpo corazzato', 'armoured corps')),
        m('nazim', L('corpo delle bestie magiche', 'magical beast corps')),
      ]),
      g(L('Infiltrati accanto a Masayuki', 'Undercover beside Masayuki'), [
        m('bernie', L('numero sette della guardia', 'number seven of the guard')),
        m('jiwu', L('numero nove della guardia', 'number nine of the guard')),
      ]),
      g(L('Consigliere', 'Adviser'), [m('gadora', L('mago, poi passato a Tempest', 'mage, later on the side of Tempest'))]),
    ],
  },
  'faction-tsr-primal-demons': {
    structure: [
      g(L('I sette', 'The seven'), [
        m('guy-crimson', L('Rosso (Rouge)', 'Red (Rouge)')),
        m('diablo', L('Nero (Noir)', 'Black (Noir)')),
        m('testarossa', L('Bianco (Blanc)', 'White (Blanc)')),
        m('ultima', L('Viola (Violet)', 'Violet')),
        m('carrera', L('Giallo (Jaune)', 'Yellow (Jaune)')),
        m('raine', L('Blu (Bleu)', 'Blue (Bleu)')),
        m('misery', L('Verde (Vert)', 'Green (Vert)')),
      ]),
    ],
  },
  'faction-tsr-true-dragons': {
    structure: [
      g(L('Veri Draghi', 'True Dragons'), [
        m('veldanava', L('Drago del Re Stellare, scomparso', 'Star King Dragon, vanished')),
        m('velzard', L('Drago di ghiaccio bianco', 'White Ice Dragon')),
        m('velgrynd', L('Drago della vampa', 'Scorch Dragon')),
        m('veldora-tempest', L('Drago della tempesta', 'Storm Dragon')),
      ]),
    ],
  },
};
