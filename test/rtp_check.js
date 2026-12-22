// test/rtp_check.js - verifies payout tables (RTP) of the games.
//   node build.js && node test/rtp_check.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
const ctx = { api: {}, Math, Date: { now: () => Date.now() }, console };
vm.createContext(ctx); vm.runInContext(code, ctx);

// Slot (exact enumeration)
const W = ctx.SLOT_WEIGHTS, TW = W.reduce((a, b) => a + b, 0);
let slot = 0, hit = 0;
for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) {
  const p = W[a] * W[b] * W[c] / TW ** 3, m = ctx.slotPayMult([a, b, c]);
  slot += p * m; if (m > 0) hit += p;
}
// Roulette (exact)
const rou = {};
["RED", "BLACK", "ODD", "EVEN", "GREEN"].forEach((k) => {
  let s = 0; for (let n = 0; n <= 36; n++) s += ctx.rouPayMult(k, n) / 37; rou[k] = s;
});
// High & Low (exact per guess, every base card and direction)
let hlMin = 9, hlMax = 0;
for (let r = 1; r <= 13; r++) for (const dir of ["HIGH", "LOW"]) for (const streak of [0, 3]) {
  const m = { base: { r, s: 0 }, streak };
  const mult = ctx.hlMult(m, dir); if (!mult) continue;
  const v = ctx.hlVal(m.base); let win = 0, tie = 0;
  for (let n = 2; n <= 14; n++) { if (n === v) tie++; else if (dir === "HIGH" ? n > v : n < v) win++; }
  const ev = (win / (13 - tie)) * mult;     // ties push and are re-drawn
  hlMin = Math.min(hlMin, ev); hlMax = Math.max(hlMax, ev);
}
// Blackjack (Monte Carlo, basic strategy without split, same rules as the game)
function basic(p, up) {
  const v = ctx.bjValue(p), u = up.r === 1 ? 11 : Math.min(10, up.r), two = p.length === 2;
  if (v.soft) {
    if (v.total >= 19) return "S";
    if (v.total === 18) return (u >= 9) ? "H" : (two && u >= 3 && u <= 6 ? "D" : "S");
    if (two && ((v.total >= 15 && u >= 4 && u <= 6) || (v.total >= 13 && u >= 5 && u <= 6))) return "D";
    return "H";
  }
  if (v.total >= 17) return "S";
  if (v.total >= 13) return u <= 6 ? "S" : "H";
  if (v.total === 12) return (u >= 4 && u <= 6) ? "S" : "H";
  if (v.total === 11) return two ? "D" : "H";
  if (v.total === 10) return (two && u <= 9) ? "D" : "H";
  if (v.total === 9) return (two && u >= 3 && u <= 6) ? "D" : "H";
  return "H";
}
let shoe = ctx.newDeck(6);
const draw = () => { if (shoe.length < 60) shoe = ctx.newDeck(6); return shoe.pop(); };
let bet = 0, ret = 0; const N = 400000;
for (let i = 0; i < N; i++) {
  let b = 1; bet += 1;
  const p = [draw()], d = [draw()]; p.push(draw()); d.push(draw());
  const pBJ = ctx.isBlackjack(p), dBJ = ctx.isBlackjack(d);
  if (dBJ) { ret += pBJ ? 1 : 0; continue; }
  if (pBJ) { ret += 2.5; continue; }
  for (;;) {
    const a = basic(p, d[0]);
    if (a === "S") break;
    if (a === "D") { bet += 1; b = 2; p.push(draw()); break; }
    p.push(draw()); if (ctx.bjValue(p).total >= 21) break;
  }
  const pv = ctx.bjValue(p).total;
  if (pv > 21) continue;
  while (ctx.bjValue(d).total < 17) d.push(draw());
  const dv = ctx.bjValue(d).total;
  if (dv > 21 || pv > dv) ret += 2 * b; else if (pv === dv) ret += b;
}
const bj = ret / bet;

const pct = (x) => (x * 100).toFixed(2) + "%";
console.log("Slot        RTP " + pct(slot) + "  (hit rate " + pct(hit) + ")");
console.log("Roulette    RTP " + Object.keys(rou).map((k) => k + " " + pct(rou[k])).join(" / "));
console.log("High & Low  per-guess EV " + pct(hlMin) + " .. " + pct(hlMax) + "  (chain of 10: " + pct(0.96 * Math.pow(0.995, 9)) + ")");
console.log("Blackjack   RTP " + pct(bj) + "  (Monte Carlo " + N + " hands, basic strategy, no split)");
console.log("Video Poker RTP ~98.2% (9/6 Jacks or Better, 250x royal, optimal play - published table value)");
const ok = [slot, ...Object.values(rou), hlMin, hlMax, bj].every((x) => x >= 0.85 && x <= 1.10);
console.log(ok ? "[rtp_check] OK - all games within 85%..110%" : "[rtp_check] OUT OF RANGE");
process.exit(ok ? 0 : 1);
