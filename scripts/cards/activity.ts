import { profile } from '../config.ts';
import type { Activity, Day } from '../lib/github.ts';
import { SECTION_CSS, sectionHeader } from '../lib/section.ts';
import { EASE_IN_OUT, EASE_OUT, num, svgDocument, type Theme } from '../lib/svg.ts';
import { Glyphs, type Run } from '../lib/type.ts';

const W = 900;
const STAT_Y = 88;
const LABEL_Y = 112;

// Skyline: one tower per day in an oblique projection. Weeks run left to right and weekdays recede
// into depth, Sunday at the back like the rows of the profile graph.
const PITCH = 16.3; // from one week to the next
const CELL = 11.7; // tower width
const DEPTH_X = 6; // one weekday further back
const DEPTH_Y = 8.5;
const FOOT = 0.78; // tower depth, as a share of a weekday
const FX = FOOT * DEPTH_X;
const FY = FOOT * DEPTH_Y;
const GROUND = 322; // front edge of the Saturday row
const MAX_H = 64;
const MONTH_Y = GROUND + 20;
const H = MONTH_Y + 30;
const SWEEP = { begin: 3.4, dur: 9 };

const NUMBER: Run = { font: 'sans600', size: 36, tracking: -0.02 };
const SMALL: Run = { font: 'mono400', size: 10, tracking: 0.12 };
const LINE_EM = 1.2; // vertical distance between digits on an odometer strip, in em
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** Face colours per contribution level (0 is the bare ground). Solid, so towers never show through. */
const PALETTE = {
  dark: {
    top: ['#1E1E1E', '#4D4D4D', '#808080', '#B8B8B8', '#FFFFFF'],
    front: ['#1E1E1E', '#2F2F2F', '#4E4E4E', '#717171', '#A6A6A6'],
    side: ['#1E1E1E', '#232323', '#373737', '#4E4E4E', '#727272'],
  },
  light: {
    top: ['#EBEBEB', '#D6D6D6', '#B9B9B9', '#8F8F8F', '#5E5E5E'],
    front: ['#EBEBEB', '#B5B5B5', '#8A8A8A', '#555555', '#111111'],
    side: ['#EBEBEB', '#C6C6C6', '#A0A0A0', '#717171', '#383838'],
  },
} as const;

function monthOf(date: string): number {
  return Number(date.slice(5, 7)) - 1;
}

function monthYear(date: string): string {
  return `${MONTHS[monthOf(date)]} ${date.slice(0, 4)}`;
}

function dayMonth(date: string): string {
  return `${Number(date.slice(8, 10))} ${MONTHS[monthOf(date)]}`;
}

/** Mixes two #RRGGBB colours. */
function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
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

interface Placed {
  day: Day;
  week: number;
  /** Rows counted from the front: Saturday is 0, Sunday 6. */
  row: number;
  /** Front-left corner of the footprint. */
  x: number;
  y: number;
  height: number;
}

const top = (p: Placed) => `M${num(p.x)} ${num(p.y - p.height)}h${CELL}l${num(FX)} -${num(FY)}h-${CELL}z`;
const front = (p: Placed) => `M${num(p.x)} ${num(p.y - p.height)}h${CELL}v${num(p.height)}h-${CELL}z`;
const side = (p: Placed) => `M${num(p.x + CELL)} ${num(p.y)}l${num(FX)} -${num(FY)}v-${num(p.height)}l-${num(FX)} ${num(FY)}z`;

export function activity(t: Theme, data: Activity | null, updated: Date, weeksFallback: Day[][]): string {
  const g = new Glyphs();
  const palette = PALETTE[t.name];
  const weeks = data?.weeks ?? weeksFallback;
  const days = weeks.flat();
  const first = days[0]!;
  const last = days.at(-1)!;
  const rolls = new Set<number>();
  const maxCount = Math.max(1, ...days.map((day) => day.count));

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

  // Place every day. Heights grow slower than the count, so one busy day does not flatten the
  // rest of the year, while quiet days stay low enough to keep the rows behind them in view.
  const placed: Placed[] = weeks.flatMap((week, w) =>
    week.map((day) => {
      const row = 6 - day.weekday;
      return {
        day,
        week: w,
        row,
        x: w * PITCH + row * DEPTH_X,
        y: GROUND - row * DEPTH_Y,
        height: data && day.count > 0 ? Math.max(5, MAX_H * (day.count / maxCount) ** 0.7) : 0,
      };
    }),
  );

  // Bare ground first: a flat tile never overlaps a tower of another cell.
  const ground = `<path class="t0" d="${placed.map(top).join('')}"/>`;

  // Towers are painted back to front and left to right. Each row rises out of its own ground
  // line, so it is clipped there while the towers slide up.
  const rows = [6, 5, 4, 3, 2, 1, 0].map((row) => {
    const towers = placed
      .filter((p) => p.row === row && p.height > 0)
      .map((p) => {
        const level = p.day.level || 1;
        return `<g class="tw d${p.week + p.row}"><path class="f${level}" d="${front(p)}"/><path class="s${level}" d="${side(p)}"/><path class="t${level}" d="${top(p)}"/></g>`;
      })
      .join('');
    return towers ? `<g clip-path="url(#k${row})">${towers}</g>` : '';
  });
  const clips = [0, 1, 2, 3, 4, 5, 6]
    .map((row) => `<clipPath id="k${row}"><rect x="-10" y="0" width="${W + 20}" height="${num(GROUND - row * DEPTH_Y)}"/></clipPath>`)
    .join('');

  // Today pings; the busiest day of the year gets a callout.
  const today = placed.at(-1)!;
  const ping = data ? `<path class="ping rm-hide" d="${top(today)}" stroke="${t.fg}" stroke-linejoin="round"/>` : '';
  let callout = '';
  if (data && data.total > 0) {
    const peak = placed.reduce((best, p) => (p.day.count >= best.day.count ? p : best));
    const cx = peak.x + CELL / 2 + FX / 2;
    const cy = peak.y - peak.height - FY / 2;
    // The label sits on a line above the tallest possible tower, clear of the skyline.
    const lineTop = GROUND - 6 * DEPTH_Y - MAX_H - 14;
    const count = peak.day.count;
    const text = `PEAK · ${count} CONTRIBUTION${count === 1 ? '' : 'S'} · ${dayMonth(peak.day.date)}`;
    const width = g.width(text, SMALL);
    const toRight = cx + 10 + width < W;
    const labelX = toRight ? cx + 8 : cx - 8;
    callout = `<g class="fade" style="animation-delay:2.6s">
<path d="M${num(cx)} ${num(cy - 3)}V${num(lineTop)}" stroke="${t.fg2}" stroke-dasharray="2 2"/>
<circle cx="${num(cx)}" cy="${num(lineTop)}" r="2" fill="${t.fg}"/>
${g.text(text, { ...SMALL, x: labelX, y: lineTop + 3.5, anchor: toRight ? 'start' : 'end', fill: t.fg2 })}</g>`;
  }

  // Month labels where a new month starts, skipping ones that would collide.
  const months: string[] = [];
  let lastLabelWeek = -10;
  weeks.forEach((week, w) => {
    const day = week[0];
    if (!day) return;
    const previous = weeks[w - 1]?.[0];
    const starts = w === 0 ? Number(day.date.slice(8, 10)) <= 7 : previous && monthOf(previous.date) !== monthOf(day.date);
    if (!starts || w - lastLabelWeek < 3 || w * PITCH + 26 > W) return;
    lastLabelWeek = w;
    months.push(g.text(MONTHS[monthOf(day.date)]!, { font: 'mono400', size: 10, tracking: 0.08, x: w * PITCH, y: MONTH_Y, fill: t.fg3 }));
  });

  // Legend: five little towers, from bare ground to the busiest level.
  const footerY = H - 4;
  const more = g.text('MORE', { ...SMALL, x: W, y: footerY, anchor: 'end', fill: t.fg3 });
  const moreWidth = g.width('MORE', SMALL);
  const mini = { cell: 8, fx: 2.6, fy: 3.1, pitch: 13 };
  const legendX = W - moreWidth - 10 - 5 * mini.pitch;
  const legendTowers = [0, 1, 2, 3, 4]
    .map((level) => {
      const x = legendX + level * mini.pitch;
      const y = footerY;
      const h = level * 3.5;
      const topFace = `<path fill="${palette.top[level]}" d="M${num(x)} ${num(y - h)}h${mini.cell}l${mini.fx} -${mini.fy}h-${mini.cell}z"/>`;
      if (!h) return topFace;
      return `<path fill="${palette.front[level]}" d="M${num(x)} ${num(y - h)}h${mini.cell}v${num(h)}h-${mini.cell}z"/><path fill="${palette.side[level]}" d="M${num(x + mini.cell)} ${y}l${mini.fx} -${mini.fy}v-${num(h)}l-${mini.fx} ${mini.fy}z"/>${topFace}`;
    })
    .join('');
  const legend = `<g class="fade" style="animation-delay:1.2s">${g.text('LESS', { ...SMALL, x: legendX - 8, y: footerY, anchor: 'end', fill: t.fg3 })}
${legendTowers}
${more}
${g.text(`${monthYear(first.date)} — ${monthYear(last.date)}`, { ...SMALL, x: 0, y: footerY, fill: t.fg3 })}</g>`;

  // A band of light sweeps across the roofs now and then (SMIL, so it also runs inside <img>).
  const band = '#FFFFFF';
  const sweep = (level: number) => {
    const base = palette.top[level]!;
    const lit = mix(base, band, t.name === 'dark' ? 0.5 : 0.65);
    return `<linearGradient id="g${level}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0" gradientTransform="translate(-${W} 0)">
<stop offset="0" stop-color="${base}"/><stop offset=".45" stop-color="${base}"/><stop offset=".5" stop-color="${lit}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${base}"/>
<animateTransform attributeName="gradientTransform" type="translate" values="-${W} 0;${W} 0;${W} 0" keyTimes="0;.45;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1" dur="${SWEEP.dur}s" begin="${SWEEP.begin}s" repeatCount="indefinite"/></linearGradient>`;
  };
  const levels = [0, 1, 2, 3, 4];

  const diagonals = weeks.length + 7;
  const L = NUMBER.size * LINE_EM;
  const css = `${SECTION_CSS}
.fade{animation:fade 1s ${EASE_OUT} both}
@keyframes fade{from{opacity:0}}
.od{animation:r10 1.9s ${EASE_OUT} both}
${[...rolls].map((steps) => `.r${steps}{animation-name:r${steps}}@keyframes r${steps}{from{transform:translateY(${num(steps * L)}px)}}`).join('')}
${levels.map((level) => `.t${level}{fill:url(#g${level})}`).join('')}
${levels.slice(1).map((level) => `.f${level}{fill:${palette.front[level]}}.s${level}{fill:${palette.side[level]}}`).join('')}
@media (prefers-reduced-motion:reduce){${levels.map((level) => `.t${level}{fill:${palette.top[level]}}`).join('')}}
.ground{animation:fade 1.2s ${EASE_OUT} .3s both}
${
  data
    ? `.tw{animation:tw 1.5s ${EASE_OUT} both}@keyframes tw{from{transform:translateY(${MAX_H + 12}px)}}
${Array.from({ length: diagonals }, (_, k) => `.d${k}{animation-delay:${num(0.5 + k * 0.018, 3)}s}`).join('')}
.ping{transform-box:fill-box;transform-origin:center;animation:ping 2.2s ${EASE_OUT} 2.8s infinite both}
@keyframes ping{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(2.6)}}`
    : `.ground{animation:wave 2.6s ${EASE_IN_OUT} infinite both}@keyframes wave{0%,100%{opacity:.45}50%{opacity:1}}`
}`;

  const clipTop = STAT_Y - NUMBER.size * 0.73 - 7;
  const defs = `<clipPath id="numbers"><rect x="-4" y="${num(clipTop)}" width="${W + 8}" height="${num(STAT_Y + 9 - clipTop)}"/></clipPath>
${clips}
${levels.map(sweep).join('\n')}`;

  const body = `${sectionHeader(g, t, W, 'Activity', aside)}
<g clip-path="url(#numbers)" fill="${t.fg}">${numbers}</g>
${labels}
<g class="ground">${ground}</g>
${rows.join('\n')}
${ping}
${callout}
<g class="fade" style="animation-delay:.4s">${months.join('')}</g>
${legend}`;

  const plural = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
  const desc = data
    ? `${data.total} contributions in the last 12 months, ${plural(data.activeDays)} active, current streak ${plural(data.currentStreak)}, longest streak ${plural(data.longestStreak)}. Drawn as a skyline with one tower per day.`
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
