import {
  siDjango,
  siDocker,
  siExpo,
  siFastapi,
  siFigma,
  siGit,
  siMongodb,
  siMysql,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siPhp,
  siPostgresql,
  siPython,
  siReact,
  siSupabase,
  siTailwindcss,
  siTypescript,
  siVite,
} from 'simple-icons';

/** Everything the cards say lives here. Edit, then run `npm run build`. */
export const profile = {
  login: 'tomas4030',
  name: 'Miguell',
  role: 'Full Stack Developer',
  statement: ['I build products end to end, from the', 'interface down to the database.'],

  /** The three layers drawn in the hero. */
  layers: ['Client', 'Server', 'Data'],

  links: [
    { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/tomas-miguell/' },
    { id: 'repositories', label: 'Repositories', href: 'https://github.com/tomas4030?tab=repositories' },
  ],

  terminal: {
    title: 'miguell@github: ~',
    command: 'neofetch',
    host: 'miguell@github',
    facts: [
      ['role', 'Full Stack Developer'],
      ['focus', 'Web · Mobile · APIs · Data'],
      ['stack', 'TypeScript · React · NestJS · PostgreSQL'],
      ['mobile', 'React Native · Expo'],
      ['infra', 'Docker · Git'],
      ['values', 'Simple, robust, production-ready'],
    ],
  },

  stack: [
    {
      title: 'Interface',
      items: [
        ['TypeScript', siTypescript.path],
        ['React', siReact.path],
        ['Next.js', siNextdotjs.path],
        ['React Native', siReact.path],
        ['Expo', siExpo.path],
        ['Tailwind CSS', siTailwindcss.path],
      ],
    },
    {
      title: 'Server',
      items: [
        ['Node.js', siNodedotjs.path],
        ['NestJS', siNestjs.path],
        ['PHP', siPhp.path],
        ['Python', siPython.path],
        ['FastAPI', siFastapi.path],
        ['Django', siDjango.path],
      ],
    },
    {
      title: 'Data',
      items: [
        ['PostgreSQL', siPostgresql.path],
        ['MySQL', siMysql.path],
        ['MongoDB', siMongodb.path],
        ['Supabase', siSupabase.path],
      ],
    },
    {
      title: 'Tooling',
      items: [
        ['Docker', siDocker.path],
        ['Git', siGit.path],
        ['Vite', siVite.path],
        ['Figma', siFigma.path],
      ],
    },
  ],

  footer: 'Thanks for stopping by',
} as const satisfies Profile;

interface Profile {
  login: string;
  name: string;
  role: string;
  statement: readonly string[];
  layers: readonly [string, string, string];
  links: readonly { id: string; label: string; href: string }[];
  terminal: {
    title: string;
    command: string;
    host: string;
    facts: readonly (readonly [string, string])[];
  };
  stack: readonly { title: string; items: readonly (readonly [string, string])[] }[];
  footer: string;
}
