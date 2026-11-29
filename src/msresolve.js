// BACKLOG #150: A MULTISAMPLED EDGE, RESOLVED WHERE THE DISPLAY SEES IT.
//
// src/post.js draws the scene into a 4-sample HDR target and three resolves it with a blit, which AVERAGES
// LINEAR LIGHT; the tone map and the display encode run afterwards, in the composite. A pixel a quarter
// covered by a dark pole and three quarters by sky therefore resolves to three quarters of the sky's radiance,
// and the display chain - concave from the encode up through ACES's shoulder - puts that most of the way to
// the sky's displayed value. The edge's coverage WAS resolved; the display spends almost all of it on one side.
// What a viewer reads as an anti-aliased edge is a ramp in DISPLAYED values, so the resolve the display wants
// is the mean of each sample's displayed value, not the displayed value of the samples' mean.
//
// WebGL2 has no sampler2DMS, so the resolve cannot be done per sample in a shader. Karis's workaround writes a
// reversible compression out of every material INTO the multisampled target and inverts it after the blit. That
// puts every reader of the HDR target (the bright pass, the composite, the alpha tags, every probe that reads
// post.hdr) on compressed values, and every BLENDED draw (the additive glows, the multiplied contact shadows,
// the normal-blended rings) on a blend in the wrong space - an additive glow over a bright surface sums past the
// compression's ceiling and decodes to infinity. So the compressed value is written BESIDE the HDR instead:
//
//   attachment 0   the HDR, exactly as before: what the bright pass, the AO and the alpha tags read
//   attachment 1   RGBA half float, per sample: a H(the surface's exposed luma), a times its linear luma, and a,
//                  where a is what the blended draws over that sample have left of the surface (1 if none)
//
// Both are resolved by the same blit. A pixel whose samples all agree reads back H^-1(mean H) = its own luma,
// to within half-float rounding, and is left ALONE (not rounded, not rescaled: the composite's arithmetic does
// not run on it). A pixel whose samples disagree reads back the luma whose DISPLAYED value is the mean of its
// samples' displayed values, and the composite takes the difference off the pixel.
//
// A BLENDED DRAW ATTENUATES ATTACHMENT 1 EXACTLY AS ITS OWN BLEND ATTENUATES THE SURFACE IN ATTACHMENT 0. It
// writes zero colour, and an alpha chosen so that three's blend function, applied to attachment 1, multiplies
// all three channels by the factor the draw leaves of what is under it: 1 - alpha for a normal blend, the
// colour's luma for a multiply, 1 for an additive glow. So the surface stays readable as (R/B, G/B) - its own
// H and luma, the attenuation cancelling - and B says how much of it reaches the pixel, so the correction takes
// off a B-weighted share of the surface's own difference and leaves an overlay's own light where it was. The
// first version wrote the blend's IDENTITY instead (0, or 1 for a multiply), which keeps the surface readable
// and says nothing about how much of it the pixel still shows: it took the surface's whole difference off a
// pixel a shop window, a road marking or a contact shadow had mostly replaced, and the page's normal and
// multiply strips read 13 and 61 display levels off the display ramp where the linear resolve reads 8 and 23 -
// worse than doing nothing. (A row also showed that the multiply branch it carried was the same program as
// the one without it: three's premultiplied multiply is DST_COLOR, ONE_MINUS_SRC_ALPHA, for which zero is as
// much an identity as one.)
//
// H IS THE COMPOSITE'S OWN DISPLAY CHAIN, NOT A STAND-IN FOR IT. Karis's c/(1+max c) is a Reinhard curve and is
// nearly linear below an exposed value of 1, which is where this district's skies are (fivepoints noon 0.39), so
// it moves a pole's edge pixel by 3-8% of the step; the curve the edge is SEEN through is the sRGB encode on
// ACES. So H(x) = encode(aces(x)), the composite's own, on the exposed luma - and it cannot stay that all the
// way up, for two reasons the derivation below states with numbers: ACES clamps at 7.24, so the chain is not
// invertible above an exposed value of about 67, and long before that its slope is so small that half-float
// rounding of H decodes to a 10%-wide band of radiance. So H follows the chain up to the knee x0 where x T'(x)
// - the chain's slope per stop - is largest, and continues from there as T(x0) + x0 T'(x0) ln(x / x0): the same
// value and slope at the join, the display's own ln-like compression above it, and a decode error that is the
// same small fraction of x at every brightness the target can hold. x0 is not chosen: it is the maximum, and
// it is where the continuation's precision is best, because x0 T'(x0) is the continuation's slope per stop.
//
// The vendored three.js reaches every material that draws into the HDR target through two chunks this module
// patches at import: `colorspace_pars_fragment`, which three inlines into the PREFIX of every non-raw fragment
// shader (built-in and ShaderMaterial alike), declares the second output and H; `colorspace_fragment`, which
// every colour shader in the build includes after its last colour write (the sky dome and the weather included),
// writes it. Both are inert unless the material carries the define HDR_MS_LUMA, which MsResolveMaterials sets
// on every material in the scene while the display resolve is on and removes when it goes off - so with it off
// every shader in the build is the text it was before this module existed, and the frame is the build before,
// bit for bit, by construction rather than by luck.
import * as THREE from '../vendor/three.module.min.js';

// ------------------------------------------------------------------ the composite's display chain, in JS
// src/post.js COMPOSITE_FRAG: aces() (Narkowicz) and the piecewise sRGB encode with its 0.41666 exponent. The
// rolloff in front of ACES is the identity below highlightKnee (0.5), and the knee derived here sits under it,
// which deriveMsKnee asserts rather than assumes.
export const ACES_FIT = Object.freeze({ a: 2.51, b: 0.03, c: 2.43, d: 0.59, e: 0.14 });
export const ENCODE_POW = 0.41666;
export const ROLLOFF_KNEE = 0.5;
export const MS_LUMA = Object.freeze([0.2126, 0.7152, 0.0722]);

export function aces(x) {
  const { a, b, c, d, e } = ACES_FIT;
  return Math.max(0, Math.min(1, (x * (a * x + b)) / (x * (c * x + d) + e)));
}
export function acesInv(y) {
  const { a, b, c, d, e } = ACES_FIT;
  const A = a - c * y, B = b - d * y, C = -e * y;
  return (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
}
export const encode = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, ENCODE_POW) - 0.055);
export const decode = (h) => (h <= 0.04045 ? h / 12.92 : Math.pow((h + 0.055) / 1.055, 1 / ENCODE_POW));
/** The display chain below the rolloff's knee: exposed linear value to encoded display value, 0..1. */
export const displayT = (x) => encode(aces(Math.max(0, x)));
/** The composite's whole chain on an exposed value, the rolloff included (src/post.js highlightRolloff). */
export function displayChain(x, knee = ROLLOFF_KNEE, ceil = 8) {
  const v = Math.max(0, x), S = ceil - knee;
  const r = S <= 0 || v <= knee ? v : knee + (S * (v - knee)) / (S + (v - knee));
  return encode(aces(r));
}

/**
 * The join. x0 maximises x T'(x) over (0, ROLLOFF_KNEE): found by a log scan, refined by golden section,
 * rounded to six significant figures so the GLSL literal and this mirror are the same number.
 */
export function deriveMsKnee() {
  const dT = (x) => (displayT(x * (1 + 1e-5)) - displayT(x * (1 - 1e-5))) / (2e-5 * x);
  const g = (x) => x * dT(x);
  let best = -Infinity, bx = 0;
  for (let l = -5; l < Math.log10(ROLLOFF_KNEE); l += 0.001) { const x = 10 ** l, v = g(x); if (v > best) { best = v; bx = x; } }
  let lo = bx * 0.99, hi = bx * 1.01;
  const phi = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 80; i++) {
    const m1 = hi - phi * (hi - lo), m2 = lo + phi * (hi - lo);
    if (g(m1) > g(m2)) hi = m2; else lo = m1;
  }
  const x0 = Number((0.5 * (lo + hi)).toPrecision(6));
  if (!(x0 > 0 && x0 < ROLLOFF_KNEE)) throw new Error(`deriveMsKnee: x0 ${x0} is not under the rolloff's knee ${ROLLOFF_KNEE}`);
  const t0 = Number(displayT(x0).toPrecision(9)), s = Number((x0 * dT(x0)).toPrecision(9));
  return { x0, t0, s };
}
export const MS_KNEE = Object.freeze(deriveMsKnee());

/** H and its inverse, exactly as the GLSL below computes them. x is an EXPOSED luma. */
export function msH(x, k = MS_KNEE) {
  return x <= k.x0 ? displayT(x) : k.t0 + k.s * Math.log(x / k.x0);
}
export function msHinv(h, k = MS_KNEE) {
  return h <= k.t0 ? acesInv(decode(h)) : k.x0 * Math.exp((h - k.t0) / k.s);
}

/** Round to the nearest IEEE half (positive finite input), as a half-float attachment stores a value. */
export function toHalf(v) {
  if (!(v > 0)) return v === 0 ? 0 : v;
  const e = Math.floor(Math.log2(v));
  const step = e < -14 ? 2 ** -24 : 2 ** (e - 10);
  const r = Math.round(v / step) * step;
  return r > 65504 ? Infinity : r;
}

/** The most attenuating blended draws the overlay snap is derived for, stacked over one sample. */
export const MS_OVERLAY_STACK = 3;

/**
 * Three derived numbers the composite applies the correction with.
 *
 *   floor    the exposed luma under which the display reads byte 0 whatever is done to it: T(x) = 0.5/255. A
 *            pixel that dark is left alone, which also keeps H out of half float's subnormal range, where its
 *            rounding is no longer relative.
 *   snap     the largest relative error a pixel whose four samples AGREE, and that no blended draw has
 *            attenuated (B exactly 1), comes back with: H rounded to half, decoded, against the luma half-rounded
 *            beside it, swept over every exposed value from the floor to 65504. A pixel whose correction is under
 *            it is a pixel the resolve did not mix, and is not touched.
 *   overlay  the same bound for a pixel under blended draws (B < 1), decoded as (R/B, G/B). Each attenuating
 *            blend rounds R, G and B to half once more, so with N of them stacked and the resolve's own rounding
 *            each quotient carries (2N + 3) half roundings to first order, and H^-1 multiplies the H quotient's
 *            relative error by H / (x H'), whose largest value over the range is taken off the same sweep (the
 *            top of the log continuation, where it is H / s). A BOUND, not a sample: a sampled sweep of stacked
 *            roundings reads under it, which aa-resolve --selftest asserts. N is MS_OVERLAY_STACK.
 */
export function deriveMsSnap(k = MS_KNEE) {
  const floor = acesInv(decode(0.5 / 255));
  let worst = 0, at = 0, gain = 0;
  for (let l = Math.log10(floor); l <= Math.log10(65504); l += 2e-5) {
    const x = 10 ** l;
    const err = Math.abs(msHinv(toHalf(msH(x, k)), k) / x - 1);
    if (err > worst) { worst = err; at = x; }
  }
  // H / (x H'): what H^-1 multiplies a relative error in H by. Smooth, so a coarser scan of the same range.
  const gainAt = (x) => msH(x, k) / (x * (msH(x * (1 + 1e-6), k) - msH(x * (1 - 1e-6), k)) / (2e-6 * x));
  for (let l = Math.log10(floor); l < Math.log10(65504); l += 1e-3) gain = Math.max(gain, gainAt(10 ** l));
  gain = Math.max(gain, gainAt(65504));
  // + the linear luma's own half rounding (2^-11 relative) + float32 arithmetic in the decode (2^-20).
  const snap = worst + 2 ** -11 + 2 ** -20;
  const overlay = (gain + 1) * (2 * MS_OVERLAY_STACK + 3) * 2 ** -11 + 2 ** -20;
  return { floor: Number(floor.toPrecision(6)), snap: Number(snap.toPrecision(6)), overlay: Number(overlay.toPrecision(6)),
    worstH: worst, worstAt: at, gain };
}
export const MS_SNAP = Object.freeze(deriveMsSnap());
/** Smallest normal half: a stored channel under it was rounded absolutely, not relatively, and is not decoded. */
export const HALF_NORMAL = 2 ** -14;
/**
 * An attenuation closer to 1 than this is written as none: B then stays exactly 1, and a pixel whose B reads 1 is
 * a pixel no blend touched - so the opaque snap is never applied to a surface a rounding has moved.
 */
export const MS_ATTEN_EPS = 2 ** -11;

/**
 * The composite's msRatio, in JS: the luma the display's own average asks for over the luma the linear average
 * gave, for a resolved attachment 1 m = [R, G, B] at exposure k; 1 where the pixel is left alone. Used by the
 * gate's predictions, so the page is held to the same rule the shader applies rather than to a second copy of it.
 */
export function msRatioJS(m, k, snaps = MS_SNAP) {
  const [R, G, B] = m;
  if (!(R >= HALF_NORMAL) || !(G >= HALF_NORMAL) || !(B >= HALF_NORMAL)) return 1;
  const h = R / B, l = G / B;
  if (!(l * k >= snaps.floor) || !(l < 60000)) return 1;
  const r = msHinv(h) / k / l;
  const snap = B === 1 ? snaps.snap : snaps.overlay;
  return r >= 0 && r < 1 - snap ? r : 1;
}

const f9 = (v) => v.toPrecision(9);

// ------------------------------------------------------------------ the shader halves
const DECL_MARK = '/* #150 ms-resolve: declaration */';
const WRITE_MARK = '/* #150 ms-resolve: write */';
/** Appended to colorspace_pars_fragment, which three inlines into every non-raw fragment shader's prefix. */
export const MS_PARS_GLSL = `
${DECL_MARK}
#ifdef HDR_MS_LUMA
layout( location = 1 ) out highp vec4 pc_msLuma;
#ifndef TONE_MAPPING
uniform float toneMappingExposure;
#endif
float msAces( float x ) {
	return clamp( ( x * ( ${ACES_FIT.a} * x + ${ACES_FIT.b} ) ) / ( x * ( ${ACES_FIT.c} * x + ${ACES_FIT.d} ) + ${ACES_FIT.e} ), 0.0, 1.0 );
}
float msEncode( float v ) {
	return v <= 0.0031308 ? v * 12.92 : 1.055 * pow( v, ${ENCODE_POW} ) - 0.055;
}
// H: the composite's display chain on an exposed luma below the knee, its logarithmic continuation above.
float msH( float x ) {
	return x <= ${f9(MS_KNEE.x0)} ? msEncode( msAces( x ) ) : ${f9(MS_KNEE.t0)} + ${f9(MS_KNEE.s)} * log( x / ${f9(MS_KNEE.x0)} );
}
// The second output, per sample. A surface writes H(exposed luma), its linear luma and 1. A blended draw writes
// zero colour and the alpha that makes its own blend multiply attachment 1 by what it leaves of the surface: c is
// the fragment's colour BEFORE premultiplied_alpha_fragment, which three runs after this chunk.
void msLumaWrite( vec4 c ) {
#if defined( OPAQUE ) || defined( ALPHA_TO_COVERAGE )
	float l = dot( max( c.rgb, vec3( 0.0 ) ), vec3( ${MS_LUMA.join(', ')} ) );
	pc_msLuma = vec4( msH( l * toneMappingExposure ), l, 1.0, 1.0 );
#elif defined( HDR_MS_ADDITIVE )
	pc_msLuma = vec4( 0.0 );
#elif defined( HDR_MS_MULTIPLY )
	// DST_COLOR, ONE_MINUS_SRC_ALPHA: the surface is multiplied by c.rgb * c.a + 1 - c.a, so attachment 1 by its luma.
	float msKeep = clamp( dot( c.rgb, vec3( ${MS_LUMA.join(', ')} ) ) * c.a + 1.0 - c.a, 0.0, 1.0 );
	pc_msLuma = vec4( 0.0, 0.0, 0.0, msKeep > ${f9(1 - MS_ATTEN_EPS)} ? 0.0 : 1.0 - msKeep );
#else
	// Normal, premultiplied or not: ONE or SRC_ALPHA on zero, ONE_MINUS_SRC_ALPHA on the surface.
	float msA = clamp( c.a, 0.0, 1.0 );
	pc_msLuma = vec4( 0.0, 0.0, 0.0, msA < ${f9(MS_ATTEN_EPS)} ? 0.0 : msA );
#endif
}
#endif`;
/** Appended to colorspace_fragment, which every colour shader in the build includes after its colour is final. */
export const MS_WRITE_GLSL = `
${WRITE_MARK}
#ifdef HDR_MS_LUMA
	msLumaWrite( gl_FragColor );
#endif`;

/**
 * The composite's half (src/post.js COMPOSITE_FRAG, under #ifdef MS_RESOLVE): the inverse of H, and the
 * correction. `m` is the resolved attachment 1, (mean a H, mean a luma, mean a), and k the frame's exposure.
 */
export const MS_COMPOSITE_GLSL = `
float msHinv( float h ) {
  if ( h <= ${f9(MS_KNEE.t0)} ) {
    float v = h <= 0.04045 ? h / 12.92 : pow( ( h + 0.055 ) / 1.055, ${f9(1 / ENCODE_POW)} );
    float A = ${ACES_FIT.a} - ${ACES_FIT.c} * v, B = ${ACES_FIT.b} - ${ACES_FIT.d} * v, C = - ${ACES_FIT.e} * v;
    return ( - B + sqrt( B * B - 4.0 * A * C ) ) / ( 2.0 * A );
  }
  return ${f9(MS_KNEE.x0)} * exp( ( h - ${f9(MS_KNEE.t0)} ) / ${f9(MS_KNEE.s)} );
}
// The luma the display's own average of the samples asks for, over the luma the linear average gave, for the
// surface under every blended draw; 1 where the samples agree. m is the resolved attachment 1, (a H, a luma, a).
// Every comparison is written so that a NaN fails it and leaves the pixel alone. msRatioJS is this, in JS.
float msRatio( vec4 m, float k ) {
  if ( !( m.x >= ${f9(HALF_NORMAL)} ) || !( m.y >= ${f9(HALF_NORMAL)} ) || !( m.z >= ${f9(HALF_NORMAL)} ) ) return 1.0;
  float h = m.x / m.z, l = m.y / m.z;
  if ( !( l * k >= ${f9(MS_SNAP.floor)} ) || !( l < 60000.0 ) ) return 1.0;
  float r = ( msHinv( h ) / k ) / l;
  float snap = m.z == 1.0 ? ${f9(MS_SNAP.snap)} : ${f9(MS_SNAP.overlay)};
  return ( r >= 0.0 && r < 1.0 - snap ) ? r : 1.0;
}`;

/**
 * Patch the two chunks once. Exported so a gate can run it against a copy of the chunk table and assert the
 * seams, the idempotence and the inertness without a GL context. Throws if a seam is missing: an injection that
 * matches nothing renders perfectly and measures as "the fix does nothing" (CLAUDE.md).
 * @returns {boolean} true if it patched, false if the table was already patched
 */
export function patchMsResolveChunks(chunks = THREE.ShaderChunk) {
  const pars = chunks.colorspace_pars_fragment, out = chunks.colorspace_fragment;
  if (typeof pars !== 'string' || typeof out !== 'string') {
    throw new Error('patchMsResolveChunks: this three build has no colorspace_pars_fragment / colorspace_fragment chunk');
  }
  const a = pars.includes(DECL_MARK), b = out.includes(WRITE_MARK);
  if (a && b) return false;
  if (a !== b) throw new Error('patchMsResolveChunks: the chunk table is half patched');
  if (!out.includes('gl_FragColor')) {
    throw new Error('patchMsResolveChunks: colorspace_fragment no longer writes gl_FragColor; the second output would be written before the colour is final');
  }
  chunks.colorspace_pars_fragment = pars + MS_PARS_GLSL;
  chunks.colorspace_fragment = out + MS_WRITE_GLSL;
  return true;
}
// At import, before any program can compile (src/post.js imports this module), for the reason tagEmissionInAlpha
// gives: a program compiled before the patch keeps the unpatched chunk for its cached life.
patchMsResolveChunks();

/** Whether a fragment shader source reaches the write: through the chunk, or by calling it itself. */
export function writesMsLuma(fragmentShader) {
  return typeof fragmentShader === 'string' &&
    (fragmentShader.includes('#include <colorspace_fragment>') || fragmentShader.includes('msLumaWrite('));
}

const BUILTIN_WRITES = (() => {
  // Every built-in material whose ShaderLib fragment shader includes colorspace_fragment: the colour shaders.
  // meshnormal, depth and distanceRGBA do not, and none of them is a colour that belongs in the HDR target.
  const s = new Set();
  for (const [name, lib] of Object.entries(THREE.ShaderLib)) if (writesMsLuma(lib.fragmentShader)) s.add(name);
  return s;
})();
/** Every define this module sets on a material: all of them come off together. */
export const MS_DEFINES = Object.freeze(['HDR_MS_LUMA', 'HDR_MS_ADDITIVE', 'HDR_MS_MULTIPLY']);
const LIB_OF = {
  MeshBasicMaterial: 'basic', MeshLambertMaterial: 'lambert', MeshPhongMaterial: 'phong',
  MeshStandardMaterial: 'standard', MeshPhysicalMaterial: 'physical', MeshToonMaterial: 'toon',
  MeshMatcapMaterial: 'matcap', PointsMaterial: 'points', LineBasicMaterial: 'basic',
  LineDashedMaterial: 'dashed', SpriteMaterial: 'sprite', ShadowMaterial: 'shadow',
  MeshNormalMaterial: 'normal', MeshDepthMaterial: 'depth', MeshDistanceMaterial: 'distanceRGBA',
};

/**
 * The material half: sets HDR_MS_LUMA (and HDR_MS_ADDITIVE or HDR_MS_MULTIPLY on those blends) on every material
 * in the scene while the display resolve is on, takes them off again when it goes off, and keeps a census of what
 * it found. A material it cannot vouch for - a RawShaderMaterial, which gets no prefix (and, GLSL ES 1.00, is not
 * drawn at all into a two-attachment target); a ShaderMaterial that never reaches the write; a built-in whose
 * shader does not; a custom blend, whose attenuation it cannot know; a subtractive one, which nothing in the build
 * uses and the gate page does not exercise - is REFUSED, and a refusal is all or nothing:
 * `applied` is false, every define comes off, and src/post.js builds the target with one attachment, so that frame
 * is the linear build bit for bit rather than a frame with a material missing or an attachment read undefined.
 */
export class MsResolveMaterials {
  constructor() {
    this.touched = new Set();
    this.census = MsResolveMaterials.empty(false);
  }

  static empty(on) {
    return { on, applied: false, materials: 0, builtIn: 0, shader: 0, opaque: 0, coverage: 0,
      blended: { normal: 0, additive: 0, subtractive: 0, multiply: 0 }, refused: [] };
  }

  /** Bring every material in `scene` to `on`. Cheap when nothing changed: one traversal, no recompile. */
  sync(scene, on) {
    const census = MsResolveMaterials.empty(on);
    const found = [];
    if (on) {
      const seen = new Set();
      scene.traverse((o) => {
        if (!o.material) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!m || seen.has(m)) continue;
          seen.add(m);
          census.materials++;
          const why = this._refuse(m);
          if (why) { census.refused.push(`${m.type}${m.name ? ` "${m.name}"` : ''}${o.name ? ` on ${o.name}` : ''}: ${why}`); continue; }
          if (m.isShaderMaterial) census.shader++; else census.builtIn++;
          const blended = m.transparent || m.blending !== THREE.NormalBlending;
          if (m.alphaToCoverage) census.coverage++;
          else if (!blended) census.opaque++;
          else census.blended[{ [THREE.NormalBlending]: 'normal', [THREE.AdditiveBlending]: 'additive',
            [THREE.SubtractiveBlending]: 'subtractive', [THREE.MultiplyBlending]: 'multiply' }[m.blending] ?? 'normal']++;
          found.push(m);
        }
      });
    }
    census.applied = on && census.refused.length === 0;
    if (census.applied) {
      for (const m of found) {
        const blend = { [THREE.AdditiveBlending]: 'HDR_MS_ADDITIVE', [THREE.MultiplyBlending]: 'HDR_MS_MULTIPLY' }[m.blending] ?? null;
        const d = m.defines ?? (m.defines = {});
        const has = MS_DEFINES.filter((n) => n in d);
        const want = blend ? ['HDR_MS_LUMA', blend] : ['HDR_MS_LUMA'];
        if (has.length !== want.length || !want.every((n) => n in d)) {
          for (const n of MS_DEFINES) delete d[n];
          for (const n of want) d[n] = '';
          m.needsUpdate = true;
        }
        this.touched.add(m);
      }
    } else {
      for (const m of this.touched) {
        if (m.defines && MS_DEFINES.some((n) => n in m.defines)) {
          for (const n of MS_DEFINES) delete m.defines[n];
          m.needsUpdate = true;
        }
      }
      this.touched.clear();
    }
    this.census = census;
    return census;
  }

  _refuse(m) {
    if (m.isRawShaderMaterial) return 'a RawShaderMaterial gets no prefix and cannot declare the second output';
    if (m.blending === THREE.CustomBlending) return 'a custom blend: its attenuation of the surface is not known here';
    if (m.blending === THREE.SubtractiveBlending) return 'a subtractive blend: nothing in the build uses one and the gate page does not exercise it';
    if (m.blending === THREE.NoBlending && m.transparent) return 'an unblended transparent draw would overwrite the surface under it';
    if (m.isShaderMaterial) return writesMsLuma(m.fragmentShader) ? null : 'its fragment shader never reaches colorspace_fragment or msLumaWrite';
    const lib = LIB_OF[m.type];
    if (!lib) return `no ShaderLib entry is known for ${m.type}`;
    if (!BUILTIN_WRITES.has(lib)) return `three's ${lib} shader does not include colorspace_fragment`;
    return null;
  }
}
