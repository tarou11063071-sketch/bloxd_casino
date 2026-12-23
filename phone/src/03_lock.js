// ============================================================================
// 03_lock.js  -  What makes it feel like a real phone: lock screen, number of new things on an icon, apps that grow out of their icon,
//                and the calm dark look of the apps (name tags mode): black screen, tinted buttons, lists
// ----------------------------------------------------------------------------
//   lock screen   comes when the phone is taken out (not when an app opens it): time, date, what came while it was closed.
//                 A click anywhere opens it, a click on a notification opens that app, and it opens by itself after LOCK_MS.
//                 Each player: Settings > LOCK SCREEN, /phone_lock on | off
//   badge         red dot with a number: unread DM, news of the SNS / the bank since the app was open
//   phoneZoomTo   ANIM_MS long the icon grows to the size of the screen, then the app is there
// ============================================================================

// ---- Look of the buttons -----------------------------------------------------------------------------
function pVivid(hex, lum) {                                  // the same color, bright: at least as light as lum
  var c = camRgb(hex), m = Math.max(1, c[0], c[1], c[2]), h, k;
  c = c.map(function (v) { return v * 255 / m; });
  for (k = 0; k < 10; k++) { h = camHex(c); if (pLum(h) >= lum) return h; c = c.map(function (v) { return v + (255 - v) * 0.16; }); }
  return h;
}
function pGrey(hex) { var c = camRgb(hex), a = Math.max(c[0], c[1], c[2]), b = Math.min(c[0], c[1], c[2]); return a - b < 32 || a - b < a * 0.2; }
// -> [color of the button, color of its word] or null = as the app wants it
function phoneTint(ph, color, w, h, btnId) {
  var id = String(btnId || ""), cas = ph.app === "casino" && ph.appState.casino && casinoGame(ph.appState.casino);
  if (ph.pc || !PHONE_CONFIG.CALM || !labelsOn(ph.pid) || cas || /^(games|calc|home)$/.test(ph.app) || /^(theme|frame|lang):/.test(id)) return null;
  if (pGrey(color)) return ["#36363e", "#ffffff"];             // lighter than the cards (#1f1f24): what can be pressed stands out
  var c = camRgb(color);
  if (c[0] > c[1] && c[1] > c[2] * 1.3 && c[1] > c[0] * 0.58) color = camHex([c[0], c[0] * 0.56, c[2] * 0.4]);      // dark yellow looks like mud: amber
  if (w >= 0.5 && h >= 0.094) return [pDeep(pVivid(color, 0)), "#ffffff"];      // the main thing to do on this screen
  return [pMix("#17171b", pDeep(pVivid(color, 0)), 0.86), "#ffffff"];          // white words on a clear color: light blue on dark blue was hard to read
}

// ---- News while the phone is away ---------------------------------------------------------------------
function phoneNews(pid, appId, title, text) {                // called by phoneNotify
  var d = PD(pid), L = d.news || (d.news = []);
  L.unshift({ app: appId, title: title, text: text, at: Date.now() });
  if (L.length > PHONE_CONFIG.LOCK_NEWS) L.length = PHONE_CONFIG.LOCK_NEWS;
}
function phoneBadgeAdd(pid, appId) { var d = PD(pid); d.badge = d.badge || {}; d.badge[appId] = (d.badge[appId] || 0) + 1; }
function phoneBadge(pid, appId) {
  var d = PD(pid), n = 0, i;
  if (appId !== "mail") return d.badge && d.badge[appId] || 0;
  for (i = 0; i < d.mail.length; i++) if (!d.mail[i].read) n++;
  return n;
}
function phoneSeen(pid, appId) {                             // the app was opened
  var d = PD(pid);
  if (d.badge) d.badge[appId] = 0;
  if (d.news) d.news = d.news.filter(function (q) { return q.app !== appId; });
}
function drawBadge(ph, ui, x, y, n) {
  if (!n || phoneRoomFor(ph, ph.labelReq.length + 1) < 1) return;
  var s = n > 9 ? "9+" : String(n);
  ui.part(x, y, 0.056, 0.05, "#ff3b30", 0.03, 0.008, "#ff3b30");
  if (navLines(ph)) ui.line(x, y, 0.042, s, "#ffffff");
}

// ---- Lock screen -----------------------------------------------------------------------------------------
function phoneLockOn(pid) {
  var d = PD(pid);
  if (d.lock === undefined) d.lock = dbGetP(pid, PHONE_CONFIG.DB_LOCK) || null;
  return PHONE_CONFIG.LOCK_MS > 0 && (d.lock ? d.lock === "on" : PHONE_CONFIG.LOCK) && !lettersOn(pid);
}
function phoneLockSet(pid, on) { PD(pid).lock = on ? "on" : "off"; dbSetP(pid, PHONE_CONFIG.DB_LOCK, on ? "on" : "off"); }
function phoneTakeOut(pid) {                                 // the item was used: the phone comes out, locked
  var ph = openPhone(pid, "home"), st;
  if (!ph || ph.app !== "home" || !phoneLockOn(pid)) return ph;
  st = ph.appState.home; st.lock = true;
  phoneRenderApp(ph);
  ph.timers.push({ at: Date.now() + PHONE_CONFIG.LOCK_MS * ((PD(pid).news || []).length ? 3 : 1), fn: function () { if (PHONES[pid] === ph && ph.app === "home") phoneUnlock(ph); } });
  return ph;
}
function phoneLocked(ph) { return ph.app === "home" && !!ph.appState.home && !!ph.appState.home.lock; }
function phoneUnlock(ph, click) {
  if (!phoneLocked(ph)) return false;
  ph.appState.home.lock = false; PD(ph.pid).news = [];
  if (click) camSound(ph.pid, PHONE_CONFIG.SOUND_CLICK, 0.25);
  phoneRenderApp(ph);
  return true;
}
function phoneAgo(pid, at) { var m = Math.floor((Date.now() - at) / 60000); return m < 1 ? tl(pid, "now", "今") : m < 60 ? tl(pid, m + " min", m + "分前") : tl(pid, Math.floor(m / 60) + " h", Math.floor(m / 60) + "時間前"); }
function renderLock(ph, ui) {
  var pid = ph.pid, t = ui.t, L = PD(pid).news || [], i, q, a, y, w, s, tip, b, x, side, dark = pMix(PD(pid).theme, "#0b0d14", 0.72);
  if (ui.glyph(0, 0.508, 0.05, "lock") === null) { ui.part(0, 0.495, 0.05, 0.038, "#ffffff", 0, 0.006, "#ffffff"); ui.part(0, 0.523, 0.036, 0.026, "#ffffff", 0, 0.004, "#ffffff"); ui.part(0, 0.52, 0.02, 0.018, PD(pid).theme, 0.004, 0.004, pShade(PD(pid).theme, PHONE_CONFIG.SCREEN_LIGHT)); }      // padlock
  ui.line(0, 0.425, 0.05, homeDate(pid), "#ffffff");
  drawHomeClock(ph);
  for (i = 0; i < L.length; i++) {
    q = L[i]; a = APP_REGISTRY[q.app]; y = 0.105 - i * 0.135; b = "__app:" + (appOwned(pid, q.app) ? q.app : "store"); tip = tl(pid, "[OPEN] ", "[開く] ") + appName(pid, a);
    ui.part(0, y, 0.6, 0.122, dark, 0, 0.025, dark, tip, b);
    ui.part(-0.242, y, 0.082, 0.082, a.iconColor, 0.018, 0.006, a.iconColor, tip, b);
    if (!appGlyph(ui, a, -0.242, y, 0.082) && a.icon) ui.part(-0.242 + a.icon[0] * 0.082, y + a.icon[1] * 0.082, a.icon[2] * 0.082, a.icon[3] * 0.082, a.icon[4], 0.025, 0.005, a.icon[4], tip, b);
    s = snsCut(q.title, 9); ui.line(-0.182, y + 0.026, Math.min(0.044, 0.33 / snsEm(s)), s, "#ffffff", "left", snsEm(s));
    s = snsCut(q.text, 17); ui.line(-0.182, y - 0.026, Math.min(0.038, 0.455 / snsEm(s)), s, "#dbe5ec", "left", snsEm(s));
    ui.line(0.282, y + 0.026, 0.032, phoneAgo(pid, q.at), "#c3ccd8", "right");
  }
  for (i = 0; i < 2; i++) {                                  // two shortcuts at the bottom
    a = APP_REGISTRY[i ? "camera" : "sns"]; x = i ? 0.21 : -0.21;
    if (!a || !appOwned(pid, a.id)) continue;
    tip = tl(pid, "[OPEN] ", "[開く] ") + appName(pid, a); b = "__app:" + a.id;
    ui.icon(x, -0.42, 0.125, 0.014, a.iconColor, tip, b);
    if (appGlyph(ui, a, x, -0.42, 0.125)) { ui.line(x, -0.52, 0.04, appWord(pid, a), "#ffffff"); continue; }
    if (a.icon) ui.part(x + a.icon[0] * 0.125, -0.42 + a.icon[1] * 0.125, a.icon[2] * 0.125, a.icon[3] * 0.125, a.icon[4], 0.016, 0.01, pShade(a.icon[4], 0.7), tip, b);
    drawIconArt(ui, a, x, -0.42, 0.125, b, tip, 0);
    ui.line(x, -0.52, 0.04, appWord(pid, a), "#ffffff");
  }
  ui.line(0, -0.47, 0.04, t("Click to open", "クリックで開く"), "#ffffff");
  ui.hud([t("Lock screen", "ロック画面"), t("Click to open", "クリックで開く")]);
}

// ---- An app grows out of its icon --------------------------------------------------------------------------
function phoneZoomTo(pid, appId) {
  var ph = PHONES[pid], a = APP_REGISTRY[appId], i, m, best = null, x, y, n = 0, old = [], ms = PHONE_CONFIG.ANIM_MS, now = Date.now(), ui, art;
  if (!ms || !a || ph.app !== "home" || lettersOn(pid) || ph.max < 60) { phoneOpenApp(pid, appId); return; }
  for (i = 0; i < ph.content.length; i++) { m = PMESH[ph.content[i]]; if (m && m.btnId === "__app:" + appId && (!best || m.lw * m.h > best.lw * best.h)) best = m; }
  if (!best) { phoneOpenApp(pid, appId); return; }
  x = best.lx / ph.S; y = best.ly / ph.S;
  bannerEnd(ph); clearContent(ph); ph.timers = []; ph.clockIds = null; ph.statId = null; ph.zoom = now + ms + 300;      // clicks wait so long
  ui = makeUI(ph);
  var step = function () {
    var k = [0.45, 0.8][n], w = 0.155 + (WALL_W - 0.155) * k, h = 0.155 + (1.2 - 0.155) * k, cx = x * (1 - k), cy = y * (1 - k), z = Math.min(w, h) * 0.8;
    for (var j = 0; j < old.length; j++) ui.remove(old[j]);
    old = [ui.part(cx, cy, w, h, a.iconColor, 0.01 + n * 0.002, 0.006, a.iconColor)];
    if (a.icon) old.push(ui.part(cx + a.icon[0] * z, cy + a.icon[1] * z, a.icon[2] * z, a.icon[3] * z, a.icon[4], 0.02, 0.006, a.icon[4]));
    old = old.filter(function (id) { return id !== null; });
    n++;
  };
  step();
  ph.timers.push({ at: now + ms / 2, fn: step }, { at: now + ms, fn: function () { ph.zoom = 0; if (PHONES[pid] === ph) phoneOpenApp(pid, appId); } });
}
