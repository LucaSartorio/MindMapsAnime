/** Disegni di tecniche, stemmi, luoghi e archi. Formato: `scripts/art/compose.ts`. */
export const prefixes = { character: 'char-bl-', jutsu: 'zan-bl-', clan: 'faction-bl-', location: 'loc-bl-', arc: 'arc-bl-', nation: 'nation-bl-' };
export const abilities = `
zangetsu | speed #2a4a8a | cleaver:#c6cdd9 moon:#a8d0ff@tl*1.3 who/ichigo@-104,104,.44
sode-no-shirayuki | plain #7ab0d8 | katana:white ribbon_swirl:white@c*.9 snow@tl snow@br who/rukia@-104,104,.44
zabimaru | speed #a83a3a | segsword beast/snake:white:red@br*1.4 who/renji@-104,104,.44
senbonzakura | speed #c84a8a | petals:#f8a8cc katana:#f8d0e0@c*.8 who/byakuya@-104,104,.44
hyorinmaru | plain #4a9ad0 | beast/dragon:#a8e8f8:red ice:#c8f4ff@b*1.6 who/hitsugaya@-104,104,.44
haineko | dark #8a7a5a | sand:#b8b0a4@b*1.8 beast/cat:#b0a49a:gold katana@br*1.5 who/rangiku@-104,104,.44
ryujin-jakka | impact #b8301a | fire:#ff6a1a@bg*.85 katana:#ffb04a who/yamamoto@-104,104,.44
katen-kyokotsu | dark #4a2a5a | scimitars:#c6cdd9 flower:#f08ab8@t*1.1 who/kyoraku@-104,104,.44
sogyo-no-kotowari | waves #3a7ab8 | twin_swords chain_tags@c*.8 wave:#8ad0f0@b*1.4 who/ukitake@-104,104,.44
kyoka-suigetsu | plain #4a7a6a | katana moon:#e0f0ff@tl*1.3 crackglass:#c8f0e8@c*1 who/aizen@-104,104,.44
shinso | speed #7a8ab0 | longblade dashes@br who/gin@-104,104,.44
suzumushi | waves #5a4a7a | katana hoop@bl bell:gold@tr*1.2 who/tosen@104,104,.44
tenken | rays #8a7a4a | giant:#5a6a8a katana@br*1.7 who/komamura@-104,104,.44
suzumebachi | speed #b88a1a | bee dagger:gold@br*1.4 who/soi-fon@-104,104,.44
ashisogi-jizo | dark #6a3a7a | trident:gold caterpillar:#c8a8e0@b*1.6 who/mayuri@-104,104,.44
minazuki | aura #3a9a6a | manta:#6ac08a katana@br*1.3 who/unohana@-104,104,.44
nozarashi | impact #8a2a1a | bigaxe slashes@tl who/kenpachi@-104,104,.44
hozukimaru | speed #a84a3a | spear3:#c83a3a dashes@bl who/ikkaku@104,104,.44
ruriiro-kujaku | plain #3a8a9a | peacock:#3ab8a8 sickle@b*1.4 who/yumichika@-104,104,.44
tobiume | rays #c84a6a | jitte fireball:#ff8ab0@tr*1.4 flower:#f8a8c0@bl who/hinamori@104,104,.44
wabisuke | dark #5a5a6a | hooksword weight@br*1.3 who/kira@-104,104,.44
kazeshini | speed #3a3a4a | kusarigama:#4a4a5a who/hisagi@-104,104,.44
itegumo | plain #6ab0d8 | trident:#c8ecff ice:#c8f4ff@b*1.5 who/isane@-104,104,.44
gegetsuburi | impact #8a6a3a | mace_ball who/omaeda@104,104,.44
gonryomaru | speed #4a6ab8 | rapier bolts:#ffe45a@c*1 who/sasakibe@-104,104,.44
sakanade | dots #b8587a | katana hoop@bl*1.3 swap:#ffe45a@tr who/shinji@104,104,.44
tachikaze | speed #5a8a6a | dagger:#c6cdd9@c*1 slashes:#d8f4e0@tl*1.4 slashes:#d8f4e0@br*1.4 who/kensei@-104,104,.44
kinshara | waves #c89a2a | whip:gold note:#ffe45a@tr*1.2 who/rose@104,104,.44
tengumaru | impact #a83a2a | club_spiked fire:#ff7a2a@br*1.2 who/love@-104,104,.44
haguro-tonbo | speed #5a5a8a | bigspear:#c6cdd9 who/lisa@-104,104,.44
kubikiri-orochi | speed #a8302a | bigsaw beast/snake:#c84a3a@br*1.2 who/hiyori@-104,104,.44
nejibana | waves #2a7ab0 | trident:#c6e4f4 wave:#6ac0f0@b*1.8 who/kaien@-104,104,.44
engetsu | rays #c8502a | katana:#ffb06a fire:#ff7a2a@br*1.7 who/isshin@-104,104,.44
benihime | dark #a81a2a | canesword blood:#e03a4a@bl*1.2 shield:#d82a3a@tr*1.1 who/urahara@104,104,.44
ichimonji | plain #8a8a94 | brush:#1c1822 inkblot@bl*1.7 who/ichibe@104,104,.44
shigarami-no-tsuji | dark #a87a2a | loom needle_thread:gold@br*1.3 who/senjumaru@-104,104,.44
hakkyoken | rays #d8b84a | paper_blade:white sun:#ffe08a@tl*1.2 who/nanao@-104,104,.44
hisagomaru | aura #5aa87a | katana@c*.9 plus:#7ae0a0@br*1.3 gauge:#e03a4a@tl*1.2 who/hanataro@-104,104,.44
getsuga-tensho | speed #2a6ac8 | getsuga:#a8e0ff who/ichigo@-90,90,.44
mugetsu | speed #7a6a9a | getsuga:#1c1822:#6a5a8a@c*1.1 who/ichigo{hair=black;style=long;eyes=red;+bandage_all}@br*1.9
hado | impact #c84a2a | palm:#f0d0b8@0,40,.9 fireball:#ff5a3a@0,-60,.8
bakudo | rays #c8a02a | lightbars:#ffe45a person:#4a4a6a@c*.6
kaido | aura #3a9a7a | palm:#f0d0b8 orb:#a0f4d0@0,-40,.7
kurohitsugi | dark #4a2a7a | blackcoffin who/aizen@-104,104,.44
itto-kaso | impact #b8301a | arm:#5a3a34 fire:#ff6a1a@tr*1.9 who/yamamoto@104,104,.44
shunpo | speed #5a6a8a | dashes:white@c*1.1 sandals@br*1.6 who/yoruichi@-104,104,.44
shunko | aura #c8c8e0 | who/yoruichi bolts:#ffffff@c*1.1
cero | dark #a81a3a | beam:#ff3a5a hollowmask@bl*1.8
gran-rey-cero | dark #2a4ab0 | beam:#5a8aff@c*1.1 blood@bl num/6:white@tl who/grimmjow@104,104,.44
bala | speed #b82a4a | bullets_energy:#ff4a6a
sonido | speed #3a8a7a | dashes:#d0fff0@c*1.1 cloud@bl
hierro | plain #7a7a84 | arm:#d8d8e0 crackblade@tr*1.6 who/nnoitra@104,104,.44
hollowfication | dark #5a1a2a | who/ichigo{eyes=gold;sclera=black;+hollow_mask_half}
los-lobos | dark #2a5ab0 | beast/wolf:#8ac0ff:white pistols@b*1.7 who/starrk@0,108,.48
arrogante | dark #5a3a6a | who/barragan{-;skin=#f0ead8;hair=black;clothes=cloak;outfit=#4a2a5a;+mask_skull;+crown} bigaxe@br*1.3
tiburon | waves #2a7aa8 | beast/shark:#c8d8e0 bigfang@br*1.6 who/harribel@-104,104,.44
murcielago | dark #2a6a4a | batwings:#1c1822@bg*.8 who/ulquiorra
santa-teresa | dark #6a6a3a | scythe scythe@bl*1.4 scythe@tr*1.4 devil_crescent@c*.8 who/nnoitra@0,108,.48
pantera | speed #2a7ac0 | beast/leopard:white:#4ac8ff claws:#8ae0ff@br*1.7 who/grimmjow@-104,104,.44
brujeria | dark #a85a8a | pumpkin_eyes:#e0a0b8 who/zommari@-104,104,.44
fornicaras | dark #b85a8a | wings_drop:#d87aa8 doll@br*1.6 who/szayelaporro@-104,104,.44
gloteneria | dark #6a3a8a | tentacles:#8a5ab0 mouth:#c84a7a@c*.7 who/aaroniero@-104,104,.44
ira | impact #8a2a2a | giant:#a8684a num/0:white@br*1.2 who/yammy@-104,104,.44
gamuza | rays #4a9a6a | beast/goat:#e8dcc8 spear:#d8dce8@br*1.7 who/nelliel@-104,104,.44
heilig-pfeil | speed #2a7ad8 | bow:#8ad8ff arrow:#d8f4ff@c*1 who/uryu@-104,104,.44
hirenkyaku | speed #3a8ad8 | disc:#a8e8ff@0,60,1.1 boots:#f0f0f4@0,-20,.8
blut | aura #3a5ac8 | arm:#f0d0c0 veins_net:#3a6ae0@c*1
letzt-stil | aura #4a8ad8 | who/uryu{+aura:#c8ecff} wings:#c8f0ff@tr*1.3
vollstandig | rays #5a9ad8 | wings:#d8f4ff halo:#d8f4ff@t*1.4 star5q:#a8e0ff@b*1.3
schrift | dark #3a5a9a | star5q:#5a9ad8@c*1.15 letter/A:#ffffff@c*.8
auswahlen | rays #c8d8e8 | pillar_light:#e8f4ff@c*1 souls:white@b*1.6
medallion | plain #6a7a9a | medal_star
almighty | dark #5a1a3a | eye/double:#c8303a eye/double:#c8303a@tl eye/double:#c8303a@br who/yhwach@-104,104,.44
balance | plain #8a9ab0 | scale:gold shield@br*1.3 who/haschwalth@-104,104,.44
antithesis | split #5a6ab8 | swap:#a8e0ff bow:#a8e0ff@bl*1.3 bow:#ff8a9a@tr*1.3 who/uryu@104,104,.44
explode | impact #c84a2a | explosion:#ff9a3a miniorbs:#ffe45a@c*1.1 who/bambietta@-104,104,.44
deathdealing | dark #7a4a9a | ball_poison:#b86ae0 skull@br*1.3 who/askin@-104,104,.44
heat | impact #c84a1a | point:#f0c8a8@0,40,.9 fire:#ff7a2a@0,-90,.8 who/bazz-b@-104,104,.44
x-axis | speed #6a7a9a | rifle letter/X:#8ad8ff@tr*1.3 who/lille-barro@-104,104,.44
miracle | rays #c8a83a | who/gerard sparkle:#ffe45a@tl*1.3
compulsory | dark #8a3a5a | hand_left:#d8a8b8 veins_net:#5a7ae0@b*1.6
fear | dark #3a4a3a | thorns:#8a9a6a eyes:#ffffff@c*.8 who/as-nodt@-104,104,.44
jail | plain #5a9ad0 | cage:#a8e8ff person:#4a6a9a@c*.6 who/quilge@-104,104,.44
superstar | rays #c8a02a | who/mask star:#ffe45a@tr*1.4
iron | plain #6a7280 | arm:#9aa4b4 claws:#d8dee8@tr*1.4 who/cang-du@104,104,.44
overkill | impact #6a7a4a | bullets_energy:#c8e88a skull@br*1.4
yourself | split #7a8a9a | who/royd@-66,28,.56 mirror@78,-10,.8
visionary | plain #8a5ab0 | brain:#f0a8c8 cloud:#f0e0ff@t*1.7 cube:#a8b0d0@br who/gremmy@-104,104,.44
thunderbolt | speed #c8a81a | bolt:#ffe45a bolt:#8ad8ff@tl*1.6 bolt:#8ad8ff@br*1.6 who/candice@-104,104,.44
glutton | dark #c85a7a | mouth:#e05a7a candy:#ffd84a@br who/liltotto@-104,104,.44
zombie | dark #5a6a4a | skeleton_hand:#c8d8b0 blood:#c82a4a@br*1.3 who/giselle@-104,104,.44
power | impact #c85a8a | arm:#f0c8b8 rock@t*1.4 who/meninas@104,104,.44
shun-shun-rikka | aura #d8882a | triangle_shield:#ffb84a fairy6@c*1.05 who/orihime@0,108,.48
brazo | impact #2a2a3a | armarmor:#2a2a34:#e04a5a armarmor2@br who/chad@-104,104,.44
ichigo-fullbring | aura #2a2a4a | who/ichigo{clothes=breastplate;outfit=white;outfit2=black} badge@br*1.4
cross-of-scaffold | speed #4a4a5a | bigclaymore cross_mark@tl who/ginjo@-104,104,.44
book-of-the-end | plain #3a6a5a | katana book:#3a5a4a@bl*1.3 bookmark@tr*1.3 who/tsukishima@104,104,.44
dollhouse | plain #d86a9a | dollhouse hearts@tr*1.2 who/riruka@-104,104,.44
invaders-must-die | dark #3a9a5a | gamepad pixels:#7af08a@t*1.6 who/yukio@-104,104,.44
time-tells-no-lies | dark #7a6a3a | clock chain:gold@b*1.4 who/giriko@-104,104,.44
dirty-boots | impact #6a5a3a | boots:#3a2a24 mud:#6a5238@b*1.6 who/jackie@-104,104,.44
hogyoku | aura #4a3ab0 | hogyoku:#5a6af0 who/aizen@-104,104,.44
`;
export const emblems = `
gotei-13 | disc #26242e | swords_crossed num/13:white@t who/yamamoto@-104,104,.42
division-1 | cloth #f0ead8 | flower6:#c8a83a num/1:white@br*1.4 who/yamamoto@-104,104,.42
division-2 | cloth #e8b83a | flower6:#f0e0a0 num/2:white@br*1.4 who/soi-fon@-104,104,.42
division-3 | cloth #6a5a7a | flower:#ffb84a num/3:white@br*1.4 who/gin@-104,104,.42
division-4 | cloth #6a9ab8 | bellflower:#8a7af0 plus:white@tl num/4:white@br*1.4 who/unohana@-104,104,.42
division-5 | cloth #b87a9a | bellflower:#ffffff num/5:white@br*1.4 who/shinji@-104,104,.42
division-6 | cloth #a83a5a | flower:#e84a6a num/6:white@br*1.4 who/byakuya@-104,104,.42
division-7 | cloth #a8783a | flower6:#8a6ad8 num/7:white@br*1.4 who/komamura@-104,104,.42
division-8 | cloth #d86a9a | flower6:#ffd0e0 num/8:white@br*1.4 who/kyoraku@-104,104,.42
division-9 | cloth #7a7a8a | flower:#ffffff num/9:white@br*1.4 who/kensei@-104,104,.42
division-10 | cloth #4a8ab8 | flower6:#ffe45a num/10:white@br*1.4 who/hitsugaya@-104,104,.42
division-11 | cloth #4a3a3a | flower6:#c8d0b0 num/11:white@br*1.4 who/kenpachi@-104,104,.42
division-12 | cloth #5a4a8a | thistle:#b06ae0 num/12:white@br*1.4 who/mayuri@-104,104,.42
division-13 | cloth #5a8a7a | snowdrop num/13:white@br*1.4 who/ukitake@-104,104,.42
central-46 | shield #4a4a5a | mallet num/46:white@b*1.2
kido-corps | disc #6a4aa0 | magic_circle:#c8b0ff palm:#f0d0b8@c*.6 who/tessai@-104,104,.42
onmitsukido | shield #26242e | mask_ninja kunai@b who/soi-fon@-104,104,.42
royal-guard | none #c8a03a | palace_float num/0:white@br*1.4 who/ichibe@-104,104,.42
kuchiki | shield #3a3a5a | petals:#f8a8cc who/byakuya@-104,104,.42
shihoin | shield #5a3a7a | beast/cat:#26242e:gold@0,-4,.95 who/yoruichi@-104,104,.42
shiba | shield #2a6a9a | fireworks who/kukaku@-104,104,.42
visored | disc #3a3a4a | hollowmask who/shinji@-104,104,.42
arrancar-army | shield #e8e8ec | hollowmask swords_crossed@b who/aizen@-104,104,.42
espada | shield #26242e | hollowmask num/10:white@b*1.2 who/starrk@-104,104,.42
privaron | shield #5a5a64 | hollowmask num/103:white@b who/dordoni@-104,104,.42
exequias | shield #3a3a40 | skull tombs@b who/rudbornn@-104,104,.42
quincy | none #3a6ab8 | quincy_cross:#d8e8ff who/uryu@-104,104,.42
wandenreich | cloth #2a3a6a | quincy_cross:#d8e8ff who/yhwach@-104,104,.42
sternritter | disc #d8e0f0 | star5q:#3a6ab8 who/haschwalth@-104,104,.42
schutzstaffel | none #3a4a7a | who/haschwalth@-76,20,.68 who/gerard@84,30,.66
bambies | none #b83a6a | who/bambietta@-104,-10,.54 who/candice@104,-10,.54 who/giselle@-54,60,.58 who/liltotto@60,64,.58
karakura-group | none #d8702a | who/orihime@-104,-10,.54 who/uryu@104,-10,.54 who/chad@64,60,.56 who/ichigo@-30,40,.64
urahara-shop | none #4a7a4a | who/urahara candy@br*1.5
xcution | shield #26242e | letter/X:white cross_mark@b who/ginjo@-104,104,.42
`;
export const places = `
seireitei | town/day | seireitei@0,26,.98
zaraki | field/sunset | houses/broken katana@tr blood@tl
inuzuri | field/sunset | houses/broken deadtree@rr
junrinan | field/day | houses tree@rr
hokutan | mountains/day | log_post tree@ll
kukaku-house | field/day | cannonhouse
real-karakura | field/day | skyline houses@rr
reiokyu | sky/gold | palace_float*1.2
dangai | rift #6a4a2a | tunnel lantern@tr
karakura | town/day | building houses@ll houses@rr
naruki | city/sunset | skyline
garganta | rift #2a2a34 | rift_mouth*1.2
las-noches | desert/night | lasnoches*1.05
menos-forest | cave #3a3a4a | quartztree@l quartztree@r hollowmask@c*.6
gates-of-hell | lava/dark | biggate:#6a4a5a*1.1 skull@ll skull@rr
karakura-return | sky/day | arrow_up:#ffffff houses@b*1.6
kurosaki-clinic | town/day | hospital*.95 houses@rr
karakura-high | field/day | school*1.1
urahara-shop | town/day | shop_urahara candy@tr
urahara-basement | rocks/day | rockpillars*1.1
masaki-riverbank | field/storm | river*1.2 flower@br
karakura-cemetery | field/mist | tombs tree@rr
orihime-apartment | room #c8a07a | bed flower@tr bread@tl
karakura-hospital | city/day | hospital*1.1 quincy_cross@tr
visored-warehouse | town/sunset | warehouse hollowmask@tr
karakura-field | field/purple | crater*1.2
karakura-center | city/day | skyline station@b*1.6
abandoned-hospital | town/dark | hospital soul@tr bars@b
replica-karakura | city/mist | skyline mirror@tr
pillar-ikkaku | city/day | pillar_guard fist@tr
pillar-yumichika | city/day | pillar_guard peacock@tr
pillar-kira | city/mist | pillar_guard hooksword@tr
pillar-hisagi | city/sunset | pillar_guard scythe@tr
seireitei-return | field/day | bigwall arrow_up:#ffffff@t
division-1 | town/day #e8e0d0 | mansion:#f0e8d8 flower6:#c8a83a@t num/1:white@tr
division-2 | town/night | mansion:#e8d8a0 bee@t num/2:white@tr
division-3 | town/dawn | mansion:#d8d0e0 flower:#ffb84a@t num/3:white@tr
division-4 | town/day | hospital plus:#4ac07a@t num/4:white@tr
division-5 | town/dawn | mansion:#e8d8e0 bellflower:white@t num/5:white@tr
division-6 | town/pink | mansion:#f0e0e4 petals@t num/6:white@tr
division-7 | town/gold | mansion:#e0d0b0 beast/wolf:#c89a6a@t*1.2 num/7:white@tr
division-8 | town/pink | mansion:#f8e0e8 cup@t num/8:white@tr
division-9 | town/mist | mansion:#d8d8e0 papers@t num/9:white@tr
division-10 | snow/day | mansion:#d8e8f0 snow:white@t num/10:white@tr
division-11 | rocks/sunset | mansion:#c8b8a8 swords_crossed@t num/11:white@tr
division-12 | lab #3a5a5a | pod_tank@l pod_tank@r vial@c*.7 num/12:white@tr
division-13 | shore/day | mansion:#d8e8e0 snowdrop@t num/13:white@tr
sokyoku-hill | rocks/sunset | sokyoku*1.2
senzaikyu | rocks/day | tower:#f8f8f4*1.2
sokyoku-training-ground | cave #7a5a4a | rockpillars pool/steam@br*1.4
central-46 | hall #4a4a5a | screens_dark num/46:white@t*1.4
muken | cave #1a1822 | chair_bound
kuchiki-manor | town/pink | mansion*1.05 petals@t pool@br*1.2
shino-academy | town/day | school katana@tr
senkaimon | rift #8a7a4a | gate_slide
hakutomon | town/day | bigwall gate_slide@c*.7 axe@tr
silbern | ice/day | castle:#d8e8f8:#4a7ab8*1.1 quincy_cross@t
hm-return | rift #2a2a34 | rift_mouth arrow_up:#ffffff@t
hm-desert | desert/night #e8e8f0 | dunes:#e8e8f0 quartztree@rr
las-noches-wall | desert/night #e8e8f0 | bigwall:#f4f4f8*1.15
las-noches-corridors | hall #d8d8e0 | tunnel@l*.8 tunnel@r*.8 tunnel@c*.8
orihime-quarters | room #c8c8d8 | bars@t*1.3 moon@tr sofa
throne-room | hall #c8c8d4 | throne:#f0f0f4*1.1
dome-summit | desert/night #e8e8f0 | whitedome moon@t
grimmjow-arena | desert/day #f0ecdc | pillars_red@l pillars_red@r claws@t
szayel-palace | lab #7a4a6a | pod_tank brain@tr
aaroniero-palace | desert/night | tower:#e8e8f0 orb_black@tr
las-noches-inner-desert | desert/day #f0ecdc | pillars_red*1.1
wandenreich-camp | desert/night #e8e8f0 | tent:#f0f4ff quincy_cross@t fire@rr
reiokyu-return | sky/gold | capsule_pillar arrow_up:#ffffff@t
soul-king-palace | sky/gold | crystal_king
kirinden | sky/gold | pool/steam palace_float@t*1.4
gatonden | sky/gold | palace_float meat@bl*1.4 bowl@br*1.4
hooden | sky/gold | anvil katana@tr palace_float@tl
senjumaru-palace | sky/gold | loom palace_float@tr
ichibe-palace | sky/gold | stairs brush@tr palace_float@t*1.4
wahrwelt | sky/dark | castle:#d8e8f8:#3a5a9a quincy_cross@t*1.4 cloud@ll
`;
export const arcs = `
agent | town/night | moon@tl*1.4 who/ichigo@wl who/rukia@wr
ss-entry | town/day | gate@up*1.2 who/ichigo@wl beast/cat:#26242e:gold@wr*.8
ss-rescue | rocks/sunset | scaffold@up who/ichigo@wl who/byakuya@wr
bount | city/night | who/ichigo@wl who/kariya@wr
arrancar-arrival | town/purple | who/ulquiorra@wl who/yammy@wr
hueco-mundo | desert/night | whitedome@up who/ichigo@wl who/grimmjow@wr
amagai | town/sunset | who/amagai@wc katana@ur
turn-back-pendulum | town/gold | pendulum@up hollowmask@tr who/urahara@wl who/shinji@wr
fake-karakura | city/storm | who/aizen@wr who/ichigo@wl
zanpakuto-rebellion | cave #5a5a7a | swords_field@up who/muramasa@wc
gotei-invasion | town/dark | katana@up who/ichigo{skin=#a8b4c8}@wr who/ichigo@wl
lost-substitute | city/sunset | badge/skull@up who/ichigo@wl who/ginjo@wr
tybw-blood-warfare | town/red | quincy_cross@up who/yhwach@wr who/yamamoto@wl
tybw-separation | sky/gold | palace_float@up who/ichibe@wl who/ichigo@wr
tybw-conflict | ice/storm | star5q:#8ad0ff@up who/ichigo@wl who/bambietta@wr
tybw-calamity | sky/dark | eyes:#e0303a@up who/yhwach@wc
hell | lava/dark | biggate:#6a4a5a@up skull@b
`;
export const nations = `
living-world | town/day | school houses@ll skyline@bg*.6 who/ichigo@-116,26,.42 who/orihime@116,26,.42
soul-society | town/day | seireitei@0,22,.95 houses@ll houses@rr butterfly:#26242e@tr who/yamamoto@-116,26,.42
hueco-mundo | desert/night | lasnoches@c*.86 quartztree@ll quartztree@rr hollowmask:white@tl*1.3
dangai | rift #6a4a2a | tunnel*1.1 butterfly:#26242e@tl butterfly:#26242e@tr lantern@rr
reiokyu | sky/gold | palace_float*1.15 halo:gold@t*1.4 who/soul-king@0,30,.44
wandenreich | snow/night | castle_white*1.05 quincy_cross@tl*1.4 who/yhwach@116,26,.42
hell | lava/dark | biggate:#6a4a5a*1.05 chains@ll chains@rr skull:white@t*1.2
`;
