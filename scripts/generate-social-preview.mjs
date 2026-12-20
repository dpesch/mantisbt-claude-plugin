/**
 * Renders the GitHub social preview (docs/assets/social-preview.png, 1280×640)
 * from the plugin icon (.claude-plugin/icon.png).
 *
 * Usage: node scripts/generate-social-preview.mjs
 *
 * Upload the result on GitHub under Settings → General → Social preview.
 *
 * `sharp` is not a dependency of the plugin: Claude Code installs every
 * dependency for every user. The script loads it with require(), so a global
 * install (`npm install -g sharp`) is enough. Text is rendered by librsvg with
 * the fonts installed on the machine (Segoe UI and Consolas on Windows);
 * elsewhere a fallback font may appear.
 *
 * Layout and colours follow the MCP server's preview; title and subtitle
 * differ so shared links of the two projects are not mixed up.
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const sharp = require('sharp');

const path = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const ICON = path('.claude-plugin/icon.png');
const OUT = path('docs/assets/social-preview.png');

const W = 1280;
const H = 640;
// Colours taken from the icon
const NAVY = '#003468';
const BLUE = '#00549f';
const LIGHT = '#a8c9ea';

// A row of squares echoing the icon's pixel grid
const squares = Array.from({ length: 12 }, (_, i) =>
  `<rect x="${560 + i * 26}" y="132" width="20" height="20" fill="${i < 3 ? LIGHT : BLUE}"/>`,
).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="100%" height="100%" fill="${NAVY}"/>
  ${squares}
  <g font-family="Segoe UI, Arial, sans-serif" fill="#ffffff">
    <text x="556" y="262" font-size="96" font-weight="700">MantisBT</text>
    <text x="556" y="366" font-size="96" font-weight="700">Claude Plugin</text>
    <text x="560" y="432" font-size="30" fill="${LIGHT}">Research, create and manage MantisBT issues</text>
    <text x="560" y="474" font-size="30" fill="${LIGHT}">directly from a Claude Code session.</text>
  </g>
  <text x="560" y="540" font-family="Consolas, monospace" font-size="24" fill="#ffffff" fill-opacity="0.7">/plugin install mantisbt@11com7-plugins</text>
</svg>`;

const logo = await sharp(ICON).resize(400, 400, { kernel: 'lanczos3' }).toBuffer();
await sharp(Buffer.from(svg))
  .composite([{ input: logo, left: 100, top: 120 }])
  .png({ compressionLevel: 9 })
  .toFile(OUT);

console.log(`Written ${OUT}`);
