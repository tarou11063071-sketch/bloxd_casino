// phone/build.js - phone only: node phone/build.js  -> phone/dist_world_code.js and .min.js (to paste)
// The game takes 512,000 characters of code. Everything together is longer, so the parts in OUT are left out:
//   node build.js            the town with its economy, without Blokemon
//   node build.js --full     dist_full.js: everything, only for the tests (npm test makes it by itself)
const OUT = /^04_(dmon|epc_d_box)/, MAX = 512000;
const path = require("path"), fs = require("fs");
const { listSrc, buildOne } = require("../tools/buildlib");
// what the tests look at or change stays a name of the top level in the short file
const top = [...new Set(fs.readdirSync(path.join(__dirname, "test")).flatMap((f) => fs.readFileSync(path.join(__dirname, "test", f), "utf8").match(/\b[A-Za-z_$][\w$]*/g)))];
const all = [...listSrc(path.join(__dirname, "src")), path.join(__dirname, "..", "glue", "phone_only.js")];
if (process.argv.includes("--full")) { fs.writeFileSync(path.join(__dirname, "dist_full.js"), all.map((f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n")).join("\n")); process.exit(0); }
(async () => {
  const errors = await buildOne("Private 3D Smartphone", all.filter((f) => !OUT.test(path.basename(f))), path.join(__dirname, "dist_world_code.js"), { max: MAX, short: true, pack: true, keep: ["PHONE_CONFIG"], alias: "PHONE_CONFIG", top });
  if (errors) { console.error("[build] FAILED"); process.exit(1); }
  console.log("[build] OK - 0 errors");
})();
