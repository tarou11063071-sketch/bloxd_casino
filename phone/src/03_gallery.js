// ============================================================================
// 03_gallery.js  -  GALLERY: one big photo, newest first
//   Click the photo: the real picture in full screen (03_camera_real.js), when the place is near.
//   On the phone: the photo as boxes (as many as fit). In the right HUD: its pixels as
//   colored blocks, and below it date, place, zoom, filter and who is in the picture.
//   PREV / NEXT, FAV, DELETE (asks once), POST TO SNS, CAMERA, VIEW (size of the HUD photo)
// ============================================================================
// Data of a photo as lines of text
function photoExif(pid, p) {
  return [photoDate(p.time) + "   " + p.mode + (p.fav ? "   [FAV]" : ""),
          "ZOOM: " + camZoomText(p.zoom) + "   FILTER: " + p.filter,
          tl(pid, "Place: ", "座標: ") + "X " + p.pos[0] + "  Y " + p.pos[1] + "  Z " + p.pos[2],
          tl(pid, "People: ", "写っている人: ") + (photoWho(pid, p) || tl(pid, "none", "なし"))];
}

registerApp({
  id: "gallery", name: "GALLERY", jp: "アルバム", iconColor: "#f4f5f8", icon: [0, 0.2, 0.2, 0.3, "#f5a623"], defaultInstalled: true, since: 1, price: 0, closer: true,
  description: "Your photos (up to 8).", descJp: "撮った写真のアルバム (最大8枚)。",
  index: function (pid, id) { var L = photosOf(pid); for (var i = 0; i < L.length; i++) if (L[i].id === id) return i; return -1; },
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, L = photosOf(pid), i = Math.max(0, this.index(pid, st.id)), p = L[i], max = PHONE_CONFIG.CAM_MAX_PHOTOS;
    var y1 = -0.215, y2 = -0.335, gold = "#f5c542", text = textOn(pid), sure = p && st.sure === p.id;
    ui.button(p ? 0.216 : 0, y2, p ? 0.13 : 0.4, 0.1, "#4a525e", t("[CAMERA] Take a photo", "[CAMERA] 撮影する"), "camera", p && lettersOn(pid) ? "CAM" : "CAMERA");
    if (st.id === undefined) st.wait = camPending(pid) > 0;             // the newest one is still being calculated
    if (!p) {
      ui.block(0, 0.26, 0.56, 0.38, "#20242c", t("No photos yet. Take one with CAMERA.", "写真がまだありません。CAMERA で撮影できます。"), 0.01);
      ui.sign(0, 0.26, 0.09, "0/" + max, "#ffffff", { display: true });
      ui.sign(0, y2, 0.05, "CAMERA", "#ffffff");
      ui.words(0, 0.0, 0.05, "NO PHOTOS YET", "#ffd83a"); ui.words(0, -0.09, 0.034, "TAKE ONE WITH CAMERA", "#ffffff", { maxW: 0.54 });
      ui.hud([t("Photos: ", "写真: ") + "0/" + max, t("Take one with CAMERA.", "CAMERA で撮影できます。")]);
      return;
    }
    st.id = p.id;
    var fit = photoFitNo(pid), E = photoExif(pid, p), why = realPhotoWhyNot(pid, p), big = t("[REAL PHOTO] Full screen", "[REAL PHOTO] 本物の画面を全画面で見る");
    E.push(why || t("Click the photo = real picture, full screen", "写真をクリック = 本物の画面で全画面表示"));
    st.near = !why;
    ui.zone(0, 0.26, 0.56, 0.374, "real");
    ui.block(0, 0.26, 0.576, 0.389, p.fav ? gold : "#e8ecf2", E.join("  "), 0.012, null);
    ui.button(-0.216, y1, 0.13, 0.1, PCOL.GREY, t("[PREV] Newer photo", "[PREV] 新しい写真"), "newer", "PREV");
    ui.button(-0.072, y1, 0.13, 0.1, p.fav ? gold : "#3a3520", p.fav ? t("[FAV: ON] Remove from favorites", "[FAV: ON] お気に入りを外す") : t("[FAV: OFF] Add to favorites", "[FAV: OFF] お気に入りに追加"), "fav", "FAV");
    ui.button(0.072, y1, 0.13, 0.1, sure ? "#f03030" : "#5a2a2e", sure ? t("[DELETE] Click again to delete", "[DELETE] もう一度クリックで削除") : t("[DELETE] This photo", "[DELETE] この写真を削除"), "delete", sure ? "OK?" : "DELETE");
    ui.button(0.216, y1, 0.13, 0.1, PCOL.GREY, t("[NEXT] Older photo", "[NEXT] 古い写真"), "older", "NEXT");
    ui.button(-0.144, y2, 0.274, 0.1, "#c8386e", t("[POST TO SNS] Use this photo", "[POST TO SNS] この写真を投稿する"), "sns", "POST TO SNS");
    ui.button(0.072, y2, 0.13, 0.1, "#2a3a4a", t("[VIEW] Photo in the HUD: ", "[VIEW] 右上の写真の見え方: ") + (PHOTO_FITS[fit] ? (fit + 1) + "/" + PHOTO_FITS.length : "OFF"), "view", "VIEW");
    if (lettersOn(pid)) {                                                               // block letters: short, big
      var S = [photoDate(p.time).slice(5), camZoomText(p.zoom) + " " + p.filter, "X" + p.pos[0] + " Y" + p.pos[1] + " Z" + p.pos[2], letterText(p.subjects.join(" "))];
      for (var a = 0; a < 4; a++) if (S[a]) ui.words(0, 0.036 - a * 0.046, 0.034, S[a], a ? "#ffffff" : "#ffd83a", { maxW: 0.54 });
    } else if (text) for (var k = 0; k < Math.min(4, E.length); k++) ui.label(0, 0.035 - k * 0.046, 0.56, 0.046, E[k], PD(pid).theme, "#ffffff");      // below the photo
    var extra = text ? 0 : why ? 28 : 33;                                            // boxes for the marks on the buttons
    drawPhoto(ui, p, 0, 0.26, 0.56, { tiles: PHONES[pid], keep: 150, dz: 0.008, prompt: why ? E.join("  ") : big, btn: "real", max: Math.max(1, ui.meshesLeft() - (ui.meshesLeft() > 60 ? extra : 0)) });
    if (text || ui.meshesLeft() < 20) { ui.hud(this.lines(pid, i, L.length, E), p); return; }
    if (!why) {                                                           // full screen mark in the corner of the photo
      ui.part(0.24, 0.108, 0.06, 0.05, "#10141a", 0.016, 0.006, "#10141a");
      ui.part(0.224, 0.12, 0.02, 0.006, "#ffffff", 0.022, 0.006, "#ffffff"); ui.part(0.217, 0.114, 0.006, 0.018, "#ffffff", 0.022, 0.006, "#ffffff");
      ui.part(0.256, 0.096, 0.02, 0.006, "#ffffff", 0.022, 0.006, "#ffffff"); ui.part(0.263, 0.102, 0.006, 0.018, "#ffffff", 0.022, 0.006, "#ffffff");
    }
    var c = p.fav ? "#1c1608" : gold, q = function (x, y, w, h, col) { ui.part(x, y, w, h, col, 0.016, 0.006, col); };
    ui.sign(-0.216, y1, 0.05, "<", "#ffffff"); ui.sign(0.216, y1, 0.05, ">", "#ffffff");
    q(-0.072, y1, 0.056, 0.02, c); q(-0.072, y1, 0.02, 0.056, c);                                                   // favorite
    if (sure) ui.sign(0.072, y1, 0.044, "OK", "#ffffff"); else { q(0.072, y1 - 0.006, 0.036, 0.04, "#ffffff"); q(0.072, y1 + 0.022, 0.054, 0.009, "#ffffff"); }   // bin
    q(0.216, y2 - 0.003, 0.062, 0.042, "#ffffff"); q(0.206, y2 + 0.021, 0.022, 0.01, "#ffffff"); ui.part(0.216, y2 - 0.003, 0.026, 0.026, "#4a525e", 0.02, 0.006, "#2c323a");   // camera
    ui.sign(-0.144, y2, 0.05, "SNS", "#ffffff");
    q(0.072, y2, 0.06, 0.044, "#9ad0ff"); ui.part(0.072, y2, 0.046, 0.03, "#2a3a4a", 0.02, 0.006, "#1c2833");                                                     // view
    ui.sign(0, -0.02, 0.06, (i + 1) + "/" + L.length, "#ffffff", { bg: PD(pid).theme });
    ui.hud(this.lines(pid, i, L.length, E), p);
  },
  lines: function (pid, i, n, E) { return [tl(pid, "Photo ", "写真 ") + (i + 1) + "/" + n].concat(E); },
  onTick: function (pid, ui) {                                             // walked near the place, or away from it
    var L = photosOf(pid), p = L[this.index(pid, ui.state.id)];
    if (p && ui.state.near !== !realPhotoWhyNot(pid, p)) phoneRenderApp(PHONES[pid]);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, L = photosOf(pid), i = this.index(pid, st.id), p = L[i];
    if (btn !== "delete") st.sure = null;
    st.wait = false;
    if (btn === "camera") { ui.open("camera"); return false; }
    if (!p) return true;
    if (btn === "real") {
      var why = realPhotoWhyNot(pid, p);
      if (why) { pmsg(pid, "[GALLERY] " + why, "#ffb060"); return true; }
      openRealPhoto(pid, p, { back: "gallery" });
      return false;
    }
    if (btn === "view") { photoFitSet(pid, (photoFitNo(pid) + 1) % PHOTO_FITS.length); return true; }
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
