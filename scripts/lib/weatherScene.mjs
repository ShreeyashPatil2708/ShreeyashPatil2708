// What you see through the window: sky, plus whatever the weather is doing.
// Everything moves with SMIL, since an SVG inside an <img> cannot run scripts.

import { rect, tag, group, animate, animateTransform, round } from './svg.mjs';
import { sceneFor } from '../fetch/weather.mjs';

const SKY = {
  day: ['#4a8fd4', '#9ec8ea'],
  night: ['#0a1130', '#1d2a56'],
  dayGrey: ['#6b7a8c', '#9aa7b4'],
  nightGrey: ['#171d33', '#2a3350'],
};

export function windowScene(weather, w, h, rng) {
  const scene = sceneFor(weather.code);
  const grey = ['overcast', 'rain', 'snow', 'fog', 'thunder'].includes(scene);
  const key = weather.isDay ? (grey ? 'dayGrey' : 'day') : (grey ? 'nightGrey' : 'night');
  const [top, bottom] = SKY[key];

  const parts = [
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
       <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
     </linearGradient>`,
    rect(0, 0, w, h, { fill: 'url(#sky)' }),
  ];

  // Under heavy cloud you would not see stars or the moon.
  const clearEnough = !['overcast', 'rain', 'snow', 'fog', 'thunder'].includes(scene);
  if (!weather.isDay && clearEnough) {
    parts.push(stars(w, h, rng), moon(w * 0.72, h * 0.28));
  }
  if (weather.isDay && !grey) parts.push(sun(w * 0.7, h * 0.3));

  if (['cloudy', 'overcast', 'rain', 'snow', 'thunder'].includes(scene)) {
    parts.push(clouds(w, h, scene === 'cloudy' ? 2 : 3, rng));
  }
  if (scene === 'rain') parts.push(rain(w, h, 22, rng));
  if (scene === 'thunder') parts.push(rain(w, h, 26, rng), lightning(w, h));
  if (scene === 'snow') parts.push(snow(w, h, 18, rng));
  if (scene === 'fog') parts.push(fog(w, h));

  // A hint of ground at the bottom so it reads as a view, not a flat swatch.
  parts.push(rect(0, h - 10, w, 10, { fill: weather.isDay ? '#2f4a33' : '#141f1a' }));

  return parts.join('');
}

function sun(cx, cy) {
  const rays = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    rays.push(tag('line', {
      x1: round(cx + Math.cos(a) * 14), y1: round(cy + Math.sin(a) * 14),
      x2: round(cx + Math.cos(a) * 20), y2: round(cy + Math.sin(a) * 20),
      stroke: '#ffd97d', strokeWidth: 2, strokeLinecap: 'round',
    }));
  }
  return group({}, [
    tag('g', { opacity: 0.85 }, rays.join('') + animate('opacity', ['0.5', '0.9', '0.5'], 4)),
    tag('circle', { cx, cy, r: 11, fill: '#ffe08a' }),
  ]);
}

function moon(cx, cy) {
  return group({}, [
    tag('circle', { cx, cy, r: 10, fill: '#e8ecf5' }),
    tag('circle', { cx: cx - 3, cy: cy - 2, r: 2.5, fill: '#cdd4e2' }),
    tag('circle', { cx: cx + 3, cy: cy + 3, r: 1.8, fill: '#cdd4e2' }),
    tag('circle', { cx: cx + 4, cy: cy - 4, r: 1.2, fill: '#cdd4e2' }),
  ]);
}

function stars(w, h, rng) {
  const out = [];
  for (let i = 0; i < 26; i++) {
    const x = round(rng() * w);
    const y = round(rng() * (h - 30));
    const delay = round(rng() * 3);
    out.push(tag('rect', { x, y, width: 1.6, height: 1.6, fill: '#ffffff' },
      animate('opacity', ['0.15', '1', '0.15'], 3 + rng() * 2, { begin: `${delay}s` })));
  }
  return group({}, out);
}

function clouds(w, h, count, rng) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const y = round(10 + rng() * (h * 0.45));
    const scale = round(0.7 + rng() * 0.6);
    const dur = round(40 + rng() * 40);
    const shade = ['#dfe6ef', '#c6d0dc', '#aab6c6'][i % 3];
    // Blocky rounded shapes, to stay in keeping with the rest of the room.
    const puff = [
      rect(-18, -5, 36, 12, { fill: shade, rx: 6 }),
      rect(-8, -12, 18, 12, { fill: shade, rx: 6 }),
      rect(4, -9, 14, 10, { fill: shade, rx: 5 }),
    ].join('');
    out.push(tag('g', { opacity: 0.85, transform: `scale(${scale})` },
      tag('g', {}, puff + animateTransform('translate',
        [`${-40} ${y}`, `${w / scale + 40} ${y}`], dur, { begin: `${-rng() * dur}s` }))));
  }
  return group({}, out);
}

function rain(w, h, count, rng) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = round(rng() * w);
    const dur = round(0.5 + rng() * 0.4);
    out.push(tag('line', {
      x1: x, y1: -8, x2: round(x - 3), y2: 0,
      stroke: '#9fc6e8', strokeWidth: 1.2, opacity: 0.8,
    }, animateTransform('translate', ['0 0', `${-6} ${h + 12}`], dur, { begin: `${-rng() * dur}s` })));
  }
  return group({}, out);
}

function snow(w, h, count, rng) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = round(rng() * w);
    const dur = round(4 + rng() * 3);
    out.push(tag('circle', { cx: x, cy: -4, r: round(1 + rng()), fill: '#ffffff', opacity: 0.9 },
      animateTransform('translate', ['0 0', `${rng() * 10 - 5} ${h + 10}`], dur, { begin: `${-rng() * dur}s` })));
  }
  return group({}, out);
}

function fog(w, h) {
  const bands = [];
  for (let i = 0; i < 4; i++) {
    const y = 14 + i * (h / 5);
    bands.push(tag('rect', { x: -w, y, width: w * 2, height: 9, fill: '#dfe4ea', opacity: 0.22 },
      animateTransform('translate', ['0 0', `${w} 0`], 18 + i * 5, { begin: `${-i * 4}s` })));
  }
  return group({}, bands);
}

function lightning(w, h) {
  // Two quick flashes every eight seconds.
  return tag('rect', { x: 0, y: 0, width: w, height: h, fill: '#ffffff', opacity: 0 },
    animate('opacity', ['0', '0', '0.75', '0', '0.5', '0', '0'], 8,
      { keyTimes: '0;0.80;0.82;0.85;0.88;0.91;1' }));
}
