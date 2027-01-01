import type { Jutsu, Localizable } from '@/types';

export const ab = (
  id: string,
  name: string,
  japaneseName: string | undefined,
  type: string,
  characterIds: string[],
  shortDescription: Localizable,
  extra: Partial<Jutsu> = {},
): Jutsu => ({
  id: `tec-tsr-${id}`,
  worldId: 'world-tensura',
  name,
  ...(japaneseName ? { japaneseName } : {}),
  type,
  characterIds: characterIds.map((c) => `char-tsr-${c}`),
  shortDescription,
  canonStatus: 'canon',
  referenceStatus: 'verified',
  ...extra,
});

/**
 * Abilità di That Time I Got Reincarnated as a Slime (`WorldDataset.jutsu`, termine UI «Abilità»).
 * Un solo facet: `type` = categoria di `config.ts` (`ability.categories`): `unique_skill`,
 * `ultimate_skill`, `extra_skill` (abilità extra e doti innate), `magic`, `art`, `magic_item`.
 * Le abilità dichiarano i propri utilizzatori (`characterIds`): `index.ts` ne ricava i `jutsuIds`.
 * I testi sono parafrasi originali di fatti; fonti nel manifest `docs/world-pipeline/tensura.md`.
 * I nomi inglesi non attestati da un'edizione sono rese del nome giapponese.
 */
export const tsrAbilities: Jutsu[] = [
  /* ============================ ABILITÀ UNICHE ============================ */
  ab('great-sage', 'Great Sage', '大賢者', 'unique_skill', ['rimuru-tempest'], {
    it: "Abilità che analizza, calcola e consiglia parlando nella mente di Rimuru, quasi come una persona a sé. Lavora insieme a Predator per studiare ciò che viene inghiottito e in seguito evolve in Raphael.",
    en: "A skill that analyses, calculates and advises, speaking inside Rimuru's mind almost like a separate person. It works with Predator to study whatever is swallowed and later evolves into Raphael.",
  }, {
    longDescription: {
      it: "La sua voce accompagna Rimuru fin dal risveglio nella caverna di Veldora. Nello scontro con l'Orc Disaster, su richiesta dello slime, ne prende persino il controllo del corpo.",
      en: "Its voice has been with Rimuru since the awakening in Veldora's cave. In the fight with the Orc Disaster it even takes control of the slime's body, at Rimuru's request.",
    },
  }),
  ab('predator', 'Predator', '捕食者', 'unique_skill', ['rimuru-tempest'], {
    it: "Permette di inghiottire un bersaglio, analizzarlo, farne proprie le abilità e assumerne l'aspetto. Ciò che viene inghiottito può anche essere conservato senza digerirlo.",
    en: 'Lets its owner swallow a target, analyse it, take over its abilities and mimic its form. What is swallowed can also be stored without being digested.',
  }, {
    longDescription: {
      it: "Con questa abilità Rimuru ingloba Veldora per studiarne il sigillo, separa Ifrit da Shizu e, alla morte di lei, ne riceve la forma umana.",
      en: "With this skill Rimuru takes in Veldora to study the seal, separates Ifrit from Shizu and, when she dies, receives her human form.",
    },
  }),
  ab('gluttony', 'Gluttony', '暴食者', 'unique_skill', ['rimuru-tempest'], {
    it: "Evoluzione di Predator, nata dall'avere divorato Starved. Aggiunge la corrosione e permette di ricevere le abilità acquisite dai mostri sotto la propria influenza e di concederne loro una parte.",
    en: "The evolution of Predator, born from devouring Starved. It adds corrosion and lets its owner receive the abilities gained by monsters under their influence and grant them part of their own.",
  }, {
    longDescription: {
      it: "Rimuru la ottiene dopo il duello con l'Orc Disaster, una gara a chi divora l'altro per primo. Quando lo slime diventa re demone, evolve a sua volta in Beelzebuth.",
      en: "Rimuru gains it after the duel with the Orc Disaster, a contest over who devours the other first. When the slime becomes a Demon Lord, it evolves in turn into Beelzebuth.",
    },
  }),
  ab('degenerate', 'Degenerate', '変質者', 'unique_skill', ['shizue-izawa', 'rimuru-tempest'], {
    it: "Fonde oggetti diversi in uno solo oppure separa le proprietà di una stessa cosa. Rimuru la riceve in eredità da Shizu.",
    en: 'Merges different things into one, or separates the properties of a single thing. Rimuru inherits it from Shizu.',
  }),
  ab('merciless', 'Merciless', '心無者', 'unique_skill', ['rimuru-tempest'], {
    it: "Afferra l'anima di chi implora pietà o aiuto. Chi di fronte a Rimuru perde la volontà di combattere non può nemmeno fuggire e muore.",
    en: 'Seizes the soul of whoever begs for mercy or help. Those who lose the will to fight before Rimuru cannot even flee, and die.',
  }, {
    longDescription: {
      it: "Si manifesta durante la battaglia contro l'esercito di Falmuth, e raccoglie in un colpo solo le anime che servono allo slime per diventare re demone.",
      en: "It emerges during the battle against the Falmuth army and gathers in a single stroke the souls the slime needs to become a Demon Lord.",
    },
  }),
  ab('starved', 'Starved', '飢餓者', 'unique_skill', ['orc-disaster'], {
    it: "L'abilità innata dell'Orc Lord: divorando un avversario se ne prende il potere, condiviso con tutti gli orchi ai suoi ordini. La fame senza fine che provoca spinge l'armata a mangiare qualunque cosa, compresi i compagni.",
    en: "The Orc Lord's inborn skill: devouring an opponent grants its power, shared with every orc under the lord's command. The endless hunger it causes drives the army to eat anything, comrades included.",
  }),
  ab('greed', 'Greed', '強欲者', 'unique_skill', ['mariabel-rozzo', 'yuuki-kagurazaka'], {
    it: "Manipola i desideri altrui per dominare il bersaglio, e può perfino rovesciare la voglia di vivere portando alla morte. Yuuki se ne impadronisce quando uccide Mariabel.",
    en: "Manipulates the desires of others to dominate a target, and can even turn the will to live against its owner, causing death. Yuuki takes it when he kills Mariabel.",
  }),
  ab('mathematician', 'Mathematician', '数学者', 'unique_skill', ['hinata-sakaguchi'], {
    it: "Accelera enormemente la percezione di Hinata e le permette di analizzare l'avversario e prevederne gli attacchi.",
    en: "Greatly speeds up Hinata's perception and lets her analyse an opponent and predict their attacks.",
  }, {
    longDescription: {
      it: "Hinata comanda i paladini della Chiesa Sacra Occidentale e possiede anche Usurper. Nel primo scontro mette alle strette Rimuru, che si salva soltanto ingannandola con un doppio.",
      en: "Hinata commands the paladins of the Western Holy Church and also has Usurper. In their first clash she corners Rimuru, who escapes only by fooling her with a double.",
    },
  }),
  ab('usurper', 'Usurper', '簒奪者', 'unique_skill', ['hinata-sakaguchi'], {
    it: "Sottrae le abilità dell'avversario, e con un suo potere Hinata ne apprende le tecniche. Contro Rimuru, ormai re demone, non ha più effetto.",
    en: "Steals an opponent's skills, and one of its powers lets Hinata learn their techniques. It no longer works on Rimuru once the slime has become a Demon Lord.",
  }, {
    longDescription: {
      it: "Nell'agguato sulla via del ritorno a Tempest è una delle armi che la rendono così pericolosa. Più tardi compare fra i poteri di Chronoa, e Raphael la fonde con altri per creare Yog-Sothoth.",
      en: "In the ambush on the road back to Tempest it is one of the weapons that make her so dangerous. Later it appears among Chronoa's powers, and Raphael merges it with others to create Yog-Sothoth.",
    },
  }),
  ab('chosen-one', 'Chosen One', '英雄覇道', 'unique_skill', ['masayuki-honjo'], {
    it: "Una fortuna che agisce anche contro la volontà di Masayuki: i colpi vanno a segno nel modo migliore e chi lo osserva interpreta tutto a suo favore, facendone crescere la fama.",
    en: "A luck that works even against Masayuki's will: his blows land in the best possible way and onlookers read everything in his favour, making his fame grow.",
  }, {
    longDescription: {
      it: "Masayuki, acclamato come Eroe del Lampo, non si sente affatto all'altezza di quella fama. Nel torneo del festival arriva fino alla finale contro Gobta e lì si ritira.",
      en: "Masayuki, hailed as the Lightspeed Hero, does not feel equal to that fame at all. In the festival tournament he gets as far as the final against Gobta, where he withdraws.",
    },
  }),
  ab('berserker', 'Berserker', '乱暴者', 'unique_skill', ['shogo-taguchi'], {
    it: "Aumenta enormemente la forza e le capacità fisiche di Shogo, che la unisce all'indole violenta e al karate.",
    en: "Hugely boosts Shogo's strength and physical ability, which he combines with a violent nature and karate.",
  }, {
    longDescription: {
      it: "Shogo è uno dei tre Otherworlder asserviti da Falmuth e prende parte all'assalto a Tempest. Sconfitto nel contrattacco, viene ucciso dal mago Razen, che ne occupa il corpo.",
      en: "Shogo is one of the three Otherworlders enslaved by Falmuth and takes part in the assault on Tempest. Beaten in the counterattack, he is killed by the sorcerer Razen, who takes over his body.",
    },
  }),
  ab('severer', 'Severer', '切断者', 'unique_skill', ['kyoya-tachibana'], {
    it: "L'abilità di Kyoya specializzata nel tagliare: fendenti che attraversano lo spazio e lame immateriali scagliate a distanza.",
    en: "Kyoya's skill, specialised in cutting: slashes that cross space and immaterial blades launched from a distance.",
  }, {
    longDescription: {
      it: "Kyoya è uno dei tre Otherworlder asserviti da Falmuth. Partecipa all'assalto alla città di Rimuru e muore quando Tempest contrattacca.",
      en: "Kyoya is one of the three Otherworlders enslaved by Falmuth. He takes part in the assault on the City of Rimuru and dies when Tempest strikes back.",
    },
  }),
  ab('bewilderer', 'Bewilderer', '狂言師', 'unique_skill', ['kirara-mizutani'], {
    it: "Trasforma la voce di Kirara in onde che agiscono sulla mente di chi ascolta, rendendolo docile ai suoi voleri.",
    en: "Turns Kirara's voice into waves that act on the listeners' minds, making them do as she says.",
  }, {
    longDescription: {
      it: "Kirara è al servizio forzato di Falmuth e con i due compagni provoca gli abitanti di Tempest per spingerli allo scontro. Muore durante il contrattacco della città.",
      en: "Kirara is forced to serve Falmuth and, with her two companions, provokes the people of Tempest to push them into a fight. She dies during the town's counterattack.",
    },
  }),
  ab('generalissimo', 'Generalissimo', '大元帥', 'unique_skill', ['benimaru'], {
    it: "Legge il flusso delle forze in campo, uomini compresi, e permette a Benimaru di prevedere l'esito di uno scontro quasi come una profezia.",
    en: 'Reads the flow of forces on the field, troops included, letting Benimaru foresee the outcome of a battle almost like a prophecy.',
  }, {
    longDescription: {
      it: "Benimaru comanda le truppe di Tempest. Nella guerra contro Clayman la sua armata attira il nemico nella trappola preparata da Geld e ne annienta le forze.",
      en: "Benimaru commands the troops of Tempest. In the war against Clayman his army draws the enemy into the trap prepared by Geld and crushes its forces.",
    },
  }),
  ab('analyst', 'Analyst', '解析者', 'unique_skill', ['shuna'], {
    it: "Abilità di Shuna dedicata all'analisi: le basta percepire i magicules di qualcosa per studiarlo, senza bisogno di inghiottirlo.",
    en: "Shuna's skill devoted to analysis: sensing the magicules of something is enough for her to study it, with no need to swallow it.",
  }, {
    longDescription: {
      it: "Shuna è esperta anche di magia sacra: nel regno di Clayman spezza la maledizione che vincola il wight Adalman, e lui giura fedeltà a Rimuru.",
      en: "Shuna is also skilled in holy magic: in Clayman's realm she breaks the curse binding the wight Adalman, who then swears loyalty to Rimuru.",
    },
  }),
  ab('cook', 'Cook', '料理人', 'unique_skill', ['shion'], {
    it: "Riscrive eventi e leggi secondo il risultato che Shion desidera e le indica la via migliore per ottenerlo, rafforzandola molto. Con la stessa abilità i suoi piatti acquistano il sapore voluto, ma non un aspetto appetitoso.",
    en: 'Overwrites events and laws with the result Shion wants and shows her the best way to reach it, making her far stronger. The same skill gives her dishes the intended taste, though not an appetising look.',
  }),
  ab('covert-operative', 'Covert Operative', '隠密者', 'unique_skill', ['souei'], {
    it: "Dona a Souei pensiero e movimento accelerati, furtività e colpi letali capaci di ferire anche il corpo spirituale, che può trasmettere ai suoi fili d'acciaio.",
    en: 'Grants Souei accelerated thought and movement, stealth and lethal blows able to wound even a spiritual body, which can also be passed to his steel threads.',
  }, {
    longDescription: {
      it: "Souei guida le spie di Tempest: indaga sulle mosse di Clayman prima di Walpurgis e, durante il festival, su chi manovra contro le finanze della città.",
      en: "Souei leads Tempest's spies: he looks into Clayman's moves before Walpurgis and, during the festival, into whoever is scheming against the town's finances.",
    },
  }),
  ab('manipulator', 'Manipulator', '操演者', 'unique_skill', ['clayman'], {
    it: "Permette a Clayman di trasmettere e ricevere informazioni cifrate e di leggere e manovrare le linee di forza della terra, con cui raccoglie notizie a distanza.",
    en: 'Lets Clayman send and receive encrypted information and read and steer the ley lines of the land, through which he gathers news from afar.',
  }, {
    longDescription: {
      it: "Clayman la mette al servizio dei suoi intrighi: manda Mjurran a spiare Tempest e muove Milim come una pedina, convinto di averla soggiogata.",
      en: "Clayman puts it at the service of his schemes: he sends Mjurran to spy on Tempest and moves Milim like a pawn, convinced that she is under his control.",
    },
  }),
  ab('tempter', 'Tempter', '誘惑者', 'unique_skill', ['diablo'], {
    it: "Con questa abilità Diablo assoggetta le persone, come Razen e i giornalisti dei vari Paesi. Uno dei suoi poteri crea un mondo illusorio di terrore.",
    en: 'With this skill Diablo brings people under his sway, such as Razen and the reporters of several nations. One of its powers creates an illusory world of terror.',
  }, {
    longDescription: {
      it: "Nella crisi di Falmuth Diablo lavora perché Youm salga al trono, e uccide i Luminari che credevano di averlo messo alle strette.",
      en: "In the Falmuth crisis Diablo works to put Youm on the throne, and kills the Luminaries who thought they had him cornered.",
    },
  }),
  ab('demon-wolf-summon', 'Demon Wolf Summon', '魔狼召喚', 'unique_skill', ['gobta'], {
    it: "Gobta richiama Ranga al proprio fianco. L'abilità comprende la fusione fra i due, con cui Gobta combatte nel torneo del festival.",
    en: 'Gobta calls Ranga to his side. The skill includes fusing the two, which Gobta uses in the festival tournament.',
  }, {
    longDescription: {
      it: "Gobta guida i cavalieri dei lupi e arriva così fino alla finale del torneo, che vince perché il suo avversario Masayuki si ritira.",
      en: "Gobta leads the goblin riders and so makes it all the way to the tournament final, which he wins because his opponent Masayuki withdraws.",
    },
  }),
  ab('time-traveller', 'Time Traveller', '時間旅行', 'unique_skill', ['chloe-aubert'], {
    it: "Quando si verifica la condizione che la innesca, riporta Chloe nel passato e la intrappola in un ciclo che si ripete.",
    en: 'When its trigger occurs it sends Chloe back into the past, trapping her in a cycle that repeats.',
  }, {
    canonStatus: 'novel',
    longDescription: {
      it: "Durante l'attacco di Granville a Lubelius Chloe svanisce nel nulla. Nel passato, guidata dall'anima di Hinata, cresce fino a diventare l'eroina Chronoa.",
      en: "During Granville's attack on Lubelius Chloe vanishes into thin air. In the past, guided by Hinata's soul, she grows up to become the hero Chronoa.",
    },
  }),
  ab('infinite-prison', 'Infinite Prison', '無限牢獄', 'unique_skill', ['chloe-aubert'], {
    it: "La prigione con cui l'eroina Chronoa sigilla Veldora nella caverna per trecento anni. Dall'interno il drago la studia a lungo, finché Rimuru non trova il modo di scioglierla.",
    en: 'The prison with which the hero Chronoa seals Veldora in the cave for three hundred years. The dragon studies it from the inside for a long time, until Rimuru finds a way to undo it.',
  }, {
    longDescription: {
      it: "Il sigillo cede quando Rimuru, ormai re demone, può contare su Raphael. Dalla prigione analizzata nasce poi un nuovo potere dello slime, Uriel.",
      en: "The seal gives way once Rimuru, now a Demon Lord, can rely on Raphael. From the analysed prison comes a new power of the slime, Uriel.",
    },
  }),

  /* ============================ ABILITÀ ULTIME ============================ */
  ab('raphael', 'Raphael', '智慧之王', 'ultimate_skill', ['rimuru-tempest'], {
    it: "Evoluzione di Great Sage al risveglio di Rimuru come re demone. Ha un potere di calcolo tale da analizzare l'Infinite Prison e dialoga con Rimuru in modo molto più naturale.",
    en: 'The evolution of Great Sage when Rimuru awakens as a Demon Lord. Its processing power is enough to analyse the Infinite Prison, and it converses with Rimuru far more naturally.',
  }, {
    longDescription: {
      it: "Protegge lo slime anche fuori dalla battaglia, per esempio dal fascino con cui Elmesia cerca di ammaliarlo. Nella light novel riceve il nome Ciel e diventa una coscienza a sé.",
      en: "It protects the slime off the battlefield too, for instance from the charm Elmesia tries on Rimuru. In the light novel it receives the name Ciel and becomes a consciousness of its own.",
    },
  }),
  ab('beelzebuth', 'Beelzebuth', '暴食之王', 'ultimate_skill', ['rimuru-tempest'], {
    it: "Evoluzione di Gluttony. Attraverso la catena alimentare le abilità dei mostri legati a Rimuru confluiscono nello slime, che a sua volta può distribuirne di proprie.",
    en: "The evolution of Gluttony. Through its food chain the abilities of the monsters bound to Rimuru flow back to the slime, who can in turn hand out some of their own.",
  }, {
    longDescription: {
      it: "Nasce nella stessa evoluzione che trasforma Great Sage in Raphael, dopo la battaglia contro Falmuth. A Walpurgis Rimuru divora Clayman e ne apprende i segreti.",
      en: "It is born in the same evolution that turns Great Sage into Raphael, after the battle against Falmuth. At Walpurgis Rimuru devours Clayman and learns his secrets.",
    },
  }),
  ab('uriel', 'Uriel', '誓約之王', 'ultimate_skill', ['rimuru-tempest', 'ludora'], {
    it: "Nata dall'evoluzione di Infinite Prison: unisce la prigione senza limiti alla manipolazione delle leggi, a una barriera universale e al dominio dello spazio.",
    en: 'Born from the evolution of Infinite Prison: it joins the boundless prison with the manipulation of laws, an all-round barrier and control over space.',
  }, {
    longDescription: {
      it: "La sua barriera protegge Rimuru da quasi ogni attacco, ma non da Yuuki: la costituzione dell'Otherworlder, immune ad abilità e magie, riesce a infrangerla.",
      en: "Its barrier shields Rimuru from almost any attack, but not from Yuuki: the Otherworlder's constitution, immune to skills and magic, manages to break through it.",
    },
  }),
  ab('veldora-lord-of-storms', 'Veldora, Lord of Storms', '暴風之王', 'ultimate_skill', ['rimuru-tempest'], {
    it: "Permette a Rimuru di evocare Veldora, di ripristinarlo se dovesse morire e di usare la magia della tempesta.",
    en: 'Lets Rimuru summon Veldora, restore the dragon in case of death and wield storm magic.',
  }, {
    longDescription: {
      it: "Il legame fra i due risale al primo incontro nella caverna, quando si danno un nome a vicenda. Dopo la liberazione il drago resta al fianco dello slime e diventa il guardiano più forte del labirinto.",
      en: "The bond between the two goes back to their first meeting in the cave, when they name each other. Once free, the dragon stays by the slime's side and becomes the labyrinth's strongest guardian.",
    },
  }),
  ab('faust', 'Faust', '究明之王', 'ultimate_skill', ['veldora-tempest'], {
    it: "Evoluzione dell'abilità con cui Veldora indagava la sua prigione, ottenuta quando Rimuru diventa re demone. Riunisce analisi, pensiero accelerato e manipolazione delle probabilità.",
    en: 'The evolution of the skill Veldora used to probe the prison, obtained when Rimuru becomes a Demon Lord. It combines analysis, accelerated thought and the manipulation of probability.',
  }, {
    longDescription: {
      it: "La ricerca comincia quando Rimuru ingloba Veldora: da allora il drago e lo slime analizzano insieme il sigillo, uno dall'interno e l'altro dall'esterno.",
      en: "The research begins when Rimuru takes Veldora in: from then on dragon and slime analyse the seal together, one from the inside and the other from the outside.",
    },
  }),
  ab('sariel', 'Sariel', '希望之王', 'ultimate_skill', ['granville-rozzo', 'chloe-aubert'], {
    it: "Evoluzione dell'abilità unica di Granville, maturata durante lo scontro con Luminous quando le anime dei compagni si uniscono alla sua. Governa la vita e la morte.",
    en: "The evolution of Granville's unique skill, reached during the fight with Luminous as the souls of his companions join his own. It rules over life and death.",
  }, {
    canonStatus: 'novel',
    longDescription: {
      it: "Non gli basta per vincere: Luminous lo sconfigge e Granville, prima di dissolversi, lascia questo potere in eredità a Chloe.",
      en: "It is not enough for him to win: Luminous defeats him and Granville, before fading away, leaves this power to Chloe as a legacy.",
    },
  }),
  ab('yog-sothoth', 'Yog-Sothoth', '時空之王', 'ultimate_skill', ['rimuru-tempest', 'chloe-aubert'], {
    it: "Raphael fonde le abilità uniche di Chronoa, fra cui Infinite Prison e Usurper, e le fa evolvere con una grande quantità di magicules in questo potere su spazio e tempo.",
    en: "Raphael merges Chronoa's unique skills, Infinite Prison and Usurper among them, and with a vast amount of magicules evolves them into this power over time and space.",
  }, {
    canonStatus: 'novel',
    longDescription: {
      it: "Nasce dopo la battaglia di Lubelius, in cui Rimuru raggiunge la coscienza di Chronoa per riportare indietro Chloe e Hinata. Anche Chloe la riceve, e con essa il potere di fermare il tempo.",
      en: "It is born after the battle of Lubelius, in which Rimuru reaches into Chronoa's mind to bring Chloe and Hinata back. Chloe receives it too, and with it the power to stop time.",
    },
  }),

  /* ============================ ABILITÀ EXTRA E INNATE ============================ */
  ab('anti-skill', 'Anti-Skill', '能力殺封', 'extra_skill', ['yuuki-kagurazaka'], {
    it: "Una costituzione eccezionale che rende Yuuki immune ad abilità e magie, al punto da infrangere la barriera universale di Uriel.",
    en: "An exceptional constitution that makes Yuuki immune to skills and magic, to the point of breaking through Uriel's all-round barrier.",
  }, {
    longDescription: {
      it: "Yuuki la nasconde dietro i modi di un alleato premuroso. Mostra di che cosa è capace ad Amrita, dove sconfigge Shion e poi affronta Rimuru.",
      en: "Yuuki hides it behind the manner of a considerate ally. He shows what he can do in Amrita, where he defeats Shion and then faces Rimuru.",
    },
  }),
  ab('mazecraft', 'Mazecraft', '迷宮創造', 'extra_skill', ['ramiris'], {
    it: "Il potere di Ramiris di creare e governare vaste dimensioni separate. Con esso costruisce il labirinto sotto l'arena di Tempest.",
    en: "Ramiris's power to create and rule vast separate dimensions. With it she builds the labyrinth beneath Tempest's arena.",
  }, {
    longDescription: {
      it: "Il labirinto di Tempest diventa l'attrazione del festival di fondazione e accoglie anche la città dei Lycanthrope e alcuni laboratori di ricerca.",
      en: "Tempest's labyrinth becomes the attraction of the founding festival and also houses the town of the Lycanthropes and some research laboratories.",
    },
  }),

  /* ============================ MAGIA ============================ */
  ab('megiddo', 'Megiddo', '神之怒', 'magic', ['rimuru-tempest'], {
    it: "Magia fisica ideata da Rimuru: lenti d'acqua sospese in aria concentrano la luce del sole in raggi roventi che colpiscono con precisione. Annienta l'esercito di Falmuth.",
    en: "A physical magic devised by Rimuru: lenses of water in the sky focus sunlight into searing beams that strike with precision. It wipes out the Falmuth army.",
  }, {
    longDescription: {
      it: "Le anime dei soldati caduti permettono allo slime di diventare re demone e di riportare in vita Shion e gli altri abitanti uccisi.",
      en: "The souls of the fallen soldiers allow the slime to become a Demon Lord and bring Shion and the other slain townsfolk back to life.",
    },
  }),
  ab('disintegration', 'Disintegration', '霊子崩壊', 'magic', ['hinata-sakaguchi', 'granville-rozzo'], {
    it: "La più potente delle magie sacre: richiede un lungo incantesimo, poi un lampo di luce cancella corpo e anima senza lasciare difesa. Hinata ne infonde la forza nella lama del suo stocco.",
    en: 'The mightiest of holy magics: after a long incantation, a flash of light erases body and soul, allowing no defence. Hinata channels its power into the blade of her rapier.',
  }, {
    longDescription: {
      it: "Anche Granville la scaglia, durante l'attacco a Lubelius: il colpo è diretto verso i bambini, e Hinata fa scudo a Chloe con il proprio corpo.",
      en: "Granville casts it too, during the attack on Lubelius: the blow is heading for the children, and Hinata shields Chloe with her own body.",
    },
  }),
  ab('anti-magic-area', 'Anti-Magic Area', '魔法不能領域', 'magic', ['mjurran', 'hinata-sakaguchi'], {
    it: "Barriera entro la quale non si possono lanciare nuove magie. Mjurran la alza attorno a Tempest, lasciandola indifesa; Hinata la usa nell'agguato a Rimuru.",
    en: 'A barrier inside which no new magic can be cast. Mjurran raises it around Tempest, leaving the town exposed; Hinata uses it in the ambush on Rimuru.',
  }),
  ab('holy-field', 'Holy Field', '聖浄化結界', 'magic', ['leonard-jester', 'mariabel-rozzo'], {
    it: "Barriera sacra che purifica i magicules al suo interno e indebolisce i mostri, isolandoli dall'esterno.",
    en: 'A holy barrier that purifies the magicules inside it and weakens monsters, cutting them off from the outside.',
  }),
  ab('possession', 'Possession', '憑依転生', 'magic', ['razen'], {
    it: "La magia con cui Razen si trasferisce nel corpo di chi ha la mente ormai spenta: è così che si appropria di quello di Shogo.",
    en: "The magic with which Razen moves into the body of someone whose mind has died: this is how he takes over Shogo's.",
  }, {
    longDescription: {
      it: "Razen serve Falmuth da secoli come mago di corte. Il nuovo corpo non lo salva da Diablo, che lo sconfigge senza fatica e lo porta a Tempest come prigioniero.",
      en: "Razen has served Falmuth for centuries as its court sorcerer. The new body does not save him from Diablo, who beats him with ease and brings him to Tempest as a prisoner.",
    },
  }),
  ab('drago-nova', 'Drago Nova', '竜星爆炎覇', 'magic', ['milim-nava'], {
    it: "Magia di distruzione di Milim, capace di radere al suolo un intero regno: è quella scatenata su Eurazania.",
    en: "Milim's spell of destruction, able to level an entire kingdom: it is the one unleashed on Eurazania.",
  }, {
    longDescription: {
      it: "La capitale di Carrion sparisce, ma gli abitanti si erano già messi in salvo a Tempest. Più tardi Milim rivela che fingeva soltanto di obbedire a Clayman.",
      en: "Carrion's capital is wiped out, but its people had already taken refuge in Tempest. Later Milim reveals that she was only pretending to obey Clayman.",
    },
  }),
  ab('marionette-heart', 'Marionette Heart', '支配の心臓', 'magic', ['clayman'], {
    it: "Arte segreta di Clayman: conserva fuori dal corpo il cuore di chi sottomette, che così non può più ribellarsi. Mjurran ne è vittima finché Rimuru non le dà un nuovo cuore.",
    en: "Clayman's secret art: he keeps the heart of a victim outside the body, so that rebellion becomes impossible. Mjurran suffers it until Rimuru gives her a new heart.",
  }, {
    longDescription: {
      it: "Lo slime fa poi credere a Clayman che la donna sia morta, così che lei possa restare libera accanto a Youm.",
      en: "The slime then makes Clayman believe that the woman is dead, so that she can stay free at Youm's side.",
    },
  }),

  /* ============================ ARTI ============================ */
  ab('hell-flare', 'Hell Flare', '黒炎獄', 'art', ['benimaru'], {
    it: "Il colpo decisivo di Benimaru: una cupola nera racchiude l'area e incenerisce con le fiamme nere chi si trova all'interno.",
    en: "Benimaru's finishing move: a black dome encloses the area and burns whoever is inside with black flame.",
  }, {
    longDescription: {
      it: "Sopravvissuto alla distruzione del villaggio degli ogre, Benimaru riceve il nome da Rimuru e ne diventa il comandante. È lui ad abbattere Yamza, che Clayman aveva trasformato in una copia minore di Charybdis.",
      en: "A survivor of the destruction of the ogre village, Benimaru is named by Rimuru and becomes the slime's commander. He is the one who brings down Yamza, whom Clayman had turned into a lesser copy of Charybdis.",
    },
  }),
  ab('hazy-style', 'Hazy Style', '朧流', 'art', ['hakuro', 'gazel-dwargo'], {
    it: "Scuola di spada fondata dal nonno di Hakuro. Il maestro la insegna in Tempest e l'ha trasmessa anche al re Gazel.",
    en: "A school of swordsmanship founded by Hakuro's grandfather. The master teaches it in Tempest and also passed it on to King Gazel.",
  }, { localizedName: { it: 'Stile Oboro', en: 'Hazy Style' } }),
  ab('death-storm', 'Death Storm', '黒雷嵐', 'art', ['ranga'], {
    it: "Vortici carichi di fulmini che investono un'ampia area: è l'attacco più devastante di Ranga, legato alla sua evoluzione in lupo stellare della tempesta.",
    en: "Whirlwinds charged with lightning that sweep a wide area: Ranga's most devastating attack, tied to his evolution into a Tempest Star Wolf.",
  }, {
    longDescription: {
      it: "Figlio del capobranco ucciso da Rimuru, Ranga sceglie di servire lo slime e riceve da lui il nome. Più tardi combatte fuso con Gobta nel torneo del festival.",
      en: "Son of the pack leader killed by Rimuru, Ranga chooses to serve the slime, who gives him his name. Later he fights fused with Gobta in the festival tournament.",
    },
  }),

  /* ============================ OGGETTI MAGICI ============================ */
  ab('shizu-mask', "Shizu's Mask", undefined, 'magic_item', ['shizue-izawa', 'chloe-aubert', 'hinata-sakaguchi'], {
    it: "Maschera che tiene a freno i magicules e aiuta Shizu a controllare Ifrit. Rimuru la affida poi a Chloe, e nel passato è Hinata a donarla a Shizu.",
    en: 'A mask that holds magicules in check and helps Shizu control Ifrit. Rimuru later entrusts it to Chloe, and in the past it is Hinata who gives it to Shizu.',
  }, { localizedName: { it: 'Maschera di Shizu', en: "Shizu's Mask" } }),
  ab('resurrection-bracelet', 'Resurrection Bracelet', '復活の腕輪', 'magic_item', ['ramiris', 'gard-mjollmile'], {
    it: "Creato da Ramiris, riporta in vita all'ingresso chi muore nel labirinto, e funziona solo lì. Ogni bracciale vale per una sola persona e una sola volta.",
    en: 'Made by Ramiris, it brings whoever dies in the labyrinth back to life at the entrance, and works nowhere else. Each bracelet serves one person, once.',
  }, { localizedName: { it: 'Bracciale di resurrezione', en: 'Resurrection Bracelet' } }),
  ab('orb-of-domination', 'Orb of Domination', undefined, 'magic_item', ['clayman'], {
    it: "Oggetto con cui si tenta di sottomettere la volontà altrui. Clayman lo usa su Milim, che finge soltanto di esserne soggiogata; il principe Elric prova invano a imporlo a Rimuru.",
    en: 'An object meant to subjugate the will of others. Clayman uses one on Milim, who only pretends to be enthralled; Prince Elric tries in vain to force one on Rimuru.',
  }, {
    localizedName: { it: 'Orbe del dominio', en: 'Orb of Domination' },
    longDescription: {
      it: "L'inganno viene alla luce a Walpurgis, quando Clayman ordina a Milim di attaccare e lei gli si rivolta contro.",
      en: "The deception comes to light at Walpurgis, when Clayman orders Milim to attack and she turns on him.",
    },
  }),
  ab('dragon-buster', 'Dragon Buster', '竜破聖剣', 'magic_item', ['hinata-sakaguchi'], {
    it: "Spada sacra preparata contro Veldora e consegnata a Hinata dai Sette Luminari. È in realtà una trappola che sprigiona un attacco mortale contro lei e Rimuru.",
    en: 'A holy sword made to counter Veldora and handed to Hinata by the Seven Luminaries. It is really a trap that releases a deadly attack on her and Rimuru.',
  }, {
    longDescription: {
      it: "I Luminari agiscono alle spalle di Luminous, che arriva in tempo per salvare Hinata e li giustizia.",
      en: "The Luminaries act behind the back of Luminous, who arrives in time to save Hinata and executes them.",
    },
  }),
];
