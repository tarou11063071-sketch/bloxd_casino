// ============================================================================
// 03_mesh_cards.js  -  Mesh helpers, machine base object, button registry,
//                      ray picking, 3D playing cards, decks, effects
// ============================================================================

// MESH[id] = { m, lx, ly, lz, w, h, d, wx, wy, wz, ww, wd, onPress, prompt }
var MESH = {};
var MESH_COUNT = 0;

function meshColor(hex) {
  if (!hex) return undefined;
  if (CONFIG.COLOR_FORMAT === "hex") return hex;
  var v = parseInt(hex.slice(1), 16);
  var r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  if (CONFIG.COLOR_FORMAT === "rgb255") return [r, g, b];
  return [r / 255, g / 255, b / 255];
}

// ---- Interaction prompt text (what is shown when a player looks at a button / presses E) ---
// The English text stays the key (MESH[id].prompt); the text shown in the game is Japanese
// with the English term in parentheses.  CONFIG.PROMPT_JP = false shows the English text.
var PROMPT_JP_EXACT = {
  "SPIN": "回す (SPIN)", "SPIN NOW": "今すぐ回す (SPIN)", "PULL LEVER (SPIN)": "レバーを引いて回す (SPIN)",
  "DEAL": "カードを配る (DEAL)", "HIT": "もう1枚引く (HIT)", "STAND": "このまま勝負 (STAND)", "DOUBLE": "ダブルダウン (DOUBLE)",
  "START": "ゲーム開始 (START)", "HIGH": "次は高い (HIGH)", "LOW": "次は低い (LOW)", "CASH OUT": "払い戻して終了 (CASH OUT)",
  "DRAW": "選んだカード以外を交換 (DRAW)", "Card": "カード"
};
var PROMPT_JP_SUIT = { Spades: "スペード", Hearts: "ハート", Diamonds: "ダイヤ", Clubs: "クラブ" };
function promptJp(p) {
  if (!p || CONFIG.PROMPT_JP === false) return p;
  var r = PROMPT_JP_EXACT[p];
  if (r) return r;
  var x;
  if ((x = /^BET (\d+)$/.exec(p))) return "ベット額を " + x[1] + " にする (BET " + x[1] + ")";
  if ((x = /^BET GREEN 0 \(pays 35:1\)$/.exec(p))) return "緑の 0 に賭ける (配当 35:1) (BET GREEN)";
  if ((x = /^BET (RED|BLACK|ODD|EVEN) \(1:1\)$/.exec(p)))
    return { RED: "赤", BLACK: "黒", ODD: "奇数", EVEN: "偶数" }[x[1]] + "に賭ける (配当 1:1) (BET " + x[1] + ")";
  if ((x = /^(COINS|CHIPS) -> (COINS|CHIPS)  (\+\d+|ALL)$/.exec(p)))
    return (x[1] === "COINS" ? "コインをチップに交換" : "チップをコインに交換") + " " + (x[3] === "ALL" ? "全部" : x[3]) + " (" + x[1] + " -> " + x[2] + ")";
  if ((x = /^(.+) of (Spades|Hearts|Diamonds|Clubs)(  \[ HOLD \])?$/.exec(p)))
    return PROMPT_JP_SUIT[x[2]] + "の " + x[1] + (x[3] ? "  [ キープ (HOLD) ]" : "");
  if ((x = /^CHAIR (\d+): /.exec(p))) return "席" + x[1] + "のいす: 座る / 立つ";
  if ((x = /^SEAT (\d+): FREE - click to SIT \/ (.*)$/.exec(p))) return x[2];
  if ((x = /^SEAT (\d+): (.*)  \(yours: click to leave \/ (.*)\)$/.exec(p))) return "席" + x[1] + ": " + x[2] + "  (" + x[3] + ")";
  if ((x = /^RECRUIT players \/ (.*)$/.exec(p))) return x[1];
  return p;
}

// Low level create. Returns mesh id or null.
// Optional decoration (e.g. the numbers on the roulette) is removed when meshes run short.
var DECOR_BUILDING = false;
function shedDecor() {
  var any = false;
  for (var id in ACTIVE_MACHINES) {
    var am = ACTIVE_MACHINES[id];
    if (am.shed && !am.sleeping && am.numIds && am.numIds.length) { am.shed(); any = true; }
  }
  return any;
}
function createBoxMesh(w, h, d, color, emissive, prompt) {
  if (MESH_COUNT >= CONFIG.MESH_HARD_LIMIT && (DECOR_BUILDING || !shedDecor())) return null;
  if (MESH_COUNT >= CONFIG.MESH_HARD_LIMIT) return null;
  var sc = CONFIG.MESH_SIZE_SCALE || 1;
  var opts = {
    width: w * sc, height: h * sc, depth: d * sc,
    diffuseColor: meshColor(color),
    emissiveColor: meshColor(emissive || shade(color || "#000000", CONFIG.MESH_SELF_LIGHT)),
    hideDist: CONFIG.MESH_HIDE_DIST
  };
  if (prompt) { opts.interactable = true; opts.interactionPrompt = prompt; }
  var id = safeCall(function () { return api.attemptCreateMeshEntity("Box", opts, ""); }, null);
  if (id === null || id === undefined) return null;
  MESH_COUNT++;
  safeCall(function () { api.setTargetedPlayerSettingForEveryone(id, "canAttack", false); }, null);
  if (prompt) {
    safeCall(function () { api.setTargetedPlayerSettingForEveryone(id, "interactable", true); }, null);
    safeCall(function () { api.setTargetedPlayerSettingForEveryone(id, "interactionPrompt", prompt); }, null);
  }
  return id;
}

function deleteBoxMesh(id) {
  if (id === null || id === undefined) return;
  if (MESH[id]) delete MESH[id];
  safeCall(function () { api.deleteMeshEntity(id); }, null);
  MESH_COUNT = Math.max(0, MESH_COUNT - 1);
}

// ---- Local frame ---------------------------------------------------------
// Local axes of a machine:  lx = right (as seen by a player standing in front)
//                           ly = up,   lz = toward the player (machine front)
// fx, fz = cardinal direction the machine FRONT faces (one of +-1 / 0).
function makeFrame(ox, oy, oz, fx, fz) {
  return { ox: ox, oy: oy, oz: oz, Fx: fx, Fz: fz, Rx: -fz, Rz: fx };
}
function frameToWorld(fr, lx, ly, lz) {
  return [fr.ox + lx * fr.Rx + lz * fr.Fx, fr.oy + ly, fr.oz + lx * fr.Rz + lz * fr.Fz];
}
function frameDims(fr, w, d) {   // -> [worldX size, worldZ size]
  return (Math.abs(fr.Fx) > 0.5) ? [d, w] : [w, d];
}

// ---- Static body parts as real blocks (saves meshes, gives a real hitbox) ----
function nearestBodyBlock(color) {
  var c = hexToRgb255(color), best = null, bd = 1e9, L = CONFIG.BODY_BLOCKS;
  for (var i = 0; i < L.length; i++) {
    var q = hexToRgb255(L[i][1]);
    var dd = (c[0] - q[0]) * (c[0] - q[0]) + (c[1] - q[1]) * (c[1] - q[1]) + (c[2] - q[2]) * (c[2] - q[2]);
    if (dd < bd) { bd = dd; best = L[i][0]; }
  }
  return best;
}
function hexToRgb255(h) {
  h = String(h).replace("#", "");
  return [parseInt(h.substr(0, 2), 16) || 0, parseInt(h.substr(2, 2), 16) || 0, parseInt(h.substr(4, 2), 16) || 0];
}
var BODY_BLOCK_BAD = {};          // names the game refused
// ---- Which machine owns a world block ---------------------------------------------
// The world code can be replaced while its blocks stay in the world. A machine that is put
// back (m.restored) takes over the blocks it left there itself: names = what it would place.
var CELL_OWNER = {};                                       // "x,y,z" -> machine id
var RESTORE_MODE = false;                                  // true while glue/persist.js puts a saved machine back
function ownCell(m, list, c) { CELL_OWNER[c.join(",")] = m.id; list.push(c); }
function freeCell(m, c) { var k = c.join(","); if (CELL_OWNER[k] === m.id) delete CELL_OWNER[k]; }
function isOwnOldBlock(m, c, cur, names) {
  var o = CELL_OWNER[c.join(",")];
  if (o) return o === m.id;
  return !!m.restored && names.indexOf(String(cur).split("|")[0]) >= 0;
}
function bodyAsBlocks(m, lx, ly, lz, w, h, d, color) {
  if (Math.min(w, h, d) < CONFIG.BODY_MIN_SIZE) return false;
  var name = nearestBodyBlock(color);
  if (!name || BODY_BLOCK_BAD[name]) return false;
  var fr = m.frame, c = frameToWorld(fr, lx, ly, lz), dims = frameDims(fr, w, d);
  var x0 = c[0] - dims[0] / 2, x1 = c[0] + dims[0] / 2, z0 = c[2] - dims[1] / 2, z1 = c[2] + dims[1] / 2;
  var y0 = c[1] - h / 2, y1 = c[1] + h / 2, cells = [];
  var ov = function (a, b0, b1) { return Math.min(a + 1, b1) - Math.max(a, b0); };    // overlap of cell a..a+1
  var k = CONFIG.BODY_CELL_FILL;
  for (var bx = Math.floor(x0); bx < x1; bx++)
    for (var bz = Math.floor(z0); bz < z1; bz++)
      for (var by = Math.floor(y0); by < y1; by++)
        if (ov(bx, x0, x1) >= k && ov(bz, z0, z1) >= k && ov(by, y0, y1) >= k) cells.push([bx, by, bz]);
  if (!cells.length) return false;
  m.blocks = m.blocks || [];
  for (var i = 0; i < cells.length; i++) {
    var p = cells[i];
    var cur = safeCall(function () { return api.getBlock(p[0], p[1], p[2]); }, "Air");
    if (cur && cur !== "Air" && cur !== 0) {                       // never replace the world
      if (isOwnOldBlock(m, p, cur, [name]) && !CELL_OWNER[p.join(",")]) ownCell(m, m.blocks, p);
      continue;
    }
    safeCall(function () { api.setBlock(p[0], p[1], p[2], name); }, null);
    var got = safeCall(function () { return api.getBlock(p[0], p[1], p[2]); }, null);
    if (got !== name && !(got && got !== "Air" && got !== 0)) { BODY_BLOCK_BAD[name] = true; return i > 0; }
    ownCell(m, m.blocks, p);
  }
  m.blocksSaved = (m.blocksSaved || 0) + 1;
  return true;
}

// ---- Machine base ----------------------------------------------------------
function Machine(type, id, frame) {
  this.type = type;
  this.id = id;
  this.frame = frame;
  this.meshes = {};          // key -> real mesh id
  this.queue = [];           // timed actions [{at, fn}]
  this.owner = null;         // pid using a single-player table
  this.lastAct = 0;
  this.betIdx = CONFIG.DEFAULT_BET_INDEX;
  this.dead = false;
}

Machine.prototype.box = function (lx, ly, lz, w, h, d, color, opts) {
  opts = opts || {};
  var fr = this.frame;
  if (this.building && !opts.onPress && !opts.mesh && CONFIG.BODY_AS_BLOCKS && bodyAsBlocks(this, lx, ly, lz, w, h, d, color)) return null;
  var dims = frameDims(fr, w, d);
  var id = createBoxMesh(dims[0], h, dims[1], color, opts.emissive, promptJp(opts.prompt));
  if (id === null) return null;
  this.meshes[id] = id;
  MESH[id] = { id: id, m: this, lx: lx, ly: ly, lz: lz, w: w, h: h, d: d, ww: dims[0], wd: dims[1],
               onPress: opts.onPress || null, prompt: opts.prompt || null };
  this.move(id, lx, ly, lz);
  return id;
};

Machine.prototype.button = function (lx, ly, lz, w, h, d, color, prompt, handler) {
  var self = this;
  return this.box(lx, ly, lz, w, h, d, color, {
    prompt: prompt,
    emissive: shade(color, 0.25),
    onPress: function (pid) { handler.call(self, pid); }
  });
};

Machine.prototype.move = function (id, lx, ly, lz) {
  var info = MESH[id];
  if (!info) return;
  info.lx = lx; info.ly = ly; info.lz = lz;
  var p = frameToWorld(this.frame, lx, ly, lz);
  info.wx = p[0]; info.wy = p[1]; info.wz = p[2];
  var y = (CONFIG.MESH_ANCHOR === "bottom") ? p[1] - info.h / 2 : p[1];
  safeCall(function () { api.setPosition(id, p[0], y, p[2]); }, null);
};

Machine.prototype.del = function (id) {
  if (id === null || id === undefined) return;
  if (this.meshes[id] !== undefined) delete this.meshes[id];
  deleteBoxMesh(id);
};

Machine.prototype.delList = function (arr) {
  if (!arr) return;
  for (var i = 0; i < arr.length; i++) this.del(arr[i]);
  arr.length = 0;
};

Machine.prototype.meshCount = function () {
  var n = 0;
  for (var k in this.meshes) n++;
  return n;
};

Machine.prototype.destroy = function () {
  this.dead = true;
  if (this.dealer) removeDealer(this);
  if (this.seats) tblAllStand(this);
  var b = this.blocks || [];
  for (var i = 0; i < b.length; i++) { var p = b[i]; safeCall(function () { api.setBlock(p[0], p[1], p[2], "Air"); }, null); freeCell(this, p); }
  this.blocks = [];
  for (var k in this.meshes) deleteBoxMesh(this.meshes[k]);
  this.meshes = {};
  this.queue = [];
  if (this.onDestroy) safeCall(this.onDestroy.bind(this), null);
};

// Timed action queue
Machine.prototype.after = function (ms, fn) {
  var at = Date.now() + ms;
  var q = this.queue, i = q.length;
  while (i > 0 && q[i - 1].at > at) i--;
  q.splice(i, 0, { at: at, fn: fn });
};
Machine.prototype.busy = function () { return this.queue.length > 0; };
Machine.prototype.runQueue = function (now) {
  var guard = 0;
  while (this.queue.length && this.queue[0].at <= now && guard < 20) {
    var a = this.queue.shift();
    var self = this;
    safeCall(function () { a.fn.call(self); }, null);
    guard++;
    if (this.dead) return;
  }
};

// Single-player table lock. Returns true if pid may act.
Machine.prototype.claim = function (pid) {
  if (this.owner !== null && this.owner !== pid) {
    msgT(pid, C_LOSE, "busy", playerName(this.owner));
    return false;
  }
  this.owner = pid;
  this.lastAct = Date.now();
  return true;
};
Machine.prototype.release = function () { this.owner = null; };

Machine.prototype.bet = function () { return CONFIG.BET_STEPS[this.betIdx]; };

// ---- Color helpers -------------------------------------------------------
function shade(hex, f) {
  var v = parseInt(hex.slice(1), 16);
  var r = Math.floor(((v >> 16) & 255) * f), g = Math.floor(((v >> 8) & 255) * f), b = Math.floor((v & 255) * f);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// ---- Bet buttons (10 / 50 / 100 / 500) with a moving selector lamp --------
// onSelect(pid, idx) is called on click; machine.betSelector is moved.
function addBetButtons(m, x0, y, z, spacing, onSelect) {
  m.betBtnPos = [];
  for (var i = 0; i < CONFIG.BET_STEPS.length; i++) {
    (function (idx) {
      var x = x0 + idx * spacing;
      m.betBtnPos.push(x);
      m.button(x, y, z, 0.24, 0.07, 0.24, BET_COLORS[idx], "BET " + CONFIG.BET_STEPS[idx], function (pid) {
        onSelect(pid, idx);
        m.moveBetSelector(idx);
      });
    })(i);
  }
  m.betSelY = y + 0.09; m.betSelZ = z;
  m.betSelector = m.box(m.betBtnPos[m.betIdx], m.betSelY, z, 0.12, 0.05, 0.12, COL.LAMP_ON, { emissive: COL.LAMP_ON });
  m.moveBetSelector = function (idx) {
    if (m.betSelector !== null) m.move(m.betSelector, m.betBtnPos[idx], m.betSelY, m.betSelZ);
  };
}

// Default single-table bet selection (owner lock respected while a round runs)
function simpleBetSelect(m) {
  return function (pid, idx) {
    if (m.roundActive && m.owner !== pid) { msgT(pid, C_LOSE, "busy", playerName(m.owner)); return; }
    if (m.roundActive) { msgT(pid, C_LOSE, "wait"); return; }
    m.betIdx = idx;
    msgT(pid, C_INFO, "betSet", CONFIG.BET_STEPS[idx]);
    touchMachineHud(m);
  };
}

// ============================================================================
// Interaction: cooldown + entity id or ray-pick fallback
// ============================================================================
function pressMesh(pid, id) {
  var info = MESH[id];
  if (!info || !info.onPress || info.m.dead) return false;
  var d = P(pid);
  var now = Date.now();
  if (now - d.lastClick < CONFIG.CLICK_COOLDOWN_MS) return true;   // swallow silently
  d.lastClick = now;
  if (d.activeMachine !== info.m.id) { d.activeMachine = info.m.id; }
  d.hudDirty = true;
  safeCall(function () { info.onPress(pid); }, null);
  return true;
}

// Ray vs AABB (slab method). Returns distance or -1.
function rayBox(o, dir, c, hx, hy, hz) {
  var tmin = -1e9, tmax = 1e9;
  var mins = [c[0] - hx, c[1] - hy, c[2] - hz], maxs = [c[0] + hx, c[1] + hy, c[2] + hz];
  for (var a = 0; a < 3; a++) {
    if (Math.abs(dir[a]) < 1e-9) {
      if (o[a] < mins[a] || o[a] > maxs[a]) return -1;
    } else {
      var t1 = (mins[a] - o[a]) / dir[a], t2 = (maxs[a] - o[a]) / dir[a];
      if (t1 > t2) { var t = t1; t1 = t2; t2 = t; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return -1;
    }
  }
  if (tmax < 0) return -1;
  return tmin < 0 ? 0 : tmin;
}

function playerRay(pid) {
  var info = safeCall(function () { return api.getPlayerFacingInfo(pid); }, null);
  var dir = info && info.dir;
  var o = info && info.camPos;
  if (!o) {
    var p = safeCall(function () { return api.getPosition(pid); }, null);
    if (!p) return null;
    o = [p[0], p[1] + CONFIG.EYE_HEIGHT, p[2]];
  }
  if (!dir) return null;
  var L = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2]) || 1;
  return { o: o, dir: [dir[0] / L, dir[1] / L, dir[2] / L] };
}

function pickButton(pid) {
  var r = playerRay(pid);
  if (!r) return null;
  var best = null, bestT = CONFIG.RAY_MAX_DIST;
  for (var id in MESH) {
    var m = MESH[id];
    if (!m.onPress || m.wx === undefined) continue;
    // quick distance reject
    var dx = m.wx - r.o[0], dy = m.wy - r.o[1], dz = m.wz - r.o[2];
    if (dx * dx + dy * dy + dz * dz > (CONFIG.RAY_MAX_DIST + 2) * (CONFIG.RAY_MAX_DIST + 2)) continue;
    // slightly inflated box makes thin buttons easier to hit
    var t = rayBox(r.o, r.dir, [m.wx, m.wy, m.wz], m.ww / 2 + 0.03, m.h / 2 + 0.03, m.wd / 2 + 0.03);
    if (t >= 0 && t < bestT) { bestT = t; best = id; }
  }
  return best === null ? null : MESH[best].id;
}

// Entry for every click callback. targetId may be undefined.
function handleInteract(pid, targetId) {
  if (targetId !== undefined && targetId !== null && MESH[targetId] && MESH[targetId].onPress) {
    return pressMesh(pid, targetId);
  }
  var id = pickButton(pid);
  if (id === null) return false;
  return pressMesh(pid, id);
}

// ============================================================================
// Effects
// ============================================================================
function fxBurst(m, lx, ly, lz, hex, count) {
  var p = frameToWorld(m.frame, lx, ly, lz);
  var v = parseInt((hex || "#ffd040").slice(1), 16);
  var c = [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255, 1];
  safeCall(function () {
    api.playParticleEffect({
      dir1: [-1, 1, -1], dir2: [1, 2, 1],
      pos1: [p[0] - 0.6, p[1], p[2] - 0.6], pos2: [p[0] + 0.6, p[1] + 0.6, p[2] + 0.6],
      texture: "glint",
      minLifeTime: 0.4, maxLifeTime: 1.2,
      minEmitPower: 2, maxEmitPower: 5,
      minSize: 0.15, maxSize: 0.4,
      manualEmitCount: count || 40,
      gravity: [0, -6, 0],
      colorGradients: [{ timeFraction: 0, minColor: c, maxColor: [1, 1, 1, 1] }],
      velocityGradients: [{ timeFraction: 0, factor: 1, factor2: 1 }],
      blendMode: 1
    });
  }, null);
}

// kind -> api.playSound name. Wrong names play nothing: test with /casino_sound test <name>.
var SFX_NAMES = {
  coin: "coin", click: "click", win: "levelup", lose: "hit", spin: "click",
  lever: "click",     // slot lever (low)
  tick: "click",      // reels / wheel running
  stop: "click",      // a reel or the ball stops
  card: "click",      // card dealt / turned
  chip: "coin",       // chip put on the table
  beep: "click",      // roulette countdown
  drop: "hit"         // ball drops into the pocket
};
var SFX_QUEUE = [];
function playSfx(pid, kind, vol, rate) {
  if (!CONFIG.SFX) return;
  var name = SFX_NAMES[kind] || kind, v = Math.max(0, Math.min(2, (vol === undefined ? 0.6 : vol) * CONFIG.SFX_VOLUME));
  if (v <= 0) return;
  safeCall(function () { api.playSound(pid, name, v, rate || 1); }, null);
}
// private sound for one player, optionally later (ms)
function sfxTo(pid, kind, vol, rate, delay) {
  if (!CONFIG.SFX || pid === null || pid === undefined) return;
  if (delay > 0) SFX_QUEUE.push({ at: Date.now() + delay, pid: pid, kind: kind, vol: vol, rate: rate });
  else playSfx(pid, kind, vol, rate);
}
// sound at a place: every player within SFX_DIST hears it, quieter the farther away
function sfxAt(pos, kind, vol, rate, delay) {
  if (!CONFIG.SFX || !pos) return;
  if (delay > 0) { SFX_QUEUE.push({ at: Date.now() + delay, pos: pos, kind: kind, vol: vol, rate: rate }); return; }
  var ids = safeCall(function () { return api.getPlayerIds(); }, []) || [], D = CONFIG.SFX_DIST;
  for (var i = 0; i < ids.length; i++) {
    var pid = ids[i];
    var p = safeCall(function () { return api.getPosition(pid); }, null);
    if (!p) continue;
    var dx = p[0] - pos[0], dy = p[1] - pos[1], dz = p[2] - pos[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > D) continue;
    playSfx(pid, kind, (vol === undefined ? 0.6 : vol) * (1 - 0.7 * d / D), rate);
  }
}
function sfxTick(now) {
  if (!SFX_QUEUE.length) return;
  var keep = [];
  for (var i = 0; i < SFX_QUEUE.length; i++) {
    var e = SFX_QUEUE[i];
    if (e.at > now) { keep.push(e); continue; }
    if (e.pos) sfxAt(e.pos, e.kind, e.vol, e.rate); else playSfx(e.pid, e.kind, e.vol, e.rate);
  }
  SFX_QUEUE = keep;
}
// coins falling into the tray: n coin sounds with rising pitch
function sfxCoins(pid, n) {
  for (var i = 0; i < n; i++) sfxTo(pid, "coin", 0.6, 1 + 0.05 * i, 200 + i * 85);
}
// win fanfare for a place: rising notes
function sfxFanfare(pos, big) {
  var rates = big ? [1, 1.26, 1.5, 1.88, 1.5, 1.88, 2] : [1, 1.26, 1.5];
  for (var i = 0; i < rates.length; i++) sfxAt(pos, "win", big ? 0.9 : 0.7, rates[i], i * (big ? 170 : 150));
}

// ============================================================================
// Playing cards
//   card = { r: 1..13 (A=1, J=11, Q=12, K=13), s: 0..3 (S, H, D, C) }
//   Cards stand upright (vertical plane facing the player).
// ============================================================================
var CARD_W = 0.42, CARD_H = 0.6, CARD_D = 0.04;
var SUIT_CHAR = ["S", "H", "D", "C"];
var SUIT_NAME = ["Spades", "Hearts", "Diamonds", "Clubs"];

function rankLabel(r) {
  return r === 1 ? "A" : r === 11 ? "J" : r === 12 ? "Q" : r === 13 ? "K" : String(r);
}
function cardLabel(c) { return rankLabel(c.r) + SUIT_CHAR[c.s]; }
function cardLongLabel(c) { return rankLabel(c.r) + " of " + SUIT_NAME[c.s]; }

function suitColor(s) {
  if (CONFIG.FOUR_COLOR_DECK) return ["#151515", "#d01818", "#1a4ad0", "#108a30"][s];
  return (s === 1 || s === 2) ? "#d01818" : "#151515";
}

function newDeck(nDecks) {
  var d = [];
  for (var n = 0; n < (nDecks || 1); n++)
    for (var s = 0; s < 4; s++)
      for (var r = 1; r <= 13; r++) d.push({ r: r, s: s });
  for (var i = d.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = d[i]; d[i] = d[j]; d[j] = t;
  }
  return d;
}
function randomCard() {
  return { r: 1 + Math.floor(Math.random() * 13), s: Math.floor(Math.random() * 4) };
}

// ---- 7-segment glyph parts: [dx, dy, w, h] relative to digit center -------
var DG_W = 0.13, DG_H = 0.22, DG_T = 0.032;
var SEG = {
  a: [0, DG_H / 2, DG_W, DG_T], d: [0, -DG_H / 2, DG_W, DG_T], g: [0, 0, DG_W, DG_T],
  b: [DG_W / 2, DG_H / 4, DG_T, DG_H / 2], c: [DG_W / 2, -DG_H / 4, DG_T, DG_H / 2],
  e: [-DG_W / 2, -DG_H / 4, DG_T, DG_H / 2], f: [-DG_W / 2, DG_H / 4, DG_T, DG_H / 2]
};
var GLYPH = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd",
  "6": "afgedc", "7": "abc", "S": "afgcd", "H": "bcefg", "L": "fed", "o": "gcde", "8": "abcdefg", "9": "abcdfg", "A": "abcefg", "J": "bcde"
};
function glyphParts(ch) {
  var out = [], k;
  if (ch === "Q") {                      // q-shape + tail
    var q = "abcfg";
    for (k = 0; k < q.length; k++) out.push(SEG[q[k]]);
    out.push([DG_W / 2 + 0.02, -DG_H / 2 + 0.01, 0.05, DG_T]);
    return out;
  }
  if (ch === "K") {                      // left bar + arrow
    out.push([-DG_W / 2, 0, DG_T, DG_H]);
    out.push([0, 0, 0.05, 0.05]);
    out.push([DG_W / 2 - 0.01, DG_H / 2 - 0.025, 0.05, 0.05]);
    out.push([DG_W / 2 - 0.01, -DG_H / 2 + 0.025, 0.05, 0.05]);
    return out;
  }
  var g = GLYPH[ch] || "";
  for (k = 0; k < g.length; k++) out.push(SEG[g[k]]);
  return out;
}

// ---- Suit pip parts: [dx, dy, w, h] -----------------------------------------
var PIP = [
  [[0, 0.035, 0.06, 0.06], [0, -0.025, 0.14, 0.07]],                                    // Spade  (small top, wide bottom)
  [[0, 0.025, 0.14, 0.07], [0, -0.035, 0.06, 0.06]],                                    // Heart  (wide top, small bottom)
  [[0, 0, 0.05, 0.15], [0, 0, 0.12, 0.05]],                                             // Diamond (plus shape)
  [[0, 0.04, 0.065, 0.065], [-0.045, -0.02, 0.065, 0.065], [0.045, -0.02, 0.065, 0.065]] // Club (trefoil)
];

// Draw a card. (cx, cy) = card center, cz = front face plane (local coords).
// Returns { parts: [{id, dx, dy, dz}], cx, cy, cz, card, faceUp }
function drawCard(m, card, cx, cy, cz, faceUp, prompt, onPress) {
  var obj = { parts: [], cx: cx, cy: cy, cz: cz, card: card, faceUp: faceUp };
  function add(dx, dy, dz, w, h, d, color, opts) {
    var id = m.box(cx + dx, cy + dy, cz + dz, w, h, d, color, opts);
    if (id !== null) obj.parts.push({ id: id, dx: dx, dy: dy, dz: dz });
  }
  var bodyOpts = { emissive: faceUp ? "#303030" : "#000000" };
  if (onPress) {
    bodyOpts.prompt = prompt || (faceUp ? cardLongLabel(card) : "Card");
    bodyOpts.onPress = onPress;
  }
  add(0, 0, -CARD_D / 2, CARD_W, CARD_H, CARD_D, faceUp ? COL.CARD_FACE : COL.CARD_BACK, bodyOpts);
  if (!faceUp) {
    add(0, 0, 0.006, CARD_W - 0.1, CARD_H - 0.1, 0.012, COL.CARD_BACK2);
    return obj;
  }
  var col = suitColor(card.s);
  var label = rankLabel(card.r);
  var i, p, z = 0.008, dz = 0.016;
  if (label === "10") {
    var one = glyphParts("1"), zero = glyphParts("0");
    for (i = 0; i < one.length; i++) { p = one[i]; add(p[0] - 0.15, p[1] + 0.12, z, p[2], p[3], dz, col); }
    for (i = 0; i < zero.length; i++) { p = zero[i]; add(p[0] * 0.9 + 0.025, p[1] + 0.12, z, p[2], p[3], dz, col); }
  } else {
    var gp = glyphParts(label);
    for (i = 0; i < gp.length; i++) { p = gp[i]; add(p[0], p[1] + 0.12, z, p[2], p[3], dz, col); }
  }
  var pip = PIP[card.s];
  for (i = 0; i < pip.length; i++) { p = pip[i]; add(p[0], p[1] - 0.14, z, p[2], p[3], dz, col); }
  return obj;
}

function moveCard(m, obj, cx, cy, cz) {
  if (!obj) return;
  obj.cx = cx; obj.cy = cy; obj.cz = cz;
  for (var i = 0; i < obj.parts.length; i++) {
    var p = obj.parts[i];
    m.move(p.id, cx + p.dx, cy + p.dy, cz + p.dz);
  }
}

function eraseCard(m, obj) {
  if (!obj) return;
  for (var i = 0; i < obj.parts.length; i++) m.del(obj.parts[i].id);
  obj.parts = [];
}

function eraseCards(m, list) {
  if (!list) return;
  for (var i = 0; i < list.length; i++) eraseCard(m, list[i]);
  list.length = 0;
}

// ---- Decoration helpers ----------------------------------------------------
// Big 7-segment text on a vertical plane facing the player (front at z).
function drawGlyphs(m, text, cx, cy, z, scale, color, gap) {
  var n = text.length, step = (DG_W + (gap || 0.07)) * scale;
  for (var i = 0; i < n; i++) {
    var gp = glyphParts(text.charAt(i));
    var x0 = cx + (i - (n - 1) / 2) * step;
    for (var k = 0; k < gp.length; k++) {
      var p = gp[k];
      m.box(x0 + p[0] * scale, cy + p[1] * scale, z, p[2] * scale, p[3] * scale, 0.03, color, { emissive: color });
    }
  }
}
// Padded leather rail on the front / left / right edge of a table top
function tableRail(m, w, d, y, zc) {
  var c = "#2a140a";
  m.box(0, y, zc + d / 2, w + 0.16, 0.12, 0.16, c);
  m.box(-w / 2, y, zc, 0.16, 0.12, d, c);
  m.box(w / 2, y, zc, 0.16, 0.12, d, c);
}

// ---- Real blocks around a machine (stools, carpet, pillars): no meshes -------
// dx, dz = local block offsets (right / front), dy = blocks above the floor.
// Never replaces a block that is already there. Removed with the machine.
var FURN_BAD = {};
Machine.prototype.furn = function (dx, dy, dz, name) {
  if (!CONFIG.FURNITURE || FURN_BAD[name]) return false;
  var p = frameToWorld(this.frame, dx, dy, dz);
  var c = [Math.floor(p[0]), Math.floor(p[1] + 0.01), Math.floor(p[2])];
  var cur = safeCall(function () { return api.getBlock(c[0], c[1], c[2]); }, "Air");
  if (cur && cur !== "Air" && cur !== 0) {
    if (isOwnOldBlock(this, c, cur, [name]) && !CELL_OWNER[c.join(",")]) ownCell(this, this.blocks || (this.blocks = []), c);
    return false;
  }
  safeCall(function () { api.setBlock(c[0], c[1], c[2], name); }, null);
  var got = safeCall(function () { return api.getBlock(c[0], c[1], c[2]); }, null);
  if (got !== name && !(got && got !== "Air" && got !== 0)) { FURN_BAD[name] = true; return false; }
  ownCell(this, this.blocks || (this.blocks = []), c);
  return true;
};
Machine.prototype.furnRow = function (dx0, dx1, dy, dz, name) {
  for (var x = dx0; x <= dx1; x++) this.furn(x, dy, dz, name);
};

// Estimated meshes of one face-up card (used for budget checks)
var CARD_MESH_EST = 9;
