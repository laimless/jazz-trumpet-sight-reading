// Zero-dependency bundler: combines src/template.html, src/styles/app.css, and src/modules/*.js
// into a standalone 1-file index.html at the workspace root.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const MODULE_ORDER = [
  'src/modules/theory.js',
  'src/modules/patterns.js',
  'src/modules/grading.js',
  'src/modules/staffSvg.js',
  'src/modules/audio.js',
  'src/modules/storage.js',
  'src/modules/app.js',
];

function stripModuleSyntax(source) {
  // Remove single-line and multi-line ESM import statements.
  let out = source.replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
  // Strip `export ` keyword before declarations while preserving code.
  out = out.replace(/^\s*export\s+(?=(?:const|let|var|function|class|async\s+function)\b)/gm, '');
  return out.trim();
}

function buildSingleFileHtml() {
  const templatePath = path.join(ROOT_DIR, 'src/template.html');
  const cssPath = path.join(ROOT_DIR, 'src/styles/app.css');
  const outPath = path.join(ROOT_DIR, 'index.html');

  const template = fs.readFileSync(templatePath, 'utf8');
  const css = fs.readFileSync(cssPath, 'utf8');

  const jsChunks = MODULE_ORDER.map((relPath) => {
    const absPath = path.join(ROOT_DIR, relPath);
    const raw = fs.readFileSync(absPath, 'utf8');
    const stripped = stripModuleSyntax(raw);
    return `// === ${relPath} ===\n${stripped}`;
  });

  const bundledJs = `'use strict';\n(function () {\n${jsChunks.join('\n\n')}\n})();`;

  // Validate syntax via Function constructor before emitting index.html.
  // eslint-disable-next-line no-new-func
  new Function(bundledJs);

  // Guard against accidental </script> inside JS literal strings.
  const safeJs = bundledJs.replace(/<\/script/gi, '<\\/script');

  const finalHtml = template
    .replace('{{STYLES}}', () => css)
    .replace('{{SCRIPTS}}', () => safeJs);

  if (finalHtml.includes('{{STYLES}}') || finalHtml.includes('{{SCRIPTS}}')) {
    throw new Error('Template placeholders remained unreplaced.');
  }

  fs.writeFileSync(outPath, finalHtml, 'utf8');
  const sizeKb = (Buffer.byteLength(finalHtml, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${outPath} (${sizeKb} KB) - JS syntax validated.`);
}

buildSingleFileHtml();
