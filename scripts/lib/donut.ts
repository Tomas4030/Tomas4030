/**
 * Frames of a spinning ASCII torus, after Andy Sloane's donut.c. Rendered at build time so the SVG
 * only has to flip between precomputed frames.
 */
export interface DonutOptions {
  cols: number;
  rows: number;
  frames: number;
  /** Cell width divided by line height, to keep the torus round. */
  aspect: number;
}

const SHADES = '.,-~:;=!*#$@';
const R1 = 1; // tube radius
const R2 = 2; // distance from the centre of the torus to the centre of the tube
const K2 = 5; // distance from the viewer

export function donutFrames({ cols, rows, frames, aspect }: DonutOptions): string[][] {
  const k1 = (cols * K2 * 3) / (8 * (R1 + R2));
  const result: string[][] = [];

  for (let frame = 0; frame < frames; frame++) {
    // Both rotations complete one full turn per loop, so the last frame flows into the first.
    const a = (2 * Math.PI * frame) / frames;
    const b = (2 * Math.PI * frame) / frames;
    const [cosA, sinA, cosB, sinB] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    const screen = Array.from({ length: rows }, () => Array<string>(cols).fill(' '));
    const depth = Array.from({ length: rows }, () => Array<number>(cols).fill(0));

    for (let theta = 0; theta < 2 * Math.PI; theta += 0.07) {
      const [cosT, sinT] = [Math.cos(theta), Math.sin(theta)];
      const circleX = R2 + R1 * cosT;
      const circleY = R1 * sinT;
      for (let phi = 0; phi < 2 * Math.PI; phi += 0.02) {
        const [cosP, sinP] = [Math.cos(phi), Math.sin(phi)];
        const x = circleX * (cosB * cosP + sinA * sinB * sinP) - circleY * cosA * sinB;
        const y = circleX * (sinB * cosP - sinA * cosB * sinP) + circleY * cosA * cosB;
        const ooz = 1 / (K2 + cosA * circleX * sinP + circleY * sinA);
        const column = Math.floor(cols / 2 + k1 * ooz * x);
        const row = Math.floor(rows / 2 - k1 * aspect * ooz * y);
        const luminance =
          cosP * cosT * sinB - cosA * cosT * sinP - sinA * sinT + cosB * (cosA * sinT - cosT * sinA * sinP);
        if (luminance <= 0 || column < 0 || column >= cols || row < 0 || row >= rows) continue;
        if (ooz <= depth[row]![column]!) continue;
        depth[row]![column] = ooz;
        screen[row]![column] = SHADES[Math.min(SHADES.length - 1, Math.floor(luminance * 8))]!;
      }
    }
    result.push(screen.map((cells) => cells.join('')));
  }
  return result;
}
