import type { Span } from './align';

/**
 * Pronunciation fixes of the VOICE only: espeak reads romaji as if it were English ("Sasuke" → sˈæsuːk,
 * "Kazekage" → kˈeɪzkɪdʒ). The names below get phonemes built from their Japanese syllables instead.
 * Script, subtitles and datasets keep their spelling; nothing here changes what is said, only how.
 *
 * To fix a name, add it to the list; an apostrophe goes before the stressed syllable when it is not the
 * last but one. Bump PRONUNCIATION_VERSION: it is part of the audio cache key.
 */
export const PRONUNCIATION_VERSION = 1;

const NAMES = `
  Abarai Aikawa Aizen Akainu Akatsuki Amagai Amanai Amegakure Aokiji Arisawa Asauchi Ayasegawa Azumabito Bankai Boruto Byakuya
  Choso Chunin Chūnin Dangai Danzo 'Deidara Dogenzaka Dokugamine Eishu Fukasaku Fukutoshin Funato Fushiguro Gaara Gamabunta Ganju
  Gatonden Genryūsai Geto Ginjō Gojo Gotei Goto Gyūki Hachigen Hachinosu Hagoromo Haku Hakutōmon Hanami Hanzo Hanzō Haruno Hashirama
  Hatake Hazama Hebi Hidan Hikifune Hinamori Hinata Hirako Hisagi Hisoka Hitsugaya Hiyori Hokage Hokutan Hoshigaki Hozuki Hyuga Hyōsube
  Hyūga Hōgyoku Hōōden Ichibē 'Ichigo 'Ichika Ichimaru I'kkaku Imu Inoue Inuzuri 'Ishida 'Isshin Itachi Itadori Iwa Iwagakure 'Izumi 'Izuru
  Jaya Jinbe Jiraiya Jugo Jujutsu Junrinan Jūshirō 'Kabuto Kage 'Kaguya Kaido Kaien Kaisen Kakashi 'Kakuzu Kamo 'Kaname Kannabi Kanonji
  Karakura Karakuri 'Kasumi Kawasaki Kazekage Kazui Kechizu 'Kenjaku Kenpachi Kensei Kira Kirigakure Kirinden 'Kirinji Kisame Kisuke Kiyomi
  'Kizaru Komamura Konan 'Konoha Konohagakure Konsō Kozuki 'Kuchiki Kuja Kuma Kumadori Kumo Kumogakure Kuna 'Kurama Kurapika Kuroi Kurosaki
  Kurotsuchi Kusajishi 'Kushina Kuzan Kyoto Kyōraku Kūgo Kūkaku Machi 'Madara Madarame Mahito Maki Mangekyō 'Masaki Mashiro Matsumoto
  'Mayuri Mechamaru 'Megumi Mifune Mikasa Minato Misato Mitsuki Miwa Momochi Momonosuke Muguruma Muken Myoboku Myōboku Nagato Namakura
  Nami Namikaze Nanao Naoya Nara Naruto Neji Nemu Netero Nimaiya Nobunaga Noritoshi 'Obito Oden Ohara Okinawa Okkotsu Oni Onigashima
  Onoki Orihime Orochimaru Otogakure Otohime Otsutsuki Pakunoda Paozu Ponzu 'Rangiku 'Rasengan Rasenshuriken Reisai Renji Retsu Riko
  'Riruka Roshi 'Rukia Rusukaina Ryomen Ryudo Ryugu Ryuma Ryuya Ryuzen Ryūchi Ryūken Rōjūrō Sabo Sajin 'Sakura Sakurajima Sanji Sannin
  'Sarada Sarasa Sarugaki Sasaki 'Sasori Sasuke 'Satoru Seireitei Sendai Senju Senjumaru Senzaikyū Shiba Shibuya Shiganshina Shigekuni
  Shihōin Shikamaru Shikkotsu Shima Shimura Shinji Shinjuku 'Shinobi Shinokuni Shirahoshi Shisui 'Shukaku Shunsui Shutara Shūhei 'Shūkurō
  Shūsuke Sugisawa 'Suguru Suigetsu Sukehiro 'Sukuna Suna Sunagakure Sōken Sōkyoku Sōsuke Taka Takigakure Tanzaku Tashigi 'Tatsuki
  Tazuna Tenjirō Tenkaichi Terumi Tessai Tetsuzaemon Tobi Tobirama Todo Toji Toki Tonpa Tsukabishi Tsukishima Tsunade Tōsen Tōshirō
  Uchiha Udo Ukitake Unohana Urahara Uraume Uryū Ushōda Uzumaki Uzushiogakure Wano 'Yachiru Yadōmaru Yaga 'Yahiko Yajirobe 'Yakushi
  Yamamoto 'Yamato Yami Yasohachi Yasutora Yoruichi Yugakure Yuji 'Yukio 'Yumichika Yuno Yuta Zabimaru 'Zabuza 'Zangetsu Zanpakutō Zaraki
  Zetsu Zou Ōetsu Ōmaeda Ōtoribashi
`;

const VOWELS: [string, string][] = [
  ['ai', 'aɪ'], ['ei', 'eɪ'], ['ē', 'eɪ'], ['ou', 'oʊ'], ['oo', 'oʊ'], ['ō', 'oʊ'], ['uu', 'uː'], ['ū', 'uː'], ['ii', 'iː'], ['ī', 'iː'], ['aa', 'ɑː'], ['ā', 'ɑː'],
  ['a', 'ɑː'], ['i', 'i'], ['u', 'uː'], ['e', 'ɛ'], ['o', 'oʊ'],
];
const ONSETS: [string, string][] = [
  ['sh', 'ʃ'], ['ch', 'tʃ'], ['ts', 'ts'], ['ky', 'kj'], ['gy', 'ɡj'], ['ny', 'nj'], ['hy', 'hj'], ['by', 'bj'], ['py', 'pj'], ['my', 'mj'], ['ry', 'ɹj'],
  ['j', 'dʒ'], ['g', 'ɡ'], ['r', 'ɹ'], ['y', 'j'],
];

/** Romaji (one apostrophe allowed: the next syllable is stressed) → phonemes of the approved voice. */
export function romajiPhonemes(name: string): string {
  const text = name.normalize('NFC').toLowerCase();
  const syllables: { onset: string; vowel: string; coda: string; stressed: boolean }[] = [];
  let i = 0;
  let stressed = false;
  const take = (table: [string, string][]) => {
    const hit = table.find(([from]) => text.startsWith(from, i));
    if (hit) i += hit[0].length;
    return hit?.[1];
  };
  const isVowel = (c: string | undefined) => c !== undefined && /[aiueoāīūēō]/.test(c);
  while (i < text.length) {
    if (text[i] === "'") {
      stressed = true;
      i++;
      continue;
    }
    // First half of a double consonant, then the final or pre-consonant "n".
    if (!isVowel(text[i]) && (text[i] === text[i + 1] || text.startsWith('tch', i))) {
      i++;
      continue;
    }
    if (syllables.length && !isVowel(text[i]) && !isVowel(text[i + 1]) && text[i] === 'n' && text[i + 1] !== 'y') {
      syllables[syllables.length - 1].coda = /[kg]/.test(text[i + 1] ?? '') ? 'ŋ' : 'n';
      i++;
      continue;
    }
    const onset = isVowel(text[i]) ? '' : take(ONSETS) ?? text[i++];
    const vowel = take(VOWELS);
    if (!vowel) throw new Error(`"${name}" is not romaji`);
    syllables.push({ onset, vowel, coda: '', stressed });
    stressed = false;
  }
  const last = syllables[syllables.length - 1];
  if (last.vowel === 'ɛ' && !last.coda) last.vowel = 'eɪ';
  // "-suke": the u is not heard.
  const before = syllables[syllables.length - 2];
  if (syllables.length > 2 && last.onset === 'k' && last.vowel === 'eɪ' && before.onset === 's' && before.vowel === 'uː') {
    syllables.splice(-2, 1);
    last.onset = 'sk';
  }
  if (!syllables.some((s) => s.stressed)) syllables[Math.max(0, syllables.length - 2)].stressed = true;
  return syllables.map((s) => `${s.onset}${s.stressed ? 'ˈ' : ''}${s.stressed && s.vowel === 'i' ? 'iː' : s.vowel}${s.coda}`).join('');
}

const LEXICON = new Map(NAMES.split(/\s+/).filter(Boolean).map((n) => [n.replace("'", '').normalize('NFC'), romajiPhonemes(n)]));

/** Phonemes of a word of the list, also in the possessive and next to punctuation; null = leave it to espeak. */
export function pronounce(word: string): string | null {
  const [, name, possessive] = /^[^\p{L}]*([\p{L}\p{M}]+?)('s)?[^\p{L}]*$/u.exec(word.normalize('NFC')) ?? [];
  const phonemes = name ? LEXICON.get(name) : undefined;
  return phonemes ? phonemes + (possessive ? 'z' : '') : null;
}

export type SpokenLine = { phonemes: string; words: Span[] };

/** Applies the list to a line already split into words; spans follow the new phonemes. */
export function applyPronunciation(line: string, words: string[], spans: Span[]): SpokenLine {
  const phones = [...line];
  const out: string[] = [];
  const moved: Span[] = [];
  let at = 0;
  spans.forEach((span, i) => {
    out.push(...phones.slice(at, span.start));
    const start = out.length;
    out.push(...(pronounce(words[i]) ?? phones.slice(span.start, span.end).join('')));
    moved.push({ start, end: out.length });
    at = span.end;
    // An initial ("Monkey D. Luffy") is not the end of a sentence: no pause after it.
    if (i < words.length - 1 && /^\p{Lu}\.$/u.test(words[i]) && phones[at] === '.') at++;
  });
  out.push(...phones.slice(at));
  return { phonemes: out.join(''), words: moved };
}
