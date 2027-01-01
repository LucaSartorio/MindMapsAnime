import type { Jutsu, Localizable } from '@/types';
import { ab } from './abilities';

/**
 * That Time I Got Reincarnated as a Slime · abilità supreme, doni supremi e magie della parte finale
 * (light novel, voll. 11-23). Fonti: S23 (nome, lettura e portatore, con il volume) e S17 (che cosa succede
 * quando l'abilità entra in scena); vedi `docs/world-pipeline/tensura.md`. I nomi sono la lettura in katakana
 * data dall'opera (figure di mitologie note), nella grafia inglese corrente.
 */
const nov = (
  id: string,
  name: string,
  japaneseName: string,
  type: string,
  characterIds: string[],
  shortDescription: Localizable,
  longDescription: Localizable,
): Jutsu => ab(id, name, japaneseName, type, characterIds, shortDescription, { canonStatus: 'novel', longDescription });

export const tsrAbilitiesNovel: Jutsu[] = [
  /* ============================ RIMURU E I VERI DRAGHI ============================ */
  nov('azathoth', 'Azathoth', '虚空之神', 'ultimate_skill', ['rimuru-tempest'], {
    it: "Il potere più grande di Rimuru: fonde Raphael e Beelzebuth e sacrifica le abilità legate ai draghi. Divora anche le anime, maneggia un'energia capace di cancellare ogni cosa e domina tempo e spazio.",
    en: "Rimuru's greatest power: it merges Raphael and Beelzebuth and sacrifices the skills tied to the dragons. It devours souls as well, wields an energy able to erase anything and rules time and space.",
  }, {
    it: "È opera di Ciel, che riordina le abilità dello slime dopo la liberazione di Veldora. Può racchiudere la forza di un Vero Drago nella lama di una spada, e con essa Rimuru divora Michael nel loro duello.",
    en: "It is the work of Ciel, who reorders the slime's skills after Veldora is freed. It can enclose the strength of a True Dragon in the blade of a sword, and with it Rimuru devours Michael in their duel.",
  }),
  nov('shub-niggurath', 'Shub-Niggurath', '豊穣之王', 'ultimate_skill', ['rimuru-tempest'], {
    it: "Permette a Rimuru di creare abilità nuove, copiarle, conservarle e donarle a chi sa accoglierle. È il potere che dà corpo al legame con i suoi seguaci.",
    en: 'Lets Rimuru create new skills, copy them, store them and give them to those able to receive them. It is the power that embodies the bond with the followers.',
  }, {
    it: "Ciel la ricava da un gran numero di abilità raccolte nel tempo. Chi riesce a risvegliarsi quasi da solo ottiene un'abilità suprema vera e propria; chi riceve un aiuto maggiore ottiene un dono supremo, come accade ad Adalman, Kumara, Geld e Gabiru.",
    en: 'Ciel draws it from a great number of skills gathered over time. Those who awaken almost on their own gain a true ultimate skill; those who receive more help gain an ultimate gift, as happens to Adalman, Kumara, Geld and Gabiru.',
  }),
  nov('nyarlathotep', 'Nyarlathotep', '混沌之王', 'ultimate_skill', ['veldora-tempest'], {
    it: "Evoluzione di Faust, che Ciel ritocca quando Rimuru divora Veldora per strapparlo al controllo di Ludora. Rende quasi impossibile distruggere il drago.",
    en: "The evolution of Faust, reshaped by Ciel when Rimuru devours Veldora to tear the dragon from Ludora's control. It makes the dragon almost impossible to destroy.",
  }, {
    it: "Nasce dalla sconfitta peggiore di Veldora, colpito dal proiettile di Kondo mentre combatte con la sorella. Nella guerra finale il drago, più forte di prima, affronta Dagruel e riesce a sigillarlo.",
    en: "It is born of Veldora's worst defeat, struck by Kondo's bullet while fighting the dragon's own sister. In the final war the dragon, stronger than before, faces Dagruel and manages to seal him.",
  }),
  nov('raguel', 'Raguel', '救恤之王', 'ultimate_skill', ['velgrynd'], {
    it: "Abilità angelica di Velgrynd, ricevuta dal fratello Veldanava. Governa il calore e l'accelerazione e dona energia a chi le sta accanto.",
    en: "Velgrynd's angelic skill, received from her brother Veldanava. It governs heat and acceleration and lends energy to those at her side.",
  }, {
    it: "Essendo di natura angelica, la espone al dominio di Michael, che la usa e poi gliela strappa. Ne resta l'essenza, con cui Ciel crea per lei Cthugha.",
    en: 'Being angelic in nature, it exposes her to the domination of Michael, who makes use of it and then tears it away. Its essence remains, and from it Ciel creates Cthugha for her.',
  }),
  nov('cthugha', 'Cthugha', '火神之王', 'ultimate_skill', ['velgrynd'], {
    it: "Nuova abilità di Velgrynd, nata da Raguel e Uriel per mano di Ciel. Poiché non è più angelica la libera da Michael, e le fa percepire i frammenti dell'anima di Ludora ovunque si trovino.",
    en: "Velgrynd's new skill, born of Raguel and Uriel at Ciel's hand. No longer angelic, it frees her from Michael, and it lets her sense the fragments of Ludora's soul wherever they are.",
  }, {
    it: "Seguendone il richiamo Velgrynd attraversa mondi ed epoche diverse, finché ritrova in Masayuki l'uomo che ama.",
    en: 'Following its call, Velgrynd crosses different worlds and ages, until she finds the man she loves again in Masayuki.',
  }),
  nov('cardinal-acceleration', 'Cardinal Acceleration', '灼熱竜覇加速励起', 'art', ['velgrynd'], {
    it: "Il colpo più forte di Velgrynd: accelera a forza tutto ciò che tocca finché persino le informazioni si consumano in calore.",
    en: "Velgrynd's strongest blow: it forcibly accelerates everything it touches until even information burns away as heat.",
  }, {
    it: "Il drago la scaglia attraverso la porta fra i mondi durante il suo viaggio nel tempo: travolge l'esercito di Cornu, uno dei generali di Feldway, e manda all'aria un'invasione preparata da anni.",
    en: 'The dragon hurls it through the gate between worlds during her journey in time: it sweeps away the army of Cornu, one of Feldway\'s generals, and wrecks an invasion years in the making.',
  }),
  nov('gabriel', 'Gabriel', '忍耐之王', 'ultimate_skill', ['velzard'], {
    it: "Abilità angelica che Veldanava affida alla sorella Velzard. Fissa le cose nel loro stato e ferma ogni movimento, creando una difesa che nemmeno Veldora riesce a scalfire.",
    en: 'An angelic skill that Veldanava entrusts to his sister Velzard. It fixes things in their state and halts all movement, creating a defence that not even Veldora can dent.',
  }, {
    it: "Velzard se ne serve per congelare l'intero campo di battaglia quando Milim sta per vincere. Accanto a essa nasconde un secondo potere, nato dal desiderio di essere riconosciuta da Guy.",
    en: 'Velzard uses it to freeze the whole battlefield when Milim is about to win. Beside it she hides a second power, born of the wish to be acknowledged by Guy.',
  }),

  /* ============================ GUARDIANI DI TEMPEST ============================ */
  nov('amaterasu', 'Amaterasu', '陽炎之王', 'ultimate_skill', ['benimaru'], {
    it: "Domina luce e calore e li accelera. Nella sua forma più raffinata fa tremolare il corpo di Benimaru come aria rovente, e i colpi lo attraversano senza toccarlo.",
    en: "It masters light and heat and accelerates them. In its most refined form it makes Benimaru's body shimmer like scorching air, and blows pass through him without touching.",
  }, {
    it: "Si risveglia durante il duello con Granite, che credeva di avere già vinto. Nella guerra finale permette a Benimaru di tenere testa a Jahil a Thalion e di annientarlo più tardi a Dhamargania.",
    en: 'It awakens during the duel with Granite, who thought he had already won. In the final war it lets Benimaru stand up to Jahil in Thalion and destroy him later in Dhamargania.',
  }),
  nov('susanoo', 'Susanoo', '暴虐之王', 'ultimate_skill', ['shion'], {
    it: "Trasforma l'energia dell'avversario in forza per chi la possiede: più il nemico colpisce, più Shion diventa temibile.",
    en: "Turns the opponent's energy into strength for its owner: the harder the enemy strikes, the more fearsome Shion becomes.",
  }, {
    it: "Ciel ne aveva rimandato la nascita, ritenendola troppo pericolosa perfino per Rimuru. Quando Shion, in lotta con Dagruel, sente che lo slime è scomparso, la rabbia spezza il sigillo.",
    en: 'Ciel had put off its birth, judging it too dangerous even for Rimuru. When Shion, in the middle of her fight with Dagruel, senses that the slime is gone, her rage breaks the seal.',
  }),
  nov('hastur', 'Hastur', '星風之王', 'ultimate_skill', ['ranga'], {
    it: "Eredita qualcosa sia di Rimuru sia di Veldora e dà a Ranga il dominio del vento e del tempo atmosferico.",
    en: 'It inherits something from both Rimuru and Veldora and gives Ranga mastery over the wind and the weather.',
  }, {
    it: "Il lupo la ottiene con il risveglio e la sfoggia a El Dorado: arrivato in soccorso dei demoni di Guy, costringe Vega alla fuga con una danza di tempeste.",
    en: 'The wolf gains it on awakening and shows it off in El Dorado: having come to the rescue of Guy\'s demons, he forces Vega to flee with a dance of storms.',
  }),
  nov('tsukuyomi', 'Tsukuyomi', '月影之王', 'ultimate_skill', ['souei'], {
    it: "Dono supremo di Souei: gli permette di dividersi in doppi del tutto autonomi, di muoversi e colpire attraverso le ombre e di spiare ogni angolo del mondo.",
    en: "Souei's ultimate gift: it lets him split into fully independent doubles, move and strike through shadows and spy on every corner of the world.",
  }, {
    it: "La ottiene durante la battaglia contro le Guardie Imperiali. Il suo avversario Gardner si sdoppia grazie a un potere ricevuto dall'imperatore: Souei, che ha appena imparato a fare altrettanto, lo batte al suo stesso gioco.",
    en: 'He gains it during the battle against the Imperial Guards. His opponent Gardner splits in two thanks to a power received from the emperor: Souei, who has just learned to do the same, beats him at his own game.',
  }),
  nov('beelzebub', 'Beelzebub', '美食之王', 'ultimate_skill', ['geld'], {
    it: "Dono supremo di Geld, nato dall'unione delle sue due abilità uniche: custodisce provviste e materiali che può condividere con i compagni e fa ricadere su di lui i colpi destinati a loro.",
    en: "Geld's ultimate gift, born from the union of his two unique skills: it stores provisions and materials he can share with his comrades and makes the blows meant for them fall on him.",
  }, {
    it: "È il ritratto del suo carattere: figlio di un popolo travolto dalla fame, Geld ha fatto del nutrire e proteggere gli altri la propria ragione di vita. Si forma dopo il risveglio fra i Dodici Signori Guardiani.",
    en: 'It mirrors his character: a son of a people overwhelmed by hunger, Geld has made feeding and protecting others his reason for living. It takes shape after his awakening among the Twelve Guardian Lords.',
  }),
  nov('mood-maker', 'Mood Maker', '心理之王', 'ultimate_skill', ['gabiru'], {
    it: "Dono supremo di Gabiru, evoluzione dell'abilità che una volta al giorno gli permetteva di piegare il destino a proprio favore.",
    en: "Gabiru's ultimate gift, the evolution of the skill that once a day let him bend fate in his favour.",
  }, {
    it: "Ciel la rielabora nel mezzo della battaglia di Dwargon, mentre Gabiru sta per cedere a Balaga, un ufficiale imperiale fuso con la propria bestia. Il nuovo potere gli fa schivare il colpo decisivo, e l'eterno spaccone che si esalta agli applausi vince lo scontro.",
    en: 'Ciel reworks it in the midst of the battle of Dwargon, while Gabiru is about to give way to Balaga, an imperial officer merged with his own beast. The new power lets him dodge the decisive blow, and the eternal braggart who thrives on applause wins the fight.',
  }),
  nov('azazel', 'Azazel', '誘惑之王', 'ultimate_skill', ['diablo'], {
    it: "Evoluzione di Tempter: chi si è arreso a Diablo anche solo nell'animo gli appartiene, e il demone decide se viva o muoia.",
    en: 'The evolution of Tempter: whoever has surrendered to Diablo, even only in spirit, belongs to him, and the demon decides whether they live or die.',
  }, {
    it: "Diablo la ottiene risvegliandosi insieme agli altri seguaci più forti di Rimuru. La sua energia magica arriva così al livello che lo slime aveva raggiunto quando era appena diventato re demone.",
    en: 'Diablo gains it when he awakens along with Rimuru\'s other strongest followers. His magical energy thus reaches the level the slime had attained on first becoming a Demon Lord.',
  }),
  nov('belial', 'Belial', '死界之王', 'ultimate_skill', ['testarossa'], {
    it: "Governa la vita e la morte, con una netta inclinazione per la seconda. Testarossa la trova guardando dentro di sé.",
    en: 'It rules over life and death, with a clear leaning towards the latter. Testarossa finds it by looking within herself.',
  }, {
    it: "La aiutano i consigli di Diablo e la dura prova contro Velgrynd, che affronta con Ultima e Carrera senza riuscire a piegarla. Da quel momento può sostenere gli attacchi del drago con calma.",
    en: 'She is helped by Diablo\'s advice and by the harsh trial against Velgrynd, whom she faces with Ultima and Carrera without managing to break her. From then on she can withstand the dragon\'s attacks calmly.',
  }),
  nov('samael', 'Samael', '死毒之王', 'ultimate_skill', ['ultima'], {
    it: "Crea il veleno più adatto a uccidere ogni avversario e può dare la morte all'istante a chiunque non sia fatto di puro spirito.",
    en: 'It creates the poison best suited to kill each opponent and can bring instant death to anyone who is not pure spirit.',
  }, {
    it: "Contro Damrada, maestro del combattimento a mani nude, Ultima capisce che il potere da solo non basta e lo unisce alla tecnica: ne nasce il colpo con cui lo ferisce a morte.",
    en: 'Against Damrada, a master of unarmed combat, Ultima realises that power alone is not enough and joins it to technique: the result is the blow with which she mortally wounds him.',
  }),
  nov('abaddon', 'Abaddon', '死滅之王', 'ultimate_skill', ['carrera'], {
    it: "Abilità di pura distruzione, la più votata all'attacco fra quelle dei demoni di Tempest.",
    en: 'A skill of pure destruction, the most attack-minded among those of Tempest\'s demons.',
  }, {
    it: "Prende forma quando Kondo sta per finire Carrera e rovescia il duello. Morendo, l'ufficiale le lascia la pistola e l'abilità Sandalphon, che si unisce a questa: con quei proiettili Carrera abbatte poi i capi degli insector.",
    en: 'It takes shape when Kondo is about to finish Carrera off, and turns the duel around. As he dies, the officer leaves her his pistol and the skill Sandalphon, which merges with this one: with those bullets Carrera later brings down the leaders of the insectors.',
  }),
  nov('mephisto', 'Mephisto', '幻想之王', 'ultimate_skill', ['zegion'], {
    it: "Dà vita a un mondo di illusioni in cui Zegion è quasi invincibile, e riunisce il dominio dell'acqua e del fulmine, dello spazio e del tempo e delle menti altrui.",
    en: 'It brings forth a world of illusions in which Zegion is nearly invincible, and combines mastery over water and lightning, space and time and the minds of others.',
  }, {
    it: "Il guardiano la ottiene risvegliandosi e la prova per la prima volta su Dino, a cui imprime nel cuore un marchio pronto a ucciderlo se gli disobbedisce.",
    en: 'The guardian gains it on awakening and tries it for the first time on Dino, stamping on his heart a mark ready to kill him should he disobey.',
  }),
  nov('bahamut', 'Bahamut', '幻獣之王', 'ultimate_skill', ['kumara'], {
    it: "Dono supremo di Kumara: le permette di guidare alla perfezione le otto bestie nate dalle sue code, di fondersi con loro e di piegare la gravità su vaste aree.",
    en: "Kumara's ultimate gift: it lets her direct to perfection the eight beasts born of her tails, merge with them and bend gravity over wide areas.",
  }, {
    it: "Prima del risveglio Rimuru chiama per nome ciascuna delle otto bestie, e la loro crescita torna a vantaggio della volpe. A El Dorado Kumara sbaraglia con facilità uno dei guerrieri rinati di Feldway.",
    en: 'Before the awakening Rimuru calls each of the eight beasts by name, and their growth benefits the fox in turn. In El Dorado Kumara easily overwhelms one of Feldway\'s reborn warriors.',
  }),
  nov('necronomicon', 'Necronomicon', '魔道之書', 'ultimate_skill', ['adalman'], {
    it: "Dono supremo di Adalman: estende il suo comando a tutti i morti, compresi i nemici caduti, e li rende più resistenti.",
    en: "Adalman's ultimate gift: it extends his command to all the dead, fallen enemies included, and makes them hardier.",
  }, {
    it: "Con il risveglio la sua legione di non morti cresce a dismisura. Nella guerra finale Adalman la schiera sulla lunga muraglia che difende le terre di Luminous dai giganti.",
    en: 'With his awakening, his legion of the undead grows beyond measure. In the final war Adalman lines it up on the long wall that defends the lands of Luminous from the giants.',
  }),
  nov('holy-evil-reversal', 'Holy-Evil Reversal', '聖魔反転', 'extra_skill', ['adalman'], {
    it: "Scambia il sacro con il demoniaco: grazie a essa Adalman e i suoi non morti non temono più la magia sacra, da sempre il loro punto debole.",
    en: 'Swaps the holy with the demonic: thanks to it Adalman and his undead no longer fear holy magic, always their weak point.',
  }, {
    it: "Adalman la mette a punto con l'aiuto di Beretta, partendo da un dono con cui Luminous si scusa dei torti subiti dall'antico cardinale.",
    en: 'Adalman perfects it with the help of Beretta, starting from a gift with which Luminous apologises for the wrongs done to the former cardinal.',
  }),

  /* ============================ RE DEMONI E ALLEATI ============================ */
  nov('lucifer', 'Lucifer', '傲慢之王', 'ultimate_skill', ['guy-crimson'], {
    it: "Evoluzione dell'abilità nata dalla volontà di Guy di farsi re demone. Gli permette di studiare i poteri degli avversari e farli propri.",
    en: "The evolution of the skill born of Guy's will to become a demon lord. It lets him study his opponents' powers and make them his own.",
  }, {
    it: "Si risveglia durante i tre giorni e le tre notti di combattimento con Velzard, che da allora gli resta accanto. Nella guerra finale Guy la usa proprio contro di lei.",
    en: 'It awakens during the three days and three nights of battle with Velzard, who stays at his side from then on. In the final war Guy uses it against her.',
  }),
  nov('asmodeus', 'Asmodeus', '色欲之王', 'ultimate_skill', ['luminous-valentine'], {
    it: "Il potere di Luminous sulla vita e sulla morte, portato al grado supremo. Le consente di raggiungere l'anima di chi è appena scomparso.",
    en: "Luminous's power over life and death, raised to the supreme degree. It lets her reach the soul of someone who has just passed away.",
  }, {
    it: "Nasce dal dolore e dalla collera per la morte di Hinata, uccisa da Granville. Con esso Luminous recupera l'anima della guerriera, rimasta prigioniera dentro Chronoa, e insieme a Rimuru la riporta in vita.",
    en: 'It is born of grief and anger at the death of Hinata, killed by Granville. With it Luminous recovers the warrior\'s soul, held captive inside Chronoa, and together with Rimuru brings her back to life.',
  }),
  nov('metatron', 'Metatron', '純潔之王', 'ultimate_skill', ['leon-cromwell'], {
    it: "Abilità angelica di Leon, capace di separare le leggi intrecciate fra loro e di isolare energia pura: il colpo che ne risulta disgrega tutto ciò che tocca.",
    en: "Leon's angelic skill, able to separate intertwined laws and isolate pure energy: the resulting blow disintegrates everything it touches.",
  }, {
    it: "Proprio perché è angelica attira su di lui Michael, che manda i suoi a prenderlo nella capitale di El Dorado. Feldway ne approfitta per assoggettarlo, e Leon deve combattere contro la sua antica maestra Sylvia.",
    en: 'Precisely because it is angelic it draws Michael\'s attention, and his followers come to seize Leon in the capital of El Dorado. Feldway uses it to subjugate him, and Leon has to fight Sylvia, his former teacher.',
  }),
  nov('indra', 'Indra', '雷霆之王', 'ultimate_skill', ['sylvia'], {
    it: "Dà a Sylvia il dominio del fulmine, fino a trasformare in folgore il suo stesso corpo.",
    en: 'It gives Sylvia mastery over lightning, to the point of turning her own body into a thunderbolt.',
  }, {
    it: "A El Dorado le serve per tenere testa a Leon, che sotto il controllo di Feldway combatte trattenendosi. Con lo stesso potere difende più tardi la capitale di Thalion da Jahil.",
    en: 'In El Dorado she needs it to stand up to Leon, who under Feldway\'s control fights while holding back. With the same power she later defends the capital of Thalion from Jahil.',
  }),
  nov('mammon', 'Mammon', '強欲之王', 'ultimate_skill', ['yuuki-kagurazaka'], {
    it: "Evoluzione di Greed, che Yuuki ha strappato a Mariabel. Gli permette di prosciugare l'energia di chi tocca, di agire sui suoi ricordi attraverso le emozioni e di rubargli le abilità meno radicate.",
    en: 'The evolution of Greed, which Yuuki snatched from Mariabel. It lets him drain the energy of anyone he touches, act on their memories through emotion and steal the skills that are less deeply rooted.',
  }, {
    it: "Quando Michael cerca di soggiogarlo, è la volontà racchiusa in questa abilità a prendere il posto di Yuuki, che finge di obbedire. A El Dorado, d'accordo con Laplace, se ne serve per sottrarre a Kagali il potere che la teneva prigioniera.",
    en: 'When Michael tries to subjugate him, the will enclosed in this skill takes Yuuki\'s place while he pretends to obey. In El Dorado, in agreement with Laplace, he uses it to strip Kagali of the power that held her captive.',
  }),
  nov('hero-king', 'True Hero', '英雄之王', 'ultimate_skill', ['masayuki-honjo'], {
    it: "Evoluzione di Chosen One: dona fortuna e protezione a chi crede in Masayuki e richiama gli eroi del passato nel pieno delle forze.",
    en: 'The evolution of Chosen One: it grants luck and protection to those who believe in Masayuki and calls back the heroes of the past at the height of their strength.',
  }, {
    it: "Si risveglia nel labirinto mentre gli angeli tentano di ucciderlo, quando Velgrynd lo ritrova. A Ingrassia chiama in campo l'antico Ludora, che respinge Feldway, e per qualche istante tornano anche Damrada e Granville.",
    en: 'It awakens in the labyrinth while the angels are trying to kill him, when Velgrynd finds him again. In Ingrassia it calls onto the field the Ludora of old, who drives Feldway back, and for a few moments Damrada and Granville return as well.',
  }),

  /* ============================ IMPERO, ANGELI E INSECTOR ============================ */
  nov('michael-lord-of-justice', 'Michael, Lord of Justice', '正義之王', 'ultimate_skill', ['michael', 'ludora', 'feldway'], {
    it: "L'abilità che Veldanava tenne per sé e poi affidò a Ludora. Piega chi possiede un potere angelico, evoca un esercito di angeli e protegge il suo signore con una difesa assoluta, alimentata dalla devozione dei seguaci.",
    en: 'The skill Veldanava kept for himself and later entrusted to Ludora. It bends anyone who holds an angelic power, summons an army of angels and shields its master with an absolute defence fed by the devotion of followers.',
  }, {
    it: "Con il tempo sviluppa una volontà propria, quella di Michael, che consuma Ludora e ne prende il corpo per far tornare Veldanava. La difesa però svanisce se nessuno gli è davvero leale: lo scopre Obela quando si ribella e riesce a ferirlo.",
    en: 'Over time it develops a will of its own, that of Michael, which wears Ludora down and takes his body in order to bring Veldanava back. Yet the defence vanishes if no one is truly loyal to him: Obela finds this out when she rebels and manages to wound him.',
  }),
  nov('sandalphon', 'Sandalphon', '断罪之王', 'ultimate_skill', ['kondo', 'carrera'], {
    it: "Abilità angelica legata alla guerra, che Kondo usa attraverso la sua pistola: i suoi proiettili possono distruggere quasi ogni cosa o piegare la volontà di chi colpiscono.",
    en: 'An angelic skill tied to war, which Kondo uses through his pistol: his bullets can destroy almost anything or bend the will of those they hit.',
  }, {
    it: "È un colpo sparato da Kondo a fermare Veldora e a consegnarlo a Ludora. Sconfitto, l'ufficiale la affida a Carrera insieme alla promessa che non ha potuto mantenere.",
    en: 'It is a shot fired by Kondo that stops Veldora and hands the dragon over to Ludora. Defeated, the officer entrusts it to Carrera together with the promise he could not keep.',
  }),
  nov('belphegor', 'Belphegor', '怠惰之王', 'ultimate_skill', ['dino'], {
    it: "Evoluzione dell'abilità Sloth di Dino, che cresce quanto più il suo padrone resta inattivo. Trascina gli avversari in un sonno da cui non ci si risveglia.",
    en: "The evolution of Dino's skill Sloth, which grows the longer its owner stays idle. It drags opponents into a sleep from which there is no waking.",
  }, {
    it: "Dino la crea grazie ad Astarte, l'altra sua abilità suprema, capace di far evolvere quelle che possiede. La scatena nel labirinto contro Beretta e Apito, ma Zegion lo batte comunque. Più tardi proprio quei due poteri lo aiutano a sottrarsi a Feldway.",
    en: 'Dino creates it through Astarte, his other ultimate skill, able to evolve the ones he owns. He unleashes it in the labyrinth against Beretta and Apito, but Zegion beats him all the same. Later those very powers help him slip away from Feldway.',
  }),
  nov('azhi-dahaka', 'Azhi Dahaka', '邪龍之王', 'ultimate_skill', ['vega'], {
    it: "Evoluzione della voracità di Vega: gli fa assorbire la forza di ciò che divora e generare dai resti mostruosi draghi deformi.",
    en: "The evolution of Vega's voracity: it makes him absorb the strength of whatever he devours and spawn misshapen dragons from the remains.",
  }, {
    it: "Nasce quando Vega inghiotte perfino un serafino. A Ingrassia trasforma così Reiner e i suoi uomini, nel labirinto si insinua nelle pareti stesse, ma non impara mai a usarla fino in fondo.",
    en: 'It is born when Vega swallows even a seraph. In Ingrassia he transforms Reiner and his men in this way, and in the labyrinth he seeps into the very walls, but he never learns to use it to the full.',
  }),
  nov('sephirot', 'Sephirot', '生命之王', 'ultimate_skill', ['zeranus'], {
    it: "Permette a Zeranus di nutrirsi del sapere, della forza e dell'esperienza accumulati dagli insector che ha generato.",
    en: 'It lets Zeranus feed on the knowledge, strength and experience gathered by the insectors he has begotten.',
  }, {
    it: "Per lui i figli sono un raccolto: quando Carrera abbatte Zeth e Piriod, la loro energia torna al re, che ne esce più forte. Nemmeno questo gli basta, però, contro Zegion.",
    en: 'To him his children are a harvest: when Carrera destroys Zeth and Piriod, their energy returns to the king, who comes out of it stronger. Yet not even this is enough against Zegion.',
  }),
  nov('agni', 'Agni', '火焔之王', 'ultimate_skill', ['jahil'], {
    it: "Potere di fuoco che Jahil ricava da Raguel, l'abilità tolta a Velgrynd e concessa a lui da Michael.",
    en: 'A power of fire that Jahil derives from Raguel, the skill taken from Velgrynd and granted to him by Michael.',
  }, {
    it: "Con esso devasta la reggia di Leon a El Dorado e si abbatte su Yuuki e sui pagliacci. A Thalion le fiamme si spengono davanti a Benimaru, che del calore è più padrone di lui.",
    en: 'With it he lays waste to Leon\'s palace in El Dorado and falls upon Yuuki and the harlequins. In Thalion the flames die out before Benimaru, who is more a master of heat than he is.',
  }),

  /* ============================ MAGIE DEI PRIMORDIALI ============================ */
  nov('death-streak', 'Death Streak', '死の祝福', 'magic', ['testarossa'], {
    it: "Magia nucleare di Testarossa, che riscrive a forza la materia dei corpi viventi e ne distrugge anche l'anima.",
    en: 'A nuclear magic of Testarossa\'s that forcibly rewrites the matter of living bodies and destroys their souls as well.',
  }, {
    it: "Richiede una precisione che pochi possiedono. Al fronte di Dwargon la Primordiale del Bianco cancella così i reparti scelti dell'Impero, compresi gli ufficiali che credevano di poterle sfuggire.",
    en: 'It demands a precision that few possess. At the Dwargon front the Primordial of White wipes out the Empire\'s elite units with it, including officers who thought they could escape her.',
  }),
  nov('nuclear-flame', 'Nuclear Flame', '破滅の炎', 'magic', ['ultima'], {
    it: "Magia nucleare di Ultima: un'esplosione di calore che fa evaporare tutto ciò che investe.",
    en: 'A nuclear magic of Ultima\'s: an explosion of heat that vaporises everything it engulfs.',
  }, {
    it: "Durante l'invasione imperiale Ultima si presenta sull'ammiraglia della flotta volante che attacca le truppe di Gabiru, ottiene le informazioni che cercava e poi, volata via, ammira da lontano l'esplosione con cui la sua magia la distrugge.",
    en: 'During the imperial invasion Ultima appears on the flagship of the airship fleet attacking Gabiru\'s troops, gets the information she was after and then, once in the air, admires from afar the explosion with which her magic destroys it.',
  }),
  nov('gravity-collapse', 'Gravity Collapse', '重力崩壊', 'magic', ['carrera'], {
    it: "Magia nucleare di Carrera, che concentra la gravità in un punto fino a formare un buco nero in miniatura.",
    en: 'A nuclear magic of Carrera\'s, which concentrates gravity in one spot until it forms a miniature black hole.',
  }, {
    it: "Fra i demoni al seguito di Rimuru Carrera è quella con più potere magico, e prima di servirlo lo sprecava in provocazioni: scagliava incantesimi del genere sulle terre di Leon per puro divertimento.",
    en: 'Among the demons who follow Rimuru, Carrera has the most magical power, and before entering the slime\'s service she wasted it on provocations: she would hurl spells of this kind at Leon\'s lands just for fun.',
  }),
];
