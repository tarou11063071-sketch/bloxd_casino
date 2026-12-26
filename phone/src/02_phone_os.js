// ============================================================================
// 02_phone_os.js  -  App registry, private meshes, phone body (frame / screen /
//                    status bar), home screen, UI object for apps, clicks, HUD
// ----------------------------------------------------------------------------
// Mesh budget per phone (ph.max, MAX_MESHES 90, 35 when the world is nearly full):
// body 10 (HOME and CLOSE at the bottom are part of it), buttons and pictures of an app at most 24.
// The rest is for extras drawn afterwards: signs (digits / letters), icon art, body details.
// ============================================================================

// ---- App registry (plugin style) -------------------------------------------
// registerApp({
//   id, name, jp (Japanese name), word, wordJp (short names on the screen), iconColor, icon: [dx, dy, w, h, color] (accent part),
//   defaultInstalled, price (Coins, 0 = free), core (cannot be removed), description, descJp,
//   render(playerId, ui)              draw the app (ui.button / ui.block / ui.part / ui.hud)
//   onClick(playerId, btnId, ui)      return true to redraw the app meshes
//   onTick(playerId, ui, now)         optional, called twice per second while open
//   onFrame(playerId, ui, now)        optional, called every tick while open (Camera)
//   onEnter(ph) / onLeave(ph)         optional, the app opens / another app opens or the phone closes
//   hollow: true                      optional, the body gets a real hole to look through (CAM_* geometry)
//   closer: true                      optional, the phone is held closer (CAM_PHONE_SIZE times as big)
//   realText: true                    optional, the app writes with ui.line: name tags in every text mode
//   fast: true                        optional, clicks may follow each other quickly (games)
//   aim(ph, eye, dir, u, now)         optional, returns the unit vector eyes -> phone (own way to follow the eyes)
// })
var APP_REGISTRY = {};
var APP_ORDER = [];
function registerApp(def) {
  if (!def || !def.id || APP_REGISTRY[def.id]) return;
  APP_REGISTRY[def.id] = def;
  APP_ORDER.push(def.id);
}
function appOwned(pid, id) { var a = APP_REGISTRY[id], L = a && PD(pid).apps; return !!a && (!!a.pc || L.indexOf(a.part || id) >= 0 || !!a.part2 && L.indexOf(a.part2) >= 0); }      // part: a screen that belongs to another app
function appName(pid, a) { return a ? (a.jp ? tl(pid, a.name, a.jp) : a.name) : ""; }
function appWord(pid, a) { return isJP(pid) ? a.wordJp || a.jp || a.name : a.word || a.name; }
function appDesc(pid, a) { return isJP(pid) ? (a.descJp || a.description || "") : (a.description || ""); }

// ---- Colors ----------------------------------------------------------------
function pColor(hex) {
  var v = parseInt(hex.slice(1), 16);
  var r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  if (PHONE_CONFIG.COLOR_FORMAT === "hex") return hex;
  if (PHONE_CONFIG.COLOR_FORMAT === "rgb01") return [r / 255, g / 255, b / 255];
  return [r, g, b];
}
function pShade(hex, f) {
  var v = parseInt(hex.slice(1), 16);
  var r = Math.min(255, Math.floor(((v >> 16) & 255) * f)), g = Math.min(255, Math.floor(((v >> 8) & 255) * f)), b = Math.min(255, Math.floor((v & 255) * f));
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// ---- Contrast: letters have to stand out from what is behind them ----
function pLum(hex) { var v = parseInt(hex.slice(1), 16); return ((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11; }
function pFace(hex) { var l = pLum(hex); return l > 88 && l <= 138 ? pShade(hex, 88 / l) : hex; }      // button color: medium ones darker, for white letters
function pDeep(hex) { var l = pLum(hex); return l > 84 ? pShade(hex, 84 / l) : hex; }       // name tags are white with a black edge: every button behind them is dark enough
function pInk(fg, bg) { return Math.abs(pLum(fg) - pLum(bg)) < 90 ? labelColor(bg) : fg; }

// ---- Phone state ---------------------------------------------------------------
// PHONES[pid] = { pid, frame, origin, chrome: [ids], content: [ids], app, appState: {},
//                 timers: [{at, fn}], hud: [lines], screenText: [lines] }
var PHONES = {};
// PMESH[id] = { id, pid, btnId, lx, ly, lz, h, wx, wy, wz, ww, wh, wd }
var PMESH = {};
var PMESH_COUNT = 0;
var PMESH_FAILED = 0;            // meshes the game did not create (see /phone_max)

// Local frame: lx = right (as the owner sees it), ly = up, lz = toward the owner
function phoneFrame(cx, cy, cz, fx, fz) {
  return { ox: cx, oy: cy, oz: cz, Fx: fx, Fz: fz, Rx: -fz, Rz: fx };
}
function phoneToWorld(fr, lx, ly, lz) {
  if (fr.up) { var s = fr.up[0], c = fr.up[1]; return [fr.ox + lx * fr.Rx - ly * s * fr.Fx + lz * c * fr.Fx, fr.oy + ly * c + lz * s, fr.oz + lx * fr.Rz - ly * s * fr.Fz + lz * c * fr.Fz]; }      // leans with the view (camera in the hands)
  return [fr.ox + lx * fr.Rx + lz * fr.Fx, fr.oy + ly, fr.oz + lx * fr.Rz + lz * fr.Fz];
}

// Create one private mesh: hidden for everyone, visible only for the owner.
// prompt (optional) = text shown when the owner looks at it; btnId = clickable.
// isLabel = name tag host, counted on its own.
function phoneBoxes(ph) { return ph.chrome.length + ph.content.length - ph.nBlocks - (ph.nKeys || 0) + (ph.lit ? 1 : 0); }      // block letters are another kind of mesh; the keys of a PC make room when something else needs it (pcKeyGive)
function phoneRoom(ph) { var n = phoneBoxes(ph); if (PHONE_CROWD && !ph.lite && !ph.pc && ph.cap) return Math.min(Math.floor(ph.cap * 0.72) - (n - ph.nLabels), ph.cap - n); return Math.min(ph.max - (n - ph.nLabels), PHONE_CONFIG.HARD_MESHES - n); }
function phoneRoomFor(ph, labels) { var n = phoneBoxes(ph); return Math.min(ph.max - (n - ph.nLabels), PHONE_CONFIG.HARD_MESHES - n - labels); }      // boxes left when so many name tags are still to come
// The next screen takes over what stands at the same place and looks the same (task bar, frame, words that stay): no new mesh, no api call.
// phoneKeep puts the old screen aside, privateBox takes from it, phoneKeepEnd deletes what nobody wanted
function keepKey(x, y, z, w, h, d, look) { return Math.round(x * 1e4) + "," + Math.round(y * 1e4) + "," + Math.round(z * 1e4) + "," + Math.round(w * 1e4) + "," + Math.round(h * 1e4) + "," + Math.round(d * 1e4) + "," + look; }
function phoneKeep(ph) {
  var K = { left: {}, at: {}, like: {} }, L = ph.content, i, m, k;
  var put = function (O, k, id) { (O[k] || (O[k] = [])).push(id); };
  phoneKeepEnd(ph);
  if (PMESH_COUNT > PHONE_CONFIG.TOTAL_MESH_LIMIT - 100 || lettersOn(ph.pid)) return;      // hardly any room in the world: the old ones go first
  for (i = 0; i < L.length; i++) if ((m = PMESH[L[i]]) && m.look && !m.hid) { put(K.at, keepKey(m.lx, m.ly, m.lz, m.lw, m.h, m.ld, m.look), m.id); put(K.like, keepKey(0, 0, 0, m.lw, m.h, m.ld, m.look), m.id); K.left[m.id] = m; L[i] = null; }
  ph.keep = K;
}
function phoneKeepEnd(ph) { var K = ph.keep, k; ph.keep = null; if (K) for (k in K.left) pDelete(K.left[k].id); }
// An old mesh for this place, or null: the same one, or one that looks the same and stands near, then it is moved (1 call; a new one needs 6)
function phoneKept(ph, x, y, z, w, h, d, look) {
  var K = ph.keep, L = K.at[keepKey(x, y, z, w, h, d, look)] || [], best = null, far = 0.45 * ph.S, p, m, i, q;
  for (i = L.length; i--;) if (K.left[L[i]] && PMESH[L[i]]) { m = PMESH[L[i]]; delete K.left[m.id]; m.cap = null; return m; }
  L = K.like[keepKey(0, 0, 0, w, h, d, look)] || [];
  for (i = L.length; i--;) if (K.left[L[i]] && PMESH[L[i]]) { m = PMESH[L[i]]; q = Math.abs(m.lx - x) + Math.abs(m.ly - y); if (q < far) { far = q; best = m; } }
  if (!(m = best)) return null;
  delete K.left[m.id]; m.cap = m.txt = null;
  p = phoneToWorld(ph.frame, x, y, z); m.lx = x; m.ly = y; m.lz = z; m.wx = p[0]; m.wy = p[1]; m.wz = p[2];
  if (m.isLabel) m.size = 0; else pPlace(m, ph);             // words: labelHost sends the place
  return m;
}
function privateBox(ph, lx, ly, lz, w, h, d, color, prompt, btnId, emissive, isLabel) {
  if (!isLabel && phoneRoom(ph) <= 0) { ph.overBudget = (ph.overBudget || 0) + 1; return null; }
  if (PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT && !letterGive() && !outGive()) return null;
  if (ph.nKeys) pcKeyGive(ph);
  var S = ph.S;
  lx *= S; ly *= S; lz *= S; w *= S; h *= S; d *= S;
  var fr = ph.frame, side = phoneSide(ph);
  var ww = side ? d : w, wd = side ? w : d;
  var body = ph.inChrome && (color === ph.metal || color === ph.edge), glow = emissive || pShade(color, body ? PHONE_CONFIG.SELF_LIGHT : PHONE_CONFIG.SCREEN_GLOW);
  var cf = isLabel && phoneTextCfg(ph.pid), look = (cf ? "L" + [cf.mode, cf.up, cf.k, PD(ph.pid).farUp, ph.farTest] : color + glow + (body ? 1 : 0)) + "|" + (prompt || "") + "|" + (btnId || ""), m = ph.keep && phoneKept(ph, lx, ly, lz, w, h, d, look);
  if (m) {
    if (prompt && btnId && !ph.inChrome) noteScreenText(ph, prompt);
    return m.id;
  }
  var opts = {
    width: ww, height: h, depth: wd,
    diffuseColor: pColor(body ? color : pShade(color, PHONE_CONFIG.SCREEN_SUN * (glow === color ? 0.3 : 1))),      // glows fully already (photos): exact colors
    emissiveColor: pColor(glow),
    hideDist: ph.hideDist || PHONE_CONFIG.MESH_HIDE_DIST      // a phone in front of the camera may be far from the player
  };
  var id = apiTry("attemptCreateMeshEntity", "Box", opts, "");
  if (id === null || id === undefined) { PMESH_FAILED++; return null; }     // the game refused this mesh
  PMESH_COUNT++;
  var pid = ph.pid;
  var p = phoneToWorld(fr, lx, ly, lz);
  PMESH[id] = { id: id, pid: pid, btnId: btnId || null, lx: lx, ly: ly, lz: lz, lw: w, h: h, ld: d, prompt: prompt || null, color: color, glow: glow,
                wx: p[0], wy: p[1], wz: p[2], ww: ww, wh: h, wd: wd, look: look };
  if (ph.pub) publicMesh(pid, id); else { privateMesh(pid, id, prompt && ph.pc && labelsOn(pid) && PHONE_CONFIG.SHORT_PROMPT || prompt); visNote(ph, id); }
  if (!isLabel || emissive) pPlace(PMESH[id], ph);                       // words: labelHost knows their place
  if (prompt && btnId && !ph.inChrome) noteScreenText(ph, prompt);
  return id;
}

// Visible for the owner only. prompt = text next to the crosshair while the owner looks at it.
function privateMesh(pid, id, prompt) {
  if (PHONE_CONFIG.PRIVATE) {
    apiTry("setTargetedPlayerSettingForEveryone", id, "canSee", false);
    pEnt(pid, id, "canSee", true);
  }
  if (textTop(pid)) meshTop(pid, id);
  if (!prompt) return;
  pEnt(pid, id, "interactable", true);
  pEnt(pid, id, "interactionPrompt", prompt);
}
function meshTop(pid, id) { pEnt(pid, id, "zIndex", 1); }      // drawn over the world
// The word is on the button already: next to the crosshair only OK, so nothing else gets covered
function promptShort(ph, m) {
  var s = PHONE_CONFIG.SHORT_PROMPT;
  if (!s || !m || !m.btnId || !m.prompt || m.isShort) return;
  [ph.chrome, ph.content].forEach(function (L) { L.forEach(function (id) {      // every part of an icon
    var q = PMESH[id];
    if (!q || q.btnId !== m.btnId || !q.prompt || q.isShort) return;
    q.isShort = true;
    pEnt(ph.pid, id, "interactionPrompt", s);
  }); });
}

// Button text for the HUD (RightInfoText): "> [OPEN] Bank". Same text twice is kept once.
function noteScreenText(ph, text) {
  var L = ph.screenText || (ph.screenText = []);
  var line = "> " + String(text).replace(/\s+/g, " ").trim();
  if (L.length < PHONE_CONFIG.HUD_SCREEN_LINES && L.indexOf(line) < 0) L.push(line);
}

// Per-player settings can get lost when many meshes are made in one tick: every new mesh gets "visible for the owner" sent once more, a moment later
function visNote(ph, id) { (ph.vis || (ph.vis = [])).push([id, Date.now() + 300]); }
function refreshPhoneVisibility(ph, n) {
  if (!PHONE_CONFIG.PRIVATE) return;
  var Q = ph.vis || [], q, m, c = ph.chrome, i;
  while (n > 0 && Q.length && Q[0][1] <= Date.now()) {
    q = Q.shift();
    if (!(m = PMESH[q[0]])) continue;                        // gone already
    if (!m.hid) { pEnt(ph.pid, q[0], "canSee", true); n--; }      // hid: under a banner
  }
  if (Q.length || (ph.visAt = (ph.visAt || 0) + 1) % PHONE_CONFIG.VIS_REFRESH_IDLE || !(i = c.length + ph.content.length)) return;
  i = ph.visIdx = ((ph.visIdx || 0) + 1) % i; q = i < c.length ? c[i] : ph.content[i - c.length];
  if (PMESH[q] && !PMESH[q].hid) pEnt(ph.pid, q, "canSee", true);
}

function pMove(ph, id, lx, ly, lz) {
  var m = PMESH[id];
  if (!m) return;
  var S = ph.S;
  var p = phoneToWorld(ph.frame, lx * S, ly * S, lz * S);
  m.lx = lx * S; m.ly = ly * S; m.lz = lz * S; m.wx = p[0]; m.wy = p[1]; m.wz = p[2];
  pPlace(m, ph);
}

// Send the place of a mesh. Boxes stand on their position; mid: the middle of the mesh is there
function pPlace(m, ph) {
  var att = ph && phoneAttached(ph), o, w;
  var id = m.id, q = m.isLabel && ph ? labelSpot(m, ph) : [m.wx, m.wy, m.wz], y = PHONE_CONFIG.MESH_ANCHOR === "bottom" && !m.mid ? q[1] - m.h / 2 : q[1];
  if (att) {
    o = [q[0] - ph.base[0], y - ph.base[1], q[2] - ph.base[2]]; w = m.off;
    if (!w) { try { api.setPosition(id, q[0], y, q[2]); } catch (e0) { phoneError(e0); } }
    if (!w || Math.abs(o[0] - w[0]) + Math.abs(o[1] - w[1]) + Math.abs(o[2] - w[2]) > 0.0004) attachTo(ph.pid, id, m.off = o, w);
  } else {
    if (m.off) { m.off = null; attachEnd(m.pid, id); }
    try { api.setPosition(id, q[0], y, q[2]); } catch (e) { phoneError(e); }
  }
  if (!ph || !ph.free || (m.yaw || 0) === ph.yaw && (m.tilt || 0) === (ph.tilt || 0) || PHONE_TURN_REFUSED) return;
  m.yaw = ph.yaw; m.tilt = ph.tilt;                                          // the mesh turns around its middle, like the phone (only sent when it changed)
  try { api.setEntityRotation(id, (ph.lean || 0) * (ph.tilt || 0), ph.free * ph.yaw, 0); }
  catch (e) { PHONE_TURN_REFUSED = true; PHONE_ERRORS.push("phone turn: " + String(e && e.message || e)); }      // phoneFollow builds it again in 4 directions
}

// ---- Carried by the game ---------------------------------------------------------
// addFollowingEntityToPlayer keeps a mesh at the same place beside the player: no api call per mesh and step while walking.
// The docs do not say much about it, so one hidden mesh tries it out first (attachTry). PHONE_ATT: null = not known yet, 1 = works,
// 2 = works, but a new place needs removeFollowingEntityFromPlayer first, 0 = does not work here (then setPosition for every mesh, as before)
var PHONE_ATT = null, ATT_TRY = null;
function attachMode(pid) { var d = PD(pid), v; if (d.att === undefined) { v = dbGetP(pid, PHONE_CONFIG.DB_ATTACH); d.att = v === "on" || v === "off" ? v : null; } return d.att || PHONE_CONFIG.ATTACH; }
function attachModeSet(pid, v) { PD(pid).att = v === "auto" ? null : v; dbSetP(pid, PHONE_CONFIG.DB_ATTACH, v); if (v !== "off") PHONE_ATT = null; }
function phoneAttached(ph) {
  var own = APP_REGISTRY[ph.app], v;
  if (!PHONE_CONFIG.FOLLOW || !ph.base || ph.fix || PHONES[ph.pid] !== ph && !ph.pub || ph.frame.up || own && own.aim) return false;
  v = attachMode(ph.pid);
  return v === "on" || v !== "off" && PHONE_ATT > 0;
}
function attachTo(pid, id, o, again) {
  if (again && PHONE_ATT !== 1) attachEnd(pid, id);
  apiTry("addFollowingEntityToPlayer", pid, id, o, false);
}
function attachEnd(pid, id) { apiTry("removeFollowingEntityFromPlayer", pid, id); }
function attachTryEnd() { var t = ATT_TRY; ATT_TRY = null; if (t) apiTry("deleteMeshEntity", t.id); }
function attachTry(pid, pos, still) {
  var t = ATT_TRY, p, d, ok;
  if (!t) {
    if (typeof api.addFollowingEntityToPlayer !== "function") { PHONE_ATT = 0; return; }
    if (PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT) return;
    p = psafe(function () { return api.attemptCreateMeshEntity("Box", { width: 0.01, height: 0.01, depth: 0.01, hideDist: 1 }, ""); }, null);
    if (p === null || p === undefined) return;
    t = ATT_TRY = { pid: pid, id: p, n: 0, k: 0, off: [0.7, 3, 0.3] };
    psafe(function () { api.setTargetedPlayerSettingForEveryone(p, "canSee", false); api.setPosition(p, pos[0], pos[1] + 6, pos[2]); }, null);
    apiTry("addFollowingEntityToPlayer", pid, p, t.off, false);
    return;
  }
  if (t.pid !== pid || !still) return;                       // the place is read one step late: only looked at while the player stands
  try { p = api.getPosition(t.id); } catch (e) { p = null; }
  d = p ? Math.abs(p[0] - pos[0] - t.off[0]) + Math.abs(p[1] - pos[1] - t.off[1]) + Math.abs(p[2] - pos[2] - t.off[2]) : 9;
  ok = d < 0.2;
  if (!ok && ++t.n < 10) return;
  if (!ok && t.k === 1) {                                    // the second place was not taken: remove first
    t.k = 2; t.n = 0;
    psafe(function () { api.removeFollowingEntityFromPlayer(pid, t.id); api.addFollowingEntityToPlayer(pid, t.id, t.off, false); }, null);
    return;
  }
  if (ok && !t.k) { t.k = 1; t.n = 0; t.off = [-0.6, 4, -0.8]; apiTry("addFollowingEntityToPlayer", pid, t.id, t.off, false); return; }
  PHONE_ATT = ok ? t.k : 0;
  attachTryEnd();
}
// Still beside the player? Something moved the meshes away (or the game does it in another way than thought): back to setPosition
function attachCheck(ph, pos, now) {
  if (now - (ph.attAt || 0) < 700 || attachMode(ph.pid) === "on") return;
  ph.attAt = now;
  var m = PMESH[ph.chrome[0]], p;
  if (!m || !m.off) return;
  try { p = api.getPosition(m.id); } catch (e) { p = null; }
  if (p && Math.abs(p[0] - pos[0] - m.off[0]) + Math.abs(p[1] - pos[1] - m.off[1]) + Math.abs(p[2] - pos[2] - m.off[2]) < 0.4) ph.attBad = 0;
  else if ((ph.attBad = (ph.attBad || 0) + 1) > 2) PHONE_ATT = 0;
}

// ---- Direction of the phone -------------------------------------------------------
// ph.free: 1 or -1 = the meshes turn (360 degrees), 0 = 4 directions made with swapped sizes.
// ph.yaw: angle of the front, 0 = toward +z, 90 degrees = toward +x
var PHONE_TURNS = ["360", "360b", "90"], PHONE_TURN_REFUSED = false;
function phoneTurn(pid) {
  var d = PD(pid);
  if (d.turn === undefined) { var v = dbGetP(pid, PHONE_CONFIG.DB_TURN); d.turn = PHONE_TURNS.indexOf(v) >= 0 ? v : null; }
  return PHONE_TURN_REFUSED ? "90" : d.turn || PHONE_CONFIG.TURN;
}
function phoneTurnSet(pid, v) {
  PD(pid).turn = v; dbSetP(pid, PHONE_CONFIG.DB_TURN, v);
  if (v !== "90") PHONE_TURN_REFUSED = false;
  phoneReopen(pid);
}
// 4 directions, front along x: width and depth are swapped
function phoneSide(ph) { return !ph.free && Math.abs(ph.frame.Fx) > 0.5; }
// The front of the phone looks to (fx, fz), a unit vector
function phoneTurnTo(ph, fx, fz) { var fr = ph.frame; fr.Fx = fx; fr.Fz = fz; fr.Rx = -fz; fr.Rz = fx; ph.yaw = Math.atan2(fx, fz); }

// Put every mesh of the phone at the (already moved) frame
function pReposition(ph) {
  var all = ph.chrome.concat(ph.content, ph.lit ? [ph.lit] : []);
  for (var i = 0; i < all.length; i++) {
    var m = PMESH[all[i]];
    if (!m) continue;
    var p = phoneToWorld(ph.frame, m.lx, m.ly, m.lz);
    m.wx = p[0]; m.wy = p[1]; m.wz = p[2];
    pPlace(m, ph);
  }
}

// How far the phone is held from the eyes (each player can choose)
function phoneDist(pid) {
  var d = PD(pid);
  if (d.dist === undefined) {
    var v = dbGetP(pid, PHONE_CONFIG.DB_DIST), ok = function (x) { return typeof x === "number" && x >= 0.3 && x <= 3; };
    if (!ok(v)) { v = dbGetP(pid, PHONE_CONFIG.DB_DIST_OLD); if (ok(v)) { v = v > 1.65 ? 1.4 : v > 1.35 ? 1.15 : Math.max(0.3, Math.round(v * 0.86 * 100) / 100); dbSetP(pid, PHONE_CONFIG.DB_DIST, v); } }      // the same choice, but closer than in the older version
    d.dist = ok(v) ? v : 0;
  }
  return d.dist || PHONE_CONFIG.DISTANCE;
}
function phoneDistSet(pid, v) {
  PD(pid).dist = v; dbSetP(pid, PHONE_CONFIG.DB_DIST, v);
  phoneReopen(pid);
}
function phoneReopen(pid) {
  var ph = PHONES[pid];
  if (!ph) return;
  var app = ph.app, st = ph.appState[app];
  closePhone(pid, true);
  PD(pid).put = ph.fix && ph.fix.slice(0, 3).concat(ph.frame.Fx, ph.frame.Fz);                                      // it stays where it was put
  ph = openPhone(pid, app);
  if (ph && app === "settings") { ph.appState.settings = st; phoneRenderApp(ph); }
}
// closer apps (camera, gallery) look equally big at every distance
function phoneBig(pid, appId) { return isPcApp(appId) ? PC_BIG * (PCD(pid).big ? 1.22 : 1) : APP_REGISTRY[appId] && APP_REGISTRY[appId].closer ? Math.max(1, Math.min(1.8, PHONE_CONFIG.CAM_PHONE_SIZE * phoneDist(pid) / 1.15)) : 1; }
// Every edge of the phone can be looked at before it moves
function phoneDeadAngle(ph) { return Math.min(1.2, Math.atan(Math.tan(PHONE_CONFIG.FOLLOW_DEAD_DEG * Math.PI / 180) * ph.big * (ph.pc ? 1.5 : 1) * PHONE_CONFIG.SCALE * Math.max(1, 1.7 / phoneDist(ph.pid)))); }

// Follow the eyes. The vector eyes -> phone is kept; when the view is more than
// FOLLOW_DEAD_DEG away from it, the vector is pulled toward the view (smoothed) until the phone is in front again.
// The phone always faces the eyes: every mesh is turned with it (ph.free). In the mode with 4 directions
// the body is built again when the phone swings to another one.
var PHONE_SHARE = 1;                                            // many open phones take turns: 3 or 4 phones move every 2nd tick, 5 or 6 every 3rd
// ---- Put down -------------------------------------------------------------------
// ph.fix = [x, y, z]: the screen stands there and does not move, wherever the player looks or walks. The way it goes: phoneOpen finds the place
// (computers always, the phone when it was put on a block), setPhoneNear sets it up, phoneFixed keeps the words on their buttons.
// Free place on the block that the player looks at. mode 0: any side of it (desktop), 1: only on top of it, not on a wall (phone), 2: also in front of the player, down to the floor (laptop)
function phoneSpot(pid, far, mode) {
  var g = phoneGaze(pid), d, t, x, y, z, was = null, n, hit = false, free = function (y) { return /^(air|.*tall grass|.*flower)?$/i.test(blockAt(x, y, z)); };
  if (!g) return null;
  d = g.dir;
  if (mode === 2 && d[1] < -0.6) { n = phoneFacing(pid).free; d = [n[0] * 0.75, -0.6, n[1] * 0.75]; }      // not under the feet
  for (t = 0.4; t < far && !hit; t += 0.1) {
    x = Math.floor(g.o[0] + d[0] * t); y = Math.floor(g.o[1] + d[1] * t); z = Math.floor(g.o[2] + d[2] * t);
    if (free(y)) was = [x, y, z]; else hit = true;
  }
  if (!hit && mode < 2) return null;
  if (mode === 1 && (y + 1 > g.o[1] || !free(y + 1))) return null;      // a wall
  if (hit && free(y + 1)) y++;
  else if (was) { x = was[0]; y = was[1]; z = was[2]; for (n = 0; n < 4 && free(y - 1); n++) y--; if (n > 3) return null; } else return null;
  return mode && Math.abs(x + 0.5 - g.o[0]) + Math.abs(z + 0.5 - g.o[2]) < 0.8 ? null : [x + 0.5, y, z + 0.5];
}
function phoneFixed(ph, eye) {
  var fr = ph.frame, v = [fr.ox - eye[0], fr.oy - eye[1], fr.oz - eye[2]], w = ph.vec, i, m;
  if (ph.still && camFar(eye, ph.still) > 1) pcLook(ph, false);
  if (Math.abs(v[0] - w[0]) + Math.abs(v[1] - w[1]) + Math.abs(v[2] - w[2]) < 0.04) return;      // looking around costs nothing
  ph.vec = v;
  for (i = 0; i < ph.content.length; i++) if ((m = PMESH[ph.content[i]]) && m.isLabel) pPlace(m, ph);
}
function phoneFollow(ph, now) {
  var calm = ph.fix || !ATT_TRY && (ph.att || now - (ph.moveAt || 0) > 400);      // nobody walks (or the game carries it): half as many, bigger steps
  if (!PHONE_CONFIG.FOLLOW && !ph.fix || now - ph.followAt < (calm ? 100 : PHONE_CONFIG.FOLLOW_MS) * (ph.att ? 1 : PHONE_SHARE)) return;
  var gap = Math.min(1000, now - ph.followAt) / 1000;
  ph.followAt = now;
  var pid = ph.pid;
  var info = camSee(pid);
  var pos = camPos(pid);
  if (!info || !info.dir || !pos) return;
  var eye = info.camPos || [pos[0], pos[1] + PHONE_CONFIG.EYE_HEIGHT, pos[2]], was = ph.posWas || pos;
  if (ph.fix && ((APP_REGISTRY[ph.app] || {}).aim || ph.free && PHONE_TURN_REFUSED)) ph.fix = null;      // the camera: back in the hand
  if (ph.fix) { phoneFixed(ph, eye); return; }
  var step = [pos[0] - was[0], pos[1] - was[1], pos[2] - was[2]], still = Math.abs(step[0]) + Math.abs(step[1]) + Math.abs(step[2]) < 0.01, att, switched, i, m;
  if (PHONE_ATT === null && attachMode(pid) === "auto") attachTry(pid, pos, still);
  if (ph.att && still) attachCheck(ph, pos, now);
  ph.base = ph.base || pos.slice();
  att = phoneAttached(ph); switched = !!ph.att !== att; ph.att = att;
  if (att) {                                                  // the eyes are above the feet: small steps between the two readings are not real
    var eo = [eye[0] - pos[0], eye[1] - pos[1], eye[2] - pos[2]], ew = ph.eyeOff;
    if (ew && Math.abs(eo[0]) + Math.abs(eo[2]) < 0.8 && Math.abs(eo[1] - ew[1]) < 0.06 && (!still || now - (ph.moveAt || 0) < 200)) eo = ew;
    ph.eyeOff = eo; eye = [pos[0] + eo[0], pos[1] + eo[1], pos[2] + eo[2]];
  } else ph.eyeOff = null;
  var dl = Math.sqrt(info.dir[0] * info.dir[0] + info.dir[1] * info.dir[1] + info.dir[2] * info.dir[2]) || 1;
  var dir = [info.dir[0] / dl, info.dir[1] / dl, info.dir[2] / dl];
  var v = ph.vec, vlen = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  var u = [v[0] / vlen, v[1] / vlen, v[2] / vlen];
  var dot = Math.max(-1, Math.min(1, u[0] * dir[0] + u[1] * dir[1] + u[2] * dir[2]));
  var dead = phoneDeadAngle(ph), own = APP_REGISTRY[ph.app];
  if (own && own.aim) {
    u = psafe(function () { return own.aim(ph, eye, dir, u, now); }, null) || u;
  } else if ((ph.chase = Math.acos(dot) > dead || ph.chase && Math.acos(dot) > 0.06)) {
    // w = part of u that is not along the view; the target sits in the middle of the view, or `dead` away from it toward u
    if (PHONE_CONFIG.FOLLOW_CENTER) dead = 0.03; else ph.chase = false;
    var w = [u[0] - dir[0] * dot, u[1] - dir[1] * dot, u[2] - dir[2] * dot];
    var wl = Math.sqrt(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]);
    if (wl < 1e-6) w = [-dir[2], 0, dir[0]], wl = Math.sqrt(w[0] * w[0] + w[2] * w[2]) || 1;
    var c = Math.cos(dead), s = Math.sin(dead);
    var t = [dir[0] * c + w[0] / wl * s, dir[1] * c + w[1] / wl * s, dir[2] * c + w[2] / wl * s];
    var k = Math.max(0.05, Math.min(1, PHONE_CONFIG.FOLLOW_SMOOTH * (calm ? 1.55 : 1)));
    var nu = [u[0] + (t[0] - u[0]) * k, u[1] + (t[1] - u[1]) * k, u[2] + (t[2] - u[2]) * k];
    var nl = Math.sqrt(nu[0] * nu[0] + nu[1] * nu[1] + nu[2] * nu[2]) || 1;
    u = [nu[0] / nl, nu[1] / nl, nu[2] / nl];
  }
  ph.vec = [u[0] * vlen, u[1] * vlen, u[2] * vlen];
  if (Math.abs(was[0] - pos[0]) + Math.abs(was[1] - pos[1]) + Math.abs(was[2] - pos[2]) > 0.04) ph.moveAt = now;
  ph.posWas = pos.slice();
  labelFlat(ph, !att && now - (ph.moveAt || 0) < PHONE_CONFIG.TEXT_FLAT_MS, now);
  var resized = false;
  if (now - ph.nearAt >= (ph.near || calm && !ph.chase ? 1200 : 300)) {        // quick to come closer, slow to go back
    ph.nearAt = now;
    var nb = phoneFit(ph, eye);
    if (nb <= ph.fit || now - (ph.moveAt || 0) < 400) ph.upAt = 0; else if (!ph.upAt) ph.upAt = now;
    if (nb < ph.fit || nb > ph.fit && ph.upAt && (ph.near || now - ph.upAt >= PHONE_CONFIG.SHARP_UP_MS)) { setPhoneNear(ph, nb); ph.upAt = 0; resized = true; }
  }
  ph.origin = [pos[0], pos[1], pos[2]];                   // moving with the player is not "walking away"
  var a = ph.axis, hx = u[0], hz = u[2], hl = Math.sqrt(hx * hx + hz * hz), turned = false, spun = false;
  if (ph.free && PHONE_TURN_REFUSED) { ph.free = 0; ph.axis = Math.abs(hx) > Math.abs(hz) ? [hx > 0 ? 1 : -1, 0] : [0, hz > 0 ? 1 : -1]; turned = true; }
  else if (ph.free) {                                      // front toward the eyes
    if (hl > 0.12 && Math.abs(Math.sin((Math.atan2(-hx, -hz) - ph.yaw) / 2)) > Math.sin(PHONE_CONFIG.TURN_STEP_DEG * Math.PI / 360)) { phoneTurnTo(ph, -hx / hl, -hz / hl); spun = true; }
  } else if (hl > 0.3) {                                   // snapped to 4 axes with some hysteresis
    var cand = Math.abs(hx) > Math.abs(hz) ? [hx > 0 ? 1 : -1, 0] : [0, hz > 0 ? 1 : -1];
    var along = a[0] ? Math.abs(hx) : Math.abs(hz), across = cand[0] ? Math.abs(hx) : Math.abs(hz);
    if ((cand[0] !== a[0] || cand[1] !== a[1]) && across > along * 1.35 && now - ph.turnAt >= PHONE_CONFIG.FOLLOW_TURN_MS) {
      ph.axis = cand; ph.turnAt = now; turned = true;
    }
  }
  var cx = eye[0] + ph.vec[0], cy = eye[1] + ph.vec[1], cz = eye[2] + ph.vec[2];
  var fr = ph.frame, sp = Math.sqrt(step[0] * step[0] + step[2] * step[2]) / (gap || 1), ld = PHONE_CONFIG.FOLLOW_LEAD;
  if (!att && !(own && own.aim) && ld > 0 && sp > 0.8 && sp < 14) {      // walking: the picture comes late, so the phone goes ahead
    ph.go = ph.go || [0, 0];
    ph.go[0] += (step[0] / gap * ld - ph.go[0]) * 0.5; ph.go[1] += (step[2] / gap * ld - ph.go[1]) * 0.5;
    cx += ph.go[0]; cz += ph.go[1];
  } else ph.go = null;
  if (att && !switched && !turned && !resized && !spun) {     // the game carries it: only the numbers here go along
    var bx = pos[0] - ph.base[0], by = pos[1] - ph.base[1], bz = pos[2] - ph.base[2], all = ph.chrome.concat(ph.content, ph.lit ? [ph.lit] : []);
    fr.ox += bx; fr.oy += by; fr.oz += bz; ph.base = pos.slice();
    for (i = 0; i < all.length; i++) if ((m = PMESH[all[i]])) { m.wx += bx; m.wy += by; m.wz += bz; }
  }
  ph.base = pos.slice();
  if (turned || resized) {
    ph.frame = ph.free ? phoneFrame(cx, cy, cz, fr.Fx, fr.Fz) : phoneFrame(cx, cy, cz, -ph.axis[0], -ph.axis[1]);
    if (!ph.free) ph.yaw = 0;
    clearContent(ph);
    pDeleteList(ph.chrome);
    buildChrome(ph);
    phoneRenderApp(ph);                                  // timers are kept
    return;
  }
  var mv = Math.abs(cx - fr.ox) + Math.abs(cy - fr.oy) + Math.abs(cz - fr.oz);
  if (mv < 0.003 * Math.max(1, ph.fit) / ph.lens && !spun && !switched) return;
  fr.ox = cx; fr.oy = cy; fr.oz = cz;
  pReposition(ph);
}

function pDelete(id) {
  if (id === null || id === undefined || !PMESH[id]) return;      // gone already
  if (ENT_Q) delete ENT_Q[id + "|" + PMESH[id].pid];
  delete PMESH[id];
  apiTry("deleteMeshEntity", id);
  PMESH_COUNT = Math.max(0, PMESH_COUNT - 1);
}
function pDeleteList(list) {
  for (var i = 0; i < list.length; i++) pDelete(list[i]);
  list.length = 0;
}

function clearContent(ph) { phoneUnlight(ph); ph.words = []; pDeleteList(ph.content); ph.nKeys = ph.nLabels = 0; ph.nBlocks = 0; ph.nTiles = 0; ph.tiles = []; ph.names = {}; }

// Real size and distance x this (it always looks the same): as far away as there is room, because then the words are sharper.
// Something solid where the phone would be: it comes closer.
function phoneSharp(pid) { var d = PD(pid); if (d.sharp === undefined) d.sharp = dbGetP(pid, PHONE_CONFIG.DB_SHARP) !== "off"; return d.sharp; }
function phoneSharpSet(pid, on) { PD(pid).sharp = on; dbSetP(pid, PHONE_CONFIG.DB_SHARP, on ? "on" : "off"); phoneReopen(pid); }
function sharpSteps(pid, D) { return (phoneSharp(pid) ? PHONE_CONFIG.SHARP : []).filter(function (k) { return D * k <= PHONE_CONFIG.SHARP_FAR; }).concat(1); }
function sharpFree(pid, eye, D) {                             // nobody stands between the eyes and a phone that far away
  for (var i = 0, L = onlineIds(); i < L.length && i < 16; i++) if (L[i] !== pid) { var p = camPos(L[i]); if (p && Math.abs(p[0] - eye[0]) < D && Math.abs(p[2] - eye[2]) < D && Math.abs(p[1] - eye[1]) < 3) return false; }
  return true;
}
function phoneFit(ph, eye) {
  if (ph.fix) {                                              // looks nearly as big as in the hand, but not bigger than a big screen
    var f = ph.fix, x = f[0] - eye[0], y = f[1] + 0.8 - eye[1], z = f[2] - eye[2], k = Math.max(0.7, Math.min(Math.sqrt(x * x + y * y + z * z) / phoneDist(ph.pid), 1.4 / ph.big));
    while (k > 0.5 && phoneBlocked(ph, eye, k)) k *= 0.85;
    return k;
  }
  if (textTop(ph.pid)) return PHONE_CONFIG.TEXT_TOP / phoneDist(ph.pid);      // walls do not hide it
  var L = sharpSteps(ph.pid, phoneDist(ph.pid));
  if (L.length > 1 && !sharpFree(ph.pid, eye, PHONE_CONFIG.SHARP_FAR)) L = [1];
  L = L.concat(0.75);
  for (var i = 0; i < L.length; i++) if (!phoneBlocked(ph, eye, L[i]) && !(L[i] > 1 && phoneBlocked(ph, eye, L[i] / 2))) return L[i];
  return PHONE_CONFIG.NEAR;
}
function phoneBlocked(ph, eye, k) {
  var S = PHONE_CONFIG.SCALE * k * ph.big / ph.lens, D = phoneDist(ph.pid) * k, v = ph.vec, vl = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  var cx = eye[0] + v[0] / vl * D, cy = eye[1] + v[1] / vl * D, cz = eye[2] + v[2] / vl * D, rx = ph.frame.Rx, rz = ph.frame.Rz;
  if (ph.fix) { cx = ph.fix[0]; cy = ph.fix[1] + phoneFoot(ph) * S; cz = ph.fix[2]; }
  for (var i = 0; i < 6; i++) {
    var sx = (i % 2 ? 1 : -1) * (ph.pc ? 0.95 : 0.4) * S, sy = (Math.floor(i / 2) - 1) * (ph.pc || ph.fix ? 0.55 : 0.7) * S;      // not the block it stands on
    var n = blockAt(Math.floor(cx + rx * sx), Math.floor(cy + sy), Math.floor(cz + rz * sx));
    if (n && !/^air$|water|tall grass|flower|carpet/i.test(n)) return true;
  }
  return false;
}
function phoneFoot(ph) { return ph.pc ? ph.pc === "d" ? 0.72 : 0.61 : 0.69; }      // middle of the screen above the ground
function setPhoneNear(ph, k) {
  if (ph.fix) {
    var e = camEye(ph), fr = ph.frame;
    ph.fit = k; ph.near = false; ph.S = PHONE_CONFIG.SCALE * k * ph.big / ph.lens;
    fr.ox = ph.fix[0]; fr.oy = ph.fix[1] + phoneFoot(ph) * ph.S; fr.oz = ph.fix[2];
    ph.vec = [fr.ox - e[0], fr.oy - e[1], fr.oz - e[2]];
    return;
  }
  var D = phoneDist(ph.pid) * k, v = ph.vec, vl = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  ph.fit = k; ph.near = k < 1; ph.S = PHONE_CONFIG.SCALE * k * ph.big / ph.lens;      // big: held closer (camera); lens: the game view is magnified, so the phone gets smaller
  ph.vec = [v[0] / vl * D, v[1] / vl * D, v[2] / vl * D];
}

// ---- Geometry (local units, phone center = 0,0) -----------------------------
var PH_W = 0.72, PH_H = 1.36, PH_D = 0.06;          // body
var SC_W = 0.62, SC_H = 1.18;                        // screen
var WALL_W = 0.676, WALL_H = 1.316, WALL_R = 0.1;    // wallpaper; what its round corners take away (both sides)
var Z_SCREEN = 0.035, Z_UI = 0.052;                  // front planes
var STATUS_Y = 0.585;                                // status bar (top of the screen)
var NAV_Y = -0.607, NAV_H = 0.068;                   // HOME and CLOSE, at the bottom of every screen
var NAV_BACK = "#2b2d34", NAV_RED = "#ff7a70";           // calm like the bar of a real phone: only the word CLOSE is red
// App content area: x -0.28..0.28, y -0.48..0.50

// ---- UI object handed to apps -----------------------------------------------
function makeUI(ph) {
  var pid = ph.pid, U = {
    pid: pid,
    state: ph.appState[ph.app] || (ph.appState[ph.app] = {}),
    t: function (en, jp) { return tl(pid, en, jp); },
    // clickable box: base + lighter top edge is drawn by the caller when wanted
    // label: text of the name tag label (left out = made from the prompt, null = none)
    button: function (x, y, w, h, color, prompt, btnId, label) {
      var tint = phoneTint(ph, color, w, h, btnId);
      color = tint ? tint[0] : labelsOn(ph.pid) ? pDeep(color) : pFace(color);
      var tw = w; if (tint && w < 0.4) w -= 0.008;           // a little air between the buttons of a row; the text keeps its room
      var c = lettersOn(ph.pid) && !phoneFast(ph) && phoneBoxes(ph) < 62 && phoneAlone(ph) ? Math.min(0.009, h * 0.15) : 0;      // rounded corners while there is room
      var cl = ph.caps && !c && !lettersOn(ph.pid) && !phoneFast(ph) && !phoneRealText(ph) && phoneAlone(ph) ? Math.min(0.01, h * 0.15) : 0;      // later, when the rest is there
      var id = privateBox(ph, x, y, Z_UI, w, h - (c || cl) * 2, 0.025, color, prompt, btnId);
      if (id !== null) ph.content.push(id);
      if (c && id !== null) PMESH[id].cap = this.part(x, y, w - c * 2, h, color, 0, 0.025, null, prompt, btnId);
      if (cl && id !== null) ph.caps.push([id, x, y, w - cl * 2, h, color, prompt, btnId]);
      if (label !== null) this.label(x, y, tw, h, label || prompt, color, tint ? tint[1] : null);
      if (btnId === "back" || btnId === "tx:back") ph.backAt = [x, y];
      return id;
    },
    icon: function (x, y, size, r, color, prompt, btnId) {
      var id = privateBox(ph, x, y, Z_UI, size, size - r * 2, 0.025, color, prompt, btnId);
      if (id !== null) ph.content.push(id);
      if (r) this.part(x, y, size - r * 2, size, color, 0, 0.025, null, prompt, btnId);
      return id;
    },
    // decoration; prompt (optional) shows text when looked at
    block: function (x, y, w, h, color, prompt, depth, label) {
      var id = privateBox(ph, x, y, Z_UI - 0.004, w, h, depth || 0.018, color, prompt || null, null);
      if (id !== null) ph.content.push(id);
      if (prompt && label !== null) this.label(x, y, w, h, label || prompt, color);
      return id;
    },
    // picture part: dz = layer offset in front of the UI plane, btnId = click goes there too
    part: function (x, y, w, h, color, dz, depth, emissive, prompt, btnId) {
      var id = privateBox(ph, x, y, Z_UI + (dz || 0), w, h, depth || 0.006, color, prompt || null, btnId || null, emissive);
      if (id !== null) ph.content.push(id);
      return id;
    },
    // real text (name tag), drawn after the screen when labels are on. force: also when they are off
    // of (optional): [x, y] of the button this text belongs to (block letters: a click on the text presses it)
    label: function (x, y, w, h, text, bg, color, force, of) { ph.labelReq.push([x, y, w, h, text, bg, color || null, !!force, of || null]); },
    // one line of real text exactly as it is, in every text mode: letters size high, x = its middle, or its left / right end
    line: function (x, y, size, text, color, align, em) {
      var w = (em || textEm(text)) * size;
      ph.labelReq.push([align === "left" ? x + w / 2 : align === "right" ? x - w / 2 : x, y, w, size, text, null, color || null, true, null, null, true, align]);
    },
    // the game's own picture of an item or block
    item: function (x, y, size, name) { return drawItemIcon(ph, x, y, size, name); },
    glyph: function (x, y, size, name, color) { return drawGlyph(ph, x, y, size, name, color); },      // a sign of the game: null = not possible
    // big digits / A-Z made of boxes; call it after the buttons (skipped when the budget is used up)
    sign: function (x, y, h, str, fg, opt) { return drawSign(ph, x, y, h, str, fg, opt); },
    // block letters only: w = short word for a button (undefined: its normal text), words = small extra text. jp: the Japanese word
    w: function (en, jp) { return lettersOn(ph.pid) ? (jp && isJP(ph.pid) ? jp : en) : undefined; },
    words: function (x, y, h, en, fg, opt, jp) { if (lettersOn(ph.pid)) ph.labelReq.push([x, y, 0, h, jp && isJP(ph.pid) ? jp : en, null, fg, false, null, opt || {}]); },
    // a line of text between buttons, with block letters and with name tags. kata: Japanese for block letters
    caption: function (x, y, h, en, jp, fg, kata) { if (labelsOn(ph.pid)) this.label(x, y, 0.55, h * 1.62, this.t(en, jp), phoneBack(ph.pid), fg); else this.words(x, y, h, en, fg, {}, kata); },
    // the word on a button that changes while the screen stays (block letters): the old pieces go, the new ones are returned
    cap: function (old, x, y, w, h, text, bg) {
      for (var i = 0; old && i < old.length; i++) this.remove(old[i]);
      var f = lettersOn(ph.pid) ? letterFit(text, w, h, isJP(ph.pid)) : null;
      return f ? drawLetters(ph, x, y, f.size, f.str, labelColor(bg), { btn: letterPlate(ph, x, y) }) : [];
    },
    // clickable area without a mesh (looking through the finder)
    zone: function (x, y, w, h, btnId) { ph.zones.push([x, y, w, h, btnId]); },
    move: function (id, x, y) { pMove(ph, id, x, y, PMESH[id] ? PMESH[id].lz / ph.S : Z_UI); },
    remove: function (id) {
      var i = ph.content.indexOf(id), m = PMESH[id], c = m && m.cap;
      if (c) { m.cap = null; this.remove(c); }
      if (i >= 0) ph.content.splice(i, 1);
      if (i >= 0 && m && m.name) { ph.nBlocks--; ph.names[m.name]--; if (m.tile) ph.nTiles--; }
      if (i >= 0 && m && m.isLabel && !m.isIcon) ph.nLabels--;
      pDelete(id);
    },
    hud: function (lines, photo, ink) { ph.hudInk = ink || null; ph.hud = lines || []; ph.hudPhoto = photo || null; PD(pid).hudDirty = true; },   // photo: shown in the HUD too, ink: { line: [color, size] }
    after: function (ms, fn) { ph.timers.push({ at: Date.now() + ms, fn: fn }); },
    refresh: function () { phoneRenderApp(ph); },
    open: function (appId) { phoneOpenApp(pid, appId); },
    toast: function (text, color) { pmsg(pid, "[" + tl(pid, "PHONE", "スマホ") + "] " + text, color); },
    meshesLeft: function () { return phoneRoom(ph); }
  };
  return ph.lite ? liteUI(ph, U) : U;
}

// ---- Open / close ------------------------------------------------------------
function phoneFacing(pid) {
  var info = camSee(pid);
  var d = (info && info.dir) || [0, 0, 1];
  var f = Math.abs(d[0]) > Math.abs(d[2]) ? [d[0] > 0 ? 1 : -1, 0] : [0, d[2] >= 0 ? 1 : -1], l = Math.sqrt(d[0] * d[0] + d[2] * d[2]);
  return { f: f, free: l > 0.01 ? [d[0] / l, d[2] / l] : f, cam: info && info.camPos };      // f: nearest of 4 directions
}

function openPhone(pid, appId, pc) { return entBatch(function () { return phoneOpen(pid, appId, pc); }); }
function phoneOpen(pid, appId, pc) {                        // pc: "d" or "l" = the big screen of a computer (04_epc.js), it takes the place of the phone
  if (isPcApp(appId)) pc = PD(pid).pcKind = pc || PD(pid).pcKind || "l";
  if (CAM_REAL[pid]) camRealEnd(pid);
  if (CAM_VIEW[pid]) camViewClose(pid);
  if (appId === "camera" && appOwned(pid, appId) && camStyle(pid) !== "phone" && !langAsk(pid)) { camViewOpen(pid); return null; }
  if (PHONES[pid]) closePhone(pid, true);
  var pos = camPos(pid);
  if (!pos) return null;
  var fi = phoneFacing(pid), D = phoneDist(pid), turn = phoneTurn(pid), free = turn === "90" ? 0 : turn === "360b" ? -1 : 1, f = free ? fi.free : fi.f, P = PD(pid).put;
  PD(pid).put = null;
  if (pc && !P) P = (P = pc === "d" && PC_MODELS[pcNear(pid, 9)]) ? P.c : phoneSpot(pid, 2.8, 2);      // a computer stands somewhere: at the desktop, or where the laptop is put
  if (P && P.length > 3) f = [-P[3], -P[4]];
  if (P && pc) { if (Math.abs(f[0]) > 0.94) f = [f[0] > 0 ? 1 : -1, 0]; if (Math.abs(f[1]) > 0.94) f = [0, f[1] > 0 ? 1 : -1]; if (!f[0] || !f[1]) free = 0; }      // nearly along the blocks: exactly, then no mesh has to be turned
  var eye = fi.cam || [pos[0], pos[1] + PHONE_CONFIG.EYE_HEIGHT, pos[2]];
  var cx = eye[0] + f[0] * D;
  var cz = eye[2] + f[1] * D;
  var cy = eye[1] + PHONE_CONFIG.Y_OFFSET;
  var ph = {
    pid: pid, frame: phoneFrame(cx, cy, cz, -f[0], -f[1]), free: free, yaw: free ? Math.atan2(-f[0], -f[1]) : 0, origin: [pos[0], pos[1], pos[2]],
    base: [pos[0], pos[1], pos[2]], vec: [f[0] * D, PHONE_CONFIG.Y_OFFSET, f[1] * D],   // phone center - eyes
    axis: [fi.f[0], fi.f[1]], turnAt: 0, followAt: 0, nearAt: Date.now(), near: false, fit: 1, S: PHONE_CONFIG.SCALE, pc: pc || null, big: pc ? phoneBig(pid, "pc:") : 1, lens: 1, zones: [], fix: P || null,
    nLabels: 0, nBlocks: 0, nTiles: 0, names: {}, words: [], tiles: [], labelReq: [], max: PHONE_CONFIG.MAX_MESHES,
    chrome: [], content: [], lit: null, litBtn: null, litAt: 0, app: "home", appState: pc ? pcStates(pid) : {}, timers: [], hud: [], screenText: []
  };
  if (P && !PD(pid).putSaid) { PD(pid).putSaid = 1; pmsg(pid, tl(pid, "It stands here now. Hold the item and right click beside the screen: pick it up", "ここに置きました。アイテムを持って画面の外を右クリックすると片付きます"), "#80ff90"); }
  phoneShare(true); phoneMakeRoom(pid);
  setPhoneNear(ph, phoneFit(ph, eye));
  ph.frame.ox = eye[0] + ph.vec[0]; ph.frame.oy = eye[1] + ph.vec[1]; ph.frame.oz = eye[2] + ph.vec[2];
  PHONES[pid] = ph; ph.fresh = true;
  ph.app = appId && appOwned(pid, appId) ? appId : "home";      // the body depends on the app
  phoneShare(); if (PHONES[pid] !== ph) return null;
  buildChrome(ph); ph.fresh = false;
  var first = ph.app;
  if (pc) { ph.app = null; pcStarted(ph); phoneOpenApp(pid, first); pcLook(ph, true); return ph; }
  ph.app = "home";
  if (langAsk(pid)) openLangScreen(pid, first);            // very first time: English or Japanese
  else if (letterAsk(pid) && (!appId || appId === "home")) openLetterCheck(pid);      // then: which letters can be read (one click)
  else if (farAsk(pid) && (!appId || appId === "home")) openSharpCheck(pid);
  else phoneOpenApp(pid, first);
  return ph;
}

// Phone body: 10 meshes, + 6 details (signal bars, battery case, lens, volume button) when there is room
//   metal frame (back + sides), black glass front, glowing wallpaper, status bar,
//   dynamic island, battery, side button, HOME and CLOSE
// Decoration (rounded corners, wallpaper from light to dark) only while nobody else has a phone open: all phones share the 400 meshes
function phoneAlone(ph) { for (var p in PHONES) if (p !== String(ph.pid)) return false; return true; }
// Rounded corners made of boxes: r = radius. few: one plain box
function roundBox(ph, add, x, y, z, w, h, d, r, color, glow, few) {
  r *= 1.1;                                                  // two boxes: every one of them moves with the player in every tick
  add(privateBox(ph, x, y, z, w, few ? h : h - r, d, color, null, null, glow));
  if (!few) add(privateBox(ph, x, y, z, w - r, h, d, color, null, null, glow));
}
function roundBox3(ph, add, z, w, h, d, r, color, glow, few) {      // corners in three steps: the outline of the phone
  if (few) { roundBox(ph, add, 0, 0, z, w, h, d, r, color, glow, few); return; }
  add(privateBox(ph, 0, 0, z, w, h - r * 2.4, d, color, null, null, glow));
  add(privateBox(ph, 0, 0, z, w - r * 0.7, h - r * 0.8, d, color, null, null, glow));
  add(privateBox(ph, 0, 0, z, w - r * 2.3, h, d, color, null, null, glow));
}
// HOME and CLOSE: always at the same place, their words come with every screen (phoneNavText). No HOME while the first language question is open
function buildNav(ph, add) {
  var pid = ph.pid, home = tl(pid, "[HOME] Home screen", "[ホーム] ホーム画面"), close = tl(pid, "[CLOSE] Phone", "[閉じる] スマホ");
  if (!ph.langThen) add(privateBox(ph, -0.14, NAV_Y, Z_UI, 0.27, NAV_H, 0.02, NAV_BACK, home, "__home", NAV_BACK));
  add(privateBox(ph, 0.14, NAV_Y, Z_UI, 0.27, NAV_H, 0.02, NAV_BACK, close, "__close", NAV_BACK));
}
function phoneFast(ph) { return !!(APP_REGISTRY[ph.app] && APP_REGISTRY[ph.app].fast); }
function phoneRealText(ph) { return !!(APP_REGISTRY[ph.app] && APP_REGISTRY[ph.app].realText); }
function navLines(ph) { return phoneRealText(ph) || ph.max >= 60; }      // text off: these two still have real words, that costs two meshes and not twenty
function phoneNavText(ph, ui) {
  if (!textOn(ph.pid)) {
    if (navLines(ph)) { if (!ph.langThen) ui.line(-0.14, NAV_Y, 0.048, ui.t("HOME", "ホーム"), "#ffffff"); ui.line(0.14, NAV_Y, 0.048, ui.t("CLOSE", "閉じる"), NAV_RED); }
    return;
  }
  if (!ph.langThen) ui.label(-0.14, NAV_Y, 0.27, NAV_H, glyphInk(ph.pid, "house") + ui.t("HOME", "ホーム"), NAV_BACK, "#ffffff"); ui.label(0.14, NAV_Y, 0.27, NAV_H, glyphInk(ph.pid, "xmark") + ui.t("CLOSE", "閉じる"), NAV_BACK, lettersOn(ph.pid) ? "#ff9a30" : NAV_RED);      // the red blocks are too dark here
}
var PHONE_NAV_BOXES = 2;                                     // for the two words
function phoneNavSigns(ph, ui) {                             // no block letters: words made of boxes, when some are left
  if (textOn(ph.pid) || navLines(ph)) return;
  ui.sign(0.14, NAV_Y, 0.042, "CLOSE", NAV_RED); if (!ph.langThen) ui.sign(-0.14, NAV_Y, 0.042, "HOME", "#ffffff");
}
function phoneBattery(ph, add) { add(privateBox(ph, 0.235, STATUS_Y, Z_UI, 0.07, 0.03, 0.012, "#40e070", tl(ph.pid, "Battery 100%", "バッテリー 100%"), null, "#30c060")); }      // no signs of the game: made of boxes
function buildChrome(ph) {
  var d = PD(ph.pid), theme = d.theme, fr = frameDef(d.frame), pid = ph.pid;
  var add = function (id) { if (id !== null) ph.chrome.push(id); return id; };
  ph.inChrome = true; ph.metal = fr.metal; ph.edge = fr.edge;
  ph.max = Math.max(PHONE_CONFIG.MIN_MESHES, Math.min(PHONE_CONFIG.MAX_MESHES, PHONE_CONFIG.TOTAL_MESH_LIMIT - PMESH_COUNT));
  ph.max = Math.min(ph.max, Math.max(12, PHONE_CONFIG.MAX_MESHES));
  if (ph.cap && !ph.pc) ph.max = Math.min(ph.max, Math.max(PHONE_CONFIG.MIN_MESHES, ph.cap));
  if (ph.lite) { ph.max = 40; ph.bodyS = ph.S; ph.hollow = false; add(privateBox(ph, 0, 0, PH_D / 2 - PH_D * PHONE_CONFIG.BODY_DEPTH / 2, PH_W, PH_H, PH_D * PHONE_CONFIG.BODY_DEPTH, fr.metal, null, null, pShade(fr.metal, fr.glow))); ph.inChrome = false; return; }
  var bd = PH_D * PHONE_CONFIG.BODY_DEPTH;
  ph.bodyS = ph.S;
  if (ph.pc) { ph.hollow = false; pcChrome(ph, add); ph.inChrome = false; return; }
  ph.hollow = !!(APP_REGISTRY[ph.app] && APP_REGISTRY[ph.app].hollow);
  if (ph.hollow) { buildHollowBody(ph, add, fr, bd); ph.inChrome = false; return; }
  var few = ph.max < 60 || !phoneAlone(ph);
  roundBox3(ph, add, PH_D / 2 - bd / 2, PH_W, PH_H, bd, 0.085, fr.metal, pShade(fr.metal, fr.glow), few);                   // metal frame
  roundBox3(ph, add, PH_D / 2 + 0.002, PH_W - 0.022, PH_H - 0.022, 0.008, 0.08, "#07080a", "#020203", few);                // glass front
  add(privateBox(ph, 0, STATUS_Y, Z_UI, 0.17, 0.045, 0.016, PCOL.NOTCH, tl(pid, "Camera", "カメラ"), null, "#000000"));      // dynamic island
  if (!glyphsOn(pid)) phoneBattery(ph, add);
  add(privateBox(ph, PH_W / 2 + 0.01, 0.22, 0, 0.022, 0.16, 0.035, fr.edge, null, null, pShade(fr.edge, fr.glow)));           // side button
  buildNav(ph, add);
  ph.wall = null;
  buildFine(ph);
  phoneWall(ph, ph.app === "home");
  ph.inChrome = false;
}

// The wallpaper is only there on the home screen: behind an app nobody sees it
function phoneWall(ph, on) {
  if (ph.hollow || ph.pc || ph.lite || !!ph.wall === !!on) return;
  if (!on) { ph.chrome = ph.chrome.filter(function (id) { return ph.wall.indexOf(id) < 0; }); pDeleteList(ph.wall); ph.wall = null; return; }
  var art = artWall(ph.pid, "ph"), theme = art ? artDim(artBack(art)) : PD(ph.pid).theme, was = ph.inChrome; ph.wall = []; ph.inChrome = true;
  roundBox(ph, function (id) { if (id !== null) { ph.chrome.push(id); ph.wall.push(id); } }, 0, 0, Z_SCREEN, WALL_W, WALL_H, 0.012, WALL_R / 1.1, theme, pShade(theme, PHONE_CONFIG.SCREEN_LIGHT), ph.max < 60 || !phoneAlone(ph));      // almost up to the edge
  ph.inChrome = was;
}
// What an app may do without: signal bars, battery case, volume button. phoneSlim(ph, true) takes them away while an app needs the room
function buildFine(ph) {
  var fr = frameDef(PD(ph.pid).frame), was = ph.inChrome, add = function (id) { if (id !== null) { ph.chrome.push(id); ph.fine.push(id); } return id; }, sb;
  ph.fine = []; ph.inChrome = true;
  if (ph.max >= 60) {
    for (sb = 0; sb < 3 && !glyphsOn(ph.pid); sb++) add(privateBox(ph, 0.125 + sb * 0.019, STATUS_Y - 0.012 + sb * 0.005, Z_UI, 0.012, 0.012 + sb * 0.01, 0.012, "#f0f0f4", null, null, "#e0e0e4"));   // signal
    if (!glyphsOn(ph.pid)) add(privateBox(ph, 0.235, STATUS_Y, Z_UI - 0.004, 0.084, 0.042, 0.012, "#e8e8ec", null, null, "#c8c8cc"));                    // battery case
    add(privateBox(ph, -PH_W / 2 - 0.01, 0.2, 0, 0.022, 0.24, 0.035, fr.edge, null, null, pShade(fr.edge, fr.glow)));             // volume button
  }
  ph.inChrome = was;
}
function phoneSlim(ph, on) {
  if (!ph.fine || ph.hollow || !!ph.slim === !!on) return;
  ph.slim = !!on;
  if (!on) { buildFine(ph); return; }
  ph.chrome = ph.chrome.filter(function (id) { return ph.fine.indexOf(id) < 0; }); pDeleteList(ph.fine); ph.fine = [];
}

// Camera body: 4 metal bars and 4 black glass bars around a real hole (the finder)
var CAM_W = 0.56, CAM_H = CAM_W * 2 / 3, CAM_Y = 0.198;      // finder 3:2 like the photo (48 x 32), center y
function buildHollowBody(ph, add, fr, bd) {
  var pid = ph.pid, h2 = CAM_W / 2, top = CAM_Y + CAM_H / 2, bot = CAM_Y - CAM_H / 2, i, gx = PH_W / 2 - 0.011, gy = PH_H / 2 - 0.011;
  var metal = function (x, y, w, h) { add(privateBox(ph, x, y, PH_D / 2 - bd / 2, w, h, bd, fr.metal, null, null, pShade(fr.metal, fr.glow))); };
  var glass = function (x, y, w, h) { add(privateBox(ph, x, y, PH_D / 2 + 0.002, w, h, 0.008, "#07080a", null, null, "#020203")); };
  var rc = ph.max < 60 || !lettersOn(pid) || !phoneAlone(ph) ? 0 : 0.045, tp = PH_H / 2 - rc, gt = gy - rc;
  metal(0, (top + tp) / 2, PH_W, tp - top);
  metal(0, (bot - tp) / 2, PH_W, tp + bot);
  if (rc) for (i = -1; i <= 1; i += 2) { metal(0, i * (tp + rc / 2), PH_W - rc * 2, rc); glass(0, i * (gt + rc / 2), gx * 2 - rc * 2, rc); }
  for (i = -1; i <= 1; i += 2) metal(i * (h2 + PH_W / 2) / 2, CAM_Y, PH_W / 2 - h2, CAM_H);
  glass(0, (top + gt) / 2, gx * 2, gt - top);
  glass(0, (bot - gt) / 2, gx * 2, gt + bot);
  for (i = -1; i <= 1; i += 2) glass(i * (h2 + gx) / 2, CAM_Y, gx - h2, CAM_H);
  add(privateBox(ph, 0, STATUS_Y, Z_UI, 0.17, 0.045, 0.016, "#101216", null, null, "#000000"));                                    // island
  buildNav(ph, add);
  if (ph.max < 60) return;
  add(privateBox(ph, 0.05, STATUS_Y, Z_UI + 0.008, 0.02, 0.02, 0.006, "#30e070", tl(pid, "Camera is on", "カメラ使用中"), null, "#30e070"));   // green dot
  if (!glyphsOn(pid)) phoneBattery(ph, add);
  add(privateBox(ph, PH_W / 2 + 0.01, 0.22, 0, 0.022, 0.16, 0.035, fr.edge, null, null, pShade(fr.edge, fr.glow)));
  add(privateBox(ph, -PH_W / 2 - 0.01, 0.2, 0, 0.022, 0.24, 0.035, fr.edge, null, null, pShade(fr.edge, fr.glow)));
}

function phoneLeaveApp(ph) {
  var app = APP_REGISTRY[ph.app];
  if (app && app.onLeave) psafe(function () { app.onLeave(ph); }, null);
}

function closePhone(pid, silent) {
  var ph = PHONES[pid];
  if (!ph) return;
  if (ph.pc) pcClosed(ph);
  outEnd(pid);
  if (ATT_TRY && ATT_TRY.pid === pid) attachTryEnd();
  phoneLeaveApp(ph);
  if (typeof finishPendingDownload === "function") finishPendingDownload(ph);
  clearContent(ph);
  pDeleteList(ph.chrome);
  ph.timers = [];
  delete PHONES[pid];
  var d = PPD[pid];
  if (d) d.hudDirty = true;
  if (!silent) pmsg(pid, ph.pc ? tl(pid, "[PC] Shut down.", "[PC] 終了しました。") : tl(pid, "[PHONE] Closed.", "[スマホ] 閉じました。"));
}

function togglePhone(pid) {
  if (CAM_REAL[pid]) { camRealEnd(pid); return; }
  if (PHONES[pid] && !PHONES[pid].pc) closePhone(pid);
  else phoneTakeOut(pid);
}

// Rebuild everything at the same spot (frame / wallpaper / language change)
function rebuildPhone(pid) {
  var ph = PHONES[pid];
  if (!ph) return;
  var app = ph.app;
  clearContent(ph);
  pDeleteList(ph.chrome);
  buildChrome(ph);
  phoneOpenApp(pid, app);
}

// ---- App switching / rendering ----------------------------------------------
function phoneOpenApp(pid, appId) {
  var ph = PHONES[pid];
  if (!ph) return;
  if (typeof finishPendingDownload === "function") finishPendingDownload(ph);
  if (isPcApp(appId) !== !!ph.pc) appId = ph.pc ? "pc:home" : "home";
  if (appId !== "home" && !appOwned(pid, appId)) appId = "home";
  if (appId === "camera" && camStyle(pid) !== "phone") { camViewOpen(pid); return; }      // the phone goes away, the screen is the camera
  phoneSeen(pid, appId);
  if (ph.app !== appId) {
    phoneLeaveApp(ph);
    ph.app = appId;
    ph.big = phoneBig(pid, appId);
    setPhoneNear(ph, ph.fit);
    if (APP_REGISTRY[appId] && APP_REGISTRY[appId].onEnter) psafe(function () { APP_REGISTRY[appId].onEnter(ph); }, null);
  }
  ph.timers = [];
  if (PHONE_CROWD) { var lk = ph.lite + "|" + ph.wait; ph.fresh = true; phoneShare(); ph.fresh = false; if (PHONES[pid] !== ph) return; if (lk !== ph.lite + "|" + ph.wait) ph.bodyS = -1; }
  if (!!(!ph.lite && APP_REGISTRY[appId] && APP_REGISTRY[appId].hollow) !== ph.hollow || ph.S !== ph.bodyS) {      // another body: with a hole, bigger
    clearContent(ph);
    pDeleteList(ph.chrome);
    buildChrome(ph);
  }
  phoneRenderApp(ph);
}

function phoneRenderApp(ph) { ph.drawing = true; try { phoneRenderNow(ph); } finally { ph.drawing = false; } }
function phoneRenderNow(ph) { entBatch(function () { phoneKeep(ph); try { phoneRender(ph); } finally { phoneKeepEnd(ph); } }); }
function phoneRender(ph) {
  ph.screenText = [];
  ph.overBudget = 0;
  TL_LOG = [];
  ph.banner = null;                 // it goes with the screen it was on
  ph.hudPhoto = null; ph.hudInk = null; ph.labelReq = []; ph.signRects = []; ph.zones = []; ph.backAt = null; ph.clockIds = null;
  clearContent(ph);                 // screen change: old meshes are always removed
  var ui = makeUI(ph);
  var app = APP_REGISTRY[ph.app];
  ph.plates = []; ph.litePlate = null;
  if (ph.lite) { liteRender(ph, ui); TL_LOG = null; PD(ph.pid).hudDirty = true; ph.litAt = 0; return; }
  if (ph.pc) { psafe(function () { pcDraw(ph, ui, app); }, null); flushLabels(ph); psafe(function () { pcKeys(ph); }, null); TL_LOG = null; ph.litAt = 0; return; }
  phoneWall(ph, ph.app === "home");
  phoneNavText(ph, ui);             // first in line: these two always have their words
  phoneStatus(ph);
  if (ph.max >= 60 && glyphsOn(ph.pid)) drawLabel(ph, 0.203, STATUS_Y, 0.17, 0.042, "\u2582\u2584\u2586 " + glyphInk(ph.pid, "wifi") + "100%", null, "#ffffff", true);      // signal, Wi-Fi, battery: one name tag, in line with the clock
  if (phoneRoom(ph) > 30 && !ph.langThen) ui.part(0, -0.6475, 0.22, 0.007, "#e8e8ec", 0.004, 0.004, "#e8e8ec");      // the white bar at the bottom edge
  ph.caps = [];
  if (ph.app !== "home" && !ph.hollow && !(PHONE_CONFIG.CALM && labelsOn(ph.pid))) { var bk = phoneBack(ph.pid), bg = pShade(bk, PHONE_CONFIG.SCREEN_LIGHT), cr = phoneRoom(ph) > 30 && !ph.langThen; ui.part(0, 0, WALL_W, WALL_H - WALL_R, bk, -0.0095, 0.005, bg); if (cr) ui.part(0, 0, WALL_W - WALL_R, WALL_H, bk, -0.0095, 0.005, bg); }      // an app fills the screen up to its round corners; dark: buttons and words stand out
  if (ph.app === "home") psafe(function () { renderHome(ph, ui); }, null);
  else psafe(function () { app.render(ph.pid, ui); }, null);
  if (ph.backAt && !phoneRealText(ph)) ui.sign(ph.backAt[0], ph.backAt[1], 0.042, "<", "#ffffff");
  phoneNavSigns(ph, ui);
  phoneCaps(ph, ui);
  if (ph.app !== "home") psafe(function () { tuMark(ph, ui); }, null);
  flushLabels(ph);
  ph.infoKey = null; ph.infoIds = null;
  phoneInfoDraw(ph);
  letterTick(ph);
  TL_LOG = null;
  PD(ph.pid).hudDirty = true;
  ph.litAt = 0;                     // the edge around the button under the eyes comes back with the next tick
}

// Status bar: the clock at the left, like on a real phone; drawn again when the minute is over
function phoneStatus(ph) { ph.statText = phoneClock(ph.pid); ph.statId = ph.max < 60 ? null : drawLabel(ph, -0.21, STATUS_Y, textEm(ph.statText) * 0.05, 0.05, ph.statText, null, "#ffffff", true); }
function tickStatus(ph) {
  if (ph.pc) { pcTick(ph); return; }
  if (ph.lite) { if (ph.app === "home" && ph.clockText !== phoneClock(ph.pid)) phoneRenderApp(ph); return; }
  if (ph.statText === phoneClock(ph.pid)) return;
  if (ph.statId && PMESH[ph.statId]) makeUI(ph).remove(ph.statId);
  phoneStatus(ph);
}
// Rounded corners of the buttons, all of them or none (block letters: at once in ui.button)
var CAP_BOXES = 74;
function phoneCaps(ph, ui) {
  var L = ph.caps || [], i, q, id;
  ph.caps = null;
  if (phoneRealText(ph) || phoneBoxes(ph) + ph.labelReq.length + L.length > CAP_BOXES || phoneRoom(ph) < L.length + 8) return;
  for (i = 0; i < L.length; i++) {
    q = L[i];
    if (!PMESH[q[0]]) continue;
    id = ui.part(q[1], q[2], q[3], q[4], q[5], 0, 0.025, null, q[6], q[7]);
    if (id !== null) PMESH[q[0]].cap = id;
  }
}
function phoneBack(pid) { return PHONE_CONFIG.CALM && labelsOn(pid) ? "#08080a" : pShade(PD(pid).theme, PHONE_CONFIG.APP_BACK); }      // color behind the buttons of an app

// ---- Home screen: date and big clock, 3 x 2 icons per page, dock with 3 apps that is on every page --------------
var HOME_PER_PAGE = 6, HOME_CLOCK_Y = 0.402, HOME_DOCK = ["mail", "sns", "camera", "gallery"];
function homeApps(pid) {
  var apps = PD(pid).apps, first = [], added = [];           // apps from the Store come after the built-in ones
  for (var i = 0; i < APP_ORDER.length; i++) if (apps.indexOf(APP_ORDER[i]) >= 0) (APP_REGISTRY[APP_ORDER[i]].defaultInstalled ? first : added).push(APP_REGISTRY[APP_ORDER[i]]);
  first = first.concat(added); apps = APP_REGISTRY.eco;       // Town Life comes first: it shows what to do next
  if (first.indexOf(apps) > 0) { first.splice(first.indexOf(apps), 1); first.unshift(apps); }
  return first;
}
function homeGrid(pid) { return homeApps(pid).filter(function (a) { return HOME_DOCK.indexOf(a.id) < 0; }); }      // the pages; the others are in the dock
function homeDock(pid) { return homeApps(pid).filter(function (a) { return HOME_DOCK.indexOf(a.id) >= 0; }); }
function homeDate(pid) {
  var day = Math.floor(zoneMinutes(phoneZone(pid), Date.now()) / 1440), D = dayDate(day), w = (day + 4) % 7;
  return tl(pid, ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][w] + ", " + ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][D[1] - 1] + " " + D[2],
    D[1] + "月" + D[2] + "日 " + "日月火水木金土".charAt(w) + "曜日");
}
function drawHomeClock(ph) {
  ph.clockText = phoneClock(ph.pid);
  var lk = phoneLocked(ph);
  if (labelsOn(ph.pid)) { var id = drawLabel(ph, 0, lk ? 0.3 : HOME_CLOCK_Y, 0.6, lk ? 0.19 : 0.135, ph.clockText, null, "#ffffff", true); ph.clockIds = id === null ? [] : [id]; return; }      // one name tag instead of 13 boxes: they go to the icons
  ph.clockIds = drawSign(ph, 0, lk ? 0.3 : HOME_CLOCK_Y, lk ? 0.13 : 0.1, ph.clockText, "#ffffff", { display: true, dz: 0.006 });
}
function tickHomeClock(ph) {                                // once a minute: only the clock is drawn again
  if (ph.lite || ph.app !== "home" || !ph.clockIds || ph.clockText === phoneClock(ph.pid)) return;
  var ui = makeUI(ph);
  for (var i = 0; i < ph.clockIds.length; i++) ui.remove(ph.clockIds[i]);
  drawHomeClock(ph);
}
function renderHome(ph, ui) {
  var pid = ph.pid, all = homeApps(pid), list = homeGrid(pid), dock = homeDock(pid), st = ui.state, theme = PD(pid).theme;
  var pages = Math.max(1, Math.ceil(list.length / HOME_PER_PAGE));
  st.page = Math.min(st.page || 0, pages - 1);
  var size = 0.155, gapX = 0.205, gapY = 0.24, top = 0.215, dockY = -0.414, dockC = pShade(theme, 0.88), page = list.slice(st.page * HOME_PER_PAGE, (st.page + 1) * HOME_PER_PAGE);
  var newest = st.highlight, names = [], shown = [];
  var art = artWall(pid, "ph");                              // a picture of BloxPaint Pro instead of the light and dark
  if (art) { if (ui.meshesLeft() >= 60) drawPhoto(ui, art, 0, 0.13, WALL_W, { max: 16, dz: -0.009 }); }
  else if (ui.meshesLeft() >= 60 && phoneAlone(ph) && (textOn(pid) || page.length + dock.length < 7)) {      // wallpaper: from light to dark. A full page needs the boxes for its icons and names
    var gn = labelsOn(pid) ? 3 : 5, gh = 1.184 / gn;                // the top one is the wallpaper itself
    for (var g = 1; g < gn; g++) { var gc = pShade(theme, 1 - g * 0.6 / (gn - 1)); var gx = g === gn - 1 ? 0.016 : 0; ui.part(0, 0.592 - gh * (g + 0.5) - gx / 2, WALL_W, gh + gx + 0.0001, gc, -0.009, 0.005, pShade(gc, PHONE_CONFIG.SCREEN_LIGHT)); }
    var gl = pShade(theme, 0.4), gw = pShade(gl, PHONE_CONFIG.SCREEN_LIGHT);      // the rounded end at the bottom
    ui.part(0, -0.6325, WALL_W - WALL_R, 0.051, gl, -0.009, 0.005, gw);
  }
  if (st.lock) { renderLock(ph, ui); return; }
  if (ph.max >= 60) ui.line(0, HOME_CLOCK_Y + 0.1, 0.046, homeDate(pid), "#ffffff");
  if (dock.length && ui.meshesLeft() >= 40) ui.part(0, dockY - 0.027, 0.635, 0.234, dockC, -0.004, 0.006, pShade(dockC, PHONE_CONFIG.SCREEN_LIGHT));
  for (var k = 0; k < page.length + dock.length; k++) {
    var inDock = k >= page.length, di = k - page.length, a = inDock ? dock[di] : page[k], many = inDock && dock.length > 3, sz = many ? 0.135 : size, gx1 = many ? 0.152 : gapX;      // 4 in the dock: a bit smaller
    var x = inDock ? (di - (dock.length - 1) / 2) * gx1 : ((k % 3) - 1) * gapX, y = inDock ? dockY : top - Math.floor(k / 3) * gapY;
    var prompt = tl(pid, "[OPEN] ", "[開く] ") + appName(pid, a);
    if (newest === a.id) ui.block(x, y, sz + 0.04, sz + 0.04, "#fff4a0", tl(pid, "NEW", "新着"), 0.01, null);
    var rd = ui.meshesLeft() >= 30 && phoneAlone(ph) ? 0.016 : 0;            // rounded icon
    ui.icon(x, y, sz, rd, a.iconColor, prompt, "__app:" + a.id);
    ui.label(x, y - sz / 2 - (labelsOn(pid) ? 0.037 : 0.032), gx1 * (labelsOn(pid) ? 1.05 : 0.99), labelsOn(pid) ? 0.069 : 0.056, textOn(pid) ? appWord(pid, a) : appName(pid, a), inDock ? dockC : theme, "#ffffff", false, [x, y]);
    var ic = a.icon, gl1 = appGlyph(ui, a, x, y, sz);
    if (ic && !gl1) ui.part(x + ic[0] * sz, y + ic[1] * sz, ic[2] * sz, ic[3] * sz, ic[4], 0.016, 0.01, pShade(ic[4], 0.7), prompt, "__app:" + a.id);
    shown.push([a, x, y, prompt, gl1, sz]);
    names.push(appName(pid, a));
  }
  if (pages > 1) ui.button(0, -0.27, 0.34, 0.07, NAV_BACK, tl(pid, "[NEXT] Page ", "[次へ] ページ ") + (st.page + 1) + "/" + pages, "__page", tl(pid, "NEXT ", "次へ ") + (st.page + 1) + "/" + pages);
  psafe(function () { drawHomeClock(ph); }, null);         // an error here must not take the rest of the screen away
  if (pages > 1) ui.sign(0, -0.27, 0.04, (st.page + 1) + "/" + pages + " >", "#ffffff");
  var spare = lettersOn(pid) || !ph.clockText ? 0 : 14 - signCost(ph.clockText);      // a later time may need more boxes than this one
  shown = shown.slice(page.length).concat(shown.slice(0, page.length));      // the dock first
  for (var bd = 0; bd < shown.length; bd++) drawBadge(ph, ui, shown[bd][1] + shown[bd][5] / 2 - 0.004, shown[bd][2] + shown[bd][5] / 2 - 0.006, phoneBadge(pid, shown[bd][0].id));
  for (var s = 0; s < shown.length; s++) if (!shown[s][4]) drawIconArt(ui, shown[s][0], shown[s][1], shown[s][2], shown[s][5], "__app:" + shown[s][0].id, shown[s][3], spare);
  ui.hud([tl(pid, "Home", "ホーム") + "  (" + tl(pid, "page ", "ページ ") + (st.page + 1) + "/" + pages + ")",
          tl(pid, "Apps: ", "アプリ: ") + all.length, names.join(" / "),
          tl(pid, "Look at an icon and click it.", "アイコンを見てクリックで開きます。")]);
}

// ---- Clicks -------------------------------------------------------------------
function phonePress(pid, id) {
  var m = PMESH[id];
  var ph = PHONES[pid];
  if (!m || !ph || m.pid !== pid || !m.btnId) return false;
  return phonePressBtn(pid, m.btnId);
}
function phonePressBtn(pid, b) {
  var ph = PHONES[pid], d = PD(pid), now = Date.now();
  if (now - d.lastClick < (APP_REGISTRY[ph.app] && APP_REGISTRY[ph.app].fast ? PHONE_CONFIG.CLICK_FAST_MS : PHONE_CONFIG.CLICK_COOLDOWN_MS)) return true;   // anti double fire
  d.lastClick = now;
  if (b === "__close") { closePhone(pid); return true; }
  if (ph.pc) { pcLook(ph, true); if (pcPress(ph, b)) return true; }
  if (ph.wait && !/^__(home|close)$/.test(b)) return true;
  if (ph.zoom && now < ph.zoom) return true;                                  // an app is just growing out of its icon
  if (phoneLocked(ph)) { if (b.indexOf("__app:") !== 0) { phoneUnlock(ph, true); return true; } ph.appState.home.lock = false; }
  if (ph.app !== "camera" && b.indexOf("z:") !== 0) camSound(pid, PHONE_CONFIG.SOUND_CLICK, 0.35);
  if (b === "__home") {
    var hm = ph.appState.home;
    if (hm) { hm.highlight = null; if (ph.app === "home") hm.page = 0; }      // on the home screen: back to the first page
    if (ph.app === "settings" && ph.appState.settings && ph.appState.settings.view === "lang") return true;      // a language has to be chosen first
    phoneOpenApp(pid, "home");
    return true;
  }
  if (b === "__page") { var hs = ph.appState.home; hs.page = ((hs.page || 0) + 1) % Math.max(1, Math.ceil(homeGrid(pid).length / HOME_PER_PAGE)); phoneRenderApp(ph); return true; }
  if (b.indexOf("__note:") === 0) { bannerEnd(ph); if (ph.app !== b.slice(7)) phoneOpenApp(pid, b.slice(7)); else if (APP_REGISTRY[ph.app].onNote) APP_REGISTRY[ph.app].onNote(pid, makeUI(ph)); return true; }      // a notification
  if (b.indexOf("__app:") === 0) { phoneZoomTo(pid, b.slice(6)); return true; }
  var app = APP_REGISTRY[ph.app];
  if (!app || !app.onClick) return true;
  var ui = makeUI(ph);
  var redraw = psafe(function () { return app.onClick(pid, b, ui); }, false);
  if (redraw && PHONES[pid] === ph) phoneRenderApp(ph);
  d.hudDirty = true;
  return true;
}

function pRayBox(o, dir, c, hx, hy, hz) {
  var tmin = -1e9, tmax = 1e9, mn = [c[0] - hx, c[1] - hy, c[2] - hz], mx = [c[0] + hx, c[1] + hy, c[2] + hz];
  for (var a = 0; a < 3; a++) {
    if (Math.abs(dir[a]) < 1e-9) { if (o[a] < mn[a] || o[a] > mx[a]) return -1; continue; }
    var t1 = (mn[a] - o[a]) / dir[a], t2 = (mx[a] - o[a]) / dir[a];
    if (t1 > t2) { var t = t1; t1 = t2; t2 = t; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return -1;
  }
  return tmax < 0 ? -1 : Math.max(0, tmin);
}

// Eyes and view direction of a player: { o, dir } (dir has length 1), or null
function phoneGaze(pid) {
  var info = camSee(pid);
  if (!info || !info.dir) return null;
  var o = info.camPos;
  if (!o) { var p = camPos(pid); if (!p) return null; o = [p[0], p[1] + PHONE_CONFIG.EYE_HEIGHT, p[2]]; }
  var dl = Math.sqrt(info.dir[0] * info.dir[0] + info.dir[1] * info.dir[1] + info.dir[2] * info.dir[2]) || 1;
  return { o: o, dir: [info.dir[0] / dl, info.dir[1] / dl, info.dir[2] / dl] };
}
// Where a ray meets the plane lz of the phone: [x, y] in screen units, null when it goes the other way
function phoneLocalHit(ph, o, dir, lz) {
  var fr = ph.frame, S = ph.S, den = dir[0] * fr.Fx + dir[2] * fr.Fz;
  if (Math.abs(den) < 1e-6) return null;
  var t = (lz * S - ((o[0] - fr.ox) * fr.Fx + (o[2] - fr.oz) * fr.Fz)) / den;
  if (t <= 0) return null;
  var px = o[0] + dir[0] * t - fr.ox, py = o[1] + dir[1] * t - fr.oy, pz = o[2] + dir[2] * t - fr.oz;
  return [(px * fr.Rx + pz * fr.Rz) / S, py / S];
}
function phoneZoneAt(pid) {
  var ph = PHONES[pid], g = ph && ph.zones.length ? phoneGaze(pid) : null, h = g && phoneLocalHit(ph, g.o, g.dir, Z_UI);
  if (!h) return null;
  for (var i = 0; i < ph.zones.length; i++) { var z = ph.zones[i]; if (Math.abs(h[0] - z[0]) <= z[2] / 2 && Math.abs(h[1] - z[1]) <= z[3] / 2) return z[4]; }
  return null;
}

// Ray-pick a button of THIS player's phone (others cannot see it, so never theirs)
function phonePick(pid) {
  var ph = PHONES[pid], gz = ph && phoneGaze(pid);
  if (!gz || ph.fix && phoneLocalHit(ph, gz.o, gz.dir, 0) && gz.dir[0] * ph.frame.Fx + gz.dir[2] * ph.frame.Fz > 0) return null;      // not from behind
  var o = gz.o, dir = gz.dir, S = ph.S;
  var best = null, bt = PHONE_CONFIG.RAY_MAX_DIST, fr = ph.frame;
  var all = ph.content.concat(ph.chrome), x = o[0] - fr.ox, z = o[2] - fr.oz, i, m, h = fr.up ? null : phoneLocalHit(ph, o, dir, Z_UI + 0.012), top = -9;
  for (i = 0; h && i < all.length; i++) {      // exactly on a button; only beside one the nearest counts
    m = PMESH[all[i]];
    if (m && m.btnId && !m.isLabel && Math.abs(h[0] * S - m.lx) <= m.lw / 2 && Math.abs(h[1] * S - m.ly) <= m.h / 2 && m.lz + m.ld / 2 > top) { top = m.lz + m.ld / 2; best = m.id; }
  }
  if (best !== null) return best;
  o = [x * fr.Rx + z * fr.Rz, o[1] - fr.oy, x * fr.Fx + z * fr.Fz]; dir = [dir[0] * fr.Rx + dir[2] * fr.Rz, dir[1], dir[0] * fr.Fx + dir[2] * fr.Fz];      // as the phone sees it
  for (i = 0; i < all.length; i++) {
    m = PMESH[all[i]];
    if (!m || !m.btnId) continue;
    var t = pRayBox(o, dir, [m.lx, m.ly, m.lz], m.lw / 2 + 0.01 * S, m.h / 2 + 0.01 * S, m.ld / 2 + 0.03 * S);
    if (t >= 0 && t < bt) { bt = t; best = m.id; }
  }
  return best;
}

// ---- The button under the eyes has a bright edge: one box, a little bigger, behind it ----
function phoneUnlight(ph) { if (ph.lit) pDelete(ph.lit); ph.lit = null; ph.litBtn = null; }
function phoneLight(ph, now) {
  if (ph.lite) { liteLight(ph, now); return; }
  if (!PHONE_CONFIG.LIGHT_MS || now - ph.litAt < (ph.fix ? 100 : PHONE_CONFIG.LIGHT_MS)) return;      // in the same tick as phoneFollow
  ph.litAt = now;
  var id = phonePick(ph.pid), b = id === null ? null : PMESH[id].btnId;
  var P = b && PMESH[id], R = ph.litAll;
  if (b === ph.litBtn && (!b || R && P.lx > R[0] && P.lx < R[1] && P.ly > R[2] && P.ly < R[3])) return;
  phoneUnlight(ph);
  ph.litBtn = b;
  if (!b || PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT - 4) return;
  var all = ph.chrome.concat(ph.content), S = ph.S, x0 = 9, x1 = -9, y0 = 9, y1 = -9, col = "#000000", big = 0;
  // all parts of this button. Not another button that does the same somewhere else on the screen: they have to touch
  var g = 0.012 * S, X0 = P.lx - P.lw / 2, X1 = P.lx + P.lw / 2, Y0 = P.ly - P.h / 2, Y1 = P.ly + P.h / 2;
  for (var i = 0; i < all.length; i++) {
    var m = PMESH[all[i]];
    if (!m || m.btnId !== b || m.name || m.sign || m.isLabel) continue;
    if (m.lx - m.lw / 2 > X1 + g || m.lx + m.lw / 2 < X0 - g || m.ly - m.h / 2 > Y1 + g || m.ly + m.h / 2 < Y0 - g) continue;
    x0 = Math.min(x0, m.lx - m.lw / 2); x1 = Math.max(x1, m.lx + m.lw / 2); y0 = Math.min(y0, m.ly - m.h / 2); y1 = Math.max(y1, m.ly + m.h / 2);
    if (m.lw * m.h > big) { big = m.lw * m.h; col = m.color; }
  }
  ph.litAll = big ? [x0, x1, y0, y1] : null;
  if (!big) return;
  var c = parseInt(col.slice(1), 16), e = ph.pc ? 0.006 : PHONE_CONFIG.LIGHT_EDGE, hot = ph.pc ? "#8fd0ff" : ((c >> 16) & 255) > 170 && ((c >> 8) & 255) > 120 && (c & 255) < 120 ? "#ffffff" : "#ffe040";      // yellow buttons: a white edge
  ph.lit = privateBox(ph, (x0 + x1) / 2 / S, (y0 + y1) / 2 / S, Z_UI - 0.004, (x1 - x0) / S + e * 2, (y1 - y0) / S + e * 2, 0.02, hot, null, null, hot, true);
  if (ph.lit !== null) PMESH[ph.lit].lamp = true;
}

function heldIsPhone(pid) { return heldIs(pid, PHONE_CONFIG.ITEM_NAMES); }
function heldIs(pid, names) {
  var it = apiTry("getHeldItem", pid);
  if (!it) return false;
  var text = psafe(function () { return JSON.stringify(it); }, "") || "";
  for (var k = 0; k < names.length; k++) if (text.indexOf(names[k]) >= 0) return true;
  return false;
}

// What was clicked: the mesh the game names, or the button on the line of sight.
// It is not documented whether the game turns the click area of a turned mesh too, so at the edge between two buttons the line of sight decides.
function phoneClicked(pid, targetId) {
  var ph = PHONES[pid], T = targetId !== undefined && targetId !== null ? PMESH[targetId] : null, own = phonePick(pid);
  if (!T || T.pid !== pid || !T.btnId) return own;
  if (!ph.free || own === null) return targetId;
  var g = phoneGaze(pid), h = g && phoneLocalHit(ph, g.o, g.dir, Z_UI), S = ph.S, e = 0.05;
  return h && Math.abs(h[0] - T.lx / S) < T.lw / S / 2 + e && Math.abs(h[1] - T.ly / S) < T.h / S / 2 + e ? own : targetId;
}

// Main click entry. altClick: right click / tap (toggles the phone item).
function phoneHandleClick(pid, targetId, altClick) {
  if (camViewClick(pid, altClick)) return true;
  if (camRealClick(pid, altClick)) return true;
  if (PHONES[pid]) {
    var id = phoneClicked(pid, targetId);
    if (id !== null) return phonePress(pid, id);
    var zone = phoneZoneAt(pid);
    if (zone !== null) return phonePressBtn(pid, zone);
    if (phoneLocked(PHONES[pid])) return phonePressBtn(pid, "__unlock");      // anywhere
  }
  if (altClick && pcClick(pid, targetId)) return true;
  if (altClick && heldIsPhone(pid)) {
    var d = PD(pid), now = Date.now();
    if (now - d.lastClick < PHONE_CONFIG.CLICK_COOLDOWN_MS) return true;
    d.lastClick = now;
    if (PHONES[pid] && twDone() && ecoGoal(pid) && phoneGazeOn(PHONES[pid])) return true;      // in the tutorial: beside a button is not "put it away" (that is CLOSE, or looking somewhere else)
    if (!PHONES[pid]) d.put = phoneSpot(pid, 3.5, 1);        // clicked on top of a block: it is put there
    togglePhone(pid); d.put = null;
    return true;
  }
  return false;
}

// ---- HUD ----------------------------------------------------------------------
// The time in the zone of the player (Settings > TIME ZONE). All of it is calculated from Date.now():
// the game has nothing else, "new Date" throws "Date is not a constructor".
function phoneZone(pid) {
  var d = pid ? PD(pid) : {};
  if (pid && d.zone === undefined) { var v = dbGetP(pid, PHONE_CONFIG.DB_ZONE); d.zone = zoneDef(v) ? v : ""; }      // "" = not chosen yet
  return zoneDef(d.zone) || zoneDef(PHONE_CONFIG.TIME_ZONE) || TIME_ZONES[0];
}
function phoneZoneSet(pid, id) { PD(pid).zone = id; dbSetP(pid, PHONE_CONFIG.DB_ZONE, id); PD(pid).hudDirty = true; }
function dayDate(day) {                                      // days since 1970-01-01 -> [year, month, day]
  var z = day + 719468, era = Math.floor(z / 146097), doe = z - era * 146097, yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  var doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)), mp = Math.floor((5 * doy + 2) / 153), m = mp < 10 ? mp + 3 : mp - 9;
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, doy - Math.floor((153 * mp + 2) / 5) + 1];
}
function sundayOf(day, D, n) {                               // the n-th Sunday (-1 = the last one) in the month of that day, as day of the month
  var first = (7 - (((day - D[2] + 1 + 4) % 7) + 7) % 7) % 7 + 1;      // 1970-01-01 was a Thursday (4)
  return n > 0 ? first + (n - 1) * 7 : first + (first + 28 <= (D[1] === 4 || D[1] === 6 || D[1] === 9 || D[1] === 11 ? 30 : 31) ? 28 : 21);
}
function zoneMinutes(zone, ms) {                             // minutes since 1970 on the clocks there
  var min = Math.floor(ms / 60000) + zone.utc * 60, S = zone.summer;
  if (!S) return min;
  var day = Math.floor(min / 1440), D = dayDate(day), h = D[2] * 24 + Math.floor(min / 60) - day * 24;      // hours in this month
  var after = function (i) { return D[1] > S[i] || D[1] === S[i] && h >= sundayOf(day, D, S[i + 1]) * 24 + S[i + 2]; };
  var on = S[0] < S[3] ? after(0) && !after(3) : after(0) || !after(3);      // in the south summer goes over New Year
  return min + (on ? 60 : 0);
}
function two(n) { return (n < 10 ? "0" : "") + n; }
function zoneClock(zone, ms) { var min = zoneMinutes(zone, ms); return two(Math.floor(min / 60) % 24) + ":" + two(min % 60); }
function phoneClock(pid) { return zoneClock(phoneZone(pid), Date.now()); }
function phoneDate(ms, pid) {                                // 2026/12/22 18:05
  var min = zoneMinutes(phoneZone(pid), ms), D = dayDate(Math.floor(min / 1440));
  return D[0] + "/" + two(D[1]) + "/" + two(D[2]) + " " + two(Math.floor(min / 60) % 24) + ":" + two(min % 60);
}
function phoneHudText(pid) {
  var d = PD(pid), ph = PHONES[pid];
  var lines = [];
  if (ph) {
    var name = ph.app === "home" ? tl(pid, "Home", "ホーム") : appName(pid, APP_REGISTRY[ph.app]);
    lines.push("[ " + phoneClock(pid) + " ]  " + name + "   " + tl(pid, "BAT", "電池") + " ||||");
    lines.push(tl(pid, "Coins: ", "コイン: ") + pfmt(d.coins) + "   " + tl(pid, "Bank: ", "銀行: ") + pfmt(d.bank));
    lines.push("----------");
    if (ph.hudPhoto) lines.length = 1;                       // room for the photo (it comes after the first line)
    for (var i = 0; i < ph.hud.length; i++) if (ph.hud[i] !== "") lines.push(ph.hud[i]);
    var st = ph.hudPhoto ? [] : ph.screenText || [];
    if (st.length) {
      lines.push("---- " + tl(pid, "Buttons", "ボタン") + " ----");
      for (var s2 = 0; s2 < st.length; s2++) lines.push(st[s2]);
    }
  } else {
    if (!PHONE_CONFIG.SHOW_HUD_WHEN_CLOSED) return "";
    lines.push(tl(pid, "Coins: ", "コイン: ") + pfmt(d.coins));
    lines.push(tl(pid, "Bank: ", "銀行: ") + pfmt(d.bank));
    lines.push(tl(pid, "/phone to open", "/phone でスマホを開く"));
    var un = typeof mailUnread === "function" ? mailUnread(pid) : 0;
    if (un) lines.push(tl(pid, "Unread mail: ", "未読DM: ") + un);
  }
  return lines.join("\n");
}

var _phoneHudAt = 0;
function flushPhoneHud(now) {
  if (now - _phoneHudAt < 250) return;
  _phoneHudAt = now;
  for (var k in PPD) {
    var d = PPD[k];
    if (!d.hudDirty) continue;
    d.hudDirty = false;
    if (PHONES[d.pid]) phoneInfoDraw(PHONES[d.pid]);
    if (!phoneHudOn(d.pid)) { phoneHudGone(d.pid); continue; }
    var txt = psafe(function () { return phoneHudText(d.pid); }, null);
    if (txt === null) continue;
    if (txt === "" && !PHONE_CONFIG.SHOW_HUD_WHEN_CLOSED) continue;
    sendPhoneHud(d.pid, txt, PHONES[d.pid] && PHONES[d.pid].hudPhoto);
  }
}
