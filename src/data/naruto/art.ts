/** Disegni di tecniche, stemmi, luoghi e archi. Formato: `scripts/art/compose.ts`. */
export const prefixes = { character: 'char-', jutsu: 'jutsu-', clan: '', location: 'loc-', arc: 'arc-', nation: 'nation-' };
export const abilities = `
kage-bunshin | speed #e0701a | who/naruto@-100,-20,.5 who/naruto@100,-20,.5 who/naruto@0,40,.7 smoke:white@bl smoke:white@br
bunshin | plain #6a8ab8 | persons:#a8c8e8 smoke:white@b*1.5
henge | split #c8604a | who/naruto@-80,20,.6 who/iruka@84,20,.6 smoke:white@0,120,.9
kawarimi | speed #5a9a5a | log smoke:white@b*1.7 leaves:#7ac05a@tr
shunshin | speed #4a9a5a | dashes:white@c leaves:#7ac05a who/kakashi@0,50,.62
summoning | rays #b8483a | seal:#1c1822@c*1 smoke:white@b*1.8 beast/frog:#e08a3a@0,10,.7 who/jiraiya@-104,104,.44
rasengan | speed #1f6fc0 | rasengan:#6ac8ff@44,-24,1.02 who/naruto@-88,64,.56
rasenshuriken | speed #2a7ac0 | shuriken_orb:#a8e8ff@30,-34,1.14 who/naruto@-92,90,.5
chidori | speed #2a4a9a | bolts:#8ad8ff@bg*.9 who/sasuke@-66,46,.56 orb:#c8f0ff@84,34,.72
eight-gates | aura #3a9a5a | biggate:#c84a3a bolts:#7af0a0@c*1.1 who/guy@-104,104,.44
reverse-lotus | impact #c8483a | lotus:#f07a9a who/rock-lee{skin=#e06a5a;eyes=white}@0,70,.56
sharingan | dark #8a1a22 | eye/tomoe:#d82a3a
mangekyou-sharingan | dark #7a101a | eye/pinwheel:#d82a3a
eternal-mangekyou-sharingan | dark #6a0f2a | eye/star6:#d82a3a
amaterasu | dark #4a1a2a | blackfire eye/pinwheel:#d82a3a@t*1.3 who/itachi@-104,104,.44
tsukuyomi | dark #8a1a2a | moon:#e04a4a eye/pinwheel:#d82a3a@b*1.4 who/itachi@-104,104,.44
susanoo | aura #5a2ab0 | armorhelm:#8a5af0 sword:#c8a8ff@br*1.4 who/sasuke@-104,104,.44
kotoamatsukami | waves #6a2a4a | eye/star6:#d82a3a crow@br spiral:#e8a0b0@tl who/shisui@-104,104,.44
izanagi | dark #5a4a6a | eye/pale:#d8d0e0 dashes:white@b*1.3 who/danzo@-104,104,.44
izanami | waves #7a2a3a | eye/tomoe:#d82a3a rewind:#f0c8d0@b*1.2 who/itachi@-104,104,.44
kamui | dark #4a4a7a | eye/pinwheel:#d82a3a@tl*1.5 spiral:#a8b0e8@c*1.1 who/obito@-104,104,.44
infinite-tsukuyomi | dark #a81a2a | fullmoon:#d83a4a eye/ripples:#e04a5a@c*.7 roots:#d8c8b0@b*1.6 who/madara@104,104,.44
rinne-sharingan | dark #a81a2a | eye/ripples:#e03a4a
byakugan | plain #7a6ab8 | eye/pale:#e8e0f8 who/hinata@-104,104,.44
gentle-fist | waves #5a6ab8 | palm:#f0d0b8 miniorbs:#8ad8ff@c*1 who/hinata@-104,104,.44
eight-trigrams-64-palms | plain #3a6a8a | yinyang who/neji@0,66,.52 num/64:white@tr
eight-trigrams-rotation | speed #2a7ab8 | tornado:#8ad8ff who/neji@0,40,.56
rinnegan | dark #6a4aa8 | eye/ripples:#b8a0e8 who/nagato@-104,104,.44
deva-path | impact #7a5aa8 | palm:#f0d0b0 wave_rings:#d8c8ff@c*1 who/pain@-104,104,.44
chibaku-tensei | dark #3a2a5a | planet_rock:#8a7a68 rock@bl rock@tr rock@br who/pain@0,108,.48
preta-path | dark #5a7ab0 | barrier:#a8c8f0 palm:#f0d0b0@0,10,.8
asura-path | impact #8a5a3a | cannon gear@br gear@tl missile@tr
human-path | dark #4a7a9a | palm:#f0d0b0@0,50,.9 soul:#a8e0ff@0,-60,.8
animal-path | rays #8a5a7a | seal:#1c1822 beast/dog:#8a7a70:#b8a0e8@c*.8
naraka-path | dark #7a3a5a | demon_king
outer-path | dark #5a4a8a | needles:#26242e chain:#3a3848@b*1.4 eye/ripples:#b8a0e8@t*1.3 who/nagato@-104,104,.44
katon-fireball | speed #c8401a | fireball:#ff7a2a who/sasuke@-96,100,.44
katon-phoenix-sage-fire | speed #c84a1a | fireball:#ff7a2a@-60,-50,.7 fireball:#ff9a3a@70,-20,.6 fireball:#ff7a2a@-10,80,.7 who/sasuke@-104,104,.44
katon-dragon-flame | impact #b8301a | beast/dragon:#ff7a2a:yellow fire:#ff9a3a@b*1.8
katon-great-fire-annihilation | speed #b8281a | fire:#ff6a1a@bg*.9 fire:#ffa03a@bl*1.6 fire:#ffa03a@br*1.6 who/madara@0,108,.48
suiton-water-dragon | speed #1f6ab8 | beast/dragon:#4aa8e8:yellow wave:#6ac0f0@b*1.7 who/zabuza@-104,104,.44
suiton-water-prison | aura #2a7ab8 | barrier:#7ac8f0 person:#4a5a7a@c*.7 who/zabuza@-104,104,.44
suiton-wall | speed #2a7ac0 | wave:#4aa8e8 wave:#8ad0f4@b*1.6 who/tobirama@-104,104,.44
suiton-great-shark | speed #1f5a9a | beast/shark:#4a90d0 wave:#6ac0f0@b*1.7 who/kisame@-104,104,.44
suiton-hiding-mist | plain #7a94a8 | cloud:#d8e4ec@tl*1.8 cloud:#d8e4ec@br*1.8 who/zabuza@0,20,.62 cloud:#eef4f8@b*2
suiton-exploding-wave | impact #1f6ab0 | wave:#4aa8e8@bg*.9 blast:#d8f4ff@tr who/kisame@-104,104,.44
hydrification | aura #4a9ad8 | drop:#7ac8f0 who/suigetsu{skin=#8ad0f0}@0,40,.62
doton-earth-wall | plain #9a6a3a | bigwall:#b08a5a@c*.9 rock@bl rock@br who/hiruzen@0,108,.48
doton-swamp | dark #5a4a2a | mud:#6a5238@c*1.1 bubbles:#a08a5a@tr who/jiraiya@-104,104,.44
doton-rock-section-cane | impact #a07a3a | rockpillars:#b88a5a rock@br
raiton-thunderbolt | speed #c8a01a | bolt:#ffe45a
raiton-armor | aura #2a7ad8 | bolts:#a8e8ff@bg*.9 who/a{+aura:#6ac8ff}@c
raiton-false-darkness | dark #3a4a8a | bolt:#a8d8ff spear:#c8e8ff@tl*1.4 spear:#c8e8ff@br*1.4 who/kakuzu@-104,104,.44
raiton-four-pillar-bind | speed #3a5a9a | rockpillars:#8a8a94 bolts:#ffe45a@c*1
futon-breakthrough | speed #4a9a7a | wind:#d8f4e8 who/orochimaru@-104,104,.44
futon-vacuum-wave | speed #5a9a9a | blade_wind:#e0f8f4 slashes:#ffffff@tr who/danzo@-104,104,.44
futon-vacuum-sphere | speed #4a9a8a | orb:#d8f8f0@-50,-40,.7 orb:#d8f8f0@70,0,.6 orb:#d8f8f0@-10,80,.55 wind:white@b who/danzo@-104,104,.44
mokuton-wood-clone | plain #7a5a3a | who/yamato{skin=#b88a5a;eyes=black}@-50,20,.62 tree:#4f9a48@84,0,.9
mokuton-wood-dragon | rays #6a7a3a | beast/dragon:#9a6a3a:yellow leaves:#7ac05a@bl leaves:#7ac05a@br who/hashirama@0,108,.48
mokuton-four-pillars | plain #7a6a4a | cage:#a87a4a who/yamato@-104,104,.44
mokuton-deep-forest | rays #3a7a3a | bigtrees who/hashirama@0,44,.54 roots:#8a6038@b*1.6
hyoton-ice-mirrors | plain #5aa8d0 | mirrors who/haku@0,50,.5
shikotsumyaku | rays #8a4a6a | bones@c*1.05 who/kimimaro@0,50,.54 spikes:#f4eee0@b*1.6
sand-manipulation | speed #b88a4a | sand:#d8b070 shield:#d8b070@c*.7 who/gaara@-104,104,.44
sand-coffin | dark #a87a3a | hand_sand:#d8b070 who/gaara@-104,104,.44
magnet-release | waves #4a5a9a | magnet darkorbs:#5a5a6a@c*1.05 who/rasa@-104,104,.44
lava-release | impact #b8401a | lava:#ff6a2a who/kurotsuchi@-104,104,.44
boil-release | plain #b85a4a | smoke:#f0d8d0 drop:#f07a5a@b*1.4 mouth:#c83a4a@t*.9 who/mei@-104,104,.44
explosion-release | impact #d8701a | explosion:#ffa03a fist:#e8b088@b*1.3 who/gari@-104,104,.44
storm-release | dark #3a5ab0 | cloud:#5a6a8a@0,-60,1.3 thinbeam:#8ad8ff@-60,60,.9,60 thinbeam:#8ad8ff@20,70,.9,60 thinbeam:#8ad8ff@90,60,.9,60 who/darui@-104,104,.44
dust-release | aura #a8a8c8 | cube:#f0f4ff orb:#ffffff@c*.45 who/onoki@-104,104,.44
kagemane | plain #6a8aa0 | person:#1c1822@76,30,.86 who/shikamaru@-66,28,.56 line_shadow@0,122,1
shadow-sewing | plain #7a6a9a | threads:#1c1822 person:#c8b088@c*.7 needles:#1c1822@b*1.3 who/shikamaru@-104,104,.44
multi-size | impact #d8903a | who/choji@0,30,1.02 houses@-126,130,.34 houses@126,130,.34
calorie-control | aura #d86a3a | arm:#f0c0a0 butterfly:#7ad0ff@tr*1.3 who/choji@104,104,.44
butterfly-mode | aura #3a8ad8 | butterfly:#7ad8ff who/choji@0,50,.6
mind-body-switch | waves #7a5ab8 | who/ino@-60,40,.6 soul:#c8b0ff@70,-30,.8 clasp@t*.9
mind-body-disturbance | waves #8a5aa8 | brain:#f0a0b8 bolts:#e8c0ff@c*1 swap:#ffe45a@b who/ino@-104,104,.44
insect-jamming | dark #3a4a2a | beast/insect:#5a4a3a@c*.8 darkorbs@c*1.15 who/shino@-104,104,.44
fang-passing-fang | speed #b86a3a | tornado:#d8c0a0@-60,-10,1,-30 tornado:#d8c0a0@70,30,1,30 beast/dog:white@br*1.3 who/kiba@-104,104,.44
adamantine-sealing-chains | aura #c8983a | chains:gold who/kushina@0,44,.56
reaper-death-seal | dark #5a2a6a | reaper dagger@br*1.4 who/minato@-104,104,.44
four-symbols-seal | plain #a84a3a | seal:#1c1822 scroll@br who/minato@-104,104,.44
evil-sealing-method | plain #8a3a3a | tag seal:#c8303a@c*.7 who/kakashi@-104,104,.44
eight-trigrams-seal | plain #c8783a | spiral:#1c1822 seal:#1c1822@c*1.05 who/minato@-104,104,.44
mystical-palm | aura #3aa86a | palm:#f0d0b8 orb:#8af0b0@0,-30,.7 who/sakura@-104,104,.44
yin-seal-release | aura #7a4ab8 | who/tsunade{+forehead_tattoo:#7b4ab0} diamond:#8a5ac8@tr
creation-rebirth | aura #5a9a6a | heart:#e86a8a plus:#5ad07a@br sparkle:white@tl who/tsunade@-104,104,.44
healing-technique | aura #3aa86a | plus:#5ad07a palm:#f0d0b8@br*1.4 who/sakura@-104,104,.44
hiraishin | speed #c89a1a | kunai:#c6cdd9 bolts:#ffe45a@c*1 dashes:white@b who/minato@-104,104,.44
sage-mode-toad | aura #c8702a | who/naruto{eyes=yellow;+eye_shadow:#e07a2a} beast/frog:#5a9a4a@br*1.3
sage-mode-snake | aura #5a8a5a | who/kabuto{eyes=yellow;+eye_shadow:#7a4ab0} beast/snake:white@br*1.3
sage-mode-six-paths | aura #d8b03a | who/naruto{eyes=gold;clothes=cloak;outfit=#f8c83a;+aura:gold} darkorbs@c*1.15
toad-oil-flame-bullet | speed #c84a1a | beast/frog:#d8603a@0,-20,.9 fire:#ff8a2a@b*1.9 who/jiraiya@-104,104,.44
tailed-beast-ball | dark #6a2a7a | orb_black miniorbs:#e04a6a@c*1.1 who/kurama@-104,104,.44
kurama-chakra-mode | aura #e08a1a | beast/fox:#f0802a:red@0,-40,1 who/naruto{hair=#ffd84a;clothes=cloak;outfit=#f8b83a;eyes=orange}@0,100,.52
edo-tensei | dark #5a6a5a | coffin scroll@br who/kabuto@-104,104,.44
living-corpse-reincarnation | dark #7a3a8a | beast/snake:white:yellow who/orochimaru@br*1.6
cursed-seal-heaven | aura #8a5ab0 | seal3:#1c1822 who/sasuke@-104,104,.44
truth-seeker-orbs | aura #8a7ab8 | darkorbs orb_black@c*.55 who/hagoromo@-104,104,.44
indra-arrow | impact #5a2ab0 | bow:#8a5af0 arrow:#ffe45a@c*1 bolts:#c8a0ff@c*1 who/sasuke@-104,104,.44
raikiri | speed #2a5ab8 | bolts:#a8e8ff@bg*.85 who/kakashi@-60,40,.56 orb:#d8f4ff@80,30,.7
kirin | dark #2a4a9a | beast/dragon:#8ad8ff:white bolt:#ffe45a@tr*1.2 bolt:#ffe45a@tl*1.2 who/sasuke@0,108,.48
lightning-lariat | speed #2a6ad8 | arm:#8a5a3a bolts:#a8e8ff@c*1.05 who/a@104,104,.44
blaze-kagutsuchi | dark #4a1a3a | blackfire sword:#26242e@br*1.5 who/sasuke@-104,104,.44
puppet-technique | dark #6a4a3a | puppet threads:#8ad8ff@t*1.4 who/kankuro@-104,104,.44
chakra-threads | dark #3a5a8a | palm:#f0d0b8@0,-50,.8 threads:#8ad8ff@0,60,1 who/sasori@-104,104,.44
front-lotus | speed #3a9a5a | tornado:#c8f0d0 kick:#2f8a4a@tr who/rock-lee@0,70,.56
night-guy | impact #b81a1a | beast/dragon:#e03a2a:yellow@0,-34,1 who/guy@0,100,.5
twin-lion-fists | speed #2a6ac0 | beast/lion:#6ab8f0:white@-84,-6,.72 beast/lion:#6ab8f0:white@84,-6,.72 who/hinata@0,70,.52
eight-trigrams-vacuum-palm | speed #4a7ab8 | palm:#f0d0b8 impact:#d8f0ff@c*1 who/neji@-104,104,.44
bansho-tenin | waves #7a5aa8 | palm:#f0d0b0 arrow_down:#c8b0f0@0,-120,.5 rock@br rock@tl who/pain@-104,104,.44
tailed-beast-mode | aura #d8781a | beast/fox:#f8a83a:red tails:#f8b84a@b*1.4
sexy-technique | plain #e070a0 | smoke:white hearts:#f05a8a who/tsunade{-;+heart_blush}@0,50,.6
tenseigan | dark #2a7ab8 | eye/flower:#6ad0ff who/toneri@-104,104,.44
karma | aura #8a5ac0 | diamond_mark:#1c1822 palm:#f0d0b8@b*1.4 who/kawaki@-104,104,.44
scorch-release | rays #c8581a | orb:#ff8a3a@-60,-40,.7 orb:#ff8a3a@70,-20,.7 orb:#ffb03a@0,70,.8 who/pakura@-104,104,.44
wind-cyclone-scythe | speed #5a9a8a | bandit_fan:#6a5ab0@-40,0,1 blade_wind:#e0f8f4@70,20,1 who/temari@-104,104,.44
frog-kata | speed #5a9a3a | fist:#f0c8a8 beast/frog:#6aa84a@br*1.4 impact:#ffe0a0@tl who/naruto@-104,104,.44
hell-viewing | dark #6a1a3a | scream eye/tomoe:#d82a3a@t leaves:#7a3a3a@br who/kakashi@-104,104,.44
dance-of-crescent-moon | dark #3a4a9a | moon:#f0ecc8 katana@0,30,1.1 persons:#5a6a9a@b*1.2 who/hayate@0,108,.48
vanishing-rasengan | speed #6a8ab8 | rasengan:#a8d8ff dashes:white@c*1 who/boruto@-104,104,.44
compressed-rasengan | impact #3a5ab8 | rasengan:#8a7aff@c*.6 rings:#c8c8ff@c*1 who/boruto@-104,104,.44
karma-resurrection | aura #8a6ac8 | diamond_mark:#1c1822@t*1.6 who/momoshiki@0,50,.66
jougan | dark #2a7a9a | eye/hex:#5ad0f0 who/boruto@-104,104,.44
shrinking-jutsu | plain #6a5a4a | person:#8a7a9a@-60,0,1 arrow_right:#ffe45a@30,60,.4 person:#8a7a9a@96,90,.3 who/isshiki@-104,104,.44
daikokuten | rays #8a8aa8 | cube:#26242e cube:#3a3848@tl cube:#3a3848@br who/isshiki@-104,104,.44
claw-marks | aura #a87ab0 | claws:#1c1822 palm:#e8c8b8@br*1.3
snake-sage-mode | aura #6a8ab0 | who/mitsuki{+horn_single;+aura:#a8d8f0} beast/snake:white@br*1.3
kote | plain #5a7a8a | gauntlet scroll@br
magnet-iron-sand | speed #8a90a8 | fist:#4a4a5a sand:#3a3a48@b*1.6 who/third-kazekage@-104,104,.44
cat-claws | speed #c87a4a | claws:#ffe0a0 paw:#c89a6a@br*1.5 who/tamaki@-104,104,.44
mokuton-bind | plain #6a7a4a | roots:#9a6a3a person:#5a6a8a@c*.7 threads:#9a6a3a@c*.9 who/yamato@-104,104,.44
quicklime-jet | speed #a8a090 | mud:#e8e4d8 drop:#f4f0e8@tr*1.2 drop:#f4f0e8@tl
baryon-mode | aura #c8301a | who/naruto{hair=#e8602a;style=wild;eyes=red;clothes=cloak;outfit=#d8401a;+aura:orange}
amenotejikara | speed #5a4a9a | swap:#c8a8ff eye/ripples:#b8a0e8@t*1.3 kunai@br who/sasuke@-104,104,.44
morning-peacock | impact #c8501a | peacock:#ff8a2a fist:#f0c8a8@b*1.3 who/guy@-104,104,.44
daytime-tiger | impact #2a6ab8 | beast/tiger:#d8f0ff:#4ac8ff impact:#a8e0ff@b*1.4 who/guy@-104,104,.44
dynamic-entry | speed #3a9a5a | kick:#2f8a4a impact:#ffe45a@tr*1.4 who/guy@104,104,.44
leaf-whirlwind | speed #4a9a4a | kick:#2f8a4a leaves:#7ac05a@tl*1.3 wind:#e0f8e0@b*1.4 who/rock-lee@104,104,.44
human-bullet-tank | speed #c86a3a | wheel_ball:#a83030 dashes:white@c*1 who/choji@-104,104,.44
chidori-sharp-spear | speed #2a4a9a | thinbeam:#8ad8ff@c*1.2 bolts:#c8f0ff@c*.9 who/sasuke@-92,84,.48
odama-rasengan | speed #1f5fb8 | rasengan:#5ab8ff@0,-40,1.55 who/naruto@0,104,.52
wood-true-thousand-hands | rays #8a6a2a | thousand_hands who/hashirama@-104,104,.44
rashomon | dark #8a2a2a | biggate:#a8483a who/orochimaru@-104,104,.44
yin-release | dark #3a2a5a | moon:#d8c8f0 smoke:#5a4a7a@b*1.6
yang-release | rays #d8982a | sun:#ffd84a plus:#ffffff@c*.4
yin-yang-release | aura #6a6a8a | yinyang
multi-shadow-clone | speed #e0701a | who/naruto@-124,-70,.34 who/naruto@0,-90,.34 who/naruto@124,-70,.34 who/naruto@-80,10,.44 who/naruto@80,10,.44 who/naruto@0,90,.54
tsuga | speed #b87a4a | tornado:#e0c8a8@c*1.1 claws:#ffe0a0@br*1.4 who/kiba@-104,104,.44
body-pathway-derangement | impact #7a5ab8 | bolts:#c8b0ff@bg*.8 person:#8a7ab0@c*.9 brain:#f0a0b8@t*.9 who/tsunade@-104,104,.44
mind-body-switch-reversal | waves #a85a8a | swap:#ffb0d8 who/ino@br*1.7 soul:#e8c0ff@tl*1.2
perfect-susanoo | aura #3a2ab0 | wings:#6a5af0 armorhelm:#6a5af0@c*.9 katana:#c8c0ff@br*1.4 who/madara@-104,104,.44
`;
export const emblems = `
=clan-uzumaki | disc #c8582a | spiral:white who/naruto@-104,104,.42
=clan-uchiha | disc #26263a | fanround:#d8323a:white who/sasuke@-104,104,.42
=clan-hyuga | disc #e8e4f4 | eye/pale:#e8e0f8 flame_mark:#c8303a@t who/hinata@-104,104,.42
=clan-nara | shield #3a5a4a | beast/deer:#a8743a@0,6,1.05 who/shikamaru@-104,104,.42
=clan-akimichi | disc #b8402a | butterfly:#ffd84a arm:#f0c8a0@b who/choji@-104,104,.42
=clan-yamanaka | disc #6a4aa8 | flower:#c8a8ff who/ino@-104,104,.42
=clan-aburame | hex #3a4a3a | beast/insect:#5a5040@0,6,1 who/shino@-104,104,.42
=clan-inuzuka | disc #8a5a3a | beast/dog:white@0,8,1.1 fangs_red:#c8303a@b who/kiba@-104,104,.42
=clan-senju | shield #5a7a4a | tree:#6ab85a who/hashirama@-104,104,.42
=clan-sarutobi | disc #a8602a | beast/monkey:#d8b48a@0,8,1.05 who/hiruzen@-104,104,.42
=clan-hatake | diamond #5a6a8a | scarecrow who/kakashi@-104,104,.42
=clan-kaguya | hex #6a3a5a | bones:#f4eee0 who/kimimaro@-104,104,.42
=clan-hozuki | disc #2a7ab8 | drop:#8ad8ff wave:#6ac0f0@b who/suigetsu@-104,104,.42
=clan-hoshigaki | shield #2a5a8a | beast/shark:#6a9ac8@0,8,1 who/kisame@-104,104,.42
=clan-yuki | hex #5aa8d8 | snow:white who/haku@-104,104,.42
=clan-kazekage | shield #a8783a | gourd:#d8b070 who/gaara@-104,104,.42
=clan-otsutsuki | disc #d8d0e8 | horns_moon:#8a7ab8 who/kaguya@-104,104,.42
=clan-terumi | disc #b8482a | lava:#ff7a2a smoke:#f0e0d8@t who/mei@-104,104,.42
=clan-kurama-genjutsu? | disc #5a3a6a | eye/spiral:#c86ae0 brush:#f0c0ff@b
=clan-fuma | disc #4a5a6a | shuriken:#d8dce8
=clan-jugo | diamond #8a5a3a | seal3:#e8a05a who/jugo@-104,104,.42
=clan-shimura? | shield #4a4a4a | roots:#8a7a5a who/danzo@-104,104,.42
=clan-yuhi? | disc #a82a3a | eye/flower:#e03a4a petals:#f8a8c0@b who/kurenai@-104,104,.42
=clan-maito | shield #2f8a4a | fist:#f0c8a8 leaf:#8ad05a@t who/guy@-104,104,.42
=clan-katou? | disc #6a9ab8 | soul:#c8ecff who/dan-kato@-104,104,.42
=faction-akatsuki | none #3a1420 | redcloud:#d8303a who/itachi@-104,104,.42
=faction-allied-shinobi | cloth #4a6a9a | plate_nin:#d8dce8 who/naruto@-104,104,.42
=faction-anbu | shield #3a3a4a | mask_cat who/kakashi@-104,104,.42
=faction-root | shield #3a4038 | roots:#8a7a5a mask_cat@t who/danzo@-104,104,.42
=faction-konoha-police | shield #3a4a7a | star:gold shuriken:#d8dce8@b who/fugaku@-104,104,.42
=faction-ninja-academy | disc #c88a3a | school book:#4a7ab8@b who/iruka@-104,104,.42
=faction-medical-corps | disc #e8f4ec | plus:#e04a4a leaf:#4aa85a@b who/sakura@-104,104,.42
=faction-sensor-division | disc #3a6a8a | eye/ripples:#8ae0ff who/ao@-104,104,.42
=faction-intelligence-division | shield #5a4a7a | scroll magnifier@b who/ibiki@-104,104,.42
=faction-five-kage | none #c8a03a | who/gaara@-116,-6,.44 who/a@116,-6,.44 who/tsunade@-64,60,.5 who/mei@64,60,.5 who/onoki@0,90,.5
=faction-seven-swordsmen | shield #3a5a7a | swords_field:#d8dce8 cloud:white@b who/zabuza@-104,104,.42
=faction-sound-four | none #6a3a7a | who/tayuya@-104,-20,.5 who/sakon@104,-20,.5 who/kidomaru@-50,60,.56 who/jirobo@60,64,.56
=faction-taka | none #4a4a8a | who/suigetsu@-104,10,.52 who/jugo@104,10,.52 who/sasuke@0,-20,.52 who/karin@0,90,.5
=faction-sannin | none #6a8a4a | who/orochimaru@-100,10,.6 who/tsunade@100,10,.6 who/jiraiya@0,50,.7
=faction-akatsuki-original | none #3a4a6a | who/konan@-100,10,.6 who/nagato@100,10,.6 who/yahiko@0,50,.7
=faction-konoha-12 | none #3a8a4a | who/sasuke@-100,-10,.56 who/sakura@100,-10,.56 who/naruto@0,50,.7
=faction-konoha-11 | none #4a9a5a | who/shikamaru@-100,-10,.56 who/hinata@100,-10,.56 who/rock-lee@0,50,.7
=faction-ino-shika-cho | none #7a5a9a | who/ino@-100,10,.6 who/choji@100,10,.6 who/shikamaru@0,40,.68
=faction-suna-siblings | none #b8883a | who/temari@-100,10,.6 who/kankuro@100,10,.6 who/gaara@0,50,.7
=faction-pains-six-paths | none #5a3a6a | eye/ripples:#b8a0e8@0,-90,1 who/pain@0,60,.76
=faction-tailed-beasts | none #a8482a | who/matatabi@-104,-10,.56 who/gyuki@104,-10,.56 who/kurama@0,40,.76
=faction-fourth-war-reanimated | none #3a4a3a | coffin@-90,-20,.9 coffin@90,-20,.9 coffin@0,30,1.1 who/kabuto@0,110,.44
=faction-kazekage-guard | shield #a8783a | sand:#d8b070 shield:#e8d0a0@t who/baki@-104,104,.42
=faction-kumo-team-samui | none #3a6a9a | who/samui@-100,10,.6 who/karui@100,10,.6 who/omoi@0,50,.7
=faction-six-paths-sages | none #5a5a9a | sun:gold@-80,-30,.9 moon:#d8e0ff@80,30,.9 
=faction-sound-village | disc #7a5a9a | note:white who/orochimaru@-104,104,.42
=faction-kara | hex #4a2a5a | roman:#c8a8e0 who/isshiki@-104,104,.42
=faction-twelve-guardian-ninja | shield #a83a2a | flame_mark:#ffb04a num/12:white@b who/asuma@-104,104,.42
=faction-white-zetsu-army | none #4a7a4a | who/zetsu{hair=lime;skin=white}@-104,-10,.52 who/zetsu{hair=lime;skin=white}@104,-10,.52 who/zetsu{hair=lime;skin=white}@0,50,.66
=faction-funato | flag #2a4a7a | anchor:white who/araumi@-104,104,.42
=faction-jashin-cult | none #7a1a2a | triangle_circle:#e03a4a who/hidan@-104,104,.42
=faction-kaminarimon | hex #3a6ab8 | bolt:#ffe45a gear@b
`;
export const places = `
konoha | town/day | monument@up*1.55 hokagetower@0,30,.72 houses@ll houses@rr tree@bl*.8 tree@br*.8
suna | desert/day | suna
kiri | shore/mist | kiri
iwa | rocks/day | iwa
kumo | sky/day | kumo*1.05
ame | city/storm | ame*1.05
oto | field/dark | cave note:#c8a8e0@tr
kusa | field/green | houses mushroom@rr bamboo@ll
taki | forest/day | waterfall tree@ll tree@rr
yu | town/dawn | pool/steam houses@ll houses@rr
uzushio-ruins | shore/mist | temple:#a8a498 spiral:#c8582a@tr rock@ll rock@rr
hoshi | rocks/night | star:gold@t*1.6 houses crater@b*1.2
yuki | snow/day | castle snow:white@tl pines@rr
sora | sky/day | castle:#c8b890:#8a6a4a@0,-20,.9 houses@ll houses@rr
valley-of-end | rocks/day | valleyend
forest-of-death | forest/dark | bigtrees*1.2 beast/snake:#5a7a4a@rr centipede@ll
mt-myoboku | forest/green | beast/frog:#e0803a@c leaf@tl fountain@rr
ryuchi-cave | cave | beast/snake:white@c cave@ll
shikkotsu-forest | forest/mist | slug bigtrees@bg*.9
mountains-graveyard | rocks/dark | ribs skull@rr
samurai-bridge | rocks/day | bridge*1.2 pines@ll
kannabi-bridge | forest/day | bridge_stone*1.2 explosion@tr*1.2
naruto-bridge | sea/dawn | bridge_stone*1.35 gull:white@tl
orochimaru-hideout | cave #4a5a4a | corridor candle@l*.6 beast/snake:white@rr
akatsuki-hq | cave #4a3a4a | gedo redcloud@tr
akatsuki-rivers | cave #3a4a5a | tag/seal cave@bg*.8
fourth-war-battlefield | war/red | swords_field@c flag:#d83a3a@ll flag:#3a6ad8@rr
turtle-island | sea/day | beast/turtle:#5a8a5a@c palmtree@0,-90,.6
five-kage-meeting | hall #6a7a8a | table_round lantern@tl lantern@tr
kaguya-dimensions | rift | pyramid:#e8c07a@ll ice:#a8dcf0@rr fire@b*1.4 planet@t*1.4
shimo | ice/day | houses pines@ll pines@rr
tea | field/day | teafield cups_tea@tr
tori | field/dawn | beast/bird:#c87a4a@c houses@rr
demon | rocks/purple | temple:#6a5a7a devil@t*1.2
mountains | mountains/day | rockpillars houses@rr*.8
forests | forest/day | tree pines@ll pines@rr
valleys | rocks/day | waterfall river@b*1.8
sea | sea/day | island boat@rr
claws | shore/sunset | claws@tr*1.5 island
fangs | mountains/dawn | fangs@tr*1.4 houses
ricefields | field/gold | ricefield houses@rr
konoha-hokage-residence | town/day | monument@up*1.2 hokagetower*1.1 tree@ll tree@rr
konoha-ichiraku | town/sunset | counter:#d8583a bowl@b*1.5 lantern@l*.6 lantern@r*.6
konoha-academy | field/day | school*1.1 tree@ll swing@rr
konoha-training-7 | field/day | log@l*.8 log_post log@r*.8 tree@rr
konoha-uchiha-district | town/sunset | houses:#5a5a7a fanround@tr*1.4 houses@ll houses@rr
konoha-hyuga-compound | town/day | mansion:#d8d8e0 bamboo@ll eye/pale:#e8e0f8@tr
konoha-nara-forest | forest/day | beast/deer:#a8743a@c tree@ll tree@rr
konoha-hospital | town/day | hospital*1.1 tree@ll
konoha-main-gate | forest/day | gate_big:#4a9a5a leaf@tr
konoha-memorial | field/sunset | stele:#3a5a8a flower@b*1.2
konoha-monument | mountains/day | monument*1.3
konoha-anbu-hq | cave #4a4a5a | mask_cat corridor@bg
konoha-exam-arena | field/day | arena*1.15
konoha-training-3 | field/day | log_post@l log_post log_post@r stele@rr*.7
konoha-yamanaka-shop | town/day | counter:#8a5ac0 flower@l*.5 flower:#8ad0ff@c*.4 flower:#ffd84a@r*.5
konoha-central-street | town/day | market*1.1 houses@ll houses@rr
konoha-intelligence | hall #5a4a6a | shelves scroll@br*1.4 magnifier@bl*1.4
konoha-cemetery | field/mist | tombs tombs@ll tombs@rr
konoha-hospital-2 | town/dawn | hospital leaf@tr plus:#e04a4a@tl
konoha-mission-room | room #a87a4a | desk scroll@t*1.5
konoha-bbq | room #a84a3a | grill meat@tr meat@tl
suna-kazekage-office | desert/sunset | sunaoffice*1.15
suna-main-gate | rocks/day #d8a86a | cliffgate
suna-academy | desert/day | school:#e0c080 kunai@tr
suna-puppet-workshop | room #a8825a | puppet gears@tr hammer@bl*1.3
suna-hospital | desert/day | hospital domehouses@rr
suna-council | hall #a8784a | table_round statues@bg*.7
suna-desert-outskirts | desert/gold | dunes cactus@rr*.8
kiri-mizukage-office | shore/mist | kiri*1.3 drop@tr
kiri-academy | field/mist | school:#a8c0c8 blood@tr
kiri-harbor | shore/mist | dock boat@rr
kiri-swordsmen-hall | hall #4a6a7a | swords_field cleaver@tr
kiri-training | shore/mist | log_post wave@rr
kiri-prison | cave #3a5a6a | cell/person
iwa-tsuchikage-office | rocks/sunset | iwa*1.25
iwa-central-plaza | rocks/day | fountain houses:#b89a7a@ll houses:#b89a7a@rr
iwa-academy | rocks/day | school:#c8a884 rock@rr
iwa-cliffside-gate | rocks/gold | cliffgate:#a87a5a
iwa-training | rocks/day | rockpillars fist@tr
kumo-raikage-office | sky/gold | kumo*1.3
kumo-main-tower | sky/storm | rockpillars@bg tower:#e8dcc0:#3a6ab0*1.15
kumo-training | mountains/storm | rockpillars bolt@t*1.8
kumo-academy | sky/day | school bolt@tr
kumo-mountain-paths | mountains/day | stairs cloud@ll cloud@rr
ame-central-tower | city/storm | ame/pain*1.25
ame-bridges | city/storm | bridge_stone:#7a8494*1.2 skyline@bg*.8
ame-orphan-hideout | field/storm | house_small umbrella_paper@rr
ame-konan-quarters | room #6a6a9a | bed paper@tr flower:#f4f4ff@tl
oto-lab-main | lab #3a5a5a | pod_tank@l pod_tank@r desk@c*.8
oto-cells | cave #4a4a5a | cell/person cell@ll cell@rr
oto-training | hall #5a4a6a | bolt katana@c beast/snake:white@rr
oto-sound-base | snow/dark | cave note@tr
uzu-ruins-center | shore/sunset | ruins spiral:#c8582a@tr
uzu-sealing-shrine | field/sunset | sanctuary:#5a7ab0 seal@tr
uzu-whirlpool | sea/storm | whirlpool*1.4
taki-hidden-access | forest/day | waterfall cave@0,40,.5
taki-hero-water | cave #3a7a8a | pool sparkle@t*1.6 waterfall@bg*.8
taki-center | forest/green | houses tree_giant@bg waterfall@rr
konoha-naka-shrine | forest/sunset | sanctuary fanround@tr
konoha-hot-springs | town/dawn | pool/steam bamboo@ll houses@rr
konoha-root-hq | cave #3a4038 | roots@bg bridge_stone mask_cat@tr
tanzaku-town | town/gold | castle:#f0ead8:#4a6a9a lantern@tl lantern@tr
hozuki-castle | sea/dark | fortress:#5a5a6a fire@b*1.2
iron-capital | snow/day | castle:#8a8a98:#3a4a5a katana@tr
konoha-senju-compound | forest/day | mansion:#d8c8a0 tree@ll tree@rr
konoha-orphanage | field/day | house_big tree@ll ball_play@br*1.2
snow-castle | snow/dawn | castle:#c8d8e8:#4a7ab0*1.1 pines@ll
`;
export const arcs = `
pre-series | war/sunset | who/hashirama@wl who/madara@wr
prologue | shore/mist | bridge@c*1.3 who/zabuza@wl*.9 who/haku@wr*.9
chunin-exams | hall #6a7a5a | scroll@up who/rock-lee@wl who/gaara@wr
konoha-crush | town/red | beast/snake:#8a6ab8@0,-10,.95 who/orochimaru@w1 who/hiruzen@w2
search-tsunade | town/gold | rasengan@up who/jiraiya@wl who/tsunade@wr
sasuke-retrieval | rocks/storm | waterfall@up who/naruto@wl who/sasuke@wr
kazekage-rescue | desert/sunset | who/gaara@wc who/deidara@w1 who/sasori@w2
tenchi-bridge | forest/mist | bridge@up who/sai@wl who/yamato@wr
akatsuki-suppression | field/storm | redcloud@up who/hidan@w1 who/kakuzu@w2 who/shikamaru@wc
itachi-pursuit | forest/night | eye/tomoe:#e03a3a@up who/sasuke@wl who/itachi@wr
jiraiya-gallant | city/storm | who/jiraiya@wl who/pain@wr
fated-brothers | rocks/night | fire:#26242e@up who/itachi@wl who/sasuke@wr
pain-assault | town/red | crater@c*1.4 who/pain@wr who/naruto{look=sage}@wl
five-kage-summit | snow | who/gaara@w1 who/a@w2 who/mei@wl*.86 who/onoki@wr*.86
fourth-war-countdown | war/dawn | plate_nin@up who/naruto@wl who/killer-b@wr
fourth-war | war/red | swords_field@up who/kabuto@wl who/madara@wr
fourth-war-climax | war/dark | who/madara@wc moon:#e03a4a@tr*1.4 who/obito@w1
ten-tails-jinchuriki | war/purple | seal3:#ffffff@ur who/obito@wc
kaguya-final | rift | who/kaguya@wc eye/ripples:#e03a4a@tl*1.6
final-battle | rocks/dark | waterfall@up statues@c*1.4 who/naruto@wl*.9 who/sasuke@wr*.9
post-war | town/day | monument@up who/kakashi@wc
the-last | space | moon:#f4ecd0@ul*1.6 who/naruto@wl who/hinata@wr
naruto-hokage | town/gold | monument@up who/naruto{look=hokage}@wc
momoshiki | field/red | arena@up who/momoshiki@wr who/boruto@wl
kara-actuation | lab | roman:#c8a8e0@up who/kawaki@wl who/isshiki@wr
vessel | rift | who/isshiki@wc
code-omnipotence | town/purple | who/code@wl who/eida@wr
mujina-bandits | forest/sunset | who/boruto@wl mask@wr*.8 coin@b
mitsuki-disappearance | forest/night | beast/snake:#c8e0f0@wr*1.1 who/mitsuki@wl
academy-mission | field/green | school@up who/boruto@wl fan@wr*.6
funato-war | sea/storm | ship:#6a4a3a:#c84a3a@c anchor@br*1.4
two-blue-vortex | field/purple | rasengan@ur who/boruto@wl who/kawaki@wr
`;
export const nations = `
fire | forest/day | monument@up*1.25 hokagetower@0,34,.62 houses@ll houses@rr fire@tl*1.2
wind | desert/day | suna@c*.86 tornado:#e8d0a0@ll fan4@tr*1.1 cactus@rr
water | sea/mist | island@ll*1.2 island@rr*1.2 kiri@c*.72 drop:#4a9ae0@tl
earth | rocks/day | iwa@c*.86 rockpillars@ll boulder@rr mountain:#a87a4a@tl*.9
lightning | mountains/storm | kumo@c*.9 bolt:#ffe45a@tl*1.4 bolt:#ffe45a@tr*1.4
rain | city/storm | ame@c*.86 umbrella_paper@rr drop:#8ac0e8@tl who/nagato@-116,26,.42
sound | field/dark | cave@c*.9 beast/snake:white@rr note:#c8a8e0@tl note:#c8a8e0@tr who/orochimaru@-116,26,.42
frost | snow/mist | mountain@bg*.7 houses:#d8e0ea pines@ll pines@rr snow:white@tl
grass | field/green | mushroom@c*.8 bamboo@ll bamboo@rr leaves:#7ac05a@tr houses@b*1.2
waterfalls | forest/day | waterfall*1.1 longtree@ll tree@rr drop:#6ac0f0@tl who/fu@116,26,.42
hotwater | town/dawn | pool/steam*1.1 houses@ll pagoda@rr
iron | snow/day | fortress:#8a94a8 pines@ll katana@rr who/mifune@-116,26,.42
waves | sea/mist | bridge_stone*1.3 boat@ll houses@rr*.8 who/tazuna@-116,26,.42
rivers | forest/day | river*1.25 cave@ll redcloud@tr who/deidara@116,26,.42
ricefields | field/gold | ricefield*1.2 houses@ll houses@rr beast/snake:#c8c0d8@tr
bears | rocks/night | mountain@bg*.7 beast/bear:#6a4a34@c star:gold@tl*1.2 houses@rr
mountains | mountains/day | mountain*1.2 rockpillars@ll pine@rr
forests | forest/green | bigtrees*1.1 pine@ll tree@rr leaf@tr
tea | shore/day | teafield*1.15 houses@ll cups_tea@tr*1.2 who/idate-morino@116,26,.42
birds | field/day | castle:#d8c8a0 beast/bird:#b88a5a@tr*1.4 feathers:white@tl tree@rr
snow | snow/day | castle snow:white@tl train@rr who/koyuki@-116,26,.42
demons | rocks/dark | temple:#8a7a98 magic_circle@tr candle@ll who/shion@-116,26,.42
sea | sea/day | island@c island@ll*1.1 island@rr*1.1 shell_big@br beast/fish:#4a9ac8@tr
claws | rocks/sunset | houses mountain@bg*.6 claws:#c83a3a@tr*1.3 pine@rr
fangs | field/sunset | houses hill@bg*.7 beast/wolf:#8a8a9a@tr*1.2 tree@ll
sky | sky/day | castle:#c8b890:#8a6a4a@0,-16,.9 airship@tr houses@ll houses@rr who/amaru@-116,26,.42
whirlpools | sea/storm | whirlpool*1.2 temple:#a8a498@0,-46,.6 spiral:#c8582a@tr*1.3 who/kushina@-116,26,.42
`;
