// ============================================================================
// 04_epc_a_web.js  -  BLOXGRAM Web: the SNS of the phone on the big screen of the computer
// ----------------------------------------------------------------------------
// The same posts as in the app SNS (snsStore in 03_sns.js): what is posted, liked or answered here is there at once, and the other way round.
// ============================================================================
function pcEmpty(ui) { pcT(ui, 0, 0, 0.06, ui.t("No photos yet. Take some with the phone.", "写真がまだありません。スマホで撮影してください。"), "#c3ccd8", "center", 1.7); }

// ---- BLOXGRAM Web: the posts of the SNS app (03_sns.js), a list and the post side by side --------------------------
pcApp("web", "BLOXGRAM Web", "BLOXGRAM Web", "heart", "#d6336c", {
  word: "SNS", wordJp: "SNS",
  onLeave: function (ph) { snsStop(ph.pid); },
  key: function (st) { var S = snsStore(), i, k = S.seq + "," + S.posts.length, p = snsGet(st.cur); if (p) k += "," + snsLikes(p) + "," + p.replies.length; for (i = 0; i < 4; i++) if (S.posts[i]) k += "," + S.posts[i].likes.length; return k; },
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, L, i, j, k, p, y, on, T, pic, who = snsWho(pid), M, m;
    st.tab = st.tab || "new"; st.key = this.key(st); st.at = 0;
    if (!snsRuled(pid)) {
      pcT(ui, 0, 0.36, 0.075, "注意 / WARNING", "#ff8a8a", "center");
      for (i = 0; i < 3; i++) { pcT(ui, 0, 0.23 - i * 0.075, 0.056, SNS_RULE.jp[i], "#ffffff", "center", 1.7); pcT(ui, 0, -0.03 - i * 0.075, 0.056, SNS_RULE.en[i], "#ffffff", "center", 1.7); }
      pcBtn(ui, 0, -0.33, 0.6, 0.1, "#1f8f4a", "わかりました / OK", "rule"); return;
    }
    pcTabs(ui, [["new", t("NEW", "新着")], ["hot", t("HOT", "人気")], ["views", t("VIEWS", "閲覧数")], ["stats", t("ANALYTICS", "分析")], ["pic", t("PHOTO", "写真")], ["text", t("+ POST", "+ 投稿")]], st.tab);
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
    pic = p.photo; T = snsWrap(p.text, pic ? 20 : 17, 40).slice(0, pic ? 2 : 4); y = 0.245;
    for (i = 0; i < T.length; i++) pcT(ui, 0, y - i * 0.056, 0.043, T[i], "#ffffff", "left", 0.86);
    j = p.replies.slice(pic ? -1 : -3);
    for (i = 0; i < j.length; i++) pcT(ui, 0, -0.285 + (j.length - 1 - i) * 0.055, 0.038, tagInk("#81c784") + snsCut(j[i].name, 8) + ": " + tagInk("#e8eef6") + snsCut(j[i].text, 14), "#ffffff", "left", 0.86);
    on = p.likes.indexOf(who) >= 0;
    pcBtn(ui, 0.12, -0.375, 0.29, 0.08, on ? "#a02848" : "#3a2230", glyphInk(pid, "heart") + t("LIKE ", "いいね ") + snsLikes(p), "like"); pcBtn(ui, 0.425, -0.375, 0.3, 0.08, "#1f5a34", glyphInk(pid, "comment-dots") + t("REPLY ", "返信 ") + p.replies.length, "reply");
    if (p.by === who) pcBtn(ui, 0.735, -0.375, 0.29, 0.08, st.sure === p.id ? "#e02828" : "#5a2020", st.sure === p.id ? t("SURE?", "本当に?") : t("DELETE", "削除"), "del");
    if (pic) pcShow(ui, pic, 0.43, -0.045 - (T.length > 1 ? 0.02 : 0), T.length > 1 ? 0.31 : 0.35, 0);
    st.at = Date.now();
  },
  stats: function (pid, ui) {                                // all of the own posts, and the income of 7 days
    var t = ui.t, who = snsWho(pid), L = snsStore().posts.filter(function (p) { return p.by === who; }), S = [0, 0, 0], i, C, I = PCD(pid).inc, day = pcDay(), max = 1, sum = 0, h, w;
    L.forEach(function (p) { S[0] += p.impressions; S[1] += snsLikes(p); S[2] += p.replies.length; });
    for (i = 0; i < 7; i++) { max = Math.max(max, I[day - i] || 0); sum += I[day - i] || 0; }
    C = [[t("Posts", "投稿数"), L.length], [t("Impressions", "総インプレッション"), S[0]], [t("Likes", "総いいね"), S[1]], [t("Replies", "総返信"), S[2]]];
    for (i = 0; i < 4; i++) { pcPart(ui, -0.6675 + i * 0.445, 0.235, 0.43, 0.17, "#1b1f29"); pcT(ui, -0.6675 + i * 0.445, 0.28, 0.04, C[i][0], "#c3ccd8", "center", 0.4); pcT(ui, -0.6675 + i * 0.445, 0.205, 0.075, pfmt(C[i][1]), "#ffffff", "center", 0.4); }
    pcT(ui, -0.87, 0.095, 0.046, t("Income of 7 days (SNS, jobs, games): ", "7日間の収益 (SNS・仕事・ゲーム): ") + tagInk("#ffd860") + pfmt(sum) + coinWord(pid), "#ffffff", "left", 1.7);
    for (i = 6; i >= 0; i--) {
      w = I[day - i] || 0; h = Math.max(0.008, 0.3 * w / max);
      pcPart(ui, 0.72 - i * 0.24, -0.33 + h / 2, 0.15, h, i ? "#d6336c" : "#ffb030", 0);
      pcT(ui, 0.72 - i * 0.24, -0.3 + h, 0.036, pfmt(w), "#ffd860", "center", 0.22); pcT(ui, 0.72 - i * 0.24, -0.375, 0.036, i ? "-" + i + t(" d", "日") : t("today", "今日"), "#c3ccd8", "center");
    }
  },
  onTick: function (pid, ui, now) {
    var st = ui.state, p;
    if (!snsRuled(pid)) return;
    if (st.at && now - st.at > PHONE_CONFIG.SNS_VIEW_MS && (p = snsGet(st.cur))) { st.at = 0; snsSeen(pid, p); }
    if (st.tab !== "pic" && st.key !== this.key(st)) ui.refresh();
  },
  onClick: function (pid, b, ui) {
    if (!snsRuled(pid)) { if (b === "rule") snsRuleOk(pid); return true; }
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
    else { pcShowClick(pid, b, ui, p.photo); return false; }
    return true;
  }
});
