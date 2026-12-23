// ============================================================================
// 03_banner.js  -  Notifications at the top of the screen, like on a real phone
// ----------------------------------------------------------------------------
//   phoneNotify(playerId, appId, title, text)   while the phone is open: a banner for a few seconds, a click on it opens the app.
// The chat message comes in any case. A crowded screen (no room for 7 more meshes) shows no banner.
// ============================================================================
var BANNER_Y = 0.492, BANNER_H = 0.122;
function phoneNotify(pid, appId, title, text) {
  var ph = PHONES[pid], V = CAM_REAL[pid], app = APP_REGISTRY[appId];
  if (!app) return false;
  if (!ph || ph.app !== appId) phoneBadgeAdd(pid, appId);
  if (!ph && !V || ph && phoneLocked(ph)) phoneNews(pid, appId, title, text);
  if (ph && phoneLocked(ph)) { phoneRenderApp(ph); return true; }
  if (!PHONE_CONFIG.BANNER_MS) return false;
  if (V && V.ph) { realNote(V, snsCut(title + ": " + text, 15)); return true; }      // the big phone of the SNS has its own place for it
  if (!ph || !ph.app || ph.langThen || ph.hollow || lettersOn(pid) || ph.max < 60) return false;
  bannerEnd(ph);
  if (phoneRoomFor(ph, 3) < 4) return false;
  var ui = makeUI(ph), i, m, B = ph.banner = { st: { g: {} }, hid: [], until: Date.now() + PHONE_CONFIG.BANNER_MS }, to = appOwned(pid, appId) ? appId : "store", id = "__note:" + to, tip = tl(pid, "[OPEN] ", "[開く] ") + appName(pid, APP_REGISTRY[to]), S = ph.S;
  for (i = 0; i < ph.content.length; i++) {                  // words under it would shine through (and digits made of boxes would be cut in half)
    m = PMESH[ph.content[i]];
    if (m && (m.isLabel || m.h < 0.13 * S && m.lw < 0.13 * S) && Math.abs(m.ly / S - BANNER_Y) < (BANNER_H + Math.max(m.h / S, m.isLabel && m.tall || 0)) / 2 - 0.004) { m.hid = true; B.hid.push(m.id); bannerSee(pid, m.id, false); }
  }
  ui.state = B.st;
  camPart(ui, "banner", function () {
    var x = -0.232, w1 = 0.44, a = snsCut(title, 13), b = snsCut(text, 17);
    ui.part(0, BANNER_Y, 0.632, BANNER_H - 0.022, "#3a4150", 0.03, 0.006, "#3a4150", tip, id); ui.part(0, BANNER_Y, 0.61, BANNER_H, "#3a4150", 0.03, 0.006, "#3a4150", tip, id);
    ui.part(x, BANNER_Y, 0.084, 0.084, app.iconColor, 0.038, 0.006, app.iconColor, tip, id);
    if (app.icon) ui.part(x + app.icon[0] * 0.084, BANNER_Y + app.icon[1] * 0.084, app.icon[2] * 0.084, app.icon[3] * 0.084, app.icon[4], 0.045, 0.005, app.icon[4], tip, id);
    ui.line(-0.172, BANNER_Y + 0.026, Math.min(0.042, w1 / snsEm(a)), a, "#ffffff", "left", snsEm(a)); ui.line(-0.172, BANNER_Y - 0.026, Math.min(0.038, w1 / snsEm(b)), b, "#dbe5ec", "left", snsEm(b));
  });
  return true;
}
function bannerSee(pid, id, on) { psafe(function () { api.setOtherEntitySetting(pid, id, "canSee", on); }, null); }
function bannerEnd(ph) {
  var B = ph.banner, i, m, ui;
  if (!B) return;
  ph.banner = null;
  ui = makeUI(ph); ui.state = B.st;
  camPart(ui, "banner", null);
  for (i = 0; i < B.hid.length; i++) if ((m = PMESH[B.hid[i]])) { m.hid = false; bannerSee(ph.pid, m.id, true); }
}
function bannerTick(ph, now) { if (ph.banner && now >= ph.banner.until) bannerEnd(ph); }
