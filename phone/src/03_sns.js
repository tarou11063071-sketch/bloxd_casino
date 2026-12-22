// ============================================================================
// 03_sns.js  -  SNS "BLOXGRAM": posts, photos of the CAMERA, likes, replies
// ----------------------------------------------------------------------------
//   feed      one post fills the screen. UP / DOWN = one post further, NEW (newest first) / HOT (most likes)
//   thread    REPLY: the post in short, its replies (own UP / DOWN), + WRITE REPLY, DELETE
//   compose   + POST: text, or a photo of the album with a text
//   write     waiting for the next chat line of the player (it is not sent to the chat)
// Posts belong to the world: they are saved with api.setLobbyDbValue, one key per post and one per photo.
// Who wrote or liked something is remembered with api.getPlayerDbId (stays the same after leaving).
// All text on this screen is real text (name tags, Japanese too) in every text mode, wrapped by snsWrap.
// When somebody scrolls or likes, only the parts of the screen that change are made again (camPart).
//
// post: { id, by, name, text, time, pic, photo, likes: [who], more, paid, replies: [{ id, by, name, text, time }], rid, slot }
// ============================================================================
var SNSC = { bg: "#141820", card: "#1e2530", reply: "#263040", name: "#4fc3f7", body: "#ffffff", rname: "#81c784", dim: "#b0bec5", like: "#ff5252", gold: "#ffd740",
             btn: "#33425c", off: "#222a36", offInk: "#8f9aa6", post: "#1f66c8", del: "#5c2430", delInk: "#ff9a9a" };
var SNS_X0 = -0.288, SNS_X1 = 0.264, SNS_CX = -0.012, SNS_TW = SNS_X1 - SNS_X0;      // left and right end of the text, middle of the card
var SNS_EM = 15, SNS_HALF = 30;                              // most letters per line: 15 full width or 30 half width ones

// ---- Text -------------------------------------------------------------------------
// Width of a text in letter heights: Japanese 1, others as wide as in a normal bold font
var SNS_WIDE = { " ": 0.28, i: 0.28, l: 0.28, j: 0.28, I: 0.28, ".": 0.28, ",": 0.28, "'": 0.25, "!": 0.33, "|": 0.28, ":": 0.33, ";": 0.33, "/": 0.3, f: 0.33, t: 0.33, r: 0.39, "(": 0.33, ")": 0.33, "[": 0.33, "]": 0.33, "-": 0.33, "*": 0.39,
                 m: 0.89, w: 0.78, M: 0.83, W: 0.94, "@": 0.98, "%": 0.89, G: 0.78, O: 0.78, Q: 0.78, "#": 0.56, J: 0.56, "_": 0.56 };
function snsEm(s) {
  var w = 0;
  for (var i = 0; i < s.length; i++) {
    var c = s.charAt(i), n = s.charCodeAt(i);
    w += n >= 0xff61 && n <= 0xff9f ? 0.5 : n > 0x2e7f || n >= 0x2010 && n < 0x2700 ? 1 : SNS_WIDE[c] || (c >= "A" && c <= "Z" ? 0.7 : 0.58);
  }
  return w;
}
function snsHalf(s) { var n = 0; for (var i = 0; i < s.length; i++) n += snsEm(s.charAt(i)) >= 1 ? 2 : 1; return n; }
// No emoji, no invisible or control characters, one line
function snsClean(t, max) {
  return String(t === undefined || t === null ? "" : t).replace(/[\uD800-\uDFFF]/g, "")
    .replace(/[\u00A9\u00AE\u200B-\u200F\u202A-\u202E\u203C\u2049\u2060-\u206F\u20D0-\u20FF\u2122\u2139\u2190-\u21FF\u2300-\u23FF\u24C2\u25AA\u25AB\u25B6\u25C0\u25FB-\u25FE\u2600-\u27BF\u2900-\u297F\u2B00-\u2BFF\u3030\u303D\u3297\u3299\uE000-\uF8FF\uFE00-\uFE0F\uFEFF]/g, "")
    .replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g, " ").replace(/ {2,}/g, " ").trim().slice(0, max);
}
// Line break: English between words, Japanese anywhere, but no line starts with "、。」" or ends with "「"
var SNS_NO_START = "、。，．・：；？！ー）」』】〕｝〉》々～ぁぃぅぇぉっゃゅょァィゥェォッャュョ!?,.:;)]}", SNS_NO_END = "（「『【〔｛〈《([{#＃@＠";
function snsWrap(text, em, half) {
  em = em || SNS_EM; half = half || SNS_HALF;
  var T = String(text).match(/[!-~\u00a1-\u024f]+|\s+|[\s\S]/g) || [], out = [], line = "", i, k;
  var fits = function (s) { return snsEm(s) <= em && snsHalf(s) <= half; };
  for (i = 0; i < T.length; i++) {
    var t = T[i], hang = true;
    if (/^\s/.test(t)) { if (line) line += " "; continue; }
    for (k = 0; k < t.length; k++) if (SNS_NO_START.indexOf(t.charAt(k)) < 0) hang = false;
    if (fits(line + t) || hang && line && t.length < 3 && fits(line)) { line += t; continue; }
    var keep = "";
    while (line && SNS_NO_END.indexOf(line.slice(-1)) >= 0) { keep = line.slice(-1) + keep; line = line.slice(0, -1); }
    if (line.trim()) out.push(line.trim());
    line = keep;
    while (!fits(line + t)) {                                // a word longer than a line
      for (k = 1; k < t.length && fits(line + t.slice(0, k + 1));) k++;
      out.push(line + t.slice(0, k)); t = t.slice(k); line = "";
    }
    line += t;
  }
  if (line.trim()) out.push(line.trim());
  return out;
}
function snsCut(s, em) {
  if (snsEm(s) <= em) return s;
  while (s && snsEm(s) + 0.56 > em) s = s.slice(0, -1);
  return s + "..";
}
function snsFit(text, n) {                                   // at most n lines, ".." when there is more (all of it is in the HUD)
  var L = snsWrap(text);
  if (L.length > n) { L.length = n; L[n - 1] = snsCut(L[n - 1], SNS_EM - 0.56).replace(/\.+$/, "") + ".."; }
  return L;
}
function snsDate(ms) { return typeof photoDate === "function" ? photoDate(ms).slice(5) : phoneClock(); }

// ---- Photos of the camera app (everything works without it) ---------------------------
function snsPhotos(pid) { return typeof getPlayerPhotos === "function" ? psafe(function () { return getPlayerPhotos(pid); }, []) || [] : []; }
function snsPhotoGood(p) { return !!p && typeof photoOk === "function" && !!psafe(function () { return photoOk(p); }, false); }
// The right HUD draws it with buildPhotoRichText: only when that is there
function snsHudPhoto(p) { return p && typeof buildPhotoRichText === "function" ? p : null; }
function snsPhotoCopy(p) {                                   // the post keeps its own copy: the author may delete the photo
  var o = { id: p.id, w: p.w, h: p.h, pal: p.pal, px: p.px, filter: p.filter, mode: p.mode, zoom: p.zoom, subjects: p.subjects || [], dist: p.dist, pos: p.pos, time: p.time };
  if (p.real) o.real = p.real;
  return JSON.parse(JSON.stringify(o));
}

// ---- Posts of the world -----------------------------------------------------------------
var SNS = null, SNS_LAST = {}, SNS_FAILS = 0, SNS_FLUSH_AT = 0;
function snsWho(pid) {
  var d = PD(pid);
  if (!d.snsId) d.snsId = String((typeof api.getPlayerDbId === "function" ? psafe(function () { return api.getPlayerDbId(pid); }, null) : null) || pid);
  return d.snsId;
}
function snsOnline(who) { var L = onlineIds(); for (var i = 0; i < L.length; i++) if (snsWho(L[i]) === who) return L[i]; return null; }
function snsRead(key) {
  var v = psafe(function () { return api.getLobbyDbValue(key); }, null);
  if (typeof v !== "string" || !v) return null;
  try { return JSON.parse(v); } catch (e) { return null; }
}
function snsSave(key, val) {                                 // false = the game did not take it
  try { api.setLobbyDbValue(key, val ? JSON.stringify(val) : ""); return true; }
  catch (e) { if (SNS_FAILS++ < 3) PHONE_ERRORS.push("SNS save: " + String(e && e.message || e)); return false; }      // then the posts live until the code restarts
}
function snsSavePhoto(p) {                                   // too long for the game? then a copy with less detail is saved
  var q = p.photo, key = PHONE_CONFIG.DB_SNS_PHOTO + p.slot;
  for (var k = 48; !snsSave(key, q) && k >= 24; k -= 24) if (q.w > k && typeof photoSmall === "function") {
    var s = photoSmall(p.photo, k);
    q = snsPhotoCopy(p.photo); q.post = p.id; q.w = s.w; q.h = s.h; q.pal = s.pal; q.px = s.px;
  }
}
function snsStore() {
  if (SNS) return SNS;
  var C = PHONE_CONFIG, i, pay = snsRead(C.DB_SNS_PAY) || {};
  SNS = { posts: [], seq: 0, pay: { day: pay.day || 0, got: pay.got || {}, owed: pay.owed || {} }, dirty: {} };
  for (i = 0; i < C.SNS_MAX_POSTS; i++) {
    var p = snsRead(C.DB_SNS_POST + i), f = null;
    if (!p || !p.id || typeof p.text !== "string") continue;
    if (p.pic) f = snsRead(C.DB_SNS_PHOTO + i);
    p.photo = f && f.post === p.id && snsPhotoGood(f) ? f : null;
    p.likes = p.likes || []; p.replies = p.replies || []; p.more = p.more || 0; p.paid = p.paid || 0; p.rid = p.rid || p.replies.length; p.slot = i;
    SNS.posts.push(p);
    SNS.seq = Math.max(SNS.seq, p.id);
  }
  SNS.posts.sort(function (a, b) { return b.id - a.id; });
  return SNS;
}
function snsFlush(now) {                                     // called every tick: changed posts are written once per second
  if (!SNS || now && now - SNS_FLUSH_AT < 1000) return;
  SNS_FLUSH_AT = now;
  for (var k in SNS.dirty) {
    delete SNS.dirty[k];
    if (k === "pay") { snsSave(PHONE_CONFIG.DB_SNS_PAY, SNS.pay); continue; }
    var p = null, i;
    for (i = 0; i < SNS.posts.length; i++) if (String(SNS.posts[i].slot) === k) p = SNS.posts[i];
    snsSave(PHONE_CONFIG.DB_SNS_POST + k, p && { id: p.id, by: p.by, name: p.name, text: p.text, time: p.time, pic: p.pic, likes: p.likes, more: p.more, paid: p.paid, replies: p.replies, rid: p.rid });
  }
}
function snsGet(id) { var L = snsStore().posts; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
function snsLikes(p) { return p.likes.length + p.more; }
function snsList(tab) {
  var L = snsStore().posts.slice();
  if (tab === "hot") L.sort(function (a, b) { return snsLikes(b) - snsLikes(a) || b.replies.length - a.replies.length || b.id - a.id; });
  return L;
}
function snsDrop(p) {
  var S = snsStore(), i = S.posts.indexOf(p);
  if (i < 0) return;
  S.posts.splice(i, 1);
  S.dirty[p.slot] = true;                                    // its key becomes empty
  if (p.pic) snsSave(PHONE_CONFIG.DB_SNS_PHOTO + p.slot, null);
}
function snsWait(pid, kind) {                                // seconds until the next post / reply
  var ms = (SNS_LAST[kind + snsWho(pid)] || -1e15) + (kind === "post" ? PHONE_CONFIG.SNS_POST_COOLDOWN_MS : PHONE_CONFIG.SNS_REPLY_COOLDOWN_MS) - Date.now();
  return Math.max(0, Math.ceil(ms / 1000));
}
function snsSay(pid, en, jp, color) { pmsg(pid, "[SNS] " + tl(pid, en, jp), color || "#8fd0ff"); }
function snsWaitSay(pid, s) { snsSay(pid, "Please wait " + s + " more second(s).", "あと " + s + " 秒待ってください。", "#ffb060"); }

function snsPost(pid, text, photo) {                         // -> the post, or null
  var S = snsStore(), C = PHONE_CONFIG, s = snsWait(pid, "post"), used = {}, i;
  text = snsClean(text, C.SNS_TEXT_MAX);
  if (s) { snsWaitSay(pid, s); return null; }
  if (!text && !photo) { snsSay(pid, "The post is empty.", "投稿の内容が空です。", "#ff8080"); return null; }
  while (S.posts.length >= C.SNS_MAX_POSTS) snsDrop(S.posts[S.posts.length - 1]);      // the oldest one makes room
  for (i = 0; i < S.posts.length; i++) used[S.posts[i].slot] = true;
  for (i = 0; used[i];) i++;
  var p = { id: ++S.seq, by: snsWho(pid), name: snsClean(pname(pid), 30) || "Player", text: text, time: Date.now(), pic: photo ? 1 : 0, photo: photo ? snsPhotoCopy(photo) : null, likes: [], more: 0, paid: 0, replies: [], rid: 0, slot: i };
  if (p.photo) { p.photo.post = p.id; snsSavePhoto(p); }
  S.posts.unshift(p); S.dirty[i] = true;
  SNS_LAST["post" + p.by] = Date.now();
  snsSay(pid, "Posted!", "投稿しました!", "#80ff90");
  snsTouched(pid);
  return p;
}

function snsLike(pid, p) {
  var who = snsWho(pid), i = p.likes.indexOf(who), S = snsStore();
  S.dirty[p.slot] = true;
  if (i >= 0) p.likes.splice(i, 1);
  else {
    p.likes.push(who);
    if (p.likes.length > 200) { p.likes.shift(); p.more++; }
    var author = who === p.by ? null : snsOnline(p.by), told = p.told || (p.told = {});
    if (author && !told[who]) { snsSay(author, pname(pid) + " liked your post!", pname(pid) + " さんがあなたの投稿にいいねしました!", "#ff9ab0"); pSound(author); }
    told[who] = true;                                        // like, undo, like again: told only once
    for (var B = PHONE_CONFIG.SNS_BONUS; p.paid < B.length && snsLikes(p) >= B[p.paid][0]; p.paid++) snsPay(p, B[p.paid][0], B[p.paid][1]);
  }
  snsTouched(pid);
  return i < 0;
}
// Ad revenue: into the bank of the author. Not online: it waits until the next visit
function snsPay(p, likes, coins) {
  var S = snsStore(), P = S.pay, day = Math.floor(Date.now() / 86400000), pid = snsOnline(p.by);
  if (P.day !== day) { P.day = day; P.got = {}; }
  coins = Math.min(coins, Math.max(0, PHONE_CONFIG.SNS_BONUS_DAY_MAX - (P.got[p.by] || 0)));
  S.dirty.pay = true;
  if (!coins) { if (pid) snsSay(pid, likes + " likes! (Today's ad revenue is at its limit.)", "いいね " + likes + " 件! (今日の広告収入は上限です)", "#ffd860"); return; }
  P.got[p.by] = (P.got[p.by] || 0) + coins;
  if (pid) snsBank(pid, coins, "Ad revenue for " + likes + " likes: ", "いいね " + likes + " 件の広告収入: ");
  else P.owed[p.by] = (P.owed[p.by] || 0) + coins;
}
function snsBank(pid, coins, en, jp) {
  PD(pid).bank += coins; statAdd(pid, "earned", coins); markDirty(pid);
  snsSay(pid, en + "+" + pfmt(coins) + " Coins (bank)", jp + "+" + pfmt(coins) + " コイン (銀行に入金)", "#ffd860");
  pSound(pid, "big");
}
function snsJoin(pid) {
  var S = snsStore(), who = snsWho(pid), n = S.pay.owed[who];
  if (!n) return;
  delete S.pay.owed[who]; S.dirty.pay = true;
  snsBank(pid, n, "Ad revenue while you were away: ", "留守の間の広告収入: ");
}

function snsReply(pid, p, text) {                            // -> the reply, or null
  var C = PHONE_CONFIG, s = snsWait(pid, "reply"), who = snsWho(pid), last = null, i;
  text = snsClean(text, C.SNS_REPLY_MAX);
  if (s) { snsWaitSay(pid, s); return null; }
  if (!text) { snsSay(pid, "The reply is empty.", "返信の内容が空です。", "#ff8080"); return null; }
  for (i = p.replies.length - 1; i >= 0 && !last; i--) if (p.replies[i].by !== who) last = p.replies[i].by;      // whoever wrote before
  var r = { id: ++p.rid, by: who, name: snsClean(pname(pid), 30) || "Player", text: text, time: Date.now() };
  p.replies.push(r);
  while (p.replies.length > C.SNS_MAX_REPLIES) p.replies.shift();
  snsStore().dirty[p.slot] = true;
  SNS_LAST["reply" + who] = Date.now();
  snsSay(pid, "Reply sent!", "返信しました!", "#80ff90");
  var author = p.by === who ? null : snsOnline(p.by), other = last && last !== p.by ? snsOnline(last) : null;
  if (author) { snsSay(author, pname(pid) + " replied to your post!", pname(pid) + " さんがあなたの投稿に返信しました!", "#a5e6a8"); pSound(author); }
  if (other) { snsSay(other, pname(pid) + " replied after you!", pname(pid) + " さんが、あなたの返信の後に返信しました!", "#a5e6a8"); pSound(other); }
  snsTouched(pid);
  return r;
}

// Something changed: everybody else who has the app open sees it with the next slow tick (twice per second)
function snsTouched(pid) { for (var k in PHONES) if (PHONES[k].app === "sns" && k !== String(pid) && PHONES[k].appState.sns) PHONES[k].appState.sns.touch = true; }

// ---- Writing in the chat --------------------------------------------------------------------
// PENDING_CHAT[pid] = { sns: "post", photo } or { sns: "reply", post: id }
function snsAsk(pid, w) {
  var s = snsWait(pid, w.sns);
  if (s) { snsWaitSay(pid, s); return false; }
  PENDING_CHAT[pid] = w;
  if (w.sns === "post") snsSay(pid, "Type your post in the chat (\"cancel\" = stop).", "チャットに投稿内容を入力してください（キャンセルは cancel）", "#ffd860");
  else snsSay(pid, "Type your reply in the chat (\"cancel\" = stop).", "チャットに返信内容を入力してください（キャンセルは cancel）", "#ffd860");
  return true;
}
function snsStop(pid) {
  var w = PENDING_CHAT[pid];
  if (!w || !w.sns) return;
  delete PENDING_CHAT[pid];
  snsSay(pid, "Cancelled. The chat is normal again.", "入力をやめました。チャットは普通に使えます。", "#b0bec5");
}
function snsChat(pid, w, message) {                          // the chat line that somebody was waiting for
  var ph = PHONES[pid], st = ph && ph.app === "sns" ? ph.appState.sns : null, word = String(message).trim().toLowerCase(), done = null;
  if (word === "cancel" || word === "キャンセル") { PENDING_CHAT[pid] = w; snsStop(pid); if (st) phoneRenderApp(ph); return; }
  if (w.sns === "post") {
    done = snsPost(pid, message, w.photo);
    if (done && st) { st.view = "feed"; st.tab = "new"; st.cur = done.id; st.photo = null; }
  } else {
    var p = snsGet(w.post);
    if (!p) { snsSay(pid, "That post was deleted.", "その投稿は削除されました。", "#ff8080"); if (st) { st.view = "feed"; phoneRenderApp(ph); } return; }
    done = snsReply(pid, p, message);
    if (done && st && st.post === p.id) st.rep = Math.max(0, p.replies.length - 2);
  }
  if (!done) PENDING_CHAT[pid] = w;                          // empty or too early: the next line counts
  if (st) phoneRenderApp(ph);
}

// ---- Drawing ------------------------------------------------------------------------------------
function snsWord(pid, w, jp, em) { var s = w + " " + jp; return jp && isJP(pid) && !lettersOn(pid) && snsEm(s) <= em ? s : w; }
// Button with real text. jp: added in Japanese when there is room. dx: the text starts further right (picture on the button)
function snsBtn(ui, x, y, w, h, color, ink, word, jp, prompt, id, dx) {
  if (lettersOn(ui.pid)) {                                   // block letters: short English words
    ui.button(x, y, w, h, color, prompt, id, null);
    ui.label(x, y, w, h, word.replace(/[()]/g, ""), pFace(color), id === "like" ? SNSC.gold : id === "reply" ? "#50e070" : "#ffffff", false, [x, y]);
    return;
  }
  var room = w * 0.92 - (dx || 0), s = snsWord(ui.pid, word, jp, room / 0.032), em = snsEm(s);
  ui.button(x, y, w, h, color, prompt, id, null);
  ui.line(x + (dx || 0) / 2, y, Math.min(h * 0.48, room / em), s, ink, "center", em);
}
function snsLine(ui, x, y, size, text, color, align) { ui.line(x, y, size, text, color, align || "left", snsEm(text)); }
function snsBox(ui, x, y, w, h, color, dz) { return ui.part(x, y, w, h, color, dz || 0, 0.008, color); }
function snsHeart(ui, x, y, s, color) {
  var H = [[-0.25, 0.22, 0.42, 0.36], [0.25, 0.22, 0.42, 0.36], [0, 0.02, 0.92, 0.3], [0, -0.2, 0.56, 0.24], [0, -0.38, 0.22, 0.2]], ph = PHONES[ui.pid];
  if (ph.max < 60 || phoneRoomFor(ph, 3) < H.length + 2) return;      // 2 more buttons and 3 texts come after it
  for (var i = 0; i < H.length; i++) ui.part(x + H[i][0] * s, y + H[i][1] * s, H[i][2] * s, H[i][3] * s, color, 0.014, 0.006, color, null, "like");
}
function snsFace(ui, name, x, y, s) {                        // color of the name with a small head
  snsBox(ui, x, y, s, s, authorColor(name), 0.004);
  if (ui.meshesLeft() < 30) return;
  snsBox(ui, x, y + s * 0.16, s * 0.34, s * 0.34, "#f4f6fa", 0.009); snsBox(ui, x, y - s * 0.26, s * 0.64, s * 0.3, "#f4f6fa", 0.009);
}
// Lines of a text from (x, y) down. Short texts get bigger letters
function snsText(ui, lines, y, most) {
  var em = 1, i, size;
  for (i = 0; i < lines.length; i++) em = Math.max(em, snsEm(lines[i]));
  size = Math.min(most, SNS_TW / em);
  for (i = 0; i < lines.length; i++) snsLine(ui, SNS_X0, y - size * 0.7 - i * size * 1.4, size, lines[i], SNSC.body);
  return lines.length * size * 1.4;
}
// Position bar on the right: how far down, how much there is
function snsBar(ui, i, n) {
  var top = 0.458, h = 0.78, k = Math.max(0.07, h / Math.max(1, n));
  snsBox(ui, 0.294, top - h / 2, 0.012, h, SNSC.off);
  if (n) snsBox(ui, 0.294, top - k / 2 - (h - k) * (n > 1 ? i / (n - 1) : 0), 0.016, k, SNSC.name, 0.006);
}
function snsMove(ui, up, down, en, jp) {                     // UP and DOWN; grey at the end of the list
  var t = ui.t, st = ui.state, key = up + "|" + down;
  if (st.moveKey === key) return;
  st.moveKey = key;
  camPart(ui, "move", function () {
    snsBtn(ui, -0.147, -0.39, 0.276, 0.098, up ? SNSC.btn : SNSC.off, up ? "#ffffff" : SNSC.offInk, "UP", "上へ", t("[UP] Previous " + en, "[UP] 上へ (前の" + jp + ")"), "up");
    snsBtn(ui, 0.147, -0.39, 0.276, 0.098, down ? SNSC.btn : SNSC.off, down ? "#ffffff" : SNSC.offInk, "DOWN", "下へ", t("[DOWN] Next " + en, "[DOWN] 下へ (次の" + jp + ")"), "down");
  });
}
// A photo with a white edge. h: height, labels: texts that are still to come
function snsPhoto(pid, ui, photo, x, y, h, labels, prompt, btn) {
  var ph = PHONES[pid], w = h * photo.w / photo.h, room;
  if (typeof drawPhoto !== "function") {                                         // no camera app: an empty frame that says so
    snsBox(ui, x, y, w + 0.014, h + 0.014, SNSC.reply); ui.line(x, y, 0.036, ui.t("(PHOTO)", "(写真)"), SNSC.dim); return;
  }
  snsBox(ui, x, y, w + 0.014, h + 0.014, "#e8ecf2");
  room = phoneRoomFor(ph, labels + 1);
  psafe(function () { drawPhoto(ui, photo, x, y, w, { tiles: ph, keep: ui.state.full ? 150 : 30, dz: 0.008, prompt: prompt, btn: btn, max: Math.max(1, room) }); }, null);
}
function snsTags(p) {                                        // date and tags of a post
  var s = snsDate(p.time), T = p.text.match(/[#＃][^\s#＃]+/g) || [], i;
  if (p.photo) { s += "  #PHOTO"; if (p.photo.filter && p.photo.filter !== "NORMAL") s += " #" + p.photo.filter; }
  for (i = 0; i < T.length && i < 3; i++) if (snsEm(s + " " + T[i]) < 17) s += " " + T[i];
  return s;
}
function snsHudText(L, ink, text, color) { var W = snsWrap(text, 24, 48); for (var i = 0; i < W.length; i++) { L.push(W[i]); ink[W[i]] = [color, 17]; } }

registerApp({
  id: "sns", name: "SNS", jp: "SNS", word: "SNS", wordJp: "SNS", iconColor: "#d6336c", icon: [0, 0.03, 0.72, 0.5, "#ffffff"], defaultInstalled: true, price: 0, core: true, closer: true, realText: true,
  description: "BLOXGRAM: posts, photos, likes, replies.", descJp: "BLOXGRAM: 投稿・写真・いいね・返信。",
  onEnter: function (ph) {
    var d = PD(ph.pid), photo = d.snsDraft, keep = d.snsKeep;
    d.snsDraft = null; d.snsKeep = null;
    ph.appState.sns = photo ? { view: "photo", photo: photo, direct: true, tab: "new", idx: 0 } : keep || { view: "feed", tab: "new", idx: 0 };
  },
  onLeave: function (ph) { snsStop(ph.pid); },
  render: function (pid, ui) {
    var st = ui.state, w = PENDING_CHAT[pid];
    if (!st.view) { st.view = "feed"; st.tab = "new"; }
    st.g = {}; st.moveKey = null; st.touch = false; st.full = true;
    snsBox(ui, 0, -0.008, 0.622, 1.126, SNSC.bg, -0.0065);
    if (w && w.sns) this.write(pid, ui, w); else this[st.view](pid, ui);
    st.full = false;
  },
  onTick: function (pid, ui) {                               // somebody else posted, liked or replied
    var st = ui.state, w = PENDING_CHAT[pid];
    if (!st.touch) return;
    st.touch = false;
    if (w && w.sns || !st.g) return;
    if (st.view === "feed") this.feedDraw(pid, ui, true);
    else if (st.view === "thread") { if (snsGet(st.post)) this.threadDraw(pid, ui); else ui.refresh(); }
  },

  // ---- Timeline: one post -----------------------------------------------------------------------
  feed: function (pid, ui) {
    snsBox(ui, SNS_CX, 0.068, 0.58, 0.78, SNSC.card, -0.002);
    snsBtn(ui, 0, -0.503, 0.57, 0.108, SNSC.post, "#ffffff", "+ POST", "投稿する", ui.t("[+ POST] Write a post, or post a photo", "[+ POST] 文字や写真を投稿する"), "post");
    this.feedDraw(pid, ui);
  },
  // Only what changes. same: the post on the screen stays when it is still the same one (its photo does not blink)
  feedDraw: function (pid, ui, same) {
    var st = ui.state, t = ui.t, L = snsList(st.tab), i = -1, k, p, was = st.shown, self = this;
    for (k = 0; k < L.length; k++) if (L[k].id === st.cur) i = k;
    if (i < 0) i = Math.max(0, Math.min(st.idx || 0, L.length - 1));      // that post is gone: the one at its place
    p = L[i] || null;
    st.idx = i; st.cur = p ? p.id : null;
    same = same && p && was === p.id && st.g.body;
    st.shown = st.cur;
    if (!same) camPart(ui, "body", null);
    camPart(ui, "top", function () {
      var tab = function (id, x, w, word, jp, prompt) { var on = st.tab === id; snsBtn(ui, x, 0.508, w, 0.075, on ? SNSC.post : SNSC.reply, on ? "#ffffff" : SNSC.dim, word, jp, prompt, "tab:" + id); };
      tab("new", -0.216, 0.17, "NEW", "新着", t("[NEW] Newest posts first", "[NEW] 新しい順"));
      tab("hot", -0.038, 0.17, "HOT", "人気", t("[HOT] Most likes first", "[HOT] いいねが多い順"));
      snsLine(ui, 0.298, 0.508, 0.034, "POST " + (p ? i + 1 : 0) + " / " + L.length, SNSC.dim, "right");
      snsBar(ui, i, L.length);
    });
    snsMove(ui, i > 0, i < L.length - 1, "post", "投稿");
    camPart(ui, "acts", p ? function () { self.acts(pid, ui, p); } : null);
    if (!same) camPart(ui, "body", function () { if (p) self.body(pid, ui, p); else self.none(pid, ui); });
    this.feedHud(pid, ui, p, i, L.length);
  },
  none: function (pid, ui) {
    var L = ui.t(["No posts yet", "Be the first one: + POST"], ["まだ投稿がありません", "+ POST で最初の投稿をしよう"]);
    snsLine(ui, SNS_CX, 0.15, 0.048, L[0], SNSC.body, "center"); snsLine(ui, SNS_CX, 0.06, 0.036, L[1], SNSC.name, "center");
  },
  body: function (pid, ui, p) {
    var photo = p.photo, lines = snsFit(p.text, photo ? 6 : 10), top = 0.372, h = 0.55, y = top;
    snsFace(ui, p.name, -0.258, 0.414, 0.06);
    snsLine(ui, -0.215, 0.414, Math.min(0.044, 0.47 / snsEm(p.name)), p.name, SNSC.name);
    if (photo) {
      var ph = Math.min(0.355, h - 0.02 - lines.length * SNS_TW / SNS_EM * 1.42), why = typeof realPhotoWhyNot === "function" ? realPhotoWhyNot(pid, photo) : null;
      snsPhoto(pid, ui, photo, SNS_CX, top - 0.007 - ph / 2, ph, lines.length + 6, why || ui.t("[REAL PHOTO] Full screen", "[REAL PHOTO] 本物の画面を全画面で見る"), "photo");
      y = top - ph - 0.026;
    } else if (p.pic) { snsLine(ui, SNS_X0, top - 0.02, 0.032, ui.t("(The photo could not be saved.)", "(写真は保存できませんでした)"), SNSC.dim); y = top - 0.05; }
    snsText(ui, lines, y, lines.length < 2 ? 0.056 : lines.length < 3 ? 0.048 : 0.042);
    snsLine(ui, SNS_X0, -0.204, 0.031, snsTags(p), SNSC.dim);
  },
  acts: function (pid, ui, p) {                              // LIKE, REPLY and, on the own post, DELETE
    var st = ui.state, t = ui.t, who = snsWho(pid), mine = p.by === who, liked = p.likes.indexOf(who) >= 0, n = snsLikes(p), w = mine ? 0.186 : 0.274, y = -0.272, h = 0.086, x = SNS_X0 - 0.004 + w / 2, sure = st.sure === "p" + p.id;
    snsBtn(ui, x, y, w, h, liked ? "#8c1f3a" : "#3a2230", liked ? SNSC.gold : SNSC.like, "LIKE (" + n + ")", "いいね", liked ? t("[LIKE] " + n + "  (click = take it back)", "[LIKE] いいね " + n + " 件 (もう一度で取り消し)") : t("[LIKE] " + n, "[LIKE] いいね " + n + " 件"), "like", mine ? 0.044 : 0.05);
    if (!lettersOn(pid)) snsHeart(ui, x - w / 2 + (mine ? 0.023 : 0.034), y, mine ? 0.032 : 0.04, liked ? SNSC.gold : SNSC.like);
    x += w + 0.008;
    snsBtn(ui, x, y, w, h, "#24402c", SNSC.rname, "REPLY (" + p.replies.length + ")", "返信", t("[REPLY] Read and write replies: " + p.replies.length, "[REPLY] 返信を読む・書く: " + p.replies.length + " 件"), "reply");
    if (mine) snsBtn(ui, x + w / 2 + 0.086, y, 0.156, h, sure ? "#e02828" : SNSC.del, sure ? "#ffffff" : SNSC.delInk, sure ? "SURE?" : "DELETE", "", sure ? t("[DELETE] Click again to delete", "[DELETE] もう一度クリックで削除") : t("[DELETE] Your post", "[DELETE] 自分の投稿を削除"), "del");
  },
  feedHud: function (pid, ui, p, i, n) {
    var t = ui.t, L = ["BLOXGRAM   " + (ui.state.tab === "hot" ? t("HOT", "HOT 人気") : t("NEW", "NEW 新着")) + "   POST " + (p ? i + 1 : 0) + " / " + n], ink = {}, B = PHONE_CONFIG.SNS_BONUS, a, b;
    ink[L[0]] = [SNSC.dim, 15];
    if (p) {
      L.push(a = p.name + "   " + snsDate(p.time)); ink[a] = [SNSC.name, 18];
      snsHudText(L, ink, p.text, SNSC.body);
      L.push(b = "LIKE " + snsLikes(p) + "   REPLY " + p.replies.length); ink[b] = [SNSC.like, 17];
      if (p.by === snsWho(pid) && p.paid < B.length) L.push(t("Ad revenue at " + B[p.paid][0] + " likes: +" + B[p.paid][1], "いいね " + B[p.paid][0] + " 件で広告収入 +" + B[p.paid][1]));
    } else L.push(t("No posts yet.", "まだ投稿がありません。"));
    ui.hud(L, p && snsHudPhoto(p.photo), ink);
  },

  // ---- Replies of a post -----------------------------------------------------------------------
  thread: function (pid, ui) {
    var st = ui.state, t = ui.t, p = snsGet(st.post);
    if (!p) { st.view = "feed"; this.feed(pid, ui); return; }
    var L = snsFit(p.text || t("(photo)", "(写真)"), 2);
    snsBtn(ui, -0.205, 0.508, 0.19, 0.075, SNSC.btn, "#ffffff", "BACK", "戻る", t("[BACK] Timeline", "[BACK] タイムラインに戻る"), "tl");
    snsBox(ui, 0, 0.384, 0.604, 0.15, SNSC.card, -0.002);
    snsBox(ui, -0.296, 0.384, 0.012, 0.15, SNSC.name, 0.002);
    snsLine(ui, -0.277, 0.43, 0.034, snsCut(p.name, 15), SNSC.name);
    for (var i = 0; i < L.length; i++) snsLine(ui, -0.277, 0.382 - i * 0.045, 0.0335, L[i], SNSC.body);
    snsBtn(ui, 0, -0.503, 0.57, 0.108, "#1f7a3e", "#ffffff", "+ WRITE REPLY", "返信を書く", t("[+ WRITE REPLY] Type it in the chat", "[+ WRITE REPLY] チャットに入力して返信する"), "write");
    this.threadDraw(pid, ui);
  },
  threadDraw: function (pid, ui) {
    var st = ui.state, t = ui.t, p = snsGet(st.post), R = p.replies, n = R.length, i = st.rep = Math.max(0, Math.min(st.rep || 0, n - 1)), who = snsWho(pid), left = PHONE_CONFIG.MAX_LABELS - 12;
    camPart(ui, "list", null);
    camPart(ui, "top", function () {
      snsLine(ui, 0.298, 0.508, 0.036, "REPLY " + (n ? i + 1 : 0) + " / " + n, SNSC.dim, "right");
      var top = 0.302, h = 0.624, k = Math.max(0.07, h / Math.max(1, n));
      snsBox(ui, 0.294, top - h / 2, 0.012, h, SNSC.off);
      if (n) snsBox(ui, 0.294, top - k / 2 - (h - k) * (n > 1 ? i / (n - 1) : 0), 0.016, k, SNSC.rname, 0.006);
    });
    snsMove(ui, i > 0, i < n - 1, "reply", "返信");
    camPart(ui, "list", function () {
      if (!n) { snsLine(ui, SNS_CX, 0.03, 0.044, t("No replies yet", "まだ返信がありません"), SNSC.body, "center"); return; }
      for (var k = 0; k < 2 && R[i + k]; k++) {
        var r = R[i + k], top = 0.302 - k * 0.318, L = snsFit(r.text, 5), mine = r.by === who || p.by === who, sure = st.sure === "r" + r.id, size = SNS_TW / Math.max(SNS_EM, snsEm(L[0]));
        for (var q = 0; q < L.length; q++) size = Math.min(size, SNS_TW / snsEm(L[q]));
        snsBox(ui, SNS_CX, top - 0.153, 0.58, 0.306, SNSC.reply, -0.002);
        snsFace(ui, r.name, -0.264, top - 0.038, 0.046);
        var nm = snsCut(r.name, mine ? 9.5 : 13);
        snsLine(ui, -0.232, top - 0.038, 0.036, nm, SNSC.rname);
        for (q = 0; q < L.length; q++) snsLine(ui, SNS_X0, top - 0.092 - q * 0.0475, size, L[q], SNSC.body);
        left -= L.length + 1 + (mine ? 1 : 0);
        if (mine) snsBtn(ui, 0.196, top - 0.038, 0.144, 0.06, sure ? "#e02828" : SNSC.del, sure ? "#ffffff" : SNSC.delInk, sure ? "SURE?" : "DELETE", "", sure ? t("[DELETE] Click again to delete", "[DELETE] もう一度クリックで削除") : t("[DELETE] This reply", "[DELETE] この返信を削除"), "rdel:" + r.id);
        if (left > 6 && L.length < 5) { left--; snsLine(ui, SNS_X1, top - 0.282, 0.028, snsDate(r.time), SNSC.dim, "right"); }
      }
    });
    var L = ["REPLY " + (n ? i + 1 : 0) + " / " + n], ink = {}, a;
    ink[L[0]] = [SNSC.dim, 15];
    L.push(a = p.name + "   " + snsDate(p.time)); ink[a] = [SNSC.name, 18];
    snsHudText(L, ink, p.text || t("(photo)", "(写真)"), SNSC.body);
    L.push("--------");
    for (var k = 0; k < 2 && R[i + k]; k++) { L.push(a = R[i + k].name + "  " + snsDate(R[i + k].time)); ink[a] = [SNSC.rname, 17]; snsHudText(L, ink, R[i + k].text, SNSC.body); }
    if (!n) L.push(t("No replies yet.", "まだ返信がありません。"));
    ui.hud(L, null, ink);
  },

  // ---- New post: text or photo ------------------------------------------------------------------
  compose: function (pid, ui) {
    var t = ui.t, n = snsPhotos(pid).length, cam = !!APP_REGISTRY.camera && appOwned(pid, "camera");
    this.head(ui, "NEW POST", "新規投稿");
    snsBtn(ui, 0, 0.315, 0.57, 0.17, SNSC.post, "#ffffff", "TEXT POST", "文字で投稿", t("[TEXT POST] Type it in the chat", "[TEXT POST] チャットに入力して投稿する"), "text");
    snsLine(ui, 0, 0.195, 0.034, t("Type it in the chat", "チャットに書いた文が投稿になります"), SNSC.dim, "center");
    snsBtn(ui, 0, 0.045, 0.57, 0.17, n ? "#b32860" : SNSC.off, n ? "#ffffff" : SNSC.offInk, "PHOTO POST", "写真で投稿", n ? t("[PHOTO POST] Choose one of your " + n + " photos", "[PHOTO POST] アルバムの写真 " + n + " 枚から選ぶ") : t("[PHOTO POST] You have no photos yet", "[PHOTO POST] 写真がまだありません"), "pick");
    snsLine(ui, 0, -0.075, 0.034, n ? t("Choose from " + n + " photo(s)", "アルバムの写真 " + n + " 枚から選べます") : t("No photos yet", "写真がまだありません"), SNSC.dim, "center");
    if (cam) snsBtn(ui, 0, -0.215, 0.57, 0.12, SNSC.btn, "#ffffff", "CAMERA", "写真を撮る", t("[CAMERA] Take a photo", "[CAMERA] 写真を撮る"), "camera");
    ui.hud([t("New post", "新しい投稿"), t("TEXT POST: the next chat line is posted", "TEXT POST: チャットに書いた文が投稿されます"), t("PHOTO POST: a photo with a text", "PHOTO POST: 写真に文を付けて投稿"), t("One post every " + PHONE_CONFIG.SNS_POST_COOLDOWN_MS / 1000 + " seconds", "投稿は " + PHONE_CONFIG.SNS_POST_COOLDOWN_MS / 1000 + " 秒に1回まで")]);
  },
  head: function (ui, word, jp) {                            // BACK and the title
    snsBtn(ui, -0.205, 0.508, 0.19, 0.075, SNSC.btn, "#ffffff", "BACK", "戻る", ui.t("[BACK]", "[BACK] 戻る"), "tl");
    snsLine(ui, 0.298, 0.508, 0.038, ui.t(word, jp), SNSC.name, "right");
  },
  choice: function (pid, st) {                               // photos to choose from, the one from POST TO SNS first when it is not in the album
    var L = snsPhotos(pid), i;
    if (st.photo) { for (i = 0; i < L.length; i++) if (L[i].id === st.photo.id) return { L: L, i: i }; L = [st.photo].concat(L); }
    return { L: L, i: 0 };
  },
  photo: function (pid, ui) {
    var st = ui.state, t = ui.t, C = this.choice(pid, st), p = C.L[C.i], n = C.L.length;
    if (!p) { st.view = "compose"; this.compose(pid, ui); return; }
    st.photo = p;
    this.head(ui, "PHOTO " + (C.i + 1) + " / " + n, "PHOTO " + (C.i + 1) + " / " + n);
    if (n > 1) {
      snsBtn(ui, -0.147, -0.03, 0.276, 0.09, SNSC.btn, "#ffffff", "PREV", "前へ", t("[PREV] Newer photo", "[PREV] 前の写真"), "newer");
      snsBtn(ui, 0.147, -0.03, 0.276, 0.09, SNSC.btn, "#ffffff", "NEXT", "次へ", t("[NEXT] Older photo", "[NEXT] 次の写真"), "older");
    }
    snsLine(ui, 0, 0.052, 0.03, snsCut(snsDate(p.time) + (p.filter ? "  #" + p.filter : ""), 18), SNSC.dim, "center");
    snsBtn(ui, 0, -0.17, 0.57, 0.135, "#b32860", "#ffffff", "WRITE CAPTION", "文を付ける", t("[WRITE CAPTION] Type a text in the chat, then it is posted", "[WRITE CAPTION] チャットに文を入力して、写真と一緒に投稿する"), "cap");
    snsBtn(ui, 0, -0.315, 0.57, 0.115, SNSC.post, "#ffffff", "PHOTO ONLY", "写真だけ投稿", t("[PHOTO ONLY] Post it without a text", "[PHOTO ONLY] 文なしで、すぐに投稿する"), "only");
    snsPhoto(pid, ui, p, 0, 0.27, 0.37, 18, t("This photo", "この写真"), null);
    var L = [t("Post this photo", "この写真を投稿"), snsDate(p.time)], ink = {};
    ink[L[0]] = [SNSC.name, 18];
    ui.hud(L, snsHudPhoto(p), ink);
  },

  // ---- Waiting for the chat ------------------------------------------------------------------------
  write: function (pid, ui, w) {
    var t = ui.t, p = w.sns === "reply" ? snsGet(w.post) : null, y = 0.36, L, i;
    snsLine(ui, 0, 0.508, 0.042, p ? t("REPLY", "返信を書く") : t("NEW POST", "新規投稿"), SNSC.name, "center");
    snsBox(ui, 0, 0.055, 0.604, 0.8, SNSC.card, -0.002);
    L = w.sns === "reply" ? t(["Type your reply", "in the chat"], ["チャットに返信内容を", "入力してください"]) : t(["Type your post", "in the chat"], ["チャットに投稿内容を", "入力してください"]);
    if (w.photo) y = 0.03;
    for (i = 0; i < 2; i++) snsLine(ui, 0, y - i * 0.072, 0.052, L[i], SNSC.gold, "center");
    snsLine(ui, 0, y - 0.155, 0.037, t("\"cancel\" = stop", "キャンセルは cancel"), SNSC.body, "center");
    if (!w.photo) snsLine(ui, 0, y - 0.215, 0.032, t("It is not sent to the chat", "みんなのチャットには流れません"), SNSC.dim, "center");
    if (p) {
      snsLine(ui, -0.277, 0.055, 0.036, snsCut(p.name, 14), SNSC.name);
      L = snsFit(p.text || t("(photo)", "(写真)"), 4);
      for (i = 0; i < L.length; i++) snsLine(ui, -0.277, 0.0 - i * 0.05, 0.0335, L[i], SNSC.body);
    }
    snsBtn(ui, 0, -0.455, 0.57, 0.13, "#b42a2a", "#ffffff", "CANCEL", "やめる", t("[CANCEL] Stop writing", "[CANCEL] 入力をやめる"), "cancel");
    if (w.photo) snsPhoto(pid, ui, w.photo, 0, 0.268, 0.34, 10, t("This photo", "この写真"), null);
    var H = [w.sns === "reply" ? t("Type your reply in the chat now", "チャットに返信内容を入力してください") : t("Type your post in the chat now", "チャットに投稿内容を入力してください"), t("(\"cancel\" = stop)", "（キャンセルは cancel）")], ink = {};
    ink[H[0]] = [SNSC.gold, 19];
    ui.hud(H, snsHudPhoto(w.photo), ink);
  },

  onClick: function (pid, btn, ui) {
    var st = ui.state, sure = st.sure, w = PENDING_CHAT[pid], p, L, i, id;
    st.sure = null;
    if (w && w.sns) { if (btn === "cancel") snsStop(pid); return true; }
    if (st.view === "feed") {
      L = snsList(st.tab); p = snsGet(st.cur);
      if (btn.indexOf("tab:") === 0) { st.tab = btn.slice(4); st.idx = 0; L = snsList(st.tab); st.cur = L.length ? L[0].id : null; this.feedDraw(pid, ui); return false; }      // a tab: from the top
      if (btn === "up" || btn === "down") {
        for (i = 0; i < L.length && L[i].id !== st.cur;) i++;
        i += btn === "up" ? -1 : 1;
        if (i < 0 || i >= L.length) return false;
        st.idx = i; st.cur = L[i].id; this.feedDraw(pid, ui);
        return false;
      }
      if (btn === "post") { st.view = "compose"; st.photo = null; st.direct = false; return true; }
      if (!p) return true;                                   // it was deleted a moment ago
      if (btn === "like") { snsLike(pid, p); this.feedDraw(pid, ui, true); return false; }
      if (btn === "reply") { st.view = "thread"; st.post = p.id; st.rep = 0; return true; }
      if (btn === "photo" && p.photo && typeof openRealPhoto === "function") {
        var why = realPhotoWhyNot(pid, p.photo);
        if (why) { pmsg(pid, "[SNS] " + why, "#ffb060"); return false; }
        PD(pid).snsKeep = { view: "feed", tab: st.tab, idx: st.idx, cur: st.cur };
        openRealPhoto(pid, p.photo, { back: "sns" });
        return false;
      }
      if (btn === "del" && p.by === snsWho(pid)) {
        if (sure !== "p" + p.id) { st.sure = "p" + p.id; this.feedDraw(pid, ui, true); return false; }
        snsDrop(p); snsSay(pid, "Post deleted.", "投稿を削除しました。", "#ffb060"); snsTouched(pid);
        this.feedDraw(pid, ui);
        return false;
      }
      return false;
    }
    if (btn === "tl") { st.view = st.view === "photo" && !st.direct ? "compose" : "feed"; st.photo = null; return true; }
    if (st.view === "thread") {
      p = snsGet(st.post);
      if (!p) return true;
      if (btn === "up" || btn === "down") {
        i = (st.rep || 0) + (btn === "up" ? -1 : 1);
        if (i < 0 || i >= p.replies.length) return false;
        st.rep = i; this.threadDraw(pid, ui);
        return false;
      }
      if (btn === "write") return snsAsk(pid, { sns: "reply", post: p.id });
      if (btn.indexOf("rdel:") === 0) {
        id = Number(btn.slice(5));
        for (i = 0; i < p.replies.length && p.replies[i].id !== id;) i++;
        if (i >= p.replies.length || p.replies[i].by !== snsWho(pid) && p.by !== snsWho(pid)) return true;
        if (sure !== "r" + id) { st.sure = "r" + id; this.threadDraw(pid, ui); return false; }
        p.replies.splice(i, 1); snsStore().dirty[p.slot] = true;
        snsSay(pid, "Reply deleted.", "返信を削除しました。", "#ffb060"); snsTouched(pid);
        this.threadDraw(pid, ui);
      }
      return false;
    }
    if (btn === "text") return snsAsk(pid, { sns: "post", photo: null });
    if (btn === "camera") { ui.open("camera"); return false; }
    if (btn === "pick") {
      if (!snsPhotos(pid).length) { snsSay(pid, "You have no photos yet. Take one with CAMERA.", "写真がまだありません。CAMERA で撮影できます。", "#ffb060"); return false; }
      st.view = "photo"; st.photo = null;
      return true;
    }
    if (st.view !== "photo" || !st.photo) return false;
    if (btn === "newer" || btn === "older") { L = this.choice(pid, st); st.photo = L.L[(L.i + (btn === "older" ? 1 : L.L.length - 1)) % L.L.length]; return true; }
    if (btn === "cap") return snsAsk(pid, { sns: "post", photo: st.photo });
    if (btn === "only") { p = snsPost(pid, "", st.photo); if (p) { st.view = "feed"; st.tab = "new"; st.cur = p.id; st.photo = null; } return !!p; }
    return false;
  }
});
