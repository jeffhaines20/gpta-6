// WHAT #144's BLIND REVIEWER MEASURED AGAINST THE TERM, AS AN INSTRUMENT (round 2).
//
// Round 1's back-lit leaf term was preferred slightly in the corridor and its reviewer measured two costs off
// the frames alone: far from every lamp in frame, the canopy's edge stopped being a silhouette — "36.5% of the
// near-edge leaf pixels are brighter than the sky beside them against 7.8% in the build" — and inside the
// crown the near-black cards it had removed were the other side of the same lift. This is that measurement,
// with a geometry ID pass instead of a reading of the picture, so a leaf is a leaf and the sky is the sky:
//
//   SILHOUETTE   leaf pixels with a sky pixel among their 8 neighbours (the canopy's outline against the sky),
//                at least LAMP_FAR_PX from every lamp globe a viewer can SEE in frame; the fraction of them whose
//                displayed linear luma is above the mean of the sky pixels within SKY_R of them (at least SKY_MIN).
//                "Can see" is in frame AND not hidden: the corridor at night projects 694 globe centres into the
//                frame, most of them behind buildings and crowns, and 450 px round every one of them is the whole
//                frame — and a globe behind a crown is the light that lifts it, not a lamp a viewer can point to.
//   NEAR-BLACK   8 x 8 tiles of the frame's own grid that are crown (at least CROWN_MIN of the 64 pixels leaf);
//                the count whose leaf pixels' mean max channel is under NEAR_BLACK (sRGB bytes), and the share
//                of crown leaf pixels with every channel under it.
//
//   node tools/leaf-silhouette.mjs --selftest     the instrument and the verdict on synthetic frames, no browser
//   node tools/leaf-silhouette.mjs [--json FILE]  the district at corridor and fivepoints night, ONE page load:
//                                                 the build (k 0), round 1's k (demo) and round 2's (on), then the
//                                                 build again as the control, every arm the same frame
//   node tools/leaf-silhouette.mjs --remeasure DIR  the same verdict off a run's saved frames, masks and lamps, with
//                                                 this file's measure() — so a fix to the instrument re-reads the
//                                                 frames it was wrong about without another page load
//
// THESE ARE CHECKS, NOT TARGETS. The verdict asserts what the derivation already says — the term only adds
// light and adds it in proportion to k, so the silhouette cost is ordered by k and the near-black count by its
// inverse — plus that the subject is in frame and the control registers. The numbers themselves are printed
// and recorded (docs/BACKLOG.md #144), and nothing here is a threshold k was tuned to clear.
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const IS_MAIN = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const SELFTEST = IS_MAIN && process.argv.includes('--selftest');
const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d;
};

/** The reviewer's own distance ("450 px or more from any lamp in frame"), and the sky window round an edge. */
export const LAMP_FAR_PX = 450;
export const SKY_R = 3, SKY_MIN = 3;
/** "every channel under 8" (the reviewer's blotch statistic), on the frame's own 8 x 8 grid. */
export const TILE = 8, CROWN_MIN = 48, NEAR_BLACK = 8;
/** Pixel classes in the ID mask. GLOBE is a sample point on a globe that survived the depth test: not sky, not leaf. */
export const SKY = 0, LEAF = 1, OTHER = 2, GLOBE = 3;
/**
 * A TIE IS NOT BRIGHTER. The sky's mean is a float sum divided by its count, and n identical lumas summed and
 * divided can land an ulp under the value itself, so a leaf at exactly the sky's level read brighter (the
 * selftest's staircase: 40 of 40, before this). At night in 8 bits a dark leaf and a dark sky share bytes all
 * the time. The tolerance is far under any real difference: the smallest step between two distinct byte triples
 * is one level of blue at black, 0.0722 x 3.04e-4 = 2.2e-5 of linear luma, 22,000 times this.
 */
export const TIE_EPS = 1e-9;

const DEC = new Float64Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; DEC[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }

/**
 * Measure one displayed frame against its ID mask.
 * @param {{W:number, H:number, ch:number, px:Uint8Array|Buffer, cls:Uint8Array, lamps:number[][]}} f
 *   px is the frame top-down at `ch` bytes a pixel (readPNG's `channels`: 3 for these screenshots), cls one
 *   class a pixel, lamps the projected centres of the globes a viewer can see (visibleGlobes).
 */
export function measure(f) {
  const { W, H, ch, px, cls, lamps } = f;
  if (!(Number.isInteger(W) && Number.isInteger(H) && W > 0 && H > 0)) throw new Error(`leaf-silhouette: bad frame size ${W} x ${H}`);
  if (!(ch === 3 || ch === 4)) throw new Error(`leaf-silhouette: ${ch} channels`);
  // A stride that does not divide the buffer is the 3-against-4 misread CLAUDE.md records: refuse it.
  if (!px || px.length !== W * H * ch) throw new Error(`leaf-silhouette: ${px?.length} bytes is not ${W} x ${H} x ${ch}`);
  if (!cls || cls.length !== W * H) throw new Error(`leaf-silhouette: the mask is ${cls?.length} pixels, not ${W * H}`);
  if (!Array.isArray(lamps) || !lamps.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) {
    throw new Error('leaf-silhouette: the lamps are not a list of finite [x, y]');
  }
  const lum = (i) => 0.2126 * DEC[px[i * ch]] + 0.7152 * DEC[px[i * ch + 1]] + 0.0722 * DEC[px[i * ch + 2]];
  const far2 = LAMP_FAR_PX * LAMP_FAR_PX;
  const farFromLamps = (x, y) => lamps.every(([lx, ly]) => (x + 0.5 - lx) ** 2 + (y + 0.5 - ly) ** 2 >= far2);
  let edge = 0, edgeFar = 0, brighter = 0, thin = 0, ratioSum = 0;
  const ratios = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (cls[i] !== LEAF) continue;
    let touches = false;
    for (let dy = -1; dy <= 1 && !touches; dy++) for (let dx = -1; dx <= 1 && !touches; dx++) {
      const xx = x + dx, yy = y + dy;
      if ((dx || dy) && xx >= 0 && yy >= 0 && xx < W && yy < H && cls[yy * W + xx] === SKY) touches = true;
    }
    if (!touches) continue;
    edge++;
    if (!farFromLamps(x, y)) continue;
    let s = 0, n = 0;
    for (let dy = -SKY_R; dy <= SKY_R; dy++) for (let dx = -SKY_R; dx <= SKY_R; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const j = yy * W + xx;
      if (cls[j] === SKY) { s += lum(j); n++; }
    }
    if (n < SKY_MIN) { thin++; continue; }
    edgeFar++;
    const sky = s / n, L = lum(i);
    if (!Number.isFinite(sky) || !Number.isFinite(L)) throw new Error(`leaf-silhouette: a non-finite luma at (${x}, ${y})`);
    if (L > sky + TIE_EPS) brighter++;
    if (sky > 0) { ratios.push(L / sky); ratioSum += L / sky; }
  }
  ratios.sort((a, b) => a - b);
  const q = (p) => (ratios.length ? ratios[Math.min(ratios.length - 1, Math.floor(p * ratios.length))] : null);
  // the crown tiles
  let crown = 0, nearBlack = 0, crownLeaf = 0, under = 0;
  for (let ty = 0; ty + TILE <= H; ty += TILE) for (let tx = 0; tx + TILE <= W; tx += TILE) {
    let nLeaf = 0, sumMax = 0, nUnder = 0;
    for (let y = ty; y < ty + TILE; y++) for (let x = tx; x < tx + TILE; x++) {
      const i = y * W + x;
      if (cls[i] !== LEAF) continue;
      nLeaf++;
      const m = Math.max(px[i * ch], px[i * ch + 1], px[i * ch + 2]);
      sumMax += m;
      if (m < NEAR_BLACK) nUnder++;
    }
    if (nLeaf < CROWN_MIN) continue;
    crown++;
    crownLeaf += nLeaf;
    under += nUnder;
    if (sumMax / nLeaf < NEAR_BLACK) nearBlack++;
  }
  return {
    silhouette: { edge, far: edgeFar, thin, brighter, frac: edgeFar ? brighter / edgeFar : null,
      ratio: { p10: q(0.1), p50: q(0.5), p90: q(0.9) } },
    tiles: { crown, nearBlack, crownLeaf, under8: crownLeaf ? under / crownLeaf : null },
  };
}

/**
 * THE GLOBES A VIEWER CAN SEE, off the mask's GLOBE pixels. The page draws five one-pixel points on each globe whose
 * centre projects into the frame — on its sphere toward the eye, at the centre and 0.6 r up, down, left and right —
 * against the depth of everything else, writing none; a globe is visible if any of its points survived. A sample is
 * read at its own pixel or one beside it, because a window position exactly on a pixel edge rounds the rasteriser's
 * way and the page projects in doubles where the GPU does not. Two globes within a pixel of each other can share a
 * marker, and that cannot move the far set: their exclusion circles are the same circle.
 * @param {{samples:number[][]}[]} globes  samples in top-down pixel coordinates
 */
export function visibleGlobes(globes, cls, W, H) {
  if (!Array.isArray(globes)) throw new Error('leaf-silhouette: the globes are not a list');
  if (!cls || cls.length !== W * H) throw new Error(`leaf-silhouette: the mask is ${cls?.length} pixels, not ${W * H}`);
  return globes.filter((g) => {
    if (!g || !Array.isArray(g.samples) || !g.samples.length) throw new Error(`leaf-silhouette: globe ${g?.lamp}/${g?.globe} has no sample points`);
    return g.samples.some(([x, y]) => {
      if (!Number.isInteger(x) || !Number.isInteger(y)) throw new Error(`leaf-silhouette: a sample at (${x}, ${y}) is not a pixel`);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < W && yy < H && cls[yy * W + xx] === GLOBE) return true;
      }
      return false;
    });
  });
}

/** Pixels two frames differ on (any channel), and how many of those are a leaf pixel or within `r` px of one. */
export function moved(a, b, W, H, ch, cls, r = 2) {
  if (a.length !== b.length || a.length !== W * H * ch) throw new Error('leaf-silhouette: frames of different sizes');
  let n = 0, nearLeaf = 0, maxD = 0;
  for (let i = 0; i < W * H; i++) {
    let d = 0;
    for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a[i * ch + c] - b[i * ch + c]));
    if (!d) continue;
    n++;
    maxD = Math.max(maxD, d);
    const x = i % W, y = (i / W) | 0;
    let near = false;
    for (let dy = -r; dy <= r && !near; dy++) for (let dx = -r; dx <= r && !near; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H && cls[yy * W + xx] === LEAF) near = true;
    }
    if (near) nearLeaf++;
  }
  return { n, nearLeaf, maxD };
}

export const FRAMINGS = ['corridor', 'fivepoints'];
/**
 * WHERE THE SILHOUETTE COST IS ASSERTED: the corridor, where the reviewer measured it. The first verdict asked for it
 * at both framings and failed at fivepoints for want of a subject: not one outline leaf against the sky there is
 * 450 px from the 29 globes a viewer can see (0 far outline pixels), which is what "the canopy far from every lamp"
 * comes to in that frame, and an ordering over nothing orders nothing. Fivepoints keeps the crown tiles, the lamps,
 * the arms and the control.
 */
export const SILHOUETTE_FRAMINGS = Object.freeze(['corridor']);
/** The reviewer's own card, corridor night: "one card at 447..547, 137..217 reads 1.02x the sky against 0.38x". */
export const REVIEWER_CARD = Object.freeze({ framing: 'corridor', box: Object.freeze([447, 137, 547, 217]) });

/**
 * The reviewer's card statistic, registered to their frame: the median displayed linear luma of the box's leaf pixels
 * over the median of its sky pixels, both classes by the mask. The box is inclusive, in the frame's own pixels.
 */
export function boxRatio(f, box) {
  const { W, H, ch, px, cls } = f;
  if (!px || px.length !== W * H * ch) throw new Error(`leaf-silhouette: ${px?.length} bytes is not ${W} x ${H} x ${ch}`);
  if (!cls || cls.length !== W * H) throw new Error(`leaf-silhouette: the mask is ${cls?.length} pixels, not ${W * H}`);
  const [x0, y0, x1, y1] = box ?? [];
  if (![x0, y0, x1, y1].every(Number.isInteger) || x0 < 0 || y0 < 0 || x1 >= W || y1 >= H || x1 < x0 || y1 < y0) {
    throw new Error(`leaf-silhouette: the box ${JSON.stringify(box)} is not inside ${W} x ${H}`);
  }
  const leaf = [], sky = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x;
    const L = 0.2126 * DEC[px[i * ch]] + 0.7152 * DEC[px[i * ch + 1]] + 0.0722 * DEC[px[i * ch + 2]];
    if (cls[i] === LEAF) leaf.push(L); else if (cls[i] === SKY) sky.push(L);
  }
  const med = (a) => { if (!a.length) return null; a.sort((p, q) => p - q); return a[Math.floor(a.length / 2)]; };
  const l = med(leaf), sk = med(sky);
  return { nLeaf: leaf.length, nSky: sky.length, leaf: l, sky: sk, ratio: l != null && sk > 0 ? l / sk : null };
}
/** The arms, in the order the page shoots them: the build, round 1's k, round 2's, and the build again. */
export const ARMS = Object.freeze([
  { name: 'build', k: 0 }, { name: 'round1', k: 'demo' }, { name: 'species', k: 'on' }, { name: 'control', k: 0 },
]);
export const MIN_EDGE = 200, MIN_TILES = 50;

/** THE VERDICT: one list of the same length for every report, every check failing rather than vanishing. */
export function verdict(rep) {
  const out = [];
  const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
  const r = rep && typeof rep === 'object' ? rep : {};
  const boot = r.boot && r.boot.value;
  check('the page boots with the term OFF on every species (the build is the arm the others are measured against)',
    !!boot && ['oak', 'queen', 'sabal'].every((s) => boot[s] === 0), `${JSON.stringify(boot)}`);
  const fin = (v) => Number.isFinite(v);
  for (const name of FRAMINGS) {
    const fr = (r.framings && r.framings[name]) || {};
    const a = fr.arms || {};
    const S = (k) => (a[k] && a[k].silhouette) || {}, T = (k) => (a[k] && a[k].tiles) || {};
    const set = (k) => (a[k] && a[k].set) || {};
    const sil = SILHOUETTE_FRAMINGS.includes(name);
    check(`${name}: the subject is in frame — ${sil ? `at least ${MIN_EDGE} outline leaf pixels against the sky ${LAMP_FAR_PX} px from every lamp, ` : ''}${MIN_TILES} crown tiles, a lamp`,
      (!sil || (fin(S('build').far) && S('build').far >= MIN_EDGE)) && fin(T('build').crown) && T('build').crown >= MIN_TILES && fin(fr.lamps) && fr.lamps >= 1,
      `${S('build').far} far outline pixels (of ${S('build').edge} against the sky), ${T('build').crown} crown tiles, ${fr.lamps} lamp globes a viewer can see`);
    check(`${name}: the lamps are the globes a viewer can see — at least one, and fewer than every globe whose centre projects into the frame (the occlusion test is not a no-op)`,
      fin(fr.lamps) && fin(fr.lampsAll) && fr.lamps >= 1 && fr.lamps < fr.lampsAll,
      `${fr.lamps} visible of ${fr.lampsAll} in frame, ${fr.lampsLit} of them on a lamp holding a light`);
    check(`${name}: one frame — the control (the build again, shot last) is byte-identical to the first build arm`,
      fr.control && fr.control.n === 0, `${fr.control?.n} pixels differ, max ${fr.control?.maxD}`);
    check(`${name}: every arm landed — round 1's k is 0.905 on all three species and round 2's one k per species, read back off the material`,
      set('round1').value && ['oak', 'queen', 'sabal'].every((s) => set('round1').value[s] === 0.905)
        && set('species').value && new Set(['oak', 'queen', 'sabal'].map((s) => set('species').value[s])).size === 3
        && ['oak', 'queen', 'sabal'].every((s) => set('species').value[s] > 0 && set('build').value?.[s] === 0 && set('control').value?.[s] === 0),
      `round1 ${JSON.stringify(set('round1').value)}, species ${JSON.stringify(set('species').value)}`);
    const f0 = S('build').frac, f1 = S('round1').frac, f2 = S('species').frac;
    const card = (k) => fr.card?.[k]?.ratio;
    if (sil) check(`${name}: the silhouette cost is ordered by k — far from every lamp, no more outline leaves above the sky at round 2's k than at round 1's, and no fewer than in the build`,
      fin(f0) && fin(f1) && fin(f2) && f0 <= f2 && f2 <= f1 && f1 > f0,
      `brighter than the sky beside them: build ${fin(f0) ? (f0 * 100).toFixed(2) : '-'}%, round 2 ${fin(f2) ? (f2 * 100).toFixed(2) : '-'}%, round 1 ${fin(f1) ? (f1 * 100).toFixed(2) : '-'}%`
        + ` (of ${S('build').far}); median leaf / sky ${S('build').ratio?.p50?.toFixed(3)} / ${S('species').ratio?.p50?.toFixed(3)} / ${S('round1').ratio?.p50?.toFixed(3)}`
        + (fr.card ? `; the reviewer's card ${card('build')?.toFixed(3)}x / ${card('species')?.toFixed(3)}x / ${card('round1')?.toFixed(3)}x the sky` : ''));
    const n0 = T('build').nearBlack, n1 = T('round1').nearBlack, n2 = T('species').nearBlack;
    check(`${name}: the near-black crown tiles are ordered the other way — the term only lifts, so no more of them at round 2's k than in the build, and no fewer than at round 1's`,
      fin(n0) && fin(n1) && fin(n2) && n1 <= n2 && n2 <= n0 && T('build').crown === T('species').crown && T('build').crown === T('round1').crown,
      `near-black of ${T('build').crown} crown tiles: build ${n0}, round 2 ${n2}, round 1 ${n1}; leaf pixels with every channel under 8:`
        + ` ${[T('build'), T('species'), T('round1')].map((t) => (fin(t.under8) ? (t.under8 * 100).toFixed(1) + '%' : '-')).join(' / ')}`);
  }
  return out;
}

/** A report shaped like the page's, every check passing. */
export function goodReport() {
  const s = (frac, p50) => ({ edge: 9000, far: 3000, thin: 40, brighter: Math.round(frac * 3000), frac, ratio: { p10: p50 / 3, p50, p90: p50 * 2 } });
  const t = (nb, u) => ({ crown: 239, nearBlack: nb, crownLeaf: 239 * 60, under8: u });
  const V = (k) => ({ value: typeof k === 'number' ? { oak: k, queen: k, sabal: k } : k });
  const fr = () => ({ lamps: 6, lampsAll: 40, lampsLit: 4, control: { n: 0, nearLeaf: 0, maxD: 0 },
    card: { build: { ratio: 0.38 }, round1: { ratio: 1.02 }, species: { ratio: 0.7 }, control: { ratio: 0.38 } }, arms: {
    build: { set: V(0), silhouette: s(0.078, 0.38), tiles: t(11, 0.182) },
    round1: { set: V(0.905), silhouette: s(0.365, 1.02), tiles: t(1, 0.127) },
    species: { set: V({ oak: 0.45, queen: 0.637, sabal: 0.288 }), silhouette: s(0.2, 0.7), tiles: t(4, 0.15) },
    control: { set: V(0), silhouette: s(0.078, 0.38), tiles: t(11, 0.182) } } });
  return { boot: { value: { oak: 0, queen: 0, sabal: 0 } }, framings: { corridor: fr(), fivepoints: fr() } };
}

if (SELFTEST) {
  const results = [];
  const t = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
  // ---- THE INSTRUMENT on synthetic frames whose answer is known by construction.
  const W = 1200, H = 400, ch = 3;
  const mk = () => ({ W, H, ch, px: new Uint8Array(W * H * ch), cls: new Uint8Array(W * H), lamps: [] });
  const paint = (f, x0, y0, x1, y1, c, rgb) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * W + x; f.cls[i] = c; f.px.set(rgb, i * ch); }
  };
  // sky rows 0..99 at byte 20, a canopy below it at 10 on the left half and 40 on the right, a building under it
  const f = mk();
  paint(f, 0, 0, W, 100, SKY, [20, 20, 20]);
  paint(f, 0, 100, W / 2, 300, LEAF, [10, 10, 10]);
  paint(f, W / 2, 100, W, 300, LEAF, [40, 40, 40]);
  paint(f, 0, 300, W, H, OTHER, [60, 60, 60]);
  const m0 = measure(f);
  // the outline: the canopy's first row touches the sky (row 100, all 1200 columns); its other edges touch the
  // building, which is not sky and must not count
  t('the outline is the leaf pixels with a sky neighbour, and a building neighbour is not one', m0.silhouette.edge === W && m0.silhouette.far === W,
    `${m0.silhouette.edge} outline pixels, ${m0.silhouette.far} far (want ${W} and ${W}, no lamps)`);
  t('half of them are brighter than the sky beside them, exactly', m0.silhouette.brighter === W / 2 && Math.abs(m0.silhouette.frac - 0.5) < 1e-12,
    `${m0.silhouette.brighter} of ${m0.silhouette.far}`);
  // a lamp at (300, 50): every outline pixel within 450 px of it is excluded, counted off the same geometry
  const fl = { ...f, lamps: [[300, 50]] };
  const m1 = measure(fl);
  let wantFar = 0, wantBright = 0;
  for (let x = 0; x < W; x++) if ((x + 0.5 - 300) ** 2 + (100.5 - 50) ** 2 >= 450 * 450) { wantFar++; if (x >= W / 2) wantBright++; }
  t(`a lamp in frame removes every outline pixel within ${LAMP_FAR_PX} px of it, and only those`, m1.silhouette.far === wantFar && m1.silhouette.brighter === wantBright,
    `${m1.silhouette.far} far (want ${wantFar}), ${m1.silhouette.brighter} brighter (want ${wantBright})`);
  // the 8-neighbourhood and the strict comparison: a staircase of leaf touching the sky only at its corners is
  // outline, and a leaf at exactly the sky's level is not brighter than it
  const d = mk();
  paint(d, 0, 0, W, H, SKY, [20, 20, 20]);
  for (let k = 0; k < 40; k++) paint(d, 600 + k, 100 + k, 601 + k, 101 + k, LEAF, [20, 20, 20]);
  for (let k = 0; k < 40; k++) paint(d, 601 + k, 100 + k, 602 + k, 101 + k, OTHER, [20, 20, 20]);
  for (let k = 0; k < 40; k++) paint(d, 600 + k, 101 + k, 601 + k, 102 + k, OTHER, [20, 20, 20]);
  // each leaf pixel's 4-neighbours are OTHER right and below and the previous step's OTHER left and above; its
  // diagonals (up-right and down-left) are sky, except where the staircase's own pixels sit
  const md = measure(d);
  let diagOnly = 0;
  for (let k = 0; k < 40; k++) {
    const x = 600 + k, y = 100 + k;
    const four = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some(([a, b]) => d.cls[b * W + a] === SKY);
    const eight = [[x + 1, y - 1], [x - 1, y + 1], [x + 1, y + 1], [x - 1, y - 1]].some(([a, b]) => d.cls[b * W + a] === SKY) || four;
    if (eight && !four) diagOnly++;
  }
  t('a leaf that touches the sky only at a corner is outline too (the 8-neighbourhood, not the 4)', md.silhouette.edge === 40 && diagOnly >= 38,
    `${md.silhouette.edge} outline pixels of 40, ${diagOnly} of them by a corner alone`);
  t('and a leaf at exactly the sky\'s own level is not brighter than it (the comparison is strict)', md.silhouette.far === 40 && md.silhouette.brighter === 0,
    `${md.silhouette.brighter} of ${md.silhouette.far} read brighter`);
  // the sky window: a lone leaf pixel in the sky has 48 sky neighbours; a leaf pixel whose window holds two sky pixels is thin
  const g = mk();
  paint(g, 0, 0, W, H, OTHER, [5, 5, 5]);
  paint(g, 100, 100, 101, 101, LEAF, [30, 30, 30]);
  paint(g, 99, 99, 100, 100, SKY, [10, 10, 10]); paint(g, 101, 101, 102, 102, SKY, [10, 10, 10]);
  const mg = measure(g);
  t(`an outline pixel with fewer than ${SKY_MIN} sky pixels in its window is set aside as thin, not judged`, mg.silhouette.edge === 1 && mg.silhouette.thin === 1 && mg.silhouette.far === 0 && mg.silhouette.frac === null,
    JSON.stringify(mg.silhouette));
  // the tiles: a 10 x 5 block of crown tiles, three of them near-black, one exactly at the bound (not near-black)
  const h = mk();
  paint(h, 0, 0, W, H, SKY, [30, 30, 30]);
  paint(h, 80, 80, 160, 120, LEAF, [50, 60, 40]);
  for (const [tx, ty, v] of [[80, 80, 5], [88, 96, 7], [152, 112, 0], [120, 104, NEAR_BLACK]]) paint(h, tx, ty, tx + 8, ty + 8, LEAF, [v, v, v]);
  // a tile 47 leaf pixels of 64, under the crown bound, black: not a crown tile, so not counted at all
  paint(h, 400, 200, 408, 208, SKY, [0, 0, 0]);
  for (let k = 0; k < 47; k++) paint(h, 400 + (k % 8), 200 + ((k / 8) | 0), 401 + (k % 8), 201 + ((k / 8) | 0), LEAF, [0, 0, 0]);
  const mh = measure(h);
  t('the crown tiles are the 8 x 8 tiles at least 48 of 64 leaf, and three are near-black (the one AT the bound is not)', mh.tiles.crown === 50 && mh.tiles.nearBlack === 3,
    `${mh.tiles.crown} crown tiles (want 50), ${mh.tiles.nearBlack} near-black (want 3)`);
  t('the share of crown leaf pixels with every channel under 8 is three tiles of fifty', Math.abs(mh.tiles.under8 - (3 * 64) / (50 * 64)) < 1e-12, `${mh.tiles.under8}`);
  // the frame read at the wrong stride, or a mask of the wrong size, throws rather than reading
  let threw = 0;
  try { measure({ ...f, ch: 4 }); } catch { threw++; }
  try { measure({ ...f, cls: new Uint8Array(10) }); } catch { threw++; }
  try { measure({ ...f, lamps: [[NaN, 3]] }); } catch { threw++; }
  t('KNOWN-BAD: a 3-channel frame read at a 4-byte stride, a mask of the wrong size and a non-finite lamp all throw', threw === 3, `${threw} of 3 threw`);
  // a frame where the term lifted the dim canopy over the sky reads that, and a darkening reads the other way
  const lifted = { ...f, px: f.px.map((v, i) => (f.cls[(i / ch) | 0] === LEAF ? Math.min(255, v + 15) : v)) };
  const ml = measure(lifted);
  t('the instrument moves with the quantity: lifting every leaf by 15 levels puts the dim half over the sky too', ml.silhouette.brighter === W && m0.silhouette.brighter === W / 2,
    `${m0.silhouette.brighter} -> ${ml.silhouette.brighter}`);
  const mv = moved(f.px, lifted.px, W, H, ch, f.cls, 0);
  t('and the frames differ on exactly the leaf pixels, all of them leaf', mv.n === W * 200 && mv.nearLeaf === mv.n && mv.maxD === 15, JSON.stringify(mv));
  // a globe is not sky: under a run of GLOBE pixels the leaves lose their outline
  const fg = { ...f, cls: f.cls.slice() };
  for (let x = 0; x < 10; x++) fg.cls[99 * W + x] = GLOBE;
  const mgl = measure(fg);
  t('a globe pixel is not sky: the leaves under a ten-pixel globe are no longer outline (x 0..8; x 9 still sees the sky at a corner)',
    mgl.silhouette.edge === W - 9, `${mgl.silhouette.edge} outline pixels (want ${W - 9})`);
  // ---- the reviewer's card: median leaf over median sky inside a box, by the mask
  const card = boxRatio(f, [600, 90, 609, 109]);
  t('the card statistic is the median leaf luma over the median sky luma inside the box, each class by the mask',
    card.nLeaf === 100 && card.nSky === 100 && Math.abs(card.ratio - DEC[40] / DEC[20]) < 1e-12, JSON.stringify(card));
  let cthrew = 0;
  try { boxRatio(f, [1190, 0, 1200, 10]); } catch { cthrew++; }
  try { boxRatio({ ...f, ch: 4 }, [0, 0, 9, 9]); } catch { cthrew++; }
  t('KNOWN-BAD: a box off the frame and a frame read at the wrong stride both throw; a box with no sky reads no ratio',
    cthrew === 2 && boxRatio(f, [0, 150, 9, 159]).ratio === null, `${cthrew} of 2 threw`);
  // ---- WHICH GLOBES COUNT: the ones a viewer can see, off the mask's GLOBE pixels
  const gm = new Uint8Array(W * H);
  const mark = (x, y) => { gm[y * W + x] = GLOBE; };
  const five = (x, y) => [[x, y], [x + 2, y], [x - 2, y], [x, y - 2], [x, y + 2]];
  const gl = [
    { lamp: 1, samples: five(100, 100) },  // its centre survives
    { lamp: 2, samples: five(300, 100) },  // only its left sample survives: partly hidden is still in sight
    { lamp: 3, samples: five(500, 100) },  // nothing survives: hidden
    { lamp: 4, samples: five(700, 100) },  // a marker one pixel off its centre sample (the rasteriser's rounding)
    { lamp: 5, samples: five(900, 100) },  // markers two pixels off every sample: hidden
    { lamp: 6, samples: five(0, 0) },      // on the frame's corner, two samples outside it
  ];
  mark(100, 100); mark(298, 100); mark(701, 101); mark(904, 100); mark(900, 104); mark(0, 0);
  const seen = visibleGlobes(gl, gm, W, H).map((g) => g.lamp);
  t('a globe is in sight if any of its five points survived, read at its pixel or one beside it, and hidden otherwise',
    JSON.stringify(seen) === JSON.stringify([1, 2, 4, 6]), `visible ${JSON.stringify(seen)} (want [1,2,4,6])`);
  let gthrew = 0;
  try { visibleGlobes([{ lamp: 7, samples: [[10.5, 3]] }], gm, W, H); } catch { gthrew++; }
  try { visibleGlobes([{ lamp: 8, samples: [] }], gm, W, H); } catch { gthrew++; }
  try { visibleGlobes(gl, new Uint8Array(5), W, H); } catch { gthrew++; }
  t('KNOWN-BAD: a sample that is not a pixel, a globe with no samples and a mask of the wrong size all throw', gthrew === 3, `${gthrew} of 3 threw`);
  // ---- THE VERDICT on doctored reports
  const good = goodReport();
  const vg = verdict(good);
  const N = 1 + FRAMINGS.length * 5 + SILHOUETTE_FRAMINGS.length;
  t('the shipped build\'s numbers pass every check', vg.every((c) => c.ok), vg.filter((c) => !c.ok).map((c) => c.name).join(' | '));
  t(`the verdict has ${N} checks on a good report, and the same on an EMPTY one, every one failing`,
    vg.length === N && verdict({}).length === N && verdict({}).every((c) => !c.ok) && verdict(null).length === N, `${vg.length} / ${verdict({}).length}`);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const bad = (label, mut, expect) => {
    const r = clone(good); mut(r);
    const failed = verdict(r).filter((c) => !c.ok).map((c) => c.name);
    t(`KNOWN-BAD ${label}`, expect.every((e) => failed.some((x) => x.includes(e))) && failed.every((x) => expect.some((e) => x.includes(e))), `failed: ${failed.join(' | ') || 'nothing'}`);
  };
  const both = (fn) => (r) => FRAMINGS.forEach((n) => fn(r.framings[n]));
  bad('the page boots with the term on', (r) => { r.boot.value = { oak: 0.45, queen: 0.637, sabal: 0.288 }; }, ['boots with the term OFF']);
  bad('no outline far from the lamps (an empty subject cannot pass the ordering)', both((fr) => { for (const a of Object.values(fr.arms)) { a.silhouette.far = 0; a.silhouette.frac = null; } }),
    ['corridor: the subject is in frame', 'corridor: the silhouette cost']);
  bad('fivepoints with no far outline passes, which is the frame the district has: the verdict asks for none there',
    (r) => { for (const a of Object.values(r.framings.fivepoints.arms)) { a.silhouette.far = 0; a.silhouette.frac = null; } }, []);
  bad('the frame moved between the build and its control (traffic, a cloud, a streamed chunk)', both((fr) => { fr.control.n = 412; }), ['one frame']);
  bad('the occlusion test is a no-op (every globe whose centre is in frame counted as one a viewer can see)', both((fr) => { fr.lamps = fr.lampsAll; }), ['lamps are the globes']);
  bad('no globe in sight', both((fr) => { fr.lamps = 0; }), ['subject is in frame', 'lamps are the globes']);
  bad('round 2\'s arm landed one k on all three species', both((fr) => { fr.arms.species.set.value = { oak: 0.45, queen: 0.45, sabal: 0.45 }; }), ['every arm landed']);
  bad('round 2 costs MORE silhouette than round 1 (a k above the demonstration leaf\'s)', both((fr) => { fr.arms.species.silhouette.frac = 0.5; }), ['silhouette cost']);
  bad('the term darkened the outline (a sign flipped)', both((fr) => { fr.arms.species.silhouette.frac = 0.01; }), ['silhouette cost']);
  bad('round 1 moved nothing (the instrument cannot see the quantity)', both((fr) => { fr.arms.round1.silhouette.frac = fr.arms.build.silhouette.frac; fr.arms.species.silhouette.frac = fr.arms.build.silhouette.frac; }), ['silhouette cost']);
  bad('more near-black tiles with the term than without', both((fr) => { fr.arms.species.tiles.nearBlack = 14; }), ['near-black crown tiles']);
  bad('the arms counted different crowns', both((fr) => { fr.arms.species.tiles.crown = 200; }), ['near-black crown tiles']);
  bad('a non-finite fraction (NaN fails every comparison silently)', both((fr) => { fr.arms.round1.silhouette.frac = NaN; }), ['silhouette cost']);
  const failedN = results.filter((x) => !x.ok).length;
  console.log(`LEAF SILHOUETTE SELFTEST: ${failedN ? 'FAIL' : 'PASS'} — ${results.length} checks, ${failedN} failed`);
  process.exit(failedN ? 1 : 0);
}

const REMEASURE = IS_MAIN && !SELFTEST ? arg('remeasure', null) : null;
if (REMEASURE) {
  const { readPNG } = await import('./png.mjs');
  const rep = JSON.parse(fs.readFileSync(`${REMEASURE}/leaf-silhouette.json`, 'utf8'));
  for (const name of FRAMINGS) {
    const fr = rep.framings[name];
    if (!fr) continue;
    const cls = new Uint8Array(fs.readFileSync(`${REMEASURE}/mask-${name}-night.bin`));
    const frames = {};
    for (const arm of ARMS) {
      const a = fr.arms[arm.name];
      const img = readPNG(`${REMEASURE}/${a.file.split('/').pop()}`);
      frames[arm.name] = img;
      Object.assign(a, measure({ W: img.width, H: img.height, ch: img.channels, px: img.data, cls, lamps: fr.lampPx.map(([x, y]) => [x, y]) }));
      if (REVIEWER_CARD.framing === name) (fr.card ??= {})[arm.name] = boxRatio({ W: img.width, H: img.height, ch: img.channels, px: img.data, cls }, REVIEWER_CARD.box);
      console.log(`  ${name} ${arm.name.padEnd(8)}: outline leaves above the sky ${a.silhouette.brighter} of ${a.silhouette.far}`
        + ` (${a.silhouette.frac == null ? '-' : (a.silhouette.frac * 100).toFixed(2)}%), leaf/sky p50 ${a.silhouette.ratio.p50?.toFixed(3)};`
        + ` near-black ${a.tiles.nearBlack} of ${a.tiles.crown} crown tiles, ${(a.tiles.under8 * 100).toFixed(1)}% of crown leaf under 8`
        + (fr.card?.[arm.name] ? `; the reviewer's card ${fr.card[arm.name].ratio?.toFixed(3)}x the sky (${fr.card[arm.name].nLeaf} leaf, ${fr.card[arm.name].nSky} sky)` : ''));
    }
    const W = frames.build.width, H = frames.build.height, ch = frames.build.channels;
    fr.control = moved(frames.build.data, frames.control.data, W, H, ch, cls);
  }
  const v = verdict(rep);
  for (const c of v) console.log(`  ${c.ok ? 'ok  ' : 'FAIL'} ${c.name}  ${c.detail}`);
  const failed = v.filter((c) => !c.ok).length;
  console.log(`LEAF SILHOUETTE (re-measured off ${REMEASURE}): ${failed ? 'FAIL' : 'PASS'} — ${v.length} checks, ${failed} failed`);
  const json = arg('json', null);
  if (json) fs.writeFileSync(json, JSON.stringify(rep, null, 1));
  process.exit(failed ? 1 : 0);
}

if (IS_MAIN && !SELFTEST) {
  const { chromium } = await import('playwright');
  const { launchOptions } = await import('./browser.mjs');
  const { ensureServer } = await import('./serve.mjs');
  const { HERO_FRAMINGS, FRAME_SETTLE, settleFrames, placeHeroCam } = await import('./hero-cams.mjs');
  const { readPNG } = await import('./png.mjs');
  const PORT = Number(process.env.SILHOUETTE_PORT ?? arg('port', 8307));
  const OUT = arg('out', process.env.SILHOUETTE_OUT ?? 'docs/leaf-silhouette');
  const SHOT_TIMEOUT = Number(process.env.SILHOUETTE_SHOT_TIMEOUT ?? 1800000);
  fs.mkdirSync(OUT, { recursive: true });
  const t0 = Date.now();
  await ensureServer(PORT);
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // as hero-shots and canopy-arms shoot it: no fleet, no crowd, the clouds frozen, the HUD hidden
  await page.goto(`http://127.0.0.1:${PORT}/district/?traffic=0`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__district && window.__district.frames > 5, null, { timeout: 1800000 });
  await page.addStyleTag({ content: '#attr{display:none!important} #hud,.pv-hud{display:none!important}' });
  await page.evaluate(() => __district.freezeClouds && __district.freezeClouds(20));
  await page.evaluate(() => __district.setPedestrians(0));
  await settleFrames(page, FRAME_SETTLE, 'pedestrians 0');
  const boot = await page.evaluate(() => __district.leafTransmit());
  console.log(`booted in ${((Date.now() - t0) / 1000).toFixed(0)} s; the term at boot ${JSON.stringify(boot.value)}`);
  // ---- the in-page ID pass: sky 0, leaf 1, everything else 2, against the district's own depth
  await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.min.js');
    const SF = await import('/src/streetfurniture.js');
    const K = SF.__kit, D = __district, F = D.furniture, R = D.renderer, scene = D.scene;
    const propSet = new Set(F.propMeshes);
    window.__sil = {
      mask() {
        const cam = D.camera; cam.updateMatrixWorld();
        const W = innerWidth, H = innerHeight;
        const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        // EVERY SURFACE AS THE RENDER DRAWS IT. A flat stand-in per (side, polygon offset) of the material it replaces:
        // the props and the foliage are single-sided, and a leaf clump or a frond is a closed pillow or wedge with
        // holes cut through it, so drawing its inner faces fills holes the render shows the sky through. The first
        // version drew everything DoubleSide, and read lamp 283's inner globe — plainly lit through a gap in the
        // frame — as hidden. A material that writes no depth (an additive glow, a decal, the cloud deck) occludes
        // nothing in the render, so it draws nothing here and the pixel takes whatever stands behind it.
        const flats = new Map(), none = new THREE.MeshBasicMaterial({ visible: false });
        const flatFor = (m) => {
          const key = `${m.side}|${m.polygonOffset ? `${m.polygonOffsetFactor},${m.polygonOffsetUnits}` : '-'}`;
          if (!flats.has(key)) {
            flats.set(key, new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 1), toneMapped: false, fog: false, side: m.side,
              polygonOffset: !!m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits }));
          }
          return flats.get(key);
        };
        const occludes = (m) => !!m && m.visible !== false && m.depthWrite !== false && m.colorWrite !== false;
        // THE LEAVES THROUGH THE MODULE'S OWN FOLIAGE MATERIAL: its stencil, its bark rim, its side and its offset,
        // as the alpha test at the coverage ramp's centre (#145's 'centred' coverage is half a pixel each side of
        // that test), with the colour replaced at the very end of the shader by the class of the palette column.
        const folId = K.foliageMaterial(F.propMat, 'test', true, 0);
        const fob = folId.onBeforeCompile;
        const ID_SEAM = '#include <dithering_fragment>';
        folId.onBeforeCompile = (sh, r) => {
          fob(sh, r);
          if (!sh.fragmentShader.includes(ID_SEAM)) throw new Error(`leaf-silhouette: no "${ID_SEAM}" in the foliage shader`);
          sh.fragmentShader = sh.fragmentShader.replace(ID_SEAM, `${ID_SEAM}
	gl_FragColor = floor( vAlphaMapUv.x * ${K.PAL_W}.0 ) == ${K.S.foliage}.0 ? vec4( 1.0, 0.0, 0.0, 1.0 ) : vec4( 0.0, 0.0, 1.0, 1.0 );`);
        };
        const fkey = folId.customProgramCacheKey.bind(folId);
        folId.customProgramCacheKey = () => `${fkey()}:silhouette-id`;
        const idFor = (m) => (m === F.foliageMat || m?.name === 'foliageCoverage' ? folId : occludes(m) ? flatFor(m) : none);
        const bg = scene.background, ac = R.autoClear, au = R.shadowMap.autoUpdate;
        scene.background = null; R.autoClear = false; R.shadowMap.autoUpdate = false;
        R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(true, true, true);
        // pass 1: everything but the props and the sky, flat, as OTHER; points, lines and sprites (the stars) are sky
        const t1 = [];
        scene.traverse((o) => {
          if (propSet.has(o) || o.name === 'sky' || o.isPoints || o.isLine || o.isSprite) { if (o.visible) { t1.push([o, 'visible', true]); o.visible = false; } return; }
          if (o.isMesh) {
            t1.push([o, 'material', o.material]);
            o.material = Array.isArray(o.material) ? o.material.map((m) => (occludes(m) ? flatFor(m) : none)) : occludes(o.material) ? flatFor(o.material) : none;
          }
        });
        R.render(scene, cam);
        for (let i = t1.length - 1; i >= 0; i--) t1[i][0][t1[i][1]] = t1[i][2];
        // pass 2: the props alone, the leaves through the foliage material and the rest flat, against pass 1's depth
        const t2 = [];
        scene.traverse((o) => {
          if (propSet.has(o)) { t2.push([o, 'material', o.material]); o.material = Array.isArray(o.material) ? o.material.map(idFor) : idFor(o.material); return; }
          if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible) { t2.push([o, 'visible', true]); o.visible = false; }
        });
        R.render(scene, cam);
        for (let i = t2.length - 1; i >= 0; i--) t2[i][0][t2[i][1]] = t2[i][2];
        // pass 3: THE GLOBES A VIEWER CAN SEE. The head geometry draws nothing without its impostor patch
        // (buildGlobeCards: "the patch is the geometry"), so passes 1 and 2 hold every occluder and no globe. Five
        // one-pixel points on each globe whose centre projects into the frame, on its sphere toward the eye — the
        // centre and 0.6 r up, down, left and right — against that depth, writing none of it; a point that survives
        // sets green, which nothing in passes 1 and 2 writes. Node decides which globes are in sight (visibleGlobes).
        const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
        const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
        const pool = D.lightPool, hm = new THREE.Matrix4(), c = new THREE.Vector3(), e = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
        const globes = [], pts = [];
        for (let i = 0; i < F.heads.count; i++) {
          F.heads.getMatrixAt(i, hm);
          const scale = hm.getMaxScaleOnAxis();
          SF.LAMP_GLOBES.forEach((g, k) => {
            c.set(g.x, g.y, g.z).applyMatrix4(hm);
            p.copy(c).project(cam);
            if (!(p.z >= -1 && p.z <= 1)) return;
            const sx = (p.x * 0.5 + 0.5) * W, sy = (1 - (p.y * 0.5 + 0.5)) * H;
            if (!(sx >= 0 && sx < W && sy >= 0 && sy < H)) return;
            const r = g.r * scale;
            e.copy(cam.position).sub(c).normalize();
            const samples = [];
            for (const [u, v] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) {
              q.copy(c).addScaledVector(right, u * r).addScaledVector(up, v * r).addScaledVector(e, r * Math.sqrt(1 - u * u - v * v));
              pts.push(q.x, q.y, q.z);
              q.project(cam);
              samples.push([Math.floor((q.x * 0.5 + 0.5) * W), H - 1 - Math.floor((q.y * 0.5 + 0.5) * H)]);
            }
            globes.push({ lamp: i, globe: k, sx: +sx.toFixed(1), sy: +sy.toFixed(1), dist: +c.distanceTo(cam.position).toFixed(1),
              slot: pool ? pool.assigned.indexOf(i) : null, samples });
          });
        }
        const ptsGeo = new THREE.BufferGeometry();
        ptsGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        const ptsMat = new THREE.PointsMaterial({ color: new THREE.Color(0, 1, 1), size: 1, sizeAttenuation: false, depthTest: true, depthWrite: false, toneMapped: false, fog: false });
        const ptsScene = new THREE.Scene();
        ptsScene.add(new THREE.Points(ptsGeo, ptsMat));
        R.render(ptsScene, cam);
        ptsGeo.dispose(); ptsMat.dispose();
        const buf = new Uint16Array(W * H * 4);
        R.readRenderTargetPixels(rt, 0, 0, W, H, buf);
        R.setRenderTarget(null);
        scene.background = bg; R.autoClear = ac; R.shadowMap.autoUpdate = au;
        rt.dispose(); folId.dispose(); none.dispose();
        for (const m of flats.values()) m.dispose();
        // half floats: 0x3c00 is 1.0; the class is the channel that holds it, top-down (a surviving globe point first)
        const cls = new Uint8Array(W * H);
        const counts = [0, 0, 0, 0];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const s = ((H - 1 - y) * W + x) * 4, k = buf[s + 1] === 0x3c00 ? 3 : buf[s] === 0x3c00 ? 1 : buf[s + 2] === 0x3c00 ? 2 : 0;
          cls[y * W + x] = k; counts[k]++;
        }
        let b64 = '';
        for (let i = 0; i < cls.length; i += 32768) b64 += String.fromCharCode(...cls.subarray(i, i + 32768));
        return { W, H, counts, cls: btoa(b64), globes };
      },
    };
  });
  const rep = { boot, framings: {}, armsOrder: ARMS.map((a) => a.name), tod: 'night' };
  for (const name of FRAMINGS) {
    const cfg = HERO_FRAMINGS.find((s) => s.name === name);
    await placeHeroCam(page, cfg);
    await settleFrames(page, FRAME_SETTLE, `camera ${name}`);
    await page.evaluate(() => __district.setTimeOfDay('night'));
    await settleFrames(page, FRAME_SETTLE, 'tod night');
    const mk = await page.evaluate(() => __sil.mask());
    const cls = Uint8Array.from(Buffer.from(mk.cls, 'base64'));
    const vis = visibleGlobes(mk.globes, cls, mk.W, mk.H);
    const lamps = vis.map((g) => [g.sx, g.sy]);
    const lit = vis.filter((g) => g.slot >= 0);
    console.log(`${name}: mask sky ${mk.counts[0]}, leaf ${mk.counts[1]}, other ${mk.counts[2]}, globe points ${mk.counts[3]};`
      + ` ${vis.length} lamp globes a viewer can see of ${mk.globes.length} in frame (${lit.length} on a lamp holding a light):`
      + ` ${vis.slice().sort((a, b) => a.dist - b.dist).slice(0, 12).map((g) => `#${g.lamp}.${g.globe}@${g.dist}m(${g.sx},${g.sy})${g.slot >= 0 ? 's' + g.slot : ''}`).join(' ')}`);
    const fr = { lamps: vis.length, lampsAll: mk.globes.length, lampsLit: lit.length, lampPx: lamps, mask: mk.counts,
      globesVisible: vis.map(({ samples, ...g }) => g), arms: {} };
    // the mask as soon as it exists, so a run killed between arms still leaves what --remeasure needs
    fs.writeFileSync(`${OUT}/mask-${name}-night.bin`, cls);
    rep.framings[name] = fr;
    const frames = {};
    for (const arm of ARMS) {
      const set = await page.evaluate((k) => __district.setLeafTransmit(k), arm.k);
      const f0 = await page.evaluate(() => __district.frames);
      await page.waitForFunction((n) => __district.frames > n + 3, f0, { timeout: 1800000, polling: 250 });
      const file = `${OUT}/sil-${name}-night-${arm.name}.png`;
      await page.screenshot({ path: file, timeout: SHOT_TIMEOUT });
      const img = readPNG(file);
      if (img.width !== mk.W || img.height !== mk.H) throw new Error(`${file} is ${img.width} x ${img.height}, the mask ${mk.W} x ${mk.H}`);
      frames[arm.name] = img;
      const m = measure({ W: img.width, H: img.height, ch: img.channels, px: img.data, cls, lamps });
      fr.arms[arm.name] = { set, file, ...m };
      if (REVIEWER_CARD.framing === name) (fr.card ??= {})[arm.name] = boxRatio({ W: img.width, H: img.height, ch: img.channels, px: img.data, cls }, REVIEWER_CARD.box);
      console.log(`  ${arm.name.padEnd(8)} k ${JSON.stringify(set.value)}: outline leaves above the sky ${m.silhouette.brighter} of ${m.silhouette.far}`
        + ` (${m.silhouette.frac == null ? '-' : (m.silhouette.frac * 100).toFixed(2)}%), leaf/sky p50 ${m.silhouette.ratio.p50?.toFixed(3)};`
        + ` near-black ${m.tiles.nearBlack} of ${m.tiles.crown} crown tiles, ${(m.tiles.under8 * 100).toFixed(1)}% of crown leaf under 8`
        + (fr.card?.[arm.name] ? `; the reviewer's card ${fr.card[arm.name].ratio?.toFixed(3)}x the sky` : ''));
      fs.writeFileSync(`${OUT}/leaf-silhouette.json`, JSON.stringify(rep));
    }
    const W = frames.build.width, H = frames.build.height, ch = frames.build.channels;
    fr.control = moved(frames.build.data, frames.control.data, W, H, ch, cls);
    fr.movedRound1 = moved(frames.build.data, frames.round1.data, W, H, ch, cls);
    fr.movedSpecies = moved(frames.build.data, frames.species.data, W, H, ch, cls);
    console.log(`  moved against the build: round 1 ${JSON.stringify(fr.movedRound1)}, round 2 ${JSON.stringify(fr.movedSpecies)}; control ${JSON.stringify(fr.control)}`);
    fs.writeFileSync(`${OUT}/mask-${name}-night.bin`, cls);
    rep.framings[name] = fr;
    fs.writeFileSync(`${OUT}/leaf-silhouette.json`, JSON.stringify(rep));
  }
  await page.evaluate(() => __district.setLeafTransmit(0));
  await browser.close();
  const json = arg('json', null);
  if (json) fs.writeFileSync(json, JSON.stringify(rep, null, 1));
  if (errors.length) console.log(`page errors: ${errors.join(' | ')}`);
  const v = verdict(rep);
  for (const c of v) console.log(`  ${c.ok ? 'ok  ' : 'FAIL'} ${c.name}  ${c.detail}`);
  const failed = v.filter((c) => !c.ok).length;
  console.log(`LEAF SILHOUETTE: ${failed ? 'FAIL' : 'PASS'} — ${v.length} checks, ${failed} failed, in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(failed || errors.length ? 1 : 0);
}
