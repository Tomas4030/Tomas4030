import { EASE_IN_OUT, EASE_OUT, num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs, type Run } from '../lib/type.ts';

const H = 40;
const RUN: Run = { font: 'mono500', size: 12, tracking: 0.2 };

/** Outline of a pill, starting at the top left of the straight edge, clockwise. */
function pillPath(width: number): string {
  const r = (H - 1) / 2;
  const x0 = 0.5 + r;
  const x1 = width - 0.5 - r;
  return `M${num(x0)} .5H${num(x1)}A${num(r)} ${num(r)} 0 0 1 ${num(x1)} ${H - 0.5}H${num(x0)}A${num(r)} ${num(r)} 0 0 1 ${num(x0)} .5Z`;
}

/** Outlined pill with a label, a light running along its border and an arrow that slips out and back. */
export function linkPill(t: Theme, label: string, index: number): { svg: string; width: number } {
  const g = new Glyphs();
  const text = label.toUpperCase();
  const padLeft = 20;
  const gap = 12;
  const arrow = 9;
  const padRight = 18;
  const textWidth = g.width(text, RUN);
  const W = Math.ceil(padLeft + textWidth + gap + arrow + padRight);
  const ax = padLeft + textWidth + gap;
  const cy = H / 2;
  const delay = 1.6 + index * 0.45;
  const outline = pillPath(W);

  const css = `
.pill{animation:pill .9s ${EASE_OUT} ${num(0.2 + index * 0.1)}s both}
@keyframes pill{from{opacity:0;transform:translateY(4px)}}
.arrow{animation:nudge 4.2s ${EASE_IN_OUT} ${num(delay)}s infinite both}
@keyframes nudge{0%,64%{transform:translate(0,0);opacity:1}76%{transform:translate(11px,-11px);opacity:0}76.01%{transform:translate(-11px,11px);opacity:0}90%,100%{transform:translate(0,0);opacity:1}}
.run{animation:run 7s linear ${num(1.2 + index * 1.7)}s infinite both}
@keyframes run{from{stroke-dashoffset:0}to{stroke-dashoffset:-100}}`;

  // A dash of light travels the border.
  const body = `<g class="pill">
<path d="${outline}" stroke="${t.edge}"/>
<g class="rm-hide"><path class="run" d="${outline}" pathLength="100" stroke="url(#glow)" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="16 84"/></g>
${g.text(text, { ...RUN, x: padLeft, y: cy + 4.3, fill: t.fg })}
<g clip-path="url(#box)"><path class="arrow" d="M${num(ax)} ${cy + 4.5}L${num(ax + arrow)} ${cy - 4.5}M${num(ax + 2.5)} ${cy - 4.5}H${num(ax + arrow)}V${cy + 2}" stroke="${t.fg}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></g>
</g>`;

  const defs = `<clipPath id="box"><rect x="${num(ax - 3)}" y="${cy - 8}" width="${arrow + 6}" height="16"/></clipPath>
<linearGradient id="glow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset="0" stop-color="${t.fg}" stop-opacity=".9"/><stop offset=".5" stop-color="${t.fg}" stop-opacity=".55"/><stop offset="1" stop-color="${t.fg}" stop-opacity=".9"/></linearGradient>`;

  return {
    width: W,
    svg: svgDocument({ width: W, height: H, title: label, desc: `Open ${label}`, css, glyphs: g, defs, body }),
  };
}
