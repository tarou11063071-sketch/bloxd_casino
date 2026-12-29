// ============================================================================
// 13_econ_rtp.js  -  RTP: the code block in the square brings a player to a random place far outside the town. The last goal of the tutorial
//   The code block itself is empty: a click on it is handled here. If the game does not allow to put one, a block of gold does the same
//   A place counts only if there is dry ground, room to stand, not in the town and not on land that somebody owns
// ============================================================================
var RTP = { FROM: 250, SIZE: 50000, WAIT: 30000, TRIES: 16, LOAD_MS: 12000, MAX_Y: 50, HIGH: 170, LOW: -20 };      // at least so many blocks from the town; size of the square around the town (50000 = 25000 to each side); ms between two trips; places that are tried; ms until a place has to be loaded; MAX_Y: nobody gets higher than this; heights between which ground is looked for
var RTP_AT = [4, 2, 9], RTP_GO = {}, RTP_LAST = {}, RTP_T = 0, RTP_BAD = 0;      // RTP_GO: { player: { back, x, z, y, n, at } }
function rtpBlock(now) {                                     // puts the code block up, also in a town that stands, and again if it is gone
  if (now < RTP_T || !ecDone("base") || TW.j || ecNext() === "base") return;
  RTP_T = now + 5000;
  var x = TW.x + RTP_AT[0], y = TW.y + RTP_AT[1], z = TW.z + RTP_AT[2], b;
  if (apiTry("isBlockInLoadedChunk", x, y, z) === false) return;
  b = blockAt(x, y, z).split("|")[0]; if (/^unloaded$/i.test(b)) return;
  if (b === "Code Block" || RTP_BAD > 2 && b === "Block of Gold") return;
  twSet(x, y - 1, z, x, y - 1, z, "Block of Quartz"); twSet(x, y + 1, z, x, y + 1, z, "Glow Lamp");
  twSet(x, y, z, x, y, z, RTP_BAD > 2 ? "Block of Gold" : "Code Block");
  if (blockAt(x, y, z).split("|")[0] !== "Code Block") RTP_BAD++;
}
function rtpUse(pid) {
  var now = Date.now(), me = camPos(pid), left = Math.ceil((RTP.WAIT - (now - (RTP_LAST[pid] || 0))) / 1000);
  if (!me || RTP_GO[pid]) return;
  if (left > 0) { ecoSay(pid, "RTP again in " + left + " s.", "次のRTPまであと" + left + "秒です。", "#ff8080"); return; }
  if (PHONES[pid]) closePhone(pid, true);
  if (ECO_GO[pid] === "rtp") delete ECO_GO[pid];
  tuHide(pid); RTP_GO[pid] = { back: [me[0], me[1], me[2]], n: 0 };
  ecoSay(pid, "RTP: looking for a place ...", "RTP: 行き先を探しています…", "#80d8ff"); rtpNext(pid, RTP_GO[pid], now);
}
function rtpMax() { return TW.y + 1 > RTP.MAX_Y ? RTP.HIGH : RTP.MAX_Y; }      // a world whose town stands higher has no ground below it: no limit there
function rtpNext(pid, J, now) {                              // another random place, in the air until the ground is loaded
  var i, w = RTP.SIZE / 2;
  if (J.n++ >= RTP.TRIES) { rtpEnd(pid, J.back); ecoSay(pid, "No safe place was found. Please try again.", "安全な場所が見つかりませんでした。もう一度試してください。", "#ff8080"); return; }
  for (i = 0; i < 20; i++) {
    J.x = Math.floor(TW.x + (Math.random() * 2 - 1) * w); J.z = Math.floor(TW.z + (Math.random() * 2 - 1) * w);
    if (Math.max(Math.abs(J.x - TW.x), Math.abs(J.z - TW.z)) >= RTP.FROM && !tuOff(J.x, J.z)) break;
  }
  J.at = now; J.y = RTP.HIGH; rtpHold(pid, J);
}
function rtpHold(pid, J) { apiTry("setPosition", pid, J.x + 0.5, rtpMax(), J.z + 0.5); apiTry("setVelocity", pid, 0, 0, 0); }
function rtpEnd(pid, p) {
  delete RTP_GO[pid];
  if (typeof api.preventFallDamageNextGrounding === "function") apiTry("preventFallDamageNextGrounding", pid);
  apiTry("setPosition", pid, p[0], p[1], p[2]); apiTry("setVelocity", pid, 0, 0, 0);
}
function rtpStep(pid, J, now) {
  var n = 0, b, y, late = now - J.at > RTP.LOAD_MS;
  if (typeof api.isAlive === "function" && apiTry("isAlive", pid) === false) { delete RTP_GO[pid]; return; }      // comes back at the usual place
  rtpHold(pid, J);
  if (now - J.at < 400) return;
  if (apiTry("isBlockInLoadedChunk", J.x, TW.y, J.z) === false) { if (late) rtpNext(pid, J, now); return; }
  for (; J.y > RTP.LOW && n < 300 && !camNearLimit(); J.y--, n++) {
    b = blockAt(J.x, J.y, J.z).split("|")[0];
    if (/^unloaded$/i.test(b)) { if (late) rtpNext(pid, J, now); return; }
    if (/^(Air|)$/.test(b)) continue;
    y = J.y;
    if (y > RTP.HIGH - 4 || y + 1.1 > rtpMax() || /water|lava|ice|cactus|leaves|log|fire|magma|spike/i.test(b)) { rtpNext(pid, J, now); return; }
    if (TW_SOFT.test(b) && b !== "Grass Block") continue;    // grass and flowers
    rtpEnd(pid, [J.x + 0.5, y + 1.1, J.z + 0.5]); RTP_LAST[pid] = now; pSound(pid, "big");
    ecoSay(pid, "RTP: you are at x " + J.x + ", z " + J.z + ". Back to the town: app Town Life > PLACES > WARP TO THE TOWN.", "RTP: x " + J.x + "、z " + J.z + " に到着しました。町へ帰るときは、「くらし」アプリの「場所案内」で「町へワープ」を押します。", "#80ff90");
    ecoDid(pid, "rtp"); return;
  }
  if (J.y <= RTP.LOW) rtpNext(pid, J, now);                  // no ground at all
}
function rtpTick(now) { rtpBlock(now); for (var k in RTP_GO) rtpStep(k, RTP_GO[k], now); }
function rtpLeave(pid) { var J = RTP_GO[pid]; if (J) rtpEnd(pid, J.back); delete RTP_GO[pid]; delete RTP_LAST[pid]; }
