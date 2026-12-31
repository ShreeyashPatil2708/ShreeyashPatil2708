// The cat.
//
// Each pose is drawn on a small pixel grid. A routine is a list of things she does in
// order; the whole list loops forever. Only one pose is visible at a time, switched with
// SMIL, and she slides along the floor during the walking steps.

import { tag, round } from './svg.mjs';
import { pick } from './rng.mjs';

const PIXEL = 4; // how big one grid square is, in SVG units

// Oreo, in side profile facing right, on an 18x14 grid.
// . empty   B white fur   D black patch   E eye   N nose
const POSES = {
  // Upright, front legs straight down, tail curled round the base.
  sit: [
    '...........D..B...',
    '..........DD..BB..',
    '.........DDDBBBBB.',
    '.........DDBBBBBBB',
    '.........BBEBBBBNB',
    '.........BBBBBBBB.',
    '........BBBBBBBB..',
    '.......BBBBBBBB...',
    '......BBBDDDBBB...',
    '.....BBBDDDDBBB...',
    '....DBBBDDDDBBB...',
    '...DDBBBDDDBBBB...',
    '...DDBBBBBBBBB....',
    '.....BBB..BBBB....',
  ],
  sitTailUp: [
    '...D.......D..B...',
    '...DD.....DD..BB..',
    '...DD....DDDBBBBB.',
    '...DD....DDBBBBBBB',
    '...DD....BBEBBBBNB',
    '...DD....BBBBBBBB.',
    '...DD...BBBBBBBB..',
    '...DD..BBBBBBBB...',
    '...DDBBBBDDDBBB...',
    '....BBBBDDDDBBB...',
    '.....BBBDDDDBBB...',
    '.....BBBBDDDBBBB..',
    '.....BBBBBBBBBB...',
    '.....BBB..BBBB....',
  ],
  // Head dipped to wash a front paw.
  groom: [
    '..................',
    '...........D..B...',
    '..........DD..BB..',
    '.........DDDBBBBB.',
    '........BDDBBBBBB.',
    '........BBBEBBBNB.',
    '........BBBBBBBB..',
    '.......BBBBBBBB...',
    '......BBBDDDBBB...',
    '.....BBBDDDDBBB...',
    '....DBBBDDDDBBB...',
    '...DDBBBDDDBBBB...',
    '...DDBBBBBBBBB....',
    '.....BBB..BBBB....',
  ],
  // Folded up like a loaf, paws tucked under, head still up.
  loaf: [
    '..................',
    '..................',
    '...........D..B...',
    '..........DD..BB..',
    '.........DDDBBBBB.',
    '.........DDBBBBBBB',
    '.........BBEBBBBNB',
    '......BBBBBBBBBBB.',
    '....BBBBDDDBBBBBB.',
    '..BBBBBDDDDDBBBBB.',
    '.DBBBBBDDDDBBBBBB.',
    '.DDBBBBBBBBBBBBBB.',
    '..DBBBBBBBBBBBBB..',
    '..................',
  ],
  // Curled up asleep: head tucked left, eye closed, tail wrapped round the front.
  sleep: [
    '..................',
    '..................',
    '..................',
    '...D.....B........',
    '...DD...BB........',
    '..BDDBBBBBBB......',
    '.BBBBBBBBBBBBBB...',
    '.BDDBBBDDDDBBBBB..',
    '.BBBBBDDDDDDBBBBB.',
    '.BBBBBBDDDDBBBBBB.',
    '..BBBBBBBBBBBBBBB.',
    '...DDDBBBBBBBBBB..',
    '.....DDD..........',
    '..................',
  ],
  walkA: [
    '..................',
    '..................',
    '...........D..B...',
    '..........DD..BB..',
    '.........DDDBBBBB.',
    '.........DDBBBBBBB',
    '.........BBEBBBBNB',
    '...D...BBBBBBBBBB.',
    '...DDBBBBDDDBBBBB.',
    '....DBBBDDDDDBBBB.',
    '.....BBBDDDDBBBBB.',
    '.....BBBBBBBBBBBB.',
    '.....BB.BB.BB.BB..',
    '.....B..B...B..B..',
  ],
  walkB: [
    '..................',
    '..................',
    '...........D..B...',
    '..........DD..BB..',
    '.........DDDBBBBB.',
    '.........DDBBBBBBB',
    '.........BBEBBBBNB',
    '.D.....BBBBBBBBBB.',
    '.DDDBBBBBDDDBBBBB.',
    '..DDBBBBDDDDDBBBB.',
    '.....BBBDDDDBBBBB.',
    '.....BBBBBBBBBBBB.',
    '......BB...BB.....',
    '......BB...BB.....',
  ],
};






const INK = {
  B: '#f2f2f0',  // Oreo is mostly white
  D: '#26262a',  // with black patches
  E: '#1a1a1e',
  N: '#e58a9a',
};


function sprite(name, facing) {
  const rows = POSES[name];
  const cells = [];
  rows.forEach((row, y) => {
    // Facing left is just the same grid read backwards.
    const cols = facing === 'left' ? [...row].reverse() : [...row];
    // Merge runs of the same colour into one rect, so a pose is a handful of
    // rectangles rather than a hundred single pixels.
    let x = 0;
    while (x < cols.length) {
      const fill = INK[cols[x]];
      if (!fill) { x++; continue; }
      let end = x;
      while (end + 1 < cols.length && INK[cols[end + 1]] === fill) end++;
      const width = (end - x + 1) * PIXEL;
      cells.push(`<rect x="${x * PIXEL}" y="${y * PIXEL}" width="${width}" height="${PIXEL}" fill="${fill}"/>`);
      x = end + 1;
    }
  });
  return cells.join('');
}

// A "Zzz" that drifts up while she sleeps.
function zzz() {
  return [0, 1, 2].map((i) =>
    tag('text', {
      x: 30 + i * 5, y: -4 - i * 5, fill: '#cfd8e3', fontSize: 9 - i, opacity: 0,
    }, 'z',
      `<animate attributeName="opacity" values="0;0.9;0" dur="3s" begin="${i * 0.6}s" repeatCount="indefinite"/>` +
      `<animate attributeName="y" values="${-4 - i * 5};${-16 - i * 5}" dur="3s" begin="${i * 0.6}s" repeatCount="indefinite"/>`)
  ).join('');
}

// Builds the whole routine: which pose shows when, and where she is on the floor.
export function cat({ y, floorFrom, floorTo, rng }) {
  const steps = buildRoutine(rng, floorFrom, floorTo);
  const total = round(steps.reduce((sum, s) => sum + s.duration, 0));

  // One group per pose-and-direction, shown only during its own slices of the loop.
  const variants = [...new Set(steps.map((s) => `${s.pose}|${s.facing}`))];
  const layers = variants.map((variant) => {
    const [pose, facing] = variant.split('|');
    return tag('g', { opacity: 0 },
      sprite(pose, facing) +
      (pose === 'sleep' ? zzz() : '') +
      onlyDuring(steps, total, (step) => step.pose === pose && step.facing === facing));
  });

  const positions = [];
  const times = [];
  let at = 0;
  for (const step of steps) {
    positions.push(`${round(step.from)} ${y}`);
    times.push(round(at / total));
    at += step.duration;
  }
  positions.push(`${round(steps.at(-1).to)} ${y}`);
  times.push(1);

  return tag('g', {}, layers.join('') +
    `<animateTransform attributeName="transform" type="translate" values="${positions.join(';')}" keyTimes="${times.join(';')}" dur="${total}s" repeatCount="indefinite"/>`);
}

// An on/off opacity track across the full loop. One animation, no overlapping timers,
// which is far more predictable than stacking individual <set> elements.
function onlyDuring(steps, total, matches) {
  const values = [];
  const times = [];
  let at = 0;
  for (const step of steps) {
    values.push(matches(step) ? '1' : '0');
    times.push(round(at / total));
    at += step.duration;
  }
  values.push(values.at(-1));
  times.push(1);
  return `<animate attributeName="opacity" values="${values.join(';')}" keyTimes="${times.join(';')}" dur="${total}s" calcMode="discrete" repeatCount="indefinite"/>`;
}

const RESTS = ['sit', 'sitTailUp', 'groom', 'loaf'];

function buildRoutine(rng, floorFrom, floorTo) {
  const steps = [];
  let at = floorFrom + (floorTo - floorFrom) * rng();

  const stay = (pose, duration) => {
    steps.push({ pose, duration, from: at, to: at, facing: 'right' });
  };

  const walkTo = (target) => {
    const distance = Math.abs(target - at);
    const duration = Math.max(2, distance / 24); // roughly steady walking speed
    const facing = target < at ? 'left' : 'right';
    // Alternate the two walk frames so her legs move.
    const frames = Math.max(2, Math.round(duration / 0.3));
    const perFrame = duration / frames;
    for (let i = 0; i < frames; i++) {
      const from = at + ((target - at) * i) / frames;
      const to = at + ((target - at) * (i + 1)) / frames;
      steps.push({ pose: i % 2 ? 'walkB' : 'walkA', duration: perFrame, from, to, facing });
    }
    at = target;
  };

  // A short day in the life: wander, settle, nap, repeat.
  stay(pick(rng, RESTS), 4 + rng() * 3);
  walkTo(floorFrom + (floorTo - floorFrom) * rng());
  stay('sit', 3);
  stay('groom', 4);
  walkTo(floorFrom + (floorTo - floorFrom) * rng());
  stay('loaf', 5);
  stay('sleep', 12 + rng() * 6);
  stay('loaf', 3);
  stay('sitTailUp', 4);
  walkTo(floorFrom + (floorTo - floorFrom) * rng());
  stay(pick(rng, RESTS), 5);

  return steps;
}
