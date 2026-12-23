// ============================================================================
// 04_dmon_world.js  -  BLOKEMON: 8 areas and the hidden one, trainers, gyms, league, story
// ----------------------------------------------------------------------------
//   w  wild ones  number in the book : how often      t  the three trainers, then the leader of the gym: name | number.level ... | words before | words after the win
//   The maps, the people on them and the story are in 04_dmon_map.js
//   "R26" instead of a team = the rival with a team of about that level      ty  the type of the gym
// ============================================================================
var BM_AREAS = [
  { n: ["Green Meadow", "みどりの草原"], l: [3, 7], w: "75:12,80:10,10:30,13:28,48:15,30:15,20:12", ty: 0,
    t: ["Kid Tom|草原の子 トム|10.5", "Mia|ピクニックの ミア|30.6,13.6", "Farmer Gen|農家の ゲン|48.8,20.8", "Leader Hal|リーダー ハル|13.10,48.12|Simple is strong. Come on!|シンプルが いちばん強いのよ!|You fight with your heart!|心のこもった いい勝負!"] },
  { n: ["Whisper Forest", "ささやきの森"], l: [9, 14], w: "61:15,89:12,82:12,75:8,28:25,30:15,41:20,15:15,43:15,22:10", ty: 1,
    t: ["Scout Leo|森の探検家 レオ|28.11,28.12", "Nana|虫めがねの ナナ|41.13,13.13", "Woodcutter Bo|きこりの ボー|15.14,43.14", "Leader Wakaba|リーダー ワカバ|30.16,28.17,2.19|The forest is on my side.|森は わたしの味方です。|Even the trees applaud you.|木々も 拍手していますよ。"] },
  { n: ["Boulder Pass", "ごつごつ山"], l: [15, 20], w: "65:22,91:14,67:12,17:30,51:20,34:15,41:12,32:12,25:5,14:6", ty: 5,
    t: ["Hiker Dan|山男の ダン|17.18,17.18", "Miner Yuki|採掘師 ユキ|34.19,51.19", "Climber Al|登山家 アル|14.21,11.21", "Leader Gonta|リーダー ゴンタ|17.22,51.23,18.26|You cannot move this rock!|この岩は びくともしねえぞ!|Ha ha! You broke through!|ガハハ! うち破られたか!"] },
  { n: ["Tide Harbor", "なぎさの港"], l: [22, 27], w: "71:18,84:15,36:25,39:25,38:10,51:15,11:21,57:4", ty: 3,
    t: ["Sailor Roku|船乗り ロク|39.25,36.25", "Fisher Tetsu|つり人 テツ|36.26,11.26", "Rival Ren|ライバル レン|R27|I trained hard. Look!|特訓の成果を 見せてやる!|Next time I will win!|つぎは ぜったい勝つからな!", "Leader Nagisa|リーダー ナギサ|36.28,39.29,38.31|Can you swim in my storm?|わたしの大波 泳ぎきれる?|What a big wave you are!|きみこそ 大きな波だったよ!"] },
  { n: ["Volt Works", "いなずま発電所"], l: [29, 34], w: "63:22,86:14,45:30,15:18,16:15,47:5,20:15,46:7,38:10", ty: 4,
    t: ["Engineer Koji|技師の コウジ|45.31,45.31,16.32", "Guard Sam|警備員 サム|21.33,45.33", "Dr. Volta|ボルタ博士|47.34,14.34", "Leader Raiko|リーダー ライコ|16.34,46.36,47.38|1000 volts for you!|1000ボルトの あいさつだ!|My fuse is burnt out!|こっちの ヒューズが飛んだ!"] },
  { n: ["Murk Swamp", "もやの沼"], l: [35, 39], w: "77:22,87:14,21:18,43:25,44:4,29:15,42:18,37:15,50:5", ty: 7,
    t: ["Healer Oto|薬草師 オト|29.37,43.37", "Ranger Kai|沼の番人 カイ|44.39,42.39", "Rival Ren|ライバル レン|R40|The league is near. Ready?|リーグは もうすぐだ。行くぞ!|You get better and better.|どんどん 強くなるな...。", "Leader Kumoi|リーダー クモイ|37.40,21.41,44.43|Breathe in... if you dare.|さあ 息を すってごらん...。|The fog clears up for you.|きりが 晴れていく...。"] },
  { n: ["Mirage Tower", "まぼろしの塔"], l: [41, 45], w: "69:18,79:10,98:7,93:4,23:22,54:18,55:10,53:10,26:10,31:15,49:15", ty: 8,
    t: ["Mage Ruri|見習い ルリ|55.43,23.43", "Monk Sen|修行僧 セン|53.44,31.44", "Lady Iris|令嬢 アイリス|49.45,24.45", "Leader Yume|リーダー ユメ|31.45,55.46,24.48|I dreamed of this battle.|この勝負 夢で見ました。|I did not dream this end...|この結末は 夢になかった...。"] },
  { n: ["Ember Volcano", "ほむらの火山"], l: [46, 50], w: "96:16,73:16,93:6,35:20,33:20,56:5,19:15,26:14,52:14,12:12", ty: 2,
    t: ["Smith Gou|鍛冶屋 ゴウ|35.48,33.48", "Explorer Rin|探検家 リン|52.49,19.49", "Dragon Keeper Zed|竜使い ゼド|26.50,56.50", "Leader Homura|リーダー ホムラ|33.50,35.51,56.52,6.53|My heart burns! Burn with me!|燃えてるか? 全力で 来い!|You are hotter than lava!|マグマより 熱いやつだ!"] },
  { n: ["Hidden Sanctuary", "ひみつの聖地"], l: [55, 60], w: "82:10,68:10,93:8,1:10,4:10,7:10,27:8,46:14,44:14,24:12,40:12,47:10", ty: 9, t: [] }
];
// sky, far things, ground, then boxes behind the fighters: color, x, y, w, h (x from the middle, y from the ground line; 1 = the width of the screen)
var BM_LOOK = [["#8fd0f2", "#6db04c", ["#4b8f3c", -0.33, 0.1, 0.3, 0.12], ["#5da346", 0.28, 0.08, 0.4, 0.1], ["#fff2b0", 0.38, 0.62, 0.1, 0.1]],
  ["#3d6e56", "#3f7a38", ["#234a30", -0.4, 0.3, 0.16, 0.6], ["#234a30", 0.06, 0.34, 0.12, 0.7], ["#2c5a38", 0.42, 0.3, 0.14, 0.6]],
  ["#a8c8dc", "#94836a", ["#7c7468", -0.3, 0.2, 0.36, 0.34], ["#686056", 0.3, 0.26, 0.3, 0.5], ["#f0f4f8", 0.3, 0.47, 0.14, 0.08]],
  ["#9adcf4", "#e8d49c", ["#2f86c8", 0, 0.1, 1, 0.18], ["#f4faff", -0.2, 0.2, 0.14, 0.06], ["#a86838", 0.34, 0.2, 0.2, 0.08]],
  ["#39404e", "#5a616c", ["#252a34", -0.32, 0.26, 0.22, 0.5], ["#ffd840", -0.32, 0.4, 0.1, 0.06], ["#252a34", 0.34, 0.2, 0.26, 0.38]],
  ["#5a5472", "#4c5a40", ["#7d7898", 0, 0.16, 1, 0.1], ["#37402e", -0.36, 0.26, 0.06, 0.5], ["#8a4aa0", 0.3, 0.02, 0.36, 0.05]],
  ["#3a2a5e", "#75649c", ["#251a42", -0.3, 0.3, 0.12, 0.6], ["#251a42", 0.36, 0.3, 0.12, 0.6], ["#f0e4b4", 0.06, 0.52, 0.12, 0.12]],
  ["#7a2c22", "#4c3632", ["#33221f", 0.2, 0.26, 0.5, 0.48], ["#ff7a24", 0.2, 0.48, 0.16, 0.08], ["#ff7a24", -0.3, 0.02, 0.3, 0.05]],
  ["#171a3c", "#4a6a8c", ["#ffe890", 0.3, 0.6, 0.1, 0.1], ["#8ad4ff", -0.36, 0.24, 0.08, 0.46], ["#8ad4ff", 0.36, 0.2, 0.08, 0.38]],
  ["#0e1230", "#28305e", ["#1c2450", 0, 0.42, 1, 0.3], ["#2ac8f0", 0, 0.27, 1, 0.022], ["#e83a7a", 0, 0.585, 1, 0.022]]];      // the last one: the arena of the league and of battles between players
var BM_BADGES = [["Meadow", "草原"], ["Leaf", "若葉"], ["Rock", "岩石"], ["Wave", "大波"], ["Thunder", "雷鳴"], ["Fog", "毒霧"], ["Dream", "夢幻"], ["Flame", "火炎"]];
var BM_LEAGUE = ["Elite Tsubasa|四天王 ツバサ|12.49,42.49,47.50,55.51|The sky belongs to me!|空は わたしの庭だ!|You flew higher than me.|わたしより 高く飛んだな。",
  "Elite Iwao|四天王 イワオ|19.50,52.50,46.51,53.52|My wall never falls.|わしの壁は くずれぬぞ。|The wall has fallen!|みごとに くずされたわい!",
  "Elite Umi|四天王 ウミ|40.51,37.51,38.52,57.53|The deep sea is waiting.|深海へ ようこそ。|You came up again. Well done.|よく うかび上がったわね。",
  "Elite Ryuga|四天王 リュウガ|44.52,26.52,57.53,27.55|Face the wrath of dragons!|竜の怒りを 受けてみよ!|The dragons accept you.|竜が おまえを みとめた。",
  "Champion Ren|チャンピオン レン|R54|I am the Champion now! Come!|今は ぼくがチャンピオンだ! 来い!|You are the new Champion!|きみが 新しいチャンピオンだ!"];
var BM_CALLS = [["Traveller", "旅人"], ["Trainer", "トレーナー"], ["Collector", "コレクター"], ["Student", "学生"], ["Artist", "芸術家"], ["Cook", "料理人"], ["Runner", "ランナー"], ["Builder", "建築士"]], BM_NAMES = [["Aki", "アキ"], ["Ben", "ベン"], ["Chika", "チカ"], ["Dai", "ダイ"], ["Emi", "エミ"], ["Fumi", "フミ"], ["Gil", "ギル"], ["Hana", "ハナ"], ["Jun", "ジュン"], ["Lala", "ララ"], ["Nico", "ニコ"], ["Saki", "サキ"]];
var BM_REN = ["Ren", "レン"];
function bmWild(a) { return BM_AREAS[a].w.split(",").map(function (q) { q = q.split(":"); return [q[0] - 1, Number(q[1])]; }); }
function bmWhere(s) {                                         // areas where a species or one it evolves from lives
  var L = [], a;
  for (; s >= 0; s--) {
    for (a = 0; a < 9; a++) if (bmWild(a).some(function (q) { return q[0] === s; }) || a === 8 && bmLegend(s)) L.push(a);
    if (L.length || !s || !BM_DEX[s - 1].ev) return L;
  }
  return L;
}
function bmForm(s, l) { while (BM_DEX[s].ev && l >= BM_DEX[s].ev) s++; return s; }
function bmTeam(G, str) {                                     // "13.10,48.12" or "R26" -> creatures
  var l, b;
  if (str.charAt(0) === "R") {                                // the rival took the one that is strong against yours
    l = Number(str.slice(1)); b = [3, 6, 0][G.st];
    return [[bmForm(9, l), l - 2]].concat(l > 30 ? [[bmForm(14, l), l - 1]] : [], l > 50 ? [[49, l - 1], [23, l - 1], [26, l]] : [], [[bmForm(b, l), l + (l > 50 ? 2 : 1)]]).map(function (q) { return bmMake(q[0], q[1], bmBest(q[0], q[1], l > 30)); });
  }
  return str.split(",").map(function (q) { q = q.split("."); return bmMix(bmMake(q[0] - 1, Number(q[1]), bmBest(q[0] - 1, Number(q[1]), q[1] > 40))); });
}
