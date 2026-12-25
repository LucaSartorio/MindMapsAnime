/**
 * Copertine disegnate dei mondi in arrivo (nessun dataset, nessuna scheda): i protagonisti con il formato di
 * `scripts/art/looks.ts` e una scena con il formato di `art.ts`. Le legge solo il generatore (`scripts/art/render.ts`).
 * Quando un mondo diventa disponibile, i suoi aspetti passano in `src/data/<mondo>/looks.ts` e la riga qui sparisce.
 */
export const heroes: Record<string, string> = {
  frieren: `
frieren|white bangs+twin_tails|robe white/#e8c23a|female calm thin neutral|#4aa88a fair|pointy_ears earrings:red
fern|#6a4a9a hime+long|coat #2a2634/white|female calm thin neutral|violet fair|
stark|#b8302e spiky|coat #c83a34/#2a2430|male sharp thick neutral|amber light|scar_forehead`,
  toriko: `
toriko|#3a7ad8 messy|gi #e8722a/#2a3a5a|square sharp thick grin|brown tan|scars
komatsu|#2a2226 short|chef white|round round thick smile big|brown light|`,
  fairytail: `
natsu|#f08aa0 spiky|vest_open #26242e/#e8c23a|male sharp angry grin|olive light|scarf:white
lucy|blond bangs+side_ponytail|tank white/#3a6ac8|female big thin smile|brown fair|ribbon:#3a6ac8
gray|#23263a messy|coat white/#2a3a5a|male narrow thin smirk|#3a4a7a light|necklace scar_forehead`,
  demonslayer: `
tanjiro|#6a2430 messy|haori #2a8a6a/#1f2a2a|male round thick neutral|crimson light|burn hanafuda
nezuko|#1f1a22 parted_wavy|kimono #f0a0b0/#c83a3a|female big thin none|#f08ab0 fair|ribbon:#f0a0b0 muzzle
zenitsu|#f0c03a bangs+bob|haori #f0a83a/white|male round thick open|amber fair|
inosuke|#5a6a8a -|fur #4a5a7a|beast:boar|lightblue #7a7a8a|`,
  tensura: `
rimuru|#a8d0f0 bangs+long|coat #1f2230/white|female big thin smile|gold fair|fur_collar:#26242e
milim|#f08ac0 bangs+twin_tails|tank #26242e|female big thick grin|lightblue fair|
benimaru|#c8302e messy|kimono #26242e/white|male narrow thick smirk|crimson light|horns:#26242e`,
  mushokutensei: `
rudeus|#b88a5a side|robe #6a6a72/white|male round thin smile|#6a8a5a fair|mole_eye
roxy|#5a7ac8 bangs+twin_braids|robe white/#6a4a3a|female calm thin neutral|#5a8ae0 fair|witch_hat:#6a4a3a
eris|#c8302a curtain+long_wavy|breastplate #8a3a34/white|female sharp angry grin|crimson fair|`,
  rezero: `
subaru|#1f1c24 slick|tracksuit #26262e/#e8722a/white|male narrow thick neutral|brown light|
emilia|#dcdcec bangs+long|dress white/#8a5ac0|female big thin smile|violet fair|pointy_ears flower:white
rem|#7ab0f0 one_eye+bob|dress #26242e/white|female big thin smile|#5a9ae8 fair|maid_band`,
  swordartonline: `
kirito|#1f1c24 messy|long_coat #1c1c24/#b8bcc8|male round thin neutral|#2a2a3a fair|sword_back
asuna|#c8783a bangs+long|breastplate white/#c8302e|female big thin smile|hazel fair|braid_front`,
  sevendeadlysins: `
meliodas|#f0c84a messy|vest_open #26242e/white|male round thin smile|green fair|
elizabeth|#dcdcec one_eye+long|shirt #f0a0b8/#3a4a8a|female big thin smile|#4a8ae0 fair|
ban|#a8d0e8 spiky_short|jacket #c8302e/#26242e|male narrow thin smirk|crimson fair|scar_cheek
hawk|#f0b0b0 -|tshirt #f0b0b0|beast:pig|black #f0b0b0|`,
  myheroacademia: `
deku|#2a5a44 curly|bodysuit #2a9a7a/#26242e/red|male round thick smile|green light|freckles
bakugo|#e8d08a spiky|bodysuit #26242e/#e8722a|male sharp angry shout|red light|
todoroki|white side|bodysuit #2a4a8a/#8a94a8|male narrow thin neutral|gray fair|hair2=red burn eyes2=#4ab0e0`,
  onepunchman: `
saitama|- bald|bodysuit #f0c83a/red|round dot thin neutral|black fair|cape:white
genos|blond spiky|robot #5a5e6a/#e8a03a|male sharp thick neutral|gold light|sclera=#17121c
tatsumaki|#3aa85a curl_up|dress #1f2422|female big angry pout|green fair|`,
  madeinabyss: `
riko|#f0cc6a bangs+twin_low|shirt #8a5a3a/white|round round thin smile|green fair|glasses helmet:#c8b08a
reg|#4a4a3a messy|cloak #6a4a34/red|round round thin neutral|amber light|helmet:#5a6068 cheek_marks
nanachi|white short|fur #c8b8a0|round calm thin cat|gold fair|rabbit_ears:#e8e0d4`,
  shangrilafrontier: `
sunraku|#3a6ac8 -|shirtless|beast:bird|gold #7ab0e8|scarf:#c8302e
emul|white -|coat #3a5a9a/white|beast:rabbit|red white|bow_tie:#c8302e`,
  chainsawman: `
denji|#e8c05a messy|shirt white/#26242e|male narrow thin fangs|amber light|
power|#f0c0a0 bangs+long|jacket #3a5ac8/white|female sharp angry fangs|gold fair|horns_small:#c8302e
makima|#d87a6a bangs+braid|shirt white/#26242e|female calm thin smile|gold fair|eyeL=rings eyeR=rings`,
  berserk: `
guts|#1f1c22 spiky|armor #26262e/#3a3a44|square sharp thick frown|#4a3a34 tan|scar_nose eyeR=closed big_sword
griffith|white curtain+long_wavy|armor #d8dce8/white|male calm thin smile|lightblue fair|
casca|#26202a short|armor #8a94a8/#6a3a5a|female sharp thin neutral|brown brownskin|`,
  magi: `
aladdin|#3a5ac8 bangs+braid|vest_open #3a6ac8/white|round big thick smile|blue light|turban:white
alibaba|#f0c84a messy|vest_open white/#c8302e|male round thin smile|gold light|necklace
morgiana|#c83a5a bangs+side_ponytail|dress white|female sharp thin neutral|#c83a6a light|`,
  jojo: `
jotaro|#1c1a22 messy|gakuran #2a2a3a/#e8c23a|square narrow thick neutral|#3a9a8a light|cap:#26263a chain:gold
dio|#f0c83a slick+nape|vest_open #e8b83a/#26242e|square narrow thick smirk|red fair|headband_plain:#3aa85a
josuke|#26203a pompadour|gakuran #4a3a8a/#e8c23a|square sharp thick smile|#5a8ad8 light|earrings`,
  shieldhero: `
naofumi|#1f1c22 messy|armor #3a7a4a/#8a94a0|male sharp thick frown|green light|cape:#3a7a4a
raphtalia|#8a5a34 bangs+long|breastplate #8a3a4a/white|female big thin smile|#c83a5a fair|bear_ears:#5a3a24
filo|#f0d88a bangs+long|dress white/#3a6ac8|female big thin smile|blue fair|ribbon:#3a6ac8 wings:white`,
  fireforce: `
shinra|#1f1c24 spiky|coat #26262e/#5ab0e8|male sharp thin teeth|crimson light|
arthur|#f0d06a messy|coat #26262e/#5ab0e8|male round thin neutral|blue fair|
tamaki|#26222c bangs+twin_tails|coat #26262e/#5ab0e8|female big thin pout|amber fair|cat_ears_tall:#ff8a3a`,
  vinlandsaga: `
thorfinn|#e0bc6a wild|tunic #6a5a44/#8a6a4a|male sharp angry frown|brown light|fur_collar:#5a4a3a
askeladd|#d8b870 slick|breastplate #6a7078/#8a4a3a|long narrow thin smirk|lightblue light|goatee mustache:#d8b870 cape:#8a3a34
canute|#f0d88a curtain+long|robe #3a5a9a/white|female calm thin neutral|blue fair|crown_small`,
  overlord: `
ainz|- none|robe #26222e/#c8a03a|gaunt hollow none skull skull|red #ece6d6|hood:#26222e
albedo|#1c1a24 hime+long|dress white/#e8c23a|female sharp thin smile|gold fair|horns:#ece4d0
shalltear|#d8d8e8 bangs+ponytail|gown #5a2a5a/#f0a0c0|female big thin fangs|red fair|ribbon:#5a2a5a`,
  drstone: `
senku|#eaf2d0 flame|robe #d8c8a0/#8a6a4a|male narrow thick smirk|red light|
chrome|#5a3e2c spiky|tunic #7a6a4a/#8a5a3a|male round thick grin|brown light|headband_plain:#d8c8a0
kohaku|#f0cc5a bangs+ponytail|tunic #4a7ab8/white|female sharp thick smile|lightblue light|`,
  gachiakuta: `
rudo|#d8d4d0 messy|jacket #3a3a42/#c8302e|male sharp angry frown|red light|dark_tips
riyo?|#d84a3a messy|jacket #26262e/white|female narrow thin smirk|green fair|`,
};

export const covers = `
frieren | field/day | castle@bg*.6 bigtrees@rr*.9 tree@ll petals:#8ab0f0@tr who/fern@-136,50,.44 who/stark@136,50,.44 who/frieren@0,20,.56
toriko | forest/day | mountain@bg*.8 meat@tl*1.5 longtree@rr beast/dino:#5a9a5a@ll who/komatsu@126,54,.42 who/toriko@-20,12,.6
fairytail | town/day | castle@bg fireball@tl*1.3 houses@rr beast/cat:#4a9ae0@tr*1.2 who/gray@-136,50,.44 who/lucy@136,50,.44 who/natsu@0,20,.56
demonslayer | mountains/night | bamboo@ll bamboo@rr moon@tl torii@bg*.9 who/zenitsu@-150,56,.4 who/inosuke@150,56,.4 who/nezuko@84,44,.46 who/tanjiro@-34,20,.56
tensura | forest/green | bigtrees@bg*.9 slime:#7ac8f0@tl*1.2 houses@rr who/benimaru@-136,50,.44 who/milim@136,50,.44 who/rimuru@0,20,.56
mushokutensei | field/dawn | tower@bg*.9 magic_circle:#5ab0ff@tl*1.4 houses@rr who/roxy@-136,50,.44 who/eris@136,50,.44 who/rudeus@0,20,.56
rezero | town/sunset | mansion@bg*.9 clock@tl*1.3 beast/cat:#b8b8c8@tr*1.1 who/emilia@-136,50,.44 who/rem@136,50,.44 who/subaru@0,20,.56
swordartonline | sky/day | castle_dark:#8a94a8@0,-24,.9 swords_light:#8ad0ff@tr*1.2 crystal:#6ac8f0@tl*1.2 who/asuna@84,34,.52 who/kirito@-72,22,.55
sevendeadlysins | field/day | castle@bg*.9 hill@ll barrel@rr who/hawk@154,66,.36 who/elizabeth@-136,50,.44 who/ban@98,42,.46 who/meliodas@-14,20,.56
myheroacademia | city/day | school@bg*1.1 explosion@tr*1.3 bolts:#5ae0a0@tl*1.3 who/bakugo@136,50,.44 who/todoroki@-136,50,.44 who/deku@0,20,.56
onepunchman | city/sunset | skyline@bg fist:red@tl*1.6 explosion@tr*1.2 who/genos@136,50,.44 who/tatsumaki@-136,50,.44 who/saitama@0,20,.56
madeinabyss | rocks/dawn | crater@b*1.6 waterfall@ll windmill@rr compass@tl*1.2 who/reg@-136,50,.44 who/nanachi@136,50,.44 who/riko@0,20,.56
shangrilafrontier | rocks/sunset | ruins@bg sys_window@tr*1.2 scimitars@tl*1.2 who/emul@112,48,.46 who/sunraku@-46,18,.58
chainsawman | city/dark | skyline@bg*1.1 saw@tl*1.4 blood@tr*1.2 who/makima@136,50,.44 who/power@-136,50,.44 who/denji@0,20,.56
berserk | rocks/red | castle_dark@bg*.9 fullmoon:#c83a3a@tl*1.2 swords_field@rr who/griffith@136,50,.44 who/casca@-136,50,.44 who/guts@0,20,.56
magi | desert/day | tower@bg*1.1 magic_circle:gold@tl*1.4 dunes@ll palmtree@rr who/alibaba@136,50,.44 who/morgiana@-136,50,.44 who/aladdin@0,20,.56
jojo | city/purple | skyline@bg star:gold@tl*1.3 clock@tr*1.2 who/dio@136,50,.44 who/josuke@-136,50,.44 who/jotaro@0,20,.56
shieldhero | field/day | castle@bg*.8 shield:#4ab07a@tl*1.4 beast/chick:#f0b8c8@tr*1.1 who/raphtalia@-136,50,.44 who/filo@136,50,.44 who/naofumi@0,20,.56
fireforce | city/night | church@bg fire@tl*1.6 fire@tr*1.6 skyline@rr who/arthur@136,50,.44 who/tamaki@-136,50,.44 who/shinra@0,20,.56
vinlandsaga | shore/dawn | ship@bg*1.1 dagger@tl*1.3 dagger@tr*1.3 wheat@rr who/askeladd@136,50,.44 who/canute@-136,50,.44 who/thorfinn@0,20,.56
overlord | hall/dark | throne@bg*1.1 magic_circle:#8a5aff@t*1.8 who/albedo@-136,50,.44 who/shalltear@136,50,.44 who/ainz@0,20,.56
drstone | forest/day | stone:#8ab8a0@bg flask@tl*1.4 gear@tr*1.3 bigtrees@rr who/chrome@136,50,.44 who/kohaku@-136,50,.44 who/senku@0,28,.53
gachiakuta | rocks/mist | scraps@bg*1.4 gauntlet@tl*1.2 scissors:#c8302e@tr*1.4 who/riyo@112,48,.46 who/rudo@-46,18,.57
`;
