// ---- glue: sports (ping pong / billiards) inside the casino world code ---------------
// Included in the casino build, before glue/casino_sports.js.
// Sports share the casino's language, right HUD and the 400 mesh room.
SP_HOOKS.getLang = function (pid) { return P(pid).lang; };
SP_HOOKS.hudReleased = function (pid) { if (PDATA[pid]) { PDATA[pid].hudDirty = true; updateHud(pid); } };
// Ball meshes count in MESH_COUNT and in the casino mesh budget
SP_HOOKS.meshAdded = function (d) { MESH_COUNT = Math.max(0, MESH_COUNT + d); };
var _casinoReservedMeshes = reservedMeshes;
reservedMeshes = function () { return _casinoReservedMeshes() + SP_MESH_COUNT; };
SP_HOOKS.meshRoom = function () { return CONFIG.MESH_HARD_LIMIT - Math.max(MESH_COUNT, reservedMeshes()); };
// While a player is at a sports table the sports HUD is shown instead of the casino HUD
var _casinoHudBeforeSports = updateHud;
updateHud = function (pid) {
  if (spHudActive(pid)) { if (PDATA[pid]) PDATA[pid].hudDirty = false; return; }
  _casinoHudBeforeSports(pid);
};
STR.en.help2 += "  /pingpong  /billiards  /bowling  /darts  /remove_sport  /recruit";
STR.jp.help2 += "  /pingpong  /billiards  /bowling  /darts  /remove_sport  /recruit";
