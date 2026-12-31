// The room: window, nameplate, clock, shelf, desk, monitor, plant, and the cat.

import { PROFILE, CITY, COLORS, CAT_NAME, languageColor } from '../config.mjs';
import { svg, rect, group, tag, animateTransform, round } from '../lib/svg.mjs';
import { glyphDefs, text, textWidth } from '../lib/font.mjs';
import { windowScene } from '../lib/weatherScene.mjs';
import { cat } from '../lib/cat.mjs';
import { makeRng } from '../lib/rng.mjs';

const W = 1000;
const H = 420;
const FLOOR_Y = 348;

const WINDOW = { x: 56, y: 40, w: 184, h: 136, border: 6 };
const SCREEN = { x: 368, y: 158, w: 280, h: 104 };

export function renderRoom(data, weather, seed) {
  const rng = makeRng(seed);

  const body = [
    `<defs>${glyphDefs()}${lampGlow()}${screenClip()}</defs>`,
    walls(),
    windowFrame(weather, rng),
    nameplate(),
    clock(weather),
    shelf(data.languages),
    desk(),
    monitor(data.commits),
    lamp(),
    plant(),
    cat({ y: FLOOR_Y + 12, floorFrom: 150, floorTo: 800, rng }),
    footer(weather),
  ].join('');

  return svg(W, H, body);
}

function walls() {
  const stripes = [];
  for (let x = 0; x < W; x += 28) {
    stripes.push(rect(x, 0, 14, FLOOR_Y, { fill: COLORS.wallStripe }));
  }
  return group({}, [
    rect(0, 0, W, FLOOR_Y, { fill: COLORS.wall }),
    ...stripes,
    rect(0, FLOOR_Y - 6, W, 6, { fill: '#121829' }),
    rect(0, FLOOR_Y, W, H - FLOOR_Y, { fill: COLORS.floor }),
    // Floorboards.
    ...Array.from({ length: 4 }, (_, i) =>
      rect(0, FLOOR_Y + 14 + i * 16, W, 1, { fill: '#38291c' })),
  ]);
}

function windowFrame(weather, rng) {
  const { x, y, w, h, border } = WINDOW;
  const inner = { x: x + border, y: y + border, w: w - border * 2, h: h - border * 2 };

  const mullions = [
    rect(inner.x + inner.w / 2 - 2, inner.y, 4, inner.h, { fill: '#3a4a63' }),
    rect(inner.x, inner.y + inner.h / 2 - 2, inner.w, 4, { fill: '#3a4a63' }),
  ];

  return group({}, [
    rect(x - 4, y - 4, w + 8, h + 8, { fill: '#2b3851' }),
    rect(x, y, w, h, { fill: '#3a4a63' }),
    `<clipPath id="pane"><rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}"/></clipPath>`,
    `<g clip-path="url(#pane)"><g transform="translate(${inner.x} ${inner.y})">${windowScene(weather, inner.w, inner.h, rng)}</g></g>`,
    ...mullions,
    // Sill.
    rect(x - 10, y + h, w + 20, 8, { fill: '#2b3851' }),
    text(`${weather.tempC}C ${weather.label.toUpperCase()}`, x - 4, y + h + 16, {
      scale: 1.3, fill: COLORS.dim,
    }),
  ]);
}

function nameplate() {
  const label = PROFILE.name.split(' ')[0].toUpperCase();
  const scale = 4;
  const w = textWidth(label, scale) + 48;
  const x = 360;
  const y = 48;
  const h = 48;
  return group({}, [
    rect(x, y, w, h, { fill: '#e8e2d0', rx: 3 }),
    rect(x + 4, y + 4, w - 8, h - 8, { fill: 'none', stroke: '#1c2333', strokeWidth: 2 }),
    text(label, x + 24, y + (h - 7 * scale) / 2, { scale, fill: '#1c2333' }),
  ]);
}

function clock(weather) {
  const cx = 882;
  const cy = 84;
  const r = 34;
  // weather.localTime is already in the city's own timezone.
  const [, time] = weather.localTime.split('T');
  const [hh, mm] = time.split(':').map(Number);
  const minuteAngle = mm * 6;
  const hourAngle = ((hh % 12) + mm / 60) * 30;

  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return tag('line', {
      x1: round(cx + Math.sin(a) * (r - 7)), y1: round(cy - Math.cos(a) * (r - 7)),
      x2: round(cx + Math.sin(a) * (r - 3)), y2: round(cy - Math.cos(a) * (r - 3)),
      stroke: '#8d99ae', strokeWidth: 2,
    });
  }).join('');

  const hand = (angle, length, width, color) => tag('line', {
    x1: cx, y1: cy,
    x2: round(cx + Math.sin((angle * Math.PI) / 180) * length),
    y2: round(cy - Math.cos((angle * Math.PI) / 180) * length),
    stroke: color, strokeWidth: width, strokeLinecap: 'round',
  });

  return group({}, [
    tag('circle', { cx, cy, r: r + 4, fill: '#2b3851' }),
    tag('circle', { cx, cy, r, fill: '#f2f3f5' }),
    ticks,
    hand(hourAngle, r - 16, 4, '#1c2333'),
    hand(minuteAngle, r - 9, 3, '#1c2333'),
    // Second hand, the one thing in the room that keeps proper time.
    tag('g', {}, tag('line', {
      x1: cx, y1: cy + 6, x2: cx, y2: cy - (r - 7),
      stroke: '#d1484f', strokeWidth: 1.5,
    }) + `<animateTransform attributeName="transform" type="rotate" values="0 ${cx} ${cy};360 ${cx} ${cy}" dur="60s" calcMode="discrete" keyTimes="${secondKeyTimes()}" repeatCount="indefinite"/>`),
    tag('circle', { cx, cy, r: 3, fill: '#1c2333' }),
  ]);
}

// Sixty discrete positions, so the hand ticks rather than sweeps.
function secondKeyTimes() {
  return Array.from({ length: 61 }, (_, i) => round(i / 60)).join(';');
}

function shelf(languages) {
  const x = 690;
  const boardY = 182;
  const w = 240;
  const books = languages.slice(0, 8);

  const spines = [];
  let bx = x + 12;
  for (const lang of books) {
    const bw = 10 + Math.min(lang.count, 4) * 2;
    const bh = 32 + Math.min(lang.count, 6) * 4;
    spines.push(rect(bx, boardY - bh, bw, bh, { fill: languageColor(lang.name), rx: 1 }));
    spines.push(rect(bx + 2, boardY - bh + 5, bw - 4, 2, { fill: '#00000055' }));
    bx += bw + 4;
  }

  return group({}, [
    ...spines,
    rect(x, boardY, w, 7, { fill: COLORS.desk }),
    rect(x, boardY + 7, w, 3, { fill: COLORS.deskDark }),
    rect(x, boardY + 56, w, 7, { fill: COLORS.desk }),
    rect(x, boardY + 63, w, 3, { fill: COLORS.deskDark }),
  ]);
}

function desk() {
  const x = 250;
  const y = 300;
  const w = 520;
  return group({}, [
    rect(x, y, w, 14, { fill: COLORS.desk }),
    rect(x, y + 14, w, 5, { fill: COLORS.deskDark }),
    rect(x + 14, y + 19, 12, 84, { fill: COLORS.deskDark }),
    rect(x + w - 26, y + 19, 12, 84, { fill: COLORS.deskDark }),
    // Mug.
    rect(702, y - 18, 20, 18, { fill: '#c9553f', rx: 2 }),
    rect(722, y - 14, 7, 9, { fill: 'none', stroke: '#c9553f', strokeWidth: 3 }),
  ]);
}

function monitor(commits) {
  const bodyX = SCREEN.x - 10;
  const bodyY = SCREEN.y - 8;
  const bodyW = SCREEN.w + 20;
  const bodyH = SCREEN.h + 22;

  // The prompt sits at the top so that each time the feed loops it reads like the
  // command was run again.
  const lines = ['$ git log --oneline'];
  for (const c of commits) lines.push(fit(`${c.repo}: ${c.message}`, 46));

  const lineHeight = 11;
  const blockHeight = lines.length * lineHeight;
  const feed = lines
    .concat(lines)
    .map((line, i) =>
      text(line, 6, i * lineHeight, { scale: 1, fill: COLORS.screenText }))
    .join('');

  const scanlines = Array.from({ length: Math.floor(SCREEN.h / 4) }, (_, i) =>
    rect(0, i * 4, SCREEN.w, 1, { fill: '#000000', opacity: 0.18 })).join('');

  const duration = Math.round(blockHeight / 6); // about six pixels a second

  return group({}, [
    rect(bodyX, bodyY, bodyW, bodyH, { fill: '#20242c', rx: 4 }),
    rect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, { fill: COLORS.screen }),
    `<g clip-path="url(#screen)"><g transform="translate(${SCREEN.x} ${SCREEN.y})">` +
      `<g>${feed}` +
      `<animateTransform attributeName="transform" type="translate" values="0 4;0 ${-blockHeight + 4}" dur="${duration}s" repeatCount="indefinite"/>` +
      `</g>${scanlines}</g></g>`,
    // Stand, light enough to read against the wall.
    rect(493, bodyY + bodyH, 30, 22, { fill: '#39404d' }),
    rect(466, bodyY + bodyH + 22, 84, 8, { fill: '#454d5c', rx: 2 }),
  ]);
}

function screenClip() {
  return `<clipPath id="screen"><rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="${SCREEN.h}"/></clipPath>`;
}

// Long lines just run off the edge of the screen, the way they would in a real terminal.
function fit(str, max) {
  return str.length <= max ? str : str.slice(0, max);
}

function lampGlow() {
  return `<radialGradient id="glow"><stop offset="0" stop-color="#ffd27d" stop-opacity="0.35"/><stop offset="1" stop-color="#ffd27d" stop-opacity="0"/></radialGradient>`;
}

function lamp() {
  return group({}, [
    tag('circle', { cx: 300, cy: 268, r: 74, fill: 'url(#glow)' }),
    rect(282, 292, 36, 8, { fill: '#2f3a4a', rx: 2 }),
    rect(297, 232, 6, 62, { fill: '#2f3a4a' }),
    rect(297, 232, 44, 6, { fill: '#2f3a4a' }),
    tag('path', { d: 'M332 238 L352 238 L346 258 L338 258 Z', fill: '#f0b64a' }),
    tag('circle', { cx: 342, cy: 259, r: 4, fill: '#fff2c4' }),
  ]);
}

function plant() {
  const x = 84;
  const potTop = FLOOR_Y + 16;
  const leaves = [
    'M0 0 C -22 -14 -26 -40 -8 -52 C 2 -36 6 -18 0 0 Z',
    'M0 0 C 22 -16 28 -44 8 -56 C -2 -38 -6 -18 0 0 Z',
    'M0 0 C -6 -24 2 -52 14 -62 C 16 -40 8 -16 0 0 Z',
  ];
  return group({}, [
    ...leaves.map((d, i) =>
      tag('path', { d, fill: ['#2f7d4f', '#3f9a62', '#276a43'][i], transform: `translate(${x} ${potTop})` })),
    rect(x - 20, potTop, 40, 30, { fill: '#a85c3a' }),
    rect(x - 23, potTop, 46, 8, { fill: '#c06c45' }),
  ]);
}

function footer(weather) {
  const left = `${CITY.name.toUpperCase()}, INDIA  ${weather.localTime.slice(11, 16)}`;
  const right = `${CAT_NAME.toUpperCase()} LIVES HERE`;
  return group({}, [
    text(left, 16, H - 16, { scale: 1.3, fill: '#6b5a44' }),
    text(right, W - textWidth(right, 1.3) - 16, H - 16, { scale: 1.3, fill: '#6b5a44' }),
  ]);
}
