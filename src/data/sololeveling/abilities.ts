import type { Jutsu, Localizable } from '@/types';

/**
 * Default di Solo Leveling: canone del webtoon, dato non ancora confermato su due fonti
 * indipendenti. Le abilità con un solo riferimento editoriale restano `needs_verification`
 * (override esplicito nell'`extra`).
 */
const ab = (
  id: string,
  name: string,
  type: string,
  characterIds: string[],
  shortDescription: Localizable,
  extra: Partial<Jutsu> = {},
): Jutsu => ({
  id: `tec-sl-${id}`,
  worldId: 'world-sololeveling',
  name,
  type,
  characterIds: characterIds.map((c) => `char-sl-${c}`),
  shortDescription,
  canonStatus: 'canon',
  referenceStatus: 'verified',
  ...extra,
});

const NV = { referenceStatus: 'needs_verification' } as const;

/**
 * Sistema di poteri di Solo Leveling (`WorldDataset.jutsu`, termine UI «Abilità»).
 * Un solo facet: `type` = la CATEGORIA definita in `config.ts` (`SL_ABILITY_CATEGORIES`):
 * il Sistema, i poteri del Monarca delle Ombre, i poteri dei Sovrani, le specialità di
 * singoli personaggi e gli oggetti magici. NON sono modellati: statistiche, missioni,
 * negozio e inventario del Sistema (le guide non concordano), le classi degli Hunter
 * (nessuna fonte le lega a personaggi con nome), i poteri dei Monarchi (le fonti danno solo
 * i titoli, non le abilità). Nessun secondo facet (`ability.attribute`).
 * Le abilità dichiarano i propri utilizzatori (`characterIds`): `index.ts` ricava da qui i
 * `jutsuIds` dei personaggi. I testi sono parafrasi originali di fatti (vedi manifest).
 */
export const slAbilities: Jutsu[] = [
  /* ============================ IL SISTEMA ============================ */
  ab('the-system', 'The System', 'system', ['sung-jinwoo'], {
    it: "Il programma misterioso che, dopo la sopravvivenza al Double Dungeon, sceglie Jinwoo come suo unico Player. Solo lui lo vede e lo usa: gli affida missioni segrete, premi e abilità, e fa di lui l'unico Hunter in grado di crescere.",
    en: 'The mysterious program that, after the Double Dungeon, picks Jinwoo as its only Player. Only he can see and use it: it hands him secret quests, rewards and skills, and makes him the one Hunter able to grow stronger.',
  }, {
    longDescription: {
      it: "Ogni giorno gli assegna missioni quotidiane con una penalità in caso di fallimento: la prima volta che ne salta una, Jinwoo rischia la vita nella missione di penalità che ne segue. Completarle gli dà aumenti delle statistiche, forzieri di bottino e, tra i premi, la chiave di un dungeon d'istanza.",
      en: 'Every day it assigns him daily quests with a penalty for failing: the first time he skips one, Jinwoo nearly dies in the penalty quest that follows. Completing them earns him stat bonuses, loot chests and, among the rewards, the key to an instance dungeon.',
    },
    tags: ['sistema', 'player'],
  }),
  ab('level-up-ability', 'Level-up ability', 'system', ['sung-jinwoo'], {
    it: "La capacità, unica tra gli Hunter, di salire di livello. Gli altri Hunter hanno poteri fissi dal risveglio; Jinwoo diventa più forte completando missioni segrete e cacciando mostri.",
    en: "The ability, unique among Hunters, to gain levels. Other Hunters keep the powers they awakened with; Jinwoo grows stronger by completing secret quests and hunting monsters.",
  }, {
    longDescription: {
      it: "Dopo il Double Dungeon l'Associazione Hunter lo sottopone a un controllo per un possibile «doppio risveglio» e il test sul livello è negativo; nemmeno Woo Jinchul, ispettore capo della squadra di sorveglianza, trova riscontri ai propri sospetti. Il primo Hunter di rango S ad accorgersi che Jinwoo può crescere è Baek Yoonho.",
      en: "After the Double Dungeon the Hunters Association checks him for a possible 'double awakening' and the test on his level comes back negative; even Woo Jinchul, chief inspector of the surveillance team, finds nothing to back his suspicions. The first S-rank Hunter to notice that Jinwoo can grow is Baek Yoonho.",
    },
    tags: ['sistema', 'crescita'],
  }),

  /* ============================ POTERI DEL MONARCA DELLE OMBRE ============================ */
  ab('shadow-extraction', 'Shadow Extraction', 'shadow_monarch', ['sung-jinwoo'], {
    it: "Il potere di estrarre l'ombra di un nemico sconfitto e farne un proprio soldato. Così nascono Iron dal corpo di Kim Chul, Beru dal Re delle Formiche, Kaisel dal wyvern Kaisellin e Greed da Hwang Dongsoo.",
    en: "The power to draw the shadow out of a defeated enemy and turn it into a soldier. This is how Iron comes from Kim Chul's body, Beru from the Ant King, Kaisel from the wyvern Kaisellin and Greed from Hwang Dongsoo.",
  }, {
    longDescription: {
      it: "Jinwoo ottiene questo potere al termine della missione di cambio di classe, quando diventa Monarca delle Ombre; tra le prime ombre c'è quella di Igris, il cavaliere sconfitto nella prova.",
      en: 'Jinwoo obtains this power at the end of the job-change quest, when he becomes the Shadow Monarch; among the first shadows is that of Igris, the knight he defeats in the trial.',
    },
    tags: ['ombre', 'estrazione'],
  }),
  ab('shadow-soldiers', 'Shadow soldiers', 'shadow_monarch', ['sung-jinwoo', 'igris', 'beru', 'bellion', 'iron', 'tank', 'kaisel'], {
    it: "L'esercito di non morti agli ordini del Monarca delle Ombre. A differenza delle evocazioni degli altri Hunter, i soldati d'ombra sono immortali, crescono e salgono di grado, da soldato semplice a Gran Maresciallo; solo quelli di grado comandante o generale parlano. Bellion è il Gran Maresciallo e la più forte, Beru passa da generale a maresciallo.",
    en: "The undead army under the Shadow Monarch's command. Unlike the summons of other Hunters, shadow soldiers are immortal, grow and rise in grade, from basic soldier up to Grand Marshal; only commander- and general-grade ones can speak. Bellion is the Grand Marshal and the strongest, while Beru rises from general to marshal.",
  }, { tags: ['ombre', 'esercito'] }),
  ab('shadow-preservation', 'Shadow Preservation', 'shadow_monarch', ['sung-jinwoo'], {
    it: "Il potere di custodire le ombre dentro di sé, percependone anche le emozioni. Chiamato anche «Shadow Storage».",
    en: 'The power to keep his shadows stored inside himself, sensing their feelings as well. Also called "Shadow Storage".',
  }, {
    ...NV,
    longDescription: {
      it: "Le ombre estratte non restano fuori: Jinwoo le custodisce dentro di sé, come in un deposito, e può tenerne d'occhio ciascuna. Il potere si affianca a Shadow Extraction, che le crea, e a Shadow Exchange, che gli permette di scambiare il posto con una di loro.",
      en: 'Extracted shadows do not stay outside: Jinwoo keeps them inside himself, like a storage, and can keep an eye on each one. The power works alongside Shadow Extraction, which creates them, and Shadow Exchange, which lets him swap places with one of them.',
    },
    tags: ['ombre', 'custodia'],
  }),
  ab('shadow-exchange', 'Shadow Exchange', 'shadow_monarch', ['sung-jinwoo'], {
    it: "Il potere di scambiare istantaneamente il posto con un'ombra scelta, ovunque si trovi nel mondo. Non costa mana, ma richiede ore di attesa prima di poterlo riusare; dopo aver ricevuto i poteri di Ashborn, Jinwoo lo porta al livello massimo.",
    en: 'The power to instantly swap places with a chosen shadow, wherever it is in the world. It costs no mana but needs hours of waiting before it can be used again; after receiving Ashborn\'s powers Jinwoo brings it to its highest level.',
  }, { ...NV, tags: ['ombre', 'teletrasporto'] }),
  ab('monarchs-domain', "Monarch's Domain", 'shadow_monarch', ['sung-jinwoo'], {
    it: "Abilità esclusiva del Monarca: proietta la propria ombra su un'area e potenzia i soldati d'ombra che combattono al suo interno. Jinwoo la ottiene nelle sfide al Castello del Demone ed è il primo umano a possederla dopo Ashborn.",
    en: "A skill exclusive to the Monarch: he spreads his shadow over an area and strengthens the shadow soldiers fighting inside it. Jinwoo obtains it in the Demon Castle challenges and is the first human to hold it after Ashborn.",
  }, { ...NV, tags: ['ombre', 'dominio'] }),
  ab('ashborn-inheritance', "Ashborn's inheritance", 'shadow_monarch', ['ashborn', 'sung-jinwoo'], {
    it: "Ashborn, il precedente Monarca delle Ombre, sceglie Jinwoo come successore: gli trasferisce il resto dei suoi poteri e lo riporta in vita dopo che i Monarchi lo hanno ucciso, poi entra in un sonno eterno.",
    en: 'Ashborn, the previous Shadow Monarch, chooses Jinwoo as his successor: he transfers the rest of his powers to him and revives him after the Monarchs kill him, then falls into an eternal sleep.',
  }, {
    longDescription: {
      it: "Il Sistema con cui Jinwoo cresce è il mezzo con cui Ashborn lo addestra come successore e, prima di cedergli i poteri, Ashborn incarica Igris, il suo cavaliere, di metterlo alla prova.",
      en: 'The System Jinwoo grows with is the means by which Ashborn trains him as his successor and, before handing over his powers, Ashborn tasks Igris, his knight, with testing him.',
    },
    tags: ['ombre', 'successione'],
  }),

  /* ============================ POTERI DEI SOVRANI ============================ */
  ab('rulers-authority', "Ruler's Authority", 'rulers', ['sung-ilhwan', 'sung-jinwoo'], {
    it: "Potere proprio dei Sovrani, simile alla telecinesi. Sung Ilhwan lo usa per conservare i propri ricordi dopo il ripristino della linea temporale; Jinwoo ne dispone dopo aver ricevuto i poteri di Ashborn.",
    en: "A power proper to the Rulers, akin to telekinesis. Sung Ilhwan uses it to keep his memories after the timeline reset; Jinwoo wields it after receiving Ashborn's powers.",
  }, {
    ...NV,
    longDescription: {
      it: "È uno dei poteri che i Sovrani prestano ai propri recipienti umani, i «frammenti di luce» che i Monarchi cercano di uccidere.",
      en: "It is one of the powers the Rulers lend to their human vessels, the 'fragments of light' the Monarchs set out to kill.",
    },
    tags: ['sovrani', 'telecinesi'],
  }),
  ab('rulers-vessel', "Rulers' vessel", 'rulers', ['thomas-andre', 'liu-zhigang', 'christopher-reed', 'siddharth-bachchan', 'go-gunhee', 'sung-ilhwan'], {
    it: "Alcuni umani, tra cui diversi Hunter di livello nazionale, sono scelti dai Sovrani come recipienti nei quali ospitarli.",
    en: 'Certain humans, several of them National Level Hunters, are chosen by the Rulers as vessels to host them.',
  }, {
    ...NV,
    longDescription: {
      it: "Sono sette in tutto e i Monarchi danno loro la caccia. Christopher Reed è il primo a morire per mano dei Monarchi, Go Gunhee viene ucciso da loro e Sung Ilhwan muore tra le braccia di Jinwoo dopo aver usato più potere di quanto il suo corpo reggesse. Thomas Andre affronta Jinwoo assumendo la forma di frammento di luce, ma perde.",
      en: 'There are seven in all and the Monarchs hunt them. Christopher Reed is the first to die at the Monarchs\' hands, Go Gunhee is killed by them, and Sung Ilhwan dies in Jinwoo\'s arms after exerting more power than his body could handle. Thomas Andre takes the form of a fragment of light to face Jinwoo, but loses.',
    },
    tags: ['sovrani', 'recipiente'],
  }),

  /* ============================ SPECIALITÀ DEI PERSONAGGI ============================ */
  ab('transformation-magic', 'Transformation magic', 'character_skills', ['baek-yoonho'], {
    it: "La specialità di Baek Yoonho, capogilda della White Tiger Guild: una magia che gli permette di trasformarsi.",
    en: 'The specialty of Baek Yoonho, master of the White Tiger Guild: a magic that lets him transform himself.',
  }, {
    longDescription: {
      it: "Quando si trasforma Baek Yoonho assume una forma a metà tra uomo e tigre bianca, più forte di quella umana, che lui stesso non ama. È anche il primo Hunter di rango S ad accorgersi che Jinwoo può crescere.",
      en: 'When he transforms Baek Yoonho takes a form halfway between man and white tiger, stronger than his human one and one he does not like himself. He is also the first S-rank Hunter to notice that Jinwoo can grow.',
    },
    tags: ['magia', 'trasformazione'],
  }),
  ab('fire-magic', 'Fire magic', 'character_skills', ['choi-jongin'], {
    it: "La magia del fuoco di Choi Jongin, S-rank e capogilda della Hunters Guild.",
    en: 'The fire magic of Choi Jongin, S-rank Hunter and master of the Hunters Guild.',
  }, {
    longDescription: {
      it: "Choi Jongin è un Hunter di tipo mago e usa soprattutto magie di fuoco. Guida la Hunters Guild, di cui Cha Hae-In è la vice, e Jinwoo lo conosce quando si unisce a una squadra della sua gilda per un Gate di rango A.",
      en: 'Choi Jongin is a mage-type Hunter and mostly uses fire spells. He leads the Hunters Guild, of which Cha Hae-In is the vice master, and Jinwoo meets him when he joins a team of his guild for an A-rank Gate.',
    },
    tags: ['magia', 'fuoco'],
  }),
  ab('healing-magic', 'Healing magic', 'character_skills', ['lee-joohee', 'min-byunggu'], {
    it: "La magia curativa di Lee Joohee, Hunter di rango B con il ruolo di healer, che sostiene i compagni nei raid.",
    en: 'The healing magic of Lee Joohee, a B-rank Hunter in the healer role, who supports her party in raids.',
  }, {
    longDescription: {
      it: "È anche la specialità di Min Byunggu, guaritore di rango S e vecchio amico di Baek Yoonho, che muore nella quarta incursione a Jeju. Lee Joohee, invece, è solo di rango B e partecipa soltanto a dungeon di livello basso.",
      en: 'It is also the specialty of Min Byunggu, an S-rank healer and old friend of Baek Yoonho, who dies in the fourth Jeju raid. Lee Joohee, by contrast, is only B-rank and takes part only in low-level dungeons.',
    },
    tags: ['magia', 'guarigione'],
  }),
  ab('swordsmanship', 'Swordsmanship', 'character_skills', ['cha-hae-in', 'igris', 'song-chiyul'], {
    it: "L'arte della spada: è la specialità di Cha Hae-In, Hunter di rango S, e di Igris, il cavaliere d'ombra dalla spada eccezionale e fedele, che in passato servì Ashborn.",
    en: 'The art of the sword: the specialty of Cha Hae-In, an S-rank Hunter, and of Igris, the shadow knight of exceptional sword skill and loyalty who once served Ashborn.',
  }, {
    longDescription: {
      it: "La pratica anche Song Chiyul, Hunter di rango C e insegnante di kumdo, l'arte coreana della spada. Cha Hae-In è l'unica donna di rango S della Corea.",
      en: 'Song Chiyul, a C-rank Hunter and kumdo teacher, practises it too: kumdo is the Korean sword art. Cha Hae-In is the only female S-rank in Korea.',
    },
    tags: ['spada'],
  }),
  ab('taunt', 'Taunt', 'character_skills', ['iron'], {
    it: "L'abilità di Iron, ex tank di rango A: provocare i nemici per attirarne l'attenzione e proteggere i compagni.",
    en: "The skill of Iron, a former A-rank tank: provoking enemies to draw their attention and protect his allies.",
  }, {
    longDescription: {
      it: "Da vivo Kim Chul era un tank di rango A; come ombra Iron conserva il ruolo e combatte con un martello. Nasce nello scontro con Baruka, il boss del Red Gate, quando Jinwoo ne estrae l'ombra perché non voleva affrontarlo con il solo aiuto di Igris.",
      en: 'In life Kim Chul was an A-rank tank; as a shadow Iron keeps the role and fights with a hammer. He comes into being in the fight against Baruka, the boss of the Red Gate, when Jinwoo extracts his shadow because he did not want to face Baruka with only Igris to help him.',
    },
    tags: ['tank', 'provocazione'],
  }),
  ab('kaisel-flight', 'Flight', 'character_skills', ['kaisel'], {
    it: "Kaisel, il wyvern già cavalcatura di Baran, serve a Jinwoo solo per volare: non combatte, ma lo porta rapidamente da un luogo all'altro.",
    en: "Kaisel, the wyvern once Baran's mount, serves Jinwoo only for flying: it does not fight, but carries him quickly from place to place.",
  }, {
    longDescription: {
      it: "Kaisel è l'ombra di Kaisellin: dopo aver ucciso Baran, Jinwoo la estrae dal corpo del wyvern e la chiama Kaisel perché non ricordava il nome originale. La evoca soltanto quando deve spostarsi in volo e non può usare Shadow Exchange.",
      en: "Kaisel is the shadow of Kaisellin: after killing Baran, Jinwoo extracts it from the wyvern's body and names it Kaisel because he did not remember its original name. He summons it only when he has to travel by air and cannot use Shadow Exchange.",
    },
    tags: ['volo', 'ombre'],
  }),

  /* ============================ OGGETTI MAGICI ============================ */
  ab('kamishs-wrath', "Kamish's Wrath", 'artifacts', ['thomas-andre', 'sung-jinwoo'], {
    it: "L'arma magica considerata la più potente del mondo. Thomas Andre, dopo la sconfitta contro Jinwoo, gliela dona in segno di amicizia.",
    en: 'The magical weapon regarded as the strongest in the world. Thomas Andre, after losing to Jinwoo, gives it to him as a gift of friendship.',
  }, {
    longDescription: {
      it: "Sono due pugnali ricavati dai resti di Kamish, il boss del primo Gate di rango S. Andre affronta Jinwoo per via di Hwang Dongsoo, un membro della sua gilda; sconfitto ma non ucciso, diventa suo amico e gli dona l'arma.",
      en: "It is a pair of daggers made from the remains of Kamish, the boss of the first S-rank Gate. Andre fights Jinwoo because of Hwang Dongsoo, a member of his guild; beaten but not killed, he becomes Jinwoo's friend and gives him the weapon.",
    },
    tags: ['arma', 'kamish'],
  }),
  ab('cup-of-reincarnation', 'Cup of Reincarnation', 'artifacts', ['sung-jinwoo'], {
    it: "L'oggetto con cui nasce una linea temporale rivista: nella nuova linea Sung Ilhwan torna in vita.",
    en: 'The object through which a revised timeline is created: in the new timeline Sung Ilhwan is alive again.',
  }, {
    ...NV,
    longDescription: {
      it: "L'uso che dà origine alla linea temporale rivista riporta il tempo indietro di dieci anni. Sung Ilhwan, morto nella linea precedente, è di nuovo vivo e, grazie all'autorità dei Sovrani, ne conserva i ricordi.",
      en: 'The use that creates the revised timeline turns time back ten years. Sung Ilhwan, who died in the previous timeline, is alive again and, thanks to the Rulers\' authority, keeps his memories of it.',
    },
    tags: ['linea-temporale', 'sovrani'],
  }),
];
