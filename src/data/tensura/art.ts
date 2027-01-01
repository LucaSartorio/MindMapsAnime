/** Disegni di tecniche, stemmi, luoghi, archi e nazioni. Formato: `scripts/art/compose.ts`. */
export const prefixes = { character: 'char-tsr-', jutsu: 'tec-tsr-', clan: 'faction-tsr-', location: 'loc-tsr-', arc: 'arc-tsr-', nation: 'nation-tsr-' };
export const abilities = `
great-sage | waves #2a7ac0 | brain:#a8e0ff rings:#d8f4ff@c*1.2 who/rimuru-tempest@-104,104,.44
predator | dark #2a6a9a | slime:#7ac8f0 mouth@b*1.3 who/rimuru-tempest@-104,104,.44
gluttony | dark #4a3a8a | mouth@c*1.2 souls:#a8b0ff@tr*1.6 who/rimuru-tempest@-104,104,.44
degenerate? | aura #b85a3a | swap:#ffd0a0 potion:#7ac8f0@tl*1.3 fire:#ff7a2a@tr*1.3 who/shizue-izawa@-104,104,.44
merciless? | dark #3a3a5a | soul:#d8e8ff hand_shadow:#4a4a7a@b*1.8 who/rimuru-tempest@-104,104,.44
starved | dark #6a3a2a | mouth@c*1.2 meat@tr*1.4 who/orc-disaster@-104,104,.44
greed? | dark #8a6a1a | eye:#ffd84a coin:gold@b*1.5 who/mariabel-rozzo@-104,104,.44
mathematician? | waves #3a6a9a | scale:#d8e4f4 eye:#a8d8ff@t*1.3 who/hinata-sakaguchi@-104,104,.44
usurper? | dark #3a5a8a | hand_shadow:#5a7ab0 star:#ffe45a@c*.5 who/hinata-sakaguchi@-104,104,.44
chosen-one | rays #d8a83a | star:gold clover:#5ab06a@tr*1.4 who/masayuki-honjo@-104,104,.44
berserker | impact #b84a2a | fist:#e8b890 impact:#ffe0a0@tr*1.4 who/shogo-taguchi@-104,104,.44
severer | speed #4a8ab0 | slash:#e8f8ff blades:#c8e8f8@tr*1.5 who/kyoya-tachibana@-104,104,.44
bewilderer | waves #c85a9a | soundwave:#ffd0ec mouth@tr*1.3 who/kirara-mizutani@-104,104,.44
generalissimo | rays #b83a2a | flag:#c83a3a soldiers_row@b*1.8 who/benimaru@-104,104,.44
analyst | aura #d87a9a | magnifier:#fff0f4 eye:#ffc0d4@tr*1.3 who/shuna@-104,104,.44
cook | aura #7a5ac8 | bowl:#d8c8f8 knives:#e8ecf4@tr*1.5 who/shion@-104,104,.44
covert-operative | dark #2a3a6a | threads:#a8c0f0 dagger:#d8e4f4@c*.9 who/souei@-104,104,.44
manipulator | dark #5a3a7a | puppet:#c8a8e8 threads:#e0d0f8@t*1.8 who/clayman@-104,104,.44
tempter | dark #6a1a2a | eye:#ffd84a hand_shadow:#3a2a3a@b*1.7 who/diablo@-104,104,.44
demon-wolf-summon | dark #4a4a7a | magic_circle:#a8a0f0 beast/wolf:#3a4466:gold@c*.8 who/gobta@-104,104,.44
time-traveller | waves #4a6ab0 | hourglass:#d8e4ff rewind:#a8c8ff@tr*1.4 who/chloe-aubert@-104,104,.44
infinite-prison | dark #3a5a9a | cubes_float:#a8d0ff chains:#d8e8ff@c*1.1 who/chloe-aubert@-104,104,.44
raphael | rays #3a8ac8 | wings:#f4f8ff brain:#a8e0ff@c*.7 halo:gold@t*1.4 who/rimuru-tempest@-104,104,.44
beelzebuth | dark #2a1a3a | beast/insect:#2a2a3a:#c84a5a mouth@b*1.4 who/rimuru-tempest@-104,104,.44
uriel | rays #c8a83a | wings:#fff8e0 shield:#e8c84a@c*.7 who/rimuru-tempest@-104,104,.44
veldora-lord-of-storms | speed #3a4a8a | dragoncoil:#5a6ab0 bolts:#ffe45a@c*1.1 who/veldora-tempest@-104,104,.44
faust | waves #6a5a9a | openbook:#f4ecd8 formation:#a8c8ff@tr*1.4 who/veldora-tempest@-104,104,.44
sariel? | rays #b8b8c8 | wings:#f0f0f8 yinyang@c*.5 who/granville-rozzo@-104,104,.44
yog-sothoth? | dark #2a3a7a | clock:#d8d8ff portal:#7a8aff@c*1.2 who/rimuru-tempest@-104,104,.44
anti-skill | impact #5a5a6a | palm:#f0c8a8 crackglass:#d8e8f4@c*1.1 who/yuuki-kagurazaka@-104,104,.44
mazecraft | aura #5a9a6a | cubes_float:#a8e8b8 door:#8a5a3a@c*.7 who/ramiris@-104,104,.44
megiddo | rays #d8a83a | sun:#fff0a0@0,-70,.7 droplets:#a8e0ff@c*1.1 thinbeam:#fffbe0@b*1.8 who/rimuru-tempest@-104,104,.44
disintegration | rays #c8c8e8 | pillar_light:#ffffff magic_circle:#f4f0ff@b*1.6 who/hinata-sakaguchi@-104,104,.44
anti-magic-area | waves #5a7a8a | barrier:#a8d8e8 noentry@c*.55 who/mjurran@-104,104,.44
holy-field | rays #d8c05a | barrier:#fff4c0 light:#ffffff@c*.7 who/hinata-sakaguchi@-104,104,.44
possession | dark #5a4a6a | swap:#c8b0e0@0,-50,1 soul:#e8e0f8@c*.8 who/shogo-taguchi@-104,104,.44
drago-nova | impact #c84a8a | explosion:#ff9ad0 star:#ffffff@c*.5 who/milim-nava@-104,104,.44
marionette-heart | dark #6a3a5a | heart:#e04a6a threads:#e8d0f0@t*1.8 who/clayman@-104,104,.44
hell-flare | dark #3a1a1a | darkflame:#2a1a2a fire:#ff6a2a@c*.55 who/benimaru@-104,104,.44
hazy-style | speed #6a8a9a | katana:#e8f0f8 smoke:#d8e4ec@b*1.8 who/hakuro@-104,104,.44
death-storm | speed #3a4a6a | tornado:#a8b8d8 bolts:#ffe45a@c*1.1 beast/wolf:#3a4466:gold@-100,98,.5
azathoth? | dark #2a1a4a | blackhole slime:#7ac8f0@t*1.3 who/rimuru-tempest@-104,104,.44
shub-niggurath? | aura #4a9a6a | tree:#5ab06a orb:#ffe45a@tr*1.4 who/rimuru-tempest@-104,104,.44
nyarlathotep? | dark #2a2a5a | spiral:#8a7ae0 openbook:#f4ecd8@tr*1.4 who/veldora-tempest@-104,104,.44
raguel? | rays #d86a4a | wings:#fff0e8 fire:#ff7a2a@c*.6 who/velgrynd@-104,104,.44
cthugha? | impact #c83a1a | fireball:#ff6a2a star:#ffe45a@c*.5 who/velgrynd@-104,104,.44
cardinal-acceleration | speed #d84a2a | fireball:#ff8a3a wave_rings:#ffd0a0@tr*1.4 who/velgrynd@-104,104,.44
gabriel? | rays #6ab0d8 | wings:#f4fbff ice:#c8ecff@c*.6 who/velzard@-104,104,.44
amaterasu? | rays #e86a2a | sun:#ffd84a flame_mark:#ff6a2a@c*.55 who/benimaru@-104,104,.44
susanoo? | impact #6a3ac8 | fist:#e8c8b0 swords_crossed:#c8b0f0@tr*1.4 who/shion@-104,104,.44
hastur? | speed #4a8a8a | tornado:#c8f0e8 star:#ffe45a@tr*1.4 beast/wolf:#3a4466:gold@-100,98,.5
tsukuyomi? | dark #2a3a6a | moon:#e8ecff threads:#a8c0f0@c*1.1 who/souei@-104,104,.44
beelzebub? | aura #a8703a | meat barrier:#ffe0b0@c*1.1 who/geld@-104,104,.44
mood-maker? | rays #d88a4a | star:#ffe45a dice:#f4f4f8@tr*1.4 who/gabiru@-104,104,.44
azazel? | dark #5a1a2a | wings_dark:#2a1e26 eye:#ffd84a@c*.7 who/diablo@-104,104,.44
belial? | dark #4a4a5a | skull:#f4f4f8 rose:#c83a4a@tr*1.5 who/testarossa@-104,104,.44
samael? | dark #5a2a7a | vial:#b05ae0 skull:#e8d8f8@tr*1.4 who/ultima@-104,104,.44
abaddon? | impact #c8a02a | explosion:#ffd84a gun:#e8c84a@c*.8 who/carrera@-104,104,.44
mephisto? | waves #5a3a9a | mirrors:#c8b0f8 beast/insect:#1e1e28:#e04a5a@c*.7 who/zegion@-104,104,.44
bahamut? | aura #d8a83a | tails:#f0c85a beast/fox:#f0c85a:#c84a3a@c*.7 who/kumara@-104,104,.44
necronomicon? | dark #3a5a4a | openbook:#d8ccb0 skull:#f0f0e8@t*1.3 who/adalman@-104,104,.44
holy-evil-reversal | waves #7a7ab0 | yinyang swap:#ffe8a0@tr*1.4 who/adalman@-104,104,.44
lucifer? | dark #8a1a1a | wings_dark:#3a1a1a crown:gold@t*1.5 who/guy-crimson@-104,104,.44
asmodeus? | aura #c83a7a | heart:#ff5a8a hourglass:#ffe0ec@tr*1.4 who/luminous-valentine@-104,104,.44
metatron? | rays #e8d86a | wings:#fffbe8 star:#ffe45a@c*.6 who/leon-cromwell@-104,104,.44
indra? | speed #4a6ad8 | bolts:#ffe45a bolt:#ffffff@tr*1.4 who/sylvia@-104,104,.44
mammon? | dark #8a6a1a | hand_shadow:#5a4a1a coin:gold@c*.7 who/yuuki-kagurazaka@-104,104,.44
hero-king | rays #e8b83a | crown:gold swords_light:#fff4c8@b*1.7 who/masayuki-honjo@-104,104,.44
michael-lord-of-justice? | rays #d8c05a | wings:#fffbe8 scale:#e8b83a@c*.75 halo:gold@t*1.4 who/michael@-104,104,.44
sandalphon? | dark #4a4a3a | gun:#e8c84a wings:#f4f0e0@t*1.6 who/kondo@-104,104,.44
belphegor? | waves #4a5a8a | zzz:#d8e4ff moon:#e8ecff@tr*1.5 who/dino@-104,104,.44
azhi-dahaka? | dark #3a5a2a | beast/dragon:#3a4a2a:#e04a3a mouth@b*1.4
sephirot? | aura #7a8a3a | tree:#b8d86a beast/insect:#2a2a20:#e8d84a@c*.6 who/zeranus@-104,104,.44
agni? | impact #c84a1a | fire:#ff7a2a spear:#ffe0a0@c*1.1
death-streak | dark #5a5a6a | pillar_light:#f4f4ff skull:#ffffff@c*.6 who/testarossa@-104,104,.44
nuclear-flame | impact #d86a2a | explosion:#ffb04a fire:#ff6a2a@b*1.7 who/ultima@-104,104,.44
gravity-collapse | dark #3a3a1a | blackhole rings:#ffe08a@c*1.3 who/carrera@-104,104,.44
shizu-mask | aura #7a8ab0 | mask:#f4f4f8 who/shizue-izawa@-104,104,.44
resurrection-bracelet | aura #5ab08a | rings:#e8c84a heart:#ff8aa0@c*.5 who/ramiris@-104,104,.44
orb-of-domination | dark #6a2a8a | orb:#b05ae0 chains:#c8b8d8@c*1.1 who/clayman@-104,104,.44
dragon-buster | rays #a8a8c0 | longblade:#f0f4ff beast/dragon:#3a3a4a:gold@tr*1.4 who/hinata-sakaguchi@-104,104,.44
`;
export const emblems = `
jura-tempest-federation? | shield #2a5a8a | slime:#7ac8f0@0,10,.95 tree:#5ab06a@t*1.2 who/rimuru-tempest@-104,104,.42
six-surviving-ogres | none #5a2a2a | who/shuna@-112,-14,.5 who/shion@112,-14,.5 who/souei@-66,70,.5 who/hakuro@66,70,.5 who/benimaru@0,14,.56
elite-four | none #3a3a6a | who/shion@-104,-10,.54 who/gobta@104,-10,.54 who/diablo@-54,64,.5 who/benimaru@60,64,.52
goblin-riders | shield #4a6a3a | beast/wolf:#3a4466:gold@0,-6,.95 who/gobta@-104,104,.42
team-reborn? | shield #7a4a9a | fist:#e8c8b0 star:#ffd84a@t*1.2 who/shion@-104,104,.42
souei-spy-corps | disc #26304e | wings_dark:#3a4a7a dagger:#d8e4f4@c*.8 who/souei@-104,104,.42
black-numbers? | disc #1e1c24 | wings_dark:#3a2a3a star6l:#d8303a@c*.6 who/diablo@-104,104,.42
tempest-army-corps? | shield #3a4a6a | swords_crossed slime:#7ac8f0@t*1.2 who/benimaru@-104,104,.42
labyrinth-ten? | shield #3a5a4a | door:#8a5a3a skull@t*1.2 who/kumara@-104,104,.42
twelve-guardian-lords? | disc #2a4a7a | shield:#c8d4e8 slime:#7ac8f0@c*.45 who/benimaru@-104,104,.42
jura-forest-alliance? | shield #3a7a4a | bigtrees leaf:#a8e88a@t*1.3 who/treyni@-104,104,.42
lizardmen-tribe? | banner #4a7a5a | beast/lizard:#5a8a5a@0,-6,.95 spear:#d8d0b8@tr*1.6 who/gabiru@-104,104,.42
orc-horde | banner #6a3a2a | beast/boar:#8a5a4a:red@0,-6,.95 who/orc-disaster@-104,104,.42
ramiris-retinue | none #5a9a6a | who/beretta@-96,10,.56 who/treyni@96,10,.56 who/ramiris@0,36,.6
ten-great-demon-lords? | disc #4a1a2a | throne:#c8a03a horns_big@t*1.3 who/guy-crimson@-104,104,.42
octagram? | disc #2a1a3a | star8:#e8c84a who/guy-crimson@-104,104,.42
guys-court | none #3a5a8a | who/raine@-112,30,.5 who/misery@112,30,.5 who/velzard@64,-30,.5 who/guy-crimson@-10,26,.62
moderate-harlequin-alliance? | disc #5a2a6a | carnival_mask who/laplace@-104,104,.42
five-fingers | none #5a3a6a | who/mjurran@-96,16,.56 who/kumara@96,16,.56 who/clayman@0,34,.6
three-beastketeers | none #a8783a | who/albis@-96,16,.56 who/suphia@96,16,.56 who/phobio@0,34,.6
dragon-faithful? | banner #a85a3a | beast/dragon:#e07aa8:gold@0,-6,.95 who/milim-nava@-104,104,.42
milim-army | none #c86a9a | who/carrion@-96,16,.56 who/frey@96,16,.56 who/milim-nava@0,34,.6
western-holy-church? | shield #b8a86a | church sun:#fff4b0@t*1.2 who/hinata-sakaguchi@-104,104,.42
crusaders? | shield #8a9ab8 | swords_crossed sun:#f4e8b0@t*1.2 who/hinata-sakaguchi@-104,104,.42
ten-great-saints? | disc #a8b0c8 | halo:gold@0,-60,1 swords_light:#fff8d8@0,30,.9 who/hinata-sakaguchi@-104,104,.42
seven-luminaries? | disc #c8a85a | sun:#fff0a0 who/granville-rozzo@-104,104,.42
luminous-household? | shield #3a1a3a | batwings:#5a3a6a drop:#d8304a@c*.6 who/luminous-valentine@-104,104,.42
free-guild? | shield #5a7a4a | compass:#e8d8a8 swords_crossed@b who/yuuki-kagurazaka@-104,104,.42
kabals-party | none #5a8a6a | who/kabal@-96,16,.56 who/gido@96,16,.56 who/elen-grimwald@0,34,.6
team-lightspeed? | shield #c8a83a | bolt:#ffe45a star:#ffffff@t*1.2 who/masayuki-honjo@-104,104,.42
class-s | none #4a7ab0 | who/kenya-misaki@-112,-14,.5 who/alice-rondo@112,-14,.5 who/ryota-sekiguchi@-66,70,.5 who/gale-gibson@66,70,.5 who/chloe-aubert@0,14,.56
council-of-the-west? | shield #4a5a8a | courthouse scale:gold@t*1.3 who/testarossa@-104,104,.42
five-elders? | disc #5a4a3a | table_round@0,20,1 who/granville-rozzo@-104,104,.42
rozzo-family | none #7a6a3a | who/granville-rozzo@-60,20,.7 who/mariabel-rozzo@70,40,.6
falmuth-court? | banner #7a2a3a | crown:gold castle_dark@b*1.5
falmuth-otherworlders | none #8a4a3a | who/shogo-taguchi@-96,16,.56 who/kyoya-tachibana@96,16,.56 who/kirara-mizutani@0,34,.6
youm-company | none #7a5a3a | who/mjurran@-60,20,.66 who/youm@66,30,.68
pegasus-knights? | shield #6a7a9a | beast/horse:#f4f4f8@0,10,.85 wings:#ffffff@0,-30,.9 who/gazel-dwargo@-104,104,.42
cerberus? | disc #26242e | beast/dog:#3a3a44:red@-70,0,.62 beast/dog:#3a3a44:red@70,0,.62 beast/dog:#4a4a56:red@0,10,.8
eastern-imperial-army? | shield #8a2a2a | swords_crossed beast/dragon:#4a7ab8:gold@t*1.5 who/velgrynd@-104,104,.42
primal-demons | none #2a1a24 | who/testarossa@-112,-14,.5 who/ultima@112,-14,.5 who/carrera@-66,70,.5 who/diablo@66,70,.5 who/guy-crimson@0,14,.56
true-dragons | disc #2a3a6a | beast/dragon:#2a2a3a:gold@0,-6,.95 who/velzard@-104,104,.42 who/veldora-tempest@104,104,.42
`;
export const places = `
jura-forest | forest/green | bigtrees@bg*.9 slime:#7ac8f0@tr*1.1 treehouse
dwargon | mountains/day | cliffgate mountain:#8a8a9a@bg*.8 hammer:#c8ccd4@tr
blumund | town/day | church house_small@ll house_big@rr
falmuth | field/sunset | fortress swords_field:#e8ecf4@tr flag:#c83a3a@ll
ingrassia | city/day | castle_white house_big@ll house_big@rr
freedom-academy | field/day | courthouse openbook:#f4f0e0@tr bigtrees@bg*.7
siltrosso | sea/day | ship castle_white@rr
lubelius | mountains/dawn | church*1.15 light:#fff0c0@tr
dhamargania | desert/sunset | temple dunes@ll
thalion | forest/dawn | bigtrees@bg*.9 palace_dome:#8ad07a leaves:#8ad07a@tr
eurazania | field/sunset | palace_dome beast/lion:#d8a848@tr*.8
fulbrosia | mountains/day | nest feathers:#f0f0f8@tr
forgotten-dragon | rocks/dawn | temple beast/dragon:#e07aa8@tr*.8
jistav | rocks/night | castle_dark puppet:#c8b0e0@tr
amrita | cave #6a5a7a | ruins golem@rr
eastern-empire | city/red | fortress*1.1 soldiers_row@bg*.8
el-dorado | shore/sunset | castle_white:#e8c84a star:gold@tr
ice-continent | snow/night | palace_dome:#d8ecf6 snow:#ffffff@tr
rimuru-city | town/day | mansion house_small@ll house_big@rr slime:#7ac8f0@tr
sealed-cave | cave #3a5a8a | beast/dragon:#3a3a4a:#ffd84a seal:#7ac8f0@tr
ogre-village | town/sunset | longhouse rubble@ll flame_mark:#ff7a2a@tr
lizardmen-domain | swamp/day | beast/lizard:#5a8a5a lotus@ll
tengu-village | mountains/day | pagoda_small feather:#e8e4dc@tr
dwelling-of-the-spirits | forest/night | door:#c8a8f0 fairy@tr light:#d8c8ff@b
government-hall | town/day | mansion flag:#3aa7d6@rr
central-plaza | town/day | fountain house_big@rr house_small@ll
arena | field/day | dungeon_gate ringround@b flag:#c83a3a@tr
labyrinth | cave #4a5a7a | dungeon_gate key:#ffd84a@tr fairy@ll
`;
export const arcs = `
rise-of-the-slime | cave #3a5a8a | beast/dragon:#3a3a4a:#ffd84a@up*.9 slime:#7ac8f0@wl who/shizue-izawa@wr
great-forest-turmoil | swamp/day | who/rimuru-tempest@wl who/orc-disaster@wr
demon-lord-milim | forest/day | explosion:#f08ac0@up*.9 who/rimuru-tempest@wl who/milim-nava@wr
royal-capital-life | city/day | openbook:#f4f0e0@up who/rimuru-tempest@wl who/chloe-aubert@wr
birth-of-a-demon-lord | field/red | light:#ffe0a0@up*1.2 who/rimuru-tempest@wl who/diablo@wr
walpurgis | hall #4a3a5a | table_round@up who/rimuru-tempest@wl who/clayman@wr
saint-and-demon | rocks/dawn | swords_field:#e8ecf4@up who/rimuru-tempest@wl who/hinata-sakaguchi@wr
founders-festival | town/night | fireworks@up who/rimuru-tempest@wl who/masayuki-honjo@wr
council-of-the-west | hall #5a4a6a | scale:gold@up who/rimuru-tempest@wl who/mariabel-rozzo@wr
turmoil-in-the-west | mountains/night | church@up who/granville-rozzo@wl who/chloe-aubert@wr
`;
export const nations = `
tempest | forest/day | mansion house_small@ll house_big@rr slime:#7ac8f0@tr who/rimuru-tempest@-116,26,.42
dwargon | mountains/day | cliffgate hammer:#c8ccd4@tr who/gazel-dwargo@-116,26,.42
blumund | town/day | church house_big@rr who/fuze@-116,26,.42
falmuth | field/sunset | fortress flag:#c83a3a@tr who/youm@-116,26,.42
ingrassia | city/day | castle_white openbook:#f4f0e0@tr who/yuuki-kagurazaka@-116,26,.42
siltrosso | sea/day | ship coin:gold@tr who/granville-rozzo@-116,26,.42
lubelius | mountains/dawn | church light:#fff0c0@tr who/luminous-valentine@-116,26,.42 who/hinata-sakaguchi@116,26,.42
thalion | forest/dawn | bigtrees@bg*.9 palace_dome:#8ad07a leaves:#8ad07a@tr who/elmesia-el-ru-thalion@-116,26,.42
eurazania | field/sunset | palace_dome claws:#d8a848@tr who/carrion@-116,26,.42
fulbrosia | mountains/day | nest feathers:#f0f0f8@tr who/frey@-116,26,.42
forgotten-dragon | rocks/dawn | temple beast/dragon:#e07aa8@tr*.7 who/milim-nava@-116,26,.42
jistav | rocks/night | castle_dark puppet:#c8b0e0@tr who/clayman@-116,26,.42
eastern-empire | city/red | fortress soldiers_row@bg*.8
dhamargania | desert/sunset | temple dunes@rr who/dagruel@-116,26,.42
el-dorado | shore/sunset | castle_white:#e8c84a star:gold@tr who/leon-cromwell@-116,26,.42
ice-continent | snow/night | palace_dome:#d8ecf6 snow:#ffffff@tr who/guy-crimson@-116,26,.42
`;
