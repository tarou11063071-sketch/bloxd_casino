// ============================================================================
// 04_gmail.js  -  MAIL (DM): private messages to players who are online
//   Pick a player, send a set phrase or type in chat ([WRITE]). The inbox keeps
//   the last MAIL_MAX messages per player (saved). New mail: chat note + sound.
// ============================================================================
var MAIL_MAX = 20;
var MAIL_COOLDOWN_MS = 3000;
var MAIL_PRESETS = [["Hi!", "やあ!", "HI", "ヤア!", "Hi!", "やあ!"], ["Want to play together?", "一緒に遊ぼう!", "PLAY", "アソボウ!", "Let's play", "遊ぼう!"], ["Thanks!", "ありがとう!", "THX", "アリガトウ", "Thanks!", "ありがとう"], ["Meet me at the casino.", "カジノで会おう。", "CASINO", "カジノデ アオウ", "Casino!", "カジノ集合"]];
var MAIL_LAST = {}, MAIL_ROWS = 3;                            // messages per page

function mailUnread(pid) { var m = PD(pid).mail, n = 0; for (var i = 0; i < m.length; i++) if (!m[i].read) n++; return n; }
function mailSend(pid, to, text) {
  var now = Date.now();
  text = cleanText(text);
  if (!text) { pmsg(pid, tl(pid, "[MAIL] Empty message.", "[DM] 内容が空です。"), "#ff8080"); return false; }
  if (onlineIds().indexOf(to) < 0) { pmsg(pid, tl(pid, "[MAIL] That player is not online.", "[DM] その人はオンラインではありません。"), "#ff8080"); return false; }
  if (now - (MAIL_LAST[pid] || 0) < MAIL_COOLDOWN_MS) { pmsg(pid, tl(pid, "[MAIL] Please wait a few seconds.", "[DM] 数秒待ってください。"), "#ff8080"); return false; }
  MAIL_LAST[pid] = now;
  var box = PD(to).mail;
  box.unshift({ from: pname(pid), text: text, time: now, read: false });
  if (box.length > MAIL_MAX) box.length = MAIL_MAX;
  markDirty(to);
  pmsg(pid, tl(pid, "[MAIL] Sent to " + pname(to) + ": " + text, "[DM] " + pname(to) + " さんに送信: " + text), "#80ff90");
  pmsg(to, tl(to, "[MAIL] From " + pname(pid) + ": " + text, "[DM] " + pname(pid) + " さんから: " + text) + tl(to, "  (Mail app)", "  (DMアプリで返信)"), "#ffd0ff");
  pSound(to);
  var ph = PHONES[to];
  if (ph && ph.app === "mail") phoneRenderApp(ph);
  phoneNotify(to, "mail", pname(pid), text);
  return true;
}

registerApp({
  id: "mail", name: "Mail", jp: "DM", iconColor: "#2a9ae0", icon: [0, 0, 0.62, 0.4, "#ffffff"],
  defaultInstalled: true, since: 2, core: true, price: 0,
  description: "Private messages to players online.", descJp: "オンラインの人と個人メッセージ。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, box = PD(pid).mail;
    if (!st.page) st.page = 0;
    if (st.target === undefined) st.target = 0;
    for (var r = 0; r < box.length; r++) box[r].read = true;
    markDirty(pid);
    for (var i = 0; i < MAIL_ROWS; i++) {
      var m = box[st.page * MAIL_ROWS + i], y = 0.395 - i * 0.135;
      if (m) { ui.block(0.012, y, 0.54, 0.125, "#22324a", m.from + ": " + m.text, 0.012, labelsOn(pid) ? null : undefined); if (labelsOn(pid)) { ui.line(-0.245, y + 0.031, 0.044, snsCut(m.from, 11), "#ffd860", "left"); ui.line(-0.245, y - 0.026, Math.max(0.038, Math.min(0.05, 0.515 / snsEm(m.text))), snsCut(m.text, 13.5), "#ffffff", "left"); } ui.part(-0.272, y, 0.028, 0.125, authorColor(m.from), 0.0, 0.016); }
      else if (!i || !labelsOn(pid) || box.length) ui.block(0, y, 0.57, 0.125, "#1f1f24", t("(no mail)", "(メッセージなし)"), 0.008, i ? undefined : ui.w("NO MAIL", "メッセージ ナシ"));
      if (!m && !i && labelsOn(pid)) ui.line(0, y, 0.042, t("No messages yet", "メッセージはまだありません"), "#c3c8d2");
    }
    ui.button(-0.14, 0.0, 0.27, 0.088, PCOL.GREY, t("[PREV] Page", "[前へ] ページ"), "prev", t("PREV", "前へ"));
    ui.button(0.14, 0.0, 0.27, 0.088, PCOL.GREY, t("[NEXT] Page", "[次へ] ページ"), "next", t("NEXT", "次へ"));
    var tg = sendTargets(pid), tname = tg.length ? pname(tg[st.target % tg.length]) : t("nobody online", "オンラインの人なし");
    ui.button(0, -0.105, 0.55, 0.09, PCOL.CYAN, t("[TO] ", "[宛先] ") + tname + t(" (click = next)", " (クリックで切替)"), "target", tg.length ? undefined : ui.w("NOBODY ONLINE", "アイテガ イナイ"));
    for (var k = 0; k < MAIL_PRESETS.length; k++) {
      ui.button((k % 2 ? 0.14 : -0.14), -0.21 - Math.floor(k / 2) * 0.1, 0.27, 0.09, PCOL.BLUE,
        t("[SEND] ", "[送信] ") + t(MAIL_PRESETS[k][0], MAIL_PRESETS[k][1]) + " -> " + tname, "preset:" + k, ui.w(MAIL_PRESETS[k][2] === "THX" ? "THANKS" : MAIL_PRESETS[k][2], MAIL_PRESETS[k][3]) || t(MAIL_PRESETS[k][4], MAIL_PRESETS[k][5]));
    }
    var waiting = PENDING_CHAT[pid] && PENDING_CHAT[pid].mailTo !== undefined;
    ui.button(0, -0.42, 0.55, 0.095, waiting ? PCOL.RED : PCOL.GREEN,
      waiting ? t("[CANCEL] Writing", "[取消] 入力") : t("[WRITE] Type a message in chat -> ", "[書く] チャットに入力して送信 -> ") + tname, "write", waiting ? t("CANCEL", "取消") : t("WRITE", "書く"));
    for (var w = 0; w < MAIL_PRESETS.length; w++) ui.sign(w % 2 ? 0.14 : -0.14, -0.21 - Math.floor(w / 2) * 0.1, 0.04, MAIL_PRESETS[w][2], "#ffffff", { maxW: 0.22 });
    ui.sign(-0.14, 0.0, 0.042, "<", "#ffffff"); ui.sign(0.14, 0.0, 0.042, ">", "#ffffff"); ui.sign(0, -0.105, 0.042, "TO", "#0a3038"); ui.sign(0, -0.42, 0.045, waiting ? "x" : "+", "#ffffff");
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var st = ui.state, t = ui.t, box = PD(pid).mail, tg = sendTargets(pid);
    var L = [t("Inbox ", "受信箱 ") + box.length + "  " + t("page ", "ページ ") + (st.page + 1) + "/" + Math.max(1, Math.ceil(box.length / MAIL_ROWS)),
             t("To: ", "宛先: ") + (tg.length ? pname(tg[st.target % tg.length]) : "-")];
    for (var i = 0; i < MAIL_ROWS; i++) { var m = box[st.page * MAIL_ROWS + i]; if (m) L.push(m.from + ": " + m.text); }
    if (PENDING_CHAT[pid] && PENDING_CHAT[pid].mailTo !== undefined) L.push(t("[ Type your message in chat ]", "[ チャットにメッセージを入力してください ]"));
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, t = ui.t, tg = sendTargets(pid), maxPage = Math.max(0, Math.ceil(PD(pid).mail.length / MAIL_ROWS) - 1);
    if (btn === "prev") { st.page = Math.max(0, st.page - 1); return true; }
    if (btn === "next") { st.page = Math.min(maxPage, st.page + 1); return true; }
    if (btn === "target") { st.target = (st.target + 1) % Math.max(1, tg.length); return true; }
    if (!tg.length && (btn === "write" || btn.indexOf("preset:") === 0)) { ui.toast(t("Nobody else is online.", "他にオンラインの人がいません。"), "#ff8080"); return false; }
    var to = tg[st.target % Math.max(1, tg.length)];
    if (btn.indexOf("preset:") === 0) { var pr = MAIL_PRESETS[Number(btn.slice(7))]; mailSend(pid, to, tl(to, pr[0], pr[1])); return true; }
    if (btn === "write") {
      if (PENDING_CHAT[pid]) { delete PENDING_CHAT[pid]; ui.toast(t("Write cancelled.", "入力を取り消しました。")); }
      else { PENDING_CHAT[pid] = { mailTo: to }; ui.toast(t("Type your message in chat now (only " + pname(to) + " gets it).", "チャットに入力した内容が " + pname(to) + " さんだけに届きます。"), "#ffd060"); }
      return true;
    }
    return false;
  }
});
