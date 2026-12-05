// Production entry point for Hostinger Node.js 22 / LiteSpeed (lsnode.js).
// Important: No top-level await so LiteSpeed's require('server.js') works cleanly without ERR_REQUIRE_ASYNC_MODULE,
// and no npx / child_process spawn at runtime.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const candidates = [
  path.resolve(__dirname, 'server-bundle.mjs'),
  path.resolve(__dirname, 'dist-server', 'server.mjs'),
  path.resolve(__dirname, 'server.ts'),
];

const entryPath = candidates.find((p) => fs.existsSync(p));

if (!entryPath) {
  console.error(
    '[Assist CRM] Backend entry file not found (checked server-bundle.mjs, dist-server/server.mjs, server.ts).'
  );
  process.exit(1);
}

import(pathToFileURL(entryPath).href).catch((err) => {
  console.error(`[Assist CRM] Failed to start backend from ${path.basename(entryPath)}:`, err);
  process.exit(1);
});
