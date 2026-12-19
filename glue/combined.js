// ---- glue: casino + phone + sports in one world code (sports hooks: glue/sports_casino.js) -------------------------------------
// The casino owns Coins / Chips and the right HUD; while a phone is open the
// phone shows its own HUD. Mesh room (400) is shared.

CASINO_PRESENT = true;
PHONE_HOOKS.getLang = function (pid) { return P(pid).lang; };
PHONE_HOOKS.setLang = function (pid, l) { var d = P(pid); d.lang = l; d.dirty = true; d.hudDirty = true; };
CONFIG.MESH_HARD_LIMIT = 360;               // leave room for phones (TOTAL_MESH_LIMIT 398)
PHONE_CONFIG.SHOW_HUD_WHEN_CLOSED = false;
PHONE_HOOKS.ownsCoins = false;
PHONE_HOOKS.getCoins = function (pid) { return P(pid).coins; };
PHONE_HOOKS.setCoins = function (pid, v) {
  var d = P(pid);
  d.coins = Math.floor(v); d.dirty = true; d.hudDirty = true;
  if (PPD[pid]) PPD[pid].hudDirty = true;
};
PHONE_HOOKS.getChips = function (pid) { return P(pid).chips; };
PHONE_HOOKS.setChips = function (pid, v) {
  var d = P(pid);
  d.chips = Math.floor(v); d.dirty = true; d.hudDirty = true;
  if (PPD[pid]) PPD[pid].hudDirty = true;
};

var _casinoUpdateHud = updateHud;
updateHud = function (pid) {
  if (PHONES[pid]) { if (PDATA[pid]) PDATA[pid].hudDirty = false; return; }
  _casinoUpdateHud(pid);
};
var _phoneClose = closePhone;
closePhone = function (pid, silent) {
  _phoneClose(pid, silent);
  if (PDATA[pid]) PDATA[pid].hudDirty = true;
};
STR.en.help2 += "  /phone";
STR.jp.help2 += "  /phone";

function combinedClick(pid, target, alt) {
  if (phoneHandleClick(pid, target, alt)) return true;
  if (spHandleClick(pid, alt)) return true;                 // paddle / cue at a sports table
  return handleInteract(pid, target);
}
onPlayerJoin = function (p) { CASINO_CB.onPlayerJoin(p); PHONE_CB.onPlayerJoin(p); SPORTS_CB.onPlayerJoin(p); };
onPlayerLeave = function (p) { SPORTS_CB.onPlayerLeave(p); PHONE_CB.onPlayerLeave(p); CASINO_CB.onPlayerLeave(p); };
playerCommand = function (p, c) { return PHONE_CB.playerCommand(p, c) || SPORTS_CB.playerCommand(p, c) || CASINO_CB.playerCommand(p, c); };
onPlayerChat = function (p, m, ch) { return PHONE_CB.onPlayerChat(p, m, ch); };
onPlayerAttemptAltAction = function (p, x, y, z, b, t) { if (PHONE_CB.blockSlotHit(p, x, y, z) || combinedClick(p, t, true)) return "preventAction"; };
onPlayerAttemptBreakBlock = function (p, x, y, z) {
  return SPORTS_CB.onPlayerAttemptBreakBlock(p, x, y, z) || (PHONE_CB.onPlayerAttemptBreakBlock ? PHONE_CB.onPlayerAttemptBreakBlock(p, x, y, z) : undefined);
};
onPlayerChangeBlock = SPORTS_CB.onPlayerChangeBlock;
onPlayerAltAction = function (p, x, y, z, b, t) { combinedClick(p, t, true); };
onPlayerClick = function (p, alt, x, y, z, b, t) { combinedClick(p, t, !!alt); };
onPlayerDamagingMeshEntity = function (p, id) {
  if (PMESH[id] || MESH[id] || SP_MESH_OWNER[id]) { combinedClick(p, id, false); return "preventDamage"; }
};
tick = function (ms) { CASINO_CB.tick(ms); PHONE_CB.tick(ms); SPORTS_CB.tick(ms); };
onPlayerBoughtShopItem = function (p, cat, item) { PHONE_CB.onPlayerBoughtShopItem(p, cat, item); };
onClose = function () { SPORTS_CB.onClose(); PHONE_CB.onClose(); CASINO_CB.onClose(); };
