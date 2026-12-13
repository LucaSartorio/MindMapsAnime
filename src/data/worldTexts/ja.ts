import type { WorldTexts } from './types';

/**
 * Testi in giapponese del registro mondi (`title`, `subtitle`, `description`), per `slug` del mondo.
 * IT/EN restano in `src/data/worlds.ts`; questo file arriva nel bundle client solo col chunk della lingua
 * (`ensureLocaleResources`), mentre Node/SSR/script lo applicano subito (`./eager.ts`).
 */
export const worldTextsJa: WorldTexts = {
  naruto: {
    title: 'NARUTO -ナルト-',
    subtitle: '五大国 · 忍の世界',
    description: '五大国、五大忍村、そして最も象徴的な忍たちの歩みを探索しよう。波の国での任務から第四次忍界大戦まで。',
  },
  hunterxhunter: {
    title: 'HUNTER×HUNTER',
    subtitle: 'ハンターたちの世界',
    description: 'ゴン、キルア、そしてハンターたちの世界。キャラクター、念能力、勢力、物語の章、そして「知られている世界」の地図——大陸、国、ミョビウス湖、そして暗黒大陸。',
  },
  onepiece: {
    title: 'ONE PIECE',
    subtitle: 'グランドライン · 大海賊時代',
    description: 'ルフィと麦わらの一味の世界。イーストブルーからワノ国まで、四つの海の島々、楽園、新世界、そしてひとつなぎの大秘宝へ続く航路を旅しよう。',
  },
  dragonball: {
    title: 'ドラゴンボール',
    subtitle: 'ドラゴンボール · 武術',
    description: '悟空の世界。七つのドラゴンボール探しから天下一武道会、フリーザ・セル・魔人ブウとの戦い、そして『ドラゴンボール超』の力の大会まで。',
  },
  attackontitan: {
    title: '進撃の巨人',
    subtitle: '壁と巨人',
    description: '『進撃の巨人』の世界を7枚のオリジナル地図で再構成：マーレ、中東連合、ヒィズルのある逆さまの地球、パラディ島、12の城壁都市を備えた縮尺通りの三重の壁、シガンシナ区、トロスト区、レベリオ、そして「道」。エレン、ミカサ、アルミンと調査兵団、九つの巨人とその継承者、マーレの戦士、アッカーマン家と王家——ウォール・マリア陥落から地鳴らしまで。',
  },
  bleach: {
    title: 'BLEACH',
    subtitle: '尸魂界 · 死神',
    description: '『BLEACH』の三界をオリジナル地図で再構成：空座町と現世、瀞霊廷と流魂街320地区からなる尸魂界、虚圏と虚夜宮、断界、霊王宮、そして地獄。死神代行・黒崎一護、全ての斬魄刀・始解・卍解を擁する護廷十三隊、藍染の十刃、見えざる帝国の滅却師、そして千年血戦篇まで。',
  },
  fullmetalalchemist: {
    title: '鋼の錬金術師',
    subtitle: 'アメストリス · 等価交換',
    description: 'オリジナル地図で再構成したアメストリス：セントラル、リゼンブール、イシュヴァール、ダブリス、ブリッグズ要塞を擁する五つの地方、近隣諸国、そしてシンへ続くクセルクセスの砂漠。エドワードとアルフォンス・エルリック、賢者の石の探求、軍と国家錬金術師、ホムンクルスたち——イシュヴァールの戦いから最終決戦まで。映画『The Sacred Star of Milos』も収録。',
  },
  frieren: {
    title: '葬送のフリーレン',
    subtitle: '旅の終わりの、その先へ',
    description: 'アウレオーレを目指すフリーレンの長い旅が近日公開。北の大地、勇者一行が通った街や村、魔族、そして一級魔法使い試験。',
  },
  toriko: {
    title: 'トリコ',
    subtitle: 'グルメ界 · 美食屋',
    description: 'グルメ時代が近日公開。人間界とグルメ界、伝説の食材、四天王、そしてGODの探索。',
  },
  fairytail: {
    title: 'FAIRY TAIL',
    subtitle: 'フィオーレ · 魔導士ギルド',
    description: 'イシュガル大陸が近日公開。マグノリアと妖精の尻尾ギルドを擁するフィオーレ王国、大魔闘演武、エドラス、そしてアルバレス。',
  },
  jujutsukaisen: {
    title: '呪術廻戦',
    subtitle: '呪術師と呪霊',
    description: '呪術師たちの日本を6枚のオリジナル地図で再構成：死滅回游の10の結界（コロニー）を示した日本列島、東京、帳の下りた渋谷、東京都立呪術高等専門学校、京都、仙台。虎杖・伏黒・釘崎と五条、五条家・禪院家・加茂家、特級呪霊、羂索と宿儺——平安時代と五条・夏油の過去から、渋谷事変、死滅回游、新宿決戦まで。',
  },
  demonslayer: {
    title: '鬼滅の刃',
    subtitle: '鬼滅の刃 · 大正時代',
    description: '大正時代の日本が近日公開。狭霧山と最終選別、遊郭、刀鍛冶の里、鬼殺隊、そして十二鬼月・上弦。',
  },
  blackclover: {
    title: 'ブラッククローバー',
    subtitle: 'クローバー王国 · 魔法騎士団',
    description: '四つのスートの大陸——アスタとユノのクローバー王国、軍事国家ダイヤモンド、中立地帯の向こうにある三魔眼のスペード、精霊の国ハート。魔導書とその塔、九つの魔法騎士団と黒の暴牛、白夜の魔眼とエルフたち、三魔眼、そして冥界の扉の向こうの悪魔たち。',
  },
  sololeveling: {
    title: '俺だけレベルアップな件',
    subtitle: 'ハンター、ゲート、ダンジョン',
    description: '『俺だけレベルアップな件』の地球をオリジナル地図で再構成：国家権力級ハンターの国々、ソウルと済州島のある韓国、そして二重ダンジョンから悪魔城までのダンジョンと異世界の物語マップ。システムに唯一のプレイヤーとして選ばれた最弱のハンター、ソン・ジヌ、ギルドとハンター協会、影の軍団、君主たちと支配者たち——ウェブトゥーンと外伝の22のアーク。',
  },
  tensura: {
    title: "転生したらスライムだった件",
    subtitle: "テンペスト · ジュラの大森林",
    description: "リムルの世界が近日公開。ジュラの大森林、魔物の国テンペスト、魔王たち、そして周辺の人間の国々。",
  },
  mushokutensei: {
    title: "無職転生 ～異世界行ったら本気だす～",
    subtitle: "ルーデウス・グレイラットの旅",
    description: "ルーデウスの世界が近日公開。アスラ王国、魔大陸、ミリス、大森林、そしてフィットア領転移事件。",
  },
  rezero: {
    title: "Re:ゼロから始める異世界生活",
    subtitle: "Re:ゼロから始める異世界生活",
    description: "ナツキ・スバルの世界が近日公開。ルグニカ王国と王選、聖域、水門都市プリステラ、そして魔女教。",
  },
  swordartonline: {
    title: "ソードアート・オンライン",
    subtitle: "アインクラッド · 仮想世界",
    description: "キリトの仮想世界が近日公開。アインクラッドの百層、アルヴヘイム、ガンゲイル・オンライン、そしてアンダーワールド。",
  },
  sevendeadlysins: {
    title: "七つの大罪",
    subtitle: "ブリタニア · リオネス王国",
    description: "七つの大罪のブリタニアが近日公開。リオネス王国、聖騎士、十戒、そして種族間の聖戦。",
  },
  myheroacademia: {
    title: "僕のヒーローアカデミア",
    subtitle: "個性 · プロヒーロー",
    description: "個性社会が近日公開。雄英高校、プロヒーロー、敵連合、そしてオール・フォー・ワンとの戦い。",
  },
  onepunchman: {
    title: "ワンパンマン",
    subtitle: "ヒーロー協会 · Z市",
    description: "サイタマの世界が近日公開。A市からZ市までの街、ヒーロー協会とその階級、怪人、そして怪人協会。",
  },
  madeinabyss: {
    title: "メイドインアビス",
    subtitle: "オース · アビスの層",
    description: "リコとレグの冒険が近日公開。オースの街、アビスの各層、上昇負荷、そして白笛たち。",
  },
  shangrilafrontier: {
    title: "シャングリラ・フロンティア",
    subtitle: "フルダイブVRゲーム",
    description: "サンラクのゲーム世界が近日公開。シャングリラ・フロンティアの各地域、ユニークモンスター、伝説のクエスト、そしてプレイヤーのクラン。",
  },
  chainsawman: {
    title: "チェンソーマン",
    subtitle: "公安 · デビルハンター",
    description: "デンジの世界が近日公開。公安のデビルハンター、悪魔とその契約、そして激闘の舞台。",
  },
  berserk: {
    title: "ベルセルク",
    subtitle: "ミッドランド · 剣の時代",
    description: "ガッツの世界が近日公開。ミッドランド王国、鷹の団、クシャーン帝国、ゴッド・ハンド、そしてエルフヘルムへの旅。",
  },
  magi: {
    title: "マギ",
    subtitle: "ダンジョン · ジン",
    description: "アラジンの世界が近日公開。ダンジョンとジン、バルバッド、シンドリア、煌帝国、そしてマグノシュタット。",
  },
  jojo: {
    title: "ジョジョの奇妙な冒険",
    subtitle: "スタンド · ジョースターの血統",
    description: "ジョースター家の物語が近日公開。波紋、スタンド、エジプトへの旅、杜王町、そしてネアポリス。",
  },
  shieldhero: {
    title: "盾の勇者の成り上がり",
    subtitle: "メルロマルク · 四聖勇者",
    description: "尚文の世界が近日公開。メルロマルク王国、四聖勇者、災厄の波、そしてフォーブレイ。",
  },
  fireforce: {
    title: "炎炎ノ消防隊",
    subtitle: "東京 · 特殊消防隊",
    description: "森羅の東京が近日公開。特殊消防隊、焰ビト、各世代の能力者、そして人体発火現象の謎。",
  },
  vinlandsaga: {
    title: "ヴィンランド・サガ",
    subtitle: "アイスランド · イングランド · ヴィンランド",
    description: "トルフィンの旅が近日公開。アイスランド、クヌートのイングランド、デンマークのケティルの農場、そしてヴィンランドへの航路。",
  },
  overlord: {
    title: "オーバーロード",
    subtitle: "ナザリック · 新世界",
    description: "アインズ・ウール・ゴウンの新世界が近日公開。ナザリック地下大墳墓、リ・エスティーゼ王国、バハルス帝国、そしてスレイン法国。",
  },
  drstone: {
    title: "Dr.STONE",
    subtitle: "科学王国",
    description: "千空の石化した世界が近日公開。石神村、司の武力の帝国、宝島、そして文明の復活。",
  },
  gachiakuta: {
    title: "ガチアクタ",
    subtitle: "奈落 · 掃除屋",
    description: "ルドの世界が近日公開。空に浮かぶ街、ゴミと罪人が落とされる奈落、掃除屋、そして人器を操るギバーたち。",
  },
};
