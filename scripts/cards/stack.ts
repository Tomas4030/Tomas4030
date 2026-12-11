import { profile } from '../config.ts';
import { SECTION_CSS, sectionHeader } from '../lib/section.ts';
import { EASE_OUT, num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs } from '../lib/type.ts';

const W = 900;
const COLUMN = W / 4;
const TITLE_Y = 70;
const FIRST_ROW_Y = 110;
const ROW = 36;
const ICON = 18;

export function stack(t: Theme): string {
  const g = new Glyphs();
  const rows = Math.max(...profile.stack.map((group) => group.items.length));
  const H = FIRST_ROW_Y + (rows - 1) * ROW + 24;

  const columns = profile.stack
    .map((group, col) => {
      const x = col * COLUMN;
      const title = `<g class="in" style="animation-delay:${num(0.15 + col * 0.08)}s">${g.text(`0${col + 1}`, {
        font: 'mono400',
        size: 11,
        x,
        y: TITLE_Y,
        fill: t.fg3,
      })}${g.text(group.title.toUpperCase(), { font: 'mono500', size: 11, tracking: 0.2, x: x + 24, y: TITLE_Y, fill: t.fg2 })}</g>`;
      const items = group.items
        .map(([label, icon], row) => {
          const y = FIRST_ROW_Y + row * ROW;
          return `<g class="in" style="animation-delay:${num(0.3 + col * 0.08 + row * 0.06)}s"><path transform="translate(${x} ${y - 14.5}) scale(${ICON / 24})" d="${icon}"/>${g.text(label, { font: 'sans500', size: 15, x: x + 28, y })}</g>`;
        })
        .join('');
      return { title, items };
    });

  const base = t.name === 'dark' ? '#9C9C9C' : '#5C5C5C';

  // A soft beam sweeps the list now and then: the list is drawn twice and the bright copy is
  // revealed through a moving gradient mask (SMIL, so it also runs inside <img>).
  const defs = `<linearGradient id="beam" gradientUnits="userSpaceOnUse" x1="-520" y1="0" x2="-220" y2="160">
<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
<animate attributeName="x1" values="-520;1100;1100" keyTimes="0;.42;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1" dur="6.5s" begin="1.6s" repeatCount="indefinite"/>
<animate attributeName="x2" values="-220;1400;1400" keyTimes="0;.42;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1" dur="6.5s" begin="1.6s" repeatCount="indefinite"/>
</linearGradient>
<mask id="shine" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#beam)"/></mask>`;

  const css = `${SECTION_CSS}
.in{animation:in .9s ${EASE_OUT} both}
@keyframes in{from{opacity:0;transform:translateY(8px)}}`;

  const body = `${sectionHeader(g, t, W, 'Stack', 'Tools I build with')}
${columns.map((c) => c.title).join('')}
<g fill="${base}"><g id="items">${columns.map((c) => c.items).join('')}</g></g>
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
