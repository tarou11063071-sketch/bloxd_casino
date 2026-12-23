// ============================================================================
// 04_dmon.js  -  BLOKEMON: collect, raise and battle 100 creatures (data and rules of one creature)
//   04_dmon_art.js the pictures   04_dmon_battle.js one turn of a battle   04_dmon_go.js the way through the game   04_dmon_ui.js screens
//   04_dmon_vs.js battles between two players   04_dmon_world.js areas, trainers, story
// ----------------------------------------------------------------------------
//   bmG(pid)   everything that is saved (BM_DB, the boxes in BM_DB_box): a area, b badges, m money, P party (6 at most), X boxes, dx seen / caught, it items,
//              tr [beaten trainers of every area], lg wins in the league, hf hall of fame, w l wins and losses against players, st starter
//   creature   { s species 0 - 99, l level, x XP, h HP, n nature, i 6 hidden values (0 - 31), m [4 moves], p [their PP], t status 0 - 4, z turns asleep }
//   bmV(pid)   what is on the screen (not saved): view, B (battle) ...
//   move       15 of every type (5 physical, 5 special, 5 status) = 150, then the attacks known from Pokemon (new ones go behind them). Saved by number, so never change the order: 0 - 79 are 8 of every type, 80 - 149 are 7 of every type
// ============================================================================
var BM_DB = "phone_blokemon_v1", BM_BOX = 90, BM_TOP = 100, BM_GYMS = 8;
// name, color of buttons, color of words
var BM_TYPES = [["Normal", "ノーマル", "#6e6a5e", "#dcd6c4"], ["Grass", "くさ", "#2f7d32", "#8cf07a"], ["Fire", "ほのお", "#b8401a", "#ffa066"], ["Water", "みず", "#1f5fb8", "#86c4ff"], ["Electric", "でんき", "#8f6a00", "#ffe25a"], ["Rock", "いわ", "#74582e", "#e0be84"], ["Flying", "ひこう", "#4a5fa8", "#b8ccff"], ["Poison", "どく", "#7a3090", "#e29aff"], ["Psychic", "エスパー", "#a82a68", "#ff9ac8"], ["Dragon", "ドラゴン", "#4336a8", "#b4a4ff"]];
// attacking type (row) against defending type: 0 = nothing, 5 = half, 1 = normal, 2 = double
var BM_CHART = ["1111151111", "1552125515", "1255151115", "1525121115", "1512502115", "1521252111", "1211551111", "1211151511", "1111111251", "1111151122"];
var BM_STATUS = [null, ["PSN", "どく", "#8a3aa8"], ["PAR", "まひ", "#a88400"], ["BRN", "やけど", "#c04418"], ["SLP", "ねむり", "#55607a"]];
var BM_STATS = [["HP", "HP"], ["Attack", "攻撃"], ["Defense", "防御"], ["Sp. Atk", "特攻"], ["Sp. Def", "特防"], ["Speed", "素早さ"]], BM_SHORT = [["HP", "HP"], ["ATK", "攻撃"], ["DEF", "防御"], ["S.ATK", "特攻"], ["S.DEF", "特防"], ["SPD", "素早さ"]];
// nature: name, stat x 1.1, stat x 0.9 (0 = none)
var BM_NATURES = [["Serious", "まじめ", 0, 0], ["Adamant", "いじっぱり", 1, 3], ["Jolly", "ようき", 5, 3], ["Modest", "ひかえめ", 3, 1], ["Timid", "おくびょう", 5, 1], ["Bold", "ずぶとい", 2, 1], ["Impish", "わんぱく", 2, 3], ["Calm", "おだやか", 4, 1], ["Careful", "しんちょう", 4, 3], ["Brave", "ゆうかん", 1, 5], ["Quiet", "れいせい", 3, 5], ["Relaxed", "のんき", 2, 5], ["Sassy", "なまいき", 4, 5]];
// name | kind p = physical s = special x = no damage | power | hits of 100 | PP | effect | level it is learned from
//   P Z B S + chance: poison, paralysis, burn, sleep    u / d + stat (a d c e s) + steps: own stats up / stats of the other down, ":" chance
//   q acts first   c many critical hits   f + chance: the other flinches   r + part: hurts itself   k + part: takes HP   h + part: heals   m 2 - 5 hits
var BM_MOVES = ("Bump|ぶつかる|p|40|100|35||1;Dash Strike|とつげき|p|40|100|30|q|8;Chomp|がぶりつき|p|60|100|25|f30|14;Rampage|あばれだい|p|90|90|15|r25|26;Mega Crash|メガクラッシュ|p|130|85|5|r33|44;Growl|おどかす|x|0|100|40|da1|1;Power Up|パワーアップ|x|0|0|20|ua2|22;Rest Up|ひとやすみ|x|0|0|10|h50|30;" +
  "Leaf Cut|はっぱカット|p|45|100|25||1;Seed Shot|タネショット|p|25|100|25|m|9;Life Sap|いのちすい|s|50|100|20|k50|15;Vine Storm|ツルあらし|p|70|95|15||20;Leaf Saber|リーフセイバー|p|95|95|12|c|34;Sun Cannon|ソーラーほう|s|120|85|6||44;Sleep Dust|ねむりかふん|x|0|75|15|S100|17;Sunbathe|ひなたぼっこ|x|0|0|10|h50|28;" +
  "Small Flame|ちびほのお|s|45|100|25|B10|1;Flame Claw|ほのおのツメ|p|55|95|20|B10|10;Flame Dash|かえんダッシュ|p|70|100|20|B10|18;Fire Bomb|ばくえんだん|s|85|95|15|B15|27;Hell Dive|れんごくダイブ|p|115|90|8|r25|40;Volcano|ボルケーノ|s|120|85|6|B20|45;Hot Smoke|あつあつけむり|x|0|85|15|B100|20;Burning Soul|もえるたましい|x|0|0|20|ua1c1|24;" +
  "Water Ball|みずだま|s|45|100|25||1;Splash Hit|みずタックル|p|55|100|20||10;Bubble Burst|あわバースト|s|65|100|20|ds1:30|17;Aqua Fang|アクアファング|p|80|95|15|f15|26;Tidal Wave|おおつなみ|s|95|95|12||34;Ocean Cannon|オーシャンほう|s|120|85|6||45;Quick Stream|はやせアタック|p|40|100|25|q|14;Water Veil|みずのころも|x|0|0|20|ud1e1|21;" +
  "Zap|ビリビリ|s|45|100|25|Z10|1;Volt Punch|でんげきパンチ|p|60|100|20|Z10|12;Spark Run|スパークラン|p|45|100|25|q|16;Lightning|いなずま|s|85|100|15|Z10|27;Volt Dive|ボルトダイブ|p|110|90|8|r25|38;Thunderfall|かみなりおとし|s|120|80|6|Z30|45;Stun Wave|しびれでんぱ|x|0|90|20|Z100|18;Charge|じゅうでん|x|0|0|20|uc2|24;" +
  "Pebble Toss|いしころなげ|p|45|95|25||1;Rock Punch|いわパンチ|p|60|100|20||12;Crystal Ray|クリスタルレイ|s|75|100|15||20;Rockfall|らくせき|p|80|90|15|f20|26;Earth Break|だいちくだき|p|100|95|10||36;Gaia Hammer|ガイアハンマー|p|125|80|6||46;Stone Guard|いしのまもり|x|0|0|20|ud2|10;Sand Cloud|すなけむり|x|0|100|20|ds1|14;" +
  "Peck|くちばし|p|40|100|30||1;Wind Blade|かぜのやいば|s|55|100|20|c|12;Falcon Jab|はやぶさづき|p|45|100|25|q|16;Wing Slash|つばさぎり|p|75|95|20||24;Tornado|たつまき|s|95|90|10||34;Sky Dive|てんくうダイブ|p|120|85|6||45;Ride the Wind|かぜにのる|x|0|0|20|us2|20;Preen|はねづくろい|x|0|0|10|h50|30;" +
  "Venom Thorn|どくトゲ|p|40|100|30|P25|1;Acid Spray|さんのしぶき|s|50|100|25|de1:20|10;Toxic Claw|どくのツメ|p|70|100|20|P20|20;Sludge Ball|ヘドロだま|s|90|100|10|P30|33;Deadly Fang|もうどくのキバ|p|95|95|10|P30|36;Toxic Storm|どくのあらし|s|120|80|6|P30|46;Poison Mist|どくのきり|x|0|90|25|P100|12;Corrode|ようかいえき|x|0|100|20|dd2|23;" +
  "Tele Pulse|テレパルス|s|50|100|25||1;Dream Bite|ゆめかじり|s|60|100|15|k50|16;Mind Blade|こころのやいば|p|75|100|15|c|22;Psycho Blast|サイコブラスト|s|85|100|12|de1:10|28;Star Fall|ほしくずおとし|p|100|95|8||38;Warp Ray|じげんこうせん|s|115|90|6||43;Lullaby|ねむりのうた|x|0|65|15|S100|14;Clear Mind|めいそう|x|0|0|20|uc1e1|20;" +
  "Dragon Puff|りゅうのいき|s|50|100|20|Z10|1;Tail Swing|りゅうのしっぽ|p|60|95|20||12;Scale Storm|ウロコのあらし|p|25|95|20|m|18;Dragon Flare|ドラゴンフレア|s|85|100|12||29;Dragon Sword|りゅうのつるぎ|p|90|100|12|c|34;Dragon Star|りゅうせいほう|s|130|85|5||48;Dragon Prayer|りゅうのいのり|x|0|0|20|ua1s1|30;Dragon Glare|りゅうのにらみ|x|0|100|20|da2|15").split(";").concat((
  // 7 more of every type: with them each type has 5 physical, 5 special and 5 status moves
  "Echo Voice|こだまボイス|s|45|100|25||6;Star Sparkle|きらきらビーム|s|60|100|20|ds1:20|15;Sonic Howl|とおぼえビーム|s|75|100|15|f15|24;Triple Light|さんしょくこう|s|90|95|12||35;Final Burst|さいごのひかり|s|130|90|5|oc2|46;Guard Stance|まもりのかまえ|x|0|0|10|g|18;Deep Sleep|ぐっすりねる|x|0|0|5|z|34;" +
  "Thorn Whip|いばらのムチ|p|60|100|20|dd1:20|13;Pollen Ball|かふんだま|s|45|100|25|de1:20|7;Petal Wind|はなびらかぜ|s|75|95|15|c|25;Forest Light|もりのひかり|s|95|95|10||36;Sap Sprout|すいとりのめ|x|0|90|10|l|11;Bark Armor|きのよろい|x|0|0|20|ud1e1|22;Itchy Pollen|むずむずかふん|x|0|85|20|Z100|30;" +
  "Spark Kick|ひばなキック|p|45|100|25|q|14;Scorch Fang|しゃくねつキバ|p|90|95|12|B20|33;Heat Ray|ねっせんビーム|s|65|100|20|B10|20;Inferno Burst|だいかえんほう|s|130|90|5|oc2|47;Kindle|たきつける|x|0|0|20|uc2|12;Heat Haze|かげろう|x|0|0|20|us2|28;Warm Light|いやしのほのお|x|0|0|10|w30|36;" +
  "Torrent Kick|みずキック|p|70|95|20|ds1:20|20;Whale Press|クジラプレス|p|115|85|8||42;Cold Rain|つめたいあめ|s|80|100|15|ds1:20|24;Soak|ずぶぬれ|x|0|100|20|ds2|8;Pure Water|きよめのみず|x|0|0|15|w30|16;Deep Calm|しんかいのうた|x|0|0|20|uc1e1|28;Water Wall|みずのかべ|x|0|0|10|g|33;" +
  "Volt Fang|でんこうのキバ|p|80|95|15|Z10|25;Storm Hammer|らいめいづち|p|100|90|10|Z10|34;Static Ball|せいでんきだま|s|65|100|20|Z20|17;Overload|オーバーロード|s|130|90|5|oc2|48;Bright Flash|まばゆいひかり|x|0|100|20|dc1e1|10;Magnet Wall|じりょくのかべ|x|0|0|20|ud1e1|21;Light Speed|いなずまあし|x|0|0|20|us2|29;" +
  "Sand Shot|すなつぶて|s|45|95|25|ds1:20|8;Gem Flash|ほうせきこう|s|60|100|20|de1:20|15;Crystal Storm|すいしょうらん|s|95|95|10||34;Meteor Light|いんせきこう|s|120|85|6||46;Polish|つるつるみがき|x|0|0|20|us2|18;Rock Fort|いわのとりで|x|0|0|10|g|26;Earth Gift|だいちのめぐみ|x|0|0|10|h50|32;" +
  "Talon Rush|かぎづめらんぶ|p|95|95|12|c|33;Air Ball|くうきだま|s|45|100|25||7;Storm Wing|あらしのつばさ|s|75|95|15|f20|22;Sky Cannon|てんくうほう|s|120|85|6||46;Shrill Cry|かんだかいこえ|x|0|100|20|da1d1|10;Fair Wind|おいかぜのまい|x|0|0|20|uc1s1|27;Blow Away|ふきはらい|x|0|0|15|n|36;" +
  "Tail Needle|しっぽのはり|p|25|95|20|m|15;Venom Press|もうどくプレス|p|115|85|8|P20|44;Bog Beam|ぬまのこうせん|s|75|100|15|ds1:20|23;Venom Burst|ベノムバースト|s|65|100|15|y|27;Slime Coat|ぬめぬめのまく|x|0|0|20|ud2|17;Sweet Venom|あまいどく|x|0|100|20|de2|30;Old Skin|ぬけがら|x|0|0|10|w30|35;" +
  "Mind Punch|ねんりきパンチ|p|60|100|20|f10|12;Moon Kick|つきのキック|p|85|95|15|dd1:20|30;Comet Crash|すいせいおとし|p|120|85|6||46;Bad Dream|わるいゆめ|s|65|100|15|y|24;Mirror Wall|かがみのかべ|x|0|0|10|g|19;Clean Slate|まっさらにする|x|0|0|15|n|27;Puzzling Eyes|まどわすひとみ|x|0|100|20|da2|33;" +
  "Dragon Dash|りゅうのとっしん|p|45|100|20|q|20;Dragon Crush|りゅうおうげき|p|130|85|5|r33|47;Dragon Ray|りゅうこうせん|s|65|100|20||15;Dragon Howl|りゅうのさけび|s|100|90|10|da1:20|38;Scale Armor|ウロコのよろい|x|0|0|20|ud1e1|17;Dragon Will|りゅうのこころ|x|0|0|20|uc2|25;Dragon Blood|りゅうのち|x|0|0|10|w40|41").split(";")).concat((
  // The moves known from Pokemon (machines only, not learned by level): 177 attacks, then status moves of the types Normal and Psychic. The last number is the type
  "Tackle|たいあたり|p|40|100|35||1|0;Pound|はたく|p|40|100|35||1|0;Scratch|ひっかく|p|40|100|35||1|0;Quick Attack|でんこうせっか|p|40|100|30|q|5|0;Double Slap|おうふくビンタ|p|15|85|10|m|6|0;Fury Attack|みだれづき|p|15|85|20|m|7|0;Cut|いあいぎり|p|50|95|30||8|0;Sonic Boom|ソニックブーム|s|1|90|20|j20|8|0;Fury Swipes|みだれひっかき|p|18|80|15|m|9|0;Rapid Spin|こうそくスピン|p|50|100|40|us1|10|0;Swift|スピードスター|s|60|0|20||12|0;Horn Attack|つのでつく|p|65|100|25||12|0;" +
  "Stomp|ふみつけ|p|65|100|20|f30|14|0;Round|りんしょう|s|60|100|15||15|0;Headbutt|ずつき|p|70|100|15|f30|16|0;Slam|たたきつける|p|80|75|20||18|0;Double Hit|ダブルアタック|p|35|90|10|t2|18|0;Slash|きりさく|p|70|100|20|c|20|0;Mega Punch|メガトンパンチ|p|80|85|20||20|0;Strength|かいりき|p|80|100|15||22|0;Flail|じたばた|p|1|100|15|i|22|0;Take Down|とっしん|p|90|85|20|r25|24|0;Razor Wind|かまいたち|s|80|100|10|a|24|0;Super Fang|いかりのまえば|p|1|90|10|v|25|0;" +
  "Crush Claw|ブレイククロー|p|75|95|10|dd1:50|25|0;Self-Destruct|じばく|p|200|100|5|e|26|0;Body Slam|のしかかり|p|85|100|15|Z30|28|0;Tri Attack|トライアタック|s|80|100|10|Z20|30|0;Rock Climb|ロッククライム|p|90|85|20||30|0;Relic Song|いにしえのうた|s|75|100|10|S10|30|0;Egg Bomb|タマゴばくだん|p|100|75|10||32|0;Hyper Voice|ハイパーボイス|s|90|100|10||34|0;Thrash|あばれる|p|120|100|10|oa1|36|0;Mega Kick|メガトンキック|p|120|75|5||36|0;Skull Bash|ロケットずつき|p|130|100|10|a|38|0;Double-Edge|すてみタックル|p|120|100|15|r33|40|0;" +
  "Hyper Drill|ハイパードリル|p|100|100|5||40|0;Extreme Speed|しんそく|p|80|100|5|q|42|0;Head Charge|アフロブレイク|p|120|100|15|r25|42|0;Judgment|さばきのつぶて|s|100|100|10||44|0;Explosion|だいばくはつ|p|250|100|5|e|45|0;Hyper Beam|はかいこうせん|s|150|90|5|b|48|0;Giga Impact|ギガインパクト|p|150|90|5|b|48|0;Boomburst|ばくおんぱ|s|140|100|10||50|0;Confusion|ねんりき|s|50|100|25||5|8;Psybeam|サイケこうせん|s|65|100|20||14|8;Heart Stamp|ハートスタンプ|p|60|100|25|f30|16|8;Psycho Cut|サイコカッター|p|70|100|20|c|22|8;" +
  "Twin Beam|ツインビーム|s|40|100|10|t2|24|8;Psychic Noise|サイコノイズ|s|75|100|10||24|8;Zen Headbutt|しねんのずつき|p|80|90|15|f20|26|8;Extrasensory|じんつうりき|s|80|100|20|f10|26|8;Mystical Power|しんぴのちから|s|70|90|10|uc1|26|8;Psyshield Bash|バリアーラッシュ|p|70|90|10|ud1|28|8;Hyperspace Hole|いじげんホール|s|80|0|5||28|8;Expanding Force|ワイドフォース|s|80|100|10||29|8;Psychic|サイコキネシス|s|90|100|10|de1:10|30|8;Psyshock|サイコショック|s|80|100|10||30|8;Psychic Fangs|サイコファング|p|85|100|10||32|8;Esper Wing|オーラウイング|s|80|100|10|us1|34|8;" +
  "Lumina Crash|ルミナコリジョン|s|80|100|10|de2|36|8;Luster Purge|ラスターパージ|s|95|100|5|de1:50|38|8;Mist Ball|ミストボール|s|95|100|5|dc1:50|38|8;Photon Geyser|フォトンゲイザー|s|100|100|5||42|8;Psystrike|サイコブレイク|s|100|100|10||44|8;Psycho Boost|サイコブースト|s|140|90|5|oc2|48|8;Prismatic Laser|プリズムレーザー|s|160|100|10|b|50|8;Vine Whip|つるのムチ|p|45|100|25||3|1;Razor Leaf|はっぱカッター|p|55|95|25|c|10|1;Mega Drain|メガドレイン|s|40|100|15|k50|12|1;Bullet Seed|タネマシンガン|p|25|100|30|m|13|1;Magical Leaf|マジカルリーフ|s|60|0|20||16|1;" +
  "Seed Bomb|タネばくだん|p|80|100|15||26|1;Giga Drain|ギガドレイン|s|75|100|10|k50|28|1;Horn Leech|ウッドホーン|p|75|100|10|k50|30|1;Energy Ball|エナジーボール|s|90|100|10|de1:10|32|1;Petal Blizzard|はなふぶき|p|90|100|15||34|1;Solar Beam|ソーラービーム|s|120|100|10|a|38|1;Petal Dance|はなびらのまい|s|120|100|10|oc1|40|1;Wood Hammer|ウッドハンマー|p|120|100|15|r33|44|1;Power Whip|パワーウィップ|p|120|85|10||45|1;Leaf Storm|リーフストーム|s|130|90|5|oc2|46|1;Frenzy Plant|ハードプラント|s|150|90|5|b|50|1;Ember|ひのこ|s|40|100|25|B10|2|2").split(";"), (
  "Flame Charge|ニトロチャージ|p|50|100|20|us1|14|2;Flame Wheel|かえんぐるま|p|60|100|25|B10|15|2;Fire Fang|ほのおのキバ|p|65|95|15|B10|18|2;Fire Punch|ほのおのパンチ|p|75|100|15|B10|24|2;Lava Plume|ふんえん|s|80|100|15|B30|28|2;Flamethrower|かえんほうしゃ|s|90|100|15|B10|32|2;Heat Wave|ねっぷう|s|95|90|10|B10|36|2;Fire Blast|だいもんじ|s|110|85|5|B10|42|2;Sacred Fire|せいなるほのお|p|100|95|5|B50|43|2;Flare Blitz|フレアドライブ|p|120|100|15|r33|44|2;Overheat|オーバーヒート|s|130|90|5|oc2|47|2;Eruption|ふんか|s|150|100|5|H|48|2;" +
  "Blast Burn|ブラストバーン|s|150|90|5|b|50|2;Blue Flare|あおいほのお|s|130|85|5|B20|50|2;Water Gun|みずでっぽう|s|40|100|25||3|3;Aqua Jet|アクアジェット|p|40|100|20|q|10|3;Water Pulse|みずのはどう|s|60|100|20||12|3;Bubble Beam|バブルこうせん|s|65|100|20|ds1:10|16|3;Dive|ダイビング|p|80|100|10|A|26|3;Waterfall|たきのぼり|p|80|100|15|f20|27|3;Scald|ねっとう|s|80|100|15|B30|28|3;Liquidation|アクアブレイク|p|85|100|10|dd1:20|30|3;Surf|なみのり|s|90|100|15||32|3;Aqua Tail|アクアテール|p|90|90|10||32|3;" +
  "Crabhammer|クラブハンマー|p|100|90|10|c|40|3;Hydro Pump|ハイドロポンプ|s|110|80|5||42|3;Origin Pulse|こんげんのはどう|s|110|85|10||46|3;Water Spout|しおふき|s|150|100|5|H|48|3;Hydro Cannon|ハイドロカノン|s|150|90|5|b|50|3;Thunder Shock|でんきショック|s|40|100|30|Z10|2|4;Charge Beam|チャージビーム|s|50|90|10|uc1:70|13|4;Electroweb|エレキネット|s|55|95|15|ds1|14|4;Shock Wave|でんげきは|s|60|0|20||16|4;Spark|スパーク|p|65|100|20|Z30|18|4;Thunder Fang|かみなりのキバ|p|65|95|15|Z10|18|4;Thunder Punch|かみなりパンチ|p|75|100|15|Z10|24|4;" +
  "Discharge|ほうでん|s|80|100|15|Z30|28|4;Thunderbolt|10まんボルト|s|90|100|15|Z10|32|4;Wild Charge|ワイルドボルト|p|90|100|15|r25|34|4;Thunder|かみなり|s|110|70|10|Z30|42|4;Zap Cannon|でんじほう|s|120|50|5|Z100|44|4;Volt Tackle|ボルテッカー|p|120|100|15|r33|45|4;Bolt Strike|らいげき|p|130|85|5|Z20|50|4;Rock Throw|いわおとし|p|50|90|15||6|5;Accelerock|アクセルロック|p|40|100|20|q|12|5;Rock Tomb|がんせきふうじ|p|60|95|15|ds1|14|5;Rock Blast|ロックブラスト|p|25|90|10|m|16|5;Rock Slide|いわなだれ|p|75|90|10|f30|25|5;" +
  "Power Gem|パワージェム|s|80|100|20||28|5;Stone Edge|ストーンエッジ|p|100|80|5|c|40|5;Meteor Beam|メテオビーム|s|120|90|10|a|42|5;Diamond Storm|ダイヤストーム|p|100|95|5|ud2:50|44|5;Head Smash|もろはのずつき|p|150|80|5|r50|48|5;Rock Wrecker|がんせきほう|p|150|90|5|b|50|5;Beak Poke|つつく|p|35|100|35||1|6;Gust|かぜおこし|s|40|100|35||3|6;Wing Attack|つばさでうつ|p|60|100|35||14|6;Air Cutter|エアカッター|s|60|95|25|c|16|6;Aerial Ace|つばめがえし|p|60|0|20||18|6;Air Slash|エアスラッシュ|s|75|95|15|f30|26|6;" +
  "Drill Peck|ドリルくちばし|p|80|100|20||26|6;Dual Wingbeat|ダブルウイング|p|40|90|10|t2|28|6;Fly|そらをとぶ|p|90|95|15|A|30|6;Oblivion Wing|デスウイング|s|80|100|10|k75|40|6;Hurricane|ぼうふう|s|110|70|10||42|6;Brave Bird|ブレイブバード|p|120|100|15|r33|44|6;Aeroblast|エアロブラスト|s|100|95|5|c|46|6;Sky Attack|ゴッドバード|p|140|90|5|a|46|6;Poison Sting|どくばり|p|15|100|35|P30|1|7;Smog|スモッグ|s|30|70|20|P40|5|7;Acid Bomb|アシッドボム|s|40|100|20|de2|12|7;Poison Fang|どくどくのキバ|p|50|100|15|P50|16|7;" +
  "Sludge|ヘドロこうげき|s|65|100|20|P30|18|7;Venoshock|ベノムショック|s|65|100|10|y|22|7;Cross Poison|クロスポイズン|p|70|100|20|c|24|7;Poison Jab|どくづき|p|80|100|20|P30|28|7;Sludge Bomb|ヘドロばくだん|s|90|100|10|P30|33|7;Sludge Wave|ヘドロウェーブ|s|95|100|10|P10|36|7;Gunk Shot|ダストシュート|p|120|80|5|P30|44|7;Belch|ゲップ|s|120|90|10||45|7;Dragon Rage|りゅうのいかり|s|1|100|10|j40|10|9;Dragon Breath|りゅうのいぶき|s|60|100|20|Z30|16|9;Dragon Tail|ドラゴンテール|p|60|90|10||18|9;Dual Chop|ダブルチョップ|p|40|90|15|t2|22|9").split(";"), (
  "Dragon Claw|ドラゴンクロー|p|80|100|15||26|9;Dragon Pulse|りゅうのはどう|s|85|100|10||30|9;Dragon Darts|ドラゴンアロー|p|50|100|10|t2|34|9;Dragon Rush|ドラゴンダイブ|p|100|75|10|f20|38|9;Clang Scales|スケイルノイズ|s|110|100|5|od1|42|9;Outrage|げきりん|p|120|100|10|oa1|44|9;Spacial Rend|あくうせつだん|s|100|95|5|c|44|9;Draco Meteor|りゅうせいぐん|s|130|90|5|oc2|48|9;Roar of Time|ときのほうこう|s|150|90|5|b|50|9;Growl Cry|なきごえ|x|0|100|40|da1|1|0;Tail Whip|しっぽをふる|x|0|100|30|dd1|1|0;Leer|にらみつける|x|0|100|30|dd1|1|0;" +
  "Harden|かたくなる|x|0|0|30|ud1|1|0;Howl|とおぼえ|x|0|0|40|ua1|5|0;Growth|せいちょう|x|0|0|20|ua1c1|8|0;Confide|ないしょばなし|x|0|0|20|dc1|10|0;Protect|まもる|x|0|0|10|g|10|0;Sing|うたう|x|0|55|15|S100|10|0;Scary Face|こわいかお|x|0|100|10|ds2|12|0;Work Up|ふるいたてる|x|0|0|30|ua1c1|14|0;Noble Roar|おたけび|x|0|100|30|da1c1|14|0;Screech|いやなおと|x|0|85|40|dd2|15|0;Glare|へびにらみ|x|0|100|30|Z100|16|0;Tickle|くすぐる|x|0|100|20|da1d1|18|0;" +
  "Sweet Kiss|てんしのキッス|x|0|60|10|S100|18|0;Charm|あまえる|x|0|100|20|da2|18|0;Lovely Kiss|あくまのキッス|x|0|75|10|S100|20|0;Swords Dance|つるぎのまい|x|0|0|20|ua2|20|0;Captivate|ゆうわく|x|0|100|20|dc2|22|0;Slack Off|なまける|x|0|0|5|h50|22|0;Milk Drink|ミルクのみ|x|0|0|5|h50|24|0;Morning Sun|あさのひざし|x|0|0|5|h50|24|0;Recover|じこさいせい|x|0|0|5|h50|25|0;Safeguard|しんぴのまもり|x|0|0|25|N|25|0;Refresh|リフレッシュ|x|0|0|20|w0|26|0;Substitute|みがわり|x|0|0|10|s|28|0;" +
  "Soft-Boiled|タマゴうみ|x|0|0|5|h50|28|0;Metronome|ゆびをふる|x|0|0|10|M|30|0;Belly Drum|はらだいこ|x|0|0|10|D|34|0;Shell Smash|からをやぶる|x|0|0|15|ua2c2s2/d1e1|38|0;Meditate|ヨガのポーズ|x|0|0|40|ua1|4|8;Hypnosis|さいみんじゅつ|x|0|60|20|S100|12|8;Barrier|バリアー|x|0|0|20|ud2|14|8;Agility|こうそくいどう|x|0|0|30|us2|16|8;Reflect|リフレクター|x|0|0|20|R|18|8;Light Screen|ひかりのかべ|x|0|0|30|L|18|8;Amnesia|ドわすれ|x|0|0|20|ue2|18|8;Rest|ねむる|x|0|0|5|z|20|8;" +
  "Cosmic Power|コスモパワー|x|0|0|20|ud1e1|22|8;Psych Up|じこあんじ|x|0|0|10|C|24|8;Power Swap|パワースワップ|x|0|0|10|X13|28|8;Guard Swap|ガードスワップ|x|0|0|10|X24|28|8;Trick Room|トリックルーム|x|0|0|5|T|30|8;Heart Swap|ハートスワップ|x|0|0|10|X12345|34|8;Lunar Prayer|みかづきのいのり|x|0|0|5|w25|36|8;" +
  "Struggle|わるあがき|p|50|0|1|r25|999|0").split(";")).map(function (q, i) { q = q.split("|"); return { id: i, n: [q[0], q[1]], ty: q[8] ? +q[8] : i < 80 ? i >> 3 : Math.floor((i - 80) / 7), k: q[2], pow: +q[3], acc: +q[4], pp: +q[5], fx: q[6], lv: +q[7] }; });
var BM_STRUGGLE = BM_MOVES.length - 1;
// name | types | types of the machines it can use too | HP attack defense sp.atk sp.def speed | level of its evolution into the next one, 0 = none | how easy to catch (255 = very) | text
// abilities: name | code | what it does. BM_HAS: the two abilities a species can have (the player chooses one)
var BM_ABI = ("Overgrow|しんりょく|t1|Low HP: Grass moves x1.5|HPが 1/3以下で くさ技 1.5倍;" +
  "Blaze|もうか|t2|Low HP: Fire moves x1.5|HPが 1/3以下で ほのお技 1.5倍;" +
  "Torrent|げきりゅう|t3|Low HP: Water moves x1.5|HPが 1/3以下で みず技 1.5倍;" +
  "Intimidate|いかく|I|Lowers the foe's Attack at the start|登場すると 相手の攻撃を 下げる;" +
  "Sturdy|がんじょう|S|Survives any hit from full HP|HP満タンなら 一撃で たおれない;" +
  "Static|せいでんき|cZ|Physical hits may paralyze the attacker|物理技を 受けると 相手が まひ;" +
  "Flame Body|ほのおのからだ|cB|Physical hits may burn the attacker|物理技を 受けると 相手が やけど;" +
  "Poison Point|どくのトゲ|cP|Physical hits may poison the attacker|物理技を 受けると 相手が どく;" +
  "Rough Skin|さめはだ|cr|Physical hits hurt the attacker|物理技を 受けると 相手に 1/8;" +
  "Huge Power|ちからもち|H|Attack x1.5|攻撃が 1.5倍;" +
  "Speed Boost|かそく|v|Gets faster every turn|毎ターン 素早さが 上がる;" +
  "Regenerator|さいせいりょく|R|Going back heals 1/3 HP|引っこむと HPを 1/3 回復;" +
  "Natural Cure|しぜんかいふく|N|Going back cures its status|引っこむと 状態異常が 治る;" +
  "Flash Fire|もらいび|a2|Fire does nothing, Sp. Atk rises|ほのおを 受けず 特攻が 上がる;" +
  "Water Absorb|ちょすい|a3|Water heals it|みず技で HPを 回復する;" +
  "Volt Absorb|ちくでん|a4|Electricity heals it|でんき技で HPを 回復する;" +
  "Sap Sipper|そうしょく|a1|Grass does nothing, Attack rises|くさを 受けず 攻撃が 上がる;" +
  "Thick Fat|あついしぼう|d|Fire and Water do half damage|ほのおと みずの ダメージ 半分;" +
  "Filter|フィルター|F|Super effective hits do less|効果バツグンの ダメージを へらす;" +
  "Tinted Lens|いろめがね|L|Weak hits do double damage|いまひとつの 技が 2倍に なる;" +
  "Sniper|スナイパー|X|Critical hits are stronger|急所の ダメージが さらに 1.5倍;" +
  "Super Luck|きょううん|K|Many critical hits|技が 急所に 当たりやすい;" +
  "Battle Armor|カブトアーマー|A|No critical hits against it|急所に 当たらない;" +
  "Inner Focus|せいしんりょく|i|Never flinches|ぜったいに ひるまない;" +
  "Insomnia|ふみん|n4|Never falls asleep|ねむり状態に ならない;" +
  "Immunity|めんえき|n1|Is never poisoned|どく状態に ならない;" +
  "Limber|じゅうなん|n2|Is never paralyzed|まひ状態に ならない;" +
  "Clear Body|クリアボディ|C|The foe cannot lower its stats|相手に 能力を 下げられない;" +
  "Defiant|まけんき|D|Lowered by the foe: Attack +2|能力を 下げられると 攻撃+2;" +
  "Moxie|じしんかじょう|M|A K.O. raises its Attack|相手を たおすと 攻撃が 上がる;" +
  "Guts|こんじょう|G|Attack x1.5 while it is sick|状態異常の とき 攻撃 1.5倍;" +
  "Prankster|いたずらごころ|P|Its status moves come first|変化技を 先に 出せる;" +
  "Adaptability|てきおうりょく|T|Moves of its own type x2|自分と 同じタイプの技が 2倍;" +
  "Technician|テクニシャン|w|Moves up to 60 power x1.5|威力60以下の 技が 1.5倍;" +
  "Multiscale|マルチスケイル|m|Half damage at full HP|HP満タンの とき ダメージ半分;" +
  "Rock Head|いしあたま|r|Its moves do not hurt itself|技の 反動を 受けない;" +
  "Poison Heal|ポイズンヒール|q|Poison heals it|どく状態で HPを 回復する;" +
  "Serene Grace|てんのめぐみ|g|Extra effects happen twice as often|追加効果が 2倍 出やすい;" +
  "Magic Guard|マジックガード|x|Only attacks hurt it|攻撃技でしか ダメージを 受けない;" +
  "Shed Skin|だっぴ|e|Often cures itself|状態異常が 治ることが ある;" +
  "Unaware|てんねん|U|Ignores the foe's stat changes|相手の 能力変化を 無視する;" +
  "Compound Eyes|ふくがん|y|Its moves hit more often|技の 命中率が 1.3倍;" +
  "Stamina|じきゅうりょく|s|Every hit raises its Defense|攻撃を 受けると 防御が 上がる;" +
  "Pressure|プレッシャー|p|The foe uses 2 PP for a move|相手の PPを 2ずつ へらす;" +
  "Creation|そうぞうのちから|O|All its moves x1.2|すべての 技が 1.2倍;" +
  "Void Aura|ヴォイドオーラ|V|The foe loses 1/16 HP every turn|毎ターン 相手のHPを 1/16 うばう").split(";").map(function (q) { q = q.split("|"); return { n: [q[0], q[1]], c: q[2], d: [q[3], q[4]] }; });
var BM_HAS = "0.12;0.12;0.17;1.23;1.23;1.10;2.14;2.22;2.27;23.28;28.10;28.15;30.33;30.9;5.33;5.10;4.35;4.35;4.6;7.11;7.11;37.12;37.38;38.31;39.23;39.8;3.34;36.12;36.30;12.16;37.16;13.23;13.38;6.13;6.4;7.14;7.3;14.15;26.33;9.26;23.19;19.20;39.3;3.39;15.27;27.18;15.21;3.23;3.28;17.40;22.9;22.42;27.12;24.41;24.19;11.6;34.14;1.43;38.43;44.43;16.17;16.9;41.5;41.20;35.9;29.35;26.14;29.3;13.6;13.38;17.28;28.17;8.14;8.14;30.22;29.30;14.7;14.33;4.31;31.26;31.33;30.17;9.17;8.10;8.10;10.43;31.38;19.31;16.12;12.37;35.4;4.15;39.23;39.34;34.3;6.41;6.19;22.42;45.43;37.11".split(";");
// things to hold (number 1 ...): price | name | code | what it does | color. What works once is there again after the battle
var BM_HELD = [null].concat(("2000|Leftovers|たべのこし|l|HP +1/16 every turn|毎ターン HPを 1/16 回復|#c98a4a;" +
  "4000|Choice Band|こだわりハチマキ|b1|Attack x1.5, only one move|攻撃1.5倍 同じ技しか 出せない|#e05a4a;" +
  "4000|Choice Specs|こだわりメガネ|b3|Sp. Atk x1.5, only one move|特攻1.5倍 同じ技しか 出せない|#5a9af0;" +
  "4000|Choice Scarf|こだわりスカーフ|b5|Speed x1.5, only one move|素早さ1.5倍 同じ技しか 出せない|#6ad0c0;" +
  "5000|Life Orb|いのちのたま|o|Damage x1.3, costs 1/10 HP|威力1.3倍 攻撃すると HP-1/10|#c050c0;" +
  "2500|Focus Sash|きあいのタスキ|f|Survives one hit from full HP|HP満タンなら 1回だけ たえる|#f06a6a;" +
  "800|Sitrus Berry|オボンのみ|s|Heals 1/4 HP once at half HP|HPが半分で 1/4 回復 (1回)|#f0c040;" +
  "800|Lum Berry|ラムのみ|m|Cures a status once|状態異常を 治す (1回)|#7ac06a;" +
  "3500|Assault Vest|とつげきチョッキ|v|Sp. Def x1.5, only attacks|特防1.5倍 変化技が 出せない|#d06a3a;" +
  "2500|Expert Belt|たつじんのおび|e|Super effective hits x1.2|効果バツグンの 技が 1.2倍|#3a3a48;" +
  "3000|Rocky Helmet|ゴツゴツメット|r|Physical hits cost the attacker 1/6|物理技を 受けると 相手に 1/6|#a08a5a;" +
  "1800|Scope Lens|ピントレンズ|c|More critical hits|急所に 当たりやすい|#8ac0e0;" +
  "1500|Bright Powder|ひかりのこな|d|The foe misses more often|相手の 命中率を 下げる|#f4f0c0;" +
  "1500|Wide Lens|こうかくレンズ|w|Hits more often|命中率が 1.1倍|#9aa0c0;" +
  "2500|Weakness Policy|じゃくてんほけん|p|Super effective hit: attacks +2 once|弱点を つかれると 攻撃 特攻+2|#f0f0f4;" +
  "1200|White Herb|しろいハーブ|h|Restores lowered stats once|下がった能力を 戻す (1回)|#dcf0d0;" +
  "2500|Eviolite|しんかのきせき|y|Can still evolve: defenses x1.5|進化前なら 防御 特防 1.5倍|#b08ae0;" +
  "2000|Shell Bell|かいがらのすず|k|Heals 1/8 of the damage it does|与えた ダメージの 1/8 回復|#f0a0b0;" +
  "1800|Quick Claw|せんせいのツメ|q|Sometimes acts first|ときどき 先に 動ける|#e0e4ea;" +
  "1800|King's Rock|おうじゃのしるし|g|Attacks may make the foe flinch|攻撃で ときどき ひるませる|#f0c83a;" +
  "1500|Flame Orb|かえんだま|B|Burns its holder|持ち主が やけどする|#ff6a2a;" +
  "1500|Toxic Orb|どくどくだま|P|Poisons its holder|持ち主が どくに なる|#9a4ac0;" +
  "1000|Silk Scarf|シルクのスカーフ|t0|Normal moves x1.2|ノーマル技が 1.2倍|#ece6da;" +
  "1000|Miracle Seed|きせきのタネ|t1|Grass moves x1.2|くさ技が 1.2倍|#5ab04a;" +
  "1000|Charcoal|もくたん|t2|Fire moves x1.2|ほのお技が 1.2倍|#4a3a36;" +
  "1000|Mystic Water|しんぴのしずく|t3|Water moves x1.2|みず技が 1.2倍|#3a8af0;" +
  "1000|Magnet|じしゃく|t4|Electric moves x1.2|でんき技が 1.2倍|#e04040;" +
  "1000|Hard Stone|かたいいし|t5|Rock moves x1.2|いわ技が 1.2倍|#8a8278;" +
  "1000|Sharp Beak|するどいくちばし|t6|Flying moves x1.2|ひこう技が 1.2倍|#f0b040;" +
  "1000|Poison Barb|どくバリ|t7|Poison moves x1.2|どく技が 1.2倍|#a05ad0;" +
  "1000|Twisted Spoon|まがったスプーン|t8|Psychic moves x1.2|エスパー技が 1.2倍|#c8ced8;" +
  "1000|Dragon Fang|りゅうのキバ|t9|Dragon moves x1.2|ドラゴン技が 1.2倍|#f0ead0;" +
  "1200|Muscle Band|ちからのハチマキ|1|Physical moves x1.1|物理技が 1.1倍|#e08a3a;" +
  "1200|Wise Glasses|ものしりメガネ|3|Special moves x1.1|特殊技が 1.1倍|#4a5a9a;" +
  "3000|Lucky Egg|しあわせタマゴ|E|XP x1.5|もらえる 経験値が 1.5倍|#fff0e0;" +
  "3000|Amulet Coin|おまもりこばん|M|Money x2 after a battle|もらえる 賞金が 2倍|#ffd84a").split(";").map(function (q) { q = q.split("|"); return { g: +q[0], n: [q[1], q[2]], c: q[3], d: [q[4], q[5]], ink: q[6] }; }));
var BM_DEX = [].concat(("Leaflin|リーフリン|1|5|48,52,50,60,55,45|16|45|The leaves on its head turn to the sun, even indoors.|頭の葉っぱは部屋の中でも太陽の方を向く。;" +
  "Leafgard|リーフガルド|1|5|64,68,70,75,70,60|34|45|It parries blows with the leaves on its arms.|腕の葉っぱを盾にして、仲間を守る。;" +
  "Forestrex|フォレストレックス|15|9|88,95,95,95,85,72|0|45|A small forest with its own birds grows on its back.|背中の森には鳥が巣を作って暮らしている。;" +
  "Flizard|ヒノトカゲ|2|9|44,54,43,62,48,62|16|45|The flame on its tail shows its mood.|しっぽの炎の大きさで気分がわかる。;" +
  "Blazard|ブレイズリザード|2|9|58,68,58,80,62,80|34|45|When it runs, it leaves a line of fire.|走ったあとに炎の道が残る。;" +
  "Flamedrake|フレイムドラゴン|29|6|78,88,75,108,80,101|0|45|It flies above the clouds and melts the snow of mountains.|雲の上を飛び、山の雪をとかしてしまう。;" +
  "Aquaturt|アクアガメ|3|5|50,50,65,54,60,42|16|45|It fills its shell with water for a long walk.|散歩の前に、こうらへ水をためておく。;" +
  "Tideshell|タイドシェル|3|5|66,65,82,70,78,55|34|45|It feels the tides with the fins on its head.|頭のヒレで、潮の満ち引きを感じる。;" +
  "Oceannon|オーシャンキャノン|3|50|90,85,103,98,96,68|0|45|Water from its cannons breaks a wall of rock.|大砲の水は、岩の壁もつらぬく。;" +
  "Chirpin|ピヨバード|06|1|42,46,40,35,38,56|18|255|It cannot fly far yet, but it never stops trying.|まだ遠くへ飛べないが、毎日練習している。;" +
  "Galewing|ハヤテドリ|06|1|62,64,56,50,54,76|36|120|It rides the wind and hardly moves its wings.|風に乗り、ほとんど羽ばたかずに飛ぶ。;" +
  "Stormhawk|ストームホーク|06|4|82,92,74,68,70,104|0|60|It lives inside storms and feeds on lightning.|嵐の中にすみ、かみなりを追いかける。;" +
  "Nibblit|コロネズミ|0|15|40,54,38,28,36,66|20|255|It nibbles at everything, even at stones.|何でもかじってみる。石でもかじる。;" +
  "Gnawrat|ガブネズミ|0|157|65,88,64,45,64,94|0|120|Its front teeth cut through a tree in one night.|じまんの前歯で一晩に大木をたおす。;" +
  "Zapham|ビリハム|4|0|42,48,42,60,48,72|24|190|It rolls in its wheel to charge its cheeks.|回し車で走って、ほおに電気をためる。;" +
  "Raidenham|ライデンハム|4|05|70,82,66,95,74,103|0|75|One hit of its tail lights up a whole town.|しっぽの一撃で、町じゅうの明かりがつく。;" +
  "Pebblon|イシコロン|5|0|45,62,75,25,35,25|25|255|Looks like a stone. People often sit on it.|石にそっくりで、よく人にすわられる。;" +
  "Bouldron|ゴロゴーレム|5|0|65,84,98,38,50,35|36|120|It rolls down the mountain when it is in a hurry.|急ぐときは、山を転がっておりる。;" +
  "Gigolem|ギガゴーレム|5|24|92,115,128,55,75,45|0|45|The fire of the earth burns in its chest.|胸の中で、大地の炎が燃えている。;" +
  "Slimelet|ドロスライム|7|3|55,45,45,52,50,30|26|190|Soft and sticky. It eats rubbish and is happy.|やわらかくてベタベタ。ゴミを食べて喜ぶ。;" +
  "Toxiking|ドクスラキング|7|38|100,75,80,90,85,48|0|75|Whoever wears the crown is the king of the swamp.|王冠をかぶった者が、沼の王さまになる。;" +
  "Dozelle|ネムリン|8|1|45,25,35,66,55,50|22|200|It sleeps 20 hours a day and walks in its dreams.|1日20時間ねむり、夢の中を歩く。;" +
  "Dreamelle|ユメミン|8|1|55,35,48,90,72,72|40|100|It draws good dreams with its wand.|つえで、楽しい夢をかいてくれる。;" +
  "Psyqueen|サイクイーン|8|42|72,50,65,125,98,95|0|45|She knows what you will do before you do it.|相手が何をするか、先に知っている。;" +
  "Dracub|ドラゴチ|9|2|48,64,50,55,50,50|30|60|It practises its roar where nobody can hear it.|だれもいない所で、ほえる練習をしている。;" +
  "Dragard|ドラガード|9|23|66,88,72,72,70,68|45|45|Its armor grows with every battle.|戦うたびに、ヨロイが大きくなる。;" +
  "Draglord|ドラグロード|96|234|94,122,92,100,92,92|0|45|One beat of its wings moves the clouds.|ひと羽ばたきで、空の雲を動かす。;" +
  "Shroomie|キノポン|17|8|52,48,52,55,55,32|24|190|Its hat is soft. Do not touch it, it itches.|ふわふわのカサにさわると、かゆくなる。;" +
  "Shroomkong|ドクキノコング|17|50|85,98,84,72,78,52|0|75|It drums on its chest and spreads spores.|胸をドンドンたたき、胞子をまく。;" +
  "Budlet|ツボミン|1|8|46,38,48,62,58,48|22|200|Sing to it and its bud opens a little.|歌を聞かせると、つぼみが少し開く。").split(";"), (
  "Florabelle|フラワリン|18|7|70,58,68,102,95,78|0|75|Its scent makes enemies become friends.|花の香りで、けんかもおさまる。;" +
  "Foxfire|ヒギツネ|2|0|44,52,40,60,52,66|28|190|It warms travellers with its tail in winter.|冬になると、旅人をしっぽであたためる。;" +
  "Infernox|ゴウエンギツネ|2|8|72,80,65,104,84,100|0|75|A new tail of fire grows every hundred years.|100年ごとに炎のしっぽがふえる。;" +
  "Lavaball|ヨウガンマル|25|0|50,62,72,62,45,30|32|150|You can fry an egg on its head.|頭の上で目玉焼きが作れる。;" +
  "Volcanor|ヴォルガノン|25|9|88,100,108,95,68,46|0|60|It sleeps for years, then erupts.|何年もねむり、起きると噴火する。;" +
  "Puffish|プクフィッシュ|37|0|50,48,55,55,50,48|27|200|It blows itself up when it is surprised.|おどろくと風船のようにふくらむ。;" +
  "Spikepuff|トゲフグオー|37|5|80,82,92,85,72,65|0|75|Its spines are longer than its patience.|おこりっぽく、トゲはとても長い。;" +
  "Jellyvolt|デンキクラゲン|34|78|82,55,70,102,98,80|0|60|It drifts through the night sea like a lamp.|夜の海をランプのようにただよう。;" +
  "Octopop|タコボン|3|7|48,60,48,58,48,52|28|190|It has eight hands and cannot decide which to use.|8本の足の、どれを使うかいつも迷う。;" +
  "Krakking|オクトキング|3|75|82,98,78,92,75,76|0|70|Sailors give it gold so that it lets them pass.|船乗りは、金貨をわたして通してもらう。;" +
  "Duskbat|ヨルコウモリ|76|0|42,50,40,42,42,66|22|255|It says good morning when the sun goes down.|日がしずむと「おはよう」と鳴く。;" +
  "Nightfang|ヤミバット|76|8|76,88,72,75,74,108|0|90|You do not hear it. You only see its eyes.|音はしない。赤い目だけが見える。;" +
  "Venosnek|ドクヘビン|7|1|46,62,48,45,46,56|28|190|It looks dangerous but likes to be stroked.|こわそうに見えて、なでられるのが好き。;" +
  "Hydraconda|ダイジャオー|79|1|84,104,82,80,78,82|0|60|It waits in the swamp for a hundred years.|沼の底で、100年も獲物を待っている。;" +
  "Voltcube|デンキューブ|4|5|44,45,62,66,52,50|30|190|Old toy robot that woke up in a storm.|嵐の夜に動き出した古いおもちゃ。;" +
  "Mechavolt|メカデンゴー|45|0|78,102,112,90,75,48|0|60|One of them runs a whole power plant.|1体だけで、発電所をまるごと動かす。;" +
  "Thunderoc|ライチョー|46|0|80,88,68,98,75,106|0|45|Thunder rolls where it lands.|おり立つ所で、かならずかみなりが鳴る。;" +
  "Puplet|ワンタロウ|0|2|50,58,48,35,48,58|26|200|It brings back everything you throw, and more.|投げた物も、ほかの物も拾ってくる。;" +
  "Houndgard|バウガード|0|259|82,98,85,55,82,86|0|75|It never forgets whom it promised to guard.|守ると決めた人を一生わすれない。;" +
  "Snoozebear|グースカベア|0|5123|135,98,80,62,98,30|0|40|It eats a mountain of honey, then blocks the road.|ハチミツを食べると、道の上でねむる。;" +
  "Rockrab|イワガニ|53|0|46,62,72,38,42,42|30|190|It looks for a house in every stone.|気に入った石を家にしてくらす。;" +
  "Armocrab|ヨロイガニ|53|0|74,105,122,55,70,58|0|70|Its claws hold on for three days.|ハサミでつかむと、3日間はなさない。;" +
  "Crystalon|クリスタロン|58|4|75,62,98,105,92,72|0|45|Its song sounds like glass in the wind.|風のない日も、すんだ音で鳴っている。;" +
  "Owlet|フクロン|86|0|48,38,45,60,55,54|30|190|It reads books, but often upside down.|本を読むのが好き。よく逆さに持っている。;" +
  "Sageowl|ケンジャフクロ|86|1|82,60,72,106,96,82|0|75|It remembers every star it has seen.|一度見た星は、ぜんぶおぼえている。;" +
  "Phoenibird|フェニバード|26|8|80,85,70,108,85,97|0|40|When it grows old, it lights itself and is young again.|年をとると炎になり、若くよみがえる。;" +
  "Seadrake|タツノオー|39|4|82,95,82,98,82,86|0|40|Ships follow it, because it knows the way.|海の道を知るので、船があとについていく。;" +
  "Solarion|アマテリオン|28|905|100,105,90,130,95,100|0|8|Legend: the first morning began when it opened its eyes.|伝説。目を開けたとき、最初の朝が来た。;" +
  "Lunaris|ツクヨミル|38|74|105,85,100,125,120,85|0|8|Legend: it pulls the moon across the sky.|伝説。夜空の月を引いてめぐらせる。;" +
  "Blozeus|ブロゼウス|98|1234567|110,120,105,125,105,105|0|5|Legend: it built the world, one block at a time.|伝説。ブロックを積んで世界を作った。;" +
  "Mossmoo|コケモー|15|0|62,56,60,38,50,34|28|190|Moss grows on its back. Small birds love it.|背中のコケの上で、小鳥が昼寝をする。;" +
  "Mossbull|モリノブル|15|09|98,102,92,50,74,64|0|75|Flowers come up where it stamps its hoof.|ひづめをふみ鳴らすと、花がさく。;" +
  "Buzzbit|ビリバチ|46|7|38,46,40,55,42,72|26|200|It makes sweet honey that tingles.|ピリピリする、あまいハチミツを作る。;" +
  "Voltwasp|ライジンバチ|46|7|68,82,64,94,70,108|0|75|Its sting is as fast as lightning.|いなずまの速さで、針をさす。;" +
  "Sandmole|スナモグ|5|0|48,60,50,30,42,52|25|220|It digs all day and forgets the way home.|一日中ほって、帰り道をわすれてしまう。;" +
  "Drillmole|ドリモグラ|5|07|82,112,78,45,66,92|0|90|It drills through a mountain in an hour.|山のトンネルを、1時間でほりぬく。;" +
  "Snowpup|ユキワンコ|3|0|46,50,44,52,46,62|27|200|Snow falls wherever it wags its tail.|しっぽをふると、まわりに雪がふる。;" +
  "Blizzwolf|フブキオオカミ|3|08|76,90,70,88,72,104|0|75|Its howl calls the blizzard.|遠ぼえで、ふぶきをよびよせる。;" +
  "Candlit|トモシビン|28|0|44,30,48,68,58,40|30|190|It lights the way of lost children.|迷子の足もとを、そっと照らす。;" +
  "Lanternox|ランタンマ|28|7|70,50,78,112,92,68|0|75|Its flame burns only bad dreams.|こわい夢だけを、ほのおでもやす。;" +
  "Penguwee|ペンプク|36|0|52,50,54,50,52,42|24|220|When it is late, it slides on its belly.|遅刻しそうになると、おなかですべる。;" +
  "Emperuin|コウテイペン|36|49|92,84,88,92,86,62|0|75|Thousands follow it across the ice.|何千羽もの仲間をひきいて歩く。;" +
  "Cactling|サボテット|17|5|50,58,54,48,50,38|30|190|The drier the day, the happier its dance.|雨がふらない日ほど、元気におどる。;" +
  "Cactusaur|サボサウルス|19|57|88,108,88,72,76,70|0|60|Lost needles grow back overnight.|ぬけたトゲは、一晩ではえかわる。;" +
  "Beetlit|カブトン|06|5|46,60,56,28,42,48|26|220|It practises with a twig as its sword.|小枝を刀にして、素振りをする。;" +
  "Samurhorn|ムシャカブト|56|0|78,116,98,45,72,84|0|60|It bows before and after every battle.|勝負の前と後に、かならずおじぎする。;" +
  "Toadlet|ゲコタマ|37|0|50,52,46,56,50,54|28|200|It sings loudly before the rain.|雨がふる前に、大きな声で歌う。;" +
  "Shogunfrog|ガマショウグン|37|58|86,94,78,92,76,82|0|70|It commands all frogs of the swamp.|沼じゅうのカエルをしたがえる。;" +
  "Mimibox|ミミバコン|08|6437|70,96,92,70,84,58|0|60|It looks like a treasure. Look twice!|宝箱そっくり。よく見てあけよう。;" +
  "Meowgic|マジカニャン|8|0|44,40,42,62,50,70|28|200|The coins it shows were in your pocket.|見せてくれる金貨は、きみの財布の物。;" +
  "Magicat|ニャジシャン|80|42|70,60,64,108,82,110|0|75|It vanishes in its own hat.|自分のぼうしの中に消えてしまう。;" +
  "Bamboop|パンダルマ|01|0|64,62,54,36,50,34|30|190|It rolls down hills, again and again.|坂を転がって遊ぶのがだいすき。;" +
  "Pandaxe|パンダイショウ|01|57|112,114,88,52,76,58|0|60|It eats bamboo and steel pipes.|竹も鉄パイプも、バリバリ食べる。;" +
  "Sharkit|コザメン|3|9|46,64,46,44,42,64|32|190|It bites first and says sorry later.|とりあえずかんでから、あやまる。;" +
  "Megashark|ギガシャーク|39|75|88,120,80,64,70,98|0|50|It leaps over ships.|大きな船も、ひと飛びでこえる。;" +
  "Clocktick|カチコチロ|48|0|66,58,90,98,88,80|0|60|It is never late. It stops time a little.|少しだけ時をとめるので、遅刻しない。;" +
  "Ghostling|ユラリン|87|0|40,36,42,66,56,58|30|190|It plays hide and seek with its shadow.|自分の影と、かくれんぼをする。;" +
  "Phantomask|ファントマスク|87|24|68,62,66,112,86,102|0|70|Nobody has seen the face behind the mask.|仮面の下の顔は、だれも見ていない。;" +
  "Fawnleaf|メバエジカ|1|0|50,52,46,54,50,64|30|200|A bud on its head opens in spring.|春になると、頭の芽がひらく。;" +
  "Floradeer|モリノオウ|18|2|84,80,74,98,88,94|0|60|A new forest grows where it walks.|歩いた所から、新しい森がはじまる。;" +
  "Rhinorock|イワサイ|5|0|70,72,74,28,38,30|34|180|It runs into walls to feel strong.|強さをたしかめたくて、壁にぶつかる。;" +
  "Rhinotank|センシャサイ|54|02|108,122,112,50,62,44|0|50|It breaks through the walls of castles.|城の壁も、いっきにつきやぶる。;" +
  "Wyrmlet|コリュウ|9|3|48,62,48,54,50,50|30|45|It dreams of clouds under the waterfall.|滝つぼで眠り、空を飛ぶ夢を見る。;" +
  "Wyrmguard|リュウジン|96|3|68,84,68,72,70,70|55|45|It carries rain to dry villages.|日照りの村に、雨をとどける。;" +
  "Wyrmperor|テンリュウオウ|96|234|98,128,92,104,92,90|0|45|It circles the world in a single night.|一晩で、世界をひとまわりする。;" +
  "Emberling|ヒノコムシ|26|0|42,38,42,58,50,50|28|200|It glows because it fears the dark.|夜がこわいので、自分で光る。;" +
  "Solmoth|タイヨウガ|26|8|78,60,70,116,92,98|0|60|The dust of its wings is warm like the sun.|羽の粉は、太陽のようにあたたかい。;" +
  "Knightron|ヨロイナイト|58|09|74,104,110,60,92,60|0|50|Empty armor that still keeps its promise.|中はからっぽ。でも約束はわすれない。;" +
  "Voidra|ヴォイドラ|97|58|110,125,95,125,95,100|0|5|Legend: what it swallows was never there.|伝説。のみこまれた物は、無かったことになる。;" +
  "Lumiel|ルミエル|08|129|105,80,100,130,125,110|0|5|Legend: its light brings back what was lost.|伝説。その光は、うしなった物を思い出させる。").split(";")).map(function (q, i) {
  q = q.split("|");
  return { id: i, ab: BM_HAS[i].split(".").map(Number), n: [q[0], q[1]], ty: q[2].split("").map(Number), more: q[3].split("").map(Number), b: q[4].split(",").map(Number), ev: +q[5], c: +q[6], d: [q[7], q[8]] };
});
// price, name, what it does (kind + strength): o ball, h HP, c status, r back from K.O.
var BM_ITEMS = [[200, "Blo Ball", "ブロボール", "o1", "Catches wild Blokemon", "野生のブロモンをつかまえる", "#e07a24"], [500, "Silver Ball", "シルバーボール", "o1.6", "Catches better", "ブロボールよりつかまえやすい", "#c3ccd8"], [1000, "Gold Ball", "ゴールドボール", "o2.5", "Catches best", "いちばんつかまえやすい", "#ffd23a"], [150, "Potion", "ヒールポーション", "h40", "HP +40", "HPを40回復", "#ff6a9a"], [500, "Hi Potion", "ハイポーション", "h120", "HP +120", "HPを120回復", "#5ab0ff"], [1200, "Full Potion", "フルポーション", "h999", "All HP", "HPをぜんぶ回復", "#b07aff"], [250, "Cure", "ばんのう薬", "c", "Heals poison, paralysis, burn, sleep", "どく・まひ・やけど・ねむりを治す", "#5ad07a"], [900, "Life Stone", "いのちの石", "r", "Wakes up a K.O. Blokemon", "たおれたブロモンを復活させる", "#ffb03a"]];

var BM_ALL = BM_DEX.length;
function bmLegend(s) { return s > 56 && s < 60 || s > 97; }
function bmAbi(u) { return BM_ABI[BM_DEX[u.s].ab[u.a ? 1 : 0]]; }
function bmW(t, a) { return t(a[0], a[1]); }
function bmRand(n) { return Math.floor(Math.random() * n); }
// ---- One creature ------------------------------------------------------------------------------------------
function bmStats(u) {                                         // [HP, attack, defense, sp.atk, sp.def, speed]
  var b = BM_DEX[u.s].b, N = BM_NATURES[u.n], out = [], k, v;
  for (k = 0; k < 6; k++) { v = Math.floor((2 * b[k] + u.i[k]) * u.l / 100); out.push(k ? Math.floor((v + 5) * (N[2] === k ? 1.1 : N[3] === k ? 0.9 : 1)) : v + u.l + 10); }
  return out;
}
function bmMax(u) { return bmStats(u)[0]; }
function bmNeed(l) { return Math.floor(l * l * l * 0.8); }     // XP of a level
function bmLearn(s) {                                         // [[level, move] ...] of a species: moves of its own types that suit its stronger attack
  var D = BM_DEX[s], d = D.b[1] - D.b[3], L = [[1, 0], [1, 5]];
  D.ty.forEach(function (ty, i) {
    BM_MOVES.forEach(function (m) { if (m.id < 150 && m.ty === ty && (m.k === "x" || (m.k === "p" ? d >= -8 : d <= 8) || m.lv < 2) && (ty || m.id !== 0 && m.id !== 5)) L.push([i && m.lv < 2 ? 5 : m.lv + (i ? 2 : 0), m.id]); });
  });
  return L.sort(function (a, b) { return a[0] - b[0]; });
}
function bmPool(u) {                                          // [[move, level or 0 = machine] ...] it can use at its level
  var D = BM_DEX[u.s], own = {}, L = [];
  bmLearn(u.s).forEach(function (q) { if (q[0] <= u.l) { own[q[1]] = true; L.push([q[1], q[0]]); } });
  BM_MOVES.forEach(function (m) { if (m.id < BM_STRUGGLE && !own[m.id] && m.lv <= u.l && (!m.ty || D.ty.indexOf(m.ty) >= 0 || D.more.indexOf(m.ty) >= 0)) L.push([m.id, 0]); });
  function k(q) { return q[1] ? q[1] : 1000 + BM_MOVES[q[0]].ty * 1000 + BM_MOVES[q[0]].lv; }      // machines: type by type
  return L.sort(function (a, b) { return k(a) - k(b); });
}
function bmBest(s, l, all) {                                  // 4 good moves: two types, something that helps
  var D = BM_DEX[s], K = all ? bmPool({ s: s, l: l }).map(function (q) { return q[0]; }) : bmLearn(s).filter(function (q) { return q[0] <= l; }).map(function (q) { return q[1]; }), out = [], T = {};
  function v(id) { var m = BM_MOVES[id]; return m.pow * (/m/.test(m.fx) ? 3 : 1) * (m.acc / 100) * (D.ty.indexOf(m.ty) >= 0 ? 1.5 : 1) * (m.k === "p" ? D.b[1] : D.b[3]) * ({ r: 0.85, o: 0.85, b: 0.6, a: 0.55, A: 0.55, H: 0.7, e: 0.05, t: +m.fx.slice(1) }[m.fx.charAt(0)] || 1); }
  var H = K.filter(function (id) { return BM_MOVES[id].pow; }).sort(function (a, b) { return v(b) - v(a); }), X = K.filter(function (id) { return !BM_MOVES[id].pow && id < 150; });
  H.forEach(function (id) { if (out.length < 3 && !T[BM_MOVES[id].ty] && v(id) > v(H[0]) * 0.4) { T[BM_MOVES[id].ty] = 1; out.push(id); } });
  if (X.length) out.push(X[X.length - 1]);
  H.concat(X.reverse()).forEach(function (id) { if (out.length < 4 && out.indexOf(id) < 0) out.push(id); });
  return out;
}
function bmMake(s, l, moves) {
  var u = { s: s, l: l, x: bmNeed(l), h: 0, n: bmRand(BM_NATURES.length), i: [0, 0, 0, 0, 0, 0].map(function () { return bmRand(32); }), m: moves || bmBest(s, l), p: [], t: 0, z: 0, a: bmRand(2), o: 0 };
  bmFull(u);
  return u;
}
function bmMix(u) {                                           // instead of one of its attacks another one that is about as strong
  var P = bmPool(u).map(function (q) { return BM_MOVES[q[0]]; }), D = BM_DEX[u.s], X = [], i, j, m, L;
  u.m.forEach(function (id, n) { if (BM_MOVES[id].pow && (i === undefined || Math.random() < 0.5)) i = n; });
  P.forEach(function (q) { if (!q.pow && q.id >= 150 && D.ty.indexOf(q.ty) >= 0) X.push(q.id); });      // Normal and Psychic: sometimes one of their many status moves
  j = u.m.map(function (id) { return BM_MOVES[id].k; }).indexOf("x");
  if (X.length && j >= 0 && Math.random() < 0.6) { u.m[j] = X[bmRand(X.length)]; u.p[j] = BM_MOVES[u.m[j]].pp; }
  if (i === undefined) return u;
  m = BM_MOVES[u.m[i]]; L = P.filter(function (q) { return q.id >= 150 && (D.ty.indexOf(q.ty) >= 0 || m.ty === q.ty) && u.m.indexOf(q.id) < 0 && Math.abs(q.pow - m.pow) <= 15 && (q.k === "p" ? D.b[1] - D.b[3] >= -8 : D.b[1] - D.b[3] <= 8); });
  if (L.length) { u.m[i] = L[bmRand(L.length)].id; u.p[i] = BM_MOVES[u.m[i]].pp; }
  return u;
}
function bmFull(u) { u.h = bmMax(u); u.t = u.z = 0; u.p = u.m.map(function (id) { return BM_MOVES[id].pp; }); }
function bmKeep(u, f) { var was = bmMax(u), up; f(); up = bmMax(u) - was; if (u.h > 0) u.h = Math.max(1, Math.min(bmMax(u), u.h + Math.max(0, up))); }      // level, species or nature changes: the damage stays as it is
function bmAlive(T) { for (var i = 0; i < T.length; i++) if (T[i].h > 0) return true; return false; }
function bmEff(ty, s) { return BM_DEX[s].ty.reduce(function (a, d) { var c = BM_CHART[ty].charAt(d); return a * (c === "5" ? 0.5 : Number(c)); }, 1); }
function bmXpGive(e, own) { var b = BM_DEX[e.s].b.reduce(function (a, q) { return a + q; }, 0); return Math.floor(b / 2.7 * e.l / 6 * (own ? 1.5 : 1)); }
function bmTotal(D) { return D.b.reduce(function (a, q) { return a + q; }, 0); }

// ---- The saved game ----------------------------------------------------------------------------------------
var BM_KEYS = ["s", "l", "x", "h", "n", "i", "m", "p", "t", "z", "a", "o"];      // a = which of its two abilities, o = what it holds
function bmPack(u) { return BM_KEYS.map(function (k) { return u[k]; }); }
function bmOpen(a) {                                          // null when it is broken
  if (!a || !BM_DEX[a[0]] || !(a[1] > 0)) return null;
  var u = {};
  BM_KEYS.forEach(function (k, i) { u[k] = a[i]; });
  u.m = (u.m || []).filter(function (id) { return id >= 0 && id < BM_STRUGGLE; }); if (!u.m.length) u.m = bmBest(u.s, u.l);
  u.p = u.m.map(function (id, i) { return u.p && u.p[i] >= 0 ? u.p[i] : BM_MOVES[id].pp; });
  if (!BM_NATURES[u.n]) u.n = 0;
  u.a = u.a ? 1 : 0; if (!BM_HELD[u.o]) u.o = 0;
  if (!Array.isArray(u.i)) u.i = [15, 15, 15, 15, 15, 15];
  u.h = Math.max(0, Math.min(bmMax(u), u.h || 0));
  return u;
}
function bmG(pid) {                                           // null = no game yet
  var d = PD(pid), G, s;
  if (d.bm === undefined) {
    G = dbGetJSON(pid, BM_DB, null);
    if (G && Array.isArray(G.P) && Array.isArray(G.it) && Array.isArray(G.tr) && typeof G.dx === "string") {
      s = dbGetJSON(pid, BM_DB + "_box", []);
      G.P = G.P.map(bmOpen).filter(Boolean); G.X = (Array.isArray(s) ? s : []).map(bmOpen).filter(Boolean);
      while (G.dx.length < BM_ALL) G.dx += "0";               // saved when there were 60
      if (G.P.length) bmFields(G);
      if (!G.P.length) G = null; else { s = bmTexts(G); d.bms = s[0]; d.bmx = s[1]; }
    } else G = null;
    d.bm = G;
  }
  return d.bm;
}
function bmV(pid) { var d = PD(pid); return d.bmv || (d.bmv = { view: "title" }); }
function bmTexts(G) {                                         // what is written: [everything but the boxes, the boxes]
  var O = {}, k;
  for (k in G) if (k !== "X") O[k] = k === "P" ? G.P.map(bmPack) : G[k];
  return [JSON.stringify(O), JSON.stringify(G.X.map(bmPack))];
}
function bmSave(pid) {
  var d = PD(pid), s;
  if (!d.bm) return;
  s = bmTexts(d.bm);
  if (s[1] !== d.bmx) dbSetP(pid, BM_DB + "_box", d.bmx = s[1]);      // the boxes are long and change rarely: a text of their own
  if (s[0] !== d.bms) dbSetP(pid, BM_DB, d.bms = s[0]);
}
function bmNew(pid, starter) {                                // starter 0 grass, 1 fire, 2 water. Wins against players stay
  var old = bmG(pid), dx = "", i;
  for (i = 0; i < BM_ALL; i++) dx += "0";
  var G = PD(pid).bm = { a: 0, b: 0, m: 1500, P: [bmMake(starter * 3, 5)], X: [], dx: dx, it: [5, 0, 0, 3, 0, 0, 0, 0], tr: [0, 0, 0, 0, 0, 0, 0, 0, 0], lg: 0, hf: [], w: old ? old.w : 0, l: old ? old.l : 0, st: starter, mu: 1, at: [27, 5, 5, 0], rt: [0, 5, 3], fl: [], q: 1, fa: 0, hi: {}, rk: old ? old.rk : undefined };
  bmFields(G);
  bmMark(G, starter * 3, 2);
  return G;
}
function bmMark(G, s, v) { if (Number(G.dx.charAt(s)) < v) G.dx = G.dx.slice(0, s) + v + G.dx.slice(s + 1); }      // 1 seen, 2 caught
function bmCount(G, v) { var n = 0; for (var i = 0; i < BM_ALL; i++) if (Number(G.dx.charAt(i)) >= v) n++; return n; }
function bmGet(G, u) {                                        // a new one: "party", "box" or null = no room
  if (G.P.length < 6) { G.P.push(u); return "party"; }
  if (G.X.length < BM_BOX) { G.X.push(u); return "box"; }
  return null;
}
