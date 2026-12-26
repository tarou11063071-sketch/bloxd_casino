// ============================================================================
// 04_epc.js  -  The computer: desktop PC (stands in the world) and laptop (item), both with a wide 16:9 screen
// ----------------------------------------------------------------------------
//   The screen is a "phone" with ph.pc = "d" (desktop) or "l" (laptop): it stands in PHONES like every phone, so there is only one of
//   the two at a time, its meshes are private and follow the eyes, clicks work the same and closing deletes everything.
//   Its apps are in APP_REGISTRY as "pc:..." (pcApp), not in APP_ORDER: phone and App Store do not show them.
//   Coins, bank, stocks, SNS, photos are those of the phone.
//   Bought in BLOZON > PC SHOP.  /pc   /pc place | remove | item
//   Saved per player in DB_PC (PCD): what is owned, place of the desktop, upgrades, wallpaper, bar, battery, income of 7 days
//   The model of the desktop is there for everybody while its owner is online. Whoever clicks it gets the own screen with the own account,
//   and the monitor of the model shines for the others (pcLamp). What others see of a laptop: 03_outside.js
// ============================================================================
var PC_BIG = 0.82, PC_LABELS = 48, PC_MESHES = 84;           // size compared with a phone, most name tags, most boxes
var PC_PINS = ["pc:web", "pc:net", "pc:files"], PC_LOGO = "grid-2";      // always on the task bar; sign of START
var PC_BAR_Y = -0.475, PC_START = "#4aa8ff";                  // color of a monitor that is on, for the others
var PC_APPS = [];                                            // in the order of the icons
var PC_WALLS = [["DARK BLUE", "ダークブルー", "#0f3a80", "#0b2a60", "#081b40"], ["CYBER", "サイバー", "#30085a", "#12305a", "#005a66"], ["MINIMAL", "ミニマル", "#4a515e", "#434a56", "#3c424d"], ["GAMING RGB", "ゲーミングRGB", "#8a1440", "#186a34", "#1640a0"]];
var PC_BARS = [["BLACK", "ブラック", "#11161f"], ["BLUE", "ブルー", "#0f2444"], ["WINE", "ワイン", "#351024"], ["GREEN", "グリーン", "#0c3024"]];
var PC_RGB = ["#3a4050", "#30e070", "#30a0ff", "#a050ff", "#ff40c0", "#ffd030"];      // light of the case at level 0 - 5
var PC_PARTS = [["CPU", "bolt", 400, "Work pay +10%", "仕事の報酬 +10%"], ["GPU", "gauge-high", 500, "BloxSweeper reward +10%", "マインスイーパーの報酬 +10%"], ["SSD", "layer-group", 300, "Room for 1 more BloxPaint picture", "ペイントの保存枠 +1"], ["RGB CASE", "rainbow", 250, "Light of the case, work +3%", "ケースの光、仕事 +3%"]];
var PC_COST = [1, 2, 4, 7, 12];

function isPcApp(id) { return String(id).indexOf("pc:") === 0; }
function pcApp(id, name, jp, icon, color, def) { def.id = "pc:" + id; def.name = name; def.jp = jp; def.sign = icon; def.iconColor = color; def.pc = def.realText = true; APP_REGISTRY[def.id] = def; if (id !== "home") PC_APPS.push(def); }

// ---- Data -------------------------------------------------------------------------
function PCD(pid) {
  var d = PD(pid), v, k, def;
  if (d.pc) return d.pc;
  v = dbGetJSON(pid, PHONE_CONFIG.DB_PC, null) || {}; def = { d: 0, l: 0, at: null, ud: [0, 0, 0, 0], ul: [0, 0, 0, 0], wall: 0, bar: 0, big: 0, bat: 100, bt: 0, inc: {}, sw: [0, 0, 0] };
  for (k in def) if (v[k] === undefined || v[k] === null) v[k] = def[k];
  k = Math.floor(v.pool || 0); d.pc = v;
  delete v.pool; delete v.mined; delete v.on;
  if (k) { d.bank += k; pcSave(pid); }                       // Crypto Miner is gone: what was still in its store
  return v;
}
function pcSave(pid) { var p = PCD(pid); dbSetP(pid, PHONE_CONFIG.DB_PC, JSON.stringify(p)); }
function pcStates(pid) { var d = PD(pid); return d.pcSt || (d.pcSt = { tabs: [] }); }      // the open windows are still there the next time
function pcHas(pid, kind) { return !!PCD(pid)[kind]; }
function pcKind(pid) { var ph = PHONES[pid]; return ph && ph.pc && pcHas(pid, ph.pc) ? ph.pc : pcHas(pid, "d") ? "d" : "l"; }      // whose parts count
function pcParts(pid, kind) { return PCD(pid)["u" + (kind || pcKind(pid))]; }
function pcMax(kind) { return kind === "d" ? 5 : 3; }
function pcPay(pid) { var u = pcParts(pid); return (pcKind(pid) === "d" ? 1.1 : 1) + u[0] * 0.1 + u[3] * 0.03; }
function pcSay(pid, en, jp, color) { pmsg(pid, "[PC] " + tl(pid, en, jp), color); }
function pcDay() { return Math.floor(Date.now() / 86400000); }
function pcIncome(pid, coins) {                              // for the chart of the last 7 days
  var I = PCD(pid).inc, day = pcDay(), k;
  I[day] = (I[day] || 0) + coins;
  for (k in I) if (k < day - 6) delete I[k];
  pcSave(pid);
}
function pcEarn(pid, coins, en, jp) {
  PD(pid).bank += coins; statAdd(pid, "earned", coins); ecoCredit(pid, coins); pcIncome(pid, coins);
  pcSay(pid, en + " +" + pfmt(coins) + " Coins (bank)", jp + " +" + pfmt(coins) + "コイン (銀行に入金)", "#ffd860"); pSound(pid, "big");
}
// Battery of the laptop: 30 minutes, full again after 5 minutes closed. Calculated from the time, nothing runs
function pcBat(pid) { var p = PCD(pid), ph = PHONES[pid]; return Math.max(0, Math.min(100, Math.floor(p.bat + (Date.now() - p.bt) / (ph && ph.pc === "l" ? -18000 : 3000)))); }

// ---- Buying, the item, opening ----------------------------------------------------------
function pcGive(pid, kind) {                                 // bought, or the item / the place again. -> 1 = done
  var p = PCD(pid), i, T = PHONE_CONFIG.PC_TYPES, name = PHONE_CONFIG.PC_NAMES[0];
  if (kind === "d") {
    if (p.d && pcPlace(pid)) return 1;                       // not at once when it is bought: the player chooses the place
    p.d = 1; pcSave(pid);
    pcSay(pid, "Look at a desk or a free floor and type /pc place", "机や空いた床を見て /pc place と入力すると設置できます", "#ffd860");
    return 1;
  }
  if (p.l && hasPhoneItem(pid, PHONE_CONFIG.PC_NAMES)) { pcSay(pid, "The Laptop is in your inventory. Hold it and right click.", "ノートPCは持ち物にあります。持って右クリックで開きます。"); return 1; }
  for (i = 0; i < T.length; i++) {
    try { api.giveItem(pid, T[i], 1, { customDisplayName: name }); } catch (e) { phoneError(e); continue; }
    p.l = 1; pcSave(pid);
    pcSay(pid, "You got a Laptop. Hold it, look at a desk or the floor and right click: it is put there and opens.", "ノートPC (Laptop) を受け取りました。持って机や床を見ながら右クリックすると、そこに置いて開きます。", "#80ff90");
    return 1;
  }
  return p.l;
}
// For a code block: givePC(myId, "laptop") or givePC(myId, "desktop"), with a price: givePC(myId, "laptop", 2500). true = the player has it now
globalThis.givePC = function (pid, kind, price) {
  var k = /^d/i.test(String(kind)) ? "d" : "l", p = PCD(pid), d = PD(pid), cost = p[k] ? 0 : Math.max(0, Math.floor(Number(price) || 0)), ok;
  if (d.coins < cost) { pcSay(pid, "Not enough Coins in the wallet: " + pfmt(cost), "財布のコインが足りません: " + pfmt(cost), "#ff8080"); return false; }
  if (k === "d" && p.d) { pcSay(pid, "You have a desktop PC. Look at a desk and type /pc place", "デスクトップPCは持っています。机を見て /pc place と入力すると置けます。"); return true; }
  ok = !!pcGive(pid, k);
  if (ok && cost) { d.coins -= cost; statAdd(pid, "spent", cost); markDirty(pid); }
  return ok;
};
// For a code block: giveCoins(myId, 1000). true = the Coins are in the wallet
globalThis.giveCoins = function (pid, n) {
  n = Math.floor(Number(n)); if (!(n > 0 && n < 1e12)) return false;
  PD(pid).coins += n; markDirty(pid); pSound(pid, "big");
  pmsg(pid, tl(pid, "+" + pfmt(n) + " Coins", pfmt(n) + "コインをもらいました"), "#80ff90"); return true;
};
function pcOpen(pid, kind, app) {
  if (kind === "l" && pcBat(pid) < 3) { pcSay(pid, "The battery is empty. It charges while the laptop is closed.", "バッテリー切れです。閉じている間に充電されます。", "#ffb060"); return null; }
  return openPhone(pid, app || "pc:home", kind);
}
function pcStarted(ph) { var p = PCD(ph.pid), b, h = ph.appState["pc:home"]; if (h) h.start = false; if (ph.pc === "l") { delete PHONES[ph.pid]; b = pcBat(ph.pid); PHONES[ph.pid] = ph; p.bat = b; p.bt = Date.now(); } else pcLamp(ph.desk = pcNear(ph.pid, 9)); pcSee(ph.pid, false); }
// Words are name tags: the game turns them toward the view, so on a screen that stands still they slide and lean while the player looks around.
// So the view stands still too (from the eyes, straight at the screen) and the mouse pointer clicks. It ends when the player walks away (1 block), and comes
// back with the next click on a button. /pc look: on | off
var PC_UP = 0.022;                                          // the words of the big screens stood this much too low (measured in a screenshot)
function pcLook(ph, on) {
  var pid = ph.pid, e = camEye(ph), o = { mode: "default", blendInMs: 200 };
  if (on ? ph.still || !ph.fix || PCD(pid).look : !ph.still) return;
  ph.still = on ? e : null;
  dbSetP(pid, PHONE_CONFIG.DB_CAM_VIEW, on ? "fov" : "");      // a new code run or the next join puts the view back
  if (on) { o.mode = "follow"; o.target = pid; o.anchor = "eye"; o.lookDirection = camDir(e, [ph.frame.ox, ph.frame.oy, ph.frame.oz]); o.playerFacing = "cursor"; }
  pOpt(pid, "gameCamera", o);
}
function pcClosed(ph) { pcLook(ph, false); var p = PCD(ph.pid); if (ph.pc === "l") { p.bat = pcBat(ph.pid); p.bt = Date.now(); } if (PENDING_CHAT[ph.pid] && PENDING_CHAT[ph.pid].pc) delete PENDING_CHAT[ph.pid]; pcSee(ph.pid, true); pcLamp(ph.desk, ph); pcSave(ph.pid); }
function pcCommand(pid, arg) {
  var ph = PHONES[pid];
  if (arg === "place") { if (!pcHas(pid, "d")) pcBuyFirst(pid); else if (!pcPlace(pid)) pcSay(pid, "No room there. Look at a desk or a free floor.", "そこには置けません。机や空いた床を見てください。", "#ffb060"); }
  else if (arg === "remove") pcRemove(pid);
  else if (arg === "item" && pcHas(pid, "l")) pcGive(pid, "l");
  else if (arg === "look") {
    var p = PCD(pid); p.look = p.look ? 0 : 1; pcSave(pid);
    if (ph && ph.pc) pcLook(ph, !p.look);
    pcSay(pid, "Mouse pointer: " + (p.look ? "off" : "on"), "マウス操作: " + (p.look ? "オフ" : "オン"));
  }
  else if (ph && ph.pc) closePhone(pid);
  else if (pcNear(pid, 6)) pcOpen(pid, "d");
  else if (pcHas(pid, "l")) pcOpen(pid, "l");
  else if (pcHas(pid, "d")) pcSay(pid, "Go to your desktop PC and right click it. /pc place puts it somewhere else.", "デスクトップPCの所へ行って右クリックしてください。/pc place で置き直せます。");
  else pcBuyFirst(pid);
}
function pcBuyFirst(pid) { pcSay(pid, "Buy a computer on the phone: Store > BLOZON (free) > PC SHOP", "スマホのストアで BLOZON (無料) を入れて「PCショップ」で購入できます", "#ffd860"); }
// Right click: on a desktop in the world, or with the laptop in the hand. true = it was for the PC
function pcClick(pid, target) {
  var ph = PHONES[pid], d = PD(pid), now = Date.now(), k, g, m, t, hit = PC_IDS[target], lap;
  if (ph && ph.pc && phoneGazeOn(ph)) return true;           // beside a button, but on the screen
  if (ph && !ph.pc) return false;
  g = !hit && phoneGaze(pid);
  for (k in PC_MODELS) if (g && !hit) { m = PC_MODELS[k].c; t = pRayBox(g.o, g.dir, [m[0], m[1] + 0.35, m[2]], 0.55, 0.36, 0.55); if (t >= 0 && t < 5) hit = k; }
  lap = !hit && heldIs(pid, PHONE_CONFIG.PC_NAMES);
  if (!hit && !lap) return false;
  if (now - d.lastClick < PHONE_CONFIG.CLICK_COOLDOWN_MS) return true;
  d.lastClick = now;
  if (ph) closePhone(pid);
  else if (hit) pcOpen(pid, "d");
  else if (pcHas(pid, "l")) pcOpen(pid, "l");
  else pcBuyFirst(pid);                                      // somebody else's laptop
  return true;
}

// ---- The desktop in the world: boxes that everybody sees -------------------------------------
var PC_MODELS = {}, PC_IDS = {};                             // pid -> { ids, c: place }; mesh -> pid of the owner
function pcModelIds(pid) { return PC_MODELS[pid] ? PC_MODELS[pid].ids : []; }
function pcModelEnd(pid) {
  var L = pcModelIds(pid), i;
  for (i = 0; i < L.length; i++) pcModelDrop(L[i]);
  delete PC_MODELS[pid];
}
function pcModelDrop(id) { delete PC_IDS[id]; PMESH_COUNT = Math.max(0, PMESH_COUNT - 1); apiTry("deleteMeshEntity", id); }
function pcModel(pid) {
  var p = PCD(pid), a = p.at, lv = p.ud[3], glow = PC_RGB[lv], M, B, k;
  pcModelEnd(pid);
  if (!p.d || !a || PMESH_COUNT > PHONE_CONFIG.TOTAL_MESH_LIMIT - 60) return;
  M = PC_MODELS[pid] = { ids: [], c: a, fr: phoneFrame(a[0], a[1], a[2], a[3], a[4]), pid: pid };
  // right, up (bottom of the box), front, width, height, depth, color, shines
  B = [[-0.12, 0.13, -0.12, 0.86, 0.5, 0.05, "#1c1d22"], [-0.12, 0.155, -0.09, 0.81, 0.45, 0.02, "#0a0c11"], [-0.12, 0.02, -0.14, 0.09, 0.14, 0.05, "#33353d"], [-0.12, 0, -0.1, 0.34, 0.025, 0.2, "#33353d"], [-0.18, 0, 0.22, 0.52, 0.03, 0.17, "#2a2c33"], [0.2, 0, 0.23, 0.07, 0.035, 0.11, "#2a2c33"], [0.5, 0, -0.06, 0.2, 0.52, 0.44, "#17181c"], [0.5, 0.05, 0.165, 0.03, 0.42, 0.01, glow, 1]];
  if (lv > 1) B.push([-0.18, 0.03, 0.22, 0.47, 0.008, 0.12, glow, 1]);
  if (lv > 3) B.push([0.5, 0.52, -0.06, 0.16, 0.012, 0.36, lv > 4 ? "#ff40c0" : glow, 1]);
  B.forEach(function (q) { pcModelBox(M, q); });
  pcLamp(pid);
  for (k in PHONES) if (PHONES[k].pc) pcSee(PHONES[k].pid, false);
}
function pcModelBox(M, q) {
  var side = Math.abs(M.fr.Fx) > 0.5, w = phoneToWorld(M.fr, q[0], q[1], q[2]);
  var o = { width: side ? q[5] : q[3], height: q[4], depth: side ? q[3] : q[5], diffuseColor: pColor(q[6]), emissiveColor: pColor(q[7] ? q[6] : pShade(q[6], 0.4)), hideDist: 40, interactable: true, interactionPrompt: "PC" };
  var id = apiTry("attemptCreateMeshEntity", "Box", o, "");
  if (id === null || id === undefined) return null;
  PMESH_COUNT++; M.ids.push(id); PC_IDS[id] = M.pid;
  psafe(function () { api.setPosition(id, w[0], w[1] + (PHONE_CONFIG.MESH_ANCHOR === "bottom" ? 0 : q[4] / 2), w[2]); api.setTargetedPlayerSettingForEveryone(id, "canAttack", false); }, null);
  return id;
}
// Somebody works at this desktop: its monitor shines (no picture: what is on the screen stays private). gone: this one is just closing
function pcLamp(k, gone) {
  var M = PC_MODELS[k], on = false, x, id;
  if (!M) return;
  for (x in PHONES) if (PHONES[x] !== gone && PHONES[x].desk === k) on = true;
  if (on === !!M.lamp) return;
  id = M.lamp; M.lamp = on ? pcModelBox(M, [-0.12, 0.16, -0.078, 0.8, 0.44, 0.006, PC_START, 1]) : null;
  if (on) { if (M.lamp) for (x in PHONES) if (PHONES[x].pc) pEnt(PHONES[x].pid, M.lamp, "canSee", false); return; }
  M.ids = M.ids.filter(function (q) { return q !== id; }); pcModelDrop(id);
}
function pcSee(pid, on) { for (var k in PC_MODELS) PC_MODELS[k].ids.forEach(function (id) { pEnt(pid, id, "canSee", on); }); }      // while the big screen is open, nothing stands in it
function pcNear(pid, far) {                                   // the nearest desktop: its owner, or null
  var p = camPos(pid), k, c, f, best = null;
  for (k in PC_MODELS) { c = PC_MODELS[k].c; f = p ? Math.abs(c[0] - p[0]) + Math.abs(c[1] - p[1]) + Math.abs(c[2] - p[2]) : far; if (f < far) { far = f; best = k; } }
  return best;
}
function pcPlace(pid) {                                      // on the block the player looks at
  var a = phoneSpot(pid, 6, 0), f = phoneFacing(pid).f, p = PCD(pid);
  if (!a) return false;
  p.at = [a[0], a[1], a[2], -f[0], -f[1]]; pcSave(pid); pcModel(pid);
  pcSay(pid, "The desktop PC stands here now. Right click it to start.", "デスクトップPCを設置しました。右クリックで起動します。", "#80ff90");
  return true;
}
function pcRemove(pid) { var p = PCD(pid); if (!p.at) return; p.at = null; pcSave(pid); pcModelEnd(pid); pcSay(pid, "The desktop PC is put away. /pc place sets it up again.", "デスクトップPCを撤去しました。/pc place で再設置できます。"); }
function pcJoin(pid) { if (PCD(pid).at) pcModel(pid); if (PCD(pid).l && hasPhoneItem(pid, PHONE_CONFIG.PC_NAMES) === false) pcGive(pid, "l"); }
function pcLeave(pid) { outEnd(pid); pcModelEnd(pid); if (PPD[pid] && PPD[pid].pc) pcSave(pid); }

// ---- Body and screen ----------------------------------------------------------------------------
function pcChrome(ph, add) {
  var u = pcParts(ph.pid, ph.pc), glow = PC_RGB[u[3]], desk = ph.pc === "d", c = desk ? "#1c1d22" : "#8a909c";
  ph.max = Math.min(ph.max, PC_MESHES);
  add(privateBox(ph, 0, 0, 0.005, 1.91, 1.105, 0.05, c, null, null, pShade(c, 0.6)));
  add(privateBox(ph, 0, 0, 0.032, 1.86, 1.055, 0.008, "#07080a", null, null, "#020203"));
  if (desk) {
    add(privateBox(ph, 0, -0.62, -0.02, 0.2, 0.14, 0.04, "#2c2e36", null, null, "#16171b")); add(privateBox(ph, 0, -0.7, 0.05, 0.62, 0.03, 0.26, "#2c2e36", null, null, "#16171b"));
    if (u[3]) add(privateBox(ph, 0, -0.5415, 0.034, 1.88, 0.012, 0.01, glow, null, null, glow));
  } else {                                                   // the flat half toward the player, with a touch pad
    add(privateBox(ph, 0, -0.585, 0.235, 1.96, 0.035, 0.49, c, null, null, pShade(c, 0.6))); add(privateBox(ph, 0, -0.566, 0.405, 0.5, 0.006, 0.11, "#6a6f7c", null, null, "#454954"));
  }
  // The keyboard, only to look at: one light board, the dark lines on it (pcKeys) make the keys
  var K = pcKeyAt(ph);
  add(privateBox(ph, 0, K.y, K.z, K.w, 0.02, 0.26, "#a9aebb", null, null, "#6d717d"));
}
function pcKeyAt(ph) { return ph.pc === "d" ? { y: -0.7, z: 0.42, w: 1.3 } : { y: -0.56, z: 0.185, w: 1.74 }; }
function pcKeys(ph) {                                        // after the screen: 3 lines across, then as many columns as there is room for. RGB: the lines shine
  var K = pcKeyAt(ph), ink = pcParts(ph.pid, ph.pc)[3], n = PHONE_CONFIG.HARD_MESHES - 6 - phoneBoxes(ph), i, q;
  n = n < 0 ? n : n > 10 ? 11 : n > 5 ? 6 : 0;
  if (ph.keyApp === ph.app) n = Math.min(n, ph.keyN);       // a chart that changes all the time: the keys do not come and go
  ph.keyApp = ph.app; ph.keyN = n;
  if (n < 0 || PMESH_COUNT > PHONE_CONFIG.TOTAL_MESH_LIMIT - 100) return;
  ink = ink ? PC_RGB[ink] : "#15161b";
  for (i = -3; i < n; i++) {                                 // the last box: the space bar
    q = i >= 0 && i === n - 1 ? [0, K.y + 0.008, K.z + 0.0985, K.w * 0.4, 0.024, 0.05, "#a9aebb", null, null, "#6d717d"]
      : i < 0 ? [0, K.y + 0.011, K.z + (i + 2) * 0.065, K.w, 0.006, 0.012, ink, null, null, ink] : [K.w * ((i + 1) / n - 0.5), K.y + 0.011, K.z, 0.012, 0.006, 0.26, ink, null, null, ink];
    if ((q = privateBox(ph, ...q)) !== null) { PMESH[q].key = 1; ph.content.push(q); ph.nKeys++; }
  }
}
function pcKeyGive(ph) {                                     // the screen gets a new box: is there room beside the keys?
  for (var L = ph.content, i = L.length; i-- && ph.nKeys && phoneBoxes(ph) + ph.nKeys >= PHONE_CONFIG.HARD_MESHES;) if (PMESH[L[i]] && PMESH[L[i]].key) { pDelete(L[i]); L.splice(i, 1); ph.nKeys--; }
}
// One line of text, never wider than max
function pcT(ui, x, y, size, s, color, align, max) { var em = snsEm(s); ui.line(x, y, max ? Math.min(size, max / em) : size, s, color || "#ffffff", align || "left", em); }
function pcBtn(ui, x, y, w, h, color, s, id, ink, prompt) {
  var b = ui.button(x, y, w, h, color, prompt || "[" + s.replace(/[\ue000-\uefff] ?/g, "") + "]", id, null);
  pcT(ui, x, y, Math.min(0.056, h * 0.6), s, ink, "center", w * 0.92);
  promptShort(PHONES[ui.pid], PMESH[b]);
}
function pcPart(ui, x, y, w, h, color, dz) { return ui.part(x, y, w, h, color, dz === undefined ? -0.004 : dz, 0.006, color); }
function pcInk(pid, a) { return glyphInk(pid, a.sign); }
function pcPicture(ui, x, y, s, kind) {                      // small picture for the shop
  if (kind.charAt(0) === "v") vmPicture(ui, x, y, s, Number(kind.slice(1)));
  else if (kind === "d") { pcPart(ui, x - s * 0.1, y + s * 0.12, s * 0.7, s * 0.46, "#4a5060", 0.016); pcPart(ui, x - s * 0.1, y + s * 0.12, s * 0.6, s * 0.36, "#4aa8ff", 0.022); pcPart(ui, x - s * 0.1, y - s * 0.2, s * 0.14, s * 0.2, "#4a5060", 0.016); pcPart(ui, x + s * 0.4, y, s * 0.2, s * 0.66, "#a050ff", 0.016); }
  else { pcPart(ui, x, y + s * 0.08, s * 0.76, s * 0.52, "#4a5060", 0.016); pcPart(ui, x, y + s * 0.08, s * 0.66, s * 0.42, "#4aa8ff", 0.022); pcPart(ui, x, y - s * 0.24, s * 0.98, s * 0.1, "#c8ccd6", 0.016); }
}
function pcStatus(pid) {
  var ph = PHONES[pid], d = PD(pid);
  return glyphInk(pid, "coins") + (d.coins < 1e6 ? pfmt(d.coins) : shortNum(d.coins)) + "  " + glyphInk(pid, "wifi") + "Wi-Fi  " + (ph.pc === "l" ? "BAT " + pcBat(pid) + "%" : "AC") + (APP_REGISTRY[ph.app].few ? "  " + phoneClock(pid) : "");
}
function pcTray(pid) {                                       // the time, and the date under it: [text, height of the letters, up]
  var D = dayDate(Math.floor(zoneMinutes(phoneZone(pid), Date.now()) / 1440)), z = function (n) { return (n < 10 ? "0" : "") + n; };
  return [[phoneClock(pid), 0.037, 0.018], [D[0] + "/" + z(D[1]) + "/" + z(D[2]), 0.029, -0.02]];
}
function pcStatusDraw(ph) { var s = pcStatus(ph.pid), em = snsEm(s), few = APP_REGISTRY[ph.app].few, z = few ? Math.min(0.04, 0.63 / em) : Math.min(0.037, 0.44 / em), T = pcTray(ph.pid);      // few: all in one name tag
  if (few) { ph.statTime = T[0][0]; ph.trayIds = null; } else if (ph.statTime !== T[0][0] || !ph.trayIds) { ph.statTime = T[0][0]; ph.trayIds = T.map(function (q) { return drawLabel(ph, 0.828, PC_BAR_Y + q[2], snsEm(q[0]) * q[1], q[1], q[0], null, "#ffffff", true); }); }
  if (ph.statId && PMESH[ph.statId]) return;
  ph.statText = s; ph.statId = drawLabel(ph, (few ? 0.905 : 0.738) - em * z / 2, PC_BAR_Y, em * z, z, s, null, ph.pc === "l" && pcBat(ph.pid) < 15 ? "#ff9a9a" : "#ffffff", true); }
function pcTick(ph) {                                        // twice per second
  var pid = ph.pid;
  if (ph.pc === "l" && pcBat(pid) < 1) { closePhone(pid, true); pcSay(pid, "The battery is empty.", "バッテリーが切れました。", "#ffb060"); return; }
  if (ph.pc === "d" && !pcNear(pid, 9)) { closePhone(pid, true); pcSay(pid, "Too far away from the desktop PC.", "デスクトップPCから離れたので終了しました。", "#ffb060"); return; }
  var ui = makeUI(ph), time = ph.statTime !== phoneClock(pid), out = function (id) { if (id && PMESH[id]) ui.remove(id); };
  if (!time && ph.statText === pcStatus(pid)) return;
  if (ph.statText !== pcStatus(pid)) { out(ph.statId); ph.statId = null; }
  if (time) { (ph.trayIds || []).forEach(out); ph.trayIds = null; }
  pcStatusDraw(ph);
}
function pcDraw(ph, ui, app) {
  var pid = ph.pid, t = ui.t, p = PCD(pid), T = ph.appState.tabs, W = PC_WALLS[p.wall], bar = PC_BARS[p.bar][2], show, i, a, on, home = ph.app === "pc:home", few = app.few, c, x;
  ui.state.g = {};
  if (!home && ((i = T.indexOf(ph.app)) < 0 || i < T.length - 3)) { if (i >= 0) T.splice(i, 1); T.push(ph.app); }      // the open one is always seen
  ph.statId = ph.trayIds = null; pcStatusDraw(ph);
  // task bar: dark glass with a light line on top. START, search, pinned apps and open windows, tray
  pcPart(ui, 0, PC_BAR_Y, 1.86, 0.085, bar, -0.006); if (!few) pcPart(ui, 0, PC_BAR_Y + 0.0415, 1.86, 0.004, "#5b6983", -0.004);
  c = tagInk("#ffffff"); on = home && ui.state.start;
  pcBtn(ui, -0.828, PC_BAR_Y, 0.19, 0.068, on ? "#3a4560" : bar, tagInk("#5ab8ff") + glyphInk(pid, PC_LOGO) + c + t("Start", "スタート"), "start", null, "[START]");
  if (!few) pcBtn(ui, -0.638, PC_BAR_Y, 0.174, 0.058, pMix(bar, "#ffffff", 0.13), tagInk("#c3ccd8") + glyphInk(pid, "magnifying-glass") + t("Search", "検索"), "find");
  show = few ? [ph.app] : PC_PINS.slice();                   // few: an app that needs the boxes for itself. Pinned apps keep their place
  for (a = few ? [] : T.slice(-3).filter(function (q) { return PC_PINS.indexOf(q) < 0; }), i = 2; show.length + a.length > 3 && i >= 0; i--) if (T.slice(-3).indexOf(show[i]) < 0) show.splice(i, 1);
  show = show.concat(a);
  for (i = 0; i < show.length; i++) {
    a = APP_REGISTRY[show[i]]; on = ph.app === a.id; x = (few ? -0.595 : -0.418) + i * 0.262;
    pcBtn(ui, x, PC_BAR_Y, 0.255, 0.068, on ? pMix(bar, "#ffffff", 0.2) : bar, tagInk(pMix(a.iconColor, "#ffffff", 0.35)) + pcInk(pid, a) + c + appWord(pid, a), "tb:" + a.id);      // not "go:": the icon on the desktop would get the bright edge too
    if (T.indexOf(a.id) >= 0) pcPart(ui, x, PC_BAR_Y - 0.036, on ? 0.09 : 0.035, 0.007, on ? "#5ab0ff" : "#8fa0bc", 0.018);      // it runs
  }
  if (home) {
    if ((a = artWall(pid, "pc"))) { pcPart(ui, 0, 0.0425, 1.86, 0.951, artBack(a), -0.0105); drawPhoto(ui, a, 0.39, 0.0425, 0.945, { max: 40, dz: -0.0095 }); pcPart(ui, -0.53, 0.0425, 0.8, 0.945, "#141a26", -0.0085); }
    else for (i = 0; i < 3; i++) pcPart(ui, 0, 0.36 - i * 0.3167, 1.86, 0.3168, W[2 + i], -0.0095);
  } else {                                                   // a window: shadow, light edge, panel, title bar with [_] [口] [X]
    if (!few) pcPart(ui, 0, 0.0425, 1.86, 0.951, pShade(W[3], 0.4), -0.0095);      // the wallpaper around it, in the shadow
    pcPart(ui, 0, 0.0445, 1.838, 0.934, "#5b6983", -0.0085); pcPart(ui, 0, 0.0065, 1.828, 0.848, "#10141c", -0.0075); pcPart(ui, 0, 0.47, 1.828, 0.074, "#222a3a", -0.0065);
    a = app.tab && app.tab(ui.state, t);                     // like a browser: the title is a tab that belongs to the bar below
    if (a) { pcPart(ui, -0.6, 0.466, 0.62, 0.066, "#3a4458", -0.0055); pcPart(ui, 0, 0.385, 1.828, 0.098, "#3a4458", -0.0055); }
    pcPart(ui, -0.88, 0.47, 0.054, 0.054, app.iconColor, 0);
    pcT(ui, -0.88, 0.47, 0.034, pcInk(pid, app) || appWord(pid, app).charAt(0), "#ffffff", "center"); pcT(ui, -0.84, 0.47, 0.046, a || appName(pid, app), "#ffffff", "left", a ? 0.52 : 1.2);
    [["_", "min", "#303a4e", "[_] Minimize", "[_] 最小化"], ["口", "big", "#303a4e", "[口] Bigger / smaller", "[口] 大きく / 元に戻す"], ["X", "shut", "#c42b2b", "[X] Close the window", "[X] ウィンドウを閉じる"]].forEach(function (q, k) {
      pcBtn(ui, 0.655 + k * 0.102, 0.47, 0.096, 0.056, q[2], q[0], q[1], null, t(q[3], q[4]));
    });
  }
  app.render(pid, ui);
}
function pcPress(ph, b) {                                    // buttons of the system
  var pid = ph.pid, T = ph.appState.tabs, i, h = ph.appState["pc:home"] || (ph.appState["pc:home"] = {});
  if (b === "find") { h.start = false; phoneOpenApp(pid, "pc:net"); phonePressBtn(pid, "url"); return true; }      // search = the address line of the browser
  if (b === "start") h.start = ph.app !== "pc:home" || !h.start; else if (b === "min") h.start = false;
  else if (b === "big") { PCD(pid).big = PCD(pid).big ? 0 : 1; pcSave(pid); ph.big = phoneBig(pid, ph.app); setPhoneNear(ph, ph.fit); phoneOpenApp(pid, ph.app); return true; }
  else if (b === "shut") { if ((i = T.indexOf(ph.app)) >= 0) T.splice(i, 1); h.start = false; }
  else if (b === "cfg") { (ph.appState["pc:files"] = ph.appState["pc:files"] || {}).tab = "set"; h.start = false; phoneOpenApp(pid, "pc:files"); return true; }
  else if (/^(go|tb):/.test(b)) { h.start = false; phoneOpenApp(pid, b.slice(3)); return true; }
  else return false;
  phoneOpenApp(pid, "pc:home");
  return true;
}
pcApp("home", "Desktop", "デスクトップ", "house", "#1f5fd0", {
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, i, a, x, y, d = PD(pid);
    if (st.start) {
      pcPart(ui, -0.455, -0.017, 0.93, 0.82, "#5b6983", -0.005); pcPart(ui, -0.455, -0.017, 0.92, 0.81, "#1b2130", -0.003); pcPart(ui, -0.455, -0.367, 0.92, 0.11, "#121722", 0);
      ui.button(-0.455, 0.325, 0.84, 0.08, "#0d111a", t("[Search]", "[検索]"), "find", null); pcT(ui, -0.86, 0.325, 0.042, glyphInk(pid, "magnifying-glass") + t("Search pages and words", "ページや言葉を検索"), "#aab6c8", "left", 0.78);
      pcT(ui, -0.86, 0.25, 0.04, t("Pinned", "ピン留め済み"), "#ffffff");
      for (i = 0; i < PC_APPS.length; i++) {                 // a tile: sign, word
        a = PC_APPS[i]; x = -0.8 + i % 5 * 0.1725; y = 0.135 - Math.floor(i / 5) * 0.235;
        ui.icon(x, y, 0.11, 0, a.iconColor, "[" + appName(pid, a) + "]", "go:" + a.id);
        if (ui.glyph(x, y, 0.068, a.sign) === null) pcT(ui, x, y, 0.07, appWord(pid, a).charAt(0), "#ffffff", "center");
        pcT(ui, x, y - 0.083, 0.038, appWord(pid, a), "#ffffff", "center", 0.166);
      }
      pcT(ui, -0.88, -0.367, 0.044, tagInk("#5ab8ff") + glyphInk(pid, "user") + tagInk("#ffffff") + pname(pid), "#ffffff", "left", 0.24);
      pcBtn(ui, -0.435, -0.367, 0.3, 0.075, "#2b3446", glyphInk(pid, "gear") + t("Settings", "PC設定"), "cfg");
      pcBtn(ui, -0.145, -0.367, 0.26, 0.075, "#a02828", glyphInk(pid, "power-off") + t("Power off", "電源を切る"), "__close");
    } else for (i = 0; i < PC_APPS.length; i++) {
      a = PC_APPS[i]; x = -0.79 + Math.floor(i / 4) * 0.25; y = 0.42 - i % 4 * 0.228;
      ui.icon(x, y, 0.12, 0, a.iconColor, "[" + appName(pid, a) + "]", "go:" + a.id);
      if (ui.glyph(x, y, 0.075, a.sign) === null) pcT(ui, x, y, 0.075, appWord(pid, a).charAt(0), "#ffffff", "center");
      pcT(ui, x, y - 0.088, 0.044, appWord(pid, a), "#ffffff", "center", 0.24);
    }
    st.clock = phoneClock(pid); if (artWall(pid, "pc")) return;                      // an own picture as wallpaper: nothing in front of it
    pcT(ui, 0.47, 0.3, 0.2, phoneClock(pid), "#ffffff", "center");
    pcT(ui, 0.47, 0.15, 0.06, homeDate(pid), "#ffffff", "center", 0.9);
    pcPart(ui, 0.47, -0.13, 0.87, 0.32, "#5b6983", -0.005); pcPart(ui, 0.47, -0.13, 0.86, 0.31, "#141a26");
    pcT(ui, 0.08, -0.03, 0.05, glyphInk(pid, "coins") + t("Wallet  ", "財布  ") + pfmt(d.coins) + coinWord(pid), "#ffd860", "left", 0.8);
    pcT(ui, 0.08, -0.13, 0.05, glyphInk(pid, "store") + t("Bank  ", "銀行  ") + pfmt(d.bank) + coinWord(pid), "#ffffff", "left", 0.8);
    pcT(ui, 0.08, -0.23, 0.05, glyphInk(pid, "gauge-high") + t("Stocks  ", "株  ") + pfmt(Math.round(stockValue(pid))) + coinWord(pid), "#8fe0ff", "left", 0.8);
  },
  onTick: function (pid, ui) { if (ui.state.clock !== phoneClock(pid)) ui.refresh(); }
});

// ---- What goes on without a screen: every 5 seconds ---------------------------------------------
var PC_WORLD_AT = 0;
function pcWorld(now) {
  var k, p, pid;
  if (now - PC_WORLD_AT < 5000) return;
  PC_WORLD_AT = now; netFlush(now);
  for (k in PPD) {
    if (!(pid = PPD[k].pid)) continue;
    p = PCD(pid);
    if (p.at && !PC_MODELS[pid]) pcModel(pid);               // there was no room for it before
    if (now - (PPD[k].pcAt || 0) > 30000) { PPD[k].pcAt = now; netRanks(pid); }
  }
}
