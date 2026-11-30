// #151: IS THERE ANYTHING INSIDE A LIT WINDOW? The local-detail index, its selftest, and the probe
// that applies it to every lit window in a hero frame.
//
// #123's blind reviewer read "a local-detail index" of 0.006-0.0066 inside one lit window at
// fivepoints night, against 0.144-0.148 on the brick beside it and 0.093-0.096 on the pavement, and
// called the window a smooth gradient with nothing inside it. Their index is not defined anywhere in
// the repo, so this is this repo's own, with a selftest, and it is the instrument every number in
// BACKLOG #151 is read on.
//
// THE INDEX. Per pixel, linear luminance Y (the PNG's sRGB bytes decoded, Rec.709 weights); its
// high-pass d = Y - B, where B is the 3x3 binomial blur [1 2 1; 2 4 2; 1 2 1] / 16; and over a
// region, the mean of |d| over the mean of Y:
//
//     LDI = sum |Y - B| / sum Y        over the region's pixels whose whole 3x3 is inside it
//
// What that buys, each proved in the selftest:
//   - a flat field and a LINEAR ramp read 0 to rounding: a symmetric kernel reproduces a linear
//     function, so a smooth gradient - which is what the reviewer described - has nothing here;
//   - it is a ratio in LINEAR light, so an exposure change (a pure scale) leaves it exactly alone
//     (CLAUDE.md: prefer exposure-invariant metrics, and a ratio has to be taken in linear light);
//   - it never reads across the region's edge: only pixels whose whole kernel is inside count, so
//     a pane's frame, jamb or the wall beside it cannot lend the pane detail;
//   - the PNG's own quantisation sets a FLOOR, measured on an 8-bit smooth ramp at a lit pane's
//     level - so "0.006" can be read against what a perfectly smooth 8-bit gradient reads;
//   - readPNG's `channels` is honoured (3 for these screenshots) and a non-finite value throws, so
//     the two measurement bugs CLAUDE.md records under arm-diff cannot read as "no detail".
//
//   node tools/win-detail.mjs --selftest
//   node tools/win-detail.mjs --box <png> x0 x1 y0 y1 [label]...   the index in boxes of a PNG
import fs from 'node:fs';
import { readPNG } from './png.mjs';

// sRGB byte -> linear, as a table: the decode is the same 256 numbers for every pixel.
const LIN = new Float64Array(256);
for (let i = 0; i < 256; i++) { const v = i / 255; LIN[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }

/** Linear luminance of an 8-bit image as readPNG returns it. Throws on a stride that does not fit. */
export function lumaPlane(img) {
  const { width: w, height: h, channels: ch, data } = img ?? {};
  if (ch !== 3 && ch !== 4) throw new Error(`lumaPlane: ${ch} channels - readPNG gives 3 or 4, and a hardcoded stride is the bug`);
  if (!data || data.length !== w * h * ch) throw new Error(`lumaPlane: ${data?.length} bytes for ${w}x${h}x${ch}`);
  const Y = new Float64Array(w * h);
  for (let i = 0, o = 0; i < w * h; i++, o += ch) {
    Y[i] = 0.2126 * LIN[data[o]] + 0.7152 * LIN[data[o + 1]] + 0.0722 * LIN[data[o + 2]];
  }
  return { Y, w, h };
}

/** A float plane straight from numbers, for the selftest's exact cases. Non-finite throws. */
export function planeOf(w, h, fn) {
  const Y = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = fn(x, y);
    if (!Number.isFinite(v)) throw new Error(`planeOf: non-finite value ${v} at ${x},${y}`);
    Y[y * w + x] = v;
  }
  return { Y, w, h };
}

/** A rectangle as a mask, inclusive at both ends (the reviewer's "1285..1340" is 56 columns). */
export function boxMask(w, h, x0, x1, y0, y1) {
  const m = new Uint8Array(w * h);
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) m[y * w + x] = 1;
  }
  return m;
}

/**
 * THE INDEX over a mask. Returns { ldi, n, meanY } where n is the number of pixels that counted -
 * those whose whole 3x3 is in the mask. A region with no such pixel, or no light, has no index and
 * says so (ldi null), rather than reading 0, which is the flattering answer for "no detail".
 */
export function detailIndex(plane, mask) {
  const { Y, w, h } = plane;
  if (!mask || mask.length !== w * h) throw new Error(`detailIndex: mask of ${mask?.length} for ${w}x${h}`);
  let sumD = 0, sumY = 0, n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      if (!(mask[i - 1] && mask[i + 1] && mask[i - w] && mask[i + w]
        && mask[i - w - 1] && mask[i - w + 1] && mask[i + w - 1] && mask[i + w + 1])) continue;
      const b = (4 * Y[i] + 2 * (Y[i - 1] + Y[i + 1] + Y[i - w] + Y[i + w])
        + Y[i - w - 1] + Y[i - w + 1] + Y[i + w - 1] + Y[i + w + 1]) / 16;
      const d = Y[i] - b;
      if (!Number.isFinite(d) || !Number.isFinite(Y[i])) throw new Error(`detailIndex: non-finite at ${x},${y}`);
      sumD += Math.abs(d); sumY += Y[i]; n++;
    }
  }
  return { ldi: n > 0 && sumY > 0 ? sumD / sumY : null, n, meanY: n ? sumY / n : null };
}

/**
 * THE FLOOR: the index of a perfectly smooth vertical gradient between two sRGB levels, quantised to
 * 8 bits the way a screenshot is. A window reading at this number has nothing in it the PNG can show.
 */
export function quantisedRampFloor(top, bottom, w = 56, h = 91) {
  const data = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) data[(y * w + x) * 3 + c] = Math.round(top[c] + (bottom[c] - top[c]) * t);
    }
  }
  const pl = lumaPlane({ width: w, height: h, channels: 3, data });
  return detailIndex(pl, boxMask(w, h, 0, w - 1, 0, h - 1)).ldi;
}

// --------------------------------------------------------------------------------------- selftest
export function selftest() {
  const fails = [];
  const ck = (name, ok, got) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${name}   ${got}`); if (!ok) fails.push(name); };
  const W = 40, H = 30, all = boxMask(W, H, 0, W - 1, 0, H - 1);
  const ix = (fn, m = all) => detailIndex(planeOf(W, H, fn), m).ldi;

  ck('a flat field reads 0 to rounding (under 1e-14)', ix(() => 0.3) < 1e-14, ix(() => 0.3));
  const ramp = ix((x, y) => 0.1 + 0.01 * y + 0.003 * x);
  ck('a LINEAR ramp reads 0 to rounding - a smooth gradient has nothing in it', ramp < 1e-14, ramp);
  const quad = ix((x, y) => 0.2 + 0.0004 * y * y);
  ck('a gently curved gradient reads near 0 (under 0.002)', quad < 0.002, quad?.toExponential(3));
  // A checkerboard of a and b: the blur is (a+b)/2 everywhere, so |d| = |a-b|/2 and the index is |a-b|/(a+b).
  const chk = ix((x, y) => ((x + y) % 2 ? 0.4 : 0.2));
  ck('a checkerboard 0.2 / 0.4 reads |a-b|/(a+b) = 1/3 exactly', Math.abs(chk - 1 / 3) < 1e-12, chk);
  // Exposure: a pure scale in linear light.
  const tex = (x, y) => 0.15 + 0.1 * Math.sin(x * 0.9) * Math.cos(y * 1.3) + 0.02 * ((x * 7 + y * 3) % 5);
  const a1 = ix(tex), a4 = ix((x, y) => 4 * tex(x, y));
  ck('EXPOSURE-INVARIANT: x4 in linear light reads the same index', Math.abs(a1 - a4) < 1e-12 * a1, `${a1} vs ${a4}`);
  // An edge INSIDE the region (a dark counter across the lower pane) is detail; it must read well
  // above the 8-bit floor below.
  const edge = ix((x, y) => (y < 18 ? 0.35 : 0.14));
  ck('a dark band across the region (a painted counter) reads well above 0.01', edge > 0.01, edge.toFixed(4));
  // THE REGION'S EDGE IS NOT ITS DETAIL. A flat pane inside a bright frame, measured over the pane
  // alone: only pixels whose whole kernel is inside count, so the frame cannot leak in.
  const pane = (x, y) => (x >= 8 && x <= 31 && y >= 6 && y <= 23 ? 0.3 : 0.9);
  const inPane = boxMask(W, H, 8, 31, 6, 23);
  ck('a flat pane in a bright frame reads 0 over the pane, to rounding - the frame does not leak in', ix(pane, inPane) < 1e-14, ix(pane, inPane));
  // KNOWN-BAD: the same pane read with a kernel that is allowed to straddle the edge - the mask
  // dilated by one pixel - picks the frame up. Proves the containment rule is what does the work.
  const dil = boxMask(W, H, 7, 32, 5, 24);
  const leak = detailIndex(planeOf(W, H, pane), dil).ldi;
  ck('KNOWN-BAD: one pixel of the frame inside the region reads as detail (> 0.05)', leak > 0.05, leak.toFixed(4));
  // A region with no light, or no pixel whose kernel fits, has NO index - not 0.
  ck('a black region has no index (null), not 0', ix(() => 0) === null, ix(() => 0));
  const thin = detailIndex(planeOf(W, H, tex), boxMask(W, H, 5, 6, 5, 25));
  ck('a region two pixels wide has no pixel whose kernel fits: null, n 0', thin.ldi === null && thin.n === 0, JSON.stringify(thin));
  // readPNG's channel count. The same picture as RGB and RGBA reads the same; a 3-channel buffer
  // declared as 4 throws instead of misaligning every sample (CLAUDE.md, arm-diff).
  const rgb = new Uint8Array(W * H * 3), rgba = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const v = [(i * 37) % 251, (i * 11) % 241, (i * 5) % 239];
    rgb.set(v, i * 3); rgba.set([...v, 255], i * 4);
  }
  const i3 = detailIndex(lumaPlane({ width: W, height: H, channels: 3, data: rgb }), all).ldi;
  const i4 = detailIndex(lumaPlane({ width: W, height: H, channels: 4, data: rgba }), all).ldi;
  ck('RGB and RGBA of one picture read the same index', i3 === i4, `${i3} vs ${i4}`);
  let threw = false;
  try { lumaPlane({ width: W, height: H, channels: 4, data: rgb }); } catch { threw = true; }
  ck('KNOWN-BAD: a 3-channel buffer read with a 4-byte stride THROWS', threw, threw ? 'threw' : 'read garbage');
  threw = false;
  try { planeOf(W, H, (x) => (x === 3 ? NaN : 0.2)); } catch { threw = true; }
  ck('a NaN sample throws rather than failing every comparison silently', threw, threw ? 'threw' : 'passed');
  // THE FLOOR at the reviewer's own window: its top and bottom sRGB levels in the reviewed frame
  // (g123b fivepoints night, box 1285..1340 x 130..220: the box's first and last row means as
  // --box prints them).
  const floor = quantisedRampFloor([189, 160, 118], [138, 106, 72]);
  ck('THE 8-BIT FLOOR: a perfectly smooth ramp at that window\'s levels, quantised, reads under 0.01 and over 0',
    floor > 0 && floor < 0.01, floor.toFixed(5));
  console.log(fails.length ? `\nWIN-DETAIL SELFTEST: FAIL - ${fails.length}` : '\nWIN-DETAIL SELFTEST: PASS');
  return fails.length === 0;
}

// -------------------------------------------------------------------------------------------- CLI
const argv = process.argv.slice(2);
const IS_MAIN = import.meta.url === `file://${process.argv[1]}`;
if (IS_MAIN && argv[0] === '--selftest') process.exit(selftest() ? 0 : 1);
if (IS_MAIN && argv[0] === '--box') {
  const img = readPNG(argv[1]);
  const pl = lumaPlane(img);
  const rest = argv.slice(2);
  for (let i = 0; i + 3 < rest.length; i += 5) {
    const [x0, x1, y0, y1] = rest.slice(i, i + 4).map(Number);
    const label = rest[i + 4] ?? '';
    const r = detailIndex(pl, boxMask(img.width, img.height, x0, x1, y0, y1));
    // The box's first and last rows, as sRGB means: what the floor is computed at.
    const rowMean = (y) => {
      const s = [0, 0, 0];
      for (let x = x0; x <= x1; x++) for (let c = 0; c < 3; c++) s[c] += img.data[(y * img.width + x) * img.channels + c];
      return s.map((v) => Math.round(v / (x1 - x0 + 1)));
    };
    console.log(`${label.padEnd(10)} [${x0}..${x1} x ${y0}..${y1}]  LDI ${r.ldi === null ? 'none' : r.ldi.toFixed(5)}  `
      + `n ${r.n}  meanY ${r.meanY?.toFixed(4)}  top ${rowMean(y0)}  bottom ${rowMean(y1)}`);
  }
}

// ------------------------------------------------------------------------------------ the probe
//
//   WD_PORT=8362 node tools/win-detail.mjs --probe     (WD_SHOTS corridor,fivepoints  WD_TIMES night,dusk
//                                                        WD_TAG wd151  WD_ARMS a,b,...  WD_BOX x0,x1,y0,y1)
//
// Every lit window in a hero frame, named and measured. The camera is hero-shots' own (hero-cams.mjs),
// with no pedestrians or traffic as the blind captures run. Three passes, in-page, through a float
// target against the district's own depth, with every occluder drawn as the render draws it (the
// foliage through the module's own foliage material, as tools/leaf-silhouette.mjs does):
//   ID     each facade pixel's recipe and its UV in metres, which facadeCellAt turns into the cell
//          drawLit painted there - its blind, its rank, its furniture - and whether it is on the PANE
//   DERIV  the UV's screen derivatives, so each pixel's texel footprint in the EMISSIVE map is known
//   SAMPLE the mip level the frame actually samples there - a texture shaped and filtered exactly like
//          the emissive map (size, repeat, anisotropy 8, trilinear) whose every level holds its own
//          number - and the emissive map itself as that sampler returns it, so the painted signal is
//          measured at the resolution the frame draws it with, separately from the lit, tone-mapped,
//          bloomed frame.
// A window is a 4-connected run of pane pixels with one (recipe, cell, tile repeat): two buildings, or
// two repeats along one wall, showing one painted cell are two windows (CLAUDE.md: coverage by
// CONNECTIVITY). The index is read over each window's pixels whose whole kernel is inside it, on the
// screenshot and on the sampled emissive.

/** The windows of one frame, from the probe's per-pixel records. Pure, so the gate's selftest can feed it. */
export function windowsOf(img, rec, keys) {
  const { W, H } = rec;
  if (img.width !== W || img.height !== H) throw new Error(`windowsOf: frame ${img.width}x${img.height}, records ${W}x${H}`);
  const N = W * H;
  const keyAt = new Int32Array(N).fill(-1);
  const at = new Int32Array(N).fill(-1);            // record index per pixel
  for (let j = 0; j < rec.pix.length; j++) { keyAt[rec.pix[j]] = rec.key[j]; at[rec.pix[j]] = j; }
  // 4-connected components of equal key.
  const label = new Int32Array(N).fill(-1);
  const comps = [];
  const stack = [];
  for (let i = 0; i < N; i++) {
    if (keyAt[i] < 0 || label[i] >= 0) continue;
    const L = comps.length, k = keyAt[i];
    comps.push({ key: k, n: 0, x0: W, x1: -1, y0: H, y1: -1, idx: [] });
    label[i] = L; stack.push(i);
    while (stack.length) {
      const p = stack.pop(), c = comps[L];
      c.n++; c.idx.push(p);
      const x = p % W, y = (p - x) / W;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
        if (q >= 0 && label[q] < 0 && keyAt[q] === k) { label[q] = L; stack.push(q); }
      }
    }
  }
  const Y = lumaPlane(img).Y;
  const E = new Float64Array(N);
  for (let j = 0; j < rec.pix.length; j++) E[rec.pix[j]] = rec.em[j];
  const med = (a) => { if (!a.length) return null; const s = Float64Array.from(a).sort(); return s[s.length >> 1]; };
  const out = [];
  for (let L = 0; L < comps.length; L++) {
    const c = comps[L];
    let sd = 0, sy = 0, sdE = 0, syE = 0, nIn = 0;
    const lod = [], tmaj = [], tmin = [];
    for (const p of c.idx) {
      const j = at[p];
      lod.push(rec.lod[j]); tmaj.push(rec.tmaj[j]); tmin.push(rec.tmin[j]);
      const x = p % W, y = (p - x) / W;
      if (x < 1 || y < 1 || x > W - 2 || y > H - 2) continue;
      let inside = true;
      for (const q of [p - 1, p + 1, p - W, p + W, p - W - 1, p - W + 1, p + W - 1, p + W + 1]) if (label[q] !== L) { inside = false; break; }
      if (!inside) continue;
      const blur = (A) => (4 * A[p] + 2 * (A[p - 1] + A[p + 1] + A[p - W] + A[p + W])
        + A[p - W - 1] + A[p - W + 1] + A[p + W - 1] + A[p + W + 1]) / 16;
      const d = Y[p] - blur(Y), dE = E[p] - blur(E);
      if (!Number.isFinite(d) || !Number.isFinite(dE)) throw new Error(`windowsOf: non-finite at ${x},${y}`);
      sd += Math.abs(d); sy += Y[p]; sdE += Math.abs(dE); syE += E[p]; nIn++;
    }
    out.push({ key: c.key, ...keys[c.key], n: c.n, nIn, bbox: [c.x0, c.x1, c.y0, c.y1],
      ldi: nIn && sy > 0 ? sd / sy : null, ldiEm: nIn && syE > 0 ? sdE / syE : null,
      meanY: nIn ? sy / nIn : null, meanEm: nIn ? syE / nIn : null,
      lod: med(lod), texelsPerPx: med(tmaj), texelsPerPxMinor: med(tmin), label: L });
  }
  return { windows: out, label };
}

/** Quantiles of a list, for the tables. */
export function quant(a, qs = [0.1, 0.5, 0.9]) {
  const s = a.filter(Number.isFinite).sort((x, y) => x - y);
  return s.length ? qs.map((q) => s[Math.min(s.length - 1, Math.floor(q * s.length))]) : qs.map(() => null);
}

async function probeInstall(page) {
  await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.min.js');
    const FA = await import('/src/facades.js');
    const SF = await import('/src/streetfurniture.js');
    const K = SF.__kit, D = __district, F = D.furniture, R = D.renderer, scene = D.scene;
    const NAMES = FA.RECIPE_NAMES;
    const TRIM_ID = 200;
    // A texture shaped and filtered like the emissive map, whose every mip level holds its own index.
    const mipTex = new Map();
    const mipFor = (size) => {
      if (mipTex.has(size)) return mipTex.get(size);
      const levels = [];
      for (let s = size, l = 0; s >= 1; s >>= 1, l++) {
        const data = new Uint8Array(s * s * 4);
        for (let i = 0; i < s * s; i++) { data[i * 4] = l * 20; data[i * 4 + 3] = 255; }
        levels.push({ data, width: s, height: s });
      }
      const t = new THREE.DataTexture(levels[0].data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
      t.mipmaps = levels; t.generateMipmaps = false;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
      t.needsUpdate = true;
      mipTex.set(size, t);
      return t;
    };
    const VS = `varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 wp = vec4( position, 1.0 );
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * wp;
}`;
    const FS = `uniform float uId; uniform int uMode; uniform mat3 uMat; uniform sampler2D uMip; uniform sampler2D uEm;
varying vec2 vUv;
void main() {
  vec2 t = ( uMat * vec3( vUv, 1.0 ) ).xy;
  if ( uMode == 0 ) gl_FragColor = vec4( uId, vUv.x, vUv.y, 1.0 );
  else if ( uMode == 1 ) gl_FragColor = vec4( dFdx( vUv.x ), dFdy( vUv.x ), dFdx( vUv.y ), dFdy( vUv.y ) );
  else {
    float lod = texture2D( uMip, t ).r * 255.0 / 20.0;
    vec3 e = texture2D( uEm, t ).rgb;
    gl_FragColor = vec4( lod, dot( e, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.0, 1.0 );
  }
}`;
    const mode = { value: 0 };
    window.__wd = {
      // tod: the hour being probed, so the record says which cells are lit at it.
      // opts.sampleOnly: only the SAMPLE pass, read at the pixels the last full scan recorded - an
      // arm changes what is painted, never the geometry, so the window map is taken once.
      scan(tod, opts = {}) {
        const cam = D.camera; cam.updateMatrixWorld();
        const size = R.getDrawingBufferSize(new THREE.Vector2());
        const W = size.x, H = size.y;
        const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: true,
          minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        const flats = new Map(), none = new THREE.MeshBasicMaterial({ visible: false });
        const flatFor = (m) => {
          const key = `${m.side}|${m.polygonOffset ? `${m.polygonOffsetFactor},${m.polygonOffsetUnits}` : '-'}`;
          if (!flats.has(key)) {
            flats.set(key, new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false, fog: false, side: m.side,
              polygonOffset: !!m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits }));
          }
          return flats.get(key);
        };
        const occludes = (m) => !!m && m.visible !== false && m.depthWrite !== false && m.colorWrite !== false;
        // The leaves through the module's own foliage material (leaf-silhouette's construction), black.
        const folId = K.foliageMaterial(F.propMat, 'test', true, 0);
        const fob = folId.onBeforeCompile;
        const SEAM = '#include <dithering_fragment>';
        folId.onBeforeCompile = (sh, r) => {
          fob(sh, r);
          if (!sh.fragmentShader.includes(SEAM)) throw new Error(`win-detail: no "${SEAM}" in the foliage shader`);
          sh.fragmentShader = sh.fragmentShader.replace(SEAM, `${SEAM}\n\tgl_FragColor = vec4( 0.0 );`);
        };
        const fkey = folId.customProgramCacheKey.bind(folId);
        folId.customProgramCacheKey = () => `${fkey()}:win-detail-id`;
        const ids = new Map();
        const idMat = (m, id) => {
          if (!ids.has(m)) {
            const em = m.emissiveMap ?? null;
            if (em) em.updateMatrix();
            const sz = em && em.image ? em.image.width : 512;
            ids.set(m, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: m.side,
              uniforms: { uId: { value: id }, uMode: mode, uMat: { value: em ? em.matrix.clone() : new THREE.Matrix3() },
                uMip: { value: mipFor(sz) }, uEm: { value: em ?? mipFor(sz) } } }));
          }
          return ids.get(m);
        };
        const idFor = (m) => {
          if (!m) return none;
          const n = m.name || '';
          if (n.startsWith('facade:')) return idMat(m, NAMES.indexOf(n.slice(7)) + 1);
          if (n === 'trim') return idMat(m, TRIM_ID);
          if (m === F.foliageMat || n === 'foliageCoverage') return folId;
          return occludes(m) ? flatFor(m) : none;
        };
        const saved = [];
        scene.traverse((o) => {
          if (o.name === 'sky' || o.isPoints || o.isLine || o.isSprite) { if (o.visible) { saved.push([o, 'visible', true]); o.visible = false; } return; }
          if (o.isMesh) { saved.push([o, 'material', o.material]); o.material = Array.isArray(o.material) ? o.material.map(idFor) : idFor(o.material); }
        });
        const bg = scene.background, ac = R.autoClear, au = R.shadowMap.autoUpdate, tm = R.toneMapping;
        scene.background = null; R.autoClear = false; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NoToneMapping;
        const bufs = [];
        for (const md of opts.sampleOnly ? [2] : [0, 1, 2]) {
          mode.value = md;
          R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(true, true, true);
          R.render(scene, cam);
          const b = new Float32Array(W * H * 4);
          R.readRenderTargetPixels(rt, 0, 0, W, H, b);
          bufs.push(b);
        }
        R.setRenderTarget(null);
        scene.background = bg; R.autoClear = ac; R.shadowMap.autoUpdate = au; R.toneMapping = tm;
        for (let i = saved.length - 1; i >= 0; i--) saved[i][0][saved[i][1]] = saved[i][2];
        rt.dispose(); folId.dispose(); none.dispose();
        for (const m of flats.values()) m.dispose();
        for (const m of ids.values()) m.dispose();
        // Classify. Readback is bottom-up.
        const b64 = (arr) => {
          const u8 = new Uint8Array(arr.buffer);
          let str = '';
          for (let i = 0; i < u8.length; i += 32768) str += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
          return btoa(str);
        };
        if (opts.sampleOnly) {
          const last = window.__wdLast, Cs = bufs[0];
          if (!last || last.W !== W || last.H !== H) throw new Error('win-detail: a sample-only scan needs a full scan first');
          const lodS = new Float32Array(last.s.length), emS = new Float32Array(last.s.length);
          for (let j = 0; j < last.s.length; j++) { lodS[j] = Cs[last.s[j]]; emS[j] = Cs[last.s[j] + 1]; }
          return { lod: b64(lodS), em: b64(emS), n: last.s.length };
        }
        const sList = [];
        const [A, B, C] = bufs;
        const keyOf = new Map(), keys = [];
        const pix = [], key = [], pu = [], pv = [], lod = [], tmaj = [], tmin = [], emv = [];
        const counts = { facadePx: 0, facadeCellPx: 0, panePx: 0, litPanePx: 0, trimPx: 0, nonFinite: 0 };
        const P = {};
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const s = ((H - 1 - y) * W + x) * 4;
            const id = Math.round(A[s]);
            if (id === TRIM_ID) { counts.trimPx++; continue; }
            if (id < 1 || id > NAMES.length) continue;
            counts.facadePx++;
            const name = NAMES[id - 1], u = A[s + 1], v = A[s + 2];
            if (!Number.isFinite(u) || !Number.isFinite(v)) { counts.nonFinite++; continue; }
            const hit = FA.facadeCellAt(name, u, v);
            if (!hit) continue;
            counts.facadeCellPx++;
            if (!hit.inPane) continue;
            counts.panePx++;
            const kk = `${name}|${hit.index}|${hit.tile[0]}|${hit.tile[1]}`;
            let k = keyOf.get(kk);
            if (k === undefined) {
              const maps = FA.facadeMaps(name), rec = maps.recipe, c = hit.cell;
              const cols = rec.rhythm.length;
              const inn = FA.litInterior(rec, c);
              k = keys.length; keyOf.set(kk, k);
              keys.push({ recipe: name, cell: hit.index, rr: Math.floor(hit.index / cols), cc: hit.index % cols,
                tile: hit.tile, blind: c.blind, kind: inn.kind, k: inn.k, rank: c.rank, glow: c.glow, ct: c.ct,
                lit: c.lit[tod] === true, litDusk: c.lit.dusk === true, litNight: c.lit.night === true });
            }
            if (keys[k].lit) counts.litPanePx++;
            if (!P[name]) {
              const maps = FA.facadeMaps(name);
              const em = maps.emissive.night;
              const es = em.image.width;
              P[name] = { ex: es / maps.tileU, ey: es / maps.tileV };
            }
            const dudx = B[s], dudy = B[s + 1], dvdx = B[s + 2], dvdy = B[s + 3];
            const jx = Math.hypot(dudx * P[name].ex, dvdx * P[name].ey), jy = Math.hypot(dudy * P[name].ex, dvdy * P[name].ey);
            pix.push(y * W + x); key.push(k); pu.push(hit.pane[0]); pv.push(hit.pane[1]); sList.push(s);
            lod.push(C[s]); tmaj.push(Math.max(jx, jy)); tmin.push(Math.min(jx, jy)); emv.push(C[s + 1]);
          }
        }
        window.__wdLast = { W, H, s: sList };
        return { W, H, keys, counts,
          pix: b64(Int32Array.from(pix)), key: b64(Int32Array.from(key)), pu: b64(Float32Array.from(pu)),
          pv: b64(Float32Array.from(pv)), lod: b64(Float32Array.from(lod)), tmaj: b64(Float32Array.from(tmaj)),
          tmin: b64(Float32Array.from(tmin)), em: b64(Float32Array.from(emv)) };
      },
      // Which building a pixel's facade belongs to: a raycast, then the nearest footprint edge.
      where(px, py) {
        const cam = D.camera;
        const rc = new THREE.Raycaster();
        rc.setFromCamera(new THREE.Vector2(((px + 0.5) / innerWidth) * 2 - 1, -(((py + 0.5) / innerHeight) * 2 - 1)), cam);
        const targets = [];
        scene.traverse((o) => { if (o.isMesh && o.visible && o.name !== 'sky') targets.push(o); });
        const h = rc.intersectObjects(targets, false)[0];
        if (!h) return null;
        const x = h.point.x, z = h.point.z;
        let best = null;
        const bs = D.district.buildings;
        for (let bi = 0; bi < bs.length; bi++) {
          const ring = bs[bi].p;
          for (let i = 0; i < ring.length; i++) {
            const a = ring[i], b = ring[(i + 1) % ring.length];
            const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz;
            const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / l2)) : 0;
            const d = Math.hypot(x - (a[0] + vx * t), z - (a[1] + vz * t));
            if (!best || d < best.d) best = { bi, d, edge: i };
          }
        }
        const b = bs[best.bi];
        const cx = b.p.reduce((s, q) => s + q[0], 0) / b.p.length, cz = b.p.reduce((s, q) => s + q[1], 0) / b.p.length;
        return { material: h.object.material?.name ?? null, point: [+x.toFixed(2), +h.point.y.toFixed(2), +z.toFixed(2)],
          uv: h.uv ? [+h.uv.x.toFixed(3), +h.uv.y.toFixed(3)] : null, distance: +h.distance.toFixed(2),
          building: best.bi, edge: best.edge, edgeDist: +best.d.toFixed(3), height: b.h ?? null, landuse: b.z ?? null,
          centroid: [+cx.toFixed(1), +cz.toFixed(1)], recipe: FA.pickRecipe(b),
          fields: Object.fromEntries(Object.entries(b).filter(([k2]) => k2 !== 'p')) };
      },
    };
  });
}

const fromB64 = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer, b.byteOffset, b.byteLength / T.BYTES_PER_ELEMENT); };

/** An overlay so what is IN the sample is looked at: lit windows by interior, unlit dim, the box white. */
function overlay(img, label, wins, box, file, writePNG) {
  const { width: W, height: H, channels: ch, data } = img;
  const rgb = new Uint8Array(W * H * 3);
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = data[i * ch + c] >> 2;
  const COL = { partition: [80, 140, 255], counter: [80, 220, 90], none: [255, 70, 60], blind: [200, 200, 200], deck: [200, 90, 220] };
  for (let i = 0; i < W * H; i++) {
    const L = label[i];
    if (L < 0) continue;
    const w = wins[L];
    const c = w.lit ? (COL[w.kind] ?? [255, 255, 0]) : [70, 70, 90];
    for (let k = 0; k < 3; k++) rgb[i * 3 + k] = Math.min(255, (rgb[i * 3 + k] >> 1) + (c[k] >> 1) + (w.blind === 1 && w.lit ? 30 : 0));
  }
  if (box) {
    const [x0, x1, y0, y1] = box;
    for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) rgb.set([255, 255, 255], (y * W + x) * 3);
    for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) rgb.set([255, 255, 255], (y * W + x) * 3);
  }
  writePNG(file, W, H, rgb);
}

async function probe() {
  const { chromium } = await import('playwright');
  const { launchOptions } = await import('./browser.mjs');
  const { ensureServer } = await import('./serve.mjs');
  const { HERO_FRAMINGS, FRAME_SETTLE, settleFrames, placeHeroCam } = await import('./hero-cams.mjs');
  const { writePNG } = await import('./crop.mjs');
  const PORT = Number(process.env.WD_PORT ?? 8362);
  const SHOTS = (process.env.WD_SHOTS ?? 'fivepoints,corridor').split(',');
  const TIMES = (process.env.WD_TIMES ?? 'night,dusk').split(',');
  const TAG = process.env.WD_TAG ?? 'wd151';
  const BOX = process.env.WD_BOX ? process.env.WD_BOX.split(',').map(Number) : [1285, 1340, 130, 220];
  const OUTD = process.env.WD_OUT ?? 'docs/measurements';
  const ARMS = (process.env.WD_ARMS ?? '').split(',').map((a) => a.trim()).filter(Boolean);
  const ARM_TIMES = (process.env.WD_ARM_TIMES ?? TIMES.join(',')).split(',');
  fs.mkdirSync(OUTD, { recursive: true }); fs.mkdirSync('docs/shots', { recursive: true });
  await ensureServer(PORT);
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${PORT}/district/`, { waitUntil: 'networkidle' });
  await page.waitForFunction('window.__district && window.__district.frames > 5', null, { timeout: Number(process.env.WD_BOOT ?? 900000) });
  await page.addStyleTag({ content: '#attr,#hud,.pv-hud{display:none!important}' });
  await page.evaluate(() => { __district.freezeClouds && __district.freezeClouds(20); __district.setPedestrians(0); });
  await probeInstall(page);
  console.log(`booted in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const all = [];
  for (const shotName of SHOTS) {
    const s = HERO_FRAMINGS.find((f) => f.name === shotName);
    if (!s) throw new Error(`no hero framing ${shotName}`);
    await placeHeroCam(page, s);
    await settleFrames(page, FRAME_SETTLE, `camera ${shotName}`);
    for (const tod of TIMES) {
      await page.evaluate((t) => __district.setTimeOfDay(t), tod);
      await settleFrames(page, FRAME_SETTLE, `tod ${tod}`);
      const png = `docs/shots/${TAG}-${shotName}-${tod}.png`;
      await page.screenshot({ path: png, timeout: Number(process.env.WD_SHOT_TIMEOUT ?? 600000) });
      const frames = await page.evaluate(() => __district.frames);
      const r = await page.evaluate((t) => window.__wd.scan(t), tod);
      const rec = { W: r.W, H: r.H, pix: fromB64(r.pix, Int32Array), key: fromB64(r.key, Int32Array),
        pu: fromB64(r.pu, Float32Array), pv: fromB64(r.pv, Float32Array), lod: fromB64(r.lod, Float32Array),
        tmaj: fromB64(r.tmaj, Float32Array), tmin: fromB64(r.tmin, Float32Array), em: fromB64(r.em, Float32Array) };
      const img = readPNG(png);
      const { windows, label } = windowsOf(img, rec, r.keys);
      // The box: which windows hold its pixels, and where on their panes.
      const inBox = new Map();
      for (let j = 0; j < rec.pix.length; j++) {
        const p = rec.pix[j], x = p % rec.W, y = (p - x) / rec.W;
        if (x < BOX[0] || x > BOX[1] || y < BOX[2] || y > BOX[3]) continue;
        const L = label[p];
        const e = inBox.get(L) ?? { n: 0, pu: [1, 0], pv: [1, 0] };
        e.n++; e.pu = [Math.min(e.pu[0], rec.pu[j]), Math.max(e.pu[1], rec.pu[j])];
        e.pv = [Math.min(e.pv[0], rec.pv[j]), Math.max(e.pv[1], rec.pv[j])];
        inBox.set(L, e);
      }
      const boxWins = [...inBox.entries()].sort((a, b) => b[1].n - a[1].n).map(([L, e]) => ({ ...windows[L], boxPx: e.n,
        boxPane: { across: e.pu.map((v) => +v.toFixed(3)), down: e.pv.map((v) => +v.toFixed(3)) } }));
      const cx = Math.round((BOX[0] + BOX[1]) / 2), cy = Math.round((BOX[2] + BOX[3]) / 2);
      const where = await page.evaluate(([x, y]) => window.__wd.where(x, y), [cx, cy]);
      const boxIdx = detailIndex(lumaPlane(img), boxMask(img.width, img.height, BOX[0], BOX[1], BOX[2], BOX[3]));
      overlay(img, label, windows, BOX, `docs/shots/${TAG}-${shotName}-${tod}.overlay.png`, writePNG);
      // THE ARMS: each one a painting (src/facades.js LIT_PAINT) the page switches to, the same windows
      // measured again in the same frame. The window map is the full scan's; only what is drawn moves.
      const arms = {};
      for (const arm of ARM_TIMES.includes(tod) ? ARMS : []) {
        const held = await page.evaluate((a) => __district.setLitWindows(a), arm);
        const f0 = await page.evaluate(() => __district.frames);
        await page.waitForFunction((f) => __district.frames > f + 4, f0, { timeout: 600000, polling: 200 });
        const apng = `docs/shots/${TAG}-${arm}-${shotName}-${tod}.png`;
        await page.screenshot({ path: apng, timeout: Number(process.env.WD_SHOT_TIMEOUT ?? 600000) });
        const sr = await page.evaluate((t) => window.__wd.scan(t, { sampleOnly: true }), tod);
        const arec = { ...rec, lod: fromB64(sr.lod, Float32Array), em: fromB64(sr.em, Float32Array) };
        const aimg = readPNG(apng);
        const aw = windowsOf(aimg, arec, r.keys).windows;
        arms[arm] = { held, png: apng,
          boxLdi: detailIndex(lumaPlane(aimg), boxMask(aimg.width, aimg.height, BOX[0], BOX[1], BOX[2], BOX[3])),
          windows: aw.map((w) => ({ key: w.key, n: w.n, nIn: w.nIn, ldi: w.ldi, ldiEm: w.ldiEm, meanY: w.meanY, meanEm: w.meanEm, lod: w.lod })) };
        console.log(`  arm ${arm}: held ${JSON.stringify(held)}; box LDI ${arms[arm].boxLdi.ldi?.toFixed(5)}`);
      }
      if (ARMS.length && ARM_TIMES.includes(tod)) await page.evaluate(() => __district.setLitWindows('shipped'));
      const res = { shot: shotName, tod, frames, png, counts: r.counts, box: BOX, boxLdi: boxIdx, boxWindows: boxWins, where,
        windows: windows.map(({ label: _l, ...w }) => w), arms };
      fs.writeFileSync(`${OUTD}/${TAG}-${shotName}-${tod}.json`, JSON.stringify(res, null, 1));
      all.push(res);
      summarise(res);
    }
  }
  if (errors.length) console.log('page errors:', errors.slice(0, 5));
  await browser.close();
  return all;
}

export function summarise(res, minIn = Number(process.env.WD_MIN_IN ?? 40)) {
  const lit = res.windows.filter((w) => w.lit);
  const resolved = lit.filter((w) => w.nIn >= minIn && w.ldi !== null);
  console.log(`\n=== ${res.shot} ${res.tod}: ${res.windows.length} windows on screen, ${lit.length} lit, `
    + `${resolved.length} lit with >= ${minIn} interior pixels; pane px ${res.counts.panePx}, lit ${res.counts.litPanePx}, `
    + `facade px ${res.counts.facadePx}, trim px ${res.counts.trimPx}`);
  console.log(`  box ${res.box}: LDI ${res.boxLdi.ldi?.toFixed(5)}`);
  for (const w of res.boxWindows.slice(0, 3)) {
    console.log(`  in the box: ${w.boxPx} px of ${w.recipe} cell ${w.cell} (row ${w.rr}, bay ${w.cc}) tile ${w.tile} blind ${w.blind} `
      + `${w.kind} k ${w.k?.toFixed(3)} rank ${w.rank?.toFixed(3)} glow ${w.glow?.toFixed(3)} lit ${w.lit}; window ${w.n} px, `
      + `LDI ${w.ldi?.toFixed(5)} (emissive as sampled ${w.ldiEm?.toFixed(5)}), mip ${w.lod?.toFixed(2)}, `
      + `${w.texelsPerPx?.toFixed(3)} emissive texels per px (minor ${w.texelsPerPxMinor?.toFixed(3)}), `
      + `pane across ${w.boxPane.across} down ${w.boxPane.down}`);
  }
  if (res.where) console.log(`  the box centre is building ${res.where.building} (${res.where.recipe}, h ${res.where.height}, `
    + `${res.where.landuse}, centroid ${res.where.centroid}), ${res.where.material} at ${res.where.distance} m`);
  const table = (name, keyFn) => {
    const g = new Map();
    for (const w of resolved) { const k = keyFn(w); if (!g.has(k)) g.set(k, []); g.get(k).push(w); }
    console.log(`  by ${name}:`);
    for (const [k, ws] of [...g.entries()].sort()) {
      const [a, b, c] = quant(ws.map((w) => w.ldi));
      const [ea, eb, ec] = quant(ws.map((w) => w.ldiEm));
      console.log(`    ${String(k).padEnd(22)} n ${String(ws.length).padStart(3)}  LDI p10 ${a?.toFixed(4)} p50 ${b?.toFixed(4)} p90 ${c?.toFixed(4)}`
        + `  | emissive p50 ${eb?.toFixed(4)}  | px p50 ${quant(ws.map((w) => w.n))[1]}  mip p50 ${quant(ws.map((w) => w.lod))[1]?.toFixed(2)}`);
    }
  };
  table('recipe', (w) => w.recipe);
  table('blind', (w) => `blind ${w.blind}`);
  table('interior', (w) => w.kind);
  table('size', (w) => (w.n < 200 ? 'a: < 200 px' : w.n < 1000 ? 'b: 200-1000 px' : w.n < 5000 ? 'c: 1000-5000 px' : 'd: >= 5000 px'));
  // PAIRED: the same resolved lit windows in every arm, so a column is one term's move.
  const arms = Object.keys(res.arms ?? {});
  if (arms.length) {
    // PAIRED BY COMPONENT, not by cell key: one cell split by an occluder is two windows with one key. Every
    // arm's windows come out of the same window map in the same order, so position is identity.
    const idx = new Map(res.windows.map((w, i) => [w, i]));
    const A = Object.fromEntries(arms.map((a) => [a, { get: (w) => res.arms[a].windows[idx.get(w)] }]));
    const groups = new Map([['all', resolved]]);
    for (const w of resolved) {
      const g = `${w.kind}${w.blind === 1 ? ' (half blind)' : ''}`;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(w);
    }
    console.log(`  PAIRED, median LDI over the same windows (frame | emissive as sampled):`);
    console.log(`    ${'group'.padEnd(26)} ${'n'.padStart(4)}  ${['shipped', ...arms].map((a) => a.padStart(20)).join('')}`);
    for (const [g, ws] of groups) {
      // get(w, false) and get(w, true) explicitly: Array.map hands its callback the INDEX second, which
      // read the emissive column for every window after the first in this table's first version.
      const col = (get) => { const [, m] = quant(ws.map((w) => get(w, false))); const [, me] = quant(ws.map((w) => get(w, true))); return `${m?.toFixed(4) ?? '-'} | ${me?.toFixed(4) ?? '-'}`.padStart(20); };
      console.log(`    ${g.padEnd(26)} ${String(ws.length).padStart(4)}  ${col((w, e) => (e ? w.ldiEm : w.ldi))}`
        + arms.map((a) => col((w, e) => { const x = A[a].get(w); return x ? (e ? x.ldiEm : x.ldi) : null; })).join(''));
    }
    console.log(`    box: shipped ${res.boxLdi.ldi?.toFixed(5)}  ` + arms.map((a) => `${a} ${res.arms[a].boxLdi.ldi?.toFixed(5)}`).join('  '));
    // PER WINDOW, which the table above cannot say: each column's median is a DIFFERENT window, so two arms'
    // medians can rank one way while the arms rank the other way in most windows (#151: the composition's median
    // read 0.0267 against the frame's 0.0225 while it sat below the frame in 11 of the 15 windows). WD_REF names
    // an arm to compare the others against as well as the shipped painting.
    const ref = process.env.WD_REF;
    const pairs = arms.map((a) => [a, 'shipped']);
    if (ref && arms.includes(ref)) for (const a of arms) if (a !== ref) pairs.push([a, ref]);
    console.log(`  PER WINDOW, the same ${resolved.length} windows: arm / reference, and how many move up, down or stay within 0.5%`);
    for (const [a, b] of pairs) {
      const r = resolved.map((w) => {
        const x = A[a].get(w)?.ldi, y = b === 'shipped' ? w.ldi : A[b].get(w)?.ldi;
        return Number.isFinite(x) && Number.isFinite(y) && y > 0 ? x / y : null;
      }).filter((v) => v !== null);
      const [p10, p50, p90] = quant(r);
      console.log(`    ${`${a} / ${b}`.padEnd(28)} n ${String(r.length).padStart(3)}  median x${p50?.toFixed(3) ?? '-'}  p10 x${p10?.toFixed(3) ?? '-'}  p90 x${p90?.toFixed(3) ?? '-'}`
        + `   up ${r.filter((v) => v > 1.005).length}  down ${r.filter((v) => v < 0.995).length}  same ${r.filter((v) => v >= 0.995 && v <= 1.005).length}`);
    }
  }
}

if (IS_MAIN && argv[0] === '--probe') await probe();
if (IS_MAIN && argv[0] === '--summary') for (const f of argv.slice(1)) summarise(JSON.parse(fs.readFileSync(f, 'utf8')));
