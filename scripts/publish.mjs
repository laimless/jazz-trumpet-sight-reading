// Thin wrapper invoking the global github-pages-publish skill engine.

import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const skillScript = path.join(
  os.homedir(),
  '.gemini',
  'config',
  'skills',
  'github-pages-publish',
  'scripts',
  'publish-gh-pages.mjs',
);

const res = spawnSync(
  process.execPath,
  [skillScript, '--source', ROOT_DIR, ...process.argv.slice(2)],
  { stdio: 'inherit' },
);

if (res.error) {
  console.error(res.error.message);
  process.exit(1);
}
process.exit(res.status ?? 0);
