// ---- glue: sports (ping pong / billiards) inside the casino world code ---------------
// Included in every casino build, before glue/combined.js or glue/casino_only.js.
// Sports share the casino's language, right HUD and the 400 mesh room.
SP_HOOKS.getLang = function (pid) { return P(pid).lang; };
SP_HOOKS.hudBlocked = function (pid) { return typeof PHONES === "object" && !!PHONES[pid]; };
SP_HOOKS.hudReleased = function (pid) { if (PDATA[pid]) { PDATA[pid].hudDirty = true; updateHud(pid); } };
// Ball meshes count in MESH_COUNT (so phones and casino see them) and in the casino budget
SP_HOOKS.meshAdded = function (d) { MESH_COUNT = Math.max(0, MESH_COUNT + d); };
var _casinoReservedMeshes = reservedMeshes;
reservedMeshes = function () { return _casinoReservedMeshes() + SP_MESH_COUNT; };
SP_HOOKS.meshRoom = function () {
  var total = (typeof PHONE_CONFIG === "object") ? PHONE_CONFIG.TOTAL_MESH_LIMIT - PMESH_COUNT : CONFIG.MESH_HARD_LIMIT;
  return total - Math.max(MESH_COUNT, reservedMeshes());
};
// While a player is at a sports table the sports HUD is shown instead of the casino HUD
var _casinoHudBeforeSports = updateHud;
updateHud = function (pid) {
  if (spHudActive(pid)) { if (PDATA[pid]) PDATA[pid].hudDirty = false; return; }
  _casinoHudBeforeSports(pid);
};
STR.en.help2 += "  /pingpong  /billiards  /remove_sport";
STR.jp.help2 += "  /pingpong  /billiards  /remove_sport";
