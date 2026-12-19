// build.js - node build.js
//   dist_world_code.js     : casino + phone + sports (recommended, one world code)
//   dist_casino_only.js    : casino + sports (no phone)
//   Sports (ping pong / billiards) are always built in with the casino.
//   (phone only: node phone/build.js   building only: node building/build.js   sports test build: node sports/build.js)
const path = require("path");
const { listSrc, buildOne } = require("./tools/buildlib");
const R = (...p) => path.join(__dirname, ...p);

(async () => {
  let errors = 0;
  const sports = [...listSrc(R("sports", "src")), R("glue", "sports_casino.js")];
  errors += await buildOne("Casino + Smartphone + Sports", [...listSrc(R("building", "src")), ...listSrc(R("src")), ...listSrc(R("phone", "src")), ...sports, R("glue", "combined.js")], R("dist_world_code.js"));
  errors += await buildOne("Casino + Sports", [...listSrc(R("building", "src")), ...listSrc(R("src")), ...sports, R("glue", "casino_only.js")], R("dist_casino_only.js"));
  if (errors) { console.error("[build] FAILED with " + errors + " error(s)"); process.exit(1); }
  console.log("[build] OK - 0 errors");
})();
