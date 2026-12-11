import { profile } from '../config.ts';
import { EASE_IN_OUT, EASE_OUT, num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs } from '../lib/type.ts';

const W = 900;
const H = 280;

// Isometric "full stack": three slabs (client, server, data) joined by two pillars.
const CX = 690;
const A = 90; // half width
const B = 45; // half depth (2:1 isometric)
const DEPTH = 8;
const LEVELS = [80, 136, 192] as const;
const SPAN = LEVELS[2] - LEVELS[0];
const BREATH = { up: 4, down: 3 };

function slab(cy: number) {
  const p = (x: number, y: number) => `${num(x)} ${num(y)}`;
  return {
    top: `M${p(CX, cy - B)}L${p(CX + A, cy)}L${p(CX, cy + B)}L${p(CX - A, cy)}Z`,
    inner: `M${p(CX, cy - B / 2)}L${p(CX + A / 2, cy)}L${p(CX, cy + B / 2)}L${p(CX - A / 2, cy)}Z`,
    left: `M${p(CX - A, cy)}L${p(CX, cy + B)}L${p(CX, cy + B + DEPTH)}L${p(CX - A, cy + DEPTH)}Z`,
    right: `M${p(CX, cy + B)}L${p(CX + A, cy)}L${p(CX + A, cy + DEPTH)}L${p(CX, cy + B + DEPTH)}Z`,
  };
}

export function hero(t: Theme): string {
  const g = new Glyphs();
  const nameSize = 118;
  const nameY = 158;

  const eyebrow = g.text(profile.role.toUpperCase(), {
    font: 'mono500',
    size: 12,
    tracking: 0.22,
    x: 20,
    y: 44,
    fill: t.fg2,
  });

  const name = g.text(profile.name, {
    font: 'sans600',
    size: nameSize,
    tracking: -0.045,
    x: 0,
    y: nameY,
    optical: true,
    fill: t.fg,
    wrap: (use, i) => `<g class="ch" style="animation-delay:${num(0.12 + i * 0.055)}s">${use}</g>`,
  });

  const statement = profile.statement
    .map(
      (line, i) =>
        `<g class="up" style="animation-delay:${num(0.55 + i * 0.1)}s">${g.text(line, {
          font: 'sans400',
          size: 17,
          x: 0,
          y: 212 + i * 24,
          optical: true,
          fill: t.fg2,
        })}</g>`,
    )
    .join('');

  // Slabs are painted bottom-up so each one occludes the layer beneath it.
  const slabs = LEVELS.map((cy, level) => {
    const s = slab(cy);
    const label = profile.layers[level]!.toUpperCase();
    const breathe = level === 0 ? 'b1' : level === 2 ? 'b3' : '';
    const labelX = CX + A + 26;
    return `<g class="drop" style="animation-delay:${num(0.55 - level * 0.15)}s"><g${breathe ? ` class="${breathe}"` : ''}>
<path d="${s.left}" fill="${t.sideA}" stroke="${t.edge}"/>
<path d="${s.right}" fill="${t.sideB}" stroke="${t.edge}"/>
<path d="${s.top}" fill="${t.slab}" stroke="${t.edge}"/>
<path d="${s.inner}" stroke="${t.line}"/>
<g class="fade rm-hide" style="animation-delay:1.2s;animation-duration:1.4s"><path class="orb o${level}" d="${s.top}" pathLength="100" stroke="${t.fg}" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="6 94"/></g>
<g class="fade" style="animation-delay:${num(0.95 + level * 0.1)}s">
<path d="M${CX + A + 8} ${cy}H${CX + A + 18}" stroke="${t.fg3}"/>
${g.text(`0${level + 1}`, { font: 'mono400', size: 11, x: labelX, y: cy + 4, fill: t.fg3 })}
${g.text(label, { font: 'mono500', size: 11, tracking: 0.16, x: labelX + 24, y: cy + 4, fill: t.fg2 })}
</g></g></g>`;
  })
    .reverse()
    .join('\n');

  const pillars = [CX - A, CX + A]
    .map((x) => `<path class="pl" d="M${x} ${LEVELS[0]}V${LEVELS[2]}" stroke="${t.edge}"/>`)
    .join('');

  // Requests travel down the left pillar, responses climb the right one.
  const packets = [0, 1]
    .map((n) => {
      const delay = num(1.6 + n * 1.4);
      return (
        `<rect class="pk" style="animation-delay:${delay}s" x="${CX - A - 1}" y="${LEVELS[0] - 8}" width="2" height="16" rx="1" fill="${t.fg}"/>` +
        `<rect class="pku" style="animation-delay:${delay}s" x="${CX + A - 1}" y="${LEVELS[2] - 8}" width="2" height="16" rx="1" fill="${t.fg}"/>`
      );
    })
    .join('');

  const latticeOpacity = t.name === 'dark' ? 0.09 : 0.1;
  const tile = 30;

  const defs = `<clipPath id="nameclip"><rect x="-20" y="${nameY - nameSize}" width="600" height="${nameSize * 1.2}"/></clipPath>
<pattern id="iso" width="${tile}" height="${tile / 2}" patternUnits="userSpaceOnUse" x="${CX - tile / 2}" y="${LEVELS[0] - B}">
<path d="M0 ${tile / 4}L${tile / 2} 0L${tile} ${tile / 4}L${tile / 2} ${tile / 2}Z" stroke="${t.fg}" stroke-opacity="${latticeOpacity}" stroke-width="1"/>
</pattern>
<radialGradient id="vignette" cx="${CX}" cy="${H / 2}" r="250" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
</radialGradient>
<mask id="fadeout" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#vignette)"/></mask>`;

  const css = `
.ch{animation:rise 1.1s ${EASE_OUT} both}
@keyframes rise{from{transform:translateY(1000px)}}
.fade{animation:fade .9s ${EASE_OUT} both}
@keyframes fade{from{opacity:0}}
.up{animation:up .9s ${EASE_OUT} both}
@keyframes up{from{opacity:0;transform:translateY(10px)}}
.left{animation:left .9s ${EASE_OUT} both}
@keyframes left{from{opacity:0;transform:translateX(-10px)}}
.drop{animation:drop 1.1s ${EASE_OUT} both}
@keyframes drop{from{opacity:0;transform:translateY(-24px)}}
.b1{animation:b1 3.6s ${EASE_IN_OUT} 1.5s infinite alternate both}
@keyframes b1{from{transform:translateY(${BREATH.down}px)}to{transform:translateY(-${BREATH.up}px)}}
.b3{animation:b3 3.6s ${EASE_IN_OUT} 1.5s infinite alternate both}
@keyframes b3{from{transform:translateY(-${BREATH.down}px)}to{transform:translateY(${BREATH.up}px)}}
.pl{transform-box:fill-box;transform-origin:center;animation:pl 3.6s ${EASE_IN_OUT} 1.5s infinite alternate both}
@keyframes pl{from{transform:scaleY(${num((SPAN - 2 * BREATH.down) / SPAN, 4)})}to{transform:scaleY(${num((SPAN + 2 * BREATH.up) / SPAN, 4)})}}
.orb{animation:orb 7s linear infinite}
.o1{animation-duration:9s;animation-direction:reverse}
.o2{animation-duration:11s}
@keyframes orb{to{stroke-dashoffset:-100}}
.pk,.pku{animation:pk 2.8s ${EASE_IN_OUT} infinite both}
.pku{animation-name:pku}
@keyframes pk{0%{opacity:0;transform:translateY(0)}18%,82%{opacity:1}100%{opacity:0;transform:translateY(${SPAN}px)}}
@keyframes pku{0%{opacity:0;transform:translateY(0)}18%,82%{opacity:1}100%{opacity:0;transform:translateY(-${SPAN}px)}}
.ring{transform-box:fill-box;transform-origin:center;animation:ring 2.4s ${EASE_OUT} 1.4s infinite both}
@keyframes ring{from{opacity:.7;transform:scale(1)}to{opacity:0;transform:scale(3.6)}}
`;

  const body = `<g class="fade" style="animation-duration:1.8s" mask="url(#fadeout)"><rect x="440" width="${W - 440}" height="${H}" fill="url(#iso)"/></g>
<g class="left" style="animation-delay:.05s">
<circle class="ring" cx="5" cy="39.7" r="3" stroke="${t.fg}"/>
<circle cx="5" cy="39.7" r="3" fill="${t.fg}"/>
${eyebrow}
</g>
<g clip-path="url(#nameclip)">${name}</g>
${statement}
<g class="fade" style="animation-delay:1s">${pillars}</g>
<g class="rm-hide">${packets}</g>
${slabs}`;

  return svgDocument({
    width: W,
    height: H,
    title: `${profile.name} — ${profile.role}`,
    desc: `${profile.name}, ${profile.role.toLowerCase()}. ${profile.statement.join(' ')}`,
    css,
    glyphs: g,
    defs,
    body,
  });
}
