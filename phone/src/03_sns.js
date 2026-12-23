// ============================================================================
// 03_sns.js  -  SNS: posts, photos and videos of the CAMERA, likes, replies, impressions (IMP)
// ----------------------------------------------------------------------------
//   feed      one post fills the screen. UP / DOWN = one post further, NEW (newest first) / HOT (most likes) / VIEWS (most IMP).
//             A video plays by itself while its post is on the screen (03_video.js)
//   thread    REPLY: the post in short, its replies (own UP / DOWN), + WRITE REPLY, DELETE
//   compose   + POST: text, or a photo or a video of the album with a text
//   write     waiting for the next chat line of the player (it is not sent to the chat)
// Posts belong to the world: they are saved with api.setLobbyDbValue, one key per post and one per photo.
// Who wrote or liked something is remembered with api.getPlayerDbId (stays the same after leaving).
// All text on this screen is real text (name tags, Japanese too) in every text mode, wrapped by snsWrap.
// When somebody scrolls or likes, only the parts of the screen that change are made again (camPart).
//
// post: { id, by, name, text, time, type: "text" / "photo" / "video", pic: 0 / 1 / 2, photo, video, likes: [who], more, paid,
//         impressions, viewedBy: { who: 1 }, ipaid, replies: [{ id, by, name, text, time }], rid, slot }
// ============================================================================
var SNSC = { bg: "#141820", card: "#1e2530", reply: "#263040", name: "#4fc3f7", body: "#ffffff", rname: "#81c784", dim: "#dbe5ec", like: "#ff5252", gold: "#ffd740",
             btn: "#33425c", off: "#222a36", offInk: "#b4bfcb", post: "#1f66c8", del: "#5c2430", delInk: "#ffc4c4" };
var SNS_X0 = -0.288, SNS_X1 = 0.264, SNS_CX = -0.012, SNS_TW = SNS_X1 - SNS_X0;      // left and right end of the text, middle of the card
var SNS_BIG = 0.066;                                         // biggest letters on a button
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
function snsDate(ms, pid) { return phoneDate(ms, pid).slice(5); }      // in the time zone of the reader

// ---- Photos of the camera app (everything works without it) ---------------------------
function snsPhotos(pid) { return typeof getPlayerPhotos === "function" ? psafe(function () { return getPlayerPhotos(pid); }, []) || [] : []; }
function snsPhotoGood(p) { return !!p && typeof photoOk === "function" && !!psafe(function () { return photoOk(p); }, false); }
// Videos (03_video.js): in the album of the player / of a post. The frames of a post are unpacked when it is shown for the first time
function snsVideos(pid) { return typeof getPlayerVideos === "function" ? psafe(function () { return getPlayerVideos(pid); }, []) || [] : []; }
function snsVideo(p) {
  if (p.video && !p.vok) { p.vok = typeof vidOk === "function" && psafe(function () { return vidOk(p.video); }, false) === true; if (!p.vok) p.video = null; }
  return p.video || null;
}
function snsIsVideo(x) { return !!x && x.type === "video"; }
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
  if (p.video) {
    vidSaveAny(p.video, function (v) { return snsSave(key, snsVideoCode(p, v)); });
    return;
  }
  for (var k = 48; !snsSave(key, q) && k >= 24; k -= 24) if (q.w > k && typeof photoSmall === "function") {
    var s = photoSmall(p.photo, k);
    q = snsPhotoCopy(p.photo); q.post = p.id; q.w = s.w; q.h = s.h; q.pal = s.pal; q.px = s.px;
  }
}
function snsVideoCode(p, v) { var o = vidCode(v); o.post = p.id; return o; }
function snsStore() {
  if (SNS) return SNS;
  var C = PHONE_CONFIG, i, pay = snsRead(C.DB_SNS_PAY) || {};
  SNS = { posts: [], seq: 0, pay: { day: pay.day || 0, got: pay.got || {}, imp: pay.imp || {}, owed: pay.owed || {} }, dirty: {} };
  for (i = 0; i < C.SNS_MAX_POSTS; i++) {
    var p = snsRead(C.DB_SNS_POST + i), f = null;
    if (!p || !p.id || typeof p.text !== "string") continue;
    if (p.pic) f = snsRead(C.DB_SNS_PHOTO + i);
    p.photo = p.pic === 1 && f && f.post === p.id && snsPhotoGood(f) ? f : null;
    p.video = p.pic === 2 && f && f.post === p.id && snsIsVideo(f) ? f : null;
    p.type = p.pic === 2 ? "video" : p.pic ? "photo" : "text";
    p.impressions = p.impressions || 0; p.ipaid = p.ipaid || 0; p.viewedBy = snsViewers(p.viewedBy);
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
    snsSave(PHONE_CONFIG.DB_SNS_POST + k, p && { id: p.id, by: p.by, name: p.name, text: p.text, time: p.time, pic: p.pic, likes: p.likes, more: p.more, paid: p.paid, replies: p.replies, rid: p.rid, impressions: p.impressions, viewedBy: Object.keys(p.viewedBy).join(","), ipaid: p.ipaid });
  }
}
function snsGet(id) { var L = snsStore().posts; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
function snsLikes(p) { return p.likes.length + p.more; }
function snsList(tab) {
  var L = snsStore().posts.slice();
  if (tab === "views") L.sort(function (a, b) { return b.impressions - a.impressions || snsLikes(b) - snsLikes(a) || b.id - a.id; });
  if (tab === "hot") L.sort(function (a, b) { return snsLikes(b) - snsLikes(a) || b.replies.length - a.replies.length || b.id - a.id; });
  return L;
}
// The list as this player sees it. VIEWS keeps its order until the tab is pressed again: looking at a post changes the numbers
function snsTabList(st) {
  if (st.tab !== "views") { st.order = null; return snsList(st.tab); }
  if (!st.order) { st.order = snsList("views").map(function (p) { return p.id; }); }
  var L = [], S = snsStore().posts, i, p;
  for (i = 0; i < st.order.length; i++) if ((p = snsGet(st.order[i]))) L.push(p);
  for (i = 0; i < S.length; i++) if (st.order.indexOf(S[i].id) < 0) { st.order.push(S[i].id); L.push(S[i]); }
  return L;
}
// ---- IMP (impressions): how many players had the post on their screen. viewedBy: { short code of the player: 1 } ----
function snsCode(who) {                                      // the account id is long, 40 posts x 300 of them would be too much to save
  var a = 5381, b = 52711, i, s = String(who);
  for (i = 0; i < s.length; i++) { a = (a * 33 + s.charCodeAt(i)) % 4294967296; b = (b * 31 + s.charCodeAt(i) * 7) % 2147483647; }
  return "u" + a.toString(36) + (b % 1296).toString(36);
}
function snsViewers(v) {
  var o = {}, L = typeof v === "string" ? v.split(",") : [], i;
  if (v && typeof v === "object") return v;
  for (i = 0; i < L.length; i++) if (L[i]) o[L[i]] = 1;
  return o;
}
function snsSeen(pid, p) {                                   // true: this player is new here, IMP +1
  var code = snsCode(snsWho(pid)), S = snsStore(), B = PHONE_CONFIG.SNS_IMP_BONUS, K;
  if (p.viewedBy[code]) return false;
  p.viewedBy[code] = 1; p.impressions++;
  K = Object.keys(p.viewedBy);
  if (K.length > PHONE_CONFIG.SNS_VIEW_KEEP) delete p.viewedBy[K[0]];
  S.dirty[p.slot] = true;
  for (; p.ipaid < B.length && p.impressions >= B[p.ipaid][0]; p.ipaid++) snsPay(p, B[p.ipaid][0], B[p.ipaid][1], true);
  for (var k in PHONES) if (PHONES[k].app === "sns" && PHONES[k].appState.sns) PHONES[k].appState.sns.imp = true;      // the number on every screen that shows it
  return true;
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
  if (snsIsVideo(photo) && !(typeof vidOk === "function" && vidOk(photo))) { snsSay(pid, "This video cannot be posted.", "この動画は投稿できません。", "#ff8080"); return null; }
  if (!text && !photo) { snsSay(pid, "The post is empty.", "投稿の内容が空です。", "#ff8080"); return null; }
  while (S.posts.length >= C.SNS_MAX_POSTS) snsDrop(S.posts[S.posts.length - 1]);      // the oldest one makes room
  var video = snsIsVideo(photo) ? photo : null, V = video ? S.posts.filter(function (q) { return q.pic === 2; }) : [];
  while (video && V.length >= C.SNS_MAX_VIDEOS) snsDrop(V.pop());      // videos need much room: fewer of them
  for (i = 0; i < S.posts.length; i++) used[S.posts[i].slot] = true;
  for (i = 0; used[i];) i++;
  var p = { id: ++S.seq, by: snsWho(pid), name: snsClean(pname(pid), 30) || "Player", text: text, time: Date.now(), type: video ? "video" : photo ? "photo" : "text", pic: video ? 2 : photo ? 1 : 0, photo: photo && !video ? snsPhotoCopy(photo) : null, video: video ? vidCopy(video) : null, vok: !!video,
            likes: [], more: 0, paid: 0, replies: [], rid: 0, impressions: 0, viewedBy: {}, ipaid: 0, slot: i };
  if (p.photo) p.photo.post = p.id;
  if (p.pic) snsSavePhoto(p);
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
    if (author && !told[who]) { snsSay(author, pname(pid) + " liked your post!", pname(pid) + " さんがあなたの投稿にいいねしました!", "#ff9ab0"); pSound(author); phoneNotify(author, "sns", pname(pid), tl(author, "liked your post", "投稿にいいねしました")); }
    told[who] = true;                                        // like, undo, like again: told only once
    for (var B = PHONE_CONFIG.SNS_BONUS; p.paid < B.length && snsLikes(p) >= B[p.paid][0]; p.paid++) snsPay(p, B[p.paid][0], B[p.paid][1]);
  }
  snsTouched(pid);
  return i < 0;
}
// Ad revenue: into the bank of the author. Not online: it waits until the next visit
// n: likes, or IMP when imp is true (each kind has its own limit per day)
function snsPay(p, n, coins, imp) {
  var S = snsStore(), P = S.pay, day = Math.floor(Date.now() / 86400000), pid = snsOnline(p.by), en, jp, got;
  if (P.day !== day) { P.day = day; P.got = {}; P.imp = {}; }
  got = imp ? P.imp : P.got;
  coins = Math.min(coins, Math.max(0, (imp ? PHONE_CONFIG.SNS_IMP_DAY_MAX : PHONE_CONFIG.SNS_BONUS_DAY_MAX) - (got[p.by] || 0)));
  S.dirty.pay = true;
  en = imp ? "Your " + (p.type === "text" ? "post" : p.type) + " hit " + n + " IMP! " : n + " likes! ";
  jp = imp ? "あなたの" + (p.type === "video" ? "動画" : p.type === "photo" ? "写真" : "投稿") + "が " + n + " IMP に到達! " : "いいね " + n + " 件! ";
  if (!coins) { if (pid) snsSay(pid, en + "(Today's ad revenue is at its limit.)", jp + "(今日の広告収入は上限です)", "#ffd860"); return; }
  got[p.by] = (got[p.by] || 0) + coins;
  if (pid && imp) snsBank(pid, coins, en, jp);
  else if (pid) snsBank(pid, coins, "Ad revenue for " + n + " likes: ", "いいね " + n + " 件の広告収入: ");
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
  if (author) { snsSay(author, pname(pid) + " replied to your post!", pname(pid) + " さんがあなたの投稿に返信しました!", "#a5e6a8"); pSound(author); phoneNotify(author, "sns", pname(pid), text); }
  if (other) { snsSay(other, pname(pid) + " replied after you!", pname(pid) + " さんが、あなたの返信の後に返信しました!", "#a5e6a8"); pSound(other); phoneNotify(other, "sns", pname(pid), text); }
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
  snsSay(pid, "No answer? Use the command  /post your text", "反応しないときは、コマンド  /post 文章  でも送れます");
  return true;
}
function snsStop(pid) {
  var w = PENDING_CHAT[pid];
  if (!w || !w.sns) return;
  delete PENDING_CHAT[pid];
  snsSay(pid, "Cancelled. The chat is normal again.", "入力をやめました。チャットは普通に使えます。", "#b0bec5");
}
// From the chat, or "/post text" when the chat does not answer. Nothing typed gets lost without a word
function snsTyped(pid, w, message) {
  if (psafe(function () { snsChat(pid, w, message); return true; }, false)) return;
  PENDING_CHAT[pid] = w;
  snsSay(pid, "That did not work. Please send it again.", "うまくいきませんでした。もう一度送ってください。", "#ff8080");
}
function snsCommand(pid, text) {
  var w = PENDING_CHAT[pid], wait = w && w.sns;
  if (!text) { snsSay(pid, "/post your text", "/post 文章   と入力すると投稿できます"); return; }
  delete PENDING_CHAT[pid];
  snsTyped(pid, wait ? w : { sns: "post", photo: null }, text);
  if (!wait) delete PENDING_CHAT[pid];
}
function snsChat(pid, w, message) {                          // the chat line that somebody was waiting for
  var ph = PHONES[pid], st = ph && ph.app === "sns" ? ph.appState.sns : null, word = String(message).trim().toLowerCase(), done = null;
  if (word === "cancel" || word === "キャンセル") { PENDING_CHAT[pid] = w; snsStop(pid); if (st) phoneRenderApp(ph); return; }
  if (w.sns === "post") {
    done = snsPost(pid, message, w.photo);
    if (done && st) { st.view = "feed"; st.tab = "new"; st.cur = done.id; st.photo = null; if (snsRealAfter(pid, done)) return; }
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
function snsWord(pid, w, jp) { return jp && isJP(pid) ? jp : w; }      // one word in the language of the player, as big as the button allows
// Button with real text. jp: the word in Japanese. dx: the text starts further right (picture on the button)
function snsBtn(ui, x, y, w, h, color, ink, word, jp, prompt, id, dx) {
  if (lettersOn(ui.pid)) {                                   // block letters: short English words
    ui.button(x, y, w, h, color, prompt, id, null);
    ui.label(x, y, w, h, word.replace(/[()]/g, ""), pFace(color), id === "like" ? SNSC.gold : id === "reply" ? "#50e070" : "#ffffff", false, [x, y]);
    return;
  }
  var room = w * 0.94 - (dx || 0), s = snsWord(ui.pid, word, jp), em = snsEm(s);
  var id2 = ui.button(x, y, w, h, color, prompt, id, null);
  ui.line(x + (dx || 0) / 2, y, Math.min(h * 0.62, SNS_BIG, room / em), s, ink, "center", em);
  promptShort(PHONES[ui.pid], PMESH[id2]);
}
function snsLine(ui, x, y, size, text, color, align) { ui.line(x, y, size, text, color, align || "left", snsEm(text)); }
function snsBox(ui, x, y, w, h, color, dz) { return ui.part(x, y, w, h, color, dz || 0, 0.008, color); }
function snsHeart(ui, x, y, s, color) {
  var H = [[-0.25, 0.22, 0.42, 0.36], [0.25, 0.22, 0.42, 0.36], [0, 0.02, 0.92, 0.3], [0, -0.2, 0.56, 0.24], [0, -0.38, 0.22, 0.2]], ph = PHONES[ui.pid];
  if (ph.max < 60 || phoneRoomFor(ph, 3) < H.length + 2) return;      // 2 more buttons and 3 texts come after it
  for (var i = 0; i < H.length; i++) ui.part(x + H[i][0] * s, y + H[i][1] * s, H[i][2] * s, H[i][3] * s, color, 0.014, 0.006, color, null, "like");
}
function snsFace(ui, name, x, y, s, few) {                   // color of the name with a small head
  snsBox(ui, x, y, s, s, authorColor(name), 0.004);
  if (few || ui.meshesLeft() < 30) return;
  snsBox(ui, x, y + s * 0.16, s * 0.34, s * 0.34, "#f4f6fa", 0.009); snsBox(ui, x, y - s * 0.26, s * 0.64, s * 0.3, "#f4f6fa", 0.009);
}
// Lines of a text from (x, y) down. Short texts get bigger letters
function snsText(ui, lines, y, most, end) {
  var em = 1, i, size;
  for (i = 0; i < lines.length; i++) em = Math.max(em, snsEm(lines[i]));
  size = Math.min(most, SNS_TW / em, end === undefined ? 1 : (y - end) / (1.4 * Math.max(1, lines.length)));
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
function snsPhoto(pid, ui, photo, x, y, h, labels, prompt, btn) {      // btn: a click shows it for real, a strip on the picture says so
  var ph = PHONES[pid], w = h * photo.w / photo.h, room, strip = btn ? psafe(function () { return realStrip(ui, x, y, w, h, photo, btn, false); }, 0) : 0;
  if (typeof drawPhoto !== "function") {                                         // no camera app: an empty frame that says so
    snsBox(ui, x, y, w + 0.014, h + 0.014, SNSC.reply); ui.line(x, y, 0.036, ui.t("(PHOTO)", "(写真)"), SNSC.dim); return;
  }
  snsBox(ui, x, y, w + 0.014, h + 0.014, "#e8ecf2");
  room = phoneRoomFor(ph, labels + 1 + strip) - strip;
  psafe(function () { drawPhoto(ui, photo, x, y, w, { tiles: ph, keep: ui.state.full ? 150 : 30, dz: 0.008, prompt: prompt, btn: btn, max: Math.max(1, room) }); }, null);
  if (strip) realStrip(ui, x, y, w, h, photo, btn, true);
}
function snsTags(p, pid) {                                        // date and tags of a post
  var s = snsDate(p.time, pid), T = p.text.match(/[#＃][^\s#＃]+/g) || [], i;
  var pic = p.photo || p.video;
  if (pic) { s += p.video ? "  #VIDEO" : "  #PHOTO"; if (pic.filter && pic.filter !== "NORMAL") s += " #" + pic.filter; }
  for (i = 0; i < T.length && i < 3; i++) if (snsEm(s + " " + T[i]) < 17) s += " " + T[i];
  return s;
}
function snsTextOf(p, t) { return p.text || (p.pic === 2 ? t("(video)", "(動画)") : t("(photo)", "(写真)")); }
function snsStill(x) { return snsIsVideo(x) ? vidStill(x) : x; }      // a video as a photo: its first frame
function snsHudText(L, ink, text, color) { var W = snsWrap(text, 24, 48); for (var i = 0; i < W.length; i++) { L.push(W[i]); ink[W[i]] = [color, 17]; } }

registerApp({
  id: "sns", name: "SNS", jp: "SNS", word: "SNS", wordJp: "SNS", iconColor: "#d6336c", icon: [0, 0.03, 0.72, 0.5, "#ffffff"], defaultInstalled: true, price: 0, core: true, closer: true, realText: true,
  description: "Posts, photos, videos, likes, replies.", descJp: "投稿・写真・動画・いいね・返信。",
  onEnter: function (ph) {
    var d = PD(ph.pid), photo = d.snsDraft, keep = d.snsKeep;
    d.snsDraft = null; d.snsKeep = null;
    if (keep && keep.live && !d.snsNow) keep = null;         // the real pictures ended without a click (hurt): start as always
    ph.appState.sns = photo ? { view: snsIsVideo(photo) ? "video" : "photo", photo: photo, direct: true, tab: "new", idx: 0 } : keep || { view: "feed", tab: d.snsTab || "new", idx: 0, auto: snsRealFirst(ph.pid) && snsStore().posts.length > 0 };
  },
  onLeave: function (ph) { snsStop(ph.pid); },
  render: function (pid, ui) {
    var st = ui.state, w = PENDING_CHAT[pid];
    if (!st.view) { st.view = "feed"; st.tab = "new"; }
    st.g = {}; st.moveKey = null; st.touch = false; st.full = true;
    if (st.auto) { this.splash(pid, ui); return; }
    snsBox(ui, 0, -0.008, 0.622, 1.126, SNSC.bg, -0.0065);
    if (w && w.sns) this.write(pid, ui, w); else this[st.view](pid, ui);
    st.full = false;
  },
  splash: function (pid, ui) {                               // for a moment, like every app that starts; then the real pictures come (03_real_phone.js)
    ui.part(0, 0, WALL_W - 0.02, 1.1, "#d6336c", -0.004, 0.005, "#d6336c");
    ui.part(0, 0.08, 0.26, 0.2, "#ffffff", 0.004, 0.006, "#ffffff"); ui.part(0, 0.08, 0.22, 0.24, "#ffffff", 0.004, 0.006, "#ffffff"); ui.part(-0.06, -0.06, 0.05, 0.05, "#ffffff", 0.004, 0.006, "#ffffff");
    shellHeart(ui, 0, 0.085, 0.13, "#d6336c", 0.012);
    snsLine(ui, 0, -0.17, 0.1, "SNS", "#ffffff", "center");
  },
  onTick: function (pid, ui, now) {                          // somebody else posted, liked or replied
    var st = ui.state, w = PENDING_CHAT[pid], p, A, ph = PHONES[pid];
    if (st.auto) {
      st.auto = false; A = snsTabList(st);
      if (!snsFeedReal(pid, A[0], { tab: st.tab, order: A.map(function (q) { return q.id; }) }) && PHONES[pid] === ph) ui.refresh();      // refused by the game: the phone was opened again already
      return;
    }
    if (st.view === "feed" && !(w && w.sns) && st.cur && !st.counted && now - st.shownAt >= PHONE_CONFIG.SNS_VIEW_MS) {      // on the screen for a second: seen
      st.counted = true;
      if ((p = snsGet(st.cur))) snsSeen(pid, p);
    }
    if (st.imp && !st.touch) {
      st.imp = false;
      if (st.view === "feed" && st.g && st.g.stats && (p = snsGet(st.cur))) this.stats(pid, ui, p);
    }
    if (!st.touch) return;
    st.imp = false;
    st.touch = false;
    if (w && w.sns || !st.g) return;
    if (st.view === "feed") this.feedDraw(pid, ui, true);
    else if (st.view === "thread") { if (snsGet(st.post)) this.threadDraw(pid, ui); else ui.refresh(); }
  },

  // ---- Timeline: one post -----------------------------------------------------------------------
  feed: function (pid, ui) {
    snsBox(ui, SNS_CX, 0.068, 0.58, 0.78, SNSC.card, -0.002);
    snsBtn(ui, 0, -0.503, 0.57, 0.108, SNSC.post, "#ffffff", "+ POST", "+ 投稿する", ui.t("[+ POST] Write a post, or post a photo or a video", "[+ POST] 文字・写真・動画を投稿する"), "post");
    ui.state.more = 3;                                       // + POST, HOME and CLOSE get their texts after the picture
    this.feedDraw(pid, ui);
    ui.state.more = 0;
  },
  // Only what changes. same: the post on the screen stays when it is still the same one (its photo does not blink)
  feedDraw: function (pid, ui, same) {
    var st = ui.state, t = ui.t, L = snsTabList(st), i = -1, k, p, was = st.shown, self = this, ph = PHONES[pid];
    for (k = 0; k < L.length; k++) if (L[k].id === st.cur) i = k;
    if (i < 0) i = Math.max(0, Math.min(st.idx || 0, L.length - 1));      // that post is gone: the one at its place
    p = L[i] || null;
    st.idx = i; st.cur = p ? p.id : null;
    same = same && p && was === p.id && st.g.body;
    st.shown = st.cur;
    if (!same) { vpStop(ph); camPart(ui, "vctl", null); camPart(ui, "body", null); st.shownAt = Date.now(); st.counted = false; }      // scrolled away: a video stops at once
    camPart(ui, "top", function () {
      var tab = function (id, x, w, word, jp, prompt) { var on = st.tab === id; snsBtn(ui, x, 0.508, w, 0.075, on ? SNSC.post : SNSC.reply, on ? "#ffffff" : SNSC.dim, word, jp, prompt, "tab:" + id); };
      tab("new", -0.242, 0.118, "NEW", "新着", t("[NEW] Newest posts first", "[NEW] 新しい順"));
      tab("hot", -0.118, 0.118, "HOT", "人気", t("[HOT] Most likes first", "[HOT] いいねが多い順"));
      tab("views", 0.016, 0.138, "VIEWS", "閲覧", t("[VIEWS] Most IMP first", "[VIEWS] 閲覧数 (IMP) が多い順"));
      snsLine(ui, 0.298, 0.508, 0.044, (p ? i + 1 : 0) + " / " + L.length, SNSC.dim, "right");
      snsBar(ui, i, L.length);
    });
    snsMove(ui, i > 0, i < L.length - 1, "post", "投稿");
    camPart(ui, "acts", p ? function () { self.acts(pid, ui, p); } : null);
    if (p) this.stats(pid, ui, p); else camPart(ui, "stats", null);
    if (!same) camPart(ui, "body", function () { if (p) self.body(pid, ui, p); else self.none(pid, ui); });
    if (!same && ph.vp) vpButtons(ui, -0.052, ph.vp.pos[1], 0.07, 0.145, 0.172);
    this.feedHud(pid, ui, p, i, L.length);
  },
  none: function (pid, ui) {
    var L = ui.t(["No posts yet", "Be the first one!"], ["まだ投稿がありません", "最初の投稿をしよう!"]);
    snsLine(ui, SNS_CX, 0.15, 0.048, L[0], SNSC.body, "center"); snsLine(ui, SNS_CX, 0.06, 0.55 / snsEm(L[1]), L[1], SNSC.name, "center");
  },
  stats: function (pid, ui, p) {                             // how many saw it, liked it, answered
    camPart(ui, "stats", function () {
      var s = "IMP: " + p.impressions + " | LIKE: " + snsLikes(p) + " | REPLY: " + p.replies.length;
      snsBox(ui, SNS_CX, -0.2, 0.58, 0.054, "#05070b", 0.001);
      snsLine(ui, SNS_CX, -0.2, Math.min(0.046, SNS_TW / snsEm(s)), s, "#ffffff", "center");
    });
  },
  body: function (pid, ui, p) {
    var photo = p.photo, video = snsVideo(p), lines = snsFit(p.text, video ? 3 : photo ? 6 : 10), top = 0.372, h = 0.505, y = top;
    snsFace(ui, p.name, -0.258, 0.414, 0.06, !!video);
    snsLine(ui, -0.215, 0.414, Math.min(0.054, 0.47 / snsEm(p.name)), p.name, SNSC.name);
    if (video) {
      var vh = Math.min(0.315, h - 0.105 - lines.length * SNS_TW / SNS_EM * 1.42);
      y = top - vh - 0.052;
      vpStart(ui, video, SNS_CX, top - 0.007 - vh / 2, vh, { part: "body", max: phoneRoomFor(PHONES[pid], lines.length + 7 + (ui.state.more || 0)) - 2, prog: [SNS_X0, y, 0.036], prompt: vpPrompt(ui, video), full: true });
      y -= 0.046;
    } else if (photo) {
      var ph = Math.min(0.355, h - 0.02 - lines.length * SNS_TW / SNS_EM * 1.42), why = typeof realPhotoWhyNot === "function" ? realPhotoWhyNot(pid, photo) : null;
      snsPhoto(pid, ui, photo, SNS_CX, top - 0.007 - ph / 2, ph, lines.length + 3 + (ui.state.more || 0), why || ui.t("[REAL PHOTO] Full screen", "[REAL PHOTO] 本物の画面を全画面で見る"), "photo");
      y = top - ph - 0.026;
    } else if (p.pic) { snsLine(ui, SNS_X0, top - 0.02, 0.032, p.pic === 2 ? ui.t("(The video could not be saved.)", "(動画は保存できませんでした)") : ui.t("(The photo could not be saved.)", "(写真は保存できませんでした)"), SNSC.dim); y = top - 0.05; }
    snsText(ui, lines, y, lines.length < 2 ? 0.07 : lines.length < 3 ? 0.058 : 0.05, -0.128);
    { var tg = snsTags(p, pid); snsLine(ui, SNS_X0, -0.15, Math.min(0.038, SNS_TW / snsEm(tg)), tg, SNSC.dim); }
  },
  acts: function (pid, ui, p) {                              // LIKE, REPLY and, on the own post, DELETE
    var st = ui.state, t = ui.t, who = snsWho(pid), mine = p.by === who, liked = p.likes.indexOf(who) >= 0, n = snsLikes(p), w = mine ? 0.186 : 0.274, y = -0.272, h = 0.086, x = SNS_X0 - 0.004 + w / 2, sure = st.sure === "p" + p.id;
    snsBtn(ui, x, y, w, h, liked ? "#8c1f3a" : "#3a2230", liked ? SNSC.gold : SNSC.like, "LIKE (" + n + ")", "いいね " + n, liked ? t("[LIKE] " + n + "  (click = take it back)", "[LIKE] いいね " + n + " 件 (もう一度で取り消し)") : t("[LIKE] " + n, "[LIKE] いいね " + n + " 件"), "like", p.video || mine ? 0 : 0.05);      // a video needs the boxes of the heart
    if (!lettersOn(pid) && !p.video && !mine) snsHeart(ui, x - w / 2 + 0.034, y, 0.046, liked ? SNSC.gold : SNSC.like);
    x += w + 0.008;
    snsBtn(ui, x, y, w, h, "#24402c", SNSC.rname, "REPLY (" + p.replies.length + ")", "返信 " + p.replies.length, t("[REPLY] Read and write replies: " + p.replies.length, "[REPLY] 返信を読む・書く: " + p.replies.length + " 件"), "reply");
    if (mine) snsBtn(ui, x + w / 2 + 0.086, y, 0.156, h, sure ? "#e02828" : SNSC.del, sure ? "#ffffff" : SNSC.delInk, sure ? "SURE?" : "DELETE", sure ? "本当に?" : "削除", sure ? t("[DELETE] Click again to delete", "[DELETE] もう一度クリックで削除") : t("[DELETE] Your post", "[DELETE] 自分の投稿を削除"), "del");
  },
  feedHud: function (pid, ui, p, i, n) {
    var t = ui.t, L = [(ui.state.tab === "hot" ? t("HOT", "HOT 人気") : ui.state.tab === "views" ? t("VIEWS", "VIEWS 閲覧数") : t("NEW", "NEW 新着")) + "   POST " + (p ? i + 1 : 0) + " / " + n], ink = {}, B = PHONE_CONFIG.SNS_BONUS, a, b;
    ink[L[0]] = [SNSC.dim, 15];
    if (p) {
      L.push(a = p.name + "   " + snsDate(p.time, pid)); ink[a] = [SNSC.name, 18];
      snsHudText(L, ink, p.text, SNSC.body);
      L.push(b = "IMP " + p.impressions + "   LIKE " + snsLikes(p) + "   REPLY " + p.replies.length); ink[b] = [SNSC.like, 17];
      if (p.by === snsWho(pid) && p.paid < B.length) L.push(t("Ad revenue at " + B[p.paid][0] + " likes: +" + B[p.paid][1], "いいね " + B[p.paid][0] + " 件で広告収入 +" + B[p.paid][1]));
      B = PHONE_CONFIG.SNS_IMP_BONUS;
      if (p.by === snsWho(pid) && p.ipaid < B.length) L.push(t("Ad revenue at " + B[p.ipaid][0] + " IMP: +" + B[p.ipaid][1], "" + B[p.ipaid][0] + " IMP で広告収入 +" + B[p.ipaid][1]));
    } else L.push(t("No posts yet.", "まだ投稿がありません。"));
    ui.hud(L, p && snsHudPhoto(snsStill(p.photo || snsVideo(p))), ink);
  },

  // ---- Replies of a post -----------------------------------------------------------------------
  thread: function (pid, ui) {
    var st = ui.state, t = ui.t, p = snsGet(st.post);
    if (!p) { st.view = "feed"; this.feed(pid, ui); return; }
    var L = snsFit(snsTextOf(p, t), 2);
    snsBtn(ui, -0.205, 0.508, 0.19, 0.075, SNSC.btn, "#ffffff", "BACK", "戻る", t("[BACK] Timeline", "[BACK] タイムラインに戻る"), "tl");
    snsBox(ui, 0, 0.384, 0.604, 0.15, SNSC.card, -0.002);
    snsBox(ui, -0.296, 0.384, 0.012, 0.15, SNSC.name, 0.002);
    snsLine(ui, -0.277, 0.43, 0.042, snsCut(p.name, 13), SNSC.name);
    for (var i = 0; i < L.length; i++) snsLine(ui, -0.277, 0.382 - i * 0.045, 0.0335, L[i], SNSC.body);
    snsBtn(ui, 0, -0.503, 0.57, 0.108, "#1f7a3e", "#ffffff", "+ WRITE REPLY", "+ 返信を書く", t("[+ WRITE REPLY] Type it in the chat", "[+ WRITE REPLY] チャットに入力して返信する"), "write");
    this.threadDraw(pid, ui);
  },
  threadDraw: function (pid, ui) {
    var st = ui.state, t = ui.t, p = snsGet(st.post), R = p.replies, n = R.length, i = st.rep = Math.max(0, Math.min(st.rep || 0, n - 1)), who = snsWho(pid), left = PHONE_CONFIG.MAX_LABELS - 12;
    camPart(ui, "list", null);
    camPart(ui, "top", function () {
      snsLine(ui, 0.298, 0.508, 0.046, ui.t("REPLY ", "返信 ") + (n ? i + 1 : 0) + " / " + n, SNSC.dim, "right");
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
        snsLine(ui, -0.232, top - 0.038, Math.min(0.046, (mine ? 0.345 : 0.49) / snsEm(nm)), nm, SNSC.rname);
        for (q = 0; q < L.length; q++) snsLine(ui, SNS_X0, top - 0.092 - q * 0.0475, size, L[q], SNSC.body);
        left -= L.length + 1 + (mine ? 1 : 0);
        if (mine) snsBtn(ui, 0.196, top - 0.038, 0.144, 0.06, sure ? "#e02828" : SNSC.del, sure ? "#ffffff" : SNSC.delInk, sure ? "SURE?" : "DELETE", sure ? "本当に?" : "削除", sure ? t("[DELETE] Click again to delete", "[DELETE] もう一度クリックで削除") : t("[DELETE] This reply", "[DELETE] この返信を削除"), "rdel:" + r.id);
        if (left > 6 && L.length < 5) { left--; snsLine(ui, SNS_X1, top - 0.28, 0.036, snsDate(r.time, pid), SNSC.dim, "right"); }
      }
    });
    var L = ["REPLY " + (n ? i + 1 : 0) + " / " + n], ink = {}, a;
    ink[L[0]] = [SNSC.dim, 15];
    L.push(a = p.name + "   " + snsDate(p.time, pid)); ink[a] = [SNSC.name, 18];
    snsHudText(L, ink, snsTextOf(p, t), SNSC.body);
    L.push("--------");
    for (var k = 0; k < 2 && R[i + k]; k++) { L.push(a = R[i + k].name + "  " + snsDate(R[i + k].time, pid)); ink[a] = [SNSC.rname, 17]; snsHudText(L, ink, R[i + k].text, SNSC.body); }
    if (!n) L.push(t("No replies yet.", "まだ返信がありません。"));
    ui.hud(L, null, ink);
  },

  // ---- New post: text or photo ------------------------------------------------------------------
  compose: function (pid, ui) {
    var t = ui.t, n = snsPhotos(pid).length, cam = !!APP_REGISTRY.camera && appOwned(pid, "camera");
    this.head(ui, "NEW POST", "新規投稿");
    var m = snsVideos(pid).length;
    snsBtn(ui, 0, 0.345, 0.57, 0.126, n ? "#b32860" : SNSC.off, n ? "#ffffff" : SNSC.offInk, "PHOTO POST", "写真で投稿", n ? t("[PHOTO POST] Choose one of your " + n + " photos", "[PHOTO POST] アルバムの写真 " + n + " 枚から選ぶ") : t("[PHOTO POST] You have no photos yet", "[PHOTO POST] 写真がまだありません"), "pick");
    snsLine(ui, 0, 0.25, 0.042, n ? t("Choose from " + n + " photo(s)", "写真 " + n + " 枚から選ぶ") : t("No photos yet", "写真がまだありません"), SNSC.dim, "center");
    snsBtn(ui, 0, 0.145, 0.57, 0.126, m || n > 1 ? "#b42a2a" : SNSC.off, m || n > 1 ? "#ffffff" : SNSC.offInk, "POST VIDEO", "動画で投稿", m ? t("[POST VIDEO] Choose one of your " + m + " videos", "[POST VIDEO] 録画した動画 " + m + " 本から選ぶ") : t("[POST VIDEO] You have no videos yet", "[POST VIDEO] 動画がまだありません"), "pickv");
    snsLine(ui, 0, 0.05, 0.042, m ? t("Choose from " + m + " video(s)", "動画 " + m + " 本から選ぶ") : n > 1 ? t("Record, or use photos", "録画するか写真から作る") : t("No videos yet", "動画がまだありません"), SNSC.dim, "center");
    snsBtn(ui, 0, -0.055, 0.57, 0.126, SNSC.post, "#ffffff", "TEXT POST", "文字で投稿", t("[TEXT POST] Type it in the chat", "[TEXT POST] チャットに入力して投稿する"), "text");
    snsLine(ui, 0, -0.15, 0.042, t("Type it in the chat", "チャットに書いて送る"), SNSC.dim, "center");
    if (cam) snsBtn(ui, 0, -0.255, 0.57, 0.11, SNSC.btn, "#ffffff", "CAMERA", "撮影する", t("[CAMERA] Take a photo or record a video", "[CAMERA] 写真や動画を撮る"), "camera");
    ui.hud([t("New post", "新しい投稿"), t("TEXT POST: the next chat line is posted", "TEXT POST: チャットに書いた文が投稿されます"), t("PHOTO POST: a photo with a text", "PHOTO POST: 写真に文を付けて投稿"), t("POST VIDEO: a video with a text", "POST VIDEO: 動画に文を付けて投稿"), t("One post every " + PHONE_CONFIG.SNS_POST_COOLDOWN_MS / 1000 + " seconds", "投稿は " + PHONE_CONFIG.SNS_POST_COOLDOWN_MS / 1000 + " 秒に1回まで")]);
  },
  head: function (ui, word, jp) {                            // BACK and the title
    snsBtn(ui, -0.205, 0.508, 0.19, 0.075, SNSC.btn, "#ffffff", "BACK", "戻る", ui.t("[BACK]", "[BACK] 戻る"), "tl");
    snsLine(ui, 0.298, 0.508, 0.038, ui.t(word, jp), SNSC.name, "right");
  },
  choice: function (pid, st) {                               // photos (or videos) to choose from, the one from POST TO SNS first when it is not in the album
    var L = st.view === "video" ? snsVideos(pid) : snsPhotos(pid), i;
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
    snsLine(ui, 0, 0.05, 0.038, snsCut(snsDate(p.time, pid) + (p.filter ? "  #" + p.filter : ""), 15), SNSC.dim, "center");
    snsBtn(ui, 0, -0.17, 0.57, 0.135, "#b32860", "#ffffff", "WRITE CAPTION", "文を付ける", t("[WRITE CAPTION] Type a text in the chat, then it is posted", "[WRITE CAPTION] チャットに文を入力して、写真と一緒に投稿する"), "cap");
    snsBtn(ui, 0, -0.315, 0.57, 0.115, SNSC.post, "#ffffff", "PHOTO ONLY", "写真だけ投稿", t("[PHOTO ONLY] Post it without a text", "[PHOTO ONLY] 文なしで、すぐに投稿する"), "only");
    snsPhoto(pid, ui, p, 0, 0.27, 0.37, 18, (typeof realPhotoWhyNot === "function" ? realPhotoWhyNot(pid, p) : null) || t("[REAL PHOTO] This is what you post", "[REAL PHOTO] 投稿する本物の写真を見る"), "photo");
    var L = [t("Post this photo", "この写真を投稿"), snsDate(p.time, pid)], ink = {};
    ink[L[0]] = [SNSC.name, 18];
    ui.hud(L, snsHudPhoto(p), ink);
  },
  video: function (pid, ui) {
    var st = ui.state, t = ui.t, C = this.choice(pid, st), v = C.L[C.i], n = C.L.length, ph = PHONES[pid];
    if (!v) { st.view = "compose"; this.compose(pid, ui); return; }
    st.photo = v;
    this.head(ui, "VIDEO " + (C.i + 1) + " / " + n, "VIDEO " + (C.i + 1) + " / " + n);
    if (n > 1) {
      snsBtn(ui, -0.147, -0.055, 0.276, 0.088, SNSC.btn, "#ffffff", "PREV", "前へ", t("[PREV] Newer video", "[PREV] 前の動画"), "newer");
      snsBtn(ui, 0.147, -0.055, 0.276, 0.088, SNSC.btn, "#ffffff", "NEXT", "次へ", t("[NEXT] Older video", "[NEXT] 次の動画"), "older");
    }
    snsBtn(ui, 0, -0.185, 0.57, 0.13, "#b42a2a", "#ffffff", "WRITE CAPTION", "文を付ける", t("[WRITE CAPTION] Type a text in the chat, then the video is posted", "[WRITE CAPTION] チャットに文を入力して、動画と一緒に投稿する"), "cap");
    snsBtn(ui, 0, -0.325, 0.57, 0.115, SNSC.post, "#ffffff", "VIDEO ONLY", "動画だけ投稿", t("[VIDEO ONLY] Post it without a text", "[VIDEO ONLY] 文なしで、すぐに投稿する"), "only");
    if (snsPhotos(pid).length > 1) snsBtn(ui, 0, -0.452, 0.57, 0.095, "#6a3ab8", "#ffffff", "SLIDESHOW", "写真から動画を作る", t("[SLIDESHOW] Make a video from 2 - 6 photos", "[SLIDESHOW] 写真 2～6 枚から動画を作る"), "slides");
    snsLine(ui, 0, 0.022, 0.036, snsCut(snsDate(v.time, pid) + (v.filter && v.filter !== "NORMAL" ? "  #" + v.filter : ""), 15), SNSC.dim, "center");
    vpStart(ui, v, 0, 0.29, 0.325, { max: phoneRoomFor(ph, ph.labelReq.length + 7) - 2, prog: [SNS_X0, 0.082, 0.036], prompt: vpPrompt(ui, v), full: true });
    vpButtons(ui, -0.052, 0.082, 0.07, 0.15, 0.185);
    var L = [t("Post this video", "この動画を投稿"), snsDate(v.time, pid)], ink = {};
    ink[L[0]] = [SNSC.name, 18];
    ui.hud(L, snsHudPhoto(vidStill(v)), ink);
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
    if (!w.photo) snsLine(ui, 0, y - 0.215, 0.038, t("It is not sent to the chat", "チャットには流れません"), SNSC.dim, "center");
    if (p) {
      snsLine(ui, -0.277, 0.055, 0.036, snsCut(p.name, 14), SNSC.name);
      L = snsFit(snsTextOf(p, t), 4);
      for (i = 0; i < L.length; i++) snsLine(ui, -0.277, 0.0 - i * 0.05, 0.0335, L[i], SNSC.body);
    }
    snsBtn(ui, 0, -0.455, 0.57, 0.13, "#b42a2a", "#ffffff", "CANCEL", "やめる", t("[CANCEL] Stop writing", "[CANCEL] 入力をやめる"), "cancel");
    if (snsIsVideo(w.photo)) vpStart(ui, w.photo, 0, 0.268, 0.34, { max: phoneRoomFor(PHONES[pid], PHONES[pid].labelReq.length + 3) });
    else if (w.photo) snsPhoto(pid, ui, w.photo, 0, 0.268, 0.34, 10, t("This photo", "この写真"), null);
    var H = [w.sns === "reply" ? t("Type your reply in the chat now", "チャットに返信内容を入力してください") : t("Type your post in the chat now", "チャットに投稿内容を入力してください"), t("(\"cancel\" = stop)", "（キャンセルは cancel）")], ink = {};
    ink[H[0]] = [SNSC.gold, 19];
    ui.hud(H, snsHudPhoto(snsStill(w.photo)), ink);
  },

  onClick: function (pid, btn, ui) {
    var st = ui.state, sure = st.sure, w = PENDING_CHAT[pid], p, L, i, id;
    st.sure = null;
    if (w && w.sns) { if (btn === "cancel") snsStop(pid); return true; }
    if (vpClick(pid, btn, ui)) return false;
    if (st.view === "feed") {
      L = snsTabList(st); p = snsGet(st.cur);
      if (btn.indexOf("tab:") === 0) { st.tab = PD(pid).snsTab = btn.slice(4); st.idx = 0; st.order = null; L = snsTabList(st); st.cur = L.length ? L[0].id : null; this.feedDraw(pid, ui); return false; }      // a tab: from the top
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
        snsRealFeed(pid, st);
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
    if (btn === "tl" && st.real && st.view !== "photo" && st.view !== "video" && snsFeedReal(pid, snsGet(st.cur), { tab: st.tab })) return false;      // back to the real pictures
    if (btn === "tl") { st.view = (st.view === "photo" || st.view === "video") && !st.direct ? "compose" : "feed"; st.photo = null; return true; }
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
    if (btn === "pickv") {
      if (!snsVideos(pid).length) {
        snsSay(pid, "You have no videos yet. Record one with CAMERA (MODE: VIDEO).", "動画がまだありません。CAMERA の VIDEO モードで録画できます。", "#ffb060");
        if (snsPhotos(pid).length > 1 && APP_REGISTRY.video && appOwned(pid, "video")) ui.open("video");      // or from photos
        return false;
      }
      st.view = "video"; st.photo = null;
      return true;
    }
    if (btn === "slides") { PD(pid).vidShow = { make: true }; ui.open("video"); return false; }
    if (st.view !== "photo" && st.view !== "video" || !st.photo) return false;
    if (btn === "newer" || btn === "older") { L = this.choice(pid, st); st.photo = L.L[(L.i + (btn === "older" ? 1 : L.L.length - 1)) % L.L.length]; return true; }
    if (btn === "photo") {                                    // look at it before it is posted
      if ((i = realPhotoWhyNot(pid, st.photo))) { pmsg(pid, "[SNS] " + i, "#ffb060"); return false; }
      PD(pid).snsKeep = { view: "photo", tab: st.tab, idx: st.idx, cur: st.cur, photo: st.photo, direct: st.direct };
      openRealPhoto(pid, st.photo, { back: "sns" });
      return false;
    }
    if (btn === "cap") return snsAsk(pid, { sns: "post", photo: st.photo });
    if (btn === "only") { p = snsPost(pid, "", st.photo); if (p) { st.view = "feed"; st.tab = "new"; st.cur = p.id; st.photo = null; } return !!p && !snsRealAfter(pid, p); }
    return false;
  }
});
