// ---- glue: casino building only (no meshes, no games) ---------------------------
// Commands: /build_casino [here]  /clear_casino  /build_status  /lang
onPlayerJoin = function (p) { bMsg(p, BC_SYS, "help"); };
onPlayerLeave = function (p) { delete BLANG[p]; };
playerCommand = function (p, command) {
  var raw = String(command || "").trim();
  if (raw.charAt(0) === "/") raw = raw.slice(1);
  var parts = raw.split(/\s+/), cmd = (parts[0] || "").toLowerCase(), arg = (parts[1] || "").toLowerCase();
  if (cmd === "lang") {
    var nl = (arg === "jp" || arg === "ja") ? "jp" : (arg === "en") ? "en" : (bLang(p) === "en" ? "jp" : "en");
    BLANG[p] = nl;
    bSafe(function () { api.setPlayerDbValue(p, "casino_lang", nl); }, null);
    bMsg(p, BC_SYS, "lang");
    return true;
  }
  if (cmd === "build_help" || cmd === "casino_help") { bMsg(p, BC_SYS, "help"); return true; }
  return buildingCommand(p, cmd, arg);
};
tick = function () { bSafe(buildTick, null); };
