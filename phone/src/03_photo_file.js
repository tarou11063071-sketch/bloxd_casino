// ============================================================================
// 03_photo_file.js  -  SAVE: a photo as a real picture on the player's own device
// ----------------------------------------------------------------------------
// World code can not take a screenshot, write a file or use the internet. Two ways lead out of the game:
//   1) SCREENSHOT  the game's own picture in full screen without HUD (openRealPhoto), it stays until a
//                  click: the screenshot key of the device saves it. The best quality.
//   2) IMAGE FILE  the photo is calculated again in high resolution (every pixel one ray or more) and
//                  packed as a JPEG file. The file is shown as text (data:image/jpeg;base64,...) in the
//                  text field of a shop item: copy it, paste it into the address bar of a browser, and
//                  the browser shows a normal picture that can be saved.
// Everything runs in small steps in the background. 16 rows at a time: calculated, packed, forgotten.
//   photoFileStart(playerId, photo, size)   size = number in PHONE_CONFIG.SAVE_SIZES
// ============================================================================
var PHOTO_FILES = {};              // player id -> { photo, w, h, step: "rays" | "jpeg" | "done", url, ... }
var PHOTO_FILE_SHOP = "phone_photo", PHOTO_FILE_ITEM = "image_file";

// ---- JPEG (baseline, 4:2:0) ---------------------------------------------------------------
var JPG = null;
function jpgTables() {
  if (JPG) return JPG;
  var T = JPG = { zig: [], dc: [], ac: [], aan: [1, 1.387039845, 1.306562965, 1.175875602, 1, 0.785694958, 0.5411961, 0.275899379] }, i, s, x, y;
  for (s = 0; s < 15; s++) for (i = 0; i <= s; i++) {                // zigzag order of the 8 x 8 values
    y = s % 2 ? i : s - i; x = s - y;
    if (x < 8 && y < 8) T.zig.push(y * 8 + x);
  }
  // brightness, color: how coarse every value may be at quality 50 (zigzag order)
  T.q = [[16, 11, 12, 14, 12, 10, 16, 14, 13, 14, 18, 17, 16, 19, 24, 40, 26, 24, 22, 22, 24, 49, 35, 37, 29, 40, 58, 51, 61, 60, 57, 51, 56, 55, 64, 72, 92, 78, 64, 68, 87, 69, 55, 56, 80, 109, 81, 87, 95, 98, 103, 104, 103, 62, 77, 113, 121, 112, 100, 120, 92, 101, 103, 99],
         [17, 18, 18, 24, 21, 24, 47, 26, 26, 47, 99, 66, 56, 66]];
  while (T.q[1].length < 64) T.q[1].push(99);
  // Huffman codes: how many codes of 1..16 bits, and their values. One set for brightness and color
  T.dcBits = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0]; T.dcVals = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  T.acBits = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125]; T.acVals = [];
  var hex = "01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a" +
    "838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa";
  for (i = 0; i < hex.length; i += 2) T.acVals.push(parseInt(hex.substr(i, 2), 16));
  var codes = function (bits, vals) {
    var out = [], c = 0, k = 0;
    for (var n = 0; n < 16; n++) { for (var j = 0; j < bits[n]; j++) out[vals[k++]] = [c++, n + 1]; c <<= 1; }
    return out;
  };
  T.dc = codes(T.dcBits, T.dcVals); T.ac = codes(T.acBits, T.acVals);
  return T;
}
function jpgStart(w, h, quality) {
  var T = jpgTables(), k = quality < 50 ? 5000 / quality : 200 - quality * 2, q = [[], []], i, n;
  var J = { w: w, h: h, y: 0, out: [], acc: 0, bits: 0, last: [0, 0, 0], div: [[], []] };
  for (n = 0; n < 2; n++) for (i = 0; i < 64; i++) {
    q[n].push(Math.max(1, Math.min(255, Math.floor((T.q[n][i] * k + 50) / 100))));
    var z = T.zig[i];
    J.div[n][z] = 1 / (q[n][i] * T.aan[z >> 3] * T.aan[z & 7] * 8);
  }
  var add = function (L) { for (var j = 0; j < L.length; j++) J.out.push(L[j]); }, word = function (v) { return [v >> 8, v & 255]; };
  add([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);                      // JFIF
  add([0xff, 0xdb, 0, 132, 0]); add(q[0]); add([1]); add(q[1]);
  add([0xff, 0xc0, 0, 17, 8]); add(word(h)); add(word(w)); add([3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]);
  add([0xff, 0xc4]); add(word(2 + 17 + T.dcVals.length + 17 + T.acVals.length)); add([0]); add(T.dcBits); add(T.dcVals); add([0x10]); add(T.acBits); add(T.acVals);
  add([0xff, 0xda, 0, 12, 3, 1, 0, 2, 0, 3, 0, 0, 63, 0]);
  return J;
}
function jpgPut(J, code, n) {
  J.acc = (J.acc << n) | code; J.bits += n;
  while (J.bits >= 8) { var b = (J.acc >> (J.bits - 8)) & 255; J.out.push(b); if (b === 255) J.out.push(0); J.bits -= 8; }
  J.acc &= (1 << J.bits) - 1;
}
function jpgWave(D, o, s) {                                          // fast cosine transform of 8 values
  var a = D[o] + D[o + 7 * s], h = D[o] - D[o + 7 * s], b = D[o + s] + D[o + 6 * s], g = D[o + s] - D[o + 6 * s], c = D[o + 2 * s] + D[o + 5 * s], f = D[o + 2 * s] - D[o + 5 * s], d = D[o + 3 * s] + D[o + 4 * s], e = D[o + 3 * s] - D[o + 4 * s];
  var p = a + d, r = a - d, q = b + c, t = (b - c + r) * 0.707106781;
  D[o] = p + q; D[o + 4 * s] = p - q; D[o + 2 * s] = r + t; D[o + 6 * s] = r - t;
  p = e + f; q = f + g; r = g + h;
  var z5 = (p - r) * 0.382683433, z2 = 0.5411961 * p + z5, z4 = 1.306562965 * r + z5, z3 = q * 0.707106781, u = h + z3, v = h - z3;
  D[o + 5 * s] = v + z2; D[o + 3 * s] = v - z2; D[o + s] = u + z4; D[o + 7 * s] = u - z4;
}
function jpgBlock(J, D, comp) {                                      // 64 values (-128..127) of one part: transform, round, write
  var T = JPG, div = J.div[comp ? 1 : 0], i, run = 0;
  for (i = 0; i < 64; i += 8) jpgWave(D, i, 1);
  for (i = 0; i < 8; i++) jpgWave(D, i, 8);
  var number = function (v) { var a = v < 0 ? -v : v, n = 0; while (a >> n) n++; return n; };
  var dc = Math.round(D[0] * div[0]), diff = dc - J.last[comp], n = number(diff);
  J.last[comp] = dc;
  jpgPut(J, T.dc[n][0], T.dc[n][1]);
  if (n) jpgPut(J, diff < 0 ? diff + (1 << n) - 1 : diff, n);
  for (i = 1; i < 64; i++) {
    var z = T.zig[i], v = Math.round(D[z] * div[z]);
    if (!v) { run++; continue; }
    while (run > 15) { jpgPut(J, T.ac[0xf0][0], T.ac[0xf0][1]); run -= 16; }
    n = number(v);
    var c = T.ac[run * 16 + n];
    jpgPut(J, c[0], c[1]); jpgPut(J, v < 0 ? v + (1 << n) - 1 : v, n);
    run = 0;
  }
  if (run) jpgPut(J, T.ac[0][0], T.ac[0][1]);
}
// The next 16 rows. px: all pixels as numbers 0xrrggbb. true = the file is finished
function jpgRows(J, px) {
  var w = J.w, h = J.h, x0, i, x, y, k0 = J.keep;
  if (k0) { J.out.length = k0[0]; J.acc = k0[1]; J.bits = k0[2]; J.last = k0[3].slice(); }      // the game stopped the code in the middle of these rows: once more
  else J.keep = [J.out.length, J.acc, J.bits, J.last.slice()];
  for (x0 = 0; x0 < w; x0 += 16) {
    var Y = [[], [], [], []], B = [], R = [];
    for (i = 0; i < 64; i++) { B.push(0); R.push(0); }
    for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
      var c = px[Math.min(h - 1, J.y + y) * w + Math.min(w - 1, x0 + x)], r = c >> 16, g = (c >> 8) & 255, b = c & 255, k = (y >> 1) * 8 + (x >> 1);
      Y[(y >> 3) * 2 + (x >> 3)].push(0.299 * r + 0.587 * g + 0.114 * b - 128);
      B[k] += (-0.168736 * r - 0.331264 * g + 0.5 * b) / 4; R[k] += (0.5 * r - 0.418688 * g - 0.081312 * b) / 4;
    }
    for (i = 0; i < 4; i++) jpgBlock(J, Y[i], 0);
    jpgBlock(J, B, 1); jpgBlock(J, R, 2);
  }
  if (J.y + 16 < h) { J.y += 16; J.keep = null; return false; }
  if (J.bits) jpgPut(J, (1 << (8 - J.bits)) - 1, 8 - J.bits);
  J.out.push(0xff, 0xd9);
  J.y += 16; J.keep = null;
  return true;
}
function bytesToText(L) {                                            // base64
  var A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", out = "", part = "";
  for (var i = 0; i < L.length; i += 3) {
    var a = L[i], b = L[i + 1], c = L[i + 2];
    part += A.charAt(a >> 2) + A.charAt((a & 3) << 4 | (b || 0) >> 4) + (b === undefined ? "=" : A.charAt((b & 15) << 2 | (c || 0) >> 6)) + (c === undefined ? "=" : A.charAt(c & 63));
    if (part.length > 4000) { out += part; part = ""; }
  }
  return out + part;
}

// ---- Calculating the picture again, big -----------------------------------------------------------
// Everybody in the photo, where they stood: from the data for the real view
function photoCast(photo) {
  var W = photo.real && photo.real.who || [], out = [];
  for (var i = 0; i < W.length; i++) {
    var w = W[i], parts = (w.m ? camMobParts(w.m) : camPersonParts(w.s || i + 1)).slice(), tall = 0, held = w.i && camHeldPart(w.i);
    if (held) parts.push(held);
    for (var k = 0; k < parts.length; k++) tall = Math.max(tall, parts[k][1] + parts[k][3]);
    out.push({ id: i, name: "", mob: !!w.m, pos: w.p, fwd: [Math.sin(w.h || 0), Math.cos(w.h || 0)], parts: parts, tall: tall, dist: camFar(w.p, photo.real.o) });
  }
  return out;
}
function photoFileFar(pid, photo) { var p = camPos(pid); return !photo.real || !p || camFar(p, photo.real.o) > PHONE_CONFIG.CAM_REAL_DIST; }
function photoFileStart(pid, photo, size) {
  var S = PHONE_CONFIG.SAVE_SIZES[size] || PHONE_CONFIG.SAVE_SIZES[0], F = PHOTO_FILES[pid] = { pid: pid, photo: photo, size: size, w: S[0], h: S[1], most: S[2], step: "rays", px: [], quality: S[3] || 82, tries: 0, at: Date.now() };
  if (photoFileFar(pid, photo)) { F.flat = photoColors(photo).map(camRgb); return F; }      // the place is far away: the small photo, enlarged
  var r = photo.real, f = r.d, l = Math.sqrt(f[0] * f[0] + f[2] * f[2]) || 1e-6, right = [f[2] / l, 0, -f[0] / l], up = [f[1] * right[2], f[2] * right[0] - f[0] * right[2], -f[1] * right[0]];
  var tv = 2 * Math.tan(r.f * Math.PI / 360), th = tv * F.w / F.h;
  F.at3 = function (u, v) { u *= th; v *= tv; return camDir([0, 0, 0], [f[0] + right[0] * u + up[0] * v, f[1] + up[1] * v, f[2] + right[2] * u + up[2] * v]); };
  F.ents = photoCast(photo);
  F.sun = camSunFor(f);
  return F;
}
// 16 rows (and one more above and below, for smooth edges)
function photoFileBand(F) {
  var y0 = F.px.length / F.w, a = Math.max(0, y0 - 1), b = Math.min(F.h, y0 + 17), n = b - a, H = F.h, at = F.at3;
  var job = camNewJob({ o: F.photo.real.o, w: F.w, h: n, range: PHONE_CONFIG.SAVE_RANGE, ents: F.ents, flash: false, sun: F.sun, at: function (u, v) { return at(u, 0.5 - (a + (0.5 - v) * n) / H); } });
  if (F.cache) job.cache = F.cache; else F.cache = job.cache;
  job.from = F.px.length; job.skip = y0 - a; job.rows = Math.min(16, F.h - y0);
  return job;
}
function photoFileInk(F, c, i) {                                     // color of pixel i -> tone, filter, number
  var q = camFilter(F.photo.filter, F.flat ? c : camTone(c, (i % F.w + 0.5) / F.w - 0.5, (Math.floor(i / F.w) + 0.5) / F.h - 0.5)), n = 0;
  for (var k = 0; k < 3; k++) n = n * 256 + Math.max(0, Math.min(255, Math.round(q[k])));
  return n;
}
function photoFileFlat(F) {                                          // one row of the enlarged small photo
  var P = F.photo, C = F.flat, y = F.px.length / F.w, v = Math.max(0, Math.min(P.h - 1.001, (y + 0.5) * P.h / F.h - 0.5)), b = Math.floor(v), k = v - b;
  k = k * k * (3 - 2 * k);
  for (var x = 0; x < F.w; x++) {
    var u = Math.max(0, Math.min(P.w - 1.001, (x + 0.5) * P.w / F.w - 0.5)), a = Math.floor(u), m = u - a, i = b * P.w + a;
    m = m * m * (3 - 2 * m);
    var q = camMix(camMix(C[i], C[i + 1], m), camMix(C[i + P.w], C[i + P.w + 1], m), k), n = 0;
    for (var j = 0; j < 3; j++) n = n * 256 + Math.round(q[j]);
    F.px.push(n);
  }
}
// 0..1
function photoFileDone(F) { return F.step === "done" ? 1 : F.step === "jpeg" ? 0.92 + 0.08 * Math.min(1, F.jpg ? F.jpg.y / F.h : 0) : 0.92 * (F.px.length / F.w + (F.band ? 16 * camDone(F.band) : 0)) / F.h; }
// One tick of work. All players share the time
function photoFilesTick() {
  var L = [], pid, C = PHONE_CONFIG, end;
  for (pid in PHOTO_FILES) if (PHOTO_FILES[pid].step !== "done") L.push(PHOTO_FILES[pid]);
  for (var i = 0; i < L.length; i++) {
    end = Date.now() + C.SAVE_MS_PER_TICK / L.length;
    (function (F) {
      if (psafe(function () { photoFileWork(F, end); return true; }, false)) return;
      delete PHOTO_FILES[F.pid];
      pmsg(F.pid, "[SAVE] " + tl(F.pid, "The image could not be made (/phone_errors).", "画像を作れませんでした (/phone_errors)。"), "#ff8080");
    })(L[i]);
  }
}
function photoFileWork(F, end) {
  var i, n = 0, all = F.w * F.h;                                     // n: also a fixed limit per tick, not only the clock
  if (F.step === "rays") do {
    if (F.flat) photoFileFlat(F);
    else {
      if (!F.band) F.band = photoFileBand(F);
      var B = F.band;
      if (!camJobStep(B, PHONE_CONFIG.SAVE_PIXELS_PER_TICK, PHONE_CONFIG.CAM_READS_PER_TICK, Math.max(1, end - Date.now()))) return;
      F.px.length = B.from;                                          // (stopped in the middle of this loop: from its start)
      for (i = B.skip * F.w; i < (B.skip + B.rows) * F.w; i++) F.px.push(photoFileInk(F, B.out[i], F.px.length));
      F.band = null;
    }
    if (F.px.length >= all) { F.step = "jpeg"; F.cache = null; F.flat = null; return; }
  } while (++n < 12 && Date.now() < end && !camNearLimit());
  else if (camNearLimit() && (F.wait = (F.wait || 0) + 1) % 40) return;      // little time left in this tick: the next one
  else do {
    if (!F.jpg) F.jpg = jpgStart(F.w, F.h, F.quality);
    var full = jpgRows(F.jpg, F.px), most = Math.floor(F.most * 3 / 4) - 24;
    if (!full && F.jpg.out.length <= most) continue;
    if (F.jpg.out.length > most && F.tries++ < 8 && F.quality > 30) {      // the text would get too long: again, packed a little more
      var over = F.jpg.out.length * F.h / Math.min(F.h, F.jpg.y) / most;
      F.quality = Math.max(30, F.quality - (over > 1.6 ? 18 : over > 1.25 ? 10 : over > 1.1 ? 5 : 3)); F.jpg = null;
      continue;
    }
    if (!full) continue;
    F.url = "data:image/jpeg;base64," + bytesToText(F.jpg.out);
    F.jpg = null; F.px = []; F.step = "done"; F.ms = Date.now() - F.at;
    photoFileReady(F);
    return;
  } while (++n < 4 && Date.now() < end && !camNearLimit());
}
function photoFileReady(F) {
  var pid = F.pid, ph = PHONES[pid];
  pSound(pid, "big");
  pmsg(pid, "[SAVE] " + tl(pid, "The image is ready (" + F.w + " x " + F.h + "). COPY it from the text field.", "画像ができました (" + F.w + " x " + F.h + ")。文字の欄からコピーしてください。"), "#80ff90");
  if (ph && ph.app === "gallery" && ph.appState.gallery.view === "save") { phoneRenderApp(ph); photoFileShow(pid); }
}
// The text field: an item in the shop, only for this player
function photoFileShow(pid) {
  var F = PHOTO_FILES[pid];
  if (!F || !F.url) return false;
  var how = tl(pid, "1. Click the text field. 2. Ctrl + A, then Ctrl + C (Mac: Command). 3. Open a new browser tab, paste it into the address bar, press Enter. 4. Right click the picture: save image.",
    "1. 下の文字の欄をクリック  2. Ctrl + A で全部選んで Ctrl + C でコピー (Mac は Command)  3. ブラウザの新しいタブのアドレス欄に貼り付けて Enter  4. 出てきた写真を右クリックして「名前を付けて画像を保存」");
  try {
    api.configureShopCategoryForPlayer(pid, PHOTO_FILE_SHOP, { customTitle: tl(pid, "Save photo", "写真の保存"), sortPriority: 90, description: how });
    bigCall("text field", F.url.length, function () { api.createShopItemForPlayer(pid, PHOTO_FILE_SHOP, PHOTO_FILE_ITEM, {
      image: "Paper", cost: 0, canBuy: true, sortPriority: 10, customTitle: tl(pid, "Image file ", "画像ファイル ") + F.w + " x " + F.h,
      description: how, buyButtonText: tl(pid, "DONE (remove it)", "完了 (欄を消す)"), userInput: { type: "text", initialValue: F.url, placeholderText: "data:image/jpeg" }
    }); });
    api.openShop(pid, false, PHOTO_FILE_SHOP, false);
    F.shown = true;
    return true;
  } catch (e) {
    PHONE_ERRORS.push("image file: " + String(e && e.message || e));
    pmsg(pid, "[SAVE] " + tl(pid, "The game refused the text field. Try the smaller image or SCREENSHOT.", "ゲームが文字の欄を受け付けませんでした。小さい画像か、スクリーンショットをためしてください。"), "#ff8080");
    return false;
  }
}
function photoFileClear(pid) {
  var F = PHOTO_FILES[pid];
  delete PHOTO_FILES[pid];
  if (F && F.shown) psafe(function () { api.resetShopItemForPlayer(pid, PHOTO_FILE_SHOP, PHOTO_FILE_ITEM); }, null);
}
