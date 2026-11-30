// #120: NO NaN, NO INFINITY AND NO NEGATIVE RADIANCE IN THE SCENE TARGET, ON THE TWO CARS THAT HAD THEM.
//
//   node tools/hdr-finite.mjs              the gate: tools/hdr-finite.html at the four presets (HDRF_PORT, else
//                                          the tree's own port)
//   node tools/hdr-finite.mjs --selftest   the verdict on doctored reports; no browser
//
// #150's blind reviewer found one pure-yellow pixel on fivepoints' white parked car at (1102, 611), in all eight
// frames. The resolved scene target holds (35968, 36000, -29552) there at noon: finite, and NEGATIVE in blue, which
// sanitize() makes 0. A census of the whole target (tools/hdr-census.mjs) then found it was not alone: 148 non-finite
// pixels at fivepoints' noon and 128 at the corridor's, all on parked cars. Two defects, two fixes, one page:
//
//   THE POLE      a shell's 2.9 mm sliver at the foot of the flank, shaded by MSAA at a pixel centre it does not
//                 cover, extrapolates `vColor` to several times the paint; on the paint slot's metalness 0.60 that
//                 is an F0 over one, and three's multiscattering divides by `1 - Ems * Favg` past its pole.
//                 src/carbody.js ALBEDO_RANGE_GLSL clamps the albedo to [0, 1]: the identity for every fragment its
//                 triangle covers, and with it the denominator stays at or above 1 - 0.55 = 0.45.
//   THE OVERFLOW  a sunlit edge's specular passes half float's 65,504 at noon, and on this rasteriser the overflow
//                 arrives as NaN: a run of it down the corridor wagon's A-pillar, there with the multisampling off.
//                 src/post.js CEILING_GLSL bounds every built-in material's output at SCENE_CEILING, the 60,000
//                 every pass downstream already pins to and src/sky.js clamps its own radiance at.
//
// The page renders both cars through the module's own pool, material and fill rule, at their hero cameras, at the
// four presets and nine sub-pixel phases, and the verdict asserts:
//
//   positive control  the REPLICA (both fixes taken back out of the compiled shader) draws each subject's hero
//                     pixel with a negative or non-finite channel at the hour it does so on this page
//   the gate          the SHIPPED material leaves no NaN, no infinity and no negative channel, any hour or phase
//   the comparison    with no samples (AA off), where nothing is extrapolated, every channel the replica holds
//                     finite and under the ceiling is bit-identical in the shipped arm, every other one reads
//                     exactly the ceiling, and the alpha tags are untouched; and that is not vacuous
//   the seams         the clamp is in the shipped car shader once, the ceiling in opaque_fragment once, and the
//                     ceiling is the sky's own number
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const IS_MAIN = !!process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const SELFTEST = IS_MAIN && process.argv.includes('--selftest');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// THE SUBJECTS: the two parked cars the live census found carrying non-finite and negative channels, one per hero
// framing, each as src/streetfurniture.js planned its kerbside space (x, z, yaw, hue, shell) - read off the dressed
// district by the same refill the page runs, round each hero camera - with a window of the 1600x900 hero frame round
// it and the hero pixel the live census named. `colour` is the instance colour the module painted the car (the page
// must reproduce it, or it is not the car), and `camera` the hero camera the page recomputes off data/district.json.
//   fivepoints  #120's located pixel (1102, 611) on a white coupe, 21.3 m out: (35968, 36000, -29552) at noon
//   corridor    the A-pillar of the near grey wagon, 7.9 m out: a NaN streak along its edge, (372, 668) on it
export const SUBJECTS = [
  { name: 'fivepoints', framing: { back: 26, side: 7, height: 3.0, fov: 48, tgtY: 12, fwd: 200 },
    slot: [52.825097519447745, -150.5075305942076, -0.02563621342940019, 0.171, 0],
    win: [1054, 579, 96, 64], px: [1102, 611],
    camera: [31.45068398495447, 3, -156.81745997870794], colour: [0.8062, 0.8101, 0.8137] },
  { name: 'corridor', framing: { back: -55, side: 0, height: 2.4, fov: 55, tgtY: 16, fwd: 260 },
    slot: [119.9007775590116, -168.11825032584187, -1.55324025625912, 0.193, 2],
    win: [324, 648, 96, 64], px: [372, 668],
    camera: [112.44999973753457, 2.4, -163.82537319262772], colour: [0.2244, 0.2293, 0.2339] },
];
// The hours at which the REPLICA (the build before #120) draws a negative or non-finite channel at each subject's
// hero pixel on this page; it must keep doing so, or the page has stopped exercising what it guards. Measured
// here, and not copied from the live frame: the live fivepoints pixel went negative at noon, where the page's
// coupe stands in direct sun with no buildings round it and stays positive; the page reaches the same pole at
// golden, (385.5, 230.5, -70).
export const REPLICA_BAD = { fivepoints: ['golden'], corridor: ['noon'] };

/** Every check a report has to pass; the count depends on SUBJECTS alone, never on the report. */
export function verdict(rep) {
  const checks = [];
  const check = (name, ok, detail = '') => checks.push({ name, ok: !!ok, detail });
  const err = !rep || rep.error;
  const runs = err ? [] : rep.runs.filter((r) => r.arm);
  check('the page built every subject through the module', !err && rep.subjects?.length === SUBJECTS.length
    && rep.subjects.every((s) => s.filled === 1 && s.count >= 1),
  err ? String(rep?.error ?? 'no report').split('\n')[0] : JSON.stringify(rep.subjects.map((s) => [s.name, s.mesh, s.filled])));
  for (const sj of SUBJECTS) {
    const got = err ? null : rep.subjects?.find((s) => s.name === sj.name);
    const cam = got?.camera?.pos;
    check(`${sj.name}: the camera is the hero camera`, !!cam && cam.every((v, i) => Math.abs(v - sj.camera[i]) < 1e-3),
      cam ? cam.map((v) => v.toFixed(4)).join(', ') : 'none');
    check(`${sj.name}: the module painted the car the colour the live page did`, !!got?.colour && got.colour.every((v, i) => Math.abs(v - sj.colour[i]) < 1e-4),
      got?.colour ? got.colour.map((v) => v.toFixed(4)).join(', ') : 'none');
    const heroes = runs.filter((r) => r.subject === sj.name && r.arm === 'replica' && r.aa === 'msaa' && r.px && REPLICA_BAD[sj.name].includes(r.tod));
    const isBad = (v) => typeof v === 'string' || v < 0;
    check(`${sj.name}: POSITIVE CONTROL: the replica draws the hero pixel with a negative or non-finite channel at ${REPLICA_BAD[sj.name].join(', ')}`,
      heroes.length === REPLICA_BAD[sj.name].length && heroes.every((r) => r.px.some(isBad)),
      heroes.map((r) => `${r.tod} ${JSON.stringify(r.px)}`).join('; ') || 'no such run');
  }
  const ms = runs.filter((r) => r.aa === 'msaa');
  check('the msaa runs are multisampled (4), or nothing in them is extrapolated', ms.length > 0 && ms.every((r) => r.samples === 4),
    `${ms.length} runs, samples ${[...new Set(ms.map((r) => r.samples))].join('/')}`);
  check('the shipped car shader carries ALBEDO_RANGE_GLSL exactly once', !err && rep.seam?.shipped === 1, `${rep?.seam?.shipped}`);
  check('the replica carried it once, and opaque_fragment carried CEILING_GLSL once, before the page took them out',
    !err && rep.seam?.replica === 1 && rep.seam?.ceilingInChunk === 1 && rep.seam?.opaqueInclude === 1,
    `albedo ${rep?.seam?.replica}, ceiling in the chunk ${rep?.seam?.ceilingInChunk}, include ${rep?.seam?.opaqueInclude}`);
  check('the ceiling is ONE number: src/post.js SCENE_CEILING is the sky\'s own maxRadiance', !err && rep.ceiling === 60000 && rep.skyCeiling === rep.ceiling,
    `${rep?.ceiling} / ${rep?.skyCeiling}`);
  const bad = (r) => r.census.pixNonFinite + r.census.pixNegative;
  const sh = runs.filter((r) => r.arm === 'shipped');
  const shNF = sh.reduce((s, r) => s + r.census.pixNonFinite, 0), shNeg = sh.reduce((s, r) => s + r.census.pixNegative, 0);
  const worst = sh.filter((r) => bad(r) > 0).slice(0, 4).map((r) => `${r.subject}/${r.tod}/${r.aa}/${r.phase.map((v) => v.toFixed(2))} nf ${r.census.pixNonFinite} neg ${r.census.pixNegative} min ${r.census.finiteMin}`);
  check('the shipped material leaves no NaN or infinite channel, any subject, hour or phase', sh.length > 0 && shNF === 0,
    `${sh.length} renders, ${shNF} px${worst.length ? `: ${worst.join('; ')}` : ''}`);
  check('and no negative channel', sh.length > 0 && shNeg === 0, `${shNeg} px`);
  const cmps = err ? [] : rep.runs.filter((r) => r.compare && r.aa === 'off');
  const want = SUBJECTS.length * (rep?.tods?.length ?? 0);
  const off = cmps.filter((r) => r.compare.goodDiffer || r.compare.badElse || r.compare.alphaDiffer);
  check('with no samples the fixes move only what the replica could not hold: every channel it held finite and under the ceiling unchanged, every other one at exactly the ceiling, the tags untouched',
    want > 0 && cmps.length === want && off.length === 0,
    `${cmps.length} of ${want}` + (off.length ? `: ${off.map((r) => `${r.subject}/${r.tod} ${JSON.stringify(r.compare)}`).join('; ')}`
      : `, ${cmps.reduce((s, r) => s + r.compare.badAtCeiling, 0)} channels moved to the ceiling`));
  const ceilMoved = cmps.filter((r) => r.subject === 'corridor' && REPLICA_BAD.corridor.includes(r.tod)).reduce((s, r) => s + r.compare.badAtCeiling, 0);
  check('and that comparison is not vacuous: the corridor wagon\'s overflow, with no samples, lands on the ceiling', ceilMoved > 0, `${ceilMoved} channels`);
  return checks;
}

async function runPage() {
  const { chromium } = await import('playwright');
  const { launchOptions } = await import('./browser.mjs');
  const { ensureServer, treePort } = await import('./serve.mjs');
  const PORT = Number(process.env.HDRF_PORT ?? treePort(ROOT));
  await ensureServer(PORT, 20000, { root: ROOT });
  const browser = await chromium.launch(launchOptions());
  try {
    const page = await browser.newPage({ viewport: { width: 200, height: 120 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const qs = new URLSearchParams({ subjects: JSON.stringify(SUBJECTS), tod: process.env.HDRF_TOD ?? 'noon,golden,dusk,night' });
    await page.goto(`http://127.0.0.1:${PORT}/tools/hdr-finite.html?${qs}`);
    await page.waitForFunction('window.__hdrFinite', null, { timeout: Number(process.env.HDRF_TIMEOUT ?? 900000) });
    const rep = await page.evaluate(() => window.__hdrFinite);
    if (errors.length && !rep.error) rep.error = `page errors: ${errors.join(' | ')}`;
    return rep;
  } finally { await browser.close(); }
}

function print(checks) {
  for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.name}${c.detail ? `  ${c.detail}` : ''}`);
  return checks.filter((c) => !c.ok).length;
}

if (IS_MAIN && !SELFTEST) {
  const t0 = Date.now();
  const rep = await runPage();
  if (!rep.error) {
    for (const r of rep.runs.filter((x) => x.arm && x.px)) {
      console.log(`  ${r.subject.padEnd(10)} ${r.tod.padEnd(6)} ${r.aa.padEnd(4)} ${r.arm.padEnd(7)} hero pixel ${JSON.stringify(r.px)}  window: non-finite ${r.census.pixNonFinite} px, negative ${r.census.pixNegative} px`);
    }
    console.log(`  light ${JSON.stringify(rep.light)}  ${rep.ms.total} ms in the page`);
  }
  const checks = verdict(rep);
  const failed = print(checks);
  console.log(`\nHDR FINITE: ${failed ? 'FAIL' : 'PASS'} — ${checks.length} checks, ${failed} failed, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(failed ? 1 : 0);
}

if (SELFTEST) {
  // A report shaped like the page's, good in every respect, then one defect planted at a time.
  const census = (nf = 0, neg = 0) => ({ pixNonFinite: nf, pixNegative: neg, nan: nf, posInf: 0, negInf: 0, neg, finiteMin: neg ? -29552 : 0 });
  const TODS = ['noon', 'golden', 'dusk', 'night'];
  const good = () => {
    const runs = [];
    for (const sj of SUBJECTS) {
      for (const tod of TODS) {
        const hot = REPLICA_BAD[sj.name].includes(tod);
        for (const phase of [[0, 0], [1 / 3, 0]]) {
          const hero = phase[0] === 0;
          runs.push({ subject: sj.name, tod, aa: 'msaa', phase, arm: 'shipped', samples: 4, census: census(), ...(hero ? { px: [4300, 4332, 4276] } : {}) });
          runs.push({ subject: sj.name, tod, aa: 'msaa', phase, arm: 'replica', samples: 4, census: census(hot ? 148 : 0, hot ? 3 : 0),
            ...(hero ? { px: hot ? [35968, 36000, -29552] : [4300, 4332, 4276] } : {}) });
        }
        runs.push({ subject: sj.name, tod, aa: 'off', phase: [0, 0], arm: 'shipped', samples: 0, census: census(), px: [4300, 4332, 4276] });
        runs.push({ subject: sj.name, tod, aa: 'off', phase: [0, 0], arm: 'replica', samples: 0, census: census(), px: [4300, 4332, 4276] });
        runs.push({ subject: sj.name, tod, aa: 'off', compare: { goodSame: 18000, goodDiffer: 0, badAtCeiling: sj.name === 'corridor' && hot ? 290 : 0, badElse: 0, alphaDiffer: 0, of: 6144 } });
      }
    }
    return { tods: TODS, subjects: SUBJECTS.map((sj) => ({ name: sj.name, filled: 1, count: 1, camera: { pos: sj.camera.slice() }, colour: sj.colour.slice() })),
      seam: { shipped: 1, replica: 1, ceilingInChunk: 1, opaqueInclude: 1 }, ceiling: 60000, skyCeiling: 60000, runs };
  };
  const results = [];
  const expect = (name, rep, shouldPass) => {
    const v = verdict(rep);
    const passed = v.every((c) => c.ok);
    results.push({ name, ok: passed === shouldPass, detail: passed ? 'passed' : `failed: ${v.filter((c) => !c.ok).map((c) => c.name).join(' / ')}` });
  };
  const S0 = SUBJECTS[0].name, S1 = SUBJECTS[1].name;
  expect('a good report passes', good(), true);
  { const r = good(); r.error = 'boom'; expect('KNOWN-BAD: a page that threw fails', r, false); }
  { const r = good(); r.runs.find((x) => x.arm === 'shipped' && x.tod === 'golden').census = census(2, 0); expect('KNOWN-BAD: a NaN in the shipped arm fails', r, false); }
  { const r = good(); r.runs.find((x) => x.arm === 'shipped' && x.tod === 'night' && x.subject === S1).census = census(0, 1); expect('KNOWN-BAD: a negative channel in the shipped arm fails, on either subject', r, false); }
  { const r = good(); r.runs.find((x) => x.arm === 'shipped' && x.aa === 'off').census = census(0, 1); expect('KNOWN-BAD: and in the shipped arm with no samples', r, false); }
  { const r = good(); for (const x of r.runs.filter((y) => y.arm === 'replica')) { x.census = census(); if (x.px) x.px = [4300, 4332, 4276]; }
    expect('KNOWN-BAD: a replica that never reaches the pole fails the positive control', r, false); }
  { const r = good(); for (const x of r.runs.filter((y) => y.arm === 'replica' && y.subject === S1 && y.px)) x.px = [4300, 4332, 4276];
    expect('KNOWN-BAD: one subject\'s replica clean at its hero pixel fails, whatever the other shows', r, false); }
  { const r = good(); r.runs.find((x) => x.compare && x.tod === 'dusk').compare.goodDiffer = 3; expect('KNOWN-BAD: a fix that moves a channel the replica held fine fails', r, false); }
  { const r = good(); r.runs.find((x) => x.compare && x.tod === 'noon' && x.subject === 'corridor').compare.badElse = 2; expect('KNOWN-BAD: an overflow that lands anywhere but on the ceiling fails', r, false); }
  { const r = good(); r.runs.find((x) => x.compare && x.tod === 'golden').compare.alphaDiffer = 1; expect('KNOWN-BAD: a fix that moves a tag fails', r, false); }
  { const r = good(); for (const x of r.runs.filter((y) => y.compare)) x.compare.badAtCeiling = 0; expect('KNOWN-BAD: a comparison with nothing at the ceiling is vacuous and fails', r, false); }
  { const r = good(); r.runs = r.runs.filter((x) => !(x.compare && x.tod === 'night' && x.subject === S0)); expect('KNOWN-BAD: a missing comparison fails rather than passing on fewer', r, false); }
  { const r = good(); r.seam.ceilingInChunk = 0; expect('KNOWN-BAD: a chunk without the ceiling fails the seam', r, false); }
  { const r = good(); r.skyCeiling = 65504; expect('KNOWN-BAD: a sky ceiling that is not the scene\'s fails', r, false); }
  { const r = good(); r.seam.shipped = 0; expect('KNOWN-BAD: a shipped shader without the clamp fails the seam', r, false); }
  { const r = good(); r.seam.replica = 2; expect('KNOWN-BAD: a clamp inserted twice fails the replica\'s seam', r, false); }
  { const r = good(); for (const x of r.runs.filter((y) => y.aa === 'msaa')) x.samples = 0; expect('KNOWN-BAD: msaa runs with no samples fail', r, false); }
  { const r = good(); r.subjects[1].camera.pos[0] += 0.5; expect('KNOWN-BAD: a moved camera fails', r, false); }
  { const r = good(); r.subjects[0].colour[2] += 0.01; expect('KNOWN-BAD: a car painted another colour is another car, and fails', r, false); }
  { const r = good(); r.subjects[0].filled = 0; expect('KNOWN-BAD: a page with no subject car fails', r, false); }
  { const r = good(); r.subjects.pop(); expect('KNOWN-BAD: a page that built one subject of two fails', r, false); }
  { const r = good(); r.runs = r.runs.filter((x) => x.arm !== 'shipped'); expect('KNOWN-BAD: no shipped renders at all fails rather than passing on none', r, false); }
  const counts = [good(), { error: 'x' }].map((r) => verdict(r).length);
  results.push({ name: 'the verdict carries the same number of checks for a good report and a thrown page', ok: counts[0] === counts[1] && counts[0] === 1 + 3 * SUBJECTS.length + 8,
    detail: counts.join(' / ') });
  const failed = results.filter((r) => !r.ok);
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}  ${r.detail}`);
  console.log(`\nHDR FINITE SELFTEST: ${failed.length ? 'FAIL' : 'PASS'} — ${results.length} checks, ${failed.length} failed`);
  process.exit(failed.length ? 1 : 0);
}
