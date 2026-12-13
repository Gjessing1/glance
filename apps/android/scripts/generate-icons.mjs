// Glance launcher, splash, and web icons from one SVG drawing.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const res = join(here, '../android/app/src/main/res');
const webPublic = join(here, '../../web/public');

const slate = '#425c69';
const pink = '#d94c91';
const ink = '#edf4f6';
const grey = '#b7c8ce';
const markWidth = 346;

function board(fill) {
  return `<rect x="83" y="91" width="346" height="330" rx="32" fill="${fill}"/>`;
}

function mark() {
  return `
  ${board(ink)}
  <rect x="119" y="132" width="112" height="78" rx="16" fill="${pink}"/>
  <rect x="137" y="164" width="76" height="12" rx="6" fill="${ink}"/>
  <rect x="251" y="132" width="142" height="78" rx="16" fill="${slate}"/>
  <rect x="268" y="151" width="103" height="12" rx="6" fill="${ink}"/>
  <rect x="268" y="177" width="81" height="12" rx="6" fill="${ink}"/>
  <rect x="119" y="239" width="274" height="24" rx="12" fill="${grey}"/>
  <rect x="119" y="289" width="208" height="24" rx="12" fill="${grey}"/>
  <rect x="119" y="339" width="242" height="24" rx="12" fill="${grey}"/>
  <circle cx="371.5" cy="350.5" r="13" fill="${pink}"/>`;
}

function tile(radius) {
  return `<rect width="512" height="512" rx="${radius}" fill="${slate}"/>`;
}

function svg512(body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${body}\n</svg>\n`;
}

// The adaptive-icon canvas is 108 units and launchers only promise the central 66-unit circle, so
// the board is sized so its rounded corners stay inside that circle.
function adaptive(body) {
  const scale = 50 / markWidth;
  const offset = 54 - 256 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><g transform="translate(${offset.toFixed(3)} ${offset.toFixed(3)}) scale(${scale.toFixed(5)})">${body}</g></svg>`;
}

async function png(file, size, source) {
  await mkdir(dirname(file), { recursive: true });
  await sharp(Buffer.from(source)).resize(size, size).png().toFile(file);
}

const favicon = svg512(`\n  ${tile(112)}${mark()}`);
const foreground = adaptive(mark());
const monochrome = adaptive(board('#000000'));
// Pre-API-26 launchers show the legacy bitmaps as they are, so those carry their own tile.
const legacySquare = svg512(`${tile(112)}${mark()}`);
const legacyRound = svg512(`<circle cx="256" cy="256" r="256" fill="${slate}"/>${mark()}`);

const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [density, scale] of Object.entries(densities)) {
  const dir = join(res, `mipmap-${density}`);
  await png(join(dir, 'ic_launcher_foreground.png'), 108 * scale, foreground);
  await png(join(dir, 'ic_launcher_monochrome.png'), 108 * scale, monochrome);
  await png(join(dir, 'ic_launcher.png'), 48 * scale, legacySquare);
  await png(join(dir, 'ic_launcher_round.png'), 48 * scale, legacyRound);
  await png(join(res, `drawable-${density}`, 'splash_mark.png'), 108 * scale, foreground);
}
await mkdir(webPublic, { recursive: true });
await writeFile(join(webPublic, 'favicon.svg'), favicon);
await png(join(webPublic, 'apple-touch-icon.png'), 180, svg512(`${tile(0)}${mark()}`));
console.log(`Icons written under ${res} and ${webPublic}`);
