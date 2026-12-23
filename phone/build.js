// phone/build.js - phone only: node phone/build.js  -> phone/dist_world_code.js
const path = require("path");
const { listSrc, buildOne } = require("../tools/buildlib");
(async () => {
  const errors = await buildOne("Private 3D Smartphone", [...listSrc(path.join(__dirname, "src")), path.join(__dirname, "..", "glue", "phone_only.js")], path.join(__dirname, "dist_world_code.js"), { short: true, pack: true, keep: ["PHONE_CONFIG"], alias: "PHONE_CONFIG" });
  if (errors) { console.error("[build] FAILED"); process.exit(1); }
  console.log("[build] OK - 0 errors");
})();
