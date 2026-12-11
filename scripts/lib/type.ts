import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import opentype, { type Font, type Glyph } from 'opentype.js';
import { num } from './svg.ts';

/**
 * Text is converted to outlines at build time. SVGs rendered through <img> (as GitHub does)
 * cannot load web fonts, so outlines are the only way to get identical type on every OS.
 */
const FONTS = {
  sans400: ['@fontsource/geist-sans', 'geist-sans-latin-400-normal.woff'],
  sans500: ['@fontsource/geist-sans', 'geist-sans-latin-500-normal.woff'],
  sans600: ['@fontsource/geist-sans', 'geist-sans-latin-600-normal.woff'],
  mono400: ['@fontsource/geist-mono', 'geist-mono-latin-400-normal.woff'],
  mono500: ['@fontsource/geist-mono', 'geist-mono-latin-500-normal.woff'],
} as const;

export type FontName = keyof typeof FONTS;

/** Glyphs missing from a font (Geist Mono has no arrows) are borrowed from its fallback. */
const FALLBACK: Partial<Record<FontName, FontName>> = { mono400: 'sans400', mono500: 'sans500' };
const ID_PREFIX: Record<FontName, string> = { sans400: 'a', sans500: 'b', sans600: 'c', mono400: 'm', mono500: 'n' };
const MONOSPACED = new Set<FontName>(['mono400', 'mono500']);

const require = createRequire(import.meta.url);
const cache = new Map<FontName, Font>();

export function loadFont(name: FontName): Font {
  const cached = cache.get(name);
  if (cached) return cached;
  const [pkg, file] = FONTS[name];
  const dir = dirname(require.resolve(`${pkg}/LICENSE`));
  const data = readFileSync(join(dir, 'files', file));
  const font = opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
  cache.set(name, font);
  return font;
}

export interface Run {
  font: FontName;
  /** Font size in px. */
  size: number;
  /** Extra space between glyphs, in em. */
  tracking?: number;
}

/**
 * Outlines are drawn in font units under translate(x baseline) scale(size / unitsPerEm), and a
 * userSpaceOnUse gradient resolves in the user space of the outline it fills. This maps a card y
 * into that space, so a vertical gradient across text can be written in card coordinates.
 * (x cannot be mapped the same way: each glyph's <use> shifts its own x.)
 */
export function glyphY(run: Run, baseline: number, y: number): number {
  return ((y - baseline) * loadFont(run.font).unitsPerEm) / run.size;
}

export interface TextOptions extends Run {
  x: number;
  /** Baseline. */
  y: number;
  anchor?: 'start' | 'middle' | 'end';
  /** Shift left by the first glyph's side bearing so large type aligns optically. */
  optical?: boolean;
  fill?: string;
  /** Wraps each rendered glyph, e.g. to stagger an animation per letter. */
  wrap?: (use: string, index: number, char: string) => string;
}

interface Placed {
  char: string;
  id: string | null;
  /** Position in font units. */
  x: number;
}

interface Layout {
  glyphs: Placed[];
  /** Advance width in px. */
  width: number;
  scale: number;
  /** Left side bearing of the first glyph in px. */
  bearing: number;
}

/** Typesets text into reusable glyph outlines (<path> in <defs>, <use> per glyph). */
export class Glyphs {
  readonly #paths = new Map<string, string>();

  layout(text: string, run: Run): Layout {
    const font = loadFont(run.font);
    const upm = font.unitsPerEm;
    const scale = run.size / upm;
    const tracking = (run.tracking ?? 0) * upm;
    const mono = MONOSPACED.has(run.font);
    const cell = mono ? (font.charToGlyph('0').advanceWidth ?? upm * 0.6) : 0;
    const chars = [...text];
    const glyphs: Placed[] = [];
    let x = 0;
    let previous: Glyph | null = null;
    let bearing = 0;

    chars.forEach((char, index) => {
      const { glyph, source } = this.#resolve(char, run.font);
      const own = source === run.font;
      const advance = mono ? cell : (glyph.advanceWidth ?? 0) * (upm / loadFont(source).unitsPerEm);
      if (previous && own && !mono) x += font.getKerningValue(previous, glyph);
      let gx = x;
      if (!own && mono) {
        // Centre a borrowed glyph inside the monospaced cell.
        gx += (cell - (glyph.advanceWidth ?? 0) * (upm / loadFont(source).unitsPerEm)) / 2;
      }
      if (index === 0) bearing = glyph.getBoundingBox().x1 * (upm / loadFont(source).unitsPerEm) * scale;
      glyphs.push({ char, id: this.#register(glyph, source, upm), x: gx });
      x += advance + (index < chars.length - 1 ? tracking : 0);
      previous = own ? glyph : null;
    });

    return { glyphs, width: x * scale, scale, bearing };
  }

  width(text: string, run: Run): number {
    return this.layout(text, run).width;
  }

  text(text: string, options: TextOptions): string {
    const { glyphs, width, scale, bearing } = this.layout(text, options);
    let x = options.x;
    if (options.anchor === 'middle') x -= width / 2;
    else if (options.anchor === 'end') x -= width;
    else if (options.optical) x -= bearing;

    let visible = 0;
    const uses = glyphs
      .filter((glyph) => glyph.id !== null)
      .map((glyph) => {
        const use = `<use href="#${glyph.id}" x="${num(glyph.x, 1)}"/>`;
        return options.wrap ? options.wrap(use, visible++, glyph.char) : use;
      })
      .join('');
    const fill = options.fill ? ` fill="${options.fill}"` : '';
    return `<g transform="translate(${num(x)} ${num(options.y)}) scale(${num(scale, 5)})"${fill}>${uses}</g>`;
  }

  defs(): string {
    return [...this.#paths].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
  }

  #resolve(char: string, name: FontName): { glyph: Glyph; source: FontName } {
    const glyph = loadFont(name).charToGlyph(char);
    if (glyph.index !== 0) return { glyph, source: name };
    const fallback = FALLBACK[name];
    if (fallback) return this.#resolve(char, fallback);
    throw new Error(`Glyph for "${char}" (U+${char.codePointAt(0)?.toString(16)}) is missing in ${name}`);
  }

  #register(glyph: Glyph, source: FontName, upm: number): string | null {
    const id = `${ID_PREFIX[source]}${glyph.index}`;
    if (this.#paths.has(id)) return id;
    const d = glyph.getPath(0, 0, upm).toPathData(0);
    if (!d) return null;
    this.#paths.set(id, d);
    return id;
  }
}
