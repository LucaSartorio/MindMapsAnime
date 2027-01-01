import type { WorldTexts } from './types';

/**
 * Testi in spagnolo del registro mondi (`title`, `subtitle`, `description`), per `slug` del mondo.
 * IT/EN restano in `src/data/worlds.ts`; questo file arriva nel bundle client solo col chunk della lingua
 * (`ensureLocaleResources`), mentre Node/SSR/script lo applicano subito (`./eager.ts`).
 */
export const worldTextsEs: WorldTexts = {
  naruto: {
    title: 'Naruto',
    subtitle: 'Naciones Elementales · Mundo ninja',
    description: 'Explora las Naciones Elementales, las Cinco Aldeas Ocultas y los caminos de los ninjas más icónicos. Desde las misiones en el País de las Olas hasta la Cuarta Gran Guerra Ninja.',
  },
  hunterxhunter: {
    title: 'Hunter x Hunter',
    subtitle: 'Un mundo de Hunters',
    description: 'El mundo de Gon, Killua y los Hunters. Personajes, técnicas Nen, facciones, arcos narrativos y el mapa del Mundo Conocido: continentes, naciones, lago Mobius y el Continente Oscuro.',
  },
  onepiece: {
    title: 'One Piece',
    subtitle: 'Grand Line · La era de la piratería',
    description: 'El mundo de Luffy y la tripulación del Sombrero de Paja. Navega por Grand Line, desde East Blue hasta Wano, entre las islas de los cuatro mares, Paradise, el Nuevo Mundo y la ruta hacia el One Piece.',
  },
  dragonball: {
    title: 'Dragon Ball',
    subtitle: 'Bolas de Dragón · Artes marciales',
    description: 'El mundo de Goku: desde la búsqueda de las siete Bolas de Dragón hasta los torneos de artes marciales, de los combates contra Freezer, Cell y Bu hasta el Torneo de Poder de Dragon Ball Super.',
  },
  attackontitan: {
    title: 'Ataque a los Titanes',
    subtitle: 'Muros y Titanes',
    description: 'El mundo de Ataque a los Titanes reconstruido en siete mapas originales: la Tierra invertida con Marley, Oriente Medio y Hizuru, la isla de Paradis, los tres Muros a escala con sus doce distritos, Shiganshina, Trost, Liberio y los Caminos. Eren, Mikasa, Armin y el Cuerpo de Exploración, los Nueve Titanes y sus portadores, los Guerreros de Marley, los Ackerman y la familia real, desde la caída del Muro María hasta el Retumbar.',
  },
  bleach: {
    title: 'Bleach',
    subtitle: 'Sociedad de Almas · Segadores de almas',
    description: 'Los tres mundos de Bleach reconstruidos en un mapa original: Karakura y el Mundo de los Vivos, la Sociedad de Almas con el Seireitei y los 320 distritos del Rukongai, Hueco Mundo y Las Noches, el Dangai, el Reiōkyū y el Infierno. Ichigo, el Shinigami sustituto, el Gotei 13 con todas las Zanpakutō, Shikai y Bankai, los Espada de Aizen y los Quincy del Wandenreich, hasta la Guerra Sangrienta de los Mil Años.',
  },
  fullmetalalchemist: {
    title: 'Fullmetal Alchemist',
    subtitle: 'Amestris · Intercambio equivalente',
    description: "Amestris reconstruida en un mapa original: las cinco áreas con Central City, Resembool, Ishbal, Dublith y la fortaleza de Briggs, los países vecinos y el desierto de Xerxes hacia Xing. Edward y Alphonse Elric y la búsqueda de la Piedra Filosofal, el ejército y los Alquimistas Estatales, los homúnculos y Padre, de la guerra de Ishbal al Día Prometido, además de la película La estrella sagrada de Milos.",
  },
  frieren: {
    title: 'Frieren',
    subtitle: 'Más allá del final del viaje',
    description: 'El largo camino de Frieren hacia Aureole está en camino: las tierras del Norte, las ciudades y aldeas que atravesó el grupo del Héroe, los demonios y el examen de Maga de Primera Clase.',
  },
  toriko: {
    title: 'Toriko',
    subtitle: 'Gourmet World · Cazadores gourmet',
    description: 'La era Gourmet está en camino: el Mundo Humano y el Gourmet World, los ingredientes legendarios, los Cuatro Reyes Celestiales y la caza del GOD.',
  },
  fairytail: {
    title: 'Fairy Tail',
    subtitle: 'Fiore · Gremios de magos',
    description: 'El continente de Ishgar está en camino: el reino de Fiore con Magnolia y el gremio de Fairy Tail, los Grandes Juegos Mágicos, Edolas y Alvarez.',
  },
  jujutsukaisen: {
    title: 'Jujutsu Kaisen',
    subtitle: 'Hechiceros y Espíritus Malditos',
    description: 'El Japón de los hechiceros reconstruido en seis mapas originales: el archipiélago con las diez colonias del Culling Game, Tokio, Shibuya bajo el Velo, el instituto de artes ocultas de Tokio, Kioto y Sendai. Yuji, Megumi, Nobara y Gojo, los clanes Gojo, Zen’in y Kamo, las maldiciones de desastre, Kenjaku y Sukuna, desde la era Heian y el pasado de Gojo y Geto hasta el incidente de Shibuya, el Culling Game y el enfrentamiento de Shinjuku.',
  },
  demonslayer: {
    title: 'Guardianes de la Noche',
    subtitle: 'Kimetsu no Yaiba · Era Taishō',
    description: 'El Japón de la era Taishō está en camino: el monte Sagiri y la Selección Final, el Barrio del Placer, la Aldea de los Herreros, el Cuerpo de Cazadores de Demonios y las Lunas Superiores.',
  },
  blackclover: {
    title: 'Black Clover',
    subtitle: 'Reino del Trébol · Caballeros Mágicos',
    description: 'El continente de los cuatro palos: el Reino del Trébol de Asta y Yuno, el militarista Diamante, Picas de la Tríada Oscura más allá de la zona neutral, Corazón y sus espíritus. Los grimorios y su Torre, las nueve órdenes de Caballeros Mágicos y los Toros Negros, el Ojo de la Noche Blanca y los elfos, la Tríada Oscura y los demonios más allá de la puerta del Inframundo.',
  },
  sololeveling: {
    title: 'Solo Leveling',
    subtitle: 'Cazadores, portales y mazmorras',
    description: 'La Tierra de Solo Leveling reconstruida en mapas originales: los países de los cazadores de nivel nacional, Corea del Sur con Seúl y la isla de Jeju, y un mapa narrativo de las mazmorras y otros mundos, de la Mazmorra Doble al Castillo del Demonio. Sung Jinwoo, el cazador más débil al que el Sistema elige como único Jugador, los gremios y la Asociación de Cazadores, el Ejército de las Sombras, los Monarcas y los Gobernantes: los 22 arcos del webtoon y su historia paralela, de la Mazmorra Doble a la guerra de los Monarcas.',
  },
  tensura: {
    title: "Aquella vez que me convertí en slime",
    subtitle: "Tempest · Gran Bosque de Jura",
    description: "El mundo de Aquella vez que me convertí en slime reconstruido en mapas originales: el Mundo Central, el Gran Bosque de Jura y la Ciudad de Rimuru, capital de la nación de monstruos de Tempest. Rimuru, el oficinista reencarnado en slime, el dragón Veldora, Milim y los demás reyes demonio, la Santa Iglesia Occidental, el Consejo del Oeste y el Imperio del Este: 13 arcos del manga y de la novela ligera, de la cueva del dragón sellado a la guerra entre ángeles y demonios.",
  },
  mushokutensei: {
    title: "Mushoku Tensei",
    subtitle: "El viaje de Rudeus Greyrat",
    description: "El mundo de Rudeus está en camino: el Reino de Asura, el Continente Demonio, Millis, el Gran Bosque y el Incidente de Teletransporte de Fittoa.",
  },
  rezero: {
    title: "Re:Zero",
    subtitle: "Empezar de cero en otro mundo",
    description: "El mundo de Subaru Natsuki está en camino: el Reino de Lugunica y la Selección Real, el Santuario, la ciudad acuática de Priestella y el Culto de la Bruja.",
  },
  swordartonline: {
    title: "Sword Art Online",
    subtitle: "Aincrad · Mundos virtuales",
    description: "Los mundos virtuales de Kirito están en camino: los cien pisos de Aincrad, Alfheim, Gun Gale Online y el Underworld.",
  },
  sevendeadlysins: {
    title: "The Seven Deadly Sins",
    subtitle: "Britannia · Reino de Liones",
    description: "La Britannia de los Siete Pecados Capitales está en camino: el Reino de Liones, los Caballeros Sagrados, los Diez Mandamientos y la guerra entre los clanes.",
  },
  myheroacademia: {
    title: "My Hero Academia",
    subtitle: "Dones · Héroes profesionales",
    description: "La sociedad de los Dones está en camino: la Academia U.A., los héroes profesionales, la Liga de Villanos y el enfrentamiento con All For One.",
  },
  onepunchman: {
    title: "One Punch Man",
    subtitle: "Asociación de Héroes · Ciudad Z",
    description: "El mundo de Saitama está en camino: las ciudades de la A a la Z, la Asociación de Héroes y sus clases, los monstruos y la Asociación de Monstruos.",
  },
  madeinabyss: {
    title: "Made in Abyss",
    subtitle: "Orth · Las capas del Abismo",
    description: "El descenso de Riko y Reg está en camino: la ciudad de Orth, las capas del Abismo, su maldición y los Silbatos Blancos.",
  },
  shangrilafrontier: {
    title: "Shangri-La Frontier",
    subtitle: "El juego de realidad virtual",
    description: "El mundo de juego de Sunraku está en camino: las regiones de Shangri-La Frontier, los Monstruos Únicos, las misiones legendarias y los clanes de jugadores.",
  },
  chainsawman: {
    title: "Chainsaw Man",
    subtitle: "Seguridad Pública · Cazadores de Demonios",
    description: "El mundo de Denji está en camino: los Cazadores de Demonios de Seguridad Pública, los demonios y sus contratos, los escenarios de las batallas más feroces.",
  },
  berserk: {
    title: "Berserk",
    subtitle: "Midland · La era de la espada",
    description: "El mundo de Guts está en camino: el Reino de Midland, la Banda del Halcón, el Imperio Kushan, la Mano de Dios y el viaje a Elfhelm.",
  },
  magi: {
    title: "Magi",
    subtitle: "Mazmorras · Djinn",
    description: "El mundo de Aladdin está en camino: las Mazmorras y sus Djinn, Balbadd, Sindria, el Imperio Kou y Magnostadt.",
  },
  jojo: {
    title: "JoJo’s Bizarre Adventure",
    subtitle: "Stands · El linaje Joestar",
    description: "La saga de los Joestar está en camino: el Hamon, los Stands, el viaje a Egipto, Morioh y Nápoles.",
  },
  shieldhero: {
    title: "The Rising of the Shield Hero",
    subtitle: "Melromarc · Los Cuatro Héroes Cardinales",
    description: "El mundo de Naofumi está en camino: el reino de Melromarc, los Cuatro Héroes Cardinales, las Olas de la Catástrofe y Faubrey.",
  },
  fireforce: {
    title: "Fire Force",
    subtitle: "Tokio · Compañías Especiales de Bomberos",
    description: "El Tokio de Shinra está en camino: las Compañías Especiales de Bomberos, los Infernales, las generaciones de piroquinéticos y el misterio de la combustión humana.",
  },
  vinlandsaga: {
    title: "Vinland Saga",
    subtitle: "Islandia · Inglaterra · Vinland",
    description: "El viaje de Thorfinn está en camino: Islandia, la Inglaterra de Canuto, la granja de Ketil en Dinamarca y la ruta hacia Vinland.",
  },
  overlord: {
    title: "Overlord",
    subtitle: "Nazarick · El Nuevo Mundo",
    description: "El Nuevo Mundo de Ainz Ooal Gown está en camino: la Gran Tumba de Nazarick, el Reino de Re-Estize, el Imperio Baharuth y la Teocracia de Slane.",
  },
  drstone: {
    title: "Dr. Stone",
    subtitle: "El Reino de la Ciencia",
    description: "El mundo petrificado de Senku está en camino: la Aldea Ishigami, el Imperio de la Fuerza de Tsukasa, la Isla del Tesoro y el renacer de la civilización.",
  },
  gachiakuta: {
    title: "Gachiakuta",
    subtitle: "El Abismo · Los Limpiadores",
    description: "El mundo de Rudo está en camino: la ciudad flotante, el Abismo donde se arrojan la basura y los condenados, los Limpiadores y los Givers con sus herramientas.",
  },
};
