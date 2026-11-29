// THE GLARE KERNEL (BACKLOG #123): the bloom's point spread, from a published glare spread function
// rather than from a blur width.
//
// WHAT WAS WRONG, measured before anything here was written. src/post.js spreads the bright pass with a
// 9-tap binomial run twice, at one and then two half-resolution texels: a Gaussian of sigma 7.48 full-
// resolution pixels (its variance is arithmetic on the tap weights: 2.854 texels^2 per pass at step 1,
// 11.42 at step 2, the 2x2 box of the half-resolution fetch and the composite's bilinear upsample). At
// night a lit globe is 131.5 nits, 24.45 exposed, 207 times the bright pass's 0.118, and the composite
// adds 0.85 of the blur. So the bloom ALONE is 20.8 exposed at the globe and about ten times the 2.1 at
// which the display reads 90% of white: it stays white for 1.28 sigma past the globe's edge, and then
// the Gaussian, which has no tail, takes it to the sky in another 1.8 sigma. A model with no free
// parameter in it - that sigma, that strength, that luminance, the composite's own rolloff and ACES -
// puts a 17 px globe at 90% of its core to 1.50 R, 50% at 1.88 R and 10% at 2.15 R; #142 round 2's blind
// reviewer measured the fivepoints globe at 1.53, 1.87 and 2.11 (BACKLOG #123). A plateau and a cliff,
// four reviewers, and the same for an 11 px and a 17 px globe because both are set by sigma, not by the
// globe.
//
// WHAT A CAMERA OR AN EYE DOES INSTEAD is spread a point by a function with a narrow core and a power-law
// tail, so a source far above the clip keeps its own size (its rim falls steeply) and then glares out to
// many times its radius (the tail falls slowly). The function used here is the CIE's:
//
//     CIE 135/1-1999, J. J. Vos and T. J. T. P. van den Berg, "Report on disability glare", CIE
//     Collection 135, equation 8 - the complete glare spread function, 0 to 100 degrees.
//
// with its constants as implemented by J. J. McCann and V. Vonikakis, "Calculating Retinal Contrast
// from Scene Content: A Program", Frontiers in Psychology 8:2079 (2018), doi 10.3389/fpsyg.2017.02079,
// in their published code (github.com/bbonik/retinal-contrast-glare, python/retinal_contrast.py, read
// 2026-11-28), at that code's default observer: age 25, pigmentation 0.5 (brown eyes). It is the human
// eye's function: no camera glare spread function with published constants was found, and the reference
// set has no night photograph to measure one off (tools/transfer-audit.mjs: "Dusk and night have no
// photograph"); a JPEG of a clipped lamp would not give one anyway, because a camera's tone curve bends
// a tail's slope and bounds nothing in either direction (CLAUDE.md, the paint-tone section). Two
// constants were checked rather than taken: the paper's text as extracted gives the first term's width
// as 0.046 deg and the code 0.0046, and only the code's integrates (the whole function to 1.036 of a
// unit point over 0-100 deg, where 0.046 would put 37 units in the first term alone); and the code's age
// coefficient 0.008 against a transcription's 0.08 moves nothing at age 25 ((25/70)^4 = 0.016).
//
// THE DOMAIN IS THE CIE'S OWN, 0.1 TO 30 DEGREES - the range of its Small Angle Disability Glare equation,
// which extends the age-adjusted Stiles-Holladay form's 1-30 down to 0.1 (CIE 146:2002, "CIE equations for
// disability glare", as the CIE's own summary of it describes them; its general equation runs to 100 deg, and
// its pigment term matters past 30). Below 0.1 deg the function is the eye's own optical core (its
// first term is 0.0046 deg wide, a twelfth of a hero frame's pixel): a renderer's pixel is already its
// core, and the viewer's eye adds its own to the display. Beyond 30 deg it is the eye's diffuse
// straylight through the iris and sclera, which a lens does not have.
//
// HOW MUCH OF IT: THE FUNCTION'S OWN AMOUNT, AND THE MEASUREMENT THAT CHOSE IT. Over its domain the function
// carries 0.31 of a point's light; the fitted pyramid, which cannot help putting a little of its finest level
// inside 0.1 deg, carries 0.32-0.40 (fitGlareWeights' `absoluteEnergy`, by the camera's pixel size). The old
// blur added the hour's authored `bloomStrength`, 0.85 at night, 2.15 times the function's. The two terms were
// isolated on tools/glare-shape.html, a 17 px globe at the night globe's luminance, display-linear:
//
//                                    90%    50%    10%     1%     at 2R   3R      5R
//     the old blur at 0.85           1.53R  1.88R  2.12R  2.29R   0.204   0       0        what ships
//     the old blur at 0.396          1.29R  1.76R  2.00R  2.18R   0.070   0       0        amount alone
//     the function's shape at 0.85   1.24R  1.71R  2.65R  4.65R   0.295   0.056   0.0074   shape alone
//     the function at 0.396          1.12R  1.47R  2.06R  3.41R   0.111   0.017   0.0025   both
//
// so the AMOUNT and the SHAPE both make the plateau, and only the shape makes a tail. A clipped globe keeps its
// own size only with both, and both come out of one cited function, so neither is a constant tuned to make a
// number reach another. The authored strength is then a switch at the hours that draw this kernel: 0 is still
// no bloom (ten tools zero it to read a frame without one, six of them gates) and any other value gets the function's amount
// (src/post.js params.bloomGlare). An eye scatters more than a good lens, so the eye's amount is if anything
// generous for a camera; nothing measured here says how much.
//
// HOW IT IS DRAWN: a pyramid of blurs whose second moments are exact arithmetic on the passes (below),
// added with non-negative weights fitted to the function over its domain on a relative-error metric, at
// the camera's own angular pixel size - the function is in degrees, the frame in pixels, so a 55 degree
// hero camera and a 68 degree chase camera get different weights for the same spread in angle.

/** THE CIE 135/1999 GLARE SPREAD FUNCTION, eq. 8: L_veil / E_glare in sr^-1 at `thetaDeg` degrees. */
export function cieGlareSpread(thetaDeg, age = GLARE_OBSERVER.age, pigment = GLARE_OBSERVER.pigment) {
  const th = Math.abs(thetaDeg);
  const a4 = (age / 70) ** 4;
  const u1 = 1 + (th / 0.0046) ** 2, u2 = 1 + (th / 0.045) ** 2, u3 = 1 + (th / 0.1) ** 2;
  return (1 - 0.008 * a4) * (9.2e6 / u1 ** 1.5 + 1.5e5 / u2 ** 1.5) +
    (1 + 1.6 * a4) * ((400 / u3 + 3e-8 * th * th) + pigment * (1300 / u3 ** 1.5 + 0.8 / u3 ** 0.5)) +
    2.5e-3 * pigment;
}

/** The observer the cited implementation defaults to. */
export const GLARE_OBSERVER = Object.freeze({ age: 25, pigment: 0.5 });
/** The CIE's disability-glare domain, in degrees off the source (see the header). */
export const GLARE_DOMAIN_DEG = Object.freeze([0.1, 30]);

/**
 * THE BLUR'S TAPS, ONE DEFINITION. src/post.js BLUR_FRAG has run these as five bilinear fetches since
 * it was written (the linear-sampling form of a 9-tap kernel: row 12 of Pascal's triangle with its two
 * outer pairs dropped, 924 792 495 220 66 over 4,070); the glare's decimating pass runs all nine, built
 * from this array, so the two cannot drift. BLUR_FRAG itself is left byte for byte as it was, because it
 * IS the off arm.
 */
export const BINOMIAL9 = Object.freeze([924, 792, 495, 220, 66].map((v) => v / 4070));
/** Per-axis variance of BINOMIAL9, in its own taps squared: 2.8540540... */
export const BINOMIAL9_VAR = 2 * BINOMIAL9.reduce((a, w, m) => a + m * m * w, 0);

/** How many decimated levels the pyramid holds: P_0 at half resolution, then six octaves to 1/128. */
export const GLARE_LEVELS = 7;

/**
 * THE SECOND MOMENT OF EVERY BASIS, per axis, in full-resolution pixels squared, read off the passes
 * src/post.js runs (bloomScale 0.5). Each is a sum of independent stages, so the variances add exactly:
 *
 *   the bright pass         a 2x2 box of full-resolution texels                      0.25
 *   the composite           a bilinear upsample from half resolution, 0.25/0.75     0.75
 *   SMALL                   [1 2 1] x [1 2 1] on the bright target (four fetches     2 = 0.5 texel^2
 *                           at +-0.5 texel in the combine pass)
 *   P_0                     BINOMIAL9 at one half-resolution texel (2 px)            4 x 2.854
 *   P_k, k >= 1             a 2x2 box and BINOMIAL9 at one level-k texel, t_k =     (0.0625 + 2.854) t_k^2
 *                           2^(k+1) px, on P_(k-1)
 *   and its upsample        bilinear from t_k to the half-resolution texel; the      t_k^2 / 6
 *                           interpolation variance f(1-f) averaged over its phase
 *
 * Exact as second moments. The shapes are a binomial for SMALL and P_0 and, from P_1 on, a convolution of
 * so many stages that the central limit theorem makes it a Gaussian to well inside the fit's residual;
 * tools/glare-shape.mjs renders the result and checks it against the function rather than trusting this.
 */
export function glareVariances(levels = GLARE_LEVELS) {
  const BRIGHT = 0.25, UP = 0.75;
  const out = [{ name: 'small', v: BRIGHT + 2 + UP }];
  let cascade = BRIGHT + BINOMIAL9_VAR * 4;
  out.push({ name: 'P0', v: cascade + UP });
  for (let k = 1; k < levels; k++) {
    const t = 2 ** (k + 1);
    cascade += (0.0625 + BINOMIAL9_VAR) * t * t;
    out.push({ name: `P${k}`, v: cascade + t * t / 6 + UP });
  }
  return out;
}

/** A 2D isotropic Gaussian of per-axis variance v, unit integral, at radius r. */
const gauss2 = (v, r) => Math.exp(-r * r / (2 * v)) / (2 * Math.PI * v);

/**
 * THE TARGET: the function over its domain at `pxDeg` degrees a pixel, as a per-pixel weight (sr^-1 x the
 * pixel's solid angle). Zero outside the domain. Not normalised: its integral is the function's own
 * share of a point's light in the domain, which fitGlareWeights reports.
 */
export function glareTarget(r, pxDeg, observer = GLARE_OBSERVER) {
  const th = r * pxDeg;
  if (!inGlareDomain(th)) return 0;
  const omega = (pxDeg * Math.PI / 180) ** 2;
  return cieGlareSpread(th, observer.age, observer.pigment) * omega;
}

/** Lawson-Hanson non-negative least squares on the normal equations, for the handful of unknowns here. */
export function nnls(A, b, maxIter = 200) {
  const m = A.length, n = A[0].length;
  const x = new Array(n).fill(0);
  const P = new Array(n).fill(false);
  const grad = () => {
    const w = new Array(n).fill(0);
    for (let q = 0; q < m; q++) {
      let ax = 0;
      for (let j = 0; j < n; j++) ax += A[q][j] * x[j];
      const res = b[q] - ax;
      for (let j = 0; j < n; j++) w[j] += A[q][j] * res;
    }
    return w;
  };
  // Unconstrained least squares on the passive columns, by the normal equations and partial pivoting.
  const solveP = () => {
    const idx = []; for (let j = 0; j < n; j++) if (P[j]) idx.push(j);
    const k = idx.length;
    const M = Array.from({ length: k }, () => new Array(k + 1).fill(0));
    for (let q = 0; q < m; q++) {
      for (let a = 0; a < k; a++) {
        const va = A[q][idx[a]];
        for (let c = 0; c < k; c++) M[a][c] += va * A[q][idx[c]];
        M[a][k] += va * b[q];
      }
    }
    for (let c = 0; c < k; c++) {
      let p = c;
      for (let r = c + 1; r < k; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      const d = M[c][c];
      if (!(Math.abs(d) > 1e-300)) throw new Error('nnls: singular normal equations');
      for (let r = 0; r < k; r++) {
        if (r === c) continue;
        const f = M[r][c] / d;
        for (let cc = c; cc <= k; cc++) M[r][cc] -= f * M[c][cc];
      }
    }
    const s = new Array(n).fill(0);
    for (let a = 0; a < k; a++) s[idx[a]] = M[a][k] / M[a][a];
    return s;
  };
  const tol = 1e-12;
  for (let it = 0; it < maxIter; it++) {
    const w = grad();
    let jmax = -1, wmax = tol;
    for (let j = 0; j < n; j++) if (!P[j] && w[j] > wmax) { wmax = w[j]; jmax = j; }
    if (jmax < 0) return x;
    P[jmax] = true;
    for (let inner = 0; inner < 4 * n; inner++) {
      const s = solveP();
      let ok = true;
      for (let j = 0; j < n; j++) if (P[j] && !(s[j] > tol)) { ok = false; break; }
      if (ok) { for (let j = 0; j < n; j++) x[j] = s[j]; break; }
      let alpha = Infinity;
      for (let j = 0; j < n; j++) {
        if (P[j] && !(s[j] > tol)) { const a = x[j] / (x[j] - s[j]); if (a < alpha) alpha = a; }
      }
      for (let j = 0; j < n; j++) x[j] += alpha * (s[j] - x[j]);
      for (let j = 0; j < n; j++) if (P[j] && !(x[j] > tol)) { P[j] = false; x[j] = 0; }
    }
  }
  return x;
}

/** Is an angle in degrees inside the CIE domain? The one test: the target's, and the selftest's census of the grid. */
export function inGlareDomain(thetaDeg) {
  return thetaDeg >= GLARE_DOMAIN_DEG[0] && thetaDeg <= GLARE_DOMAIN_DEG[1];
}

/** The radius grid the fit is taken on: the domain in pixels, 20 samples an e-fold. Its first sample is the
 *  domain's edge, and `exp(log(r0))` times the pixel size is 0.1 deg only to within a rounding (fitTarget). */
export function fitRadii(pxDeg) {
  const r0 = GLARE_DOMAIN_DEG[0] / pxDeg, r1 = GLARE_DOMAIN_DEG[1] / pxDeg;
  const out = [];
  for (let lr = Math.log(r0); lr <= Math.log(r1) + 1e-9; lr += 0.05) out.push(Math.exp(lr));
  return out;
}

/**
 * THE TARGET AT A GRID RADIUS, its angle clamped into the domain. The grid's ends ARE the domain's ends, so a
 * rounding there must not turn a sample of the edge into a sample of nothing. That was a defect, found by the
 * district probe listening for page errors: at about one camera pixel size in ten (36,364 of 350,468 keys, fov 30
 * to 100 at heights 600 to 2160; fov 48 at 720 px, fov 70 at 900 and fov 55 at 2160 among them) the FIRST of the
 * grid's 115 samples - always the first, never another - rounded to under 0.1 deg by at most 2.8e-17 deg, one ulp;
 * `glareTarget` read it as outside and returned 0, that row of the fit divided by it, NNLS met Infinity and
 * returned no weight, and `fitGlareWeights` threw in the RENDER PATH - every frame, for a camera that stays on
 * such a key, and at 3,911 of the 37,224 keys the selftest walks. Dropping the sample instead stops the throw and costs
 * continuity: the gain then steps by up to 17% between two keys 0.02% apart, because the edge sample is where the
 * function is steepest. Clamping keeps the sample and its value: where the angle is inside the domain this is
 * `glareTarget` to the bit, and the fit at every key that fitted before is bit-identical.
 */
function fitTarget(r, pxDeg, observer) {
  const th = Math.min(Math.max(r * pxDeg, GLARE_DOMAIN_DEG[0]), GLARE_DOMAIN_DEG[1]);
  const omega = (pxDeg * Math.PI / 180) ** 2;
  return cieGlareSpread(th, observer.age, observer.pigment) * omega;
}

/**
 * THE WEIGHTS, for a camera at `pxDeg` degrees a pixel: non-negative, fitted to the target's SHAPE on the
 * relative error over the domain (so 300 px of tail counts as much as 3 px of rim), then scaled to unit
 * energy - the composite's bloomStrength is the amount (see the header).
 *
 * Returns the weights, each basis' variance, the unnormalised fit's energy (the function's own amount,
 * for the record), the target's own integral over the domain, and the residual - fit over target, min and
 * max - in octave bands, which is what a gate checks.
 */
export function fitGlareWeights(pxDeg, opts = {}) {
  if (!(pxDeg > 0) || !Number.isFinite(pxDeg)) throw new Error(`fitGlareWeights: not an angular pixel size: ${pxDeg}`);
  const observer = opts.observer ?? GLARE_OBSERVER;
  const basis = glareVariances(opts.levels ?? GLARE_LEVELS);
  const radii = fitRadii(pxDeg);
  const T = radii.map((r) => fitTarget(r, pxDeg, observer));
  const A = radii.map((r, q) => basis.map((bk) => gauss2(bk.v, r) / T[q]));
  const raw = nnls(A, radii.map(() => 1));
  const energy = raw.reduce((a, v) => a + v, 0);
  if (!(energy > 0)) throw new Error('fitGlareWeights: the fit found no weight');
  const weights = raw.map((v) => v / energy);
  // The target's own integral over the domain, by the trapezium rule on a log grid.
  let targetEnergy = 0;
  for (let q = 1; q < radii.length; q++) {
    const a = radii[q - 1], c = radii[q];
    targetEnergy += 0.5 * (T[q - 1] * 2 * Math.PI * a + T[q] * 2 * Math.PI * c) * (c - a);
  }
  const fitAt = (r) => basis.reduce((s, bk, k) => s + raw[k] * gauss2(bk.v, r), 0);
  const r0 = radii[0], r1 = radii[radii.length - 1];
  const bands = [];
  for (let lo = r0; lo < r1; lo *= 2) {
    const hi = Math.min(r1, lo * 2);
    let mn = Infinity, mx = -Infinity;
    for (let r = lo; r <= hi * (1 + 1e-9); r *= 1.02) {
      const q = fitAt(r) / glareTarget(r, pxDeg, observer);
      if (Number.isFinite(q)) { mn = Math.min(mn, q); mx = Math.max(mx, q); }
    }
    bands.push({ lo: +lo.toFixed(3), hi: +hi.toFixed(3), min: mn, max: mx });
  }
  return { pxDeg, observer, basis: basis.map((bk) => ({ name: bk.name, sigma: Math.sqrt(bk.v) })),
    variances: basis.map((bk) => bk.v), weights, absoluteEnergy: energy, targetEnergy, bands };
}

/** The fitted kernel at radius r px: unit energy, the sum the GPU draws (before bloomStrength). */
export function glareKernelAt(r, fit) {
  return fit.variances.reduce((s, v, k) => s + fit.weights[k] * gauss2(v, r), 0);
}

/** A camera's angular size of one pixel at the frame's centre, in degrees: fov in degrees, height in px. */
export function pixelDegrees(fovDeg, heightPx) {
  return (180 / Math.PI) * 2 * Math.tan((fovDeg * Math.PI / 180) / 2) / heightPx;
}

/**
 * A small cache, keyed on the pixel size to five significant figures: a chase camera's fov eases between
 * 62 and 68 degrees over about a second, and a refit is a few hundred microseconds, so this keeps the
 * steady state free and the transition cheap. Deterministic: the same key fits the same weights.
 */
export class GlareFitCache {
  constructor(size = 8) { this.size = size; this.map = new Map(); this.fits = 0; }
  get(pxDeg) {
    const key = Number(pxDeg).toPrecision(5);
    let f = this.map.get(key);
    if (!f) {
      f = fitGlareWeights(Number(key));
      this.fits++;
      this.map.set(key, f);
      if (this.map.size > this.size) this.map.delete(this.map.keys().next().value);
    }
    return f;
  }
}
