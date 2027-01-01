import type { StoryArc } from '@/types';

/**
 * That Time I Got Reincarnated as a Slime · archi della parte finale (light novel, voll. 12-23; il
 * vol. 17 è una raccolta di racconti). I nomi seguono le saghe dell'AUTORE nella web novel (帝国侵攻編,
 * 竜魔激突編, 天魔大戦編): della web novel si usano solo i titoli, non la trama. I confini tra i volumi
 * sono una convenzione editoriale, quindi ogni arco è `needs_verification`.
 * Gli `eventIds` sono derivati dagli eventi in `index.ts`.
 */
const arc = (a: Omit<StoryArc, 'worldId' | 'canon' | 'canonStatus' | 'referenceStatus' | 'eventIds'>): Omit<StoryArc, 'eventIds'> => ({
  worldId: 'world-tensura',
  canon: 'novel',
  canonStatus: 'novel',
  referenceStatus: 'needs_verification',
  ...a,
});

const c = (...ids: string[]) => ids.map((id) => `char-tsr-${id}`);

export const tsrArcsNovel: Omit<StoryArc, 'eventIds'>[] = [
  arc({
    id: 'arc-tsr-empire-invasion',
    name: 'The Imperial Invasion',
    localizedName: { it: "L'invasione dell'Impero", en: 'The Imperial Invasion' },
    period: { it: 'Light novel, volumi 12-13', en: 'Light novel, volumes 12-13' },
    order: 11,
    description: {
      it: "L'Impero d'Oriente muove guerra a Tempest con un esercito immenso. Rimuru porta la capitale dentro il labirinto e vi attira il nemico.",
      en: 'The Eastern Empire goes to war against Tempest with an immense army. Rimuru moves the capital inside the labyrinth and draws the enemy into it.',
    },
    longDescription: {
      it: "Chloe ha visto un futuro in cui l'Impero uccide Rimuru e Tempest crolla, perciò la città si prepara. Mentre Yuuki trama nella corte imperiale e il mago Gadora passa dall'altra parte, oltre 900.000 soldati marciano sulla Foresta di Jura. Al fronte Testarossa e Ultima travolgono le avanguardie; nel labirinto i guardiani annientano chi vi entra. Il generale Caligulio cade davanti a Diablo e molti caduti vengono poi riportati in vita.",
      en: 'Chloe has seen a future in which the Empire kills Rimuru and Tempest collapses, so the city gets ready. While Yuuki schemes inside the imperial court and the mage Gadora changes sides, more than 900,000 soldiers march on the Forest of Jura. At the front Testarossa and Ultima crush the vanguard; in the labyrinth the guardians wipe out all who enter. General Caligulio falls before Diablo, and many of the dead are later brought back to life.',
    },
    characterIds: c('rimuru-tempest', 'chloe-aubert', 'gadora', 'ludora', 'velgrynd', 'kondo', 'caligulio', 'yuuki-kagurazaka', 'ramiris', 'testarossa', 'ultima', 'zegion', 'diablo'),
    tags: ['novel', 'eastern-empire'],
  }),
  arc({
    id: 'arc-tsr-clash-of-dragons-and-demons',
    name: 'Clash of Dragons and Demons',
    localizedName: { it: 'Lo scontro fra draghi e demoni', en: 'Clash of Dragons and Demons' },
    period: { it: 'Light novel, volumi 14-16', en: 'Light novel, volumes 14-16' },
    order: 12,
    description: {
      it: "Rimuru porta la guerra nella capitale imperiale, ma Veldora cade in mano nemica. Per liberarlo lo slime compie una nuova evoluzione.",
      en: 'Rimuru takes the war to the imperial capital, but Veldora falls into enemy hands. To free Veldora, the slime goes through a new evolution.',
    },
    longDescription: {
      it: "Decisa a chiudere il conflitto alla radice, Tempest scopre che le vere forze dell'Impero sono di tutt'altro livello: Velgrynd affronta il fratello e Veldora viene sottomesso. Rimuru ordina l'attacco senza quartiere e i suoi demoni evolvono. Liberato Veldora, emerge che l'imperatore Ludora è ormai dominato da Michael. La guerra si chiude con Masayuki sul trono imperiale e un'alleanza fra Tempest, Impero e Dwargon, mentre una minaccia più grande si profila.",
      en: "Set on ending the conflict at its root, Tempest finds that the Empire's true forces are on another level altogether: Velgrynd faces her brother, and Veldora is subjugated. Rimuru orders an all-out attack and the slime's demons evolve. Once Veldora is freed, it emerges that Emperor Ludora is now ruled by Michael. The war ends with Masayuki on the imperial throne and an alliance between Tempest, the Empire and Dwargon, while a greater threat looms.",
    },
    characterIds: c('rimuru-tempest', 'veldora-tempest', 'velgrynd', 'ludora', 'michael', 'feldway', 'kondo', 'carrera', 'diablo', 'yuuki-kagurazaka', 'masayuki-honjo', 'dino', 'zarario', 'pico', 'garasha', 'zegion'),
    tags: ['novel', 'eastern-empire', 'true-dragon'],
  }),
  arc({
    id: 'arc-tsr-tenma-war',
    name: 'The War of Angels and Demons',
    localizedName: { it: 'La guerra fra angeli e demoni', en: 'The War of Angels and Demons' },
    period: { it: 'Light novel, volumi 18-23', en: 'Light novel, volumes 18-23' },
    order: 13,
    description: {
      it: "Gli angeli di Michael e Feldway attaccano i re demoni. Caduti i loro capi, restano il risveglio di Ivalage e il ritorno di Veldanava.",
      en: 'The angels of Michael and Feldway attack the demon lords. Once their leaders falter, there remain the awakening of Ivalage and the return of Veldanava.',
    },
    longDescription: {
      it: "I re demoni si riuniscono a Walpurgis per fronteggiare l'esercito dei serafini, che ha dalla sua anche Velzard. La guerra si combatte su più fronti: Leon viene sottratto, Rimuru sconfigge Michael, gli insector di Zeranus si scontrano con Milim e lo slime finisce esiliato oltre lo spazio e il tempo. I compagni resistono fino al suo ritorno. Lo scontro finale vede Ivalage assorbire Veldanava e cadere per mano di Rimuru, che i re demoni proclamano loro signore.",
      en: 'The demon lords gather at Walpurgis to face the army of seraphim, which has even Velzard on its side. The war is fought on several fronts: Leon is taken, Rimuru defeats Michael, the insectors of Zeranus clash with Milim and the slime ends up exiled beyond space and time. Their companions hold out until Rimuru returns. The final battle sees Ivalage absorb Veldanava and fall to Rimuru, whom the demon lords proclaim their overlord.',
    },
    characterIds: c('rimuru-tempest', 'michael', 'feldway', 'velzard', 'guy-crimson', 'milim-nava', 'leon-cromwell', 'luminous-valentine', 'dagruel', 'veldora-tempest', 'obela', 'zarario', 'zeranus', 'zegion', 'vega', 'dino', 'masayuki-honjo', 'ivalage', 'veldanava', 'raine', 'misery'),
    tags: ['novel', 'tenma-war'],
  }),
];
