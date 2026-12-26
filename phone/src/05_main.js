// ============================================================================
// 05_main.js  -  Commands, engine callbacks, tick
// ============================================================================

function phoneCommand(pid, command) {
  var raw = String(command || "").trim();
  if (raw.charAt(0) === "/") raw = raw.slice(1);
  var parts = raw.split(/\s+/), cmd = (parts[0] || "").toLowerCase(), arg = (parts[1] || "").toLowerCase();
  switch (cmd) {
    case "phone":
      if (isPcApp(arg)) return true;
      if (arg && APP_REGISTRY[arg] && !appNeed(pid, arg)) return true;
      if (arg && APP_REGISTRY[arg]) { if (PHONES[pid] && !PHONES[pid].pc) phoneOpenApp(pid, arg); else openPhone(pid, arg); }
      else togglePhone(pid);
      return true;
    case "pc": pcCommand(pid, arg); return true;
    case "phone_item":
      if (!givePhoneIfMissing(pid, arg === "force")) pmsg(pid, tl(pid, "[PHONE] You already have a Smartphone. (/phone_item force = give another)", "[スマホ] もうスマホを持っています。(/phone_item force でもう1台)"));
      return true;
    case "phone_reset":                 // reset installed apps / wallpaper / frame (testing)
      PD(pid).apps = defaultApps().concat(PD(pid).apps.filter(function (id) { return id.charAt(0) === "!" || APP_REGISTRY[id] && APP_REGISTRY[id].price; }));      // what was bought stays
      PD(pid).theme = THEMES[0].color;
      PD(pid).frame = FRAMES[0].id;
      markDirty(pid);
      if (PHONES[pid]) rebuildPhone(pid);
      pmsg(pid, tl(pid, "[PHONE] Apps, wallpaper and frame reset.", "[スマホ] アプリ・壁紙・フレームを初期化しました。"));
      return true;
    case "phone_coins":
      pmsg(pid, "[PHONE] " + tl(pid, "wallet ", "財布 ") + pfmt(PD(pid).coins) + "   " + tl(pid, "bank ", "銀行 ") + pfmt(PD(pid).bank));
      return true;
    case "mark": {                      // "/mark my house": a mark on the map where the player stands
      if (!appNeed(pid, "map")) return true;
      var mk = mapMe(pid), mn = mapNameClean(parts.slice(1).join(" ")), mq2 = mapAdd(pid, mk[0], mk[1], mk[2]);
      if (!mq2) return true;
      if (mn) mapRename(pid, mq2, mn);
      pmsg(pid, tl(pid, "[MAP] Saved: ", "[マップ] 登録しました: ") + mapPinName(pid, mq2), "#80ffb0");
      if (PHONES[pid] && PHONES[pid].app === "map") phoneRenderApp(PHONES[pid]);
      return true;
    }
    case "post": snsCommand(pid, parts.slice(1).join(" ")); return true;      // SNS without the chat
    case "lang": {
      var nl = (arg === "jp" || arg === "ja") ? "jp" : (arg === "en") ? "en" : (PHONE_HOOKS.getLang(pid) === "en" ? "jp" : "en");
      setPlayerLang(pid, nl);
      return true;
    }
    case "phone_sharp": {               // sharper words: held farther away and bigger (saved for this player)
      if (arg === "on" || arg === "off") { textFarSet(pid, arg); phoneSharpSet(pid, arg === "on"); }
      if (arg === "check" && labelsOn(pid)) { if (!PHONES[pid]) openPhone(pid, "settings"); openSharpCheck(pid); return true; }
      pmsg(pid, "[PHONE] " + tl(pid, "sharp words = ", "くっきり文字 = ") + (textFar(pid) || "off") + "   (/phone_sharp on | off | check)");
      return true;
    }
    case "phone_dist": {                // distance from the eyes, for this player (saved)
      var dv = parseFloat(arg);
      if (dv >= 0.3 && dv <= 3) phoneDistSet(pid, dv);
      pmsg(pid, "[PHONE] " + tl(pid, "distance ", "近さ ") + phoneDist(pid) + tl(pid, "   (/phone_dist 0.3-3, small = near)", "   (/phone_dist 0.3-3  小さいほど近い)"));
      return true;
    }
    case "phone_turn": {                // the phone faces the eyes at every angle: 360 | 360b (other way round) | 90 (4 directions)
      if (PHONE_TURNS.indexOf(arg) >= 0) phoneTurnSet(pid, arg);
      var tp = PHONES[pid], tm = tp && tp.free ? tp.chrome[0] : null, tg = tm ? apiTry("getEntityRotation", tm) : null;
      pmsg(pid, "[PHONE] " + tl(pid, "turn ", "向き ") + phoneTurn(pid) + (tg ? "   (" + Math.round(tp.free * tp.yaw * 180 / Math.PI) + " / " + Math.round(tg[1] * 180 / Math.PI) + ")" : "") + (PHONE_TURN_REFUSED ? "   (the game refused it: /phone_errors)" : "") +
        "   (/phone_turn 360 | 360b | 90)");
      return true;
    }
    case "phone_letters": {             // block letters: /phone_letters (check screen) | off | b1 c1 b2 c2
      if (arg === "off" || LETTER_MODES.indexOf(arg) >= 0) { letterSet(pid, arg); if (PHONES[pid]) rebuildPhone(pid); }
      else { if (!PHONES[pid]) openPhone(pid, "settings"); openLetterCheck(pid); }
      pmsg(pid, "[PHONE] block letters = " + (letterMode(pid) || "off") + "   (/phone_letters off | " + LETTER_MODES.join(" | ") + ")");
      return true;
    }
    case "phone_size":                  // size, body thickness (test in game)
    case "phone_depth": {
      var key = cmd === "phone_size" ? "SCALE" : "BODY_DEPTH";
      var v = parseFloat(arg), lim = { SCALE: [0.15, 1.5], BODY_DEPTH: [1, 10] }[key];
      if (v >= lim[0] && v <= lim[1]) {
        PHONE_CONFIG[key] = v;
        if (PHONES[pid]) { var app0 = PHONES[pid].app; closePhone(pid, true); openPhone(pid, app0); }
      }
      pmsg(pid, "[PHONE] size " + PHONE_CONFIG.SCALE + "  depth " + PHONE_CONFIG.BODY_DEPTH + "   (/phone_size 0.15-1.5  /phone_depth 1-10)");
      return true;
    }
    case "phone_attach": {              // the game carries the phone with the body: auto | on | off
      if (arg === "auto" || arg === "on" || arg === "off") { attachModeSet(pid, arg); if (PHONES[pid]) phoneReopen(pid); }
      pmsg(pid, "[PHONE] " + tl(pid, "carried by the game ", "体にくっつける ") + attachMode(pid) + "   " + (PHONE_ATT === null ? tl(pid, "(not tried yet)", "(まだ確認中)") : PHONE_ATT ? tl(pid, "(works here)", "(使えます)") : tl(pid, "(does not work here)", "(ここでは使えません)")) + "   (/phone_attach auto | on | off)");
      return true;
    }
    case "phone_follow": {              // phone follows the eyes: /phone_follow on | off | 10-60 (dead zone, degrees)
      var fv = parseFloat(arg);
      if (arg === "off") { PHONE_CONFIG.FOLLOW = false; if (PHONES[pid]) phoneRenderApp(PHONES[pid]); }      // words back on the phone (labelFar)
      else if (arg === "on") PHONE_CONFIG.FOLLOW = true;
      else if (fv >= 10 && fv <= 60) { PHONE_CONFIG.FOLLOW = true; PHONE_CONFIG.FOLLOW_DEAD_DEG = fv; }
      pmsg(pid, "[PHONE] " + tl(pid, "follow ", "視線追従 ") + (PHONE_CONFIG.FOLLOW ? "ON" : "OFF") + "  " + tl(pid, "dead zone ", "遊び角 ") +
        PHONE_CONFIG.FOLLOW_DEAD_DEG + "   (/phone_follow on|off|10-60)");
      return true;
    }
    case "cam_tilt": {                  // camera in the hands: how its boxes lean when you look up or down
      if (arg === "1" || arg === "-1" || arg === "0") { PD(pid).lean = Number(arg); dbSetP(pid, PHONE_CONFIG.DB_CAM_LEAN, Number(arg)); if (CAM_VIEW[pid]) camViewClose(pid); }
      pmsg(pid, "[CAMERA] tilt = " + camLean(pid) + "   /cam_tilt -1 | 1 | 0");
      return true;
    }
    case "cam_style": {                 // hand = a phone around the picture, view = the whole screen, phone = finder in the phone
      if (CAM_STYLES.indexOf(arg) >= 0) { camStyleSet(pid, arg); if (CAM_VIEW[pid]) camViewClose(pid); if (PHONES[pid] && PHONES[pid].app === "camera") phoneOpenApp(pid, "home"); }
      pmsg(pid, "[CAMERA] style = " + camStyle(pid) + "   /cam_style hand | view | phone");
      return true;
    }
    case "cam_lens": {                  // how ZOOM magnifies the view: auto | fov | zoom | off
      if (CAM_LENSES.indexOf(arg) >= 0) {
        dbSetP(pid, PHONE_CONFIG.DB_CAM_LENS, arg);
        PD(pid).camLens = arg;
        if (PHONES[pid] && PHONES[pid].app === "camera") phoneOpenApp(pid, "home");
      }
      pmsg(pid, "[CAMERA] lens = " + camLensName(pid) + (camLensName(pid) === "auto" ? " (" + camLensMode(pid) + ")" : "") + "   /cam_lens auto | fov | zoom | off");
      return true;
    }
    case "photo_real": {                // the game's own picture in full screen: on | off
      if (arg === "on" || arg === "off") camRealSet(pid, arg === "on");
      pmsg(pid, "[CAMERA] real photo = " + (camRealOn(pid) ? "ON" : CAM_REAL_REFUSED ? "OFF (the game refused it: /phone_errors)" : "OFF") + "   /photo_real on | off");
      return true;
    }
    case "phone_icons": {               // signs of the game or pictures made of boxes
      if (arg === "on" || arg === "off") glyphSet(pid, arg === "on");
      pmsg(pid, "[PHONE] " + tl(pid, "clear icons = ", "くっきりアイコン = ") + (glyphsOn(pid) ? "on" : "off") + "   (/phone_icons on | off)");
      return true;
    }
    case "phone_lock": {                // lock screen when the phone is taken out
      if (arg === "on" || arg === "off") phoneLockSet(pid, arg === "on");
      pmsg(pid, "[PHONE] " + tl(pid, "lock screen = ", "ロック画面 = ") + (phoneLockOn(pid) ? "on" : "off") + "   (/phone_lock on | off)");
      return true;
    }
    case "sns_real": {                  // SNS opens with the real pictures: on | off
      if (arg === "on" || arg === "off") snsRealFirstSet(pid, arg === "on");
      pmsg(pid, "[SNS] " + (snsRealFirst(pid) ? tl(pid, "opens with the real pictures", "開くと本物の写真が出ます") : tl(pid, "opens with the list on the phone", "開くとスマホの一覧が出ます")) + "   /sns_real on | off");
      return true;
    }
    case "photo_text": {                // text photo in the HUD: /photo_text <1-9> (9 = off)
      var fit = parseInt(arg, 10);
      if (fit >= 1 && fit <= PHOTO_FITS.length) photoFitSet(pid, fit - 1);
      var F = photoFit(pid);
      pmsg(pid, "[GALLERY] photo text = " + (photoFitNo(pid) + 1) + (F ? " (" + F.chars + " blocks per pixel, " + F.size + "px, " + F.cols + " x " + Math.round(F.cols * 2 / 3) + ")" : " (OFF)") + "   /photo_text 1-" + PHOTO_FITS.length);
      return true;
    }
    case "photo_log": {                 // the image file as text in the log (the console of the code editor), when the text field does not work
      var lf = PHOTO_FILES[pid];
      if (lf && lf.url && typeof console !== "undefined") psafe(function () { console.log(lf.url); }, null);
      pmsg(pid, "[SAVE] " + (lf && lf.url ? lf.url.length + tl(pid, " letters in the log (code editor: F8)", "文字をログに出しました (コード編集画面 F8 のコンソール)") : tl(pid, "First: GALLERY > SAVE > SMALL FILE", "先に アルバム > SAVE > SMALL FILE で画像を作ってください")));
      return true;
    }
    case "photo_tiles": {               // GALLERY: photo on the phone with pieces of real blocks
      if (arg === "on" || arg === "off") { PD(pid).tiles = arg === "on"; dbSetP(pid, PHONE_CONFIG.DB_TILES, arg); if (PHONES[pid] && PHONES[pid].app === "gallery") phoneRenderApp(PHONES[pid]); }
      pmsg(pid, "[GALLERY] photo tiles = " + (photoTilesOn(pid) ? "on" : "off") + "   (/photo_tiles on | off)");
      return true;
    }
    case "phone_text": {                // name tag labels: /phone_text (fit screen) | on | off | <blocks per px> <up> <method>
      var tc = phoneTextCfg(pid), tk = parseFloat(arg), tu = parseFloat(parts[2]);
      if (arg === "on" || arg === "off") tc.on = arg === "on";
      else if (tk > 0 && tk <= 0.1) { tc.on = true; tc.k = tk; if (tu >= -3 && tu <= 3) tc.up = tu; if (parts[3] === "1" || parts[3] === "2") tc.mode = Number(parts[3]); }
      else {
        tc.seen = true; savePhoneText(pid);
        if (!PHONES[pid]) openPhone(pid, "home");
        openTextFit(pid);
        return true;
      }
      tc.seen = true;
      savePhoneText(pid);
      if (PHONES[pid]) rebuildPhone(pid);
      pmsg(pid, "[PHONE] " + tl(pid, "screen text ", "画面の文字 ") + (tc.on ? "ON" : "OFF") + "  /phone_text " + tc.k + " " + tc.up + " " + tc.mode);
      return true;
    }
    case "phone_hud":                   // text at the side of the screen: on | off, color | plain
      if (arg === "on" || arg === "off") phoneHudSet(pid, arg === "on");
      else if (arg) { PHONE_CONFIG.HUD_COLORS = arg !== "plain"; PHONE_HUD_STYLED = true; PD(pid).hudDirty = true; }
      pmsg(pid, "[PHONE] " + tl(pid, "text at the side ", "画面の横の文字 ") + (phoneHudOn(pid) ? "ON" : "OFF") + "   (/phone_hud on | off | color | plain)");
      return true;
    case "phone_max": {
      var n = parseInt(arg, 10);
      if (n >= 12 && n <= 90) PHONE_CONFIG.MAX_MESHES = n;
      var ph0 = PHONES[pid];
      pmsg(pid, "[PHONE] max meshes " + PHONE_CONFIG.MAX_MESHES + "  now used " + (ph0 ? phoneBoxes(ph0) - ph0.nLabels : 0) + " + labels " + (ph0 ? ph0.nLabels : 0) + " + letters " + (ph0 ? ph0.nBlocks : 0) +
        "  over budget " + (ph0 ? ph0.overBudget || 0 : 0) + "  all phones " + PMESH_COUNT + "  FAILED " + PMESH_FAILED + "   (/phone_max 12-90)");
      if (ph0 && n) rebuildPhone(pid);
      return true;
    }
    case "phone_private":
      PHONE_CONFIG.PRIVATE = arg !== "off";
      pmsg(pid, "[DEBUG] PRIVATE = " + PHONE_CONFIG.PRIVATE + "  (reopen the phone)");
      if (PHONES[pid]) rebuildPhone(pid);
      return true;
    case "phone_errors":
      if (!PHONE_ERRORS.length) pmsg(pid, "[DEBUG] no errors");
      for (var i = 0; i < PHONE_ERRORS.length; i++) pmsg(pid, "[DEBUG] " + PHONE_ERRORS[i], "#ff8080");
      pmsg(pid, "[DEBUG] phone meshes in world: " + PMESH_COUNT);
      return true;
  }
  return false;
}

// Give one "Smartphone" item. Tries each type in GIVE_ITEM_TYPES until one works.
// Is a Smartphone in the inventory? true / false, or null when the game gives no way to look.
function hasPhoneItem(pid, names) {
  names = names || PHONE_CONFIG.ITEM_NAMES;
  var seen = false;
  for (var i = 0; i < PHONE_CONFIG.INVENTORY_SLOTS; i++) {
    var it, ok = true;
    try { it = api.getItemSlot(pid, i); } catch (e) { ok = false; }
    if (!ok) break;
    seen = true;
    if (!it) continue;
    var t = JSON.stringify(it);
    for (var k = 0; k < names.length; k++) if (t.indexOf(names[k]) >= 0) return true;
  }
  if (seen) return false;
  return null;
}

// Give one Smartphone, but only when the player has none (force = skip the check).
function givePhoneIfMissing(pid, force) {
  var has = hasPhoneItem(pid);
  if (has === true && !force) return false;
  if (has === null && !force && dbGetP(pid, PHONE_CONFIG.DB_ITEM_GIVEN)) return false;   // can not look: old rule
  if (givePhoneItem(pid)) { dbSetP(pid, PHONE_CONFIG.DB_ITEM_GIVEN, true); return true; }
  return false;
}

function givePhoneItem(pid) {
  var types = PHONE_CONFIG.GIVE_ITEM_TYPES, name = PHONE_CONFIG.ITEM_NAMES[0];
  for (var i = 0; i < types.length; i++) {
    var type = types[i], err = "";
    try { api.giveItem(pid, type, 1, { customDisplayName: name }); }
    catch (e) { err = String(e && e.message || e); }
    if (!err) {
      pmsg(pid, tl(pid, "[PHONE] You got a " + name + " (" + type + "). Hold it and right click to open.", "[スマホ] " + name + " (" + type + ") を受け取りました。持って右クリックで開きます。"), "#80ff90");
      return true;
    }
    PHONE_ERRORS.push("giveItem " + type + ": " + err);
  }
  pmsg(pid, tl(pid, "[PHONE] Could not give the item. Use /phone, and see /phone_errors.", "[スマホ] アイテムを渡せませんでした。/phone で開けます (/phone_errors で原因)。"), "#ff8080");
  return false;
}

// Callbacks are collected here; glue/*.js connects them to the engine.
var PHONE_CB = {};

// ---- Language: B key shop ("Settings" tab) + /lang ------------------------------
// Bloxd shop API calls are wrapped: if a name differs on the server, see /phone_errors.
var LANG_SHOP_CATEGORY = "settings";
function langAsk(pid) {                                      // was the language chosen already? (first start of the phone)
  var d = PD(pid);
  if (d.langOk === undefined) d.langOk = !!dbGetP(pid, PHONE_CONFIG.DB_LANG_OK);
  return !d.langOk;
}
function setPlayerLang(pid, lang) {
  PHONE_HOOKS.setLang(pid, lang);
  PD(pid).langOk = true; dbSetP(pid, PHONE_CONFIG.DB_LANG_OK, true);
  var asked = PHONES[pid] && PHONES[pid].appState.settings;
  if (asked && asked.view === "lang") { langDone(pid); return; }
  pmsg(pid, lang === "jp" ? "[PHONE] 言語: 日本語" : "[PHONE] Language: English", "#80ff90");
  if (PHONES[pid]) rebuildPhone(pid);
  PD(pid).hudDirty = true;
}
function setupLangShop() {
  psafe(function () {
    api.configureShopCategory(LANG_SHOP_CATEGORY, { customTitle: "Settings / 設定", sortPriority: 100, autoSelectCategory: false });
  }, null);
  var items = [["lang_en", "Language: English", "Show casino and phone in English"],
               ["lang_jp", "言語: 日本語", "カジノとスマホを日本語で表示"]];
  for (var i = 0; i < items.length; i++) {
    (function (it, prio) {
      psafe(function () {
        api.createShopItem(LANG_SHOP_CATEGORY, it[0], {
          image: "Paper", cost: 0, canBuy: true, sortPriority: prio,
          customTitle: it[1], description: it[2], buyButtonText: "SET / 設定"
        });
      }, null);
    })(items[i], 10 - i);
  }
}

// ---- Callbacks ------------------------------------------------------------------
// Meshes left from an earlier run of the code (the code was replaced while a phone was
// open) still count toward the world limit: their ids are saved, and deleted on join.
function cleanOldPhoneMeshes(pid) {
  var raw = dbGetP(pid, "phone_mesh_ids"), list = [];
  try { list = JSON.parse(raw || "[]") || []; } catch (e) { list = []; }
  for (var i = 0; i < list.length; i++) { var id = list[i]; if (!PMESH[id]) { try { api.deleteMeshEntity(id); } catch (e) {} } }   // already gone: fine
  if (list.length) dbSetP(pid, "phone_mesh_ids", "[]");
  return list.length;
}
function savePhoneMeshIds(pid) {
  var ph = PHONES[pid], ids = ph ? ph.chrome.concat(ph.content, ph.lit ? [ph.lit] : []) : CAM_REAL[pid] ? CAM_REAL[pid].ids.concat(CAM_REAL[pid].old ? CAM_REAL[pid].old.ids : [], shellIds(CAM_REAL[pid]), shellIds(CAM_REAL[pid].old)) : CAM_VIEW[pid] && CAM_VIEW[pid].ph ? CAM_VIEW[pid].ph.chrome.concat(CAM_VIEW[pid].ph.content) : [];
  var txt = JSON.stringify(ids.concat(pcModelIds(pid), OUTS[pid] ? OUTS[pid].chrome : []));
  if (PD(pid).savedMeshIds === txt) return;
  PD(pid).savedMeshIds = txt;
  dbSetP(pid, "phone_mesh_ids", txt);
}

function phoneTickOne(k, now) { entBatch(function () {
  var ph = PHONES[k];
  var guard = 0;
  phoneFollow(ph, now);
  if (PHONES[k] !== ph) return;
  var fApp = APP_REGISTRY[ph.app];
  if (fApp && fApp.onFrame && !ph.wait) { psafe(function () { fApp.onFrame(ph.pid, makeUI(ph), now); }, null); if (PHONES[k] !== ph) return; }
  letterTick(ph);
  if (ph.again && ph.lite) phoneRenderApp(ph);
  phoneLight(ph, now);
  bannerTick(ph, now);
  refreshPhoneVisibility(ph, PHONE_CONFIG.VIS_REFRESH_PER_TICK);
  while (ph.timers.length && guard++ < 10) {
    var idx = -1, at = 1e15;
    for (var t = 0; t < ph.timers.length; t++) if (ph.timers[t].at < at) { at = ph.timers[t].at; idx = t; }
    if (at > now) break;
    var job = ph.timers.splice(idx, 1)[0];
    psafe(job.fn, null);
    if (PHONES[k] !== ph) break;
  }
}); }

PHONE_CB.onPlayerJoin = function (playerId) {
  loadPhoneData(playerId);
  cleanOldPhoneMeshes(playerId);
  camRestoreView(playerId);
  psafe(function () { if (typeof api.resetShopItemForPlayer === "function") api.resetShopItemForPlayer(playerId, PHOTO_FILE_SHOP, PHOTO_FILE_ITEM); }, null);      // from an earlier run of the code
  if (PHONE_CONFIG.GIVE_ON_FIRST_JOIN) givePhoneIfMissing(playerId);
  if (langAsk(playerId)) pmsg(playerId, "[スマホ] 言語を選んでください: /lang jp = 日本語   /   [PHONE] Choose your language: /lang en = English", "#ffd060");
  pmsg(playerId, tl(playerId, "[PHONE] Type /phone (or hold a Smartphone and right click) to open your phone. /lang en | jp", "[スマホ] /phone (またはスマホを持って右クリック) で開きます。/lang en で英語表示。"));
  walletNews(playerId);
  psafe(function () { snsJoin(playerId); pcJoin(playerId); }, null);
  var un = mailUnread(playerId);
  if (un) pmsg(playerId, tl(playerId, "[MAIL] " + un + " unread message(s).", "[DM] 未読メッセージが " + un + " 件あります。"), "#ffd0ff");
};

PHONE_CB.onPlayerLeave = function (playerId) {
  if (monOn()) psafe(function () { bmVsLeave(playerId); }, null);
  camViewClose(playerId);
  camRealEnd(playerId);
  closePhone(playerId, true);
  camJobsEnd(playerId);
  photoFileClear(playerId);
  psafe(function () { pcLeave(playerId); }, null);
  delete PENDING_CHAT[playerId];
  delete PENDING_REOPEN[playerId];
  delete MAPM_WALK[playerId];
  savePhoneData(playerId);
  psafe(function () { dbEnd(playerId); }, null);
  delete PPD[playerId];
};

PHONE_CB.playerCommand = function (playerId, command) {
  return phoneCommand(playerId, command);
};

// Mail / SNS "WRITE": the next chat line becomes a post / message and is not sent to chat
PHONE_CB.onPlayerChat = function (playerId, message) {
  var w = PENDING_CHAT[playerId];
  if (w) {
    delete PENDING_CHAT[playerId];
    if (w.sns) { snsTyped(playerId, w, message); return false; }
    else if (w.pc) { psafe(function () { pcTyped(playerId, w, message); }, null); return false; }
    else if (w.mark) { psafe(function () { mapChat(playerId, w, message); }, null); return false; }
    else if (w.mailTo !== undefined) mailSend(playerId, w.mailTo, message);
    var ph = PHONES[playerId];
    if (ph && ph.app === "mail") phoneRenderApp(ph);
    return false;
  }
};

// The game repeats the interact action every 50-150 ms while the key is held: only the first one is a click
// A press that was for a counter, a post or a machine: what follows while the key is held is not for the phone that has just opened (it would close it again)
function altEaten(pid, yes) { var d = PD(pid), now = Date.now(); if (!yes && now - (d.eatAt || 0) >= 350) return false; d.eatAt = now; return true; }
function altHeld(pid) { var d = PD(pid), now = Date.now(), held = now - (d.altAt || 0) < 160 && now !== d.altAt; d.altAt = now; return held; }
PHONE_CB.onPlayerAttemptAltAction = function (playerId, x, y, z, block, targetEId) {
  if (altEaten(playerId)) return "preventAction";
  if (altHeld(playerId)) return PHONES[playerId] || CAM_REAL[playerId] || CAM_VIEW[playerId] ? "preventAction" : undefined;
  if (phoneHandleClick(playerId, targetEId, true)) return "preventAction";
};
PHONE_CB.onPlayerAltAction = function (playerId, x, y, z, block, targetEId) {
  if (!altEaten(playerId) && !altHeld(playerId)) phoneHandleClick(playerId, targetEId, true);
};
PHONE_CB.onPlayerClick = function (playerId, wasAltClick, x, y, z, block, targetEId) {
  if (!wasAltClick || !altEaten(playerId)) phoneHandleClick(playerId, targetEId, !!wasAltClick);
};
PHONE_CB.onPlayerDamagingMeshEntity = function (playerId, damagedId) {
  if (PMESH[damagedId]) { phoneHandleClick(playerId, damagedId, false); return "preventDamage"; }
};

// Touch screens: the button PHOTO of the full view camera (called for down and up)
PHONE_CB.onTouchscreenActionButton = function (playerId, touchDown) {
  if (touchDown && CAM_VIEW[playerId]) phoneHandleClick(playerId, null, false);
};

// An app that is played with the keys: a jump is its button
PHONE_CB.onPlayerJump = function (playerId) {
  var ph = PHONES[playerId], app = ph && APP_REGISTRY[ph.app];
  if (app && app.onJump && !ph.wait) psafe(function () { app.onJump(ph); }, null);
};

// Buttons on a real picture (03_real_ui.js)
PHONE_CB.onPlayerPressedButton = function (playerId, buttonId) {
  if (String(buttonId).indexOf(REAL_BTN) === 0) psafe(function () { realPress(playerId, String(buttonId).slice(REAL_BTN.length), Date.now()); }, null);
  if (String(buttonId).indexOf(CAM_KEY) === 0) psafe(function () { camHandPress(playerId, String(buttonId).slice(CAM_KEY.length), Date.now()); }, null);
};

function phoneGazeOn(ph) { var g = phoneGaze(ph.pid), h = g && phoneLocalHit(ph, g.o, g.dir, 0); return !!h && Math.abs(h[0]) < (ph.pc ? 0.95 : 0.4) && Math.abs(h[1] + (ph.pc ? 0.25 : 0)) < (ph.pc ? 0.8 : 0.7); }      // a wall may stand between the eyes and the phone
// While the camera is in the hands a click is the shutter: nobody gets hit, no block breaks
function phoneCameraInHand(pid) { var ph = PHONES[pid]; return !!(ph && ph.hollow || CAM_REAL[pid] || CAM_VIEW[pid] || ph && textTop(pid) && phoneGazeOn(ph)); }
PHONE_CB.onPlayerDamagingOtherPlayer = PHONE_CB.onPlayerDamagingMob = function (playerId) {
  if (phoneCameraInHand(playerId)) { phoneHandleClick(playerId, null, false); return "preventDamage"; }
};
PHONE_CB.onPlayerAttemptBreakBlock = PHONE_CB.onPlayerAttemptChangeBlock = function (playerId) {
  if (!phoneCameraInHand(playerId)) return;
  var d = PD(playerId), now = Date.now(); if (now - (d.wayAt || 0) > 8000) { d.wayAt = now; pmsg(playerId, tl(playerId, "[PHONE] Close the phone first (/phone_close), then you can build.", "[スマホ] スマホが目の前にある間は建築できません。「閉じる」を押してください。"), "#ffd060"); }
  return "preventChange";
};

PHONE_CB.onPlayerBoughtShopItem = function (playerId, categoryKey, itemKey) {
  if (itemKey === "lang_en" || itemKey === "lang_jp") { setPlayerLang(playerId, itemKey === "lang_jp" ? "jp" : "en"); return; }
  if (itemKey === PHOTO_FILE_ITEM) photoFileClear(playerId);
};

var PHONE_SHARE_AT = 0, _phoneSlowTick = 0, _phoneJackpotAt = 0, _phoneInit = false;
PHONE_CB.tick = function (ms) {
  var now = Date.now();
  TICK_MEMO = {};
  psafe(dbCheck, null);
  psafe(function () {
    if (!_phoneInit) {
      _phoneInit = true;
      _phoneJackpotAt = now;
      setupLangShop();
      camCopySweep();
      var ids = onlineIds();
      for (var i = 0; i < ids.length; i++) if (!PPD[ids[i]]) { loadPhoneData(ids[i]); cleanOldPhoneMeshes(ids[i]); camRestoreView(ids[i]); walletNews(ids[i]); snsJoin(ids[i]); pcJoin(ids[i]); if (PHONE_CB.onReload) PHONE_CB.onReload(ids[i]); }   // the code was replaced while they play
    }
    camViewTick(now);
    camRealTick(now);
    camJobsTick(now);
    photoFilesTick();
    if (monOn()) bmVsTick(now);
    // timed actions of open phones (download animation etc.)
    PHONE_SHARE = Math.max(1, Math.ceil(Object.keys(PHONES).length / 2));
    if (now - PHONE_SHARE_AT >= 200) { PHONE_SHARE_AT = now; phoneShare(); }
    for (var k in PHONES) if (PHONES[k]) phoneTickOne(k, now);
    outTick(now);
    // re-open after warp
    for (var r in PENDING_REOPEN) {
      var pr = PENDING_REOPEN[r];
      if (now >= pr.at) { delete PENDING_REOPEN[r]; openPhone(pr.pid, pr.app); }
    }
    // lost the phone (death, dropped, chest): give a new one, only when none is in the inventory
    if (PHONE_CONFIG.REGIVE_CHECK_MS && now - (PHONE_CB.lastRegive || 0) > PHONE_CONFIG.REGIVE_CHECK_MS) {
      PHONE_CB.lastRegive = now;
      for (var rp in PPD) if (hasPhoneItem(rp) === false) givePhoneItem(rp);
    }
    // remember which meshes exist (so a code reload can clean them up)
    if (now - (PHONE_CB.lastIdSave || 0) > 1000) { PHONE_CB.lastIdSave = now; for (var sp in PPD) savePhoneMeshIds(sp); }
    // slow work: auto close by distance, app onTick, jackpot growth
    if (now - _phoneSlowTick >= 500) {
      _phoneSlowTick = now;
      for (var k2 in PHONES) {
        var p2 = PHONES[k2];
        var pos = camPos(p2.pid);
        if (pos) {
          var dx = pos[0] - p2.origin[0], dy = pos[1] - p2.origin[1], dz = pos[2] - p2.origin[2];
          if (dx * dx + dy * dy + dz * dz > PHONE_CONFIG.AUTO_CLOSE_DIST * PHONE_CONFIG.AUTO_CLOSE_DIST * (p2.fix ? 9 : 1)) {
            closePhone(p2.pid);
            continue;
          }
        }
        tickHomeClock(p2);
        tickStatus(p2);
        if (PHONES[k2] !== p2) continue;                     // the PC went out: battery, too far away
        var app = APP_REGISTRY[p2.app];
        if (app && app.onTick && !p2.wait) { var ui = makeUI(p2); psafe(function () { app.onTick(p2.pid, ui, now); }, null); }
      }
      if (PHONE_CONFIG.MAP_MEMORY) for (var mp in PPD) if (PPD[mp].apps.indexOf("map") >= 0) { var mq = camPos(PPD[mp].pid); if (mq) mapWalk(PPD[mp].pid, mq); }
      stockTick(now);
      psafe(function () { pcWorld(now); }, null);
      if (now - (PHONE_CB.lastClockAt || 0) >= 10000) {      // status bar clock in the HUD
        PHONE_CB.lastClockAt = now;
        for (var k3 in PHONES) PD(PHONES[k3].pid).hudDirty = true;
      }
      if (now - _phoneJackpotAt >= 60000) {
        _phoneJackpotAt = now;
        SERVER_DATA.jackpot += PHONE_CONFIG.JACKPOT_GROW_PER_MIN;
      }
    }
    flushPhoneHud(now);
    flushPhoneData(now);
    snsFlush(now);
    mapTick(now);
  }, null);
  psafe(dbFlush, null);
  TICK_MEMO = null;
};

PHONE_CB.onClose = function () {
  for (var w in CAM_VIEW) camViewClose(CAM_VIEW[w].pid);
  for (var v in CAM_REAL) camRealEnd(CAM_REAL[v].pid);
  for (var k in PHONES) closePhone(PHONES[k].pid, true);
  for (var j in CAM_JOBS) camJobsEnd(CAM_JOBS[j].pid);
  for (var p in PPD) { savePhoneData(PPD[p].pid); pcLeave(PPD[p].pid); }
  psafe(function () { snsFlush(0); netFlush(Infinity); }, null);
  psafe(dbEnd, null);
};
