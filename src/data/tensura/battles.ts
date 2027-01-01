import type { BattleOutcome } from '@/types';
import { battleKit } from '../shared/battleKit';

const { win, draw, stop } = battleKit('char-tsr-');
const L = (it: string, en: string) => ({ it, en });

/**
 * Esiti degli scontri di That Time I Got Reincarnated as a Slime, solo dove la trama dichiara come finisce
 * (fonti nel manifest `docs/world-pipeline/tensura.md`). Ogni schieramento usa soltanto personaggi già in
 * `characterIds` dell'evento: nessun evento viene allargato da qui.
 * Restano senza esito gli scontri con un combattente senza scheda o non elencato nell'evento, quelli ancora
 * aperti e quelli con più duelli senza un risultato d'insieme.
 */
export const tsrBattles: Record<string, BattleOutcome> = {
  /* ---------- Passato ---------- */
  'evt-tsr-veldora-sealed': win(
    ['chloe-aubert', 'hinata-sakaguchi'],
    ['veldora-tempest'],
    L("A combattere è Hinata, che in quel momento guida il corpo di Chloe: il drago viene imprigionato nella caverna.", "It is Hinata who fights, steering Chloe's body at that moment: the dragon is imprisoned in the cave."),
  ),
  'evt-tsr-leon-defeats-kazalim': win(
    ['leon-cromwell'],
    ['kagali'],
    L('Kazalim perde il corpo ed è creduto morto, ma sopravvive in forma astrale.', 'Kazalim loses the body and is believed dead, but survives in astral form.'),
  ),
  'evt-tsr-shizu-duels-black': stop(
    ['shizue-izawa'],
    ['diablo'],
    L('Un colpo respinto dalla maschera stacca un braccio a Kuro, che si ritira divertito.', 'A blow turned back by the mask takes off Kuro\'s arm, and he withdraws, amused.'),
  ),

  /* ---------- La nascita di Tempest ---------- */
  'evt-tsr-goblin-village-defense': win(
    ['rimuru-tempest'],
    ['ranga'],
    L('Rimuru uccide il capobranco, padre di Ranga, e i lupi si arrendono.', "Rimuru kills the pack leader, Ranga's father, and the wolves surrender."),
  ),
  'evt-tsr-battle-with-ifrit': win(
    ['rimuru-tempest'],
    ['shizue-izawa'],
    L('Il vero avversario è Ifrit, che controlla Shizu: Rimuru lo divora e libera la ragazza.', 'The real opponent is Ifrit, who is controlling Shizu: Rimuru devours the spirit and frees her.'),
  ),
  'evt-tsr-ogre-village-destroyed': win(
    ['orc-disaster'],
    ['benimaru', 'shuna', 'shion', 'souei', 'hakuro', 'kurobe'],
    L("L'armata dell'Orc Lord annienta il villaggio: si salvano solo in sei.", "The Orc Lord's army wipes out the village: only six escape."),
  ),
  'evt-tsr-ogres-receive-names': stop(
    ['rimuru-tempest'],
    ['benimaru', 'shion', 'souei', 'hakuro', 'kurobe'],
    L("Lo scontro si chiude quando l'equivoco viene chiarito, anche grazie a Shuna.", 'The clash ends once the misunderstanding is cleared up, with help from Shuna.'),
  ),
  'evt-tsr-gabiru-and-treyni': win(
    ['gobta'],
    ['gabiru'],
    L('Gobta vince il duello in poco tempo e i Lizardmen si ritirano.', 'Gobta quickly wins the duel and the lizardmen retreat.'),
  ),
  'evt-tsr-defeat-of-orc-disaster': win(
    ['rimuru-tempest', 'benimaru', 'shion', 'souei', 'hakuro'],
    ['orc-disaster'],
    L("I kijin non riescono a fermarlo: è Rimuru a chiudere lo scontro, divorandolo.", 'The kijin cannot stop the enemy: Rimuru ends the fight by devouring it.'),
  ),
  'evt-tsr-treaty-with-gazel': stop(
    ['rimuru-tempest'],
    ['gazel-dwargo'],
    L('È una prova, non uno scontro fino in fondo: Rimuru para tutti i colpi e Gazel si convince.', 'It is a test, not a fight to the finish: Rimuru blocks every strike and Gazel is convinced.'),
  ),
  'evt-tsr-milim-arrives': stop(
    ['milim-nava'],
    ['rimuru-tempest', 'ranga'],
    L('Nessuno riesce a opporsi a Milim, finché Rimuru la calma con il miele.', 'No one can stand against Milim, until Rimuru calms her down with honey.'),
  ),
  'evt-tsr-phobio-attacks': win(
    ['milim-nava'],
    ['phobio'],
    L('Milim liquida subito Phobio; Rimuru chiude poi la faccenda in modo pacifico.', 'Milim promptly deals with Phobio; Rimuru then settles the matter peacefully.'),
  ),
  'evt-tsr-battle-of-charybdis': win(
    ['rimuru-tempest', 'milim-nava'],
    ['charybdis'],
    L('Milim dà il colpo finale risparmiando Phobio, posseduto dalla creatura.', 'Milim deals the final blow while sparing Phobio, whom the creature was possessing.'),
  ),

  /* ---------- Fra i regni umani ---------- */
  'evt-tsr-shizu-class-in-ingrassia': win(
    ['rimuru-tempest'],
    ['kenya-misaki', 'ryota-sekiguchi', 'gale-gibson', 'alice-rondo', 'chloe-aubert'],
    L('Dopo una serie di duelli gli allievi accettano il nuovo maestro.', 'After a series of duels the students accept their new teacher.'),
  ),
  'evt-tsr-dwelling-of-the-spirits': win(
    ['rimuru-tempest'],
    ['ramiris'],
    L('Rimuru distrugge il golem con cui Ramiris mette alla prova gli intrusi.', 'Rimuru destroys the golem Ramiris uses to test intruders.'),
  ),

  /* ---------- Rimuru re demone ---------- */
  'evt-tsr-hinata-ambush': stop(
    ['hinata-sakaguchi'],
    ['rimuru-tempest'],
    L('Rimuru fugge ingannando Hinata con un doppio: lei crede di avere ucciso il bersaglio.', 'Rimuru escapes by fooling Hinata with a double: she believes the target is dead.'),
  ),
  'evt-tsr-attack-on-tempest': win(
    ['shogo-taguchi', 'kyoya-tachibana', 'kirara-mizutani'],
    ['shion', 'gobta', 'hakuro'],
    L('Con la magia annullata Shion muore e Hakuro e Gobta sono feriti gravemente; Gobta riesce comunque a neutralizzare il potere di Kirara.', "With magic cancelled, Shion dies and Hakuro and Gobta are gravely wounded; Gobta still manages to defeat Kirara's power."),
  ),
  'evt-tsr-counterattack': win(
    ['rimuru-tempest', 'hakuro', 'geld', 'shuna', 'mjurran'],
    ['shogo-taguchi', 'kyoya-tachibana', 'kirara-mizutani', 'razen'],
    L('Kyoya e Kirara muoiono; Razen porta via Shogo, poi lo uccide e ne prende il corpo.', 'Kyoya and Kirara die; Razen carries Shogo away, then kills him and takes over his body.'),
  ),
  'evt-tsr-megiddo': win(
    ['rimuru-tempest', 'diablo'],
    ['edmaris', 'reyhiem', 'razen'],
    L("L'esercito di Falmuth è annientato; il re, l'arcivescovo e Razen finiscono prigionieri.", 'The Falmuth army is wiped out; the king, the archbishop and Razen are taken prisoner.'),
  ),
  'evt-tsr-fall-of-eurazania': win(
    ['milim-nava', 'frey'],
    ['carrion'],
    L('Il regno è distrutto e Carrion risulta sconfitto; si scoprirà poi che la sua caduta era una messinscena.', 'The kingdom is destroyed and Carrion is reported defeated; the downfall later turns out to have been staged.'),
  ),

  /* ---------- Walpurgis ---------- */
  'evt-tsr-clayman-army-crushed': win(
    ['benimaru', 'geld', 'gabiru', 'albis', 'suphia', 'phobio'],
    ['yamza'],
    L('Albis sconfigge Yamza e Benimaru abbatte il mostro in cui viene trasformato; i pagliacci risparmiano Geld e Phobio.', 'Albis defeats Yamza and Benimaru brings down the monster he is turned into; the clowns spare Geld and Phobio.'),
  ),
  'evt-tsr-shuna-frees-adalman': win(
    ['shuna', 'hakuro', 'souei'],
    ['adalman'],
    L('La magia sacra di Shuna spezza la maledizione e Adalman giura fedeltà a Rimuru.', "Shuna's holy magic breaks the curse and Adalman pledges loyalty to Rimuru."),
  ),
  'evt-tsr-clayman-unmasked': win(['shion'], ['clayman']),
  'evt-tsr-clayman-death': win(
    ['rimuru-tempest'],
    ['clayman'],
    L('Rimuru lo travolge a metà del risveglio e lo divora.', 'Rimuru overwhelms the half-awakened enemy and devours him.'),
  ),
  'evt-tsr-laplace-kills-roy': win(
    ['laplace'],
    ['roy-valentine'],
    L('Appresa la morte di Clayman e udito l’insulto, Laplace strappa il cuore a Roy.', "On learning of Clayman's death and hearing his friend insulted, Laplace tears out Roy's heart."),
  ),

  /* ---------- Il santo e il re demone ---------- */
  'evt-tsr-rimuru-hinata-duel': draw(
    ['rimuru-tempest'],
    ['hinata-sakaguchi'],
    L('Il duello finisce in parità; negli altri scontri prevalgono i mostri di Tempest.', "The duel ends in a draw; in the other fights Tempest's monsters prevail."),
  ),

  'evt-tsr-diablo-defeats-edward-forces': win(
    ['diablo', 'hakuro', 'ranga', 'gabiru'],
    ['edward-falmuth', 'saare', 'glenda-attley', 'grigori'],
    L("L'esercito reale si disperde, Glenda fugge e Saare resta solo contro Diablo.", 'The royal army scatters, Glenda flees and Saare is left alone against Diablo.'),
  ),

  /* ---------- Tempest e le nazioni ---------- */
  'evt-tsr-tempest-joins-council': win(
    ['hinata-sakaguchi', 'shuna'],
    ['reiner'],
    L('Hinata atterra Reiner e Shuna ferma Gaiye, l’altro campione del principe.', "Hinata floors Reiner and Shuna stops Gaiye, the prince's other champion."),
  ),
  'evt-tsr-fighting-tournament': win(
    ['gobta', 'ranga'],
    ['masayuki-honjo'],
    L('In finale Masayuki si ritira dopo che Gobta, fuso con Ranga, ha mancato il bersaglio.', 'In the final Masayuki withdraws after Gobta, fused with Ranga, misses the target.'),
  ),
  'evt-tsr-mariabel-death': win(
    ['rimuru-tempest'],
    ['mariabel-rozzo'],
    L('Mariabel è sopraffatta e fugge; è poi Yuuki, che fingeva di obbedirle, a ucciderla.', 'Mariabel is overpowered and flees; it is then Yuuki, who was only pretending to obey her, who kills her.'),
  ),

  /* ---------- La crisi dell'Ovest ---------- */
  'evt-tsr-leon-confronts-rimuru': stop(
    ['leon-cromwell'],
    ['rimuru-tempest'],
    L('Nessuno dei due prevale: entrambi hanno capito che Granville vuole metterli l’uno contro l’altro.', 'Neither prevails: both have understood that Granville wants to set them against each other.'),
  ),
  'evt-tsr-hinata-falls-chloe-vanishes': win(
    ['granville-rozzo'],
    ['hinata-sakaguchi'],
    L('Hinata è colpita a morte facendo scudo a Chloe.', 'Hinata is mortally wounded while shielding Chloe.'),
  ),
  'evt-tsr-shion-defeats-razul': win(
    ['shion', 'ranga'],
    ['razul'],
    L('Shion supera se stessa e spezza la corazza che nessuno era riuscito a scalfire.', 'Shion surpasses herself and breaks the armour no one had been able to scratch.'),
  ),
  'evt-tsr-testarossa-saves-council': win(
    ['testarossa', 'moss'],
    ['johann-rostia'],
    L('Misery si ritira senza combattere e Johann viene arrestato.', 'Misery withdraws without a fight and Johann is arrested.'),
  ),
  'evt-tsr-granville-death': win(
    ['luminous-valentine'],
    ['granville-rozzo'],
    L('Granville si dissolve dopo avere affidato a Luminous qualcosa per Chloe.', 'Granville fades away after entrusting Luminous with something for Chloe.'),
  ),

  /* ---------- La guerra con l'Impero ---------- */
  'evt-tsr-massacre-in-the-labyrinth': win(
    ['zegion', 'kumara'],
    ['minitz'],
    L('Nessuno della squadra scelta supera l’ottantesimo piano; Apito, Adalman e Albert erano già caduti nei loro duelli.', 'No one in the hand-picked squad gets beyond the eightieth floor; Apito, Adalman and Albert had already fallen in their own duels.'),
  ),
  'evt-tsr-attempt-on-rimuru': win(
    ['benimaru', 'chloe-aubert', 'rimuru-tempest'],
    ['bernie', 'jiwu'],
    L('Benimaru batte Bernie, Chloe batte Jiwu.', 'Benimaru beats Bernie, Chloe beats Jiwu.'),
  ),
  'evt-tsr-diablo-defeats-caligulio': win(
    ['diablo'],
    ['caligulio'],
    L('Nemmeno il risveglio da santo basta a Caligulio, che sarà poi riportato in vita.', 'Not even awakening as a saint is enough for Caligulio, who will later be brought back to life.'),
  ),
  'evt-tsr-coup-crushed': win(
    ['kondo', 'ludora', 'velgrynd'],
    ['yuuki-kagurazaka', 'kagali', 'footman', 'tear'],
    L('Yuuki e Kagali finiscono sotto il controllo imperiale; Laplace riesce a fuggire.', 'Yuuki and Kagali end up under imperial control; Laplace manages to escape.'),
  ),
  'evt-tsr-veldora-is-taken': win(
    ['velgrynd', 'kondo', 'ludora'],
    ['veldora-tempest'],
    L('Il colpo di Kondo apre la strada al dominio di Ludora.', "Kondo's shot opens the way for Ludora's domination."),
  ),
  'evt-tsr-battle-of-dwargon': win(
    ['gazel-dwargo', 'gabiru', 'carrion', 'frey'],
    ['gradim', 'nazim'],
    L('Carrion uccide Gradim e Frey uccide Nazim; entrambi si risvegliano come veri re demoni.', 'Carrion kills Gradim and Frey kills Nazim; both awaken as true demon lords.'),
  ),
  'evt-tsr-ultima-defeats-damrada': win(['ultima'], ['damrada']),
  'evt-tsr-carrera-defeats-kondo': win(['carrera', 'agera'], ['kondo']),
  'evt-tsr-rimuru-frees-veldora': win(
    ['rimuru-tempest'],
    ['velgrynd'],
    L('Veldora torna libero e Rimuru sale al livello dei Veri Draghi.', 'Veldora is free again and Rimuru rises to the level of the True Dragons.'),
  ),
  'evt-tsr-angels-raid-the-labyrinth': win(
    ['zegion', 'kumara', 'beretta', 'geld'],
    ['zarario', 'dino', 'pico', 'garasha'],
    L('Gli assalitori si ritirano senza Masayuki né Ramiris.', 'The attackers withdraw without Masayuki or Ramiris.'),
  ),

  /* ---------- La guerra degli angeli ---------- */
  'evt-tsr-leon-is-taken': win(['feldway', 'jahil'], ['leon-cromwell', 'sylvia']),
  'evt-tsr-relief-of-el-dorado': win(
    ['rimuru-tempest', 'benimaru', 'ranga', 'kumara', 'souei'],
    ['feldway', 'jahil', 'vega'],
    L('Feldway ordina la ritirata, ma Leon resta in mano sua.', 'Feldway orders a retreat, but Leon stays in his hands.'),
  ),
  'evt-tsr-attack-on-masayuki': win(
    ['masayuki-honjo', 'hinata-sakaguchi', 'testarossa', 'velgrynd', 'venom'],
    ['feldway', 'vega', 'reiner'],
    L('Hinata cancella Reiner; Feldway e Vega si ritirano.', 'Hinata wipes out Reiner; Feldway and Vega withdraw.'),
  ),
  'evt-tsr-dagruel-sides-with-fenn': win(
    ['fenn'],
    ['dagruel'],
    L('Sconfitto, Dagruel si schiera con il fratello.', 'Defeated, Dagruel sides with his brother.'),
  ),
  'evt-tsr-rimuru-defeats-michael': win(['rimuru-tempest'], ['michael']),
  'evt-tsr-milim-against-the-insectors': win(
    ['milim-nava', 'carrera', 'frey', 'gabiru'],
    ['zeranus'],
    L('Morta Piriod, Zeranus richiama i suoi e Milim lo lascia andare.', 'With Piriod dead, Zeranus calls back his troops and Milim lets him go.'),
  ),
  'evt-tsr-defence-of-thalion': win(
    ['benimaru', 'sylvia', 'elmesia-el-ru-thalion', 'kagali', 'tear'],
    ['jahil'],
    L('Jahil si ritira; Zarario firma la pace con Elmesia.', 'Jahil withdraws; Zarario signs a peace with Elmesia.'),
  ),
  'evt-tsr-veldora-stops-dagruel': win(['veldora-tempest'], ['dagruel']),
  'evt-tsr-yuuki-destroys-jahil': win(['yuuki-kagurazaka'], ['jahil']),
  'evt-tsr-final-battle-against-ivalage': win(['rimuru-tempest'], ['ivalage']),
};
