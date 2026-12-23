// rpg_art.txt -> src/04_drpg_art.js: every picture as few rectangles as possible.
// Colors are painted one over the other (k first), so a rectangle may also cover pixels of later colors.
//   node tools/rpg_art.js
const fs = require("fs"), path = require("path"), ORDER = "kabcdewx", N = "0123456789abcdefghijklmnopqrstuvwxyz";
const art = {}, src = fs.readFileSync(path.join(__dirname, "rpg_art.txt"), "utf8"); let cur = null;
for (const l of src.split("\n")) { if (l[0] === "#" || !l.trim()) continue; if (l[0] === "@") cur = art[l.slice(1).trim()] = []; else cur.push(l.trim().replace(/p/g, "b")); }
function pack(rows, name) {                                   // -> "WH" + per color: letter + rectangles [from the middle, width, y, height]
  const W = Math.max(...rows.map((r) => r.length)), H = rows.length; let out = N[W] + N[H], n = 0;
  const at = rows.map((r) => { r = r.padEnd(W, "."); return [...r].reverse().map((c) => { const i = ORDER.indexOf(c); if (i < 0 && c !== ".") throw new Error(name + ": " + c); return i; }); });      // column 0 = middle
  for (let c = 0; c < ORDER.length; c++) {
    const need = at.map((r) => r.map((v) => v === c)); let left = need.flat().filter(Boolean).length, s = "";
    while (left > 0) {
      let best = null;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let maxW = W; for (let h = 1; y + h <= H; h++) { let w = 0; while (x + w < W && w < maxW && at[y + h - 1][x + w] >= c) w++; maxW = Math.min(maxW, w); if (!maxW) break; for (let ww = 1; ww <= maxW; ww++) { let k = 0; for (let a = 0; a < h; a++) for (let b = 0; b < ww; b++) if (need[y + a][x + b]) k++; const v = k / (x ? 2 : 1) * 2 + (x ? 0 : 0.5) * k; if (k && (!best || v > best[4] || v === best[4] && ww * h < best[1] * best[3])) best = [x, ww, y, h, v]; } } }
      for (let a = 0; a < best[3]; a++) for (let b = 0; b < best[1]; b++) if (need[best[2] + a][best[0] + b]) { need[best[2] + a][best[0] + b] = false; left--; }
      s += best.slice(0, 4).map((v) => N[v]).join(""); n += best[0] ? 2 : 1;
    }
    if (s) out += ORDER[c].toUpperCase() + s;
  }
  return [out, n];
}
let text = "// Made by tools/rpg_art.js from tools/rpg_art.txt - change the pictures there.\n// size (half width, height), then for every color its rectangles: from the middle, width, from the top, height\nvar RQ_ART = {\n", all = [];
for (const k in art) { const [s, n] = pack(art[k], k); all.push(k + " " + n); text += "  " + k + ': "' + s + '",\n'; }
fs.writeFileSync(path.join(__dirname, "..", "src", "04_drpg_art.js"), text.replace(/,\n$/, "\n") + "};\n");
console.log(text.length, all.join(", "));
