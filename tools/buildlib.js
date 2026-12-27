// tools/buildlib.js - shared build: concatenate, minify (terser), verify.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function listSrc(dir) {
  return fs.readdirSync(dir).filter((f) => /^\d+_.*\.js$/.test(f)).sort().map((f) => path.join(dir, f));
}

// Names of one letter that nobody else uses: Latin with accents, Greek, Cyrillic, Armenian, Canadian syllables, Yi, Chinese. The game counts characters; as bytes they are as long as two ASCII letters
function LETTERS() {
  const L = [];
  for (const [a, b] of [[0xc0, 0x588], [0x1403, 0x166d], [0xa000, 0xa48d], [0x4e00, 0x6800]]) for (let i = a; i < b; i++) { const c = String.fromCharCode(i); if (/^\p{ID_Start}$/u.test(c) && !/\p{Lm}/u.test(c) && c.normalize("NFKC") === c) L.push(c); }
  return L;
}

// The texts of the code in one packed text: deflate, 15 bits in every letter. This function stands at the start of the short file and makes the list of texts again.
// S = the packed text, W = the letters that are not ASCII: the 128 most used ones are one byte (128 ...), the others two (2 ... 8, then 0 - 255)
const UNPACK = String.raw`function UNPACK_(S, W) {
  var b = 0, n = 0, p = 0, o = [], T = "", X = [], z, i, j, k, d, l, e, H, A, B,
    F = function () { var c = S.charCodeAt(p++); b |= (c > 43000 ? c - 16448 : c > 19967 ? c - 13376 : c - 13312) << n; n += 15; },
    G = function (k) { if (n < k) F(); var r = b & (1 << k) - 1; b >>= k; n -= k; return r; },
    R = function (l) { var C = [], T = [], i, s; for (i = 1; i < 16; i++) { C[i] = 0; for (s = 0; s < l.length; s++) if (l[s] === i) { T.push(s); C[i]++; } } return [T, C]; },
    Y = function (t) { var T = t[0], C = t[1], k = 0, f = 0, q = 0, l = 1, c; if (n < 15) F(); for (;;) { k |= b & 1; b >>= 1; n--; c = C[l++]; if (k - c < f) return T[q + k - f]; q += c; f = f + c << 1; k <<= 1; } };
  do {
    z = G(1); G(2); d = G(5) + 257; e = G(5) + 1; k = G(4) + 4; l = [];
    for (i = 0; i < 19; i++) l[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = i < k ? G(3) : 0;
    H = R(l); l = [];
    while (l.length < d + e) { i = Y(H); if (i < 16) l.push(i); else { k = i < 17 ? G(2) + 3 : i < 18 ? G(3) + 3 : G(7) + 11; i = i < 17 ? l[l.length - 1] : 0; while (k--) l.push(i); } }
    A = R(l.slice(0, d)); B = R(l.slice(d));
    while ((i = Y(A)) !== 256) {
      if (i < 256) { o.push(i); continue; }
      i -= 257; e = (i >> 2) - 1; k = i < 8 ? i + 3 : i > 27 ? 258 : (4 + (i & 3) << e) + 3 + G(e);
      j = Y(B); e = (j >> 1) - 1; j = o.length - (j < 4 ? j + 1 : (2 + (j & 1) << e) + 1 + G(e));
      while (k--) o.push(o[j++]);
    }
  } while (!z);
  for (i = 0; i < o.length; i++) { k = o[i]; if (k === 1) { X.push(T); T = ""; } else T += k > 127 ? W.charAt(k - 128) : k > 1 && k < 9 ? W.charAt(128 + (k - 2) * 256 + o[++i]) : String.fromCharCode(k); }
  X.push(T); return X;
}`;
async function packTexts(list) {                                    // -> [packed text, letters]
  const T = list.join("\u0001"), uses = {}, code = {}, bytes = [];
  if (list.some((q) => /[\u0001-\u0008]/.test(q))) throw new Error("pack: a text with a control letter");
  for (const c of T) for (const u of c.split("")) if (u.charCodeAt(0) > 127) uses[u] = (uses[u] || 0) + 1;
  const all = Object.keys(uses).sort((a, b) => uses[b] - uses[a]), W = all.slice(0, 128).sort().concat(all.slice(128).sort());
  W.forEach((c, i) => { code[c] = i < 128 ? [128 + i] : [2 + (i - 128 >> 8), i - 128 & 255]; });
  if (W.length > 128 + 7 * 256) throw new Error("pack: too many different letters");
  for (const c of T.split("")) bytes.push(...(code[c] || [c.charCodeAt(0)]));
  const zlib = require("zlib"); let best = null;
  const read = (S, W) => Array.from(vm.runInNewContext("(" + UNPACK + ")(S, W)", { S, W }, { timeout: 1000 }));      // some ways to pack use blocks that UNPACK does not know: it would never end
  const tries = [];
  for (let memLevel = 7; memLevel < 10; memLevel++) for (const strategy of [0, 1]) tries.push(zlib.deflateRawSync(Buffer.from(bytes), { level: 9, memLevel, strategy, windowBits: 15 }));
  try { const Z = require("@gfx/zopfli"); for (const numiterations of [15, 40]) for (const blocksplittingmax of [3, 6, 8, 10, 12, 15]) tries.push(await Z.deflateAsync(Buffer.from(bytes), { numiterations, blocksplittingmax })); } catch (e) { console.log("[build] without @gfx/zopfli (npm install): a bit longer"); }      // the same format, packed better
  for (const z of tries) {
    let b = 0, n = 0, out = "";
    const put = () => { const v = b & 32767; out += String.fromCharCode(v < 6592 ? v + 13312 : v < 27584 ? v + 13376 : v + 16448); b >>= 15; n -= 15; };
    for (const q of z) { b |= q << n; n += 8; if (n >= 15) put(); } while (n > 0) put();
    let same = false; try { same = read(out, W.join("")).join("\u0001") === T; } catch (e) {}
    if (same && (!best || out.length < best.length)) best = out;
  }
  if (!best) throw new Error("pack: the texts could not be read again");
  return [best, W.join("")];
}

// opt.pack: 1. functions like Math.floor that are used many times get one short name. Not Math.random (tests replace it)
//           2. all texts go into one packed text: what is used often gets a name, t("EN", "JP") becomes t(number), lists of texts become LIST_(number), all others TEXTS_[number]
const SHORT = /^(pid|app|map|dir|pos|job|tab|opt|hud|ids|sel|bad|key|sns|cur)$/;      // names of three letters that are there so often that it pays too
const FAST = /^(cam|hand|photo|sky|map|npc|tw|tg|ec[A-Z]|jpg|px|pix|tag|own|see|ray|vis|vec|draw|pic|img|jp[A-Z]|db|bs|vm|bo|qr|zip|un)/;      // functions with long loops: they keep .length
const OWN = Object.assign(Object.create(null), { jp: "\u0134", en: "\u0114" });
// more names that only our own code uses (not the game, not saved, never asked for as x["name"])
"button part line block state appState maxW onClick hud iconColor wordJp descJp ox oz oy vec opt sel chrome defaultInstalled".split(" ").forEach((w, i) => { OWN[w] = String.fromCharCode(0x1e00 + i * 2); });
function pack(code, keep) {
  const uses = {}, spots = [], one = [], list = [], at = {}, TR = [], lit = (q) => q && q.type === "Literal" && typeof q.value === "string";
  const place = (L) => { const k = L.join("\u0001"); if (at[k] === undefined) { at[k] = list.length; list.push(...L); } return at[k]; };
  let loop = 0, fn = "";      // fn: the function of the top level that is being read
  const later = [], walk = (n, up, key) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) { for (const q of n) walk(q, up, key); return; }
    if (typeof n.type !== "string") return;
    if (n.type === "VariableDeclarator" && n.id.name === keep) return;      // the settings stay readable
    if (n.type === "FunctionDeclaration" && n.id.name === "tl") TR.push(n);
    if (n.type === "CallExpression") {                        // t("EN", "JP")  ui.t("EN", "JP")  tl(pid, "EN", "JP")
      const c = n.callee, a = n.arguments, tl = c.type === "Identifier" && c.name === "tl";
      if (tl || c.type === "Identifier" && c.name === "t" || c.type === "MemberExpression" && !c.computed && c.property.name === "t") {
        const k = tl ? 1 : 0;
        if (a.length === k + 2 && lit(a[k]) && lit(a[k + 1])) { later.push([a[k].start, a[k + 1].end, [a[k].value, a[k + 1].value], ""]); walk(c, n, "callee"); if (k) walk(a[0], n, "arguments"); return; }
      }
    }
    if (n.type === "ArrayExpression" && n.elements.length > 1 && n.elements.every(lit)) { later.push([n.start, n.end, n.elements.map((q) => q.value), "LIST_"]); return; }
    // x === "word" is x == "word" here: nothing but that word can be equal to it (not for "", "0", "12": numbers could)
    if (n.type === "BinaryExpression" && /^[!=]==$/.test(n.operator) && [n.left, n.right].some((q) => lit(q) && /^[a-z_]/i.test(q.value))) { const p = code.indexOf(n.operator, n.left.end); spots.push([p, p + 3, n.operator.slice(0, 2)]); }
    if (lit(n)) {
      if (OWN[n.value] && !/^(jp|en|line)$/.test(n.value)) throw new Error("pack: " + n.value + " is also asked for as a text, take it out of OWN");      // "line" is only the name of a button
      const isKey = up.type === "Property" && key === "key" && !up.computed, isType = up.type === "BinaryExpression" && [up.left, up.right].some((q) => q.type === "UnaryExpression" && q.operator === "typeof");
      if (!isKey && !isType && up.type !== "ExpressionStatement") (uses["$" + n.value] = uses["$" + n.value] || []).push([n.start, n.end]);
      return;
    }
    if (n.type === "MemberExpression" && !n.computed && n.object.type === "Identifier" && /^(Math|Date|JSON|Object|Array)$/.test(n.object.name) && n.property.name !== "random" && n.property.name !== "prototype") {
      if (up.type === "AssignmentExpression" && key === "left") throw new Error("pack: " + n.object.name + "." + n.property.name + " is changed");
      const w = n.object.name + "." + n.property.name; (uses[w] = uses[w] || []).push([n.start, n.end]); return;
    }
    if (n.type === "CallExpression" && n.callee.type === "Identifier" && /^(String|Number)$/.test(n.callee.name)) (uses[n.callee.name] = uses[n.callee.name] || []).push([n.callee.start, n.callee.end]);
    // long names of properties: x.defaultInstalled becomes x[name]. Not the short ones: x[name] takes 0.04 microseconds longer (measured in QuickJS)
    const prop = n.type === "MemberExpression" && !n.computed ? n.property : n.type === "Property" && !n.computed && !n.shorthand && n.key.type === "Identifier" ? n.key : null;
    // (a || {}).b becomes a?.b, delete a[b] becomes DEL_(a, b)
    if (n.type === "MemberExpression" && n.object.type === "LogicalExpression" && n.object.operator === "||" && !(up.type === "CallExpression" && key === "callee") && !(up.type === "AssignmentExpression" && key === "left") && up.type !== "UpdateExpression" && up.type !== "UnaryExpression") {
      const r = n.object.right, e = n.object.left.end, z = code.indexOf(")", r.end) + 1;
      if ((r.type === "ObjectExpression" && !r.properties.length || r.type === "ArrayExpression" && !r.elements.length && n.computed) && /^\)\s*$/.test(code.slice(r.end, z)) && /^\s*\|\|\s*$/.test(code.slice(e, r.start))) { spots.push([e, r.end, ""]); spots.push([z, z, n.computed ? "?." : "?"]); if (prop) prop.chain = z; }
    }
    if (n.type === "UnaryExpression" && n.operator === "delete" && n.argument.type === "MemberExpression" && n.argument.computed) {
      const o = n.argument.object, q = n.argument.property;
      if (code.slice(o.end, q.start).trim() === "[" && code.slice(q.end, n.end).trim() === "]") spots.push([n.start, o.start, "DEL_("], [o.end, q.start, ","], [q.end, n.end, ")"]);
    }
    // our own two languages are there hundreds of times: x.jp becomes x.Ĵ (never asked for as x["jp"])
    if (prop && OWN[prop.name]) spots.push([prop.start, prop.end, OWN[prop.name]]); else if (n.type === "Property" && n.shorthand && OWN[n.key.name]) { spots.push([n.start, n.start, OWN[n.key.name] + ":"]); }
    if (prop && !OWN[prop.name] && (prop.name.length > 3 || SHORT.test(prop.name)) && (prop.name !== "length" || !loop || !FAST.test(fn))) (uses["$" + prop.name] = uses["$" + prop.name] || []).push([n.type === "Property" ? prop.start : prop.start - 1, prop.end, n.type === "Property" ? "key" : prop.chain ? "chain" : "dot"]);
    if (up.type === "Program" && n.id) fn = n.id.name; else if (up.type === "Program") fn = "";
    const l = /^(For|While|DoWhile)Statement$/.test(n.type);      // .length stays as it is where a long loop asks for it every time: the game reads it faster
    for (const k in n) if (k !== "type" && k !== "start" && k !== "end") { const h = l && (k === "test" || k === "update"); if (h) loop++; walk(n[k], n, k); if (h) loop--; }
  };
  walk(require("acorn").parse(code, { ecmaVersion: 2020 }), {}, "");
  if (TR.length !== 1) throw new Error("pack: tl not found");
  let head = "", names = "", i = 0;
  for (const w of Object.keys(uses).sort((a, b) => uses[b].length - uses[a].length)) {
    const text = w[0] === "$" ? w.slice(1) : null, n = uses[w].reduce((k, q) => k + (q[2] ? 0.7 : 1), 0), len = text === null ? w.length : JSON.stringify(text).length;
    if (text === null ? n * (len - 4) < len + 10 : n * (len - 2) < len * 0.4 + 3) { if (text !== null) for (const q of uses[w]) if (text.length > 9 && !q[2]) one.push([q[0], q[1], text]); continue; }
    if (text === null) head += ",PACK_" + i + "=" + w; else { names += (names ? "," : "") + "PACK_" + i; list.push(text); }
    for (const q of uses[w]) spots.push([q[0], q[1], q[2] ? (q[2] === "chain" ? "." : "") + "[PACK_" + i + "]" : " PACK_" + i + " "]);
    i++;
  }
  // in the order of the code: texts of one screen stand together
  const rest = later.map((q) => [q[0], q[1], () => (q[3] ? " LIST_(" + place(q[2]) + (q[2].length > 2 ? "," + q[2].length : "") + ")" : String(place(q[2])))]).concat(one.map((q) => [q[0], q[1], () => " TEXTS_[" + place([q[2]]) + "] "]));
  rest.sort((a, b) => a[0] - b[0]); for (const q of rest) spots.push([q[0], q[1], q[2]()]);
  const p = TR[0].params.map((q) => q.name); spots.push([TR[0].body.start + 1, TR[0].body.start + 1, "if(" + p[2] + "===undefined&&+" + p[1] + "===" + p[1] + "){" + p[2] + "=TEXTS_[" + p[1] + "+1];" + p[1] + "=TEXTS_[" + p[1] + "]}"]);
  spots.sort((a, b) => b[0] - a[0] || b[1] - a[1]);      // at the same place: first what is replaced, then what is only put in
  for (const [a, b, name] of spots) code = code.slice(0, a) + name + code.slice(b);
  return { texts: list, code: UNPACK + "\nvar TEXTS_=UNPACK_([\"@TEXTS@\"].join(\"\"),[\"@LETTERS@\"].join(\"\"));\nfunction DEL_(a,b){delete a[b]}\nfunction LIST_(n,k){return TEXTS_.slice(n,n+(k||2))}\nvar [" + names + "]=TEXTS_" + head + ";\n" + code };
}

// function a(b) { return c } becomes a = b => c: all functions of the top level stand in one list at the start, so they are there before anything runs
function arrows(code) {
  const own = (n) => {                                        // uses its own "this" or "arguments"
    if (!n || typeof n !== "object") return false;
    if (Array.isArray(n)) return n.some(own);
    if (n.type === "ThisExpression" || n.type === "Identifier" && n.name === "arguments") return true;
    return n.type === "FunctionExpression" || n.type === "FunctionDeclaration" ? false : Object.keys(n).some((k) => own(n[k]));
  };
  const list = [], cut = [];
  for (const n of require("acorn").parse(code, { ecmaVersion: 2020 }).body) {
    if (n.type !== "FunctionDeclaration" || n.generator || n.async || own(n.body) || own(n.params)) continue;
    list.push(n.id.name + "=function" + code.slice(n.id.end, n.end)); cut.push([n.start, n.end]);
  }
  for (const [a, b] of cut.reverse()) code = code.slice(0, a) + ";" + code.slice(b);
  return "var " + list.join(",\n") + ";\n" + code;
}

// a=(b,c)=>{var d,e=b+1;...} becomes a=(b,c,d,e=b+1)=>{...}: only for functions of the top level that are never handed on, only called, and never with more than their own parameters
function toParams(code) {
  const tree = require("acorn").parse(code, { ecmaVersion: 2020 }), fns = {}, at = [], idents = (n, f, up, key) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) { for (const q of n) idents(q, f, up, key); return; }
    if (n.type === "Identifier") { if (!(up.type === "MemberExpression" && key === "property" && !up.computed) && !(up.type === "Property" && key === "key" && !up.computed && !up.shorthand)) f(n, up, key); return; }
    for (const k in n) if (k !== "type") idents(n[k], f, n, k);
  };
  for (const n of tree.body) if (n.type === "VariableDeclaration") for (const d of n.declarations) {
    const q = d.init; if (d.id.type !== "Identifier" || !q || q.type !== "ArrowFunctionExpression" || q.async || !q.params.every((w) => w.type === "Identifier")) continue;
    fns[d.id.name] = fns[d.id.name] ? { no: true } : { q, id: d.id };
  }
  idents(tree, (n, up, key) => {
    const f = Object.prototype.hasOwnProperty.call(fns, n.name) && fns[n.name]; if (!f || n === f.id) return;
    if (up.type !== "CallExpression" || key !== "callee" || up.arguments.length > f.q.params.length || up.arguments.some((w) => w.type === "SpreadElement")) f.no = true;
  });
  for (const k in fns) {
    const { q, no } = fns[k], v = !no && q.body.type === "BlockStatement" && q.body.body[0];
    if (!v || v.type !== "VariableDeclaration" || v.kind !== "var") continue;
    const mine = new Set(), own = new Set(q.params.map((w) => w.name)); let ok = true;
    for (const d of v.declarations) { if (d.id.type !== "Identifier" || own.has(d.id.name) || mine.has(d.id.name)) ok = false; else mine.add(d.id.name); }
    const body = new Set(), decl = (n) => {                   // what the rest of the body declares (not inside its functions)
      if (!n || typeof n !== "object") return;
      if (Array.isArray(n)) { n.forEach(decl); return; }
      if (/^(ArrowFunction|Function)Expression$/.test(n.type)) return;
      if (n.type === "FunctionDeclaration") { body.add(n.id.name); return; }
      if (n.type === "VariableDeclaration") for (const d of n.declarations) idents(d.id, (w) => body.add(w.name), d, "id");
      for (const j in n) if (j !== "type") decl(n[j]);
    };
    const rest = q.body.body.slice(1); decl(rest);
    if (!ok || [...mine].some((w) => body.has(w))) continue;
    v.declarations.forEach((d) => { if (d.init) idents(d.init, (w) => { if (body.has(w.name)) ok = false; }, d, "init"); });
    if (!ok || !rest.length) continue;
    const head = "(" + q.params.map((w) => w.name).concat(v.declarations.map((d) => code.slice(d.start, d.end))).join(",") + ")=>";
    const one = rest.length === 1 && rest[0].type === "ReturnStatement" && rest[0].argument;
    at.push([q.start, v.end, head + (one ? "(" : "{"), one, q.end, rest[0].start]);
  }
  at.sort((a, b) => b[0] - a[0]);
  for (const [a, b, head, one, end] of at) code = code.slice(0, a) + (one ? head + code.slice(one.start, one.end) + ")" : head + code.slice(b, end)) + code.slice(end);
  return code;
}

// null and "void 0" are there more than a thousand times: two short names (NULLS: letters that LETTERS does not give out)
const NULLS = ["\u1401", "\u1402"];
function nulls(code) {
  const at = [];
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.type === "Literal" && n.raw === "null") at.push([n.start, n.end, NULLS[0]]);
    else if (n.type === "UnaryExpression" && n.operator === "void" && n.argument.type === "Literal") at.push([n.start, n.end, NULLS[1]]);
    else for (const k in n) if (k !== "type") walk(n[k]);
  };
  if (NULLS.some((q) => code.includes(q))) throw new Error("the names for null and undefined are taken");
  walk(require("acorn").parse(code, { ecmaVersion: 2020 }));
  at.sort((a, b) => b[0] - a[0]);
  for (const [a, b, w] of at) code = code.slice(0, a) + w + code.slice(b);
  return "var " + NULLS[0] + "=null," + NULLS[1] + ";\n" + code;
}

// new lines inside long lists of variables (terser does not make them there)
function splitVars(code) {
  const at = [];
  for (const n of require("acorn").parse(code, { ecmaVersion: 2020 }).body) {
    if (n.type !== "VariableDeclaration") continue;
    for (const d of n.declarations) if (d.id.type === "ArrayPattern") { let k = d.start; for (const e of d.id.elements) if (e.start - k > 900) at.push((k = e.start)); }
    let from = code.lastIndexOf("\n", n.start) + 1;
    n.declarations.forEach((d, i) => { const next = n.declarations[i + 1]; if (next && next.end - from > 900) at.push((from = next.start)); });
    const lists = (q) => {                                    // and inside long lists of texts
      if (!q || q.end - q.start < 2000) return;
      const L = q.type === "ArrayExpression" ? q.elements : q.type === "CallExpression" ? q.arguments : [];
      let k = q.start; for (const e of L) { if (e && e.end - k > 300 && e.start > k + 1) at.push((k = e.start)); lists(e); }
      if (q.type === "CallExpression") lists(q.callee); else if (q.type === "MemberExpression") lists(q.object);
    };
    n.declarations.forEach((d) => lists(d.init));
  }
  at.sort((a, b) => a - b);
  for (const p of at.reverse()) code = code.slice(0, p) + "\n" + code.slice(p);
  return code;
}

// opt.short: names of the top level get short too (not the callbacks, api and what is in opt.keep). NAMES=file writes the list of short names (for tests of the short file)
async function buildOne(title, files, outFile, opt) {
  opt = opt || {};
  let out = "// ==== Bloxd.io World Code : " + title + " (generated by build.js - edit src/ instead) ====\n";
  for (const f of files) {
    out += "\n// ---------------------------------------------------------------- " + path.basename(f) + "\n";
    out += fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
  }
  fs.writeFileSync(outFile, out);
  let min;
  try {
    const terser = require("terser"), names = {};
    // without opt.short toplevel:false keeps global names (callbacks, api) intact; locals are shortened
    const run = (src, names) => terser.minify(src, { ecma: opt.pack ? 2015 : 5, compress: opt.pack ? { passes: 3, unsafe_arrows: true, unsafe_methods: true } : { passes: 2 }, mangle: opt.short ? { toplevel: true, reserved: opt.keep || [] } : true, nameCache: names, format: { comments: false, max_line_len: opt.pack ? 900 : 300 } });      // short lines: one huge line is easily cut off when it is copied
    // opt.alias: the settings object keeps its name (people change values in it), but the code calls it by a short second name
    let code = out;
    if (opt.alias) {
      const at = out.indexOf("\n};", out.indexOf("var " + opt.alias + " = {")) + 3, twin = opt.alias + "_";
      code = out.slice(0, at) + "\nvar " + twin + " = " + opt.alias + ";\n" + out.slice(at).replace(new RegExp("\\b" + opt.alias + "(?=[.\\[])", "g"), twin);
    }
    let texts = null;
    if (opt.pack) { const q = pack((await terser.minify(code, { ecma: 2015, compress: { passes: 3, unsafe_arrows: true, unsafe_methods: true }, mangle: false })).code, (opt.keep || [])[0]); code = q.code; texts = await packTexts(q.texts); }
    if (opt.short) {                                          // _a, Ab ... : a code block of the world that uses a name like t, i or id does not break anything
      await run(code, names);
      const uses = {}, list = Object.keys(names.vars.props).map((k) => k.slice(1)).filter((k) => !(opt.keep || []).includes(k));
      for (const w of code.match(/[A-Za-z_$][\w$]*/g)) uses[w] = (uses[w] || 0) + 1;
      const abc = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", name = (i) => (i < 62 ? "" : name(Math.floor(i / 62) - 1)) + abc[i % 62];
      const low = abc.slice(0, 26).split(""), high = abc.slice(26, 52).split(""), two = ["_", "$", ...high].flatMap((a) => abc.split("").map((b) => a + b)).concat(low.flatMap((a) => high.map((b) => a + b))).filter((k) => !(opt.keep || []).includes(k) && !list.includes(k));
      const letters = opt.pack ? LETTERS() : [];
      list.sort((x, y) => uses[y] - uses[x]).forEach((k, i) => { const j = i - letters.length; names.vars.props["$" + k] = j < 0 ? letters[i] : j < two.length ? two[j] : "_" + name(j - two.length + 62); });      // what is used most: one letter, then _a ... _9, $a ... $9, Aa ... Z9, aA ... zZ, _aa ...
    }
    const r = await run(code, names);
    if (opt.top) {                                            // once more over everything: what is used once goes to its place. opt.top: names (long ones) that have to stay
      const keep = new Set(["PHONE_CONFIG"].concat(opt.keep || [], opt.top.map((k) => names.vars.props["$" + k] || k)));
      r.code = (await terser.minify(arrows(r.code), { ecma: 2020, compress: { passes: 3, toplevel: true, top_retain: (d) => keep.has(d.name), unsafe_arrows: true, unsafe_methods: true, pure_getters: true, keep_fargs: false }, mangle: false, format: { comments: false, max_line_len: opt.pack ? 900 : 300, ecma: 2015 } })).code;
    }
    if (opt.top) r.code = nulls(opt.pack ? toParams(r.code) : r.code);
    min = (opt.pack ? splitVars(r.code) : r.code) + "\n";
    if (texts) ["TEXTS", "LETTERS"].forEach((k, i) => { const was = min; min = min.replace('"@' + k + '@"', () => texts[i].match(/[^]{1,900}/g).map((q) => JSON.stringify(q)).join(",\n")); if (min === was) throw new Error("pack: no place for " + k); });
    if (opt.short && process.env.NAMES) fs.writeFileSync(process.env.NAMES, JSON.stringify(names.vars.props));
  } catch (e) {
    if (e && e.code !== "MODULE_NOT_FOUND") throw e;
    min = out.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("//")).join("\n") + "\n";
  }
  // whoever copies the file can see where it starts and ends
  min = "// START - Bloxd.io World Code: " + title + ". Copy everything down to the line END.\n" + min + "// END - " + title + "\n";
  const minFile = outFile.replace(/\.js$/, ".min.js");
  fs.writeFileSync(minFile, min);

  let errors = 0;
  for (const [name, src] of [[outFile, out], [minFile, min]]) {
    try { new vm.Script(src, { filename: path.basename(name) }); }
    catch (e) { console.error("[ERROR] syntax in " + path.basename(name) + ": " + e.message); errors++; }
    // World Code can also be read as a module (import / export), so check that way of parsing too
    let acorn = null;
    try { acorn = require("acorn"); } catch (e) {}
    for (const sourceType of acorn ? ["script", "module"] : []) {
      try { acorn.parse(src, { ecmaVersion: 2020, sourceType }); }
      catch (e) { console.error("[ERROR] syntax (" + sourceType + ") in " + path.basename(name) + ": " + e.message); errors++; }
    }
  }
  // the game runs the code as strict code and refuses "arguments" where it could change together with the parameters: use (...rest)
  const args = (n) => !!n && typeof n === "object" && (n.type === "Identifier" && n.name === "arguments" || Object.keys(n).some((k) => args(n[k])));
  if (args(require("acorn").parse(min, { ecmaVersion: 2020 }))) { console.error("[ERROR] \"arguments\" in " + path.basename(minFile) + ": the game refuses it"); errors++; }
  // the packed texts are read when the code starts: a mistake there would stop the game, so start it once
  if (opt.pack) try { vm.runInNewContext("\"use strict\";\n" + min, { api: {}, Math, Date, JSON, console }, { timeout: 8000 }); } catch (e) { console.error("[ERROR] " + path.basename(minFile) + " does not start: " + e.message); errors++; }
  const longest = Math.max(...min.split("\n").map((l) => l.length));
  if (opt.max && min.length > opt.max) { console.error("[ERROR] " + path.basename(minFile) + " has " + min.length + " characters, the game takes " + opt.max); errors++; }
  if (longest > 4000) { console.error("[ERROR] line of " + longest + " characters in " + path.basename(minFile)); errors++; }
  // the same top-level name in two modules would silently replace one of them
  const seen = {};
  out.split("\n").forEach((line, i) => {
    const m = /^(?:function|var)\s+([A-Za-z_$][\w$]*)/.exec(line);
    if (!m) return;
    if (seen[m[1]]) { console.error("[ERROR] duplicate top-level name " + m[1] + " at lines " + seen[m[1]] + " and " + (i + 1)); errors++; }
    else seen[m[1]] = i + 1;
  });
  const emoji = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F]/u;
  out.split("\n").forEach((line, i) => {
    if (emoji.test(line)) { console.error("[ERROR] emoji at line " + (i + 1) + ": " + line.trim()); errors++; }
  });
  console.log("[build] " + path.relative(process.cwd(), outFile) + " " + out.length + " chars  /  " +
              path.basename(minFile) + " " + min.length + " chars");
  return errors;
}

module.exports = { listSrc, buildOne };
