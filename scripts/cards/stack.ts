import { profile } from '../config.ts';
import { SECTION_CSS, sectionHeader } from '../lib/section.ts';
import { EASE_OUT, num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs } from '../lib/type.ts';

const W = 900;
const COLUMN = W / 4;
const TITLE_Y = 70;
const FIRST_TILE_Y = 92;
const ROW = 56;
const TILE = 36;
const ICON = 18;
const TEXT_X = TILE + 14;

export function stack(t: Theme): string {
  const g = new Glyphs();
  const dark = t.name === 'dark';
  const rows = Math.max(...profile.stack.map((group) => group.items.length));
  const H = FIRST_TILE_Y + (rows - 1) * ROW + TILE + 8;

  const titles: string[] = [];
  const tiles: string[] = [];
  const kinds: string[] = [];
  const items: string[] = [];

  profile.stack.forEach((group, col) => {
    const x = col * COLUMN;
    titles.push(
      `<g class="in" style="animation-delay:${num(0.15 + col * 0.08)}s">${g.text(`0${col + 1}`, { font: 'mono400', size: 11, x, y: TITLE_Y, fill: t.fg3 })}${g.text(group.title.toUpperCase(), { font: 'mono500', size: 11, tracking: 0.2, x: x + 24, y: TITLE_Y, fill: t.fg2 })}</g>`,
    );
    group.items.forEach(([label, icon, kind], row) => {
      const y = FIRST_TILE_Y + row * ROW;
      const delay = `style="animation-delay:${num(0.3 + col * 0.08 + row * 0.06)}s"`;
      tiles.push(`<rect class="in" ${delay} x="${x + 0.5}" y="${y + 0.5}" width="${TILE - 1}" height="${TILE - 1}" rx="10"/>`);
      kinds.push(
        `<g class="in" ${delay}>${g.text(kind.toUpperCase(), { font: 'mono400', size: 9.5, tracking: 0.14, x: x + TEXT_X, y: y + 31, fill: t.fg3 })}</g>`,
      );
      const offset = (TILE - ICON) / 2;
      items.push(
        `<g class="in" ${delay}><path transform="translate(${x + offset} ${y + offset}) scale(${ICON / 24})" d="${icon}"/>${g.text(label, { font: 'sans500', size: 15, x: x + TEXT_X, y: y + 16 })}</g>`,
      );
    });
  });

  const base = dark ? '#9C9C9C' : '#5C5C5C';

  // A soft beam sweeps the list now and then: the icons and names are drawn twice and the bright
  // copy is revealed through a moving gradient mask (SMIL, so it also runs inside <img>).
  const defs = `<linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark ? '#171717' : '#FFFFFF'}"/><stop offset="1" stop-color="${dark ? '#0B0B0B' : '#F4F4F4'}"/></linearGradient>
<linearGradient id="beam" gradientUnits="userSpaceOnUse" x1="-520" y1="0" x2="-220" y2="160">
<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
<animate attributeName="x1" values="-520;1100;1100" keyTimes="0;.42;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1" dur="6.5s" begin="1.6s" repeatCount="indefinite"/>
<animate attributeName="x2" values="-220;1400;1400" keyTimes="0;.42;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1" dur="6.5s" begin="1.6s" repeatCount="indefinite"/>
</linearGradient>
<mask id="shine" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#beam)"/></mask>`;

  const css = `${SECTION_CSS}
.in{animation:in .9s ${EASE_OUT} both}
@keyframes in{from{opacity:0;transform:translateY(8px)}}`;

  const body = `${sectionHeader(g, t, W, 'Stack', 'Tools I build with')}
${titles.join('')}
<g fill="url(#tile)" stroke="${dark ? t.line : t.edge}">${tiles.join('')}</g>
${kinds.join('')}
<g fill="${base}"><g id="items">${items.join('')}</g></g>
<g class="rm-hide" fill="${t.fg}" mask="url(#shine)"><use href="#items"/></g>`;

  const listing = profile.stack
    .map((group) => `${group.title}: ${group.items.map(([label]) => label).join(', ')}`)
    .join('. ');

  return svgDocument({
    width: W,
    height: H,
    title: `${profile.name} — stack`,
    desc: listing,
    css,
    glyphs: g,
    defs,
    body,
  });
}
