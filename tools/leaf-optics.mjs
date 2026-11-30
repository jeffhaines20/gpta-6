// HOW MUCH LIGHT A LEAF LETS THROUGH, AGAINST HOW MUCH IT REFLECTS (#144).
//
// A leaf lit from behind is not dark. A thin lamina scatters the light it does not absorb about as
// much forwards as backwards, so its SHADED face, seen from the side away from a lamp, sends out
// tau E / pi where its lit face would send rho E / pi. `src/streetfurniture.js`'s LEAF_TRANSMIT is
// what the foliage shader needs for that: tau / rho, the leaf's transmittance over its reflectance,
// luminance-weighted, so the authored leaf colour (which is rho) times it is the transmitted colour —
// one number PER SPECIES, because the district has three and they are not one leaf. This file is where
// those numbers come from, and the gate that re-derives them.
//
//   node tools/leaf-optics.mjs --selftest               re-derive LEAF_TRANSMIT (per species) off the committed
//                                                       measured leaves, and LEAF_TRANSMIT_DEMO off the model's
//   node tools/leaf-optics.mjs --prospect <file.txt>    regenerate the demonstration leaf from PROSPECT-D's own
//                                                       coefficient table (Feret et al. 2017), and run the model
//                                                       forward on each sphere-measured stand-in's published N and
//                                                       pigments against what that leaf measured
//
// ROUND 1: THE MODEL'S OWN LEAF. PROSPECT-D (Feret, Gitelson, Noble & Jacquemoud 2017, Remote Sensing of
// Environment 193:204-215), the standard leaf model: a leaf as N absorbing plates (Allen et al. 1969, Stokes
// 1862, Stern 1964 for the interface). The leaf below is the model's documented demonstration leaf, N 1.5,
// chlorophyll 40 ug/cm2, carotenoids 8, anthocyanins 1, no brown pigment, water 0.01 cm, dry matter
// 0.009 g/cm2 — the inputs for which the Wageningen RTM suite (rtm-suite.wur.nl, "Leaf Radiative Transfer
// Models") prints a reflectance of 0.13359835 at 550 nm. That printed number is the ANCHOR: the
// implementation below reads 0.13359667 for those inputs, 1.7e-6 off, so the table is that model's leaf and
// not a guess at one. (The coefficient table is not committed — it is the model authors' data; `--prospect`
// regenerates the spectra from it.) Its tau / rho is 0.905 (LEAF_TRANSMIT_DEMO), and no street tree has it.
//
// ROUND 2: THE STREET'S OWN SPECIES, MEASURED. No published reflectance-and-transmittance spectrum or
// PROSPECT inversion exists that I could find for Quercus virginiana, Sabal palmetto or Syagrus
// romanzoffiana. Each therefore takes its NEAREST DOCUMENTED RELATIVE — nearest by leaf form first (a simple
// evergreen sclerophyll, a fan, a feather), then by phylogeny — off a dataset that publishes R AND T for the
// same leaf, and its k is the median over that relative's leaves of this file's own transmitOverReflect. The
// leaves are committed at 5 nm in reference/leaf-optics/stand-ins.json with their sources (each reproduces its
// own 1 nm value to 0.18% at worst); STREET_SPECIES below is the decision and why.
//
//   oak    Quercus virginiana (sect. Virentes)  <- Q. chrysolepis, sect. Protobalanus, the nearest section to
//          Virentes among the documented evergreen oaks (HyspIRI campaign, n 5): 0.450. Corroborated by Q. ilex
//          measured in one sphere (ANGERS, n 2) at 0.432; Q. wislizeni (sect. Lobatae) reads 0.884. The median
//          of the three evergreen oaks is 0.450 too, so the rule chosen does not move the value.
//   queen  Syagrus romanzoffiana (Attaleinae)   <- Attalea rostrata, same subtribe (NGEE Panama 2022, n 2): 0.637.
//   sabal  Sabal palmetto (Coryphoideae)        <- Chamaerops humilis, a coryphoid FAN palm measured in one
//          sphere (LOPEX93, n 5): 0.288. The only other documented coryphoid, the pinnate Phoenix dactylifera
//          (HyspIRI, n 8), reads 0.100.
//
// And the round-1 leaf's place among them: the deciduous downy oak in LOPEX93's own sphere reads 0.996, the
// demonstration leaf 0.905 — the thin-leaf end. The sphere stand-ins carry PROSPECT N 1.75-2.43 by their
// datasets' own inversions, the thick end of the SENSITIVITY table below; the demonstration leaf is N 1.5.
//
// WHAT IS STILL NOT KNOWN.
//   - THE INSTRUMENT, for three of the six stand-ins. The HyspIRI and NGEE leaves are a leaf-clip reflectance
//     (bi-conical, black backing) over a sphere transmittance. On the three leaves of that campaign measured
//     both ways (Persea americana, SCRec plot 5) the clip reads 0.81, 0.99 and 0.95 of the sphere's
//     luminance reflectance, so a clip-based k reads 1-23% HIGH; Potuckova et al. 2016 (Sensors 16:1801,
//     72 tobacco leaves, 450-1800 nm) put contact probe against sphere at a median +0.7% / -1.3%. Not
//     corrected: the oak's sphere-measured Q. ilex (0.432) and clip-measured Q. chrysolepis (0.450) agree.
//   - THE NUMBER OF LEAVES. Attalea is two; a palm's leaf-to-leaf spread in these sets is up to x4 (Socratea
//     exorrhiza, young 0.887 against mature 0.158).
//   - THE HUE. Transmitted light through a leaf is more saturated than reflected light (blue transmits almost
//     nothing: the per-channel ratio is about 0.86 / 0.95 / 0.0 for the demonstration leaf), and the shader
//     carries one scalar on the authored colour. Recorded, not modelled.
//   - WHICH REFLECTANCE "rho" IS. Every ratio here divides by the hemispherical reflectance, which includes
//     the leaf's surface (specular) reflection; three draws that part with its own GGX lobe, so the authored
//     colour is closer to the body reflectance alone and tau / rho_body would be higher. Not priced here.
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const IS_MAIN = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const SELFTEST = IS_MAIN && process.argv.includes('--selftest');

/**
 * PROSPECT-D's demonstration leaf (see the header), every 5 nm from 400 to 700: [nm, R, T], each
 * five decimals. Integrating this table gives tau/rho = 0.90523 against 0.90541 off the model at 1 nm.
 */
export const DEMO_LEAF = Object.freeze({
  inputs: Object.freeze({ N: 1.5, cab: 40, car: 8, ant: 1, cbrown: 0, cw: 0.01, cm: 0.009 }),
  anchor: Object.freeze({ nm: 550, printed: 0.13359835, ours: 0.13359667, source: 'rtm-suite.wur.nl, t03 leaf models, PROSPECT-D' }),
  rows: Object.freeze([[400, 0.04311, 0.00031], [405, 0.04311, 0.0003], [410, 0.04268, 0.00038], [415, 0.04235, 0.00047],
    [420, 0.04207, 0.00056], [425, 0.04187, 0.00059], [430, 0.04168, 0.00059], [435, 0.04152, 0.00056], [440, 0.0414, 0.0006],
    [445, 0.04126, 0.00083], [450, 0.04123, 0.00132], [455, 0.04135, 0.00226], [460, 0.04157, 0.00329], [465, 0.04173, 0.0041],
    [470, 0.04189, 0.00475], [475, 0.04196, 0.00521], [480, 0.0421, 0.00576], [485, 0.04248, 0.00694], [490, 0.04347, 0.00944],
    [495, 0.0455, 0.01382], [500, 0.0493, 0.02094], [505, 0.05586, 0.03168], [510, 0.06627, 0.04679], [515, 0.08133, 0.06666],
    [520, 0.09974, 0.08923], [525, 0.11741, 0.10997], [530, 0.12943, 0.12391], [535, 0.13468, 0.13028], [540, 0.13523, 0.1315],
    [545, 0.13426, 0.13105], [550, 0.1336, 0.13098], [555, 0.13174, 0.12957], [560, 0.12713, 0.12514], [565, 0.11969, 0.11742],
    [570, 0.1097, 0.10654], [575, 0.09971, 0.09536], [580, 0.09202, 0.08663], [585, 0.08625, 0.08006], [590, 0.08214, 0.07537],
    [595, 0.07946, 0.07237], [600, 0.07735, 0.07004], [605, 0.07447, 0.06665], [610, 0.07031, 0.0614], [615, 0.06579, 0.05548],
    [620, 0.06214, 0.05059], [625, 0.0601, 0.04789], [630, 0.05921, 0.0468], [635, 0.05761, 0.04459], [640, 0.05378, 0.03884],
    [645, 0.04901, 0.03122], [650, 0.04545, 0.02512], [655, 0.04331, 0.02123], [660, 0.04057, 0.0159], [665, 0.03781, 0.00978],
    [670, 0.03635, 0.00606], [675, 0.03588, 0.00474], [680, 0.036, 0.00527], [685, 0.03864, 0.01211], [690, 0.05039, 0.0342],
    [695, 0.08047, 0.07756], [700, 0.12739, 0.13512]].map((r) => Object.freeze(r))),
});

/**
 * The model's sensitivity to the leaf, recorded from the same implementation (luminance tau/rho under an
 * equal-energy light). Not used by anything: it is what not knowing the species was worth before round 2.
 */
export const SENSITIVITY = Object.freeze([
  { leaf: 'thin (N 1.2, Cab 30, Car 6, Cw 0.008, Cm 0.004)', ratio: 1.489 },
  { leaf: 'the demonstration leaf (N 1.5, Cab 40, Car 8, Ant 1, Cw 0.010, Cm 0.009)', ratio: 0.905 },
  { leaf: 'thick evergreen (N 2.0, Cab 45, Car 10, Ant 1, Cw 0.015, Cm 0.015)', ratio: 0.449 },
  { leaf: 'thicker (N 2.5, Cab 50, Car 10, Ant 1, Cw 0.018, Cm 0.020)', ratio: 0.244 },
]);

/** The measured leaves that stand in for the district's species: { sources, sets: [{street, species, source, leaves}] }. */
export const STAND_INS = Object.freeze(JSON.parse(fs.readFileSync(new URL('../reference/leaf-optics/stand-ins.json', import.meta.url), 'utf8')));

/**
 * THE DECISION, per street species: which documented relative stands in, what else was measured, and why.
 * `standIn` names one set of STAND_INS by its species; the k is the median over that set's leaves.
 */
export const STREET_SPECIES = Object.freeze({
  oak: Object.freeze({ street: 'Quercus virginiana', placement: 'Fagaceae, Quercus subg. Quercus sect. Virentes; evergreen sclerophyll',
    standIn: 'Quercus chrysolepis', also: Object.freeze(['Quercus ilex', 'Quercus wislizeni']),
    why: 'no Virentes oak has published R and T; of the three documented evergreen oaks, Protobalanus is the nearest section to Virentes (Lobatae is sister to the rest of the New World oaks, and Q. ilex is the Old World subg. Cerris). The median of all three is the same 0.450' }),
  queen: Object.freeze({ street: 'Syagrus romanzoffiana', placement: 'Arecaceae, Arecoideae, Cocoseae, Attaleinae; pinnate',
    standIn: 'Attalea rostrata', also: Object.freeze([]),
    why: 'the one documented palm of the same subtribe, with a pinnate leaf like the queen\'s' }),
  sabal: Object.freeze({ street: 'Sabal palmetto', placement: 'Arecaceae, Coryphoideae, Sabaleae; costapalmate fan',
    standIn: 'Chamaerops humilis', also: Object.freeze(['Phoenix dactylifera']),
    why: 'the documented coryphoids are a fan palm (Chamaerops, measured in one sphere) and a pinnate one (Phoenix, a leaf clip); the sabal\'s leaf is a fan' }),
});
/** The deciduous oak measured in the same sphere as a stand-in, for the known-bad: the leaf habit is load-bearing. */
export const DECIDUOUS_OAK = 'Quercus pubescens';

// CIE 1931 2-degree colour matching functions, Wyman, Sloan & Shirley (2013) multi-lobe Gaussian fit.
const lobe = (x, mu, s1, s2) => { const t = (x - mu) / (x < mu ? s1 : s2); return Math.exp(-0.5 * t * t); };
export const ybar = (l) => 0.821 * lobe(l, 568.8, 46.9, 40.5) + 0.286 * lobe(l, 530.9, 16.3, 31.1);
/** A Planckian's relative spectral power at temperature K (nm in). */
export const planck = (K) => (l) => { const m = l * 1e-9; return 1 / (m ** 5 * (Math.exp(0.014388 / (m * K)) - 1)); };
export const EQUAL = () => 1;

/** Linear interpolation into a [nm, R, T] table; column 1 is R, 2 is T. */
export function sample(rows, nm, col) {
  if (nm < rows[0][0] || nm > rows[rows.length - 1][0]) throw new Error(`leaf-optics: ${nm} nm is outside the table`);
  let i = 0;
  while (i + 1 < rows.length - 1 && rows[i + 1][0] <= nm) i++;
  const a = rows[i], b = rows[i + 1], f = (nm - a[0]) / (b[0] - a[0]);
  return a[col] + (b[col] - a[col]) * f;
}

/** The luminance-weighted ratio T/R over 400-700 nm at 1 nm, under `illum`. Throws on anything non-finite. */
export function transmitOverReflect(rows, illum = EQUAL) {
  let r = 0, t = 0;
  for (let l = 400; l <= 700; l++) {
    const w = illum(l) * ybar(l);
    r += sample(rows, l, 1) * w;
    t += sample(rows, l, 2) * w;
  }
  const k = t / r;
  if (!Number.isFinite(k) || !(r > 0)) throw new Error(`leaf-optics: non-finite ratio (${t} / ${r})`);
  return k;
}

/** The median of a list (the mean of the middle two for an even count). Throws on an empty or non-finite one. */
export function median(v) {
  if (!v.length || !v.every(Number.isFinite)) throw new Error(`leaf-optics: no median of [${v.join(', ')}]`);
  const a = [...v].sort((x, y) => x - y), n = a.length;
  return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
}
/** One stand-in set of STAND_INS, by its species name. Throws if it is not there. */
export function standIn(species, ins = STAND_INS) {
  const s = ins.sets.find((x) => x.species === species);
  if (!s || !s.leaves || !s.leaves.length) throw new Error(`leaf-optics: no stand-in leaves for ${species}`);
  return s;
}
/** Every leaf's k of one set, off its committed 5 nm table, equal-energy. */
export const leafKs = (set) => set.leaves.map((l) => transmitOverReflect(l.rows, EQUAL));
/** The k per street species: the median over each one's chosen stand-in's leaves. */
export function speciesK(decision = STREET_SPECIES, ins = STAND_INS) {
  return Object.fromEntries(Object.entries(decision).map(([sp, d]) => [sp, median(leafKs(standIn(d.standIn, ins)))]));
}

// ------------------------------------------------------------------------------------------- PROSPECT-D
/** PROSPECT-D's coefficient table (dataSpec_PDB: nm nr kab kcar kant kbrown kw km), read as data. */
export function readProspectTable(file) {
  const T = {};
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const v = line.trim().split(/\s+/).map(Number);
    T[v[0]] = { nr: v[1], kab: v[2], kcar: v[3], kant: v[4], kbrown: v[5], kw: v[6], km: v[7] };
  }
  return T;
}
const E1 = (x) => {
  if (x < 1) { let sum = 0, term = 1; for (let k = 1; k < 60; k++) { term *= -x / k; sum += -term / k; } return -0.5772156649015329 - Math.log(x) + sum; }
  let b = x + 1, c = 1e300, d = 1 / b, h = d;
  for (let n = 1; n < 200; n++) { const an = -n * n; b += 2; d = 1 / (an * d + b); c = b + an / c; const del = c * d; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
  return h * Math.exp(-x);
};
const tav = (alpha, nr) => {
  const n2 = nr * nr, np = n2 + 1, nm = n2 - 1, a = ((nr + 1) * (nr + 1)) / 2, k = -((n2 - 1) * (n2 - 1)) / 4;
  const sa = Math.sin((alpha * Math.PI) / 180);
  const b1 = alpha !== 90 ? Math.sqrt((sa * sa - np / 2) * (sa * sa - np / 2) + k) : 0;
  const b = b1 - (sa * sa - np / 2);
  const ts = (k ** 2 / (6 * b ** 3) + k / b - b / 2) - (k ** 2 / (6 * a ** 3) + k / a - a / 2);
  const tp = (-2 * n2 * (b - a)) / np ** 2 + (-2 * n2 * np * Math.log(b / a)) / nm ** 2 + (n2 * (1 / b - 1 / a)) / 2
    + (16 * n2 ** 2 * (n2 ** 2 + 1) * Math.log((2 * np * b - nm ** 2) / (2 * np * a - nm ** 2))) / (np ** 3 * nm ** 2)
    + (16 * n2 ** 3 * (1 / (2 * np * b - nm ** 2) - 1 / (2 * np * a - nm ** 2))) / np ** 3;
  return (ts + tp) / (2 * sa ** 2);
};
/** PROSPECT-D at one wavelength, written from the published plate model: { R, T }. */
export function prospectD(T, { N, cab, car, ant, cbrown, cw, cm }, wl) {
  const c = T[wl];
  if (!c) throw new Error(`leaf-optics: ${wl} nm is not in the PROSPECT-D table`);
  const kall = (cab * c.kab + car * c.kcar + ant * c.kant + cbrown * c.kbrown + cw * c.kw + cm * c.km) / N;
  const tau = kall > 0 ? (1 - kall) * Math.exp(-kall) + kall * kall * E1(kall) : 1;
  const nr = c.nr, talf = tav(40, nr), ralf = 1 - talf, t12 = tav(90, nr), r12 = 1 - t12, t21 = t12 / (nr * nr), r21 = 1 - t21;
  let den = 1 - r21 * r21 * tau * tau;
  const Ta = (talf * tau * t21) / den, Ra = ralf + r21 * tau * Ta, t = (t12 * tau * t21) / den, r = r12 + r21 * tau * t;
  const D = Math.sqrt((1 + r + t) * (1 + r - t) * (1 - r + t) * (1 - r - t));
  const a = (1 + r * r - t * t + D) / (2 * r), b = (1 - r * r + t * t + D) / (2 * t);
  const bNm1 = b ** (N - 1), bN2 = bNm1 * bNm1;
  den = a * a * bN2 - 1;
  let Rsub = (a * (bN2 - 1)) / den, Tsub = (bNm1 * (a * a - 1)) / den;
  if (r + t >= 1) { Tsub = t / (t + (1 - t) * (N - 1)); Rsub = 1 - Tsub; }
  den = 1 - Rsub * r;
  return { R: Ra + (Ta * Rsub * t) / den, T: (Ta * Tsub) / den };
}

if (SELFTEST) {
  const { LEAF_TRANSMIT, LEAF_TRANSMIT_DEMO, LEAF_SPECIES } = await import('../src/streetfurniture.js');
  const checks = [];
  const check = (name, ok, detail = '') => {
    checks.push({ name, ok: !!ok });
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '  ' + detail : ''}`);
  };
  const rows = DEMO_LEAF.rows;
  console.log('LEAF OPTICS SELFTEST — tau / rho of a leaf, re-derived off the committed spectra');
  // ---- round 1: the model's demonstration leaf
  check('the table is the model\'s demonstration leaf: R at 550 nm is the anchor the RTM suite prints, to 5 decimals',
    Math.abs(sample(rows, 550, 1) - DEMO_LEAF.anchor.printed) < 5e-6,
    `${sample(rows, 550, 1)} against ${DEMO_LEAF.anchor.printed} printed`);
  const conserve = rows.filter(([, R, T]) => !(R > 0 && T >= 0 && R + T < 1));
  check('every row conserves energy: 0 < R, 0 <= T, R + T < 1', rows.length === 61 && conserve.length === 0,
    `${rows.length} rows, ${conserve.length} violations`);
  const kE = transmitOverReflect(rows, EQUAL), k30 = transmitOverReflect(rows, planck(3000)), k55 = transmitOverReflect(rows, planck(5500));
  check('tau / rho, luminance-weighted, is the same number under every light the district has, to 1%',
    Math.abs(k30 / kE - 1) < 0.01 && Math.abs(k55 / kE - 1) < 0.01,
    `equal-energy ${kE.toFixed(4)}, 3000 K ${k30.toFixed(4)}, 5500 K ${k55.toFixed(4)}`);
  check('and src/streetfurniture.js keeps that number as round 1\'s: LEAF_TRANSMIT_DEMO is the equal-energy ratio to 3 decimals',
    Number.isFinite(LEAF_TRANSMIT_DEMO) && Math.abs(LEAF_TRANSMIT_DEMO - kE) < 5e-4, `LEAF_TRANSMIT_DEMO ${LEAF_TRANSMIT_DEMO} against ${kE.toFixed(5)}`);
  // KNOWN-BADS: the derivation must fail when it is fed the wrong thing.
  const swapped = rows.map(([l, R, T]) => [l, T, R]);
  check('KNOWN-BAD: R and T swapped reads the reciprocal, so the order of the columns is load-bearing',
    Math.abs(transmitOverReflect(swapped) * kE - 1) < 1e-9 && Math.abs(transmitOverReflect(swapped) - kE) > 0.05,
    `${transmitOverReflect(swapped).toFixed(4)} = 1 / ${kE.toFixed(4)}`);
  const flatBlue = rows.map(([l, R, T]) => [l, R, l < 500 ? R : T]);
  check('the weighting is luminance: a leaf that transmitted blue as well as it reflects it would move the ratio under 5%',
    Math.abs(transmitOverReflect(flatBlue) / kE - 1) < 0.05, `${transmitOverReflect(flatBlue).toFixed(4)} against ${kE.toFixed(4)}`);
  let threw = false;
  try { transmitOverReflect(rows.map(([l]) => [l, 0, 0])); } catch { threw = true; }
  check('KNOWN-BAD: an all-zero table throws rather than reading 0 or NaN', threw);

  // ---- round 2: the street's species, off the committed measured leaves
  const want = speciesK();
  const sets = STAND_INS.sets;
  const bad5 = [], badRows = [];
  for (const s of sets) for (const l of s.leaves) {
    const k5 = transmitOverReflect(l.rows, EQUAL);
    if (!(Math.abs(k5 / l.k1nm - 1) < 0.005)) bad5.push(`${s.species} ${l.id} ${k5.toFixed(4)}/${l.k1nm}`);
    if (!(l.rows.length === 61 && l.rows.every(([nm, R, T], i) => nm === 400 + 5 * i && R > 0 && T >= 0 && R + T < 1))) badRows.push(`${s.species} ${l.id}`);
  }
  const nLeaves = sets.reduce((a, s) => a + s.leaves.length, 0);
  check('the stand-in leaves are what they say: each 5 nm table reproduces its own 1 nm value, off the full published spectrum, to 0.5%',
    nLeaves >= 30 && bad5.length === 0, `${nLeaves} leaves in ${sets.length} sets; ${bad5.length ? bad5.join(' | ') : 'none off'}`);
  check('and every one of their rows is 400-700 nm at 5 nm and conserves energy', nLeaves >= 30 && badRows.length === 0,
    badRows.length ? badRows.join(' | ') : `${nLeaves} x 61 rows`);
  check('each street species names a stand-in that is in the table, with its relation and reason recorded',
    LEAF_SPECIES.every((sp) => STREET_SPECIES[sp] && STREET_SPECIES[sp].why && sets.some((s) => s.species === STREET_SPECIES[sp].standIn && s.street === sp)),
    LEAF_SPECIES.map((sp) => `${sp} <- ${STREET_SPECIES[sp]?.standIn}`).join(', '));
  for (const sp of LEAF_SPECIES) {
    const d = STREET_SPECIES[sp], set = standIn(d.standIn), ks = leafKs(set);
    check(`src/streetfurniture.js ships the derived ${sp}: LEAF_TRANSMIT.${sp} is the median of ${d.standIn}'s ${set.leaves.length} leaves to 3 decimals`,
      Number.isFinite(LEAF_TRANSMIT?.[sp]) && Math.abs(LEAF_TRANSMIT[sp] - want[sp]) < 5e-4,
      `${LEAF_TRANSMIT?.[sp]} against ${want[sp].toFixed(5)} (${set.source}: ${ks.map((k) => k.toFixed(3)).join(' ')})`);
  }
  check('every species\' k is below the demonstration leaf\'s: three thick evergreens, against the model\'s N 1.5 leaf',
    LEAF_SPECIES.every((sp) => want[sp] < LEAF_TRANSMIT_DEMO), LEAF_SPECIES.map((sp) => `${sp} ${want[sp].toFixed(3)}`).join(', ') + ` < ${LEAF_TRANSMIT_DEMO}`);
  const oaks = [STREET_SPECIES.oak.standIn, ...STREET_SPECIES.oak.also].map((s) => median(leafKs(standIn(s))));
  check('the oak\'s value does not rest on the rule: the nearest relative and the median of the three documented evergreen oaks agree to 1%',
    oaks.length === 3 && Math.abs(median(oaks) / want.oak - 1) < 0.01, `nearest ${want.oak.toFixed(4)}, median of ${oaks.map((k) => k.toFixed(3)).join(' / ')} = ${median(oaks).toFixed(4)}`);
  const decid = median(leafKs(standIn(DECIDUOUS_OAK)));
  check('KNOWN-BAD: the deciduous downy oak, in the same sphere as a stand-in, reads over twice the evergreen oak — the leaf habit is load-bearing',
    decid > 2 * want.oak && Math.abs(speciesK({ ...STREET_SPECIES, oak: { ...STREET_SPECIES.oak, standIn: DECIDUOUS_OAK } }).oak - LEAF_TRANSMIT.oak) > 0.1,
    `${DECIDUOUS_OAK} ${decid.toFixed(3)} against ${want.oak.toFixed(3)}`);
  const sphereN = sets.filter((s) => s.street && s.leaves.some((l) => Number.isFinite(l.N))).flatMap((s) => s.leaves.map((l) => l.N));
  check('the sphere-measured stand-ins carry their datasets\' own PROSPECT N at the thick end of the SENSITIVITY table (N >= 1.7), and the demonstration leaf (N 1.5) does not',
    sphereN.length >= 5 && Math.min(...sphereN) >= 1.7 && DEMO_LEAF.inputs.N < 1.7, `N ${Math.min(...sphereN).toFixed(2)}-${Math.max(...sphereN).toFixed(2)} over ${sphereN.length} leaves`);
  let threwMed = false;
  try { median([]); } catch { threwMed = true; }
  check('KNOWN-BAD: a stand-in with no leaves throws rather than reading a k', threwMed && (() => { try { standIn('Quercus nonexistens'); return false; } catch { return true; } })());
  const s = SENSITIVITY.map((x) => x.ratio);
  check('the recorded sensitivity brackets every shipped value and spans the thick and thin leaves (x6)',
    [LEAF_TRANSMIT_DEMO, ...LEAF_SPECIES.map((sp) => LEAF_TRANSMIT[sp])].every((k) => Math.min(...s) < k && Math.max(...s) > k) && Math.max(...s) / Math.min(...s) > 5,
    SENSITIVITY.map((x) => `${x.ratio}`).join(' / '));
  const failed = checks.filter((c) => !c.ok);
  console.log(`\nLEAF OPTICS SELFTEST: ${failed.length ? 'FAIL' : 'PASS'} — ${checks.length} checks, ${failed.length} failed`);
  process.exit(failed.length ? 1 : 0);
}

if (IS_MAIN && !SELFTEST) {
  const i = process.argv.indexOf('--prospect');
  const file = i >= 0 ? process.argv[i + 1] : null;
  if (!file) {
    console.log('usage: node tools/leaf-optics.mjs --selftest | --prospect <prospect_d_spectra.txt>');
    process.exit(2);
  }
  const T = readProspectTable(file);
  const anchor = prospectD(T, DEMO_LEAF.inputs, 550).R;
  let worst = 0;
  for (const [l, R, Tt] of DEMO_LEAF.rows) {
    const o = prospectD(T, DEMO_LEAF.inputs, l);
    worst = Math.max(worst, Math.abs(o.R - R), Math.abs(o.T - Tt));
  }
  console.log(`PROSPECT-D off ${file}: R(550) ${anchor.toFixed(8)} against ${DEMO_LEAF.anchor.printed} printed; `
    + `the committed table reproduces to ${worst.toExponential(2)} (rounding is 5e-6)`);
  // The model forward on each sphere stand-in's own published N and extracted pigments (anthocyanins were
  // not measured in either set and are run at 0; no brown pigment), against what the leaf measured.
  console.log('the model on each sphere-measured leaf\'s own parameters (N inverted by its dataset, pigments extracted):');
  for (const s of STAND_INS.sets) for (const l of s.leaves) {
    if (!Number.isFinite(l.N)) continue;
    const inputs = { N: l.N, cab: l.cab, car: l.car, ant: l.ant ?? 0, cbrown: 0, cw: l.cw, cm: l.cm };
    const tab = [];
    for (let nm = 400; nm <= 700; nm += 5) { const o = prospectD(T, inputs, nm); tab.push([nm, o.R, o.T]); }
    const kModel = transmitOverReflect(tab, EQUAL), kMeas = transmitOverReflect(l.rows, EQUAL);
    console.log(`  ${s.species.padEnd(20)} ${l.id.padEnd(14)} N ${l.N.toFixed(2)} Cab ${l.cab.toFixed(1)}  model ${kModel.toFixed(3)}  measured ${kMeas.toFixed(3)}  (x${(kModel / kMeas).toFixed(2)})`);
  }
  process.exit(worst < 1e-5 && Math.abs(anchor - DEMO_LEAF.anchor.printed) < 1e-5 ? 0 : 1);
}
