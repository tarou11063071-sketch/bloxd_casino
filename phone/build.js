// phone/build.js - phone only: node phone/build.js  -> phone/dist_world_code.js
const path = require("path"), fs = require("fs");
const { listSrc, buildOne } = require("../tools/buildlib");
// what the tests look at or change stays a name of the top level in the short file
const top = [...new Set(fs.readdirSync(path.join(__dirname, "test")).flatMap((f) => fs.readFileSync(path.join(__dirname, "test", f), "utf8").match(/\b[A-Za-z_$][\w$]*/g)))];
(async () => {
  const errors = await buildOne("Private 3D Smartphone", [...listSrc(path.join(__dirname, "src")), path.join(__dirname, "..", "glue", "phone_only.js")], path.join(__dirname, "dist_world_code.js"), { short: true, pack: true, keep: ["PHONE_CONFIG"], alias: "PHONE_CONFIG", top });
  if (errors) { console.error("[build] FAILED"); process.exit(1); }
  console.log("[build] OK - 0 errors");
})();
