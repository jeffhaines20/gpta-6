// #123, IN THE DISTRICT: the radial profile of every lit globe the hero cameras see, in both arms of the
// bloom, off ONE page load.
//
// Four blind reviewers measured the same shape round the night globes in the hero frames - white to
// about 1.5 of the globe's radius, half at 1.9, a tenth at 2.1, nothing past 2.5 - each off a box or a
// point they picked by eye. This probe takes the subject from the GEOMETRY instead: every lamp head's
// instance matrix times the two globe centres its card buffer carries, projected through the hero
// camera, with the radius of the sphere's silhouette at that depth; a globe is measured only where its
// core pixels carry the emission tag at the material's own luminance, which is what says the pixel IS
// that globe and not something standing in front of it (tools/globe-order.mjs's rule).
//
// For each camera and hour, two arms of the bloom (bloomGlare 0, the build before, and 1, the glare
// pyramid), and a third read with bloomStrength 0 so each pixel's floor is known:
//
//   display    the frame off the canvas, sRGB-decoded to display-linear luminance (page.screenshot)
//   scene      the HDR target's luminance times the stop: what the globe IS, in exposed units
//   bloom      blurB times the composite's own gain (stats.bloomGain) times the stop: what the bloom ADDS
//   bright     what the bright pass hands the blur, summed over a globe's disc: its glare energy
//
// and per globe the radial profile of each, out to 6 globe radii, with the radii where the displayed
// profile falls under 0.9, 0.5, 0.1 and 0.01 of its core and its level at 2, 3, 4 and 5 radii, both raw
// and over the bloom-off floor at the same radius. Frame-wide, the price of the second arm against the
// first: pixels moved, the dark percentiles (the veil a long tail could lay over a night frame), and the
// ring round every emitter-tagged pixel (the glow a lit window, sign or car lamp loses or gains).
//
//   node tools/glare-profile.mjs                       corridor + fivepoints, night + dusk
//   GP_SHOTS=fivepoints GP_TIMES=night node tools/glare-profile.mjs
//   node tools/glare-profile.mjs --selftest            the pure half, offline
//
// Output: docs/glare-profile.json (GP_OUT), and the frames in GP_FRAMES (default the scratch directory
// beside this tree's docs/shots is NOT used: these are measurement frames, not review frames).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IS_MAIN = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const SELFTEST = IS_MAIN && process.argv.includes('--selftest');

/** sRGB byte to linear, the display's own decode. */
export function srgbToLinear(c) { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }

/**
 * The radial profile of a plane (rows TOP-DOWN, w x h) about the screen point (cx, cy): the mean over
 * each one-pixel ring out to rMax, and the count. `skip(x, y)` drops pixels (another globe's disc).
 */
export function ringProfile(plane, w, h, cx, cy, rMax, skip = null) {
  const sum = new Float64Array(rMax + 1), cnt = new Float64Array(rMax + 1);
  for (let y = Math.max(0, Math.floor(cy - rMax)); y <= Math.min(h - 1, Math.ceil(cy + rMax)); y++) {
    for (let x = Math.max(0, Math.floor(cx - rMax)); x <= Math.min(w - 1, Math.ceil(cx + rMax)); x++) {
      const r = Math.round(Math.hypot(x + 0.5 - cx, y + 0.5 - cy));
      if (r > rMax || (skip && skip(x, y))) continue;
      sum[r] += plane[y * w + x]; cnt[r]++;
    }
  }
  return { mean: Array.from(sum, (s, i) => (cnt[i] ? s / cnt[i] : null)), count: Array.from(cnt) };
}

/**
 * The shape statistics of a displayed profile about a globe of radius R px: the core (the mean inside
 * R/2), the first radius past the core where the profile falls under each fraction of it, and the level
 * at whole multiples of R. `floor`, when given, is the bloom-off profile at the same radii; the "over"
 * figures are (v - floor) / (core - floor), the glare's own share. Radii are in px and in R. Every read
 * goes through a guard, so an empty ring reads null rather than throwing.
 */
export function shapeStats(prof, R, floor = null) {
  const inner = prof.slice(0, Math.max(2, Math.floor(R / 2) + 1)).filter((v) => v !== null);
  if (!inner.length) return null;
  const core = inner.reduce((a, b) => a + b, 0) / inner.length;
  const at = (i) => (i >= 0 && i < prof.length && prof[i] !== null ? prof[i] : null);
  const fl = (i) => (floor && i >= 0 && i < floor.length && floor[i] !== null ? floor[i] : null);
  const cross = (frac, over) => {
    for (let i = Math.ceil(R / 2); i < prof.length; i++) {
      const v = at(i); if (v === null) continue;
      const q = over ? (fl(i) === null ? null : (v - fl(i)) / Math.max(1e-9, core - fl(i))) : v / core;
      if (q !== null && q < frac) return i;
    }
    return null;
  };
  const lv = (m, over) => {
    const i = Math.round(m * R), v = at(i);
    if (v === null) return null;
    if (!over) return v / core;
    const f = fl(i); return f === null ? null : (v - f) / Math.max(1e-9, core - f);
  };
  const fr = [0.9, 0.5, 0.1, 0.01];
  return {
    core,
    radiiPx: fr.map((f) => cross(f, false)), radiiR: fr.map((f) => { const c = cross(f, false); return c === null ? null : c / R; }),
    overR: floor ? fr.map((f) => { const c = cross(f, true); return c === null ? null : c / R; }) : null,
    levels: [2, 3, 4, 5].map((m) => lv(m, false)),
    levelsOver: floor ? [2, 3, 4, 5].map((m) => lv(m, true)) : null,
  };
}

/** Quantiles of a Float32Array by sorting a copy. */
export function quantiles(a, qs) {
  const s = Float32Array.from(a).sort();
  return qs.map((q) => s[Math.min(s.length - 1, Math.floor(q * s.length))]);
}

if (SELFTEST) {
  const checks = [];
  const check = (name, ok, detail = '') => { checks.push(!!ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '  ' + detail : ''}`); };
  // A disc of 1.0 radius 10 on a floor of 0.02, and a linear ramp from r 10.5 down to the floor. Its
  // crossings sit mid-ring rather than on a ring's edge, so the expected ring is not a rounding call:
  // v = 1 - 0.0495 (r - 10.5) is 0.9 at r 12.52, 0.5 at 20.60, 0.1 at 28.68.
  const w = 101, h = 101, cx = 50.5, cy = 50.5, R = 10;
  const plane = new Float32Array(w * h), floorP = new Float32Array(w * h).fill(0.02);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    plane[y * w + x] = r <= 10.5 ? 1 : Math.max(0.02, 1 - (r - 10.5) * 0.0495);
  }
  const p = ringProfile(plane, w, h, cx, cy, 45).mean, f = ringProfile(floorP, w, h, cx, cy, 45).mean;
  const st = shapeStats(p, R, f);
  check('a disc of 1 has core 1', Math.abs(st.core - 1) < 1e-6, `${st.core}`);
  check('the ramp crosses 0.9, 0.5 and 0.1 in the rings its formula puts them in (13, 21, 29)',
    st.radiiPx[0] === 13 && st.radiiPx[1] === 21 && st.radiiPx[2] === 29, JSON.stringify(st.radiiPx));
  check('...and never falls under 0.01 of a core of 1, on a floor of 0.02', st.radiiPx[3] === null, JSON.stringify(st.radiiPx));
  // Over the floor it does reach 1% (the glare's own share): the ramp meets the floor at r 30.3, so ring 31.
  check('over the floor it reaches 1% (the glare\'s own share) where the ramp meets the floor: ring 31, 3.1 R',
    st.overR[3] !== null && Math.abs(st.overR[3] - 3.1) < 1e-9, JSON.stringify(st.overR));
  check('levels at 2R read the ramp (r 20: 0.530)', Math.abs(st.levels[0] - 0.530) < 0.02, `${st.levels[0]}`);
  // KNOWN-BAD: a profile read about the wrong centre is not a disc's.
  const off = shapeStats(ringProfile(plane, w, h, cx + 12, cy, 45).mean, R);
  check('KNOWN-BAD: the same disc read 12 px off its centre has no core of 1', off.core < 0.99, `${off.core.toFixed(3)}`);
  // An empty profile is null, not a throw.
  check('an empty profile reads null', shapeStats([null, null, null], 4) === null);
  check('sRGB decode: 0 -> 0, 255 -> 1, 128 -> 0.2158', srgbToLinear(0) === 0 && Math.abs(srgbToLinear(255) - 1) < 1e-12 &&
    Math.abs(srgbToLinear(128) - 0.21586) < 1e-4);
  const qs = quantiles(Float32Array.from([5, 1, 4, 2, 3]), [0, 0.5, 0.99]);
  check('quantiles of 1..5: 1, 3, 5', qs[0] === 1 && qs[1] === 3 && qs[2] === 5, JSON.stringify(qs));
  const failed = checks.filter((x) => !x).length, COUNT = 9;
  console.log(`\nGLARE PROFILE SELFTEST: ${failed || checks.length !== COUNT ? 'FAIL' : 'PASS'} — ${checks.length} checks` +
    `${checks.length === COUNT ? '' : ` (expected ${COUNT})`}, ${failed} failed`);
  process.exit(failed || checks.length !== COUNT ? 1 : 0);
}

if (IS_MAIN && !SELFTEST) {
  const { chromium } = await import('playwright');
  const { launchOptions } = await import('./browser.mjs');
  const { ensureServer, treePort } = await import('./serve.mjs');
  const { HERO_FRAMINGS, settleFrames, placeHeroCam } = await import('./hero-cams.mjs');
  const { readPNG } = await import('./png.mjs');

  const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
  const TIMES = (process.env.GP_TIMES ?? 'night,dusk').split(',').map((s) => s.trim()).filter(Boolean);
  const ONLY = (process.env.GP_SHOTS ?? 'corridor,fivepoints').split(',').map((s) => s.trim()).filter(Boolean);
  const shots = HERO_FRAMINGS.filter((s) => ONLY.includes(s.name));
  if (shots.length !== ONLY.length) throw new Error(`GP_SHOTS names no such framing: ${ONLY}`);
  const SETTLE = Number(process.env.GP_SETTLE ?? 15);
  const OUT = process.env.GP_OUT ?? 'docs/glare-profile.json';
  const FRAMES = process.env.GP_FRAMES ?? path.join(ROOT, '..', 'glare-profile-frames');
  fs.mkdirSync(FRAMES, { recursive: true });
  const PORT = Number(process.env.GP_PORT ?? treePort(ROOT));
  const SHOT_TIMEOUT = Number(process.env.GP_SHOT_TIMEOUT ?? 600000);
  await ensureServer(PORT, 20000, { root: ROOT });
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const t0 = Date.now();
  const say = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
  await page.goto(`http://127.0.0.1:${PORT}/district/?traffic=0`, { waitUntil: 'networkidle' });
  await page.waitForFunction('window.__district && window.__district.frames > 5', null, { timeout: 600000 });
  await page.addStyleTag({ content: '#attr{display:none!important}#hud,.pv-hud{display:none!important}' });
  await page.evaluate(() => (__district.freezeClouds ? __district.freezeClouds(20) : null));
  await page.evaluate(() => __district.setPedestrians(0));
  say('district up');

  const waitFrames = (k) => page.evaluate((k) => new Promise((res) => {
    const f0 = __district.frames; const tick = () => (__district.frames >= f0 + k ? res(__district.frames) : setTimeout(tick, 100)); tick();
  }), k);
  const shoot = async (file) => {
    await page.screenshot({ path: file, timeout: SHOT_TIMEOUT });
    const img = readPNG(file);
    const W = img.width, H = img.height, ch = img.channels, out = new Float32Array(W * H);
    const lut = Float32Array.from({ length: 256 }, (_, i) => srgbToLinear(i));
    for (let i = 0; i < W * H; i++) {
      const k = i * ch;
      out[i] = 0.2126 * lut[img.data[k]] + 0.7152 * lut[img.data[k + 1]] + 0.0722 * lut[img.data[k + 2]];
    }
    return { W, H, f: out };
  };

  const runs = [];
  for (const s of shots) {
    const placed = await placeHeroCam(page, s);
    say(`${s.name}: camera at (${placed.x}, ${placed.z})`);
    await settleFrames(page, SETTLE, `camera ${s.name}`);
    for (const tod of TIMES) {
      await page.evaluate((t) => __district.setTimeOfDay(t), tod);
      await settleFrames(page, SETTLE, `tod ${tod}`);
      const preset = await page.evaluate(() => {
        const q = __district.postParams();
        return { glare: q.bloomGlare, strength: q.bloomStrength, threshold: q.bloomThreshold, exposure: q.exposure };
      });
      // The globes, off the geometry: instance matrices times the card buffer's centres.
      const globes = await page.evaluate(() => {
        const d = __district, fur = d.furniture, heads = fur.heads, cam = d.camera;
        const geo = heads.geometry, pos = geo.attributes.position, card = geo.attributes.lampGlobe;
        const centres = new Map();
        for (let i = 0; i < pos.count; i++) {
          const key = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
          if (!centres.has(key)) centres.set(key, { x: pos.getX(i), y: pos.getY(i), z: pos.getZ(i), r: card.getZ(i) });
        }
        const C = [...centres.values()];
        cam.updateMatrixWorld();
        const V3 = cam.position.constructor, M4 = heads.matrixWorld.constructor;
        const m = new M4(), v = new V3();
        const H = 900, tanH = Math.tan((cam.fov * Math.PI / 180) / 2);
        const out = [];
        for (let i = 0; i < heads.count; i++) {
          heads.getMatrixAt(i, m);
          for (const [j, c] of C.entries()) {
            v.set(c.x, c.y, c.z).applyMatrix4(m).applyMatrix4(heads.matrixWorld);
            const world = v.clone();
            const view = v.clone().applyMatrix4(cam.matrixWorldInverse);
            const depth = -view.z;
            if (!(depth > 1)) continue;
            const ndc = world.clone().project(cam);
            if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) continue;
            const dist = world.distanceTo(cam.position);
            // The silhouette's angular radius, then the screen radius at the frame's centre scale.
            const a = Math.asin(Math.min(1, c.r / dist));
            const rpx = Math.tan(a) * (H / 2) / tanH;
            out.push({ lamp: i, globe: j, sx: (ndc.x + 1) / 2 * 1600, sy: (1 - ndc.y) / 2 * H, rpx, depth, dist,
              world: [world.x, world.y, world.z] });
          }
        }
        return { globes: out, lit: fur.headMat.emissiveIntensity > 0,
          Lemit: (0.2126 * fur.headMat.emissive.r + 0.7152 * fur.headMat.emissive.g + 0.0722 * fur.headMat.emissive.b) * fur.headMat.emissiveIntensity };
      });
      // Read one arm: the planes the composite combined, the gain it combined them with, and the frame.
      const readArm = async (name, set) => {
        await page.evaluate((set) => { Object.assign(__district.postParams(), set); }, set);
        await waitFrames(4);
        const planes = await page.evaluate(() => {
          const d = __district, p = d.post, R = d.renderer;
          const h2f = (v) => { const sg = (v & 0x8000) ? -1 : 1, e = (v >> 10) & 0x1f, f = v & 0x3ff;
            if (e === 0) return sg * f * 5.9604644775390625e-8; if (e === 31) return f ? NaN : sg * Infinity;
            return sg * Math.pow(2, e - 15) * (1 + f / 1024); };
          const read = (rt) => {
            const w = rt.width, h = rt.height, raw = new Uint16Array(w * h * 4);
            R.readRenderTargetPixels(rt, 0, 0, w, h, raw);
            const lum = new Float32Array(w * h), tag = new Float32Array(w * h);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
              const i = (h - 1 - y) * w + x, k = i * 4, o = y * w + x;             // to TOP-DOWN rows
              lum[o] = 0.2126 * h2f(raw[k]) + 0.7152 * h2f(raw[k + 1]) + 0.0722 * h2f(raw[k + 2]);
              tag[o] = h2f(raw[k + 3]);
            }
            return { w, h, lum, tag };
          };
          const b64 = (f) => { const u8 = new Uint8Array(f.buffer); let s = '';
            for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
          const hdr = read(p.hdr), bright = read(p.brightRT), bloom = read(p.blurB);
          return { exposure: d.postParams().exposure, gain: p.stats.bloomGain, glare: p.glareReport(), passes: p.stats.passes,
            hdr: { w: hdr.w, h: hdr.h, lum: b64(hdr.lum), tag: b64(hdr.tag) },
            bright: { w: bright.w, h: bright.h, lum: b64(bright.lum) }, bloom: { w: bloom.w, h: bloom.h, lum: b64(bloom.lum) } };
        });
        const dec = (s) => new Float32Array(Buffer.from(s, 'base64').buffer.slice(0));
        const file = path.join(FRAMES, `glareprof-${s.name}-${tod}-${name}.png`);
        let display = null, shotErr = null;
        try { display = await shoot(file); } catch (e) { shotErr = e.message.split('\n')[0]; }
        return { name, exposure: planes.exposure, gain: planes.gain, glare: planes.glare, passes: planes.passes, file, shotErr, display,
          hdr: { w: planes.hdr.w, h: planes.hdr.h, lum: dec(planes.hdr.lum), tag: dec(planes.hdr.tag) },
          bright: { w: planes.bright.w, h: planes.bright.h, lum: dec(planes.bright.lum) },
          bloom: { w: planes.bloom.w, h: planes.bloom.h, lum: dec(planes.bloom.lum) } };
      };
      const arms = {
        off: await readArm('off', { bloomGlare: 0, bloomStrength: preset.strength, bloomGlareAmount: null }),
        glare: await readArm('glare', { bloomGlare: 1, bloomStrength: preset.strength, bloomGlareAmount: null }),
        floor: await readArm('floor', { bloomGlare: 0, bloomStrength: 0, bloomGlareAmount: null }),
      };
      await page.evaluate((pr) => { Object.assign(__district.postParams(), { bloomGlare: pr.glare, bloomStrength: pr.strength, bloomGlareAmount: null }); }, preset);
      say(`${s.name}/${tod}: read three arms (passes off ${arms.off.passes}, glare ${arms.glare.passes}; gain ${arms.off.gain} / ${arms.glare.gain})`);

      // Full-resolution planes in EXPOSED units: the scene, and the bloom the composite adds (nearest half-res texel).
      const W = 1600, H = 900;
      const ex = arms.off.exposure;
      const sceneExp = (arm) => { const o = new Float32Array(W * H); for (let i = 0; i < W * H; i++) o[i] = arm.hdr.lum[i] * ex; return o; };
      const bloomExp = (arm) => {
        const b = arm.bloom, o = new Float32Array(W * H);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o[y * W + x] = b.lum[Math.min(b.h - 1, y >> 1) * b.w + Math.min(b.w - 1, x >> 1)] * arm.gain * ex;
        return o;
      };
      const scene = sceneExp(arms.off);
      const bloomOff = bloomExp(arms.off), bloomOn = bloomExp(arms.glare);
      // Which globes are SEEN: the core inside 0.6 R carries the emission tag at the material's luminance.
      const seen = [];
      for (const g of globes.globes) {
        if (!globes.lit) break;
        const rc = Math.max(0.75, 0.6 * g.rpx);
        let n = 0, good = 0;
        for (let y = Math.floor(g.sy - rc); y <= Math.ceil(g.sy + rc); y++) for (let x = Math.floor(g.sx - rc); x <= Math.ceil(g.sx + rc); x++) {
          if (x < 0 || y < 0 || x >= W || y >= H || Math.hypot(x + 0.5 - g.sx, y + 0.5 - g.sy) > rc) continue;
          n++;
          const i = y * W + x, t = -arms.off.hdr.tag[i] - 1, share = t >= 0 && t <= 1 ? t : 0;
          if (Math.abs(share * arms.off.hdr.lum[i] - globes.Lemit) <= 0.1 * globes.Lemit + 0.002 * arms.off.hdr.lum[i]) good++;
        }
        if (n && good / n >= 0.6) seen.push({ ...g, coreFrac: good / n });
      }
      // Profiles out to 6 R (at least 40 px), each globe's neighbours' discs (2 R) masked out.
      const prof = [];
      for (const g of seen) {
        const rMax = Math.max(40, Math.ceil(6 * g.rpx));
        const others = seen.filter((o) => o !== g && Math.hypot(o.sx - g.sx, o.sy - g.sy) < rMax + 3 * o.rpx);
        const skip = (x, y) => others.some((o) => Math.hypot(x + 0.5 - o.sx, y + 0.5 - o.sy) < 2 * o.rpx);
        const P = (plane) => ringProfile(plane, W, H, g.sx, g.sy, rMax, skip).mean;
        const dOff = arms.off.display ? P(arms.off.display.f) : null, dOn = arms.glare.display ? P(arms.glare.display.f) : null;
        const dFloor = arms.floor.display ? P(arms.floor.display.f) : null;
        // Its glare energy: the bright target summed over its disc (half-res texels are 4 px^2).
        let E = 0; const b = arms.off.bright;
        for (let y = Math.floor((g.sy - g.rpx) / 2) - 1; y <= Math.ceil((g.sy + g.rpx) / 2) + 1; y++) for (let x = Math.floor((g.sx - g.rpx) / 2) - 1; x <= Math.ceil((g.sx + g.rpx) / 2) + 1; x++) {
          if (x < 0 || y < 0 || x >= b.w || y >= b.h || Math.hypot(2 * x + 1 - g.sx, 2 * y + 1 - g.sy) > g.rpx + 2) continue;
          E += b.lum[y * b.w + x] * 4 * ex;
        }
        prof.push({ lamp: g.lamp, globe: g.globe, sx: +g.sx.toFixed(1), sy: +g.sy.toFixed(1), rpx: +g.rpx.toFixed(2), depth: +g.depth.toFixed(1),
          coreFrac: +g.coreFrac.toFixed(2), neighbours: others.length, brightEnergy: E,
          sceneCore: shapeStats(P(scene), g.rpx)?.core ?? null,
          off: dOff ? shapeStats(dOff, g.rpx, dFloor) : null, glare: dOn ? shapeStats(dOn, g.rpx, dFloor) : null,
          bloomOff: P(bloomOff).slice(0, rMax + 1), bloomOn: P(bloomOn).slice(0, rMax + 1),
          displayOff: dOff, displayOn: dOn, displayFloor: dFloor });
      }
      prof.sort((a, b) => b.rpx - a.rpx);
      // THE PRICE, frame-wide: the second arm against the first.
      let price = null;
      if (arms.off.display && arms.glare.display) {
        const A = arms.off.display.f, B = arms.glare.display.f, F = arms.floor.display ? arms.floor.display.f : null;
        let moved2 = 0, moved8 = 0, sumD = 0, up = 0, down = 0;
        const enc = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255;
        for (let i = 0; i < W * H; i++) {
          const d = enc(B[i]) - enc(A[i]);
          if (Math.abs(d) > 2) moved2++; if (Math.abs(d) > 8) moved8++;
          sumD += B[i] - A[i]; if (d > 2) up++; else if (d < -2) down++;
        }
        const qs = [0.05, 0.25, 0.5, 0.75, 0.95, 0.99];
        // The ring round emitter-tagged pixels: 2-8 px from any pixel tagged >= 0.5 emitted, not itself emitter.
        const emit = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) { const t = -arms.off.hdr.tag[i] - 1; if (t >= 0.5 && t <= 1 && arms.off.hdr.lum[i] * ex > preset.threshold) emit[i] = 1; }
        const dist = new Uint8Array(W * H).fill(255);
        // Chebyshev distance by two passes, capped at 9.
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = y * W + x; if (emit[i]) { dist[i] = 0; continue; }
          let m = 255;
          if (x > 0) m = Math.min(m, dist[i - 1] + 1); if (y > 0) m = Math.min(m, dist[i - W] + 1);
          if (x > 0 && y > 0) m = Math.min(m, dist[i - W - 1] + 1); if (x < W - 1 && y > 0) m = Math.min(m, dist[i - W + 1] + 1);
          dist[i] = Math.min(m, 255);
        }
        for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
          const i = y * W + x; let m = dist[i];
          if (x < W - 1) m = Math.min(m, dist[i + 1] + 1); if (y < H - 1) m = Math.min(m, dist[i + W] + 1);
          if (x < W - 1 && y < H - 1) m = Math.min(m, dist[i + W + 1] + 1); if (x > 0 && y < H - 1) m = Math.min(m, dist[i + W - 1] + 1);
          dist[i] = m;
        }
        const ring = (lo, hi) => { let n = 0, a = 0, bsum = 0, f = 0;
          for (let i = 0; i < W * H; i++) if (dist[i] >= lo && dist[i] <= hi) { n++; a += A[i]; bsum += B[i]; if (F) f += F[i]; }
          return { px: n, off: n ? a / n : null, glare: n ? bsum / n : null, floor: n && F ? f / n : null }; };
        let emitPx = 0; for (let i = 0; i < W * H; i++) emitPx += emit[i];
        price = { moved2: moved2 / (W * H), moved8: moved8 / (W * H), up: up / (W * H), down: down / (W * H),
          meanDelta: sumD / (W * H), quantilesOff: quantiles(A, qs), quantilesGlare: quantiles(B, qs),
          quantilesFloor: F ? quantiles(F, qs) : null, emitterPx: emitPx,
          ring1to2: ring(1, 2), ring3to5: ring(3, 5), ring6to9: ring(6, 9) };
      }
      runs.push({ shot: s.name, tod, placed, preset, lit: globes.lit, Lemit: globes.Lemit, globesInFrame: globes.globes.length,
        seen: seen.length, passes: { off: arms.off.passes, glare: arms.glare.passes }, gain: { off: arms.off.gain, glare: arms.glare.gain },
        glare: arms.glare.glare, shotErrors: [arms.off.shotErr, arms.glare.shotErr, arms.floor.shotErr].filter(Boolean),
        frames: { off: arms.off.file, glare: arms.glare.file, floor: arms.floor.file }, price, profiles: prof });
      fs.writeFileSync(OUT, JSON.stringify({ runs, pageErrors: errors, partial: true }));
      const fmt = (v, d = 2) => (v === null || v === undefined ? '-' : Number(v).toFixed(d));
      say(`${s.name}/${tod}: ${globes.globes.length} globes in frame, ${seen.length} seen` + (globes.lit ? '' : ' (the street lamps are OFF at this hour)'));
      for (const p of prof.slice(0, 8)) {
        console.log(`    #${p.lamp}/${p.globe} at (${p.sx}, ${p.sy}) r ${p.rpx} px ${p.depth} m  scene ${fmt(p.sceneCore)} exposed` +
          `  off 90/50/10/1% at ${p.off ? p.off.radiiR.map((v) => fmt(v)).join('/') : '-'} R` +
          `  glare ${p.glare ? p.glare.radiiR.map((v) => fmt(v)).join('/') : '-'} R`);
      }
      if (price) {
        console.log(`  price: ${(100 * price.moved2).toFixed(2)}% of pixels moved > 2 levels (${(100 * price.up).toFixed(2)}% up, ` +
          `${(100 * price.down).toFixed(2)}% down), ${(100 * price.moved8).toFixed(2)}% > 8; mean display-linear ${price.meanDelta.toExponential(2)}`);
        console.log(`    quantiles p5/p25/p50/p75/p95/p99 off ${price.quantilesOff.map((v) => v.toFixed(4)).join(' ')}`);
        console.log(`                                  glare ${price.quantilesGlare.map((v) => v.toFixed(4)).join(' ')}`);
        for (const k of ['ring1to2', 'ring3to5', 'ring6to9']) {
          const r = price[k];
          console.log(`    ${k} round ${price.emitterPx} emitter px: ${r.px} px, off ${fmt(r.off, 4)} glare ${fmt(r.glare, 4)} floor ${fmt(r.floor, 4)}`);
        }
      }
    }
  }
  fs.writeFileSync(OUT, JSON.stringify({ runs, pageErrors: errors, partial: false }));
  say(`wrote ${OUT}`);
  await browser.close();
  if (errors.length) { console.log('page errors:', errors.slice(0, 5)); process.exit(1); }
}
