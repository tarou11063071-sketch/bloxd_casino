// ============================================================================
// 04_dmon_map.js  -  BLOKEMON: the maps of the world, 11 x 11 fields each, and who stands there
// ----------------------------------------------------------------------------
//   0 - 25   area a: town 3a, field 3a + 1, field 3a + 2 (the way out); 24 25 = hidden sanctuary      26 home  27 lab  28 center  29 shop  30 gym  31 house  32 - 34 base of Team Void
//   T R trees, rocks   W water (lava, mud)   w tall grass: wild ones   f flowers   , path   . ground   # wall   _ floor   = counter   B P N furniture, computer, statue   x way out   s sign
//   C S G H M L V X  a building of 3 x 3 (center shop gym house home lab league base), its door is in the middle below
//   0 - 9    somebody of BM_PEOPLE[map]      a b  a thing to pick up (BM_FINDS)
// ============================================================================
var BM_MAPS = [
  "MMMTLLLTGGG/MMM.LLL.GGG/MMM.LLL.GGG/T,,,,,,,,,T/Tf..,..f.2T/CCC.,SSS..T/CCC.,SSS.sT/CCC.,SSS..T/T,,,,,,,,,,/Tf.0..1.f.T/TTTTTTTTTTT",
  "TTTTT,TTTTT/Twww.,.wwwT/Twww.,.wwwT/Twww.,.wwwT/T....,..0.T/TTT..,..TTT/Twwf.,.fwwT/Twww.,.wwaT/,,,,,,.wwwT/T..1...wwwT/TTTTTTTTTTT",
  "TTTTT,TTTTT/TTTTT0TTTTT/TTTTT,TTTTT/Twww.1.wwwT/Twww.,.wwwT/T....,....T/TTT..,..2.T/Tfff.,.wwwT/Twww.,.wwwT/Twwwa,.wwwT/TTTTT,TTTTT",
  "TTTTTTTTTTT/CCC.GGG.SSS/CCC.GGG.SSS/CCC.GGG.SSS/T,,,,,,,,,T/Tf.0.,.HHHT/TT..s,.HHHT/T.f..,.HHHT/T.1..,,,,,,/T..2.,..f.T/TTTTT,TTTTT",
  "TTTTTTTTTTT/TawwwTwwwwT/TwwwwTwwwwT/Twww.T.wwwT/T.....0...T/TTT,,,,,,,,/TTT,..wwwwT/TTT,1.wwwwT/,,,,..wwwwT/Twwww.TTTTT/TTTTTTTTTTT",
  "TTTTT,TTTTT/TTTTT0TTTTT/TTTTT,TTTTT/Tww..1..wwT/Twww.,.w2wT/,,,,,,.wwwT/Twww....wwT/TwwwwTTwwwT/TwwwwTTwwwT/Tfff.TT..aT/TTTTTTTTTTT",
  "RRRRRRRRRRR/GGG.CCC.SSS/GGG.CCC.SSS/GGG.CCC.SSS/R,,,,,,,,,R/R.0..,.HHHR/R...s,.HHHR/R....,.HHHR/,,,,,,,,,,R/R.1..,..2.R/RRRRR,RRRRR",
  "RRRRR,RRRRR/Rwww.,.wwwR/Rwww.,.wwwR/Rwww.,.wwwR/R.0..,..RRR/RRRR.,.RRaR/Rwww.,.wwwR/Rwww.,.1..R/Rwww.,,,,,,/Rww......wR/RRRRRRRRRRR",
  "RRRRRRRRRRR/RRRRRRRRRRR/RRRRRRwwwwR/,0,1,,wwwwR/RRRRR,..wwR/Rwww.,.2..R/Rwww.,.RRRR/Rwww.,.wwwR/RRR..,.wwwR/Ra...,.wwwR/RRRRR,RRRRR",
  "WWWWWWWWHHH/WWWWWWWWHHH/WWWsf..fHHH/T,,,,,,,,,,/CCC.GGG.SSS/CCC.GGG.SSS/CCC.GGG.SSS/T,,,,,,,,,T/T.0..,..1.T/T..f.,2.f.T/WWWWW,WWWWW",
  "WWWWW,WWWWW/W....,.wwwT/Wwww.,.wwwT/Wwww.,.wwwT/Www0.,....T/W....,,,,,,/W......1..T/Wwwww.wwwwT/Wwwww.wwwwT/Wa.......TT/WWWWWWWWWWW",
  "WWWWWWWWWWW/WWWWWWWWWWW/WwwwwWWWWWW/WwwwwWWWWWW/W....WWWWWW/,,,,.WWWWWW/W..,.2.WWWW/Wwa,...WWWW/Www,,,,1,0,/Wwww...WWWW/WWWWWWWWWWW",
  "TTTTT,TTTTT/CCC..,..SSS/CCC..,..SSS/CCC.s,..SSS/T,,,,,,,,,T/GGG.0,..HHH/GGG..,..HHH/GGG..,1.HHH/,,,,,,,,,,T/T.f....2.fT/TTTTTTTTTTT",
  "TTTTTTTTTTT/TwwwTwwwwaT/TwwwTwwwwwT/Tww...wwwwT/T........TT/T.0..,,,,,,/TTT..,..1.T/Twww.,.TTTT/Twww.,.wwwT/Twww.,.wwwT/TTTTT,TTTTT",
  "TTTTT,TTTTT/TTTTT0TTTTT/TTTTT,TTTTT/Twww.1.wwwT/Twww.,.wwwT/,,,,,,..2.T/Twww...wwwT/TTTT.TTwwwT/Twww.wwwwwT/Tawww.wwwwT/TTTTTTTTTTT",
  "TTTTTTTTTTT/SSS.GGG.CCC/SSS.GGG.CCC/SSS.GGG.CCC/T,,,,,,,,,T/WWW.0,.HHHW/WWW.s,.HHHW/WW...,.HHHW/,,,,,,,,,.W/T.1..,.2..T/TTTTT,TTTTT",
  "TTTTTTTTTTT/TwwwwWWWWaT/TwwwwWWWW.T/Twwww..wwwT/T.0....wwwT/,,,,,,.wwwT/TWWWW,.WWWT/TWWWW,.1..T/Twwww,,,,,,/Twwwww..wwT/TTTTTTTTTTT",
  "TTTTT,TTTTT/TTTTT0TTTTT/TTTTT,TTTTT/Twww.1.WWWT/Twww.,.WWWT/T.2..,,,,,,/TWWW...wwwT/TWWW.wwwwwT/TWWW.wwwwwT/Ta....wwwwT/TTTTTTTTTTT",
  "TTTTT,TTTTT/CCC..,..GGG/CCC..,..GGG/CCC.s,..GGG/T,,,,,,,,,T/SSS.0,..HHH/SSS..,..HHH/SSS..,1.HHH/T,,,,,,,,,T/T.f..,.2.fT/TTTTT,TTTTT",
  "TTTTT,TTTTT/Twwww,wwwwT/Tw.ww,ww.wT/T..0.,....T/TTT.T,T.TTT/Twww.,.wwwT/Twww.,.wwwT/T....,.1..T/TT.TT,TT.TT/Twww.,.wwaT/TTTTT,TTTTT",
  "TTTTTTTTTTT/TwwwwwwwwaT/TwwwwwwwwwT/T.........T/TTTT.TTTTTT/Twww.wwwwTT/Twww.wwwwTT/Twww...TTTT/Twww.,,1,0,/T.2..,.TTTT/TTTTT,TTTTT",
  "RRRRR,RRRRR/GGG..,..CCC/GGG..,..CCC/GGG.s,..CCC/R,,,,,,,,,R/HHH.0,..SSS/HHH..,..SSS/HHH..,1.SSS/,,,,,,,,,,R/R..W.2.WW.R/RRWWWWWWWRR",
  "RRRRRRRRRRR/RwwwwRwwwaR/RwwwwRwwwwR/Rww....wwwR/R..0......R/,,,,,,.WWWR/RWWW.,.WWWR/RWWW.,.1..R/Rwww.,.wwwR/Rwww.,.wwwR/RRRRR,RRRRR",
  "RRRRR,RRRRR/XXX.R0R.VVV/XXX.R,R.VVV/XXX..,..VVV/R,,,,,,,,,R/RWW..,,,,,,/RWW.2,.wwwR/Rwww...wwwR/Rwww.R.wwwR/Ra...R.wwwR/RRRRRRRRRRR",
  "TTTTTTTTTTT/Twww.0.wwwT/Twww...wwwT/TWWW.,.WWWT/TWWW.,.WWWT/Twww.,,,,,,/Twww.,.wwwT/TWWW.,.WWWT/TWWW.,.WWWT/Tawww,wwwbT/TTTTT,TTTTT",
  "TTTTTTTTTTT/T.0.www.1.T/T...www...T/TWW.www.WWT/TWW..,..WWT/,,,,,,,.wwT/TWW..,..WWT/TWW.www.WWT/T...www...T/T.2.www.3.T/TTTTTTTTTTT",
  "###########/###########/##BB___PB##/##_______##/##_0_____##/##___BB__##/##___BB__##/##_______##/#####x#####/###########/###########",
  "###########/###########/##BB_0_BB##/##_______##/##BB___1B##/##_______##/##N_____N##/##_______##/#####x#####/###########/###########",
  "###########/###########/##P__0__B##/##_=====_##/##_______##/##_______##/##1_____2##/##_______##/#####x#####/###########/###########",
  "###########/###########/##BB0BBBB##/##===___B##/##_____1_##/##B_____B##/##B_____B##/##_______##/#####x#####/###########/###########",
  "###########/##N__0__N##/##__,,,__##/##__,,,__##/##N_,,,_N##/##__,,,__##/##__,,,__##/##N1,,,_N##/#####x#####/###########/###########",
  "###########/###########/##BBB__BB##/##___0___##/##_______##/##_BB____##/##_BB____##/##_______##/#####x#####/###########/###########",
  "#####_#####/##_______##/##_______##/##N_0___N##/##_______##/##_______##/##N___1_N##/##_______##/##_______##/#####x#####/###########",
  "#####_#####/##_______##/##N__0__N##/#####_#####/##_______##/##N__1__N##/#####_#####/##_______##/##_______##/##a____b_##/#####_#####",
  "###########/##N_____N##/##_______##/##N__0__N##/##_______##/##_______##/##N_____N##/##_______##/##_______##/#####_#####/#####_#####"];
// which edge leads to which map (the way back is the opposite edge)
var BM_WAYS = "0r1,1u2,2u3,3r4,4r5,5u6,6l7,7u8,8l9,9d10,10r11,11r12,12u13,13r14,14u15,15l16,16l17,17u18,18u19,19u20,20r21,21u22,22l23,23u24,24r25,32u33,33u34";
var BM_DOORS = { C: [28, "#e0507a", "CENTER", "センター"], S: [29, "#2f6fd0", "SHOP", "ショップ"], G: [30, "", "GYM", "ジム"], H: [31, "#a8623a", "HOUSE", "民家"], M: [26, "#c8743a", "HOME", "わが家"], L: [27, "#5a7a94", "LAB", "研究所"], V: [-1, "#b8860a", "LEAGUE", "リーグ"], X: [32, "#4a2a8a", "CRATER", "火口"] };
// things that lie around: a, b of a map. b + number = bag item, h + number = something to hold
var BM_FINDS = { 1: "b3", 2: "b0", 4: "h24", 5: "h35", 7: "h28", 8: "h7", 10: "h26", 11: "h8", 13: "h27", 14: "h36", 16: "h22", 17: "h30", 19: "h31", 20: "h6", 22: "h25", 23: "h21", 24: "h32,h5", 33: "h1,b5" };
// ground, path, grass, its tips, trees, their light side, water, its light
var BM_SKIN = ["7cc060e6d6a02f8a3c62c4583070403f9a4c3a86d87ab8f4", "5fa050cdbb881f6e3445a8461c502e33783f3a86d87ab8f4", "b9a688dccdab8c7b58b8a272665e52989082000000000000", "ecdca8cdb67e4ca04684cc6a2c7a3c58b0583a8ae08ac8ff", "8a929eb8c0ca4f6040869a50363e4a606c7a000000000000",
  "6c7a5a9c9c725a4480926cc0283a2c4a6246485a344868725c80", "6a5a94a898cc3e2c70967ae0291e4c6252960000008ac8ff", "644c44927260a83c1cf0823434232060423aff5a1cffb43a", "6a8cb0c8dcf0385a9c86bcf0283a705ab0d84a7ad88ad0ff"].map(function (q) { return q.match(/.{6}/g).map(function (c) { return "#" + c; }); });
BM_SKIN[5] = ["#6c7a5a", "#9c9c72", "#5a4480", "#926cc0", "#283a2c", "#4a6246", "#485a34", "#68725c"];
// rooms: floor, wall, what stands around the room, furniture, carpet
var BM_ROOMS = { 26: ["#e2c89a", "#8a5a34", "#2a1c14", "#a8683c", "#c84a4a"], 27: ["#dfe6ec", "#7a8a9a", "#1c242e", "#8aa0b4", "#5a8ac0"], 28: ["#fbe6ee", "#e0507a", "#3a1626", "#d88aa4", "#e03a5a"], 29: ["#e4ecf8", "#2f6fd0", "#142240", "#7a9ad0", "#2f6fd0"], 30: ["#d8d4cc", "", "#1c1c24", "#8a8a94", ""], 31: ["#e8d4ac", "#a8623a", "#2a1c14", "#b07a4a", "#5a9a5a"] };
// looks: hair (or cap), clothes, legs
var BM_FOLKS = "c832322f6fd02a3450 c8ccd4f4f6fa4a5a78 6a3a20d83a3a2a3a5a 8a4a2af0a0b87a5a8a 3a2a1a4aa84a5a4a3a f0b040f07090e0e0f0 e0e0e08a6a4a4a4a4a ffd23ce08a2c3a4a6a ff9ab8ffffffffb8cc 3a6ad0e8f0ff3a4a6a 1c1a2a5a3a9a1c1a2a 9a4ac82a24381c1a2a 5a8ac83a3a4a1c1a2a e8ecf41c1a2a2a2438 ffffff2f6fd0f0f0f0 7a5230b8803c5a4a3a 4a4a5aeef2f64a5a78 c86ae0f0d0ff8a5ac0 e8c8a0e08a3ca05a2a 2a4a7a3a6ab02a3450 3a2a2affffff2a2a34".split(" ").map(function (q) { return q.match(/.{6}/g).map(function (c) { return "#" + c; }); });
// ---- Who stands where -------------------------------------------------------------------------------------------------
//   look | looks to u d l r | what | number | words en | words jp      ("/" = the next page)
//   n talks   t trainer number of the area   e story fight number of BM_PLOT   g guard of the way out   r likes to battle   h nurse   s shop   v online   p professor   l leader of the gym   k tips of the gym   o who lives in the house   m a legend, look = its number
var BM_PEOPLE = {
  0: ["3|d|n||Look at somebody and press TALK. You can also click a place on the map to walk there.|人の 前で「話す」を 押してね。地図の 行きたい場所を クリックしても 歩けるわよ。", "4|d|n||In the tall grass, wild Blokemon jump out! Have a partner with you.|草むらに 入ると、野生の ブロモンが 飛びだすよ! 相棒を わすれずにね。", "5|l|r|"],
  1: ["4|l|t|0", "5|u|t|1"], 2: ["19|d|g|", "10|d|e|0", "15|l|t|2"],
  3: ["6|d|n||The trees over there lost their color. In all my years I never saw that...|むこうの 木の色が 消えたんじゃ。長く 生きてきたが、こんなことは はじめてじゃ...。", "5|r|n||Every Blokemon has an ability. Look at it in MY TEAM!|ブロモンには みんな「特性」が あるの。手持ちの 画面で 見てみて!", "4|u|r|"],
  4: ["4|d|t|0", "5|l|t|1"], 5: ["19|d|g|", "10|d|e|1", "15|l|t|2"],
  6: ["15|r|n||Someone in black went into the mine. They were looking for a very old block.|黒い服の やつらが 鉱山に 入っていったぞ。古い ブロックを さがしていた。", "7|r|n||A Blokemon can hold one thing. The shop has many of them!|ブロモンには 持ち物を 1つ 持たせられるんだ。ショップに たくさん あるよ!", "15|l|r|"],
  7: ["15|r|t|0", "7|d|t|1"], 8: ["19|r|g|", "11|r|e|2", "15|l|t|2"],
  9: ["14|r|n||A black ship lies at the pier. Its people do not talk to anybody.|さんばしに 黒い船が 泊まってる。乗ってる連中は だれとも 話さないんだ。", "5|l|n||Rain, waves, wind... my Penguwee likes everything!|雨も 波も 風も、うちの ペンプクは ぜんぶ だいすき!", "14|u|r|"],
  10: ["14|r|t|0", "15|u|t|1"], 11: ["19|l|g|", "12|l|e|3", "2|l|t|2"],
  12: ["16|r|n||The lights go out again and again. Somebody steals our electricity!|何度も 停電するんだ。だれかが 電気を ぬすんでいる!", "7|l|n||Same type as the move? Then it is 1.5 times as strong.|技と 自分の タイプが 同じだと、威力が 1.5倍に なるぞ。", "7|u|r|"],
  13: ["7|r|t|0", "19|u|t|1"], 14: ["19|d|g|", "11|d|e|4", "16|l|t|2"],
  15: ["6|r|n||This fog is not natural. It smells of machines.|この きりは 自然の物じゃない。機械の においが する。", "17|r|n||They say that Lumiel shines where somebody remembers.|だれかが 思い出を 大切にすると、ルミエルが 光るんですって。", "18|l|r|"],
  16: ["17|d|t|0", "19|l|t|1"], 17: ["19|d|g|", "12|d|e|5", "2|r|t|2"],
  18: ["18|r|n||A man with white hair went up the tower. His eyes were very sad.|白い髪の 人が 塔を のぼっていった。とても 悲しい 目を していた。", "17|l|n||Press SAVE any time? No need: everything is saved by itself.|セーブは いつでも 自動よ。安心して 冒険してね。", "18|u|r|"],
  19: ["17|r|t|0", "18|l|t|1"], 20: ["19|l|g|", "13|l|e|6", "17|r|t|2"],
  21: ["7|r|n||The crater swallows stones, trees, light... It gets bigger every day.|火口が 石も 木も 光も のみこんで、毎日 大きくなってるんだ。", "15|l|n||Homura, our leader, went to the crater to stop it.|リーダーの ホムラさんは、それを 止めに 火口へ 行ったよ。", "15|u|r|"],
  22: ["7|d|t|0", "15|l|t|1"], 23: ["19|d|g|L", null, "6|u|t|2"],
  24: ["57|d|m|"], 25: ["58|d|m|", "59|d|m|", "98|d|m|", "99|d|m|"],
  26: ["3|r|n||Good morning! Your bed and hot soup are always here for you./There, your team is fit again. Take care of yourself!|おはよう! ベッドも あったかい スープも、いつでも あるからね。/はい、みんな 元気に なったわ。気をつけて いってらっしゃい!"],
  27: ["1|d|p|", "16|l|n||The computer in every CENTER keeps up to 90 Blokemon for you.|センターの パソコンは、ブロモンを 90体まで あずかってくれるよ。"],
  28: ["8|d|h|", "9|r|v|", "5|l|n||At the counter on the left you can battle with other players and climb the ranks!|左の 受付では、ほかの プレイヤーと 対戦できるよ。勝って ランクを 上げよう!"],
  29: ["9|d|s|", "4|u|n||Things to hold get better with every badge you win.|バッジを 取るほど、いい 持ち物が 売られるんだって。"],
  30: ["20|d|l|", "4|r|k|"], 31: ["5|d|o|"],
  32: ["10|r|e|8", "10|l|e|9"], 33: ["11|d|e|10", "12|d|e|11"], 34: ["13|d|e|7"]
};
var BM_HOMES = [["", ""], ["My grandma says: the world stands on three Prime Blocks.", "おばあちゃんが 言ってた。世界は 3つの「原初のブロック」の 上に あるんだって。"],
  ["Rock beats fire and birds, but it is afraid of water and grass.", "いわは ほのおと ひこうに 強い。でも みずと くさは 苦手なんだ。"], ["Team Void took my Toadlet... Please get it back!", "ヴォイド団に うちの ゲコタマを 取られたの...。おねがい、取り返して!"],
  ["A Focus Sash saves your Blokemon from one hit. I love it!", "きあいのタスキは、一撃を たえてくれるんだ。おれの お気に入りさ!"], ["In old books, Voidra eats what nobody needs any more.", "古い本には、ヴォイドラは「いらなくなった物」を 食べると 書いてある。"],
  ["The professor had two students: Zero and me. Zero was the kinder one.", "キューブ博士には 教え子が 2人 いた。ゼロと わたし。ゼロは とても やさしい 人だったわ。"], ["Beyond the crater is a gate. It opens only for a Champion.", "火口の むこうに 門が ある。チャンピオンにしか 開かないそうだ。"]];
// story fights: who, looks, team, tale before, words after the win, tale after, story step after it (0 = none)
var BM_VOID = ["Void Grunt", "ヴォイド団員"], BM_IOTA = ["Iota", "イオタ"], BM_SIGMA = ["Sigma", "シグマ"], BM_NULL = ["Null", "ヌル"];
var BM_PLOT = [[BM_VOID, "41.9,20.10", "v0", ["What?!", "なにっ!?"], "w0", 2], [BM_VOID, "41.13,20.14,15.14", "v1", ["Our machine!", "機械が!"], "w1", 3], [BM_IOTA, "41.20,43.21,79.22", "v2", ["Hm, not bad.", "ふうん、やるわね。"], "w2", 4], [BM_SIGMA, "43.26,84.27,51.27", "v3", ["Grr...", "ぐぬぬ..."], "w3", 5],
  [BM_IOTA, "42.32,79.33,86.33", "v4", ["You again won!", "また 負けた!?"], "w4", 6], [BM_SIGMA, "44.38,85.38,52.39", "v5", ["Strong...", "強いな..."], "w5", 7], [BM_NULL, "88.43,98.43,44.44,79.44", "v6", ["I see.", "...そうか。"], "w6", 8], [BM_NULL, "98.49,88.49,44.50,94.50,27.51", "v7", ["Moko...", "モコ..."], "w7", 0],
  [BM_VOID, "42.45,21.46", "", ["Go on, if you can...", "行けるものなら 行ってみろ..."], "", 0], [BM_VOID, "44.46,88.46", "", ["The boss will stop you!", "ボスが おまえを 止める!"], "", 0], [BM_IOTA, "88.47,79.47,42.48", "v8", ["Maybe you can save Null.", "あなたなら... ヌルを 救えるかもね。"], "", 0], [BM_SIGMA, "85.48,92.48,52.49", "v9", ["Go. And stop Null... please.", "行け。そして あの人を... 止めてくれ。"], "", 0]];
var BM_CRY2 = [["Hey! Nobody goes in here!", "おい! ここは 立ち入り禁止だ!"], ["An intruder! Halt!", "しんにゅう者だ! とまれ!"]];
// tales: scene, creature (one for all pages or one for each), then the pages, english and japanese in turn. First letter = who speaks
var BM_SPEAK = { P: [["Prof. Cube", "キューブ博士"], 100], R: [["Ren", "レン"], 101], N: [BM_NULL, 102], I: [BM_IOTA, 103], S: [BM_SIGMA, 104], G: [BM_VOID, -1], E: [["Old healer", "薬草の おばば"], -1], X: [["", ""], -1] };
var BM_TALES = {
  start: [0, [9, 14, 98, 47], "PWelcome! I am Prof. Cube. Blokemon live in this world: in forests, in the sea, even in volcanoes.", "Pようこそ! わしが キューブ博士じゃ。この世界には「ブロモン」という ふしぎな 生き物が くらしておる。", "PPeople play, travel and battle together with them. 100 kinds are known. Find them all!", "P人は ブロモンと 遊び、旅をし、力を くらべて くらしておる。知られているのは 100種類。ぜんぶ 見つけておくれ!",
    "PBut lately, blocks vanish from our world, one after another. Nobody knows why...", "Pじゃが 最近、世界の ブロックが 1つ、また 1つと 消えておる。わけは だれも 知らん...。", "PYou will find out, I am sure. But first: choose your partner!", "Pきみなら きっと 答えを 見つけられる。まずは 旅の 相棒を えらんでおくれ!"],
  rival: [0, -1, "RHey! The professor gave me one too. Let us see who is better!", "Rよう! ぼくも 博士から ブロモンを もらったんだ。さっそく 勝負しようぜ!"],
  go: [0, 47, "PWhat a battle! Win the badges of the 8 gyms, then you may enter the Blokemon League.", "Pみごとな 勝負じゃ! 8つの ジムで バッジを 集めれば、ブロモンリーグに 挑戦できるぞ。", "PAnd please find out why the blocks vanish. The road to the east leads into the wild!", "Pそして、ブロックが 消える なぞを しらべてくれんか。村の 東の道が 旅の 入口じゃ!"],
  v0: [0, 40, "GStop! Team Void has closed this road. All blocks of the world shall become nothing!", "Gとまれ! この道は ヴォイド団が ふさいだ。世界の ブロックは すべて「無」に かえるのだ!"],
  w0: [0, 47, "GOur leader Null will get the Prime Blocks anyway!", "Gくそっ...。だが『原初のブロック』は、ヌルさまが かならず 手に入れる!", "P(on the phone) Team Void... So they make the blocks vanish! Please follow them, but take care.", "P(電話) ヴォイド団...。ブロックを 消していたのは かれらか! 気をつけて あとを 追ってくれ。"],
  v1: [1, 19, "GLook, the trees lose their color! Our machine eats the blocks of this forest.", "G見ろ、木の 色が 消えていく! この森の ブロックは、おれたちの 機械の エサなのさ。"],
  w1: [1, 88, "GThe machine is broken... Iota will be so angry!", "G機械が こわれた...。イオタさまに しかられる!", "XThe colors come back to the forest. The birds begin to sing.", "X森に 色が もどった。鳥たちが うたいはじめた。"],
  v2: [2, 78, "II am Iota of Team Void. Long ago, the world was built on three Prime Blocks.", "Iわたしは ヴォイド団の イオタ。ずっと 昔、世界は 3つの『原初のブロック』の 上に つくられたの。", "IThe Prime Block of Earth is mine now. Do you want to stop me?", "I『大地の ブロック』は もう わたしの 手の中。止められるかしら?"],
  w2: [2, 41, "IFun! But the block comes with me. Bye-bye!", "I楽しかったわ。でも ブロックは もらっていくわね。バイバイ!"],
  v3: [3, 83, "SI am Sigma. We pulled the Prime Block of the Sea out of the deep. Get out of my way!", "Sおれは シグマ。『海の ブロック』を 深海から 引きあげた ところだ。そこを どけ!"],
  w3: [3, 6, "SCast off! We have what we came for.", "S船を 出せ! 目的の物は 手に入れた!", "RWait! They even stole Blokemon from the people here... I will get them all back!", "Rまてっ! あいつら、港の人の ブロモンまで うばったんだ...。ぜったい 取り返してやる!"],
  v4: [4, 85, "IYou again? With the power of this plant, we open the Gate of the Void.", "Iまた あなた? この発電所の 電気で『無の門』を 開くのよ。じゃま しないで。"],
  w4: [4, 47, "IToo late, we have the power. One block more, and Null builds the world anew, from zero.", "Iもう おそいわ。電気は いただいた。あと 1つで、ヌルさまが 世界を ゼロから 作りなおす。", "PNull... The real name is Zero, my best student, who lost a dear partner in an accident and disappeared.", "Pヌル...。本当の 名は ゼロ。わしの 一番の 教え子じゃ。事故で 大切な 相棒を うしない、すがたを 消したのじゃ...。"],
  v5: [5, 84, "SThe fog hides our base. Nobody shall see the end of the world coming.", "Sこの きりが 基地を かくしている。世界の 終わりが 来ることは、だれにも 見えない。"],
  w5: [5, 99, "SWhy do you fight so hard for this broken world?", "Sなぜ こんな こわれた 世界の ために、そこまで 戦える?", "ETake this Shard of Light, child. It holds the light of Lumiel, who brings back what was lost.", "Eこの『光のかけら』を 持ってお行き。うしなった物を 思い出させる ブロモン、ルミエルの 光が 入っておる。"],
  v6: [6, 97, "NSo you are the one who follows us. I am Null.", "Nおまえが われわれを 追う者か。わたしは ヌル。", "NThis world was built wrong. That is why my partner is gone. I will take it apart and build a world without that day.", "Nこの世界は まちがって 積まれた。だから 相棒は 消えた。世界を くずし、あの日の ない 世界を 積みなおすのだ。"],
  w6: [6, 97, "NYou fight side by side with your partners... I had that once.", "N相棒と 肩を ならべて 戦う、か...。わたしにも そんな日が あった。", "NBut the Prime Block of Dreams is mine. If you want to see the end, come to the crater.", "Nだが『夢の ブロック』は もらった。終わりを 見たければ、火山の 火口へ 来い。"],
  v7: [7, 98, "NThree Prime Blocks and the power of thunder... Wake up, Voidra!", "N3つの『原初のブロック』と、いなずまの 力...。目ざめよ、ヴォイドラ!", "NIt swallows everything, even sadness. Do not stand in my way!", "Nすべてを、悲しみさえも のみこむ ブロモンだ。もう だれにも じゃまは させない!"],
  w7: [7, 98, "NVoidra does not listen to me?! It swallows the whole volcano!", "Nヴォイドラが 言うことを きかない...!? 火山ごと のみこむ つもりか!", "RLook out! It is coming for you!", "Rあぶない! きみの 方に 来るぞ!"],
  w8: [7, [99, 99, 47, 47, 8], "XThe Shard of Light begins to shine. A warm light fills the crater...", "X『光のかけら』が かがやきはじめた。あたたかい 光が 火口を つつみこむ...。", "NThis light... Moko? My little Puplet... You are smiling.", "Nこの 光は... モコ? わたしの ワンタロウ...。わらって いるのか。",
    "NYou never wanted me to break this world. We were happy here.", "Nおまえは、いっしょに すごした この世界を、こわして ほしくなんか なかったんだな...。", "NI will give all the blocks back. Thank you for stopping me.", "Nブロックは すべて 返そう。止めてくれて... ありがとう。", "RWe did it! Now only the league is left. I will wait for you there!", "Rやったな! のこるは リーグだけだ。先に 行って 待ってるぜ!"],
  v8: [7, 87, "INobody passes. Null took me in when I had nothing.", "Iここは 通さない。何も なかった わたしを、ヌルさまが ひろってくれたの。"],
  v9: [7, 91, "SI am the last wall. Come at me with all you have!", "Sおれが 最後の 壁だ。全力で かかって来い!"],
  league: [9, 26, "PYou have all 8 badges! The Blokemon League is open: 5 battles, one after another.", "P8つの バッジが そろったな! ブロモンリーグの 門が 開いたぞ。5人と 続けて 戦うのじゃ。", "PYou can use your bag between the battles, but there is no Center inside. The league stands beside the crater.", "P戦いの 間に バッグは 使えるが、センターには もどれん。リーグは 火口の となりじゃ。しっかり 準備するのじゃぞ!"],
  end: [8, [59, 47, 57], "PCongratulations! You are the new Champion. Your team enters the Hall of Fame.", "Pおめでとう! きみが 新しい チャンピオンじゃ。仲間と いっしょに 殿堂に 名前を きざもう。", "NI work in the lab again. Moko will always be in my heart. You taught me that. - Zero", "N研究所に もどったよ。モコは いつも 心の中に いる。きみが 教えてくれたんだ。 ゼロより", "POne more thing: the gate behind the crater has opened. Legends are said to live there...", "Pそれから もう1つ。火口の 先の 門が 開いた。「ひみつの聖地」には、伝説の ブロモンが いるそうじゃ...。"]
};
var BM_GOALS = [["Beat Hal, the leader of the first gym", "はじめの ジムで ハルに 勝とう"], ["Go on to the Whisper Forest", "ささやきの森へ 進もう"], ["Go on to Boulder Pass", "ごつごつ山へ 進もう"], ["Go on to Tide Harbor", "なぎさの港へ 進もう"], ["Go on to the Volt Works", "いなずま発電所へ 進もう"], ["Go on to Murk Swamp", "もやの沼へ 進もう"], ["Follow Null to the Mirage Tower", "ヌルを追って まぼろしの塔へ"], ["Go to the Ember Volcano", "ほむらの火山へ 進もう"]];
