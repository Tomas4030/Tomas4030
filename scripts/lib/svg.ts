export interface Theme {
  name: 'dark' | 'light';
  /** Primary ink. */
  fg: string;
  /** Secondary text. */
  fg2: string;
  /** Labels and tertiary text. */
  fg3: string;
  /** Hairlines and dividers. */
  line: string;
  /** Outlines that must stay visible on the page background. */
  edge: string;
  /** Solid surfaces (terminal window, slabs). */
  surface: string;
  /** Slab faces: top, left and right. */
  slab: string;
  sideA: string;
  sideB: string;
}

export const THEMES: readonly Theme[] = [
  {
    name: 'dark',
    fg: '#FFFFFF',
    fg2: '#A3A3A3',
    fg3: '#6E6E6E',
    line: '#262626',
    edge: '#3D3D3D',
    surface: '#0A0A0A',
    slab: '#141414',
    sideA: '#1B1B1B',
    sideB: '#262626',
  },
  {
    name: 'light',
    fg: '#000000',
    fg2: '#525252',
    fg3: '#8A8A8A',
    line: '#E6E6E6',
    edge: '#C9C9C9',
    surface: '#FCFCFC',
    slab: '#FFFFFF',
    sideA: '#F0F0F0',
    sideB: '#E3E3E3',
  },
];

export const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';
export const EASE_IN_OUT = 'cubic-bezier(.65,0,.35,1)';

/** Rounds to a compact decimal string. */
export function num(value: number, digits = 2): string {
  return String(Number(value.toFixed(digits)));
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

// Animations always end on the resting state, so disabling them leaves a complete, static card.
const BASE_CSS = '@media (prefers-reduced-motion:reduce){*{animation:none!important}.rm-hide{display:none}}';

export interface SvgDocument {
  width: number;
  height: number;
  title: string;
  desc: string;
  css: string;
  /** Glyph outlines are collected last, after every text in `body` has been typeset. */
  glyphs: { defs(): string };
  defs?: string;
  body: string;
}

export function svgDocument(doc: SvgDocument): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.width}" height="${doc.height}" viewBox="0 0 ${doc.width} ${doc.height}" fill="none" role="img" aria-labelledby="title desc">`,
    `<title id="title">${escapeXml(doc.title)}</title>`,
    `<desc id="desc">${escapeXml(doc.desc)}</desc>`,
    `<style>${minifyCss(doc.css + BASE_CSS)}</style>`,
    `<defs>${doc.glyphs.defs()}${doc.defs ?? ''}</defs>`,
    doc.body,
    '</svg>',
  ]
    .filter(Boolean)
    .join('\n')
    .concat('\n');
}

/**
 * Builds keyframes for a looping timeline: every element shares the same period and is
 * revealed (or hidden) at a given second, so the whole sequence restarts in sync.
 */
export class Timeline {
  readonly #rules = new Map<string, string>();
  readonly period: number;

  constructor(period: number) {
    this.period = period;
  }

  pct(seconds: number): string {
    return `${num((seconds / this.period) * 100, 3)}%`;
  }

  /** Class that keeps an element hidden until `at` seconds into every loop. */
  show(at: number, fade = 0): string {
    const name = `s${Math.round(at * 1000)}${fade ? `f${Math.round(fade * 1000)}` : ''}`;
    if (!this.#rules.has(name)) {
      const end = at + Math.max(fade, 0.001);
      this.#rules.set(
        name,
        `@keyframes ${name}{0%,${this.pct(at)}{opacity:0}${this.pct(end)},100%{opacity:1}}` +
          `.${name}{animation:${name} ${this.period}s linear infinite both}`,
      );
    }
    return name;
  }

  /** Class that shows an element only between `from` and `to` seconds of every loop. */
  between(from: number, to: number): string {
    const name = `w${Math.round(from * 1000)}_${Math.round(to * 1000)}`;
    if (!this.#rules.has(name)) {
      this.#rules.set(
        name,
        `@keyframes ${name}{0%,${this.pct(from)}{opacity:0}${this.pct(from + 0.001)},${this.pct(to)}{opacity:1}` +
          `${this.pct(to + 0.001)},100%{opacity:0}}.${name}{animation:${name} ${this.period}s linear infinite both}`,
      );
    }
    return name;
  }

  /** Raw rule registration for one-off keyframes that follow the same period. */
  add(name: string, rule: string): string {
    if (!this.#rules.has(name)) this.#rules.set(name, rule);
    return name;
  }

  css(): string {
    return [...this.#rules.values()].join('');
  }
}
