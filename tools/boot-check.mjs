// Does the page boot? Nothing else in tools/ asks.
//
//   node tools/boot-check.mjs
//   BOOT_TIMEOUT=600 node tools/boot-check.mjs        # a loaded box
//
// WHY THIS EXISTS, AND IT IS THE CHEAPEST GATE IN THE PROJECT BY WHAT IT CATCHES. Commit fab3e2d
// added one line to district/main.js:
//
//     if (peds && furnitureProps) peds.setProps(furnitureProps);
//
// inside the top-level `await loading` block, which is evaluated before the module's later
// declarations exist. `peds` is a module-level `let`, so that read came out of the temporal dead
// zone as `ReferenceError: Cannot access 'peds' before initialization`, the init aborted,
// `window.__district` was never assigned, and the district rendered nothing at all. THREE COMMITS
// shipped on top of it. Every one of the fifteen offline gates was green the whole time, because
// not one of them loads district/main.js: they import src/ modules directly and assert numbers.
//
// The browser gates would have caught it — damage-live, ped-audit, drive-through, hero-shots —
// and they cost twelve to twenty minutes each, so a round that changes a module and runs the
// offline list is a round that does not know whether the game still starts.
//
// WHAT IT ASSERTS, and each one is a failure this project has actually had:
//
//   - not one `pageerror` or uncaught console error, from the first byte to the last frame
//   - `window.__district` exists, which is the init reaching its end
//   - `frames` ADVANCES, not merely exists: a page that assembles and then throws inside its
//     first render loop leaves the global behind with the counter stuck
//   - the renderer drew triangles, so a frame is a frame and not an empty canvas
//   - the systems the game is made of report themselves alive: crowd, fleet, mission board
//
// It is deliberately not a screenshot. What a thing looks like is tools/hero-shots.mjs at minutes
// per frame; whether it runs at all should be two minutes, and this is two minutes.
import { chromium } from 'playwright';
import { launchOptions } from './browser.mjs';
import { ensureServer } from './serve.mjs';
import { bucketSource, trisSource } from './tri-buckets.mjs';
import { luma, triangleArea, globeArea, physicalLuminance } from './globe-math.mjs';
import { CENSUS_PAGE_SRC, verdict as censusVerdict } from './hdr-census.mjs';
// #136's arithmetic as SOURCE for page.evaluate, one IIFE so the functions share a scope. globeArea (#140)
// reads the head buffer whichever kind it is, and calls triangleArea for facets.
const globeMathSource = `(() => { const luma = ${luma.toString()}; const triangleArea = ${triangleArea.toString()};\n`
  + `const globeArea = ${globeArea.toString()};\n`
  + `const physicalLuminance = ${physicalLuminance.toString()}; return { luma, triangleArea, globeArea, physicalLuminance }; })()`;

const ROOT = new URL('..', import.meta.url).pathname;
const PORT = Number(process.env.BOOT_PORT ?? 8123);
const TIMEOUT_S = Number(process.env.BOOT_TIMEOUT ?? 420);

let pass = 0, fail = 0;
const check = (name, ok, detail) => {
  if (ok) { pass++; console.log(`  ok   ${name}${detail ? '  ' + detail : ''}`); }
  else { fail++; console.log(`  FAIL ${name}  ${detail ?? ''}`); }
};

console.log('BOOT CHECK');
await ensureServer(PORT, 20000, { root: ROOT });
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });

// EVERY ERROR IS KEPT, not the first: a page that throws once per frame and a page that throws
// once at load are different faults and the count is what tells them apart.
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
// A 404 REACHES THE CONSOLE WITHOUT ITS URL, which is why the first run of this gate reported
// "the server responded with a status of 404" and could not say for what. The response hook has
// the URL, so the console line for a failed request is dropped in favour of it.
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  const t = m.text();
  if (/failed to load resource/i.test(t)) return;          // covered by the response hook
  errors.push(`console: ${t.slice(0, 200)}`);
});
const IGNORE_404 = /favicon/i;
page.on('response', (r) => {
  if (r.status() < 400) return;
  const u = r.url();
  if (IGNORE_404.test(u)) return;
  errors.push(`HTTP ${r.status()} ${u.replace(/^https?:\/\/[^/]+/, '')}`);
});
page.on('requestfailed', (r) => {
  if (/favicon/i.test(r.url())) return;
  errors.push(`request failed: ${r.url().slice(-80)} (${r.failure()?.errorText ?? '?'})`);
});

const t0 = Date.now();
await page.goto(`http://127.0.0.1:${PORT}/district/`, { waitUntil: 'domcontentloaded' });
console.log(`  dom in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

// Polled rather than waitForFunction, so a failure reports how far it got instead of a timeout.
let state = null;
const deadline = Date.now() + TIMEOUT_S * 1000;
while (Date.now() < deadline) {
  state = await page.evaluate(() => ({
    global: !!window.__district,
    frames: window.__district ? window.__district.frames : -1,
  })).catch((e) => ({ global: false, frames: -1, err: e.message }));
  if (state.frames > 2) break;
  await new Promise((r) => setTimeout(r, 4000));
}
const bootS = (Date.now() - t0) / 1000;
console.log(`  ${JSON.stringify(state)} after ${bootS.toFixed(1)} s`);

check('the page raised no error at all', errors.length === 0,
  errors.length ? `${errors.length}: ${errors.slice(0, 3).join(' | ')}` : '0');
check('window.__district exists, so init reached its end', !!state.global,
  state.err ?? `${state.global}`);
check('and frames advanced past the first', state.frames > 2, `${state.frames} frames`);

if (state.global && state.frames > 2) {
  // A FRAME IS A FRAME, not an empty canvas: a page can render happily with nothing in the
  // scene, and "it booted" would then be true and useless.
  const f0 = state.frames;
  await new Promise((r) => setTimeout(r, 6000));
  const readLive = () => page.evaluate(() => {
    const d = __district;
    return {
      frames: d.frames,
      tris: d.stats ? d.stats.sceneTriangles : (d.post ? d.post.stats.sceneTriangles : null),
      crowd: d.pedestrianPositions ? d.pedestrianPositions().length : null,
      fleet: d.trafficPositions ? d.trafficPositions().length : null,
      board: d.missionBoard ? d.missionBoard() : null,
      wreck: d.wreckReport ? d.wreckReport() : null,
      chunks: d.world ? d.world.report().chunksLoaded : null,
      // The crowd's PACKED far tier, read off the live page. crowd-bill proves the
      // arithmetic offline; this is the only place that says the running game draws
      // it, which is the "check the path from the outside" rule.
      tiers: (() => {
        const P = d.pedestrians ? d.pedestrians() : null;
        if (!P || !P._farAt) return null;
        let alive = 0;
        for (const q of P.peds) if (q) alive++;
        return { alive, nearLive: P._nearLive ?? 0, farCount: P.torsos.count,
          headCount: P.heads.count, limbCount: P.limbs.count,
          nearCount: P.nearTorsos.count };
      })(),
    };
  });
  // WAIT ON THE CROWD, NOT ON THE CLOCK. Six seconds after boot is a statement about the box: on
  // 2026-10-22 at load 12 the page had streamed 1 chunk by then, 63 people were alive and none was
  // within the near tier's reach of the camera, and "the near tier is populated here" failed on a
  // build whose earlier run that day passed it. So the read is repeated until somebody is near, under
  // a net that is a hang detector, and the line says how long it took — a near tier still empty after
  // the net is a finding, not the streamer being slow.
  let live = await readLive();
  const tCrowd = Date.now();
  while (live.tiers && live.tiers.nearLive === 0 && Date.now() - tCrowd < 300000) {
    await new Promise((r) => setTimeout(r, 5000));
    live = await readLive();
  }
  const crowdWaitS = (Date.now() - tCrowd) / 1000;
  console.log(`  ${JSON.stringify(live)} (crowd read after a further ${crowdWaitS.toFixed(1)} s)`);
  check('frames keep coming', live.frames > f0, `${f0} -> ${live.frames}`);
  check('the scene has geometry in it', live.tris === null || live.tris > 10000,
    `${live.tris} triangles`);
  check('chunks streamed in', live.chunks === null || live.chunks > 0, `${live.chunks}`);
  check('the crowd is alive', live.crowd === null || live.crowd > 0, `${live.crowd} people`);
  if (live.tiers) {
    const t = live.tiers;
    check('the far tier draws alive minus near-held, not everybody',
      t.farCount === t.alive - t.nearLive,
      `${t.farCount} drawn = ${t.alive} alive - ${t.nearLive} near`);
    check('...and its three meshes agree with each other',
      t.headCount === t.farCount && t.limbCount === t.farCount * 8,
      `torsos ${t.farCount}, heads ${t.headCount}, limbs ${t.limbCount}`);
    check('...and the near tier draws exactly the peds holding a near slot',
      t.nearCount === t.nearLive, `${t.nearCount} against ${t.nearLive}`);
    // A packing that never packs anything would pass all three above, so say whether
    // the saving is actually being taken on this page.
    check('and the near tier is populated here, so the packing is doing something',
      t.nearLive > 0, `${t.nearLive} near, saving ${t.nearLive * 616} triangles, read ${crowdWaitS.toFixed(1)} s after the first look`);
  }
  check('the fleet is alive', live.fleet === null || live.fleet > 0, `${live.fleet} cars`);
  // The jobs a player can start. A board with nothing on it is the defect the playtest round
  // found: two authored missions reachable only from the browser console.
  check('there are jobs on the board', !!live.board && live.board.available.length > 0,
    live.board ? live.board.available.join(', ') : 'no board');
  check('and none of them fired at the spawn', !!live.board && live.board.offerHere === null,
    live.board ? JSON.stringify(live.board.offerHere) : '-');
  check('the wreck ledger is clean on a fresh load',
    !!live.wreck && live.wreck.wrecks === 0 && !live.wreck.wreckedNow,
    live.wreck ? JSON.stringify(live.wreck) : '-');

  // #120: THE SCENE TARGET OF THE PAGE THAT SHIPS. tools/hdr-finite.mjs reproduces the two parked cars whose pixels
  // were not radiances and is where #120's positive controls live; nothing else reads the RUNNING game's scene target,
  // and sanitize() repairs every NaN and negative channel before the display, so no other check here could see one.
  // The wire first: the live chunk table carries src/post.js's scene ceiling, and the live parked pool's material is
  // the program with src/carbody.js's albedo clamp in it (the key was bumped with the clamp, so a program under the
  // old key would be the one without). Then a SENTINEL, not a control: the census of this boot frame's own target, at
  // whatever the spawn camera and the boot preset hold - it fails on a bad value from ANY material, and it says so
  // in its detail when it passes on an empty frame.
  {
    const h = await page.evaluate(async (censusSrc) => {
      const d = window.__district;
      const THREE = await import('/vendor/three.module.min.js');
      const chunkCeiling = THREE.ShaderChunk.opaque_fragment.includes('/* #120 scene ceiling */');
      const parkedKey = d.furniture?.parked?.material?.customProgramCacheKey?.() ?? null;
      d.post.render();
      const rt = d.post.hdr, W = rt.width, H = rt.height;
      const raw = new Uint16Array(W * H * 4);
      d.renderer.readRenderTargetPixels(rt, 0, 0, W, H, raw);
      const c = (0, eval)(censusSrc)(raw, W, H, 12);
      return { chunkCeiling, parkedKey, W, H, samples: rt.samples, census: c, filled: d.furniture?.parked?.filled ?? null };
    }, CENSUS_PAGE_SRC);
    check('#120: the live chunk table carries the scene ceiling', h.chunkCeiling === true, String(h.chunkCeiling));
    check('#120: the live parked pool compiles the program with the albedo clamp', /albedo120$/.test(h.parkedKey ?? ''), String(h.parkedKey));
    for (const v of censusVerdict(h.census, '#120 sentinel: ')) {
      check(v.name, v.ok, `${v.detail}; ${h.W}x${h.H}, ${h.samples} samples, ${h.filled} parked cars filled, finite max ${h.census.finiteMax}`);
    }
  }

/**
 * EVERY CAR IN THE SCENE IS PRICED AS A CAR.
 *
 * tools/tri-buckets.mjs buckets a mesh by walking UP to its first named ancestor, so an unnamed
 * mesh is attributed to whatever contains it. The parked pool's three shell meshes were unnamed
 * under `furniture`, and 31,500 triangles of parked car were therefore reported as `street
 * furniture + trees` by tri-breakdown and shadow-bill alike. That is not the `unnamed` row --
 * which announces itself -- it is a real bucket with a real name, and street furniture prices at
 * x1.41 (much of it distant oaks outside the sun's shadow frustum) against vehicles' x2.00. So
 * 31,500 triangles were being priced at 44,415 of the gate's units where they bill at 63,000: an
 * 18,585 error, larger than the 17,173 cross-session gate spread.
 *
 * `src/traffic.js` was given this exact fix for this exact reason and its sibling pool was left
 * armed, which is the recurring shape of defect in this repo. tri-buckets' own self-test asserts
 * the inheritance RULE and is correct; what it cannot see, having no scene, is a pool that forgets
 * to name itself. Only a gate over the live graph can, so it is here.
 *
 * THE MESH HANDLES COME FROM THE MODULES, NOT FROM A NAME OR A TRIANGLE COUNT. Searching the graph
 * for `/car/` to check that cars are named `/car/` is circular, and searching for geometries of
 * 1,050 triangles hardcodes a number that any change to the car silently breaks. Asking the pools
 * for their own meshes is neither.
 */
{
  const cars = await page.evaluate(([bSrc, tSrc]) => {
    const bucketOf = eval(`(${bSrc})`);
    const trisOf = eval(`(${tSrc})`);
    const d = window.__district;
    const pools = [];
    const park = d.furniture && d.furniture.parked;
    if (park && park.meshes) pools.push(['parked', park.meshes]);
    const tr = d.traffic && d.traffic();
    if (tr && tr.meshes) pools.push(['traffic', tr.meshes]);
    const rows = [];
    for (const [pool, meshes] of pools) {
      for (const m of meshes) {
        rows.push({ pool, name: m.name || '', bucket: bucketOf(m),
          inst: m.count ?? 0, drawn: trisOf(m.geometry, m.count ?? 0),
          // Cabin v3.1: whether this mesh's material asks for a driver (src/carbody.js CABIN_DRIVER).
          driver: !!(m.material && m.material.defines && 'CABIN_DRIVER' in m.material.defines),
          cabinOff: !!(m.material && m.material.defines && 'CAR_NO_CABIN' in m.material.defines),
          standard: !!(m.material && m.material.isMeshStandardMaterial),
          inScene: (() => { let n = m; while (n.parent) n = n.parent; return !!n.isScene; })() });
      }
    }
    return { pools: pools.map(([p]) => p), rows };
  }, [bucketSource, trisSource]);

  for (const r of cars.rows) {
    console.log(`    ${r.pool.padEnd(8)} ${(r.name || '<unnamed>').padEnd(20)} ${String(r.drawn).padStart(6)} tris` +
      ` x${r.inst}  -> ${r.bucket}`);
  }
  // BOTH SIDES NON-ZERO, three ways: both pools present, every mesh attached to the scene, and
  // triangles actually drawn. Without these, "every car mesh buckets as a vehicle" passes over an
  // empty list for the most flattering possible reason.
  check('both car pools are reachable, so the next check has something to walk',
    cars.pools.length === 2, cars.pools.join(', ') || 'none');
  check('...and every one of their meshes is in the scene graph',
    cars.rows.length > 0 && cars.rows.every((r) => r.inScene), `${cars.rows.length} meshes`);
  const drawn = cars.rows.reduce((a, r) => a + r.drawn, 0);
  check('...and they are drawing triangles, so the bucket carries weight',
    drawn > 0, `${drawn} triangles over ${cars.rows.filter((r) => r.inst > 0).length} filled meshes`);
  const stray = cars.rows.filter((r) => r.bucket !== 'vehicles');
  check('every car-pool mesh is priced as a vehicle, not as whatever contains it',
    stray.length === 0,
    stray.length ? stray.map((r) => `${r.pool}/${r.name || '<unnamed>'} -> ${r.bucket}`).join('; ')
      : `${cars.rows.length} meshes, ${drawn} triangles, all in "vehicles"`);
  // A DRIVER IN THE MOVING FLEET AND NOBODY IN THE PARKED ONE (cabin v3.1). The two pools build their
  // materials in two modules from one function, and the only difference between them is an option, so
  // this is the one place it can be read: off the meshes the pools actually draw. Only the shells with
  // a cabin are judged, by MATERIAL rather than by name - the lamp spill is a basic material with no
  // seats in it (named trafficLampSpill, which a name filter for "glow" let straight through).
  const shells = cars.rows.filter((r) => r.standard && !r.cabinOff && r.drawn > 0);
  const tr = shells.filter((r) => r.pool === 'traffic'), pk = shells.filter((r) => r.pool === 'parked');
  check('the moving fleet has a driver at the wheel and the parked cars are empty',
    tr.length > 0 && pk.length > 0 && tr.every((r) => r.driver) && pk.every((r) => !r.driver),
    `traffic ${tr.filter((r) => r.driver).length}/${tr.length} with a driver, parked ${pk.filter((r) => r.driver).length}/${pk.length}`);
}

/**
 * AND EVERY STREET LAMP IS PRICED AS A STREET LAMP (#137). The lamp pool is the third set of meshes
 * that sat unnamed under `furniture`, after the parked shells: 1,228 lamps, three InstancedMeshes
 * that are never culled and all cast, so they bill x2.00 where the furniture row they read as prices
 * x1.28. Same rule as the car pools above: the handles come from the module, and the bucket is
 * asserted only after the meshes are shown to be in the scene and drawing.
 */
{
  const lamps = await page.evaluate(([bSrc, tSrc]) => {
    const bucketOf = eval(`(${bSrc})`);
    const trisOf = eval(`(${tSrc})`);
    const f = window.__district.furniture;
    const meshes = f ? [f.poles, f.arms, f.heads].filter(Boolean) : [];
    return meshes.map((m) => ({ name: m.name || '', bucket: bucketOf(m), inst: m.count ?? 0,
      drawn: trisOf(m.geometry, m.count ?? 0), caster: !!m.castShadow,
      inScene: (() => { let n = m; while (n.parent) n = n.parent; return !!n.isScene; })() }));
  }, [bucketSource, trisSource]);
  for (const r of lamps) {
    console.log(`    lamps    ${(r.name || '<unnamed>').padEnd(20)} ${String(r.drawn).padStart(6)} tris x${r.inst}  -> ${r.bucket}`);
  }
  const lampTris = lamps.reduce((a, r) => a + r.drawn, 0);
  check('the lamp pool is reachable, in the scene and drawing, so the next check has weight',
    lamps.length === 3 && lamps.every((r) => r.inScene && r.inst > 0 && r.drawn > 0),
    `${lamps.length} meshes, ${lampTris} triangles`);
  const strayLamps = lamps.filter((r) => r.bucket !== 'street lamps');
  check('every lamp mesh is priced as a street lamp, not as the furniture that contains it',
    lamps.length > 0 && strayLamps.length === 0,
    strayLamps.length ? strayLamps.map((r) => `${r.name || '<unnamed>'} -> ${r.bucket}`).join('; ')
      : `${lamps.length} meshes, ${lampTris} triangles, all in "street lamps"`);
}

/**
 * AND THE PAGE DRAWS THE STENCIL'S CUT ZONES WITH COVERAGE (#145). tools/leaf-cover.mjs proves the
 * material, the split and the depth material on a bucket the module welds itself; what it cannot see
 * is the HOST: district/main.js builds the furniture with whatever `foliageCoverage` it passes, and
 * `?foliage=` switches it. So the wire is read off the live page: the coverage material is the one
 * the module ships (centred, with the bark rim), the buckets that carry it draw it as their second
 * group beside the shared material, and every one of them casts through the foliage depth material.
 */
{
  const fol = await page.evaluate(() => {
    const f = window.__district.furniture;
    if (!f || !f.foliageMat) return null;
    const meshes = f.propMeshes ?? [];
    const withFol = meshes.filter((m) => (Array.isArray(m.material) ? m.material.includes(f.foliageMat) : m.material === f.foliageMat));
    return {
      mode: f.foliageMat.userData.coverage, rim: f.foliageMat.userData.rim, a2c: f.foliageMat.alphaToCoverage,
      litTag: f.foliageMat.userData.litTag, noTagDefine: 'FOLIAGE_NO_LIT_TAG' in (f.foliageMat.defines ?? {}),
      buckets: meshes.length, coverageBuckets: f.coverageBuckets, withFol: withFol.length,
      paired: withFol.filter((m) => !Array.isArray(m.material) || (m.material[0] === f.propMat && m.material[1] === f.foliageMat)).length,
      depth: withFol.filter((m) => m.customDepthMaterial && m.customDepthMaterial.name === 'foliageDepth').length,
      strayDepth: meshes.filter((m) => !withFol.includes(m) && m.customDepthMaterial).length,
    };
  });
  console.log(`  foliage coverage: ${JSON.stringify(fol)}`);
  check('the page draws the stencil\'s cut zones with the coverage the module ships (#145)',
    fol && fol.mode === 'centred' && fol.rim === true && fol.a2c === true && fol.litTag === true && fol.noTagDefine === false,
    fol ? `mode ${fol.mode}, rim ${fol.rim}, alphaToCoverage ${fol.a2c}, a covered leaf's lit tag ${fol.litTag} (define off: ${!fol.noTagDefine})`
      : 'no furniture.foliageMat on the page');
  check('and every bucket that carries it pairs it with the shared material and casts through the foliage depth material',
    fol && fol.withFol > 0 && fol.withFol === fol.coverageBuckets && fol.paired === fol.withFol && fol.depth === fol.withFol && fol.strayDepth === 0,
    fol ? `${fol.withFol} of ${fol.buckets} buckets carry it (module counts ${fol.coverageBuckets}), ${fol.paired} paired, `
      + `${fol.depth} with the foliage depth material, ${fol.strayDepth} others with any custom depth` : 'absent');
}

/**
 * AND THE PAGE SHIPS #144's LEAF TRANSMISSION OFF, AND ITS SWITCH REACHES THE MATERIAL. tools/canopy-lamp.mjs
 * proves the term on a page the module builds itself; what it cannot see is the HOST: district/main.js
 * decides whether a k is passed through (`?leaf=`) and whether __district.setLeafTransmit lands on the
 * material the district draws its leaves with. So, off the live page: as booted that material carries k 0
 * on every species, a 0 uniform and no define; 'on' lands the derived per-species constant (round 2: one k per
 * species, in the uniform's LEAF_SPECIES order) and the define on THAT material and reads them back; 'demo'
 * lands round 1's one k on all three; 0 takes both off again, which is also how the arm leaves the page.
 */
{
  const lt = await page.evaluate(() => {
    const D = window.__district, f = D.furniture;
    if (!f || !f.foliageMat || !D.setLeafTransmit || !D.leafTransmit) return null;
    const read = () => ({ k: f.foliageMat.userData.transmit, u: f.foliageMat.userData.leafTransmitU.value.toArray(),
      define: 'FOLIAGE_TRANSMIT' in (f.foliageMat.defines ?? {}) });
    const boot = read(), report = D.leafTransmit();
    D.setLeafTransmit('on');
    const on = read();
    D.setLeafTransmit('demo');
    const demo = read();
    D.setLeafTransmit(0);
    return { boot, report, on, demo, off: read() };
  });
  console.log(`  leaf transmission: ${JSON.stringify(lt)}`);
  const sp = (lt && lt.report && lt.report.species) || [];
  const zero = (r) => !!r && sp.length === 3 && sp.every((s) => r.k[s] === 0) && r.u.every((v) => v === 0) && r.define === false;
  const lands = (r, want) => !!r && !!want && sp.length === 3 && sp.every((s, i) => want[s] > 0 && r.k[s] === want[s] && r.u[i] === want[s]) && r.define === true;
  check('the page ships #144\'s leaf transmission OFF: k 0 on every species, a 0 uniform and no define on the material it draws leaves with',
    lt && zero(lt.boot) && lt.report.defaultValue === 0,
    lt ? `k ${JSON.stringify(lt.boot.k)}, uniform ${JSON.stringify(lt.boot.u)}, define ${lt.boot.define}; the module's default ${lt.report.defaultValue}` : 'no switch on the page');
  check('and __district.setLeafTransmit("on") lands each species\' derived k (a different one each) and the define on that material, "demo" round 1\'s, and 0 takes both off',
    lt && lands(lt.on, lt.report.derived) && new Set(sp.map((s) => lt.report.derived[s])).size === 3
      && lands(lt.demo, Object.fromEntries(sp.map((s) => [s, lt.report.demo]))) && zero(lt.off),
    lt ? `on: k ${JSON.stringify(lt.on.k)} uniform ${JSON.stringify(lt.on.u)} define ${lt.on.define} (derived ${JSON.stringify(lt.report.derived)});`
      + ` demo: ${JSON.stringify(lt.demo.u)}; off: ${JSON.stringify(lt.off.u)} define ${lt.off.define}` : 'absent');
}

/**
 * AND THE PAGE SHIPS #150's DISPLAY RESOLVE OFF, AND ITS SWITCH REACHES EVERY MATERIAL THE DISTRICT DRAWS.
 * tools/aa-resolve.mjs proves the resolve on a page of its own, through the real PostStack and a material of every
 * route it knows; what it cannot see is the DISTRICT's own materials, which only this page builds. The resolve is
 * all or nothing - a material the census cannot vouch for turns it off for the frame - so the wire worth checking
 * is that the census over the live scene refuses nothing and that every material it found carries the define. As
 * booted: the linear resolve, one attachment, no define anywhere, none in the composite. 'display': two
 * attachments, applied, refused nothing, and after a few frames every material in the scene compiled with the
 * second output. 'linear' takes all of it off again, which is also how the arm leaves the page.
 */
{
  const read = () => page.evaluate(() => {
    const D = window.__district, post = D.post;
    let mats = 0, defined = 0;
    const seen = new Set();
    D.scene.traverse((o) => { for (const m of [].concat(o.material ?? [])) { if (!m || seen.has(m)) continue; seen.add(m); mats++; if (m.defines && 'HDR_MS_LUMA' in m.defines) defined++; } });
    const st = D.msResolve();
    return { resolve: st.resolve, attachments: st.attachments, applied: st.msApplied, census: st.census, mats, defined,
      composite: 'MS_RESOLVE' in (post.compositeMat.defines ?? {}) };
  });
  const frames = async (n) => page.evaluate(async (n) => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    for (let i = 0; i < n; i++) await frame();
  }, n);
  const boot = await read();
  let on = null, off = null;
  if (await page.evaluate(() => !!window.__district.setMsResolve)) {
    await page.evaluate(() => window.__district.setMsResolve('display'));
    await frames(3);
    on = await read();
    await page.evaluate(() => window.__district.setMsResolve('linear'));
    await frames(2);
    off = await read();
  }
  const brief = (r) => (r ? `${r.resolve}, ${r.attachments} attachment(s), applied ${r.applied}, ${r.defined} of ${r.mats} materials defined, composite ${r.composite}` : 'no switch');
  console.log(`  #150 resolve: boot ${brief(boot)}; on ${brief(on)}; off ${brief(off)}`);
  check('the page ships #150\'s display resolve OFF: the linear resolve, one attachment, no define on any material or the composite',
    boot.resolve === 'linear' && boot.attachments === 1 && boot.applied === false && boot.defined === 0 && boot.composite === false,
    brief(boot));
  check('and setMsResolve("display") applies over the live district: its census refuses none of the materials the page draws',
    on && on.applied === true && on.attachments === 2 && on.census.refused.length === 0 && on.census.materials === on.mats && on.mats >= 20,
    on ? `census ${on.census.materials} materials (${on.census.builtIn} built-in, ${on.census.shader} shader, ${on.census.coverage} coverage, `
      + `blended ${JSON.stringify(on.census.blended)}), refused ${on.census.refused.length}${on.census.refused.length ? `: ${on.census.refused.slice(0, 3).join(' | ')}` : ''}` : 'no switch');
  check('every one of them carries the define and the composite applies it; "linear" takes all of it back off',
    on && off && on.defined === on.mats && on.composite === true
      && off.resolve === 'linear' && off.attachments === 1 && off.applied === false && off.defined === 0 && off.composite === false,
    `on: ${brief(on)}; off: ${brief(off)}`);
}

/**
 * AND EACH LAMP'S LIGHT AND ITS GLOBE ARE ONE DEFINITION (#136). The globe's luminance is derived
 * from the light the LightPool places — src/streetfurniture.js LAMP_CANDELA — and the light is placed
 * by district/main.js, which is imported by no offline gate. So the wire is asserted here, off the
 * live page: every emitter the pool holds carries the module's candela, colour and reach (main.js
 * typed 900, 0xffc98a and 46 for as long as lamps have existed), there is one per lamp, and the globe
 * the page draws where it is lit is the level the module declares — its luminance read back off the
 * material and the physical one recomputed here off the head mesh's own buffer, not taken from the
 * module's report.
 *
 * #142: "WHERE IT IS LIT" IS THE STREET LAMPS' PHOTOCELL, and at the boot preset (dusk) the cell holds
 * them OFF — so the level is read at NIGHT, and the boot hour is asserted dark, both off the page's own
 * light: here the sky is the DOME's (its PMREM carries it), where tools/photocell.mjs has only the
 * HemisphereLight to read, so the two gates are two protocols for one rule. The arm goes to night and
 * comes back to the boot hour, so no later arm inherits a different one.
 */
{
  const gs = await page.evaluate(async (gmSrc) => {
    const M = eval(gmSrc);   // eslint-disable-line no-eval
    const d = window.__district, f = d.furniture, lp = d.lightPool;
    if (!f || !lp || !f.globeReport) return null;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    // The street lamps as the page has them now: the cell's reading, the switch, the globe's emitted
    // luminance, and how many of the pool's lights are on after the host's per-frame update has run.
    const lamps = () => {
      const cell = d.tod.photocellLux ? d.tod.photocellLux() : null;
      const sd = d.tod.skyDelivery();
      const e = f.headMat.emissive;
      return { preset: d.tod.presetName, cell, sky: sd, streetLampsOn: d.tod.streetLampsOn ?? null,
        lampsOn: !!d.tod.preset.lampsOn, globeLit: f.globeReport().lit,
        luminance: M.luma(e.r, e.g, e.b) * f.headMat.emissiveIntensity,
        poolActive: lp.lights.filter((l) => l.visible && l.intensity > 0).length,
        flags: d.tod.audit().implausible.filter((x) => /photocell/.test(x)) };
    };
    const bootName = d.tod.presetName;
    await frame(); await frame();
    const atBoot = lamps();
    d.setTimeOfDay('night'); await frame(); await frame(); await frame();
    const atNight = lamps();
    d.setTimeOfDay(bootName); await frame(); await frame(); await frame();
    const back = lamps();
    const rep = f.globeReport();
    const em = lp.emitters;
    const off = em.filter((e) => e.candela !== rep.candela || e.color !== rep.color || e.distance !== rep.reach);
    const Color = f.headMat.emissive.constructor;
    const lc = new Color(rep.color);
    const hg = f.heads.geometry;
    const g = M.globeArea(hg.attributes.position.array, hg.attributes.lampGlobe ? hg.attributes.lampGlobe.array : null, (x) => x > 0);
    const physical = M.physicalLuminance(rep.candela, [lc.r, lc.g, lc.b], g.meanArea);
    return { lamps: f.count, emitters: em.length, off: off.length, sample: em[0] ?? null, rep,
      physical, triangles: g.triangles, kind: g.kind, onLux: atBoot.cell ? atBoot.cell.onLux : null,
      boot: atBoot, night: atNight, back };
  }, globeMathSource);
  const lux = (v) => (v && v.cell ? v.cell.lux.toFixed(1) : '-');
  console.log(`    globes   ${gs ? `${gs.emitters} emitters for ${gs.lamps} lamps, ${gs.off} off the module's light; ` +
    `globe at night ${gs.night.luminance.toFixed(3)} nits against ${gs.physical.toFixed(1)} physical (${gs.kind}, ${gs.triangles} triangles off the buffer), ` +
    `level 1/${(gs.physical / gs.night.luminance).toFixed(1)} drawn, 1/${(1 / gs.rep.level).toFixed(1)} declared` : 'no report'}`);
  if (gs) {
    for (const [k, v] of Object.entries({ boot: gs.boot, night: gs.night, back: gs.back })) {
      console.log(`    photocell ${k.padEnd(5)} ${v.preset}: ${lux(v)} lux (sun ${v.cell ? v.cell.sun.toFixed(1) : '-'}, sky ${v.cell ? v.cell.sky.toFixed(1) : '-'} ` +
        `via ${v.sky.paths} path${v.sky.paths === 1 ? '' : 's'}, environment ${v.sky.environmentLux}), street lamps ${v.streetLampsOn ? 'ON' : 'off'}, ` +
        `cars ${v.lampsOn ? 'on' : 'off'}, globe ${v.luminance.toFixed(3)} nits, pool lights on ${v.poolActive}, flags ${v.flags.length}`);
    }
  }
  check('every lamp\'s light is the module\'s: one emitter a lamp, each at LAMP_CANDELA, its colour and its reach',
    gs && gs.lamps > 0 && gs.emitters === gs.lamps && gs.off === 0,
    gs ? `${gs.emitters} emitters, ${gs.lamps} lamps, ${gs.off} off; first ${JSON.stringify(gs.sample)} against ` +
      `${gs.rep.candela} cd ${gs.rep.color} ${gs.rep.reach} m` : 'no report');
  check('and the globe the page draws where its photocell lights it (night) is the module\'s level of the physical luminance off the buffer',
    gs && gs.night.streetLampsOn === true && gs.physical > 0 && Math.abs(gs.night.luminance / (gs.rep.level * gs.physical) - 1) < 1e-4,
    gs ? `drawn ${gs.night.luminance.toFixed(4)} nits, declared ${(gs.rep.level * gs.physical).toFixed(4)}, street lamps ${gs.night.streetLampsOn}` : 'no report');
  // #142, the page's side of tools/photocell.mjs: the sky through the DOME, one path, and the margin.
  const b = gs && gs.boot;
  check('#142: at the boot hour (dusk) the page\'s photocell reads the dome\'s sky, one path, at least x10 its 1.5 fc turn-on',
    !!b && b.preset === 'dusk' && !!b.cell && b.cell.lux >= 10 * b.cell.onLux && b.sky.paths === 1 && b.sky.environmentLux > 0 &&
      Math.abs(b.cell.sky - b.sky.totalLux) < 1e-6,
    b && b.cell ? `${b.cell.lux.toFixed(1)} lux = sun ${b.cell.sun.toFixed(1)} + sky ${b.cell.sky.toFixed(1)} (environment ${b.sky.environmentLux}, ` +
      `${b.sky.paths} path), x${(b.cell.lux / b.cell.onLux).toFixed(1)} the turn-on` : 'no photocell on the page');
  check('...and holds every street lamp off there while the cars\' lamps stay on: globes dark, no pool light lit, no audit flag',
    !!b && b.streetLampsOn === false && b.globeLit === false && b.luminance === 0 && b.poolActive === 0 && b.flags.length === 0 && b.lampsOn === true,
    b ? `street lamps ${b.streetLampsOn}, globe ${b.luminance} nits, pool lights on ${b.poolActive}, flags ${JSON.stringify(b.flags)}, cars ${b.lampsOn}` : '-');
  check('...lights them at night on the page (the pool lit by the host\'s own per-frame update), and is dark again back at the boot hour',
    !!gs && gs.night.streetLampsOn === true && gs.night.poolActive > 0 && gs.night.flags.length === 0 &&
      gs.back.preset === gs.boot.preset && gs.back.streetLampsOn === false && gs.back.poolActive === 0 && gs.back.luminance === 0,
    gs ? `night: ${gs.night.poolActive} pool lights at ${lux(gs.night)} lux; back at ${gs.back.preset}: ${gs.back.poolActive} lit, globe ${gs.back.luminance}` : '-');
}

/**
 * THE LAMPS' SHADOW UNDER EVERY CAR (#141). src/carcontact.js is ONE InstancedMesh that the HOST feeds
 * every frame from every pool and switches with the lamps. tools/shadow-floor.mjs proves the module
 * offline — the footprint inside each body's sill, the profile, one per live car, hidden until lit —
 * and nothing offline loads district/main.js, so the two wires are here: the lamps switch it, and
 * every pool's live cars reach it. Asserted at the boot hour and across a round trip through noon,
 * back to the preset this page booted in, so no later arm inherits a different hour.
 */
{
  const cc = await page.evaluate(async ([bSrc]) => {
    const bucketOf = eval(`(${bSrc})`);
    const d = window.__district;
    if (!d.carContact || !d.carContactReport) return null;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const count = () => {
      let parked = 0, fleet = 0;
      const pk = d.furniture && d.furniture.parked;
      if (pk && pk.meshes) for (const m of pk.meshes) parked += m.count;
      const tr = d.traffic && d.traffic();
      if (tr && tr.meshes) for (const m of tr.meshes) fleet += m.count;
      return { parked, fleet, pursuit: d.pursuitReport ? d.pursuitReport() !== null : null };
    };
    const boot = d.tod.presetName;
    await frame(); await frame();
    const lamps0 = !!d.tod.preset.lampsOn;
    const r0 = d.carContactReport(); const c0 = count();
    const m = d.carContact.mesh;
    let n = m; while (n.parent) n = n.parent;
    d.setTimeOfDay('noon'); await frame(); await frame();
    const rNoon = d.carContactReport();
    d.setTimeOfDay(boot); await frame(); await frame();
    const r1 = d.carContactReport(); const c1 = count();
    // AND THE SUN'S MAP AS tools/shadow-floor.mjs PRICED IT. That gate reads the light off a
    // TimeOfDay it builds itself; this is the page's own light, after the host has had its say, and
    // the two things the floor-pan argument stands on: PCF (VSM would draw FRONT faces and put the
    // roof in the map over the road, not the floor) and car materials that leave shadowSide alone.
    const THREE = await import('/vendor/three.module.min.js');
    const sh = d.tod.sun.shadow;
    const carMats = [];
    const pk = d.furniture && d.furniture.parked;
    if (pk && pk.meshes) for (const mm of pk.meshes) carMats.push(mm.material);
    const tr = d.traffic && d.traffic();
    if (tr && tr.meshes) for (const mm of tr.meshes) carMats.push(mm.material);
    if (d.car && d.car.bodyMesh) carMats.push(d.car.bodyMesh.material);
    const sun = { bias: sh.bias, normalBias: sh.normalBias, pcfSoft: d.renderer.shadowMap.type === THREE.PCFSoftShadowMap,
      carMats: carMats.length, frontSide: carMats.every((mt) => mt && mt.side === THREE.FrontSide && mt.shadowSide == null) };
    // ROUND 2: THE SHEETS. Every caster in the signage bucket casts with src/sheetshadow.js's depth
    // material — the module's own instance, not one that looks like it — at the module's constants, and
    // the facade trim does not (the push on the trim was measured and refused). The lists are counted
    // so "every signage caster" cannot pass over an empty one.
    const SS = await import('/src/sheetshadow.js');
    const DN = await import('/src/daynight.js');
    const sheetMat = SS.sheetDepthMaterial();
    const sheets = { signage: 0, signageSheet: 0, trim: 0, trimSheet: 0, other: 0 };
    d.scene.traverse((o) => {
      if (!o.isMesh || !o.castShadow) return;
      const b = bucketOf(o), isSheet = o.customDepthMaterial === sheetMat;
      if (b === 'signage') { sheets.signage++; if (isSheet) sheets.signageSheet++; }
      else if (b === 'facade trim (near LOD)') { sheets.trim++; if (isSheet) sheets.trimSheet++; }
      else if (isSheet) sheets.other++;
    });
    const u = sheetMat.userData.sheet && sheetMat.userData.sheet.uniforms;
    sheets.uniforms = u ? { K: u.uSheetK.value, cos: u.uSheetCos.value, nb: u.uSheetNB.value, map: u.uSheetMap.value } : null;
    sheets.module = { K: SS.SHEET_TEXELS, cos: SS.SHEET_COS };
    sheets.sun = { map: sh.mapSize.x, half: sh.camera.right, nb: sh.normalBias, bias: sh.bias };
    sheets.declared = { map: DN.SUN_SHADOW.mapSize, half: DN.SUN_SHADOW.half, nb: DN.SUN_SHADOW.normalBias, bias: DN.SUN_SHADOW.bias };
    return { boot, back: d.tod.presetName, lamps0, r0, c0, rNoon, r1, c1, inScene: !!n.isScene,
      bucket: bucketOf(m), cast: m.castShadow, depthWrite: m.material.depthWrite, sun, sheets };
  }, [bucketSource]);
  console.log(`  car contact: ${JSON.stringify(cc)}`);
  check('the footprint under the cars is on the page, casts nothing, writes no depth, and is its own bucket',
    !!cc && cc.inScene && cc.cast === false && cc.depthWrite === false && cc.bucket === 'contact shadows',
    cc ? `in scene ${cc.inScene}, cast ${cc.cast}, depthWrite ${cc.depthWrite}, "${cc.bucket}"` : 'no carContact on the page');
  // BOTH SIDES NON-ZERO: both pools have cars, or "one footprint per car" passes over an empty list.
  const want0 = cc ? cc.c0.parked + cc.c0.fleet + 1 : -1;
  // #142: `lampsOn` is the CARS' switch now; the street lamps are off at dusk by their photocell, and the
  // footprint stays on with the cars — under a car at dusk it is the sky the floor pan blocks.
  check('at the boot hour the cars\' lamps are lit (lampsOn, not the street lamps\' photocell) and the host feeds it every parked car, every fleet car and the player\'s',
    !!cc && cc.lamps0 && cc.r0.visible && cc.c0.parked > 0 && cc.c0.fleet > 0 && cc.c0.pursuit === false &&
      cc.r0.placed === want0,
    cc ? `${cc.boot}: lamps ${cc.lamps0}, visible ${cc.r0.visible}, placed ${cc.r0.placed} for ${cc.c0.parked} parked + ${cc.c0.fleet} fleet + 1` : '-');
  check('the page\'s sun is the one shadow-floor priced: bias 0, normalBias 0.06, PCF, car bodies FrontSide with no shadowSide',
    !!cc && cc.sun.bias === 0 && cc.sun.normalBias === 0.06 && cc.sun.pcfSoft && cc.sun.carMats >= 4 && cc.sun.frontSide,
    cc ? JSON.stringify(cc.sun) : '-');
  const sx = cc && cc.sheets;
  check('every signage caster casts as a SHEET, with the module\'s own depth material, and no trim or other caster does',
    !!sx && sx.signage >= 2 && sx.signageSheet === sx.signage && sx.trim >= 1 && sx.trimSheet === 0 && sx.other === 0,
    sx ? `signage ${sx.signageSheet}/${sx.signage}, trim ${sx.trimSheet}/${sx.trim}, other ${sx.other}` : '-');
  check('and the sheet push is the one shadow-floor priced: the module\'s K and clamp, the sun\'s own map and normalBias',
    !!sx && !!sx.uniforms && sx.uniforms.K === sx.module.K && sx.uniforms.cos === sx.module.cos && sx.module.K > 0 &&
      sx.uniforms.map === sx.sun.map && sx.uniforms.nb === sx.sun.nb && sx.sun.map === sx.declared.map &&
      sx.sun.half === sx.declared.half && sx.sun.nb === sx.declared.nb && sx.sun.bias === sx.declared.bias,
    sx ? JSON.stringify({ u: sx.uniforms, module: sx.module, sun: sx.sun }) : '-');
  check('by day it draws nothing, and back at the boot hour it draws every car again',
    !!cc && cc.rNoon.visible === false && cc.rNoon.triangles === 0 && cc.r1.visible === true && cc.back === cc.boot &&
      cc.r1.placed === cc.c1.parked + cc.c1.fleet + 1,
    cc ? `noon visible ${cc.rNoon.visible} (${cc.rNoon.triangles} tris), ${cc.back} visible ${cc.r1.visible}, placed ${cc.r1.placed}` : '-');
}


/**
 * WHAT THE HUD IS ACTUALLY FED, which only this gate can see.
 *
 * `composeWanted`, `composeLaw` and the marker set are gated offline — wanted-test walks the
 * composers and hud-cue walks the canvas — and NEITHER can see the twenty lines of
 * district/main.js that join them up. That is the same blind spot this whole file exists for: the
 * wanted meter itself sat unfed for a whole round with `setWanted()` exported and nothing calling
 * it, and two playtesters reported crime showing them nothing while every offline gate was green.
 *
 * So this asserts the wiring and nothing else: a crime reported through the page's own hook has to
 * arrive in `hud().state` within a frame or two of the game's real loop.
 */
{
  const hudLive = await page.evaluate(async () => {
    const d = __district;
    const step = async (n) => {
      const from = d.frames;
      // Wait on the game's OWN counter, not on a timer: headless SwiftShader runs well under
      // 1 fps here and a fixed sleep would read the frame before the feed.
      for (let i = 0; i < 400 && d.frames < from + n; i++) {
        await new Promise((r) => setTimeout(r, 250));
      }
      return d.frames >= from + n;
    };
    /**
     * THE OBJECTIVE IS READ AS THE PAGE DRAWS IT, off the two DOM elements, not off the state.
     * `objective` can be `{ text, distance }` — the law tenant's distance lives there so that a
     * running mission's subtitle cannot delete it — and this arm read the state object and
     * stringified it to `[object Object]`. Reading the elements is also strictly better: it is
     * what a player sees, and it covers `_syncText` as well as the composer.
     */
    const snap = () => {
      const s = d.hud().state;
      const h = d.hud();
      const text = h.elObjText ? h.elObjText.textContent : '';
      const dist = h.elObjDist ? h.elObjDist.textContent : '';
      return { wanted: s.wanted, flash: s.wantedFlash, evade: +Number(s.evade).toFixed(3),
        note: s.wantedNote, objective: dist ? `${text} — ${dist}` : text,
        objDist: dist, subtitle: h.elSub ? h.elSub.textContent : s.subtitle,
        markers: (s.markers ?? []).map((m) => m.kind).sort(),
        waypoint: !!s.waypoint };
    };
    d.setMode('car');
    d.clearWanted('boot-check');
    const advanced = await step(2);
    const clean = snap();
    // A crime at the car's own position, through the page's hook. `pedestrianHit` is the one that
    // arms a scene, which is the half of this that had an 85 m deadline and no words.
    const at = { x: d.vehicle.position.x, z: d.vehicle.position.z };
    d.reportCrime('pedestrianHit', { at });
    // Four frames, not two: the first raises the level and asks the pursuit layer for a unit, and
    // the blip is read out of that unit's instance matrix, which PursuitUnits writes on its own
    // update. Waiting on the game's counter rather than a timer, so this is frames and not seconds.
    await step(4);
    const charged = snap();
    const w = d.wantedReport();
    return { advanced, clean, charged, stars: w.stars,
      scene: w.hud ? w.hud.scene !== null : null, notice: w.hud ? w.hud.notice : null,
      mode: d.mode };
  });
  console.log(`  clean:   ${JSON.stringify(hudLive.clean)}`);
  console.log(`  charged: ${JSON.stringify(hudLive.charged)}`);
  check('the page advanced frames for this arm, so it read a live feed rather than frame zero',
    hudLive.advanced, `${hudLive.advanced}`);
  // The marker set. `markers` was `missionHud ? null : offerMarkers` and this is the pipeline that
  // replaced it; with no mission running, the board's two jobs are the blips.
  check('the minimap is fed blips on the live page',
    hudLive.clean.markers.length > 0, hudLive.clean.markers.join(', ') || 'none');
  check('and a waypoint to steer by', hudLive.clean.waypoint, `${hudLive.clean.waypoint}`);
  // KNOWN-BAD: with no crime reported the wanted fields have to be quiet, or every check below
  // passes for a HUD that says the same thing whatever happens.
  check('KNOWN-BAD: a clean record feeds the meter nothing',
    hudLive.clean.wanted === 0 && hudLive.clean.note === null && hudLive.clean.evade === 0,
    JSON.stringify(hudLive.clean));
  check('a crime reported through the page raises the meter',
    hudLive.charged.wanted > 0 && hudLive.charged.wanted === hudLive.stars,
    `${hudLive.charged.wanted} against wantedReport's ${hudLive.stars}`);
  check('and gives it words, which is the whole of this finding',
    typeof hudLive.charged.note === 'string' && hudLive.charged.note.length > 0,
    `${hudLive.charged.note}`);
  /**
   * THE LAW TENANT TAKES THE BAND OFF THE OFFER, which is the priority order working in the page
   * and not only in `composeBand`'s unit test.
   *
   * It is the STOPPED line, and that is correct: the car is parked at the spawn, so `playerVel` is
   * zero and the scene is discharged on the frame it arms — a driver who is stationary at the
   * moment of impact HAS stopped at the scene. wanted-test §21 records the same trap costing it a
   * whole worthless sweep, and §23 drives the moving case at 60 Hz offline, where an approach run
   * is affordable. Both lines come from the one tenant down this one path, so what this arm owes
   * is that the path carries them.
   */
  const LAW_LINES = ['STOP AT THE SCENE', 'STOPPED AT THE SCENE'];
  check('the scene of the injury takes the objective band off the job on offer',
    LAW_LINES.some((l) => hudLive.charged.objective.startsWith(l))
    && hudLive.charged.objective !== hudLive.clean.objective,
    `${hudLive.clean.objective} -> ${hudLive.charged.objective} / ${hudLive.charged.subtitle}`);
  check('and it carries a subtitle of its own, not the offer\'s',
    typeof hudLive.charged.subtitle === 'string'
    && hudLive.charged.subtitle !== hudLive.clean.subtitle, `${hudLive.charged.subtitle}`);
  /**
   * AND THE POLICE ARE ON THE MINIMAP. `MARKER_STYLE.enemy` was defined in src/hud.js and the
   * string 'enemy' appeared nowhere else in the tree, so a five-star chase with eight units
   * spawning 150-470 m out showed nothing. This is the only place in the project that can say a
   * running unit reaches the map, because the harness has no pursuit layer at all.
   */
  check('a unit that spawned is drawn on the minimap',
    hudLive.charged.markers.includes('enemy'),
    hudLive.charged.markers.join(', ') || 'none');
  check('KNOWN-BAD: and there was no such blip before the crime',
    !hudLive.clean.markers.includes('enemy'), hudLive.clean.markers.join(', '));
  check('the module agrees a scene is live, so the band is not saying so on its own',
    hudLive.scene === true, `${hudLive.scene}`);
  // Leave the page as it was found: later arms place and respawn the car and a live wanted level
  // would follow them around.
  await page.evaluate(() => __district.clearWanted('boot-check'));
}

/**
 * THE RESPAWN LOOP BREAKER, which only this gate can see. `respawnCar` lives in district/main.js
 * and no offline gate imports that file: `tools/mutation-sweep.mjs` disabled the breaker outright
 * and all sixteen offline gates, playtest --selftest AND this gate passed, because nothing here
 * asked it anything.
 *
 * It is driveable from the page without a crash. Two respawns from one place must trip it: the
 * second candidate lands within LOOP_R of the first entry in the history, so the district's own
 * spawn is used instead and `loopsBroken` rises. That is the whole rule, and the reason it exists
 * is a site at (518,77) that wrecked a car every 9.6 s for ever.
 */
{
  const loop = await page.evaluate(async () => {
    const d = __district;
    const before = d.wreckReport();
    // Somewhere on the road network, so `nearestOn` gives a candidate at all.
    d.setMode('car');
    d.placeAt(518, 77, 0);
    const a = d.respawnCar();
    const mid = d.wreckReport();
    // Straight back to the same place: the next candidate is the one just used.
    d.placeAt(518, 77, 0);
    const b = d.respawnCar();
    const after = d.wreckReport();
    return { before, a, mid, b, after, spawn: { x: d.district.meta.spawn.x, z: d.district.meta.spawn.z } };
  });
  console.log(`  respawn from (518,77) twice: ${JSON.stringify(loop.a)} then ${JSON.stringify(loop.b)}`);
  console.log(`  loopsBroken ${loop.before.loopsBroken} -> ${loop.mid.loopsBroken} -> ${loop.after.loopsBroken}` +
    `, district spawn (${loop.spawn.x.toFixed(0)}, ${loop.spawn.z.toFixed(0)})`);
  check('a respawn puts the car somewhere', !!loop.a && Number.isFinite(loop.a.x),
    JSON.stringify(loop.a));
  check('the first respawn is not treated as a loop', loop.mid.loopsBroken === loop.before.loopsBroken,
    `${loop.before.loopsBroken} -> ${loop.mid.loopsBroken}`);
  check('but a second from the same place is, so the breaker fires',
    loop.after.loopsBroken > loop.mid.loopsBroken,
    `${loop.mid.loopsBroken} -> ${loop.after.loopsBroken}`);
  check('and the replacement goes to the district spawn instead of back into the loop',
    Math.hypot(loop.b.x - loop.spawn.x, loop.b.z - loop.spawn.z) < 1.5,
    `(${loop.b.x}, ${loop.b.z}) against the spawn (${loop.spawn.x.toFixed(1)}, ${loop.spawn.z.toFixed(1)})`);
  check('the two respawns went to different places, so the arm is not comparing one to itself',
    Math.hypot(loop.a.x - loop.b.x, loop.a.z - loop.b.z) > 1,
    `${Math.hypot(loop.a.x - loop.b.x, loop.a.z - loop.b.z).toFixed(1)} m apart`);
}
}


/**
 * A PICKUP FIRES ONLY WHEN THE PLAYER HAS STOPPED, AND THE HOST HAS TO SUPPLY THE SPEED.
 *
 * `MissionBoard.pickupAt` is gated offline in `mission-test` §13 and end to end in
 * `playtest --selftest` §5b. What neither can see is `district/main.js`'s one wire: the planar
 * speed of whatever the player is moving as, read off the car when driving and off the person on
 * foot. A host that passes nothing gets a TypeError rather than a conscription — which this
 * page's own `pageerror` check would catch, but only on a frame where the player is inside a
 * pickup, and the spawn is 30.0 m outside the nearest one. So the frame has to be made.
 *
 * THE VELOCITY IS SET DIRECTLY RATHER THAN DRIVEN, and that is a statement about what this arm
 * is for. It asks whether the HOST passes a speed at all and whether the refusal reaches the band;
 * HOW BIG the margin is belongs offline, where `mission-test` §13 tests the threshold itself and
 * `playtest --selftest` §5b refuses a real 37 km/h arrival. Driving 353 m to the pickup here would
 * be wall minutes at 0.133 s of sim per rendered frame. `vehicle.speed` is a getter over
 * `velocity`, so one assignment is the whole setup, and the physics step that runs before the offer
 * pass carries it into `pickupAt`.
 *
 * SO THE SPEED IS THE SMALLEST ONE THAT PROVES THE WIRE: x2 the board's own threshold, which is
 * also UNDER src/damage.js's 2.2 m/s free-contact threshold. The first version used x8 and was a
 * lesson rather than a measurement — 8 m/s for 40 frames is 42 m of travel, the car left the ring
 * before it stopped, and on the way it struck a pedestrian. That charged a crime, which put a
 * `status` notice over the band, AND spent `chargeVictim`'s 20 s window on an id the run-over arm
 * needs: boot-check went from 3 failures to 9, six of them in three later arms this one had
 * disturbed. CLAUDE.md records the same thing from the other direction — an arm finding "56
 * run-overs and every one a REPEAT" because an earlier arm had parked on a populated street.
 * **An arm that perturbs the page is a dirty tree for every arm after it.** At x2 the car covers
 * 0.45 m in total and touches nothing.
 *
 * AND THE BRAKE GOES THROUGH `setAutopilot`, not `setControls`. The page reads its own input every
 * frame and overwrites whatever an outside caller wrote, so 40 frames of `v.setControls({brake:1})`
 * took 8.01 m/s to 6.88 — which reads as a car that will not stop and is a harness that is not
 * driving it. The wedged arm two sections down already used the hook, with a comment, and this is
 * the file's own recurring shape: patching one arm and not its sibling.
 *
 * MOVING FIRST, because at rest in a pickup the mission fires on the very next frame and there
 * would be nothing left to refuse.
 *
 * TWO INSTRUMENT ERRORS, both from this arm's own first run, and both accused a build that works:
 *
 *   - `missionReport().mission` IS NOT "a mission is running". `MissionRunner` keeps the mission
 *     reference after it ends and moves the OUTCOME, so the arm read "marlin-street" as its
 *     before-state and its after-state and reported the drive-by as having started a mission. The
 *     signal is `missionBoard().starts`, which the host increments ONLY when a pickup fires — the
 *     quantity under test — and the stop arm checks the outcome as well, since a start the runner
 *     does not accept would leave it anything but `running`.
 *   - THE ARM RAN AFTER ANOTHER ARM HAD ENDED A MISSION, and `ended` sits above `offer` in
 *     BAND_ORDER, so the offer line could not show whatever it said. The band read "MISSION
 *     ABORTED / Marlin Street — you were arrested" — a correct band for a page carrying a 6 s
 *     end-of-mission hold, and nothing at all about the pickup. Hence the position: BEFORE the
 *     bust arm, which is the first thing in this file to start a mission. The arm leaves
 *     `marlin-street` RUNNING rather than aborting it, because district/main.js clears
 *     `missionEnd` when a pickup fires and an abort here would hand the next arm the hold this
 *     one just tripped over.
 */
{
  const pick = await page.evaluate(async () => {
    const d = __district;
    const v = d.vehicle;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const read = () => {
      const h = d.hud();
      return { obj: h.elObjText ? h.elObjText.textContent : '',
        sub: h.elSub ? h.elSub.textContent : '' };
    };
    /**
     * PLANAR, BECAUSE THAT IS THE SIGNAL THE RULE READS, and this arm used to read `v.speed` —
     * `velocity.length()`, which includes the vertical. It caught the host's own confusion about
     * that on the run it was fixed: the arm reported "braked to 1.261 m/s" and FAILED its own
     * "the brake did it" check on a frame where the pickup had CORRECTLY fired, because the
     * planar speed was under 1.0 and 0.26 m/s of it was the suspension. The rule was right and
     * the arm was quoting a different quantity. See `focusSpeedNow` in district/main.js for the
     * measurement that bounds it (0.0000 m/s apart in ordinary driving, 1.82 after a teleport).
     */
    const planar = () => Math.hypot(v.velocity.x, v.velocity.z);
    d.setMode('car');
    d.clearWanted('boot-check');
    d.setBodyCollision(false);
    const board = d.missionBoard();
    const starts0 = board.starts;
    const refused0 = board.refusedMoving;
    const at = board.markers.find((m) => m.id === 'marlin-street');
    d.placeAt(at.x, at.z, 0);
    const from = { x: v.position.x, z: v.position.z };
    // The brake, through the hook the page does not overwrite. Held for the whole arm: the first
    // frame still reads the velocity set below, because the physics has not yet shed it.
    d.setAutopilot(() => v.setControls({ throttle: 0, brake: 1, steer: 0, handbrake: false }));
    v.velocity.set(0, 0, -board.stopMs * 2);
    await frame();
    const moving = { ...read(), ...d.bandReport(), speed: planar(),
      started: d.missionBoard().starts - starts0,
      offerLine: d.missionBoard().offerLine,
      refused: d.missionBoard().refusedMoving - refused0 };
    let frames = 0;
    for (let i = 0; i < 40 && d.missionBoard().starts === starts0; i++) {
      await frame();
      frames++;
    }
    const stopped = { ...read(), ...d.bandReport(), speed: planar(),
      started: d.missionBoard().starts - starts0, running: d.missionReport().mission ?? null,
      outcome: d.missionReport().outcome, frames };
    d.setAutopilot(null);
    const travelled = Math.hypot(v.position.x - from.x, v.position.z - from.z);
    return { moving, stopped, stopMs: board.stopMs, at, travelled,
      // What this arm must NOT have done to the page, for the three arms below that need a
      // pristine crowd and an unspent victim window.
      stars: d.wantedReport().stars };
  });
  console.log(`  pickup at (${pick.at.x}, ${pick.at.z}), threshold ${pick.stopMs} m/s:`);
  console.log(`    at ${pick.moving.speed.toFixed(2)} m/s: screen "${pick.moving.obj}" / `
    + `"${pick.moving.sub}" (band "${pick.moving.from}"), offer tenant "`
    + `${pick.moving.offerLine ? pick.moving.offerLine.subtitle : '(none)'}", `
    + `started ${pick.moving.started}`);
  console.log(`    braked to ${pick.stopped.speed.toFixed(3)} m/s over ${pick.stopped.frames} `
    + `frames: "${pick.stopped.obj}" / "${pick.stopped.sub}", `
    + `${pick.stopped.started} start -> ${pick.stopped.running} (${pick.stopped.outcome})`);
  check('KNOWN-BAD: the car really was moving through the pickup, or this arm proves nothing',
    pick.moving.speed >= pick.stopMs, `${pick.moving.speed.toFixed(2)} m/s against ${pick.stopMs}`);
  check('driving through a pickup does not start the mission', pick.moving.started === 0,
    `${pick.moving.started} starts, ${pick.moving.refused} refused frames`);
  /**
   * TWO CHECKS AND NOT ONE, because the screen's subtitle and the offer's subtitle are different
   * quantities whenever a `status` tenant yields the objective down to the offer — src/hud.js's
   * own rule, and correct. The first version asserted the SCREEN and failed over a build that
   * works: `placeAt` re-seeds the crowd around the camera and (19, -6) is authored as a pickup
   * with "the crowd already around it", so the teleport is a contact and the band read
   * "MARLIN STREET / PEDESTRIAN STRUCK — nobody saw it" — the offer owning the objective with a
   * notice holding the subtitle, which is exactly what that rule is for. So: the tenant wins the
   * band, AND its own line carries the instruction.
   */
  check('the offer tenant wins the objective band while the pickup is refusing',
    pick.moving.from === 'offer',
    `band "${pick.moving.from}": "${pick.moving.obj}" / "${pick.moving.sub}"`);
  check('and the host composes the instruction, not just the module',
    !!pick.moving.offerLine && pick.moving.offerLine.subtitle === 'stop to start'
      && pick.moving.offerLine.ownSubtitle === true,
    `offer tenant ${JSON.stringify(pick.moving.offerLine)}`);
  check('stopping in it does start the mission', pick.stopped.started === 1
    && pick.stopped.running === 'marlin-street' && pick.stopped.outcome === 'running',
    `${pick.stopped.started} starts -> ${pick.stopped.running} (${pick.stopped.outcome}) `
    + `after ${pick.stopped.frames} frames`);
  check('and it was the brake that did it, not the frame budget', pick.stopped.frames < 40
    && pick.stopped.speed < pick.stopMs,
    `${pick.stopped.frames} frames to ${pick.stopped.speed.toFixed(3)} m/s`);
  /**
   * AND THE ARM LEAVES THE PAGE ALONE, which is a check rather than a hope: the x8 first version
   * drove 42 m through the crowd and broke six checks in three later arms. Under 2 m of travel and
   * no wanted level is the state those arms are entitled to.
   */
  check('the arm stayed inside the ring and charged nothing, so no later arm inherits it',
    pick.travelled < 2 && pick.stars === 0,
    `${pick.travelled.toFixed(2)} m travelled, ${pick.stars}*`);
}

/**
 * BEING BUSTED, WHICH ONLY THIS GATE CAN SEE END TO END. src/wanted.js owns the clock and
 * wanted-test §25 owns that; tools/playtest carries its own copy of the host wiring and §8 owns
 * that. What lives ONLY in district/main.js is this: the `busted` listener that takes the mission,
 * `bustWatch`'s fade, and the `respawnCar()` that hands the car back repaired. No offline gate
 * imports that file — `charge-window` and `loop-breaker` in mutation-sweep are the same lesson.
 *
 * THE CLOCK IS DRIVEN THROUGH THE MODULE RATHER THAN BY WAITING FOR THE FLEET. Being caught for
 * real takes about 16 s of sim from four stars, and this page renders through SwiftShader at about
 * one frame a second, so waiting for six pursuit cars to converge would be a ten-minute gate. The
 * host's own `held` geometry is checked separately below, off `notHonoured`.
 */
{
  const bust = await page.evaluate(async () => {
    const d = __district;
    const before = d.bustReport();
    const respawns0 = d.wreckReport().respawns;
    d.setMode('car');
    d.placeAt(-327.8, 63.3, 0);
    d.startMission('marlin-street');
    d.reportCrime('officerDown', { at: { x: -327.8, z: 63.3 } });
    const notHonoured = d.wantedReport().notHonoured.slice();
    const fleet = d.wantedReport().fleet;
    const holdR = fleet ? fleet.holdR : null;
    // The module's published reach, the walk wire, and the number the HOST actually uses —
    // the same `??` chain the frame loop runs, evaluated here so the two cannot disagree
    // silently. See the checks below.
    const reachR = fleet ? fleet.reachR : null;
    const footPath = fleet ? fleet.footPath : null;
    const hostReach = d.pursuitReach ? d.pursuitReach() : null;
    // Hurt the car, so "it came back repaired" has two different numbers in it.
    const hurt = d.damage.impact({ dv: 9, kind: 'wall', dirX: 0, dirZ: 1, speed: 9 });
    const healthBefore = d.damage.health;
    // The clock, driven straight at the module: BUST_HOLD_S of held-and-stopped.
    const at = { x: -327.8, z: 63.3, held: true, seen: true };
    const seen = [];
    for (let i = 0; i < 40; i++) {
      d.wanted.update(0.2, at);
      const bi = d.wanted.hudState().bustIn;
      if (bi != null) seen.push(+bi.toFixed(2));
      if (d.bustReport().busts > before.busts) break;
    }
    const fired = d.bustReport();
    const missionAfter = d.missionReport ? d.missionReport().outcome : null;
    // And the fade, which needs real frames. timeScale is the harness hook for exactly this.
    d.setTimeScale(40);
    const f0 = d.frames;
    const t1 = Date.now();
    while (d.bustReport().released === fired.released && Date.now() - t1 < 25000) {
      await new Promise((r) => requestAnimationFrame(() => r()));
    }
    d.setTimeScale(1);
    return { before, respawns0, notHonoured, holdR, reachR, footPath, hostReach,
      fleet, healthBefore, hurt: hurt.applied, seen,
      fired, after: d.bustReport(), missionAfter, health: d.damage.health,
      frames: d.frames - f0, wreck: d.wreckReport() };
  });
  console.log(`  held stopped: countdown ${bust.seen.slice(0, 3).join(' -> ')} ... ` +
    `${bust.seen.slice(-1)[0]}, busts ${bust.before.busts} -> ${bust.fired.busts}`);
  console.log(`  mission ${bust.missionAfter}, released ${bust.fired.released} -> ` +
    `${bust.after.released} after ${bust.frames} frames, health ` +
    `${bust.healthBefore.toFixed(3)} -> ${bust.health.toFixed(3)}`);
  console.log(`  notHonoured ${JSON.stringify(bust.notHonoured)}, fleet holdR ${bust.holdR}`);
  check('the page can be busted at all, which nothing in the shipped game could do',
    bust.fired.busts === bust.before.busts + 1,
    `${bust.before.busts} -> ${bust.fired.busts}`);
  check('the countdown was readable off the module while it ran',
    bust.seen.length > 3 && bust.seen[0] > bust.seen[bust.seen.length - 1],
    bust.seen.join(' '));
  check('the host takes the mission for it, which is what being busted costs',
    bust.missionAfter === 'aborted', `${bust.missionAfter}`);
  check('KNOWN-BAD: the car was damaged first, so the repair is two different numbers',
    bust.hurt === true && bust.healthBefore < 1, `${bust.healthBefore.toFixed(3)}`);
  check('and the fade ends with the car back and repaired',
    bust.after.released === bust.fired.released + 1 && bust.health === 1,
    `released ${bust.after.released}, health ${bust.health.toFixed(3)}`);
  /**
   * A DELTA, NOT A LEVEL, and the first version could not fail. It asserted `respawns > 0`, and the
   * loop-breaker arm above calls `respawnCar()` twice in the same page load — so the count was
   * already 2 before the bust and the check passed whatever the release did. A blind mutation
   * reviewer named it along with the other half: `bustStats.released++` runs BEFORE `respawnCar()`,
   * so "released rose" is not evidence the respawn ran either.
   *
   * The delta across the fade is what says this release went through the same code path as a
   * wreck's, which is the claim: one respawn, not two and not none.
   */
  console.log(`  respawns ${bust.respawns0} -> ${bust.wreck.respawns} across the fade`);
  check('the release went through the respawn, not a second code path',
    bust.wreck.respawns === bust.respawns0 + 1,
    `${bust.respawns0} -> ${bust.wreck.respawns}`);
  check('the pursuit layer reports that it can hold, so the clock can arm in play',
    !bust.notHonoured.includes('held') && bust.holdR > 0,
    `${JSON.stringify(bust.notHonoured)}, holdR ${bust.holdR}`);
  /**
   * AND THE OFF-ROAD HALF OF THAT WIRE, WHICH IS WHY THIS GATE EXISTS.
   *
   * An arrest is made by a person, so `src/pursuit.js` holds a target out to
   * `RUN_SPEED * BUST_HOLD_S` = 28 m provided an officer can WALK there — and the host re-tests
   * the held unit against the PLAYER with its own copy of that radius. Three copies of one
   * bound: the module, this file, and tools/playtest.mjs. Widening the module alone changed
   * nothing a player could feel, measured offline at 14.15 m off a road and four stars: `u.held`
   * true on 98.5% of samples, longest hold 197.0 s, busts 0 in 200 s, because 14.15 failed
   * `<= 8.75` in the host. With all three read off the module it is an arrest at 7.3 s.
   *
   * Two things are asserted and neither is reachable offline. `footPath` says `wirePursuit` ran,
   * so the walk is refusable by the real blocker index rather than allowed through walls; and
   * the host's own radius is compared against the module's `reachR`, because the `??` chain
   * `pursuit.reachRadius ?? pursuit.holdRadius ?? 0` silently falls back to the OLD bound for a
   * module that does not publish the new one — which is the quietest possible way to lose this.
   */
  console.log(`  fleet reachR ${bust.reachR}, holdR ${bust.holdR}, `
    + `footPath ${bust.footPath}, host reach ${bust.hostReach}`);
  check('the page wires the blocker predicate into the pursuit, which no offline gate can see',
    bust.footPath === true && !bust.notHonoured.includes('heldOffRoad'),
    `footPath ${bust.footPath}, notHonoured ${JSON.stringify(bust.notHonoured)}`);
  check('and the host asks the module how far an officer gets, rather than its own old bound',
    bust.reachR > bust.holdR && bust.hostReach === bust.reachR,
    `host ${bust.hostReach} against reach ${bust.reachR} and the old ${bust.holdR}`);
}

/**
 * THE END-OF-MISSION HOLD IS SPENT ONLY WHILE ITS LINE IS ON SCREEN, which is a host rule:
 * `missionEnd` and its clock live in district/main.js and nothing offline imports that file.
 *
 * `src/hud.js`'s BAND_ORDER puts `wreck` above `ended`, and the clock used to tick from the
 * moment the mission ended — so a mission lost BY being wrecked spent `WRECK_HOLD_S` of its
 * `MISSION_END_S` behind the wreck line. Measured in tools/playtest.mjs, which carries its own
 * copy of this wiring: 4.0 s of "THE CAR IS WRECKED" and then 1.9 s of "MISSION ABORTED", t=4.4
 * to 6.2, against a 6 s hold. A playtester reported that line as never read, which overstates it,
 * and the number behind it is right.
 *
 * READ OFF THE CLOCK, not counted in frames. The alternative arm wrecks the car and watches six
 * seconds of band, and at 0.05 s of sim per rendered frame on a page that draws under one a
 * second that is two wall minutes for an assertion the clock answers in ten frames.
 */
{
  const hold = await page.evaluate(async () => {
    const d = __district;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    d.setMode('car');
    d.clearWanted('boot-check');
    d.placeAt(19, -6, 0);
    d.startMission('marlin-street');
    for (let i = 0; i < 3; i++) await frame();
    const running = d.bandReport();
    // Wreck it outright, which is what a hard crash does, and which aborts the mission.
    d.damage.impact({ dv: 30, kind: 'wall', dirX: 0, dirZ: 1, speed: 30 });
    await frame();
    const atWreck = d.bandReport();
    const samples = [];
    for (let i = 0; i < 10; i++) { await frame(); samples.push(d.bandReport()); }
    return { running, atWreck, samples, missionEnd: 6 };
  });
  const wreckFrames = hold.samples.filter((q) => q.from === 'wreck');
  const spent = wreckFrames.length
    ? hold.atWreck.endFor - wreckFrames[wreckFrames.length - 1].endFor : null;
  console.log(`  mission end hold: ${hold.atWreck.endFor} s armed at the wreck, `
    + `${wreckFrames.length} of 10 frames owned by "wreck", `
    + `${spent === null ? 'n/a' : spent.toFixed(3)} s of the hold spent during them`);
  check('the wreck line owns the band after a wreck, or this arm proves nothing',
    hold.atWreck.from === 'wreck' && wreckFrames.length >= 5,
    `from "${hold.atWreck.from}", ${wreckFrames.length} wreck frames of 10`);
  check('and the end-of-mission hold does not tick while a line above it is showing',
    hold.atWreck.endFor > 0 && spent !== null && spent < 1e-6,
    `${spent === null ? 'n/a' : spent.toFixed(4)} s spent over ${wreckFrames.length} hidden `
    + `frames, from an armed ${hold.atWreck.endFor} s`);
  await page.evaluate(() => __district.clearWanted('boot-check'));
}


/**
 * THE RUN-OVER CHARGE'S WIRE, which is the one rule in this round no offline gate could reach.
 * `DamageModel.runOverCrime` is gated by damage-test; that district/main.js ASKS it, rather than
 * deciding for itself as it used to with a literal `scale: 1`, is only visible from the page —
 * `mutation-sweep`'s `runover-wire` came back MISSED before this arm existed.
 *
 * FOUR WRONG VERSIONS OF THIS ARM, each of which printed a number and measured nothing. Worth the
 * space because each one read as the WIRE being broken:
 *
 *   1. Teleported the car onto the body at rest: 1 body down, 0 run-overs. `peds.runOver` refuses
 *      below `PED_FREE_MS`, so a car PLACED on a casualty rolls over nobody.
 *   2. Crept at 1.6 m/s: reached 0.33 m of the body, still 0 run-overs, for the same reason —
 *      1.6 is under 2.2. The crawl is 4 m/s now, over the free speed and far under `pedKillSpeed`.
 *   3. Took `positions()[0]`: 56 run-overs and EVERY ONE A REPEAT — `pedRepeats` 0 -> 56 with the
 *      charge still null — because `chargeVictim`'s 20 s per-victim window had been spent on that
 *      id by an earlier arm's car parked on a populated street.
 *   4. Picked a body 60 m away and then teleported the car to it. Reached 0.1 m and STILL 0
 *      run-overs: src/pedestrians.js re-seeds distant slots around the camera, and `placeAt` moves
 *      the camera 60 m, so the casualty was recycled between the knockdown and the arrival. The
 *      preceding version of this one stopped 3.93 m short of a different body, because its
 *      approach line was whatever +z happened to be and this district has buildings in it.
 *
 * So the order is: place the car, let the crowd settle around it, knock down somebody in FRONT of
 * it, then drive. Nothing is teleported after the knockdown and the approach is the car's own
 * heading, so neither the re-seed nor the geometry can intervene.
 */
{
  const ro = await page.evaluate(async () => {
    const d = __district;
    const peds = d.pedestrians();
    if (!peds) return { skipped: 'no crowd' };
    d.clearWanted('boot-check');
    d.setMode('car');
    const v = d.vehicle;
    d.setTimeScale(8);
    // Somewhere with road ahead: the district's own spawn, which #66 moved onto a populated street.
    d.placeAt(d.district.meta.spawn.x, d.district.meta.spawn.z, 0);
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(() => r()));
    /**
     * THE CAR IS AIMED AT A PEDESTRIAN, rather than the arm hoping one stands in its path. The
     * version before this took whoever happened to be 5-26 m ahead within 1.2 m of the car's line,
     * and that is a coin flip: run twice on identical code it measured 2 run-overs and then 0, with
     * the subject 0.64 m off the line in the pass and 0.97 m in the failure. A gate that passes
     * sometimes is worse than no gate, and this one would have read as the WIRE being broken.
     *
     * The move is SHORT, and that is deliberate. Version 2 of this arm picked a body 60 m out and
     * teleported to it, and src/pedestrians.js recycled the casualty around the new camera position
     * before the car arrived. The subject here is the nearest standing pedestrian, so the car moves
     * tens of metres at most — and the arm asserts the body is still down when it gets there rather
     * than assuming it.
     */
    /**
     * THE RUN-UP CLEARANCE, AND ITS STEP WAS AT THE LIMIT OF WHAT IT CAN NOTICE.
     *
     * This sampled a 1.0 m circle every 2 m, and CLAUDE.md's own rule for a swept test against
     * geometry is that it can only notice an obstruction while the step is under TWICE the test
     * radius — 2.0 m here. So the step was exactly ON the bound and missed whatever fell between
     * samples. Measured consequence: the car was placed 14 m from the body pointing straight at
     * it (read back exact, at rest, health 1.000) and ended 14.4 m later at **127 degrees to its
     * own heading**, 11 m off the axis, with `steer: 0` throughout — a resolver sliding it along
     * a wall the run-up check had stepped over. The arm reported 0 run-overs and that read as a
     * broken wire, 1 run in 3.
     *
     * 0.5 m is 3.8x inside the bound, and the radius is the car's own `BODY_RADIUS` rather than a
     * rounder number. The worst clearance is reported so a future miss says whether the path was
     * clear when it was chosen.
     */
    /**
     * THE ARM HAS TO OWN THE CAR'S WRECK STATE, and not owning it is what made this arm flaky
     * 1 run in 3 with a symptom that read as a broken wire.
     *
     * Traced from the path, after four other theories had been refuted by measurement: the car
     * was placed 14 m from the body pointing straight at it, sat still for three frames, and
     * then JUMPED 17.6 m to (-327.8, 63.3) with its yaw snapped from pi to 0 and the damage
     * model's impact count going 1 -> 0. (-327.84, 63.3) is `district.meta.spawn`, "Bayfront @
     * Main St". It was a RESPAWN — `respawnCar` zeroes the wreck clock, repairs, teleports to the
     * nearest road and leaves yaw at 0 — firing three frames into this arm's own drive, after
     * which the car drove perfectly straight along its NEW heading, 14.5 km/h, nowhere near the
     * body. No steering or clearance fix survives that.
     *
     * A counter going DOWN was the tell. `impacts 1 -> 0` is not a measurement, it is the model
     * being replaced underneath one.
     *
     * So: repair first, and assert the car is neither wrecked nor holding a wreck clock before
     * the body is staged. `repairCar` is the host's own hook and clears the pending impact too.
     */
    d.repairCar();
    const carBefore = { health: d.damage.health, ...d.wreckReport() };

    const BODY_SIDE = 0.95;                            // src/vehicle.js's BODY_RADIUS
    const RUN_STEP = 0.5;                              // under 2 * BODY_SIDE, by 3.8x
    const clearRun = (bx, bz, h) => {
      const sx = Math.sin(h), sz = Math.cos(h);
      for (let m = RUN_STEP; m <= 14; m += RUN_STEP) {
        if (d.blockers.resolveCircle(bx + sx * m, bz + sz * m, BODY_SIDE)) return false;
      }
      return true;
    };
    // What the OLD coarse test would have said, so the diff is visible rather than asserted blind.
    const clearRunCoarse = (bx, bz, h) => {
      const sx = Math.sin(h), sz = Math.cos(h);
      for (let m = 2; m <= 14; m += 2) {
        if (d.blockers.resolveCircle(bx + sx * m, bz + sz * m, 1.0)) return false;
      }
      return true;
    };
    const near = peds.positions()
      .map((p) => ({ ...p, dist: Math.hypot(p.x - v.position.x, p.z - v.position.z) }))
      .filter((p) => !p.down && p.dist < 60)
      .sort((a, b) => a.dist - b.dist);
    /**
     * AND CLEAR OF THE CROWD, NOT ONLY OF WALLS. The run-up was chosen clear of buildings and of
     * nothing else, so a LIVE pedestrian could walk into it during the drive. On 2026-10-20 one did:
     * the car knocked down #35 (person 346) three seconds into its run, rolled over that body seven
     * frames just short of its own staged #68, and the identity check below failed with every
     * geometry check passing -- 2.822 m along, 0.01 m to the side, one damage impact across the drive.
     * A walker covers about 4 m in the drive's ~3 s of sim at 1.4 m/s, so a run-up with another
     * living pedestrian within RUNUP_REACH_M of it can be crossed. Among the wall-clear run-ups of the
     * nearest 24 standing pedestrians, take the one with the FEWEST others in reach (ties to the
     * nearer subject, then the first heading), and say how many there were.
     */
    const RUNUP_REACH_M = 1.3 + 5.2;   // the contact window plus a walker's ~4 m and a metre over
    const live = peds.positions().filter((p) => !p.down);
    const othersNear = (c, h) => {
      const ex = c.x + Math.sin(h) * 14, ez = c.z + Math.cos(h) * 14;
      const vx = ex - c.x, vz = ez - c.z, L2 = vx * vx + vz * vz;
      let n = 0;
      for (const p of live) {
        if (p.i === c.i) continue;
        const t = Math.max(0, Math.min(1, ((p.x - c.x) * vx + (p.z - c.z) * vz) / L2));
        if (Math.hypot(p.x - (c.x + vx * t), p.z - (c.z + vz * t)) < RUNUP_REACH_M) n++;
      }
      return n;
    };
    let spot = null, approach = 0, others = Infinity, zeroRuns = 0, clearRuns = 0;
    for (const c of near.slice(0, 24)) {
      for (let k = 0; k < 24; k++) {
        const h = (k / 24) * Math.PI * 2;
        if (!clearRun(c.x, c.z, h)) continue;
        clearRuns++;
        const n = othersNear(c, h);
        if (n === 0) zeroRuns++;
        if (n < others) { spot = c; approach = h; others = n; }
      }
    }
    if (!spot) {
      d.setTimeScale(1);
      return { skipped: 'no pedestrian within 60 m with a clear 14 m run-up',
        crowd: peds.positions().length };
    }
    // How many candidate run-ups the coarse step called clear and the fine one refuses: the
    // population the old selection was drawing from.
    let coarseOnly = 0, bothClear = 0;
    for (const c of near.slice(0, 24)) {
      for (let k = 0; k < 24; k++) {
        const h = (k / 24) * Math.PI * 2;
        const fine = clearRun(c.x, c.z, h), coarse = clearRunCoarse(c.x, c.z, h);
        if (coarse && !fine) coarseOnly++;
        if (coarse && fine) bothClear++;
      }
    }
    // Back along the clear heading, pointing AT them, so the body is on the car's own axis.
    const ax = Math.sin(approach), az = Math.cos(approach);
    d.placeAt(spot.x + ax * 14, spot.z + az * 14, Math.atan2(-ax, -az));
    await new Promise((r) => requestAnimationFrame(() => r()));
    const q = v.quaternion;
    const yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y ** 2 + q.x ** 2));
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    /**
     * KILLED WITHOUT BEING THROWN, and the throw is what broke the previous version. `hit`'s
     * fatality is `kill ?? (v >= pedKillSpeed)`, so the obvious way to make a body STAY down is a
     * 30 m/s strike — and src/pedestrians.js then slides it `v^2 / (2 mu g)` metres along the
     * direction given, which at 30 m/s is 69 m. Aimed down the car's own heading, as this arm
     * aims it, the casualty lands 55 m BEYOND the 14 m run-up: three runs, three times zero
     * run-overs, deterministically, with the body reported down the whole time.
     *
     * `kill: true` is fatal by DECLARATION, so the speed only sets how far the body slides, and
     * the direction is ACROSS the car rather than along it so a slide cannot carry the body out of
     * the 14 m run-up.
     *
     * AND 3 m/s WAS TOO FAST, WHICH MADE THIS ARM FLAKY 1 RUN IN 3. `throwDistance` slides the
     * body `v^2 / (2 mu g)`, so 3 m/s is **0.695 m across the axis** against a measured
     * across-axis contact window of 1.30 m (`BODY_RADIUS` 0.95 + the person's 0.35, CLAUDE.md
     * #104) — the arm spent **53% of its own lateral margin before the car had moved**, leaving
     * 0.605 m for every other source of drift over a blind `steer: 0` run. Measured failure: the
     * car drove 36.1 m of a 14 m run, ended on `travelCap` with 0 run-overs and a body still
     * reported down, which then broke five more checks in this arm and the garage arm below it.
     *
     *     kill at 3.0 m/s   slides 0.6950 m   0.605 m of margin left   47% of the window
     *     kill at 1.0 m/s   slides 0.0772 m   1.223 m                  94%
     *     kill at 0.5 m/s   slides 0.0193 m   1.281 m                  99%
     *
     * 0.5 m/s keeps 99% of the window and is still a real slide rather than a zero, so the
     * direction arithmetic stays meaningful. The miss is PRINTED either way — see the loop.
     */
    peds.hit(spot.i, { speed: 0.5, dirX: fz, dirZ: -fx, kill: true, force: true });
    await new Promise((r) => requestAnimationFrame(() => r()));
    const bodyDown = peds.isDown(spot.i);
    /**
     * WHERE THE BODY IS: `spot` ITSELF, AND IT TOOK TWO WRONG VERSIONS TO GET HERE.
     *
     * The arm placed the car 14 m back along `approach` FROM `spot`, so `spot` is the body's
     * position by construction, and the kill above slides it 0.0193 m — two centimetres, which is
     * 1.5% of the 1.30 m contact window. No lookup is needed and no lookup is correct.
     *
     * Version 1 read `positions()` by slot and its own first run refuted it: `closest 14.38 m` on
     * a body placed 14 m ahead, which is the car never having approached, beside a comfortable
     * 0.483 m lateral miss. Two numbers that cannot both be about one subject.
     *
     * Version 2 took the same slot lookup ONCE after the kill and called it a fixed point. That
     * run reported **8 run-overs** and a body **11.05 m to the side** — a body 11 m away cannot be
     * run over eight times, so the point was already somebody else. `positions()[].i` is a SLOT
     * index, `src/pedestrians.js` packs the far tier with swap-remove, and the comment on
     * `closest` below has said the index is not the body the whole time. CLAUDE.md records the
     * same error in #104's first probe, which joined a person id against a slot index.
     *
     * The rule: when a module renumbers its slots, take the geometry from what YOU placed.
     */
    const bodyAt = { x: spot.x, z: spot.z };
    // RAW, because `sideMiss` came out equal to `spot.dist` on three runs and that cannot happen
    // if the car was placed 14 m from `bodyAt` along its own heading. Printed, not asserted.
    const frame0 = { car: { x: +v.position.x.toFixed(2), z: +v.position.z.toFixed(2) },
      yaw: +yaw.toFixed(4), fx: +fx.toFixed(4), fz: +fz.toFixed(4),
      body: { x: +bodyAt.x.toFixed(2), z: +bodyAt.z.toFixed(2) },
      approach: +approach.toFixed(4), ax: +ax.toFixed(4), az: +az.toFixed(4),
      placed: { x: +(spot.x + ax * 14).toFixed(2), z: +(spot.z + az * 14).toFixed(2) },
      d0: +Math.hypot(bodyAt.x - v.position.x, bodyAt.z - v.position.z).toFixed(2) };
    const seen = [];
    let overs = 0, repeats = 0, closest = Infinity, top = 0;
    let sideMiss = Infinity, nearestAlong = Infinity;
    const track = [];
    const impacts0 = d.damageReport().stats ? d.damageReport().stats.impacts : null;
    const respawns0 = d.wreckReport().respawns;
    const dyn0 = d.damageReport().dynamic;
    const knock0 = dyn0.pedKnockdowns;
    d.setAutopilot(() => {
      /**
       * OVER src/pedestrians.js's `PED_FREE_MS` (2.2 m/s) AND FAR UNDER `pedKillSpeed` (21.3).
       * 4 m/s is 14 km/h: a run-over charge of about 0.008, against the 1.00 the old literal
       * applied, so the two readings are two orders of magnitude apart rather than a rounding.
       */
      v.setControls({ throttle: v.speed < 4 ? 0.5 : 0, brake: 0, steer: 0, handbrake: false });
    });
    /**
     * BOUNDED BY THE DISTANCE THE CAR COVERS, NOT BY THE WALL CLOCK.
     *
     * This used to be `while (Date.now() - t1 < 25000)`. Headless capture through SwiftShader is
     * well under 1 fps and district/main.js clamps dt to 0.05, so a FRAME is 0.05 s of sim time
     * however long it takes to draw: 25 wall seconds buys whatever frame count the box felt like
     * giving, and the car has 14 m to cover at up to 4 m/s. A blind reviewer measured a slower
     * box getting 5-10 s of sim out of that window and the arm reporting the WIRE broken when
     * nothing was wrong with it. That is the worst way for a gate to fail: it names a real
     * defect that is not there.
     *
     * The run is 14 m, so the bound is 14 m plus a margin, measured on the car. The wall clock
     * stays as a backstop only -- generous, and never the thing that decides a pass -- and the
     * reason the loop stopped is REPORTED, because "no run-over" and "no run-over, and the car
     * never got there" are different findings and the old version could not tell them apart.
     */
    const RUN_M = 14, TRAVEL_CAP_M = RUN_M * 2.5;
    const start = { x: v.position.x, z: v.position.z };
    const t1 = Date.now();
    let travelled = 0, frames = 0, why = 'travel';
    while (true) {
      await new Promise((r) => requestAnimationFrame(() => r()));
      frames++;
      travelled = Math.hypot(v.position.x - start.x, v.position.z - start.z);
      const p = peds.positions().find((x) => x.i === spot.i);
      if (p) closest = Math.min(closest, Math.hypot(p.x - v.position.x, p.z - v.position.z));
      if (bodyAt) {
        /**
         * AGAINST THE FIXED POINT, in the car's own frame. `along` is how far up the placement
         * heading the car has got — it starts at −14 and should pass 0 — and `sideMiss` is the
         * perpendicular offset at the car's closest approach ALONG the axis, which is the only
         * frame in which "did it miss sideways" means anything. `(fz, -fx)` is the right-hand
         * normal of the placement heading, so neither needs a steering-sign convention.
         *
         * `0 run-overs` cannot tell "the car passed 1.8 m to the side" from "the car never got
         * there" from "it drove over it and the wire is broken", and those three want three
         * different fixes. Reaching the body at all is `nearestAlong`; missing sideways is
         * `sideMiss`; the wire is everything below.
         */
        const dx = bodyAt.x - v.position.x, dz = bodyAt.z - v.position.z;
        const along = dx * fx + dz * fz;          // + is still ahead of the car
        const side = Math.abs(dx * fz - dz * fx);
        if (Math.abs(along) < Math.abs(nearestAlong)) { nearestAlong = along; sideMiss = side; }
      }
      top = Math.max(top, v.speed * 3.6);
      /**
       * THE PATH ITSELF, because four theories about why the car leaves its heading have now been
       * refuted by measurement rather than by argument: residual velocity (`placeAt` zeroes both
       * velocities and the read-back is exact), a steering pull from asymmetric damage (health
       * 1.000 entering the arm, the wreck arm's respawn repairs it), the body having moved (the
       * slot reads 0.4 m from where the arm placed it, at the end) and an obstruction the
       * clearance check stepped over (**0 of 576** candidate headings refused when the step went
       * from 2 m to 0.5 m). What is left needs the track rather than a fifth theory.
       *
       * Three signatures it separates: a smooth yaw change is something STEERING the car, a
       * position jump at constant yaw is a resolver push or a teleport, and a rising impact count
       * is a collision.
       */
      if (track.length < 40) {
        const q2 = v.quaternion;
        track.push({ x: +v.position.x.toFixed(1), z: +v.position.z.toFixed(1),
          v: +(v.speed * 3.6).toFixed(1),
          yaw: +Math.atan2(2 * (q2.w * q2.y + q2.x * q2.z),
            1 - 2 * (q2.y ** 2 + q2.z ** 2)).toFixed(2) });
      }
      const dyn = d.damageReport().dynamic;
      overs = dyn.pedRunOverFrames; repeats = dyn.pedRepeats;
      if (dyn.lastRunOver) { seen.push(dyn.lastRunOver); why = 'ranOver'; break; }
      if (travelled > TRAVEL_CAP_M) { why = 'travelCap'; break; }
      if (Date.now() - t1 > 180000) { why = 'wallClock'; break; }
    }
    d.setAutopilot(null);
    d.setTimeScale(1);
    v.setControls({ throttle: 0, brake: 1, steer: 0, handbrake: false });
    return { seen, overs, repeats, bodyDown, stars: d.wanted.stars,
      why, travelled: +travelled.toFixed(1), frames, wallS: +((Date.now() - t1) / 1000).toFixed(1),
      along: RUN_M, side: +spot.dist.toFixed(1), approach: +(approach * 180 / Math.PI).toFixed(0),
      subject: spot.i, others, zeroRuns, clearRuns, reachM: RUNUP_REACH_M, knock0,
      coarseOnly, bothClear, track, carBefore,
      respawns0, respawns1: d.wreckReport().respawns,
      healthEnd: d.damage.health,
      impacts0, impacts1: d.damageReport().stats ? d.damageReport().stats.impacts : null,
      frame0, carEnd: { x: +v.position.x.toFixed(2), z: +v.position.z.toFixed(2) },
      bodyEnd: (() => { const p = peds.positions().find((x) => x.i === spot.i);
        return p ? { x: +p.x.toFixed(2), z: +p.z.toFixed(2) } : null; })(),
      closest: +closest.toFixed(2), topKmh: +top.toFixed(1),
      sideMiss: Number.isFinite(sideMiss) ? +sideMiss.toFixed(3) : null,
      nearestAlong: Number.isFinite(nearestAlong) ? +nearestAlong.toFixed(3) : null,
      bodyAt,
      repeats0: dyn0.pedRepeats, overs0: dyn0.pedRunOverFrames,
      knock: d.damageReport().dynamic.pedKnockdowns, crimes: d.damageReport().crimesReported };
  });
  if (ro.skipped) {
    console.log(`  run-over wire: SKIPPED — ${ro.skipped}`);
    check('the run-over arm could stage a body in the car’s path', false, ro.skipped);
  } else {
    const last = ro.seen[0] ?? null;
    console.log(`  run-over: a body ${ro.along} m straight ahead on a ${ro.approach} deg ` +
      `approach (${ro.side} m from the car before the move), down ${ro.bodyDown}; ` +
      `up to ${ro.topKmh} km/h`);
    console.log(`    overs ${ro.overs0} -> ${ro.overs}, repeats ${ro.repeats0} -> ${ro.repeats}, ` +
      `charge ${JSON.stringify(last)}, stars ${ro.stars}`);
    console.log(`    the drive ended on "${ro.why}" after ${ro.travelled} m of a ${ro.along} m run, ` +
      `${ro.frames} frames, ${ro.wallS} s of wall clock`);
    console.log(`    TRACK (x, z, km/h, yaw): ${ro.track.map((p) => `(${p.x},${p.z},${p.v},${p.yaw})`).join(' ')}`);
    console.log(`    the car at staging: health ${ro.carBefore.health.toFixed(3)}, wrecked `
      + `${ro.carBefore.wreckedNow}, wreck clock ${ro.carBefore.heldFor} s of ${ro.carBefore.holdS}`);
    console.log(`    across the drive: respawns ${ro.respawns0} -> ${ro.respawns1}, health `
      + `${ro.healthEnd.toFixed(3)}, damage impacts ${ro.impacts0} -> ${ro.impacts1} `
      + `(a count going DOWN is the model being reset, not a measurement)`);
    console.log(`    run-up clearance: of ${ro.coarseOnly + ro.bothClear} candidate headings the `
      + `old 2 m step called clear, the 0.5 m step refuses ${ro.coarseOnly} — the population the `
      + `selection used to draw from`);
    console.log(`    RAW: body (${ro.frame0.body.x}, ${ro.frame0.body.z}); car placed at `
      + `(${ro.frame0.placed.x}, ${ro.frame0.placed.z}) and READ BACK at `
      + `(${ro.frame0.car.x}, ${ro.frame0.car.z}), ${ro.frame0.d0} m from the body; `
      + `approach ${ro.frame0.approach} -> (${ro.frame0.ax}, ${ro.frame0.az}), `
      + `yaw ${ro.frame0.yaw} -> forward (${ro.frame0.fx}, ${ro.frame0.fz})`);
    console.log(`    RAW: car ended at (${ro.carEnd.x}, ${ro.carEnd.z}), the slot now reads `
      + `${ro.bodyEnd ? `(${ro.bodyEnd.x}, ${ro.bodyEnd.z})` : 'nothing'}`);
    console.log(`    against the body's own position: got to ${ro.nearestAlong == null ? 'n/a'
      : `${ro.nearestAlong} m`} along the run (negative is past it), ${ro.sideMiss == null ? 'n/a'
      : `${ro.sideMiss} m`} to the side of a 1.30 m window (nose reach 2.50 m); the slot-indexed ` +
      `"closest" reads ${ro.closest} m and tracks whoever holds the slot, so it is printed only`);
    /**
     * WHY THE DRIVE ENDED, asserted separately from whether it ran anybody over. A box slow
     * enough to hit the backstop reports "the car never got there", which is a statement about
     * the box; the run-over checks below report on the WIRE. Conflating them is how this arm
     * told a reviewer the wire was broken when the box was just slow.
     */
    /**
     * NO RESPAWN DURING THE DRIVE, and this check goes first because when it fires it explains
     * every other failure below it. `respawnCar` teleports the car to `district.meta.spawn` with
     * yaw 0 and repairs it, so a wreck clock left running by an earlier arm lands the car 17.6 m
     * away pointing somewhere else, three frames in — and the arm then reports "0 run-overs",
     * which reads as the wire being broken rather than as the car having been moved.
     */
    check('the car was not respawned during the drive, which would move it bodily',
      ro.respawns1 === ro.respawns0,
      `respawns ${ro.respawns0} -> ${ro.respawns1}; the spawn is where the car ends up`);
    /**
     * AND NOBODY STEPPED INTO THE RUN-UP, second for the same reason: when it fires it explains the
     * identity check below. `pedKnockdowns` counts only what the CAR's contact pass knocks down --
     * the arm's own staged kill goes through `peds.hit` directly and is not in it -- so a rise across
     * the drive is a live pedestrian struck on the way, an independent signal from the run-over
     * record. The selection above makes it rare; this says so when it was not.
     */
    console.log(`    the run-up: ${ro.others} other living pedestrians within ${ro.reachM} m of it at staging; `
      + `${ro.zeroRuns} of ${ro.clearRuns} wall-clear run-ups had none`);
    check('nobody stepped into the run-up: the car knocked down no live pedestrian on the way',
      Number.isFinite(ro.knock) && ro.knock === ro.knock0,
      `${ro.knock - ro.knock0} knockdowns across the drive; ${ro.others} others were within `
      + `${ro.reachM} m of the run-up when it was chosen`);
    /**
     * RESTATED: `repairCar` CLEARS THE WRECKED FLAG AND NOT THE CLOCK. The first version of this
     * check also demanded `heldFor === 0` and failed three runs of three at a frozen 1.75 s of 4
     * — because only `respawnCar` zeroes `wreckFor`, and `wreckWatch` only counts up while the
     * car IS wrecked. So a clock left part-way by an earlier arm stops dead at that reading and
     * can never complete, which is harmless; the respawn check above is what covers the risk
     * this one was reaching for. The clock is printed so a future round can see it is frozen
     * rather than ticking.
     */
    check('and it was handed a repaired, un-wrecked car to start from',
      ro.carBefore.health === 1 && ro.carBefore.wreckedNow === false,
      `health ${ro.carBefore.health}, wrecked ${ro.carBefore.wreckedNow}, `
      + `clock frozen at ${ro.carBefore.heldFor} s of ${ro.carBefore.holdS}`);
    check('the car covered its run rather than running out of wall clock',
      ro.why !== 'wallClock', `ended on "${ro.why}" after ${ro.travelled} m in ${ro.wallS} s`);
    console.log(`    the old literal charged scale 1.00 here, which is ` +
      `${last ? (1 / last.scale).toFixed(0) : '?'}x what the speed says`);
    check('the body was still on the ground when the car got there', ro.bodyDown === true,
      `${ro.bodyDown}`);
    /**
     * THREE FAILURES `0 run-overs` CANNOT TELL APART, and this arm was flaky 1 run in 3 with the
     * failure reading as a broken wire: 0 run-overs, charge null, and five more checks falling
     * over in this arm and the garage arm below. They want three different fixes, so they get
     * three checks, all against the body's OWN position rather than its slot:
     *
     *   - the car never reached it            `nearestAlong` still positive
     *   - it reached it and passed to the side `sideMiss` outside the contact window
     *   - it went over it and nothing charged  the wire, which is every check below
     *
     * The window is `BODY_RADIUS` 0.95 plus the person's 0.35, the across-axis bound CLAUDE.md
     * #104 measured at max 1.32 over 57 strikes — read off the geometry rather than picked.
     */
    /**
     * BOTH BOUNDS ARE READ OFF THE GEOMETRY. Along the axis the car's nose is `HALF_EXTENT.z`
     * = 2.15 m ahead of its centre, so contact begins at 2.15 + the person's 0.35 = **2.50 m**.
     * Across it the bound is `BODY_RADIUS` 0.95 + 0.35 = **1.30 m**, which is the across-axis
     * contact bound CLAUDE.md #104 measured at max 1.32 over 57 strikes.
     */
    /**
     * RESTATED: A RUN-OVER IS ITSELF PROOF THE CAR GOT THERE, and the bound alone is not. The
     * loop breaks on the first contact FRAME, so the last sample before it sits one frame of
     * travel short — measured at 2.822 m against a 2.50 m nose reach, three runs of three, with
     * a lateral miss of 0.010 m. Sampling once per rendered frame at `timeScale` 8 is up to
     * 1.06 s of sim, which is 4 m at this arm's speed, so no fixed bound on the last SAMPLE can
     * be both tight and right.
     *
     * So the bound only has to discriminate the case where nothing was run over: there it
     * separates "never reached it" from "reached it and passed to one side", which is the whole
     * reason it exists. It is not a free pass — it fails when the car neither ran anybody over
     * nor got level.
     */
    check('the car got level with the body at all, so the staging worked',
      ro.overs > 0 || (ro.nearestAlong != null && ro.nearestAlong <= 2.50),
      `${ro.overs} run-overs, closest ${ro.nearestAlong} m along against a 2.50 m nose reach`);
    /**
     * AND THE GEOMETRY AND THE WIRE AGREE, which is the check that separates the three failures
     * `0 run-overs` was lumping together. It fails in both directions and they mean opposite
     * things: geometry says contact and the counter says none is a broken WIRE; the counter says
     * contact and the geometry says it passed 11 m away is a broken INSTRUMENT, which is exactly
     * what the first two versions of this probe reported.
     */
    check('a run-over happened exactly when the car passed within the contact window',
      ro.sideMiss != null && (ro.overs > 0) === (ro.sideMiss <= 1.30),
      `${ro.overs} run-overs with ${ro.sideMiss} m to the side of a 1.30 m window`);
    /**
     * AND IT WAS THIS ARM'S OWN BODY, which nothing could assert until the record named its
     * victim. Measured hole: on one run the drive went astray and ran over somebody else 3 m in
     * — `overs` rose, `impacts` rose to 8, the record looked perfect and every check below passed
     * about the wrong pedestrian, while the arm's own casualty lay 10.9 m further on. The counter
     * cannot distinguish them and neither can the crime: it is the same crime either way.
     *
     * AND THE RECORD HAS TWO ID SPACES, which this check found by failing. The first version
     * compared against `r.id`, the person — `++_nextId` at spawn, so it climbs past the crowd
     * size as slots recycle — and read "ran over #326, staged #14" on a 90-pedestrian crowd,
     * deterministically, while the geometry two lines up put the car 0.01 m off its own body's
     * axis. **An index larger than the population it indexes is not an index into it**, and that
     * is what settled it without another run. `victim` is `r.index`, the SLOT, which is what
     * `positions()` reports as `i` and what `hit()` takes, so the comparison is direct rather
     * than a join across two spaces — the mistake CLAUDE.md records in #104's first probe.
     */
    check('and the body it ran over is the one this arm staged',
      last != null && last.victim === ro.subject,
      `ran over ${last == null ? 'nobody' : `#${last.victim}`}, staged #${ro.subject}`);
    /**
     * `closest` TRACKS THE SLOT, NOT THE BODY, so it is printed and not asserted: a fatal
     * knockdown throws the body along the car's heading and src/pedestrians.js recycles the slot
     * once the casualty clears, after which that index is somebody else standing elsewhere. The
     * thing that says the car drove over a body is `pedRunOverFrames`, which only rises inside
     * `peds.runOver`.
     */
    check('the arm actually drove over a body, so both sides are not zero',
      ro.overs > ro.overs0, `${ro.overs0} -> ${ro.overs} run-overs`);
    check('a run-over reaches the crime path at all', !!last, JSON.stringify(ro.seen));
    check('and its scale comes from the speed, not a literal 1',
      !!last && last.scale < 0.5 && last.crime === 'pedestrianHit',
      last ? `${last.kmh} km/h -> ${last.crime} at ${last.scale}` : 'none');
    // And the window is visible either way: a knockdown charges the victim, so the roll that
    // follows it is a repeat. That is correct, and it is why the record is taken outside the gate.
    console.log(`    charged ${last ? last.charged : '?'}, repeats ${ro.repeats0} -> ${ro.repeats}` +
      ` — a body you knocked down yourself is inside its own 20 s victim window`);
    check('so a roll at walking pace is one star, not the reference case’s two',
      ro.stars === 1, `${ro.stars}*`);
  }
  await page.evaluate(() => __district.clearWanted('boot-check'));
}

/**
 * THE GARAGE'S WIRE, and the only gate that can see it. `src/damage.js`'s `Garage` is gated
 * offline by damage-test (the dwell swept at four step sizes, the 2x2x2 of refusals, the banking
 * known-bad) and its POSITION by mission-test against every mission zone in the district. What
 * neither can see is that this page calls it, with the car's own position and star count, and
 * calls `damage.repair()` when it says so — the shape CLAUDE.md records three times over as "the
 * module is right, its gate asserts the module, and nothing asserts that the game reaches it".
 *
 * READ AGAINST THE SIM CLOCK, NOT A FRAME COUNT, and that is what found the defect this arm was
 * written to look for. The garage was the THIRD hold in district/main.js to be written into the
 * HUD block instead of the sim loop: `bustWatch` and `wreckWatch` both were, and the section of
 * CLAUDE.md about them is called "Two holds were counting rendered frames instead of simulated
 * time". `tools/playtest.mjs` had it in the right place, so no offline gate disagreed with the
 * page — the harness was correct and the page was not, which is why the check has to be here and
 * has to be a RATE rather than an outcome.
 *
 * AND THE TIME SCALE IS WHY THIS COSTS A DOZEN FRAMES RATHER THAN EIGHTY. The frame loop clamps
 * dt to 0.05 s, so a 4 s hold is 80 rendered frames at 1x and this page draws under one a second.
 * At `timeScale` 8 the sim loop runs eight 0.05 s steps per rendered frame and the hold completes
 * in ten — which is only true because the dwell now lives inside that loop. So the arm MEASURES
 * the fix rather than merely benefiting from it: the same ten frames at one dwell step each would
 * have delivered 0.5 s, and the known-bad below says so in those units.
 *
 * THE APPROACH IS A ROUTE POINT, not a bearing I liked: (-81.34, 68.43) is the last point on the
 * road graph's own route from the spawn that is still outside the zone, 15.71 m out, and all 51
 * samples of the corridor from there to the garage are clear for a 1.1 m body circle. A car
 * placed INSIDE the zone never enters it, so `entries` would read 0 and the arm would be
 * measuring a state it had assumed.
 */
{
  const gar = await page.evaluate(async () => {
    const d = __district;
    const v = d.vehicle;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    /**
     * THE BAND READ OFF THE HUD'S OWN ELEMENTS, like the wanted-strip arm above. `bandReport()`
     * publishes `{from, endFor}` and nothing else, so the first version of this arm printed
     * `[garage] undefined / undefined` on every frame and its text check could not pass — three
     * FAILs that were all one wrong accessor. Reading the elements is also strictly better: it
     * is what a player sees, and it covers `_syncText` as well as the composer.
     */
    const band = () => {
      const h = d.hud();
      const text = h.elObjText ? h.elObjText.textContent : '';
      const dist = h.elObjDist ? h.elObjDist.textContent : '';
      return { from: d.bandReport().from, objective: dist ? `${text} — ${dist}` : text,
        subtitle: h.elSub ? h.elSub.textContent : '' };
    };
    const g0 = d.garageReport();
    d.setMode('car');
    d.clearWanted('boot-check');
    d.setBodyCollision(true);
    d.setTimeScale(8);
    d.placeAt(-81.34, 68.43, 2.115);
    for (let i = 0; i < 3; i++) await frame();
    /**
     * BREAKING THE CAR CHARGES A CRIME, and the garage refuses a wanted car — so the whole first
     * version of this arm was refused for being wanted and read `dwell 0` on all 30 frames with
     * `refusedWanted` climbing. The host turns damage records into crimes one block below the
     * impact (`IMPACTS BECOME CRIMES HERE`), so the level has to be let settle and then cleared,
     * and `stars` is recorded afterwards so the arm cannot silently be measuring the refusal
     * again.
     */
    d.damage.impact({ dv: 7.5, kind: 'wall', dirX: 0, dirZ: 1, speed: 7.5 });
    const broken = d.damage.health;
    for (let i = 0; i < 2; i++) await frame();
    /**
     * HEAT, NOT STARS, AND THE STAR VERSION COULD NOT PASS ON THIS ARM'S OWN ACTION.
     *
     * This read `.stars` and asserted it was above zero — "breaking the car charges a crime" —
     * and #97's ladder is what shows that is unreachable here: `dv 7.5` into a wall files
     * `propertyDamage`, which the table gives NO FLOOR, and `FLOORLESS_CAP`'s soft knee holds one
     * such offence strictly under one heat. Measured off the modules: severity 0.2729, scale
     * 2.2743, raw 0.6823, **charged 0.6336 — 0 stars.** Two hits would be 1.2402 and one star.
     *
     * So from the `clearWanted` three lines up, the star count after this impact is ALWAYS 0, and
     * the check passed on heat left behind by an earlier arm. Traced: the run-over arm above
     * charges `pedestrianHit`, which arms a scene, and this arm's own teleport then leaves it —
     * filing `hitAndRun`, whose floor IS 1. So on a run where the run-over arm hit nobody the
     * star count read 0 and this check failed, 1 run in 3, naming a wire that was never broken.
     * The arm's own comment already said it must not "silently be measuring the refusal again";
     * it was silently measuring a different arm's pedestrian.
     *
     * Heat is the quantity the wire produces, so heat is what this asserts. 0.6336 against 0 is
     * the whole claim, it comes from this arm's own impact, and it cannot be satisfied by
     * inheritance because the clear is immediately above.
     */
    const chargedFor = d.wantedReport().heat;
    d.clearWanted('boot-check');
    await frame();
    const starsBefore = d.wantedReport().stars;
    let throttle = 0.3, brake = 0;
    d.setAutopilot(() => v.setControls({ throttle, brake, steer: 0, handbrake: false }));
    // Drive forward until the report says we are inside, then stand on the brake.
    const drive = [];
    for (let i = 0; i < 24 && !d.garageReport().inside; i++) {
      await frame();
      drive.push(+(d.garageReport().distance ?? -1).toFixed(1));
    }
    const entered = { ...d.garageReport(), t: d.simTime, band: band() };
    throttle = 0; brake = 1;
    const held = [];
    for (let i = 0; i < 30 && d.garageReport().hostRepairs === 0; i++) {
      await frame();
      const r = d.garageReport(), b = band();
      held.push({ t: +d.simTime.toFixed(2), dwell: r.dwell, from: b.from,
        line: b.objective, sub: b.subtitle });
    }
    const after = { ...d.garageReport(), health: d.damage.health, t: d.simTime };
    const markers = (d.hud().state.markers ?? []).map((m) => m.kind).sort();
    /**
     * AND THE WANTED REFUSAL, from the page: the one of the three that needs the HOST to be
     * passing the live star count. A host that passed a constant 0 there would pass every check
     * in damage-test and this one alone.
     */
    d.damage.impact({ dv: 7.5, kind: 'wall', dirX: 0, dirZ: 1, speed: 7.5 });
    d.reportCrime('officerDown');
    const hotBroken = d.damage.health;
    const hotStars = d.wantedReport().stars;
    for (let i = 0; i < 16; i++) await frame();
    const hot = { ...d.garageReport(), health: d.damage.health, stars: d.wantedReport().stars,
      band: band() };
    d.setAutopilot(null);
    d.clearWanted('boot-check');
    d.setTimeScale(1);
    return { g0, broken, chargedFor, starsBefore, drive, entered, held, after, markers,
      hotBroken, hotStars, hot };
  });
  const g = gar;
  console.log(`  the garage at (${g.g0.at.x}, ${g.g0.at.z}) r${g.g0.radius}, hold ${g.g0.holdS} s,`
    + ` stop ${g.g0.stopMs} m/s`);
  console.log(`    drove in over ${g.drive.length} frames: ${g.drive.join(' -> ')} m`);
  const sims = g.held.length ? g.held[g.held.length - 1].t - g.entered.t : 0;
  const perFrame = g.held.length ? sims / g.held.length : 0;
  console.log(`    ${g.held.length} frames of brake covering ${sims.toFixed(2)} s of sim `
    + `(${perFrame.toFixed(2)} s a frame); dwell ${g.held.map((q) => q.dwell).join(' ')}`);
  console.log(`    band: ${[...new Set(g.held.map((q) => `[${q.from}] ${q.line} / ${q.sub}`))].join(' -> ')}`);
  console.log(`    health ${g.broken.toFixed(3)} -> ${g.after.health.toFixed(3)}, `
    + `entries ${g.after.entries}, module repairs ${g.after.repairs}, host ${g.after.hostRepairs}`);
  /**
   * EVERY ARM ASSERTS THAT THE THING IT MEASURES HAPPENED, because all three of the numbers
   * below are zero for a car that never moved and never entered.
   */
  check('the car drove into the garage zone rather than being placed in it',
    g.after.entries === 1 && g.drive.length > 0 && g.entered.inside === true,
    `${g.after.entries} entries over ${g.drive.length} frames of throttle`);
  check('and it was broken when it got there, or there is nothing to repair',
    g.broken < 1 && g.broken > 0.2, `health ${g.broken.toFixed(3)}`);
  console.log(`    breaking it charged ${g.chargedFor} of heat (0 stars by design — see the arm), `
    + `cleared to ${g.starsBefore}* before the drive`);
  check('breaking the car charges a crime at all, which is the host wire',
    g.chargedFor > 0, `${g.chargedFor} of heat from a cleared meter`);
  check('and it is not wanted, or this arm measures the wanted refusal instead of the repair',
    g.starsBefore === 0, `${g.starsBefore}* at the wheel`);
  check('the page repairs the car, which is the wire no offline gate can see',
    g.after.hostRepairs === 1 && g.after.health === 1,
    `${g.broken.toFixed(3)} -> ${g.after.health.toFixed(3)}, ${g.after.hostRepairs} host repairs`);
  /**
   * THE DWELL IS SIMULATED SECONDS. The hold completed inside the sim time the brake covered, to
   * within one frame's worth of sim either side — which is the property, and it is FALSE for a
   * dwell advanced once per rendered frame.
   */
  check('the repair takes the hold in SIMULATED seconds, not in rendered frames',
    sims >= g.g0.holdS - perFrame && sims <= g.g0.holdS + perFrame * 2,
    `${sims.toFixed(2)} s of sim against a ${g.g0.holdS} s hold, ${perFrame.toFixed(2)} s a frame`);
  console.log(`    a per-frame dwell would have reached ${(g.held.length * 0.05).toFixed(2)} s `
    + `of its ${g.g0.holdS} s over these ${g.held.length} frames`);
  check('KNOWN-BAD: and these frames could not have served the hold one step per frame',
    g.held.length * 0.05 < g.g0.holdS,
    `${g.held.length} frames x 0.05 s = ${(g.held.length * 0.05).toFixed(2)} s of a ${g.g0.holdS} s hold`);
  check('the band counted the hold down in seconds while it ran',
    g.held.some((q) => q.from === 'garage' && /REPAIRING — \d+ s/.test(String(q.line))),
    [...new Set(g.held.map((q) => `[${q.from}] ${q.line}`))].join(' | '));
  /**
   * AND IT IS ON THE MINIMAP. `MARKER_STYLE.shop` had sat in src/hud.js since the file was
   * written with nothing in the game ever posting one — the third style in that position after
   * `vehicle`, which left three authored stages saying "GET IN THE CAR" over a blank map. Read
   * off the HUD's own state, like the police-blip arm above, because that is the buffer the
   * minimap draws from.
   */
  console.log(`    minimap kinds while parked in it: ${g.markers.join(', ') || 'none'}`);
  check('the garage is a blip on the minimap, or a player cannot find the only repair there is',
    g.markers.includes('shop'), g.markers.join(', ') || 'none');
  // A DELTA against what the first arm left, not against an assumed 1: a level read against a
  // baseline somebody else set is the "respawns > 0 after an earlier arm made it 2" defect.
  const furtherRepairs = g.hot.hostRepairs - g.after.hostRepairs;
  const furtherRefusals = g.hot.refusedWanted - g.after.refusedWanted;
  console.log(`    KNOWN-BAD wanted: ${g.hotStars}* and health ${g.hotBroken.toFixed(3)} parked in `
    + `the garage -> ${furtherRepairs} further repairs, health ${g.hot.health.toFixed(3)}, `
    + `${furtherRefusals} refusals charged, band [${g.hot.band.from}] ${g.hot.band.objective}`
    + ` / ${g.hot.band.subtitle}`);
  check('KNOWN-BAD: the page refuses to repair a car the police are looking for',
    g.hotStars > 0 && furtherRefusals > 0 && furtherRepairs === 0 && g.hot.health < 1,
    `${g.hotStars}*, ${furtherRefusals} refusals, ${furtherRepairs} repairs, `
    + `health ${g.hot.health.toFixed(3)}`);
  check('and the page says why, rather than silently doing nothing',
    g.hot.band.from === 'garage' && /looking/.test(String(g.hot.band.subtitle)),
    `[${g.hot.band.from}] ${g.hot.band.objective} / ${g.hot.band.subtitle}`);
  await page.evaluate(() => __district.clearWanted('boot-check'));
}

// --------------------------------------------------------------- the A/B colour arms
/**
 * THE TWO HALVES OF #1 ARE SWEEPABLE OFF ONE PAGE LOAD, which is the only reason an A/B of them
 * can hold camera, geometry, streaming, traffic, crowd and the cloud deck fixed. `traffic-selftest`
 * proves the moving fleet's arm offline, bit for bit; this is the PARKED pool's arm and the host
 * wire that reaches both — neither of which any offline gate imports.
 *
 * Patching one of this pair and leaving the other is the defect shape these two modules have now
 * produced three times, so the sibling gets a check in the same round rather than the next one.
 */
{
  const arm = await page.evaluate(() => {
    const D = window.__district;
    const before = D.carPaintTint();
    const off = D.setCarPaintTint(0);
    const on = D.setCarPaintTint(1);
    const legacy = D.setCarTone(true);
    const shipped = D.setCarTone(false);
    return { before, off, on, legacy, shipped };
  });
  /**
   * `recolourParked` returns `{ legacy, cars: 0 }` with NO `span` when the pool is empty, and the
   * first version of this line guarded the null and then called `.span.toFixed(2)` on it — so an
   * empty pool would have THROWN here rather than failing the check below. CLAUDE.md: "a tool
   * that throws is not a tool that passes, and nobody notices which". Found by a blind reviewer.
   */
  const span = (x) => (x && Number.isFinite(x.span) ? `x${x.span.toFixed(2)}` : 'no span');
  const side = (name, lo, hi) => (lo && lo.cars > 0
    ? `${lo.cars} cars, legacy span ${span(lo)} -> shipped ${span(hi)}`
    : `NO ${name.toUpperCase()}`);
  console.log(`  tone arms: parked ${side('parked pool', arm.legacy.parked, arm.shipped.parked)}` +
    `; traffic ${side('fleet', arm.legacy.traffic, arm.shipped.traffic)}`);
  check('the page exposes the paint-slot tint as an arm, and it is shipped ON',
    arm.before.value === 1 && arm.off.value === 0 && arm.on.value === 1,
    `${arm.before.value} -> ${arm.off.value} -> ${arm.on.value}`);
  /**
   * BOTH POOLS, OR THE ARM MEASURES HALF THE FLEET. A `setCarTone` that silently returned null for
   * one of them would still print a legacy span and still look like a working A/B.
   */
  check('and setCarTone reaches BOTH fleets, not one of them',
    !!(arm.legacy.parked && arm.legacy.traffic && arm.legacy.parked.cars > 0
      && arm.legacy.traffic.cars > 0),
    `parked ${arm.legacy.parked?.cars ?? 'null'}, traffic ${arm.legacy.traffic?.cars ?? 'null'}`);
  check('the parked pool narrows under the legacy rule, so its arm is not a no-op',
    Number.isFinite(arm.legacy.parked?.span) && Number.isFinite(arm.shipped.parked?.span)
      && arm.legacy.parked.span < arm.shipped.parked.span / 5,
    `${span(arm.legacy.parked)} against ${span(arm.shipped.parked)}`);
  check('and so does the moving fleet, through the same one call',
    Number.isFinite(arm.legacy.traffic?.span) && Number.isFinite(arm.shipped.traffic?.span)
      && arm.legacy.traffic.span < arm.shipped.traffic.span / 5,
    `${span(arm.legacy.traffic)} against ${span(arm.shipped.traffic)}`);
  /**
   * AND THE PAGE IS LEFT AS IT WAS FOUND. An arm that leaves the district in its before-state is
   * how a later section in the same run measures the wrong build — this file's own run-over arm
   * was once poisoned by an earlier arm's parked car, and that is the same shape.
   */
  const after = await page.evaluate(() => window.__district.carPaintTint());
  check('and the page is left in the shipped state, so no later arm inherits a swept one',
    after.value === 1 && arm.shipped.parked?.span > 5 && arm.shipped.traffic?.span > 5,
    `tint ${after.value}, parked ${span(arm.shipped.parked)}, traffic ${span(arm.shipped.traffic)}`);
}

/**
 * THE WALK THE HOST REPORTS, which is the wire nothing offline can reach.
 *
 * `src/pursuit.js`'s `bestApproach` lets a unit stop at the network's closest approach however far
 * that is, and `arrestSeconds(d)` prices the officer's walk from there. The module cannot see
 * either number: it takes `player.holdSeconds` from the frame loop, and on the first wiring that
 * field was DROPPED by `_sanitize`'s whitelist, so an arrest 508 m from the nearest road still
 * took 4.0 s instead of 72.7. `wanted-test` §d3 gates the module and `pursuit-test` the function;
 * only this can see district/main.js actually computing and passing it.
 *
 * THE ARM WAITS ON THE FLEET TO ARRIVE, so it reads `bustNeeds` and the FALLBACK COUNTER rather
 * than waiting for an arrest: `bustNeeds` is latched the moment the clock arms, and a delta of 0
 * on `bustNoWalk` over the window is what says the host spoke. The counter is a delta because the
 * arm above drives `wanted.update` directly with no walk and legitimately increments it.
 *
 * `setTimeScale` BUYS THIS ONE SOMETHING, unlike the wedged-car arm: the pursuit's units move at
 * `speed * dt` inside the sim loop rather than through `stepFixed`, so the whole loop running
 * `timeScale` times moves them `timeScale` times as far. The car does not need to travel at all.
 *
 * LAST IN THE FILE, AND THAT IS NOT TIDINESS. This arm sets four stars and gets the player
 * arrested, which respawns the car and aborts whatever was running. Placed mid-file it broke five
 * checks in the run-over and garage arms below it — the second time in one session that an arm of
 * mine was a dirty tree for the arms after it. An arm that cannot avoid perturbing the page goes
 * where there is nothing left to perturb.
 *
 * AND THE SPOT IS CHOSEN BY DISTANCE FROM THE ROAD, not from the spawn. The first version walked
 * 84 m out from the spawn on sixteen bearings and took the first clear one — which was 3.0 m from
 * a road, so the ordinary 28 m reach arrested it in 4 s and the arm reported "0 units held" over
 * a build that works. `__district.roadDistance` is the router's own projection, so the gate and
 * the game agree about where the roads are.
 */
{
  const walk = await page.evaluate(async () => {
    const d = __district;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    d.setMode('car');
    d.clearWanted('boot-check');
    d.setBodyCollision(false);
    /**
     * FAR ENOUGH OFF A ROAD THAT THE WALK IS LONGER THAN THE FLOOR, or the arm cannot tell the
     * new clock from the old one: `arrestSeconds` is flat out to `reachRadius`. The spot is read
     * off the fleet's own reach rather than typed, x3, and the position is checked against the
     * road network before the arm commits to it.
     */
    const reach = d.pursuitReach();
    const want = reach * 2;
    const base = d.district.meta.spawn;
    let spot = null, bestFound = 0;
    /**
     * A ZERO REACH IS A HANG, NOT A FAILURE. district/main.js builds the pursuit on the first wanted
     * level and `pursuitReach()` reads 0 until then, so the search below would step by 0 for ever and
     * freeze the page with nothing printed — found by a probe that ran this arm on a fresh page and
     * sat for 30 minutes. Here the bust arm earlier in the file has always built it; that is a fact
     * about file order, so it is checked rather than assumed, and it fails as the subject check.
     */
    if (!(reach > 0)) return { why: 'no pursuit to read a reach from', reach, want: 0, bestFound,
      heldN: 0, needs: null, noWalk: 0, best: null, stars: 0, at: null, roadD: null };
    for (let step = want; step <= want * 4 && !spot; step += reach) {
      for (let ang = 0; ang < 24 && !spot; ang++) {
        const a = ang * Math.PI / 12;
        const x = base.x + Math.cos(a) * step, z = base.z + Math.sin(a) * step;
        if (d.clearAt && !d.clearAt(x, z, 1.0)) continue;        // no room for the car
        const nr = d.nearestRoad(x, z);
        if (!nr) continue;
        bestFound = Math.max(bestFound, nr.dist);
        if (nr.dist <= want) continue;
        /**
         * AND THE OFFICER'S WALK HAS TO BE CLEAR, by the same `clearAt` the module samples it
         * with. Without this the arm picked (-364, 199) — 57.4 m from a road and with a building
         * across the line — so `_footPathClear` refused the walk intermittently, `u.held`
         * flickered, and `_watchBust` reset the clock every few frames: it latched 8.205 s
         * correctly and then advanced 0.145 s over 103 rendered frames. The arm reported "0 busts"
         * over a page that was behaving exactly as designed, because an officer may not walk
         * through a wall. Find the subject before sampling it.
         */
        const n = Math.max(1, Math.ceil(nr.dist));
        let clear = true;
        for (let k = 0; k <= n && clear; k++) {
          const f = k / n;
          if (!d.clearAt(x + (nr.x - x) * f, z + (nr.z - z) * f, 0.4)) clear = false;
        }
        if (!clear) continue;
        spot = { x, z, roadD: nr.dist };
      }
    }
    if (!spot) return { why: 'no remote spot', reach, want, bestFound, heldN: 0,
      needs: null, noWalk: 0, best: null, stars: 0, at: null, roadD: bestFound };
    d.placeAt(spot.x, spot.z, 0);
    /**
     * A CRIME AT THE SPOT, NOT `setWanted`. `setWanted` raises the level and says nothing about
     * WHERE, so `lastKnown` kept whatever an earlier arm left it — and both hosts drive
     * `pursuit.update` with `plan.target`, the last-known anchor, so the fleet converged on a
     * point 140 m from the car and `bestApproach` reported 1.224 m while the car sat 57.4 m from
     * any road. The arm read "0 units held" over a build that works. `officerDown` carries
     * `min: 4`, so this is the same four stars with the scene attached.
     */
    d.reportCrime('officerDown', { at: { x: spot.x, z: spot.z } });
    const noWalk0 = d.wantedReport().stats.bustNoWalk ?? 0;
    /**
     * A BASELINE, BECAUSE `busts` IS A LIFETIME COUNT and the bust arm earlier in this file has
     * already made one. Without it the phase-1 loop's `busts > 0` break fired on frame 0, the arm
     * never ran, and `bustNeeds` read the value THAT arm had latched — 4 s — which the gate then
     * reported as the page running the wrong clock. CLAUDE.md records the same class exactly:
     * "a level where a delta was meant: `respawns > 0` after an earlier arm in the same page load
     * had already made it 2."
     */
    const busts0 = d.bustReport().busts;
    /**
     * AND A BASELINE FOR THE CLOCK STARTING, for the same reason and with the same trap one level
     * down. `bustNeeds` is LATCHED and survives the arrest that latched it, so until this arm's
     * clock arms it holds the bust arm's 4 s; reading it as "the clock this arm is running" is a
     * level where a delta was meant. `stats.bustHolds` counts clock starts, and `_watchBust`
     * latches `bustNeeds` in the same call that increments it, so a rise in `bustHolds` is the one
     * signal that says the `bustNeeds` beside it belongs to THIS arm.
     */
    const holds0 = d.wantedReport().stats.bustHolds ?? 0;
    let armed = null, armedHolds = 0, frameNo = 0;
    const noteArm = (w) => {
      const holds = (w.stats.bustHolds ?? 0) - holds0;
      if (holds <= armedHolds) return false;
      armedHolds = holds;
      if (!armed) armed = { frame: frameNo, needs: w.bustNeeds, holds };
      else armed.holds = holds;
      return true;
    };
    /**
     * TWO PHASES, because one `timeScale` cannot serve both. Bringing six units in from a
     * 130-390 m spawn band needs the sim run fast; reading a clock that is 8 s long needs it run
     * slow, and at 40 one rendered frame is 2 s of sim, so an 8 s arrest is four samples and can
     * complete between two of them. The first phase waits on the FLEET, the second on the CLOCK,
     * and each reports which bound ended it.
     */
    /**
     * `timeScale` 4, NOT 40, AND THAT IS WHY THE FIRST VERSION COULD NOT EXPLAIN ITSELF. At 40 one
     * rendered frame is 2 s of sim, the whole held-and-latch sequence happens between two samples,
     * and the arm could only report the state either side of it: no holding unit at any sample, a
     * completed arrest, and a 4 s clock it could not account for. At 4 a frame is 0.2 s, the fleet
     * still closes 4.4 m per frame from a 130-390 m spawn band, and the latch is visible.
     *
     * The budget is the real bound and it is reported: 390 m at 4.4 m a frame is 89 frames.
     */
    d.setTimeScale(4);
    let why = 'fleet frames', needs = null, heldN = 0, lastIn = null;
    /**
     * WHERE THE CAR AND THE HOLDING UNIT WERE WHEN IT HAPPENED. The first version asserted the
     * clock's VALUE and failed at 4 s against an expected 8.2 — and could not say whether the host
     * was wrong or the car had moved, because it recorded neither. A check that cannot distinguish
     * its own subject moving from the code being broken is an argument, not a measurement.
     */
    let trail = null;
    for (let i = 0; i < 220 && heldN === 0; i++) {
      await frame();
      frameNo++;
      const f = d.wantedReport().fleet;
      heldN = Math.max(heldN, f ? (f.held ?? 0) : 0);
      const at = { x: d.vehicle.position.x, z: d.vehicle.position.z };
      let hd = Infinity;
      for (const u of d.pursuitPositions ? d.pursuitPositions() : []) {
        if (!u.held) continue;
        hd = Math.min(hd, Math.hypot(u.x - at.x, u.z - at.z));
      }
      const w0 = d.wantedReport();
      noteArm(w0);
      /**
       * THE FIRST HOLDING UNIT, which is what `heldD` is for. This used to be "the latch frame" and
       * recorded `bustNeeds` beside it, and the two are not one frame: `district/main.js` runs
       * `wantedBridge.update` BEFORE `pursuit.update` inside each sim step, so a unit that becomes
       * held in the LAST step of a rendered frame is reported held with the clock not yet started,
       * and `bustNeeds` still reads the previous arrest's value. The latch is `armed`, above.
       */
      if (!trail && Number.isFinite(hd)) {
        trail = { carRoadD: d.roadDistance(at.x, at.z),
          drift: Math.hypot(at.x - spot.x, at.z - spot.z),
          heldD: +hd.toFixed(2), frame: frameNo, armedYet: armed != null };
      }
      if (d.bustReport().busts > busts0) { why = 'busted before the clock could be read'; break; }
    }
    if (heldN > 0) {
      /**
       * THE BUDGET IS DERIVED FROM THE CLOCK IT IS WATCHING, which the first version was not: 60
       * frames at `timeScale` 2 is 6.0 s of sim against an 8.2 s arrest, so the arm ran out of
       * frames and reported "0 busts" over a page that was 2 s from making one. A budget smaller
       * than the quantity it measures is not a safety net, it is a second bound — CLAUDE.md's
       * "two bounds that are numerically coincident" with the coincidence gone the wrong way.
       *
       * AND FROM THE CLOCK THIS ARM ARMED, which the second version was not. It took
       * `bustNeeds` straight after phase 1, under a comment saying "the latch has already been
       * captured by phase 1" — true when the unit came to a hold in steps 1-3 of a frame's four,
       * false when it came in step 4, because the clock then starts in the NEXT frame's first
       * step. `bustNeeds` was then the bust arm's 4 s, the budget was
       * ceil(4 / 0.2 x 2.5) = 50 frames = 10.0 s of sim against a 25.154 s walk, and the arm
       * ended on "clock frames" with the clock 9.933 s in — 1 run in 3 on 2026-11-02, every other
       * line of the arm correct. Reproduced on demand 2026-11-17 by a probe that ran this arm on a
       * fresh page at `timeScale` 1 from frame 6, which makes every step the last of its frame: a
       * unit held on frame 31 with the clock not started, `bustNeeds` read the default 4 s, the old
       * budget came to 50 frames, and the arrest took 127. The same probe at `timeScale` 4 held on
       * frame 12 with the clock already running and both budgets 315 frames, which is why the arm
       * passed two runs in three. So the budget is set from the clock's latched value once
       * `bustHolds` has risen (in phase 1 or here) and re-set if it rises again (a clock that
       * resets and restarts is owed its whole length), with a short bound on the wait for the
       * latch itself and a cap on the whole, and the arm says which of the three ended it.
       *
       * `timeScale` 4 is 0.2 s of sim a frame; x2.5 of the needed frames is the margin.
       */
      d.setTimeScale(4);
      const LATCH_WAIT = 20, CAP = 600;
      const budget = (s) => Math.ceil(s / (4 * 0.05) * 2.5);
      // The common case: the clock armed inside phase 1's last frame, so `noteArm` has already
      // consumed that rise and will not report it again here.
      let deadline = armed ? budget(armed.needs) : null;
      why = 'latch frames';
      for (let i = 0; i < CAP; i++) {
        if (deadline === null && i >= LATCH_WAIT) break;
        if (deadline !== null && i >= deadline) { why = 'clock frames'; break; }
        if (i === CAP - 1) why = 'frame cap';
        await frame();
        frameNo++;
        const w = d.wantedReport();
        if (noteArm(w)) deadline = i + budget(w.bustNeeds);
        if (w.hud && w.hud.bustIn != null) {
          needs = Math.max(needs ?? 0, w.hud.bustIn);
          lastIn = w.hud.bustIn;      // the live countdown, for the rate printed below
        }
        if (d.bustReport().busts > busts0) { why = 'busted'; break; }
      }
    }
    d.setTimeScale(1);
    const after = d.wantedReport();
    const units = (d.wantedReport().fleet || {});
    return { why, needs, heldN, reach, want, roadD: spot.roadD, bestFound,
      // Latched when the clock armed, and it survives the bust — see `bustNeeds` in src/wanted.js.
      bustNeeds: after.bustNeeds ?? null, busts: d.bustReport().busts - busts0, trail, lastIn, armed,
      noWalk: (after.stats.bustNoWalk ?? 0) - noWalk0,
      best: units.bestApproach ?? null, stars: after.stars,
      at: { x: spot.x, z: spot.z } };
  });
  console.log(`  parked ${walk.roadD == null ? 'n/a' : walk.roadD.toFixed(1)} m from the nearest `
    + `road (needed over ${walk.want.toFixed(1)}, the best any bearing offered was `
    + `${walk.bestFound.toFixed(1)}) at `
    + `(${walk.at ? walk.at.x.toFixed(0) : '-'}, ${walk.at ? walk.at.z.toFixed(0) : '-'}): `
    + `ended on "${walk.why}", ${walk.heldN} units held, network best approach ${walk.best}, `
    + `bustIn ${walk.needs === null ? 'n/a' : walk.needs.toFixed(2)} s, `
    + `bustNoWalk +${walk.noWalk}`);
  /**
   * THE SUBJECT FIRST, or every check below passes for the most flattering possible reason: an arm
   * that could not find a remote spot would report nothing held and read as the fleet failing.
   */
  check('the gate found somewhere further from a road than an officer can run',
    walk.roadD != null && walk.roadD > walk.want,
    `${walk.roadD == null ? 'none' : walk.roadD.toFixed(1)} m against ${walk.want.toFixed(1)}`);
  /**
   * THE ARREST ITSELF IS THE CHECK, and `bustNeeds` rather than `hudState().bustIn`. The first
   * version required a sample to catch `fleet.held > 0` and the live countdown to be non-null, and
   * both are frame-granular: at `timeScale` 40 one rendered frame is 2 s of sim, an 8 s arrest is
   * four samples, and a bust releases the units before the next report. It read "0 units held" and
   * "bustIn n/a" over a page that had just made the arrest this whole change is for. `bustNeeds`
   * is latched when the clock arms and survives the bust, so it can be read after the fact.
   *
   * AND IT IS COMPARED WITH THE ARM'S OWN ARITHMETIC, not with a literal: `arrestSeconds` of the
   * road distance the gate measured itself. Two numbers from two sources, which is the only kind
   * of agreement worth asserting — a check against 8.2 would pass for a build that had hardcoded
   * it.
   */
  /**
   * RESTATED FOR #108, AND THIS CHECK IS WHAT CAUGHT THE CHANGE. It read
   * `arrestSeconds(roadD)` — the walk from the NETWORK'S closest point — and that was right only
   * while a unit could stop there. #108's admission is local, so the unit that holds stops where
   * IT cannot get closer: measured here at 176.08 m against a road distance of 57.4, clock
   * 25.154 s against the 8.201 s this line used to want. The gate failed 1 of 81 twice running,
   * deterministically, which is the gate doing its job — the clock was right and the proxy was
   * not.
   *
   * So the bound is the distance the page itself reports for the NEAREST HOLDING UNIT, which this
   * arm already records, and the road distance is still PRINTED because the gap between the two
   * is #108's cost in the live host rather than in a probe.
   */
  const heldD = walk.trail && walk.trail.heldD != null ? Number(walk.trail.heldD) : null;
  const wantS = heldD != null ? Math.max(4.0, heldD / 7.0) : null;
  console.log(`    at the arrest: car drifted ${walk.trail ? walk.trail.drift.toFixed(2) : 'n/a'} m `
    + `from where it was placed, ${walk.trail && walk.trail.carRoadD != null
      ? walk.trail.carRoadD.toFixed(1) : 'n/a'} m from a road, nearest HOLDING unit `
    + `${walk.trail ? walk.trail.heldD : 'n/a'} m away on frame ${walk.trail ? walk.trail.frame : '-'}`
    + ` (clock ${walk.trail ? (walk.trail.armedYet ? 'already armed' : 'NOT yet armed') : 'n/a'} on`
    + ` that frame); the clock armed on frame ${walk.armed ? walk.armed.frame : 'n/a'} and latched `
    + `${walk.armed ? walk.armed.needs : 'n/a'} s, ${walk.armed ? walk.armed.holds : 0} start(s) in this arm`);
  console.log(`    the page's latched arrest clock ${walk.bustNeeds} s against this gate's own `
    + `arrestSeconds(held ${heldD == null ? 'n/a' : heldD.toFixed(2)} m) = `
    + `${wantS == null ? 'n/a' : wantS.toFixed(2)} s; the NETWORK gets within `
    + `${walk.roadD == null ? 'n/a' : walk.roadD.toFixed(1)} m, so the unit that held stopped `
    + `${heldD != null && walk.roadD != null ? (heldD - walk.roadD).toFixed(1) : 'n/a'} m further `
    + `out than the closest kerb — #108's cost, in the shipped host`);
  /**
   * WHAT THIS ARM CAN ASSERT, AND THE PARAGRAPH THAT USED TO BE HERE WAS WRONG.
   *
   * It said the arm "CANNOT reliably assert that the arrest COMPLETES", because the clock latched
   * 8.205 s and then advanced 0.145 s over 103 rendered frames while `arrest-band` busted at 37 to
   * 186 m through the other host — so "the two hosts disagree about the STICKINESS of a long
   * hold". That was filed as #108 and it is refuted: running THIS arm's own spot through
   * `tools/playtest.mjs` gives 0 of 480 held steps there too, and `u.held` never flickered (363 of
   * 363 stopped unit-frames held). The hosts agreed; the SPOT differed, and no unit could stop
   * because the admission demanded a network minimum the router cannot reach. See
   * docs/BACKLOG.md #108.
   *
   * So the completion IS asserted now, and the arm measures four things: the clock the page
   * latched is the WALK and not the floor, it equals this gate's own `arrestSeconds` of the held
   * distance the page reported, `bustNoWalk` did not move so the host supplied it rather than the
   * module falling back, and the arrest FIRES. Two independent sources agreeing, and an outcome.
   */
  /**
   * THE RATE, as `bustNeeds` minus the LAST live countdown — the two ends of one quantity. The
   * first version printed `trail.needsThen - needs`, which is the latched clock minus the HIGHEST
   * countdown seen, and came out at -4.005 s: `needsThen` is read from a report taken before the
   * latch completes inside that frame's sim steps, so it is the PREVIOUS arrest's value. Two
   * different quantities subtracted, and the negative sign is what said so.
   */
  console.log(`    the clock then advanced ${walk.bustNeeds != null && walk.lastIn != null
    ? (walk.bustNeeds - walk.lastIn).toFixed(3) : 'n/a'} s of its ${walk.bustNeeds} s over the `
    + `window, ending on "${walk.why}"`);
  /**
   * A DELTA, NOT A LEVEL. This read `trail.needsThen != null`, and `bustNeeds` is never null once
   * any arrest has latched it — the bust arm earlier in this file always has — so it passed on
   * 2026-11-02 reading "latched 4 s on frame 12": the bust arm's clock, on the frame a unit came to
   * a hold one sim step before this arm's own clock started. `bustHolds` rising is the clock
   * starting, in this arm and nowhere else.
   */
  check('the clock armed at all, so the three checks below have a subject',
    walk.armed != null && walk.armed.holds > 0,
    walk.armed ? `bustHolds +${walk.armed.holds}, latched ${walk.armed.needs} s on frame ${walk.armed.frame}`
      : 'bustHolds never rose: the clock did not start in this arm');
  check('and the clock the page ran is the WALK, not the floor',
    walk.bustNeeds !== null && walk.bustNeeds > 4.0 + 0.5,
    `${walk.bustNeeds} s against a 4.0 s floor`);
  check('and it is the walk THIS gate measures, so neither side is a literal',
    walk.bustNeeds !== null && wantS !== null && Math.abs(walk.bustNeeds - wantS) < 1.0,
    `${walk.bustNeeds} against ${wantS === null ? 'n/a' : wantS.toFixed(3)} s`);
  check('so the host supplied it, rather than the module falling back',
    walk.noWalk === 0, `bustNoWalk rose by ${walk.noWalk} over the window`);
  /**
   * AND IT COMPLETES, which #108 is what made assertable. Before it, this spot was a stalemate in
   * the shipped host: the clock armed, nothing held for long enough, and the arm ran out its
   * window. The check is the OUTCOME rather than the clock, because the clock being right was
   * already true of the build that never fired.
   */
  check('and the arrest FIRES, which is the whole of #108 in the shipped host',
    walk.why === 'busted', `ended on "${walk.why}" after ${walk.bustNeeds} s of walk`);
  /**
   * AND THE MODULE'S OWN FLOOR AGREES WITH THE ROAD QUERY, which is the premise the whole change
   * rests on: `bestApproach` is the minimum over the pursuit's edge list and `roadDistance` is the
   * router's projection, two independent walks of the same network. #89's table had them agreeing
   * to between 0.1 and 1.1 m over nine placements; this is the same comparison on the page.
   */
  check('and the module reports the network floor the clamp was decided on',
    walk.best !== null && walk.best > walk.reach,
    `${walk.best} against a reach of ${walk.reach.toFixed(2)} m`);
  check('which is the same number the router gives, by two independent walks of the network',
    walk.best !== null && walk.roadD != null && Math.abs(walk.best - walk.roadD) < 2,
    `bestApproach ${walk.best} against roadDistance ${
      walk.roadD == null ? 'n/a' : walk.roadD.toFixed(3)} m`);
  /**
   * AND PUT THE PAGE BACK, because this arm arrests the player: the car respawns, the mission
   * aborts and the wanted level is spent. Nothing runs after it, and it still restores, because
   * "nothing runs after it" is a fact about today's file order rather than a property of the arm.
   */
  await page.evaluate(() => {
    __district.clearWanted('boot-check');
    __district.setTimeScale(1);
    __district.placeAt(__district.district.meta.spawn.x, __district.district.meta.spawn.z, 0);
  });
}


/**
 * THE WEDGED-CAR CUE, WHICH ONLY THIS GATE CAN SEE REACH THE PAGE.
 *
 * `src/vehicle.js` owns the detector and `tools/blocker-test.mjs` gates it against real geometry:
 * a car crept into a 4 m bay travels 0.305 m under full throttle, pressing the wall 92 times a
 * second, and reverse covers 63.18 m from the same pin — x207. `src/hud.js`'s `composeBand` owns
 * the precedence and hud-cue's ladder gates that. What lives ONLY in district/main.js is the one
 * line that passes `composeStuck(vehicle)` into the band, and nothing offline imports that file.
 *
 * READ OFF THE DOM, like the arm above it, because the state object is not what a player sees:
 * the `stuck` tenant sets `ownSubtitle`, and the whole content of the line is the one word in the
 * subtitle, so a build that composed it correctly and failed to paint it would be invisible to a
 * check on `state.subtitle`.
 *
 * AT A REAL PIN IN THE SHIPPED DISTRICT, and the first version of this arm was void for an
 * instructive reason: it set `vehicle.stuckFor` directly, and `_trackJam` runs every physics step
 * and zeroed it before the band was composed. The injection failing is the detector working — but
 * it is not a measurement, so it is replaced rather than worked around.
 *
 * (132.89, 221.48) was found by gridding the district at 5 m for clear spots with most of sixteen
 * directions blocked within 6 m and then testing each by creeping in and holding full throttle:
 * 388 candidates, 5 real pins. Offline it gives forward 0.183 m against reverse 28.7 m with 94
 * contacts a second, which is the playtester's 0.34 m and ~96/s. tools/blocker-test.mjs asserts
 * that; what is asserted HERE is only that the line reaches the page.
 *
 * BOUNDED BY THE STATE, NOT THE WALL CLOCK, the way the run-over arm above is. district/main.js
 * clamps dt to 0.05 and `stepFixed` caps at 16 substeps of 1/120, so the physics advances at most
 * 0.133 s per rendered frame however long the frame takes — `setTimeScale` cannot buy more than
 * that. The run ends when `stuckFor` clears the dwell, with a generous wall-clock backstop that
 * never decides a pass, and the reason it ended is reported.
 */
{
  const jam = await page.evaluate(async () => {
    const d = __district;
    const v = d.vehicle;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const read = () => {
      const h = d.hud();
      return { obj: h.elObjText ? h.elObjText.textContent : '',
        sub: h.elSub ? h.elSub.textContent : '' };
    };
    d.setMode('car');
    d.clearWanted('boot-check');
    d.setBodyCollision(true);
    /**
     * THE ARM OWNS THE CAR'S WRECK STATE, AND READS WRECKS AS A DELTA. It sat below the verdict,
     * unreachable, from #89's commit until 2026-10-17, and the file grew a dozen arms above it in
     * that time. `wreckReport().wrecks` is cumulative since page load, so any earlier arm that
     * wrecked the car would have ended this one on its first frame reading "wrecked" — CLAUDE.md's
     * "a level where a delta was meant". And a car handed over damaged pulls to one side.
     */
    d.repairCar();
    /**
     * AND IT WAITS OUT A HOLD IT DID NOT START. Revived, its first run failed both checks on a car
     * that never touched the wall: the arrest arm above ends on "busted", the band read "BUSTED"
     * as this arm placed its car, and the fade then ran `respawnCar()` — which put the car on a
     * road away from the pin, where full throttle met nothing for 420 s. The holds run on SIM
     * time, so a raised timeScale drains one in a few frames; the count is reported.
     */
    d.setAutopilot(() => v.setControls({ throttle: 0, brake: 1, steer: 0, handbrake: false }));
    d.setTimeScale(8);
    /**
     * AND A BUST ARMED ON THE ARM ABOVE'S LAST FRAME READ AS NO HOLD AT ALL. The arrest arm breaks
     * on the frame its bust lands, and the host's sim loop runs `bustWatch` BEFORE the wanted
     * bridge fires 'busted' - so a bust in the last iteration of that frame leaves `bustedFor` at
     * its armed 1e-9, which `bustReport()` publishes as `fadeFor` 0.00. Read without a frame in
     * between, that is "no hold": on 2026-11-18 this arm drained 0 frames, read "BUSTED" three
     * frames later, and the fade's respawnCar() moved the car off the pin mid-creep - "wrecked",
     * 1 contact, both checks failed - where twelve runs on other trees that day drained 10 frames
     * and passed. One braked frame here runs bustWatch eight times, so the hold reads as one.
     */
    await frame();
    let drained = 1;
    while ((d.bustReport().fadeFor > 0 || d.wreckReport().heldFor > 0) && drained < 80) {
      await frame();
      drained++;
    }
    d.setTimeScale(1);
    d.clearWanted('boot-check');
    d.repairCar();
    const wrecks0 = d.wreckReport().wrecks;
    d.placeAt(132.89, 221.48, 1.571);
    for (let i = 0; i < 3; i++) await frame();
    const quiet = read();
    // Crept in at 0.35 so the impact is gentle: a hard nose-in WRECKS the car, and a wreck is a
    // different tenant with its own cue. Then full throttle, which is the state under test.
    let phase = 'creep';
    d.setAutopilot(() => {
      v.setControls({ throttle: phase === 'creep' ? 0.35 : 1, brake: 0, steer: 0,
        handbrake: false });
    });
    const t0 = Date.now();
    let why = 'stuck';
    for (let i = 0; i < 400; i++) {
      await frame();
      if (phase === 'creep' && v.contacts > 20) phase = 'push';
      if (v.stuckFor >= 4.0) break;
      if (d.wreckReport().wrecks > wrecks0) { why = 'wrecked'; break; }
      /**
       * THE WALL CLOCK IS A SAFETY NET AGAINST A HANG, NOT A BUDGET, AND AT 240 s IT WAS BOTH.
       *
       * This arm waits on the CAR TO TRAVEL, so `setTimeScale` cannot buy it anything —
       * `stepFixed` caps the physics at 0.133 s of sim per rendered frame however long the frame
       * takes (see CLAUDE.md). Its real bound is the 400-frame budget above. At roughly 0.6 s a
       * frame through SwiftShader, 400 frames IS 240 s, so the two bounds were numerically
       * coincident on this box and which one fired was decided by how fast the machine felt.
       * It fired the clock at `stuckFor 3.80` against a 4.0 threshold — 5% short — and reported
       * "wall clock", which is the one thing that stopped this being read as a behaviour change.
       *
       * 420 s is 400 frames at 1.05 s a frame, which is a slow box rather than a hung one. On a
       * healthy box the loop still exits on the STATE and costs nothing extra; this only changes
       * which bound is reachable. CLAUDE.md: "a check that compares against an absolute number
       * needs the same sweep a measurement does", and "bound such an arm on the STATE rather than
       * the wall clock, and report which of the two ended the run" — it does report, and that is
       * what made this diagnosable in one run.
       *
       * AND 420 s WAS STILL A BUDGET, the second time for this arm. On 2026-10-19 the merged tree
       * (1,228 lamps since #137) ran on a box with two builders' browsers alive, frames ran slower
       * than 1.05 s, and the clock fired at `stuckFor 3.85`, 4% short; the band then showed whatever
       * else was up, and the cue check failed as a cascade. The lamp builder's own boot-check on the
       * same lamps, on a quieter box, passed all 113. A net exists for a HANG, so it is half an hour
       * now: twice the slowest whole-gate run measured (847 s), a figure no healthy frame rate
       * reaches inside 400 frames. The 400-frame budget above is the bound; this is not a second one.
       */
      if (Date.now() - t0 > 1800000) { why = 'wall clock'; break; }
    }
    const nose = read();
    const stuckFor = v.stuckFor, contacts = v.contacts, frames = d.frames;
    // Freed: brake off the wall in reverse, and the line must go.
    d.setAutopilot(() => {
      v.setControls({ throttle: -1, brake: 0, steer: 0, handbrake: false });
    });
    for (let i = 0; i < 60 && v.stuckFor > 0; i++) await frame();
    // One more frame, so the band has been composed from the cleared clock; then the TENANT as well
    // as the text, because the HUD dirty-flags its panels and a text that is no longer composed is
    // not necessarily a text that has been cleared (CLAUDE.md: assert the tenant, not the screen).
    await frame();
    const after = read();
    const fromAfter = d.bandReport().from, stuckAfter = v.stuckFor;
    d.setAutopilot(null);
    return { quiet, nose, after, fromAfter, stuckAfter, stuckFor, contacts, frames, why, drained,
      wrecks: d.wreckReport().wrecks - wrecks0 };
  });
  console.log(`  wedged at the pin: "${jam.quiet.obj}" -> "${jam.nose.obj}" / "${jam.nose.sub}", `
    + `then "${jam.after.obj}"`);
  console.log(`    ended on "${jam.why}" with stuckFor ${jam.stuckFor.toFixed(2)} s, `
    + `${jam.contacts} contacts, ${jam.wrecks} wrecks; an earlier arm's hold drained in ${jam.drained} frames`);
  check('the car got itself wedged on the page rather than wrecked or timed out',
    jam.why === 'stuck' && jam.wrecks === 0 && jam.stuckFor >= 4.0,
    `ended on "${jam.why}", stuckFor ${jam.stuckFor.toFixed(2)} s, wrecks ${jam.wrecks}`);
  check('a wedged car reaches the page, with the one word that gets it out',
    jam.nose.obj.includes('WEDGED') && jam.nose.sub === 'reverse',
    `"${jam.nose.obj}" / "${jam.nose.sub}"`);
  check('KNOWN-BAD: and it is gone once the car frees itself, so it is not a stuck panel',
    !jam.quiet.obj.includes('WEDGED') && jam.fromAfter !== 'stuck' && !(jam.stuckAfter > 0),
    `before "${jam.quiet.obj}", after: the band is composed by "${jam.fromAfter}" with stuckFor `
    + `${jam.stuckAfter}, its text "${jam.after.obj}"`);
}


// -------------------------------------------------------- parked cars are solid (#126)
/**
 * THE HOST WIRE FOR #126, which no offline gate can reach. `tools/blocker-test.mjs` gates
 * CarBlockers and the car's response to it against a car the test builds itself; what only this
 * page has is the wire — that `vehicle.blockers` IS the CarBlockers, and that the frame loop hands
 * it the cars the parked pool is actually DRAWING. Either can be lost with every offline check
 * green, and the car is back to driving through every parked car in the district.
 *
 * It drives into the SIDE of a drawn parked car from the carriageway, which is the one approach
 * with no other parked car in the way, and asserts the car stopped at it and that the contact was
 * the box's — `carBlockers.stats.contacts` counts only box contacts, so a fleet car crossing in
 * front cannot pass for it. The street is the car's own: the direction to the nearest road must
 * be square to the parked car's length, or a junction's other road has been picked.
 *
 * It charges a crash and a crime, so it restores the page: repaired, cleared, back at the spawn.
 */
{
  const pk = await page.evaluate(async () => {
    const d = __district, v = d.vehicle;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    d.setMode('car');
    d.clearWanted('boot-check');
    d.setBodyCollision(true);
    d.repairCar();
    d.setAutopilot(() => v.setControls({ throttle: 0, brake: 1, steer: 0, handbrake: false }));
    for (let i = 0; i < 3; i++) await frame();
    const drawn = d.furniture.parkedSolids().boxes;
    let target = null;
    for (const b of drawn) {
      const r = d.nearestRoad(b.x, b.z);
      if (!r || !(r.dist > 2 && r.dist < 9)) continue;
      const nx = (r.x - b.x) / r.dist, nz = (r.z - b.z) / r.dist;
      const along = Math.abs(nx * Math.sin(b.yaw) + nz * Math.cos(b.yaw));
      if (along > 0.3) continue;                       // not square to its length: another road
      const dd = Math.hypot(b.x - v.position.x, b.z - v.position.z);
      if (!target || dd < target.dd) target = { b, nx, nz, dd, roadDist: r.dist, along };
    }
    if (!target) return { drawn: drawn.length, target: null };
    const { b, nx, nz } = target;
    const gap = 3.0;
    const startD = b.hx + 2.15 + gap;                  // our nose is 2.15 m ahead of our centre
    d.placeAt(b.x + nx * startD, b.z + nz * startD, Math.atan2(-nx, -nz));
    for (let i = 0; i < 3; i++) await frame();
    const signed = () => (v.position.x - b.x) * nx + (v.position.z - b.z) * nz;
    const box0 = d.carBlockers.stats.contacts, car0 = v.contacts, health0 = d.damage.health;
    const placed = signed();
    let minD = placed, frames = 0, topKmh = 0;
    d.setAutopilot(() => v.setControls({ throttle: 0.5, brake: 0, steer: 0, handbrake: false }));
    const t0 = Date.now();
    // WHICH BOUND ENDED THE DRIVE, and the wall clock is a hang detector rather than a second budget.
    // It was 180 s, and on 2026-10-22 at load 10 the page ran 6.2 s a frame: the drive stopped after 29
    // of its 90 frames, 0.9 m short of the parked car, and read as "0 box contacts" — a collision
    // failure the arm never got near enough to test, with nothing in the output saying the clock had
    // ended it. 90 frames at that rate is 558 s; 900 s sits above it.
    let why = 'frameCap';
    for (; frames < 90; frames++) {
      await frame();
      minD = Math.min(minD, signed());
      topKmh = Math.max(topKmh, v.speed * 3.6);
      if (d.carBlockers.stats.contacts > box0 + 30) { why = 'contact'; break; }
      if (Date.now() - t0 > 900000) { why = 'wallClock'; break; }
    }
    const out = { drawn: drawn.length, target: { x: +b.x.toFixed(2), z: +b.z.toFixed(2), hx: +b.hx.toFixed(3),
        hz: +b.hz.toFixed(3), roadDist: +target.roadDist.toFixed(2), along: +target.along.toFixed(3) },
      why, wallS: +((Date.now() - t0) / 1000).toFixed(1),
      placed: +placed.toFixed(3), minD: +minD.toFixed(3), frames, topKmh: +topKmh.toFixed(1),
      boxContacts: d.carBlockers.stats.contacts - box0, carContacts: v.contacts - car0,
      health0, health: d.damage.health, ghosted: d.carBlockers.stats.ghosted };
    // #126 part 2: the rigid street furniture reaches the SAME index. No drive — the car into a pole
    // is blocker-test's, against a car it builds — only the wire: the page's CarBlockers holds the
    // builder's own list, and a probe circle on a lamp pole is pushed off it and named a prop.
    const solids = d.furniture.rigidSolids();
    const kinds = {};
    for (const c of solids) kinds[c.kind] = (kinds[c.kind] ?? 0) + 1;
    // Off the pole TOWARDS ITS ROAD, so the push cannot land against the building behind the
    // pavement and be walked back into the pole by the walls' last word.
    let pole = null, ux = 0, uz = 0;
    for (const c of solids) {
      if (c.kind !== 'lamp') continue;
      const r = d.nearestRoad(c.x, c.z);
      if (!r || !(r.dist > 1)) continue;
      pole = c; ux = (r.x - c.x) / r.dist; uz = (r.z - c.z) / r.dist;
      break;
    }
    const probe = pole ? d.carBlockers.resolveCircle(pole.x + 0.5 * ux, pole.z + 0.5 * uz, 0.95) : null;
    out.statics = { held: d.carBlockers.stats.statics, built: solids.length, kinds,
      probe: probe ? { prop: probe.prop ?? null, depth: +probe.depth.toFixed(3),
        clear: +(Math.hypot(probe.x - pole.x, probe.z - pole.z) - pole.r - 0.95).toFixed(4) } : null };
    d.setAutopilot(null);
    d.repairCar();
    d.clearWanted('boot-check');
    d.placeAt(d.district.meta.spawn.x, d.district.meta.spawn.z, 0);
    for (let i = 0; i < 2; i++) await frame();
    return out;
  });
  console.log(`  parked cars: ${pk.drawn} drawn; target ${JSON.stringify(pk.target)}`);
  if (pk.target) {
    console.log(`    from ${pk.placed} m off its centre to a closest ${pk.minD} m in ${pk.frames} frames `
      + `(ended on "${pk.why}" after ${pk.wallS} s of wall clock), `
      + `top ${pk.topKmh} km/h; ${pk.boxContacts} box contacts, ${pk.carContacts} car contact steps, `
      + `health ${pk.health0.toFixed(3)} -> ${pk.health.toFixed(3)}`);
  }
  check('the page draws parked cars and one has its own street beside it to approach from',
    pk.drawn > 0 && pk.target !== null, `${pk.drawn} drawn, target ${JSON.stringify(pk.target)}`);
  check('driven into its side, the car touches the PARKED CAR — a box contact, not a fleet car',
    pk.target && pk.boxContacts > 0 && pk.carContacts > 0,
    `box contacts ${pk.boxContacts}, car contact steps ${pk.carContacts}, the drive ended on "${pk.why}"`);
  // Against the side the car's centre stops at hx + the nose's 2.15 m; through it, this goes to
  // zero and then negative, which is the shipped build's answer and `car-box-wire`'s.
  check('and stops at its side: the car\'s centre never gets nearer than its nose allows',
    pk.target && pk.minD > pk.target.hx + 1.5,
    pk.target ? `closest ${pk.minD} m against ${(pk.target.hx + 1.5).toFixed(2)} (hx + 1.5)` : 'no target');
  check('and the hit is charged, as a wall\'s would be',
    pk.target && pk.health < pk.health0, pk.target ? `health ${pk.health0} -> ${pk.health}` : 'no target');
  const st = pk.statics ?? {};
  console.log(`  street furniture solids: ${st.held} held of ${st.built} built, ${JSON.stringify(st.kinds)}; `
    + `a body circle 0.5 m off a lamp pole -> ${JSON.stringify(st.probe)}`);
  check('the car\'s blockers hold the street furniture the page built, every one of it (#126 part 2)',
    st.built > 0 && st.held === st.built && (st.kinds?.lamp ?? 0) > 0 && (st.kinds?.tree ?? 0) > 0,
    `${st.held} held, ${st.built} built`);
  check('and a body circle on a lamp pole is pushed clear of it and named a prop',
    st.probe && st.probe.prop === 'lamp' && st.probe.clear >= 0 && st.probe.clear < 0.01,
    JSON.stringify(st.probe));
}


// -------------------------------------------------------- handing a job back (#106)
/**
 * THE HOST WIRE FOR #106, which is the only part of it no offline gate can reach.
 * `tools/mission-test.mjs` §14 owns the rule and the cue's two branches, in 32 checks against
 * `abortOffer` directly; what is left here is three things that only exist on the page:
 *
 *   1. A REAL KEY PRESS reaches the abort. `input.hit` reads a `keydown` on the window, so the
 *      arm dispatches a genuine KeyboardEvent rather than poking a flag — that is the whole
 *      path, from the browser's event to the mission ending.
 *   2. The cue reaches the SCREEN, not just the composer. `hud-cue`'s standing lesson is that
 *      every other gate over src/hud.js tests pure functions, so a panel could stop drawing
 *      entirely and the list would stay green. This reads the prompt panel's own DOM.
 *   3. The refusal while moving is the HOST's branch, and `declineRefusedMoving` is the counter
 *      that says the stop rule was applied rather than the press being lost.
 *
 * LAST IN THE FILE, because it starts and ends missions and writes the car's velocity, and
 * CLAUDE.md's rule is that an arm which cannot avoid perturbing the page goes where there is
 * nothing left to perturb. It still restores the page afterwards: "nothing runs after it" is a
 * fact about today's file order and not a property of the arm.
 *
 * IT OWNS THE CAR'S WRECK STATE, for the reason the run-over arm above learnt the hard way: a
 * wreck clock left ticking by an earlier arm is a 17.6 m teleport to `district.meta.spawn` that
 * reports itself as the feature being broken. The wedged arm immediately above this one parks
 * the car against a wall in reverse, so this is not hypothetical.
 *
 * AND IT DOES NOT DRIVE. The moving case needs only `speed >= stopMs`, so the arm writes
 * `stopMs * 2` straight into the velocity and holds the brake through `setAutopilot` — the
 * pickup arm's own trick, and 2 m/s is under src/damage.js's 2.2 m/s free-contact threshold, so
 * nothing is charged and nothing is touched. How big the margin is belongs offline.
 */
{
  const hand = await page.evaluate(async () => {
    const d = __district;
    const v = d.vehicle;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    /**
     * PLANAR, like the rule. `vehicle.speed` is `velocity.length()` and includes the vertical,
     * which right after a `placeAt` is up to 1.82 m/s of suspension settling — this arm read
     * 1.57 m/s against a planar 0 and failed its own "genuinely stopped" check. The host's
     * `focusSpeedNow` is planar in both branches now; this reads the same quantity so the arm
     * and the rule cannot disagree about what "stopped" means.
     */
    const planar = () => Math.hypot(v.velocity.x, v.velocity.z);
    const press = (code) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
    };
    // The prompt panel's own DOM, which is a different band from the objective and the subtitle.
    const cue = () => {
      const h = d.hud();
      return { text: h.elPromptText ? h.elPromptText.textContent : null,
        key: h.elKey ? h.elKey.textContent : null,
        on: h.elPrompt ? h.elPrompt.classList.contains('pv-on') : null };
    };
    d.setMode('car');
    d.clearWanted('boot-check');
    d.setBodyCollision(false);
    d.repairCar();
    const carBefore = { health: d.damage.health, ...d.wreckReport() };
    const at = d.missionBoard().markers.find((m) => m.id === 'shakedown')
      ?? d.missionBoard().markers[0];
    d.placeAt(at.x, at.z, 0);
    d.setAutopilot(() => v.setControls({ throttle: 0, brake: 1, steer: 0, handbrake: false }));
    const respawns0 = d.wreckReport().respawns;
    const declined0 = d.abortReport().declined;
    const refused0 = d.abortReport().declineRefusedMoving;

    // --- (a) stopped: the cue offers the key, and the key ends the job.
    d.startMission('shakedown');
    /**
     * SETTLE BEFORE READING. `placeAt` drops the car with its suspension unloaded, so for about
     * 0.1 s it is genuinely moving — planar 0 and 3D 1.82 — and the stop rule is RIGHT to refuse
     * then. Bounded on the STATE with a frame cap, and which of the two ended it is reported, for
     * the reason the wedged arm's own header gives: two bounds that are numerically coincident
     * are one coin toss.
     */
    // ONE FRAME FIRST, UNCONDITIONALLY. `abortReport().offer` and the prompt panel's DOM are
    // both written by the HUD block, once per rendered frame — so reading them before any frame
    // has run with a mission LIVE returns the state from a frame where `abortOffer` correctly
    // returned null. The first version read `offer: null` and `pv-on: false` with the text
    // already correct, which is the signature of a read that beat its own writer, and "settled
    // in 0 frames" is the line that said the settle loop had not supplied one.
    await frame();
    let settle = 0;
    for (; settle < 40 && planar() >= d.missionBoard().stopMs; settle++) await frame();
    const settleWhy = planar() < d.missionBoard().stopMs ? 'stopped' : 'frame cap';
    const runningBefore = d.missionReport().outcome;
    const stopped = { cue: cue(), rep: d.abortReport(), speed: planar() };
    press(d.abortReport().key);
    await frame();
    const afterPress = { outcome: d.missionReport().outcome, ...d.abortReport(),
      band: (() => { const h = d.hud(); return h.elObjText ? h.elObjText.textContent : ''; })(),
      sub: (() => { const h = d.hud(); return h.elSub ? h.elSub.textContent : ''; })(),
      // The `ended` tenant's OWN line. The screen is not it: `busted` and `wreck` outrank
      // `ended`, and this arm is last in a file whose earlier arms leave four-second holds.
      ended: d.bandReport().endedLine, bandFrom: d.bandReport().from };
    const cueGone = cue();

    // --- (b) moving: the same press is refused, and the counter says which branch took it.
    // The board latches a handed-back job, so the mission is restarted directly rather than by
    // re-entering the ring — this arm is about the abort, not about the pickup.
    d.startMission('shakedown');
    v.velocity.set(0, 0, -d.missionBoard().stopMs * 2);
    await frame();
    const moving = { cue: cue(), rep: d.abortReport(), speed: planar() };
    press(d.abortReport().key);
    await frame();
    const afterMoving = { outcome: d.missionReport().outcome, ...d.abortReport() };

    // --- (c) and a key that is NOT the abort key does nothing, so the wire is not "any keydown".
    press('KeyZ');
    await frame();
    const afterOther = { outcome: d.missionReport().outcome, ...d.abortReport() };

    // Restore: the job handed back, the car still, the hook released.
    d.abortMission('boot-check');
    v.velocity.set(0, 0, 0);
    d.setAutopilot(null);
    await frame();
    return { carBefore, respawns0, declined0, refused0, runningBefore, settle, settleWhy,
      stopped, afterPress, cueGone, moving, afterMoving, afterOther,
      respawns1: d.wreckReport().respawns, health: d.damage.health,
      stars: d.wantedReport().stars, heat: d.wantedReport().heat };
  });
  console.log(`  settled in ${hand.settle} frames (ended on "${hand.settleWhy}"), `
    + `${hand.stars}* heat ${hand.heat.toFixed(3)}`);
  console.log(`  stopped at ${hand.stopped.speed.toFixed(2)} m/s: prompt "${hand.stopped.cue.key}" `
    + `"${hand.stopped.cue.text}" (on ${hand.stopped.cue.on}), ready ${hand.stopped.rep.offer?.ready}`);
  console.log(`    pressed it: outcome ${hand.runningBefore} -> ${hand.afterPress.outcome}, `
    + `declined ${hand.declined0} -> ${hand.afterPress.declined}`);
  console.log(`    band now "${hand.afterPress.band}" / "${hand.afterPress.sub}"`);
  console.log(`  moving at ${hand.moving.speed.toFixed(2)} m/s: prompt "${hand.moving.cue.text}", `
    + `ready ${hand.moving.rep.offer?.ready}; pressed it: outcome ${hand.afterMoving.outcome}, `
    + `refusedMoving ${hand.refused0} -> ${hand.afterMoving.declineRefusedMoving}`);
  // THE RESPAWN CHECK IS FIRST, because when it fires it explains every other failure in the
  // arm. See the run-over arm for the three frames that cost a round.
  /**
   * `wreckedNow`, NOT `wrecked`. The first version read `hand.carBefore.wrecked` — a field
   * `wreckReport()` does not have — so that clause was `!undefined`, true for every build, and
   * the printed detail said `wrecked undefined` in as many words. A check whose answer is
   * guaranteed is this project's standing defect in its own gates, and here it was the FIRST
   * check in the arm, the one that exists to explain all the others when it fires.
   *
   * `heldFor` is printed and NOT asserted: only `respawnCar` zeroes the wreck clock, so an
   * un-wrecked car can carry a frozen reading from an earlier arm that will never fire. The
   * respawn COUNT across the arm is the quantity that matters, and it is asserted.
   */
  check('the abort arm was handed a repaired car with no wreck clock running',
    hand.carBefore.health >= 1 && hand.carBefore.wreckedNow === false
      && hand.respawns1 === hand.respawns0,
    `health ${hand.carBefore.health.toFixed(3)}, wreckedNow ${hand.carBefore.wreckedNow}, `
    + `heldFor ${hand.carBefore.heldFor} (printed, not asserted), `
    + `respawns ${hand.respawns0} -> ${hand.respawns1}`);
  check('a mission was actually running before the press, so both sides are not the same state',
    hand.runningBefore === 'running', `outcome ${hand.runningBefore}`);
  // AND THE ARM IS NOT WANTED, because the stop it needs is the one that gets a wanted player
  // arrested — which is this feature's own stated consequence and would read here as the key
  // not working. `clearWanted` is called above; this says it took.
  check('and the arm is not wanted, so the stop it needs cannot be an arrest instead',
    hand.stars === 0, `${hand.stars}* heat ${hand.heat.toFixed(3)}`);
  // THROUGH AN ACCESSOR, because `rep.offer` is null whenever no mission was live on the frame
  // the report was written, and `hand.stopped.rep.offer.stopMs` THREW — killing the gate after
  // two of its twelve checks had printed. CLAUDE.md records this as a detail string evaluated
  // eagerly; it is the same defect in a condition, for the second time in this round.
  const offerOf = (r) => (r && r.rep && r.rep.offer) || null;
  const stopMsOf = (r) => (offerOf(r) ? offerOf(r).stopMs : null);
  check('the composer\'s own offer reached the report, so these checks have a subject',
    !!offerOf(hand.stopped) && !!offerOf(hand.moving),
    `stopped ${JSON.stringify(offerOf(hand.stopped))}`);
  check('the car was genuinely stopped for arm (a) and genuinely moving for arm (b)',
    hand.settleWhy === 'stopped' && stopMsOf(hand.stopped) != null
      && hand.stopped.speed < stopMsOf(hand.stopped)
      && hand.moving.speed >= stopMsOf(hand.moving),
    `${hand.stopped.speed.toFixed(2)} and ${hand.moving.speed.toFixed(2)} m/s `
    + `against ${stopMsOf(hand.stopped)}, settle ended on "${hand.settleWhy}"`);
  check('the cue reaches the SCREEN, with the key in its own box',
    hand.stopped.cue.on === true && hand.stopped.cue.key === 'Q'
      && /GIVE UP/.test(hand.stopped.cue.text),
    `"${hand.stopped.cue.key}" "${hand.stopped.cue.text}", panel on ${hand.stopped.cue.on}`);
  check('a real keydown hands the job back', hand.afterPress.outcome === 'aborted',
    `outcome ${hand.runningBefore} -> ${hand.afterPress.outcome}`);
  check('and the host counted it, so the press reached the wire rather than the band moving',
    hand.afterPress.declined === hand.declined0 + 1,
    `declined ${hand.declined0} -> ${hand.afterPress.declined}`);
  // THE BAND SAYS WHY, which is the half REASON_TEXT exists for: an unmapped reason reads
  // byte-identically to a wreck. mission-test asserts the map carries the key; this asserts the
  // words reach the screen.
  /**
   * READ OFF THE `ended` TENANT, NOT THE SCREEN. The first version asserted the DOM and read
   * "BUSTED / released in 4 s" after a successful abort with 0 stars and heat 0.000 — a correct
   * screen for a page carrying an earlier arm's bust hold, saying nothing about this arm's
   * subject. `busted` is the TOP of BAND_ORDER and this arm is last in a file full of arms that
   * leave holds, so it cannot own the top; the tenant is the quantity it actually means.
   */
  check('and the mission-end line says the player handed it back, not that the car is wrecked',
    hand.afterPress.ended && /ABORTED/.test(String(hand.afterPress.ended.objective))
      && /handed it back/.test(String(hand.afterPress.ended.subtitle)),
    `tenant ${JSON.stringify(hand.afterPress.ended)}; the screen said `
    + `"${hand.afterPress.band}" / "${hand.afterPress.sub}" from "${hand.afterPress.bandFrom}"`);
  check('KNOWN-BAD: and the cue is gone once no mission is running, so it is not a stuck panel',
    hand.cueGone.on === false || !/GIVE UP/.test(hand.cueGone.text ?? ''),
    `panel on ${hand.cueGone.on}, "${hand.cueGone.text}"`);
  check('the cue names the requirement while the car is moving',
    offerOf(hand.moving)?.ready === false && /STOP/.test(hand.moving.cue.text),
    `"${hand.moving.cue.text}", ready ${offerOf(hand.moving)?.ready}`);
  check('and the same press is refused there', hand.afterMoving.outcome === 'running',
    `outcome ${hand.afterMoving.outcome}`);
  check('and the host counted the refusal, so the stop rule was applied rather than the press lost',
    hand.afterMoving.declineRefusedMoving === hand.refused0 + 1
      && hand.afterMoving.declined === hand.declined0 + 1,
    `refusedMoving ${hand.refused0} -> ${hand.afterMoving.declineRefusedMoving}, `
    + `declined still ${hand.afterMoving.declined}`);
  check('KNOWN-BAD: a different key does nothing at all, so the wire is not "any keydown"',
    hand.afterOther.outcome === 'running'
      && hand.afterOther.declined === hand.afterMoving.declined
      && hand.afterOther.declineRefusedMoving === hand.afterMoving.declineRefusedMoving,
    `outcome ${hand.afterOther.outcome}, declined ${hand.afterOther.declined}, `
    + `refused ${hand.afterOther.declineRefusedMoving}`);
  // AND THE ARM LEFT THE PAGE ALONE, rather than hoping. A non-finite speed would have been
  // counted, and a count above zero is a wire that has come loose or a NaN in the physics.
  check('the arm charged nothing and the speed stayed finite throughout',
    hand.health >= 1 && hand.afterOther.declineBadSpeed === 0,
    `health ${hand.health.toFixed(3)}, badSpeed ${hand.afterOther.declineBadSpeed}`);
}


await browser.close();
console.log(`\nBOOT: ${fail ? `FAIL — ${fail} of ${pass + fail}` : `PASS — ${pass} checks`} ` +
  `in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(fail ? 1 : 0);
