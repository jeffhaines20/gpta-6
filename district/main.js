// Phase 1b district probe: real baked geometry, chunk streaming, the Phase 1
// vehicle driving on it unchanged, stub traffic, and a time-of-day sweep.
//
// Map data © OpenStreetMap contributors (ODbL). All names are invented.

import * as THREE from '../vendor/three.module.min.js';
import { Input } from '../src/input.js';
import { Vehicle, BODY_SAMPLES, BODY_RADIUS, BODY_ENCLOSING,
  composeStuck } from '../src/vehicle.js';
import { BlockerIndex, CarBlockers, districtBounds, worldFence, composeFence } from '../src/blockers.js';
import { DamageModel, IMPACT, dynamicContact, Garage, composeGarage } from '../src/damage.js';
import { RoadGraph, followPath, ROUTE_LANE_M } from '../src/roadpath.js';
import { ChaseCamera } from '../src/camera.js';
import { StreamingWorld } from '../src/streaming.js';
import { TrafficStub } from '../src/traffic.js';
import { Pedestrians } from '../src/pedestrians.js';
import { PursuitUnits, arrestSeconds } from '../src/pursuit.js';
import { StreetFurniture, LAMP_POOL, LAMP_CANDELA, LAMP_LIGHT_COLOR, LAMP_REACH } from '../src/streetfurniture.js';
import { LightPool } from '../src/lightpool.js';
import { Player } from '../src/player.js';
import { Character } from '../src/character.js';
import { LocomotionFSM, STATE } from '../src/animfsm.js';
import { TimeOfDay, PRESETS } from '../src/daynight.js';
import { PostStack } from '../src/post.js';
import { LoadingScreen } from '../src/loading.js';
import { Sky, SKY_PRESETS } from '../src/sky.js';
import { Weather } from '../src/weather.js';
import {
  generateSignageLibrary, districtSignageBuffers, signMaterial, streetSignMaterial,
  planStreetSignage, bladeCells,
  setSignageTime, spillMaterial, soffitMaterial, setSpillScale, setSoffitScale, spillScaleOf,
} from '../src/signage.js';
import { buildingStyle } from '../src/facades.js';
import { setGlassRoom, glassRoomState } from '../src/materials.js';
import { KerbFace } from '../src/kerb.js';
import { CarContact, planFromCar } from '../src/carcontact.js';
import { castAsSheet } from '../src/sheetshadow.js';
import { buildPlayerCar, setTrafficRimScale, setTrafficTyreScale, setTrafficHubScale,
  setTrafficLampAlbedo, setGlassAlbedo, setGlassEnv, glassEnv, setCarLensArm, setShellNames, shellNames,
  setCabinGain, cabinGain, setPlateText, plateText, setLampDetail, lampDetail,
  carLensArm, setFrontLensScale, frontLensScale, frontLensLuma,
  setLensFinish, lensFinish,
  setLensProfile, lensProfile,
  setGlassFinish, glassFinish, setPaintTintOnly, paintTintOnly } from '../src/carbody.js';
import { HUD, composeBand, MINIMAP_ZOOM_M } from '../src/hud.js';
import { MissionRunner, OUTCOMES, MissionBoard, OFFER_RADIUS_M,
  composeOffer, abortOffer, ABORT_KEY, ABORT_REASON } from '../src/mission.js';
import { MISSIONS } from '../src/missions.js';
import { WantedSystem, bindPursuit, CRIMES, VictimWindow, BUST_HOLD_S, SCENE_STOP_MS,
  composeWanted, composeLaw } from '../src/wanted.js';
import { createAudio, hardnessFor } from '../src/audio.js';

const canvas = document.getElementById('c');
// antialias: false, deliberately. The flag configures multisampling on the
// DEFAULT framebuffer, and the scene is never drawn there - PostStack renders it
// into an offscreen HDR target and the only thing that reaches the default
// framebuffer is a fullscreen triangle, which has no interior edges to resolve.
// The request had therefore been inert for this build's whole life while looking,
// in this line, exactly like working anti-aliasing. Anti-aliasing now lives in
// src/post.js where the scene actually is; asking for it here as well would only
// allocate a multisampled backbuffer nothing renders into.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.2, 1400);
const input = new Input(canvas);
const chase = new ChaseCamera(camera);
chase.mode = 'car';

const hud = document.getElementById('hud');
hud.textContent = 'loading district…';

const loading = new LoadingScreen({ title: 'SARASOTA' });
// `kerbFace` with them, for the same reason: it is assigned inside a loading stage and read by
// the furniture block after it (#132), and a later `let` would be a read out of the TDZ.
let district, world, tod, post, sky, weather, kerbFace;
let signageRoot = null, signageStats = null, hud2 = null;
let hudEnabled = true;
let loadReport = null;

await loading
  .add('reading district', async () => {
    district = await (await fetch('../data/district.json')).json();
  })
  .add('generating materials', async () => {
    const _boot = new URLSearchParams(location.search);
    // ?lens=0 is the round-4 car pass turned OFF: flat lens emission and a dark
    // parked tail lens, i.e. exactly the build this round replaces. Read here,
    // before any car geometry or car material exists, because the lens falloff
    // is a uniform every car material picks up at compile time and the parked
    // reflector level is read the first time the pool's exposure is applied.
    // Same mechanism and same argument as ?kerbs=0, ?nospill=1 and ?rim=K: the
    // alternative is two trees, which is how this project has twice compared a
    // build against itself.
    if (_boot.has('lens')) {
      const k = Number(_boot.get('lens'));
      console.log('car lens arm', JSON.stringify(setCarLensArm(Number.isFinite(k) ? k : 0)));
    }
    // ?front=K is the round-5 FRONT reflector, read at the same point and for the
    // same reason: the retro palette's texels are baked the first time the parked
    // pool asks for the texture. ?front=0 is round 4 exactly.
    if (_boot.has('front')) {
      const k = Number(_boot.get('front'));
      console.log('car front lens', JSON.stringify(setFrontLensScale(Number.isFinite(k) ? k : 1)));
    }
    // ?shells=1 IS THE PRE-SHELL BUILD, and it is the only one of this round's
    // four car changes that no runtime lever can reach: a slot's shell is chosen
    // when the pool BUILDS, from its own hash modulo the shell count, and the
    // matrices are written per shell thereafter. Read here, before either pool
    // exists, for the same reason ?lens= and ?front= are.
    //
    // It is not an approximation of the before-arm. SHAPES.coupe is `{}`,
    // buildTrafficCarGeometry falls back to CAR on an empty shape object, and
    // tools/car-shapes.mjs asserts the coupe is byte-identical to no shape at
    // all - so at 1 the modulus collapses to 0 for every slot and both pools
    // emit exactly the geometry the reviewers judged. The alternative was a
    // second checkout on a second port: 1.8 GB of docs/ on a box with 9.3 GB
    // free, and the setup that cost this project a four-hour round comparing a
    // build against itself.
    if (_boot.has('shells')) {
      const k = Number(_boot.get('shells'));
      console.log('car shells', JSON.stringify(setShellNames(Number.isFinite(k) ? k : 3)));
    }
    // Constructing the world builds the material registry and facade library.
    // ?kerbs=0 streams the district with no kerb, gutter pan or parking lane, so
    // a before/after capture is ONE build on ONE port with one thing different.
    // The alternative is two trees, which is exactly how two rounds in this
    // project came back with both arms photographing the same commit.
    world = new StreamingWorld(scene, district, {
      nearRadius: 2, farRadius: 5, budgetMs: 3,
      kerbs: _boot.get('kerbs') !== '0',
      // ?frontage=lazy restores the pre-fix behaviour - every building's street
      // elevations computed on first touch, inside a timed chunk slice - so the
      // before/after for that change is one build on one port with one thing
      // different. Default (primed in the constructor) is the shipped path.
      frontage: _boot.get('frontage') === 'lazy' ? 'lazy' : 'primed',
    });
  })
  .add('atmosphere', async () => {
    sky = new Sky(renderer, scene);
    weather = new Weather(scene);
    weather.bindMaterials(world.registry);
  })
  .add('signage', async () => {
    // THE KERB EVERY PLACER STANDS BEHIND (#132), from the streamer's own plan, so it is the kerb
    // that is drawn: the sign posts here and the lamps, masts and props below all ask it.
    kerbFace = new KerbFace(district, { plan: world._kerbPlan() ?? undefined });
    // The street plan BEFORE the atlas: a post's two blades share one colourway (#134's review), so
    // the atlas bakes a cell per (name, colourway) the plan uses, and only the plan knows which.
    const streetPlan = planStreetSignage(district, { kerbFace });
    generateSignageLibrary({ streetNames: Object.values(district.streetNames ?? {}),
      bladeCells: bladeCells(streetPlan) });
    // ?nospill=1 and ?nosoffit=1 build the district WITHOUT issue #45's two
    // terms, so their TRIANGLE cost can be priced from one build on one port --
    // the same reason ?nofrontage=1 exists, and the same four-hour review round
    // it exists to prevent. For the LOOK, use setSpillScale/setSoffitScale
    // instead: those turn each term off with every triangle still in the scene,
    // which is what makes the four measurement arms one page load rather than
    // four.
    const _sq = new URLSearchParams(location.search);
    const { buckets, street, spill, glow, stats } = districtSignageBuffers(district, {
      kerbFace, streetPlan,
      spill: !_sq.has('nospill'),
      soffit: !_sq.has('nosoffit'),
      styleOf: (b) => world._capStyle(buildingStyle(b), b),
      streetDirFor: (b) => world._streetDirFor(b),
      // Both, so signage selects the same elevations the facade kit built on.
      // Passing only the primary put shopfront bays on a corner site's second
      // street with no awning or fascia above them.
      streetDirsFor: (b) => world._streetDirsFor(b),
    });
    signageRoot = new THREE.Group();
    signageRoot.name = 'signage';
    const meshOf = (buf, mat) => {
      if (!buf.pos.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
      if (buf.col && buf.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
      g.setIndex(buf.idx);
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = true; m.receiveShadow = true;
      return m;
    };
    // Both kits are double SHEETS — an awning's top over its own underside, a valance's front over its
    // back, a blade lettered on both faces — so they cast into the sun's map with the sheet depth
    // (#141 round 2, src/sheetshadow.js): without it every sun-facing awning stripes at noon.
    for (const bk of buckets) {
      const m = castAsSheet(meshOf(bk.sign, signMaterial({ time: 'dusk' })));
      if (m) signageRoot.add(m);
    }
    const sm = castAsSheet(meshOf(street, streetSignMaterial({ time: 'dusk' })));
    if (sm) signageRoot.add(sm);
    // Issue #45: the pavement pools and the awning-soffit glow. One mesh each,
    // one draw call each, and neither casts or receives a shadow -- they are not
    // surfaces, they are light lying on one. Two meshes rather than one because
    // the two terms carry independent runtime levels; see soffitMaterial.
    //
    // Neither is culled: its bounding sphere is the whole district, which is
    // fine, because frustum culling 1,428 and 1,360 triangles saves nothing
    // worth a per-bucket mesh set. They are in the transparent queue because
    // depthWrite is off.
    for (const [buf, mat, name] of [[spill, spillMaterial, 'shopSpill'],
      [glow, soffitMaterial, 'shopSoffitGlow']]) {
      if (!buf) continue;
      const pm = meshOf(buf, mat({ time: 'dusk' }));
      if (!pm) continue;
      pm.name = name;
      pm.castShadow = false; pm.receiveShadow = false;
      pm.renderOrder = 1;
      signageRoot.add(pm);
    }
    scene.add(signageRoot);
    signageStats = stats;
  })
  .add('hud', async () => {
    // DOM + 2D canvas overlay: zero WebGL draw calls, so it costs nothing against
    // the budget the rest of this file is fighting for.
    hud2 = new HUD({ district, zoomMetres: MINIMAP_ZOOM_M });
    // The debug text overlay is redundant once the real HUD is up.
    hud.style.display = 'none';
  })
  .add('lighting', async () => {
    tod = new TimeOfDay(scene, renderer);
    tod.setWorld(world);
    post = new PostStack(renderer, scene, camera);
    tod.attachPost(post);
    tod.setSky(sky, weather);
  })
  .run()
  .then((r) => { loadReport = r; });

// Street lamps: instanced geometry plus a nearest-N light pool.
//
// The chase harness measured 233 individually-meshed posts as ~70% of all draw
// calls, and 233 simultaneous PointLights would be a per-fragment loop of 233 on
// real hardware. Geometry is instanced (3 draw calls total) and only the nearest
// LIGHT_POOL_SIZE emitters are ever real lights.
// 2026-08-30: lamp coverage raised from 233. "~1000" was the estimate; the
// number actually placed was 543, then 509 once #132 stood each post behind the
// kerb. The estimate was high because that loop placed Math.floor(len / 26) lamps
// per POLYLINE SEGMENT, and 1141 of the district's 1476 drivable segments are
// shorter than 26 m and so got none (#137): 35.4% of the street had no lamp and
// 73.3% of the lamps stood on one side. It places by arc length along each whole
// edge now, sides alternating, and stands 1,228 — read `lamps.placed` below, or
// re-derive it with placeStreetLamps (src/streetfurniture.js) against
// data/district.json, rather than trusting any figure quoted in a comment.
//
// Two blind night critics independently made "there is no street lighting" their
// single highest-leverage note. Measured, they were right, and not in the way the
// audit suggested: the pool reported 233 emitters with 7 active, so the system
// looked healthy. Disabling EVERY point light changed 0.5% of pixels (mean
// |diff| 0.085/255) - the lamps were lighting nothing.
//
// Cause: the district carries 44,110 m of street centreline, so 233 lamps is one
// every 189 m against a real-world 25-30 m, and because the loop alternates sides
// each pavement got one every ~380 m. The nearest emitter to the night camera
// measured 132.7 m away against a 46 m falloff cutoff and the pool's own 130 m
// maxDistance - every lamp in the district was outside its own radius AND outside
// the selection range. Four caps compounded to produce that: a named-edge filter,
// slice(0, 240), placed < 320, and max: 400.
//
// Lamps cost 3 draw calls at any count (they are InstancedMeshes) and the pool
// still promotes only 10 emitters to real lights, so the price of this is
// triangles and nothing else.
const furniture = new StreetFurniture(scene, { max: LAMP_POOL });
// Every prop's ground footprint, kept for the crowd's collider set. See dressDistrict below.
let furnitureProps = null;
const lightPool = new LightPool(scene, { size: 10, maxDistance: 130 });
{
  // The placement loop lives in src/streetfurniture.js now (#132), so the furniture pass, the
  // crowd and every offline gate stand the same posts this page does; it is the loop that was
  // here, with each post moved behind the kerb src/kerb.js draws.
  const lamps = furniture.placeStreetLamps(district, { kerbFace });
  // #136: the light is the module's, so the globe it derives its luminance from and the light the
  // pool places are one definition (src/streetfurniture.js LAMP_CANDELA).
  for (const head of lamps.heads) lightPool.addEmitter(head.x, head.y, head.z, LAMP_CANDELA, LAMP_LIGHT_COLOR, LAMP_REACH);
  furniture.commit();
  console.log(`placed ${lamps.placed} street lamps of ${lamps.planned} stations: ${lamps.behind} moved behind `
    + `the kerb, ${lamps.redundant} on a side already lit, ${lamps.dropped + lamps.refused} with no room, `
    + `${lamps.overflow} past the pool (light pool ${lightPool.size})`);

  // ---- everything else on the street.
  //
  // Three rounds of blind critics counted the props in the frame and reached the
  // same verdict every time: "across roughly 450,000 px of visible sidewalk I
  // count zero bins, hydrants, bollards, benches, planters, trees, meters,
  // poles, cellar doors, vents, or wall clutter"; "total prop count on the
  // street is one street-name blade"; "there is one vehicle in the entire
  // street, no parked cars along either edge".
  //
  // src/streetfurniture.js dresses the whole district in ONE pass here, at load,
  // and deliberately not per chunk: the chunk-build stall is the tightest budget
  // in the project (median 11.8 ms against a warn at 8) and placement work on
  // the streamer's critical path is the worst possible place to spend it. The
  // streamer never learns this module exists.
  //
  // The cost is bounded by construction. Every static prop in the district — the
  // signals, the kerb vocabulary, the trees, the wall clutter, the road castings
  // and the overhead spans — shares ONE material and is welded into spatial
  // buckets on two tiers: tall things that read from far away in 512 m cells,
  // small things that do not in 224 m cells that switch off past 200 m. So the
  // frustum throws away most of the district and sixteen prop types cost 9-11
  // measured draw calls between them rather than one apiece. Parked cars are
  // src/carbody.js's traffic-car geometry through a single InstancedMesh, pooled
  // around the camera the way traffic and the crowd already are.
  //
  // Measured at the corridor hero camera by hiding each system in turn:
  // props +11 calls / +67.1k triangles, parked cars +1 call / +27.8k.
  // ?nofrontage=1 dresses the district WITHOUT the shopfront row, so a capture
  // harness can shoot the before and the after arm from ONE build on ONE port.
  // The alternative is two builds in two trees, which is exactly how a four-hour
  // review round in this project was spent comparing a build with itself.
  // ?shadowreach=N caps how far a prop bucket may be and still be submitted to
  // the shadow pass; 1e6 restores the old behaviour of every visible bucket
  // casting. It exists so the claim "nothing that could have cast stops casting"
  // can be DIFFED rather than argued -- tools/arm-diff.mjs against the two arms
  // of one build.
  const _q = new URLSearchParams(location.search);
  /**
   * `audit: true` makes dressDistrict record every placement's ground-level footprint. It was
   * a measurement-only flag; the crowd now uses the same list as a collider set, so it is on
   * in the shipped build. The cost is the array itself — 8,259 records, one push per prop at
   * load — and nothing per frame.
   */
  furniture.dressDistrict(district, {
    audit: true,
    kerbFace,
    shopFrontage: !_q.has('nofrontage'),
    // #145: `?foliage=test` draws the stencil's cut zones with the alpha test, as before #145, so a
    // capture of one build can carry both arms (src/streetfurniture.js COVERAGE_MODES).
    ...(_q.has('foliage') ? { foliageCoverage: _q.get('foliage') } : {}),
    // #144: `?leaf=on` lets a back-lit leaf send out the light a street lamp puts through it, at the derived
    // LEAF_TRANSMIT (one k per species); `?leaf=demo` at round 1's demonstration leaf; `?leaf=<k>` at another
    // tau / rho on every species. Off unless asked (src/streetfurniture.js FOLIAGE_TRANSMIT_DEFAULT), so a
    // capture of one build can carry both arms. The module resolves the word, so the host cannot drift from it.
    ...(_q.has('leaf') ? { leafTransmit: ['on', 'demo'].includes(_q.get('leaf')) ? _q.get('leaf') : Number(_q.get('leaf')) } : {}),
    ...(_q.has('shadowreach') ? { shadowReach: Number(_q.get('shadowreach')) } : {}),
  });
  furnitureProps = furniture.placed ?? null;
  /**
   * AND NOTHING CALLS peds.setProps() HERE, because it cannot. This block runs inside the
   * top-level `await loading` at line 73, which is evaluated BEFORE the module's later
   * declarations exist — so `if (peds && ...)`, which looks like the safest line in the file,
   * threw `ReferenceError: Cannot access 'peds' before initialization` out of the temporal dead
   * zone and took the whole page with it. The district did not boot at all from fab3e2d until
   * this commit: no `window.__district`, no first frame, a black page.
   *
   * Every offline gate stayed green through it, because not one of them loads district/main.js.
   * That is what tools/boot-check.mjs now exists for.
   *
   * The call was redundant as well as fatal: `setPedestrians()` does it at the point the crowd
   * is constructed, and `setPedestrians(96)` runs after this await, with `furnitureProps`
   * already set. One owner for one wiring.
   */
  // The pool is 30 cars and always will be — it is one InstancedMesh and its
  // cost does not move with the number. What DID move is which thirty slots it
  // picks. A second critic reported "zero parked vehicles along roughly 1,400 px
  // of kerb" against a placement pass that reported 1,540 slots, and both were
  // true: measured at this corridor camera the pool's nearest car was 106 m away
  // and its farthest 277 m, because the plan cleared 24 m at each end of every
  // POLYLINE SEGMENT (not every block) and the pool then filled itself in chunk
  // order rather than distance order. src/streetfurniture.js fixes both; the
  // same thirty cars now sit between 10 m and 76 m of this camera.
  furniture.buildParkedCars({ count: 30 });
  // The pool follows the camera and the signal lenses track the camera stop.
  // src/streetfurniture.js runs its own rAF for this rather than asking for a
  // slot in the render loop, so the whole system is two calls from here.
  furniture.bindView(camera, { exposure: () => post.params.exposure });
  console.log('street furniture', JSON.stringify(furniture.report()));
  // ?rim=K darkens (or brightens) the traffic/parked alloy at boot, so a capture
  // harness that must not be edited - hero-shots is a gate - can still sweep the
  // one number three rounds have now argued about, from one build on one port.
  // Same mechanism and same argument as ?kerbs=0 and ?nospill=1 above.
  const _rim = Number(new URLSearchParams(location.search).get('rim'));
  if (Number.isFinite(_rim) && _rim > 0) {
    console.log('car rim scale', JSON.stringify(forEachParkedGeometry((g) => setTrafficRimScale(g, _rim))));
    window.__rimScale = _rim;
  }
}
tod.setFurniture(furniture, lightPool);

// ------------------------------------------------------------------ vehicle
// The Phase 1 Vehicle, unmodified, driving on the streamed world through the
// same ground interface it used on the flat test block.
const vehicle = new Vehicle();
const ROUTE = district.meta.route ?? null;
/**
 * The car's body as its five collision circles, `[[x, z], ...]`, for CarBlockers' ghost test (#126).
 * Declared here, ABOVE placeAt, and `carBlockers` with it as a `let`: placeAt runs at module
 * evaluation, hundreds of lines before the wall index exists, and a `const` read there is the
 * temporal dead zone that stopped this page rendering for three commits (CLAUDE.md, fab3e2d).
 */
let carBlockers = null;
const _bodyFwd = new THREE.Vector3();
function carBody() {
  _bodyFwd.set(0, 0, 1).applyQuaternion(vehicle.quaternion);
  return BODY_SAMPLES.map((sz) => [vehicle.position.x + _bodyFwd.x * sz, vehicle.position.z + _bodyFwd.z * sz]);
}
function placeAt(x, z, yaw = 0) {
  vehicle.position.set(x, 0.55, z);
  vehicle.velocity.set(0, 0, 0);
  vehicle.angularVelocity.set(0, 0, 0);
  vehicle.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  // Put, not driven: anything parked under the car now is not a collision (CarBlockers.release).
  if (carBlockers) carBlockers.release(carBody(), BODY_RADIUS);
}
placeAt(district.meta.spawn?.x ?? 0, district.meta.spawn?.z ?? 0);

// The visual shell only. src/carbody.js reads the suspension state back out of
// the Vehicle to place its wheels and touches nothing else: the collision body,
// the wheel anchors and the spring rates are src/vehicle.js's alone, and
// tools/golden-trace.mjs gates that they stay that way.
//
// It replaces a box + a smaller box + four cylinders, which every blind critic
// across two review rounds named as one of the loudest defects in the frame. It
// is also CHEAPER: 3 draw calls where the boxes were 7.
const carMesh = buildPlayerCar({ paint: 0x9e2b20 });
scene.add(carMesh.group);
console.log('player car', JSON.stringify(carMesh.report()));

// #141's night half: the lamps cast no shadow, so the road under a car is lit as if it were not
// there. One footprint per car, ONE draw call for every pool, drawn at dusk and night with the CARS' lamps
// (`lampsOn`, not the street lamps' photocell: at dusk it stands for the sky the floor pan blocks, #142) —
// see src/carcontact.js for the profile and why it is off by day. The sources are reused objects,
// because this runs every frame and an object per car per frame is how this repo has met a GC spike.
const carContact = new CarContact(scene);
const _contactSources = [];
const _contactOf = new WeakMap();
const _playerContact = { object: carMesh.group, plan: planFromCar() };
const contactSource = (mesh) => {
  let s = _contactOf.get(mesh);
  if (!s) { s = { mesh }; _contactOf.set(mesh, s); }
  return s;
};
function placeCarContact() {
  _contactSources.length = 0;
  if (furniture && furniture.parked) for (const m of furniture.parked.meshes) _contactSources.push(contactSource(m));
  if (traffic) for (const m of traffic.meshes) _contactSources.push(contactSource(m));
  if (pursuit && pursuit.mesh.visible) _contactSources.push(contactSource(pursuit.mesh));
  _contactSources.push(_playerContact);
  return carContact.update(_contactSources);
}

let pursuit = null;
// Risk 5 chase harness: max traffic + active pursuit + streaming churn, run
// against the budget gate long before the mission exists.
//
// This is the MANUAL path and it still wins outright: a harness that asks for
// eight cars gets eight cars whatever the wanted level says. `pursuitManual`
// below is what keeps the two owners off each other.
let pursuitManual = false;
function setPursuit(n) {
  if (pursuit) { scene.remove(pursuit.mesh); scene.remove(pursuit.bars); pursuit = null; }
  if (n > 0) pursuit = wirePursuit(new PursuitUnits(scene, district, { count: n }));
  pursuitManual = !!pursuit;
  return !!pursuit;
}

// ------------------------------------------------------------ wanted level
// src/wanted.js is the DECISION layer and nothing else: no three.js import, no
// mesh, no light, no clock of its own. Constructing it therefore touches neither
// the scene graph nor the frame, which is why it can be built here at load and
// left running — at zero stars `_syncUnits()` wants zero units, emits nothing,
// and the whole update is a handful of arithmetic on numbers it already owns.
//
// A fresh load renders exactly the frame it rendered before this file imported
// the module. The police only become real when a crime is reported.
const wanted = new WantedSystem();

// ------------------------------------------------------------------ missions
//
// The runner is pure state and never touches the game: it emits INTENTS and this
// block is the only place that executes them. See src/mission.js for why - a mission
// layer that calls into the engine cannot be driven offline, and mission code is
// almost entirely branching, which is the code that rots unseen.
const mission = new MissionRunner();
/**
 * THE BOARD, which is what makes the missions reachable at all.
 *
 * Both authored missions worked, both passed their gate stage by stage, and until this existed
 * neither could be started by anybody holding a keyboard: `startMission` below is named "so a
 * harness can start, drive and audit a mission", and it was the only door. A playtester spent
 * its round on the first mission and led its report with it — "load the page and you get free
 * roam; the two authored missions are reachable only from the browser console".
 *
 * Drive into the marker and it starts. See src/mission.js's MissionBoard for why that shape and
 * not a prompt with a key.
 */
/**
 * `stopMs` FROM src/wanted.js, exactly as the garage below gets it: one threshold for "the player
 * has stopped", owned by the module that derived it, fed to the two features that need it. See
 * MissionBoard's header for why a pickup needs it at all.
 */
const board = new MissionBoard(MISSIONS, { stopMs: SCENE_STOP_MS });
/** The last thing the mission layer had to say, held on screen for a few seconds after it ends. */
let missionEnd = null, missionEndFor = 0;
// Which tenant won the objective band last frame, for `bandReport`. See the end-of-mission hold.
let lastBandFrom = null;
/**
 * THE OFFER TENANT'S OWN LINE, for `tools/boot-check.mjs`. The band's SUBTITLE is not the offer's
 * subtitle whenever a `status` tenant yields the objective to it — which is src/hud.js's rule and
 * is correct — so an arm reading the screen cannot tell "the pickup said stop to start" from "a
 * pedestrian notice is holding the subtitle". Published beside `lastBandFrom` for the same reason
 * that one is: the tenant's own output, so the gate asserts the composer rather than the screen's
 * precedence, and both are checked instead of one standing in for the other.
 */
let lastOfferLine = null;
/**
 * #106's last composed abort offer, for tools/boot-check.mjs. Published for the reason
 * `lastOfferLine` is: a gate asserting the CUE has to read the composer's own output rather
 * than inferring it from the key being bound, and "the prompt panel shows something" cannot
 * distinguish this cue from the enter-vehicle line that shares the slot.
 */
let lastAbortOffer = null;
const MISSION_END_S = 6;

/**
 * THE MARKER YOU CAN SEE OUT OF THE WINDSCREEN. A blip on the minimap is not a destination; a
 * disc of light standing in the street is, and a player who never opens the minimap still finds
 * it. One open-ended cylinder per available job, at the job's own radius.
 *
 * PRICED BEFORE IT WAS WRITTEN, because this project's rule is that a per-frame cost is counted
 * rather than assumed. 24 radial segments, open both ends, is 48 triangles; there are two
 * authored missions and a mission that has started takes its marker down, so the standing cost
 * is 96 triangles and 2 draw calls against a scene that carries 288,121 in its colour pass —
 * 0.03%. `depthWrite: false` keeps it out of the depth buffer so it cannot punch a hole in the
 * SSAO or the fog, and it is NOT added to the shadow pass (`castShadow` stays false), which is
 * where a decorative mesh would otherwise cost twice.
 */
const OFFER_MARKER_H = 5;
const offerMarkers = [];
const offerRings = new Map();
let offerRingGeom = null, offerRingMat = null;
function updateOfferMarkers(suppress = false) {
  offerMarkers.length = 0;
  const live = new Set();
  /**
   * WHILE A MISSION RUNS THERE ARE NO OFFER RINGS AT ALL, and the first version left them all
   * standing — including the ring of the job the player was in the middle of doing. Found by
   * tools/mission-live.mjs's new board arm on its first run: `standing on it: shakedown / b,
   * board now ["marlin-street","shakedown"]`, two rings visible. `available()` means "not yet
   * passed", which is the right question for the board and the wrong one for what to draw.
   *
   * The minimap blips were already hidden this way, and the objective band is taken by the
   * mission, so the rings follow: a ring you cannot enter is an instruction you cannot obey. The
   * other job is still on the board and its ring comes back the moment this one ends.
   */
  for (const m of (suppress ? [] : board.available())) {
    const r = board.radiusOf(m);
    offerMarkers.push({ x: m.start.x, z: m.start.z, kind: 'offer' });
    live.add(m.id);
    if (!world) continue;
    let ring = offerRings.get(m.id);
    if (!ring) {
      if (!offerRingGeom) {
        offerRingGeom = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
        offerRingMat = new THREE.MeshBasicMaterial({
          color: 0x5ad98d, transparent: true, opacity: 0.22,
          side: THREE.DoubleSide, depthWrite: false, fog: false,
        });
      }
      ring = new THREE.Mesh(offerRingGeom, offerRingMat);
      ring.castShadow = false; ring.receiveShadow = false;
      ring.matrixAutoUpdate = false;
      scene.add(ring);
      offerRings.set(m.id, ring);
    }
    ring.visible = true;
    ring.position.set(m.start.x, world.heightAt() + OFFER_MARKER_H / 2, m.start.z);
    ring.scale.set(r, OFFER_MARKER_H, r);
    ring.updateMatrix();
  }
  // A mission in progress, or one already passed, has no marker. Hidden rather than disposed:
  // a failed mission puts its own marker back and the geometry is 48 triangles.
  for (const [id, ring] of offerRings) if (!live.has(id)) ring.visible = false;
}
const missionLog = [];
mission.on('stage', (e) => {
  missionLog.push(e.to ? `${e.from} -> ${e.to} (${e.why})` : `${e.from} -> [${e.outcome}] (${e.why})`);
  if (missionLog.length > 24) missionLog.shift();
});
/**
 * A FINISHED MISSION LEAVES THE BOARD IF IT PASSED, and says so on the objective band either
 * way. Without the banner a mission simply stops: `hud()` returns null the instant the outcome
 * stops being RUNNING, so the line clears and the player is told nothing at all. One playtester
 * completed a mission and only learned it had passed by reading `report()` after the harness
 * threw on the null.
 */
mission.on('finished', (e) => {
  // Latch the marker so a mission that ends where it started does not restart on the next frame.
  if (mission.mission) { board.record(mission.mission.id, e.outcome); board.arm(mission.mission.id); }
  const title = mission.mission ? mission.mission.title : 'MISSION';
  /**
   * THE REASON IS AN INTERNAL IDENTIFIER AND THIS IS THE PLAYER'S BAND.
   *
   * `MissionRunner._take` passes `trigger:${kind}` or `timeout`, and this line used to
   * interpolate it raw. A playtester read the result off the HUD verbatim: "Marlin Street —
   * trigger:healthBelow — the marker is back on the map". A player should be told the car is
   * too damaged, not shown the name of the predicate that noticed.
   *
   * Unmapped reasons are DROPPED rather than shown. That is the safe default: a new trigger
   * kind then reads as a plain "MISSION FAILED / <title> — the marker is back on the map"
   * instead of leaking its own name the day it is added.
   */
  const REASON_TEXT = {
    'trigger:healthBelow': 'the car is too damaged',
    'trigger:wrecked': 'the car is wrecked',
    timeout: 'out of time',
    /**
     * `wrecked` AND `busted` ARE THE HOST'S OWN ABORTS, and the first was silently dropped: this
     * table is keyed on what a mission TRIGGER emits, and `wreckWatch` called
     * `mission.abort('the car is wrecked')` with the prose rather than a key, so the lookup
     * missed and the reason was thrown away by the very rule that exists to drop unknown ones.
     * Measured through the real runner: reason "the car is wrecked" -> HUD text null. Both aborts
     * pass a key now and both are mapped.
     */
    wrecked: 'the car is wrecked',
    busted: 'you were arrested',
    // #106. The reason key is src/mission.js's ABORT_REASON, and tools/mission-test.mjs asserts
    // this map carries it: an unmapped reason falls through to `null` and the band says only
    // "MISSION ABORTED", which is what a wreck looked like before both aborts started passing a
    // key. A silent fallback here is a player who cannot tell their own decision from a crash.
    declined: 'you handed it back',
  };
  const said = REASON_TEXT[e.reason] ?? null;
  missionEnd = e.outcome === OUTCOMES.PASSED
    ? { objective: 'MISSION COMPLETE', subtitle: title }
    : { objective: `MISSION ${String(e.outcome).toUpperCase()}`,
      subtitle: `${title}${said ? ' — ' + said : ''} — the marker is back on the map` };
  missionEndFor = MISSION_END_S;
});

/**
 * A WRECKED CAR WAS A DEAD END WITH NO WAY OUT, and a playtester measured exactly how dead:
 * "60 s of full throttle gives 0 km/h, 60 s of full reverse gives 0 km/h, and the mission
 * outcome stays 'running' for ever with the objective still on screen". The only repair in the
 * codebase was `window.__district.repairCar()`, a console call. One crash at 47 km/h — 15.0 m/s
 * of charged delta-v against a car that does 146 km/h — ends the session permanently.
 *
 * So: the wreck holds for four seconds, which is long enough to see what you did and short
 * enough not to be a punishment, the mission is called off, and a replacement car is put on the
 * nearest road. That is the genre's own answer and it is the difference between a game and a
 * demonstration.
 *
 * THE MISSION IS ABORTED RATHER THAN FAILED, and the distinction is not pedantry: the authored
 * missions already carry `healthBelow 0.2 -> failed` on the three stages a player spends in a
 * car, so a wreck on one of those fails through the mission's own rules and this never sees it.
 * What this catches is the stages with no health trigger at all — `toCar`, `eastbound`,
 * `backToCar` — where the car can be destroyed and the objective simply stays on screen. Either
 * way the board re-offers the job, because a game that deletes its own content on the player's
 * first mistake has one mission fewer.
 */
/**
 * ONE BEAT FOR "THE GAME HAS TAKEN OVER", and it is src/wanted.js's, not a second 4. Both this
 * and the bust hold are the same pause — the player has lost control, the screen holds, then the
 * car comes back — so a retune has to move both or the two consequences stop reading as one game.
 * BUST_HOLD_S carries the derivation, against a measured stop-and-go floor of 0.68 s.
 */
const WRECK_HOLD_S = BUST_HOLD_S;
let wreckFor = 0;
const wreckStats = { wrecks: 0, respawns: 0, lastAt: null, lastAtT: -1e9, loopsBroken: 0 };
/**
 * Of a heading and its reverse, the one with more clear road ahead. Used by the respawn; see
 * there for the crash that made it necessary.
 */
function clearerHeading(x, z, yaw, reach = 30, step = 2) {
  const run = (h) => {
    const sx = Math.sin(h), sz = Math.cos(h);
    for (let d = step; d <= reach; d += step) {
      if (blockers.resolveCircle(x + sx * d, z + sz * d, BODY_RADIUS)) return d - step;
    }
    return reach;
  };
  return run(yaw) >= run(yaw + Math.PI) ? yaw : yaw + Math.PI;
}
/**
 * A RESPAWN THAT PUTS YOU BACK WHERE YOU DIED IS A LOOP, and two sites in this district close
 * one. A blind reviewer replayed `respawnCar`'s exact decision over 3,960 grid sites and found the
 * geometry sound — 0 with less than a car length of clear road ahead, 0 with both directions
 * blocked, 0 outside the fence — and then held full throttle from each of 430 respawn points: 243
 * wreck again, but the sequence WANDERS, and 85 of 86 sampled never close within 10 m. One does:
 * (518,77) -> (472,78) -> (524,77) -> (472,78) -> ... a wreck every 9.6 s, for ever. A second
 * instance alternates x~562 west and x~477 east on the selftest's own crash street.
 *
 * So the general claim "the respawn loops" is false and two specific sites are true. The bound is
 * on the SEQUENCE rather than the site: a second wreck within LOOP_R of the last respawn, inside
 * LOOP_S, means the replacement is being handed back into whatever killed it, and the district's
 * own spawn is used instead. Counted, so it can never be silent.
 */
const LOOP_R = 60, LOOP_S = 45, LOOP_KEEP = 3;
const respawnHistory = [];
function respawnCar() {
  // The car is put somewhere else entirely; see `teleportedThisFrame`.
  teleportedThisFrame = true;
  wreckFor = 0;
  wreckStats.respawns++;
  damage.repair();
  vehicle.contacts = 0;
  vehicle.pendingImpact = null;
  /**
   * PUT BACK ON A ROAD, NOT WHERE IT DIED. A car wrecked against a facade is often half inside
   * it, and repairing it in place hands the player a car the collision pass immediately pushes
   * out of a wall. `nearestOn` is the router's own projection, so the replacement lands on a
   * centreline the router will actually route from; if that point is not clear for the body — or
   * there is no road within 80 m, which happens out past the district edge — it falls back to
   * the district's own spawn.
   */
  const near = roads.nearestOn(vehicle.position.x, vehicle.position.z);
  let x = district.meta.spawn.x, z = district.meta.spawn.z, yaw = 0;
  /**
   * THE REPEATING THING IS THE RESPAWN POINT, NOT THE WRECK. The first version of this compared
   * where the car died with where it was last put, and the loop it was written for sailed straight
   * through: 21 wrecks, 21 respawns, 0 loops broken, and the log reading
   * (527,77) (472,78) (525,77) (472,78) ... — a period-2 cycle whose two points are 53 m apart,
   * against a 40 m test on the wrong pair of positions. Comparing the CANDIDATE against the last
   * few respawn points catches a cycle of any period up to LOOP_KEEP.
   */
  const candidate = near && near.dist < 80 && !blockers.resolveCircle(near.x, near.z, BODY_RADIUS)
    ? near : null;
  const looping = !!candidate && respawnHistory.some((h) => simTime - h.t < LOOP_S
    && Math.hypot(candidate.x - h.x, candidate.z - h.z) < LOOP_R);
  if (looping) wreckStats.loopsBroken++;
  if (!looping && candidate) {
    const near = candidate;
    x = near.x; z = near.z;
    const a = district.verts[near.a], b = district.verts[near.b];
    yaw = Math.atan2(b.x - a.x, b.z - a.z);
    /**
     * AND FACING THE WAY THERE IS ROAD. An edge has two directions and the replacement was given
     * the first one, which on the very crash this was written for pointed it at the building it
     * had just been destroyed against, 11 m away: full throttle wrecked it again inside four
     * seconds. Whichever direction holds the body clear for longer wins, sampled every 2 m out
     * to 30 m, which is a whole car length of margin either side of the decision.
     */
    yaw = clearerHeading(x, z, yaw);
  }
  vehicle.position.set(x, 0.55, z);
  vehicle.velocity.set(0, 0, 0);
  vehicle.angularVelocity.set(0, 0, 0);
  vehicle.quaternion.setFromAxisAngle(_wreckAxis.set(0, 1, 0), yaw);
  // The replacement is put on a road, not driven there (CarBlockers.release, #126).
  if (carBlockers) carBlockers.release(carBody(), BODY_RADIUS);
  wreckStats.lastAt = { x: +x.toFixed(1), z: +z.toFixed(1) };
  wreckStats.lastAtT = simTime;
  respawnHistory.push({ x, z, t: simTime });
  while (respawnHistory.length > LOOP_KEEP) respawnHistory.shift();
  return wreckStats.lastAt;
}
const _wreckAxis = new THREE.Vector3();
const _fenceFwd = new THREE.Vector3();
/** How far outside the district the car is, in metres. 0 everywhere a player ever drives. */
let outsideWorld = 0;
/**
 * The WHOLE fence reading, not just its distance, because `composeFence` derives the band's verb
 * from `outward` — the nose against the outward normal. Keeping only `out` is what left the band
 * naming no control at all; see src/blockers.js.
 */
let fenceState = null;
let worldBox = null;
function wreckWatch(dt) {
  if (!damage.wrecked) { wreckFor = 0; return null; }
  if (wreckFor === 0) {
    wreckStats.wrecks++;
    // A KEY, not the prose: see REASON_TEXT, which dropped the prose form for as long as it existed.
    if (mission.mission && mission.outcome === OUTCOMES.RUNNING) mission.abort('wrecked');
  }
  wreckFor += dt;
  if (wreckFor >= WRECK_HOLD_S) { respawnCar(); return null; }
  return { objective: 'THE CAR IS WRECKED',
    subtitle: `a replacement in ${Math.max(0, WRECK_HOLD_S - wreckFor).toFixed(0)} s` };
}
/**
 * BEING BUSTED, WHICH IS THE THING THAT WAS MISSING. `wanted.clear()` and `damage.repair()` have
 * both existed since their modules did, and until now the only callers were the tests and two
 * console hooks: there was no way to lose. So the level bled to zero on its own however long you
 * sat there, a wrecked car was the ONLY consequence in the game, and the repair was a button in
 * the dev console.
 *
 * src/wanted.js runs the clock (BUST_HOLD_S, derived there against a measured stop-and-go floor)
 * and clears the level; this is what it costs. Deliberately the same shape as the wreck flow —
 * a hold, a line in the band, then `respawnCar()` — because it is the same beat, and it reuses
 * WRECK_HOLD_S so a retune cannot move one without the other.
 *
 * WHAT YOU LOSE IS THE MISSION, and the honest reason is that there is nothing else to take:
 * there is no cash in this game. `mission.abort('busted')` puts the job back on the board rather
 * than deleting it, for the reason respawnCar's own comment gives — a game that removes its own
 * content on a first mistake has one mission fewer.
 */
const bustStats = { busts: 0, released: 0, cooperated: 0, lastAt: null, holdS: BUST_HOLD_S };
let bustedFor = 0;
wanted.on('busted', (e) => {
  // Re-entrant guard: `clear()` inside _watchBust has already zeroed the level, so a second
  // `busted` cannot arrive during the fade — but a scripted `clear` could, and a restarted fade
  // would hold the player for ever.
  if (bustedFor > 0) return;
  bustedFor = 1e-9;
  bustStats.busts++;
  bustStats.lastAt = { x: +e.at.x.toFixed(1), z: +e.at.z.toFixed(1) };
  /**
   * COOPERATING COSTS TIME, NOT THE JOB. A blind playtester measured the choice the band was
   * offering: obey "STOP AT THE SCENE", brake, and you were arrested at 22.5-32.7 s with the
   * mission ABORTED 4 times out of 4 — while ignoring it kept the mission 4 of 4 and cost 0.80
   * heat, no extra star, 10.8 s of cooldown and 11.7 s longer to clear. Eleven seconds against a
   * mission is not a choice, and a player learns that once and never stops again.
   *
   * So the arrest still happens, the stars were still earned and the time is still lost — but a
   * driver who stopped at the scene of the injury keeps the job. `wanted.cooperated` is cleared by
   * any subsequent crime, so this protects the one offence you owned up to and nothing after it.
   */
  if (mission.mission && mission.outcome === OUTCOMES.RUNNING) {
    if (e.cooperated) bustStats.cooperated++;
    else mission.abort('busted');
  }
});
/**
 * The fade. Returns the band line while it runs and null otherwise, exactly like `wreckWatch`.
 *
 * ON FOOT YOU ARE PUT BACK IN THE CAR, because the alternative is being released standing next to
 * a car that has been moved to a road 80 m away with no waypoint to it — #79's on-foot car hunt,
 * reintroduced by the fix for it. `fsm` is not driven through `toggleVehicle` here: that path
 * enforces ENTER_RANGE and a lock, and the player is being placed by the game rather than walking.
 */
function bustWatch(dt) {
  if (bustedFor <= 0) return null;
  bustedFor += dt;
  if (bustedFor < WRECK_HOLD_S) {
    return { objective: 'BUSTED',
      subtitle: `released in ${Math.max(0, WRECK_HOLD_S - bustedFor).toFixed(0)} s` };
  }
  bustedFor = 0;
  bustStats.released++;
  respawnCar();
  if (mode === 'foot') { mode = 'car'; chase.mode = 'car'; enterCooldown = ENTER_TIME; }
  player.position.copy(vehicle.position);
  player.velocity.set(0, 0, 0);
  return null;
}
mission.on('intent', (i) => {
  // EVERY INTENT THIS BLOCK CANNOT HONOUR IS RECORDED, not ignored. A mission that
  // declares `stinger: 'chase'` against a host with no audio graph should say so in
  // the audit rather than look like it worked - the same argument wantedReport()'s
  // `notHonoured` makes about setUnitGoal and setSpawnBand.
  if (typeof i.setWanted === 'number') wanted.setStars(i.setWanted, `mission:${i.stage}`);
  if (i.stinger) {
    if (audio && audio.available && audio.stinger) audio.stinger(i.stinger);
    else missionUnhonoured.add(`stinger:${i.stinger}`);
  }
  if (i.hudFlash) missionUnhonoured.add('hudFlash');
});
const missionUnhonoured = new Set();

/**
 * The snapshot the runner reads. Plain numbers only.
 *
 * `health` IS THE CAR'S, and that is a deliberate reading of what the authored missions
 * mean. Every `healthBelow 0.2 -> failed` in src/missions.js sits on a stage the player
 * spends in a car — `ambush`, `drop`, `dropHot` — and what fails those stages is the car
 * being wrecked, not the driver being hurt. There is no player-body damage model, so on
 * foot this reads 1; a mission that wants to fail on the driver's condition will need a
 * second field and a source for it, and should not quietly borrow this one.
 *
 * This field was a hard-coded 1 for the whole of the round that authored those missions,
 * and the comment here said so: "every `healthBelow` trigger in every mission is INERT
 * ... they will start firing the day a damage model feeds this field". This is that day.
 * report().constantFields is the instrument that would say if it stopped varying again.
 */
/**
 * THE PLANAR SPEED OF WHATEVER THE PLAYER IS MOVING AS: the car's own when driving, the
 * person's when on foot.
 *
 * Hoisted into a function because a SECOND caller needed it. It was computed inline inside the
 * offer block, which runs only when NO mission is running, and `abortOffer` needs the same
 * quantity in exactly the opposite branch. Two copies of one quantity is the recurring shape of
 * defect in this repo, and here the copies would have sat in mutually exclusive branches where
 * no test could ever compare them.
 *
 * AND IT IS NOT `missionSnapshot().speed`, which is `mode === 'car' ? vehicle.speed : 0` — a
 * deliberate constant on foot, for the reason that function's own header gives. Gating the abort
 * on it would have made the prompt read READY for every frame a player spends on foot, sprinting
 * included: src/mission.js's own "a field supplied as a constant" trap, arriving through the
 * field that function warns about.
 */
function focusSpeedNow() {
  /**
   * PLANAR IN BOTH BRANCHES, and it was `vehicle.speed` in the car one — which is
   * `velocity.length()`, THREE-dimensional. So the two branches of one helper measured
   * different quantities, and the car branch was not the quantity either rule documents:
   * `MissionBoard.pickupAt` and `abortOffer` both say "the player's planar speed in m/s".
   *
   * MEASURED, because "it includes the vertical" is not a magnitude. Worst 3D-minus-planar over
   * 3 s of braking, and how many frames a planar-stopped car would have been REFUSED on:
   *
   *     placed at y=0.55, at rest (a teleport)   1.8199 m/s    12 of 360 frames   3.3%
   *     placed at y=0.55 with 2 m/s of planar    0.7395         3 of 348          0.9%
   *     settled, braking from 40 km/h            0.0002         0 of 244          0.0%
   *     settled, at rest (an ordinary park)      0.0000         0 of 360          0.0%
   *
   * So it never reached a player — 0 of 604 frames of ordinary driving and parking differ — and
   * it reached every browser arm that teleports, which is all of them. #106's own arm placed a
   * car and read 1.57 m/s against a planar 0, failed its "genuinely stopped" check, and read as
   * the abort rule being broken. "This is real and it does not matter to the player" is the
   * result; it costs instrument time rather than gameplay, and the fix is free either way.
   */
  return mode === 'foot'
    ? Math.hypot(player.velocity.x, player.velocity.z)
    : Math.hypot(vehicle.velocity.x, vehicle.velocity.z);
}

function missionSnapshot() {
  return {
    px: focusX, pz: focusZ,
    /**
     * HOW FAR THE CAR IS, for `MissionRunner.objectiveDistance` to put on an `inVehicle` stage's
     * objective. NOT a trigger field — no predicate reads it — so it is optional by design and a
     * host without it simply gets no number; see that method for why the distinction matters.
     * Zero in the car, because `focus` IS the car then and the stage is already satisfied.
     */
    carRange: mode === 'foot'
      ? Math.hypot(player.position.x - vehicle.position.x, player.position.z - vehicle.position.z)
      : 0,
    inVehicle: mode === 'car',
    speed: mode === 'car' ? vehicle.speed : 0,
    health: mode === 'car' ? damage.health : 1,
    wantedStars: wanted.stars,
    wantedState: wanted.state,
    // How the level last reached zero, so `evaded` can tell escaping from being arrested.
    wantedClearedBy: wanted.clearedBy,
  };
}
let focusX = 0, focusZ = 0;

// The bridge between the two owners' files.
//
// `bindPursuit` is duck-typed on purpose (see its header): it calls whatever the
// pursuit layer happens to implement and skips the rest. src/pursuit.js as it
// stands implements NONE of that vocabulary — it is the Phase 1b load harness,
// with a fixed fleet, plain `speed`/`giveUpRadius` fields and one shared target.
// So the shim lives here, in the file that already owns the pursuit lifecycle,
// rather than in either module: pursuit.js and wanted.js are both other owners'
// files and neither needs to learn about the other.
//
// Two things the shim deliberately does NOT pretend to support, because
// PursuitUnits cannot do them and a recorder that nothing reads would only hide
// that: `setUnitGoal` (it drives every car greedily at ONE target, so the
// per-unit intercept and search-ring roles are not honoured) and `setSpawnBand`
// (its spawn distance is hard-coded 70–260 m). Both are reported by
// wantedReport().notHonoured so the gap is visible rather than silent. What IS
// honoured is the part that matters most: fleet size, convergence target,
// speed multiplier and give-up radius.
const PURSUIT_CAPACITY = 8;              // == WantedSystem maxUnits, so the mesh never resizes
const PURSUIT_BASE_SPEED = 22;           // src/pursuit.js default, quoted so the multiplier means something
const _pursuitMat = new THREE.Matrix4();
const _pursuitVec = new THREE.Vector3();

const pursuitBridge = {
  ids: [],                               // ids[i] is the wanted unit holding pursuit slot i
  target: { x: 0, z: 0 },                // where the fleet is being asked to converge
  speedMul: 0,
  giveUp: 0,
  posPool: [],                           // reused, so reporting positions allocates nothing per frame
  posOut: [],

  // Build the fleet the first time a unit is actually wanted, and only then. The
  // InstancedMesh is allocated once at full capacity and the live count is
  // masked, so escalating from one star to five costs no geometry rebuild.
  _fleet(n) {
    if (pursuitManual) return;
    if (n <= 0) {
      // Parked, not destroyed: the InstancedMesh and its geometry are kept so a
      // second chase costs no rebuild. `visible` is what takes it out of the
      // render list entirely - an InstancedMesh left visible at count 0 still
      // costs a draw call - and it is also the flag the frame loop reads to skip
      // updating a fleet that is not in play.
      if (pursuit) {
        pursuit.mesh.visible = false; pursuit.bars.visible = false;
        pursuit.count = 0; pursuit.mesh.count = 0; pursuit.bars.count = 0;
      }
      return;
    }
    if (!pursuit) {
      pursuit = wirePursuit(new PursuitUnits(scene, district, { count: PURSUIT_CAPACITY }));
      if (this.giveUp > 0) pursuit.giveUpRadius = this.giveUp;
      if (this.speedMul > 0) pursuit.speed = PURSUIT_BASE_SPEED * this.speedMul;
    }
    pursuit.mesh.visible = true;
    pursuit.bars.visible = true;
    // Both counts, and they are different things: PursuitUnits.count is how many
    // slots it drives, InstancedMesh.count is how many it draws. Leaving the
    // second at capacity would draw the untouched slots at their identity
    // matrix - a row of cars parked at the world origin.
    pursuit.count = n;
    pursuit.mesh.count = n;
    pursuit.bars.count = n;
    for (let i = n; i < PURSUIT_CAPACITY; i++) pursuit.units[i] = null;
  },

  spawnUnit(id) {
    this.ids.push(id);
    this._fleet(this.ids.length);
  },

  releaseUnit(id) {
    const k = this.ids.indexOf(id);
    if (k < 0) return;
    this.ids.splice(k, 1);
    // Keep car and id aligned by index. Removing the released car's slot and
    // pushing a hole onto the end means every surviving car keeps its own
    // position and its own id; nothing teleports.
    if (pursuit && !pursuitManual) { pursuit.units.splice(k, 1); pursuit.units.push(null); }
    this._fleet(this.ids.length);
  },

  setUnitCount(n) { this._fleet(Math.min(n, PURSUIT_CAPACITY)); },
  setTarget(x, z) { this.target.x = x; this.target.z = z; },
  setSpeedMultiplier(m) {
    this.speedMul = m;
    if (pursuit && !pursuitManual && m > 0) pursuit.speed = PURSUIT_BASE_SPEED * m;
  },
  setGiveUpRadius(r) {
    this.giveUp = r;
    if (pursuit && !pursuitManual && r > 0) pursuit.giveUpRadius = r;
  },

  // Positions back in. This is what lets the police actually SEE the player:
  // with no `seen` flag from the host, src/wanted.js decides contact purely by
  // unit proximity, so a fleet that never reports where it is can never hold a
  // wanted level and every chase would decay on its own.
  //
  // PursuitUnits keeps a car's position only in its instance matrix, so that is
  // where it is read from - the same route src/audio.js takes for the sirens.
  // Empty slots are skipped: their matrix is the scale-zero hide matrix, whose
  // translation is the world origin, and reporting that would put a phantom
  // officer at 0,0 holding contact forever.
  getUnitPositions() {
    const out = this.posOut;
    out.length = 0;
    if (!pursuit || pursuitManual) return out;
    const n = Math.min(this.ids.length, pursuit.count);
    for (let i = 0; i < n; i++) {
      if (!pursuit.units[i]) continue;
      pursuit.mesh.getMatrixAt(i, _pursuitMat);
      _pursuitVec.setFromMatrixPosition(_pursuitMat);
      const slot = this.posPool[i] ?? (this.posPool[i] = { id: 0, x: 0, z: 0, held: false });
      slot.id = this.ids[i]; slot.x = _pursuitVec.x; slot.z = _pursuitVec.z;
      // Whether this car has stopped ON the target. src/wanted.js's bust clock runs off it; see
      // the `_wantedPlayer.held` block in the frame loop for why the host and not the module.
      slot.held = pursuit.units[i].held === true;
      out.push(slot);
    }
    return out;
  },
};

/**
 * EVERY BLIP THE MINIMAP SHOWS, in one reused array.
 *
 * `markers` was `missionHud ? null : offerMarkers` — so the only blip the game ever drew was a job
 * on the board, and it drew none at all while a mission ran. Two playtesters hit the two halves of
 * that. A five-star chase spawning eight units 150-470 m out showed no police anywhere, with
 * `MARKER_STYLE.enemy` defined in src/hud.js and the string 'enemy' appearing nowhere else in the
 * tree; and three authored on-foot stages say "GET IN THE CAR" with the minimap blanked, where one
 * playtester spent 130 s getting FURTHER from it (1.7 m -> 71.2 m) with nothing to steer by.
 *
 * One array, mutated in place, with the marker objects pooled: the minimap's own draw pass
 * deliberately allocates nothing, and an earlier version of it that spread a fresh object per blip
 * is called out in its comments. `HUD.update` hashes the contents so a MOVING blip still dirties
 * the map — without that, identity comparison alone froze the map for a stationary player, which
 * is exactly when a closing police car matters.
 *
 * `getUnitPositions()` returns nothing in `pursuitManual` mode (the risk-5 console harness), so a
 * hand-built fleet draws no blips. That is the bridge's existing rule — a manual fleet must not
 * feed contact detection either — and the debug fleet is visible out of the windscreen anyway.
 */
// Reused, so the on-foot waypoint allocates nothing per frame. Safe because HUD.update hashes the
// waypoint's coordinates rather than comparing the object's identity. DECLARED BEFORE the function
// that reads it, even though a module-level const would be initialised long before the first frame:
// commit fab3e2d cost this project three shipped commits and a district that rendered nothing at
// all by reading a module-level `let` out of its temporal dead zone.
const _carWaypoint = { x: 0, z: 0 };
const hudMarkers = [];
const _hudMarkerPool = [];
function pushHudMarker(n, x, z, kind) {
  const m = _hudMarkerPool[n] ?? (_hudMarkerPool[n] = { x: 0, z: 0, kind: '' });
  m.x = x; m.z = z; m.kind = kind;
  hudMarkers.push(m);
  return n + 1;
}
function updateHudMarkers(onFoot) {
  hudMarkers.length = 0;
  let n = 0;
  // Jobs on the board. `updateOfferMarkers` has already emptied this while a mission runs.
  for (let i = 0; i < offerMarkers.length; i++) {
    const m = offerMarkers[i];
    n = pushHudMarker(n, m.x, m.z, m.kind);
  }
  // The police, wherever they actually are — the same positions wanted.js decides contact on.
  const units = pursuitBridge.getUnitPositions();
  for (let i = 0; i < units.length; i++) n = pushHudMarker(n, units[i].x, units[i].z, 'enemy');
  // The car you got out of. MARKER_STYLE.vehicle has existed since src/hud.js was written and
  // nothing had ever posted one.
  if (onFoot) n = pushHudMarker(n, _carWaypoint.x, _carWaypoint.z, 'vehicle');
  // The garage, always. `MARKER_STYLE.shop` is the OTHER style that had existed since src/hud.js
  // was written with nothing ever posting one — green, square, "you may rather than you must",
  // which is exactly what a repair you can choose to drive to is. Shown whatever the car's
  // health, because a player cannot plan a trip to a place they only learn about once they need
  // it; the BAND line is what stays quiet while the car is perfect.
  n = pushHudMarker(n, GARAGE_AT.x, GARAGE_AT.z, 'shop');
  return hudMarkers;
}
const wantedBridge = bindPursuit(wanted, pursuitBridge, { baseSpeed: PURSUIT_BASE_SPEED });
// Reused, so the per-frame police update allocates nothing at all.
const _wantedPlayer = { x: 0, z: 0 };

// ------------------------------------------------------------------- audio
// Nothing is built until the player's first gesture, and that is a stronger rule
// than it looks.
//
// Every browser constructs an AudioContext suspended and Chrome logs a warning
// for one created before a gesture, so the usual shape - build at load, resume
// later - starts a page with a console warning and a graph that cannot be heard.
// Constructing inside the gesture instead means a headless capture, which never
// generates one, creates NO AudioContext, no nodes, no THREE.AudioListener and
// no camera child: there is nothing for it to differ by. `audio` stays null and
// every call site below is already guarded, so the frame loop skips it whole.
//
// src/audio.js is safe either way - it no-ops when there is no AudioContext and
// counts, rather than logs, anything asked of it while suspended - but not
// building it at all is the only version with provably zero cost.
let audio = null;
let audioTod = null, audioRain = -1, audioWet = -1;
let audioSirens = false;

function initAudio(opts = {}) {
  if (audio) return audio;
  audio = createAudio({ timeOfDay: tod.presetName, ...opts });
  if (audio.available) {
    // Positional sirens follow the camera through three's own listener, so the
    // pose is the one the renderer already computed. This is also the only thing
    // in this block that touches an Object3D, which is why it happens here and
    // not at load: before the first gesture the camera has no children.
    audio.attachListener(camera);
    pushAudioEnvironment(0);
  }
  return audio;
}

// Time of day and weather are pushed only when they actually change: a
// setTargetAtTime on every bed every frame is param traffic for nothing.
function pushAudioEnvironment(fade = 1.6) {
  if (!audio || !audio.available) return;
  const name = tod.presetName;
  if (name !== audioTod) {
    audioTod = name;
    // The module throws rather than silently crossfading the wrong bed. Correct
    // for it; fatal for a frame loop, so the mixer loses a bed and the game
    // keeps running.
    try { audio.setTimeOfDay(name, fade); } catch (e) { console.warn('audio:', e.message); }
  }
  // weather.rain is the rain MESH; the scalar lives on the active preset.
  const rain = weather.current?.rain ?? 0;
  const wet = weather.wetness ?? 0;
  if (rain !== audioRain || Math.abs(wet - audioWet) > 0.01) {
    audioRain = rain; audioWet = wet;
    audio.setWeather({ rain, wetness: wet }, fade);
  }
}

// One listener, removed the moment it fires. `resume()` never throws and never
// rejects, so nothing here needs a catch; a browser that refuses leaves the game
// exactly as it was.
function onFirstGesture() {
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) {
    removeEventListener(ev, onFirstGesture, true);
  }
  initAudio();
  if (audio.available) audio.resume();
}
for (const ev of ['pointerdown', 'keydown', 'touchstart']) {
  addEventListener(ev, onFirstGesture, true);
}

// ------------------------------------------------------------------ on foot
// The player controller, character and animation state machine share one owner
// (FEASIBILITY.md 8b): feel is a joint property of controller, camera and
// animation, and splitting them produces three half-tunings.
const player = new Player();
const character = new Character();
scene.add(character.root);
const fsm = new LocomotionFSM();

let mode = 'car';                 // 'car' | 'foot'
let enterCooldown = 0;
const ENTER_RANGE = 3.6;
const ENTER_TIME = 0.45;

// --------------------------------------------------------------- collision
/**
 * WALL SEGMENTS FOR EVERYTHING THAT MOVES. One index, built once, 3,950 segments.
 *
 * WHAT WAS HERE BEFORE, AND WHY IT HAD TO GO. `refreshFootColliders` built the
 * axis-aligned BOUNDING BOX of each nearby footprint ring and handed those to
 * player.js. That is cheap and it hangs invisible walls over every notch of every
 * L-shaped building in the district. Measured (tools/blocker-test.mjs gates all
 * three figures): the area inside some footprint's box but outside every polygon is
 * 142,932 m2, 30.9% of all box area; sampling every 2 m along every road centreline,
 * a car-sized circle cannot fit at 64 of 24,517 points with the real segments and
 * 1,806 with the boxes — the boxes block 28 times as much street. 161 of 523
 * buildings carry more than a quarter of their box as nothing at all, and the worst
 * single one is 6,329 m2 of phantom. Anyone walking this district has been colliding
 * with it the whole time.
 */
const blockers = new BlockerIndex(district);
/**
 * AND WHAT THE CAR HITS THAT IS NOT A BUILDING (#126): the building index plus the parked cars the
 * pool is drawing, handed over in the frame loop below. Only the CAR gets this object; the router,
 * the respawn test, the crowd and the fleet keep `blockers`, because a parked car is not a wall to
 * any of them.
 */
carBlockers = new CarBlockers(blockers);
/**
 * AND THE STREET FURNITURE A CAR STOPS AGAINST (#126 part 2) — every lamp pole, signal mast, bollard,
 * hydrant, utility pole and tree trunk, 2,896 circles at bumper height — once, because none of it
 * moves. The knock-aside props (bins, newsboxes, cafe chairs) are not in it.
 */
carBlockers.setStatic(furniture.rigidSolids());
let parkedSerial = -1;

/**
 * THE GARAGE, AT (-67.9, 60.3).
 *
 * THE POSITION IS THE TRAP AND IT WAS FOUND RATHER THAN CHOSEN. CLAUDE.md records a marker rule
 * producing the defect it did not forbid THREE times, every one about where a marker sits — one
 * 0.35 m from the spawn inside its own 30 m radius, one on top of the next stage's reach
 * trigger, and one pointing 322 m at a place where nothing happens. So this spot was searched
 * for against every constraint at once: on the routable centreline of a 6 m street (0.00 m off
 * it), clear for a car 3 m in every direction, 260 m from the spawn so it is a destination
 * rather than a thing you start inside, routable from the spawn in 44 points, and clear of every
 * mission zone — start radius, marker and reach trigger, 12 of them — by 85.3 m, which is its
 * own radius plus 73.
 *
 * `tools/mission-test.mjs` asserts that separation rather than trusting this comment.
 *
 * THE THREE NUMBERS COME FROM THE MODULES THAT OWN THEM and are passed in, because
 * `src/damage.js` must not import the mission or wanted layers to find them, and a default
 * copied into it would be the second copy of a number — the recurring defect this file records.
 */
const GARAGE_AT = { x: -67.9, z: 60.3 };
const garage = new Garage({ x: GARAGE_AT.x, z: GARAGE_AT.z,
  radius: OFFER_RADIUS_M, holdS: BUST_HOLD_S, stopMs: SCENE_STOP_MS });
const garageStats = { repairs: 0 };
/**
 * #106's counters, beside `garageStats` because they are the same kind of thing: the host's own
 * tally of a rule whose logic lives in src/.
 *
 * `declineRefusedMoving` is per PRESS, not per frame — `input.hit` is edge-triggered — so it is
 * an event counter and is named for what it counts, which CLAUDE.md asks for after
 * `stats.runOverFrames` read 3,684 against 0 charged run-overs (it was `runOvers` then). A non-zero `declined` with a zero
 * `declineRefusedMoving` over a session where the player tried it while driving would mean the
 * stop rule is not being applied.
 */
const missionStats = { declined: 0, declineRefusedMoving: 0, declineBadSpeed: 0 };

/**
 * EVERY PURSUIT FLEET GETS THE BLOCKER PREDICATE, FROM ONE PLACE.
 *
 * `src/pursuit.js` holds a target when a unit has stopped at its edge's closest approach AND an
 * officer can WALK from there to the player — `RUN_SPEED * BUST_HOLD_S` = 28 m, because the
 * arrest is made by a person and the clock the HUD counts down is the time they have. Without
 * this predicate that walk is unrefused and the reach is a 28 m radius straight through walls.
 *
 * A FUNCTION, called from both construction sites rather than copied into them. There are two —
 * `setPursuit`'s manual path and the wanted bridge's `_ensure` — and patching one and leaving
 * its sibling is the recurring shape of defect in this repo; it has already cost this project a
 * mis-priced car pool for 25 days and a silent no-op in `mutation-sweep --browser`. Declared
 * here, after `blockers`, and reached by hoisting: both callers are function BODIES that run
 * long after module evaluation, so there is no temporal dead zone to fall into — which is the
 * one thing worth saying out loud in this file after commit fab3e2d.
 *
 * `tools/boot-check.mjs` asserts the live page's fleet has it, because this is a host wire and
 * no offline gate loads this file.
 */
function wirePursuit(p) {
  if (p) p.clearAt = (x, z, r = 0.95) => !blockers.resolveCircle(x, z, r);
  return p;
}

/**
 * HOW FAR AN ARREST REACHES, AS ONE EXPRESSION. The frame loop's `held` test and the
 * `__district` hook `boot-check` reads both call this, so the gate cannot be checking a
 * different number from the one the game uses — which is the whole defect this chases: the
 * bound existed in three places and widening one of them changed nothing a player could feel.
 *
 * The `??` chain falls back to `holdRadius` for a pursuit layer that does not publish a reach,
 * and that fallback is the OLD behaviour, so it is silent. `boot-check` asserts the value the
 * host lands on equals the module's own `reachR`, which is what makes the fallback visible.
 */
function pursuitReach() {
  return pursuit ? (pursuit.reachRadius ?? pursuit.holdRadius ?? 0) : 0;
}

// The fence, computed once from the road network's own extent. See src/blockers.js.
worldBox = districtBounds(district);
console.log(`world fence ${JSON.stringify(worldBox)}`);

/**
 * Vehicle damage. See src/damage.js: the input is delta-v along the contact normal
 * and the thresholds are the FMVSS 581 bumper standard, the IIHS low-speed series and
 * the NCAP full-frontal barrier.
 */
const damage = new DamageModel();
/**
 * One exit, one voice. src/damage.js fires this for EVERY record — applied, refracted,
 * below-threshold and rejected — and the filtering lives here because what is audible is a
 * host question. `hardnessFor` is the reduced-mass ratio of the pair; see src/audio.js.
 */
damage.onImpact = (rec) => {
  audioImpactsWanted++;
  if (!(rec.dv > 0)) return;
  if (audio && audio.available && audio.impact(rec.dv, { hardness: hardnessFor(rec.kind) })) {
    audioImpactsPlayed++;
  } else {
    audioImpactsSilent++;
  }
};
vehicle.blockers = carBlockers;
vehicle.damage = damage;

/**
 * The road graph, for routing. Built with the wall index so it refuses the 11 `service` edges
 * whose own centreline a car cannot pass — see src/roadpath.js.
 *
 * Costs 9.3 ms once at load, and a whole-route path is 18.7 ms, so a route is recomputed only
 * when the destination changes or the player has strayed far enough that the old one is no
 * longer a route from where they are.
 */
const roads = new RoadGraph(district, { blockers, carRadius: BODY_RADIUS });
let routeLine = null, routeTo = null, routeFrom = null;
const ROUTE_RESTALE = 60;      // metres of drift before the line is replanned
/**
 * Feed src/hud.js's route line.
 *
 * IT HAS NEVER HAD A SOURCE. `setRoute()` and the cyan Path2D it builds have been in hud.js
 * since it was written, alongside `objective`, `subtitle` and `waypoint` — and the mission
 * round found those three unfed too. This is the last of the four, and it is the one that
 * needed something to exist first: a line to the marker is only useful if it follows the
 * streets, and until src/roadpath.js there was no way to ask for that.
 */
function routeToMarker(wp) {
  if (!wp) { routeLine = null; routeTo = null; return null; }
  const movedTo = !routeTo || Math.hypot(wp.x - routeTo.x, wp.z - routeTo.z) > 2;
  const strayed = !routeFrom || Math.hypot(focusX - routeFrom.x, focusZ - routeFrom.z) > ROUTE_RESTALE;
  if (movedTo || strayed || !routeLine) {
    // THE RIGHT-HAND LANE, not the centreline. See ROUTE_LANE_M: the centreline is the one place
    // on a two-way street that meets both directions, and a playtester measured 16 of 30 cars
    // within 0.95 m of the line this function draws. (Until #127 this line was drawn 1.5 m to the
    // driver's LEFT — the oncoming lane — and the sweep quoted here was measured there.)
    const p = roads.path(focusX, focusZ, wp.x, wp.z,
      { spacing: 8, offset: ROUTE_LANE_M, smoothPasses: 1 });
    routeLine = p ? p.points : null;
    routeTo = { x: wp.x, z: wp.z };
    routeFrom = { x: focusX, z: focusZ };
  }
  return routeLine;
}
let damageCrimes = 0, damageIgnored = 0;
/** Carried from the sim substeps to the HUD feed, which runs once per rendered frame. */
let hudHitPending = 0;
/**
 * THE CRASH VOICE. src/audio.js has had `impact()` — four pooled voices, a panel ring and a
 * crunch band, and a gain law whose own comment records getting the exponent the wrong side
 * of 1 and flattening every collision into the limiter — since it was written, and nothing
 * ever called it. This counter stood in for it, in the same spirit as the mission layer's
 * unhonoured `stinger`: a missing sound in the audit rather than a silence that looks fine.
 *
 * EVERY RECORD SOUNDS, NOT ONLY THE APPLIED ONES, because `damage.impact`'s own doc says so:
 * "a caller that wants to play a sound needs to know a graze happened even when it cost
 * nothing". The free threshold is 2.2 m/s and audio.js refuses under 0.6, so the band
 * between them is exactly the kerb-strike its scale is written around.
 *
 * AND THERE IS NO RATE LIMIT, which was measured rather than assumed. Replaying both offline
 * courses and recording every record the drive produces:
 *
 *     road course, one circuit, 261 s    42 records,  4 over audio's 0.6 m/s floor
 *     straight course, 120 s             138 records, 4 over the floor
 *
 * — 0.9 voices a minute on a clean drive, and the worst burst is 4 inside one second, which
 * is the single 89 km/h wreck at t=10.2 s on the course that drives through buildings. A
 * cooldown of 0.12 s would have thrown away half of that crash and changed nothing else.
 * damage.js's own refractory and the median record's 0.007 m/s do the work already.
 */
let audioImpactsWanted = 0, audioImpactsPlayed = 0, audioImpactsSilent = 0;

/**
 * Impacts against things that MOVE: traffic cars, pedestrians, pursuit units.
 *
 * WHY THIS IS HERE AND NOT IN src/vehicle.js. The vehicle owns its body and the static
 * index; it does not know what a traffic car is, and src/traffic.js and
 * src/pedestrians.js are both other owners' files. main.js already owns both
 * lifecycles, so the collection happens here and the arithmetic happens in
 * src/damage.js's dynamicContact(), which is pure and gated offline.
 *
 * ONE CONTACT PER FRAME, THE WORST ONE, for the reason src/vehicle.js gives about its
 * five samples: driving into a queue of stopped traffic touches three cars in one frame
 * and that is one crash, not three.
 *
 * WHAT REACTS AND WHAT STILL DOES NOT. A struck pedestrian is knocked down and thrown
 * (`peds.hit`, thrown the distance accident reconstruction says: 9.5 m at 40 km/h) and a
 * rammed traffic car is displaced off its lane, yawed out of line and stopped for a few
 * seconds (`traffic.hit`). A rammed POLICE car still does not react: src/pursuit.js holds
 * its units as an edge parameter and an instance matrix with no per-unit state to shunt,
 * so `dynStats.policeHitFrames` counts them and nothing moves. Counted rather than hidden.
 *
 * MASSES. 1,400 kg for a car, the same as the player's, which makes a head-on between
 * equals the barrier test. 80 kg for a person. Radii are the collision radius of the
 * other body: 0.95 m for a car, matching BODY_RADIUS, and 0.35 m for a person, which is
 * a shoulder width.
 */
const OTHER_CAR = { bodyRadius: 0.95, bodyMass: 1400 };
const PERSON = { bodyRadius: 0.35, bodyMass: 80 };
const dynStats = { tested: 0, contacts: 0, frames: 0, pedHitFrames: 0, carHitFrames: 0, policeHitFrames: 0,
  pedKnockdowns: 0, pedFatal: 0, carShunts: 0, pedRepeats: 0, pedRunOverFrames: 0,
  /**
   * WHAT THE LAST RUN-OVER CHARGED, because the wire below is the one rule in this round that no
   * gate could reach. `DamageModel.runOverCrime` is gated by damage-test; that this file asks it
   * rather than deciding for itself is only visible from the page, and `mutation-sweep`'s
   * `runover-wire` came back MISSED until boot-check could read this. Recorded in the stats object
   * this file already keeps for exactly that argument — "counted rather than hidden".
   */
  lastRunOver: null };
/**
 * One victim, one offence, within a window. The rule and its measurement are in
 * `src/wanted.js`'s `VictimWindow`, because it is crime attribution and because nothing could
 * test it here: no offline gate imports this file, so a mutation deleting the window passed all
 * sixteen of them plus playtest --selftest.
 */
const PED_CRIME_WINDOW_S = 20;
/**
 * DECLARED BEFORE IT IS USED, and the first version of this was not: `new VictimWindow(
 * PED_CRIME_WINDOW_S)` sat two lines ABOVE the `const PED_CRIME_WINDOW_S = 20` it reads, which is
 * the temporal dead zone and a `ReferenceError` at module evaluation. That is the exact shape of
 * `fab3e2d`, which left the district rendering nothing at all for three commits with every offline
 * gate green — and `check-syntax` passed this too, because a TDZ read is valid syntax. `boot-check`
 * is the gate that catches it, in nineteen seconds.
 */
const victimWindow = new VictimWindow(PED_CRIME_WINDOW_S);
const chargeVictim = (id) => victimWindow.charge(id, simTime);
function dynamicImpacts() {
  if (mode !== 'car') return;
  dynStats.frames++;
  const fwd = _dynFwd.set(0, 0, 1).applyQuaternion(vehicle.quaternion);
  const right = _dynRight.set(1, 0, 0).applyQuaternion(vehicle.quaternion);
  const base = {
    carX: vehicle.position.x, carZ: vehicle.position.z,
    fwdX: fwd.x, fwdZ: fwd.z, rightX: right.x, rightZ: right.z,
    carVX: vehicle.velocity.x, carVZ: vehicle.velocity.z,
    carMass: vehicle.mass, samples: BODY_SAMPLES, carRadius: BODY_RADIUS,
    restitution: vehicle.wallRestitution,
  };
  let worst = null, worstKind = null;
  /**
   * AND THE WORST OF EACH KIND SEPARATELY. One `worst` by delta-v is right for the DAMAGE charge
   * — driving into a queue of stopped traffic is one crash, not three — and wrong for everything
   * else, because an 80 kg body can never out-delta-v a 1400 kg car: at a 16.7 m/s closing speed
   * a pedestrian is 1.04 and a car is 9.60. So a frame that touched both a person and a car
   * produced no knockdown AND NO `pedestrianHit` CRIME AT ALL. Found by a blind review; the
   * worst-only rule was documented for the damage and inherited silently by the crime and the
   * reaction.
   */
  let worstPed = null, worstCar = null;
  /** The nearest casualty under the car this frame, for the run-over charge. See the crowd loop. */
  let proneUnder = null;


  // --- traffic. `_lastPositions` is held for the frame by src/traffic.js precisely so
  // a consumer can classify overlaps; its entries carry x, z, v and yaw.
  const cars = traffic && traffic._lastPositions ? traffic._lastPositions : null;
  if (cars) {
    for (const c of cars) {
      const dx = c.x - base.carX, dz = c.z - base.carZ;
      // One distance test rules out almost every car. BODY_ENCLOSING is the radius of
      // the whole body from its centre, so nothing inside the collider can be missed.
      if (dx * dx + dz * dz > (BODY_ENCLOSING + OTHER_CAR.bodyRadius) ** 2) continue;
      dynStats.tested++;
      // The traffic car's velocity: speed along its own heading. `v` is m/s, `yaw` is
      // only carried for the nearest few cars, so fall back to stationary — which
      // OVERSTATES the closing speed for a car moving away and understates nothing.
      /**
       * THE DIRECTION OF TRAVEL, NOT THE DIRECTION IT IS POINTING. `yaw` is the DRAWN heading and
       * now carries the shunt's spin, so on a recovering car the two differ: measured worst
       * 0.214 rad at 4.43 m/s, a velocity error of 0.947 m/s and up to 0.544 m/s of charged
       * delta-v. `heading` is the direction along the edge, which is what a velocity needs.
       */
      const cy = typeof c.heading === 'number' ? c.heading
        : (typeof c.yaw === 'number' ? c.yaw : null);
      const hit = dynamicContact({ ...base, ...OTHER_CAR,
        bodyX: c.x, bodyZ: c.z,
        bodyVX: cy === null ? 0 : Math.sin(cy) * (c.v ?? 0),
        bodyVZ: cy === null ? 0 : Math.cos(cy) * (c.v ?? 0) });
      if (hit && (!worst || hit.dv > worst.dv)) {
        worst = hit; worstKind = IMPACT.vehicle;
        worst.carId = c.id; worst.pedIndex = -1;
      }
      if (hit && (!worstCar || hit.dv > worstCar.dv)) { worstCar = hit; worstCar.carId = c.id; }
    }
  }
  // --- pedestrians.
  const people = peds ? peds.positions() : null;
  if (people) {
    for (const p of people) {
      /**
       * A BODY ON THE GROUND IS NOT A FRESH KNOCKDOWN — but it was not an event of any kind
       * either, and that was the defect. This read `if (p.down) continue;` under a comment saying
       * the skip stopped a car parked on a casualty reporting `pedestrianKilled` once a second.
       * True, and the repeat is what the 20 s per-victim window below is for; the skip threw away
       * the whole event. A playtester drove over a casualty at 101 km/h and measured nothing: no
       * crime, no counter, no injury, not even with `force`.
       *
       * It still never enters `dynamicContact`, because a 75 kg body must not impart an impulse
       * to 1,400 kg of car or take a second throw. It is collected here and charged after the
       * loop, through the same per-victim window the standing case uses.
       */
      if (p.down) {
        const rx = p.x - base.carX, rz = p.z - base.carZ;
        const r2 = rx * rx + rz * rz;
        if (r2 <= (BODY_ENCLOSING + PERSON.bodyRadius) ** 2
          && (!proneUnder || r2 < proneUnder.r2)) proneUnder = { i: p.i, r2 };
        continue;
      }
      const dx = p.x - base.carX, dz = p.z - base.carZ;
      if (dx * dx + dz * dz > (BODY_ENCLOSING + PERSON.bodyRadius) ** 2) continue;
      dynStats.tested++;
      const hit = dynamicContact({ ...base, ...PERSON, bodyX: p.x, bodyZ: p.z });
      if (hit && (!worst || hit.dv > worst.dv)) {
        worst = hit; worstKind = IMPACT.pedestrian;
        // `p.i` is the crowd slot. positions() used to filter and throw the index away, so this
        // pass could tell that a pedestrian had been struck and not WHICH one.
        worst.pedIndex = p.i; worst.carId = null;
      }
      if (hit && (!worstPed || hit.dv > worstPed.dv)) { worstPed = hit; worstPed.pedIndex = p.i; }
    }
  }
  /**
   * --- pursuit units. Ramming a police car is a different crime and a worse one.
   *
   * READ OUT OF THE INSTANCE MATRIX, and that is deliberate rather than a shortcut.
   * src/pursuit.js's `units` hold `{edge, forward, t, len}` — a position along an edge —
   * and the world position is computed inside its update loop, written straight into
   * `mesh.instanceMatrix`, and never stored. So the matrix IS the only record of where
   * those cars are, and it is also exactly what is on screen, which is the right thing
   * to collide with. A hidden unit is `makeScale(0,0,0)`, whose translation is (0,0,0)
   * and whose scale row is zero, so the scale is what distinguishes it — testing the
   * position alone would collide with every despawned unit at the world origin.
   */
  if (pursuit && pursuit.mesh && pursuit.mesh.visible) {
    const a = pursuit.mesh.instanceMatrix.array;
    for (let i = 0; i < pursuit.count; i++) {
      const o = i * 16;
      if (a[o] === 0 && a[o + 5] === 0 && a[o + 10] === 0) continue;   // hidden
      const ux = a[o + 12], uz = a[o + 14];
      const dx = ux - base.carX, dz = uz - base.carZ;
      if (dx * dx + dz * dz > (BODY_ENCLOSING + OTHER_CAR.bodyRadius) ** 2) continue;
      dynStats.tested++;
      const hit = dynamicContact({ ...base, ...OTHER_CAR, bodyX: ux, bodyZ: uz });
      if (hit && (!worst || hit.dv > worst.dv)) {
        // src/pursuit.js has no per-unit state to shunt — its cars are an edge parameter and an
        // instance matrix — so a rammed police car still does not react. Counted, not hidden.
        worst = hit; worstKind = IMPACT.police;
        worst.carId = null; worst.pedIndex = -1;
      }
    }
  }
  /**
   * A CASUALTY DRIVEN OVER IS STILL AN OFFENCE, and this runs BEFORE the `!worst` return because
   * a lone body under the car sets no contact at all — it never enters `dynamicContact`, by
   * design, so `worst` is null in exactly the case this is for. Written after the return first,
   * where it could never fire: CLAUDE.md's "a system that is never switched on is not a feature",
   * in the fix for a system that was not switched on.
   *
   * The crowd loop collected the nearest body under the car; `peds.runOver` decides what it costs
   * and refuses below the free threshold. It shares `chargeVictim` with the standing case, so a
   * car parked on a body reports once rather than once a frame — which is the problem the old
   * blanket skip was reaching for when it deleted the whole event instead.
   */
  if (proneUnder && peds) {
    const over = Math.hypot(vehicle.velocity.x, vehicle.velocity.z);
    const r = peds.runOver(proneUnder.i, { speed: over });
    if (r) {
      // PER FRAME, like src/pedestrians.js's own counter — see the note there.
      dynStats.pedRunOverFrames++;
      /**
       * A run-over has no delta-v of its own — the body does not resist — and this site read
       * `r.fatal ? 'pedestrianKilled' : 'pedestrianHit'` with a literal `scale: 1`, under a
       * comment reasoning that the table value was therefore the charge. Right about the delta-v
       * and wrong about the scale: a PEDESTRIAN scale is a function of SPEED, and `over` above IS
       * that speed, so a 2 km/h roll over a body charged exactly what a 76 km/h one did. Both
       * parts live in `DamageModel.runOverCrime` now, where a gate can reach them — nothing
       * offline imports this file.
       *
       * CLASSIFIED OUTSIDE THE VICTIM WINDOW, and that is a correction. It used to sit inside
       * `if (chargeVictim(...))`, so the record only existed for a run-over that was also
       * chargeable — and the natural sequence is to knock somebody down (which charges them) and
       * THEN roll over them, which is always a repeat. Measured while writing boot-check's arm:
       * 10 run-overs, `pedRepeats` 0 -> 10, and `lastRunOver` null throughout. What the model
       * says the offence is does not depend on whether this particular one is billable.
       */
      const rv = damage.runOverCrime(over, r.fatal);
      /**
       * AND IT NAMES ITS VICTIM IN BOTH ID SPACES, because they are different and confusing them
       * is this project's recurring defect. Without a victim at all a gate cannot tell whether
       * the body the car drove over is the one it staged: `boot-check`'s run-over arm places a
       * casualty 14 m ahead and drives at it, and when the drive went astray it ran over somebody
       * ELSE 3 m in, the counter rose, the record looked perfect and every check passed about the
       * wrong pedestrian.
       *
       * `r.index` IS THE SLOT and `r.id` IS THE PERSON. The slot is what `positions()` reports as
       * `i` and what `hit()` takes, so it is what a caller that staged a subject compares with.
       * `id` is `++_nextId` at spawn, so it climbs past the crowd size as slots recycle — the
       * first version of this record carried `id` under the name `victim` and a comment claiming
       * it was the slot, and `boot-check` read **"ran over #326, staged #14"** on a 90-pedestrian
       * crowd while its own geometry put the car 0.01 m off its body's axis. An index larger than
       * the population it indexes is the tell, and CLAUDE.md records the same two spaces being
       * joined the other way round in #104's first probe.
       */
      dynStats.lastRunOver = { kmh: +(over * 3.6).toFixed(1), crime: rv.crime,
        scale: +rv.scale.toFixed(4), charged: false, victim: r.index, victimId: r.id };
      if (chargeVictim(r.id)) {
        dynStats.lastRunOver.charged = true;
        const res = wanted.reportCrime(rv.crime, { at: { x: vehicle.position.x, z: vehicle.position.z },
          scale: rv.scale });
        if (res.applied) damageCrimes++; else damageIgnored++;
      } else dynStats.pedRepeats++;
    }
  }
  if (!worst) return;
  dynStats.contacts++;
  /**
   * PER CONTACT FRAME, NOT PER EVENT, and the names used to say otherwise.
   *
   * These read `pedHits`, `policeHits` and `carHits`, which is what an event counter is called —
   * and one 15 m/s ram of a police car produced **51 of them** in the offline harness, because a
   * contact lasts as long as the two bodies overlap. CLAUDE.md records the identical defect in
   * `stats.runOverFrames`, which read 3,684 over a 10 km drive against 0 charged run-overs, and its
   * rule is to name such a field for what it counts. The CRIMES are event-like — `reportCrime`
   * has a per-crime refractory — so the two numbers are allowed to differ by two orders of
   * magnitude, and nothing but the name said which was which.
   */
  if (worstKind === IMPACT.pedestrian) dynStats.pedHitFrames++;
  else if (worstKind === IMPACT.police) dynStats.policeHitFrames++;
  else dynStats.carHitFrames++;

  /**
   * THE OTHER PARTY REACTS. This is what the damage round left out and said so: the player's car
   * took the damage, the crime was reported, the player was pushed off — and the traffic car
   * drove on and the pedestrian kept walking. Live-measured at the time: three pedestrian strikes
   * at 60 km/h, health 1 -> 1, two stars, and nothing visibly happened to the people.
   *
   * Both reactions live in their own module (`peds.hit`, `traffic.hit`) because the state belongs
   * to whoever owns the crowd and the fleet; this block only says WHO was hit and HOW HARD. The
   * direction handed over is the player car's own direction of travel, because that is the way a
   * struck body or a shunted car goes.
   */
  const travel = Math.hypot(vehicle.velocity.x, vehicle.velocity.z);
  if (!(travel > 0) || !Number.isFinite(travel)) return;   // no direction, nothing to hand over
  const tx = vehicle.velocity.x / travel, tz = vehicle.velocity.z / travel;
  /**
   * THE SPEED HANDED TO THE CROWD IS THE HORIZONTAL ONE. `vehicle.speed` is the 3-D velocity
   * magnitude, and the throw direction is the horizontal projection, so a car landing hard threw
   * a pedestrian its full 3-D speed sideways and could cross the fatality line on vertical
   * velocity alone.
   */
  let pedCrime = null;
  if (worstPed && worstPed.pedIndex >= 0) {
    const r = peds.hit(worstPed.pedIndex, { speed: travel, dirX: tx, dirZ: tz });
    if (r) {
      dynStats.pedKnockdowns++;
      if (r.fatal) dynStats.pedFatal++;
      /**
       * AND THE CRIME FOLLOWS THE PERSON. Two things were wrong with taking it from the damage
       * record alone. It is filed against the FRAME'S worst contact, so a pedestrian struck
       * alongside a car was never reported at all; and it is classified from the speed, while
       * whether the person actually died is decided by src/pedestrians.js. One outcome, one
       * crime: `pedestrianKilled` if the body stays down, `pedestrianHit` if it gets up.
       */
      pedCrime = r.fatal ? 'pedestrianKilled' : 'pedestrianHit';
      // One victim, one offence, within a window. See `chargeVictim` for the measurement.
      if (!chargeVictim(r.id)) { pedCrime = null; dynStats.pedRepeats++; }
    }
  }
  if (worstCar && worstCar.carId != null) {
    const r = traffic.hit(worstCar.carId, { dv: worstCar.dv, dirX: tx, dirZ: tz, kind: 'vehicle' });
    if (r) dynStats.carShunts++;
  }

  // Push the player's car out, and take the impulse. A pedestrian does not push a car
  // around, so the separation is only applied for the car-mass bodies.
  if (worstKind !== IMPACT.pedestrian) {
    vehicle.position.x += worst.nx * worst.depth;
    vehicle.position.z += worst.nz * worst.depth;
    const j = worst.dv * (OTHER_CAR.bodyMass / (vehicle.mass + OTHER_CAR.bodyMass)) * vehicle.mass;
    vehicle.applyImpulseAt(
      _dynImp.set(worst.nx * j, 0, worst.nz * j),
      _dynOff.set(worst.dirX * right.x + worst.dirZ * fwd.x, 0,
        worst.dirX * right.z + worst.dirZ * fwd.z));
  }
  const rec = damage.impact({ dv: worst.dv, kind: worstKind,
    dirX: worst.dirX, dirZ: worst.dirZ, speed: travel });
  // A pedestrian is a crime at any speed even though it costs the car nothing, so the
  // crime is taken from the record whether or not the impact was applied to health. The
  // pedestrian's own crime is reported above, from what happened to the body, so the record's
  // copy of it is dropped rather than filed twice.
  /**
   * THE PEDESTRIAN CRIME IS THE BODY'S, AND ONLY THE BODY'S. This read "the record's crime unless
   * the body already gave us one", which is right when the body gives one and wrong when it
   * refuses. `damage.js`'s `_crimeFor` returns `pedestrianHit` for a pedestrian contact AT ANY
   * SPEED by design — "a pedestrian is a crime at any speed even though it costs the car nothing"
   * — so once src/pedestrians.js gained a free threshold, a touch below it knocked nobody down
   * and still filed an offence. Measured in the harness: 600 frames creeping through a 48-strong
   * crowd at under 7 km/h gave 0 knockdowns, 6 crimes and FIVE STARS.
   *
   * One outcome, one crime: if nobody went down, nothing happened.
   */
  const crimes = [];
  if (pedCrime) crimes.push(pedCrime);
  if (rec.crime && worstKind !== IMPACT.pedestrian) crimes.push(rec.crime);
  /**
   * AND HOW BAD IT WAS, which nothing passed until a playtester priced what that cost: a
   * 110 km/h write-off was 0 stars and a 9 km/h pedestrian nudge was 1. See
   * `DamageModel._crimeScaleFor` for the sweep and the derivation. `rec.crimeScale` is the
   * record's own, so it cannot drift from the delta-v the same record charged the car.
   */
  for (const c of crimes) {
    const r = wanted.reportCrime(c, { at: { x: vehicle.position.x, z: vehicle.position.z },
      scale: rec.crimeScale });
    if (r.applied) damageCrimes++; else damageIgnored++;
  }
  if (rec.applied) hudHitPending = Math.max(hudHitPending, rec.severity);
}
const _dynFwd = new THREE.Vector3(), _dynRight = new THREE.Vector3();
const _dynImp = new THREE.Vector3(), _dynOff = new THREE.Vector3();

// The car is a moving obstacle while on foot.
const carCollider = { x: 0, z: 0, y: 0, hx: 1.25, hy: 1.5, hz: 2.4 };
/**
 * The on-foot collider list is now just the CAR. Every building wall reaches
 * src/player.js as a segment index instead, which is why this list no longer has a
 * building loop in it at all: see the BlockerIndex note above for the 142,932 m2 of
 * phantom wall the old bounding boxes hung over this district, and player.js's own
 * comment for what it replaced.
 */
const footColliders = [carCollider];

/**
 * TRUE FOR THE ONE FRAME AFTER THE BODY WAS MOVED RATHER THAN DRIVEN, and src/wanted.js's
 * `_trackVelocity` reads it. Getting out of the car moves the reported position 1.9 m in a frame,
 * which differences to 114 m/s at 60 Hz, and every consumer of `playerVel` read that as travel —
 * so pressing F once cleared the bust clock. See that method for the measurement.
 */
let teleportedThisFrame = false;

function toggleVehicle() {
  if (enterCooldown > 0 || fsm.locked) return false;
  if (mode === 'foot') {
    if (player.position.distanceTo(vehicle.position) > ENTER_RANGE) return false;
    fsm.lockTransition(STATE.ENTER_VEHICLE, ENTER_TIME);
    mode = 'car';
    chase.mode = 'car';
    // The reported position switches from the player's to the car's, which is the same 1.9 m jump.
    teleportedThisFrame = true;
    enterCooldown = ENTER_TIME;
  } else {
    fsm.lockTransition(STATE.EXIT_VEHICLE, ENTER_TIME);
    mode = 'foot';
    chase.mode = 'foot';
    teleportedThisFrame = true;             // 1.9 m beside the car, in one frame
    const side = new THREE.Vector3(-1, 0, 0).applyQuaternion(vehicle.quaternion);
    player.position.copy(vehicle.position).addScaledVector(side, 1.9);
    player.position.y = world.heightAt();
    player.velocity.set(0, 0, 0);
    player.yaw = Math.atan2(side.x, side.z);
    enterCooldown = ENTER_TIME;
  }
  return true;
}

let traffic = null;
function setTraffic(on) {
  if (on && !traffic) {
    traffic = new TrafficStub(scene, district, { count: typeof on === 'number' ? on : 30 });
    // Let traffic ask the streamer whether a car's chunk is actually resident,
    // so "orphan" means something real rather than a distance guess.
    traffic.isChunkLoaded = (x, z) => world.loaded.has(world.keyOf(x, z));
    // And whether a shunted car would be knocked through a shopfront. src/traffic.js fits the
    // offset to what is clear at the publish site; without this hook it does not fit at all,
    // which put 0.8% of worst-case shunts inside a building.
    traffic.clearAt = (x, z, r) => !blockers.resolveCircle(x, z, r);
    // A fleet spawned AFTER boot has to pick up ?rim= too, or a capture with
    // HERO_TRAFFIC set would have swept the parked cars and left the moving ones
    // on the old alloy - two different rims in one frame, which is worse than
    // either and would read as noise.
    if (window.__rimScale) forEachTrafficGeometry((g) => setTrafficRimScale(g, window.__rimScale));
  }
  else if (!on && traffic) {
    // EVERY shell, not just the first. Removing traffic.mesh alone left two
    // invisible InstancedMeshes and two geometries on the GPU, which is the
    // same defect the glow-mesh comment below records - setTraffic(0) has to
    // take away everything setTraffic(n) put there.
    for (const m of (traffic.meshes ?? [traffic.mesh])) scene.remove(m);
    for (const g of (traffic.geometries ?? [traffic.mesh.geometry])) g.dispose();
    if (traffic.material) traffic.material.dispose();
    // The lamp-spill mesh is a SECOND object in the scene and a second geometry
    // on the GPU. Removing only the body mesh left an invisible additive mesh
    // behind that setTraffic(0) was supposed to have taken away - and because it
    // is invisible by day, a harness that switches traffic off at noon would
    // have found nothing wrong until it captured at dusk.
    if (traffic.glow) {
      scene.remove(traffic.glow);
      traffic.glow.geometry.dispose();
      traffic.glow.material.dispose();
    }
    traffic = null;
  }
  return !!traffic;
}

// ------------------------------------------------------------------ crowd
// Pedestrians are ON BY DEFAULT, unlike traffic. "No pedestrians" was named by
// every blind critic across both review rounds, and a system that only appears
// when a harness passes a flag is not a system - the audit already caught two
// modules in this project that existed but were never imported by the live app.
// The whole crowd is four InstancedMeshes (src/pedestrians.js explains why), so
// switching it on costs a measured 4 scene draw calls whatever the population -
// 125 -> 129 on the hero corridor, against a gate that warns at 200. That fixed
// cost is the only reason it can be default-on at all.
//
// The radii are tighter than traffic's on purpose. Traffic spawns 90-340 m out because
// cars cross that in seconds; people walk, so a crowd seeded that far away never
// reaches the player and the pavement in front of the camera stays empty. These
// numbers keep the population concentrated in the block the player is actually
// standing in, which is where "living streets" has to be true.
const PED_OPTS = { despawnRadius: 125, spawnMin: 12, spawnMax: 90 };
let peds = null;
function setPedestrians(n) {
  if (peds) { peds.dispose(); peds = null; }
  if (n > 0) {
    peds = new Pedestrians(scene, district, { ...PED_OPTS, count: n, ground: world });
    // Same hook traffic uses: "orphan" then means a ped simulated in a chunk the
    // streamer has not loaded, rather than a guess from distance.
    peds.isChunkLoaded = (x, z) => world.loaded.has(world.keyOf(x, z));
    // And the street furniture, so a thrown body stops at a bench and a walker steps round a
    // bin. src/streetfurniture.js records every placement's ground footprint when dressed with
    // `audit`, which is the same list tools/furniture-density.mjs reads.
    if (furnitureProps) peds.setProps(furnitureProps);
  }
  return !!peds;
}
setPedestrians(96);

/**
 * AND THE FLEET, WHICH THE SHIPPED PAGE HAS NEVER HAD. `setTraffic` was reachable only through
 * `window.__district.setTraffic(n)`, so in the browser this district has 96 pedestrians, 30
 * parked cars and NOTHING MOVING. Both playtesters reported on traffic behaviour in detail — "a
 * median 36 km/h, 90th 52, max 64; city speeds, not toy speeds" — because tools/playtest.mjs
 * builds a 30-car fleet in its constructor. Neither had any way to know the page does not.
 *
 * Found by tools/boot-check.mjs on its first run, which is the whole argument for that gate: the
 * feature worked, its own selftest passed, twenty browser tools switched it on by hand, and the
 * game did not.
 *
 * THIRTY IS THE NUMBER EVERY OTHER CALLER USES and the number the fleet was tuned at — see
 * src/traffic.js's junction-capacity work and the budget gate, whose own output reads
 * `"traffic": {"fleet": 30}`. `?traffic=0` turns it off, and `?traffic=N` sets the count, because
 * a measurement tool that wants an empty street should say so in its URL rather than depend on a
 * default that can move under it.
 *
 * WHAT THIS CHANGES FOR THE GATES, stated here rather than discovered: `drive-through --traffic`
 * (the budget gate) and `damage-live` already set the fleet explicitly and are unaffected.
 * `daynight-sweep` did NOT, and its triangle columns are a committed baseline, so it now asks for
 * `setTraffic(0)` in as many words — the gate keeps measuring exactly what it measured, and says
 * why. Every other browser tool in tools/ either sets traffic itself or is a probe rather than a
 * gate.
 */
const TRAFFIC_DEFAULT = 30;
{
  const q = new URLSearchParams(location.search).get('traffic');
  const n = q === null ? TRAFFIC_DEFAULT : Number(q);
  if (Number.isFinite(n) && n > 0) setTraffic(n);
  console.log(`traffic ${n > 0 ? n + ' cars' : 'off'}${q === null ? ' (default)' : ' (?traffic=' + q + ')'}`);
}

// ------------------------------------------------------------------ metrics
const metrics = {
  frames: 0, samples: [], recording: false,
  worstStallMs: 0, chunkLoads: 0, chunkUnloads: 0,
  heapStart: null, heapSamples: [],
};
function sample(dt) {
  // Read the post stack's snapshot, never renderer.info directly: after the
  // composite blit renderer.info describes a 1-triangle fullscreen pass.
  const r = { calls: post.stats.totalCalls, triangles: post.stats.sceneTriangles };
  const w = world.report();
  metrics.samples.push({
    t: +simTime.toFixed(2),
    calls: r.calls, tris: r.triangles,
    chunks: w.chunksLoaded, near: w.lodNear, far: w.lodFar,
    loads: w.loads, unloads: w.unloads, swaps: w.lodSwaps,
    stall: +w.sliceMs.toFixed(2),
    heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
    x: +vehicle.position.x.toFixed(1), z: +vehicle.position.z.toFixed(1),
    kmh: +(vehicle.speed * 3.6).toFixed(1),
  });
}

// ------------------------------------------------------------------ loop
let last = performance.now();
let autopilot = null;
let timeScale = 1;
/** The band lines from the two holds, written on sim time and read once per rendered frame. */
let wreckHoldLine = null, bustHoldLine = null;
/**
 * AND THE GARAGE'S DWELL, stored for the same reason and advanced in the same place. See the
 * sim loop below: this was the THIRD hold in this file to be written in the HUD block, and the
 * section of CLAUDE.md about the other two is called "Two holds were counting rendered frames
 * instead of simulated time".
 */
let garageState = null;
/**
 * The forward throttle the car last actually GOT, after the world fence has had its say. Read by
 * the bust line so it can say "reverse" to a player already holding the throttle open against a
 * wall; see `_watchBust` in src/wanted.js. Post-fence on purpose: a throttle the fence refused is
 * the fence's story and has its own band tenant.
 *
 * Negative is reverse in this control scheme, and the rule only latches on a POSITIVE request —
 * so a player who is already reversing is never told to reverse.
 */
let lastThrottle = 0;
let simTime = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;

  chase.handleMouse(input);
  enterCooldown = Math.max(0, enterCooldown - dt);
  if (input.hit('KeyF')) toggleVehicle();
  /**
   * HANDING THE JOB BACK. #106 — see src/mission.js's `abortOffer` for why this is a key and not
   * a zone, which is a measurement (`tools/abort-cost.mjs`) rather than a preference.
   *
   * THE RULE IS NOT HERE. `abortOffer` owns "may it be handed back right now" and the HUD cue
   * reads the same call, so the prompt cannot advertise a key that does nothing — a host rule is
   * a rule no offline gate can reach, and this file already carries two features whose rules were
   * moved into src/ for exactly that reason.
   *
   * `input.hit` is edge-triggered and cleared in `endFrame()` below, so one press is one abort
   * however long the key is held.
   */
  if (input.hit(ABORT_KEY)) {
    const can = abortOffer(mission, { speed: focusSpeedNow() }, { stopMs: SCENE_STOP_MS });
    if (can && can.ready) { mission.abort(ABORT_REASON); missionStats.declined++; }
    else if (can) missionStats.declineRefusedMoving++;
  }

  if (!autopilot && mode === 'foot') {
    // On foot the vehicle idles on its springs rather than sinking.
    vehicle.setControls({ throttle: 0, brake: 1, steer: 0 });
    // AND THE FENCE READING IS CLEARED, because it is only computed in the car branch below:
    // left stale, a player who drove to the edge and got out kept "TURN BACK" on the band for
    // the rest of the session. Found re-reading this round's own diff.
    outsideWorld = 0;
    fenceState = null;
  } else if (!autopilot) {
    const axis = input.moveAxis();
    let throttle = 0, brake = 0;
    if (axis.y > 0) { if (vehicle.forwardSpeed < -0.5) brake = 1; else throttle = 1; }
    else if (axis.y < 0) { if (vehicle.forwardSpeed > 0.5) brake = 1; else throttle = -0.55; }
    /**
     * AND THE EDGE OF THE WORLD, which did not exist. See src/blockers.js's worldFence: the fence
     * is the road network's own extent plus 60 m, it refuses only the power that would take the
     * car further out, and it never strands anybody.
     */
    const ff = _fenceFwd.set(0, 0, 1).applyQuaternion(vehicle.quaternion);
    const fenced = worldFence(worldBox, vehicle.position.x, vehicle.position.z, ff.x, ff.z,
      vehicle.velocity.x, vehicle.velocity.z,
      { throttle, brake, steer: -axis.x, handbrake: input.down('Space') });
    outsideWorld = fenced.out;
    fenceState = fenced.held ? fenced : null;
    vehicle.setControls(fenced.controls);
    lastThrottle = fenced.controls.throttle ?? 0;
  }

  /**
   * THE PARKED CARS THE CAR CAN HIT, once a frame (#126). The pool refills on its own rAF, by
   * distance from the camera, so its drawn set is read here and handed to CarBlockers only when it
   * changed; between refills, a ghost — a car that arrived on top of ours — turns solid once our
   * body has left it.
   */
  {
    // BOTH bodies the boxes can hit: the car is stepped on foot as well ("still in the world,
    // parked, while you walk about"), so a car that pops in on top of the PARKED player's car must
    // be a ghost too, or the resolver throws it sideways and charges it while nobody is in it.
    // The walker is tested at the car's radius, which is conservative for a 0.35 m body.
    const body = carBody();
    if (mode === 'foot') body.push([player.position.x, player.position.z]);
    const ps = furniture.parkedSolids();
    if (ps.serial !== parkedSerial) {
      parkedSerial = ps.serial;
      carBlockers.setBoxes(ps.boxes, body, BODY_RADIUS);
    } else {
      carBlockers.settle(body, BODY_RADIUS);
    }
  }

  // timeScale exists for the headless harness only: it advances sim + streaming
  // several times per rendered frame so a software renderer can still cover a
  // 2.6 km route. Every rate metric is reported against simulated time.
  for (let s = 0; s < timeScale; s++) {
    if (autopilot) autopilot(dt);
    if (mode === 'foot') {
      carCollider.x = vehicle.position.x; carCollider.z = vehicle.position.z;
      // carBlockers, not blockers: a parked car is solid on foot as well (#126).
      player.update(dt, input, chase.yaw, world, footColliders, carBlockers);
    }
    vehicle.stepFixed(dt, world);
    // The damage clock runs on simulated time, like everything else in this loop, so
    // a fire burns at the same rate under ?timeScale as it does at 1.
    damage.update(dt);
    /**
     * AND SO DO THE TWO HOLDS, for exactly the reason stated one line above. `wreckWatch` was
     * called once per RENDERED frame, from the HUD block below: under `?timeScale=40` that made a
     * four-second wreck hold take 160 s of simulated time, and the same would have been true of
     * the bust fade. Found by writing boot-check's bust arm, which advanced 34 s of sim across 17
     * frames and saw 0.85 s of fade.
     *
     * No committed baseline moves with it: `drive-through` is the only tool that raises timeScale
     * and it drives with `setBodyCollision(false)`, so nothing wrecks during it.
     *
     * The lines they return are stored rather than returned up, because the band is composed once
     * per rendered frame and these now run `timeScale` times inside it.
     */
    bustHoldLine = bustWatch(dt);
    wreckHoldLine = wreckWatch(dt);
    /**
     * AND THE GARAGE, which is the third hold in this file and was written into the HUD BLOCK —
     * the identical defect to the two above, by the author of the comment above, in the commit
     * that added it. Under `?timeScale=40` a four-second repair would have taken 160 s of
     * simulated time, and `tools/boot-check.mjs` reads the dwell against the sim clock for
     * exactly that reason. `tools/playtest.mjs` had it in the right place, which is why no
     * offline gate disagreed with the page: the harness was correct and the page was not.
     *
     * ON FOOT IT IS NOT OFFERED, because what gets repaired is the car and the car is elsewhere.
     */
    garageState = mode === 'car'
      ? garage.update(dt, { x: vehicle.position.x, z: vehicle.position.z,
        speed: vehicle.speed, wantedStars: wanted.stars, health: damage.health })
      : garage.update(dt, { x: Infinity, z: Infinity, speed: 0, wantedStars: 0, health: 1 });
    if (garageState.repaired) {
      damage.repair();
      garageStats.repairs++;
    }
    // IMPACTS BECOME CRIMES HERE, and this is the first thing in the project that has
    // ever called reportCrime. src/damage.js classifies the contact — it knows the
    // delta-v and what was hit — and src/wanted.js owns the refractory that stops a
    // bumper grinding along a wall from being a five-star felony, which is the same
    // defect damage.js guards against on the health side with its own.
    if (vehicle.pendingImpact) {
      const hit = vehicle.pendingImpact;
      vehicle.pendingImpact = null;              // consumed once, never twice
      hudHitPending = Math.max(hudHitPending, hit.severity);
      if (hit.crime) {
        const r = wanted.reportCrime(hit.crime, { at: { x: vehicle.position.x, z: vehicle.position.z },
          scale: hit.crimeScale });
        if (r.applied) damageCrimes++; else damageIgnored++;
      }

    }
    world.update(mode === 'foot' ? player.position : vehicle.position);
    if (traffic) traffic.update(dt, vehicle.position, mode === 'car' ? vehicle.velocity : null,
      _dynFwd.set(0, 0, 1).applyQuaternion(vehicle.quaternion));
    // Peds follow whatever the camera is actually near, not the parked car:
    // on foot the crowd has to be around the player or the pavement is empty
    // exactly where it is most visible.
    if (peds) peds.update(dt, mode === 'foot' ? player.position : vehicle.position);
    // AFTER both have moved, so the positions tested are the ones on screen. Testing
    // before they move measures last frame's crowd against this frame's car, which at
    // 60 km/h is 28 cm of error and, worse, is a different error every frame.
    dynamicImpacts();
    // The police decide, then the cars move. bindPursuit pushes this frame's plan
    // through the shim above; movement stays entirely with src/pursuit.js, driven
    // at the plan's target - the player while they are being seen, the last known
    // position once they are not, which is what puts the search state on the
    // street instead of only in the report.
    //
    // At zero stars this is arithmetic on numbers the module already owns: no
    // event, no unit, no allocation, and `pursuit` is still null.
    const wpos = mode === 'foot' ? player.position : vehicle.position;
    _wantedPlayer.x = wpos.x; _wantedPlayer.z = wpos.z;
    /**
     * IS A UNIT HOLDING YOU. src/wanted.js owns the four-second clock and the consequence and
     * must not own this geometry, for the same reason it does not own `seen`: it would have to
     * learn what a road is. src/pursuit.js decides `held` per unit; this line checks the held
     * unit against the PLAYER rather than against the pursuit target, which are the same point
     * while contact is held and up to a give-up radius apart during a search — a unit parked on
     * the last known position is not holding anybody.
     *
     * THE RADIUS IS `reachRadius` AND IT USED TO BE `holdRadius`, WHICH IS WHY WIDENING THE
     * MODULE'S OWN BOUND DID NOTHING ON ITS OWN. This line is a SECOND COPY of the bound, in
     * the host, and `tools/playtest.mjs` carries a third — so a player 14.15 m off a road had
     * `u.held` true on 98.5% of samples and still could not be arrested in 200 s, because 14.15
     * failed `<= 8.75` here. Measured in that state: held 98.5%, longest hold 197.0 s, busts 0.
     * That is the recurring shape in this repo — patching one site and leaving its siblings —
     * and it is why the number is now read off the module as a property instead of being
     * re-derived or re-chosen in each host.
     *
     * `holdRadius` is still the right bound for where the CAR stops and it is still what
     * src/pursuit.js clamps with. What this line asks is whether an ARREST can be made, which
     * is a question about the officer: `RUN_SPEED * BUST_HOLD_S`, 28 m.
     *
     * On foot the position is the player's, so stepping out of the car is not an escape from
     * this: a unit that has pulled up holds a standing player exactly as it holds a stopped car.
     * What it does NOT do is chase on foot, and `player.js`'s walk speed of 3.2 m/s is over the
     * 1.0 m/s stop threshold, so a player who keeps walking is never busted. That is a real gap
     * with a number on it rather than a solved problem.
     */
    _wantedPlayer.held = false;
    _wantedPlayer.teleported = teleportedThisFrame;
    teleportedThisFrame = false;
    // What the player is ASKING for, so the bust line can say "reverse" to somebody already
    // holding the throttle open against a wall. See `_watchBust` in src/wanted.js.
    _wantedPlayer.throttle = mode === 'car' ? lastThrottle : 0;
    _wantedPlayer.holdSeconds = undefined;
    if (pursuit && !pursuitManual && pursuit.mesh.visible) {
      /**
       * THE NEAREST HOLDING UNIT, AND NO RADIUS TEST OF ITS OWN. `u.held` is already the module's
       * answer to "this officer can get out and walk to you" — `u.stopped` plus a clear foot path
       * — and `src/pursuit.js`'s `bestApproach` now lets a unit stop at the NETWORK's closest
       * approach rather than only inside `reachRadius`. A second radius here would re-impose the
       * bound the module just stopped applying, which is the "the bound existed in three places"
       * defect `pursuitReach` exists to end; that function stays because the hook and `boot-check`
       * read it, and because it is still the distance at which the clock stops lengthening.
       *
       * NEAREST rather than FIRST, because the clock is the WALK: `arrestSeconds(d)` is
       * `max(BUST_HOLD_S, d / RUN_SPEED)` and the officer with the shortest walk is the one who
       * arrives. The old loop broke on the first unit inside a radius, where any of them would do.
       */
      let heldD = Infinity;
      for (const u of pursuitBridge.getUnitPositions()) {
        if (!u.held) continue;
        const d = Math.hypot(u.x - wpos.x, u.z - wpos.z);
        if (d < heldD) heldD = d;
      }
      if (Number.isFinite(heldD)) {
        _wantedPlayer.held = true;
        // The module owns the derivation; this hands it the one number it cannot see.
        _wantedPlayer.holdSeconds = arrestSeconds(heldD);
      }
    }
    const plan = wantedBridge.update(dt, _wantedPlayer);
    // A parked fleet is skipped outright. PursuitUnits.update() ends by flagging
    // both instance matrices needsUpdate, so calling it on a hidden fleet with
    // nothing to drive would re-upload two buffers every frame for no cars.
    if (pursuit && pursuit.mesh.visible) {
      pursuit.update(dt, pursuitManual ? vehicle.position : plan.target);
    }
    simTime += dt;
  }
  const focus = mode === 'foot' ? player.position : vehicle.position;
  tod.follow(focus);
  // The sky's per-frame work is in two halves that want opposite ends of this
  // loop, so only one of them is here. This is the fog half: cloud drift and the
  // aerial-perspective params, which have to land before tod.normalisePostExposure()
  // three lines down. The camera half - the ray matrix the dome shader builds
  // every view ray from - is below, after chase.update().
  sky.updateFrame();
  weather.update(dt, camera);
  weather.applyToPost(post);
  weather.applyToSky(sky);
  // Runs last: the sky and weather both write fog terms as physical radiance, and
  // only after both have written can it be checked against the camera stop.
  tod.normalisePostExposure();

  // --- character
  fsm.update(dt, {
    speed: Math.hypot(player.velocity.x, player.velocity.z),
    grounded: player.grounded,
    verticalVelocity: player.velocity.y,
    inVehicle: mode === 'car',
    running: input.down('ShiftLeft') || input.down('ShiftRight'),
    sprinting: input.down('ShiftLeft') || input.down('ShiftRight'),
    wishLength: Math.hypot(input.moveAxis().x, input.moveAxis().y),
    turnRate: 0,
  });
  character.root.visible = mode === 'foot' || fsm.locked;
  if (mode === 'foot') {
    character.root.position.copy(player.position);
    character.root.rotation.y = player.yaw;
    character.applyPose(fsm.pose());
  } else if (fsm.locked) {
    character.root.position.copy(vehicle.position);
    character.applySeated();
  }

  const q = vehicle.quaternion;
  const carYaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y ** 2 + q.x ** 2));
  if (mode === 'foot') chase.update(dt, player.position, world);
  else chase.update(dt, vehicle.position, world, carYaw + Math.PI, vehicle.forwardSpeed > 3 ? 1.6 : 0);

  // The camera half of the sky, for the same reason as the pool below and then
  // one more. chase.update() has just written this frame's camera transform, and
  // the dome is a fullscreen triangle whose every ray comes from uRayMatrix, so
  // running this before chase.update drew the whole sky for the previous frame's
  // heading: measured at the full 30 deg of a 30 deg jump, held for one rendered
  // frame, and at exactly one frame of turn under a steady yaw
  // (tools/lamp-viewlag.mjs). The player sees it as the sky sliding against the
  // buildings whenever the camera moves.
  //
  // Moving the call is only half of it - Sky.updateView() also has to refresh
  // camera.matrixWorld, which nothing else does until post.render() below. Its
  // comment has that argument.
  sky.updateView(camera);

  // AFTER chase.update, and with the camera itself rather than its position.
  //
  // The pool has ten slots for 1,228 emitters and used to choose by horizontal
  // distance alone, which spent six of them on lamps behind the corridor camera
  // at night - lighting nothing the player could see, while the lamps down the
  // street the player WAS looking at glowed with no pool of light under them
  // (their fixture geometry is emissive and drawn whatever the pool does). The
  // camera is what makes that judgement possible, so it is what gets handed over.
  //
  // Order matters twice. chase.update() is what writes this frame's camera
  // transform, so calling before it ranked against last frame's view - a lag the
  // player sees as the lit set trailing the turn. And post.render() is still
  // ahead of us, so the selection made here is the one that renders.
  //
  // #142: the street lamps' PHOTOCELL, which TimeOfDay.apply() reads off the hour's own sun and sky —
  // not `lampsOn`, which at dusk says the cars' lamps are on while the light on the street is x100 a
  // photocontrol's turn-on (1,623.9 lux against 16.1). This line used to re-light the pool every frame
  // whatever apply() decided.
  lightPool.update(camera.position, tod.streetLampsOn ? 1 : 0, camera);

  carMesh.group.position.copy(vehicle.position);
  carMesh.group.quaternion.copy(vehicle.quaternion);
  carMesh.updateWheels(vehicle);
  // Headlamps and tail lamps track the lamp schedule, divided by the camera stop
  // so a lens reads as blown out at dusk AND at night rather than at neither.
  //
  // `lampsOn`, NOT the street lamps' photocell (#142): UN R48's automatic dipped beams are ON under
  // 1,000 lux and the driver's choice to 7,000, on the same horizontal light a photocell reads, and
  // dusk's 1,624 lux is inside that band where a photocell's 16 lux is far below it. So at dusk the
  // cars are lit and the street lamps are not, which is what the two standards say about one light.
  carMesh.setLights(tod.preset.lampsOn, post.params.exposure);
  if (traffic) traffic.setLights(tod.preset.lampsOn, post.params.exposure);
  // After every pool has written this frame's matrices: the parked pool re-seeds round the camera,
  // the fleet moves, the player's group was placed above. With the cars' switch, not tod.streetLampsOn:
  // at dusk the street lamps are off and the floor pan still blocks the sky (src/carcontact.js).
  carContact.setLit(tod.preset.lampsOn);
  if (carContact.mesh.visible) placeCarContact();
  if (pursuit && pursuit.mesh.visible) pursuit.setLights(tod.preset.lampsOn, post.params.exposure);

  // Audio, only once the player has actually pressed something. Until then this
  // is a single null check per frame and there is no graph to drive.
  if (audio) {
    pushAudioEnvironment();
    // Sirens read positions out of the instance matrices, so a hidden fleet would
    // sound like eight cars parked at the world origin.
    const livePursuit = pursuit && pursuit.mesh.visible ? pursuit : null;
    audio.update(dt, {
      vehicle: mode === 'car' ? vehicle : null,
      pursuit: livePursuit,
      listenerPos: focus,
    });
    // updatePursuit is what moves a siren voice, and it only runs while there IS
    // a fleet - so the moment the last unit is released the voices would hold
    // their final wail forever. Measured: three voices still sounding after the
    // level was cleared. Silence them once, on the edge.
    if (livePursuit) audioSirens = true;
    else if (audioSirens) { audio.sirensOff(); audioSirens = false; }
  }

  post.render();
  if (metrics.recording) sample(dt);
  metrics.frames++;

  const w = world.report();
  const near = mode === 'foot' && player.position.distanceTo(vehicle.position) <= ENTER_RANGE;

  // The mission tick. After `focus` is known and before the HUD is fed, so an
  // objective that changes this frame is drawn this frame rather than one late.
  focusX = focus.x; focusZ = focus.z;
  const missionHud = mission.mission ? (mission.update(dt, missionSnapshot()), mission.hud()) : null;
  /**
   * THE OFFER. Nothing is running -> the board is live: drive into a marker and the mission
   * starts, and within the notice radius the band names it and counts the distance down.
   *
   * `missionHud` is null both before a mission and after one, which is why the offer is tested
   * on it rather than on `mission.mission`: a finished mission must put its own marker back on
   * the board (if it failed) and be offerable again immediately.
   */
  /**
   * THE WRECK CLOCK RUNS IN BOTH MODES. Gated on `mode === 'car'` it did not: a player who got
   * out of a burning car froze the hold at wherever it had reached, so the replacement never
   * arrived and the wreck was permanent again — the same dead end this round removed, reachable
   * by pressing F. The car is wrecked whether or not anybody is sitting in it. The band only
   * shows the countdown in the car, because on foot it is not the thing in front of you.
   */
  const wreckState = wreckHoldLine;
  const wreckLine = mode === 'car' ? wreckState : null;
  // One composer, shared with tools/playtest.mjs, so the two hosts cannot drift. See composeFence.
  const fenceLine = composeFence(fenceState);
  board.refresh(focus.x, focus.z);
  /**
   * The nearest job on the board, at any distance, for the HUD to point at while nothing is
   * running. Straight-line nearest; `routeToMarker` then draws the streets to it.
   */
  let idleTarget = null;
  if (!missionHud) {
    let best = Infinity;
    for (const k of board.markers()) {
      const d = Math.hypot(k.x - focus.x, k.z - focus.z);
      if (d < best) { best = d; idleTarget = k; }
    }
  }
  let offerLine = null;
  /**
   * ONE READ A FRAME for the three things that need it — the pickup, the offer cue's `stopped`
   * and (above) the abort. HOISTING THE DECLARATION AND MISSING A USE is what broke the page:
   * the local used to be declared inside the block below and read in two places, and moving it
   * into `focusSpeedNow()` left `stopped: focusSpeed < board.stopMs` pointing at nothing.
   * `ReferenceError: focusSpeed is not defined`, three times, and no offline gate could see it —
   * `check-syntax` parses the file and a free variable parses fine. Commit fab3e2d is the same
   * story and `boot-check` is the gate that exists because of it; it caught this on line 4 of its
   * first run. **When you hoist a local into a function, grep the identifier, not the
   * declaration.**
   */
  const focusSpeed = focusSpeedNow();
  if (!missionHud && !wreckLine) {
    /**
     * THE SPEED THE PICKUP IS GATED ON is the planar speed of whatever the player is moving as:
     * the car's own when driving, the person's when on foot. `_snapshot()` in tools/playtest.mjs
     * computes the same quantity the same way, and `missionSnapshot()` here already does — this
     * reads it off the same two sources rather than a third.
     */
    const hot = board.pickupAt(focus.x, focus.z, focusSpeed);
    if (hot) {
      board.starts++;
      missionUnhonoured.clear();
      missionLog.length = 0;
      mission.start(hot.mission);
      missionEnd = null; missionEndFor = 0;
    } else {
      // The NOTICE radius contains the pickup, so one query covers both of composeOffer's
      // branches; `inPickup` is what splits them, and it is the geometry alone.
      const seen = board.offerAt(focus.x, focus.z, 'notice');
      offerLine = composeOffer(seen, {
        inPickup: !!seen && seen.distance <= board.radiusOf(seen.mission),
        stopped: focusSpeed < board.stopMs,
      });
      lastOfferLine = offerLine;
    }
  }
  /**
   * AND `lastOfferLine` IS CLEARED WHEN THE OFFER PASS DID NOT RUN, which is #112.
   *
   * It was only ever ASSIGNED inside the branch above, so while a mission ran it held whatever
   * the last offer-less frame had composed. Round 11 measured the consequence: with `shakedown`
   * running and the car **0.34 m** from `marlin-street`'s pickup, `missionBoard().offerLine`
   * still read `SHAKEDOWN / stop to start` — a job 332 m away and not the one the player was
   * standing in. Not player-visible, because the band is `mission` then; entirely visible to any
   * probe quoting it, which is what this field exists for.
   *
   * `null` is the honest value: the pass did not run, so there is no composed offer. A STALE
   * one is worse than none for the same reason `MissionRunner`'s surviving `mission` reference
   * is — a field that outlives the thing it names reads as current.
   */
  if (missionHud || wreckLine) lastOfferLine = null;
  /**
   * THE MISSION-END LINE'S CLOCK RUNS WHILE IT IS ON SCREEN, NOT WHILE IT IS HIDDEN.
   *
   * It ticked down from the moment the mission ended, and `src/hud.js`'s BAND_ORDER puts `wreck`
   * above `ended` — so a mission lost BY being wrecked spent `WRECK_HOLD_S` of its
   * `MISSION_END_S` behind the wreck line. Measured, a hard crash during `marlin-street`:
   *
   *     THE CAR IS WRECKED / a replacement in 4..0 s     4.0 s
   *     MISSION ABORTED / Marlin Street — the car is wrecked — ...   1.9 s, t=4.4 to 6.2
   *
   * A playtester reported it as never read. That is an overstatement — 1.9 s is not zero — and
   * the number behind it is right: two thirds of the hold went to a line above it, and 1.9 s is
   * not long enough for a two-clause sentence naming the mission, the reason and the
   * consequence.
   *
   * Moved below `composeBand` and conditioned on who won, so the six seconds are six seconds the
   * player can read. It is the general property rather than a special case for the wreck: any
   * tenant above `ended` — a bust, the fence, the law — used to eat the same clock, and the
   * scene line could eat all of it.
   */
  void 0;
  updateOfferMarkers(!!missionHud);
  /**
   * The band's three tenants, in priority order: a running mission, then the "you finished it"
   * line for six seconds, then a job on offer. They never fight over the line because only one
   * of the three conditions can hold at a time — a mission that has just ended cannot also be
   * running, and an offer is only read when nothing is.
   */
  /**
   * The band's five tenants, in one priority order that now lives in src/hud.js's `composeBand`
   * rather than here — so tools/playtest.mjs's `look()` can compose the same thing and a
   * playtester is shown what a player is shown. It was four-fifths missing from the harness.
   */
  /**
   * THE LAW TENANT. `composeWanted` and `composeLaw` are in src/wanted.js for the reason
   * `composeBand` is in src/hud.js: presentation assembled inside this file is presentation the
   * node harness cannot reproduce, and when `composeBand` lived here four of its five tenants were
   * missing from `look()` — so the harness was harder to play than the game.
   */
  const wantedHud = wanted.hudState();
  const wantedLine = composeWanted(wantedHud);
  const lawLine = composeLaw(wantedHud);
  const bustLine = bustHoldLine;
  /**
   * THE WEDGED-CAR LINE. `composeStuck` is in src/vehicle.js, which owns the three facts it needs
   * — throttle, planar speed and whether a body sample was corrected this step — for the same
   * reason `composeLaw` is in src/wanted.js: presentation assembled in this file is presentation
   * no offline gate can reach, and this file is imported by nothing offline.
   */
  const stuckLine = mode === 'car' ? composeStuck(vehicle) : null;
  /**
   * THE GARAGE'S LINE. The dwell and the repair happen in the sim loop above, once per simulated
   * step; composing the words is a per-rendered-frame job like every other tenant's, so only the
   * composer is here and it reads the state the loop stored.
   */
  /**
   * ONE `abortOffer` CALL A FRAME, read by the cue above and by `missionReport` below. A second
   * call would be a second answer the moment anything about it became stateful, and this file's
   * standing defect is two copies of one rule.
   */
  const abortNow = abortOffer(mission, { speed: focusSpeedNow() }, { stopMs: SCENE_STOP_MS });
  lastAbortOffer = abortNow;
  /**
   * AND THE FLATTERING FALLBACK IS COUNTED. `abortOffer` refuses rather than throwing on a
   * non-finite speed, because a per-frame throw in the HUD path would end the session on one bad
   * physics frame — see its header for the claim I made about that being free and the
   * measurement that refuted it. The refusal is the flattering direction (the player keeps a job
   * they asked to drop), so a counter is what makes it visible: `stats.bustNoWalk`'s shape, where
   * a non-zero reading WAS the whole diagnosis.
   */
  if (abortNow && abortNow.badSpeed) missionStats.declineBadSpeed++;
  const garageLine = mode === 'car' && garageState
    ? composeGarage(garageState, { health: damage.health, wantedStars: wanted.stars,
      speed: vehicle.speed })
    : null;
  const band = composeBand({ busted: bustLine, wreck: wreckLine, fence: fenceLine, law: lawLine,
    stuck: stuckLine, garage: garageLine, mission: missionHud, ended: missionEnd,
    offer: offerLine });
  const bandObjective = band.objective, bandSubtitle = band.subtitle;
  lastBandFrom = band.from;
  // See the note above `composeBand`'s inputs: the end-of-mission hold is spent only on frames
  // where the line is the one being shown.
  if (missionEndFor > 0 && band.from === 'ended') {
    missionEndFor -= dt;
    if (missionEndFor <= 0) missionEnd = null;
  }
  // Once, before the HUD feed: `waypoint`, `markers` and `route` all read it, and a marker set
  // built inside the object literal would have been one frame behind the waypoint beside it.
  const onFoot = mode === 'foot';
  if (onFoot) { _carWaypoint.x = vehicle.position.x; _carWaypoint.z = vehicle.position.z; }
  const hudBlips = updateHudMarkers(onFoot);
  const hudWaypoint = missionHud && missionHud.waypoint ? missionHud.waypoint
    : onFoot ? _carWaypoint
      : (idleTarget ? { x: idleTarget.x, z: idleTarget.z } : null);
  if (hud2 && hudEnabled) {
    const q = vehicle.quaternion;
    const heading = mode === 'foot'
      ? player.yaw
      : Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y ** 2 + q.x ** 2));
    hud2.update({
      dt,
      inVehicle: mode === 'car',
      vehicle: mode === 'car' ? vehicle : null,
      px: focus.x, pz: focus.z, heading,
      district: district.meta.city,
      /**
       * TWO TENANTS IN ONE SLOT NOW, and the precedence is a decision. #106's abort cue is the
       * second thing ever to use this panel.
       *
       * THE ENTER-VEHICLE PROMPT WINS, because on `shakedown`'s first stage getting into the car
       * IS the objective — "GET IN THE CAR", which a blind playtester measured holding 720 of 720
       * frames — so a cue offering to hand the job back instead would be arguing with the mission
       * it belongs to. `near` is `mode === 'foot' && ...`, so in the car the two are disjoint by
       * construction and this ternary only decides the on-foot case.
       *
       * The abort cue reads off the same `abortOffer` call the key press is gated on, so the
       * prompt cannot advertise a key that does nothing.
       */
      prompt: near ? 'PRESS F TO ENTER VEHICLE' : (abortNow?.prompt ?? null),
      // src/hud.js already draws the five stars, already animates the escalation
      // flash and already exposes setWanted(); the meter was simply never fed.
      // It flashes while the level is DRAINING - contact lost, a star about to
      // go - which is the genre's own tell that you are nearly clear.
      //
      // HUD._set() ignores a value that has not changed, so at zero stars this
      // is one comparison and no redraw: the status canvas stays exactly as
      // clean as it was before the meter had a source.
      wanted: wantedLine.stars,
      /**
       * THE FLASH MEANS THEY HAVE A FIX ON YOU, and it used to mean both that and the opposite.
       *
       * This field was `wanted.state === STATES.SEARCH` under a comment arguing the flash should
       * mean the level is DRAINING — "the genre's own tell that you are nearly clear". But
       * src/hud.js ALSO flashes for its `escalateSeconds` after any star increase, so "they have
       * just spotted me" and "I have shaken them" were one animation, which is the single
       * distinction a chase is made of. A playtester escaped four stars over 96 s and reported the
       * star COUNT as the only field of the HUD that ever differed.
       *
       * Restated rather than moved: the old comment wanted a reading and a boolean could not be
       * one. `evade` is that reading — 0 at the moment contact is lost, 1 the instant before a star
       * goes — drawn as the top star draining out, which says how nearly clear and not merely
       * that you are. With it drawn the flash is free to mean contact, which is what an alarm is
       * for. See composeWanted.
       */
      wantedFlash: wantedLine.flash,
      evade: wantedLine.evade,
      wantedNote: wantedLine.note,
      // src/hud.js has carried objective, subtitle, markers and waypoint since it was
      // written and nothing ever fed them. MissionRunner.hud() returns exactly those
      // names, so this is the whole of the presentation wiring.
      //
      // The mission's objective takes the band only while one is running; the enter-
      // vehicle prompt keeps it otherwise, so the two never fight over one line.
      objective: bandObjective,
      subtitle: bandSubtitle,
      /**
       * AND WITH NO MISSION RUNNING THE WAYPOINT POINTS AT THE NEAREST JOB, because otherwise
       * there is nothing on screen pointing at the only content left.
       *
       * A playtester finished the tutorial at the marina and could not find the second mission by
       * exploring: 145 hops, 1,522 s of game time, 4,121 m driven, closest approach 339 m, and the
       * offer line never lit. The coverage arithmetic is why — of 44.11 km of road, 71 m (0.16%)
       * starts a job, 548 m (1.24%) announces one, and 2,232 m (5.06%) shows a blip. The marina is
       * also the most isolated point on the map: 9 road vertices within 30 m, then a 111 m gap.
       *
       * The HUD has drawn a waypoint and a routed line since it was written and the mission layer
       * was its only source. A job on the board is a destination in exactly the same sense, so it
       * gets the same treatment, and `routeToMarker` draws the streets to it.
       */
      /**
       * AND ON FOOT, WITH NO WAYPOINT OF ITS OWN, THE STAGE'S WAYPOINT IS THE CAR. `shakedown`'s
       * `a` and `marlin-street`'s `toCar`/`backToCar` all say "GET IN THE CAR" with `waypoint`
       * null and no blips, and a playtester spent 130 s in one of them getting further away, from
       * 1.7 m to 71.2 m, with a blank map and the mission still running. When the objective is the
       * car, the car is the destination, so it takes the waypoint and `routeToMarker` draws the
       * streets to it.
       */
      waypoint: hudWaypoint,
      // The jobs on offer, as minimap blips. src/hud.js has drawn `markers` since it was written
      // and nothing had ever posted one.
      markers: hudBlips,
      /**
       * src/hud.js has drawn a health bar, a damage vignette and a low-health pulse since it was
       * written, against a `health` that was hard-coded to 1 and a `damage` that nothing ever
       * raised. Both now have a source.
       *
       * THE BAR IS THE CAR'S CONDITION IN BOTH MODES. It read 1 on foot, so stepping out of a
       * smoking 15% car made it jump to full — a playtester reported exactly that. The player has
       * no health of their own to show (see the on-foot consequence gap, still open), and of the
       * two available readings "the car you are walking back to is nearly dead" is true and "you
       * are fine" is not. `missionSnapshot`'s `health` keeps its 1 on foot deliberately and for a
       * different reason: a `healthBelow` trigger must not fire at a player who is not driving.
       *
       * `damage` stays car-only, because that veil means "you are being hit right now".
       */
      health: damage.health,
      damage: mode === 'car' ? damage.smoke : 0,
      // The route line, on the streets rather than as the crow flies. See routeToMarker().
      route: routeToMarker(hudWaypoint),
    });
    // One flash per applied impact, scaled by how much of the car it cost. hud.js
    // decays it at `damageDecay` per second, so this is a hit and not a state.
    if (hudHitPending > 0) { hud2.flashDamage(Math.min(1, 0.25 + hudHitPending * 2)); hudHitPending = 0; }
  }
  hud.textContent =
    `${district.meta.city}  ·  ${PRESETS[tod.presetName].label}  ·  ` +
    (mode === 'car' ? `${(vehicle.speed * 3.6).toFixed(0)} km/h  [F] exit`
      : `ON FOOT ${fsm.state}${near ? '   [F] ENTER VEHICLE' : ''}`) + `\n` +
    `chunks ${w.chunksLoaded} (near ${w.lodNear} / far ${w.lodFar})  draw ${post.stats.totalCalls}  ` +
    `tris ${(post.stats.sceneTriangles / 1000).toFixed(1)}k  post ${post.stats.passes}\n` +
    `loads ${w.loads}  unloads ${w.unloads}  worst slice ${w.worstSliceMs.toFixed(1)}ms  queued ${w.queued}` +
    (traffic ? `  ·  traffic ${traffic.report().alive}` : '') +
    (peds ? `  ·  peds ${peds.aliveCount}` : '') +
    (pursuit ? `  ·  PURSUIT ${pursuit.report().active}` : '');

  input.endFrame();
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  post.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();
requestAnimationFrame(animate);

// ------------------------------------------------------------------ test hooks

// THE PARKED POOL IS THREE GEOMETRIES NOW, AND A LEVER THAT EDITS ONE IS WORSE
// THAN A LEVER THAT EDITS NONE.
//
// setTrafficRimScale and its siblings rewrite VERTEX COLOURS in place. They were
// written when the pool was one InstancedMesh over one geometry and were called
// as `fn(furniture.parked.mesh.geometry, k)`. With body shells that reaches
// shell 0 alone, so a sweep would repaint a third of the kerb and report a
// number taken over all of it - a confound inside the very A/B that exists to
// isolate. This applies the lever to every shell and returns the SUM of the
// vertices touched, so a caller that expects 100 rim vertices a car and gets a
// THE MOVING FLEET IS THREE GEOMETRIES TOO. Same argument as
// forEachParkedGeometry: these levers rewrite vertex colours in place, and a
// call through traffic.mesh.geometry reaches shell 0 alone - a sweep that
// repaints a third of the fleet and reports over all of it.
function forEachTrafficGeometry(fn) {
  if (!traffic) return null;
  const geos = traffic.geometries ?? [traffic.mesh.geometry];
  // THE LEVERS RETURN A NUMBER, NOT AN OBJECT, and the first cut of this assumed
  // the opposite. setTrafficTyreScale and its siblings `return idx.length`, so
  // `{...each[0]}` spread a number - which is `{}` - and `r.verticesTouched` was
  // undefined, summing to 0. The arm proof duly printed
  // {"shells":3,"verticesTouched":0,"perShell":[null,null,null]} for every one of
  // them: a key that looks like a measurement, reports nothing, and would have
  // hashed three genuinely different tyre arms to the same value in
  // proveArmsDiffer. Handle both shapes rather than assume either.
  const val = (r) => (typeof r === 'number' ? r
    : (r && typeof r.verticesTouched === 'number' ? r.verticesTouched : null));
  const each = geos.map((g) => fn(g));
  const per = each.map(val);
  const total = per.reduce((t, v) => t + (v ?? 0), 0);
  const head = (each[0] && typeof each[0] === 'object') ? each[0] : {};
  return { ...head, shells: geos.length, verticesTouched: total, perShell: per };
}

// third of that finds out.
function forEachParkedGeometry(fn) {
  const p = furniture && furniture.parked;
  if (!p) return null;
  const geos = p.geometries ?? [p.mesh.geometry];
  // THE LEVERS RETURN A NUMBER, NOT AN OBJECT, and the first cut of this assumed
  // the opposite. setTrafficTyreScale and its siblings `return idx.length`, so
  // `{...each[0]}` spread a number - which is `{}` - and `r.verticesTouched` was
  // undefined, summing to 0. The arm proof duly printed
  // {"shells":3,"verticesTouched":0,"perShell":[null,null,null]} for every one of
  // them: a key that looks like a measurement, reports nothing, and would have
  // hashed three genuinely different tyre arms to the same value in
  // proveArmsDiffer. Handle both shapes rather than assume either.
  const val = (r) => (typeof r === 'number' ? r
    : (r && typeof r.verticesTouched === 'number' ? r.verticesTouched : null));
  const each = geos.map((g) => fn(g));
  const per = each.map(val);
  const total = per.reduce((t, v) => t + (v ?? 0), 0);
  const head = (each[0] && typeof each[0] === 'object') ? each[0] : {};
  return { ...head, shells: geos.length, verticesTouched: total, perShell: per };
}

// Freezing has to PUSH the drift as well as pin it, or the uniform keeps whatever
// the last frame wrote until the next refresh and the first frame after the freeze
// is still on the old sky.
function __districtSkyFreeze(atSeconds) {
  // The MODULE-level `sky`, not tod.sky. main.js declares `let ... sky ...` at the
  // top and hands it to the day/night controller with tod.setSky(sky, weather); the
  // controller does not re-expose it under that name, so `tod.sky` is undefined and
  // this whole hook would have returned null while looking like it worked.
  if (!sky) return null;
  const st = sky.freezeCloudDrift(atSeconds);
  sky._dirty = true;
  sky.refresh({ force: true, environment: false, sync: true });
  return { ...st, ...sky.cloudDriftState() };
}

window.__district = {
  district, world, vehicle, traffic: () => traffic, tod, post, renderer, scene, camera, chase, metrics,
  loadReport: () => loadReport,
  furniture, lightPool, car: carMesh, carContact,
  carContactReport: () => carContact.report(),
  get frames() { return metrics.frames; },
  setTraffic,
  setPursuit,
  pedestrians: () => peds,
  setPedestrians,
  pedestrianReport: () => (peds ? peds.report() : null),
  pedestrianPositions: () => (peds ? peds.positions() : []),
  player, character, fsm, input,
  // Headless harnesses drive the game through these rather than synthesising key
  // events, which pointer-lock and focus rules make unreliable in a headless page.
  press: (code) => { input.keys.add(code); input.pressed.add(code); },
  release: (code) => input.keys.delete(code),
  get mode() { return mode; },
  toggleVehicle,
  setMode(m) { if (m !== mode) toggleVehicle(); },
  pursuitReport: () => (pursuit ? pursuit.report() : null),

  // ----------------------------------------------------------------- missions
  //
  // Named so a harness can start, drive and audit a mission without synthesising key
  // events, the same argument press()/release() make above.
  missions: () => Object.keys(MISSIONS),
  startMission(id) {
    const m = MISSIONS[id];
    if (!m) throw new Error(`no such mission "${id}"; have ${Object.keys(MISSIONS).join(', ')}`);
    missionUnhonoured.clear();
    missionLog.length = 0;
    return mission.start(m);
  },
  abortMission: (reason) => mission.abort(reason ?? 'aborted'),
  missionHud: () => mission.hud(),
  /** The board: which jobs are on offer, where, and what the player is standing in. */
  missionBoard: () => ({ ...board.report(),
    offerHere: board.offerAt(focusX, focusZ),
    noticeHere: board.offerAt(focusX, focusZ, 'notice'),
    // The offer tenant's own composed line, which the band's subtitle is not whenever a status
    // tenant has yielded to it. See `lastOfferLine`.
    offerLine: lastOfferLine,
    markers: board.markers() }),
  /**
   * #106. `offer` is the composer's own output and `stats` is what the host did with it, which
   * are two statements: a cue that reads READY while no press ever lands is a broken wire, and
   * a `declined` that climbs with no cue ever shown is the other half.
   */
  abortReport: () => ({ key: ABORT_KEY, offer: lastAbortOffer, ...missionStats }),
  /**
   * The audit. `constantFields` is the part worth reading: a numeric field that never
   * moved is a trigger that could not fire. It listed `health` for the whole of the
   * round that authored these missions, because nothing produced damage; it should not
   * list it any more. `intentsNotHonoured` is the same honesty on the other side - an
   * intent this host cannot execute is listed rather than dropped.
   */
  missionReport: () => ({
    ...mission.report(),
    title: mission.mission ? mission.mission.title : null,
    log: missionLog.slice(),
    intentsNotHonoured: [...missionUnhonoured].sort(),
    snapshot: missionSnapshot(),
  }),

  // ------------------------------------------------------------------ damage
  //
  // The whole collision and damage layer, for a harness and for a reviewer driving the
  // page by hand. `crash()` is the one that matters: it is how you see a crash without
  // needing to steer into a building in a headless browser at under one frame a second.
  damage, blockers,
  // The car's own collision world: `blockers` plus the drawn parked cars (#126). See CarBlockers.
  carBlockers,
  damageReport: () => ({
    ...damage.report(),
    contacts: vehicle.contacts,
    lastContact: vehicle.lastContact,
    crimesReported: damageCrimes,
    crimesIgnored: damageIgnored,
    /** src/audio.js has no crash voice; this counts the ones it would have played. */
    impactSounds: { wanted: audioImpactsWanted, played: audioImpactsPlayed,
      silent: audioImpactsSilent },
    // Kept under its old name so an older artifact still reads: it counted impacts that
    // WOULD have sounded, and that is now `wanted`.
    impactSoundsWanted: audioImpactsWanted,
    index: blockers.report(),
    /**
     * Moving-body contacts, and what each one did. `pedKnockdowns`/`pedFatal` and `carShunts`
     * are reactions that actually happened; `policeHitFrames` is the one kind that still has no
     * reaction, because src/pursuit.js has no per-unit state to shunt.
     */
    dynamic: { ...dynStats },
    crowd: peds ? { knockdowns: peds.stats.knockdowns, fatal: peds.stats.knockdownsFatal,
      recoveries: peds.stats.recoveries, worstSpeed: peds.stats.worstKnockdownSpeed } : null,
    fleet: traffic ? { shuntFrames: traffic.stats.shuntFrames,
      shuntCars: traffic.stats.shuntCars, recoveries: traffic.stats.shuntRecoveries,
      stoppedFrames: traffic.stats.shuntStoppedFrames, worstDv: traffic.stats.worstShuntDv } : null,
  }),
  repairCar: () => { damage.repair(); vehicle.contacts = 0; vehicle.pendingImpact = null; return damage.report(); },
  /** Being caught: the clock's own counters live in wanted.stats. See bustWatch(). */
  bustReport: () => ({ ...bustStats, fadeFor: +bustedFor.toFixed(2),
    armed: wanted.stats.bustHolds, fired: wanted.stats.busts,
    bustIn: wanted.hudState().bustIn }),
  /** The replacement car, and the wreck ledger. See wreckWatch(). */
  respawnCar: () => respawnCar(),
  wreckReport: () => ({ ...wreckStats, wreckedNow: damage.wrecked,
    holdS: WRECK_HOLD_S, heldFor: +wreckFor.toFixed(2) }),
  /** The fence: where the world ends and how far outside it the car is. */
  worldReport2: () => ({ box: worldBox, outside: outsideWorld }),
  /**
   * Turn body collision off, or back on.
   *
   * WHY THIS EXISTS, because a switch that disables a feature needs a better reason than
   * convenience. tools/drive-through.mjs — the budget gate — drives the district on an
   * autopilot that steers in a STRAIGHT LINE at route waypoints 75 to 512 m apart, and
   * 829 m of that 2,528 m course is inside a building: 32.8% of it. That was harmless
   * until this round. With walls solid the gate's car is wrecked 10.6 s in and the drive's
   * own stuck-nudge teleports it round the rest of the route, so the gate would be
   * sampling triangles over a completely different set of resident chunks than every
   * committed baseline it is compared against — and the triangle p95 is already a standing
   * unresolved WARN. Changing what a gate measures while trying to explain its reading is
   * how a round loses four hours.
   *
   * So the gate turns collision off and SAYS SO in its output. src/roadpath.js is the
   * actual fix — a course on the road graph, 0 of 851 points blocked even for the car body
   * — and it is not the gate's default yet because making it so needs a fresh baseline.
   */
  setBodyCollision(on) {
    vehicle.blockers = on ? carBlockers : null;
    return !!vehicle.blockers;
  },
  bodyCollision: () => !!vehicle.blockers,
  /**
   * Charge a synthetic impact, bypassing the geometry. Used to exercise the fail paths
   * and the HUD without driving: a headless page renders under one frame a second, so
   * crashing a car into a building on purpose costs minutes.
   *
   *   __district.crash(50)              50 km/h square-on into the front
   *   __district.crash(30, 'left')      30 km/h into the near side
   */
  crash(speedKmh = 40, where = 'front') {
    const dirs = { front: [0, 1], rear: [0, -1], left: [-1, 0], right: [1, 0],
      frontLeft: [-0.95, 2.15], frontRight: [0.95, 2.15] };
    const d = dirs[where] ?? dirs.front;
    const rec = damage.impact({ dv: (speedKmh / 3.6) * 1.15, kind: IMPACT.wall,
      dirX: d[0], dirZ: d[1], speed: speedKmh / 3.6 });
    if (rec.applied) vehicle.pendingImpact = rec;
    return rec;
  },
  /**
   * Knock down the nearest pedestrian, or shunt the nearest traffic car, at a given impact
   * speed. For the same reason __district.crash() exists: a headless page renders under one
   * frame a second, so hitting a specific pedestrian on purpose by driving costs minutes.
   */
  knockNearestPed(speedKmh = 40, { kill = null } = {}) {
    if (!peds) return null;
    let best = null, bestD = Infinity;
    for (const p of peds.positions()) {
      if (p.down) continue;
      const d = Math.hypot(p.x - focusX, p.z - focusZ);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (!best) return null;
    const fwd = _dynFwd.set(0, 0, 1).applyQuaternion(vehicle.quaternion);
    // `kill` is exposed because the outcome is now a draw against the published fatality curve:
    // a probe that needs a body to stay down cannot get one by picking a speed.
    // `force`, for the same reason `kill` is here: a probe that needs a casualty at an exact
    // speed cannot be refused because that speed is under the free threshold.
    const r = peds.hit(best.i, { speed: speedKmh / 3.6, dirX: fwd.x, dirZ: fwd.z, kill, force: true });
    // The direction is returned because a probe cannot check which way a body went over
    // without it, and which way it goes over is the whole kinematics of the thing.
    return r ? { ...r, distance: +bestD.toFixed(2), dirX: fwd.x, dirZ: fwd.z } : null;
  },
  shuntNearestCar(dv = 8) {
    if (!traffic || !traffic._lastPositions) return null;
    let best = null, bestD = Infinity;
    for (const c of traffic._lastPositions) {
      const d = Math.hypot(c.x - focusX, c.z - focusZ);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (!best) return null;
    const fwd = _dynFwd.set(0, 0, 1).applyQuaternion(vehicle.quaternion);
    const r = traffic.hit(best.id, { dv, dirX: fwd.x, dirZ: fwd.z });
    return r ? { ...r, distance: +bestD.toFixed(2) } : null;
  },

  /** Is a circle of radius r at (x,z) clear of every building wall? */
  clearAt: (x, z, r = 0.95) => !blockers.resolveCircle(x, z, r),

  // -------------------------------------------------------------------- roads
  // The road graph and a route on it, so a harness can ask for a driveable course rather
  // than steering at a waypoint in a straight line — which, on this district, spends 32.8%
  // of its length inside a building.
  roads, followPath,
  routeTo: (x, z, opts) => roads.path(focusX, focusZ, x, z, { spacing: 8, offset: 0, ...opts }),
  routeLine: () => routeLine,
  tourRoute: (opts) => roads.tour(district.meta.route.slice(1), { spacing: 4, offset: 3, ...opts }),

  // ---------------------------------------------------------- wanted / police
  // The decision layer itself, so a tool can subscribe to its events, and the
  // crime vocabulary, so a tool does not have to hard-code the ids.
  wanted, CRIMES,
  /** Report a crime. This is the ONLY way the level ever rises by itself. */
  reportCrime: (id, opts) => wanted.reportCrime(id, opts),
  /** Mission scripting and harnesses: set the level with no crime behind it. */
  setWanted: (n) => wanted.setStars(n),
  clearWanted: (reason) => wanted.clear(reason ?? 'cleared'),
  /**
   * WHO OWNS THE OBJECTIVE BAND THIS FRAME, AND WHAT IS LEFT OF THE END-OF-MISSION HOLD.
   *
   * Exposed because that hold is spent only on frames where `ended` wins — see the note by the
   * decrement — and that is a host rule nothing offline imports. The alternative was a browser
   * arm that wrecks the car and counts six seconds of band, which at 0.05 s of sim per rendered
   * frame is 120 frames on a page that draws under one a second. Reading the clock is the same
   * assertion for a tenth of the wall time.
   */
  /**
   * `endedLine` IS THE `ended` TENANT'S OWN OUTPUT, published for the reason `offerLine` is: a
   * gate asserting what the end of a mission SAYS cannot read the screen, because `busted` and
   * `wreck` both outrank `ended` in BAND_ORDER and an earlier arm's four-second hold takes the
   * band off it. #106's arm read "BUSTED / released in 4 s" after a successful abort with 0 stars
   * and heat 0.000 — a correct screen for a page carrying somebody else's hold, and nothing at
   * all about the thing the arm had just done. CLAUDE.md: a band assertion is a statement about
   * PRECEDENCE as well as about text, so an arm that cannot own the top of the band has to read
   * the tenant.
   */
  bandReport: () => ({ from: lastBandFrom, endFor: +missionEndFor.toFixed(3),
    endedLine: missionEnd }),
  /**
   * THE GARAGE, for `tools/boot-check.mjs`: the module is gated offline in damage-test and this
   * is the one wire — the zone being fed the car, `repaired` being acted on, and the line
   * reaching the band. `at` is published so the gate does not hardcode a position the search
   * that chose it could move.
   */
  garageReport: () => ({ at: { x: garage.x, z: garage.z }, radius: garage.radius,
    holdS: garage.holdS, stopMs: garage.stopMs, ...garage.report(), ...garage.stats,
    hostRepairs: garageStats.repairs }),
  // The one expression the frame loop's `held` test uses. See `pursuitReach`.
  pursuitReach,
  /**
   * HOW FAR A POINT IS FROM THE NEAREST ROAD, which is the floor on how close any pursuit unit
   * can get to it — `src/pursuit.js`'s `bestApproach` computes the same quantity over its own
   * edge list. Exposed for `boot-check`, whose arrest-walk arm has to FIND somewhere genuinely
   * remote: its first version picked a point 84 m from the spawn that was 3.0 m from a road, got
   * arrested by the ordinary 28 m reach, and proved nothing about the walk. The router's own
   * projection, so the gate and the game agree about where the roads are.
   */
  roadDistance: (x, z) => {
    const n = roads.nearestOn(x, z);
    return n ? n.dist : null;
  },
  /** The nearest road POINT and its distance, so a gate can test the officer's walk to it. */
  nearestRoad: (x, z) => {
    const n = roads.nearestOn(x, z);
    return n ? { dist: n.dist, x: n.x, z: n.z } : null;
  },
  /**
   * EVERY PURSUIT UNIT'S POSITION AND WHETHER IT IS HOLDING — the exact list the frame loop's
   * `held` test iterates, so a gate reading it cannot be looking at a different set from the one
   * the arrest is decided on. `boot-check`'s arrest-walk arm needs the HOLDING unit's distance to
   * explain the clock it measures, and without this it could only report that the two disagreed.
   */
  pursuitPositions: () => pursuitBridge.getUnitPositions()
    .map((u) => ({ id: u.id, x: u.x, z: u.z, held: u.held })),
  wantedReport: () => ({
    ...wanted.report(),
    fleet: pursuit ? pursuit.report() : null,
    fleetVisible: !!(pursuit && pursuit.mesh.visible),
    manualPursuit: pursuitManual,
    boundIds: [...pursuitBridge.ids],
    // Honest about the seam: PursuitUnits drives every car at one shared target
    // and picks its own spawn distance, so these two parts of the plan reach it
    // and are dropped. Nothing else in the plan is.
    notHonoured: ['setUnitGoal', 'setSpawnBand',
      // A pursuit layer with no `holdRadius` cannot say it has stopped on the player, so the bust
      // clock can never arm. Listed so that reads as a gap rather than as a quiet nothing.
      ...(pursuit && pursuit.holdRadius > 0 ? [] : ['held']),
      // AND THE SAME HONESTY ABOUT THE OFF-ROAD HALF. An arrest beyond `holdRadius` needs an
      // officer's walk to be refusable, which needs `wirePursuit` to have run. Without it the
      // reach is 28 m straight through walls — so the gap is DECLARED rather than being a
      // quietly more generous arrest. `tools/boot-check.mjs` asserts this list stays empty of
      // both entries, because `wirePursuit` is a host wire and no offline gate loads this file.
      ...(pursuit && pursuit.clearAt ? [] : ['heldOffRoad'])],
  }),

  // ------------------------------------------------------------------- audio
  // A getter, like traffic() and pedestrians(), because it is null until the
  // player's first gesture - or until a tool asks for it explicitly.
  audio: () => audio,
  /** Build the graph without a gesture. It stays SUSPENDED; resume() needs one. */
  initAudio: (opts) => { const a = initAudio(opts); return a.report(); },
  /** Build if needed and resume. Only a real gesture makes this reach 'running'. */
  resumeAudio: async () => { initAudio(); return audio.available ? audio.resume() : false; },
  audioReport: () => (audio ? audio.report() : null),
  setTimeOfDay: (n) => { const r = tod.apply(n); setSignageTime(n); return r; },
  signageStats: () => signageStats,
  // Issue #45's A/B and its level sweep, in one session rather than one build
  // per candidate. 0 on both is the before arm with the geometry left in place,
  // and the two are separate so each term can be isolated on its own.
  setSpillScale: (k) => { setSpillScale(k); return spillScaleOf(); },
  // The car lamp spill's own A/B, and the same argument as the line above: 0 is
  // the arm round 3 replaces, 1 is the arm it ships, and BOTH ARMS COME OFF ONE
  // PAGE LOAD. Two builds on two trees is how this project has twice compared a
  // build against itself. Returns what was actually reached so a harness can
  // assert the arm it thinks it is photographing rather than trusting its own
  // call - tools/car-spill.mjs does assert it.
  // Traffic/parked ALLOY brightness, as one scalar over both fleets. 1 is the
  // build this lever was added to. See setTrafficRimScale for the measurement
  // that made it necessary: the rim has been tuned twice against a ratio whose
  // denominator is sunlit road. ?rim=K applies it at boot so a capture harness
  // that must not be modified (tools/hero-shots.mjs is a gate) can still sweep
  // it - the same mechanism as ?kerbs=0 and ?nospill=1.
  setCarRim: (k) => {
    const n = { traffic: 0, parked: 0 };
    n.traffic = forEachTrafficGeometry((g) => setTrafficRimScale(g, k));
    n.parked = forEachParkedGeometry((g) => setTrafficRimScale(g, k));
    return { scale: k, verticesTouched: n };
  },
  // The round-5 tyre lever, same mechanism and same argument as setCarRim: the
  // wheel has been tuned four times and the denominator of the one metric still
  // outside its band has never had a knob. verticesTouched is returned because a
  // lever that reaches nothing is how a round concludes "this does not work".
  setCarTyre: (k) => {
    const n = { traffic: 0, parked: 0 };
    n.traffic = forEachTrafficGeometry((g) => setTrafficTyreScale(g, k));
    n.parked = forEachParkedGeometry((g) => setTrafficTyreScale(g, k));
    return { scale: k, verticesTouched: n };
  },
  // The round-5 FRONT reflector level, independent of the rear one. 0 is
  // round 4 exactly - a zero headlight texel in the retro palette - so a sweep
  // that includes 0 carries its own before-arm off the same page load.
  // The hub-centre lever. One vertex a wheel, four a car; verticesTouched is
  // the assertion that it found them, since a lever that reaches nothing looks
  // exactly like a lever that does nothing.
  setCarHub: (k) => {
    const n = { traffic: 0, parked: 0 };
    n.traffic = forEachTrafficGeometry((g) => setTrafficHubScale(g, k));
    n.parked = forEachParkedGeometry((g) => setTrafficHubScale(g, k));
    return { scale: k, verticesTouched: n };
  },
  // The headlamp's ALBEDO, the third front-lens term.
  setCarLampAlbedo: (k) => {
    const n = { traffic: 0, parked: 0 };
    n.traffic = forEachTrafficGeometry((g) => setTrafficLampAlbedo(g, k));
    n.parked = forEachParkedGeometry((g) => setTrafficLampAlbedo(g, k));
    return { scale: k, verticesTouched: n };
  },
  // THE GLAZING'S ALBEDO, which is the axis the metalness knob could not separate.
  // Both pools, every shell. verticesTouched is the assertion that it found the
  // glass: a lever that reaches nothing is how a round concludes a term does not
  // matter, and this one was mis-concluded once already in the other direction.
  setCarGlassAlbedo: (k) => {
    const n = { traffic: 0, parked: 0 };
    n.traffic = forEachTrafficGeometry((g) => setGlassAlbedo(g, k));
    n.parked = forEachParkedGeometry((g) => setGlassAlbedo(g, k));
    return { scale: k, verticesTouched: n };
  },
  // HOW MUCH HARDER THE GLASS ANSWERS THE ENVIRONMENT than the paint beside it.
  // One uniform, shared by every car material, gated per slot by the pack
  // texture's alpha - so it reaches the glazing and nothing else. 0 is the build.
  //
  // This is the lever the albedo sweep proved was needed: no albedo setting moved
  // the pane's modulation off 1.14, which is the number that says whether anything
  // is REFLECTED in the window. A level knob cannot add content; a stronger
  // environment term can.
  // FREEZE THE CLOUD DECK, for any harness that shoots more than one arm.
  //
  // sky.js advected the cloud deck off performance.now() with a comment saying "a
  // capture taken 20 s later than another is still the same sky" - true arithmetic,
  // and the harness is not 20 s. Headless capture is minutes per frame, and all
  // three blind reviewers in the closing car round independently reported the sky as
  // a large fraction of the pair (36.9% of the noon difference energy, 79.9% of the
  // night, 56.5% of the off-car noon energy) with none of them able to tell from the
  // PNGs whether it was a second shipped term or a moving cloud field.
  //
  // It is the clouds, and a scrambled capture order proved it: mean sky |d| correlates
  // r = 0.9674 with how far apart two arms were CAPTURED and r = 0.0295 with how far
  // apart their gain values were.
  freezeClouds: (atSeconds = null) => __districtSkyFreeze(atSeconds),
  unfreezeClouds: () => (sky ? sky.unfreezeCloudDrift() : null),
  cloudDrift: () => (sky ? sky.cloudDriftState() : null),
  setCarGlassEnv: (k) => setGlassEnv(k),
  carGlassEnv: () => glassEnv(),
  // THE CABIN BEHIND THE CAR GLASS (src/carbody.js CABIN): three uniforms on every car material, so
  // an A/B or a level sweep is one page load. `setCarCabin(0)` is the build before it, bit for bit.
  setCarCabin: (k, opts) => setCabinGain(k, opts),
  carCabin: () => cabinGain(),
  // #36, THE ROOM BEHIND THE FACADE GLASS (src/materials.js applyGlassRoom): three shared uniforms on
  // every facade material, so an A/B or a sweep is one page load. `setFacadeGlass({ room: 0,
  // mirror: 1 })` is the build before it, bit for bit; the call returns what the uniforms hold.
  setFacadeGlass: (opts) => setGlassRoom(opts),
  // #144: a back-lit leaf's transmitted lamp light, as tau / rho per species (0 is the build before, 'on' the
  // derived k, 'demo' round 1's leaf). Read back off the material, so an arm that did not land cannot report
  // that it did.
  setLeafTransmit: (k) => { furniture.setLeafTransmit(k); return furniture.leafTransmit(); },
  leafTransmit: () => furniture.leafTransmit(),
  facadeGlass: () => glassRoomState(),
  // THE NUMBER PLATE'S FACE (src/carbody.js PLATE): one uniform on every car material. 0 is the blank
  // plate the face replaced, on the plate's new 12 x 6 in geometry — the shape is not switchable.
  setCarPlate: (k) => setPlateText(k),
  carPlate: () => plateText(),
  // THE LAMPS' FACES BY DAY (src/carbody.js LAMP_U): one uniform on every car material, 0 the flat lamp.
  setCarLamps: (k) => setLampDetail(k),
  carLamps: () => lampDetail(),
  /**
   * THE TWO HALVES OF #1, AS SWEEPABLE ARMS off one page load.
   *
   * `setCarPaintTint(0)` is bit-exactly the build before the paint-slot tint, because the mix
   * weight is the uniform; `setCarTone(true)` repaints both fleets under the flat lightness band
   * they drew from before the tone table, from the draws each car's colour was built from, and
   * consumes nothing from the seeded stream. So an A/B of either half holds camera, geometry,
   * streaming, traffic, crowd and the cloud deck fixed — which is what `hero-shots` exists for and
   * what two page loads cannot give.
   *
   * BOTH FLEETS, in one call, deliberately: these two modules have had the same defect three
   * times because one got a fix and its sibling did not.
   */
  setCarPaintTint: (k) => setPaintTintOnly(k),
  carPaintTint: () => paintTintOnly(),
  setCarTone: (legacy) => ({
    traffic: traffic ? traffic.recolour(!!legacy) : null,
    parked: furniture ? furniture.recolourParked(!!legacy) : null,
  }),
  setCarFrontLens: (k) => {
    const st = setFrontLensScale(k);
    // The texture is shared by the pool's material; the emissive SCALAR has not
    // moved, so nothing else has to be pushed. Read the pool's own level back
    // anyway, so the arm is asserted against the app rather than against the call.
    return { ...st, parkedEmissive: furniture && furniture.parked
      ? +furniture.parked.material.emissive.r.toFixed(2) : null };
  },
  carFrontLens: () => ({ scale: frontLensScale(), linearLuma: +frontLensLuma().toFixed(5) }),
  // The headlamp's SURFACE, independent of the emissive floor above: one is a
  // mirror that tracks the sky and the other a level that does not.
  setCarLensFinish: (r, m) => setLensFinish(r, m),
  carLensFinish: () => lensFinish(),
  // The round-4 lens/reflector arm at RUNTIME, so a harness can shoot both arms
  // from one page load with the fleet frozen where it stands. Returns what was
  // actually reached, so a tool asserts the arm it photographed rather than
  // trusting its own call - tools/car-spill.mjs makes the same point.
  setCarLens: (k) => {
    const st = setCarLensArm(k);
    // The parked pool caches its emissive against the camera stop, so the level
    // has to be pushed rather than waited for: its rAF only re-applies when the
    // EXPOSURE changes, and switching arms does not change the exposure.
    if (furniture && furniture._applyEmissive) furniture._applyEmissive();
    return { ...st, parkedEmissive: furniture && furniture.parked
      ? +furniture.parked.material.emissive.r.toFixed(2) : null };
  },
  carLens: () => carLensArm(),
  // THE LENS PROFILE, separately from the level. Two different ways to stop a
  // parked reflector reading as a lamp, and they are not the same change: the
  // level scales the whole lens, and the profile moves light OUT OF THE CORE and
  // into the rim without changing how much of it there is. A round that only has
  // the level has to trade the chromatic step against the saturated core; with
  // the profile it can hold the step and drop the peak. `on` false is arm 0's
  // identically-flat lens, kept so a sweep can bracket both ends.
  setCarLensProfile: (edge, pow, gain) => {
    const st = setLensProfile(true, edge, pow, gain);
    if (furniture && furniture._applyEmissive) furniture._applyEmissive();
    return st;
  },
  carLensProfile: () => lensProfile(),
  // The GLAZING's finish, separately from the headlamp's. Four bytes on the
  // shared 16x1 pack texture, so a sweep is a write and a needsUpdate - no
  // rebuild, no second port, no second tree, and every arm off one page load.
  setCarGlass: (rough, metal) => setGlassFinish(rough, metal),
  carGlass: () => glassFinish(),
  setCarSpill: (k) => {
    const player = carMesh.setSpillScale ? carMesh.setSpillScale(k) : null;
    const fleet = traffic && traffic.setSpillScale ? traffic.setSpillScale(k) : null;
    return { player, fleet,
      playerVisible: !!(carMesh.glowMesh && carMesh.glowMesh.visible),
      fleetVisible: !!(traffic && traffic.glow && traffic.glow.visible),
      fleetSlots: traffic ? traffic.glow.count : 0 };
  },
  setSoffitScale: (k) => { setSoffitScale(k); return spillScaleOf(); },
  spillScale: () => spillScaleOf(),
  // Isolation switch for the harnesses: the HUD is per-frame canvas work and a GC
  // pause it provokes lands inside whatever is running, including world.update().
  setHudEnabled: (on) => { if (hud2) { hud2.state.visible = on; hudEnabled = on; } },
  // So a tool can read what the wanted meter was actually fed, rather than
  // trusting that the call site passes it.
  hud: () => hud2,
  audit: () => tod.audit(),
  placeAt,
  renderStats: () => ({ calls: post.stats.totalCalls, sceneCalls: post.stats.drawCalls,
    postPasses: post.stats.passes, triangles: post.stats.sceneTriangles }),
  worldReport: () => world.report(),
  trafficReport: () => (traffic ? traffic.report() : null),
  // WHERE THE MOVING CARS ARE, so an audit can say how many of them are in the
  // picture rather than how many are alive. hero-shots has been asking for this
  // hook since the fleet round and getting `undefined`, so its trafficInFrustum
  // column has read null in every artifact - and "30 cars" was quoted as though
  // it were 30 cars in frame. It was 30 alive across the whole district; the
  // frame held none inside the 110 m glow radius.
  //
  // traffic.js already retains the array (this._lastPositions, written at the end
  // of every update), so this costs nothing and invents nothing: it is the same
  // objects the overlap test and the glow ranking read, in world space.
  trafficPositions: () => (traffic && traffic._lastPositions ? traffic._lastPositions : []),
  // WHICH SHELL SET THE POOLS ACTUALLY BUILT WITH. Returned so a capture asserts
  // the arm it photographed rather than trusting its own query string - the same
  // argument setCarLens's note makes, and the reason ?shells= is checkable at all.
  carShells: () => ({ shells: shellNames().length, names: shellNames().slice() }),
  startRecording() { metrics.recording = true; metrics.samples.length = 0; world.resetPeakStats(); },
  stopRecording() { metrics.recording = false; return metrics.samples; },
  setAutopilot(fn) { autopilot = fn; },
  setTimeScale(n) { timeScale = Math.max(1, n | 0); },
  get simTime() { return simTime; },
  sky, weather,
  setWeather: (name, opts) => weather.set(name, opts),
  setWeatherRaw: (w) => tod.setWeather(w),
  // Measurement hook, not gameplay. The sun's azimuth lives in TWO places that
  // must never disagree: daynight.js drives the DirectionalLight (and therefore
  // every cast shadow) and sky.js draws the disc, the gradient and the PMREM that
  // lights the walls. Moving one alone produces a frame whose shadows point away
  // from its own sunset. Harnesses sweep this to find out where the light has to
  // stand for occlusion to be visible at all.
  setSunAzimuth(name, rad) {
    PRESETS[name].azimuth = rad;
    SKY_PRESETS[name].sunAzimuth = name === 'night' ? rad + Math.PI : rad;
    if (name === 'night') SKY_PRESETS[name].moonAzimuth = rad;
    tod.apply(name);
    tod.follow(camera.position);
    return { azimuth: rad, skyAzimuth: SKY_PRESETS[name].sunAzimuth };
  },
  // Also a measurement hook. Note the two files deliberately DISAGREE about dusk's
  // elevation - daynight.js says 0.055 rad, sky.js says 0, and sky.js explains why
  // at length. This sets them equal, which is what a probe comparing elevations
  // wants: one variable, not two. It is not how a preset should be authored.
  setSunElevation(name, rad) {
    PRESETS[name].elevation = rad;
    SKY_PRESETS[name].sunElevation = name === 'night' ? -rad : rad;
    if (name === 'night') SKY_PRESETS[name].moonElevation = rad;
    tod.apply(name);
    tod.follow(camera.position);
    return { elevation: rad };
  },
  postParams: () => post.params,
  // Anti-aliasing A/B. Returns the state actually reached - samples read back
  // off the render target and the renderer's own context attribute - so a
  // harness can assert the arm it thinks it is measuring.
  setAA: (mode) => post.setAA(mode),
  aaState: () => post.aaState(),
  // #150: the multisampled scene resolved for the display ('display') or as three's blit ('linear', the
  // shipped build). Returns aaState(), so an arm asserts what it reached; msResolve() reads it back, with the
  // material census of the last frame (src/msresolve.js MsResolveMaterials).
  setMsResolve: (mode) => post.setMsResolve(mode),
  msResolve: () => ({ ...post.aaState(), census: post._msMaterials.census }),
  freeCam(pos, target, fov) {
    autopilot = () => {};
    camera.position.set(...pos);
    if (fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.lookAt(...target);
    chase.update = () => {};
  },
};
hud.textContent = 'ready';
loading.hide();
console.log('load report', JSON.stringify(loadReport));
