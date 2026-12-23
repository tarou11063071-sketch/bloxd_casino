// ============================================================================
// 04_drpg.js  -  ABYSS QUEST: a long role-playing game with its own app (data and rules; the screens are in 04_drpg_ui.js)
// ----------------------------------------------------------------------------
//   rqG(pid)  everything that is saved:  g gold, o ore, deep (last floor that was cleared), it [potion, magic water, feather, scroll],
//             bag [items], P [party], q [quests], run (the floor the party is on) or null, paid [bosses that gave Coins]
//   member    { c class, l level, x xp, h hp, m mp, a [points in ATK DEF MAG SPD], p points left, e [weapon, armor, ring] }
//   item      [slot, tier, rarity, class, plus, affix, value]
//   rqV(pid)  what is on the screen (not saved): view, map, B (battle) ...
//   Damage = atk * atk / (atk + def) * power, so all numbers can grow together. 20 floors with a boss on every 4th, then without end.
// ============================================================================
var RQ_DB = "phone_rpg", RQ_W = 17, RQ_BAG = 24, RQ_COINS = 100;
var RQ_EL = [["", ""], ["Fire", "炎"], ["Ice", "氷"], ["Bolt", "雷"], ["Holy", "光"], ["Dark", "闇"]];
var RQ_RARE = ["#e8ecf2", "#7be495", "#7db8ff", "#d59bff", "#ffcf3a"];
var RQ_TIER = [["Wood", "木"], ["Stone", "石"], ["Bronze", "銅"], ["Iron", "鉄"], ["Steel", "鋼"], ["Silver", "銀"], ["Crystal", "水晶"], ["Dragon", "竜"], ["Holy", "聖"], ["Abyss", "深淵"]];
var RQ_GEAR = [["Sword", "剣"], ["Rod", "聖杖"], ["Staff", "魔杖"], ["Dagger", "短剣"], ["Armor", "鎧"], ["Ring", "指輪"]];
var RQ_AFFIX = [["HP", "HP"], ["ATK", "攻撃"], ["MAG", "魔力"], ["SPD", "速さ"], ["CRIT", "会心"], ["MP", "MP"], ["DRAIN", "吸収"], ["XP", "経験"]];
var RQ_ITEMS = [[25, "Potion", "薬草", "HP +40%"], [60, "Magic water", "魔法の水", "MP +50%"], [120, "Feather", "復活の羽", ""], [50, "Scroll", "帰還の巻物", ""]];
// name, start [HP MP ATK DEF MAG SPD], growth per level, skills [level, en, jp, MP, kind, power, element, extra]
// kind: a one enemy, A all enemies, h heal one, H heal all, r revive, b help for everybody.  extra: 2 5 = hits, p poison, c critical, w weaker attack, v weaker defence, s steal
var RQ_CLASS = [
  { n: ["Hero", "勇者"], col: "#7db8ff", b: [62, 14, 11, 10, 6, 8], g: [9, 2, 2.2, 2, 1.1, 1.3], s: [[1, "Power Slash", "強斬り", 3, "a", 1.7, 0, ""], [4, "Guard Stance", "守りの構え", 4, "b", 0, 0, "t"], [7, "Flame Sword", "炎の剣", 5, "a", 2, 1, ""], [12, "Whirlwind", "回転斬り", 8, "A", 1.3, 0, ""], [18, "Thunder Sword", "雷光斬", 10, "a", 2.6, 3, "v"], [26, "War Cry", "雄たけび", 12, "b", 0, 0, "a"], [34, "Holy Sword", "聖剣", 20, "a", 4, 4, "c"]] },
  { n: ["Priest", "僧侶"], who: ["Mia", "ミア"], col: "#ffb3d1", b: [48, 26, 7, 8, 10, 7], g: [6.8, 3.6, 1.2, 1.6, 2, 1.2], s: [[1, "Heal", "ヒール", 4, "h", 2.2, 0, ""], [3, "Holy Light", "聖なる光", 5, "a", 1.7, 4, ""], [6, "Shield Song", "守りの歌", 8, "b", 0, 0, "d"], [10, "Heal All", "ヒールオール", 14, "H", 1.5, 0, ""], [15, "Revive", "復活の祈り", 18, "r", 0.6, 0, ""], [22, "Great Heal", "大回復", 26, "H", 3, 0, ""], [30, "Judgement", "天罰", 30, "A", 2.4, 4, "w"]] },
  { n: ["Mage", "魔法使い"], who: ["Lina", "リナ"], col: "#c79bff", b: [38, 32, 5, 6, 12, 8], g: [5.4, 4.4, 0.8, 1.2, 2.5, 1.4], s: [[1, "Fire", "ファイア", 4, "a", 1.8, 1, ""], [3, "Ice", "アイス", 4, "a", 1.8, 2, ""], [5, "Bolt", "サンダー", 4, "a", 1.8, 3, ""], [9, "Firestorm", "炎の嵐", 11, "A", 1.5, 1, ""], [14, "Blizzard", "吹雪", 14, "A", 1.7, 2, ""], [20, "Dark Hole", "闇の穴", 18, "a", 3.2, 5, "v"], [28, "Meteor", "メテオ", 34, "A", 3, 1, ""]] },
  { n: ["Thief", "盗賊"], who: ["Jin", "ジン"], col: "#8be0a4", b: [50, 16, 10, 7, 5, 13], g: [7.4, 2.2, 2, 1.5, 1, 2], s: [[1, "Double Cut", "二連斬り", 4, "a", 0.95, 0, "2"], [4, "Steal", "盗む", 3, "a", 0.8, 0, "s"], [6, "Poison Knife", "毒の刃", 5, "a", 1.3, 0, "p"], [10, "Blinding Sand", "目つぶし", 7, "A", 0.6, 0, "w"], [16, "Shadow Edge", "影の刃", 10, "a", 2.3, 5, "c"], [24, "Quick Step", "疾風", 12, "b", 0, 0, "s"], [32, "Thousand Cuts", "千本刃", 22, "a", 0.95, 0, "5"]] }
];
// Pictures: x, y, w, h (percent of the size), color 0 main 1 second 2 white 3 black 4 third
var RQ_ART = {
  slime: [0, -15, 90, 55, 0, 0, 18, 60, 20, 0, -18, 0, 14, 18, 2, 18, 0, 14, 18, 2, -16, -2, 7, 10, 3, 20, -2, 7, 10, 3, 0, -26, 26, 6, 1],
  bat: [-38, 10, 40, 26, 1, 38, 10, 40, 26, 1, 0, 0, 34, 40, 0, -52, -8, 14, 18, 1, 52, -8, 14, 18, 1, -11, 24, 10, 14, 0, 11, 24, 10, 14, 0, -8, 6, 8, 8, 4, 8, 6, 8, 8, 4],
  mush: [0, -25, 40, 45, 1, 0, 14, 96, 30, 0, 0, 34, 64, 16, 0, -26, 16, 16, 12, 2, 18, 30, 16, 12, 2, -9, -16, 8, 14, 3, 9, -16, 8, 14, 3, 0, -34, 14, 5, 4],
  wolf: [5, -5, 70, 32, 0, -36, 14, 34, 30, 0, -46, 34, 10, 14, 1, -28, 34, 10, 14, 1, -54, 6, 16, 14, 1, -20, -34, 12, 28, 1, 30, -34, 12, 28, 1, 46, 16, 14, 30, 1, -42, 18, 7, 8, 4],
  skel: [0, 0, 12, 36, 0, 0, 32, 40, 34, 0, -9, 32, 10, 12, 3, 9, 32, 10, 12, 3, 0, 6, 46, 7, 1, 0, -7, 38, 7, 1, -28, -4, 8, 30, 0, 28, -4, 8, 30, 0, -10, -34, 9, 30, 0, 10, -34, 9, 30, 0],
  spider: [0, 0, 52, 40, 0, -42, 8, 36, 7, 1, 42, 8, 36, 7, 1, -42, -14, 36, 7, 1, 42, -14, 36, 7, 1, 0, -24, 30, 20, 1, -7, -22, 7, 7, 4, 7, -22, 7, 7, 4, 0, 6, 16, 12, 4],
  golem: [0, 2, 60, 46, 0, 0, 36, 30, 22, 0, -42, -6, 20, 54, 1, 42, -6, 20, 54, 1, -16, -36, 22, 28, 1, 16, -36, 22, 28, 1, -7, 37, 7, 6, 4, 7, 37, 7, 6, 4, 0, 4, 14, 14, 4],
  ghost: [0, 10, 60, 60, 0, 0, 42, 36, 10, 0, -20, -28, 16, 24, 0, 20, -28, 16, 24, 0, -12, 14, 12, 18, 3, 12, 14, 12, 18, 3, 0, -6, 16, 8, 1],
  knight: [0, -4, 46, 44, 0, 0, 34, 34, 28, 1, 0, 33, 26, 6, 4, -11, -38, 16, 26, 1, 11, -38, 16, 26, 1, 42, 10, 8, 70, 2, -34, -4, 24, 38, 1, 0, 52, 10, 10, 4],
  dragon: [22, 26, 40, 30, 1, 42, 14, 20, 30, 1, 8, -12, 54, 44, 0, -22, 14, 18, 34, 0, -34, 34, 38, 22, 0, 0, -18, 26, 28, 4, -6, -40, 14, 18, 1, 24, -40, 14, 18, 1, -38, 38, 7, 7, 2, -20, 50, 8, 12, 2, 48, -26, 30, 12, 0],
  tree: [0, -14, 40, 70, 1, 0, 28, 100, 34, 0, 0, 48, 64, 14, 0, -10, 0, 9, 12, 4, 10, 0, 9, 12, 4, 0, -20, 22, 8, 3, -38, -6, 36, 8, 1, 38, -6, 36, 8, 1],
  demon: [-48, 8, 32, 50, 1, 48, 8, 32, 50, 1, 0, -8, 50, 50, 0, 0, 32, 36, 28, 0, -22, 48, 10, 20, 2, 22, 48, 10, 20, 2, -9, 34, 10, 7, 4, 9, 34, 10, 7, 4, 0, -10, 26, 30, 1, -14, -40, 14, 18, 0, 14, -40, 14, 18, 0]
};
// en, jp, picture, colors, HP, ATK, DEF, SPD (1 = normal), weak element, shield, tricks: p poison, m magic, a hits all, h heals itself, g runs away, w weakens, c changes its weakness
var RQ_FOES = [
  ["Slime", "スライム", "slime", "#4aa8f0", "#1f5fa0", "", 1, 0.8, 0.8, 0.8, 1, 2, ""], ["Bat", "コウモリ", "bat", "#7a5aa8", "#4a3570", "#ff5a50", 0.7, 0.9, 0.6, 1.5, 3, 2, ""], ["Mushroom", "おばけキノコ", "mush", "#d8443a", "#e8d8b8", "#a03028", 1.1, 0.8, 0.9, 0.6, 1, 2, "p"], ["Wolf", "オオカミ", "wolf", "#8a8f9c", "#5a5f6c", "#ffcf3a", 1, 1.1, 0.8, 1.4, 2, 3, ""],
  ["Skeleton", "ガイコツ", "skel", "#e8e4d4", "#b8b09a", "", 0.9, 1.1, 0.9, 1, 4, 3, ""], ["Big Spider", "大グモ", "spider", "#5a4a6a", "#3a2d48", "#ff5a50", 0.9, 1, 0.8, 1.2, 1, 3, "p"], ["Rock Golem", "岩ゴーレム", "golem", "#8a7a68", "#635748", "#ffb35a", 1.5, 1.1, 1.7, 0.4, 2, 4, ""], ["Zombie", "ゾンビ", "skel", "#7fa870", "#50704a", "", 1.4, 1, 0.7, 0.5, 4, 3, "h"],
  ["Scorpion", "サソリ", "spider", "#d09040", "#8a5a20", "#ff5a50", 0.9, 1.1, 1.3, 1.2, 2, 3, "p"], ["Mummy", "ミイラ", "skel", "#d8c8a0", "#a89468", "", 1.3, 1, 0.9, 0.7, 1, 3, "w"], ["Sand Spirit", "砂の精霊", "ghost", "#e0b860", "#a07a30", "", 0.9, 1.1, 0.7, 1.2, 2, 3, "ma"], ["Stone Guard", "石の番兵", "knight", "#a8a090", "#706858", "#50e0ff", 1.4, 1.2, 1.5, 0.7, 3, 4, ""],
  ["Ice Wolf", "氷オオカミ", "wolf", "#a8d8f0", "#5a98c8", "#ff5a50", 1, 1.2, 0.9, 1.5, 1, 3, ""], ["Snow Spirit", "雪の精", "ghost", "#d8f0ff", "#88b8e0", "", 0.9, 1.1, 0.8, 1.2, 1, 3, "ma"], ["Ice Golem", "氷ゴーレム", "golem", "#78c0e8", "#4888b8", "#ffffff", 1.6, 1.1, 1.7, 0.5, 1, 5, ""], ["Silver Bat", "銀コウモリ", "bat", "#c8d0dc", "#8890a0", "#ff5a50", 0.7, 1.1, 0.8, 1.8, 3, 3, "p"],
  ["Dark Knight", "黒騎士", "knight", "#3a3a4c", "#23232f", "#ff5a50", 1.3, 1.3, 1.5, 1, 3, 5, ""], ["Evil Spirit", "悪霊", "ghost", "#6a4a9a", "#d04a8a", "", 1, 1.2, 0.8, 1.3, 4, 4, "maw"], ["Imp", "小悪魔", "bat", "#c83a4a", "#7a1f30", "#ffcf3a", 0.9, 1.2, 0.9, 1.6, 4, 3, "mp"], ["Fire Dragon", "火竜", "dragon", "#d85030", "#8a2a18", "#f0c060", 1.6, 1.3, 1.2, 0.9, 2, 5, "a"],
  ["Elder Tree", "森の主トレント", "tree", "#3a8a4a", "#6a4a30", "#ff5a50", 1, 1, 1, 0.7, 1, 5, "ha"], ["Spider Queen", "女王グモ", "spider", "#a02a5a", "#5a1838", "#ffcf3a", 1, 1, 0.9, 1.2, 1, 6, "pa"], ["Sand King", "砂の王", "skel", "#f0c840", "#2a7a9a", "", 1, 1.05, 1.1, 0.9, 4, 6, "maw"], ["Ice Dragon", "氷竜", "dragon", "#58a8e0", "#2a5a98", "#c8ecff", 1.1, 1.05, 1.2, 1, 1, 7, "aw"], ["Demon King", "魔王", "demon", "#7a2a8a", "#40124a", "#ffcf3a", 1.3, 1.1, 1.2, 1.1, 4, 7, "macp"],
  ["Gold Slime", "黄金スライム", "slime", "#ffcf3a", "#b88a10", "", 0.25, 0.7, 6, 2.5, 5, 2, "g"], ["Mimic", "ミミック", "golem", "#a8692a", "#6a3f14", "#ff5a50", 1.6, 1.35, 1.1, 1.1, 1, 4, ""]
];
var RQ_GOLD = 25, RQ_MIMIC = 26;
var RQ_AREA = [["Dark Forest", "暗い森", "#1f4228", "#4d7a45"], ["Deep Cave", "深い洞窟", "#2a2735", "#5f5a6c"], ["Sand Ruins", "砂の遺跡", "#4a3719", "#b08c50"], ["Ice Shrine", "氷の神殿", "#1d4264", "#86b4d0"], ["Demon Castle", "魔王城", "#321a3c", "#5c3560"], ["The Abyss", "奈落", "#1a1a2a", "#3c3c58"]];
var RQ_SONG = ["TownTheme", "The Suspense Ambient", "Shuffling Crypt", "ghost-Reverie-small-theme", "snowflake-Ethereal-Space", "Tower of Doom", "Molten Rift", "Epic1"];
var RQ_TALE = {
  start: [["A tower rose from the earth.|Since that day monsters|walk the land and nobody|sees the sun any more.||You and the priest Mia|open the door of the tower."], ["ある日、地の底から塔が現れた。|それから魔物があふれ、|太陽は二度と出なくなった。||あなたは僧侶ミアと二人で|塔の扉を開ける。"]],
  j2: [["\"Wait! I am Lina, a mage.|My master went up there|and never came back.|Let me come with you!\"||Lina joins the party."], ["「待って! 私は魔法使いのリナ。|師匠がこの塔に入って|帰ってこないの。|いっしょに行かせて!」||リナが仲間になった。"]],
  b0: [["The old tree falls silent.|\"Free at last... beware of|the king with two hearts.\"||A thief steps out of the dark.|\"Nice fight. I am Jin.|There is treasure up there, right?\"|Jin joins the party."], ["森の主は静かに倒れた。|「やっと自由だ...|魔王は心を変える。気をつけよ」||暗がりから盗賊が出てきた。|「いい戦いだ。おれはジン。|上には宝があるんだろ?」|ジンが仲間になった。"]],
  b1: [["The queen's web burns away.|Behind it: a door of sand|and the notes of Lina's master.||\"The king takes the light|and keeps it at the top.\""], ["女王の巣が燃え落ちた。|奥には砂の扉と、|リナの師匠の手帳があった。||「魔王は太陽の光をうばい、|塔の上に閉じこめている」"]],
  b2: [["The Sand King turns to dust.|\"I guarded this place|for a thousand years...|The cold begins above.\""], ["砂の王はくずれて砂になった。|「千年、ここを守ってきた...|この上は、こおりの世界だ」"]],
  b3: [["The dragon bows its head.|Inside the ice sleeps|Lina's master - alive!||\"Break his shield, then hit|with all you have.\""], ["氷竜は頭をたれた。|氷の中で、リナの師匠が|眠っていた。生きている!||「魔王の盾をくずせ。|その時に全力でたたくのだ」"]],
  b4: [["The Demon King falls and|the tower breaks open.|Light! The sun is back.||But under the tower a deeper|door opens: The Abyss.|It has no last floor.||Thank you for playing!"], ["魔王が倒れ、塔が割れた。|光だ! 太陽がもどってきた。||しかし塔の下で、もっと深い|扉が開いた。その名は「奈落」。|そこに最後の階はない。||遊んでくれてありがとう!"]]
};
function rqArea(f) { return f > 20 ? 5 : Math.floor((f - 1) / 4); }
function rqBoss(f) { return f % 4 ? -1 : 20 + (Math.floor((f - 1) / 4) % 5); }
function rqW(ui, a) { return ui.t(a[0], a[1]); }
function rqAreaName(ui, f) { return rqW(ui, RQ_AREA[rqArea(f)]) + " " + f + "F"; }

// ---- Saved game ---------------------------------------------------------------------------------------------
function rqG(pid) { var d = PD(pid); if (d.rq === undefined) d.rq = dbGetJSON(pid, RQ_DB, null); return d.rq; }
function rqV(pid) { var d = PD(pid); return d.rqv || (d.rqv = { view: "title" }); }
function rqSave(pid) {
  var G = rqG(pid), B = rqV(pid).B, r = G && G.run, M = r && r.M;
  if (!G) return;
  if (r && B && !B.end) r.M = M.concat([B.m]);                 // leaving the world does not make a monster go away
  dbSetP(pid, RQ_DB, JSON.stringify(G));
  if (r) r.M = M;
}
function rqMember(c, l) { var u = { c: c, l: l, x: 0, a: [0, 0, 0, 0], p: l - 1, e: [[0, 0, 0, c, 0, 0, 0], 0, 0] }, s = rqStat(u); u.h = s.H; u.m = s.M; return u; }
function rqNew(pid) { var G = PD(pid).rq = { g: 60, o: 0, deep: 0, it: [3, 1, 0, 1], bag: [], P: [rqMember(0, 1), rqMember(1, 1)], q: [], run: null, paid: (rqG(pid) || {}).paid || [], mus: 1 }; while (G.q.length < 3) G.q.push(rqQuest(G)); return G; }
function rqName(ui, u) { return u.c ? rqW(ui, RQ_CLASS[u.c].who) : snsCut(pname(ui.pid), 5.5); }
function rqNeed(l) { return Math.round(14 * Math.pow(l, 1.75) + 6); }
function rqStat(u) {
  var C = RQ_CLASS[u.c], K = ["H", "M", "A", "D", "G", "S"], s = { C: 5 + (u.c === 3 ? 8 : 0), L: 0, X: 0 }, up = [0, 0, 0, 0, 0, 0, 0, 0], i, it, p;
  for (i = 0; i < 6; i++) s[K[i]] = C.b[i] + C.g[i] * (u.l - 1) + (i > 1 ? u.a[i - 2] * 2 : 0);
  for (i = 0; i < 3; i++) if ((it = u.e[i])) {
    p = rqPow(it);
    if (it[0] === 0) { if (u.c % 3) { s.G += p; s.A += p * 0.4; } else s.A += p; } else if (it[0] === 1) { s.D += p * 0.8; s.H += p * 2; } else { s.A += p * 0.25; s.G += p * 0.25; s.D += p * 0.25; }
    if (it[6]) up[it[5]] += it[6];
  }
  s.H *= 1 + up[0] / 100; s.A *= 1 + up[1] / 100; s.G *= 1 + up[2] / 100; s.S *= 1 + up[3] / 100; s.C += up[4]; s.M *= 1 + up[5] / 100; s.L = up[6]; s.X = up[7];
  for (i = 0; i < 6; i++) s[K[i]] = Math.round(s[K[i]]);
  return s;
}
function rqPow(it) { return (3 + it[1] * 4.5) * (1 + it[2] * 0.16) * (1 + it[4] * 0.07); }
function rqItem(f, best) {                                    // a new piece of equipment for this floor
  var r = Math.random() * (best ? 0.45 : 1), rar = r < 0.02 ? 4 : r < 0.09 ? 3 : r < 0.25 ? 2 : r < 0.55 ? 1 : 0, slot = gRnd(3), k = gRnd(8);
  return [slot, Math.floor((f - 1) / 2), rar, slot ? 0 : gRnd(4), 0, k, rar ? 3 + rar * (k === 6 ? 1 : 4) + gRnd(4) : 0];
}
function rqItemName(ui, it) { var T = RQ_TIER[Math.min(9, it[1])], K = RQ_GEAR[it[0] ? 3 + it[0] : it[3]]; return ui.t(T[0] + " " + K[0], T[1] + "の" + K[1]) + (it[1] > 9 ? " " + (it[1] - 8) : "") + (it[4] ? " +" + it[4] : ""); }
function rqItemInfo(ui, it) { return (it[0] === 0 ? it[3] % 3 ? ui.t("MAG ", "魔力 ") : ui.t("ATK ", "攻撃 ") : it[0] === 1 ? ui.t("DEF ", "守り ") : ui.t("ALL ", "全部 ")) + Math.round(rqPow(it) * [1, 0.8, 0.25][it[0]]) + (it[6] ? "  " + rqW(ui, RQ_AFFIX[it[5]]) + " +" + it[6] + "%" : ""); }
function rqPrice(it) { return Math.round((6 + it[1] * 9) * (1 + it[2]) * (1 + it[4] * 0.3)); }
function rqUp(it) { return [(25 + it[1] * 18) * (it[4] + 1), 1 + Math.floor(it[4] / 2)]; }      // gold and ore for +1
function rqFits(u, it, slot) { return it[0] === slot && (slot || it[3] === u.c); }
function rqWorth(it) { return it ? rqPow(it) * (1 + it[6] / 120) : 0; }
function rqLoot(ui, G, it) { if (G.bag.length < RQ_BAG) { G.bag.push(it); return rqItemName(ui, it); } G.g += rqPrice(it); return ui.t("bag full, sold: +", "いっぱいなので売った +") + rqPrice(it) + "G"; }
function rqBest(G) {                                          // the best equipment for everybody -> how many changes
  var n = 0;
  G.P.forEach(function (u) { for (var s = 0; s < 3; s++) for (var i = 0; i < G.bag.length; i++) if (rqFits(u, G.bag[i], s) && rqWorth(G.bag[i]) > rqWorth(u.e[s])) { rqWear(G, u, s, i--); n++; } });
  return n;
}
function rqWear(G, u, s, i) { var old = u.e[s], S; u.e[s] = G.bag.splice(i, 1)[0]; if (old) G.bag.splice(i, 0, old); S = rqStat(u); u.h = Math.min(u.h, S.H); u.m = Math.min(u.m, S.M); }
function rqRest(G) { G.P.forEach(function (u) { var s = rqStat(u); u.h = s.H; u.m = s.M; }); }
function rqXP(ui, G, xp) {                                    // -> lines about new levels
  var out = [];
  G.P.forEach(function (u) {
    var s = rqStat(u), l = u.l, C = RQ_CLASS[u.c].s;
    u.x += Math.round(xp * (u.h > 0 ? 1 : 0.5) * (1 + s.X / 100));
    while (u.x >= rqNeed(u.l)) { u.x -= rqNeed(u.l); u.l++; u.p++; C.forEach(function (k) { if (k[0] === u.l) out.push([rqName(ui, u) + ": " + ui.t(k[1], k[2] + " を覚えた"), "#8fc4ff"]); }); }
    if (u.l > l) { out.unshift([rqName(ui, u) + " Lv " + u.l + "!", "#ffd860"]); if (u.h > 0) { l = rqStat(u); u.h += l.H - s.H; u.m = Math.min(l.M, u.m + l.M - s.M + 4); } }
  });
  return out;
}

// ---- Quests: t 0 hunt k, 1 open chests, 2 clear floor k -----------------------------------------------------------
function rqQuest(G) {
  var f = G.deep + 1, t = gRnd(3), i;
  for (i = 0; t === 2 && i < G.q.length; i++) if (G.q[i].t === 2) t = 0;
  return { t: t, k: t === 2 ? f + 1 : rqArea(Math.min(20, f)) * 4 + gRnd(4), n: t === 2 ? 1 : t ? 3 : 4 + gRnd(4), c: 0, g: (30 + f * 22) * (t === 2 ? 2 : 1), o: 1 + Math.floor(f / 6) + (t === 2 ? 1 : 0) };
}
function rqCount(G, t, k) { G.q.forEach(function (q) { if (q.t === t && (t === 1 || q.k === k) && q.c < q.n) q.c++; }); }

// ---- A floor. The same seed gives the same floor, so only the seed is saved ------------------------------------------
function rqMap(f, seed) {                                     // w cells (1 = floor), O things [x, y, kind]: 1 chest 2 stairs 3 spring 4 altar 5 merchant
  var s = seed, w = [], R = [], O = [], i, k, r, x, y, tries = 0;
  function rnd(n) { s = (s * 16807) % 2147483647; return s % n; }
  for (i = 0; i < RQ_W * RQ_W; i++) w.push(0);
  while (R.length < 7 && tries++ < 200) {
    r = [1 + rnd(12), 1 + rnd(12), 3 + rnd(3), 3 + rnd(2)];
    if (r[0] + r[2] > 16 || r[1] + r[3] > 16) continue;
    for (k = 0, i = 0; i < R.length; i++) if (r[0] <= R[i][0] + R[i][2] && R[i][0] <= r[0] + r[2] && r[1] <= R[i][1] + R[i][3] && R[i][1] <= r[1] + r[3]) k = 1;
    if (!k) R.push(r);
  }
  function mid(q) { return [q[0] + (q[2] >> 1), q[1] + (q[3] >> 1)]; }
  R.forEach(function (q, n) {
    for (x = q[0]; x < q[0] + q[2]; x++) for (y = q[1]; y < q[1] + q[3]; y++) w[y * RQ_W + x] = 1;
    if (!n) return;
    var a = mid(R[n - 1]), b = mid(q);
    for (x = a[0]; x !== b[0]; x += b[0] > x ? 1 : -1) w[a[1] * RQ_W + x] = 1;
    for (y = a[1]; y !== b[1]; y += b[1] > y ? 1 : -1) w[y * RQ_W + b[0]] = 1;
  });
  var a = mid(R[0]), far = 1;
  for (i = 1; i < R.length; i++) if (Math.abs(mid(R[i])[0] - a[0]) + Math.abs(mid(R[i])[1] - a[1]) > Math.abs(mid(R[far])[0] - a[0]) + Math.abs(mid(R[far])[1] - a[1])) far = i;
  O.push(mid(R[far]).concat(2));
  for (i = 1; i < R.length; i++) if (i !== far) O.push([R[i][0], R[i][1], O.length < 3 ? 1 : [1, 3, 4, 5, 1][rnd(5)]]);
  O.push([R[0][0], R[0][1], f % 4 ? 1 : 3]);                   // a spring before every boss
  return { w: w, O: O, x: a[0], y: a[1], R: R };
}
function rqEnter(ui, G, f) {
  var V = rqV(ui.pid), seed = 1 + gRnd(2147480000), m = rqMap(f, seed), M = [], i, r, n = 6 + Math.min(3, f >> 2), b = rqBoss(f), a = rqArea(f) > 4 ? Math.floor((f - 1) / 4) % 5 : rqArea(f);
  for (i = 0; i < n; i++) { r = m.R[1 + (i % (m.R.length - 1))]; M.push([r[0] + gRnd(r[2]), r[1] + gRnd(r[3]), Math.random() < 0.04 ? RQ_GOLD : a * 4 + gRnd(4)]); }
  M = M.filter(function (q) { return q[0] !== m.O[0][0] || q[1] !== m.O[0][1]; });
  if (b > 0) M.push([m.O[0][0], m.O[0][1], b]);                 // the boss stands on the stairs
  G.run = { f: f, s: seed, x: m.x, y: m.y, M: M, op: [], n: 0, b: G.run ? G.run.b : 0 };
  V.map = m; V.view = "field"; V.path = null; V.B = null; V.sayEnd = 0; rqSave(ui.pid);
}
function rqSay(V, text, color) { V.say = text; V.sayC = color || "#ffffff"; V.sayEnd = Date.now() + 2600; }
function rqAt(L, x, y) { for (var i = 0; i < L.length; i++) if (L[i][0] === x && L[i][1] === y) return i; return -1; }
function rqPath(V, r, x, y) {                                  // the shortest way, around monsters -> [[dx, dy] ...]
  var w = V.map.w, from = {}, a = r.y * RQ_W + r.x, z = y * RQ_W + x, Q = [a], i, c, n, out = [], D = [1, -1, RQ_W, -RQ_W], k;
  if (!w[z] || a === z) return null;
  from[a] = a;
  for (i = 0; i < Q.length && from[z] === undefined; i++) for (c = Q[i], k = 0; k < 4; k++) { n = c + D[k]; if (w[n] && from[n] === undefined && (n === z || rqAt(r.M, n % RQ_W, Math.floor(n / RQ_W)) < 0)) { from[n] = c; Q.push(n); } }
  if (from[z] === undefined) return null;
  for (c = z; c !== a; c = from[c]) { n = c - from[c]; out.unshift(Math.abs(n) === 1 ? [n, 0] : [0, n / RQ_W]); }
  return out;
}
function rqStep(ui, G, V, d) {                                 // one step; then every monster makes one
  var r = G.run, x = r.x + d[0], y = r.y + d[1], i, m, k, dx, dy, nx, ny, near;
  if (!V.map.w[y * RQ_W + x]) { V.path = null; return; }
  if ((i = rqAt(r.M, x, y)) >= 0) return rqFight(ui, G, V, i, 1);
  r.x = x; r.y = y; r.n++;
  if (r.n % 2) camSound(ui.pid, "rpgFootstep0" + gRnd(10), 0.15);
  for (i = 0; i < r.M.length; i++) {
    m = r.M[i]; dx = x - m[0]; dy = y - m[1]; k = Math.max(Math.abs(dx), Math.abs(dy)); near = k <= 4;
    if (m[2] >= 20 && m[2] < 25 || (r.n + i) % 4 === 0 || !near && Math.random() < 0.6) continue;
    if (near) { k = m[2] === RQ_GOLD ? -1 : 1; if (Math.abs(dx) > Math.abs(dy)) { dx = k * (dx > 0 ? 1 : -1); dy = 0; } else { dy = k * (dy > 0 ? 1 : -1); dx = 0; } } else { k = gRnd(4); dx = [1, -1, 0, 0][k]; dy = [0, 0, 1, -1][k]; }
    nx = m[0] + dx; ny = m[1] + dy;
    if (V.map.w[ny * RQ_W + nx] && rqAt(r.M, nx, ny) < 0) { m[0] = nx; m[1] = ny; }
    if (near && !m[3]) { m[3] = 1; V.path = null; camSound(ui.pid, "horrorAccent1", 0.2, 1.4); }
  }
  if ((i = rqAt(r.M, x, y)) >= 0) return rqFight(ui, G, V, i, 0);
  if ((i = rqAt(V.map.O, x, y)) >= 0 && r.op.indexOf(i) < 0) { V.path = null; rqThing(ui, G, V, i); }
}
function rqThing(ui, G, V, i) {
  var r = G.run, k = V.map.O[i][2], t = ui.t, n;
  if (k === 2) return rqDown(ui, G, V);
  if (k === 5) { V.view = "shop"; V.back = "field"; return; }
  r.op.push(i);
  if (k === 1) {
    rqCount(G, 1); camSound(ui.pid, "chestOpen", 0.5);
    if (r.f > 2 && Math.random() < 0.1) { r.M.push([r.x, r.y, RQ_MIMIC]); return rqFight(ui, G, V, r.M.length - 1, 0); }
    n = Math.random();
    if (n < 0.62) { n = rqItem(r.f, true); rqSay(V, rqLoot(ui, G, n), RQ_RARE[n[2]]); }
    else if (n < 0.8) { n = 1 + gRnd(2) + (r.f >> 3); G.o += n; rqSay(V, t("Ore +", "強化石 +") + n, "#8fc4ff"); }
    else { n = gRnd(3); G.it[n] = Math.min(9, G.it[n] + 1); rqSay(V, t(RQ_ITEMS[n][1], RQ_ITEMS[n][2]) + " +1"); }
  } else if (k === 3) { G.P.forEach(function (u) { var s = rqStat(u); u.h = Math.min(s.H, u.h + Math.round(s.H * 0.6)); u.m = Math.min(s.M, u.m + Math.round(s.M * 0.6)); }); camSound(ui.pid, "waterBubble1", 0.5); rqSay(V, t("The spring heals you", "泉の水で回復した"), "#7be495"); }
  else { r.b = 1 + gRnd(3); camSound(ui.pid, "magicAccent1", 0.5); rqSay(V, [t("Blessing: attack up", "祝福: 攻撃アップ"), t("Blessing: defence up", "祝福: 守りアップ"), t("Blessing: more XP", "祝福: 経験と金アップ")][r.b - 1], "#ffd860"); }
  rqSave(ui.pid);
}
function rqDown(ui, G, V) {                                    // the stairs
  var f = G.run.f, isNew = f > G.deep, k = (f - 1) >> 2, pid = ui.pid;
  camSound(pid, "rpgDoorOpen1", 0.5);
  rqCount(G, 2, f);
  if (isNew) { G.deep = f; gRankAdd(pid, RQ_RANK, f); }
  if (f % 4) { rqEnter(ui, G, f + 1); if (isNew && f === 2) rqTale(ui, G, "j2", "field"); return; }
  if (f <= 20 && G.paid.indexOf(k) < 0) { G.paid.push(k); PD(pid).coins = PD(pid).coins + RQ_COINS; statAdd(pid, "earned", RQ_COINS); ui.toast(ui.t("Boss defeated: +", "ボス討伐: +") + RQ_COINS + ui.t(" Coins", " コイン"), "#ffd860"); }
  V.view = "next"; rqSave(pid);
  if (isNew && f <= 20) rqTale(ui, G, "b" + k, "next");
}
function rqTale(ui, G, id, next) {
  var V = rqV(ui.pid); V.view = "tale"; V.tale = id; V.next = next;
  if (id === "j2" || id === "b0") { G.P.push(rqMember(id === "j2" ? 2 : 3, Math.max(1, G.P[0].l))); rqSave(ui.pid); }
}
function rqTown(ui, G) { var V = rqV(ui.pid); G.run = null; V.B = null; V.view = "town"; V.offer = null; rqRest(G); rqSave(ui.pid); }

// ---- Battle ----------------------------------------------------------------------------------------------------
// B: E foes, S what helps or hurts each member (turns left), q who is still to act in this round, cur the member who may choose, t next action
function rqFoe(k, f) {
  var K = RQ_FOES[k], boss = k >= 20 && k < 25, z = (26 + f * 17 + f * f * 0.84) * K[6] * (boss ? 15 + Math.min(20, f) * 0.45 : 1);
  return { k: k, n: K[13], h: Math.round(z), H: Math.round(z), a: (8.2 + f * 8.2 + f * f * 0.06) * K[7] * (boss ? 1.12 : 1), d: (5 + f * 3.4 + f * f * 0.03) * K[8], s: (6 + f * 2.1) * K[9], w: K[10], br: K[11], BR: K[11], tr: K[12], boss: boss, brk: 0, poi: 0, wk: 0, vd: 0, go: 0, seen: false };
}
function rqFight(ui, G, V, i, first) {
  var r = G.run, m = r.M[i], E = [], n = m[2] >= 20 ? 1 : 1 + gRnd(Math.min(3, G.P.length)), k, a = m[2] - m[2] % 4;
  for (k = 0; k < n; k++) E.push(rqFoe(k && m[2] < 20 ? a + gRnd(4) : m[2], r.f));
  V.path = null; V.view = "fight"; r.M.splice(i, 1);
  V.B = { E: E, S: G.P.map(function () { return { a: 0, d: 0, s: 0, t: 0, poi: 0, df: 0, wk: 0 }; }), q: [], cur: -1, tg: 0, t: Date.now() + 900, first: first, m: m, boss: E[0].boss, turn: 0, fx: [], xp: 0, g: 0, o: 0, mode: "", msg: E[0].boss ? rqFoeName(ui, E[0]) + ui.t("!", "が立ちはだかる!") : first ? ui.t("You strike first!", "先制攻撃!") : ui.t("Ambush!", "おそわれた!") };
  camSound(ui.pid, E[0].boss ? "ominousBellHit" : "sweep6", 0.5);
}
function rqFoeName(ui, e) { return ui.t(RQ_FOES[e.k][0], RQ_FOES[e.k][1]); }
function rqAlive(L) { return L.filter(function (q) { return q.h > 0; }); }
function rqFx(B, side, i, text, color) { B.fx.push({ e: side, i: i, s: text, c: color, end: Date.now() + 850 }); if (B.fx.length > 4) B.fx.shift(); }
function rqRound(G, B) {                                       // who acts when: the fast ones first
  var L = [], i;
  B.turn++;
  for (i = 0; i < G.P.length; i++) if (G.P[i].h > 0) L.push([i, rqStat(G.P[i]).S * (B.S[i].s > 0 ? 1.5 : 1) * (0.85 + Math.random() * 0.3) + (B.turn === 1 && B.first ? 9999 : 0)]);
  for (i = 0; i < B.E.length; i++) if (B.E[i].h > 0) L.push([10 + i, B.E[i].s * (0.85 + Math.random() * 0.3) + (B.turn === 1 && !B.first && !B.boss ? 9999 : 0)]);
  B.q = L.sort(function (a, b) { return b[1] - a[1]; }).map(function (q) { return q[0]; });
}
function rqDmg(a, d, p) { return Math.max(1, Math.round(a * a / (a + d) * p * (0.9 + Math.random() * 0.2))); }
function rqHitFoe(ui, G, B, i, j, p, el, x) {                    // member i hits foe j
  var u = G.P[i], s = rqStat(u), e = B.E[j], S = B.S[i], a = (u.c % 3 && el ? s.G : s.A) * (S.a > 0 ? 1.35 : 1) * (S.wk > 0 ? 0.7 : 1) * (G.run.b === 1 ? 1.15 : 1), crit = Math.random() * 100 < s.C + (x.indexOf("c") >= 0 ? 45 : 0), weak = el && el === e.w, n;
  if (e.h <= 0) return 0;
  n = rqDmg(a, e.d * (e.vd > 0 ? 0.6 : 1) * (u.c % 3 && el ? 0.7 : 1), p * (crit ? 1.6 : 1) * (weak ? 1.3 : 1) * (e.brk ? 1.7 : 1));
  e.h = Math.max(0, e.h - n);
  if (weak) e.seen = true;
  if ((weak || crit) && !e.brk && e.br > 0 && --e.br === 0 && e.h > 0) { e.brk = 1; e.go = 0; B.msg = rqFoeName(ui, e) + ui.t(" is broken!", " の盾がくずれた!"); camSound(ui.pid, "glass1", 0.6); }
  if (x.indexOf("p") >= 0 && !e.boss || x.indexOf("p") >= 0 && Math.random() < 0.5) e.poi = 3;
  if (x.indexOf("w") >= 0) e.wk = 3;
  if (x.indexOf("v") >= 0) e.vd = 3;
  if (s.L) u.h = Math.min(s.H, u.h + Math.ceil(n * s.L / 100));
  rqFx(B, 1, j, n + (crit ? "!" : ""), weak ? "#ffb35a" : crit ? "#ffd860" : "#ffffff");
  if (e.h <= 0) rqDead(G, B, e);
  return n;
}
function rqDead(G, B, e) { var f = G.run.f, k = e.boss ? 14 : e.k === RQ_GOLD ? 9 : e.k === RQ_MIMIC ? 3 : 1; B.xp += Math.round((7 + f * 5.5 + f * f * 0.3) * k); B.g += Math.round((3 + f * 2.2) * (e.k === RQ_GOLD ? 12 : k) * (0.8 + Math.random() * 0.4)); rqCount(G, 0, e.k); }
function rqHurt(G, B, j, n) { var u = G.P[j]; n = Math.max(1, Math.round(n)); u.h = Math.max(0, u.h - n); rqFx(B, 0, j, "-" + n, "#ff8a80"); if (u.h <= 0) B.S[j] = { a: 0, d: 0, s: 0, t: 0, poi: 0, df: 0, wk: 0 }; }
function rqCure(G, B, j, n) { var u = G.P[j], s = rqStat(u); if (u.h <= 0) return; n = Math.min(s.H - u.h, Math.round(n)); u.h += n; if (B) { rqFx(B, 0, j, "+" + n, "#7be495"); B.S[j].poi = 0; } }
// act: ["atk"], ["sk", n], ["it", n], ["df"], ["run"]; j = target (foe or member)
function rqAct(ui, G, B, i, act, j) {
  var u = G.P[i], S = B.S[i], who = rqName(ui, u), t = ui.t, k, h, L, n, s = rqStat(u);
  B.cur = -1; B.mode = ""; B.t = Date.now() + (B.auto ? 480 : 620);
  if ((act[0] === "atk" || act[0] === "sk" && /a/i.test(RQ_CLASS[u.c].s[act[1]][4])) && (!B.E[j] || B.E[j].h <= 0)) for (j = 0; j < B.E.length && B.E[j].h <= 0; j++) { }
  if (act[0] === "atk") { B.msg = who + t(" attacks", " の攻撃"); camSound(ui.pid, "rpgKnifeSlice" + (1 + gRnd(2)), 0.4); rqHitFoe(ui, G, B, i, j, 1, 0, ""); }
  else if (act[0] === "df") { S.df = 1; u.m = Math.min(s.M, u.m + Math.ceil(s.M * 0.06)); B.msg = who + t(" defends", " は身を守っている"); }
  else if (act[0] === "run") {
    if (!B.boss && Math.random() < 0.6) { B.end = "run"; B.msg = t("You got away", "うまく逃げきった"); G.run.M.push(B.m); n = rqMap(G.run.f, G.run.s).R.pop(); B.m[0] = n[0]; B.m[1] = n[1]; }
    else B.msg = B.boss ? t("No way out!", "逃げられない!") : t("Could not run away", "逃げられなかった");
  } else if (act[0] === "it") { n = act[1]; G.it[n]--; B.msg = who + ": " + t(RQ_ITEMS[n][1], RQ_ITEMS[n][2]); rqUse(G, B, n, j); camSound(ui.pid, "drink", 0.4); }
  else {
    k = RQ_CLASS[u.c].s[act[1]]; u.m -= k[3]; B.msg = who + ": " + t(k[1], k[2]);
    if (k[4] === "a" || k[4] === "A") {
      camSound(ui.pid, ["rpgKnifeSlice1", "fireBurn", "glass2", "stunZap", "magicAccent2", "cryptWhoosh"][k[6]], 0.5);
      L = k[4] === "A" ? B.E.map(function (e, q) { return q; }) : [j];
      for (n = 0; n < L.length; n++) for (h = 0; h < (parseInt(k[7], 10) || 1); h++) rqHitFoe(ui, G, B, i, L[n], k[5], k[6], k[7]);
      if (k[7] === "s") { n = Math.round((4 + G.run.f * 3) * (0.5 + Math.random())); G.g += n; B.msg = who + t(" stole ", " は盗んだ ") + n + "G"; if (Math.random() < 0.15) { G.o++; B.msg += t(" + ore", " + 強化石"); } }
    } else {
      camSound(ui.pid, "magicAccent" + (1 + gRnd(4)), 0.4);
      if (k[4] === "h") rqCure(G, B, j, s.G * k[5] + 12);
      else if (k[4] === "H") G.P.forEach(function (q, z) { rqCure(G, B, z, s.G * k[5] + 10); });
      else if (k[4] === "r") { if (G.P[j].h <= 0) { G.P[j].h = 1; rqCure(G, B, j, rqStat(G.P[j]).H * k[5]); } }
      else if (k[7] === "t") { S.t = 3; S.d = 3; } else B.S.forEach(function (q) { q[k[7]] = 4; });
    }
  }
}
function rqUse(G, B, n, j) { var u = G.P[j], s = rqStat(u); if (n === 0) rqCure(G, B, j, s.H * 0.4 + 30); else if (n === 1) { u.m = Math.min(s.M, u.m + Math.round(s.M * 0.5)); if (B) rqFx(B, 0, j, "MP+", "#8fc4ff"); } else if (n === 2 && u.h <= 0) u.h = Math.round(s.H * 0.5); }
function rqFoeAct(ui, G, B, i) {
  var e = B.E[i], t = ui.t, nm = rqFoeName(ui, e), L = [], j, all, p = 1, d, s, mag = e.tr.indexOf("m") >= 0, has = function (c) { return e.tr.indexOf(c) >= 0; };
  B.t = Date.now() + (B.auto ? 520 : 760);
  if (e.poi > 0) { e.poi--; d = Math.max(1, Math.round(e.H * (e.boss ? 0.015 : 0.08))); e.h = Math.max(0, e.h - d); rqFx(B, 1, i, d, "#c79bff"); if (e.h <= 0) { rqDead(G, B, e); return; } }
  if (e.brk) { e.brk = 0; e.br = e.BR; if (has("c")) { e.w = 1 + gRnd(5); e.seen = false; } B.msg = nm + t(" gets up again", " は立ち直った"); return; }
  if (has("g") && Math.random() < 0.35) { e.h = 0; B.msg = nm + t(" ran away", " は逃げた"); return; }
  if (has("h") && e.h < e.H / 2 && Math.random() < 0.25) { d = Math.round(e.H * (e.boss ? 0.05 : 0.25)); e.h += d; rqFx(B, 1, i, "+" + d, "#7be495"); B.msg = nm + t(" heals itself", " は回復した"); return; }
  if (e.boss) {
    e.n = (e.n || 0) + 1;
    if (e.go) { e.go = 0; p = 1.9; all = true; B.msg = nm + t(": ALL-OUT ATTACK", " の全力攻撃!"); camSound(ui.pid, "hauntedHorrorImpact", 0.6); }
    else if (e.n % 4 === 3) { e.go = 1; B.msg = nm + t(" gathers power! DEFEND!", " は力をためている! 防御!"); camSound(ui.pid, "suspenseRiser", 0.5); return; }
    if (e.h < e.H * 0.4) p *= 1.18;
  }
  if (!all) { all = has("a") && Math.random() < 0.35; if (all) p *= 0.62; B.msg = nm + (all ? t(" hits everybody", " の全体攻撃") : mag ? t(" casts a spell", " の魔法") : t(" attacks", " の攻撃")); camSound(ui.pid, mag ? "magicAccent4" : "hit" + (1 + gRnd(3)), 0.4); }
  for (j = 0; j < G.P.length; j++) if (G.P[j].h > 0) L.push(j);
  if (!all) { j = B.S[0].t > 0 && G.P[0].h > 0 && Math.random() < 0.75 ? 0 : L[gRnd(L.length)]; L = [j]; }
  L.forEach(function (q) {
    var S = B.S[q]; s = rqStat(G.P[q]);
    d = rqDmg(e.a * (e.wk > 0 ? 0.65 : 1), (mag ? (s.D + s.G) * 0.5 : s.D) * (S.d > 0 ? 1.6 : 1) * (G.run.b === 2 ? 1.2 : 1), p) * (S.df ? 0.4 : 1);
    if (!all && q === 3 && Math.random() < 0.12) { rqFx(B, 0, q, t("miss", "回避"), "#c3c8d2"); return; }
    rqHurt(G, B, q, d);
    if (G.P[q].h > 0 && has("p") && Math.random() < 0.3) S.poi = 3;
    if (G.P[q].h > 0 && has("w") && Math.random() < 0.3) S.wk = 3;
  });
  if (e.wk > 0) e.wk--;
  if (e.vd > 0) e.vd--;
}
// AUTO: what a careful player would do -> [act, target]
function rqAuto(G, B, i) {
  var u = G.P[i], S = RQ_CLASS[u.c].s, s = rqStat(u), E = B.E, live = rqAlive(E), low = -1, lr = 1, dead = -1, hurt = 0, j, k, best = null, top = 0, v, r, tg = -1, go = live.some(function (e) { return e.go; });
  G.P.forEach(function (q, z) { r = q.h / rqStat(q).H; if (q.h <= 0) dead = z; else { if (r < lr) { lr = r; low = z; } if (r < 0.65) hurt++; } });
  function can(kind) { for (var z = S.length - 1; z >= 0; z--) if (S[z][4] === kind && S[z][0] <= u.l && S[z][3] <= u.m) return z; return -1; }
  if (dead >= 0) { if ((k = can("r")) >= 0) return [["sk", k], dead]; if (G.it[2] > 0) return [["it", 2], dead]; }
  if (hurt > 1 && (k = can("H")) >= 0) return [["sk", k], low];
  if (lr < (go ? 0.75 : 0.5) && (k = can("h")) >= 0) return [["sk", k], low];
  if (lr < 0.28 && G.it[0] > 0) return [["it", 0], low];
  if (go) return [["df"], 0];
  if (u.c && u.m < s.M * 0.12 && G.it[1] > 0 && B.boss) return [["it", 1], i];
  if (B.boss) for (k = 0; k < S.length; k++) if (S[k][4] === "b" && S[k][0] <= u.l && S[k][3] <= u.m && B.S[i][S[k][7]] <= 0 && u.m > s.M * 0.35) return [["sk", k], 0];
  for (j = 0; j < E.length; j++) if (E[j].h > 0 && (tg < 0 || E[j].h < E[tg].h)) tg = j;
  for (k = -1; k < S.length; k++) for (j = 0; j < E.length; j++) {
    if (E[j].h <= 0) continue;
    if (k >= 0 && (S[k][0] > u.l || S[k][3] > u.m || S[k][4] !== "a" && S[k][4] !== "A" || !B.boss && u.m - S[k][3] < s.M * (u.c === 1 ? 0.5 : 0.25))) continue;
    v = k < 0 ? (u.c % 3 ? s.A / s.G : 1) : S[k][5] * (parseInt(S[k][7], 10) || 1) * (S[k][4] === "A" ? live.length * 0.9 : 1) * (E[j].w === S[k][6] ? 1.8 : 1);
    if (j === tg) v *= 1.15;
    if (k >= 0 && !B.boss) v -= S[k][3] / s.M * 2.5;
    if (v > top) { top = v; best = [k < 0 ? ["atk"] : ["sk", k], j]; }
  }
  return best;
}
function rqBattle(ui, G, V, now) {                              // every tick while there is a battle
  var B = V.B, i, a, S;
  if (now < B.t || B.cur >= 0 && !B.auto) return;
  if (B.end) { V.B = null; V.view = "field"; rqSave(ui.pid); return; }
  if (!rqAlive(G.P).length) return rqLost(ui, G, V);
  if (!rqAlive(B.E).length) return rqWon(ui, G, V, now);
  if (B.cur < 0) {
    if (!B.q.length) rqRound(G, B);
    i = B.q.shift();
    if (i >= 10) { if (B.E[i - 10].h > 0) rqFoeAct(ui, G, B, i - 10); return; }
    if (G.P[i].h <= 0) return;
    S = B.S[i]; S.df = 0;
    for (a in S) if (a !== "poi" && S[a] > 0) S[a]--;
    if (S.poi > 0) { S.poi--; rqHurt(G, B, i, rqStat(G.P[i]).H * 0.06); if (G.P[i].h <= 0) return; }
    B.cur = i;
    if (!B.auto) { B.msg = ui.t("What will ", "") + rqName(ui, G.P[i]) + ui.t(" do?", " はどうする?"); return; }
  }
  a = rqAuto(G, B, B.cur);
  rqAct(ui, G, B, B.cur, a[0], a[1]);
}
function rqLost(ui, G, V) { var n = Math.floor(G.g / 2); G.g -= n; V.lost = [G.run.f, n]; G.run.b = 0; rqTown(ui, G); V.view = "lost"; camSound(ui.pid, "bassattack", 0.5); }
function rqWon(ui, G, V, now) {
  var B = V.B, r = G.run, L = [], n = r.b === 3 ? 1.5 : 1, xp = Math.round(B.xp * n), g = Math.round(B.g * n), it, k;
  G.g += g; L.push(["XP +" + xp + "   +" + g + "G", "#7be495"]);
  if (xp) L = L.concat(rqXP(ui, G, xp));
  k = B.boss ? 2 : B.m[2] === RQ_MIMIC ? 1 : Math.random() < 0.24 ? 1 : 0;
  while (k-- > 0) { it = rqItem(r.f, B.boss || B.m[2] === RQ_MIMIC); L.push([rqLoot(ui, G, it), RQ_RARE[it[2]]]); }
  if (B.boss || Math.random() < 0.3) { k = B.boss ? 3 + (r.f >> 2) : 1; G.o += k; L.push([ui.t("Ore +", "強化石 +") + k, "#8fc4ff"]); }
  G.P.forEach(function (u) { if (u.h <= 0) u.h = 1; else u.m = Math.min(rqStat(u).M, u.m + 1 + Math.round(rqStat(u).M * 0.04)); });
  V.B = null; V.view = "won"; V.won = L; V.wonAt = now; V.auto = B.auto; camSound(ui.pid, L.length > 2 ? "levelup" : "harp_pling", 0.4); rqSave(ui.pid);
}
var RQ_RANK = { id: "rpg", app: "rpg", en: "Abyss Quest", jp: "アビスクエスト" };
