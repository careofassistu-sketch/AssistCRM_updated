// Production entry point for Hostinger Node.js 22 hosting.
// Launches the compiled Express backend directly in the current Node.js process (no npx / no child process).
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

await import(pathToFileURL(compiledServerPath).href);
