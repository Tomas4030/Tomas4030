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

  /** The three layers of the exploded view in the hero, top to bottom. */
  layers: [
    { name: 'Client', detail: 'React · Expo' },
    { name: 'Server', detail: 'Node · NestJS' },
    { name: 'Data', detail: 'PostgreSQL' },
  ],

  /** Scrolls across the kinetic band under the hero. */
  principles: ['Simple', 'Robust', 'Secure', 'Tested', 'Performant', 'Maintainable', 'Production-ready'],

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
        ['TypeScript', siTypescript.path, 'Language'],
        ['React', siReact.path, 'UI library'],
        ['Next.js', siNextdotjs.path, 'React framework'],
        ['React Native', siReact.path, 'Native apps'],
        ['Expo', siExpo.path, 'Mobile platform'],
        ['Tailwind CSS', siTailwindcss.path, 'Styling'],
      ],
    },
    {
      title: 'Server',
      items: [
        ['Node.js', siNodedotjs.path, 'Runtime'],
        ['NestJS', siNestjs.path, 'Node framework'],
        ['PHP', siPhp.path, 'Language'],
        ['Python', siPython.path, 'Language'],
        ['FastAPI', siFastapi.path, 'Python APIs'],
        ['Django', siDjango.path, 'Web framework'],
      ],
    },
    {
      title: 'Data',
      items: [
        ['PostgreSQL', siPostgresql.path, 'Relational'],
        ['MySQL', siMysql.path, 'Relational'],
        ['MongoDB', siMongodb.path, 'Documents'],
        ['Supabase', siSupabase.path, 'Backend platform'],
      ],
    },
    {
      title: 'Tooling',
      items: [
        ['Docker', siDocker.path, 'Containers'],
        ['Git', siGit.path, 'Version control'],
        ['Vite', siVite.path, 'Build tool'],
        ['Figma', siFigma.path, 'Design'],
      ],
    },
  ],

  footer: 'Thanks for stopping by',
  colophon: 'Built with TypeScript · Rendered as SVG · Updated daily',
} as const satisfies Profile;

interface Layer {
  name: string;
  detail: string;
}

interface Profile {
  login: string;
  name: string;
  role: string;
  statement: readonly string[];
  layers: readonly [Layer, Layer, Layer];
  principles: readonly string[];
  links: readonly { id: string; label: string; href: string }[];
  terminal: {
    title: string;
    command: string;
    host: string;
    facts: readonly (readonly [string, string])[];
  };
  /** Each item: label, simple-icons path, what it is. */
  stack: readonly { title: string; items: readonly (readonly [string, string, string])[] }[];
  footer: string;
  colophon: string;
}
