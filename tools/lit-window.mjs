// THE GATE FOR A LIT WINDOW AT NIGHT (BACKLOG #151: src/facades.js LIT_PAINT / setLitWindows,
// src/materials.js applyLitRoom). See tools/lit-window.html.
//
//   node tools/lit-window.mjs              every recipe's painting, then one wall per recipe through the real material
//   node tools/lit-window.mjs --selftest   prove the verdict on known-bad reports, no browser
//
// #123's blind reviewer read one lit window at fivepoints night as "a smooth gradient with nothing inside
// it" - and it was: tools/win-detail.mjs names it (retailStrip cell 0 on building 401) and reads it at about
// twice the 8-bit floor. The candidate gives a lit window three things, each switchable, and the build ships
// without them until a blind review is back:
//   frame     the glazing bars drawOpening paints into the albedo are black in the emissive
//   flatten   each pane's painted structure replaced by its own linear-light mean: the painting stays the
//             measure of HOW MUCH light the window has
//   room      #36's room behind the glass, lit by that light: a factor rho(hit) / rho_seen that only
//             decides WHERE the light lands
//
// What is asserted, and why each half is needed:
//   the build before      the shipped maps hash to the pre-#151 build's; the shipped painting replayed through
//                         the variant path is byte for byte the shipped map; the untouched default and the
//                         material switched back both render a replica of the pre-#151 material bit for bit
//   daylight              with the candidate on, noon and golden render bit for bit as shipped
//   nothing else          no texel outside a lit cell is painted, and no pixel beyond the filter's reach moves
//   the frame             every bar darkens the pane it crosses (1.3 texels at half resolution: no texel of it is
//                         black, which is what the texture can carry)
//   the light kept        flatten: each pane part's level is its shipped mean within an 8-bit half step;
//                         room: each pane fully in view keeps its light within 5%
//   blinds                the room moves no texel the glass mask calls solid
//   registered            the room's factor equals an ORACLE derived here from the camera and the recipe's own
//                         geometry, per pixel, from two eye heights - which is also what says it moves with the eye
//   something inside      every lit unblinded pane reads at least twice the flattest shipped pane's detail
import { chromium } from 'playwright';
import { launchOptions } from './browser.mjs';
import { ensureServer, treePort } from './serve.mjs';
import { RECIPES } from '../src/facades.js';

const argv = process.argv.slice(2);
const KNOWN = new Set(['--selftest', '--json']);
for (const a of argv) {
  if (a.startsWith('--') && !KNOWN.has(a)) {
    console.error(`unknown flag: ${a}\n\nusage: node tools/lit-window.mjs [--selftest] [--json]`);
    process.exit(2);
  }
}

/**
 * THE BUILD BEFORE #151: SHA-256 (first 24 hex) of every recipe's shipped canvases, taken off a pristine
 * ecdb95a by the same digest the page computes. Restated here rather than read, so any change to what the
 * shipped painter draws - the albedo's mullions included, which #151 moved into glazingBars - fails this gate.
 *
 * ON CHROME'S CPU RASTERISER, AND THAT IS NOT A DETAIL. With the default (GPU) 2D canvas the shipped deco and
 * bayTower albedo maps come out in one of TWO states from one page load to the next - eight loads of one
 * tree alternated between two digests for exactly those two canvases - because which canvases Chrome
 * rasterises on the GPU and which on the CPU depends on a memory budget and timing, and the two rasterisers
 * differ. With --disable-accelerated-2d-canvas every load of either tree gives one digest. The page's
 * renders compare within one load, so they are unaffected; a digest compared across loads needs this.
 */
export const PRE_151 = {
  retailStrip: { albedo: '1024x1024:dba0279e98c0838725070f58', rm: '512x512:4d95143a0acb85018037c1f8', dusk: '512x512:ae1a11e3be089d5a923e8c04', night: '512x512:b4a72b9684dddcbdf4a23ef6' },
  midOffice: { albedo: '1024x1024:9d7ba107fe1efc5946fd636b', rm: '512x512:dc44aaec0ecef13b18c0ad56', dusk: '512x512:a120e0bf0c6b39769e2d1e20', night: '512x512:279d5da308e059a6b1ac14b1' },
  deco: { albedo: '1024x1024:0d8b62110670582ea36c817a', rm: '512x512:2cbf2d840c8a477d776fffae', dusk: '512x512:d82b629caa4ff646f264f651', night: '512x512:6cbdc278891473917eb982e4' },
  bayTower: { albedo: '1024x1024:f2a1e99cbf2dac20c21f7a8d', rm: '512x512:b024034fe0e936c225534922', dusk: '512x512:f00ee93c369e82ad69ce3689', night: '512x512:f00ee93c369e82ad69ce3689' },
  parking: { albedo: '1024x1024:f9b4cb9fe7ed300d77462dd8', rm: '512x512:7e6e314b3760776be53da5a7', dusk: '512x512:5d00f07c17f6e5d0b1e46a5a', night: '512x512:5d00f07c17f6e5d0b1e46a5a' },
  warehouse: { albedo: '1024x1024:a77d170f58f3f97f0d72f516', rm: '512x512:cc41db4179ff3f1c166183ea', dusk: '512x512:b8063fe5ffa8bb86f313ad1a', night: '512x512:705e8b22d8db0c1eedd58a89' },
  stuccoHouse: { albedo: '512x512:0fa150126778be22ca674ca4', rm: '256x256:f3b4ea71129ea1034bebec97', dusk: '256x256:7cf231b9c71b08f5321fd50c', night: '256x256:7cf231b9c71b08f5321fd50c' },
};
/** The recipes with glass (every one but the parking deck, which draws a ceiling band and no room). */
export const GLAZED = Object.keys(RECIPES).filter((n) => RECIPES[n].shape !== 'deck');
/** Fixed, so a check cannot vanish when a population is empty. */
export const CHECK_COUNT = 17;
/** A pane counts toward the detail and light checks with at least this many pixels whose kernel fits inside it. */
export const MIN_INTERIOR = 1000;

/**
 * THE VERDICT, AS A PURE FUNCTION OF THE PAGE'S REPORT. Every read goes through `num` or an optional chain,
 * because a check's arguments are evaluated before the check runs and an absent field must FAIL the check,
 * not crash the gate (CLAUDE.md, "a check's DETAIL string is evaluated eagerly").
 */
export function verdict(r) {
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });
  const num = (v) => (Number.isFinite(v) ? v : null);
  const C = r?.canvases ?? {}, R = r?.recipes ?? {};
  const all = Object.keys(PRE_151);
  const S = (n) => R[n]?.stats ?? {};
  const list = (names, fn) => names.map((n) => `${n} ${fn(n)}`).join(', ');
  const panesOf = (n) => (R[n]?.panes ?? []).filter((p) => p.kind !== 'deck' && p.blind !== 2 && (num(p.n) ?? 0) >= MIN_INTERIOR);

  add('the page rendered every recipe and found lit panes on every glazed one',
    !r?.error && all.every((n) => R[n] && C[n]) && GLAZED.every((n) => panesOf(n).length >= 3),
    r?.error ? `page error: ${String(r.error).split('\n')[0]}` : list(GLAZED, (n) => `${panesOf(n).length} panes`));
  const st = (x) => `${x?.variant}, room ${x?.room}, held ${JSON.stringify(x?.held ?? {})}`;
  add('it ships OFF: the module boots on the shipped painting with the room term at 0, and is left there',
    r?.boot?.variant === 'shipped' && r?.boot?.room === 0 && r?.end?.variant === 'shipped' && r?.end?.room === 0
      && r?.end?.held?.shipped === all.length && Object.keys(r?.end?.held ?? {}).length === 1,
    `boot ${st(r?.boot)}; end ${st(r?.end)}`);
  const hashBad = [];
  for (const n of all) for (const k of ['albedo', 'rm', 'dusk', 'night']) if (C[n]?.hashes?.[k] !== PRE_151[n][k]) hashBad.push(`${n}.${k}`);
  add('THE SHIPPED MAPS ARE THE BUILD BEFORE: every recipe\'s albedo, roughness/metalness, dusk and night canvas hashes to the pre-#151 build\'s',
    hashBad.length === 0, hashBad.length ? `differ: ${hashBad.join(' ')}` : `${all.length * 4} canvases identical`);
  add('the variant path IS the painter: the shipped painting replayed through it is the shipped map byte for byte, both lit hours',
    all.every((n) => C[n]?.replay?.dusk === 0 && C[n]?.replay?.night === 0),
    list(all, (n) => `${C[n]?.replay?.dusk ?? '?'}/${C[n]?.replay?.night ?? '?'}`));
  add('OFF IS THE BUILD BEFORE, BIT FOR BIT: the untouched default and the material switched back after every arm render the pre-#151 replica exactly, whole frame',
    all.every((n) => num(S(n).dfltVsPreMax) === 0 && num(S(n).dfltVsPreDiffer) === 0 && num(S(n).offVsPreMax) === 0
      && num(S(n).offVsPreDiffer) === 0 && num(S(n).nonFinite) === 0),
    list(all, (n) => `default ${S(n).dfltVsPreMax ?? '?'} (${S(n).dfltVsPreDiffer ?? '?'}), off ${S(n).offVsPreMax ?? '?'}, ${S(n).nonFinite ?? '?'} non-finite`));
  add('and it cannot reach a daylight pixel: with the candidate on, noon and golden render bit for bit as shipped',
    all.every((n) => num(S(n).noonMax) === 0 && num(S(n).goldenMax) === 0),
    list(all, (n) => `${S(n).noonMax ?? '?'}/${S(n).goldenMax ?? '?'}`));
  add('the candidate paints no texel outside a lit cell, and moves no pixel farther from one than the filter reaches (8 px)',
    all.every((n) => C[n]?.outsideDiffer?.dusk === 0 && C[n]?.outsideDiffer?.night === 0 && num(S(n).outside?.[8]) === 0),
    list(all, (n) => `texels ${C[n]?.outsideDiffer?.dusk ?? '?'}/${C[n]?.outsideDiffer?.night ?? '?'}, px beyond 0/2/4/8 `
      + `${['0', '2', '4', '8'].map((k) => S(n).outside?.[k] ?? '?').join('/')}`));
  const fo = (n, t) => C[n]?.frameOnly?.[t] ?? {};
  add('THE FRAME ALONE, the arm the blind review is shown: against the shipped painting it only darkens, only on its bars, and darkens something on every glazed recipe',
    all.every((n) => ['dusk', 'night'].every((t) => num(fo(n, t).offBar) === 0 && num(fo(n, t).brighter) === 0))
      && GLAZED.every((n) => (num(fo(n, 'night').differ) ?? 0) > 0) && all.filter((n) => !GLAZED.includes(n)).every((n) => num(fo(n, 'night').differ) === 0),
    list(all, (n) => `${['dusk', 'night'].map((t) => `${fo(n, t).differ ?? '?'} texels (${fo(n, t).offBar ?? '?'} off a bar, ${fo(n, t).brighter ?? '?'} brighter)`).join(' / ')}`));
  add('THE FRAME: every glazing bar darkens the pane it crosses to at most 0.6 of the level beside it',
    GLAZED.every((n) => (num(C[n]?.bars) ?? 0) > 0 && C[n]?.barsDark === C[n]?.bars),
    list(GLAZED, (n) => `${C[n]?.barsDark ?? '?'}/${C[n]?.bars ?? '?'}, deepest kept ${Math.max(...(C[n]?.barDepth ?? []).filter(Number.isFinite), 0).toFixed(3)}`));
  const parts = GLAZED.flatMap((n) => (C[n]?.conserve ?? []).map((x) => ({ n, ...x })));
  const worst = parts.reduce((a, x) => Math.max(a, num(x.worst) ?? Infinity), 0);
  add('FLATTEN KEEPS THE LIGHT: each lit pane part\'s flat level is the shipped part\'s mean within its own 8-bit half step',
    parts.length >= 20 && worst <= 1, `${parts.length} parts, worst at ${worst.toFixed(3)} of its tolerance`);
  add('the parking deck, which has no glass to see a room through, is painted exactly as shipped',
    num(C.parking?.deckUnchanged) === 0, `${C.parking?.deckUnchanged ?? '?'} texels differ in its lit cells`);
  add('A BLIND IS NEVER SEEN THROUGH: the room moves no texel the glass mask calls solid',
    GLAZED.every((n) => num(S(n).solidRoomMax) === 0) && GLAZED.reduce((a, n) => a + (num(S(n).solidPx) ?? 0), 0) >= 5000,
    list(GLAZED, (n) => `max |d| ${S(n).solidRoomMax ?? '?'} over ${S(n).solidPx ?? '?'} px`));
  const agree = (n, k) => (num(S(n)[`regN${k}`]) ? S(n)[`regAgree${k}`] / S(n)[`regN${k}`] : null);
  add('REGISTERED TO THE FACADE AND THE EYE: the room\'s factor equals an oracle derived from the camera and the recipe\'s geometry on >= 99% of lit glass pixels - from two eye heights 2.2 m apart, and on a wall standing 7.3 m up',
    GLAZED.every((n) => ['', 'Up', 'Ra'].every((k) => (agree(n, k) ?? 0) >= 0.99 && (num(S(n)[`regN${k}`]) ?? 0) >= 2000)),
    list(GLAZED, (n) => `${['', 'Up', 'Ra'].map((k) => `${((agree(n, k) ?? 0) * 100).toFixed(2)}%`).join(' / ')} of ${S(n).regN ?? '?'}, ceiling ${num(S(n).ceilShare)?.toFixed(2) ?? '?'} -> ${num(S(n).ceilShareUp)?.toFixed(2) ?? '?'}`));
  const inView = GLAZED.flatMap((n) => panesOf(n).filter((p) => p.edge === false).map((p) => ({ n, k: num(p.roomKeep) })));
  const keepLo = inView.reduce((a, x) => Math.min(a, x.k ?? -Infinity), Infinity), keepHi = inView.reduce((a, x) => Math.max(a, x.k ?? Infinity), -Infinity);
  add('THE ROOM ADDS NO LIGHT: each lit unblinded pane fully in view keeps its light within 5% through the room term',
    inView.length >= 10 && keepLo >= 0.95 && keepHi <= 1.05, `${inView.length} panes, ${keepLo.toFixed(4)} .. ${keepHi.toFixed(4)}`);
  const pool = GLAZED.flatMap(panesOf);
  const ship = pool.map((p) => num(p.ldiShip)).filter((v) => v !== null).sort((a, b) => a - b);
  const frame = pool.map((p) => num(p.ldiFrame)).filter((v) => v !== null).sort((a, b) => a - b);
  const cand = pool.map((p) => num(p.ldiCand)).filter((v) => v !== null).sort((a, b) => a - b);
  const floor = ship.length ? 2 * ship[0] : null;
  const med = (a) => (a.length ? a[a.length >> 1] : null);
  // The composition against the frame alone, pane for pane: what the flatten and the room add or take away in
  // THIS page's eye-level views. Printed, not asserted - the composition is kept as a measured arm, not proposed,
  // and the hero cameras' answer to the same question is tools/win-detail.mjs's.
  const both = pool.filter((p) => num(p.ldiFrame) !== null && num(p.ldiCand) !== null);
  const roomOver = both.map((p) => p.ldiCand / p.ldiFrame).sort((a, b) => a - b);
  add('THE FRAME PUTS THE WINDOW BACK: with the frame alone every lit unblinded pane reads at least twice the flattest shipped pane\'s detail, and the median rises 1.5x',
    pool.length >= 20 && frame.length === pool.length && floor !== null && frame[0] >= floor && med(frame) >= 1.5 * med(ship),
    `${pool.length} panes; shipped min ${ship[0]?.toFixed(4) ?? '?'} median ${med(ship)?.toFixed(4) ?? '?'}, `
    + `frame min ${frame[0]?.toFixed(4) ?? '?'} median ${med(frame)?.toFixed(4) ?? '?'} (floor ${floor?.toFixed(4) ?? '?'}); `
    + `shipped panes under the floor ${floor === null ? '?' : ship.filter((v) => v < floor).length}; `
    + `the composition over the frame alone, pane for pane: p10 ${roomOver[Math.floor(roomOver.length * 0.1)]?.toFixed(2) ?? '?'} `
    + `median ${med(roomOver)?.toFixed(2) ?? '?'} p90 ${roomOver[Math.floor(roomOver.length * 0.9)]?.toFixed(2) ?? '?'}, `
    + `${roomOver.filter((v) => v < 1).length} of ${roomOver.length} below it (composition median ${med(cand)?.toFixed(4) ?? '?'})`);
  add('ONE compiled program serves every recipe - the room term\'s per-recipe numbers are uniforms',
    num(r?.programs?.litRoom) === 1, `${r?.programs?.litRoom ?? '?'} program(s) for ${all.length} recipes`);
  add('every facade material carries the exact patch chain glazeEnv|glassRoom|litRoom',
    all.every((n) => R[n]?.tags === 'glazeEnv|glassRoom|litRoom'), list(all, (n) => R[n]?.tags ?? 'none'));
  return checks;
}

// ------------------------------------------------------------------ selftest
function goodReport() {
  const canvases = {}, recipes = {};
  for (const n of Object.keys(PRE_151)) {
    const deck = !GLAZED.includes(n);
    canvases[n] = { hashes: { ...PRE_151[n] }, replay: { dusk: 0, night: 0 }, outsideDiffer: { dusk: 0, night: 0 },
      bars: deck ? 0 : 12, barsDark: deck ? 0 : 12, barDepth: deck ? [] : [0.1, 0.12], deckUnchanged: deck ? 0 : null,
      frameOnly: { dusk: { differ: deck ? 0 : 300, offBar: 0, brighter: 0 }, night: { differ: deck ? 0 : 400, offBar: 0, brighter: 0 } },
      conserve: deck ? [] : [1, 2, 3, 4].map((i) => ({ cell: i, worst: 0.4 })) };
    const panes = deck ? [{ kind: 'deck', blind: 0, n: 3000, ldiShip: 0.01, ldiCand: 0.01, ldiFrame: 0.01, roomKeep: 1, edge: false }]
      : [0, 1, 2, 3].map((i) => ({ kind: 'counter', blind: 0, n: 3000 + i, ldiShip: 0.006 + 0.002 * i, ldiCand: 0.018 + 0.002 * i,
        ldiFrame: 0.017 + 0.002 * i,
        roomKeep: 0.99 + 0.005 * i, edge: false }));
    recipes[n] = { tags: 'glazeEnv|glassRoom|litRoom', panes, stats: { dfltVsPreMax: 0, dfltVsPreDiffer: 0, offVsPreMax: 0, offVsPreDiffer: 0,
      nonFinite: 0, noonMax: 0, goldenMax: 0, outside: { 0: 900, 2: 40, 4: 2, 8: 0, 16: 0 }, solidRoomMax: 0, solidPx: deck ? 0 : 2000,
      regAgree: deck ? 0 : 5000, regN: deck ? 0 : 5000, regAgreeUp: deck ? 0 : 5000, regNUp: deck ? 0 : 5000,
      regAgreeRa: deck ? 0 : 5000, regNRa: deck ? 0 : 5000, ceilShare: 0.7, ceilShareUp: 0.5 } };
  }
  return { boot: { variant: 'shipped', room: 0, held: {} }, end: { variant: 'shipped', room: 0, held: { shipped: 7 } },
    canvases, recipes, programs: { litRoom: 1 } };
}
export function selftest() {
  const fails = [];
  const ck = (name, ok, got) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${name}   ${got}`); if (!ok) fails.push(name); };
  const good = verdict(goodReport());
  ck('a good report passes every check', good.every((c) => c.ok), good.filter((c) => !c.ok).map((c) => c.name).join('; ') || 'all ok');
  ck(`and the verdict has exactly CHECK_COUNT (${CHECK_COUNT}) checks, whatever the report`, good.length === CHECK_COUNT, good.length);
  const bad = (label, mutate, wantFail) => {
    const r = goodReport();
    mutate(r);
    const v = verdict(r);
    const failed = v.filter((c) => !c.ok).map((c) => c.name);
    const hit = failed.some((n) => n.startsWith(wantFail));
    ck(`KNOWN-BAD ${label} fails "${wantFail.slice(0, 44)}..."`, hit && v.length === CHECK_COUNT,
      failed.length ? failed.map((n) => n.slice(0, 36)).join(' | ') : 'nothing failed');
  };
  bad('a page that threw', (r) => { r.error = 'boom'; }, 'the page rendered every recipe');
  bad('an empty report', (r) => { for (const k of Object.keys(r)) delete r[k]; }, 'the page rendered every recipe');
  bad('a glazed recipe with no lit pane measured', (r) => { r.recipes.deco.panes = []; }, 'the page rendered every recipe');
  bad('the candidate switched on by default', (r) => { r.boot.variant = 'candidate'; r.boot.room = 1; }, 'it ships OFF');
  bad('the room term left on after the run', (r) => { r.end.room = 1; }, 'it ships OFF');
  bad('one material left on a variant painting', (r) => { r.end.held = { shipped: 6, 'frame=true': 1 }; }, 'it ships OFF');
  bad('a shipped night map that changed', (r) => { r.canvases.midOffice.hashes.night = '512x512:000000000000000000000000'; }, 'THE SHIPPED MAPS ARE THE BUILD BEFORE');
  bad('an albedo whose mullions moved', (r) => { r.canvases.deco.hashes.albedo = '1024x1024:111111111111111111111111'; }, 'THE SHIPPED MAPS ARE THE BUILD BEFORE');
  bad('a variant path that is not the painter', (r) => { r.canvases.bayTower.replay.night = 4; }, 'the variant path IS the painter');
  bad('a default that differs from the build before by one value', (r) => { r.recipes.retailStrip.stats.dfltVsPreMax = 1e-7; r.recipes.retailStrip.stats.dfltVsPreDiffer = 1; }, 'OFF IS THE BUILD BEFORE');
  bad('an off switch that does not restore', (r) => { r.recipes.warehouse.stats.offVsPreMax = 0.2; r.recipes.warehouse.stats.offVsPreDiffer = 900; }, 'OFF IS THE BUILD BEFORE');
  bad('a default the page never measured', (r) => { delete r.recipes.deco.stats.dfltVsPreMax; }, 'OFF IS THE BUILD BEFORE');
  bad('a NaN in a frame', (r) => { r.recipes.stuccoHouse.stats.nonFinite = 3; }, 'OFF IS THE BUILD BEFORE');
  bad('a candidate that reaches noon', (r) => { r.recipes.midOffice.stats.noonMax = 0.003; }, 'and it cannot reach a daylight pixel');
  bad('a candidate that reaches golden', (r) => { r.recipes.deco.stats.goldenMax = 1e-6; }, 'and it cannot reach a daylight pixel');
  bad('a painting that spills outside a lit cell', (r) => { r.canvases.retailStrip.outsideDiffer.night = 12; }, 'the candidate paints no texel outside');
  bad('a render that moves the wall far from any window', (r) => { r.recipes.bayTower.stats.outside[8] = 5; }, 'the candidate paints no texel outside');
  bad('bars that do not darken', (r) => { r.canvases.retailStrip.barsDark = 0; }, 'THE FRAME:');
  bad('a frame arm that paints a texel off its bars', (r) => { r.canvases.deco.frameOnly.night.offBar = 3; }, 'THE FRAME ALONE');
  bad('a frame arm that brightens a texel', (r) => { r.canvases.midOffice.frameOnly.dusk.brighter = 1; }, 'THE FRAME ALONE');
  bad('a frame arm that does nothing', (r) => { r.canvases.bayTower.frameOnly.night.differ = 0; }, 'THE FRAME ALONE');
  bad('a frame arm that paints the parking deck', (r) => { r.canvases.parking.frameOnly.night.differ = 5; }, 'THE FRAME ALONE');
  bad('a report with no frame arm at all', (r) => { for (const c of Object.values(r.canvases)) delete c.frameOnly; }, 'THE FRAME ALONE');
  bad('a glazed recipe with no bars found', (r) => { r.canvases.midOffice.bars = 0; r.canvases.midOffice.barsDark = 0; }, 'THE FRAME:');
  bad('a flattened level off its mean', (r) => { r.canvases.deco.conserve[0].worst = 3.2; }, 'FLATTEN KEEPS THE LIGHT');
  bad('a flatten nobody measured', (r) => { for (const n of GLAZED) r.canvases[n].conserve = []; }, 'FLATTEN KEEPS THE LIGHT');
  bad('a deck repainted', (r) => { r.canvases.parking.deckUnchanged = 40; }, 'the parking deck');
  bad('a room seen through a blind', (r) => { r.recipes.stuccoHouse.stats.solidRoomMax = 0.01; }, 'A BLIND IS NEVER SEEN THROUGH');
  bad('a blind check with no blind in it', (r) => { for (const n of GLAZED) r.recipes[n].stats.solidPx = 0; }, 'A BLIND IS NEVER SEEN THROUGH');
  bad('a room hung off world height, not the facade', (r) => { r.recipes.retailStrip.stats.regAgree = 3000; }, 'REGISTERED TO THE FACADE AND THE EYE');
  bad('a room that ignores where the eye is', (r) => { r.recipes.bayTower.stats.regAgreeUp = 2400; }, 'REGISTERED TO THE FACADE AND THE EYE');
  bad('a room hung off world height (the raised wall)', (r) => { r.recipes.midOffice.stats.regAgreeRa = 1700; }, 'REGISTERED TO THE FACADE AND THE EYE');
  bad('an oracle that saw nothing', (r) => { r.recipes.deco.stats.regN = 0; r.recipes.deco.stats.regAgree = 0; }, 'REGISTERED TO THE FACADE AND THE EYE');
  bad('a room that brightens its windows (no normalisation)', (r) => { r.recipes.deco.panes[1].roomKeep = 1.42; }, 'THE ROOM ADDS NO LIGHT');
  bad('a room that darkens its windows', (r) => { r.recipes.midOffice.panes[0].roomKeep = 0.9; }, 'THE ROOM ADDS NO LIGHT');
  bad('THE SHIPPED BUILD: panes at the flat gradient\'s detail', (r) => { for (const n of GLAZED) for (const p of r.recipes[n].panes) p.ldiFrame = p.ldiShip; }, 'THE FRAME PUTS THE WINDOW BACK');
  bad('one flat pane under the frame', (r) => { r.recipes.warehouse.panes[2].ldiFrame = 0.009; }, 'THE FRAME PUTS THE WINDOW BACK');
  bad('a pane whose frame detail was never read', (r) => { r.recipes.warehouse.panes[2].ldiFrame = null; }, 'THE FRAME PUTS THE WINDOW BACK');
  bad('a frame arm that lifts every pane by only a fifth', (r) => { for (const n of GLAZED) for (const p of r.recipes[n].panes) p.ldiFrame = p.ldiShip * 1.2; }, 'THE FRAME PUTS THE WINDOW BACK');
  bad('a program per recipe', (r) => { r.programs.litRoom = 7; }, 'ONE compiled program');
  bad('the patch missing from one material', (r) => { r.recipes.deco.tags = 'glazeEnv|glassRoom'; }, 'every facade material carries');
  bad('the patches reordered', (r) => { r.recipes.deco.tags = 'glazeEnv|litRoom|glassRoom'; }, 'every facade material carries');
  console.log(fails.length ? `\nLIT-WINDOW SELFTEST: FAIL - ${fails.length}` : '\nLIT-WINDOW SELFTEST: PASS');
  return fails.length === 0;
}

// ---------------------------------------------------------------------- CLI
const IS_MAIN = import.meta.url === `file://${process.argv[1]}`;
if (IS_MAIN && argv.includes('--selftest')) process.exit(selftest() ? 0 : 1);
if (IS_MAIN && !argv.includes('--selftest')) {
  const PORT = Number(process.env.LW_PORT ?? treePort());
  await ensureServer(PORT);
  // the CPU 2D rasteriser: see PRE_151 for why a cross-load digest needs it
  const browser = await chromium.launch(launchOptions(['--disable-accelerated-2d-canvas']));
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`); });
  const t0 = Date.now();
  // 'commit', because the page's module holds its load event for the whole run.
  await page.goto(`http://127.0.0.1:${PORT}/tools/lit-window.html`, { waitUntil: 'commit', timeout: 600000 });
  await page.waitForFunction('window.__report', null, { timeout: Number(process.env.LW_TIMEOUT ?? 1200000), polling: 250 });
  const report = await page.evaluate(() => window.__report);
  await browser.close();
  if (errors.length && !report.error) report.error = errors.join('\n');
  const checks = verdict(report);
  if (argv.includes('--json')) console.log(JSON.stringify(report, null, 1));
  console.log(`LIT WINDOW (#151) - every recipe's painting, and a wall per recipe through the real material, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  for (const c of checks) console.log(`  ${c.ok ? 'PASS' : 'FAIL'}  ${c.name}\n          ${c.detail}`);
  const failed = checks.filter((c) => !c.ok);
  console.log(`\nLIT-WINDOW: ${failed.length ? 'FAIL' : 'PASS'} - ${checks.length} checks, ${failed.length} failed`);
  process.exit(failed.length || checks.length !== CHECK_COUNT ? 1 : 0);
}
