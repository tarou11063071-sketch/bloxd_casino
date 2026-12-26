// ============================================================================
// 10_econ_life.js  -  Jobs, business license, Coins dropped at death, loans, the town project. Companies: 10_econ_corp.js
// ----------------------------------------------------------------------------
// Numbers: ECO in 10_econ.js. Saved for a player: "eco_life" { j: job, v: license, l: loan left, r: loans paid back, k: Coins earned by work, c: [day, extra pay of the courier], s: day of the last salary }
// Saved for the world: "eco_fund" { t: Coins, m: { who: [name, Coins] } }
// ============================================================================
function ecoL(pid) { var d = PD(pid); return d.ecoLife || (d.ecoLife = dbGetJSON(pid, "eco_life", null) || {}); }
function ecoLSave(pid) { dbSetP(pid, "eco_life", JSON.stringify(ecoL(pid))); }
function ecoPay(pid, n, move) {                                    // out of the wallet, or a message
  var d = PD(pid);
  if (d.coins < n) { ecoSay(pid, "Not enough Coins in the wallet: " + pfmt(d.coins) + " / " + pfmt(n), "財布のコインが足りません: " + pfmt(d.coins) + " / " + pfmt(n), "#ff8080"); return false; }
  d.coins = d.coins - n; if (n && !move) statAdd(pid, "spent", n);
  return true;
}

// ---- Jobs ---------------------------------------------------------------------------------------------------
var ECO_JOBS = [
  { id: "miner", en: "Miner", jp: "鉱夫", color: "#4a5a72", item: "Iron Pickaxe", den: "Ores and bars bring +20%", djp: "鉱石の換金 +20%", it: ["Diamond", "Moonstone", "Gold Bar", "Iron Bar", "Copper Bar", "Coal", "Raw Gold", "Raw Iron"] },
  { id: "farmer", en: "Farmer", jp: "農家", color: "#4a7a2a", item: "Wheat", den: "Crops and logs bring +20%", djp: "作物と原木の換金 +20%", it: ["Wheat", "Carrot", "Corn", "Maple Log"] },
  { id: "merchant", en: "Merchant", jp: "商人", color: "#a0622a", item: "Gold Coin", den: "+3 machines, no sales fee", djp: "自販機 +3台、販売手数料なし" },
  { id: "courier", en: "Courier", jp: "運び屋", color: "#7a3a8a", item: "Arrow", den: "Requests pay +30%", djp: "依頼の報酬 +30%" }
];
function ecoJob(pid) { return pid === undefined ? null : ecoL(pid).j || null; }
function ecoJobOf(id) { return ECO_JOBS.filter(function (j) { return j.id === id; })[0] || null; }
function ecoJobSell(pid, item) { var j = ecoJobOf(ecoJob(pid)); return j && j.it && j.it.indexOf(item) >= 0 ? ECO.JOB_SELL : 1; }
function ecoJobSet(pid, id) {
  var L = ecoL(pid), j = ecoJobOf(id), c = L.j ? ECO.JOB_COST : 0;
  if (!j || L.j === id || !ecoPay(pid, c)) return false;
  ecoFundAdd(c); L.j = id; ecoLSave(pid); savePhoneData(pid); ecoDid(pid, "job"); pSound(pid, "big");
  ecoSay(pid, "You are a " + j.en + " now. " + j.den, "職業が「" + j.jp + "」になりました。" + j.djp, "#80ff90");
  return true;
}
function ecoCourier(pid, pay) {                              // extra pay for a request of a player: made by the town, so only so much a day
  var L = ecoL(pid), n;
  if (L.j !== "courier") return 0;
  if (!L.c || L.c[0] !== ecoDay()) L.c = [ecoDay(), 0];
  n = Math.min(Math.floor(pay * (ECO.JOB_REQ - 1) + 0.001), ECO.JOB_REQ_DAY - L.c[1]);
  if (n > 0) { L.c[1] += n; ecoLSave(pid); }
  return Math.max(0, n);
}

// ---- License: strong and precious things in vending machines -----------------------------------------------------
var ECO_LIC = /^(Diamond|Moonstone|Knight|Amethite|Cursemetal|Magmasteel|Rubellite|Serpentite|Astral|Geo)( |$)|^Block of (Diamond|Moonstone|Gold|Emerald|Lunite)$|^Gold (Sword|Pickaxe|Axe|Bow|Helmet|Chestplate|Leggings|Boots|Gauntlets)$/;
function ecoNeedLic(name) { return ECO.LIC > 0 && ECO_LIC.test(name); }
function ecoLic(pid) { var c = coOf(pid); return !!ecoL(pid).v || !!c && c.o === snsWho(pid); }      // the president of a company has one
function ecoLicBuy(pid) {
  if (ecoLic(pid) || !ecoPay(pid, ECO.LIC)) return false;
  ecoFundAdd(ECO.LIC); ecoL(pid).v = 1; ecoLSave(pid); savePhoneData(pid); pSound(pid, "big");
  ecoSay(pid, "You have a business license: your machines may sell diamond things and other precious goods.", "営業許可証を取得しました。ダイヤ装備などの高級品も自販機で売れます。", "#80ff90");
  return true;
}

// ---- Death: a part of the wallet falls down -------------------------------------------------------------------------
// The game says "is about to be killed" for every cause. Only when the player really is dead a moment later the Coins fall
var ECO_BAGS = [], ECO_DYING = {}, ECO_DEAD = {};
function ecoDying(pid) { var p = pid && PPD[pid] && camPos(pid); if (p && ECO.DEATH) ECO_DYING[pid] = { at: Date.now(), p: p.slice() }; }
function ecoAlive(pid) { return typeof api.isAlive !== "function" || apiTry("isAlive", pid) !== false; }
function ecoDeath(pid, p) {
  var now = Date.now(), d = PPD[pid], n, b;
  if (!d || !ECO.DEATH || now - (ECO_DEAD[pid] || 0) < 3000) return;
  p = p || camPos(pid); delete ECO_DYING[pid]; ECO_DEAD[pid] = now; n = Math.floor(d.coins * ECO.DEATH);
  if (n < 1 || !p) return;
  if (coOf(pid)) { ecoSay(pid, "The insurance of your company: you lost no Coins.", "会社の保険のおかげで、コインを落とさずにすみました。", "#80ff90"); return; }
  d.coins = d.coins - n; savePhoneData(pid);
  b = { x: p[0], y: p[1], z: p[2], c: n, o: snsWho(pid), pid: pid, n: pname(pid), at: now, id: null }; ECO_BAGS.push(b);
  if (ECO_BAGS.length > 12) ecoBagEnd(ECO_BAGS[0]);
  ecoSay(pid, "You dropped " + pfmt(n) + " Coins (10% of your wallet). Pick them up within 5 minutes! Coins in the bank are safe.", "財布の10% (" + pfmt(n) + "コイン) を落としました。5分以内に取りに行けば戻ります。銀行のお金は無事です。", "#ff8080");
}
function ecoBagEnd(b, who) {                                 // who: picked it up. Nobody: it goes to the town
  var i = ECO_BAGS.indexOf(b);
  if (i < 0) return;
  ECO_BAGS.splice(i, 1); vmDrop(b.id); delete EC_IDS[b.id];
  if (!who) { ecoFundAdd(b.c); return; }
  PD(who).coins += b.c; savePhoneData(who); pSound(who, "big");
  ecoSay(who, "Picked up: " + pfmt(b.c) + " Coins" + (b.o === snsWho(who) ? "" : " of " + b.n), (b.o === snsWho(who) ? "" : b.n + " さんが落とした ") + pfmt(b.c) + "コインを拾いました", "#80ff90");
}
function ecoBagTick(now, ids) {
  var k, i, b, p;
  for (k in ECO_DYING) { if (!ecoAlive(k)) ecoDeath(k, ECO_DYING[k].p); else if (now - ECO_DYING[k].at > 1500) delete ECO_DYING[k]; }
  for (i = ECO_BAGS.length; i--;) {
    b = ECO_BAGS[i];
    if (b.id === null && !PHONE_CROWD) { b.id = vmMesh("Box", { width: 0.42, height: 0.42, depth: 0.42, diffuseColor: pColor("#e8b923"), emissiveColor: pColor("#a07810"), hideDist: 60 }, [b.x, b.y, b.z], b.y + 0.05); if (b.id !== null) { EC_IDS[b.id] = null; vmAll(b.id, "canAttack", false); ecTag(b.id, b.c + " Coins", "#ffe070", 20); } }
    if (now - b.at > ECO.BAG_MS) { ecoBagEnd(b); continue; }
    if (now - b.at < 1500) continue;
    for (k = 0; k < ids.length; k++) if (PPD[ids[k]] && (p = camPos(ids[k])) && camFar(p, [b.x, b.y, b.z]) < 1.9 && ecoAlive(ids[k])) { ecoBagEnd(b, ids[k]); break; }
  }
}
function ecoBagsBack() { while (ECO_BAGS.length) { var b = ECO_BAGS.pop(); vmDrop(b.id); ecoBoxAdd(b.o, b.c); } }      // the code ends: into the box of the owner

// ---- Loans ---------------------------------------------------------------------------------------------------------------
function ecoCredit(pid, v) { ecoL(pid).k = (ecoL(pid).k || 0) + v; ecoVu(pid, v / 50); ecoLSave(pid); }      // earned by selling, requests and work: friends can not make it up
function ecoLoanMax(pid) {                                   // more with every loan that was paid back, and with what was earned
  var L = ecoL(pid), k = L.k || 0;
  if (k < ECO.LOAN_FIRST || ecoPen(pid)) return 0;
  return Math.floor((ecoVu(pid) < 300 ? 0.5 : 1) * Math.min(ECO.LOAN_MOST * (ecoLevel() > 2 ? 2 : 1), ECO.LOAN_FIRST * Math.pow(2, L.r || 0), Math.max(ECO.LOAN_FIRST, k * 0.3)) / 100) * 100;
}
function ecoLoanTake(pid) {
  var L = ecoL(pid), n = ecoLoanMax(pid);
  if (L.l > 0) { ecoSay(pid, "Pay back the first loan before.", "先に今の借金を返済してください。", "#ff8080"); return 0; }
  if (ecoPenStop(pid)) return 0;
  if (!n) { ecoSay(pid, "Earn " + ECO.LOAN_FIRST + " Coins with CASH, requests or work first.", "換金・依頼・PCの仕事で " + ECO.LOAN_FIRST + " コイン稼ぐと借りられます。", "#ff8080"); return 0; }
  L.l = L.o = Math.ceil(n * (1 + ecoLoanRate(pid))); ecoLSave(pid); PD(pid).coins += n; savePhoneData(pid); pSound(pid, "big");
  ecoSay(pid, "Loan: +" + pfmt(n) + " Coins. To pay back: " + pfmt(L.l) + ". 30% of what you earn is kept back.", pfmt(n) + "コインを借りました。返済額は " + pfmt(L.l) + "コインで、収入の30%が自動で返済に回ります。", "#80ff90");
  return n;
}
function ecoLoanLess(pid, n) {                               // paid back from the wallet, then the bank. -> how much
  var L = ecoL(pid), d = PD(pid), w;
  n = Math.floor(Math.min(n, L.l || 0, Math.max(0, d.coins) + d.bank));
  if (!(n > 0)) return 0;
  w = Math.min(n, Math.max(0, d.coins)); if (w) d.coins = d.coins - w; d.bank -= n - w; L.l -= n;
  if (L.l <= 0) { L.l = 0; L.r = (L.r || 0) + 1; ecoVu(pid, 60); ecoSay(pid, "Loan paid back! You can borrow up to " + pfmt(ecoLoanMax(pid)) + " Coins now.", "借金を完済しました！ 次は " + pfmt(ecoLoanMax(pid)) + "コインまで借りられます。", "#80ff90"); pSound(pid, "big"); }
  ecoLSave(pid); markDirty(pid);
  return n;
}
function ecoHold(pid, v) {
  var d = PD(pid), n, now = Date.now();
  if (!(ecoL(pid).l > 0) || !(v > 0) || !(n = ecoLoanLess(pid, Math.ceil(v * ECO.LOAN_PART)))) return;
  d.ecoHeld = (d.ecoHeld || 0) + n;
  if (ecoL(pid).l > 0 && now - (d.ecoHeldAt || 0) > 8000) { ecoSay(pid, "Paid back from what you earned: " + pfmt(d.ecoHeld) + " (left " + pfmt(ecoL(pid).l) + ")", "収入から " + pfmt(d.ecoHeld) + "コインを返済 (残り " + pfmt(ecoL(pid).l) + ")"); d.ecoHeld = 0; d.ecoHeldAt = now; }
}
function ecoLoanStop(pid) {                                  // a borrowed sum can not be handed on
  if (!(ecoL(pid).l > 0)) return false;
  ecoSay(pid, "Not possible while you have a loan: " + pfmt(ecoL(pid).l) + " Coins left", "借金の返済中は使えません (残り " + pfmt(ecoL(pid).l) + "コイン)", "#ff8080");
  return true;
}

// ---- Town project: taxes, fees and gifts -------------------------------------------------------------------------------------
var ECO_FUND = null;
var ECO_STAGES = [      // English, Japanese, what it brings
  ["Farm shop", "農園の店", "Seeds, fertiliser and hoes in BLOZON", "種・肥料・クワが買える"],
  ["Smithy", "鍛冶屋", "Strong weapons and tools in BLOZON", "強い武器とドリルが買える"],
  ["Town bank", "町の銀行", "Loans up to twice as high", "借金の上限が2倍になる"],
  ["South district", "南地区", "7 more plots, 3 for each player", "土地が7区画増え、1人3つまで"]
];
function ecoFund() { if (!ECO_FUND) { ECO_FUND = dbGetJSON(null, "eco_fund", null) || { t: 0 }; ECO_FUND.m = ECO_FUND.m || {}; } return ECO_FUND; }
function ecoLevel() { var t = ecoFund().t, n = 0; while (n < ECO.FUND.length && t >= ECO.FUND[n]) n++; return n; }
function ecoFundAdd(n, pid) {
  var F = ecoFund(), was = ecoLevel(), w, k, L;
  if (!(n > 0)) return;
  F.t += n;
  if (pid) {
    w = snsWho(pid); F.m[w] = [pname(pid), ((F.m[w] || [])[1] || 0) + n]; L = Object.keys(F.m).sort(function (a, b) { return F.m[b][1] - F.m[a][1]; });
    for (k = 30; k < L.length; k++) delete F.m[L[k]];
  }
  dbSetP(null, "eco_fund", JSON.stringify(F));
  for (k = was; k < ecoLevel(); k++) onlineIds().forEach(function (p) { ecoSay(p, "TOWN PROJECT: " + ECO_STAGES[k][0] + " is being built! " + ECO_STAGES[k][2], "町の事業: 「" + ECO_STAGES[k][1] + "」の建設が始まりました！ " + ECO_STAGES[k][3], "#80ff90"); pSound(p, "big"); });
}
function ecoGift(pid, n) {
  if (!ecoPay(pid, n)) return false;
  ecoFundAdd(n, pid); savePhoneData(pid); pSound(pid);
  ecoSay(pid, "Thank you for " + pfmt(n) + " Coins!", pfmt(n) + "コインの寄付をありがとうございます！", "#80ff90");
  return true;
}
function ecoGivers() { var m = ecoFund().m; return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b[1] - a[1]; }); }
