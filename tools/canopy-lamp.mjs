// THE GATE FOR BACKLOG #144: a leaf a street lamp lights from behind is not black.
//
//   node tools/canopy-lamp.mjs              the corridor's own subject on a purpose-built page (tools/canopy-lamp.html)
//   node tools/canopy-lamp.mjs --selftest   the verdict on known-bad reports, no browser
//   --json FILE writes the page's report; --arms a,b,c runs a subset (the verdict then fails what it cannot see)
//
// See tools/canopy-lamp.html for the scene and the arms, src/streetfurniture.js LEAF_TRANSMIT for the term,
// and tools/leaf-optics.mjs for where its one number comes from.
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const IS_MAIN = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const SELFTEST = IS_MAIN && process.argv.includes('--selftest');
const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d;
};

/** Print a camera's bins, arm by arm. */
export function formatCam(name, c) {
  const lines = [`  ${name}: ${c.leafPx} interior leaf px, ${c.otherPx} bark/prop px, the light ${c.lightDist.toFixed(1)} m away`
    + ` at (${c.lightPx.map((v) => v.toFixed(0)).join(', ')}), the inner globe at (${c.innerPx.map((v) => v.toFixed(0)).join(', ')})`];
  const keys = ['d<1.5', 'd1.5-3', 'd3-5', 'd5-8', 'd<1.5|lit', 'd<1.5|back', 'd1.5-3|lit', 'd1.5-3|back', 'd3-5|lit', 'd3-5|back',
    'inner3-20', 'inner40-90', 'light3-20', 'light40-90', 'all|lit', 'all|back'];
  const f = (v) => (v == null ? '      -  ' : v.toExponential(2).padStart(9));
  for (const [arm, a] of Object.entries(c.arms)) {
    lines.push(`    ${arm.padEnd(10)} k ${a.set.k} define ${a.set.define} ao ${a.set.ao} sun ${a.set.sun} point lights ${a.set.pointLights}`);
    for (const k of keys) {
      const b = a.bins[k];
      if (!b) continue;
      lines.push(`      ${k.padEnd(12)} n ${String(b.n).padStart(6)}  S ${f(b.S)}  S*AO ${f(b.SA)}  AO ${b.A.toFixed(3)}  display ${f(b.D)}`);
    }
  }
  lines.push(`    cmp ${JSON.stringify(c.cmp)}`);
  return lines.join('\n');
}

/** The two cameras the page reads, and the checks each one carries. */
export const CAMS = ['corridor', 'near12'];
/** The species the page's two palms are (lamp 284's sabal and queen), and the species whose LEVEL it shows. */
export const SCENE_SPECIES = ['queen', 'sabal'];
export const LEVEL_SPECIES = ['oak', 'queen', 'sabal'];
const MIN_SUBJECT = 50;          // interior pixels: below this a check is about noise, not about the subject
const LINEAR_TOL = 0.005;        // fix/thick against k_fix/k_thick: measured 0.03% at p10 and p90
const LIT_SIDE_SHARE = 0.05;     // lit-side interior pixels a back-lit SAMPLE can reach: measured 0.14-1.0%
const LEVEL_P50 = 0.01;          // the paired level against three's own BRDF: half-float S and the pairing's pixel
const LEVEL_SPREAD = 0.04;       //   quantisation, which at the hero camera is a 5 cm footprint 4.2 m from the lamp

/**
 * THE VERDICT, one list of the same length for every report: a check that is skipped when its subject is
 * missing is a check that vanishes on exactly the run that needs it (CLAUDE.md, car-pixel's worst slot).
 */
export function verdict(rep) {
  const out = [];
  const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
  const r = rep && typeof rep === 'object' ? rep : {};
  const sh = r.shippedTransmit;
  check('the district builds the term OFF: a foliage material made with no argument reads k = 0 on every species',
    !!sh && typeof sh === 'object' && LEVEL_SPECIES.every((sp) => sh[sp] === 0), `k ${JSON.stringify(sh)}`);
  check('the page\'s two palms are the corridor\'s sabal and queen, so the per-species checks below have both subjects',
    Array.isArray(r.species) && r.species.length === 2 && SCENE_SPECIES.every((sp) => r.species.includes(sp)), `${JSON.stringify(r.species)}`);
  // PER SPECIES, OVER BOTH CAMERAS. Which k a leaf takes is a property of the shader, not of a camera, and
  // the hero camera sees only 27 of the sabal's back-lit interior pixels (2026-11-29), so the subject is
  // counted over the two and every camera's own reading must agree: no camera may hold a reading outside it.
  for (const sp of SCENE_SPECIES) {
    const Ls = CAMS.map((c) => r.cams && r.cams[c] && r.cams[c].cmp && r.cams[c].cmp.linear && r.cams[c].cmp.linear[sp]);
    const within = (L) => !!L && L.n >= 1 && Number.isFinite(L.want) && L.want > 1
      && Math.abs(L.p10 / L.want - 1) < LINEAR_TOL && Math.abs(L.p90 / L.want - 1) < LINEAR_TOL;
    const nAll = Ls.reduce((a, L) => a + (L && Number.isFinite(L.n) ? L.n : 0), 0);
    check(`the ${sp}'s leaves take the ${sp}'s own k, linearly: fix over the thick leaf is k_${sp} / k_thick on that tree's back-lit leaves, at every camera`,
      Ls.every(within) && nAll >= MIN_SUBJECT,
      CAMS.map((c, i) => { const L = Ls[i]; return L ? `${c} p10 ${L.p10?.toFixed(5)} p90 ${L.p90?.toFixed(5)} against ${L.want?.toFixed(5)}, n ${L.n}` : `${c} no reading`; }).join('; ')
        + `; ${nAll} in all`);
  }
  for (const name of CAMS) {
    const c = r.cams && r.cams[name];
    const m = (c && c.cmp) || {};
    const arm = (a) => (c && c.arms && c.arms[a] && c.arms[a].set) || {};
    const n = (v) => (Number.isFinite(v) ? v : NaN);
    const back = n(m.backLeaf);
    check(`${name}: the subject is in frame — leaves turned away from the lamp, within 5 m of it`,
      back >= MIN_SUBJECT, `${m.backLeaf} interior back-lit leaf pixels (need ${MIN_SUBJECT})`);
    check(`${name}: the build before leaves every one of them EXACTLY black in the lamp's light (the defect)`,
      back >= MIN_SUBJECT && m.backLeafBeforeZero === back, `${m.backLeafBeforeZero} of ${m.backLeaf} read 0`);
    check(`${name}: with the term every one of them is lit`,
      back >= MIN_SUBJECT && m.backLeafFixLit === back, `${m.backLeafFixLit} of ${m.backLeaf} read > 0`);
    check(`${name}: every interior leaf pixel belongs to one of the two trees (whose leaf it is comes from the geometry, not the stencil row)`,
      Array.isArray(m.treePx) && m.treePx.length === 2 && m.treePx.every((v) => v >= MIN_SUBJECT) && m.leafNoTree === 0,
      `${JSON.stringify(m.treePx)} per tree, ${m.leafNoTree} with none`);
    const litN = n(m.litLeaf);
    check(`${name}: the face turned TO the lamp does not take it (at most ${LIT_SIDE_SHARE * 100}% of its interior pixels, the back-lit samples MSAA mixes in)`,
      litN >= MIN_SUBJECT && m.litLeafMoved <= LIT_SIDE_SHARE * litN, `${m.litLeafMoved} of ${m.litLeaf} moved`);
    check(`${name}: no pixel of the opaque material moves — the term is not in that program`,
      n(m.opaque) >= MIN_SUBJECT && m.opaqueMoved === 0, `${m.opaqueMoved} of ${m.opaque} interior opaque pixels moved`);
    check(`${name}: the coverage material's bark, turned from the lamp, does not move — the leaf slot alone takes it`,
      n(m.barkCutBack) >= MIN_SUBJECT && m.barkCutBackMoved === 0, `${m.barkCutBackMoved} of ${m.barkCutBack} moved`);
    check(`${name}: switching it off puts the old program back, bit for bit (the frame, the define and the GL shader's source)`,
      m.before2Moved === 0 && arm('before').define === false && arm('before2').define === false && arm('fix').define === true
        && arm('before').injected === false && arm('before2').injected === false && arm('fix').injected === true,
      `${m.before2Moved} pixels moved; define before ${arm('before').define} fix ${arm('fix').define} before2 ${arm('before2').define};`
        + ` injected before ${arm('before').injected} fix ${arm('fix').injected} before2 ${arm('before2').injected}`);
    check(`${name}: it is in the POINT loop only — under a sun, with no lamp in the program, not one pixel moves`,
      n(m.sunBackLeaf) >= MIN_SUBJECT && m.sunMoved === 0 && arm('sunFix').pointLights === 0 && arm('sunFix').sun === true
        && m.sunLitLeafS > 0,
      `${m.sunMoved} moved over ${m.sunBackLeaf} leaf pixels turned from the sun; point lights ${arm('sunFix').pointLights}, sun-lit leaf S ${m.sunLitLeafS}`);
    for (const sp of LEVEL_SPECIES) {
      const C = (m.cards && m.cards[sp]) || {};
      check(`${name}: the LEVEL, on the ${sp}'s own stencil rows — lit from behind, its leaf sends k_${sp} x the DIFFUSE it sends lit from the front`
        + ' at the same irradiance (two cards paired by point reflection through the lamp, against three\'s own GGX for the front\'s specular)',
        n(C.pairs) >= MIN_SUBJECT && Math.abs(C.p50 - 1) < LEVEL_P50 && Math.abs(C.p10 - 1) < LEVEL_SPREAD && Math.abs(C.p90 - 1) < LEVEL_SPREAD
          && C.cosA > 0.5 && C.cosB < -0.5,
        `${C.pairs} pairs, measured / expected p10 ${C.p10?.toFixed(4)} p50 ${C.p50?.toFixed(4)} p90 ${C.p90?.toFixed(4)}`
          + ` (expected B/A ${C.expected50?.toFixed(4)}, measured ${C.measured50?.toFixed(4)}); N.L ${C.cosA?.toFixed(3)} / ${C.cosB?.toFixed(3)}`);
    }
    check(`${name}: the page is lit by the lamp alone — with its light at 0 every leaf reads 0`,
      m.offLeafMax === 0 && arm('off').pointLights >= 1 && arm('off').intensity === 0,
      `max ${m.offLeafMax}; point lights ${arm('off').pointLights} at ${arm('off').intensity}`);
  }
  return out;
}

/** A report shaped like the page's, with the shipped build's numbers (2026-11-28, both cameras). */
export function goodReport() {
  const K = { oak: 0.45, queen: 0.637, sabal: 0.288 }, Z = { oak: 0, queen: 0, sabal: 0 }, T = { oak: 0.244, queen: 0.244, sabal: 0.244 };
  const set = (k, define, o = {}) => ({ k, uniform: [k.oak, k.queen, k.sabal], define, injected: define, ao: true, sun: false, pointLights: 1, intensity: 900, ...o });
  const arms = {
    off: { set: set(Z, false, { intensity: 0 }) }, before: { set: set(Z, false) }, fix: { set: set(K, true) },
    thick: { set: set(T, true) }, fixNoAO: { set: set(K, true, { ao: false }) }, before2: { set: set(Z, false) },
    sunBefore: { set: set(Z, false, { sun: true, pointLights: 0, intensity: 0 }) },
    sunFix: { set: set(K, true, { sun: true, pointLights: 0, intensity: 0 }) },
  };
  const card = (o = {}) => ({ a: 700, b: 900, pairs: 650, p10: 0.995, p50: 1.0, p90: 1.005, expected50: 0.85, measured50: 0.85, cosA: 0.707, cosB: -0.707, ...o });
  const lin = (sp, n) => ({ n, p10: K[sp] / 0.244 * 0.9997, p50: K[sp] / 0.244, p90: K[sp] / 0.244 * 1.0003, want: K[sp] / 0.244 });
  const cmp = (o) => ({ litLeafMoved: 3, otherMoved: 45, moved: 2788, movedAwayFromBack: 38, opaque: 900, opaqueMoved: 0,
    barkCutBack: 120, barkCutBackMoved: 0, backLeaf: 111, backLeafBeforeZero: 111, backLeafFixLit: 111, litLeaf: 308,
    treePx: [381, 748], leafNoTree: 0, linear: { queen: lin('queen', 485), sabal: lin('sabal', 27) }, before2Moved: 0, sunMoved: 0,
    sunBackLeaf: 400, sunBackMoved: 0, sunLitLeaf: 500, sunLitLeafS: 0.8, offLeafMax: 0,
    cards: { oak: card(), queen: card(), sabal: card() }, ...o });
  return { shippedTransmit: Z, species: ['sabal', 'queen'], k: { fix: K, thick: 0.244 },
    cams: { corridor: { arms, cmp: cmp({}) }, near12: { arms, cmp: cmp({ litLeafMoved: 28, litLeaf: 20333, backLeaf: 2566,
      backLeafBeforeZero: 2566, backLeafFixLit: 2566, treePx: [9000, 7000], linear: { queen: lin('queen', 1800), sabal: lin('sabal', 1500) } }) } } };
}

if (SELFTEST) {
  const results = [];
  const t = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const good = goodReport();
  const vg = verdict(good);
  const N = 2 + SCENE_SPECIES.length + CAMS.length * (10 + LEVEL_SPECIES.length);
  t('the shipped build\'s numbers pass every check', vg.every((c) => c.ok), vg.filter((c) => !c.ok).map((c) => c.name).join(' | '));
  t(`the verdict has ${N} checks on a good report`, vg.length === N, `${vg.length}`);
  t('and the same count on an EMPTY report, every one failing rather than vanishing', verdict({}).length === N && verdict({}).every((c) => !c.ok)
    && verdict(null).length === N, `${verdict({}).length}`);
  // KNOWN-BADs: each names the check it must fail, and nothing may fail that it does not name
  const bad = (label, mut, expect) => {
    const r = clone(good);
    mut(r);
    const v = verdict(r);
    const failed = v.filter((c) => !c.ok).map((c) => c.name);
    const hit = expect.every((e) => failed.some((f) => f.includes(e))) && failed.every((f) => expect.some((e) => f.includes(e)));
    t(`KNOWN-BAD ${label}`, hit && v.length === N, `failed: ${failed.length ? failed.join(' | ') : 'nothing'}`);
  };
  const both = (f) => (r) => CAMS.forEach((c) => f(r.cams[c].cmp, r.cams[c].arms, r));
  bad('the district ships the term ON', (r) => { r.shippedTransmit = { oak: 0.45, queen: 0.637, sabal: 0.288 }; }, ['builds the term OFF']);
  bad('the district ships the term ON for ONE species', (r) => { r.shippedTransmit = { oak: 0, queen: 0, sabal: 0.288 }; }, ['builds the term OFF']);
  bad('the page built the wrong palms (two queens: the sabal\'s checks would have no subject)', (r) => { r.species = ['queen', 'queen']; }, ['two palms']);
  bad('a leaf pixel no tree claims (the ID pass lost a tree)', both((m) => { m.leafNoTree = 12; }), ['belongs to one of the two trees']);
  bad('every species takes ONE k (the oak\'s, on the palms too)', both((m) => {
    for (const sp of SCENE_SPECIES) m.linear[sp] = { ...m.linear[sp], p10: 0.45 / 0.244, p50: 0.45 / 0.244, p90: 0.45 / 0.244 };
  }), ['queen\'s leaves take', 'sabal\'s leaves take']);
  bad('one camera\'s sabal reads the queen\'s k (pooling must not hide a camera)', (r) => {
    const L = r.cams.corridor.cmp.linear.sabal; r.cams.corridor.cmp.linear.sabal = { ...L, p10: 0.637 / 0.244, p50: 0.637 / 0.244, p90: 0.637 / 0.244 };
  }, ['sabal\'s leaves take']);
  bad('neither camera sees the sabal (an empty subject cannot pass)', (r) => {
    for (const c of CAMS) r.cams[c].cmp.linear.sabal = null;
  }, ['sabal\'s leaves take']);
  bad('the queen and the sabal swapped (each reads the other\'s k)', both((m) => {
    const q = m.linear.queen, sb = m.linear.sabal;
    m.linear.queen = { ...q, p10: sb.want, p50: sb.want, p90: sb.want };
    m.linear.sabal = { ...sb, p10: q.want, p50: q.want, p90: q.want };
  }), ['queen\'s leaves take', 'sabal\'s leaves take']);
  bad('the oak\'s rows read another species\' k (the oak is not in the scene: only its LEVEL card sees it)',
    both((m) => { m.cards.oak = { ...m.cards.oak, p10: 0.637 / 0.45, p50: 0.637 / 0.45, p90: 0.637 / 0.45 }; }), ['on the oak\'s own stencil rows']);
  bad('the page sees no back-lit leaf at all (an empty subject cannot pass "every one is lit")',
    both((m) => { m.backLeaf = 0; m.backLeafBeforeZero = 0; m.backLeafFixLit = 0; }), ['the subject is in frame', 'EXACTLY black', 'with the term every one']);
  bad('the build before is NOT black (another light, or the off arm is not the old program)',
    both((m) => { m.backLeafBeforeZero = m.backLeaf - 7; }), ['EXACTLY black']);
  bad('the term reaches some back-lit leaves and not others', both((m) => { m.backLeafFixLit = m.backLeaf - 1; }), ['with the term every one']);
  bad('k never reaches the shader (fix and thick render the same)', both((m) => {
    for (const sp of SCENE_SPECIES) m.linear[sp] = { ...m.linear[sp], p10: 1, p50: 1, p90: 1 };
  }), ['queen\'s leaves take', 'sabal\'s leaves take']);
  bad('the term lights the face turned TO the lamp as well (abs, or the sign flipped)', both((m) => { m.litLeafMoved = m.litLeaf; }), ['turned TO the lamp']);
  bad('the term went into the OPAQUE material too', both((m) => { m.opaqueMoved = 40; }), ['opaque material']);
  bad('the slot test is gone and the bark fringe takes it', both((m) => { m.barkCutBackMoved = m.barkCutBack; }), ['bark']);
  bad('no fringe in frame to test the slot with', both((m) => { m.barkCutBack = 0; m.barkCutBackMoved = 0; }), ['bark']);
  bad('k = 0 leaves the injection compiled in', both((m, a) => { a.before2 = { set: { ...a.before2.set, define: true } }; }), ['bit for bit']);
  bad('switching off does not restore the frame', both((m) => { m.before2Moved = 12; }), ['bit for bit']);
  bad('the injection is compiled in at k = 0 (the frame identical, the program not)',
    both((m, a) => { a.before = { set: { ...a.before.set, injected: true } }; }), ['bit for bit']);
  bad('the term is in the sun\'s loop as well', both((m) => { m.sunMoved = 5000; m.sunBackMoved = 400; }), ['POINT loop only']);
  bad('the sun arms compiled a point light after all', both((m, a) => { a.sunFix = { set: { ...a.sunFix.set, pointLights: 1 } }; }), ['POINT loop only']);
  bad('another light reaches the page', both((m) => { m.offLeafMax = 0.004; }), ['lamp alone']);
  const allCards = (o) => both((m) => { for (const sp of LEVEL_SPECIES) m.cards[sp] = { ...m.cards[sp], ...o }; });
  bad('the term without BRDF_Lambert\'s 1/pi (pi times too bright)', allCards({ p10: 3.1, p50: 3.14, p90: 3.18 }), ['the LEVEL']);
  bad('k applied twice (the level reads k)', allCards({ p10: 0.44, p50: 0.45, p90: 0.46 }), ['the LEVEL']);
  bad('the cosine dropped (x1.41 at the cards\' 45 degrees)', allCards({ p10: 1.40, p50: 1.414, p90: 1.42 }), ['the LEVEL']);
  bad('no card pixel pairs with its twin', allCards({ pairs: 0 }), ['the LEVEL']);
  bad('card B is not lit from behind', allCards({ cosB: 0.707 }), ['the LEVEL']);
  bad('the off arm never turned the lamp down', both((m, a) => { a.off = { set: { ...a.off.set, intensity: 900 } }; }), ['lamp alone']);
  bad('a non-finite reading in a count (NaN fails every comparison silently)', both((m) => { m.opaqueMoved = NaN; }), ['opaque material']);
  // and a check that fails must fail ONLY where it is planted: one camera's defect names that camera
  {
    const r = clone(good);
    r.cams.near12.cmp.opaqueMoved = 3;
    const failed = verdict(r).filter((c) => !c.ok).map((c) => c.name);
    t('a defect on one camera fails that camera\'s check and nothing else', failed.length === 1 && failed[0].startsWith('near12:'), failed.join(' | '));
  }
  const failedN = results.filter((x) => !x.ok).length;
  console.log(`CANOPY LAMP SELFTEST: ${failedN ? 'FAIL' : 'PASS'} — ${results.length} checks, ${failedN} failed`);
  process.exit(failedN ? 1 : 0);
}

if (IS_MAIN && !SELFTEST) {
  const { chromium } = await import('playwright');
  const { launchOptions } = await import('./browser.mjs');
  const { ensureServer, treePort } = await import('./serve.mjs');
  const { SENSITIVITY } = await import('./leaf-optics.mjs');
  const port = Number(process.env.CANOPY_PORT ?? arg('port', treePort()));
  const thick = Math.min(...SENSITIVITY.map((s) => s.ratio));
  const t0 = Date.now();
  await ensureServer(port);
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/tools/canopy-lamp.html?thick=${thick}${arg('arms') ? `&arms=${arg('arms')}` : ''}`);
  await page.waitForFunction(() => window.__canopyLamp, null, { timeout: Number(process.env.CANOPY_TIMEOUT ?? 900000) });
  const rep = await page.evaluate(() => window.__canopyLamp);
  await browser.close();
  if (rep.error) { console.log(`PAGE ERROR: ${rep.error}`); process.exit(1); }
  if (errors.length) console.log(`page errors: ${errors.join(' | ')}`);
  console.log(`CANOPY LAMP — #144, the corridor's lamp 284 and its two palms (${rep.species.join(', ')}), lit by that lamp alone`);
  console.log(`  k: fix ${JSON.stringify(rep.k.fix)}, thick ${rep.k.thick} (round 1's demonstration leaf ${rep.k.demo}); the module ships ${JSON.stringify(rep.shippedTransmit)};`
    + ` the cards' texels ${JSON.stringify(rep.zoneTexel)}; built and read in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  for (const [name, c] of Object.entries(rep.cams)) console.log(formatCam(name, c));
  const out = arg('json', null);
  if (out) fs.writeFileSync(out, JSON.stringify(rep, null, 1));
  const v = verdict(rep);
  for (const c of v) console.log(`  ${c.ok ? 'ok  ' : 'FAIL'} ${c.name}  ${c.detail}`);
  const failed = v.filter((c) => !c.ok).length;
  console.log(`CANOPY LAMP: ${failed ? 'FAIL' : 'PASS'} — ${v.length} checks, ${failed} failed, in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(failed || errors.length ? 1 : 0);
}
