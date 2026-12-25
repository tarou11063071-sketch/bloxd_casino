// ============================================================================
// 03_outside.js  -  What the others see: this player holds a phone, or a laptop
// ----------------------------------------------------------------------------
// Two layers. 1. The screen (02_phone_os.js, 04_epc.js): private, only its owner sees it (canSee false for everybody, true for the owner).
//             2. The outside (here): canSee true for everybody, false for the owner (it would stand in front of the screen). No picture, no
//                text: only the body in the color of the frame, the back with 3 lenses (laptop: lid with a light sign, keys) and a dim light where the screen is.
// Phone 5 boxes (3 when many meshes are in use), laptop 5. Only there while somebody else is near enough to see it. OUTS[pid] works like a
// small phone for privateBox and pReposition. A desktop is a model in the world: pcLamp in 04_epc.js makes its monitor shine.
// ============================================================================
var OUTS = {}, OUT_AT = 0, OUT_NO = 0;
var OUT_FAR = 40, OUT_SIZE = 0.34;                           // seen from that far; size of the phone in the hand (the real one: 1)

function outKind(pid) { var ph = PHONES[pid]; return ph ? ph.pc === "d" ? null : ph.pc || "p" : CAM_VIEW[pid] || CAM_REAL[pid] ? "p" : null; }      // "p" phone, "l" laptop
function outEnd(pid) { if (OUTS[pid]) pDeleteList(OUTS[pid].chrome); delete OUTS[pid]; }
function outGive() { for (var k in OUTS) { outEnd(k); OUT_NO = Date.now() + 10000; return true; } return false; }      // no mesh left for a screen: that is more important
function outNear(pid) {
  var p = camPos(pid), L = onlineIds(), i, q;
  for (i = 0; p && i < L.length; i++) if (String(L[i]) !== String(pid) && (q = camPos(L[i])) && camFar(p, q) < OUT_FAR) return true;
  return false;
}
function publicMesh(pid, id) {
  psafe(function () { api.setTargetedPlayerSettingForEveryone(id, "canSee", true, true); api.setTargetedPlayerSettingForEveryone(id, "canAttack", false, true); }, null);
  pEnt(pid, id, "canSee", false);
}
function outBuild(O, k, few) {
  var d = PD(O.pid), fr = frameDef(d.frame), pc = PCD(O.pid), c = "#9aa0ac", light = pMix(d.theme, "#cfe0ff", 0.55), i;
  var box = function (x, y, z, w, h, dp, color, glow) { var id = privateBox(O, x, y, z, w, h, dp, color, null, null, glow || pShade(color, 0.45)); if (id !== null) O.chrome.push(id); };
  O.inChrome = true; O.metal = fr.metal; O.edge = fr.edge;
  if (k === "p") {
    box(0, 0, 0, PH_W, PH_H, 0.1, fr.metal, pShade(fr.metal, fr.glow * 0.8));                // frame and back
    box(0, 0, 0.052, PH_W - 0.06, PH_H - 0.06, 0.012, light, light);                         // the screen: only light
    if (few) box(0.17, 0.4, -0.055, 0.2, 0.42, 0.04, "#2c3444", "#39445a");
    else for (i = 0; i < 3; i++) box(i === 1 ? 0 : 0.2, 0.52 - i * 0.13, -0.06, 0.155, 0.155, 0.05, "#2c3444", "#39445a");      // 3 lenses, like a triangle
    return;
  }
  box(0, -0.2, 0, 0.66, 0.03, 0.44, c); box(0, -0.182, 0.02, 0.58, 0.01, 0.24, "#22242b", pc.ul[3] ? pShade(PC_RGB[pc.ul[3]], 0.45) : "#101116");      // body, keys
  box(0, 0.02, -0.215, 0.66, 0.42, 0.02, c); box(0, 0.025, -0.203, 0.61, 0.36, 0.006, PC_START, PC_START); box(0, 0.03, -0.227, 0.09, 0.09, 0.006, "#eef4ff", "#dfeaff");      // lid, screen: only light, sign
}
function outSync(pid, now) {
  var O = OUTS[pid], k = outKind(pid), few, key, pos, g, l, fx, fz, att, turn, d, F = PHONES[pid] && PHONES[pid].fix, q;
  if (!k) { if (O) outEnd(pid); return; }
  few = PMESH_COUNT > PHONE_CONFIG.TOTAL_MESH_LIMIT * 0.6; d = PD(pid); key = k + d.frame + d.theme + (k === "l" ? PCD(pid).ul[3] : "");
  if (O && O.key !== key) { outEnd(pid); O = null; }
  if (!O || now - O.at > 1000) {                             // once a second: is there somebody to see it?
    if (!outNear(pid) || PHONE_TURN_REFUSED) { outEnd(pid); return; }
    if (O) { O.at = now; if (O.n++ < 5) O.chrome.forEach(function (id) { pEnt(pid, id, "canSee", false); }); }      // a setting can get lost when many meshes are made at once
  }
  if (F && O && O.fix === F && O.at !== now) return;          // stands still
  pos = camPos(pid); g = phoneGaze(pid);
  if (!pos || !g) return;
  if (F) { pos = F; q = PHONES[pid].frame; g = { dir: [-q.Fx, 0, -q.Fz] }; }      // put down: it stands there for the others too
  if (!O) {
    if (now < OUT_NO || PMESH_COUNT > PHONE_CONFIG.TOTAL_MESH_LIMIT - 50) return;
    O = { pid: pid, key: key, at: now, n: 0, pub: true, frame: phoneFrame(0, 0, 0, 0, -1), free: phoneTurn(pid) === "360b" ? -1 : 1, yaw: 0, S: k === "p" ? OUT_SIZE : 1, max: 9, chrome: [], content: [], nBlocks: 0, nLabels: 0, hideDist: OUT_FAR };
  }
  l = Math.sqrt(g.dir[0] * g.dir[0] + g.dir[2] * g.dir[2]); fx = l > 0.05 ? g.dir[0] / l : -O.frame.Fx; fz = l > 0.05 ? g.dir[2] / l : -O.frame.Fz;
  O.fix = F; turn = !O.base || Math.abs(Math.sin((Math.atan2(-fx, -fz) - O.yaw) / 2)) > 0.05;
  att = !!O.base && phoneAttached(O);
  if (O.base && !turn && O.att === att && (att || camFar(pos, O.base) < 0.02)) return;      // the game carries it
  if (turn) phoneTurnTo(O, -fx, -fz);
  O.base = pos.slice(); O.att = phoneAttached(O); l = F ? 0 : k === "p" ? 0.46 : 0.62;
  O.frame.ox = pos[0] - O.frame.Fx * l; O.frame.oy = pos[1] + (k === "p" ? F ? 0.24 : 1.3 : F ? 0.22 : 1.12); O.frame.oz = pos[2] - O.frame.Fz * l;
  if (OUTS[pid]) pReposition(O); else { OUTS[pid] = O; outBuild(O, k, few); }
}
function outTick(now) {
  if (now - OUT_AT < 100 || PHONE_CROWD) return;
  OUT_AT = now;
  for (var k in PPD) if (PPD[k].pid) outSync(PPD[k].pid, now);
}
