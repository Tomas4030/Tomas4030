import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { activity } from './cards/activity.ts';
import { footer } from './cards/footer.ts';
import { hero } from './cards/hero.ts';
import { linkPill } from './cards/links.ts';
import { marquee } from './cards/marquee.ts';
import { stack } from './cards/stack.ts';
import { terminal } from './cards/terminal.ts';
import { profile } from './config.ts';
import { emptyWeeks, fetchActivity, sampleActivity, type Activity } from './lib/github.ts';
import { THEMES } from './lib/svg.ts';

// npm run build            -> assets/ (activity from GitHub when GITHUB_TOKEN is set)
// npm run build -- --preview -> .preview/ with sample activity, for local design work
const preview = process.argv.includes('--preview');
const outDir = new URL(preview ? '../.preview/' : '../assets/', import.meta.url);
const now = new Date();
mkdirSync(outDir, { recursive: true });

function write(file: string, svg: string): void {
  writeFileSync(new URL(file, outDir), svg);
  console.log(`  ${file.padEnd(30)} ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
}

async function loadActivity(): Promise<Activity | null | 'keep'> {
  if (preview) return sampleActivity(now);
  const token = process.env.GITHUB_TOKEN;
  if (token) return fetchActivity(profile.login, token);
  // Without a token never overwrite real data with the placeholder.
  return existsSync(new URL('activity-dark.svg', outDir)) ? 'keep' : null;
}

const data = await loadActivity();

for (const theme of THEMES) {
  write(`hero-${theme.name}.svg`, hero(theme));
  profile.links.forEach((link, index) => write(`link-${link.id}-${theme.name}.svg`, linkPill(theme, link.label, index).svg));
  write(`marquee-${theme.name}.svg`, marquee(theme));
  write(`terminal-${theme.name}.svg`, terminal(theme));
  write(`stack-${theme.name}.svg`, stack(theme));
  if (data !== 'keep') write(`activity-${theme.name}.svg`, activity(theme, data, now, emptyWeeks(now)));
  write(`footer-${theme.name}.svg`, footer(theme, now));
}

if (data === 'keep') console.log('  activity: no GITHUB_TOKEN, kept the existing cards');
else if (!data) console.log('  activity: no GITHUB_TOKEN, wrote the "syncing" placeholder');
