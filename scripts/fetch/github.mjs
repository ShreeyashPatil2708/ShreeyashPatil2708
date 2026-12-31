// All the GitHub data the two images need, in one place.
//
// Note on the commit feed: the public events API only keeps a short window and misses
// a lot, so commits come from GraphQL instead, walking each repo's default branch.

import { USER, PINNED_PROJECTS, COMMIT_COUNT } from '../config.mjs';

const API = 'https://api.github.com/graphql';

async function graphql(query, variables, token) {
  const res = await fetch(API, {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${USER}-profile-readme`,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GitHub API returned ${res.status}`);
  const body = await res.json();
  if (body.errors) throw new Error(body.errors.map((e) => e.message).join('; '));
  return body.data;
}

const PROFILE_QUERY = `
query($login: String!) {
  user(login: $login) {
    avatarUrl(size: 64)
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC,
                 orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        name
        description
        stargazerCount
        primaryLanguage { name }
        defaultBranchRef {
          target {
            ... on Commit {
              history(first: 10) {
                nodes { messageHeadline committedDate author { user { login } } }
              }
            }
          }
        }
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;

const YEAR_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      restrictedContributionsCount
    }
  }
}`;

export async function fetchGithub(token) {
  const data = await graphql(PROFILE_QUERY, { login: USER }, token);
  const user = data.user;
  const repos = user.repositories.nodes;

  const [commits, totals, avatar] = await Promise.all([
    Promise.resolve(latestCommits(repos)),
    lifetimeTotals(token),
    fetchAvatar(user.avatarUrl),
  ]);

  const days = user.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date <= today())
    .sort((a, b) => a.date.localeCompare(b.date));

  const streaks = countStreaks(days);

  return {
    avatar,
    followers: user.followers.totalCount,
    repoCount: user.repositories.totalCount,
    commits,
    days,
    thisYear: user.contributionsCollection.contributionCalendar.totalContributions,
    ...totals,
    ...streaks,
    languages: countLanguages(repos),
    projects: pickProjects(repos),
  };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

// Newest commits authored by the user, across all their public repos.
function latestCommits(repos) {
  const all = [];
  for (const repo of repos) {
    const history = repo.defaultBranchRef?.target?.history?.nodes ?? [];
    for (const commit of history) {
      if (commit.author?.user?.login !== USER) continue;
      all.push({
        repo: repo.name,
        message: commit.messageHeadline,
        date: commit.committedDate,
      });
    }
  }
  all.sort((a, b) => b.date.localeCompare(a.date));
  return all.slice(0, COMMIT_COUNT);
}

// Contribution counts are only queryable a year at a time, so add up each year
// since the account was created.
async function lifetimeTotals(token) {
  const startYear = 2023;
  const endYear = new Date().getUTCFullYear();
  const years = [];
  for (let y = startYear; y <= endYear; y++) years.push(y);

  const results = await Promise.all(
    years.map((y) =>
      graphql(YEAR_QUERY, {
        login: USER,
        from: `${y}-01-01T00:00:00Z`,
        to: `${y}-12-31T23:59:59Z`,
      }, token)
    )
  );

  let commitCount = 0;
  let pullRequestCount = 0;
  let privateCount = 0;
  for (const r of results) {
    const c = r.user.contributionsCollection;
    commitCount += c.totalCommitContributions;
    pullRequestCount += c.totalPullRequestContributions;
    // Work in private repos, counted but never named. This stays zero unless
    // "Include private contributions on my profile" is turned on in GitHub settings.
    privateCount += c.restrictedContributionsCount;
  }
  return { commitCount: commitCount + privateCount, pullRequestCount, privateCount };
}

function countStreaks(days) {
  let best = 0;
  let running = 0;
  for (const day of days) {
    if (day.contributionCount > 0) {
      running++;
      if (running > best) best = running;
    } else {
      running = 0;
    }
  }
  // The current streak is the run ending at the most recent day. An empty day today
  // doesn't break it yet, since the day isn't over.
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }
  return { bestStreak: best, currentStreak: current };
}

// One book per language, sized by how much it is used.
function countLanguages(repos) {
  const counts = new Map();
  for (const repo of repos) {
    const name = repo.primaryLanguage?.name;
    if (!name) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function pickProjects(repos) {
  const byName = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  return PINNED_PROJECTS.map((name) => byName.get(name.toLowerCase()))
    .filter(Boolean)
    .map((repo) => ({
      name: repo.name,
      description: repo.description ?? '',
      stars: repo.stargazerCount,
      language: repo.primaryLanguage?.name ?? null,
    }));
}

// Embedded as a data URI, because an SVG shown through <img> cannot load remote images.
async function fetchAvatar(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const type = res.headers.get('content-type') ?? 'image/png';
    return `data:${type};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}
