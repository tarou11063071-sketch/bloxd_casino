// ============================================================================
// 02_phone_zlite.js  -  Many open phones at once (15 players): the meshes of the world are shared
// ----------------------------------------------------------------------------
// The game makes 400 meshes at most, for everybody together. Up to 4 open phones look as always. From the 5th on the CROWD look:
//   - body, screen and one name tag for each button: its words on a plate in the color of the button. When there is room every button gets its box back.
//     Everything that stands on a button (picture, name, price) becomes one name tag. Clicks go by the place on the screen (ph.zones).
//   - what can not be drawn that way (games that run, map, camera, computers: phoneHeavy) gets HEAVY_BEST or HEAVY_LEAST meshes. When not even that
//     is there, the newest ones wait (ph.wait) and go on by themselves as soon as somebody closes a phone.
// phoneShare() decides in every tick who gets how many. Back to normal with 3 phones or fewer.
// ============================================================================
var CROWD = { ON: 5, OFF: 3, LITE: 22, LITE_MOST: 44, HEAVY_BEST: 64, HEAVY_LEAST: 45, PC: 90, SPARE: 8 };
var PHONE_CROWD = false;
var MESH_KEEP = function () { return 0; };                   // meshes that others need (vending machines, 07_vending.js), and what they use now
var MESH_ELSE = function () { return 0; };

function phoneHeavy(ph) {
  var st = ph.appState[ph.app] || {};
  return !!ph.pc || /^(map|camera|rpg)$/.test(ph.app) || ph.app === "games" && /^(play|end)$/.test(st.view) || ph.app === "casino" && !!casinoGame(st);
}
function phoneCount(ph) { return ph.chrome.length + ph.content.length + (ph.lit ? 1 : 0); }
function phoneShare(more) {                                  // more: one more phone is about to open
  var L = [], H = [], C = CROWD, k, i, ph, n, B, least, best, room, lite, wait, used = 0;
  for (k in PHONES) L.push(PHONES[k]);
  n = L.length + (more ? 1 : 0);
  if (n >= C.ON) PHONE_CROWD = true; else if (n <= C.OFF) PHONE_CROWD = false;
  if (!n) return;
  for (i = 0; i < L.length; i++) used += phoneCount(L[i]);
  if (PHONE_CROWD) for (k in OUTS) outEnd(k);
  B = PHONE_CONFIG.TOTAL_MESH_LIMIT - C.SPARE - MESH_KEEP() - Math.max(0, PMESH_COUNT - used - MESH_ELSE());      // the rest: models of computers, big camera
  if (!PHONE_CROWD) {
    for (i = 0; i < L.length; i++) phoneMode(L[i], false, false, n < 3 ? 0 : Math.floor(B / n));
    return;
  }
  for (i = 0; i < L.length; i++) if (phoneHeavy(L[i])) { L[i].heavyAt = L[i].heavyAt || Date.now() + i / 100; H.push(L[i]); } else L[i].heavyAt = 0;
  H.sort(function (a, b) { return a.heavyAt - b.heavyAt; });
  n -= H.length; room = B - n * C.LITE - H.length * 9;        // 9: a screen that says "please wait"
  for (i = 0; i < H.length; i++) {
    ph = H[i]; least = (ph.pc ? C.PC : ph.app === "rpg" ? 60 : C.HEAVY_LEAST) - 9;
    ph.want = room >= least ? least + 9 : 0;
    if (ph.want) room -= least;
  }
  for (i = 0; i < H.length; i++) if (H[i].want && !H[i].pc) { best = Math.min(room, C.HEAVY_BEST - H[i].want); H[i].want += best; room -= best; }
  lite = n ? Math.min(C.LITE_MOST, C.LITE + Math.floor(Math.max(0, room) / n)) : C.LITE;
  for (i = 0; i < L.length; i++) if (H.indexOf(L[i]) < 0) phoneMode(L[i], true, false, lite);      // smaller ones first: they make the room
  for (i = H.length; i--;) {
    ph = H[i]; wait = !ph.want;
    if (wait && ph.pc) { if (PHONES[ph.pid] === ph) { closePhone(ph.pid, true); pmsg(ph.pid, tl(ph.pid, "[PC] Too many screens are open here right now. Please try again a little later.", "[PC] 今は画面を開いている人が多いため使えません。少し待ってからもう一度開いてください。"), "#ffd860"); } continue; }
    phoneMode(ph, wait, wait, wait ? C.LITE : ph.want);
  }
}
// New share for this phone. It is only drawn again when its look changes or when it uses too much
function phoneMode(ph, lite, wait, max) {
  var was = !!ph.lite !== lite || !!ph.wait !== wait;
  ph.lite = lite; ph.wait = wait; ph.cap = max;
  if (ph.fresh) return;                                      // it is just being opened: drawn in a moment anyway
  if (was || max && phoneCount(ph) > max + 2 && ph.capAt !== max) { ph.capAt = max; phoneAgain(ph); }
}
function phoneAgain(ph) {                                    // body and screen new; what the app was doing goes on
  entBatch(function () {
    bannerEnd(ph); clearContent(ph); pDeleteList(ph.chrome); ph.fine = ph.wall = null; ph.slim = false;
    buildChrome(ph); phoneRenderApp(ph);
  });
}

// ---- The simple look ------------------------------------------------------------------------------------
// ph.plates: { x, y, w, h, c: color, b: button, p: prompt, t: [texts on it], id: its name tag }
function litePlate(ph, x, y, w, h, color, btn, prompt) {
  ph.plates.push({ x: x, y: y, w: w, h: h, c: color, b: btn || null, p: prompt || "", t: [] });
  if (btn) ph.zones.unshift([x, y, w, h, btn]);
}
function litePlateAt(ph, x, y) {
  for (var i = ph.plates.length, best = null, q; i--;) { q = ph.plates[i]; if (q.h < 0.2 && Math.abs(q.x - x) <= q.w / 2 + 0.004 && Math.abs(q.y - y) <= q.h / 2 + 0.004 && (!best || q.w * q.h < best.w * best.h)) best = q; }
  return best;
}
function liteClean(s) { var m = /^\[([^\]]+)\]\s*(.*)$/.exec(s = String(s).replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim()); return m ? m[2] || m[1] : s; }
function liteUI(ph, U) {
  U.button = function (x, y, w, h, color, prompt, btnId, label) {
    var tint = phoneTint(ph, color, w, h, btnId);
    litePlate(ph, x, y, w, h, tint ? tint[0] : pDeep(color), btnId, prompt);
    if (label !== null) U.label(x, y, w, h, label || prompt, color, null);
    return null;
  };
  U.icon = function (x, y, size, r, color, prompt, btnId) { litePlate(ph, x, y, size, size, pDeep(color), btnId, prompt); return null; };
  U.block = function (x, y, w, h, color, prompt, depth, label) {
    if (label !== null && prompt) { litePlate(ph, x, y, w, h, pDeep(color)); U.label(x, y, w, h, label || prompt, color); }
    return null;
  };
  U.part = function (x, y, w, h, color, dz, depth, glow, prompt, btnId) {      // decoration is left out, but not when it is a button of its own
    var q = btnId && litePlateAt(ph, x, y);
    if (btnId && (!q || q.b !== btnId) && !ph.plates.some(function (p) { return p.b === btnId; })) litePlate(ph, x, y, Math.max(w, 0.08), Math.max(h, 0.07), pDeep(color), btnId, prompt);
    return null;
  };
  U.item = function (x, y, size, name) { ph.labelReq.push([x, y, size, size, tagIcon(name), null, null, true, null, null, true]); return null; };
  U.glyph = function (x, y, size, name, color) { if (glyphsOn(ph.pid) && !GLYPH_BAD[name]) U.item(x, y, size, name); return null; };
  U.sign = function (x, y, h, str, fg, opt) { if (opt && opt.display) U.line(x, y, Math.min(h * 1.25, (opt.maxW || 9) / snsEm(String(str))), String(str), fg, opt.align); return []; };
  U.meshesLeft = function () { return 20; };
  return U;
}
function litePhoto(ph, photo, x, y, w, opt) {                // a few big areas of color
  var s = w / photo.w, h = s * photo.h, R, i, r, id;
  ph.pics = Math.max(0, (ph.pics === undefined ? Math.max(4, Math.min(20, (ph.cap || CROWD.LITE) - 18)) : ph.pics)); R = ph.pics ? photoRects(photo, Math.max(1, Math.min(12, ph.pics))) : []; ph.pics -= R.length;
  if (opt.btn) litePlate(ph, x, y, w, h, "#000000", opt.btn); if (opt.btn) ph.plates.pop();      // only its click
  for (i = 0; i < R.length; i++) {
    r = R[i]; id = privateBox(ph, x - w / 2 + (r.x + r.w / 2) * s, y + h / 2 - (r.y + r.h / 2) * s, Z_UI + (opt.dz || 0) + (r.k || 0) * 0.0003, r.w * s, r.h * s, 0.006, r.c, null, null, r.c);
    if (id !== null) ph.content.push(id);
  }
  return [];
}
function liteRender(ph, ui) {
  ph.pics = undefined; ph.again = false;
  var t = ui.t, home = ph.app === "home", app = APP_REGISTRY[ph.app], c = home ? pShade(PD(ph.pid).theme, 0.8) : "#08080a";
  var id = privateBox(ph, 0, 0, PH_D / 2 + 0.002, PH_W - 0.022, PH_H - 0.022, 0.008, c, null, null, pShade(c, PHONE_CONFIG.SCREEN_LIGHT));
  if (id !== null) ph.content.push(id);
  if (!ph.langThen) ui.button(-0.14, NAV_Y, 0.27, NAV_H, NAV_BACK, "", "__home", t("HOME", "ホーム"));
  ui.button(0.14, NAV_Y, 0.27, NAV_H, "#7a2028", "", "__close", t("CLOSE", "閉じる"));
  if (ph.wait) {
    ui.line(0, 0.12, 0.05, t("Many phones are open", "使っている人が多いため"), "#ffffff"); ui.line(0, 0.04, 0.05, t("Waiting for a free place", "順番を待っています"), "#ffd860");
    ui.line(0, -0.06, 0.04, t("It goes on by itself", "空くと自動で始まります"), "#a9d4ff");
  } else if (home) liteHome(ph, ui);
  else psafe(function () { app.render(ph.pid, ui); }, null);
  flushLabels(ph);
  ph.infoKey = null; ph.infoIds = null;
  if (!ph.wait) phoneInfoDraw(ph);
}
function liteHome(ph, ui) {                                  // two columns, all apps with sign and name
  var pid = ph.pid, L = homeApps(pid), per = 10, pages = Math.max(1, Math.ceil(L.length / per)), st = ui.state, i, a, n;
  st.lock = false; st.page = Math.min(st.page || 0, pages - 1);
  ui.line(0, 0.47, 0.12, ph.clockText = phoneClock(pid), "#ffffff");
  for (i = 0; i < per && (a = L[st.page * per + i]); i++) {
    n = phoneBadge(pid, a.id);
    ui.button(i % 2 ? 0.152 : -0.152, 0.33 - Math.floor(i / 2) * 0.15, 0.29, 0.125, a.iconColor, "", "__app:" + a.id, (APP_GLYPH[a.id] ? glyphInk(pid, APP_GLYPH[a.id]) : "") + appName(pid, a) + (n ? " " + tagInk("#ffd860") + n : ""));
  }
  if (pages > 1) ui.button(0, -0.46, 0.4, 0.09, NAV_BACK, "", "__page", ui.t("NEXT ", "次へ ") + (st.page + 1) + "/" + pages);
  ui.hud([ui.t("Home", "ホーム")]);
}
// One name tag for a plate or a line. L: [[x, y, text, color], ...]
function liteText(ph, L) {
  var i, q, s = "", col = "#ffffff", now = "#ffffff", seen = {};
  L.sort(function (a, b) { return a[0] - b[0]; });            // from left to right, words above each other stay together
  for (i = q = 0; i < L.length; i++) { if (i && L[i][0] - L[i - 1][0] > 0.05) q++; L[i].col = q; }
  L.sort(function (a, b) { return a.col - b.col || b[1] - a[1]; });
  for (i = 0; i < L.length; i++) {
    q = L[i]; if (!q[2] || seen[q[2]]) continue;
    seen[q[2]] = true; if (s) s += " ";
    if (q[3] && labelInk(q[3]) !== now) s += tagInk(now = labelInk(q[3])); else if (!q[3] && now !== col) s += tagInk(now = col);
    s += q[2];
  }
  return s;
}
function liteTag(ph, x, y, w, h, s, size, back) {
  var id, z = Math.min(size, w * 0.93 / textEm(s));
  if (!s || ph.nLabels >= PHONE_CONFIG.MAX_LABELS || PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT) return null;
  if (z < 0.03) { while (s.length > 4 && w * 0.93 / textEm(s + "..") < 0.03) s = s.slice(0, -1); s += ".."; z = 0.03; }
  id = labelHost(ph, x, y, false, z);
  if (id === null) return null;
  PMESH[id].back = back || null;
  labelWrite(ph, id, s, z, "#ffffff");
  if (phoneTextCfg(ph.pid).mode !== 2) labelHide(ph, id);
  return id;
}
function liteFlush(ph) {
  var R = ph.labelReq || [], P = ph.plates || [], free = [], i, k, r, q, at, s, id, box, most;
  ph.labelReq = [];
  for (i = 0; i < R.length; i++) {
    r = R[i]; at = r[8] || r; q = litePlateAt(ph, at[0], at[1]); s = r[10] ? r[4] : liteClean(r[4]);
    if (q) { q.t.push([r[0], r[1], s, r[6]]); continue; }
    for (k = 0; k < free.length && Math.abs(free[k].y - r[1]) > 0.02; k++);      // the same line: one name tag
    if (k === free.length) free.push({ y: r[1], z: r[10] ? r[3] : r[3] * 0.62, a: 9, e: -9, t: [] });
    q = free[k]; q.t.push([r[0], r[1], s, r[6]]); q.a = Math.min(q.a, r[0] - r[2] / 2); q.e = Math.max(q.e, r[0] + r[2] / 2); q.z = Math.min(q.z, r[10] ? r[3] : r[3] * 0.62);
  }
  P = P.filter(function (p) { return (p.s = liteText(ph, p.t) || liteClean(p.p)) || p.b; });
  most = (ph.cap || CROWD.LITE) - phoneBoxes(ph) - 2;        // 2: the line at the top
  P = P.filter(function (p) { return p.b; }).concat(P.filter(function (p) { return !p.b; })); k = P.filter(function (p) { return p.b; }).length;
  if (P.length > Math.max(most, k)) P.length = Math.max(most, k);      // buttons always, other words while there is room
  box = P.length * 2 + free.length <= most; k = 0;
  for (i = 0; i < P.length; i++) {
    q = P[i];
    if (box) { id = privateBox(ph, q.x, q.y, Z_UI, q.w, q.h, 0.02, q.c, null, q.b, q.c); if (id !== null) ph.content.push(id); }
    q.up = q.t.filter(function (r) { return r[1] > q.y + 0.012; }); q.dn = q.t.filter(function (r) { return r[1] <= q.y + 0.012; });
    if (q.up.length && q.dn.length && q.w * 0.93 / textEm(q.s) < 0.038 && P.length * (box ? 2 : 1) + free.length + (k = (k || 0) + 1) <= most) {      // too much for one line: two
      q.id = liteTag(ph, q.x, q.y + q.h * 0.24, q.w, q.h, liteText(ph, q.up), q.h * 0.42, box ? null : q.c); liteTag(ph, q.x, q.y - q.h * 0.24, q.w, q.h, liteText(ph, q.dn), q.h * 0.42, box ? null : q.c);
    } else q.id = liteTag(ph, q.x, q.y, q.w, q.h, q.s || "OK", q.h * 0.62, box ? null : q.c);
  }
  for (i = 0; i < free.length && P.length + i < most; i++) { q = free[i]; liteTag(ph, (q.a + q.e) / 2, q.y, Math.min(0.64, Math.max(q.e - q.a, 0.3)), 0.2, liteText(ph, q.t), q.z, null); }
  ph.plates = P; ph.litePlate = null;
}
function liteLight(ph, now) {                                // the button under the eyes gets a lighter plate: no mesh for it
  if (!PHONE_CONFIG.LIGHT_MS || now - ph.litAt < PHONE_CONFIG.LIGHT_MS) return;
  ph.litAt = now;
  var b = phoneZoneAt(ph.pid), q = null, was = ph.litePlate, i, set = function (p, on) {
    var m = p && p.id && PMESH[p.id];
    if (!m || !m.txt) return;
    if (p.own === undefined) p.own = m.back;
    m.back = on ? pMix(p.c, "#ffffff", 0.4) : p.own; labelWrite(ph, p.id, m.txt[0], m.txt[1], m.txt[2]);
  };
  for (i = 0; b && i < (ph.plates || []).length; i++) if (ph.plates[i].b === b) q = ph.plates[i];
  if (q === was) return;
  set(was, false); set(q, true); ph.litePlate = q;
}
