import type { Glyphs } from './type.ts';
import { EASE_OUT, type Theme } from './svg.ts';

export const SECTION_RULE_Y = 30;

/** Section heading shared by the content cards: label left, aside right, hairline below. */
export function sectionHeader(g: Glyphs, t: Theme, width: number, label: string, aside: string): string {
  return `<g class="sh-in">${g.text(label.toUpperCase(), { font: 'mono500', size: 12, tracking: 0.22, x: 0, y: 14, fill: t.fg })}</g>
<g class="sh-in" style="animation-delay:.1s">${g.text(aside.toUpperCase(), { font: 'mono400', size: 12, tracking: 0.22, x: width, y: 14, anchor: 'end', fill: t.fg3 })}</g>
<path class="sh-rule" d="M0 ${SECTION_RULE_Y}.5H${width}" stroke="${t.line}"/>`;
}

export const SECTION_CSS = `
.sh-in{animation:sh-in .8s ${EASE_OUT} both}
@keyframes sh-in{from{opacity:0;transform:translateY(6px)}}
.sh-rule{transform-box:fill-box;transform-origin:left;animation:sh-rule 1.4s ${EASE_OUT} .1s both}
@keyframes sh-rule{from{transform:scaleX(0)}}
`;
