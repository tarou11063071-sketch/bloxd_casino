// phone/test/run_all.js - all tests of the phone, the long ones in parts, as many at the same time as the computer has processors
//   node build.js && node test/run_all.js        only some of them: node test/run_all.js econ shop
const fs = require("fs"), os = require("os"), path = require("path"), { spawn } = require("child_process");
const PARTS = { mon: "data ui_jp ui_en map_jp map_en fights_jp fights_en rules walk vs rank bot0 bot1 bot2", shop: "town swap pvp land vend gold kinds lost full owner visit office mend npc shelf crowd", econ: "price req tax life co work stock build flat homes group big world keep wages fun ekey old tuto lang gift prize snsrule rtp seek trees level tip macro rent auc fact firm use broke app" }, only = process.argv.slice(2);
const jobs = [], bad = []; let run = 0, done = 0;
for (const f of fs.readdirSync(__dirname).filter((n) => /_test\.js$/.test(n))) { const n = f.replace("_test.js", ""); if (!only.length || only.includes(n)) for (const p of (PARTS[n] || "").split(" ")) jobs.push([f, p]); }
require("child_process").execFileSync(process.execPath, [path.join(__dirname, "..", "build.js"), "--full"]);
const all = jobs.length;
const next = () => {
  while (run < Math.max(2, os.cpus().length) && jobs.length) {
    const [f, p] = jobs.shift(), env = Object.assign({}, process.env); let out = ""; delete env.PART; if (p) env.PART = p; if (/^(mon|pc)_/.test(f)) env.FILE = path.join(__dirname, "..", "dist_full.js"); run++;      // Blokemon is not in the paste file
    const c = spawn(process.execPath, [path.join(__dirname, f)], { env }); c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", (d) => (out += d));
    c.on("close", (code) => { run--; done++; if (code !== 0) bad.push("== " + f + " " + p + "\n" + out.slice(-3000)); if (done === all) { console.log(bad.join("\n") + (bad.length ? "\n" : "") + "[run_all] " + (all - bad.length) + " of " + all + " OK"); process.exitCode = bad.length ? 1 : 0; } else next(); });
  }
};
next();
