// ============================================================================
// 05_main.js  -  Commands, engine callbacks, tick
// ============================================================================

function phoneCommand(pid, command) {
  var raw = String(command || "").trim();
  if (raw.charAt(0) === "/") raw = raw.slice(1);
  var parts = raw.split(/\s+/), cmd = (parts[0] || "").toLowerCase(), arg = (parts[1] || "").toLowerCase();
  switch (cmd) {
    case "phone":
      if (arg && APP_REGISTRY[arg]) { if (PHONES[pid]) phoneOpenApp(pid, arg); else openPhone(pid, arg); }
      else togglePhone(pid);
      return true;
    case "phone_item":
      if (!givePhoneIfMissing(pid, arg === "force")) pmsg(pid, "[PHONE] You already have a Smartphone. (/phone_item force = give another)");
      return true;
    case "phone_reset":                 // reset installed apps / theme (testing)
      PD(pid).apps = defaultApps();
      PD(pid).theme = THEMES[0].color;
      markDirty(pid);
      if (PHONES[pid]) rebuildPhone(pid);
      pmsg(pid, "[PHONE] Apps and theme reset.");
      return true;
    case "phone_held": {                // debug: show what api.getHeldItem returns
      var it = psafe(function () { return api.getHeldItem(pid); }, "ERROR");
      pmsg(pid, "[DEBUG] held: " + psafe(function () { return JSON.stringify(it); }, String(it)) + "  isPhone=" + heldIsPhone(pid));
      return true;
    }
    case "lang": {
      var nl = (arg === "jp" || arg === "ja") ? "jp" : (arg === "en") ? "en" : (PHONE_HOOKS.getLang(pid) === "en" ? "jp" : "en");
      setPlayerLang(pid, nl);
      return true;
    }
    case "phone_label": {
      var v = parseFloat(arg);
      if (v >= 0) { PHONE_CONFIG.LABEL_OFFSET_Y = v; if (PHONES[pid]) rebuildPhone(pid); }
      pmsg(pid, "[PHONE] LABEL_OFFSET_Y = " + PHONE_CONFIG.LABEL_OFFSET_Y);
      return true;
    }
    case "phone_dist":                  // distance from the eyes, size, body thickness (test in game)
    case "phone_size":
    case "phone_depth": {
      var key = cmd === "phone_dist" ? "DISTANCE" : cmd === "phone_size" ? "SCALE" : "BODY_DEPTH";
      var v = parseFloat(arg), lim = { DISTANCE: [0.3, 3], SCALE: [0.15, 1.5], BODY_DEPTH: [1, 10] }[key];
      if (v >= lim[0] && v <= lim[1]) {
        PHONE_CONFIG[key] = v;
        if (PHONES[pid]) { var app0 = PHONES[pid].app; closePhone(pid, true); openPhone(pid, app0); }
      }
      pmsg(pid, "[PHONE] distance " + PHONE_CONFIG.DISTANCE + "  size " + PHONE_CONFIG.SCALE + "  depth " + PHONE_CONFIG.BODY_DEPTH +
        "   (/phone_dist 0.3-3  /phone_size 0.15-1.5  /phone_depth 1-10)");
      return true;
    }
    case "phone_max": {
      var n = parseInt(arg, 10);
      if (n >= 10 && n <= 200) PHONE_CONFIG.MAX_MESHES = n;
      var ph0 = PHONES[pid];
      pmsg(pid, "[PHONE] max meshes " + PHONE_CONFIG.MAX_MESHES + "  now used " + (ph0 ? ph0.chrome.length + ph0.content.length : 0) +
        "  all phones " + PMESH_COUNT + "  FAILED " + PMESH_FAILED + "  casino " + ((typeof MESH_COUNT === "number") ? MESH_COUNT : 0));
      if (ph0 && n) rebuildPhone(pid);
      return true;
    }
    // Text size test: rows 1-4 on the open phone, each bigger and thicker.
    // The smallest row number you can read is the size to use (/phone_textsize <row>).
    case "phone_texttest": {
      var tp = PHONES[pid];
      if (!tp) { pmsg(pid, "[PHONE] open the phone first"); return true; }
      pDeleteList(tp.content); tp.textQ = []; tp.screenText = [];
      var keepPx = PHONE_CONFIG.TEXT_PIXEL, keepD = PHONE_CONFIG.TEXT_DEPTH, keepOn = PHONE_CONFIG.BOX_TEXT;
      PHONE_CONFIG.BOX_TEXT = true;
      for (var row = 0; row < PHONE_TEXT_SIZES.length; row++) {
        PHONE_CONFIG.TEXT_PIXEL = PHONE_TEXT_SIZES[row][0]; PHONE_CONFIG.TEXT_DEPTH = PHONE_TEXT_SIZES[row][1];
        drawBoxTextNow(tp, (row + 1) + "AB", 0, 0.36 - row * 0.24, Z_UI + 0.02, 0.56, 0.2, "#000000");
      }
      PHONE_CONFIG.TEXT_PIXEL = keepPx; PHONE_CONFIG.TEXT_DEPTH = keepD; PHONE_CONFIG.BOX_TEXT = keepOn;
      pmsg(pid, "[PHONE] text test: rows 1-4 (bigger downward). Smallest row you can read -> /phone_textsize <row>. meshes " +
        (tp.chrome.length + tp.content.length) + "  FAILED " + PMESH_FAILED);
      return true;
    }
    case "phone_textsize": {
      var rs = parseInt(arg, 10);
      if (rs >= 1 && rs <= PHONE_TEXT_SIZES.length) {
        PHONE_CONFIG.TEXT_PIXEL = PHONE_TEXT_SIZES[rs - 1][0]; PHONE_CONFIG.TEXT_DEPTH = PHONE_TEXT_SIZES[rs - 1][1];
        PHONE_CONFIG.TEXT_PIXEL_MIN = Math.min(PHONE_CONFIG.TEXT_PIXEL_MIN, PHONE_CONFIG.TEXT_PIXEL);
        PHONE_CONFIG.BOX_TEXT = true;
        if (PHONES[pid]) rebuildPhone(pid);
      }
      pmsg(pid, "[PHONE] text pixel " + PHONE_CONFIG.TEXT_PIXEL + "  depth " + PHONE_CONFIG.TEXT_DEPTH + "   (/phone_textsize 1-4)");
      return true;
    }
    case "phone_text":
      PHONE_CONFIG.BOX_TEXT = arg !== "off";
      pmsg(pid, "[PHONE] text " + (PHONE_CONFIG.BOX_TEXT ? "ON" : "OFF"));
      if (PHONES[pid]) rebuildPhone(pid);
      return true;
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
function hasPhoneItem(pid) {
  var names = PHONE_CONFIG.ITEM_NAMES, seen = false;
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
      pmsg(pid, "[PHONE] You got a " + name + " (" + type + "). Hold it and right click to open.", "#80ff90");
      return true;
    }
    PHONE_ERRORS.push("giveItem " + type + ": " + err);
  }
  pmsg(pid, "[PHONE] Could not give the item. Use /phone, and see /phone_errors.", "#ff8080");
  return false;
}

// Callbacks are collected here; glue/*.js connects them to the engine.
var PHONE_CB = {};

// ---- Language: B key shop ("Settings" tab) + /lang ------------------------------
// Bloxd shop API calls are wrapped: if a name differs on the server, see /phone_errors.
var LANG_SHOP_CATEGORY = "settings";
function setPlayerLang(pid, lang) {
  PHONE_HOOKS.setLang(pid, lang);
  pmsg(pid, lang === "jp" ? "[PHONE] 言語: 日本語" : "[PHONE] Language: English", "#80ff90");
  if (PHONES[pid]) rebuildPhone(pid);
  PD(pid).hudDirty = true;
}
function setupLangShop() {
  psafe(function () {
    api.configureShopCategory(LANG_SHOP_CATEGORY, { displayName: "Settings / 設定", sortPriority: 100, autoSelectCategory: false });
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
  var ph = PHONES[pid], ids = ph ? ph.chrome.concat(ph.content) : [];
  var txt = JSON.stringify(ids);
  if (PD(pid).savedMeshIds === txt) return;
  PD(pid).savedMeshIds = txt;
  dbSetP(pid, "phone_mesh_ids", txt);
}

PHONE_CB.onPlayerJoin = function (playerId) {
  loadPhoneData(playerId);
  cleanOldPhoneMeshes(playerId);
  if (PHONE_CONFIG.GIVE_ON_FIRST_JOIN) givePhoneIfMissing(playerId);
  pmsg(playerId, "[PHONE] Type /phone (or hold a Smartphone and right click) to open your phone.");
};

PHONE_CB.onPlayerLeave = function (playerId) {
  closePhone(playerId, true);
  delete PENDING_CHAT[playerId];
  delete PENDING_REOPEN[playerId];
  savePhoneData(playerId);
  delete PPD[playerId];
};

PHONE_CB.playerCommand = function (playerId, command) {
  return phoneCommand(playerId, command);
};

// Board "WRITE": the next chat line becomes a post and is not sent to chat
PHONE_CB.onPlayerChat = function (playerId, message) {
  if (PENDING_CHAT[playerId]) {
    delete PENDING_CHAT[playerId];
    boardPost(playerId, message);
    var ph = PHONES[playerId];
    if (ph && ph.app === "board") phoneRenderApp(ph);
    return false;
  }
};

PHONE_CB.onPlayerAttemptAltAction = function (playerId, x, y, z, block, targetEId) {
  if (phoneHandleClick(playerId, targetEId, true)) return "preventAction";
};
PHONE_CB.onPlayerAltAction = function (playerId, x, y, z, block, targetEId) {
  phoneHandleClick(playerId, targetEId, true);
};
PHONE_CB.onPlayerClick = function (playerId, wasAltClick, x, y, z, block, targetEId) {
  phoneHandleClick(playerId, targetEId, !!wasAltClick);
};
PHONE_CB.onPlayerDamagingMeshEntity = function (playerId, damagedId) {
  if (PMESH[damagedId]) { phoneHandleClick(playerId, damagedId, false); return "preventDamage"; }
};

PHONE_CB.onPlayerBoughtShopItem = function (playerId, categoryKey, itemKey) {
  if (itemKey === "lang_en" || itemKey === "lang_jp") { setPlayerLang(playerId, itemKey === "lang_jp" ? "jp" : "en"); return; }
};

var _phoneSlowTick = 0, _phoneJackpotAt = 0, _phoneInit = false;
PHONE_CB.tick = function (ms) {
  var now = Date.now();
  psafe(function () {
    if (!_phoneInit) {
      _phoneInit = true;
      _phoneJackpotAt = now;
      setupLangShop();
      var ids = onlineIds();
      for (var i = 0; i < ids.length; i++) if (!PPD[ids[i]]) loadPhoneData(ids[i]);
    }
    // timed actions of open phones (download animation etc.)
    for (var k in PHONES) {
      var ph = PHONES[k];
      var guard = 0;
      flushBoxText(ph, PHONE_CONFIG.TEXT_PER_TICK);
      refreshPhoneVisibility(ph, PHONE_CONFIG.VIS_REFRESH_PER_TICK);
      while (ph.timers.length && guard++ < 10) {
        var idx = -1, at = 1e15;
        for (var t = 0; t < ph.timers.length; t++) if (ph.timers[t].at < at) { at = ph.timers[t].at; idx = t; }
        if (at > now) break;
        var job = ph.timers.splice(idx, 1)[0];
        psafe(job.fn, null);
        if (PHONES[k] !== ph) break;
      }
    }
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
    if (now - (PHONE_CB.lastIdSave || 0) > 3000) { PHONE_CB.lastIdSave = now; for (var sp in PPD) savePhoneMeshIds(sp); }
    // slow work: auto close by distance, app onTick, jackpot growth
    if (now - _phoneSlowTick >= 500) {
      _phoneSlowTick = now;
      for (var k2 in PHONES) {
        var p2 = PHONES[k2];
        var pos = psafe(function () { return api.getPosition(p2.pid); }, null);
        if (pos) {
          var dx = pos[0] - p2.origin[0], dy = pos[1] - p2.origin[1], dz = pos[2] - p2.origin[2];
          if (dx * dx + dy * dy + dz * dz > PHONE_CONFIG.AUTO_CLOSE_DIST * PHONE_CONFIG.AUTO_CLOSE_DIST) {
            closePhone(p2.pid);
            continue;
          }
        }
        var app = APP_REGISTRY[p2.app];
        if (app && app.onTick) { var ui = makeUI(p2); psafe(function () { app.onTick(p2.pid, ui, now); }, null); }
      }
      if (now - _phoneJackpotAt >= 60000) {
        _phoneJackpotAt = now;
        SERVER_DATA.jackpot += PHONE_CONFIG.JACKPOT_GROW_PER_MIN;
      }
    }
    flushPhoneHud(now);
    flushPhoneData(now);
  }, null);
};

PHONE_CB.onClose = function () {
  for (var k in PHONES) closePhone(PHONES[k].pid, true);
  for (var p in PPD) savePhoneData(PPD[p].pid);
};
