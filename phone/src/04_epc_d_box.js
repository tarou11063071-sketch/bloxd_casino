// ============================================================================
// 04_epc_d_box.js  -  Computer: Blokemon PC Box, the team and the box of the phone game side by side
// ----------------------------------------------------------------------------
// It works on the saved game itself (bmG / bmSave): what is moved or changed here is there at once on the phone, and the other way round.
// st.a = chosen one of the team, st.b = of the box (-1 none), st.V = the same for bmOneClick of 04_dmon_ui.js, which does the changes.
// ============================================================================
var BOX_WORDS = [["HP", "HP"], ["ATK", "攻"], ["DEF", "防"], ["SpA", "特攻"], ["SpD", "特防"], ["Spe", "速"]];      // short: three of them in one line beside the list
pcApp("box", "Blokemon PC Box", "ブロモンボックス", "paw", "#b5402a", {
  word: "PC BOX", wordJp: "ブロモン", few: true,
  render: function (pid, ui) { var st = ui.state; if (!st.V) { st.V = { page: 0 }; st.v = "list"; st.a = 0; st.b = -1; } pcHead(ui); this.draw(ui); },
  busy: function (pid) { return bmV(pid).B ? tl(pid, "A battle is going on: finish it on the phone first", "対戦中です。先にスマホで決着をつけてください") : bmG(pid).le ? tl(pid, "Not during the league", "リーグの間は変更できません") : ""; },
  draw: function (ui) {
    var pid = ui.pid, st = ui.state, G = bmG(pid), t = ui.t;
    gBegin(st);
    if (!G) { gt(ui, "a", 0, 0.08, 0.06, t("You have no Blokemon yet.", "ブロモンのデータがまだありません。"), "#ffffff"); gt(ui, "b", 0, -0.02, 0.05, t("Start BLOKEMON on the phone first (free in the Store).", "先にスマホの「ブロモン」(ストアで無料) を始めてください。"), "#c3ccd8"); gFlush(ui); return; }
    if (st.a >= G.P.length) st.a = -1;
    if (st.b >= G.X.length) st.b = -1;
    if (st.a < 0 && st.b < 0) st.a = 0;
    if (st.last === undefined || (st.last ? st.b : st.a) < 0) st.last = st.b >= 0 && st.a < 0;      // true: the one in the box was chosen last
    st.V.box = !!st.last; st.V.who = st.last ? st.b : st.a;
    this[st.v](ui, G, st, st.last ? G.X[st.b] : G.P[st.a], t); gFlush(ui);
  },
  btns: function (ui, L, y) { var w = 1.8 / L.length, i; for (i = 0; i < L.length; i++) if (L[i]) gb(ui, "b" + i, -0.9 + w * (i + 0.5), y, w - 0.014, 0.092, L[i][2] || "#2b303c", L[i][0], L[i][1], 0.046); },
  list: function (ui, G, st, u, t) {
    var i, y, q, n, per = 8, pages = Math.max(1, Math.ceil(G.X.length / per)), S, k;
    st.page = Math.max(0, Math.min(st.page || 0, pages - 1)); S = bmStats(u);
    gt(ui, "ha", -0.9, 0.395, 0.046, t("TEAM  ", "手持ち  ") + G.P.length + " / 6", "#ffe25a", "left"); gt(ui, "hb", -0.02, 0.395, 0.046, t("BOX  ", "ボックス  ") + G.X.length + " / " + BM_BOX, "#ffe25a", "left");
    gq(ui, "pa", -0.215, 0.055, 1.39, 0.62, "#1b212e", -0.003); gq(ui, "pc", 0.7, 0.055, 0.41, 0.62, pMix(BM_TYPES[BM_DEX[u.s].ty[0]][2], "#141a26", 0.45), -0.003);
    if (st.a >= 0) gq(ui, "sa", -0.48, 0.31 - st.a * 0.102, 0.85, 0.099, st.last ? "#2c4468" : "#2a62b8", 0); if (st.b >= 0 && Math.floor(st.b / per) === st.page) gq(ui, "sb", 0.225, 0.3265 - st.b % per * 0.0775, 0.5, 0.075, st.last ? "#2a62b8" : "#2c4468", 0);
    for (i = 0; i < G.P.length; i++) {
      q = G.P[i]; y = 0.31 - i * 0.102; k = q.h / bmMax(q);
      n = tagInk("#8fa0bc") + (i + 1) + " " + tagInk("#ffffff") + bmMon(ui, q.s) + tagInk("#ffe25a") + "  Lv" + q.l + "  " + bmTypes(ui, q.s); gt(ui, "n" + i, -0.76, y + 0.023, gFit(n, 0.69, 0.043), n, "#ffffff", "left");
      gt(ui, "p" + i, -0.76, y - 0.023, 0.038, "HP " + q.h + "/" + bmMax(q) + (q.t ? " " + bmW(t, BM_STATUS[q.t]) : "") + tagInk("#dbe5ec") + "   " + t("Nature ", "性格 ") + bmW(t, BM_NATURES[q.n]), k > 0.5 ? "#6df0a0" : k > 0.2 ? "#ffd860" : "#ff9a9a", "left");
      gz(ui, -0.48, y, 0.86, 0.102, "a:" + i);
    }
    if (!G.X.length) { gt(ui, "e1", 0.225, 0.1, 0.04, t("The box is empty.", "ボックスは空です。"), "#c3ccd8"); gt(ui, "e2", 0.225, 0.04, 0.034, t("New ones come here when the team is full", "手持ちが6体のとき、ここに入ります"), "#c3ccd8"); }
    for (i = 0; i < per && (q = G.X[n = st.page * per + i]); i++) {
      y = 0.3265 - i * 0.0775; q = BM_DEX[q.s].ty.map(function (k) { return tagInk(BM_TYPES[k][3]) + "●"; }).join("") + tagInk("#ffffff") + " " + bmMon(ui, q.s) + tagInk("#ffe25a") + "  Lv" + q.l;
      gt(ui, "x" + i, -0.01, y, gFit(q, 0.48, 0.041), q, "#ffffff", "left"); gz(ui, 0.225, y, 0.51, 0.0775, "b:" + n);
    }
    q = bmMon(ui, u.s); gt(ui, "u1", 0.7, 0.325, gFit(q, 0.38, 0.05), q, "#ffffff"); q = "Lv" + u.l + "  " + bmTypes(ui, u.s); gt(ui, "u2", 0.7, 0.272, gFit(q, 0.38, 0.042), q, "#ffe25a"); q = t("Nature ", "性格 ") + bmW(t, BM_NATURES[u.n]); gt(ui, "u3", 0.7, 0.222, gFit(q, 0.38, 0.04), q, "#ffffff");
    for (i = 0; i < 2; i++) { q = [0, 1, 2].map(function (k) { k += i * 3; return tagInk("#c3ccd8") + bmW(t, BOX_WORDS[k]) + tagInk("#ffffff") + t(" ", "") + S[k]; }).join(t("  ", " ")); gt(ui, "s" + i, 0.7, -0.155 - i * 0.052, gFit(q, 0.38, 0.042), q, "#ffffff"); }
    if (pages > 1) gb(ui, "pg", 0.7, 0.397, 0.41, 0.066, "#3a4560", t("NEXT PAGE ", "次のページ ") + (st.page + 1) + "/" + pages, "page", 0.044);
    q = st.note || this.busy(ui.pid) || t("Choose one on the left and one on the right to swap them", "左と右から1体ずつ選ぶと入れ替えできます"); gt(ui, "nt", 0, -0.285, gFit(q, 1.76, 0.04), q, st.note ? "#ffd860" : "#c3ccd8");
    this.btns(ui, [[t("SWAP", "入れ替え"), "swap", st.a >= 0 && st.b >= 0 ? "#1f8a48" : ""], [st.last ? t("TO THE TEAM", "手持ちに入れる") : t("TO THE BOX", "ボックスへ"), st.last ? "take" : "put", "#1f5fd0"], [t("GO FIRST", "先頭にする"), "first", st.last ? "" : "#1f5fd0"], [t("DETAILS", "詳細・比較"), "v:info"], [t("NATURE", "性格を変更"), "v:nature", "#a83a6a"], [t("MOVES", "技を変更"), "v:moves", "#a83a6a"]], -0.36);
    drawBlokemonSprite(ui, u.s, 0.7, -0.095, 0.27, false, { key: "u", max: 9 });
    for (i = 0; i < G.P.length; i++) drawBlokemonSprite(ui, G.P[i].s, -0.845, 0.268 - i * 0.102, 0.084, false, { key: "i" + i, most: 3 });
  },
  info: function (ui, G, st, u, t) {                         // one, or two side by side: what is higher is green
    var L = [], k, i, x, q, S, O, col;
    if (st.a >= 0) L.push(G.P[st.a]); if (st.b >= 0) L.push(G.X[st.b]);
    for (k = 0; k < L.length; k++) {
      u = L[k]; x = L.length > 1 ? k * 0.905 - 0.4525 : 0; S = bmStats(u); O = L.length > 1 ? bmStats(L[1 - k]) : S;
      gq(ui, "p" + k, x, 0.055, 0.89, 0.72, pMix(BM_TYPES[BM_DEX[u.s].ty[0]][2], "#141a26", 0.6), -0.003);
      drawBlokemonSprite(ui, u.s, x - 0.27, 0.165, 0.24, false, { key: "u" + k, max: 11 });
      [bmMon(ui, u.s) + tagInk("#ffe25a") + "  Lv" + u.l, bmTypes(ui, u.s) + tagInk("#c3ccd8") + "   HP " + u.h + "/" + S[0], t("Nature: ", "性格: ") + bmW(t, BM_NATURES[u.n]) + "  " + bmNatInk(ui, u.n), t("Ability: ", "特性: ") + bmW(t, bmAbi(u).n), t("Holds: ", "持ち物: ") + (u.o ? bmW(t, BM_HELD[u.o].n) : t("nothing", "なし"))].forEach(function (s, i) { gt(ui, "l" + k + i, x - 0.1, 0.37 - i * 0.056, gFit(s, 0.53, i ? 0.04 : 0.052), s, "#ffffff", "left"); });
      for (i = 0; i < 6; i++) { col = S[i] > O[i] ? "#7be495" : S[i] < O[i] ? "#ff9a9a" : "#ffffff"; gt(ui, "s" + k + i, x - 0.42 + i % 3 * 0.29, 0.06 - Math.floor(i / 3) * 0.066, 0.046, tagInk("#c3ccd8") + bmW(t, BM_SHORT[i]) + " " + tagInk(col) + S[i], "#ffffff", "left"); }
      for (i = 0; i < 4; i++) { q = BM_MOVES[u.m[i]]; q = q ? tagInk(BM_TYPES[q.ty][3]) + bmW(t, q.n) + tagInk("#dbe5ec") + "  " + bmMoveInfo(ui, q) + "  PP " + u.p[i] + "/" + q.pp : t("(empty)", "(あき)"); gt(ui, "m" + k + i, x - 0.42, -0.085 - i * 0.056, gFit(q, 0.84, 0.042), q, "#ffffff", "left"); }
    }
    this.btns(ui, [[t("BACK TO THE LIST", "一覧に戻る"), "v:list", "#1f5fd0"], [L.length > 1 ? t("Green = the higher value", "緑 = 高いほう") : t("Choose two in the list to compare", "一覧で2体選ぶと比較できます"), "v:info", "#1c2029"]], -0.36);
  },
  nature: function (ui, G, st, u, t) {
    var i, x, y, N, S = bmStats(u);
    gt(ui, "h", -0.9, 0.39, 0.048, bmMon(ui, u.s) + tagInk("#ffe25a") + "  Lv" + u.l + tagInk("#ffffff") + "   " + t("Nature now: ", "いまの性格: ") + tagInk("#ffd860") + bmW(t, BM_NATURES[u.n]) + "  " + bmNatInk(ui, u.n), "#ffffff", "left");
    gt(ui, "s", -0.9, 0.325, 0.042, BM_SHORT.map(function (q, i) { return tagInk("#c3ccd8") + bmW(t, q) + " " + tagInk(i && BM_NATURES[u.n][2] === i ? "#ff9a80" : i && BM_NATURES[u.n][3] === i ? "#80b8ff" : "#ffffff") + S[i]; }).join("   "), "#ffffff", "left");
    for (i = 0; i < BM_NATURES.length; i++) {
      N = BM_NATURES[i]; x = -0.6 + i % 3 * 0.6; y = 0.23 - Math.floor(i / 3) * 0.115;
      gq(ui, "c" + i, x, y, 0.585, 0.103, u.n === i ? "#1f5a3a" : "#28303f", 0, "nat:" + i, "[" + bmW(t, N) + "]");
      gt(ui, "n" + i, x - 0.275, y, 0.046, bmW(t, N), "#ffffff", "left"); gt(ui, "e" + i, x + 0.28, y, 0.038, N[2] ? tagInk("#ff9a80") + bmW(t, BM_SHORT[N[2]]) + "+ " + tagInk("#80b8ff") + bmW(t, BM_SHORT[N[3]]) + "-" : t("no change", "補正なし"), "#ffffff", "right");
    }
    this.btns(ui, [[t("BACK TO THE LIST", "一覧に戻る"), "v:list", "#1f5fd0"], [st.note || t("Free, any time: +10% / -10%. Click one", "無料で何度でも変更OK (+10% / -10%)"), "z", "#1c2029"]], -0.36);
  },
  moves: function (ui, G, st, u, t) {                        // left: the four it has, right: all it can use
    var V = st.V, P = bmPool(u).filter(function (q) { q = BM_MOVES[q[0]]; return (!V.kind || q.k === V.kind) && (V.ty === undefined || q.ty === V.ty); }), per = 10, pages = Math.max(1, Math.ceil(P.length / per)), i, m, x, y, s, on;
    st.mp = Math.max(0, Math.min(V.page ? st.mp || 0 : 0, pages - 1)); V.page = 1;
    gt(ui, "h", -0.9, 0.39, 0.046, bmMon(ui, u.s) + tagInk("#ffe25a") + "  Lv" + u.l + "  " + bmTypes(ui, u.s), "#ffffff", "left");
    for (i = 0; i < 4; i++) {
      m = BM_MOVES[u.m[i]]; y = 0.3 - i * 0.105; if (V.slot === i) gq(ui, "sl", -0.655, y, 0.506, 0.104, "#ffe040", -0.002);
      gq(ui, "s" + i, -0.655, y, 0.49, 0.09, m ? BM_TYPES[m.ty][2] : "#3a3a42", 0, "slot:" + i, "[" + (m ? bmW(t, m.n) : "-") + "]"); s = m ? bmW(t, m.n) : t("(empty)", "(あき)"); gt(ui, "s" + i, -0.655, y, gFit(s, 0.46, 0.05), s, "#ffffff");
    }
    gb(ui, "fk", -0.655, -0.13, 0.49, 0.085, V.kind ? "#1f8a48" : "#2b303c", t("KIND: ", "種類: ") + (V.kind === "p" ? t("PHYSICAL", "物理") : V.kind === "s" ? t("SPECIAL", "特殊") : V.kind ? t("STATUS", "変化") : t("ALL", "全部")), "kind", 0.046);
    gb(ui, "ft", -0.655, -0.23, 0.49, 0.085, V.ty === undefined ? "#2b303c" : BM_TYPES[V.ty][2], t("TYPE: ", "タイプ: ") + (V.ty === undefined ? t("ALL", "全部") : bmW(t, BM_TYPES[V.ty])), "kty", 0.046);
    s = V.note || t("1. Choose a place on the left  2. Click a move", "1. 左で場所を選ぶ  2. 技をクリックで決定"); gt(ui, "nt", 0.88, 0.39, gFit(s, 1.72 - snsEm(bmMon(ui, u.s) + "  Lv" + u.l + "  " + bmTypes(ui, u.s)) * 0.046, 0.042), s, V.note ? "#7be495" : "#c3ccd8", "right");
    for (i = 0; i < per && P[st.mp * per + i]; i++) {
      m = BM_MOVES[P[st.mp * per + i][0]]; x = -0.073 + i % 2 * 0.65; y = 0.3 - Math.floor(i / 2) * 0.1225; on = u.m.indexOf(m.id) >= 0;
      gq(ui, "c" + i, x, y, 0.638, 0.113, on ? "#1f5a3a" : "#28303f", 0, "learn:" + m.id, "[" + bmW(t, m.n) + "]");
      s = bmW(t, m.n) + "  " + tagInk(BM_TYPES[m.ty][3]) + bmW(t, BM_TYPES[m.ty]) + tagInk("#dbe5ec") + "  " + bmMoveInfo(ui, m) + " PP" + m.pp + (m.acc && m.acc < 100 ? t(" acc", " 命中") + m.acc : ""); gt(ui, "n" + i, x - 0.31, y + 0.024, gFit(s, 0.62, 0.042), s, "#ffffff", "left");
      s = (on ? tagInk("#9cf0b4") + t("in use  ", "使用中  ") : "") + tagInk("#ffe08a") + bmMoveHint(ui, m); gt(ui, "e" + i, x - 0.31, y - 0.026, gFit(s, 0.62, 0.037), s, "#ffffff", "left");
    }
    this.btns(ui, [[t("BACK TO THE LIST", "一覧に戻る"), "v:list", "#1f5fd0"], [t("PAGE BEFORE", "前のページ"), "mp:-1:" + pages], [t("NEXT PAGE ", "次のページ ") + (st.mp + 1) + "/" + pages, "mp:1:" + pages]], -0.36);
  },
  onClick: function (pid, b, ui) {
    var st = ui.state, G = bmG(pid), p = b.split(":"), k = p[0], n = Number(p[1]), V = st.V, t = ui.t, u, busy;
    if (!G || k === "z") return false;
    st.note = V.note = ""; busy = this.busy(pid); u = st.last ? G.X[st.b] : G.P[st.a];
    if (k === "a") { if (st.a === n && !st.last && st.b >= 0) { st.a = -1; st.last = true; } else { st.a = n; st.last = false; } }
    else if (k === "b") { if (st.b === n && st.last) { st.b = -1; st.last = false; } else { st.b = n; st.last = true; } }
    else if (k === "page") st.page++, st.page *= st.page * 8 < G.X.length ? 1 : 0;
    else if (k === "mp") st.mp = (st.mp + n + Number(p[2])) % Number(p[2]);
    else if (k === "v") { if (busy && p[1] !== "list" && p[1] !== "info") st.note = busy; else { st.v = p[1]; V.page = 0; V.kind = ""; V.ty = undefined; V.slot = 0; } }
    else if (busy) st.note = busy;
    else if (k === "swap") {
      if (st.a < 0 || st.b < 0) st.note = t("Choose one on the left and one on the right", "左 (手持ち) と右 (ボックス) から1体ずつ選んでください");
      else if (!(G.X[st.b].h > 0) && !G.P.some(function (q, i) { return i !== st.a && q.h > 0; })) st.note = t("Somebody healthy has to stay in the team", "元気なブロモンが手持ちにいなくなります");
      else { u = G.P[st.a]; G.P[st.a] = G.X[st.b]; G.X[st.b] = u; bmSave(pid); gSound(ui, "exp_collect", 0.35); st.note = bmMon(ui, G.P[st.a].s) + t(" is in the team now", " が手持ちに入りました"); }
    }
    else if (k === "first" && st.last) st.note = t("Only one of the team can go first", "先頭にできるのは手持ちのブロモンだけです");
    else {                                                   // the same as on the phone
      if (k === "kind" || k === "kty") st.mp = 0;
      bmOneClick(ui, G, V, k, n, false); st.note = V.note;
      if (k === "first") st.a = 0;
      if (k === "put" && !V.note) { st.note = bmMon(ui, u.s) + t(" is in the box now", " をボックスに預けました"); st.b = G.X.length - 1; st.last = true; st.a = -1; st.page = Math.floor(st.b / 8); }
      if (k === "take" && !V.note) { st.note = bmMon(ui, u.s) + t(" is in the team now", " が手持ちに入りました"); st.a = G.P.length - 1; st.last = false; st.b = -1; }
      if (k === "nat") st.note = t("The nature is now ", "性格が変わりました: ") + bmW(t, BM_NATURES[u.n]);
    }
    if (PHONES[pid]) this.draw(ui);
    return false;
  }
});
