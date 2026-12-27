// ============================================================================
// 10_econ_b2b.js  -  Factories: any item can be made on land for it, and contracts between players (deliver again and again for a fixed price)
// ----------------------------------------------------------------------------
// Factory: whoever stands on land with the use "factory" (10_econ_use.js) and may build there makes what they like (faMake), at once, for the price of the materials (faCost)
//   Pages: "fact" (pictures by kind, search, what is in the hand) and "make" (12_econ_app2.js). FA_LIST is only what the pictures show: every item of the game can be typed in, except FA_NO
//   It goes into the bag, or into the wholesale: faAll() = [land, item, how many, price of one, owner of the land]. Others buy it there, then it is fetched or a carrier brings it
//   faCost: always more than CASH can ever pay for it or for what can be taken out of it, so nobody makes Coins out of nothing
// Contract: { i, s: who sells, sn, b: who buys, bn, c: company that pays (0: the buyer), t: item, q: how many, p: Coins for all, by: who wrote it, ok, a: delivers by itself, n: how often, l: time of the last one }
//   Once in ECO.CT_MS. The goods come into the box of the buyer
// Saved for the world: "eco_ct", "eco_fa"
// ============================================================================
var FA_C16 = "White,Light Gray,Gray,Black,Red,Orange,Yellow,Lime,Green,Cyan,Light Blue,Blue,Purple,Magenta,Pink,Brown", FA_M5 = "Wood,Stone,Iron,Gold,Diamond", FA_WD = "Maple,Pine,Plum,Cedar,Aspen,Jungle,Palm,Cherry";
var FA_LIST = [      // [name, Japanese, color, things]. "a,b*c,d" = a c, b c, a d, b d
  ["WEAPONS", "武器", "#c83030", [FA_M5 + ",Moonstone*Sword,Spear,Mace", FA_M5 + "*Bow,Crossbow", "Arrow"]],
  ["TOOLS", "道具", "#2a9a50", [FA_M5 + ",Moonstone*Pickaxe,Axe", FA_M5 + "*Spade,Hoe", "Iron,Gold,Diamond,Moonstone*Mining Drill", "Wood,Iron,Gold,Diamond*Hang Glider", "Shears", "Bucket", "Water Bucket", "Flashlight", "Compass", "Boat"]],
  ["ARMOR", "防具", "#3a6ad0", ["Wood,Iron,Gold,Diamond*Helmet,Chestplate,Gauntlets,Leggings,Boots"]],
  ["MATERIALS", "素材", "#8a8a96", ["Coal", "Raw Iron", "Iron Bar", "Raw Gold", "Gold Bar", "Copper Bar", "Diamond", "Moonstone", "Stick", "Leather", "Cotton", "Bone", "Book", "Block of*Coal,Iron,Gold,Diamond,Moonstone"]],
  ["FOOD", "食べ物", "#c07a10", ["Bread", "Apple", "Steak", "Cooked*Porkchop,Mutton,Venison", "Baked Potato", "Pumpkin Pie", "Cornbread", "Mushroom Soup", "Banana", "Mango", "Cherry", "Carrot", "Corn", "Wheat", "Cheese", "Sushi", "Speed,Strength,Jump,Defense,Haste,Regeneration,Instant Healing*Potion"]],
  ["WOOD", "木材", "#8a5a30", [FA_WD + "*Log,Wood Planks,Slab,Door,Leaves"]],
  ["STONE", "石", "#5a6a7a", ["Stone", "Messy Stone", "Smooth Stone", "Stone Bricks", "Bricks", "Andesite", "Diorite", "Granite", "Sandstone", "Smooth Sandstone", "Dirt", "Grass Block", "Sand", "Gravel", "Clay", "Snow", "Ice", "Obsidian", "Glass", "Block of Quartz"]],
  ["COLORS", "色ブロック", "#a040d0", [FA_C16 + "*Wool,Concrete,Glass,Carpet"]],
  ["FURNITURE", "家具", "#2050c0", ["Torch", "Workbench", "Furnace", "Chest", "Iron Chest", "Bookshelf", "Beacon", "Jack o'Lantern", FA_WD + "*Ladder,Trapdoor", FA_C16 + "*Bed"]]
];
var FA_JP = "Wood Planks:木材|Mining Drill:ドリル|Hang Glider:グライダー|Light Gray:薄灰|Light Blue:水色|Instant Healing:回復|Messy Stone:丸石|Smooth Stone:なめらかな石|Stone Bricks:石レンガ|Smooth Sandstone:なめらかな砂岩|Grass Block:草ブロック|Block of:ブロック|Water Bucket:水入りバケツ|Iron Chest:鉄のチェスト|Pumpkin Pie:パンプキンパイ|Baked Potato:ベイクドポテト|Mushroom Soup:キノコスープ|Jack o'Lantern:ジャックオランタン|Porkchop:豚肉|Mutton:羊肉|Venison:鹿肉|Cooked:焼いた|Wood:木|Stone:石|Iron:鉄|Gold:金|Diamond:ダイヤ|Moonstone:ムーンストーン|Sword:剣|Spear:槍|Mace:メイス|Bow:弓|Crossbow:クロスボウ|Arrow:矢|Pickaxe:ツルハシ|Axe:斧|Spade:シャベル|Hoe:クワ|Shears:ハサミ|Bucket:バケツ|Flashlight:懐中電灯|Compass:コンパス|Boat:ボート|Helmet:ヘルメット|Chestplate:胸当て|Gauntlets:小手|Leggings:レギンス|Boots:ブーツ|Coal:石炭|Stick:棒|Leather:革|Cotton:綿|Bone:骨|Book:本|Bread:パン|Apple:リンゴ|Steak:ステーキ|Cornbread:コーンブレッド|Banana:バナナ|Mango:マンゴー|Cherry:サクランボ|Cheese:チーズ|Sushi:寿司|Speed:俊足|Strength:力|Jump:ジャンプ|Defense:防御|Haste:採掘速度|Regeneration:再生|Potion:ポーション|Maple:メープル|Pine:マツ|Plum:プラム|Cedar:スギ|Aspen:ポプラ|Jungle:ジャングル|Palm:ヤシ|Log:原木|Slab:ハーフ|Door:ドア|Trapdoor:トラップドア|Ladder:はしご|Leaves:葉|Bricks:レンガ|Andesite:安山岩|Diorite:閃緑岩|Granite:花崗岩|Sandstone:砂岩|Dirt:土|Sand:砂|Gravel:砂利|Clay:粘土|Snow:雪|Ice:氷|Obsidian:黒曜石|Glass:ガラス|Quartz:クォーツ|White:白|Gray:灰|Black:黒|Red:赤|Orange:オレンジ|Yellow:黄|Lime:黄緑|Green:緑|Cyan:青緑|Blue:青|Purple:紫|Magenta:赤紫|Pink:ピンク|Brown:茶|Wool:羊毛|Concrete:コンクリート|Carpet:カーペット|Bed:ベッド|Torch:たいまつ|Workbench:作業台|Furnace:かまど|Chest:チェスト|Bookshelf:本棚|Beacon:ビーコン";
var FA_NO = /[|_]|Code Block|Bedrock|Invisible|Spawn|Loot|Mystery|Lobby|Checkpoint|Goal Block|Finish|Protector|Deposit|Caught|Caged|Kill|Death|placeholder|UNUSED|^temp$|Drop Location|Absorb|Lottery|Gold Coin/i;
var FA_RARE = /\d|Paint|Explosive|Grenade|Bomb|RPG|Rocket|Launcher|Gun$|gun$|AWP|VSR|DMR|FMR|SKAR|Deagle|Pistol|Izu|GPMG|Barrel|Kart|Car$|Truck|Racer|Rover|Hover|Speedboat|Nova|Astral|Geo |Sanguine|Kingly|ite\b.*(Sword|axe|Helmet|Chest|Boots|Leg|Gaunt|Bow|bow)|Magmasteel|Voltpl|Cursemetal|Comet|Star|Jet|Heart|Lucky|Uranium|Plutonium|Obby/;
var FA_ALL = null, FA_DIC = null, FA_STOCK = null, FA_BATCH = 16;
function faThings(L) {                                       // the names of one kind
  var R = []; L.forEach(function (q) { q = q.split("*"); if (!q[1]) R.push(q[0]); else q[1].split(",").forEach(function (b) { q[0].split(",").forEach(function (a) { R.push(a + " " + b); }); }); }); return R;
}
function faNames() { return FA_ALL || (FA_ALL = FA_LIST.reduce(function (R, q) { return R.concat(faThings(q[3])); }, [])); }
function faBloz(n) { return BLOZON_CATS.concat(BLOZON_TOWN).reduce(function (r, c) { return r || c.items.filter(function (q) { return q[0] === n; })[0]; }, null); }
function faName(pid, n) {                                    // Japanese: from the lists, else word by word
  if (!isJP(pid)) return n;
  var b = faBloz(n), i, k, w, L = [], a = ecoAskName(pid, n);
  if (a !== n) return a; if (b) return b[3];
  if (!FA_DIC) { FA_DIC = {}; FA_JP.split("|").forEach(function (q) { q = q.split(":"); FA_DIC[q[0]] = q[1]; }); }
  w = n.split(" ");
  for (i = 0; i < w.length; i += k) { for (k = 2; k && !(a = FA_DIC[w.slice(i, i + k).join(" ")]); k--); if (!k) return n; L.push(a); }
  return L[0] === "ブロック" ? L[1] + "ブロック" : L.join(/^(焼いた|薄灰)$/.test(L[0]) || /^(Log|Leaves|Wood)$/.test(w[1]) ? "" : "の");
}
function faKnown(n) { try { return !!api.getItemStat(null, n, "displayName"); } catch (e) { return false; } }      // is there such an item in the game?
function faOk(n) { return typeof n === "string" && n.length > 1 && n.length < 50 && !FA_NO.test(n) && !/PC$|^Laptop$/.test(n) && !VM_KINDS.some(function (k) { return k.en === n; }) && (faNames().indexOf(n) >= 0 || !!ecoItem(n) || faKnown(n)); }
function faFind(pid, s) {                                    // what somebody typed -> names
  s = String(s).trim().slice(0, 40); var q = s.toLowerCase().replace(/の/g, ""), f = function (n) { n = [n, faName(pid, n)].map(function (x) { return x.toLowerCase().replace(/の/g, ""); }); return n[0] === q || n[1] === q ? 2 : n[0].indexOf(q) >= 0 || n[1].indexOf(q) >= 0 ? 1 : 0; };
  var L = q ? faNames().concat(PHONE_CONFIG.CASH_ITEMS.map(function (x) { return x[0]; })).filter(function (n, i, A) { return A.indexOf(n) === i && f(n); }).sort(function (a, b) { return f(b) - f(a); }) : [];
  [s, q.replace(/(^|[ -])[a-z]/g, function (c) { return c.toUpperCase(); }).replace(/ Of /g, " of ")].forEach(function (n) { if (L.indexOf(n) < 0 && faOk(n)) L.unshift(n); });
  return L;
}
function faRaw(it) { var c = ecoCap(it); return Math.ceil(Math.min(c < 1e9 ? c * 1.06 : 1e9, it[1] * 6.7)); }      // more than CASH ever pays: bubble x1.35, demand x2, event x2, job x1.2
function faCost(n) {                                         // Coins for one: its materials
  var it = ecoItem(n), b, w, m = /Moonstone|Lunite|Diamond|Gold|Iron|Copper|Coal|Hay|Corn|Carrot/.exec(n);
  if (it) return faRaw(it);
  if ((b = faBloz(n))) return Math.ceil(b[2] / b[1] / 2);
  if (m) {
    m = m[0]; it = ecoItem({ Lunite: "Moonstone", Hay: "Wheat", Gold: "Gold Bar", Iron: "Iron Bar", Copper: "Copper Bar" }[m] || m);
    if (/Block|Bale/.test(n)) return faRaw(it) * 9; if (/Ore$/.test(n)) return faRaw(it) * 5; if (/^Raw|Fragment|Dust|Grit|Seeds|bread/.test(n)) return faRaw(it);
    return Math.ceil(it[1] * 2.8) * (/plate|Legg/.test(n) ? 8 : /Chest|Drill|Glider/.test(n) ? 12 : 5);
  }
  if (FA_RARE.test(n)) return 3000;
  w = NPC_WORTH.filter(function (q) { return q[0].test(n); })[0]; return NPC_TOOL.test(n) ? 12 : w ? Math.ceil(w[1] * 0.6) : 5;
}
function faAll() { return FA_STOCK || (FA_STOCK = dbGetJSON(null, "eco_fa", null) || []); }
function faSave() { ECO_VER++; dbSetP(null, "eco_fa", faAll().length ? JSON.stringify(FA_STOCK) : ""); }
function faHere(pid) { var p = luHere(pid); return p && luOf(p) === 1 && twBuilder(pid, p) ? p : null; }
function faLand(pid) { return faHere(pid) || twLands().filter(function (p) { return luOf(p) === 1 && twBuilder(pid, p); })[0] || null; }
function faBoss(pid, p) { return coLand(p) ? coLead(pid, coLand(p)) : twMine(pid, p); }      // may put goods into the wholesale and take them out
function faRoom(p) { var o = (TW_OWN[p.n] || [])[0]; return 2 + 2 * twLands().filter(function (q) { return luOf(q) === 4 && TW_OWN[q.n][0] === o; }).length; }      // kinds of goods, more with a warehouse
function faSmoke(pid) {
  var k = camPos(pid); if (!k) return;
  apiTry("playParticleEffect", { dir1: [-1, 1, -1], dir2: [1, 3, 1], pos1: [k[0] - 1, k[1], k[2] - 1], pos2: [k[0] + 1, k[1] + 2, k[2] + 1], texture: "generic_2", minLifeTime: 0.6, maxLifeTime: 1.6, minEmitPower: 1, maxEmitPower: 2, minSize: 0.2, maxSize: 0.6, manualEmitCount: 30, gravity: [0, 1, 0], colorGradients: [{ timeFraction: 0, minColor: [120, 120, 120, 0.7], maxColor: [220, 220, 220, 0.8] }], velocityGradients: [{ timeFraction: 0, factor: 1, factor2: 1 }], blendMode: 1 });
}
function faMake(pid, n, q, x) {                              // x: 0 into the bag, else into the wholesale for x times the price
  var p = faHere(pid), v, c, o, s, got;
  if (!p) return ecoNo(pid, "Go to your factory land first.", "工場の土地の中で作れます。先に移動してください。");
  if (!faOk(n) || !(q >= 1 && q <= 999)) return ecoNo(pid, "This can not be made.", "これは作れません。");
  v = faCost(n) * q; c = x && coLand(p); o = TW_OWN[p.n][0];
  if (x) {
    if (!faBoss(pid, p)) return ecoNo(pid, "Only the owner or a leader of the company can do that.", "卸売に出せるのは、土地の持ち主か会社の社長・部長だけです。");
    s = faAll().filter(function (s) { return s[0] === p.n && s[1] === n; })[0];
    if (s ? s[2] + q > 999 : FA_STOCK.length > 15 || FA_STOCK.filter(function (s) { return s[0] === p.n; }).length >= faRoom(p)) return ecoNo(pid, "No room for more goods. A warehouse gives more.", "卸売の置き場がいっぱいです。倉庫の土地があると増えます。");
  }
  if (c ? !acTake("", c, v) && !ecoNo(pid, "The company has not enough Coins.", "会社のコインが足りません。") : !ecoPay(pid, v)) return false;
  if (x) { if (!s) FA_STOCK.push(s = [p.n, n, 0, 0, o]); s[2] += q; s[3] = Math.ceil(faCost(n) * x); faSave(); }
  else { got = blozonDeliver(pid, n, q); if (got < q) { PD(pid).coins += faCost(n) * (q - got); ecoNo(pid, got ? "Your inventory is full. The rest is paid back." : "The game did not give this item. Your Coins are back.", got ? "持ち物がいっぱいです。残りの代金は返しました。" : "このアイテムは出せませんでした。コインは返しました。"); } q = got; }
  savePhoneData(pid); if (!q) return false;
  faSmoke(pid); pSound(pid, "big"); ecoSay(pid, "Made: " + n + " x" + q + (x ? ". It is in the wholesale now." : ""), faName(pid, n) + " x" + q + " を作りました。" + (x ? "卸売に並んでいます。" : ""), "#80ff90"); return true;
}
function faTake(pid, s) {                                    // out of the wholesale again: into the bag, from far away as goods for a carrier
  var p = s && twLand(s[0]), n, g = {}; if (!p || !faBoss(pid, p)) return false;
  if (faHere(pid) !== p) { if (shFull(pid)) return false; g[s[1]] = n = s[2]; shNew(pid, g, s[0], 0); } else n = blozonDeliver(pid, s[1], s[2]);
  s[2] -= n; if (s[2] < 1) FA_STOCK.splice(FA_STOCK.indexOf(s), 1); faSave(); return true;
}
function faBatch(s) { return Math.min(s[2], s[3] > 200 ? 1 : FA_BATCH); }
function faBuy(pid, s) {
  var n = s && s[2] > 0 ? faBatch(s) : 0, p = n * (s && s[3]), g = {};
  if (!n || shFull(pid) || !ecoPay(pid, p)) return false;
  s[2] -= n; if (s[2] < 1) FA_STOCK.splice(FA_STOCK.indexOf(s), 1); faSave(); savePhoneData(pid); g[s[1]] = n; shNew(pid, g, s[0], 0); pSound(pid, "big");
  acGive(s[4], null, p, pname(pid) + " bought " + s[1] + " x" + n, pname(pid) + " さんが " + faName(snsOnline(coLandWho(s[4])) || pid, s[1]) + " x" + n + " を仕入れ");
  ecoSay(pid, s[1] + " x" + n + " waits in the factory. Fetch it or ask a carrier (/ship).", faName(pid, s[1]) + " x" + n + " を仕入れました。工場へ取りに行くか、運送屋に頼んでください (/ship)。", "#80ff90"); return true;
}
function faTick() {                                          // every second
  faAll().slice().forEach(function (s) {                     // the land has another owner or another use: the goods go back
    var p = twLand(s[0]), o = (p && TW_OWN[p.n] || [])[0], w;
    if (o === s[4] && luOf(p) === 1) return;
    FA_STOCK.splice(FA_STOCK.indexOf(s), 1); faSave(); w = coLandWho(s[4]); if (/^@/.test(w)) w = coLandWho(o || ""); if (w) { ecoBoxAdd(w, 0, s[1], s[2]); ecoTell(w, "Your factory goods are in your box (/box).", "工場の製品を受取ボックスに戻しました (/box)。"); }
  });
  onlineIds().forEach(function (p) {                         // machines of an older version are paid back
    var d = PPD[p], n; if (!d || d.vm26) return; d.vm26 = 1; n = Number(dbGetP(p, "vm_own26")) || 0;
    if (n) { dbSetP(p, "vm_own26", 0); d.coins += n * 5000; savePhoneData(p); ecoSay(p, "Production machines are gone: +" + pfmt(n * 5000) + " Coins", "製造機はなくなりました。代金 +" + pfmt(n * 5000) + "コインを返しました。", "#80ff90"); }
  });
}

// ---- Contracts ----------------------------------------------------------------------------------------------------------
var CTS = null;
function ctAll() { return CTS || (CTS = dbGetJSON(null, "eco_ct", null) || []); }
function ctSave() { ECO_VER++; dbSetP(null, "eco_ct", JSON.stringify(CTS)); }
function ctMine(pid) { var w = snsWho(pid); return ctAll().filter(function (q) { return q.s === w || q.b === w; }); }
function ctFind(pid, i) { return ctMine(pid).filter(function (q) { return q.i === i; })[0] || null; }
function ctNew(pid, to, sell, t, q, p) {
  var w = snsWho(pid), o = snsWho(to), c = { i: 1, t: t, q: Math.floor(q), p: Math.floor(p), by: w, c: 0, ok: 0, a: 0, n: 0, l: 0 };
  if (!t || onlineIds().indexOf(to) < 0 || o === w || !(c.q >= 1 && c.q <= ECO.REQ_MOST && c.p >= 1 && c.p <= VM.PRICE_MOST)) return null;
  if (ctMine(pid).length >= ECO.CTS || ctMine(to).length >= ECO.CTS) { ecoNo(pid, "At most " + ECO.CTS + " contracts for each player.", "契約は1人 " + ECO.CTS + " 件までです。"); return null; }
  c.s = sell ? w : o; c.b = sell ? o : w; c.sn = pname(sell ? pid : to); c.bn = pname(sell ? to : pid);
  ctAll().forEach(function (x) { c.i = Math.max(c.i, x.i + 1); }); CTS.push(c); ctSave(); pSound(pid);
  ecoSay(pid, "Offer sent to " + pname(to), pname(to) + " さんに契約を申し込みました。", "#80ff90");
  ecoSay(to, pname(pid) + " offers you a contract: " + t + " x" + c.q + " for " + pfmt(c.p) + " (/contract)", pname(pid) + " さんから納品契約の申し込み: " + faName(to, t) + " x" + c.q + "、1回 " + pfmt(c.p) + "コイン (/contract)", "#ffb040"); phoneNotify(to, "eco", tl(to, "CONTRACT", "契約の申し込み"), pname(pid)); return c;
}
function ctYes(pid, q) { if (!q || q.ok || q.by === snsWho(pid)) return false; q.ok = 1; ctSave(); pSound(pid, "big"); [q.s, q.b].forEach(function (w) { ecoTell(w, "The contract is valid: " + q.t + " x" + q.q, "契約が成立しました: " + q.t + " x" + q.q, "#80ff90"); }); return true; }
function ctStop(q) { CTS.splice(CTS.indexOf(q), 1); ctSave(); [q.s, q.b].forEach(function (w) { ecoTell(w, "The contract has ended: " + q.t, "契約が終わりました: " + q.t); }); }
function ctPayer(q) { var c = q.c && coFind(q.c); return c && c.o === q.b ? c : null; }
function ctWait(q) { return Math.max(0, Math.ceil((q.l + ECO.CT_MS - Date.now()) / 60000)); }
function ctDeliver(q, quiet) {                               // out of the bag of the seller
  var p = snsOnline(q.s), pay = ctPayer(q), b = snsOnline(q.b), d, n, no = function (en, jp) { return quiet || !p ? false : ecoNo(p, en, jp); };
  if (!q.ok || ctWait(q)) return no("Next delivery in " + ctWait(q) + " min", "次の納品まであと " + ctWait(q) + "分です。");
  if (!p || (cashHave(p, q.t) || 0) < q.q) return no("You do not have enough of it.", "品物が足りません。");
  d = b && PPD[b]; if (pay ? pay.m < q.p : !d || ecoL(b).l > 0 || d.bank + Math.max(0, d.coins) < q.p) return no("The buyer can not pay right now.", "買い手が今は支払えません (不在・残高不足・借金中)。");
  if (ecoOdd(p, q.t, quiet)) return false; n = cashTake(p, q.t, q.q); if (n < q.q) { if (n) ecoBoxAdd(q.s, 0, q.t, n); return false; }
  if (!acTake(q.b, pay, q.p)) { ecoBoxAdd(q.s, 0, q.t, q.q); return false; }
  ecoBoxAdd(q.b, 0, q.t, q.q);
  q.n++; q.l = Date.now(); ctSave(); if (b) ecoVu(b, 1); if (p) ecoVu(p, 2);
  acGive(q.s, null, q.p + ecoCourier(p, q.p), "Contract: " + q.t + " x" + q.q, "契約の納品 " + q.t + " x" + q.q);
  ecoTell(q.b, "Contract: " + q.t + " x" + q.q + " came, -" + pfmt(q.p) + " Coins", "契約の品が届きました: " + q.t + " x" + q.q + " (-" + pfmt(q.p) + "コイン)", "#80ff90"); return true;
}
function bizTick(now) { rentTick(); ctAll().forEach(function (q) { if (q.a && q.ok && !ctWait(q)) ctDeliver(q, true); }); }      // every 20 seconds
