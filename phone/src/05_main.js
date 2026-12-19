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
    case "phone_item": {
      var ok = psafe(function () {
        api.giveItem(pid, PHONE_CONFIG.GIVE_ITEM_TYPE, 1, { customDisplayName: PHONE_CONFIG.ITEM_NAMES[0] });
        return true;
      }, false);
      pmsg(pid, ok ? "[PHONE] You got a Smartphone. Hold it and right click to open." : "[PHONE] Could not give the item (check GIVE_ITEM_TYPE).", ok ? "#80ff90" : "#ff8080");
      return true;
    }
    case "phone_reset":                 // reset installed apps / theme (testing)
      PD(pid).apps = defaultApps();
      PD(pid).theme = THEMES[0].color;
      markDirty(pid);
      if (PHONES[pid]) rebuildPhone(pid);
      pmsg(pid, "[PHONE] Apps and theme reset.");
      return true;
    case "phone_errors":
      if (!PHONE_ERRORS.length) pmsg(pid, "[DEBUG] no errors");
      for (var i = 0; i < PHONE_ERRORS.length; i++) pmsg(pid, "[DEBUG] " + PHONE_ERRORS[i], "#ff8080");
      pmsg(pid, "[DEBUG] phone meshes in world: " + PMESH_COUNT);
      return true;
  }
  return false;
}

// ---- Callbacks ------------------------------------------------------------------
onPlayerJoin = function (playerId) {
  loadPhoneData(playerId);
  pmsg(playerId, "[PHONE] Type /phone (or hold a Smartphone and right click) to open your phone.");
};

onPlayerLeave = function (playerId) {
  closePhone(playerId, true);
  delete PENDING_CHAT[playerId];
  delete PENDING_REOPEN[playerId];
  savePhoneData(playerId);
  delete PPD[playerId];
};

playerCommand = function (playerId, command) {
  return phoneCommand(playerId, command);
};

// Board "WRITE": the next chat line becomes a post and is not sent to chat
onPlayerChat = function (playerId, message) {
  if (PENDING_CHAT[playerId]) {
    delete PENDING_CHAT[playerId];
    boardPost(playerId, message);
    var ph = PHONES[playerId];
    if (ph && ph.app === "board") phoneRenderApp(ph);
    return false;
  }
};

onPlayerAttemptAltAction = function (playerId, x, y, z, block, targetEId) {
  if (phoneHandleClick(playerId, targetEId, true)) return "preventAction";
};
onPlayerAltAction = function (playerId, x, y, z, block, targetEId) {
  phoneHandleClick(playerId, targetEId, true);
};
onPlayerClick = function (playerId, wasAltClick, x, y, z, block, targetEId) {
  phoneHandleClick(playerId, targetEId, !!wasAltClick);
};
onPlayerDamagingMeshEntity = function (playerId, damagedId) {
  if (PMESH[damagedId]) { phoneHandleClick(playerId, damagedId, false); return "preventDamage"; }
};

var _phoneSlowTick = 0, _phoneJackpotAt = 0, _phoneInit = false;
tick = function (ms) {
  var now = Date.now();
  psafe(function () {
    if (!_phoneInit) {
      _phoneInit = true;
      _phoneJackpotAt = now;
      var ids = onlineIds();
      for (var i = 0; i < ids.length; i++) if (!PPD[ids[i]]) loadPhoneData(ids[i]);
    }
    // timed actions of open phones (download animation etc.)
    for (var k in PHONES) {
      var ph = PHONES[k];
      var guard = 0;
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

onClose = function () {
  for (var k in PHONES) closePhone(PHONES[k].pid, true);
  for (var p in PPD) savePhoneData(PPD[p].pid);
};
