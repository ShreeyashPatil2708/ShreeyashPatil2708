// A 5x7 pixel font, drawn as SVG paths.
//
// Why not a real font file? An SVG loaded through an <img> tag (which is how GitHub
// shows README images) cannot load external fonts. Everything has to be embedded, and
// drawing the glyphs ourselves also gives us the pixel look we want.
//
// Each glyph below is 5 bytes, one per column, left to right. In each byte, bit 0 is the
// top row and bit 6 is the bottom row. This is the classic 5x7 terminal font layout.

const GLYPHS = {
  ' ': '0000000000', '!': '00005F0000', '"': '0007000700', '#': '147F147F14',
  '$': '242A7F2A12', '%': '2313086462', '&': '3649552250', "'": '0005030000',
  '(': '001C224100', ')': '0041221C00', '*': '14083E0814', '+': '08083E0808',
  ',': '0050300000', '-': '0808080808', '.': '0060600000', '/': '2010080402',
  '0': '3E5149453E', '1': '00427F4000', '2': '4261514946', '3': '2141454B31',
  '4': '1814127F10', '5': '2745454539', '6': '3C4A494930', '7': '0171090503',
  '8': '3649494936', '9': '064949291E', ':': '0036360000', ';': '0056360000',
  '<': '0814224100', '=': '1414141414', '>': '0041221408', '?': '0201510906',
  '@': '324979413E', 'A': '7E1111117E', 'B': '7F49494936', 'C': '3E41414122',
  'D': '7F4141221C', 'E': '7F49494941', 'F': '7F09090901', 'G': '3E4149497A',
  'H': '7F0808087F', 'I': '00417F4100', 'J': '2040413F01', 'K': '7F08142241',
  'L': '7F40404040', 'M': '7F020C027F', 'N': '7F0408107F', 'O': '3E4141413E',
  'P': '7F09090906', 'Q': '3E4151215E', 'R': '7F09192946', 'S': '4649494931',
  'T': '01017F0101', 'U': '3F4040403F', 'V': '1F2040201F', 'W': '3F40384 03F',
  'X': '6314081463', 'Y': '0708700807', 'Z': '6151494543', '[': '007F414100',
  '\\': '0204081020', ']': '004141 7F00', '^': '0402010204', '_': '4040404040',
  '`': '0001020400', 'a': '2054545478', 'b': '7F48444438', 'c': '3844444420',
  'd': '384444487F', 'e': '3854545418', 'f': '087E090102', 'g': '0C5252523E',
  'h': '7F08040478', 'i': '00447D4000', 'j': '2040443D00', 'k': '7F10284400',
  'l': '00417F4000', 'm': '7C04180478', 'n': '7C08040478', 'o': '3844444438',
  'p': '7C14141408', 'q': '0814141 87C', 'r': '7C08040408', 's': '4854545420',
  't': '043F444020', 'u': '3C4040207C', 'v': '1C20402 01C', 'w': '3C40304 03C',
  'x': '4428102844', 'y': '0C5050503C', 'z': '4464544C44', '{': '0008364100',
  '|': '00007F0000', '}': '0041360800', '~': '08082A1C08',
};

export const GLYPH_W = 5;
export const GLYPH_H = 7;
const ADVANCE = GLYPH_W + 1; // one blank column between characters

function columns(ch) {
  const hex = (GLYPHS[ch] ?? GLYPHS['?']).replace(/\s/g, '');
  const cols = [];
  for (let i = 0; i < 10; i += 2) cols.push(parseInt(hex.slice(i, i + 2), 16));
  return cols;
}

// Merges a glyph's lit pixels into one path. Runs of vertical pixels in the same column
// become a single rectangle, which keeps the output a lot smaller than one box per pixel.
function glyphPath(ch) {
  const cols = columns(ch);
  const parts = [];
  for (let x = 0; x < GLYPH_W; x++) {
    let y = 0;
    while (y < GLYPH_H) {
      if (cols[x] & (1 << y)) {
        let end = y;
        while (end + 1 < GLYPH_H && cols[x] & (1 << (end + 1))) end++;
        parts.push(`M${x} ${y}h1v${end - y + 1}h-1z`);
        y = end + 1;
      } else {
        y++;
      }
    }
  }
  return parts.join('');
}

// Every glyph we might draw, defined once so text can reference them with <use>.
export function glyphDefs(prefix = 'g') {
  return Object.keys(GLYPHS)
    .filter((ch) => ch !== ' ')
    .map((ch) => {
      const d = glyphPath(ch);
      return d ? `<path id="${prefix}${ch.charCodeAt(0)}" d="${d}"/>` : '';
    })
    .join('');
}

export function textWidth(str, scale = 1) {
  return str.length === 0 ? 0 : (str.length * ADVANCE - 1) * scale;
}

// Draws a string. `scale` is how many SVG units one font pixel takes up.
export function text(str, x, y, { scale = 1, fill = '#fff', opacity, prefix = 'g' } = {}) {
  const uses = [];
  [...str].forEach((ch, i) => {
    if (ch === ' ' || !GLYPHS[ch]) return;
    uses.push(`<use xlink:href="#${prefix}${ch.charCodeAt(0)}" x="${i * ADVANCE}" y="0"/>`);
  });
  if (uses.length === 0) return '';
  const o = opacity === undefined ? '' : ` opacity="${opacity}"`;
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}"${o}>${uses.join('')}</g>`;
}
