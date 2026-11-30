// #120: IS EVERY RADIANCE IN THE SCENE TARGET A RADIANCE?
//
// The scene renders into a 4-sample RGBA half-float target (src/post.js `this.hdr`), three's blit resolves it,
// and the composite reads the resolved texture through sanitize(), which turns any channel that is NaN, +Inf
// or over 60,000 into 60,000 and any NEGATIVE channel into 0, PER CHANNEL. So a pixel whose red and green are
// at the ceiling and whose blue is negative leaves the composite as (60000, 60000, 0): pure yellow, at every
// hour, whatever the light. That is #120's located pixel on fivepoints' white parked car, and nothing in this
// project could see it, because sanitize() is the one place every such value goes and it repairs them all into
// something displayable: a NaN at the ceiling reads as a highlight, a negative channel as a dark speck.
//
// This reads the resolved target back and counts, over RGB, what a radiance cannot be: NaN, +Inf, -Inf, and a
// finite NEGATIVE value. Alpha is left out of the verdict on purpose: it carries #114's tag, -(1 + share), and
// #145's COVERAGE_LIT_TAG of 4.0, so it is negative on every lit surface by design; its non-finite count is
// reported beside the verdict because the composite reads a NaN tag as "untagged" by its own written rule.
//
// The buffer is what renderer.readRenderTargetPixels hands back for a HalfFloat RGBA target: a Uint16Array of
// half-float BITS, rows BOTTOM-UP. Everything reported is in screen coordinates, top-down, which is the PNG's
// convention; the selftest plants a value on the bottom row and asserts it comes back at y = H - 1.
//
//   node tools/hdr-census.mjs --selftest        the decoder, the census and the verdict on known buffers
//   (CENSUS_PAGE_SRC is the same arithmetic as one expression for page.evaluate; the gates that read a live
//    target inject it rather than copy it. The module has no node import, so a purpose-built page imports
//    censusOf itself: tools/hdr-finite.html does.)

/** One IEEE 754 binary16 value from its 16 bits. -0 stays -0, which is not negative. */
export function halfToFloat(h) {
  const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
  if (e === 0) return s * f * 5.9604644775390625e-8;
  if (e === 31) return f ? NaN : s * Infinity;
  return s * Math.pow(2, e - 15) * (1 + f / 1024);
}

/**
 * The census of a resolved RGBA half-float buffer (bottom-up rows, as read back).
 * @returns {{nan:number,posInf:number,negInf:number,neg:number,pixNonFinite:number,pixNegative:number,
 *   alphaNonFinite:number,finiteMax:number,finiteMin:number,list:number[][]}} list holds [x, y] top-down,
 *   capped at `cap`; every count is exact whatever the cap.
 */
export function censusOf(raw, W, H, cap = 400) {
  const c = { nan: 0, posInf: 0, negInf: 0, neg: 0, pixNonFinite: 0, pixNegative: 0, alphaNonFinite: 0,
    finiteMax: 0, finiteMin: 0, list: [] };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = ((H - 1 - y) * W + x) * 4;
      let nf = false, ng = false;
      for (let k = 0; k < 3; k++) {
        const v = halfToFloat(raw[i + k]);
        if (Number.isNaN(v)) { c.nan++; nf = true; }
        else if (v === Infinity) { c.posInf++; nf = true; }
        else if (v === -Infinity) { c.negInf++; nf = true; }
        else {
          if (v < 0) { c.neg++; ng = true; if (v < c.finiteMin) c.finiteMin = v; }
          if (v > c.finiteMax) c.finiteMax = v;
        }
      }
      if (!Number.isFinite(halfToFloat(raw[i + 3]))) c.alphaNonFinite++;
      if (nf) c.pixNonFinite++;
      if (ng) c.pixNegative++;
      if ((nf || ng) && c.list.length < cap) c.list.push([x, y]);
    }
  }
  return c;
}

/** The checks a census has to pass, each one able to fail. */
export function verdict(c, where = '') {
  const at = (c.list ?? []).slice(0, 6).map(([x, y]) => `(${x},${y})`).join(' ');
  return [
    { name: `${where}no NaN or infinite channel in the scene target's RGB`, ok: c.pixNonFinite === 0,
      detail: `${c.pixNonFinite} px (NaN ${c.nan}, +Inf ${c.posInf}, -Inf ${c.negInf} channels)${at ? ` at ${at}` : ''}` },
    { name: `${where}no negative channel in the scene target's RGB`, ok: c.pixNegative === 0,
      detail: `${c.pixNegative} px, ${c.neg} channels, the most negative ${c.finiteMin}` },
  ];
}

/** The same arithmetic as ONE expression for page.evaluate: `(${CENSUS_PAGE_SRC})(raw, W, H, cap)`. */
export const CENSUS_PAGE_SRC = `(() => { const halfToFloat = ${halfToFloat.toString()};
  const censusOf = ${censusOf.toString()}; return censusOf; })()`;

/** binary16 bits of a float, round to nearest even; for the selftest's planted values only. */
export function floatToHalf(v) {
  if (Number.isNaN(v)) return 0x7e00;
  const s = (v < 0 || Object.is(v, -0)) ? 0x8000 : 0;
  const a = Math.abs(v);
  if (a === Infinity || a >= 65520) return s | 0x7c00;
  if (a < 6.103515625e-5) return s | Math.round(a / 5.9604644775390625e-8);
  let e = Math.floor(Math.log2(a));
  let m = Math.round((a / Math.pow(2, e) - 1) * 1024);
  if (m === 1024) { m = 0; e++; }
  return s | ((e + 15) << 10) | m;
}

// ------------------------------------------------------------------ selftest
// No `node:url` import, so the page can load this module; outside node `process` does not exist.
const IS_MAIN = typeof process !== 'undefined' && !!process.argv?.[1]
  && decodeURIComponent(new URL(import.meta.url).pathname) === process.argv[1];
if (IS_MAIN && process.argv.includes('--selftest')) {
  const checks = [];
  const check = (name, ok, detail = '') => checks.push({ name, ok: !!ok, detail });
  // The decoder, on the patterns that decide every count below.
  const known = [[0x0000, 0], [0x3c00, 1], [0xbc00, -1], [0x7bff, 65504], [0x0001, 2 ** -24], [0x4400, 4],
    [0x7c00, Infinity], [0xfc00, -Infinity]];
  check('the half decoder reads the finite and infinite patterns exactly', known.every(([h, v]) => halfToFloat(h) === v),
    known.map(([h]) => `${h.toString(16)}=${halfToFloat(h)}`).join(' '));
  check('and every NaN pattern as NaN, quiet or signalling', [0x7e00, 0x7c01, 0xfe00, 0xffff].every((h) => Number.isNaN(halfToFloat(h))));
  check('and -0 as -0, which the census must not call negative', Object.is(halfToFloat(0x8000), -0) && !(halfToFloat(0x8000) < 0));
  const round = [0, 1, -1, 0.5, 65504, -29552, 36000, 6.1e-5, 1e-7, 4300.5];
  check('the planting encoder round-trips the values the cases use', round.every((v) => {
    const r = halfToFloat(floatToHalf(v)); return Math.abs(r - v) <= Math.abs(v) * 1e-3 + 6e-8; }),
    round.map((v) => `${v}->${halfToFloat(floatToHalf(v))}`).join(' '));
  // A 4x3 clean target: finite non-negative RGB, the lit tag -1 and the covered-leaf tag 4 in alpha.
  const W = 4, H = 3;
  const clean = () => {
    const b = new Uint16Array(W * H * 4);
    for (let p = 0; p < W * H; p++) {
      b[p * 4] = floatToHalf(4300); b[p * 4 + 1] = floatToHalf(4332); b[p * 4 + 2] = floatToHalf(4276);
      b[p * 4 + 3] = floatToHalf(p % 2 ? -1 : 4);
    }
    return b;
  };
  const plant = (b, x, yTop, k, v) => { b[((H - 1 - yTop) * W + x) * 4 + k] = floatToHalf(v); return b; };
  const fails = (c) => verdict(c).some((r) => !r.ok);
  const c0 = censusOf(clean(), W, H);
  check('a clean target with negative alpha tags passes: alpha is a tag, not a radiance', !fails(c0) && c0.pixNegative === 0,
    JSON.stringify({ ...c0, list: undefined }));
  check('and a -0 in a colour channel passes', !fails(censusOf(plant(clean(), 1, 1, 2, -0), W, H)));
  const cN = censusOf(plant(clean(), 0, 0, 0, NaN), W, H);
  check('KNOWN-BAD: a NaN in red fails, and is reported where it was planted', fails(cN) && cN.nan === 1 && cN.list[0][0] === 0 && cN.list[0][1] === 0,
    JSON.stringify(cN.list));
  const cI = censusOf(plant(clean(), 3, 2, 1, Infinity), W, H);
  check('KNOWN-BAD: +Inf in green fails', fails(cI) && cI.posInf === 1);
  const cM = censusOf(plant(clean(), 2, 1, 2, -Infinity), W, H);
  check('KNOWN-BAD: -Inf in blue fails', fails(cM) && cM.negInf === 1);
  // #120's own pixel, (35968, 36000, -29552): finite, and so invisible to a NaN-only census.
  const b120 = plant(plant(plant(clean(), 1, 2, 0, 35968), 1, 2, 1, 36000), 1, 2, 2, -29552);
  const c120 = censusOf(b120, W, H);
  check('KNOWN-BAD: #120\'s pixel, finite and negative in blue, fails on the negative check alone',
    fails(c120) && c120.pixNonFinite === 0 && c120.pixNegative === 1 && c120.finiteMin < -29000,
    JSON.stringify({ ...c120, list: c120.list }));
  // Orientation: the buffer's FIRST row is the screen's LAST.
  const bo = clean(); bo[0] = floatToHalf(NaN);
  const co = censusOf(bo, W, H);
  check('the buffer is bottom-up: its first texel is reported at the bottom-left, y = H - 1', co.list[0][0] === 0 && co.list[0][1] === H - 1,
    JSON.stringify(co.list));
  const ca = censusOf(plant(clean(), 2, 0, 3, NaN), W, H);
  check('a NaN in ALPHA alone is counted and does not fail the colour verdict', !fails(ca) && ca.alphaNonFinite === 1);
  const both = censusOf(plant(plant(clean(), 1, 0, 0, NaN), 1, 0, 2, -5), W, H);
  check('a pixel both non-finite and negative counts once in each', both.pixNonFinite === 1 && both.pixNegative === 1 && both.list.length === 1);
  const many = clean(); for (let p = 0; p < W * H; p++) many[p * 4] = floatToHalf(NaN);
  const cc = censusOf(many, W, H, 5);
  check('a capped list keeps every count exact', cc.pixNonFinite === W * H && cc.list.length === 5);
  // The page expression is the same function, not a copy.
  const pageFn = (0, eval)(CENSUS_PAGE_SRC);
  const cp = pageFn(b120, W, H);
  check('CENSUS_PAGE_SRC evaluates to the same census as the module', JSON.stringify(cp) === JSON.stringify(c120));
  check('the verdict carries a fixed number of checks, whatever the input', verdict(c0).length === 2 && verdict(c120).length === 2);
  const failed = checks.filter((c) => !c.ok);
  for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.name}${c.detail ? `  ${c.detail}` : ''}`);
  console.log(`\nHDR CENSUS SELFTEST: ${failed.length ? 'FAIL' : 'PASS'} — ${checks.length} checks, ${failed.length} failed`);
  process.exit(failed.length ? 1 : 0);
}
