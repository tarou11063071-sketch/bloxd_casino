// ---- glue: casino + sports (the one casino world code) --------------------------
onPlayerJoin = function (p) { CASINO_CB.onPlayerJoin(p); SPORTS_CB.onPlayerJoin(p); };
onPlayerLeave = function (p) { SPORTS_CB.onPlayerLeave(p); CASINO_CB.onPlayerLeave(p); };
playerCommand = function (p, c) { return SPORTS_CB.playerCommand(p, c) || CASINO_CB.playerCommand(p, c); };
onPlayerAttemptAltAction = function (p, x, y, z, b, t) {
  if (spHandleClick(p, true)) return "preventAction";
  return CASINO_CB.onPlayerAttemptAltAction(p, x, y, z, b, t);
};
onPlayerAltAction = function (p, x, y, z, b, t) { if (!spHandleClick(p, true)) CASINO_CB.onPlayerAltAction(p, x, y, z, b, t); };
onPlayerClick = function (p, alt, x, y, z, b, t) { if (!spHandleClick(p, !!alt)) CASINO_CB.onPlayerClick(p, alt, x, y, z, b, t); };
onPlayerDamagingMeshEntity = function (p, id) {
  if (SP_MESH_OWNER[id]) { spHandleClick(p, false); return "preventDamage"; }
  return CASINO_CB.onPlayerDamagingMeshEntity(p, id);
};
onPlayerChangeBlock = SPORTS_CB.onPlayerChangeBlock;
onPlayerAttemptBreakBlock = SPORTS_CB.onPlayerAttemptBreakBlock;
tick = function (ms) { CASINO_CB.tick(ms); SPORTS_CB.tick(ms); };
onClose = function () { SPORTS_CB.onClose(); CASINO_CB.onClose(); };
