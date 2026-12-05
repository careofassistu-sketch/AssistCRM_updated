// Production entry point for Hostinger Node.js 22 / LiteSpeed (lsnode.js).
// Important: No top-level await here so LiteSpeed's require('server.js') loads cleanly
// without triggering ERR_REQUIRE_ASYNC_MODULE, while also working via `node server.js`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const compiledServerPath = path.resolve(__dirname, 'dist-server', 'server.mjs');

if (!fs.existsSync(compiledServerPath)) {
  console.error(
    '[Assist CRM] Compiled backend not found at dist-server/server.mjs. Run "npm run build" before starting the server.'
  );
  process.exit(1);
}

import(pathToFileURL(compiledServerPath).href).catch((err) => {
  console.error('[Assist CRM] Failed to start compiled backend:', err);
  process.exit(1);
});
