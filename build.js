// build.js - node build.js
//   dist_world_code.js     : casino + phone (recommended, one world code)
//   dist_casino_only.js    : casino only
//   (phone only: node phone/build.js   building only: node building/build.js)
const path = require("path");
const { listSrc, buildOne } = require("./tools/buildlib");
const R = (...p) => path.join(__dirname, ...p);

(async () => {
  let errors = 0;
  errors += await buildOne("Casino + Smartphone", [...listSrc(R("building", "src")), ...listSrc(R("src")), ...listSrc(R("phone", "src")), R("glue", "combined.js")], R("dist_world_code.js"));
  errors += await buildOne("Casino only", [...listSrc(R("building", "src")), ...listSrc(R("src")), R("glue", "casino_only.js")], R("dist_casino_only.js"));
  if (errors) { console.error("[build] FAILED with " + errors + " error(s)"); process.exit(1); }
  console.log("[build] OK - 0 errors");
})();
