/** Disegni di tecniche, stemmi, luoghi e archi. Formato: `scripts/art/compose.ts`. */
export const prefixes = { character: 'char-sl-', jutsu: 'tec-sl-', clan: 'faction-sl-', location: 'loc-sl-', arc: 'arc-sl-', nation: 'nation-sl-' };
export const abilities = `
the-system | dark #1f5ac8 | sys_window:#5ab8ff who/sung-jinwoo@-104,104,.44
level-up-ability | aura #2a6ad8 | arrow_up:#6ad0ff letter/LV:white@br*1.6 sparkle:#a8e8ff@tl who/sung-jinwoo@-104,104,.44
shadow-extraction | dark #3a3ac8 | skeleton_hand:#6a7aff smoke:#4a4ab8@b*1.8 who/sung-jinwoo@-104,104,.44
shadow-soldiers | dark #2a3ab0 | armorhelm:#2a2a4a@-92,-10,.72 armorhelm:#2a2a4a@92,-10,.72 who/igris@0,44,.62
shadow-preservation | dark #3a3a7a | who/sung-jinwoo@0,10,.6 soldiers_shadow@b*1.8
shadow-exchange | dark #4a3ab8 | swap:#a89aff@0,-60,1 who/igris@-76,66,.5 who/sung-jinwoo@76,66,.5
monarchs-domain | dark #3a2a9a | mud:#2a2470@0,70,1.4 crown:#8a7aff rings_ground:#8a7aff@0,70,1.3 who/sung-jinwoo@0,108,.48
ashborn-inheritance | dark #3a2ab0 | who/ashborn heart:#5a4ad8@br*1.4
rulers-authority | waves #7a5ac8 | palm:#f0d0c0 rock@tl rock@tr dagger@br*1.2 who/sung-jinwoo@-104,104,.44
rulers-vessel | rays #d8b84a | wings:#fff4c8@c*1.15 who/sung-ilhwan@0,30,.6 halo:gold@t*1.3
transformation-magic | impact #b8803a | beast/tiger:#f0f0f0:gold claws:#ffe0a0@br*1.6 who/baek-yoonho@-104,104,.44
fire-magic | impact #c8421a | fire:#ff7a2a staff@br*1.5 who/choi-jongin@-104,104,.44
healing-magic | aura #4aa85a | plus:#7ae08a sparkle:#d8ffb8@tr light:#d8ffb8@b*1.2 who/min-byunggu@-104,104,.44
swordsmanship | speed #c8a83a | sword:#e8ecf4 slashes:#ffe45a@tl*1.4 who/cha-hae-in@-104,104,.44
taunt | waves #a83a2a | shield:#8a92a8 scream:#ff8a6a@c*1.1 
kaisel-flight | speed #3a4ab8 | beast/dragon:#2a2a58:#8a7aff batwings:#2a2a58@t*2
kamishs-wrath | dark #a82a3a | dagger:#d8dce8@-50,0,1.2,-20 dagger:#d8dce8@50,0,1.2,20 who/sung-jinwoo@0,108,.48
cup-of-reincarnation | rays #c8a03a | cup:gold rewind:#a8d8ff@b*1.3 who/sung-jinwoo@-104,104,.44
`;
export const emblems = `
korean-hunters-association | shield #2a4a8a | shield:#d8dce8 taeguk@c*.45 who/go-gunhee@-104,104,.42
japanese-hunters-association | shield #c83a3a | shield:#d8dce8 ball:#e03a3a@c*.3 who/matsumoto-shigeo@-104,104,.42
hunters-guild | shield #c8582a | bow:#ffe0b0 arrow:#ffffff@c*.9 fire@b who/choi-jongin@-104,104,.42
white-tiger-guild | shield #4a6a8a | beast/tiger:#f8f8f8:#5ab0e0@0,4,.95 who/baek-yoonho@-104,104,.42
ahjin-guild | shield #26244a | letter/A:#a89aff wings:#8a7aff@c*.9 who/sung-jinwoo@-104,104,.42
knights-guild | shield #7a7a84 | knighthelm:#c8d0dc who/park-jongsoo@-104,104,.42
scavenger-guild | shield #a87a2a | beast/lion:gold@0,4,.95 who/thomas-andre@-104,104,.42
draw-sword-guild | banner #3a3a5a | katana:#e8ecf8 crescent_mark:#ffd84a@t who/goto-ryuji@-104,104,.42
shadow-army | none #2a2a8a | who/igris@-100,-10,.6 who/beru@100,-10,.6 soldiers_shadow@b*2.4
monarchs | none #3a1a5a | who/antares@-104,-10,.54 who/sillad@104,-10,.54 who/baran@-54,64,.56 who/legia@62,64,.54
rulers | none #c8a83a | wings:white@bg*.7 person:#fff4c8@c*.9 halo:gold@t*1.2
`;
export const places = `
south-korea | city/day | skyline taeguk@t*1.4
japan | shore/pink | pagoda portal@tr
tokyo-s-rank-gate | city/red | portal:#8a7aff*1.15 skyline@bg*.8
united-states | city/day | skyline star:gold@tr
china | mountains/day | pagoda:#c83a34 dragoncoil@tr
gates | rift #2a3a8a | portal:#5ab0ff*1.2
jeju | shore/red | nest volcano@ll beast/ant:#4a3a5a@rr
seoul | city/night | tower_seoul skyline@ll skyline@rr
double-dungeon | hall #4a4a5a | throne statues@bg*1.1 eyes@t
demon-castle | lava/dark | castle_dark*1.2
red-gate | snow/dark | portal:#e03a4a*1.15 pines@ll pines@rr
chaos-world | rift #3a1a4a | crack eyes@t orb_black@rr
earth | space | globe*1.2
`;
export const arcs = `
d-rank-dungeon | hall #4a5a6a | statues@up who/sung-jinwoo@wc
reawakening | room #5a6a8a | sys_window@up who/sung-jinwoo@wc
instant-dungeon | cave #3a4a6a | key@up beast/wolf@wr*.8 who/sung-jinwoo@wl
dungeon-and-lizards | cave #4a5a3a | beast/lizard:#6a9a4a@wr*.8 dagger@up who/sung-jinwoo@wl
dungeon-and-prisoners | cave #5a4a4a | shackle@up who/song-chiyul@wl who/sung-jinwoo@wr
yoo-jinho-raid-party | city/day | portal:#5ab0ff@up who/sung-jinwoo@wl who/yoo-jinho@wr
job-change | hall #2a2a5a | crown:#8a7aff@up who/igris@wr who/sung-jinwoo@wl
red-gate | snow/dark | portal:#e03a4a@up who/sung-jinwoo@wl beast/wolf:white@wr*.8
demon-castle | lava | castle_dark@up who/sung-jinwoo@wl who/esil-radiru@wr
retesting-rank | lab | letter/S:gold@up who/sung-jinwoo@wl who/go-gunhee@wr
hunters-guild-gate | cave #6a4a3a | who/sung-jinwoo@wl who/cha-hae-in@wr
return-to-demon-castle | lava/dark | crystalcave@up*.8 who/sung-jinwoo@wl who/baran@wr
jeju-island | shore/red | nest@up*1.2 who/sung-jinwoo@wl who/beru@wr
recruitment | city/gold | papers@up who/sung-jinwoo@wl who/cha-hae-in@wr
ahjin-guild | city/dawn | letter/A:#a89aff@up who/sung-jinwoo@wl who/yoo-jinho@wr
double-dungeon | hall #4a4a5a | throne@up*1.2 statues@c*1.4 who/sung-jinwoo@wc
japan-crisis | city/red | portal:#8a7aff@up giant:#7a5a4a@126,70,.9 who/sung-jinwoo@wl
international-guild-conference | hall #5a6a9a | globe@up who/sung-jinwoo@wl who/thomas-andre@wr
monarchs-war | snow/storm | who/sillad@wr who/sung-jinwoo@wl
final-battle | mountains/red | beast/dragon:#c83a2a@up who/sung-jinwoo@wl who/antares@wr
epilogue | city/dawn | clock@up who/sung-jinwoo@wc
side-story | field/pink | hearts@up who/sung-jinwoo@wl who/cha-hae-in@wr
`;
export const nations = `
south-korea | city/day | tower_seoul skyline@ll skyline@rr taeguk@tr*1.2 who/sung-jinwoo@-116,26,.42
japan | shore/day | mountain:#7a9ac8@bg*.6 pagoda torii@rr katana@tl*1.2 who/goto-ryuji@-116,26,.42
united-states | city/sunset | skyline skyscraper@rr star:gold@tl*1.2 who/thomas-andre@-116,26,.42 who/christopher-reed@116,26,.42
china | mountains/dawn | pagoda:#c83a34*1.05 dragoncoil@tr*1.4 who/liu-zhigang@-116,26,.42
`;
