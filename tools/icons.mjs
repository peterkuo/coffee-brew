// Custom minimalist V60 pour-over dripper & carafe icons for Coffee Brew.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function mix(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sdTrapezoid(px, py, yTop, yBot, wTop, wBot) {
  if (py < yTop - 0.5 || py > yBot + 0.5) return 1;
  const t = clamp((py - yTop) / (yBot - yTop), 0, 1);
  const hw = wTop + (wBot - wTop) * t;
  const dx = Math.abs(px - 0.5) - hw;
  const dy = Math.max(yTop - py, py - yBot);
  return Math.max(dx, dy);
}

const bgColor = [0x8a, 0x4b, 0x26];     // Roasted copper
const cream = [0xf8, 0xf3, 0xe9];       // Unbleached paper cream
const warmSoft = [0xe4, 0xc7, 0xb0];    // Soft steam / drip highlight

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const aa = 1.6 / n;
  for (let y = 0; y < n; y++) {
    const py = (y + 0.5) / n;
    data[y * (n * 3 + 1)] = 0;
    for (let x = 0; x < n; x++) {
      const px = (x + 0.5) / n;
      let col = bgColor;

      // Subtle inner warm glow circle for depth
      const rCenter = Math.hypot(px - 0.5, py - 0.5);
      if (rCenter < 0.46) {
        const g = (1 - rCenter / 0.46) * 0.14;
        col = mix(col, [0xb8, 0x6f, 0x3b], g);
      }

      // V60 dripper cone (clean trapezoid outline filled lightly? Pure crisp silhouette!)
      const cone = sdTrapezoid(px, py, 0.29, 0.55, 0.23, 0.055);
      const coneAlpha = clamp(0.5 - cone / aa, 0, 1);

      // Dripper base collar bar
      const collar = sdTrapezoid(px, py, 0.545, 0.585, 0.145, 0.145);
      const collarAlpha = clamp(0.5 - collar / aa, 0, 1);

      // Glass carafe lower body
      const carafe = sdTrapezoid(px, py, 0.615, 0.805, 0.12, 0.195);
      const carafeAlpha = clamp(0.5 - carafe / aa, 0, 1);

      // Carafe coffee fill inside silhouette (flat bottom line inside carafe)
      const innerCarafe = sdTrapezoid(px, py, 0.69, 0.775, 0.115, 0.155);
      const carveAlpha = py >= 0.625 && py <= 0.775 ? clamp(0.5 - sdTrapezoid(px, py, 0.635, 0.70, 0.095, 0.12) / aa, 0, 1) : 0;

      // Rising steam curves (two minimal delicate arcs)
      const steam1 = Math.min(
        sdSegment(px, py, 0.42, 0.23, 0.44, 0.18),
        sdSegment(px, py, 0.44, 0.18, 0.41, 0.135)
      ) - 0.014;
      const steam2 = Math.min(
        sdSegment(px, py, 0.56, 0.23, 0.58, 0.18),
        sdSegment(px, py, 0.58, 0.18, 0.55, 0.135)
      ) - 0.014;
      const steamAlpha = clamp(0.5 - Math.min(steam1, steam2) / aa, 0, 1);

      // Single falling coffee drop between cone and carafe
      const drop = Math.hypot(px - 0.5, (py - 0.602) * 0.85) - 0.019;
      const dropAlpha = clamp(0.5 - drop / aa, 0, 1);

      // Subtle diagonal rib lines carved inside V60 cone
      const rib1 = sdSegment(px, py, 0.36, 0.33, 0.475, 0.51) - 0.010;
      const rib2 = sdSegment(px, py, 0.64, 0.33, 0.525, 0.51) - 0.010;
      const rib3 = sdSegment(px, py, 0.50, 0.32, 0.50, 0.51) - 0.009;
      const ribCarve = clamp(0.5 - Math.min(rib1, rib2, rib3) / aa, 0, 1) * 0.78;

      // Handle on the right side of the carafe
      const h1 = sdSegment(px, py, 0.65, 0.645, 0.735, 0.655) - 0.016;
      const h2 = sdSegment(px, py, 0.735, 0.655, 0.755, 0.745) - 0.016;
      const h3 = sdSegment(px, py, 0.755, 0.745, 0.675, 0.76) - 0.016;
      const handleAlpha = clamp(0.5 - Math.min(h1, h2, h3) / aa, 0, 1);

      // Handle on the right of V60 cone
      const ch = sdSegment(px, py, 0.695, 0.35, 0.74, 0.415) - 0.014;
      const ch2 = sdSegment(px, py, 0.74, 0.415, 0.65, 0.475) - 0.014;
      const coneHandleAlpha = clamp(0.5 - Math.min(ch, ch2) / aa, 0, 1);

      col = mix(col, warmSoft, steamAlpha * 0.9);
      col = mix(col, cream, Math.max(coneHandleAlpha, handleAlpha));
      col = mix(col, cream, coneAlpha);
      col = mix(col, bgColor, coneAlpha * ribCarve);
      col = mix(col, cream, collarAlpha);
      col = mix(col, cream, dropAlpha);
      col = mix(col, cream, carafeAlpha);
      // Hollow upper carafe slightly to show brewed liquid level inside
      col = mix(col, [0x6e, 0x39, 0x1b], carveAlpha * 0.85);
      // Avoid warning about unused innerCarafe variable while keeping clean rounded liquid line
      void innerCarafe;

      const offset = y * (n * 3 + 1) + 1 + x * 3;
      data[offset] = col[0];
      data[offset + 1] = col[1];
      data[offset + 2] = col[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated custom Coffee Brew icons (180, 192, 512)');
