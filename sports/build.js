// sports/build.js - sports only (testing): node sports/build.js -> sports/dist_world_code.js
// The casino builds (node build.js) always include sports.
const path = require("path");
const { listSrc, buildOne } = require("../tools/buildlib");
(async () => {
  const errors = await buildOne("Sports (Ping Pong + Billiards)", [...listSrc(path.join(__dirname, "src")), path.join(__dirname, "..", "glue", "sports_only.js")], path.join(__dirname, "dist_world_code.js"));
  if (errors) { console.error("[build] FAILED"); process.exit(1); }
  console.log("[build] OK - 0 errors");
})();
