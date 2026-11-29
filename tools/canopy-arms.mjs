// #144's district probe: the terms behind a street lamp's dark canopy ring, isolated one at a time, on ONE page
// load per framing. Not a gate (it has no verdict): it is the instrument behind docs/BACKLOG.md #144's isolation
// table, kept so that table can be re-run. tools/canopy-lamp.mjs is the gate for the term itself.
//
//   node tools/canopy-arms.mjs                      corridor and fivepoints at night, every arm, into $G144_OUT
//   G144_SHOTS=corridor G144_ARMS_CORRIDOR=base,leafOn,base2 node tools/canopy-arms.mjs
//
// Per pixel: a geometry ID pass against the district's own depth (zone, world position relative to the
// subject globe, shading normal), the scene target BEFORE the AO (linear), the AO factor, and the displayed
// PNG. Per arm: medians in the reviewer's screen annuli (3-20 px and 40-90 px about the PROJECTED globe) and in
// 3D distance bins from the lamp's emitter, split by in-front/behind and by the sign of N.L.
//
// Round 2 (#144's two corridor globes): `G144_REV='corridor=973,297;1103,298'` puts several subjects in one framing,
// each its own mask and arms off the same page load; 'othersOff' is every pool light but the subject lamp's; and
// subject() reports the whole pool (which lamp holds each slot, at what distance) and checks that emitter i IS
// lamp head i by position, which the slot test below assumes.
//
// Arms: base, lampOff (the subject lamp's light), poolOff (every pool light), aoOff, fixtureOff (heads and
// arms hidden), globeNoDepth, normalsToLamp (leaf normals within 6 m turned to the emitter), translucent (a
// hand-written k injection, G144_TAU), split (a second light at the inner globe, taking the farthest slot),
// centroid (the one light at the globes' flux centroid), forceSlot (a slot for a lamp that holds none), and
// leafOn / splitLeafOn / forceSlotLeafOn (the same with src/streetfurniture.js's own switch 'on'); base2 is a
// control and must equal base. What its readings were checked against, 2026-11-28: base2 equal to base on all
// 11,677 sampled pixels; leafOn against the hand-written k 0.9 to the third decimal; and the base arm's frame
// byte-identical to hero-shots' leaf0 frame at the corridor (at fivepoints, 0 pixels apart by more than 4/255).
import { chromium } from 'playwright';
import fs from 'node:fs';
import { launchOptions } from './browser.mjs';
import { ensureServer } from './serve.mjs';
import { HERO_FRAMINGS, FRAME_SETTLE, settleFrames, placeHeroCam } from './hero-cams.mjs';
import { readPNG } from './png.mjs';

const SCR = process.env.G144_OUT ?? 'docs/canopy-arms';
fs.mkdirSync(SCR, { recursive: true });
const PORT = Number(process.env.G144_PORT ?? 8302);
const SHOTS = (process.env.G144_SHOTS ?? 'corridor,fivepoints').split(',');
const TODS = (process.env.G144_TODS ?? 'night').split(',');
const ARMS = (process.env.G144_ARMS ?? 'base,lampOff,poolOff,aoOff,fixtureOff,globeNoDepth,normalsToLamp,translucent,split,centroid,base2').split(',');
const SETTLE = Number(process.env.G144_SETTLE ?? FRAME_SETTLE);
const SHOOT = (process.env.G144_SHOOT ?? 'base,base2,translucent,split,centroid').split(',');
const REV = { corridor: [[665, 398]], fivepoints: [[745, 453]] };
for (const part of (process.env.G144_REV ?? '').split('|').filter(Boolean)) {
  const [shot, pts] = part.split('=');
  REV[shot] = pts.split(';').map((p) => p.split(',').map(Number));
}
const TAU_RHO = Number(process.env.G144_TAU ?? 0.9);

await ensureServer(PORT);
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
const t0 = Date.now();
await page.goto(`http://127.0.0.1:${PORT}/district/?traffic=0`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__district && window.__district.frames > 5, null, { timeout: 900000 });
await page.addStyleTag({ content: '#attr{display:none!important} #hud,.pv-hud{display:none!important}' });
await page.evaluate(() => __district.freezeClouds && __district.freezeClouds(20));
await page.evaluate(() => __district.setPedestrians(0));
await settleFrames(page, SETTLE, 'pedestrians 0');
console.log(`booted in ${((Date.now() - t0) / 1000).toFixed(0)} s`);

// ------------------------------------------------------------------ the in-page instrument
await page.evaluate(async (tauRho) => {
  const THREE = await import('/vendor/three.module.min.js');
  const SF = await import('/src/streetfurniture.js');
  const kit = SF.__kit;
  const D = __district, F = D.furniture, P = D.lightPool, R = D.renderer, scene = D.scene, post = D.post;
  const half = (h) => {
    const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
    if (e === 0) return s * 2 ** -14 * (f / 1024);
    if (e === 31) return f ? NaN : s * Infinity;
    return s * 2 ** (e - 15) * (1 + f / 1024);
  };
  // The pool: a wrapper that zeroes chosen emitters' slots after the real update, every frame.
  if (!P.__g144) {
    const orig = P.update.bind(P);
    P.update = function (...a) {
      orig(...a);
      const off = window.__g144off;
      if (off) for (let s = 0; s < this.size; s++) if (off === 'all' || off.includes(this.assigned[s])) this.lights[s].intensity = 0;
      const keep = window.__g144keep;
      if (keep != null) for (let s = 0; s < this.size; s++) if (this.assigned[s] !== keep) this.lights[s].intensity = 0;
      // SPLIT: half the subject lamp's candela stays at its outer globe and half goes to its inner globe, on
      // the slot of the pool's farthest light (so the shader's light count does not change).
      // FORCE: the subject lamp gets a slot if the ranking gave it none (the slot of the light farthest from it).
      const fo = window.__g144force;
      if (fo && !this.assigned.includes(fo.lamp)) {
        const e = this.emitters[fo.lamp];
        let far = -1, fd = -1;
        for (let s = 0; s < this.size; s++) {
          const l = this.lights[s], d = Math.hypot(l.position.x - e.x, l.position.y - e.y, l.position.z - e.z);
          if (d > fd) { fd = d; far = s; }
        }
        const l = this.lights[far], scale = (window.__district && window.__district.tod.preset.lampsOn) ? 1 : 0;
        l.visible = true; l.position.set(e.x, e.y, e.z); l.color.setHex(e.color); l.distance = e.distance; l.intensity = e.candela * scale;
        window.__g144forceInfo = { slot: far, stolen: this.assigned[far], farDist: +fd.toFixed(1) };
      }
      // CENTROID: the subject lamp's one light moved to the flux centroid of its two globes (weights by area).
      const ce = window.__g144centroid;
      if (ce) {
        const own = this.assigned.indexOf(ce.lamp);
        if (own >= 0) { this.lights[own].position.copy(ce.at); window.__g144centroidInfo = { own, at: [ce.at.x, ce.at.y, ce.at.z] }; }
      }
      const sp = window.__g144split;
      if (sp) {
        const own = this.assigned.indexOf(sp.lamp);
        let far = -1, fd = -1;
        for (let s = 0; s < this.size; s++) {
          if (s === own || this.assigned[s] < 0) continue;
          const l = this.lights[s], d = l.position.distanceTo(sp.at);
          if (d > fd) { fd = d; far = s; }
        }
        if (own >= 0 && far >= 0) {
          const L0 = this.lights[own], L1 = this.lights[far];
          L0.intensity *= 0.5;
          L1.position.copy(sp.at); L1.color.copy(L0.color); L1.distance = L0.distance; L1.intensity = L0.intensity; L1.visible = true;
          window.__g144splitInfo = { own, far, stolen: this.assigned[far], farDist: +fd.toFixed(1) };
        }
      }
    };
    P.__g144 = true;
  }
  const propSet = new Set(F.propMeshes);
  // Leaf vertices for the normals arm, saved once per lamp.
  let savedNormals = null;
  const transl = { on: false };
  // The translucency candidate: back-lit leaves transmit tau/rho of the Lambert term.
  const fol = F.foliageMat;
  const origOBC = fol.onBeforeCompile, origKey = fol.customProgramCacheKey;
  const LINE = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
  const chunk = THREE.ShaderChunk.lights_physical_pars_fragment;
  const nLine = chunk.split(LINE).length - 1;
  const PAL_W = kit.PAL_W, SFOL = kit.S.foliage;
  window.__g144 = {
    THREE,
    lineCount: nLine,
    setTranslucent(on, k = tauRho) {
      transl.on = on;
      if (on) {
        fol.onBeforeCompile = (shader, r) => {
          origOBC(shader, r);
          const seam = '#include <lights_physical_pars_fragment>';
          if (!shader.fragmentShader.includes(seam)) throw new Error('no lights_physical_pars seam');
          const add = `${LINE}\n\tif ( floor( vAlphaMapUv.x * ${PAL_W}.0 ) == ${SFOL}.0 ) reflectedLight.directDiffuse += saturate( - dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor ) * ${k.toFixed(4)};`;
          shader.fragmentShader = shader.fragmentShader.replace(seam, chunk.replace(LINE, add));
        };
        fol.customProgramCacheKey = () => `${origKey()}:g144t:${k}`;
      } else {
        fol.onBeforeCompile = origOBC;
        fol.customProgramCacheKey = origKey;
      }
      fol.needsUpdate = true;
      return { on, k };
    },
    lamps() {
      const m = new THREE.Matrix4(), out = [];
      for (let i = 0; i < F.heads.count; i++) {
        F.heads.getMatrixAt(i, m);
        out.push(SF.LAMP_GLOBES.map((g) => new THREE.Vector3(g.x, g.y, g.z).applyMatrix4(m)));
      }
      return out;
    },
    subject(rev) {
      const cam = D.camera; cam.updateMatrixWorld();
      const W = innerWidth, H = innerHeight;
      let best = null;
      this.lamps().forEach((gs, i) => gs.forEach((g, k) => {
        const v = g.clone().project(cam);
        if (v.z > 1 || v.z < -1) return;
        const sx = (v.x * 0.5 + 0.5) * W, sy = (1 - (v.y * 0.5 + 0.5)) * H;
        const dpx = Math.hypot(sx - rev[0], sy - rev[1]);
        if (!best || dpx < best.dpx) best = { lamp: i, globe: k, sx, sy, dpx, world: [g.x, g.y, g.z], camDist: g.distanceTo(cam.position) };
      }));
      // the emitter is the OUTER globe of the lamp; the subject light position is that
      const outer = this.lamps()[best.lamp][0];
      best.emitter = [outer.x, outer.y, outer.z];
      best.holdsSlot = P.assigned.includes(best.lamp);
      best.slot = P.assigned.indexOf(best.lamp);
      // emitter i is lamp head i: the pool's emitter for this lamp stands at its outer globe
      const em = P.emitters[best.lamp];
      best.emitterOffset = em ? +Math.hypot(em.x - outer.x, em.y - outer.y, em.z - outer.z).toFixed(4) : null;
      best.inner = [this.lamps()[best.lamp][1].x, this.lamps()[best.lamp][1].y, this.lamps()[best.lamp][1].z];
      const cp = cam.position;
      best.pool = P.assigned.map((a, s) => (a < 0 ? { slot: s, lamp: -1 } : { slot: s, lamp: a,
        planar: +Math.hypot(P.emitters[a].x - cp.x, P.emitters[a].z - cp.z).toFixed(1), intensity: P.lights[s].intensity, reach: P.emitters[a].distance }));
      // where this lamp stands in the queue: its planar distance and the nearest lamp the pool passed over for it
      best.planar = em ? +Math.hypot(em.x - cp.x, em.z - cp.z).toFixed(1) : null;
      // pixels per metre at the subject's depth
      const fovY = (cam.fov * Math.PI) / 180;
      best.pxPerM = H / (2 * Math.tan(fovY / 2) * best.camDist);
      return best;
    },
    // ---------------- the geometry mask: zone, position rel. to the subject globe, normal
    mask(sub) {
      const cam = D.camera; cam.updateMatrixWorld();
      const W = post.hdr.width, H = post.hdr.height;
      const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: true,
        minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      const zoneMat = new THREE.ShaderMaterial({
        uniforms: { alphaMap: { value: F.propMat.alphaMap }, alphaTest: { value: kit.ALPHA_TEST }, origin: { value: new THREE.Vector3(...sub.world) }, mode: { value: 0 } },
        vertexShader: `varying vec3 vW; varying vec3 vN; varying vec2 vU;
          void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform sampler2D alphaMap; uniform float alphaTest; uniform vec3 origin; uniform float mode;
          varying vec3 vW; varying vec3 vN; varying vec2 vU;
          void main(){
            float a = texture2D(alphaMap, vU).g;
            if (a < alphaTest) discard;
            float row = vU.y * ${kit.AH}.0 - 0.5;
            float zone = 3.0;
            if (row < ${kit.OAK_STAMPS * kit.STAMP_H}.0 - 0.5 || (row >= ${kit.QUEEN_V0}.0 - 0.5 && row < ${kit.SABAL_V0 + kit.COMB_H}.0 - 0.5)) zone = 1.0;
            else if (row >= ${kit.BARK_V0}.0 - 0.5) zone = 2.0;
            vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
            gl_FragColor = mode < 0.5 ? vec4(vW - origin, zone) : vec4(n, zone);
          }`,
      });
      const saved = [];
      const bg = scene.background, ac = R.autoClear, au = R.shadowMap.autoUpdate;
      scene.background = null; R.autoClear = false; R.shadowMap.autoUpdate = false;
      const out = {};
      for (const mode of [0, 1]) {
        R.setRenderTarget(rt);
        R.setClearColor(0x000000, 0);
        R.clear(true, true, true);
        // pass 1: everything but the props, depth only
        const touched = [];
        scene.traverse((o) => {
          if (propSet.has(o)) { touched.push([o, 'visible', o.visible]); o.visible = false; return; }
          if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { touched.push([m, 'colorWrite', m.colorWrite]); m.colorWrite = false; }
        });
        R.render(scene, cam);
        for (let i = touched.length - 1; i >= 0; i--) touched[i][0][touched[i][1]] = touched[i][2];
        // pass 2: the props alone, through the zone material, against pass 1's depth
        const t2 = [];
        scene.traverse((o) => {
          if (propSet.has(o)) { t2.push([o, 'material', o.material]); o.material = zoneMat; return; }
          if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { t2.push([o, 'visible', o.visible]); o.visible = false; }
        });
        zoneMat.uniforms.mode.value = mode;
        R.render(scene, cam);
        for (let i = t2.length - 1; i >= 0; i--) t2[i][0][t2[i][1]] = t2[i][2];
        const buf = new Uint16Array(W * H * 4);
        R.readRenderTargetPixels(rt, 0, 0, W, H, buf);
        out[mode] = buf;
      }
      R.setRenderTarget(null);
      scene.background = bg; R.autoClear = ac; R.shadowMap.autoUpdate = au;
      rt.dispose(); zoneMat.dispose();
      // decode into top-down arrays
      const n = W * H;
      const zone = new Uint8Array(n), rel = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const src = ((H - 1 - y) * W + x) * 4, dst = y * W + x;
        zone[dst] = Math.round(half(out[0][src + 3]));
        for (let c = 0; c < 3; c++) { rel[dst * 3 + c] = half(out[0][src + c]); nrm[dst * 3 + c] = half(out[1][src + c]); }
      }
      this._mask = { W, H, zone, rel, nrm, sub };
      let counts = [0, 0, 0, 0];
      for (let i = 0; i < n; i++) counts[zone[i]]++;
      return { W, H, counts };
    },
    // ---------------- the readbacks, top-down
    scene() {
      const rt = post.hdr, W = rt.width, H = rt.height, raw = new Uint16Array(W * H * 4);
      R.readRenderTargetPixels(rt, 0, 0, W, H, raw);
      const L = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = ((H - 1 - y) * W + x) * 4;
        L[y * W + x] = 0.2126 * half(raw[i]) + 0.7152 * half(raw[i + 1]) + 0.0722 * half(raw[i + 2]);
      }
      return L;
    },
    ao() {
      const q = post.params, W = post.hdr.width, H = post.hdr.height, A = new Float32Array(W * H).fill(1);
      if (!q.aoEnabled) return A;
      const rt = post.aoBlurRT, w = rt.width, h = rt.height, raw = new Uint8Array(w * h * 4);
      R.readRenderTargetPixels(rt, 0, 0, w, h, raw);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const xx = Math.min(w - 1, Math.floor(x * w / W)), yy = Math.min(h - 1, Math.floor((H - 1 - y) * h / H));
        const a = raw[(yy * w + xx) * 4] / 255;
        const ao = 1 + (a - 1) * q.aoStrength;
        A[y * W + x] = (q.aoFloor ?? 0) + (1 - (q.aoFloor ?? 0)) * ao;
      }
      return A;
    },
    // ---------------- the arms
    setArm(arm, sub) {
      window.__g144off = null;
      window.__g144keep = null;
      window.__g144split = null;
      window.__g144centroid = null;
      window.__g144force = null;
      D.postParams().aoEnabled = true;
      F.heads.visible = true; F.arms.visible = true;
      F.headMat.depthWrite = true;
      this.restoreNormals();
      if (transl.on && arm !== 'translucent' && arm !== 'forceSlotTransl') this.setTranslucent(false);
      if (arm === 'lampOff') window.__g144off = [sub.lamp];
      if (arm === 'poolOff') window.__g144off = 'all';
      if (arm === 'othersOff' || arm === 'othersOffLeafOn') window.__g144keep = sub.lamp;
      if (arm === 'aoOff') D.postParams().aoEnabled = false;
      if (arm === 'fixtureOff') { F.heads.visible = false; F.arms.visible = false; }
      if (arm === 'globeNoDepth') F.headMat.depthWrite = false;
      if (arm === 'normalsToLamp') this.normalsTo(sub.emitter, 6);
      if (arm === 'translucent' && !transl.on) this.setTranslucent(true);
      if (arm === 'split') window.__g144split = { lamp: sub.lamp, at: this.lamps()[sub.lamp][1] };
      if (arm === 'forceSlot' || arm === 'forceSlotTransl') window.__g144force = { lamp: sub.lamp };
      if (arm === 'forceSlotTransl' && !transl.on) this.setTranslucent(true);
      if (arm === 'centroid') {
        const [o, inn] = this.lamps()[sub.lamp];
        const wo = SF.LAMP_GLOBES[0].r ** 2, wi = SF.LAMP_GLOBES[1].r ** 2;
        window.__g144centroid = { lamp: sub.lamp, at: o.clone().multiplyScalar(wo / (wo + wi)).add(inn.clone().multiplyScalar(wi / (wo + wi))) };
      }
      // the MODULE's own switch (src/streetfurniture.js setLeafTransmit), alone and with the lamp's light split to both globes
      const leafArm = arm === 'leafOn' || arm === 'splitLeafOn' || arm === 'forceSlotLeafOn' || arm === 'othersOffLeafOn';
      if (D.setLeafTransmit) D.setLeafTransmit(leafArm ? 'on' : 0);
      if (arm === 'splitLeafOn') window.__g144split = { lamp: sub.lamp, at: this.lamps()[sub.lamp][1] };
      if (arm === 'forceSlotLeafOn') window.__g144force = { lamp: sub.lamp };
      return { arm, off: window.__g144off, ao: D.postParams().aoEnabled, heads: F.heads.visible, depthWrite: F.headMat.depthWrite, transl: transl.on,
        leaf: D.leafTransmit ? D.leafTransmit().value : null };
    },
    normalsTo(p, radius) {
      savedNormals = [];
      let n = 0;
      for (const m of F.propMeshes) {
        const g = m.geometry, pos = g.attributes.position, nr = g.attributes.normal, uv = g.attributes.uv;
        const keep = [];
        for (let v = 0; v < pos.count; v++) {
          const row = uv.getY(v) * kit.AH - 0.5;
          const leaf = row < kit.OAK_STAMPS * kit.STAMP_H || (row >= kit.QUEEN_V0 && row < kit.SABAL_V0 + kit.COMB_H);
          if (!leaf) continue;
          const dx = p[0] - pos.getX(v), dy = p[1] - pos.getY(v), dz = p[2] - pos.getZ(v), d = Math.hypot(dx, dy, dz);
          if (d > radius || d < 1e-6) continue;
          keep.push(v, nr.getX(v), nr.getY(v), nr.getZ(v));
          nr.setXYZ(v, dx / d, dy / d, dz / d); n++;
        }
        if (keep.length) { savedNormals.push([nr, keep]); nr.needsUpdate = true; }
      }
      return n;
    },
    restoreNormals() {
      if (!savedNormals) return;
      for (const [nr, keep] of savedNormals) { for (let i = 0; i < keep.length; i += 4) nr.setXYZ(keep[i], keep[i + 1], keep[i + 2], keep[i + 3]); nr.needsUpdate = true; }
      savedNormals = null;
    },
    // ---------------- the bins, from the mask alone (they do not change between arms)
    bins() {
      const M = this._mask, { W, H, zone, rel, nrm, sub } = M;
      const cx = sub.sx, cy = sub.sy;
      const cp = D.camera.position, e = sub.emitter, gw = sub.world;
      const lampCamDist = Math.hypot(gw[0] - cp.x, gw[1] - cp.y, gw[2] - cp.z);
      const bins = {}, idx = [], info = [];
      const add = (k, j) => { (bins[k] ??= []).push(j); };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (zone[i] !== 1) continue;
        const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        const rx = rel[i * 3], ry = rel[i * 3 + 1], rz = rel[i * 3 + 2];
        const wx = rx + gw[0], wy = ry + gw[1], wz = rz + gw[2];
        const lx = e[0] - wx, ly = e[1] - wy, lz = e[2] - wz, d3 = Math.hypot(lx, ly, lz);
        const ndl = (nrm[i * 3] * lx + nrm[i * 3 + 1] * ly + nrm[i * 3 + 2] * lz) / Math.max(1e-6, d3);
        const front = Math.hypot(wx - cp.x, wy - cp.y, wz - cp.z) < lampCamDist;
        const dg = Math.hypot(rx, ry, rz);
        const keys = [];
        if (r >= 3 && r <= 20) keys.push('px3-20');
        if (r >= 40 && r <= 90) keys.push('px40-90');
        if (dg < 1) keys.push('g<1'); else if (dg < 2) keys.push('g1-2'); else if (dg < 3) keys.push('g2-3'); else if (dg < 5) keys.push('g3-5'); else if (dg < 8) keys.push('g5-8');
        if (d3 < 1) keys.push('d<1'); else if (d3 < 2) keys.push('d1-2'); else if (d3 < 3) keys.push('d2-3'); else if (d3 < 5) keys.push('d3-5'); else if (d3 < 8) keys.push('d5-8');
        if (!keys.length) continue;
        const j = idx.length;
        idx.push(i);
        info.push([x, y, +r.toFixed(1), +dg.toFixed(2), +d3.toFixed(2), +ndl.toFixed(2), front ? 1 : 0]);
        for (const k of keys) {
          add(k, j);
          if (k.startsWith('px') || k === 'g<1' || k === 'g1-2' || k === 'd<1' || k === 'd1-2') {
            add(`${k}|${front ? 'front' : 'behind'}`, j);
            add(`${k}|${ndl > 0 ? 'NL+' : 'NL-'}`, j);
          }
        }
      }
      this._idx = idx;
      return { bins, info };
    },
    values() {
      const L = this.scene(), A = this.ao(), idx = this._idx;
      return { S: idx.map((i) => L[i]), A: idx.map((i) => A[i]) };
    },
  };
}, TAU_RHO);

const results = {};
for (const name of SHOTS) {
  const cfg = HERO_FRAMINGS.find((s) => s.name === name);
  const placed = await placeHeroCam(page, cfg);
  console.log(`${name}: camera at (${placed.x}, ${placed.z})`);
  await settleFrames(page, SETTLE, `camera ${name}`);
  for (const tod of TODS) {
    await page.evaluate((t) => __district.setTimeOfDay(t), tod);
    await settleFrames(page, SETTLE, `tod ${tod}`);
    for (const rev of REV[name]) {
    const sub = await page.evaluate((rv) => __g144.subject(rv), rev);
    console.log(`  subject at (${rev}): ${JSON.stringify(sub)}`);
    const m = await page.evaluate((s) => __g144.mask(s), sub);
    console.log(`  mask: ${JSON.stringify(m)}`);
    const { bins, info } = await page.evaluate(() => __g144.bins());
    console.log(`  bins: ${Object.entries(bins).map(([k, v]) => `${k} ${v.length}`).join(', ')}`);
    const key = REV[name].length > 1 ? `${name}/${tod}/${rev.join(',')}` : `${name}/${tod}`;
    results[key] = { sub, mask: m, info, arms: {} };
    const armsHere = process.env[`G144_ARMS_${name.toUpperCase()}`] ? process.env[`G144_ARMS_${name.toUpperCase()}`].split(',') : ARMS;
    for (const arm of armsHere) {
      const set = await page.evaluate(([a, s]) => __g144.setArm(a === 'base2' ? 'base' : a, s), [arm, sub]);
      const f0 = await page.evaluate(() => __district.frames);
      await page.waitForFunction((f) => __district.frames > f + 3, f0, { timeout: 900000, polling: 200 });
      // The targets first (they belong to the frame just rendered), then the screenshot for the arms that need one.
      const { S, A } = await page.evaluate(() => __g144.values());
      const splitInfo = await page.evaluate(() => window.__g144splitInfo ?? null);
      let disp = info.map(() => NaN);
      if (SHOOT.includes(arm)) {
        const file = `${SCR}/g144-arm-${name}-${tod}-${REV[name].length > 1 ? rev.join('_') + '-' : ''}${arm}.png`;
        await page.screenshot({ path: file, timeout: 1200000 });
        const img = readPNG(file);
        const ch = img.channels, dec = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        disp = info.map(([x, y]) => { const i = (y * img.width + x) * ch; return 0.2126 * dec(img.data[i]) + 0.7152 * dec(img.data[i + 1]) + 0.0722 * dec(img.data[i + 2]); });
      }
      const med = (js, f) => { if (!js || !js.length) return null; const v = js.map(f); if (v.some((x) => !Number.isFinite(x))) return null; v.sort((p, q) => p - q); return v[Math.floor(v.length / 2)]; };
      const st = {};
      for (const [k, js] of Object.entries(bins)) st[k] = { n: js.length, S: med(js, (j) => S[j]), SA: med(js, (j) => S[j] * A[j]), A: med(js, (j) => A[j]), disp: med(js, (j) => disp[j]) };
      results[key].arms[arm] = { set, splitInfo, stats: st, S, A, disp };
      const f = (v) => (v == null ? '   -   ' : v.toExponential(2));
      console.log(`  ${tod} ${arm.padEnd(14)} ${JSON.stringify(set)}${splitInfo && arm === 'split' ? ' split ' + JSON.stringify(splitInfo) : ''}`);
      for (const k of ['px3-20', 'px40-90', 'g<1', 'g1-2', 'g2-3', 'g3-5', 'g5-8', 'd<1', 'd1-2', 'd2-3', 'd3-5', 'd5-8', 'px3-20|front', 'px3-20|behind', 'px3-20|NL+', 'px3-20|NL-', 'g<1|front', 'g<1|behind', 'g<1|NL+', 'g<1|NL-', 'd<1|NL+', 'd<1|NL-', 'd1-2|NL+', 'd1-2|NL-']) {
        const b = st[k];
        if (!b) { console.log(`     ${k.padEnd(14)} n 0`); continue; }
        console.log(`     ${k.padEnd(14)} n ${String(b.n).padStart(6)}  S ${f(b.S)}  S*AO ${f(b.SA)}  AO ${b.A.toFixed(3)}  display-lin ${f(b.disp)}`);
      }
      // Written after every arm: the container has been restarted mid-run twice.
      fs.writeFileSync(`${SCR}/g144-arms-${TODS.join('_')}${process.env.G144_TAG ?? ''}.json`, JSON.stringify(results));
      const near = st['px3-20'], far = st['px40-90'];
      if (near && far) console.log(`     NEAR/FAR (reviewer annuli): display ${near.disp != null ? (near.disp / far.disp).toFixed(3) : '-'}  S*AO ${(near.SA / far.SA).toFixed(3)}  S ${(near.S / far.S).toFixed(3)}  AO ${(near.A / far.A).toFixed(3)}`);
    }
    }
  }
}
fs.writeFileSync(`${SCR}/g144-arms${process.env.G144_TAG ?? ''}.json`, JSON.stringify(results, null, 1));
await browser.close();
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
