// ============================================================================
// 03_app_map.js  -  MAP: a picture of the ground from above, with places the player names
// ----------------------------------------------------------------------------
// Picture: MAP_COLS x MAP_ROWS points. For every point the highest block is looked up; its color, the
// depth of water and the slope (light from the north-west) make the color. Then the picture is cut into
// at most MAP_BOXES boxes, like the photos of the camera. The work is spread over some ticks.
// Zoom: 1 .. 128 blocks per point, so 40 .. 5120 blocks from left to right.
// The game knows only blocks near a player. That is why the map remembers where players have been
// (one color per 16 x 16 blocks, saved with the world); from 16 blocks per point on it shows only that.
// Marks: places with a name and a color, up to MAP_MAX_MARKS per player, saved with the player.
//   player data "phone_pins": [[x, y, z, name, color number], ...]   (older versions: [x, y, z])
//   y = null: marked on the map where nobody has been, so no warp there yet
// Click on the map: that point goes to the middle and gets a cross; "ADD MARK" uses it.
// Screens (ui.state.view): map (nothing) / name / list / mark
// ============================================================================
var MAP_COLS = 40, MAP_ROWS = 46, MAP_W = 0.62, MAP_TOP = 0.47, MAP_S = MAP_W / MAP_COLS, MAP_H = MAP_S * MAP_ROWS, MAP_CY = MAP_TOP - MAP_H / 2;
var MAP_ZOOMS = [1, 2, 4, 8, 16, 32, 64, 128];      // blocks per point
var MAP_LIVE = 8;                                    // up to here every block is looked at, above it only the memory
var MAP_VOID = [24, 28, 40], MAP_DARK = [33, 38, 47];      // nothing there / nobody has been there
var MAP_MARKS = [                                    // name, Japanese, color, what a typed name can contain
  ["Home", "家", "#e0503c", /家|いえ|ハウス|拠点|基地|home|house|base/i], ["Cave", "洞窟", "#7d5bd0", /洞|穴|地下|cave|dungeon/i],
  ["Farm", "畑", "#2f9e44", /畑|農|牧場|farm|field|ranch/i], ["Mine", "鉱山", "#b8741a", /鉱|採掘|ダイヤ|mine|ore|diamond/i],
  ["Village", "村", "#d9651f", /村|町|街|village|town|city/i], ["Shop", "店", "#1f7fd6", /店|市場|ショップ|マーケット|shop|market|store/i],
  ["Danger", "危険", "#c2202e", /危|敵|注意|danger|enemy|trap/i], ["Treasure", "宝", "#c79a10", /宝|チェスト|倉庫|treasure|chest|loot/i],
  ["Mark", "目印", "#d6336c", null]
];
var MAP_READS = 0;                                   // api.getBlock calls so far

// ---- One column of the world ---------------------------------------------------------------
// hint: height of a column next to it, or null. -> { c: [r,g,b], h, empty } or null = not loaded
function mapColumn(x, z, meY, hint) {
  var top = hint === null ? meY + 48 : hint + 12, low = Math.min(meY, hint === null ? meY : hint) - 40, y, b, n, gone = false, plant = null, clear = null, deep = 0, sea = 0, wet = null, k;
  var at = function (yy) { MAP_READS++; b = camBlock(blockAt(x, yy, z)); if (b.unloaded) gone = true; return !b.skip && !b.unloaded; };
  if (typeof api.isBlockInLoadedChunk === "function" && psafe(function () { return api.isBlockInLoadedChunk(x, Math.floor(meY), z); }, true) === false) return null;
  if (hint !== null) for (k = 48; k > 12; k -= 9) if (at(hint + k)) { top = hint + k; break; }      // something high: a tower, a tree on a hill
  for (n = 0; n < 70 && at(top); n++) top++;         // inside a hill: up to the air
  for (y = top; y >= low; y--) {
    if (!at(y)) { if (b.unloaded) y -= 3; if (deep) break; continue; }
    if (b.water) { if (!deep) { sea = y; wet = b.top; } if (++deep > 7) break; continue; }
    if (b.cross) { if (!deep && !plant) plant = b.top; continue; }
    if (b.clear) { if (!deep && !clear) clear = b.top; continue; }
    break;
  }
  if (deep) return { c: camMix(b.water || b.skip || b.unloaded ? camMix(wet, [10, 30, 90], 0.35) : camMix(b.top, wet, 0.5), camMix(wet, [8, 26, 84], 0.62), Math.min(1, deep / 8)), h: sea };
  if (y < low) return gone ? null : { c: MAP_VOID, h: low, empty: true };
  var c = b.top;
  if (plant) c = camMix(c, plant, 0.35);
  if (clear) c = camMix(c, clear, 0.6);
  return { c: c, h: y };
}

// ---- Memory of the world: MAPM[level][key] = [r, g, b, height, time]; level 0 = 16 blocks, then 32, 64, 128 --------
var MAPM = [{}, {}, {}, {}], MAPM_VER = 0, MAPM_DIRTY = {}, MAPM_TILES = null, MAPM_LOAD = 0, MAPM_SAVED = 0, MAPM_WALK = {}, MAPM_FAILS = 0;
function mapKey(a, b) { return (a + 1000000) * 2097152 + b + 1000000; }
function mapRemember(x, z, v) {                      // x, z: number of the 16 x 16 field
  MAPM[0][mapKey(x, z)] = v; MAPM_VER++;
  for (var L = 1; L < 4; L++) {
    var s = [0, 0, 0, 0], n = 0;
    x = Math.floor(x / 2); z = Math.floor(z / 2);
    for (var i = 0; i < 4; i++) { var q = MAPM[L - 1][mapKey(x * 2 + i % 2, z * 2 + (i >> 1))]; if (q) { n++; for (var k = 0; k < 4; k++) s[k] += q[k]; } }
    MAPM[L][mapKey(x, z)] = [s[0] / n, s[1] / n, s[2] / n, s[3] / n];
  }
}
function mapNum(n, len) { var s = ""; for (; len > 0; len--) { s = CAM_LETTERS.charAt(n % 64) + s; n = Math.floor(n / 64); } return s; }
function mapTileText(tx, tz) {                       // 32 x 32 fields: "." = unknown, else 3 letters color + 2 letters height
  var s = "", q;
  for (var z = 0; z < 32; z++) for (var x = 0; x < 32; x++) {
    q = MAPM[0][mapKey(tx * 32 + x, tz * 32 + z)];
    s += q ? mapNum((Math.round(q[0]) >> 2) * 4096 + (Math.round(q[1]) >> 2) * 64 + (Math.round(q[2]) >> 2), 3) + mapNum(Math.max(0, Math.min(4095, Math.round(q[3]) + 1024)), 2) : ".";
  }
  return s;
}
function mapTileRead(tx, tz, s) {
  if (typeof s !== "string") return;
  for (var i = 0, p = 0; i < 1024 && p < s.length; i++) {
    if (s.charAt(p) === ".") { p++; continue; }
    for (var v = [], k = 0; k < 5; k++) v.push(CAM_LETTERS.indexOf(s.charAt(p + k)));
    p += 5;
    var x = tx * 32 + i % 32, z = tz * 32 + (i >> 5);
    if (Math.min.apply(null, v) >= 0 && !MAPM[0][mapKey(x, z)]) mapRemember(x, z, [v[0] * 4 + 2, v[1] * 4 + 2, v[2] * 4 + 2, v[3] * 64 + v[4] - 1024, 0]);
  }
}
function mapWalk(pid, me) {                          // somebody comes to a new field: the fields around are looked at in the next ticks
  var cx = Math.floor(me[0] / 16), cz = Math.floor(me[2] / 16), W = MAPM_WALK[pid], now = Date.now(), Q = [], r = PHONE_CONFIG.MAP_MEMORY_NEAR;
  if (W && W.x === cx && W.z === cz) return;
  for (var z = -r; z <= r; z++) for (var x = -r; x <= r; x++) {
    var q = MAPM[0][mapKey(cx + x, cz + z)];
    if (!q || now - q[4] > 600000) Q.push([x * x + z * z, cx + x, cz + z]);
  }
  MAPM_WALK[pid] = { x: cx, z: cz, y: Math.floor(me[1]), q: Q.sort(function (a, b) { return a[0] - b[0]; }) };
}
function mapHintAt(x, z) { for (var i = 0; i < 5; i++) { var q = MAPM[0][mapKey(x + [0, 1, -1, 0, 0][i], z + [0, 0, 0, 1, -1][i])]; if (q) return Math.round(q[3]); } return null; }
function mapField(x, z, meY) {                       // average of 4 columns
  var s = [0, 0, 0, 0], n = 0, hint = mapHintAt(x, z);
  for (var i = 0; i < 4; i++) {
    var q = mapColumn(x * 16 + 4 + i % 2 * 8, z * 16 + 4 + (i >> 1) * 8, meY, hint);
    if (q) { n++; for (var k = 0; k < 3; k++) s[k] += q.c[k]; s[3] += q.h; if (!q.empty) hint = q.h; }
  }
  if (!n) return;
  mapRemember(x, z, [s[0] / n, s[1] / n, s[2] / n, s[3] / n, Date.now()]);
  var t = Math.floor(x / 32) + "," + Math.floor(z / 32);
  MAPM_DIRTY[t] = true;
  if (MAPM_TILES && MAPM_TILES.indexOf(t) < 0) MAPM_TILES.push(t);
}
var MAPM_TURN = 0;
function mapTick(now) {                              // every tick, a little
  var C = PHONE_CONFIG, k;
  if (!C.MAP_MEMORY || MAPM_TILES === null && !Object.keys(MAPM_WALK).length) return;      // nobody here has the map
  if (MAPM_TILES === null) {
    var L = dbGetP(null, C.DB_MAP);
    MAPM_TILES = typeof L === "string" && L ? L.split(";").filter(function (t) { return /^-?\d+,-?\d+$/.test(t); }) : [];
  }
  if (MAPM_LOAD < MAPM_TILES.length && !MAPM_DIRTY[MAPM_TILES[MAPM_LOAD]]) {      // the saved world, one piece per tick
    var t = MAPM_TILES[MAPM_LOAD++], p = t.split(",").map(Number);
    mapTileRead(p[0], p[1], dbGetP(null, C.DB_MAP + ":" + t));
    return;
  }
  if (MAPM_LOAD < MAPM_TILES.length) MAPM_LOAD++;
  var ids = Object.keys(MAPM_WALK), from = MAP_READS;
  for (var i = 0; i < ids.length && MAP_READS - from < C.MAP_MEMORY_READS; i++) {
    k = ids[(MAPM_TURN + i) % ids.length];
    for (var W = MAPM_WALK[k]; W.q.length && MAP_READS - from < C.MAP_MEMORY_READS;) { var q = W.q.shift(); mapField(q[1], q[2], W.y); }
  }
  MAPM_TURN++;
  if (now - MAPM_SAVED > C.MAP_SAVE_MS) { MAPM_SAVED = now; mapSaveTile(); }
}
function mapSaveTile() {                             // one piece at a time
  var C = PHONE_CONFIG;
  for (var t in MAPM_DIRTY) {
    delete MAPM_DIRTY[t];
    var p = t.split(",").map(Number), old = null;
    while (MAPM_TILES.length > C.MAP_MEMORY_TILES) { old = MAPM_TILES.shift(); MAPM_LOAD = Math.max(0, MAPM_LOAD - 1); dbSetP(null, C.DB_MAP + ":" + old, ""); }
    try { dbPut(null, C.DB_MAP + ":" + t, mapTileText(p[0], p[1])); dbPut(null, C.DB_MAP, MAPM_TILES.join(";")); }
    catch (e) { if (MAPM_FAILS++ < 2) PHONE_ERRORS.push("map: " + String(e && e.message || e)); }
    return;
  }
}

// ---- The picture ---------------------------------------------------------------------------
var MAP_CACHE = {};                                  // blocks per point -> { n, m: { key: [r, g, b, height, time, 1 = not loaded] } }
var MAP_ORDER = null;                                // points from the middle outwards
function mapCache(bpp) { var c = MAP_CACHE[bpp]; if (!c || c.n > 9000) c = MAP_CACHE[bpp] = { n: 0, m: {} }; return c; }
function mapLook(bpp, gx, gz) {                      // what is known of a point: [r, g, b, height] or null
  if (bpp <= MAP_LIVE) {
    var v = mapCache(bpp).m[mapKey(gx, gz)];
    return v && !v[5] ? v : MAPM[0][mapKey(Math.floor((gx + 0.5) * bpp / 16), Math.floor((gz + 0.5) * bpp / 16))] || null;
  }
  return MAPM[Math.round(Math.log(bpp / 16) / Math.LN2)][mapKey(gx, gz)] || null;
}
// Points that have to be looked up
function mapScanList(st) {
  var L = [], i, x, z, now = Date.now(), bpp = MAP_ZOOMS[st.zoom], v;
  if (!MAP_ORDER) {
    MAP_ORDER = [];
    for (i = 0; i < MAP_COLS * MAP_ROWS; i++) { x = i % MAP_COLS; z = Math.floor(i / MAP_COLS); v = Math.floor(Math.pow(x + 0.5 - MAP_COLS / 2, 2) + Math.pow(z + 0.5 - MAP_ROWS / 2, 2)); (MAP_ORDER[v] || (MAP_ORDER[v] = [])).push([v, x, z]); }
    MAP_ORDER = [].concat.apply([], MAP_ORDER.filter(function (q) { return q; }));      // rings: much faster than sorting 1840 points
  }
  if (bpp > MAP_LIVE) return L;
  for (i = 0, x = mapCache(bpp).m; i < MAP_ORDER.length; i++) {
    v = x[mapKey(st.ox + MAP_ORDER[i][1], st.oz + MAP_ORDER[i][2])];
    if (!v || now - v[4] > (v[5] ? 4000 : PHONE_CONFIG.MAP_KEEP_MS)) L.push(MAP_ORDER[i]);
  }
  return L;
}
function mapScanStep(st, meY, t0) {                      // some points; true = all done now
  var from = MAP_READS, bpp = MAP_ZOOMS[st.zoom], now = Date.now(), C, gx, gz, q, h, i;
  while (st.scan.length && MAP_READS - from < PHONE_CONFIG.MAP_READS_PER_TICK && Date.now() - t0 < 20 && !camNearLimit()) {
    q = st.scan.shift(); gx = st.ox + q[1]; gz = st.oz + q[2]; C = mapCache(bpp); h = null;
    for (i = 0; i < 4 && h === null; i++) { var v = C.m[mapKey(gx + [1, 0, -1, 0][i], gz + [0, 1, 0, -1][i])]; if (v && !v[5] && !v[6]) h = v[3]; }
    q = mapColumn(Math.floor((gx + 0.5) * bpp), Math.floor((gz + 0.5) * bpp), meY, h);
    C.n++;
    C.m[mapKey(gx, gz)] = q ? [q.c[0], q.c[1], q.c[2], q.h, now, 0, q.empty] : [0, 0, 0, 0, now, 1];
  }
  return !st.scan.length;
}
function mapPicture(st) {                            // colors with light and shadow -> photo for drawPhoto
  var bpp = MAP_ZOOMS[st.zoom], rgb = [], known = 0, steep = 0.085 / Math.sqrt(bpp), live = bpp <= MAP_LIVE, G = [], w1 = MAP_COLS + 3, x, z, v, w, k, n, i;
  for (z = 0; z < MAP_ROWS + 3; z++) for (x = -3; x < MAP_COLS; x++) G.push(mapLook(bpp, st.ox + x, st.oz + z));      // every point is looked up once; 3 more at the left and above for the shadows
  for (z = MAP_ROWS - 1; z >= 0; z--) for (x = 0; x < MAP_COLS; x++) {      // north (+Z) at the top
    i = z * w1 + x + 3; v = G[i];
    if (!v) { rgb.push(MAP_DARK); continue; }
    w = G[i + w1 - 1]; k = w ? 1 + Math.max(-0.3, Math.min(0.24, (v[3] - w[3]) * steep)) : 1;
    for (n = 1; live && n < 4; n++) if ((w = G[i + n * (w1 - 1)]) && w[3] - v[3] > n * bpp * 1.2) { k *= 0.72; break; }      // in the shadow of a tree, a house, a hill
    known++;
    rgb.push([v[0] * k, v[1] * k, v[2] * k]);
  }
  st.known = known / rgb.length;
  var p = camPack(rgb);
  return { w: MAP_COLS, h: MAP_ROWS, pal: p.pal, px: p.px };
}

// ---- Marks -----------------------------------------------------------------------------------
function mapPins(pid) {
  var d = PD(pid);
  if (!d.pins) d.pins = (function (L) { return Array.isArray(L) ? L.filter(function (q) { return q && isFinite(q[0]) && isFinite(q[2]); }) : []; })(dbGetJSON(pid, "phone_pins", []));
  return d.pins;
}
function mapSavePins(pid) { dbSetP(pid, "phone_pins", JSON.stringify(mapPins(pid))); }
function mapKind(q) { return MAP_MARKS[q[4]] || MAP_MARKS[MAP_MARKS.length - 1]; }
function mapPinName(pid, q) { return q[3] || tl(pid, "Mark ", "目印") + (mapPins(pid).indexOf(q) + 1); }
// Every place the map knows: the spots of the server, then the marks of this player
function mapTargets(pid) {
  var L = [], i, P = mapPins(pid);
  for (i = 0; i < MAP_SPOTS.length; i++) L.push({ key: "s" + i, name: spotName(pid, MAP_SPOTS[i]), pos: MAP_SPOTS[i].pos, color: MAP_SPOTS[i].color });
  for (i = 0; i < P.length; i++) L.push({ key: "p" + i, name: mapPinName(pid, P[i]), pos: P[i], color: mapKind(P[i])[2], pin: P[i] });
  return L;
}
function mapTarget(pid, key) { var L = mapTargets(pid); for (var i = 0; i < L.length; i++) if (L[i].key === key) return L[i]; return null; }
function mapByDist(pid, me) { return mapTargets(pid).sort(function (a, b) { return mapDist(me, a.pos) - mapDist(me, b.pos); }); }
function mapDist(me, pos) { var dx = pos[0] - me[0], dz = pos[2] - me[2]; return Math.round(Math.sqrt(dx * dx + dz * dz)); }
function mapMe(pid) { return camPos(pid) || [0, 0, 0]; }
function mapFar(pid, me, pos) {                      // "120m 北東"
  var d = mapDist(me, pos), i = compassIdx(pos[0] - me[0], pos[2] - me[2]);
  return (d < 1000 ? d + "m" : (d / 1000).toFixed(1) + "km") + (d < 2 ? "" : " " + (isJP(pid) ? COMPASS_JP : COMPASS_EN)[i]);
}
function mapAdd(pid, x, y, z) {                      // -> the new mark, or null (full)
  var P = mapPins(pid);
  if (P.length >= PHONE_CONFIG.MAP_MAX_MARKS) { pmsg(pid, tl(pid, "[MAP] The map is full (" + P.length + " marks). Delete one first.", "[マップ] 目印がいっぱいです（" + P.length + "個）。先にどれかを消してください。"), "#ff8080"); return null; }
  var q = [Math.round(x), y === null ? null : Math.round(y), Math.round(z), "", MAP_MARKS.length - 1];
  P.push(q); mapSavePins(pid);
  return q;
}
function mapNameClean(text) {                        // no emoji, one line, 12 Japanese or about 20 other letters
  var s = snsClean(text, 40);
  while (snsEm(s) > 12) s = s.slice(0, -1);
  return s.trim();
}
function mapRename(pid, q, name, kind) {
  q[3] = name;
  if (kind === undefined) { kind = q[4] === undefined ? MAP_MARKS.length - 1 : q[4]; if (kind === MAP_MARKS.length - 1) for (var i = 0; i < MAP_MARKS.length - 1; i++) if (MAP_MARKS[i][3].test(name)) { kind = i; break; } }
  q[4] = kind;
  mapSavePins(pid);
}
function mapFreeName(pid, q, name) {                 // a second cave: "洞窟2"
  for (var n = 1; ; n++) {
    var s = n > 1 ? name + n : name;
    if (!mapPins(pid).some(function (o) { return o !== q && o[3] === s; })) return s;
  }
}
// The next chat line is the name. Nobody else sees it
function mapAsk(pid, q) {
  PENDING_CHAT[pid] = { mark: q };
  pmsg(pid, tl(pid, "[MAP] Type the name in the chat (\"cancel\" = stop).", "[マップ] チャットに名前を書いて送ってください（やめるときは cancel）。"), "#ffd860");
}
function mapStop(pid) { var w = PENDING_CHAT[pid]; if (w && w.mark) delete PENDING_CHAT[pid]; }
function mapChat(pid, w, message) {
  var ph = PHONES[pid], st = ph && ph.app === "map" ? ph.appState.map : null, word = String(message).trim().toLowerCase(), P = mapPins(pid), name;
  if (P.indexOf(w.mark) < 0) return;
  if (word === "cancel" || word === "キャンセル") pmsg(pid, tl(pid, "[MAP] The chat is normal again.", "[マップ] 名前の入力をやめました。チャットは普通に使えます。"), "#b0bec5");
  else {
    name = mapNameClean(message);
    if (!name) { mapAsk(pid, w.mark); return; }
    mapRename(pid, w.mark, name);
    pmsg(pid, tl(pid, "[MAP] Saved: ", "[マップ] 登録しました: ") + name, "#80ffb0");
  }
  if (st && st.view === "name") { st.view = st.fresh ? null : "mark"; st.fresh = false; st.sel = "p" + P.indexOf(w.mark); phoneRenderApp(ph); }
}
function mapWarp(pid, tg) {
  var y = tg.pos[1], v;
  if (y === null || y === undefined) {
    v = MAPM[0][mapKey(Math.floor(tg.pos[0] / 16), Math.floor(tg.pos[2] / 16))];
    if (!v) { pmsg(pid, tl(pid, "[MAP] Nobody has been there yet, so the height is unknown. Walk there first.", "[マップ] まだ誰も行っていない場所なので、高さが分かりません。一度歩いて行ってください。"), "#ff8080"); return; }
    y = v[3] + 6;                                    // average height of the field
  }
  if (PHONE_CONFIG.ALLOW_WARP) pmsg(pid, tl(pid, "[MAP] Warping to ", "[マップ] ワープします: ") + tg.name, "#c0a0ff");
  warpPlayer(pid, [tg.pos[0], y, tg.pos[2]], "map");
}

// ---- Drawing ------------------------------------------------------------------------------------
function mapScreen(st, x, z) {                       // place in the world -> screen, in: it is on the map
  var b = MAP_ZOOMS[st.zoom], q = { x: -MAP_W / 2 + (x / b - st.ox) * MAP_S, y: MAP_TOP - MAP_H + (z / b - st.oz) * MAP_S };
  q.in = Math.abs(q.x) < MAP_W / 2 - 0.02 && Math.abs(q.y - MAP_CY) < MAP_H / 2 - 0.02;
  return q;
}
function mapFacing(pid) {
  var f = camSee(pid);
  if (!f || !f.dir) return [0, 1];
  var l = Math.sqrt(f.dir[0] * f.dir[0] + f.dir[2] * f.dir[2]) || 1;
  return [f.dir[0] / l, f.dir[2] / l];
}
// A button with one big word: real text in every text mode, so all block pieces are there for the ground
function mapBtn(ui, x, y, w, h, color, en, jp, prompt, id) {
  var s = ui.t(en, jp);
  color = pDeep(color);
  var b = ui.button(x, y, w, h, color, prompt, id, null), em = snsEm(s);
  ui.line(x, y, Math.min(h * 0.62, 0.062, w * 0.93 / em), s, "#ffffff", "center", em);
  promptShort(PHONES[ui.pid], PMESH[b]);
}
function mapCenter(st, x, z) { var b = MAP_ZOOMS[st.zoom]; st.ctr = [x, z]; st.ox = Math.round(x / b - MAP_COLS / 2); st.oz = Math.round(z / b - MAP_ROWS / 2); }
// Names on the map: the chosen one first, then the nearest; a name that would cover another one is left out, its dot stays
function mapDrawMarks(ui, me) {
  var pid = ui.pid, st = ui.state, L = mapByDist(pid, me), taken = [], n = 0, i, k;
  var free = function (x, y, w, h) {
    if (Math.abs(x) + w / 2 > MAP_W / 2 + 0.004 || y + h / 2 > MAP_TOP || y - h / 2 < MAP_TOP - MAP_H) return false;
    for (var j = 0; j < taken.length; j++) if (Math.abs(taken[j][0] - x) < (taken[j][2] + w) / 2 && Math.abs(taken[j][1] - y) < (taken[j][3] + h) / 2) return false;
    return true;
  };
  taken.push([MAP_W / 2 - 0.04, MAP_TOP - 0.04, 0.08, 0.08], [-MAP_W / 2 + 0.11, MAP_TOP - MAP_H + 0.045, 0.22, 0.09]);      // north, scale
  var mp = mapScreen(st, me[0], me[2]); taken.push([mp.x, mp.y, 0.06, 0.06]);
  L.sort(function (a, b) { return (b.key === st.sel) - (a.key === st.sel); });
  for (i = 0; i < L.length; i++) {
    var g = L[i], p = mapScreen(st, g.pos[0], g.pos[2]), sel = g.key === st.sel, em = snsEm(g.name), size = Math.min(0.048, 0.56 / em), w = em * size + 0.024, h = size + 0.018, spot = null;
    if (!p.in && !sel || ui.meshesLeft() < 12 || n >= PHONE_CONFIG.MAP_NAMES * 2) continue;
    if (!p.in) { p.x = Math.max(-MAP_W / 2 + 0.02, Math.min(MAP_W / 2 - 0.02, p.x)); p.y = Math.max(MAP_TOP - MAP_H + 0.02, Math.min(MAP_TOP - 0.02, p.y)); }      // far away: at the edge, in its direction
    var dot = p.in ? 0.034 : 0.026, d = dot / 2 + h / 2 + 0.004, side = dot / 2 + w / 2 + 0.004, tries = [[0, d], [0, -d], [side, 0], [-side, 0], [w / 2 - 0.02, d], [0.02 - w / 2, d], [w / 2 - 0.02, -d], [0.02 - w / 2, -d], [0, d + 0.02], [0, -d - 0.02]];      // the last two: where you stand
    ui.part(p.x, p.y, dot, dot, sel ? "#ffffff" : g.color, 0.016, 0.008, sel ? "#ffffff" : g.color, g.name, "m:" + g.key);
    n++;
    for (k = 0; k < tries.length && !spot && taken.length < PHONE_CONFIG.MAP_NAMES + 3; k++) if (free(p.x + tries[k][0], p.y + tries[k][1], w, h)) spot = tries[k];
    if (!spot) continue;
    taken.push([p.x + spot[0], p.y + spot[1], w, h], [p.x, p.y, dot, dot]);
    var c = pDeep(g.color);
    ui.part(p.x + spot[0], p.y + spot[1], w, h, c, 0.014, 0.008, c, g.name + " " + mapFar(pid, me, g.pos), "m:" + g.key);
    ui.line(p.x + spot[0], p.y + spot[1], size, g.name, "#ffffff", "center", em);
  }
}
function mapDrawOthers(ui, me) {                     // other players: orange, with their names while there is room
  var ids = onlineIds(), n = 0, st = ui.state;
  st.others = [];
  for (var i = 0; i < ids.length && n < 3 && ui.meshesLeft() > 14; i++) {
    if (ids[i] === ui.pid) continue;
    var q = camPos(ids[i]), p = q && mapScreen(st, q[0], q[2]), nm = pname(ids[i]);
    if (!p || !p.in) continue;
    st.others.push({ pid: ids[i], mesh: ui.part(p.x, p.y, 0.03, 0.03, "#ff9a30", 0.018, 0.008, "#ff9a30", nm) });
    n++;
  }
}
function mapScaleText(st) {                          // [blocks, length on the screen]
  for (var i = 0, L = [5, 10, 20, 50, 100, 200, 500, 1000], b = MAP_ZOOMS[st.zoom], best = 5; i < L.length; i++) if (L[i] / b * MAP_S <= 0.19) best = L[i];
  return [best, best / b * MAP_S];
}
function mapDrawMe(ui, me) {
  var st = ui.state, p = mapScreen(st, me[0], me[2]), f = mapFacing(ui.pid);
  st.meIds = null;
  if (!p.in) return;
  st.meIds = [ui.part(p.x, p.y, 0.052, 0.052, "#ffffff", 0.02, 0.008, "#ffffff", ui.t("You", "自分")), ui.part(p.x, p.y, 0.036, 0.036, "#1a73ff", 0.024, 0.008, "#1a73ff"), ui.part(p.x + f[0] * 0.042, p.y + f[1] * 0.042, 0.022, 0.022, "#1a73ff", 0.022, 0.008, "#1a73ff")];
  st.meAt = [p.x, p.y, f[0], f[1]].map(function (v) { return Math.round(v * 200); }).join();
}
function mapCoarse(pid) { return !photoTilesOn(pid) && !LETTERS_REFUSED && !!PHONE_CONFIG.PHOTO_TILES; }      // boxes only: the pieces of real blocks are off, or nobody knows where they go
function mapDrawPic(ui, keep) {
  var st = ui.state, ph = PHONES[ui.pid];
  camPart(ui, "pic", function () {
    var room = ph.max < 60 ? ph.max - phoneBoxes(ph) - keep : phoneRoomFor(ph, keep) - 1;      // the world is nearly full of meshes: names count too
    if (st.most === undefined) st.most = Math.max(1, Math.min(PHONE_CONFIG.MAP_BOXES, room));
    drawPhoto(ui, st.pic || mapPicture(st), 0, MAP_CY, MAP_W, { max: Math.max(1, Math.min(st.most, room)), tiles: ph, pieces: PHONE_CONFIG.MAP_PIECES, near: 26, keep: lettersOn(ui.pid) ? 50 : 0 });
  });
  st.pic = null; st.picAt = Date.now(); st.picVer = MAPM_VER;
}
// The picture in 4 steps (what is missing, the ground, colors, drawing). When a step took long, the next one waits for the next tick: no tick gets heavy
function mapWork(ui, meY, keep, t0) {
  for (var st = ui.state; st.work; ) {
    if (st.work === 1) st.scan = mapScanList(st);
    else if (st.work === 2) { if (st.scan.length) mapScanStep(st, meY, t0); }
    else if (st.work === 3) st.pic = mapPicture(st);
    else mapDrawPic(ui, keep);
    st.work = (st.work + 1) % 5;
    if (Date.now() - t0 > 8 || camNearLimit()) return;
  }
}
// Place under the picture: the chosen one, or the nearest
function mapChipText(pid, st, me) {
  if (st.pick) return { name: tl(pid, "Chosen spot", "選んだ場所"), far: mapFar(pid, me, st.pick), color: "#ffd83a" };
  var g = st.sel && mapTarget(pid, st.sel) || mapByDist(pid, me)[0];
  if (!g) return { name: tl(pid, "No marks yet", "目印はまだありません"), far: tl(pid, "Press ADD MARK", "「目印を置く」で作れます"), color: "#5a6270" };
  return { name: g.name, far: (g.key === st.sel ? "" : tl(pid, "nearest  ", "一番近い  ")) + mapFar(pid, me, g.pos), color: g.color, key: g.key };
}
function mapRow(ui, y, h, name, far, color, id, prompt) {      // name (big) and distance, with a colored edge. The whole row is a button
  var em = snsEm(name), size = Math.min(0.052, 0.5 / em);
  var b = ui.button(0, y, MAP_W, h, "#1b2230", prompt, id, null);
  ui.part(-MAP_W / 2 + 0.013, y, 0.026, h, color, 0.014, 0.008, color, null, id);
  ui.line(-MAP_W / 2 + 0.045, y + h * 0.21, size, name, "#ffffff", "left", em);
  ui.line(-MAP_W / 2 + 0.045, y - h * 0.24, 0.042, far, "#a9d4ff", "left");
  ui.line(MAP_W / 2 - 0.035, y, 0.055, ">", "#ffffff", "center");
  promptShort(PHONES[ui.pid], PMESH[b]);
}
function mapDrawChip(ui, me) {
  var st = ui.state, q = mapChipText(ui.pid, st, me);
  st.chip = q.name + "|" + q.far; st.chipAt = Date.now();
  camPart(ui, "chip", function () { mapRow(ui, -0.304, 0.112, q.name, q.far, q.color, "chip", q.name); });
}

registerApp({
  id: "map", name: "Map", jp: "マップ", iconColor: "#2f9a58", icon: [0, 0.08, 0.34, 0.34, "#ff3838"], defaultInstalled: false, price: PHONE_CONFIG.MAP_PRICE, realText: true,
  description: "Map of the ground with your own named marks and warp.", descJp: "上から見た地図。自分で名前を付けた目印とワープ。",
  onLeave: function (ph) { var st = ph.appState.map; mapStop(ph.pid); if (st && st.view === "name") { st.view = null; st.fresh = false; } },
  render: function (pid, ui) {
    var st = ui.state, me = mapMe(pid);
    st.g = {}; st.most = undefined; st.scan = st.pic = null; st.work = 0;
    if (st.zoom === undefined) { st.zoom = PD(pid).mapZoom === undefined ? 1 : PD(pid).mapZoom; }
    if (st.sel && !mapTarget(pid, st.sel)) st.sel = null;
    if (st.view !== "name") mapStop(pid);
    if (st.view === "name" && st.edit && mapPins(pid).indexOf(st.edit) >= 0) this.drawName(pid, ui);
    else if (st.view === "list") this.drawList(pid, ui, me);
    else if (st.view === "mark" && st.sel) this.drawMark(pid, ui, me);
    else { st.view = null; this.drawMap(pid, ui, me); }
    this.hudLines(pid, ui);
  },
  drawMap: function (pid, ui, me) {
    var t0 = Date.now(), st = ui.state, t = ui.t, c = st.pick ? [st.pick[0], st.pick[2]] : st.focus || [me[0], me[2]], sc, z = MAP_ZOOMS.length - 1, ph = PHONES[pid];
    mapCenter(st, c[0], c[1]);
    mapDrawChip(ui, me);
    mapBtn(ui, -0.236, -0.42, 0.148, 0.094, st.zoom < z ? PCOL.GREY : "#23252b", "OUT", "縮小", t("[ZOOM OUT] See more", "[縮小] もっと広く見る"), "out");
    mapBtn(ui, -0.0787, -0.42, 0.148, 0.094, st.zoom ? PCOL.GREY : "#23252b", "IN", "拡大", t("[ZOOM IN] See it bigger", "[拡大] もっと大きく見る"), "in");
    mapBtn(ui, 0.0787, -0.42, 0.148, 0.094, st.pick || st.focus ? PCOL.BLUE : "#23252b", "ME", "現在地", t("[ME] Back to where I am", "[現在地] 自分の場所へ"), "me");
    mapBtn(ui, -0.1575, -0.522, 0.305, 0.094, "#c2255c", "ADD MARK", "目印を置く", st.pick ? t("[ADD MARK] At the cross", "[目印を置く] 十字の場所に") : t("[ADD MARK] Where I stand", "[目印を置く] 今いる場所に"), "add");
    mapBtn(ui, 0.236, -0.42, 0.148, 0.094, PCOL.PURPLE, "LIST", "一覧", t("[LIST] All places", "[一覧] 全部の場所"), "list");
    mapBtn(ui, 0.1575, -0.522, 0.305, 0.094, PCOL.BLUE, "SKY PHOTO", "航空写真", t("[SKY PHOTO] The real world from above, full screen", "[航空写真] 本物の景色を真上から、画面いっぱいに"), "sky");
    ui.zone(0, MAP_CY, MAP_W, MAP_H, "map");
    mapDrawMe(ui, me);
    if (st.pick) for (var i = 0, p = mapScreen(st, st.pick[0], st.pick[2]); i < 2; i++) ui.part(p.x, p.y, i ? 0.012 : 0.08, i ? 0.08 : 0.012, "#ffd83a", 0.022, 0.008, "#ffd83a");
    sc = mapScaleText(st);
    ui.line(-MAP_W / 2 + 0.02, MAP_TOP - MAP_H + 0.055, 0.044, sc[0] < 1000 ? sc[0] + "m" : sc[0] / 1000 + "km", "#ffffff", "left");
    ui.part(-MAP_W / 2 + 0.02 + sc[1] / 2, MAP_TOP - MAP_H + 0.02, sc[1], 0.012, "#ffffff", 0.018, 0.006, "#ffffff");
    ui.line(MAP_W / 2 - 0.04, MAP_TOP - 0.04, 0.05, t("N", "北"), "#ffffff", "center");
    if (ph.max >= 60) { mapDrawOthers(ui, me); mapDrawMarks(ui, me); } else st.others = [];
    st.work = 1;
    mapWork(ui, Math.floor(me[1]), ph.labelReq.length + 1, t0);
  },
  drawName: function (pid, ui) {
    var st = ui.state, t = ui.t, q = st.edit, name = mapPinName(pid, q), em = snsEm(name), k = mapKind(q)[2], i;
    if (!PENDING_CHAT[pid] || PENDING_CHAT[pid].mark !== q) mapAsk(pid, q);
    ui.line(0, 0.432, 0.046, t("Type the name in the chat", "チャットに名前を書いて送信"), "#ffe070");
    ui.block(0, 0.34, MAP_W, 0.105, pDeep(k), name, 0.018, null);
    ui.line(0, 0.34, Math.min(0.064, 0.58 / em), name, "#ffffff", "center", em);
    ui.line(0, 0.245, 0.044, t("or choose one:", "または下から選ぶ"), "#c8d2e0");
    for (i = 0; i < 8; i++) mapBtn(ui, i % 2 ? 0.158 : -0.158, 0.165 - (i >> 1) * 0.118, 0.304, 0.104, MAP_MARKS[i][2], MAP_MARKS[i][0], MAP_MARKS[i][1], "[" + t(MAP_MARKS[i][0], MAP_MARKS[i][1]) + "]", "kind:" + i);
    mapBtn(ui, 0, -0.335, MAP_W, 0.11, PCOL.GREEN, "OK", "この名前でOK", t("[OK] Keep this name", "[OK] この名前にする"), "ok");
    mapBtn(ui, 0, -0.475, MAP_W, 0.1, PCOL.GREY, st.fresh ? "CANCEL" : "BACK", st.fresh ? "置くのをやめる" : "もどる", st.fresh ? t("[CANCEL] No mark", "[やめる] 目印を置かない") : t("[BACK]", "[もどる]"), "undo");
  },
  drawList: function (pid, ui, me) {
    var st = ui.state, t = ui.t, L = mapByDist(pid, me), rows = mapCoarse(pid) ? 4 : 5, n = Math.max(1, Math.ceil(L.length / rows)), i;
    st.page = Math.max(0, Math.min(st.page || 0, n - 1));
    if (!L.length) { ui.line(0, 0.25, 0.05, t("No marks yet", "目印はまだありません"), "#ffffff"); }
    for (i = 0; i < rows && L[st.page * rows + i]; i++) { var g = L[st.page * rows + i]; mapRow(ui, 0.408 - i * 0.133, 0.122, g.name, mapFar(pid, me, g.pos), g.color, "m:" + g.key, g.name); }
    if (mapCoarse(pid)) mapBtn(ui, 0, -0.16, MAP_W, 0.1, PCOL.BLUE, "FINER MAP", "地図を細かくする", t("[FINER MAP] Choose once where ABC 123 can be read", "[地図を細かくする] ABC 123 が読める所を1回選ぶ"), "fine");
    if (n > 1) {
      mapBtn(ui, -0.21, -0.28, 0.2, 0.1, st.page ? PCOL.BLUE : "#23252b", "PREV", "前へ", t("[PREV]", "[前へ]"), "prev");
      ui.line(0, -0.28, 0.05, st.page + 1 + " / " + n, "#ffffff");
      mapBtn(ui, 0.21, -0.28, 0.2, 0.1, st.page < n - 1 ? PCOL.BLUE : "#23252b", "NEXT", "次へ", t("[NEXT]", "[次へ]"), "next");
    }
    mapBtn(ui, 0, -0.4, MAP_W, 0.1, "#c2255c", "ADD MARK", "今いる場所に目印", t("[ADD MARK] Where I stand", "[目印を置く] 今いる場所に"), "here");
    mapBtn(ui, 0, -0.515, MAP_W, 0.1, PCOL.GREY, "MAP", "地図にもどる", t("[BACK] Map", "[もどる] 地図"), "back");
  },
  drawMark: function (pid, ui, me) {
    var st = ui.state, t = ui.t, g = mapTarget(pid, st.sel), em = snsEm(g.name), p = g.pos;
    ui.block(0, 0.4, MAP_W, 0.12, pDeep(g.color), g.name, 0.018, null);
    ui.line(0, 0.4, Math.min(0.07, 0.58 / em), g.name, "#ffffff", "center", em);
    ui.line(0, 0.295, 0.056, mapFar(pid, me, p), "#a9d4ff");
    ui.line(0, 0.222, 0.046, "X " + Math.round(p[0]) + "  Y " + (p[1] === null || p[1] === undefined ? "?" : Math.round(p[1])) + "  Z " + Math.round(p[2]), "#ffffff");
    mapBtn(ui, 0, 0.115, MAP_W, 0.115, PCOL.PURPLE, "WARP", "ここへワープ", t("[WARP] ", "[ワープ] ") + g.name, "warp");
    mapBtn(ui, 0, -0.015, MAP_W, 0.115, PCOL.BLUE, "SHOW ON MAP", "地図で見る", t("[MAP] Show it", "[地図で見る]"), "show");
    if (g.pin) {
      mapBtn(ui, 0, -0.145, MAP_W, 0.115, PCOL.GREEN, "NEW NAME", "名前を変える", t("[NAME] Change it", "[名前を変える]"), "rename");
      mapBtn(ui, 0, -0.275, MAP_W, 0.115, PCOL.RED, st.del ? "REALLY DELETE?" : "DELETE", st.del ? "本当に消す?" : "消す", st.del ? t("[DELETE] Click again", "[消す] もう一度押すと消えます") : t("[DELETE] This mark", "[消す] この目印"), "del");
    }
    mapBtn(ui, 0, -0.475, MAP_W, 0.1, PCOL.GREY, "BACK", "もどる", t("[BACK]", "[もどる]"), "back");
  },
  // First line: also at the top of the phone. The others only with /phone_hud on
  hudLines: function (pid, ui) {
    var st = ui.state, t = ui.t, me = mapMe(pid), fd = mapFacing(pid), p = st.pick && !st.view ? st.pick : me, L;
    var head = "X " + Math.floor(p[0]) + "  Y " + (p[1] === null ? "?" : Math.floor(p[1])) + "  Z " + Math.floor(p[2]);
    if (st.view === "list") head = t("All places: ", "場所の一覧: ") + mapTargets(pid).length;
    else if (st.view === "name") head = t("Name of the mark", "目印の名前");
    else if (st.view === "mark") head = t("Place", "場所");
    else if (!st.pick) head += "  " + (isJP(pid) ? COMPASS_JP : COMPASS_EN)[compassIdx(fd[0], fd[1])];
    L = [head, t("Facing: ", "向き: ") + compassText(pid, fd[0], fd[1])];
    var N = mapByDist(pid, me);
    for (var i = 0; i < N.length && i < 8; i++) L.push(N[i].name + "  " + mapFar(pid, me, N[i].pos));
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, me = mapMe(pid), ph = PHONES[pid], q, h, g, b, x, z;
    var place = function (px, py, pz) { q = mapAdd(pid, px, py, pz); if (!q) return false; st.edit = q; st.fresh = true; st.view = "name"; if (st.pick) { st.focus = [px, pz]; st.pick = null; } return true; };
    if (btn !== "del") st.del = false;
    if (btn === "out" || btn === "in") {
      z = Math.max(0, Math.min(MAP_ZOOMS.length - 1, st.zoom + (btn === "out" ? 1 : -1)));
      if (z === st.zoom) return false;
      st.zoom = PD(pid).mapZoom = z;
      return true;
    }
    if (btn === "map") {                                             // a point of the picture
      g = phoneGaze(pid); h = g && phoneLocalHit(ph, g.o, g.dir, Z_UI); b = MAP_ZOOMS[st.zoom];
      if (!h || st.view) return false;
      x = Math.floor((h[0] + MAP_W / 2) / MAP_S) + st.ox; z = Math.floor((h[1] - MAP_TOP + MAP_H) / MAP_S) + st.oz;
      q = mapLook(b, x, z);
      st.pick = [Math.floor((x + 0.5) * b), q ? Math.round(q[3]) + (b > MAP_LIVE || q === MAPM[0][mapKey(Math.floor((x + 0.5) * b / 16), Math.floor((z + 0.5) * b / 16))] ? 6 : 1) : null, Math.floor((z + 0.5) * b)];
      return true;
    }
    if (btn === "me") { st.pick = null; st.focus = null; st.sel = null; return true; }
    if (btn === "add") return st.pick ? place(st.pick[0], st.pick[1], st.pick[2]) : place(me[0], me[1], me[2]);
    if (btn === "here") { st.pick = st.focus = null; return place(me[0], me[1], me[2]); }
    if (btn === "chip") {
      if (st.pick) return this.onClick(pid, "add", ui);
      g = mapChipText(pid, st, me);
      if (!g.key) { st.view = "list"; return true; }
      st.sel = g.key; st.view = "mark"; return true;
    }
    if (btn.slice(0, 2) === "m:") { st.sel = btn.slice(2); st.from = st.view; st.view = "mark"; st.pick = null; return true; }
    if (btn === "sky") {
      q = st.pick || st.focus && [st.focus[0], me[1], st.focus[1]];
      openSky(pid, q && mapDist(me, q) <= PHONE_CONFIG.MAP_SKY_FAR ? q : null);
      return false;
    }
    if (btn === "list") { st.view = "list"; st.page = 0; return true; }
    if (btn === "fine") {
      PD(pid).tiles = true; dbSetP(pid, PHONE_CONFIG.DB_TILES, "on"); st.view = null;
      if (letterMode(pid)) return true;
      ph.appState.settings = { view: "letters", fine: true };
      ui.toast(ui.t("Click the ABC 123 that looks right. It shows where the game puts small blocks.", "ABC 123 がきれいに読める所を押してください。小さなブロックを置く位置が分かって、地図が細かくなります。"), "#ffd060");
      ui.open("settings");
      return false;
    }
    if (btn === "prev") { st.page--; return true; }
    if (btn === "next") { st.page++; return true; }
    if (btn === "back") { st.view = st.view === "mark" && st.from === "list" ? "list" : null; st.from = null; return true; }
    if (st.view === "name" && st.edit) {
      q = st.edit;
      if (btn.slice(0, 5) === "kind:") { h = MAP_MARKS[Number(btn.slice(5))]; if (!h) return false; mapRename(pid, q, mapFreeName(pid, q, ui.t(h[0], h[1])), Number(btn.slice(5))); }
      else if (btn === "undo" && st.fresh) { mapPins(pid).splice(mapPins(pid).indexOf(q), 1); mapSavePins(pid); st.view = null; st.fresh = false; return true; }
      else if (btn === "ok" && !q[3]) mapRename(pid, q, mapPinName(pid, q));
      else if (btn !== "ok" && btn !== "undo") return false;
      st.sel = "p" + mapPins(pid).indexOf(q); st.view = st.fresh ? null : "mark"; st.fresh = false;
      return true;
    }
    g = st.sel && mapTarget(pid, st.sel);
    if (!g) return false;
    if (btn === "warp") { mapWarp(pid, g); return false; }
    if (btn === "show") { st.view = null; st.from = null; st.pick = null; st.focus = [g.pos[0], g.pos[2]]; return true; }
    if (btn === "rename" && g.pin) { st.edit = g.pin; st.fresh = false; st.view = "name"; return true; }
    if (btn === "del" && g.pin) {
      if (!st.del) { st.del = true; return true; }
      mapPins(pid).splice(mapPins(pid).indexOf(g.pin), 1); mapSavePins(pid);
      st.del = false; st.sel = null; st.view = st.from === "list" ? "list" : null; st.from = null;
      ui.toast(ui.t("Deleted: ", "消しました: ") + g.name, "#ffe080");
      return true;
    }
    return false;
  },
  onFrame: function (pid, ui, now) {                                 // the picture comes in the first ticks; you move smoothly
    var st = ui.state, ph = PHONES[pid], me, p, f, key;
    if (st.view) return;
    if (st.work) { mapWork(ui, Math.floor(mapMe(pid)[1]), 0, Date.now()); return; }
    if (!st.scan) return;
    if (st.scan.length) {
      me = mapMe(pid);
      if (mapScanStep(st, Math.floor(me[1]), Date.now()) || now - st.picAt > 700) st.work = 3;
    }
    if (now - (st.moveAt || 0) < 100 || !st.meIds) return;
    st.moveAt = now;
    me = me || mapMe(pid); p = mapScreen(st, me[0], me[2]); f = mapFacing(pid); key = [p.x, p.y, f[0], f[1]].map(function (v) { return Math.round(v * 200); }).join();
    if (key === st.meAt || !p.in) return;
    st.meAt = key;
    ui.move(st.meIds[0], p.x, p.y); ui.move(st.meIds[1], p.x, p.y); ui.move(st.meIds[2], p.x + f[0] * 0.042, p.y + f[1] * 0.042);
  },
  onTick: function (pid, ui, now) {                                  // every 0.5 s
    var st = ui.state, me = mapMe(pid), q;
    this.hudLines(pid, ui);
    if (st.view || st.work || !st.scan) return;
    if (!st.pick && !st.focus && (Math.abs(me[0] - st.ctr[0]) > MAP_COLS * MAP_ZOOMS[st.zoom] / 4 || Math.abs(me[2] - st.ctr[1]) > MAP_ROWS * MAP_ZOOMS[st.zoom] / 4)) { ui.refresh(); return; }      // near the edge: the map moves on
    var here = onlineIds();
    for (var i = 0; i < st.others.length; i++) if (here.indexOf(st.others[i].pid) >= 0 && (q = camPos(st.others[i].pid)) && (q = mapScreen(st, q[0], q[2])).in) ui.move(st.others[i].mesh, q.x, q.y);
    q = mapChipText(pid, st, me);
    if (q.name + "|" + q.far !== st.chip && now - st.chipAt >= 1000) mapDrawChip(ui, me);
    if (!st.scan.length && st.known < 1 && MAPM_VER !== st.picVer && now - st.picAt > 3000) st.work = 3;
  }
});
