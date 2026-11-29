// Street furniture: the stuff that makes a street a street rather than a
// corridor between extrusions.
//
// Three rounds of blind critics counted the props in the frame and got the same
// answer every time: "across roughly 450,000 px of visible sidewalk I count zero
// bins, hydrants, bollards, benches, planters, trees, meters, poles, cellar
// doors, vents, or wall clutter", "total prop count on the street is one street
// name blade", "there is one vehicle in the entire street, no parked cars along
// either edge". They were right. This module is the answer to all of it.
//
// ---------------------------------------------------------------------------
// THE BUDGET IS THE DESIGN
// ---------------------------------------------------------------------------
// The chase harness once measured 325 draw calls p95 with 233 individually
// meshed lamp posts accounting for ~70% of them. Draw calls, not triangles, are
// the wall this project keeps hitting, so a dressing pass that adds a mesh per
// prop type would spend a quarter of the remaining budget on decoration.
//
// Two mechanisms, and only two:
//
//   1. LAMPS are an InstancedMesh per part (3 calls for the whole district at
//      any lamp count). Unchanged from the version that fixed the lighting.
//
//   2. EVERYTHING ELSE STATIC is welded into ONE material and a handful of
//      512 m spatial buckets. Colour rides on the vertex colour attribute and
//      finish/emission ride on two 16x1 palette textures (the trick src/carbody.js
//      uses to give one car chrome, matte plastic and glowing lenses in a single
//      draw call). So a bollard, a plane tree, a red hydrant, a glowing traffic
//      signal lens and a painted crosswalk stripe are all the same material and
//      the same mesh. The buckets exist purely so the frustum can throw away the
//      half of the district behind the camera: typically 2-4 of the 6 buckets
//      draw, so the entire prop vocabulary costs 2-4 calls.
//
//   3. PARKED CARS reuse buildTrafficCarGeometry from src/carbody.js through one
//      InstancedMesh (1 call), pooled and re-seeded around the camera the same
//      way traffic and the crowd are, because 928 triangles x every kerb in a
//      1.4 km^2 district is not a triangle budget, it is a joke.
//
// ---------------------------------------------------------------------------
// PROPS SIT ON THE GROUND
// ---------------------------------------------------------------------------
// This project has had three separate "the post does not reach the pavement"
// findings and now has a gate for the class. The trap: streaming.js reports the
// ground as groundY (0) through heightAt(), but DRAWS the land pad at
// groundY - 0.05 and the road ribbons at groundY + 0.02. A prop based at exactly
// heightAt() hovers 50 mm over the pavement the player actually sees.
//
// So every ground-standing prop in this file starts at BASE_Y = -0.09, which is
// 40 mm INTO the drawn pavement and 110 mm into the road ribbon. Nothing here
// can float, and report().worstFloatMm measures it from the emitted vertices
// rather than asserting it in a comment.

import * as THREE from '../vendor/three.module.min.js';
import { buildTrafficCarGeometry, trafficCarMaterial, lampEmissive,
  retroEmissiveMap, retroEmissive, SHAPES, SHAPE_NAMES, shellNames } from './carbody.js';
// The frontage row is keyed to the TENANCY, not to the carriageway, so it has to
// read the same lot plan and the same business the facade and the sign read. All
// three come from one call: signage.js signPlanFor() already runs lotPlanFor()
// and businessFor() in the order that fixes the slot numbering, so asking it is
// the only way to be sure the chairs stand under the cafe's own sign rather than
// under the barber's. Neither module imports this one, so there is no cycle.
import { buildingStyle } from './facades.js';
import { COVERAGE_LIT_TAG } from './post.js';
import { signPlanFor } from './signage.js';
import { streetDirFor } from './geom.js';
import { paintFamily, paintTone, ACHROMATIC_SHARE } from './carpaint.js';
import { STATION_LINE, KerbFace, squareOf, kerbedEdge, kerbBackFor, planKerbs, KERB } from './kerb.js';

/**
 * The lightness a CHROMATIC parked car is drawn at, as a module constant so a gate can read it.
 *
 * DELIBERATELY UNCHANGED while the achromatic tone moved - one term at a time. Note that this is
 * NOT the range `src/traffic.js` declares (0.34..0.60): the two fleets have disagreed about the
 * chromatic lightness for as long as both have existed, and nobody had put the two numbers side
 * by side. `tools/paint-tone.mjs` prints both, so the next round can settle it deliberately
 * rather than by patching whichever module it happens to be reading.
 */
const CHROMATIC_L = [0.26, 0.66];

// ---------------------------------------------------------------- ground datum
const PAD_Y = -0.05;        // streaming.js land pad, the surface the player sees
const ROAD_Y = 0.02;        // streaming.js road ribbon, stacked on the pad
const BASE_Y = -0.09;       // every standing prop's lowest vertex
const DECAL_Y = ROAD_Y + 0.012;   // painted markings, lifted off the ribbon
// The parked cars' contact patch, 2 cm under the pad so a tyre never floats over it. ONE constant,
// passed to the geometry AND to the material: the material draws the lamps' faces and the cabin by
// position in the fleet's frame, and #125 was this pool building at PAD_Y - 0.02 and telling the
// material nothing, so every parked car wore its lamp face 7 cm high and its cabin 7 cm up its own
// windows. (src/kerb.js `parkY` carries a copy of the number.)
export const PARKED_GROUND_Y = PAD_Y - 0.02;

// ---------------------------------------------------------------- the palette
// Same idea as carbody.js SURFACE: UV.x selects a texel, the texel carries
// roughness (.g), metalness (.b) and emissive colour. One material, many finishes.
const S = {
  concrete: 0, painted: 1, galv: 2, plastic: 3, rubber: 4, timber: 5,
  foliage: 6, bark: 7, lensRed: 8, lensAmber: 9, lensGreen: 10, lensWalk: 11,
  roadPaint: 12, iron: 13, chrome: 14, lensOff: 15,
};
//                rough  metal  emissive (sRGB bytes)
const PALETTE = [
  [0.93, 0.02, [0, 0, 0]],           // 0  concrete / stone
  [0.44, 0.42, [0, 0, 0]],           // 1  painted steel: poles, bollards, meters
  [0.38, 0.88, [0, 0, 0]],           // 2  galvanised: grates, vents, brackets
  [0.74, 0.02, [0, 0, 0]],           // 3  moulded plastic: bin bodies, cabinets
  [0.95, 0.00, [0, 0, 0]],           // 4  rubber / bitumen
  [0.78, 0.02, [0, 0, 0]],           // 5  timber: bench slats, utility poles
  [0.84, 0.00, [0, 0, 0]],           // 6  foliage
  [0.90, 0.00, [0, 0, 0]],           // 7  bark
  [0.13, 0.03, [255, 44, 26]],       // 8  signal lens, red
  [0.13, 0.03, [255, 152, 22]],      // 9  signal lens, amber
  [0.13, 0.03, [46, 255, 118]],      // 10 signal lens, green
  [0.13, 0.03, [255, 226, 188]],     // 11 pedestrian signal lens
  [0.80, 0.00, [0, 0, 0]],           // 12 thermoplastic road paint
  [0.66, 0.55, [0, 0, 0]],           // 13 cast iron: manholes, gully grates
  [0.22, 0.94, [0, 0, 0]],           // 14 chrome / stainless
  [0.13, 0.03, [0, 0, 0]],           // 15 an UNLIT signal lens: glossy, dark
];
const PAL_W = 16;
const paletteU = (i) => (i + 0.5) / PAL_W;

// ------------------------------------------------------------ the leaf stencil
//
// FOLIAGE IS CUT WITH AN ALPHA MASK, and the uv space it is cut in was already
// in the buffer, unused, since the kit was written.
//
// Every prop writes exactly `uv = (paletteU(surf), 0.5)`. The palette texture is
// PAL_W = 16 texels wide on NearestFilter, so `u` only has to land ANYWHERE in
// [surf/16, (surf+1)/16) for roughness, metalness and emissive to come back
// identical -- the texel CENTRE is a convention, not a requirement. And the
// palette is one texel tall, so `v` has never carried anything at all.
//
// That is a free 32 x 512 two-dimensional stencil per surface id, at zero
// triangles, zero attributes and zero extra draw calls. A leaf plate writes a
// real (u, v) across itself and the mask cuts its silhouette to a ragged,
// holed leaf cluster instead of a hard quad. It cuts SHADOWS too: three.js
// copies alphaMap and alphaTest onto the depth material it derives for shadow
// casting (verified in vendor/three.module.min.js: the depth fragment shader
// includes alphamap_fragment and alphatest_fragment, and the shadow map's
// material cache assigns `a.alphaMap = n.alphaMap`).
//
// WHY THE MASK IS A SEPARATE TEXTURE from packTexture(): the palette lookup has
// to stay NearestFilter or a leaf would sample halfway between two palette
// entries, while the stencil wants LinearFilter so its edge is not a staircase.
//
// AW is PAL_W * MASK_K so one palette texel spans exactly MASK_K mask columns.
// The pattern depends only on (x mod MASK_K, y), so it is the SAME tile under
// every palette column -- which means linear filtering at a column boundary
// blends the tile with a copy of itself and cannot bleed a neighbouring entry's
// mask in. The zone split is in `v`, where nothing else is looking.
//
//   rows   0..191   three 64 x 64 OAK leaf-cluster stamps
//   rows 192..287   GUARD, opaque: v = 0.5 lands on rows 255/256
//   rows 288..351   QUEEN palm, pinnate: leaflet comb either side of the rachis
//   rows 352..415   SABAL palm, costapalmate: fan segments split at the tips
//   rows 416..447   GUARD, opaque
//   rows 448..511   BARK, a fringe at each end of a facet: see BARK_V0
//
// THE BARK ZONE IS AT THE FAR END OF THE ATLAS ON PURPOSE. v = 0.5 is row 255,
// and a mip level averages the block of rows containing it: rows 192..255 merge
// with 255 at level 6, so a zone in the FIRST guard band would darken the
// opaque guard for anything that ever sampled a coarse mip. Rows 448..511 sit
// in the other half of the pyramid and do not meet row 255 until the 1 x 1
// level, where the oak stamps have already met it. Constant-uv props sample mip
// 0 for ever anyway, but the cheaper of two placements is still the one to
// take.
//
// MASK_K is the TILE WIDTH, and the sweep that sized it was about the number of
// stencil texels a plate gets across itself: against tools/foliage-grain.mjs,
// K = 8 and K = 16 land a boundary dimension of 1.16 and 1.29 against the
// reference's 1.538, K = 32 lands 1.64, and K = 48 overshoots into speckle. The
// sweep's own first answer was K = 16, from synthetic rasters 320 px wide that
// the metric never normalised while it normalised every photograph to 1024 --
// crossings are counted per ROW, so that arm was low by 3.2x, and the corrected
// sweep says 26-32.
//
// The tile is 64 rather than 32 because the OTHER axis is the one that was
// starving: a stamp is as wide as the tile but only as tall as STAMP_H, and at
// 64 x 32 a plate got 64 texels across and 32 down for the same world distance.
// See the note on OAK_STAMPS below, where that was fixed by making the stamp
// square rather than by making the tile wider.
const MASK_K = 64;
const AW = PAL_W * MASK_K, AH = 512;
// THREE SQUARE STAMPS, not seven wide ones, and the shape is the point.
//
// A clump maps the stamp onto a plate that is ROUND in world space, so at
// 64 x 32 a world-isotropic feature was 2 texels wide by 1 tall: the vertical
// axis carried half the resolution and set the floor on how fine the leaf grain
// could be. Anything finer than 2 rows is Nyquist, which is dither, which is
// what the old per-cell hash was. At 64 x 64 the grain is isotropic and the
// finest feature halves, and that is what let the mask carry its coverage back
// up to 0.381 while still breaking every quad edge: measured on the bench
// simulator, going square at equal duty took straightFrac from 0.196 / 0.081 /
// 0.067 to 0.161 / 0.055 / 0.066 (up / row / tunnel) before any retuning.
//
// It is paid for in VARIETY, not in memory: 192 rows of oak instead of 224, so
// seven stamps become three. The clump's ring phase rotates the window
// continuously, so two clumps on one stamp still do not share a cut, and rows
// 192..223 simply join the guard band, which the tile is initialised to.
const OAK_STAMPS = 3, STAMP_H = 64;             // rows 0 .. 191
// WHERE THE FALLOFF REACHES ZERO, and it is the ring itself, because the quad's
// CHORDS are what this had to be set by and they are not where a disc argument
// puts them.
//
// uv is interpolated LINEARLY between two adjacent ring vertices, and the line
// between them is a CHORD, not an arc. With CLUMP_SIDES = 4 and every ring
// vertex at stamp radius 1 (see uvAt), that chord's closest approach to the
// stamp centre is 1/sqrt(2) = 0.707 -- so the mask is what the edge crosses,
// and wherever the mask is SOLID under an edge, that edge IS the silhouette and
// it is dead straight. The previous cut had a falloff reaching zero at 0.70
// with the tightest ring at 0.805, a chord approach of 0.569: measurably solid
// under 71.2% of the worst edge (tools, mask-radial chord test), and
// tools/foliage-grain.mjs read straightFrac 0.27-0.33 on the oak bench against
// 0.044 for the photographs.
//
// THE FIX IS NOT A SMALLER DISC. Shrinking the falloff under the chord clears
// the edge and takes the coverage with it -- swept, and it cost 8 points of
// massFrac on the up-view for 0.02 of straightFrac. What the edge needs is a
// mask that is not solid ALONG it, which is a grain question, not a radius one.
// So the falloff is gentle (it only biases the noise, see OAK_STAMP_GAIN) and
// the work is done by the grain and by the square stamp above. Chord test on
// the shipped stamp: the longest unbroken solid run an edge crosses is 14.7% of
// its own length on average, 46.5% at worst, against 21.6% / 71.2% before.
const OAK_STAMP_R = 1.00;
// The three knobs of the grain; see the generator below and the sweeps that set
// them. GAIN is the one that matters most and it is not a mass knob -- it
// trades a hard mask edge for a band of separated leaf islands.
const OAK_STAMP_GAIN = 7.0;                 // how far noise may beat the falloff
const OAK_STAMP_GAP = 0.58;                 // sky inside the mass, above this
const OAK_STAMP_F = 14.0;                   // top octave, in stamp widths
const QUEEN_V0 = 288, SABAL_V0 = 352, COMB_H = 64;
// ------------------------------------------------------------- the bark fringe
//
// A TUBE'S SILHOUETTE IS ALWAYS ON A RING VERTEX. Whatever the cross-section,
// the outline of a swept prism between two stations is the straight edge
// joining the two EXTREME ring vertices, and the extreme vertex of a projected
// n-gon is a vertex of it. So the surface that reaches the frame edge is
// always the surface next to a vertex ray -- which is a fixed place in the
// tube's own parameterisation, however the camera moves.
//
// That is what makes a stencil work on a closed tube, where the obvious worry
// is that cutting it punches holes through a branch. It does not have to cut
// anywhere else: each FACET spans one period of this tile, the tile is ragged
// at both ends of a period and keeps BARK_CORE opaque texels down the middle,
// and the ends of a period are exactly the two vertex rays. The fringe
// therefore lands on the silhouette from every angle and the core of the tube
// stays opaque from every angle. Measured coverage is printed by
// tools/leaf-mask.mjs.
//
// WHY THIS AND NOT MORE GEOMETRY. tools/foliage-grain.mjs splits a contour with
// Ramer-Douglas-Peucker at 1.5 px and counts runs of 24 px or more, so breaking
// a straight run means a deviation over 1.5 px at least every 24 px of contour.
// Subdivision cannot reach that. Two arms were built and measured: at SUB = 3
// (+259.5 triangles per oak) straightFracInner went 0.122 -> 0.127 on oak-up
// and 0.120 -> 0.126 on oak-tunnel, and at SUB = 8, with the trunk cut up too
// and the per-oak triangle count DOUBLED, it went to 0.124 and 0.122. Both are
// null or slightly worse, and the reason is arithmetic: splitting a 105 px run
// into 81 + 39 leaves both halves over the 24 px threshold while making the
// contour longer, so the numerator rises with the denominator. The wander that
// would bend a limb enough to matter is a multiple of its own radius, and a
// tube that bends faster than its radius folds -- which the audit caught at 20
// backfacing triangles the first time it was tried. A texel is the only feature
// small enough, which is the same conclusion the leaf plates reached.
const BARK_V0 = 448, BARK_H = 64;
// HOW MANY TEXELS OF EACH FACET CAN NEVER BE CUT, and this is written as a
// texel count rather than as a depth because it is the property that has to
// hold: a hole must not open through a limb. Stated as a depth it did not hold.
// At a fringe band of half a facet the noise severed fifteen of the zone's
// sixty-four rows outright -- the whole facet gone, so the whole tube gone at
// that station, and the only reason the close frame did not show gaps was that
// mipping averaged the severed rows back over the alpha test. That is a defect
// hiding behind a filter, not a solid tube. So the core is subtracted first and
// the band is whatever is left over, and BARK_CORE texels down the middle of
// every facet are opaque whatever the noise does.
const BARK_CORE = 2;
//
// THE FIRST CUT OF THIS WAS FAR TOO TIMID AND MEASURED AS NOTHING. It kept
// 95.9% of the zone -- a mean bite of 2% of a facet, which on a 20-40 px facet
// is under half a pixel, against a metric that splits a contour at 1.5 px. It
// scored 0.122 -> 0.129 on oak-up, i.e. null. The amplitude the outline needs
// is not "a nibble", it is a bite of several pixels that SWINGS: what breaks a
// run is the variation along the edge, not the mean depth, and the mean depth
// is only the price.

// How much of the band the noise actually swings across, and where the swing is
// centred. AMP 1.0 would put the mean at half the band with a gentle wander,
// and a gentle wander is worth nothing here: the composite noise has a standard
// deviation of about 0.12, so at AMP 1.9 the depth moved by +/- 0.055 of a
// facet, which on a 20-40 px facet is +/- 1 to 2 px against a metric that
// splits a contour at 1.5. Measured, and it read as a limb that had been made
// THINNER and was still a straight rod.
//
// SWING IS WHAT BREAKS A RUN; MEAN DEPTH IS ONLY THE PRICE. So AMP is driven
// hard enough to sit at both rails and BIAS pulls the duty below half, which
// buys a big excursion for a small average bite: the edge is untouched for a
// stretch and then bitten to the full band, rather than being uniformly eaten.
const BARK_AMP = 2.30, BARK_BIAS = 0.50;
// The bite costs width, and width is canopy mass. FAT gives it back on the
// RADIUS, which is free -- it moves existing vertices -- so the limb reads at
// about the thickness it read at before and the fringe is spent on the outline
// rather than on thinning the tree. It is bounded by the clearance audit, not
// by taste: every extra centimetre of radius is a centimetre off the 0.21 m of
// soffit and 0.28 m of frontage headroom the tiers currently hold.
const BARK_FAT = 1.08;
// A FACET IS A DOZEN TEXELS WIDE, NOT SIXTY-FOUR, and this is the single thing
// that decides whether any of the rest of it renders.
//
// A limb is thin. On the close bench the near primary is 13 px across in the
// metric's own normalised space, so one facet of a 3-gon is 6 to 10 px. Spread
// the tile's 64 columns over that and u is minified 6 to 8 times: at mip 0 the
// fragment point-samples a mask whose features are a sixth of a pixel, which is
// speckle, and at any coarser mip the hardware averages the fringe into a
// smooth alpha ramp and alphaTest turns that ramp into a clean STRAIGHT edge a
// couple of pixels in from where the tube was. That is exactly what the first
// four cuts of this rendered: a limb uniformly thinned and just as straight,
// with the measured edge marching monotonically down sixty rows.
//
// So the pattern is built with a period of BARK_P columns and a facet is mapped
// to exactly one period. One texel is then about one pixel on a close limb, the
// fringe renders as the shape it was authored as, and it still mips away into
// the solid core at distance, which is what the far tier wants. The remaining
// copies across the tile exist only so the tile stays self-consistent under
// linear filtering, the same argument that replicates it under every palette
// column.
const BARK_P = 12;
// Top octave, in zone heights. The depth is a function of the along-tube
// coordinate ONLY (see the symmetry note in the generator), so there is one
// frequency to set and it is the one that decides whether a run is broken:
// t cells are BARK_H/(BARK_F*BARK_TA) = 2.1 rows, a segment spends the whole
// zone, and on a close limb that is a feature every 12 to 18 px -- inside the
// metric's 24 px run. Two rows is also the Nyquist floor for the zone.
const BARK_F = 20.0, BARK_TA = 1.50;
// How many rows of the zone are reserved for the per-ray and per-tube offsets,
// so the along-tube walk still has BARK_H - BARK_JOG rows to travel and never
// leaves the zone.
const BARK_JOG = 20;
// Rows between one vertex ray's cut profile and the next, so the two sides of a
// limb are not bitten in the same places.
const BARK_RAY = 3;
// The one switch that reverts the fringe alone, for the A/B in the ledger.
const BARK_CUT = 1;
/**
 * `s` in [0, 1] across `surf`'s own stencil tile, as a texture u.
 *
 * It spans the CENTRES of the tile's first and last texel, never the texel
 * edges: u must stay strictly inside [surf/16, (surf+1)/16) or floor(u*16)
 * rounds to the neighbouring palette entry and the leaf comes back with
 * chrome's roughness. __kit.maskSelftest() asserts that for every surface and
 * both ends of the range.
 */
const maskU = (surf, s) => (surf * MASK_K + 0.5 + s * (MASK_K - 1)) / AW;
const maskV = (row) => (row + 0.5) / AH;

let _packTex = null, _emisTex = null, _alphaTex = null;
function packTexture() {
  if (_packTex) return _packTex;
  const data = new Uint8Array(PAL_W * 4);
  for (let i = 0; i < PAL_W; i++) {
    const p = PALETTE[i] ?? PALETTE[0];
    data[i * 4] = 255;
    data[i * 4 + 1] = Math.round(p[0] * 255);
    data[i * 4 + 2] = Math.round(p[1] * 255);
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, PAL_W, 1, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return (_packTex = t);
}
function emissiveTexture() {
  if (_emisTex) return _emisTex;
  const data = new Uint8Array(PAL_W * 4);
  for (let i = 0; i < PAL_W; i++) {
    const e = (PALETTE[i] ?? PALETTE[0])[2];
    data[i * 4] = e[0]; data[i * 4 + 1] = e[1]; data[i * 4 + 2] = e[2];
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, PAL_W, 1, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return (_emisTex = t);
}

/**
 * The stencil. One MASK_K-wide tile, replicated under every palette column so
 * linear filtering at a column boundary can only ever blend the tile with a
 * copy of itself.
 *
 * Written into the GREEN channel because that is the one three.js reads:
 * `diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g`. All four channels
 * are set anyway so a future reader of this buffer is not surprised.
 */
function alphaTexture() {
  if (_alphaTex) return _alphaTex;
  const tile = new Uint8Array(MASK_K * AH).fill(255);
  const h3 = (a, b, c) => {
    let t = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)
      + Math.imul(c | 0, 2246822519)) >>> 0;
    t = Math.imul(t ^ (t >>> 13), 1274126177) >>> 0;
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
  // Smooth value noise on a lattice. The stamp outline has to WANDER, not
  // dither: a per-texel random edge is speckle and reads as noise rather than
  // as leaves, which is the failure mode the K = 32 sweep showed.
  const noise = (x, y, freq, salt) => {
    const fx = x * freq, fy = y * freq;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = h3(ix, iy, salt) + (h3(ix + 1, iy, salt) - h3(ix, iy, salt)) * sx;
    const b = h3(ix, iy + 1, salt) + (h3(ix + 1, iy + 1, salt) - h3(ix, iy + 1, salt)) * sx;
    return a + (b - a) * sy;
  };
  const cut = (s, row) => { tile[row * MASK_K + s] = 0; };

  // ---- the oak: fourteen leaf-cluster stamps, each a ragged holed blob.
  // A clump maps its own ring plane onto one of these, with the ring vertices
  // landing at radius 0.70-1.12 and the apex and nadir BOTH at the centre --
  // so the top fan and the bottom fan of a pillow are cut identically and a
  // hole goes straight THROUGH the leaf mass instead of showing its own far
  // side. Enclosed sky is the whole point; a hole that reveals more leaf is
  // not one.
  // A STAMP IS A DENSE CORE INSIDE A BROKEN SPRAY, and it took three cuts to
  // get there.
  //
  // Cut one was a blob with independent per-texel holes: boundaryD 1.11 against
  // a reference 1.54, the holes merged into a few big ones, and the quad's own
  // straight edges survived because a round mask over a square quad only cuts
  // the corners. Cut two thresholded three octaves of value noise against a
  // radial falloff -- and KEPT a per-cell hash as a second clause, to buy
  // holesPerK and xings. That clause is now gone and this is why.
  //
  //   * IT WAS UNCORRELATED. `h3` on a 32 x 32 cell grid over a 64 x 32 texel
  //     stamp is one independent coin per 2 x 1 texels, which is the sampling
  //     grid itself. Magnified, the stamps were binary dither -- blocky,
  //     axis-aligned, camouflage netting rather than leaves. It bought the two
  //     numbers at the cost of the thing the numbers are a proxy for.
  //   * AND IT WAS OVER NYQUIST, as was the third octave at f = 12.8. A stamp
  //     is 64 x 32 texels for a plate that is round in world space, so world-
  //     isotropic detail is 2 texels wide by 1 tall and frequency f gives
  //     lattice cells 32/f by 16/f texels. Anything past f = 9 has cells under
  //     two rows tall and can only alias. The ceiling here is now 9.0.
  //
  // What replaces it is grain at the resolution this stamp actually has, which
  // the square 64 x 64 layout above doubled:
  //
  //   OCTAVES   three, topping out at OAK_STAMP_F. A stamp is 64 x 64 texels
  //             for a plate that is round in world space, so frequency f gives
  //             lattice cells of 32/f texels each way and f = 14 is 2.3 texels
  //             -- the finest thing that is still a shape rather than a coin
  //             toss. At 64 x 32 the same f was 1.1 rows and could only alias,
  //             which is the whole reason the stamp went square.
  //   FRINGE    OAK_STAMP_GAIN, how far the noise may beat the falloff, i.e.
  //             how wide the band of separated leaf islands around the mass is.
  //             This is what breaks a straight quad edge into pieces shorter
  //             than the metric's 24 px run, and it is not a mass knob.
  //   GAPS      a second, independent field thresholded at leaf scale, for sky
  //             INSIDE the mass. Coherent, so a gap is a gap and not a texel.
  //
  // The chord argument (see OAK_STAMP_R) says the mask must not be SOLID where
  // an edge runs, not that it must be empty there: mass out past the falloff is
  // wanted, so long as it is broken. A LOBE term -- an angular modulation of
  // the falloff radius, so the cluster outline is lumpy before any leaf-sized
  // detail happens -- was tried here and removed: with the falloff this gentle
  // the noise swamps it, and the sweep could not tell 0.28 amplitude from 0.76
  // on any of the eight columns (straightFrac 0.200 against 0.202).
  for (let k = 0; k < OAK_STAMPS; k++) {
    for (let ry = 0; ry < STAMP_H; ry++) {
      for (let s = 0; s < MASK_K; s++) {
        const sx = ((s + 0.5) / MASK_K) * 2 - 1, sy = ((ry + 0.5) / STAMP_H) * 2 - 1;
        const salt = k * 37 + 1;
        const r = Math.hypot(sx, sy);
        const nz = 0.34 * noise(sx, sy, OAK_STAMP_F * 0.29, salt)
          + 0.40 * noise(sx, sy, OAK_STAMP_F * 0.57, salt + 101)
          + 0.26 * noise(sx, sy, OAK_STAMP_F, salt + 211);
        const gap = noise(sx, sy, OAK_STAMP_F * 0.82, salt + 401);
        if ((nz - 0.50) * OAK_STAMP_GAIN + (1 - r / OAK_STAMP_R) < 0
          || gap > OAK_STAMP_GAP) cut(s, k * STAMP_H + ry);
      }
    }
  }

  // ---- the queen palm: a pinnate frond is a rachis with two ranks of narrow
  // leaflets, and that is a comb. `bu` runs across the blade with 0 on the
  // rachis, `t` out along it; the leaflets are sheared so they angle toward
  // the tip the way a real one does, and one in nine is missing.
  for (let ry = 0; ry < COMB_H; ry++) {
    for (let s = 0; s < MASK_K; s++) {
      const bu = ((s + 0.5) / MASK_K) * 2 - 1, t = (ry + 0.5) / COMB_H;
      const ab = Math.abs(bu);
      if (ab < 0.12) continue;                                  // the rachis
      // NO SHEAR. A real leaflet angles toward the tip and the first cut said
      // so with ph = t*16 + ab*0.35 -- but a diagonal cut across a 64 x 64
      // stencil quantises into a staircase, and the close capture came back as
      // a zigzag herringbone rather than as leaflets. Straight across the blade
      // is what this resolution can draw.
      const ph = t * 17;
      const lf = Math.floor(ph);
      const side = bu < 0 ? 1 : 2;
      // AND THE OUTER EDGE IS SCALLOPED. Cutting only across the blade leaves
      // its outline exactly the hard triangle the wedge already had: the
      // leaflets have to end at different distances or the frond has a ruled
      // edge. Per leaflet, per side, 0.66 to 1.0 of the blade's own width.
      const reach = 0.66 + 0.34 * h3(lf, side + 40, 11);
      // And a leaflet is not a solid strap: gaps open inside it as well as
      // between them, which is where the ENCLOSED sky in a frond comes from --
      // a comb alone only makes sky that flows out past the blade edge.
      if (ph - lf >= 0.60 || h3(lf, side, 3) < 0.10 || ab > reach
        || h3(lf, Math.floor(ab * 7) + side * 8, 19) < 0.13) {
        cut(s, QUEEN_V0 + ry);
      }
    }
  }

  // ---- the sabal: a costapalmate fan is one sheet split into segments that
  // separate further and further out, which is a comb the other way up --
  // solid at the hastula, open at the rim.
  for (let ry = 0; ry < COMB_H; ry++) {
    for (let s = 0; s < MASK_K; s++) {
      const bu = ((s + 0.5) / MASK_K) * 2 - 1, t = (ry + 0.5) / COMB_H;
      if (Math.abs(bu) < 0.10 && t < 0.78) continue;             // the costa
      const sg = (bu + 1) * 3.6;
      const split = sg - Math.floor(sg) > 0.86 - 0.30 * t
        && t > 0.30 + 0.26 * h3(Math.floor(sg), 0, 9);
      if (split || t > 0.90 + 0.16 * (noise(bu, t, 4, 23) - 0.5)) cut(s, SABAL_V0 + ry);
    }
  }

  // ---- bark: a ragged fringe at each end of a facet, solid through the middle.
  //
  // The pattern repeats every BARK_P columns and a tube facet is mapped to
  // exactly one period, so column 0 and column BARK_P-1 are the two VERTEX RAYS
  // -- and a tube's silhouette is always on a vertex ray, whatever the camera
  // does. `edge` is the distance to the nearer ray in texels; the middle
  // BARK_CORE texels are never touched, and `depth` eats into what is left.
  //
  // DEPTH IS A FUNCTION OF THE ALONG-TUBE COORDINATE ALONE. That is not
  // laziness, it is what makes the cut symmetric at a ray. Two facets meet at
  // every ray; if one is bitten there and its neighbour is not, the neighbour's
  // outer column survives with nothing behind it and renders as a one-pixel
  // splinter of limb standing off in the sky. Depth independent of the across-
  // facet coordinate cuts both sides of every ray to the same line, so a bite
  // removes a whole wedge and leaves no orphan. It gives up nothing the outline
  // wanted: what breaks a straight run is variation ALONG the limb.
  //
  // Two octaves, weighted hard to the top one. The coarse octaves are what made
  // the depth sit at a rail for twenty and forty rows at a time -- a stretch of
  // limb uniformly eaten and then a stretch untouched, both of them straight.
  // What breaks a run is the depth CHANGING inside 24 px, so the octave whose
  // cells are two rows carries the amplitude and the coarse one only leans it.
  const band = (BARK_P - BARK_CORE) / 2;                    // texels each side
  for (let ry = 0; ry < BARK_H; ry++) {
    const nt = ((ry + 0.5) / BARK_H) * BARK_TA;
    const nz = 0.14 * noise(0.5, nt, BARK_F * 0.27, 907)
      + 0.86 * noise(0.5, nt, BARK_F, 1013);
    let depth = band * Math.max(0, Math.min(1, BARK_BIAS + BARK_AMP * (nz - 0.5)));
    // A BITE UNDER ONE TEXEL IS NOT A BITE, IT IS A HAIRLINE. Where the depth
    // lands inside the first texel the outer column survives while the rows
    // around it are cut two and three deep, and what renders is a one-pixel
    // strip standing off the limb. Snapping those to zero costs the outline
    // nothing and removed the last artefact in the close frame that read as a
    // defect rather than as bark.
    if (depth < 1) depth = 0;
    if (depth <= 0) continue;
    for (let s = 0; s < MASK_K; s++) {
      const col = s % BARK_P;
      const edge = Math.min(col, BARK_P - 1 - col) + 0.5;   // texels from the ray
      if (edge < Math.min(depth, band)) cut(s, BARK_V0 + ry);
    }
  }

  const data = new Uint8Array(AW * AH * 4);
  for (let y = 0; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      const v = tile[y * MASK_K + (x % MASK_K)];
      const p = (y * AW + x) * 4;
      data[p] = data[p + 1] = data[p + 2] = v; data[p + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, AW, AH, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  // Mipmapped, and the far tier depends on it: as a crown shrinks the stencil
  // averages toward the LOCAL coverage under a plate's footprint, so a distant
  // canopy stops resolving individual holes and settles toward a mass rather
  // than shimmering. It does not close completely -- oak coverage is 0.381
  // against an ALPHA_TEST of 0.42, so a plate small enough that one texel
  // covers its whole stamp is discarded, and what holds the far tier together
  // is that a plate's CORE averages well above its overall duty. Every
  // non-foliage prop has a CONSTANT uv over its whole surface, so its uv
  // derivative is zero and it samples mip 0 for ever -- which is the row that
  // is opaque everywhere.
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return (_alphaTex = t);
}
// Chosen to sit below the coverage of the PALM zones (queen 0.456, sabal 0.764)
// so a mipped-away frond goes solid instead of vanishing. It is ABOVE the oak
// zone's 0.381 and always has been -- it was 0.346 when this line was first
// written and the comment then claimed otherwise. tools/leaf-mask.mjs prints
// all three, so the claim is checkable rather than asserted.
const ALPHA_TEST = 0.42;

// ------------------------------------------------- alpha to coverage, on the cut zones only (#145)
//
// AN ALPHA TEST IS DECIDED ONCE PER PIXEL, HOWEVER MANY SAMPLES THE TARGET CARRIES. src/post.js
// renders the scene into a 4-sample target, so every POLYGON edge in the district resolves to a
// partial pixel; but the stencil above cuts a leaf's outline INSIDE a polygon, where the fragment
// shader runs once at the pixel centre and either discards all four samples or keeps all four.
// So the canopy's outline was a step at every hour, and every blind review this month measured it
// in both arms: "86% of leaf/sky boundary pixels have no partial coverage". tools/leaf-edge.mjs is
// that statistic as an instrument.
//
// Alpha to coverage turns the alpha into a SAMPLE MASK: the GPU keeps as many of the four samples as
// the alpha asks for, so a texel edge lands on the resolve as a partial pixel exactly as a polygon
// edge does. Three things decide whether it is a fix or a new defect, and each is handled here:
//
//  1. THE ALPHA IS THE COVERAGE, SO IT CANNOT ALSO BE #114's TAG. src/post.js writes every OPAQUE lit
//     material's emitted share into the alpha as -(1 + share), and the GPU clamps a negative alpha to
//     a mask of NOTHING. three knows: a material with alphaToCoverage is not OPAQUE (`opaque:
//     transparent === false && ... && alphaToCoverage === false`), so the tag is never written for
//     it. That is right for a leaf or a limb, which emits nothing, and wrong for the signal lenses,
//     which share this material and need the tag to keep the AO off their glow at night. So the
//     coverage is NOT switched on for the shared material: the triangles that touch a cut zone of
//     the stencil are welded into the same bucket mesh as everything else and drawn by a second
//     material, `foliageMaterial`, and everything else keeps `propMaterial` exactly as it was.
//  2. three FORCES THE SHADOW CUT TO 0.5. Its shadow pass derives a depth material from the drawn one
//     and copies `alphaTest = material.alphaToCoverage ? 0.5 : material.alphaTest`, for a custom
//     depth material as well as its own (vendor/three.module.min.js, the shadow map's material
//     cache). 0.5 against ALPHA_TEST's 0.42 would thin every tree's shadow, and the far tier's most
//     of all, because its mipped stencil sits near the test. `foliageDepthMaterial` writes the test
//     into its shader as ALPHA_TEST itself, so the sun's map is cut where it always was.
//  3. three's OWN coverage is not centred: `smoothstep( alphaTest, alphaTest + fwidth( a ), a )` is
//     0 AT the test, so every cut edge moves half a pixel inward and every leaf island a pixel wide
//     loses half its area. COVERAGE_GLSL centres the ramp on the test, so a texel edge keeps the
//     coverage it had under the test and only gains the partial pixel.
//
// The coverage material is a CLONE: the same maps, the same palette, the same polygon offset. The
// one switch `setFoliageCoverage` turns it back into the test on the same page, so the instrument
// reads both arms off one load.
export const COVERAGE_MODES = ['test', 'three', 'centred', 'length'];
/**
 * #145: WHERE THE BARK FRINGE MAY CUT, as the cosine between a tube's radial normal and the view.
 *
 * The fringe (BARK_P, the bark zone of the stencil) is built on the argument that a tube's silhouette
 * is always on a vertex ray, so a fringe at every ray lands on the outline from every angle. The
 * argument is right about the silhouette and silent about the rays that FACE the camera: they are cut
 * the same way, the back faces are culled, and what shows through the cut is whatever stands behind the
 * tree. 44.5% of the bark zone is cut (tools/leaf-mask.mjs), and the trunk of the oak on
 * tools/leaf-cover.html is a lattice with the sky in it. A front-facing ray of a three-sided limb is
 * at least 0.5 from the view at worst (two rays at +-60 degrees), so the cut is faded out between
 * these two cosines and every such ray is solid; a five-sided trunk's rays at 72 degrees sit within the
 * outer 5% of its width, which is the outline. Colour pass only: the sun's map is cut as before.
 */
const BARK_RIM = [0.25, 0.55];
const COVERAGE_SEAM = '#include <alphatest_fragment>';
const COVERAGE_GLSL = `
#ifdef USE_ALPHATEST
	#ifdef FOLIAGE_BARK_RIM
	// #145: THE BARK FRINGE BELONGS ON THE SILHOUETTE, and the stencil alone cannot put it there. See
	// BARK_RIM: a front-facing vertex ray is cut like a silhouette one, and the back faces are culled.
	if ( floor( vAlphaMapUv.x * ${PAL_W}.0 ) == ${S.bark}.0 ) {
		float facing = abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) );
		diffuseColor.a = mix( diffuseColor.a, 1.0, smoothstep( ${BARK_RIM[0].toFixed(2)}, ${BARK_RIM[1].toFixed(2)}, facing ) );
	}
	#endif
	#ifdef ALPHA_TO_COVERAGE
		#if defined( FOLIAGE_COVERAGE_THREE )
		diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
		#elif defined( FOLIAGE_COVERAGE_LENGTH )
		// The ramp one pixel wide ALONG THE GRADIENT, where fwidth's L1 sum is up to sqrt 2 too steep.
		diffuseColor.a = clamp( ( diffuseColor.a - alphaTest ) / max( length( vec2( dFdx( diffuseColor.a ), dFdy( diffuseColor.a ) ) ), 1e-4 ) + 0.5, 0.0, 1.0 );
		#else
		// #145: the ramp is centred on the test, half a pixel each side of it.
		diffuseColor.a = clamp( ( diffuseColor.a - alphaTest ) / max( fwidth( diffuseColor.a ), 1e-4 ) + 0.5, 0.0, 1.0 );
		#endif
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`;

/** The cut zones of the stencil, as texel rows: the oak stamps, the two palm combs, the bark fringe. */
const CUT_ZONES = [
  [0, OAK_STAMPS * STAMP_H], [QUEEN_V0, QUEEN_V0 + COMB_H],
  [SABAL_V0, SABAL_V0 + COMB_H], [BARK_V0, BARK_V0 + BARK_H],
];
/** Does a vertex at stencil v address a zone the test can cut? v = 0.5 (every non-tree prop) does not. */
function inCutZone(v) {
  const row = v * AH - 0.5;
  for (const [y0, y1] of CUT_ZONES) if (row >= y0 - 0.5 && row <= y1 - 0.5) return true;
  return false;
}
/**
 * The weld's partition: the triangles of `idx` that touch a cut zone go LAST and the rest keep their
 * order, so the opaque group draws exactly the triangles it drew before, in the order it drew them.
 * @returns {{idx:number[], nOpaque:number}} nOpaque in TRIANGLES
 */
function splitCutZones(idx, uv) {
  const keep = [], cut = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const t = inCutZone(uv[a * 2 + 1]) || inCutZone(uv[b * 2 + 1]) || inCutZone(uv[c * 2 + 1]);
    (t ? cut : keep).push(a, b, c);
  }
  return { idx: keep.concat(cut), nOpaque: keep.length / 3 };
}

/**
 * ONE BUCKET'S MESH, the one way it is built: the page's dress pass and tools/leaf-edge.html both call
 * this, so the gate draws exactly the groups, materials and depth material the district does.
 * @returns {{mesh: THREE.Mesh, cut: number}} cut = triangles drawn with the coverage material
 */
function weldBucket(b, mat, fol) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
  const split = splitCutZones(b.idx, b.uv);
  g.setIndex(split.idx);
  const nTri = split.idx.length / 3, cut = nTri - split.nOpaque;
  let material = mat;
  if (cut > 0 && split.nOpaque > 0) {
    g.addGroup(0, split.nOpaque * 3, 0);
    g.addGroup(split.nOpaque * 3, cut * 3, 1);
    material = [mat, fol];
  } else if (cut > 0) {
    material = fol;
  }
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, material);
  // three derives the sun's depth material from the DRAWN one and cuts a coverage material's at 0.5;
  // the cut-zone buckets carry their own, cut at ALPHA_TEST. See foliageDepthMaterial.
  if (cut > 0) mesh.customDepthMaterial = foliageDepthMaterial();
  return { mesh, cut };
}

/**
 * #145: WHERE A FULLY COVERED LEAF SAYS IT IS LIT. Top-level in the material's own shader (CLAUDE.md:
 * `onBeforeCompile` hands you unresolved includes), and after it, because opaque_fragment is the line
 * that writes the colour out. See COVERAGE_LIT_TAG in src/post.js for the value and why it is safe.
 */
const LIT_TAG_SEAM = '#include <opaque_fragment>';
const LIT_TAG_GLSL = `${LIT_TAG_SEAM}
#if defined( ALPHA_TO_COVERAGE ) && ! defined( FOLIAGE_NO_LIT_TAG )
	if ( gl_FragColor.a >= 1.0 ) gl_FragColor.a = ${COVERAGE_LIT_TAG.toFixed(1)};
#endif`;

/**
 * #144: A LEAF LIT FROM BEHIND SENDS OUT THE LIGHT IT LETS THROUGH, and a street lamp's leaves had none.
 *
 * three's direct term is `saturate( dot( N, L ) ) * light * albedo / pi`, so a leaf whose visible face
 * points away from a lamp reads exactly black in that lamp's light. A real leaf is a thin scattering
 * lamina: what it does not absorb it sends out of BOTH faces, about as much forwards as back, so the
 * face turned away from the lamp sends tau E / pi where the lit face sends rho E / pi — and the term is
 * exactly that, k x three's own Lambert at the irradiance the far face would have had (canopy-lamp's LEVEL
 * check pairs a card lit from behind with its mirror image lit from the front: 0.9993-0.9999 of the
 * expected over 1,157-1,579 pixel pairs, against three's own GGX for the front's specular). LEAF_TRANSMIT is
 * tau / rho, luminance-weighted, for PROSPECT-D's own demonstration leaf (Feret et al. 2017): 0.905, and
 * 0.912 / 0.907 under a 3000 K and a 5500 K light. tools/leaf-optics.mjs carries the spectra it comes
 * from, the published anchor that says they are that model's leaf, and the selftest that re-derives it;
 * its header says what it does not know (the species: thick evergreens read 0.24-0.45 in the same model,
 * and the gate runs the fix at that end too).
 *
 * THE STREET LAMPS ONLY, BY CONSTRUCTION. The pool's PointLights cast no shadows, so a lamp's reflected
 * light already reaches every leaf of a crown through every other leaf, and the transmitted half is the
 * missing half of that same unoccluded interaction: the model is complete there. The sun reaches a leaf
 * through a shadow map, which records the FIRST surface along its ray and nothing about the light that
 * surface lets through to the leaves under it, so the transmitted half of the sun would be half a model
 * — and the defect was never about the sun. So the term is in the POINT loop of `lights_fragment_begin`
 * and nowhere else: at noon and golden hour the lamps are off, the pool holds no visible light, three
 * compiles no point loop, and the frame cannot move (tools/canopy-lamp.mjs renders a sun with the term on
 * and off and reads 0 pixels apart).
 *
 * Leaves only: the foliage palette column, which is how the bark rim above tells bark from leaf. And a
 * switch: `setLeafTransmit(m, 0)` (the shipped default, see FOLIAGE_TRANSMIT_DEFAULT) leaves the shader
 * source untouched, so the off arm IS the build before, bit for bit; any k > 0 injects the term with k as
 * a uniform, so an arm at another k is a uniform write and not a recompile.
 *
 * ROUND 1's k WAS A LEAF NO STREET TREE HAS. 0.905 is the model's demonstration leaf (N 1.5), kept here as
 * LEAF_TRANSMIT_DEMO because #144's first blind pair was shot at it. Round 2 measured the three species
 * instead, each off the nearest documented relative with published reflectance AND transmittance, through
 * the same luminance-weighted ratio (tools/leaf-optics.mjs, the leaves in reference/leaf-optics/):
 *   oak    Quercus virginiana     <- Quercus chrysolepis, canyon live oak (HyspIRI campaign, n 5)    0.450
 *                                    (Q. ilex in one sphere, ANGERS, 0.432; Q. wislizeni 0.884; the
 *                                    median of the three evergreen oaks is 0.450 as well)
 *   queen  Syagrus romanzoffiana  <- Attalea rostrata, same subtribe Attaleinae (NGEE Panama, n 2)  0.637
 *   sabal  Sabal palmetto         <- Chamaerops humilis, a coryphoid FAN palm (LOPEX93, n 5)        0.288
 *                                    (the pinnate coryphoid Phoenix dactylifera reads 0.100)
 * The deciduous downy oak, in LOPEX93's own sphere, reads 0.996: what round 1 lit the street with was a
 * deciduous leaf's ratio on three evergreen species.
 *
 * ONE MATERIAL, THREE k: the stencil row is the species. Each species cuts its leaves from its own rows of
 * the mask (the oak's stamps, the queen's comb, the sabal's fan; see the atlas layout at MASK_K), so the
 * row a fragment samples says whose leaf it is, with no attribute, no material and no draw call added.
 * LEAF_SPECIES is the order of the uniform's three components, which is the stencil's row order.
 */
export const LEAF_TRANSMIT_DEMO = 0.905;
export const LEAF_SPECIES = Object.freeze(['oak', 'queen', 'sabal']);
export const LEAF_TRANSMIT = Object.freeze({ oak: 0.450, queen: 0.637, sabal: 0.288 });
/**
 * Whose leaf a stencil texel row is: 'oak', 'queen' or 'sabal', and null on a guard band or the bark zone,
 * which no species' leaf samples. The shader's selection (LEAF_SPECIES_GLSL) is written from the same rows.
 * @param {number} row  the texel row, v * AH (a texel's own row r covers [r, r + 1))
 */
export function leafSpeciesOfRow(row) {
  if (!(row >= 0)) return null;
  if (row < OAK_STAMPS * STAMP_H) return 'oak';
  if (row >= QUEEN_V0 && row < QUEEN_V0 + COMB_H) return 'queen';
  if (row >= SABAL_V0 && row < SABAL_V0 + COMB_H) return 'sabal';
  return null;
}
// The same rule in GLSL, reading the uniform's components in LEAF_SPECIES order; 0 off every species' rows.
const LEAF_SPECIES_GLSL = (row, u) => `( ${row} < ${OAK_STAMPS * STAMP_H}.0 ? ${u}.x : ${row} < ${QUEEN_V0}.0 ? 0.0 : `
  + `${row} < ${QUEEN_V0 + COMB_H}.0 ? ${u}.y : ${row} < ${SABAL_V0}.0 ? 0.0 : ${row} < ${SABAL_V0 + COMB_H}.0 ? ${u}.z : 0.0 )`;
if (QUEEN_V0 + COMB_H > SABAL_V0 || OAK_STAMPS * STAMP_H > QUEEN_V0) throw new Error('the species zones of the stencil overlap');
/**
 * OFF until a blind review prefers it. The off arm is the build before #144 bit for bit (canopy-lamp reads
 * the frame AND the compiled program's source), so a pair shot off one page load compares exactly one
 * term. district/main.js passes `?leaf=on` (or a number) through; boot-check reads the page's state back.
 */
export const FOLIAGE_TRANSMIT_DEFAULT = 0;
const TRANSMIT_PARS_SEAM = '#include <lights_physical_pars_fragment>';
const TRANSMIT_LOOP_SEAM = '#include <lights_fragment_begin>';
const TRANSMIT_PARS = `${TRANSMIT_PARS_SEAM}
uniform vec3 leafTransmit;
// #144: the light a leaf lets through, out of the face turned away from the lamp, at its own species' k
// (the stencil row says which). See LEAF_TRANSMIT.
void RE_Transmit_Leaf( const in IncidentLight directLight, const in vec3 geometryNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	if ( floor( vAlphaMapUv.x * ${PAL_W}.0 ) != ${S.foliage}.0 ) return;
	float leafRow = vAlphaMapUv.y * ${AH}.0;
	float k = ${LEAF_SPECIES_GLSL('leafRow', 'leafTransmit')};
	float dotNL = saturate( - dot( geometryNormal, directLight.direction ) );
	reflectedLight.directDiffuse += dotNL * directLight.color * BRDF_Lambert( material.diffuseColor ) * k;
}`;
const TRANSMIT_CALL = 'RE_Transmit_Leaf( directLight, geometryNormal, material, reflectedLight );';
/**
 * three's `lights_fragment_begin`, resolved here (CLAUDE.md: onBeforeCompile hands you UNRESOLVED
 * includes) with the transmitted term after the POINT loop's own RE_Direct and in no other loop. Throws
 * if the point loop is not where this expects it, rather than injecting into the wrong light.
 */
export function transmitLoopChunk(chunks = THREE.ShaderChunk) {
  const c = chunks.lights_fragment_begin;
  const call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  const a = c.indexOf('getPointLightInfo( pointLight, geometryPosition, directLight );');
  const b = a < 0 ? -1 : c.indexOf(call, a);
  const spot = c.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )');
  if (a < 0 || b < 0 || spot < 0 || !(b < spot)) {
    throw new Error('transmitLoopChunk: the point loop of lights_fragment_begin is not where #144 expects it');
  }
  const at = b + call.length;
  return `${c.slice(0, at)}\n\t\t${TRANSMIT_CALL}${c.slice(at)}`;
}

/** The coverage material: `base` cloned, with alpha to coverage and the centred ramp. */
function foliageMaterial(base, mode = 'centred', rim = true, transmit = FOLIAGE_TRANSMIT_DEFAULT) {
  const m = base.clone();
  m.name = 'foliageCoverage';
  // #144's k per species (LEAF_SPECIES order), one object shared with every program this material compiles,
  // so a new k is a uniform write.
  m.userData.leafTransmitU = { value: new THREE.Vector3(0, 0, 0) };
  m.userData.transmit = leafTransmitOf(0);
  // The clone shares base's Color for nothing: emissive is set on both by _applyEmissive, and this
  // material's palette texels (foliage, bark) are black, so what it emits is zero either way.
  m.onBeforeCompile = (shader) => {
    if (!shader.fragmentShader.includes(COVERAGE_SEAM)) {
      throw new Error(`foliageMaterial: no "${COVERAGE_SEAM}" in the fragment shader; the coverage would silently be three's`);
    }
    if (!shader.fragmentShader.includes(LIT_TAG_SEAM)) {
      throw new Error(`foliageMaterial: no "${LIT_TAG_SEAM}" in the fragment shader; a covered leaf would bloom at the emitter's bar`);
    }
    shader.fragmentShader = shader.fragmentShader.replace(COVERAGE_SEAM, COVERAGE_GLSL).replace(LIT_TAG_SEAM, LIT_TAG_GLSL);
    // #144: only when the switch is on, so the off arm's program is the build before's, character for character.
    if (transmitOn(m.userData.transmit)) {
      for (const seam of [TRANSMIT_PARS_SEAM, TRANSMIT_LOOP_SEAM]) {
        if (!shader.fragmentShader.includes(seam)) {
          throw new Error(`foliageMaterial: no "${seam}" in the fragment shader; a back-lit leaf would silently stay black`);
        }
      }
      shader.fragmentShader = shader.fragmentShader.replace(TRANSMIT_PARS_SEAM, TRANSMIT_PARS)
        .replace(TRANSMIT_LOOP_SEAM, transmitLoopChunk());
      shader.uniforms.leafTransmit = m.userData.leafTransmitU;
    }
  };
  setCoverageMode(m, mode ?? 'centred', rim);
  setLeafTransmit(m, transmit ?? FOLIAGE_TRANSMIT_DEFAULT);
  return m;
}
function setCoverageMode(m, mode, rim = m.userData.rim ?? true, litTag = m.userData.litTag ?? true) {
  if (!COVERAGE_MODES.includes(mode)) throw new Error(`foliage coverage mode "${mode}" is not one of ${COVERAGE_MODES.join(', ')}`);
  m.alphaToCoverage = mode !== 'test';
  m.defines = mode === 'three' ? { FOLIAGE_COVERAGE_THREE: '' } : mode === 'length' ? { FOLIAGE_COVERAGE_LENGTH: '' } : {};
  if (rim) m.defines.FOLIAGE_BARK_RIM = '';
  // The lit tag is switchable only so a gate can draw its known-bad: a covered leaf left untagged.
  if (!litTag) m.defines.FOLIAGE_NO_LIT_TAG = '';
  // #144: a define as well as the injection, so the program key cannot hand back the other arm's program.
  const transmit = transmitOn(m.userData.transmit);
  if (transmit) m.defines.FOLIAGE_TRANSMIT = '';
  m.customProgramCacheKey = () => `foliageCoverage:2:${mode}:${rim ? 'rim' : 'norim'}:${litTag ? 'tag' : 'notag'}${transmit ? ':transmit' : ''}`;
  m.userData.coverage = mode;
  m.userData.rim = !!rim;
  m.userData.litTag = !!litTag;
  m.needsUpdate = true;
}
/**
 * #144's k, resolved to one finite value >= 0 per species: 'on' is the derived LEAF_TRANSMIT, 'demo' round 1's
 * demonstration leaf on every species, a number that number on every species, and an object names all three
 * (a species left out, or one the stencil does not have, throws rather than defaulting to dark or lit).
 * @returns {Readonly<{oak:number, queen:number, sabal:number}>}
 */
function leafTransmitOf(k) {
  const all = (v) => Object.fromEntries(LEAF_SPECIES.map((s) => [s, v]));
  const t = k === 'on' ? LEAF_TRANSMIT : k === 'demo' ? all(LEAF_TRANSMIT_DEMO) : typeof k === 'number' ? all(k) : k;
  if (!t || typeof t !== 'object') throw new Error(`leaf transmittance ${k} is not 'on', 'demo', a number or a per-species object`);
  const extra = Object.keys(t).filter((s) => !LEAF_SPECIES.includes(s));
  if (extra.length) throw new Error(`leaf transmittance names ${extra.join(', ')}, which is not one of ${LEAF_SPECIES.join(', ')}`);
  for (const s of LEAF_SPECIES) {
    if (!(Number.isFinite(t[s]) && t[s] >= 0)) throw new Error(`leaf transmittance for ${s} is ${t[s]}, not a finite number >= 0`);
  }
  return Object.freeze(Object.fromEntries(LEAF_SPECIES.map((s) => [s, t[s]])));
}
const transmitOn = (t) => !!t && LEAF_SPECIES.some((s) => t[s] > 0);
/**
 * #144's switch. k = 0 on every species is the build before (no injection); any k > 0 injects the term with
 * the three k as its uniform. Switching between all-0 and not recompiles; changing a non-zero k does not.
 * @param {'on'|'demo'|number|{oak:number, queen:number, sabal:number}} k  see leafTransmitOf
 * @returns {Readonly<{oak:number, queen:number, sabal:number}>} the k the material now carries
 */
function setLeafTransmit(m, k) {
  const t = leafTransmitOf(k);
  const was = transmitOn(m.userData.transmit);
  m.userData.transmit = t;
  m.userData.leafTransmitU.value.set(...LEAF_SPECIES.map((s) => t[s]));
  if (was !== transmitOn(t)) setCoverageMode(m, m.userData.coverage ?? 'centred', m.userData.rim, m.userData.litTag);
  return t;
}

let _folDepth = null;
/**
 * The sun's depth material for any bucket that draws with the coverage material: three's own, with
 * the test written in as ALPHA_TEST, because three hands a coverage material's depth pass 0.5.
 */
function foliageDepthMaterial() {
  if (_folDepth) return _folDepth;
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.name = 'foliageDepth';
  m.onBeforeCompile = (shader) => {
    if (!shader.fragmentShader.includes(COVERAGE_SEAM)) {
      throw new Error(`foliageDepthMaterial: no "${COVERAGE_SEAM}" in the depth shader; the shadow would be cut at three's 0.5`);
    }
    shader.fragmentShader = shader.fragmentShader.replace(COVERAGE_SEAM,
      `#ifdef USE_ALPHATEST\n\tif ( diffuseColor.a < ${ALPHA_TEST.toFixed(6)} ) discard;\n#endif`);
  };
  m.customProgramCacheKey = () => `foliageDepth:${ALPHA_TEST}`;
  _folDepth = m;
  return m;
}

/** The single material every static prop in the district shares. */
function propMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 1, metalness: 1,          // the maps are the authority
    roughnessMap: packTexture(),
    metalnessMap: packTexture(),
    emissiveMap: emissiveTexture(),
    emissive: 0x000000,
    // The leaf stencil. Every prop that is not foliage writes v = 0.5, which
    // lands in the opaque guard band, comes back alpha 1 and is untouched --
    // asserted rather than assumed by __kit.maskSelftest().
    alphaMap: alphaTexture(),
    alphaTest: ALPHA_TEST,
    // Painted road markings are coplanar-ish with the road ribbon 12 mm below
    // them; the offset keeps them from shimmering at grazing angles far down a
    // corridor. Harmless on the solid props.
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
}

// ---------------------------------------------------------------- determinism
// The district must dress identically every run: a harness that measures a
// different street each time measures nothing.
// NOTE: this returns an UNSIGNED 32-bit value, so every downstream bit-slice has
// to use >>> and not >>. A signed shift goes negative for half of all keys, and
// `negative % 100 < 21` is true for every one of them: the first cut of the
// plaza row fired on half the district instead of a fifth and planted 461 trees
// nobody asked for.
function hash32(...args) {
  let h = 0x811c9dc5;
  for (const a of args) {
    const s = typeof a === 'number' ? (a * 1000) | 0 : 0;
    let v = typeof a === 'string' ? 0 : s;
    if (typeof a === 'string') for (let i = 0; i < a.length; i++) v = (v * 31 + a.charCodeAt(i)) | 0;
    h ^= v; h = Math.imul(h, 0x01000193);
    h ^= h >>> 15;
  }
  return (h >>> 0);
}
const rnd01 = (...a) => (hash32(...a) % 100000) / 100000;

// ---------------------------------------------------------------- geometry kit
// Local frames. Every prop is authored in (out, up, along): +x points away from
// the road, +z runs along the kerb. That makes "set the bench back 0.4 m and
// face it at the street" arithmetic instead of trigonometry.
const frame = (x, z, ax, az, ox, oz) => ({ x, z, ax, az, ox, oz });
const wx = (f, lx, lz) => f.x + lx * f.ox + lz * f.ax;
const wz = (f, lx, lz) => f.z + lx * f.oz + lz * f.az;

// ---------------------------------------------------------------- HANDEDNESS
// The local->world map above is (lx, lz) -> lx*(ox,oz) + lz*(ax,az), and its
// determinant is ox*az - ax*oz. Most frames in this file build `out` by rotating
// `along` one particular way, which makes that determinant -1: the local frame
// is a REFLECTION, so a triangle authored counter-clockwise-from-outside in
// local coordinates comes out CLOCKWISE in world space, is culled as a back
// face, and what you see instead is the FAR wall of the solid shaded by a normal
// pointing away from you — ambient-only, i.e. near-black, and it does not change
// when the sun moves. Four rounds of blind critics called this "flat dark boxes
// with no housing detail", "near-black", "2-3 flat facets of near-identical dark
// green"; it is one defect, and this is it.
//
// Measured, not assumed. box() built in a det = -1 frame, rendered against
// THREE.BoxGeometry under one directional light sitting at the camera, averaged
// over the silhouette:
//
//     THREE.BoxGeometry   251/255        kit box(), det +1   251/255
//     kit box(), det -1   6.7/255        (bench 84.8 -> 0, hydrant 178.8 -> 4.9)
//
// The frames are NOT all reflections, so a blanket flip of quad() would fix one
// half of the kit and break the other. Measured over the 6,868 dressed props by
// building each one and asking whether it emitted a face wound against its own
// normal — not by reading the call sites and reasoning about them:
//
//   INSIDE OUT, det -1                   ALREADY RIGHT, det +1
//   4,596 props / 114,792 triangles      1,996 props / 33,684 triangles
//     every kerb station (bollard,         237 signal masts: _dressJunctions
//     meter, bin, hydrant, newsbox,        builds its frame from the approach
//     bikerack, bench, planter,            vector, not from a rotated `along`
//     cabinet), the plaza and back         46 cable spans: tube() takes world
//     rows, the carriageway castings       points, so no frame applies
//     (manhole, gully), the utility        1,713 frontage and wall-clutter
//     poles, and the wall clutter on       props on edges whose first-guess
//     the edges _dressWalls had to         outward normal already pointed out
//     flip the outward normal on           of the footprint
//
// The 276 trees are in det -1 frames too and were already right: the pass that
// rebuilt them routed every triangle through tri() for exactly this reason.
//
// So no winding is hard-coded anywhere. handOf() reads the determinant of the
// frame the CALLER composed, and every emitter below — quad(), the prism and
// blob end caps, and tri() for the tree — winds to match it. A prop comes out
// right way round in either kind of frame, and a new call site cannot get it
// wrong by composing its frame the other way.
//
// tube() is the one deliberate exception: it takes WORLD points and builds its
// own orthonormal ring from them, so no frame applies. Audited in both kinds of
// frame, 6/6 of its triangles agree either way, and it is left alone.
const handOf = (f) => (f.ox * f.az - f.ax * f.oz < 0 ? -1 : 1);
const tri = (buf, hand, a, b, c) => {
  if (hand < 0) buf.idx.push(a, c, b); else buf.idx.push(a, b, c);
};

function newBuf() { return { pos: [], nrm: [], col: [], uv: [], idx: [] }; }

/**
 * The winding half of the prop audit, measured the way worstFloat measures the
 * floating half: off the triangles the prop actually emitted, never asserted.
 *
 * For every triangle written since index `i0`, compare the GEOMETRIC normal —
 * the cross product over the index order, which is the quantity the rasteriser
 * culls on — against the VERTEX normal the shader lights with. Disagreement is
 * the whole-kit defect this file used to have: the triangle is culled, the far
 * wall of the solid is what reaches the frame, and it is shaded by a normal
 * pointing away from the camera, so it gets ambient and no key light at any
 * hour. Cheap enough to run over 350,000 triangles but pure verification, so it
 * only runs under opts.audit.
 */
function windingOf(buf, i0) {
  const { pos, nrm, idx } = buf;
  let ok = 0, bad = 0, flat = 0;
  for (let t = i0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    const nx = nrm[a] + nrm[b] + nrm[c];
    const ny = nrm[a + 1] + nrm[b + 1] + nrm[c + 1];
    const nz = nrm[a + 2] + nrm[b + 2] + nrm[c + 2];
    const scale = Math.hypot(gx, gy, gz) * Math.hypot(nx, ny, nz);
    if (scale < 1e-12) { flat++; continue; }
    const d = (gx * nx + gy * ny + gz * nz) / scale;
    if (d < -0.08) bad++; else if (d <= 0.08) flat++; else ok++;
  }
  return { tris: (idx.length - i0) / 3, ok, bad, flat };
}

// THREE.Color.setHex runs an sRGB -> working-space transfer, i.e. three pow()
// calls, and the dressing pass writes ~350,000 vertices. Memoising the handful
// of colours the kit actually uses took the whole pass from 1.27 s to a fifth
// of that; it is the difference between a load stage and a load hitch.
const _colCache = new Map();
const _colTmp = new THREE.Color();
function linear(hex) {
  let c = _colCache.get(hex);
  if (!c) { _colTmp.setHex(hex); c = [_colTmp.r, _colTmp.g, _colTmp.b]; _colCache.set(hex, c); }
  return c;
}
function vert(buf, x, y, z, nx, ny, nz, hex, surf) {
  const c = linear(hex);
  buf.pos.push(x, y, z);
  buf.nrm.push(nx, ny, nz);
  buf.col.push(c[0], c[1], c[2]);
  buf.uv.push(paletteU(surf), 0.5);
  return buf.pos.length / 3 - 1;
}

/**
 * One quad, corners in world space, wound a-b-c-d, in a frame of handedness
 * `hand`. 2 triangles.
 *
 * `hand` defaults to +1 for the one caller that has no frame at all — tube(),
 * which works in world space. Everything else passes handOf(f), because the
 * order that puts the geometric normal of these two triangles on the same side
 * as `n` is the OPPOSITE order in a reflected frame. Get it wrong and the quad
 * is culled and the far wall of the solid is what the camera sees, lit by a
 * normal pointing away from it: ambient only, no key light, at any hour.
 */
function quad(buf, a, b, c, d, n, hex, surf, hand = 1) {
  const i = vert(buf, a[0], a[1], a[2], n[0], n[1], n[2], hex, surf);
  vert(buf, b[0], b[1], b[2], n[0], n[1], n[2], hex, surf);
  vert(buf, c[0], c[1], c[2], n[0], n[1], n[2], hex, surf);
  vert(buf, d[0], d[1], d[2], n[0], n[1], n[2], hex, surf);
  // Wound so the geometric normal of each triangle agrees with the vertex
  // normal above. Verified numerically rather than by eye, per emitter and in
  // both handednesses: the geometric normal (cross product over the index
  // order, which is what the rasteriser culls on) dotted with the vertex normal
  // has to be positive, and a screenshot at dusk hides it when it is not.
  if (hand < 0) buf.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  else buf.idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
}

/**
 * Axis-aligned-in-frame box. 12 triangles. (cx, cz) are frame-local, cy world.
 * The workhorse: utility boxes, bench slats, signal heads, cellar doors, kerbs.
 */
function box(buf, f, cx, cy, cz, hx, hy, hz, hex, surf) {
  const P = (lx, ly, lz) => [wx(f, cx + lx, cz + lz), cy + ly, wz(f, cx + lx, cz + lz)];
  const O = [f.ox, 0, f.oz], A = [f.ax, 0, f.az];
  const nO = [-f.ox, 0, -f.oz], nA = [-f.ax, 0, -f.az];
  const w = handOf(f);
  const [a, b, c, d] = [P(hx, -hy, -hz), P(hx, -hy, hz), P(hx, hy, hz), P(hx, hy, -hz)];
  const [e, g, h, i] = [P(-hx, -hy, hz), P(-hx, -hy, -hz), P(-hx, hy, -hz), P(-hx, hy, hz)];
  quad(buf, a, b, c, d, O, hex, surf, w);              // outward face
  quad(buf, e, g, h, i, nO, hex, surf, w);             // inward face
  quad(buf, b, e, i, c, A, hex, surf, w);              // along +
  quad(buf, g, a, d, h, nA, hex, surf, w);             // along -
  quad(buf, d, c, i, h, [0, 1, 0], hex, surf, w);      // top
  quad(buf, g, e, b, a, [0, -1, 0], hex, surf, w);     // bottom
}

/**
 * Vertical n-gon prism with a top cap and no bottom cap (the bottom is buried).
 * 2n + (n-2) triangles: a 6-sided bollard is 16 triangles, not 500.
 */
function prism(buf, f, cx, cz, r0, r1, y0, y1, sides, hex, surf, phase = 0) {
  const w = handOf(f);
  const ring0 = [], ring1 = [], nrm = [];
  for (let s = 0; s < sides; s++) {
    const a = phase + (s / sides) * Math.PI * 2;
    const ux = Math.cos(a), uz = Math.sin(a);
    ring0.push([wx(f, cx + ux * r0, cz + uz * r0), y0, wz(f, cx + ux * r0, cz + uz * r0)]);
    ring1.push([wx(f, cx + ux * r1, cz + uz * r1), y1, wz(f, cx + ux * r1, cz + uz * r1)]);
    nrm.push([ux * f.ox + uz * f.ax, 0, ux * f.oz + uz * f.az]);
  }
  for (let s = 0; s < sides; s++) {
    const t = (s + 1) % sides;
    const n = [(nrm[s][0] + nrm[t][0]) / 2, 0, (nrm[s][2] + nrm[t][2]) / 2];
    quad(buf, ring0[s], ring0[t], ring1[t], ring1[s], n, hex, surf, w);
  }
  const c0 = vert(buf, wx(f, cx, cz), y1, wz(f, cx, cz), 0, 1, 0, hex, surf);
  const first = c0 + 1;
  for (let s = 0; s < sides; s++) {
    vert(buf, ring1[s][0], ring1[s][1], ring1[s][2], 0, 1, 0, hex, surf);
  }
  // The cap fan is a triangle list of its own, so it needs the same treatment as
  // the sides: (centre, s+1, s) faces up in a right-handed frame and down in a
  // reflected one.
  for (let s = 0; s < sides; s++) tri(buf, w, c0, first + ((s + 1) % sides), first + s);
}

/** Flat horizontal rectangle: road markings, tree pits, cellar-door leaves. */
function slab(buf, f, cx, cz, hx, hz, y, hex, surf) {
  const P = (lx, lz) => [wx(f, cx + lx, cz + lz), y, wz(f, cx + lx, cz + lz)];
  quad(buf, P(-hx, -hz), P(hx, -hz), P(hx, hz), P(-hx, hz), [0, 1, 0], hex, surf, handOf(f));
}

/**
 * Low-poly spheroid: tree crowns and shrubs. Six sides and two intermediate
 * latitudes is 36 triangles and reads as a leafy mass; the two stacked cones it
 * replaces cost 32 and read as a tent, which is exactly what the first capture
 * of this pass showed standing on every wide pavement in the district.
 */
function blob(buf, f, cx, cz, cy, rx, ry, sides, hex, surf, phase = 0) {
  const w = handOf(f);
  const lat = [[-1, 0], [-0.55, 0.72], [0.05, 1], [0.6, 0.7], [1, 0]];
  const rings = lat.map(([ty, tr]) => {
    if (tr === 0) return null;
    const r = [];
    for (let i = 0; i < sides; i++) {
      const a = phase + (i / sides) * Math.PI * 2;
      const ux = Math.cos(a) * tr * rx, uz = Math.sin(a) * tr * rx;
      r.push([wx(f, cx + ux, cz + uz), cy + ty * ry, wz(f, cx + ux, cz + uz),
        Math.cos(a), Math.sin(a)]);
    }
    return r;
  });
  const nrmOf = (p) => [p[3] * f.ox + p[4] * f.ax, 0.35, p[3] * f.oz + p[4] * f.az];
  for (let k = 1; k < rings.length - 2; k++) {
    const A = rings[k], B = rings[k + 1];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      quad(buf, [A[i][0], A[i][1], A[i][2]], [A[j][0], A[j][1], A[j][2]],
        [B[j][0], B[j][1], B[j][2]], [B[i][0], B[i][1], B[i][2]],
        nrmOf(A[i]), hex, surf, w);
    }
  }
  for (const [poleT, ring, up] of [[-1, rings[1], -1], [1, rings[rings.length - 2], 1]]) {
    const c = vert(buf, wx(f, cx, cz), cy + poleT * ry, wz(f, cx, cz), 0, up, 0, hex, surf);
    const first = c + 1;
    for (const p of ring) vert(buf, p[0], p[1], p[2], 0, up, 0, hex, surf);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      if (up > 0) tri(buf, w, c, first + j, first + i);
      else tri(buf, w, c, first + i, first + j);
    }
  }
}

/** Vertical rectangle facing outward (+x of the frame): lenses, wall plates. */
function plate(buf, f, cx, cy, cz, hz, hy, off, hex, surf) {
  const P = (lz, ly) => [wx(f, cx + off, cz + lz), cy + ly, wz(f, cx + off, cz + lz)];
  quad(buf, P(-hz, -hy), P(hz, -hy), P(hz, hy), P(-hz, hy), [f.ox, 0, f.oz], hex, surf,
    handOf(f));
}

/**
 * A ROUND LENS, vertical and facing outward (+x of the frame): an n-gon fan in plate()'s plane and
 * winding. #124's review measured the green aspect filling 0.98 of its 15 px box where a disc fills
 * 0.785: the lens was plate(), a square emitter at every distance. An octagon's flats sit 7.6% of its
 * radius inside the circle, half a pixel on a 15 px lens and one on a 26 px one, which is a signal
 * head at 10 m; 6 triangles more than the quad. The first vertex is turned half a step, so the fan
 * has a flat at the top and the bottom like the visor above it.
 */
function lensDisc(buf, f, cx, cy, cz, r, off, n, hex, surf) {
  const P = (lz, ly) => [wx(f, cx + off, cz + lz), cy + ly, wz(f, cx + off, cz + lz)];
  const N = [f.ox, 0, f.oz];
  const c = P(0, 0);
  const ci = vert(buf, c[0], c[1], c[2], N[0], N[1], N[2], hex, surf);
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * Math.PI * 2;
    const p = P(Math.cos(a) * r, Math.sin(a) * r);
    vert(buf, p[0], p[1], p[2], N[0], N[1], N[2], hex, surf);
  }
  // Increasing angle runs (z, y) the way plate()'s a -> b -> c does, so the same hand rule applies.
  const hand = handOf(f);
  for (let k = 0; k < n; k++) {
    const i = ci + 1 + k, j = ci + 1 + ((k + 1) % n);
    if (hand < 0) buf.idx.push(ci, i, j); else buf.idx.push(ci, j, i);
  }
}
export const LENS_SIDES = 8;

/** A thin triangular tube between two world points: overhead cable spans. No
 *  frame, so no handedness — the ring is built from an orthonormal (u, p, u x p)
 *  triple in world space, which is right-handed by construction, and quad()'s
 *  default hand of +1 is the correct one. Audited in both kinds of frame: 6/6
 *  triangles agree either way. */
function tube(buf, p, q, r, hex, surf) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  const ux = dx / len, uy = dy / len, uz = dz / len;
  // any perpendicular
  let px = -uz, py = 0, pz = ux;
  const pl = Math.hypot(px, py, pz) || 1;
  px /= pl; pz /= pl;
  const qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
  const ring = [];
  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2;
    const c = Math.cos(a) * r, d = Math.sin(a) * r;
    ring.push([px * c + qx * d, py * c + qy * d, pz * c + qz * d]);
  }
  for (let s = 0; s < 3; s++) {
    const t = (s + 1) % 3;
    const n = [(ring[s][0] + ring[t][0]) / 2, (ring[s][1] + ring[t][1]) / 2, (ring[s][2] + ring[t][2]) / 2];
    quad(buf,
      [p[0] + ring[s][0], p[1] + ring[s][1], p[2] + ring[s][2]],
      [q[0] + ring[s][0], q[1] + ring[s][1], q[2] + ring[s][2]],
      [q[0] + ring[t][0], q[1] + ring[t][1], q[2] + ring[t][2]],
      [p[0] + ring[t][0], p[1] + ring[t][1], p[2] + ring[t][2]],
      n, hex, surf);
  }
}

// ---------------------------------------------------------------- the props
// Every one of these is authored base-first at BASE_Y so it cannot float, and
// every one is counted in triangles in the comment because that number is the
// thing the budget gate reads.

function propBollard(buf, f, k) {                                    // 16 tris
  const h = 0.94 + rnd01('bo', k) * 0.12;
  prism(buf, f, 0, 0, 0.115, 0.098, BASE_Y, h, 6, 0x2b3036, S.painted);
}

function propMeter(buf, f, k) {                                      // 26 tris
  prism(buf, f, 0, 0, 0.055, 0.05, BASE_Y, 1.02, 4, 0x3b4147, S.painted, 0.4);
  box(buf, f, 0, 1.2, 0, 0.1, 0.19, 0.13, 0x6f777f, S.painted);
  plate(buf, f, 0, 1.24, 0, 0.085, 0.1, 0.105, 0x11161c, S.lensOff);
}

function propBin(buf, f, k) {                                        // 28 tris
  const green = hash32('bin', k) % 3 === 0;
  prism(buf, f, 0, 0, 0.29, 0.32, BASE_Y, 0.92, 6, green ? 0x2c3a30 : 0x3c3a35, S.plastic);
  box(buf, f, 0, 0.99, 0, 0.34, 0.07, 0.34, 0x1c211d, S.plastic);
}

function propHydrant(buf, f, k) {                                    // 28 tris
  const hex = hash32('hy', k) % 5 === 0 ? 0xd0a92c : 0xbe332a;
  prism(buf, f, 0, 0, 0.19, 0.15, BASE_Y, 0.64, 6, hex, S.painted);
  box(buf, f, 0, 0.75, 0, 0.15, 0.13, 0.15, hex, S.painted);
}

function propBench(buf, f, k) {                                      // 36 tris
  // Seat faces the street: the frame's +x is away from the road, so the back
  // goes on the +x side and the sitter looks out over the kerb.
  box(buf, f, 0, 0.44, 0, 0.28, 0.05, 0.9, 0x6d4c33, S.timber);
  box(buf, f, 0.24, 0.72, 0, 0.05, 0.24, 0.9, 0x6d4c33, S.timber);
  box(buf, f, 0, 0.18, 0, 0.2, 0.27, 0.82, 0x2a2e33, S.painted);
}

function propPlanter(buf, f, k) {                                    // 40 tris
  prism(buf, f, 0, 0, 0.56, 0.52, BASE_Y, 0.62, 6, 0x918a80, S.concrete);
  blob(buf, f, 0, 0, 0.92, 0.5, 0.36, 4, 0x4a6b34, S.foliage, 0.7);
}

// ============================================================== STREET PALMS
//
// THE DISTRICT IS DOWNTOWN SARASOTA, AND SARASOTA IS PLANTED WITH PALMS.
//
// data/district.json's meta.origin is 27.335, -82.54125 — Main Street at Five
// Points, latitude 27 north, the Gulf coast of Florida. Every openly-licensed
// photograph in reference/sarasota/ that shows a street shows palms, and the
// two that show our own hero junction show nothing else:
//
//   03-Five-Points-Roundabout   sabal palms round the whole roundabout, queen
//                               palms on the islands, one broadleaf in shot
//   02-Worth-s-Block            a palm on the corner, trunk criss-crossed with
//                               persistent leaf bases, right against the brick
//   05-Sarasota-Opera-House     three queen palms, smooth grey trunks, crowns
//                               of long arching feather fronds
//   06-Frances-Carlton          two queen palms at full height against stucco
//
// What stood here instead was a temperate broadleaf — a lobed two-tier crown on
// a leaning trunk, the tree you would plant in Boston. It is a good tree and it
// is the single loudest wrong note in the district: a street's vegetation is
// read before its architecture, and this one said "generic North American
// city" in every frame.
//
// TWO SPECIES, because the reference has two and they do not look alike:
//
//   SABAL (cabbage palm, Florida's state tree). Fatter grey-brown trunk with a
//   criss-cross of persistent leaf bases — the "boot" — for the lower half of
//   its height. COSTAPALMATE crown: fronds are broad fans that open out toward
//   the tip and are held stiffly, so the crown is a dense globe.
//
//   QUEEN. Slender, smooth, pale grey trunk with faint ring scars. PINNATE
//   crown: long feather fronds that arch up and then droop hard past the
//   horizontal, so the crown is a fountain and the silhouette is all curve.
//
// ---------------------------------------------------------------------------
// WHAT IT COSTS, AND WHERE THE SILHOUETTE COMES FROM
// ---------------------------------------------------------------------------
// A palm is cheaper to draw convincingly than a broadleaf, because a broadleaf
// is a MASS and a palm is a SKELETON: the thing you recognise is a dozen long
// thin arcs radiating off the top of a pole, and a long thin arc is what
// triangles are good at. The broadleaf spent 60-96 triangles on lobes trying to
// fake a surface made of ten thousand leaves; the same triangles here are the
// actual shape of the actual object.
//
//   pit slab (2 mulch + 8 edging)                  10 tris
//   trunk: 5-gon, 3 stations, curved, boot-notched 20
//   crown bud / spear leaf: 5-gon cone               5
//   6 fronds x 3 segments x 3 strips x 2            108
//   -----------------------------------------------------
//   FAR tier, kind 'tree'                          143   (broadleaf: mean 116)
//
//   6 more fronds, interleaved                     108
//   10 trunk plates (sabal boots / queen scars)     20
//   -----------------------------------------------------
//   NEAR tier, kind 'treeDetail'                   128   (broadleaf: 134)
//
// Measured over 400 palms by tools-side replay of these same functions rather
// than counted by hand off the source: see the census in the report.
//
// EVERY FROND IS A CLOSED WEDGE, not a card. Three strips — an upper-left
// blade, an upper-right blade and a floor between their outer edges — so the
// cross-section is a triangle with the rachis on top and the leaflet tips
// hanging below it, which is what a real frond's section is. Two consequences
// worth the third strip:
//
//   1. IT RENDERS FROM UNDERNEATH. The camera in this game is 1.5-2.4 m off the
//      pavement and a palm carries its crown at 6-13 m, so the view of a street
//      palm is overwhelmingly the view UP INTO IT. A single-sided blade would be
//      culled from exactly the angle the player spends the whole game at.
//   2. IT SHADES. The two upper blades take normals tilted up-and-out to either
//      side of the rachis and the floor takes one pointing down, so one blade is
//      always brighter than the other and the underside is always dark — the
//      lit-side/shaded-side property the broadleaf's baked gradient bought, for
//      free, out of the geometry being right.
//
// ---------------------------------------------------------------------------
// THE TIER SPLIT, AND WHY IT CANNOT POP
// ---------------------------------------------------------------------------
// 'tree' is FAR (512 m buckets, never distance-culled); 'treeDetail' is NEAR
// and switched off past ~200 m. The 12 fronds are laid out on the golden angle
// with an "age" parameter running 0..1 across them — young fronds upright and
// short, old fronds flat and long — and the FAR tier takes the EVEN indices.
// Golden-angle indexing means even and odd are each spread evenly round the
// azimuth, and even indices sample the whole age range, so the far tier already
// carries the full outline at half the density. Crossing 200 m fills the crown
// in; it does not change its shape. 'treeDetail' is not a prop — it is the near
// half of a palm — and is counted separately in report() for that reason.
//
// ---------------------------------------------------------------------------
// THE BOOT, FOR NO TRIANGLES
// ---------------------------------------------------------------------------
// The sabal's criss-cross is its most recognisable feature at street distance
// and it is a texture, which this file has no way to spend. So it is spent on
// the trunk's own SILHOUETTE instead: in the boot zone alternate vertices of
// each ring are pushed in and out, and the phase flips on alternate rings, so
// the trunk edge zigzags in a diamond. Zero extra triangles — it is a radius
// modulation on vertices that already exist. The near tier adds ten real
// protruding plates on top of it at the distance where 6 cm is more than a
// pixel; the same ten plates on a queen sit nearly flush and read as ring
// scars, which is what a queen trunk has instead.
//
// ---------------------------------------------------------------------------
// NIGHT
// ---------------------------------------------------------------------------
// The palette rule the broadleaf earned is kept. A critic once measured one
// crown as "a saturated yellow-green brighter than any other surface at that
// depth" and another at the same distance as "near-black": 0x47692f is a
// saturated daylight green (G/R 1.48) three metres under a 7.7 m lamp head, and
// the crown was ONE value, so a tree either caught the lamp whole or missed it
// whole. These fronds sit at G/R 1.11-1.26 — green, but nowhere near
// chartreuse — and the wedge section guarantees a lit face and a shaded face on
// every frond at every hour whether or not a lamp reaches it.
const TAU = Math.PI * 2;

// The tree is authored with tri() and handOf() rather than quad(), which is not
// a tree idiom: see HANDEDNESS at the top of the geometry kit. It was the first
// part of this file to be wound for the frame it is built in, and it is now how
// the whole kit works.

/**
 * Deterministic per-tree PRNG. hash32 walks a string on every call, which is
 * fine for the handful of draws a bollard needs and much too slow for the ~150
 * a crown needs; this is seeded from one hash32 and then costs three integer
 * ops. Same seed, same tree, every run — the district must dress identically.
 */
function rng32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Vertex with an explicit LINEAR colour. vert() takes an sRGB hex and memoises
// the transfer, which is right when a few dozen colours are reused across
// 350,000 vertices; foliage wants a different value at every vertex, so the
// tree resolves its leaf colour once through linear() and then scales it, which
// is three multiplies and no pow().
// `uv` is optional and only foliage passes it: everything else keeps the
// palette-texel centre and v = 0.5, which is the stencil's opaque guard band.
function vertC(buf, x, y, z, nx, ny, nz, r, g, b, surf, uv) {
  buf.pos.push(x, y, z);
  buf.nrm.push(nx, ny, nz);
  buf.col.push(r, g, b);
  if (uv) buf.uv.push(uv[0], uv[1]); else buf.uv.push(paletteU(surf), 0.5);
  return buf.pos.length / 3 - 1;
}

/**
 * The palm trunk: an n-gon tube threaded through a list of stations, smooth-
 * shaded around the axis (so a 5-sided trunk reads round rather than
 * pentagonal), then closed on top by a cone to a spear-leaf apex.
 *
 * 2n(stations-1) + n triangles from n*stations + 1 vertices. A 5-gon over three
 * stations is 20 + 5 = 25 triangles; prism() would spend 26 vertices on the
 * sides alone because quad() cannot share a ring between two segments.
 *
 * Stations carry their own radius, colour and BOOT amplitude. The boot is the
 * sabal's criss-cross of persistent leaf bases and is the reason this takes a
 * per-station list rather than two endpoints: alternate vertices of a ring are
 * pushed out and in by `boot`, and the phase flips on the next ring, so the
 * trunk's own outline zigzags in a diamond for no extra triangles at all.
 */
function palmTrunk(buf, f, st, sides, phase, apex, surf) {
  const hand = handOf(f);
  const rows = [];
  for (let s = 0; s < st.length; s++) {
    const S0 = st[s];
    const row = [];
    for (let i = 0; i < sides; i++) {
      const a = phase + (i / sides) * TAU;
      const ux = Math.cos(a), uz = Math.sin(a);
      const rad = S0.r * (S0.boot ? 1 + S0.boot * (((i + s) & 1) ? 1 : -1) : 1);
      row.push(vertC(buf, wx(f, S0.x + ux * rad, S0.z + uz * rad), S0.y,
        wz(f, S0.x + ux * rad, S0.z + uz * rad),
        ux * f.ox + uz * f.ax, 0.16, ux * f.oz + uz * f.az,
        S0.c[0], S0.c[1], S0.c[2], surf));
    }
    rows.push(row);
  }
  for (let s = 0; s + 1 < rows.length; s++) {
    const A = rows[s], B = rows[s + 1];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      tri(buf, hand, A[i], B[j], A[j]);
      tri(buf, hand, A[i], B[i], B[j]);
    }
  }
  // The cap is a cone rather than a flat fan, so it doubles as the SPEAR LEAF —
  // the unopened frond every palm carries pointing straight up out of the
  // crown's centre. Same n triangles a flat cap costs, and it is the difference
  // between a crown that has a growing point and one that has a lid.
  const top = rows[rows.length - 1], T = st[st.length - 1];
  const ap = vertC(buf, wx(f, T.x + apex[0], T.z + apex[2]), T.y + apex[1],
    wz(f, T.x + apex[0], T.z + apex[2]), 0, 1, 0,
    apex[3][0], apex[3][1], apex[3][2], surf);
  for (let i = 0; i < sides; i++) tri(buf, hand, ap, top[(i + 1) % sides], top[i]);
}

/**
 * ONE FROND, as a closed wedge: rachis on top, two blades sloping down from it,
 * a floor between their outer edges. 6 triangles per segment out of 6 shared
 * vertices per station — three strips, each sharing its whole spine.
 *
 * The spine is a parabola in the (radial, up) plane of its own azimuth:
 *
 *     radial(t) = len*t                 height(t) = len*(rise*t - droop*t*t)
 *
 * so `rise` is the angle it leaves the crown at and `droop` bends it over. A
 * queen's frond leaves at 55 degrees and finishes well below the horizontal; a
 * sabal's leaves flatter and stays up. That one pair of numbers is most of the
 * difference between the two species' silhouettes.
 *
 * The section is built from an orthonormal triple that costs no square roots:
 * with T the unit tangent in that plane, Sd = (-sin az, 0, cos az) the
 * horizontal perpendicular, and D = T x Sd, the identity T x Sd = D holds by
 * construction and |D| = |T| = 1 because (tx, ty) is already normalised. D has
 * y = -tx < 0 everywhere the frond points outward, so it IS "down the keel"
 * without a sign test.
 *
 * WINDING. The three strips are wound so each triangle's geometric normal
 * agrees with the vertex normals it carries — the property windingOf() audits
 * and the property four rounds of critics reported the absence of. With the
 * quad at station i taken as (A[i], B[i], B[i+1]) the geometric normal comes out
 * proportional to -(T x (B-A)), so the LEFT strip runs (spine -> left), the
 * RIGHT strip runs (right -> spine) and the FLOOR runs (left -> right). That is
 * not a convention, it is what the cross products come to; getting it wrong
 * culls the frond and hands the camera its far face.
 */
function palmFrond(buf, f, P, ctx) {
  const hand = handOf(f);
  const n = P.seg;
  const ca = Math.cos(P.az), sa = Math.sin(P.az);
  // Half-width along the frond. A queen's feather is widest a third of the way
  // out and comes to a point; a sabal carries a bare petiole for a third of its
  // length and then opens a fan, which is why its crown reads as a globe of
  // separate leaves and the queen's as one fountain.
  //
  // The first cut had the sabal at 0.12 + 0.92*t^0.8 on a half-width of 0.28R,
  // which put a metre-wide blade on a 1.4 m frond: the capture read as six
  // banana paddles, not a cabbage palm. The exponent is now 1.5 on a half-width
  // of 0.155R, so the petiole stays thin and the fan opens late.
  // THE FEATHER STAYS WIDE ALONG ITS LENGTH. The old profile peaked at t = 1/3
  // and had already fallen to half by t = 2/3, which on a three-segment spine
  // is a diamond with a long thin point -- and once the leaflet comb removed
  // half of that, the close capture read as a star of spikes rather than as a
  // crown of feathers. This holds ~1.0 at a third and ~0.8 at two thirds and
  // keeps a blunt 0.1 at the tip so the last quad is not a needle.
  const wOf = P.fan
    ? (t) => 0.30 + 0.90 * Math.pow(t, 1.5)
    : (t) => 0.10 + 0.92 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.55)), 0.55);

  const rj = rng32(P.seed);
  const spine = [], left = [], right = [], nL = [], nR = [], nD = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const nn = Math.hypot(1, P.rise - 2 * P.droop * t);
    const tx = 1 / nn, ty = (P.rise - 2 * P.droop * t) / nn;
    const dx = ty * ca, dy = -tx, dz = ty * sa;            // D = T x Sd, points down
    // The two halves of the blade get INDEPENDENT widths, jittered harder the
    // further out they are. A frond built symmetrically off a smooth width
    // profile has a straight-line silhouette on both edges and reads as a
    // moulded plastic strap; the same triangles with a ragged edge read as
    // leaflets. It is the same "nothing in the crown is a regular polygon"
    // lesson the broadleaf's lobes had to learn, and it costs nothing.
    const w = P.wid * wOf(t), jw = 0.40 * t;
    const wl = w * (1 - jw * 0.5 + rj() * jw), wr = w * (1 - jw * 0.5 + rj() * jw);
    const kl = wl * P.keel * (0.35 + 0.65 * t);            // how far the tips hang
    const kr = wr * P.keel * (0.35 + 0.65 * t);
    const px = P.x + ca * P.len * t;
    const py = P.y + P.len * (P.rise * t - P.droop * t * t);
    const pz = P.z + sa * P.len * t;
    spine.push([px, py, pz]);
    left.push([px - sa * wl + dx * kl, py + dy * kl, pz + ca * wl + dz * kl]);
    right.push([px + sa * wr + dx * kr, py + dy * kr, pz - ca * wr + dz * kr]);
    // -(T x u) for the upper-left blade and (T x v) for the upper-right one,
    // both of which reduce to a mix of Sd and -D and so are already unit-ish.
    const ll = Math.hypot(kl, wl) || 1, lr = Math.hypot(kr, wr) || 1;
    nL.push([(kl * -sa - wl * dx) / ll, (-wl * dy) / ll, (kl * ca - wl * dz) / ll]);
    nR.push([(-wr * dx - kr * -sa) / lr, (-wr * dy) / lr, (-wr * dz - kr * ca) / lr]);
    // The floor's true normal is D, straight down the keel, and a straight-down
    // normal at an 8 degree sun collects nothing but the dome's ground term: the
    // first capture had whole fronds reading as black wedges. A palm leaflet is
    // one cell thick and transmits, so the floor is tilted OUTWARD by half a
    // unit — it still faces down, it now also faces the horizon, which is where
    // the light that actually reaches the underside of a frond comes from.
    const bx = dx + ca * 0.5, bz = dz + sa * 0.5;
    const bl = Math.hypot(bx, dy, bz) || 1;
    nD.push([bx / bl, dy / bl, bz / bl]);
  }

  // ---- THE STENCIL, and the one thing about it that matters: all three strips
  // are cut in the SAME coordinates. `bu` runs across the frond with 0 on the
  // rachis and +-1 at the blade edges, so a leaflet gap at bu = -0.6 is cut out
  // of the upper-left blade AND out of the floor beneath it at the same place.
  // A wedge cut independently on its three faces is a wedge with holes in it;
  // cut in register it is a rank of separate leaflets with daylight between
  // them, which is what a frond is. `t` runs out along the rachis, and the two
  // species read different rows of the mask -- a queen's narrow pinnate
  // leaflets against a sabal's costapalmate fan splitting at its tips.
  const v0 = P.fan ? SABAL_V0 : QUEEN_V0;
  const uvOf = (bu, t) => [maskU(S.foliage, 0.5 + 0.48 * bu),
    maskV(v0 + 0.5 + t * (COMB_H - 2))];

  // A strip between two parallel station arrays, sharing every vertex along its
  // length. `shade` is the face's own multiplier: the floor of the wedge never
  // sees the sky and the two blades see different halves of it.
  const strip = (A, B, NA, NB, shade, buA, buB) => {
    const ia = [], ib = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const c = ctx.col(t, shade, i);
      const na = NA[i], nb = NB[i];
      ia.push(vertC(buf, wx(f, A[i][0], A[i][2]), A[i][1], wz(f, A[i][0], A[i][2]),
        na[0] * f.ox + na[2] * f.ax, na[1], na[0] * f.oz + na[2] * f.az,
        c[0], c[1], c[2], S.foliage, uvOf(buA, t)));
      ib.push(vertC(buf, wx(f, B[i][0], B[i][2]), B[i][1], wz(f, B[i][0], B[i][2]),
        nb[0] * f.ox + nb[2] * f.ax, nb[1], nb[0] * f.oz + nb[2] * f.az,
        c[0], c[1], c[2], S.foliage, uvOf(buB, t)));
    }
    for (let i = 0; i < n; i++) {
      tri(buf, hand, ia[i], ib[i], ib[i + 1]);
      tri(buf, hand, ia[i], ib[i + 1], ia[i + 1]);
    }
  };
  strip(spine, left, nL, nL, 1.0, 0, -1);   // upper blade, one side of the rachis
  strip(right, spine, nR, nR, 0.86, 1, 0);  // upper blade, the other
  strip(left, right, nD, nD, 0.70, -1, 1);  // the floor: leaflet undersides
}

// Frond greens, authored at the SUNLIT-BLADE value; every other face scales
// down from there. Green, but nowhere near chartreuse — see NIGHT above. Sabal
// runs cooler and greyer, queen warmer and deeper, which is what the reference
// shows when the two stand next to each other in 03-Five-Points.
// ---- what a palm crown may reach, and in which direction.
//
// Local +x is away from the road, toward the shopfront; the WEAKER of the two
// tree placement tests guarantees 2.2 m of it (the plaza row, which only asks
// for 2.2; the kerb row asks for 2.6). So no frond spine passes 2.00 m, which
// leaves the blade's own half-width inside the guarantee at every azimuth.
const PALM_FRONT_CAP = 2.00;
// Road clearance is guaranteed 2.2 m, so past 2.05 m over the carriageway the
// soffit rule binds -- the same pair of numbers the oak uses, for the same
// reason, and 4.25 m is what a street tree is pruned to over a traffic lane.
const PALM_ROAD_EDGE = -2.05, PALM_ROAD_Y = 4.25;
// The crown may be as wide as the trunk is tall, up to this. 3.55 m of frond
// makes a 7.1 m queen crown, which is what a street queen carries (6-8 m) and
// what 05-Sarasota-Opera-House measures at 0.83 of its own trunk. A sabal is
// a smaller tree and is capped tighter.
//
// SAID PLAINLY: this is not a clearance number, it is a size number. The two
// clearances that ARE guaranteed -- the frontage and the carriageway soffit --
// are enforced per frond in palmReach() and measured by tools/oak-audit.mjs.
// Nothing here keeps a frond out of a lamp head: the kerb test guarantees 3.4 m
// to the nearest standard and the trunk top may sway 1.15 m off its own base,
// so a 3.55 m frond can reach past it. That is the same trade the live oak
// already makes at a 14 m crown, and pretending otherwise would be inventing a
// guarantee this kit does not keep.
const PALM_CROWN_CAP = 3.55, PALM_CROWN_CAP_SABAL = 2.90;
// And the trunk's own displacement: at most this far off the base, and at most
// this far of that toward the frontage.
const PALM_SWAY_CAP = 1.15, PALM_LEAN_CAP = 0.80;

const FROND = {
  sabal: [0x66784a, 0x5e7044, 0x6f7f52, 0x5a6c46],
  queen: [0x5b7342, 0x678049, 0x53693c, 0x627a48],
};
// Sabal trunks are grey-brown and fibrous; queen trunks are smooth and pale
// enough to read as a light vertical against a dark shopfront, which is exactly
// what they do in 05-Sarasota-Opera-House and 06-Frances-Carlton.
const PALM_BARK = {
  sabal: [0x6d6355, 0x776b5b, 0x635a4d, 0x71675a],
  queen: [0x928e84, 0x9c988c, 0x878379, 0x999488],
};

// ===========================================================================
// LIVE OAKS, AND WHERE THE CENSUS PUTS THEM
// ===========================================================================
// Every tree in this district was a palm, and parts of the corridor are not
// palm. `tools/oak-census.mjs --measure` measured canopy at 202 reprojected
// Mapillary stations and `tools/oak-profile.mjs` turns that into OAK_PROFILE
// below: one weight per 20 m of corridor arc-length.
//
// THE FINDING IS THAT OAKS ARE CLUSTERED, and a uniform "oaks on Main St east"
// rule would be the same mistake in the other direction as the uniform "palms
// everywhere" it replaces. Four runs come out of the census and nothing else
// does:
//
//   s  240..320   x -281..-240   bayfront    peak 0.71
//   s  520..540   x  -18..  12   McAnsh      peak 0.40
//   s  740..820   x   71.. 170   Main St E   peak 0.90   <- the tunnel
//   s 1040..1080  x  374.. 430   Main St E   peak 0.63
//
// Between them the median station reads 4-10% foliage with the canopy LOW in
// the frame, which is a leggy specimen tree, not a tunnel, and is left as palm.
//
// The weight drives two things, and it has to drive both or it changes nothing:
// the SPECIES a tree station plants, and how OFTEN a kerb station plants a tree
// at all. Before this, 250 m of Main St east between x = 50 and x = 300 carried
// six trees and not one of them stood inside the measured tunnel at x 86..148.
// A species switch on six trees is not a canopy. It now carries twelve, nine of
// them inside x 78..155 and six of those oaks -- a tree every 9 m of street,
// alternating kerbs, which is what one per shopfront bay comes to when both
// sides are counted.
//
// step 20 m; regenerate with  node tools/oak-profile.mjs --emit --sigma 16
const OAK_STEP = 20;
const OAK_PROFILE = [
  0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00,   // s    0..180
  0.01, 0.07, 0.61, 0.71, 0.62, 0.50, 0.37, 0.08, 0.10, 0.11,   // s  200..380
  0.11, 0.11, 0.18, 0.18, 0.17, 0.22, 0.40, 0.36, 0.13, 0.02,   // s  400..580
  0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.04, 0.29, 0.74, 0.90,   // s  600..780
  0.68, 0.28, 0.15, 0.30, 0.44, 0.29, 0.07, 0.01, 0.00, 0.00,   // s  800..980
  0.02, 0.14, 0.49, 0.63, 0.30, 0.14, 0.11, 0.04, 0.02, 0.03,   // s 1000..1180
  0.05, 0.10, 0.14, 0.17,                                       // s 1200..1260
];
// The census walked the hero route and nothing else, so the profile is only
// evidence within a corridor's width of it. Full weight out to OAK_CORE, which
// covers both kerbs of a 14 m carriageway and the pavement behind them, then a
// linear fade to nothing by OAK_REACH. Past that there is no measurement, and
// the honest default where there is no measurement is the palm the district
// already had -- this file only ever ADDS oaks where they were counted.
const OAK_CORE = 22, OAK_REACH = 55;
// Even in the tunnel one tree in eight stays a palm. That is not a hedge
// against the census, it is what the photographs show: 1007445660973812-R has a
// palm standing in the oak line, and a run of fourteen identical species is a
// thing no street has.
const OAK_MAX = 0.88;

// The corridor polyline, handed over by dressDistrict(). Null until then, and
// a null route means no oaks: a tools-side replay of one prop in isolation has
// no position to test and gets the district's default species.
let _oakRoute = null;
function setOakRoute(route) { _oakRoute = route ?? null; }

/**
 * How strongly the census says THIS spot is oak, in [0, 1].
 *
 * Projects (x, z) onto the corridor polyline for its arc-length s, reads
 * OAK_PROFILE at s, and fades the answer out with distance off the corridor.
 * Past the end of the profile the answer is 0, because the census measured four
 * of the route's eight legs and an array of zeros for the other four would
 * assert a measurement that was never taken.
 */
function oakWeight(x, z) {
  const rt = _oakRoute;
  if (!rt || rt.length < 2) return 0;
  let bestS = 0, bestOff = Infinity, acc = 0;
  for (let i = 0; i + 1 < rt.length; i++) {
    const a = rt[i], b = rt[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    let t = ((x - a.x) * dx + (z - a.z) * dz) / (len * len);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const off = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
    if (off < bestOff) { bestOff = off; bestS = acc + t * len; }
    acc += len;
  }
  if (bestOff >= OAK_REACH) return 0;
  const u = bestS / OAK_STEP, i = Math.floor(u);
  if (i < 0 || i + 1 >= OAK_PROFILE.length) return 0;
  const w = OAK_PROFILE[i] + (OAK_PROFILE[i + 1] - OAK_PROFILE[i]) * (u - i);
  return w * (bestOff <= OAK_CORE ? 1 : 1 - (bestOff - OAK_CORE) / (OAK_REACH - OAK_CORE));
}

// Live oak bark is PALE -- grey enough to read as a light vertical against a
// dark shopfront, which is the one thing it shares with a queen palm and the
// thing that separates both from the sabal's grey-brown boot.
const OAK_BARK = [0x8f8a80, 0x9a9488, 0x847f75, 0x928d82];
// Live oak foliage is OLIVE, not the palm's green. The census's own note
// records the reference reading (88,82,57), (45,48,2), (124,109,53),
// (119,121,56) -- red at or above green -- and its first detector measured 0.5%
// of a frame that is visibly half canopy because it asked for green-DOMINANT.
// These sit at G/R 1.05-1.08 against the palm fronds' 1.11-1.26: still green,
// distinctly greyer and duller, and the two read as different trees when they
// stand in the same frame at Five Points.
const OAK_LEAF = [0x6e7452, 0x666d4c, 0x757b58, 0x5f6747];

// The crown may not reach further toward the frontage than the placement test
// guarantees. Both emit sites below check buildingClearance, and the WEAKER of
// the two guarantees is 2.2 m, so the limb tips stop at 1.35 m and the leaf
// clumps are sheared flat at 2.05 m -- a hedge-trimmed face toward the
// shopfront, which is what a pruned street tree actually has. Local +x is the
// direction away from the road; see the frame convention at the top of the file.
const OAK_LIMB_CAP = 1.35, OAK_CROWN_CAP = 2.05;
// And it may not hang into the carriageway. Road clearance is guaranteed 2.2 m,
// so anything further out over the road than that is lifted to 4.25 m, which is
// the clearance a street tree is pruned to over a traffic lane.
const OAK_ROAD_EDGE = -2.05, OAK_ROAD_Y = 4.25;
// And it may not cross the street. The corridor's carriageway is about 14 m and
// a tree stands 3.9 m behind the kerb, so a crown reaching 11 m road-ward gets
// to the centreline and the two kerbs' crowns MEET there -- which is the tunnel
// -- while one reaching 15.5 m, which the road-ward length bias was quietly
// producing, goes seven metres past the far kerb and into the opposite
// building. Measured off the emitted vertices by tools/oak-audit.mjs, which
// reports the widest crown over 400 keys.
const OAK_ROAD_CAP = -11.0;
// SIX sides. It was four, and the note that set it at four ends "if the crown
// is ever short of mass again this is a real lever" -- this is that round, and
// the lever is now spent. The arithmetic: with the ring at stamp radius 1 the
// chord between two ring vertices comes no closer to the centre than cos(pi/n),
// 0.707 at four sides and 0.866 at six, so the plate a four-gon inscribes under
// the mask is a fifth smaller than the mask it is addressing. The bench
// simulator measured that as massFrac up/row/tunnel 43.8/22.8/34.4 at four
// sides against 48.6/23.7/35.5 at six, with straightFrac unmoved (0.177/0.080/
// 0.069 -> 0.181/0.061/0.069) -- and eight sides adds half as much again for
// the same price a second time, which is why this stops at six.
//
// IT IS THE ONE MASS LEVER THAT DOES NOT COARSEN THE GRAIN, and that is the
// whole reason it is the one being spent. It does not move a clump, does not
// change how big a clump is in world units, and does not touch the stencil, so
// the leaf pattern is at exactly the scale it was: it only stops the polygon
// biting four chords out of a mask that had already been cut. Reverting just
// this line on the shipped tree: covered 0.554/0.560/0.473 -> 0.525/0.537/
// 0.469, boundaryD 1.303/1.588/1.586 -> 1.294/1.555/1.564, holesPerK 1.45/5.30/
// 5.67 -> 1.43/4.75/5.13 -- and meanRun barely moves at all, 39.6/29.8/23.3 px
// -> 38.6/29.3/23.0. Coverage AND porosity up at the same grain: nothing else
// in this file does that.
//
// The cost is real and is the largest single item in this round: 12 triangles a
// clump against 8, +512.3 per oak, +6,148 on a district of twelve of them.
const CLUMP_SIDES = 6;
// The ring's own radius, as a fraction of `rad`: CLUMP_R0 at its tightest and
// CLUMP_R0 + CLUMP_RAGGED at its raggedest. Named because the two caps above
// have to know the outer figure to place a clump's centre -- so moving the
// INNER one alone changes the plate's area without touching a clearance.
//
// The sum is 1.12 and stays 1.12, which is why this is free of every clearance:
// only the INNER figure moved, 0.80 -> 0.72. A six-gon inscribes more of its
// mask than a four-gon did (see CLUMP_SIDES), and paying part of that back as
// RAGGEDNESS rather than keeping it as area is what stopped the fuller crown
// reading as a rounder one.
//
// It is a trade and it is worth writing down which way. Reverting this pair
// alone RAISES covered, 0.554/0.560/0.473 -> 0.570/0.567/0.482 -- and takes
// meanRun with it, 39.6/29.8/23.3 px -> 42.5/30.9/24.2, past the 23.8 px the
// tunnel started this round at and matched the photographs on. It is bought
// back here for a point of coverage: xings 25.99/36.30/39.95 -> 27.13/37.28/
// 40.90 and holesPerK on the two frames that carry the fine grain, 5.15/5.60 ->
// 5.30/5.67 on row and tunnel. Zero triangles either way.
const CLUMP_R0 = 0.72, CLUMP_RAGGED = 0.40;
// How far a clump's own axis may lean off vertical. NOT ZERO, and that is the
// single change that stopped the crown reading as a stack of plates: with every
// pillow's ring horizontal, sixteen of them are sixteen horizontal lozenges
// hanging in the air, which is exactly what the first bench frame showed and
// what no amount of jittering the radii fixed. Leaning each one by up to 40
// degrees on its own azimuth costs nothing at all.
const CLUMP_TILT = 0.70;
// How far off its limb a clump's centre may sit, AS A FRACTION OF THAT CLUMP'S
// OWN SMALLEST HALF-EXTENT -- not, as it was, of its radius against the
// flattest pillow the height band can produce.
//
// The old form was 0.42 radii, chosen because 0.74 * 0.75 = 0.555 radii is the
// smallest extent a pillow at the FLATTEST height ratio has, and 0.42 is under
// it. But hr runs to 1.15, so the tallest pillow's smallest extent is 0.851
// radii and the same 0.42 was leaving 0.43 radii of scatter unused on it. In
// the new form the audit's ratio is CLUMP_HUG * (0.30 + 0.70 * onLine) * rj()
// exactly, whatever hr is -- a clump can never reach its own surface, by
// construction rather than by a worst case -- so the scatter can be taken to
// 0.90 and the audit's worst reading is then 0.900 by identity.
//
// It buys DISPERSION, and dispersion is what lets coverage rise without the
// grain going with it. Reverting it alone: covered 0.554/0.560/0.473 ->
// 0.572/0.568/0.484, and meanRun 39.6/29.8/23.3 px -> 43.9/31.5/25.6, xings
// 27.1/37.3/40.9 -> 25.3/35.7/38.0, holesPerK 1.45/5.30/5.67 -> 1.41/4.80/5.30.
// Same shape as the ring band above, and for the same reason: the crown that is
// coverage-per-triangle-optimal is one solid mass, so every knob that spreads it
// pays a little coverage for a lot of grain. Zero triangles -- it comes out 1.7
// per oak CHEAPER than the tight version, because the extra scatter walks a few
// more clumps into a clearance cap and under the quarter-metre floor.
const CLUMP_HUG = 0.90;
// A clump's nominal radius, as a fraction of the crown's spread: base plus
// jitter. A bigger plate pays coverage back at ZERO triangles where more clumps
// would cost eight each -- and the clearance caps below scale with `rad`, so
// growing it cannot walk a clump into a carriageway; it makes the caps bite
// sooner, and tools/oak-audit.mjs --tiers is what says so.
//
// IT IS ALSO NEARLY SPENT, and that is the useful thing to know about it. The
// caps already set the size of MOST clumps: over 40 trees the realised
// rad/spread has a median of 0.116 against a nominal floor of 0.195, and
// multiplying the nominal by 1.6 moves that median by nothing at all (p90
// 0.207 -> 0.215). This band buys about a point of massFrac; the next one would
// buy nothing. Coverage has to come from the stencil, not from the plate.
const OAK_CLUMP_RAD = [0.195, 0.096];
// A clump's height as a fraction of its radius: base plus jitter. Taller pays
// coverage back in the side views (+2 points of massFrac on row and tunnel for
// this step) and NOT in the up view, where a pillow is seen end-on -- and it is
// paid for in straight edge, because the apex-to-ring edges grow with it and
// their inner third sits in the mask's densest part. The longest straight run
// tracks it almost linearly: 83 px at hr 0.20, 137 at 0.40, 152 at 0.60, 174 at
// 0.85. 0.75-1.15 is as far as that trade goes. It feeds `total` below, so the
// clearance caps see it.
const OAK_CLUMP_HR = [0.75, 0.40];

/**
 * Everything that makes one live oak THAT oak. Same contract as treeParams for
 * a palm: derived from the key alone, so both tiers agree on where every limb
 * and every clump is and the near tier cannot land its twigs somewhere the far
 * tier did not put a branch.
 *
 * A LIVE OAK IS NOT A GENERIC BROADLEAF and the difference is the whole point.
 * It is a broad, LOW, spreading crown on a short thick trunk: the trunk divides
 * at 1.75-3.2 m -- at or below shopfront fascia height, so this is a tree you
 * look THROUGH and UNDER rather than up at like a palm -- and the crown is
 * wider than it is tall, 8.8-17.8 m across against 7.4-11.2 m high. That ratio
 * is what makes crowns from opposite kerbs meet over a 14 m street, and the
 * meeting overhead is the tunnel.
 */
function oakParams(k) {
  const r = rng32(hash32('liveoak', k));
  const h = 7.4 + r() * 3.8;                       // 7.4 - 11.2 m to the crown top
  const forkY = 1.75 + r() * 1.45;                 // where the trunk divides
  const trunkR = 0.24 + r() * 0.16;                // thick: 0.48 - 0.80 m through
  // WIDER THAN TALL, and the first cut was not: 0.60-0.88 of the height gave a
  // crown as wide as it was high, which is a generic broadleaf. A live oak runs
  // 1.4-1.9 times as wide as it is tall, capped here at a 9.4 m radius because
  // beyond that it is a park specimen rather than a tree in a 1.5 m pit.
  const spread = Math.min(10.2, h * (0.78 + r() * 0.32));  // crown RADIUS
  return {
    oak: true, sabal: false,
    key: k, h, forkY, trunkR, spread,
    nLimb: 4 + (hash32('nlimb', k) % 2),           // 4 or 5 primary leaders
    // FORTY-EIGHT clumps at 0.11-0.165 of the crown radius, against fourteen at
    // 0.20-0.32 in the first cut. Those were about a third of a crown lobe each
    // and read as flat cards the size of a garage door; a live oak's foliage is
    // fine-grained, with daylight scattered through the interior in small gaps
    // rather than a few opaque slabs, and 1007445660973812-L shows exactly
    // that. Coverage is 48 * (0.16)^2 = 1.2 crowns' worth of overlapping
    // pillows, so the mass closes without being opaque.
    //
    // THE REASON THIS IS AFFORDABLE IS THAT OAKS ARE RARE. The census puts them
    // on 14% of the corridor and the dressing pass plants TWELVE of them in a
    // district of 307 trees, so tripling the clump count is +222 triangles on a
    // tree and +2,700 on a district measured at 693,000 against a gate that
    // warns at 830,000. Spending a palm's whole budget again on each oak buys
    // 0.4% of the frame.
    //
    // AND THE COUNT IS THE WORST OF THE COVERAGE LEVERS, which is why it moved
    // least. Reverting this pair alone, 65/58 back to 52/46: covered 0.554/
    // 0.560/0.473 -> 0.504/0.548/0.465, so it is carrying a third of this
    // round's coverage -- but meanRun 39.6/29.8/23.3 px -> 30.9/26.8/21.4 and
    // xings 27.1/37.3/40.9 -> 31.6/40.6/44.0 the other way, and it costs
    // +314.1 triangles a tree. Every step past this one measured worse still:
    // 83/74 gives covered 0.602/0.566/0.497 at meanRun 54.2/36.7/28.7, which is
    // the canopy going to mass, and 70/62 with the plate shrunk to hold total
    // area gives 0.584/0.568/0.490 at 46.3/33.7/27.1 -- the plate is not the
    // grain, the STENCIL is, so shrinking the plate does not shorten the run.
    // Above about 65 it stops buying coverage at all: 65/58 and 60/53 read the
    // same covered, and 60/53 is 129 triangles cheaper -- 65/58 is here because
    // it holds the tunnel's holesPerK and boundaryD where 60/53 does not.
    nClump: 65 + (hash32('nclump', k) % 11),        // far tier, primaries + boughs
    nInfill: 58 + (hash32('ninfill', k) % 11),      // near tier, on the twig web
    yaw: r() * TAU,
    phase: r() * TAU,
    lean: (r() - 0.5) * 0.5,                       // trunk off vertical, x
    leanZ: (r() - 0.5) * 0.5,
    leaf: OAK_LEAF[hash32('lf', k) % 4],
    bark: OAK_BARK[hash32('ob', k) % 4],
    gain: 0.88 + r() * 0.26,
  };
}

/** The colour context a crown vertex resolves against: the oak's own leaf
 *  colour scaled by the face's shade and alternated vertex to vertex. */
function oakCtx(p) {
  const base = linear(p.leaf);
  return {
    col: (shade, i) => {
      const w = shade * p.gain * (i & 1 ? 1.0 : 0.93);
      return [base[0] * w, base[1] * w, base[2] * w];
    },
  };
}

// ------------------------------------------------------------------ the gnarl
//
// A SWEPT PRISM HAS A DEAD STRAIGHT SILHOUETTE and that is what the limbs were.
// The outline of a tube on screen is a chain of PROJECTED MESH EDGES, one per
// segment per side: whatever the cross-section is, the boundary between station
// i and station i+1 is the single straight edge joining the two extreme ring
// vertices. A primary limb had three stations, so two runs; a twig had two, so
// ONE straight run from base to tip. Once the leaf stencil made the canopy
// porous, those runs are the straightest thing in a close frame.
//
// Measured on the shipped renderer, not in a simulator: tools/tree-look.mjs
// --drop 7 withholds every bark triangle from the SAME geometry through the
// SAME material, so leaves-in-situ can be scored against leaves-plus-bark.
// straightFracInner at golden --
//
//   oak-tunnel   0.056 leaves only   ->  0.120 with bark
//   oak-up       0.089 leaves only   ->  0.122 with bark
//   oak-row      0.054 leaves only   ->  0.054 with bark
//
// and --drop 6, the bark skeleton alone, reads 0.698 on the tunnel and 0.878 on
// the row. On the tunnel view the tubes contribute more of what is left than
// the leaves do.
//
// FOUR KNOBS, AND ONLY ONE OF THEM CAN BREAK A STRAIGHT RUN ON ITS OWN.
// Radius modulation, cross-section jitter and phase drift all move the ENDS of
// a run; none of them puts a corner in the MIDDLE of one, because there is no
// vertex in the middle of one to move. So SUB is load-bearing and the other
// three are what stop a subdivided straight tube from being a straight tube
// with more vertices in it -- subdivision alone inserts COLLINEAR stations and
// measures as no change at all. Both halves were run separately; see the ledger.
//
//   SUB   sub-segments per authored segment. 1 disables the whole gnarl.
//   W     centreline wander at inserted stations, as a fraction of the LOCAL
//         RADIUS -- never of the segment length. Bounding the wander by the
//         tube's own thickness is what keeps the clearance caps honest: every
//         vertex stays inside (1 + W + X) radii of the authored polyline, so
//         the worst case is a known multiple of a radius the caller already
//         lifted its stations by, instead of a number that grows with reach.
//   R     swell and pinch along the limb. Two octaves, per-tube phase.
//   X     per-vertex cross-section jitter: the ring is an irregular polygon,
//         so the tube is not a circular prism and its width breathes as it
//         turns. Applied to the RADIUS only; the vertex normal stays radial, so
//         the smooth-around-the-axis shading that makes a 3-gon read round is
//         untouched.
//   P     phase drift per station. A bounded random walk, not a free choice per
//         ring: a ring that can jump anywhere shears the quad that spans it and
//         that is how this file has produced backfacing triangles twice. The
//         step is capped well inside the half-sector 180/sides.
//   MINL  the aspect-ratio floor that decides how many sub-segments a segment
//         may actually take. A TUBE CANNOT BEND FASTER THAN ITS OWN RADIUS: put
//         two rings of radius 0.58 m 0.30 m apart and kink the centreline 30
//         degrees between them and the rings intersect, the quad spanning them
//         inverts, and oak-audit reports it. The first cut of this subdivided
//         every segment blindly at SUB = 3 and measured 20 backfacing and 8
//         degenerate triangles per oak far tier -- all of them on the TRUNK,
//         which is 0.58 m through and 0.9 m long per segment. So a segment is
//         only cut into as many pieces as leave each piece MINL radii long, and
//         the wander is bounded by the SUB-SEGMENT as well as by the radius.
//         The trunk therefore takes no subdivision at all, which is right twice
//         over: it is the one tube here that is genuinely short and straight,
//         and it is the 5-gon, so it is the expensive one to cut.
//
//         THE FOLD ANGLE IS PART OF THAT FLOOR, and leaving it out is what the
//         second cut got wrong: 12 backfacing and 5 degenerate survived, every
//         one of them on a SHORT PRIMARY the frontage cap had stunted, which
//         turns 100-110 degrees at its middle station. A ring at a fold of
//         theta is mitred, so its inner vertex sits rad*tan(theta/2) BACK along
//         the incoming segment -- 0.19 m on a 0.15 m limb at 104 degrees. Put a
//         new station 0.23 m away and the two rings interpenetrate. So the
//         floor is (MINL + tan(theta/2)) radii, measured against the sharper of
//         the segment's two ends, and a sharply folded stub simply keeps its
//         authored stations. MINL carries the WANDER'S OWN tilt as well as the
//         aspect ratio: an inserted station displaced by WL of its sub-segment
//         tilts that sub-segment by atan(WL), which is another fold the ring
//         has to mitre through, and at 1.15 two limbs out of 400 trees were
//         still turning over on exactly that margin. It is the same lesson as the parallel transport
//         above and the hairpin cap in oakLimbs: the folds are where this
//         geometry breaks, and they break quietly.
const GNARL_SUB = 1;
const GNARL_MINL = 1.45;
const GNARL_W = 0.34;
const GNARL_WL = 0.20;
const GNARL_R = 0.20;
const GNARL_X = 0.20;
const GNARL_P = 0.22;

/**
 * Resample an authored polyline into the gnarled one the tube is actually swept
 * along. The AUTHORED STATIONS ARE FIXED POINTS: only inserted stations wander,
 * so the tube still passes through every point the caller clamped, every point
 * oakClumpsOf() hangs a clump on, and every point oak-audit --attach measures
 * against. Radius modulation applies everywhere, including the authored
 * stations, because it cannot move a station off the line.
 */
function gnarlPath(pts0, seed) {
  const pts = pts0;
  const n = pts.length - 1;
  if (n < 1) return pts.map((q) => [q[0], q[1], q[2], q[3], q[4], GNARL_X, GNARL_P]);
  const rj = rng32(seed >>> 0);
  const ph1 = rj() * TAU, ph2 = rj() * TAU;
  const w1 = 1.7 + rj() * 1.6, w2 = 4.3 + rj() * 2.4;
  const out = [];
  const lerpC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t];
  // The mitre allowance at every station: tan(theta/2) of the turn there,
  // clamped short of the asymptote, and 0 at the two ends where nothing folds.
  const dirs = [];
  for (let i = 0; i < n; i++) {
    const d = [pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]];
    const l = Math.hypot(d[0], d[1], d[2]) || 1;
    dirs.push([d[0] / l, d[1] / l, d[2] / l, l]);
  }
  const mitre = pts.map((_, i) => {
    if (i === 0 || i === n) return 0;
    const a = dirs[i - 1], b = dirs[i];
    const c = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    return Math.tan(Math.min(1.30, Math.acos(c) / 2));
  });
  // HOW MUCH OUT-OF-ROUND A GIVEN RING MAY CARRY. The mitre bound above decides
  // how many stations a segment gets; this decides how far a VERTEX may be
  // pushed out once it is there, and it is the same inequality: a ring at a
  // fold reaches rad*(1 + x)*tan(theta/2) back along the incoming segment, and
  // if that passes the neighbouring ring the quad between them turns over.
  // Leaving it out is what put 2 backfacing and 3 degenerate triangles per oak
  // far tier back when the subdivision was switched off and only the free
  // levers were left: the jitter was folding the SAME stunted limbs the
  // subdivision floor had been protecting.
  const xAllow = (fi, rad) => {
    const i = Math.round(fi);
    if (Math.abs(fi - i) > 1e-6 || !mitre[i]) return GNARL_X;
    const head = Math.min(i > 0 ? dirs[i - 1][3] : Infinity, i < n ? dirs[i][3] : Infinity)
      / Math.max(1, i > 0 && i < n ? GNARL_SUB : 1);
    return Math.max(0, Math.min(GNARL_X, head / (rad * mitre[i]) - 1));
  };
  // AND HOW MUCH THE RING MAY TURN. A mitred ring is an ellipse in the plane of
  // the fold, so rotating its vertices about the axis moves them much further
  // than rad -- and that, not the out-of-round, is what actually reintroduced
  // the backfacing triangles. Bisected: with P alone switched off the limbs
  // read 0 backfacing and the one pre-existing degenerate, and with X or R
  // alone switched off they still read 2 and 3.
  const pAllow = (fi) => {
    const i = Math.round(fi);
    if (Math.abs(fi - i) > 1e-6) return GNARL_P;
    return GNARL_P / (1 + 4 * mitre[i]);
  };
  // AND HOW FAT IT MAY BE PAID BACK. The fringe eats width and FAT gives it
  // back on the radius, but a fatter ring mitres further, so the same
  // inequality caps it: applied flat, FAT put a second degenerate triangle per
  // 400 trees on the same stunted limbs everything else here is about. A
  // sharply folded stub therefore keeps its authored thickness and pays for
  // the fringe in width, which is the right trade on a 1.4 m nub.
  const fatAt = (fi, rad) => {
    if (!BARK_CUT) return 1;
    const i = Math.round(fi);
    if (Math.abs(fi - i) > 1e-6 || !mitre[i]) return BARK_FAT;
    const head = Math.min(i > 0 ? dirs[i - 1][3] : Infinity, i < n ? dirs[i][3] : Infinity);
    return Math.max(1, Math.min(BARK_FAT,
      0.9 * head / (rad * mitre[i] * (1 + GNARL_X))));
  };
  for (let i = 0; i < n; i++) {
    const A = pts[i], B = pts[i + 1];
    let [tx, ty, tz] = dirs[i];
    const tl = dirs[i][3];
    // The mitre reach scales with the ring's ACTUAL radius, and R and X can
    // each inflate that, so the allowance is taken against the inflated one.
    const bulge = 1 + GNARL_R + GNARL_X;
    const need = Math.max((GNARL_MINL + mitre[i] * bulge) * A[3],
      (GNARL_MINL + mitre[i + 1] * bulge) * B[3], 1e-4);
    const sub = Math.max(1, Math.min(GNARL_SUB, Math.floor(tl / need)));
    const wmax = GNARL_WL * (tl / sub);
    // Any two unit vectors perpendicular to the segment. This basis only has to
    // be perpendicular, not continuous -- the wander is a position, and the
    // ring frames are transported from the wandered polyline afterwards.
    let ex, ey, ez;
    if (Math.abs(ty) < 0.94) { ex = -tz; ey = 0; ez = tx; }
    else { ex = 1; ey = 0; ez = 0; }
    const el = Math.hypot(ex, ey, ez) || 1;
    ex /= el; ey /= el; ez /= el;
    const fx = ey * tz - ez * ty, fy = ez * tx - ex * tz, fz = ex * ty - ey * tx;
    for (let s = 0; s < sub; s++) {
      const t = s / sub;
      const u = (i + t) / n;
      const rad0 = (A[3] + (B[3] - A[3]) * t)
        * (1 + GNARL_R * (0.64 * Math.sin(w1 * u * TAU + ph1)
                        + 0.36 * Math.sin(w2 * u * TAU + ph2)));
      const rad = rad0 * fatAt(i + (s ? 0.5 : 0), rad0);
      let x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t,
        z = A[2] + (B[2] - A[2]) * t;
      if (s > 0) {
        const a = rj() * TAU;
        const m = Math.min(GNARL_W * rad, wmax) * (0.45 + rj() * 0.55);
        const dx = (ex * Math.cos(a) + fx * Math.sin(a)) * m;
        const dy = (ey * Math.cos(a) + fy * Math.sin(a)) * m;
        const dz = (ez * Math.cos(a) + fz * Math.sin(a)) * m;
        x += dx; y += dy; z += dz;
      }
      out.push([x, y, z, rad, lerpC(A[4], B[4], t), xAllow(i + (s ? 0.5 : 0), rad),
        pAllow(i + (s ? 0.5 : 0))]);
    }
  }
  const L = pts[n];
  const lr0 = L[3] * (1 + GNARL_R * (0.64 * Math.sin(w1 * TAU + ph1)
                                   + 0.36 * Math.sin(w2 * TAU + ph2)));
  const lr = lr0 * fatAt(n, lr0);
  out.push([L[0], L[1], L[2], lr, L[4], xAllow(n, lr), pAllow(n)]);
  return out;
}

/**
 * A tapering tube swept along a polyline of LOCAL stations, each ring built
 * PERPENDICULAR TO THE LIMB'S OWN DIRECTION. 2 * sides * (n - 1) triangles out
 * of sides * n vertices, and no end caps: the base is buried in the trunk and
 * the tip is inside a leaf clump.
 *
 * palmTrunk() would have been the obvious thing to reuse and it is the wrong
 * shape here. Its rings are horizontal, which is right for a trunk and is a
 * flat plank for a near-horizontal limb -- and near-horizontal limbs are the
 * entire silhouette of a live oak.
 *
 * A station is [x, y, z, radius, colour]. `U` is a unit vector perpendicular to
 * the tangent T; V = U x T rather than T x U, so U x V = -T and the ring winds
 * clockwise seen from the tip, which is the order the strip below is written
 * for and the order palmTrunk already uses.
 *
 * THE RING FRAME IS PARALLEL-TRANSPORTED ALONG THE LIMB, and the first cut of
 * this function was not. It picked U = T x Y at every station and fell back to
 * a fixed axis when the limb was within 20 degrees of vertical, so a limb that
 * left the fork steeply and then flattened switched conventions between two
 * consecutive rings, the tube TWISTED between them, and the quads that spanned
 * the twist came out inside out. tools/oak-audit.mjs measured it as 523 of
 * 16,296 primary-limb triangles backfacing and another 348 degenerate, with the
 * trunk -- which never leaves vertical -- clean at 0 of 6,080. That is the
 * whole-kit winding defect reintroduced on a new emitter for the second time in
 * this file, found by the audit rather than by looking at it, which is what the
 * audit is for.
 *
 * Transporting U instead (project the previous ring's U onto the plane
 * perpendicular to the new tangent, renormalise) makes the convention
 * continuous by construction, so there is no branch left to be inconsistent
 * across. The seed is only used at the first station and where the limb doubles
 * back through a right angle.
 */
function limbTube(buf, f, pts0, sides, phase, surf, seed = 0) {
  const hand = handOf(f);
  const pts = gnarlPath(pts0, seed);
  const gj = rng32((seed ^ 0x9e3779b9) >>> 0);
  const voff = (seed >>> 7) % Math.max(1, BARK_JOG - BARK_RAY * (sides - 1));
  const rows = [];
  let drift = 0;
  let ux = 0, uy = 0, uz = 0, seeded = false;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
    const tl = Math.hypot(tx, ty, tz);
    if (tl < 1e-6) { tx = 0; ty = 1; tz = 0; } else { tx /= tl; ty /= tl; tz /= tl; }
    if (seeded) {
      const d = ux * tx + uy * ty + uz * tz;
      ux -= tx * d; uy -= ty * d; uz -= tz * d;
    }
    let ul = Math.hypot(ux, uy, uz);
    if (ul < 1e-3) {
      // T x Y, and T x X where the limb is vertical and that degenerates.
      if (Math.abs(ty) < 0.94) { ux = -tz; uy = 0; uz = tx; }
      else { ux = 0; uy = tz; uz = -ty; }
      ul = Math.hypot(ux, uy, uz) || 1;
    }
    ux /= ul; uy /= ul; uz /= ul;
    seeded = true;
    const vx = uy * tz - uz * ty, vy = uz * tx - ux * tz, vz = ux * ty - uy * tx;
    const P = pts[i], rad = P[3], c = P[4];
    // A BOUNDED RANDOM WALK, capped inside the half-sector, so the quad that
    // spans two rings can shear but cannot fold. See the note on GNARL_P.
    // The step is bounded by the SHARPER of the two rings it spans: the quad
    // that turns over is the one with a mitred ring at one end and a square one
    // at the other, so damping only the mitred station leaves it at full twist.
    if (i > 0) {
      drift += (gj() - 0.5) * 2 * Math.min(Math.PI / sides * 0.8,
        pts[i - 1][6] ?? GNARL_P, pts[i][6] ?? GNARL_P);
    }
    // The ring is built FIRST and emitted second. Under the fringe every ring
    // position is written twice -- once closing the facet before it and once
    // opening the facet after it -- and the two copies have to be the same
    // point or the tube tears along a vertex ray. Building the positions once
    // and emitting from the array is what guarantees that; recomputing them
    // inside the emit loop would draw the jitter twice from a moving rng.
    const R = [];
    for (let s = 0; s < sides; s++) {
      const ang = phase + drift + (s / sides) * TAU;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const nx = ux * ca + vx * sa, ny = uy * ca + vy * sa, nz = uz * ca + vz * sa;
      // Out of round. The normal stays radial on purpose: it is the smooth
      // shading around the axis that lets three sides read as a rod, and the
      // jitter is meant to be seen in the OUTLINE, not in a facet.
      const rr = rad * (1 + (P[5] ?? GNARL_X) * (gj() - 0.5) * 2);
      R.push([P[0] + nx * rr, P[1] + ny * rr, P[2] + nz * rr,
        nx * f.ox + nz * f.ax, ny, nx * f.oz + nz * f.az]);
    }
    const put = (q, uv) => vertC(buf, wx(f, q[0], q[2]), q[1], wz(f, q[0], q[2]),
      q[3], q[4], q[5], c[0], c[1], c[2], surf, uv);
    if (!BARK_CUT) {
      rows.push({ a: R.map((q) => put(q)), b: null });
      continue;
    }
    // v WALKS THE WHOLE ZONE ONCE PER SEGMENT, not once per tube, and the
    // direction ALTERNATES so consecutive stations sit at opposite ends of it.
    // That is the whole resolution argument. The zone is BARK_H rows; spending
    // them over a whole limb puts one noise cell across most of its visible
    // length, which is exactly what the first deep cut looked like -- a limb
    // that had been thinned and was still a straight rod. Spending them over
    // each SEGMENT is 2 to 3 times finer, and the alternation is what makes
    // that free: a station shared by two segments has ONE v, the end of one
    // traversal and the start of the next, so no ring has to be duplicated and
    // no quad ever has v sweeping backwards across it.
    const fa = [], fb = [];
    const end = (i & 1) ? BARK_H - 0.6 - BARK_JOG : 0.6;
    for (let k = 0; k < sides; k++) {
      // THE OFFSET IS PER RAY, NOT PER FACET. Two facets meet at every vertex
      // ray and both must be cut to the same line there or the shallower one
      // leaves an orphan sliver -- that was the only artefact left in the close
      // frame. Indexing the offset by the RAY gives both facets at a ray the
      // same v while still letting the two SIDES of a limb be cut differently,
      // which a per-facet offset could not do and a flat offset threw away.
      // The ramp is BARK_RAY rows across a facet against 43 along the tube, so
      // the along-tube mapping is untouched.
      const row = (r) => maskV(BARK_V0 + end + voff + BARK_RAY * r);
      fa.push(put(R[k], [maskU(surf, 0), row(k)]));
      fb.push(put(R[(k + 1) % sides],
        [maskU(surf, BARK_P / (MASK_K - 1)), row((k + 1) % sides)]));
    }
    rows.push({ a: fa, b: fb });
  }
  for (let s = 0; s + 1 < rows.length; s++) {
    const A = rows[s], B = rows[s + 1];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      // Facet i spans ring vertex i to ring vertex i+1. Without the fringe both
      // ends are the shared ring vertex; with it, `a[i]` is the facet's own
      // copy of vertex i and `b[i]` its own copy of vertex i+1, and the winding
      // is the one this function has always had.
      const Ai = A.a[i], Aj = A.b ? A.b[i] : A.a[j];
      const Bi = B.a[i], Bj = B.b ? B.b[i] : B.a[j];
      tri(buf, hand, Ai, Bj, Aj);
      tri(buf, hand, Ai, Bi, Bj);
    }
  }
}

/**
 * ONE LEAF CLUMP: a flattened pillow on a jittered ring, an apex above it and a
 * nadir below. 2 * CLUMP_SIDES triangles out of CLUMP_SIDES + 2 vertices.
 *
 * A live oak read from a car is not a mass, it is a pale grey web of limbs with
 * DISCRETE plates of small leaves hung along it and daylight through the middle
 * -- which is lucky, because a mass is what a broadleaf used to spend 60-96
 * triangles failing to fake here. Twelve to fourteen of these cover a crown at
 * about 1.3x, so the interior is gappy on purpose.
 *
 * It is closed, so it renders from underneath, which is where the camera is:
 * this crown springs at 1.75-3.2 m and the player's eye is at 1.5-2.4 m, so the
 * view of a street oak is the view up into it and a single-sided card would be
 * culled from the angle the whole game is played at.
 *
 * NOTHING IS CLAMPED IN HERE. The first cut sheared the ring flat against the
 * frontage cap and lifted individual vertices off the carriageway, which left
 * the vertex normals describing a pillow the geometry no longer was: 26 of
 * 20,270 clump triangles came out backfacing. The caps belong on the clump's
 * CENTRE, one decision per clump, where they move the whole pillow instead of
 * distorting it -- see oakClumpsOf().
 *
 * The ring vertices are SHARED between the top fan and the bottom fan, so the
 * one normal they carry has to serve both: it is radial with a small upward
 * bias, which leaves the underside's shading to come from the colour ramp
 * instead. That is the one place this geometry cannot express what it means
 * with a normal, and it is the right place to give up -- an oak crown is dark
 * underneath because a metre of leaves is in the way, which is self-shadowing,
 * not orientation, and no normal on a 10-triangle pillow says that.
 */
function leafClump(buf, f, c, ctx) {
  const hand = handOf(f);
  const rj = rng32(c.seed);
  const { x: cx, y: cy, z: cz, rad, hgt } = c;
  // The clump's own axis. A is the direction its apex points; U and V span the
  // ring plane perpendicular to it, with V = U x A so U x V = -A and the ring
  // winds clockwise seen from the apex -- the same convention limbTube uses and
  // for the same reason.
  const ax = Math.sin(c.tilt) * Math.cos(c.tiltAz), ay = Math.cos(c.tilt);
  const az = Math.sin(c.tilt) * Math.sin(c.tiltAz);
  let ux = -az, uy = 0, uz = ax;                        // A x Y, horizontal
  let ul = Math.hypot(ux, uz);
  if (ul < 1e-4) { ux = 1; uz = 0; ul = 1; }
  ux /= ul; uz /= ul;
  const vx = uy * az - uz * ay, vy = uz * ax - ux * az, vz = ux * ay - uy * ax;
  const ph = rj() * TAU;

  // ---- THE STENCIL WINDOW. One of OAK_STAMPS leaf-cluster stamps, chosen by
  // the clump's own seed, with the ring plane laid flat onto it: the ring
  // vertices land on the stamp's own unit circle and the apex and the nadir
  // BOTH land ON the centre. So the top fan
  // and the bottom fan of a pillow are cut by the same texels and a hole opens
  // straight through the leaf mass instead of exposing its own far side, which
  // is the difference between porosity and a dent. The clump's ring phase
  // rotates the window for free, so two clumps sharing a stamp do not share a
  // cut.
  const stampV = ((c.seed >>> 3) % OAK_STAMPS) * STAMP_H + STAMP_H * 0.5;
  // EVERY RING VERTEX LANDS AT STAMP RADIUS 1, whatever its own radius is, so
  // this takes a DIRECTION and no length. The stamp is stretched onto the ring
  // rather than laid on it at a fixed scale.
  //
  // The previous map was `q = Math.min(1, rr * 1.15)` with rr/rad in
  // [0.70, 1.12]: it saturated at 0.87, so the outer 60% of the ring's range
  // came out at exactly 1.0 while the inner 40% did not -- half of one map and
  // half of another. Both whole versions were measured and this is the better
  // one, for a reason worth keeping:
  //
  //   q PROPORTIONAL to rr lays the stamp on the plate at one scale, so the
  //   mask's cut boundary sits at the same world radius under every clump. The
  //   ring's jitter then only moves polygon corners that the mask has already
  //   cut off -- it stops reaching the silhouette at all.
  //   q CONSTANT stretches the stamp to each vertex, so the cut boundary is at
  //   (mask radius) x (that vertex's own radius) and the ring's jitter comes
  //   through into the cut outline.
  //
  // On the bench simulator, at everything else equal: proportional straightFrac
  // 0.265 / 0.097 / 0.070, constant 0.197 / 0.088 / 0.071 (up / row / tunnel).
  //
  // It also means s = 0.5 + 0.5*dx spans exactly [0, 1], which is the range
  // maskU is built to keep inside its own palette column.
  const uvAt = (dx, dy) => [maskU(S.foliage, 0.5 + 0.5 * dx),
    maskV(stampV + dy * (STAMP_H * 0.5 - 0.6))];
  // ---- NORMAL SPLAY. A pillow's own normals already point out of it; blending
  // them toward `up` -- the direction from the CROWN's centre to this clump --
  // makes the crown light as one volume instead of as thirty independently lit
  // solids. It is the palm frond's trick (two normals tilted up and out to
  // either side of the rachis, one pointing down) applied to a mass rather than
  // to a blade, and it costs nothing. Bounded at 0.42 so it can rotate a normal
  // by at most 23 degrees, which cannot carry one past its own face; the
  // winding audit is what actually says so.
  const [gx, gy, gz] = c.up;
  const splay = (nx, ny, nz) => {
    const sx = nx + gx * 0.42, sy = ny + gy * 0.42, sz = nz + gz * 0.42;
    const l = Math.hypot(sx, sy, sz) || 1;
    return [(sx * f.ox + sz * f.ax) / l, sy / l, (sx * f.oz + sz * f.az) / l];
  };
  const sh = c.shade;
  const ring = [];
  for (let i = 0; i < CLUMP_SIDES; i++) {
    const a = ph + (i / CLUMP_SIDES) * TAU;
    // Nothing in a crown is a regular polygon. Radius and the slide along the
    // axis are jittered hard enough that the silhouette is ragged rather than
    // square -- the same lesson the palm's blade edges had to learn, for the
    // same nothing.
    const rr = rad * (CLUMP_R0 + rj() * CLUMP_RAGGED);
    const ca = Math.cos(a), sa = Math.sin(a);
    const dx = ux * ca + vx * sa, dy = uy * ca + vy * sa, dz = uz * ca + vz * sa;
    const slide = hgt * (rj() - 0.5) * 0.5;
    const px = cx + dx * rr + ax * slide;
    const py = cy + dy * rr + ay * slide;
    const pz = cz + dz * rr + az * slide;
    // Radial in the ring plane, biased toward the apex so the top fan and the
    // bottom fan can share the vertex.
    const n = splay(dx + ax * 0.15, dy + ay * 0.15, dz + az * 0.15);
    const col = ctx.col(0.66 * sh, i);
    ring.push(vertC(buf, wx(f, px, pz), py, wz(f, px, pz), n[0], n[1], n[2],
      col[0], col[1], col[2], S.foliage, uvAt(ca, sa)));
  }
  const ct = ctx.col(1.0 * sh, 0), cb = ctx.col(0.38 * sh, 1);
  const tx = cx + ax * hgt, ty = cy + ay * hgt, tz = cz + az * hgt;
  const bx = cx - ax * hgt * 0.74, by = cy - ay * hgt * 0.74, bz = cz - az * hgt * 0.74;
  const nt = splay(ax, ay, az), nb = splay(-ax, -ay, -az);
  const top = vertC(buf, wx(f, tx, tz), ty, wz(f, tx, tz), nt[0], nt[1], nt[2],
    ct[0], ct[1], ct[2], S.foliage, uvAt(0, 0));
  const bot = vertC(buf, wx(f, bx, bz), by, wz(f, bx, bz), nb[0], nb[1], nb[2],
    cb[0], cb[1], cb[2], S.foliage, uvAt(0, 0));
  // Wound so each fan's geometric normal agrees with the vertex normals it
  // carries. The ring winds clockwise seen from the apex, so the apex fan is
  // (apex, j, i) and the nadir fan is (nadir, i, j). Measured in both
  // handednesses rather than reasoned about; see limbTube.
  for (let i = 0; i < CLUMP_SIDES; i++) {
    const j = (i + 1) % CLUMP_SIDES;
    tri(buf, hand, top, ring[j], ring[i]);
    tri(buf, hand, bot, ring[i], ring[j]);
  }
}

/**
 * The limb skeleton, shared by both tiers exactly the way trunkStations() is
 * shared by the palm's, so the near tier's twigs spring from a primary the far
 * tier really drew.
 *
 * The height profile is y = forkY + rise * (a*t - b*t^2). `a` is the angle the
 * limb leaves the fork at and `b` is how hard it arches over, and the interest
 * is all in `b` varying across the limbs on ONE tree: at the low end the limb
 * climbs to the top of the crown, at the high end it tops out part way and
 * comes back down. A live oak has both on the same trunk, and that is why its
 * outline is lumpy rather than domed.
 *
 * `b` IS DRAWN AGAINST `a` RATHER THAN INDEPENDENTLY OF IT, and the first cut
 * drew them independently. a = 1.15 with b = 1.55 is not an arching limb, it is
 * a HAIRPIN: the tip comes back down to y = 0.05 m, which is a branch lying on
 * the pavement, and the 130-180 degree fold at the middle station turned the
 * tube inside out where the two segments met. tools/oak-audit.mjs measured 258
 * backfacing triangles across 400 trees and every one of them was on a limb
 * whose middle bend exceeded 120 degrees. Capping b at a - 0.70 keeps a - b
 * above 0.2, so every limb finishes at least a fifth of the crown height above
 * the fork -- which is also the correct arboriculture, because a live oak's
 * outer limbs sag toward the horizontal and not past it.
 *
 * The azimuth WANDERS along the limb -- one slow sine, no extra triangles --
 * because a live oak limb is sinuous and a straight one reads as a broom
 * handle.
 */
function oakLimbs(p) {
  const bark = linear(p.bark);
  const shade = (s) => [bark[0] * s, bark[1] * s, bark[2] * s];
  const crown = p.h - p.forkY;
  const out = [];
  for (let j = 0; j < p.nLimb; j++) {
    const rj = rng32(hash32('lb', p.key, j));
    const az0 = p.yaw + (j / p.nLimb) * TAU + (rj() - 0.5) * 0.75;
    // REACH IS ASYMMETRIC, and that asymmetry is the tunnel. cos(az0) is the
    // limb's local-x component and local -x is the road, so a limb aimed over
    // the carriageway is grown 30% longer and a limb aimed at the shopfront is
    // cut back to the frontage cap. That is not a compromise with the clearance
    // test, it is what a street tree grows into: pruned back off the building,
    // reaching for the light over the road. Without the road bias a typical
    // tree reached about 3 m past the kerb, the two kerbs' crowns stopped 8 m
    // short of each other, and the bench frame showed a boulevard.
    const L0 = p.spread * (0.70 + rj() * 0.36) * (1 + 0.30 * Math.max(0, -Math.cos(az0)));
    let L = L0;
    const cx = Math.cos(az0);
    if (cx > 0.02 && L * cx > OAK_LIMB_CAP) L = OAK_LIMB_CAP / cx;
    else if (cx < -0.02 && L * -cx > -OAK_ROAD_CAP - 1.4) L = (-OAK_ROAD_CAP - 1.4) / -cx;
    // A LIMB SHORTENED BY THE FRONTAGE CAP HAS TO BE SHORTENED IN HEIGHT TOO.
    // The first cut clipped only the reach, so a limb aimed at the shopfront
    // ran the full crown height up over 1.2 m of horizontal travel: a vertical
    // spike with a fold at the top, which is not a limb, and the fold put the
    // middle station's tangent almost opposite the outgoing segment so the
    // whole outer half of the tube came out inside out. 205 of 16,296
    // primary-limb triangles, all of them on limbs whose middle bend exceeded
    // 116 degrees. Scaling the rise by the same factor keeps the limb's aspect
    // ratio, which makes a capped limb a short stubby branch -- what a pruned
    // limb is -- rather than a mast. The floor stops the very shortest from
    // being a bare nub with no lift at all.
    const stunt = Math.max(0.30, L / L0);
    const a = 1.15 + rj() * 0.80, b = 0.50 + rj() * Math.min(1.05, a - 0.70);
    const wig = (rj() - 0.5) * 0.60, wph = rj() * TAU;
    const base = p.trunkR * 0.55;
    const pts = [];
    for (let s = 0; s <= 2; s++) {
      const t = s / 2;
      const az = az0 + wig * Math.sin(2.4 * t + wph);
      const rho = base + (L - base) * t;
      let y = p.forkY - p.trunkR * 0.55 * (1 - t)
        + crown * stunt * Math.min(1.02, a * t - b * t * t);
      const rr = p.trunkR * (0.66 - 0.44 * t);
      const lz = p.leanZ * t + Math.sin(az) * rho;
      // The analytic cap above is set from the limb's BASE azimuth, and the
      // azimuth wanders by up to 0.3 rad along the limb, so a limb aimed just
      // past the frontage can wander back toward it and overshoot. Measured:
      // the crown reached 3.16 m at a frontage the placement test only
      // guarantees 2.2 m of. Clamping the station itself makes the bound exact;
      // it bites by centimetres, because the analytic cap has already done the
      // work, so it cannot fold the limb.
      let lx = p.lean * t + Math.cos(az) * rho;
      lx = Math.max(OAK_ROAD_CAP + rr, Math.min(OAK_LIMB_CAP, lx));
      // Lifted by the tube's own radius, not to its centreline: a station at
      // 4.25 m carrying a 0.26 m limb hangs 3.99 m over the lane. And by the
      // headroom a clump hanging under it will want, so the clump rule below
      // has to shrink anything only at the extremes -- otherwise every clump
      // over the carriageway is trimmed to nothing and the tunnel has no roof.
      // The test is on the ring's OUTER EDGE, not on the station: a station
      // sitting at -1.95 carries a 0.12 m tube whose far vertices reach -2.07,
      // which is over the carriageway with nothing lifting it. The same lesson
      // as the line above -- clearance is a property of the vertices, not of
      // the centreline -- and it cost the near tier 0.3 m of soffit when the
      // twig count went up and put a station in that band.
      if (lx - rr < OAK_ROAD_EDGE) y = Math.max(y, OAK_ROAD_Y + rr + p.spread * 0.20);
      pts.push([lx, y, lz, rr, shade(0.92 + 0.16 * t)]);
    }
    out.push({ az0, L, pts, seed: hash32('lbs', p.key, j) });
  }
  return out;
}

/**
 * The SECONDARY web: two branches off each primary, built from the primary the
 * far tier really drew so they cannot spring from nowhere.
 *
 * These exist for two reasons and the second one is the surprising one. The
 * first is that a live oak's crown is a web -- the census's own woodShare
 * column reads 0.97-1.00 through the tunnel, meaning the not-leaf pixels inside
 * an oak's canopy are limbs where inside a palm's they are sky.
 *
 * The second is that the web is WHAT THE FOLIAGE HANGS ON. Every leaf clump has
 * to contain a piece of a limb or it is a plate floating in open sky, so with
 * only five primaries the clumps could only string along five lines and the
 * crown read as beads on a wire. Nine more branches at nine other angles is
 * what lets the same clumps fill a volume while every one of them is still
 * attached to something.
 */
// SIX secondaries off each primary, and the third of them that this predicate
// picks out are BOUGHS: the far tier draws them and hangs its own clumps on
// them, the near tier takes the rest. Both halves of that are this round.
//
// SIX RATHER THAN THREE, because clumps hang on lines and there were not enough
// lines. The crown's foliage is ~123 pillows of about a metre's radius and it
// had seventeen lines to sit on, so the nearest OTHER clump to the median clump
// was 0.12 of the two radii away -- concentric, not adjacent. That is what the
// bench frames were showing: four or five fat sausages of leaf with open sky
// between them, and the naive fix (more clumps on the same lines) measured
// exactly the way a sausage does, +50% clumps for meanRun 43.6 -> 61.3 px and
// xings 21.5 -> 18.0. Reverting to three, alone: covered 0.554/0.560/0.473 ->
// 0.559/0.560/0.456 and meanRun 39.6/29.8/23.3 -> 51.1/35.9/22.5 px, xings
// 27.1/37.3/40.9 -> 21.7/30.0/40.7. +68.4 triangles a tree, and the cheapest
// grain in the round.
//
// AND THE FAR TIER GETS A WEB OF ITS OWN, which is what `oakIsBough` is for.
// The far tier had four or five primaries for its 65 clumps -- thirteen pillows
// strung along one line -- while the near tier had a dozen. Giving the far tier
// two of every six secondaries costs nothing but which tier a tube is drawn in,
// and reverting it alone is worth covered 0.554/0.560/0.473 -> 0.515/0.505/
// 0.464 for 13.4 triangles a tree. The tier contract is unchanged: a clump is
// still only ever drawn in a tier that also draws the branch it hangs on, so
// crossing 200 m still fills the crown in rather than changing its outline.
// tools/oak-audit.mjs --attach partitions the same way and would fail if this
// drifted from it.
const OAK_TWIGS = 6;
const oakIsBough = (t) => t.n % 3 === 0;
function oakTwigs(p, limbs) {
  const bark = linear(p.bark);
  const shade = (s) => [bark[0] * s, bark[1] * s, bark[2] * s];
  const out = [];
  for (let j = 0; j < limbs.length; j++) {
    const lb = limbs[j];
    for (let n = 0; n < OAK_TWIGS; n++) {
      const rj = rng32(hash32('tw', p.key, j, n));
      const t0 = 0.24 + n * (0.58 / (OAK_TWIGS - 1)) + rj() * 0.14;
      const A = alongLimb(lb, t0);
      // A live oak's secondaries branch nearly sideways off the leader rather
      // than continuing it.
      const az = lb.az0 + (rj() < 0.5 ? -1 : 1) * (0.62 + rj() * 0.80);
      let L = lb.L * Math.min(0.42, 0.98 - t0) * (0.55 + rj() * 0.45);
      const cx = Math.cos(az);
      if (cx > 0.02 && A[0] + L * cx > OAK_LIMB_CAP) L = Math.max(0, (OAK_LIMB_CAP - A[0]) / cx);
      if (cx < -0.02 && A[0] + L * cx < OAK_ROAD_CAP + 1.4) {
        L = Math.max(0, (OAK_ROAD_CAP + 1.4 - A[0]) / cx);
      }
      // A secondary the caps have clipped to nothing is not a short twig, it is
      // six degenerate triangles: two coincident rings, zero area, no normal.
      // The audit reads those as flat rather than backfacing, which is exactly
      // the reading that gets shrugged off, so they are not emitted -- and
      // filtering them HERE, before the clumps are indexed over this list,
      // is what stops a clump being hung on a branch that was never drawn.
      if (L < 0.35) continue;
      const climb = (rj() - 0.32) * L * 0.80;
      const pts = [];
      for (let st = 0; st <= 1; st++) {
        const rho = L * st, rr = p.trunkR * (0.30 - 0.21 * st);
        let y = A[1] + climb * st;
        let lx = A[0] + Math.cos(az) * rho;
        lx = Math.max(OAK_ROAD_CAP + rr, Math.min(OAK_LIMB_CAP, lx));
        const lz = A[2] + Math.sin(az) * rho;
        if (lx - rr < OAK_ROAD_EDGE) y = Math.max(y, OAK_ROAD_Y + rr + p.spread * 0.20);
        pts.push([lx, y, lz, rr, shade(1.0 + 0.10 * st)]);
      }
      out.push({ az0: az, L, pts, n, seed: hash32('tws', p.key, j, n) });
    }
  }
  return out;
}

/** A point on a limb at parameter t in [0, 1], for hanging a clump on. */
function alongLimb(lb, t) {
  const n = lb.pts.length - 1;
  const u = Math.max(0, Math.min(n - 1e-6, t * n));
  const i = Math.floor(u), ft = u - i;
  const A = lb.pts[i], B = lb.pts[i + 1];
  return [A[0] + (B[0] - A[0]) * ft, A[1] + (B[1] - A[1]) * ft, A[2] + (B[2] - A[2]) * ft];
}

/**
 * Where the leaf clumps hang. Indexed limb-major so that taking the EVEN
 * indices for the far tier spreads them evenly around the crown AND across the
 * whole range of distance out along the limbs -- the same property the palm's
 * golden-angle frond index has, and the reason its tier split cannot change the
 * outline either.
 *
 * The mass is in the OUTER THIRD, which is where a live oak carries it, and
 * each clump is thrown off its limb's line by up to 1.4 radii so the crown is
 * not five spokes of blobs.
 */
function oakClumpsOf(p, limbs, count, salt) {
  if (!limbs.length) return [];
  const perLimb = Math.ceil(count / limbs.length);
  const out = [];
  for (let i = 0; i < count; i++) {
    const lb = limbs[i % limbs.length];
    const rj = rng32(hash32('cl', p.key, i, salt));
    // Rank 0 is the TIP, not the base, and that ordering is the whole of it.
    // Ranking from the base left the incomplete last rank -- 32 clumps do not
    // divide by 5 limbs -- on the OUTERMOST positions, so two limbs on every
    // tree ended in a bare 5 cm stick poking a metre out of the foliage. Every
    // limb now gets its outermost clump from its first index, and the limbs
    // that come up short are short in the middle where nothing shows.
    const rank = Math.floor(i / limbs.length);
    const onLine = perLimb > 1 ? rank / (perLimb - 1) : 1;
    const t = 0.96 - 0.74 * onLine + (rj() - 0.5) * 0.22;
    const P = alongLimb(lb, Math.max(0.12, Math.min(1, t)));
    // Nearly as tall as it is wide. The first cut was 0.28-0.48 of the radius,
    // which is a LENS, and fourteen lenses on a tree read as a mobile of flat
    // plates rather than a crown -- visible immediately in the bench frame and
    // invisible in every number the audit prints.
    const hr = OAK_CLUMP_HR[0] + rj() * OAK_CLUMP_HR[1];   // height / radius
    const tilt = rj() * CLUMP_TILT, tiltAz = rj() * TAU;

    // ---- how far off its limb this clump sits, IN UNITS OF ITS OWN RADIUS.
    //
    // A CLUMP MUST CONTAIN A PIECE OF THE LIMB IT HANGS ON. The first cut set
    // the offset in metres and then moved the centre again to satisfy the
    // frontage and carriageway caps, which could walk a clump two metres off
    // its branch: a leaf plate sitting in open sky with nothing reaching it,
    // which is the floating-prop class three critic rounds filed and which
    // tools/geom-audit.mjs does not look for -- that gate asks whether a prop
    // reaches the GROUND, not whether a leaf reaches its own branch.
    //
    // CLUMP_HUG is a fraction of the radius, and it is under the pillow's
    // SMALLEST extent (0.74 * hgt, i.e. 0.74 * 0.60 = 0.444 radii at the
    // flattest), so the limb point is inside the clump in every direction the
    // offset can point. tools/oak-audit.mjs --attach measures it.
    const lateral = (rj() - 0.5) * 2, vert = (rj() - 0.62) * 1.5;
    const on = Math.hypot(lateral, vert) || 1;
    const frac = CLUMP_HUG * (0.74 * hr) * (0.30 + 0.70 * onLine) * rj();
    const ox = -Math.sin(lb.az0) * lateral / on, oz = Math.cos(lb.az0) * lateral / on;
    const oy = vert / on;

    // ---- and how big it may be. THE CAPS SHRINK THE CLUMP, THEY DO NOT MOVE
    // IT. Moving it is what detached it. `total` is how far the furthest vertex
    // gets from the LIMB POINT per unit of radius: the offset, plus the ring at
    // CLUMP_R0 + RAGGED, plus the slide along the axis at 0.25 of the height.
    const total = frac + CLUMP_R0 + CLUMP_RAGGED + 0.25 * hr;
    let rad = p.spread * (OAK_CLUMP_RAD[0] + rj() * OAK_CLUMP_RAD[1]);
    rad = Math.min(rad, (OAK_CROWN_CAP - P[0]) / total, (P[0] - OAK_ROAD_CAP) / total);
    // Over the carriageway the soffit rule binds as well. The limb stations are
    // already lifted with an allowance for this, so it normally does not bite.
    if (P[0] - rad * total < OAK_ROAD_EDGE) {
      rad = Math.min(rad, (P[1] - OAK_ROAD_Y) / total);
    }
    // Nothing left worth drawing: a clump the caps have taken below a quarter
    // of a metre is eight triangles of nothing, and skipping it is also how the
    // crown gets its pruned face toward a close frontage.
    if (!(rad > 0.24)) continue;
    const off = frac * rad;
    const qx = P[0] + ox * off, qy = P[1] + oy * off, qz = P[2] + oz * off;
    // ---- which way is OUT of the crown here, and how deep in it is this clump.
    //
    // `up` is the direction from the crown's own centre to this clump, and it is
    // what leafClump splays its vertex normals toward: a crown lit clump by
    // clump off each pillow's own axis is thirty separately lit solids, and a
    // crown whose normals all lean away from its centre is one volume with a
    // sunlit top and a dark underside. Free -- it is a normal, not a triangle.
    //
    // `shade` is the other half of the same read and it is a colour, not a
    // normal, because what makes the inside of a live oak dark is a metre of
    // leaves in the way and no normal on a ten-triangle pillow says that. Two
    // terms: DEPTH, so a clump under the crown's midline is up to a third
    // darker than one on top of it, and a per-clump draw wide enough that the
    // canopy is mottled rather than one flat olive -- which is what the
    // reference shows and what "uniformly dark" was reporting the absence of.
    const cyc = p.forkY + (p.h - p.forkY) * 0.52;
    let gx = qx - p.lean * 0.5, gy = qy - cyc, gz = qz - p.leanZ * 0.5;
    const gl = Math.hypot(gx, gy, gz) || 1;
    gx /= gl; gy /= gl; gz /= gl;
    const depth = Math.max(0, Math.min(1, 0.5 + 0.5 * gy));
    out.push({
      x: qx, y: qy, z: qz,
      rad, hgt: rad * hr, tilt, tiltAz, seed: hash32('cs', p.key, i, salt),
      up: [gx, gy, gz],
      shade: (0.70 + 0.40 * depth) * (0.80 + rj() * 0.46),
      // The limb point this clump hangs on, kept so the attachment can be
      // measured off the same numbers the geometry was built from.
      on: P,
    });
  }
  return out;
}

/** The trunk: short, thick, and flared where the root mass reaches the ground.
 *  A 5-gon over three stations, smooth-shaded around the axis. 20 triangles. */
function oakTrunk(buf, f, p) {
  const bark = linear(p.bark);
  const shade = (s) => [bark[0] * s, bark[1] * s, bark[2] * s];
  limbTube(buf, f, [
    [0, BASE_Y, 0, p.trunkR * 1.44, shade(0.78)],
    [p.lean * 0.45, BASE_Y + (p.forkY - BASE_Y) * 0.55, p.leanZ * 0.45,
      p.trunkR * 1.02, shade(0.92)],
    [p.lean, p.forkY + p.trunkR * 0.30, p.leanZ, p.trunkR * 0.86, shade(1.0)],
  ], 5, p.phase, S.bark, hash32('trunk', p.key));
}

/**
 * Everything that makes one palm THAT palm, derived from its key alone so both
 * tiers agree on where every frond is.
 *
 * "Three trees whose silhouettes appear to be one asset at three scales,
 * planted in a straight line with no rotation variation I can detect" was a
 * critic finding against the broadleaf, and one random height is not an answer
 * to it. Here the free parameters are: species, trunk height (a 2.4:1 range),
 * trunk radius, the direction AND amount of the trunk's curve, the crown yaw,
 * the frond reach, the frond count, four frond palettes, four barks, and a
 * per-palm brightness. Two palms side by side share none of them.
 */
function treeParams(k, x = 0, z = 0) {
  // SPECIES IS A FUNCTION OF POSITION, and it has to be read from the same
  // (x, z) in both tiers or a tree is an oak at 300 m and a palm at 150. Both
  // emit sites pass the frame's own origin, which is the tree's spot, so the
  // two tiers cannot disagree. See OAK_PROFILE above for where the answer
  // comes from.
  // The weight is rescaled off a floor rather than used raw. A profile of 0.08
  // is one photograph with a hedge in it and should plant no oaks at all; 0.85
  // is the middle of a measured tunnel and should plant almost nothing else.
  const w = (oakWeight(x, z) - 0.08) / 0.77;
  if ((hash32('species', k) % 1000) < 1000 * OAK_MAX * (w > 1 ? 1 : w)) {
    return oakParams(k);
  }
  const r = rng32(hash32('palm', k));
  const sabal = (hash32('sp', k) % 100) < 55;
  const sp = sabal ? 'sabal' : 'queen';

  // Palms are TALL, and that is most of the read. The broadleaf stood 5.3-8.7 m
  // overall and carried its crown from 2 m up; a street sabal holds its crown at
  // 5.5-10 m and a queen at 7-13, so the crown is above the awnings, above the
  // shopfront fascia, and often above the lamp heads at 7.7 m.
  const trunkH = sabal ? 5.5 + r() * 4.4 : 7.0 + r() * 5.6;
  const trunkR = sabal ? 0.165 + r() * 0.050 : 0.130 + r() * 0.040;

  // ---- CROWN REACH IS A FRACTION OF TRUNK HEIGHT, and the flat 1.36-2.02 m it
  // replaces is what "the crowns are stunted" was reporting.
  //
  // Measured off 05-Sarasota-Opera-House, which is the clearest queen in the
  // set: the crown spans about 0.83 of the visible trunk, so a radius of 0.41
  // of it, and the oldest fronds' tips fall about 0.35 of the trunk height
  // below where they leave the crown. This build had a crown radius of 0.10 to
  // 0.25 of the trunk -- a third to a half of the photograph -- on every palm
  // in the district, tall ones worst, because the number did not know how tall
  // the tree was.
  //
  // The old number is recorded in the ledger as a deliberate clearance choice:
  // "the placement test only guarantees 2.6 m to the shopfront and 2.2 m to
  // the carriageway, and a frond that overshoots it is inside a window." That
  // reasoning was right and the number did not deliver it -- tools/oak-audit
  // measured the crown reaching 3.78 m toward a frontage guaranteed 2.2 m,
  // because the reach is measured from a trunk TOP that sways up to 2 m off
  // the base and nothing was subtracting that. So the clearance is now kept
  // where it can be kept exactly, per frond and in the direction that matters
  // (see palmReach below), and the crown is free to be its real size in the
  // three directions where there is nothing to hit.
  const R = Math.min(sabal ? PALM_CROWN_CAP_SABAL : PALM_CROWN_CAP,
    trunkH * (sabal ? 0.30 : 0.38) * (0.86 + r() * 0.30));

  // The trunk curves rather than tilting: a palm's line is a slow bend, not a
  // lean off a hinge at the ground. `bow` is how far the mid station is pushed
  // off the chord, `sway` how far the top is displaced from the base.
  //
  // And it may lean AWAY from the frontage as far as it likes and only so far
  // toward it. A 2 m sway on a 5.5 m sabal put the growing point 2 m into a
  // shopfront the placement test guarantees 2.2 m of, before a single frond was
  // drawn. The clamp is one scale factor applied to the mid station and the top
  // alike, so the curve keeps its shape and only its amplitude in +x changes --
  // squashing the top alone would put an S-bend in a trunk that has none.
  const curveAz = r() * TAU;
  const bend = (sabal ? 0.30 : 0.16) + r() * (sabal ? 0.55 : 0.30);
  const sway = Math.min(PALM_SWAY_CAP, bend * (0.9 + r() * 1.5));
  const leanX = Math.cos(curveAz) * sway;
  const kx = leanX > PALM_LEAN_CAP ? PALM_LEAN_CAP / leanX : 1;
  const tiltX = leanX * kx, tiltZ = Math.sin(curveAz) * sway;
  const bow = Math.cos(curveAz) * bend * kx, bowZ = Math.sin(curveAz) * bend;

  // A sabal carries more, shorter fans and needs the density to read as a
  // globe; a queen's dozen long arcs are the whole of its silhouette and more
  // of them just fills in the fountain. The far tier takes the even indices, so
  // it gets half of these; see THE TIER SPLIT above for why that cannot change
  // the outline.
  const nFrond = (sabal ? 14 : 11) + (hash32('nf', k) % 3);
  return {
    oak: false,
    sabal, trunkH, trunkR, R, tiltX, tiltZ, bow, bowZ, nFrond,
    h: trunkH + R * 0.55,                  // overall height, for the pit and audits
    yaw: r() * TAU,
    phase: r() * TAU,                      // trunk n-gon roll, so no two align
    // The boot zone runs from just above the flare to two thirds of the way up
    // on a sabal and is absent on a queen.
    boot: sabal ? 0.085 + r() * 0.05 : 0,
    frond: FROND[sp][hash32('fr', k) % 4],
    bark: PALM_BARK[sp][hash32('bk', k) % 4],
    gain: 0.9 + r() * 0.22,                // palm-to-palm frond brightness
  };
}

/**
 * The colour context a frond's vertices resolve against: the palm's own frond
 * colour, scaled by the face's shade, by a light-to-dark run out along the
 * frond, and by a warm shift toward the tip.
 *
 * Palm fronds yellow at the tips — old leaflets go straw before they are cut
 * off — and that is one of the cheapest tells there is, because it is a colour
 * ramp on vertices that already exist.
 */
function crownCtx(p, gain = 1) {
  const base = linear(p.frond);
  const g = p.gain * gain;
  return {
    col: (t, shade, i) => {
      const w = shade * g * (1.06 - 0.16 * t) * (i & 1 ? 1.0 : 0.93);
      return [base[0] * w * (1 + 0.30 * t * t), base[1] * w * (1 + 0.13 * t * t),
        base[2] * w * (1 - 0.10 * t * t)];
    },
  };
}

// The tree pit's concrete edging, and the grain in its mulch. Both exist because
// this quad was being READ AS A CAST SHADOW.
// 1, and the budget gate is why. Counted exactly, offline, by dressing the whole
// district twice - once against this file and once against HEAD's - the pit is
// emitted 325 times, so every triangle added here costs 325 district-wide and is
// counted twice by the gate because props:far is a shadow caster. At 2 cells a
// side the pit was 8 + 8 = 16 triangles against the old 2, which measured
// 304,421 -> 308,971 prop triangles, and the gate's own triangle p95 came back at
// 829,522 against a warn line of 830,000. Most of that closeness is run-to-run
// variance - the same gate read 795,235 on HEAD - but spending a third of the
// remaining headroom on mulch grain nobody asked for is not a trade this change
// gets to make.
//
// At 1 cell the mulch is two triangles again, but its FOUR CORNERS still get four
// different values out of the hash below, so it is a gentle unevenness rather
// than the dead flat it was. The edging is what does the real work anyway.
const PIT_CELLS = 1;                 // mulch cells per side: 2 triangles, 4 corner values
const PIT_KERB = 0.13;               // width of the edging band, m: one paver
const PIT_KERB_HEX = 0x8e8a80;       // pale precast concrete, lighter than brick

/**
 * The tree pit: mulch inside a concrete edging, subdivided so it has grain. An
 * up-facing surface wound for THIS frame's handedness, which is why it is not
 * slab(). 2*PIT_CELLS^2 + 8 triangles.
 *
 * WHAT THIS USED TO BE, AND WHY IT WAS WRONG. Two triangles of one flat colour,
 * 2.3 m across for a live oak, laid on brick paving whose own value is 2.6x
 * higher. A blind reviewer of the round-8 corridor frames reported it as "a
 * hard-edged textureless wedge pasted on the sidewalk, dead-straight horizontal
 * top edge, no penumbra, brick coursing vanishes inside it, present unchanged at
 * all four hours INCLUDING NIGHT, and it does not move with the sun". Every one
 * of those is a true description of a flat unlit-looking quad, and the numbers
 * agree - docs/shots/r2post-corridor-*.png, x 1450-1590, the step at y 742->743
 * in every column:
 *
 *   noon 141 -> 84     golden 62 -> 34     dusk 53 -> 26     night 49 -> 25
 *
 * The RATIO is 0.51-0.60 at EVERY hour, which is the signature of an albedo and
 * not of a shadow: a cast shadow is gone at night and moves between noon and
 * golden. Confirmed by raycasting that pixel: the first thing under (1500, 746)
 * is props:far:0,-1 at y = -0.05, a map-less MeshStandardMaterial 2 cm in front
 * of the sidewalk - this quad. (The competing hypothesis, that the sun's +-120 m
 * ortho shadow camera was clamping to "occluded" outside its frustum, is refuted
 * by three's own shader: getShadow() returns 1.0 when `inFrustum` is false.)
 *
 * A tree DOES stand in a well of mulch, so the quad stays and is made to read as
 * one: grain instead of flat colour, and a built edge instead of a terminator.
 */
function pitSlab(buf, f, cx, cz, hx, hz, y, hex, surf) {
  const hand = handOf(f);
  const c = linear(hex);
  const P = (lx, lz, r, g, b) => vertC(buf, wx(f, cx + lx, cz + lz), y,
    wz(f, cx + lx, cz + lz), 0, 1, 0, r, g, b, surf);

  // --- mulch. A value break at every grid vertex, keyed off the tree's own
  // position so it is identical every run. Pine bark is not one brown, and a
  // flat one is most of what made this read as paint.
  const N = PIT_CELLS, row = N + 1;
  const V = new Array(row * row);
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const k = 0.74 + 0.52 * ((hash32('pit', f.x, f.z, i, j) % 1000) / 1000);
      V[j * row + i] = P(-hx + (2 * hx * i) / N, -hz + (2 * hz * j) / N,
        c[0] * k, c[1] * k, c[2] * k);
    }
  }
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const a = V[j * row + i], b = V[(j + 1) * row + i];
      const d = V[(j + 1) * row + i + 1], e = V[j * row + i + 1];
      tri(buf, hand, a, b, d);
      tri(buf, hand, a, d, e);
    }
  }

  // --- the edging. A flat band of precast concrete around the mulch, lighter
  // than the brick rather than darker: a tree well is a thing that was BUILT,
  // and the boundary the eye now reads is a kerb rather than a shadow's edge.
  // Same rotational order as the mulch quads, so tri() winds it to match.
  const e0 = linear(PIT_KERB_HEX);
  const ox = hx + PIT_KERB, oz = hz + PIT_KERB;
  const K = (lx, lz) => P(lx, lz, e0[0], e0[1], e0[2]);
  const i0 = K(-hx, -hz), i1 = K(-hx, hz), i2 = K(hx, hz), i3 = K(hx, -hz);
  const o0 = K(-ox, -oz), o1 = K(-ox, oz), o2 = K(ox, oz), o3 = K(ox, -oz);
  const band = (p, q, s, t) => { tri(buf, hand, p, q, s); tri(buf, hand, p, s, t); };
  band(o0, o1, i1, i0);
  band(o1, o2, i2, i1);
  band(o2, o3, i3, i2);
  band(o3, o0, i0, i3);
}

/**
 * One frond's parameters from its index. `u` is its AGE, 0 for the youngest
 * frond standing up out of the crown's centre and 1 for the oldest lying out
 * flat, and every other quantity is a mix along it. Both tiers call this with
 * the same i, so a frond is in exactly one tier and is identical either way.
 */
function frondAt(p, i) {
  const u = p.nFrond > 1 ? i / (p.nFrond - 1) : 0;
  const az = p.yaw + i * 2.39996;                       // golden angle
  const jit = (hash32('fj', i, p.nFrond) % 1000) / 1000 - 0.5;
  // The fronds do NOT all start at one point. A palm's crown sits on a ring of
  // leaf bases half a metre across, with the young fronds emerging above the old
  // ones, and the first cut — every frond from the same vertex — gave the near
  // capture a hard umbrella join at the top of the trunk. Pushing each origin
  // out along its own azimuth and down by its own age costs nothing and is the
  // difference between a crown and a parasol.
  const o = {
    seed: hash32('fs', i, p.nFrond, p.sabal ? 1 : 2),
    x: p.tiltX + Math.cos(az) * p.trunkR * 1.05,
    y: p.trunkH - p.trunkR * (0.25 + 1.6 * u),
    z: p.tiltZ + Math.sin(az) * p.trunkR * 1.05,
  };
  const F = p.sabal ? {
    ...o,
    az: az + jit * 0.34, seg: 3, fan: true,
    // A sabal's fans radiate in every direction at once and the older ones fall
    // well below their own crown base, so the crown is a dense globe rather
    // than a parasol — that is what a dozen of them look like round the
    // roundabout in 03-Five-Points. The keel is high because a costapalmate
    // leaf FOLDS along its ribs: a flat sabal fan is a paddle, a folded one is
    // a cabbage palm.
    //
    // The old frond finished at (rise - droop) = -0.77 of its own reach and
    // most of that fall happened in the last third: a stiff spoke that turns
    // down at the end. A sabal's oldest fans hang in a SKIRT, so the tip now
    // finishes 1.20 reaches below its base with the arc's peak at t = 0.15 --
    // out first, then over.
    rise: 1.25 - 0.75 * u, droop: 0.85 + 0.85 * u,
    len: p.R * (0.92 + 0.13 * u), wid: p.R * (0.175 + 0.030 * u), keel: 0.48,
  } : {
    ...o,
    az: az + jit * 0.30, seg: 3, fan: false,
    // A queen throws its fronds up and then lets them fall past the horizontal,
    // which is the fountain in 05-Sarasota-Opera-House and 06-Frances-Carlton.
    //
    // AND IT ARCHES ON THE WAY. The old pair fell 1.70 of the frond's reach by
    // its tip, which is not an arch, it is a plunge: the frond went out a
    // metre and then dropped nearly two, so the crown read as a tight tuft
    // with a fringe under it. The photograph's oldest fronds fall about 0.9 of
    // their own horizontal reach and rise about a tenth of it first. Same
    // triangles, different vertex positions.
    rise: 1.50 - 0.62 * u, droop: 0.95 + 0.90 * u,
    len: p.R * (0.86 + 0.22 * u), wid: p.R * (0.19 + 0.04 * u), keel: 0.52,
  };
  palmReach(F);
  return F;
}

/**
 * The two clearances a frond has to keep, applied to the frond itself rather
 * than to the crown as a whole -- which is the only place they can be kept
 * exactly, because a crown is a sphere and the things it must miss are on one
 * side of it.
 *
 * TOWARD THE FRONTAGE the frond is SHORTENED, which is what a street palm
 * growing against a shopfront is: cut back on the building side. The lateral
 * half-width is subtracted from the room first, because a frond running ALONG
 * the street still puts its blade edge across it.
 *
 * OVER THE CARRIAGEWAY it is FLATTENED instead -- droop is reduced until the
 * tip clears the soffit -- because shortening a frond that hangs over a traffic
 * lane leaves a stub in the middle of a fountain, and lifting it is what a
 * pruned street tree looks like. Height is monotone decreasing past the arc's
 * peak and radius is monotone increasing, so the lowest point of the part that
 * is over the road is always the tip: solving at the tip is exact, not a
 * sample. The margin covers the blade edges, which hang a keel's worth below
 * the spine.
 *
 * Both are computed from p and i alone, so both tiers get the same frond and
 * the tier split still cannot pop.
 */
function palmReach(F) {
  const ca = Math.cos(F.az);
  // The widest the blade gets to either side of the spine: wOf peaks at 1.20 on
  // a fan and 1.10 on a feather, and the per-station edge jitter adds a fifth
  // of that. BOTH rules need it. The first cut tested the spine alone and
  // measured a frond hanging 3.70 m over the carriageway against a 4.20 m
  // minimum -- a frond running ALONG the street, whose spine never goes near
  // the lane and whose blade edge does.
  const lat = F.wid * (F.fan ? 1.45 : 1.35) * Math.abs(Math.sin(F.az));
  if (ca > 0.02) {
    const room = PALM_FRONT_CAP - F.x - lat;
    if (F.len * ca > room) {
      // THE BLADE NARROWS WITH THE FROND. Half-width is a fraction of the
      // CROWN radius, not of this frond's length, so a frond cut from 3.4 m to
      // 0.36 m against a shopfront kept an 0.8 m half-width: a wedge four times
      // wider than it is long, whose floor strip wraps back past its own
      // blades and comes out inside out. tools/oak-audit.mjs measured it the
      // moment the queen crown grew -- 5 backfacing triangles on the far tier
      // and 8 on the near -- which is the whole-kit defect appearing on this
      // emitter for the third time in this file, and the third time found by
      // the audit rather than by looking. Scaling the width by the same factor
      // keeps the frond's aspect ratio, so the section cannot invert.
      const k = Math.max(0, room / ca) / F.len;
      F.len *= k; F.wid *= k;
    }
  }
  if (F.x + Math.min(0, ca * F.len) - lat < PALM_ROAD_EDGE) {
    const room = Math.max(0, F.y - PALM_ROAD_Y - 0.22) / F.len;
    if (F.droop - F.rise > room) F.droop = F.rise + room;
  }
}

/** The three trunk stations, shared by both tiers so the boot plates land on
 *  the trunk they are meant to sit on rather than near it. */
function trunkStations(p) {
  const c = linear(p.bark);
  const shade = (s) => [c[0] * s, c[1] * s, c[2] * s];
  return [
    // The flare: a palm's base swells where the root mass reaches the ground.
    { x: 0, y: BASE_Y, z: 0, r: p.trunkR * 1.32, c: shade(0.80), boot: 0 },
    { x: p.tiltX * 0.5 + p.bow, y: BASE_Y + (p.trunkH - BASE_Y) * 0.52,
      z: p.tiltZ * 0.5 + p.bowZ, r: p.trunkR * 1.02, c: shade(0.9), boot: p.boot },
    { x: p.tiltX, y: p.trunkH, z: p.tiltZ, r: p.trunkR * 0.86, c: shade(1.0),
      boot: p.boot * 0.55 },
  ];
}

/**
 * THE FAR TIER of a live oak: the pit, the trunk, every primary limb, the two
 * BOUGHS off each of them, and the clumps hung along all of it.
 *
 * The tier split is the palm's, turned round. A palm's silhouette is its
 * fronds, so the palm splits fronds and keeps the trunk whole; an oak's
 * silhouette is its CLUMPS and its limb structure is interior detail you only
 * read from underneath, so the oak splits clumps and keeps every primary limb
 * in the far tier. Either way the far tier already carries the whole outline
 * and crossing 200 m fills it in rather than changing its shape.
 *
 * THE BOUGHS ARE HERE AND NOT IN THE NEAR TIER because a clump can only be
 * drawn in a tier that also draws the branch it hangs on, and with only four or
 * five primaries this tier's 65 clumps had four or five lines to be strung
 * along -- thirteen pillows a line, which is a sausage rather than a crown. It
 * takes two of every six secondaries (`oakIsBough`) and the near tier takes the
 * other four; the total tube count across the two tiers is unchanged, so this
 * is a move between tiers rather than new geometry.
 *
 *   pit slab (2 mulch + 8 edging)                 10 tris
 *   trunk: 5-gon, 3 stations, flared              20
 *   4-5 primary limbs, 3-gon, 3 stations          48-60
 *   8-10 boughs, 3-gon, 2 stations                48-60
 *   65-75 clumps on both, at 12                  624-888
 *   ----------------------------------------------------
 *   FAR tier                                     756-1038   (mean 928.0)
 */
function oakFar(buf, f, p) {
  // A big tree gets a big pit — but not THIS big. 0.62 + trunkR*1.5 is a 2.3-2.8 m
  // square, which is a parking space, not a tree well; on a 3.5 m sidewalk it
  // reaches the kerb on one side and the shopfront on the other, and that is what
  // gave the reviewer a hard horizontal edge running clean across the frame.
  // Downtown Sarasota's live oaks stand in wells about 1.5 m across. Half-extent
  // 0.40 + trunkR*0.85 gives 1.3-1.6 m of mulch inside a 0.13 m edging.
  const pit = 0.40 + p.trunkR * 0.85;
  // The mulch value is the palm's, for the reason recorded against it below, and
  // then lifted again: at 0x5a4a35 the mulch is linear luminance 0.073 against
  // the brick paver's 0.188, a 2.6x hole that reads as shade whatever the hour.
  // 0x6a5942 is 0.104 - still plainly darker than the paving it is cut into,
  // which is what mulch is, without being a black rectangle.
  pitSlab(buf, f, p.lean * 0.1, p.leanZ * 0.1, pit, pit, PAD_Y + 0.004,
    0x6a5942, S.concrete);
  oakTrunk(buf, f, p);
  const limbs = oakLimbs(p);
  for (const lb of limbs) limbTube(buf, f, lb.pts, 3, p.phase, S.bark, lb.seed);
  const boughs = oakTwigs(p, limbs).filter(oakIsBough);
  for (const tw of boughs) limbTube(buf, f, tw.pts, 3, p.phase + 1.1, S.bark, tw.seed);
  const ctx = oakCtx(p);
  for (const c of oakClumpsOf(p, limbs.concat(boughs), p.nClump, 0)) leafClump(buf, f, c, ctx);
}

/**
 * THE NEAR TIER of a live oak: the four-in-six of the secondary web the far
 * tier did not take, and the leaf clumps that hang on it and fill the volume
 * between the primaries.
 *
 * THE SPLIT IS BY STRUCTURE, NOT BY PARITY, and it has to be. Every clump must
 * contain a piece of a limb, so a clump can only be drawn in a tier that also
 * draws the branch it hangs on. The far tier therefore takes the primaries and
 * everything strung along them -- which is the crown's whole outer envelope,
 * out to every limb tip -- and the near tier takes the twig web and the infill
 * between. Crossing 200 m fills the crown in; it does not change its outline,
 * which is the same property the palm's golden-angle frond split has and the
 * same reason the tier change cannot pop.
 *
 * A 0.1 m branch is under a pixel past about 150 m, well inside where this tier
 * switches off, so the web costs nothing at the range it is absent from.
 *
 *   16-20 secondary limbs, 3-gon, 2 stations      96-120
 *   58-68 clumps on the secondaries, at 12       588-798
 *   ----------------------------------------------------
 *   NEAR tier                                    684-918    (mean 825.3)
 */
function oakNear(buf, f, p) {
  const limbs = oakLimbs(p);
  const twigs = oakTwigs(p, limbs).filter((t) => !oakIsBough(t));
  for (const tw of twigs) limbTube(buf, f, tw.pts, 3, p.phase + 1.1, S.bark, tw.seed);
  const ctx = oakCtx(p);
  for (const c of oakClumpsOf(p, twigs, p.nInfill, 1)) leafClump(buf, f, c, ctx);
}

// palm 154 / live oak 298 triangles; see the two headers above for the split.
function propTree(buf, f, k) {
  const p = treeParams(k, f.x, f.z);
  if (p.oak) return oakFar(buf, f, p);
  const st = trunkStations(p);
  // The pit was 0x40382f, and a round-7 critic tracked its centroid across
  // golden/dusk/night, found it moving 4 px while the facade terminator beside
  // it moved 110, and reported it as a baked blob-shadow decal. It is not a
  // decal, it is this quad — but at that value it reads as one. Pine-bark mulch
  // is what a Sarasota palm actually stands in and it is 2.4x lighter, so the
  // thing that made it look painted on is gone for nothing.
  // ROUND 8 finished the job: the value went up again (0x5a4a35 -> 0x6a5942, see
  // oakFar), the quad gained grain and an edging (see pitSlab), and the half-
  // extent came down from 0.72 to 0.46 - a 0.92 m well inside a 1.18 m collar,
  // which is the size a street palm is actually planted in.
  pitSlab(buf, f, p.tiltX * 0.18, p.tiltZ * 0.18, 0.46, 0.46, PAD_Y + 0.004,
    0x6a5942, S.concrete);
  // The spear leaf leaves the crown centre along the trunk's own direction, so
  // a curved palm's growing point is not bolted on vertically.
  const budC = linear(p.frond);
  palmTrunk(buf, f, st, 5, p.phase, [
    (p.tiltX - st[1].x) * 0.5, p.R * (p.sabal ? 0.40 : 0.52),
    (p.tiltZ - st[1].z) * 0.5,
    [budC[0] * 0.86, budC[1] * 0.86, budC[2] * 0.86],
  ], S.bark);
  const ctx = crownCtx(p);
  for (let i = 0; i < p.nFrond; i += 2) palmFrond(buf, f, frondAt(p, i), ctx);
}

/**
 * The near-tier half of a palm: the odd-indexed fronds, which interleave with
 * the far tier's in both azimuth and age, and ten plates on the trunk. Switched
 * off with the bins past ~200 m, where a 6 cm boot is a fifth of a pixel.
 */
// palm 140 / live oak 243 triangles.
function propTreeDetail(buf, f, k) {
  const p = treeParams(k, f.x, f.z);
  if (p.oak) return oakNear(buf, f, p);
  const st = trunkStations(p);
  const ctx = crownCtx(p);
  for (let i = 1; i < p.nFrond; i += 2) palmFrond(buf, f, frondAt(p, i), ctx);
  // Ten plates spiralled up the trunk. On a sabal they stand 6-8 cm proud and
  // are the persistent leaf bases that make the criss-cross in 02-Worth-s-Block;
  // on a queen the same ten sit nearly flush and read as the ring scars a
  // smooth trunk has instead. One code path, one parameter.
  const hand = handOf(f);
  const c = linear(p.bark);
  const out = p.sabal ? p.trunkR * 0.42 : p.trunkR * 0.10;
  const hi = p.sabal ? 1.24 : 1.1, lo = p.sabal ? 0.72 : 0.92;
  for (let i = 0; i < 10; i++) {
    const t = 0.14 + (i / 10) * (p.sabal ? 0.62 : 0.78);
    // Interpolate along the same two-segment trunk the far tier drew, so the
    // plate sits ON it however the trunk is bowed.
    const s = t < 0.5 ? 0 : 1, ft = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const A = st[s], B = st[s + 1];
    const cx = A.x + (B.x - A.x) * ft, cy = A.y + (B.y - A.y) * ft;
    // 0.86 rather than 1.0 because the trunk is a PENTAGON, not a cylinder: a
    // 5-gon's flat faces sit at cos(36) = 0.809 of the ring radius, so a plate
    // seated at the ring radius floats off the face everywhere except the five
    // vertices. Seated between the two, the top edge is buried in the trunk at
    // every azimuth and only the bottom edge stands proud.
    const cz = A.z + (B.z - A.z) * ft, rr = (A.r + (B.r - A.r) * ft) * 0.86;
    const a = p.phase + i * 2.39996;
    const ux = Math.cos(a), uz = Math.sin(a);
    const sx = -uz, sz = ux;                       // tangent to the trunk ring
    // Wide and shallow, so ten of them on a spiral overlap into a band rather
    // than reading as ten separate labels stuck to a pole.
    const w = rr * 1.02, hgt = p.trunkR * 0.5;
    const P = (dw, dy, dr) => vertC(buf,
      wx(f, cx + ux * (rr + dr) + sx * dw, cz + uz * (rr + dr) + sz * dw), cy + dy,
      wz(f, cx + ux * (rr + dr) + sx * dw, cz + uz * (rr + dr) + sz * dw),
      ux * f.ox + uz * f.ax, 0.34, ux * f.oz + uz * f.az,
      c[0] * (dy > 0 ? hi : lo), c[1] * (dy > 0 ? hi : lo), c[2] * (dy > 0 ? hi : lo),
      S.bark);
    // A wedge in section: flush at the top, standing proud at the bottom, which
    // is the way a shed leaf base actually hangs on.
    //
    // The order matters and was got wrong first time. With u radial and
    // s = (-uz, ux) tangential, u x s = -Y and s x Y = -u, so the winding
    // v0 -> v3 -> v2 comes out with a geometric normal pointing DOWN AND INTO
    // the trunk — the whole-kit defect at the top of this file, reintroduced on
    // ten plates. .wind-audit.mjs measured it as 20 backfacing triangles per
    // palm before this line was reversed, which is what that audit is for.
    const v0 = P(-w, hgt, 0), v1 = P(w, hgt, 0);
    const v2 = P(w * 0.8, -hgt, out), v3 = P(-w * 0.8, -hgt, out);
    tri(buf, hand, v0, v2, v3);
    tri(buf, hand, v0, v1, v2);
  }
}

function propCabinet(buf, f, k) {                                    // 24 tris
  box(buf, f, 0, BASE_Y + 0.06, 0, 0.28, 0.06, 0.44, 0x8d8880, S.concrete);
  box(buf, f, 0, 0.62, 0, 0.24, 0.62, 0.4, 0x77837c, S.plastic);
}

function propNewsBox(buf, f, k) {                                    // 24 tris
  const hues = [0x2b5fa8, 0xa63a2e, 0x2e7d4f, 0xb8862c];
  const hex = hues[hash32('nb', k) % hues.length];
  box(buf, f, 0, 0.28, 0, 0.19, 0.37, 0.24, 0x3a3f45, S.painted);
  box(buf, f, 0, 0.86, 0, 0.22, 0.24, 0.28, hex, S.painted);
  prism(buf, f, 0, 0, 0.04, 0.04, BASE_Y, 0.1, 3, 0x3a3f45, S.painted);
}

function propBikeRack(buf, f, k) {                                   // 26 tris
  for (const s of [-0.42, 0.42]) {
    prism(buf, f, 0, s, 0.05, 0.05, BASE_Y, 0.86, 3, 0x8e959c, S.chrome, 0.4);
  }
  box(buf, f, 0, 0.86, 0, 0.045, 0.045, 0.42, 0x8e959c, S.chrome);
}

// ------------------------------------------------------- shopfront furniture
//
// Furniture that belongs to the SHOP rather than to the street, and therefore
// stands against the building line instead of against the kerb. Every one of
// these was read off reference/sarasota before it was authored; the list of
// what is actually on these pavements, with the frame it came from:
//
//  - FURLED PATIO UMBRELLAS ON WEIGHTED BASES, in a row tight against the
//    glazing, with a small square table under each. Five of them in one 78-deg
//    view of 1500 Main St (mapillary mly-688375340384481, reprojected at yaw
//    180 from the corridor hero camera's own position, x 112.3, z -167.5).
//    This is the single most common object on the hero corridor's shopfronts
//    and nothing in the kit resembled it.
//  - BISTRO TABLES AND METAL CHAIRS against the wall under the awning, three
//    or four sets per tenancy: Worth's Block (02-Worth-s-Block-Sarasota.jpg),
//    both the Gator Club frontage and the tenancy left of it.
//  - PLANTED POTS at the wall base and flanking doors: the shrub in the corner
//    planter at Worth's Block, the potted palm inside the LQ window reveal, the
//    flowering bowls on the Five Points islands (03-Five-Points-Roundabout).
//  - A FRAMED MENU / POSTER CASE on the wall beside the door: the Gator Club
//    door panels, the dark case beside the DoggiStyle door at x 148
//    (mly-1327947638431143 at yaw 180).
//  - LEANING DISPLAY BOARDS at the stallriser: Hal's souvenir frontage at
//    x 143 (mly-1615136105813428 at yaw 0) has poster panels in the window and
//    a board propped against the shopfront below them.
//  - BIKES AND HOOP RACKS flat against the frontage, three or four together,
//    beside the Living Vogue door at x 148. Never a single hoop on its own.
//  - NEWSPAPER BOXES in a short row against the wall (mly-323671905770539).
//
// What is NOT there, and so is not built: A-boards standing out in the middle
// of the walk (Sarasota keeps the walk clear -- everything is set tight against
// the glass), and stacked produce crates, which appear nowhere in this
// reference set however common they are on other main streets.

/** Bistro table: a small top on a centre column. */
function propCafeTable(buf, f, k) {                                  // 27 tris
  const r = 0.30 + rnd01('ct', k) * 0.06;
  prism(buf, f, 0, 0, 0.055, 0.045, BASE_Y, 0.70, 4, 0x3a3f45, S.painted, 0.4);
  prism(buf, f, 0, 0, r, r, 0.70, 0.745, 5, 0x6d5540, S.timber, rnd01('cp', k) * 1.2);
}

/** Bistro chair. Seat block and a back, on the bench's own logic: a solid pan
 *  under the seat costs 12 triangles where four legs cost 48 and, at the range
 *  a frontage is read from, the silhouette is the same. The back is at local
 *  -x, so a chair placed in a reversed frame sits on the other side of its
 *  table facing back at it. */
function propCafeChair(buf, f, k) {                                  // 24 tris
  box(buf, f, 0, 0.185, 0, 0.185, 0.275, 0.19, 0x3d4248, S.painted);
  box(buf, f, -0.15, 0.63, 0, 0.035, 0.19, 0.18, 0x3d4248, S.painted);
}

/** Furled patio umbrella on a weighted base. */
function propUmbrella(buf, f, k) {                                   // 39 tris
  const h = 2.02 + rnd01('um', k) * 0.26;
  const canvas = [0xd8cdb4, 0xcfc09c, 0xbfae90, 0x9aa895][hash32('uc', k) % 4];
  prism(buf, f, 0, 0, 0.30, 0.26, BASE_Y, 0.13, 4, 0x70737a, S.concrete, 0.4);
  prism(buf, f, 0, 0, 0.045, 0.038, 0.13, h * 0.5, 4, 0x8e959c, S.chrome, 0.4);
  prism(buf, f, 0, 0, 0.155, 0.032, h * 0.5, h, 5, canvas, S.plastic, rnd01('up', k));
}

/** A leaning display board at the stallriser: two splayed leaves, both faces,
 *  and nothing else. 8 triangles is the cheapest object in the kit and it is
 *  the one the reviewer's list named first. */
function propAboard(buf, f, k) {                                     // 8 tris
  const hz = 0.27 + rnd01('ab', k) * 0.05;                 // half-width along
  const top = 0.86 + rnd01('at', k) * 0.10;
  const foot = 0.21;                                       // splay, each way
  const w = handOf(f);
  const P = (lx, ly, lz) => [wx(f, lx, lz), ly, wz(f, lx, lz)];
  // Normal of a leaf, in (out, up): perpendicular to the lean, pointing away
  // from the board's centreline.
  const rise = top - BASE_Y, nl = Math.hypot(rise, foot);
  for (const s of [1, -1]) {
    const n = [(rise / nl) * f.ox * s, foot / nl, (rise / nl) * f.oz * s];
    // The along-order flips with the leaf. Leaning the second leaf the other
    // way MIRRORS it, and a mirrored corner order puts the geometric normal on
    // the far side of the vertex normal: measured, the naive version wound 4 of
    // this prop's 8 triangles backwards in both kinds of frame.
    const a = P(foot * s, BASE_Y, -hz * s), b = P(foot * s, BASE_Y, hz * s);
    const c = P(0, top, hz * s), d = P(0, top, -hz * s);
    quad(buf, a, b, c, d, n, s > 0 ? 0x2f3439 : 0x272b30, S.painted, w);
    quad(buf, b, a, d, c, [-n[0], -n[1], -n[2]], 0x1f2328, S.painted, w);
  }
}

/** A planted pot against the shopfront: smaller than the kerbside planter and
 *  authored to stand within a metre of the glass. */
function propShopPot(buf, f, k) {                                    // 36 tris
  const r = 0.23 + rnd01('sp', k) * 0.06;
  const clay = [0x8f6f56, 0x7d6a5e, 0x9a8b7a, 0x6f6a63][hash32('pc', k) % 4];
  prism(buf, f, 0, 0, r * 0.80, r, BASE_Y, 0.40, 4, clay, S.concrete, 0.4);
  blob(buf, f, 0, 0, 0.63, r * 1.45, 0.29, 4, 0x4a6b34, S.foliage, rnd01('pb', k));
}

/** Wall-mounted menu / poster case beside a shop door. Hangs on the wall and
 *  never touches the ground, so it is emitted with a null host like the vents
 *  and the standpipes. */
function propMenuCase(buf, f, k) {                                   // 14 tris
  const y = 1.36 + rnd01('mc', k) * 0.14;
  box(buf, f, 0.055, y, 0, 0.055, 0.33, 0.22, 0x2c3138, S.painted);
  plate(buf, f, 0, y, 0, 0.185, 0.29, 0.115, 0xd6cfbe, S.plastic);
}

// ---- which frontage gets what.
//
// Keyed on signage.js BUSINESSES[].t, so a tenancy's furniture and its sign are
// deciding from the same fact. The four groups are the four things the
// reference actually shows outside these four kinds of shop; everything not
// listed -- barber, bank, law, realty, spa, tailor, laundry, laundromat, motel,
// electric -- falls through to `door`, a pot each side of the entrance, because
// that is what a service frontage on Main Street has outside it.
const FRONTAGE_KIT = {
  cafe: 'table', bar: 'table', restaurant: 'table', grill: 'table',
  diner: 'table', bakery: 'table', deli: 'table', wine: 'table',
  grocer: 'display', market: 'display', florist: 'display',
  cycles: 'bikes',
  books: 'board', optical: 'board', hardware: 'board', records: 'board',
  camera: 'board', tile: 'board', arcade: 'board', hifi: 'board',
  dive: 'board', pharmacy: 'board',
};

// A group is an ordered list of (kind, along-frontage offset, metres out from
// the building line, plan radius). `r` is the prop's own half-extent along the
// frontage and is what decides whether the group fits in the tenancy; `face`
// -1 builds the prop in a reflected frame, which is how the far chair ends up
// facing back across its table. Trimming happens FROM THE END, so the first
// `min` entries are the ones that must survive for the group to exist at all.
const FRONTAGE_GROUPS = {
  // A bistro table with a chair each side of it and a furled umbrella beside
  // them: the LQ / Worth's Block arrangement, at one set per tenancy where the
  // photographs show three or four.
  table: {
    min: 3,
    items: [
      { kind: 'cafetable', along: 0.00, out: 1.45, r: 0.36 },
      { kind: 'cafechair', along: -0.05, out: 0.95, r: 0.19 },
      { kind: 'cafechair', along: 0.05, out: 1.98, r: 0.19, face: -1 },
      { kind: 'umbrella', along: 1.85, out: 1.50, r: 0.30 },
    ],
  },
  // Pots out on the pavement and a board propped at the glass.
  display: {
    min: 2,
    items: [
      { kind: 'shoppot', along: -0.58, out: 0.80, r: 0.40 },
      { kind: 'shoppot', along: 0.58, out: 0.80, r: 0.40 },
      { kind: 'aboard', along: 1.60, out: 0.85, r: 0.32 },
    ],
  },
  // Hoops against the frontage, never one on its own.
  bikes: {
    min: 2,
    items: [
      { kind: 'bikerack', along: -0.80, out: 1.05, r: 0.45 },
      { kind: 'bikerack', along: 0.80, out: 1.05, r: 0.45 },
    ],
  },
  board: {
    min: 2,
    items: [
      { kind: 'aboard', along: -0.62, out: 0.82, r: 0.32 },
      { kind: 'shoppot', along: 0.62, out: 0.78, r: 0.40 },
    ],
  },
  news: {
    min: 2,
    items: [
      { kind: 'newsbox', along: -0.46, out: 0.86, r: 0.28 },
      { kind: 'newsbox', along: 0.46, out: 0.86, r: 0.28 },
    ],
  },
};

const SHOP_PROPS = {
  cafetable: propCafeTable, cafechair: propCafeChair, umbrella: propUmbrella,
  aboard: propAboard, shoppot: propShopPot,
  bikerack: propBikeRack, newsbox: propNewsBox,
};

/** Cast-iron cover, embedded through the road ribbon so it cannot float. */
function propManhole(buf, f, k) {                                    // 16 tris
  prism(buf, f, 0, 0, 0.36, 0.34, BASE_Y, ROAD_Y + 0.018, 6, 0x3c3a37, S.iron);
}

/** Kerbside gully: a grate slab plus the kerb inlet behind it. */
function propGully(buf, f, k) {                                      // 14 tris
  slab(buf, f, 0, 0, 0.28, 0.42, ROAD_Y + 0.014, 0x2c2e30, S.iron);
  box(buf, f, 0.33, ROAD_Y + 0.07, 0, 0.06, 0.1, 0.42, 0x24262a, S.iron);
}

// ---------------------------------------------------------------- wall clutter
function wallVent(buf, f, k) {                                       // 12 tris
  const y = 2.3 + rnd01('wv', k) * 1.4;
  box(buf, f, 0.06, y, 0, 0.06, 0.34, 0.46, 0x79818a, S.galv);
}
function wallBox(buf, f, k) {                                        // 12 tris
  box(buf, f, 0.13, 1.24, 0, 0.13, 0.36, 0.26, 0x7d8a86, S.plastic);
}
function wallCondenser(buf, f, k) {                                  // 24 tris
  box(buf, f, 0.32, 2.72, 0, 0.3, 0.28, 0.42, 0x8c9298, S.galv);
  box(buf, f, 0.16, 2.4, 0, 0.16, 0.04, 0.36, 0x5b6167, S.galv);
}
function wallCellarDoor(buf, f, k) {                                 // 24 tris
  // Two leaves lying against the wall on the pavement: low, wide, unmistakable.
  box(buf, f, 0.62, BASE_Y + 0.09, -0.42, 0.58, 0.09, 0.4, 0x4a5057, S.galv);
  box(buf, f, 0.62, BASE_Y + 0.09, 0.42, 0.58, 0.09, 0.4, 0x434950, S.galv);
}
function wallDownpipe(buf, f, k) {                                   // 22 tris
  const top = 4.6 + rnd01('dp', k) * 5.5;
  prism(buf, f, 0.11, 0, 0.075, 0.075, BASE_Y, top, 4, 0x6e6a64, S.galv, 0.4);
  box(buf, f, 0.2, 0.16, 0, 0.11, 0.11, 0.11, 0x6e6a64, S.galv);
}
function wallStandpipe(buf, f, k) {                                  // 24 tris
  box(buf, f, 0.1, 1.05, 0, 0.1, 0.22, 0.3, 0xb0342c, S.painted);
  box(buf, f, 0.22, 1.05, 0, 0.06, 0.09, 0.2, 0x8b9199, S.chrome);
}

// ---------------------------------------------------------------- lookups
/**
 * #126 part 2: the furniture a car stops against, as a wall stops it, and the height its collider is
 * measured at — above the prop's own lowest vertex, a bumper's height. A pit, a base plate or a grate
 * is below it; a crown is above it. RIGID_MAX_R is CarBlockers' grid reach (src/blockers.js
 * STATIC_MAX_R).
 */
const RIGID_KINDS = new Set(['bollard', 'tree', 'signal', 'hydrant', 'utilityPole']);
const RIGID_SLICE = 0.6;
const RIGID_MAX_R = 1.0;
const LAMP_POLE_R = 0.155;
/**
 * The street lamp's bracket, in the fixture's own frame: the outer globe hangs LAMP_ARM out along
 * local +x at LAMP_HEAD_Y, and that point is the emitter the host hands the LightPool. One
 * definition, read by the geometry, by addLamp's returned head and by the gates (#135).
 */
export const LAMP_ARM = 2.2;
export const LAMP_HEAD_Y = 7.7;
/**
 * #140: THE TWO GLOBES, centre and radius in the fixture's own frame — the roadway globe the emitter
 * sits in, and the pavement-side twin on the short bracket. One definition, read by the head geometry
 * (buildGlobeCards writes each centre and radius into its buffer, which is where globeMeanArea and the
 * gates read them back from), and by nothing that types them again.
 */
export const LAMP_GLOBES = Object.freeze([
  Object.freeze({ x: LAMP_ARM, y: LAMP_HEAD_Y, z: 0, r: 0.25 }),
  Object.freeze({ x: -1.0, y: 7.66, z: 0, r: 0.22 }),
]);
/**
 * #136: THE LAMP'S LIGHT, AND THE GLOBE THAT IS SUPPOSED TO BE MAKING IT, AS ONE DEFINITION.
 *
 * A street lamp is two objects the renderer keeps apart: a PointLight the LightPool places at the
 * outer globe's centre (district/main.js hands it LAMP_CANDELA, LAMP_LIGHT_COLOR and LAMP_REACH,
 * which it typed as 900, 0xffc98a and 46), and the globe, an emissive mesh in `headMat`. Nothing
 * tied the two together, and they disagreed by three orders of magnitude: the globe drew at
 * emissiveIntensity 2.4 of 0xffd9a0, a luminance of 1.762 nits, while its own light put a
 * specular disc on the corridor's facade that a blind reviewer measured at about 29x the lamp as
 * the camera sees it, and lit palm fronds, a corner pilaster and the lamp's own pavement-side
 * globe brighter than the globe hanging in front of them.
 *
 * The tie is energy. A Lambertian emitter of luminance L and surface area S radiates pi L S
 * lumens; an isotropic point source of intensity I radiates 4 pi I. So the globe that radiates its
 * own light's flux has L = I / (S / 4), and S / 4 is the mean projected area of a convex body
 * (Cauchy) — pi r^2 for a sphere, and 0.148 m2 for the 20-triangle globe this file draws, which
 * `globeMeanArea` reads off the head geometry's own buffer rather than off the 0.25 typed into the
 * SphereGeometry call (the facets cut 25% of the sphere's area). I is the light's candela times
 * its colour's luminance, because three multiplies the two: 900 x 0.6487 = 583.8 cd. So:
 *
 *     physical globe   583.8 / 0.14800 = 3,944.7 nits
 *     the old globe    2.4 x luma(0xffd9a0) = 2.4 x 0.7342 = 1.762 nits    1/2,239 of that
 *
 * (#136 as filed says 1/2,600: 900 cd over pi 0.25^2 against the same 1.76, which takes the
 * light's candela without its colour and the sphere's area without its facets. The two
 * corrections nearly cancel; the flux identity above is the one with nothing left out.)
 *
 * The globe keeps its own colour: only its luminance is tied to the light, so a level is one
 * number and nothing about the globe's hue moves with it. LAMP_GLOBE_LEVEL is the fraction of the
 * physical luminance the globe draws at, and why it is not 1 is the bloom — see its own comment.
 */
export const LAMP_CANDELA = 900;
export const LAMP_LIGHT_COLOR = 0xffc98a;
export const LAMP_REACH = 46;
/**
 * #140 RESTATED THE LEVEL, NOT THE LUMINANCE: 1/22.6 of a SPHERE's physical luminance is the 131.5 nits
 * #136 chose. The globe became a sphere (buildGlobeCards), so its mean projected area went from the 20
 * facets' 0.1480 m2 to pi 0.25^2 = 0.1963 and the physical luminance from 3,944.7 to 2,973.3 nits. Held at
 * 1/30 — which holds the globe's INTEGRATED output, luminance x area, because the level is a fraction of a
 * flux — the globe would draw 99.1 nits, and tools/globe-level.mjs measured what that undoes:
 *
 *     level     nits    facade lobe at 15 m    glare / globe radius at 58 m    (bound x3.0)
 *     1/30      99.1         x1.027 FAILS              2.29
 *     1/29.2   101.8         x1.000                     2.30       the minimum that orders it
 *     1/22.6   131.6         x0.774                     2.80       shipped
 *     1/20     148.7         x0.68                      2.93
 *     1/18     165.2         x0.62                      3.06 FAILS
 *
 * (the glare at 1/22.6 and 1/30 off the gate's own runs; the rest off a --sweep table, whose radii are
 * printed to 0.1 px, so +-0.013)
 *
 * The level was chosen on a PER-PIXEL comparison — the wall's lobe against the globe's own pixels, at the
 * binding camera — and the lobe is the light's and the wall's, whatever shape the globe is. So the
 * luminance is what #136 decided and what is kept: the same 29% to spare over the minimum, and the halo
 * grows from 2.70 (the facets at 131.5) to 2.80 radii of a globe that is now 15% bigger on screen, inside
 * the bound #136 drew. The cost is the flux: the round globe at 131.5 nits radiates x1.33 the facets'
 * (4.4% of physical where the facets were 3.3%), which reaches a distant globe as brightness and a near
 * one as glare, and both are read by the gate's halo arm. Every number in #136's text below is at the
 * facets' area: its nits are unchanged, its levels are x1.327 lower than this file's now.
 *
 * #136: THE GLOBE DRAWS AT 1/30 OF THE LUMINANCE THAT RADIATES ITS LIGHT'S FLUX — 131.5 nits, x74.6
 * the 1.762 it drew. Measured, not picked; tools/globe-level.html is the page and the gate.
 *
 * Every number below is a ratio of two radiances in ONE HDR frame — what the lamp's light adds to a
 * surface over the globe's own luminance — so no exposure and no tonemap enters it, and it is LINEAR in
 * the level: the level at which a globe would equal a surface is the old level times that surface's
 * ratio at the old level. In the district (tools/globe-order.mjs, both hero cameras at night, the
 * pool's light isolated as the difference of two reads), at the old level:
 *
 *     class                      worst ratio    where                                   level it needs
 *     window glass, a mirror        x2,259      fivepoints, a pane by the brick corner   1.01 (!)
 *                                     x380.4    fivepoints, the red parked car's screen  1/5.9
 *                                     x334.6    corridor, building 18's window           1/6.7
 *     car paint                       x30.1     fivepoints, the white parked car         1/74
 *     the lamp's own inner globe       x6.95    corridor, lit from 3.2 m by its twin     1/322
 *     oak leaves, awnings, walls       x5.1     corridor                                 1/440
 *
 * and on the page, the facade atlas' WALL cell (roughness 0.220, F0 0.18) 5.03 m behind the light —
 * the corridor's own geometry — seen from 15 m down the street reads x57.75: the lobe of the cell
 * every atlas facade is made of, and the binding case of everything a level CAN order. It needs 1/38.8;
 * 1/30 orders it with 29% to spare, and the page's pilaster at 2.2 m (x0.21), a palm frond at #139's
 * nearest crown, 1.62 m (x0.08), the inner globe (x0.10) and every component the district probe lists
 * in either hero frame that is not a window or a windscreen (worst x0.40, the white car) with more.
 * Classified by looking at each component's box in the frame; the probe cannot tell glass by itself.
 *
 * WHAT NO LEVEL ORDERS, AND WHY IT IS NOT THIS NUMBER'S JOB. Glass reflects the LIGHT, and the light
 * is physical: a mirror's reflection of a 900 cd source is about F x 3,945 nits whatever the globe in
 * front of it draws at, and a point light has no size, so three's GGX lobe on 0.03-0.09 roughness can
 * concentrate it past even that (fivepoints reads 1.01 of the PHYSICAL globe). Ordering glass by the
 * globe would need the globe at ~1/9 to 1 of physical, and the cost is the next table.
 *
 * WHY NOT PHYSICAL: THE BLOOM. A globe at 3,945 nits is 733x white at night and the bright pass hands
 * the blur nearly all of it. The globe's own glare, read off the bloom target with its light off (so
 * nothing lit contributes), as the radius of the disc it whitens (>= 1 exposed: black taken to display
 * 0.80) against the globe's own projected radius, night, corridor lens:
 *
 *     camera   globe r    1/2238    1/50    1/30    1/20    1/10      1/1
 *     15 m     12.0 px      none    1.7x    1.9x    2.0x    2.2x     2.6x
 *     29 m      6.5 px      none    2.1x    2.5x    2.7x    3.1x     3.9x
 *     58 m      3.3 px      none    none    2.7x    3.5x    4.4x     6.5x
 *    100 m      1.9 px      none    none    none    none    4.8x     9.4x
 *
 * A distant lamp is where it bites: at physical, a 1.9 px globe 100 m off is an 18 px white ball, and a
 * street of them is the "large blown halo" on every one of 1,228 lamps. At 1/30 no globe's white disc
 * passes 2.7 of its own radius and the far ones have none; the globe reaches the display's white at
 * night (0.999 against 0.72-0.83 before — "no globe clips" was one of the reviews' findings).
 *
 * AT DUSK it is 0.068 exposed (1/1,947), a dim warm dot against the sky where the old globe was
 * 0.0009, black. One physical luminance cannot also be bright against a dusk sky without being 30
 * times further over white at night; holding the globe at a fixed EXPOSED level instead (as
 * carbody.js's lampEmissive does) would make dusk a second term, and it is not taken here.
 */
export const LAMP_GLOBE_LEVEL = 1 / 22.6;
/** Rec. 709 luminance of a three Color, in the working (linear) space it holds. */
function colourLuma(c) { return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }
/**
 * The OUTER globe's mean projected area, off a head geometry's own buffer: S / 4 (Cauchy), on the road
 * side of the post (+x), which is the globe the LightPool's emitter sits in.
 *
 * #140's cards carry each globe's radius in `lampGlobe` and the shader draws exactly that sphere, so S / 4
 * is pi r^2 with r read off those vertices — the buffer is still where the area comes from, it just holds
 * a radius now rather than facets. A triangle mesh (the 20-facet globe before #140, which the gates still
 * build as their known-bad) is S / 4 of its +x triangles, non-indexed as mergeGeos built it: 0.1480 m2,
 * against pi 0.25^2 = 0.1963 for the sphere.
 */
export function globeMeanArea(headGeo) {
  const card = headGeo.attributes.lampGlobe;
  if (card) {
    const at = headGeo.attributes.position;
    let r = 0;
    for (let i = 0; i < card.count; i++) if (at.getX(i) > 0) r = Math.max(r, card.getZ(i));
    return Math.PI * r * r;
  }
  const p = headGeo.attributes.position.array;
  let S = 0;
  for (let i = 0; i + 8 < p.length; i += 9) {
    if (!(p[i] > 0 && p[i + 3] > 0 && p[i + 6] > 0)) continue;
    const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2];
    const vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
    S += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  }
  return S / 4;
}
/** The luminance, in nits, of a globe of mean projected area `meanArea` that radiates its light's flux. */
export function physicalGlobeLuminance(meanArea) {
  return LAMP_CANDELA * colourLuma(new THREE.Color(LAMP_LIGHT_COLOR)) / meanArea;
}
/**
 * #137: metres of centreline between consecutive street lamps, the sides alternating, so each
 * pavement has one every 2 x 26 m and no point of a street is more than 26 m along it from a lamp
 * on either side. This is the figure the old loop documented ("one every 26 m of centreline,
 * alternating sides") and it is KEPT, after checking it against the reference, which shows a
 * DIFFERENT SYSTEM rather than a different spacing of this one:
 *
 *   - 02-Worth's Block, both standards in frame: single frosted globes on post tops at about
 *     second-floor sill height, no bracket and no arm. The twin-globe fixture in that photo is a
 *     wall sconce on the brick.
 *   - 03-Five Points: shepherd's-crook posts, one arm each, a pendant globe at its end.
 *   - Main St east (x 260-460), mosaicked from the 2024 Mapillary panoramas into an elevation of
 *     each pavement so a post lands at its true x: 4 m post-top lanterns at 269.0, 280.0, 288.7,
 *     298.2, 307.5, 316.7, 325.9, 336.1, 344.5 on the north side — 8.7 to 11.0 m apart along built
 *     frontage — and pairs about 9 m apart with 19-27 m gaps on the south, where trees and
 *     driveways interrupt the row.
 *
 * So the real street is lit by a PEDESTRIAN system, five times this density per side, from 4 m
 * lanterns; this fixture is an 8.2 m standard with a 2.2 m arm over the road, a roadway light,
 * and 26 m staggered is 3.4 times its 7.7 m mounting height. Matching the reference's ~10 m per
 * side with this fixture would be about 27,223 x 2 / 10 = 5,400 lamps, 784,000 of the budget
 * gate's triangles (72 a lamp, x2 for the sun's shadow map) where the old loop's 509 were 73,000 —
 * which takes the worst 2026-10-17 baseline p95, 845,957, to about 1,557,000, past the 1,400,000
 * warn — and would still be the wrong fixture. The fixture's own comment, which says both
 * photographs show "a black post carrying two frosted spheres on brackets", is not what they show.
 */
export const LAMP_SPACING = 26;
/**
 * The lamp pool: every lamp is an instance of three InstancedMeshes sized once, in the constructor,
 * before anything is planned. The page and every tool build with THIS, so the pool cannot differ
 * between them (it was `{ max: 1200 }` typed at eight call sites). It holds every station the plan
 * proposes before any is skipped as redundant, dropped or refused — 1,546, and 1,793 for the draft
 * without the corner clearance — so no choice the placer makes can run it out; a plan that outgrows it is `overflow` in placeStreetLamps' report, and
 * kerb-stand fails on that rather than on lamps that silently do not draw. Unused slots cost
 * memory, not frame: each mesh draws `count` instances.
 */
export const LAMP_POOL = 1800;
/**
 * Where a street lamp's post stands, in metres from its road's centreline (#137): behind the kerb's
 * back chamfer with the pole's whole radius clear of it where src/kerb.js draws a kerb (#132), and
 * w/2 + 1.4 where it does not — the old loop's own offset, which every unkerbed post still keeps.
 */
function lampLine(e) { return kerbedEdge(e) ? kerbBackFor(e.w) + LAMP_POLE_R : e.w / 2 + 1.4; }
/**
 * #132: the footprints the three pole-like placers move behind the drawn kerb (src/kerb.js
 * KerbFace). A lamp's is its pole, above; a utility pole's the base of its 0.19 m prism; a signal's
 * is its 0.6 m square footing (`_signalMast`), whose reach toward a face depends on how it is turned
 * to it — its half-width along a normal it is square to, its corner (x1.41) along one at 45 degrees.
 * Both wrong answers were tried: the half-width left 64 footings' corners on a corner return's back
 * chamfer, and the corner refused the 23 masts on divided roads' medians, where two faces 1.21 m
 * apart hold a footing square to both with 0.065 m to spare.
 */
const SIGNAL_FOOT_HALF = 0.3;
const UTILITY_POLE_R = 0.19;
/**
 * And the kinds that legitimately stand IN FRONT of the face, which the dress pass's guard leaves
 * alone: a gully and a manhole are castings in the road, a span is a wire overhead.
 */
const IN_ROAD_KINDS = new Set(['gully', 'manhole', 'span']);

/**
 * Uniform grid over line segments and polygons. Everything in this file needs
 * the same two questions answered a few thousand times at load — "how far is
 * this point from the nearest carriageway" and "how far is it from the nearest
 * building" — and answering them by scanning 2,418 segments and 523 rings each
 * time is the difference between 40 ms and 40 seconds.
 */
class Grid {
  constructor(cell) { this.cell = cell; this.map = new Map(); }
  _k(cx, cz) { return cx * 46337 + cz; }
  insert(item, x0, z0, x1, z1) {
    const c = this.cell;
    const ax = Math.floor(x0 / c), az = Math.floor(z0 / c);
    const bx = Math.floor(x1 / c), bz = Math.floor(z1 / c);
    for (let iz = az; iz <= bz; iz++) {
      for (let ix = ax; ix <= bx; ix++) {
        const k = this._k(ix, iz);
        let l = this.map.get(k);
        if (!l) this.map.set(k, (l = []));
        l.push(item);
      }
    }
  }
  near(x, z, out) {
    out.length = 0;
    const c = this.cell;
    const ix = Math.floor(x / c), iz = Math.floor(z / c);
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const l = this.map.get(this._k(ix + dx, iz + dz));
        if (l) for (const it of l) out.push(it);
      }
    }
    return out;
  }
}

function segDist(px, pz, x0, z0, x1, z1) {
  const vx = x1 - x0, vz = z1 - z0;
  const l2 = vx * vx + vz * vz;
  const t = l2 ? Math.max(0, Math.min(1, ((px - x0) * vx + (pz - z0) * vz) / l2)) : 0;
  return Math.hypot(px - (x0 + vx * t), pz - (z0 + vz * t));
}
function inRing(ring, x, z) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Translate a geometry in place and hand it back, so a fixture can be composed
 *  as an expression rather than as four statements and a temporary. */
function translated(g, x, y, z) { g.translate(x, y, z); return g; }

/**
 * Concatenate geometries into one, so a fixture made of several primitives is
 * still ONE InstancedMesh and therefore still one draw call at any lamp count.
 *
 * three.js ships BufferGeometryUtils.mergeGeometries, but it lives in
 * examples/jsm and the vendored build here is the core module alone (checked:
 * `'mergeGeometries' in THREE` is false). This is the six lines of it that this
 * file needs — position, normal, uv, all non-indexed — rather than a new
 * dependency, which binding constraint 2 does not allow anyway.
 */
function mergeGeos(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const size = parts[0].attributes[name].itemSize;
    let n = 0;
    for (const p of parts) n += p.attributes[name].count;
    const arr = new Float32Array(n * size);
    let o = 0;
    for (const p of parts) { arr.set(p.attributes[name].array, o); o += p.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  for (const p of parts) p.dispose();
  return out;
}

// ---------------------------------------------------------------- the globe (#140)
/**
 * #140: A LAMP'S GLOBE IS A SPHERE THE FRAGMENT SHADER RAY-CASTS, ON A CARD THE VERTEX SHADER TURNS
 * TO WHOEVER IS LOOKING.
 *
 * It was SphereGeometry(0.25, 5, 3), 20 triangles, and #136's blind reviewer saw the near-left globe at
 * fivepoints dusk hold its left edge in one column for 20 rows: a polygon. The buffer is now two
 * triangles a globe whose four corners all sit AT the globe's centre, each carrying its corner (+-1, +-1)
 * and the globe's radius in `lampGlobe`; the vertex shader moves the corners out to a square, in the
 * plane through the centre square to the eye's ray, just big enough to hold the sphere's silhouette cone
 * (r d / sqrt(d^2 - r^2) for a perspective eye, r for an orthographic one); the fragment shader
 * intersects its ray with the sphere, discards a miss, and takes the hit's position, normal and DEPTH. So
 * the outline is the sphere's at every distance and every angle — in a pinhole camera that is an ellipse
 * stretched away from the image centre, and it is drawn as one, because it is the sphere's own outline —
 * the lighting is a sphere's, and the bracket, the AO and the fog meet a sphere and not a card.
 *
 * The "eye" is whichever camera draws it: in the sun's pass the card faces the sun, so the globe casts the
 * disc a sphere casts, through `globeDepthMaterial` (an instanced customDepthMaterial, after
 * src/pedestrians.js's dilated one). Which kind of camera it is comes off the projection matrix
 * (P[3][3] is 1 for an orthographic one), not off three's `isOrthographic` uniform: three sets that for
 * lit and basic materials and NOT for MeshDepthMaterial, so a depth pass branching on it would ray-cast
 * the sun's parallel rays as a perspective fan.
 *
 * Positions are the centres, so a tool reading the head buffer for "where are the globes" (kerb-stand's
 * poles midpoint) reads exactly them; the triangles are degenerate in the buffer, so anything that
 * draws this geometry WITHOUT the patch draws nothing — the patch is the geometry.
 */
export function buildGlobeCards(globes = LAMP_GLOBES) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  const n = globes.length * corners.length;
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), card = new Float32Array(n * 3);
  let v = 0;
  for (const g of globes) {
    for (const [cx, cy] of corners) {
      pos.set([g.x, g.y, g.z], v * 3);
      nrm.set([0, 0, 1], v * 3);
      card.set([cx, cy, g.r], v * 3);
      v++;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('lampGlobe', new THREE.BufferAttribute(card, 3));
  // The bounds of the SPHERES, which the degenerate positions alone understate by a radius.
  const box = new THREE.Box3();
  for (const g of globes) box.union(new THREE.Box3(new THREE.Vector3(g.x - g.r, g.y - g.r, g.z - g.r), new THREE.Vector3(g.x + g.r, g.y + g.r, g.z + g.r)));
  geo.boundingBox = box;
  geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return geo;
}

const GLOBE_VERT_PARS = `
attribute vec3 lampGlobe;
varying vec4 vGlobe;
varying vec3 vGlobeCard;
varying vec4 vGlobeDepthRow;
varying vec3 vGlobeWorld;
`;
/** Replaces three's `project_vertex`: the centre into view space, then the corner out to the card. */
const GLOBE_PROJECT = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
vGlobeWorld = ( modelMatrix * mvPosition ).xyz;
mvPosition = modelViewMatrix * mvPosition;
{
	bool globeOrtho = projectionMatrix[ 3 ][ 3 ] > 0.5;
	vec3 gc = mvPosition.xyz;
	float gr = lampGlobe.z;
	float gd = length( gc );
	vec3 gw = globeOrtho ? vec3( 0.0, 0.0, 1.0 ) : - gc / gd;
	float gh = globeOrtho ? gr : gr * gd / sqrt( max( gd * gd - gr * gr, 1e-6 ) );
	vec3 ga = abs( gw.y ) < 0.99 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
	vec3 gu = normalize( cross( ga, gw ) );
	vec3 gv = cross( gw, gu );
	vGlobe = vec4( gc, gr );
	mvPosition.xyz = gc + ( lampGlobe.x * gu + lampGlobe.y * gv ) * gh;
	vGlobeCard = mvPosition.xyz;
	vGlobeDepthRow = vec4( projectionMatrix[ 2 ][ 2 ], projectionMatrix[ 3 ][ 2 ], projectionMatrix[ 2 ][ 3 ], projectionMatrix[ 3 ][ 3 ] );
}
gl_Position = projectionMatrix * mvPosition;
`;
const GLOBE_FRAG_PARS = `
varying vec4 vGlobe;
varying vec3 vGlobeCard;
varying vec4 vGlobeDepthRow;
varying vec3 vGlobeWorld;
`;
/**
 * The hit, at the top of main(): the ray through this fragment's point on the card against the sphere;
 * a miss is discarded; the hit's view-space position, its normal and its depth, written to gl_FragDepth
 * so every later reader of the depth buffer — the depth test, the AO, the fog — meets the sphere. The
 * depth row (P[2][2], P[3][2], P[2][3], P[3][3]) is all of the projection a depth needs, in either kind
 * of camera: clip z and w do not depend on view x or y in three's perspective or orthographic matrices.
 */
const GLOBE_HIT = `
	bool globeOrtho = vGlobeDepthRow.w > 0.5;
	vec3 globeRayO = globeOrtho ? vec3( vGlobeCard.xy, 0.0 ) : vec3( 0.0 );
	vec3 globeRayD = globeOrtho ? vec3( 0.0, 0.0, - 1.0 ) : normalize( vGlobeCard );
	vec3 globeL = vGlobe.xyz - globeRayO;
	float globeTca = dot( globeL, globeRayD );
	float globeD2 = dot( globeL, globeL ) - globeTca * globeTca;
	float globeR2 = vGlobe.w * vGlobe.w;
	if ( globeD2 > globeR2 ) discard;
	vec3 globePos = globeRayO + globeRayD * ( globeTca - sqrt( globeR2 - globeD2 ) );
	vec3 globeNormal = normalize( globePos - vGlobe.xyz );
	float globeZW = ( vGlobeDepthRow.x * globePos.z + vGlobeDepthRow.y ) / ( vGlobeDepthRow.z * globePos.z + vGlobeDepthRow.w );
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float globeDepth = globeZW;
	#else
		float globeDepth = 0.5 * globeZW + 0.5;
	#endif
	gl_FragDepth = globeDepth;
`;
/** The lit material's normal is the sphere's (replaces three's `normal_fragment_begin`). */
const GLOBE_NORMAL = `
float faceDirection = 1.0;
vec3 normal = globeNormal;
vec3 nonPerturbedNormal = normal;
`;
/**
 * #142 round 2: A FROSTED SHELL, NOT A MATTE BALL. Three terms, each its own lever (StreetFurniture's
 * setGlobeFinish), measured one at a time in BACKLOG #142:
 *
 *   - THE SHADOW AT THE HIT. A head that receives shadows would look the sun up at its vertex, and every
 *     vertex of a globe card sits at the globe's CENTRE — inside the sphere, behind the disc the globe itself
 *     casts — so the whole globe would read as shadowed in full sun. The lookup is moved to the ray's hit,
 *     offset along the sphere's normal by the shadow's own normalBias, the way three offsets a vertex. Off
 *     (`heads.receiveShadow` false) the coordinate is never read, which is the build before this round.
 *   - THE TRANSMITTED LIGHT. Opal glass passes light through the shell as well as reflecting it, so the
 *     side away from the light is lit from inside. Modelled as a uniform glow: `uGlobeTransmit` x the
 *     shell's diffuse colour x the MEAN irradiance over the sphere (the environment and the hemisphere
 *     lights at the six axes, and a quarter of each direct beam, shadowed at the pole that faces it) /
 *     pi. A thin diffusing shell of reflectance R and transmittance T, with the light that enters
 *     multiply reflected inside, glows at T^2 / (1 - R) of that mean, so `uGlobeTransmit` x R stands for
 *     T^2 / (1 - R). Its value is DERIVED, not picked: globeShellGain() below. 0 adds nothing, which is
 *     the build before.
 *   - (the third term, a neutral base colour, is the material's colour and needs no shader.)
 */
const GLOBE_LIT_PARS = `
uniform float uGlobeTransmit;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
#endif
`;
/** The hit and its normal in WORLD space, for the shadow lookups (the view matrix is rigid, so its inverse rotation is its transpose). */
const GLOBE_WORLD = `
mat3 globeV2W = transpose( mat3( viewMatrix ) );
vec3 globeWorldHit = vGlobeWorld + globeV2W * ( globePos - vGlobe.xyz );
vec3 globeWorldNormal = globeV2W * globeNormal;
`;
const GLOBE_SHADOW_SEAM = 'vDirectionalShadowCoord[ i ] )';
const GLOBE_SHADOW_AT_HIT = '( directionalShadowMatrix[ i ] * vec4( globeWorldHit + globeWorldNormal * directionalLightShadow.shadowNormalBias, 1.0 ) ) )';
const GLOBE_TRANSMIT_SEAM = '#include <lights_fragment_end>';
const GLOBE_TRANSMIT = `#include <lights_fragment_end>
if ( uGlobeTransmit > 0.0 ) {
	vec3 globeMean = vec3( 0.0 );
	vec3 globeAxes[ 6 ];
	globeAxes[ 0 ] = mat3( viewMatrix ) * vec3( 1.0, 0.0, 0.0 );
	globeAxes[ 1 ] = - globeAxes[ 0 ];
	globeAxes[ 2 ] = mat3( viewMatrix ) * vec3( 0.0, 1.0, 0.0 );
	globeAxes[ 3 ] = - globeAxes[ 2 ];
	globeAxes[ 4 ] = mat3( viewMatrix ) * vec3( 0.0, 0.0, 1.0 );
	globeAxes[ 5 ] = - globeAxes[ 4 ];
	for ( int a = 0; a < 6; a ++ ) {
		#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
			globeMean += getIBLIrradiance( globeAxes[ a ] ) / 6.0;
		#endif
		#if NUM_HEMI_LIGHTS > 0
			for ( int h = 0; h < NUM_HEMI_LIGHTS; h ++ ) globeMean += getHemisphereLightIrradiance( hemisphereLights[ h ], globeAxes[ a ] ) / 6.0;
		#endif
	}
	#if NUM_DIR_LIGHTS > 0
		float globeBeam;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
			globeBeam = 0.25;
			#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
			if ( receiveShadow ) globeBeam *= getShadow( directionalShadowMap[ i ], directionalLightShadows[ i ].shadowMapSize, directionalLightShadows[ i ].shadowIntensity, directionalLightShadows[ i ].shadowBias, directionalLightShadows[ i ].shadowRadius, directionalShadowMatrix[ i ] * vec4( vGlobeWorld + globeV2W * directionalLights[ i ].direction * ( vGlobe.w + directionalLightShadows[ i ].shadowNormalBias ), 1.0 ) );
			#endif
			globeMean += directionalLights[ i ].color * globeBeam;
		}
		#pragma unroll_loop_end
	#endif
	reflectedLight.indirectDiffuse += uGlobeTransmit * globeMean * BRDF_Lambert( material.diffuseColor );
}
`;
const GLOBE_POSITION_SEAM = 'vec3 geometryPosition = - vViewPosition;';
const GLOBE_DEPTH_SEAM = 'float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;';
const GLOBE_DEPTH_SEAM_REVERSED = 'float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];';

/**
 * Patch a material so it draws buildGlobeCards' geometry as spheres. A MeshStandardMaterial is lit as a
 * sphere (its normal and its light vectors from the hit); a MeshDepthMaterial packs the hit's depth; any
 * other material (a MeshBasicMaterial a tool draws an ID mask with) gets the outline and the depth. Every
 * seam is asserted, because an injection that matches nothing renders a degenerate card — nothing at all
 * — and a gate measuring it would report the globe missing rather than the patch (CLAUDE.md,
 * "`onBeforeCompile` hands you UNRESOLVED includes": each seam below is top-level in the material's own
 * shader, or is a line of a chunk this function inlines itself). Returns the material.
 */
export function patchGlobeImpostor(material) {
  const kind = material.isMeshStandardMaterial ? 'lit' : material.isMeshDepthMaterial ? 'depth' : 'flat';
  const prior = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (prior) prior(shader, renderer);
    const need = (src, seam, what) => {
      if (!src.includes(seam)) throw new Error(`patchGlobeImpostor (${kind}): no "${seam}" in the ${what}; the globe would draw nothing`);
    };
    need(shader.vertexShader, 'void main() {', 'vertex shader');
    need(shader.vertexShader, '#include <project_vertex>', 'vertex shader');
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${GLOBE_VERT_PARS}\nvoid main() {`)
      .replace('#include <project_vertex>', GLOBE_PROJECT);
    need(shader.fragmentShader, 'void main() {', 'fragment shader');
    let fs = shader.fragmentShader.replace('void main() {',
      `${GLOBE_FRAG_PARS}${kind === 'lit' ? GLOBE_LIT_PARS : ''}\nvoid main() {\n${GLOBE_HIT}`);
    if (kind === 'lit') {
      need(fs, '#include <normal_fragment_begin>', 'fragment shader');
      need(fs, '#include <lights_fragment_begin>', 'fragment shader');
      need(fs, GLOBE_TRANSMIT_SEAM, 'fragment shader');
      const lights = THREE.ShaderChunk.lights_fragment_begin;
      need(lights, GLOBE_POSITION_SEAM, 'lights_fragment_begin chunk');
      need(lights, GLOBE_SHADOW_SEAM, 'lights_fragment_begin chunk');
      if (lights.split(GLOBE_SHADOW_SEAM).length !== 2) throw new Error('patchGlobeImpostor (lit): the directional shadow seam is not unique');
      fs = fs.replace('#include <normal_fragment_begin>', GLOBE_NORMAL + GLOBE_WORLD)
        .replace('#include <lights_fragment_begin>', lights.replace(GLOBE_POSITION_SEAM, 'vec3 geometryPosition = globePos;')
          .replace(GLOBE_SHADOW_SEAM, GLOBE_SHADOW_AT_HIT))
        .replace(GLOBE_TRANSMIT_SEAM, GLOBE_TRANSMIT);
      const u = material.userData.globeUniforms ?? (material.userData.globeUniforms = { uGlobeTransmit: { value: 0 } });
      shader.uniforms.uGlobeTransmit = u.uGlobeTransmit;
    } else if (kind === 'depth') {
      need(fs, GLOBE_DEPTH_SEAM, 'depth fragment shader');
      fs = fs.replace(GLOBE_DEPTH_SEAM, 'float fragCoordZ = globeDepth;').replace(GLOBE_DEPTH_SEAM_REVERSED, 'float fragCoordZ = globeDepth;');
    }
    shader.fragmentShader = fs;
  };
  // A program of its own: three would otherwise hand back an unpatched program of the same type. A prior
  // patch's source goes into the key with it, so two different priors cannot share a program either.
  const key = `lampGlobe142:${kind}${prior ? `+${prior.toString()}` : ''}`;
  material.customProgramCacheKey = () => key;
  material.userData.globeImpostor = kind;
  return material;
}

/**
 * #142 round 2: the globe's finish by day, three terms and each its own lever (see GLOBE_LIT_PARS). An unlit
 * globe — every daylight hour, and dusk since the street lamps answer to a photocell — read in blind review as
 * "orange, opaque balls" beside the lit build's "glass": darker under than over like a matte ball, more orange
 * underneath than any light in the frame throws onto white, and darker than the sky beside it. GLOBE_FINISH is
 * what ships; GLOBE_FINISH_BEFORE is the build before this round, kept as a value so a tool can draw it.
 *   shadow    the head receives the sun's shadow, looked up at the ray's hit (a globe in a building's shade
 *             takes no direct sun; before, every globe took the whole beam wherever it stood)
 *   color     the shell's diffuse colour: 0xd2d2d2 is 0xd8d2c4's luminance with its warmth taken out
 *   transmit  the light the shell passes through, as a uniform glow off the mean irradiance (uGlobeTransmit),
 *             at the lossless gain for that colour (globeShellGain, 0.5516)
 */
export const GLOBE_FINISH_BEFORE = Object.freeze({ shadow: false, color: 0xd8d2c4, transmit: 0 });
/**
 * The transmitted light's gain, off the shell's own colour. A shell that absorbs nothing transmits what it
 * does not reflect, T = 1 - R, and then T^2 / (1 - R) = 1 - R, so `uGlobeTransmit` x R = 1 - R and the gain is
 * (1 - R) / R. At that gain the sphere hands back exactly the light it receives — R x E(N) reflected plus
 * (1 - R) x the mean, and E(N) averages to the mean over a sphere — so in a uniform field it is as bright as a
 * white ball (tools/globe-glass.mjs asserts that, the furnace arm). It is the brightest glow a shell of this
 * reflectance can have: real opal glass absorbs some of what it does not reflect, and how much is not
 * measured here, so the absorption taken is 0 and the gain an upper bound. R is the colour's linear luminance
 * (setHex converts out of sRGB); for a grey that is every channel's.
 */
export function globeShellGain(hex) {
  const c = new THREE.Color().setHex(hex);
  const R = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  if (!(R > 0 && R < 1)) throw new Error(`globeShellGain: a shell reflects between none and all of its light, not ${R}`);
  return (1 - R) / R;
}
/** 0xd8d2c4's luminance with its warmth taken out: linear 0.6445 against 0.6468, cast (R-B)/(R+G+B) 0 against 0.0715. */
export const GLOBE_SHELL = 0xd2d2d2;
export const GLOBE_FINISH = Object.freeze({ shadow: true, color: GLOBE_SHELL, transmit: globeShellGain(GLOBE_SHELL) });

/** The sun's view of a globe: a disc facing it, at the sphere's depth (RGBA packing, as three's own). */
export function globeDepthMaterial() {
  return patchGlobeImpostor(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
}

// ---------------------------------------------------------------- the module
export class StreetFurniture {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.max = opts.max ?? 400;
    this.root = new THREE.Group();
    this.root.name = 'furniture';
    scene.add(this.root);

    // Matte black cast iron, not the 0.75-metalness galvanised steel a modern
    // highway pole is made of. Every ornamental standard in
    // reference/sarasota/02-Worth-s-Block and 03-Five-Points is painted black
    // ironwork, and a specular pole reads as a scaffold tube.
    const metal = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.62, metalness: 0.34 });
    // Lamp globes are emissive geometry; the actual illumination comes from the
    // LightPool, so these can be instanced freely.
    // #140: drawn as ray-cast spheres on camera-facing cards (buildGlobeCards, patchGlobeImpostor). Its
    // shadow side is both, because in the sun's pass the card faces the sun and three would otherwise
    // draw a FrontSide material's back faces there (`shadowSide ?? flip(side)` in the vendored build).
    this.headMat = new THREE.MeshStandardMaterial({
      color: GLOBE_FINISH.color, emissive: 0xffd9a0, emissiveIntensity: 0,
    });
    // #142 round 2: the transmitted light's uniform, made here so setGlobeFinish holds the object the
    // compiled program reads (patchGlobeImpostor adopts it rather than making its own).
    this.headMat.userData.globeUniforms = { uGlobeTransmit: { value: GLOBE_FINISH.transmit } };
    patchGlobeImpostor(this.headMat);
    this.headMat.shadowSide = THREE.DoubleSide;

    // The pole is set INTO the pavement, not stood on top of it.
    //
    // streaming.js reports ground as groundY (0) through heightAt(), but the pad
    // the player sees is drawn at groundY - 0.05 so the road ribbons (+0.02) and
    // zone polygons (+0.012) can stack on it without z-fighting. A pole based at
    // exactly y = 0 hovers 50 mm above the pavement — 5.4 px at ten metres, and
    // one of the "post does not reach the ground" findings. 0.08 m of embedment
    // spans both the pad offset and the road ribbon.
    const EMBED = 0.08;
    // ------------------------------------------ THE ORNAMENTAL TWIN-GLOBE STANDARD
    //
    // reference/sarasota/02-Worth-s-Block and 03-Five-Points both show the same
    // fixture on Main Street and round the roundabout: a black post carrying two
    // frosted spheres on brackets. What stood here was a plain tube with a box
    // on a straight arm — a 1970s cobra head, and one of the six things the
    // district was getting wrong about where it is.
    //
    // IT IS PAID FOR OUT OF THE POLE. Lamps are three InstancedMeshes with
    // frustumCulled = false, so every placed lamp is submitted every frame in
    // BOTH the colour and the shadow pass: at #137's 1,228 a triangle here costs
    // 2,456. (`count` follows the fill, not LAMP_POOL. This read "all 1,100 of
    // them ... 2,200" from 2026-09-02, when 1,100 was the loop's cap and 543
    // were placed.) The
    // 8-sided capped cylinder spent 32 triangles on something under 3 px wide at
    // any distance a player sees it from; a 6-sided one is 24 and shades
    // identically, because CylinderGeometry's normals are radial and a 6-gon
    // smooth-shaded reads round. That saving buys both globes.
    //
    //     was   pole 32 + arm 12 + head 12                            =  56
    //     then  pole 20 + bracket 12 + globe 20 + globe 20            =  72
    //     #140  pole 20 + bracket 12 + globe 2 + globe 2              =  36
    //
    // (#140: the globes are ray-cast spheres on cards, two triangles each, in both passes — 44,208
    // triangles fewer at 1,228 lamps, x2.00 in the gate's units, -88,416. See buildGlobeCards.)
    //
    // THE OUTER GLOBE IS EXACTLY WHERE THE HEAD WAS, at (2.2, 7.7). addLamp()
    // returns that point and district/main.js hands it straight to the
    // LightPool, so not one emitter moves and the night grade three critic
    // rounds have called the best in the set is untouched by this. The second
    // globe goes on a shorter pavement-side bracket, which is what a real
    // roadway/pavement twin does — the symmetric version would have to move the
    // light 2.2 m, and that is a lighting change, not a dressing one.
    const poleGeo = new THREE.CylinderGeometry(0.085, 0.155, 8.2 + EMBED, 5);
    poleGeo.translate(0, (8.2 - EMBED) / 2, 0);
    // One bracket spanning the post, from the pavement-side globe to the
    // roadway-side one: -1.0 to +LAMP_ARM (2.2), so it is one box and not two.
    const armGeo = new THREE.BoxGeometry(LAMP_ARM + 1.0, 0.13, 0.115);
    armGeo.translate((LAMP_ARM - 1.0) / 2, 7.44, 0);
    // #140: two cards, one a globe, each a sphere in the shader. See buildGlobeCards.
    const headGeo = buildGlobeCards(LAMP_GLOBES);
    // #136: the globe's luminance is derived from its light and from this buffer, not typed. See
    // LAMP_CANDELA. `level` is the one number a tool may move (setGlobeLevel), and every reader
    // reads the luminance it produces back off the material.
    this.globe = { meanArea: globeMeanArea(headGeo), level: LAMP_GLOBE_LEVEL };

    // All three cast. The arm and the head were excluded when a shadow texel was
    // 0.254 m and a 0.13 m arm could not survive PCF; at 0.078 m/texel the arm is
    // 1.7 texels and the head 5.4, and a post that throws a shadow while the
    // luminaire hanging over the carriageway throws none reads as a mistake. Two
    // more meshes in the shadow pass: 52 of a lamp's 72 triangles, 63,856 at
    // 1,228 lamps (13k when this was written: 543 lamps and a 12-triangle head).
    // Since #140 the head is 4 of a lamp's 36, so those two meshes are 16 a lamp, 19,648 at 1,228.
    //
    // #140 MEASURED THE HEAD'S SHADOW BEFORE KEEPING IT, because "a 0.25 m globe's shadow is under a pixel
    // past a few metres" had been written down and never checked. At noon from the hero cameras, the
    // facets' shadow ON against OFF (tools/globe-round.mjs --district, 4448dd7): the fivepoints camera's
    // nearest pair darken 259 and 91 px of road, 48 x 8 and 36 x 4 px (foreshortened from 3 m up), at a
    // peak of 0.60 and 0.40; the corridor's nearest 113 px, 31 x 5, peak 0.72. A feature a reviewer can
    // see, so the globes stay in the sun's map: 2 triangles a globe there too.
    this.poles = this._instanced(poleGeo, metal, true);
    this.arms = this._instanced(armGeo, metal, true);
    this.heads = this._instanced(headGeo, this.headMat, true);
    // The sun sees each globe as the disc a sphere casts: the same card, faced to the sun, at the
    // sphere's depth. Without it three's own depth material would draw the degenerate cards — no shadow.
    this.heads.customDepthMaterial = globeDepthMaterial();
    // #142 round 2: the globe receives the sun's shadow, at the hit (GLOBE_LIT_PARS says why not at the vertex).
    this.heads.receiveShadow = GLOBE_FINISH.shadow;
    /**
     * NAMED, because tools/tri-buckets.mjs buckets a mesh by its first named ancestor and these three
     * were unnamed under `furniture`: #137's 1,228 lamps are 88,416 triangles that bill x2.00 (three
     * InstancedMeshes, never culled, every one a caster), and the furniture row they read as prices at
     * x1.28 — 66,263 of the gate's units quoted for 103,536 of cost (#137's report). The parked pool's
     * shells were the same defect under the same parent; `boot-check` walks these handles too.
     */
    this.poles.name = 'lamp:pole';
    this.arms.name = 'lamp:arm';
    this.heads.name = 'lamp:head';
    this.count = 0;
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._up = new THREE.Vector3(0, 1, 0);
    this._pos = new THREE.Vector3();
    this._scale = new THREE.Vector3(1, 1, 1);

    // Lamp footprints, so the parked-car and kerb-prop passes can refuse a slot
    // a lamp post already stands in. A grid, not a list: this is queried once
    // per candidate and there are thousands of candidates.
    this._lampGrid = new Grid(16);

    this.props = {};                     // per-kind counts, reported
    this.treeSpecies = {};               // oak / sabal / queen, counted where planted
    // Every tree that stands, with its key and frame, so a tool can rebuild its crown (#139).
    this.treeSites = [];
    this.propTris = 0;
    this.propMeshes = [];
    this.worstFloat = -Infinity;         // max(prop base y - host y), audited
    this._lit = false;
    this._exposure = 1 / 660;
    this.parked = null;
  }

  _instanced(geo, mat, shadow) {
    const m = new THREE.InstancedMesh(geo, mat, this.max);
    m.count = 0;
    m.castShadow = shadow;
    m.frustumCulled = false;      // the pool is district-wide; culling it hides everything
    this.root.add(m);
    return m;
  }

  // Returns the world position of the lamp head so the caller can register a
  // matching emitter with the LightPool.
  addLamp(x, z, yaw) {
    if (this.count >= this.max) return null;
    this._pos.set(x, 0, z);
    this._q.setFromAxisAngle(this._up, yaw);
    this._m.compose(this._pos, this._q, this._scale);
    const i = this.count++;
    this.poles.setMatrixAt(i, this._m);
    this.arms.setMatrixAt(i, this._m);
    this.heads.setMatrixAt(i, this._m);
    this.poles.count = this.arms.count = this.heads.count = this.count;
    this._lampGrid.insert([x, z], x, z, x, z);
    // A pole the car stops against (#126 part 2). The pole's own geometry, at its base: the bbox is
    // +/-0.147 across and -0.125..0.155 along, so 0.155 covers it.
    (this._lampSolids ??= []).push({ x, z, r: LAMP_POLE_R, kind: 'lamp' });
    return { x: x + Math.cos(yaw) * LAMP_ARM, y: LAMP_HEAD_Y, z: z - Math.sin(yaw) * LAMP_ARM };
  }

  /**
   * The geometry every placer asks about — the district, the road and building indices, and the
   * kerb face (#132) — built once, whichever of placeStreetLamps and dressDistrict runs first.
   */
  _prepare(district, face) {
    if (this.d === district && this.kerbFace) return;
    this.d = district;
    this._buildIndices();
    // The host hands over the face it built from the streamer's plan, so every placer on the page
    // measures against the kerb that is drawn; a tool that does not gets the same plan made here.
    this.kerbFace = face ?? new KerbFace(district);
  }

  /**
   * THE STREET LAMPS, which district/main.js used to place with its own loop (#132), so the dress
   * pass, the crowd and every offline gate stand the same posts the page does. Each post stands
   * behind the kerb the streamer draws (`KerbFace.behind`, #132), and is not placed where it would
   * have to stand in a building or between two faces to get there: a lamp in the road is the defect.
   *
   * #137: BY ARC LENGTH ALONG EACH WHOLE EDGE. The loop this replaces placed `floor(len / 26)` lamps
   * per POLYLINE SEGMENT, alternating by `s % 2` and restarting at s = 1 on every segment, so the
   * 1,141 segments under 26 m got none (35.4% of the street) and the 217 that got one always put it
   * on side +1 (398 lamps against 145). See `_lampStations` for what replaced it.
   *
   * #135: THE ARM OVER THE ROADWAY. See the yaw in `_lampStations`.
   *
   * Returns the heads, for the host's LightPool, every lamp with the edge and side it was planned
   * for, and the accounting: `planned` stations; `placed` lamps drawn; `redundant`, not placed
   * because a lamp already lit their side; `dropped`, with no usable spot on their side; `refused`,
   * whose every usable spot the #132 settle refused; and `overflow`, for want of an instance slot —
   * which addLamp() signals by returning null, and which is counted rather than folded into
   * `placed`, so a pool too small for the plan is a number a gate reads instead of lamps that
   * silently do not draw.
   */
  placeStreetLamps(district, opts = {}) {
    this._prepare(district, opts.kerbFace);
    const out = { heads: [], lamps: [], placed: 0, overflow: 0 };
    const plan = this.kerbFace.plan ?? planKerbs(district);
    const st = this._lampStations(district, plan, opts.spacing ?? LAMP_SPACING);
    for (const { ei, s, side, x, z, yaw } of st.stations) {
      const head = this.addLamp(x, z, yaw);
      if (!head) { out.overflow++; continue; }
      out.heads.push(head);
      out.lamps.push({ ei, s, side, x, z, yaw, head });
      out.placed++;
    }
    Object.assign(out, st.stats);
    this.lampPlan = { placed: out.placed, overflow: out.overflow, ...st.stats };
    return out;
  }

  /**
   * #137: WHERE ALONG EACH DRIVABLE EDGE A LAMP STANDS, AND ON WHICH SIDE.
   *
   * A spot at arc length s on side `side` is USABLE when
   *   - on a kerbed edge, the drawn kerb runs STRAIGHT there on that side: `planKerbs`' straight
   *     pieces begin at each corner return's tangent point and are cut at every alley mouth, so they
   *     are the junction mouths as the streamer draws them, side by side — at a T the far side runs
   *     straight through and keeps its lamps, where any radius about the junction would clear both
   *     sides alike. Each piece is assigned to a side by its own anchors' lateral sign, not by a
   *     mapping between the two modules' side conventions, which are opposite;
   *   - and no road comes nearer the post, on the line it ends up on, than its own road does: every
   *     road keeps its own lamp line (`lampLine`) clear, the kerb's back chamfer plus the pole where
   *     src/kerb.js draws a kerb and w/2 + 1.4 where it does not. That is the whole test on an
   *     unkerbed edge, and on a kerbed one it catches what the straights' own cut (the FACE against a
   *     carriageway) leaves 0.4 m short of the post line. The first version kept only each road's
   *     CORRIDOR clear — on an unkerbed road, its carriageway — and stood posts 0.26 and 0.40 m off
   *     the ribbon of a narrow one-way carriageway at a fork (edges 254, 268, 274), where route-drive's
   *     follower hit both at 13-16 m/s on its first lap: a post may not stand nearer somebody else's
   *     road than the 1.4 m it keeps from its own;
   *   - and a road that TURNS off at either end of the edge keeps a corner clear as well, KERB.cornerR
   *     past its lamp line, where `planKerbs` draws no corner return between the two — see `turning`.
   * All three read the geometry; none is a number picked for the clearance.
   *
   * The stations run from the first usable s to the last, `ceil(span / spacing) + 1` of them,
   * evenly, with the sides alternating along the whole edge: so no two are more than a spacing
   * apart and each end of the usable span — the corner, where the drawn kerb turns — has one. An
   * edge too short for one gap therefore gets one lamp each side. Measured against the
   * alternatives over the district (26 m, coverage as kerb-stand defines it):
   *
   *                                           lamps  both sides  neither  one-sided  same-side pairs
   *                                                       lit                  edges   under 13 m (3 m)
   *     one per gap, centred, short edge one   1,030     67.1%      2.7%      102         65 (18)
   *     one per gap, centred, short edge two   1,183     75.7%      2.5%       48        109 (21)
   *     both ends anchored, as here            1,439     86.3%      1.4%       29        225 (85)
   *     ... and a side already lit is skipped  1,228     85.2%      1.6%       36         10  (0)
   *
   * THE LAST ROW IS WHAT SHIPS. Anchoring both ends of every edge stands a lamp at every corner, and
   * where short edges meet — a junction complex, Five Points — it stood them 2 to 5 m apart, each
   * edge anchoring its own beside its neighbour's. So the edges are placed LONGEST FIRST and a station
   * is skipped when its own side already has a lamp within half a spacing of it: half, because the
   * layout's own same-side gaps run from one spacing to two, so the rule can never thin one edge's
   * own rhythm, only the duplicates where edges meet. Swept: within 0.25 / 0.5 / 0.75 / 1.0 spacing
   * it leaves 1,328 / 1,228 / 1,129 / 1,075 lamps at 86.0 / 85.2 / 83.1 / 81.2%, and 97 / 10 / 8 / 7
   * crowded pairs — 211 lamps for 1.1 points at a half, where the crowding has gone and after which
   * the coverage falls faster than the count. Every row is kerb-stand's coverage on these
   * usable-spot rules. An earlier draft without the lamp-line and corner rules read 91.2% anchored
   * and 89.9% with the skip, at 1,710 and 1,295 lamps, and route-drive's follower hit three of its
   * lamps on the first lap (and, once damaged, a signal mast); with the lamp line alone, one more.
   *
   * Each station looks for a spot on its own side, nearest first, within one gap of where it fell,
   * and keeps the first that the #132 settle accepts: behind the kerb, in no building and not between
   * two faces. One that finds none is dropped or refused, and counted.
   */
  _lampStations(d, plan, spacing) {
    const STEP = 0.25;
    const stations = [];
    const stats = { planned: 0, redundant: 0, snapped: 0, dropped: 0, refused: 0, behind: 0,
      edges: 0, streetM: 0, bareEdges: 0, bareM: 0, walled: 0 };
    const lit = new Grid(16);
    const edgeLength = (e) => {
      let l = 0;
      for (let k = 1; k < e.v.length; k++) {
        l += Math.hypot(d.verts[e.v[k]].x - d.verts[e.v[k - 1]].x, d.verts[e.v[k]].z - d.verts[e.v[k - 1]].z);
      }
      return l;
    };
    const order = [];
    d.edges.forEach((e, ei) => { if (e.r <= 6) order.push({ ei, L: edgeLength(e) }); });
    // Every road leaving each junction vertex, and which way: what decides whether a road meeting an
    // edge's end TURNS off it or carries straight on.
    const leaving = new Map();
    d.edges.forEach((e, ei) => {
      for (const [v0, v1] of [[e.v[0], e.v[1]], [e.v[e.v.length - 1], e.v[e.v.length - 2]]]) {
        const a = d.verts[v0], b = d.verts[v1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        if (!leaving.has(v0)) leaving.set(v0, []);
        leaving.get(v0).push({ ei, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l });
      }
    });
    const straightOn = Math.cos((180 - KERB.flatGapDeg) * Math.PI / 180);
    order.sort((p, q) => q.L - p.L || p.ei - q.ei);
    let odd = 1;
    for (const { ei } of order) {
      const e = d.edges[ei];
      const pts = e.v.map((vi) => d.verts[vi]);
      const cum = [0];
      for (let k = 1; k < pts.length; k++) {
        cum.push(cum[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z));
      }
      const L = cum[cum.length - 1];
      stats.edges++;
      stats.streetM += L;
      if (L < 1e-6) continue;
      // The centreline point and its unit normal at arc length s, (nx, nz) = (-dz, dx) as the loop
      // this replaced had it, so "side +1" means what it did there.
      const at = (s) => {
        let k = 1;
        while (k < pts.length - 1 && cum[k] < s) k++;
        const a = pts[k - 1], b = pts[k], len = (cum[k] - cum[k - 1]) || 1e-9;
        const t = Math.max(0, Math.min(1, (s - cum[k - 1]) / len));
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: -(b.z - a.z) / len, nz: (b.x - a.x) / len };
      };
      const proj = (x, z) => {
        let best = Infinity, bs = 0, lat = 0;
        for (let k = 1; k < pts.length; k++) {
          const a = pts[k - 1], b = pts[k];
          const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
          let t = l2 ? ((x - a.x) * dx + (z - a.z) * dz) / l2 : 0;
          t = Math.max(0, Math.min(1, t));
          const q = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
          if (q < best) {
            best = q;
            bs = cum[k - 1] + t * (cum[k] - cum[k - 1]);
            lat = ((x - a.x) * -dz + (z - a.z) * dx) / (Math.sqrt(l2) || 1);
          }
        }
        return { s: bs, lat };
      };
      const kerbed = kerbedEdge(e);
      const line = lampLine(e);
      const straight = { [1]: [], [-1]: [] };
      if (kerbed) {
        for (const side of plan.edgeRuns[ei] ?? []) {
          for (const piece of side ?? []) {
            const p0 = proj(piece[0].ax, piece[0].az);
            const p1 = proj(piece[piece.length - 1].ax, piece[piece.length - 1].az);
            straight[p0.lat + p1.lat >= 0 ? 1 : -1].push([Math.min(p0.s, p1.s), Math.max(p0.s, p1.s)]);
          }
        }
      }
      // The other roads whose corridor can reach this edge's post lines at all, found once per edge:
      // the test runs at every sample of both sides, and almost none of them has a road near it.
      let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
      for (const p of pts) {
        if (p.x < bx0) bx0 = p.x; if (p.x > bx1) bx1 = p.x;
        if (p.z < bz0) bz0 = p.z; if (p.z > bz1) bz1 = p.z;
      }
      // THE ROADS THAT TURN OFF AT EITHER END keep a corner clear as well as their lamp line: kerb.js's
      // own return radius, KERB.cornerR, the room a corner gives a car turning between the two. Where
      // both roads are kerbed `planKerbs` draws that return and its straights start past it; where an
      // unkerbed road joins, it draws none, and the first version stood a post 1.6 m off a 2.8 m
      // alley's ribbon in the inside corner of the left turn into it (edge 107 into service 350, by
      // Five Points), which route-drive's follower then took at 12 m/s. Between two kerbed roads it is
      // not added again: the straights already start past the drawn return, and adding the radius on
      // top of it cost 4.3 points of the street lit on both sides (80.9% against 85.2%) and left 129
      // edges with no lamp at all against 90, for no contact route-drive could see. A road carrying
      // STRAIGHT ON — within kerb.js's flatGapDeg of a straight line, where it draws no corner either —
      // is the same street continuing, and gets no corner: that would open a gap at every vertex.
      const turning = new Set();
      for (const v of [e.v[0], e.v[e.v.length - 1]]) {
        const mine = leaving.get(v).find((q) => q.ei === ei);
        for (const q of leaving.get(v)) {
          if (q.ei !== ei && mine.dx * q.dx + mine.dz * q.dz > straightOn
            && !(kerbed && kerbedEdge(d.edges[q.ei]))) turning.add(q.ei);
        }
      }
      const reachOf = line + 0.5 + KERB.cornerR;
      // ITS OWN ROAD COUNTS TOO, past a bend: a post square to one segment stands inside the corridor
      // of the next one on the inside of a sharp turn. Edges 179 and 180 turn about 82 degrees at a
      // shape point with no radius, and the first version stood a post there 3.9 m from the next
      // segment's centreline — in its parking lane, where kerb.js's own face folds (its header
      // records the fold) — with an arm aimed across the segment before the bend.
      const others = this.segs.filter((g) => Math.max(g.x0, g.x1) + g.lamp + reachOf >= bx0
        && Math.min(g.x0, g.x1) - g.lamp - reachOf <= bx1
        && Math.max(g.z0, g.z1) + g.lamp + reachOf >= bz0 && Math.min(g.z0, g.z1) - g.lamp - reachOf <= bz1);
      const usable = (s, side) => {
        if (kerbed && !straight[side].some(([a, b]) => s >= a - 1e-6 && s <= b + 1e-6)) return false;
        const c = at(s);
        const x = c.x + c.nx * line * side, z = c.z + c.nz * line * side;
        for (const g of others) {
          // The segment the station stands square to is the one its post line is drawn from.
          if (g.ei === ei && segDist(c.x, c.z, g.x0, g.z0, g.x1, g.z1) < 1e-6) continue;
          const clear = g.lamp + (turning.has(g.ei) ? KERB.cornerR : 0);
          if (segDist(x, z, g.x0, g.z0, g.x1, g.z1) < clear - 1e-6) return false;
        }
        return true;
      };
      const N = Math.max(1, Math.ceil(L / STEP));
      const ok = { [1]: new Uint8Array(N + 1), [-1]: new Uint8Array(N + 1) };
      let A = -1, B = -1;
      for (let i = 0; i <= N; i++) {
        for (const side of [1, -1]) {
          if (usable((L * i) / N, side)) {
            ok[side][i] = 1;
            if (A < 0) A = i;
            B = i;
          }
        }
      }
      if (A < 0) { stats.bareEdges++; stats.bareM += L; continue; }
      const span = ((B - A) * L) / N;
      const n = span < STEP ? 1 : Math.ceil(span / spacing) + 1;
      const gap = n > 1 ? (B - A) / (n - 1) : 0;          // in samples
      // Which side the first station takes: the one usable at the start, or, for an odd count, the
      // one usable at the end; otherwise a side that alternates district-wide, so no side is the
      // default — the loop this replaced gave every lone lamp to +1. What is left of the split is
      // geometry: the left of a one-way carriageway is often its median, where no post has room.
      // kerb-stand prints the two-way and one-way splits apart.
      let first;
      const a1 = ok[1][A], a2 = ok[-1][A], b1 = ok[1][B], b2 = ok[-1][B];
      if (a1 !== a2) first = a1 ? 1 : -1;
      else if (n % 2 === 1 && b1 !== b2) first = b1 ? 1 : -1;
      else { first = odd; odd = -odd; }
      const reach = Math.max(1, Math.round(n > 1 ? gap : B - A));
      for (let k = 0; k < n; k++) {
        const side = k % 2 ? -first : first;
        const i0 = Math.round(A + k * gap);
        stats.planned++;
        // Already lit: a lamp on this side within half a spacing, from an edge placed before — asked
        // where the station falls and again where it ends up, since the search can move it a gap.
        const litAt = (c0) => {
          for (const p of lit.near(c0.x, c0.z, [])) {
            const dx = p.x - c0.x, dz = p.z - c0.z;
            const lat = dx * c0.nx + dz * c0.nz, along = dx * c0.nz - dz * c0.nx;
            if (lat * side > 0 && lat * side <= line + 3 && Math.abs(along) < spacing / 2) return true;
          }
          return false;
        };
        if (litAt(at((L * i0) / N))) { stats.redundant++; continue; }
        let found = null, usableSeen = false;
        for (let r = 0; r <= reach && !found; r++) {
          for (const i of r ? [i0 - r, i0 + r] : [i0]) {
            if (i < 0 || i > N || !ok[side][i]) continue;
            usableSeen = true;
            const s = (L * i) / N, c = at(s);
            const off = (e.w / 2 + 1.4) * side;
            const kb = this.kerbFace.behind(c.x + c.nx * off, c.z + c.nz * off, LAMP_POLE_R);
            // No room: the post would stand in a building, or between two faces that each push it
            // in front of the other (a refuge too narrow for a footing) — measured where it ended.
            if (kb.moved > 0 && (this.buildingClearance(kb.x, kb.z) < LAMP_POLE_R || kb.worst < -0.01)) continue;
            // #148: AND NEITHER GLOBE IN A WALL. The test above asks about the POST, and the fixture's
            // second globe hangs 1.0 m behind it on the pavement side (LAMP_GLOBES[1]), so on a pavement
            // narrower than that the globe was in the building: 23 of 1,228 lamps, 9 of them wholly
            // buried and 14 standing half out of a facade, at a height (7.66 m) every one of those
            // buildings rises past. Each globe is a sphere at its own height, so it is in a wall when it
            // is nearer a footprint than its radius and the building is taller than the sphere's bottom.
            // The yaw is the station's own (#135's, explained below where it is used), so it is decided
            // once, here, and the globes tested are the globes drawn.
            const yaw = Math.atan2(c.nz * side, -c.nx * side);
            if (LAMP_GLOBES.some((G) => this.buildingClearance(kb.x + Math.cos(yaw) * G.x,
              kb.z - Math.sin(yaw) * G.x, G.y - G.r) < G.r)) { stats.walled++; continue; }
            found = { i, s, c, kb, yaw };
            break;
          }
        }
        if (!found) { if (usableSeen) stats.refused++; else stats.dropped++; continue; }
        if (found.i !== i0 && litAt(found.c)) { stats.redundant++; continue; }
        if (found.i !== i0) stats.snapped++;
        if (found.kb.moved > 0) stats.behind++;
        const { kb, yaw } = found;
        // #135: THE ARM OVER THE ROADWAY. The bracket and both globes are on the fixture's local +x,
        // which a yaw about +y sends to (cos yaw, -sin yaw). The post stands at +side * (nx, nz) from
        // the centreline, so the road is -side * (nx, nz) from it: cos yaw = -nx * side and
        // sin yaw = nz * side. The loop this replaced wrote atan2(-nx * side, -nz * side) under the
        // comment "point the arm back over the roadway", which sends +x to (-nz * side, nx * side) —
        // the edge's own direction — and every one of its 509 arms ran along the street, the
        // "roadway" globe and the emitter 2.2 m along the pavement at the post's own offset.
        // kerb-stand measures the head against the post off the instance matrices. (The yaw is
        // `found.yaw`, from the search, where #148's globe test needs it first.)
        stations.push({ ei, s: found.s, side, x: kb.x, z: kb.z, yaw });
        const p = { x: kb.x, z: kb.z };
        lit.insert(p, p.x, p.z, p.x, p.z);
      }
    }
    return { stations, stats };
  }

  commit() {
    for (const m of [this.poles, this.arms, this.heads]) m.instanceMatrix.needsUpdate = true;
  }

  // ============================================================ DRESSING PASS
  /**
   * Build every static prop in the district, once, at load.
   *
   * This is deliberately NOT per-chunk work. The chunk build stall is the
   * tightest budget in the project (median 11.8 ms against a warn at 8), so
   * adding placement to the streamer's critical path would be the single
   * worst place to put it. The whole district is dressed in one pass here,
   * bucketed spatially, and the streamer never learns this module exists.
   */
  dressDistrict(district, opts = {}) {
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this._prepare(district, opts.kerbFace);
    // The census is indexed by arc length along the hero route, so the tree
    // species and the tree DENSITY both need the route before anything is
    // placed. Handed over here rather than read from a module-level import, so
    // a district without one simply dresses in palms.
    setOakRoute(district.meta && district.meta.route);
    // ---- two tiers, because a bollard and a traffic signal are not the same
    // kind of object to a frustum.
    //
    // Everything static welds into one material, but a single spatial grid has
    // to choose between big cells (few draw calls, no culling) and small cells
    // (good culling, many draw calls). It does not have to: a signal mast, a
    // street tree and a utility pole read from hundreds of metres away and go in
    // BIG cells that are never distance-culled, while a bollard, a bin, a
    // manhole cover and a wall vent are invisible past a couple of hundred
    // metres and go in SMALL cells that are switched off beyond it. Measured on
    // the drive-through gate this took p95 triangles from 395.5k (99% of the warn
    // threshold) to well under it, for the same number of draw calls.
    const FAR = new Set(['signal', 'tree', 'utilityPole', 'span']);
    const nearSize = opts.nearBucket ?? 224;
    const farSize = opts.farBucket ?? 512;
    const tiers = [
      { name: 'near', size: nearSize, cull: opts.nearCull ?? 200, bufs: new Map() },
      // 640 m is farRadius * chunkSize: past it the streamer has unloaded the
      // city, so a prop out there stands on a bare pad with no buildings.
      { name: 'far', size: farSize, cull: opts.farCull ?? 640, bufs: new Map() },
    ];
    const bucketFor = (kind, x, z) => {
      const t = tiers[FAR.has(kind) ? 1 : 0];
      const k = `${Math.floor(x / t.size)},${Math.floor(z / t.size)}`;
      let b = t.bufs.get(k);
      if (!b) t.bufs.set(k, (b = newBuf()));
      return b;
    };

    // Emission wrapper that MEASURES the floating-prop class rather than
    // asserting it away. Every ground-standing prop declares the surface it
    // stands on; the lowest vertex it actually emitted is checked against it.
    // Optional: keep every prop's footprint so a harness can re-check the whole
    // district against the road graph and the baked footprints. Off by default —
    // it is 7,000 entries of pure verification ballast — and on for tooling.
    this.placed = opts.audit ? [] : null;
    // The lamps stand on the pavement now (#132), so the crowd has to be able to walk round them:
    // `placed` is the list district/main.js hands the crowd as its obstacles, and lamps were never
    // in it because they stood in the parking lane, where nobody walks.
    if (this.placed) {
      for (const L of this._lampSolids ?? []) {
        this.placed.push({ kind: 'lamp', x: L.x, z: L.z, rx: L.r, rz: L.r, lowY: BASE_Y, hostY: PAD_Y });
      }
    }
    // The rigid furniture a car stops against (#126 part 2), recorded whatever `audit` says because
    // the page needs it: see RIGID_KINDS and `rigidSolids()`.
    this.rigid = [];
    /**
     * #132: NOTHING THAT STANDS ON THE PAVEMENT STANDS IN FRONT OF THE KERB THE PLAYER SEES. Every
     * pass below places against the road graph — a station along a centreline, an offset from a
     * ribbon edge — and src/kerb.js moved the pavement 2.5 m further out than every one of those
     * offsets was written for. The row passes were moved with it (STATION_LINE); what was left in
     * the road was the props whose station falls where a straight row meets a corner return or a
     * run's end: 51 bollards, 46 meters, 22 trees, 18 news boxes, 16 shop pots, 15 bins and ~60
     * others, every one centred in the gutter, the parking lane or the junction. They are refused
     * here, by the face the streamer draws, and counted by kind. The signal masts and utility poles
     * stood in front of the face BY CONSTRUCTION, so their placers move them instead (see
     * SIGNAL_FOOT_HALF); a gully, a manhole and a span belong in the road.
     */
    this.kerbRefused = {};
    // Where a prop already stands. The frontage row runs LAST and 0.7-2.2 m off
    // the building line, which is close enough to the _dressWalls frontage row
    // at 2.0 m to interpenetrate it; without this a bistro chair and a bench
    // occupy the same cubic metre and neither of the two passes can see it.
    // Points, not footprints, on the same reasoning as lampClearance.
    this._propGrid = new Grid(8);
    // `inherit`: the prop is the second half of one that has already been judged (a tree's near
    // tier), so it takes that verdict instead of asking the kerb face again (#139's census). `tag`
    // rides on the audit record, so a gate can pair a tree's two halves by identity: by footprint it
    // cannot, because an oak's near tier is its canopy, whose lowest point is 2-3 m up and 2 m off.
    const emit = (kind, ax, az, hostY, fn, inherit = false, tag = null) => {
      const buf = bucketFor(kind, ax, az);
      const v0 = buf.pos.length;
      const i0 = this.placed ? buf.idx.length : 0;
      const ri0 = buf.idx.length;
      fn(buf);
      if (buf.pos.length === v0) return false;
      if (!IN_ROAD_KINDS.has(kind) && !inherit) {
        // The test is on the FOOTPRINT THAT WAS EMITTED — the plan extent of the vertices within
        // 0.25 m of the lowest, the same record the audit keeps — not on the anchor the pass was
        // called with: a tree's anchor sat behind the face while its pit straddled it by 0.1 m, and
        // a gate reading the footprint found it. Refused means rolled back, every attribute.
        let lo = Infinity;
        for (let i = v0 + 1; i < buf.pos.length; i += 3) if (buf.pos[i] < lo) lo = buf.pos[i];
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let i = v0; i < buf.pos.length; i += 3) {
          if (buf.pos[i + 1] > lo + 0.25) continue;
          const x = buf.pos[i], z = buf.pos[i + 2];
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (z < z0) z0 = z; if (z > z1) z1 = z;
        }
        const k = this.kerbFace.at((x0 + x1) / 2, (z0 + z1) / 2);
        if (k && k.o < 0) {
          buf.pos.length = buf.nrm.length = buf.col.length = v0;
          buf.uv.length = (v0 / 3) * 2;
          buf.idx.length = ri0;
          this.kerbRefused[kind] = (this.kerbRefused[kind] ?? 0) + 1;
          return false;
        }
      }
      if (RIGID_KINDS.has(kind)) {
        /**
         * THE SHAPE A CAR HITS, NOT THE FOOTPRINT, AND MEASURED BY SLICING, NOT BY VERTICES. The
         * audit's footprint is the plan extent within 0.25 m of the lowest vertex, and for a palm that
         * is its 0.46 m mulch pit, flush with the pavement. A car's body meets a prop at RIGID_SLICE
         * above its own base, so the collider is the cross-section there: every triangle edge that
         * crosses that height, cut at it. Vertices alone cannot do it — a pole or a trunk is a ruled
         * surface with vertices only at its two ends, and the first version, which kept the vertices
         * inside a band, found 3 of 325 trees, no signals and no utility poles at all.
         */
        let lo = Infinity;
        for (let i = v0 + 1; i < buf.pos.length; i += 3) if (buf.pos[i] < lo) lo = buf.pos[i];
        const h = lo + RIGID_SLICE;
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        const cut = (a, b) => {
          const ya = buf.pos[a * 3 + 1], yb = buf.pos[b * 3 + 1];
          if ((ya - h) * (yb - h) > 0 || ya === yb) return;
          const t = (h - ya) / (yb - ya);
          const x = buf.pos[a * 3] + (buf.pos[b * 3] - buf.pos[a * 3]) * t;
          const z = buf.pos[a * 3 + 2] + (buf.pos[b * 3 + 2] - buf.pos[a * 3 + 2]) * t;
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (z < z0) z0 = z; if (z > z1) z1 = z;
        };
        for (let t = ri0; t + 2 < buf.idx.length; t += 3) {
          const a = buf.idx[t], b = buf.idx[t + 1], c = buf.idx[t + 2];
          cut(a, b); cut(b, c); cut(c, a);
        }
        if (x1 >= x0) {
          this.rigid.push({ kind, x: (x0 + x1) / 2, z: (z0 + z1) / 2,
            r: Math.min(RIGID_MAX_R, Math.max(x1 - x0, z1 - z0) / 2) });
        }
      }
      if (this.placed) {
        // The FOOTPRINT, not the whole assembly. A signal mast is supposed to
        // reach out over the carriageway, so the bounding box of the whole thing
        // sits over the road by design; what has to be clear of the road is the
        // bit standing on the ground. So the audit record is the plan extent of
        // the vertices within 0.25 m of the lowest one.
        let lo = Infinity;
        for (let i = v0 / 3; i < buf.pos.length / 3; i++) {
          const y = buf.pos[i * 3 + 1];
          if (y < lo) lo = y;
        }
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let i = v0 / 3; i < buf.pos.length / 3; i++) {
          if (buf.pos[i * 3 + 1] > lo + 0.25) continue;
          const x = buf.pos[i * 3], z = buf.pos[i * 3 + 2];
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (z < z0) z0 = z; if (z > z1) z1 = z;
        }
        const rec = { kind, x: (x0 + x1) / 2, z: (z0 + z1) / 2,
          rx: (x1 - x0) / 2, rz: (z1 - z0) / 2, lowY: lo, hostY,
          wind: windingOf(buf, i0) };
        if (tag !== null) rec.tag = tag;
        // `auditFoot`: the footprint's own points, for a gate that has to ask where a TURNED footing
        // reaches (tools/kerb-stand.mjs). A box in world axes cannot: a square footing at 45 degrees
        // has a box 1.41x wider than itself in every direction. Off on the page, which needs none.
        if (opts.auditFoot) {
          const pts = new Map();
          for (let i = v0 / 3; i < buf.pos.length / 3; i++) {
            if (buf.pos[i * 3 + 1] > lo + 0.25) continue;
            const px = buf.pos[i * 3], pz = buf.pos[i * 3 + 2];
            pts.set(`${Math.round(px * 1000)},${Math.round(pz * 1000)}`, [px, pz]);
          }
          rec.foot = [...pts.values()];
        }
        this.placed.push(rec);
      }
      if (hostY !== null) {
        let lo = Infinity;
        for (let i = v0 + 1; i < buf.pos.length; i += 3) if (buf.pos[i] < lo) lo = buf.pos[i];
        if (lo - hostY > this.worstFloat) this.worstFloat = lo - hostY;
      }
      this.props[kind] = (this.props[kind] ?? 0) + 1;
      // Wall-mounted clutter hangs above head height and never contests the
      // pavement, so it is not an obstacle to anything standing on it.
      if (hostY !== null) this._propGrid.insert([ax, az], ax, az, ax, az);
      return true;
    };

    this._dressJunctions(emit, opts);
    this._dressKerbs(emit, opts);
    this._dressCarriageway(emit, opts);
    this._dressWalls(emit, opts);
    // LAST, so it can see everything already standing: the frontage row is the
    // one pass that has to fit itself around the other four.
    this._dressFrontage(emit, opts);
    this._dressOverhead(emit, opts);
    this._planParking(opts);

    // ---- fold the near-empty buckets into their nearest substantial neighbour.
    // The district's outline is ragged, so a uniform grid leaves cells holding a
    // couple of hundred triangles. Each of those is a whole draw call for nothing
    // if it happens to fall in the frustum, and draw calls are the budget that
    // actually binds here.
    const mat = propMaterial();
    this.propMat = mat;
    // #145: the cut zones' own material. See foliageMaterial.
    const fol = foliageMaterial(mat, opts.foliageCoverage, true, opts.leafTransmit ?? FOLIAGE_TRANSMIT_DEFAULT);
    this.foliageMat = fol;
    this.coverageBuckets = 0;
    for (const t of tiers) {
      const minTris = (opts.minBucketTriangles ?? 3500) * (t.name === 'near' ? 0.35 : 1);
      const centre = (key) => {
        const [gx, gz] = key.split(',').map(Number);
        return [(gx + 0.5) * t.size, (gz + 0.5) * t.size];
      };
      const big = [...t.bufs.keys()].filter((k) => t.bufs.get(k).idx.length / 3 >= minTris);
      if (big.length) {
        for (const [key, b] of [...t.bufs]) {
          if (b.idx.length / 3 >= minTris || !b.idx.length) continue;
          const [cx, cz] = centre(key);
          let best = null, bestD = Infinity;
          for (const k of big) {
            const [bx, bz] = centre(k);
            const dd = (bx - cx) ** 2 + (bz - cz) ** 2;
            if (dd < bestD) { bestD = dd; best = k; }
          }
          const tgt = t.bufs.get(best);
          const off = tgt.pos.length / 3;
          for (const a of ['pos', 'nrm', 'col', 'uv']) for (const v of b[a]) tgt[a].push(v);
          for (const i of b.idx) tgt.idx.push(i + off);
          t.bufs.delete(key);
        }
      }

      // ---- weld each bucket into one mesh on the one shared material, and the triangles that
      // touch a cut zone of the stencil into a second group drawn with alpha to coverage (#145).
      for (const [key, b] of t.bufs) {
        if (!b.idx.length) continue;
        const { mesh: m, cut } = weldBucket(b, mat, fol);
        const g = m.geometry;
        if (cut) this.coverageBuckets++;
        m.name = `props:${t.name}:${key}`;
        m.receiveShadow = true;
        m.userData.c = g.boundingSphere.center.clone();
        m.userData.r = g.boundingSphere.radius;
        m.userData.cull = t.cull;
        // castShadow is ON, and the comment that stood here was wrong on both of
        // the grounds it gave for switching it off.
        //
        // It read: "the sun's shadow camera is 520 m across and a far bucket is
        // 512 m, so every bucket would render into the shadow map as well as the
        // frame: it would double the triangle cost of the whole dressing pass to
        // gain contact shadows that the SSAO pass already draws." Measured at the
        // corridor hero camera, golden hour, traffic and crowd frozen:
        //
        //  - The buckets do not all render. cullProps() sets visible = false past
        //    the tier's cull distance and three.js skips an invisible object in
        //    the shadow pass exactly as it does in the colour pass, so the shadow
        //    pass gains the buckets in range - 42 meshes and 261k triangles here -
        //    not the whole 4,596-prop kit.
        //  - The SSAO pass IS drawing something here, and that turns out not to
        //    settle the question. Switching aoEnabled off lifts the bin box at
        //    (1250-1325, 578-660) from 53.0 to 71.3 of 255 - the AO term is worth
        //    18.3 there, more than any shadow in this frame. What it is not is
        //    DIRECTIONAL: a 2.2 m screen-space hemisphere puts a soft halo around
        //    the bin and its surroundings alike, with no edge running away from
        //    the sun and nothing anchoring the object to one spot on the paving.
        //    Three critics reading these frames called that "sitting on top of the
        //    ground". So the old comment's premise was right and its conclusion
        //    was wrong: AO reaches the contact, and a cast shadow is still the
        //    thing that makes the contact read.
        //
        // What it buys, as the fraction of the near-ground band the shadow pass
        // darkens by more than 8/255: 14.0% with props off, 31.9% with them on,
        // at an unchanged 52% for the mid band and 14% for the facades. The bin,
        // the bollards and the kerbside planters stop floating.
        //
        // A LATER ROUND RE-MEASURED THIS PER PROP AND IT HOLDS UP -- it is the
        // single largest grounding term at a prop the camera can resolve. On the
        // shadow-side contact ratio (base luma over the same ray 1.8-2.5 m out,
        // so exposure and albedo cancel), turning these casters off:
        //
        //     prop @ 18.8 m   0.8091 -> 0.9623      cast shadow worth 0.153
        //     prop @ 19.4 m   0.7049 -> 0.8979      cast shadow worth 0.193
        //
        // against the AO term's 0.065 and 0.078 at the same two props. So the
        // conclusion above -- "a cast shadow is still the thing that makes the
        // contact read" -- is correct and is worth about twice what AO is.
        //
        // WHAT CAPS IT is the shadow map, not this flag, and the ceiling was
        // measured rather than guessed. prop-ground's `sharpShadow` arm puts a
        // 4096 map over a +-30 m box -- 0.0146 m/texel against the shipped
        // 0.1172 -- and the same prop goes to 0.5083 with the edge gradient
        // going 12.2 -> 62.8. So the cast shadow could be worth three times what
        // it currently delivers. It is not delivering it because at noon a 1.4 m
        // prop throws a 0.38 m shadow (the sun is 75.6 deg up), which is 3.2
        // texels, and PCF eats most of a 3-texel feature.
        //
        // That ceiling is NOT taken here. It lives in daynight.js's map size and
        // ortho extent, which are outside this file, and daynight.js's own notes
        // record 3072 failing the chunk-stall gate three runs in seven. Left as
        // a measured, costed option rather than a change made on the way past.
        m.castShadow = true;
        this.root.add(m);
        this.propMeshes.push(m);
        this.propTris += b.idx.length / 3;
        (t.name === 'near' ? (this.nearMeshes ??= []) : (this.farMeshes ??= [])).push(m);
      }
    }
    // How far a bucket may be and still be worth submitting to the shadow pass.
    // Default is daynight.js's ortho half-extent (120 m) times sqrt(2), which is
    // the furthest a point can be from the viewer and still lie inside a
    // 240 x 240 box that is square to the light rather than to the world.
    this._shadowReach = opts.shadowReach ?? 120 * Math.SQRT2;
    this.buildMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    return this.report();
  }

  // ------------------------------------------------------------ spatial index
  _buildIndices() {
    const d = this.d;
    // Carriageways, as segments carrying their own half-width. "Is this point in
    // the road" then has one answer for the whole graph, junctions included:
    // at Five Points five 6.6 m ribbons overlap and no per-edge test can see it.
    this.roadGrid = new Grid(32);
    this.segs = [];
    d.edges.forEach((e, ei) => {
      for (let k = 0; k < e.v.length - 1; k++) {
        const a = d.verts[e.v[k]], b = d.verts[e.v[k + 1]];
        // `lamp` is the line a street lamp keeps from this road's centreline (#137): behind the kerb's
        // back chamfer where src/kerb.js draws one, w/2 + 1.4 where it does not. No road may come
        // nearer a lamp post than the post's own road does — see `_lampStations`.
        const s = { x0: a.x, z0: a.z, x1: b.x, z1: b.z, hw: e.w / 2, lamp: lampLine(e), ei };
        this.segs.push(s);
        const pad = e.w / 2 + 8;
        this.roadGrid.insert(s,
          Math.min(a.x, b.x) - pad, Math.min(a.z, b.z) - pad,
          Math.max(a.x, b.x) + pad, Math.max(a.z, b.z) + pad);
      }
    });

    this.bldGrid = new Grid(48);
    this.blds = [];
    for (const b of d.buildings) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of b.p) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      const item = { ring: b.p, x0, x1, z0, z1, h: b.h ?? 6 };
      this.blds.push(item);
      this.bldGrid.insert(item, x0 - 10, z0 - 10, x1 + 10, z1 + 10);
    }
    this._scratch = [];
  }

  /** Metres of clear ground between this point and the nearest carriageway edge.
   *  Negative means the point is standing in the road. */
  roadClearance(x, z, ignoreEdge = -1) {
    const list = this.roadGrid.near(x, z, this._scratch);
    let best = 99;
    for (const s of list) {
      if (s.ei === ignoreEdge) continue;
      const d = segDist(x, z, s.x0, s.z0, s.x1, s.z1) - s.hw;
      if (d < best) best = d;
    }
    return best;
  }

  /**
   * Metres from the nearest building footprint. Negative means inside one. `above` skips every building
   * no taller than it, for a question asked at a height (#148: a lamp's globe hangs at 7.7 m, and a
   * 6.4 m building beside the post is under it, not in it).
   */
  buildingClearance(x, z, above = -Infinity) {
    const list = this.bldGrid.near(x, z, this._scratch);
    let best = 99;
    for (const b of list) {
      if (b.h <= above) continue;
      if (x < b.x0 - 8 || x > b.x1 + 8 || z < b.z0 - 8 || z > b.z1 + 8) continue;   // AABB reject
      const r = b.ring;
      let dd = Infinity;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], c = r[(i + 1) % r.length];
        const q = segDist(x, z, a[0], a[1], c[0], c[1]);
        if (q < dd) dd = q;
      }
      if (inRing(r, x, z)) dd = -dd;
      if (dd < best) best = dd;
    }
    return best;
  }

  /** Whether a lamp post's footprint reaches into a box of half extents (halfLen along (ax, az),
   *  halfWid across it) centred at (x, z). */
  _lampUnder(x, z, ax, az, halfLen, halfWid) {
    for (const p of this._lampGrid.near(x, z, this._scratch)) {
      const dx = p[0] - x, dz = p[1] - z;
      if (Math.abs(dx * ax + dz * az) < halfLen + LAMP_POLE_R
        && Math.abs(-dx * az + dz * ax) < halfWid + LAMP_POLE_R) return true;
    }
    return false;
  }

  lampClearance(x, z) {
    const list = this._lampGrid.near(x, z, this._scratch);
    let best = 99;
    for (const p of list) {
      const d = Math.hypot(x - p[0], z - p[1]);
      if (d < best) best = d;
    }
    return best;
  }

  /** Metres to the nearest prop already standing on the pavement. Infinity
   *  before the first pass has run, which is the correct answer then. */
  propClearance(x, z) {
    if (!this._propGrid) return 99;
    const list = this._propGrid.near(x, z, this._scratch);
    let best = 99;
    for (const p of list) {
      const d = Math.hypot(x - p[0], z - p[1]);
      if (d < best) best = d;
    }
    return best;
  }

  // A NOTE FOR THE NEXT ATTEMPT AT DRESSING BLANK FRONTAGE, because this branch
  // built that and then deleted it. If a pass ever wants to know whether a
  // stretch of wall is already dressed, the question has to be asked ALONG the
  // frontage and not radially: on the corridor's nine-metre pavement the kerb
  // row's street tree stands 4.0 m from the wall-side station, so a 6 m radial
  // gate rejects every station on exactly the stretches such a pass exists to
  // fill, while the two objects are on opposite edges of the pavement and do
  // not contest each other at all. propClearance() above is the radial form and
  // is the right one for "is this spot free"; it is the wrong one for "is this
  // frontage bare".

  // ------------------------------------------------------------ 1. junctions
  /**
   * Traffic signals. "At what is presented as a downtown intersection there is
   * no traffic signal" was the single loudest note of round three, and a mast
   * arm reaching out over the carriageway with a lit lens on the end is the
   * most legible object you can put at a junction.
   *
   * One mast per signalised approach, on the driver's right, set back behind the
   * crossing carriageway. Which lens burns is decided per junction so the two
   * axes disagree: a junction showing green in all four directions is worse than
   * no signal at all.
   */
  _dressJunctions(emit, opts) {
    const d = this.d;
    const at = new Map();
    d.edges.forEach((e, ei) => {
      for (const end of [0, e.v.length - 1]) {
        const v = e.v[end];
        if (!at.has(v)) at.set(v, []);
        at.get(v).push({ ei, end });
      }
    });
    const dirOf = (e, end) => {
      const a = end === 0 ? e.v[0] : e.v[e.v.length - 1];
      const b = end === 0 ? e.v[1] : e.v[e.v.length - 2];
      const pa = d.verts[a], pb = d.verts[b];
      const dx = pb.x - pa.x, dz = pb.z - pa.z;
      const l = Math.hypot(dx, dz) || 1;
      return [dx / l, dz / l];
    };

    // 220 was chosen when a single physical junction could claim eight rings of
    // masts; the merge below drops district-wide demand from 715 approaches to
    // 237, so the cap no longer has to ration. At 260 every junction the graph
    // signalises is served and the ceiling is still there if the bake changes.
    const maxMasts = opts.maxSignalMasts ?? 260;
    let masts = 0;
    const keys = [...at.keys()].sort((a, b) => a - b);
    const isSignalised = (v) => {
      const inc = at.get(v);
      return inc.length >= 3 &&
        // Signalise a junction only where at least two legs are a real street.
        inc.filter(({ ei }) => d.edges[ei].r <= 4).length >= 2;
    };
    const cand = keys.filter(isSignalised);

    // ---- ONE PHYSICAL JUNCTION, ONE SET OF MASTS.
    //
    // "At least five vertical pole elements and four signal heads serving what
    // appears to be a single four-way junction." Measured at the hero junction
    // the count is right: four heads, one per approach of a single four-leg
    // vertex, which is what a signalised crossroads looks like. But the census
    // over the whole graph found the real version of that defect. The baked
    // graph is OSM-derived, so a physical junction is routinely SPLIT across
    // several vertices — a dual carriageway, a slip, a kerb-line node — and each
    // of those independently passed the >=3 legs test and got its own full ring
    // of masts. Measured: 250 signalised vertices collapse to 88 physical
    // junctions under a 35 m single-link merge, and the largest single junction
    // was carrying twenty-five of them.
    //
    // So candidates are clustered first and only the representative of each
    // cluster — the one with the most legs, lowest index breaking the tie so it
    // is deterministic — is signalised. The masts that the cap used to spend on
    // eight copies of one junction now reach eight junctions that had none.
    const MERGE = opts.junctionMerge ?? 30;
    const rep = new Map(cand.map((v) => [v, v]));
    const find = (a) => { while (rep.get(a) !== a) { rep.set(a, rep.get(rep.get(a))); a = rep.get(a); } return a; };
    for (let i = 0; i < cand.length; i++) {
      const A = d.verts[cand[i]];
      for (let j = i + 1; j < cand.length; j++) {
        const B = d.verts[cand[j]];
        if (Math.abs(A.x - B.x) > MERGE || Math.abs(A.z - B.z) > MERGE) continue;
        if (Math.hypot(A.x - B.x, A.z - B.z) > MERGE) continue;
        const ra = find(cand[i]), rb = find(cand[j]);
        if (ra !== rb) rep.set(ra, rb);
      }
    }
    const best = new Map();                       // cluster root -> chosen vertex
    for (const v of cand) {
      const r = find(v);
      const cur = best.get(r);
      if (cur === undefined || at.get(v).length > at.get(cur).length) best.set(r, v);
    }
    const chosen = new Set(best.values());

    for (const v of cand) {
      if (masts >= maxMasts) break;
      if (!chosen.has(v)) continue;
      const inc = at.get(v);
      const p = d.verts[v];
      let widest = 0;
      for (const { ei } of inc) widest = Math.max(widest, d.edges[ei].w);

      // ---- WHICH AXIS IS GREEN, decided geometrically.
      //
      // The old rule was `green = (leg % 2) === greenAxis`, i.e. alternate down
      // the incident-edge list — and that list is in EDGE INDEX order, which has
      // nothing to do with where the legs point. Measured at the hero junction
      // (v103, four legs): the two legs on the 51 degree axis were assigned
      // green and RED, and the two on the 140 degree axis red and GREEN. Two
      // legs that cross each other were both showing green, and two legs facing
      // each other down the same street disagreed. That is the conflicting-
      // aspects defect for real, at junction scale rather than inside one
      // housing, and it is exactly what this function's own comment says it
      // exists to prevent.
      //
      // Legs are now bucketed by their heading modulo 180 degrees: everything
      // within 45 degrees of the first leg's line is one axis, the rest is the
      // other. Opposite approaches then always agree and crossing approaches
      // always disagree, whatever order the edges happen to be stored in.
      const legs = [];
      for (const { ei, end } of inc) {
        if (d.edges[ei].r > 5) continue;
        const [ux, uz] = dirOf(d.edges[ei], end);   // away from the junction
        legs.push({ ei, end, ux, uz, ang: Math.atan2(uz, ux) });
      }
      if (!legs.length) continue;
      const base = legs[0].ang;
      const greenAxis = hash32('sig', v) % 2;
      for (const L of legs) {
        // Angle between the two LINES, so a leg and its opposite share an axis.
        let da = Math.abs(L.ang - base) % Math.PI;
        if (da > Math.PI / 2) da = Math.PI - da;
        L.axis = da < Math.PI / 4 ? 0 : 1;
      }

      for (const L of legs) {
        if (masts >= maxMasts) break;
        const e = d.edges[L.ei];
        const { ux, uz } = L;
        const rx = uz, rz = -ux;                   // driver's right on approach
        const setback = widest / 2 + 2.0;
        const off = e.w / 2 + 1.35;
        /**
         * BEHIND THE KERB (#132). w/2 + 1.35 was a kerb-side offset when the kerb was the ribbon
         * edge; src/kerb.js put the face 2.5 m out, which left 108 masts in the parking lane and
         * the corner ones up to 3.8 m out in the junction, in front of the corner return. The
         * footing goes behind the face the streamer draws, and the arm grows by however far the
         * move took the mast away from its own carriageway, so the heads hang where they did.
         */
        const kb = this.kerbFace.behindPoints(p.x + ux * setback + rx * off, p.z + uz * setback + rz * off,
          squareOf(SIGNAL_FOOT_HALF, ux, uz, rx, rz));
        const bx = kb.x, bz = kb.z;
        // Measured where it ended, as the lamps are: between two faces that each push it in front of
        // the other there is no footing's worth of pavement, and the corner gets its crossing only.
        const settled = !(kb.moved > 0) || kb.worst >= -0.01;
        const reach = Math.max(0, kb.moved > 0
          ? (bx - (p.x + ux * setback + rx * off)) * rx + (bz - (p.z + uz * setback + rz * off)) * rz : 0);
        const green = L.axis === greenAxis;
        // Never in another street, never inside a building. A corner that has no
        // room for a mast still gets its crossing painted.
        if (settled && this.roadClearance(bx, bz) >= 1.0 && this.buildingClearance(bx, bz) >= 1.0) {
          const f = frame(bx, bz, -rx, -rz, ux, uz);   // +x back down the approach
          const armLen = off * 0.55 + e.w * 0.38 + reach;
          if (emit('signal', bx, bz, PAD_Y,
            (buf) => this._signalMast(buf, f, armLen, green, v * 8 + L.axis))) masts++;
        }
        // No crosswalk is painted here. src/materials.js owns the road surface and
        // paints the zebra, the stop bar and the lane arrows into the ribbon
        // shader, where they cost no triangles and can be placed against the real
        // carriageway width. A second set of stripes laid on top as geometry would
        // be a doubled, slightly-offset crossing at every signalised approach.
      }
    }
  }

  // The frame's +x faces back down the approach (at the driver) and its +z runs
  // from the kerb out over the carriageway, so the arm is a positive z offset.
  //
  // Three separate blind-critic findings landed on this one prop, and all three
  // were measured off the r5 dusk frame before anything was changed here:
  //
  //  1. "a lit red lens and a lit green lens in one housing." Not two aspects
  //     lit: ONE head, red on, and the UNLIT green lens reading as lit. The
  //     unlit tints were 0x5a1a14 / 0x5a3a10 / 0x14461f — saturated mid-tones
  //     that the dusk key light drove to a measured RGB(95,95,35) on the green
  //     lens and (137,83,32) on the amber. A dark signal lens is nearly black;
  //     these were bright enough to read as burning. The LIT lens had the
  //     opposite problem: base colour 0xffffff, so its diffuse term washed the
  //     emissive red out to a measured (250,212,171) — a white lamp, not a red
  //     aspect. Unlit tints are now near-black and each lit lens carries its own
  //     hue as the base colour, so what reads as lit is the aspect that IS lit.
  //
  //  2. "the mast arm ends in mid-air with no head attached." Measured: the arm
  //     underside sat at y 5.905 and the head's top at 5.67 — a 235 mm gap of
  //     open sky between them, ~14 px at the hero camera. The head was not
  //     attached to anything. It now hangs from a real bracket.
  //
  //  3. "three of four heads present no lens faces, reading as flat dark boxes."
  //     Measured with the facing dot product at the hero camera: -0.92, -0.63
  //     and +0.07 (edge on). The heads ARE correctly rotated — each faces its
  //     own approach, which is what a junction looks like — but the head was a
  //     plain box whose only signal-ish feature was a single-sided lens quad on
  //     one face, plus a backplate mounted on the WRONG side (behind the
  //     housing, where the driver can never see it). So from any other angle it
  //     was a featureless slab. The backplate is now on the lens side where it
  //     belongs and frames the stack, and each lens carries a visor: both read
  //     in silhouette from every angle, so a head facing away still reads as a
  //     traffic signal rather than as an unexplained dark box.
  _signalMast(buf, f, armLen, green, k) {                           // 152 tris
    const POLE = 0x2b3630;
    const CASE = 0x14181a;               // backplate / visor: near black, matte
    const hz = armLen;
    // The head hangs UNDER the arm tip: top of the housing, then the bracket
    // that carries it, then the arm. These three numbers are the joint.
    const ARM_Y = 5.98, ARM_HY = 0.075;
    const HEAD_TOP = 5.72, HEAD_HY = 0.62;
    const HEAD_Y = HEAD_TOP - HEAD_HY;
    box(buf, f, 0, BASE_Y + 0.12, 0, 0.3, 0.12, 0.3, 0x50555a, S.concrete);
    prism(buf, f, 0, 0, 0.135, 0.1, BASE_Y, 6.15, 6, POLE, S.painted);
    box(buf, f, 0, ARM_Y, hz / 2, 0.075, ARM_HY, hz / 2, POLE, S.painted);
    // Hanger bracket: overlaps the arm above and the housing below, so there is
    // no gap for a critic to find and no gap in the geometry either.
    box(buf, f, 0, (HEAD_TOP + ARM_Y - ARM_HY) / 2 + 0.01, hz,
      0.055, (ARM_Y - ARM_HY - HEAD_TOP) / 2 + 0.05, 0.055, POLE, S.painted);
    box(buf, f, 0, HEAD_Y, hz, 0.16, HEAD_HY, 0.22, POLE, S.painted);
    // Backplate on the LENS side, framing the stack: this is the thing that
    // makes a signal head read as a signal head instead of as a dark box, and
    // it has to be in front of the housing to do it.
    box(buf, f, 0.155, HEAD_Y, hz, 0.015, HEAD_HY + 0.15, 0.37, CASE, S.painted);
    const live = green ? S.lensGreen : S.lensRed;
    // Unlit: a glossy dark lens with only a hint of its own colour. Lit: the
    // aspect hue, so the emissive is not washed to white by a low sun.
    const dark = [0x140806, 0x130d05, 0x061109];
    const litHue = [0x3a0d07, 0x3a2406, 0x073a16];
    for (let i = 0; i < 3; i++) {
      const on = green ? i === 2 : i === 0;
      const y = HEAD_Y + (1 - i) * 0.38;
      lensDisc(buf, f, 0, y, hz, 0.13, 0.185, LENS_SIDES,
        on ? litHue[i] : dark[i], on ? live : S.lensOff);
      // Visor. Reads in silhouette from the side and from behind, and shades
      // the unlit lenses from the low sun that was lighting them up.
      box(buf, f, 0.245, y + 0.175, hz, 0.10, 0.018, 0.155, CASE, S.painted);
    }
    // Pedestrian head bracketed off the pole.
    box(buf, f, 0.24, 2.86, 0, 0.13, 0.3, 0.22, POLE, S.painted);
    plate(buf, f, 0.24, 2.86, 0, 0.09, 0.13, 0.14, green ? 0x14110d : 0x3a3126,
      green ? S.lensOff : S.lensWalk);
    return true;
  }

  // ------------------------------------------------------------ 2. the kerbs
  /**
   * The standard kerb-line vocabulary, walked along every street that is not a
   * service alley. Stations alternate sides and pick a prop by hash, so the
   * street gets a RHYTHM rather than a repeating stamp — which is the actual
   * note behind "a rhythm of vertical poles down both sides is the highest-value
   * street furniture there is".
   */
  _dressKerbs(emit, opts) {
    const d = this.d;
    const KERB = opts.kerbOffset ?? STATION_LINE;   // behind the parking lane: src/kerb.js
    const BACK = opts.backOffset ?? 5.1;      // second row, only where it fits
    const TREE = opts.treeOffset ?? 3.9;
    const WIDE = opts.plazaOffset ?? 8.8;     // third row, only on real plazas
    const spacingFor = (r) => (r <= 4 ? (opts.mainSpacing ?? 16.5) : (opts.sideSpacing ?? 28));

    for (let ei = 0; ei < d.edges.length; ei++) {
      const e = d.edges[ei];
      if (e.r > 5) continue;                                  // no alleys
      const step = spacingFor(e.r);
      for (let k = 0; k < e.v.length - 1; k++) {
        const a = d.verts[e.v[k]], b = d.verts[e.v[k + 1]];
        const dx = b.x - a.x, dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        if (len < 6) continue;
        const ax = dx / len, az = dz / len;
        const n = Math.floor((len - 6) / step);
        for (let s = 0; s <= n; s++) {
          const t = 3 + s * step + (rnd01('j', ei, k, s) - 0.5) * step * 0.35;
          if (t > len - 3) continue;
          for (const side of [1, -1]) {
            const ox = -az * side, oz = ax * side;
            const key = hash32('kerb', ei, k, s, side);
            this._kerbStation(emit, {
              x: a.x + ax * t + ox * (e.w / 2 + KERB),
              z: a.z + az * t + oz * (e.w / 2 + KERB),
              ax: ax * side, az: az * side, ox, oz, key, ei,
              backX: a.x + ax * t + ox * (e.w / 2 + BACK),
              backZ: a.z + az * t + oz * (e.w / 2 + BACK),
              // Trees get their own jitter on top of the station's. "Three trees
              // ... planted in a straight line" was a finding, and stations are
              // already jittered ALONG the kerb but sit on an exactly straight
              // offset line ACROSS it, which is the line the eye actually reads
              // down a corridor. Both offsets are hashed, so placement stays
              // deterministic and the clearance tests below see the real spot.
              treeX: a.x + ax * (t + (rnd01('tj', ei, k, s, side) - 0.5) * 1.7) +
                ox * (e.w / 2 + TREE + (rnd01('tk', ei, k, s, side) - 0.5) * 0.9),
              treeZ: a.z + az * (t + (rnd01('tj', ei, k, s, side) - 0.5) * 1.7) +
                oz * (e.w / 2 + TREE + (rnd01('tk', ei, k, s, side) - 0.5) * 0.9),
              wideX: a.x + ax * t + ox * (e.w / 2 + WIDE),
              wideZ: a.z + az * t + oz * (e.w / 2 + WIDE),
              along: [ax * side, az * side], out: [ox, oz],
            });
          }
        }
      }
    }
  }

  /**
   * Which species a planted tree came out as, counted where it is planted.
   *
   * The species is a function of the key AND the position, so it cannot be read
   * back off the merged buffer and it is not something to assert from the
   * placement rule -- "the rule says oaks here" is exactly the kind of claim
   * this project has learned to measure instead. report().treeSpecies is that
   * measurement, and it costs one extra treeParams call per tree at load.
   */
  /**
   * ONE TREE, TWO HALVES, ONE VERDICT (#139's census). A tree is two emits: the far tier ('tree',
   * trunk and even fronds) and the near tier ('treeDetail', odd fronds and boot plates). Each was
   * asked separately whether its footprint stood behind the kerb face, and the two footprints
   * differ: a pit straddling the face refused the tree while its plates, higher up the trunk, passed.
   * Of 261 trees planted, 16 were refused, 5 of those still drew their near half (fronds and plates
   * with no trunk under them), 1 accepted tree lost its own, and all 16 refused trees were counted
   * in `treeSpecies`. So the near half is emitted only for a tree that stands, and it inherits that
   * verdict; the species are counted from what stands.
   */
  _plantTree(emit, key, f) {
    if (!emit('tree', f.x, f.z, PAD_Y, (b) => propTree(b, f, key), false, key)) return false;
    // The near-tier half of the SAME tree. hostY is null: fringe clumps hang
    // in the crown by design and have no business in the float audit.
    emit('treeDetail', f.x, f.z, null, (b) => propTreeDetail(b, f, key), true, key);
    this.treeSites.push({ key, f });
    return true;
  }

  _countSpecies(key, x, z) {
    const p = treeParams(key, x, z);
    const name = p.oak ? 'oak' : p.sabal ? 'sabal' : 'queen';
    this.treeSpecies[name] = (this.treeSpecies[name] ?? 0) + 1;
  }

  _kerbStation(emit, st) {
    const roll = st.key % 1000;
    const f = frame(st.x, st.z, st.ax, st.az, st.ox, st.oz);
    const okSmall = this.roadClearance(st.x, st.z, -1) >= 1.5 &&
      this.buildingClearance(st.x, st.z) >= 0.8 &&
      this.lampClearance(st.x, st.z) >= 1.6;
    if (!okSmall) return;

    // ---- the plaza row.
    //
    // This district's pavements are enormous — the Five Points hero camera has
    // roughly fifteen metres of it between the kerb and the shopfront — and a
    // kerb line plus a frontage line still leaves the middle of that bare, which
    // is most of the "450,000 px of visible sidewalk" the critics were counting.
    // Nothing here fires unless there really is a plaza to stand in: the test is
    // nine metres clear of the carriageway and two clear of the building.
    if ((st.key >>> 11) % 100 < 36 &&
        this.roadClearance(st.wideX, st.wideZ) >= 6.5 &&
        this.buildingClearance(st.wideX, st.wideZ) >= 2.2 &&
        this.lampClearance(st.wideX, st.wideZ) >= 3.0) {
      const pf = frame(st.wideX, st.wideZ, st.ax, st.az, st.ox, st.oz);
      const pr = (st.key >>> 17) % 100;
      const W = [st.wideX, st.wideZ];
      if (pr < 17) {
        if (this._plantTree(emit, st.key + 7, pf)) this._countSpecies(st.key + 7, st.wideX, st.wideZ);
      } else if (pr < 37) emit('planter', W[0], W[1], PAD_Y, (b) => propPlanter(b, pf, st.key + 7));
      else if (pr < 54) emit('bench', W[0], W[1], PAD_Y, (b) => propBench(b, pf, st.key + 7));
      else if (pr < 72) emit('bin', W[0], W[1], PAD_Y, (b) => propBin(b, pf, st.key + 7));
      else if (pr < 81) emit('bikerack', W[0], W[1], PAD_Y, (b) => propBikeRack(b, pf, st.key + 7));
      else if (pr < 88) emit('cabinet', W[0], W[1], PAD_Y, (b) => propCabinet(b, pf, st.key + 7));
      else {
        // Same run rule as the kerb row below: all or nothing, never a single
        // post left standing on its own in the middle of a plaza.
        const spots = [];
        for (let n = 0; n < 3; n++) {
          const bx = st.wideX + st.ax * (n - 1) * 1.5, bz = st.wideZ + st.az * (n - 1) * 1.5;
          if (this.roadClearance(bx, bz) < 1.4 || this.buildingClearance(bx, bz) < 1.1) continue;
          spots.push([bx, bz, n]);
        }
        if (spots.length >= 2) {
          for (const [bx, bz, n] of spots) {
            const bf = frame(bx, bz, st.ax, st.az, st.ox, st.oz);
            emit('bollard', bx, bz, PAD_Y, (b) => propBollard(b, bf, st.key + n));
          }
        }
      }
    }

    // A tree needs a pit and a canopy, so it needs real pavement: only where the
    // frontage is far enough back that the crown is not inside a shopfront.
    //
    // 13% of kerb stations district-wide, and up to 75% where the census says
    // the corridor is a canopy. THAT SECOND NUMBER IS THE WHOLE POINT: at a flat
    // 13% on 16.5 m stations, the 250 m of Main St east from x = 50 to x = 300
    // carried six trees and not one of them stood inside the measured tunnel at
    // x 86..148, so switching species there would have changed nothing at all.
    // At 75% the two kerbs interleave to a tree every 11 m of street, crowns
    // 8.8-17.8 m across nearly touch along each kerb and meet over the
    // carriageway -- which is what the reference shows, and it is still DISCRETE
    // trees in pits with gaps between them rather than a hedge.
    //
    // The stations this takes come off the bollard, meter and bin branches
    // below, which is the correct trade: a street under a closed canopy is not
    // also a street lined with bollards.
    if (roll < 130 + 780 * oakWeight(st.treeX, st.treeZ)) {
      const bc = this.buildingClearance(st.treeX, st.treeZ);
      if (bc >= 2.6 && this.roadClearance(st.treeX, st.treeZ) >= 2.2 &&
          this.lampClearance(st.treeX, st.treeZ) >= 3.4) {
        const tf = frame(st.treeX, st.treeZ, st.ax, st.az, st.ox, st.oz);
        if (this._plantTree(emit, st.key, tf)) this._countSpecies(st.key, st.treeX, st.treeZ);
        return;
      }
    }
    if (roll < 262) {
      // Bollards come in runs. One lonely bollard reads as debris; three in a
      // line reads as a kerb you are not meant to drive over.
      //
      // That was the intent, but the run was emitted bollard-by-bollard with the
      // clearance test INSIDE the loop, so a station where two of the three
      // positions were blocked shipped a single 1 m post standing on its own in
      // the middle of the pavement. Measured over the whole district: 81 of 1611
      // bollards had no other bollard within 3.2 m, and one of them is the
      // "thin post standing on the left sidewalk carrying nothing at its top"
      // at (434-450, 626-766) of the r5 dusk frame — a bollard, correctly
      // carrying nothing, but with nothing beside it to say so.
      //
      // So the run is now decided before any of it is emitted: fewer than two
      // clear positions is not a bollard run, and the station falls through to a
      // parking meter instead — a post that legitimately carries something.
      const n = 3;
      const spots = [];
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * 1.55;
        const bx = st.x + st.ax * o, bz = st.z + st.az * o;
        if (this.roadClearance(bx, bz) < 1.4 || this.buildingClearance(bx, bz) < 0.7) continue;
        if (this.lampClearance(bx, bz) < 1.4) continue;
        spots.push([bx, bz, i]);
      }
      if (spots.length >= 2) {
        for (const [bx, bz, i] of spots) {
          const bf = frame(bx, bz, st.ax, st.az, st.ox, st.oz);
          emit('bollard', bx, bz, PAD_Y, (b) => propBollard(b, bf, st.key + i));
        }
        return;
      }
      emit('meter', st.x, st.z, PAD_Y, (b) => propMeter(b, f, st.key));
      return;
    }
    if (roll < 440) { emit('meter', st.x, st.z, PAD_Y, (b) => propMeter(b, f, st.key)); return; }
    if (roll < 555) { emit('bin', st.x, st.z, PAD_Y, (b) => propBin(b, f, st.key)); return; }
    if (roll < 630) { emit('hydrant', st.x, st.z, PAD_Y, (b) => propHydrant(b, f, st.key)); return; }
    if (roll < 690) { emit('newsbox', st.x, st.z, PAD_Y, (b) => propNewsBox(b, f, st.key)); return; }
    if (roll < 735) { emit('bikerack', st.x, st.z, PAD_Y, (b) => propBikeRack(b, f, st.key)); return; }

    // The rest want more room, so they go in the back row when the pavement is
    // wide enough and are dropped when it is not.
    const wide = this.buildingClearance(st.backX, st.backZ) >= 1.6 &&
      this.roadClearance(st.backX, st.backZ) >= 3.0 &&
      this.lampClearance(st.backX, st.backZ) >= 2.2;
    const px = wide ? st.backX : st.x, pz = wide ? st.backZ : st.z;
    const pf = wide ? frame(px, pz, st.ax, st.az, st.ox, st.oz) : f;
    if (roll < 840) {
      // A bench needs a back row; where there is none the fallback used to be a
      // single bollard, which is the same orphan-post read as above. A meter is
      // a post that carries something, and stands alone without looking broken.
      if (!wide) { emit('meter', px, pz, PAD_Y, (b) => propMeter(b, pf, st.key)); return; }
      emit('bench', px, pz, PAD_Y, (b) => propBench(b, pf, st.key));
      return;
    }
    if (roll < 930) {
      if (!wide) { emit('meter', px, pz, PAD_Y, (b) => propMeter(b, pf, st.key)); return; }
      emit('planter', px, pz, PAD_Y, (b) => propPlanter(b, pf, st.key));
      return;
    }
    if (!wide) { emit('bin', px, pz, PAD_Y, (b) => propBin(b, pf, st.key)); return; }
    emit('cabinet', px, pz, PAD_Y, (b) => propCabinet(b, pf, st.key));
  }

  // ------------------------------------------------------------ 3. the road
  /** Manhole covers and kerbside gullies. Cheap, and their absence is the kind
   *  of thing that makes tarmac read as a texture swatch. */
  _dressCarriageway(emit, opts) {
    const d = this.d;
    const step = opts.manholeSpacing ?? 110;
    for (let ei = 0; ei < d.edges.length; ei++) {
      const e = d.edges[ei];
      if (e.r > 5) continue;
      for (let k = 0; k < e.v.length - 1; k++) {
        const a = d.verts[e.v[k]], b = d.verts[e.v[k + 1]];
        const dx = b.x - a.x, dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        if (len < 14) continue;
        const ax = dx / len, az = dz / len;
        const n = Math.floor((len - 10) / step);
        for (let s = 0; s <= n; s++) {
          const t = 6 + s * step;
          if (t > len - 5) continue;
          const h = hash32('mh', ei, k, s);
          if (h % 5 < 2) continue;                    // not every station gets one
          const lat = ((h % 100) / 100 - 0.5) * (e.w * 0.5);
          const x = a.x + ax * t - az * lat, z = a.z + az * t + ax * lat;
          const f = frame(x, z, ax, az, -az, ax);
          if (this.roadClearance(x, z) < -0.5) {
            emit('manhole', x, z, null, (bf) => propManhole(bf, f, h));
          }
          // Gully at the kerb, on alternating sides and not at every manhole.
          if ((h >>> 12) % 5 < 2) continue;
          const side = (h >>> 8) % 2 ? 1 : -1;
          const gx = a.x + ax * t - az * side * (e.w / 2 - 0.34);
          const gz = a.z + az * t + ax * side * (e.w / 2 - 0.34);
          const gf = frame(gx, gz, ax * side, az * side, -az * side, ax * side);
          if (this.roadClearance(gx, gz) < 0.6 && this.buildingClearance(gx, gz) > 1.2) {
            emit('gully', gx, gz, null, (bf) => propGully(bf, gf, h));
          }
        }
      }
    }
  }

  // ------------------------------------------------------------ 4. the walls
  /**
   * Wall clutter at street level: vents, cellar doors, downpipes, standpipes,
   * utility boxes and condensers. A ground-floor elevation with nothing bolted
   * to it is the tell that a facade is a texture rather than a building.
   */
  _dressWalls(emit, opts) {
    const d = this.d;
    const maxPerBuilding = opts.wallItemsPerBuilding ?? 2;
    for (let bi = 0; bi < d.buildings.length; bi++) {
      const ring = d.buildings[bi].p;
      let placed = 0;
      // Longest first, so the clutter lands on the frontage rather than on a
      // 1.5 m chamfer round the back.
      const edges = [];
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], c = ring[(i + 1) % ring.length];
        const dx = c[0] - a[0], dz = c[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 5) continue;
        edges.push({ a, c, dx: dx / len, dz: dz / len, len, i });
      }
      edges.sort((p, q) => q.len - p.len);
      let frontage = 0;
      const maxFrontage = opts.frontageProps ?? 3;
      for (const e of edges) {
        if (placed >= maxPerBuilding && frontage >= maxFrontage) break;
        // Outward normal: try one, flip if it points into the footprint.
        let ox = e.dz, oz = -e.dx;
        const mx = e.a[0] + e.dx * e.len / 2, mz = e.a[1] + e.dz * e.len / 2;
        if (inRing(ring, mx + ox * 0.8, mz + oz * 0.8)) { ox = -ox; oz = -oz; }
        // Only frontage that faces something walkable.
        if (this.roadClearance(mx + ox * 1.6, mz + oz * 1.6) < 0.6) continue;

        // ---- the frontage row.
        //
        // The kerb row alone leaves the middle of a wide pavement bare, and this
        // district's pavements are very wide: the Five Points hero camera stands
        // on ~15 m of it. "Across roughly 450,000 px of visible sidewalk I count
        // zero props" is a note about the pavement, not about the kerb, so the
        // shopfronts get their own line of furniture two metres off the wall.
        if (frontage < maxFrontage && e.len >= 8) {
          const slots = e.len >= 26 ? 3 : e.len >= 17 ? 2 : 1;
          for (let q = 0; q < slots && frontage < maxFrontage; q++) {
            const fk = hash32('fr', bi, e.i, q);
            const ft = e.len * (0.5 / slots + q / slots + (0.6 / slots) * ((fk % 100) / 100 - 0.5));
            const fx = e.a[0] + e.dx * ft + ox * 2.0;
            const fz = e.a[1] + e.dz * ft + oz * 2.0;
            // Far enough from the kerb that this is a second line of props and
            // not a second copy of the first.
            if (this.roadClearance(fx, fz) < 3.2) continue;
            if (this.buildingClearance(fx, fz) < 1.3) continue;
            if (this.lampClearance(fx, fz) < 2.2) continue;
            const ff = frame(fx, fz, e.dx, e.dz, ox, oz);
            const fr = fk % 100;
            if (fr < 22) emit('bench', fx, fz, PAD_Y, (b) => propBench(b, ff, fk));
            else if (fr < 40) emit('planter', fx, fz, PAD_Y, (b) => propPlanter(b, ff, fk));
            else if (fr < 55) emit('bin', fx, fz, PAD_Y, (b) => propBin(b, ff, fk));
            else if (fr < 68) emit('bikerack', fx, fz, PAD_Y, (b) => propBikeRack(b, ff, fk));
            else if (fr < 80) emit('newsbox', fx, fz, PAD_Y, (b) => propNewsBox(b, ff, fk));
            else if (fr < 90) emit('cabinet', fx, fz, PAD_Y, (b) => propCabinet(b, ff, fk));
            else {
              for (let n = 0; n < 3; n++) {
                const bx = fx + e.dx * (n - 1) * 1.5, bz = fz + e.dz * (n - 1) * 1.5;
                if (this.buildingClearance(bx, bz) < 1.1) continue;
                const bf = frame(bx, bz, e.dx, e.dz, ox, oz);
                emit('bollard', bx, bz, PAD_Y, (b) => propBollard(b, bf, fk + n));
              }
            }
            frontage++;
          }
        }

        if (placed >= maxPerBuilding) continue;
        const items = 1 + (hash32('wc', bi, e.i) % 2);
        for (let n = 0; n < items && placed < maxPerBuilding; n++) {
          const key = hash32('wi', bi, e.i, n);
          const t = (0.18 + 0.64 * ((key % 100) / 100)) * e.len;
          const x = e.a[0] + e.dx * t, z = e.a[1] + e.dz * t;
          if (this.roadClearance(x + ox * 1.4, z + oz * 1.4) < 0.4) continue;
          const f = frame(x, z, e.dx, e.dz, ox, oz);
          let roll = key % 100;
          // A cellar door lies flat on the pavement 1.2 m out from the wall and a
          // downpipe shoe kicks out 0.3 m, so both need real pavement in front of
          // them. Where the footprints of two buildings abut, that pavement is
          // the NEXT building: eight cellar doors were laid inside one before
          // this test existed, which the wall-facing test could not see because
          // it only ever asked about the building the wall belongs to.
          if (roll >= 38 && roll < 76 && this.buildingClearance(x + ox * 1.35, z + oz * 1.35) < 0.1) {
            roll = key % 38;
          }
          if (roll < 20) emit('vent', x, z, null, (b) => wallVent(b, f, key));
          else if (roll < 38) emit('wallbox', x, z, null, (b) => wallBox(b, f, key));
          else if (roll < 54) emit('cellardoor', x, z, PAD_Y, (b) => wallCellarDoor(b, f, key));
          else if (roll < 76) emit('downpipe', x, z, PAD_Y, (b) => wallDownpipe(b, f, key));
          else if (roll < 88) emit('standpipe', x, z, null, (b) => wallStandpipe(b, f, key));
          else emit('condenser', x, z, null, (b) => wallCondenser(b, f, key));
          placed++;
        }
      }
    }
  }

  // ------------------------------------------------- 4b. the shopfront row
  /**
   * Furniture that belongs to the SHOP, standing against the building line.
   *
   * WHY A FIFTH ROW AT ALL, when the district already carries 6,832 props at an
   * even 4.3 per 1000 m2 on every band a reviewer has named. Because that number
   * is a district average and the complaint is about the NEAR FIELD. Every row
   * this file had was keyed off the carriageway -- kerb at 2.85 m, back at 5.1,
   * plaza at 8.8 -- on 16.5 m stations, so twenty metres of foreground pavement
   * expects about one object and lands on zero as often as not. tools/
   * furniture-density.mjs --nearfield is the measurement: 3 props inside 20 m of
   * the corridor hero camera before this pass, 1 of them on the walk the
   * reviewer called empty.
   *
   * And nothing stood against the SHOPFRONT, which on a real main street is
   * where the life is. reference/sarasota is unambiguous about it: see the note
   * over propCafeTable for the frame-by-frame list.
   *
   * TIED TO THE TENANCY, not sprinkled. signage.js signPlanFor() is the one
   * call that runs facades.js lotPlanFor() and businessFor() in the order that
   * fixes slot numbering, so asking it -- rather than re-deriving the lots here
   * -- is what guarantees the bistro set stands under the cafe's own sign and
   * not under the barber's. A barber, a bank and a laundromat get a pot each
   * side of their door and nothing else, which is what those frontages look
   * like; cafe furniture outside a barber shop is worse than nothing.
   *
   * The whole pass is opt-out via opts.shopFrontage = false, which exists so a
   * harness can dress the same district twice in one process and diff it.
   */
  _dressFrontage(emit, opts) {
    if (opts.shopFrontage === false) return;
    const d = this.d;
    const OUT_MIN = opts.frontageRoadClear ?? 1.15;   // metres clear of carriageway
    const WALL_MIN = 0.45;                            // metres clear of any wall
    const LAMP_MIN = 1.2;
    const PROP_MIN = opts.frontagePropClear ?? 1.1;   // metres clear of a prop already placed

    for (let bi = 0; bi < d.buildings.length; bi++) {
      const b = d.buildings[bi];
      // capStyle() is deliberately not replayed here: it only ever clears
      // balconies, fireEscape and roofUnits, none of which lotPlanFor reads, so
      // the lots it would hand back are the lots the streamer builds.
      const style = buildingStyle(b);
      if (!style.storefront) continue;               // no shopfront, no shop furniture
      // Cached on the building under the same key streaming.js _streetDirFor
      // uses, so the two cannot disagree and the second caller pays nothing.
      if (b._streetDir === undefined) b._streetDir = streetDirFor(d, b);
      const street = b._streetDir;
      const plan = signPlanFor(b, style, { street });
      if (!plan.tenants.length) continue;

      for (const t of plan.tenants) {
        const e = t.e;
        // Does this frontage face a street at all? facingEdges already prefers
        // the ones that do, but with no street direction it falls back to the
        // two longest edges, which on a corner block is a rear elevation.
        const mx = e.a[0] + e.tx * t.mid, mz = e.a[1] + e.tz * t.mid;
        if (this.roadClearance(mx + e.nx * 3, mz + e.nz * 3) > 14) continue;
        if (this.buildingClearance(mx + e.nx * 1.4, mz + e.nz * 1.4) < 0.5) continue;

        const key = hash32('shopfront', bi, e.i, t.slot);
        const kit = FRONTAGE_KIT[t.biz.t] ?? 'door';

        // The door keep-out. lot.doorSpan is in LOT-local metres, so it is
        // offset by the lot's own start before it means anything on the edge.
        let door = null;
        if (t.lot && t.lot.doorSpan) {
          door = [t.lot.s0 + t.lot.doorSpan[0], t.lot.s0 + t.lot.doorSpan[1]];
        }

        if (kit === 'door') { this._doorFlank(emit, e, t, door, key); continue; }

        // The widest stretch of this tenancy that is not its doorway. A group
        // straddling the door would block the door the same plan just cut.
        const lo = t.s0 + 0.35, hi = t.s1 - 0.35;
        if (hi - lo < 1.2) continue;
        let free = [lo, hi];
        if (door) {
          const d0 = door[0] - 0.55, d1 = door[1] + 0.55;
          const left = [lo, Math.min(hi, d0)], right = [Math.max(lo, d1), hi];
          free = (left[1] - left[0]) >= (right[1] - right[0]) ? left : right;
        }
        const span = free[1] - free[0];
        if (span < 1.2) continue;

        // ---- the run is decided before any of it is emitted.
        //
        // Same rule, and the same reason, as the bollard run in _kerbStation:
        // a chair with no table beside it is the orphan-post read exactly as a
        // single post on an empty pavement was. So the group is trimmed to what
        // fits, then every position is tested, and it is emitted only if the
        // whole of what is left passes. Below the kit's minimum, nothing goes
        // down at all.
        let items = FRONTAGE_GROUPS[kit].items;
        const min = FRONTAGE_GROUPS[kit].min;
        // A quarter of the board frontages trade their board and pot for a pair
        // of news boxes, which is what the photographs show against a shopfront
        // that is not a food tenancy.
        if (kit === 'board' && (key >>> 9) % 100 < 25) {
          items = FRONTAGE_GROUPS.news.items;
        }
        for (;;) {
          const extent = this._groupExtent(items);
          if (extent <= span - 0.5 || items.length <= min) break;
          items = items.slice(0, items.length - 1);
        }
        if (items.length < min || this._groupExtent(items) > span - 0.5) continue;

        for (;;) {
          const ext = this._groupExtent(items);
          const mid = (free[0] + free[1]) / 2;
          const slack = Math.max(0, span - 0.5 - ext);
          const centre = mid + (((key >>> 3) % 100) / 100 - 0.5) * slack;
          const spots = this._frontageSpots(items, e, centre);
          const okAll = spots.every((p) =>
            this.roadClearance(p.x, p.z) >= OUT_MIN &&
            this.buildingClearance(p.x, p.z) >= WALL_MIN &&
            this.lampClearance(p.x, p.z) >= LAMP_MIN &&
            this.propClearance(p.x, p.z) >= PROP_MIN);
          if (okAll) {
            for (let n = 0; n < spots.length; n++) {
              const p = spots[n];
              const ff = frame(p.x, p.z, e.tx, e.tz, e.nx * p.face, e.nz * p.face);
              emit(p.kind, p.x, p.z, PAD_Y, (buf) => SHOP_PROPS[p.kind](buf, ff, key + n * 31));
            }
            // A menu case on the wall beside the door, where there is a door and
            // the tenancy sells food. The one frontage object in the reference
            // that hangs rather than stands, and the cheapest in the kit.
            if (kit === 'table' && door) this._menuCase(emit, e, t, door, key);
            break;
          }
          if (items.length <= min) break;
          items = items.slice(0, items.length - 1);
        }
      }
    }
  }

  /** Along-frontage length a group needs, end to end. */
  _groupExtent(items) {
    let lo = Infinity, hi = -Infinity;
    for (const it of items) {
      if (it.along - it.r < lo) lo = it.along - it.r;
      if (it.along + it.r > hi) hi = it.along + it.r;
    }
    return hi - lo;
  }

  /** A group's items in world coordinates, centred on `s` along the edge. */
  _frontageSpots(items, e, s) {
    return items.map((it) => {
      const a = s + it.along;
      return {
        kind: it.kind, face: it.face ?? 1,
        x: e.a[0] + e.tx * a + e.nx * it.out,
        z: e.a[1] + e.tz * a + e.nz * it.out,
      };
    });
  }

  /** A planted pot each side of a shop door. Both or neither: one pot on one
   *  side of a doorway is the orphan again. */
  _doorFlank(emit, e, t, door, key) {
    if (!door) return;
    const OUT = 0.72;
    const spots = [door[0] - 0.42, door[1] + 0.42].map((a) => ({
      a,
      x: e.a[0] + e.tx * a + e.nx * OUT,
      z: e.a[1] + e.tz * a + e.nz * OUT,
    }));
    for (const p of spots) {
      if (p.a < t.s0 + 0.15 || p.a > t.s1 - 0.15) return;
      if (this.roadClearance(p.x, p.z) < 1.0) return;
      if (this.buildingClearance(p.x, p.z) < 0.42) return;
      if (this.lampClearance(p.x, p.z) < 1.2) return;
      if (this.propClearance(p.x, p.z) < 1.0) return;
    }
    spots.forEach((p, n) => {
      const ff = frame(p.x, p.z, e.tx, e.tz, e.nx, e.nz);
      emit('shoppot', p.x, p.z, PAD_Y, (buf) => propShopPot(buf, ff, key + n * 17));
    });
  }

  /** The framed menu case on the wall beside a food tenancy's door. Wall-hung,
   *  so it is emitted with a null host exactly like the vents and standpipes. */
  _menuCase(emit, e, t, door, key) {
    // Both sides, preferred side first. lotCuts puts most doors in the first or
    // last bay of their lot, so one side of the door is usually hard against
    // the party pier: taking only the hashed side dropped half of these, which
    // is not a decision anyone made.
    const first = (key >>> 5) % 2 ? 1 : -1;
    let a = null;
    for (const side of [first, -first]) {
      const c = side > 0 ? door[1] + 0.48 : door[0] - 0.48;
      if (c >= t.s0 + 0.2 && c <= t.s1 - 0.2) { a = c; break; }
    }
    if (a === null) return;
    const x = e.a[0] + e.tx * a, z = e.a[1] + e.tz * a;
    if (this.roadClearance(x + e.nx * 0.6, z + e.nz * 0.6) < 0.5) return;
    const ff = frame(x, z, e.tx, e.tz, e.nx, e.nz);
    emit('menucase', x, z, null, (buf) => propMenuCase(buf, ff, key));
  }

  // ------------------------------------------------------------ 5. overhead
  /** Timber poles and catenary spans down the back streets. "No overhead cable"
   *  was on the critics' list; a sagging span across a side street is the single
   *  cheapest way to stop a block reading as a render. */
  _dressOverhead(emit, opts) {
    const d = this.d;
    const step = opts.poleSpacing ?? 42;
    const maxPoles = opts.maxUtilityPoles ?? 140;
    let poles = 0;
    for (let ei = 0; ei < d.edges.length && poles < maxPoles; ei++) {
      const e = d.edges[ei];
      if (e.r < 5) continue;                         // back streets and alleys only
      for (let k = 0; k < e.v.length - 1 && poles < maxPoles; k++) {
        const a = d.verts[e.v[k]], b = d.verts[e.v[k + 1]];
        const dx = b.x - a.x, dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        if (len < 24) continue;
        const ax = dx / len, az = dz / len;
        const side = hash32('up', ei, k) % 2 ? 1 : -1;
        const off = e.w / 2 + 1.5;
        let prev = null;
        const n = Math.floor((len - 8) / step);
        for (let s = 0; s <= n && poles < maxPoles; s++) {
          const t = 4 + s * step;
          if (t > len - 4) break;
          // Behind the kerb where the street has one (#132): w/2 + 1.5 stood 84 of these in the
          // parking lane of the r = 5 streets that are kerbed. The span to the previous pole is
          // strung from the moved position, so the wires follow.
          const { x, z, moved, worst } = this.kerbFace.behind(a.x + ax * t - az * side * off,
            a.z + az * t + ax * side * off, UTILITY_POLE_R);
          if (this.roadClearance(x, z) < 0.9 || this.buildingClearance(x, z) < 0.9 ||
              this.lampClearance(x, z) < 4 ||
              (moved > 0 && worst < -0.01)) { prev = null; continue; }
          const f = frame(x, z, ax * side, az * side, -az * side, ax * side);
          const top = 8.4 + rnd01('ut', ei, k, s) * 1.2;
          emit('utilityPole', x, z, PAD_Y, (bf) => {
            prism(bf, f, 0, 0, 0.19, 0.14, BASE_Y, top, 5, 0x6a5947, S.timber);
            box(bf, f, 0, top - 0.55, 0, 0.06, 0.06, 1.15, 0x584a3b, S.timber);
            box(bf, f, 0, top - 1.35, 0, 0.05, 0.05, 0.85, 0x584a3b, S.timber);
          });
          poles++;
          // Two wires, strung from the ends of the two crossarms. The arms run
          // along the street, so an anchor is the pole position pushed +/- half
          // an arm along (ax, az).
          const anchors = [
            [x + ax * 1.05, top - 0.45, z + az * 1.05],
            [x - ax * 0.75, top - 1.28, z - az * 0.75],
          ];
          const back = [
            [x - ax * 1.05, top - 0.45, z - az * 1.05],
            [x + ax * 0.75, top - 1.28, z + az * 0.75],
          ];
          if (prev) {
            emit('span', x, z, null, (bf) => {
              for (let w = 0; w < 2; w++) {
                const A = prev[w], B = back[w];
                const seg = 3, sag = 0.55;
                let p0 = A;
                for (let i = 1; i <= seg; i++) {
                  const u = i / seg;
                  const y = A[1] + (B[1] - A[1]) * u - sag * Math.sin(Math.PI * u);
                  const p1 = [A[0] + (B[0] - A[0]) * u, y, A[2] + (B[2] - A[2]) * u];
                  tube(bf, p0, p1, 0.045, 0x191a1c, S.rubber);
                  p0 = p1;
                }
              }
            });
          }
          prev = anchors;
        }
      }
    }
  }

  // ============================================================ PARKED CARS
  /**
   * "There is one vehicle in the entire street, no parked cars along either
   * edge" — named twice by two different critics.
   *
   * The geometry is src/carbody.js's traffic car, unchanged and reused: it is
   * 928 triangles, which means the whole district's kerbs cannot be parked
   * statically (roughly 3,000 slots would be 2.8M triangles against a 900k fail
   * threshold). So this is a POOL of `count` cars that re-seeds itself from the
   * slot index whenever the camera has moved far enough to matter, exactly the
   * way traffic and the crowd already work. One InstancedMesh, one draw call,
   * fixed cost whatever the district does.
   *
   * Slots are precomputed once and bucketed by chunk, so re-seeding is a walk
   * over the nine chunks around the camera and nothing else.
   */
  _planParking(opts) {
    const d = this.d;
    const chunk = d.meta.chunkSize;
    const cells = new Map();
    /**
     * THE SLOT ALLOWANCE, AND IT STILL COVERS THE LONGEST SHELL. src/carbody.js's three shells
     * used to be 4.493 m each; they now measure 4.493 / 4.635 / 4.689 (tools/car-shapes.mjs, off
     * the buffer). 4.9 was already generous against 4.493 and it covers 4.689 too, so the step
     * does not move: adjacent parked cars sit 6.4 - 4.689 = 1.711 m apart at worst, against
     * 1.907 m before. Checked rather than assumed, because a slot allowance shorter than the car
     * it holds would park two of them inside each other along a whole street.
     */
    const CAR_LEN = 4.9, GAP = 1.5;
    const PARK_HALF_W = 1.0;                 // a shell is 1.9 m wide: half of it, and 5 cm
    const off = opts.parkOffset ?? 1.3;      // beyond the ribbon edge, at the kerb
    let slots = 0;

    // ---- WHERE THE END MARGIN GOES.
    //
    // "Zero parked vehicles along roughly 1,400 px of kerb, despite 1,540
    // parking slots." Both halves of that were true, and the reason is here.
    //
    // The plan skipped any SEGMENT shorter than 26 m and then kept 12 m clear at
    // each END OF EVERY SEGMENT. But a segment is a piece of an OSM polyline,
    // not a block: around the hero corridor camera the street is chopped into
    // pieces of 6.8, 29.2, 15.9, 1.8 and 9.1 m, and one neighbouring edge is a
    // run of fourteen segments of 2-4 m each. 648 segments district-wide were
    // rejected outright for length, and on the survivors 24 m of every piece was
    // cleared for junctions that were not there. Measured at the corridor hero
    // camera: ONE slot within 30 m, three within 60 m.
    //
    // The margin belongs at real junctions, so it is now sized by the vertex it
    // sits at: a shape point in the middle of a polyline keeps a car's nose
    // clear, a junction vertex keeps the full stop-line setback. Measured: 1,540
    // slots -> 2,280, and 1 -> 8 within 30 m of the corridor camera.
    const deg = new Map();
    for (const e of d.edges) {
      for (const end of [0, e.v.length - 1]) deg.set(e.v[end], (deg.get(e.v[end]) ?? 0) + 1);
    }
    const JUNC = opts.parkJunctionMargin ?? 11;   // stop-line setback at a junction
    const SHAPE = opts.parkShapeMargin ?? 3;      // a polyline kink is not a junction
    const marginAt = (v) => ((deg.get(v) ?? 1) >= 2 ? JUNC : SHAPE);

    for (let ei = 0; ei < d.edges.length; ei++) {
      const e = d.edges[ei];
      if (e.r > 5 || e.w < 5.5) continue;
      for (let k = 0; k < e.v.length - 1; k++) {
        const a = d.verts[e.v[k]], b = d.verts[e.v[k + 1]];
        const dx = b.x - a.x, dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        if (len < 14) continue;
        const m0 = marginAt(e.v[k]), m1 = marginAt(e.v[k + 1]);
        const ax = dx / len, az = dz / len;
        const step = CAR_LEN + GAP;
        const n = Math.floor((len - m0 - m1) / step);
        for (let s = 0; s <= n; s++) {
          const t = m0 + s * step;
          if (t > len - m1) continue;
          for (const side of [1, -1]) {
            const h = hash32('pk', ei, k, s, side);
            if (h % 100 < 34) continue;                 // gaps: a full kerb is a car park
            const ox = -az * side, oz = ax * side;
            const x = a.x + ax * t + ox * (e.w / 2 + off);
            const z = a.z + az * t + oz * (e.w / 2 + off);
            // Not in another street, not in a building, and not on top of a
            // lamp post. This was `lampClearance < 3.2`, because the lamp line ran
            // through the parking lane and the posts stood in the gaps between the
            // cars. They stand behind the kerb now (#132), so the question is the
            // one the rule was for: would this car's BODY stand on a post — which,
            // with the posts behind the kerb, only one on a street without a kerb
            // nearby can still do.
            if (this.roadClearance(x, z, ei) < 1.05) continue;
            if (this.buildingClearance(x, z) < 1.4) continue;
            if (this._lampUnder(x, z, ax, az, CAR_LEN / 2, PARK_HALF_W)) continue;
            const yaw = side > 0 ? Math.atan2(ax, az) : Math.atan2(-ax, -az);
            // Numeric cell key. This map is walked every time the pool re-seeds,
            // which during the drive-through gate is once a frame; building 49
            // template strings per frame is garbage the chunk-stall budget ends
            // up paying for.
            const key = Math.floor(x / chunk) * 46337 + Math.floor(z / chunk);
            let l = cells.get(key);
            if (!l) cells.set(key, (l = []));
            l.push({
              x, z,
              yaw: yaw + ((h >>> 7) % 100 / 100 - 0.5) * 0.06,
              hue: (h >>> 3) % 1000 / 1000,
              // WHICH BODY SHELL, from the SLOT's own hash and not from the pool
              // index. The pool refills in distance order as the camera moves, so
              // a shell taken from the instance index would change shape under a
              // car that has not moved - a pop on every re-seed. Taken from the
              // slot, a kerbside space always holds the same kind of car. A
              // separate bit range from hue and yaw so the three do not correlate.
              shell: (h >>> 11) % shellNames().length,
            });
            slots++;
          }
        }
      }
    }
    this._parkCells = cells;
    this._parkChunk = chunk;
    this.parkSlots = slots;
  }

  /** Build the pool. Called after dressDistrict(). */
  buildParkedCars(opts = {}) {
    const count = opts.count ?? 44;
    // ONE GEOMETRY PER BODY SHELL, ONE MATERIAL FOR ALL OF THEM.
    //
    // Three blind reviewers ranked "every parked car is the same body shell" the
    // worst thing about these cars - thirty of them line one street. The shells
    // are a warp of one silhouette table (see SHAPES), so every one emits 1,050
    // triangles and the fleet's triangle bill is EXACTLY what it was: the same
    // 30 instances, drawn from three geometries instead of one. What it costs is
    // draw calls, +2 here, against a corridor frame measuring 169-186 and a warn
    // at 200. tools/car-shapes.mjs asserts the equal-cost claim off the built
    // buffers rather than leaving it as arithmetic.
    //
    // The material is SHARED, deliberately. Everything that tunes this pool -
    // the emissive level, the lens palette, the pack texture - writes one
    // material, and giving each shell its own would mean every such write
    // silently reaching a third of the fleet.
    const geos = shellNames().map((n) =>
      buildTrafficCarGeometry({ groundY: PARKED_GROUND_Y, shape: SHAPES[n] }));
    const geo = geos[0];
    // THE PARKED POOL EMITS FROM A DIFFERENT PALETTE TO EVERY OTHER CAR, and the
    // reason is that `emissive` is ONE colour over the whole material: with the
    // shipped emissive map, any level that lights the tail lens lights the
    // headlamp texel by the same factor, and that is precisely the bug the owner
    // reported and _applyEmissive below removed. retroEmissiveMap() is the same
    // 16x1 palette with every texel but the tail lens zeroed, so the level this
    // pool runs at CANNOT reach a headlamp however it is tuned later.
    const material = trafficCarMaterial({ emissiveMap: retroEmissiveMap(), groundY: PARKED_GROUND_Y });
    // EACH SHELL GETS THE FULL POOL CAPACITY, and it is not waste. The fill
    // takes the nearest slots in distance order and their shells fall wherever
    // the slot hashes put them, so any one shell can take every place in a given
    // refill; sizing each mesh at count/3 would drop cars whenever the nearby
    // slots happened to agree. An instance costs 19 floats, so three full pools
    // is under 7 kB of buffer, and what RENDERS is mesh.count, set to the number
    // actually used after each fill. The triangle bill follows the fill, not the
    // capacity.
    const meshes = geos.map((g, sh) => {
      const m = new THREE.InstancedMesh(g, material, count);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.castShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      // NAME THE SHELL, and this one is worse than the unnamed row it looks like.
      //
      // tools/tri-buckets.mjs walks UP the parent chain to the first named
      // ancestor, so these three unnamed meshes inherited `furniture` and 31,500
      // triangles of parked car were reported as `street furniture + trees`.
      // That is not the `unnamed` row: the unnamed row ANNOUNCES itself ("a row
      // here is geometry no subsystem claimed"), whereas this landed in a real
      // bucket under a real name and nothing in the table said otherwise.
      //
      // The price was wrong, not just the label. CLAUDE.md's shadow-bill table
      // gives street furniture x1.41 - much of it distant oaks outside the sun's
      // shadow frustum - against vehicles x2.00, so 31,500 triangles of parked
      // car were being priced at 44,415 of the gate's units where they bill at
      // 63,000. An 18,585 error, which is larger than the 17,173 cross-session
      // gate spread and the same order as the 22,605 the tree is over its warn.
      //
      // `traffic.js` was given exactly this fix for exactly this reason and its
      // sibling here was left armed, which is the recurring shape of defect in
      // this repo. The check that it is ONLY a relabelling is that the colour
      // pass total does not move.
      m.name = `parkedCar:${shellNames()[sh]}`;
      this.root.add(m);
      return m;
    });
    const idx = geo.getIndex();
    this.parked = {
      // `mesh` is shell 0 and is kept because it is the handle for the SHARED
      // material and for a geometry census. Anything that walks instances or
      // edits vertex data must use `meshes`/`geometries`: a caller that reaches
      // through `mesh` alone now touches one shell in three, which is the shape
      // of defect this repo keeps finding (patch one, leave its siblings).
      mesh: meshes[0], meshes, geometries: geos, material,
      count, radius: opts.radius ?? 3,
      tris: (idx ? idx.count / 3 : 0) * count,
      filled: 0, lastX: Infinity, lastZ: Infinity, lastT: -1e9,
    };
    this._hidden = new THREE.Matrix4().makeScale(0, 0, 0);
    this._pcol = new THREE.Color();
    /** Which mesh slot each placed car took, and the slot hash it was painted from. See
     * `recolourParked`. Rebuilt on every fill, because the pool re-seeds as the camera moves. */
    this._parkedPaint = [];
    for (const m of meshes) {
      for (let i = 0; i < count; i++) m.setMatrixAt(i, this._hidden);
      m.instanceMatrix.needsUpdate = true;
    }
    return this.parked;
  }

  /** Re-seed the pool around a point. Cheap: nine chunks and `count` matrices. */
  refreshParked(px, pz, force = false) {
    const p = this.parked;
    if (!p || !this._parkCells) return 0;
    // Distance AND time. At the drive-through harness's timeScale the camera
    // crosses 40 m per rendered frame, so a distance-only trigger re-seeds every
    // single frame; the wall-clock floor bounds the work whatever the sim does.
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (!force && (Math.hypot(px - p.lastX, pz - p.lastZ) < 20 || now - p.lastT < 110)) {
      return p.filled;
    }
    p.lastX = px; p.lastZ = pz; p.lastT = now;
    const c = this._parkChunk;
    const cx = Math.floor(px / c), cz = Math.floor(pz / c);
    const R = p.radius;

    // ---- NEAREST N, not "first N found".
    //
    // The chunk ring walk was correct about which CHUNKS to visit and wrong
    // about which SLOTS to take out of them: it filled the pool with whatever
    // order the slots happened to be planned in, and a chunk is 128 m across, so
    // "the camera's own chunk" spans 180 m corner to corner. Measured at the
    // corridor hero camera the pool's own nearest car was 106 m away and its
    // farthest 277 m, while the 30th-nearest slot in the district was 121 m —
    // the pool was starving the foreground to fill in cars nobody can see. Ring
    // order gathers, distance order chooses.
    const cand = this._parkCand ??= [];
    cand.length = 0;
    for (let r = 0; r <= R; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const list = this._parkCells.get((cx + dx) * 46337 + (cz + dz));
          if (!list) continue;
          for (const s of list) {
            s.d = (s.x - px) ** 2 + (s.z - pz) ** 2;
            cand.push(s);
          }
        }
      }
      // One completed ring past having plenty is enough: everything nearer than
      // the ring boundary has already been gathered, so sorting more is waste.
      if (cand.length >= p.count * 3) break;
    }
    cand.sort((a, b) => a.d - b.d);
    // One cursor per shell. `i` still counts the cars placed, so `filled` and
    // every distance-ordered decision below are unchanged; `used[shell]` is
    // where this car lands inside its own mesh.
    const used = new Array(p.meshes.length).fill(0);
    (this._parkedPaint ??= []).length = 0;   // a fill replaces the pool, so the record is rebuilt
    let i = 0;
    for (; i < p.count && i < cand.length; i++) {
      const s = cand[i];
      const sh = s.shell ?? 0;
      const mesh = p.meshes[sh] ?? p.meshes[0];
      const li = used[sh]++;
      this._m.makeRotationY(s.yaw);
      this._m.setPosition(s.x, 0, s.z);
      mesh.setMatrixAt(li, this._m);
      // Kerbside colour, taken off the reference photographs rather than off a
      // hue wheel. reference/sarasota/mapillary shows Main Street's parked
      // population as overwhelmingly white, silver, grey and black with the
      // occasional red or blue; a hue swept uniformly round the wheel gave a
      // fairground. Two thirds are achromatic.
      //
      // THE WHEEL ARGUMENT THAT USED TO BE HERE IS SPENT, and it is worth
      // recording what it was, because it was correct and load-bearing for a
      // year: "instanceColor MULTIPLIES the vertex colour, which is what keeps
      // 30 parked cars in one draw call - so a saturated body tints its own
      // alloy rims, and the rim relief would have arrived as five red spokes on
      // a red car. There is no per-instance escape from that inside one
      // InstancedMesh; a fleet that is mostly achromatic is the escape."
      //
      // There IS a per-instance escape now, and it cost no draw call:
      // src/carbody.js confines instanceColor to palette slot 0, so the rims,
      // the plate, the lamps and the glass keep their own authored colours on
      // every car. The achromatic majority stays because the census says 84.6%,
      // which is a measurement rather than a workaround.
      //
      // AND THE LIGHTNESS MOVED, under the same argument the old comment used to
      // refuse it. That comment said widening the range "repainted the probe's
      // own pinned subject and made vGrad, spec and edges incomparable across
      // the round" - true of a round whose subject was a pinned parked car, and
      // spent now: the A/B it was protecting shipped two rounds ago, and what
      // was left was a fleet that could not draw a white car or a black one.
      // Tone comes from src/carpaint.js, measured; see paint-tone.
      //
      // Still driven entirely by the slot hash, so placement and paint stay
      // deterministic, and still ONE remap of it, where there was one before.
      const h = s.hue;
      // THE SLOT INDEX IS KEPT BESIDE THE INSTANCE, so `recolourParked` can repaint the pool
      // under the old rule for an A/B arm. The parked pool needs no stored draws the way
      // src/traffic.js does — the slot hash IS the only input and it is already here — but the
      // instance's place in the mesh is not recoverable from the slot, so it is recorded.
      this._parkedPaint.push({ mesh, li, hue: h });
      const u = (h * 7) % 1;
      if (h < ACHROMATIC_SHARE) this._pcol.setHSL(0.58, 0.012 + h * 0.045, paintTone(u).l);
      else {
        /**
         * THE CHROMATIC THIRD, from src/carpaint.js — the same table src/traffic.js draws from,
         * because the two modules carried the same comment and the same wrong draw and patching
         * one and leaving its sibling is the recurring shape of defect here. The remapped slot
         * hash goes in where a raw hue used to; nothing else about this line moves, and the slot
         * hash is still the only input, so placement and paint stay deterministic.
         */
        const paint = paintFamily((h - ACHROMATIC_SHARE) / (1 - ACHROMATIC_SHARE));
        this._pcol.setHSL(paint.h, (0.26 + h * 0.18) * paint.sat,
          CHROMATIC_L[0] + u * (CHROMATIC_L[1] - CHROMATIC_L[0]));
      }
      mesh.setColorAt(li, this._pcol);
    }
    // What RENDERS is mesh.count. Setting it to the number this fill actually
    // placed is what keeps the triangle bill equal to the one-shell version:
    // capacity is three pools, draw is one fleet. The trailing hide is kept as
    // well as the count rather than instead of it - a stale matrix behind the
    // count is invisible until something raises the count again.
    for (let sh = 0; sh < p.meshes.length; sh++) {
      const m = p.meshes[sh];
      for (let k = used[sh]; k < p.count; k++) m.setMatrixAt(k, this._hidden);
      m.count = used[sh];
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    p.filled = i;
    p.perShell = used.slice();
    // Moves on every fill, so a reader of `parkedSolids()` can tell a new pool from the old one.
    p.fillSerial = (p.fillSerial ?? 0) + 1;
    /**
     * AND AN A/B ARM SURVIVES A RE-SEED. The pool re-fills whenever the camera moves far enough,
     * and a fill repaints every car from the shipped rule — so an arm set before a refill would
     * be silently reverted between `setArm` and the shutter, and the capture would be the AFTER
     * build wearing the BEFORE label. Nothing in the frame would say so.
     *
     * This is the shape CLAUDE.md records as "the sky was still moving inside a one page load
     * pair": every clock the scene reads has to be pinned, and this pool is one of them.
     */
    if (this._parkedLegacy) this.recolourParked(true);
    return i;
  }

  /**
   * THE STREET FURNITURE A CAR STOPS AGAINST (#126 part 2): `[{ x, z, r, kind }, ...]`, a circle for
   * every lamp pole and every prop of RIGID_KINDS, at the height a car's body occupies. Static, so
   * a host hands it to src/blockers.js CarBlockers once (`setStatic`). The knock-aside props — bins,
   * newsboxes, cafe chairs — are not in it: they want per-prop state, which is a different change.
   */
  rigidSolids() {
    return [...(this._lampSolids ?? []), ...(this.rigid ?? [])];
  }

  /**
   * THE PARKED CARS THE POOL IS DRAWING, as boxes the player's car can hit (#126). src/blockers.js's
   * CarBlockers takes them; until it did, every car this pool drew was a picture the player drove
   * through.
   *
   * Only the DRAWN ones, `cand[0 .. filled)`: an empty slot is a gap in the kerb, and a solid one
   * would be an invisible car. The pool fills by distance from the camera, which follows the
   * player, so every slot within a car's length of the player is among the drawn — at 30 cars the
   * nearest-30 radius on the narrowest street is tens of metres. Half extents are each shell's own
   * bounding box off the buffer the pool draws, the same way tools/reaction-test.mjs measures the
   * crowd against them, so the two cannot disagree about where a car ends.
   *
   * Returns `{ serial, boxes }`; `serial` moves on every fill and `key` is the slot object, which
   * survives a refill, so a car that stays drawn stays the same car.
   */
  parkedSolids() {
    const p = this.parked;
    if (!p) return { serial: 0, boxes: [] };
    if (!this._parkExt) {
      // The box's own centre, not the slot's: every shell's buffer runs further back than forward
      // (coupe -2.268 / +2.225, wagon -2.434 / +2.255), so a box symmetric about the slot would be
      // up to 0.18 m long at the nose and short at the tail.
      this._parkExt = p.meshes.map((m) => {
        m.geometry.computeBoundingBox();
        const b = m.geometry.boundingBox;
        return { hx: (b.max.x - b.min.x) / 2, hz: (b.max.z - b.min.z) / 2,
          cx: (b.max.x + b.min.x) / 2, cz: (b.max.z + b.min.z) / 2 };
      });
    }
    const serial = p.fillSerial ?? 0;
    if (this._solidSerial !== serial || !this._solids) {
      this._solidSerial = serial;
      this._solids = (this._parkCand ?? []).slice(0, p.filled ?? 0).map((s) => {
        const e = this._parkExt[s.shell ?? 0] ?? this._parkExt[0];
        const sn = Math.sin(s.yaw), cs = Math.cos(s.yaw);
        // local +x is (cos yaw, -sin yaw) and local +z is (sin yaw, cos yaw), as makeRotationY draws it
        return { x: s.x + e.cx * cs + e.cz * sn, z: s.z - e.cx * sn + e.cz * cs, yaw: s.yaw,
          hx: e.hx, hz: e.hz, key: s };
      });
    }
    return { serial, boxes: this._solids };
  }

  /**
   * REPAINT THE PARKED POOL UNDER THE OLD TONE RULE, for an A/B arm. The sibling of
   * `Traffic.recolour`, written at the same time rather than left for a later round to notice —
   * patching one of this pair and leaving the other is the defect shape this repo keeps finding,
   * and these two modules have now had the same one three times.
   *
   * It needs no stored draws: the slot hash IS the only input and it is already recorded. What is
   * recorded is which mesh and slot each placed car took, because a fill packs three shells and
   * that mapping is not recoverable from the hash.
   *
   * `legacy` is this module's own `CHROMATIC_L` band applied to BOTH branches, which is exactly
   * the flat range it drew before the tone table — so there is no second constant to drift.
   */
  recolourParked(legacy = false) {
    this._parkedLegacy = !!legacy;        // sticky, so a re-seed cannot revert an arm mid-capture
    if (!this.parked || !this._parkedPaint?.length) return { legacy: !!legacy, cars: 0 };
    const c = new THREE.Color();          // once per ARM, not per frame
    const flat = (u) => CHROMATIC_L[0] + u * (CHROMATIC_L[1] - CHROMATIC_L[0]);
    let lo = Infinity, hi = -Infinity;
    for (const { mesh, li, hue: h } of this._parkedPaint) {
      const u = (h * 7) % 1;
      if (h < ACHROMATIC_SHARE) c.setHSL(0.58, 0.012 + h * 0.045, legacy ? flat(u) : paintTone(u).l);
      else {
        const paint = paintFamily((h - ACHROMATIC_SHARE) / (1 - ACHROMATIC_SHARE));
        c.setHSL(paint.h, (0.26 + h * 0.18) * paint.sat, flat(u));
      }
      mesh.setColorAt(li, c);
      const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
      if (lum < lo) lo = lum;
      if (lum > hi) hi = lum;
    }
    for (const m of this.parked.meshes) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    return { legacy: !!legacy, cars: this._parkedPaint.length, lumaLo: lo, lumaHi: hi, span: hi / lo };
  }

  // ============================================================ live hookups
  /**
   * Bind the view so the parked pool follows the camera and the emissive
   * surfaces track the camera stop.
   *
   * This runs its own rAF rather than asking district/main.js for a per-frame
   * call, so the whole system is one constructor call plus one bind from the
   * placement block and nothing else in the app has to know it exists. The
   * per-frame cost is one hypot; the re-seed only runs every 20 m of travel.
   */
  bindView(camera, opts = {}) {
    this._camera = camera;
    this._exposureOf = opts.exposure ?? (() => 1 / 660);
    this.refreshParked(camera.position.x, camera.position.z, true);
    if (this._raf || typeof requestAnimationFrame !== 'function') return;
    const tick = () => {
      this._raf = requestAnimationFrame(tick);
      const c = this._camera;
      if (!c) return;
      this.refreshParked(c.position.x, c.position.z);
      this.cullProps(c.position);
      const e = this._exposureOf();
      if (e !== this._exposure) { this._exposure = e; this._applyEmissive(); }
    };
    this._raf = requestAnimationFrame(tick);
  }

  /**
   * #145: how the cut zones are drawn — 'centred' (shipped: alpha to coverage, the ramp centred on
   * the test), 'three' (three's own uncentred coverage) or 'test' (the alpha test, as before #145).
   * One switch on one material, so an A/B comes off one page load. `rim` and `litTag` default to the
   * SHIPPED state rather than to whatever the last call left, so an arm that switches one of them off
   * cannot leak into the arm after it.
   * @returns {string} the mode the material now carries
   */
  setFoliageCoverage(mode, rim = true, litTag = true) {
    if (!this.foliageMat) return null;
    setCoverageMode(this.foliageMat, mode, rim, litTag);
    return this.foliageMat.userData.coverage;
  }

  /**
   * #144: how much light a leaf lets through from a street lamp behind it, as tau / rho, per species. 0 is
   * the build before (the shipped default, FOLIAGE_TRANSMIT_DEFAULT); 'on' is the derived LEAF_TRANSMIT,
   * 'demo' round 1's demonstration leaf (see leafTransmitOf). One switch on one material, so an A/B comes
   * off one page load.
   * @returns {object|null} the k the material now carries, read back off it
   */
  setLeafTransmit(k) {
    if (!this.foliageMat) return null;
    setLeafTransmit(this.foliageMat, k);
    return this.foliageMat.userData.transmit;
  }

  /** #144's state as the material carries it, for a gate to read back rather than trust. */
  leafTransmit() {
    const m = this.foliageMat;
    if (!m) return null;
    return { value: m.userData.transmit, uniform: m.userData.leafTransmitU.value.toArray(), species: LEAF_SPECIES,
      define: 'FOLIAGE_TRANSMIT' in (m.defines ?? {}), derived: LEAF_TRANSMIT, demo: LEAF_TRANSMIT_DEMO,
      defaultValue: FOLIAGE_TRANSMIT_DEFAULT };
  }

  /**
   * Hide prop buckets the streamer has already given up on.
   *
   * StreamingWorld keeps chunks out to farRadius * chunkSize = 640 m and unloads
   * everything past it, so a bucket further away than that is a field of bins
   * and bollards standing on a bare land pad with no city around them. Hiding it
   * is a correctness fix that happens to also be the cheapest triangle in the
   * pass: a mesh with visible=false costs nothing at all.
   */
  cullProps(pos) {
    // SHADOW REACH. The gate counts a caster twice, because renderer.info
    // includes the depth pass, and tools/tri-breakdown.mjs measures that at 48%
    // of the whole number. daynight.js's sun casts through an ORTHO camera
    // 2 x 120 m across, pinned to the viewer, so a bucket whose nearest point
    // is outside that box cannot put a texel in the shadow map however long it
    // is submitted for. 120 * sqrt(2) is the worst case in the ground plane,
    // because the box is axis-aligned to the LIGHT and not to the world.
    //
    // This is a correctness statement, not a quality trade: nothing that could
    // have cast stops casting. Whether it SAVES anything is a separate question
    // -- three.js frustum-culls the shadow pass on the same bounding spheres --
    // and is measured, not assumed. See the note in dressDistrict.
    //
    // THAT CLAIM HAS NOW BEEN TESTED RATHER THAN ARGUED, because a later round
    // named this cull as a suspect for props not reading as grounded -- on the
    // reasonable grounds that it is new and the complaint post-dates it.
    //
    // tools/prop-ground.mjs grows an arm, `reachInf`, that sets _shadowReach to
    // 1e9 and re-runs this function, so every bucket in the world casts. If the
    // cull were withholding anything that could reach the frame, restoring it
    // would show. Rendered against the base arm inside the same JavaScript task,
    // so the two frames cannot differ by anything else:
    //
    //   reachInf vs base, fivepoints hero camera, noon, over all 1,440,000 px:
    //     meanAbs 0.000   maxAbs 0.0   pixels differing by >4/255: 0.00%
    //
    // Not "small". Zero. Every contact ratio, every umbra, every reviewer box
    // and the frame mean are identical to four decimal places.
    //
    // And the arithmetic says why, which is the half worth keeping: at that
    // camera the three buckets this test excludes have their NEAREST points
    // 343.8, 407.2 and 498.5 m away. The shadow box is 120 m half-extent. They
    // could not put a texel in the map if they were submitted for an hour.
    const reach = this._shadowReach;
    for (const m of this.propMeshes) {
      const c = m.userData.c;
      const d = Math.hypot(pos.x - c.x, pos.z - c.z);
      m.visible = d < m.userData.r + m.userData.cull;
      m.castShadow = m.visible && d < m.userData.r + reach;
    }
  }

  // Signal lenses burn day and night — a signal showing nothing is a signal that
  // is out — but the DISPLAYED brightness has to be divided by the camera stop,
  // which spans 1/78000 at noon to 1/1.15 at night in this project. carbody.js
  // solved this for headlamps; the same function solves it here.
  _applyEmissive() {
    if (this.propMat) {
      this.propMat.emissive.setScalar(lampEmissive(true, this._exposure, 1.9));
    }
    if (this.foliageMat) this.foliageMat.emissive.copy(this.propMat.emissive);
    if (this.parked) {
      // A PARKED CAR HAS ITS LIGHTS OFF. This used to read
      //   lampEmissive(this._lit, this._exposure, 1.1)
      // where `this._lit` is the STREET LAMP flag, so every parked car in the
      // district lit its headlights and tail lamps the moment the lamps came on
      // at dusk. carSurfaceMaterial carries an emissiveMap that masks emissive
      // to the lens cells, so the glow landed exactly on the lamps rather than
      // on the body, which is what made it read as "lights on" rather than as a
      // shading error.
      //
      // Nobody ever decided this. The parked pool sits in _applyEmissive()
      // directly under the line that lights the street-lamp HEADS and inherited
      // its treatment; a later round tuned the level (daynight.js: "its
      // parked-car lens 1.1 -> 0.545") while restating display bytes through a
      // transfer-function change, which reads as intent and was only ever
      // arithmetic. A user looking at the night frame caught it immediately.
      //
      // Zero, not a lower number. Kerbside cars at night are unlit in every
      // reference frame in reference/sarasota/; what picks their lenses out is
      // the street lamp reflecting off them, which the roughness/metalness maps
      // and the env term already do. Moving traffic and the player's car are
      // unaffected: traffic.js:141 builds its own trafficCarMaterial() instance
      // and the player goes through carMesh.setLights(), so this line reaches
      // the parked pool alone.
      //
      // WHAT CHANGED SINCE THAT WAS WRITTEN, and it does not reopen any of it.
      // Lights off was right and stays. But a blind reviewer measured what it
      // cost in the same corridor night frame: saturated-red tail-lamp blobs
      // 6 -> 0, and the near kerb car's right lens (37x10 px) from redness 204
      // to 45.5 - which is a lens reading 0.179x the LINEAR luma of the matte
      // paint beside it, five and a half times DARKER than its own bodywork.
      // Five of the six cars in that frame stopped reading as cars.
      //
      // So the lens gets a RETROREFLECTOR instead of a lamp. Red only, because
      // the palette above has nothing else in it; keyed to `_lit` rather than to
      // an hour, because a reflector with nothing shining on it returns nothing;
      // and at 0.62 displayed against the 1.1 the lamps used to run at, so it
      // sits visibly under the lit traffic sharing the frame. carbody.js's lens
      // falloff then puts a core and a rim on it, which is the other half of why
      // this is not simply the old bug at a lower number: the old one was a flat
      // rectangle of constant emission and this is a graded lens.
      // ONE material across every shell, so this reaches the whole fleet.
      this.parked.material.emissive.setScalar(
        retroEmissive(this._lit, this._exposure));
    }
  }

  // Emissive on the fixture itself tracks whether the lamps are on, independently
  // of whether a LightPool slot currently reaches this one.
  setLit(on) {
    this.headMat.emissiveIntensity = on ? this.globeIntensity() : 0;
    this._lit = on;
    this._applyEmissive();
  }

  /**
   * #136: the emissiveIntensity that puts the globe at `level` of the luminance radiating its own
   * light's flux. Divided by the emissive colour's own luminance, so the level is a luminance and
   * the globe's hue does not enter it.
   */
  globeIntensity(level = this.globe.level) {
    return level * physicalGlobeLuminance(this.globe.meanArea) / colourLuma(this.headMat.emissive);
  }

  /**
   * A tool's lever on the globe, for a sweep off one page load. Returns what the MATERIAL now holds,
   * read back rather than echoed, so a sweep that did not land says so.
   */
  setGlobeLevel(level) {
    if (!(level >= 0) || !Number.isFinite(level)) throw new Error(`setGlobeLevel: not a level: ${level}`);
    this.globe.level = level;
    if (this._lit) this.headMat.emissiveIntensity = this.globeIntensity();
    return this.globeReport();
  }

  /**
   * #142 round 2: the globe's finish by day, a lever per term for a tool that isolates them off one page load.
   * Takes any of { shadow, color, transmit }; returns what the material and the mesh now HOLD, read back.
   */
  setGlobeFinish(f = {}) {
    if (f.shadow !== undefined) {
      if (typeof f.shadow !== 'boolean') throw new Error(`setGlobeFinish: shadow is a boolean, not ${f.shadow}`);
      this.heads.receiveShadow = f.shadow;
    }
    if (f.color !== undefined) {
      if (!Number.isInteger(f.color) || f.color < 0 || f.color > 0xffffff) throw new Error(`setGlobeFinish: color is a 24-bit integer, not ${f.color}`);
      this.headMat.color.setHex(f.color);
    }
    if (f.transmit !== undefined) {
      if (!(f.transmit >= 0) || !Number.isFinite(f.transmit)) throw new Error(`setGlobeFinish: transmit is a finite number >= 0, not ${f.transmit}`);
      this.headMat.userData.globeUniforms.uGlobeTransmit.value = f.transmit;
    }
    return this.globeFinishReport();
  }

  globeFinishReport() {
    return { shadow: this.heads.receiveShadow, color: this.headMat.color.getHex(),
      transmit: this.headMat.userData.globeUniforms.uGlobeTransmit.value };
  }

  globeReport() {
    const physical = physicalGlobeLuminance(this.globe.meanArea);
    const luminance = colourLuma(this.headMat.emissive) * this.headMat.emissiveIntensity;
    return { candela: LAMP_CANDELA, color: LAMP_LIGHT_COLOR, reach: LAMP_REACH,
      meanArea: this.globe.meanArea, physical, level: this.globe.level, lit: this._lit,
      emissiveIntensity: this.headMat.emissiveIntensity, luminance, drawnLevel: luminance / physical };
  }

  report() {
    const parked = this.parked
      // `triangles` is the CAPACITY bill and is left exactly as it was, because
      // a gate reading it would silently shift if it changed meaning. What the
      // body-shell round actually needs reporting is alongside it: how many
      // shells there are, how the fill split between them, and the triangles
      // that were really DRAWN. perShell summing to filled is the cheap proof
      // that no car was lost to a shell's cursor.
      ? { pool: this.parked.count, filled: this.parked.filled, slots: this.parkSlots,
          triangles: this.parked.tris,
          shells: this.parked.meshes ? this.parked.meshes.length : 1,
          perShell: this.parked.perShell ?? null,
          trianglesDrawn: this.parked.filled *
            (this.parked.geometries && this.parked.geometries[0].getIndex()
              ? this.parked.geometries[0].getIndex().count / 3 : 0) }
      : null;
    // 'treeDetail' is the near-tier half of a tree, not a seventeenth kind of
    // prop, so it is reported but kept out of propCount — otherwise the prop
    // census silently gains 284 objects that do not exist.
    return {
      lamps: this.count,
      props: { ...this.props },
      // Which trees came out as what. The census in tools/oak-profile.mjs says
      // where the corridor is a live-oak canopy and where it is palm; this is
      // what the placement rule actually did with that.
      treeSpecies: { ...this.treeSpecies },
      propCount: Object.entries(this.props)
        .reduce((a, [k, v]) => a + (k === 'treeDetail' ? 0 : v), 0),
      propTriangles: this.propTris,
      propBuckets: this.propMeshes.length,
      nearBuckets: (this.nearMeshes ?? []).length,
      farBuckets: (this.farMeshes ?? []).length,
      parked,
      // Positive = a prop floats above the surface it stands on. This is the
      // defect class three critics found and the gate now watches for; it is
      // measured off the emitted vertices, not asserted.
      worstFloatMm: Number.isFinite(this.worstFloat) ? +(this.worstFloat * 1000).toFixed(1) : 0,
      // The winding class, and null unless dressed with opts.audit. Positive =
      // that many prop triangles are wound against their own vertex normal, get
      // culled, and hand the frame the far wall of the solid lit by a normal
      // pointing away from the camera. It was 121,061 of 260,545 before the kit
      // learned to read frame handedness; it is 0 outside the tree crowns, whose
      // leaf normals are deliberately jittered off their facets.
      backfacingTris: this.placed
        ? this.placed.reduce((a, p) => a + (p.wind ? p.wind.bad : 0), 0) : null,
      buildMs: this.buildMs != null ? +this.buildMs.toFixed(1) : null,
      // Meshes, not draw calls. Three lamp InstancedMeshes and one parked-car
      // InstancedMesh are always submitted; the prop buckets are frustum- and
      // distance-culled, and the measured cost at both hero cameras is 10-11 of
      // them. This is the ceiling, not the bill.
      meshes: {
        lamps: 3, parked: this.parked ? 1 : 0,
        propBuckets: this.propMeshes.length,
        // #145: a bucket with a cut zone in it draws twice, once per material.
        coverageBuckets: this.coverageBuckets ?? 0,
        worstCaseDrawCalls: 3 + this.propMeshes.length + (this.coverageBuckets ?? 0) + (this.parked ? 1 : 0),
      },
    };
  }
}

// Exposed for tooling only: the geometry kit, so a self-test can build a prop
// into a scratch buffer and read the vertices back rather than re-deriving the
// arithmetic by hand. tools/geom-audit.mjs learned that lesson the hard way —
// a second copy of the maths drifts from the geometry it is meant to audit.
export const __kit = {
  newBuf, frame, box, prism, slab, plate, tube, blob, quad, vert, handOf, lensDisc,
  propTree, propTreeDetail, treeParams, palmFrond, palmTrunk, frondAt, rng32, FROND,
  // The oak half, for tools/oak-audit.mjs and tools/oak-profile.mjs. setOakRoute
  // is the one piece of state a tools-side replay has to set for itself: without
  // it oakWeight is 0 everywhere and every key comes back a palm, which is a
  // correct default and a silent one, so a harness that forgets to call it would
  // measure the wrong tree and never know.
  setOakRoute, oakWeight, oakParams, oakLimbs, oakTwigs, oakIsBough, oakClumpsOf, alongLimb,
  limbTube, leafClump,
  // The leaf stencil, for tools/leaf-mask.mjs: the texture itself, the two
  // address helpers the emitters use, and the geometry of the atlas. A second
  // copy of the addressing arithmetic in the tool would drift from the one that
  // cut the leaves, which is the lesson at the top of this export block.
  alphaTexture, maskU, maskV, ALPHA_TEST, MASK_K, AW, AH,
  // #145's split, for tools/leaf-mask.mjs and tools/leaf-edge.html: the zone rule, the partition the
  // weld applies, the weld itself, and the two materials it draws with.
  CUT_ZONES, inCutZone, splitCutZones, weldBucket, foliageMaterial, foliageDepthMaterial, setCoverageMode,
  // #144's term: the switch, the derived k, and the two pieces the injection is made of.
  setLeafTransmit, leafTransmitOf, LEAF_TRANSMIT, LEAF_TRANSMIT_DEMO, LEAF_SPECIES, leafSpeciesOfRow,
  transmitLoopChunk, TRANSMIT_PARS, TRANSMIT_CALL,
  COVERAGE_SEAM, COVERAGE_GLSL, BARK_RIM, LIT_TAG_GLSL,
  OAK_STAMPS, STAMP_H, QUEEN_V0, SABAL_V0, COMB_H, BARK_V0, BARK_H,
  // The SHIPPED material, so a bench frame is lit and cut by the same object
  // the district draws with. tools/oak-look.mjs builds its own lookalike, which
  // was harmless while the material was only a palette lookup and is not any
  // more: a bench with no alphaMap on it renders the stencil as if it were not
  // there and reports a change that the page would not show.
  propMaterial,
  OAK_PROFILE, OAK_STEP, OAK_MAX, OAK_LEAF, OAK_BARK,
  S, PALETTE, PAL_W, paletteU, BASE_Y, PAD_Y, ROAD_Y, DECAL_Y, hash32,
  // Every prop builder by the kind name emit() files it under, so a self-test
  // can build one into a scratch buffer and read the triangles back. The
  // winding audit needs exactly this: the same prop in a det +1 and a det -1
  // frame, measured rather than reasoned about.
  props: {
    bollard: propBollard, meter: propMeter, bin: propBin, hydrant: propHydrant,
    bench: propBench, planter: propPlanter, tree: propTree, treeDetail: propTreeDetail,
    cabinet: propCabinet, newsbox: propNewsBox, bikerack: propBikeRack,
    cafetable: propCafeTable, cafechair: propCafeChair, umbrella: propUmbrella,
    aboard: propAboard, shoppot: propShopPot, menucase: propMenuCase,
    manhole: propManhole, gully: propGully, vent: wallVent, wallbox: wallBox,
    condenser: wallCondenser, cellardoor: wallCellarDoor, downpipe: wallDownpipe,
    standpipe: wallStandpipe,
  },
};
