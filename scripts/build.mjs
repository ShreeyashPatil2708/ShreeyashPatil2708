// Fetches the live data, writes both images, and bumps the cache-busting version
// in the README. Run with: GH_TOKEN=... node scripts/build.mjs

import { writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { fetchWeather } from './fetch/weather.mjs';
import { fetchGithub } from './fetch/github.mjs';
import { renderRoom } from './render/room.mjs';
import { renderStats } from './render/stats.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function main() {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (!token) throw new Error('Set GH_TOKEN (try: export GH_TOKEN=$(gh auth token))');

  await refuseConflictMarkers();

  const [weather, data] = await Promise.all([fetchWeather(), fetchGithub(token)]);

  // Seeding from the clock varies the stars and clouds a little on each run.
  const seed = Math.floor(Date.now() / 1000);

  const roomChanged = await writeIfChanged('assets/room.svg', renderRoom(data, weather, seed));
  const statsChanged = await writeIfChanged('assets/stats.svg', renderStats(data));

  // Only bump the version when a picture actually changed, so a re-run that produces
  // the same images leaves the repository alone.
  if (roomChanged || statsChanged) await bumpReadmeVersion(seed);

  console.log(`${weather.tempC}C ${weather.label} in ${weather.localTime.slice(11, 16)}, ` +
    `${data.commits.length} commits on screen, ${data.languages.length} books on the shelf`);
}

// A half-finished merge leaves <<<<<<< markers in the README. Bumping the version
// inside one would quietly publish the conflict, so stop instead.
async function refuseConflictMarkers() {
  const path = join(root, 'README.md');
  const readme = await readFile(path, 'utf8');
  if (/^<{7} |^={7}$|^>{7} /m.test(readme)) {
    throw new Error('README.md still has merge conflict markers in it. Fix those first.');
  }
}

async function writeIfChanged(relativePath, contents) {
  const path = join(root, relativePath);
  const existing = await readFile(path, 'utf8').catch(() => null);
  if (existing === contents) return false;
  await writeFile(path, contents);
  return true;
}

// GitHub serves README images through a cache that keys on the URL, so the URL has to
// change or the old picture keeps showing.
async function bumpReadmeVersion(version) {
  const path = join(root, 'README.md');
  const readme = await readFile(path, 'utf8');
  const updated = readme.replace(
    /(assets\/(?:room|stats)\.svg)(\?v=\d+)?/g,
    (_, file) => `${file}?v=${version}`
  );
  if (updated !== readme) await writeFile(path, updated);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
