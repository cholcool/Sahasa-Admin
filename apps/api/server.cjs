// Production entry for Hostinger. Its Node.js runner loads the entry file with require(),
// which cannot load our ESM build (dist/main.js uses top-level await → ERR_REQUIRE_ASYNC_MODULE).
// A CommonJS file can still load ESM through dynamic import().
// Kept outside dist/ because `nest build` clears that folder.
const path = require('node:path');
const url = require('node:url');

import(url.pathToFileURL(path.join(__dirname, 'dist', 'main.js')).href).catch((error) => {
  console.error('Failed to start API', error);
  process.exit(1);
});
