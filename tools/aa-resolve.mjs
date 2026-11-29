// BACKLOG #150's gate: does an anti-aliased geometry edge reach the display as a ramp in DISPLAYED values,
// and does src/msresolve.js's display resolve put it there without touching anything else?
//
//   node tools/aa-resolve.mjs              the page (tools/aa-resolve.html) through the real PostStack; AA_RESOLVE_PORT,
//                                          else the tree's own port (serve.mjs treePort), like every page gate
//   node tools/aa-resolve.mjs --selftest   offline: the derivation, the chunk patch, and the verdict against known-bads
//   node tools/aa-resolve.mjs --out <dir>  also writes each arm's frame as a PNG
//
// The page draws each panel's geometry twice - the frame through post.js at the arm, and a white-on-black mask
// into a plain 4-sample target - so every edge pixel's displayed value is read against its own coverage. The
// statistic is f, the displayed fraction of a panel's step at that pixel, against c, the BRIGHT side's coverage:
// a resolve the display reads as a ramp puts f on c. The arms, one page, one scene:
//
//   msaa          the shipped build: 4 samples, three's linear blit
//   off           no samples
//   fxaa          msaa + FXAA
//   display       msaa + #150's display resolve
//   displayFxaa   both
//   again         msaa after display: off, on, off again
//   rawLinear / rawDisplay   a RawShaderMaterial arrives while the display resolve is applied: the census refuses
//                            it and the display resolve stands down, the second attachment with it
//
// The blend panel's three strips - an additive glow, a normal overlay at 0.3, a multiply at 0.5, each over a bar's
// edge - are judged against predictOverlay: the module's second output ATTENUATED by each overlay as its own blend
// attenuates the surface, and the correction taking off that share of the surface's difference.
//
// Every numeric expectation is the module's own arithmetic, not a constant typed here: the linear arm against
// src/msresolve.js displayChain (the composite's rolloff, ACES and encode) applied to the coverage-weighted
// radiance, the display arm against the same chain through H and H^-1. A tolerance is in DISPLAY LEVELS, 2.5 of
// them over the panel's own step: the plateaus are medians of dithered bytes (half a level each) and every other
// input - the coverage, the radiance - is exact.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE_NS from '../vendor/three.module.min.js';
import { writePNG } from './crop.mjs';
import { edgeStats } from './aa-edges.mjs';
import {
  MS_KNEE, MS_SNAP, MS_PARS_GLSL, MS_WRITE_GLSL, MS_COMPOSITE_GLSL, ACES_FIT, ENCODE_POW, ROLLOFF_KNEE,
  MS_OVERLAY_STACK, HALF_NORMAL, MS_ATTEN_EPS, MS_DEFINES,
  displayT, displayChain, msH, msHinv, msRatioJS, toHalf, deriveMsKnee, deriveMsSnap, patchMsResolveChunks, writesMsLuma,
} from '../src/msresolve.js';

const LEVELS = [0.25, 0.5, 0.75];
const SKY = ['sky005', 'sky020', 'sky039', 'sky150'];
const SURFACES = [...SKY, 'lit', 'lamp', 'leaf'];
const OVERLAYS = ['add', 'normal', 'multiply'];

/** Where the linear resolve and the display resolve put f at bright coverage c, for a panel. */
export function predict(P, c) {
  return predictOverlay(P, { a: 1, u: 0 }, c);
}

/**
 * The same under an overlay that leaves `a` of the surface and adds `u` of its own (exposed): final = a s + u.
 * attachment 1 holds the surface attenuated by a, decoded by msRatioJS (the composite's rule, the snap included,
 * in exposed units so k = 1), and the correction takes (1 - r) times the attenuated luma off the pixel. `identity`
 * is the first version's second output - the surface unattenuated - kept so the selftest can show what it read.
 */
export function predictOverlay(P, ov, c, { identity = false } = {}) {
  const T = (x) => displayChain(x);
  const fin = (s) => ov.a * s + ov.u;
  const B = P.bright, A = P.dark, tB = T(fin(B)), tA = T(fin(A));
  const L = c * fin(B) + (1 - c) * fin(A);
  const a = identity ? 1 : ov.a;
  const R = a * (c * msH(B) + (1 - c) * msH(A)), G = a * (c * B + (1 - c) * A);
  const r = msRatioJS([R, G, a], 1);
  return {
    linear: (T(L) - tA) / (tB - tA),
    display: (T(Math.max(0, L - (1 - r) * G)) - tA) / (tB - tA),
  };
}

/** The checks, on the page's summary. Exported so the selftest can feed it known-bad summaries. */
export function verdict(S) {
  const out = [];
  const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail });
  const P = Object.fromEntries(S.panels.map((p) => [p.name, p]));
  const arm = (n) => S.arms[n];
  const tolOf = (st) => 2.5 / Math.max(1e-9, st.dBright - st.dDark);
  // names are panels, or blend_<overlay> strips, which are predicted through that overlay's published params
  const expect = (name, c, which) => {
    if (!name.startsWith('blend_')) return predict(P[name], c)[which];
    return predictOverlay(P.blend, S.blendInfo.params[name.slice(6)], c)[which];
  };
  const levelErr = (armName, which, names) => {
    let worst = 0, where = '', n = 0;
    for (const name of names) {
      const st = arm(armName).panels[name];
      for (const c of LEVELS) {
        const lv = st && st.levels[c.toFixed(3)];
        if (!lv || lv.n < 8) continue;
        n++;
        const want = expect(name, c, which);
        const e = Math.abs(lv.mean - want) / tolOf(st);
        if (!(e <= worst)) { worst = e; where = `${name} c ${c}: ${lv.mean.toFixed(3)} against ${want.toFixed(3)}`; }
      }
    }
    return { worst, where, n };
  };

  // --- the instrument
  const levels = Object.keys(S.coverageLevels).map(Number);
  check('the mask resolves on four samples: every partial pixel is a quarter, a half or three quarters',
    levels.length > 0 && levels.every((v) => LEVELS.some((q) => Math.abs(v - q) < 2e-3)),
    `coverage levels ${Object.entries(S.coverageLevels).map(([k, n]) => `${k}:${n}`).join(' ')}`);
  const lin = levelErr('msaa', 'linear', SURFACES);
  check('the shipped linear resolve lands where the composite chain puts coverage-weighted radiance, every panel',
    lin.n >= 15 && lin.worst <= 1, `${lin.n} level means, worst ${lin.worst.toFixed(2)} of the tolerance (${lin.where})`);
  const s39 = arm('msaa').panels.sky039?.levels['0.250'];
  const ex39 = predict(P.sky039, 0.25).linear - 0.25;
  check('THE DEFECT: a pixel a quarter sky at fivepoints\' noon level reads well past a quarter of the step',
    s39 && ex39 > 0.1 && s39.mean - 0.25 >= 0.5 * ex39,
    `f ${s39 ? s39.mean.toFixed(3) : 'n/a'} at c 0.25 (the display ramp puts it at 0.250; the chain predicts ${(0.25 + ex39).toFixed(3)})`);
  const offMid = Math.max(...SURFACES.map((n) => arm('off').panels[n]?.midFrac ?? 1));
  check('with no samples there is no partial pixel to read: off\'s edge pixels are at a plateau',
    offMid <= 0.02, `worst share of edge pixels inside the step's middle, any panel: ${offMid.toFixed(3)}`);

  // --- the fix
  const dsp = levelErr('display', 'display', SURFACES);
  check('the display resolve lands where the module\'s H and H^-1 put it, every panel (the GPU is the derivation)',
    dsp.n >= 15 && dsp.worst <= 1, `${dsp.n} level means, worst ${dsp.worst.toFixed(2)} of the tolerance (${dsp.where})`);
  const better = SURFACES.filter((n) => arm('msaa').panels[n].rms > 0.05).map((n) =>
    [n, arm('msaa').panels[n].rms, arm('display').panels[n].rms]);
  check('and it brings every panel the linear resolve got wrong closer to the ramp',
    better.length >= 4 && better.every(([, a, b]) => b < a),
    better.map(([n, a, b]) => `${n} ${a.toFixed(3)}->${b.toFixed(3)}`).join(', '));
  const dv = S.compare.displayVsMsaa;
  check('a pixel whose samples agree is not touched: every plateau pixel byte-identical to the shipped frame',
    dv.plateauN > 100000 && dv.plateauDiff === 0, `${dv.plateauDiff} of ${dv.plateauN} plateau pixels differ` +
      (dv.plateauDiff ? `, first at [x, y, luma before, after, coverage] ${JSON.stringify((dv.at ?? []).slice(0, 8))}` : ''));
  check('an edge pixel only ever gets DARKER (H is concave, so the display mean is under the linear mean)',
    dv.edgeBrighter === 0 && dv.edgeDarker > 100, `${dv.edgeDarker} darker, ${dv.edgeBrighter} brighter of ${dv.edgeN} edge pixels`);

  // --- the switch
  const ag = S.compare.againVsMsaa, agp = arm('again').programs;
  check('off, on and off again: the frame comes back byte for byte',
    ag.same === S.W * S.H, `${S.W * S.H - ag.same} pixels differ`);
  check('and nothing is left behind: no material carries the define, no program was compiled with it, the composite has none',
    agp.defined === 0 && agp.compiledWithDefine === 0 && !agp.compositeDefine && arm('again').state.attachments === 1,
    `defined ${agp.defined}, compiled with it ${agp.compiledWithDefine}, composite ${agp.compositeDefine}, attachments ${arm('again').state.attachments}`);
  const dc = arm('display').census, dp = arm('display').programs, ds = arm('display').state;
  check('on: every material in the scene is in the census and none is refused',
    dc.refused.length === 0 && dc.materials >= 10 && dc.materials === dp.materials,
    `${dc.materials} materials, ${dp.materials} in the scene, refused ${dc.refused.length}`);
  check('and the census met every route the district has: ShaderMaterials, coverage, additive, normal and multiply blends',
    dc.shader >= 4 && dc.coverage >= 1 && dc.blended.additive >= 1 && dc.blended.normal >= 1 && dc.blended.multiply >= 1,
    `shader ${dc.shader}, coverage ${dc.coverage}, blended ${JSON.stringify(dc.blended)}`);
  check('every compiled program carries the define, declares the second output and writes it; the composite applies it',
    dp.compiledWithDefine === dp.materials && dp.compiledDeclares === dp.materials && dp.compiledWrites === dp.materials &&
      dp.compositeDefine && ds.attachments === 2 && ds.msApplied === true,
    `of ${dp.materials}: define ${dp.compiledWithDefine}, declares ${dp.compiledDeclares}, writes ${dp.compiledWrites}; composite ${dp.compositeDefine}, attachments ${ds.attachments}, applied ${ds.msApplied}`);

  // --- the blends: an overlay attenuates the second output as its own blend attenuates the surface
  const strips = OVERLAYS.map((k) => `blend_${k}`);
  const ov = levelErr('display', 'display', strips);
  check('under an additive glow, a normal overlay at 0.3 and a multiply at 0.5, the display resolve lands where the module\'s attenuated second output puts it',
    ov.n >= 6 && ov.worst <= 1, `${ov.n} level means, worst ${ov.worst.toFixed(2)} of the tolerance (${ov.where})`);
  const nearer = strips.map((n) => [n, arm('msaa').panels[n]?.rms, arm('display').panels[n]?.rms]);
  check('and under every one of them it is nearer the display ramp than the linear resolve (the identity version was not: it took the whole surface\'s difference off a pixel the overlay had mostly replaced)',
    nearer.every(([, a, b]) => Number.isFinite(a) && Number.isFinite(b) && b < a),
    nearer.map(([n, a, b]) => `${n.slice(6)} ${a?.toFixed(3)}->${b?.toFixed(3)}`).join(', '));
  const bp = OVERLAYS.map((k) => [k, S.compare[`blend${k[0].toUpperCase()}${k.slice(1)}`]]);
  check('and under each, a pixel whose samples agree is untouched - the overlay\'s own light included',
    bp.every(([, c]) => c && c.plateauN > 1000 && c.plateauDiff === 0 && c.edgeN > 10),
    bp.map(([k, c]) => `${k} ${c?.plateauDiff} of ${c?.plateauN} plateau pixels moved, ${c?.edgeN} edge pixels`).join('; '));

  // --- the refusal
  const rd = arm('rawDisplay'), rc = S.compare.rawDisplayVsRawLinear;
  // A GLSL ES 1.00 RawShaderMaterial is not DRAWN into a target with two attachments (WebGL 2 refuses the draw):
  // this page's first run lost its raw quad from the frame. So the refusal has to take the second attachment off the
  // target, not just skip the correction, and the frame has to be the linear one byte for byte, the quad in it.
  check('a material the census cannot vouch for, arriving while the resolve is applied, turns the whole of it off: one attachment, the linear frame byte for byte',
    S.rawFrom?.attachments === 2 && S.rawFrom?.msApplied === true &&
      rd.census.refused.length >= 1 && rd.state.msApplied === false && rd.state.attachments === 1 && rc.same === S.W * S.H,
    `from attachments ${S.rawFrom?.attachments} applied ${S.rawFrom?.msApplied}: refused ${rd.census.refused.length} (${rd.census.refused[0] ?? ''}), applied ${rd.state.msApplied}, attachments ${rd.state.attachments}, ${S.W * S.H - rc.same} pixels differ from the linear frame`);

  // --- aa-edges, the instrument the backlog's numbers were first taken with
  if (S.aaEdges) {
    const h = (a, n) => S.aaEdges[a]?.[n]?.hardFrac;
    const rows = ['sky039', 'sky150', 'lamp'].map((n) => [n, h('msaa', n), h('display', n)]);
    check('aa-edges sees it too: hardFrac falls where the linear resolve put a partial pixel in the deadband',
      rows.every(([, a, b]) => Number.isFinite(a) && Number.isFinite(b) && b <= a) && rows.some(([, a, b]) => b < a - 0.05),
      rows.map(([n, a, b]) => `${n} ${a?.toFixed(3)}->${b?.toFixed(3)}`).join(', '));
  }
  return out;
}

// ---------------------------------------------------------------- the page
async function runPage(outDir) {
  const { chromium } = await import('playwright');
  const { launchOptions } = await import('./browser.mjs');
  const { ensureServer, treePort } = await import('./serve.mjs');
  // The tree's own port and root, as its siblings take them: a fixed default would have two trees running this
  // gate at once fight over one server, and a server rooted in the wrong tree renders the wrong commit perfectly.
  const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
  const PORT = Number(process.env.AA_RESOLVE_PORT ?? treePort(ROOT));
  await ensureServer(PORT, 20000, { root: ROOT });
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`); });
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${PORT}/tools/aa-resolve.html`);
  await page.waitForFunction('window.__aaResolve', null, { timeout: Number(process.env.AA_RESOLVE_TIMEOUT ?? 900000) });
  const S = await page.evaluate(() => window.__aaResolve);
  await browser.close();
  if (S.error) { console.error(`PAGE ERROR: ${S.error}`); process.exit(1); }
  // aa-edges per panel per arm, off the frames the page handed back.
  S.aaEdges = {};
  for (const [a, b64] of Object.entries(S.frames)) {
    const img = { width: S.W, height: S.H, channels: 3, data: new Uint8Array(Buffer.from(b64, 'base64')) };
    S.aaEdges[a] = Object.fromEntries(S.panels.map((p) => [p.name, edgeStats(img, { rect: p.rect })]));
    if (outDir) { fs.mkdirSync(outDir, { recursive: true }); writePNG(path.join(outDir, `aa-resolve-${a}.png`), S.W, S.H, img.data); }
  }
  delete S.frames;
  return { S, errors, seconds: (Date.now() - t0) / 1000 };
}

function report(S) {
  const f3 = (v) => (Number.isFinite(v) ? v.toFixed(3) : '  n/a');
  const P = Object.fromEntries(S.panels.map((p) => [p.name, p]));
  console.log('f, the displayed fraction of the step, at bright coverage 0.25 / 0.5 / 0.75 (the ramp is 0.250 / 0.500 / 0.750)');
  console.log(`${'panel'.padEnd(8)} ${'bright'.padStart(7)} ${'B/A'.padStart(5)} |` + ['msaa', 'off', 'fxaa', 'display', 'displayFxaa'].map((a) => a.padStart(20)).join('') + '   predicted linear / display');
  for (const n of SURFACES) {
    const p = P[n];
    const cells = ['msaa', 'off', 'fxaa', 'display', 'displayFxaa'].map((a) => {
      const st = S.arms[a].panels[n];
      return LEVELS.map((c) => f3(st.levels[c.toFixed(3)]?.mean)).join('/').padStart(20);
    }).join('');
    const pr = LEVELS.map((c) => predict(p, c));
    console.log(`${n.padEnd(8)} ${String(p.bright).padStart(7)} ${String(Math.round(p.bright / p.dark)).padStart(5)} |${cells}   ` +
      `${pr.map((x) => x.linear.toFixed(3)).join('/')} ${pr.map((x) => x.display.toFixed(3)).join('/')}`);
  }
  console.log('\nunder the blend panel\'s overlays (final = a surface + u, exposed), f at 0.25 / 0.5 / 0.75');
  for (const k of OVERLAYS) {
    const n = `blend_${k}`, prm = S.blendInfo.params[k];
    const cells = ['msaa', 'display'].map((a) => `${a} ${LEVELS.map((c) => f3(S.arms[a].panels[n]?.levels[c.toFixed(3)]?.mean)).join('/')} rms ${f3(S.arms[a].panels[n]?.rms)}`);
    const pr = LEVELS.map((c) => predictOverlay(P.blend, prm, c)), p1 = LEVELS.map((c) => predictOverlay(P.blend, prm, c, { identity: true }));
    console.log(`${k.padEnd(8)} a ${prm.a} u ${prm.u}  ${cells.join('   ')}   predicted ${pr.map((x) => x.display.toFixed(3)).join('/')} (the identity version ${p1.map((x) => x.display.toFixed(3)).join('/')})`);
  }
  console.log('\nrms(f - c) over each panel\'s edge pixels, and aa-edges\' hardFrac in the panel');
  for (const n of SURFACES) {
    console.log(`${n.padEnd(8)} ` + ['msaa', 'off', 'fxaa', 'display', 'displayFxaa'].map((a) =>
      `${a} ${f3(S.arms[a].panels[n].rms)} hard ${f3(S.aaEdges?.[a]?.[n]?.hardFrac)}`).join('  '));
  }
}

// ---------------------------------------------------------------- selftest
function goodSummary() {
  // A summary the way a correct build reads, from the module's own predictions: what verdict() must pass.
  const panels = [
    ...[0.05, 0.2, 0.39, 1.5].map((L, i) => ({ name: SKY[i], bright: L, dark: L / 26, subjectIsBright: false, rect: [0, 0, 10, 10] })),
    { name: 'lit', bright: 0.39, dark: 0.39 / 4, subjectIsBright: false, rect: [0, 0, 10, 10] },
    { name: 'lamp', bright: 40, dark: 0.002, subjectIsBright: true, rect: [0, 0, 10, 10] },
    { name: 'blend', bright: 0.39, dark: 0.39 / 26, subjectIsBright: false, rect: [0, 0, 10, 10] },
    { name: 'leaf', bright: 0.39, dark: 0.39 / 26, subjectIsBright: false, rect: [0, 0, 10, 10] },
  ];
  const statFor = (p, which) => {
    const levels = {}; let se = 0;
    for (const c of LEVELS) {
      const f = which === 'off' ? (c > 0.5 ? 1 : 0) : which === 'ramp' ? c : predict(p, c)[which];
      levels[c.toFixed(3)] = { n: 50, mean: f }; se += (f - c) ** 2;
    }
    return { dBright: 200, dDark: 20, edgePx: 150, rms: Math.sqrt(se / 3), bias: 0, midFrac: which === 'off' ? 0 : 0.8, levels };
  };
  const blendP = panels.find((p) => p.name === 'blend');
  const params = { add: { a: 1, u: 0.1 }, normal: { a: 0.7, u: 0.18 }, multiply: { a: 0.5, u: 0 } };
  const stripFor = (k, which) => {
    const levels = {}; let se = 0;
    for (const c of LEVELS) {
      const f = which === 'off' ? (c > 0.5 ? 1 : 0) : predictOverlay(blendP, params[k], c)[which];
      levels[c.toFixed(3)] = { n: 30, mean: f }; se += (f - c) ** 2;
    }
    return { dBright: 180, dDark: 40, edgePx: 90, rms: Math.sqrt(se / 3), bias: 0, midFrac: 0.8, levels };
  };
  const mkArm = (aa, resolve, which, extra = {}) => ({
    aa, resolve,
    state: { attachments: resolve === 'display' ? 2 : 1, msApplied: resolve === 'display' },
    census: resolve === 'display'
      ? { materials: 20, shader: 4, coverage: 1, blended: { normal: 1, additive: 1, subtractive: 0, multiply: 1 }, refused: [] }
      : { materials: 0, refused: [] },
    programs: resolve === 'display'
      ? { materials: 20, defined: 20, compiledWithDefine: 20, compiledWrites: 20, compiledDeclares: 20, compositeDefine: true }
      : { materials: 20, defined: 0, compiledWithDefine: 0, compiledWrites: 0, compiledDeclares: 0, compositeDefine: false },
    panels: {
      ...Object.fromEntries(panels.filter((p) => p.name !== 'blend').map((p) => [p.name, statFor(p, which)])),
      ...Object.fromEntries(OVERLAYS.map((k) => [`blend_${k}`, stripFor(k, which)])),
    },
    ...extra,
  });
  const W = 800, H = 450, N = W * H;
  const S = {
    W, H, panels, coverageLevels: { '0.2500': 900, '0.5000': 900, '0.7500': 900 },
    blendInfo: { params }, rawFrom: { attachments: 2, msApplied: true },
    arms: {
      msaa: mkArm('msaa', 'linear', 'linear'), off: mkArm('off', 'linear', 'off'), fxaa: mkArm('msaa+fxaa', 'linear', 'linear'),
      display: mkArm('msaa', 'display', 'display'), displayFxaa: mkArm('msaa+fxaa', 'display', 'display'),
      again: mkArm('msaa', 'linear', 'linear'), rawLinear: mkArm('msaa', 'linear', 'linear'),
      rawDisplay: { ...mkArm('msaa', 'display', 'linear'), state: { attachments: 1, msApplied: false },
        census: { materials: 21, shader: 4, coverage: 1, blended: {}, refused: ['RawShaderMaterial: a RawShaderMaterial gets no prefix'] } },
    },
    compare: {
      displayVsMsaa: { plateauN: N - 3000, plateauDiff: 0, edgeN: 3000, edgeDarker: 2400, edgeBrighter: 0, same: N - 2400 },
      againVsMsaa: { same: N }, rawDisplayVsRawLinear: { same: N },
      blendAdd: { edgeN: 60, edgeDarker: 50, plateauDiff: 0, plateauN: 4000 },
      blendNormal: { edgeN: 60, edgeDarker: 50, plateauDiff: 0, plateauN: 4000 },
      blendMultiply: { edgeN: 60, edgeDarker: 50, plateauDiff: 0, plateauN: 4000 },
    },
    aaEdges: {
      msaa: { sky039: { hardFrac: 0.45 }, sky150: { hardFrac: 0.6 }, lamp: { hardFrac: 0.7 } },
      display: { sky039: { hardFrac: 0.3 }, sky150: { hardFrac: 0.35 }, lamp: { hardFrac: 0.4 } },
    },
  };
  return S;
}

function selftest() {
  let bad = 0, n = 0;
  const check = (ok, msg) => { n++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${msg}`); if (!ok) bad++; };
  console.log('the derivation, offline');
  const k = deriveMsKnee();
  check(k.x0 === MS_KNEE.x0 && k.t0 === MS_KNEE.t0 && k.s === MS_KNEE.s,
    `the knee re-derives to the exported one: x0 ${k.x0}, T(x0) ${k.t0}, x0 T'(x0) ${k.s}`);
  const g = (x) => x * (displayT(x * 1.001) - displayT(x * 0.999)) / (0.002 * x);
  check(g(MS_KNEE.x0) > g(MS_KNEE.x0 * 1.05) && g(MS_KNEE.x0) > g(MS_KNEE.x0 / 1.05),
    `and it is the maximum of x T'(x): ${g(MS_KNEE.x0).toFixed(5)} against ${g(MS_KNEE.x0 * 1.05).toFixed(5)} / ${g(MS_KNEE.x0 / 1.05).toFixed(5)} either side`);
  check(MS_KNEE.x0 < ROLLOFF_KNEE, `the knee is under the composite's rolloff knee (${MS_KNEE.x0} < ${ROLLOFF_KNEE}), so H's lower half IS the chain`);
  const e = 1e-7, x0 = MS_KNEE.x0;
  const join = Math.abs(msH(x0 * (1 + e)) - msH(x0 * (1 - e))) / (2 * e * x0);
  const left = (displayT(x0) - displayT(x0 * (1 - 1e-4))) / (1e-4 * x0), right = (msH(x0 * (1 + 1e-4)) - msH(x0)) / (1e-4 * x0);
  check(Math.abs(msH(x0) - displayT(x0)) < 1e-6 && Math.abs(left - right) / left < 1e-3,
    `H is continuous and C1 at the join: value ${msH(x0).toFixed(6)} / ${displayT(x0).toFixed(6)}, slope ${left.toFixed(4)} / ${right.toFixed(4)} (${join.toFixed(4)})`);
  let mono = true, worstRt = 0;
  for (let l = -6; l <= 4.8; l += 0.001) {
    const x = 10 ** l, y = 10 ** (l + 0.001);
    if (!(msH(y) > msH(x))) mono = false;
    worstRt = Math.max(worstRt, Math.abs(msHinv(msH(x)) / x - 1));
  }
  check(mono && worstRt < 1e-9, `H is strictly increasing and H^-1 inverts it exactly in double precision (worst ${worstRt.toExponential(2)})`);
  const sn = deriveMsSnap();
  check(sn.snap === MS_SNAP.snap && sn.snap > sn.worstH && sn.floor === MS_SNAP.floor,
    `the snap re-derives (${sn.snap}) and exceeds the worst half-float round trip (${(100 * sn.worstH).toFixed(3)}% at ${sn.worstAt.toFixed(0)} exposed)`);
  // KNOWN-BAD for the snap: a snap of zero would correct a pixel whose samples agree.
  let rounds = 0;
  for (let l = Math.log10(MS_SNAP.floor); l < 4; l += 0.01) { const x = 10 ** l; if (msHinv(toHalf(msH(x))) / x < 1 - 1e-12) rounds++; }
  check(rounds > 50, `KNOWN-BAD: without it, ${rounds} of ~${Math.round((4 - Math.log10(MS_SNAP.floor)) / 0.01)} uniform exposed values would read as an edge and be scaled`);
  check(Math.abs(displayChain(MS_SNAP.floor) * 255 - 0.5) < 0.01, `the floor is where the display reads half a level: ${(displayChain(MS_SNAP.floor) * 255).toFixed(4)}`);
  // The overlay snap is a first-order BOUND. A sampled sweep of what it bounds - a uniform pixel under up to
  // MS_OVERLAY_STACK attenuating blends, each rounding R, G and B to half, the attenuation itself either kept or
  // rounded - must read under it everywhere, and the opaque snap alone must not be enough (or the second is idle).
  check(sn.overlay === MS_SNAP.overlay && Math.abs(sn.gain - msH(65504) / MS_KNEE.s) < 1e-3 * sn.gain,
    `the overlay bound re-derives (${sn.overlay}); H/(x H') peaks at the top of the range at H/s = ${sn.gain.toFixed(3)}`);
  const qs = [0.002, 0.03, 0.2, 0.5, 0.68, 0.7, 0.9, 0.97, 0.999];
  let sw = 0, swAt = null;
  const half = (v) => toHalf(v);
  for (let l = Math.log10(MS_SNAP.floor); l <= Math.log10(65504); l += 0.02) {
    const x = 10 ** l, s0 = [half(msH(x)), half(x), 1];
    const walk = (s, d) => {
      for (const q0 of qs) for (const q of [q0, half(q0)]) {
        const t = s.map((v) => half(v * q)), l = t[1] / t[2];
        // the pixels the composite decodes at all: every channel a normal half, the luma between floor and ceiling
        if (t.every((v) => v >= HALF_NORMAL) && l >= MS_SNAP.floor && l < 60000) {
          const e = Math.abs(1 - msHinv(t[0] / t[2]) / l);
          if (e > sw) { sw = e; swAt = { x: +x.toPrecision(4), depth: d, q }; }
        }
        if (d < MS_OVERLAY_STACK) walk(t, d + 1);
      }
    };
    walk(s0, 1);
  }
  check(sw < MS_SNAP.overlay && sw > MS_SNAP.snap,
    `a sampled sweep of uniform pixels under 1-${MS_OVERLAY_STACK} attenuating blends reads at most ${(100 * sw).toFixed(3)}% (at ${JSON.stringify(swAt)}): under the overlay bound ${(100 * MS_SNAP.overlay).toFixed(3)}%, and past the opaque snap ${(100 * MS_SNAP.snap).toFixed(3)}%, so that one alone would scale such a pixel by its rounding`);
  check(msRatioJS([half(0.7 * half(msH(0.39))), half(0.7 * half(0.39)), half(0.7)], 1) === 1 &&
    msRatioJS([0.7 * 0.5 * (msH(0.39) + msH(0.015)), 0.7 * 0.5 * (0.39 + 0.015), 0.7], 1) < 0.6 &&
    msRatioJS([1e-6, 1e-6, 1e-6], 1) === 1 && msRatioJS([NaN, 0.39, 1], 1) === 1,
    'msRatioJS: a uniform surface under an overlay reads 1, a mixed one its ratio, an attenuated-away or NaN one is left alone');
  // The GLSL carries the JS's numbers.
  const lits = [MS_KNEE.x0, MS_KNEE.t0, MS_KNEE.s].map((v) => v.toPrecision(9));
  check(lits.every((v) => MS_PARS_GLSL.includes(v) && MS_COMPOSITE_GLSL.includes(v)) &&
    MS_PARS_GLSL.includes(String(ENCODE_POW)) && MS_PARS_GLSL.includes(String(ACES_FIT.a)) &&
    MS_COMPOSITE_GLSL.includes(`float snap = m.z == 1.0 ? ${MS_SNAP.snap.toPrecision(9)} : ${MS_SNAP.overlay.toPrecision(9)};`) &&
    MS_COMPOSITE_GLSL.includes('float h = m.x / m.z, l = m.y / m.z;'),
    'the write and the composite carry the same knee, the same encode and ACES, both snaps, and decode the surface as (R/B, G/B)');
  check(MS_DEFINES.slice(1).every((d) => MS_PARS_GLSL.includes(`defined( ${d} )`)) &&
    MS_PARS_GLSL.includes((1 - MS_ATTEN_EPS).toPrecision(9)) && MS_PARS_GLSL.includes(MS_ATTEN_EPS.toPrecision(9)),
    `the write has a branch for each blend the census defines (${MS_DEFINES.slice(1).join(', ')}) and writes an attenuation within 2^-11 of none as none`);
  // The chunk patch, on a COPY of the table, without a GL context.
  const copy = { ...THREE_NS.ShaderChunk };
  const origPars = copy.colorspace_pars_fragment, origOut = copy.colorspace_fragment;
  // The module patched the live table at import; the originals are what is left once its two blocks are cut.
  const cut = (s, add) => s.replace(add, '');
  const p1 = { colorspace_pars_fragment: cut(origPars, MS_PARS_GLSL), colorspace_fragment: cut(origOut, MS_WRITE_GLSL) };
  // Survive the wrong shape and NAME it: a seam moved to another chunk leaves the copy half patched, and the
  // second call throws - which, uncaught, killed this selftest before any FAIL line (ms-chunk-seam's first run).
  let once = null, twice = null, patchErr = '';
  try { once = patchMsResolveChunks(p1); twice = patchMsResolveChunks(p1); } catch (e) { patchErr = e.message; }
  check(once === true && twice === false && p1.colorspace_fragment.endsWith(MS_WRITE_GLSL) && p1.colorspace_pars_fragment.endsWith(MS_PARS_GLSL),
    `the patch puts the declaration on colorspace_pars_fragment and the write at the end of colorspace_fragment, once, and then reports it is already there${patchErr ? ` - it THREW: ${patchErr}` : ''}`);
  check(THREE_NS.ShaderChunk.colorspace_fragment.endsWith(MS_WRITE_GLSL) && THREE_NS.ShaderChunk.colorspace_pars_fragment.endsWith(MS_PARS_GLSL),
    'and the module did exactly that to the LIVE table at import: the write sits on the chunk every colour shader includes, a ShaderMaterial sky\'s too');
  const strip = (s) => s.replace(/#ifdef HDR_MS_LUMA[\s\S]*?#endif\s*$/m, '');
  const inert = (s) => s.split('\n').filter((l) => !/^\s*$/.test(l) && !l.includes('/* #150'));
  check(JSON.stringify(inert(strip(p1.colorspace_fragment))) === JSON.stringify(inert(cut(origOut, MS_WRITE_GLSL))),
    'without the define the write chunk is the original: every added line sits inside #ifdef HDR_MS_LUMA');
  check(/^\s*#ifdef HDR_MS_LUMA[\s\S]*#endif\s*$/.test(MS_PARS_GLSL.split('\n').filter((l) => !l.includes('/* #150')).join('\n')),
    'and so does every line the declaration chunk adds');
  let threw = false;
  try { patchMsResolveChunks({ colorspace_pars_fragment: 'x', colorspace_fragment: 'no colour here' }); } catch { threw = true; }
  check(threw, 'a chunk table whose colorspace_fragment no longer writes gl_FragColor throws instead of patching nothing');
  check(writesMsLuma('void main() { gl_FragColor = vec4(1.0);\n#include <colorspace_fragment>\n}') && !writesMsLuma('void main() { gl_FragColor = vec4(1.0); }'),
    'the census tells a shader that reaches the write from one that does not');

  console.log('\nthe verdict, on a summary built from the module\'s own predictions and on known-bads');
  const good = goodSummary();
  const v0 = verdict(good);
  const failing = v0.filter((c) => !c.ok);
  check(failing.length === 0, `a correct build passes all ${v0.length} checks${failing.length ? `: FAILS ${failing.map((c) => c.name).join(' | ')}` : ''}`);
  const kb = (name, mutate, expect) => {
    const S = JSON.parse(JSON.stringify(good));
    mutate(S);
    const r = verdict(S).filter((c) => !c.ok).map((c) => c.name);
    check(r.some((n) => n.includes(expect)), `KNOWN-BAD ${name}: caught by "${expect}"${r.length ? '' : ' (NOTHING failed)'}`);
  };
  kb('the fix is inert (the display arm is the linear arm)', (S) => { S.arms.display.panels = JSON.parse(JSON.stringify(S.arms.msaa.panels)); },
    'the display resolve lands where');
  kb('a plateau pixel moved', (S) => { S.compare.displayVsMsaa.plateauDiff = 7; }, 'a pixel whose samples agree');
  kb('an edge got brighter', (S) => { S.compare.displayVsMsaa.edgeBrighter = 3; }, 'only ever gets DARKER');
  kb('the switch left a define behind', (S) => { S.arms.again.programs.defined = 4; }, 'nothing is left behind');
  kb('the frame did not come back', (S) => { S.compare.againVsMsaa.same -= 12; }, 'off, on and off again');
  kb('the census refused a district material', (S) => { S.arms.display.census.refused = ['x']; }, 'none is refused');
  kb('a program compiled without the write', (S) => { S.arms.display.programs.compiledWrites = 19; }, 'every compiled program');
  for (const k of ['normal', 'multiply']) {
    kb(`the ${k} overlay writes the blend's identity (the first version)`, (S) => {
      for (const c of LEVELS) S.arms.display.panels[`blend_${k}`].levels[c.toFixed(3)].mean = predictOverlay(S.panels.find((p) => p.name === 'blend'), S.blendInfo.params[k], c, { identity: true }).display;
      const st = S.arms.display.panels[`blend_${k}`];
      st.rms = Math.sqrt(LEVELS.reduce((a, c) => a + (st.levels[c.toFixed(3)].mean - c) ** 2, 0) / 3);
    }, 'nearer the display ramp');
  }
  kb('an overlay\'s plateau moved (the attenuation not divided out)', (S) => { S.compare.blendNormal.plateauDiff = 40; }, 'a pixel whose samples agree is untouched');
  kb('the refusal was only ever tested from a standing start', (S) => { S.rawFrom = { attachments: 1, msApplied: false }; }, 'cannot vouch for');
  kb('a raw material was not refused', (S) => { S.arms.rawDisplay.state.msApplied = true; }, 'cannot vouch for');
  kb('a refusal left the second attachment on (the raw draw is lost)', (S) => { S.arms.rawDisplay.state.attachments = 2; }, 'cannot vouch for');
  kb('the instrument is blind (the linear arm reads the ramp)', (S) => {
    for (const st of Object.values(S.arms.msaa.panels)) for (const c of LEVELS) st.levels[c.toFixed(3)].mean = c;
  }, 'THE DEFECT');
  kb('the mask is not four samples', (S) => { S.coverageLevels = { '0.1250': 300, '0.5000': 900 }; }, 'four samples');
  kb('off has partial pixels', (S) => { S.arms.off.panels.sky039.midFrac = 0.4; }, 'no partial pixel');
  console.log(bad ? `\nAA RESOLVE SELFTEST: FAIL — ${bad} of ${n} checks` : `\nAA RESOLVE SELFTEST: PASS — ${n} checks, 0 failed`);
  return bad;
}

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('aa-resolve.mjs');
if (IS_MAIN) {
  const args = process.argv.slice(2);
  if (args.includes('--selftest')) process.exit(selftest() ? 1 : 0);
  const oi = args.indexOf('--out');
  const { S, errors, seconds } = await runPage(oi >= 0 ? args[oi + 1] : null);
  report(S);
  console.log('');
  const checks = verdict(S);
  for (const c of checks) console.log(`  ${c.ok ? 'ok  ' : 'FAIL'}  ${c.name}${c.detail ? `  —  ${c.detail}` : ''}`);
  if (errors.length) { console.log(`\n${errors.length} page error(s):`); for (const e of errors.slice(0, 8)) console.log(`  ${e}`); }
  const failed = checks.filter((c) => !c.ok).length + (errors.length ? 1 : 0);
  console.log(failed ? `\nAA RESOLVE: FAIL — ${failed} of ${checks.length + 1} in ${seconds.toFixed(1)} s`
    : `\nAA RESOLVE: PASS — ${checks.length} checks and no page error, in ${seconds.toFixed(1)} s`);
  process.exit(failed ? 1 : 0);
}
