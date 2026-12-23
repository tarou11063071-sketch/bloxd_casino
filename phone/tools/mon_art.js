// mon_art.txt -> src/04_dmon_art.js (the pictures of the 100 Blokemon).   node tools/mon_art.js
//   Every part becomes 6 letters: color (big letter = on both sides), x + 18, y, width, height, layer - numbers 0 - 35 as 0-9 a-z.
const fs = require("fs"), path = require("path"), N = (v, what) => { if (!(v >= 0 && v < 36 && v === Math.round(v))) throw new Error(what + ": " + v); return v.toString(36); };
const list = []; let most = 0, cur;
for (const l of fs.readFileSync(path.join(__dirname, "mon_art.txt"), "utf8").split("\n")) {
  if (l[0] === "#" || !l.trim()) continue;
  if (l[0] === "@") { const q = l.slice(1).trim().split(/\s+/); if (Number(q[0]) !== list.length + 1) throw new Error("number " + q[0]); list.push(cur = { pal: q.slice(1).map((c) => c.split("=")), s: "", n: 0 }); continue; }
  const put = (c, x, y, w, h, z) => {
    const two = c.length > 1, i = cur.pal.findIndex((p) => p[0] === c[0]), k = i >= 0 ? "abcdef"[i] : c[0];
    if (i < 0 && !/[kw]/.test(c[0])) throw new Error(list.length + ": color " + c);
    cur.s += (two ? k.toUpperCase() : k) + N(x + 18, "x") + N(y, "y") + N(w, "w") + N(h, "h") + N(z, "layer"); cur.n += two ? 2 : 1;
  };
  for (const part of l.split(",")) {
    const q = part.trim().split(/\s+/), v = q.slice(1).map(Number);
    if (q[0] === "eye") { const w = v[2] || 3, h = v[3] || 4; put("k*", v[0], v[1], w, h, 8); put("w", -v[0], v[1] + 1, w > 3 ? 2 : 1, 2, 9); put("w", v[0], v[1] + 1, w > 3 ? 2 : 1, 2, 9); }
    else if (q[0] === "wye") { put("w*", v[0], v[1], v[2], v[3], 8); put("k*", v[0], v[1], Math.max(2, v[2] - 3), v[3], 9); }
    else put(q[0], ...v);
  }
  most = Math.max(most, cur.n);
}
fs.writeFileSync(path.join(__dirname, "..", "src", "04_dmon_art.js"), "// Made by tools/mon_art.js from tools/mon_art.txt - change the pictures there.\n// colors, then the parts: color (big letter = on both sides), x + 18, y, width, height, layer\nvar BM_ART = [\n" +
  list.map((m) => '  "' + m.pal.map((p) => p[1].slice(1).toLowerCase()).join("") + "|" + m.s + '"').join(",\n") + "\n];\n");
console.log(list.length + " pictures, most boxes " + most, list.map((m, i) => (m.n > 18 ? i + 1 + ":" + m.n : "")).filter(Boolean).join(" "));
