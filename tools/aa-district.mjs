// #150: HOW HARD IS A GEOMETRY EDGE IN THE DISTRICT, PER KIND OF EDGE, AND AGAINST WHAT CONTRAST?
//
// #145's blind reviewer read 70.4% of a car roof's edges at corridor noon and 78.5-87.2% of the poles' at
// fivepoints as steps with no intermediate pixel, in BOTH arms, and #147 filed it as "the resolve and not the
// foliage". Their statistic is reproduced to the digit by their own script (lo 60 / hi 110 display bytes, an
// edge's own ends, a 15% band); tools/aa-edges.mjs is a different definition (an edge between two flat
// plateaus, its own ends, a 12% deadband, any contrast over 60 levels). Neither says what an edge IS, and the
// hypothesis this round tests is about exactly that: a resolve that averages LINEAR light hands the tone map a
// partial pixel whose displayed value depends on how bright the bright side is and how far apart the two are.
//
// So this probe captures the display AND the linear HDR behind it, off ONE page load and ONE camera, with the
// anti-aliasing arms switched at runtime, and classifies every aa-edges edge by what its two plateaus are:
//
//   sky      one side is the dome (depth at the far plane)
//   lamp     one side is an EMITTER (#114's tag says more than half of what it wrote was emitted)
//   lit      both sides are surfaces (tagged lit, share under a half), neither the sky
//   leaf     one side a fully covered leaf (#145's COVERAGE_LIT_TAG) and not the sky
//   other    anything else (an untagged surface: a basic material, a partial leaf, a blend)
//
// and prints, per class, the edges, aa-edges' hardFrac, and the LINEAR contrast across the edge (the brighter
// plateau over the darker, exposed, off the HDR target) with the bright side's exposed level beside it, binned,
// so "the hard fraction against the linear contrast" is a table rather than a sentence.
//
//   node tools/aa-district.mjs --capture <outdir>       browser; AAD_PORT (else the tree's own), AAD_SHOTS, AAD_TIMES, AAD_ARMS
//   node tools/aa-district.mjs --analyse <outdir> [--json]            offline, over whatever was captured
//   node tools/aa-district.mjs --selftest                             known-bad inputs, offline
//
// The arms (AAD_ARMS, comma-separated): off | msaa | msaa+fxaa are src/post.js setAA's own modes; a name
// with `display` in it also asks setMsResolve('display') where the tree has it (#150's candidate), and
// refuses to capture it where it does not, rather than photographing the linear resolve under that name.
//
// The HDR sidecar is read ONCE per hour, off the msaa arm (a plateau pixel is uniform, so every arm agrees
// there; the sidecar is only ever read at plateau ends). Rows are converted to TOP-DOWN on the way out of
// the page: readRenderTargetPixels is bottom-up, the PNG is top-down, and a probe that classifies the edge
// at (x, y) by the HDR at (x, H-1-y) reads the wrong side of every edge (the selftest plants exactly that).
import fs from 'node:fs';
import path from 'node:path';
import { readPNG } from './png.mjs';
import { edgeStats } from './aa-edges.mjs';

export const CLASS = { lit: 0, sky: 1, lamp: 2, leaf: 3, other: 4 };
const CLASS_NAMES = Object.keys(CLASS);
// Contrast bins (bright plateau over dark, exposed linear) and level bins (the bright side, exposed).
export const CONTRAST_BINS = [1, 2, 4, 8, 16, 32, 64, Infinity];
export const LEVEL_BINS = [0, 0.05, 0.1, 0.2, 0.4, 0.8, 1.6, 3.2, Infinity];

/** Which class an edge belongs to, from its two plateau ends' classes. Exported for the selftest. */
export function edgeClass(ca, cb) {
  if (ca === CLASS.sky || cb === CLASS.sky) return 'sky';
  if (ca === CLASS.lamp || cb === CLASS.lamp) return 'lamp';
  if (ca === CLASS.leaf || cb === CLASS.leaf) return 'leaf';
  if (ca === CLASS.lit && cb === CLASS.lit) return 'lit';
  return 'other';
}

const binOf = (v, bins) => { for (let i = 1; i < bins.length; i++) if (v < bins[i]) return i - 1; return bins.length - 2; };
const binName = (bins, i) => `${bins[i]}-${Number.isFinite(bins[i + 1]) ? bins[i + 1] : 'up'}`;

/**
 * The analysis, on one display frame and the HDR sidecar of its hour.
 * @param img     readPNG() of the display
 * @param hdr     { W, H, lum: Float32Array exposed luma top-down, cls: Uint8Array top-down }
 * @param rect    optional [x0,y0,x1,y1] to restrict to
 */
export function classify(img, hdr, rect) {
  if (img.width !== hdr.W || img.height !== hdr.H) throw new Error(`frame ${img.width}x${img.height} against a sidecar of ${hdr.W}x${hdr.H}`);
  const s = edgeStats(img, { rect, collect: true });
  const out = {};
  for (const n of [...CLASS_NAMES, 'all']) out[n] = { edges: 0, hard: 0, contrast: [], level: [], byContrast: CONTRAST_BINS.slice(1).map(() => [0, 0]), byLevel: LEVEL_BINS.slice(1).map(() => [0, 0]) };
  let nonFinite = 0;
  for (const e of s.found) {
    const la = hdr.lum[e.pa], lb = hdr.lum[e.pb];
    if (!Number.isFinite(la) || !Number.isFinite(lb)) { nonFinite++; continue; }
    const k = edgeClass(hdr.cls[e.pa], hdr.cls[e.pb]);
    const hi = Math.max(la, lb), lo = Math.max(Math.min(la, lb), 1e-6), c = hi / lo;
    for (const n of [k, 'all']) {
      const o = out[n];
      o.edges++; if (e.width === 0) o.hard++;
      o.contrast.push(c); o.level.push(hi);
      const bc = o.byContrast[binOf(c, CONTRAST_BINS)], bl = o.byLevel[binOf(hi, LEVEL_BINS)];
      bc[0]++; bl[0]++; if (e.width === 0) { bc[1]++; bl[1]++; }
    }
  }
  const med = (a) => { if (!a.length) return NaN; const t = Float64Array.from(a).sort(); return t[t.length >> 1]; };
  for (const o of Object.values(out)) {
    o.hardFrac = o.edges ? o.hard / o.edges : NaN;
    o.contrastP50 = med(o.contrast); o.levelP50 = med(o.level);
    delete o.contrast; delete o.level;
  }
  out.nonFinite = nonFinite;
  out.total = s.edges;
  return out;
}

export function readSidecar(file) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  const lum = new Float32Array(Buffer.from(j.lum, 'base64').buffer.slice(0));
  const cls = new Uint8Array(Buffer.from(j.cls, 'base64'));
  if (lum.length !== j.W * j.H || cls.length !== j.W * j.H) throw new Error(`${file}: planes are ${lum.length} / ${cls.length} for ${j.W}x${j.H}`);
  return { ...j, lum, cls };
}

// ---------------------------------------------------------------- capture (browser)
async function capture(outDir) {
  const { chromium } = await import('playwright');
  const { launchOptions } = await import('./browser.mjs');
  const { ensureServer, treePort } = await import('./serve.mjs');
  const { HERO_FRAMINGS, FRAME_SETTLE, settleFrames, placeHeroCam } = await import('./hero-cams.mjs');
  fs.mkdirSync(outDir, { recursive: true });
  const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
  const PORT = Number(process.env.AAD_PORT ?? treePort(ROOT));
  const SHOTS = (process.env.AAD_SHOTS ?? 'corridor,fivepoints').split(',');
  const TIMES = (process.env.AAD_TIMES ?? 'noon,golden,dusk,night').split(',');
  const ARMS = (process.env.AAD_ARMS ?? 'off,msaa,msaa+fxaa').split(',');
  const SHOT_TIMEOUT = Number(process.env.AAD_SHOT_TIMEOUT ?? 1200000);
  if (!ARMS.includes('msaa')) throw new Error('the HDR sidecar is read off the msaa arm; AAD_ARMS must include it');
  await ensureServer(PORT, 20000, { root: ROOT });
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${PORT}/district/?traffic=0`, { waitUntil: 'networkidle' });
  await page.waitForFunction('window.__district && window.__district.frames > 5', null, { timeout: Number(process.env.AAD_BOOT ?? 900000) });
  await page.addStyleTag({ content: '#attr,#hud,.pv-hud{display:none!important}' });
  const froze = await page.evaluate(() => (__district.freezeClouds ? __district.freezeClouds(20) : null));
  console.log(`cloud deck: ${froze ? `frozen at ${froze.atSeconds}s` : 'NOT FROZEN'}`);
  await page.evaluate(() => __district.setPedestrians(0));
  const base = await page.evaluate(() => ({ aa: __district.aaState(), resolve: __district.msResolve ? __district.msResolve() : null }));
  console.log('shipped state:', JSON.stringify(base));
  // The record is written after EVERY frame and merged into one already in the directory, so a capture split
  // across runs (a background task has a two-hour budget, and four hours of four arms on a loaded box exceeds it)
  // accumulates in one place, and a run that is killed keeps what it had. A frame captured again replaces the old
  // one, by shot, hour and arm.
  const recPath = path.join(outDir, 'capture.json');
  const prior = fs.existsSync(recPath) ? JSON.parse(fs.readFileSync(recPath, 'utf8')) : null;
  const record = { port: PORT, base, frames: prior?.frames ?? [], runs: [...(prior?.runs ?? []), { started: new Date().toISOString(), base }] };
  const keep = (rec) => {
    record.frames = record.frames.filter((f) => !(f.shot === rec.shot && f.tod === rec.tod && f.arm === rec.arm));
    record.frames.push(rec);
    record.errors = errors;
    fs.writeFileSync(recPath, JSON.stringify(record, null, 1));
  };

  const setArm = async (arm) => page.evaluate((arm) => {
    const D = __district;
    const mode = arm.replace(/\+?display/, '').replace(/^\+/, '') || 'msaa';
    const wantDisplay = arm.includes('display');
    if (wantDisplay && !D.setMsResolve) return { refused: 'this tree has no setMsResolve' };
    if (D.setMsResolve) D.setMsResolve(wantDisplay ? 'display' : 'linear');
    const st = D.setAA(mode);
    return { ...st, resolve: D.msResolve ? D.msResolve() : null };
  }, arm);

  const readHdr = () => page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.min.js');
    const D = __district, R = D.renderer, post = D.post;
    const rt = post.hdr, W = rt.width, H = rt.height;
    const raw = new Uint16Array(W * H * 4);
    R.readRenderTargetPixels(rt, 0, 0, W, H, raw);
    if (!window.__aadDepth) {
      const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false });
      const mat = new THREE.RawShaderMaterial({
        vertexShader: 'precision highp float; attribute vec3 position; attribute vec2 uv; varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'precision highp float; uniform sampler2D tDepth; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tDepth, vUv).r, 0.0, 0.0, 1.0); }',
        uniforms: { tDepth: { value: null } }, depthTest: false, depthWrite: false,
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
      const scene = new THREE.Scene(); const quad = new THREE.Mesh(g, mat); quad.frustumCulled = false; scene.add(quad);
      window.__aadDepth = { target, mat, scene, cam: new THREE.Camera() };
    }
    const dd = window.__aadDepth;
    dd.mat.uniforms.tDepth.value = rt.depthTexture;
    const prevT = R.getRenderTarget(), prevAuto = R.autoClear;
    R.setRenderTarget(dd.target); R.render(dd.scene, dd.cam); R.setRenderTarget(prevT); R.autoClear = prevAuto;
    const dep = new Float32Array(W * H * 4);
    R.readRenderTargetPixels(dd.target, 0, 0, W, H, dep);
    const half = (v) => { const s = (v & 0x8000) ? -1 : 1, e = (v >> 10) & 0x1f, f = v & 0x3ff;
      if (e === 0) return s * f * 5.9604644775390625e-8; if (e === 31) return f ? NaN : s * Infinity;
      return s * Math.pow(2, e - 15) * (1 + f / 1024); };
    const k = post.params.exposure;
    const lum = new Float32Array(W * H), cls = new Uint8Array(W * H);
    const counts = [0, 0, 0, 0, 0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (H - 1 - y) * W + x, o = y * W + x;              // bottom-up in, TOP-DOWN out
      const r = half(raw[i * 4]), g = half(raw[i * 4 + 1]), b = half(raw[i * 4 + 2]), a = half(raw[i * 4 + 3]);
      lum[o] = (0.2126 * r + 0.7152 * g + 0.0722 * b) * k;
      const t = -a - 1;
      let c;
      if (dep[i * 4] >= 0.999999) c = 1;                         // sky
      else if (Math.abs(a - 4) <= 0.01) c = 3;                   // a fully covered leaf (#145)
      else if (t >= 0 && t <= 1) c = t > 0.5 ? 2 : 0;            // tagged: an emitter, or a lit surface
      else c = 4;                                                // untagged, not the sky
      cls[o] = c; counts[c]++;
    }
    const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
    return { W, H, exposure: k, counts, lum: b64(new Uint8Array(lum.buffer)), cls: b64(cls) };
  });

  // SwiftShader's cost of one post.render(), the scene and every post pass, in this arm. A ONE-PIXEL READBACK
  // ends each timed span, because WebGL's finish() is not a fence in Chromium: timed against finish() alone
  // the off arm read 3 ms a frame for 189 draw calls at 1600 x 900, which is the cost of issuing the calls,
  // not of drawing them. A wall-clock figure on a software rasteriser is a RELATIVE cost between arms on one
  // box at one load, never a frame rate (CLAUDE.md).
  const timeArm = () => page.evaluate(() => {
    const D = __district, gl = D.renderer.getContext(), px = new Uint8Array(4);
    const sync = () => { D.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    sync();
    const t0 = performance.now();
    for (let i = 0; i < 3; i++) { D.post.render(); sync(); }
    return (performance.now() - t0) / 3;
  });

  for (const shot of SHOTS) {
    const cfg = HERO_FRAMINGS.find((s) => s.name === shot);
    if (!cfg) throw new Error(`no hero framing ${shot}`);
    const placed = await placeHeroCam(page, cfg);
    console.log(`${shot}: camera at (${placed.x}, ${placed.z})`);
    await settleFrames(page, FRAME_SETTLE, `camera ${shot}`);
    for (const tod of TIMES) {
      await page.evaluate((t) => __district.setTimeOfDay(t), tod);
      await settleFrames(page, FRAME_SETTLE, `tod ${tod}`);
      for (const arm of ARMS) {
        const st = await setArm(arm);
        if (st.refused) { console.log(`  ${arm}: REFUSED - ${st.refused}`); keep({ shot, tod, arm, refused: st.refused }); continue; }
        const f0 = await page.evaluate(() => __district.frames);
        await page.waitForFunction((f) => __district.frames > f + 4, f0, { timeout: 600000, polling: 100 });
        const file = path.join(outDir, `${shot}-${tod}-${arm.replace(/\+/g, '_')}.png`);
        let shotOk = true;
        try { await page.screenshot({ path: file, timeout: SHOT_TIMEOUT }); } catch (e) { shotOk = false; console.log(`  SCREENSHOT FAILED ${file}: ${e.message.split('\n')[0]}`); }
        const stats = await page.evaluate(() => ({ ...__district.renderStats(), frames: __district.frames }));
        const ms = await timeArm();
        const rec = { shot, tod, arm, file: path.basename(file), shotOk, state: st, stats, renderMs: +ms.toFixed(1) };
        if (arm === 'msaa') {
          const h = await readHdr();
          const side = path.join(outDir, `${shot}-${tod}-hdr.json`);
          fs.writeFileSync(side, JSON.stringify(h));
          rec.hdr = path.basename(side); rec.hdrCounts = h.counts; rec.exposure = h.exposure;
        }
        keep(rec);
        console.log(`  ${shot}/${tod}/${arm}: samples ${st.samples} fxaa ${st.fxaaPass} resolve ${st.resolve ? JSON.stringify(st.resolve) : '-'}` +
          ` draw ${stats.sceneCalls}+${stats.postPasses} tris ${stats.triangles} render ${ms.toFixed(0)} ms${rec.hdr ? `  hdr classes ${rec.hdrCounts.join('/')}` : ''}`);
      }
      // Leave the page on the shipped state before the next hour settles.
      await setArm('msaa');
    }
  }
  record.errors = errors;
  fs.writeFileSync(recPath, JSON.stringify(record, null, 1));
  console.log(`wrote ${recPath} (${record.frames.length} frames, ${errors.length} page errors)`);
  await browser.close();
}

// ---------------------------------------------------------------- analyse (offline)
export const REVIEWER_BOXES = {
  corridor: { roof: [150, 590, 480, 630] },
  fivepoints: { poles: [0, 160, 160, 300], pole2: [990, 220, 1040, 300] },
};
function analyse(dir, json) {
  const rec = JSON.parse(fs.readFileSync(path.join(dir, 'capture.json'), 'utf8'));
  const rows = [];
  const sidecars = new Map();
  for (const f of rec.frames) {
    if (f.refused || !f.shotOk) continue;
    const key = `${f.shot}-${f.tod}`;
    if (!sidecars.has(key)) {
      const side = path.join(dir, `${key}-hdr.json`);
      if (!fs.existsSync(side)) continue;
      sidecars.set(key, readSidecar(side));
    }
    const hdr = sidecars.get(key);
    const img = readPNG(path.join(dir, f.file));
    const all = classify(img, hdr);
    const boxes = {};
    for (const [bn, box] of Object.entries(REVIEWER_BOXES[f.shot] ?? {})) {
      const r = classify(img, hdr, box);
      boxes[bn] = { edges: r.all.edges, hardFrac: r.all.hardFrac, contrastP50: r.all.contrastP50, levelP50: r.all.levelP50 };
    }
    rows.push({ shot: f.shot, tod: f.tod, arm: f.arm, renderMs: f.renderMs, stats: f.stats, classes: all, boxes });
  }
  if (json) { console.log(JSON.stringify(rows, null, 1)); return rows; }
  const f3 = (v) => (Number.isFinite(v) ? v.toFixed(3) : '  n/a');
  for (const r of rows) {
    const c = r.classes;
    console.log(`${r.shot}/${r.tod}/${r.arm.padEnd(16)} render ${String(r.renderMs).padStart(6)} ms  draw ${r.stats.sceneCalls}+${r.stats.postPasses} tris ${r.stats.triangles}`);
    for (const n of ['sky', 'lit', 'lamp', 'leaf', 'other', 'all']) {
      const o = c[n];
      if (!o.edges) continue;
      console.log(`    ${n.padEnd(6)} edges ${String(o.edges).padStart(6)}  hardFrac ${f3(o.hardFrac)}  contrast p50 x${f3(o.contrastP50)}  bright side p50 ${f3(o.levelP50)} exposed`);
    }
    for (const [bn, b] of Object.entries(r.boxes)) console.log(`    box ${bn.padEnd(6)} edges ${String(b.edges).padStart(5)}  hardFrac ${f3(b.hardFrac)}  contrast p50 x${f3(b.contrastP50)}  bright p50 ${f3(b.levelP50)}`);
  }
  return rows;
}

// ---------------------------------------------------------------- selftest
// A synthetic frame of two kinds of edge, with a sidecar that says what each side is:
//   left half   a dark bar on SKY, hard steps (no partial pixel)
//   right half  a dark bar on a LIT wall, one 50% pixel at every edge
// Known answers: sky edges hardFrac 1, lit edges hardFrac 0, and both found. The known-bads:
//   flipped     the sidecar's rows bottom-up (what readRenderTargetPixels returns): the classes land on
//               the wrong rows, and the sky edges come out as something other than all-sky
//   swapped     the sidecar's lum and the frame from different sizes: refused, not read
export function selftest() {
  let bad = 0;
  const check = (ok, msg) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${msg}`); if (!ok) bad++; };
  const W = 160, H = 64;
  const data = new Uint8Array(W * H * 3), lum = new Float32Array(W * H), cls = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const right = x >= W / 2, lx = x % (W / 2);
    const inBar = lx >= 30 && lx < 42;
    // The sky is only in the TOP half's left side, so a bottom-up sidecar puts lit walls under sky edges.
    const skySide = !right && y < H / 2;
    let v, L, c;
    if (inBar) { v = 20; L = 0.01; c = CLASS.lit; }
    else { v = 200; L = 0.39; c = skySide ? CLASS.sky : CLASS.lit; }
    if (right && !inBar && (lx === 29 || lx === 42)) v = 110;   // one 50% pixel at each right-hand edge
    if (!right && y >= H / 2 && !inBar && (lx === 29 || lx === 42)) v = 110;
    const p = (y * W + x) * 3; data[p] = data[p + 1] = data[p + 2] = v;
    lum[y * W + x] = L; cls[y * W + x] = c;
  }
  const img = { width: W, height: H, channels: 3, data };
  const hdr = { W, H, lum, cls };
  const r = classify(img, hdr);
  console.log(`  sky edges ${r.sky.edges} hardFrac ${r.sky.hardFrac}; lit edges ${r.lit.edges} hardFrac ${r.lit.hardFrac}`);
  check(r.sky.edges > 0 && r.sky.hardFrac === 1, `a hard edge against the sky reads hardFrac 1 (${r.sky.edges} edges)`);
  check(r.lit.edges > 0 && r.lit.hardFrac === 0, `a resolved edge against a wall reads hardFrac 0 (${r.lit.edges} edges)`);
  check(Math.abs(r.sky.contrastP50 - 39) < 1e-3, `the linear contrast is the plateaus' own ratio, x39 (${r.sky.contrastP50})`);
  // known-bad: the sidecar bottom-up
  const flipL = new Float32Array(W * H), flipC = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) { flipL.set(lum.subarray(y * W, (y + 1) * W), (H - 1 - y) * W); flipC.set(cls.subarray(y * W, (y + 1) * W), (H - 1 - y) * W); }
  const rf = classify(img, { W, H, lum: flipL, cls: flipC });
  check(rf.sky.hardFrac !== 1 || rf.lit.hardFrac !== 0,
    `KNOWN-BAD: a bottom-up sidecar does not reproduce the table (sky hardFrac ${rf.sky.hardFrac}, lit ${rf.lit.hardFrac})`);
  let threw = false;
  try { classify(img, { W: W + 1, H, lum, cls }); } catch { threw = true; }
  check(threw, 'a sidecar of another size is refused, not read');
  check(edgeClass(CLASS.lit, CLASS.lamp) === 'lamp' && edgeClass(CLASS.sky, CLASS.lamp) === 'sky' && edgeClass(CLASS.lit, CLASS.other) === 'other',
    'the class rules: sky over lamp over leaf, lit only when both sides are lit');
  console.log(bad ? `\nAA DISTRICT SELFTEST: FAIL — ${bad} of 6 checks` : '\nAA DISTRICT SELFTEST: PASS — 6 checks, 0 failed');
  return bad;
}

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('aa-district.mjs');
if (IS_MAIN) {
  const args = process.argv.slice(2);
  if (args.includes('--selftest')) process.exit(selftest() ? 1 : 0);
  const ci = args.indexOf('--capture'), ai = args.indexOf('--analyse');
  if (ci >= 0) await capture(args[ci + 1] ?? (() => { throw new Error('--capture <outdir>'); })());
  else if (ai >= 0) analyse(args[ai + 1], args.includes('--json'));
  else { console.error('usage: --capture <outdir> | --analyse <outdir> [--json] | --selftest'); process.exit(2); }
}
