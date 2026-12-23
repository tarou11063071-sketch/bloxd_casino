// ============================================================================
// 03_gallery.js  -  GALLERY: one big photo, newest first
//   Photo page   REAL PHOTO (or a click on the photo): the real picture in full screen (03_camera_real.js),
//                when the place is not too far. PREV / NEXT, MENU. Few words, so the photo on the phone gets
//                nearly all the pieces there are (about 300 boxes and thin blocks).
//   VIDEO        the recorded videos, and a video made from 2 - 6 photos (03_video.js)
//   MENU         SAVE (a real picture: 03_photo_file.js), POST TO SNS, FAVORITE, DELETE (asks once), CAMERA
//   Right HUD    the photo as text, date, place, zoom, filter and who is in the picture
// ============================================================================
// Data of a photo as lines of text
function photoExif(pid, p) {
  return [phoneDate(p.time, pid) + "   " + p.mode + (p.fav ? "   [FAV]" : ""),
          "ZOOM: " + camZoomText(p.zoom) + "   FILTER: " + p.filter,
          tl(pid, "Place: ", "座標: ") + "X " + p.pos[0] + "  Y " + p.pos[1] + "  Z " + p.pos[2],
          tl(pid, "People: ", "写っている人: ") + (photoWho(pid, p) || tl(pid, "none", "なし"))];
}

registerApp({
  id: "gallery", name: "GALLERY", jp: "アルバム", iconColor: "#f4f5f8", icon: [0, 0.2, 0.2, 0.3, "#f5a623"], defaultInstalled: true, since: 1, price: 0, closer: true,
  description: "Your photos (up to 8) and videos (up to 4).", descJp: "撮った写真 (最大8枚) と動画 (最大4本) のアルバム。",
  onEnter: function (ph) {                                               // like SNS: the real pictures first
    var st = ph.appState.gallery || (ph.appState.gallery = {}), pid = ph.pid;
    st.view = null; st.auto = !PD(pid).snsNow && snsRealFirst(pid) && !camPending(pid) && galAll(pid).length > 0;
  },
  index: function (pid, id) { var L = photosOf(pid); for (var i = 0; i < L.length; i++) if (L[i].id === id) return i; return -1; },
  render: function (pid, ui) {
    if (ui.state.auto) { ui.part(0, 0, WALL_W - 0.02, 1.1, "#10141c", -0.004, 0.005, "#10141c"); snsLine(ui, 0, 0, 0.09, ui.t("ALBUM", "アルバム"), "#ffffff", "center"); return; }
    var st = ui.state, t = ui.t, L = photosOf(pid), i = Math.max(0, this.index(pid, st.id)), p = L[i], max = PHONE_CONFIG.CAM_MAX_PHOTOS, boxes = !textOn(pid);
    if (st.id === undefined) st.wait = camPending(pid) > 0;             // the newest one is still being calculated
    if (!p) {
      ui.button(0, -0.27, 0.5, 0.12, "#2a6ae0", t("[CAMERA] Take a photo", "[CAMERA] 撮影する"), "camera", t("CAMERA", "カメラ"));
      this.videoButton(pid, ui, 0, -0.42, 0.5);
      ui.block(0, 0.26, 0.56, 0.38, "#20242c", t("No photos yet. Take one with CAMERA.", "写真がまだありません。CAMERA で撮影できます。"), 0.01, null);
      ui.sign(0, 0.26, 0.09, "0/" + max, "#ffffff", { display: true });
      ui.sign(0, -0.27, 0.05, "CAMERA", "#ffffff");
      ui.words(0, 0.0, 0.05, "NO PHOTOS YET", "#ffd83a", {}, "シャシン ナシ"); ui.words(0, -0.09, 0.04, "TAKE ONE WITH CAMERA", "#ffffff", { maxW: 0.54 }, "カメラデ トレマス");
      ui.hud([t("Photos: ", "写真: ") + "0/" + max, t("Take one with CAMERA.", "CAMERA で撮影できます。")]);
      return;
    }
    st.id = p.id;
    if (st.view === "save") { this.saveRender(pid, ui, p); return; }
    var E = photoExif(pid, p), why = realPhotoWhyNot(pid, p);
    st.near = !why;
    if (st.view === "menu") { this.menuRender(pid, ui, p, i, L.length, E); return; }
    // the photo gets every piece that the few words of this page leave
    var big = t("[REAL PHOTO] Full screen", "[REAL PHOTO] 本物の画面を全画面で見る"), y = 0.225, w = 0.6;
    E.push(why || t("Click the photo = real picture, full screen", "写真をクリック = 本物の画面で全画面表示"));
    ui.zone(0, y, w, w * 2 / 3, "photo");
    ui.block(0, y, w + 0.016, w * 2 / 3 + 0.016, p.fav ? "#f5c542" : "#e8ecf2", E.join("  "), 0.012, null);
    ui.button(0, -0.075, 0.56, 0.115, why ? "#3a3f48" : "#2a6ae0", why || big, "real", why ? ui.w("GO CLOSER", "チカクデ ミレル") || t("GO CLOSER", "近くで見られます") : ui.w("REAL PHOTO", "ホンモノヲ ミル") || t("REAL PHOTO", "本物の写真を見る"));
    ui.button(-0.142, -0.205, 0.276, 0.115, PCOL.GREY, t("[PREV] Newer photo", "[PREV] 新しい写真"), "newer", ui.w("PREV", "マエ") || t("PREV", "前へ"));
    ui.button(0.142, -0.205, 0.276, 0.115, PCOL.GREY, t("[NEXT] Older photo", "[NEXT] 古い写真"), "older", ui.w("NEXT", "ツギ") || t("NEXT", "次へ"));
    this.videoButton(pid, ui, -0.142, -0.335, 0.276);
    ui.button(0.142, -0.335, 0.276, 0.115, "#1f8a48", t("[MENU] Save, post, favorite, delete, camera", "[MENU] 保存・投稿・お気に入り・削除・カメラ"), "menu", t("MENU", "メニュー"));
    if (boxes) { ui.sign(-0.142, -0.205, 0.05, "<", "#ffffff"); ui.sign(0.142, -0.205, 0.05, ">", "#ffffff"); ui.sign(0, -0.075, 0.05, why ? "FAR" : "REAL", "#ffffff"); ui.sign(0.142, -0.335, 0.05, "MENU", "#ffffff"); }
    else ui.words(0, 0.475, 0.04, (i + 1) + "/" + L.length, "#ffd83a");
    drawPhoto(ui, p, 0, y, w, { tiles: PHONES[pid], keep: why ? 80 : 110, dz: 0.008, prompt: why ? E.join("  ") : big, btn: "photo", max: phoneRoomFor(PHONES[pid], PHONES[pid].labelReq.length + (labelsOn(pid) ? 6 : 1)) - (boxes && ui.meshesLeft() > 52 ? PHONE_NAV_BOXES : 0) });
    ui.hud(this.lines(pid, i, L.length, E), p);
  },
  videoButton: function (pid, ui, x, y, w) {
    var n = vidsOf(pid).length, s = ui.t("[VIDEO] Your videos: ", "[VIDEO] 録画した動画: ") + n + "/" + PHONE_CONFIG.CAM_MAX_VIDEOS;
    if (textOn(pid) || PHONES[pid].max < 60) ui.button(x, y, w, 0.115, "#b42a2a", s, "video", ui.t("VIDEO", "ビデオ") + (n ? " " + n : ""));
    else snsBtn(ui, x, y, w, 0.115, "#b42a2a", "#ffffff", "VIDEO" + (n ? " " + n : ""), "", s, "video");      // a name tag: the photo needs the boxes
  },
  // MENU: everything that can be done with this photo, on big buttons
  menuRender: function (pid, ui, p, i, n, E) {
    var st = ui.state, t = ui.t, sure = st.sure === p.id, gold = "#f5c542", W = [[-0.142, -0.11], [0.142, -0.11], [-0.142, -0.225], [0.142, -0.225], [-0.142, -0.34], [0.142, -0.34]], B = [], k;
    var b = function (id, color, text, name, sign) { var q = W[B.length]; ui.button(q[0], q[1], 0.276, 0.105, color, text, id, name); B.push([q[0], q[1], sign, color]); };
    b("save", "#1f8a48", t("[SAVE] As a real picture on your device", "[SAVE] 本物の画像として端末に保存する"), t("SAVE", "保存"), "SAVE");
    b("sns", "#c8386e", t("[POST TO SNS] Use this photo", "[POST TO SNS] この写真を投稿する"), ui.w("POST SNS", "SNS トウコウ") || t("POST SNS", "SNSに投稿"), "SNS");
    b("fav", p.fav ? gold : "#5a5020", p.fav ? t("[FAV: ON] Remove from favorites", "[FAV: ON] お気に入りを外す") : t("[FAV: OFF] Add to favorites", "[FAV: OFF] お気に入りに追加"), ui.w("FAVORITE", "オキニイリ") || t("FAVORITE", "お気に入り"), "FAV");
    b("delete", sure ? "#f03030" : "#7a2a30", sure ? t("[DELETE] Click again to delete", "[DELETE] もう一度クリックで削除") : t("[DELETE] This photo", "[DELETE] この写真を削除"), sure ? ui.w("SURE?", "ホントニ?") || t("SURE?", "本当に?") : t("DELETE", "削除"), sure ? "OK" : "DEL");
    b("camera", "#2a6ae0", t("[CAMERA] Take a photo", "[CAMERA] 撮影する"), t("CAMERA", "カメラ"), "CAM");
    b("album", PCOL.GREY, t("[BACK] Photo", "[戻る] 写真"), t("BACK", "戻る"), "<");
    if (!textOn(pid)) for (k = 0; k < B.length; k++) ui.sign(B[k][0], B[k][1], 0.045, B[k][2], labelColor(pFace(B[k][3])));
    if (lettersOn(pid)) {                                                               // block letters: short, big
      var S = [phoneDate(p.time, pid).slice(5), camZoomText(p.zoom) + " " + camWord(pid, p.filter), "X" + p.pos[0] + " Y" + p.pos[1] + " Z" + p.pos[2]];
      for (k = 0; k < 3; k++) ui.words(0, 0.132 - k * 0.062, 0.042, S[k], k ? "#ffffff" : "#ffd83a", { maxW: 0.54 });
    } else if (textOn(pid)) for (k = 0; k < Math.min(4, E.length); k++) ui.label(0, 0.137 - k * 0.053, 0.6, 0.06, E[k], phoneBack(pid), "#ffffff");
    ui.block(0, 0.325, 0.436, 0.296, p.fav ? gold : "#e8ecf2", E.join("  "), 0.012, null);
    drawPhoto(ui, p, 0, 0.325, 0.42, { tiles: PHONES[pid], keep: 220, dz: 0.008, prompt: E.join("  "), max: phoneRoomFor(PHONES[pid], PHONES[pid].labelReq.length + (labelsOn(pid) ? 7 : 1)) - (!textOn(pid) && ui.meshesLeft() > 52 ? PHONE_NAV_BOXES : 0) });
    ui.hud(this.lines(pid, i, n, E), p);
  },
  lines: function (pid, i, n, E) { return [tl(pid, "Photo ", "写真 ") + (i + 1) + "/" + n].concat(E); },
  // SAVE: two ways to a real picture
  saveRender: function (pid, ui, p) {
    var st = ui.state, t = ui.t, F = PHOTO_FILES[pid], mine = F && F.photo.id === p.id, busy = F && F.step !== "done", why = realPhotoWhyNot(pid, p), far = photoFileFar(pid, p);
    st.bar = []; st.near = !why;
    ui.words(0, 0.485, 0.05, "SAVE PHOTO", "#ffffff", {}, "シャシンヲ ホゾン"); ui.sign(0, 0.485, 0.05, "SAVE", "#ffffff");
    ui.button(0, 0.15, 0.56, 0.115, why ? "#3a3f48" : PCOL.BLUE, why || t("[SCREENSHOT] Full screen without HUD: press the screenshot key of your device (best quality)", "[SCREENSHOT] 全画面・表示なし: 端末のスクリーンショットで保存 (一番きれい)"), "shot", t("SCREENSHOT", "スクショ"));
    if (busy) {
      ui.block(0, 0, 0.56, 0.115, "#10141c", t("Making the image ... stay near the place", "画像を作っています ... その場所の近くにいてください"), 0.012, null);
      this.saveBar(ui, F);
    } else ui.button(0, 0, 0.56, 0.115, mine ? "#f5c542" : "#1f8a48", mine ? t("[COPY] Open the text field again", "[COPY] コピー用の文字の欄をもう一度開く") : t("[IMAGE FILE] Make a JPEG picture", "[IMAGE FILE] 写真を画像ファイル (JPEG) にする") + (far ? t(" (far away: only the small photo, enlarged)", " (撮影場所から遠いので、小さい写真の拡大になります)") : ""), mine ? "copy" : "file", mine ? t("COPY IMAGE", "ガゾウヲ コピー") : t("IMAGE FILE", "ガゾウ ファイル"));
    var other = busy ? "stop" : mine && F.size ? "file" : "small";                       // a small file was made: this button makes the big one
    ui.button(-0.144, -0.14, 0.274, 0.1, "#4a525e", busy ? t("[STOP] Do not make the image", "[STOP] 画像を作るのをやめる") : other === "file" ? t("[BIG FILE] Make the big image", "[BIG FILE] 大きい画像を作る") : t("[SMALL FILE] Smaller image, short text (when the big one does not work)", "[SMALL FILE] 小さい画像 (大きい方がうまくいかないとき用)"), other, busy ? t("STOP", "ヤメル") : other === "file" ? t("BIG FILE", "オオキイ") : t("SMALL FILE", "チイサイ"));
    ui.button(0.144, -0.14, 0.274, 0.1, PCOL.GREY, t("[BACK] Photo", "[戻る] 写真"), "back", t("BACK", "戻る"));
    ui.sign(0, 0.15, 0.05, "SCREEN", "#ffffff"); if (!busy) ui.sign(0, 0, 0.05, mine ? "COPY" : "FILE", "#ffffff"); ui.sign(-0.144, -0.14, 0.045, busy ? "STOP" : other === "file" ? "L" : "S", "#ffffff"); ui.sign(0.144, -0.14, 0.045, "<", "#ffffff");
    var jp = isJP(pid), W = busy ? [jp ? "ソノバデ マッテネ" : "STAY NEAR THE PLACE"] : mine ? ["CTRL+A  CTRL+C", jp ? "ブラウザノ アドレスニ ハル" : "PASTE IN THE ADDRESS BAR"] : [jp ? "スクショガ イチバン キレイ" : "SCREENSHOT = BEST"];
    for (var i = 0; i < W.length; i++) ui.words(0, -0.25 - i * 0.055, 0.036, W[i], i || busy ? "#ffffff" : "#ffd83a", { maxW: 0.54 });
    drawPhoto(ui, p, 0, 0.335, 0.33, { tiles: PHONES[pid], keep: 170, dz: 0.004, prompt: t("This photo", "この写真"), max: Math.max(1, Math.min(40, ui.meshesLeft() - 12)) });
    ui.hud([t("Save the photo as a real picture", "写真を本物の画像として保存"),
            t("[ 1 ] SCREENSHOT (best quality)", "[ 1 ] SCREENSHOT (一番きれい)"), t("The HUD goes away, then press:", "まわりの表示が消えたら、このキー:"), "Windows: Win + PrintScreen", "Mac: Command + Shift + 3", "Chromebook: Ctrl + Show windows",
            t("Phone / tablet: power + volume button", "スマホ・タブレット: 電源 + 音量ボタン"), t("Click = back", "クリック = 戻る"),
            t("[ 2 ] IMAGE FILE (JPEG as text)", "[ 2 ] IMAGE FILE (画像データを文字で出す)"), t("Copy the text into the address bar", "文字を全部コピーして、ブラウザの"), t("of a new browser tab, press Enter", "新しいタブのアドレス欄に貼って Enter"), t("Right click the picture: save", "出てきた写真を右クリックして保存")]);
  },
  saveBar: function (ui, F) {                                              // progress: one more piece for every 10 %, and the number
    var st = ui.state, k = Math.min(10, Math.floor(photoFileDone(F) * 10)), i;
    for (i = st.bar.length; i < k; i++) st.bar.push(ui.part(-0.234 + i * 0.052, -0.035, 0.046, 0.022, "#40d070", 0.006, 0.006, "#40d070"));
    var s = Math.floor(photoFileDone(F) * 100) + " / 100";
    if (st.barText === s && st.barIds && st.barIds.length && PMESH[st.barIds[0]]) return;
    for (i = 0; st.barIds && i < st.barIds.length; i++) ui.remove(st.barIds[i]);
    st.barText = s; st.barIds = ui.sign(0, 0.014, 0.046, s, "#ffffff", { bg: "#10141c", display: true });
  },
  onTick: function (pid, ui) {                                             // walked near the place, or away from it
    var L = photosOf(pid), p = L[this.index(pid, ui.state.id)], F = PHOTO_FILES[pid], ph = PHONES[pid];
    if (ui.state.auto) { ui.state.auto = false; if (!galFeed(pid, ui.state.id) && PHONES[pid] === ph) ui.refresh(); return; }
    if (p && ui.state.view === "save" && F && F.step !== "done") { this.saveBar(ui, F); return; }
    if (p && ui.state.near !== !realPhotoWhyNot(pid, p)) phoneRenderApp(PHONES[pid]);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, L = photosOf(pid), i = this.index(pid, st.id), p = L[i];
    if (btn !== "delete") st.sure = null;
    st.wait = false;
    if (btn === "camera") { PD(pid).camVideo = false; ui.open("camera"); return false; }
    if (btn === "video") { ui.open("video"); return false; }
    if (!p) return true;
    if (btn === "real" || btn === "photo") {
      var why = realPhotoWhyNot(pid, p);
      if (why) { pmsg(pid, "[GALLERY] " + why, "#ffb060"); return true; }
      openRealPhoto(pid, p, { back: "gallery" });
      return false;
    }
    if (btn === "save" || btn === "menu") { st.view = btn; return true; }
    if (btn === "album" || btn === "back") { st.view = btn === "back" ? "menu" : null; return true; }
    if (btn === "shot") {
      var no = realPhotoWhyNot(pid, p);
      if (no) { pmsg(pid, "[SAVE] " + no, "#ffb060"); return true; }
      if (!phoneHudOn(pid)) pmsg(pid, "[SAVE] " + ui.t("The picture fills the screen: press Win + PrintScreen (Mac: Command + Shift + 3, phone / tablet: power + volume). Click = back", "写真だけの画面になります。Windows: Win + PrintScreen、Mac: Command + Shift + 3、スマホ・タブレット: 電源 + 音量ボタン。クリック = 戻る"), "#8fd0ff");
      openRealPhoto(pid, p, { back: "gallery", shot: true, ms: PHONE_CONFIG.CAM_SHOT_MS });
      return false;
    }
    if (btn === "file" || btn === "small") {
      photoFileClear(pid);
      if (photoFileStart(pid, p, btn === "file" ? 0 : 1).flat) pmsg(pid, "[SAVE] " + ui.t("The place is far away, so the image is the small photo enlarged. Near the place it gets much sharper.", "撮影場所から遠いので、小さい写真を拡大した画像になります。その場所の近くで保存すると、ずっと細かくなります。"), "#ffb060");
      return true;
    }
    if (btn === "stop") { photoFileClear(pid); return true; }
    if (btn === "copy") {
      if (!phoneHudOn(pid)) pmsg(pid, "[SAVE] " + ui.t("Copy all the text, paste it into the address bar of a new browser tab, press Enter. Then right click the picture: save", "文字を全部コピーして、ブラウザの新しいタブのアドレス欄に貼って Enter。出てきた写真を右クリックして保存"), "#8fd0ff");
      photoFileShow(pid); return false;
    }
    if (btn === "newer" || btn === "older") { st.id = L[(i + (btn === "older" ? 1 : L.length - 1)) % L.length].id; return true; }
    if (btn === "fav") { p.fav = !p.fav; photosSave(pid, p); return true; }
    if (btn === "sns") { psafe(function () { openSnsComposerWithPhoto(pid, p); }, null); return false; }
    if (btn === "delete") {
      if (st.sure !== p.id) { st.sure = p.id; return true; }
      st.sure = null;
      photoDelete(pid, p.id);
      st.id = L.length ? L[Math.min(i, L.length - 1)].id : null;
      pmsg(pid, "[GALLERY] " + tl(pid, "PHOTO DELETED", "PHOTO DELETED (写真を削除しました)") + " (" + L.length + "/" + PHONE_CONFIG.CAM_MAX_PHOTOS + ")", "#ffb060");
      return true;
    }
    return false;
  }
});
