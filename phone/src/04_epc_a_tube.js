// ============================================================================
// 04_epc_a_tube.js  -  Apps of the computer: BloxTube Studio (videos that earn Coins) and BLOXGRAM Web (the SNS on the big screen)
// ----------------------------------------------------------------------------
// BloxTube: TUBE_MAX videos in the world, TUBE_OWN per player (the oldest one makes room). Saved in the world: DB_TUBE + place (what it is)
// and DB_TUBE_PIC + place (picture or video, a copy). Views are calculated: they grow with the age of the video up to v.cap, and every
// player who watches adds TUBE_FAN. TUBE_PAY Coins per view (x pcAds) go to the bank of the author, at most TUBE_DAY per day.
// ============================================================================
var TUBE = null, TUBE_MAX = 12, TUBE_OWN = 3, TUBE_FAN = 10, TUBE_PAY = 0.5, TUBE_DAY = 2000, TUBE_WAIT = 120000;
var TUBE_CATS = [["GAME", "ゲーム"], ["BUILDING", "建築"], ["PVP", "PVP"], ["VLOG", "日常"], ["COMEDY", "おもしろ"], ["HOW TO", "解説"]];
function tubeAll() {                                         // newest first
  var i, v, m, C = PHONE_CONFIG;
  if (TUBE) return TUBE;
  TUBE = [];
  for (i = 0; i < TUBE_MAX; i++) {
    v = snsRead(C.DB_TUBE + i); m = v && v.id ? snsRead(C.DB_TUBE_PIC + i) : null;
    if (!m || m.post !== v.id || !(snsIsVideo(m) ? psafe(function () { return vidOk(m); }, false) : snsPhotoGood(m))) continue;
    v.m = m; v.slot = i; v.seen = snsViewers(v.seen); TUBE.push(v);
  }
  TUBE.sort(function (a, b) { return b.id - a.id; });
  return TUBE;
}
function tubeSave(v) { snsSave(PHONE_CONFIG.DB_TUBE + v.slot, { id: v.id, by: v.by, name: v.name, title: v.title, cat: v.cat, time: v.time, cap: v.cap, paid: v.paid, seen: Object.keys(v.seen).slice(-150).join(","), more: v.more }); }
function tubeViews(v) { return Math.floor(v.cap * (1 - Math.exp(-(Date.now() - v.time) / 5400000))) + (v.more || 0) * TUBE_FAN; }
function tubeDrop(v) { var i = tubeAll().indexOf(v); if (i < 0) return; TUBE.splice(i, 1); snsSave(PHONE_CONFIG.DB_TUBE + v.slot, null); snsSave(PHONE_CONFIG.DB_TUBE_PIC + v.slot, null); }
function tubeMine(pid) { var who = snsWho(pid); return tubeAll().filter(function (v) { return v.by === who; }); }
function tubePost(pid, m, title, cat) {                      // -> the video, or null
  var L = tubeMine(pid), used = {}, i, v, d = PD(pid), w = Math.ceil(((d.tubeAt || 0) - Date.now()) / 1000), vid = snsIsVideo(m);
  if (w > 0) { pcSay(pid, "Please wait " + w + " s before the next upload.", "次の投稿まであと " + w + " 秒待ってください。", "#ffb060"); return null; }
  if (!m || vid && !vidOk(m)) return null;
  tubePay(pid);
  while (L.length >= TUBE_OWN) tubeDrop(L.pop());
  while (TUBE.length >= TUBE_MAX) tubeDrop(TUBE[TUBE.length - 1]);
  for (i = 0; i < TUBE.length; i++) used[TUBE[i].slot] = true;
  for (i = 0; used[i];) i++;
  v = { id: Math.max(Date.now(), TUBE.length ? TUBE[0].id + 1 : 0), by: snsWho(pid), name: snsClean(pname(pid), 20) || "Player", title: snsClean(title, 30), cat: cat, time: Date.now(), cap: Math.round((80 + Math.random() * 220) * (vid ? 1.5 : 1)), paid: 0, seen: {}, more: 0, slot: i, m: vid ? vidCopy(m) : snsPhotoCopy(m) };
  v.m.post = v.id;
  if (vid) snsSave(PHONE_CONFIG.DB_TUBE_PIC + i, snsVideoCode(v, v.m)); else snsSave(PHONE_CONFIG.DB_TUBE_PIC + i, v.m);
  TUBE.unshift(v); tubeSave(v); d.tubeAt = Date.now() + TUBE_WAIT;
  pcSay(pid, "Uploaded to BloxTube: ", "BloxTube に投稿しました: ", "#80ff90"); pSound(pid, "big");
  return v;
}
function tubeSeen(pid, v) {                                  // somebody watches it: once per player, not the author
  var c = snsCode(snsWho(pid)), a;
  if (v.by === snsWho(pid) || v.seen[c]) return;
  v.seen[c] = 1; v.more = (v.more || 0) + 1; tubeSave(v);
  if ((a = snsOnline(v.by))) pcSay(a, pname(pid) + " watched your video: " + v.title, pname(pid) + " さんがあなたの動画を見ました: " + v.title, "#ff9ab0");
}
function tubePay(pid) {                                      // every minute, and when the author comes back
  var L = tubeMine(pid), p = PCD(pid), day = pcDay(), sum = 0, i, n, now = [];
  if (p.day !== day) { p.day = day; p.ads = 0; }
  for (i = 0; i < L.length; i++) { n = Math.min(TUBE_DAY - p.ads - sum, Math.floor(tubeViews(L[i]) * TUBE_PAY * pcAds(pid)) - L[i].paid); if (n > 0) { sum += n; now.push([L[i], n]); } }
  if (sum < 20) return;                                      // not for every single Coin
  now.forEach(function (q) { q[0].paid += q[1]; tubeSave(q[0]); });
  p.ads += sum; pcEarn(pid, sum, "BloxTube ads:", "BloxTube の広告収入:");
}
// A line of the chat for the PC. w.pc: "title" (BloxTube)
function pcTyped(pid, w, message) {
  var ph = PHONES[pid], st = ph && ph.pc ? ph.appState["pc:tube"] : null, s = snsClean(message, 30);
  if (st && s && !/^(cancel|キャンセル)$/i.test(s)) st.title = s;
  if (st && ph.app === "pc:tube") phoneRenderApp(ph);
}
function pcEmpty(ui) { pcT(ui, 0, 0, 0.06, ui.t("No photos or videos yet. Take some with the phone.", "写真も動画もまだありません。スマホで撮影してください。"), "#c3ccd8", "center", 1.7); }

pcApp("tube", "BloxTube Studio", "BloxTubeスタジオ", "video", "#b81c1c", {
  word: "TUBE", wordJp: "動画",
  onEnter: function (ph) { var L = pcMedia(ph.pid), st = ph.appState[ph.app] || (ph.appState[ph.app] = {}); if (!st.tab) st.tab = "watch"; if (!L.length && st.tab === "up") st.tab = "watch"; },
  list: function (pid, st) { return st.tab === "mine" ? tubeMine(pid) : tubeAll(); },
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, L, M, m, v, i, y, n, on, sum = 0;
    st.tab = st.tab || "watch";
    pcTabs(ui, [["watch", glyphInk(pid, "play") + t("WATCH", "見る")], ["mine", glyphInk(pid, "user") + t("MY VIDEOS", "自分の動画")], ["up", glyphInk(pid, "upload") + t("UPLOAD", "投稿する")]], st.tab);
    st.at = Date.now();
    if (st.tab === "up") {
      M = pcMedia(pid); n = M.length; st.k = Math.max(0, Math.min(st.k || 0, n - 1)); m = M[st.k];
      if (!m) { pcEmpty(ui); return; }
      pcT(ui, 0.12, 0.28, 0.044, t("Title", "タイトル"), "#c3ccd8");
      pcBtn(ui, 0.5, 0.19, 0.78, 0.11, "#24508c", glyphInk(pid, "pen") + (st.title || this.auto(pid, m)), "title");
      pcT(ui, 0.12, 0.09, 0.044, t("Category", "カテゴリ"), "#c3ccd8");
      pcBtn(ui, 0.5, 0, 0.78, 0.1, "#3a4150", t(TUBE_CATS[st.cat || 0][0], TUBE_CATS[st.cat || 0][1]) + "   >", "cat");
      pcBtn(ui, 0.5, -0.16, 0.78, 0.14, "#c42b2b", glyphInk(pid, "upload") + t("PUBLISH", "公開する"), "publish");
      pcT(ui, 0.5, -0.28, 0.04, t("More views = more Coins from ads", "再生数が増えると広告収入が入ります"), "#ffd860", "center", 0.78);
      pcBtn(ui, -0.66, -0.355, 0.36, 0.09, "#3a4150", t("PREV", "前へ"), "k:-1"); pcBtn(ui, -0.14, -0.355, 0.36, 0.09, "#3a4150", t("NEXT", "次へ"), "k:1"); pcT(ui, -0.4, -0.355, 0.04, (st.k + 1) + " / " + n, "#c3ccd8", "center");
      pcShow(ui, m, -0.4, 0.07, 0.49, 0);
      return;
    }
    L = this.list(pid, st); n = L.length;
    if (!n) { pcT(ui, 0, 0.05, 0.06, t("No videos yet. Press UPLOAD and be the first!", "まだ動画がありません。「投稿する」で最初の1本を!"), "#c3ccd8", "center", 1.7); return; }
    st.i = Math.max(0, Math.min(st.i || 0, n - 1)); v = L[st.i];
    for (i = Math.floor(st.i / 4) * 4; i < n && i < Math.floor(st.i / 4) * 4 + 4; i++) {
      y = 0.255 - i % 4 * 0.15; on = i === st.i;
      ui.button(-0.51, y, 0.76, 0.138, on ? "#5c2024" : "#1c2029", "[" + L[i].title + "]", "i:" + i, null);
      pcT(ui, -0.87, y + 0.032, 0.05, L[i].title, "#ffffff", "left", 0.72);
      pcT(ui, -0.87, y - 0.032, 0.038, L[i].name + "   " + pfmt(tubeViews(L[i])) + t(" views", "回再生"), "#c3ccd8", "left", 0.72);
    }
    if (n > 4) { pcBtn(ui, -0.705, -0.36, 0.37, 0.085, "#3a4150", t("UP", "上へ"), "p:-4"); pcBtn(ui, -0.315, -0.36, 0.37, 0.085, "#3a4150", t("DOWN", "下へ"), "p:4"); }
    pcT(ui, -0.07, -0.29, 0.05, v.title, "#ffffff", "left", 0.94);
    this.stats(ui, v);
    if (v.by === snsWho(pid)) pcBtn(ui, 0.745, -0.37, 0.28, 0.075, st.sure === v.id ? "#e02828" : "#5a2020", st.sure === v.id ? t("SURE?", "本当に?") : t("DELETE", "削除"), "del");
    pcShow(ui, v.m, 0.4, 0.075, 0.49, 0);
  },
  auto: function (pid, m) { return (snsIsVideo(m) ? tl(pid, "My video ", "わたしの動画 ") : tl(pid, "My photo ", "わたしの写真 ")) + phoneDate(m.time || Date.now(), pid).slice(5, 10); },
  stats: function (ui, v) {
    camPart(ui, "stats", function () {
      var t = ui.t, own = v.by === snsWho(ui.pid);
      pcT(ui, -0.07, -0.36, 0.042, glyphInk(ui.pid, "eye") + pfmt(tubeViews(v)) + t(" views", "回再生") + "   " + t(TUBE_CATS[v.cat][0], TUBE_CATS[v.cat][1]) + (own ? tagInk("#ffd860") + "   " + t("Earned ", "収入 ") + pfmt(v.paid) + coinWord(ui.pid) : ""), "#c3ccd8", "left", own ? 0.65 : 0.94);
    });
  },
  onTick: function (pid, ui, now) {
    var st = ui.state, v = st.tab === "up" ? null : this.list(pid, st)[st.i];
    if (!v) return;
    if (st.at && now - st.at > 3000) { st.at = 0; tubeSeen(pid, v); }      // watched for 3 seconds
    if (now - (st.upAt || 0) > 5000) { st.upAt = now; this.stats(ui, v); }
  },
  onClick: function (pid, b, ui) {
    var st = ui.state, k = Number(b.slice(2)), M = pcMedia(pid), m = M[st.k], v = st.tab === "up" ? null : this.list(pid, st)[st.i], sure = st.sure;
    st.sure = null;
    if (b.indexOf("tab:") === 0) { st.tab = b.slice(4); st.i = 0; }
    else if (b.indexOf("k:") === 0) { st.k = (st.k + k + M.length) % M.length; st.title = null; }
    else if (b.indexOf("i:") === 0) st.i = k;
    else if (b.indexOf("p:") === 0) st.i = Math.floor((st.i + k) / 4) * 4;
    else if (b === "cat") st.cat = ((st.cat || 0) + 1) % TUBE_CATS.length;
    else if (b === "title") { PENDING_CHAT[pid] = { pc: "title" }; pcSay(pid, "Type the title in the chat (\"cancel\" = stop).", "チャットにタイトルを入力してください（キャンセルは cancel）", "#ffd860"); return false; }
    else if (b === "publish") { if (!tubePost(pid, m, st.title || this.auto(pid, m), st.cat || 0)) return false; st.title = null; st.tab = "mine"; st.i = 0; }
    else if (b === "del") { if (!v || v.by !== snsWho(pid)) return false; if (sure !== v.id) st.sure = v.id; else tubeDrop(v); }
    else { if (st.tab === "up" ? m : v) pcShowClick(pid, b, ui, st.tab === "up" ? m : v.m); return false; }
    return true;
  }
});

// ---- BLOXGRAM Web: the posts of the SNS app (03_sns.js), a list and the post side by side --------------------------
pcApp("web", "BLOXGRAM Web", "BLOXGRAM Web", "heart", "#d6336c", {
  word: "SNS", wordJp: "SNS",
  onLeave: function (ph) { snsStop(ph.pid); },
  key: function (st) { var S = snsStore(), i, k = S.seq + "," + S.posts.length, p = snsGet(st.cur); if (p) k += "," + snsLikes(p) + "," + p.replies.length; for (i = 0; i < 4; i++) if (S.posts[i]) k += "," + S.posts[i].likes.length; return k; },
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, L, i, j, k, p, y, on, T, pic, who = snsWho(pid), M, m;
    st.tab = st.tab || "new"; st.key = this.key(st); st.at = 0;
    pcTabs(ui, [["new", t("NEW", "新着")], ["hot", t("HOT", "人気")], ["views", t("VIEWS", "閲覧数")], ["stats", t("ANALYTICS", "分析")], ["pic", t("PHOTO/VIDEO", "写真・動画")], ["text", t("+ POST", "+ 投稿")]], st.tab);
    if (st.tab === "stats") { this.stats(pid, ui); return; }
    if (st.tab === "pic") {
      M = pcMedia(pid); st.k = Math.max(0, Math.min(st.k || 0, M.length - 1)); m = M[st.k];
      if (!m) { pcEmpty(ui); return; }
      pcBtn(ui, 0.5, 0.17, 0.78, 0.13, "#b32860", t("WRITE A CAPTION", "文を付けて投稿"), "cap"); pcBtn(ui, 0.5, 0, 0.78, 0.13, "#1f5fd0", t("POST IT NOW", "このまま投稿"), "only");
      pcBtn(ui, 0.3, -0.17, 0.38, 0.1, "#3a4150", t("PREV", "前へ"), "k:-1"); pcBtn(ui, 0.7, -0.17, 0.38, 0.1, "#3a4150", t("NEXT", "次へ"), "k:1"); pcT(ui, 0.5, -0.27, 0.042, (st.k + 1) + " / " + M.length, "#c3ccd8", "center");
      pcShow(ui, m, -0.4, 0.05, 0.52, 0);
      return;
    }
    L = snsList(st.tab); k = 0;
    for (i = 0; i < L.length; i++) if (L[i].id === st.cur) k = i;
    p = L[k]; st.cur = p ? p.id : null;
    if (!p) { pcT(ui, 0, 0, 0.06, t("No posts yet. Press + POST!", "まだ投稿がありません。「+ 投稿」からどうぞ!"), "#c3ccd8", "center", 1.7); return; }
    for (i = Math.floor(k / 4) * 4; i < L.length && i < Math.floor(k / 4) * 4 + 4; i++) {
      y = 0.255 - i % 4 * 0.15; on = i === k;
      ui.button(-0.47, y, 0.84, 0.138, on ? "#5a2440" : "#1c2029", "[" + L[i].name + "]", "i:" + L[i].id, null);
      pcT(ui, -0.87, y + 0.034, 0.042, snsCut(L[i].name, 9) + tagInk("#ff9ab8") + "  " + glyphInk(pid, "heart") + snsLikes(L[i]) + tagInk("#c3ccd8") + "  IMP " + L[i].impressions, "#4fc3f7", "left", 0.8);
      pcT(ui, -0.87, y - 0.03, 0.044, snsCut(snsTextOf(L[i], t), 17), "#ffffff", "left", 0.8);
    }
    if (L.length > 4) { pcBtn(ui, -0.685, -0.36, 0.41, 0.085, "#3a4150", t("UP", "上へ"), "p:-4"); pcBtn(ui, -0.255, -0.36, 0.41, 0.085, "#3a4150", t("DOWN", "下へ"), "p:4"); }
    pcPart(ui, 0.43, 0.005, 0.92, 0.665, "#151a22");
    pcT(ui, 0, 0.295, 0.044, p.name + tagInk("#c3ccd8") + "  " + snsDate(p.time, pid), "#4fc3f7", "left", 0.86);
    pic = snsVideo(p) || p.photo; T = snsWrap(p.text, pic ? 20 : 17, 40).slice(0, pic ? 2 : 4); y = 0.245;
    for (i = 0; i < T.length; i++) pcT(ui, 0, y - i * 0.056, 0.043, T[i], "#ffffff", "left", 0.86);
    j = p.replies.slice(pic ? -1 : -3);
    for (i = 0; i < j.length; i++) pcT(ui, 0, -0.285 + (j.length - 1 - i) * 0.055, 0.038, tagInk("#81c784") + snsCut(j[i].name, 8) + ": " + tagInk("#e8eef6") + snsCut(j[i].text, 14), "#ffffff", "left", 0.86);
    on = p.likes.indexOf(who) >= 0;
    pcBtn(ui, 0.12, -0.375, 0.29, 0.08, on ? "#a02848" : "#3a2230", glyphInk(pid, "heart") + t("LIKE ", "いいね ") + snsLikes(p), "like"); pcBtn(ui, 0.425, -0.375, 0.3, 0.08, "#1f5a34", glyphInk(pid, "comment-dots") + t("REPLY ", "返信 ") + p.replies.length, "reply");
    if (p.by === who) pcBtn(ui, 0.735, -0.375, 0.29, 0.08, st.sure === p.id ? "#e02828" : "#5a2020", st.sure === p.id ? t("SURE?", "本当に?") : t("DELETE", "削除"), "del");
    if (pic) pcShow(ui, pic, 0.43, (snsVideo(p) ? -0.01 : -0.045) - (T.length > 1 ? 0.02 : 0), T.length > 1 ? 0.31 : 0.35, 0);
    st.at = Date.now();
  },
  stats: function (pid, ui) {                                // all of the own posts, and the income of 7 days
    var t = ui.t, who = snsWho(pid), L = snsStore().posts.filter(function (p) { return p.by === who; }), S = [0, 0, 0], i, C, I = PCD(pid).inc, day = pcDay(), max = 1, sum = 0, h, w;
    L.forEach(function (p) { S[0] += p.impressions; S[1] += snsLikes(p); S[2] += p.replies.length; });
    for (i = 0; i < 7; i++) { max = Math.max(max, I[day - i] || 0); sum += I[day - i] || 0; }
    C = [[t("Posts", "投稿数"), L.length], [t("Impressions", "総インプレッション"), S[0]], [t("Likes", "総いいね"), S[1]], [t("Replies", "総返信"), S[2]]];
    for (i = 0; i < 4; i++) { pcPart(ui, -0.6675 + i * 0.445, 0.235, 0.43, 0.17, "#1b1f29"); pcT(ui, -0.6675 + i * 0.445, 0.28, 0.04, C[i][0], "#c3ccd8", "center", 0.4); pcT(ui, -0.6675 + i * 0.445, 0.205, 0.075, pfmt(C[i][1]), "#ffffff", "center", 0.4); }
    pcT(ui, -0.87, 0.095, 0.046, t("Income of 7 days (SNS, BloxTube, jobs, mining): ", "7日間の収益 (SNS・動画・仕事・採掘): ") + tagInk("#ffd860") + pfmt(sum) + coinWord(pid), "#ffffff", "left", 1.7);
    for (i = 6; i >= 0; i--) {
      w = I[day - i] || 0; h = Math.max(0.008, 0.3 * w / max);
      pcPart(ui, 0.72 - i * 0.24, -0.33 + h / 2, 0.15, h, i ? "#d6336c" : "#ffb030", 0);
      pcT(ui, 0.72 - i * 0.24, -0.3 + h, 0.036, pfmt(w), "#ffd860", "center", 0.22); pcT(ui, 0.72 - i * 0.24, -0.375, 0.036, i ? "-" + i + t(" d", "日") : t("today", "今日"), "#c3ccd8", "center");
    }
  },
  onTick: function (pid, ui, now) {
    var st = ui.state, p;
    if (st.at && now - st.at > PHONE_CONFIG.SNS_VIEW_MS && (p = snsGet(st.cur))) { st.at = 0; snsSeen(pid, p); }
    if (st.tab !== "pic" && st.key !== this.key(st)) ui.refresh();
  },
  onClick: function (pid, b, ui) {
    var st = ui.state, k = Number(b.slice(2)), p = snsGet(st.cur), M = pcMedia(pid), m = M[st.k], sure = st.sure, L, i;
    st.sure = null;
    if (b === "tab:text") { snsAsk(pid, { sns: "post", photo: null }); return false; }
    if (b.indexOf("tab:") === 0) { st.tab = b.slice(4); if (st.tab !== "pic") st.cur = null; }
    else if (b.indexOf("k:") === 0) st.k = (st.k + k + M.length) % M.length;
    else if (b === "cap") { if (m) snsAsk(pid, { sns: "post", photo: m }); return false; }
    else if (b === "only") { if (!m || !(p = snsPost(pid, "", m))) return false; st.tab = "new"; st.cur = p.id; }
    else if (b.indexOf("i:") === 0) st.cur = k;
    else if (b.indexOf("p:") === 0) { L = snsList(st.tab); for (i = 0; i < L.length && L[i].id !== st.cur; i++); i = Math.max(0, Math.min(L.length - 1, Math.floor((i + k) / 4) * 4)); st.cur = L[i].id; }
    else if (st.tab === "pic") { if (m) pcShowClick(pid, b, ui, m); return false; }
    else if (!p) return true;
    else if (b === "like") snsLike(pid, p);
    else if (b === "reply") { snsAsk(pid, { sns: "reply", post: p.id }); return false; }
    else if (b === "del") { if (p.by !== snsWho(pid)) return false; if (sure !== p.id) st.sure = p.id; else { snsDrop(p); snsSay(pid, "Post deleted.", "投稿を削除しました。", "#ffb060"); snsTouched(pid); } }
    else { pcShowClick(pid, b, ui, snsVideo(p) || p.photo); return false; }
    return true;
  }
});
