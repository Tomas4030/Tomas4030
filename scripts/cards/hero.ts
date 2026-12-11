import { profile } from '../config.ts';
import { EASE_IN_OUT, EASE_OUT, num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs, glyphY } from '../lib/type.ts';

const W = 900;
const H = 380;

// Exploded isometric view of the stack: client, server and data plates, top to bottom.
const CX = 652;
const A = 102; // half width of a plate
const B = 51; // half depth (2:1 isometric)
const T = 9; // plate thickness
const LEVELS = [92, 186, 280] as const;
const GAP = LEVELS[1] - LEVELS[0];
const SPAN = LEVELS[2] - LEVELS[0];
const BREATH = 4;
// Visible length of a beam: from under the upper plate to the centre of the lower one.
const BEAM = GAP - B - T;
const CYCLE = 2.8; // request down, response back up
const LOOP_AT = 2.2;

type Point = readonly [number, number];

const pt = ([x, y]: Point) => `${num(x)} ${num(y)}`;
const polygon = (points: Point[]) => `M${points.map(pt).join('L')}Z`;
const polyline = (points: Point[]) => `M${points.map(pt).join('L')}`;

/** Projects plate-local coordinates (0..100, x right and y down like a UI) onto a plate's top face. */
type Plane = (x: number, y: number) => Point;
const plane =
  (cy: number): Plane =>
  (x, y) => [CX - A + ((x + y) * A) / 100, cy + ((y - x) * B) / 100];

const rect = (p: Plane, x0: number, y0: number, x1: number, y1: number) =>
  polygon([p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)]);
const line = (p: Plane, ...points: [number, number][]) => polyline(points.map(([x, y]) => p(x, y)));

function plate(cy: number) {
  const top: Point = [CX, cy - B];
  const right: Point = [CX + A, cy];
  const bottom: Point = [CX, cy + B];
  const left: Point = [CX - A, cy];
  const down = ([x, y]: Point): Point => [x, y + T];
  return {
    top: polygon([top, right, bottom, left]),
    left: polygon([left, bottom, down(bottom), down(left)]),
    right: polygon([bottom, right, down(right), down(bottom)]),
    rim: polyline([left, bottom, right]),
  };
}

/** Engraving of a browser window: the client. */
function clientEngraving(t: Theme, p: Plane, ink: number): string {
  const columns = [16, 40, 64];
  const strokes = [
    rect(p, 10, 10, 90, 90),
    line(p, [10, 20], [90, 20]),
    rect(p, 34, 12.6, 74, 17.4),
    rect(p, 63, 28, 84, 50),
    line(p, [63, 50], [70, 41], [75, 46], [79, 39], [84, 45]),
    ...columns.map((x) => rect(p, x, 58, x + 20, 86)),
    ...columns.flatMap((x) => [line(p, [x + 3, 73], [x + 16, 73]), line(p, [x + 3, 77.5], [x + 11, 77.5])]),
  ].join('');
  const dots = [15, 19.5, 24]
    .map((x) => {
      const [cx, cy] = p(x, 15);
      return `<circle cx="${num(cx)}" cy="${num(cy)}" r="1.25"/>`;
    })
    .join('');
  // Card headers load like skeletons, one after the other.
  const headers = columns
    .map((x, i) => `<path class="sk" style="animation-delay:${num(LOOP_AT + i * 0.25)}s" d="${rect(p, x, 58, x + 20, 68)}"/>`)
    .join('');
  return `<path d="${strokes}" stroke="${t.fg}" stroke-opacity="${ink}" stroke-width=".8" stroke-linejoin="round"/>
<g fill="${t.fg}"><g fill-opacity=".55">${dots}<path d="${rect(p, 16, 44, 30, 49)}"/></g>
<path fill-opacity=".34" d="${rect(p, 16, 28, 54, 33)}"/>
<path fill-opacity=".16" d="${rect(p, 16, 37, 45, 40)}"/>
<g fill-opacity=".14">${headers}</g></g>`;
}

/** Engraving of a chip wired to four services: the server. */
function serverEngraving(t: Theme, p: Plane, ink: number): string {
  const pins = [41, 47, 53, 59].flatMap((v) => [
    line(p, [v, 38], [v, 34.5]),
    line(p, [v, 62], [v, 65.5]),
    line(p, [38, v], [34.5, v]),
    line(p, [62, v], [65.5, v]),
  ]);
  const corners: [number, number][] = [
    [10, 10],
    [74, 10],
    [10, 74],
    [74, 74],
  ];
  const services = corners.map(([x, y]) => rect(p, x, y, x + 16, y + 16));
  // Traces leave the chip and turn towards each service; pulses run along them.
  const traces = [
    line(p, [38, 47], [18, 47], [18, 26]),
    line(p, [74, 18], [53, 18], [53, 38]),
    line(p, [47, 62], [47, 82], [26, 82]),
    line(p, [82, 74], [82, 53], [62, 53]),
  ];
  const pulses = traces
    .map(
      (d, i) =>
        `<path class="tr" style="animation-delay:${num(LOOP_AT + i * 0.55)}s" d="${d}" pathLength="100" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="14 186" stroke-dashoffset="14"/>`,
    )
    .join('');
  return `<g stroke="${t.fg}" stroke-width=".8" stroke-linejoin="round">
<path d="${[...services, rect(p, 38, 38, 62, 62)].join('')}" fill="${t.fg}" fill-opacity=".07" stroke-opacity="${ink}"/>
<path d="${rect(p, 44.5, 44.5, 55.5, 55.5)}" fill="${t.fg}" fill-opacity=".22" stroke-opacity="${ink}"/>
<path d="${[...pins, ...traces].join('')}" stroke-opacity="${num(ink * 0.75)}"/>
<g class="rm-hide">${pulses}</g></g>`;
}

/** Engraving of a table scanned row by row: the data. */
function dataEngraving(t: Theme, p: Plane, ink: number): string {
  const grid = [
    rect(p, 12, 14, 88, 86),
    ...[38, 50, 62, 74].map((y) => line(p, [12, y], [88, y])),
    ...[34, 60].map((x) => line(p, [x, 14], [x, 86])),
  ].join('');
  const columns = [15, 37, 63];
  const lengths = [12, 9, 15, 7, 13, 10, 16, 8, 11, 14, 6, 12, 9, 15, 10];
  const cells = lengths
    .map((length, i) => {
      const x0 = columns[i % 3]!;
      const y0 = 30.5 + Math.floor(i / 3) * 12;
      return rect(p, x0, y0, x0 + length, y0 + 3);
    })
    .join('');
  return `<path d="${rect(p, 12, 14, 88, 26)}" fill="${t.fg}" fill-opacity=".16"/>
<path class="scan" d="${rect(p, 12, 26, 88, 38)}" fill="${t.fg}" fill-opacity=".13"/>
<path d="${cells}" fill="${t.fg}" fill-opacity=".24"/>
<path d="${grid}" stroke="${t.fg}" stroke-opacity="${ink}" stroke-width=".8"/>`;
}

export function hero(t: Theme): string {
  const g = new Glyphs();
  const dark = t.name === 'dark';
  const ink = dark ? 0.34 : 0.42;
  const nameSize = 136;
  const nameY = 220;
  const capTop = nameY - nameSize * 0.71;

  const eyebrow = g.text(profile.role.toUpperCase(), { font: 'mono500', size: 12, tracking: 0.22, x: 24, y: 96, fill: t.fg2 });

  // Letters rise one by one through a clip, painted with the ink gradient. A static copy in solid
  // ink sits behind the glint mask, so the sweep never depends on the entrance animation.
  const nameRun = { font: 'sans600', size: nameSize, tracking: -0.045, x: 0, y: nameY, optical: true } as const;
  const name = g.text(profile.name, {
    ...nameRun,
    wrap: (use, i) => `<g class="ch" style="animation-delay:${num(0.12 + i * 0.055)}s">${use}</g>`,
  });
  const nameStatic = g.text(profile.name, nameRun);

  const statement = profile.statement
    .map(
      (text, i) =>
        `<g class="up" style="animation-delay:${num(0.6 + i * 0.1)}s">${g.text(text, {
          font: 'sans400',
          size: 17,
          x: 0,
          y: 272 + i * 26,
          optical: true,
          fill: t.fg2,
        })}</g>`,
    )
    .join('');

  const engravings = [
    clientEngraving(t, plane(LEVELS[0]), ink),
    serverEngraving(t, plane(LEVELS[1]), ink),
    dataEngraving(t, plane(LEVELS[2]), ink),
  ];

  const plates = LEVELS.map((cy, level) => {
    const s = plate(cy);
    const layer = profile.layers[level]!;
    const labelX = CX + A + 24;
    const breathe = level === 0 ? ' class="b1"' : level === 2 ? ' class="b3"' : '';
    return `<g class="ex${level + 1}"><g${breathe}>
<path d="${s.left}" fill="${t.sideA}" stroke="${t.edge}" stroke-linejoin="round"/>
<path d="${s.right}" fill="${t.sideB}" stroke="${t.edge}" stroke-linejoin="round"/>
<path d="${s.top}" fill="url(#face)" stroke="${t.edge}" stroke-linejoin="round"/>
<g class="fade" style="animation-delay:${num(1.25 + level * 0.12)}s;animation-duration:1.4s">${engravings[level]}</g>
<path class="fade" style="animation-delay:1.4s" d="${s.rim}" stroke="url(#rim)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
<g class="fade rm-hide" style="animation-delay:1.6s;animation-duration:1.4s"><path class="orb o${level}" d="${s.top}" pathLength="100" stroke="${t.fg}" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="5 95"/></g>
<g class="fade" style="animation-delay:${num(1.5 + level * 0.1)}s">
<path d="M${CX + A + 8} ${cy}H${CX + A + 18}" stroke="${t.fg3}"/>
${g.text(`0${level + 1}`, { font: 'mono400', size: 11, x: labelX, y: cy + 4, fill: t.fg3 })}
${g.text(layer.name.toUpperCase(), { font: 'mono500', size: 11, tracking: 0.16, x: labelX + 24, y: cy + 4, fill: t.fg })}
${g.text(layer.detail.toUpperCase(), { font: 'mono400', size: 9.5, tracking: 0.12, x: labelX + 24, y: cy + 19, fill: t.fg3 })}
</g></g></g>`;
  });

  // A beam joins each pair of plates. It starts under the upper plate and lands on the centre of
  // the lower one, so it is painted between the two.
  const beam = (upper: 0 | 1) => {
    const from = LEVELS[upper];
    const to = LEVELS[upper + 1]!;
    return `<g class="fade" style="animation-delay:1.7s">
<path d="M${CX} ${from}V${to}" stroke="url(#beam)" stroke-width="1.2"/>
<ellipse class="rp${upper + 1} rm-hide" cx="${CX}" cy="${to}" rx="20" ry="10" stroke="${t.fg}"/>
<circle cx="${CX}" cy="${to}" r="2" fill="${t.fg}"/>
</g>
<g class="rm-hide" fill="${t.fg}"><rect class="p${upper}d" x="${CX - 1}" y="${from + B + T - 6}" width="2" height="10" rx="1"/>
<rect class="p${upper}u" x="${CX - 1}" y="${to - 4}" width="2" height="10" rx="1"/></g>`;
  };

  // Alignment guides of the exploded view, behind everything.
  const guides = [CX - A, CX + A]
    .map((x) => `<path class="pl" d="M${x} ${LEVELS[0] + T}V${LEVELS[2]}" stroke="${t.edge}" stroke-dasharray="2 4"/>`)
    .join('');

  const tile = 30;
  const defs = `<g id="name">${nameStatic}</g>
<clipPath id="nameclip"><rect x="-20" y="${nameY - 110}" width="560" height="136"/></clipPath>
<linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="0" y1="${num(glyphY(nameRun, nameY, capTop))}" x2="0" y2="0">
<stop offset="0" stop-color="${t.fg}"/><stop offset="1" stop-color="${dark ? '#9A9A9A' : '#5A5A5A'}"/></linearGradient>
<linearGradient id="glint" gradientUnits="userSpaceOnUse" x1="-320" y1="0" x2="-140" y2="140">
<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
<animate attributeName="x1" values="-320;640;640" keyTimes="0;.32;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1" dur="7.5s" begin="2.4s" repeatCount="indefinite"/>
<animate attributeName="x2" values="-140;820;820" keyTimes="0;.32;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1" dur="7.5s" begin="2.4s" repeatCount="indefinite"/>
</linearGradient>
<mask id="glintmask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#glint)"/></mask>
<linearGradient id="face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark ? '#1C1C1C' : '#FFFFFF'}"/><stop offset="1" stop-color="${dark ? '#0C0C0C' : '#F1F1F1'}"/></linearGradient>
<linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="${CX - A}" y1="0" x2="${CX + A}" y2="0">
<stop offset="0" stop-color="${t.fg}" stop-opacity="0"/><stop offset=".5" stop-color="${t.fg}" stop-opacity="${dark ? 0.75 : 0.55}"/><stop offset="1" stop-color="${t.fg}" stop-opacity="0"/></linearGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.fg}" stop-opacity="0"/><stop offset="1" stop-color="${t.fg}" stop-opacity=".7"/></linearGradient>
<radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${t.fg}" stop-opacity="${dark ? 0.13 : 0.1}"/><stop offset="1" stop-color="${t.fg}" stop-opacity="0"/></radialGradient>
<pattern id="iso" width="${tile}" height="${tile / 2}" patternUnits="userSpaceOnUse" x="${CX - tile / 2}" y="${LEVELS[0] - B}">
<path d="M0 ${tile / 4}L${tile / 2} 0L${tile} ${tile / 4}L${tile / 2} ${tile / 2}Z" stroke="${t.fg}" stroke-opacity="${dark ? 0.08 : 0.09}"/>
</pattern>
<radialGradient id="vignette" cx="${CX}" cy="${H / 2}" r="270" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="fadeout" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#vignette)"/></mask>`;

  const pct = (seconds: number) => `${num((seconds / CYCLE) * 100, 2)}%`;
  const leg = CYCLE / 4;
  // One packet per leg of the round trip: client → server → data, then back up.
  const packet = (name: string, start: number, distance: number) =>
    `.${name}{animation:${name} ${CYCLE}s linear ${LOOP_AT}s infinite both}
@keyframes ${name}{0%,${pct(start)}{opacity:0;transform:translateY(0)}${pct(start + 0.12)},${pct(start + leg - 0.12)}{opacity:1}${pct(start + leg)},100%{opacity:0;transform:translateY(${distance}px)}}`;
  const ripple = (name: string, at: number) =>
    `.${name}{transform-box:fill-box;transform-origin:center;animation:${name} ${CYCLE}s ${EASE_OUT} ${LOOP_AT}s infinite both}
@keyframes ${name}{0%,${pct(at)}{opacity:0;transform:scale(.3)}${pct(at + 0.02)}{opacity:.85;transform:scale(.3)}${pct(at + 0.6)},100%{opacity:0;transform:scale(1.6)}}`;

  const css = `
.ch{animation:rise 1.1s ${EASE_OUT} both}
@keyframes rise{from{transform:translateY(1000px)}}
.fade{animation:fade .9s ${EASE_OUT} both}
@keyframes fade{from{opacity:0}}
.up{animation:up .9s ${EASE_OUT} both}
@keyframes up{from{opacity:0;transform:translateY(10px)}}
.left{animation:left .9s ${EASE_OUT} both}
@keyframes left{from{opacity:0;transform:translateX(-10px)}}
.ex1,.ex2,.ex3{animation:ex1 1.5s ${EASE_OUT} .35s both}
.ex2{animation-name:ex2}
.ex3{animation-name:ex3}
@keyframes ex1{from{opacity:0;transform:translateY(${GAP}px)}}
@keyframes ex2{from{opacity:0;transform:translateY(6px)}}
@keyframes ex3{from{opacity:0;transform:translateY(-${GAP}px)}}
.b1,.b3{animation:b1 3.6s ${EASE_IN_OUT} 1.9s infinite alternate both}
.b3{animation-name:b3}
@keyframes b1{to{transform:translateY(-${BREATH}px)}}
@keyframes b3{to{transform:translateY(${BREATH}px)}}
.pl{transform-box:fill-box;transform-origin:center;animation:pl 3.6s ${EASE_IN_OUT} 1.9s infinite alternate both}
@keyframes pl{to{transform:scaleY(${num((SPAN - T + 2 * BREATH) / (SPAN - T), 4)})}}
.orb{animation:orb 8s linear infinite}
.o1{animation-duration:10s;animation-direction:reverse}
.o2{animation-duration:12s}
@keyframes orb{to{stroke-dashoffset:-100}}
.tr{stroke:${t.fg};animation:tr 2.2s ${EASE_IN_OUT} infinite both}
@keyframes tr{0%{stroke-dashoffset:14}70%,100%{stroke-dashoffset:-100}}
.sk{animation:sk 2.4s ${EASE_IN_OUT} infinite both}
@keyframes sk{0%,100%{fill-opacity:.14}50%{fill-opacity:.38}}
.scan{animation:scan 3s steps(5,end) ${LOOP_AT}s infinite both}
@keyframes scan{to{transform:translate(${num((5 * 12 * A) / 100)}px,${num((5 * 12 * B) / 100)}px)}}
${packet('p0d', 0, BEAM)}
${packet('p1d', leg, BEAM)}
${packet('p1u', 2 * leg, -BEAM)}
${packet('p0u', 3 * leg, -BEAM)}
${ripple('rp1', leg)}
${ripple('rp2', 2 * leg)}
.ring{transform-box:fill-box;transform-origin:center;animation:ring 2.4s ${EASE_OUT} 1.4s infinite both}
@keyframes ring{from{opacity:.7;transform:scale(1)}to{opacity:0;transform:scale(2.3)}}
`;

  const body = `<g class="fade" style="animation-duration:1.8s" mask="url(#fadeout)"><rect x="500" width="${W - 500}" height="${H}" fill="url(#iso)"/></g>
<ellipse class="fade" style="animation-delay:.9s;animation-duration:1.6s" cx="${CX}" cy="${LEVELS[2] + B + 26}" rx="170" ry="26" fill="url(#pool)"/>
<g class="left" style="animation-delay:.05s">
<circle class="ring" cx="8" cy="91.8" r="3" stroke="${t.fg}"/>
<circle cx="8" cy="91.8" r="3" fill="${t.fg}"/>
${eyebrow}
</g>
<g clip-path="url(#nameclip)">
<g fill="url(#ink)">${name}</g>
<g class="rm-hide" fill="${t.fg}" mask="url(#glintmask)"><use href="#name"/></g>
</g>
${statement}
<g class="fade" style="animation-delay:1.6s">${guides}</g>
${plates[2]}
${beam(1)}
${plates[1]}
${beam(0)}
${plates[0]}`;

  return svgDocument({
    width: W,
    height: H,
    title: `${profile.name} — ${profile.role}`,
    desc: `${profile.name}, ${profile.role.toLowerCase()}. ${profile.statement.join(' ')} Exploded view of the stack: ${profile.layers
      .map((layer) => `${layer.name.toLowerCase()} (${layer.detail})`)
      .join(', ')}.`,
    css,
    glyphs: g,
    defs,
    body,
  });
}
