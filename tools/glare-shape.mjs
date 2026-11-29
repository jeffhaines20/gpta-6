// THE GATE FOR BACKLOG #123: the bloom round a clipped street lamp at night must be a glare, not a disc
// with a cliff. See tools/glare-shape.html for the scene and src/glare.js for the derivation.
//
//   node tools/glare-shape.mjs              render four sources in four arms through the real PostStack
//   node tools/glare-shape.mjs --selftest   prove the verdict on known-bad summaries, and the module's
//                                           arithmetic (the CIE function, the fit, the variances), offline
//
// WHAT IS ASSERTED, in order, because each check means something only if the ones above it hold:
//   the thing happened   the page's globe is the module's globe at night; each arm drew the path it names
//                        at the gain it names; the pyramid drew the module's own fit at this lens; the
//                        bloom target carries the bright pass's energy in every arm
//   the instrument       the old arm's measured point spread is the Gaussian its tap weights imply; the
//                        glare arm's is the fitted kernel the module derived
//   the defect is live   the old arm reproduces, to a pixel, the profile a blind reviewer measured round a
//                        17 px globe in the district; past 32 px the old blur carries nothing
//   the fix              the glare arm's point spread is the CIE 135/1999 function over its domain, within
//                        a factor of 2 in every octave out to 24 degrees, and at the authored amount it is
//                        not; the clipped globe's white disc narrows and its tail lengthens
//   the derivation       the hours that turn it on are the hours daynight.js names
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { launchOptions } from './browser.mjs';
import { ensureServer, treePort } from './serve.mjs';
import { cieGlareSpread, fitGlareWeights, fitRadii, glareKernelAt, glareTarget, glareVariances, inGlareDomain, nnls,
  pixelDegrees, BINOMIAL9, BINOMIAL9_VAR, GLARE_LEVELS, GLARE_DOMAIN_DEG } from '../src/glare.js';

const IS_MAIN = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const argv = IS_MAIN ? process.argv.slice(2) : [];
const KNOWN = new Set(['--selftest', '--json']);
for (const a of argv) {
  if (a.startsWith('--') && !KNOWN.has(a)) {
    console.error(`unknown flag: ${a}\n\nusage: node tools/glare-shape.mjs [--selftest] [--json]`);
    process.exit(2);
  }
}

/** Fixed, so a check cannot vanish when a population is empty. */
export const CHECK_COUNT = 15;

/**
 * #142 round 2's blind reviewer, the fivepoints globe at (147,197), 17 px in radius, at night: at or over
 * 90% of its clipped core to r = 26, 50% at r = 32, 10% at r = 36 (BACKLOG #123). The page's old arm is
 * held to these, to a pixel, because it is the district's defect reproduced with nothing of the district
 * in it - which is what says the defect is the post chain's.
 */
export const REVIEWER_17PX = Object.freeze({ r90: 26, r50: 32, r10: 36 });
/** The CIE function's own factor-of-two band: the glare arm sits at 0.77-1.64 of it, the old blur at 0-13. */
export const CIE_FACTOR = 2;

/**
 * THE SUMMARY: the raw page report reduced to the numbers the verdict reads, in node, with the module's
 * own fit and target. Every statistic is read through a guard, so an absent arm summarises to nulls.
 */
export function summarize(r, D = {}) {
  const fin = (v) => (Number.isFinite(v) ? v : null);
  const S = r.sources ?? {};
  const pxDeg = fin(r.pxDeg);
  const fit = pxDeg ? fitGlareWeights(pxDeg) : null;
  const armNames = ['off', 'glare', 'shapeOnly', 'amountOnly', 'zero'];
  const arm = (src, a) => (S[src] && S[src][a]) ? S[src][a] : null;
  // The point source's spread, per unit of what the bright pass handed the blur, times the composite's gain.
  const psf = (a) => {
    const x = arm('point', a); if (!x || !(x.brightEnergy > 0) || !Array.isArray(x.bloom)) return null;
    return x.bloom.map((v) => (v === null ? null : v * x.gain / x.brightEnergy));
  };
  const ratioRange = (p, ref, lo, hi) => {
    if (!p) return null;
    let mn = Infinity, mx = -Infinity;
    for (let rr = lo; rr <= hi && rr < p.length; rr++) {
      const t = ref(rr); if (p[rr] === null || !(t > 0)) continue;
      const q = p[rr] / t; mn = Math.min(mn, q); mx = Math.max(mx, q);
    }
    return Number.isFinite(mn) ? [mn, mx] : null;
  };
  const cieBands = (p) => {
    if (!p || !pxDeg) return null;
    const out = [];
    for (let lo = 2; lo < 420; lo *= 2) {
      const hi = Math.min(420, lo * 2);
      const rg = ratioRange(p, (rr) => glareTarget(rr, pxDeg), Math.ceil(lo), hi);
      out.push({ lo, hi, min: rg ? rg[0] : null, max: rg ? rg[1] : null });
    }
    return out;
  };
  // The old blur's own Gaussian: the bright pass's 2x2 box, BINOMIAL9 at one and then two half-resolution
  // texels (2 and 4 px), and the composite's upsample - per-axis variance in full-resolution pixels squared.
  const oldVar = 0.25 + BINOMIAL9_VAR * 4 + BINOMIAL9_VAR * 16 + 0.75;
  const gOld = (rr) => Math.exp(-rr * rr / (2 * oldVar)) / (2 * Math.PI * oldVar);
  const shape = (src, a) => {
    const x = arm(src, a); if (!x || !Array.isArray(x.display)) return null;
    const R = S[src].rpx, d = x.display;
    const inner = d.slice(1, Math.max(2, Math.floor(R / 2) + 1)).filter((v) => v !== null);
    if (!inner.length) return null;
    const core = inner.reduce((p, q) => p + q, 0) / inner.length;
    const cross = (f) => { for (let i = Math.ceil(R / 2); i < d.length; i++) if (d[i] !== null && d[i] < f * core) return i; return null; };
    return { core, r90: cross(0.9), r50: cross(0.5), r10: cross(0.1), r1: cross(0.01) };
  };
  let worstLeak = null;
  for (const src of Object.keys(S)) for (const a of armNames) {
    const x = arm(src, a);
    if (!x || !(x.brightEnergy > 0)) { worstLeak = Infinity; continue; }
    const q = Math.abs(x.bloomEnergy / x.brightEnergy - 1);
    worstLeak = worstLeak === null ? q : Math.max(worstLeak, q);
  }
  const g = arm('globe', 'glare');
  return {
    L: fin(r.L), Lmodule: fin(D.Lmodule), pxDeg, pxDegWant: fin(D.pxDegWant),
    weights: g && g.report ? g.report.weights : null, weightsWant: fit ? fit.weights : null,
    fitEnergy: fit ? fit.absoluteEnergy : null, authored: fin(r.bars?.strength),
    arms: Object.fromEntries(armNames.map((a) => {
      const x = arm('globe', a);
      return [a, x ? { drawn: !!(x.report && x.report.drawn), passes: x.passes, gain: fin(x.gain) } : null];
    })),
    worstLeak,
    psfOffVsGauss: ratioRange(psf('off'), (rr) => gOld(rr) * (arm('point', 'off')?.gain ?? NaN), 2, 16),
    psfGlareVsFit: fit ? ratioRange(psf('glare'), (rr) => glareKernelAt(rr, fit) * (arm('point', 'glare')?.gain ?? NaN), 6, 420) : null,
    offTailVsCie: pxDeg ? ratioRange(psf('off'), (rr) => glareTarget(rr, pxDeg), 32, 420) : null,
    bands: { glare: cieBands(psf('glare')), shapeOnly: cieBands(psf('shapeOnly')), off: cieBands(psf('off')),
      amountOnly: cieBands(psf('amountOnly')) },
    globe: { off: shape('globe', 'off'), glare: shape('globe', 'glare') },
    small: { off: shape('small', 'off'), glare: shape('small', 'glare') },
    clipped: ['globe', 'small'].flatMap((src) => armNames.filter((a) => a !== 'zero').map((a) => shape(src, a)?.core ?? null)),
    // The zero arm: the composite gain, and the largest displayed difference from the globe drawn with no bloom
    // at all - which is the old arm at strength 0, read as the same globe's floor: its display past 3 R.
    zero: (() => {
      const z = arm('globe', 'zero'); if (!z || !Array.isArray(z.display)) return null;
      const R = S.globe.rpx; let tail = 0;
      for (let i = Math.ceil(3 * R); i < z.display.length; i++) if (z.display[i] !== null) tail = Math.max(tail, z.display[i]);
      return { gain: fin(z.gain), drawn: !!(z.report && z.report.drawn), tailMax: tail };
    })(),
    presetGlare: r.presetGlare ?? null, glareHours: D.glareHours ?? null,
  };
}

/** THE VERDICT, AS A PURE FUNCTION OF THE SUMMARY. */
export function verdict(s) {
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });
  const fin = (v) => (Number.isFinite(v) ? v : null);
  const f = (v, d = 3) => (v === null || v === undefined || !Number.isFinite(v) ? 'absent' : Number(v).toFixed(d));
  const A = s.arms ?? {};
  const levelsPasses = 2 * GLARE_LEVELS + 3;

  // --- the thing happened
  const clipped = Array.isArray(s.clipped) ? s.clipped : [];
  add('the page\'s globe is the module\'s night globe (LAMP_GLOBE_LEVEL of its physical luminance at night\'s stop), and it clips in every arm',
    fin(s.L) !== null && fin(s.Lmodule) !== null && Math.abs(s.L - s.Lmodule) <= 1e-9 * s.Lmodule &&
      clipped.length === 8 && clipped.every((c) => c !== null && c >= 0.99),
    `L ${f(s.L, 4)} exposed against the module's ${f(s.Lmodule, 4)}; cores ${clipped.map((c) => f(c, 4)).join(' ')}`);
  const pathOk = A.off?.drawn === false && A.off?.passes === 6 && A.amountOnly?.drawn === false && A.amountOnly?.passes === 6 &&
    A.glare?.drawn === true && A.glare?.passes === levelsPasses && A.shapeOnly?.drawn === true && A.shapeOnly?.passes === levelsPasses;
  add(`each arm drew the path it names: the old blur in 6 passes, the pyramid in ${levelsPasses}`, pathOk,
    ['off', 'glare', 'shapeOnly', 'amountOnly'].map((k) => `${k} ${A[k] ? `${A[k].drawn ? 'pyramid' : 'blur'}/${A[k].passes}` : 'absent'}`).join('  '));
  const E = fin(s.fitEnergy), AU = fin(s.authored);
  // TO 1e-4, NOT TO THE ULP: the page fits its weights in Chrome's V8 and this gate in node's, the two engines'
  // Math.exp differ by an ulp, and the fit's normal equations (eight overlapping Gaussians) amplify that to
  // 2.4e-6 in the gain and 9.4e-6 in a weight, measured. A lens or a level wrong moves them by tenths.
  const TOL = 1e-4;
  const near = (a, b) => fin(a) !== null && fin(b) !== null && Math.abs(a - b) <= TOL * Math.max(1e-12, Math.abs(b));
  add('each arm\'s composite gain is the one it names: the authored amount, or the function\'s own over its domain',
    E !== null && AU !== null && near(A.off?.gain, AU) && near(A.glare?.gain, E) && near(A.shapeOnly?.gain, AU) && near(A.amountOnly?.gain, E),
    `off ${f(A.off?.gain, 4)} glare ${f(A.glare?.gain, 4)} shapeOnly ${f(A.shapeOnly?.gain, 4)} amountOnly ${f(A.amountOnly?.gain, 4)}` +
      ` (authored ${f(AU, 4)}, the function's ${f(E, 4)})`);
  const w = Array.isArray(s.weights) ? s.weights : null, ww = Array.isArray(s.weightsWant) ? s.weightsWant : null;
  add('the pyramid drew the module\'s own fit at this lens\'s pixel size',
    near(s.pxDeg, s.pxDegWant) && w && ww && w.length === GLARE_LEVELS + 1 && w.length === ww.length && w.every((v, i) => near(v, ww[i])),
    `${f(s.pxDeg, 5)} deg/px against ${f(s.pxDegWant, 5)}; weights ${w ? w.map((v) => v.toFixed(4)).join(' ') : 'absent'}`);
  add('the bloom target carries the bright pass\'s energy in every arm and source, to 1%',
    fin(s.worstLeak) !== null && s.worstLeak <= 0.01, `worst |bloom/bright - 1| ${f(s.worstLeak, 4)}`);

  // --- the instrument
  const po = s.psfOffVsGauss, pg = s.psfGlareVsFit;
  add('the OLD arm\'s point spread is the Gaussian its tap weights imply, to 20% inside 2 sigma (2-16 px)',
    Array.isArray(po) && po[0] >= 0.8 && po[1] <= 1.2, `measured/model ${po ? po.map((v) => f(v)).join('..') : 'absent'}`);
  add('the GLARE arm\'s point spread is the module\'s fitted kernel, to 20%, from 6 to 420 px',
    Array.isArray(pg) && pg[0] >= 0.8 && pg[1] <= 1.2, `measured/model ${pg ? pg.map((v) => f(v)).join('..') : 'absent'}`);

  // --- the defect is live
  const go = s.globe?.off;
  add(`KNOWN-BAD, LIVE: the old arm reproduces the reviewer's district profile round a 17 px globe, ${REVIEWER_17PX.r90}/${REVIEWER_17PX.r50}/${REVIEWER_17PX.r10} px at 90/50/10%, to a pixel`,
    go && [['r90', go.r90], ['r50', go.r50], ['r10', go.r10]].every(([k, v]) => v !== null && Math.abs(v - REVIEWER_17PX[k]) <= 1),
    go ? `${go.r90}/${go.r50}/${go.r10} px, 1% at ${go.r1}` : 'absent');
  const ot = s.offTailVsCie;
  add('KNOWN-BAD, LIVE: past 32 px the old blur carries under a hundredth of the CIE function',
    Array.isArray(ot) && ot[1] < 1e-2, `worst ${ot ? f(ot[1], 6) : 'absent'} of the function`);

  // --- the fix
  const band = (b) => (Array.isArray(b) && b.length && b.every((x) => x.min !== null && x.max !== null) ? b : null);
  const bg = band(s.bands?.glare), bs = band(s.bands?.shapeOnly);
  add(`THE FIX: the glare arm's point spread is within x${CIE_FACTOR} of the CIE 135/1999 function in every octave from 2 to 420 px`,
    bg !== null && bg.every((x) => x.min >= 1 / CIE_FACTOR && x.max <= CIE_FACTOR),
    bg ? bg.map((x) => `${x.lo}-${x.hi}: ${f(x.min, 2)}..${f(x.max, 2)}`).join('  ') : 'absent');
  // Not "over x2 in EVERY octave": it is the glare arm times 0.85 / 0.396 = 2.15, so where the fit sits at
  // 0.91 of the function (128-256 px) it reads 1.95. What it does is leave the band, by up to x3.5.
  add(`KNOWN-BAD, LIVE: the same kernel at the AUTHORED amount leaves that band (x${(0.85 / 0.3957).toFixed(2)} the function's own)`,
    bs !== null && bs.some((x) => x.max > CIE_FACTOR),
    bs ? `octaves over x${CIE_FACTOR}: ${bs.filter((x) => x.max > CIE_FACTOR).length} of ${bs.length}, worst ${f(Math.max(...bs.map((x) => x.max)), 2)}` : 'absent');
  const bo = band(s.bands?.off);
  add('KNOWN-BAD, LIVE: the old blur is outside that band in some octave, the near field too strong or the tail missing',
    bo !== null && bo.some((x) => x.min < 1 / CIE_FACTOR || x.max > CIE_FACTOR),
    bo ? bo.map((x) => `${x.lo}-${x.hi}: ${f(x.min, 3)}..${f(x.max, 2)}`).join('  ') : 'absent');
  const gg = s.globe?.glare;
  add('what a reviewer measures: the clipped globe\'s white disc narrows (90%) and its tail lengthens (1%)',
    go && gg && go.r90 !== null && gg.r90 !== null && gg.r90 < go.r90 && go.r1 !== null && gg.r1 !== null && gg.r1 > go.r1,
    go && gg ? `90% at ${go.r90} -> ${gg.r90} px, 1% at ${go.r1} -> ${gg.r1} px` : 'absent');

  const Z = s.zero;
  add('bloomStrength 0 is still no bloom in glare mode, which every tool that zeroes it to take the bloom out relies on',
    Z && Z.drawn === true && Z.gain === 0 && fin(Z.tailMax) !== null && Z.tailMax === 0,
    Z ? `gain ${Z.gain}, the pyramid ${Z.drawn ? 'drawn' : 'not drawn'}, display past 3 R at most ${f(Z.tailMax, 6)}` : 'absent');

  // --- the derivation
  const pg2 = s.presetGlare, gh = Array.isArray(s.glareHours) ? s.glareHours : null;
  add('the hours that turn the glare on are the hours daynight.js names, and no other',
    pg2 && gh && gh.length > 0 && Object.entries(pg2).every(([k, v]) => (gh.includes(k) ? v === 1 : v === 0)),
    `${JSON.stringify(pg2)} against ${JSON.stringify(gh)}`);
  return checks;
}

/**
 * A REAL SUMMARY, from a passing run (4 dp), so "correct" in the selftest is the shape and the magnitude the
 * page produces rather than an invented one. What it records: the old arm at 26/32/36/39 px round the 17 px
 * globe; the glare arm at 0.77-1.64 of the CIE function in every octave and at 19/25/35/58 px; the same
 * kernel at the authored 0.85 at 2.07-3.53 of the function.
 */
const FIXTURE = {"L":24.4633,"Lmodule":24.4633,"pxDeg":0.0566883,"pxDegWant":0.0566883,"weights":[0.495809,0.209405,0.120136,0.058179,0.0343628,0.0303448,0.00888209,0.0428817],"weightsWant":[0.49581,0.209404,0.120135,0.0581789,0.0343629,0.0303448,0.00888218,0.0428818],"fitEnergy":0.395668,"authored":0.85,"arms":{"off":{"drawn":false,"passes":6,"gain":0.85},"glare":{"drawn":true,"passes":17,"gain":0.395669},"shapeOnly":{"drawn":true,"passes":17,"gain":0.85},"amountOnly":{"drawn":false,"passes":6,"gain":0.395668},"zero":{"drawn":true,"passes":17,"gain":0}},"worstLeak":0.00302681,"psfOffVsGauss":[0.861826,1.10126],"psfGlareVsFit":[0.974966,1.1491],"offTailVsCie":[0,0.00116964],"bands":{"glare":[{"lo":2,"hi":4,"min":0.768014,"max":1.6449},{"lo":4,"hi":8,"min":1.08529,"max":1.6449},{"lo":8,"hi":16,"min":0.989463,"max":1.13494},{"lo":16,"hi":32,"min":0.973696,"max":1.13494},{"lo":32,"hi":64,"min":0.961856,"max":1.04282},{"lo":64,"hi":128,"min":1.00798,"max":1.0519},{"lo":128,"hi":256,"min":0.909401,"max":1.05951},{"lo":256,"hi":420,"min":1.05554,"max":1.13524}],"shapeOnly":[{"lo":2,"hi":4,"min":1.64989,"max":3.53368},{"lo":4,"hi":8,"min":2.33149,"max":3.53368},{"lo":8,"hi":16,"min":2.12562,"max":2.43814},{"lo":16,"hi":32,"min":2.09175,"max":2.43814},{"lo":32,"hi":64,"min":2.06632,"max":2.24024},{"lo":64,"hi":128,"min":2.1654,"max":2.25976},{"lo":128,"hi":256,"min":1.95363,"max":2.27609},{"lo":256,"hi":420,"min":2.26758,"max":2.43879}],"off":[{"lo":2,"hi":4,"min":0.232648,"max":1.49232},{"lo":4,"hi":8,"min":1.49232,"max":8.21119},{"lo":8,"hi":16,"min":8.21119,"max":12.9244},{"lo":16,"hi":32,"min":0.00116964,"max":10.8891},{"lo":32,"hi":64,"min":0,"max":0.00116964},{"lo":64,"hi":128,"min":0,"max":0},{"lo":128,"hi":256,"min":0,"max":0},{"lo":256,"hi":420,"min":0,"max":0}],"amountOnly":[{"lo":2,"hi":4,"min":0.108296,"max":0.694662},{"lo":4,"hi":8,"min":0.694662,"max":3.82224},{"lo":8,"hi":16,"min":3.82224,"max":6.01622},{"lo":16,"hi":32,"min":0.000544457,"max":5.06878},{"lo":32,"hi":64,"min":0,"max":0.000544457},{"lo":64,"hi":128,"min":0,"max":0},{"lo":128,"hi":256,"min":0,"max":0},{"lo":256,"hi":420,"min":0,"max":0}]},"globe":{"off":{"core":0.998416,"r90":26,"r50":32,"r10":36,"r1":39},"glare":{"core":0.996816,"r90":19,"r50":25,"r10":35,"r1":58}},"small":{"off":{"core":0.995551,"r90":4,"r50":14,"r10":19,"r1":23},"glare":{"core":0.995551,"r90":4,"r50":7,"r10":10,"r1":17}},"clipped":[0.998416,0.996816,0.998337,0.996885,0.995551,0.995551,0.997776,0.995551],"zero":{"gain":0,"drawn":true,"tailMax":0},"presetGlare":{"noon":0,"golden":0,"dusk":1,"night":1},"glareHours":["dusk","night"]};

function selftest() {
  let pass = 0, fail = 0;
  const say = (ok, what, detail = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? `  ${detail}` : ''}`); ok ? pass++ : fail++; };
  console.log('GLARE-SHAPE SELFTEST');
  const failing = (x) => verdict(x).filter((c) => !c.ok).map((c) => c.name);
  const fails = (x, needle) => failing(x).some((n) => n.includes(needle));
  const bad = (fn) => { const c = structuredClone(FIXTURE); fn(c); return c; };

  // --- the verdict on a real summary, and on the defects it exists to catch
  say(failing(FIXTURE).length === 0, 'a real passing summary passes every check', failing(FIXTURE).join(' | ') || `${verdict(FIXTURE).length} checks`);
  say(verdict(FIXTURE).length === CHECK_COUNT, 'and the check COUNT is fixed', `${verdict(FIXTURE).length} of ${CHECK_COUNT}`);
  say(verdict({}).length === CHECK_COUNT && failing({}).length === CHECK_COUNT,
    'an EMPTY summary fails every check rather than throwing or shrinking', `${failing({}).length} failed of ${verdict({}).length}`);
  // The fix reverted: the glare arm is the old arm.
  const reverted = bad((c) => { c.arms.glare = { ...c.arms.off }; c.bands.glare = structuredClone(c.bands.off); c.globe.glare = { ...c.globe.off }; });
  say(fails(reverted, 'THE FIX') && fails(reverted, 'each arm drew') && fails(reverted, 'white disc narrows'),
    'KNOWN-BAD: the pyramid reverted to the blur fails the fix, the path and the reviewer\'s measure', failing(reverted).length + ' failed');
  // The function's shape at the authored amount: the glare arm is the shapeOnly arm.
  const authored = bad((c) => { c.arms.glare.gain = c.authored; c.bands.glare = structuredClone(c.bands.shapeOnly); });
  say(fails(authored, 'THE FIX') && fails(authored, 'composite gain'), 'KNOWN-BAD: the glare at the authored amount fails the fix and the gain',
    failing(authored).length + ' failed');
  // Weights fitted at another lens.
  const lens = bad((c) => { c.weights = fitGlareWeights(pixelDegrees(68, 900)).weights.map((v) => +v.toFixed(4)); });
  say(fails(lens, 'own fit'), 'KNOWN-BAD: weights fitted at the chase camera\'s 68 degrees fail the lens check', failing(lens).join(' | '));
  // A level dropped from the sum: the far octaves fall out of the band.
  const dropped = bad((c) => { c.bands.glare[7].min = 0.31; c.bands.glare[6].min = 0.42; });
  say(fails(dropped, 'THE FIX'), 'KNOWN-BAD: a far tail that falls out of the band fails the fix', failing(dropped).join(' | '));
  // A leak: the pyramid loses a tenth of the energy.
  const leak = bad((c) => { c.worstLeak = 0.1; });
  say(fails(leak, 'carries the bright pass'), 'KNOWN-BAD: a pyramid that loses a tenth of the light fails the energy check', failing(leak).join(' | '));
  // The page no longer reproduces the reviewer's profile: its old arm moved.
  const moved = bad((c) => { c.globe.off.r50 = 35; });
  say(fails(moved, 'reproduces the reviewer'), 'KNOWN-BAD: an old arm 3 px off the reviewer\'s profile fails the live check', failing(moved).join(' | '));
  // The old blur given a tail (a page that shows no defect).
  const tail = bad((c) => { c.offTailVsCie = [0.2, 0.8]; });
  say(fails(tail, 'under a hundredth'), 'KNOWN-BAD: an old arm with a tail fails the live check', failing(tail).join(' | '));
  // A shader drifting from its model.
  const drift = bad((c) => { c.psfGlareVsFit = [0.98, 1.6]; });
  say(fails(drift, 'fitted kernel'), 'KNOWN-BAD: a pyramid that draws 60% over its model fails the instrument', failing(drift).join(' | '));
  // bloomStrength 0 no longer switching the glare off: the tools that zero it to take the bloom out keep it.
  const zeroOn = bad((c) => { c.zero.gain = c.fitEnergy; c.zero.tailMax = 0.0123; });
  say(fails(zeroOn, "bloomStrength 0"), "KNOWN-BAD: a pyramid that ignores bloomStrength 0 fails the switch check", failing(zeroOn).join(" | "));
  // The glare on at noon.
  const noon = bad((c) => { c.presetGlare.noon = 1; });
  say(fails(noon, 'hours'), 'KNOWN-BAD: a preset that turns the glare on at noon without naming it fails the hours', failing(noon).join(' | '));
  // A globe that does not clip (the page's luminance went somewhere else).
  const dim = bad((c) => { c.L = 2.4; c.clipped[1] = 0.81; });
  say(fails(dim, 'module\'s night globe'), 'KNOWN-BAD: a page globe off the module\'s luminance fails the setup check', failing(dim).join(' | '));

  // --- the module's arithmetic, which the browser half takes on trust
  // The CIE function: integrates to the paper's unit point over 0-100 deg (the code's default observer).
  let I = 0;
  for (let t = 5e-6; t < 100; t *= 1.0005) { const dt = t * 0.0005; I += cieGlareSpread(t) * 2 * Math.PI * Math.sin(t * Math.PI / 180) * (Math.PI / 180) * dt; }
  say(Math.abs(I - 1.036) < 0.01, 'the CIE 135/1999 function integrates to a unit point over 0-100 degrees (1.036 at age 25, p 0.5)', I.toFixed(4));
  // ...and agrees with the CIE's small-angle form, 10/theta^3 + 5/theta^2, inside its domain to a factor of 1.6.
  let worst = 1;
  for (let t = GLARE_DOMAIN_DEG[0]; t <= GLARE_DOMAIN_DEG[1]; t *= 1.05) {
    const q = cieGlareSpread(t) / (10 / t ** 3 + 5 / t ** 2);
    worst = Math.max(worst, q, 1 / q);
  }
  say(worst < 1.6, 'and agrees with the CIE small-angle form 10/t^3 + 5/t^2 over 0.1-30 deg, to a factor of 1.6', `worst x${worst.toFixed(3)}`);
  // KNOWN-BAD: the transcription's 0.046 in the first term would put 37 units in the core alone.
  const core046 = 2 * Math.PI * (Math.PI / 180) ** 2 * 9.2e6 * 0.046 ** 2;
  say(core046 > 30, 'KNOWN-BAD: the first term at 0.046 deg instead of 0.0046 would carry 37 units of a unit point', core046.toFixed(1));
  // NNLS: a known non-negative solution is recovered, and a negative one is clamped to the boundary.
  const A = [[1, 0], [0, 1], [1, 1]], x1 = nnls(A, [2, 3, 5]), x2 = nnls(A, [-1, 3, 2]);
  say(Math.abs(x1[0] - 2) < 1e-9 && Math.abs(x1[1] - 3) < 1e-9 && x2[0] === 0 && Math.abs(x2[1] - 2.5) < 1e-9,
    'nnls recovers a non-negative solution exactly and clamps a negative one', `${x1.map((v) => v.toFixed(3))} / ${x2.map((v) => v.toFixed(3))}`);
  // The variances: a direct 1D emulation of the passes' second moments against the closed form.
  const conv = (a, b) => { const o = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return o; };
  const varOf = (k, step) => { let m = 0, v = 0; k.forEach((w, i) => { m += w * i * step; }); k.forEach((w, i) => { v += w * (i * step - m) ** 2; }); return v; };
  const bin = [...BINOMIAL9.slice(1).reverse(), ...BINOMIAL9];
  const sum1 = bin.reduce((a, b) => a + b, 0);
  // In full-resolution px: P0 = box(2) at 1 px, binomial at 2 px; P1 adds box(2) at 2 px and binomial at 4 px.
  const spread = (k, step) => { const o = new Array((k.length - 1) * step + 1).fill(0); k.forEach((w, i) => { o[i * step] = w; }); return o; };
  let kern = conv([0.5, 0.5], spread(bin, 2));
  const vP0 = varOf(kern, 1) + 0.75;
  kern = conv(conv(kern, spread([0.5, 0.5], 2)), spread(bin, 4));
  const vP1 = varOf(kern, 1) + 16 / 6 + 0.75;
  const VV = glareVariances();
  say(Math.abs(sum1 - 1) < 1e-12 && Math.abs(vP0 - VV[1].v) < 1e-9 && Math.abs(vP1 - VV[2].v) < 1e-9,
    'the closed-form variances of P0 and P1 are the second moments of the passes themselves',
    `P0 ${vP0.toFixed(4)} / ${VV[1].v.toFixed(4)}, P1 ${vP1.toFixed(4)} / ${VV[2].v.toFixed(4)}`);
  // The fit at both hero lenses and the chase camera: within its bands everywhere but the domain's two edges.
  const lenses = [48, 55, 62, 68].map((fov) => fitGlareWeights(pixelDegrees(fov, 900)));
  const inner = lenses.map((F) => F.bands.slice(1, -1).reduce((m, b) => Math.max(m, b.max, 1 / b.min), 1));
  say(inner.every((v) => v < 1.35), 'the fit follows the function within x1.35 in every octave but the domain\'s two edges, at four lenses',
    inner.map((v) => v.toFixed(3)).join(' '));
  say(lenses.every((F) => Math.abs(F.weights.reduce((a, b) => a + b, 0) - 1) < 1e-12 && F.weights.every((v) => v >= 0)),
    'and its weights are non-negative and sum to one at every lens');

  // --- the fit at EVERY pixel size a camera produces, because it runs in the render path. The district probe's
  // page threw "the fit found no weight" five times: the grid's edge sample can land a rounding outside 0.1-30 deg,
  // where `glareTarget` is 0, that row of the fit divided by it, and NNLS got Infinity. The keys are the cache's
  // (pixelDegrees to five significant figures), every 0.01 deg of fov from 30 to 100, at heights 600 to 2160.
  const keys = new Set();
  for (const H of [600, 720, 768, 900, 1080, 1440, 2160]) for (let f = 30; f <= 100; f += 0.01) keys.add(Number(pixelDegrees(f, H)).toPrecision(5));
  const edgeKeys = [...keys].map(Number).filter((pd) => fitRadii(pd).some((r) => !inGlareDomain(r * pd)));
  say(edgeKeys.length > 0, 'KNOWN-BAD, LIVE: the grid puts its edge sample a rounding outside 0.1-30 deg at some camera keys',
    `${edgeKeys.length} of ${keys.size} keys`);
  // Through the REAL fit, every one of those keys, and the gain continuous with the key just above it. Dropping
  // the edge sample instead of clamping its angle also stops the throw, and steps the gain by up to 17% here. The
  // fit's own step between two keys 0.02% apart, measured away from the edge, is at most 0.12% (p99 0.026%, over
  // 11,105 keys), and the clamped edge keys read the same; 0.5% sits between that and the dropped sample's 1-17%.
  let threw = 0, worstJump = 0, firstThrow = '';
  for (const pd of edgeKeys) {
    try {
      const a = fitGlareWeights(pd), b = fitGlareWeights(Number((pd * 1.0002).toPrecision(5)));
      worstJump = Math.max(worstJump, Math.abs(a.absoluteEnergy / b.absoluteEnergy - 1));
    } catch (e) { threw++; if (!firstThrow) firstThrow = `${pd}: ${e.message}`; }
  }
  say(edgeKeys.length > 0 && threw === 0, 'THE FIX: the fit succeeds at every one of those keys, so the render path cannot throw on a lens',
    threw ? `${threw} of ${edgeKeys.length} threw, first ${firstThrow}` : `${edgeKeys.length} of ${edgeKeys.length} fitted`);
  say(edgeKeys.length > 0 && threw === 0 && worstJump < 0.005, 'and the gain there is within 0.5% of the key 0.02% above it, so no lens steps',
    `worst ${(100 * worstJump).toFixed(4)}%`);
  console.log(`\nGLARE-SHAPE SELFTEST: ${fail ? 'FAIL' : 'PASS'} — ${pass + fail} checks${fail ? `, ${fail} failed` : ''}`);
  process.exit(fail ? 1 : 0);
}

if (IS_MAIN && argv.includes('--selftest')) selftest();

if (IS_MAIN && !argv.includes('--selftest')) {
  const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
  const PORT = Number(process.env.GLARE_SHAPE_PORT ?? treePort(ROOT));
  await ensureServer(PORT, 20000, { root: ROOT });
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const logs = [];
  page.on('console', (m) => { if (!/Failed to load resource|GPU stall due to ReadPixels/.test(m.text())) logs.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (q) => logs.push(`requestfailed: ${q.url()} — ${q.failure()?.errorText}`));
  page.on('response', (q) => { if (q.status() >= 400 && !q.url().endsWith('/favicon.ico')) logs.push(`http ${q.status()}: ${q.url()}`); });
  await page.goto(`http://127.0.0.1:${PORT}/tools/glare-shape.html`);
  let report = null, err = null;
  try {
    await page.waitForFunction('window.__glareShape', null, { timeout: 900000 });
    report = await page.evaluate(() => window.__glareShape);
  } catch (e) { err = e.message; }
  await browser.close();
  if (!report || report.error) {
    console.error(`the page did not publish a report: ${report ? report.error : err}`);
    if (logs.length) console.error('console:\n' + logs.join('\n'));
    process.exit(1);
  }
  const { LAMP_GLOBE_LEVEL, physicalGlobeLuminance } = await import('../src/streetfurniture.js');
  const { PRESETS, GLARE_HOURS } = await import('../src/daynight.js');
  const D = { Lmodule: LAMP_GLOBE_LEVEL * physicalGlobeLuminance(Math.PI * 0.25 * 0.25) * PRESETS.night.exposure,
    pxDegWant: pixelDegrees(report.size.fov, report.size.h), glareHours: [...GLARE_HOURS] };
  const s = summarize(report, D);
  if (argv.includes('--json')) console.log(JSON.stringify(s, null, 1));
  console.log(`GLARE-SHAPE — four sources through the real PostStack at the NIGHT bars (threshold ${report.bars.threshold}, ` +
    `strength ${report.bars.strength}), fov ${report.size.fov} at ${report.size.w} x ${report.size.h}: ${s.pxDeg?.toFixed(5)} deg a pixel`);
  console.log('\n  source  arm         gain     90%   50%   10%    1%   (px; the source\'s radius in brackets)');
  for (const [name, src] of Object.entries(report.sources)) {
    for (const a of ['off', 'glare', 'shapeOnly', 'amountOnly', 'zero']) {
      const x = src[a]; if (!x) continue;
      const d = x.display, R = src.rpx;
      const inner = d.slice(1, Math.max(2, Math.floor(R / 2) + 1)).filter((v) => v !== null);
      const core = inner.reduce((p, q) => p + q, 0) / inner.length;
      const cross = (fr) => { for (let i = Math.ceil(R / 2); i < d.length; i++) if (d[i] !== null && d[i] < fr * core) return i; return '-'; };
      console.log(`  ${name.padEnd(7)} ${a.padEnd(11)} ${x.gain.toFixed(4)}  ${String(cross(0.9)).padStart(4)}  ${String(cross(0.5)).padStart(4)}` +
        `  ${String(cross(0.1)).padStart(4)}  ${String(cross(0.01)).padStart(4)}   (${R})`);
    }
  }
  console.log('');
  const checks = verdict(s);
  for (const c of checks) console.log(`  ${c.ok ? 'ok  ' : 'FAIL'} ${c.name}${c.detail ? `  ${c.detail}` : ''}`);
  const failed = checks.filter((c) => !c.ok);
  if (logs.length) console.log('\nconsole:\n' + logs.join('\n'));
  const counted = checks.length === CHECK_COUNT;
  console.log(`\nGLARE-SHAPE: ${failed.length || !counted ? 'FAIL' : 'PASS'} — ${checks.length} checks` +
    (failed.length ? `, ${failed.length} failed` : '') + (counted ? '' : ` (expected ${CHECK_COUNT})`));
  process.exit(failed.length || !counted ? 1 : 0);
}
