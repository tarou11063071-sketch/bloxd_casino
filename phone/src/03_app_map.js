// ============================================================================
// 03_app_map.js  -  MAP: only the photo from above (SKY PHOTO, 03_app_map_sky.js). One page with one button, and how much of the ground one sees
// ============================================================================
var MAP_VOID = [24, 28, 40], MAP_READS = 0;           // nothing there; api.getBlock calls so far

// ---- One column of the world ---------------------------------------------------------------
// hint: height of a column next to it, or null. -> { c: [r,g,b], h, empty } or null = not loaded
function mapColumn(x, z, meY, hint) {
  var top = hint === null ? meY + 48 : hint + 5, low = Math.min(meY, hint === null ? meY : hint) - 40, y, b, n, gone = false, plant = null, clear = null, deep = 0, sea = 0, wet = null, k;
  var at = function (yy) { MAP_READS++; b = camBlock(blockAt(x, yy, z)); if (b.unloaded) gone = true; return !b.skip && !b.unloaded; };
  if (typeof api.isBlockInLoadedChunk === "function" && psafe(function () { return api.isBlockInLoadedChunk(x, Math.floor(meY), z); }, true) === false) return null;
  if (hint !== null) for (k = 48; k > 5; k -= 9) if (at(hint + k)) { top = hint + k; break; }      // something high: a tower, a tree on a hill
  for (n = 0; n < 70 && at(top); n++) top++;         // inside a hill: up to the air
  for (y = top; y >= low; y--) {
    if (!at(y)) { if (b.unloaded) y -= 3; if (deep) break; continue; }
    if (b.water) { if (!deep) { sea = y; wet = b.top; } if (++deep > 7) break; continue; }
    if (b.cross) { if (!deep && !plant) plant = b.top; continue; }
    if (b.clear) { if (!deep && !clear) clear = b.top; continue; }
    break;
  }
  if (deep) return { c: camMix(b.water || b.skip || b.unloaded ? camMix(wet, [10, 30, 90], 0.35) : camMix(b.top, wet, 0.5), camMix(wet, [8, 26, 84], 0.62), Math.min(1, deep / 8)), h: sea };
  if (y < low) return gone ? null : { c: MAP_VOID, h: low, empty: true };
  var c = b.top;
  if (plant) c = camMix(c, plant, 0.35);
  if (clear) c = camMix(c, clear, 0.6);
  return { c: c, h: y };
}

registerApp({
  id: "map", name: "Map", jp: "マップ", iconColor: "#2f9a58", icon: [0, 0.08, 0.34, 0.34, "#ff3838"], defaultInstalled: false, price: PHONE_CONFIG.MAP_PRICE, realText: true,
  description: "The real world around you from above, full screen.", descJp: "今いる場所を真上から見る航空写真。",
  render: function (pid, ui) {
    var t = ui.t, L = PHONE_CONFIG.MAP_SKY, z = skySize(pid), i;
    ui.block(0, 0.4, 0.58, 0.1, "#1a5fd0", t("Map", "マップ"), 0.012, null); ui.line(0, 0.4, 0.056, t("Map", "マップ"), "#ffffff");
    ui.line(0, 0.305, 0.038, t("The place where you are, from above", "今いる場所を真上から見ます"), "#cfd6e4");
    ui.button(0, 0.165, 0.58, 0.17, "#25a04a", t("[LOOK] Sky photo", "[見る] 航空写真"), "sky", ui.w("LOOK", "ミル"));
    ui.line(0, 0.02, 0.04, t("How wide", "見える広さ"), "#ffe070");
    for (i = 0; i < L.length; i++) ui.button((i - (L.length - 1) / 2) * 0.147, -0.065, 0.138, 0.1, i === z ? PCOL.GOLD : "#3a4a6a", "", "size:" + i, L[i] + "m");
    ui.line(0, -0.19, 0.036, t("Walk: the picture comes along", "歩くと写真もついてきます"), "#ffffff");
    ui.line(0, -0.25, 0.036, t("J / K: nearer / higher", "J / K: 拡大 / 縮小"), "#ffffff");
    ui.line(0, -0.31, 0.036, t("Click: back", "クリック: 戻る"), "#ffffff");
    ui.hud([t("Sky photo", "航空写真")]);
  },
  onClick: function (pid, btn) {
    if (btn === "sky") { openSky(pid); return false; }
    if (/^size:\d$/.test(btn)) { PD(pid).skyZoom = Number(btn.slice(5)); return true; }
    return false;
  }
});
