// Small helpers for building SVG markup as strings.

export function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Turns {fill: 'red', strokeWidth: 2} into ' fill="red" stroke-width="2"'.
// Skips null/undefined so callers can pass optional attributes freely.
export function attrs(obj) {
  return Object.entries(obj)
    .filter(([, v]) => v !== null && v !== undefined)
    .map(([k, v]) => ` ${camelToDash(k)}="${esc(v)}"`)
    .join('');
}

// SVG has two attribute styles. Presentation attributes are dashed (stroke-width),
// but SMIL and a few others are genuinely camelCase and break if dashed.
const KEEP_CAMEL = new Set([
  'attributeName', 'attributeType', 'repeatCount', 'repeatDur', 'keyTimes',
  'keySplines', 'calcMode', 'viewBox', 'preserveAspectRatio', 'patternUnits',
  'patternContentUnits', 'gradientUnits', 'gradientTransform', 'spreadMethod',
  'clipPathUnits', 'maskUnits', 'maskContentUnits', 'stdDeviation',
  'baseFrequency', 'numOctaves', 'startOffset', 'textLength', 'lengthAdjust',
  'requiredFeatures', 'systemLanguage',
]);

function camelToDash(k) {
  if (KEEP_CAMEL.has(k) || k.includes(':')) return k;
  return k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
}

export function tag(name, a = {}, children = '') {
  const open = `<${name}${attrs(a)}`;
  return children === '' ? `${open}/>` : `${open}>${children}</${name}>`;
}

export function rect(x, y, w, h, a = {}) {
  return tag('rect', { x, y, width: w, height: h, ...a });
}

export function group(a, children) {
  return tag('g', a, Array.isArray(children) ? children.join('') : children);
}

export function round(n) {
  return Math.round(n * 100) / 100;
}

// A SMIL animation that loops forever.
export function animate(attr, values, dur, extra = {}) {
  return tag('animate', {
    attributeName: attr,
    values: values.join(';'),
    dur: `${dur}s`,
    repeatCount: 'indefinite',
    ...extra,
  });
}

export function animateTransform(type, values, dur, extra = {}) {
  return tag('animateTransform', {
    attributeName: 'transform',
    type,
    values: values.join(';'),
    dur: `${dur}s`,
    repeatCount: 'indefinite',
    ...extra,
  });
}

export function svg(width, height, body) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"`,
    ` width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`,
    ` font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">`,
    body,
    `</svg>`,
  ].join('');
}
