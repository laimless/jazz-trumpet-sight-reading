// Zero-dependency PNG icon generator using Node built-in zlib + IEEE 802.3 CRC32.
// Generates icons/icon-192.png and icons/icon-512.png matching icons/icon.svg.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Precompute CRC32 table
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(typeStr, dataBuf) {
  const typeBuf = Buffer.from(typeStr, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(dataBuf.length, 0);

  const crcInput = Buffer.concat([typeBuf, dataBuf]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([lenBuf, typeBuf, dataBuf, crcBuf]);
}

function encodeRgbaPng(width, height, rgbaData) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type 0
    rgbaData.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// Signed Distance Field helpers in 512x512 canonical space
function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothCoverage(dist, aaWidth) {
  return clamp01(0.5 - dist / aaWidth);
}

function sdRoundedBox(px, py, cx, cy, halfW, halfH, r) {
  const qx = Math.abs(px - cx) - halfW + r;
  const qy = Math.abs(py - cy) - halfH + r;
  const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inDist = Math.min(Math.max(qx, qy), 0);
  return outDist + inDist - r;
}

function sdSegment(px, py, ax, ay, bx, by, radius) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay;
  const h = denom > 0 ? clamp01((pax * bax + pay * bay) / denom) : 0;
  return Math.hypot(pax - bax * h, pay - bay * h) - radius;
}

function sdRotatedEllipse(px, py, cx, cy, rx, ry, angleRad) {
  const dx = px - cx;
  const dy = py - cy;
  const c = Math.cos(-angleRad);
  const s = Math.sin(-angleRad);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  // Approximate Euclidean distance near boundary
  const k0 = Math.hypot(lx / rx, ly / ry);
  if (k0 === 0) return -Math.min(rx, ry);
  const k1 = Math.hypot(lx / (rx * rx), ly / (ry * ry));
  return (k0 * (k0 - 1)) / k1;
}

function sdBeamQuad(px, py) {
  // Slanted parallelogram: x in [200, 366], top y from 144->112, bottom y from 176->144
  const t = clamp01((px - 200) / (366 - 200));
  const topY = 144 + (112 - 144) * t;
  const botY = 176 + (144 - 176) * t;
  const dx = px < 200 ? 200 - px : px > 366 ? px - 366 : 0;
  const dy = py < topY ? topY - py : py > botY ? py - botY : 0;
  if (dx > 0 || dy > 0) return Math.hypot(dx, dy);
  return -Math.min(px - 200, 366 - px, py - topY, botY - py);
}

function blendColor(dst, r, g, b, alpha) {
  if (alpha <= 0) return dst;
  const a = clamp01(alpha);
  const inv = 1 - a;
  return [
    dst[0] * inv + r * a,
    dst[1] * inv + g * a,
    dst[2] * inv + b * a,
  ];
}

function renderIconBuffer(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = 512 / size;
  const aa = Math.max(1.2, scale * 1.15);
  const noteAngle = (-18 * Math.PI) / 180;
  const staffYs = [168, 212, 256, 300, 344];

  for (let y = 0; y < size; y += 1) {
    const py = (y + 0.5) * scale;
    for (let x = 0; x < size; x += 1) {
      const px = (x + 0.5) * scale;

      // Solid dark navy background (#0F141E) so maskable & rounded icons look crisp everywhere
      let col = [15, 20, 30];

      // Subtle gold rounded ring (#F59E0B at 88% alpha)
      const ringBoxDist = sdRoundedBox(px, py, 256, 256, 234, 234, 88);
      const ringDist = Math.abs(ringBoxDist) - 5;
      const ringAlpha = smoothCoverage(ringDist, aa) * 0.88;
      col = blendColor(col, 245, 158, 11, ringAlpha);

      // 5 staff lines (#334155)
      let minStaffDist = Infinity;
      for (let i = 0; i < staffYs.length; i += 1) {
        const d = sdSegment(px, py, 76, staffYs[i], 436, staffYs[i], 3);
        if (d < minStaffDist) minStaffDist = d;
      }
      col = blendColor(col, 51, 65, 85, smoothCoverage(minStaffDist, aa));

      // Beamed eighth notes (#F59E0B)
      const dHead1 = sdRotatedEllipse(px, py, 176, 322, 38, 26, noteAngle);
      const dHead2 = sdRotatedEllipse(px, py, 326, 278, 38, 26, noteAngle);
      const dStem1 = sdSegment(px, py, 208, 316, 208, 152, 9);
      const dStem2 = sdSegment(px, py, 358, 272, 358, 122, 9);
      const dBeam = sdBeamQuad(px, py);

      const noteDist = Math.min(dHead1, dHead2, dStem1, dStem2, dBeam);
      col = blendColor(col, 245, 158, 11, smoothCoverage(noteDist, aa));

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(col[0]);
      rgba[idx + 1] = Math.round(col[1]);
      rgba[idx + 2] = Math.round(col[2]);
      rgba[idx + 3] = 255;
    }
  }

  return encodeRgbaPng(size, size, rgba);
}

function main() {
  const iconsDir = path.join(ROOT_DIR, 'icons');
  fs.mkdirSync(iconsDir, { recursive: true });

  for (const size of [192, 512]) {
    const pngBuf = renderIconBuffer(size);
    const outPath = path.join(iconsDir, `icon-${size}.png`);
    fs.writeFileSync(outPath, pngBuf);
    console.log(`Generated ${outPath} (${(pngBuf.length / 1024).toFixed(1)} KB)`);
  }
}

main();
