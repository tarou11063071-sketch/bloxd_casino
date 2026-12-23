// ============================================================================
// 04_drpg.js  -  ABYSS QUEST: a long role-playing game with its own app (data and rules)
//   04_drpg_art.js  the pictures     04_drpg_draw.js  drawing     04_drpg_ui.js  screens and buttons
// ----------------------------------------------------------------------------
//   rqG(pid)  everything that is saved:  g gold, o ore, deep (last floor that was cleared), it [how many of RQ_ITEMS],
//             bag [items], P [party, 4 at most, the hero first], R [friends who wait], q [quests], run (the floor the party is on) or null,
//             paid [bosses that gave Coins], rel [relics], eq [relics in use], bk {monster: beaten}, st {counters}, ti {titles}, tw [town], df difficulty, ar best arena round
//   member    { c class, l level, x xp, h hp, m mp, a [points in ATK DEF MAG SPD], p points left, e [weapon, armor, ring], k 1 = higher class, lm limit 0 - 100 }
//   item      [slot, tier, rarity, class, plus, affix, value]
//   rqV(pid)  what is on the screen (not saved): view, map, B (battle) ...
//   Damage = atk * atk / (atk + def) * power, so all numbers can grow together. 40 floors with a boss on every 4th, then without end.
// ============================================================================
var RQ_DB = "phone_rpg", RQ_COINS = 100, RQ_BAG = 24, RQ_W = 17, RQ_TOP = 40, RQ_JOB = 35;      // RQ_COINS: Coins for the first win over each of the 10 bosses, RQ_JOB: level for the higher class
var RQ_EL = [["", ""], ["fire", "炎"], ["ice", "氷"], ["thunder", "雷"], ["light", "光"], ["dark", "闇"]];
var RQ_RARE = ["#ffffff", "#7be495", "#7db8ff", "#c79bff", "#ffb35a", "#ff7ad0"];
var RQ_TIER = "Wood|木,Copper|銅,Iron|鉄,Steel|鋼,Silver|銀,Gold|金,Mythril|ミスリル,Dragon|竜,Star|星,Abyss|奈落,Venom|毒牙,Gear|歯車,Flame|炎帝,Phoenix|不死鳥,Cloud|雲,Heaven|天空,Moon|月,Comet|彗星,Galaxy|銀河,Creation|創世".split(",").map(function (s) { return s.split("|"); });
var RQ_GEAR = [["Sword", "剣"], ["Rod", "聖杖"], ["Staff", "魔杖"], ["Dagger", "短剣"], ["Fists", "拳"], ["Harp", "竪琴"], ["Armor", "鎧"], ["Ring", "指輪"]];
var RQ_AFFIX = [["HP", "HP"], ["ATK", "攻撃"], ["MAG", "魔力"], ["SPD", "速さ"], ["CRIT", "会心"], ["MP", "MP"], ["DRAIN", "吸収"], ["XP", "経験"]];
// price, name, picture. 0 1 2 4 5 can be used in a battle, 3 only on the way
var RQ_ITEMS = [[25, "Potion", "薬草", "Instant Healing Potion"], [60, "Magic water", "魔法の水", "Speed Potion"], [120, "Life stone", "命の石", "Lunite"], [50, "Scroll", "帰還の巻物", "Book"], [400, "Elixir", "エリクサー", "Aura XP Orb"], [150, "Bomb", "爆弾", "Fireball"]];
// n name, j higher class, who, col, m 1 = uses magic, u picture, y colors (normal, higher class), b start [HP MP ATK DEF MAG SPD], g growth per level, z limit skill
// s skills [level, en, jp, MP, kind, power, element, extra].  kind: a one enemy, A all enemies, h heal one, H heal all, r revive, M revive and heal all, b help for everybody
// extra: 2 3 5 = hits, p poison, c critical, w weaker attack, v weaker defence, s steal.  with b: a attack, d defence, s speed, t draws the attacks (only oneself)
var RQ_CLASS = [
  { n: ["Hero", "勇者"], j: ["Paladin", "聖騎士"], col: "#7db8ff", m: 0, u: "hero", y: ["KcBcNcPhGcYc", "Kc4xYcPhRcWc"], b: [62, 14, 11, 10, 6, 8], g: [9, 2, 2.2, 2, 1.1, 1.3], z: ["Brave Heart", "勇気の一撃", "a", 7, 4, "c"], s: [[1, "Power Slash", "強斬り", 3, "a", 1.7, 0, ""], [4, "Guard Stance", "守りの構え", 4, "b", 0, 0, "t"], [7, "Flame Sword", "炎の剣", 5, "a", 2, 1, ""], [12, "Whirlwind", "回転斬り", 8, "A", 1.3, 0, ""], [18, "Thunder Sword", "雷光斬", 10, "a", 2.6, 3, "v"], [26, "War Cry", "雄たけび", 12, "b", 0, 0, "a"], [34, "Holy Sword", "聖剣", 20, "a", 4, 4, "c"], [40, "Ice Wave", "氷河斬", 24, "A", 2.4, 2, "w"], [48, "Fortress", "不落の城", 26, "b", 0, 0, "adt"], [58, "Sun Blade", "太陽剣", 40, "A", 4.2, 4, "v"]] },
  { n: ["Priest", "僧侶"], j: ["Saint", "聖女"], who: ["Mia", "ミア"], col: "#ffb3d1", m: 1, u: "mia", y: ["KcWcYcPhPcLc", "KcPhYnPhYcRc"], b: [48, 26, 7, 8, 10, 7], g: [6.8, 3.6, 1.2, 1.6, 2, 1.2], z: ["Breath of Life", "女神の息吹", "M", 1, 0, ""], s: [[1, "Heal", "ヒール", 4, "h", 2.2, 0, ""], [3, "Holy Light", "聖なる光", 5, "a", 1.7, 4, ""], [6, "Shield Song", "守りの歌", 8, "b", 0, 0, "d"], [10, "Heal All", "ヒールオール", 14, "H", 1.5, 0, ""], [15, "Revive", "復活の祈り", 18, "r", 0.6, 0, ""], [22, "Great Heal", "大回復", 26, "H", 3, 0, ""], [30, "Judgement", "天罰", 30, "A", 2.4, 4, "w"], [40, "Angel Song", "天使の歌", 28, "b", 0, 0, "ad"], [48, "Miracle", "奇跡", 60, "M", 0.6, 0, ""], [58, "Heaven's Gate", "天国の門", 48, "A", 4.4, 4, "w"]] },
  { n: ["Mage", "魔法使い"], j: ["Archmage", "大賢者"], who: ["Lina", "リナ"], col: "#c79bff", m: 1, u: "lina", y: ["KcUcRbPhPhYc", "KcRcRbPhPhYn"], b: [38, 32, 5, 6, 12, 8], g: [5.4, 4.4, 0.8, 1.2, 2.5, 1.4], z: ["Starfall", "星の雨", "A", 5, 5, "v"], s: [[1, "Fire", "ファイア", 4, "a", 1.8, 1, ""], [3, "Ice", "アイス", 4, "a", 1.8, 2, ""], [5, "Bolt", "サンダー", 4, "a", 1.8, 3, ""], [9, "Firestorm", "炎の嵐", 11, "A", 1.5, 1, ""], [14, "Blizzard", "吹雪", 14, "A", 1.7, 2, ""], [20, "Dark Hole", "闇の穴", 18, "a", 3.2, 5, "v"], [28, "Meteor", "メテオ", 34, "A", 3, 1, ""], [40, "Thunder God", "雷神", 38, "a", 5, 3, ""], [48, "Absolute Zero", "絶対零度", 50, "A", 4, 2, "w"], [58, "Big Bang", "ビッグバン", 70, "A", 5.4, 1, "v"]] },
  { n: ["Thief", "盗賊"], j: ["Ninja", "忍者"], who: ["Jin", "ジン"], col: "#8be0a4", m: 0, u: "jin", y: ["KcGcNbPhNcEc", "KcKnRcPhRcRn"], b: [50, 16, 10, 7, 5, 13], g: [7.4, 2.2, 2, 1.5, 1, 2], z: ["Phantom Rush", "幻影乱舞", "a", 1.1, 5, "7"], s: [[1, "Double Cut", "二連斬り", 4, "a", 0.95, 0, "2"], [4, "Steal", "盗む", 3, "a", 0.8, 0, "s"], [6, "Poison Knife", "毒の刃", 5, "a", 1.3, 0, "p"], [10, "Blinding Sand", "目つぶし", 7, "A", 0.6, 0, "w"], [16, "Shadow Edge", "影の刃", 10, "a", 2.3, 5, "c"], [24, "Quick Step", "疾風", 12, "b", 0, 0, "s"], [32, "Thousand Cuts", "千本刃", 22, "a", 0.95, 0, "5"], [40, "Fire Shuriken", "火炎手裏剣", 24, "A", 2.3, 1, "p"], [48, "Assassinate", "暗殺", 30, "a", 5, 5, "c"], [58, "Storm of Blades", "刃の嵐", 44, "A", 1.4, 3, "3"]] },
  { n: ["Fighter", "格闘家"], j: ["Fist Saint", "拳聖"], who: ["Garo", "ガロ"], col: "#ffb35a", m: 0, u: "garo", y: ["KcRcGbOhKcYc", "KcWcWhOhRcYn"], b: [70, 12, 12, 9, 4, 10], g: [10, 1.8, 2.5, 1.7, 0.7, 1.6], z: ["Dragon Fist", "昇竜破", "a", 8, 1, "v"], s: [[1, "Straight", "正拳突き", 5, "a", 1.9, 0, "c"], [6, "Flame Kick", "炎の蹴り", 8, "a", 2.3, 1, ""], [12, "Shock Wave", "衝撃波", 12, "A", 1.7, 0, "v"], [20, "Frozen Fist", "氷結拳", 13, "a", 3, 2, "w"], [26, "Spirit", "気合", 14, "b", 0, 0, "as"], [30, "Thunder Knee", "雷の膝", 17, "a", 3.4, 3, ""], [36, "Combo", "百裂拳", 22, "a", 1, 0, "5"], [40, "Earthquake", "地割れ", 28, "A", 2.9, 0, "v"], [48, "Tiger Fang", "猛虎牙", 32, "a", 5.4, 3, "c"], [58, "Big Bang Fist", "星砕き", 46, "a", 7, 0, "v"]] },
  { n: ["Summoner", "召喚士"], j: ["Star Caller", "星詠み"], who: ["Noa", "ノア"], col: "#6fe0e0", m: 1, u: "noa", y: ["KcCcWhPhYcYn", "KcBcYhPhYcWn"], b: [44, 30, 6, 7, 11, 9], g: [6, 4.2, 1, 1.4, 2.3, 1.5], z: ["All Stars", "全召喚", "A", 5.2, 4, "wv"], s: [[1, "Sylph", "風の精", 8, "A", 1.6, 3, ""], [6, "Fairy", "妖精", 12, "H", 1.4, 0, ""], [12, "Salamander", "火竜", 14, "A", 2.1, 1, ""], [20, "Golem", "岩の巨人", 14, "b", 0, 0, "d"], [27, "Kraken", "海の主", 24, "A", 2.7, 2, "w"], [34, "Unicorn", "一角獣", 34, "H", 3.4, 0, ""], [37, "Valkyrie", "戦乙女", 30, "a", 4.2, 4, "c"], [40, "Clock Spirit", "時の精", 26, "b", 0, 0, "s"], [48, "Sword God", "剣の神", 44, "a", 5.6, 4, "c"], [58, "Dragon King", "竜王", 66, "A", 5.2, 5, "v"]] }
];
// en|jp|picture|colors (k a b c d e of the picture)|HP|ATK|DEF|SPD (1 = normal)|weak element|shield|tricks: p poison, m magic, a hits all, h heals itself, g runs away, w weakens, c changes its weakness
var RQ_FOES = [
  "Slime|スライム|slime|KcLnWnBn|1|.8|.8|.8|1|2|;Bat|コウモリ|bat|KcUbUhRn|.7|.9|.6|1.5|3|2|;Mushroom|おばけキノコ|mush|KcRcWh|1.1|.8|.9|.6|1|2|p;Wolf|オオカミ|wolf|KcGbScYn|1|1.1|.8|1.4|2|3|",
  "Skeleton|ガイコツ|skel|KcWhShOn|.9|1.1|.9|1|4|3|;Big Spider|大グモ|spider|KcGcGbRnRc|.9|1|.8|1.2|1|3|p;Rock Golem|岩ゴーレム|golem|Kc0xScOn|1.5|1.1|1.7|.4|2|4|;Zombie|ゾンビ|zombie|KcEhCbRnNc|1.4|1|.7|.5|4|3|h",
  "Scorpion|サソリ|scorp|KcObNbRn|.9|1.1|1.3|1.2|2|3|p;Mummy|ミイラ|mummy|KcYhNhRn|1.3|1|.9|.7|1|3|w;Sand Spirit|砂の精霊|ghost|KcYcOcRn|.9|1.1|.7|1.2|2|3|ma;Stone Guard|石の番兵|knight|Kc0xScLnBc|1.4|1.2|1.5|.7|3|4|",
  "Ice Wolf|氷オオカミ|wolf|KcLhLcRn|1|1.2|.9|1.5|1|3|;Snow Spirit|雪の精|ghost|KcWcLhBn|.9|1.1|.8|1.2|1|3|ma;Ice Golem|氷ゴーレム|golem|Kc2xLcWn|1.6|1.1|1.7|.5|1|5|;Silver Bat|銀コウモリ|bat|KcScWcRn|.7|1.1|.8|1.8|3|3|p",
  "Dark Knight|黒騎士|knight|KcGcGnRnRc|1.3|1.3|1.5|1|3|5|;Evil Spirit|悪霊|ghost|KcUcMcYn|1|1.2|.8|1.3|4|4|maw;Imp|小悪魔|imp|KcRcRbYnGc|.9|1.2|.9|1.6|4|3|mp;Fire Dragon|火竜|dragon|KcRcObYnNc|1.6|1.3|1.2|.9|2|5|a",
  "Elder Tree|森の主トレント|tree|Kc6xIcRn7xNb|1|1|1|.7|1|5|ha;Spider Queen|女王グモ|queen|KcMbUcRnYcRc|1|1|.9|1.2|1|6|pa;Sand King|砂の王|sandking|KcYcBbCnWhOc|1|1.05|1.1|.9|4|6|maw;Ice Dragon|氷竜|icedragon|KcLcLhYnWc|1.1|1.05|1.2|1|1|7|aw;Demon King|魔王|demonking|KcUcUbYnGcRc|1.3|1.1|1.2|1.1|4|7|macp",
  "Gold Slime|黄金スライム|slime|Kc4xWnOn|.25|.7|6|2.5|5|2|g;Mimic|ミミック|mimic|KcNcYcRnMc|1.6|1.35|1.1|1.1|1|4|",
  "Giant Toad|大ガエル|toad|KcEcIcYnPh|1.4|1.1|1|.8|3|4|p;Killer Bee|殺人バチ|bee|KcYcGcRn|.7|1.3|.8|1.9|1|3|p;Swamp Lizard|沼トカゲ|lizard|KcIbYhRn|1.2|1.2|1.2|1.1|2|4|;Man Eater|人食い花|plant|KcMcEcKcRc|1.3|1.1|1|.6|1|4|hw",
  "Gear Soldier|歯車兵|robot|KcSbGbLnOn|1.3|1.2|1.6|.8|3|5|;Watcher|見張り機|drone|Kc9xGbRnGc|.9|1.2|1.1|1.5|3|4|m;Bolt Bug|ネジ虫|spider|KcObNcLnYc|.9|1.2|1.8|1.3|2|4|w;Iron Hound|鉄の猟犬|wolf|Kc9xSbLn|1.1|1.35|1.3|1.6|3|4|",
  "Fireball|火の玉|flame|KcRnOnYn|.9|1.3|.8|1.4|2|4|ma;Lava Golem|溶岩ゴーレム|golem|Kc1xNcYn|1.8|1.2|1.8|.5|2|6|;Salamander|火トカゲ|lizard|KcOcYcWn|1.2|1.3|1.1|1.2|2|4|p;Fire Demon|炎の魔人|imp|KcOcRcWnGc|1.1|1.35|1|1.5|2|5|ma",
  "Wind Spirit|風の精霊|ghost|KcCcWcYn|1|1.25|.9|1.7|1|4|mah;Fallen Guard|天の番人|angel|KcWcPhBcYcLh|1.3|1.3|1.4|1.2|5|5|m;Griffon|グリフォン|bird|KcNhNbYnOc|1.4|1.35|1.1|1.5|3|5|;Thunderbird|雷鳥|bird|KcYcOcBnWc|1.1|1.4|1|1.8|2|5|ma",
  "Star Eye|星の目玉|eye|KcUcMcCn|1.1|1.35|1.1|1.2|4|5|mw;Shadow Knight|影の騎士|knight|KcBcUcMnUn|1.4|1.4|1.6|1.1|4|6|;Star Jelly|星クラゲ|jelly|KcPhMcBn|1.2|1.3|.9|1.4|3|5|pam;Void Dragon|虚無の竜|dragon|KcUcBcCnMc|1.8|1.4|1.4|1|4|6|a",
  "Hydra|沼の主ヒドラ|hydra|KcEcIhYn|1.2|1.1|1.1|1|1|7|pah;Titan|機械巨神|titan|KcSbNbOn0x|1.3|1.15|1.5|.7|3|8|aw;Phoenix|不死鳥|phoenix|KcRnOnYnYc|1.1|1.15|1.1|1.4|2|7|mah;Sky King|天空王|skyking|KcWhPhBnYcLh|1.2|1.15|1.2|1.3|5|8|mac;Star Eater|星喰い|stareater|KcBcUcMn|1.5|1.2|1.3|1.2|4|9|macpw"
].join(";").split(";").map(function (s) { return s.split("|"); });
var RQ_GOLD = 25, RQ_MIMIC = 26;
// name, wall blocks, floor blocks, colors for simple pictures (wall, floor), first monster (4 of them), boss, song
var RQ_AREA = [
  [["Dark Forest", "暗い森"], ["Maple Leaves", "Cedar Leaves", "Maple Log"], ["Dirt", "Messy Dirt", "Rocky Dirt"], "#1f4228", "#8a6848", 0, 20, "The Suspense Ambient"],
  [["Deep Cave", "深い洞窟"], ["Darkstone", "Cracked Darkstone Bricks", "Darkstone"], ["Stone", "Messy Stone", "Gold Ore"], "#2a2735", "#7f868f", 4, 21, "Shuffling Crypt"],
  [["Sand Ruins", "砂の遺跡"], ["Red Sandstone Bricks", "Engraved Red Sandstone", "Red Sandstone"], ["Sand", "Sandstone Bricks", "Smooth Sandstone"], "#8a4a18", "#e8cf90", 8, 22, "ghost-Reverie-small-theme"],
  [["Ice Shrine", "氷の神殿"], ["Ice", "Ice Bricks", "Ice"], ["Snow", "Block of Quartz", "Snow"], "#3c94c0", "#dfe8f2", 12, 23, "snowflake-Ethereal-Space"],
  [["Demon Castle", "魔王城"], ["Dark Red Brick", "Dark Red Stone", "Magma"], ["Stone Bricks", "Cracked Stone Bricks", "Engraved Stone"], "#4a1f20", "#7f868f", 16, 24, "Tower of Doom"],
  [["Poison Swamp", "毒の沼"], ["Pine Leaves", "Dark Green Bricks", "Pine Leaves"], ["Useless Soil", "Lime Baked Clay", "Green Baked Clay"], "#2c4038", "#86803a", 27, 47, "The Suspense Ambient"],
  [["Gear Tower", "歯車の塔"], ["Andesite Bricks", "Engraved Andesite", "Block of Iron"], ["Maple Wood Planks", "Maple Wood Planks", "Pine Wood Planks"], "#6a747c", "#ad8f5c", 31, 48, "Shuffling Crypt"],
  [["Fire Mountain", "炎の山"], ["Magma", "Molten Darkstone Bricks", "Lava"], ["Darkstone", "Darkstone Bricks", "Gray Baked Clay"], "#c05018", "#2a2424", 35, 49, "Molten Rift"],
  [["Sky Castle", "天空の城"], ["Light Blue Chalk", "Light Blue Concrete", "White Chalk"], ["Diorite Bricks", "Block of Quartz", "Block of Gold"], "#7cc0d8", "#e8e4dc", 39, 50, "snowflake-Ethereal-Space"],
  [["End of Stars", "星の果て"], ["Obsidian", "Obsidian", "Moonstone Ore"], ["Purple Chalk", "Blue Chalk", "Block of Moonstone"], "#241a38", "#a090c0", 43, 51, "Tower of Doom"],
  [["The Abyss", "奈落"], ["Bedrock", "Black Neon", "Purple Neon"], ["Blue Baked Clay", "Gray Concrete", "Purple Baked Clay"], "#1a1a24", "#5a4a68", 0, 20, "Molten Rift"]
];
function rqArea(f) { return f > RQ_TOP ? 10 : (f - 1) >> 2; }
function rqLand(f) { return ((f - 1) >> 2) % 10; }                  // whose monsters live there (the abyss has all of them)
// One relic from each boss: 0 heals every turn, 1 weak enemies, 2 gold, 3 less damage, 4 more damage, 5 poison, 6 shields, 7 comes back once, 8 fast, 9 limit
var RQ_RELIC = [["Heart of the Forest", "森の心", "heals 4% every turn", "毎ターン HP 4% 回復", "Brood Sac"], ["Queen's Thread", "女王の糸", "enemies start weakened", "敵の攻撃が最初だけ弱い", "Choir Bell"], ["King's Gold", "王の黄金", "+50% gold", "金 +50%", "Gold Coin"], ["Dragon Scale", "竜のうろこ", "-12% damage taken", "受けるダメージ -12%", "Frost Shard"], ["Demon Heart", "魔王の心臓", "+15% damage", "与えるダメージ +15%", "Teleport Heart"],
  ["Hydra Fang", "ヒドラの牙", "hits poison (25%)", "攻撃で毒 (25%)", "Toxin Ball"], ["Titan Gear", "巨神の歯車", "enemy shields -1", "敵の盾が最初から -1", "Flywheel"], ["Phoenix Feather", "不死鳥の羽", "the first who falls gets up", "最初に倒れた人が復活", "Molten Cog"], ["Sky Wing", "天空の翼", "+20% speed", "速さ +20%", "Radiant Spark"], ["Star Shard", "星のかけら", "limit fills twice as fast", "必殺がたまる速さ 2倍", "Moonstone"]];
// Buildings of the town: 5 levels each
var RQ_TOWN = [["Smith", "鍛冶屋", "upgrades cost -8%", "強化の費用 -8%", "Iron Mace"], ["Training hall", "訓練所", "XP +8%", "経験 +8%", "Iron Sword"], ["Market", "市場", "gold +8%, better goods", "金 +8% と良い品", "Gold Coin"], ["Temple", "神殿", "HP and MP +4%", "HP と MP +4%", "Golem Eye"]];
var RQ_COST = [[400, 2], [1800, 6], [6000, 12], [18000, 25], [50000, 45]];
// Titles: counter, names, 3 steps
var RQ_GOAL = [["kill", "Monsters beaten", "倒した魔物", 50, 300, 1200], ["boss", "Bosses beaten", "倒したボス", 3, 10, 25], ["elite", "Fierce monsters beaten", "倒したヌシ", 3, 15, 50], ["chest", "Chests opened", "開けた宝箱", 20, 100, 300], ["brk", "Shields broken", "くずした盾", 30, 200, 800], ["lim", "Limit skills used", "使った必殺技", 5, 40, 150], ["ev", "Things that happened", "出会った出来事", 5, 25, 80], ["step", "Steps", "歩いた歩数", 500, 3000, 12000], ["book", "Kinds in the book", "図鑑の種類", 10, 30, 52], ["ar", "Arena round", "闘技場の回戦", 5, 12, 25]];
function rqBoss(f) { return f % 4 ? -1 : RQ_AREA[rqLand(f)][6]; }
function rqIsBoss(k) { return k > 19 && k < 25 || k > 46; }
// Something happens: picture, text, 2 answers (rules in rqAnswer)
var RQ_EVENT = [
  ["altar", "Kc9xUn", "An old altar.|\"Blood for iron...\"", "古い祭壇がある。|「血をささげよ。鉄をやろう」", "GIVE BLOOD", "血をささげる", "LEAVE", "立ち去る"], ["mia", "KcNcGbPhPhEc", "A traveller is hurt|and asks for a potion.", "旅人がけがをしている。|薬草を分けてほしいそうだ。", "GIVE A POTION", "薬草をあげる", "GO ON", "先を急ぐ"],
  ["chest", "KcRcYcGcYn", "A red chest.|You hear something inside.", "赤い宝箱がある。|中から音が聞こえる...", "OPEN IT", "開ける", "LEAVE IT", "開けない"], ["noa", "KcUcGhPhYcMn", "\"I see your future|for a little gold.\"", "占い師だ。|「少しの金で未来を見よう」", "PAY", "金を払う", "NO, THANKS", "ことわる"],
  ["stairs", "Kc0xScScScSc", "A sealed door.|2 ore fit into the lock.", "封印された扉だ。|強化石が2つ、はまりそうだ。", "USE 2 ORE", "石を2つ使う", "LEAVE", "立ち去る"], ["imp", "KcGcRcYnRc", "A fierce monster sleeps|on its treasure.", "ヌシが宝の上で|眠っている。", "FIGHT", "戦いをいどむ", "SNEAK AWAY", "そっと離れる"],
  ["spring", "KcUcMn", "Purple water.|It smells sweet...", "むらさき色の水だ。|あまいにおいがする...", "DRINK", "飲んでみる", "DON'T", "やめておく"], ["jin", "KcRcYcPhYcKc", "\"Heads or tails?|Double or nothing!\"", "賭け師だ。|「表か裏か! 倍か、ゼロか」", "BET", "賭ける", "NO", "やめる"]
];
// pictures over the text (0 - 5 friends, b0 - b9 bosses), en, jp
var RQ_TALE = {
  start: ["01", "A tower rose from the earth.|Since that day monsters|walk the land and nobody|sees the sun any more.||You and the priest Mia|open the door of the tower.", "ある日、地の底から塔が現れた。|それから魔物があふれ、|太陽は二度と出なくなった。||あなたは僧侶ミアと二人で|塔の扉を開ける。"],
  j2: ["2", "\"Wait! I am Lina, a mage.|My master went up there|and never came back.|Let me come with you!\"||Lina joins the party.", "「待って! 私は魔法使いのリナ。|師匠がこの塔に入って|帰ってこないの。|いっしょに行かせて!」||リナが仲間になった。"],
  b0: ["3", "The old tree falls silent.|\"Free at last... beware of|the king with two hearts.\"||A thief steps out of the dark.|\"Nice fight. I am Jin.|Treasure up there, right?\"|Jin joins the party.", "森の主は静かに倒れた。|「やっと自由だ...|魔王は心を変える。気をつけよ」||暗がりから盗賊が出てきた。|「いい戦いだ。おれはジン。|上には宝があるんだろ?」|ジンが仲間になった。"],
  b1: ["2", "The queen's web burns away.|Behind it: a door of sand|and the notes of Lina's master.||\"The king takes the light|and keeps it at the top.\"", "女王の巣が燃え落ちた。|奥には砂の扉と、|リナの師匠の手帳があった。||「魔王は太陽の光をうばい、|塔の上に閉じこめている」"],
  b2: ["b2", "The Sand King turns to dust.|\"I guarded this place|for a thousand years...|The cold begins above.\"", "砂の王はくずれて砂になった。|「千年、ここを守ってきた...|この上は、こおりの世界だ」"],
  b3: ["2", "The dragon bows its head.|Inside the ice sleeps|Lina's master - alive!||\"Break his shield, then hit|with all you have.\"", "氷竜は頭をたれた。|氷の中で、リナの師匠が|眠っていた。生きている!||「魔王の盾をくずせ。|その時に全力でたたくのだ」"],
  b4: ["0123", "The Demon King falls.|\"Fools... I only guarded|you from HIM.\"||The tower shakes and grows|through the clouds.|Far above, something eats|the stars.", "魔王は倒れた。|「おろか者め... おれは|あいつを止めていたのだ」||塔がゆれ、雲をつきぬけて|さらに高くのびていく。|空の果てで、何かが|星を食べている。"],
  b5: ["4", "The swamp is quiet.|A fighter pulls himself|out of the mud.||\"That snake ate my dojo!|I am Garo. My fists|are yours.\"|Garo joins the party.", "沼が静かになった。|泥の中から格闘家が|はい出してきた。||「ヘビめ、道場ごと食いおって!|おれはガロ。この拳、|あんたにあずける」|ガロが仲間になった。"],
  b6: ["b6", "The titan stops.|On its chest is written:||\"Built by the people of|the sky, to keep the|Star Eater out.\"|It was on our side...", "巨神は動きを止めた。|胸に文字がきざまれている。||「天空の民が作る。|星喰いを通さぬために」||敵ではなかったのか..."],
  b7: ["5", "The phoenix burns out|and becomes a girl.||\"I am Noa. I dreamed of|you. The stars asked me|to bring you home.\"|Noa joins the party.", "不死鳥は燃えつき、|灰の中に少女が立っていた。||「わたしはノア。|あなたの夢を見ていました。|星たちが、助けてって」|ノアが仲間になった。"],
  b8: ["b8", "The Sky King kneels.|\"I closed the gate, to|save what is left.|You are strong enough.|Go. The last stars|are waiting.\"", "天空王はひざをついた。|「残った星を守るため、|門を閉じていたのだ。|お前たちなら行ける。|さあ、最後の星が待っている」"],
  b9: ["012345", "The Star Eater bursts,|and a thousand stars fly|back into the night.||You did it! Below the tower|the Abyss opens: a dream|without a last floor.|Thank you for playing!", "星喰いがはじけ、|数えきれない星が|夜空へ帰っていく。||ついにやりとげた!|塔の底には、終わりのない|夢「奈落」が開いた。|遊んでくれてありがとう!"]
};
var RQ_HARD = [["Normal", "ふつう", 1, 1], ["Hard", "むずかしい", 1.35, 1.5], ["Hell", "地獄", 1.8, 2.3]];      // name, strength of the enemies, XP and gold
function rqMates(k) { return RQ_AREA.filter(function (a) { return k >= a[5] && k < a[5] + 4; })[0][5]; }      // first monster of its area
function rqW(ui, a) { return ui.t(a[0], a[1]); }
function rqAreaName(ui, f) { return rqW(ui, RQ_AREA[rqArea(f)][0]) + " " + f + "F"; }

// ---- Saved game ---------------------------------------------------------------------------------------------
function rqG(pid) { var d = PD(pid); if (d.rq === undefined) d.rq = rqOld(dbGetJSON(pid, RQ_DB, null)); return d.rq; }
function rqOld(G) {                                           // a game from an older version gets what is new
  if (!G) return G;
  var N = { R: [], rel: [], eq: [], bk: {}, st: {}, ti: {}, tw: [0, 0, 0, 0], df: 0, ar: 0 };
  for (var k in N) if (G[k] === undefined) G[k] = N[k];
  while (G.it.length < 6) G.it.push(0);
  if (G.run && G.run.ar) G.run = null;                        // left in the arena
  for (k = 0; k < 5; k++) if (G.deep >= k * 4 + 4 && G.rel.indexOf(k) < 0) G.rel.push(k);
  if (!G.eq.length) G.eq = G.rel.slice(0, 2);
  rqSync(G);
  return G;
}
function rqV(pid) { var d = PD(pid); return d.rqv || (d.rqv = { view: "title" }); }
function rqSave(pid) {
  var G = rqG(pid), B = rqV(pid).B, r = G && G.run, M = r && r.M;
  if (!G) return;
  if (r && B && !B.end) r.M = M.concat([B.m]);                 // leaving the world does not make a monster go away
  dbSetP(pid, RQ_DB, JSON.stringify(G));
  if (r) r.M = M;
}
function rqAll(G) { return G.P.concat(G.R); }
function rqSync(G) { rqAll(G).forEach(function (u) { u.z = 1 + G.tw[3] * 0.04; }); }
function rqMember(c, l) { var u = { c: c, l: l, x: 0, a: [0, 0, 0, 0], p: l - 1, e: [[0, 0, 0, c, 0, 0, 0], 0, 0], lm: 0 }, s = rqStat(u); u.h = s.H; u.m = s.M; return u; }
function rqNew(pid) { var G = PD(pid).rq = rqOld({ g: 60, o: 0, deep: 0, it: [3, 1, 0, 1], bag: [], P: [rqMember(0, 1), rqMember(1, 1)], q: [], run: null, paid: (rqG(pid) || {}).paid || [], mus: 1 }); while (G.q.length < 3) G.q.push(rqQuest(G)); return G; }
function rqName(ui, u) { return u.c ? rqW(ui, RQ_CLASS[u.c].who) : snsCut(pname(ui.pid), 5.5); }
function rqJob(ui, u) { return rqW(ui, RQ_CLASS[u.c][u.k ? "j" : "n"]); }
function rqNeed(l) { return Math.round(14 * Math.pow(l, 1.75) + 6); }
function rqStat(u) {
  var C = RQ_CLASS[u.c], K = ["H", "M", "A", "D", "G", "S"], s = { C: 5 + (u.c === 3 ? 8 : 0), L: 0, X: 0 }, up = [0, 0, 0, 0, 0, 0, 0, 0], i, it, p, z = u.k ? 1.15 : 1;
  for (i = 0; i < 6; i++) s[K[i]] = (C.b[i] + C.g[i] * (u.l - 1) + (i > 1 ? u.a[i - 2] * 2 : 0)) * z * (i < 2 ? u.z || 1 : 1);
  for (i = 0; i < 3; i++) if ((it = u.e[i])) {
    p = rqPow(it);
    if (it[0] === 0) { if (C.m) { s.G += p; s.A += p * 0.4; } else s.A += p; } else if (it[0] === 1) { s.D += p * 0.8; s.H += p * 2; } else { s.A += p * 0.25; s.G += p * 0.25; s.D += p * 0.25; }
    if (it[6]) up[it[5]] += it[6];
  }
  s.H *= 1 + up[0] / 100; s.A *= 1 + up[1] / 100; s.G *= 1 + up[2] / 100; s.S *= 1 + up[3] / 100; s.C += up[4]; s.M *= 1 + up[5] / 100; s.L = up[6]; s.X = up[7];
  for (i = 0; i < 6; i++) s[K[i]] = Math.round(s[K[i]]);
  return s;
}
function rqPow(it) { return (3 + it[1] * 4.5) * (1 + it[2] * 0.16) * (1 + it[4] * 0.07); }
function rqItem(G, f, best) {                                 // a new piece of equipment for this floor
  var r = Math.random() * (best ? 0.45 : 1) / (1 + G.df * 0.35 + G.tw[2] * 0.04), rar = f > 20 && r < 0.006 ? 5 : r < 0.02 ? 4 : r < 0.09 ? 3 : r < 0.25 ? 2 : r < 0.55 ? 1 : 0, slot = gRnd(3), k = gRnd(8), all = rqAll(G);
  return [slot, Math.floor((f - 1) / 2), rar, slot ? 0 : all[gRnd(all.length)].c, 0, k, rar ? 3 + rar * (k === 6 ? 1 : 4) + gRnd(4) : 0];
}
function rqItemName(ui, it) { var T = RQ_TIER[Math.min(19, it[1])], K = RQ_GEAR[it[0] ? 5 + it[0] : it[3]]; return ui.t(T[0] + " " + K[0], T[1] + "の" + K[1]) + (it[1] > 19 ? " " + (it[1] - 18) : "") + (it[4] ? " +" + it[4] : ""); }
function rqItemInfo(ui, it) { return (it[0] === 0 ? RQ_CLASS[it[3]].m ? ui.t("MAG ", "魔力 ") : ui.t("ATK ", "攻撃 ") : it[0] === 1 ? ui.t("DEF ", "守り ") : ui.t("ALL ", "全部 ")) + Math.round(rqPow(it) * [1, 0.8, 0.25][it[0]]) + (it[6] ? "  " + rqW(ui, RQ_AFFIX[it[5]]) + " +" + it[6] + "%" : ""); }
// The game's own picture of an item like this one
var RQ_LOOK = ["Wood Sword,Stone Sword,Iron Sword,Gold Sword,Diamond Sword,Knight Sword", "Wood Mace,Stone Mace,Iron Mace,Gold Mace,Diamond Mace,Moonstone Mace", "Stick,WorldBuilder Wand,Frost Rod,Molten Magma Rod,Cursed Rod,Mythic Rod", "Wood Dagger,Stone Dagger,Iron Dagger,Gold Dagger,Diamond Dagger,Moonstone Dagger",
  "Wood Gauntlets,Wood Gauntlets,Iron Gauntlets,Gold Gauntlets,Diamond Gauntlets,Diamond Gauntlets", "Wood Bow,Stone Bow,Iron Bow,Gold Bow,Diamond Bow,Diamond Bow", "Wood Chestplate,Fur Chestplate,Iron Chestplate,Gold Chestplate,Diamond Chestplate,Military Chestplate", "Iron Bar,Gold Bar,Diamond,Moonstone Orb,Golem Eye,Radiant Spark"].map(function (s) { return s.split(","); });
function rqLook(it) { return RQ_LOOK[it[0] ? 5 + it[0] : it[3]][it[1] < 2 ? 0 : it[1] < 4 ? 1 : it[1] < 7 ? 2 : it[1] < 11 ? 3 : it[1] < 16 ? 4 : 5]; }
function rqPrice(it) { return Math.round((6 + it[1] * 9) * (1 + it[2]) * (1 + it[4] * 0.3)); }
function rqUp(G, it) { return [Math.round((25 + it[1] * 18) * (it[4] + 1) * (1 - G.tw[0] * 0.08)), 1 + Math.floor(it[4] / 2)]; }      // gold and ore for +1
function rqFits(u, it, slot) { return it[0] === slot && (slot || it[3] === u.c); }
function rqWorth(it) { return it ? rqPow(it) * (1 + it[6] / 120) : 0; }
function rqLoot(ui, G, it) { var n = tagIcon(rqLook(it)) + " " + rqItemName(ui, it); if (G.bag.length < RQ_BAG) { G.bag.push(it); return n; } G.g += rqPrice(it); return ui.t("bag full, sold: +", "いっぱいなので売った +") + rqPrice(it) + "G"; }
function rqBest(G) {                                          // the best equipment for everybody -> how many changes
  var n = 0;
  rqAll(G).forEach(function (u) { for (var s = 0; s < 3; s++) for (var i = 0; i < G.bag.length; i++) if (rqFits(u, G.bag[i], s) && rqWorth(G.bag[i]) > rqWorth(u.e[s])) { rqWear(G, u, s, i--); n++; } });
  return n;
}
function rqWear(G, u, s, i) { var old = u.e[s], S; u.e[s] = G.bag.splice(i, 1)[0]; if (old) G.bag.splice(i, 0, old); S = rqStat(u); u.h = Math.min(u.h, S.H); u.m = Math.min(u.m, S.M); }
function rqRest(G) { rqAll(G).forEach(function (u) { var s = rqStat(u); u.h = s.H; u.m = s.M; }); }
function rqXP(ui, G, xp) {                                    // -> lines about new levels
  var out = [];
  xp *= (1 + G.tw[1] * 0.08) * RQ_HARD[G.df][3];
  rqAll(G).forEach(function (u) {
    var s = rqStat(u), l = u.l, C = RQ_CLASS[u.c].s;
    u.x += Math.round(xp * (u.h > 0 ? 1 : 0.5) * (1 + s.X / 100));
    while (u.x >= rqNeed(u.l)) { u.x -= rqNeed(u.l); u.l++; u.p++; C.forEach(function (k) { if (k[0] === u.l && rqCan(u, k)) out.push([rqName(ui, u) + ": " + ui.t(k[1], k[2] + " を覚えた"), "#8fc4ff"]); }); }
    if (u.l > l) { out.unshift([rqName(ui, u) + " Lv " + u.l + "!", "#ffd860"]); if (l < RQ_JOB && u.l >= RQ_JOB) out.push([rqName(ui, u) + ui.t(": higher class in PARTY!", ": 上級職になれます (仲間)"), "#ff7ad0"]); if (u.h > 0) { l = rqStat(u); u.h += l.H - s.H; u.m = Math.min(l.M, u.m + l.M - s.M + 4); } }
  });
  return out;
}
function rqCan(u, k) { return k[0] <= u.l && (k[0] < 40 || !!u.k); }      // skills from level 40 on belong to the higher class
function rqRel(G, i) { return G.eq.indexOf(i) >= 0; }
function rqGold(G, g) { g = Math.round(g * (1 + G.tw[2] * 0.08) * (rqRel(G, 2) ? 1.5 : 1) * RQ_HARD[G.df][3]); G.g += g; return g; }
function rqAdd(G, key, n) { G.st[key] = (G.st[key] || 0) + (n || 1); }
function rqKinds(G) { return Object.keys(G.bk).length; }
function rqGoals(ui, G) {                                     // titles that were reached: the prize at once -> how many
  var n = 0;
  G.st.book = rqKinds(G); G.st.ar = G.ar;
  RQ_GOAL.forEach(function (q) { while ((G.ti[q[0]] || 0) < 3 && (G.st[q[0]] || 0) >= q[3 + (G.ti[q[0]] || 0)]) { G.ti[q[0]] = (G.ti[q[0]] || 0) + 1; G.o += [3, 8, 20][G.ti[q[0]] - 1]; G.g += [300, 2000, 10000][G.ti[q[0]] - 1]; n++; } });
  return n;
}

// ---- Quests: t 0 hunt k, 1 open chests, 2 clear floor k, 3 fierce monsters ------------------------------------------
function rqQuest(G) {
  var f = G.deep + 1, t = gRnd(4), i;
  for (i = 0; t && i < G.q.length; i++) if (G.q[i].t === t) t = 0;
  return { t: t, k: t === 2 ? f + 1 : RQ_AREA[rqLand(f)][5] + gRnd(4), n: t === 2 ? 1 : t === 3 ? 1 + gRnd(2) : t ? 3 : 4 + gRnd(4), c: 0, g: (30 + f * 22) * (t > 1 ? 2 : 1), o: 1 + Math.floor(f / 6) + (t > 1 ? 1 : 0) };
}
function rqCount(G, t, k) { G.q.forEach(function (q) { if (q.t === t && (t % 2 || q.k === k) && q.c < q.n) q.c++; }); }

// ---- A floor. The same seed gives the same floor, so only the seed is saved ------------------------------------------
function rqMap(f, seed) {                                     // w cells (1 = floor), O things [x, y, kind]: 1 chest 2 stairs 3 spring 4 altar 5 merchant 6 something happens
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
  for (i = 1; i < R.length; i++) if (i !== far) O.push([R[i][0], R[i][1], O.length < 3 ? 1 : [1, 3, 4, 5, 1, 6, 6][rnd(7)]]);
  O.push([R[0][0], R[0][1], f % 4 ? 1 : 3]);                   // a spring before every boss
  return { w: w, O: O, x: a[0], y: a[1], R: R };
}
function rqEnter(ui, G, f) {
  var V = rqV(ui.pid), seed = 1 + gRnd(2147480000), m = rqMap(f, seed), M = [], i, r, n = 6 + Math.min(3, f >> 2), b = rqBoss(f), a = RQ_AREA[rqLand(f)][5];
  for (i = 0; i < n; i++) { r = m.R[1 + (i % (m.R.length - 1))]; M.push([r[0] + gRnd(r[2]), r[1] + gRnd(r[3]), Math.random() < 0.04 ? RQ_GOLD : a + gRnd(4), 0, 0]); }
  M = M.filter(function (q) { return q[0] !== m.O[0][0] || q[1] !== m.O[0][1]; });
  if (f > 2 && Math.random() < 0.5 && M[1]) { M[1][4] = 1; if (M[1][2] === RQ_GOLD) M[1][2] = a; }      // a fierce one
  if (b > 0) M.push([m.O[0][0], m.O[0][1], b, 0, 0]);           // the boss stands on the stairs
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
  r.x = x; r.y = y; r.n++; rqAdd(G, "step");
  if (r.n % 2) camSound(ui.pid, "rpgFootstep0" + gRnd(10), 0.15);
  for (i = 0; i < r.M.length; i++) {
    m = r.M[i]; dx = x - m[0]; dy = y - m[1]; k = Math.max(Math.abs(dx), Math.abs(dy)); near = k <= 4;
    if (rqIsBoss(m[2]) || (r.n + i) % 4 === 0 || !near && Math.random() < 0.6) continue;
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
  if (k === 5) { V.view = "shop"; return; }
  r.op.push(i);
  if (k === 6) { V.view = "event"; V.ev = gRnd(RQ_EVENT.length); V.evs = ""; rqAdd(G, "ev"); camSound(ui.pid, "magicAccent2", 0.4); return; }
  if (k === 1) {
    rqCount(G, 1); rqAdd(G, "chest"); camSound(ui.pid, "chestOpen", 0.5);
    if (r.f > 2 && Math.random() < 0.1) { r.M.push([r.x, r.y, RQ_MIMIC, 0, 0]); return rqFight(ui, G, V, r.M.length - 1, 0); }
    n = Math.random();
    if (n < 0.62) { n = rqItem(G, r.f, true); rqSay(V, rqLoot(ui, G, n), RQ_RARE[n[2]]); }
    else if (n < 0.8) { n = 1 + gRnd(2) + (r.f >> 3); G.o += n; rqSay(V, t("Ore +", "強化石 +") + n, "#8fc4ff"); }
    else { n = [0, 1, 2, 5, 0, 1, 4][gRnd(r.f > 8 ? 7 : 4)]; rqSay(V, rqGive(ui, G, n)); }
  } else if (k === 3) { rqHealAll(G, 0.6); camSound(ui.pid, "waterBubble1", 0.5); rqSay(V, t("The spring heals you", "泉の水で回復した"), "#7be495"); }
  else rqBless(ui, G, V);
  rqSave(ui.pid);
}
function rqGive(ui, G, n) { G.it[n] = Math.min(9, G.it[n] + 1); return tagIcon(RQ_ITEMS[n][3]) + " " + ui.t(RQ_ITEMS[n][1], RQ_ITEMS[n][2]) + " +1"; }
function rqHealAll(G, k) { G.P.forEach(function (u) { var s = rqStat(u); u.h = Math.max(1, Math.min(s.H, u.h + Math.round(s.H * k))); if (k > 0) u.m = Math.min(s.M, u.m + Math.round(s.M * k)); }); }
function rqBless(ui, G, V) { var r = G.run, t = ui.t; r.b = 1 + gRnd(3); camSound(ui.pid, "magicAccent1", 0.5); rqSay(V, [t("Blessing: attack up", "祝福: 攻撃アップ"), t("Blessing: defence up", "祝福: 守りアップ"), t("Blessing: more XP and gold", "祝福: 経験と金アップ")][r.b - 1], "#ffd860"); }
function rqAnswer(ui, G, V, yes) {                             // the answer to something that happens
  var r = G.run, t = ui.t, i = V.ev, n, s = "", ok = Math.random() < 0.5, pay = 20 + r.f * 14;
  V.view = "field";
  if (!yes) return;
  if (i === 0) { rqHealAll(G, -0.3); n = 2 + (r.f >> 3); G.o += n; s = t("It hurts. Ore +", "痛い... 強化石 +") + n; }
  else if (i === 1) { if (G.it[0] < 1) s = t("You have no potion", "薬草を持っていない"); else { G.it[0]--; s = ok ? rqLoot(ui, G, rqItem(G, r.f, true)) : t("\"Thank you!\" +", "「ありがとう!」 +") + rqGold(G, pay * 2) + "G"; } }
  else if (i === 2) { if (ok) s = rqLoot(ui, G, rqItem(G, r.f + 2, true)); else { r.M.push([r.x, r.y, RQ_MIMIC, 0, 0]); return rqFight(ui, G, V, r.M.length - 1, 0); } }
  else if (i === 3) { if (G.g < pay) s = t("Not enough gold", "金が足りない"); else { G.g -= pay; return rqBless(ui, G, V); } }
  else if (i === 4) { if (G.o < 2) s = t("Not enough ore", "強化石が足りない"); else { G.o -= 2; n = rqItem(G, r.f + 2, true); n[2] = Math.max(3, n[2]); n[6] = Math.max(15, n[6]); if (n[5] === 6) n[6] = 6; s = rqLoot(ui, G, n); } }
  else if (i === 5) { r.M.push([r.x, r.y, RQ_AREA[rqLand(r.f)][5] + gRnd(4), 0, 1]); return rqFight(ui, G, V, r.M.length - 1, 1); }
  else if (i === 6) { rqHealAll(G, ok ? 1 : -0.35); s = ok ? t("Delicious! All healed", "おいしい! 全員が回復した") : t("Poison!", "毒だった!"); }
  else { n = Math.min(G.g, pay * 3); G.g += ok ? n : -n; s = (ok ? t("You win! +", "勝った! +") : t("You lose. -", "負けた... -")) + n + "G"; }
  rqSay(V, s, ok ? "#7be495" : "#ffd860"); rqSave(ui.pid);
}
function rqDown(ui, G, V) {                                    // the stairs
  var f = G.run.f, isNew = f > G.deep, k = (f - 1) >> 2, pid = ui.pid;
  camSound(pid, "rpgDoorOpen1", 0.5);
  rqCount(G, 2, f);
  if (isNew) { G.deep = f; gRankAdd(pid, RQ_RANK, f); }
  if (f % 4) { rqEnter(ui, G, f + 1); if (isNew && f === 2) rqTale(ui, G, "j2", "field"); return; }
  if (f <= RQ_TOP && G.paid.indexOf(k) < 0) { G.paid.push(k); PD(pid).coins = PD(pid).coins + RQ_COINS; statAdd(pid, "earned", RQ_COINS); ui.toast(ui.t("Boss defeated: +", "ボス討伐: +") + RQ_COINS + ui.t(" Coins", " コイン"), "#ffd860"); }
  V.view = "next"; V.newRel = -1;
  if (k < 10 && G.rel.indexOf(k) < 0) { G.rel.push(k); V.newRel = k; if (G.eq.length < 2) G.eq.push(k); }
  rqSave(pid);
  if (isNew && f <= RQ_TOP) rqTale(ui, G, "b" + k, "next");
}
function rqTale(ui, G, id, next) {
  var V = rqV(ui.pid), c = { j2: 2, b0: 3, b5: 4, b7: 5 }[id], u; V.view = "tale"; V.tale = id; V.next = next;
  if (c && !rqAll(G).some(function (q) { return q.c === c; })) { u = rqMember(c, Math.max(1, G.P[0].l)); u.e[0][1] = (G.run.f - 1) >> 1; if (c > 3) u.e[1] = [1, u.e[0][1], 1, 0, 0, 0, 8]; (G.P.length < 4 ? G.P : G.R).push(u); rqSync(G); rqSave(ui.pid); }
}
function rqTown(ui, G) { var V = rqV(ui.pid), n; G.run = null; V.B = null; V.view = "town"; V.offer = null; rqRest(G); n = rqGoals(ui, G); V.note = n ? ui.t("New title! See TITLES", "新しい称号! 「称号」を見よう") : ""; rqSave(ui.pid); }
// The arena: one battle after the other, every 5th is a boss. Nothing is lost there
function rqArena(ui, G, n) {
  var f = 1 + Math.floor(n * 1.5), k = n % 5 ? RQ_AREA[rqLand(f)][5] + gRnd(4) : RQ_AREA[rqLand(f)][6], V = rqV(ui.pid);
  G.run = { f: f, s: 1, x: 0, y: 0, M: [[0, 0, k, 0, n % 5 === 3 ? 1 : 0]], op: [], n: 0, b: 0, ar: n };
  rqFight(ui, G, V, 0, n % 2);
}

// ---- Battle ----------------------------------------------------------------------------------------------------
// B: E foes, S what helps or hurts each member (turns left), q who is still to act in this round, cur the member who may choose, t next action, an pictures of hits
function rqFoe(k, f, G, elite) {
  var K = RQ_FOES[k], boss = rqIsBoss(k), hard = G ? RQ_HARD[G.df][2] : 1, z = (27 + f * 18.7 + f * f * 0.93) * K[4] * (boss ? 15 + Math.min(20, f) * 0.45 : elite ? 3.2 : 1) * hard, br = Math.max(1, Number(K[9]) + (elite ? 2 : 0) - (G && rqRel(G, 6) ? 1 : 0));
  return { k: k, h: Math.round(z), H: Math.round(z), a: (9.6 + f * 10.8 + f * f * 0.09) * K[5] * (boss ? 1.14 : elite ? 1.25 : 1) * hard, d: (5 + f * 3.4 + f * f * 0.03) * K[6], s: (6 + f * 2.1) * K[7], w: Number(K[8]), br: br, BR: br, tr: K[10], boss: boss, el: elite ? 1 : 0, brk: 0, poi: 0, wk: G && rqRel(G, 1) ? 2 : 0, vd: 0, go: 0, seen: !!(G && G.bk[k] > 2) };
}
function rqFight(ui, G, V, i, first) {
  var r = G.run, m = r.M[i], E = [], one = rqIsBoss(m[2]) || m[2] === RQ_GOLD || m[2] === RQ_MIMIC, n = one || m[4] ? 1 : 1 + gRnd(Math.min(3, G.P.length)), k;
  for (k = 0; k < n; k++) E.push(rqFoe(k && !one ? rqMates(m[2]) + gRnd(4) : m[2], r.f, G, m[4]));
  V.path = null; V.view = "fight"; r.M.splice(i, 1);
  V.B = { E: E, S: G.P.map(rqClean), q: [], cur: -1, tg: 0, t: Date.now() + 900, first: first, m: m, boss: E[0].boss, turn: 0, fx: [], an: [], xp: 0, g: 0, o: 0, mode: "", msg: E[0].boss || m[4] ? rqFoeName(ui, E[0]) + ui.t("!", "が立ちはだかる!") : first ? ui.t("You strike first!", "先制攻撃!") : ui.t("Ambush!", "おそわれた!") };
  camSound(ui.pid, E[0].boss ? "ominousBellHit" : "sweep6", 0.5);
}
function rqClean() { return { a: 0, d: 0, s: 0, t: 0, poi: 0, df: 0, wk: 0 }; }
function rqFoeName(ui, e) { return (e.el ? ui.t("Fierce ", "ヌシ ") : "") + ui.t(RQ_FOES[e.k][0], RQ_FOES[e.k][1]); }
function rqAlive(L) { return L.filter(function (q) { return q.h > 0; }); }
function rqFx(B, side, i, text, color) { B.fx.push({ e: side, i: i, s: text, c: color, end: Date.now() + 850 }); if (B.fx.length > 4) B.fx.shift(); }
function rqAn(B, side, i, icon, color) { B.an = B.an.filter(function (q) { return q.e !== side || q.i !== i; }).slice(-3); B.an.push({ e: side, i: i, p: icon, c: color, at: Date.now() }); }      // a picture flashes over somebody
function rqRound(G, B) {                                       // who acts when: the fast ones first
  var L = [], i;
  B.turn++;
  for (i = 0; i < G.P.length; i++) if (G.P[i].h > 0) L.push([i, rqStat(G.P[i]).S * (B.S[i].s > 0 ? 1.5 : 1) * (rqRel(G, 8) ? 1.2 : 1) * (0.85 + Math.random() * 0.3) + (B.turn === 1 && B.first ? 9999 : 0)]);
  for (i = 0; i < B.E.length; i++) if (B.E[i].h > 0) L.push([10 + i, B.E[i].s * (0.85 + Math.random() * 0.3) + (B.turn === 1 && !B.first && !B.boss ? 9999 : 0)]);
  B.q = L.sort(function (a, b) { return b[1] - a[1]; }).map(function (q) { return q[0]; });
  if (B.turn > 1 && rqRel(G, 0)) G.P.forEach(function (u) { if (u.h > 0) { var H = rqStat(u).H; u.h = Math.min(H, u.h + Math.ceil(H * 0.04)); } });
}
function rqDmg(a, d, p) { return Math.max(1, Math.round(a * a / (a + d) * p * (0.9 + Math.random() * 0.2))); }
function rqLimit(G, u, n) { u.lm = Math.min(100, (u.lm || 0) + n * (rqRel(G, 9) ? 2 : 1)); }
function rqHitFoe(ui, G, B, i, j, p, el, x) {                    // member i hits foe j
  var u = G.P[i], s = rqStat(u), e = B.E[j], S = B.S[i], mg = RQ_CLASS[u.c].m && el, a = (mg ? s.G : s.A) * (S.a > 0 ? 1.35 : 1) * (S.wk > 0 ? 0.7 : 1) * (G.run.b === 1 ? 1.15 : 1), crit = Math.random() * 100 < s.C + (x.indexOf("c") >= 0 ? 45 : 0), weak = el && el === e.w, n;
  if (e.h <= 0) return 0;
  n = rqDmg(a, e.d * (e.vd > 0 ? 0.6 : 1) * (mg ? 0.7 : 1), p * (crit ? 1.6 : 1) * (weak ? 1.3 : 1) * (e.brk ? 1.7 : 1) * (rqRel(G, 4) ? 1.15 : 1) * (1 + Math.floor(rqKinds(G) / 5) * 0.01));
  e.h = Math.max(0, e.h - n); e.hit = Date.now() + 260;
  if (weak) e.seen = true;
  if ((weak || crit) && !e.brk && e.br > 0 && --e.br === 0 && e.h > 0) { e.brk = 1; e.go = 0; rqAdd(G, "brk"); B.msg = rqFoeName(ui, e) + ui.t(" is broken!", " の盾がくずれた!"); camSound(ui.pid, "glass1", 0.6); }
  if ((x.indexOf("p") >= 0 || rqRel(G, 5) && Math.random() < 0.25) && (!e.boss || Math.random() < 0.5)) e.poi = 3;
  if (x.indexOf("w") >= 0) e.wk = 3;
  if (x.indexOf("v") >= 0) e.vd = 3;
  if (s.L) u.h = Math.min(s.H, u.h + Math.ceil(n * s.L / 100));
  rqFx(B, 1, j, n + (crit ? "!" : ""), weak ? "#ffb35a" : crit ? "#ffd860" : "#ffffff");
  rqAn(B, 1, j, el ? RQ_FLASH[el][0] : u.e[0] ? rqLook(u.e[0]) : "fa-solid fa-swords", el ? RQ_FLASH[el][1] : null);
  if (e.h <= 0) rqDead(G, B, e);
  return n;
}
var RQ_FLASH = ["", ["Fireball", "#ff9a30"], ["Frost Shard", "#8fe0ff"], ["fa-solid fa-bolt", "#ffe050"], ["fa-solid fa-sun-bright", "#fff0a0"], ["Bouncy Bomb", "#c060ff"]];
function rqDead(G, B, e) { var f = G.run.f, k = e.boss ? 14 : e.k === RQ_GOLD ? 9 : e.k === RQ_MIMIC ? 3 : e.el ? 4 : 1; B.xp += Math.round((7 + f * 5.5 + f * f * 0.3) * k); B.g += Math.round((3 + f * 2.2) * (e.k === RQ_GOLD ? 12 : k) * (0.8 + Math.random() * 0.4)); rqCount(G, 0, e.k); rqAdd(G, "kill"); if (e.boss) rqAdd(G, "boss"); if (e.el) { rqAdd(G, "elite"); rqCount(G, 3); } G.bk[e.k] = (G.bk[e.k] || 0) + 1; }
function rqHurt(G, B, j, n) {
  var u = G.P[j]; n = Math.max(1, Math.round(n * (rqRel(G, 3) ? 0.88 : 1))); u.h = Math.max(0, u.h - n); rqFx(B, 0, j, "-" + n, "#ff8a80"); rqLimit(G, u, 12);
  if (u.h <= 0 && rqRel(G, 7) && !B.saved) { B.saved = 1; u.h = Math.round(rqStat(u).H * 0.5); rqAn(B, 0, j, "Molten Cog"); }
  if (u.h <= 0) { B.S[j] = rqClean(); u.lm = 0; }
}
function rqCure(G, B, j, n) { var u = G.P[j], s = rqStat(u); if (u.h <= 0) return; n = Math.min(s.H - u.h, Math.round(n)); u.h += n; if (B) { rqFx(B, 0, j, "+" + n, "#7be495"); B.S[j].poi = 0; } }
function rqSkill(u, n) { var z = RQ_CLASS[u.c].z; return n < 0 ? [1, z[0], z[1], 0, z[2], z[3], z[4], z[5]] : RQ_CLASS[u.c].s[n]; }      // -1 = the limit skill
// act: ["atk"], ["sk", n], ["it", n], ["df"], ["run"]; j = target (foe or member)
function rqAct(ui, G, B, i, act, j) {
  var u = G.P[i], S = B.S[i], who = rqName(ui, u), t = ui.t, k = act[0] === "sk" ? rqSkill(u, act[1]) : null, h, L, n, s = rqStat(u);
  B.cur = -1; B.mode = ""; B.t = Date.now() + (B.auto ? 480 : 620); B.who = [i, Date.now() + 500];
  if ((act[0] === "atk" || k && /a/i.test(k[4])) && (!B.E[j] || B.E[j].h <= 0)) for (j = 0; j < B.E.length && B.E[j].h <= 0; j++) { }
  if (act[0] === "atk") { B.msg = who + t(" attacks", " の攻撃"); camSound(ui.pid, "rpgKnifeSlice" + (1 + gRnd(2)), 0.4); rqLimit(G, u, 9); rqHitFoe(ui, G, B, i, j, 1, 0, ""); }
  else if (act[0] === "df") { S.df = 1; u.m = Math.min(s.M, u.m + Math.ceil(s.M * 0.06)); B.msg = who + t(" defends", " は身を守っている"); rqAn(B, 0, i, "fa-solid fa-shield", "#8fc4ff"); }
  else if (act[0] === "run") {
    if (G.run.ar || !B.boss && Math.random() < 0.6) { B.end = "run"; B.msg = t("You got away", "うまく逃げきった"); if (!G.run.ar) { G.run.M.push(B.m); n = rqMap(G.run.f, G.run.s).R.pop(); B.m[0] = n[0]; B.m[1] = n[1]; } }
    else B.msg = B.boss ? t("No way out!", "逃げられない!") : t("Could not run away", "逃げられなかった");
  } else if (act[0] === "it") {
    n = act[1]; G.it[n]--; B.msg = who + ": " + t(RQ_ITEMS[n][1], RQ_ITEMS[n][2]);
    if (n === 5) { camSound(ui.pid, "fireBurn", 0.5); B.E.forEach(function (e, q) { if (e.h <= 0) return; h = Math.round((30 + G.run.f * 26 + G.run.f * G.run.f * 0.8) * (0.9 + Math.random() * 0.2)); e.h = Math.max(0, e.h - h); rqFx(B, 1, q, h, "#ffb35a"); rqAn(B, 1, q, "Fireball"); if (e.h <= 0) rqDead(G, B, e); }); }
    else { rqUse(G, B, n, j); rqAn(B, 0, j, RQ_ITEMS[n][3]); camSound(ui.pid, "drink", 0.4); }
  } else {
    u.m -= k[3]; B.msg = who + ": " + t(k[1], k[2]) + (act[1] < 0 ? "!!" : "");
    if (act[1] < 0) { u.lm = 0; rqAdd(G, "lim"); camSound(ui.pid, "hauntedHorrorImpact", 0.4, 1.5); B.big = Date.now() + 800; B.cut = [i, t(k[1], k[2])]; B.t += 400; } else rqLimit(G, u, 7);
    if (k[4] === "a" || k[4] === "A") {
      camSound(ui.pid, ["rpgKnifeSlice1", "fireBurn", "glass2", "stunZap", "magicAccent2", "cryptWhoosh"][k[6]], 0.5);
      L = k[4] === "A" ? B.E.map(function (e, q) { return q; }) : [j];
      for (n = 0; n < L.length; n++) for (h = 0; h < (parseInt(k[7], 10) || 1); h++) rqHitFoe(ui, G, B, i, L[n], k[5], k[6], k[7]);
      if (k[7] === "s") { n = Math.round((4 + G.run.f * 3) * (0.5 + Math.random())); G.g += n; B.msg = who + t(" stole ", " は盗んだ ") + n + "G"; if (Math.random() < 0.15) { G.o++; B.msg += t(" + ore", " + 強化石"); } }
    } else {
      camSound(ui.pid, "magicAccent" + (1 + gRnd(4)), 0.4);
      if (k[4] === "h") { rqCure(G, B, j, s.G * k[5] + 12); rqAn(B, 0, j, "fa-solid fa-heart", "#7be495"); }
      else if (k[4] === "H" || k[4] === "M") G.P.forEach(function (q, z) { if (k[4] === "M" && q.h <= 0) q.h = 1; rqCure(G, B, z, k[4] === "M" ? rqStat(q).H * k[5] : s.G * k[5] + 10); rqAn(B, 0, z, "fa-solid fa-heart", "#7be495"); });
      else if (k[4] === "r") { if (G.P[j].h <= 0) { G.P[j].h = 1; rqCure(G, B, j, rqStat(G.P[j]).H * k[5]); rqAn(B, 0, j, "Lunite"); } }
      else k[7].split("").forEach(function (c) { if (c === "t") { S.t = 3; S.d = 3; } else B.S.forEach(function (q) { q[c] = 4; }); rqAn(B, 0, i, "fa-solid fa-angles-up", "#ffd860"); });
    }
  }
}
function rqUse(G, B, n, j) {
  var u = G.P[j], s = rqStat(u);
  if (n === 4) { if (u.h <= 0) u.h = 1; u.m = s.M; }
  if (n === 0 || n === 4) rqCure(G, B, j, n ? s.H : s.H * 0.4 + 30);
  else if (n === 1) { u.m = Math.min(s.M, u.m + Math.round(s.M * 0.5)); if (B) rqFx(B, 0, j, "MP+", "#8fc4ff"); } else if (n === 2 && u.h <= 0) u.h = Math.round(s.H * 0.5);
}
function rqFoeAct(ui, G, B, i) {
  var e = B.E[i], t = ui.t, nm = rqFoeName(ui, e), L = [], j, all, p = 1, d, s, mag = e.tr.indexOf("m") >= 0, has = function (c) { return e.tr.indexOf(c) >= 0; };
  B.t = Date.now() + (B.auto ? 520 : 760);
  if (e.poi > 0) { e.poi--; d = Math.max(1, Math.round(e.H * (e.boss ? 0.015 : 0.08))); e.h = Math.max(0, e.h - d); rqFx(B, 1, i, d, "#c79bff"); if (e.h <= 0) { rqDead(G, B, e); return; } }
  if (e.brk) { e.brk = 0; e.br = e.BR; if (has("c")) { e.w = 1 + gRnd(5); e.seen = false; } B.msg = nm + t(" gets up again", " は立ち直った"); return; }
  if (has("g") && Math.random() < 0.35) { e.h = 0; B.msg = nm + t(" ran away", " は逃げた"); return; }
  if (has("h") && e.h < e.H / 2 && Math.random() < 0.25) { d = Math.round(e.H * (e.boss ? 0.05 : 0.25)); e.h += d; rqFx(B, 1, i, "+" + d, "#7be495"); B.msg = nm + t(" heals itself", " は回復した"); return; }
  e.go2 = Date.now() + 300;
  if (e.boss) {
    e.n = (e.n || 0) + 1;
    if (e.go) { e.go = 0; p = 1.9; all = true; B.big = Date.now() + 500; B.cut = null; B.msg = nm + t(": ALL-OUT ATTACK", " の全力攻撃!"); camSound(ui.pid, "hauntedHorrorImpact", 0.6); }
    else if (e.n % 4 === 3) { e.go = 1; B.msg = nm + t(" gathers power! DEFEND!", " は力をためている! 防御!"); rqAn(B, 1, i, "fa-solid fa-warning", "#ff5a50"); camSound(ui.pid, "suspenseRiser", 0.5); return; }
    if (e.h < e.H * 0.4) p *= 1.18;
  }
  if (!all) { all = has("a") && Math.random() < 0.35; if (all) p *= 0.62; B.msg = nm + (all ? t(" hits everybody", " の全体攻撃") : mag ? t(" casts a spell", " の魔法") : t(" attacks", " の攻撃")); camSound(ui.pid, mag ? "magicAccent4" : "hit" + (1 + gRnd(3)), 0.4); }
  for (j = 0; j < G.P.length; j++) if (G.P[j].h > 0) L.push(j);
  if (!all) { j = B.S[0].t > 0 && G.P[0].h > 0 && Math.random() < 0.75 ? 0 : L[gRnd(L.length)]; L = [j]; }
  L.forEach(function (q) {
    var S = B.S[q]; s = rqStat(G.P[q]);
    d = rqDmg(e.a * (e.wk > 0 ? 0.65 : 1), (mag ? (s.D + s.G) * 0.5 : s.D) * (S.d > 0 ? 1.6 : 1) * (G.run.b === 2 ? 1.2 : 1), p) * (S.df ? 0.4 : 1);
    if (!all && G.P[q].c === 3 && Math.random() < 0.12) { rqFx(B, 0, q, t("miss", "回避"), "#c3c8d2"); return; }
    rqAn(B, 0, q, mag ? "Bouncy Bomb" : "fa-solid fa-paw", "#ff8a80");
    rqHurt(G, B, q, d);
    if (G.P[q].h > 0 && has("p") && Math.random() < 0.3) S.poi = 3;
    if (G.P[q].h > 0 && has("w") && Math.random() < 0.3) S.wk = 3;
  });
  if (e.wk > 0) e.wk--;
  if (e.vd > 0) e.vd--;
}
// AUTO: what a careful player would do -> [act, target]
function rqAuto(G, B, i) {
  var u = G.P[i], C = RQ_CLASS[u.c], S = C.s, s = rqStat(u), E = B.E, live = rqAlive(E), low = -1, lr = 1, dead = -1, hurt = 0, big = B.boss || live.some(function (e) { return e.el; }), j, k, best = null, top = 0, v, r, tg = -1, go = live.some(function (e) { return e.go; });
  G.P.forEach(function (q, z) { r = q.h / rqStat(q).H; if (q.h <= 0) dead = z; else { if (r < lr) { lr = r; low = z; } if (r < 0.65) hurt++; } });
  function can(kind) { for (var z = S.length - 1; z >= 0; z--) if (S[z][4] === kind && rqCan(u, S[z]) && S[z][3] <= u.m) return z; return -1; }
  for (j = 0; j < E.length; j++) if (E[j].h > 0 && (tg < 0 || E[j].h < E[tg].h)) tg = j;
  if (u.lm >= 100 && (C.z[2] === "M" ? dead >= 0 || hurt > 1 : big && !go)) return [["sk", -1], tg];
  if (dead >= 0) { if ((k = can("M")) >= 0 || (k = can("r")) >= 0) return [["sk", k], dead]; if (G.it[2] > 0) return [["it", 2], dead]; }
  if (hurt > 1 && (k = can("H")) >= 0) return [["sk", k], low];
  if (lr < (go ? 0.75 : 0.5) && (k = can("h")) >= 0) return [["sk", k], low];
  if (lr < 0.28 && G.it[0] > 0) return [["it", 0], low];
  if (go) return [["df"], 0];
  if (u.c && u.m < s.M * 0.12 && G.it[1] > 0 && B.boss) return [["it", 1], i];
  if (big) for (k = S.length - 1; k >= 0; k--) if (S[k][4] === "b" && rqCan(u, S[k]) && S[k][3] <= u.m && S[k][7].split("").every(function (c) { return B.S[i][c] <= 0; }) && u.m > s.M * 0.35) return [["sk", k], 0];
  for (k = -1; k < S.length; k++) for (j = 0; j < E.length; j++) {
    if (E[j].h <= 0) continue;
    if (k >= 0 && (!rqCan(u, S[k]) || S[k][3] > u.m || S[k][4] !== "a" && S[k][4] !== "A" || !big && u.m - S[k][3] < s.M * (u.c === 1 ? 0.5 : 0.25))) continue;
    v = k < 0 ? (C.m ? s.A / s.G : 1) : S[k][5] * (parseInt(S[k][7], 10) || 1) * (S[k][4] === "A" ? live.length * 0.9 : 1) * (E[j].w === S[k][6] ? 1.8 : 1);
    if (j === tg) v *= 1.15;
    if (k >= 0 && !big) v -= S[k][3] / s.M * 2.5;
    if (v > top) { top = v; best = [k < 0 ? ["atk"] : ["sk", k], j]; }
  }
  return best;
}
function rqBattle(ui, G, V, now) {                              // every tick while there is a battle
  var B = V.B, i, a, S;
  if (now < B.t || B.cur >= 0 && !B.auto) return;
  if (B.end) { V.B = null; if (G.run.ar) { rqArenaEnd(ui, G, V); return; } V.view = "field"; rqSave(ui.pid); return; }
  if (!rqAlive(G.P).length) return G.run.ar ? rqArenaEnd(ui, G, V) : rqLost(ui, G, V);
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
function rqArenaEnd(ui, G, V) { var n = G.run.ar - 1, isNew = n > G.ar; if (isNew) { G.ar = n; gRankAdd(ui.pid, RQ_RANK2, n); } V.arena = [n, isNew]; rqTown(ui, G); V.view = "arena"; }
function rqWon(ui, G, V, now) {
  var B = V.B, r = G.run, L = [], n = r.b === 3 ? 1.5 : 1, xp = Math.round(B.xp * n * (r.ar ? 0.6 : 1)), g = rqGold(G, B.g * n), it, k;
  L.push(["XP +" + xp + "   " + tagIcon("Gold Coin") + " +" + g + "G", "#7be495"]);
  if (xp) L = L.concat(rqXP(ui, G, xp));
  k = r.ar ? (r.ar % 5 ? 0 : 1) : B.boss ? 2 : B.m[2] === RQ_MIMIC || B.m[4] ? 1 : Math.random() < 0.24 ? 1 : 0;
  while (k-- > 0) { it = rqItem(G, r.f + (B.m[4] ? 2 : 0), B.boss || B.m[2] === RQ_MIMIC || B.m[4]); L.push([rqLoot(ui, G, it), RQ_RARE[it[2]]]); }
  if (B.boss || B.m[4] || Math.random() < 0.3 && !r.ar) { k = B.boss ? 3 + (r.f >> 2) : B.m[4] ? 2 + (r.f >> 3) : 1; G.o += k; L.push([ui.t("Ore +", "強化石 +") + k, "#8fc4ff"]); }
  G.P.forEach(function (u) { if (u.h <= 0) u.h = 1; else u.m = Math.min(rqStat(u).M, u.m + 1 + Math.round(rqStat(u).M * 0.04)); });
  if (r.ar) { rqHealAll(G, 0.3); r.ar++; }
  V.B = null; V.view = "won"; V.won = L; V.wonAt = now; V.auto = B.auto; camSound(ui.pid, L.length > 2 ? "levelup" : "harp_pling", 0.4); rqSave(ui.pid);
}
var RQ_RANK = { id: "rpg", app: "rpg", en: "Abyss Quest", jp: "アビスクエスト" }, RQ_RANK2 = { id: "rpg2", app: "rpg", en: "Abyss Quest arena", jp: "アビスクエスト 闘技場" };
