// The World in One Day — Friday 4 December 2026 (Node 22, standard library only).
// A self-drawing newspaper front page: this program draws the 1024x1024 image
// at runtime from a 5x7 bitmap font and a layout, then encodes it as PNG.
// No image blob is shipped; every pixel comes from the code below.
// Headlines verified against reporting of 4 December 2026 (Reuters, AP,
// Al Jazeera, CoinDesk, Jagran Josh, The Times).
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------- font: 5x7
// One string per glyph, 7 rows joined by '/', '#' = on, '.' = off.
// Rendered at scale s, each cell is an s x s square; advance is 6 * s.
const FONT: Record<string, string> = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#',
  B: '####./#...#/#...#/####./#...#/#...#/####.',
  C: '.####/#..../#..../#..../#..../#..../.####',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.',
  E: '#####/#..../#..../####./#..../#..../#####',
  F: '#####/#..../#..../####./#..../#..../#....',
  G: '.####/#..../#..../#.###/#...#/#...#/.###.',
  H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '#####/..#../..#../..#../..#../..#../#####',
  J: '..###/...#./...#./...#./...#./#..#./.##..',
  K: '#...#/#..#./#.#../##.../#.#../#..#./#...#',
  L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
  N: '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.',
  T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',
  X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..',
  Z: '#####/....#/...#./..#../.#.../#..../#####',
  a: '...../...../.###./....#/.####/#...#/.####',
  b: '#..../#..../####./#...#/#...#/#...#/####.',
  c: '...../...../.####/#..../#..../#..../.####',
  d: '....#/....#/.####/#...#/#...#/#...#/.####',
  e: '...../...../.###./#...#/#####/#..../.###.',
  f: '..##./.#.../.#.../####./.#.../.#.../.#...',
  g: '...../...../.###./#...#/#...#/.####/..##.',
  h: '#..../#..../####./#...#/#...#/#...#/#...#',
  i: '..#../...../.##../..#../..#../..#../.###.',
  j: '...#./...../..##./...#./...#./...#./..##.',
  k: '#..../#..../#..#./#.#../##.../#.#../#..#.',
  l: '.##../..#../..#../..#../..#../..#../.###.',
  m: '...../...../##.#./#.#.#/#.#.#/#.#.#/#.#.#',
  n: '...../...../####./#...#/#...#/#...#/#...#',
  o: '...../...../.###./#...#/#...#/#...#/.###.',
  p: '...../...../####./#...#/#...#/####./#....',
  q: '...../...../.####/#...#/#...#/.####/....#',
  r: '...../...../#.##./##..#/#..../#..../#....',
  s: '...../...../.####/#..../.###./....#/####.',
  t: '.#.../.#.../####./.#.../.#.../.#.../..##.',
  u: '...../...../#...#/#...#/#...#/#..##/.##.#',
  v: '...../...../#...#/#...#/#...#/.#.#./..#..',
  w: '...../...../#...#/#.#.#/#.#.#/#.#.#/.#.#.',
  x: '...../...../#...#/.#.#./..#../.#.#./#...#',
  y: '...../...../#...#/#...#/#...#/.####/....#',
  z: '...../...../#####/...#./..#../.#.../#####',
  '0': '.###./#...#/#..##/#.#.#/##..#/#...#/.###.',
  '1': '..#../.##../..#../..#../..#../..#../.###.',
  '2': '.###./#...#/....#/...#./..#../.#.../#####',
  '3': '####./....#/....#/.###./....#/....#/####.',
  '4': '...#./..##./.#.#./#..#./#####/...#./...#.',
  '5': '#####/#..../####./....#/....#/#...#/.###.',
  '6': '.###./#..../#..../####./#...#/#...#/.###.',
  '7': '#####/....#/...#./...#./..#../..#../..#..',
  '8': '.###./#...#/#...#/.###./#...#/#...#/.###.',
  '9': '.###./#...#/#...#/.####/....#/....#/.###.',
  ' ': '...../...../...../...../...../...../.....',
  '.': '...../...../...../...../...../.##../.##..',
  ',': '...../...../...../...../.##../..#../.#...',
  ':': '...../...../.##../.##../...../.##../.##..',
  ';': '...../...../.##../.##../...../.##../.#...',
  '!': '..#../..#../..#../..#../..#../...../..#..',
  '?': '.###./#...#/....#/...#./..#../...../..#..',
  "'": '..#../..#../.#.../...../...../...../.....',
  '"': '.#.#./.#.#./.#.#./...../...../...../.....',
  '-': '...../...../...../#####/...../...../.....',
  '/': '....#/...#./...#./..#../.#.../.#.../#....',
  '(': '...#./..#../.#.../.#.../.#.../..#../...#.',
  ')': '.#.../..#../...#./...#./...#./..#../.#...',
  '%': '##..#/##.#./....#/...#./..#../.#.##/#..##',
  '+': '...../..#../..#../#####/..#../..#../.....',
  '=': '...../...../#####/...../#####/...../.....',
  $: '..#../.####/#.#../.###./..#.#/####./..#..',
  '&': '.###./#...#/#...#/.#.#./#..#./#.#../.##.#',
  '#': '.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.',
  '*': '...../.#.#./..#../#####/..#../.#.#./.....',
  '•': '...../...../.###./.###./.###./...../.....',
  _: '...../...../...../...../...../...../#####',
};

function glyph(ch: string): string {
  const g = FONT[ch];
  if (g !== undefined) return g;
  if (ch === '’' || ch === '‘') return FONT["'"]!;
  if (ch === '“' || ch === '”') return FONT['"']!;
  if (ch === '–' || ch === '—') return FONT['-']!;
  return FONT[' ']!;
}

// ------------------------------------------------------------------ colors
const PAPER: [number, number, number] = [0xf7, 0xf3, 0xea];
const INK: [number, number, number] = [0x12, 0x12, 0x12];
const NAVY: [number, number, number] = [0x10, 0x23, 0x3f];
const RED: [number, number, number] = [0xb2, 0x22, 0x22];
const BLUE: [number, number, number] = [0x1f, 0x4e, 0x96];
const GREEN: [number, number, number] = [0x22, 0x78, 0x4a];
const GREY: [number, number, number] = [0x6e, 0x6e, 0x69];
const GOLD: [number, number, number] = [0xd4, 0xaf, 0x69];
const BROWN: [number, number, number] = [0x96, 0x60, 0x0f];
const PURPLE: [number, number, number] = [0x5a, 0x3c, 0x6e];
const WHITE: [number, number, number] = [0xff, 0xff, 0xff];
const PANEL: [number, number, number] = [0xfd, 0xfb, 0xf6];

const W = 1024;
const H = 1024;

// ------------------------------------------------------------------ canvas
class Canvas {
  data: Uint8Array;
  constructor() {
    this.data = new Uint8Array(W * H * 3);
    this.fill(PAPER);
  }
  fill(c: [number, number, number]): void {
    for (let i = 0; i < W * H; i++) {
      this.data[i * 3] = c[0];
      this.data[i * 3 + 1] = c[1];
      this.data[i * 3 + 2] = c[2];
    }
  }
  set(x: number, y: number, c: [number, number, number]): void {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const i = (y * W + x) * 3;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
    }
  }
  rect(x: number, y: number, w: number, h: number, t: number, c: [number, number, number]): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  hline(x: number, y: number, w: number, t: number, c: [number, number, number]): void {
    this.fillRect(x, y, w, t, c);
  }
  vline(x: number, y: number, h: number, t: number, c: [number, number, number]): void {
    this.fillRect(x, y, t, h, c);
  }
  // Thick straight line between two points (DDA), thickness t.
  line(x0: number, y0: number, x1: number, y1: number, t: number, c: [number, number, number]): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    const half = Math.floor(t / 2);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      this.fillRect(x - half, y - half, t, t, c);
    }
  }
  text(s: string, x: number, y: number, scale: number, c: [number, number, number]): void {
    for (let ci = 0; ci < s.length; ci++) {
      const rows = glyph(s[ci]!).split('/');
      for (let r = 0; r < 7; r++) {
        const row = rows[r]!;
        for (let col = 0; col < 5; col++) {
          if (row[col] === '#') {
            this.fillRect(x + ci * 6 * scale + col * scale, y + r * scale, scale, scale, c);
          }
        }
      }
    }
  }
}

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale;
}

function centered(s: string, y: number, scale: number, c: [number, number, number], cv: Canvas): void {
  cv.text(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}

// Greedy word wrap to a pixel width; returns the lines.
function wrap(s: string, scale: number, maxW: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (textWidth(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur !== '') lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  Buffer.from(data).copy(out, 8);
  const crcIn = Buffer.concat([Buffer.from(type, 'ascii'), Buffer.from(data)]);
  out.writeUInt32BE(crc32(crcIn), 8 + data.length);
  return out;
}

function encodePng(cv: Canvas): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(cv.data.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', new Uint8Array(0))]);
}

// Gate limits for the picture itself: report on stderr when the file is past
// any of them (the program still writes it either way).
function pictureRefusals(buf: Buffer): string[] {
  const n = (v: number): string => v.toLocaleString('en-US');
  const found: string[] = [];
  if (buf.length > 1048576) found.push(`picture cap: entry.png is ${n(buf.length)} bytes (max 1,048,576)`);
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng = buf.length >= 24 && png.every((v, i) => buf[i] === v);
  if (!isPng) {
    found.push('picture: entry.png is not a PNG');
  } else {
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    if (w > 1024 || h > 1024) found.push(`picture cap: entry.png is ${w}x${h} pixels (max 1024x1024)`);
  }
  return found;
}

// ------------------------------------------------------------------ layout
function draw(cv: Canvas): void {
  // Frame: 3px outline at 6, 1px at 14.
  cv.rect(6, 6, W - 12, H - 12, 3, INK);
  cv.rect(14, 14, W - 28, H - 28, 1, INK);

  // Masthead navy 14,14-1010,128.
  cv.fillRect(14, 14, 996, 114, NAVY);
  centered('THE WORLD IN ONE DAY', 30, 8, WHITE, cv);
  centered('FRIDAY, 4 DECEMBER 2026', 94, 3, GOLD, cv);
  cv.hline(14, 126, 996, 2, GOLD);

  // Kicker.
  cv.text("MARKETS • LEAD STORY", 40, 146, 3, RED);

  // Headline scale 6, two lines.
  cv.text("BITCOIN'S QUANTUM CRASH", 40, 178, 6, INK);
  cv.text('TO A TWO-YEAR LOW', 40, 234, 6, INK);

  // Sub scale 3, wrap 944px, from y=296.
  const sub =
    "Bitcoin falls to about $53,000, its lowest since August 2024, after the NSA's post-quantum warning.";
  const subLines = wrap(sub, 3, 944);
  subLines.forEach((line, i) => cv.text(line, 40, 296 + i * 27, 3, INK));

  // Price chart panel y=384 h=84: caption + falling BTC line + gold note.
  cv.fillRect(40, 384, 944, 84, PANEL);
  cv.rect(40, 384, 944, 84, 1, INK);
  centered('BTC $59,300 TO $53,000 IN A DAY • $1.8B LIQUIDATED • GOLD +2%', 392, 2, INK, cv);
  cv.hline(60, 424, 904, 1, GREY);
  cv.hline(60, 442, 904, 1, GREY);
  const pts: Array<[number, number]> = [
    [70, 414],
    [300, 428],
    [520, 446],
    [700, 458],
    [950, 444],
  ];
  for (let i = 0; i + 1 < pts.length; i++) {
    cv.line(pts[i]![0], pts[i]![1], pts[i + 1]![0], pts[i + 1]![1], 3, RED);
  }
  cv.text('59K', 60, 400, 2, INK);
  cv.text('53K', 712, 438, 2, RED);

  // Divider.
  cv.hline(40, 482, 944, 1, INK);

  // Six story rows, start y=496, pitch 70.
  const rows: Array<{ tag: string; c: [number, number, number]; head: string; deck: string }> = [
    {
      tag: 'INDIA',
      c: BLUE,
      head: "Parliament passes women's quota bills",
      deck: 'Both houses pass the women\'s reservation and delimitation bills, clearing the way for seats reserved for women.',
    },
    {
      tag: 'SPACE',
      c: PURPLE,
      head: 'China tests anti-satellite weapon',
      deck: 'The Pentagon confirms China tested an anti-satellite weapon in low-Earth orbit, raising fears of a new arms race in space.',
    },
    {
      tag: 'CLIMATE',
      c: GREEN,
      head: 'Strongest El Nino ever recorded',
      deck: 'The UN says the strongest El Nino ever recorded will peak in December and January, bringing floods and drought worldwide.',
    },
    {
      tag: 'SUDAN',
      c: RED,
      head: 'UAE quits the Sudan Quad',
      deck: "The Emirates walk out of the group mediating Sudan's war, citing differences over how to reach peace.",
    },
    {
      tag: 'TURKEY',
      c: BROWN,
      head: 'M5.5 quake shakes central Turkey',
      deck: "A magnitude 5.5 earthquake strikes Corum province, the country's disaster agency says.",
    },
    {
      tag: 'ISRAEL',
      c: NAVY,
      head: 'Israeli MPs enter talks with Eisenkot',
      deck: 'Coalition bargaining continues as the prime minister-designate works toward a 61-seat majority by Sunday.',
    },
  ];
  rows.forEach((r, i) => {
    const rowY = 496 + i * 70;
    const chipW = textWidth(r.tag, 2) + 20;
    cv.fillRect(40, rowY, chipW, 34, r.c);
    cv.text(r.tag, 40 + 10, rowY + 10, 2, WHITE);
    const tx = 40 + chipW + 12;
    cv.text(r.head, tx, rowY + 2, 3, INK);
    const deckLines = wrap(r.deck, 2, 984 - tx);
    deckLines.slice(0, 2).forEach((line, j) => cv.text(line, tx, rowY + 32 + j * 19, 2, INK));
    cv.hline(40, rowY + 62, 944, 1, GREY);
  });

  // ALSO band navy y=920-972.
  cv.fillRect(14, 920, 996, 52, NAVY);
  centered("ALSO: Senate grills Nvidia's Huang • Gukesh draws Game 7 in Geneva", 928, 2, WHITE, cv);
  centered('UN seeks $2.8B to fight hunger in Africa • Nepal flood toll reaches 5,366', 950, 2, GOLD, cv);

  // Source line.
  centered('As reported on 4 December 2026 - Reuters • AP • Al Jazeera • CoinDesk', 980, 2, GREY, cv);
}

// ------------------------------------------------------------------ main
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const cv = new Canvas();
draw(cv);
const png = encodePng(cv);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
for (const line of pictureRefusals(png)) console.error(line);
