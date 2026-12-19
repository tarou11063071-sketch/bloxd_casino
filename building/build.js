// building/build.js - casino building only: node building/build.js -> building/dist_world_code.js
const path = require("path");
const { listSrc, buildOne } = require("../tools/buildlib");
(async () => {
  const errors = await buildOne("Casino Building", [...listSrc(path.join(__dirname, "src")), path.join(__dirname, "..", "glue", "building_only.js")], path.join(__dirname, "dist_world_code.js"));
  if (errors) { console.error("[build] FAILED"); process.exit(1); }
  console.log("[build] OK - 0 errors");
})();
