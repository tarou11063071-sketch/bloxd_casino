// ============================================================================
// 13_first_lang.js  -  The first thing a new player sees: "Choose your language" (日本語 / English), by itself some seconds after joining
//   The welcome and the tutorial wait until then, so that they come in the right language. /lang jp and /lang en do the same
// ============================================================================
var LANG_WAIT = {}, LANG_T = 0;                              // { player: { at: when the phone opens, n: tries, open: it was opened here, then: what waits } }
function langFirst(pid, then) { LANG_WAIT[pid] = { at: Date.now() + 1500, n: 0, open: false, then: then }; }
function langFirstTick(now) {
  if (now - LANG_T < 250) return;
  LANG_T = now;
  for (var pid in LANG_WAIT) {
    var w = LANG_WAIT[pid], ph = PHONES[pid];
    if (!langAsk(pid)) {                                     // chosen
      delete LANG_WAIT[pid];
      if (w.open && ph && ph.app === "home") closePhone(pid, true);               // the way to the town is free
      w.then(pid); ecoArrow(pid); continue;
    }
    if (ph) w.seen = true;                                   // the player opened it and saw the question
    if (w.open || w.seen || ph || now < w.at || w.n > 4 || typeof api.isAlive === "function" && apiTry("isAlive", pid) === false || !camPos(pid)) continue;
    w.n++; w.at = now + 3000;
    openPhone(pid, "home"); w.open = !!PHONES[pid];
  }
}
