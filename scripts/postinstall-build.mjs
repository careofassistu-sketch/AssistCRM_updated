// Automatically builds the Vite frontend (dist/) during `npm install` if missing
// (e.g. on Hostinger Express/Node.js presets that run `npm install` without `npm run build`).
// Uses Vite & esbuild JS APIs directly — zero `npx` or child process spawning.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distIndex = path.join(rootDir, 'dist', 'index.html');
const serverBundle = path.join(rootDir, 'server-bundle.mjs');
const serverTs = path.join(rootDir, 'server.ts');

async function main() {
  if (!fs.existsSync(distIndex)) {
    try {
      const { build } = await import('vite');
      console.log('[Assist CRM] dist/index.html missing — building React frontend via Vite...');
      await build({ root: rootDir });
    } catch (err) {
      console.warn(
        '[Assist CRM] Skipping automatic Vite frontend build in postinstall:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  if (!fs.existsSync(serverBundle) && fs.existsSync(serverTs)) {
    try {
      const esbuild = await import('esbuild');
      console.log('[Assist CRM] server-bundle.mjs missing — compiling Express backend...');
      await esbuild.build({
        entryPoints: [serverTs],
        bundle: true,
        platform: 'node',
        format: 'esm',
        target: 'node22',
        packages: 'external',
        outfile: serverBundle,
      });
    } catch {
      // Optional in --omit=dev installs: server.js falls back cleanly to server.ts on Node 22
    }
  }
}

main().catch((err) => {
  console.warn('[Assist CRM] postinstall check warning:', err instanceof Error ? err.message : err);
});
