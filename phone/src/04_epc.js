// ============================================================================
// 04_epc.js  -  The computer: desktop PC (stands in the world) and laptop (item), both with a wide 16:9 screen
// ----------------------------------------------------------------------------
//   The screen is a "phone" with ph.pc = "d" (desktop) or "l" (laptop): it stands in PHONES like every phone, so there is only one of
//   the two at a time, its meshes are private and follow the eyes, clicks work the same and closing deletes everything.
//   Its apps are in APP_REGISTRY as "pc:..." (pcApp), not in APP_ORDER: phone and App Store do not show them.
//   Coins, bank, stocks, SNS, photos and videos are those of the phone.
//   Bought in BLOZON > PC SHOP.  /pc   /pc place | remove | item
//   Saved per player in DB_PC (PCD): what is owned, place of the desktop, upgrades, wallpaper, bar, battery, mining, income of 7 days
//   The model of the desktop is there for everybody while its owner is online. Whoever clicks it gets the own screen with the own account.
// ============================================================================
var PC_BIG = 0.82, PC_LABELS = 42, PC_MESHES = 84;           // size compared with a phone, most name tags, most boxes
var PC_BAR_Y = -0.475, PC_BLACK = "#0b0c10";
var PC_APPS = [];                                            // in the order of the icons
var PC_WALLS = [["DARK BLUE", "ダークブルー", "#0f3a80", "#0b2a60", "#081b40"], ["CYBER", "サイバー", "#30085a", "#12305a", "#005a66"], ["MINIMAL", "ミニマル", "#4a515e", "#434a56", "#3c424d"], ["GAMING RGB", "ゲーミングRGB", "#8a1440", "#186a34", "#1640a0"]];
var PC_BARS = [["BLACK", "ブラック", "#17181e"], ["BLUE", "ブルー", "#12305c"], ["WINE", "ワイン", "#4a1230"], ["GREEN", "グリーン", "#0f4230"]];
var PC_RGB = ["#3a4050", "#30e070", "#30a0ff", "#a050ff", "#ff40c0", "#ffd030"];      // light of the case at level 0 - 5
var PC_PARTS = [["CPU", "bolt", 400, "Work pay +10%, mining +3", "仕事の報酬 +10%、採掘 +3"], ["GPU", "gauge-high", 500, "Mining +6, ads +10%", "採掘 +6、広告 +10%"], ["SSD", "layer-group", 300, "Mining store +100, ads +5%", "採掘の保管 +100、広告 +5%"], ["RGB CASE", "rainbow", 250, "Light of the case, work +3%", "ケースの光、仕事 +3%"]];
var PC_COST = [1, 2, 4, 7, 12];

function isPcApp(id) { return String(id).indexOf("pc:") === 0; }
function pcApp(id, name, jp, icon, color, def) { def.id = "pc:" + id; def.name = name; def.jp = jp; def.sign = icon; def.iconColor = color; def.pc = def.realText = true; APP_REGISTRY[def.id] = def; if (id !== "home") PC_APPS.push(def); }

// ---- Data -------------------------------------------------------------------------
function PCD(pid) {
  var d = PD(pid), v, k, def;
  if (d.pc) return d.pc;
  v = dbGetJSON(pid, PHONE_CONFIG.DB_PC, null) || {}; def = { d: 0, l: 0, at: null, ud: [0, 0, 0, 0], ul: [0, 0, 0, 0], wall: 0, bar: 0, on: 0, pool: 0, mined: 0, bat: 100, bt: 0, inc: {}, day: 0, ads: 0 };
  for (k in def) if (v[k] === undefined || v[k] === null) v[k] = def[k];
  return (d.pc = v);
}
function pcSave(pid) { var p = PCD(pid); dbSetP(pid, PHONE_CONFIG.DB_PC, JSON.stringify(p)); }
function pcStates(pid) { var d = PD(pid); return d.pcSt || (d.pcSt = { tabs: [] }); }      // the open windows are still there the next time
function pcHas(pid, kind) { return !!PCD(pid)[kind]; }
function pcKind(pid) { var ph = PHONES[pid]; return ph && ph.pc && pcHas(pid, ph.pc) ? ph.pc : pcHas(pid, "d") ? "d" : "l"; }      // whose parts count
function pcParts(pid, kind) { return PCD(pid)["u" + (kind || pcKind(pid))]; }
function pcMax(kind) { return kind === "d" ? 5 : 3; }
function pcHash(pid) { var k = pcKind(pid), u = pcParts(pid, k); return pcHas(pid, k) ? (k === "d" ? 12 : 8) + u[0] * 3 + u[1] * 6 : 0; }      // a tenth of it = Coins per minute
function pcRoom(pid) { return 100 + pcParts(pid)[2] * 100; }
function pcAds(pid) { var u = pcParts(pid); return (pcKind(pid) === "d" ? 1.2 : 1) + u[1] * 0.1 + u[2] * 0.05; }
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
  PD(pid).bank += coins; statAdd(pid, "earned", coins); pcIncome(pid, coins);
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
    pcSay(pid, "You got a Laptop. Hold it and right click to open it anywhere.", "ノートPC (Laptop) を受け取りました。持って右クリックで、どこでも開けます。", "#80ff90");
    return 1;
  }
  return p.l;
}
function pcOpen(pid, kind, app) {
  if (kind === "l" && pcBat(pid) < 3) { pcSay(pid, "The battery is empty. It charges while the laptop is closed.", "バッテリー切れです。閉じている間に充電されます。", "#ffb060"); return null; }
  return openPhone(pid, app || "pc:home", kind);
}
function pcStarted(ph) { var p = PCD(ph.pid), b, h = ph.appState["pc:home"]; if (h) h.start = false; if (ph.pc === "l") { delete PHONES[ph.pid]; b = pcBat(ph.pid); PHONES[ph.pid] = ph; p.bat = b; p.bt = Date.now(); } pcSee(ph.pid, false); }
function pcClosed(ph) { var p = PCD(ph.pid); if (ph.pc === "l") { p.bat = pcBat(ph.pid); p.bt = Date.now(); } if (PENDING_CHAT[ph.pid] && PENDING_CHAT[ph.pid].pc) delete PENDING_CHAT[ph.pid]; pcSee(ph.pid, true); pcSave(ph.pid); }
function pcCommand(pid, arg) {
  var ph = PHONES[pid];
  if (arg === "place") { if (!pcHas(pid, "d")) pcBuyFirst(pid); else if (!pcPlace(pid)) pcSay(pid, "No room there. Look at a desk or a free floor.", "そこには置けません。机や空いた床を見てください。", "#ffb060"); }
  else if (arg === "remove") pcRemove(pid);
  else if (arg === "item" && pcHas(pid, "l")) pcGive(pid, "l");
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
  for (i = 0; i < L.length; i++) (function (id) { delete PC_IDS[id]; PMESH_COUNT = Math.max(0, PMESH_COUNT - 1); psafe(function () { api.deleteMeshEntity(id); }, null); })(L[i]);
  delete PC_MODELS[pid];
}
function pcModel(pid) {
  var p = PCD(pid), a = p.at, lv = p.ud[3], glow = PC_RGB[lv], W = PC_WALLS[p.wall], M, i, fr, side, B, k;
  pcModelEnd(pid);
  if (!p.d || !a || PMESH_COUNT > PHONE_CONFIG.TOTAL_MESH_LIMIT - 60) return;
  M = PC_MODELS[pid] = { ids: [], c: a }; fr = phoneFrame(a[0], a[1], a[2], a[3], a[4]); side = Math.abs(a[3]) > 0.5;
  // right, up (bottom of the box), front, width, height, depth, color, shines
  B = [[-0.12, 0.13, -0.12, 0.86, 0.5, 0.05, "#1c1d22"], [-0.12, 0.155, -0.09, 0.81, 0.45, 0.02, W[2], 1], [-0.12, 0.02, -0.14, 0.09, 0.14, 0.05, "#33353d"], [-0.12, 0, -0.1, 0.34, 0.025, 0.2, "#33353d"], [-0.18, 0, 0.22, 0.52, 0.03, 0.17, "#2a2c33"], [0.2, 0, 0.23, 0.07, 0.035, 0.11, "#2a2c33"], [0.5, 0, -0.06, 0.2, 0.52, 0.44, "#17181c"], [0.5, 0.05, 0.165, 0.03, 0.42, 0.01, glow, 1]];
  if (lv > 1) B.push([-0.18, 0.03, 0.22, 0.47, 0.008, 0.12, glow, 1]);
  if (lv > 3) B.push([0.5, 0.52, -0.06, 0.16, 0.012, 0.36, lv > 4 ? "#ff40c0" : glow, 1]);
  for (i = 0; i < B.length; i++) {
    k = B[i];
    (function (q, w) {
      var o = { width: side ? q[5] : q[3], height: q[4], depth: side ? q[3] : q[5], diffuseColor: pColor(q[6]), emissiveColor: pColor(q[7] ? q[6] : pShade(q[6], 0.4)), hideDist: 40, interactable: true, interactionPrompt: "PC" };
      var id = psafe(function () { return api.attemptCreateMeshEntity("Box", o, ""); }, null);
      if (id === null || id === undefined) return;
      PMESH_COUNT++; M.ids.push(id); PC_IDS[id] = pid;
      psafe(function () { api.setPosition(id, w[0], w[1] + (PHONE_CONFIG.MESH_ANCHOR === "bottom" ? 0 : q[4] / 2), w[2]); api.setTargetedPlayerSettingForEveryone(id, "canAttack", false); }, null);
    })(k, phoneToWorld(fr, k[0], k[1], k[2]));
  }
  for (k in PHONES) if (PHONES[k].pc) pcSee(PHONES[k].pid, false);
}
function pcSee(pid, on) { for (var k in PC_MODELS) PC_MODELS[k].ids.forEach(function (id) { pEnt(pid, id, "canSee", on); }); }      // while the big screen is open, nothing stands in it
function pcNear(pid, far) { var p = camPos(pid), k, c; for (k in PC_MODELS) { c = PC_MODELS[k].c; if (p && Math.abs(c[0] - p[0]) + Math.abs(c[1] - p[1]) + Math.abs(c[2] - p[2]) < far) return true; } return false; }
function pcPlace(pid) {                                      // on the block the player looks at
  var g = phoneGaze(pid), f, t, x, y, z, was = null, n, p = PCD(pid), free = function (y) { return /^(air)?$/i.test(blockAt(x, y, z)); };
  for (t = 0.4; g && t < 6; t += 0.1) {
    x = Math.floor(g.o[0] + g.dir[0] * t); y = Math.floor(g.o[1] + g.dir[1] * t); z = Math.floor(g.o[2] + g.dir[2] * t);
    if (free(y)) { was = [x, y, z]; continue; }
    if (free(y + 1)) y++; else if (was) { x = was[0]; y = was[1]; z = was[2]; for (n = 0; n < 4 && free(y - 1); n++) y--; if (n > 3) return false; } else return false;
    f = phoneFacing(pid).f;
    p.at = [x + 0.5, y, z + 0.5, -f[0], -f[1]]; pcSave(pid); pcModel(pid);
    pcSay(pid, "The desktop PC stands here now. Right click it to start.", "デスクトップPCを設置しました。右クリックで起動します。", "#80ff90");
    return true;
  }
  return false;
}
function pcRemove(pid) { var p = PCD(pid); if (!p.at) return; p.at = null; pcSave(pid); pcModelEnd(pid); pcSay(pid, "The desktop PC is put away. /pc place sets it up again.", "デスクトップPCを撤去しました。/pc place で再設置できます。"); }
function pcJoin(pid) { if (PCD(pid).at) pcModel(pid); if (PCD(pid).l && hasPhoneItem(pid, PHONE_CONFIG.PC_NAMES) === false) pcGive(pid, "l"); }
function pcLeave(pid) { pcModelEnd(pid); if (PPD[pid] && PPD[pid].pc) pcSave(pid); }

// ---- Body and screen ----------------------------------------------------------------------------
function pcChrome(ph, add) {
  var u = pcParts(ph.pid, ph.pc), glow = PC_RGB[u[3]], desk = ph.pc === "d", c = desk ? "#1c1d22" : "#8a909c";
  ph.max = Math.min(ph.max, PC_MESHES);
  add(privateBox(ph, 0, 0, 0.005, 1.91, 1.105, 0.05, c, null, null, pShade(c, 0.6)));
  add(privateBox(ph, 0, 0, 0.032, 1.86, 1.055, 0.008, "#07080a", null, null, "#020203"));
  if (desk) {
    add(privateBox(ph, 0, -0.62, -0.02, 0.2, 0.14, 0.04, "#2c2e36", null, null, "#16171b")); add(privateBox(ph, 0, -0.7, 0.05, 0.62, 0.03, 0.26, "#2c2e36", null, null, "#16171b"));
    if (u[3]) add(privateBox(ph, 0, -0.5415, 0.034, 1.88, 0.012, 0.01, glow, null, null, glow));
  } else {                                                   // the flat half with the keys, toward the player
    add(privateBox(ph, 0, -0.585, 0.15, 1.96, 0.035, 0.32, c, null, null, pShade(c, 0.6))); add(privateBox(ph, 0, -0.565, 0.13, 1.74, 0.012, 0.2, "#22242b", null, null, u[3] ? pShade(glow, 0.4) : "#101116"));
  }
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
  if (kind === "d") { pcPart(ui, x - s * 0.1, y + s * 0.12, s * 0.7, s * 0.46, "#4a5060", 0.016); pcPart(ui, x - s * 0.1, y + s * 0.12, s * 0.6, s * 0.36, "#4aa8ff", 0.022); pcPart(ui, x - s * 0.1, y - s * 0.2, s * 0.14, s * 0.2, "#4a5060", 0.016); pcPart(ui, x + s * 0.4, y, s * 0.2, s * 0.66, "#a050ff", 0.016); }
  else { pcPart(ui, x, y + s * 0.08, s * 0.76, s * 0.52, "#4a5060", 0.016); pcPart(ui, x, y + s * 0.08, s * 0.66, s * 0.42, "#4aa8ff", 0.022); pcPart(ui, x, y - s * 0.24, s * 0.98, s * 0.1, "#c8ccd6", 0.016); }
}
function pcStatus(pid) {
  var ph = PHONES[pid], d = PD(pid);
  return glyphInk(pid, "wifi") + "NET   " + (ph.pc === "l" ? "BAT " + pcBat(pid) + "%   " : "") + phoneClock(pid) + "   " + (d.coins < 1e6 ? pfmt(d.coins) : shortNum(d.coins)) + coinWord(pid);
}
function pcStatusDraw(ph) { var s = pcStatus(ph.pid), em = snsEm(s), z = Math.min(0.04, 0.63 / em); ph.statText = s; ph.statId = drawLabel(ph, 0.905 - em * z / 2, PC_BAR_Y, em * z, z, s, null, ph.pc === "l" && pcBat(ph.pid) < 15 ? "#ff9a9a" : "#ffffff", true); }
function pcTick(ph) {                                        // twice per second
  var pid = ph.pid;
  if (ph.pc === "l" && pcBat(pid) < 1) { closePhone(pid, true); pcSay(pid, "The battery is empty.", "バッテリーが切れました。", "#ffb060"); return; }
  if (ph.pc === "d" && !pcNear(pid, 9)) { closePhone(pid, true); pcSay(pid, "Too far away from the desktop PC.", "デスクトップPCから離れたので終了しました。", "#ffb060"); return; }
  if (ph.statText === pcStatus(pid)) return;
  if (ph.statId && PMESH[ph.statId]) makeUI(ph).remove(ph.statId);
  pcStatusDraw(ph);
}
function pcDraw(ph, ui, app) {
  var pid = ph.pid, t = ui.t, p = PCD(pid), T = ph.appState.tabs, W = PC_WALLS[p.wall], bar = PC_BARS[p.bar][2], show, i, a, on, home = ph.app === "pc:home", c;
  ui.state.g = {};
  if (!home && ((i = T.indexOf(ph.app)) < 0 || i < T.length - 4)) { if (i >= 0) T.splice(i, 1); T.push(ph.app); }      // the open one is always seen
  pcStatusDraw(ph);
  // task bar: START, open windows (then the apps that are always there), status
  pcPart(ui, 0, PC_BAR_Y, 1.85, 0.085, bar, -0.006);
  pcBtn(ui, -0.808, PC_BAR_Y, 0.2, 0.07, "#1f5fd0", glyphInk(pid, "list-squares") + "START", "start");
  show = T.slice(-4);
  for (i = 0; i < PC_APPS.length && show.length < 4; i++) if (show.indexOf(PC_APPS[i].id) < 0) show.push(PC_APPS[i].id);
  for (i = 0; i < 4; i++) {
    a = APP_REGISTRY[show[i]]; on = ph.app === a.id; c = on ? "#4a5468" : T.indexOf(a.id) >= 0 ? "#2f3542" : pShade(bar, 1.25);
    pcBtn(ui, -0.582 + i * 0.233, PC_BAR_Y, 0.225, 0.07, c, pcInk(pid, a) + appWord(pid, a), "go:" + a.id);
    if (T.indexOf(a.id) >= 0) pcPart(ui, -0.582 + i * 0.233, PC_BAR_Y - 0.037, on ? 0.2 : 0.08, 0.006, "#5ab0ff", 0.018);      // it runs
  }
  if (home) for (i = 0; i < 3; i++) pcPart(ui, 0, 0.36 - i * 0.3167, 1.845, 0.3168, W[2 + i], -0.0095);
  else {                                                     // a window: title bar with [_] and [X]
    pcPart(ui, 0, 0.0425, 1.84, 0.945, PC_BLACK, -0.0095); pcPart(ui, 0, 0.4775, 1.84, 0.075, "#2a2e38", -0.006);
    pcT(ui, -0.9, 0.4775, 0.046, pcInk(pid, app) + appName(pid, app), "#ffffff", "left", 1.2);
    pcBtn(ui, 0.752, 0.4775, 0.1, 0.062, "#3c4250", "_", "min", null, t("[_] Minimize", "[_] 最小化")); pcBtn(ui, 0.86, 0.4775, 0.1, 0.062, "#c42b2b", "X", "shut", null, t("[X] Close the window", "[X] ウィンドウを閉じる"));
  }
  app.render(pid, ui);
}
function pcPress(ph, b) {                                    // buttons of the system
  var pid = ph.pid, T = ph.appState.tabs, i, h = ph.appState["pc:home"] || (ph.appState["pc:home"] = {});
  if (b === "start") h.start = ph.app !== "pc:home" || !h.start; else if (b === "min") h.start = false;
  else if (b === "shut") { if ((i = T.indexOf(ph.app)) >= 0) T.splice(i, 1); h.start = false; }
  else if (b === "cfg") { (ph.appState["pc:files"] = ph.appState["pc:files"] || {}).tab = "set"; h.start = false; phoneOpenApp(pid, "pc:files"); return true; }
  else if (b.indexOf("go:") === 0) { h.start = false; phoneOpenApp(pid, b.slice(3)); return true; }
  else return false;
  phoneOpenApp(pid, "pc:home");
  return true;
}
pcApp("home", "Desktop", "デスクトップ", "house", "#1f5fd0", {
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, i, a, x, y, p = PCD(pid), d = PD(pid);
    if (st.start) {
      pcPart(ui, -0.61, -0.06, 0.6, 0.745, "#17191f");
      for (i = 0; i < PC_APPS.length; i++) { a = PC_APPS[i]; pcBtn(ui, -0.61, 0.272 - i * 0.08, 0.56, 0.072, "#2b303c", pcInk(pid, a) + appName(pid, a), "go:" + a.id); }
      pcBtn(ui, -0.61, -0.302, 0.56, 0.07, "#2b303c", glyphInk(pid, "gear") + t("PC SETTINGS", "PC設定"), "cfg");
      pcBtn(ui, -0.61, -0.385, 0.56, 0.075, "#a02828", glyphInk(pid, "power-off") + t("POWER OFF", "電源を切る"), "__close");
    } else for (i = 0; i < PC_APPS.length; i++) {
      a = PC_APPS[i]; x = -0.79 + Math.floor(i / 4) * 0.25; y = 0.42 - i % 4 * 0.228;
      ui.icon(x, y, 0.12, 0, a.iconColor, "[" + appName(pid, a) + "]", "go:" + a.id);
      ui.glyph(x, y, 0.075, a.sign);
      pcT(ui, x, y - 0.088, 0.044, appWord(pid, a), "#ffffff", "center", 0.24);
    }
    pcT(ui, 0.42, 0.3, 0.2, phoneClock(pid), "#ffffff", "center"); st.clock = phoneClock(pid);
    pcT(ui, 0.42, 0.15, 0.06, homeDate(pid), "#ffffff", "center", 0.9);
    pcPart(ui, 0.42, -0.13, 0.86, 0.31, "#12151c");
    pcT(ui, 0.02, -0.03, 0.05, glyphInk(pid, "coins") + t("Wallet  ", "財布  ") + pfmt(d.coins) + coinWord(pid), "#ffd860", "left", 0.8);
    pcT(ui, 0.02, -0.13, 0.05, glyphInk(pid, "store") + t("Bank  ", "銀行  ") + pfmt(d.bank) + coinWord(pid), "#ffffff", "left", 0.8);
    pcT(ui, 0.02, -0.23, 0.05, glyphInk(pid, "gem") + t("Mining  ", "採掘  ") + (p.on ? pcHash(pid) + " MH/s   " + Math.floor(p.pool) + coinWord(pid) : t("stopped", "停止中")), "#8fe0ff", "left", 0.8);
  },
  onTick: function (pid, ui) { if (ui.state.clock !== phoneClock(pid)) ui.refresh(); }
});

// ---- What goes on without a screen: every 5 seconds ---------------------------------------------
var PC_WORLD_AT = 0;
function pcWorld(now) {
  var k, p, pid, gap = Math.min(20000, now - PC_WORLD_AT);
  if (gap < 5000) return;
  PC_WORLD_AT = now;
  for (k in PPD) {
    if (!(pid = PPD[k].pid)) continue;
    p = PCD(pid);
    if (p.at && !PC_MODELS[pid]) pcModel(pid);               // there was no room for it before
    if (p.on && p.pool < pcRoom(pid)) p.pool = Math.min(pcRoom(pid), p.pool + pcHash(pid) / 10 * gap / 60000 * (PHONES[k] && PHONES[k].pc ? 1 : 0.5));
    if (now - (PPD[k].pcAt || 0) > 60000) { PPD[k].pcAt = now; tubePay(pid); if (p.on) pcSave(pid); }
  }
}
