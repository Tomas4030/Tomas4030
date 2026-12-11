import { profile } from '../config.ts';
import { EASE_IN_OUT, EASE_OUT, num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs, type Run } from '../lib/type.ts';

const W = 900;
const H = 56;
const Y = 32;
const RUN: Run = { font: 'mono400', size: 11, tracking: 0.3 };
const RUNNER = 72;

/** Closing line: a centred sign-off with light running along the rules towards it. */
export function footer(t: Theme): string {
  const g = new Glyphs();
  const text = profile.footer.toUpperCase();
  const width = g.width(text, RUN);
  const leftEnd = W / 2 - width / 2 - 24;
  const rightStart = W / 2 + width / 2 + 24;

  const css = `
.fade{animation:fade 1.2s ${EASE_OUT} both}
@keyframes fade{from{opacity:0}}
.rl,.rr{animation:rl 3.8s ${EASE_IN_OUT} 1s infinite both}
.rr{animation-name:rr}
@keyframes rl{0%{opacity:0;transform:translateX(0)}20%{opacity:1}100%{opacity:0;transform:translateX(${num(leftEnd - RUNNER)}px)}}
@keyframes rr{0%{opacity:0;transform:translateX(0)}20%{opacity:1}100%{opacity:0;transform:translateX(${num(rightStart - (W - RUNNER))}px)}}`;

  const defs = `<linearGradient id="toR"><stop offset="0" stop-color="${t.fg}" stop-opacity="0"/><stop offset="1" stop-color="${t.fg}"/></linearGradient>
<linearGradient id="toL"><stop offset="0" stop-color="${t.fg}"/><stop offset="1" stop-color="${t.fg}" stop-opacity="0"/></linearGradient>`;

  const body = `<g class="fade">
<path d="M0 ${Y + 0.5}H${num(leftEnd)}M${num(rightStart)} ${Y + 0.5}H${W}" stroke="${t.line}"/>
${g.text(text, { ...RUN, x: W / 2, y: Y + 4, anchor: 'middle', fill: t.fg3 })}
</g>
<g class="rm-hide"><rect class="rl" x="0" y="${Y}" width="${RUNNER}" height="1" fill="url(#toR)"/>
<rect class="rr" x="${W - RUNNER}" y="${Y}" width="${RUNNER}" height="1" fill="url(#toL)"/></g>`;

  return svgDocument({ width: W, height: H, title: profile.footer, desc: profile.footer, css, glyphs: g, defs, body });
}
