// build.js - node build.js
//   dist_world_code.js     : casino + sports (ping pong / billiards), one world code
//   Sports are always built in with the casino. The phone is not part of the casino build.
//   (phone: node phone/build.js   building only: node building/build.js   sports test build: node sports/build.js)
const path = require("path");
const { listSrc, buildOne } = require("./tools/buildlib");
const R = (...p) => path.join(__dirname, ...p);

(async () => {
  let errors = 0;
  const sports = [...listSrc(R("sports", "src")), R("glue", "sports_casino.js")];
  errors += await buildOne("Casino + Sports", [...listSrc(R("building", "src")), ...listSrc(R("src")), ...sports, R("glue", "persist.js"), R("glue", "casino_sports.js")], R("dist_world_code.js"));
  if (errors) { console.error("[build] FAILED with " + errors + " error(s)"); process.exit(1); }
  console.log("[build] OK - 0 errors");
})();
