import { profile } from '../config.ts';
import { num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs, loadFont, type Run } from '../lib/type.ts';

const W = 900;
const H = 92;
const RUN: Run = { font: 'sans600', size: 56, tracking: -0.03 };
const BASELINE = 64;
const SPACE = 44; // on each side of a separator
const SPEED = 36; // px per second
const STROKE = 1.1; // outline width in px

/** Four-pointed spark used between words. */
function spark(cx: number, cy: number, r: number): string {
  const k = r * 0.18;
  const p = (x: number, y: number) => `${num(cx + x)} ${num(cy + y)}`;
  return `M${p(0, -r)}C${p(k, -k)} ${p(k, -k)} ${p(r, 0)}C${p(k, k)} ${p(k, k)} ${p(0, r)}C${p(-k, k)} ${p(-k, k)} ${p(-r, 0)}C${p(-k, -k)} ${p(-k, -k)} ${p(0, -r)}Z`;
}

/** A band of principles drifting sideways, alternating solid and outlined type. */
export function marquee(t: Theme): string {
  const g = new Glyphs();
  const scale = RUN.size / loadFont(RUN.font).unitsPerEm;
  const sparkY = BASELINE - RUN.size * 0.36;

  let x = 0;
  const solid: string[] = [];
  const outline: string[] = [];
  const sparks: string[] = [];
  profile.principles.forEach((word, i) => {
    (i % 2 === 0 ? solid : outline).push(g.text(word, { ...RUN, x, y: BASELINE }));
    x += g.width(word, RUN) + SPACE;
    sparks.push(spark(x, sparkY, 7));
    x += SPACE;
  });
  const rowWidth = Math.round(x);

  // One row is drawn, a second copy follows it; sliding by exactly one row width loops seamlessly.
  const row = `<g id="row"><g fill="${t.fg}">${solid.join('')}</g>
<g stroke="${t.fg2}" stroke-width="${num(STROKE / scale, 1)}" stroke-linejoin="round">${outline.join('')}</g>
<path d="${sparks.join('')}" fill="${t.fg3}"/></g>`;

  const css = `
.mq{animation:mq ${num(rowWidth / SPEED, 1)}s linear infinite}
@keyframes mq{to{transform:translateX(-${rowWidth}px)}}
.fade{animation:fade 1.4s cubic-bezier(.16,1,.3,1) .2s both}
@keyframes fade{from{opacity:0}}`;

  const defs = `<linearGradient id="edges"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".14" stop-color="#fff"/><stop offset=".86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="fade" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#edges)"/></mask>`;

  const body = `<g class="fade" mask="url(#fade)">
<path d="M0 .5H${W}M0 ${H - 0.5}H${W}" stroke="${t.line}"/>
<g class="mq">${row}<use href="#row" x="${rowWidth}"/></g>
</g>`;

  return svgDocument({
    width: W,
    height: H,
    title: 'Principles',
    desc: `Principles: ${profile.principles.join(', ').toLowerCase()}.`,
    css,
    glyphs: g,
    defs,
    body,
  });
}
