import { profile } from '../config.ts';
import { donutFrames } from '../lib/donut.ts';
import { escapeXml, num, svgDocument, Timeline, type Theme } from '../lib/svg.ts';
import { Glyphs, type Run } from '../lib/type.ts';

const W = 900;
const TITLE_H = 40;
const X0 = 24;
const RUN: Run = { font: 'mono400', size: 14.5 };
const CW = 14.5 * 0.6; // Geist Mono advance is 600/1000 em
const LINE = 24;

// Timeline (seconds). The session replays every PERIOD seconds.
const PERIOD = 15.6;
const PROMPT_AT = 0.3;
const TYPE_AT = 0.7;
const KEY_DELAY = 0.07;
const OUTPUT_AT = 1.5;
const FADE_AT = 14.4;

// The neofetch logo: a torus spinning in ASCII, 60 frames per turn.
// Whole-pixel cells keep every coordinate an integer, which keeps the 60 frames light.
const DONUT = { cols: 40, rows: 20, cellW: 7, lineH: 12, fontSize: 11.6, frames: 60, period: 6 } as const;
// The ASCII art is set in the reader's own monospace font; textLength pins every line to the grid.
const MONO_STACK = `ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono','DejaVu Sans Mono',monospace`;

function donut(x: number, top: number, fill: string): { svg: string; css: string } {
  const { cols, rows, cellW, lineH, fontSize, frames, period } = DONUT;
  const step = period / frames;
  const groups = donutFrames({ cols, rows, frames, aspect: cellW / lineH }).map((lines, frame) => {
    const texts = lines
      .map((row, r) => {
        const first = row.search(/\S/);
        if (first < 0) return '';
        const content = row.trimEnd().slice(first);
        // Inner gaps use no-break spaces, which SVG never collapses.
        const text = escapeXml(content).replace(/ /g, ' ');
        return `<text x="${num(x + first * cellW)}" y="${num(top + (r + 1) * lineH)}" textLength="${num(content.length * cellW)}">${text}</text>`;
      })
      .join('');
    // Frame k is shown during the k-th slice of every period.
    const delay = frame === 0 ? 0 : -(frames - frame) * step;
    return `<g class="df df${frame}" style="animation-delay:${num(delay, 3)}s">${texts}</g>`;
  });
  const svg = `<g font-family="${MONO_STACK}" font-size="${fontSize}" fill="${fill}">${groups.join('')}</g>`;
  const css = `.df{visibility:hidden;animation:df ${period}s linear infinite}.df0{visibility:visible}
@keyframes df{0%{visibility:visible}${num(100 / frames, 3)}%,100%{visibility:hidden}}`;
  return { svg, css };
}

export function terminal(t: Theme): string {
  const g = new Glyphs();
  const tl = new Timeline(PERIOD);
  const { title, command, host, facts } = profile.terminal;
  const typeEnd = TYPE_AT + command.length * KEY_DELAY;

  const prompt = (y: number) => g.text('~ $', { ...RUN, x: X0, y, fill: t.fg3 });
  const cmdX = X0 + 4 * CW;

  // Line 1: prompt, then the command typed key by key behind a sliding cover.
  const line1Y = TITLE_H + 36;
  const typing = tl.add(
    'ty',
    `@keyframes ty{0%,${tl.pct(TYPE_AT)}{transform:translateX(0)}${tl.pct(typeEnd)},100%{transform:translateX(${num(command.length * CW)}px)}}` +
      `.ty{animation:ty ${PERIOD}s steps(${command.length},end) infinite both}`,
  );
  const commandLine = `<g class="${tl.show(PROMPT_AT)}">${prompt(line1Y)}${g.text(command, { ...RUN, x: cmdX, y: line1Y, fill: t.fg })}</g>
<g class="${typing} rm-hide"><rect x="${num(cmdX - 1)}" y="${line1Y - 16}" width="${num(command.length * CW + 3)}" height="22" fill="${t.surface}"/>
<rect class="${tl.between(PROMPT_AT, OUTPUT_AT)}" x="${num(cmdX)}" y="${line1Y - 13}" width="${num(CW)}" height="17" fill="${t.fg}"/></g>`;

  // Output: the spinning torus on the left, facts on the right (neofetch style).
  const outY = line1Y + 56;
  // The torus is centred on the facts block beside it.
  const art = donut(X0, outY - 30, t.fg);

  const infoX = X0 + DONUT.cols * DONUT.cellW + 40;
  const keyWidth = Math.max(...facts.map(([key]) => key.length)) + 2;
  const rows: string[] = [];
  const rowAt = (i: number) => tl.show(OUTPUT_AT + 0.08 + i * 0.07, 0.12);
  rows.push(`<g class="${rowAt(0)}">${g.text(host, { font: 'mono500', size: RUN.size, x: infoX, y: outY, fill: t.fg })}</g>`);
  rows.push(`<g class="${rowAt(1)}">${g.text('-'.repeat(host.length), { ...RUN, x: infoX, y: outY + LINE, fill: t.fg3 })}</g>`);
  facts.forEach(([key, value], i) => {
    const y = outY + LINE * (i + 2);
    rows.push(
      `<g class="${rowAt(i + 2)}">${g.text(key, { ...RUN, x: infoX, y, fill: t.fg3 })}${g.text(value, { ...RUN, x: infoX + keyWidth * CW, y, fill: t.fg })}</g>`,
    );
  });
  const swatchY = outY + LINE * (facts.length + 1) + 14;
  const shades = [1, 0.78, 0.6, 0.45, 0.32, 0.21, 0.12, 0.06];
  rows.push(
    `<g fill="${t.fg}">${shades
      .map(
        (opacity, i) =>
          `<rect class="${tl.show(OUTPUT_AT + 0.08 + (facts.length + 2) * 0.07 + i * 0.03, 0.12)}" x="${num(infoX + i * 24)}" y="${swatchY}" width="20" height="11" rx="2" fill-opacity="${opacity}"/>`,
      )
      .join('')}</g>`,
  );

  // Final prompt with a blinking cursor.
  const lastY = Math.max(swatchY + 11, outY - 30 + DONUT.rows * DONUT.lineH) + 36;
  const H = lastY + 27;
  const finalPrompt = `<g class="${tl.show(OUTPUT_AT + 0.95)}">${prompt(lastY)}<rect class="blink" x="${num(cmdX)}" y="${lastY - 13}" width="${num(CW)}" height="17" fill="${t.fg}"/></g>`;

  const loop = tl.add(
    'loop',
    `@keyframes loop{0%,${tl.pct(FADE_AT)}{opacity:1}${tl.pct(FADE_AT + 0.5)},100%{opacity:0}}` +
      `.loop{animation:loop ${PERIOD}s linear infinite both}`,
  );

  const css = `${tl.css()}
${art.css}
.blink{animation:blink 1.1s steps(1,end) infinite}
@keyframes blink{50%{opacity:0}}`;

  const chrome = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.surface}" stroke="${t.line}"/>
<g fill="${t.edge}"><circle cx="20" cy="20" r="5"/><circle cx="37" cy="20" r="5"/><circle cx="54" cy="20" r="5"/></g>
${g.text(title, { ...RUN, size: 12, x: W / 2, y: 24, anchor: 'middle', fill: t.fg3 })}
<path d="M1 ${TITLE_H}H${W - 1}" stroke="${t.line}"/>`;

  const body = `${chrome}
<g clip-path="url(#screen)"><g class="${loop}">
${commandLine}
<g class="${tl.show(OUTPUT_AT, 0.6)}">${art.svg}</g>
${rows.join('\n')}
${finalPrompt}
</g></g>`;

  const defs = `<clipPath id="screen"><rect x="1" y="${TITLE_H + 1}" width="${W - 2}" height="${H - TITLE_H - 2}" rx="11"/></clipPath>`;

  return svgDocument({
    width: W,
    height: H,
    title: `${profile.name} — about`,
    desc: [`$ ${command}`, host, ...facts.map(([key, value]) => `${key}: ${value}`)].join('. ') + '. A spinning ASCII torus as the logo.',
    css,
    glyphs: g,
    defs,
    body,
  });
}
