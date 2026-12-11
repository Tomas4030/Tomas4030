import { profile } from '../config.ts';
import type { Activity, Day } from '../lib/github.ts';
import { SECTION_CSS, sectionHeader } from '../lib/section.ts';
import { EASE_IN_OUT, EASE_OUT, num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs, type Run } from '../lib/type.ts';

const W = 900;
const H = 312;
const STAT_Y = 88;
const LABEL_Y = 112;
const MONTH_Y = 150;
const GRID_Y = 162;
const GAP = 4;
const LEVEL_OPACITY = [0.08, 0.3, 0.52, 0.76, 1];

const NUMBER: Run = { font: 'sans600', size: 36, tracking: -0.02 };
const LINE_EM = 1.2; // vertical distance between digits on an odometer strip, in em
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function monthOf(date: string): number {
  return Number(date.slice(5, 7)) - 1;
}

function monthYear(date: string): string {
  return `${MONTHS[monthOf(date)]} ${date.slice(0, 4)}`;
}

/** Number whose digits roll into place like an odometer. */
function odometer(g: Glyphs, value: string, x: number, delay: number, rolls: Set<number>): string {
  const digit = (d: number) => g.layout(String(d), NUMBER);
  const scale = digit(0).scale;
  const upm = NUMBER.size / scale;
  const column = Math.max(...Array.from({ length: 10 }, (_, d) => digit(d).width)) / scale;
  const tracking = (NUMBER.tracking ?? 0) * upm;
  const parts: string[] = [];
  let cursor = 0; // font units
  [...value].forEach((char, position) => {
    if (!/\d/.test(char)) {
      const placed = g.layout(char, NUMBER);
      const id = placed.glyphs[0]?.id;
      if (id) parts.push(`<g class="fade" style="animation-delay:${num(delay + 0.4)}s"><g transform="translate(${num(x)} ${STAT_Y}) scale(${scale})"><use href="#${id}" x="${num(cursor, 1)}"/></g></g>`);
      cursor += placed.width / scale + tracking;
      return;
    }
    const target = Number(char);
    const steps = 10 + target; // one full turn, then settle on the digit
    rolls.add(steps);
    const uses: string[] = [];
    for (let j = 0; j <= steps; j++) {
      const glyph = digit(j % 10);
      const id = glyph.glyphs[0]?.id;
      if (!id) continue;
      const dx = cursor + (column - glyph.width / scale) / 2;
      uses.push(`<use href="#${id}" x="${num(dx, 1)}" y="${num((j - steps) * LINE_EM * upm, 1)}"/>`);
    }
    parts.push(
      `<g class="od r${steps}" style="animation-delay:${num(delay + position * 0.06)}s"><g transform="translate(${num(x)} ${STAT_Y}) scale(${scale})">${uses.join('')}</g></g>`,
    );
    cursor += column + tracking;
  });
  return parts.join('');
}

export function activity(t: Theme, data: Activity | null, updated: Date, weeksFallback: Day[][]): string {
  const g = new Glyphs();
  const weeks = data?.weeks ?? weeksFallback;
  const days = weeks.flat();
  const first = days[0]!;
  const last = days.at(-1)!;
  const pitch = (W + GAP) / weeks.length;
  const cell = pitch - GAP;
  const rolls = new Set<number>();

  const aside = data
    ? `Last 12 months · updated ${updated.getUTCDate()} ${MONTHS[updated.getUTCMonth()]} ${updated.getUTCFullYear()}`
    : 'Syncing with GitHub';

  const stats: [string, string][] = data
    ? [
        [data.total.toLocaleString('en-US'), 'Contributions'],
        [data.activeDays.toLocaleString('en-US'), 'Active days'],
        [data.currentStreak.toLocaleString('en-US'), 'Current streak'],
        [data.longestStreak.toLocaleString('en-US'), 'Longest streak'],
      ]
    : [
        ['—', 'Contributions'],
        ['—', 'Active days'],
        ['—', 'Current streak'],
        ['—', 'Longest streak'],
      ];

  const numbers = stats
    .map(([value], i) => {
      const x = i * (W / 4);
      return data ? odometer(g, value, x, 0.3 + i * 0.12, rolls) : g.text(value, { ...NUMBER, x, y: STAT_Y, fill: t.fg3 });
    })
    .join('');
  const labels = stats
    .map(
      ([, label], i) =>
        `<g class="fade" style="animation-delay:${num(0.5 + i * 0.12)}s">${g.text(label.toUpperCase(), {
          font: 'mono400',
          size: 10.5,
          tracking: 0.18,
          x: i * (W / 4),
          y: LABEL_Y,
          fill: t.fg3,
        })}</g>`,
    )
    .join('');

  // Month labels where a new month starts, skipping ones that would collide.
  const months: string[] = [];
  let lastLabelWeek = -10;
  weeks.forEach((week, w) => {
    const day = week[0];
    if (!day) return;
    const previous = weeks[w - 1]?.[0];
    const starts = w === 0 ? Number(day.date.slice(8, 10)) <= 7 : previous && monthOf(previous.date) !== monthOf(day.date);
    if (!starts || w - lastLabelWeek < 3 || w * pitch + 26 > W) return;
    lastLabelWeek = w;
    months.push(g.text(MONTHS[monthOf(day.date)]!, { font: 'mono400', size: 10, tracking: 0.08, x: w * pitch, y: MONTH_Y, fill: t.fg3 }));
  });

  const cells = weeks
    .flatMap((week, w) =>
      week.map((day) => {
        const x = num(w * pitch);
        const y = num(GRID_Y + day.weekday * pitch);
        return `<rect class="c d${w + day.weekday}" x="${x}" y="${y}" width="${num(cell)}" height="${num(cell)}" rx="2.5" fill-opacity="${LEVEL_OPACITY[day.level]}"/>`;
      }),
    )
    .join('');
  const lastWeek = weeks.length - 1;
  const today = data
    ? `<rect class="ping rm-hide" x="${num(lastWeek * pitch)}" y="${num(GRID_Y + last.weekday * pitch)}" width="${num(cell)}" height="${num(cell)}" rx="2.5" stroke="${t.fg}"/>`
    : '';

  const footerY = H - 6;
  const legendCell = 10;
  const legendWidth = 5 * (legendCell + 3) - 3;
  const more = g.text('MORE', { font: 'mono400', size: 10, tracking: 0.12, x: W, y: footerY, anchor: 'end', fill: t.fg3 });
  const moreWidth = g.width('MORE', { font: 'mono400', size: 10, tracking: 0.12 });
  const legendX = W - moreWidth - 10 - legendWidth;
  const legend = `<g class="fade" style="animation-delay:1.2s">${g.text('LESS', { font: 'mono400', size: 10, tracking: 0.12, x: legendX - 10, y: footerY, anchor: 'end', fill: t.fg3 })}
<g fill="${t.fg}">${LEVEL_OPACITY.map((opacity, i) => `<rect x="${num(legendX + i * (legendCell + 3))}" y="${footerY - 9}" width="${legendCell}" height="${legendCell}" rx="2" fill-opacity="${opacity}"/>`).join('')}</g>
${more}
${g.text(`${monthYear(first.date)} — ${monthYear(last.date)}`, { font: 'mono400', size: 10, tracking: 0.12, x: 0, y: footerY, fill: t.fg3 })}</g>`;

  const diagonals = weeks.length + 6;
  const L = NUMBER.size * LINE_EM;
  const css = `${SECTION_CSS}
.fade{animation:fade 1s ${EASE_OUT} both}
@keyframes fade{from{opacity:0}}
.od{animation:r10 1.9s ${EASE_OUT} both}
${[...rolls].map((steps) => `.r${steps}{animation-name:r${steps}}@keyframes r${steps}{from{transform:translateY(${num(steps * L)}px)}}`).join('')}
.c{transform-box:fill-box;transform-origin:center}
${
  data
    ? `.c{animation:pop .7s ${EASE_OUT} both}@keyframes pop{from{opacity:0;transform:scale(.2)}}
${Array.from({ length: diagonals }, (_, k) => `.d${k}{animation-delay:${num(0.45 + k * 0.014, 3)}s}`).join('')}
.ping{transform-box:fill-box;transform-origin:center;animation:ping 2.2s ${EASE_OUT} 1.8s infinite both}
@keyframes ping{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(2.4)}}`
    : `.c{animation:wave 2.6s ${EASE_IN_OUT} infinite both}@keyframes wave{0%,100%{opacity:.35}50%{opacity:1}}
${Array.from({ length: diagonals }, (_, k) => `.d${k}{animation-delay:${num(k * 0.035, 3)}s}`).join('')}`
}`;

  const clipTop = STAT_Y - NUMBER.size * 0.73 - 7;
  const defs = `<clipPath id="numbers"><rect x="-4" y="${num(clipTop)}" width="${W + 8}" height="${num(STAT_Y + 9 - clipTop)}"/></clipPath>`;

  const body = `${sectionHeader(g, t, W, 'Activity', aside)}
<g clip-path="url(#numbers)" fill="${t.fg}">${numbers}</g>
${labels}
<g class="fade" style="animation-delay:.4s">${months.join('')}</g>
<g fill="${t.fg}">${cells}</g>
${today}
${legend}`;

  const plural = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
  const desc = data
    ? `${data.total} contributions in the last 12 months, ${plural(data.activeDays)} active, current streak ${plural(data.currentStreak)}, longest streak ${plural(data.longestStreak)}.`
    : 'Contribution activity is being synced from GitHub.';

  return svgDocument({
    width: W,
    height: H,
    title: `${profile.name} — GitHub activity`,
    desc,
    css,
    glyphs: g,
    defs,
    body,
  });
}
