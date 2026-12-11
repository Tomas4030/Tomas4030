export interface Day {
  /** YYYY-MM-DD */
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  /** 0 = Sunday */
  weekday: number;
}

export interface Activity {
  weeks: Day[][];
  total: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
}

const LEVELS: Record<string, Day['level']> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const QUERY = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel weekday } }
      }
    }
  }
}`;

interface CalendarResponse {
  data?: {
    user: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number;
          weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: string; weekday: number }[] }[];
        };
      };
    } | null;
  };
  errors?: { message: string }[];
}

/** Contribution calendar of the last year (same data as the profile graph). */
export async function fetchActivity(login: string, token: string): Promise<Activity> {
  const json = await requestWithRetry(login, token);
  if (json.errors?.length) throw new Error(`GitHub GraphQL: ${json.errors.map((e) => e.message).join('; ')}`);
  const calendar = json.data?.user?.contributionsCollection.contributionCalendar;
  if (!calendar) throw new Error(`No contribution calendar returned for "${login}"`);

  const weeks = calendar.weeks.map((week) =>
    week.contributionDays.map((day) => {
      const level = LEVELS[day.contributionLevel];
      if (level === undefined) throw new Error(`Unknown contribution level "${day.contributionLevel}"`);
      return { date: day.date, count: day.contributionCount, level, weekday: day.weekday };
    }),
  );
  return summarize(weeks, calendar.totalContributions);
}

async function requestWithRetry(login: string, token: string, attempts = 3): Promise<CalendarResponse> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: {
          Authorization: `bearer ${token}`,
          'Content-Type': 'application/json',
          'User-Agent': 'profile-readme-assets',
        },
        body: JSON.stringify({ query: QUERY, variables: { login } }),
        signal: AbortSignal.timeout(20_000),
      });
      // Client errors (bad token, unknown user) will not fix themselves: fail fast.
      if (response.status >= 400 && response.status < 500) {
        throw Object.assign(new Error(`GitHub GraphQL ${response.status}: ${await response.text()}`), { fatal: true });
      }
      if (!response.ok) throw new Error(`GitHub GraphQL ${response.status}`);
      return (await response.json()) as CalendarResponse;
    } catch (error) {
      if (attempt >= attempts || (error as { fatal?: boolean }).fatal) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2_000 * attempt));
    }
  }
}

export function summarize(weeks: Day[][], total: number): Activity {
  const days = weeks.flat();
  let longestStreak = 0;
  let run = 0;
  for (const day of days) {
    run = day.count > 0 ? run + 1 : 0;
    longestStreak = Math.max(longestStreak, run);
  }
  // Today does not break the streak until it is over.
  let index = days.length - 1;
  if (days[index]?.count === 0) index--;
  let currentStreak = 0;
  while (index >= 0 && (days[index]?.count ?? 0) > 0) {
    currentStreak++;
    index--;
  }
  return {
    weeks,
    total,
    activeDays: days.filter((day) => day.count > 0).length,
    currentStreak,
    longestStreak,
  };
}

/** Empty calendar covering the 53 weeks up to `today` (UTC), used before real data exists. */
export function emptyWeeks(today: Date): Day[][] {
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - end.getUTCDay() - 52 * 7);
  const weeks: Day[][] = [];
  for (const day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
    if (day.getUTCDay() === 0) weeks.push([]);
    weeks.at(-1)!.push({ date: day.toISOString().slice(0, 10), count: 0, level: 0, weekday: day.getUTCDay() });
  }
  return weeks;
}

/** Deterministic sample data for local previews only (never written to assets/). */
export function sampleActivity(today: Date): Activity {
  let seed = 4030;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const weeks = emptyWeeks(today).map((week) =>
    week.map((day): Day => {
      const weekend = day.weekday === 0 || day.weekday === 6;
      const active = random() < (weekend ? 0.12 : 0.3);
      const count = active ? 1 + Math.floor(random() ** 2.2 * (weekend ? 8 : 22)) : 0;
      const level = count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4;
      return { ...day, count, level };
    }),
  );
  return summarize(weeks, weeks.flat().reduce((sum, day) => sum + day.count, 0));
}
