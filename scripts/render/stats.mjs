// The stats card: about, four numbers, projects, contribution heatmap.

import { PROFILE, COLORS, languageColor } from '../config.mjs';
import { svg, rect, group, esc, tag } from '../lib/svg.mjs';
import { glyphDefs, text, textWidth } from '../lib/font.mjs';

const W = 1000;
const H = 736;
const PAD = 24;

// GitHub's dark-theme contribution colours. The empty one is lifted slightly from
// GitHub's #161b22 so the grid is still visible against the panel behind it.
const HEAT = ['#21262d', '#0e4429', '#006d32', '#26a641', '#39d353'];

// GitHub works out the quartiles itself, so the squares bucket exactly like the
// contribution graph on the profile page rather than by some threshold of our own.
const LEVELS = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

export function renderStats(data) {
  const body = [
    `<defs>${glyphDefs()}</defs>`,
    rect(0, 0, W, H, { fill: COLORS.bg, rx: 10 }),
    about(data, PAD, PAD),
    tiles(data, PAD, 178),
    projects(data, PAD, 272),
    activity(data, PAD, 516),
  ].join('');

  return svg(W, H, body);
}

function panel(x, y, w, h) {
  return rect(x, y, w, h, {
    fill: COLORS.panel,
    stroke: COLORS.panelEdge,
    strokeWidth: 1,
    rx: 8,
  });
}

function heading(label, x, y) {
  return [
    text('>', x, y, { scale: 2, fill: COLORS.accent }),
    text(label, x + 18, y, { scale: 2, fill: COLORS.accent }),
  ].join('');
}

// Plain text, for anything too long to read as pixel font.
function prose(str, x, y, { size = 13, fill = COLORS.dim, weight = 'normal' } = {}) {
  return tag('text', { x, y, fill, fontSize: size, fontWeight: weight }, esc(str));
}

function wrap(str, maxChars) {
  const words = str.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (line && (line + ' ' + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? line + ' ' + word : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Like wrap, but caps the number of lines and marks the cut with an ellipsis
// instead of just stopping mid-sentence.
function clamp(str, maxChars, maxLines) {
  const lines = wrap(str, maxChars);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = kept[maxLines - 1].replace(/[\s,.;:]+$/, '') + '...';
  return kept;
}

function about(data, x, y) {
  const w = W - PAD * 2;
  const h = 134;
  const parts = [panel(x, y, w, h), heading('ABOUT', x + 16, y + 16)];

  parts.push(text(PROFILE.name.toUpperCase(), x + 16, y + 40, { scale: 4, fill: COLORS.text }));

  wrap(PROFILE.tagline, 100).forEach((line, i) => {
    parts.push(prose(line, x + 16, y + 86 + i * 17, { size: 13 }));
  });

  const meta = `${PROFILE.location} · ${data.repoCount} repositories · ${plural(data.followers, 'follower')}`;
  parts.push(text(meta, x + 16, y + h - 22, { scale: 1.4, fill: COLORS.dim }));

  if (data.avatar) {
    const size = 72;
    const ax = x + w - size - 20;
    const ay = y + 28;
    parts.push(rect(ax - 3, ay - 3, size + 6, size + 6, { fill: 'none', stroke: COLORS.text, strokeWidth: 2 }));
    parts.push(tag('image', {
      'xlink:href': data.avatar,
      x: ax, y: ay, width: size, height: size,
      imageRendering: 'pixelated',
      preserveAspectRatio: 'xMidYMid slice',
    }));
  }

  return group({}, parts);
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function tiles(data, x, y) {
  const w = W - PAD * 2;
  const h = 76;
  const items = [
    [data.commitCount, 'COMMITS'],
    [data.pullRequestCount, 'PULL REQS'],
    [data.repoCount, 'REPOS'],
    [data.bestStreak, 'BEST STREAK'],
  ];

  const parts = [panel(x, y, w, h)];
  const cell = w / items.length;

  items.forEach(([value, label], i) => {
    const cx = x + cell * i + cell / 2;
    const num = String(value);
    parts.push(text(num, cx - textWidth(num, 5) / 2, y + 16, { scale: 5, fill: COLORS.text }));
    parts.push(text(label, cx - textWidth(label, 1.4) / 2, y + 56, { scale: 1.4, fill: COLORS.dim }));
    if (i > 0) {
      parts.push(rect(x + cell * i, y + 16, 1, h - 32, { fill: COLORS.panelEdge }));
    }
  });

  return group({}, parts);
}

function projects(data, x, y) {
  const parts = [heading('PROJECTS', x, y)];
  const gap = 14;
  const cardW = (W - PAD * 2 - gap) / 2;
  const cardH = 96;

  data.projects.forEach((project, i) => {
    const cx = x + (i % 2) * (cardW + gap);
    const cy = y + 22 + Math.floor(i / 2) * (cardH + gap);
    parts.push(panel(cx, cy, cardW, cardH));
    parts.push(text(project.name, cx + 14, cy + 14, { scale: 2, fill: COLORS.text }));

    clamp(project.description, 58, 2).forEach((line, li) => {
      parts.push(prose(line, cx + 14, cy + 44 + li * 15, { size: 12 }));
    });

    const footY = cy + cardH - 18;
    if (project.language) {
      parts.push(tag('circle', { cx: cx + 18, cy: footY + 4, r: 4, fill: languageColor(project.language) }));
      parts.push(text(project.language, cx + 28, footY, { scale: 1.2, fill: COLORS.dim }));
    }
    // Only worth showing when there is something to show.
    if (project.stars > 0) {
      const stars = `* ${project.stars}`;
      parts.push(text(stars, cx + cardW - textWidth(stars, 1.2) - 14, footY, { scale: 1.2, fill: COLORS.dim }));
    }
  });

  return group({}, parts);
}

function activity(data, x, y) {
  const w = W - PAD * 2;
  const h = 196;
  const parts = [panel(x, y, w, h), heading('ACTIVITY', x + 16, y + 16)];

  const cell = 11;
  const gap = 3;
  const gx = x + 20;
  const gy = y + 52;

  const first = new Date(data.days[0].date + 'T00:00:00Z');
  // Align to the Sunday on or before the first day, so rows line up with weekdays.
  const origin = new Date(first);
  origin.setUTCDate(origin.getUTCDate() - origin.getUTCDay());

  for (const day of data.days) {
    const date = new Date(day.date + 'T00:00:00Z');
    const offset = Math.floor((date - origin) / 86400000);
    const col = Math.floor(offset / 7);
    const row = offset % 7;
    parts.push(rect(gx + col * (cell + gap), gy + row * (cell + gap), cell, cell, {
      fill: HEAT[LEVELS[day.contributionLevel] ?? 0],
      rx: 2,
    }));
  }

  const weeks = Math.ceil((new Date(data.days.at(-1).date + 'T00:00:00Z') - origin) / 86400000 / 7) + 1;
  const statsX = gx + weeks * (cell + gap) + 28;

  [
    ['CURRENT STREAK', `${plural(data.currentStreak, 'day')}`],
    ['BEST STREAK', `${plural(data.bestStreak, 'day')}`],
    ['THIS YEAR', String(data.thisYear)],
  ].forEach(([label, value], i) => {
    const sy = gy + i * 46;
    parts.push(text(label, statsX, sy, { scale: 1.3, fill: COLORS.dim }));
    parts.push(text(value, statsX, sy + 14, { scale: 2.6, fill: COLORS.text }));
  });

  parts.push(text('less', gx, gy + 7 * (cell + gap) + 10, { scale: 1.2, fill: COLORS.dim }));
  for (let i = 0; i < HEAT.length; i++) {
    parts.push(rect(gx + 34 + i * (cell + gap), gy + 7 * (cell + gap) + 8, cell, cell, { fill: HEAT[i], rx: 2 }));
  }
  parts.push(text('more', gx + 34 + HEAT.length * (cell + gap) + 4, gy + 7 * (cell + gap) + 10, { scale: 1.2, fill: COLORS.dim }));

  return group({}, parts);
}
