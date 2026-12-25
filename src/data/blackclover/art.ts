/** Disegni di tecniche, stemmi, luoghi e archi. Formato: `scripts/art/compose.ts`. */
export const prefixes = { character: 'char-bc-', jutsu: 'magic-bc-', clan: 'faction-bc-', location: 'loc-bc-', arc: 'arc-bc-', nation: 'nation-bc-' };
export const abilities = `
fire | rays #c84a1a | book/fire:#8a2a1a@0,60,1 fire:#ff7a2a@0,-60,.8 who/fuegoleon@-104,104,.44
water | waves #2a7ac0 | book/drop:#2a5a9a@0,60,1 wave:#6ac0f0@0,-60,.8 who/noelle@-104,104,.44
wind | speed #3a9a6a | book:#3a7a4a@0,60,1 tornado:#c8f4d8@0,-70,.8 who/yuno@-104,104,.44
earth | rays #8a6a3a | golem:#a8804a who/sol@-104,104,.44
lightning | speed #b8941a | bolt:#ffe45a boots:#7a4a2a@br*1.4 who/luck@-104,104,.44
light | rays #d8b83a | swords_light:#fff4b0 who/patry@-104,104,.44
dark | dark #3a2a4a | katana darkflame:#4a3a6a@bl*1.6 who/yami@104,104,.44
ice | plain #5aa8d8 | ice:#a8e4f8 snow@tr
snow | plain #7aa8c8 | snow snowman@br*1.4
steel | speed #6a7a8a | spiral_lance:#c6cdd9 swords_crossed@br*1.2 who/klaus@-104,104,.44
crystal | rays #a83a6a | crystal:#f08ab8 who/mars@-104,104,.44
mercury | waves #5a7a9a | mud:#d8e0ec drop:#e8eef6@t*1.6 spear:#d8e0ec@tr*1.3 who/nozel@-104,104,.44
mist | plain #7a9ab0 | cloud:#dce8f0@tl*1.7 cloud:#dce8f0@c*1 cloud:#dce8f0@br*1.7
sand | rays #b8944a | sand:#e0c080 shield:#d8b46a@t*1.4 who/alecdora@-104,104,.44
glass | plain #6ab0c0 | glass_panes:#c8f0f8 who/hamon@-104,104,.44
plant | rays #5a9a4a | flower:#f08aa8 leaves:#7ac05a@bl*1.4 leaves:#7ac05a@br*1.4 who/mimosa@0,108,.48
cherry-blossom | speed #c8608a | petals:#f8b0cc flower:#f8a8c8@c*.7 who/kirsch@-104,104,.44
cotton | plain #9ab8d8 | sheep@-6,-14,1.2 who/charmy@104,104,.44
thread | plain #b84a7a | spool:#e85a8a threads:#f0a8c8@tr*1.4 beast/cat:#e85a7a@br*1.2 who/vanessa@-104,104,.44
mirror | plain #7a8ac0 | mirror thinbeam:#fff0a0@br*1.6 who/gauche@-104,104,.44
bronze | plain #a8703a | armorhelm:#c8864a shield:#c8864a@br*1.4
swamp | dark #5a6a3a | mud:#6a7a4a bubbles:#9ab06a@tr*1.3
smoke | dark #5a5a6a | smoke:#a8a8b8@bg*.8 who/lotus@-104,104,.44
briar | dark #3a5a8a | thorns:#4a7a5a rose:#5a8ae0@c*.6 who/charlotte@-104,104,.44
poison | dark #6a3a8a | poison:#a05ad0 vial:#a05ad0@br*1.5 who/gordon@-104,104,.44
gel | plain #4a9a7a | slime:#7ae0b0 bubbles:#b0f4d0@tr
chain | dark #4a4a5a | chains:#a8b0c0
blood | dark #a81a2a | blood:#d82a3a droplets:#e03a4a@tr who/vanica@-104,104,.44
bone | dark #5a5a7a | bones spikes:#f0ecdc@b*1.6 who/zenon@-104,104,.44
body | dark #8a3a4a | arm:#d8947a heart:#c83a4a@tr*1.2 who/dante@-104,104,.44
beast | impact #a8641a | claws:#ffd88a beast/lion:#c8843a@br*1.8 who/vetto@-104,104,.44
corpse | dark #4a5a4a | tombs:#8a9a8a skeleton_hand:#e8ecd8@br*1.6
mana-absorption | aura #5a6ab8 | palm:#d8a880 miniorbs:#c0c8ff@c*1.1 crystal:#b0c0ff@br
anti-magic | dark #8a1a1a | demonsword cloverx:#1c1822@tr*1.4 who/asta@-104,104,.44
spatial | dark #5a4aa0 | portal:#8a7ae0 palm:#f0d0b8@c*.5 who/finral@-104,104,.44
time | waves #b89a3a | clock sparkle:#ffe45a@tr who/julius@-104,104,.44
gravity | dark #3a2a6a | gravity:#7a5ad8 planet:#8a6ac0@t*1.2 who/lucifero@-104,104,.44
soul | aura #c8b03a | souls:#fff0b0 cross_mark:gold@t
curse | dark #7a1a4a | cursemark:#c82a6a scythe@br*1.4 who/megicula@-104,104,.44
word-soul | dark #4a2a4a | mouth:#c83a4a letter/!:#e8a0b0@br*1.5 who/zagred@-104,104,.44
shadow | dark #3a3a5a | mud:#1c1822@0,96,1.4 who/nacht@0,16,.62 eyes:#e03a4a@tl eyes:#e03a4a@tr
sealing | plain #5a6a9a | seal:#26306a key:gold@br*1.4 who/secre@-104,104,.44
world-tree | rays #4a8a4a | tree_giant:#5aa84a who/william@-104,104,.44
imitation | plain #8a5a9a | book:#5a3a7a mirror@br*1.5 swap:#ffe45a@tl who/rhya@-104,104,.44
transformation | split #5a9ab0 | who/grey@66,28,.56 person:#6ab0c8@-74,10,.9 question:white@-74,10,.5 swap:#ffe45a@0,-110,.5
recombination | plain #7a7a9a | castle cubes_float:#a8b0d0@b*1.6 who/henry@-104,104,.44
memory | waves #4a8aa8 | brain:#f0a8b8 film@br*1.3 who/marx@-104,104,.44
recovery | aura #4aa87a | plus:#7ae0a0 book:#f0f0e8@br*1.2
scale | rays #b8a03a | scale:gold who/damnatio@-104,104,.44
dream | plain #b06ac8 | cloud:#f8c8f0@0,20,1.4 stars:#ffe45a@t*1.8 moon:#fff0b0@tr*1.2 who/dorothy@-104,104,.44
painting | plain #d87a4a | palette brush:#4a8ae0@br*1.5 who/rill@-104,104,.44
severing | speed #5a8a4a | slashes:#d8ffd0@bg*.8 scythe_arms:#b8d8b0 who/jack@-104,104,.44
vortex | speed #3a5a9a | whirlpool:#5a8ad8@0,-20,1.2
permeation | plain #8a7a5a | person:#c8b080 dashes:white@c*1 wall:#a89a80@b
compass | plain #3a7a9a | compass who/letoile@-104,104,.44
sword | rays #c8a83a | swords_light:#fff0a0 clover/5:gold@b*1.2 who/licht@-104,104,.44
song | waves #4a9ab8 | note:#6ad0f0 mouth:#e86a8a@br*1.5 who/kahono@-104,104,.44
dance | speed #5a9a9a | who/kiato@0,20,.62 slashes:#c8fff4@tl*1.4 ribbon_swirl:#7ae0d0@c*1
sleep | dark #4a4a9a | moon:#fff0b8 zzz:white@tr*1.5
ash | dark #6a6460 | smoke:#8a8480 embers:#ff8a3a@c*1.1 who/zora@-104,104,.44
trap | plain #8a5a3a | magic_circle:#e0a03a impact:#ffd06a@c*.5 who/zora@-104,104,.44
ki | waves #7a8a9a | eye/plain:#8ab0d0 rings_ground:white@b*1.6 who/yami@-104,104,.44
black-asta | dark #6a1a2a | who/asta{hair=black;eyes=red;skin=#5a4a5a;+aura:#3a2a3a}
devil-union | dark #a81a2a | wings_dark:#1c1822@bg*.7 who/asta{hair=black;eyes=red;+horns_small;+face_tattoo_left:black}
black-divider | impact #8a1a2a | demonsword:#1c1822 slash:#3a2030@c*1.1 who/asta@-104,104,.44
black-meteorite | speed #7a1a2a | comet:#3a2438 who/asta{hair=black;eyes=red;+horns_small}@br*1.9
zetten | speed #8a4a2a | katana blackslash@c*1 who/asta@-104,104,.44
dimension-slash | dark #4a3a7a | crack:#8a7ae0 katana@br*1.7 who/yami@-104,104,.44
dark-cloaked-dimension-slash | dark #3a2a5a | blackslash@c*1.1 who/yami@bl*2
valkyrie-dress | rays #2a7ac8 | who/noelle{clothes=breastplate;outfit=#7ac8f0;+tiara;+aura:#a8e0ff}
sea-dragon-roar | speed #1f6ab8 | beast/dragon:#5ab8f0:white wave:#8ad8f8@b*1.8 who/noelle@-104,104,.44
saint-valkyrie-dress | aura #3a9ad8 | wings:#c8f0ff who/noelle{clothes=breastplate;outfit=#c8f0ff;+tiara;+halo}
spirit-dive | aura #3a9a6a | who/yuno{+crown_small;+aura:#b8f4c8} fairy:#a8f0c0@tr*1.5
towering-tornado | speed #3a9a7a | tornado:#c8f4e0@bg*.8 who/yuno@-104,104,.44
star | dark #2a3a8a | star:#ffe45a stars:#fff0b0@t*1.6 stars:#fff0b0@bl*1.4
spirit-of-boreas | speed #3a8a8a | fairy:#8af0c8 wind:#d8fff0@b*1.6 who/yuno@-104,104,.44
chrono-anastasis | dark #b89a2a | gearclock magic_circle:#ffe08a@c*1.15 who/julius@-104,104,.44
grand-slam | impact #d8b82a | orb:#fff4b0@0,-20,1.2 slashes:#ffe45a@br*1.6
reincarnation | aura #9a7a3a | souls:#ffe8a0 magic_circle:#d8a83a@c*1.1
mana-zone | aura #c85a2a | who/mereoleona barrier:#ffb08a@c*1.15
exploding-fireball | impact #c84a1a | fireball:#ff7a2a@tl*1.7 fireball:#ff7a2a@br*1.8 bat@c*1 who/magna@0,108,.48
soul-chain-deathmatch | dark #b83a1a | chain:#ff8a3a@c*1.1 fist:#f0c0a0@bl*1.6 fist:#c8d0e8@tr*1.6 who/magna@0,108,.48
lightning-god-boots | speed #3a7ac8 | boots:#8ad8ff bolts:#ffe45a@c*1 who/luck@-104,104,.44
red-thread-of-fate | aura #c83a4a | beast/cat:#e84a5a:gold threads:#e84a5a@b*1.6 who/vanessa@-104,104,.44
fallen-angel-flapping | speed #5a5ab0 | wings:#f4f4ff portal:#7a6ad8@c*.6 who/finral@-104,104,.44
mirrors-brigade | plain #6a7ab8 | mirrors who/gauche@-90,90,.36 who/gauche@90,90,.36 who/gauche@0,80,.44
silver-rain | speed #7a8ab0 | needle_rain:#e8eef8 who/nozel@-104,104,.44
salamander-breath | speed #c83a1a | beast/lizard:#e8602a:yellow@0,-20,.9 fire:#ff9a3a@b*1.9 who/fuegoleon@-104,104,.44
healing-flower | aura #6ab05a | basket_flower who/mimosa@-104,104,.44
shadow-dive | dark #3a3a5a | mud:#1c1822@0,60,1.2 eyes:#e03a4a@0,30,.6 who/nacht@0,-20,.5
food | plain #d8903a | bowl cake@br*1.2 mug@bl who/charmy@0,108,.48
`;
export const emblems = `
black-bulls | banner #26242e | beast/ox:#4a4450:red@0,-6,1 who/yami@-104,104,.42
golden-dawn | banner #c89a2a | sun:#fff0a0 who/william@-104,104,.42
silver-eagle | banner #8a9ab0 | beast/bird:#e8eef8@0,-6,1 who/nozel@-104,104,.42
crimson-lion | banner #b82a2a | beast/lion:#e0703a@0,-6,1 who/fuegoleon@-104,104,.42
blue-rose | banner #2a5ab8 | rose:#6a9af0 thorns:#4a8a5a@b who/charlotte@-104,104,.42
coral-peacock | banner #d8607a | peacock:#ff9ab0 who/dorothy@-104,104,.42
green-mantis | banner #3a8a3a | mantis who/jack@-104,104,.42
aqua-deer | banner #2a9ab0 | beast/deer:#c8e8f0@0,-6,1 who/rill@-104,104,.42
purple-orca | banner #6a3a9a | beast/whale:#3a2a5a@0,0,.95 who/kaiser@-104,104,.42
magic-knights | shield #3a6a3a | clover/4:#7ac05a swords_crossed@b who/julius@-104,104,.42
royal-knights | shield #c8a03a | crown:gold sword@b who/mereoleona@-104,104,.42
magic-parliament | shield #4a3a5a | mallet scale@b who/damnatio@-104,104,.42
eye-midnight-sun | disc #2a2438 | eye/sun:gold sun:#ffd84a@t who/licht@-104,104,.42
third-eye | disc #7a2a2a | eye3 who/vetto@-104,104,.42
dark-triad | none #3a1a2a | who/vanica@-100,10,.6 who/zenon@100,10,.6 who/dante@0,50,.7
dark-disciples | shield #2a1c2c | mask_devil
spade-army | shield #26242e | mark_spade:#c83a4a who/dante@-104,104,.42
diamond-mage-warriors | shield #3a5a9a | crystal:#8ad0f8 num/8:white@b who/mars@-104,104,.42
spirit-guardians | disc #d84a7a | heart:#ff8ab0 drop:#6ac0f0@b who/lolopechka@-104,104,.42
ryuzen-seven | banner #c83a2a | dragoncoil:#ffd84a who/ryuya@-104,104,.42
witches | disc #4a3a6a | hat_witch:#2a2040 clover/3@b who/witch-queen@-104,104,.42
undersea-temple | disc #1f7a9a | temple:#c8e8f0 wave:#6ad0f0@b who/gifso@-104,104,.42
paladins | shield #e8e4d0 | wings:white cross_mark:gold@c*.7
hage-church | none #8ab85a | church who/orsi@-104,104,.42
spirits | none #5a8a9a | fairy:#8af0b0@-90,-50,.8 beast/lizard:#f0602a@94,-40,.56 drop_fairy:#6ac0f0@-80,80,.8 golem:#a8804a@90,90,.72
devil-banishers | shield #6a5a4a | mask_devil noentry:#e03a3a@c
house-silva | shield #8a9ac8 | beast/bird:#f0f4ff@0,-10,.8 wave:#8ad0f0@b who/nozel@-104,104,.42
house-vermillion | shield #b8302a | beast/lion:#ff8a3a@0,-6,.9 fire@b who/fuegoleon@-104,104,.42
house-kira | shield #c8a83a | scale:gold crown@t who/augustus@-104,104,.42
house-vaude | shield #5a4aa8 | portal:#8a7ae0 who/finral@-104,104,.42
house-agrippa | shield #4a2a5a | skull:#c8a8e0 vial:#a05ad0@b who/gordon@-104,104,.42
house-clover | shield #3a8a4a | clover/4:#8ad06a crown@t
house-grinberryall | shield #3a3a6a | mark_spade:#a8b8f0 crown@t
house-zogratis | shield #26182c | mask_devil crown@t who/zenon@-104,104,.42
race-human | none #4a8ab0 | who/yuno@-80,30,.66 who/noelle@80,30,.66
race-elf | none #c8a83a | who/licht
race-devil | none #5a1a2a | who/liebe@-76,30,.68 who/zagred@84,40,.66
race-dwarf | none #a87a4a | who/charmy
wizard-kings | none #b8903a | who/lumiere@-84,30,.62 who/julius@84,30,.66 crown@t*1.4
grimoires | none #5a3a7a | book/clover4:#7a4a2a:gold book/clover3:#3a6a4a:gold@br*1.6
magic-stones | none #3a4a7a | gemred:#e04a6a@-70,-20,.62 gemred:#4a8ae0@74,-10,.6 gemred:#4ac07a@0,70,.6
house-roselei | shield #2a4a9a | rose:#6a9af0 who/charlotte@-104,104,.42
house-boismortier | shield #c8703a | palette brush@b who/rill@-104,104,.42
`;
export const places = `
royal-capital | town/day | castle*1.05 houses@ll houses@rr
clover-castle | field/day | castle*1.15 clover/4:#6ab85a@t
grimoire-tower | field/day | tower book/clover3:#5a8a4a@tr book/clover3:#8a3a5a@tl
magic-knights-hq | town/day | fortress:#c8b8a0 shield@t
magic-parliament | hall #5a4a6a | mallet scale@rr scale@ll
royal-knights-arena | sky/day | arena*1.1 crystal@tr
shadow-palace | cave #3a2a5a | castle_dark stele@rr
silva-mansion | town/dawn | mansion:#d8e0f0 beast/bird:white@tr
vermillion-mansion | town/sunset | mansion:#e0a08a beast/lion:#e0703a@tr
noble-realm | town/gold | mansion castle@bg*.6 tree@ll
common-realm | field/day | houses windmill@rr
forsaken-realm | field/sunset | houses/broken deadtree@rr
hage | field/day | houses skull_giant@bg*.8 church@rr
hage-church | field/day | church*1.1 pumpkinfield@br
demon-skull | field/sunset | skull_giant*1.2
nean | snow/night | houses pines@ll
hecairo | shore/day | houses boat@rr
raquey | shore/day | beachset palmtree@ll
saussy | field/day | houses
kiten | rocks/sunset | bigwall castle@t
black-bulls-base | forest/sunset | bullbase*1.05
golden-dawn-base | field/gold | castle:#f0e0b0:#c89a2a sun:gold@t
yultim-volcano | lava/day | volcano*1.1 pool/steam@b*1.8
fanzell-hut | forest/day | house_small sword@tr
witches-forest | forest/purple | hat_witch@tr bigtrees crow@tl
undersea-temple | under | temple*1.1 coral@ll coral@rr
dungeon-east | rocks/day | dungeon_gate gemred@tr
dungeon-north | snow/day | dungeon_gate diamond_mark@tr
dungeon-west | desert/day | dungeon_gate diamond_mark@tr
elysia | forest/gold | treehouse elfear@tr
ancient-elf-village | field/sunset | ruins tree_giant@bg*.8 stele@rr
elysia-training | field/gold | log_post bow@tr
heart-capital | shore/dawn | castle:#c8e8f0:#4a9ab0 heart@tr tree@ll
grand-magic-zone | mountains/storm | tornado mana_swirl@tr volcano@ll
heart-water-training | shore/day | wave fairy:#6ac0f0@tr
heart-lightning-training | rocks/storm | bolt*1.1 rockpillars@bg
heart-fire-training | lava/day | fire beast/lizard:#f0602a@rr
heart-earth-training | rocks/day | golem
diamond-capital | snow/mist | fortress:#8a94a8 diamond_mark@t
diamond-lab | lab #3a5a7a | pod_tank@l crystal@c pod_tank@r
diamond-academy | mountains/mist | school:#a8b0c0 swords_crossed@tr
diamond-border-fort | rocks/sunset | fortress flag@tr
spade-castle | snow/dark | castle_dark*1.15 mark_spade:#c83a4a@t
qliphoth-tree | rocks/dark | tree_qliphoth*1.1
underworld-gate | rift #7a1a3a | biggate:#3a2a3a
spade-slums | snow/sunset | houses/broken houses/broken@rr
grinberryall-estate | snow/day | castle/ruin mark_spade:#8a9ad8@tr
spade-front | war/sunset | swords_field flag@ll
hino-country | mountains/pink | pagoda torii@rr sun:#e84a3a@t
ryuzen-shrine | field/dawn | dojo katana@tr dragoncoil@tl
uw-return | rift #5a1a3a | arrow_up:#e0c0ff castle_dark@bg*.7
uw-level-1 | rocks/red | devil@l*.6 devil@r*.6 rockpillars
uw-mid-levels | lava/purple | stairs devil@tr
uw-megicula | swamp/dark | cursemark skull@ll skull@rr
uw-level-7 | rocks/dark | throne:#5a2a4a devil@t*1.4
uw-lucifero | hall #2a1a3a | throne:#3a2a4a gravity@t*1.5
uw-beelzebub | rift #4a2a8a | portal beast/insect:#4a3a5a@c*.8
uw-astaroth | rift #6a5a2a | clock devil@tr
silver-eagle-base | field/dawn | castle:#d8e0f0:#6a8ab8 beast/bird:white@tr
crimson-lion-base | field/sunset | castle:#e8b8a0:#b83a2a beast/lion:#e0703a@tr
blue-rose-base | field/day | castle:#d0d8f0:#3a5ab8 rose:#6a9af0@tr
coral-peacock-base | field/pink | castle:#f8d8e0:#d8607a peacock@tr
green-mantis-base | forest/day | castle:#c8d8b8:#3a7a3a mantis@tr
aqua-deer-base | shore/day | castle:#c8e8f0:#2a9ab0 beast/deer:#c8e8f0@tr
purple-orca-base | shore/purple | castle:#c8b8e0:#5a3a8a beast/whale:#3a2a5a@tr
star-festival-square | town/night | fireworks@t*2 star:gold@tr market
clover-prison | cave #4a4a5a | cell/person torch@rr
marie-convent | field/day | church flower@bl flower:#ffd84a@br
southern-port | shore/day | dock ship@rr
eye-hideout | cave #4a3a2a | eye/sun:gold@t*1.6 stele@l stele@r
witch-queen-castle | forest/dark | castle_dark*1.1 hat_witch@tr
heart-palace | shore/pink | castle:#f0e0e8:#d84a7a*1.05 tree@ll
capital-return | field/day | wallgate arrow_up:#ffffff@t
capital-noble-district | town/gold | mansion mansion@rr fountain@ll
capital-common-district | town/day | houses@l houses@r well@c*.8
capital-market | town/day | market*1.1 potion@tr
spade-return | snow/dark | wallgate arrow_up:#ffffff@t
spade-throne-room | hall #3a2a3a | throne@l*.8 throne throne@r*.8
spade-dante-wing | hall #5a2a2a | who/dante@wr who/yami@wl
spade-zenon-wing | hall #3a3a4a | who/zenon@wr who/yuno@wl
spade-vanica-wing | hall #7a2a3a | who/vanica@wr who/noelle@wl
spade-prison | cave #3a3a4a | cell/person chain@tr
spade-moris-lab | lab #4a3a5a | pod_tank@l pod_tank@r devil@c*.6
spade-courtyard | snow/dark | bullbase swords_crossed@tr
heart-return | field/pink | gate_big:#4ab0a0 arrow_up:#ffffff@t
heart-spirit-hall | hall #4a8a8a | fairy:#8af0b0@l*.7 drop_fairy@c*.6 golem@r*.7
diamond-return | mountains/mist | wallgate arrow_up:#ffffff@t
diamond-palace | mountains/dawn | castle:#c8d8f0:#5a7ab0 diamond_mark@t
diamond-barracks | rocks/mist | fortress crystal@rr
diamond-arena | rocks/sunset | arena*1.1 swords_crossed@tr
`;
export const arcs = `
grimoire-ceremony | hall #5a7a5a | book/clover4@up who/asta@wl who/yuno@wr
entrance-exam | field/day | arena@up who/yami@wc
dungeon | cave #4a5a7a | gemred@up who/asta@wl who/mars@wr
eye-midnight-sun | hall #3a3a5a | eye/sun:gold@up who/licht@wc
star-awards | town/night | star:gold@up fireworks@tl*1.5 who/julius@wc
kiten-diamond | town/red | crystal@up who/yami@wl who/lotus@wr
seabed-temple | under | temple@up who/noelle@wl who/vetto@wr
witches-forest | forest/purple | hat_witch@up who/witch-queen@wc
royal-knights-exam | field/day | arena@up crystal@tr who/yuno@wl who/luck@wr
royal-capital-assault | town/storm | castle@up who/patry@wc
elf-reincarnation | sky/gold | wings:white@up who/licht@wl who/lumiere@wr
reincarnation-aftermath | hall #5a4a6a | scale@up who/asta@wl who/secre@wr
heart-kingdom | field/pink | tree:#6ac07a@up heart@tr who/lolopechka@wc
spade-invasion | snow/dark | mark_spade:#c83a4a@up who/dante@wc who/vanica@w1 who/zenon@w2
three-fronts-training | cave | devil@up who/nacht@wl who/asta@wr
spade-raid | mountains/red | castle_dark@up who/asta@wl who/zenon@wr
lucius-paladins | sky/gold | wings:white@up who/lucius@wc
final-arc | sky/red | swords_crossed@up who/asta@wl who/lucius@wr
movie-sword-wizard-king | hall #a8883a | sword:gold@up who/conrad@wc
`;
export const nations = `
clover | field/day | castle clover/4:#5ab85a@t*1.4 houses@ll houses@rr who/asta@-116,26,.42 who/yuno@116,26,.42
diamond | rocks/day | fortress:#a8b8d0 diamond:#8ad8f8@t*1.4 crystal@ll who/mars@116,26,.42
spade | snow/dark | castle_dark mark_spade@t*1.3 deadtree@ll who/dante@116,26,.42
heart | forest/green | castle_white heart:#f08ab0@t*1.3 waterfall@ll who/lolopechka@116,26,.42
elysia | forest/dawn | houses tree_light@bg*.8 leaf@tr who/licht@-116,26,.42
hino | shore/gold | pagoda torii@rr sun@tl*1.2 petals:pink@tr who/ryuya@-116,26,.42
neutral | forest/mist | ruins cave@ll dungeon_gate@rr hat_witch@tr*1.2
underworld | lava/dark | biggate:#4a3a5a*1.1 tree_qliphoth@bg*.6 who/lucifero@116,26,.42
`;
