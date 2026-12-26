/** Disegni di tecniche, stemmi, luoghi e archi. Formato: `scripts/art/compose.ts`. */
export const prefixes = { character: 'char-op-', jutsu: '', clan: '', location: 'loc-op-', arc: 'arc-op-', nation: 'nation-op-' };
export const abilities = `
fruit-op-magu-magu? | fruit #c8402a | lava@bg*.7 fist:#b8301c:#ffb03a@0,-6,.86 who/akainu@-104,104,.44
fruit-op-pika-pika? | fruit gold | light:#ffe45a star:white@c*.5 who/kizaru@-104,104,.44
fruit-op-gasu-gasu? | fruit #8a5ab8 | poison:#b88ae0 cloud:#d8c0f0@b*1.1 who/caesar@-104,104,.44
fruit-op-soru-soru? | fruit pink | souls:white:pink who/big-mom@-104,104,.44
fruit-op-doku-doku? | fruit #7a3a9a | poison:#9a4ac8 skull:white@br*1.2 who/magellan@-104,104,.44
fruit-op-toshi-toshi? | fruit #f0a0b0 | hourglass:#e8a0b8 butterfly:pink@tr who/bonney@-104,104,.44
fruit-op-mira-mira? | fruit #8ac0e0 | mirror sparkle@tr who/brulee@-104,104,.44
fruit-op-ishi-ishi? | fruit #a89a88 | rock:#a89a88 fist:#a89a88@0,-30,.7 who/pica@-104,104,.44
fruit-op-beta-beta? | fruit #a0b050 | slash:#c8d860@bg*.6 drop:#b8c850 bubbles:#d0e070@br who/trebol@-104,104,.44
fruit-op-nagi-nagi? | fruit #7a9ac8 | soundwave:#7a9ac8 speaker_off@br who/corazon@-104,104,.44
fruit-op-hira-hira? | fruit #c8b088 | paper:#e8d8b0 flag:#b87a4a@br who/diamante@-104,104,.44
fruit-op-horu-horu? | fruit #e05a9a | needles:#e05a9a syringe:#f0a0c8 who/ivankov@-104,104,.44
fruit-op-memo-memo? | fruit #6ab0c0 | film:#3a3a4a brain:#f0a0b0@br*1.2 who/pudding@-104,104,.44
fruit-op-hito-hito-daibutsu? | fruit gold | who/sengoku{-;clothes=monk;outfit=gold;hair=gold;skin=#f0c040;eyes=#ffffff}
fruit-op-ryu-ryu-pteranodon? | fruit #b85a2a | batwings:#a8603a@bg*.7 dino/ptera:#b8703a:#e08a4a@c*1 who/king@-104,104,.44
fruit-op-tori-tori-falcon? | fruit #c8a070 | beast/bird:#b88a5a feathers:#b88a5a@br who/pell@-104,104,.44
fruit-op-hie-hie? | fruit #8ad0f0 | ice:#8ad8f8 snow:white@tr who/aokiji@-104,104,.44
fruit-op-numa-numa? | fruit #6a5a3a | mud:#7a6238 bubbles:#a88a5a@tr who/caribou@-104,104,.44
fruit-op-yuki-yuki? | fruit #a8d8f0 | snow:white snow:#d8f0ff@bl snow:#d8f0ff@tr who/monet@104,104,.44
fruit-op-mori-mori? | fruit #5aa84a | tree:#4f9a48 leaves:#7ac05a@br who/greenbull@-104,104,.44
fruit-op-toge-toge? | fruit #d8d0e0 | arm spikes:#e8e4ee@b*1.6 who/miss-doublefinger@-104,104,.44
fruit-op-bane-bane? | fruit #b0b8c8 | spring:#b0b8c8 boots:#5a3a2a@b who/bellamy@-104,104,.44
fruit-op-noro-noro? | fruit #d878d8 | rings:#e88ae8 clock@c*.6 who/foxy@-104,104,.44
fruit-op-ori-ori? | fruit #8a92a8 | bars:#8a92a8 lock:#8a92a8@br who/hina@-104,104,.44
fruit-op-doa-doa? | fruit #a86a3a | door:#b87a48 who/blueno@-104,104,.44
fruit-op-woshu-woshu? | fruit #8ac8f0 | bubbles:#c8e8ff shirt:white who/tsuru@-104,104,.44
fruit-op-sabi-sabi? | fruit #b8683a | sword:#b0622e crack:#7a3a1a@c*.7
fruit-op-beri-beri? | fruit #c83a6a | miniorbs:#d84a7a person:#d84a7a@c*.6
fruit-op-shari-shari? | fruit #6a8ab8 | wheel:#8a6a4a
fruit-op-fuwa-fuwa? | fruit #a8c8f0 | island@c*.8 cloud:white@b*1.6 who/shiki@-104,104,.44
fruit-op-suke-suke? | fruit #c8d8e8 | person:#e8f0f8 dashes:#8ab0d0@b*1.4 who/absalom@-104,104,.44
fruit-op-choki-choki? | fruit #d84a5a | scissors:#c6cdd9:#d84a5a who/inazuma@-104,104,.44
fruit-op-wara-wara? | fruit #d8b060 | straw:#d8b060 who/hawkins@-104,104,.44
fruit-op-oto-oto? | fruit #7a6ad8 | note:#7a6ad8 soundwave:#a89af0@b*1.2 who/apoo@-104,104,.44
fruit-op-shiro-shiro? | fruit #b8a890 | castle:#c8bca8 who/bege@-104,104,.44
fruit-op-bari-bari? | fruit #6ad0c0 | barrier:#8ae8d8 clasp@c*.6 who/bartolomeo@-104,104,.44
fruit-op-giro-giro? | fruit #a86ad0 | eye/plain:#a86ad0 light@tr who/viola@-104,104,.44
fruit-op-ato-ato? | fruit #e07a9a | palette brush:#e07a9a@br*1.3 who/jora@-104,104,.44
fruit-op-sui-sui? | fruit #5ab0c8 | wave:#5ab0c8 person:#e8c0a0@0,-26,.6 who/senor-pink@-104,104,.44
fruit-op-ton-ton? | fruit #8a92a0 | impact:#c8ccd8@bg*.7 weight:#5a6070 who/machvise@-104,104,.44
fruit-op-pero-pero? | fruit #f07ab0 | lollipop:#f07ab0 candy:#8ad05a@br who/perospero@-104,104,.44
fruit-op-bisu-bisu? | fruit #d8a050 | biscuit:#d8a050 shield:#d8a050@br who/cracker@-104,104,.44
fruit-op-kuri-kuri? | fruit #f0d8b0 | cake lollipop:#e84a6a@br who/opera@-104,104,.44
fruit-op-buku-buku? | fruit #7a4a9a | book:#7a4a9a openbook@b*1.2 who/mont-dor@-104,104,.44
fruit-op-hoya-hoya? | fruit #a060c8 | jar:#e0b040 smoke:#b88ae0@t*1.4 who/daifuku@-104,104,.44
fruit-op-netsu-netsu? | fruit #f0602a | fire:#f0602a mug:#d8a050@b*1.2 who/oven@-104,104,.44
fruit-op-shibo-shibo? | fruit #e8c04a | drop:#6ac0f0 potion:#e8c04a@br who/smoothie@-104,104,.44
fruit-op-kuku-kuku? | fruit #e0a0c0 | cake:#f0b0d0 mug@br who/streusen@-104,104,.44
fruit-op-juku-juku? | fruit #a0a03a | hourglass:#a0a03a leaf:#8a7a2a@br who/shinobu@-104,104,.44
fruit-op-fuku-fuku? | fruit #5a9ad0 | shirt:#e05a7a needle_thread@br who/kinemon@-104,104,.44
fruit-op-kibi-kibi? | fruit #e8b8a0 | dangos paw:#a87a5a@br who/tama@-104,104,.44
fruit-op-maki-maki? | fruit #d8c8a0 | scroll scroll@br who/raizo@-104,104,.44
fruit-op-inu-inu-jackal? | fruit #3a3a4a | beast/dog:#3a3644:gold who/chaka@-104,104,.44
fruit-op-inu-inu-wolf? | fruit #8a92a0 | beast/wolf:#8a92a0 who/jabra@-104,104,.44
fruit-op-uma-uma? | fruit #a8683a | beast/horse:#a8683a
fruit-op-mogu-mogu? | fruit #8a6a5a | beast/mole:#8a6a5a who/miss-merry-christmas@-104,104,.44
fruit-op-zou-zou? | fruit #9aa0ac | beast/elephant:#9aa0ac
fruit-op-ryu-ryu-allosaurus? | fruit #6a8a4a | dino/allo:#6a8a4a who/drake@-104,104,.44
fruit-op-ryu-ryu-spinosaurus? | fruit #4a8a8a | dino/spino:#4a8a8a:#e07a3a who/page-one@-104,104,.44
fruit-op-ryu-ryu-brachiosaurus? | fruit #7a9a6a | dino/brachio:#7a9a6a tree:#4f9a48@tr*1.2 who/queen@-104,104,.44
fruit-op-ryu-ryu-pachycephalosaurus? | fruit #a86a4a | dino/pachy:#a86a4a:#d8b08a who/ulti@-104,104,.44
fruit-op-ryu-ryu-triceratops? | fruit #8a7a5a | dino/tri:#8a7a5a:#c8703a who/sasaki@-104,104,.44
fruit-op-neko-neko-sabertooth? | fruit #d8963a | beast/tiger:#d8963a fangs@0,84,.7 who/whos-who@-104,104,.44
fruit-op-zou-zou-mammoth? | fruit #7a5a48 | beast/elephant:#7a5a48 tusks@0,72,1 who/jack@-104,104,.44
fruit-op-kumo-kumo-rosamygale? | fruit #8a5a9a | spider:#5a3a6a spider_web:white@tr*1.2 who/black-maria@-104,104,.44
fruit-op-inu-inu-kyubi? | fruit #f0c878 | tails:#f0d8a0@c*1.1 beast/fox:#f0c878@c who/catarina-devon@-104,104,.44
fruit-op-hito-hito-onyudo? | fruit #b05a4a | giant:#d8705a staff@br who/onimaru@-104,104,.44
fruit-op-hebi-hebi-anaconda? | fruit #6a9a4a | beast/snake:#6a9a4a who/sandersonia@-104,104,.44
fruit-op-hebi-hebi-kingcobra? | fruit #b8883a | beast/snake:#b8883a eyes:#e03a3a@t who/marigold@-104,104,.44
fruit-op-mushi-mushi-kabuto? | fruit #6a4a2a | beast/insect:#6a4a2a who/kabu@-104,104,.44
fruit-op-mushi-mushi-suzumebachi? | fruit #e8b83a | beast/insect:#e8b83a trident:#b0b8c8@br*1.2 who/bian@-104,104,.44
fruit-op-tori-tori-albatross? | fruit #c8d8e8 | beast/bird:#f0f4f8 letter:white@br who/morgans@-104,104,.44
fruit-op-zushi-zushi? | fruit #5a4a9a | gravity:#7a5ad8 who/fujitora@-104,104,.44
fruit-op-wapu-wapu? | fruit #8a5ac8 | door:#8a5ac8 spiral:#c8a0f0@c*.6 who/van-augur@-104,104,.44
fruit-op-pamu-pamu? | fruit #e86a3a | bomb blast:#ff8a3a@bg*.6 who/gladius@-104,104,.44
fruit-op-buki-buki? | fruit #7a8490 | swords_crossed rifle@b*1.4 bomb@t who/baby-5@-104,104,.44
fruit-op-guru-guru? | fruit #5a9ac8 | fan4:#8ab8d8 arm@b*1.2 who/buffalo@-104,104,.44
fruit-op-shima-shima? | fruit #6aa84a | island face_rock@t who/pizarro@-104,104,.44
fruit-op-toki-toki? | fruit #e8c8f0 | clock portal:#d8a0f0@bg*.6 who/toki@-104,104,.44
fruit-op-uma-uma-pegasus? | fruit #f0f0fa | wings:white@0,-14,1.3 beast/horse:#f4f4fa@0,16,.9
fruit-op-kira-kira? | fruit #a8e0f0 | diamond:#a8ecf8 sparkle@tr who/jozu@-104,104,.44
fruit-op-kobu-kobu? | fruit #f09a3a | fist:#e8b088 light:#ffd23a@tr flag:#e03a3a@tl who/betty@-104,104,.44
fruit-op-inu-inu-dachshund? | fruit #a86a3a | beast/dog:#a86a3a bomb@br
haki-op-observation | aura #5ac8d8 | eye/ripples:#3ad0e0 rings:#a0f4f8@bg*.7 who/katakuri@-104,104,.44
haki-op-armament | impact #3a3a4a | fist:#26242e bolts:#e03a4a@c*1 who/luffy@-104,104,.44
haki-op-conqueror | speed #8a1a2a | bolts:#1c1822:#e03a4a@bg*.8 crown:gold who/shanks@0,108,.48
`;
export const emblems = `
=faction-op-straw-hat-pirates | flag #26242e | jolly straw:#e8c86a@0,-88,.8 who/luffy@-104,104,.42
=faction-op-red-hair-pirates | flag #26242e | jolly slashes:#e03a3a@-30,-30,.4 swords_crossed@b who/shanks@-104,104,.42
=faction-op-marines | flag #f4f4f4 | gull:#2a5a9a who/garp@-104,104,.42
=faction-op-world-government | cloth #2a4a8a | globe4:white who/imu@-104,104,.42
=faction-op-revolutionary-army | flag #6a2a2a | beast/dragon:#4a8a5a:red@0,6,.9 who/dragon@-104,104,.42
=faction-op-buggy-pirates | flag #26242e | jolly ball:#e03a3a@0,-8,.24 swords_crossed@b who/buggy@-104,104,.42
=faction-op-black-cat-pirates | flag #26242e | beast/cat:#1c1822:gold@0,6,.9 claws@b who/kuro@-104,104,.42
=faction-op-krieg-pirates | flag #26242e | jolly hourglass@l*.55 hourglass@r*.55 who/don-krieg@-104,104,.42
=faction-op-arlong-pirates | flag #26242e | beast/shark:#5a8ac0:red@0,6,.92 who/arlong@-104,104,.42
=faction-op-bonney-pirates | flag #26242e | jolly:#f8c0d8 pizza@b who/bonney@-104,104,.42
=faction-op-donquixote-pirates | flag #26242e | grin_mark:#f4f0e8 slash:#e03a3a@c*.9 who/doflamingo@-104,104,.42
=faction-op-heart-pirates | flag #e8c83a | virus_smile:#26242e who/law@-104,104,.42
=faction-op-ohara-scholars | disc #4a7a4a | tree_giant:#6ab85a openbook@b who/clover@-104,104,.42
=faction-op-rocks-pirates | flag #1c1822 | jolly rock:#7a7480@b who/rocks@-104,104,.42
=faction-op-whitebeard-pirates | flag #26242e | jolly crescent_stache:white@0,40,1 who/whitebeard@-104,104,.42
=faction-op-blackbeard-pirates | flag #1c1822 | skull3 who/blackbeard@-104,104,.42
=faction-op-kuja-pirates | flag #a83a6a | beast/snake:#8ac05a@0,6,.9 hearts@b who/hancock@-104,104,.42
=faction-op-sun-pirates | flag #26242e | sun:#e8483a who/fisher-tiger@-104,104,.42
=faction-op-new-fishman-pirates | flag #26242e | beast/shark:#d8dce8:red@0,0,.9 crack:#e03a3a@b who/hody@-104,104,.42
=faction-op-roger-pirates | flag #26242e | jolly crown:gold@t*1.2 who/roger@-104,104,.42
=faction-op-shichibukai | shield #3a4a8a | swords_field num/7:gold@b*1.2 who/mihawk@-104,104,.42
=faction-op-baroque-works | shield #7a4a2a | wings:#e8d8b0 sword@c*.8 num/0:gold@b who/crocodile@-104,104,.42
=faction-op-wapol-pirates | flag #26242e | jolly crown@t mouth@b who/wapol@-104,104,.42
=faction-op-shandia | banner #7a8a3a | feathers:#e8c86a spear@c*.8 who/wiper@-104,104,.42
=faction-op-cp9 | shield #1c1c28 | text/CP9:white who/lucci@-104,104,.42
=faction-op-galley-la | banner #3a7ab8 | hammer saw:#d8dce8@b who/iceburg@-104,104,.42
=faction-op-thriller-bark-pirates | flag #26242e | batwings:#5a3a7a jolly@c*.7 who/moria@-104,104,.42
=faction-op-big-mom-pirates | flag #26242e | jolly:#ffd8e8 cake@b candy@t who/big-mom@-104,104,.42
=faction-op-germa-66 | cloth #26242e | num/66:white skull@t who/judge@-104,104,.42
=faction-op-beasts-pirates | flag #26242e | jolly horns_big:#f0e8d0@0,-60,1 who/kaido@-104,104,.42
=faction-op-kozuki | banner #6a2a5a | crane:#f4f0ff who/oden@-104,104,.42
=faction-op-yonko | none #8a1a2a | who/kaido@-104,-20,.52 who/big-mom@104,-20,.52 who/shanks@-54,64,.54 who/blackbeard@60,64,.54
=faction-op-five-elders | shield #4a3a2a | persons:#d8c8b0 crown@t who/saturn@0,110,.44
=faction-op-cp0 | cloth #e8e8ec | mask text/CP0:white@b*1.2 who/lucci@-104,104,.42
=faction-op-kid-pirates | flag #26242e | jolly magnet@b fire:#ff7a2a@t who/kid@-104,104,.42
=faction-op-hawkins-pirates | flag #26242e | doll_straw cards@b who/hawkins@-104,104,.42
=faction-op-drake-pirates | flag #26242e | dino/allo:#4a8a5a@4,0,.9 cross_mark:white@100,96,.44 who/drake@-104,104,.42
=faction-op-on-air-pirates | flag #26242e | jolly note:#ffe45a@b piano@t who/apoo@-104,104,.42
=faction-op-fire-tank-pirates | flag #26242e | jolly tophat@t cannon@b who/bege@-104,104,.42
=faction-op-fallen-monk-pirates | flag #26242e | jolly wings:white@t club_spiked@b who/urouge@-104,104,.42
=faction-op-mokomo | disc #6a9a4a | beast/elephant:#9aa0ac@0,-6,.9 paw:#f0d8a8@b who/inuarashi@-104,104,.42
=faction-op-straw-hat-grand-fleet | flag #26242e | ship:#8a5a34:#fbf6e8 straw:#e8c86a@t who/luffy@-104,104,.42
=faction-op-cross-guild | flag #26242e | swords_crossed ball:#e03a3a@t money@b who/mihawk@-104,104,.42
=faction-op-sword | shield #2a4a7a | sword gull:white@b who/drake@-104,104,.42
=faction-op-pluton | none #3a5a7a | ship/skull:#5a6070:#c8ccd8
=faction-op-poseidon | none #1f7ab0 | who/shirahoshi trident:gold@tr*1.5
=faction-op-uranus? | none #6a4aa8 | cloud:#e8e0ff beam:#ffe45a@0,70,.9,90
=faction-op-spade-pirates | flag #26242e | mark_spade:#f8f4ec fire:#ff7a2a@b who/ace@-104,104,.42
=faction-op-rumbar-pirates | flag #26242e | jolly note:white@b mustache_mark@0,34,.7 who/yorki@-104,104,.42
=faction-op-god-knights | shield #c8a03a | sword:#ffffff wings:white@c*.9 who/shamrock@-104,104,.42
=faction-op-worst-generation | none #a83a2a | who/law@-108,-20,.48 who/kid@108,-20,.48 who/bonney@-58,64,.5 who/hawkins@62,64,.5 who/luffy@0,10,.56
=faction-op-race-giants | none #8a6a3a | giant:#d8a880 houses@-120,130,.34 houses@120,130,.34
=faction-op-race-fishmen | none #1f7ab0 | who/jinbe@-60,30,.72 beast/fish:#e07a5a@100,60,.6
=faction-op-race-minks | none #7a8a3a | beast/rabbit:white@-84,20,.76 beast/lion:#d8a04a@84,30,.76
=faction-op-race-skypieans | none #4a9ad8 | who/conis cloud:white@-100,110,.7
=faction-op-race-lunarians | none #8a3a1a | wings:#26242e@bg*.7 who/king@0,40,.8
=faction-op-race-tontatta | none #c86a9a | who/leo flower:#f8c0d8@br*1.4
=faction-op-race-buccaneers | none #6a4a3a | who/kuma
=faction-op-sea-kings | none #1f5a8a | beast/snake:#4a8a7a:red wave:#6ac0f0@b*1.9
=faction-op-celestial-dragons | none #8a6ab8 | who/charloss dragonpaw:#d83a3a@br*1.5
=faction-op-will-of-d | disc #a82a2a | letter/D:white who/luffy@-104,104,.42
=faction-op-void-century | none #3a3a4a | stele:#3a4a8a question:#ffe45a@br*1.6
=faction-op-ship-sunny | none #3a9ad8 | ship/skull:#c8843a:#fbf6e8 beast/lion:#f0b03a@104,26,.46
=faction-op-ship-merry | none #4aa8d8 | ship/skull:#a87a4a:#fbf6e8 beast/goat:white@104,26,.46
=faction-op-ship-oro-jackson | none #c8883a | ship/skull:#a83a2a:#fbf6e8 crown@96,-84,.4
=faction-op-ship-moby-dick | none #3a7ab0 | ship/skull:#e4e8f0:#fbf6e8 beast/whale:white@104,26,.46
=faction-op-ship-red-force | none #a82a2a | ship/skull:#b8302a:#fbf6e8 beast/dragon:#d83a3a@104,26,.46
=faction-op-ship-polar-tang | none #1f6a9a | submarine:#f0c83a
=concept-op-den-den-mushi | none #c87a4a | phone_snail
=concept-op-log-pose | none #3a8aa8 | logpose
=concept-op-vivre-card | none #b8a07a | paper:#f8f4e8 fire:#ff8a3a@br*1.4
=concept-op-kairoseki | none #2a6a8a | stone:#5a8a9a shackle@br*1.6 wave:#6ac0f0@bl*1.3
=faction-op-ship-striker | none #3a8ad0 | boat:#c89a4a fire:#ff7a2a@br*1.4
=faction-op-ship-queen-mama-chanter | none #d86a9a | ship/heart:#f0a8c0:#fff0f4 cake@br*1.6
=faction-op-ship-victoria-punk | none #7a2a2a | ship/skull:#5a5a64:#c84a3a skull:#b8bcc8@106,22,.36
=faction-op-ship-big-top | none #d8702a | ship/skull:#e0a03a:#e05a4a tent@br*1.6
=faction-op-ship-sexy-foxy | none #c8883a | ship/skull:#c8843a:#fbf6e8 beast/fox:#f0a03a@104,26,.46
=faction-op-ship-going-luffy-senpai | none #c8a02a | ship/skull:#c89a4a:#fbf6e8 straw@br*1.6
=faction-op-ship-nostra-castello | none #6a5a7a | castle:#8a8494:#4a3a5a wave:#5ab0e8@b*1.8
=faction-op-ship-dreadnought-sabre | none #7a5a3a | ship/skull:#8a6a34:#f0e8d0 sword@br*1.6
=faction-op-ship-kuja | none #a83a7a | ship/skull:#c84a5a:#ffe0ec beast/snake:#8ac05a@104,26,.46
=faction-op-ship-germa | none #3a3a5a | snailship
=faction-op-ship-marine-warships | none #3a6ab0 | ship:#6a7a94:#ffffff gull:#2a5a9a@0,-54,.5
`;
export const places = `
dawn-island | sea/day | island*1.2 windmill@0,-50,.5
foosha-village | field/day | windmill houses@ll houses@rr
goa-kingdom | town/day | castle bigwall@b*1.8
shells-town | shore/day | fortress:#e8ecf4 gull:#2a5a9a@t*1.4 houses@ll
goat-island | shore/day | beast/goat:white@c island@rr*.8
orange-town | town/red | houses/broken cannon@rr
organ-island | sea/day | island houses@0,-10,.5
gecko-islands | sea/day | island beast/lizard:#6ab85a@tr*1.3
syrup-village | field/day | mansion cliff@rr houses@ll
mirror-ball-island | shore/night | ball_mirror palmtree@ll palmtree@rr
baratie | sea/day | baratie@0,14,.98
conomi-islands | sea/day | island@l island@r houses@c*.7
cocoyashi-village | field/day | orangetrees houses@ll windmill_pin@tr
arlong-park | shore/day | pagoda:#4a8ab8 fin:#6a9ac8@b*1.4 bigwall@bg*.6
gosa-village | field/red | houses/upside houses/broken@rr
cozia-island | sea/dawn | island
frauce-kingdom | town/dawn | castle houses@ll houses@rr
tequila-wolf | sea/day | bridge_stone*1.5 crane_build@rr
island-rare-animals | forest/day | chest beast/rabbit:#c8a04a@ll beast/lion:#8ab0d8@rr
kumate-island | shore/sunset | island bones@tr
shimotsuki-village | field/day | dojo katana@tr bamboo@ll
sixis-island | shore/day | island boat@rr
oykot-kingdom | city/day | castle skyline@ll skyline@rr
sambas-region | sea/sunset | island beast/fish@b*1.4
loguetown | town/storm | scaffold*1.2 houses@ll houses@rr
polestar-islands | sea/night | island@l*.8 island@r*.8 star:gold@t*1.5
reverse-mountain | mountains/day | reverse_mountain
twin-cape | shore/day | lighthouse@l lighthouse@r beast/whale:#4a6a9a@b*1.6
whisky-peak | rocks/sunset | cactus@l*1.2 cactus@r*1.2 houses@c*.8
little-garden | forest/green | beast/dino:#6a9a5a@c volcano@bg*.6 palmtree@ll
drum-island | snow/day | drum_mountain castle@0,-86,.4 pines@ll pines@rr
alabasta | desert/day | palace_dome sphinx@rr palmtree@ll
nanohana | shore/gold | domehouses@l market@r*.9 boat@br*1.3
rainbase | desert/night | casino palmtree@ll palmtree@rr
erumalu | desert/day | ruins:#d8b880 deadtree@rr
yuba | desert/sunset | tent well@rr palmtree@ll
katorea | desert/dawn | domehouses tent@rr
long-ring-long-land | field/day | longtree@l longtree@r beast/horse:#c89a6a@c
jaya | shore/day | island houses@rr*.8 half_house@ll
skypiea | sky/day | island*1.1 wings:white@t*1.5 bell:gold@tr
weatheria | sky/dawn | whitedome rain_rainbow@t*1.6
water-seven | sea/day | waterseven
san-faldo | shore/pink | carnival_mask houses@ll houses@rr
st-poplar | field/pink | tree:#f0a0c0 houses@ll train@rr
enies-lobby | sea/day | enieslobby*.95
thriller-bark | sea/dark | castle_dark*1.1 batwings@t gate_mouth@b
florian-triangle | sea/mist | ghostship
lulusia-kingdom | town/red | castle explosion@t*1.6
mary-geoise | rocks/gold #b8483a | marygeoise@0,34,.92
marineford | sea/day | marinehq
sabaody | shore/day | bubbletree*1.1 bubbletree@ll bubbletree@rr
fishman-island | under/day | bubble_city coral@ll coral@rr
impel-down | under/day #1f4a7a | impel
amazon-lily | forest/day | mountain_hole beast/snake:#8ac05a@rr hearts@tr
rusukaina | forest/green | beast/lion:#c8843a@rr bigtrees@bg volcano@l
guanhao | sea/day | island pines@rr*.8
calm-belt-paradise | sea/day | beast/snake:#4a8a7a@c boat@ll*.8
calm-belt-newworld | sea/sunset | beast/snake:#8a4a7a@c ship@rr*.8
punk-hazard | sea/day | firehalf*1.1
dressrosa | town/day | dressrosa
green-bit | forest/day | bridge_iron bigtrees@bg fin@b*1.4
zou | sea/mist | zou@0,-14,1.05
whole-cake-island | field/pink | cakecastle*1.15 candy@ll lollipop@rr
totland | sea/pink | cakecastle@c*.8 candyisle@ll candyisle@rr
wano | mountains/pink | wano
onigashima | sea/storm | skull_island*1.2
germa-kingdom | sea/day | castle:#8a94a8:#3a3a5a snailship@b*2.2
karakuri-island | snow/day | gears houses@rr
baldimore | snow/day | whitedome gear@tr pines@ll
sphinx-island | field/day | houses beast/cat:#d8a04a@rr mustache_mark@t
momoiro-island | shore/pink | heart castle:#ffd0e8:#e05a9a@ll palmtree:#ff9ac8@rr
kuraigana-island | rocks/dark | castle_dark cross_mark:#c8c8d0@ll deadtree@rr
mogaro-kingdom | rocks/dawn | castle palmtree@ll
new-marineford | sea/dawn | marinehq gull:#2a5a9a@t
mystoria-island | sea/purple | island question@tr
risky-red-island | sea/red | island:#c83a3a
winner-island | sea/day | island trophy@tr*1.3
flevance | city/dawn #f0f0f4 | hospital:#ffffff houses:#f8f8fc@ll houses:#f8f8fc@rr
white-city | town/dawn #f0f0f4 | houses:#f8f8fc houses:#f0f0f8@rr
lvneel-kingdom | town/day | castle ship@rr*.8
spider-miles | rocks/dark | scraps tower_ruin@rr
minion-island | snow/night | mansion chest@rr*.8
whiteland-kingdom | snow/day | castle:#e8f0f8:#a8c0d8 pines@ll pines@rr
ohara | shore/day | ohara*1.1
god-valley | rocks/red | crater*1.2 skull@tr swords_crossed@t*1.2
kano-country | mountains/day | pagoda:#d8a83a lantern@tl lantern@tr
las-camp-region | sea/day | tent@c*.8 island@rr
sorbet-kingdom | field/day | castle church@ll
torino-kingdom | forest/day | nest_tree beast/bird:#e07a3a@rr
karate-island | shore/day | dojo fist@tr
castle-town | town/day | castle bigwall@b*1.7
church | field/dawn | church*1.1 tree@rr
elderly-village | field/sunset | houses staff@rr
judo-island | shore/dawn | dojo belt@tr
alubarna | desert/gold | palace_dome*1.1 stairs@b*1.2 clock@tr
upper-yard | sky/green | bigtrees*1.1 temple@rr
pucci-island | shore/day | counter:#f0a03a bowl@tr
egghead | sea/day | egg_island
elbaf | field/day | elbaf
foodvalten | shore/sunset | meat island@ll flag@rr
raijin-island | sea/storm | island bolt@t*1.8 bolt@tl bolt@tr
baltigo | desert/dawn #f0ece0 | fortress:#f4f0e4 beast/dragon:#4a8a5a@tr
beef-kingdom | field/day | castle beast/ox:#8a5a3a@rr
roshwan-kingdom | snow/day | castle houses@rr
kyuka-island | shore/day | beachset palmtree@rr
tamarisk | desert/day | domehouses palmtree@rr
kenzan-island | mountains/day | shield staff@rr
namakura-island | shore/dark | skull guitar@tr
banaro-island | rocks/dark | fire@l blackhole@r
shift-station | sea/day | station
scrap-island | shore/sunset | scraps*1.1 anchor@tr
hundred-island | shore/day | text/100:#ffffff island@bg
yukiryu-island | snow/night | beast/dragon:#c8e0f8@c
ballon-terminal | sky/day | balloon@l balloon:#4a8ad0@r station@b*1.8
karai-bari-island | shore/day | tent*1.1 clown_face@tr
hachinosu | sea/dark | skull_island*1.15
loadstar-island | sea/gold | island compass@t*1.4
cypress-island | shore/day | pines island@bg
flower-capital | town/pink | pagoda lantern@tl lantern@tr houses@ll houses@rr
kuri | field/sunset | houses tree:#f0a0c0@rr pagoda@bg*.6
boin-archipelago | forest/green | plant_mouth@l plant_mouth@r
tl-sweet-city | field/pink | cakecastle houses:#ffd0e0@ll houses:#c8f0e0@rr
tl-cacao | field/pink | chocolate houses:#8a5a3a@ll
tl-nuts | field/gold | nuts castle@bg*.6
tl-funwari | sky/pink | cloud:#ffe0f0 cake@b*1.4
tl-milenge | field/pink | meringue candy@tr
tl-jam | field/red | jar:#e03a5a
tl-milk | field/day | milk_bottle cloud@ll
tl-biscuits | field/gold | biscuit*1.05 biscuit@ll biscuit@rr
tl-candy | field/pink | candy lollipop@ll lollipop@rr
tl-cheese | field/gold | cheese
tl-komugi | field/gold | wheat windmill@rr
tl-flavor | field/pink | cup:#ffd0e0 candy@tr
tl-kibi | field/sunset | dangos wheat@rr
tl-margarine | field/gold | butter
sky-angel-island | sky/day | domehouses:#f8f4ec wings:white@t*1.4 palmtree@rr
sky-gods-shrine | sky/gold | sanctuary:#c8a03a tree@ll drum4@t*1.4
sky-shandora | forest/gold | ruins:#e8c050 bell:gold@t*1.6
sky-heavens-gate | sky/day | gate_cloud
sky-cloud-end | sky/dawn | milky_road boat@rr*.8
dr-royal-palace | town/day | castle rockplateau@bg flower@br
dr-corrida-colosseum | town/gold | arena*1.2 helm_gladiator@tr
dr-acacia | town/day | houses:#f0c8a0 flower@bl*1.2 flower:#ffd84a@br*1.2 boat@rr*.7
dr-flower-field | field/pink | flower@l*.7 flower:#ffd84a@c*.7 flower:#8ad0ff@r*.7
dr-riku-plateau | mountains/day | castle crown@t
sb-auction-house | hall #7a3a4a | stage mallet@t shackle@b*1.4
sb-shakky-bar | field/green | shakkybar bubbles@tr
sb-park | shore/day | ferris*1.15 bubbles@tl bubbles@tr
sb-grove-41 | shore/day | ship/skull:#c8843a bubble_big@c*1.2
sb-marine-base | shore/day | fortress:#e8ecf4 gull:#2a5a9a@t*1.3 bubbles@tr
mf-execution-platform | ice/red | scaffold*1.3
mf-plaza | rocks/day | marinehq cannon@ll cannon@rr
mf-headquarters | sea/day | marinehq*1.1
mf-bay | ice/day | wave:#c8ecff@l wave:#c8ecff@r ship@c*.8
mf-walls | sea/storm | bigwall*1.1 cannon@t
eg-labophase | sky/day | egg_dome gears@tr cloud@ll
eg-fabriophase | city/day | factorydome robot_head@rr gear@tr
eg-punk-records | sky/dawn | brain_tower
eg-old-lab | rocks/storm | lab_ruin flask@tr
eg-defense | lab | pod_tank@l pod_tank pod_tank@r wings:#26242e@t
fm-ryugu-palace | under | palace_dragon*1.05 coral@ll coral@rr
fm-gyoncorde | under | arena:#d8c0a8 bubbles@tr
fm-coral-hill | under | coral coral:#ffd84a@ll coral:#c86ae0@rr houses@bg*.5
fm-district | under/day #2a4a6a | houses/broken sharktooth@tr anchor@rr
fm-sea-forest | under | kelp@l kelp@r stele@c*.7
al-royal-palace | desert/day | palace_dome*1.15
al-rain-dinners | desert/night | casino beast/croc:#6a8a4a@t*1.4
al-sandora | desert/day | river*1.2 beast/fish:#8a6ab0@tr
al-spiders-cafe | rocks/day | counter:#6a4a7a spider@t cups_tea@br*1.4
al-desert | desert/gold | dunes beast/camel:#c89a5a@rr sun@t
al-tomb | cave #6a5a3a | stele torch@ll torch@rr
sky-giant-jack | sky/day | beanstalk*1.2
sky-ordeals | sky/green | gate:#e8e0c8@l*.7 gate:#e8e0c8@r*.7 ball@c*.5 bolt@t
sky-vearth | sky/gold | mound tree@0,-60,.5
sky-maxim | sky/storm | airship:#e8c050*1.1 bolt@tl
sky-lovely-street | sky/pink | market hearts@t
dr-smile-factory | cave #6a3a5a | factory apple_smile@tr
dr-tontatta | forest/green | mushroomhouse flower@ll flower:#ffd84a@rr
dr-sunflower | field/day | sunflower@l sunflower sunflower@r
dr-toy-house | town/pink | dollhouse toysoldier@rr
dr-flower-hill | field/dawn | flower:#e84a6a@l*.6 windmill flower:#ffd84a@r*.6
wn-ringo | snow/night | torii:#c83a34 swords_field@rr pines@ll
wn-hakumai | shore/dawn | pagoda boat@rr
wn-udon | rocks/sunset | cell/person chain@tr rock@ll
wn-kibi | field/gold | houses wheat@rr
wn-bakura | town/night | pagoda lantern@tl lantern@tr barrel@br
wn-amigasa | forest/sunset | houses strawcone@tr
wn-okobore | town/mist | houses/broken bowl@b
wn-oden-castle | field/sunset | ruins crane@t
wn-mt-atama | mountains/day | mountain_head
tl-chateau | field/pink | cakecastle*1.25
tl-seducing-woods | forest/purple | tree_face@l tree_face@r
tl-mirror-world | rift | mirror@l mirror mirror@r
tl-prisoner-library | hall #6a4a5a | book*1.1 shelves@ll shelves@rr
sb-lawless | shore/sunset | bubbletree houses/broken@rr skull@tr
sb-mangroves | shore/green | bubbletree@l bubbletree bubbletree@r
sb-grove-13 | field/green | num/13:white@t*1.5 bubbletree
sb-chambord | shore/day | island bubbles@t
mf-justice-tower | sea/day | tower:#e8ecf4*1.1 scale@tr
mf-frozen-bay | ice/day | wave:#c8ecff*1.1 icicles@tr
mf-drawbridges | sea/day | wallgate chain@tl chain@tr
eg-vegaforce | lab | giantrobot
eg-harbor | shore/day | dock egg_dome@rr
eg-frontier-gate | sky/day | egg_dome*1.1 laser@c
eg-kuma-room | room #6a5a8a | bubble_paw
fm-sunlight-tree | under | tree_light:#ffe9a0*1.2
fm-gyoverly | under | mansion:#ffd0e0 coral@ll coral@rr
fm-mermaid-cove | under | shell_big bubbles@tr coral@ll
fm-noah | under/day #1a4a6a | ship:#7a5a3a:#b8a888*1.2 chain@rr
id-entrance | under/day #1f4a7a | biggate:#5a6a7a
id-l1 | forest/red #a82a2a | needletrees@l needletrees@r
id-l2 | cave #5a4a3a | beast/lion:#8a6a9a@l beast/bird:#c84a3a@r
id-l3 | desert/red | cell deadtree@rr sun@t
id-l4 | lava | cauldron fire@ll fire@rr
id-l5 | ice/dark | cell icicles@t beast/wolf:#c8d8e8@rr
id-newkama | hall #c84a8a | stage hearts@t lipstick@b
id-l6 | cave #2a2a34 | cell/person cell/person@ll cell/person@rr
el-plaza | sky/day | flag:#e8ecf4 bigwall@bg*.8
el-tower | sky/day | tower:#e8ecf4*1.2 scale@tr
el-gates | sea/day | biggate:#c8ccd8*1.2
el-bridge | sea/sunset | bridge_stone*1.4
el-courthouse | sky/day | courthouse
el-station | sea/day | station
ws-galley-la | shore/day | crane_build hammer@tr num/1:white@tl
ws-dock1 | shore/day | shipbuild
ws-iceburg-mansion | town/night | mansion*1.1 fire@tr
ws-franky-house | shore/day | frankyhouse
ws-blue-station | sea/day | station:#4a8ad0
ws-aqua-laguna | sea/storm | wave:#3a7ab0*1.4 houses@rr*.7
tb-mast-mansion | rocks/dark | mansion:#6a5a7a syringe@tr deadtree@ll
tb-forest | forest/dark | deadtree@l deadtree@r zombiehand@c
tb-graveyard | field/dark | tombs zombiehand@rr*1.2 batsmall@tr
tb-wonder-garden | field/purple | ghost_cute@l ghost_cute@r teddy@c
tb-throne | hall #3a2a4a | throne:#5a3a6a batwings@t
tb-brook-room | hall #4a3a4a | piano skull@t
zo-kurau | forest/day | tree_giant houses@ll houses@rr
zo-whale-forest | forest/green | whaletree
zo-right-belly | forest/day | bigtrees beast/dog:#d8b070@c*.8
zo-guardians | forest/sunset | watchtower beast/ox:#6a4a3a@rr
zo-spine | mountains/mist | road beast/elephant:#a8a4b8@tr*1.6
zo-poneglyph | cave #4a3a3a | stele:#c83a3a torch@ll torch@rr
ph-fire | lava | volcano fire@ll fire@rr
ph-ice | ice/storm | mountain:#a8dcf0 icicles@tr
ph-lab | snow/storm | factorydome vial@tr
ph-biscuits-room | room #a89ac0 | candy@t bed ball_play@br*1.2 teddy@rr
ph-gas-lake | swamp/purple | gascloud*1.1 skull@tr
ph-entrance | rocks/red | wallgate letter/R:#e03a3a@t*1.4 noentry@rr
am-castle | forest/pink | castle:#f0d0c0:#c84a6a beast/snake:#8ac05a@tr
am-arena | rocks/sunset | arena*1.1 bow@tr
am-bath | hall #a87a9a | pool/steam hearts@t
am-village | forest/day | houses:#f0d0b0 bow@tr
am-forest | forest/green | bigtrees beast/boar:#6a4a3a@c*.9
dm-castle | snow/dawn | castle*1.05 plus:#e04a4a@tr
dm-rockies | snow/day | drum_mountain*1.1
dm-bighorn | snow/day | houses pines@ll pines@rr
dm-cocoa-weed | snow/dawn | houses cup:#8a5a3a@tr
dm-robelle | snow/sunset | houses/broken petals@t
dm-gyasta | snow/day | houses@l houses@r pines@c*.8
mg-pangea | rocks/gold #b8483a | castle_white*1.2
mg-empty-throne | hall #6a5a4a | throne*1.05 swords_field@b*1.4
mg-reverie-hall | hall #8a6a4a | table_round crown@t
mg-slaves | cave #4a3a3a | shackle@t*1.6 cell/person
mg-national-treasure | ice/dark | straw:#e8c86a@c crystal@bg*.8
mg-red-port | rocks/day #c8483a | dock elevator@rr
dw-foosha | field/day | windmill*1.1 houses@rr
dw-goa | town/day | castle houses:#f0e0c0@ll houses:#f0e0c0@rr
dw-gray-terminal | rocks/sunset | scraps*1.2 smoke@t
dw-colubo | mountains/day | house_small tree@ll beast/boar:#6a4a3a@rr
dw-edge-town | town/sunset | houses houses/broken@rr bigwall@bg*.7
lt-scaffold | town/storm | scaffold*1.4 bolt@tr
lt-main-street | town/day | market houses@ll houses@rr
lt-sword-shop | room #8a6a4a | swords_rack counter@bg*.8
lt-port | shore/storm | dock ship@rr
lt-lighthouse | shore/night | lighthouse*1.2
jy-mock-town | shore/day | houses barrel@br*1.3 skull@t
jy-cricket-house | shore/day | half_house*1.2
jy-knock-up | sea/storm | knockup*1.2
jy-south-half | forest/sunset | ruins bigtrees@bg
jy-bar | room #7a5a3a | barcounter mug@tr
oh-tree | field/day | tree_giant*1.25 shelves@c*.4
oh-harbor | shore/day | dock ship@rr
oh-archaeology | hall #7a6a4a | shelves openbook@b*1.4 bones@t
oh-lake | shore/day | pool*1.4 tree_giant@tr*1.4
oh-olvia-lab | room #6a7a6a | desk stele@tr
eb-village | snow/day | longhouse longhouse@ll longhouse@rr
eb-sacred-tree | sky/gold | tree_giant*1.4
eb-dueling-ground | rocks/sunset | swords_crossed bones@b axe@tr
eb-forge | lava/dark | anvil hammer@tr fire@ll
eb-hall | hall #7a5a3a | longtable shield@t
gv-hunt | rocks/red | target bow@tr skull@rr
gv-village | field/red | houses/broken fire@rr
gv-landing | shore/red | ship/skull:#a83a2a@l ship:#6a7a94@r
gv-forest | forest/red | bigtrees*1.1
gk-castle | sea/sunset | castle:#8a94a8:#3a3a5a num/66:white@t*1.4
gk-snail-ships | sea/day | snailship*1.1 snailship@rr
gk-lab | lab #5a4a7a | pod_tank@l pod_tank pod_tank@r helix@t
gk-barracks | hall #5a5a7a | soldiers_row num/66:white@t
gk-sora | room #c8b0d0 | bed flower@tr flower@tl
laugh-tale | sea/gold | island*1.1 crown@t*1.4 question@tr
space | space | planet@l*1.1 moon@r comet@t
sniper-island | shore/dawn | island target@t*1.4
space-terra | space | globe*1.2
space-luna | space | fullmoon*1.2 airship:#e8c050@tr
space-birka | space | ruins moon_ground@bg
space-polar-star | space | sparkle*1.2
space-pirates | space | spaceship skull@tr
first-world | rift | fire sun@t
second-world | rift | cloud_forest@c moon@t
third-world | rift | wave sun@t
all-blue | sea/day | beast/fish:#e07a4a@l*.9 beast/fish:#4a9ae0@r*.9 beast/fish:#ffd84a@b*1.2
kuren-village? | field/day | houses pines@ll boat@rr windmill_pin@tr
rubeck-island? | sea/mist | island*1.2 pines@-20,-54,.42 houses@34,-34,.34 ship@ll
swallow-island? | sea/day #3a7ab0 | island*1.2 houses@-10,-42,.42 pine@40,-52,.3 beast/bird:#4a5a8a@tr
rakesh? | mountains/day | houses:#d8d0c0 hill@ll pine@rr
notice-town? | town/day | houses paper:#f4ead0@tr well@ll house_big@rr
deol-kingdom? | snow/day | castle:#c8d0e0 houses@ll pines@rr
downs-island? | sea/day | island*1.2 hill@0,-46,.42 tree@30,-60,.26 boat@rr
ilisia-kingdom? | shore/gold | castle:#e8d0b0:#4a7a9a palmtree@ll houses@rr
toron-island? | sea/dawn | island*1.2 lighthouse@10,-54,.44 gull:white@tl
bailywood-kingdom? | field/sunset | palace_dome:#d8a890 bigtrees@ll houses@rr
briss-kingdom? | shore/day | castle_white cliff:#b04a34@rr houses@ll
centaurea-kingdom? | field/day | castle:#e8d8e8:#8a5ab0 flower:#b06ad0@ll houses@rr
betorilla-island? | sea/gold | island*1.2 flower:#e0506a@0,-60,.42 houses@-44,-34,.3 palmtree@48,-50,.3
renaise? | sea/day | island*1.2 castle@0,-50,.4 ship@ll
nanimonai-island? | sea/mist | island*1.2 question@0,-66,.36
ukkari-island? | shore/dawn | pool/steam*1.05 island@bg*.5 palmtree@ll houses@rr
foolshout-island? | sea/sunset | island*1.2 cliff@-10,-46,.4 jolly@tr ship@rr
harahetania? | field/sunset #b8a070 | houses/broken deadtree@ll deadtree@rr bowl@tr
mansera-island? | sea/day | island*1.2 market@0,-40,.4 train@b*1.2
newbari-island? | sea/mist | island*1.2 house_small@-16,-44,.4 deadtree@40,-50,.32 ghost_cute@tr
chol? | sea/pink | island*1.15 pagoda_small@0,-52,.4 petals:pink@tl boat@rr
`;
export const arcs = `
romance-dawn | sea/dawn | boat@c*1.2 straw@up*1.1 who/luffy@wl who/shanks@wr
orange-town | town/day | who/buggy@wr who/zoro@wl cannon@up
syrup-village | shore/night | who/usopp@wl who/kuro@wr
baratie | sea/day | ship/star:#4a8a5a:#fbf6e8@up who/sanji@wl who/don-krieg@wr
arlong-park | shore/sunset | pagoda@up who/nami@wl who/arlong@wr
loguetown | town/storm | scaffold@up*1.3 who/luffy@wl who/smoker@wr
sorbet | room #8a7a9a | hearts@up who/bonney@wl who/kuma@wr
flevance | city/dawn | hospital@up who/law@wl who/corazon@wr
god-valley | rocks/red | who/roger@wl who/garp@wc who/rocks@wr
ohara | shore/red | ohara@up*1.2 fire@b*1.5 who/robin@wl who/saul@wr
sabaody | forest/green | bubbletree@up*1.6 who/luffy@wl who/rayleigh@wr
amazon-lily | forest/pink | beast/snake:#8ac05a@wr*1.1 who/hancock@wl
impel-down | cave #7a2a2a | cell@up*1.2 who/luffy@wl who/magellan@wr
marineford | ice/red | scaffold@up who/ace@wc who/whitebeard@w1 who/akainu@w2
fishman-island | under | coral@bl*2 who/shirahoshi@wl who/hody@wr
reverie | hall #a8783a | globe4@up who/vivi@wl who/imu@wr
drum | snow | castle@up who/chopper@wl who/wapol@wr
alabasta | desert/sunset | who/vivi@wl who/crocodile@wr temple:#e8c88a@up
skypiea | sky/day | who/enel@wr who/luffy@wl bell:gold@up
water-seven | sea/night | waterseven@up*1.1 who/franky@wl who/lucci@wr
enies-lobby | sky/sunset | enieslobby@up*1.05 who/robin@wl who/lucci@wr
thriller-bark | sea/dark | castle_dark@up who/brook@wl who/moria@wr
punk-hazard | lava/day | snow:#a8e0ff@ul fire@ur who/law@wl who/caesar@wr
dressrosa | field/pink | dressrosa@up*1.1 who/doflamingo@wr who/luffy@wl
whole-cake | field/pink | cakecastle@up who/big-mom@wr who/sanji@wl
wano | town/night | wano@up*1.1 who/luffy@wl who/kaido@wr
egghead | sea/day | egg_dome@up*1.2 who/vegapunk@wl who/kizaru@wr
jaya | shore/day | who/bellamy@wl who/blackbeard@wr
long-ring | field/day | who/foxy@wl who/aokiji@wr ball_play@up
zou | sea/mist | zou@up*1.1 who/inuarashi@wl who/nekomamushi@wr
post-war | shore/gold | who/luffy@wl who/jinbe@wr straw@up*.8
reverse-mountain | mountains/day | wave:#6ac0f0@c*1.2 ship:#a87a4a:#fbf6e8@up
whisky-peak | rocks/night | cactus@ul cactus@ur who/zoro@wl who/igaram@wr
little-garden | forest/green | beast/dino:#6a9a5a@up who/dorry@wl who/brogy@wr
post-enies-lobby | shore/day | ship/skull:#c8843a:#fbf6e8@up who/franky@wl who/garp@wr
return-to-sabaody | forest/dawn | bubbletree@up*1.6 num/2:white@tr who/luffy@wl who/zoro@wr
elbaf | snow/gold | elbaf@up*1.1 who/loki@wr who/luffy@wl
`;
export const nations = `
east-blue | sea/day | island*1.15 windmill@0,-50,.46 baratie@150,20,.5 who/luffy@-116,26,.42
north-blue | sea/mist | island*1.15 pines@0,-52,.46 snow:white@tl houses@30,-24,.3 who/law@-116,26,.42
west-blue | sea/sunset | island*1.15 tree_giant@0,-56,.5 book@tr*1.2 who/robin@-116,26,.42
south-blue | sea/gold | island*1.15 palmtree@-20,-52,.46 castle@36,-40,.36 flower:#e0506a@tr who/rouge@-116,26,.42
grand-line-paradise | sea/day | reverse_mountain*1.05 logpose@tr*1.3 ship@ll
grand-line-new-world | sea/storm | volcano@bg*.6 ship@c*.8 jolly@t*1.2 who/kaido@-124,26,.44 who/big-mom@124,26,.44
calm-belt | sea/day | beast/snake:#3a7a9a@c*1.1 fin:#4a7a6a@ll*1.2 fin:#4a7a6a@rr*1.2 boat@b*1.1
red-line | sea/day | cliff_wall:#b04a34*1.3 castle_white@0,-86,.5 cloud@ll cloud@rr
`;
