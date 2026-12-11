import { profile } from '../config.ts';
import { num, svgDocument, Timeline, type Theme } from '../lib/svg.ts';
import { Glyphs, type Run } from '../lib/type.ts';

const W = 900;
const TITLE_H = 40;
const X0 = 24;
const RUN: Run = { font: 'mono400', size: 14.5 };
const CW = 14.5 * 0.6; // Geist Mono advance is 600/1000 em
const LINE = 24;

// Timeline (seconds). The session replays every PERIOD seconds.
const PERIOD = 13.6;
const PROMPT_AT = 0.3;
const TYPE_AT = 0.7;
const KEY_DELAY = 0.07;
const OUTPUT_AT = 1.5;
const FADE_AT = 12.4;

// 9x9 dot-matrix monogram.
const MONOGRAM = [
  'XX.....XX',
  'XXX...XXX',
  'XXXX.XXXX',
  'XX.XXX.XX',
  'XX..X..XX',
  'XX.....XX',
  'XX.....XX',
  'XX.....XX',
  'XX.....XX',
];

export function terminal(t: Theme): string {
  const g = new Glyphs();
  const tl = new Timeline(PERIOD);
  const { title, command, host, facts } = profile.terminal;
  const typeEnd = TYPE_AT + command.length * KEY_DELAY;
  const finalAt = OUTPUT_AT + 0.95;

  const prompt = (y: number) =>
    g.text('~ $', { ...RUN, x: X0, y, fill: t.fg3 });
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

  // Output: dot-matrix monogram on the left, facts on the right (neofetch style).
  const outY = line1Y + 34;
  const pitch = 13;
  const dot = 9;
  const matrixTop = outY - 10;
  const lit: string[] = [];
  const unlit: string[] = [];
  MONOGRAM.forEach((row, r) =>
    [...row].forEach((cell, c) => {
      const rect = `x="${X0 + c * pitch}" y="${matrixTop + r * pitch}" width="${dot}" height="${dot}" rx="1.5"`;
      if (cell === 'X') lit.push(`<rect class="${tl.show(OUTPUT_AT + 0.05 + (r + c) * 0.03, 0.18)}" ${rect}/>`);
      else unlit.push(`<rect ${rect}/>`);
    }),
  );
  const matrix = `<g fill="${t.fg}" fill-opacity=".08" class="${tl.show(OUTPUT_AT, 0.2)}">${unlit.join('')}</g><g fill="${t.fg}">${lit.join('')}</g>`;

  const infoX = X0 + 18 * CW;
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
  const lastY = swatchY + 11 + 36;
  const H = lastY + 27;
  const finalPrompt = `<g class="${tl.show(finalAt)}">${prompt(lastY)}<rect class="blink" x="${num(cmdX)}" y="${lastY - 13}" width="${num(CW)}" height="17" fill="${t.fg}"/></g>`;

  const loop = tl.add(
    'loop',
    `@keyframes loop{0%,${tl.pct(FADE_AT)}{opacity:1}${tl.pct(FADE_AT + 0.5)},100%{opacity:0}}` +
      `.loop{animation:loop ${PERIOD}s linear infinite both}`,
  );

  const css = `${tl.css()}
.blink{animation:blink 1.1s steps(1,end) infinite}
@keyframes blink{50%{opacity:0}}`;

  const chrome = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.surface}" stroke="${t.line}"/>
<g fill="${t.edge}"><circle cx="20" cy="20" r="5"/><circle cx="37" cy="20" r="5"/><circle cx="54" cy="20" r="5"/></g>
${g.text(title, { ...RUN, size: 12, x: W / 2, y: 24, anchor: 'middle', fill: t.fg3 })}
<path d="M1 ${TITLE_H}H${W - 1}" stroke="${t.line}"/>`;

  const body = `${chrome}
<g clip-path="url(#screen)"><g class="${loop}">
${commandLine}
${matrix}
${rows.join('\n')}
${finalPrompt}
</g></g>`;

  const defs = `<clipPath id="screen"><rect x="1" y="${TITLE_H + 1}" width="${W - 2}" height="${H - TITLE_H - 2}" rx="11"/></clipPath>`;

  return svgDocument({
    width: W,
    height: H,
    title: `${profile.name} — about`,
    desc: [`$ ${command}`, host, ...facts.map(([key, value]) => `${key}: ${value}`)].join('. '),
    css,
    glyphs: g,
    defs,
    body,
  });
}
