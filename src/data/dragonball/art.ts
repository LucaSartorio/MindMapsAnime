/** Disegni di tecniche, stemmi, luoghi e archi. Formato: `scripts/art/compose.ts`. */
export const prefixes = { character: 'char-', jutsu: 'jutsu-dbz-', clan: 'faction-dbz-', location: 'loc-dbz-', arc: 'arc-dbz-', nation: 'nation-dbz-' };
export const abilities = `
kamehameha | speed #1f5fc0 | who/dbz-goku@-90,40,.62 beam:#6ad0ff@66,10,1.2 orb:#a8ecff@-6,34,.55
genkidama | rays #2a7ad8 | orb:#7ad8ff@0,-52,1.5 who/dbz-goku@0,120,.5
kaioken | aura #c8202a | who/dbz-goku{eyes=white;+aura:red}
instant-transmission | speed #3a5ab8 | dashes:#a8d0ff@30,0,1.3 who/dbz-goku@-20,20,.86
final-flash | impact #d8a81a | who/dbz-vegeta{hair=yellow;style=vegeta;eyes=teal}@-80,40,.62 beam:#ffe45a@60,0,1.3 bolts:#fff4a0@c*.8
big-bang-attack | impact #3a8ad8 | orb:#a8ecff@50,-10,1.2 who/dbz-vegeta{hair=yellow;eyes=teal}@-84,50,.6
galick-gun | speed #6a2ab0 | who/dbz-vegeta@-84,40,.62 beam:#c86aff@62,8,1.2 orb:#e8b0ff@-4,30,.5
makankosappo | speed #6a4a9a | spiralbeam:#c8a0ff:#ffe45a@20,-20,1.4 who/dbz-piccolo@-90,60,.56
masenko | rays #c8a02a | palm orb:#ffe45a@0,-40,.9 who/dbz-gohan@-104,104,.44
kienzan | speed #b88a1a | disc:#ffe45a@0,-40,1.4 who/dbz-krillin@0,112,.54
taiyoken | rays #e8c03a | sun:#fff0a0@bg*.75 who/dbz-tenshinhan{eyes=white}@0,30,.8
mafuba | dark #2f8a5a | tornado:#7af0a8@0,-50,1.1 jar:#c8904a@0,100,.7 who/dbz-master-roshi@-104,104,.44
fusion-dance | aura #7a4ac8 | who/dbz-goten@-84,20,.62 who/dbz-trunks@84,20,.62 sparkle:#ffe45a@0,-70,.9
potara-fusion | aura #3a8ab8 | earrings:#5ae0a0 sparkle:white@tr who/dbz-vegito@0,108,.48
hakai | dark #7a2ab8 | palm:#8a5ac0 orb:#c86aff@0,-46,.7 miniorbs:#e0a0ff@c who/dbz-toppo@-104,104,.44
ultra-instinct | aura #8aa0c8 | who/dbz-goku{hair=silver;eyes=gray;+aura:#d8e8ff}
ultra-ego | aura #5a1a8a | who/dbz-vegeta{hair=#8a2ac8;eyes=#c83ae0;brows=none;+aura:#a83ae0}
hellzone-grenade | impact #c8a02a | miniorbs:#ffe45a@bg*.8 who/dbz-piccolo@0,30,.6
death-beam | speed #7a1a8a | who/dbz-frieza@-80,40,.62 thinbeam:#ff5ac8@60,-10,1.3
death-ball | dark #8a2a1a | orb:#ff8a3a@0,-50,1.45 who/dbz-frieza@0,120,.5
body-change | split #6a3a9a | who/dbz-captain-ginyu@-76,20,.62 who/dbz-goku@80,30,.62 swap:#ffe45a@0,-90,.9
gt-dragon-fist | rays #c8841a | beast/dragon:gold:red fist:#f0c0a0@0,110,.6 who/dbz-goku@-104,104,.44
gt-x10-kamehameha | speed #c83a1a | who/dbz-goku{style=long_spiky;fur=;+aura:red}@-80,40,.62 beam:#ff6a3a@62,8,1.25
time-skip | speed #6a3ab8 | clock:#c8a8f0 who/dbz-hit@0,40,.7
forced-spirit-fission | impact #c8a83a | palm:#f0c0a0 cross_slash:#ffe45a@c*.9 who/dbz-goku@-104,104,.44
god-of-destruction-hakai | dark #7a2ab8 | who/dbz-beerus{+aura:#c86aff}@0,70,.6 orb:#c86aff@96,40,.7
kikoho | impact #c8a02a | triangle:#ffe45a@0,-20,1.2 who/dbz-tenshinhan@0,90,.62
dodonpa | speed #c8a83a | point:#f0c8a8 thinbeam:#ffe45a@50,-60,1.1 who/dbz-tao-pai-pai@-104,104,.44
sokidan | speed #2a7ad8 | orb:#ffe45a@20,-50,1 who/dbz-yamcha@-60,80,.56
father-son-kamehameha | speed #1f5fc0 | who/dbz-goku{hair=yellow;style=super;eyes=teal;+halo}@-120,0,.6 who/dbz-gohan{hair=yellow;style=super;eyes=teal}@-50,90,.52 beam:#6ad0ff@70,10,1.3
instant-kamehameha | speed #1f6fd8 | dashes:#a8d0ff@-60,20,1 who/dbz-goku@-60,40,.62 beam:#6ad0ff@70,-30,1.3,-30
final-explosion | impact #e8b83a | blast:#ffe45a@bg*.9 who/dbz-vegeta{hair=yellow;eyes=teal;+forehead_mark}
light-grenade | impact #c8b02a | orb:#fff08a@0,-40,1.2 who/dbz-piccolo@0,100,.56
bakuretsu-makoha | impact #b8602a | explosion:#ffb03a who/dbz-king-piccolo@0,70,.6
burning-attack | impact #d8602a | who/dbz-future-trunks{hair=yellow;eyes=teal}@0,60,.68 orb:#ffb04a@0,-90,.7
galactic-donut | rays #c89a2a | rings:#ffd84a@0,0,1.3 who/dbz-gotenks{hair=yellow}@0,30,.62
super-ghost-kamikaze | aura #6a8ac8 | soul:white@-80,-10,.8 soul:white@84,-20,.7 soul:white@0,30,1 who/dbz-gotenks@-104,104,.44
chocolate-beam | speed #d85a9a | candy:#7a4a2a biscuit@br lollipop:#f07ab0@tl bolts:#ffb0e0@c*.8 who/dbz-majin-buu@-104,104,.44
recoome-eraser-gun | speed #b83a7a | mouth:#e05a8a beam:#ff8ad0@60,30,1.1 who/dbz-recoome@-104,104,.44
crusher-ball | speed #b83a2a | orb:#ff6a5a@30,-30,1.1 who/dbz-jeice@-80,70,.5
death-saucer | speed #8a2a9a | disc:#ff6ad8@-40,-40,1.1 disc:#ff6ad8@70,50,.8 who/dbz-frieza@-104,104,.44
wolf-fang-fist | speed #c8642a | beast/wolf:#e8a050:red@-40,-24,.86 who/dbz-yamcha@72,74,.52
jan-ken | plain #e07a2a | fist:#f0c0a0@-90,40,.62 peace:#f0c0a0@0,-60,.62 palm:#f0c0a0@90,40,.62
suiken | plain #b8483a | gourd:#c8783a potion:#e8d08a@br bubbles:#ffe0a0@tr who/dbz-master-roshi@-104,104,.44
bankoku-bikkuri-sho | impact #2a6ab8 | palm:#f0c0a0 bolts:#ffe45a@c*1.05 who/dbz-master-roshi@-104,104,.44
shishin-no-ken | plain #4a8a6a | who/dbz-tenshinhan@-108,-40,.4 who/dbz-tenshinhan@108,-40,.4 who/dbz-tenshinhan@-56,70,.48 who/dbz-tenshinhan@64,70,.48
afterimage | speed #7a8ab0 | persons:#a8b8d8 dashes:white@c*1
bukujutsu | speed #3a9ad8 | who/dbz-goku@0,-10,.7 cloud:white@b*1.6 cloud:white@bl*1.2
ki-sense | waves #3a8a9a | brain:#f0a8b8 rings:#a0f4f8@bg*.7 who/dbz-krillin@-104,104,.44
telekinesis | waves #7a5ab8 | eye/plain:#a86af0 rock@tl rock@br rock@tr who/dbz-chaozu@-104,104,.44
regeneration | aura #5a9a4a | arm:#6aa84a sparkle:#d0ffb0@tr who/dbz-piccolo@104,104,.44
absorption | dark #c85a9a | mud:#f2a0c0@0,30,1.3 who/dbz-majin-buu@0,-20,.62
materialization | rays #7a5ab8 | shirt:#f07a24 sword@br sparkle:#ffe45a@tl who/dbz-piccolo@-104,104,.44
self-destruct | impact #d84a2a | blast:#ffb03a bomb@c*.7 who/dbz-chaozu@-104,104,.44
time-rewind | waves #7a4ac8 | clock staff:#8a5ac8@92,0,1 rewind:#ffe45a@c*.4 who/dbz-whis@-104,104,.44
erasure | dark #3a3a8a | who/dbz-zeno palm:#8ab8e8@92,80,.5
energy-drain-magic | dark #5a3a8a | jar:#8a5ac0 miniorbs:#ffe45a@c*1 who/dbz-babidi@-104,104,.44
great-ape | rays #5a3a2a | fullmoon:#f4ecc8@bg*.8 beast/ape:#5a3f2c:red who/dbz-vegeta@-104,104,.44
super-saiyan | aura #d8a81a | who/dbz-goku{hair=yellow;style=super;eyes=teal;+aura:gold}
super-saiyan-2 | aura #d8a81a | bolts:#7ad8ff@bg*.8 who/dbz-gohan{hair=yellow;style=super;eyes=teal;clothes=gi;outfit=purple;+aura:gold}
super-saiyan-3 | aura #c8901a | bolts:#a8ecff@bg*.8 who/dbz-goku{hair=yellow;style=long_spiky;eyes=teal;brows=none;+aura:gold}
super-saiyan-god | aura #c8283a | who/dbz-goku{hair=#d8304a;eyes=red;+aura:red}
super-saiyan-blue | aura #1f7ad8 | who/dbz-goku{hair=#3ab8f8;style=super;eyes=#2a9ae8;+aura:#4ac8ff}
super-saiyan-4 | aura #a81a2a | who/dbz-goku{style=long_spiky;clothes=fur;outfit=#c8283a;eyes=yellow;+eye_shadow:red;+aura:red}
super-saiyan-rose | aura #b83a8a | who/dbz-goku-black{hair=#f0a0c8;style=super;eyes=gray;+aura:pink}
golden-frieza | aura #c8961a | who/dbz-frieza{skin=gold;accent=#8a3ac0;outfit=gold;+aura:gold}
gohan-beast | aura #6a6ac8 | bolts:#c8a0ff@bg*.8 who/dbz-gohan{hair=white;style=super;eyes=red;+aura:#c8c0ff}
orange-piccolo | aura #d86a1a | who/dbz-piccolo{-turban;skin=#f08a2a;eyes=red;clothes=gi;outfit=purple;+antennae;+aura:orange}
potential-unleashed | aura #b8c8e8 | who/dbz-gohan{+aura:white}
dragon-balls | rays #2a6ab8 | dballs:#f8a020
dragon-radar | plain #3a9a6a | radar who/dbz-bulma@-104,104,.44
senzu-bean | aura #7ab85a | bean:#6aa83a bean:#6aa83a@br bean:#6aa83a@tl who/dbz-korin@-104,104,.44
hoipoi-capsule | plain #4a9ad8 | capsule smoke:white@b*1.3 who/dbz-bulma@-104,104,.44
time-machine | rays #5a6ab8 | timemachine who/dbz-future-trunks@-104,104,.44
nyoibo | speed #c8482a | staff:#d83a2a who/dbz-goku{style=goku}@0,70,.6
flying-nimbus | speed #3a9ae0 | who/dbz-goku@0,-60,.54 cloud:#ffd84a@0,96,1.55 dashes:white@bl
ultra-divine-water | aura #2a7ab8 | jar:#e8d8b0 drop:#6ad0ff@br*1.3
scouter | plain #2a8a5a | scouter:#4ae07a who/dbz-raditz@-104,104,.44
potara | aura #3a6ab8 | earrings:#f0a83a
z-sword | rays #6a7ab8 | sword:#d8dce8 sparkle@tr who/dbz-gohan@-104,104,.44
super-dragon-balls | dark #2a2a6a | planet:#f8a020@-70,-30,.9 planet:#f8a020@90,50,.7 star:red@-70,-30,.4 star:red@90,50,.3 stars@tr
namekian-dragon-balls | rays #3a8a5a | dball/4:#f8a020@0,0,1.5 star@tr who/dbz-dende@-104,104,.44
black-star-dragon-balls | dark #c8642a | dball/4:#f8a020:#1c1822@0,0,1.5
sacred-water | plain #4a9ac8 | cup:#e8d8b0 drop:#6ad0ff@t*1.4 who/dbz-korin@-104,104,.44
saiyan-space-pod | speed #4a3a8a | pod who/dbz-vegeta@-104,104,.44
gravity-machine | dark #a82a3a | gears arrow_down:#ff6a5a@c*.9 num/100:white@t*1.2 who/dbz-vegeta@-104,104,.44
medical-machine | plain #3a9a8a | pod_tank:#8af0c8 who/dbz-vegeta@-104,104,.44
electric-jar | plain #c8842a | jar:#e8e0c8 bolt:#ffe45a@c*.5
bansho-fan | speed #5a8a5a | bandit_fan:#d84a3a wind:#d0f0e0@br
time-ring | aura #6a8a5a | ring:#5ae08a clock@c*.42
super-saiyan-grades | aura #d8a01a | who/dbz-future-trunks{hair=yellow;style=super;eyes=teal;+aura:gold}
super-saiyan-full-power | aura #e0b83a | who/dbz-goku{hair=#ffe88a;style=super;eyes=teal}
legendary-super-saiyan | aura #6ab83a | who/dbz-broly{hair=#b8f060;eyes=white;+aura:#a8f04a}
golden-great-ape | rays #a86a1a | fullmoon:#f4ecc8@bg*.8 beast/ape:gold:red
super-saiyan-blue-kaioken | aura #c8304a | who/dbz-goku{hair=#3ab8f8;style=super;eyes=#2a9ae8;+aura:red}
super-saiyan-blue-evolved | aura #1a4ac8 | who/dbz-vegeta{hair=#1f6ae8;eyes=#4ac8ff;+aura:#4a8aff} sparkle:white@tr
frieza-forms | split #7a3a9a | who/dbz-frieza{+horns_small}@-84,-20,.52 who/dbz-frieza@84,0,.62 arrow_right:#ffe45a@0,110,.6
cell-forms | split #4a8a3a | beast/insect:#5a9a4a@-84,-30,.62 who/dbz-cell@76,20,.66
buu-forms | split #c85a9a | who/dbz-majin-buu@-80,10,.6 who/dbz-kid-buu@84,20,.6
namekian-giant-form | rays #3a8a4a | who/dbz-piccolo@0,30,1 houses@-120,130,.36 houses@120,130,.36
majin-mark | dark #8a1a3a | letter/M:#e03a4a who/dbz-babidi@-104,104,.44
spirit-sword | speed #2a8ab8 | energy_sword:#7af0ff who/dbz-vegito@-80,70,.5
final-kamehameha | impact #2a6ad8 | who/dbz-vegito@-84,40,.62 beam:#6ad0ff:#ffe45a@64,8,1.3
soul-punisher | aura #8a5ad8 | who/dbz-gogeta{hair=yellow;eyes=teal}@-30,40,.72 orb:#ffb0f0:#ffe45a@90,-50,.7
time-freeze | waves #5a5ab8 | who/dbz-guldo clock@tr*1.4
power-ball | dark #2a3a7a | fullmoon:#d8f0ff who/dbz-vegeta@-70,100,.44
android-barrier | aura #3aa87a | barrier:#7af0b0 who/dbz-android-17@0,20,.62
hells-flash | impact #c8a02a | arm:#5a9a4a beam:#ffe45a@50,-50,1.1,-40 who/dbz-android-16@104,104,.44
eraser-cannon | speed #3a9a3a | orb:#8af05a@60,-30,1 who/dbz-broly{hair=#b8f060;eyes=white}@-70,60,.6
petrifying-spit | dots #7a6a8a | who/dbz-dabura@-40,20,.66 stone:#a8a4a0@96,60,.7 drop:#d8f0e0@60,-50,.4
`;
export const emblems = `
race-saiyan | none #c88a1a | who/dbz-goku@-70,30,.72 who/dbz-vegeta@84,40,.66
race-namekian | none #3a8a4a | who/dbz-piccolo@-60,30,.7 who/dbz-dende@90,60,.56
race-human | none #3a7ab8 | who/dbz-krillin@-80,30,.66 who/dbz-bulma@80,30,.66
race-majin | none #c85a9a | who/dbz-majin-buu
race-android | none #4a6a8a | who/dbz-android-17@-80,30,.66 who/dbz-android-18@80,30,.66
race-frost-demon | none #6a3a9a | who/dbz-frieza@-70,30,.7 who/dbz-cooler@84,40,.64
race-god-of-destruction | none #7a2a9a | who/dbz-beerus@-70,20,.7 who/dbz-champa@84,40,.66
race-angel | none #3a9ab8 | who/dbz-whis@-70,20,.7 who/dbz-vados@84,40,.66
race-kaioshin | none #7a5ab8 | who/dbz-supreme-kai
race-fusion | none #c8a02a | who/dbz-gogeta@-76,30,.68 who/dbz-vegito@80,40,.68
z-fighters | none #e07a2a | who/dbz-gohan@-108,-20,.5 who/dbz-krillin@108,-10,.5 who/dbz-piccolo@-60,60,.54 who/dbz-vegeta@66,64,.54 who/dbz-goku@0,20,.6
red-ribbon-army | flag #c82a2a | ribbon_bow:white text/RR:#c82a2a@c*.5 who/dbz-commander-red@-104,104,.42
frieza-force | hex #6a3a9a | armor_sai planet:#c86a4a@b who/dbz-frieza@-104,104,.42
babidis-army | none #6a2a4a | letter/M:#e03a4a@0,-90,.9 who/dbz-babidi@0,60,.7
pride-troopers | shield #c83a3a | who/dbz-toppo@0,-20,.62 star:gold@b
universe-7-team | disc #e07a2a | num/7:white dball/4@b who/dbz-goku@-104,104,.42
universe-6-team | disc #7a3a9a | num/6:white star@b who/dbz-hit@-104,104,.42
capsule-corp | disc #4a9ad8 | capsule who/dbz-bulma@-104,104,.42
ginyu-force | none #7a4ab8 | who/dbz-recoome@-110,-10,.48 who/dbz-burter@110,-10,.48 who/dbz-jeice@-60,64,.5 who/dbz-guldo@64,74,.5 who/dbz-captain-ginyu@0,10,.6
gt-machine-mutants | hex #5a6a7a | gears robot_head@c*.8 who/dbz-gt-dr-myuu@-104,104,.42
gt-shadow-dragons | none #2a2a4a | dball/1:#5a5a6a:#1c1822@t*1.5 who/dbz-gt-omega-shenron@0,40,.7
`;
export const places = `
goku-house | field/day | domehouses:#f4ecd8 pines@rr mountain@bg*.7
kame-house | shore/day | kamehouse palmtree@ll beast/turtle:#6aa85a@br*1.4
capsule-corp | city/day | capsule_dome*1.1
west-city | city/day | capsule_dome@c*.9 skyline@ll skyline@rr
korin-tower | sky/day | korin_tower*1.2
lookout | sky/day | lookout*1.15
namek-spaceship | rocks/day | spaceship namek_mark@tr
flying-nimbus | sky/day | cloud:#ffd84a*1.1
yunzabit-heights | snow/storm | rockpillars:#a8b0c0
majin-buu-house | rocks/day | podhouse:#f8f0f4 bubbles@tr
muscle-tower | snow/day | tower:#8a94a8 flag:#c82a2a@tr
jingle-village | snow/day | houses pines@ll pines@rr
silver-platoon-base | field/day | tent flag:#c8ccd8@rr
north-city | snow/day | skyline domehouses@ll
gero-lab | mountains/storm | cave biggate:#7a8494@0,30,.55 gear@tr
yahhoy | desert/day | palace_dome:#e8c050
frieza-landing | rocks/sunset | spaceship_frieza
cell-games-arena | rocks/gold | ringstage*1.4 pillarcorner@l pillarcorner@r
gingertown | town/dark | domehouses clothes_empty@b*1.4 skull@tr
future-trunks-time-machine | rocks/day | timemachine
central-city | city/day | skyline*1.1
raditz-landing | field/day | crater*1.2 pod@c*.6
east-city | city/red | crater skyline@ll skyline@rr
oolongs-mansion | field/day | mansion beast/pig:#f0b0a8@rr
satan-city | city/gold | skyline trophy@t*1.4 statue_champ@rr
goku-house-grandpa | forest/day | pagoda_small:#4a6ab0 bamboo@ll
yamchas-hideout | desert/day | cave:#c89a6a cactus@rr
frypan-mountain | lava/red | castle_oxking fire@ll fire@rr
rabbits-mob-path | town/day | beast/rabbit:#f0f0f0@c carrot@rr road@bg
pilaf-castle | rocks/sunset | castle:#e8b070:#c84a3a dball/1@tr
red-ribbon-hq | forest/day | fortress:#8a8a94 flag:#c82a2a@t ribbon_bow:#e03a3a@tr
town-tao | town/day | houses log@tr
babidis-spaceship | rocks/dark | ship_babidi
girans-village | rocks/day | domehouses beast/dino:#c8904a@rr
fortuneteller-baba-palace | shore/purple | palace_dome:#a86ab8 crystal_ball@t
nams-village | desert/sunset | houses well@rr
parsley-city | city/day | skyline tree@ll
tenkaichi-arena | field/day | gate_tourn ringstage@b*2.4
south-city | shore/day | skyline volcano@ll palmtree@rr
pirates-cave | cave #2f5a7a | chest skull@t*1.3 coral@rr
training-island | shore/day | island weight@tr
blue-company-base | shore/day | tent submarine@rr flag:#3a6ad8@ll
penguin-village | shore/day | houses:#f0c8a0 pengu@rr palmtree@ll
kaio-planet | space #4a3a6a | kaioplanet*1.1
space-gate | space | planet moon@tr
battle-1-pilaf | rocks/day | robot_head explosion@tr
battle-2-yajirobe | field/day | who/dbz-yajirobe@wl who/dbz-goku@wr
battle-3-roshi-piccolo | rocks/green | who/dbz-master-roshi@wl who/dbz-king-piccolo@wr jar@up
battle-4-piccolo-raditz | field/red | who/dbz-piccolo@wl who/dbz-raditz@wr
battle-5-gohan-training | rocks/day | who/dbz-gohan@wl who/dbz-piccolo@wr
battle-6-vegeta | rocks/sunset | who/dbz-goku@wl who/dbz-vegeta@wr
battle-7-android1920-appear | city/red | who/dbz-android-19@wl who/dbz-dr-gero@wr
battle-8-android19 | rocks/red | who/dbz-android-19@wr who/dbz-vegeta{hair=yellow;eyes=green}@wl
battle-9-android1718 | mountains/day | who/dbz-android-17@wl who/dbz-android-18@wr
battle-10-android17 | shore/day | who/dbz-android-17@wr who/dbz-piccolo@wl
battle-11-cell-perfect | shore/dark | who/dbz-cell@wc
battle-12-goku-vegeta | rocks/red | who/dbz-goku{hair=yellow;eyes=green}@wl who/dbz-vegeta{hair=yellow;eyes=green;+forehead_m}@wr
battle-13-buu | rocks/pink | who/dbz-majin-buu@wr who/dbz-goku@wl
namek-planet | space #2a5a4a | planet:#5ac06a*1.2 moon@tr
vegeta-planet | space #5a1a2a | planet:#d84a3a*1.2 comet@tr
other-world | sky/gold | snakeway*1.2 halo:gold@t
gt-hell | lava/red | bloodpool needletrees@rr devil@tr
beerus-planet | space #3a2a5a | pyramid_planet
tournament-arena | rift | ringround*1.2
sacred-world-kais | field/purple #7a9ad8 | tree:#c86ab0 planet@tr planet:#6ac0e0@tl
earth-gate | space | globe*1.2
namek-moori-village | field/green #5a9ab8 | domehouses:#f4f4ec namektree@rr
namek-guru-house | rocks/green #5a9ab8 | guruhouse*1.1
namek-vegeta-landing | rocks/green #5a9ab8 | crater pod@c*.7
namek-frieza-ship | rocks/green #5a9ab8 | spaceship_frieza
namek-battlefield-plains | rocks/green #5a9ab8 | explosion namektree@ll namektree@rr
namek-porunga-site | rocks/dark #5a9ab8 | beast/dragon:#3a9a5a@c dballs@b*1.6
namek-final-battlefield | lava/red | rockpillars crack@t
namek-cosmic-gate | space | planet portal@tr
gt-space-gate | space | spaceship:#f4f0e4 planet@tr
gt-earth-gate | space | globe*1.2
gt-imecka | desert/purple | houses coin@tr
gt-m2 | space #3a4a5a | planet:#8a94a8 gears@t
gt-gelbo | space #5a3a5a | temple planet:#c86ab0@tr
gt-beehay | rocks/purple | beast/insect:#7a5a9a@c
gt-pital | space #2a5a6a | planet:#c8e8f0 plus:#e04a4a@c*.4
gt-new-plant | city/red | skyline planet:#d84a3a@tr
yardrat | rocks/purple #c87ab0 | domehouses:#e8a8c8 rings@tr
new-namek | field/green #5a9ab8 | domehouses:#f4f4ec namektree@ll namektree@rr
planet-vampa | rocks/storm | beast/insect:#6a5a4a@c wind@tr
planet-cereal | field/sunset | ruins wheat@rr
nameless-planet | space | planet:#8a8a7a*1.1 question@tr
galactic-prison | space | fortress:#7a8aa8 bars@tr
demon-realm | rocks/purple | castle_dark horns_big@t mushroom@rr
future-earth | city/dark | skyline/broken fire@ll timemachine@rr
ow-yemma | sky/gold | palace_yemma
ow-snake-way | sky/gold | snakeway*1.3
ow-princess-snake | sky/pink | palace_dome:#c86ab0 beast/snake:#6ac05a@rr
ow-grand-kai | field/gold | arena boombox@rr planet@tr
ow-cosmic-gate | space | portal*1.1
lk-palace | sky/day | lookout_palace
lk-time-chamber | white | hourglass door@rr hourglass@ll
lk-korin-top | sky/day | beast/cat:white@c gourd@rr bean@tl
lk-holy-land | forest/day | teepee feathers@tr pines@rr
lk-return | space | globe portal@tr
pp-ring | field/day | ringstage*1.5 trophy@t*1.5
pp-prelims | hall #a87a5a | ringstage@l*.8 ringstage@r*.8 fist@t*1.4
pp-gate | field/day | gate_tourn*1.1
pp-port | shore/day | dock ship@rr palmtree@ll
pp-return | space | globe portal@tr
wc-capsule-hq | city/day | capsule_dome*1.2
wc-gravity-room | room #c86a5a | gravity*1.1 num/100:white@t*1.4
wc-lab | lab | radar gears@tr desk@bg*.7
wc-garden | field/day | capsule_dome@bg*.7 beast/dino:#6aa85a@c*.8 flower@br*1.2
wc-return | space | globe portal@tr
zeno-palace | rift #5a7ad0 | palace_zeno
sadala | space #5a2a3a | planet:#c87a5a*1.2
u10-sacred-world | field/purple #8ab0a0 | temple cups_tea@tr
`;
export const arcs = `
pilaf-saga | field/day | dball/4@up beast/dragon:#4aa84a@ur who/dbz-goku@wl who/dbz-bulma@wr
tenkaichi-tournament | field/day | ringstage@c*1.5 who/dbz-goku@wl who/dbz-krillin@wr trophy@up
red-ribbon | desert/day | flag:#c82a2a@up who/dbz-goku@wc
king-piccolo | city/dark | who/dbz-king-piccolo@wc
piccolo-jr | field/sunset | ringstage@c*1.5 who/dbz-goku@wl who/dbz-piccolo@wr
saiyan-saga | rocks/day | who/dbz-goku@wl who/dbz-vegeta@wr
namek-frieza | shore/green | dball/4@up who/dbz-goku{hair=yellow;eyes=green}@wl who/dbz-frieza@wr
garlic-jr | rift | who/dbz-garlic-jr@wr who/dbz-gohan@wl
androids | city/day | who/dbz-android-17@wl who/dbz-android-18@wr who/dbz-future-trunks@wc
cell-saga | rocks/gold | ringstage@c*1.5 who/dbz-gohan{hair=yellow;eyes=green}@wl who/dbz-cell@wr
majin-buu | rocks/pink | who/dbz-majin-buu@wl who/dbz-vegito@wr
daima | rocks/purple | moon:#e87ab0@up who/dbz-goku@wc
battle-of-gods | space | planet@ul who/dbz-goku{hair=red;eyes=red}@wl who/dbz-beerus@wr
resurrection-f | rocks/gold | who/dbz-goku{hair=#4ac0ff;eyes=blue}@wl who/dbz-frieza@wr
universe-6 | space | ringstage@c*1.5 who/dbz-beerus@wl who/dbz-champa@wr
goku-black | city/dark | who/dbz-goku-black@wc who/dbz-future-trunks@w1 who/dbz-zamasu@w2
tournament-of-power | space #3a2a6a | ringstage@c*1.5 who/dbz-goku{hair=white;eyes=silver}@wl who/dbz-jiren@wr
broly-movie | snow | who/dbz-broly@wc who/dbz-goku@w1 who/dbz-vegeta@w2
moro | field/purple | who/dbz-moro@wc planet@ul
granolah | rocks/night | who/dbz-granolah@wc eye/ring:#e03a4a@ur
super-hero | city/red | who/dbz-piccolo@wl who/dbz-gohan@wr
gt-black-star | space | dball/4:#ff8a2a:#1c1822@up who/dbz-goku@wc
gt-baby | space | planet@ul who/dbz-gt-baby@wc
gt-super-17 | lava | who/dbz-gt-super-17@wc
gt-shadow-dragons | sky/dark | dball/1:#5a5a6a:#1c1822@up who/dbz-gt-omega-shenron@wc
movie-tree-of-might | rocks/red | tree_giant@up*1.4 who/dbz-turles@wc
movie-lord-slug | ice/storm | who/dbz-lord-slug@wc
movie-coolers-revenge | forest/day | who/dbz-cooler@wc
movie-return-of-cooler | space | who/dbz-cooler{skin=#a8b4c8}@wc gears@ur
movie-super-android-13 | ice/day | who/dbz-android-13@wc
movie-bojack | rocks/green | who/dbz-bojack@wc
movie-fusion-reborn | lava/pink | who/dbz-gogeta@wl who/dbz-janemba@wr
movie-wrath-of-dragon | city/night | note:gold@up who/dbz-tapion@wc
movie-db-classics | field/dawn | film@up cloud:gold@c who/dbz-goku@wc
special-bardock | space #5a1a2a | planet:#e0603a@up who/dbz-bardock@wc
special-history-of-trunks | city/storm | who/dbz-future-trunks@wl who/dbz-gohan@wr
filler-other-world-tournament | sky/gold | ringstage@c*1.4 halo:gold@up who/dbz-goku@wc
`;
export const nations = `
earth | field/day | capsule_dome domehouses@rr mountain@bg*.6 dball@tr*1.2 who/dbz-goku@-116,26,.42
namek | field/green #4a9ab8 | guruhouse@c*.95 namektree@ll namektree@rr dball@tl*1.2 who/dbz-nail@116,26,.42
planet-vegeta | rocks/red | rockpillars pod@ll fullmoon@tl*1.3 who/dbz-king-vegeta@116,26,.42
beerus-planet | space | pyramid_planet*1.1 who/dbz-beerus@-116,26,.42 who/dbz-whis@116,26,.42
other-world | sky/pink | kaioplanet snakeway@b*1.7 halo:gold@t*1.4 who/dbz-king-kai@116,26,.42
gt-space | space | planet@ll*1.4 planet_rock@rr*1.4 spaceship@c*.9 dball@tr*1.1 who/dbz-gt-pan@0,26,.4
`;
