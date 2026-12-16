import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function readPngHeader(filePath) {
  const buf = fs.readFileSync(filePath);
  const magic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < magic.length; i += 1) {
    assert.equal(buf[i], magic[i], `Invalid PNG magic byte at index ${i}`);
  }
  const ihdrType = buf.subarray(12, 16).toString('ascii');
  assert.equal(ihdrType, 'IHDR');
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height, bytes: buf.length };
}

test('manifest.json uses relative paths for GitHub Pages and valid icons', () => {
  const manifestPath = path.join(ROOT_DIR, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);

  for (const icon of manifest.icons) {
    assert.ok(icon.src.startsWith('./'), `Icon src must be relative: ${icon.src}`);
    const absIcon = path.join(ROOT_DIR, icon.src.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(absIcon), `Missing referenced icon: ${absIcon}`);
  }
});

test('Generated PNG icons and SVG icon are valid', () => {
  const p192 = readPngHeader(path.join(ROOT_DIR, 'icons/icon-192.png'));
  assert.equal(p192.width, 192);
  assert.equal(p192.height, 192);

  const p512 = readPngHeader(path.join(ROOT_DIR, 'icons/icon-512.png'));
  assert.equal(p512.width, 512);
  assert.equal(p512.height, 512);

  const svg = fs.readFileSync(path.join(ROOT_DIR, 'icons/icon.svg'), 'utf8').trim();
  assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
});

test('sw.js v4 precaches all multi-file ES module assets and every precache URL exists on disk', () => {
  const swPath = path.join(ROOT_DIR, 'sw.js');
  const swCode = fs.readFileSync(swPath, 'utf8');
  // Validate JS syntax
  // eslint-disable-next-line no-new-func
  new Function(swCode);

  assert.ok(swCode.includes("jazz-trumpet-sr-v4"), 'sw.js must bump cache version to v4');

  const expectedAssets = [
    './',
    './index.html',
    './manifest.json',
    './src/styles/app.css',
    './src/modules/theory.js',
    './src/modules/patterns.js',
    './src/modules/grading.js',
    './src/modules/staffSvg.js',
    './src/modules/audio.js',
    './src/modules/storage.js',
    './src/modules/app.js',
    './icons/icon.svg',
    './icons/icon-192.png',
    './icons/icon-512.png',
  ];

  for (const asset of expectedAssets) {
    assert.ok(swCode.includes(`'${asset}'`), `sw.js must precache ${asset}`);
    if (asset !== './') {
      const diskPath = path.join(ROOT_DIR, asset.replace(/^\.\//, ''));
      assert.ok(fs.existsSync(diskPath), `Precached asset missing on disk: ${diskPath}`);
    }
  }
  assert.ok(!swCode.includes("'/index.html'"), 'sw.js must not hardcode root-absolute /index.html');
});

test('Multi-file index.html loads native CSS/ES modules, PWA tags, and GitHub Pages helper files exist', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.ok(html.includes('./manifest.json'));
  assert.ok(html.includes('./icons/icon-192.png'));
  assert.ok(html.includes('apple-mobile-web-app-capable'));
  assert.ok(html.includes('./src/styles/app.css'));
  assert.ok(html.includes('<script type="module" src="./src/modules/app.js"></script>'));
  assert.ok(html.includes('btnCalibStart'));
  assert.ok(html.includes('btnToggleTapSound'));
  assert.ok(html.includes('🎺 音符を鳴らす'));
  assert.ok(html.includes('タイミングに合わせてタップ'));
  assert.ok(html.includes('btnDailyStart'));
  assert.ok(html.includes('btnTapAutoTempo'));

  assert.ok(fs.existsSync(path.join(ROOT_DIR, '.nojekyll')));
  assert.ok(fs.existsSync(path.join(ROOT_DIR, '.gitignore')));
});
