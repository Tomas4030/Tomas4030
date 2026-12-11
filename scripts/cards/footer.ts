import { profile } from '../config.ts';
import { EASE_IN_OUT, EASE_OUT, num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs, glyphY, type Run } from '../lib/type.ts';

const W = 900;
const H = 330;
const Y = 20; // the sign-off line
const RUN: Run = { font: 'mono400', size: 11, tracking: 0.3 };
const SMALL: Run = { font: 'mono400', size: 10, tracking: 0.16 };
const RUNNER = 72;
const COLOPHON_Y = 62;
const GIANT: Run = { font: 'sans600', size: 260, tracking: -0.05 };
// The giant wordmark sits at the bottom, descenders just inside the card, fading out downwards.
const GIANT_BASELINE = H - 54;

/**
 * Closing card: a centred sign-off with light running along the rules towards it, a colophon,
 * and the name set huge at the bottom, fading out towards the edge.
 */
export function footer(t: Theme, now: Date): string {
  const g = new Glyphs();
  const dark = t.name === 'dark';
  const text = profile.footer.toUpperCase();
  const width = g.width(text, RUN);
  const leftEnd = W / 2 - width / 2 - 24;
  const rightStart = W / 2 + width / 2 + 24;

  const giant = { ...GIANT, x: W / 2, y: GIANT_BASELINE, anchor: 'middle' } as const;
  const wordmark = g.text(profile.name, {
    ...giant,
    wrap: (use, i) => `<g class="ch" style="animation-delay:${num(0.3 + i * 0.06)}s">${use}</g>`,
  });
  // Vertical fade from the cap height to the card's bottom edge, in the outlines' own space.
  const fadeFrom = num(glyphY(GIANT, GIANT_BASELINE, GIANT_BASELINE - GIANT.size * 0.71));
  const fadeTo = num(glyphY(GIANT, GIANT_BASELINE, H));

  const css = `
.fade{animation:fade 1.2s ${EASE_OUT} both}
@keyframes fade{from{opacity:0}}
.rl,.rr{animation:rl 3.8s ${EASE_IN_OUT} 1s infinite both}
.rr{animation-name:rr}
@keyframes rl{0%{opacity:0;transform:translateX(0)}20%{opacity:1}100%{opacity:0;transform:translateX(${num(leftEnd - RUNNER)}px)}}
@keyframes rr{0%{opacity:0;transform:translateX(0)}20%{opacity:1}100%{opacity:0;transform:translateX(${num(rightStart - (W - RUNNER))}px)}}
.ch{animation:rise 1.4s ${EASE_OUT} both}
@keyframes rise{from{transform:translateY(${GIANT.size}px)}}`;

  const defs = `<linearGradient id="toR"><stop offset="0" stop-color="${t.fg}" stop-opacity="0"/><stop offset="1" stop-color="${t.fg}"/></linearGradient>
<linearGradient id="toL"><stop offset="0" stop-color="${t.fg}"/><stop offset="1" stop-color="${t.fg}" stop-opacity="0"/></linearGradient>
<linearGradient id="ghost" gradientUnits="userSpaceOnUse" x1="0" y1="${fadeFrom}" x2="0" y2="${fadeTo}">
<stop offset="0" stop-color="${t.fg}" stop-opacity="${dark ? 0.2 : 0.13}"/><stop offset="1" stop-color="${t.fg}" stop-opacity="0"/></linearGradient>
<linearGradient id="glint" gradientUnits="userSpaceOnUse" x1="-400" y1="0" x2="-160" y2="200">
<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
<animate attributeName="x1" values="-400;1000;1000" keyTimes="0;.4;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1" dur="9s" begin="2.6s" repeatCount="indefinite"/>
<animate attributeName="x2" values="-160;1240;1240" keyTimes="0;.4;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1" dur="9s" begin="2.6s" repeatCount="indefinite"/>
</linearGradient>
<linearGradient id="lit" gradientUnits="userSpaceOnUse" x1="0" y1="${fadeFrom}" x2="0" y2="${fadeTo}">
<stop offset="0" stop-color="${t.fg}" stop-opacity="${dark ? 0.34 : 0.22}"/><stop offset="1" stop-color="${t.fg}" stop-opacity="0"/></linearGradient>
<mask id="glintmask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#glint)"/></mask>
<g id="mark">${g.text(profile.name, giant)}</g>`;

  const body = `<g class="fade">
<path d="M0 ${Y + 0.5}H${num(leftEnd)}M${num(rightStart)} ${Y + 0.5}H${W}" stroke="${t.line}"/>
${g.text(text, { ...RUN, x: W / 2, y: Y + 4, anchor: 'middle', fill: t.fg3 })}
</g>
<g class="rm-hide"><rect class="rl" x="0" y="${Y}" width="${RUNNER}" height="1" fill="url(#toR)"/>
<rect class="rr" x="${W - RUNNER}" y="${Y}" width="${RUNNER}" height="1" fill="url(#toL)"/></g>
<g class="fade" style="animation-delay:.5s">
${g.text(`© ${now.getUTCFullYear()} ${profile.name.toUpperCase()}`, { ...SMALL, x: 0, y: COLOPHON_Y, fill: t.fg3 })}
${g.text(profile.colophon.toUpperCase(), { ...SMALL, x: W, y: COLOPHON_Y, anchor: 'end', fill: t.fg3 })}
</g>
<g fill="url(#ghost)">${wordmark}</g>
<g class="rm-hide" fill="url(#lit)" mask="url(#glintmask)"><use href="#mark"/></g>`;

  return svgDocument({
    width: W,
    height: H,
    title: profile.footer,
    desc: `${profile.footer}. © ${now.getUTCFullYear()} ${profile.name}. ${profile.colophon}.`,
    css,
    glyphs: g,
    defs,
    body,
  });
}
