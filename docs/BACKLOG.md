# Open work

**This file exists because the session task list was lost with its container.** It held 92
items; the container was reclaimed between 2026-10-01 and 2026-10-05 and took `node_modules`
and the whole backlog with it. CLAUDE.md's own rule — anything worth keeping is committed —
had not been applied to the backlog itself. The SUBJECT lines below are recovered verbatim
from the last listing; the DESCRIPTIONS are recovered in full only where this session still
held them, and the rest are marked `detail lost`. Do not treat a short entry as a small
problem.

Keep this file current in the same commit as the work. A tracker that lives only in a
session is a tracker one timeout from gone.

---

## The cars — the live line, and the owner's standing ask

The owner asked for the cars to be iterated with reviewers "until they conclude that the cars
are *markedly improved*". **ANSWERED: the question was re-put on the paint0/paint1 pair and the
blind critic said yes at both hours.** Two earlier blind reviewers had seen the #56 pair and
neither would use the phrase, both for the same reason: what separated those arms was a basic
feature present or absent on a subset of cars, not a refinement of how the street reads. That
regression was fixed (f95694d), the tone range and the plate tint landed together, and the
re-put question came back affirmative.

The list below is what those reviewers ranked ABOVE body-shell variety, independently, and it
is still the live queue — an affirmative answer on one pair is not a finished car. Item 2 is
closed and item 7's tone half is closed:

1. **No interior behind any glass.** Panes have the same internal structure as the door skin
   (1.89/1.40 against the door's 1.77/1.40); the building glazing in the same frame reads
   4.76/8.38, six to eight times more. No seats, no headrests, no A-pillar, no falloff.
   *SHIPPED, and preferred blind in six pairs of six — see "Cars item 1" below: a ray-cast cabin
   puts the near windscreen's modulation inside the photographed band at noon AND night. The
   reviewer's "crude" list went into a v2 of the seats, which is out to its own blind review.*
2. **No number plates** — *partly done*, see below. Still capped by instanceColor.
   *The cap went with the paint-slot tint (#1). The rest SHIPPED 2026-10-15, pending its blind
   review:* the plate was the wrong shape as well as blank — 0.46-0.49 m by 0.13 m off the built
   buffers, aspect 3.7, a European plate — and it is a US plate now, 12 x 6 in, flat, rear only as
   Florida's are, on every fleet shell and the player's car. Its face is procedural on the plate slot
   (a top line, six characters either side of an orange emblem, a county line; a 3 x 5 font, per car
   by instance), four filtered samples a pixel, so a plate 16 m away integrates to the same face as
   one 6 m away (0.779 of the blank against 0.761) and no pixel there reaches a stroke's darkness
   (0.52 against 0.066 near); one sharp sample a pixel reads 0.346 and 0.050. `tools/car-detail`.
   *Blind review: the face in six pairs of six* (`docs/shots/blind-key-plate-plate0-plate-plate1.json`),
   found by the reviewer from a difference map before looking for it, confidence 4 on all three
   corridor pairs: "A reads as a real plate ... B is a featureless grey-white tag"; character rows
   33-41% darker than the blank in linear light, the emblem rgb 151,80,29, "it does not look pasted
   on" — darkening concentrated in the middle rows on every plate, and the deepest pixel 82-93% darker
   on a 22 px plate against 34-73% on the far ones, "what a filtered texture does as it shrinks".
   Untested by the frames, and said so: shimmer in motion, whether registrations differ, orientation.
3. **Tail lights are dark painted rectangles**, 1.11x the darkest paint on the same car.
   *SHIPPED 2026-10-15 with the headlamps, preferred blind in six pairs of six* — and the headlamps were the
   worse half. The cabin's blind reviewer measured a parked car's unlit headlamps as "flat white
   fields", 0.80 linear, 2.6x its sunlit bonnet: the colour, 0xf7fafe (0.953), was chosen while
   instanceColor multiplied every slot, to sit at "the body's own reflectance", and the paint-slot
   tint (#1) turned it into an absolute white panel on every car. #1's own entry warns about exactly
   that interaction; it arrived from the other side and nothing said so.

   A census of photographed lamps set the target (`reference/sarasota/lamp-census.json`, 13 rows and
   8 refusals, two rows re-run here to four places): unlit headlamps on white cars read 0.14-0.17 of
   the forward-facing paint beside them in sun and 0.21-0.53 in shade (silver 0.43, red 0.61, dark
   grey 0.98, no black car measurable), with internal structure p90/p50 1.7-5.0 (median 2.7) and
   10-30% of the lens over twice its median; tails on white cars 0.08-0.11, nearly uniform, a clear
   reverse insert the brightest part. And the census's reading of WHY a lamp stays bright in shade —
   its brightness is what it reflects, not the light on it — turned out to be the thing the first
   build of the face got wrong.

   The face is procedural on slots 4 and 5 in the fleet's frame (CAR_FRAME_Y lifts the player's car
   into it): a dark cool housing, two reflector bowls with dark projector cores and a light-guide strip,
   and on the tail a dark red lens with soft LED bars and a clear reverse insert whose EMISSION is
   masked, because a reverse lamp is not lit while a car drives forward. The first build drew the
   bright parts as diffuse albedo and the self-shaded front went black — the white paint beside it gets
   its brightness from a specular F0 of 0.5, and a diffuse reflector in shade gets nothing — so they
   are polished metal now, metalness 1 and roughness 0.16 set after three's own finish chunks.
   `tools/car-detail`, white car, this page's light:

                          flat lamp     face       census, white cars
       headlamp / paint     1.510       0.150      0.14-0.53
       p90/p50              3.13        4.04       1.7-5.0
       over twice median    30.0%       28.6%      10-30%
       tail / paint         0.174       0.096      0.08-0.11
       lit at night        0.949        0.949      the face does not put the lamp out
       reverse insert dark   0.0%       16.8%      of the lit tail under 0.3x its median

   *Blind review: the face in six pairs of six* (`docs/shots/blind-key-lamp-lamp0-lamp-lamp1.json`),
   confidence 4, 4, 5 on the corridor and 3, 3, 3 on fivepoints, where the lamps are 10-15 px. The
   reviewer named the term from a difference map — 5,100 px, 0.35% of corridor-noon — and the deciding
   measurement was one this round had not taken: **lamp over the same car's paint ACROSS THE HOURS.**
   The flat lamp climbs as the scene darkens, 2.56 / 3.74 / 17.71 on the nearest corridor car and
   5.0-8.7 / 10.9-16.6 / 12-33 on the fivepoints row, "so the lamp carries its own light"; the face
   holds at 0.44 / 0.29 / 1.17 and 1.35-2.16 / 1.96-2.59 / 1.94-2.12 while the scene's light falls
   about 7.6x, "which is how a lens lit by the scene behaves". So the flat build gave every
   front-facing parked car headlamps that read as switched on at dusk and night and lit nothing on
   the road — and the "glow" that made its bumper 3.5x brighter is the night bright pass taking a
   lamp-lit white face as a light source, which is #118's mechanism on a second subject. The lit
   lamps of the moving car are unchanged between arms (0.483 / 0.496 at dusk, 0.548 / 0.539 at night)
   and the road in front of the parked cars matches to four digits at every hour.

   **Its weaknesses, recorded rather than fixed:** the lens is a matte panel with no sheen beside paint
   carrying a sun glint (a clear polycarbonate cover is the missing term); the two dark bowls read
   "slightly like cartoon eyes" at 1x on the nearest car; on distant cars the bowls are drawn at a
   1-2 px pitch, a 12-level step inside the lamp against 0.4 on the paint beside it — "fine in a still
   but could shimmer in motion", and a still cannot test it. The reverse insert reflects the sky, so at
   dusk it is orange at 18-22x the paint and "at a glance could pass for a lit amber lamp".

   **Wrong in BOTH arms, filed below as #119 and #120:** upright glow BARS in front of the moving
   cars' lit lamps at dusk and night (a 165-180 luma plateau 20 px tall and 5 px wide before the red
   car's nose, a 10 x 21 px red bar with a hard top edge behind its tail), and amber blocks on parked
   cars' front corners at dusk and night only, 8.1-8.6x their surroundings, that read as lit
   parking lamps. Also a spot at the nearest corridor car's outer-lower headlamp corner at night
   only, 18.5-19.7x the paint, "the only lit thing on an otherwise unlit car", unexplained.
4. **Octagonal wheels** at 56 px diameter, and inconsistent between cars — one has a rim ring,
   another is a featureless black lump with no arch cut.
   *PRICED, not spent (2026-10-14).* The traffic wheel is `seg = 8` by design, 8*seg = 64
   triangles a wheel, chosen when the frame had 359 triangles of headroom and the hero framing saw
   wheels 38 px tall and end-on. #114's blind reviewer saw them again, side-on at fivepoints
   (1060-1105, 600-640). seg 12 is +32 a wheel, +128 a car, and both car pools bill at x2.00
   (CLAUDE.md, shadow-bill): **+15,360 in the budget gate's units** across 30 traffic and 30
   parked cars, seg 10 half that. The gate is over its warn and #64 — whether the warn is a
   capability bound or a frozen growth detector — decides whether that is affordable, so this
   waits on #64 rather than spending into it.
5. **No hard sun shadow from any car, at either hour.** Only an ambient blob.
6. **One tint for the whole street**: glass (B-R)/L of 0.527 / 0.629 / 0.404 across three cars.
7. **The fleet is too uniform**: six wheel centres within 1.1 px of one ride height, all
   parallel to the kerb, all wheels dead ahead.
   *Half stale, half priced (2026-10-15).* "All parallel to the kerb" predates the slot yaw: every
   parked slot already turns by `((h >>> 7) % 100 / 100 - 0.5) * 0.06`, +/-1.7 degrees off its kerb,
   from the slot's own hash. Ride height and steered wheels cannot vary per car: the four wheels are
   IN the instanced shell geometry, so lifting a car floats its tyres and no instance can turn its
   own front wheels — both want wheels as their own instanced mesh, which is a draw-call price
   against a frame at 169-186 of a 200 warn. A lateral spread of +/-12 cm off the kerb is free in
   triangles and was not taken: it re-seeds every parked position that boot-check's arms stage
   around, for a variation two pixels wide at the corridor camera's 8 m.

### Cars item 1 SHIPPED — a cabin behind the glass, and the far window is the street, not a surface
The reviewers ranked it first: "no interior behind any glass ... no seats, no headrests, no falloff".
And the number that says what is missing was already in the repo: a real windscreen's MODULATION
(p95/p50 inside the pane) is 1.56-2.25 off the reference photographs, the shipped one 1.20-1.28, and
#92's environment gain could not move it because a gain multiplies the whole pane.

**The cabin is a ray cast in the car material, not geometry.** Each glazing fragment carries a ray
from the eye, in the car's own frame (the camera carried back through the instance and mesh
transforms, per vertex), into a box set inside the glazing's own vertices; it exits through the
headliner, a door card, the dash top, the floor, or past the seat-back planes — rounded shoulders and
elliptical headrests, because hard rectangles read as blocks at 8 m — and the glazing's diffuse
albedo becomes what it hit, tinted by the glass. If it exits through the far window above the
beltline it sees the street: the environment's radiance along the view ray, times a transmission.
No triangle, no draw call, no texture; `uCabinGain` 0 is the old car bit for bit.

**The first version made the far window an ALBEDO, and the district said no.** Lit by the light
falling on the near pane, a sun-facing windscreen at noon and a lamp-facing one at night drove the far
window from the wrong light — night modulation 6.6 at the value that read best at noon — because the
light on the near pane has nothing to do with how bright the street behind the car is. As radiance
along the ray it is the street's, at every hour. Swept on car-pane's own near-windscreen box (8.6 m,
the reviewers' box), one page load, the negative-control body-panel box unmoved throughout:

                         noon med/paint  modulation    night med/paint  modulation
    cabin off                 0.263        1.257            0.044         1.374
    transmission 0.15         0.270        2.026            0.080         1.826     <- shipped
    transmission 0.30         0.270        2.952            0.061         3.652
    transmission 0.60         0.270        4.573            0.061         8.296
    real windscreens          0.137-0.333  1.56-2.25        (glass-census, photographs, noon)

0.15 is the one value inside the band at BOTH hours, and the median does not move at noon — the
structure is added without lifting the level the census already matched. At night the near
windscreen goes from 0.044 to 0.080 of its paint, which is #54's hole, smaller. The rear screen at
14.7 m goes 1.10 -> 1.32 at noon (still under the band) and 1.17 -> 1.71 at night.

**A preview page could not set the level, and saying so is part of the method.** `tools/car-cabin.html`
renders one car from three sides at street height against a PMREM gradient sky; with a light car
(glass/paint goes as 1/tone, and the census band is a light-car band) and the sky calibrated so the
cabin-off windscreen sat inside the photographed band, its glass still carried a modulation of
1.5-2.1 from the reflection alone, where the district's carries 1.20-1.28. So the preview is for
SHAPE — where the headrests land, whether the far window is there — and the level came from the
district. The first preview also had a sky brighter than the car (glass 0.6, a mirror) and a dark
car, and read the cabin as making the windscreen 4.5x brighter; a probe mode lighting one cabin
surface at a time is what showed the far window was most of the pane.

**The gate is that page**: `tools/car-cabin.mjs`, 2.8 s, 13 checks — the cabin reaches 90-98% of the
glazing in every view and moves no other pixel by more than 2 levels (13 one-level slivers on the side
view's roofline, edge-on glass the antialiased scene catches and the single-sample mask misses); the
interior alone and the far window alone each change the windscreen (2,196 of 3,283 pixels see through
the car); the PLAYER's body material, whose slot-10 texels are mirror glass, gets no cabin; and a row
with the car, the camera and the sun moved by one rigid transform matches its untransformed twin to 1
level on all 3,283 glass pixels, with the cabin-off half as the control. That last one is the only
check that can tell a cabin computed in the car's frame from one computed in world space, because
every car this page draws at the origin looks right either way and no car in the district is there.
Six mutation rows on the sweep's offline list, swept: **six of six caught**, and `cabin-eye-world` —
the eye left in world space — by `car-cabin` alone, which is that rigid-transform row earning its place.

**The blind review: six pairs of six, and the two things it found wrong are fixed.** One reviewer,
corridor and fivepoints at noon, dusk and night, the arms scrambled per pair (`docs/shots/
blind-key-cabr-cab0-cabr-cab1.json`). It preferred the cabin in all six — confidence 4 at corridor
noon and dusk, 2 elsewhere, where the cars are under 180 px wide — and recovered the assignment from
the data: the interior arm's signature is the same in every pair. Its numbers on the near-left
windscreen [250,625,350,680]: p95/p50 **2.00 against 1.20 at noon with the median unchanged**
(0.0850 against 0.0846), 1.73 against 1.35 at dusk, 2.07 against 1.19 at night; the same car's hood
byte-identical. Over 31 car-pane boxes the cabin arm is brighter in all 31, by 2-94%, and "between
18% and 81% of each pane is untouched, and the heat maps show those untouched areas are the headrest
and seat silhouettes". Its "still crude" list:

- *"flat, unshaded, hard-edged cut-outs: perfect discs for headrests"* and *"three equal-size
  headrests sit in one row across the near-left windscreen"*. v2 (`e6fc3f3`): each seat row is
  COVERAGE with an 18 mm soft outline, lit from above, and the rear headrests are smaller, lower
  and further inboard than the front ones; rows blend far to near so a soft edge shows what is
  behind it. Out to a v1-against-v2 blind pair.
- **"The stopped junction car's side windows are black voids" [500,559,522,566], sRGB (12,16,23),
  1/18 of a parked car's side glass in the same noon frame — in BOTH arms.** That car is the
  player's. Its panes are a separate mesh on `carGlassMaterial`, which still shipped as roughness
  0.045, METALNESS 0.88 — the "1% reflector" slot 10's comment records fixing for the fleet in
  round 9 — and the cabin went into the fleet's material and not this one. Fixed in `e6fc3f3`: the
  fleet's glass and the same cabin, read through `PLAYER_CABIN_Y = -CAR.ground` into the fleet's
  frame. The recurring shape, twice in one material: a fix applied to one member of a family and
  not its sibling.

**v2's seats against v1's, blind: v2 in six of six, at a margin a viewer barely sees.** The pair
was captured from a worktree carrying a temporary seat-version uniform that never entered history
(`docs/shots/blind-key-seat-seatV1-seat-seatV2.json`), AFTER #117's shadow fix, because the first
capture's ground shimmered 0.75-12% between arms from the player's car coasting behind the camera.
The reviewer recovered the assignment within each framing from the data — and assumed one build
carried the same letters in both framings, which the per-pair scramble does not do; mapped back
through the key, all six of their calls are v2. Corridor noon and dusk, the near car's windscreen,
at confidence 2: in v2 the middle shape is "smaller (19 px) and lower (top y631) than its
neighbours, so it reads as a rear headrest between the front two", where v1 "reads as three equal
heads in a row". The other four were forced at confidence 1. One cue went the other way: from
BEHIND, v2's nearer rear headrests are 14 px against the farther front ones' 16, which the reviewer
read as against perspective — true of the image and true of many real cars, whose rear headrests
are smaller.

**What both arms still get wrong, and it is the next round:** "The cabin silhouettes are perfect
circles on a flat slab ... parked cars look occupied by bald heads", the left one widening row by row
"3, 13, 17, 20, 23, 24, 26, 28 px: a circular arc. A real headrest is a wide, flat-topped cushion on
posts"; "no wheel, dashboard or pillar inside"; the windscreen reflection "reads 110-114 across
x255-390 at noon, with no sky or canopy in it", and at night "near-black, with no streetlight
reflections" — the sky-only environment, which is #36 and #54.

**v3 (`uCabinDetail` 1), against those findings, preferred blind on the one car that resolves it.** The headrests are
squircles — flat on top, square-shouldered, shallower — raised off their seat backs on posts (a 4 cm
gap at the front, 3.3 cm at the rear, the cue a head does not have); a steering wheel's rim and hub at
the driver's seat (+x: the car frame is +z forward and y up, so +x is the left, Florida's driver's
side), on a column pointing up and back so the dash plane already hides its lower half; and the
mirror's dark back, 25 x 7 cm, hung behind the screen's top. The four occluders are blended far to
near in one ordered pass, and at detail 0 the new two are never entered and the rows go in v2's order
with v2's arithmetic, so 0 is v2 exactly. Their edges are antialiased over a pixel at the hit's own
distance: one derivative at the glass, outside the branch, grown by (eye-to-glass + depth) / eye-to-
glass. On `car-cabin`'s new detail row (front three-quarter from the driver's side), v3 changes 379 of
3,283 windscreen pixels (11.5%) and nothing off the glass.

*Blind review, v2 against v3* (`docs/shots/blind-key-cdet-cdet0-cdet-cdet1.json`): the reviewer named
the variant correctly in all six pairs — "W" (a wheel ring with a hub on the driver's side, flat-topped
headrests, a bar centred under the screen's top "whose position and size fit an interior mirror")
against "N" ("dark hemispherical domes") — and preferred v3 in all three corridor pairs, confidence 3, 2
and 2: "A reads as an empty cabin ... B shows three dark round domes that read as heads". Fivepoints
went to confidence 1 three times, which is the honest answer at 16-99 px a car: "not separable at 1:1".
**So the win is real and small, and it rests on essentially one car** — the corridor's near-left
parked car, whose windscreen changed by over 4 levels on 837 pixels at noon and 661 at night.

**Its caveats are the next round, and the first is measured:** the wheel and the mirror read LIGHTER
than the cabin behind them, where real ones are dark — the ring 1.35x the area inside it at noon and
2.08x at night, the bar 1.42x and 2.42x — so they read as pale objects in front of a dark interior.
The mirror's tones are the reverse of a real one's, light from the front and dark from behind (from
the front a camera sees the housing; from behind, the glass). And from behind, v3 makes a car STOPPED
IN TRAFFIC read as empty where v2's dome "happens to read as a driver": the moving fleet has nobody
driving it, which no round has asked about.

**Both arms, from the same review:** a pedestrian behind the near-left car is drawn over its windscreen
"with none of the glass's reflection" and "a dark halo onto the glass" — 12-38 where the glass reads
about 110-154 — which is what an occlusion pass does at the depth step between a transparent pane and
what is behind it; a "brown smudge" round a white car's wheel arches (1060-1125, 585-625); the side
glass a flat pale panel at 2.91x the door below it; and the octagonal tyres, cars item 4.

**And the gate now compares the player's cabin with the coupe's**, whose greenhouse it shares to
4 mm, on the pixels that are glass in both: the change the cabin makes correlates at 0.980 (0.920 at
dusk), at x0.975 the strength, and with the cabin off the player's pane reads x0.894 of the coupe's.
"Most of the glazing changes" could not see a wrong lift — with `PLAYER_CABIN_Y` at 0, 77.7% of the
player's glazing still changes with its seats 0.717 m out of place — and the correlation reads 0.273.
Five more rows, five caught, all by `car-cabin`: the player's cabin off, its frame, its transmission
unwired (correlation −0.476), its glass back to the metal (x0.475), and the fleet's transmission row
repointed, because the player's material binds the uniform with the same line and the selftest's
"finds its target exactly once" said so.

**Both-arms findings from the same review, filed rather than taken here**: a parked car's
headlamps are flat white fields, 2.6x its sunlit hood at noon with no lens or reflector structure;
the number plates are blank fields; and noon canopy shade carries soft ~0.5 m squares that change
between two captures half a second apart, which is #117.

**v3.1: the three caveats as two exact switches, each blind-reviewed, and neither earns its default.**
Both off one page load (`tools/ground-albedo.mjs`'s `cfix0` / `cfix1` / `cdrv1`), six pairs each.

- *`uCabinFix`* — the wheel and the mirror's back on the DASH's albedo, the mirror's face from behind
  (`docs/shots/blind-key-cab31-cfix0-cab31-cfix1.json`). The reviewer recovered the partition by a
  sign test, 2,699 changed cabin pixels with no exception in any pair, and preferred the UNFIXED arm
  in corridor noon, confidence 2 — "its cabin holds a recognisable wheel; A's reads as glass with
  headrests and nothing else" — with no preference in the other five. **The fix does what it says
  and that is why it loses:** a wheel on the dash's albedo matches the dark cabin behind it, so the
  measured defect (the ring 1.35x its surround at noon) was the only thing making the wheel legible.
  It stays at 0; a wheel that is both dark AND legible needs something the cabin does not have — a
  rim catching the light through the glass — and nothing has been tried.
- *`uCabinDriver`* — a driver in the moving fleet and the player's car
  (`docs/shots/blind-key-cab31-cfix1-cab31-cdrv1.json`). The corridor's three pairs have no traffic
  car in frame and every car pixel identical, so they cannot show it. At fivepoints the reviewer found
  the driver arm in 3 of 3, by a cross-hour correlation on a stopped car's cabin (r +0.952 / −0.946 /
  −0.906; 30 pixels the same sign at all three hours for this partition against 0, 0 and 1 for the
  other three), and preferred it at noon (confidence 2) and dusk (1), none at night: "a car waiting
  at a light shows a driver; B's cabin is empty", and "invisible at 1:1 ... a featureless smudge".
  **It named its own confound:** the non-driver arm was shot first in every pair, so build and
  capture order are one partition. A direction, on about 45 px of one car. Held at 0 for the
  reviewer's own protocol: a traffic car stopped side-on within ~15 m at noon, with the order of the
  two captures alternated. It costs no triangle — two ray-cast ellipsoids in the cabin pass — so it
  is independent of #64's baseline.

  **RE-REVIEWED ON ITS OWN PROTOCOL, AND IT SHIPS AT 1.** `cabd-cfix0` against `cabd-cdrv0`: the
  driver alone on the shipped cabin, the player's car side-on at 11 m (`hero-shots`' `cabin` framing),
  noon / dusk / night, capture order alternated so the driver arm went SECOND at noon and night and
  FIRST at dusk (`docs/shots/blind-key-cabd-cfix0-cabd-cdrv0.json`). The head is about 60 x 50 px, so
  `blind-compare` was given `--roi 720,405,860,460 --min-signal 4`: the arms are not the same build
  twice (arm-diff max 144 at the car, every other band identical), they differ in one small object.
  The reviewer recovered the partition from a per-frame ratio — the cap of the head over the glass
  beside it, linear luma, 0.603 / 0.493 / 0.417 with the driver against 0.988 / 1.062 / 1.041 without
  — and preferred the driver at **all three hours: noon 3, dusk 4, night 2** ("someone at the wheel
  of a car stopped in the road, at a believable size and place ... the only thing in either frame
  that makes the side glass read as glass with a space behind it"). Preferred in both capture
  orders, so the confound the first review named is not what it was measuring. `car-cabin` now
  asserts the build ships the driver ON and the fix OFF — its rows set both switches themselves, so
  nothing else would see either decision reverted — and `cabin-driver-default` is that mutation.

  What it still gets wrong, from the same report: the head is an egg with a dead-flat hairline where
  the side glass's two tones meet (y 440 at noon) and no profile; at noon its upper half matches the
  glass above it to 3 levels, so it reads as a dark cap over a pale blob; at night it is visible
  only under magnification.

  **Both arms, from the same review**, most important first: the side glass is two flat painted
  tones with a one-pixel step between them and nothing reflected or seen through (at dusk a pale
  lilac 14x the door below it — #36 and #54's territory); the hero car shows no cabin at all side-on,
  where the parked cars behind it show headrests; the headlamp and tail-lamp pools are hard-edged
  car-width carpets with no visible source on the car; the tyres are near-black (p50 linear 0.0033,
  1/14 of the door) and the rims dark dishes with no spoke openings; low-poly facets show in the
  rocker and quarter; **the wing mirror shows its GLASS to a side-on camera** ([731,450,756,465],
  noon), where a real door mirror shows the housing — new, and filed below as #133; and, off the
  car, **the street-name blades are blank** ([1235,85,1495,210], noon), #134.

**Both arms, from these two reviews** — the glazing and the paint first, and each is a sighting of
something already numbered: the side glass a flat, pale panel at 3.0-8.8x its own car's paint
(p95/p50 1.05 against a canopy at 26.5) and paint like "satin clay", p10-p90 x1.25 on a bonnet beside
road at x13, which are #36 and #54; octagonal tyres, cartoon headlamps and a warm ring round the arches,
#125; three dusty pink or mauve cars in ten, which is #94's priced refusal seen from the street; the
night stars as glyphs, #124. And one that has now been reported three times and had no number: #130.

### #56 FIXED — per-shell body length, and the 0.289 m price was the wrong one for half the sites
Offline half landed (2aca6c5): three shells, length range 0.196 m, 1,050 triangles each.
Visual half run; it found and fixed a shipped regression (the shells' side windows were 95.1%
and 75.3% behind their own bodywork). The "markedly improved" question was re-put and the blind
critic answered yes at both hours.

Per-shell `CAR_LENGTH` now landed. `traffic.js` measures each shell's z extent off the geometry
it has just built — 4.493 / 4.635 / 4.689 — rather than carrying a table, so an overhang change
in `carbody.js` cannot drift it, and `tools/car-shapes.mjs` reads the same quantity the same way
off the same buffers. Six sites read it: the spawn-overlap refusal, `_exitBlocked`, the junction
queue, both junction gap scans and `_playerGap`.

**And the backlog's own 0.289 m was the wrong price for half of them.** It is the car-to-car
figure, where the subtraction removes a whole LEADER. `_playerGap` subtracts half of each body,
because `along` runs centre to centre and the player's half comes from `PLAYER_HALF_L` rather
than from the pool: the coupe gives 4.493/2 + 2.15 = 4.396 against the 4.4 it replaces, four
millimetres. So that site was under-modelled by 0.094 m and the car-to-car site by 0.289, and
quoting the second for both overstated the player-following case x3.1. `traffic-selftest` §10
asserts the two numbers apart for exactly that reason.

The seeded-stream perturbation the deferral was about was measured before and after and is
benign: car-frames 215,965 -> 215,959, **inside a building 0 -> 0**, overlap pair-frames 0 -> 0,
closest approach 4.1 -> 3.93 m. That is the opposite of the leader-term change recorded in
CLAUDE.md, which took the building check 0 -> 342 — because this one moves a threshold by
centimetres rather than changing which edges the fleet drives.

### #1 FIXED, with the tone range it was entangled with — the plate goes x0.41 -> x0.915
Two defects, one fix, because either alone makes the other worse.

**instanceColor multiplied EVERY vertex of an instance**, so a car's plate, headlamps, rims,
tyres and glass all carried the body's colour and the body's tone. The recorded x0.41 reproduced
exactly (plate vertex colour 0.7317 x a fleet instanceColor median of 0.4448 = 0.3255 against a
real plate's ~0.80). The stated cause was not the binding one: "body panels are already authored
0.995" is about the PAINT slot, and the plate's own vertex colour has headroom to 1.0 — what bound
it was the instanceColor luma range.

**And neither fleet could draw a white car or a black one.** `l = 0.34 + r * 0.26` and
`l = 0.26 + ((h*7)%1) * 0.4` are LINEAR albedos in three's working colour space, so the whole
fleet lived between a mid grey and a light grey: spans of x1.77 and x2.54, against a census that
is 29.2% white / 20.0% silver / 35.4% black. **64.6% of the real population had no tone at all.**

They had to land together. Widening alone takes the plate to 0.0233 on a black car — **x0.029** of
a real one — and de-tinting alone leaves a fleet of grey cars with correct plates.

    the fix                  plate rendered        fleet tone span
    before                   0.212 .. 0.482        x2.27
    widened, not de-tinted   0.023 .. 0.636        x27.30      strictly worse at the dark end
    shipped (both)           0.7317 on every car   x27.30      x0.915 of a real plate

**The tint is confined to palette slot 0, as a rule and not a list.** `paletteU(i)` is
`(i + 0.5) / 16`, so `floor( uv.x * 16 )` IS the slot, in the vertex shader, read off the same
number the material indexes its roughness with. "The paint slot is tinted and nothing else is"
needs no set to maintain and cannot fall out of step with a slot added later. 59.2% of a traffic
car's vertices escape it.

It also makes the traffic car agree with the PLAYER'S car for the first time — the player's car is
not instanced, so its vertex colours were always absolute, and the two were authored within 5% of
each other all along (plate 0xdadfe2 both; lamp 0xf2f4f6 against 0xf7fafe). The multiply was the
whole difference and it was a factor of two nobody had put side by side.

**And it spends the argument both fleets used to justify an achromatic majority**: "there is no
per-instance escape from that inside one InstancedMesh; a fleet that is mostly achromatic is the
escape". There is one now and it costs no draw call, so the 84.6% achromatic share stays because
the census says so.

**The tone numbers are derived, not picked.** `tools/paint-tone.mjs` measures a white car against
a black one in ONE frame, ONE parked row, ONE light and ONE panel orientation, in linear light:

    open midday sun   white 0.5303  silver 0.3864  black 0.0313    white/black x16.9
    deep shade        white 0.1693                 black 0.0895    white/black x1.89

The two rows disagree by x9.0 and the difference is the light, not the cars. The shaded row is the
FLOOR (both subjects sit where every camera pipeline lifts shadows, and a lift compresses a ratio
toward 1); the sunlit row is the estimate. White is the anchor at 0.80, a real white car's
reflectance; black is DERIVED, 0.80 / 16.9 = 0.047. Silver is used for its ORDER only — metallic
flake lifts a silver car's photographed luminance well above its diffuse albedo, so its x12.3 is
not a reflectance ratio and nothing is fitted to it.

**A blind playtester, given the pair with the labels scrambled per hour, says MARKEDLY IMPROVED.**
That was the owner's question. They preferred the same build at both hours without knowing it was
the same build, and then determined the assignment from the data rather than from me: on a car
whose paint is byte-identical, the plate moves (x2.70 noon, x2.26 dusk), which no brightness,
exposure or registration change can fake. Cross-checked on an independent quantity — the grey
car's boot lid, after/before 0.652 at noon and 0.656 at dusk, **0.6% apart across two hours**.

Their evidence, in their order: the tone spread on one surface class goes **x3.75 -> x12.4**; the
per-car albedo multipliers span **x35.5 in both directions** (cars got darker AND lighter, so it
is a re-draw and not a shift); the plate goes **0.314 -> 1.244** of its own paint with a
byte-identical control car proving nothing else moved; and **0 clipped pixels** in either arm at
either hour. Only 2.59% of the noon frame and 1.48% of the dusk frame differ at all, and all of
it is cars plus two pedestrians who moved.

What a player registers at 50 km/h is **the tone and only the tone** — the parked rows go from one
pale mass to a mixed row. The plate and the tail lamps are a near-range win and much stronger at
dusk: a car stopped ahead of you at a light goes from a brown smear to two red lamps and a plate.

**And one player-facing COST, measured and worth owning:** dark cars at distance against shaded
tarmac are harder to pick out than pale ones were — the black car reads 0.15x the shaded lane
beside it and 0.075x sunlit tarmac. Never invisible, and it is traffic you notice later.

**FOLLOWED UP, and the glazing did not move — its denominator did.** The playtester's observation
was right and the diagnosis was not. Every glazing figure in this project is glass divided by the
paint on the SAME car, and the vendored shader says only the denominator carries the tone:
`material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor )` — `vColor` reaches
`diffuseColor` and nothing else, and the glazing is slot 10 at metalness 0.00. So **glass/paint is
1/tone of a material property**, always was, and the 0.137 -> 1.76 is the car having become black.

Three consequences, all now in `glass-census` (13 -> 16 checks):

- The census band is a **LIGHT-CAR band** — all six subjects are white or silver. A dark subject
  cannot be added without restating it; the gate asserts the families.
- `uGlassEnvExtra = 5` compared like against like **by luck**: the sweep's subject bonnet reads
  0.4760 linear (mean sRGB 174,180,190), measured back off the committed frames rather than
  restated — a light car. The constant stands and the qualifier is written down.
- A glazing figure needs the car's **TONE** quoted beside it, the way this project already learned
  it needs its PANE and its GEOMETRY. Three qualifiers, all learned the same way.

The direct test — a real BLACK car's glass over its own paint — was refused twice and recorded as
refusals: the black saloon is ~45 px wide so its screen/boot boundary is 2-3 px, and the black
pickup is in deep shade where its own paint reads p50 0.0006, the JPEG's dark floor.

**Still open:** re-deriving the constant for the new fleet needs a capture whose subject tone is
KNOWN, which `__district.setCarTone` makes possible and nothing does yet.

**The weakest remaining thing is the glazing, and this round made it conspicuous.** The panes are
untouched (rear window 0.0362 -> 0.0375 at noon, consistent with anti-aliasing on a box edge), so
lowering the paint under an unchanged pane inverts the relationship: glass over paint on the car
that became black goes **0.137 -> 1.76 at noon and 0.165 -> 1.83 at dusk**. The greenhouse is now
substantially brighter than the body under it. Real black cars do that and not by this much, and
CLAUDE.md already records the panes as 5-10x too dark at a modulation of 1.2-1.28 against a real
1.56-2.25. **#54/#92 arriving from the opposite side, and now the first thing to look at.**

Two more from the same reviewer, both open:

- **No car reads as a convincingly WHITE car.** The kerbside car is in the white band — its flank
  moves x2.62 at noon and x2.88 at dusk, which puts it in 0.73-0.87 — and still reads as light
  silver with a strong metallic gradient (flank p90/p10 = 2.70). White is 29.2% of the census and
  the frame does not show it. The term is the METALNESS, not the table: at 0.60 an albedo of 0.800
  realises 0.320 of diffuse and an F0 of 0.496. Do not reach for the lightness.
- **The headlamp lens is a flat panel** — p10 0.7753 / p50 0.7908 / p90 0.8002, a x1.03 span across
  the whole lens — and it is now the brightest element on a black car, so it is the first thing
  that will look cheap at a closer framing than this one.
- **The plate cannot win on a white car, by construction.** Authored 0.7317 against a white body
  authored 0.730-0.870. The de-tint takes it from "tinted by the body" to "the same value as the
  body": an improvement in hue and none in contrast. (Arithmetic, not measurement.)

**And the black family had no internal variety, which the BRDF fix had just made worse.** The
census family is "black, charcoal and any dark body", and a range topping out at 0.054 contains no
charcoal at all — with w = 0.419, two cars in five got the same near-black and the reviewer saw
three parked cars merge into one dark mass. Black is 0.040..0.080 now; the measured ratio pins
where a TRUE black sits (0.047, 18% up the range) rather than the median, and the median ratio is
restated at x13.3. A x2.75 hole remains between 0.080 and silver's 0.220, where real dark greys
and gunmetals live, and closing it needs a census that can separate dark grey from black — which
this one explicitly cannot.

**I edited the tree while both reviewers were measuring it**, which is CLAUDE.md's own rule and the
second time this session has had to record it. The code reviewer's source reads and the playtester's
`src/carpaint.js` reads were against a moving target; both said so, and both sets of frame
measurements are unaffected because the PNGs are static. Copy the checkout next time.

**A blind review found eight things and five were real.** What it cost and what it bought:

- **The lamp-spill mechanism I wrote down was false, in four places.** `carGlowMaterial()` returns
  a bare `MeshBasicMaterial` and `patchLensFalloff` is applied only inside `carSurfaceMaterial`,
  so the spill is immune because its material was never a candidate — not because its vertices are
  all slot 0. Corrected in `src/carbody.js`, in `paint-census`'s own message and in two
  `mutation-sweep` rows. The slot census is kept, labelled as the CONDITIONAL it is.
- **"A measured ratio is a floor" was overreach.** A lift compresses a ratio and a TOE or an
  S-curve EXPANDS it — a true x16 reads x66.7 through smoothstep. So the tone-curve leg bounds
  nothing; only the additive leg (glare, sheen, ambient) does, by 5-23%. What makes x16.9
  believable is that published white/black automotive paint is x12.5 to x21 — two independent
  lines on ~16. `paint-tone --selftest` proves both directions now.
- **Black's floor was under the BRDF's dielectric crossing.** Slot 0 is metalness 0.60, so
  `F0 = 0.016 + 0.6a` crosses the plain dielectric 0.04 at exactly a = 0.040, and the table ran to
  0.032. The bottom 27% of the black range had less sheen than glass. Floor is the crossing now;
  the median stays at the measured 0.047.
- **Three checks that could not fail**, all written in the same round as the code they guard: four
  literals against two consts in the same file; a KNOWN-BAD testing one of the two fleets it
  named; and a check guaranteed by the function under test. First deleted, second split in two,
  third kept and labelled.
- **A mutation nothing catches.** Swapping `mix`'s first two arguments inverts the rule and passes
  every regex, all 70 boot-check checks and all 65 traffic-selftest checks. In the table as
  `tint-invert` with its `why` saying so: catching it needs a rendered sample of a plate against
  its own paint, which only works on committed PNGs today.

**And one consequence nothing in the round had stated: the record is now incomparable.** Replaying
the fleet car for car, 17 of 30 move by more than 2x (8 darker, 9 brighter, range x0.08 to x2.14).
`car-pane` measures glass over the paint ON THE SAME CAR, so every glazing figure in CLAUDE.md —
side glass 0.2506, modulation 5.295, ceiling 1.327, windscreen 0.0201, backlight 0.0321 — has a
denominator that just moved. No gate breaks; a re-capture at the same camera cannot be compared
with those numbers.

**Not yet answered, and it needs a camera and not an instrument.** The render's white/black ratio
against the photographs' x16.9. Five Points holds no parked black car: the two parked achromatic
cars in frame read 0.6909 and 0.2637, which is a white against a mid grey (x2.62), and the black
cars visible are moving ones that shift up to 5 m in the 0.5 s between arms. The albedo ratio is
17.0 by construction and the RENDERED one must be smaller, because ambient fill lifts the dark
car. How much smaller is open.

**Still open, deliberately.** The CHROMATIC lightness did not move — one term at a time — and
measuring it turned up that the two fleets have always disagreed about it (0.34..0.60 in
`traffic.js`, 0.26..0.66 in `streetfurniture.js`) with nobody having put the two side by side.
`paint-tone` prints both so the next round can settle it on purpose. A red car's rendered luma is
within about x1.5 of plausible, so it is small.

### #94 A PRICED REFUSAL — the chromatic third kept the pre-census band, and only its FLOOR is derivable
The defect is real and recorded: the achromatic branch moved to `src/carpaint.js`'s census table
(0.040 .. 0.870, x21.75) and each module's chromatic branch kept its own legacy achromatic band
under a new name — `traffic.js` 0.340 .. 0.600 (x1.76, byte-identical to the expression the table
replaced) and `streetfurniture.js` 0.260 .. 0.660 (x2.54). So the fix shipped for 66% of both
fleets and the defect's own number survived in the other 34%.

**It is not tuned because only the FLOOR is available.** Three's BRDF puts `F0` at the plain
dielectric 0.04 when the albedo is 0.040, so a chromatic floor is derivable and the shipped one
is six to eight times above it. The SHAPE is not: the census resolves FAMILY and says so in its own
file, not VALUE within a family, and a bright red at the white tone is pink rather than a light
red — so the achromatic table cannot be reused. Lowering the floor alone would repaint a third of
both fleets on a uniform distribution nobody measured, which is this project's own "do not move a
figure your instrument cannot resolve" arriving as the obvious fix for a real defect.

`paint-tone` prints all three spans side by side on every run, which is what found it — x1.76 is
not visibly wrong alone and is a factor of twelve beside x21.75.

#### THE ORIGINAL RECORD
### #94 (as filed) The chromatic third kept the band the census table replaced, in both fleets
Found by comparing the two numbers rather than by looking at either. The achromatic two thirds now
draw from `src/carpaint.js`'s census table and span **x21.75** (0.040..0.870). The chromatic third
spans **x1.76** in `traffic.js` and **x2.54** in `streetfurniture.js`:

    achromatic, from the census table   0.040 .. 0.870   x21.75
    chromatic, src/traffic.js           0.340 .. 0.600   x1.76
    chromatic, src/streetfurniture.js   0.260 .. 0.660   x2.54

**`traffic.js`'s 0.340..0.600 is byte-identical to the `0.34 + r * 0.26` the table replaced**, and
the identity was verified against `35b6267` — the commit that replaced it. So both `CHROMATIC_L`
constants are each module's own LEGACY ACHROMATIC band, left standing when the achromatic branch
moved out from under them. That is also why the two disagree: they were never a chromatic decision.

So the defect CLAUDE.md records as "the fleet has no white cars and no black ones — a span of x1.77
where a real white over a real black is about x17" is still true of a third of both fleets, in the
commit that fixed it for the other two thirds. There is no dark red, no navy and no dark green car.
The repo's recurring shape, in the branch next door to the one being fixed, by me, this session.

**The floor is derivable and the shape is not, which is why this is recorded rather than tuned.**
The BRDF crossing at `a = 0.040` applies to any car on this material — the paint slot is metalness
0.60, `F0 = 0.016 + 0.6a`, and below 0.040 a car gets less clearcoat sheen than a sheet of glass —
so the chromatic floor at 0.26-0.34 is six to eight times above a bound that is already measured.
What is NOT available is the distribution: the 65-vehicle census resolves FAMILY and says so in its
own file, not VALUE within a family, and a bright red at the white tone is pink rather than a light
red, so the achromatic table cannot simply be reused. Lowering the floor alone would change a third
of both fleets on the strength of a uniform distribution nobody measured.

What would close it: a value class per chromatic car off the same panoramas — the same method and
the same instrument that produced the family census, which that file's header shows is reliable at
this coarseness. Then `carpaint.js` gets a chromatic tone table the way it got an achromatic one,
one definition for both fleets instead of two legacy bands.

`paint-tone` prints the span comparison and the legacy identity on every run. It is deliberately
NOT a check: the honest bound needs the census above, and a check written now would assert a number
nobody measured, which is what that tool's own header is about.

### #92 FIXED (the level), and the remaining half is named: uGlassEnvExtra 2 -> 5
`src/carbody.js`'s glazing environment gain is 5 now, DERIVED from two measurements rather than
picked: the census band (0.137-0.333, median 0.164) and the `ge*` sweep of this very constant
(windscreen median/paint at noon: 0.0167 / 0.0368 / 0.0619 / 0.0916 / 0.1616 at extra 0/1/2/3/5).
5 is the value INSIDE the swept range whose windscreen lands on the band's median — not an
extrapolation — and `glass-census` asserts that relation, so the constant cannot drift: setting it
back to 2 fails the gate, because ge2's measured 0.0619 is below the 0.137 floor.

2 was not wrong so much as unfinished. The round that added the knob swept it and shipped 2 while
correctly concluding the rest was the environment; what it did not have was a TARGET, so nothing
could tell 2 from 5.

**What this does not fix, and the same sweep says so:** MODULATION. 1.284 at extra 2 and 1.269 at
extra 5, against real glass at 1.56-2.25. A gain multiplies the whole pane, so it turns a flat dark
pane into a flat brighter one — "a level knob cannot put content in a window", which that earlier
round wrote down and this change does not contradict. Still open, and it is #54's lit shopfronts
reaching the environment; a sky-only PMREM has no structure to give. At night the windscreen moves
0.0078 -> 0.0156 of the paint: still a hole, same reason.

### #92 (the investigation that got there) The side glass is within 8.6% of the paint at noon
Measured on the pane's own projection, glass over the door skin beside it: 0.934 / 0.837 /
0.972 / 1.043 after the pane fix. #54 records the opposite extreme at night (0.0225 in linear
light) and #36 the hue problem. The glazing is wrong at both ends of the day.

**The target, measured off `reference/sarasota/mapillary` as this entry asked.**
`tools/glass-census.mjs` samples a box on the side glass and a box on the door skin beside it on
the same car in the same frame, in LINEAR light:

    fusion-silver   0.137      rejected: suburban-white, 76% of the paint box clipped
    lexus-white     0.164                prius-white, paint spread 1.82 and a ratio of 1.254
    atlas-silver    0.333
    median          0.164      range 0.137 .. 0.333

So a real window is **a sixth of the paint beside it**, and the shipped car is at 0.914-1.043 —
a factor of about six. **And a window is a RANGE, not a number**: the widest accepted window
spans 0% to 56% of its own paint across its own area, because one pane carries a sky reflection,
the interior behind it and a near-black patch at once. The shipped pane is near-constant, which
is a second defect the single-number framing hides.

Two cautions on the number. The camera's tone curve is not exactly sRGB, so linearising leaves a
residual — the claim the gate makes is "well under half", not "0.164 exactly". And Florida cars
often carry aftermarket tint, which would bias the target dark; the 0.137-0.333 spread is wide
enough that it is not one tint level, but a bigger sample would narrow it.

**And the isolation changes the finding: the glazing is wrong in OPPOSITE DIRECTIONS on
different panes, which one number was hiding.** `tools/car-pane.mjs` measures the windscreen and
the backlight with fixed, reviewer-vetted boxes against paint on the same car in the same frame,
and the shipped build reads:

    pane          noon (1-shell / 3-shell)    night            against a target of 0.137-0.333
    windscreen      0.0201 / 0.0167           0.0039 / 0.0037        5 to 10x TOO DARK
    backlight       0.0321 / 0.0320           0.0061 / 0.0043        5x TOO DARK

So the two panes with reviewer-vetted boxes are a long way UNDER the target, not over it. The
0.914-1.043 in this entry is the SIDE pane, measured by the #56 round through a
geometry-following projection rather than a fixed box — a different pane, measured a different
way, and not re-measured here. Both can be true, and if they are then one material is producing
a 5-10x deficit on two panes and a 5.6x excess on a third.

**Which is the isolation, and it rules the material out.** A material change moves every pane
together — they share palette slot 10 — so it cannot close a deficit and an excess at once. The
geometry says the same thing from the other side: off the built buffer, the windscreen and
backlight normals sit 62.3 deg from horizontal and the side pane's 21.8 deg, with shading normals
tracking face normals to within 0.4 deg on the coupe, so there is no smoothing artefact to blame.

**DONE, and the premise does not survive it.** `car-pane` gained a `sideGlass` pane — a box on
the near car's side window with the door skin below it as paint, in the same frame as the other
two — and real windows were re-measured in the SAME statistic. All three panes and the reference,
at noon:

                        med/paint    modulation (p95/p50)   ceiling (p95/paint)
    real cars          0.137-0.333        1.56 - 2.25           0.257 - 0.583
    shipped side glass    0.2506             5.295                 1.327
    shipped windscreen    0.0201             1.276                 0.026
    shipped backlight     0.0321             1.195                 0.038

**The side glass's MEDIAN is 0.2506 — inside the band real cars occupy.** "Within 8.6% of the
paint" is not this pane's median; 0.914-1.043 is its BRIGHT END, and at a modulation of 5.295 the
p95 is 1.327 of the paint. Both figures are true of one pane and they are different statistics,
which is exactly the floor/ceiling split `car-pane`'s own header exists to enforce.

So #92 restates into two defects, neither of which is the one it was filed as:

- **The side pane's CEILING runs away.** 1.327 against a real 0.257-0.583 — its top edge is
  brighter than the body it is set in, which is what reviewers reported as "body-coloured sheet
  metal with no window". Its median is fine.
- **The windscreen and backlight are too dark AND too flat.** 0.02-0.03 against 0.137-0.333, at a
  modulation of 1.2-1.28 against a real 1.56-2.25. A dark panel, not a window.

A window is therefore not simply "dark": it is dark with a BOUNDED amount of life in it, and the
shipped panes miss that band on both sides. Any fix has to move three numbers per pane, not one.

Two things found on the way, both recorded in the tools. `car-pane`'s `r1QuarterControl` is a
documented negative control — glass in a 1-shell frame (0.357), body panel in a 3-shell one
(1.350) — and reading it as glass would have "confirmed" the old figure off a box that is not on
glass. And the new `sideGlass` box has the SAME problem one pane forward: annotated crops show it
inside the glass on `cumS1` and almost entirely on BODY PANEL on `cumS3`, where the near car is a
different shell with a shorter greenhouse. It carries an `onlyTags` scope and the runner skips the
arms it is not valid for, with a printed reason.

### THE LEVER, isolated against two sweeps that were already captured and never read this way

Both sweeps exist in `docs/shots` and needed no new capture — `ga*` scales the glazing albedo at
fixed metalness, `ge*` scales the glazing's own environment gain. Measured with `car-pane`:

**The albedo is nearly exhausted.** Windscreen median/paint at noon, over the whole albedo range:

    gaShip x1   0.0167      gaA014 x0.14  0.0135
    gaA033 x0.33 0.0145     gaA000 x0.00  0.0127

Zeroing the albedo ENTIRELY moves it by 0.0040 — **76% of the pane is already the environment
reflection**, present with no albedo at all. Reaching 0.164 on the diffuse term alone would need
roughly x37, a linear albedo near 0.19, which is a frosted panel and not glass. That is the case
`src/carbody.js`'s own slot-10 comment predicted: "no albedo setting fixes it".

**The environment gain IS the lever, and it reaches the band.** Same pane, same statistic:

    carGlassEnv      0       1       2       3       5
    windscreen    0.0167  0.0368  0.0619  0.0916  0.1616
    backlight     0.0320  0.0728  0.1217  0.1767  0.2946
    modulation     1.207   1.257   1.284   1.275   1.269

Monotonic, near-linear, x9.7 on the windscreen across the range, and **ge5 lands the windscreen on
0.1616 against a target median of 0.164**. It is per-slot (`ENV_GAIN_SLOTS` is the glazing alone),
so it does not touch the paint.

**But it does not fix the other half, and the sweep says so plainly: the modulation does not
move.** 1.207 to 1.269 on the windscreen and 1.056 to 1.033 on the backlight, against real glass
at 1.56-2.25. A gain multiplies the whole pane, so it lifts a flat pane to a brighter flat pane. A
window that reads as a window needs STRUCTURE in what it reflects, which is the same conclusion
`carbody.js` reached by a different route — "the lit shopfronts reaching the environment, which a
sky-only PMREM cannot carry".

**THE TENSION I RECORDED HERE DISSOLVED WHEN THE MISSING REFERENCE WAS MEASURED, and the error
was mine in the way this entry keeps producing.** I wrote that the side pane's ceiling of 1.327
"runs away" and that a uniform gain would push it out of band — comparing a pane seen at a GRAZING
angle against a reference measured FACE-ON. A real windscreen seen off its normal in midday sun is
mirror-bright: 29% of its glass box is clipped at 255 while its own sunlit white bonnet clips 0%,
so over much of its area it is at least as bright as the brightest paint on the car, and its
ceiling is at least 3.538 of the paint.

    ceiling (p95/paint)       real side glass, face-on     0.257 - 0.583
                              real windscreen, off-normal    >= 3.538
                              shipped side pane, grazing        1.327

So the shipped side pane's ceiling is well UNDER what a real pane reaches at that geometry, not
over it. **Every shipped pane is too dark at every geometry that has a matched reference, and a
uniform environment gain is the right lever after all.** The "three panes, one knob" problem was an
artefact of comparing two different incidences — the same mistake as quoting a pane ratio without
naming the pane, one level down.

That windscreen cannot be given a median ratio at all: there is no box on it that does not clip,
which is why `glass-census` refuses the row and asserts the clipping ASYMMETRY instead. It bounds
the direction without inventing a precision the sensor cannot give.

Also: the absolute level of the `ge` sweep does not match the shipped `cum` frames — ge0 reads
0.0167 where `cumS1-r9cum` reads 0.0201 — because the sweep's base holds other car terms off. The
sweep gives the SLOPE reliably; the shipped operating point has to be read off the shipped build.

### #91 FIXED — the target is a table with a source now, which is what was actually missing
Both modules' comments were right about the reference and neither had a DISTRIBUTION or a SOURCE,
so there was nothing for the code to be wrong against. `reference/sarasota/car-colour-census.json`
is the source: 65 vehicles over 11 panoramas of the corridor, 2024 capture, greedily subsampled so
no two frames are within 45 m, classified into seven coarse high-contrast families. It carries its
own method and its own biases.

    achromatic  55  84.6%      red    5   50% of the chromatic set
    chromatic   10  15.4%      blue   4   40%
                               beige  1   10%
                               green  0    0%
    cyan, violet, magenta, pink, yellow, orange — 0 of 65

**The zeros are the finding.** By the rule of three an unobserved family has a 95% upper bound of
3/65 = 4.6% of all cars. The shipped wheel gave green 28.0% x 34.3% = 9.6% of all cars, 2.1x that
bound, and spent 48% of its chromatic third in bands the census never saw once.

`src/carpaint.js` is the one table both fleets draw from — the pair that has now had the same
defect twice, so it is a shared module rather than two patches. Weights: red 42%, blue 36%,
beige 14%, green 8%, with a per-family saturation scale so beige is not a saturated orange.

Two things the census does NOT say, and the table respects both. It does not say the chromatic
share is 15.4% — that is a LOWER bound, because dark red and navy read as black in bright sun and
only confident calls were counted, so the 0.66 achromatic split is untouched. And it does not say
green is impossible: zero of 65 is "rare", not "absent", so green keeps 8% of the chromatic third
= 2.7% of all cars, under the bound its own source supports. Deleting it would be over-fitting a
sample of ten chromatic cars.

**The draw count is unchanged and gated.** The family AND the hue within it both come out of the
first draw, so the chromatic branch still takes exactly two numbers from the stream `_chooseNext`
shares. `tools/paint-census.mjs` counts the `this._r()` calls in the shipped block rather than in
a copy, and `mutation-sweep`'s `paint-draw` row adds a third draw to prove the gate has teeth.

Still open from the same area: nothing here touches **#92** (the glazing) or **#1** (instanceColor
capping the light details), and the achromatic/chromatic split remains at its authored 0.66
because the instrument that would move it cannot resolve the quantity.

### #54 OPEN, detail recovered — car glass at night reflects a city with no lights in it, and its number was retired
The subject's figure — glass/paint **0.0225** in linear light at night — is one of the ratios
CLAUDE.md's "Two defects that each make the other worse" section RETIRES: the tone table moved 17 of
30 cars' paint by more than 2x, and every glass-over-paint ratio has the car's paint as its
denominator ("a glazing figure needs the car's TONE quoted beside it"). So the number is not
comparable with anything captured since, and re-measuring it needs a night capture whose subject tone
is KNOWN, which `__district.setCarTone` makes possible.

What is known about the cause: #92 raised the glazing's environment gain to 5 and that fixed the
DAYTIME floor; at night the environment the pane reflects is a dark sky, because "the lit
shopfronts reaching the environment" are something "a sky-only PMREM cannot carry" (src/carbody.js,
quoted in CLAUDE.md). So the lever is what the glass REFLECTS at night, not the glass — the same
family as #36, from the other end of the day. Still open; the 2026-10-14 #48 captures include night
frames of the shipped build that a re-measurement can start from.

#### THE ORIGINAL RECORD
### #54 Traffic-car greenhouse is a hole at night: glass/paint 0.0225 in linear light
`detail lost` beyond the subject line. Related to #92 and #36.

### #36 MEASURED AND BLIND-REVIEWED — noon glass is blue because what it reflects is blue; the levers trade dark-against-the-wall for structure; the candidate ships OFF, and a blind reviewer preferred the build at noon in both framings
**In four lines.** The record's own instrument does not read glass on this build: the photographs'
detector, run on engine frames, labels as "pane" pixels that are glass by the shader's own mask 53%
of the time at noon and 35% at golden. On that mask the glass reads B/R 1.341 at noon and 0.469 at
golden (medians, 12 station views). No setting of the two candidate levers moves noon B/R, and why is
measured rather than argued: 82% of a noon pane's light is the specular reflection at B/R 1.705, and
an F0 scale changes that light's LEVEL and not its hue. What the levers do move is how dark a pane
reads against its wall - and they buy it with the structure inside and between panes, which is the
"every window is a flat dark fill" finding the record warned this lever would reopen.

**THE RECORD MOVED BLUE BEFORE THIS ROUND STARTED.** The 1.298 / 0.819 were measured on 2026-09-05
(c556937). The next day d304a1e took the painted reveal shading off the glass's albedo - which under
metalness 0.80-0.88 IS its F0, so pane heads went up about 6.6x - and dropped the skyline a low pane
reflects from 16 m to the measured 9.6 m, so more of every low pane is sky. Both are right and both
are bluer. On the one station re-captured at the record's own 1280x960 on a pristine copy of HEAD
(1016356973802321-L, noon) the city share of the reflection is 0.138 where the record has 0.575, and
glass reads B/R 1.967 where it read 1.482.

**AND THE RECORD'S INSTRUMENT STOPPED READING GLASS.** `pane-tint`'s detector finds a pane as an
opening DARK against its wall, which is what Sarasota's glazing is in the photographs (pane:wall
0.247) and what this build's glass no longer is. On the off arm of all 12 station views, scored
pixel by pixel against glaz-probe's packed-texel classes (`glass-sweep`'s `detectorAgreement`):

                      scored   glass B/R   shift   pane:wall   its "pane" is glass   finds of the glass
    noon, record       12        1.298     1.113     0.461          unmeasured           unmeasured
    noon, today        11        1.155     1.178     0.228          53% (38% wall)          34%
    golden, record     12        0.819     0.885     0.436          unmeasured           unmeasured
    golden, today      11        0.545     0.845     0.255          35% (34% wall)          34%

The worst view is 1% glass at noon and 2% at golden. So today's reading on the record's instrument
is a blend of glass and the wall and shadow it takes for openings, and it reads LESS blue than the
record for exactly that reason - the record's 1.298 cannot be reproduced as a glass number on this
build. Whether the record's own run was contaminated the same way is unmeasured: it needs c556937
captured with masks (its reveals were painted dark then, which favours the detector).

**The reference, station-matched and re-derived.** The 12 station photographs, reprojected afresh
(the views are not tracked), reproduce pane-tint-ref-before.json per view to a median 0.5% in glass
B/R, and their medians - glass B/R 0.807, wall 0.898, shift 0.973, pane:wall 0.249 - match the full 317
(0.804 / 0.889 / 0.915 / 0.247). And they are not a noon: every one is dated 2024-10-13, when the sun's
declination is -9.2 degrees and at 27.3 N it never rose above 53.4 degrees (one panorama checked by eye
reads 42); the engine's noon puts it at 75.6 and golden at 8.0. The photographs sit BETWEEN the two
presets, so neither preset hitting 0.807 exactly is evidence of anything.

**Instruments, and what was proved about them before they were believed.**
- `tools/glaz-probe.mjs` GLZ_ARMS: every arm off ONE page load, camera, streamed district and frozen
  cloud deck. The four mask passes read neither the arm nor the light, so they are taken once per view
  and shared - and that is ASSERTED: on the first view they are re-taken under the last arm and at the
  second hour and must be byte-identical (both held). Unset, the capture is what it always was.
- `tools/glass-sweep.mjs`: the levers enter the frame linearly in scene-linear radiance (fixed exposure
  per hour, no adaptation, TRANSFER.aces inverts the composite), so four arms give the whole (F0 scale,
  room level) surface. A fifth arm is SHOT and must be PREDICTED: `mid` (F0 x0.5, K 0.25) predicted
  1.420 / 0.333 against a measured 1.421 / 0.333 at noon and 0.517 / 0.435 against 0.516 / 0.436 at
  golden, worst single view 0.18% and 0.43% in glass B/R.
- The photographs' detector on an engine arm: a surface point is encoded through the renderer's own
  forward chain (round-trip 1.8%) and upscaled 2x so the detector's pixel floors mean what they mean at
  1280x960. Validated on the station photographs themselves - native against 640-then-2x - at median
  ratios glass B/R 0.991, pane:wall 0.987, shift 0.992.
- **The flat-fill reading, decided BEFORE the sweep**: on the exact pane masks, above the horizon,
  each 4-connected pane's p90/p10 of scene-linear luminance (1.00 is a flat fill), the share of panes
  under 1.25, and the cv of pane means across the frame. `paneStructure` in glaz-probe, with known-bad
  cases in its selftest. The decision rule written down with it: F0 to a physical anchor, the room's
  level inside a physical band, and **the flat-fill reading must not fall below the off arm**.
- The 192 frames span two runs (the container was replaced mid-sweep). Every frame stamps the module it
  was RENDERED with, and all 192 carry one: materials.js a00fd2790d20, facades.js 78ee34f11e61. The
  second run's log also prints SOURCE DRIFT, because the module on disk was edited under it (the
  default and the setter; not one GLSL line) - true about the disk, not about the pixels.

**One term at a time** - 12 station views at 640x480, medians of per-view numbers on the shader's own
glass mask, scene-linear, above the horizon:

    NOON                                 glass B/R   shift   pane:wall   p90/p10   flat   pane cv
    off - the build                        1.341     1.281     0.511      2.367     8%    0.357
    F0 x0.3, no room                       1.362     1.415     0.328      1.924     8%    0.304
    roughness x2                           1.253     1.244     0.496      2.334     3%    0.364
    room at K 0 (the coating's fill gone)  1.472     1.364     0.425      2.275     4%    0.363
    room at K 0.5                          1.314     1.282     0.507      2.302     2%    0.341
    F0 x0.3, room K 0                      1.622     1.595     0.232      1.738     9%    0.283
    F0 x0.3, room K 0.5                    1.298     1.362     0.328      1.854     7%    0.341
    F0 x0.3, room K 0.3 (surface)          1.404     1.441     0.289      1.816     7%    0.308
    CANDIDATE F0 x0.4, room K 0.3          1.400     1.432     0.316      1.911     6%    0.317

    GOLDEN
    off - the build                        0.469     0.907     0.681      2.445     0%    0.487
    F0 x0.3, no room                       0.514     0.842     0.404      1.993     5%    0.421
    roughness x2                           0.434     0.882     0.770      2.536     0%    0.473
    room at K 0                            0.504     0.926     0.595      2.482     0%    0.521
    room at K 0.5                          0.462     0.905     0.683      2.522     0%    0.493
    F0 x0.3, room K 0                      0.518     0.888     0.329      1.860    10%    0.455
    F0 x0.3, room K 0.5                    0.495     0.828     0.415      1.997     4%    0.438
    F0 x0.3, room K 0.3 (surface)          0.503     0.844     0.380      1.955     6%    0.433
    CANDIDATE F0 x0.4, room K 0.3          0.510     0.855     0.412      2.062     3%    0.437

(Pixel-pooled, the candidate takes noon B/R 1.517 -> 1.449 and pane:wall 0.442 -> 0.272; pooled and
median disagree on the sign of the noon B/R move, so neither is quoted as a gain.)

**Why B/R does not close, by decomposition.** The arms split each glass pixel exactly: the room at K 0
is pure specular (it removes the coating's diffuse and adds nothing), the K-0 pair at F0 x1 and x0.3
differ in 0.7 of the F0 reflection, the rest is the F90 rise no F0 scale reaches, and off minus room-K0
is the diffuse the room replaces. Pooled over 237,647 glass pixels:

                         noon share   B/R       golden share   B/R
    specular              0.816      1.705         0.869      0.621
      of which F0         0.574      1.688         0.647      0.616
      of which F90        0.242      1.748         0.222      0.634
    coating diffuse       0.184      0.896         0.131      0.428
    room, per unit K      0.419      0.826         0.329      0.371

The reflection carries the pane's colour, the F0 and F90 halves carry the SAME colour, and the warm
terms are a fifth of the light. At F0 x0.4 a room would have to be as bright as the reflection (K 0.96)
to bring noon to B/R 1.2, 2.8x it (K 2.79) for 1.0, and 6.8x it (K 6.63) for the photographs' shift;
the photographs' 0.807 is out of reach at any K, because the room's own light is 0.819. A daylit room
at noon is of the order of 5-7% of a sunlit wall through the glass (a photometric estimate, not a
measurement), and K 0.3 lands there: 23% of the candidate pane's light at noon and 19% at golden, which
is 6-7% of its wall. (`glass-sweep` prints all of this as WHERE THE COLOUR COMES FROM.)
So the record's diagnosis was half right: the mirror IS too strong
(pane:wall), and weakening it does not touch the blue (hue). What the glass reflects is the colour.

**The candidate, and the rule it was held to.** F0 x0.4 (the shipped coatings' mid-pane 0.18-0.27 to
0.07-0.11, tinted and low-e stock) with a room at K 0.3 (the stock's 0.55 transmission times the half
of the outside a surface just inside the glass line sees). Against the off arm it takes pane:wall to
0.316 at noon and 0.412 at golden, toward the photographs' 0.249, and the photographs' own detector
finds the glass far more often - its pane class 53 -> 64% glass at noon and 35 -> 53% at golden, and
it finds 34 -> 50% and 34 -> 41% of the glass. **And it fails the rule written for it**, at both hours:
p90/p10 2.367 -> 1.911 and 2.445 -> 2.062, pane cv 0.357 -> 0.317 and 0.487 -> 0.437, and at golden
flat panes 0% -> 3%. No point on the surface with the room on reaches the off arm's noon p90/p10 at any
K up to 0.7: the room replaces a fill that carries the coating's painted head-to-cill gradient, and at a
physical K it is dimmer than that fill.

**Isolating the room did not earn it a place.** At the same F0 scale (x0.3) the room at K 0.3 against
no room: p90/p10 1.924 -> 1.816 at noon and 1.993 -> 1.955 at golden, cv 0.304 -> 0.308 and 0.421 ->
0.433. It trades a little structure inside a pane for a little variety between panes and does not
restore what the mirror lever removes. **A 7-view reading earlier in the round said the opposite** -
the room "improves every structure number against the mirror alone", and the candidate's noon p90/p10
going UP, 1.561 -> 1.605 - and the five views that came after reversed both signs: their panes carry
more structure in the off arm, and that is what the mirror lever cuts. Recorded because a subset that
agreed with the hypothesis was nearly written up as the result.

**Dusk and night, one view** (1016356973802321-L, masks from the same camera's own capture):

    dusk   off   B/R 1.321  shift 1.257  pane:wall 0.726  p90/p10 2.56  flat 18%  cv 0.297
           cand  B/R 1.154  shift 1.099  pane:wall 0.411  p90/p10 2.95  flat  9%  cv 0.298
    night  off   B/R 0.304  shift 1.198  pane:wall 3.531  p90/p10 5.40  flat  0%  cv 2.273
           cand  B/R 0.289  shift 1.132  pane:wall 1.889  p90/p10 5.06  flat  0%  cv 2.042

At dusk the candidate passes all three flat-fill numbers on that view. At night the room is dark by
construction (lit by its window; glass-room asserts a black room with the sun and sky off) and the
lit-window emissive is untouched, so the night drop is the reflection.

**DECISION: IT SHIPS OFF, and the blind pair is the measurement the rule cannot make.** The candidate
fails its own rule at both hours and does not move the number the entry was filed about; the one
thing it does well - glass that reads as an opening dark against its wall - is a judgement about
appearance, and the rule's p90/p10 cannot tell content from a gradient painted identically into every
window. So the default is the build before, bit for bit (glass-room renders the UNTOUCHED default
and the switched-off material against a replica of the pre-#36 material: max |d| 0 on every recipe),
and the candidate is `setGlassRoom('candidate')`, ground-albedo's `glass1`. The pair:
`docs/shots/g36-glass0-{corridor,fivepoints}-{noon,golden}.png` (off: the build) against
`g36-glass1-...` (the candidate), off ONE page load at 54ae702 with the cloud deck frozen, no
pedestrians and the arm order alternated; `docs/g36-audits.json` holds each frame's read-back arm.
Blind set: `node tools/blind-compare.mjs g36-glass0 g36-glass1 --roi 900,80,1560,480`. The corridor
pairs move 1.77% / 1.87% of the frame and 3.56% / 3.82% of the facade band, under the 8% line, so
they enter on the region over the right-hand office's glazed floors, 8.19% / 8.70%, and their ground
band is byte-identical: a small change, said so. Fivepoints moves 4.69% / 5.36% frame-wide and passes
on its bands - and carries ONE traffic car in a different place between its two frames (a 160x60 px
patch at road level, x 977-1136 at noon and 792-998 at golden), which is traffic and not the change.

**Refused, each with its number.**
- **The coating lever**: exhausted, the record's `pane_BR ∝ coating_BR^0.68`; nothing here changes it.
- **Roughness x2**: the only arm that moves noon B/R toward the photographs (1.341 -> 1.253) without
  moving pane:wall, and it pays at golden (0.469 -> 0.434, away from 0.807; pane:wall 0.681 -> 0.770).
  A rougher pane than the stock has no physical anchor.
- **The mirror lever alone**: darker and flatter - p90/p10 2.367 -> 1.924 and 2.445 -> 1.993, cv down
  at both hours, golden flat panes 0% -> 5%. The record's predicted failure, measured.
- **A room bright enough to warm noon**: K 0.96-6.63 against a physical 0.15-0.30.

**Cost: none in the gate's units, measured on the live page.** The hero A/B's own audits, candidate
against off, same frame: draw calls 165 / 165, 177 / 177, 185 / 185 and 197 / 197, triangles
632,827 / 632,827, 647,345 / 647,345, 665,358 / 665,358 and 679,876 / 679,876 (corridor noon and
golden, fivepoints noon and golden). At a station view the pristine build and the patched build
switched off read 198 / 198 calls, 611,565 / 611,565 triangles, 74 / 74 programs. glass-room asserts
ONE program draws every recipe, and the levers are uniforms read inside it, so no setting of them can
compile another. No geometry is added, so the shadow-bill multipliers price it at zero. The room costs
ALU on glass texels only, inside a branch the mask closes; GPU time is UNMEASURED - SwiftShader timing
here is not a performance number.

**Gates.** `glass-room` (17 checks: a purpose-built page through the real facade material; the
untouched default and the switched-off arm bit for bit against a replica, the candidate on glass
only, lit by its window, registered to the facade's own floor bands, a room and not a fill, tints kept,
one program) and its `--selftest`; selftests for `glass-sweep` (with `detectorAgreement`),
`glaz-probe` (the GLZ_ARMS path and `paneStructure`) and `pane-tint`. Eleven mutation rows, each run
ALONE on a committed tree (63a141e), every one caught by the check written for it and none by a
timing line: glass-room-leak, -default-on, glass-mirror-default, glass-mirror-ignored,
glass-candidate-retuned, glass-room-unlit, -world-height, -flat, -tint-grey, -one-geometry and
-ceiling-in-pane (that last one by the selftest as well). The offline list, 56 gates, passes at 2e4c645
in 204 s. boot-check read 122 of 124 on its first run, both failures in the wedged-car arm and neither
about glass: the arm read a bust the arrest arm above had armed on its last frame as "no hold" (the
host's sim loop runs `bustWatch` before the bust fires, and `bustReport()` rounds the armed 1e-9 to
0.00), so the fade respawned the car off the pin mid-creep. It now awaits one frame before reading
(ea32f1d, mechanism in its comment), and re-run reads 124 of 124 in 814 s - a run whose bust did not
land in that window, so it shows the arm still works and does not exercise the fix.

**Unmeasured, plainly.**
- GPU time of the room's branch.
- The sky the glass reflects, like for like. A first comparison of the detector's sky class in the
  photographs and the engine at the same stations was refused rather than quoted: on the 7 views it
  ran over, the photographs show sky at 3 where the engine shows it at all 7, so the two sample
  different elevations. Whether the engine's noon sky is bluer than Sarasota's is the next lever's
  question, and an elevation-matched comparison is the instrument it needs.
- The detector's precision on the PHOTOGRAPHS: there is no mask there, so "real glazing reads 0.804"
  is itself a reading of whatever the detector picks.
- The record's own detector precision (c556937, captured with masks).
- The arms at 1280x960: the sweep is 640x480, the detector path validated against native on the
  photographs at median ratios of 0.99.
- The candidate at night over more than one view. (The blind review is the next paragraph.)

**THE BLIND REVIEW (2026-11-18), the four pairs above, decoded against the key afterwards.** One fenced
reviewer, eight frames and no repository. It found the change unaided and named it: the only build
difference in every pair is the facade glazing, one build's panes brighter by x1.07 to x2.77 per pane in
linear luma (x1.58 over the corridor's changed glass at both hours, x1.79 / x1.64 at fivepoints noon /
golden), no changed pixel clipping. It grouped the eight frames into two builds without the key, from
per-pane gains that agree across the two hours (log-gain correlation 0.951 over 23 corridor panes, 0.984
over 19 at fivepoints), and the grouping is right: the bright build is `g36-glass0`, the build; the dark
one is the candidate.

    pair                preferred        strength     the reviewer's measurement
    corridor noon       the BUILD        slight       3rd-floor panes carrying the sky's own colour reach
                                                      9.0% / 13.7% of that sky (build) against 4.8% / 6.0%
                                                      (candidate); one glass surface at 63-67 deg reflects 11-15%
    corridor golden     the candidate    slight       the build's brightest 2nd-floor pane reaches 1.18-1.27x
                                                      the shaded wall around it, amber (r/g 1.84-2.23,
                                                      b/g 0.30-0.37) where no sky in frame is warmer than
                                                      r/g 1.05: it reads as interior lights on, at 8 deg of sun
    fivepoints noon     the BUILD        slight, the  each pane against the sky in its mirror direction: the
                                         strongest    build is nearer one surface's Fresnel on 4 of 5 panes;
                                                      the candidate's white-building right pane and the far
                                                      building's panes "read as black holes"
    fivepoints golden   none             -            the same test splits, 3 panes to 2

**So at NOON, the hour this entry is about, the build is preferred in both framings, and the decision
above stands as a blind result as well as the rule's.** What the candidate costs, in the reviewer's own
numbers: near-black glass pixels (every channel at or under 20) 0.8% in the build against 3.2% in the
candidate at corridor noon, 1.2% against 3.2% at fivepoints noon; the corridor's narrow street-level panes
at 0.81-0.99 of the shop window beside them in the build and 0.36-0.42 in the candidate, where they read as
dark gaps. That is the "every window is a flat dark fill" failure the rule was written for, seen blind.
The candidate's one win is golden in the corridor, and its reason is a defect of the BUILD's (below), not
a virtue of the candidate's.

**And the reviewer reached this entry's mechanism from the pixels alone.** Every fivepoints pane's ratio to
the sky it mirrors is x1.5-1.7 higher at golden than at noon, and the corridor's glass-to-wall ratio
x2.2-2.8 higher. A pure reflection's ratio to what it mirrors does not depend on the hour, so the glass
carries a part that does not follow the sky, and no gain fixed per pane suits both hours. That is the
decomposition above (82% of a noon pane is the reflection, and at golden the rest is not), arrived at
independently.

**Defects measured in BOTH arms, which are the next round's starting points:**
- **Noon glass is bluer than any sky in the frame.** Fivepoints, b/g 1.91-2.18 on the red building's big
  pane and the white building's right pane, against 1.47 for the bluest sky (x20-120 y20-80). This entry's
  own defect, seen blind, with a within-frame number on it; the elevation-matched sky comparison under
  "Unmeasured" is the instrument that would say whether the sky or the glass carries it.
- **Golden glass shows the pane's own colour, not a reflection.** Corridor panes amber (above); fivepoints'
  red-building panes pink, r/g 1.33-1.77 against a mirrored sky at 0.96-1.00.
- **Pane-to-pane brightness that geometry does not explain.** The white building's two panes at about 61 and
  57 degrees differ x3.1-3.3 in both builds at both hours, where one surface's Fresnel at those angles
  predicts about x1.2.
- **A glazed strip at x1396-1428 y10-220 is near-black and flat:** 0.014-0.039 linear, p10-p90 within 10%.
- Not #36's: stair-stepped leaf edges (2.1% intermediate pixels on the canopy/sky edge against 15.4% on a
  lamp post) - these frames are from 54ae702, whose base 5096b48 does not contain #145 (fc3b3d2), which
  fixed exactly that and was preferred blind 6 of 6; tree limbs as flat pale ribbons, #147's, a further
  independent sighting; and a stopped car whose rims change between captures while its body does not,
  filed as #149.

The reviewer's own caveats: every ratio is in output space, so a filmic toe could put the darkest panes'
scene-referred ratios up to about 2x higher; its viewing angles come from a focal length it estimated
(1,200-1,300 px) and carry about 30%; what each pane really reflects cannot be known from pixels. It
disclosed that CLAUDE.md was loaded into its context and did not describe this change.

#### THE RECORD THIS ROUND STARTED FROM, kept verbatim
### #36 OPEN, detail recovered — building glass at noon is 1.30 B/R against a photographed 0.804, and the coating lever is exhausted
Recovered from PROGRESS.md's "Glass: bronze" round, which the backlog lost. On one detector over
**317 reference photographs** real glazing reads B/R **0.804** (stable 0.796-0.899 across all four
corridor legs). After that round's fix — the sun added to the wall opposite, the coatings re-authored
at constant luminance as a distribution — golden lands on the reference (0.819) and **noon still sits
at 1.298**.

Why it was not chased, in the round's own words: the coating lever is EXHAUSTED — the measured
response is `pane_BR ∝ coating_BR^0.68`, so closing noon by colour alone needs a district-wide coating
at B/R ~0.49, "uniform reflective bronze, hitting the number by flattening exactly the variety the
round was told to preserve". The real cause is that the glazing is a **stronger, cleaner mirror than
Sarasota's stock** (F0 0.22-0.30 at roughness 0.07-0.13, with no interior term on the facade atlas),
so it returns the sky's saturated blue where a real window shows a dark room. That is a
mirror-strength or interior fix, and it would re-open the earlier "every window is a flat dark fill"
finding — so the lever has to give a window something to show, not just make it darker. The cars'
live line item 1, "no interior behind any glass", is the same root on the other glazing.
(PROGRESS.md gives noon as 1.298 in its table and 1.299 in its text; 1.30 here.)

#### THE ORIGINAL RECORD
### #36 Glass reads blue at noon again, because it now correctly reflects our very blue sky
`detail lost` beyond the subject line.

---

## Playtest round 10 — two blind Opus playtesters, frozen copies at d042a45

Review A took missions, the garage and the wedged-car cue; review B the crime loop, the police and
driving. Separate trees nothing else was writing to. Both re-ran their load-bearing arms in fresh
processes and got byte-identical results; B recorded four reversals of its own readings, A one.
Reports at `/home/user/review-A/REPORT.md` and `/home/user/review-B/REPORT.md` — **in containers
that will be reclaimed**, so everything worth keeping is below.

### FIXED — being arrested satisfied "you got away" (A#2)
`evaded` tested `wantedStars <= 0 && wantedState === 'clear'` and `clear('busted')` sets both, so
an arrest flipped `ambush` to `drop` in the same frame as the bust. A's one-variable A/B: crime
first -> bust at 13.617 s -> stage flips; no crime -> bust at 14.600 s -> MISSION ABORTED. Obeying
"LOSE THEM" took 55.1 / 58.6 / 189.9 s over 3 of 5 seeds; crime-then-arrest 9.1 / 13.1 / 13.1 /
26.3 s over 4 of 4. See `src/wanted.js`'s `clearedBy` and `mission-test` §11.

### CONFIRMED BY A SECOND PROTOCOL — the arrest band (B#1, and #89 above)
B measured the same stalemate independently, 5 seeds a row, **driving** off-road as well as placing:

    off-road   arrested/5   escaped/5   stuck/5   nearest unit   seen%
      2.7 m        5            0          0          3 m        99
      8.7 m        5            0          0          9 m        99
     20.7 m        5            0          0         21 m        99
     32.6 m        0            0          5         33 m        94-99
     50.6 m        0            0          5         51 m        94-98
     80.6 m        0            0          5         81 m        91-97
    128.2 m        0            5          0        128 m         0-2

Two instruments at different levels, agreeing: my `arrest-band` placed one seed at nine distances
through the play harness, B drove five seeds to seven. **And B measured what I did not:** the band
objective is `null` for the whole 180 s, the escape clock RESETS 1-5 times over 240 s and the best
it ever reached was **4.7 s of the 34 s needed**, and the only cue is the star note cycling
`SEEN -> EVADING 34s -> EVADING 33s -> SEEN`, 21 distinct states in 180 s. So it is not merely
un-winnable, it is un-winnable with a countdown that visibly restarts and no objective text.

### #95 FIXED — the reset needs the player moving AND RECEDING, and the entry was stale
Shipped in `src/wanted.js`'s `_watchBust`, which carries the whole derivation. **This entry read
OPEN for the rest of the session and I started re-deriving it before grepping the module** — see
the audit note at the end of this file.

Re-measured against the current build, the playtester's own protocol: a 25 m circle steered from
the car's own `R_min(v)` so the SPEED is the variable and the position is held, 3 seeds, 150 s cap,
four stars re-armed whenever the level bled out:

    target km/h   mean   drift m   arrested/3   first bust s
        2.8        3.1      11        3/3       12.7 11.5 11.1
        4.8        5.2      72        3/3       105.2 15.0 15.0
        5.8        6.1      61        3/3        59.6 17.6 17.3
        8.6        8.8      53        3/3        44.9 13.0 12.2
       12.4       12.6      65        3/3        81.9 15.8 16.0
       19.9       20.1      76        3/3        53.2 47.5 53.2

**3 of 3 at every speed, where the entry measured 0 of 3 from 4.8 km/h up.** The drift column is
what says the circle held rather than the car escaping. Gated: `wanted-test`'s circling section
runs three speeds, and `mutation-sweep`'s `bust-sign` and `bust-sign-default` give it teeth.

And the module records that the OBVIOUS derivation was tried and refused: testing the speed against
`RUN_SPEED` (7 m/s) closes the exploit cleanly and takes a deliberate 2 s pause from x1.75 of the
clock's margin to **x0.94**, so the clock stops outlasting it. The sign was the right quantity and
the speed was never the wrong number.

#### THE ORIGINAL RECORD
### #95 (as filed) 4.8 km/h of forward motion makes you permanently un-arrestable (B#2)
Worse than the band, because it needs no distance at all. At 4★ **2.7 m off a road** — the spot
that arrests a parked car in 9.6 s — driving a 25 m circle so position is held within 50 m:

    mean 2.8 km/h   ARRESTED 3/3   (9.6 / 9.5 / 6.8 s)
    mean 4.8, 5.8, 6.7, 8.6, 12.4, 19.9 km/h   0/3 arrested, free the full 150 s

None escaped either, so it is a second stalemate and a more comfortable one. The whole pursuit is
beaten at walking pace without leaving the block. **B reversed itself twice getting here** — a
straight-line throttle measured POSITION (the car drove 259 m away) and a full-lock circle capped
the car at 1.5-2.5 km/h, under the threshold; only steering from the car's own `R_min(v)` isolates
speed. The mechanism is `_watchBust` reading smoothed `playerVel` against `SCENE_STOP_MS` = 1.0 m/s
= 3.6 km/h, with the smoothing putting the real boundary near 4 km/h.

### #96 MEASURED — the direction is forced, the NUMBER is not available, and the binding derivation is unmeasured
**`tools/wreck-cost.mjs`, plus a blind review of the proposal on a frozen copy.** The entry below
records three candidate levers and says of the third that "there is no derivation available for a
number between 0 and 1, and anything under 1 risks the dead end this project has already removed
twice". Both clauses needed testing against the modules. The modules answer the second and refuse
the first in a way neither the entry nor the review expected.

**THE RESPAWN POINT IS REFUSED BY ARITHMETIC, and the entry's objection had the sign backwards.**
It worried that respawning at the garage "would make a wreck far out of town brutal". Route (c) is
route (a) with the drive to the garage REMOVED: a player who wants a repair wrecks the car and is
delivered to the garage repaired, skipping the one cost the garage exists to impose. Measured over
11 routes, the wreck is the cheaper repair on 11 of 11 — it does not reduce the inversion, it
MAXIMISES it, and hands over a p50 57.3 s drive for nothing.

    wreck pt    to garage   (a) garage healthy   (b) wreck today   (c) respawn AT the garage
    p50            655 m          57.3 s              8.2 s            50.3 s of driving back

**THE DEAD END IS A PROPERTY OF `wrecked`, NOT OF `health` — so a derivation exists.**
`enginePower` returns 0 only `if (this.wrecked)`; otherwise it bottoms at 0.25, and its own comment
says why: "never to zero while the car lives, because a car that cannot move at all is a mission
failure the player cannot see coming and cannot do anything about". A respawn clears `wrecked` by
definition. And `fireHealth` 0.12 is a hard FLOOR: at or below it the fire latch re-wrecks the car
in `fireHealth/fireRate` = 3.0 s, an infinite loop.

**THREE REVIEW FINDINGS, ALL REPRODUCED HERE INDEPENDENTLY, and the first retires my own headline:**

- **`enginePower` is a function of `regions.front`, not of health.** At health 0.130: all-front
  gives 0.2500, all-rear 1.0000, all-left 1.0000 (with steerPull −0.2500), spread 1.0000. So three
  of four geometries at that health hand back a car at FULL power, and `wreck-cost`'s x1.70 drive
  penalty is the ONE corner that does not — a ceiling, not an estimate. (The review's median-wreck
  distribution, 0.5356 of power and x1.20, is theirs: my own attempt produced **1 wreck from 1,576
  full-throttle runs** and is not a sample.)
- **0.13 re-wrecks.** The band between "free by construction" (`freeDv` 2.2 m/s, FMVSS 581, which
  `src/roadpath.js` also derives its crawl floor from) and "the fire latches" is **0.394 m/s —
  1.4 km/h**, confirmed to 0.001 m/s. At 0.20 that band is 8.1 km/h, 5.7x wider.
- **The shipped follower stalls at exactly the power floor.** Vertex 1961 → garage, 1049 m,
  bisected: arrives at 0.30 (143.1 s), 0.35, 0.40, 0.50, 0.70 and 1.00 — and is **STUCK at index 5**
  at 0.25. `src/vehicle.js` states the dependency itself: `reverseMax` "has to stay well above
  src/roadpath.js's reverse manoeuvre, which backs out of an unreachable aim point at 0.35 of
  throttle", and a respawn at the floor quarters the other factor in that product.

**SO THE NUMBER IS NOT 0.13, AND IT IS NOT ESTABLISHED AT 0.20 EITHER.** Two derivations were
offered and only one holds:

    the POWER margin   enginePower 0.30 needs front <= 0.8167, so health >= 0.1833     HOLDS
    the CONTACT margin fireHealth + severityFor(worst contact on a garage drive)       UNMEASURED

      the review  56 routes, 115 contacts   max 4.137 m/s  ->  health >= 0.1852
      mine        40 routes,   5 contacts   max 8.489 m/s  ->  health >= 0.4768

**2.6x apart on the input and on the answer, and the contact margin is the BINDING one.** With five
samples p95, p99 and max are one reading, so mine cannot bound a tail; and neither is a human
driver — both are the shipped follower's own line, which traffic, police, props and a player all
exceed. 0.20 clears a worst contact of 4.463 m/s and **nothing establishes that 4.463 is the
worst.** That is the reason not to ship, and it is not a reason either the entry or the review had.

**And my first version of that measurement read 0.096 m/s over 148 contacts**, in the flattering
direction: it never set `vehicle.blockers`, so `_collideBody` never ran, the car drove THROUGH
every wall, and what it logged was frame-to-frame velocity change from friction — "148 of 148 free
by construction" over a car that was never in contact with anything.

**THE BLAST RADIUS IS ENUMERATED and it is large**, which is the other reason to stop. The review
found, with file:line: `district/main.js:784`'s `bustWatch` calls `respawnCar()`, so the ARREST and
the WRECK share one function and a change there silently gives an arrest a car-damage penalty it
was never designed to have; `wreckFor = 0` runs at `:649` BEFORE `damage.repair()` at `:651`, so a
partial repair that does not clear `wrecked` is an infinite 4 s respawn loop; three
`healthBelow: MISSION_FAIL_HEALTH` triggers fire at 0.12, so a car handed back at 0.13 fails the
flagship's last three stages on any contact over 1.4 km/h; and `mission-test:694-721`'s check
**stays green while its stated REASON becomes false** ("the car wrecks, and respawnCar() repairs
it"), which is this file's "a check that states a false reason reads as coverage for it".

**AND THE STRUCTURAL HOLE NOTHING MODELS: the garage refuses a wanted car.** Once the wreck stops
being a repair, a four-star player with a damaged car has no repair in the game — the wreck was
that escape hatch. That is a design decision rather than a number, and it is the first thing to
settle, not the last.

**One record inconsistency fixed while here:** #96 prices the wreck exit at **8.2 s** and
`tools/abort-cost.mjs:71` at **13.4 s** ("5 seeds, median"). Same exit, 1.63x apart, and the
proposal quoted the smaller one — which flatters the inversion it is arguing against. `wreck-cost`
labels its 8.2 s as round 11's figure and says it needs a browser and is not re-measured there.

#### The original record, kept verbatim

### #96 An arrest and a wreck are both a free full repair, and the garage is dominated (A#6, B#3)
Both reviewers, from opposite directions. B: car at health 0.511, 1★, stand still -> **health 1.000
in 17.1-22.1 s, 3 of 5 seeds**; three laps of crime -> stand still -> arrest gave 21.5 / 19.2 /
30.8 s, health 1.00 each time, no escalation. Arrest against wreck on the same mission: both abort,
both hold ~4 s, both return health 1.00 and 0 stars — and the wreck moves the car 25 m while the
arrest moves it **0 m**, so being arrested is marginally BETTER than being wrecked.

A priced the garage against destroying the car from one damage state: road distance to the garage
from 24 points spread over the district is min 190 / p25 395 / **median 576** / max 894 m, which is
18-68 s at 14 m/s plus the 4 s hold — **median ~49 s**, and one measured end to end was 55.4 s over
356 m. Destroying it: 8 points tried, 5 reached health 1.00 in **9.5 / 11.7 / 13.4 / 13.5 / 13.7 s,
median 13.4 s**, costing one `propertyDamage` and **0 stars**.

**13.4 s against 49 s — 3.7x, and never worse than the garage's best case.** The garage was built
so that destroying the car would not be the fastest repair (see above); measured, it is not
achieving that, and the arrest is a third route that is faster still and costs nothing.

Not fixed here because the cost is a DESIGN choice, not a derivation: there is no money system, so
the only currencies are time and wanted level. Recorded with both tables so the next round picks a
number against them rather than inventing one.

**SHARPENED BY ROUND 11, in the damning direction: the wreck is 8.2 s, not 13.4.** Measured from a
committed mid-job state — nearest building 23 m, one impact at 15.9 m/s, health 1.000 -> 0.000,
`propertyDamage`, **0 stars**, 4 s hold, replacement on a road 20 m away at health 1.000 — and
over 20 on-road sample points they wrecked at 16 of 20 within 90 s, **p50 6.0 s**. So the ratio is
not 3.7x, it is **6x against the garage's median 49 s**, and the four failures were their own
controller grinding along a wall below the free threshold rather than the game refusing.

Their isolated threshold table, one wall hit at `dirZ 1`, is the derivation a lever would need:

    dv m/s   km/h   health after ONE impact   wrecked
     2.2       8     1.0000                   false   (applied=false, free)
     8        29     0.6859                   false
    12        43     0.2612                   false
    14        50     0.0000                   TRUE
    22        79     0.0000                   TRUE

**And #97's measurement says why the wreck is free in heat terms BY DESIGN**, which is the half
this entry was missing: `propertyDamage` is floorless, `FLOORLESS_CAP` is 1, and the soft knee
asymptotes under it — a 110 km/h write-off charges 0.9000 and reads 0 stars, and two hits are a
star. So "costs one `propertyDamage` and 0 stars" is not an oversight to be patched at the crime
table; it is the shape #90 deliberately shipped, and a lever that files more heat for a wreck
re-opens #97's ladder.

**Three candidate levers, none derived, recorded so the next round does not re-derive them:**

- **The respawn POINT.** Today it is the nearest road, 20-25 m away. The garage is where cars get
  fixed, so respawning THERE is a derivation rather than a tuned number, and it prices the wreck
  at the drive back from the garage — which `#96`'s own table already measures at a median 576 m.
  It is also a large gameplay change and would make a wreck far out of town brutal.
- **The hold.** `WRECK_HOLD_S` is 4.0 and is `BUST_HOLD_S` — "one beat for the game has taken
  over", shared on purpose, with its own derivation against a measured 0.68 s stop-and-go floor.
  Lengthening it alone is a tuned constant AND would move the arrest, which is the wrong coupling.
- **The replacement's HEALTH.** Free today. There is no derivation available for a number between
  0 and 1, and anything under 1 risks the dead end this project has already removed twice (a
  wrecked car with no engine power and no way home).

**#106's fix removes the ABORT half of this and not the REPAIR half.** Handing a job back is 0 s
now, so destroying the car is no longer the cheapest way to decline — but it is still the cheapest
way to REPAIR, by 6x, and that is what is left of #96.

### #97 MEASURED and gated — the flatness is the FIRST hit, the inversion is real, and the obvious fix is refused by arithmetic
The entry below pairs "two gentle taps earn a star" against "one car-destroying impact earns
nothing" and both halves are real. What nobody had measured is the ladder, on the conversion the
GAME uses: `district/main.js`'s wall hook passes `(kmh / 3.6) * 1.15`, which is `normalDv`'s
`|vn| * (1 + e)` at the shipped restitution, so the charged delta-v is 15% above the arrival speed.

    km/h     dv   severity   scale     raw   charged  1 hit   hits to 1*  2*  3*
      10   3.19     0.0285   0.237  0.0712    0.0712     0*       21      36  50
      15   4.79     0.0962   0.802  0.2405    0.2405     0*        5       9  13
      20   6.39     0.1910   1.592  0.4775    0.4775     0*        3       5   7
      25   7.99     0.3129   2.607  0.7822    0.6804     0*        2       3   5
      30   9.58     0.4619   3.849  1.1546    0.7835     0*        2       3   4
      44+ 14.06     1.0000   8.333  2.5000    0.9000     0*        2       3   4

**Severity IS fully priced — 21 hits to a star at 10 km/h against 2 at 44 — and the flatness is
confined to the FIRST hit**, where every severity reads 0 stars. That is #103's shape in the
mirror: there the FLOOR replaces the charge at heat 0, here the CAP holds it under one star. The
same correction, for the second time in two entries: **vary the repetition as well as the
magnitude.**

**And the entry's label is off by 0.7 km/h, which matters because it sits on the switch.** Two hits
earn a star from **20.66 km/h** up, bisected on the module; at exactly 20.00 two hits give heat
0.9100 and 0 stars, three give 1.3875 and 1. So "two hits 3.04 s apart: heat 1.0320 = 1 star" is a
reading at about 20.7 km/h. The number is right and the label is not, which is this file's standing
note that a reviewer's observation outlives their arithmetic — arriving on a boundary where one
km/h changes the answer.

**The inversion is real and this is its size.** Swept over 5-200 km/h and 1-8 hits, in the quantity
a player watches:

    cheapest star    7 x  13 km/h   cost 0.0659 of the car   heat 1.0355   1*
    dearest 0 stars  1 x  44 km/h   cost 1.0000 of the car   heat 0.8730   0*   WRECKED

**15.2x more of the car can be destroyed for no stars than is needed to earn one, and the dearest
nothing is a WRECK at 44 km/h** — not the 138 km/h impact the entry names, which is the same 0.9000
and the same 0 stars. The pair above is stronger than the one reported and it is the one gated.

**WHY THE OBVIOUS FIX IS REFUSED, and it is arithmetic rather than taste.** `FLOORLESS_CAP` is
`min(every floor in the table)` = `hitAndRun.min` = 1, and one star is heat >= 1 — so **whether one
property-damage offence can make a player wanted is answered by a constant about leaving the
scene.** A knee that REACHES the cap instead of asymptoting would grant the star, and it must
compress `rawMax - k` of input into `cap - k` of output while starting at slope 1:

    crime              rawMax  rawMax-k  cap-k  mean slope   p    slope over the top tenth
    reckless            3.333     2.833   0.50     0.1765  5.67               3.80e-6
    propertyDamage      2.500     2.000   0.50     0.2500  4.00               2.50e-4
    civilianCollision   4.167     3.667   0.50     0.1364  7.33               6.33e-8
    brandish            5.000     4.500   0.50     0.1111  9.00               1.11e-9
    evading             1.250     0.750   0.50     0.6667  1.50               2.11e-1

So it buys the star by going flat exactly where #90 removed the flatness — the clip's defect in a
smooth wrapper. The asymptotic knee separates the top tenth by 5e-3 to 9e-3, also unreadable, but
ORDERED. **A severity-sensitive charge that reaches one star needs a bigger cap, not a different
shape**, and the crimes want different caps — propertyDamage 1.127, civilianCollision 1.068 — so
one shared constant cannot deliver it.

**And my own monotonicity scan said "not monotone" before I understood why.** It stepped the
reaching knee 20,000 times and reported three of five crimes non-monotone. The curve is strictly
increasing; it is numerically FLAT near the top, so consecutive samples came out bit-equal. The
quantisation artefact WAS the result — this file's "a metric whose answer is its own quantisation
reads as a result", for once pointing at something true.

**THE THIRD LEVER, and it is the one with no number yet.** `severityFor` measures damage to the
PLAYER'S car, and the offence is against the building. A 44 km/h impact writes off the player's car
and probably marks the wall; seven 13 km/h taps are seven separate incidents and barely scratch
either. Read that way the meter is not backwards at all — it counts offences, severity-weighted,
and a player's own loss is not a crime. Which of those two readings is right is a design decision
and it is not derivable from anything in the repo, so it is recorded rather than taken.

**And the ladder falsified a check in a different gate, which is most of what it was worth.**
`boot-check`'s garage arm clears the wanted level, breaks the car with one `dv: 7.5` wall impact
and asserted `stars > 0` — the host's impact-to-crime wire. That is unreachable: `dv 7.5` files
`propertyDamage`, charged **0.6336**, which is 0 stars by the arithmetic above. The check had been
passing on heat left by an earlier arm — the run-over arm charges `pedestrianHit`, which arms a
scene, and the garage arm's own teleport leaves it, filing `hitAndRun` whose floor is 1 — so on a
run where the run-over arm hit nobody it failed, naming a wire that was never broken. It asserts
HEAT now, split into two checks. **When you measure a ceiling, grep the gates for assertions that
sit above it.**

**Gated as `wanted-test` §f4**, 10 checks: the ladder never rises with speed, it spans 10x, the heat
after two hits rises strictly with speed, the 20.66 km/h switch is bisected off the module, and the
inversion pair is pinned as two KNOWN-BADs with a third check that neither arm is a zero. 287 -> 297
checks.

**Two probe errors on the way, both of which printed a clean table.** The first fed `impact()` the
ARRIVAL speed as the delta-v rather than `(kmh/3.6) * 1.15`, so every scale below the clamp came out
low and two 20 km/h taps read 0.69 of heat where the playtester measured 1.0320 — the disagreement
with their number is what found it. The second stepped the refractory out in ONE `update(2.51)`
call: `WantedSystem.update` clamps dt to `maxDt` 0.25 with a comment saying why, so the clock
advanced 0.25 s, every second hit came back `reason: 'refractory'`, and the table read **11 hits to
one star where the answer is 2** — with the heat sitting at a motionless 0.9000 and no decay, which
is the reassuring shape a measurement bug takes here.

### #97 (the original record) The escalation runs backwards at the top end (B#4)
13 controlled single impacts into a building, arrival speed measured: heat 0.1050 at 10 km/h rising
to **0.9000 from 44 km/h up**, and **stars 0 at every one of the 13** — including a 138 km/h
head-on that destroys the car. Two hits 3.04 s apart: heat 1.0320 = **1 star**; gaps 3.0-7.4 s all
give a star, 10.1 s does not.

So **two gentle taps costing 0.435 health earn a star and one car-destroying impact earns nothing.**
This is the soft knee's asymptote (recorded under #90 as "a 110 km/h write-off charges 0.9000 and
reads 0 stars") met from the outside, and B's pairing is what makes it indefensible rather than
merely odd. The lever is `propertyDamage`'s missing `min`, which #90 deliberately left alone.

**B's own reversal here is worth keeping:** its first arm hit the wall 8x at 20 km/h, read 0 stars
and heat decaying 0.5320 -> 0.0000, and it was about to file "buildings can never make you wanted".
The arm was reversing 25 m between hits, ~40 s, and `idleBleed` 0.09/s wins that race. **It is the
GAP that decides**, not the count.

### #98 RE-MEASURED — the crawl floor HOLDS, and the dip is the car undershooting it
The playtester's observation reproduces and their attribution does not. `roadpath.js`'s
`cornerSpeed()` floors the corner TARGET at 2.2 m/s and its comment calls the floor "not a fudge";
B measured the ACHIEVED speed at 101 of 601 frames under 1.0 m/s with a dead section reading
0,1,1,1,1 km/h. Those are two different quantities and only one of them is floored. Separated, over
10,800 frames of `followPath` from Five Points to the marina:

    targets under the 2.2 m/s crawl floor    0 of 10,800        the floor holds exactly
    achieved speed   min 0.01   p05 0.61   p50 19.99   max 21.12 m/s
    frames under 1.0 m/s                     8.4%
    worst CONTIGUOUS run under 1.0 m/s       3.38 s             against BUST_HOLD_S 4.0

So `cornerSpeed()` never asks for less than the crawl, and the car arrives slower than it was
asked to — a controller undershoot braking into a floored corner from 22 m/s, not a floor being
violated. **A module's own bookkeeping is not a measurement of the module**, and here the
bookkeeping was right.

Two consequences worth keeping apart:

- **The floor's stated PURPOSE is intact.** It exists so "a contact taken at the floor speed is
  free by construction", and a contact at 0.01 m/s is more free, not less. The undershoot is
  conservative for the thing the floor was derived for.
- **The bust interaction is real and marginal.** 3.38 s of continuous sub-1.0 m/s against a 4.0 s
  clock on this route; B measured 4 s on theirs, so it is route-dependent and sits either side of
  the threshold depending on which junction you take. My 8.4% against their 17% is the same
  phenomenon over a different course, not a disagreement.

Still open as a controller question — should the follower hold the crawl it asks for rather than
coasting under it — and NOT as the floor defect it was filed as. Note that #95's fix does not
close it: a car crawling through a junction is not receding from a parked unit either.

### #98 (original record) The game's own route follower hands a fleeing player to the police (B#5)
`followPath` leaving Five Points spends **101 of 601 frames (17%) under 1.0 m/s**, with a dead
section at t=11-15 s reading 0,1,1,1,1 km/h — **four continuous seconds against a `BUST_HOLD_S` of
4.0**. Identical at maxSpeed 20 and 30 m/s, so it is the geometry and not a cap. Fleeing at 4★ with
it: **arrested 2 of 3** (14.4 s / 21 m and 82.4 s / 771 m), escaped 1 of 3 — against parking out of
sight, which escaped **5 of 5** at 90.1 s. Driving away from the police is worse than parking.

### #99 FIXED — a `status` tenant yields the headline, and the entry was stale
Shipped in `src/wanted.js` (`status: true` on the crime-notice branch) and `src/hud.js`
(`composeBand` walks `BAND_ORDER` and lets a status tenant yield to anything below it). CLAUDE.md
carries the derivation at length, including why re-ranking `law` below `mission` would have fixed
the share and broken the bust countdown — "the one place the game says how to get out of an
arrest". The rule keys off what a line IS rather than where it sits, and `hud-cue`'s band ladder
reads the tenant list off `composeBand`'s own signature so a tenant added without a check is
reported as unexercised.

#### THE ORIGINAL RECORD
### #99 (as filed) The `law` tenant owns the headline during a mission, and on `ambush` it says the opposite (A#3)
Headline ownership while a stage was live, over two `shakedown` runs from the board with full crowd
and fleet (both PASSED, stage totals byte-identical): seed 1 mission 9.8 s / law 24.3 s, seed 5
9.4 / 24.7 — **law owns 71-72% of the first mission in the game.** Both runs knocked a pedestrian
down 4.2 s after the first objective appeared, driving the game's own route line at 15 m/s.

On the flagship it is worse than a share, it is a contradiction: parked on `ambush` at the 2 stars
the stage itself grants, with no crime, the band showed only `LOSE THEM` then `BUSTED IN — 4/3/2/1/0
s` and the mission was lost at **14.6 s**. `ambush` is the one stage with no waypoint, so stopping
to read the band is the natural move, and it is punished inside 15 s. In 3 of 5 flagship runs the
line read `STOP AT THE SCENE — 85 m` over `still on: LOSE THEM` for 6.43 / 8.32 / 14.00 s.

The `still on:` subtitle is doing the right thing. What inverts is the precedence, on the one stage
whose point is not to stop.

### #100 FIXED, BOTH HALVES — conscription (this entry) and handing a job back (#106)
The conscription half shipped in this entry's own round. The second half — "a mission you have
taken cannot be handed back" — was split out as #106 and is now fixed too: `Q` while stopped, with
the lever chosen by `tools/abort-cost.mjs` pricing every alternative in seconds rather than by
argument. So #100 is closed end to end.
Reproduced geometrically at HEAD and it is worse than reported. **Both** mission offer centres sit
essentially ON a road centreline:

    marlin-street   0.22 m from a centreline, ring radius 12 m -> a car on it crosses 24.0 m of ring
    shakedown       0.01 m from a centreline, ring radius 12 m -> a car on it crosses 24.0 m of ring

A measured the consequence: `driveTo(flagship)` from the spawn arrived in 52.2 s over 454 m and
**`shakedown` started at t~13.75 s**; the same route passes 1.4 m from shakedown's first objective
marker, so on arrival at the flagship the player is on shakedown's FINAL stage reading `NOW THE
MARINA — 500 m`, pointing 539 m back. 3 of 8 compass routes 400 m out pass inside the ring. Parked
dead on the flagship marker, 3.2 m inside a 12 m ring, for 30 s: `offer: null`, nothing starts,
because offers are only evaluated when nothing is running.

**And there is no way out:** 300 s parked mid-mission leaves `outcome running`, and no `look()`
field matches /abort|decline|cancel|abandon/. Only complete, wreck, or arrest. Cost of choosing the
flagship first: ~1,450 m of driving to reach a marker 455 m away.

**FIXED. Reproduced to the decimal first** — t 13.8 s, 11.56 m from a 12 m ring, **at 24 km/h**,
with the spawn 30.0 m from that ring — and the geometry is now a recorded number rather than an
unexamined fact: `mission-test` routes the spawn to each pickup and prints how close it passes to
every other, which reads **2.0 m from `shakedown`'s r12 pickup** on the way to the flagship and
331.1 m the other way. One crossing, in one direction, and it is unavoidable.

`MissionBoard.pickupAt(x, z, speed)` refuses above `stopMs`, which the HOST supplies as
`SCENE_STOP_MS` — **the same threshold, from the same module, that it already feeds the garage**,
whose own comment says a moving car is refused "so the garage is somewhere a player stops rather
than something they drive through on the way past". A mission pickup is the same shape as a garage
zone; it gets the same rule. A LEVEL and not a dwell, because taking a job takes no time, so the
stop is the whole deliberate act and `offerAt` stays a pure function of position.

    the 454 m trip to the flagship   before   shakedown starts at t 13.8 s, 24 km/h
                                     after    0 starts, 342 refused frames inside the ring
    arriving still rolling           37 km/h  -> "SHAKEDOWN / stop to start", nothing starts
    then braking to rest             0.90 s   -> starts, which is a brake curve and not a dwell

**The cue is what makes a level a player cannot see fair**, and `composeGarage`'s "stop here" is the
precedent it copies, down to the `ownSubtitle`. `composeOffer` is in src/mission.js rather than in
either host for the reason CLAUDE.md records twice: both hosts had built that line inline and it
was about to grow a second branch in two places.

**Three checks were restated, not loosened.** `playtest --selftest` §5b read "driving into the
marker starts the job" and was correct about the behaviour it was written for; arriving is now two
checks (rolling refuses, braking accepts) with the drive-through as the control, which is free
because `driveTo` leaves the car rolling. §13 of `mission-test` is the offline half: the threshold
AT the boundary rather than either side of it, the `stopMs` fallback against `SCENE_STOP_MS` the way
`damage-test` checks the garage's, and four shapes of missing `speed` throwing rather than guessing.

All four mutation rows caught, run one at a time on a clean tree:

    pickup-moving         caught by  mission-test playtest
    pickup-speed-default  caught by  mission-test              behaviour-preserving for both hosts
    offer-cue             caught by  mission-test playtest
    pickup-stopms-copy    caught by  mission-test              invisible to every behavioural arm

**The remaining half is FIXED too.** See #106 below: Q while stopped hands the job back, and the
lever was chosen by pricing every alternative in seconds rather than by argument.

### #101 FIXED — a stage with a clock and no destination shows the clock, and the entry was stale
Shipped in `src/mission.js`'s `hud()`: an objective takes `{ text, distance, unit: 's' }` when the
stage has a `timeLimit` and no reachable destination. **Exactly one stage in the game is that
shape** — `marlin-street`'s `ambush`, 240 s, no marker and no reach trigger, because what it asks
for is an evasion rather than an arrival — so only `ambush` changes. Distance still WINS where a
stage has both (`dropHot` has 300 s and a marker), since how far you have to go is the actionable
number and the clock is pressure.

`unit: 's'` is not optional and CLAUDE.md records why: `objectiveLine` defaults to metres, and the
bust countdown once shipped with a dropped unit that read "3 m" for a 3 s countdown. Gated in
`mission-test` §12, whose two `mutation-sweep` rows (`stage-clock`, `stage-clock-unit`) are caught
by CHECKS rather than by a throw.

#### THE ORIGINAL RECORD
### #101 (as filed) `ambush`'s 240 s clock has no representation, and expires into a stage nothing reached (A#4)
`secondsLeft` is 237.933 at entry. Over 237.9 s of running it down the band showed two line
families — `mission: LOSE THEM` and `law: PROPERTY DAMAGE` — and **no countdown and no number**.
The only moving `look()` field is `wantedNote`, which is about the police, not the clock. It does
expire and `dropHot` works (1 of 3 seeds reached it, at 237.9 s, band `DELIVER THE PARCEL — THEY ARE
STILL BEHIND YOU — 241 m` / `No more time. Get it to the marina.`) — so the objective changes under
the player saying "No more time" on a deadline never shown.

### #102 FIXED — the fence line is signed on the nose, and the entry was stale
Shipped in `src/blockers.js`: `subtitle: f.noseOut ? 'reverse' : 'drive'`, composed in ONE place
where it had been inline in both hosts. A nose still pointing out of the district is told to
reverse, because forward is refused; a nose already pointing home is told to drive. That is the
control the entry measured at **210.9 m home** against 0.1 m for the one the band used to name.

The refusal itself was fixed in the same family of rounds and CLAUDE.md records both wrong versions
— a barrier that refused all power stranded the car 786 m out, and a brake ramped on DEPTH rather
than on the velocity's SIGN moved it 0.1 m in thirty seconds of full throttle pointing at town.

#### THE ORIGINAL RECORD
### #102 (as filed) The fence band names the one control that does not work (B#9)
34.0 m out, at rest, 30 s of full throttle, **wheel straight**: nose-off 0-89 deg -> 0.1 m;
91 deg -> 1.1 m; 100 deg -> 11.4 m; 135 deg -> 135.2 m at 105 km/h; 180 deg -> 162.7 m. **Full lock:
every angle including 180 deg -> under 7.7 m.** Reverse straight -> **210.9 m home**.

So the fence does NOT strand you — B could not get stuck, which is the thing the last round fixed —
but nothing forward works until the nose is past 90 deg, and you cannot get the nose past 90 deg by
driving forward. The only exit is reverse, and the band reads `TURN BACK` / `the district ends here —
34 m out` while the wedged tenant one priority away already knows the word: `THE CAR IS WEDGED` /
`reverse`. **B reversed itself here too** — its first sweep used full lock at every angle, read
under 0.4 m everywhere, and had written "the fence cannot be driven out of at any forward angle".

### #103 Every pedestrian strike up to 59 km/h is the same one star (B#7) — NARROWED to the FIRST strike, and gated
Single victim isolated: 23.7 / 43.5 / 51.7 / 58.8 km/h all file `pedestrianHit` at heat **exactly
1.0000, 1 star**, while `pedCrimeScale` rises **0.0169 -> 0.3328, x19.7**. 67.7 km/h -> fatal, 2★.
97.9 km/h -> 3★. The `min: 1` floor hides the whole graduated range until the scale passes 0.5
(~62 km/h), so what a player sees is a step function: no-hit -> 1 star -> fatal at 62-68 km/h.

Same shape for a civilian car (B#8): 20 -> 110 km/h gives heat 0.2280 -> 0.9400 and **stars 0 at all
seven**, with your own car at health 0.000 by 70. The route to a star is leaving the scene — and
that is **the best-communicated mechanic either reviewer found**: `STOP AT THE SCENE — 84 m` /
`leaving is a second offence`, then `STOPPED AT THE SCENE` / `an arrest will not cost the job`;
stop 60 s -> 0 stars, no arrest, 2 of 2.

**Every number above reproduces, and the entry isolated the one case where the floor wins.** The
ladder nobody had looked at:

    km/h    scale     raw   strikes to 2*   heat after 2 strikes
    10     0.0049  0.0099        >60              1.010
    23.7   0.0169  0.0337         31              1.034
    43.5   0.0962  0.1923          7              1.192
    51.7   0.1911  0.3822          4              1.382
    58.8   0.3335  0.6671          3              1.667
    67.7   0.6167  1.2334          2              2.467
    76.7   1.0009  2.0018          1              4.004   pedestrianKilled, min 2

**So the flatness is the FIRST strike only, and from the second on speed is fully priced over a
31-to-1 range.** Same for the clock: one strike then stand still clears in **26.1 s at 10 km/h and
26.1 s at 58.8**, and 49.9 s for a kill. The mechanism is `max(heat + delta, c.min)` — at heat 0
the floor REPLACES the charge rather than lifting it — and the boundary is where `c.heat * scale`
overtakes `min`, **derived by scanning the module at 64.5 km/h, scale 0.500**. The entry's band
stops at 58.8, just under it, and `src/wanted.js`'s own comment already said "every scale under 0.5
comes back out as one star".

**Gated as `wanted-test` §f3**, because nothing in the repo asserted that a faster strike is worse:
`damage-test` asserts `pedCrimeScale` is monotonic in speed, which is the INPUT. Ten checks — the
ladder never rising with speed, a 10x span, the second strike's heat strictly rising, and the
first-strike flatness as KNOWN-BADs with the derived boundary on either side. Two mutation rows on
the one line that does it: `heat-no-stack` (caught, `wanted-test`) and `heat-floor-lift` (caught,
`wanted-test damage-test`).

**The obvious lever was measured and NOT taken.** `max(heat, c.min) + delta` — the floor lifting the
charge instead of replacing it — does make the first strike graduate: 1.034 / 1.192 / 1.382 / 1.667
where today all four are 1.0000. It over-charges at the top, and by construction:
`pedestrianKilled`'s `min` is 2 and its charge AT the fatality switch is 2.0018 *because the table
was built so the two meet there*, so lifting one by the other makes **one kill four stars where the
table says two**. It is kept as a mutation row with that reasoning in its own `why`.

**What is still open is narrower: should the first strike graduate at all, and in which quantity?**
Stars cannot, without crossing "two stars is the police having found you: two offences, or one
kill". Heat cannot, for the reason above. The one term that can is **`cool`** — `evadeRequired()` is
`tune().cooldown + this.cool`, which the HUD shows as "EVADING 34s", and `this.cool += c.cool` adds
a flat **8 s for `pedestrianHit` at any speed**. Scaling it by the same `scale` the charge uses adds
0.04 s at 10 km/h, which is nothing for a real offence, and any floor under that is a number nobody
has measured. So: a measurement, not a patch, until somebody decides whether a player should feel
the difference on their first contact.

### #108 FIXED — the clamp asked a greedy router for a global minimum, and the entry's own diagnosis was wrong
#89's admission beyond the officer's reach was `near.d <= bestApproach(target)`, the network's own
minimum, exactly. `PursuitUnits._chooseNext` descends the distance from an option's **far
endpoint** to the target; `bestApproach` minimises an edge's **closest approach**. Two different
functions, so the minimising edge is often one no unit will ever drive — and the condition cannot
be satisfied by any unit at those spots.

Walking the router itself, no sim, from 24 start states at 516 clear spots 30-140 m off a road:

    the router reaches a minimising edge     319 of 516   62%
    it never does                            197 of 516   38%
    and where it does not, the closest edge it CAN reach is
      p50 31.71 m further than the network's own, p90 153.97, max 190.02

`reachRadius` is 28 m, so **no tolerance of the form `best + reach` rescues even half of that** —
which is what killed the first candidate fix, written before the measurement.

**Two more mechanisms, and all three read as the same symptom.** Where the minimum sits at an
edge's far ENDPOINT, the clamp fires on the one frame that also triggers the reroute, which clears
`stopped` — traced at 730 and 1,460 unit-frames on a minimising edge with the approach clause true
in 1 and 2 of them. The reroute comment's claim that a unit "re-holds on the new edge at t = 0" is
true INSIDE the reach, where the admission is a radius both edges satisfy, and was false outside
it. And `_closestOn` is **not bit-identical in the two directions**: it reverses the point list for
a backward unit, so over 88 targets x 935 edges the two reads differ in 0.23% of pairs by up to
2.274e-13 m, and on a MINIMISING edge the backward read exceeded the forward minimum in 5 of 89
cases. A few ULPs decided whether a player could be arrested. `bestApproach`'s own comment claimed
that identity "by construction"; the claim is corrected in place rather than deleted, because
"true in exact arithmetic" and "bit-identical" are different sentences and only one is about the
code.

**The fix is the quantity, not a bound.** `_localBest(u, target)` is the best approach among the
edges the unit may take next — `_chooseNext`'s own option set, which both now take from
`_optionsAt` rather than copying the filter. The guard stays global, because "can the roads reach
the player at all" genuinely is a global question. Two questions, two quantities.

    admission                        arrested       p50      newly   lost
    global, `near.d <= best`         45 of 107    16.5 s         -      -
    local                           100 of 107    25.0 s        55      0
    local AND the walk is clear     101 of 107    25.5 s        56      0
    the officer can walk the line   101 of 107                         <- the ceiling

107 clear spots 35-110 m off a road, 90 s stationary at four stars. **Not one spot regressed.** The
ceiling is `_footPathClear` from the stop point, measured on its own, and it is the one term here
that is not a defect — a player with a building between them is not being held by anybody.

**The walk is in the admission for a CUE, not for that one spot.** Without it, 27% of stopped
unit-frames are a car that has pulled up with no officer able to reach the player (stop 63.7%
against held 46.8%). A unit stopping is the only signal this game gives that an arrest is
beginning, so a build where it means nothing a quarter of the time lies to the player. With it the
two coincide at 50.9% and 50.9%, by construction.

**What it costs is 6.5 s on the median arrest that already worked** — 5 faster, 29 slower, worst
+30.5 s, measured on the arm that ships — which is `arrestSeconds` pricing a longer walk. `arrest-band` disagrees in SIGN and the
two reconcile, which is the useful part:

    placed   #89 held  closest  ended      #108 held  closest  ended
       0 m        1      7.9     31 s          1       7.9      31 s   <- inside the reach,
      15 m        1     22.8     30 s          1      22.8      30 s      byte-identical
      30 m        1     37.6     37 s          5      82.6      13 s
      45 m        1     52.5     46 s          5      97.5      16 s
      60 m        2     67.3     45 s          5      80.7      12 s
      90 m        2     97.1     46 s          6     110.4      16 s
     130 m        2    136.6     28 s          6     136.6      28 s
     180 m        3    185.8     33 s          6     199.7      35 s
     260 m        0      n/a    240 s          0       n/a     240 s   escaped, both

The `closest` column got BIGGER and the arrest got FASTER, because units now stop sooner instead of
driving past: the global rule eventually put ONE unit at 37.6 m after ~31 s of milling, the local
rule puts FIVE at ~82 m within 2 s, and the clock is `arrestSeconds` of the NEAREST HELD one. So
the grid's +6.5 s and the band's -25 s are the same mechanism measured where the two terms rank
differently, and the 0 m and 15 m rows being byte-identical is the guard's promise confirmed by a
second tool.

**`pursuit-test` 36 -> 48 checks, and the bound that caught the move was restated rather than
loosened.** "A holding unit is inside the reach OR at the closest the network gets" failed at a
worst excess of **82.949 m against a 1.400 m bound** the moment the admission went local. It is
now the same bound per unit, computed from `district` by the gate's own `approachTo`/`optionsTo`
rather than by the module whose rule it judges, with the dead-end frames (no bound, correctly)
counted and printed. Inside the reach the per-unit traces are **BIT-IDENTICAL** with the clause
disabled over 402,485 characters, with a separate check that those traces are not empty of the
state being compared. Six mutation rows: two repointed (their `find` strings went stale in this
commit) and four added, including `arrest-eps` with its own gap written into its `why`.

### #108 (the original record) The two hosts disagree about how sticky a long arrest hold is — REFUTED
Kept because the refutation is the lesson. The entry below was filed off a real observation —
`boot-check`'s arm latched the right clock at 57.4 m and advanced it 0.145 s over 103 frames — and
every candidate cause in it is wrong:

    boot-check's spot, run through tools/playtest.mjs   busts 0, held on 0 of 480 steps
    arrest-band's 60 m row, same harness                busts 1, held on 17 of 31 steps

**The two hosts agree. The SPOT differs**, and 57.8 m against 59.2 m of road distance is not the
variable — the local topology is. So "the likely fix is to make the hold sticky once armed" was
aimed at the wrong flag entirely: `u.held` never flickered. Of 363 stopped unit-frames at that
spot, `held` equalled the foot-path test in 363, with 0 stopped-and-not-held and 0 refused walks.
`u.stopped` was the variable and it was never set, because the admission demanded a minimum the
router could not reach.

Two things to carry. **When one host works and another does not, run the SAME spot through both
before believing the hosts differ** — one `Session` reproduced boot-check's failure in playtest and
disposed of the whole entry in a minute. And the first probe I wrote after that measured the GAP
between the best and second-best edge approach, on a story about ties, and the data came back
inverted: the two spots that never arrested had a 0.50 m mean gap against 15.68 m for the eight
that did. A candidate fix was already drafted on that premise. **A sweep that confounds two columns
cannot name either**: the failing pair's mean road distance was 63.3 m against 49.8 for the rest,
and ten spots cannot separate the two — an arrested spot sat at 67.9 m and a failing one at 54.6.
The measurement that settled it took the physics out altogether and walked the router.

**The entry as it was filed, kept verbatim below**, because the observation in it is sound and only
the diagnosis is not — and because a wrong entry that was corrected is more use to the next round
than a deleted one.

Found while gating #89's fix, and it is the one thing that round could not close. The change is
correct in both hosts — the clock the page latches is right to 7 ms — and the two differ in whether
it ever RUNS OUT.

    tools/playtest.mjs, via arrest-band   busts at 37, 53, 68, 97, 137 and 186 m in 28 to 46 s
    district/main.js, via boot-check      latches 8.205 s at 57.4 m, then advances 0.145 s
                                          over 103 rendered frames and never fires

The latch is provably right: the page's own `bustNeeds` reads **8.208 s** against the gate's
independently computed `arrestSeconds(57.408 m)` = **8.201 s**, with `bustNoWalk` not moving, so the
host computed and passed the walk. `bestApproach` reads **57.464** against `roadDistance`'s
**57.408** — two walks of the same network. Everything about the wire checks out.

What does not is the HOLD. `_watchBust` resets `bustFor` on any frame where `player.held` is false,
and `u.held` is `u.stopped && (near.d <= holdRadius || _footPathClear(...))` — so over a 57 m walk
the straight-line foot test flickers as the clamp point shifts, and the clock restarts every few
frames. **This is a class CLAUDE.md already records, in this module**: "The condition `u.t <=
near.t` was a strict ratchet ... `held` was true for exactly TWO frames at a time. Once sticky, six
variants of one scenario all bust at 16 s."

Ruled out, each by measurement rather than by argument:

- **The car moving.** Drift 0.05 m over the whole window, still 57.4 m from a road.
- **The spot having no clear walk.** The gate now samples `clearAt` along the line from the car to
  its nearest road point before committing to a spot, at the module's own predicate, and the same
  spot is chosen.
- **`clearAt` missing in one host.** Both pass it — `district/main.js:1156` and
  `tools/playtest.mjs:271` — so the foot test is live in both and this is not playtest measuring a
  world without walls.
- **The sim-loop placement.** `wantedBridge.update` is inside `district/main.js`'s `timeScale`
  loop, at relative depth 1 from the `for (let s = 0; s < timeScale; s++)`, so the clock should
  advance `timeScale * dt` a frame and the slow advance is resets, not placement.

**The likely fix is to make the hold sticky once armed** — WRONG, see the measurement above: the
hold never flickered and `u.stopped` was never set in the first place — the way `u.stopped` already is — an
officer who has got out and started walking does not get back in because a wall briefly intersects
a straight line. That is a pursuit change with a gate to write, and `mutation-sweep` would need a
row proving the stickiness cannot become "held for ever", which is the defect the ratchet was
guarding against in the first place.

`boot-check`'s arm asserts the wire and PRINTS the rate rather than asserting the completion, with
a comment saying why: a check that cannot pass reliably reads as a defect in whatever ran last.

### #107 PRICED AND REFUSED — the limit already exists, and filing `reckless` against it is a star every 18 s
**CLOSED BY MEASUREMENT, `tools/speed-limit.mjs`.** The entry below asked "should this district have
a speed limit", called the three candidate derivations unmeasured, and argued for one on the grounds
that `reckless` "never on its own makes you wanted". **Both of those are wrong, and the second one
is the answer.**

**The limit already exists.** `src/traffic.js:653` `_speedLimit(edgeIdx)` is a DECLARED limit per
road class, keyed off the baked graph's own `r` field, shipped since the fleet was:

    limit      km/h    edges   metres   share of network   classes
    15.5 m/s   55.8       79     6,061        13.7%        primary
    12.5 m/s   45.0      270     9,596        21.8%        tertiary, secondary
     9.0 m/s   32.4      233    11,566        26.2%        residential
     6.5 m/s   23.4      353    16,887        38.3%        service

So the entry's candidate 1 — "the traffic fleet's own distribution ... src/traffic.js owns it" —
understates it: the module does not merely have a distribution to be measured, it has a number the
district declares. Nothing has to be invented. **And `damage-test`'s pin said in as many words
"reckless driving, which has no speed limit to break", which was false for as long as it was
written** — corrected in place, with the reason the refusal still stands.

**The entry's premise is also false, and that is the whole of the refusal.** `FLOORLESS_CAP`'s soft
knee bounds each DELTA at 1; `reportCrime` does `max(heat + delta, c.min)`, which does not bound the
TOTAL at all:

    one reckless charge at scale 1      0.4000 of heat, 0 stars        the entry is right
    continuous charging                 ONE STAR at 6.1 s, heat 1.0920
    60 s of it                          heat 5.9900, five stars

**AND THE GATE FOR THAT ALREADY EXISTED, which is the cheaper half of this round and a correction
to the first version of this entry.** `wanted-test` §2 is titled "minor crimes accumulate" and has
asserted, BY NAME, since it was written:

    check('two reckless events are still zero stars', trace[1].stars === 0)
    check('three reckless events make one star',      trace[2].stars === 1)

So the entry argued from a premise a committed check refutes by name, and one `grep` for the crime's
name in `tools/` would have found it — the same command this file already prescribes under "a gate
that already priced a refusal is the thing to grep for before filing it again", which is how the
`damage-test` pin was found in the first place. **A grep that settles a refusal settles a premise
too.** I wrote the falsification up as a new measurement before running the sweep row that told me
otherwise; what this round actually adds is the break-even scale, the declared limit's per-class
table, and the price.

**The price, two protocols on one denominator.** The shipped follower on the shipped vehicle, 8
cross-district routes, 12,298 m, each sample scored against the limit of the road it is ON:

    planar speed                         p50 74.1   p90 76.3   max 76.3 km/h
    OVER its road's declared limit       79.5% of 7,506 samples
    excess when over                     p50 31.3   p90 43.9   max 52.9 km/h
    as a ratio of the limit              p50 x1.70  p90 x2.59  max x3.26

and the fleet, by a second protocol, over 5,969 car-samples:

    fleet speed                          p50 30.4   p90 45.8   max 62.2 km/h
    against its own road's limit         p50 x0.90  p90 x1.05  max x1.15   <- its jitter ceiling
    over the limit                       21.8% of car-samples

**The max of x1.15 is the by-construction check that validates the denominator**: `car.limit` is
`_speedLimit(e) * (0.85 + r * 0.3)`, so a correct reading cannot exceed x1.15 and does not. A
mis-keyed limit lookup is the one way this measurement could be wrong without looking wrong, and
that number rules it out. **So the declared limit IS this district's normal, the fleet obeys it, and
the player is the anomaly.** (The playtester's quoted p50 36 / p90 52 / max 64 reproduces at
30.4 / 45.8 / 62.2 — reproduce before quoting.)

**The decisive number is the BREAK-EVEN SCALE, 0.141.** `idleBleed` is 0.09 heat/s GATED on
`idleGrace` (2.5 s), so at `reckless`'s 3 s refractory it is live 16.7% of the time and sheds
0.0150/s. Bisected off the module, a charge under scale 0.141 can never reach one star however long
you speed. Both natural scale rules land 5-6x above it:

    excess / limit     median scale 0.696   p90 1.590   15.9 charges/min   ~1 star in 18 s
    excess / 10 m/s    median scale 0.868   p90 1.220   15.9 charges/min   ~1 star in 18 s

**And the tolerance degenerates.** The multiplier on the declared limit that would charge only the
worst 5% is x3.23 and the worst 1% is x3.26, against a measured MAXIMUM of x3.26 — past about x2.6
the tolerance is reading the autopilot's own 79.2 km/h cap rather than any property of the roads.
There is no multiplier that charges the worst few percent without charging almost nothing.

**So: a priced refusal, and its reason has moved.** It is not "there is no limit to break" — there
is one, derivable, per road class. It is that **`reckless` above the break-even is a punishment and
below it is a cue with no consequence**, and the thing this district is missing is the cue, not the
crime. Filing it needs a scale that stays under 0.141 by construction, which makes it a HUD
affordance rather than an entry in the crime table.

**One limitation stated rather than buried.** The follower is not a player: `followPath` caps at
22 m/s = 79.2 km/h and the car will do 140, so 79.5% is a FLOOR on what a human would earn, not an
estimate of it. The refusal only gets stronger if a human is faster.

`tools/speed-limit.mjs --selftest` is 10 checks in 1.3 s and is on the offline gate list and
`mutation-sweep`'s. Two rows, and **running them is what corrected the paragraph above**:

    bleed-ungated      caught by wanted-test AND speed-limit --selftest
    speed-limit-flat   caught by speed-limit --selftest ALONE

`bleed-ungated` removes the `idleGrace` gate, which moves the break-even 6x — and `wanted-test`
catches it with six failures, one of them named "heat holds during the grace window", a check on
that exact gate. So the new gate is a second reading of an already-gated quantity there, not the
only one, and the row's own comment said the opposite until the sweep ran. `speed-limit-flat` makes
every road a primary and is the row that earns the gate: invisible to `traffic-selftest`, because
the fleet still drives, still holds its lane, and its cars still never exceed their own x1.15
jitter ceiling — that ceiling being relative to whatever the limit returns.

**Two wrong instruments on the way, both of which printed a reassuring number, recorded in the
tool's own header:** a "net of bleed" column computed as `gross - idleBleed` that read -0.0567
heat/s beside a module-measured "1 star at 60.4 s" — a negative net cannot reach a star, and the
arithmetic column was the wrong model of a gated bleed; and percentiles of `cornerSpeed(local
radius)` over all 1,452 interior course points reading p50 110 km/h, p90 1,474, max 10,458, which
are the straights. A third read 0 car-samples and a NaN percentile because it put the player at
(1e6, 1e6) and `_spawn` rejects a start outside 70-260 m of the target.

#### The original record, kept verbatim

### #107 `reckless` is unfiled, and it is a PRICED REFUSAL rather than an oversight — the open question is a speed limit
B's observation is exact and reproduces: `reckless` (heat 0.40, cool 2, refractory 3.0, **no `min`**)
has been in `CRIMES` since the table was written, and **120 s at a top speed of 94 km/h with 40 swerve
and handbrake events files 0 crimes**. `grep` over `district/`, `src/` and `tools/` finds no
`reportCrime('reckless')` at all; `wanted-test` exercises the row directly and is its only caller.

**And their diagnosis is already answered in the repo, which I nearly filed over.** `damage-test`
counts the orphans, prints them, and PINS the count:

> HOW MANY CRIMES NOTHING NAMES. It was ten of sixteen; `hitAndRun` has since been wired, because it
> was the only one of the ten whose every input already existed. **The remaining nine are a priced
> refusal, not an oversight**: the systems that would file them do not exist. Weapons, theft, police
> on foot, restricted zones, the pursuit layer's own `evading`, and **reckless driving, which has no
> speed limit to break**. The count is pinned so adding a crime without a reporter is visible in the
> diff.

So this is not CLAUDE.md's "a system that is never switched on is not a feature" — it is the opposite
shape, a refusal that was measured, written down and gated. The first draft of this entry said
otherwise and was wrong; the check that corrected it is the one in `damage-test` doing its job.

**The real open question is therefore not "wire `reckless`" but "should this district have a speed
limit".** That is a design decision, and the reason it is worth putting is that `reckless` is
floorless: it accumulates through the soft knee and never on its own makes you wanted, which is
exactly "not enough to make you wanted" and exactly the graduation #103 asks for and cannot get from
stars or heat.

Candidates for a DERIVED limit, none measured:

- **The traffic fleet's own distribution.** A playtester measured the fleet at a median 36 km/h, 90th
  52, max 64; 94 km/h is 1.5x its maximum. That is a measurable "normal" rather than a picked number,
  and `src/traffic.js` owns it.
- **Off the carriageway.** `ROUTE_LANE_M` and the road index already answer "is the car on the road",
  and #104's knockdown classifier uses exactly that distance. Driving on the pavement needs no new
  quantity at all and is not a speed limit.
- **Near-misses.** `peds` already reports contacts; passing within a body width at speed is the same
  data one step earlier.

Not started: it is a new mechanic rather than a fix, and `damage-test`'s pin means adding it is a
visible, deliberate act rather than something a round can drift into.

### #104 MEASURED — lane keeping is not the defect; 82% of it is corners the car cannot turn
**`tools/lane-keep.mjs`.** The entry below ruled out the crowd, the contact test and the router,
and concluded "it is `followPath` leaving its own lane", leaving lane keeping as the open item.
**Nothing had measured the cross-track error.** Measured, against the lane the follower is actually
tracking, over the shipped 3,264 m tour with body collision on:

    the car's CENTRE from its own lane   p50 0.578  p90 2.715  p99 4.004  max 4.411 m

and split by whether the course asked for a corner the car can take — `R_min(v) = 8.446 + 0.2826 v`,
which `roadpath-test` re-measures against `src/vehicle.js`:

    the course was TIGHTER than the car can turn   1582 samples  p50 1.266  p90 3.052   body past the lane 26.0%
    the course was within the car's envelope       1387 samples  p50 0.089  p90 1.298   body past the lane  6.4%

**411 of the 500 samples that put the body past the lane — 82% — are at corners the car physically
cannot follow. On course it can follow, the follower holds its lane to 9 cm at the median.** So the
lever is the course's corner geometry, not the controller, and CLAUDE.md already records why those
corners exist ("a graph junction is a point and a right-angle turn across it reads as 2 m") and
already derives the crawl floor as the response to them. The worst single sample is at a course
point of **R 3.7 m** at 23.5 km/h — less than half the car's standstill minimum.

**AND MORE SMOOTHING IS REFUSED, WITH A NUMBER.** `tour()` takes `smoothPasses` and ships 2:

    passes      0     1     2     3     5     8    12
    under    4.3%  4.4%  4.9%  4.7%  4.4%  4.4%  4.4%     of course points under R_min(0)
    p10 R     5.9   7.0   7.4   7.2   7.1   7.6   7.1  m
    blocked     0     0     0     0     0     0     0     points where the CAR BODY does not fit

Saturated, and **the shipped value is the worst of the seven.** Smoothing pins its endpoints and
redistributes a turn rather than widening it, so it cannot manufacture a radius the graph does not
have — it lifts the p10 corner from 5.9 to 7.4 m while pushing a few more points just under the
threshold, and 7.4 m is still under the car's 8.45 m minimum. It costs nothing in clearance (0
body-blocked points at every pass count), so the refusal is not a trade: it simply does not work.

**TWO INSTRUMENT ERRORS ON THE WAY, and the second is #104's own defect recurring inside the probe
written for it:**

- **A windowed nearest-point search snaps.** The first version searched ±60 points at 4 m spacing —
  ±240 m of course — and CLAUDE.md's "nine ways" #6 records a 180 m jump from exactly that wherever
  a route passes near itself. A snap UNDER-reports, which is the flattering direction. §0 now runs
  a ±8 window beside the wide one: they agree to 1 cm on **98.3%** of samples and the tight one
  reads marginally larger, so no snap is in play and the error stands.
- **Banding by the MATCHED point credits a straight with the exit of the corner before it.**
  Cross-track error at a point is caused by the geometry leading INTO it, so a car still wide from
  a junction is sampled where the matched point has become a straight:

        straight (R > 200 m)   by the matched point    p50 0.222   p90 1.893   max 4.349
                               by the preceding 40 m   p50 0.054   p90 0.815

  **That is #104's own classifier defect** — a threshold applied to the wrong body, which the entry
  below records as having inverted its own conclusion — and it is what made the straights look as
  though they had a tracking problem. The gate asserts the disagreement so the honest banding
  cannot be quietly dropped.

**And the two fractions are DIFFERENT QUANTITIES**, worth separating because they will otherwise be
quoted interchangeably: **4.4% of course POINTS** turn tighter than the car's standstill minimum,
while **53.3% of driven SAMPLES** sit within 40 m downstream of a corner tighter than the car's
envelope at its then-speed. The second is larger because one tight point taints the ten behind it
and because `R_min(v)` grows with speed — 8.45 m at rest, 12.37 at 50 km/h. The first is a property
of the course; the second is why the error is spread far wider than the tight points are.

**What is left, and where it belongs.** The residual on achievable course is 6.4% of samples with
the body edge past the lane at a p50 of 0.089 m, which is a real but small lane-keeping component.
The large half is the router emitting corners under the car's turning circle, and fixing that means
rounding junction turns to `R_min` — a change to `tour()` that moves what `route-drive` and
`drive-through` measure, so it needs a fresh baseline and belongs with **#64** exactly as the entry
below already said. (Done as **#61**, after #64 moved the baseline: tour points under `R_min(0)` 36 of
816 -> 4 of 801, and lane-keep's forced band p90 2.778 -> 0.958 m.) `lane-keep --selftest` is 10 checks in 4.1 s, on the offline gate list and `mutation-sweep`'s,
with the smoothing refusal gated so the next round does not re-derive it.

**And the gate did not catch the mutation it was written next to, until it was run.** The first
version's checks were all RELATIONSHIPS — the forced band is worse than the achievable one, the
matched-point banding reads worse than the honest one — and `mutation-sweep`'s `corner-now`
(removing the corner-speed ceiling, so the car floors the throttle at full lock) makes every one of
them hold HARDER. Swept, it came back `roadpath-test route-drive playtest` and not `lane-keep`.
Measured both ways:

    forced band p90              3.052 shipped    7.065 under corner-now   x2.3
    forced band max              4.411            8.802                    x2.0
    forced, body past the lane   25.9%            42.1%
    ACHIEVABLE band p90          1.187            1.169                    unmoved
    achievable, body past lane   6.5%             6.5%     88 of ~1361 BOTH times

**The achievable half being byte-for-byte unmoved is the crawl-floor argument from the other
side**: the corner-speed ceiling is what holds the car near its lane at corners it cannot
geometrically make, and it does nothing where the course is followable. The seventh check bounds
the forced band's p90 at 5.0 — picked, in the middle of a measured 2.3x gap with nothing in
between, on a drive that reproduces p90 3.051808 to six decimals across runs because it carries no
RNG at all. It FAILs at 7.065 and PASSes at 3.052.

**And the tool ran its whole report on IMPORT**, so `import { drive }` printed forty lines before
the importer's first statement — three of my own probes did that while measuring this. Gated on
being the main module; a tool whose exports cannot be imported quietly is a tool nothing else can
build on.

#### The original record, kept verbatim

### #104 Knockdowns on the carriageway are 1.33-2.17 per km — not fixed (B#6)
Four drives of 6.0 km, each knockdown classified by the car's distance from a centreline at the
moment it happened: totals 2.17 / 2.67 / 3.67 / 2.00 per km, of which **on the carriageway (under
4.5 m) 1.67 / 2.17 / 2.17 / 1.33 per km**. Individual hits at 0.2, 0.3, 0.6, 0.6, 0.7, 1.3, 1.3,
1.6 m from the centreline — middle of the lane. A separate 10.0 km drive: 4.00 knockdowns/km, 8
fatal, 94 crimes, 5★ at the end, 17 wrecks, 18 respawns. Knockdown speeds are **bimodal**: a cluster
at 8.5-9.1 km/h, barely over the 8 km/h free threshold, and one at 50-76.

The earlier "4.11 /km" entry was marked FIXED for a car on the road. At 1.33-2.17 /km on the
carriageway it is improved and not fixed, and the restatement is owed.

**RESTATED, and the per-km rate is not a statement about the crowd.** Four quantities isolated over
3 seeds and 9.99 km, hooking `peds.hit` so the subject is read on the frame of the impact rather
than from where the body landed:

    0 of 57    struck pedestrians were inside ANY carriageway            the crowd is right
    max 1.32   of a 1.30 m bound ACROSS the car's axis                   the collider is right
    0 of 2012  lane points put the car's CENTRE on the pavement          the router is right
    51 of 57   had the car's BODY over the kerb, 35 its CENTRE           the FOLLOWER
    36 of 36   on a road over 3.0 m of half width -- p50 0.82 m PAST it
    15 of 21   on an alley of 2.0 m or less, where 0.95 m of body cannot avoid it anyway

**On a proper street, every single knockdown had the car off the road.** The crowd predicate is the
module's own `_onCarriageway`, the lateral bound is `BODY_RADIUS + PERSON.bodyRadius` and the
measured max sits on it, and the route points are 1.50 m inside the kerb at the median — so neither
the placement, nor the contact test, nor the lane fit is producing these. It is `followPath` leaving
its own lane, which `reaction-test`'s crowd-and-carriageway section had already concluded in one
sentence ("every remaining contact has the car straddling or beyond the kerb") and which this
confirms by a second protocol and splits one level further.

**And #104's own classifier is why it read as a crowd defect.** It called a knockdown "on the
carriageway" when the CAR was under 4.5 m from a centreline. The half widths in the sample run
**1.40 to 3.50 m**, so 4.5 m is on the pavement of every road in it: the band it named carriageway
is mostly pavement, which is exactly what the rows above say was happening. A threshold picked
rather than read off the geometry, and it inverted the conclusion.

So: **not a crowd defect, and not a new one.** The residual rate measures the harness's autopilot,
and CLAUDE.md already records that follower driving 32.8% of `drive-through`'s course inside
buildings. Gated as a new `reaction-test` section — the router clean at 0 of 2,012, with a
KNOWN-BAD showing 158 of 411 centreline points sit on roads narrower than a car body, so the
clearance it asserts is not free. The open item is `followPath`'s lane keeping, which belongs with
#64 rather than here.

### #105 A PRICED REFUSAL — the run-over charge is correct, rare BY A DESIGN RULE, and a fix needs four undevived constants
Everything the entry measures reproduces and the conclusion changes. The feature is wired, gated
offline, and proven on the live page by `boot-check`'s run-over arm (which charges
`{kmh: 14.4, crime: "pedestrianHit", scale: 0.0073}` against its own staged victim, deterministic
over three runs). What makes it rare is `VictimWindow`, and that is a rule somebody chose:

    VictimWindow keys on the VICTIM ID ALONE, for 20 s — "one victim, one offence"

So a strike charges, and driving over the same body inside 20 s is a REPEAT and refused. A survivor
stands up in ~4.4 s, which is well inside the window, so the only chargeable body is one that does
not get up — a fatality, needing ~68 km/h — or somebody else's casualty.

**The cost of the refusal, which is what decides it:** round 11 measured `stats.runOverFrames`
(then `runOvers`) at **3,684 over a 10 km drive against 0 charged**. So in ordinary driving the
charge never fires. By this file's "a system that is never switched on is not a feature" that reads
as a defect — and it is not, because the window is preventing a DOUBLE COUNT of one collision: a
car that knocks somebody down at 40 km/h rolls over them in the same event, 4.4 s is the same
incident, and charging twice prices one impact as two crimes.

**And the obvious fix is refused by arithmetic, not by taste.** Keying the window on
(victim, crime) instead of victim would not help: `DamageModel.runOverCrime` returns
`pedestrianHit` or `pedestrianKilled` — the SAME crime ids a strike files — so the pair is
identical and the window still bites. Making a run-over chargeable therefore needs a NEW ROW in
the crime table, which is four numbers (`heat`, `min`, `cool`, `refractory`) nobody has measured,
on a case that is already reachable and already gated. That is the "do not move a figure your
instrument cannot resolve" refusal, arriving as a new table row.

Recorded with the numbers so the next round does not re-derive it. If it is ever taken, the thing
to measure first is how often a player runs over a body they did NOT knock down, because that is
the only case the window was never arguing about.

#### THE ORIGINAL RECORD
### #105 (as filed) The run-over charge is correct and almost unreachable (B#10)
Driving over the body you just knocked down at 14.5 / 22.5 / 32.5 / 47.5 / 58.2 km/h: `charged
false` 5 of 5, heat stays 1.0000, while the scale graduates 0.0074 -> 0.3191. Coming back 35 s
later: **vacuous 6 of 6, the body has got up.** The one route that works is kill at 75 km/h, wait
36 s, drive over the corpse -> `charged true`, 1 star. A body stands up in ~4.4 s and the per-victim
window is 20 s, so **a survivor can never be charged twice** and the only chargeable body is a
fatality needing ~68 km/h.

### #106 FIXED — Q while stopped hands the job back, and the lever was chosen by a price
Shipped in `c0384de`, with the probe that decided it in `4bd428c` and the host arm in `97fcabe`.

**The entry's two candidate levers were ARGUMENTS, and both lose to the defect they were meant to
fix.** `tools/abort-cost.mjs` prices every way out in one unit, by driving the shipped follower on
the shipped vehicle to each zone and stopping under `SCENE_STOP_MS` — which is the rule a pickup
already fires under, so the price includes the braking the player actually has to do:

    position in the job   back to own pickup   to the garage   wreck the car
    marlin-street  10%          8.0 s              13.3 s          13.4 s
                   25%         18.8                24.0            13.4
                   50%         16.6                22.3            13.4
                   75%         31.6                26.4            13.4
                  100%         43.1                37.9            13.4
    shakedown      10%          6.7                18.6            13.4
                   25%          7.9                17.3            13.4
                   50%          4.2                26.9            13.4
                   75%         10.3                32.7            13.4
                  100%         16.7                37.9            13.4

A geometry lever is cheaper than wrecking your own car on **5 of 10 sampled positions** and loses
by up to **24.5 s**. The wreck is reachable from anywhere, so a lever that loses to it does not
remove the inversion it exists to remove — a player who wants out still drives into a wall. **And
the third candidate was mine, added on the same kind of argument as the entry's** (the garage,
because `mission-test` already gates it 24 m clear of every mission zone and `composeGarage`'s
"stop here" is a cue precedent): it is the worst of the three at **1 of 10, by 0.1 s**.

So the key, at 0 s from every position in that table. `src/mission.js`'s `abortOffer` owns both
"may it be handed back right now" and the cue, from one comparison, so the prompt cannot advertise
a key that does nothing.

**The deliberate act is the pickup's own and needed no new constant:** the car stopped, under
`src/wanted.js`'s `SCENE_STOP_MS`, passed by the host exactly as `MissionBoard` and the garage
already take it. It is a safety property with a measured price — `KeyQ` is one finger from the
throttle and nothing undoes an ended mission — and `abort-cost`'s selftest puts the stop at
`(22 - 1) / 11.0` = 1.91 s derived against 1.85 s measured, against the wreck's 13.4 and 0 s from
a car already stopped.

**The cue needed no new HUD mechanism either.** `src/hud.js` has drawn a keyed `prompt` panel
since it was written and was fed exactly one string (`PRESS F TO ENTER VEHICLE`). It is a separate
band from the objective and the subtitle, so the cue competes with neither the mission's objective
nor the stage's authored line — which a band tenant would have done, and "a live scene takes the
objective band" is a defect class already removed here. The entry's "the HUD has no precedent for
a held-to-confirm input" was true and the wrong thing to look for.

**Two things the entry said that the round did not need, and one it asked for that still stands.**
The geometry argument ("where you took it is not somewhere a player who wants out is standing")
turned out to be true for a sharper reason than taste, and the held-to-confirm problem dissolved.
The playtest question — **is being unable to decline actually felt as a trap?** — is still the
right question and is NOT answered by this; it is round 11's, running against an isolated tree at
`c4cdac8`. The fix stands on the inversion being arithmetic rather than on the trap being felt.

**One consequence stated rather than discovered later:** a player being chased cannot satisfy the
stop rule without being arrested. That is coherent — you may not quit a job to escape the police —
and the arrest ends the mission anyway, so the exit exists in that case too.

Gates: `mission-test` 162 -> 194 (§14), `boot-check` +12 (a real `KeyboardEvent`, the prompt
panel's own DOM, and the host's two counters), `mutation-sweep` +7 rows, two marked `browser`.

#### And it found a second defect in the module, three lines from the rule
**My own justification for a guard was false and §14 caught it on its first run.** I copied
`pickupAt` and made a non-finite speed throw, reasoning it was free: "`MissionRunner.update`
already throws on a non-finite snapshot `speed`, so a NaN that kills the page here would already
have killed it there." That check sits behind `if (!this._checkedSnapshot)` and runs on the
**first frame only** — measured, one frame at 5 then the same snapshot with a NaN does not throw.
So the throw would have added a new way for one bad physics frame to end the session, in a
presentation path called every frame, for a value CLAUDE.md records as actually occurring.

The split that holds is **by what can be transient**: a non-NUMBER speed is a wiring error, caught
on frame 1, so it throws; a number that is not finite is a physics value, so the abort is refused
(the flattering direction) and `badSpeed` says so, with the host counting it — `stats.badScales`
and `stats.bustNoWalk`'s shape. `stopMs` throws whatever it is, because 1.0 is exactly the
`SCENE_STOP_MS` both hosts pass and a default would make an unwired host behave identically.

**And the gap it exposed is now an instrument.** The throw's own message says a NaN means "every
distance trigger would never fire", which is as true on frame 2,000 as on frame 1. `update` now
counts, per field, the frames a declared field arrived non-finite, and `report().nonFinite`
publishes it — a pure counter, no behaviour change, because a throw on frame 2,000 would be this
module's own clamp-dt argument upside down. A non-zero entry is the diagnosis for a mission that
dead-ended with every trigger false. The NaN is also excluded from `fieldRange`, which would
otherwise read min `-Infinity` for ever on exactly the run that needs it.

#### THE ORIGINAL ENTRY, kept verbatim, with its recommendation marked
Its diagnosis was exact. Its two levers were both refused by measurement, and the lever it did
not consider (the HUD's existing keyed prompt panel) was sitting in `src/hud.js` the whole time.

> Split out of #100 because the half that shipped a fix and the half that did not are different
> decisions. The conscription is gone — a pickup now needs the player stopped, measured at 0 starts
> over the 454 m trip that used to take the job 13.8 s in — so what is left is a player who stopped
> on a marker, took a job, and changed their mind.
>
> A measured it at HEAD and nothing about it has moved: 300 s parked mid-mission leaves `outcome
> running`, and **no `look()` field matches /abort|decline|cancel|abandon/**. The three exits are
> complete, wreck and arrest, and `district/main.js`'s `abortMission` hook is reachable only from a
> browser console — the same shape as `startMission` before #100's round, which a playtester called
> the finding that dwarfed its other eleven.
>
> So the cheapest way to decline a job is to **destroy your own car**, which #96 measures at a 13.4 s
> median. That is the optimal-play inversion this project has already removed once, arriving through a
> new door.
>
> **Two candidate levers, neither taken, and the reason is that neither is derived yet:**
>
> - **A key.** `src/input.js` exists and `abortMission` is already written, so this is a wire rather
>   than a feature. What it needs is a decision about which key and a cue, and the HUD has no
>   precedent for a held-to-confirm input.
> - **Re-enter the pickup to hand it back**, under the same stop rule, which needs no new input and no
>   new geometry. Checked for collisions, off the mission definitions: the closest any stage trigger
>   comes to its OWN pickup is `shakedown/b` at **72.5 m with a 24 m radius** — clear of a 12 m
>   pickup ring by 36.5 m — and the next closest is 162.5 m, so no stage could satisfy itself on an
>   abort zone. `shakedown`'s leg from `b` to `c` passes 58.6 m from its pickup in a straight line,
>   and the latch the board already has would stop a handed-back job restarting on the next frame. It
>   reads well as fiction too. What stops it being obvious is that it gives `marlin-street` an abort
>   zone 500 m from its own delivery point and `shakedown` one at the start of a 400 m walk, so
>   "where you took it" is not somewhere a player who wants out is standing.
>
> Worth one playtest question before either: **is being unable to decline actually felt as a trap
> once nobody is conscripted into it?** The finding was reported as a consequence of the
> conscription, not on its own, and this file already records a round that measured a saturation's
> cost before fixing it and found the player could not tell.

## AUDIT — five entries read OPEN and four of them were FIXED

### THE AUDIT'S OWN INSTRUMENT, because grepping the headings over-reports by 3x
The convention this audit introduced keeps the ORIGINAL entry verbatim under a `#### ` marker
below the live one. So `grep '^### #'` counts every preserved record as an open item: run on this
file it returned **17** candidates where the answer is **4**, and two of the seventeen were the
`#109` and `#87` records sitting under markers one line above them. I then spent reads
re-auditing #109 and #112 against the source before noticing.

`tools/backlog-audit.mjs` is the version that respects the convention: it tracks whether the
nearest preceding `#### ` marker says "original record" / "kept verbatim", skips the headings
under one, and reports the live headings that carry no resolved status. **40 preserved records,
16 live headings, 4 without a status.**

**A grep is a measurement and this one had a denominator problem** — this file's own "count the
lines against the population before drawing a conclusion from them", arriving against its own
headings. Run the tool rather than the grep.


Asked to keep going on the open issues, I picked **#95** ("4.8 km/h of forward motion makes you
permanently un-arrestable"), read the entry, and started deriving a fix. One `grep` for
`_recedingFrom` stopped it: the fix has been in `src/wanted.js` for some time, with the whole
derivation in its comment, three speeds in `wanted-test` and two `mutation-sweep` rows. **The
entry's heading did not say so, and the heading is all a round reads before committing to a
direction.**

So the remaining headings were audited against the source. Four of five were already shipped:

    #95   the bust reset needs moving AND RECEDING          `_recedingFrom`, gated, mutation-covered
    #99   a `status` tenant yields the headline             `status: true`, hud-cue's band ladder
    #101  a stage with a clock and no destination shows it  `unit: 's'`, mission-test §12, 2 rows
    #102  the fence line is signed on the nose              `noseOut ? 'reverse' : 'drive'`
    #105  the run-over charge is rare                       a PRICED REFUSAL, re-argued

Then the same pass over the rest, because a partial audit leaves the next round the same trap:

    #94   the chromatic third kept the pre-census band      a PRICED REFUSAL — only the floor is derivable
    #100  conscription + handing a job back                 FIXED BOTH HALVES, the second as #106
    #110  ambush's timeout is out of reach by parking       WORKING AS DESIGNED — and #101 put the
                                                            clock on screen, which this entry had
                                                            not checked: "LOSE THEM — 240 s"
    #111  seeking an arrest does not work                   WORKING AS DESIGNED, and the band says so
    #85   a pinned car rocks and the HUD says nothing        FIXED — composeStuck, gated 3 ways
    #87   driveTo wrecks the car in 200 m                    CLOSED BY MEASUREMENT

The four older entries left — #75, #64, #42, #48 — are parked by their own headings (a triangle
warn, a gate re-baseline, an unresolved gate verdict, and one explicitly "needs a reviewer not a
decision from me"), so they are genuinely open and correctly labelled.

**#87's audit produced a new measurement rather than just a status**, which is the argument for
re-measuring an old entry rather than grepping it: the wreck it was filed about is gone, and the
contact rate turns out to be NON-MONOTONIC in speed — 19 shunts at 22 km/h against 0 at 36.

**Two of those changed meaning rather than status, and both because another entry's fix had
landed underneath them.** #110 reads as a trap only while the 240 s deadline is invisible, and
#101 made it visible; #100's second half reads as open only until #106 shipped. **An entry is not
just stale about ITSELF — it can be stale about a neighbour**, which is the argument for auditing
all of them in one pass rather than the one you happen to pick up.

Each is restated with the evidence and the original record kept verbatim underneath. #95's is
re-measured rather than asserted, because a symbol being present is not a fix working: the
playtester's own circle protocol now arrests **3 of 3 at every speed from 2.8 to 19.9 km/h** where
they measured 0 of 3 from 4.8 up.

**The shape is the one this session already found twice** — a stale `mutation-sweep` row covering
nothing, and a `lastOfferLine` holding the last value its branch produced. A record that reads as
open is the same defect as a check that cannot fail: both present as coverage of work that is not
being done, and both are silent until somebody asks. The difference is who pays — a stale row
costs a defect nobody tests, and a stale entry costs a round re-deriving a fix.

**So a backlog heading carries its status, and the cheap check before starting anything is a grep
for the fix's own symbol.** That took one command and would have saved the first twenty minutes of
this pass.

## PLAYTEST ROUND 11 — changing your mind about a job

One Opus playtester, blind, on an isolated copy of the tree at `c4cdac8`, briefed with the
scenario ("take a job, get into it, then decide you would rather be doing something else") and
NOT with anything this session had found. The brief did not mention aborting, a key, a zone or
the word decline. Their harness reproduced a 14-build prefix to `t = 38.13 s` byte-identical and
they ran one page arm on their own port with their own document root — the Captures trap, avoided
without being told about it.

**#106 was confirmed independently and blind, and the fix landed while they measured.** Their
tree predates `c0384de`, so "there is no cancel input" is correct for what they had and is now
false. Worth keeping because the confirmation is what a blind round is for:

    every key code the game reads, grepped    KeyW KeyA KeyS KeyD Space ShiftLeft ShiftRight KeyF
    gameplay callers of mission.abort          2 — the wreck and the bust
    player-facing strings matching
      /abandon|cancel|quit|give up/            0 of 31
    stationary mid-mission                     shakedown 300 s, marlin-street 560 s, still RUNNING
    on foot, 777.9 m from the car, 240 s       still RUNNING

**And their exit prices are TIGHTER than the ones #106 was decided on, in the direction that
strengthens the decision.** `tools/abort-cost.mjs` used #96's 13.4 s median for the wreck; round
11 measured the wreck from a committed mid-job state at **8.2 s** — nearest building 23 m, one
impact at 15.9 m/s, health 1.000 -> 0.000, `propertyDamage`, 0 stars, 4 s hold, replacement at
health 1.000 — against **41.6 s** to finish the job. Over 20 on-road sample points they wrecked
at 16 of 20 within 90 s, p50 **6.0 s**. At 8.2 s rather than 13.4 s, EVERY geometry lever in
abort-cost's table loses: the cheapest row was 4.2 s but the next three are 6.7, 7.9 and 8.0. So
the key is the right lever by a wider margin than the commit claimed, and the table's own figures
are understated against the shipped wreck.

Their end-to-end session: decision -> new job running was **69.8 s via the wreck** against
**122.5 s** by finishing first. And nothing persists — `MissionBoard.available()` filters on
`outcome !== PASSED`, so an aborted job is indistinguishable from one never attempted.

### #109 SHIPPED — the lexicographic option rule is in, priced at 2 stalemates and +1.5 s
**`src/pursuit.js`'s `_chooseNext` is lexicographic as of `e32dd1d`.** "Prefer an option that gets
CLOSER to the player than where I already am; when none does, head TOWARD them" — two objectives in
priority order with no weight between them. What unblocked it was not a new lever but a corrected
measurement, below: the recorded price of "7 spots that arrest today would stop arresting" was one
spawn draw per spot, and five of the seven arrest under other draws.

    draws   expected coverage      never arrest under ANY draw
            endpoint      lex      endpoint  lex   REMOVED  CREATED
      3       88.7%     91.1%        135     107      30       2
      6       88.7%     91.2%        122      99      25       2

**The 2 it creates are (93.4, 357.4) and (155.4, −363.3)** — the same two a separate per-spot
re-draw named on different seeds, so they are a known residual rather than a future discovery.

**And the time it costs is +1.5 s at close range, not the +4 s one seed said.** `arrest-band`
hardcodes `seed: 3` and reads 31 → 35 s on its two closest rows. Paired over six seeds at the same
deterministic spot (the longest non-service edge's midpoint, so only the pursuit's spawn draws
vary):

    off-road   shipped mean   lever mean   cost
       0 m        26.2 s        27.7 s     +1.5
      15 m        25.2 s        26.7 s     +1.5
      30 m        22.3 s        22.5 s     +0.2
      60 m        28.2 s        28.2 s      0.0   byte-identical, all six seeds

**24 of 24 arrest under BOTH rules.** Seed 3 is the worst of the six, which is the figure a
single-draw instrument reports — the same lesson as the coverage metric, arriving as the COST
rather than the benefit. The probe reproduces `arrest-band`'s own 35.0 s at `arrest-band`'s own
seed, which is what says it measures the same thing.

**THE RULE SHIPPED WITH NO GATE AND THAT IS NOW FIXED (`43a5342`).** Measured rather than assumed:
the endpoint-only rule it replaced passes §1–§9 of `pursuit-test`, `arrest-band` with **identical
coverage** (same 8 arrest distances, same escape at 264 m, still "no stalemate row"),
`playtest --selftest`, `wanted-test` and `boot-check` at its full 103 checks. The effect is a
statistic over 1,636 spots and no gate asserts a statistic, so `pursuit-test` §10 asserts the RULE:
it hunts the real network for a junction where the two rules disagree (edge 13 fw true — approach
18.38 m against the endpoint pick's 35.60 m, from 35.60 m), checks the module takes the improving
option, and checks the fallback's own case where nothing improves (edge 0 fw true → edge 692, with
`stats.approachPicks` holding). `router-endpoint` is the mutation row.

**And the first attempt to ship it failed for a reason that was not the lever.** `pursuit-test` §4
failed at 4.12 m, I assumed a re-baseline, and it was a pre-existing unbounded station-keeping
teleport that HEAD reproduced **larger** (5.65 m, seed 3, edge 100) — fixed in `d45da65`, after
which the lever passes 48/48 three times. CLAUDE.md's "a regression that appears in a module you
did not touch is evidence about coverage, not about your change", and the newly-visited case was
never right.

**The residual is greediness, not the objective**, which is why 2 is not 0 — see the original entry
below. Reaching zero wants a different KIND of router.

#### The original record, kept verbatim

### #109 Two police cars stop 24 m away and nothing ever happens, 0.04 m from a road
Round 11's finding 4, which they correctly flagged as the one they most wanted checked. At
**(329.8, -92.2)**, stuck at every seed they tried: a unit `stopped` on 90-97% of frames and
`held` on **0%**, closest approach **24.1 m** — INSIDE `reachRadius` 28. What the player reads
over 120 s parked: two `enemy` blips at 24 m, **objective band `null` on 406 of 480 samples
(85%)**, the note cycling SEEN -> REPORTED -> EVADING with `evade` 0.00, 0 busts, 2 stars at the
end.

**Their guess was `_footPathClear`, labelled as a guess, and it is right — but not as stated, and
the difference is the whole mechanism.** Measured here:

    the NETWORK's best approach to that point      0.04 m, walk CLEAR, arrestSeconds 4.0
    seeds 0 and 11: the unit stops on edge 354    24.77 - 24.80 m, walk BLOCKED, held 0%
    seed 2:         a unit reaches edge 761       22.95 m, walk CLEAR, held true, BUST at 16 s

So the walk from the network's own best point is clear; the walk from the point the unit's
greedy router actually hands it is not. **The seed decides which edge a unit drives, and that
decides whether an arrest is possible at all.**

**This is #108's residual, arriving INSIDE the reach rather than outside it.** #108 made the
admission local — a unit stops where IT cannot get closer — and said in as many words that it did
not make the ROUTER better: "the router reaches a minimising edge 319 of 516 clear spots 30-140 m
off a road; it never does 197 of 516, 38%". Round 11's spot is **0.04 m from a road** and shows
the same failure, which no one had looked for there, because #108's whole frame was "a player far
off a road cannot be arrested".

Per #89's own ceiling argument a blocked walk is NOT a defect — "a player with a building between
them is not being held by anybody". What makes this one a defect is that a clear-walk position
exists 0.04 m away and no unit ever drives to it.

#### And the obvious lever is MEASURED, not deferred — `tools/router-lever.mjs`
CLAUDE.md: "'it perturbs a seeded stream' is a reason to measure, not a reason to defer." So it
was measured, offline, by walking the router directly with no physics and no seeds — #108's own
protocol. Score options by their closest APPROACH instead of their far ENDPOINT, which is the
quantity `_localBest` already computes:

    can ANY of a spawned fleet of 8 reach a stop point that arrests this spot?
    shipped, score by FAR ENDPOINT        1463 of 1636   89.4%
    candidate, score by CLOSEST APPROACH  1495 of 1636   91.4%
    newly covered 46 (2.8%)    LOST 14 (0.9%)    neither 127 (7.8%)
    mean steps to settle  12.4 -> 11.9, so the router is marginally CHEAPER

**A net +32 spots and +2.0 points, and 14 spots that arrest today would stop arresting.** #108's
own bar was "NOT ONE SPOT REGRESSED", so this does not clear it. The reason: a descent on closest
approach is myopic about the FUTURE — it will take an edge that passes near the target and leads
nowhere — where a descent on the endpoint is myopic about the PRESENT.

**A THIRD RULE IS BETTER THAN BOTH AND NEEDS NO CONSTANT.** A blend would need a weight, which
this project refuses; a LEXICOGRAPHIC order does not — "prefer an option that gets CLOSER to the
player than where I already am; when none does, head TOWARD them". Among improving options it
descends the approach; with nothing improving it falls back to the shipped rule, which keeps
making geometric progress and cannot stall:

    rule                                     covered        newly   LOST   mean steps
    shipped, far ENDPOINT              1463 of 1636  89.4%      -      -        12.4
    candidate, closest APPROACH        1495 of 1636  91.4%     46     14        11.9
    candidate, LEXICOGRAPHIC           1497 of 1636  91.5%     41      7        12.1

Best coverage of the three, **half the regressions**, same router cost.

**And it is still not zero, which LOCATES the cause.** The lexicographic order cannot be accused
of choosing the wrong objective — it only ever prefers an option that genuinely improves the
approach. So the 7 remaining losses are the price of **GREEDINESS, not of the objective**: a local
improvement can still lead into a worse local minimum, and no ordering fixes that when the router
commits to one edge at a time with no lookahead. What would reach zero is a different KIND of
router — a search over the option tree, or Dijkstra on "best approach reachable from here" — which
is a different module and a different cost. **That is more useful than either candidate's
percentage.**

So: the lever works, the best shape of it is known, its price is 7 regressions for 41 gains, and
the residual is named. Taking it means re-baselining `pursuit-test`, `arrest-band` and
`boot-check`'s arrest arms, because it perturbs the seeded pursuit stream.

#### RE-MEASURED: the price is 2, not 7, and #108's bar was never the bar it looked like

**Every number above is ONE SPAWN DRAW PER SPOT.** `router-lever` built a single `PursuitUnits` at
seed 0 and took one 8-start draw per spot — so a binary coverage metric conflated **CANNOT be
arrested** with **WAS NOT, on that draw**. And #109's own recorded mechanism is seed dependence:
"seeds 0 and 11: held 0%; seed 2: a unit reaches edge 761, BUST at 16 s", for a single spot. A
parked player gets many draws as the fleet respawns.

`router-lever --draws N` is the paired re-draw. Of the 7 single-draw "losses", re-drawn 10 times
each at seeds 100-109:

    spot                 endpoint    lex     a real stalemate?
    (  93.4,   357.4)      10/10    0/10     YES
    ( 723.0,   236.2)      10/10   10/10     no — it was one unlucky draw
    ( 155.4,  -363.3)      10/10    0/10     YES
    ( 126.4,    78.9)      10/10    7/10     no
    ( 713.1,    40.7)      10/10    3/10     no
    ( 499.6,    28.1)      10/10    7/10     no
    (-556.5,  -486.7)      10/10    9/10     no

**Five of the seven arrest under other draws.** And over every spot:

    draws   expected coverage      stalemates: never arrest under ANY draw
            endpoint      lex      endpoint   lex    REMOVED   CREATED
      3       88.7%     91.1%         135     107       30        2
      6       88.7%     91.2%         122      99       25        2

**The CREATED count is 2 at both draw counts, and they are the SAME two spots the per-spot
re-draw named, on different seeds** — three measurements, two protocols, one answer. The
absolutes fall as draws rise, which is exactly right: a bigger sample has fewer spots that merely
never came up. **The DIFFERENCE is the trustworthy half, because this is a PAIRED design** — both
rules walk the same starts from the same draw — so the comparison survives a sample size the
absolutes do not.

So the trade is **25-30 stalemates removed for 2 created**, expected coverage **+2.5 points**, and
per-spot arrest probability better on 89 spots and worse on 21, **4.24:1**. The router stays
marginally cheaper.

**And #108's bar was measured the same way, so it was never the bar it appeared to be.** "NOT ONE
SPOT REGRESSED" was a statement about one draw per spot; the quantity that means what it says is
"how many spots can never be arrested at all", and the lever moves that from 122 to 99. The bar
is worth restating rather than re-applying, because a change that removes 25 stalemates and
creates 2 is a different kind of proposition from one that regresses 7 with no compensating
measurement.

**Still not shipped, and the remaining cost is unchanged:** taking it re-baselines `pursuit-test`,
`arrest-band` and `boot-check`'s arrest arms, because it perturbs the seeded pursuit stream. The
2 created stalemates are named above so that a build taking the lever can assert them rather than
discover them.

**AND THE CONFIGURATION CHANGED THE CONCLUSION, which is why the probe is committed.** The first
version started each walk from 8 edges spread round the network and read **80.6% against 81.0%
with 47 spots LOST** — a reshuffle, and I nearly wrote the lever off on it. `_spawn` rejects any
point outside **70 to 260 m** of the target, so a real unit starts in a band AROUND the player
and walks a short way where a spread start set walks across the district. Using the module's own
`_spawn` moved the reading from "refuse the lever" to "the lever works and costs 14 spots".

One instrument note worth more than the finding: my FIRST probe of this read `_footPathClear`
clear on **1340 of 1340** spots, because it built `PursuitUnits` with no `clearAt` — and
`_footPathClear` opens `if (!this.clearAt) return true`, so the reach is 28 m straight through
walls. That is CLAUDE.md's `traffic-selftest` trap exactly, and the cheap proof is that the fix
changed the reading: with the predicate both hosts wire, 366 of 1309 in-reach spots (**28.0%**)
have a blocked walk, which reproduces this file's own recorded 27%.

### #110 WORKING AS DESIGNED, and #101's fix is what makes it fair — the clock is on screen
Round 11's measurement reproduces: entering `ambush` hands the player 2 stars via
`onEnter: { setWanted: 2 }` with no scene, so braking cannot cooperate, and parking is an arrest
after 14.0 s against the stage's `timeLimit` of 240. Three seeds, byte-identical.

**What makes it a design rather than a trap is that the deadline is VISIBLE**, which #101's fix
delivered and which this entry was filed without checking. Walked through the real runner:

    entering ambush   objective {"text":"LOSE THEM","distance":240,"unit":"s"}  -> "LOSE THEM — 240 s"
    t+ 60 s                                                                       "LOSE THEM — 180 s"
    t+180 s                                                                       "LOSE THEM — 120 s"
    t+239 s                                                                       "LOSE THEM —  60 s"

So a player on `ambush` is told they have 240 seconds and told to lose the police. Stopping during
a timed chase, with the clock counting down on screen, is the player declining the stage — and the
authored `dropHot` branch IS reachable by playing it (round 10 reached it at 237.9 s on 1 of 3
seeds). Nothing is 17x out of reach; one route to it is, and that route is "stand still while being
chased".

#### THE ORIGINAL RECORD
### #110 (as filed) `ambush`'s authored timeout ending is 17x out of reach by standing still
Round 11, three seeds, byte-identical: entering `ambush` hands the player 2 stars via
`onEnter: { setWanted: 2 }` with no scene, so braking cannot cooperate — and parking is an
**arrest after 14.0 s** against the stage's `timeLimit` of 240. So the authored
"out of time -> `dropHot`" branch cannot be reached by stopping; it needs 240 s of driving, which
is playing the mission rather than quitting it. Related to #101 (the 240 s clock has no
representation) and to this file's own "a system that is never switched on is not a feature",
arriving as a stage nothing reaches by the one route a player would try.

### #111 WORKING AS DESIGNED — stopping at your own scene is cooperation, and the band says so
Round 11's numbers are right and the behaviour is the rule. `SCENE_LEAVE_M` is 85 m and both
`pedestrianHit` and `civilianCollision` carry `scene: true`, so stopping inside 85 m of your own
scene latches `cooperated` and the bust then spares the job. Four park spots at 71 / 189 / 284 /
386 m from the body gave busts 1 / 0 / 1 / 0 with the job surviving every one.

**And the game says it in as many words**, which is what makes it a rule rather than a surprise:
`BUSTED  a unit held you for 4 s — released in 4 s (you stopped at the scene, so the job stands)`.
`composeLaw` is also the one place the game tells a player an arrest will not cost them the job.

Filed and kept because it removes the arrest from the list of ways out of a mission, which is what
#106 was choosing between — not because anything is broken.

#### THE ORIGINAL RECORD
### #111 (as filed) Seeking an arrest does not work, because stopping is "cooperating"
Round 11, measured. `SCENE_LEAVE_M` is 85 m and both `pedestrianHit` and `civilianCollision`
carry `scene: true`, so stopping inside 85 m of your own scene latches `cooperated` and the bust
then spares the job — the band says so verbatim: `BUSTED  a unit held you for 4 s — released in
4 s (you stopped at the scene, so the job stands)`. Four park spots at 71 / 189 / 284 / 386 m from
the body gave busts 1 / 0 / 1 / 0 with the job surviving every one. This is the rule working as
designed; it is filed because it removes the arrest from the list of ways out, which is what #106
was choosing between.

And they reversed themselves on it, with both readings recorded: from the one spot their prefix
stops at, 2 stars parked for 300 s never arrested, and they wrote "you cannot get arrested on
purpose at 2 stars by parking". Their own 20-point x 3-seed sweep refutes it — **arrested at 17,
19 and 19 of 20**, 8.8 to 51.5 s — and the spot they had was the exception. The isolation is the
valuable part: traffic, crowd, the running mission, the yaw and teleport-vs-drive are all null;
the **pursuit seed is decisive**, and the failure is bimodal (closest approach frozen at exactly
36.4 m, not a spread), which is #109 again.

### #113 FIXED — a police car keeping pace alongside could arrest you at 76 km/h
Found by `tools/clear-time.mjs` on its first real drive, measuring round 11's third question: a
2-star chase, the follower accelerating away from 14 to 21 m/s, BUSTED at 7.8 s. Frame by frame:

    unit 7.3 m away closing to 2.5 m, `held` on every frame, bustFor 0.04 -> 3.97 s, busted at 76 km/h

**Two correct rules meeting.** `src/pursuit.js`'s stop clamp keeps a STOPPED unit at the player's
projection on its edge, bounded only by the unit's own driving speed (22 m/s at two stars), so a
stopped unit paces a player driving along its road — inside `holdRadius` it is `held` with no walk
test. And `_recedingFrom` reads the player's velocity along the unit-to-player line, about zero for a
unit pacing on a parallel line, at any speed. So the bust clock ran while the player drove away.

**The quantity is the player's GROUND speed.** Relative to a pacing unit the player is stationary —
exactly what the clock exists to arrest — and what makes the arrest impossible is that an officer on
foot would have to run at the car's speed. `ARREST_PACE_MS` is that pace, `RUN_SPEED` (7.0 m/s),
restated in a module that cannot import three.js and pinned equal by `wanted-test`; at or above it
the clock resets, below it nothing changed.

    arrests above the officer's 25.2 km/h pace, clear-time's 160 chases   before 25 of 137   after 0 of 136
    the fastest arrest                                                    before 56 km/h     after 24 km/h
    escapes                                                               before 23          after 24

The escapes barely move — those chases now end in a slow arrest about 10 s later — which is the
point: the fix does not make the police worse, it makes the arrest physical. The PRICE, stated: a
player circling above 25.2 km/h near a unit is no longer arrested by this clock (`wanted-test` §d2
pins it at 0); that is the rule's own physics, and it is not an out, since a player in sight of a
unit cannot shed a star. `response-iso`'s outcome table — 160 stationary runs — is identical before
and after, to the second, as it has to be: a parked player never reaches the pace.

**A mutation row had described this defect as a mutation.** `bust-any-speed`'s comment read "a unit
that pulls alongside on a straight busts you at 70 km/h" — true of the shipped build since #95 made
the reset `moving && away`. It was caught all along, by `wanted-test`'s radial DRIVING AWAY arm, a
different geometry, so the sentence read as covered. Every §d2 arm parked the unit at the origin;
`drive()` takes a unit path now, and the paced arm is the catch the row was always described as.
`bust-outrun` is the new row; all four `bust-*` rows are caught, three by `wanted-test` alone.

### #112 FIXED (all three divergences) — and its "four highest-heat crimes" sub-entry too
Audited against the source rather than re-derived, which is this list's own standing lesson:

    look().blips overstates the page during a mission   playtest.mjs gates _offers on mission.hud(),
                                                        with a playtest --selftest check that asserts
                                                        BOTH directions (the offer blips go, the
                                                        garage survives, they come back)
    missionBoard().offerLine is stale during a mission   district/main.js:2275
                                                        `if (missionHud || wreckLine) lastOfferLine
                                                        = null;`, commented "which is #112"
    the two offer gates differ on the wreck case        playtest.mjs:708 carries the mode term,
                                                        `!(this.mode === 'car' && this.damage.wrecked)`
    the four highest-heat crimes have never been played ONE of the four was an instrument gap and is
                                                        closed: the contact pass iterates
                                                        `_unitPositions()` and files IMPACT.police.
                                                        The other three are priced refusals
                                                        `damage-test` already pins.

**Round 11's own "could not resolve" list below is ANSWERED**, each by a committed probe that varies
one term — and the third question turned out to be hiding a defect, #113, which is the useful half.

#### THE ORIGINAL RECORD
### #112 Three host divergences the harness hides, found by round 11 reading both sources
Each is a case where a number taken from `tools/playtest.mjs` is about a game the page is not
running. CLAUDE.md already records the general form — "a gate that reproduces the host rather
than reading it cannot see the host being wrong".

- **`look().blips` overstates the page during a mission.** The harness lists `board.markers()`
  unconditionally; the page calls `updateOfferMarkers(!!missionHud)` and draws none. Measured
  mid-job: harness `["shakedown@43","garage@199","enemy@238","marlin-street@291"]` against page
  `ringsVisible 0 of 2`. **Any legibility claim made from `look().blips` while a mission runs is
  about a map the page is not drawing** — which is a caveat on several earlier rounds' findings.
- **`missionBoard().offerLine` is stale during a mission.** `lastOfferLine` is assigned only
  inside the `!missionHud && !wreckLine` branch, so with a mission running and the car **0.34 m**
  from `marlin-street`'s pickup it still read `SHAKEDOWN / stop to start` — a job 332 m away. Not
  player-visible (the band is `mission`), and a probe quoting it misreports which job the player
  is standing in.
- **The two offer gates differ on one case.** Page: `!missionHud && !wreckLine` with
  `wreckLine = mode === 'car' ? wreckState : null`. Harness: `!this.mission.hud() &&
  !this.damage.wrecked`. **On foot during the 4 s wreck hold the page runs the offer pass and the
  harness does not**, so a pickup can fire on the page and cannot in node. Source-read, not played.

### Round 11's own corrections, kept because they are the round's method working
- They read "a mission is running" off `mission.mission` being non-null and reported an arm as
  having started `marlin-street`. It had started it AND been arrested out of it 4.7 s later —
  `MissionRunner` keeps the reference after the outcome changes. This file records the identical
  error from `boot-check`'s own pickup arm; they found it themselves and re-ran everything.
- `followPath`'s `maxSpeed` is m/s, so their `maxSpeed: 12` was 43 km/h through Main @ Pineapple
  and picked up a star in 4 of 12 prefix builds. They flagged those strikes as their parameter
  rather than the game's difficulty.
- `_crime('pedestrianHit', 1)` is heat 2.00 and therefore 2 stars, where a real 29-40 km/h strike
  charges one. Their "1 star" and "2 star" sweep rows were the same arm, and they noticed only
  because the traces came back byte-identical.

### ANSWERED — what round 11 could not resolve, one term at a time

**Which column of `RESPONSE` makes 3 stars arrest where 2 does not: `units` and `cooldown`, two
mechanisms, and nine of the eleven columns do nothing at all.** `tools/response-iso.mjs` replaces a
session's table (`wanted.js` reads `this.response`) and swaps one column of one row, both ways, on
the cases where the levels disagree. Stationary and braked, 20 spots x 4 seeds, 240 s:

    2 stars   arrested 77, escaped 2, stalemate 1 of 80
    3 stars   arrested 79, escaped 0, stalemate 1 of 80     3* arrests where 2* does not: 3; the reverse: 1

    spot 15 seed 4   2* stalemate, 3* A11    lift `units` -> A12; drop `units` -> stalemate   units alone
    spot 6  seed 4   2* E44,       3* A119   lift `cooldown` -> A58; no single drop flips it   cooldown alone
    spot 6  seed 3   2* E31,       3* A61    no single lift; drop `units` -> E66, `cooldown` -> E85   both

So "3 stars arrests where 2 does not" is two different things: a second pair of units is a second
chance to reach an arresting stop point (the stalemate case — #109's bimodal router, again), and a
26 s cooldown keeps the level up long enough for an arrest that an 18 s one lets the player ESCAPE
first. `speedMul` changes every trace and no outcome. The other eight — the spawn band, the give-up
radius, intercept, aggression, search growth, the spot radius and the siren — leave the trace
BYTE-IDENTICAL in every case, which is district/main.js's comment that the shim does not honour the
spawn band or the intercept roles, measured. The controls hold: 2 stars carrying row 3 entire
reproduces 3 stars byte for byte in 3 of 3, and an identity table changes nothing.

**Whether repeat wreck-cancels are penalised: yes, by two mechanisms, neither of them designed as a
penalty.** `tools/wreck-cancel.mjs` takes a job, wrecks out of it, drives back and retakes it, four
times, and asserts every attempt is exactly one wreck (round 11's arm failed that and measured
nothing). Bare world:

    marlin-street   cycle 14.3 s, 64.5 s, 11.7 s, 27.9 s     heat 0.89, 0.90, 0.90, 1.24 -> ONE STAR
                    attempt 2: loop-breaker fired, respawned at the district spawn 354 m from the pickup
    shakedown       cycle 20.3 s, 27.0 s, 45.9 s, 43.1 s     heat 0.90 each, 0 stars; breaker fired on
                    attempt 2 too, but this pickup is 30 m from the spawn, so it cost nothing

Each wreck files `propertyDamage`, which the soft knee holds under one star; two inside the idle
bleed's reach are a star, and attempt 4 on `marlin-street` came 11.7 s after the last. And the
loop-breaker — written for a car that wrecks ITSELF on respawn — reads a player wrecking on purpose
near one pickup as the same sequence and sends the replacement to the spawn. Both are working as
specified. Neither matters much since #106: `Q` hands a job back in 0 s. **The three seeds were
byte-identical, and that is not the seed defect**: in a bare world the seed reaches only the
pursuit, which does not exist until a star is up — so it is one deterministic measurement, reported
as one.

**The real 2-star clear-by-driving time, read off the module's own `clear` event at physics-step
resolution with the reason attached** (`tools/clear-time.mjs`; the shipped follower at 22 m/s, 10
spots x 4 seeds, 300 s, two destination policies, a bare world and the shipped one):

    bare     far    escaped 11/40   p10 37.5   p50 55.2   p90 100.9   max 194.0 s
    bare     away   escaped  8/40   p10 30.0   p50 50.0   p90  72.6   max 122.0 s
    shipped  far    escaped  2/40   p50 43.7 s
    shipped  away   escaped  3/40   p50 30.0 s
    the floor: 18 + 12 = 30 s out of contact, and no escape beat it

So the escape that happens is about 50-55 s in the bare world, and round 11's 95.2 s upper bound was
the end of whichever leg it cleared in. **But most drives do not escape at all: 29-38 of 40 end in an
arrest**, now at a median 3 km/h — the follower crawls through tight corners at the 2.2 m/s floor
and a unit alongside takes it there, which is within the rules. The follower is a floor on a human's
driving, not on their judgement; a human does better and the column says how much better is needed.

**And before f0ac12f, 25 of 137 of those arrests were made with the car above an officer's running
pace, at up to 56 km/h — see #113.** Round 11's "one seed's 45.8 s clear was an ARREST" was a drive
that got arrested, and it was read, correctly, as an instrument error; nobody asked why a DRIVING
player had been arrested, and the speed at the arrest — the number that would have said — was not
recorded.

#### THE ORIGINAL RECORD
### What round 11 could not resolve
Which column of `RESPONSE` makes 3 stars arrest where 2 does not at the same spot (the level moves
`units`, `speedMul`, `spotRadius` and `giveUpRadius` together and a scenario cannot vary them
independently); whether repeat wreck-cancels are penalised (their arm failed its own assertion —
wrecks stayed at 1 across attempts 2-4 — so it measured nothing, and the page's `LOOP_R`/`LOOP_S`
loop-breaker went unexercised); and the real 2-star clear-by-driving time, where their probe only
tests `stars === 0` at route-leg boundaries so 95.2 s is an upper bound at one-leg resolution, and
one seed's "45.8 s clear" was an ARREST clearing the meter rather than an escape.

### REFUTED — braking for traffic is not worse than ignoring it (B#11)
Round 8 measured "flat out at 40 km/h ignoring traffic: 0 rams, 519 m; lifting off for any car
within 25 m: 6 rams, 357 m". B ran it as a registered pair, 5 seeds, same route: ignore -> 1010 m,
**2 rams**, health 0.96; lift off -> 1010 m, **2 rams**, health 0.98. Identical in all five seeds,
1.98 rams/km either way. **Caveat B states itself:** the lift rule fired on only 3% of frames, so
this is weak evidence about braking and strong evidence that a car rarely gets within 25 m of the
windscreen.

#### AND ITS STRONGEST PHRASE IS THE SEED DEFECT'S SIGNATURE
"**Identical in all five seeds**" is what `Session` not passing its seed to `Traffic` produces.
The fleet fell through to `Traffic`'s own fixed default for every seed, so five seeds held one
fleet and varied only the crowd and the police — and an arm driving a fixed route past traffic
has little else for the crowd to change. Stated as a conditional because the reviewer's code is
not in the tree: **if they used the shipped harness's `Session`, their five seeds were five
replicates.**

So the refutation's two supports are both weaker than they read. Its own caveat already said the
lift rule fired on 3% of frames; this says the agreement across seeds is not evidence of
robustness either. **The conclusion may well be right** — 2 rams either way is a small effect
to begin with, and #87's own 16-fleet sweep puts the base rate at about 0.3 cars per 350 m — but
it is one fleet's answer, and re-running it is now a one-line change.

#### RE-RUN ACROSS 16 REAL FLEETS: THE REFUTATION HOLDS, AND MORE STRONGLY THAN IT DID
`shunt-rate --b11`, same pair, 43 km/h, the seed now reaching the fleet so these are 16 fleets
rather than 16 replicates:

    arm        cars  frames   contact   health   m driven  arrived   lift fired
    ignore        1       6   1 of 16   0.9595        457    16/16   n/a
    lift 25 m     1       6   1 of 16   0.9784        388    13/16   22.5% of steps

    paired per fleet: worse on 1, better on 1, LEVEL ON 14 of 16
    deltas:           0 0 -1 0 0 1 0 0 0 0 0 0 0 0 0 0

**And the one column that LOOKS like it supports round 8 is a rate built on a single event.** Per
kilometre the arm reads **0.137 cars/km ignoring against 0.161 lifting off** — lifting off worse,
which is round 8's direction. It is the SAME ONE CAR divided by two different distances: 1/7.31 km
against 1/6.21 km. A ratio whose numerator is 1 is not a rate, and this is the shape this list
already records as "a check whose two sides are both zero", with the zeros replaced by ones.
Printed because leaving it out would hide the exposure difference, and annotated because printing
it bare would read as evidence.

**What IS a real cost of the lift rule: it stops the drive finishing.** 13 of 16 arrived against
16 of 16, and 6.21 km driven against 7.31. So the honest summary is that lifting off buys no
reduction in contacts, costs 0.019 of health in the good direction, and fails to complete the
route three times in sixteen — which is a reason not to use it in a harness, and not the reason
round 8 gave.

**And it answers the review's own caveat rather than inheriting it.** Their lift rule fired on 3%
of frames, which is why they called it weak evidence about braking. This one tests every direction
rather than only ahead and fires on **22.5% of steps — 7x more active — and is still null.** A
rule that intervenes on nearly a quarter of the drive and changes nothing is a much stronger
statement than one that barely engages.

Two honest limits. **The base rate is the binding one:** 1 contact per 16 drives means this pair
could not detect a doubling, so the result is a bound rather than a demonstration of equality —
and that bound is what matters, because round 8's claim was a 6-against-0 difference. And the lift
arm drives slower, so it completes fewer routes and has less exposure; the first printing of this
table labelled a column "m driven" that was really `driveTo`'s ROUTE length returned only on
arrival, which reads 0 on a timeout. `drive()` returns the odometer now and the arm prints the
arrival count beside it.

Reconciling the units: B#11's "2 rams" is the FRAME counter, so at the ~6 frames per car measured
here it is well under one car — which is why two arms of a real comparison both read 2. Their
1.98 rams/km in frames is the same order as the 0.16 cars/km here once converted. **The two rounds
never disagreed; one of them was counting frames.**

### The four highest-heat crimes have never been played (B, "what I could not resolve")
`tools/playtest.mjs`'s contact pass iterates the traffic fleet and the crowd and **not the pursuit
units**, so `policeProperty`, `roadblockRun`, `officerAssault` and `officerDown` — the four
highest-heat entries in the crime table — cannot be filed in the harness at all. B tried: 3 seeds x
120 s steering at the nearest `enemy` blip at 4★ gave closest approaches of 16.26 / 22.27 / 21.30 m
and **0 police-kind damage records** against 10,401-10,991 wall records. `district/main.js` does have
that pass, so it is an instrument gap rather than a missing feature — but it means nobody has played
that branch, and **#89 above leans on `policeProperty` being the one row an unclamped crime scale
would break.** That claim is now known to rest on an untested branch.

Side observation that IS about the game: steering by the enemy blip's bearing drove the car into
buildings for 10,000+ damage records. The blip is a bearing with no road between you and it.

### Smaller, with numbers
- **67.67 s of completely blank band** (`null | null`) between shakedown ending and the flagship
  starting, on the natural journey between them (A#11). Navigable — the waypoint points — but no text.
- **`drop` bounces back to `ambush` in one frame at 2 stars**, and one civilian collision reads 2
  stars, so a single scrape on the delivery leg costs another 55-190 s chase (A#11).
- **`MISSION FAILED` is 6.000 s but in TWO spells**, 1.050 s then 4.000 s of `THE CAR IS WRECKED`
  interrupting it then 4.950 s (A#9). Better than the 1.9 s previously recorded, and not one read.
- **Which of two words a player sees depends on the stage.** `healthBelow` exists only on `ambush`,
  `drop` and `dropHot`; on `eastbound` the same 49 km/h hit gives `MISSION ABORTED | the car is
  wrecked` instead of `MISSION FAILED` (A#9).
- **A failed job can be retaken and the latch is correct**, but for the 60 s before you leave, the
  band reads `MARLIN STREET | ... — 1 m`, offering a job that cannot start until you leave and
  return (A#11).
- **No "nearly there" state at the garage**: repaired at 0.01/6.00/11.00/11.90 m, nothing at
  12.11 m and no garage line at all — the cue is binary at 12 m (A#7).
- **No route line to the garage**, only a blip bearing (A#7). With a damaged car at the spawn the
  waypoint still points at `shakedown`, and driving to the garage from the spawn therefore starts
  the tutorial — #100 again, through a second door.

### What both reviewers confirmed WORKS, with numbers
The garage dwell and all five of its refusals (A#7); the wedged cue, 8 of 8 on genuinely pinned
arms and **0 of 13 false positives** on arms that slid along the wall, with reverse recovering
131.69 m against 0.52 m forward (A#8); `shakedown`'s opening read correctly both on foot (stage `a`
holds 720 of 720 frames reading `GET IN THE CAR — 8 m`) and driving in (0 frames, never says it)
(A#10); `drop` now holds **72.60 s over 626-722 m** where a previous round measured 0.033 s (A#4);
the arrest itself, **24 of 25 arrested in 7.7-19.9 s** across 1★-5★ including 5 of 5 on foot (B#12);
the bust countdown in SECONDS with the right unit in every arm (both); the pure decay ladder
byte-identical over 5 seeds at 251 m from any road — 1★ 12.1 s, 2★ 30.1, 3★ 56.1, 4★ 90.1, 5★ 134.1,
exactly the cumulative cooldowns (B#12); the throw model exact to 0.04 m at six speeds (B#7); and
**no dead end found** — five worst service alleys, 40 s of full throttle into each, got out of all
five, 18.7-137.1 m recovered (B#12).

The car's handling numbers all hold: 0-50 in 3.092 s, 0-100 in 7.800 s, brakes 11.36 m/s2, coasting
58.7 s to 1 km/h (A#12). A's own earlier top-speed and coasting figures are recorded **void** — that
run hit a wall at 199 m.

### And the damage ladder does not reproduce at the quoted speeds (A#5) — unresolved
Nine arms, one wall, head-on along its own normal, standoff sized to the speed, all nine recording a
contact with impact speed and charged delta-v printed:

    at impact   charged dv   dv/closing   health      previously quoted
      9 km/h      2.72         1.09       0.987
     19           5.93         1.12       0.839       20 -> 0.94
     24           7.50         1.13       0.727
     39          12.29         1.13       0.223       40 -> 0.67
     49          15.49         1.14       WRECKED
     59          18.68         1.14       WRECKED     60 -> 0.21 ; 90 -> wrecked

Smooth curve, `dv/closing` a tight 1.09-1.14 — but the old pairs land on A's curve at about **two
thirds of the stated speed**. A explicitly declines to call it a regression because it could not
isolate: yawing the body scrubbed the velocity off through the tyres and **8 of 10 arms never
reached the wall** (impact speeds 0-2 km/h). The subject resisted the instrument. **The next round
should compare charged delta-v, not the speedometer**, and A's are above.

The mission consequence is independent of which curve is right: 49 km/h is a write-off and `ambush`
is driven at 58-79 km/h, so any head-on at chase speed ends the mission — **3 of 5 flagship runs and
2 of 5 evade runs ended by wrecking**, not by a mission rule.

## Missions and driving — playtest round 8

### The flagship's chase stage is LOST by obeying the HUD and WON by ignoring it — FIXED
Fixed in the commit that removed `ambush`'s marker. The root was that a GATE RULE put each of
three wrong markers on that one stage, so the property moved into `src/mission.js`'s
`defineMission`, where it is an authoring error a later round cannot satisfy sideways: a stage
posting a `marker` must carry a `reach` trigger and the marker must lie inside its radius. Five
gate rules in this tree had baked the marker in and all five are restated. What the player gets
instead was already on screen and is measured: `EVADING 16s` in the wanted strip and two `enemy`
blips at 128 m and 265 m. The original record follows.

### The flagship's chase stage is LOST by obeying the HUD and WON by ignoring it
Two arms, identical entry into `marlin-street`'s `ambush` stage at t=50.8 s, 2 stars,
empty world so only the mission and the police are in play. Byte-identical on a re-run.

    obey the arrow   drove to the marker it points at and stopped
                     -> arrow 1 m, arrested 88 s in, MISSION ABORTED at 142.4 s, 3 of 6 stages
    ignore it        drove away at 40 km/h
                     -> `evaded` fired, stage advanced, MISSION PASSED at 273.7 s, 4 stages

`src/missions.js` gives `ambush` a `marker` and **no reach trigger**; its only exit is
`{ all: [timer 2 s, evaded] }`. So the one navigational cue on screen points at a spot
where nothing happens, and arriving there and stopping is exactly how you get arrested at
the 2 stars the stage's own `onEnter: { setWanted: 2 }` just gave you. The arrow and the
subtitle give opposite instructions.

**Third instance of the family CLAUDE.md records twice** under "A marker rule produced the
defect it did not forbid". Both recorded instances were about WHERE a marker sits. This one
is that a **flee** stage has a destination marker at all. The property to assert is not
another rule about marker placement: *a stage whose exit condition is not positional must
not post a positional cue.*

### You cannot drive through this city without running people over — FIXED for a car on the road
Three causes, each measured and each fixed. The headline: **a car wholly inside its own
carriageway now hits nobody — 1.70 /km before (16 of 31 contacts), 0.00 /km after (0 of 34)** over
~10 km with 64 peds and no traffic, five seeds.

    the whole crowd's clearance beyond the kerb   p01  -2.47 m -> -0.00 m
    on streets <= 3.3 m wide                      p05  -0.69 m -> -0.00 m
    deepest ped inside a carriageway, 48-crowd         0.5878 m -> 0.0000 m
    baked pavement points inside a carriageway        35.30% -> 0.00%

1. **THE PAVEMENTS WERE IN THE ROADS.** A walk is offset from its OWN edge and `_blockedFraction`
   checked it against buildings only, so 2,302 of 6,521 baked points lay inside some carriageway,
   2,296 of them a NEIGHBOURING street's — a 2.8 m alley's pavement ran down the middle of a
   13.2 m tertiary road. Rejecting those is the obvious fix and costs 84% of the network (300 of
   1,870 survive at zero tolerance); the intrusion is 75.8% END-ONLY, so trimming both ends
   removes 7.55 km of 88.23 and keeps 1,631 of 1,870 pavements.
2. **THE CORNER HANDOVER WALKED THEM ACROSS JUNCTIONS.** With (1) fixed, every remaining in-road
   contact was at walk node 0. A detour waypoint at the intersection of the two pavement lines
   routes them round.
3. **SEPARATION PUSHED THEM IN AND NOTHING PUSHED BACK.** `_laneOf` points away from the road and
   `_pushOut` covers the building side; neither covers the crowd shoving somebody sideways.

**The total rate did not move (3.29 -> 3.26 /km), and that is the instrument.** Every remaining
contact has the car straddling or beyond the kerb — the follower CLAUDE.md already records driving
into buildings at 3.3/km with zero traffic and zero pedestrians. So the rate cannot judge this
fix and the in-lane split can. Still open: the autopilot's own lane-keeping (#84/#87), and a 2.8 m
alley has no room for a 1.9 m car and a pavement.

Four things my own work got wrong on the way, all measured and recorded in the source: the road
test first went into `_blockedFraction`, where a wall-clip tolerance rejected what the trim should
fix (1,102 baked against 1,721 predicted); the push's `BUILDING_MARGIN` standoff WAS its
displacement, a 0.29 m hop on 2.7% of ped-frames; halving the walk speed on each such push took a
kerb-walking ped under the stuck threshold in four frames and despawned 50 in 90 s; and the push
resolved one kerb, so a junction left peds 0.59 m inside the crossing street. The original record
follows.

### You cannot drive through this city without running people over
24 autopilot legs, 12.91 km, traffic 0 so pedestrians are isolated, on the lane the game
draws:

    peds 64   53 struck, 11 killed, 21 hit-and-run charges   4.11 /km
    peds  0   0 struck over the identical 12.91 km           0.00 /km   <- control
    speed caps 10 / 20 / 35 km/h -> 3.25 / 4.65 / 4.42 /km   flat over 3.5x

Flat across the speed range, so it is not a speed problem. The bodies land **2.28–3.09 m**
from the route centreline while the car is 0.66–1.95 m off it — they are in the
carriageway. And they do not yield: held a dead-straight line at 11 km/h, a pedestrian
entered at bearing −0.34 / 17.7 m and the bearing NARROWED to −0.24 as range fell to 8.1 m.
8.5 s of warning, 8 people in the windscreen, knocked down without steering.

The cost of care, one 495 m leg hand-driven on `look()` alone:

    35 km/h cap                    515 m in  54 s, 1 hit
    16 km/h cap                    500 m in 110 s, 1 hit
    stop for anyone <20 m      307 of 495 m in 400 s, 0 hits, 328 s stationary
    stop for anyone <35 m          151 m in 400 s, 0 hits, 376 s stationary

**The only two options on that street are "run somebody over" or "don't arrive."**
Distinct from the known 3.3/km item, which is the follower hitting BUILDINGS.

### A live scene takes the objective band and nothing below it can ever show — FIXED
A scene is now discharged `LAW_NOTICE_S` (4 s) after the player stops at it, which is already
this file's answer to "how long does a law line stay on screen after the thing it reports".
Measured, 600 s parked at a scene:

    band from `law`     600.0 s -> 4.52 s   (0.50 telling + 4.02 acknowledging)
    band from `mission`   0.0 s -> 595.5 s
    distinct lines            1 -> 3        instruction, acknowledgement, what was below

Nothing about the crime moved, which is what made it safe to isolate: `cooperated` is latched on
the stop and its own comment already said it outlives the scene, and the leave branch only files
`hitAndRun` when the driver did NOT stop. Five arms confirm it — a driver who never stops is still
charged (fled 1, cooperated false), every stopping arm files nothing.

Two things my own gates got wrong on the way, both worth keeping: wanted-test §23(f) had been
sampling ONE point inside the window (180 frames at a local `DT = 1/60` is 3 s against a 4 s
constant — it would have failed at the file's outer `DT = 1/30`), and the first version of the
hud-cue bound capped the whole `law` occupancy, failing by 0.45 s because `_trackVelocity` smooths
towards the true speed so a car arriving at 20 m/s is TOLD to stop for ln(20)/6 = 0.50 s before it
is acknowledged as stopped. Only the acknowledgement is bounded now. Also noted: `_watchScene`'s
leave-branch early-return is now reachable only above `SCENE_LEAVE_M / LAW_NOTICE_S` = 21.25 m/s,
so the gate drives it at 29.75. The original record follows.

### A live scene takes the objective band and nothing below it can ever show
600 s parked beside a casualty 30 m from a job marker: the band showed ONE line,
`STOPPED AT THE SCENE / an arrest will not cost the job`, until an arrest broke it. In
another run that line held 360 s at 5 stars with no mission, distinct-line count over 240 s
of it exactly 1. `BAND_ORDER` puts `offer` last and `mission` below `law`, and `_watchScene`
clears `_scene` only when the player moves beyond `SCENE_LEAVE_M` (85 m) — stopping inside
it sets `stopped = true` with no timeout. One clipped pedestrian plus a stop hides the
mission objective, the completion line and every job offer until you drive 85 m.

### Being jammed has no cue, and the out is the control a player will not try — FIXED
`src/vehicle.js` now owns a jam detector and `composeStuck`, and `THE CAR IS WEDGED / reverse` is
a band tenant between `law` and `mission`. Measured at a real pin found by gridding the shipped
district — 388 candidate pockets, 5 real pins:

    (132.89, 221.48)   forward 0.183 m over 10 s, 94 contacts/s, reverse 28.7 m
    the playtester's   forward 0.34 m over 30 s, ~96 contacts/s, reverse 145.15 m

On the page: `stuckFor 4.05 s`, 473 contacts, 0 wrecks, and the DOM reads
`"THE CAR IS WEDGED" / "reverse"`.

Three derivations, each with its sweep. The throttle threshold is 0.5 and NOT `composeLaw`'s
0.05, because at 0.05 a legitimate crawl away spends 4.633 s under the stop threshold — longer
than the 4 s dwell, so the bust's constant would fire the cue on a careful driver. The dwell is
the same beat `BUST_HOLD_S` and `WRECK_HOLD_S` are, x10 of the 0.400 s worst pull-away at its own
throttle threshold. And the contact grace is `district/main.js`'s own dt clamp of 0.05 s, because
a wedged car is contact-free on 23.0% of steps with a worst gap of 0.0333 s — the first version
reset on any contact-free step and the cue NEVER FIRED.

Still open from #85/#89: a nose-in crash is both the crime and the immobilisation, and beyond the
pursuit's reach it is total immunity. The original record follows.

### Being jammed has no cue, and the out is the control a player will not try
Five identical rebuilds of one pin, 30 s each: full throttle forward **0.34 m**; full
reverse **145.15 m**. 34,296 wall contacts over 360 s of which 34,295 charged nothing, so
the car presses a wall at ~96 contacts/s for free. Engine power 0.46 — not powerless, just
pointed at a wall. The game does have the words: `composeLaw`'s `bustStuck` branch prints
"BUSTED IN — 4 s / reverse", the only place reverse is ever suggested, and it appears only
once an arrest is already running. Refines the known "pinned car rocks and the HUD says
nothing": the magnitude is 0.34 m against 145 m and the fix exists one tenant away.

### Smaller, from the same round — ALL SIX FIXED
- **The author's note as the game's first words** — `shakedown`'s `brief` now reads "Easy money.
  Two markers by the bayfront, a few hundred metres apart." and `mission-test` gates every
  player-facing mission string against twelve build-vocabulary terms, with the shipped line as its
  known-bad.
- **"watch the stars drop"** — fixed with the ambush marker; the subtitle names `EVADING`, the word
  `composeWanted` actually prints, read off that module rather than spelled again.
- **Two disagreeing distances** — the gap was exactly the reach radius at every range, 23.5-24.0 m
  against a declared 24. `MissionRunner.hud()` publishes the radius and the minimap draws the ZONE,
  so "0 m" is the moment the player is inside a circle they can see. Gated in `hud-cue` as an arc of
  the waypoint's own radius in pixels — a blip is 4.4-6 px, the ring is 25.3.
- **`shakedown`'s one-frame first stage** — the stage stays (on foot it is real, and `b`'s `onFoot`
  trigger routes back to it) and it gains a subtitle that is a SENTENCE OF THE BRIEF, which
  `mission-test` required and refused the first attempt at.
- **`MISSION FAILED` never read when the car is wrecked** — measured at 1.9 s of a 6 s hold, not
  never: the wreck line ate 4 s of it. The hold is now spent only on frames where `ended` wins the
  band, in both hosts: 1.9 s -> 5.9 s.
- **No repair short of a write-off** — FIXED, by the option the owner picked of the three:
  a garage you drive to, at **(-67.9, 60.3)**, 0.00 m off the centreline of a 6 m street and
  routable from the spawn in 44 route points over 340 m. Stop in the 12 m zone with a damaged
  car and it repairs after a 4 s hold; the three constants are `OFFER_RADIUS_M`, `BUST_HOLD_S`
  and `SCENE_STOP_MS`, passed in by the host from the modules that own them.

  Measured end to end, driving in from 15.7 m out: health **0.727 -> 1.000 at t=8.3 s** after
  12.2 m, with the band reading `GARAGE / stop here` then `REPAIRING — 4 s` counting to 1. It
  refuses a wanted car (4* for 10 s -> 0 repairs, "not while they are looking") and a moving one
  (5.75 s inside the zone at 2.45-5.78 m/s -> 0 repairs).

  Three things it turned up, all in the instruments rather than the feature. `MARKER_STYLE.shop`
  had sat in `src/hud.js` since the file was written with nothing ever posting one — the third
  style in that position after `vehicle`. `playtest`'s `look()` had no garage blip either, so a
  playtester navigating by it could not have found the garage. And **the garage's dwell was the
  third hold in `district/main.js` to be written into the HUD block instead of the sim loop**,
  which is the defect CLAUDE.md records for `bustWatch` and `wreckWatch`: under `?timeScale=40`
  a 4 s repair would have taken 160 s of simulated time. `playtest` had it in the right place, so
  no offline gate disagreed with the page — `boot-check` reads the dwell against the sim clock for
  exactly that reason.

### Smaller, from the same round — the original record
- **The first words of the game are a note to its own author**: the offer band reads
  `SHAKEDOWN / Two markers by the bayfront. Exists so the wiring can be checked in a
  minute. — 30 m`. That is `brief` in `src/missions.js`.
- **"watch the stars drop" names a cue that never fires.** 109 s of fleeing at 40 km/h:
  stars read 2 at every sample, `evade` 0.00 at 5 of 6; the count went 2 -> 0 in one step
  at the stage transition, after the stage was already won. `wantedNote` does change
  usefully (SEEN -> EVADING 11s -> SEEN -> REPORTED); the stars do not.
- **Two disagreeing distances for one objective**: `— 42 m` in words with the arrow at
  66 m. 66 − 24 (the trigger radius) = 42. The words count to the zone edge, the arrow to
  its centre; the words read "— 0 m" while the blip is still 24–30 m ahead.
- **`shakedown`'s first objective is "GET IN THE CAR" when you start it by driving in** —
  stage `a`'s only exit is `inVehicle`, already true, so it lasts one frame.
  `marlin-street`'s `toCar` has a long comment about this exact defect and works around it;
  `shakedown` never got that fix.
- **No repair short of a write-off.** 55 km/h into a wall -> health 0.39, still 0.39 after
  300 s parked. The only routes back to 1.00 are being wrecked or arrested, so the fastest
  way to fix a damaged car is to destroy it. (FIXED — see the garage above.)
- **Braking for traffic caused more collisions than ignoring it.** Flat out at 40 km/h
  ignoring traffic: 0 rams, 519 m, 48 s. Lifting off for any car within 25 m: 6 rams,
  357 m, 300 s.
- **`MISSION FAILED` is never read when the car is wrecked** — `wreck` outranks `ended` and
  the wreck hold is 4 s against `_endFor`'s 6.

### What the same playtester said is good, and worth not breaking
The car. 0–50 in 3.09 s, 0–100 in 7.80 s, top 145.8 km/h, brakes 10.5–11.9 m/s², coasting
from 100 km/h takes 60 s. Damage grades cleanly: 20 km/h -> 0.94, 40 -> 0.67, 60 -> 0.21
with power 0.88 and smoke 0.83, 90 -> wrecked. The wreck->respawn loop and the arrest both
read well. `eastbound`'s band is the clearest instruction in the game.

## Crime, damage and the police

### THE POLICE CANNOT HOLD YOU OFF THE ROAD — FIXED
An arrest is made by a PERSON, so the reach is the officer's and not the car's:
`RUN_SPEED * BUST_HOLD_S` = 7.0 * 4.0 = **28.0 m**, derived from two constants the game already
declares, with the walk refusable by the real blocker index. `holdRadius` still decides where the
CAR stops; `reachRadius` decides whether an arrest can be made.

    nearest road edge   arrestable BEFORE   AFTER      (longest contiguous hold vs BUST_HOLD_S)
    0 - 8.75 m                7/8            7/8
    8.75 - 16 m               0/8            8/8
    16 - 28 m                 0/8            6/8
    beyond 28 m               0/8            0/8       <- the stated design limit, both arms

End to end at 14.15 m off a road, four stars, on the brake: **0 busts in 200 s -> arrested at
7.3 s**. On-road is byte-identical between the arms (51.6% held, longest 4.00 s, bust at
t=7.8 s), which is what says the band widened rather than moved. The chase itself is unchanged:
spawns, lost, reroutes, deadEnds and minimum distance are byte-identical over three seeds, and
only 22 and 12 stopped unit-frames of 72,000 differ.

**The bound existed in THREE places and widening one did nothing a player could feel** —
`src/pursuit.js`, `district/main.js`'s frame loop and `tools/playtest.mjs` each re-tested the
held unit against the player with `holdRadius`. In that state `u.held` was true on 98.5% of
samples with a longest hold of 197.0 s and no arrest. All three now read the module. Still open
from this item: beyond 28 m it is immunity, which needs police who get out of the car. The
original record follows.

### THE POLICE CANNOT HOLD YOU OFF THE ROAD — playtest round 8, headline, verified
A blind playtester found it by playing: two arms off one seed, pedals and wheel only, no
teleports. Brake 5.4 m off the centreline and you are **busted in 11.0 s** with a unit
holding you on 41% of frames. Hold full lock for ~3 s first, stop 15.6 m off, and you get
**180.5 s on the brake at 4 stars with 0 busts**, held on 0% of frames. Reproduces
byte-identically across three runs. The arrest countdown can be killed mid-count: "BUSTED
IN — 4 s" was on screen, a touch of throttle and it was gone 1.75 s later.

**Mechanism, confirmed in the source.** `src/pursuit.js` holds on
`near.d <= this.holdRadius`, and `near` comes from `_closestOn`, which is the closest
approach of **the unit's own road edge to the player** — not the unit's distance to the
player. So the hold is a function of how far the PLAYER is from a road.

    holdRadius                  8.75 m   (widest edge 13.2 m / 2 + HALF_EXTENT.z)
    RESPONSE[].spotRadius   85..175 m   by star level

A 20x gap in radius, 400x in area, in which the police see you — which is what blocks the
evade timer — and can never touch you. `district/main.js` runs the identical check, so it
is not harness-only.

**Their exposure figure is wrong and the finding survives it.** They quoted 95.1% of road
positions, measured as room to park beyond 8.75 m before hitting GEOMETRY. The hold tests
distance to the nearest ROAD EDGE, and this is a dense network: measured on the pursuit
module alone, stepping off the widest edge's midpoint, units still held on 782-834 frames
of 1200 at 10, 12, 15 and 20 m, and only failed outright at 40 and 80 m. Gridding the
district at 4 m, against the real blocker index:

    clear of buildings                        107,958 of 130,620 grid points   82.7%
    ...and beyond the hold radius              70,908                          65.7% of clear
    ...and within 60 m of a road               34,559                          32.0% of clear

So **32%**, not 95% — still a third of the drivable, building-free area within a short
drive of a road, which is more than enough for a player to find by accident in their first
chase.

Not yet decided: whether the fix is letting a held unit leave its edge for the last few
metres, or letting line-of-sight at short range count as a hold. Either changes what
`pursuit-test` asserts, so restate its bounds in the same commit.


### #90 FIXED, and the diagnosis was half right: a second saturation was being blamed on the cap
The cap is a soft knee now — `src/wanted.js`'s `floorlessCharge`, `cap - (cap/2)^2 / raw` above
`k = cap/2` and linear below it, C1 at the join with no constant to tune. Strictly monotonic
everywhere, so no two severities ever charge the same, and asymptotic to the cap rather than
meeting it, which makes #80's invariant STRICT. On the pair the finding was about:

    22 vs 88 km/h into a car   clip 0.9854 / 1.0000   0.0146 apart
                               knee 0.7463 / 0.9400   0.1937 apart, x13.3

**But the flatness above 44.5 km/h is NOT the cap and no shape of cap can fix it.** `crimeScale`
is `severity / majorSeverity`, and `severityFor` clamps severity at 1 once the delta-v reaches
`killDv` — the right rule for DAMAGE, since one impact cannot cost more than the whole car — so
the scale reads **8.333 at 50, 60, 80, 110 and 140 km/h**, identically. Isolating one term at a
time:

    a wall           the knee bends at 20.5 km/h   the clip flattened from 28.5   the SCALE is flat from 44.5
    a civilian car   the knee bends at 16.5 km/h   the clip flattened from 22.5   the SCALE is flat from 44.5

So the knee recovers the band between the cap and the scale's own ceiling — 16 km/h wide for a
wall, 22 for a car, which is where ordinary street driving lives — and the finding's own headline
example at 88 km/h sits in the region only `severityFor` can reach. **That is a separate open
item: see #93 below.**

**One gameplay consequence, stated because it is visible.** A knee is asymptotic, so a SINGLE
110 km/h write-off into a building charges 0.9000 and reads **0 stars** where the clip charged
exactly 1.0000 and read 1. The argument for keeping it: `propertyDamage` has no `min`, which the
table says means "not on its own enough to make you wanted", and a ceiling set AT the lowest floor
granted precisely the star the missing floor denies — every floorless crime at high severity
landed on exactly one star whatever it was. It is not immunity, because offences stack: two
building hits are a star, and the 3,304 m drive that produced 11 of them reaches five either way.
The alternative is to give `propertyDamage` a `min`, which is retracted below for the same reason
it was retracted before: a floored crime is exempt from the cap and that re-creates #80's
inversion.

Also fixed in the same line: **`opts.scale` had no validation at all.** A NaN scale made `heat`
NaN and the meter then never rose again — `NaN >= 1` is false, so the player was immune for the
rest of the session with the HUD reading 0 stars and nothing in the console. A scale of −1 charged
0, a crime that makes you less wanted. Both are charged at the table value now and counted in
`stats.badScales`; `mutation-sweep`'s `scale-nan` and `scale-sign` are the two rows, the second
because a finite check alone does not cover the sign.

The offence floor is the BUILDINGS, not the driving: 3.3/km over 3,304 m with zero traffic and
zero pedestrians, 11 of 11 `propertyDamage` — the follower hitting buildings, #84/#87 territory,
and still open.

### #93 CLOSED BY MEASUREMENT — real in the scale, invisible in the outcome, dangerous where it is visible
The analysis below is correct and the fix should not be taken. The scale does saturate at 8.333
from 44.5 km/h. What was never measured is what the saturation COSTS, and the answer is nothing a
player can reach. `wanted-test` §f2 sweeps the unclamped scale against the shipped one over one
to six impacts:

       50 km/h  scale   8.33 ->   11.07   stars 012345  against  012345
       80 km/h  scale   8.33 ->   28.68   stars 012345  against  012345
      140 km/h  scale   8.33 ->   88.27   stars 012345  against  012345
      180 km/h  scale   8.33 ->  146.05   stars 012345  against  012345

The star ladder is byte-identical at every speed, because `civilianCollision` is floorless and
`FLOORLESS_CAP` is 1: the soft knee that #90 put in asymptotes at the cap, so a x17 larger scale
buys 0.06 of a star. The one crime where it is NOT invisible is the one with a floor and no cap —
`policeProperty` at 180 km/h goes **10.0 -> 175.3 of heat**, which is five stars from a single
ram and the meter saturated for the rest of the session.

So unclamping would move nothing where the entry said it would and would break the one place it
was not looking. The entry's own "every number in all four gates moves" was the tell: a change
whose only measurable effect is on gates is a change with no gameplay effect. Left as it is, with
the sweep committed so the next round does not re-derive it.

### #93 (original record) The crime scale inherits the damage model's clamp
Split out of #90, which was blaming this on the cap. `DamageModel._crimeScaleFor` returns
`severity / majorSeverity` and `severityFor` clamps severity at 1 at `killDv` (13.9 m/s), so the
crime scale saturates at `1 / 0.12 = 8.333` and a 50 km/h collision, an 88 and a 140 are the
same offence to `src/wanted.js`. The clamp is CORRECT where it is: health cannot drop more than
the whole car in one hit. What is wrong is reusing a damage-bounded quantity as a severity
report.

The lever is a crime scale that does not inherit the clamp — scaled off the raw delta-v ratio
rather than off clamped severity — and it is a bigger change than it looks: `crimeScale` appears
in damage-test, wanted-test §24, crash-test and boot-check's run-over arm, and every number in
all four moves. Needs #80's gate treatment, which means the sweep over speed has to come with it.

### #90 (original record) The cap flattens everything above one star
`FLOORLESS_CAP` is 1 and it CLIPS, so every floorless crime is flat from the scale at which
`heat * scale` first reaches 1 to the top of its range:

    brandish            flat over 80% of its severity range
    civilianCollision   76%
    reckless            70%
    propertyDamage      60%
    evading             20%

An 88 km/h head-on into an occupied car is flat against a collision at a quarter of that
severity. **The task's own earlier suggestion is retracted**: giving those crimes a `min`
removes them from the cap entirely and re-creates the inversion #80 fixed. The lever is the
SHAPE of the cap — a clip is the only saturation that produces a tie. A soft knee at k = 0.5*cap
leaves the linear region alone and bends only near the ceiling (unchanged below 0.5, 0.75 at raw
1.0, 0.90 at 2.5, 0.94 at 4.17). Needs #80's gate treatment: wanted-test §24 sweeps the
RELATION, and the same sweep must cover strict monotonicity in severity.

The offence floor is the BUILDINGS, not the driving: 3.3/km over 3,304 m with zero traffic and
zero pedestrians, 11 of 11 `propertyDamage`. That is the follower hitting buildings — #84/#87
territory — and the soft knee would not touch it, since those are all below the knee.

### #89 RE-MEASURED, and the remaining half is a STALEMATE rather than immunity
The cue half is fixed. The other half was "beyond the hold radius a nose-in crash is total
IMMUNITY — 1 of 14 run-ups into walls 8-18 m off the road was ever arrested", measured BEFORE the
28 m reach landed. 8-18 m is now inside the reach and `playtest --selftest` arrests at 14.15 m in
7.3 s, so that sentence is closed. What is underneath it is worse and was never named.

`tools/arrest-band.mjs` sweeps a stationary four-star player outward from a 412 m primary edge,
240 s per placement, with the on-road row as a control the tool THROWS without:

      placed   true road d   stars   units  held   seen%   closest   busts   ended
          0 m         8.0 m   4->0       6     1     97%     7.9 m       1   arrested
         15 m        22.9 m   4->0       6     1     87%    22.8 m       1   arrested
         30 m        37.8 m   4->4       6     0     93%    37.0 m       0   STALEMATE
         45 m        52.6 m   4->4       6     0     93%    51.7 m       0   STALEMATE
         60 m        67.5 m   4->4       6     0     85%    66.5 m       0   STALEMATE
         90 m        97.3 m   4->4       6     0     77%    96.2 m       0   STALEMATE
        130 m       136.7 m   4->4       6     0     55%   135.8 m       0   STALEMATE
        180 m       185.9 m   4->0       6     0      2%   185.8 m       0   escaped
        260 m       264.4 m   4->0       0     0      2%       n/a       0   escaped

**Both transitions land on a constant, which is what makes this a mechanism and not a story.**
Arrest needs a unit within `reachRadius` = max(holdRadius, RUN_SPEED * BUST_HOLD_S) = 28 m, so
22.9 m is arrested and 37.8 m is not. Escape needs the state out of ACTIVE, and `_evaluateContact`
holds it there out to `tune().spotRadius` = 150 m at four stars, so 136.7 m never decays and
185.9 m does. Between them the game can see you, cannot touch you, and will not let you go: five
of nine placements sat at four stars for the full 240 s with a unit 37-136 m away.

Neither radius is wrong on its own and both are honestly derived. **Nothing compared them** —
they live in different modules, and the ratio runs 3.04x at one star to 6.25x at five.

Two things that make the band ordinary rather than an edge case:
- **Neither host narrows it.** `_evaluateContact` short-circuits on `player.seen` and then on
  `this.losTest`, and `district/main.js` sets neither — its own comment says so. Spotting is pure
  distance with no line of sight, so a building between you and the unit does not help.
- **The whole off-road interior is drivable.** Flood-filling the district from the road network
  over positions where the five-circle body collider fits: 521,354 of 521,552 car-sized cells are
  reachable, and **53.56% of them are further than 28 m from any centreline**, worst 729 m. (The
  first version of that sweep reported the same 53% without the flood fill, which was a superset
  counting the bay; connectivity changed it by 198 cells, so the number stands.)

**The CLOCK half of the fix is derived and the TRIGGER half is not, and the obvious trigger is
wrong. Traced before writing it, so the next round does not write it.**

The clock is free. An arrest is made by a person covering ground at `RUN_SPEED`; the current model
evaluates that at one point and calls the answer a radius. Stated as a function instead:

    required(d) = max(BUST_HOLD_S, d / RUN_SPEED)

`reachRadius` is exactly where the two terms cross — `RUN_SPEED * BUST_HOLD_S / RUN_SPEED` is
`BUST_HOLD_S` — so this is **identical to today's behaviour at every distance the game currently
arrests at** and lengthens the countdown with the walk beyond it. 14.3 s at 100 m, 21.4 s at 150 m.
No new constant, and `wanted.js` can compute `d` itself: `reportUnits` already gives it every
unit's position and `_evaluateContact` already measures exactly that distance.

The trigger is the hard half. **Do not widen `u.stopped` from `reachRadius` to `spotRadius`.** Its
condition is `near.d <= reachRadius`, where `near` is the closest approach of the player to the
unit's CURRENT EDGE — so widening it to 150 m makes a unit clamp on the first edge that passes
within 150 m of the player instead of continuing to route closer. Units would stop further away
than they do now and the chase would get *worse*, which is the opposite of the finding. Measured in
the stalemate rows, units never stop at all: `held` is 0 at every placement from 38 m out, and they
mill about at 37-136 m, because no edge they are on comes within 28 m.

So the arrest cannot key off `u.stopped`. What it needs is "this unit cannot get closer" — the
minimum over the unit's reachable road of distance to the player — which is a graph query, or an
approximation of one via the plan's own assigned goal. That is a pursuit design change rather than
a constant, and it is the open half.

**CLOSED. Both halves shipped, and the entry had already done the hard part: it named the query and
ruled out the wrong version of it.**

`PursuitUnits.bestApproach(target)` is the minimum over all 935 edges of the point-polyline
distance, cached per target position. A unit now clamps at its edge's closest approach when that
approach is within `reachRadius` **or when it equals the network's minimum** — because then routing
on cannot help. **No epsilon**: both numbers come out of `_closestOn` on the same target, and its
`d` does not depend on `forward`, so for the minimising edge they are bit-identical.

**The premise was already proved by the table above and nobody had read it that way.** Over nine
placements the closest a unit ever got ran 7.9 / 22.8 / 37.0 / 51.7 / 66.5 / 96.2 / 135.8 m against
a true road distance of 8.0 / 22.9 / 37.8 / 52.6 / 67.5 / 97.3 / 136.7 — **agreeing to between 0.1
and 1.1 m at every row.** The network's own minimum IS what the pursuit achieves.

`arrestSeconds(d) = max(BUST_HOLD_S, d / RUN_SPEED)` is the clock the entry derived, in
`src/pursuit.js` because that is the module that owns both constants and already multiplies them.
`src/wanted.js` takes it as `player.holdSeconds`, the way it already takes `player.held`.

`arrest-band` re-run, same tool, same protocol:

      placed   true road d   stars   units  held   seen%   closest   busts   ended
          0 m         8.0 m   4->0       6     1     97%     7.9 m       1    31 s  arrested
         15 m        22.9 m   4->0       6     1     87%    22.8 m       1    30 s  arrested
         30 m        37.8 m   4->0       6     1     84%    37.6 m       1    37 s  arrested
         45 m        52.6 m   4->0       6     1     83%    52.5 m       1    46 s  arrested
         60 m        67.5 m   4->0       6     2     78%    67.3 m       1    45 s  arrested
         90 m        97.3 m   4->0       6     2     80%    97.1 m       1    46 s  arrested
        130 m       136.7 m   4->0       6     2     96%   136.6 m       1    28 s  arrested
        180 m       185.9 m   4->0       6     3     15%   185.8 m       1    33 s  arrested
        260 m       264.4 m   4->0       0     0      2%       n/a       0   240 s  escaped

**"no stalemate row: every placement was either arrested or escaped."** Five stalemates became
arrests.

**One row changed that was not a stalemate, and it is a real cost: 180 m went from escaped to
arrested.** Its `seen%` went 2% -> 15%, because units now park at the best approach instead of
milling, so the player is in contact more often and the escape clock never completes. So the
"stand still and wait it out" escape boundary moved from about 186 m to somewhere between 186 and
264 m. Standing still while the police can see you and have parked as close as the roads allow is
an arrest now; the way out is to MOVE, which #95's sign fix already makes work.

**`pursuit-test` isolates the two levers, because there are now two and a two-arm table cannot say
which bought what:**

    nearest edge      n   LEGACY   +REACH   +NETWORK FLOOR
    0-8.75 m          8      7/8      7/8       7/8
    8.75-16 m         8      0/8      8/8       8/8
    16-28 m           8      0/8      6/8       6/8
    28-999 m          8      0/8      0/8       8/8

Each lever's contribution is explicit and neither undoes the other. Three checks there were
restated rather than loosened — "beyond the reach it is immunity in BOTH arms, which is the design
limit" was right about the build it was written for, and `reachRadius`'s own comment had predicted
this: "driving a hundred metres into open land is still immunity ... it needs police who get out of
the car, not a bigger number here."

**And the field was silently dropped on its first wiring.** `_sanitize` is a WHITELIST that copies
into one reused object, and `holdSeconds` was not in it: both hosts set it, `bindPursuit` passed the
object through unchanged, and `_watchBust` still read `undefined`. An arrest 508 m from the nearest
road took 4.0 s instead of 72.7. **Caught by `stats.bustNoWalk`, the counter added in the same
commit because the fallback is the flattering one** — and then nearly misdiagnosed: a probe
comparing `player === session._wantedPlayer` inside `_watchBust` read false and sent me looking for
a second caller that does not exist. `_sanitize` is a copy, not a different source.

Six mutation rows, and three of them are invisible to every behavioural arm: `bust-walk-dropped`
(the whitelist again), `bust-hud-floor` (a 19.5 s arrest counting down from 4) and
`bust-clamp-down` (a host able to shorten an arrest).

**And the first version of the clamp was a widening INSIDE the reach as well, which the claim for
the change said it was not.** `near.d <= this.reachRadius || near.d <= best` admits every edge at
or below the best approach wherever the network gets inside 28 m, so units clamped on edges they
used to drive past and the hold arrived sooner than before. `boot-check` went from 3 of 3 passing
at HEAD to passing about half the time — the garage's wanted-refusal arm parks a four-star car
12 m from a road and was being arrested mid-dwell, reading `[law] BUSTED IN — 4 s / drive` against
the `[garage] GARAGE / not while they are looking` it expects. Three baseline runs at HEAD passed
in 347-367 s, SLOWER than the failing runs at 272-283 s, so neither contention nor duration
explained it. The condition is `best > this.reachRadius && near.d <= best` now, disjoint by
construction, and `arrest-band` and `pursuit-test`'s isolation table are unchanged by the guard.

Three runs with the guard: **PASS 81 checks at 235 / 232 / 237 s, 0 failures**, against the flaky
tree's PASS / FAIL(6) / PASS / FAIL(6) / PASS at 272-283 s. The spread is 5 s and the cadence is
back, which is the second thing the guard restored — the failing runs were slower *because* the
early arrest was doing extra work in two arms.

### #87 CLOSED — the "contact rate" was a frame counter AND the seed never reached the fleet
The entry's own next step was "hold the fleet's speed multiplier and sweep the player's, which
separates 'matches the flow' from 'is simply slow'". Run, in `tools/shunt-rate.mjs`, together
with the two arms it needed. **The headline number was not a rate and the guessed mechanism is
backwards**, and neither of those needed the isolation to see.

`stats.shunts` counted FRAMES. `hit()` has no per-car refractory, both hosts call it once a
frame for the worst contact, and it applies a shunt whenever the delta-v clears `SHUNT_MIN_DV` —
so a player leaning on one car counts once a frame. Reproduced over 5 seeds at each of 8 speeds:

    km/h   FRAMES   distinct CARS   frames/car   worst dv   health
      22       35               3        11.67      3.721    0.945
      29        7               1         7.00      4.783    0.972
      36        0               0            -      0.000    0.993
      38        0               0            -      0.000    0.994
      40       61               2        30.50      6.190    0.641
      43       56               2        28.00      6.756    0.713
      50       50               1        50.00      7.021    0.763
      61       49               2        24.50      9.191    0.395

**258 frames over 11 distinct cars, 23.5 each, worst 50 frames on ONE car.** So "19 shunts at
22 km/h against 0 at 36" is one to three CARS against none, and the entry's magnitude is out by
a factor of 23. Renamed to `shuntFrames` with `shuntCars` beside it, in both hosts.

**AND THE SECOND DEFECT IS WHY THE FIRST ONE WAS HARD TO SETTLE: `Session` NEVER PASSED ITS
SEED TO `Traffic`.** `PursuitUnits` gets `opts.seed ?? 0` and `Pedestrians` gets it; the fleet
line took `count` alone, so `Traffic` fell through to its own fixed default and **every Session
in a seed sweep held the SAME fleet.** Only the crowd and the police varied. It took three
readings of the same table to find, and the sequence is the entry's real content:

    1. five same-fleet seeds, events 3,1,0,0,2,2,1,2     "not a signal"      (right, badly argued)
    2. sixteen same-fleet seeds, 16/16 against 0/16       "real, deterministic"   (wrong)
    3. the seed wired through, sixteen FLEETS             flat                (the answer)

    km/h   cars per seed, 16 DIFFERENT fleets              cars   seeds with any
      22   1 0 0 0 1 1 0 0 0 0 1 0 0 0 0 2                   6        5/16
      29   0 0 0 1 1 0 0 0 1 0 0 0 0 0 0 2                   5        4/16
      36   0 0 1 0 1 0 1 0 1 0 0 0 0 0 0 1                   5        5/16
      40   0 0 1 1 1 0 1 0 0 1 1 0 0 0 0 0                   6        6/16
      43   0 0 1 0 0 0 0 0 0 0 0 0 0 0 0 0                   1        1/16
      50   0 1 0 0 0 0 0 0 1 1 1 0 0 0 0 0                   4        4/16

**6, 5, 5, 6, 1, 4 — flat.** The 36 km/h "zero" that this entry was built on is one fleet's
layout, and the 43 km/h cell the entry called hot is now the QUIETEST in the table. So the
non-monotonicity is not a property of the player's speed at all.

**I was right at step 1 and wrong at step 2, and step 2 looked decisive precisely because of the
defect.** 16/16 against 0/16 is not a stochastic reading — it is one world replicated sixteen
times, and the near-determinism that made it convincing is what should have made it suspect.
**A cross-seed column that is TOO consistent is evidence the seed is not reaching what you
varied.** The same tell fired twice in this round and I read it as signal both times: the first
contact of each drive hit a car doing **8.091 m/s in six of six seeds, identical to three
decimals**, which no set of different fleets can produce.

**The mechanism, asserted rather than guessed.** At the frame of contact, all 258: the car is
**AHEAD** of the player 258 of 258, its own speed is **0.00 m/s p50** — it is stopped — and the
player's is 3.92-5.98. The player rams a car, `car.stopS` holds that car still for 1.2-5 s
where it was hit, and a follower with no car-following term grinds on it. The entry's "a car
crawling at 22 is overtaken from behind" is the opposite of what happens, at every speed.

**ARM B, no fleet at all: walls are not a term.** 0 wall contacts and health 1.000 at every
speed from 22 to 72 km/h, arriving 5 of 5 — where WITH the fleet 72 km/h wrecks the car 5 of 5.
The entry says this by construction ("followPath has no car-following term") and nothing had
measured it. Settled cross-track p50 **0.086 m**, against `lane-keep`'s 0.087 m on a different
course: two tools, two courses, one follower.

**ARM C, the entry's own isolation. SINGLE-FLEET, and moot now that the effect is flat.** It was
run before the seed defect was found, so each scale is one fleet rather than three draws. Kept
because it is what the entry asked for and because its reading is clean on its own terms — and
labelled, because with the non-monotonicity gone there is no longer an effect for it to explain.
Shunt frames, 3 seeds against one fleet per scale:

    player km/h    22   29   36   43   50   61     fleet mean km/h
    fleet x0.6      0    0    0    0    0    0       24
    fleet x1.0     19    0    0   30   30   27       37
    fleet x1.5     17    0    0    0    0   30       50

"Matches the flow" predicts the clean band MOVES with the fleet, and it does not. **The x0.6 row
is zero at every player speed** — including 61 km/h against a 24 km/h fleet, which is the
largest relative speed in the table and the cell the hypothesis says should be worst. At x1.5
the 43 and 50 km/h cells are clean while 22 is not. What x0.6 changes is how much road the
fleet covers, so what the table is sensitive to is the ENCOUNTER RATE rather than the speed
difference.

**And the entry's operational advice DOES NOT survive.** "The parameter for any future round is
`maxSpeed: 10` (36 km/h), which is clean in both columns" is a statement about one fleet; at 16
fleets that cell reads 5 of 16, the same as 22 km/h. The fine grid that looked like a cliff
between 10.5 and 11.0 m/s — 0 frames to 61 — is the same single-fleet artefact.

What survives is the part that was never a count: **severity is monotonic in speed** — worst
charged dv 3.72 / 4.78 / 6.19 / 6.76 / 7.02 / 9.19 at 22 / 29 / 40 / 43 / 50 / 61 km/h. Speed
decides how bad a contact is. Nothing measured here decides how often you have one, except that
it is about 0.3 cars per 350 m drive and does not move with the player's cap.

**NOTHING IS LEFT OPEN IN THE ENTRY, and what the seed defect leaves open is bigger than it
was.** Every playtest round that varied `seed` and reported on traffic reported one fleet —
including the flow figures CLAUDE.md quotes ("a median 36 km/h, 90th 52, max 64") and round 8's
and round 11's ram counts. Those are single-fleet readings, not seed sweeps. They are not
necessarily wrong; they have one draw behind them where they read as having several.

Nothing was shipped against the game: both fixes are to the harness. `mutation-sweep`'s
`shunt-cars-frames` stops the frame count coming back and `session-fleet-seed` stops the fleet
un-seeding itself, and the second is the one with no other gate behind it — it is
behaviour-preserving for every caller that passes no seed, and every other caller in `tools/`
that passes one also passes `traffic: 0`, so nothing had a fleet to perturb and nothing failed.
`shunt-rate --selftest` asserts that two seeds build two different fleets, by their spawn EDGE
SET rather than by a derived statistic, because two fleets can share a mean speed and nothing
else.

#### THE ROUND THAT MEASURED IT AS "PARTLY FIXED, NON-MONOTONIC"
### #87 PARTLY FIXED, and the contact rate is NON-MONOTONIC in speed — 36 km/h is clean
The wreck at the entry's own speed is gone. `driveTo` to `marlin-street`'s pickup, 3 seeds each,
40 peds and 12 traffic, 350 m completed every time:

    maxSpeed   km/h   health   wrecks   shunts   knockdowns   crimes
        6 m/s    22    0.951      0       19          2         11
       10        36    0.989      0        0          2          5
       14        50    0.714      0       30          1          5
       20        72    0.000      3       27          1          4

**0 wrecks at 50 km/h where the entry measured a wreck at 43**, so the follower work closed that.
What is left is two things worth separating:

- **72 km/h still wrecks, 3 of 3.** The harness's autopilot is `followPath`, which has no
  car-following term at all — that lives in `src/traffic.js` and is for the FLEET. So `driveTo`
  does not avoid traffic, by construction, and a round that reads "driveTo wrecked the car" as a
  game defect is reading an instrument property. Round 11 flagged the same thing about its own
  `maxSpeed: 12` and labelled the strikes as its parameter rather than the game's difficulty.
- **The contact rate is NOT monotonic in speed, and that is the new finding.** 22 km/h gives
  **19 shunts** where 36 km/h gives **0** — slower is worse. The likely reason, labelled as a
  guess: the fleet's own median flow is about 36 km/h, so a car crawling at 22 is overtaken from
  behind and a car at 50 overtakes into them, while 36 matches the flow and meets nobody.

**So the parameter for any future round is `maxSpeed: 10` (36 km/h), which is clean in both the
damage and the shunt columns**, and that is a more useful thing to take from this entry than the
wreck it was filed about. The guess about WHY wants one isolation nobody has run: hold the fleet's
speed multiplier and sweep the player's, which separates "matches the flow" from "is simply slow".

#### THE ORIGINAL RECORD
### #87 (as filed) driveTo wrecks the car in 200 m: 13 civilianCollision in 32 s at 43 km/h
`detail lost` beyond the subject line.

### #85 FIXED — the wedged cue exists, is gated, and names the control that works
`composeStuck` is in `src/vehicle.js` (`THE CAR IS WEDGED`, with the out SIGNED on the jam's
direction: a nose-in jam is told to reverse, a tail-in jam to drive). Gated in `hud-cue` and by
`boot-check`'s wedged arm, which asserts three things — the car genuinely got wedged rather than
wrecked or timed out, the line reaches the page with its one word, and the line is GONE once the
car frees itself, so it is not a stuck panel.

Round 10 measured the shipped behaviour from outside: the cue fires **8 of 8 on genuinely pinned
arms with 0 of 13 false positives** on arms that slid along a wall, and reverse recovers
**131.69 m against 0.52 m forward**. So both halves of the entry are answered — the HUD says
something, and the thing it says is the control that moves the car.

#### THE ORIGINAL RECORD
### #85 (as filed) A pinned car rocks 20 degrees back and forth for ever, and the HUD says nothing
`detail lost` beyond the subject line.

---

## Budget and rendering

### #75 MEASURED — derivation (b) cannot fire if it is recomputed, so it fires only by being frozen
**DECIDED 2026-10-17 (#64): (a), the capability bound, on a road-course baseline — warn 1,400,000, fail 2,180,000.**

`detail lost` beyond the subject line, so the entry is reconstructed from `tools/budget.mjs`'s own
header and the committed artifact. Nothing was run for this: both numbers are in `docs/drive-traffic.json`.

    metric       p95        warn        fail       headroom vs warn   vs fail
    drawCalls    241         275         440            +12.4%         45.2%   PASS
    triangles    852,605     830,000   1,850,000         -2.7%         53.9%   WARN

**The two metrics have diverged, and the comfortable one is the one the gate's own header calls
the wall.** That header opens "Phase 1's Risk 1 was that submission cost, not triangle count, is
the wall". Against the 2026-09-01 re-derivation (draw p95 228, triangles p95 726,597):

    draw calls  228 -> 241       +5.7%
    triangles   726,597 -> 852,605  +17.3%     3.0x faster

Which is what efficient content growth looks like here: `shadow-bill` says a triangle added to the
crowd, either car pool, the signage or the facade trim costs TWO in the gate's number and ZERO
draw calls, so detail added inside existing instanced meshes multiplies triangles and does not
touch submission cost at all.

**And the arithmetic that settles what kind of threshold (b) is.** `budget.mjs` now computes both
derivations rather than quoting them (`derivations(p95, max)`), on today's artifact:

    (a) capability bound, 1.6x / 2.5x the measured MAX     warn 1,383,533   fail 2,161,770
    (b) headroom ratchet, p95 / 0.878                      warn   971,076
    shipped (the tighter of the two, frozen 2026-09-01)    warn   830,000   fail 1,850,000

**(b) recomputed today is 971,076, above the p95 it is derived from — because (b) IS p95 / 0.878,
so recomputing it always places the warn 14% above whatever the content currently is.** It can
never fire when recomputed; it fires only because it was frozen at an older p95. So (b) is not a
bound on anything, it is a growth detector with a date on it, and the entry's title is exactly
right. The header's own last paragraph predicted this in as many words — "under (b) the triangle
warn had only 13% headroom left on the OLD metric, so that threshold was close to firing on
ordinary content growth before any of this" — and deferred the decision.

**NO THRESHOLD IS MOVED, and that is deliberate.** Choosing between a capability bound and a
growth detector is the decision the header deferred, CLAUDE.md's rule is that a gate is never
loosened silently, and it is a judgment about what the project wants the gate to protect rather
than a measurement. What this round removes is the need to recompute the inputs to make it.

**What IS fixed is the gate lying about it.** `headroomPct` was computed against `r.fail` alone,
so the triangle row printed **53.9% headroom beside the word WARN** — and CLAUDE.md has recorded
that for several rounds ("the gate's own headroom % column is measured against the FAIL line, not
the WARN line, so it reads comfortable while the warn line is close") while the code still only
had the fail figure. It prints the warn figure first and signed now, so an over-warn row reads
`-2.7% of warn`. This file's own history contains a round that explained a WARN away; a gate
printing 53.9% next to it was helping.

### #64 FIXED — the budget gate drives the road course, and its triangle threshold is the capability bound
**Decided by the owner on 2026-10-17: derivation (a).** #75 had settled what (b) is — recomputed it
always lands 14% above the p95 it comes from, so it fires only by being frozen — and the choice
between a capability bound and a growth detector was the owner's, not a measurement.

**The course moved in the same change, as this entry said it should.** `drive-through` drives the road
graph (src/roadpath.js's tour of the same route, its own follower), body collision ON, for ONE full
lap; `DRIVE_COURSE=straight` keeps the old course for re-measuring old artifacts. The lap is the
stop now because the straight course never finished its three circuits either (its baselines read
`laps_completed: 1`), and the road course, at a p50 of 39 km/h, covered 1,075 m of
3,264 in the old 300 s cap: a third of the route. A full lap is 660-709 s of wall clock on an idle
box, and every artifact records `course`, `body_collision`, `ended`, `route_length_m`,
`stuck_teleports` and a `drive_ledger` of everything the net did.

**Two defects were in the way, and the verification laps found both.** The first lap held for its
whole net behind an oncoming fleet car in the same physical lane — every route lane was on the
driver's LEFT, which is #127. With that fixed the lap completed, and the ledger's new impact log
showed the net feeding itself: one contact at a one-way jog on Main Street east, then four more as
each stuck-teleport put the car down facing due north (`placeAt`'s default yaw) 3.9 m from the
parking lane. Teleporting along the course took that lap's 5 teleports and 13 applied impacts to 1
and 3-5 in the three baseline runs. What is left is three sites, all filed as `wall` — course index
111-112 north of Five Points, the jog's exit at 174, and index 370 at (653.5, -346.9) at dv 11.1 —
and src/vehicle.js files a parked-car contact as a wall too (#126), so which of them are cars is
not yet known.

Three runs on an idle box, at commit 6b47266, with the course on the right side of the road (#127):

    run   ended            frames   m driven   teleports   tri p95    tri max    draw p95 / max
    1     course driven      277     3,158           1    832,174    872,882   225 / 252
    2     course driven      261     3,153           1    834,484    875,880   225 / 253
    3     course driven      270     3,128           1    845,957    861,880   236 / 243

    run   the drive's net: repairs (min health), heat clears, holds, knockdowns; applied impacts by kind
    1     4 (0.372), 6, 1, 1; wall 4
    2     6 (0.341), 10, 0, 2; vehicle 1, wall 5
    3     3 (0.374), 3, 0, 0; wall 3

    triangles  warn 1,400,000  fail 2,180,000   1.6x and 2.5x the worst max 875,880, rounded DOWN to 10,000
    draw calls warn 275       fail 440        unchanged: (b), and the decision was about triangles

The p95 spread across the three runs is 13,783 — within one session, which CLAUDE.md says is
the only kind of comparison this gate supports. `tools/budget.mjs` carries the three runs as
`BASELINE` and types the thresholds beside them; its selftest re-derives them, so a hand edit to
either fails it.

#### THE BLOCKED RECORD
### #64 Re-baseline the budget gate on the road course — STILL BLOCKED, and on a decision not a measurement
`src/roadpath.js` is the real fix for the autopilot driving through a third of the city, and it
is not the gate's course yet, because changing what a gate measures needs a fresh baseline and
the triangle warn is unresolved.

**#75 narrows the blocker rather than clearing it.** The triangle warn is now known to be a frozen
ratchet whose recomputed value (971,076) sits above the p95 it derives from, and the draw-call
metric that matches the gate's stated purpose is at +12.4% of its warn. So what #64 waits on is
the deferred choice between derivations (a) and (b), which is one decision and not more
measurement. Taking the road course would reset the baseline for both metrics at once, so it is
the natural moment to settle the threshold too rather than carrying a frozen one onto a new course.

### #42 MEASURED — the stall gate WARNs at N=5 on a clean box, and the spread is the scheduler's, measured
PROGRESS.md's 2026-08-30 protocol — N>=5 sequential runs, median and p80 — run for the first time on
a box with nothing else alive: a fresh 4-core container, load average 4.15 median over 45 samples,
which is the run's own browser. `docs/stall/head-9fad52a/`:

    runs        8.6  17.2  10.6  9.1  8.0 ms      median 9.1   p80 10.6   against warn 8 / fail 16
    verdict     WARN on both statistics, one run in five over fail

**The verdict is WARN, and what it measures is mostly the box.** Two readings say so, neither of
them an argument:

- **Runs 1 and 2 did byte-identical streaming work** — 158 loads, 168 unloads, 263 LOD swaps — and
  read 8.6 and 17.2 ms. Same work, x2.0. (The five runs do not all do the same work: the gate stops
  at a 300 s wall-clock cap, so how far it drives depends on how fast the box renders, and runs 3
  and 5 covered 3,185 and 3,527 m against ~4,000.)
- **The worst live step costs twice the whole chunk's offline price.** `tools/append-cost.mjs`
  (min of 5 passes, deterministic) prices chunk 0,-2's repeat build — all nine buildings — at
  3.92 ms; the chunk-steps ledger on the same box saw ONE `append:near` step on that chunk take
  7.7 ms. The worst single building in the district appends in 1.40 ms, and a slice can only
  overrun its 3 ms budget by one building, so a step past ~4.4 ms is carrying time beyond the
  facade kit's WARM cost.

What the second reading cannot say is WHOSE time that is, and there are three candidates:
SwiftShader's raster threads competing for four cores (load 4.15 says they are), a V8 garbage-
collection pause (which a GPU machine would pay too), or the same code running colder in the page
than in node's best of five. The measurement that separates the first from the other two is a
fixed, non-allocating workload timed on the main thread during the same drive — its excess is
preemption alone.

**Run (`DRIVE_JITTER=1`), and the scheduler alone is the size of the spread.** A loop calibrated to
1.0 ms, sampled once per rendered frame INSIDE the sim loop, where `world.update()` and so the slices
run:

    114 frames   p50 1.1   p99 5.7   max 12.3 ms    worst stretch 11.3 ms    3 samples past x5
    the same drive's worst slice: 8.2 ms

11.3 ms of pure preemption, in the slices' own phase, against a stall spread of 8.6 to 17.2 ms on
identical work — and 114 samples is a LOWER bound on what the thousands of slices in a run can meet.
So the run-to-run spread that carries this gate across its warn and fail lines is the box's,
measured; GC and colder code are not needed to explain it, though nothing here rules them out for
the residue. **The gate's stall verdict cannot be certified on a SwiftShader box at all**: the build's
own cost — 3.92 ms for the worst whole chunk, 1.40 ms for the worst building, warm and deterministic
— sits inside the budget with room, and the browser number adds a scheduler term that is as large
as the threshold. That is a statement about the instrument on this hardware, and no threshold moves.

**And the first version of the probe measured a different phase and read 17x worse.** On a 25 ms
timer it sampled BETWEEN frames, while SwiftShader's raster threads work on the frame just submitted:
median 18.5 ms for the same 0.9 ms loop, 11,050 of 11,560 samples past x5. True, and about another
quantity — the timer never fires where the slices run. Both artifacts are kept
(`jitter-interval.json`, `jitter-simloop.json`), because the gap between them is the finding that a
probe's PHASE is part of what it measures.

The chunk-steps run itself (`chunk-steps-traffic.json`): worst slice 8.4 ms = dispose 4.7 + steps
3.2 + scan 0.5, ledger 0.00 ms from the gate's own number. **And that tool had been attributing a
different drive since 2026-09-25**: it copies the gate's autopilot and never turned body collision
off when the gate did, so it measured a car wrecked ~10 s in and teleported round the route.
`chase-harness` had the same drift. Both fixed in 33e2e1c, and both now print the state before and
after the switch.

#### THE ORIGINAL RECORD
### #42 Chunk stall: attributed and structurally improved, but the gate verdict is unresolved
`detail lost` beyond the subject line. `chunk stall ms` is unusable while anything else runs on
the box — see CLAUDE.md.

### #48 REFUSED by blind review — kernel 3 was preferred in 0 of 6 pairs, and the reviewer recovered the assignment in 6 of 6
src/post.js's own record had already priced the trade and could not settle it, which is why it was
parked for a reviewer: at the shipped intensity 8.5, kernel 3 (a 32-tap spiral with a
uniform-solid-angle elevation) grounds feet and props harder — foot 0.797 -> 0.850, prop@18.8
0.232 -> 0.281 — and darkens the corridor seam, 0.9147 -> 0.9509. Whether a viewer sees the
grounding or the seam is a judgement, and numbers alone could not make it.

**The pair:** `aok0` (the shipped legacy twelve) against `aok3`, ONE page load, both hero framings
at noon, dusk and night, the arms proved distinct on the kernel alone (radius 0.6, intensity 8.5,
strength 1, floor 0.04 identical). Corridor noon's facade band carries 19.4% of samples >4/255
apart, above blind-compare's 8% floor. Scrambled per pair, A was the shipped arm in 3 of 6. One
blind Opus reviewer, confined to the PNGs and the generic image tools.

**The verdict, decoded:**

    reviewer's "D" (the arm with an extra layer of soft, wide occlusion)   kernel 3 in 6 of 6
    reviewer's preference                                                  the SHIPPED kernel, 6 of 6
    confidence                                                             2-3 of 5; whole-frame D/L 0.979-0.993

**And its reasons are the record's two numbers in a viewer's words.** Against kernel 3: "a one-sided
dark skirt on the wall face" — pillar faces 27-36% darker and their feet 51-59%, with the pavement in
front within 1% — plus darker plates and windscreen bottoms, "surfaces a photograph would show
evenly lit". That is the seam. For it: "cars look heavier", a soft skirt on the road beside them,
stronger kerb faces. That is the contact gain. Recesses a draw; no grain or halo specific to either
arm. So two independent instruments — the record's measurements and a blind eye — agree on the trade,
and the eye says the seam costs more than the grounding buys. **The shipped kernel stays**;
`aoKernel: 3` remains a sweepable option in post.js and an arm in tools/ground-albedo.mjs. The 6.5
pairing was not sent: the record had already refused it at thirteen to one (reveal contrast -21%
for a 1.6% lighter seam).

**What the reviewer found wrong in BOTH arms**, which outlives the question it was asked:
  - lit shop windows at night go dark beside every pillar — 0.004 against 0.11 over 24 px — which is
    #114, filed below, because it looks like AO multiplying EMITTED light;
  - a wall-mounted menu board darkens the pillar around it to 25-35% of its open value;
  - soot-like smudges under cornices, and dark rings in the cars' wheel wells;
  - and a capture note: tree-shadow flecks change between the two arms (corridor noon's road box is
    81.8% byte-identical where the sky is 99.8-100%), so the foliage's shadow is a clock
    tools/hero-shots.mjs does not pin.

#### THE ORIGINAL RECORD
### #48 aoKernel 3: parked deliberately, needs a reviewer not a decision from me
`detail lost` beyond the subject line.

### #114 FIXED, and a blind reviewer preferred it 3 of 4, decisively at night — emitted light is exempt from the screen-space AO, by a share the lit materials tag themselves
Found by #48's blind reviewer in BOTH arms, so independent of the kernel: in fivepoints-night a lit
shop window beside the MARROW & VINE pillar rises from 0.004 to 0.11 (linear luma) over the 24 px
next to it, and corridor-night "shows dark streaks flanking every pillar". 0.004 / 0.11 = 0.036,
the AO floor of 0.04 reached through the tonemapper's toe.

**The control first, because "it looks like AO" is a diagnosis.** One page load, the same frame
with the composite's AO strength at 0: the window beside that pillar reads **0.199 of its AO-off
value at the pillar's edge and recovers over 20 px** — the band is the AO, not the facade's
emissive texture.

**The defect is half of an argument the composite already made.** It did `color = scene * ao +
bloom` under a comment saying AO spares the bloom because "bloom comes from emissives — lit
windows, lamps, signage — and those are light sources, not surfaces receiving ambient". Right, and
it covered the blurred glow added on top; the window's own pixels are in `scene` and were
multiplied like a wall. A guard right about what it protects and silent about the case next door.

**The fix.** Only reflected light is occluded, so a pixel whose light is a share `e` emitted wants
`mix(ao, 1, e)`, and nothing downstream of the material can recover `e`. So every lit material
says: one patch to three's `opaque_fragment` chunk — the last line every lit material runs, where
`outgoingLight` and `totalEmissiveRadiance` are both in scope — writes the emitted share of the
pixel's luminance into the scene target's alpha, which nothing else reads (HalfFloat RGBA; bloom
and AO read rgb and depth; the canvas has no alpha). The composite decodes it behind a runtime
uniform, `aoEmitExempt`, whose 0 is the old composite bit for bit, so a before and an after come
off one page load.

**The encoding is NEGATIVE, `-(1 + e)`, and that is the safety argument.** A tag lives in [-2, -1]
and nothing an untagged pass leaves does (clear 1, unlit and unpatched materials 1, background 0 or
1). And every blended draw over a tagged pixel can only REDUCE what it decodes to: this build's
normal blending leaves `s + a(1 - s)` in alpha and its additive `a + s`
(`blendFuncSeparate(SRC_ALPHA, ONE, ONE, ONE)`, read off the vendored bundle — I had written `s^2`
from memory and corrected it), and both move a negative tag toward "nothing emitted". A positive
encoding inverts that: the shopfront soffit glow is additive at alpha 1, and over a wall tagged
`2 + 0` it decodes as all emitted and lifts the wall's occlusion entirely. Wrongness here can only
cost exemption, never invent it. Only OPAQUE lit materials are tagged: a transparent one's alpha is
its coverage, and tagged it blends as `src*(-1) + dst*2` — measured, a half-coverage white pane went
from luma 0.839 to 0.000. The district's road markings are such a material.

**Measured, three arms off ONE page load** (`aoOff`, `aoEmit0` = before, `aoEmit1` = after,
tools/ground-albedo.mjs), proved distinct on the one field they differ in:

    the reviewer's pillar, fivepoints-night, the lit window from the pillar's edge, / AO-off
      x       1300   1304   1308   1312   1316   1320
      before  0.199  0.320  0.672  0.786  0.863  0.999
      after   0.908  0.923  0.962  0.974  0.985  1.000
    the remaining 3-9% is the glass's REFLECTED share, correctly still occluded

    every pixel the old composite darkened by more than a tenth, by its AO-off luma
                          fivepoints-night         corridor-night           noon, both framings
      luma >= 0.15        p50 0.865 recovered      p50 0.000, 7.7% > 0.5     p90 0.000 in every band
      0.05 - 0.15         p90 0.805                p90 0.206                 (recovered > 0.5 on
      0.01 - 0.05         p90 0.612                p90 0.021                  0.1-5.7%: the crowd and
                                                                              trees moving between arms)

**And what each surface TAGS as, read rather than inferred**: `postParams().debugEmitShare` draws
the decoded share as grey, and `aoEmitShow` captures it beside the three arms.

    frame                share > 0.05   > 0.5    where the share is 0, after == before on
    corridor-night          5.47%       1.27%    99.23% of pixels
    fivepoints-night       13.93%       7.19%    94.53%
    corridor-noon           0.00%       0.00%    92.64%   share 0 on 1,439,953 of 1,440,000 px
    fivepoints-noon         0.01%       0.01%    93.66%   the signal lenses, and nothing else
    (the pixels that differ where the share is 0 are the crowd, the traffic and the foliage moving
     between the arms; the share map is a separate page load, so it is a mask and not a pairing)

Lit glazing, signs and lamp heads tag; awnings and sign boards read 0. The deli's
glass in the corridor reads about HALF emitted, brighter toward its head — the rest of its light is
the street lamps and the canyon reflected in it — which is why it recovers 0.55-0.94 of the way
rather than all of it. That is the fix being right, not partial: reflected light is what AO is for.

**Noon does not move**, and that is by construction rather than by luck: the facade and trim
emissive intensities are 0 at noon and golden, so the share is 0 on every building surface and the
exemption has nothing to act on. The emitters that are lit at noon — signal heads, car lamps — are
emitters, and exempting them is the fix.

**The gate is a page, because nothing offline compiles a shader.** `tools/ao-emit.mjs`, 2.4 s: a
wall of three panels — all emitting, half emitting, none — each with a pillar against it, an
additive overlay across the foot of two of them and a transparent lit pane on the third, rendered
through the real PostStack in the same three arms. 16 checks, including the defect itself measured
LIVE every run (the before arm darkens the window to 0.463 of AO-off at p50), the fix (0.986 of the
way back), the wall and pillars byte-identical to before, the half panel exempted IN PART (0.564),
the overlay over the wall not lifting it, the pane still blending, and a frame-wide invariant — every
channel of every pixel of `after` lies in [before, off] to within one code value: 0 of 294,912
outside. Selftest on a real report with 13 known-bads. On mutation-sweep's offline list with six
rows (`emit-exempt-off`, `emit-tag-unsigned`, `emit-tag-binary`, `emit-tag-all`,
`emit-tag-transparent`, `emit-uniform-unwired`), each of which renders a plausible frame and passes
every other gate, because no other gate compiles a shader. Swept: **six of six caught, every one by
`ao-emit` alone** — which is the claim in that sentence measured rather than asserted.

**The blind review.** Both framings at dusk and night, one page load per framing, `aoEmit0` against
`aoEmit1` scrambled per pair (A was the fix in 2 of 4), one blind Opus reviewer confined to the PNGs.
The set had to be forced past `blind-compare`'s 8% signal floor and say why: the change is LOCAL
(lit glazing beside occluders, 1.6-6.7% of samples per pair), and noon was left out because its
own crowd-and-foliage motion between arms (6.4%) is as large as night's signal. Decoded:

    pair               reviewer's "darker arm"     preferred          confidence
    corridor-dusk      the old composite           the fix            2
    corridor-night     the old composite           the fix            4
    fivepoints-dusk    the old composite           the old composite  1, "close to a tie"
    fivepoints-night   the old composite           the fix            5

**They recovered the assignment 4 of 4 from the pixels**, and their night reasons are the defect in
a viewer's words: the old arm "darkens glowing windows, lit shop glass, signal lamps and a lit sign.
A photograph can't do that" — the lit menu board's edge at 0.23-0.26 (a 102-level drop), dark smears
on the glowing glass beside every column, a halo on lit glass around a pedestrian's head, the
pedestrian signal heads dimmed 24-30% and the LEMON street sign 25%. Static pixels darker by more than
10 levels in the old arm: 0.08% / 0.28% at dusk, 0.81% / 2.97% at night, which is where the
preference is. The one pair that went the other way did so at confidence 1, on the old arm darkening
the top edge of lit upper-floor panes "as the window reveal shading a recessed pane seen from below"
— and the same reviewer called its band beside the shop column "too strong: 0.19 at the junction".

**What they found wrong in BOTH arms**, which outlives the question: a regular pattern of pale blue
ellipses on the road at dusk (#116 below); polygonal wheels and an oversized dark ring around a white
car's wheel arch (cars live line, item 4); dark pools at pedestrians' feet that move with them; a
figure washed out by glow where it overlaps a sunlit car roof; and by eye only, cut-out leaf cards,
flat lightbox shopfronts at night and uniform-width road cracks.

**What it does not fix, measured, and it is a different term — filed as #115.** In the corridor's
deli colonnade the glass beside each pillar comes back, and the strip of the PILLAR'S OWN FACE beside
it stays nearly as dark as it was: 0.612, 0.321 and 0.173 of its AO-off value at 12, 8 and 4 px from
the edge before, 0.640, 0.364 and 0.205 after. Those columns tag 3-10% emitted — the trim atlas's
shopfront emission washes the reveals, which is interior light on the jamb and correctly exempt — so
the pillar lifts by its share and no more. The other 90-97% of its light is the street lamps, and
the composite multiplying DIRECT light by ambient occlusion is a different and much larger question
than this one.

(I first wrote that the pillar tags exactly 0 and is byte-identical, off a downscaled view of the
share map in which it looked black. Read per pixel it is bytes 8-26 of 255 and after == before on 0
of 70 rows at those columns. A dark grey at a fifth of full size is not a zero.)

### #115 OPEN — the composite's AO multiplies DIRECT light as well as ambient, and at night almost all light is direct
What #114 left, measured on its own capture. Ambient occlusion is a statement about how much of the
AMBIENT a surface can see, and the composite applies it to everything that left the surface. #114
took the emitted part out. The direct part is still in: a pillar face lit by a street lamp in the
corridor's deli colonnade reads 0.173 of its AO-off value 4 px from its edge (linear luma) before
#114 and 0.205 after — the lift is its 3-10% of reveal glow — where the glass beside it now reads
0.55-0.94. At night nearly all of the light
in this district is direct (lamps) or emitted (windows), so the AO darkens the very light that
exists, and over the corridor-night frame 58,283 pixels brighter than 0.15 with AO off are darkened
by more than a tenth and only 7.7% of them are emissive enough for #114 to recover.

**A second instance, from #114's blind reviewer, on a car.** "An oversized soft dark ring on the body
around [a white car's] wheel arch", fivepoints-dusk (1050-1115, 590-640), in both arms. At 3x it is
a halo on the low-sun-lit flank all round the recessed wheel — the AO's depth step at the arch lip
darkening a panel the dusk sun is lighting directly. So this term is not only a night-and-lamps
question: at dusk it is the sun.

**Why it is not simply #114 again with the direct term added to the share.** The same tag would
then exempt every SUNLIT surface at noon — `reflectedLight.directDiffuse + directSpecular` is in
scope at the same chunk and the arithmetic is one line — and the AO in sunlight is doing work the
sun's shadow map is too coarse to: #48's reviewer weighed exactly that grounding ("cars look
heavier", "stronger kerb faces") against the seam and said what they preferred. So the direct share
is a LOOK decision at noon and a physics decision at night, and one alpha channel can carry only one
share. Levers, unpriced: a second tag channel (an MRT, which this stack does not have); a
time-of-day weight on the direct share (`aoDirectExempt` 0 at noon, 1 at night — but the tag would
then have to carry emitted + direct and lose the ability to tell them apart, so the weight would
apply to emitted light at noon too, which #114 says is wrong); or the honest one, point lights
that cast their own shadows, which is a cost question this project has not priced.

### #116 FIXED — the asphalt's roughness map carried seven glossy spots per 3 m tile, on a lattice nothing de-tiled
`src/materials.js`'s asphalt `paintRough` painted seven smooth radial "oil" spots per tile (roughness
~0.27 against 0.89 dry, 0.16-0.63 m across), and the map repeats every 3 m with nothing to break it:
the road shader's de-tiling (`pvMacro`) multiplies the ALBEDO only. So every carriageway carried a
3 m lattice of mirrors, each catching the brightest sky of the hour. Oil gloss already existed where
oil is — `pvOil`, in world space, dripped down each lane's centre — so the tiled spots go, and the
painter's stream is its own (`mulberry32(seed)` per painter), so nothing else on the road moves.

`tools/road-gloss.mjs` counts it: pixels brighter than 1.2x their 31x31 neighbourhood median AND
bluer than red (paint is never bluer than red; a sky reflection is — without that term the first
version read the same 18% at noon from lane paint and crack edges). Selftest with a spot lattice,
paint and warm highlights. Same camera, two page loads (the road box is static):

                              before                after
    corridor road, dusk       18.29%, 106 blobs     9.34%, 55 blobs
    corridor road, noon       19.51%, 113 blobs    15.70%, 103 blobs
    fivepoints road, dusk     11.39%,  81 blobs     3.59%, 47 blobs
    fivepoints road, noon      1.68%,  46 blobs     0.36%,  7 blobs

What remains is the world-space tyre-track polish, which runs ALONG each lane as a sheen rather than
in rows across it — at 1:1 the dusk road reads as worn asphalt with two polished tracks a lane, and
the rows of ellipses are gone. No gate checks the roughness map itself: the change is in a canvas
painter, and the instrument is the frame.

#### THE ORIGINAL RECORD
### #116 OPEN — rows of pale blue ellipses on the asphalt at dusk, from #114's blind reviewer
Found in BOTH arms of #114's review, so independent of the AO: at dusk, "rows of pale blue elliptical
spots on the asphalt", 64 of them covering 7.63% of corridor's road box (560-1040, 600-760) and 52
covering 5.70% of fivepoints' (0-600, 650-800); absent at night. Looked at, at 2x: they are regular —
rows of sky-coloured ellipses on a grid across both lanes, which no wet road does. The cheap reading is
low-roughness patches in a TILED road texture catching the brightest sky of the day (src/materials.js
says the asphalt map repeats every 3 m and has its own de-tiling pass), which would also say why night
hides them. Not diagnosed: the first measurement is the road's roughness along a lane against the
spot positions, and whether noon and golden show them too.

### #117 FIXED — the sun's shadow box followed the car to the micron, so every shadow edge crawled when it moved
**It was the mechanism the original entry below guessed, and it is bigger in motion than the stills
suggested.** `TimeOfDay.follow()` centred the ortho shadow box exactly on the player's car, so a
centimetre of travel re-rasterised every caster at a new sub-texel phase. Offline, through three's own
`LightShadow.updateMatrices`, a fixed road point's position in the 2048-texel map moved by 0.05-0.07 of
a texel per centimetre of car travel at noon, 0.035 at dusk. And the light's direction tilted with the
car's HEIGHT: `follow()` set the sun's y as an absolute `sin(el) * 400` while the target took the car's
y, so at dusk a car at y 0.95 lit the city at 3.015 degrees for a preset of 3.151, and a 20 cm kerb
moved every shadow in the frame by 1.7 texels.

Measured in the page — corridor's hero camera, traffic, crowd and clouds frozen, the car out of frame
behind the camera, stepping it 2.3 cm a frame (1.4 m/s):

                         ground px over 2 levels, per frame     over 8     max
    HEAD, noon             12.58%  12.88%  13.10%                34,543+     72
    HEAD, car still         0.10%   0.06%   0.06%       (control)   275       31
    fixed, noon             0.019%  0.056%  0.047%                   15-30     50
    HEAD, golden / dusk     0.03-0.07% / 0.025-0.048%    the road is in building shade at
                                                         this camera: nothing sunlit to crawl

So driving at noon, an eighth of the ground in frame changed every frame; fixed, it is at the level of
a still car. **The box now moves only in whole texels of its own grid**, along the two lateral axes
three builds the shadow camera with (`Matrix4.lookAt`, up (0, 1, 0)): a fixed point always lands at
the same sub-texel phase, and a move is an integer shift of the map, which rasterises to the same
picture. **The light's direction comes from the preset alone**, which is also what the bounce, the
canyon-wall term and the audit had always assumed — the light was the one thing that did not. And
`_applyPost` took the post stack's sun direction by normalising the light's POSITION, which after a
follow is the viewer plus 400 m toward the sun; it reads the preset too now.

The difference map of a HEAD step is a mosaic of parallelogram texels across the dappled shade, which
is exactly the reviewer's "isolated, soft-edged squares" — hero-shots leaves the car coasting behind
the camera, so its two captures half a second apart straddled a few millimetres of travel.

`tools/shadow-stable.mjs` is the gate, offline in 0.05 s: the real `TimeOfDay` through the real
`updateMatrices` over a 156-position walk per preset (sub-texel nudges, a suspension bob, a kerb,
driving, a ramp). A fixed point's phase holds to 4e-12 of a texel, every move is whole texels, the
light and the post's sun are the preset's to 0 degrees, the box stays within half a texel of the
viewer on each axis. Its selftest runs the old `follow()` verbatim and fails it on phase AND direction,
plus a snap in world axes, a frozen box and the old `_applyPost`. Four mutation rows.

**Original record:**

#117 OPEN — soft ~0.5 m squares in the noon canopy shade change between two captures half a second apart
From the cabin's blind reviewer, in BOTH arms and so independent of the cabin: at corridor noon, "22
isolated, soft-edged squares of about 0.5 m on the road and pavements. Each is 25-75 px wide and
changes by a factor of 0.75 to 1.56; 17 are brighter in B and 5 darker", and on top of that "23-29% of
the dappled sunlit ground shows a ±1-2 level speckle that averages to zero". Six more in the palm's
shadow at fivepoints. None at dusk (the road byte-identical over 242,775 px) or at night. "If this
flicker also happens between consecutive frames, it would show as shimmering squares in the canopy
shade; worth checking in motion." Its difference map shows the squares as parallelograms on one
lattice, which is what a shadow-map texel looks like projected onto the ground.

Candidate mechanism, from reading the code and NOT yet measured: `TimeOfDay.follow(pos)` moves the
sun's ortho shadow box with the player's car every frame with no snap to the map's own texel grid
(0.117 m), so any sub-texel motion of the focus re-rasterises every caster at a new phase — and it
sets the sun's height as an ABSOLUTE `sin(el) * 400` while the target takes the car's own y, so the
light's direction itself tilts with the car's height on its suspension.

### #118 FIXED, and a blind reviewer preferred it in 4 of 4 dusk and night pairs — at dusk and night the bright pass took LIT surfaces as light sources; lit light has its own bar now
**The blind review (2026-10-15, r12b, `docs/shots/blind-key-r12b-bloom0-r12b-bloom1.json`).** Six pairs,
the arms scrambled per pair. The reviewer found the term itself, said which letter carried it in each
pair from the frames alone, and was right four times of four:

    pair              preferred           confidence   strongest reason
    corridor noon     neither             1            99.42% of pixels byte-identical, the rest walking peds
    fivepoints noon   neither             1            94.65% identical, all of it moving figures and cars
    corridor dusk     the fix             2            the old arm glows on sun-lit columns, x1.023, 15-20 px fringes
    fivepoints dusk   the fix             2            the old arm haloes a windscreen glare x1.14 and a roof rail
    corridor night    the fix             4            the old arm lifts every lit surface: frame mean +18%,
                                                       cornice x1.53, canopy x1.71, a 24 px halo off the cornice
    fivepoints night  the fix             3            the old arm throws an 18 px glow off a lit parapet

Noon identical is the design: noon and golden name no lit bar and run the old pass bit for bit.

**Two things it noticed that the fix does, and neither was something it set out to do:**

- **At dusk the fix LIFTS sky-bordered foliage**, 14-20% on leaves beside the sun patch (corridor dusk
  x=450 y=330-346), and leaves bark, the signal mast arm against the same sky and the open sky itself
  unchanged. The footprint fits the split path's per-texel threshold rather than anything about lit
  light: an UNTAGGED texel is still tested against the hour's threshold, but now one texel at a time
  rather than on the 2x2 mean the one-tap pass thresholded, and where sky shows through a leaf card at
  the texel scale the mean sits under the knee while the sky texels sit over it. Uniform sky is
  identical by construction and a solid edge has one mixed row, which is the 1-2% the reviewer read on
  the mast arm. NOT MEASURED — the test is `emulateHalfRes` split against one-tap on a dusk readback,
  untagged texels only — so the sentence above saying untagged light "keeps the hour's threshold whole,
  as before" is true of the threshold and not of the sampling. The reviewer read the lift as "like
  shooting into a low sun" and preferred this arm anyway.
- **At night the small street lamps lose their glare.** The old arm gave the pole lamp at fivepoints
  (795, 406) a halo x1.96 at r=6-10 px and the twin globes at (686, 431) x1.5-1.95 at r=12-16, and the
  fix draws them as "bare dots". That was the lamp-LIT housing blooming, which is exactly what this
  entry removed — but it was standing in for a glare the emitter does not make on its own. Filed as #123.

**The entry's candidate was right in kind and needed two corrections to be right in detail.** Every lit
material already tags the EMITTED share of its radiance into the scene target's alpha (#114), so the
bright pass now splits each texel: the emitted part is tested against the hour's threshold, the lit
part against its own bar, and anything untagged — the sky, every MeshBasicMaterial glow and halo —
keeps the hour's threshold whole, as before (`src/post.js` brightSplit).

**The bar is noon's threshold, at dusk and night only** (`src/daynight.js`, assigned from
`PRESETS.noon` rather than typed). Noon's and golden's thresholds were each derived from the brightest
plausible LIT surface at that hour — "nothing that is merely lit" blooms there by construction — and
dusk's and night's were display-unit values carried across two re-stops for the emitters. So at dusk
and night a lit surface blooms only where it sits brighter on screen than noon's brightest lit surface
does, by noon's margin: the photographic rule the reviewer stated, "a photograph does not glare around
a mid-grey diffuse surface". Through the composite's own rolloff, ACES and encode, the knee puts the lit
onset at 0.532 exposed, display byte 209 (full at 1.331, byte 237), where the old night onset was 0.047,
**byte 57** — and the reviewer's plate "at only about sRGB 87" is 0.082 exposed, byte 87 by the same
chain: inside the old knee, which runs from byte 57 to 111. Noon and golden name no bar and run the old
pass bit for bit. The OTHER candidate — weight the pass by the share, so lit light never blooms — was refused on one
panel: a lit glint three times past the bar is a real glare source (a lamp's specular highlight on a car
roof) and it would go dark.

`tools/bloom-lit.html`, five panels at known radiances through the real PostStack at the night bars,
both arms off one page load:

    panel       radiance   share   handed to the blur: off    shipped   shipped/off
    emit          0.354     1.00                 73.74        74.34      1.0081
    lit           0.354     0.00                 74.86         0.59      0.0079    the plate's case
    untagged      0.354     none                 76.45        76.45      1.0000
    half          0.354     0.50                 74.97        19.82      0.2643
    glint         3.992     0.00               1244.37       864.44      0.6947

The lit panel handed the blur **1.015 of what an emitter of its radiance did** in the old pass, which is
the defect, measured every run; it hands on **0.008** now, all of it the MSAA rim where a lit texel's tag
is averaged with the clear's and decodes as untagged.

**Two corrections the gate forced, both in the first hour:**

- **The tag cannot go through the bright pass's linear filter.** The pass samples the scene at half
  resolution, and the mean of an emitter's -2 and the sky's +1 is -0.5, which decodes as nothing. So
  the split path fetches the four texels the filter would have blended, at their centres, splits each
  and blends the RESULTS with the filter's own weights. Off, the old one-tap pass runs untouched.
- **A lit texel's tag sits exactly on the edge of the valid range**: -1 is share 0. A centre fetch that
  picks up 1e-7 of a neighbouring +1 reads -0.9999998, decodes as untagged, and the texel is tested
  against the emitter's bar. The gate's instrument check found it — the GPU's bright target 1.3% over
  the documented formula on the glint panel and exact on its twin to the left, which is a rounding of
  the fetch position and nothing in the formula — so the bright pass decodes with a 0.01 tolerance,
  clamped. The composite does not need one: there untagged and share 0 are the same number.

**In the district it was most of the night's bloom.** `tools/bloom-source.mjs` reads the scene target
and its tag at the hero cameras, re-runs the bright pass in JS and splits what it takes by where the
light came from, checking itself against the GPU's own bright target every frame (ratio 1.0000 at
corridor/night). At corridor/night the OLD pass took:

    emitted     3.5%     the windows, the lamp lenses, the car lamps
    LIT        89.9%     the lamp-lit cream facade (one region of 43,872 px), the canopy over the
                         lamps, the road markings, the parked cars' bodywork
    untagged    6.6%     the awning soffits' additive glow, the shopfront spill on the pavement

So the night frame's glow was a halo round everything a street lamp touched, which is the reviewer's
plate at every scale. Priced on the same readback, the lit share left at each candidate bar:

    lit bar, x the night threshold     x1     x2     x4     x8    x16    x32    never
    lit energy left, of the old total  88.6%  39.0%  16.5%  10.2%  7.8%   6.3%   0

Noon's threshold is x11.3 at night, between x8 and x16, and the pass takes 82% less in all. All six
frames, the old pass's input by source and what the shipped pass takes of it:

    frame              emitted    lit    untagged    shipped / old
    corridor night       3.5%   89.9%     6.6%          0.179
    fivepoints night    54.3%   38.6%     7.1%          0.577
    corridor dusk        0.1%    3.7%    96.2%          0.963    the untagged is the dusk SKY
    fivepoints dusk      0.7%    5.7%    93.6%          0.945
    corridor noon        0.0%   99.4%     0.6%          1        the pass is unchanged at noon,
    fivepoints noon      0.0%   99.6%     0.4%          1        and the glints are the design

"Shipped / old" is read two independent ways that agree to three places — the full-resolution priced
table interpolated at the shipped bar, and the GPU's own half-resolution bright target against the
old total — and the GPU matches the documented formula to 1.0000 on every frame (1.0001 at noon, the
old one-tap path). So the change is a NIGHT change: dusk's bloom is the sky's, and it moves 4-5%. What is
lit and still blooms is the glare a camera would give: the brightest lit source left is a 147 px patch
of mullioned facade at (987-995, 446-465), 6.2 exposed, right beside where a lamp's point light stands —
and in the FRAME it reads as the brightest lamp on the street. It is lit, not emitted (the map is pure
green there), so "weight the pass by the share" would have put out the thing a viewer takes for the
lamp. I first wrote it down as the lamp's globe, lit by its own light; the globes are `headMat`,
emissive 2.4 at night, and a crop of the map put it on the wall instead.

**Seen again by #142 round 2's blind reviewer (2026-11-28), in both arms, and it is the case the paragraph above
kept on purpose.** Two of the brightest night blooms in the hero frames have no lamp at their centre: fivepoints
(1140,272), a window panel, and corridor (1060,435), an arcade pillar - a lamp's light on a wall blooming the way
a globe does. Whether that reads as the lamp's own glare, as above, or as a second lamp is the reviewer's
question, and a lamp that glares like a lamp (#123) is what would answer it.

#### THE ORIGINAL RECORD
### #118 OPEN — at dusk and night a lamp-lit plate BLOOMS: the night bright-pass catches diffuse surfaces
From the plate's blind reviewer, in both arms: "Unclipped plates bloom at dusk and night. The halo is
the same on all four sides (about 19% left and right, 13% above, 39% below at 4-8 px) and is zero at
noon. At night a plate at only about sRGB 87 still spreads light 12-14 px onto the bodywork, and at
noon a plate at about sRGB 144 spreads none. A photograph does not glare around a mid-grey diffuse
surface." At dusk the blank plate read "a uniform glowing peach panel (24x its own paint)", the paint
2 px off it +36% brighter than in the face arm and still +2% at 14 px.

The mechanism reads straight off `daynight.js`: night's bloomThreshold is 0.118 in EXPOSED units,
derived as "0.6325 nits ... Same radiance, new units — which matters most here, because at night
everything that blooms is an emitter". A white plate under a street lamp is a few nits; so are lit
pavement and white paint near a lamp. The premise is what the plates falsify: at night a lamp-lit
DIFFUSE surface clears the threshold too, and gets a halo no camera gives it.

Not retuned here, because the same comment records why the threshold sits where it does: moved in
display units it "would have switched the lit windows out of the bloom" — the emitters and the brightest
lit surfaces overlap in radiance, so a threshold alone may not separate them. The candidate that does
not depend on separating them is #114's own tag: every lit material already writes the share of its
radiance that is EMITTED into the scene target's alpha, and weighting the bright pass by it at night
blooms what emits and not what is lit. Measure first: the radiance of lit windows, lamp heads and car
lamps against lamp-lit plates, pavement and paint at the night hero cameras.


### #119 FIXED — the lens halos removed: a blind reviewer preferred no halos in both pairs that showed them
**The blind review (2026-10-17, r12b, halo0 against bloom1 = everything shipped; key
`docs/shots/blind-key-r12b-halo0-r12b-bloom1.json`).** The reviewer found the term by measurement — "a
set of glow cards on the lamps of the two lit TRAFFIC cars at the fivepoints junction ... nothing
else in any frame belongs to the term" — and said which letter carried it from the pixels alone,
both times correctly:

    pair              preferred        confidence   strongest reason
    fivepoints dusk   no halos         3            "two pale translucent vertical posts in front of the
                                                    red car's headlamps ... light standing in the air"
    fivepoints night  no halos         3            "two bright vertical bars (peak +93) on top of the
                                                    round bloom both arms share"
    the other four    neither          1            no lit traffic car in frame, or noon

Measured inside the four lamp boxes, |diff| >= 4: 810 px at dusk and 1,222 at night, with 0-1 px
differing in a building strip as the registration control. The shapes: two 5 x 22-25 px ellipses
before the headlamps, a 9 x 20 px red ellipse behind the tail "cut by a hard vertical edge exactly
where the body begins", and 1-px hairlines on a car seen more exactly side-on — the disc's own
edge, as this entry guessed. The reviewer's one cost: on a side-on car at night the tail halo was
"the only cue that the taillight is lit" beyond the road spill, because the tail lens does not wrap
round the corner of the body (#125). Their caveat: no lit car faced the camera, so the halos were only
ever judged edge-on.

**So the halos are gone from `buildCarGlowGeometry`, not switched off**: hiding geometry is not the
same as not paying for it (CLAUDE.md), and a switch left on a build with nothing to switch is an arm
pair of one build twice. 64 -> 32 triangles a car in the glow mesh, which draws at most 6 cars and
casts no shadow; the ground pools are untouched. `setCarHalo`/`carHalo`, the shader injection, its
cache key and `ground-albedo`'s `halo0` arm went with them.

#### THE ORIGINAL RECORD
### #119 OPEN — a moving car's lit lamps stand upright BARS in front of it at dusk and night
From the lamp face's blind reviewer, in BOTH arms, so independent of the face: at fivepoints dusk and
night "two vertical bars stand in front of the red car's nose at x643-660 y560-590; at x652 there is a
165-180 luma plateau about 20 px tall and 5 px wide. A red bar about 10 x 21 px with a hard top edge
sits behind its tail (x454-463 y568-591). A photographed headlamp glares as a round or horizontal bloom
on the lamp itself."

The likely mechanism is in `buildCarGlowGeometry`'s `halo()`: a disc at each lens, centre bright and
rim black, built in the plane of the lens — a WORLD-SPACE vertical disc facing along the car's axis.
Seen nose-on it is a round glow; seen from the fivepoints camera's three-quarter angle it foreshortens
toward its own edge, which is an upright bar, and its "hard top edge" is the disc's rim clipped where
the octagon's black vertices sit. Glare is a property of the CAMERA, not of the space in front of the
lamp, so it is round in the image whatever the car's heading — and the post stack already makes one
from the lens itself. Not diagnosed: the first measurement is the halo's own contribution against the
bloom's at those boxes (the halo is a MeshBasicMaterial, so it carries no #114 tag and `bloom-source`
counts it as untagged), and then whether a camera-facing halo or none at all is the fix.

*Switch and arm in place (2026-10-15):* `setCarHalo(0)` removes the discs and keeps the ground pools
(`src/carbody.js` HALO_U, told apart by the vertex normal: every halo vertex sits on a disc normal to
the car's z axis, every pool vertex on a horizontal plane), and `halo0` pairs with `bloom1`, which is
everything shipped. Smoke-tested in the district: the switch reads back 0 and 1, six glow programs
compiled under the new cache key, no shader error. The pair is in the 2026-10-15 r12 capture.

### #120 OPEN — the "amber blocks" were not located, the earlier diagnosis was wrong, and the census turns the question round
**Two corrections to the record below, both mine.** "`buildTrafficCarGeometry` paints it `0xd8801e`" is
false: that colour is `buildPlayerCar`'s indicator and the traffic/parked builder has no indicator
band and no amber anywhere — `git log -S` finds none in its history either. And the "parked wagon,
slot 8" was located by projecting cars' BOUNDING BOXES, which hold whatever stands behind a car as
well as the car. Scanning the reviewer's own lamp frames and the r12b frames for saturated orange
clusters (hue 15-45 deg, saturation over 0.55, twice their surround or more) that are not orange at
noon finds 47 clusters at dusk and ~313 at night — warm lamp-lit surfaces under the street lights —
and none within 20 px of either reported box. So what the reviewer saw is unlocated; the likeliest
candidate on the code is the lamp face's outboard chrome bowl reflecting the warm-lit street
(metalness 1, F0 0.62), which is a guess and is recorded as one.

**And the census (`reference/sarasota/amber-census.json`, 2026-10-15/17) says the fleet's defect is the
opposite one.** Real cars carry an amber element at the front corner on **16 of 32** (50%; 16 of 29
counting only views that show the side face) — and this fleet carries none. Where it is present: lens
over the paint beside it white 0.673 (n 4), silver 1.344 (n 4), dark grey 1.775 and dark blue 2.748
(n 1 each), tracking paint tone inversely; 0.41 of the headlamp's width and 0.50 of its height,
0.082 of its bounding-box area (a strip, chevron or corner wedge, not a block); a muted orange-red
to salmon, hue 8-28 deg. No black or red car survived measurement. That is a target for a feature
— side markers on about half the fleet, which instanceColor cannot gate per car — not a fix.

**A located sighting, from #150's blind reviewer (2026-11-30), in both arms.** One pure-yellow pixel (blue 1-11)
on fivepoints' white parked car at (1102,611), in all eight fivepoints frames of #150's pair, reading as a lit lamp
at every hour including noon. The two resolves disagree on it by up to 221 levels: golden 24/17/8 under the
display resolve against 245/249/8 shipped, and noon 207/207/11 against 240/240/11 beside a panel at 133-148.
An encoded mean of 24 caps four display-range samples at a linear average of about 48, so one sample in that
pixel is far outside display range, possibly non-finite. Not diagnosed. The first measurements are which mesh
and palette texel draw that pixel, and the resolved HDR target's value there.

#### THE ORIGINAL RECORD
### #120 OPEN — amber blocks on parked cars' front corners at dusk and night, "lit parking lamps"
Same reviewer, both arms: at fivepoints "x720-724 y547-553 are 8.1x their surroundings at dusk and 8.6x
at night; x734-738 y541-545, 3.6x and 3.4x. They read as lit parking or indicator lamps", absent at noon.

**Measured: it is a PARKED car**, a wagon (parked slot 8, at (68.7, -159.2), 34.8 m from the
fivepoints camera) whose screen box [731-800, 530-580] holds the reviewer's (736, 543) at its front
corner. So the first reading below is out, and the amber is not emitted: the parked palette lights
the tail and headlamp texels only. It is the indicator's ALBEDO — `buildTrafficCarGeometry` paints it
`0xd8801e`, linear luma 0.30, about 16x a black car's diffuse paint — lamp-lit at dusk and night, and
in the reviewer's frames also bloomed by the night bright pass #118 has since changed. That is the
headlamp face's defect on the one lens slot the lamp census never measured.

Two readings were on the table before that measurement, and they wanted opposite fixes. The traffic pool's emissive palette lights the indicator
texel (`PALETTE[6]`, 255/122/14), and a US car with its headlamps on DOES show lit amber side markers
at its front corners — so on a moving car this is correct and the defect would be only its size. The
parked pool's retroreflector palette lights the tail texel and the headlamp texel and NOT the indicator
(`writeRetroTexels`), so on a parked car nothing should be amber and lit. Not diagnosed: the first
measurement is which pool the car at (720, 547) in the fivepoints frame belongs to.

### #121 FIXED — the crowd walked in the PARKING LANE: its pavements never moved out with the kerb, and the lane pointed half of it into the road
**"The crowd cannot feel parked cars" was the symptom. The crowd was on the wrong side of the kerb.**
`src/kerb.js` widened every street that carries a parking lane: from the ribbon edge outward it is
shoulder to 0.55 m, PARKING LANE to 2.00, gutter pan to 2.50, kerb top to 2.64 and back chamfer to 2.74
— "the parking lane the graph already assumes and the surface never drew". `src/pedestrians.js`'s
pavement insets, `[1.9, 1.45, 1.05, 0.8]` from the ribbon edge, were written when the kerb WAS the
ribbon edge and were never moved, so every kerbed pavement baked at 1.9 m: 0.10 m inside the parking
lane's outer edge, through cars `streetfurniture.js` parks centred at 1.30. Measured offline, 96 peds,
120 s, the pool parked around each focus the way the game fills it, each walker against its OWN
street's edge (`ped-arms`, three foci):

    arm                        parking lane   pan      kerb    PAVEMENT   inside a pool car's BODY
    before                       55-65%      22-24%   3-5%     10-18%       5.31 / 6.80 / 7.86%
    insets only                   3-6%        9-12%   6-8%     74-80%       0.86 / 0.94 / 0.66%
    personal-lane sign only      34-36%      30-33%   8-12%    21-28%       4.55 / 5.70 / 5.09%
    insets + lane                0.5-2.2%    2-4%     1-4%     89-95%       0.04 / 0.04 / 0.03%
    shipped, + kerb-section bake  0.2-1.7%   1.9-3.6% 2-4%     91-95%       0.05 / 0.00 / 0.04%

So one walker-frame in fifteen was inside a parked car — which is what cabin v3's reviewer saw as a
head through a windscreen, and what the bloom reviewer of the same week found again, unprompted, at
corridor noon ("the right-kerb pedestrian's torso is drawn over the dark parked car's roof").

**Three defects, and each was hiding the next.**

1. **The insets** (`KERB_INSETS`, derived, not picked). The floor puts the whole body on the pavement:
   `KERB.backOuter` + a person's radius, 2.74 + 0.35 = 3.09. The first choice puts the walk line behind
   the kerb row on `STATION_LINE` 2.85 (now exported from `src/kerb.js` once, where three modules read
   it): plus the row's p90 solid radius 0.40 (measured 0.396; bollards are 755 of its 1,342 at p50 0.157)
   plus a person's radius, 3.60. The measurement agrees — across 28,514 mid-segment kerbed stations the
   share of offsets where a walker touches a solid prop or comes within `BUILDING_MARGIN` of a wall is
   lowest at 3.6-3.7 m (8.9%), against 10.3% at 3.1 and 12.6% at 5.0. Streets with no kerb keep the old
   list, because there the pad does run to the ribbon.
2. **The personal lane's sign.** `_laneOf` signed the displacement by SIDE; `_targetAt` applies it along
   the TRAVEL direction's normal, and the pavement is offset along the EDGE's, so for a ped walking the
   edge backwards the two are opposite: mid-walk, forward walkers sat p50 +0.23 m from their walk (away
   from the road, as the comment said) and backward walkers p50 **-0.73** (p10 -1.06) — into it, under a
   comment saying the lane "always points AWAY from the carriageway ... so nobody can be nudged into the
   road". It was invisible in the parking lane, where 0.9 m toward the road is still parking lane. Behind
   the kerb, 3.60 - 0.90 is the back chamfer. It is a candidate for part of what `_pushOffRoad` was
   written to undo: at inset 0.8 a backward walker's band put them 0.1 m INSIDE the carriageway before
   anybody had pushed them.
3. **The bake held a pavement to the carriageway alone.** With 1 and 2 fixed, 422 of 65,998 kerbed
   pavement samples still lay inside a parked car's body when every one of the district's 2,569 slots is
   filled — and 419 of the 422 were ANOTHER street's slot: the inner pavement of a divided road, laid down
   its neighbour's parking lane, and walk ends at a junction reaching into the cross street's lane.
   `_inKerbSection` is the carriageway plus, on a kerbed street, everything out to the back chamfer; the
   bake's trim and its mid-walk test use it, and the PUSH still uses the carriageway, because what that
   keeps a ped out of is traffic. Now 0 of 56,538.

**What it cost**: kerbed pavements baked 779 -> 689 of 884, and 34.85 -> 27.34 km of them after the
junction trim; plain streets 852 -> 827. Of the 195 kerbed rejections, 102 are short connectors that
nothing survives trimming back to both cross streets' kerbs (3.49 km), 53 run into buildings (3.78 km)
and 40 still cross another street's kerb section mid-walk (3.56 km). The network kept is 1,516 of
1,870, 81.1%, against `reaction-test`'s bound of 80% — close, and the bound is the right one: a
pavement laid through a parking lane is the defect, not coverage.

**Gated** in `reaction-test`'s "the crowd and the kerb", every check beside the pre-#121 crowd rebuilt on
an instance as its known-bad: every kerbed pavement behind its own kerb by a body radius (nearest 3.090
against 3.09; before 0.288), no pavement sample in any slot (0 of 56,538; before 36.8%), the lane away
from the road in both directions (400 / 0; before 200 / 200), and a 48-ped crowd among the 44 cars the
pool parks at the hero focus (0.000% of walker-frames inside one; before 6.87%). The offset check's count
guard matters: under the kerb-section bake the old insets bake NO kerbed pavement, and a minimum over
nothing is Infinity. `mutation-sweep` rows `ped-kerb-insets`, `ped-lane-sign`, `ped-kerb-section`.

**And the road push's convergence check had to be rebuilt**, because it needed a ped inside TWO
carriageways at once and the crowd supplied one only through defects 1 and 2: with both fixed the run's
worst count was 1, and the check would have failed a resolver that works. It now builds the junction —
a point a metre along each of two crossing streets from the hero junction's vertex — and asserts two
passes and clear.

#### THE ORIGINAL RECORD
### #121 OPEN — a pedestrian walks THROUGH a parked car: the crowd cannot feel parked cars at all
From cabin v3's blind reviewer, in both arms, filed as "a pedestrian head drawn over the windscreen"
at corridor dusk (205-265, 600-640): "the body is hidden behind the car, yet the head reads 12-38
where the glass reads about 110-154 ... and casts a dark halo onto the glass". A 4x crop of
`docs/shots/cdet-cdet1-corridor-dusk.png` settles what it is: a dark head standing up THROUGH the
near-left parked car's windscreen and roof line, its body inside the car. The "dark halo" is the
screen-space AO doing what it should at the depth step where a head pokes out of a pane.

The mechanism reads straight off the code. `src/pedestrians.js` feels street furniture through
`setProps`, and `district/main.js` hands it `furniture.placed` — the furniture pass's own placement
list, which holds benches, bins, planters and masts and never the parked pool, whose slots live in
`this.parkSlots` and are drawn by a separate InstancedMesh. So a walker whose path crosses a parking
lane passes straight through whatever is parked there. Not measured: how often. The first measurement
is the crowd's ped-frames inside a parked car's footprint (plus a body radius) over a replay, against
the same count for the furniture props the crowd does feel — and the lever, if it is common, is the
body collider's own idea: a car as three circles along its axis, handed to `setProps` beside the
furniture, so a walker veers round it as it veers round a planter.

### #122 FIXED — two thirds of the crowd ended up stuck at a kerb for good: a walker handed a pavement across the road could never cross and never gave up
**Two causes, and the second was the one survivor of the fix for the first.**

1. `_chooseNext` now refuses a continuation whose handover crosses a carriageway — the path `_enter`
   will give the ped, round the corner when `_cornerBetween` finds one, straight otherwise, sampled
   at the trim's own step — and the existing about-face catches a ped with nowhere left, which is
   what its own comment ("every continuation is across the road") had always said it was for.
2. With that in, ONE ped at `reaction-test`'s focus was still held for 38.2 s of 60: mid-walk, its
   personal lane — which since #121 points away from the ped's own road in both directions — had
   put its target inside an ALLEY running right beside the pavement, so the push held it at the
   alley's edge. `_targetAt` falls back to the walk's own node when the displaced target is in a
   carriageway (the node is clear by the bake): 4,688 of ~172,800 targets in that run, 2.7%.

        at the hero focus, 96 peds, 120 s     held at a kerb ever   still held   road pushes
        before                                       67                 67        32% of ped-frames
        after                                         0                  0         0
        at reaction-test's focus, 48 peds, 60 s   worst spell    held at the end   pushes
        before                                      58.4 s             20           43,864
        after                                        2.2 s              0              184

The crowd turns more corners (235 -> 450 in the 120 s run) and refuses 1,158 crossings, with 0
dead-end turns and 0 stuck despawns. `reaction-test` gates the longest unbroken push (under 5 s,
against the pre-#122 choice of pavement at 58.4 s), and `mutation-sweep` rows `ped-cross-refuse`
and `ped-lane-clamp` are each caught by it. The crowd still never crosses a road, which is the rule
this module already meant; a pedestrian crossing is a feature (signals, traffic that yields), not a
fix.

#### THE ORIGINAL RECORD
### #122 OPEN — two thirds of the crowd ends up stuck at a kerb for good: a walker that picks a pavement across the road can never cross and never gives up
Found measuring #121, and it predates it. At the hero focus, 96 peds, 120 s, wrapping `_pushOffRoad`:

    build           peds ever held at a kerb   still held at the end   spell p50   line to next waypoint crosses a road
    before #121             67                        63                55 s                553 of 553
    after #121              67                        67                92 s                569 of 569

and about 31% of all ped-frames are a push, 99.9% of them at walk node 0 and under 1 cm deep, p50
3.9 mm: a ped standing at the kerb walking into it.

Two rules, each right on its own, compose into an absorbing state. `_chooseNext` admits a next
pavement whose first point is within 16 m — "anything this far away is on the far pavement across
the road" — and a narrow street's far pavement is nearer than that (6.6 + 2 x 3.6 = 13.8 m), so the
ped steers straight at it; `_pushOffRoad` clamps it at the carriageway edge every frame; and the push
CLEARS the stuck clock, on the stated argument that "a ped walking the kerb line with the crowd leaning
on it is making progress along the pavement — it is simply being held off the road". A ped walking
INTO the kerb is not making progress, so the stuck handler that would turn it round never fires.

`_chooseNext`'s own fallback already names the intended rule — "every continuation is across the road:
about-face" — and the 16 m distance was standing in for it. The candidate fix is the quantity itself:
refuse a continuation whose path from here (through the corner detour when `_cornerBetween` gives one)
crosses a carriageway, and let the existing about-face catch a ped with nowhere left. Not measured yet:
where the crowd goes once nobody crosses, and what `reaction-test`'s road-push bounds read, since their
"46,957 road pushes in 60 s" is mostly these peds.

### #123 FIXED AND PREFERRED BLIND 4 OF 4 (merged 883d195); TWO FOLLOW-UPS REMAIN — the night bloom was a Gaussian at 0.85 of the bright pass, which makes a plateau and a cliff out of any clipped source; at dusk and night it is now the CIE 135/1999 glare spread function, in shape and in amount

**Merged as 883d195 on 2026-11-29, from `wip/bloom-123`.** The switch is `bloomGlare` in `src/post.js`, read off the hour's
preset (`GLARE_HOURS` in `src/daynight.js`). At 0 the bloom is the old two-pass blur, and that arm is the build
before it byte for byte (below). The function and its fit are `src/glare.js`; the gate is `tools/glare-shape.mjs`
on a purpose-built page; the district probe is `tools/glare-profile.mjs`. The blind set is `docs/shots/blind/`
from `node tools/blind-compare.mjs g123 g123b --force`: four pairs, corridor and fivepoints at dusk and night, A
and B assigned per pair. Its key, `docs/shots/blind-key-g123-g123b.json`, was not read by the builder and is committed with the review. The
`--force` is for fivepoints dusk, which carries 4.35% of facade samples over 4/255 against the tool's 8% bar. The
arms there are proven different builds (`proveArmsDiffer` on `bloomGlare`; +11 passes in the audit; `arm-diff`
upper mean 1.50, max 38, facade mean 1.19, max 75); the change at dusk is simply small. #136's and #140's sets were
built the same way.

**The defect reproduces with nothing of the district in it, to the pixel.** `tools/glare-shape.html` puts four
sources through the real PostStack at the shipped night bars and the fivepoints lens (fov 48 at 1600 x 900, 0.0567
deg a pixel): a globe at the module's own night luminance (LAMP_GLOBE_LEVEL of the luminance that radiates its
light's flux: 131.56 nits, 24.463 exposed at 1/5.378), a small one, a one-pixel point and a lit window. Round a
17 px globe the old arm reads 90% of the core at 26 px, 50% at 32, 10% at 36 and 1% at 39. #142 round 2's reviewer
measured the fivepoints globe at (147,197), 17 px, at 26, 32, 36 and "under 1% from 40". Nothing of the district is
on that page — no geometry, light, shadow, fog or AO — so the plateau and the cliff come from the post chain alone.

**And in the district, centred on the projected globe.** `glare-profile` takes each globe's centre and radius off
the lamp instances and the card's own sphere, keeps the ones whose core carries the emission tag (seen, not hidden),
and reads radial profiles out to 6 R in three arms off one page load: the old blur, the glare, and no bloom at all
(the floor). Levels are display-linear over the core; "over the floor" is the bloom's own share.

    globe                         arm     90%     50%     10%     at 2R   3R      4R      5R    over the floor at 2R/3R/5R
    fivepoints (147,197), 12.8 px old     2.03R   2.50R   2.89R   0.873   0.043   0.016   0.016     (no floor: that
      16.3 m, #142 r2's globe     glare   1.49R   1.96R   3.05R   0.396   0.108   0.052   0.037      arm's frame timed out)
    fivepoints (697,431), 3.1 px  old     1.29R   4.51R   6.44R   0.816   0.747   0.598   0.284
      80.9 m, #118's twins        glare   1.29R   2.25R   3.22R   0.508   0.128   0.046   0.020
    corridor (973,296), 9.6 px,   old     1.77R   2.50R   3.23R   0.820   0.120   0.068   0.055     0.801 / 0.067 / 0.014
      21.7 m                      glare   1.15R   1.56R   3.02R   0.264   0.099   0.080   0.054     0.187 / 0.044 / 0.013

In pixels the district reproduces the reviewer at (147,197): **26 / 32 / 37 px** in the old arm against their
26 / 32 / 36. Their radius was 17 px off a golden-hour mask, and the probe takes the ray-cast sphere's own radius
at the frame's centre scale, 12.8 px, so the ratios differ while the pixels agree: their 1.53 / 1.87 / 2.11 R are
these 2.03 / 2.50 / 2.89 R. In the glare arm the same globe reads 19 / 25 / 39 px: the white
disc shrinks, and the level at 3R rises 0.043 -> 0.108 and at 5R 0.016 -> 0.037, which is the tail. Over the four
isolated globes of 3 px or more at fivepoints, the median 90 / 50 / 10% radius goes 2.13 / 3.19 / 3.95 R ->
1.49 / 2.14 / 3.38 R. The (1017,239) globe sits 44 px from its twin, so the two tails overlap: in the glare arm its 10%
is not reached inside 6 R, and 3-5 R reads 0.12-0.14, where the old blur read 0.09-0.10. #118's pole lamp at
(795,406) is not a seen street-lamp globe in this build (no tagged core within 25 px), so it is not quoted.

**Where the shape comes from, one term at a time.**

- *The globe against the clip.* 24.46 exposed. The composite's rolloff and ACES put display-linear 0.9 at 2.1
  exposed, 0.5 at 0.355, 0.1 at 0.085 and 0.01 at 0.020, so the display spends a hundredfold of exposed range on
  the fall from 90% to 1%. The globe is twelve times its 90% point, so its core is white whatever the bloom does.
  That is correct, and it means everything outside the core is the bloom's doing.
- *The bright pass's threshold.* 0.118 against 24.46 takes 0.5% off the globe. Immaterial to the shape.
- *The bloom's kernel.* A 9-tap binomial at one and then two half-resolution texels, with the 2x2 fetch and the
  composite's upsample: a per-axis variance of 55.9 px^2, sigma 7.48 px. The page's point source reads it at
  0.86-1.10 of that Gaussian inside two sigma. A Gaussian has no tail: past 32 px the old blur carries at most
  0.0012 of the CIE function, and nothing past 40.
- *The bloom's amount.* 0.85 of the bright pass at night, so the bloom ALONE is 20.8 exposed at the globe, ten
  times the 90% point. That is the plateau: white for 1.28 sigma past the edge whatever the globe's size, which is
  why an 11 px and a 17 px globe read the same reach.
- *The tone curve's shoulder.* It does not make the shape, it maps it: the plateau is flat because everything over
  2.1 exposed reads 0.9-1.0, and the cliff's foot is sharp because everything under 0.02 reads under 1%.

The two terms the bloom owns, isolated off one page load (the 17 px globe, display-linear over black):

                                        90%     50%     10%     1%      at 2R    3R      5R
    the old blur at 0.85 (what ships)   1.53R   1.88R   2.12R   2.29R   0.204    0       0
    the old blur at 0.396 (amount)      1.29R   1.76R   2.00R   2.18R   0.070    0       0
    the CIE shape at 0.85 (shape)       1.24R   1.71R   2.65R   4.65R   0.295    0.056   0.0074
    the CIE function at 0.396 (both)    1.12R   1.47R   2.06R   3.41R   0.111    0.017   0.0025

The amount and the shape both make the plateau, and only the shape makes a tail.

**The fix.** `src/glare.js`, wired in `src/post.js`:

- *The function* is CIE 135/1-1999 (J. J. Vos and T. J. T. P. van den Berg, "Report on disability glare", CIE
  Collection 135), equation 8, the complete glare spread function. Its constants are taken as implemented by J. J.
  McCann and V. Vonikakis, "Calculating Retinal Contrast from Scene Content: A Program", Frontiers in Psychology
  8:2079 (2018), doi 10.3389/fpsyg.2017.02079, in their published code (github.com/bbonik/retinal-contrast-glare,
  python/retinal_contrast.py), at that code's default observer: age 25, pigmentation 0.5. It is the EYE's
  function. No camera glare spread function with published constants was found, and the reference set has no night
  photograph (`tools/transfer-audit.mjs` says so). A JPEG of a clipped lamp would not give one anyway, because a
  camera's tone curve bends a tail's slope (CLAUDE.md, the paint-tone section). Two constants were checked rather
  than taken. The paper's extracted text gives the first term's width as 0.046 deg and the code 0.0046, and only
  the code's integrates: 1.036 of a unit point over 0-100 deg, where 0.046 puts 37 units in the first term alone.
  The code's age coefficient, 0.008 against a transcription's 0.08, moves nothing at age 25.
- *The domain* is the CIE's own, 0.1 to 30 deg, the range of its Small Angle Disability Glare equation (CIE
  146:2002). Under 0.1 deg the function is the eye's optical core, a twelfth of a hero pixel. Past 30 it is the
  eye's diffuse straylight through the iris and sclera.
- *The kernel* is a pyramid. The bright target is blurred once, then taken down six octaves to 1/128. Each octave
  is ONE decimating pass per axis, whose nine bilinear fetches at 2m + 0.5 input texels make a 2x2 box and the same
  9-tap binomial at once. Every basis' second moment is exact arithmetic on the passes (`glareVariances`, checked
  against a direct emulation in the selftest). The weights are a Lawson-Hanson non-negative fit to the function on
  relative error over its domain, at the camera's own angular pixel size, because the function is in degrees and
  the frame in pixels; they are refitted when the fov changes (0.3-1.4 ms, cached).
- *The amount* is the function's own: 0.32-0.40 of the bright pass by the camera's pixel size (0.3957 at the
  fivepoints lens, 0.3652 at the corridor's), against the authored 0.85 at night and 0.62 at dusk. The authored
  strength becomes a switch at the glare hours: 0 is still no bloom, which ten tools rely on (six of them gates).
- *The hours* are not a new list: they are the hours #118 gave a lit bar above, the hours whose threshold was set
  for emitters. What those two hours bloom is not the same thing, which is the price section's dusk paragraph.

**The off arm is the build before it, byte for byte.** One scene (a clipped globe, a small one, two panels, a lit
floor, a box, a basic-material emitter, fog) went through the pre-#123 `src/post.js` (d0fadc3) and through this
build at bloomGlare 0. 0 of 1,440,000 channel values differ. The glare arm is the control that says the comparison
can see a change, and 999,700 differ there (max 156). Passes 8, 8 and 19. Separately, two independent page loads
(the probe on one port, the capture on another) wrote byte-identical frames for both arms at corridor dusk and
night, so the capture pairs are registered to the byte.

**And the fix threw in the render path at one camera key in ten, which no gate saw and the district probe did.**
The probe listens for page errors, and its page raised five: "fitGlareWeights: the fit found no weight". The fit's
grid starts at exp(log(0.1 / pxDeg)), and that times the pixel size is 0.1 deg only to within a rounding: at 36,364
of 350,468 camera keys (the cache's keys, fov 30-100 at heights 600-2160) the first of the grid's 115 samples, and
only ever the first, lands one ulp under 0.1 deg. `glareTarget` calls it outside its domain and returns 0, that
row of the fit divides by it, and NNLS returns nothing. The throw is in `PostStack.render`, so a camera that stays
on such a key throws every frame: fov 48 at 720 px, fov 70 at 900 and fov 55 at 2160 are among them. The hero
lenses at 900 px are not, which is why the gate page, the captures and boot-check all passed over it. The probe's
page met it at some other lens its camera passed through; the probe does not timestamp its errors, so which lens is
not recorded. Fixed in d2cd5a6 by clamping that sample's
ANGLE into the domain for the fit's target. Dropping the sample instead also stops the throw, and steps the gain by
up to 17% between two keys 0.02% apart, because the edge is where the function is steepest. Against the build
before the fix over 150,380 keys: it threw on 15,235, the fix throws on 0, and where it fitted the fix is
bit-identical on all 135,145, the hero lenses included. So every capture and number in this entry stands.

**What the gate asserts** (`glare-shape`, 15 checks; its selftest 24, on the real run's numbers as fixture):
- the page's globe is the module's night globe and clips in every arm;
- each arm drew the path and the gain it names, and the pyramid drew the module's own fit at the page's lens;
- the bloom target carries the bright pass's energy to 1% (worst 0.30%);
- the old arm's point spread is its tap weights' Gaussian (0.86-1.10 inside 2 sigma), and the glare arm's is the
  fitted kernel (0.975-1.149 from 6 to 420 px);
- THE FIX: the glare arm is within x2 of the CIE function in every octave from 2 to 420 px (0.77-1.64 under 8 px,
  0.91-1.13 beyond);
- four KNOWN-BADs, live on the same page: the old arm reproduces the reviewer's 26/32/36 px to a pixel; the old blur
  carries under a hundredth of the function past 32 px; the same kernel at the authored amount leaves the x2 band
  in 8 octaves of 8 (worst 3.53); and the old blur is outside the band in some octave;
- bloomStrength 0 is still no bloom (the pyramid drawn, nothing past 3R), and the hours that turn the glare on are
  the hours `daynight.js` names.

The selftest also walks 37,224 camera keys (every 0.01 deg of fov from 30 to 100 at seven heights, keyed as the
cache keys them). It finds the 3,911 whose grid leaves the domain (a KNOWN-BAD, live), fits every one through the
real function (THE FIX: none throws), and bounds the gain there to 0.5% of the key 0.02% above. The worst is 0.12%,
which is the fit's own key-to-key step anywhere (p99 0.026% over 11,105 keys away from the edge); the dropped
sample's 1-17% would fail it. `glare-profile --selftest` (9 checks) tests the probe's ring and crossing arithmetic
on known planes.

**Eleven mutation rows, each run alone (`--only`) on the committed tree, all caught.** Each catcher's failing check:

    glare-blur              the pyramid never drawn            glare-shape (each arm drew its path), globe-level (glazing)
    glare-authored-amount   the gain falls back to 0.85        glare-shape (each arm's gain)
    glare-zero-switch       strength 0 still blooms            glare-shape (bloomStrength 0 is no bloom)
    glare-lens-fixed        fov 55's fit on every lens         glare-shape (gain, and the fit at this lens)
    glare-last-weight       the 1/128 level dropped            glare-shape (energy to 1%: 4.29%)
    glare-down-step         the decimating taps at 1x          glare-shape (point spread vs fit, 0.737-1.261)
    glare-hours-all         the glare at noon and golden       glare-shape (the hours daynight.js names)
    glare-domain-core       the domain from 0.01 deg           glare-shape (x2 band), glare-shape --selftest
    glare-cie-term          the second term x0.1               glare-shape --selftest (integral 0.513 vs 1.036), globe-level
    glare-variance-stage    the upsample's variance dropped    glare-shape (point spread), glare-shape --selftest
    glare-fit-edge          the domain test back in the fit    glare-shape --selftest (3,911 of 3,911 keys threw)

`glare-fit-edge` is behaviour-preserving at every lens a gate page uses, so only the selftest's census can see it.
`glare-cie-term` is the one the gate's own band cannot see: the page fits the mutated function and then compares
the result with the same mutated function. That is this file's "a self-validation that closes over the same
quantity twice". What catches it is the selftest's fixed number: the function integrates to 1.036 of a unit point
over 0-100 deg, which is what makes it a spread function, and the mutation reads 0.513.
`glare-blur`'s first run also listed `physics-test`, and the line saying which check failed was cut by the
loop's `tail`. physics-test's one wall-clock check is its step cost, which passed at 2.68 us against 10 when run
by hand on the same commit at load 20, and the row's rerun with full output lists glare-shape and globe-level only.
So that catch was almost certainly the box rather than the row. `mutation-sweep --selftest`: 383 rows, each finds
its target exactly once.

**The price.**

- *The lamps themselves* (the fix). On the page, the 17 px globe's white disc narrows and its tail lengthens: 90%
  at 26 -> 19 px, 1% at 39 -> 58 px. In the district: at (147,197), 90% at 26 -> 19 px and 10% at 37 -> 39 px; at
  #118's twins, 3.1 px at 81 m, 50% at 4.51 R -> 2.25 R and 0.747 -> 0.128 of the core at 3 R.
- *Small sources lose glow, which is the same shape seen from the other end.* The old blur gave every bright thing
  the same 7.5 px sigma at 0.85. A small source's old halo was mostly that Gaussian's own width, and the glare
  puts far less light there. On the page, 1% radius: a 3 px globe 23 -> 17 px, a 1 px point 16 -> 7, a lit window
  24 -> 15. A distant lamp, a car lamp and a signal are small sources, so each reads as a brighter core with a
  smaller soft glow. The corridor's lamps at 65-146 m (1.5-3.3 px): 50% of the core at 4.6-8.8 R in the old arm
  against 2.1-2.7 R in the glare. #136's reviewer recorded a green signal that does not clip and whose glow is gone
  within 13 px. The glare narrows that glow further. The signal's own level is a separate question that this change
  does not touch.
- *Lit windows, signs and signals, district-wide.* What the bloom adds in rings round every emitter-tagged pixel,
  over the no-bloom floor. Corridor night, 6,093 emitter pixels: 1-2 px out, 0.094 -> 0.078; 3-5 px out,
  0.111 -> 0.044; 6-9 px out, 0.091 -> 0.016. So from 3 to 9 px the glow round lit glass and signage falls to
  between two fifths and a sixth of the old one, while the first two pixels keep most of theirs. Fivepoints night
  lost its no-bloom floor (that arm's screenshot hit the probe's 600 s bound on a box at load 24), so for it only
  the absolute ring levels round 27,487 emitter pixels: 3-5 px out 0.217 -> 0.152, 6-9 px out 0.196 -> 0.108.
- *The night frame.* Corridor night: 8.43% of pixels move by more than two levels (3.50% up, 4.92% down), 2.67% by
  more than eight. The p95 falls 0.1908 -> 0.1713 and the p99 0.4649 -> 0.3877, against a no-bloom floor of
  0.1622 and 0.3679. Over that floor the glare adds 0.32 of the old bloom's lift at the p95 and 0.20 at the p99.
  Fivepoints night moves the most: 30.83% of pixels over two levels, 23.76% brighter and 7.07% darker, 8.44% over
  eight. The darks rise (p5 0.0037 -> 0.0046, p25 0.0151 -> 0.0174, two to three display
  levels): that is the tail of four globes 16-23 m out over a dark sky, the veil the function describes. The
  highlights fall (p95 0.2819 -> 0.2613, p99 0.6546 -> 0.4924) because the discs are gone.
- *#118's decision stands.* The bright pass is unchanged, so lit light past its bar still blooms, the lamp-lit
  wall patch included. It now blooms by the glare's amount and shape rather than by 0.85 in a 7.5 px Gaussian, so
  that patch's glow is smaller, like every other source's.
- *The stars (#124)* sit under the bright pass's threshold, mostly inside its soft knee. Corridor night, 951 local
  maxima on dark sky, against the no-bloom floor: the median star gains 0.9% of its own height at 1 px out and 1.7%
  at its peak, where the old blur added 0.2% and 0.0%; the brightest tenth gains 1.6% at 1 px against the old 1.2%.
  Under a display level either way. `star-strokes` renders with the bloom off and does not move.
- *Dusk.* The street lamps are off at dusk (#142's photocell), and #118's own record says dusk's bloom is the sky's.
  So at dusk this change re-spreads the bright sky and the glass that mirrors it at 0.37-0.40 where the authored
  0.62 stood. Corridor dusk: 11.19% of pixels move by more than two levels, 11.09% darker, 1.72% by more than
  eight. The p95 goes 0.5581 -> 0.5432 against a floor of 0.5195, so the glare keeps 61% of the old bloom's lift
  there, and the p99 0.6754 -> 0.6534 against 0.6161. Fivepoints dusk: 14.20% over two levels, 14.14% darker, 1.26%
  over eight; p95 0.6254 -> 0.6088, p99 0.6993 -> 0.6792. Read off the crops, the change is the haze
  the old blur laid over sky-bordered leaves and over a windscreen mirroring the sky, taken back. **Nobody filed
  this half.** It is in scope because the function is the same lens at every hour and the dusk pairs are in the
  blind set. If those pairs go the other way, taking dusk off `GLARE_HOURS` undoes it and nothing else moves.
- *The cost.* The pyramid is 2 x 7 + 1 = 15 passes where the old blur took 4: 11 more post passes at dusk and night.
  `renderStats().calls` counts post passes and the budget drive reads it, at its boot preset, dusk. Against the
  draw-call warn of 275 that is 225-236 -> 236-247 on the gate's own three-run baseline, by arithmetic; the drive
  was not run. The GPU time on real hardware is unmeasured, and SwiftShader times are not a performance result.
- *globe-level (#136) moved, and its refusal has a different reason now.* That page lights the module's lamp
  through the real PostStack, and it copied night's bloom by hand, so it kept measuring the old blur after the game
  stopped drawing it. It now follows the preset and reads the composite's own gain, as do `globe-round` and
  `globe-order`. The white disc a globe's own glare makes (>= 1 exposed), worst over its three cameras, in globe
  radii:

      level            old blur   the glare
      1/22.6 shipped     2.80        1.32
      1/7.1 (glass)      4.14        1.76
      1/1 physical       5.65        3.42      the bound is x3.0: it passes the shipped level and fails physical

  So the level that would order the glazing's mirror no longer costs a halo the bound refuses, which was #136's
  reason for not taking it. The level itself is not changed here: it is a second term with its own review. The
  glazing check is restated to what is now true. The glass is still the one surface over the globe; the level that
  would order it now sits inside the halo bound, so what holds the shipped level is the level rule (the measured
  minimum, with under x1.5 to spare) and no longer the halo. The check fails if the old blur comes back, which is
  what says the halo reason would come back with it.

**Gates.** The offline list (CLAUDE.md's, without daynight-sweep and the budget drive): 82 entries, 0 non-zero, at
ccffac2 (471 s at load ~20), at 99c175a (329 s at load ~9), and at d2cd5a6, the fit's fix (246 s on an idle box).
`boot-check` (port 8323): PASS, 129 checks in 1,775 s at 995248b at load ~24, and PASS, 129 checks in 597 s on an
idle box at d2cd5a6. It boots at dusk, a glare hour, so the pyramid runs in the live game for the whole of it
without a page error.
`glare-shape`, `glare-shape --selftest` and `glare-profile --selftest` are on both lists: CLAUDE.md's gates
paragraph and `mutation-sweep`'s offline list.

**Captures** (`hero-shots`, one page load, clouds frozen, no traffic or crowd, `HERO_ALTERNATE`, arms `glare0` and
`glare1`, named by `HERO_ARM_TAGS`): `docs/shots/g123-{corridor,fivepoints}-{dusk,night}.png` (before) and
`g123b-*` (after), with `docs/g123-audits.json`. The probe's own record is `docs/glare-profile.json`: four runs,
every globe's profile in three arms, the prices, and the five page errors above. Two independent page loads agree: the district probe, on its own
port, wrote frames byte-identical to these at corridor dusk and night in both arms, and within one level at
fivepoints night (no pixel over two levels, mean 3e-7). So the pairs are registered to the byte, and every
number above about corridor is a number about the blind set's own frames.

**The blind review (2026-11-29).** One fenced reviewer, the four pairs, told only that two builds differ.
Decoded with `blind-compare --reveal g123 g123b`: the glare (g123b) is B in both dusk pairs and A in both night
pairs.

    pair               preferred    strength
    corridor dusk      the glare    slight
    fivepoints dusk    the glare    slight
    corridor night     the glare    clear
    fivepoints night   the glare    clear

It linked the hours itself, from the one source lit at both: fivepoints' green signal (424,395), whose halo on the
dark housing 12 px out over its face reads 0.033 and 0.031 in one build and 0.166 and 0.272 in the other. Its four
preferences point at one build. At night, for the glare: the clipped core matches the globe's own silhouette,
measured off the dusk frame of the same camera (corridor's near lamp at half maximum 14 px out, 1.1x its 12.5 px
globe, against 23 px, 1.8x; fivepoints' upper-left lamp 24 px against 32, 1.9x), and beyond it the excess falls as
a power law, r^-2.7 to r^-2.8 over 40-100 px. The old blur draws a flat-topped disc with a 10-12 px shoulder and no
tail, five times the core around a small distant lamp, and merges the corridor's far end into a cream wash (luma
200 or more on 4.9% of 690..1000 x 380..520, against 1.5%). At dusk nothing clips (0-2 px at luma 250 or more),
and the old blur still puts a 4-10 px halo round everything as bright as the sky: a thin branch over the sky reads
0.148 linear against 0.055, a gantry beam 0.114 against 0.050, so thin dark structures lose x2.3-2.7 of their
contrast; the glare's own lift there is +0.3-0.6 levels at 12-48 px.

One difference it could not explain from the images: at fivepoints night a sharp-sided band of shopfront pavement
(about 970..1450 x 670..900, its left edge a straight line from (975,675) to (1130,900), 160 px or more below the
nearest emitter) is 2.9% brighter in the OLD build, where control boxes on the same ground read 0.995-0.996. Not
diagnosed; the old blur's 0.85 over lit pavement above the bright-pass threshold is a candidate, unmeasured.

In both arms, and filed: aliased foliage edges, canopy pinholes, eleven isolated white single pixels at the
corridor's far end, untextured limbs and straight-edged leaf cards (to #147, with the numbers); a lit window at
night as a flat glowing panel (#151).

**Wrong on the way, all of it caught by a check written to catch it, or by a clock:**

- *The gate compared a point spread carrying the composite's gain against a unit Gaussian*, and read the old arm at
  0.73-0.94 of its own kernel: that is 0.85 x 0.86-1.10, exactly.
- *"The old blur carries under a thousandth of the function past 32 px"* was false AT 32 px (1.17e-3). It is under a
  hundredth there and nothing past 40.
- *"The same kernel at the authored amount is over x2 the function in every octave"*, written from the calibration
  without re-reading it. The 128-256 px band reads 1.95. What is true is that it leaves the band, in 8 octaves of 8.
  The selftest's real fixture caught it.
- *The page and the gate fit the weights in two JavaScript engines*, and I compared them to 1e-12. They agree to
  9.4e-6 in a weight and 2.4e-6 in the gain: an ulp of Math.exp, amplified by eight overlapping Gaussians' normal
  equations. 1e-4 is ten times that, and a thousand times under what a wrong lens moves.
- *src/glare.js's header said the kernel ships at unit energy and bloomStrength keeps its meaning.* That was my plan
  before the shape-by-amount table. The table chose the amount, and the header says so now.
- *I said the 3-6 px excess of the measured spread over the fitted kernel (+26-48%) is the page's 1 px point's own
  extent.* Computed, the extent explains +4-13% of it. The rest is not explained. It is inside the x2 band, and the
  gate's 20% check starts at 6 px.
- *The `GLARE_HOURS` comment said what blooms at both hours is "a lamp, a window, a sign or a car lamp far above the
  clip".* At dusk it is the sky. The probe's dusk run said so (0 globes seen, the lamps off), and the comment was
  corrected in 995248b.
- *My first row loop kept `tail -6` of each row*, which cut every catcher's line but the last. That is the exact
  trap in this file's "do not reason from a truncated diagnostic". It was stopped after two rows (the second,
  `glare-authored-amount`, had one catcher and lost nothing). The other eight ran with full output, and `glare-blur`
  was run again to read its third catcher.
- *The fit's edge sample made the render path throw at one lens in ten* (above). The gate page, the captures and
  boot-check all ran at lenses that are not such keys, and only the probe's page, which listens for errors, met
  one. A function in the render path needs a census over its whole input, not three lenses.
- *I read twenty minutes as thirty* while waiting on the probe, and nearly diagnosed a hang; `ps -o etimes` said
  824 s.

**Unmeasured, said plainly:**

- No camera's glare spread function: the shape and the amount are the human eye's, cited. A good lens scatters
  less than an eye; nothing here says how much less.
- No night photograph to measure the shape off, and none could give it (a tone curve bends a tail).
- The GPU cost on real hardware. The pass count is exact.
- Car lamps in the district: both the probe and the captures run without traffic, so the parked pool is the only
  car in frame. Car lamps are priced by the page's small sources only.
- Noon and golden keep the old blur. That is a scope rather than a physical claim, because no review has judged the
  function there.

**Follow-ups, inside #123 rather than new numbers; two remain.** (1) The blind review preferred the glare at
night, so #136's glazing level (1/7.1) is no longer refused by the halo it now costs (1.76x the globe's radius
against a 3.0 bound, where the old blur gave 4.14); it is a second term to measure and review on its own. (2) The
dusk pairs went the same way, slightly, so dusk stays in `GLARE_HOURS`. (3) Whether noon and golden take
the glare needs its own capture. Their bloom sources sit under `sanitize()`'s ceiling, which the function's amount
does not know about.

#### #123 (as filed)
### #123 OPEN — a street lamp at night is a dot or a disc, never a glare: the lit-surface bloom #118 removed was standing in for the lamp's own
From #118's blind reviewer. With lit light off the bright pass, the small lamps at fivepoints night
read as "bare dots" — the pole lamp at (795, 406) had a halo x1.96 at r=6-10 px in the old arm, the
twin globes at (686, 431) x1.5-1.95 at r=12-16 — and in BOTH arms the far lamp at corridor night
(990, 455) is "a flat disc about 45 px across: it holds >= 0.81 linear out to r=10, half-maximum at
r~16, nothing beyond r~26 — a fuzzy ball with no glare tail". A photographed street lamp at night
glares from a bright CORE with a long falloff. Not diagnosed; the first measurement is each lamp
emitter's own exposed radiance and on-screen size against the bright pass's night threshold, and what
draws the 45 px disc (a halo sprite would carry no #114 tag and count as untagged).

**Measured by #136's blind reviewer (2026-10-22), in both arms.** Every night glow is a compact disc with no
tail: at fivepoints night, row y=274, the clipped wall lamp's glow drops 0.275 -> 0.061 between x=1174 and
x=1176, and the recess 31-43 px from it reads 0.04-0.08 where a lens's glare would lift it; #136's lantern
glows return to x1.00 by r ~ 40 px and their radius grows only as (head size)^0.37 (35 px at a 15.1 px head,
18 px at 2.5). And the green signal does not clip (core 0.708, sRGB 75,245,196) and its glow is gone within
~13 px while every lit lamp clips: one camera exposure would clip an LED signal too.

**And from #140's blind reviewer (2026-11-04), in both arms**: the glow stays at 0.9 or more of the clipped
core for 6-8 px past the globe's edge and reaches the background about 25 px out, the same reach for an 11 px
and a 17 px globe; beyond it the two arms were bit-identical although one source was 27% larger, so there is
no faint outer tail at all. Each lamp reads as a soft ball 1.8-2.2 times its globe's diameter at half
brightness, where a camera keeps the over-exposed globe as the distinct brightest disc inside a dimmer, wider
glare.

**Another instance, from #142's blind reviewer (2026-11-18), in both arms, lower confidence.** At fivepoints
night the top-left globe's glow stays at 0.94 six pixels outside its edge and 0.64 at 14 px, then drops to the
sky's 0.013 by 24 px: a flat plateau with a fairly sharp rim, so a globe reads as a white disc about 1.9x its
size rather than as glare that fades out.

**And from #142 round 2's blind reviewer (2026-11-28), in both arms, with the radial profile.** The fivepoints
globe at (147,197), radius 17 px in its golden-hour mask: at night it holds >= 90% of its clipped core out to
r = 26 px, falls to 50% at r = 32 (x1.87 its radius) and 10% at r = 36 (x2.11), then stays under 1% from r = 40
to r = 78 - a plateau and a cliff. The corridor globe at (973,296) reaches 50% at x2.67 and 10% at x3.34, the
fivepoints globe at (1017,239) x2.15 and x2.48. Four reviewers, four rounds, one shape.

### #124 PARTS 1 AND 2 FIXED AND PREFERRED BLIND, 6 OF 6, THE CORNICE SHIMMER FIXED (MEASURED, 57 PX TO 0) — the star strokes were fwidth() across the star field's own cell faces, and the signal lens was a square plate; the cornice edge moved with a parked car's crawl; the foliage is #145's
**The night-sky strokes.** At 8x the reviewer's two boxes in `r12b-bloom1-fivepoints-night`, (241-252,
56-67) and (271-283, 66-74), are two stars each wearing 1-px straight lines — an L and a bracket.
`src/sky.js` draws one star per occupied cell of a 3D lattice over the view direction and measured its
size in pixels as `dist / fwidth(dist)`; `dist` is measured inside the star's own cell, so it JUMPS at
every cell face, and the derivative of a jump is the jump. Across the row of pixels straddling a face
the pixel read as a whole cell wide, `px` fell toward 0, and the row lit at the star's full core: an
occupied cell drew its own faces. The fix differentiates `dist` through the continuous coordinate —
its cell-space gradient is `rel / dist` and `s = d * 118` has no jump — which is the same number
wherever `dist` was smooth, so every star keeps its size.

`tools/star-strokes.html`, the real Sky at the night preset through the real PostStack, looking up
away from the city, both arms off one page (`uStarAA` 0 and 1):

                               before     after
    bright components               79        27     the strokes were fragments
    stroke-shaped (>= 4 px, < half full)  5    1
    longest component, px           9         7
    matched stars, median peak after/before   0.937 over 47 stars

**The one left is a different, smaller defect:** a star near a face has its OWN glow cut by that face,
a dim straight edge rather than a lit line (one 3-px triangle on the page). Each star is evaluated in
its own cell only, and at the hero framings a cell is about 9 px while the brightest star's spread is
about 5 px in radius, so the comment's "the whole spread still fits inside one 0.49-degree cell" is not
true for the bright ones. The fix is the 2 x 2 x 2 block of cells round the fragment, about 8x the star
cost on every sky pixel; not taken until a reviewer can see the edge. Gated by `star-strokes` (5
checks, selftest 10); `mutation-sweep`'s `star-aa-off` and `star-aa-fwidth`.

**Part 2, the square signal lens (ff96583).** Every aspect lens in `_signalMast` was `plate()`, a square
emitter at any distance, which is what the reviewer's 0.98 fill of a 15 px box was. `lensDisc()` is an
n-gon fan in plate()'s own plane and winding, `LENS_SIDES` 8, with a flat at the top and bottom like
the visor over it; an octagon's flats sit 7.6% of its radius inside the circle, half a pixel on that
lens. `kerb-stand` builds the module's own `_signalMast` in a frame of each handedness and measures each
lens off the buffer: the nearest point of its OUTLINE (edge midpoints, because a square's four corners
are one distance from its centre and a vertex-only measure reads it as a circle) over its farthest
vertex, which is cos(pi/n) for a regular n-gon:

                                       roundness   lens triangles facing away
    the plate, rebuilt as KNOWN-BAD       0.707
    the octagon, both hands               0.924     0 of 48           bound 0.9
    every triangle the dress pass emits             0 of 299,332      (a new district-wide check)

Price: +6 triangles a lens and three lenses a head, so 134 -> 152 a mast, over the 233 masts that stand:
+4,194 geometry district-wide, in the furniture bucket (x1.28 in shadow-bill) before the resident share.
`mutation-sweep` rows, each run alone: `lens-square` caught by kerb-stand and blocker-test,
`lens-hexagon` (0.866, between the square and the bound) and `lens-winding-hand` (the fan wound one way
in both frames, right in one hand only) caught by kerb-stand. The pedestrian head stays a plate.

**Both parts preferred in the 2026-10-25 batch review**, recorded in full under #125: the round lens at
confidence 5 in all six pairs (fivepoints' lit green lens fills 0.85 of its box with its corners at
0.01-0.46 of the lens mean, against 0.98-1.00 and 0.72-1.00 for the plate, which also emitted 1.20-1.37x
the light), and the stars at 5 in both night pairs (17 and 26 line-like components with the strokes,
against 2 and 1 without). From the same reviewer, low confidence, both arms: the brightest star at
fivepoints night peaks at 0.103 linear, level with the lit pavement at 0.107, where a camera exposed for
a street-lit downtown would barely record stars.

**The cornice shimmer: FIXED (2026-11-18), measured rather than blind-reviewed, because the defect is a
difference between two frames and the fix takes it to zero.** "The first question is what moved between
the two captures." The lamps-by-day round's two arms (`lamp-lamp0/1-corridor-noon.png`) came off one page
load and differ only in the car lamps, and still 33 pixels on the reviewer's own line, (12,340) to
(441,430), moved 1-4 levels, all one way. The sun's shadow box follows `focus`, the PLAYER'S CAR, not the
camera, and that car was parked 55 m behind the hero camera and CRAWLING: 0.19 mm a frame (a one-off page
probe, not committed: the corridor framing through `hero-cams`' own placement, `__district.vehicle` and the
light read every frame; the committed instrument is `shadow-stable`'s drift arm). Its lateral snap held (grid index
1431, 374 throughout); its depth along the light was left exact by #117 on the argument that a depth shift
changes nothing, and it moved 0.8 mm. Clips of the cornice region (0-480 x 320-450), 30 frames apart, same
page:

    car parked, AO on              focus moved 5.3 mm    35 px changed, max 6 levels
    car parked, AO off             focus moved 5.9 mm    40 px                         not the AO
    on foot, AO on / off           focus moved 0         0 px / 0 px                   byte-identical
    car parked, as shipped         focus moved 6.0 mm    57 px, max 6
    car parked, depth snapped      focus moved 5.9 mm    0 px                          the whole of it

(Today's edge sits about 30 px above the reviewer's October line, at the same 0.22 slope; #141 has moved
the shadow bias since.) A depth shift is free in exact arithmetic and not on the GPU: the shadow matrix is
float32, so a new depth offset re-rounds every texel that compares a surface with itself or with a caster
touching it, which is the cornice's contact line. `TimeOfDay.shadowCentre` now snaps the along-light axis
at the texel's pitch too, so the box sits within half a texel of the viewer on all three axes and a
viewer creeping a millimetre a step moves it at most once in 40 mm. `shadow-stable` 7 -> 8 checks: "is
not moved along the light at all" restated as "within half a texel of the viewer along the light", and a
drift arm whose KNOWN-BAD is the old centre verbatim (it still passes the phase check, so the drift arm is
the only thing that sees it). Row `shadow-depth-exact`. #117 had already measured this as a floor: "with
the box snapped it is 0.02-0.06%, the level of a still car (0.06-0.10%)". That still car was crawling.

**And the crawl is a defect of its own**: a parked car on perfectly flat ground creeps 4.9 mm/s with no
input, 0.546 m in 115 s at every yaw, because the tyres resist motion only viscously and have no static
friction. Filed and fixed as #146, which found two fence checks that had only been passing because of it.

The remaining three, as filed:
- Night-sky specks carry 1-px straight bracket-like strokes: fivepoints night (241-248, 56-66) and
  (271-283, 66-74).
- The green signal lens is a flat square emitter (about 464-476, 400-414).
- Foliage is hard alpha-cutout cards in a camouflage pattern (corridor canopy, 650-1300 x 0-300) and
  tree limbs are flat tan ribbons, e.g. (0,500)-(450,250). `leaf-mask` is the gate nearest to this.
- At corridor noon the cornice's cast-shadow edge on the brick re-rasterises between two captures with
  no light change: 56 px along (12,340)-(439,430), 1-6 codes, so in motion it would shimmer. The
  sun's shadow box is #117's; the first question is what moved between the two captures.

### #125 FOUR OF FIVE FIXED AND PREFERRED BLIND (THE ARCHES 6 OF 6, THE OTHER THREE IN THE BATCH 6 OF 6), THE FOLIAGE'S EDGES FIXED BY #145, ITS SHAPES OPEN (#147) — what #119's reviewer found wrong in BOTH arms, cars first
**The side-on taillight: FIXED (0812a0e).** `overlayBand` lays the tail lens flat across the rear
profile, so every lens triangle faced straight back. Off the buffers, 0.0 cm2 of tail lens faced either
side on all three shells AND on the player's car, the lens stopping 6-10 cm inboard of the flank. Real
tail lamps wrap the corner, and a US car carries a red rear side marker there (FMVSS 108).
`tailWrap()` puts the lens's own height, 0.14 m of it, on each flank at the rear corner, on the same
slot, so the night palette lights it: 173.6 cm2 facing each side on every build. The saloon's and
wagon's flanks taper at the corner, so about 144 cm2 of their wrap also faces back. `car-detail` gates
it off the buffers (every build and side at least 100 cm2; KNOWN-BADs for the rear-only lens and for
the fleet wrapped without the player's car). Rows `tail-wrap-fleet-off` and `tail-wrap-player-off`,
both caught by car-detail. +4 triangles a car. Preferred blind in the 2026-10-25 batch (below).

**The polygonal wheels: FIXED (298290a)**, recorded here late: the fleet's and the parked cars' wheels
are 12-gons, a wheel's flats 3.4% of its radius inside the circle where the 8-gon's were 7.6%, +160
triangles a car (320 -> 480 of the wheels), gated by `car-shapes`' roundness check.

**The cartoon headlamps: a FRAME error on every parked car, FIXED (c2bea44), preferred blind in the 2026-10-25
batch (below).** The
reviewer's car is the corridor's near-left one, a PARKED car, and cropped at 6x its lamps are flat
plates with the two bowls clipped at their TOP edge and no light guide at all. `src/streetfurniture.js`
builds the parked shells at `groundY = PAD_Y - 0.02 = -0.07` and the fleet at 0, and the material
declared no `CAR_FRAME_Y`, while the shader draws the lamps' face AND the cabin by position in the
fleet's frame. Off the buffers, in each build's own frame:

    parked head plate          0.713-0.850   the face is laid out for 0.783-0.920
    its bowls, rings to 3.8 cm 0.794-0.870   clipped by the plate's top at 0.850
    its light guide            0.879-0.895   45 mm ABOVE the plate: never drawn
    its tail lens, LED bars    0.573-0.702 against 0.643-0.772, the reverse insert clipped
    its cabin's belt           77 mm under the side glass (fleet: 7 mm), so the lowest 7 cm of every
                               far window read as door

Fixed once: `CAR_FRAME_Y` lifts the cabin varyings in the vertex shader, so the face and the cabin read
one frame; `trafficCarMaterial` takes the `groundY` its geometry was built at; the parked pool passes
`PARKED_GROUND_Y` to both. The face's GLSL is generated from an exported `LAMP_FACE`, byte-identical
apart from the moved fallback define. `car-detail` now builds every pool the page builds THROUGH ITS
OWN MODULE — Traffic, the parked pool, PursuitUnits, the player — and checks in the frame each
material declares that `LAMP_FACE` fits that pool's own plates and the cabin's belt sits on its own side
glass: every pool now reads head 0.783-0.920 (player 0.787), tail 0.643-0.772, side glass 1.077. Every
tile car-detail renders is built at groundY 0, which is why it never saw this: the fourth time the
parked pool's 0.07 m has bitten after `car-lens`'s bonnet rows and `car-probe`'s projection. 24 -> 26
checks, selftest 37 -> 43. Rows `parked-frame-off`, `parked-frame-sign` and `cabin-frame-vertex-off`, each
run alone, all caught by car-detail (the third by its rendered player-lamp tile, as its `why` says;
the offline check reads the define). The first row also read "caught by crash-test": a 25 us
wall-clock bound that timed 27.68 us on a box at load 9, against 9.54 a minute earlier on the same
code. crash-test now takes the fastest of sixteen short trials (3f2c32f), 8.5-10.9 us over four runs at
load 9.2, bound unchanged. Two existing rows went stale on the lines this changed and were repointed
by intent. Whether the face still reads as "eyes" now that it sits where it was drawn for is for the
next blind review.

**The batch blind review, 2026-10-25: every change in it preferred, in all six pairs.** One reviewer,
corridor and fivepoints at noon, dusk and night, BEFORE = the batch's seven src/district changes reversed on
29b45da (`batch-before`), AFTER = 29b45da, traffic and pedestrians live and unregistered (said so in the
brief), pairs scrambled per pair. It recovered the grouping in every pair off the signal lens and then
found every other difference falling into the same arm "with no exceptions", 94-98% of each frame
byte-identical and its control boxes reading 0 px different. Per kind, the preferred version in brackets:

    the signal lens            round [after]       5      #124, recorded there
    the night stars            no strokes [after]  5      #124
    parked lamp face           in its frame        4      displaced (+12, -17) px and sliced by the panel's top
                                                          edge at row 762 in the old build, identical at every hour
    rear side marker           present [after]     4      the tail wrap: red chroma 0.63-0.95 on the flank where
                                                          the old build reads body colour
    a traffic car's tail lamp  lit, dusk/night     4      R 0.872 against 0.161, its road streak byte-identical
    fleet mirror glass         reflects [after]    3      #133: 10-16x the old face's luma, which was black
    wheel polygons             12-gon [after]      4      8-fold harmonic 0.30-0.73% of the radius against 2.25-3.32%
    cabin height               the frame fix       3      headrests 7 px higher in the old build; its own projection
                                                          estimate, with assumed car dimensions, says so
    blade colour               one per post        2      #134: navy on both blades against plum and green

What it found in BOTH arms, the first new: **the parked cars' headlamps read black at noon** — the near-left
car's lens core 0.024 linear against its bonnet's 0.345, 7-10%, where a clear lens over a chrome reflector
reads silvery in daylight (filed as #143); the 12-gon still shows about 1.5 px of flat on a 94 px wheel,
which the arch review found independently on the same car; the corridor's tree limbs as flat pale ribbons
brighter than the sunlit bonnet; and the stars as bright as the lit pavement (#124).

**The warm dark ring round the wheel arches: FIXED (ef480c4, merged 71ed408), blind review preferred it 6 of 6
— and the AO was not the cause.** `tools/car-arch.html` is a purpose-built page that stands a white car side-on at street
height under the REAL noon light (sky.js's dome and its PMREM, daynight.js's sun and bounce, post.js's
composite), builds the fleet's coupe through `Traffic`, the parked pool's through `StreetFurniture` at
`PARKED_GROUND_Y` and the player's through `buildPlayerCar`, and reads two bands round each arch's crown
and shoulders (within 70 degrees of its top) against the door of the same car in the same frame, in
linear light, as ratios. Twelve arches a row — three cars, both sides, both arches:

                                                 luma / door    (R-B)/luma over the door's
    before  the lip, the 8.5 cm 45-degree chamfer    0.43-1.03      +0.16 to +0.31
            the roof of the well above the tyre      0.01-0.12      +0.18 to +0.44
            both, with the composite's AO off        0.77-1.09      +0.11 to +0.37
    after   the lip, flush and square                1.04-1.08      -0.09 to -0.04
            the well, the car's unpainted plastic    0.003-0.017    -0.63 to  0.00

**Reading 2 is the defect.** The ring was two PAINTED surfaces facing the pavement — the arch's own
chamfer and the roof of the well — lit almost wholly by the PMREM's lower hemisphere, which is sky.js's
lit ground at `uGroundAlbedo` 0x807866, a warm grey. With the AO off they are as bright as the door and
still warmer than it; the AO takes them to brown. So the WARMTH is the light's and the darkness is the
AO's, and the AO was darkening a surface that should not have been painted: a white panel turned to the
pavement is a tan one, and in a crease it is (91,86,74).

**Reading 1 is real too, and it reached across the door, not 2 cm of edge.** The flank cap shared its
arch vertices with the chamfer, so `computeVertexNormals` pulled the flank's normal there toward the
pavement — 41.3 / 38.7 / 37.8 degrees at worst on the coupe / saloon / wagon and 18.5 on the player's car,
off the buffers. (The coupe's worst is the front foot on its -x flank; the same foot on +x reads 29.1,
so the two flanks were not even shaded alike.) The cap has no interior vertices, so that tilt rides
the ear-clipped triangles that fan from an arch point across the door. The interpolated normal over
the cap's own faces, against each face's normal, `{ arch: false }` against shipped:

    moved by the fix          > 1 deg        > 5 deg        worst
    a fleet shell's cap       51.3-53.3%     14.1-16.1%     33.6 deg at a sample point
      its door columns        44.9-46.4%      5.3-6.2%       8.8
    the player's cap          13.6%           2.5%          18.1

and the page's door reads 3.8% brighter and 0.065 cooler in (R-B)/luma on the sunlit side, 2.8% darker
and 0.10 cooler on the shaded one. So a blind pair moves every flank of every car, not only the arch,
and that is the bleed going away.

**Three levers, each 0 triangles, measured one at a time out of the shipped arch** (the same twelve
arches and bands):

    arm                                  lip: luma / warmth          well: luma / warmth
    shipped: liner, flush lip, split     1.04-1.08  -0.09 to -0.04   0.003-0.017  -0.63 to  0.00
      without the liner                  0.80-1.10  -0.08 to +0.24   0.014-0.364  +0.18 to +0.57
      the chamfer kept (bevel 1)         0.41-1.03  +0.31 to +0.50   0.003-0.009  -0.63 to -0.22
      the chamfer at a quarter           0.77-1.11  +0.13 to +0.29   0.003-0.016  -0.63 to -0.01
      without the split                  1.05-1.08  -0.19 to -0.07   0.003-0.017  -0.63 to  0.00

- **liner**: the rings inboard of the lip's rail are the car's own unpainted plastic (its trim colour)
  on `SURFACE.matte`, the slot written down for "wells". It is what takes the well out of the paint.
- **bevel 0**: how far the arch's chamfer cuts into the body, as a fraction of the shell's. 0 brings the
  flank down flush to the arch circle with a square edge, so no painted band faces the pavement. Only the
  cut is scaled, never the inset, so the flank cap's own ring never moves and its ear clipping is the
  same; and the arch's two FEET, where it meets the sill, keep the chamfer they share with it, so no face
  the sill's vertices touch moves.
- **split**: the flank caps carry their own copy of each arch point's vertex. Once the lip is flush it
  buys under 3% of luma in the lip; it is kept for the feet, which keep their chamfer and without it
  still bleed 29.1 degrees into the flank.

**Price: 0 triangles; +56 vertices a traffic car (749 -> 805), +96 the player's (1,538 -> 1,634).** All
three fleet shells stay 1,218 triangles and 805 vertices, so car-shapes' equal-cost statement holds as
written. **Confined:** every vertex record — position, normal, colour, uv — outside the arch's reach
(arch radius + chamfer + 1 cm) is byte-identical on all eight pool meshes the page builds; with the
composite flat (AO, bloom and the shadow map off) no pixel changes off the triangles that touch an arch,
dilated one pixel for the MSAA; every shell's and the player's bounding box and sphere are identical;
`{ arch: false }` rebuilds the pre-#125 shells and the player's body byte for byte. The parked coupe
renders every band equal to the fleet's to three decimals at the same ground contact, which says the
pool's own construction reaches the same build. Off the profile bins, the lip reads 1.03-1.65 of the door
at dusk (0.42-0.67 before) and 1.10-1.32 at night (0.61-1.00).

**Gated** by `tools/car-arch.mjs`, on both lists: every car pool's buffers through its own module, then
the page through the real noon light. 16 checks, 20-33 s; `--selftest` 22 checks, 0.3 s. KNOWN-BADs on
both halves — the pre-#125 build fails the well, the tilt, the lip and the warmth; a white liner fails the
plastic check; a shell 1 mm wider moves every flank vertex, so the confinement comparator can see a change
at all. Ten rows, each run alone, all caught, and each catch a real check rather than a timing line:

    arch-none                car-arch (6 FAILs, "the well is not paint" first), car-arch --selftest
    arch-liner-off           car-arch, "the well is not paint" (+3)
    arch-bevel-on            car-arch, ONLY the page's "the lip reads as the flank", as its `why` says
    arch-split-off           car-arch's tilt check; the selftest's census reads 29.1265 deg at the feet
    arch-feet-bevel          car-arch, "confined"
    arch-liner-paint-slot    car-arch, "the well is not paint" (+1)
    arch-liner-white         car-arch, "the car's own unpainted plastic" (+1)
    arch-player-off          car-arch, "the well is not paint" (+5)
    arch-rail-shared         car-arch (+3), and car-cabin: the well's first row then spans slot 0 to 11,
                             so it renders slots 1-10 across itself, glass among them
    arch-cap-copies-unused   car-arch's tilt check, car-arch --selftest at 29.1265 deg

The offline list (58 entries, CLAUDE.md's with car-arch) ran 0 non-zero in 450 s. `boot-check` read 116
checks three times: the tip FAILED 1 in 812 s, then PASSED 116 in 907 s, and the base 3c53814 PASSED 116
in 899 s. The one failure is #108's arrest arm 57.4 m from a road — "the arrest FIRES" — which ran out of
clock frames with 9.9 s of a 25.2 s clock advanced, on the run whose network best approach read 57.436 m
(57.457 in both passes). Nothing that arm drives is touched here — src/carbody.js's shells, 0 triangles,
bounds identical — so it is that arm's own intermittency, one fail in three runs on this box, recorded
rather than restated.

**Captures**, `hero-shots`, corridor and fivepoints at noon, dusk and night, no fleet (`?traffic=0`), no
crowd, clouds frozen at 20 s, one job per framing with `HERO_SETTLE_TIMEOUT` 2,400,000: BEFORE at 3c53814
(tag a125b, port 8275), AFTER at 61b11e3 (tag a125, port 8271). Every log opens "cloud deck: frozen at 20s"
and ends rc 0 with three captures; each pair agrees on draw calls, triangles (the change is 0 of them),
83 chunks at 16 near and 67 far, 346 plain and 7 instanced meshes and exposure, so the delta is the
build's. Moved pixels (> 2 levels) sit on the cars and nowhere else: 0.57-1.32% of a corridor frame,
0.33-0.50% of a fivepoints one, plus noon's under-1% flecks of foliage shadow, the clock CLAUDE.md
records as unpinned. In the reviewer's own box round the fivepoints white car at noon, the pixels within
12 levels of (91,86,74) go from a mean of (89,85,77) to (94,91,87) and the warm-dark population (under
0.4 of the box's bright flank and warmer than +0.15) from 2,427 to 1,737. blind-compare REFUSED all six
pairs at its 8% line (0.41-2.19% in the best band) and no single `--roi` can carry both framings' cars,
so the set was built with `--force`, the arms having been shown different by the counts above. The set is
docs/shots/blind; its key was not read.

**Blind review, 2026-10-25: the fixed arch preferred in all six pairs** (corridor and fivepoints at noon,
dusk and night; confidence 5, 5, 3, 5, 5, 4, night at the corridor the weakest because its differences are 1-10
sRGB levels). One reviewer, told nothing about the change, pairs scrambled per pair; it recovered the
grouping from the data in every pair and called the two builds CRISP and SMUDGE. Its SMUDGE is the defect
as filed, in its own words and numbers: the well lit and tinted toward the body colour (the white car's
well chroma -0.13 -> +0.43, the pink and red cars' wells 0.19 -> 1.00 and 0.01 -> 1.29: "a shadowed
wheel-well liner does not take on the body colour"), a dark ring on the paint where the lip should be (the
corridor near car's front arch at 0.22-0.27 of CRISP within 2 px, its lip-to-well step 16:1 against 1.7:1
at noon), and "whole adjacent panels" reshaded "in straight-edged bands" following the facets (the upper
door 0.79-0.90, a rear quarter 1.10-1.35) — which is reading 1, the flank's normals, seen from outside
without being told it exists. Its control boxes read 1.0000 at every hour and outside the car bands
0.002-0.017% of pixels differ, nearly all by one level.

What it found wrong in BOTH arms, the first two already on the record: the nearest car's arch and rim are
still polygons at that size (a flat arch top from (330,745) to (350,748) with corners of about 45 degrees,
rim edges straight between (313,777), (322,776) and (330,790) — the 12-gon wheel at about 50 px, and the
arch ring's own segments); hard-edged foliage (92-94% of sky-to-leaf steps with no intermediate pixel in
corridor noon's canopy boxes); a glare blob on the car in the fivepoints junction at night, core
[515,552,545,565] at 0.70 linear and 2.3% clipped, 55 times the door paint below it and spread about 55 x 27
px over its glass and pillar (not diagnosed: the likely source is a lamp's specular image in the glass,
which #136 records as physical, passed through the bloom); and that car changing body between the noon,
dusk and night frames of one capture (a saloon with two side windows, then one long side window): each
pair is still internally identical, so it does not touch the verdict, and what re-dealt that car between
hours is not diagnosed.

**Found while measuring it, NOT fixed:**
- **The feet's residual band.** The last segment above each foot is a tapered painted chamfer, because the
  feet keep theirs. car-arch reads 0-70 degrees from the crown; `--measure --sector 70,120` reads the rest:
  the lip there is 0.47-0.75 of the door and +0.07 to +0.21 warmer, against 0.25-0.58 and +0.08 to +0.27
  before, beside a flank reading 0.44-0.64 and -0.03 to +0.10 in both arms — so about 0.1 warmer than the
  flank next to it where it was about 0.2 warmer and half as bright. In the fivepoints capture it is the
  tan stripe down the rear edge of the white car's arch. Flushing the feet moves the sill's faces (row
  arch-feet-bevel, caught as "confined"); a separate flush copy of the foot leaves a gap that needs fill
  triangles at each of a car's eight feet, so it is a follow-up to be priced off the buffer, not part of
  a 0-triangle change.
- **Most of the flank's normal is not its own, everywhere.** Every boundary vertex of the cap shares its
  normal with the chamfer the way the arch's did, and the cap has no interior vertices, so before #125
  97.1-98.7% of a fleet shell's cap was shaded more than 1 degree off its own face, 38.9-51.6% more than 5
  and 19.0-30.1% more than 10; after it 84.9-86.9 / 35.0-48.4 / 16.2-27.1. The door's luma runs x2.1 to
  x4.5 from its foot to its shoulder in both arms. Splitting the whole cap off the chamfer is the same
  lever and moves every car's flank everywhere, so it wants its own measurement and review.
- **The flank cap's inset polygon crosses itself**: three segment pairs on every fleet shell, at the nose
  (z 1.92, 0.86 m up) and the tail (z -1.88), and four on the player's, one of them just above the front
  arch (z 1.56) — the 8.5 cm inset folds past itself where the silhouette is tight. Identical in both
  arms. On the player's front arch it leaves a crescent of flank paint inside the arch circle: the well
  band's median reads 0.003-0.004 of the door and its p90 0.56-0.79 (0.65-0.91 before), and car-arch
  asserts the median, so it does not see it. Moving the arch's cap ring onto the silhouette takes the
  crossings to 1 and 2 and changes 7 of 42 fleet cap faces and 5 of 60 of the player's, far from the arch,
  so it is not a confined lever.

The foliage, in part: its hard alpha-cut edges and the trunks' lattice are #145's, fixed and preferred blind 6
of 6 (fc3b3d2). The leaf clusters floating free of branches and the trunks as ribbons are not, and #147 carries
what #145's own reviewer still found in both arms.

#### #125 (as filed)
- No lit taillight on a side-on traffic car at night except the road spill: the tail lens does not
  wrap round the corner of the body, and the halo that stood in for it is gone (#119).
- Polygonal wheels on the nearest cars: the corridor near-left car's front wheel is octagonal at about
  (285-335, 760-860), and the fivepoints white parked car's rim at (1060-1100, 600-640).
- "Cartoon headlamps" on the corridor near-left car: the pods read as eyes, black rings with white
  centres on flat dark plates at about (10-60, 765-785) and (160-230, 765-785) — the lamp face's
  bowls at the nearest distance any capture shows them.
- A warm dark ring round the wheel arches that reads as dirt or scorch rather than shadow: (91,86,74)
  against the flank's (142,143,142) on the white car, an olive smudge on the corridor car.
- Foliage alpha-cut with leaf clusters floating free of branches, trunks as stretched ribbons
  (corridor right trunk, about 1430-1600 x 0-700), blocky pedestrians — the same as #124's.
None measured beyond the reviewer's own pixel reads.

### #126 PART 2 FIXED — the rigid street furniture is solid to the car, and making it so found #132
Every lamp pole, signal mast, bollard, hydrant, utility pole and tree trunk is a static circle in
`CarBlockers` (`setStatic`, a grid of 8 m cells): 2,728 on the page after #132, set once at load
because none of it moves. A contact out of one is filed `prop`, beside `parked` and `wall`, all three
property damage, so no charge moves. They ghost and settle by the parked boxes' rule, so a car PUT on
a bollard by a respawn is not thrown off it. The knock-aside props — bins, newsboxes, cafe chairs —
are not in it: they want per-prop state.

**The collider is the cross-section a car hits, measured by slicing.** A palm's audit footprint is
its 0.46 m mulch pit, flush with the pavement; the car meets the trunk. So each circle is the extent
of every triangle edge that crosses 0.6 m above the prop's own lowest vertex. The first version kept
the vertices inside a band and found 3 of 325 trees and no signals or utility poles at all: a pole is
a ruled surface with vertices only at its ends — CLAUDE.md's "measure coverage of emitted geometry by
connectivity, not by vertex proximity", arriving as a collider.

    a real Vehicle into a lamp pole at 30 km/h       stops 13.40 m short, health 0.386, filed `prop`
      KNOWN-BAD, no statics                           42.8 m, untouched
    boot-check: the page's CarBlockers holds every solid the page built, and a body circle on a
      lamp pole is pushed clear and named a prop

**And the original entry's "it does not reach the budget drive" was true of the COURSE and not of the
DRIVE.** It censused the planned points — 0 within a body of a lamp pole — and the follower cuts
corners: on every lap it hit a signal mast at (-148.6, -418.8), 2.96 m from the nearest course point,
at 5.6 m/s, health 1.000 -> 0.572 over three circuits. The mast stood 3.0 m in front of the drawn
corner kerb, in the road. That is #132, and with it fixed `route-drive` — which now drives among the
page's furniture, built by the module's own placement — reads 3 of 3 circuits, 88 contacts, all
walls, health 1.000: byte-identical to the drive with no furniture at all.

Gates: `blocker-test` 99 -> 128, `route-drive`'s "touches none of it", `boot-check`'s two wire checks,
and `mutation-sweep`'s `static-off` and `static-ghost`, both caught by blocker-test.

### #126 PART 1 FIXED — parked cars are solid to the car and to the player on foot; poles, trees and bollards are still not
**What shipped.** `src/blockers.js` `CarBlockers` wraps the building index and adds ORIENTED BOXES,
answering the same two questions src/vehicle.js asks (`anyNear`, `resolveCircle`, same return
shape, same epsilon), so the car's contact impulse, its damage charge and its crime wire are the
walls' own and nothing about them is copied. `src/streetfurniture.js` `parkedSolids()` hands over
the cars the pool is DRAWING — `cand[0 .. filled)`, each a box centred on its shell's own bounding
box — and district/main.js re-hands the list whenever the pool refills (`fillSerial`). Only the car
and the walker get the layer: the router, the respawn's clear test, the crowd and the fleet keep
the building index, because a parked car is not a wall to any of them.

**A box that arrives on top of a body is a ghost until the body has left it.** The pool refills by
distance from the camera and the parking lane is drivable, so a slot can become a drawn car with
the player's car in it; made solid at once, the resolver throws the car sideways out of a collision
that never happened and charges it. `release()` does the same for a car that was PUT somewhere — a
respawn, a harness teleport. Both bodies are tested, because the car is stepped on foot too.

**Measured.**

    into a parked car at 30 km/h (blocker-test, the real Vehicle and DamageModel)
      stops with its centre at 9.55 m against a bumper at 11.70; dv 11.10 m/s; health 0.372
      the shipped collider, same drive: 42.8 m, 0 contacts, health 1.000
    the boxes are the drawn cars: 120 buffer corners through their own instance matrices lie on
      their box to 7.1e-6 m (Float32 matrices); a box symmetric about the slot is 0.1795 m off
    the page (boot-check, twice): 30 parked cars drawn; driven into one's side from the road at up to
      13.3 km/h, from 6.195 m off its centre to a closest 3.195 m against a 2.54 m bound;
      31 box contacts; health 1.000 -> 0.928

Gates: `blocker-test` §"parked cars are solid" (16 checks) and §"the parked boxes are the drawn
cars" (3), 99 -> 118, `boot-check`'s host-wire arm (4), and five `mutation-sweep` rows — `car-box-frame`,
`car-box-ghost`, `car-box-release`, `car-box-wallpass` and the browser-only `car-box-wire`.

**Still open, in the order the entry gave:** rigid street furniture (543 lamp poles, 307 trees,
237 signals, 172 hydrants, 140 utility poles, 1,497 bollards) — a crash, like a wall, and the
obvious next layer of the same class; and light props (bins, newsboxes, cafe chairs), which want
knocking aside and so need per-prop state. Two more things this does not do: a parked car is an
immovable box rather than a 1,400 kg body that shoves, and **`tools/playtest.mjs` builds no
street furniture at all**, so the harness has no parked cars for its car or its crowd — a
divergence this entry adds a reason to close.

**And a parked-car contact is filed as a WALL.** src/vehicle.js charges every body contact as
`kind: 'wall'`, and `CarBlockers` answers through the same resolver, so the damage model, the crime
it files and every instrument that counts by kind see a facade. Found when the budget drive's new
impact ledger (#64) read thirteen applied impacts, all `wall`, at z -156.2 to -158.7 on Main Street
east against a course at -161.4 — which is the north parking lane, not a building line.
`resolveCircle` already returned the box's key, so the contact can say what it hit: **it does now** —
`IMPACT.parked`, filed as property damage exactly as a wall is, so no charge moves; `lastContact`
carries the kind and the box. `blocker-test` drives the real car into a parked car and into a
building face at the same z and requires `parked` for one and `wall` for the other, and
`mutation-sweep`'s `parked-kind` puts the old label back.

#### THE ORIGINAL RECORD
### #126 OPEN — the car drives through every parked car, lamp post, tree and bollard in the district
Found reading the call graph while fixing #64's drive, not by playing. The car's body collider is
`vehicle.blockers`, a `BlockerIndex` built from `district.buildings` and nothing else
(src/blockers.js's constructor), and the moving-body contact pass in district/main.js tests three
lists: `traffic._lastPositions`, `peds.positions()` and the pursuit units. Nothing else is solid to
the car. Censused off the page's own builders (the lamp loop copied from district/main.js, then
`dressDistrict` with `audit: true` and `buildParkedCars`):

    parked-car slots   2,280   (the page's pool draws the nearest 30: `buildParkedCars({ count: 30 })`)
    lamp poles           543
    placed props       8,214   bollard 1,497, bin 570, bench 518, meter 514, planter 402,
                               newsbox 379, bikerack 320, tree 307, cabinet 268, signal 237,
                               hydrant 172, utilityPole 140, ... and flush castings (manhole 331,
                               gully 206) that are rightly not obstacles

The crowd learned to feel parked cars and props in #121 (`peds.setProps`); the car never did. So a
player who mounts the pavement, or swerves into the parking lane, drives straight through a row of
parked cars and a lamp post at full speed with no contact, no damage and no crime — in a game whose
whole wanted ladder is built on what a collision costs.

**It does not reach the budget drive, measured rather than assumed:** of the road course's 818
points, the car body (the collider's 0.95 m) overlaps a parked slot at 0 and a lamp pole at 0; the 10
prop overlaps are gullies and manholes, which are flush with the road. So making these solid would
not move #64's course.

Not designed yet. Three classes want three answers, and the order is by how glaring each is:
parked cars (a 1,400 kg body the player can see, and the obvious one), rigid street furniture
(poles, trees, signals, hydrants — a crash, like a wall), and light props (bins, newsboxes, cafe
chairs — knocked aside in every game of this genre, which needs per-prop state this module does not
keep). The first measurement is how often a player's line actually crosses each class, from the
playtest harness's own driving, before choosing what to charge for it.

### #127 FIXED — every route lane was on the driver's LEFT: the HUD line, the budget course and every harness drove in the oncoming lane
**Found while fixing #64's drive.** The budget gate's first road-course lap on Main Street met an
oncoming fleet car head-on IN THE SAME PHYSICAL LANE — its lateral −2.10 m against the car's −2.19,
opposite headings — and each stopped for the other until the run's net. `src/roadpath.js`'s
`offsetRight` took the right of a heading (dx, dz) as (dz, −dx), "where +x is right of +z", which is
true on graph paper with z drawn upward and false in this world: three.js is right-handed with y up,
so a camera looking along +z has world −x on its right. Projected through the vendored three.js, a
point 2 m to world +x of a heading-+z camera lands at NDC x −0.195, the left of the screen.
`src/traffic.js`'s lane normal is (−dz, dx) and its fleet drives on the right, so every route with
an offset drove against it:

- the HUD's route line to a mission marker, drawn 1.5 m LEFT of the centreline;
- the budget gate's road course, 3 m;
- every harness that drives `ROUTE_LANE_M` — playtest's `driveTo`, `clear-time`, `shunt-rate`,
  `reaction-test`'s lane audit — and `route-drive` and `lane-keep`'s course.

**Why nothing inside the module could see it.** `offsetRight` places the lane and `laneOffsets`
tests its clearance, both read one convention, and so they agreed with each other the whole time.
And `roadpath-test`'s handedness checks were LITERALS written from the same intuition as the code —
"a line along +x offset 3 m right lands at (4, −3)" encoded the bug rather than testing it. They
are an oracle now: the offset projected through three.js's own camera at 16 headings (NDC x +0.292
at every one), the old convention kept as a KNOWN-BAD that lands left, and a 12-car `Traffic` asked
which side its own cars are on (6 of 6 on the positive side of `rightOf`). `rightOf` is the one
function every lateral decision on a route reads, and `mutation-sweep`'s `route-side` puts the old
one back.

**What it retired — every one of these was a statement about the wrong side of the road.**

- **#87's mechanism.** "The car is AHEAD and STOPPED, 258 of 258" was an ONCOMING car that had
  stopped for a player in its lane, with the follower grinding into it head-on. On the right side
  `shunt-rate`'s arm A reads 1 car and 2 frames in 45 drives, a car doing 2.89 m/s rear-ended at
  12.02. There is no contact rate left to be monotonic or otherwise.
- **`ROUTE_LANE_M`'s sweep** (3.81 / 4.69 / 2.17 / 18.44 "shunts/km", a frame counter). Re-run on the
  right side, counting distinct cars, every leg from rest, six seeds and then twelve more on the two
  contenders: 1.33 / 1.35 / 1.53 / 0.67 over seeds 0-5 and 1.33 / 1.29 for 1.5 and 2.2 over seeds
  6-17. The 0.67 did not survive its own replication. **The fleet cannot tell 0 to 2.2 m apart, so
  1.5 is kept, not re-chosen.**
- **`lane-keep`'s recorded figures** — the forced band's p90 3.052 → 2.996 m.

**And the flip exposed two latent defects the wrong side had been hiding.** `route-drive` at its
22 m/s wrecked the car 17 s in:

    LANE_MARGIN_M   20 m/s    22 m/s           23 m/s          24 m/s
    1.20            wrecked   wrecked at 17 s  wrecked         wrecked
    1.25            clean     3 impacts        wrecked         wrecked
    1.30 - 1.35     clean     clean            wrecked         wrecked
    1.50            clean     clean            3, health 0.96  wrecked

- **The margin.** On the right the tour passes building 51's corner on Main Street's east side,
  2.84 m right of the centreline, and the fit put the lane exactly 1.2 m off it — "a quarter metre
  of slop", never measured. The car tracked its line to 0.18 m at 21 m/s, its body still reached the
  corner, and a dv 4.24 glancing contact left the steering pull that put it into a wall at 20 m/s ten
  seconds later. **1.5** is the top of the bracket: it is the largest margin at which `ROUTE_LANE_M`
  is still honoured on the narrowest two-way road (6.0 m: 3.0 − 1.5 = 1.5), and it buys 0.55 m
  against a measured need of 0.30-0.35.
- **The seam.** `route-drive` handed `followPath` the ring and reset its state at `done`, and
  `pathSpeedLimit` scans to the END OF THE ARRAY, so the last 25-plus metres of every lap were driven
  blind to the 64-degree junction beyond the seam. Latent while that corner was taken on its outside;
  on the right it is taken on its inside, and the car hit the kerb-side building at 22, 18 and 16 m/s
  alike, on lap 2 every time. The circuits are one polyline now.

With both, three circuits in 745.9 s at 47.2 km/h, health 1.000, 0 applied impacts, 88 free
contacts with the worst at 1.987 m/s — against 1.425 on the left side, and see #128 for what binds.

#### THE ORIGINAL RECORD
Filed as task 45 in the session that found it, not in this file: "the route lane is on the
driver's LEFT: fix offsetRight and restate every gate it moves".

### #128 FIXED — the follower cut every junction with a look-ahead tuned for a steering model it no longer had, and its crawl was not free
**What shipped**, two terms in `src/roadpath.js`, measured one at a time over the 1,416 junction
turns of 60-120 degrees the router allows, each driven with up to 200 m of run-up, walls on:

    look-ahead          crawl floor   charged turns   not completed   median turn time   worst dv
    6 + 0.9 v, >= 8        2.2             93               7              9.9 s          24.37
    6 + 0.9 v, >= 8        1.613           90               7             10.6 s
    2 + 0.7 v, >= 3        2.2             30               1             12.6 s          15.64
    2 + 0.7 v, >= 3        1.583           15               1             14.4 s          18.07   shipped

- **The look-ahead.** `clamp(6 + 0.9 v, 8, 28)` was set when the steering was a flat gain and then
  bicycle geometry, and never re-measured after it became the measured-response inversion. Traced,
  the entry contacts were pure pursuit turning in about 20 m early at 18 m/s and clipping the inside
  building; the exit ones were the car accelerating out of a crawl corner with 18 degrees of heading
  still on and overshooting into the alley's far wall. A 60-law grid puts the optimum at 9-12 m of
  look-ahead at 10-15 m/s; too short (0.5 v) is worse again. Not a weave: from a 1 m offset it
  crosses the line twice at 22 m/s and four times at 28-35, overshoot 0.12-0.16 m against the old
  0.08-0.15. Turn-in braking (brake to the corner speed by the time the AIM reaches the corner) was
  measured too — 93 to 49 alone, and nothing over the short look-ahead (33 and 28 against 30 and 26)
  at more time — and not shipped.
- **The crawl floor.** "Free by construction" compared a speed with a delta-v: the loop holds target
  + 0.3, and a wall charges (1 + e) = 1.15 of the normal speed, so a head-on clip at the 2.2 floor
  charged 2.88. `CRAWL_MS = 2.2 / 1.15 - 0.3 - 0.03` = 1.583, the last term the loop's one-step
  overrun at the coarsest control step a caller uses (clear-time's 1/15 s). `roadpath-test` measures
  the held speed at that step (1.9112 against 1.883 + 0.03) and charges a clip at it (2.1967, free),
  with the old floor's clip as the KNOWN-BAD (2.873, charged).

**route-drive**: 88 body contacts at a worst 1.987 -> **none**, at every cap from 22 to 28 m/s — the
8.52 m corner its comment called beyond any controller included. Mean speed 47.2 -> 34.8 km/h, which
is the price of a line the walls allow. The headroom #128 was about is a check now: the course again
at cap + 4 m/s must be undamaged; the old look-ahead charged 3 impacts at 24.

**What it moved**, each restated in the same commit: `roadpath-test`'s crawl checks (two that could
not fail, six measured); `playtest` §7's pinning pose (the old one backs out by the geometric
reverse now — 60 of 60 of its family); `shunt-rate` §5 (no shunt at 12 m/s any more; 20 m/s, five
seeds) and its fleet-scale bound (the drive is deterministic, so a mis-wired override reads x1.000);
`speed-limit`'s over-the-limit bound (79.5% -> 63.7% over, now bounded by the fleet's 21%, not a
picked half); `clear-time`'s "the follower drives" (an arrest at 150 m is a drive; a rate against the
crawl). And `clear-time`'s own measurement moved: 2-star escapes 27 -> 17 of 160, arrests at p50
~22 s against ~47, property-damage crimes 1.57 -> 0.20 a run in the bare world. The old follower got
its distance by cutting junctions through buildings; a harness driver is a model of a player.

**Residual, 15 turns on seven alley edges** (55, 563, 475, 1, 2, 756, 3), all 2.8 m `service`.
The first reading of it, kept: "whose own course passes within a body's half-width of a wall — edge
55's course point is blocked by 9 mm. That is the road inside the building, for the router's exclusion
test or a room term, not the follower."

**RE-MEASURED, and that is two-thirds wrong.** Only three of the seven have a centreline a 0.95 m
body circle touches at all (475 by 0.343 m, 563 by 0.110, 2 by 0.101, each at ONE pinch), and the
wall-to-wall gap is 5.5-9.6 m on every one of the seven — no alley is narrower than the car. Placed
against each turn's own course:

    contact 33-159 m before the course ends, mid-alley, at 4.7-21.2 m/s    14 of 15
    contact 1.7 m from the end of a dead-end course, at 15.3 m/s            1     522:239:475, wrecked

So the fourteen are the follower's own tracking at speed against the margin the lane fit leaves it
(the lane takes a 1.5 m-radius clear point, so a 0.95 m body has 0.55 m), which is a room term in the
SPEED control — `pathSpeedLimit` reads curvature and not room, as #131 recorded. And the fifteenth is
a different defect: **`pathSpeedLimit` has no term for the end of the path**, so a drive to a
destination arrives at full speed, which at a dead end is the wall. That one is real for every harness
drive that ends somewhere, and it is priced rather than taken: `playtest`'s `driveTo` arriving while
still rolling is documented behaviour with a dependent (`--selftest` §5b's negative arm needs the car
rolling into a pickup), so a stop at the end restates the harness, not just the follower.

**And the router's justification for admitting the three pinched alleys was false.** Its comment said
"refusing them would disconnect the network". Strongly connected components over the directed graph,
with and without each: edge 2 changes nothing (the largest stays 637 vertices), and 475 and 563 each
lose ONE vertex from it, their dead-end far ends (1090, 1259). The tolerance stands on its other
reason — a 0.10-0.34 m pinch at one point is a scrape for a driver taking care — and the comment says
that now.

**The budget gate on this follower**, two runs on 2026-10-19, against the #64 baseline (three runs
at 6b47266, the old follower):

                         baseline (3 runs)      run 1, 14b5383       run 2, d06c7ee
    triangles p95        832,174 - 845,957      822,195 PASS         827,333 PASS    warn 1,400,000
    draw calls p95       225 - 236              229 PASS             226 PASS        warn 275
    chunk stall ms       10 (kept artifact)     306.6 FAIL           9.3 WARN        warn 8 / fail 16
    lap, s of sim        295.5                  390.9                366.3
    applied impacts      3 walls (kept one)     0 in the lap         0
    repairs / crimes     3-6 / 3                1 / 1 after the lap  0 / 0
    stuck-teleports      1, at index 175        2, at 635 and 654    2, at 635 and 654

Run 2 carries #125's wheels and #124's stars as well, which the triangle row cannot resolve from
sampling (CLAUDE.md: under ~20,000 is not the gate's to confirm).

- **Run 1's 306.6 ms stall did not reproduce.** Run 2 read 9.3 ms, inside #42's clean-box spread of
  8.0-17.2, with the jitter probe on: worst preemption stretch 12.9 ms, 4 samples past x5. Run 1 was
  the first browser on a container that had just restarted, and for five minutes of it a builder's
  offline probes were building the district's furniture beside it; it had no jitter probe, so the
  306.6 is unattributed, not explained.
- **The follower costs the lap 24-32% more sim time and no damage.** 0 applied impacts in either lap
  against 3 wall hits in the baseline's, p50 speed 19.5-25.3 km/h against 33.8 — the crawl corners.
- **Run 1's repair and crime were the HARNESS.** The runner polls the lap count every 4 s of wall
  clock, several seconds of sim at time scale 22, and the autopilot drove on through them with its
  progress index back at 0, turning for the start of the ring it had just finished at 76 km/h: a
  16.37 m/s write-off into a prop 2.3 s after the lap, charged to it. Since d06c7ee the car brakes
  once the lap is driven (`lap_end_t`); run 2's last contact is a 0.62 m/s free graze under that brake.
- **The two stuck-teleports are a PARKED CAR, the same two in both runs**, which run 2's ledger could
  say because d06c7ee counts free contacts too: 225 and 262 frames against a parked car at a worst
  2.06 m/s — under the 2.2 free line, as `CRAWL_MS` was derived to keep it — with the car 3.6-3.8 m
  wide of its line and stopped. The course's own radius there is **3.2 m at index 633 and 2.6 m at
  653**, against the car's standstill minimum of 8.45, both right turns with the kerbside row on the
  outside. That is #104's "router emitting corners under the car's turning circle", which #104
  deferred to a fresh baseline; #64 has since moved the baseline, so the lever — rounding `tour()`'s
  junction turns to `R_min` — is unblocked, and these two stops are its first deterministic subjects
  on the gate's own course. The old follower cut both corners inside, so it was not stopped there and
  hit walls instead; the baseline's one teleport, at 175 (a 4.3 m corner), is now driven.
  **Taken as #61** (merged e4bb67b): route-drive with the page's parked pool reproduces these two
  stops on the shipped course and reads 0 parked contacts and 0 nudges on the filleted one. The gate's
  own lap on it is not yet measured.

The artifacts are `docs/drive-traffic-128a.json` and `-128b.json`; `docs/drive-traffic.json` stays
the #64 baseline.

#### THE ORIGINAL RECORD
### #128 OPEN — `route-drive` holds its 22 m/s by 0.5 m/s, and what binds is a 2.8 m alley taken at 72 km/h
On the right side of the road the worst charged contact climbs with the speed cap and leaves the
2.2 m/s free band between 22 and 22.5:

    m/s      18     20     21     21.5   22     22.5   23
    dv     0.85   0.81   1.52   1.82   1.99   2.34   3.03

Everything from 21 up is ONE site: the 30-degree bend at course index 66-72 from edge 32 (6.6 m)
into service alley edge 350 (2.8 m, single-track, so the lane drops to the centreline). The
follower takes it at its corner-speed limit, 19.6-20.0 m/s, runs 2.5-2.9 m wide through it, crosses
its line at index 73 and overshoots to 1.84 m on the far side, where the body scrapes the alley wall
at index 75-76. The crawl corner at 561-563 (8.52 m on this side, where the car needs 9.07 m at its
2.2 m/s crawl) reads 0.68-0.81 at every speed, free by construction.

`route-drive` is deterministic, so this cannot flake. It can be TIPPED by any change that moves the
follower's line through that bend by a few tens of centimetres, and the budget gate drives the same
course at the same cap. The lever the measurement points at is a WIDTH term in the speed limit — the
follower reads curvature and nothing about how much road there is — but nothing has been tried.

**And it is not one site, measured by driving every junction turn at speed (#131's census).** From
rest 40 m out, every turn of 90-120 degrees completes. With a run-up — from rest up to 200 m before the
junction, so the follower reaches its own speed — and, as a second protocol, placed at 18 m/s 80 m out:

    |deflection|   not completed          completed with a charged contact (dv > 2.2)
                   run-up    placed       run-up    placed
      60 - 90      1 of 722  2 of 722       51        62
      90 - 100     4 of 626  2 of 626       33        54
     100 - 120     2 of 68   4 of 68         4         3
    the worst, placed: dv 11.47 into a 2.8 m alley at 90.5 degrees; 9.51, 8.77, 8.29, 7.91 at right angles

Two protocols that agree on the shape — a few failures and dozens of charged contacts at ordinary
junctions, none of them a geometry the car cannot make from rest — is what makes it a finding rather
than an artefact of placing a car at speed.

So the follower's speed control into a junction is the defect, and it is the same one as the alley
bend: it brakes for the CURVATURE ahead and knows nothing of how much road there is, so it arrives at
a right angle into an alley at a speed the alley's width cannot hold. #131's one regressing leg is
the extreme of it — a 114.6-degree corner completed from rest in 12.1 s, reached at 76 km/h after a
straight-line brake, placed wrong for a corner tighter than its own turning circle, and lost to the
reversing cycle.

### #61 FIXED — the route's junction turns are rounded to the car's turning circle, and #128's two parked-car stops are gone from route-drive and from the gate
The lever #104 deferred ("rounding junction turns to `R_min` — a change to `tour()` ... needs a fresh
baseline"), built after #64 moved the baseline, by a builder on `fillet-61` and merged in e4bb67b.

**What shipped (`src/roadpath.js`).** `_shape` is now the ONE pipeline `path()` and `tour()` share —
resample, smooth, resample, fillet the centreline, resample, lane fit, offset — where they had carried
two copies of it. `filletCorners` puts an arc tangent to both legs at every junction turn over
`JUNCTION_TURN_RAD` (45 degrees, read off the trough in the turn histogram; every threshold from 30 to
75 gives the same contacts), at `FILLET_R` = the car's own `R_min` at the held crawl speed, 8.987 m,
and steps the radius down a ladder until the arc is clear by the lane fit's own predicate,
`clearAt(x, z, LANE_MARGIN_M)`. Neighbouring corners share their legs, and every corner is counted:
full, short by its legs, short by clearance, none, merged. `windowTurn`, which reads a corner's radius,
read every smooth curve n/(n-1) too wide: a 9 m circle read 13.39 m, and reads 8.92 now.

**The lane offset moves a right turn and a left turn's radius in opposite directions, so where the
fillet goes was measured, not argued** (9 m radius, parked cars solid):

    placement                          tour points under R_min(0)   parked-contact steps   charged impacts (39 legs)
    shipped, no fillet                            36                        188                    4
    fillet on the lane                             8                         94                   12
    on the centreline, lane inside                11                        355                   10
    on the centreline, right turns held            7                          0                    6     shipped

Right turns are held on the centreline arc (10 on the tour, worst 0.005 m off it), left turns at the
narrower road's offset across the arc (14, worst 0.003 m outside [R, R + offset]).

    tour points under R_min(0)        36 of 816 -> 4 of 801       under R_min(crawl)  40 -> 7
    p10 radius                        8.10 -> 9.14 m              the ring's seam     66.7 -> 25.5 deg
    junction corners                  24: 20 at the full radius, 4 short by their LEGS (three at the
                                      roundabout, one S-bend at (-356.9, -341.1)), 0 by clearance
    path() points under R_min(0)      78 gated routes 3.07% -> 0.74%; 196 probed, drive 3.26 -> 0.72%
    lane-keep's forced band           p90 2.778 -> 0.958 m, body past the lane 15.8% -> 0.0%
                                      (its absolute bound restated 5.0 -> 1.35; corner-now reads 1.854)

**route-drive now carries the page's parked pool, and that answers #128's question.** The budget gate
stopped twice in both #128 runs at course indices 635 and 654, against parked cars on the outside of
2.6-3.2 m corners, and route-drive could not see it because it had no parked cars. With the pool, the
SHIPPED course reproduces the gate's own contact sites — 1,929 parked-contact steps and 6 stuck-nudges
at indices 339, 367, 634-635 and 654 — and #61's course reads 0 contacts and 0 nudges over three laps,
1014.9 s at 34.2 km/h, worst 2.49 m off the line (1012.3 s, 34.8 km/h, 4.35 m before #61, without the
pool). Over 194 seeded legs with walls, props and parked cars solid: arrived 188 -> 191, charged
impacts 12 -> 9, parked-contact steps 22,697 -> 2,473. Each term ALONE was worse than both: the window
fix alone 20 charged impacts, the fillet alone 29.

**And a rule beyond the brief, in `followPath`: a cusp ahead is driven to, not reversed from.** The
honest radius reading brought the car slowly into abort-cost's in-place reversal, where it then circled
1.5 m short until the 240 s cap — a stall already present at HEAD on 4 of the 194 legs and for 183 s at
wreck-cost's vertex-719 hairpin. Byte-identical on a path without a cusp (route-drive, lane-keep and
shunt-rate). abort-cost shakedown 69.0 -> 70.9 s; wreck-cost vertex 719 236.5 -> 81.1 s, garage p50
81.6 -> 73.0 s, 12 of 12 routes arrive; speed-limit's follower share 46.2% -> 58.2% (one of its three
routes is that hairpin, where the car stood for 54.3 of its 60 s).

**One check split rather than loosened.** reaction-test's "no lane point puts the car's centre on the
pavement" reads 0 of 1,918 off the fillets, as strict as before, and 9 of 86 points 0.01-0.15 m past
the road ribbon ON them, at four alley corners where no arc the car can drive fits inside the ribbon:
bound 0.30 m, with a fillet sized for 26 km/h as the KNOWN-BAD (0.64) and `filletR: 0` as the control.

Gates: roadpath-test 125 -> 153, route-drive 25 -> 26, reaction-test 183 -> 187, lane-keep 10 -> 11.
`mutation-sweep`, seven rows each run alone: `fillet-off`, `fillet-right-hold`, `fillet-window-old`,
`fillet-merge-off`, `fillet-clear-off` (MISSED until a district clearance-ladder check went in),
`cusp-reaim` and `cusp-any-behind`, all caught.

**The gate's full lap, measured afterwards (2026-10-22, `docs/drive-traffic-61b.json`).** The builder's
run hit its own 1,500 s wall clock half a lap in (1,595 of 3,218 m in 159.1 s of sim, where #128's run
covered the same stretch in 163.1 s), so `drive-through` took `DRIVE_CAP_S` (ea7d005) and the lap was run
whole at 4,200 s on a box at load 9. One lap, 3,169 m in 377.7 s of sim, **0 stuck-teleports where both
of #128's runs stopped at 635 and 654**, 0 applied impacts, 0 parked contacts. The only contacts are
248 free frames against traffic in three episodes (indices 333, 438, 447; worst 0.99 m/s; the longest
9.8 s at 33 km/h beside a car at (317, -342)), and one 7.7 s hold behind the fleet; worst 1.79 m off the
course. Against the #64 baseline's 295.5 s the lap is slower, and that is #128's corner speeds, not
#61: the half-lap above matched #128's pace. The gate read FAIL on chunk stall, 43.4 ms, with the jitter
probe measuring 32.5 ms of preemption beside it: contention, which CLAUDE.md records as the one thing
that metric cannot be read through. Triangles p95 929,986 against the 1.4M warn.

**Not measured, and what stands on it.** damage-live
is restated (tour 818 -> 803 points) and not run. abort-cost, wreck-cost and speed-limit build their graph
without walls, so their fillets are not clearance-limited. #131's 120-degree turn limit was not
re-derived now that a cusp is driveable. And on a merged corner that cannot be rounded, the per-corner
`clearLimited` flag reads true when the cause was its legs; the category counts are right.

### #129 FIXED — a route that opened behind a moving car is the last resort now, and where every route turns round the harness stops first
**What shipped.** `RoadGraph.path` takes the car's `heading` and `speed`, and for a car at or above
1.0 m/s (src/wanted.js's SCENE_STOP_MS) it prefers any of its four start/end combinations that does
not TURN ROUND — open behind the nose, or double back along the edge the car is on, which is what a
route to a dead end does — and the shortest within each class. A preference, not a penalty, so there
is no number in it. When every combination turns round it says so (`turnsBack`), and playtest's
`driveTo` brakes to a stop first, because followPath's three-point turn was traced from a standstill
and works there. A caller that passes no heading is routed exactly as before; the HUD's line is one.

**Measured.** Over 1,415 chained random legs arriving along each path's own last segment, routed
blind, 894 opened behind the car (63.2%); with the heading 225, and those 225 are routes no
alternative avoids — dead-end 2.8 m alleys and one-way streets. What it costs where it chose
differently: p50 +37 m, p90 +171, max +742. And on the follower, 60 such legs driven by `driveTo`
arriving at 11 m/s with no fleet:

                                      arrived   wrecked   applied wall hits   timeouts
    a route opens ahead      blind       19         8            40              3
                             heading     22         1             9              7
    no route opens ahead     blind       15        14            57              1
                             heading     27         0             8              3

Leg 7 itself opens at cos −1.00 to the nose blind and +0.88 with the heading, for 3 m more route.
**The timeouts went UP, 4 → 10, and that is #131, not this:** the forward routes reach junctions the
blind ones avoided, and one of them turns 121 degrees into the 2.8 m alley of #128.

The first version of the doubling-back term compared `r.edges[0] === a.edge`, and a route's edges
are `{ e, forward }` OBJECTS, so it never fired — the leg it was written for still timed out, and
the trace said so before any table did. Gates: `roadpath-test` §6c (5 checks) and
`mutation-sweep`'s `path-uturn` and `path-spur`.

#### THE ORIGINAL RECORD
### #129 OPEN — a path that starts behind a moving car: the follower circles forward 44 m off its line into a building
Found as the whole of `ROUTE_LANE_M`'s re-run wall column (#127), which it had made unreadable: in
the sweep's no-fleet control, 18 legs per offset, every applied wall impact was ONE site, at every
offset including the centreline. Leg 7 of the district's route, chained at speed in playtest's `driveTo`: leg 6 arrives at
(208.5, −381.4) doing 11 m/s heading −z, and leg 7's path starts up service alley edge 574 heading +z.
Traced at 30 Hz:

    t+0.0 - 1.1 s   the three-point-turn rule fires: reverse throttle, i.e. braking, 11.0 -> 2.7 m/s
    t+1.3 s         reqRadius has grown past 0.95 R_min(v), so it COMMITS FORWARD on full lock
    t+1.3 - 9.6 s   a ~22 m circle, off the line 9.5 -> 44.0 m, out of the street
    t+9.75 s        dv 11.42 into a wall at (167.5, −368.6), 41 m off the line, then pinned there

followPath's comment says its rule was traced "both times a `driveTo` from a standstill", and from
rest it works. At speed the reverse is a brake, the car comes to rest pointing the wrong way, and
by then the forward circle looks achievable to a test that cannot see the street is 6 m wide. Every
harness that chains `driveTo` legs meets it wherever a path opens behind the car. Two levers, neither
tried: `driveTo` arriving at rest, or the turn rule preferring the reverse whenever the forward
circle does not fit the corridor.

### #130 FIXED (the cloud) — the glazing is exempt from the screen-space AO; the torso is unsettled, and the leak on everything else is the range check's

**The reported cloud reproduces, off the committed frames and then on a purpose-built page.** The dusk
box the reviewer quoted, (218-250, 628-660), reads 0.0570 linear in `cab31-cfix1-corridor-dusk` and
0.1389 / 0.1427 in the other two arms, which is their 0.057 against 0.139; at 3x the pedestrian is
standing IN FRONT of the car's corner, between camera and windscreen, and the dark haze spreads from
their outline onto the glass. That is the AO's depth-step leak: the range check is
`smoothstep(0, 1, radius / dz)`, and at the shipped radius 0.6 m with `aoRangeScale` 0 it still passes
35% of an occluder 1.5 m proud of the surface, which the 8.5 exponent turns into a halo.

`tools/glass-ao.html`: one fleet car and the player's car through the real PostStack and the real
materials, and a pedestrian-sized block 1.5 m in front of the windscreen, five arms off one page:

    glass, over AO-off, by distance from the block's outline
                 0-8 px   8-16    16-32   32-64      with no block
    before        0.488   0.702   0.944   1.000      1.000
    after         1.000   1.000   1.000   1.000      1.000

    paint beside the same block, before and after   0.708 0.869 0.858 0.979   (no block 0.989)

**The fix is the glass, not the estimator.** Nothing a pane sends is ambient light it could be
occluded from — it is the environment's reflection (gained x6 by `uGlassEnvExtra`) and the picture of
what is behind it (the cabin, and the street through the far window) — so the glazing tags itself
fully exempt through #114's alpha tag, the way an emitter does, in BOTH car materials (the fleet's by
the same pack-alpha test the cabin and the environment gain use; the player's panes are their own
material, every texel glass). The tag is read back through the composite's own `debugEmitShare`: every
glass pixel 0 -> 1, the player's 1,139 too, and paint, block and ground 0 in both.

**What it does not fix, on purpose.** The paint beside the block is darkened to 0.708 by the same leak,
and so is anything else with a nearer object standing in front of it — that is the estimator, and its
lever is `aoRangeScale`, which every contact shadow in the district is priced against (src/post.js's
own table shows it moving the seam the wrong way; its price on the protected metrics was never taken).
A different round. And the glazing loses whatever AO it had in its own creases: 12 glass pixels on the
page, at a pillar, 0.554 -> 1.000.

**The torso is unsettled.** The noon "person inside the car", (12,18,25) over a rear screen, is a
pedestrian whose silhouette overlaps the screen; from the PNG alone it is either somebody standing at
the car's rear corner, correctly drawn in front of the glass, or a depth fault, and only the depth
buffer can say which. The glass is opaque by design (its far window is the environment, not the
scene), so a pedestrian BEYOND the car cannot show through it.

Gated by `glass-ao` (11 checks, selftest 15 with the build before #130 as the first known-bad);
`mutation-sweep`'s `glass-ao-off`, `glass-ao-fleet-seam`, `glass-ao-player-seam` and
`glass-ao-whole-car`.

**Blind review, 2026-10-19: preferred in both pairs that isolate it.** On the glass-ao page (4/5) the
other build's windscreen "darkens in a gradient toward the block's edge... B/A falls to 0.46-0.58 at
x~800 and 0.26 at (800,472)", "a reflection of the block would be sharp-edged, not a gradient". In
blade-noon the same reviewer independently found it on four street cars' windscreens behind
pedestrians (B/A 1.31-1.69 beside a head) and called the darkening "an artifact". One thing reads the
other way and is worth having. Without the AO on the glass, window BASES are no longer darkened, and
the reviewer half-preferred the darker base in two pairs because "real rear windows have a black frit
band and parcel shelf exactly there". So the AO had been faking a frit band, and the glazing has no real
one. That is a feature, not a reason to put the leak back (#125).

#### #130 (as filed)
Reported by three blind reviewers in two rounds, in both arms every time, so independent of what each
round changed. Cabin v3's: a pedestrian behind the near-left car is drawn over its windscreen "with
none of the glass's reflection" and "a dark halo onto the glass", 12-38 where the glass reads about
110-154. Cabin v3.1's, once per build: at corridor dusk a pedestrian at the foreground car's front
corner darkens the windscreen beside them "in a soft cloud" — 0.057 linear at (218-250, 628-660)
against 0.139 with nobody there, 2.4x darker, fading over about 60 px, with a light fringe round the
shoulder — and at corridor noon a torso over the right near car's rear screen reads solid navy
(12,18,25) where that glass reads (116,140,173), "a person inside the car". The shape — dark where
the glass should still be reflecting, fading with distance from the edge — is what a screen-space
occlusion term does at the depth step between a pane and what stands behind it, which would make it
the same family as #114 and #115. Not measured: the first reading is the AO buffer over one such pane
with the pedestrian present and absent.

### #131 FIXED — the router does not route through a turn the car cannot make from a standstill, unless nothing else reaches
**Measured first, by driving every turn the graph offers.** 2,294 directed junction turns; for each,
the course `path()` would build through it (lane offset, smoothing) from 40 m before the junction to
40 m after, driven by the shipped follower from rest with the walls solid:

    |deflection|    completed in 60 s
        < 120 deg      674 of 674
      120 - 130         29 of 30
      130 - 140         14 of 20
      140 - 150          4 of 14
      150 - 180          9 of 18

Every failure the same: no contact, two thirds of a minute in reverse, cycling at the mouth. The
deflection is read off each edge's own end segment, at the junction; over 5 or 10 m of each edge the
boundary is the same, over 20 m it smears (two failures at 110 and 119). So `TURN_LIMIT_RAD` is
120 degrees, read off the data — the deflection below which the car never fails from a standstill.

**The router is a search over LINKS now** (`RoadGraph.route`), because the cost of leaving a junction
depends on how it was entered. A turn at or over the limit is not taken; when nothing under it
reaches, the unlimited route comes back flagged `hairpin` — a preference, never a refusal. It took
three more things to make the limit mean what it says:

- **the route's two ENDS are turns too**: `path()` passes the direction its walk along the start edge
  arrives in and the one its walk along the target edge leaves in, and `tour()` passes each leg the
  last one's. Without them two legs in thirty still failed at the target.
- **the route of no edges is a turn too**, and #131's own example was one: from a point on 33 to a
  point on 350, the shortest route has no edges — the walk in and the walk out meet at vertex 95,
  139 degrees apart — and `route` returned before pricing it. Over the limit it is now the shortest
  loop round the block that arrives back the right way: 226 m against 52, and the follower arrives
  in 24.8 s where through the hairpin it times out at 240.
- **`path()` prefers a candidate that took no hairpin before comparing lengths**, one rung below
  #129's "opens behind" preference.

    387 seeded legs   29 change; median +8.1% length (p90 +33%)
                      the follower arrives on 28 of the 29, against 11 on the unlimited routes
    the tour          unchanged: 818 points, 88 contacts, byte-identical drive
    path() cost       p50 3.1 ms, max 17.7 over 60 random paths, against 5.2 / 19.8 for the old
                      vertex search — on a binary heap, because the first link search scanned for
                      its minimum and ran p50 19.9 / max 142.7, a visible hitch when the HUD replans

**The one leg that regresses is not the router's.** 190 -> 489 arrives on the unlimited route and not
on the limited one, whose new path turns 114.6 degrees at vertex 106 (208 -> 35). That turn completes
from rest in 12.1 s; the car reaches it at 76 km/h, brakes in a straight line, arrives slow but
placed for a corner tighter than its turning circle, and falls into the reversing cycle. Recorded
under #128.

`roadpath-test` §6d (5 checks): no limited route turns 120 degrees or more over 193 random pairs (by
the gate's own arithmetic, not `RoadGraph.turn`), the unlimited search does on 8, nothing is
refused, and the reported turn goes round the block and arrives where the hairpin times out. §6c's
"no route ahead" subject moved to a real dead end, because the old one only looked like one: the
turn-limited router finds edge 87 out of it, 711 m, arriving in 41.4 s at dv 0. Five `mutation-sweep`
rows, `route-turn-off`, `route-no-fallback`, `route-zero-edge`, `route-ends-blind` and
`route-hairpin-equal`.

#### THE ORIGINAL RECORD
### #131 OPEN — the router takes turns the car cannot make: 121 degrees from a 6.6 m road into a 2.8 m alley, and the follower cycles at the mouth for the whole timeout
Found as #129's timeouts. The route from (13, −13) to (66, −164) turns −121 degrees at course index 37,
from edge 33 (6.6 m, tertiary) into edge 350 (2.8 m, service — the alley of #128), and the follower
arrives at (−88, −117) at 0.5 m/s and spends the remaining 200 s of a 240 s timeout reversing and
re-entering: off its line 3-7 m, never past index 36, never 'wedged' because each cycle moves it
more than STUCK_M. The router is a vertex Dijkstra over edge length and has no turn cost, so a
hairpin into an alley is as good as a straight. Of the seven timeouts in #129's first set, the
trapped cars sit at five places, two of them twice — (−86, −111) and (−652, −76) — so it is a
handful of junctions rather than a rate. The lever is a turn cost, which needs an edge-based
search (the cost of leaving a vertex depends on how it was entered); not tried.


### #132 FIXED — the lamps, the signal masts, the utility poles and the street signs stood in front of the kerb
Found by #126 part 2's first drive among solid furniture: the route follower hit a signal mast on
every lap, and the mast was 3.0 m in front of the corner kerb it should have stood behind. Censused
against the face the streamer draws (`planKerbs`, the face at `panOuter` past each run's anchor):

    lamp posts       472 of 543 in front of the face, every one at -1.10 m: district/main.js's w/2 + 1.4
    signal masts     199 of 237: 108 at -1.15 (w/2 + 1.35), the rest up to 3.8 m out in a junction
    utility poles     84 of 140 at -1.00 (w/2 + 1.5), on the r = 5 streets that are kerbed
    sign posts       every stop, one-way and parking plate (w/2 + 1.1, 1.3) and the corner blades
    pavement props   about 250 — bollards, meters, bins, trees — at corners and run ends

`src/kerb.js` widened every kerbed street by 2.74 m and its header said "every lamp, bin, bench,
planter and signal still stands on the flat pad". That was true of the furniture's kerb ROW, which
stands on STATION_LINE and was moved with the kerb, and of nothing placed anywhere else; the same
header noted that the sign posts now stood in its parking lane and called them "a post in the
ground". Nothing could fail on it, because nothing collided with a lamp — CLAUDE.md's "a surface that
moves takes everything positioned against it", the crowd's lesson in #121, for the furniture.

**The fix is one question asked of the drawn kerb**, `KerbFace` in src/kerb.js: how far a point is
behind the face nearest it, and a footprint's points moved out until each clears the back chamfer of
the face nearest IT. Every placer asks it: the lamps (their loop moved out of district/main.js into
`placeStreetLamps`, so the dress pass, the crowd and every offline gate stand the page's posts), the
masts (their arm grows by however far the mast moved off its own carriageway, so the heads hang where
they did), the utility poles and their spans, the four kinds of sign post, and a guard in the dress
pass's `emit` that refuses any other prop whose emitted footprint centres in front of the face. The
host builds the face ONCE, from the streamer's own plan, so what every placer measures is the kerb on
screen.

    lamps          543 -> 509   441 moved behind the kerb, 34 with no room (a building, or two faces)
    signal masts   237 -> 233
    utility poles  140 -> 140   and their spans 46 -> 49
    sign posts     523 moved, 15 with no room (blades 114 -> 110, stops 111 -> 109, parking 260 -> 256)
    props          8,214 -> 7,889; the guard refused 249 standing in the road
    prop triangles 327,414 -> 312,707, district-wide (resident share ~40%, x1.28: under 8k of gate units)
    parking slots  2,280 -> 2,568: the "lampClearance < 3.2" rule existed because the lamp line ran
                   through the parking lane; it is a body-overlap test now, which no post behind a
                   kerb can fail
    rigid solids   2,896 -> 2,728

**Three wrong versions of the footprint, each found by the gate.** A radius of the footing's
half-width left 64 corner masts' footing corners on the back chamfer, because a footing is square to
its approach and not to a corner return. Its corner radius (x1.41) refused the 23 masts on divided
roads' medians, where two faces 1.21 m apart hold a footing turned square to both with 0.065 m to
spare. And a centre pushed clear of face A stood its corner 0.18 m in front of face B. So a footprint
is POINTS, each against the face nearest it (`behindPoints`; a round post is its rim). And the
query's reach was 4 m, picked: a mast 4.08 m in front of a corner return, on the asphalt the return
rounds off, read as having no kerb at all. A perpendicular corner's apron runs 5.4 m out; it is 8.

**Gate: `tools/kerb-stand.mjs`** (9 checks, 1 s, selftest 5): every lamp, mast, utility pole and sign
post with its whole footprint behind the back chamfer — a footing measured by its own emitted points
(`auditFoot`), because a world-axis box reads a square at 45 degrees as 1.41x itself — and every
other prop with its centre behind the face. Its classifier is its own, not `KerbFace`, which is the
placers'; the selftest pins it on synthetic faces, including the corner-vertex case an unclamped
projection gets wrong, and its KNOWN-BAD replays the old lamp line from the recorded expression: 475
of 477 kerbed posts in front. `mutation-sweep` has eight rows, one per placer, the guard and the query.
reaction-test's crowd now walks round the lamps (183 checks), and route-drive drives among them.

**Not done:** the 206 gullies sit 0.34 m inside the travelled way, placed against the old ribbon-edge
kerb, where the gutter they drain is 2.0-2.5 m further out. Moving them into the pan needs the pan's
13% fall under a flat grate, so it is recorded here rather than widened into this change. And a lamp's
head moved out with its post, over the parking lane rather than the travelled way — a change to the
night street that only a capture can judge.

**Blind review: the shipped build preferred in all four pairs, and the grouping recovered from the
data.** Two trees (e5e812e against 1e64f4d, one arm, corridor and fivepoints, noon and night), set
`k132b-cdrv0` / `k132-cdrv0`, scrambled per pair. The reviewer preferred the after frame at
corridor-noon (confidence 4), corridor-night (4), fivepoints-noon (5) and fivepoints-night (4), and put
the four after frames together by two quantities that agree: the ground under each base — 13 of 15
before-build bases on mostly asphalt, 7 of 9 after-build bases on mostly brick — and the base's
signed offset from the kerb line, -0.05 to -0.69 of a camera height in front against -0.06 to +2.2
behind, with every matched item 0.55-1.02 further into the road in the before build. Frames, key
and audits are committed (`docs/shots/k132*-cdrv0-*`, `docs/k132-audits.json`).

**Three of its "still wrong in the shipped build" findings were checked and two are its instrument.**
Projecting the shipped positions through the hero camera (fov 55, 1600x900, the framing's own pose):

    "the P sign stands mid-footway, 1.44 u behind the kerb"    the sign is at o 0.36 m — the back
        chamfer plus its post, as designed — and its base projects to (437, 658); the reviewer read
        the base at (438, 604), 54 px up the post, which is where 1.44 u comes from
    "a portal post at the back of the footway against the shops"   nothing placed stands there but a
        cafe's menu case (o 5.16); the nearest mast, (176.6, -156.9), is at o 0.54 and projects 14 px
        lower than the base the reviewer took
    "base plates oversized, overhanging the kerb stone"   the plinth is the 0.6 m square the
        footprint is settled with (SIGNAL_FOOT_HALF), and at 6x it abuts the back chamfer rather than
        crossing it — kerb-stand's nine-point footprint rule. Its size is a style call, not #132

The reviewer's observations were right about what is in the frame; what failed was reading a base
that is hidden, which this file already records for the ground-contact metric ("a prop 46 m out is ~2
pixels of ground contact"). The third finding is real and is not this change: see #135-#137, which
are what the review's "a light with no fixture" and "almost no street lighting as a system" turned
out to be. And its "clouds moved between the paired captures" is the harness: each tree froze the deck
at its own load time (17.945 s and 30.662 s), so a two-tree pair carried 12.7 s of drift — hero-shots
pins one time now.

### #138 OPEN, aoThickness 0.6 REFUSED BY A SECOND BLIND REVIEW — the AO's depth-step leak darkens anything standing behind something nearer, and #130 only took the glass out
(aoThickness 0.6 was built on aorange-138; its first blind review split 2-2 and found #141 underneath; the
second, with #141 under it, preferred the OLD AO in all eight pairs. See #141's 2026-11-03 review.)
Found by #130's page, `tools/glass-ao.html`, in the arm #130 does not touch. A pedestrian-sized block
1.5 m in front of a car darkens the car's PAINT beside its outline to 0.708 of AO-off (0-8 px), 0.869
(8-16) and 0.858 (16-32), against 0.989 with no block — the same cloud the reviewers saw on the glass,
on a bonnet, and at a 1600 x 1000 render it is a plain dark smudge beside the block. The mechanism is
the range check, `smoothstep(0, 1, rs / dz)` with `rs = radius = 0.6 m` at `aoRangeScale` 0: it passes
35% of an occluder 1.5 m proud and 10% of one 3 m proud, and pow(ao, 8.5) turns a few such hits into
a halo round every silhouette that stands in front of a lit surface — people, posts, cars against
walls. The lever exists (`aoRangeScale`, or a hard cut past 2 rs) and src/post.js's own table shows
what it did to the seam (the wrong way, by a little); its price on the protected metrics — foot
contact, the parked-car umbra and its edge, prop contact, the window reveal, the halo extinction —
has never been taken, and that is the first job: `ao-sweep`, `prop-ground` and `ao-noise --live`,
one page load each, with and without. The page carries the leak's own before and after already, so
a candidate can be checked against it in seconds.

**Another instance, from #145's blind reviewer (2026-11-18), in both arms.** Corridor, the TINSMITH DELI wall
sign at about [1422,530,1437,575]: the wall beside it [1444,530,1456,570] reads 0.150 of the wall further out
[1464,530,1478,570] in linear light at noon and 0.464 at dusk, a dark ring 15-20 px wide round a sign the
reviewer took for about a centimetre proud of the wall. The sign's real depth off the wall was not checked,
and neither was the AO-off frame, so this is the shape of #138's leak and not yet a measurement of it.

### #139 MEASURED — no lamp stands in a palm; the census found a refused tree drawing half of itself
**The census, every lamp against every palm.** It uses each palm's own parameters (`treeParams`),
placed by the frame the dress pass used (`treeSites`). A crown is a sphere of its radius R round the
trunk top; the head 2.2 m out at 7.7 m; the post a vertical line to 8.2 m; the trunk its plan segment,
base to top:

    lamp heads inside a crown          0 of 1,228    nearest 1.62 m outside its radius
    posts through a crown              0
    posts through a trunk              0             nearest 2.39 m clear

The review's posts "up a trunk" were screen overlap at two depths, which it said it could not rule
out ("inferred, not measured in depth"). Its fronds "lit from inside" and brighter than the globe are
#136: a 900 cd light 2-3 m from a crown lights it several times its own globe's luminance. No placer
change.

**What it found instead was the tree placer.** A tree is two emits, the far tier (`tree`: trunk,
even fronds) and the near tier (`treeDetail`: odd fronds, boot plates), and each was judged against
the kerb face on its OWN footprint:

    trees planted                          261
    refused by the kerb face                16
      ...whose near half drew anyway         5    odd fronds and boot plates, no trunk under them
    accepted trees whose near half was refused   1
    counted in treeSpecies                 261    (245 stand)

`_plantTree` makes the halves one verdict: the near half is emitted only for a tree that stands, and
inherits its verdict. The species are counted from what stands (245: sabal 130, queen 104, oak 11).
Each standing tree's key and frame are kept, and its halves' identity rides on the audit record.
kerb-stand 21 -> 25 checks:
- the crown census, with a palm planted 0.8 m from a lamp post as its KNOWN-BAD;
- the halves paired by identity. Pairing by footprint within 1.5 m read two oaks as orphans: an oak's
  near half is its canopy, whose lowest point is 2-3 m up and 1.8-2.0 m off its pit;
- the species against what stands.

A tree's near half is no longer tallied as a pavement prop. mutation-sweep rows: `tree-halves-split`
and `tree-species-refused`, both caught by kerb-stand.

#### #139 (as filed)
### #139 OPEN — the new lamps stand in palms: a post up a trunk, a globe inside a crown
From #135/#137's blind review, new build only. At corridor dusk a lamp post runs up the left palm's
trunk at x 683-688 to the same base row. A far post's arm crosses another palm's trunk, and a globe sits
inside that palm's crown. At night the post in the palm "lights the fronds from inside": mean 0.161, p90
0.52 against 0.009 in the other build. A crown edge reads p50 0.81, brighter than the nearest globe's
peak of 0.67.

**The mechanism, from the placer's own numbers. NOT yet a census.** A street tree is kept 3.4 m from
the nearest lamp POST at its base (`lampClearance(st.treeX, st.treeZ) >= 3.4`). A palm's crown centre
sways up to `PALM_SWAY_CAP` 1.15 m off that base, and its radius reaches `PALM_CROWN_CAP` 3.55 m (queen)
or 2.90 m (sabal), with the crown at 5.5-12.6 m of trunk where the lamp head is at 7.7 m and 2.2 m out
from its post. So the test the placer runs can pass with the crown overlapping the post by up to 1.3 m,
and the head inside it. #137 more than doubled the lamps, 509 -> 1,228, which is why the review saw it
now.

The measurement: per lamp, the head's and the post's distance from every palm's crown centre at height,
against that palm's R. Then the fix belongs in the placer: a palm keeps its CROWN clear of a lamp's head
and post, and the clearance must not be the base distance.

### #140 FIXED AND PREFERRED BLIND, 6 OF 6 (merged 86b4799) — the globe is a ray-cast sphere on a two-triangle card: round at every distance, -88,416 of the gate's units, and the shadow it throws is kept

`src/streetfurniture.js` draws each globe as a camera-facing card — `buildGlobeCards`, two triangles a
globe with every corner AT the centre and the radius in a `lampGlobe` attribute — and `patchGlobeImpostor`
turns the card into the sphere: the vertex shader moves the corners out to cover the sphere's silhouette
cone (`r d / sqrt(d^2 - r^2)` in the plane through the centre, across the eye ray), the fragment shader
intersects its own ray with the sphere, discards a miss, and writes the hit's normal and its depth. The
sun's pass casts the cards through `globeDepthMaterial`, an instanced `customDepthMaterial` after
`src/pedestrians.js`'s, with `shadowSide = DoubleSide`, so the shadow is the disc a sphere throws. The
globes' centres and radii are one table, `LAMP_GLOBES`, which the buffer carries and everything reads back.

**Step 1, measured before changing anything** — the reviewer's globe found in the district (lamp #171's
outer globe at fivepoints: 19.77 m, 34.7 degrees off the lens axis, at (147.8, 197.8) where the review
boxed (134,183)-(163,212)), and on a purpose-built page (`tools/globe-round.html`: two of the district's
own lamps through the hero cameras that saw them, the real `headMat`, PostStack at night). The OUTLINE is
an 8x mask of the head mesh alone through the district camera, read in the ANGULAR frame (a gnomonic
projection about the centre ray, where a sphere's outline is exactly a circle of radius tan(asin(r/d)));
read in screen pixels instead, an exact sphere 35 degrees off axis is an ellipse x1.22 long and reads 19%
out of round, which is the instrument's own known-bad. The second protocol is the convex hull of the
globe's own vertices projected the same way, and the two agree to 0.01 of the radius at every globe:

    district, BEFORE (4448dd7)     dist    on screen        outline from round    hull of the vertices
    fivepoints #171 outer        19.8 m   15.5 x 18.9 px      0.290 = 4.50 px      7 sides, 4.52 px
    fivepoints #831 inner        19.7 m   11.8 x 12.3 px      0.235 = 2.77 px      7 sides, 2.77 px
    fivepoints #831 outer        22.8 m   11.5 x 11.8 px      0.228 = 2.61 px      7 sides, 2.57 px
    fivepoints #837 outer        28.5 m   11.1 x 13.8 px      0.180 = 1.99 px      6 sides, 2.02 px
    corridor   #283 outer        22.5 m    9.9 x 10.3 px      0.215 = 2.14 px      7 sides, 2.14 px
    corridor   #284 outer        43.9 m    4.9 x  5.0 px      0.260 = 1.28 px      7 sides, 1.29 px

So the reviewer's globe sits 4.5 px off round, a 7-gon; the offline estimate in the record below (3.6 px at
p50, 4.3 at max, for a 29 px globe) was the right size of thing. The globe's SIZE is wrong too: the facets'
outline fits a circle of 0.877-0.885 of the radius typed into them, the polygon being inscribed.

The noon shadow the entry called "under a pixel" — the frame with the head mesh casting against the same
frame with `heads.castShadow` false, nothing else moved, through the hero cameras:

    fivepoints  #831 inner at 17.0 m    259 px of road (48 x 8 box), darkening peak 0.60, mean 0.19
                #831 outer at 20.1 m     91 px          (36 x 4),                  0.40,      0.16
    corridor    #283 outer at 19.6 m    113 px          (31 x 5),                  0.72,      0.21

So "out of the sun map" would have deleted a shadow a player can see, and it is not taken.

**The levers, one at a time, on the page** (the reviewer's camera; every other camera in the gate's table):

    lever                      head tris    colour     gate units   outline at     noon shading   noon shadow
                               a lamp       x1,228     at x2.00     #171           p95 vs a       area vs a
                                                                                    96x64 sphere   sphere's
    the 20 facets (before)         40            0           0      4.50 px          100%           x0.674
    Icosahedron(1), 80 a globe    160     +147,360    +294,720      1.02 px           13%           x0.928
    facets out of the sun map      40            0     -49,120      4.50 px          100%           none
    the impostor (shipped)          4      -44,208     -88,416      0.13 px          0.8%           x1.001
    96x64 sphere (reference)   24,192                               0.12 px            -            x0.999

The impostor is the only lever that is round, cheaper, and keeps the shadow; it reads the same as the
24,192-triangle reference sphere at every camera (0.12-0.13 px, which is the mask's own resolution), its
fitted size is 0.999-1.001 of the radius, its depth is within 3.3 mm of the sphere's front over every
globe pixel (8.4 mm at the worst camera; a card through the centre is 21-25 cm off, which is what the AO,
the fog and the bracket would meet without `gl_FragDepth`), and its shading under the noon sun matches the
reference to 0.8% at p95 (the facets 100-431%, the icosphere 13-45%). At night the globe is emissive and
every arm's shading agrees to 0.000; the outline is the only difference left, and it is the one the
reviewer saw.

**What the impostor costs that the reference does not: its edge is not anti-aliased.** A `discard` edge is
one coverage decision a pixel, where the 4x MSAA a mesh gets resolves four. Read off the drawn scene target
at night with the globe alone, native resolution: the shipped globe's edge departs from round by 0.86 px,
the 96x64 sphere's by 0.45 px, the facets' by 4.45 px. Alpha-to-coverage would buy it back and is
incompatible with #114's emit tag, which the material's alpha carries and which needs it opaque. Gated at a
pixel, priced here, and not chased.

**#136's luminance: the LEVEL is restated, not the luminance. 1/30 -> 1/22.6.** The level is a fraction of
the physical luminance, `I / (S / 4)`, and the sphere's mean projected area is pi 0.25^2 = 0.1963 m2
against the facets' 0.1480, so the physical luminance falls from 3,944.7 to 2,973.3 nits. Held at 1/30 —
which holds the INTEGRATED output, luminance x area — the globe draws 99.1 nits, and globe-level measured
what that undoes:

    level     nits    facade lobe at 15 m    glare / globe radius at 58 m   (bound x3.0)
    1/30      99.1         x1.027 FAILS              2.29
    1/29.2   101.8         x1.000                     2.30      the minimum that orders it
    1/22.6   131.6         x0.774                     2.80      shipped: 30 x 0.1480 / 0.1963 = 22.6
    1/20     148.7         x0.68                      2.93
    1/18     165.2         x0.62                      3.06 FAILS

#136 chose its level on a PER-PIXEL comparison — the facade cell's lobe against the globe's own pixels —
and the lobe is the light's and the wall's, whatever shape the globe is. So the luminance #136 decided is
kept, with its 29% to spare, and the halo grows from 2.70 radii (the facets at 131.5 nits) to 2.80 of a
globe that is now 15% bigger on screen, inside #136's bound. The price is the flux: x1.33 the facets', 4.4%
of physical where it was 3.3%. Restated in the same commit (8f183aa): globe-level's page reads the area off
either kind of buffer (`globeArea` in `tools/globe-math.mjs`), its fixture is re-recorded and its typed-area
known-bad turned round; globe-order reads `globeArea`; boot-check's globe arm; three mutation rows.

**The district, AFTER** (`tools/globe-round.mjs --district` at 1e0aa20, the same instrument, the same
eight globes picked the same way, every hour):

    outline from round, 8x mask       BEFORE (4448dd7)          AFTER
    fivepoints #171 outer             4.50 px, size 0.877       0.13 px, size 1.000     the reviewer's
    fivepoints #831 inner             2.77 px, 0.882            0.12 px, 1.000
    fivepoints #831 outer             2.61 px, 0.884            0.13 px, 1.000
    fivepoints #837 outer             1.99 px, 0.885            0.14 px, 1.000
    corridor   #283 outer             2.14 px, 0.882            0.14 px, 1.000
    corridor   #283 inner             1.54 px, 0.881            0.13 px, 1.000
    corridor   #284 outer             1.28 px, 0.880            0.13 px, 1.000
    corridor   #284 inner             1.01 px, 0.884            0.13 px, 1.001

What the frame shows, three ways, each only where it can resolve the globe:

- **The scene target as drawn at night** (before the bloom), the reviewer's globe with its bracket in the
  frame: 0.2859 = 4.44 px BEFORE, 0.1021 = 1.59 px AFTER. The page reads the same lamp through the same
  camera at 0.2861 and 0.1019, so the page and the district agree on both builds to 0.0002; with the
  bracket hidden the page reads 0.0551 = 0.86 px, against 0.45 px for the 96x64 sphere (the aliased edge
  above).
- **The displayed dusk frame, read the reviewer's way** (each row's left and right edge, against that
  row's own sky and globe, mapped into the angular frame): #171 3.68 px and a fitted size of 0.873 BEFORE,
  0.71 px and 1.005 AFTER; #837 1.61 px, 0.880 -> 0.75 px, 1.001. Only these two are quoted: at night the
  displayed edge is the bloom's (a disc 1.16-1.31 of the globe in both builds), at noon the sunlit top
  and the shaded underside sit either side of the sky's level so a row reader finds the terminator, and
  in front of a facade or a palm it reads the surround — it puts the shipped corridor sphere 2.6 px out
  of round. That reader is a scratch script, not a gate, for those reasons. The radial frame reader the
  gate uses refuses every one of these district frames (over half its rays leave the globe onto a
  bracket, a frond or a facade) and is quoted only on the page.
- **The noon shadow**, the head mesh casting against not, nothing else moved:

      fivepoints #831 inner at 17.0 m   259 px, 48 x 8, peak 0.60, mean 0.19  ->  357 px, 52 x 10, 0.81, 0.26
      fivepoints #831 outer at 20.1 m    91 px, 36 x 4,       0.40,      0.16  ->  151 px, 41 x 7,  0.55, 0.21
      corridor   #283 outer at 19.6 m   113 px, 31 x 5,       0.72,      0.21  ->  137 px, 38 x 5,  0.82, 0.29

  bigger and darker, as the page's x0.674 -> x1.001 of a sphere's area says it must be. (The run's
  frame-to-frame drift is a max over single texels — 271.6 and 1,896, sun glints — with 128 and 149
  non-finite texels left out; the pieces quoted sit 0.4-4.6 px from where the sun's ray puts each globe.)

The reviewer's globe is 34.7 degrees off the lens axis, so its outline on the screen is an ellipse 1.22
times longer toward the image centre than across. That is a pinhole camera's projection of a sphere — the
facets had it too (15.5 x 18.9 px), and the 96x64 reference draws the identical ellipse — and a reviewer
may read it as an egg. Every roundness figure above is in the angular frame for exactly that reason.

**Gates.** `globe-round` (13 checks, the page; on both lists) and `globe-round --selftest` (14 instrument
checks on synthetic frames, including the screen-space known-bad and a bracket-and-facade frame read only
off the rays that leave onto the sky, and 14 on recorded reports). KNOWN-BAD, live on the page every run:
the 20 facets depart from round by over half a pixel at every camera and by over 3 px at the reviewer's,
their shadow is outside x0.95-x1.05 of a sphere's, a card's own depth is over 10 cm off the sphere's front,
and their noon shading is over 10% off. At a1eb6a3 the offline list ran 46 of 46 green and the rest of
CLAUDE.md's list 18 of 18 (`mutation-sweep --selftest` 19 checks); at 1e0aa20, which changed only the
district mode, `globe-round --selftest` read 28 of 28 again and `boot-check` read
`BOOT: PASS — 118 checks in 1040 s` on its own port, with the price on the live page: `lamp:head` 4,912
triangles (4 a lamp at 1,228), the lamp pool 44,208 where #137 measured 88,416, and the globe drawn at
131.5638 nits against 2,973.3 physical, level 1/22.6 drawn and declared.

**Mutation rows, each run alone** (`mutation-sweep --only`, foreground, tree clean before and after each;
globe-unpatched and globe-no-discard at baee14c, the rest at ff6c764):

    row                     mutation                                         caught by    the first FAIL
    globe-unpatched         the patch dropped: degenerate cards, no globe    globe-level  pixels read 0.000 of the level
                                                                             globe-round  the page's globe is not the module's
    globe-no-discard        a card that never discards: a square             globe-level  glare x3.12 against x3
                                                                             globe-round  THE FIX: 4.60 / 2.95 / ... / 3.74 px
    globe-card-depth        gl_FragDepth taken out: the card's own depth     globe-round  the depth check (see below)
    globe-shadow-depthmat   no customDepthMaterial: nothing casts            globe-round  wiring, +1
    globe-shadow-side       no DoubleSide shadow side: nothing casts         globe-round  shadow x0.000, x0.000
    globe-normal-card       the card's normal: a flat disc under the sun     globe-round  the shading check
    globe-radius-facets     every globe at 0.88 of its radius                globe-level  x1.67 over the minimum level, bound x1.5
                                                                             globe-round  wiring, +4
    globe-level-old         #136's 1.762 nits back                           globe-level  THE FIX, x57.747
    globe-level-physical    level 1, the physical luminance                  globe-level  x29.2 over the minimum level, bound x1.5
    globe-area-typed        the facets' 0.1480 typed for the sphere's area   globe-level  S/4 0.148 module, 0.196 page
    globe-light-uncoloured  the light's candela without its colour           globe-level  the derivation check
    globe-setlit-literal    setLit writes the old literal 2.4                globe-level  the derivation check

Twelve of twelve caught, none missed. Two things the rows found in the gate rather than in the module:

- **globe-card-depth first came back "caught by globe-round(threw)"**, a catch by accident: the page
  built its card known-bad by stripping that same `gl_FragDepth` line and threw when there was nothing to
  strip, so the gate died before its depth check could fail on exactly the build the check is for. The
  strip is unconditional now (ff6c764; a strip that takes nothing out is still caught, by the known-bad's
  own liveness bound) and the row reads "caught by globe-round" on the depth check.
- **globe-level-old's first run also listed globe-round, and that catch was not the row's.** globe-round
  failed its pixels-against-hull check: the 20-facet arm read round at the corridor camera (0.0137, against
  its own hull's 0.215 and its usual 2.13 px). Planted by hand the same mutation passes globe-round with
  that arm at 0.2147, four unmutated runs read the table byte for byte, and the row re-run reads
  "caught by globe-level" alone. So globe-round failed once in about seventeen runs, on its own
  two-protocol check — which is what that check is for, since a mask that reads the wrong thing is exactly
  what it compares the hull against — and the cause is not found. If it recurs, the mask pass is where to
  look: a fresh render target per globe, read straight back, on a page with no await in its loop.

**The captures for the blind review.** `hero-shots`, corridor and fivepoints at noon, dusk and night, no
fleet (`HERO_QUERY=traffic=0`), no crowd (`HERO_PEDS=0`), clouds frozen at 20 s, one job a framing,
`HERO_SETTLE_TIMEOUT` 2,400,000: BEFORE from a detached checkout of 4448dd7 (tag g140b, port 8284), AFTER
from baee14c (tag g140, port 8285), one after the other. Every log opens "cloud deck: frozen at 20s" and
ends rc 0 with three captures and no shot errors. Each pair's audits agree on every field but timings and
the frame counter — draw calls, 83 chunks at 16 near and 67 far, 346 plain and 7 instanced meshes,
exposure — except the triangles, which fall by **exactly 88,416 at every hour in both framings**
(corridor 648,163 -> 559,747 at noon, fivepoints 709,427 -> 621,011 at dusk): the head's 44,208 in the colour
pass and again in the sun's map, which the renderer draws at night as well. So the x2.00 the gate units
assume is the renderer's own count, not an assumption. Moved pixels (over 2 levels): corridor 0.050% at
noon and at dusk, fivepoints 0.20% and 0.19%, the largest pieces on the globes and the noon shadows; 1.3% and
1.9% at night, the glare discs round the globes, which are a sphere's area at the same nits now. The hero
frames register with the district run's to 0.08% of pixels, the largest pieces on the street below the
globes, so the district measurements above are about these frames. `blind-compare` refused the set on its 8%
line — best band 0.05% / 2.16% / 0.05% for corridor dusk / night / noon, 0.25% / 2.08% / 0.28% for
fivepoints — and since one
`--roi` serves every pair and the two framings' globes share none, it was built with `--force`, as #136's
was; the audits above are what say the arms are two builds. Six pairs in `docs/shots/blind/`, the key
beside it as `blind-key-g140b-g140.json`, unread. The tagged frames sit beside the blind directory byte for
byte, so a reviewer should be handed a copy of that directory alone.

**Wrong on the way, in order.**

- The first frame reader read the reviewer's globe at "0.53" in the district: along a ray that leaves the
  globe onto its own bracket, the crossing is the bracket's far edge. A ray is now read only where it
  leaves straight onto the background, and the selftest carries a synthetic bracket-and-facade frame that
  reads 0.3565 the naive way and 0.0468 this way.
- A per-ray local level, written to rescue the district's dusk and noon frames, failed that same synthetic
  frame at 0.1727 against its 0.06 bound. Reverted rather than the bound moved, so the radial reader is
  quoted on the page only.
- The page's first night frame read included the black bracket across the globe's foot; the frame pass
  hides the pole and bracket now and prints the bracketed read beside it.
- A top-down camera on a layer of its own, to photograph the noon shadow, would have stopped every caster:
  three's shadow pass tests a caster's layers against the RENDERING camera's. The camera sits 3 m up,
  under the globes, on the default layer.
- Held at 1/30, which is what holding the integrated output means, `globe-level` failed THE FIX at x1.027
  and its minimum-level check. That failure is the measurement the luminance decision above rests on.
- `globe-level`'s selftest known-bad "a typed sphere area" stopped failing the moment the buffer WAS the
  sphere; it is turned round to the facets' typed 0.1480.
- The district mode read #140's cards as globes of radius 0 m — it found a globe by its vertices' poles,
  and every corner of a card sits at the centre. Caught by reading the code before the AFTER run, not by
  the run (1e0aa20).
- The first district run's shadow drift printed NaN (a few non-finite texels in the scene target); they
  are counted and left out (a1eb6a3).
- My offline runner captured each gate through a pipe and cut `mission-test`'s log 44 lines short of its
  verdict, at rc 0. Run to a file: `MISSION: PASS — 194 checks`.
- To read `mutation-sweep`'s table I ran `node -e "import('./tools/mutation-sweep.mjs')"` — which is the
  CLI with no arguments, a FULL sweep, in the background, while `boot-check` was running from the same
  tree. Stopped after about two and a half minutes; it left its first row's mutation in the tree
  (`src/traffic.js`, `_playerGap`'s reach to 0) and its lock. With no owner alive, the diff read and then
  restored, the lock removed. `boot-check`'s page had loaded its modules at 20:08 and the mutation landed
  at 20:10:44, and boot-check reads no source on the node side, so its PASS stands. CLAUDE.md's "a tool
  that runs its report on IMPORT cannot be built on" was the warning; importing a tool to read its table
  is the same act from the other side.

**Not measured.** `shadow-bill`'s per-subsystem table on this tree; the captures' audits measure the
head's own x2.00 directly (88,416 = 2 x 44,208 at every hour), which is the figure the price needed. The
icosphere and "out of the sun map" only on the page, not in the district. The impostor's aliased edge only
on the page (0.86 px against the reference's 0.45). The displayed frame's outline at noon, at night and in
front of a facade or a palm, for the reasons given above, and the radial reader on any district frame. The
cause of globe-round's one spurious failure. And #142's question, which this does not touch: the globe
draws the nits it drew, so at dusk it still exposes to about 0.07.

**Blind review, 2026-11-04: the round globe preferred in all six pairs** (corridor and fivepoints at noon, dusk
and night, no traffic and no pedestrians, registered; confidence 4, 3, 2 at the corridor and 5, 5, 2 at
fivepoints, the night pairs the weakest because the bloom disc hides the outline). Decoded against
`blind-key-g140b-g140.json`. The reviewer found one change, "one arm has a low-poly globe with a hexagonal
outline and pointed vertices at the top and bottom, the other a round sphere", and measured it the way this
round's gate does, as a harmonic of the silhouette: the 6-fold term of the radius read 0.038-0.052 of the mean
radius on the old globe and 0.002-0.018 on the new, with the 2-fold term (the wide-angle stretch) equal in both.
It saw the area change (x1.21-1.34, the facets inside the true sphere) and took no side on size; the noon
shadows follow it, every differing shadow pixel darker under the round globe; and the night glows match when
read outward from each globe's own edge. Its control boxes were bit-identical at noon and dusk and within one
level at night, and globes and their shadows carried 98.8-100% of the absolute difference in every pair. The
only other change it found was sub-visible noise on one traffic car's wheels at fivepoints (no rotation or
shift reduces it), which does not touch the verdict.

Merged as 86b4799 after the trial merge's offline list (63 of 63, 320 s) and boot-check (118 checks in
967 s, the globe read back at 131.5638 nits against 2,973.3 physical, `lamp:head` 4,912 triangles).

What it found in BOTH arms: a lamp's reflection as a saturated blob with no lamp at the corner of Marrow &
Vine and beside the corridor's pole, which is #136's recorded compromise (the reflection is physical and the
globe is not) and not new; lamps inside tree canopies leaving the leaves round them darker than the canopy
further out (filed as #144); the night glow as a soft ball with no outer tail (recorded under #123); and hard
one-pixel edges throughout, which makes a 1-3 px far globe appear or vanish with its pixel coverage.

#### #140 (as filed)
### #140 OPEN — the lamp globes are icosahedra, and a near one reads as a hexagon
From the same review. At fivepoints dusk the near-left globe at (134,183)-(163,212), 29 px across,
holds its left edge at x 134-135 for 20 rows and its right at x 163 for 15. A globe is 20 triangles,
and #137's report prices a lamp at 72 (pole 20, bracket 12, globes 20 + 20). A subdivision to 80 each
costs 1,228 x 2 x 60 = 147,360 triangles in the colour pass and the same again in the sun's map
(lamps bill x2.00 in their own `street lamps` bucket since f330afa): 294,720 of the gate's units, more
than #137 itself. Cheaper levers, unpriced: globes out of the shadow map (a 0.25 m sphere's shadow is
under a pixel past a few metres), or a camera-facing impostor with a sphere normal, which is 2 triangles
and round at any distance.

**Priced offline (2026-10-25), not built.** The globe is `SphereGeometry(0.25, 5, 3)`, not an
icosahedron, which is why it is 20 triangles. Its silhouette — the convex hull of the projected
vertices, from elevations -10 to 60 degrees at every 6 degrees of azimuth — against a circle:

    globe              tris   hull sides p50   (rmax-rmin)/rmax p50 / max   at a 29 px globe
    Sphere(5,3) today    20         8               0.245 / 0.299             3.6 / 4.3 px
    Icosahedron(1)       80        12               0.055 / 0.066             0.8 / 1.0 px
    Sphere(8,6)          80        16               0.077 / 0.103             1.1 / 1.5 px
    Sphere(12,8)        168        24               0.040 / 0.050             0.6 / 0.7 px

So the reviewer's 29 px globe sits 3.6 px off round, and at 80 triangles an icosphere is the rounder of
the two equal-cost subdivisions. Two globes a lamp, 1,228 lamps, the `street lamps` bucket at x2.00:

    80 a globe                                    colour +147,360   gate +294,720
    today's globes out of the sun map             colour        0   gate  -49,120
    an impostor, 2 a globe, casting a disc        colour  -44,208   gate  -88,416
    an impostor that casts nothing                colour  -44,208   gate  -93,328

**The entry's shadow claim does not survive arithmetic and is not measured**: a 0.25 m globe 7.7 m up
throws a disc about 0.5 m across at noon, which is 15-30 px from 10-20 m, not "under a pixel". A
camera-facing impostor in the sun's pass faces the SUN, so with its own depth material
(`src/pedestrians.js:661` is the precedent for an instanced one) it casts a round shadow for 2 triangles.
Any lever moves `globeMeanArea`, which #136's luminance is derived from (0.148 m2 today against
pi r^2 = 0.196 for a true sphere), so the level has to be restated with it.

### #133 FIXED — the player car's door mirrors were laid on their side, glass outward

Measured off `buildPlayerCar`'s own body buffer, which is the one number the entry asked for: every
glazing-slot triangle on that material is mirror glass (its panes are on `carGlassMaterial`), and the
glass's big face had a normal of **(0.99, 0, 0.16)** on the +x side — outward and a little forward. The
housing was 8.8 cm across and 19.6 cm fore and aft, so the whole mirror was turned through 90 degrees,
and the glass was a closed slab on the housing's OUTBOARD face:

                                     before                   after
    glass a side                     349.1 cm2, 12 tris       139.8 cm2, 2 tris
    projected toward a camera
      beside the car (outboard)      144.2 cm2                0.0
      behind it                      33.4, most of it buried  137.1
      ahead of it                    33.4                     0.0
    outer edge, |x|                  1.085 m                  1.085 m   12 cm past the body's widest point
    body triangles                   2,806                    2,786

The housing is 18 cm wide and 8.8 cm deep now, its outer end swept back by 0.2 rad, and the glass is one
quad 2 mm proud of its back face, toed in toward the cabin — so from beside the car what reads is the
body-coloured housing, and from behind the glass. The outer edge did not move, by construction.

**Gated in `car-detail`**, which already reads the player's plate off the same builder: "the player's
door mirrors show their glass to the back of the car, and none of it to the side" — 0.9 of the area
toward the back (a toe-in up to 26 degrees), 5% to the side (a toe-OUT shows sin(0.2) = 20%), 100 cm2 a
side so a car with no glass cannot pass. Its selftest carries the shipped-before numbers, a wrong-way
toe, no glass and one mirror as known-bads; `mutation-sweep`'s `mirror-sideways` puts the old slab
back and `mirror-toe-out` flips the toe.

**Blind review, 2026-10-19: the new mirror preferred in all four car pairs.** One reviewer, six pairs
scrambled per pair, told nothing about the change. Side-on (cabin noon 3/5, dusk 3/5) it preferred the
build whose mirror reads as "a body-coloured box... no glass": "a real door mirror's glass faces
rearward and is turned toward the driver, so from outboard you see only the housing". The other build's
"framed glass face" was "a small screen facing the camera", which is the defect as filed. From behind
(mirrorback noon 4/5, dusk 3/5) it preferred the build that shows glass, at 0.20-0.28 m of housing
width. The reviewer could not reconcile its own model: "B's mirror shows glass both from behind and
face-on from the side, which a single rear-facing pane can't do". B was a different build in those
pairs, so the per-pair scramble was working as designed. Noted against both builds: the traffic cars'
mirrors are plain cubes with no glass (only the player's car changed), and the new glass reads flat at
0.073-0.077 with no structure.

**The fleet's mirrors: FIXED (008c4bf).** Each traffic, parked and police car's mirror box carries one
glass quad on its back face, 2 mm proud and inset a centimetre, facing straight back (an 11.5-degree toe
on a 9 cm pane is under a pixel at fleet distance). `car-detail` measures it off each shell's buffer,
isolating the mirror glass by position (every corner outboard of 0.94 m; no shell's side glass reaches
past 0.924): 57.6 cm2 a mirror on all three shells, all of it to the back. 1,210 -> 1,214 triangles a
shell, +8 gate units a drawn car. `mutation-sweep`'s `fleet-mirror-bare` caught by car-detail. Preferred
blind in the 2026-10-25 batch review (#125) at confidence 3: the corridor's near-right parked car seen from
behind, the mirror face at 0.079 / 0.055 / 0.006 linear (noon, dusk, night) against the bare box's 0.005 /
0.005 / 0.001. The flat glass is still open.

#### #133 (as filed)
From the driver's re-review (cabin v3.1), both arms: side-on at 11 m, noon, the door mirror at
[731,450,756,465] is a red-framed rectangle holding a sky-over-pavement reflection. A real door
mirror's glass faces BACKWARDS, so from beside the car what reads is the body-coloured housing; a
mirror whose face shows sideways reads as a little window stuck on the door. Seen in
`docs/shots/cabd-cfix0-cabin-noon.png` at 6x. Not measured: the mirror's face normal off the player
car's own buffer (`buildPlayerCar`), which says in one number whether the glass is turned outward.

### #134 FIXED — the street-name blades were blank from one side, and the census could not see a blade at all

`streetBladeAssembly` passed `backRect: bladeBack`, a blank, from when `signPanel`'s default back was
the u-swapped rect and would have MIRRORED the name. That default was fixed long ago — the front's own
rect on the back face reads forwards from behind, which `sign-orient --selftest` has asserted since —
and the blank stayed on. The entry's "check first" question answers itself off that selftest: the
same rect on the back face reads `fwd / fwd`, and a u-swapped one reads mirrored. Note `postSign`'s
own default back is `signBack`, another blank, so dropping the option would not have fixed it; the
blade passes its own name.

**And the instrument that should have seen it could not.** `tools/sign-orient.mjs` censuses lettered
faces by rect, and its TEXT set was the shop atlas only, so the street buffer printed no row — 55
blank blade backs, district-wide, were invisible to the one tool about which way signs face. It also
printed its table and exited 0 whatever it said. Both fixed:

                                     before        after
    lettered blade faces             55            110     for 55 blades planned, owed 110
    blank blade backs                55            0
    mirrored, blades / district-wide 0 / 0         0 / 0

It is a gate now (0.8 s, three checks against the plan's OWN blade count, so a blank back fails — a
classifier that only counted mirrored faces would pass the shipped defect, because a blank is not
text). Its selftest builds the shipped assembly, a blank back and a u-swapped back on two real baked
names; `mutation-sweep`'s `blade-back-blank` is the defect put back. Same triangles: the back face was
always emitted.

**Blind review, 2026-10-19: preferred at 5/5.** "Blank slabs with no legend" against white legends at
about 9:1 to the plate. Two things the reviewer read off the fixed build were real defects in the PLANNER,
fixed in b6eb6f2 and gated by `sign-orient` (6 checks), measured off the emitted faces:

    lettered faces whose blade hangs ACROSS the street it names   216 of 432 -> 0, worst 0 deg
    corner posts naming one street twice (its North/South halves)    4 of 108 -> 0
    faces beside a name change naming the far half                   8 of 18 -> 0 of 10
    blades the gate could see at all                                 55 of 216 -> 216

Names were handed out in the order a junction's edges happened to be listed, while blade i was turned
to yaw + i*pi/2 off the widest arm. `bladePick` now puts the widest road's street on the upper blade and
the most important OTHER street below it, each turned to its own street's arm on the post's corner and
named for that arm's half. Pairing by importance is what removed the doubled posts. The `streetKey`
dedupe added beside it turned out to be a guard this district does not exercise: the plan is
byte-identical without it, so `blade-halves` is an inert row with that measurement. The gate had
been building the module's twelve-name fallback atlas, so it saw 55 of 216 blades; it now bakes the
district's names as the page does. The lower blade's shadowed segment also reads 3-5% of its own lit
face, where the post beside it shades to 26%: still open, not measured beyond the reviewer's read.

**The two blades on one post differ in colour: FIXED (2170431).** The colourway was hashed from each
blade's NAME, so a post took two colours whenever its names hashed apart: 73 of 108 posts. A post now
takes the colourway of its UPPER blade's street (the junction's widest), the lower blade is drawn in it,
and the hash is on `streetKey` so the two halves of a street that changes name are one colour. The atlas
bakes a cell per (name, colourway) the PLAN uses, so the page plans the signage before baking it: 84
cells for the 50 names on a blade, where it baked all 98 names, and the street atlas goes from 1,024 x
1,280 to 1,024 x 1,088. `sign-orient` reads each lettered face's colour off the atlas DRAWING (its canvas
shim records every fill with the colour it painted) and matches faces to posts by position:

    posts carrying two colourways                      0 of 108    each blade in its own street's: 80
    streets heading posts in two colourways            0 of 29     hashed on the name instead: 3
    colourways in use                                  3

Preferred blind in the 2026-10-25 batch review (#125) at confidence 2: both of fivepoints' LEMON blades navy
against plum over green, the reviewer adding that it cannot know the real sign's colour.

Rows: `blade-plate-own` and `blade-plate-name` caught by sign-orient and its selftest; `blade-halves` is
no longer inert, because the halves now split three streets' colour; `blade-back-blank` repointed.
Not reviewed blind.

#### #134 (as filed)
From the same review, both arms: a blade assembly at [1235,85,1495,210], noon, shows two grey-green
faces with no lettering. `appendStreetSignage` draws each blade double-sided with
`backRect: streetRect('misc', 'bladeBack')`, a blank, so from the side the name faces away from the
blade reads as an unpainted plate — and with two blades at right angles there is a whole quadrant
round every corner from which BOTH are blank. A real street-name blade carries the name on both
faces. The lever is the back's rect; the thing to check first is whether a reused name rect comes
out mirrored on the back face.

### #135 FIXED — every lamp's arm hangs over its own carriageway
The yaw is `atan2(nz * side, -nx * side)`: the post stands at `+side * n` from the centreline, so
the road is `-side * n` from it, and the fixture's local +x (bracket and both globes) goes to
`(cos yaw, -sin yaw)`. Measured by `kerb-stand` off the pole and head instance matrices, with the
globes' centres read off the head mesh's own buffer (its poles' midpoint: a five-sided sphere's
bounding box is lopsided and read the outer globe 21 mm short):

    every outer globe nearer its OWN carriageway than its post   1,228 of 1,228, by exactly 2.200 m
    on a kerbed street, in front of its own kerb face             1,007 of 1,007, the inner globe behind
    the emitter the LightPool lights is the drawn outer globe     worst 3.4e-5 m (float32 instances)
    KNOWN-BAD, the recorded yaw on the same posts                 0 of 1,228 gain half the arm, median 0.000

"Its own carriageway", not the nearest one: against the nearest road a lamp near a corner is read
against the cross street, which credited 15 of the old along-the-street arms with a gain over half
an arm and would have let the KNOWN-BAD read partly fixed. Two more nearest-X traps in the same
instrument on the way: each globe against its own nearest kerb face, then all three against the
post's nearest face, both of which put 43 posts' frames on a side street's kerb. The face is now
the lamp's own street's straight kerb, read off `planKerbs` by edge, not off the arm. Mutation row
`lamp-yaw-along`, caught by kerb-stand.

Every lamp light moved 2.2 m toward its road, onto the parking lane on a kerbed street: see the
captures under #137.

**Blind review, 2026-10-19: the new lamps preferred in all four pairs** (corridor dusk 2/5, night 3/5,
fivepoints dusk 2/5, night 4/5), scrambled per pair. The reviewer recovered which frames were one build
from the frames themselves and said so, so the four preferences are ONE judgement, driven by the night
pairs. At fivepoints night the road under the junction read x31 brighter (0.151 against 0.0048, the old
build "0.17x the sky, which is what asphalt reflects from skylight alone"). At dusk the old arms, which
ran along the street, read end-on from down the street as "post-top lanterns", and the new ones read as
"a twin-arm post". What it found WRONG in the new build, each filed:
- **Posts through palms, globes in crowns** (#139): "a dark post runs exactly up the palm trunk", and at
  night "B's post through the palm lights the fronds from inside", the fronds outshining the lamp.
- **Hexagonal globes** (#140): the near-left globe at five points holds a straight left edge for 20 rows.
- **A glow on a corner pilaster with no fixture**, 4x the nearest globe's area. That is #136's
  mechanism on one of the new lamps.
And in both builds: wall glows brighter than any lamp (#136); lamps no brighter than what they light,
with no globe clipping (#136); square signal lenses (#124); the stars' bracket strokes and the octagonal
wheel (fixed in main since this branch was cut, 433f304 and 298290a); flat card canopies; and a uniform
road-crack network to the horizon.

### #135 (as filed) every lamp's arm points along the street, not over the roadway
Found chasing #132's blind review. `placeStreetLamps` (and district/main.js's loop before it, since
c109275 on 2026-08-31) sets `yaw = atan2(-nx * side, -nz * side)` under a comment "Point the arm back
over the roadway". The bracket and both globes are on the fixture's local +x, which a yaw about +y
sends to `(cos yaw, -sin yaw)` = `(-nz * side, nx * side)` — the edge's own direction. Measured off
the instance matrices at the page's pool size: **509 of 509 arms run along the street** (|cos| to the
nearest centreline 1.00 on every one), 0 toward the road. So the "roadway" globe and the emitter the
LightPool lights hang 2.2 m along the pavement from the post, at the post's own lateral offset —
behind the kerb since #132 — and the second, "pavement-side" globe hangs 1.0 m the other way along the
same line. The fixture's own comment says "what a real roadway/pavement twin does"; neither globe is
over the road. The fix is the yaw (`atan2(nz * side, -nx * side)`), and it moves every lamp light
2.2 m toward the carriageway, which is a night-look change for a capture and a blind review.

### #136 FIXED FOR EVERYTHING A LEVEL CAN ORDER, BLIND REVIEW PREFERRED IT 4 OF 4 — the globe draws at 1/30 of its light's flux; window glass is not a level's to fix
**The tie.** `src/streetfurniture.js` holds the lamp's light as `LAMP_CANDELA` 900, `LAMP_LIGHT_COLOR` 0xffc98a
and `LAMP_REACH` 46 beside `LAMP_HEAD_Y`, and `district/main.js` reads them where it typed them. The globe's
luminance is derived from them: a Lambertian emitter of area S radiates pi L S lumens and an isotropic point
4 pi I, so the globe that radiates its own light's flux has L = I / (S/4), S/4 being the mean projected area
(Cauchy). Off the head mesh's own buffer the outer globe is 20 facets, S = 0.592 m2, S/4 = 0.1480 m2 — 75% of
pi 0.25^2 — and I is 900 cd times the colour's luminance 0.6487 that three multiplies it by:

    physical globe     583.8 cd / 0.1480 m2 = 3,944.7 nits
    the old globe      2.4 x luma(0xffd9a0) = 1.762 nits      1/2,239 of it

(1/2,600 as filed took the candela without its colour and the sphere without its facets.) `LAMP_GLOBE_LEVEL`
is the fraction of the physical luminance the globe draws at; `setLit` derives `emissiveIntensity` from it
and `setGlobeLevel` is a tool's lever, which reads back what the material holds.

**In the district, at the old level** (`tools/globe-order.mjs`, new): both hero cameras at night, traffic and
crowd off, every pixel's lamp light read as the difference of two HDR reads with the LightPool's ten lights at
full and at intensity 0 (kept visible, so nothing recompiles), over the globe's luminance read off the
material. A ratio of two radiances in one frame, so no exposure enters it, and linear in the level. The
globe's own pixels read back 1.762 to four figures, every globe in frame.

                                       corridor          fivepoints
    pixels a lamp lit over its globe     7,784             8,730       (x10: 52 and 542)
    window glass, a mirror               x334.6            x2,259      the reviews' "light with no fixture"
                                                            x380.4      the red parked car's windscreen
    car paint                            x18.5             x30.1       the white parked car's roof
    the lamp's own inner globe           x6.95                         lit from 3.2 m by its twin
    oak leaves, awnings, walls           x5.1, x1.5        x2.5, x1.6

Classified by looking at each component's box in the frame: the probe cannot tell glass by itself. At dusk,
corridor only, the same ratios to a few hundredths (the lamp light does not depend on the hour), from noisier
reads. The fourth run, fivepoints at dusk, died when its browser closed under it ("Target page, context or
browser has been closed" in `settleFrames`), so `docs/globeord0.json` holds three runs and says `partial: true`.
These are all at the OLD level; the ratios at 1/30 are those divided by x74.6, by linearity, not re-measured in
the district.

**On a page** (`tools/globe-level.html`, new, the gate): the module's own lamp, its light through the real
LightPool and the real PostStack at the night bars, and the surfaces the reviews named at the distances the
district has them: the facade atlas' WALL cell (roughness 0.220, F0 0.18, `src/materials.js` GLAZING's
table) 5.03 m behind the light, as building 18 is; its GLASS cell; a pilaster at 2.2 m; a palm frond at
#139's nearest crown, 1.62 m; the lamp's own inner globe; the road. Lamp light over the globe, night:

    level      globe nits   wall lobe  pilaster   frond   inner   glass    glare / globe radius
                            15 m cam                      globe   58 m     15 m  29 m  58 m  100 m
    1/2,239        1.76      x57.75    x15.75    x5.88    x7.57   x238      -     -     -     -
    1/150         26.3       x3.87     x1.06     x0.39    x0.51   x16.0    1.2   0.8    -     -
    1/50          78.9       x1.29     x0.35     x0.13    x0.17   x5.32    1.7   2.1    -     -
    1/30         131.5       x0.77     x0.21     x0.08    x0.10   x3.19    1.9   2.5   2.7    -
    1/20         197.2       x0.52     x0.14     x0.05    x0.07   x2.13    2.0   2.7   3.5    -
    1/9.4        420.1       x0.24     x0.07     x0.02    x0.03   x1.00    2.2   3.1   4.5   5.0
    1             3944.7     x0.03     x0.01     x0.00    x0.00   x0.11    2.6   3.9   6.5   9.4

"Glare / globe radius" is the radius of the disc the globe's OWN glare takes to white (>= 1 exposed, black to
display 0.80), read off the bloom target with the light off so nothing lit is in it, the twin globe's half
excluded, over the globe's projected radius at that camera. The displayed globe at night: 0.72-0.83 of white
at the old level, 0.999-1.000 from 1/50 up — "no globe clips" was one of the reviews' findings.

**The level is 1/30, 131.5 nits, x74.6 the old globe.** The binding case of everything a level CAN order is
the wall cell's lobe seen from 15 m down the street, which needs 1/38.8; 1/30 orders it with 29% to spare and
every other page surface and every non-glass component of both hero frames (worst x0.40, the white car) with
more. Its price is a white disc 1.9-2.7 globe radii wide at 15-58 m and none at 100 m; the physical globe's is
6.5 at 58 m and 9.4 at 100 m — a 1.9 px globe 100 m off is an 18 px white ball, on every one of 1,228 lamps.

**Not fixed, and not a level's to fix: window glass.** Glass reflects the LIGHT, which is physical whatever the
globe draws at, and a point light has no size, so three's GGX lobe on glazing roughness 0.030-0.124
(`src/materials.js` GLAZING: coated 0.030-0.092, shop 0.040-0.124; the module's comment quotes the coated range)
concentrates it: the page's glass needs 1/9.4 and fivepoints' pane 1.01 of the PHYSICAL globe. At 1/30 the
window reflections are still brighter than their globes in the HDR target; both are past the display's white at
night, and how the two read side by side is for the captures and the review, not measured here. The lever is the
light's own size: widen each pool light's lobe by the globe it stands for (Karis' sphere-light normalisation,
alpha' = alpha + R / 2d with R = sqrt(I / (pi L)) from the globe's own luminance), which orders a mirror's
reflection at F x the globe by construction at any level. It is a patch to every lit material's punctual-light
term and is not taken here.

**Not fixed: three lamps hang their globe against a wall.** Every lamp light against every building footprint
tall enough to reach 7.7 m: lamps 571, 197 and 198 stand 0.224, 0.254 and 0.484 m from a wall (571's globe,
r 0.25, intersects it); the next is 0.95 m, the p1 2.0 m, the p50 18.9 m. A wall 0.22 m from a 900 cd light
is lit to about 1,300 nits by the light alone, ten times the shipped globe. It is a placer change, #139's shape
for walls rather than crowns.

**At dusk** the globe is 0.068 exposed (1/1,947), a dim warm dot against the sky where the old one was 0.0009,
black. One physical luminance cannot also be bright against a dusk sky without being 30 times further over
white at night; holding the globe at a fixed EXPOSED level (carbody.js's lampEmissive) would make dusk a
second term, and it was not taken.

**The captures.** `hero-shots`, corridor and fivepoints at dusk and night, no pedestrians, `traffic=0`, settle
15 frames: BEFORE from an export of e4bb67b (tag g136b, port 8244), AFTER from cf761b5 (tag g136, port 8245),
one after the other. Both logs open "cloud deck: frozen at 20s", both rc 0 with 4 captures, no errors and no
shot errors. Each capture's audit agrees with its pair's on all 203 fields but the file name, timings and the
frame counter (91/86, 112/107, 148/142, 169/162). The GROUND band is identical to within 1 of 255 in all four
pairs (max |d| 0, 1, 0, 0): the lamps' light did not change, so their pools did not, which is the pair's
built-in control. What differs is 4 to 41 compact components, 0.03-2.05% of the pixels, the largest on the near
globes and their glare at peak |d| 50-60 at dusk and 170-221 at night; the smaller ones were not attributed one
by one. So `blind-compare` refused the set on its 8% line — best band 0.06%, 2.65%, 0.33% and 2.72% of samples
over 4/255 for corridor-dusk, corridor-night, fivepoints-dusk and fivepoints-night — and since one `--roi`
rectangle serves every pair and the two framings' globes do not share one, it was built with `--force`. The
tagged frames sit beside `docs/shots/blind/` byte for byte, so a reviewer should be handed a copy of that
directory alone.

Read off the captured NIGHT frames with two one-off probes (no selftest, not committed): round the nine near
globes globe-order located in those frames, the white disc — display-linear luminance >= 0.80, which is what 1.0
exposed over black displays as and so the gate's white, connected to the globe's brightest pixel — is 1.02 to
2.48 globe radii after (#831 at 22.0 m the widest; #284 at 43.7 m reads 0.11, one white pixel, not looked into),
and there is none before, where no globe's brightest pixel reached 0.80 (0.48-0.71). The three components still
over their globes at 1/30 by linearity — corridor's pane x4.48, fivepoints' pane x30.3, the red car's windscreen
x5.10 — have the same white counts in both arms (80 of 80, 1,118 of 2,604, 123 of 234 px): on the display at
night they and their globes are now alike white.

**Gated.** `globe-level` (12 checks; 16 s on the box at rest, 27 s at load 6, 44 s at load 10): the page's lamp
is the module's and so is its light; the module's luminance is the page's own derivation off the buffer; the
instrument reads the material back to 1%; KNOWN-BAD live, the old globe outshone by the wall lobe, the pilaster,
the frond and its own twin; THE FIX at every camera; the shipped level within x1.0-1.5 of the minimum read off
the old arm; the halo under x3.0 at every camera with the physical globe's measured over it as a second
known-bad; the glass named as the one surface still over, at a level the bound refuses; and the globe reaching
white at night. Its selftest feeds a real report and eleven known-bads. `globe-order --selftest` (11) holds the
arithmetic both tools and boot-check share. `boot-check` +2: every emitter the live pool holds carries the
module's light, one per lamp, and the globe the page draws is the module's level of the physical luminance
recomputed off the buffer. `mutation-sweep` rows `globe-level-old`, `globe-level-physical`, `globe-area-typed`,
`globe-light-uncoloured`, `globe-setlit-literal`, and `lamp-candela-typed` [browser].

Swept 2026-10-22 at 677733c, one `--only` row at a time against the 42-entry offline list: all five offline rows
caught by `globe-level`. `globe-setlit-literal` also read "caught by blocker-test", and that did not reproduce:
blocker-test with the mutation applied in an export passes 128 of 128 twice (8.2 and 8.7 s), and the clean tree
passes too, and eight more clean runs at load 10-14 all pass. Its only checks that read the clock are two
wall-clock bounds (lines 52 and 423), and those eight runs read them well inside (the index built in 20-32 ms of
100, resolveCircle in contact 4.5-7.8 us of 20), so the cause is NOT established: the sweep keeps no FAIL lines
(b8bf8c4 on the shipped branch records the same shape in crash-test, where the failing line was a timing).
`lamp-candela-typed` was NOT run through `mutation-sweep --browser`, which would have cost two whole boot-checks
(31 minutes each at that load); boot-check's own two assertions were run instead against a page served from an
export carrying the mutation: "every lamp's light is the module's" FAILS there (1,228 of 1,228 emitters at 1,800
cd against the module's 900) and the globe check still passes, which is what the row's comment predicts (only
the wire check can see it); the same probe on this tree passes both. Its first attempt 404'd: `ensureServer` had
served the probe's cwd rather than the export it was given, for every caller, which b3d7bb7 fixes in
`tools/serve.mjs`.

**The blind review (2026-10-22, `docs/shots/blind-key-g136b-g136.json`; merged 7ed73fb).** Four pairs, corridor
and fivepoints at dusk and night, traffic and crowd off, every control box B/A 1.00000 with 0 pixels differing,
and the two lamps this change does not touch (corridor's low lamp, fivepoints' wall lamp) 0 pixels differing.
The reviewer found the one term — "the builds disagree only about how bright the lamp itself looks", the light
the lamps throw byte-identical — and preferred the brighter arm every time; decoded, that arm is #136 in all four:

    pair              preferred   confidence   strongest reason
    corridor night    #136            4        "in the dim arm the lantern is dimmer than the leaves it lights":
                                               14.3% of a lit-leaf box brighter than the old lantern, none
                                               brighter than the new one
    fivepoints night  #136            4        the old lanterns (0.62-0.69) dimmer than the green signal
                                               (0.708) and the pole they hang on (0.78)
    corridor dusk     #136            2        the new globe evenly filled and frosted, the old an opaque
    fivepoints dusk   #136            2        orange ball; "you only see it by flipping between the frames"

The dusk pairs are confidence 2 on a question the reviewer could not settle from the pixels — whether the lamps
should be on at that hour at all (corridor's low lamp is dark at dusk while fivepoints' wall lamp glints) — and
that question is the follow-up below, not a reason to doubt the night verdict.

**What the review found in BOTH arms**, filed where it belongs:
- **Dusk globes read as painted balls darker than the sky behind them**: 0.59-0.79 of the sky ring at
  fivepoints, (R-B)/L 0.83-1.22 against the sky's 0.17-0.37, in both arms. The level is one fraction of the
  physical luminance at every hour; a physical globe at the dusk exposure (1/1947) would clip. OPEN as a
  follow-up: whether the lamps are lit at dusk, and at what level.
- **Every night glow is a compact disc with no tail**, and the green signal neither clips (0.708, sRGB
  75,245,196) nor glows past ~13 px while the lamps clip: recorded under #123.
- **Nothing reflects the lantern faces**: glass, paint and road are byte-identical while the faces change
  x1.5-2.2, so the clipped lamps in the new arm have no mirror images. Expected (the environment holds the sky,
  not the globes; the specular a lamp leaves on glass is its LightPool light), and it is #54's family.
- **Tree canopies are hard alpha cut-outs**: 86% and 83% of leaf-to-sky transitions are one-pixel steps in two
  corridor canopy boxes, against 27% on a facade and 2% on the road — the foliage item #124 and #125 carry.
- **A zero-mean speckle on the red car at fivepoints**, dusk and night: 10.8% and 18.0% of its pixels differ,
  mean |dL| 0.21-0.30% of its luma, a sub-pixel-shift fit R2 0.001-0.007, every other car byte-identical. NOT
  explained. That car sits in the junction with its headlamps lit and nothing else moves between two page
  loads, so the first suspect is the player's car settling differently on its suspension per load; unmeasured.

#### #136 (as filed)
### #136 OPEN — a lamp's reflection outshines the lamp: the globe emits about 1/2,600 of what its light implies
The review's "a light with no fixture" — a warm disc on the corridor's right facade at second-floor
height at night, nothing mounted there at noon, 12 px apart between the two builds — is the specular
lobe of lamp 483's point light on building 18's facade. The light is 5.03 m from the wall; its mirror
image across the wall projects to (969, 455) against the disc's measured centre (975, 454), and with
the post 1.1 m further out (the build before #132) to (980, 455) against (988, 454) — the same 11-13 px
shift. And the light pool's ten live lights, read off the page at that camera, are all at lamp heads;
none is at the disc. In linear light, the after frame:

    the disc     [957,443,1002,466]  mean 0.4965 over 1,104 px, core clipped at 255
    its lamp     [860,446,878,462]   mean 0.0588, one pixel at 0.84

so the reflection carries about 29x the light of its own source as the camera sees it, which no
passive surface can do. The mismatch is in the units: the light is 900 cd, which over a 0.25 m
globe's 0.196 m2 of projected area is ~4,600 cd/m2, and the globe's material emits `emissive`
0xffd9a0 at `emissiveIntensity` 2.4 — a luminance of about 1.75 in the same units. Not measured: the
roughness of the facade where the lobe lands, which decides its size, and what bloom does with a
globe raised by three orders of magnitude. Either lever changes the whole night frame.

### #137 FIXED — lamps by arc length along each whole edge, both sides lit on 85% of the street
`placeStreetLamps` places along each whole drivable edge now (`_lampStations`): `ceil(span / 26) + 1`
stations evenly over the edge's usable span, sides alternating along the whole edge, both ends
anchored, so an edge too short for one gap gets a lamp each side; edges longest first, and a station
skipped where its side already has a lamp within half a spacing. A spot is usable where `planKerbs`'
kerb runs STRAIGHT on that side (the junction mouths as drawn, side by side: the far side of a T
keeps its lamps), where no road comes nearer the post than its own road's lamp line, and where a
road turning off at either end keeps `KERB.cornerR` clear if kerb.js draws no return there. Every
#132 rule kept. kerb-stand's `lampCoverage` (a lamp on that side of THIS street's pavement within
26 m along it, any edge's lamp counting):

                                       before      after
    lamps                                 509      1,228   of 1,546 stations: 221 skipped as lit,
                                                           86 with no usable spot, 11 refused,
                                                           0 past the pool
    street lit on both sides            22.0%      85.2%
    on one side only                    49.0%      13.2%
    on neither                          29.0%       1.6%
    lamps on side +1                    72.7%      53.7%   two-way streets 71.2% -> 50.0%, one-way
                                                           74.4% -> 58.1%: the left of a one-way
                                                           carriageway is often its median
    same-side pairs under 13 m              -         10   (225 with the skip removed)
    corridor framing, x 112-320       0 left / 3 right   6 left / 5 right
    Five Points, within 30 m          2, in 2 quadrants  6, in all four

The before column is the 509 posts 08ba1bc draws, read off its pole instances, with their sides from
its own loop replayed station by station (3.2e-5 m from every drawn post). kerb-stand's KNOWN-BAD
replays that loop at its pre-#132 line, 543 posts, and reads 25.5 / 48.5 / 26.1% and 73.3% on +1: the
34 posts #132 refused at the kerb (28 of them on side +1) left the shipped build a little worse lit
than the loop it came from, and the same measure on the after plan reproduces kerb-stand's 85.2 /
13.2 / 1.6% exactly.

THE PRICE, in the gate's units. Lamps are three InstancedMeshes, never culled, all casting: 72
triangles a lamp in the colour pass and again in the sun's shadow map. 509 -> 1,228 is +719 lamps,
+103,536 of the budget gate's triangles; the worst 2026-10-17 baseline p95 (845,957) goes to about
949,500, 67.8% of the 1,400,000 warn. Measured live at the boot preset (dusk) by toggling the three
meshes ABBA and reading the post stack's scene count: 75,417 before and 175,354 after, x2.06 and
x1.98 per lamp per pass against x2 by construction — the residue is streamer drift. Draw calls do
not move (three meshes at any count). The dress pass stands 253 fewer props (lampClearance: trees
-40, benches -35, meters -35, bollards -34), -16,985 prop triangles district-wide; parking slots
2,568 both.

The 26 m was checked against the reference before it was kept, and the reference shows a different
system: 02-Worth's Block's standards are single post-top globes and its twin globe is a wall sconce;
03-Five Points has shepherd's-crook posts with pendant globes; and Main St east, mosaicked from the
2024 panoramas into an elevation of each pavement, has 4 m lanterns 8.7-11.0 m apart along built
frontage. That density with this 8.2 m roadway standard would be about 5,400 lamps and take the
worst baseline p95 past the warn. LAMP_SPACING carries the measurement.

Three drafts route-drive caught, each fixed in the placer: posts 0.26-0.40 m off a narrow one-way
carriageway at a fork (every road keeps its lamp line clear), a post in the inside corner of the
turn from edge 107 into service alley 350 (the corner clearance), and a post past the unradiused
82-degree fold on edges 179/180 (the own road's other segments count). `lamp-line-carriageway`
came back MISSED once the corner clearance existed — 10 posts within 1.4 m of another unkerbed
carriageway, none on route-drive's course — so kerb-stand censuses it. Mutation rows
`lamp-per-segment`, `lamp-corner-off`, `lamp-line-carriageway`, `lamp-own-bend`,
`lamp-overflow-hidden`, `lamp-skip-off`: all caught.

The pool is LAMP_POOL (1,800, every station the plan can propose) at all eight sites that typed
`{ max: 1200 }`, and a lamp past it is `overflow`, which the module used to count as placed.

THE CAPTURES, `hero-shots` arm cdrv0, corridor and fivepoints at dusk and night, no pedestrians:
BEFORE at 08ba1bc (tag l135b, port 8212), AFTER at 563a77e (tag l135, port 8211), both logs opening
"cloud deck: frozen at 20s", both rc 0 with 4 captures and no shot errors. Each pair agrees on every
residency count the audit carries — draw calls 184 / 171 / 207 / 193, 83 chunks at 16 near and 67
far, 346 plain and 11 instanced meshes, 102-103 shadow casters — and on exposure and sun, so the
delta is the build's and not the streamer's:

    frame               before     after      delta    less the lamps' own +103,536
    corridor/dusk      616,413   709,541    +93,128    -10,408
    corridor/night     611,117   702,503    +91,386    -12,150
    fivepoints/dusk    664,491   756,559    +92,068    -11,468
    fivepoints/night   643,112   734,204    +91,092    -12,444

The night deltas are within 2% of dusk's: the directional light's shadow map is still drawn at night
(sunLux 0.6, shadow map on in all four audits), so the lamps bill x2 at every hour. The 10-12k under
the lamps' own price is NOT isolated. The same audits show the lamps' clearance taking dressing out of
the district — trees 305 -> 261 (sabal 160 -> 137, queen 134 -> 113, oak 11 both) and props
7,600 -> 7,387, by the page's own count — which is the only other content change they can see; but
no tri-breakdown was run on the pair, and the bound is loose: the offline dress probe's 16,985 prop
triangles district-wide (it removes 253 props where the page removes 213, so it is not the page's
dress exactly) at furniture's x1.28 is at most about 21,700, and only if every one were resident.

The light pool: emitters 509 -> 1,228, and at the corridor camera the pool lights whose reach meets
the view frustum (`illuminating`) went 5 -> 10 of 10 at both hours; Five Points 10 both. Before,
half the pool was on and lighting nothing in shot.

RESIDUAL, found after the captures and not fixed: the small roundabout at (259, -164), dead ahead of
the corridor camera at about 147 m, stands THREE posts on its island — #1209, #1210 and #1214, one on
the inner side of each of the one-way ring edges 767, 768 and 772 (13.6-15.0 m long), 4.35, 4.43 and
5.70 m apart. A ring edge is shorter than one gap, so it is anchored on both sides; the outer side is
all junction mouth and is dropped, the inner side is the island's straight kerb and is kept; and the
skip that thins a crowded side tests a lamp within half a spacing on ITS OWN edge's side, which on a
9 m ring is a different frame from the next edge's — so kerb-stand's same-side count, taken in each
lamp's own street's frame, does not see it either. Posts nearer than R to ANY other post, any street,
any side, district-wide:

                 under 3 m   under 5 m   under 8 m   groups of 3+ within 5 m
    before (509)         5           7          10        0
    after (1,228)        0           7          63        1, this island

The other 8 m groups are pairs across a junction (6.6-7.7 m), which the density brings. The lever is
the skip measured as plain distance between posts, or one post for a ring's island, with kerb-stand's
crowding check restated to count any street's posts. It changes the plan the captures show, so it
waits for their blind review rather than going in under it.

### #137 (as filed) the lamp loop lights 65% of the street length, and puts 73% of its lamps on one side
The review's top "wrong in both builds": "there is almost no street lighting as a system" — the
corridor's left side has no lamp in frame and three of the four corners at fivepoints have none. The
loop walks each edge's POLYLINE SEGMENTS and places `floor(len / 26)` lamps per segment, alternating
sides by `s % 2` and restarting at s = 1 on every segment. Over the district's 1,476 drivable segments:

    segments shorter than 26 m, given no lamp         1,141   9,627 m of 27,223 m — 35.4% of the street
    segments given exactly one lamp, always side +1     217
    lamps on side +1 against side -1                 398 / 145   73.3% on one side
    lit edges lit on one side only                    163 of 276, 9,757 m of street

At the corridor camera the left side's nearest lamps are 6 m behind the lens and 210 m ahead. The lever
is to space by arc length along the whole EDGE and alternate (or pair) continuously, which roughly
doubles the count — a price in the gate's units, since lamps are three never-culled InstancedMeshes
in both passes (72 triangles a lamp, x2), and a night-look change for a blind review alongside #135.

### #141 FIXED AND PREFERRED BLIND 5 OF 5 IN ROUND 2 (merged 87af65a: bias 0, THE SIGNAGE CASTS AS SHEETS, THE NIGHT FOOTPRINT; NO #138); ROUND 1 REFUSED AS BUILT (8 OF 8 FOR THE OLD BUILD, PER KIND: THE CONTACT KEPT, THE ACNE AND #138 NOT) — the sun's depth bias is 0.54 m along its ray at every hour, so at noon nothing within 0.58 m of the ground can shadow it: the road under every car is sunlit
**Round 2's blind review, 2026-11-04: AFTER preferred in all five pairs, and merged as 87af65a.** Corridor
noon and fivepoints at noon, golden, dusk and night (the corridor's golden, dusk and night pairs were left
out on the builder's measurement that they carried 0.08-0.22% in their best band); traffic and pedestrians
live and said so; confidence 3, 4, 2, 2, 3. Decoded against `blind-key-r141c-b-r141c.json`. The reviewer
found ONE build difference, "occlusion darkening in creases and under cars", every static region of it the
same sign, and **no stripes on any awning in either arm** — the acne round 1 lost on is gone at the awnings'
own boxes, which were among its registration controls at 0.0% changed. Per kind:

    kind                                         prefers the darker   conf   its strongest reading
    the ground under and beside cars, wheel      yes                  4      the pink car's gap over its own
    wells                                                                    door 1.22 old against 0.23 new at
                                                                             noon; the night footprint 0.89
                                                                             against 0.14 under the dark sedan
    architectural creases: under cornices,       yes                  3      the rooftop parapet at 0.70-0.87
    fascias and awnings, wall and post bases                                 and a column top at 0.63-0.69 of
                                                                             the old build, "strong" on two
                                                                             bright surfaces
    inside canopies                              yes                  2      depth in the cut-out crowns

Merged after the trial merge's offline list (66 of 66, 284 s) and boot-check (124 checks in 973 s), on main
with #140 in it; the one conflict was CLAUDE.md's gate list, both sides kept. Both arms, from the same
reviewer: the corridor's tree limbs as flat pale strips twice the sunlit brick's luma (the foliage item
under #124/#125) and the night globes as flat saturated discs with no glare tail (#123). Unresolved by it:
a possible one-pixel dark fringe at golden next to a one-pixel twig at x 621-622, which it could not assign
to the facade or the twig.

**Round 2, 2026-11-03, on `bias2-141` from main 6e89247 (unmerged): round 1's bias 0 / normalBias 0.06,
`src/carcontact.js`, their gates, rows and boot-check arm, WITHOUT #138's aoThickness; and the awning acne
the review refused, fixed where it lives.** Before choosing a lever, how the awning enters the sun's map:
`src/signage.js` builds the barrel as a top sheet over an underside on the SAME vertices and the valance as
a front over a back on the same four (a street-name blade, lettered on both faces, the same way), with a
FrontSide material, so three's PCF pass draws the back sheet into the map AT the lit sheet's depth. Round 1's
acne census priced closed casters, whose back face is a body's thickness behind; a sheet has none, and
`tools/shadow-floor.mjs` now reads 11,884 of the shop kit's 82,560 triangles and 3,352 of the street kit's
12,112 as such twins off the district's own buffers. The facade kit's awnings are the same double sheet and
are not built on the shipped path (`awnings: true` only), so every awning a player sees is signage.

`tools/shadow-bias.mjs`, noon, one page load a camera, one term an arm, against a 4096-texel map that carries
the shipped rule at its own texel (an unpushed reference has sheet acne of its own and read every arm 4-6
points clean). Acne is the share of the shop signage lit in the reference that loses over 0.15 of its sun;
stripes the reviewer's statistic on the fabric flat in the unshadowed frame, over BEFORE's:

    arm, fivepoints noon                  signage acne   signage leak   furniture leak   stripes M&V / CORV
    round 1, bias 0 / nb 0.06                90.6%           147             157           x2.94 / x2.25
    the old constant, 0.54 m                 14.0%           168             566           x1.00 / x1.00
    receiver: + 0.12 m normal offset          3.1%           830             157           x1.08 / x1.13
    receiver: slope-scaled, 2 texels          2.7%         1,134             157           x0.93 / x1.06
    caster: twin 0.12 m on its normal       (10.2%)         (153)              -    ground leak 645 -> 1,751 (unpushed ref)
    caster: twin pushed along the ray, 2     16.0%           151             157           x1.00 / x1.00
    caster: pushed along the ray, 2.5        14.3%           151             158           x1.00 / x1.00   SHIPPED
    corridor noon, acne: round 1 67.0%, 1.5 texels 19.7%, 2 -> 11.1%, 2.5 and 3 -> 5.3%, old constant 5.3%;
    Tinsmith's stripes x2.32 in round 1, x1.00 from 1.5 texels; furniture leak 556 -> 597 (+41, a 4 px
    strip beside one street-sign post at the frame's left edge)

A receiver lever peter-pans whatever the signage receives (a neighbour's or the building's shadow on an
awning lets go near its caster, 6-8x the leak); moving the twin along its own normal moves its edge (the
awning's shadow on the pavement shrank by the offset). Pushing it along the sun's RAY leaves its (u, v) in the
map, so every shadow the sign casts keeps its shape, and changes only the depth a receiver is compared with:
`src/sheetshadow.js`, a depth material cast by the shop and street signage only (`district/main.js`), pushing
a face `max(0, 2.5 texels x tan(theta) - nb / cos(theta))` along the ray, clamped at cos 0.25. Zero within
11.8 degrees of the light (a horizontal underside at noon moves 1.3 cm, so the attached contact under a fascia
stays), 0.89 m at most. 2.5 is measured — the smallest push that reaches the old constant's level at both
cameras, 3 adding nothing — over a 1.52-texel reach `shadow-floor` derives from three's own PCF_SOFT taps for
the census's 0.15 line. The push is written ONCE as two expressions the shader compiles and the gate
evaluates. Clamping at 0.15 or 0.1 instead moved nothing. Against round 1, pixels changing by more than
4/255 at 2.5 texels: fivepoints noon 0.58% of the frame, every one in the awning band; golden 11 px; dusk and
night 0. Corridor golden 787 px, all at the frame's left edge where a sign's acne goes the way the old constant
had it, with the census there identical. The moon striped the awnings at night too (57% of the lit signage at
fivepoints) at under a tenth of the light, so it never showed; the push takes it to 5.6%.

The trim was tried and refused: the same push on the whole trim mesh buys 12.2% -> 11.2% for 765 px of leak
against 116, a lit line along the foot of a shopfront; the trim's acne at bias 0 is thin closed pieces. Still
open from round 1 and not flagged by either review: partial acne on thin closed casters at bias 0 — at
fivepoints noon peds 12-25% against the old constant's 3-10%, furniture 6.4% against 1.9%, trim 12.0%
against 8.2% — because round 1's half-texel bound was calibrated on furniture's binary acne, not on a 0.15
loss. Restated on main's AO, without #138: the red car's road at fivepoints noon composites 0.080 -> 0.017
(0.214 -> 0.029 on #138's), and at night the footprint moves it 0.045 -> 0.037 composited (0.112 -> 0.039),
because main's AO already darkens most of the gap under a car; the HDR figures, before the AO, are unchanged.
The reviewer's statistic over the FULL box reads x1.0 between round 1's arms in all three of their boxes —
lettering and shut lines dwarf a 4 px stripe — so the probe reports it on fabric that is flat in the
unshadowed frame, where it reads x2.26-2.95.

**Round 1 (the record as filed):**
**Built on `bias-141` (e94dfb8, unmerged; the builder's full record is that branch's BACKLOG): `sun.shadow.bias`
0 with `normalBias` 0.06 kept, and `src/carcontact.js`, an 18-triangle footprint under every car drawn only while
the lamps are lit; on top of #138's aoThickness 0.6. Trial-merged into main as 0447c84 (offline 64 of 64, boot-check
122 checks). NOT merged, because the blind review preferred the build without it in every pair.**

**Blind review, 2026-11-03: BEFORE (29b45da, neither #138 nor #141) preferred in all eight pairs** (corridor and
fivepoints at noon, golden, dusk and night, traffic and pedestrians live; confidence 3, 4, 4, 4 at the corridor
and 2, 3, 3, 3 at fivepoints). Decoded against `blind-key-r141b-r141.json`. The reviewer separated three kinds
of difference, always in the same split, and they do not point the same way:

    kind                                             in       reviewer prefers      conf   its reading
    1  broad soft crevice and contact darkening     BEFORE   WITH it               4 (3)  walls under every awning
       (walls under awnings, column tops, ground                                         0.86-0.89 of the other arm,
       beside cars, pole bases, canopy interiors)                                        CORV pilaster 0.34-0.43, ground
                                                                                         beside a car 0.44-0.68; its
                                                                                         one fault the post halo on the
                                                                                         white car, 0.36-0.49
    2a fine diagonal stripes, period about 4 px,     AFTER    WITHOUT them          4      noon only: stripe energy x2.66
       on sun-facing awning tops and valances                                            on Tinsmith and Marrow & Vine,
                                                                                         x3.11 on CORV, x1.00 at every
                                                                                         other hour
    2b shadow attached into the gaps under car        AFTER    WITH it               3      the red car's gap 3.65x brighter
       sills, a parapet cap, a sign fascia                                                in BEFORE at noon (a lit gap),
                                                                                         the pink car's 3.03x

So the three readings are: **#141's purpose, the attached contact shadow, preferred**; **#141's price, acne on
the awnings at noon, refused** — the builder's acne census measured sunlit walls at noon, open ground at golden
and dusk, furniture and bodies, and never a sloped sun-facing fabric, which is where it shows; and **#138's AO
thickness refused**, because the darkening it removes along with the halo is the darkening a photograph's sky
occlusion makes. The first round's split (corridor for #138, fivepoints against) had blamed the floating cars
on #141's bias; with the bias fixed under it, the AO change still lost everywhere.

Both arms, from the same reviewer: foliage as binary alpha cut-outs (86% of leaf/sky boundary pixels with no
partial coverage at corridor noon), trunks as untextured ribbons, a brown ring round the light cars' wheel arches
(the frames predate #125's arch fix, 71ed408), flat hexagonal lamp globes with no hotspot (#140), rims at 10-12
sides on the nearest car, deep noon tree shade at 0.109 of the sunlit road, and brick smearing at grazing angles.

**Found by #138's blind review (2026-10-22), decoded against `blind-key-r138b-r138.json` on aorange-138.**
The reviewer found one term, a darkening along concave junctions and object bases with no
opposite-sign pixels (1 px in the registered noon corridor pair), and it was the BEFORE arm every time:
the leak #138 removes. Per pair:

    pair              preferred          confidence   strongest reason
    corridor noon     #138 (no leak)     ~60/40       a smudge on sunlit brick beside the parked car,
                                                      0.430 of the same brick 30 px out; pavement seen
                                                      through holes in a trunk at 0.49
    corridor night    #138               low          the same smudge at 0.269 and the trunk holes at
                                                      0.311, on lamp pools
    fivepoints noon   BEFORE             ~65/35       "the road under all three cars reads sunlit, so
                                                      the cars look lifted": under the red car's sill
                                                      0.283 of open road against 0.037
    fivepoints night  BEFORE             ~55/45       the leak "seats the red car": 0.203 against 0.017

Two of four each way, all low confidence, and the reviewer named the mechanism it could not see: "the
cars' shadow does not cover the road under the cars ... the term arm hides this rather than fixing
it." #138 is therefore held, not refused: its own defect was confirmed blind where it is visible, and
its loss is a different defect it uncovered.

**The mechanism, off the shipped config and the buffers.** `src/daynight.js` sets `bias = -0.0006`, in
normalised depth over near 1 / far 900, which is 0.54 m along the light ray, with `normalBias` 0.06 m;
its comment sizes it for golden hour's 8 degrees, one texel over tan(elevation) at a 0.078 m texel (the
map is 2048 over +/-120 m now, 0.117 m). three's PCF pass draws a FrontSide material's BACK faces
(the vendored rule is `side = shadowSide ?? flip(side)`), so what the map holds over a car is its
FLOOR: 8.36 m2 facing down at an area-weighted 0.192 m on the coupe. The vertical tolerance is
`0.54 * sin(elevation) + 0.06`:

    noon     75.6 deg   0.58 m    the floor cannot shadow the road 0.19 m beneath it
    night    51.6 deg   0.48 m    (and the street lamps cast no shadow at all)
    golden    8.0 deg   0.14 m    the floor does
    dusk      3.2 deg   0.09 m

So at noon a car's only shadow is what its far-side panels throw past its flank (a 1.0 m beltline
casts 0.26 m at 75.6 degrees), and the road under the car is lit. On #138's own page the AO under a
car reads 0.035 of AO-off as shipped and 0.089 with the guard: the leak was standing in for the
missing shadow. The same tolerance governs every noon contact: a pedestrian's feet, a bollard, a bench.

**What a fix has to price.** The ground needs about one texel times cot(elevation) along the ray —
0.03 m at noon, 0.83 m at 8 degrees — and a wall at noon about one texel times tan(75.6) = 0.46 m, which
is why one large constant works for walls and peter-pans everything near the ground. Levers: a
constant set from the preset's elevation, a larger `normalBias` (the slope-aware term) with a small
constant, or both; the costs are acne on the ground at low sun, on sunlit walls at noon and on car
bodies. Map size and extent are untouched, so `shadow-stable` and the chunk-stall history are not in
play. And at night nothing darkens the road under a car once #138's guard stops the AO reaching it
through the sill: the lamps cast no shadow, so a contact term for cars (an occlusion footprint) is the
candidate there. Order: #141 first, then #138 re-reviewed with both arms carrying it.

### #142 FIXED AND PREFERRED BLIND 4 OF 4 (merged aa36097) — at the dusk preset a street lamp is off, and an unlit globe is a frosted shell: it takes the sun's shadow, its colour is neutral, and it passes on the light it does not reflect

**THE BLIND REVIEW OF ROUND 2 (2026-11-28), its six pairs decoded against the key afterwards.** One fenced
reviewer, twelve frames and no repository, BEFORE `d142r2b` (8d0f36a: lamps lit at dusk) against AFTER
`d142r2` (the photocell and the frosted shell). It found the change unaided - the lamp globes, plus a little
lamp light at dusk - and, decoded:

    pair                preferred   strength   the reviewer's measurement (display-linear, within one frame)
    fivepoints golden   AFTER       clear      globe over its sky: BEFORE 0.44-0.53x, AFTER 0.78-0.89x; at
                                               (147,197) the shadow third 0.34x / 0.76x and the sun third
                                               0.90x / 1.06x - in BEFORE even the sunlit side is under the sky
    corridor golden     AFTER       slight     the backlit near globe 0.33x / 0.63x the sky under its arm,
                                               p90/p10 inside it 2.43 / 1.41
    fivepoints dusk     AFTER       slight     BEFORE's lit globes redder (r 0.506-0.510) than a sunlit beige
                                               wall (0.491); its lamp light on a window panel peaks at 0.891,
                                               x1.56 the brightest pixel of any of its own globes, hard-edged
                                               at the panel; AFTER's globes sit between the sky and that wall
    corridor dusk       AFTER       slight     BEFORE's globes r 0.527-0.534 / b 0.154 against their sky's
                                               0.467 / 0.213, and BEFORE minus AFTER on them is B -0.080
                                               linear, which added light cannot do
    both nights         none        -          identical within 1 LSB: the control held

**So the round-2 build is preferred in every pair where the builds differ, and night does not move, which is
the photocell's own claim.** The reviewer wrote "mixed, the better build depends on the hour", because it
linked the hours by the direction of the globe brightening and said its confidence in that link was moderate:
the brighter globes at golden and the orange lit ones at dusk read to it as one build. Decoded they are the two
opposite builds, so its per-pair preferences point at one build after all - CLAUDE.md's "a reviewer's model
contradicting itself across pairs is the scramble doing its job".

**And round 1's refusal is answered on its own terms.** Round 1's reviewer preferred the LIT build at dusk
because the unlit globe read as "orange, opaque balls"; round 2's, knowing nothing of round 1, prefers the
unlit frosted globe at dusk on colour, and it is now the lit globe that is redder than the scene's own light
can make a white one.

**Measured in BOTH arms, and where each goes:**
- every globe at night blooms into a flat white disc about twice its size with no glare tail - #123's, a
  fourth sighting, recorded there;
- two of the brightest night blooms have no lamp at their centre, a window panel and an arcade pillar - #118's;
- the corridor canopy's sky pinholes - #147's;
- at dusk the car lamps are on and the street lamps read off, in both arms: by design in AFTER (the street at
  dusk carries x100 a photocell's turn-on), and in BEFORE because a lit globe still reads under the dusk sky
  (0.65-0.89x). Not a defect of this change; written here so it is not filed as one.

The reviewer's caveats: display-linear values only (the tone curve is unknown), no sunlit diffuse white in the
golden frames to anchor how bright a sunlit white globe should read against that sky, distant globes of 3-17 px
too small for shading statistics, and its night assignment resting on a one-signed 1 LSB halo tint. It
disclosed that CLAUDE.md was loaded into its context and named nothing it could tie to this pair.

#### #142 round 2, the record as it stood on wip/dusk-142 at 9672d00 before its blind review, kept verbatim
### #142 OPEN, ROUND 2 BUILT, NOT YET BLIND-REVIEWED: AN UNLIT GLOBE AS A FROSTED SHELL — it takes the sun's shadow, its colour is neutral, and it passes on the light it does not reflect; the photocell is unchanged

**Built on wip/dusk-142 (f8b440a for the code, 46e520c for the captures), with the working branch merged in at 8d0f36a; not merged.** Round 1's
photocell stands as it was. This round answers the blind review that refused it: an unlit globe read as an
"orange, opaque ball" where the lit one read as glass. Every number here is linear light within one frame, and
every statistic is read with one instrument, `tools/globe-glass-stats.mjs`. It is used offline, on the district
page and on the gate's page:

- **globe pixels:** the projected circle less 0.7 px of rim, inside the reviewer's box, with occluders dropped
  (anything at or under 0.25 of the median);
- **caps:** where |n_y| > 0.4;
- **under/top:** the under cap's luminance over the top cap's;
- **cast:** (R-B)/(R+G+B) of the under cap;
- **globe/sky:** the globe's luminance over the reviewer's sky box.

**The reviewer's statistics, reproduced on round 1's own frames, in its own boxes** (`globe-glass --reviewer`;
mine against the reviewer's in brackets):

    corridor main (leaf dropped, 74 px)   lit  0.573 (0.625)  0.435 (0.438)  0.814 (0.82)    unlit 0.397 (0.473)  0.535 (0.541)  0.588 (0.59)
    fivepoints top-left                   lit  0.509 (0.53)   0.444 (0.436)  0.659 (0.659)   unlit 0.370 (0.377)  0.552 (0.538)  0.546 (0.537)
    fivepoints left (the box crops it)    lit  0.584 (0.506)  0.411 (-)      0.637 (0.636)   unlit 0.450 (0.39)   0.489 (-)      0.512 (0.508)

- **globe/sky** agrees within 0.009 at all six readings.
- **The cast** agrees within 0.014 at the four the reviewer gave.
- **under/top** agrees on the best-resolved globe, fivepoints top-left (0.021 and 0.007).
- It does not agree on the other two: corridor reads 0.05-0.08 low, where the leaf takes 74 of 265 px, and left
  reads 0.06-0.08 high, where the box cuts the globe. The cap mask decides the absolute value, and the
  reviewer's mask is not known.
- **What reproduces at every globe is the gap between the arms:**

      corridor     0.176 against the reviewer's 0.152
      top-left     0.139 against 0.153
      left         0.134 against 0.116

  That gap is what the gate below is built on: each check compares two arms on one page, not an absolute
  under/top.

**The three terms, one at a time, in the district** (`globe-glass --district`, docs/globe-glass-r2-terms.json).
The setup:

- **Load and cameras:** one page load per hero camera, with clouds frozen, no traffic and no pedestrians.
- **Hours:** each hour settled, then every finish applied through the module's own lever `setGlobeFinish`, and
  the composited frame read back.
- **Globes:** the three globes are the ones nearest the reviewer's boxes. Fivepoints' left globe is lamp 831
  here and was 837 in round 1's frames, the same globe at the same 65.27, 281.89 px: #148 removed six lamps.
- **The probe's gain:** it ran the transmitted light at 0.55, and the shipped gain (below) is 0.5516.

Each cell is under/top, cast, globe/sky. The columns are corridor main, fivepoints top-left and fivepoints left.

    DUSK (the photocell holds the street lamps off)
    before           0.488 0.531 0.554   0.369 0.551 0.544   0.450 0.489 0.512
    +shadow          0.422 0.474 0.467   0.309 0.503 0.477   0.396 0.444 0.449
    +neutral         0.481 0.481 0.549   0.363 0.508 0.541   0.445 0.452 0.510
    +transmit        0.738 0.362 0.816   0.540 0.370 0.689   0.572 0.361 0.643
    all three        0.689 0.248 0.720   0.487 0.266 0.623   0.527 0.269 0.580
    before, lit      0.695 0.433 0.770   0.508 0.443 0.657   0.583 0.412 0.636    <- the globe lit on the same page, as in the build the review preferred
    GOLDEN (unlit in every build)
    before           0.535 0.312 0.336   0.516 0.321 0.507   0.547 0.300 0.520
    +shadow          0.529 0.310 0.330   0.502 0.327 0.488   0.530 0.306 0.496
    +neutral         0.529 0.238 0.334   0.512 0.263 0.505   0.545 0.250 0.518
    +transmit        0.977 0.255 0.840   0.777 0.240 0.860   0.678 0.240 0.784
    all three        0.840 0.137 0.614   0.773 0.190 0.848   0.670 0.194 0.769
    NIGHT: 1.010 0.003 1.059 / 1.000 0.003 4.100 / 0.998 0.004 4.096 under all seven finishes, byte for byte

Read term by term:

- **The shadow alone takes 8-11% off the top cap and 20-23% off the underside at dusk.** At a 3.2-degree sun
  the direct beam reaches both caps nearly equally, so removing it takes a larger share of the dimmer underside.
  That makes the globe look MORE like a ball by under/top (0.488 -> 0.422). It is right all the same: these
  globes stand in street canyons whose buildings shade them from a sun that low, and before this round they
  took the whole beam wherever they stood (round 1's 16-19% "direct sun" was that).
- **The neutral colour alone moves only the cast**, by 0.04-0.05, so most of the orange is the light and not
  the paint.
- **The transmitted light is the term that does the work.** It moves all three statistics, and it is what turns
  the cast: alone, 0.36-0.37 against 0.49-0.55, because the glow is the MEAN irradiance over the sphere, and the
  mean is mostly sky.
- **All three together put the unlit globe's underside under the reviewer's 0.33 white bound at every globe
  (0.248-0.269).** That is under the lit build's 0.41-0.44. Its under/top (0.49-0.69) is within 0.06 of the lit
  build's at each globe, and around the reviewer's shell model of 0.55 (mean 0.568). Its globe/sky stays under
  the lit build's (0.58-0.72 against 0.64-0.77), as an unlit globe should.
- **Night is identical to the byte under every finish.** That is evidence only up to the clip, because the lit
  globe is at 0.99 of white there, so the gate re-measures it below the clip.

**What shipped: `GLOBE_FINISH` in src/streetfurniture.js, three terms, each its own lever (`setGlobeFinish`).**
`GLOBE_FINISH_BEFORE` is kept as a value so a tool can draw the build before.

1. **The shadow, looked up at the ray's hit.** The heads now receive the sun's shadow. They cannot do it the way
   three does, at the vertex: every vertex of a globe card is the globe's centre, inside the sphere and behind
   the disc the globe casts in the sun's pass, so a globe would shade itself in full sun. The lighting chunk's
   shadow coordinate is therefore rebuilt at the hit, offset along the sphere's normal by the shadow's own
   normalBias. The seam is asserted and asserted unique.
2. **A neutral shell, 0xd2d2d2.** It has 0xd8d2c4's luminance (linear 0.6445 against 0.6468) and none of its
   cast (0 against 0.0715).
3. **The light the shell passes on.** It is a uniform glow at `uGlobeTransmit` x the shell's diffuse colour x the
   MEAN irradiance over the sphere / pi. The mean is the environment and the hemisphere lights averaged over
   six axes, plus a quarter of each direct beam, shadowed at the pole that faces it. It is added after
   `lights_fragment_end`.
   - A thin diffusing shell of reflectance R and transmittance T, with the light that enters reflected around
     inside it, glows at T^2 / (1 - R) of that mean.
   - The gain is DERIVED, not picked (`globeShellGain`). A shell that absorbs nothing has T = 1 - R, which makes
     the gain (1 - R) / R. That is 0.5516 for 0xd2d2d2, where the probe had used 0.55.
   - At that gain the sphere hands back exactly the light it receives, because R x E(N) averages to R x the mean
     over a sphere. So in a uniform field it is exactly as bright as a white ball, and the gate measures that.
   - It is an UPPER bound. Real opal glass absorbs some of what it does not reflect, and how much a lamp globe
     absorbs is not measured here. No source for it was read: the one a search turned up, a university lighting
     guide, returned 404.
   - At night the lit globe's own emission swamps the glow (below).

**The gate: `tools/globe-glass.mjs` on `tools/globe-glass.html`, 16 of 16 in 4.5 s.**

- **The scene.** The module's own lamp stands beside a white ball of the same radius, a plain
  MeshStandardMaterial and the opaque reference the reviewer's bounds are about. The colour arms use a grey
  ball of the shell's own luminance instead. Each subject is seen head on by its own camera, and both stand
  under the dusk preset's light:
  - its sun, at its 3.2-degree elevation and casting with the district's own SUN_SHADOW (a 0.117 m texel, its
    normalBias);
  - its sky and ground colours as a hemisphere light;
  - a gradient dome that is both the environment and the visible sky beside the ball.
- **The arms.** Thirteen arms come off one load, and each is the shipped finish with ONE term changed. Each
  check reads one term against its own known-bad, and every known-bad runs on every pass.

    arm               globe: under/top   cast    globe/sky   sun side  |  ball: under/top   cast    ball/sky
    ship                       0.567   0.0403     1.295     0.1251   |         0.434   0.1906     1.388   white
    before                     0.439   0.2612     0.905     0.0907   |         0.434   0.1906     1.388   white
    shadow off                 0.571   0.0536     1.312     0.1256   |         0.434   0.1906     1.388   white
    transmit off               0.435   0.1919     0.901     0.0900   |         0.435   0.1920     0.901   grey, both unshadowed
    0xd8d2c4, transmit off     0.439   0.2612     0.905     0.0907   |         0.435   0.1920     0.901   grey, both unshadowed
    ship, wall                 0.498  -0.1953     1.001     0.0854   |         0.317  -0.1418     0.998   white
    shadow off, wall           0.571   0.0536     1.312     0.1256   |         0.317  -0.1418     0.998   white
    furnace (uniform field)    globe over ball x1.0000; the build before x0.6511; twice the gain x1.3550
    night, lit                 x1.0000 of the build before's mean, cast 0.3185 in both, top cap 0.399 (no clip)
    night, unlit               0.0000 of the lit globe

What it asserts (16 checks, with a selftest of 25 on the instrument and on doctored reports):

- **The shadow.**
  - A wall between the sun and the lamp shades the globe's sun side as it shades the ball's.
  - With the term off, the wall changes nothing on the globe.
  - In open sun, the lookup at the hit takes nothing off a sunlit globe.
- **The colour.**
  - With the transmitted light and the shadow held off on both subjects, the underside's cast is that of a
    neutral grey ball of the shell's luminance.
  - 0xd8d2c4 reads 0.04 or more warmer than that grey ball.
  - The shipped underside is no more orange than white in the same light: the reviewer's bound, defined on
    this page's own white. The build before fails it.
- **The transmitted light.**
  - under/top lifts by at least 0.10 over the ball's, and with the light off it is the ball's.
  - globe/sky rises by x1.10 over the build before, and without the light it does not.
  - In a uniform field the lossless shell is as bright as the white ball, while the build before reads its
    albedo and twice the gain reads brighter than white. That last one is energy, measured: the furnace test.
- **The night.** Read through a linear tone map at an exposure that puts the lit globe at 0.4, so below the
  clip, a lit globe's mean is within 1% of the build before's and its cast within 0.01. An unlit globe at night
  is a small fraction of it.

**Two wrong versions of the page, both found by the page itself.**

1. **One camera between the globe and the ball.** It saw the globe 5.7 degrees from its sunward side and the
   ball 5.7 degrees from the other side, under a sun on the right.
   - **What it printed:** the colour check passed at 0.0115 of cast against the white ball, then at 0.0104
     against a grey ball of the shell's albedo, both under a 0.012 bound. I wrote "0.010 of cast, the two
     shadow paths" into the page and the gate.
   - **What it was:** that 0.010 is two terms of opposite sign. With the shadow off on both subjects the view
     alone put the shell 0.031 warmer than a grey ball of its own albedo (0.2063 against 0.1755). The shadow
     paths were the other term, -0.021, below. Both comments now state the two terms (46e520c).
   - **The fix:** each subject is seen head on by its own camera. Unshadowed, the impostor and a 128x96 sphere
     in the same grey then match to the fourth decimal: under/top 0.435 and 0.435, cast 0.1919 and 0.1920, top
     cap 0.10265 and 0.10264.
   - **The rule:** an A/B of two subjects needs each subject seen the same way, or the view is a term in it. A
     small residual can be two large terms cancelling.
2. **`flat` is a reserved word in GLSL ES 3.0.** The sky dome's uniform took the page down on its first run,
   so it is `uFlat` now.

**One residual the gate prices rather than removes: the shell shades its own terminator.** In open sun, head
on, with the transmitted light held off:

- the shell loses 1.7% off its top cap and 3.9% off its underside, and reads 0.021 bluer underneath;
- the grey ball is identical with its shadow on and off;
- with the light on, the loss is 1.3% and 2.1%, and the sun side 0.4%, which the gate allows up to 3%.

**The cause.** The shell's shadow-map depth is its own FRONT surface (`globeDepthMaterial`), so near the
terminator the PCF taps compare the hit with the sphere bulging toward the sun beside it. A three mesh draws its
BACK faces into the map. At dusk in the district the term takes 8-11% and 20-23% off, so building shade is most
of it. Moving the globe's depth to its back surface is #140/#141's shadow to re-derive, so it is not done here.

**Restated in the same change:**

- `tools/globe-round.html`'s shading section compares the impostor's GEOMETRY against a 96x64 sphere in a
  plain 0xd8d2c4 material. It now draws the shipped head in that plain material's finish
  (`GLOBE_FINISH_BEFORE`) for the comparison and restores it after, so it keeps measuring geometry. The finish
  is globe-glass's to judge.
- `mutation-sweep`'s `globe-unpatched` row had gone STALE, because the material is now built before it is
  patched (the finish's uniform has to be on it first). It is repointed by its intent: the patch line dropped.

**Mutation rows, each run alone.** Each row ran through `--only`, so through the whole 58-entry list, in 2.8-3.6 minutes, with the tree clean after
every one. All six are caught, and the five new ones by globe-glass alone. The sweep prints only the first
check a row trips, so for the three rows marked * the rest were named by applying the row by hand:

    globe-shadow-off       the wall, the globe x1.000 against the ball's x0.614
    globe-shadow-centre *  open sun x0.723 (a lookup at the centre shades a sunlit globe by 28%), the wall x0.940,
                           and the lift (+0.087)
    globe-warm             the colour, 0.2612 against the grey ball's 0.1920
    globe-transmit-off  *  the derivation (0 against 0.5516), the lift (-0.009), globe/sky, and the furnace
    globe-transmit-mean *  the clip (a byte at 255), the wall (x0.830, under half the ball's drop), and the
                           furnace (x2.791 of a white ball)
    globe-unpatched        (repointed) globe-level, globe-round and globe-glass

Nothing else on the list reads an unlit globe, which is why the five new rows fall to one gate. globe-level
lights it, and globe-round now compares its geometry in the plain material's finish.

**Captures, two page loads per framing, and why not one.**

- **The arms:**
  - BEFORE is `d142r2b`, the working branch at 8d0f36a: today's build, with the street lamps lit at dusk by
    `lampsOn`. It is served from an export.
  - AFTER is `d142r2`, this tip: the photocell plus the frosted shell.
  - Both are captured at corridor and fivepoints, at dusk, night and golden, with no traffic and no
    pedestrians, and the cloud deck pinned at 20 s in both.
- **One load was possible and was not taken.** Every rendering difference between the two builds is switchable
  at runtime: the street-lamp switch in `TimeOfDay.apply()`, the pool's per-frame switch and the finish. But an
  emulated BEFORE is not the build, and the real one is in hand.
- **The two-load protocol registers here.** Round 1's pair, built the same way, differed by 10 isolated pixels
  at corridor night, and this one by none (below).

The reviewer's three statistics in its own boxes on the pair, `globe-glass --reviewer` with GG_PAIR
(docs/globe-glass-reviewer-d142r2b-d142r2.json). Each cell is under/top, cast, globe/sky:

                       BEFORE d142r2b         AFTER d142r2
    corridor main
      dusk             0.695 0.435 0.771      0.689 0.249 0.722     the lit build against the frosted unlit globe
      golden           0.531 0.314 0.336      0.839 0.137 0.615     unlit in both: the finish alone
      night            1.010 0.003 1.059      1.010 0.003 1.059
    fivepoints top-left
      dusk             0.509 0.444 0.659      0.488 0.267 0.625
      golden           0.510 0.322 0.507      0.775 0.189 0.850
      night            1.000 0.003 4.100      1.000 0.003 4.100
    fivepoints left
      dusk             0.584 0.411 0.637      0.528 0.268 0.581
      golden           0.547 0.300 0.521      0.670 0.194 0.770
      night            0.998 0.004 4.096      0.998 0.004 4.096

**What changed in the frame.** Pixels over 4/255, counted against round 1's projected globe circles plus
1.5 px (a one-off count, not a committed tool):

    corridor    night     0 px, and the largest difference anywhere is 1 level
    fivepoints  night    14 px in specks round (490-610, 586-608), the red car round 1's reviewer also found
    corridor    golden  557 px, 524 on a globe
    fivepoints  golden 2,502 px, 2,388 on a globe
    corridor    dusk    654 px, 524 on a globe
    fivepoints  dusk   3,186 px, 2,388 on a globe

- **Night is the control and holds.** So two page loads register here to the level.
- **Golden is the finish alone.** Every globe is brighter: luma 152 -> 196 on the top-left one. At fivepoints
  most of the 114 px off a globe hug the two nearest globes, as their bloom; the rest are specks of up to 19 px
  that I did not attribute.
- **Dusk is the finish plus round 1's photocell.** Two things go off besides the globes:
  - a lamp's specular lobe on corridor's facade, 66 px round (1040-1080, 400-440), max 129, luma 76.6 -> 37.5;
  - #148's hotspot at fivepoints, 616 px at (1120-1160, 240-320), max 146: a lamp's glint on building 401's
    wall at grazing incidence, and the reviewer's one mark against the lit build.

**The blind set** is docs/shots/blind, six pairs, with the key beside it at
docs/shots/blind-key-d142r2b-d142r2.json (untracked, not read). `blind-compare` refused without `--force`: 6 of
6 pairs carry under 8% of samples over 4/255 in any band (0.06-0.42% in the best band). The arms are what they
should be: BEFORE was served from the 8d0f36a export on :8284 and AFTER from this tree on :8285, and the
differences lie on the globes, a lamp's lobe and #148's hotspot (above). So the set was shipped with
`--force`, and that is the reason. The change is a few hundred to a few thousand pixels a frame, by design.

**Not measured, or open:**

- How much a real lamp globe absorbs. The gain is the lossless upper bound.
- The reviewer's own cap mask. Absolute under/top at corridor and at the box-cropped left globe depends on it.
- How the shell reads at noon. It is not captured: the gate's light is dusk, and the district probe ran dusk,
  golden and night.
- Whether golden is now too bright. The shell takes golden's globe/sky from 0.34-0.52 to 0.62-0.85, x1.5-1.8,
  and its under/top to 0.67-0.84. A frosted globe in a low sun does glow, but the review is what will say.
- Weather reaching the light on surfaces before the hour is re-applied, round 1's third finding, is not this
  round's.
- `mission-test`'s wall-clock line (`update() does not scale with stage count`) read x2.41 once at load 15,
  with three browsers alive on the box, and x0.95 and x1.01 straight after. That was the box.

#### #142 round 1's blind review, the record as the working branch carried it at 8d0f36a, kept verbatim (the heading above is round 2's)
### #142 OPEN, THE PHOTOCELL REFUSED BY BLIND REVIEW (THE LIT BUILD PREFERRED IN BOTH DUSK PAIRS, SLIGHT) — at the dusk preset a real street lamp is off, and turning ours off shows that an unlit globe is an orange opaque ball
**Built on wip/dusk-142 (5e8b7c9, 32 commits from a2e0626), which carries the round's full record and its
tools; not merged.** The street lamps were put on a photocell and the cars kept `lampsOn`, from the page's
own light meter: `tools/dusk-lamps.mjs` parks an albedo-1, specular-free, unshadowed patch face up in front
of each hero lens and reads the horizontal illuminance off the HDR target, 1,623.9 lux at the dusk preset
(sun 27.5 + sky 1,596.5), x100.6 the 16.146 lux (1.5 fc) a photocontrol turns on at, x35 under heavyRain.
Every other emitter at dusk is unchanged by it (x0.998-1.000 with the pool off), the "lamps" #136's reviewer
saw at corridor and fivepoints are the LightPool's specular lobes on facades (589.5 of a pixel's 648.4 nits;
4,184 falling to 202), and the emissive is not what makes the globe orange: with it off every globe is
WARMER, (R-B)/luma 1.20-1.41 -> 1.30-1.52, the orange being its sunset side. boot-check PASS 127,
daynight-sweep PASS, nine mutation rows caught.

**Blind review (2026-11-18): the build before it, slightly, in both dusk pairs.** Four pairs, corridor and
fivepoints at dusk and night, A and B reassigned per pair. The night pairs are the control and held: the
reviewer found corridor night differing by 10 isolated pixels at one level and fivepoints night only on a
car, and called both "no preference". At dusk it preferred the LIT build (d142b) in both, slight, measured in
linear light within one frame (unlit d142 against lit d142b):

    globe underside / top           corridor 0.473 vs 0.625     fivepoints 0.377 vs 0.530 (and 0.390 vs 0.506)
    underside (R-B)/(R+G+B)         corridor 0.541 vs 0.438     fivepoints 0.538 vs 0.436
    globe / the sky beside it       corridor 0.59  vs 0.82      fivepoints 0.537 vs 0.659 (and 0.508 vs 0.636)

"A's look like orange, opaque balls", where B's "look like glass" — and no light in the frame throws more than
0.33 of (R-B)/(R+G+B) onto white (a white car's sunlit side 0.332, brick 0.328, the cloud deck 0.277, the
asphalt under the lamps -0.09), so BOTH arms' undersides are more orange than anything could make them, and
the unlit one by more. Its one mark against the lit build is a wall hotspot at fivepoints (1130..1158,
245..287) from a lamp with no visible head, filed as #148. So the photocell is right about the switch and
wrong to ship before the globe: an unlit globe has to read as frosted glass first, and this one reads as a
matte ball (the reviewer's crude model puts an opaque white ball at an underside/top of about 0.36 and a
translucent shell at about 0.55). What the round found and did not fix is that next job: the lamp heads cast
shadows and do not receive them (16-19% of an unlit globe is direct sun), the globe's base colour is warm
(0xd8d2c4), and weather does not reach the light on surfaces until the hour is re-applied. The next
round's arms are an unlit frosted globe behind the photocell against today's lit one.

#### #142 round 1, the record as it stood on wip/dusk-142 at 5e8b7c9 before the blind review, kept verbatim
### #142 FIXED (not yet blind-reviewed) — at the dusk preset a street lamp is OFF: the light on the street is x100 a photocell's turn-on, so the street lamps answer to a photocell and the cars keep their lamps

**The first question, answered by the page.** `tools/dusk-lamps.mjs` (new) parks an albedo-1, specular-free
(MeshPhysical, specularIntensity 0), unshadowed patch face up 2.4 m in front of each hero lens and reads pi
times its radiance off the HDR scene target — the horizontal illuminance, which is the quantity both standards
below are written in. At corridor dusk, base build (a2e0626, served from an export):

    meter, corridor dusk     1,576.3 lux = pool 10.4 + sun 31.0 + sky 1,535.0
    the module's quantity    1,623.9 lux = sun on the horizontal 27.5 + skyDelivery() 1,596.5 (the dome's integral)
    ANSI C136.10 turn-on        16.1 lux (1.5 fc)          x100.6 under the light on the street

(The meter's "sun" is 13% over the closed form because TimeOfDay.follow() recomputes the district bounce from
the sun's intensity every frame, so switching the sun off also removes its share of the bounce. The meter's sky
is 0.96 of the dome's own integral, the roughness-1 PMREM's usual shortfall.) The 1,764 lux the entry quotes is
the meter from before the sky stopped being delivered twice; daynight.js's own table has 1,409 after it and the
bounce has been added since.

**The standards.** A street lamp switches on a photocontrol. Specified to ANSI C136.10, it turns on at 1.5 fc
(16.1 lux), off at no more than 1.5x that, and reads only the sun and the sky: Riverside (CA) Public Utilities
Specification No. 1-6.3 rev. 3 (2019), sections 2 and 5 ("Turn-on: instantaneous calibrated at 1.5 fc. Maximum
ratio of Turn-Off to Turn-On is 1.5:1 ... Blind to LED and HID light, reacts only to sunlight"), and NSi
Industries' TORK ZB124 sheet, listed to ANSI C136.10-2010 ("Turn On Light Level: 1.5fc Instant. Turn Off Light
Level: 2.2fc"). The standard's own text is not public and was not read. A car's automatic dipped beams answer to
UN Regulation No. 48, Annex 13 (OJ L 347, 30.9.2021): ON under 1,000 lux, OFF over 7,000, the maker's choice
between, "measured on a horizontal surface, with a cosine corrected sensor"; Florida s. 316.217(1)(a) requires
lighted lamps "at any time from sunset to sunrise including the twilight hours". The dusk preset's sun is 3.15
degrees up (0.055 rad): 18 to 20 minutes before sunset at Sarasota's 27.3 N, where the sun falls 11.9-13.3
degrees an hour at the horizon (15 cos(lat) cos(dec) sin(H0), equinox to solstice, sunset at -0.833).

So at the same light the two standards part: the street lamps are off (x100 their turn-on) and the cars may be
on (inside R48's band). One switch, `lampsOn`, was serving both.

**What emits in the frame at dusk, and what switches it.** Every pixel whose emitted part (the #114 tag's share
times its luminance) reaches 0.01 exposed, as connected components, each identified by a raycast at its peak and
read again with the globes' emissive off and with the pool off. Corridor, base build:

    what                                         peak nits   exposed   switched by
    traffic-signal lenses (props, propMat)       745-2,934   0.38-1.51  always: "signal lenses burn day and night"
    emitted light on the pavement by the shops   485-1,516   0.25-0.78  the hour (shop spill, src/signage.js)
    shopfront trim, lit                          255-361     0.13-0.19  the hour (TRIM_EMISSIVE dusk 144)
    shop signage                                 188-328     0.10-0.17  the hour (SIGN_EMISSIVE dusk 430)
    street-lamp globes                           131.6       0.068      the street lamps (`furniture.setLit`)

Every component but the globes reads x1.000 with the globes' emissive off and x0.998-1.000 with the pool off, so
none of them is a street lamp or lit by one. (Two components the raycast names "lamp:pole", 178-381 nits at the
foot of lamp 285's post, are not globes — they read x1.000 with the globes off and are not 131.6 — but an emitter
behind the post that the ray stops short of; the "pavement" ones land on the sidewalk without naming the emitter
drawn there. Neither is a street lamp.) So at dusk the street lamps' globes, at 131.6 nits, sat under every
signal, shopfront and sign in the frame (only the lit office windows, 83 nits, were dimmer): the frame's own
hierarchy already said the street lamps were not doing much.

**The reviewer's corridor "low lamp" is not a lamp.** Its box [1025,405,1100,465] holds no globe (the nearest,
lamp 285's inner, projects at x 903). Its brightest pixel, at (1056,437), is the midOffice facade 42.9 m out and
5.7 m up: 648.4 nits at dusk, 58.8 of them left with the pool off, so the pool puts 589.5 nits there; at night
it reads 589.7, and 0.0 with the pool off. The same light at both hours, because it is a LightPool light's
specular lobe on the facade — the phenomenon #136 named "a light with no fixture" (#136's disc was at about
(975,454) in its own frames; which light makes this one was not traced). At night it is 110 exposed and reads as
a lamp; at dusk the pixel is 0.33 exposed, 0.30 of it the lobe, and reads as an unlit one. Nothing in that box is
a fixture at either hour.

**What the pool added at dusk.** At the corridor camera: 10.4 of the meter's 1,576 lux (0.66%), 0.11% of the
frame's luminance, 2,119 pixels lifted over 5%, 49 over 25% — and its one visible piece is that lobe, x10.0 the
pixel without it. At night the same ten lights are 10.3 of 10.8 lux at the meter and 65% of the frame.

**The reviewer's fivepoints "wall lamp" is the same thing, brighter.** Its box [1095,230,1205,315] holds no globe
either. Its brightest pixel, (1133,273), is the retailStrip facade 17.8 m out and 6.6 m up: 4,184 nits, 2.15
exposed (the reviewer's "peak 0.72" is in their own units and was not reproduced), and 202 nits with the pool off. The
nearest lamp head to that point is lamp 831's, 5.6 m away (placeStreetLamps offline, the page's own indices:
lamp 831's two globes are the pair just left of the box). So the two lamps that "contradict each other" are one
mechanism, a pool light's specular lobe on a facade, at two geometries: 0.30 exposed at corridor (dark) and 2.15
at fivepoints (glints). Neither is a fixture, and neither is the globe the review was about. The pool's next
brightest pieces at fivepoints dusk are glints on the player's car glass (653 and 516 nits, x2.5-3.1 the pixel
without the pool); over the frame it adds 0.12% of the luminance, 1,537 pixels over 5% and 148 over 100%.

At fivepoints the same table of emitters holds, with one addition: the player's car's lamps, 9,032 nits (4.64
exposed), lit by `lampsOn` and untouched by either switch (x0.998-1.000). The globes again draw 131.6 nits under
the signals (2,717), the trim (2,318) and the car.

**The second question: the globe, with its emissive on and off on the SAME pixels.** Every street-lamp globe in
frame (both of each lamp's, off the module's own LAMP_GLOBES and each lamp's instance matrix), its core where the
pixel carries the material's own emitted luminance to 10%, against a ring of sky 1.4-2.2 radii out — sky by the
composite's own rule (depth >= 0.999999), so a facade or a frond behind the globe is not "sky". Luminance in the
HDR target, so the ratio is exposure-free; warmth as (R-B)/luma:

                                    globe / its sky ring                    (R-B)/luma
                                emissive on   off      sky alone      on          off         ring
    corridor, 11 globes          0.61-1.70    0.48-1.34     -       1.26-1.41   1.36-1.52   0.38-1.11
      the 4 at r >= 3 px         0.85-1.08    0.66-0.83     -
    fivepoints, 9 globes         0.67-1.46    0.53-1.13   0.43-0.93 1.20-1.37   1.30-1.50   0.24-1.10
                                                          (sky alone: (R-B)/luma 1.09-1.30; the sun 16-19% of an unlit globe)

**The emissive is not what makes the globe orange: switching it off makes the globe WARMER**, on every globe in
both frames. 0xffd9a0 alone is (R-B)/luma 0.88, and it is added to a base that reads 1.30-1.52, so it dilutes the
orange. The orange is the light the globe's visible side is lit by: a neutral albedo-1 patch standing vertical and
facing the lens at fivepoints reads (R-B)/luma 1.33 under 2,696 lux, and 1.14 under the 2,230 of it the sky gives
with the sun off. Both hero cameras look along +x down Main Street (waypoint 3 to 4) and the dusk sun stands
155.9 degrees from that view, so the side of anything that faces them faces the sunset, while the ring of sky
behind a globe is the sky away from it, 0.24-1.11. An unlit globe lit by the west and seen
against the east is warmer than its sky and, being an opaque diffuser of albedo 0.65 (0xd8d2c4), mostly darker
than it — which is what a pale object facing a sunset does. Two smaller terms on top, measured and not changed
here: the base colour is itself warm (0xd8d2c4 is (R-B)/luma 0.21, where opal glass is near neutral), and the
head mesh CASTS shadows but does not RECEIVE them (`StreetFurniture._instanced` sets castShadow only), so a globe
in building shade still takes the 3-degree sun's whole beam — 16-19% of an unlit globe at fivepoints. Both are
filed below rather than folded in: neither is a switch.

**So the dusk globe is an unlit globe now**, at 0.53-0.83 of its sky ring for the near ones and warm, where the
lit one was 0.67-1.08 and a little less warm. The level question does not arise. Had the lamps been lit, the same
reads price it: for a near globe to read twice its sky ring at dusk the emissive would need 600-960 nits over its
lit base, 1/3 to 1/5 of the physical luminance and x4.5-7.3 the shipped level; #136's own glare table puts 1/10
at 4.4 globe radii at 58 m against its x3.0 bound, so one level cannot serve both hours, and a level per hour is
the second term #136 refused.

**After the change, the same probe on the same cameras** (the tree at 9f5d797, served live). Corridor dusk: the
street lamps off by their cell (1,623.9 lux, R48 "either"), no pool light lit, the globes' emissive 0; the meter
1,565.9 lux = sun 31.0 + sky 1,535.0 and nothing else, which is the base build's pool-off reading to the decimal;
the reviewer's box reads 108.384 nits, the base build's pool-off mean to the third decimal, its peak now a shop
sign (442.6 nits) with the lobe gone; the emitter list is the base build's, line for line; and the frame mean,
181.965 nits, is the base build's state D (pool off and globes dark) to the third decimal — two page loads, so
that equality is also the registration of the pair. (That run's globe ROWS are void: the probe found a globe's
pixels by its emission, which an unlit build has none of; fixed at f6dd36d, and the base run's state C is the same
light on pixels its emission verified.)

**Weather cannot move the decision.** The cell is decided in apply(), so the probe snaps to heavyRain (overcast 1,
turbidity 4.4), re-applies the hour — the synchronous dome refresh apply() does — and reads the cell: corridor dusk
goes from 1,623.9 to 564.8 lux (sky 1,596.5 to 537.3), x35 the turn-on, still off, and back to 1,623.9 on clearing.
The scene's sun keeps its 27.5 lux under overcast — no weather state dims the DirectionalLight, which is its own
question — so the sky alone is 537 lux, x33. (A first version read 4 frames after an asynchronous snap without
re-applying, and saw clear and heavy identical to the hundredth: not a measurement of weather.)

Fivepoints dusk after the change (f6dd36d, the probe fixed): the meter reads 1,565.9 lux = sun 31.0 + sky 1,535.0,
the corridor's figure to the hundredth (one dome, one PMREM: the base run's 876.9 there was the box); the reviewer's
box reads 229.679 nits, the base's pool-off mean exactly, its peak now open sky (620 nits) with lamp 831's lobe
gone; the frame mean 294.374 against the base's state D 294.376. The globes, found by one read lit at the module's
level and measured unlit, read 0.525-1.131 of their sky ring — the base run's state C to within 0.009 on every
globe, the largest gap on an inner globe its twin's pool light had lifted 1.4% in the base. So the base run's state
C is the after build's globe, measured on pixels its own emission verified. (With the pool off in both reads, 69
pixels still differ between two frames, all on the player's car: the speckle #136's review found and did not
explain, not this change.)

**#141's footprint stays with the cars, and at dusk it is the sky's.** It keyed on `lampsOn` and its comment
justified dusk by the street lamps. With them off, `tools/shadow-bias.mjs` at fivepoints dusk on the changed
tree (915fd8c), arms `shipped` and `noContact`, one page.evaluate (registration max relative difference 0), the
road under the body over its ring:

                               HDR, before the AO           composited
                               without     with            without    with
    the red car, 26.9 m         0.613      0.245            0.082     0.072
    a parked coupe, 22.3 m      0.770      0.378            0.156     0.143

At dusk the sky lights the road under a car at 61-77% of the open road around it, because no shadow map carries the
sky; the footprint takes it to 25-38%, which is the profile's own sky term (src/carcontact.js: the sky's share
through one side is sin^2(atan(h/d))) doing at dusk what it does for the lamps at night (its night pairs were
0.773/0.326 and 0.836/0.394). As at night, the composited pair moves less (-9 to -12%) because the AO already
darkens most of the gap. Keyed to the photocell it would switch off exactly here, which is the row
`contact-follows-photocell`. The comment says so now; the switch is unchanged.

**The captures.** hero-shots, one process per framing, clouds frozen at 20 s, `traffic=0`, no crowd, dusk and
night: `d142b` from an export of a2e0626 on :8284, `d142` from this tree on :8285 (src at 915fd8c). Both logs open
`cloud deck: frozen at 20s` and settle the camera on the streamer's quiet (`corridor: camera at (112.4, -163.8),
back -55, 11.2 m clear of the nearest footprint`; `fivepoints: camera at (31.5, -156.8), back 26, 5.1 m clear`).
Frames and per-framing audits are committed (03844bd): `docs/shots/d142b-*.png`, `docs/shots/d142-*.png`,
`docs/d142b-*-audits.json`, `docs/d142-*-audits.json`.

The pair is registered: 83 chunks, LOD 16 near / 67 far, and draw calls and triangles identical between the arms
at both hours — 177 / 573,413 and 164 / 567,007 at corridor, 200 / 621,569 and 186 / 599,602 at fivepoints. So the
ten pool lights cost nothing in the gate's units: no shadow maps, no draws. Lit point lights 10 -> 0 at dusk and
10 -> 10 at night, the after build's audit reading the cell at 1,623.94 lux (off) and 0.41 (on), and `implausible`
empty in all eight.

What differs, as connected components of pixels over 4/255, each placed against the globes dusk-lamps projected
in the same frame:

    corridor dusk      628 px  0.044% of the frame   498 on 15 street-lamp globes (max 53), 78 on the midOffice
                                                     lobes (max 129, the reviewer's "low lamp"), 52 in small pool
                                                     glints
    fivepoints dusk  3,271 px  0.227%                2,474 on 12 globes (max 65), 616 on the retailStrip lobe
                                                     (max 146, the reviewer's "wall lamp"), 42 on the player's
                                                     car glass (the pool's glints, max 95), 139 small
    corridor night       0 px                        byte-for-byte within 1/255
    fivepoints night    62 px  0.004%                all on the player's car, x 484-732, y 555-604: the speckle
                                                     #136's review found and the dusk-lamps reads put at 69 px
                                                     with the pool off in both arms; not this change

So the dusk change is exactly the globes going unlit (mean sRGB luma 155 -> 130 on lamp 283's outer globe, 21.7 m out) and the
pool's lobes going out, and nothing else in either frame moves past 4/255 — no tail lens, no road, no facade. The
night pairs are the control.

**The blind set.** `node tools/blind-compare.mjs d142b d142` refused, correctly: all four pairs under its 8%
signal floor in every band (corridor dusk 0.07%, fivepoints dusk 0.52%, night 0% and 0.01%). Built with `--force`,
because neither reason the refusal guards against holds — the two arms are two builds (the audits differ in lit
lights at dusk and the differing pixels sit on the globes the probe projected), and the change is small in area by
construction (the pool was 0.11-0.12% of the dusk frame), with the night pairs the byte-identical control that
says the pair is registered. `docs/shots/blind/` (untracked), four pairs, A is the before arm in 2 of 4. The key is
`docs/shots/blind-key-d142b-d142.json`, untracked, and was not read.

**The gates.** `boot-check`, BOOT_PORT 8283 at 03844bd: `BOOT: PASS — 127 checks in 926 s`, opening `BOOT CHECK / dom in
0.7 s`. Its photocell lines read the boot hour at 1,602.6 lux (sky 1,575.1 on one path), x99.3 the turn-on, every
street lamp off with the cars on and no flag; night at 0.4 lux with ten pool lights lit by the host; and back at dusk
1,623.9 lux (sky 1,596.5), dark again. The first-boot reading is 1.3% under the re-applied one, which is the
1,596.5 the probe and hero-shots read after their own apply(); what the dome's integral holds at first boot that
it does not after a re-apply was not traced. Either way x99-100. The offline list's 34 node gates: `34 of 34 green in 142 s` (photocell 11 checks in 0.27 s,
its selftest 13).

The offline list's browser half: `18 of 18 green in 77 s` — globe-round 13 checks, its selftest 28, globe-level
12 and 15, globe-order's selftest 13, bloom-lit 14 among them. So the whole offline list is 52 of 52.
`daynight-sweep`, from an export of 915fd8c on :8282: `LIGHTING SWEEP: PASS` in 22 minutes, all four hours inside
the plausible envelope with `implausible` empty; dusk's audit reads the cell at 1,623.941 lux against its 16.146
turn-on, R48 "either", street lamps off, cars on, 0 lit point lights; the three negative tests caught (lamps at
26 cd, the sky delivered twice, the bounce off). Its first attempt died at the NIGHT screenshot's hard-coded 150 s
bound after noon, golden and dusk had landed, so that bound is `SWEEP_SHOT_TIMEOUT` now (2b89f92), the sibling
of hero-shots' — the re-run used 1,200 s. Its record is committed beside the 2026-09-25 baseline rather than over
it, as `docs/daynight-d142.json`: against that baseline the triangle column moved at every hour (noon +1,621,
golden +4,901, dusk -216, night -349), which is two months of other rounds and not this change — the captures'
audits hold draw calls and triangles identical between the arms. `mutation-sweep --selftest`: 19 checks, PASS.

**The rows.** `mutation-sweep --only <id>`, one at a time from a clean tree, page gates on :8287, the tree clean
after each and after the last (03:34-03:53, 2.2-2.8 minutes a row):

    photocell-lampson      caught by photocell and its selftest   the verdict at dusk, the globes, the pool (6 FAILs)
    photocell-level        caught by photocell and its selftest   "the turn-on is ANSI C136.10's 1.5 fc, in lux:
                                                                  16.146" reads 1.5, and the x10 margin fails
    photocell-sun-only     caught by photocell and its selftest   the cell recomputed off the lights: noon 90,088
                                                                  against 103,164
    photocell-apply-globe  caught by photocell and its selftest   the globes follow the cell: dusk lit at 131.5 nits
    photocell-apply-pool   caught by photocell and its selftest   the LightPool follows it: dusk 1/1
    photocell-audit-deaf   caught by photocell and its selftest   a lit street lamp at an hour its cell holds off: []
    dusk-cars-dark         caught by photocell and its selftest   the cars inside R48's band at every hour

Every offline row is caught by the new gate and by nothing else in the list, which is what a rule no other gate
reads looks like — so its coverage rests on one file, and the page-side second protocol is boot-check's arm, which
these runs did not include (`--browser` was not passed; the two host rows below are boot-check runs of their own).

The two host rows, each a full `boot-check` run against an export of this tree differing from it in one line of
district/main.js, on its own port:

    photocell-frame-pool       :8288  BOOT: FAIL — 2 of 127 in 868 s, exactly the two checks written for it:
                                      "...holds every street lamp off there" (10 pool lights on at the boot hour,
                                      and the audit's own flag up: "street lamps are lit while their photocell reads
                                      1602.6 lux") and "...is dark again back at the boot hour" (10 lit)
    contact-follows-photocell  :8289  BOOT: FAIL — 2 of 127 in 757 s: the footprint's "at the boot hour the cars'
                                      lamps are lit ... and the host feeds it every parked car" (visible false at
                                      dusk) and "by day it draws nothing, and back at the boot hour it draws every
                                      car again" (dusk visible false)

So nine rows, nine caught, none by a timing line, and the tree clean after every one.

**The pool's price at dusk, in the frame's own units.** In the gate's units it was nothing: the ten lights carry no
shadow maps, and the captures' audits read draw calls and triangles identical between the arms at both hours. Its
cost was per FRAGMENT. three counts only the lights it can see (`traverseVisible` -> `pushLight`, and the pool hides
a light it switches off) and keys every lit program on `numPointLights`, so the loop length is read straight off the
compiled fragment shaders, `uniform PointLight pointLights[ N ]` (a scratch probe, not committed): at the boot hour
the base build's 20 lit programs ALL carried a ten-light loop — every lit fragment of the dusk frame evaluated ten
point lights, for a pool that put 0.66% of the meter's light and 0.11% of the frame's luminance on the street — and
this build's 20 carry none. The cost moves rather than vanishes: this build's first switch to night compiles 32
programs (the 20 lit ones again with the loop, and 12 unlit) where the base compiled none, because the pool's on/off
boundary moved from golden|dusk to dusk|night; by the same mechanism the base pays it on its first switch to noon or
golden (not measured). Not timed: a SwiftShader frame is not a GPU's.

**The decision.** The street lamps are OFF at the dusk preset, by a photocell computed off the light the hour
delivers, because every number above says a real one would be: x100 its turn-on on the page, x35 under the
heaviest weather, x24 even through the HemisphereLight's quarter of the sky offline. The cars keep `lampsOn`,
because R48 leaves 1,000-7,000 lux to the maker and the page reads 1,624. That one decision answers the frame's
contradiction (both "lamps" were the same lobe, and it is gone), removes nothing a player could miss (the pool
was 0.11-0.12% of the dusk frame), and leaves every globe an unlit globe at dusk, lit by the sunset — warm,
mostly darker than the sky behind it, and not orange because of the emissive, which it no longer has. Night does
not move (the cell is lit there, every number identical), and noon and golden cannot (both switches off). The
globe's level is untouched; it is the night's.

**The change.** `src/daynight.js`: `FOOTCANDLE_LUX`, `PHOTOCELL_ON_LUX` (1.5 fc, 16.146 lux), `PHOTOCELL_OFF_RATIO`
(1.5, recorded, unused: a preset is one light, not a falling one), `R48_ON_LUX`/`R48_OFF_LUX`, `daylightLux()`,
`photocellLit()`, `r48Band()` (lines 785-808); `TimeOfDay.photocellLux()` (line 1701), the sun on the horizontal
plus `skyDelivery()` — bounceDelivery's E_h, the dome's integral when its PMREM carries the sky and the
HemisphereLight otherwise; `apply()` computes it after the dome block and the hemisphere and drives the globes
(`furniture.setLit`), the LightPool and any registered lamp from it (lines 1665-1690), and the audit flags a lit
street lamp or lit globes where the cell holds them off and reports the cell, R48's band and both switches
(lines 1911-1918, 2005). `district/main.js`: the per-frame `lightPool.update` reads `tod.streetLampsOn` (line
2236) — it re-lit the pool every frame whatever apply() decided, which is exactly the shape of the per-frame host
line this file records twice; the cars (`setLights`, line 2248) and #141's footprint (line 2253) stay on
`lampsOn`, with the reason at each. `src/carcontact.js`: the footprint's comment says why it stays on at dusk
(the sky, line 39). Nothing else moves: facades and signage switch by hour (interior light and the shops'
own timers, not street lighting), and the traffic signals burn always. The parked cars' tail reflectors are
wired to the street lamps' flag (`StreetFurniture._lit`, "a reflector with nothing shining on it returns
nothing"), and the wire reaches nothing: `RETRO.scale` in src/carbody.js has been 0 since 35cba0b (2026-09-16,
"Parked lamps off"), so `retroEmissive` returns 0 whatever the flag says. The captures agree — no tail lens in
either dusk pair moves by more than 4/255.

**Gated.** `tools/photocell.mjs` (new, on both lists, 11 checks, 0.2 s): the real TimeOfDay through every preset
with a real StreetFurniture and LightPool in its scene. Offline the sky is the HemisphereLight's, so dusk reads
382.4 lux (sun 27.5 + sky 354.9), x23.7 the turn-on, and night 0.225 lux, x1/72: the quantity recomputed off
the lights, the verdict at every hour, every street-lamp switch following the CELL's reading (not the module's
own flag), the cars inside R48's band at every hour, the margin at least x10, and KNOWN-BAD, live: `lampsOn`
and the cell part at dusk and nowhere else; the audit flags each provocation alone and the shipped light
neither. `--selftest` (13): the measured report, eleven doctored reports, and the real module doctored to switch
by `lampsOn`. `boot-check` (+3, one restated): the globe's level is read at NIGHT now (the boot preset is dusk,
which the cell holds dark), and at the boot hour the page's cell reads the DOME's sky on one path at least x10
the turn-on, every street lamp is off while the cars are on, and the host lights the pool at night and darkens it
again back at the boot hour. `globe-round.html` lights its globe per hour by the cell read off its own white sun
and sky (dusk 966 lux off, night 0.62 on), so its dusk shading row is an unlit globe; its gated shading is noon's.
`globe-order` says a dusk run now reads no lamp light. `daynight-sweep` gates on an empty implausible list at
every hour, which the new flags keep (see its line below).

**Wrong on the way, in order.**

- **The previous attempt's photocell read a light the district does not have.** Its row said the old rule lit the
  lamps "at dusk at 382 lux": that is the HemisphereLight's closed form (900 x luma(0x93a9d6) = 354.9) plus the sun
  on the horizontal (27.5) — and in the district the HemisphereLight is at intensity 0, the dome's PMREM carrying
  the sky at 1,596 lux. Same verdict, a quarter of the quantity. This round's cell reads skyDelivery(), which is
  the dome when the dome carries the sky; offline there is no dome, the gate says so, and boot-check asserts the
  page's path.
- **The brief's and the entry's figure, 1,764 lux, is two re-derivations old** — the meter before the sky stopped
  being delivered twice. The brief's 3.2 degrees is 3.15 (0.055 rad), corrected in the comment that had copied it.
- **The hypothesis that the emissive makes the globe orange**, in the entry and in the brief, is refuted: off is
  warmer on every globe in both frames.
- **My first gate compared the globes and the pool against the module's own flag** (`streetLampsOn`) rather than
  the cell's reading, so a module that set its flag wrong agreed with itself; and it built the pool outside the
  TimeOfDay's scene, so the audit's flag could not see the injected light. Its selftest caught both before the
  first commit (the doctored real module failed none of the three checks it was written for).
- **The probe's selftest had three defects of its own**: an expected value off the colour's 0.9992 luma, a NaN
  pixel planted 25 px out for a 14-22 px ring, and a hand-rolled stride known-bad that read 15% off against a 20%
  bound. Rewritten to feed an RGBA plane through the function itself.
- **A shell loop dropped `.mjs`**: nine gates read rc=1 as `tools/photocell` and its siblings, ENOENT every one —
  CLAUDE.md's `runGate` trap, in my own loop, an hour after reading it. Rerun split into file and arguments: nine
  of nine green.
- **The probe's per-hour screenshot timed out at 180 s at load 9**, twice a run, which is most of why its evaluate
  "looked stuck". Opt-in now (DL_SHOT=1); hero-shots takes the frames.
- **The meter's box stood vertical through a horizontal patch** for the fivepoints base run, after I gave the fill
  patch its own box off the local XY plane: right for the fill (lookAt orients it), wrong for the meter (its
  geometry was turned into XZ). The meter read 876.9 lux with its sun at 0.53 of the closed form and its sky at
  0.54 of the dome — one common factor, a box's signature rather than a light's. Corridor's base run predates the
  edit. Fixed off the patch's own vertices (checked offline: old corners at y 1.62-1.98 round a patch at 1.80).
- **The first weather read could not move.** Four frames after snapping to heavyRain it read clear and heavy
  identical to the hundredth, because a snap refreshes the sky asynchronously, leaves the scene's sun alone, and the
  cell is decided in apply(). Re-reads re-apply the hour now.
- **Three waiters on one log, twice** — CLAUDE.md's "arm ONE waiter per subject". Harmless only because they
  grepped a file rather than `pgrep`-ed a name. And a two-hour chain of four probes armed at the start would have
  been killed during its last run; replaced by one job per run before it started any.
- **A process slip**: boot-check's and globe-round's restatements landed one commit after the change they restate
  (a58c97a after 1eee792), both pushed before any run, not in the same commit as CLAUDE.md asks.
- **This entry said the parked cars' tail reflectors "go dark at dusk with the lamps — a visible change the
  captures carry".** It read the wire (`_lit` -> `retroEmissive`) without its scale, which has been 0 for two
  months. The captures were what said so: not one differing pixel on a tail lens. One `grep` for the function's
  constant would have said it first.
- **The first BEFORE pass lost all four frames** to hero-shots' 180 s screenshot bound — four cores at load 13
  with three headless browsers alive, while the page rendered about thirty frames through each wait. The arm
  printed "2 FRAME(S) NOT CAPTURED" and exited 0, and the AFTER waiter chained behind it would have started on
  that exit; it was stopped and the bound made an environment variable (8fa80c9), 1,200 s for both arms.

**Not measured.** A photographed unlit globe against open sky, to set the dusk globe a target the way
`glass-census` set the glazing's: none in `reference/sarasota` resolves one (Worth's Block's globes all stand
against facades; Five Points' are a few pixels). ANSI C136.10's own text, which is not public: the 1.5 fc figure is
a utility's specification and a listed product's sheet, both citing it. Which pool light makes the corridor's lobe.
The emitter behind the "pavement" components at corridor (the raycast lands on the sidewalk). The receive-shadow
change and a neutral base colour, each priced above and neither made. The fivepoints base meter (void, see above).
Noon and golden hour, which the change cannot reach (the cell and `lampsOn` both off there, before and after —
the gate's noon and golden rows), so they were not captured. The seven offline rows under `--browser`, so whether
boot-check's arm also catches them is unmeasured. The frame time the ten-light loop cost (see the price above). Why
the first-boot cell reads 1.3% under a re-applied one. The blind set's verdict: it is built and not yet reviewed.

**Filed from this round, measured and not fixed** (inside #142 rather than as new numbers: another branch has
already filed a #145):

- **The lamp heads cast shadows and do not receive them** (`StreetFurniture._instanced` sets castShadow only). A
  globe in building shade takes the 3-degree dusk sun's whole beam: 16-19% of every unlit globe at fivepoints, and
  the warmest part of it. It also lights the globes at golden hour. Receiving shadows is one flag and moves every
  hour's globe, so it wants its own pair.
- **The globe's base colour is warm**: 0xd8d2c4 is (R-B)/luma 0.21 where opal glass is close to neutral, and it
  adds to the sunset's warmth on an unlit globe. With the emissive gone at dusk, the base colour is the whole
  globe at that hour.
- **Weather does not reach the light on surfaces until the hour is re-applied.** A weather snap refreshes the sky
  asynchronously without rebuilding the PMREM, and no weather state dims the scene's DirectionalLight: under
  heavyRain the sun keeps its 27.5 lux on the horizontal at dusk while the sky model's own sun falls by
  (1 - 0.93 x overcast). Found by this round's weather read, which had to re-apply the hour to see the sky move
  at all. Not measured on any frame.

#### #142 (as filed)
### #142 OPEN — dusk lamp globes read as painted balls darker than the sky behind them, and nothing says whether a lamp is lit at dusk
From #136's blind reviewer (2026-10-22), in BOTH arms, so not #136's doing: at fivepoints dusk the lantern
globes are 0.59-0.79 of the sky ring around them, with (R-B)/L 0.83-1.22 against the sky's 0.17-0.37 — an
orange ball, not a lit frosted globe. #136 sets the globe at one fraction (1/30) of its physical luminance at
every hour, and the dusk exposure is 1/1947, so the globe exposes to about 0.068 where a physical one would
clip. The reviewer could not decide either dusk pair with confidence above 2 because the frame contradicts
itself on the prior question: corridor's low lamp is dark at dusk while fivepoints' wall lamp glints (peak
0.72). Two questions, in this order: which lamps a photocell has switched on at the dusk preset's sun
elevation (3.2 degrees), and then the level a lit globe draws at that exposure, priced against #119's halo
refusal the way #136 priced the night.

**The first question has a number in the code already (2026-10-25), not yet checked on the page.**
`src/daynight.js`'s dusk preset records its light meter at **1,764 lux at the corridor camera**, sun, both
sky paths and the lamps together, and sets `lampsOn: true`. A street-light photocontrol switches on at a
few tens of lux at most, so by the game's own meter the street is about a hundred times too bright for a
photocell to have lit these lamps. Read that way, today's dusk globe is a LIT globe drawn too dim to read
as lit, and an UNLIT one would be correct, but it would need to be the colour of frosted glass under a low
sun and a bright sky, not the orange the emissive term adds. Neither reading has been measured.

### #143 MEASURED — the black is the projector cores; at noon the lamp body sits inside the photographed range, and from sun to shade it runs the wrong way
**The reviewer's number is a core, against a bonnet.** Sampled with `paint-tone --sample` on the corridor-noon
frame of the lamps-by-day round (`docs/shots/lamp-lamp1-corridor-noon.png`, the same near-left parked car):

    a projector core (albedo 0.020, by design)    168,765,4,3     0.0252 linear    the reviewer's 0.024
    the lamp body between the bowls               181,778,6,12    0.1263
    the lamp body outboard of them                212,772,8,14    0.1298
    the bumper paint under the lamp               170,808,60,15   0.0724
    the bonnet                                    120,742,60,12   0.2936

The lamp is not black: its body is brighter than the bumper paint under it and 0.44 of the bonnet. What reads
black is the two projector cores, a dark disc of radius 1.7 cm inside each 3.8 cm bowl.
On the current build (`docs/shots/l143-lamp1-corridor-noon.png`, 2026-11-17, after #125's frame fix lowered
the bowls and drew the light guide) the same car reads the same: core 157,782,4,3 at 0.0202, the body
173,782,6,10 and 204,778,12,14 at 0.1218 and 0.1244, the bumper 0.0724, the bonnet 0.2936.

**And the bonnet is a measurement of the sky, which this car makes worse than usual.** The census compares a
lamp's median with the same car's paint "facing the same way". These bodies lean their headlamps back
48.6-50.2 degrees (area-weighted, off every shell's buffer), the bumper under them stands within 7 degrees of
vertical, and the bonnet faces up: at noon, with the sun 75.6 degrees high, three different skies. The like
for like denominator is the nose paint BESIDE the lamp at its own tilt, the strip between the two lamps.

`tools/car-lamp.html` stands one car at a time from its own pool's module under the real light (src/sky.js's
dome and PMREM, src/daynight.js's sun and bounce, src/post.js's composite), as `car-arch.html` does, and
turns it so the sun is in front of, behind or beside the nose. A class mask by palette slot and face normal
separates the lamp, the paint at its tilt, the bumper and the bonnet. `car-lamp --selftest` proves the
boxes, the interior rule and the stride on synthetic frames (10 checks, each mutation-tested). On a white
car (0.80), lamp median over paint, the traffic, parked and player cars:

                               paint at the lamp's   the bumper under it   census, white cars
                               own tilt, beside it   (near vertical)
    noon, any sun bearing      0.24 - 0.36           0.49 - 0.99           0.14 - 0.53
    golden, sun on the face    0.32 - 0.38           0.24 - 0.33           0.14 - 0.17 in sun
    golden, sun behind it      0.15 - 0.19           0.17 - 0.28           0.21 - 0.53 in shade

The parked pool's rows are byte-identical to the fleet's, which is #125's frame fix holding. At noon, the
reviewer's hour, the lamp is inside the photographed range against paint at its own tilt and above it
against the bumper. **No change at noon.**

**What the census does say, and the build gets backwards.** A real lamp BRIGHTENS against its paint going into
shade (0.14-0.17 in sun, 0.39 and 0.53 self-shaded); the shipped face DIMS (0.32-0.38 to 0.15-0.19 at
golden). The census describes a glossy housing behind a clear cover whose brightness is reflected
surroundings, which the sun does not reach. This housing is a diffuse 0.09 that the sun lights like the paint.
One lever, measured: the housing as a metal (albedo x3, metalness 1, roughness 0.35) takes golden hour to
0.17-0.27 in sun and 0.21-0.24 in shade, toward the census. At noon, straight on, it mirrors the dome's lit
ground into the white panel #37 removed: 0.97-1.02 of the paint beside it, 0.84-0.90 linear. **Refused.** A
flat face reflects one direction, and a real reflector is a curved bowl, so a finish alone is the wrong
lever. The lever stays in `src/carbody.js` (`setLampHousing`; weight 0 is the build bit for bit, 12 page
runs identical to the byte) so a later round sweeps rather than rebuilds. Two caveats: the census has two
sun rows and three shade rows for white cars and records no sun elevation, and golden hour's low sun leaves
the dome's ground dim, which no photograph in it is known to share.

#### #143 (as filed)
### #143 OPEN — a parked car's headlamps read black at noon
From the 2026-10-25 batch reviewer, in BOTH arms (#125's record): at corridor noon the near-left parked
car's headlamp lens core reads 0.024 linear (0.036 in the old build) against its own bonnet's 0.345 — 7-10%
of the paint beside it. A real headlamp is a clear polycarbonate lens over a chrome reflector, so in
daylight it reads silvery, as bright as or brighter than the body round it; #37 removed the "flat white
fields" this lamp face used to draw, and the face now draws its bowls dark. Not measured: the lamp face's
response by hour on its own page (`tools/car-detail.html` draws the fleet's lamps from behind; nothing
draws a parked car's headlamps at noon), and a photographed lamp in sun to set the target against, the way
`glass-census` set the glazing's.

### #144 BLIND-REVIEWED TWICE; THE TERM SHIPS OFF AND STAYS OPEN — round 2, at each species' own k, a slight preference for the build WITHOUT it in corridor and none at fivepoints (round 1, at 0.905, a slight one FOR it); the light it adds peaks at the far side of a lit crown, where no lamp reaches, so a third round is the crown's own occlusion and not another k

**THE BLIND REVIEW OF ROUND 2 (2026-11-29), its two pairs decoded against the key afterwards.** One fenced
reviewer, four frames and no repository: the build `g144c` (k 0) against round 2's species k `g144d`, night
only, because corridor dusk is byte-identical between the arms. It placed the change in both pairs from the
pixels alone. Every differing pixel moved one way, only foliage moved, and the added light had one colour in
both pairs (linear r 0.623 / g 0.335 in corridor, 0.602 / 0.350 at fivepoints). Decoded:

    pair               preferred        strength   the reviewer's measurement (linear luma, within one frame)
    corridor night     the BUILD (k 0)  slight     a leaf card [1252,100,1290,130] over its sky: 0.48 in the
                                                   build, 0.72 at the species k; the lit crown's lamp-facing
                                                   face [880,318,900,345] over its interior [785,345,830,372]:
                                                   35.5 against 19.2, "halves the crown's modelling"; the light
                                                   the term adds across that crown rises x70 from 60-70 px to
                                                   190-210 px off its lamp at (973,296)
    fivepoints night   none             -          not visible at 6x: the crown's dark side [718,352,745,405]
                                                   0.00565 against 0.00526, about one sRGB level

Reproduced off the same four frames before quoting: face over interior 35.5 / 19.2 (0.5088 over 0.0143, and
0.5096 over 0.0266), the card 0.0244 / 0.0361 against a sky of 0.0504, and 261,123 corridor pixels brighter at
the species k, none darker, max 86. That last is the builder's own count, from an independent read.

**So the two rounds point opposite ways, and both are slight.** Round 1's reviewer, at k 0.905 on every
species, slightly preferred the term in corridor. Round 2's, at the species k (oak 0.450, queen 0.637, sabal
0.288), slightly preferred the build without it. Neither saw anything at fivepoints. With one reviewer a round,
two slight preferences of opposite sign are no evidence that the term helps, and the lower k is the smaller
change by construction. The term ships off, as it did. What merges is the per-species k behind the switch, the
stand-in spectra, `leaf-silhouette` and its rows, and `canopy-lamp`'s per-species checks.

**What the review adds is the reason, and it is not only the silhouette: "the added light does not follow the
lamps."** Across the lit crown, the light the term adds is least beside its lamp and greatest at the crown's
far edge, "the spot a real lamp reaches least". Within 50 px of the lamp heads the lift is x1.04, and at
150-550 px it is x1.12-1.35. The light already in the frame falls off x12-20 with distance from the heads,
while the added light falls off only about x2.5. That is the term's construction. `k * saturate(-N.L)` lights
every leaf turned away from a lamp as though nothing stood between them, but a crown is many leaves deep. Its
far side is turned away from the lamp AND sits behind every leaf that faces it, so it takes the most added
light. The builder's own table says the same from inside the frame: round lamp 283 the turned-away leaves rise
+18% beside the globe and +32% at 40-90 px. **So a third round is the crown's own occlusion, the transmitted
light attenuated by the depth of crown between a leaf and its lamp, and not another k.** Not priced. The pool
lamps cast no shadows (`src/lightpool.js` has no shadow in it), so the attenuation would have to come from the
tree's own geometry, a crown centre and radius per tree, which the module already builds. Whether that is one
attribute or a new buffer is the first question.

**Measured in BOTH arms, and where each goes:**
- leaf cards with ruler-straight edges: near (1266..1344, 51..101), 60 of 65 sky-to-card transitions lie on
  one line at 31.2 degrees, 0.24 px RMS over about 91 px, and the top-left card (190..310, 50..140) is the
  same. #147's second bullet; recorded there.
- thin 1-px LIGHT outlines tracing leaf shapes over darker foliage, e.g. (1213, 98) at 49,34,11 against
  neighbours of 1-8. A 1-px ridge detector fires 91 times per 10k px in the overhead canopy and 72 in the
  top-left, against 26 on the road and 13 on a facade (the reviewer's caveat: it fires on road texture too).
  Not filed before; recorded under #147.
- the left tree's leaning limb, a straight untapered pole: its centre stays -2.5 ± 0.9 px from a straight
  line over 380 px, and its width narrows only with perspective (36 -> 20 px). #147's fourth bullet.
- near-black blotches in the canopy, e.g. (930, 40) at 9,5,1 under the sky's 15,17,36. They move between the
  arms, so they are leaves the lamps leave dark: this entry's own near-black tiles.
- foliage brightness that does not follow the lamps. The leaves beside the two lamp heads are 1.50x (build)
  and 1.46x the canopy far above. A card [200,62,225,92] with no visible lamp near it reads 0.066 in both arms:
  2.8x the leaves beside the lamp heads and 11x its own sky. The reviewer's caveat is the likely answer: lamp
  282 holds a pool light 3.8 m from the corridor camera, and none of its globes is among the 48 a viewer can
  see (round 2's census), so it lights that card from out of frame. Not checked.

The reviewer's caveats: no reference photographs in its folder, so "more like a photograph" rests on
within-frame checks; screen distance is not world distance; the lamp-lit faces are too compressed by the tone
curve to compare hue; and fivepoints' 1-10 level differences are quoted as box means. **It disclosed that
CLAUDE.md was loaded into its context, naming `canopy-lamp` and `leaf-optics` under #144, and that the fence
folder was called `rev144r2`.** So it knew the change likely concerned lamps and canopies, though not which
arm, and it assigned the arms from the pixels. The folder name was mine and is the half of that leak that
costs nothing to close: fence folders get neutral names from now on.

#### #144 round 2, the record as it stood on wip/canopy-144r2 at 28b4f4f before its blind review, kept verbatim
### #144 OPEN, ROUND 2 BUILT, NOT YET BLIND-REVIEWED: THE BACK-LIT LEAF TERM AT EACH SPECIES' OWN k, OFF THE MEASURED LEAVES OF ITS NEAREST DOCUMENTED RELATIVE (oak 0.450, queen 0.637, sabal 0.288; round 1's was 0.905), STILL SHIPPING OFF — and the corridor's two nearest globes are one lamp that holds a light; the dark leaves round them are the ones turned away from it
**In brief.** Round 1's k was PROSPECT-D's demonstration leaf, 0.905, the thin end; this street's trees are
thick evergreens with no published leaf optics of their own, so each takes its nearest documented relative's MEASURED
reflectance and transmittance (39 leaves, committed) through leaf-optics' own method: oak 0.450, queen 0.637 (two
leaves), sabal 0.288. The term carries all three for nothing — every leaf in the district is one material and each
species cuts its leaves from its own stencil rows. The reviewer's two costs are an instrument now, read on exactly
the new pair's frames: at the species k the far canopy edge pays 55% of round 1's silhouette cost (+4.26 points
against +7.71) and 69% of round 1's near-black tiles still go, and the reviewer's own card stays a silhouette at
0.66x the sky where round 1 put it at 0.96x. The two globes the reviewer named are lamp 283's pair,
holding slot 8; it lights every leaf round them that faces it and none of the 58% turned away, which stand 8.6-8.9 m
in front of it — the back-lit case itself, not a missing slot. The off arm is the build before, bit for bit, and the term ships off until the
blind pair g144c / g144d says otherwise.

**k per species, derived.** No published reflectance-and-transmittance spectrum or PROSPECT
inversion exists that I could find for Quercus virginiana, Sabal palmetto or Syagrus romanzoffiana, so each takes its
nearest documented relative off a dataset that publishes R AND T for the same leaf (nearest by leaf form first, then by
phylogeny), and its k is the median over that relative's leaves of `tools/leaf-optics.mjs`'s own luminance-weighted
tau / rho, equal-energy, 400-700 nm. The 39 leaves are committed at 5 nm in `reference/leaf-optics/stand-ins.json`
with their sources; each reproduces its own 1 nm value, off the full published spectrum, to 0.18% at worst.

    street species                stand-in (relation)                                   source          leaves  k
    oak    Quercus virginiana     Quercus chrysolepis, canyon live oak (sect. Protobalanus) HyspIRI 2013-14   5   0.450
           (sect. Virentes)       Quercus ilex, holm oak (subg. Cerris), one sphere        ANGERS 2003       2   0.432
                                  Quercus wislizeni, interior live oak (sect. Lobatae)     HyspIRI           7   0.884
    queen  Syagrus romanzoffiana  Attalea rostrata, same subtribe Attaleinae (pinnate)     NGEE Panama 2022  2   0.637
    sabal  Sabal palmetto         Chamaerops humilis, coryphoid FAN palm, one sphere       LOPEX93           5   0.288
           (Coryphoideae)         Phoenix dactylifera, pinnate coryphoid                   HyspIRI           8   0.100
    the contrast                  Quercus pubescens, deciduous downy oak, one sphere       LOPEX93          10   0.996
    round 1                       PROSPECT-D's demonstration leaf, N 1.5                   the model         -   0.905

Per leaf: chrysolepis 0.414 0.440 0.450 0.451 0.547; ilex 0.425 0.439; wislizeni 0.692 0.833 0.852 0.884 0.936 1.067
1.136; Attalea 0.554 0.720; Chamaerops 0.258 0.282 0.288 0.337 0.353; Phoenix 0.034 0.074 0.078 0.079 0.122 0.131 0.138
0.245; pubescens 0.685-1.337.

- **The oak.** No Virentes oak has published R and T. Of the three documented evergreen oaks, Protobalanus is the nearest
  section to Virentes — phylogenomic analyses put the American oak clade's first split between sect. Lobatae and the rest
  (Manos & Hipp 2021, Forests 12:786), and Q. ilex is the Old World subgenus Cerris — so Q. chrysolepis stands in. The
  rule does not move the value: the median of all three evergreen oaks is 0.450 as well. The sphere-measured Q. ilex
  (0.432) and the clip-measured Q. chrysolepis (0.450) agree.
- **The queen.** Attalea is the one documented palm of Syagrus' own subtribe, with a pinnate leaf like the queen's: two
  canopy-crane gas-exchange leaves (PNM, 2022-01-27). The other documented pinnate palms are farther (Arecoideae, other
  tribes): Socratea exorrhiza 0.887 young and 0.158 mature (San Lorenzo 2020), Roystonea borinquena 0.142-0.657 on five
  old leaves (Puerto Rico 2017).
- **The sabal.** The documented coryphoids are a fan palm (Chamaerops, measured in one sphere) and a pinnate one
  (Phoenix, a leaf clip, desert-grown and glaucous); the sabal's leaf is a costapalmate fan, so Chamaerops stands in.
  Both coryphoids are below every other stand-in, and taking both would read 0.194.
- **Where round 1's leaf sits.** The deciduous downy oak in LOPEX93's own sphere reads 0.996 and the demonstration leaf
  0.905: the thin-leaf end. The sphere stand-ins carry their datasets' own PROSPECT N 1.75-2.43, the thick end of
  round 1's sensitivity table; the demonstration leaf is N 1.5.
- **PROSPECT forward, as a cross-check rather than a source.** Fed each sphere leaf's own published N and extracted
  pigments (anthocyanins unmeasured in both sets, run at 0), PROSPECT-D reads x0.83-1.06 of the measured ratio for
  Chamaerops, x0.71-1.12 for the downy oak and x0.62 for Q. ilex. So "an inversion's N and pigments" would have been
  the weaker of the two routes the brief allowed; the measured spectra are what the values stand on
  (`node tools/leaf-optics.mjs --prospect <prospect_d_spectra.txt>` prints the table).

Sources: ANGERS (Jacquemoud, Bidel, Francois & Pavan 2003, EcoSIS), LOPEX93 (Hosgood et al. 1994, JRC, EcoSIS), the
UW-BNL NASA HyspIRI campaign (Serbin et al. 2019, EcoSIS, CC-BY), NGEE-Tropics Panama 2022 (Davidson et al. 2022,
ESS-DIVE NGT0193), with San Lorenzo 2020 (NGT0176) and Puerto Rico 2017 (Serbin et al. 2018, doi 10.15486/ngt/1495206)
read for the other palms. Licences and methods are in the JSON.

**What the values do not know.**
- *The instrument, for three of the six stand-ins.* HyspIRI and NGEE measure R with a leaf clip (bi-conical, black
  backing) and T in an integrating sphere. On the three leaves of that campaign measured both ways (Persea americana,
  SCRec plot 5) the clip reads 0.81, 0.99 and 0.95 of the sphere's luminance reflectance, so a clip-based k reads 1-23%
  high; Potuckova et al. 2016 (Sensors 16:1801, 72 tobacco leaves, 450-1800 nm) put a contact probe against a sphere at a
  median +0.7% / -1.3%. Not corrected: n is 3 on one species, and the oak's two instruments agree.
- *The number of leaves.* Attalea is two. A palm's leaf-to-leaf spread in these sets is up to x5.6 (Socratea young
  against mature), so 0.637 is a two-leaf median and nothing more.
- *The hue* (one scalar on the authored colour, as in round 1), and *which reflectance rho is*: every ratio here divides
  by the hemispherical reflectance, which includes the leaf's surface (specular) part, while three draws that part with
  its own GGX lobe, so the authored colour is nearer the body reflectance and tau / rho_body would be higher. Not priced.

**Per species, in this build: it can, for nothing.** The district's leaves are all drawn by ONE coverage material
(`foliageMaterial`, every tier, every bucket), and each species cuts its leaves from its own rows of the stencil — the
oak's stamps rows 0-191, the queen's comb 288-351, the sabal's fan 352-415 — so the row a fragment samples says whose
leaf it is. The uniform becomes a `vec3` (LEAF_SPECIES order: oak, queen, sabal) and the shader selects by the row,
written from the module's own zone constants (`leafSpeciesOfRow` is the same rule in JS). No attribute, material, texture
or draw call is added; the cost is one multiply and at most five compare-selects per point light per leaf fragment, and
only while the term is on (not timed: SwiftShader frame times are not a performance result). The planter shrubs that also
use the foliage colour sit on stencil row 255 and are drawn by the opaque material, which the term never reaches.
`'on'` is now the per-species LEAF_TRANSMIT; `'demo'` is round 1's 0.905 on all three (LEAF_TRANSMIT_DEMO, kept because
round 1's blind pair stands on it); the host passes the word through to the module rather than mapping it.

**The off arm is the build before, bit for bit**, measured rather than argued: one probe page, copied unchanged into the
base commit (d930efa) and into round 2, rendering lamp 284's two palms under its light through the real LightPool and
PostStack at night with the foliage material made as the district makes it. Displayed frame, HDR scene target, the
foliage program's GL fragment and vertex source, its defines and its cache key all hash identically (81bb6ef3, bb17f09b,
9460f9a5, e8546468), over 107,069 lit pixels.

**The gate, `canopy-lamp`, per species**: each palm welded as its own mesh, so whose leaf a pixel is comes from the
geometry and not from the stencil row the shader selects by (a gate that classified by the row would agree with any
row rule). Per-species linearity — the fix over the thick leaf, on each tree's back-lit leaves: queen 2.60980-2.61152
against 2.61066 (n 485 and 9,002), sabal 1.17978-1.18076 against 1.18033 (n 27 and 745). Pooled over the two cameras,
because the hero camera sees only 27 of the sabal's back-lit interior pixels against the gate's 50-pixel subject floor;
every camera's own reading must still lie inside the tolerance. And the LEVEL on each species' own stencil rows, the
two cards moved onto an opaque texel read off the module's texture: oak 0.9993 / 0.9999, queen 0.9994 / 0.9999, sabal
0.9993 / 0.9999 of the expected (p50, hero camera / 12 m). 30 checks, 62.5 s at load 8; the selftest 34 checks.

**The review's cost, measured at the new k: `tools/leaf-silhouette.mjs`, an instrument with a selftest.** The reviewer
measured two costs off the frames alone; this is the same two quantities off a geometry ID pass (sky, leaf, everything
else, against the district's own depth), so a leaf is a leaf and the sky is the sky:

- SILHOUETTE: leaf pixels with a sky pixel among their 8 neighbours, at least 450 px (the reviewer's distance) from every
  lamp globe a viewer can SEE in frame; the share whose displayed linear luma is above the mean of the sky pixels within
  3 px of them. And the reviewer's own card (447..547, 137..217), as the median leaf over the median sky in that box.
- NEAR-BLACK: 8 x 8 tiles of the frame's own grid that are crown (48 of 64 pixels leaf); the count whose leaf pixels'
  mean max channel is under 8 (the reviewer's "every channel under 8"), and the share of crown leaf pixels under 8.

Off ONE page load (`?traffic=0`, crowd 0, clouds frozen, the HUD hidden, at 1695f98), night: the build (k 0), round 1's
k ('demo', 0.905 on every species) and round 2's ('on'), then the build again as the control. The build and round 2
frames are BYTE-IDENTICAL to the blind pair's g144c / g144d at both framings, off a separate page load, so these
numbers are about exactly the frames the reviewer will see.

    corridor night                    build (k 0)   round 2 (species)   round 1 (0.905)   control
    far outline above the sky            58.42%          62.68%             66.13%          58.42%   of 5,075
      the dim band, y 150-300, x 0-400   13.18%          23.00%             29.03%                   of 1,161
      the top band, y 0-150, x 0-400     72.74%          75.36%             78.00%                   of 3,859
    median far leaf / its sky            1.510           1.701              1.894           1.510
    the reviewer's card / its sky        0.372x          0.663x             0.957x          0.372x   (they read 0.38x, 1.02x)
    near-black crown tiles               512             356                286             512      of 4,103
    crown leaf with every channel < 8    20.6%           16.5%              14.3%           20.6%
    pixels moved against the build       -               261,123, max 86    281,486, max 131   0

**At the species k the term costs 55% of round 1's silhouette (+4.26 points against +7.71) and keeps 69% of its
near-black removal (156 tiles against 226). The reviewer's own card stays a silhouette, 0.66x the sky, where round 1 put
it at the sky's level.** The card registers: 0.372x in the build against the reviewer's 0.38x off their own frame (their
1.02x was round 1's older build; today's reads 0.957x). The far set's overall share is not the reviewer's 7.8%, and the
bins say why: 3,859 of its 5,075 pixels are the top-left canopy edge, which reads above the sky in every arm (72.74% in
the build), so the term cannot cost it a silhouette it does not have; the dim band under it is the reviewer's cost
(13.18% in the build, 29.03% at round 1's k, 23.00% at round 2's), and the reviewer's own card lies wholly inside 450 px
of a globe 93 m down the corridor (309-435 px from #587's inner globe), so it is just outside the far set. (The bands
are a description of the far set, read off the saved frames after the run, not a check.)

Fivepoints has no far outline at all: not one of its 4,341 outline pixels against the sky is 450 px from the 29 globes a
viewer can see, so there is no silhouette cost to order there, and the verdict asserts it at the corridor, where the
reviewer measured it. Its crown tiles: near-black 5 / 5 / 4 of 367 (build / round 2 / round 1); the pair moves 5,124
pixels, max 10/255, where round 1's k moves 6,715, max 19.

The verdict (12 checks) asserts what the derivation already says — the term only adds light, in proportion to k, so the
silhouette cost is ordered by k and the near-black count by its inverse — plus the subject in frame, the lamps, every arm
landed and read back off the material, and the control byte-identical. Nothing in it is a threshold k was tuned to clear.
Re-read off the saved frames (`--remeasure`): PASS 12 of 12, the report in
`docs/leaf-silhouette/leaf-silhouette-r2.json` (its build and species frames are the committed g144c / g144d). The
selftest: 31 checks.

**Three of the instrument's own defects, each caught before a number was kept:**
- *A tie read as brighter.* The selftest's staircase — a leaf at exactly the sky's level — read brighter 40 of 40,
  because the sky's mean is a float sum over its count and n identical lumas summed and divided can land an ulp under
  the value. At night in 8 bits a dark leaf and a dark sky share bytes all the time. Ties are within 1e-9 of linear luma
  now, against a smallest real step of 2.2e-5 (one level of blue at black).
- *"Every lamp in frame" was every globe CENTRE in frame.* The first district run counted 694 globes at the corridor,
  most of them behind buildings and crowns; 450 px round all of them is the whole frame, and a globe behind a crown is
  the light that lifts that crown rather than a lamp a viewer can point to, so the exclusion removed precisely the
  canopy whose cost the reviewer measured. Stopped before its first arm. The mask pass now draws five one-pixel points
  on each globe's sphere toward the eye (the centre and 0.6 r up, down, left and right) against the depth of everything
  else — the head geometry draws nothing without its impostor patch, so that depth holds every occluder and no globe —
  and `visibleGlobes()`, in the selftest, keeps a globe if any point survived: 48 of 694 at the corridor, 29 of 742 at
  fivepoints. A globe showing through a crown as a one-to-three-pixel speck is not counted (lamp 284's pair at the
  corridor), which is also how the reviewer counted it: their own far card is 277 px from that speck.
- *The mask drew the inside of every leaf.* The props and the foliage are single-sided, and an oak's leaf clump or a
  palm's frond is a closed pillow or wedge with holes cut through both faces in register; the ID pass drew everything
  DoubleSide, so it filled with inner faces the holes the render shows the sky through — 339,017 leaf pixels at the
  corridor against 300,336, 13% of the mask's leaf that the frame does not have, and more occluders in front of every
  globe. The tell was the second fix's own census: lamp 283's INNER globe, one of the two the reviewer named and plainly
  lit through a gap in the captured frame, read hidden. Each flat stand-in now takes the side and polygon offset of the
  material it replaces, a material that writes no depth draws nothing (it occludes nothing in the render either), and
  the leaves go through the module's OWN foliage material — its stencil, its bark rim, its side — as the alpha test at
  the coverage ramp's centre, with the colour replaced at the end of the shader. Drawn over the frame, the mask's card
  and its holes match the picture pixel for pixel, and 99.2% of the pixels round 1's k moves are a leaf or within 2 px
  of one (279,148 of 281,486; the rest is the bloom).

**The two corridor globes: one lamp, lamp 283, and it holds a light.** The reviewer's (973,297) and (1103,298) are
lamp 283's OUTER globe at (973.7, 296.2), 22.5 m from the corridor camera, and its INNER globe at (1101.1, 297.6),
23.3 m — read off the live page by leaf-silhouette's globe census, which puts them first and second of the 48 globes a
viewer can see, and by the live probe below, which finds the pool's emitter for lamp 283 exactly on the outer globe
(0 m offset). Lamp 283 holds slot 8 of the pool, planar 21.9 m, the second nearest of the ten (the nearest, lamp 282,
stands 3.8 m from the camera); its one light is at the outer globe, and the inner globe carries no light by design
(#136/#140), as lamp 284's does not. So neither of the reviewer's globes is a lamp the pool passed over.

**What lights the leaves round them** — `tools/canopy-arms.mjs` on the live page, corridor night, one page load: the
build, lamp 283's light off, every OTHER pool light off, every pool light off, the term at the species k with every
lamp and with lamp 283 alone (the build again, as the control, did not run: below). Median scene-linear level of the
leaf pixels round the outer globe on screen (the HDR target, before the post stack: near a globe, the displayed frame is mostly its glare):

    leaves                          n      build   283 off   283 alone   no pool lamp   term on   term, 283 alone
    3-20 px, facing lamp 283       184     1.37     0.084      1.32         0.033        1.38        1.32
    3-20 px, turned away from it   255     0.092    0.090      0.032        0.032        0.108       0.045
    40-90 px, facing              3,641    0.818    0.056      0.790        0.027        0.856       0.790
    40-90 px, turned away         5,872    0.081    0.076      0.026        0.026        0.106       0.053

**Lamp 283 lights every leaf that faces it — sixteen times what those leaves have without it — and none of the ones
turned away, which are 58% of the nearest leaves on screen.** Those read the same with lamp 283 on or off; their light is
the nine other pool lamps' (about two thirds) and what no pool lamp carries (a third). That is three's `saturate(N.L)`,
and exactly the back-lit case the term exists for. With the term at the species k the turned-away leaves read 0.108
against the build's 0.092 near the globe and 0.106 against 0.081 at 40-90 px (+18% and +32%), and lamp 283 carries
73-74% of that lift itself (as the only pool light on, it takes them from 0.032 to 0.045 near the globe and from 0.026
to 0.053 further out). So the dark leaves round these globes are the ones the term is for, and it reaches them.

**And they are farther from it than they look, though not as far as I first wrote.** The near ring's leaves stand
8.57-8.92 m from the light in 3D (p10-p90), every one of them IN FRONT of the globe, between it and the camera, so a
900 cd lamp's irradiance there is (8.75/3)^2, about 8.5 times less than at 3 m. The canopy does reach the lamp: 2,862
leaf pixels lie within 3 m of the outer globe, and they read bright (medians 3.0 at 2-3 m and 7.3 at 1-2 m; the 117
within 2 m all face it). The offline replica's "no tree within 10 m of lamp 283" measured trunks against the post (the
nearest oak's trunk is 11.6 m away) and is withdrawn: an oak's crown reaches the lamp from there.

**What the probe did not finish.** It ran into its two-hour background limit after the outer globe's six arms, so the
control arm (the build again) did not run, and the INNER globe's own ring was not binned on the live page — it is the
same lamp, 3.2 m along the bracket, with no light of its own, and the census places it live. In the control's place,
the arms carry two identities that only a frame that held still can keep: lamp 283 alone equals no pool lamp at all on
the leaves turned away from it, bit for bit at 9,674 of 10,914 pixels, and the term adds nothing under lamp 283 alone
to the leaves facing it, bit for bit at 16,398 of 17,378; every exception (1,240 and 980) moves the one way a light can
push it and none the other — leaves whose shading normal and face normal disagree about the lamp, not a frame that
moved, which would read both ways.

Not fixed, and why: the dark leaves round these globes are the ones turned away from lamp 283 and 8.6-8.9 m in front of
it. The term is what lifts them (above), at the derived k; lifting them further would be a lamp or a tree moved, which is
placement and not this round's term. Recorded rather than tuned.

**The pair.** `docs/shots/g144c-*` is the build (leaf0, k 0), `g144d-*` the species k (leaf2, 'on'), off ONE page load
(`hero-shots`, `HERO_ARMS=leaf0,leaf2`, alternated, `?traffic=0`, crowd 0, clouds frozen, at 1695f98): corridor night,
corridor dusk and fivepoints night. Corridor night moves 261,123 pixels, every one of them brighter, max 86/255 (round 1's
pair: 286,332, max 132); fivepoints night 5,124, max 10/255. Their build and species frames are byte-identical to
leaf-silhouette's, shot off a separate page load, which is the registration check.

Dusk does not move, and that is measured rather than argued: the corridor dusk pair is BYTE-IDENTICAL, and so is its
build frame to the #150 builder's g150-corridor-dusk.png, captured in another session of the same off build — a
cross-session determinism control. It cannot move anywhere: the term is in the point loop, the LightPool's ten are the
only point lights in the game (src/lightpool.js), and none is lit at the dusk preset (#142's photocell; the audit
reads lit lamps 0). Fivepoints dusk was not shot — the run's browser closed after fivepoints night — and is not needed.

Blind set: `node tools/blind-compare.mjs g144c g144d --only night --force` — two pairs in `docs/shots/blind/`, the key
in `docs/shots/blind-key-g144c-g144d.json`, not read by the builder. `--force` because the degeneracy gate refuses a set
under 8% in every band: corridor's best band carries 7.5% (upper; facade 1.27%), fivepoints 0.01%. The refusal exists to
catch two arms that are one build; `arm-diff` and the silhouette run's read-back both say these are two, and a lower k
than round 1's is a smaller change by construction. The fivepoints pair is near-null, as round 1's was; that is the
finding there.

**The rows.** Five of round 1's rows went stale on lines round 2 rewrote (`mutation-sweep --selftest` said so) and were
repointed by intent; a sixth, `leaf-transmit-uniform-copy`, still matched and had become a no-op, because the uniform's
value is now a `Vector3` the switch writes in place and copying the reference still shares it — its defect is
`.clone()` now. Seventeen rows are new. Each was run alone (`--only`) on a clone of a committed tree, one after another,
every page gate on this builder's own port; the four of round 1's rows whose lines did not move were re-run against the
changed gate. Which check failed in each catcher was read, not just the catcher's name:

    row                              at        caught by                 the check that failed
    leaf-transmit-tuned              7b658d9   leaf-optics --selftest    the oak is Q. chrysolepis's median to 3 decimals: 0.5 against 0.44993
    leaf-transmit-on-demo            7b658d9   canopy-lamp               the queen's leaves take the queen's own k, linearly
    leaf-transmit-no-lambert         7b658d9   canopy-lamp               the LEVEL on the oak's own rows: k_oak x the front's diffuse
    leaf-transmit-uniform-copy       7b658d9   canopy-lamp (*)           the queen's own k, linearly
    leaf-transmit-k0-injects         7b658d9   canopy-lamp               switching off puts the old program back, bit for bit
    leaf-transmit-no-recompile       7b658d9   canopy-lamp               the queen's own k, linearly
    leaf-species-one-k               7b658d9   canopy-lamp               the queen's own k, linearly
    leaf-species-swap                7b658d9   canopy-lamp               the queen's own k, linearly
    leaf-species-row-flip            7b658d9   canopy-lamp               the queen's own k, linearly
    leaf-standin-deciduous           7b658d9   leaf-optics --selftest    each street species names a stand-in with its relation and reason
    leaf-standin-mean                7b658d9   leaf-optics --selftest    the oak is the MEDIAN: 0.45 against the mean's 0.46054
    leaf-transmit-demo-tuned         7b658d9   leaf-optics --selftest    LEAF_TRANSMIT_DEMO is round 1's equal-energy ratio: 0.5 against 0.905
    leaf-transmit-default-on         7b658d9   canopy-lamp               the district builds the term OFF
    silhouette-4-neighbours          7b658d9   leaf-silhouette --selftest  a corner-only leaf is outline: 1 of 40
    silhouette-ties-brighter         7b658d9   leaf-silhouette --selftest  a leaf at the sky's level is not brighter: 40 of 40 read brighter
    silhouette-near-black-inclusive  7b658d9   leaf-silhouette --selftest  the tile AT the bound is not near-black: 4 where 3
    silhouette-lamp-radius           7b658d9   leaf-silhouette --selftest  a lamp removes the outline within 450 px: 1200 far where 453
    silhouette-stride-4              7b658d9   leaf-silhouette --selftest  150 brighter where 453 (a 3-channel frame read at 4)
    silhouette-control-free          7b658d9   leaf-silhouette --selftest  every check fails on an EMPTY report; the moved-control KNOWN-BAD
    leaf-transmit-both-faces         dc56288   canopy-lamp (*)           the face turned TO the lamp does not take it: 237 of 237 moved
    leaf-transmit-every-loop         dc56288   canopy-lamp               the POINT loop only: under a sun, 2,832 pixels moved
    leaf-transmit-bark-both          dc56288   canopy-lamp (*)           the coverage material's bark does not move: 3,107 of 3,107 moved
    silhouette-globes-all            dc56288   leaf-silhouette --selftest (*)  in sight if any of five points survived: [1..6] where [1,2,4,6]
    silhouette-globes-every          dc56288   leaf-silhouette --selftest (*)  the same: [] where [1,2,4,6]
    silhouette-lamps-noop-passes     dc56288   leaf-silhouette --selftest (*)  KNOWN-BAD the occlusion test is a no-op: the verdict failed nothing
    leaf-host-switch [browser]       2dc8787   boot-check (+)            setLeafTransmit("on") lands each species' k and the define
    leaf-transmit-bark               7b658d9   NOTHING: MISSED, all 70 green — inert (below); at dc56288 again no FAIL line (*)

(*) glare-shape — and on one row car-cabin — also exited non-zero on these rows with NO FAIL line, every time at load
20-29, and the sweep counts that as a catch; on `leaf-transmit-bark` at dc56288 it was the only one, so the sweep printed
"caught-but-noted-inert by glare-shape" over a row no check failed. Neither gate can reach the mutated lines: glare-shape's
page imports two constants from src/streetfurniture.js and never compiles the foliage material with the term on, and
neither imports tools/leaf-silhouette.mjs. Alone on the unmutated tree at load 20, glare-shape passes 15 of 15, and its
one exit path with no FAIL line is "the page did not publish a report". So those exits are the box, and the catcher named
in the table is the one whose CHECK failed — which is the only way this table could be read at that load.

(+) The browser row ran in a second clone of 2dc8787, `--browser`, its boot-check on that clone's derived port (8260);
the sweep's control, boot-check at HEAD, was green in 2,259 s first. reaction-test also failed on that row, on a
wall-clock line ("casualties are not dearer than the walk they replace", 903 against 473 us) in a gate that never loads
district/main.js: the box at load ~20, not the row.

**`leaf-transmit-bark` came back MISSED, and it is inert rather than missed.** Round 1's row drops the foliage-column test,
and with round 1's one k that lit the bark fringe. Round 2's species select, written below the test, gives every stencil
row outside the three species zones k = 0, and the bark samples rows 448-511 — so the term misses the bark with either
guard, and a mutation of one alone changes nothing. Kept, marked inert with that measurement (the `fol-depth-uniform`
precedent), because the column test does not lean on the atlas layout: bark rows moved inside a species zone's span would
be lit through the select alone. `leaf-transmit-bark-both` breaks both guards and is the row that still has to see the
bark lit.

**Gates.** mutation-sweep's offline list, run one by one: 70 of 70 at e92579c in 578 s (load ~16), and 70 of 70 again at
the final tree, 2dc8787, in 562 s (load ~20).
`mutation-sweep --selftest`: 19 of 19 at dc56288, every one of 411 rows finding its target exactly once. `boot-check`
(port 8303): PASS, 131 checks in 1,755 s at dc56288 (load ~20), its #144 arm reading k 0 on every species with no define
at boot, 'on' landing three different k, 'demo' round 1's on all three, and 0 taking both off; and green again as the
browser row's control at 2dc8787, which differs from dc56288 only by the seven capture files. `leaf-silhouette` on the
district, one page load at 1695f98, 7,144 s: 11 of 13 as first written, both failures fivepoints' missing subject;
restated to assert the silhouette where the reviewer measured it and re-read off the saved frames, 12 of 12.

Not added to CLAUDE.md's gate list yet: `leaf-silhouette --selftest` is on mutation-sweep's offline list (and so in every
row above), but the brief keeps the candidate's description out of CLAUDE.md until its blind review is back, and a gate
line naming a silhouette instrument for #144 is one. It goes in with the review's result.

**Not measured, and why.**
- The street's own leaves. No published reflectance-and-transmittance spectrum or PROSPECT inversion exists for
  Quercus virginiana, Sabal palmetto or Syagrus romanzoffiana that this round could find; every k is a stand-in's, and
  the queen's is two leaves.
- The instrument bias on half the stand-ins: a clip-measured k reads 1-23% high on the one species measured both ways
  (n 3). Not corrected.
- The hue (one scalar on the authored colour) and which reflectance rho is (hemispherical, with the surface part three
  draws as its own GGX lobe, so tau / rho_body would be higher). Not priced.
- The sun's transmitted half, left out by construction as in round 1.
- The inner globe's own ring on the live page, and the globe probe's control arm: the probe hit its two-hour limit after
  the outer globe's six arms (the identities that stand in for the control are above).
- The species split of the term's lift round lamp 283: the leaves there are oaks by the offline replica's trunk
  positions, which this round found wrong about crowns once already; the probe does not classify species.
- The species split of the silhouette cost. The ID pass classifies leaf against everything else, not oak against palm,
  so the instrument says what the three k together cost at the outline, not which tree pays it.
- The reviewer's other two costs: the cards' texture reading harder (neighbour jumps over 16 levels) and the lit crown
  standing out less (21x the canopy median against 33x). Not instrumented this round; the brief asked for the
  silhouette and the near-black tiles.
- The term's frame cost: one multiply and at most five compare-selects per point light per leaf fragment while it is
  on, not timed (SwiftShader frame times are not a performance result).
- A brighter canopy round lamp 283 than the term gives: its dark leaves are 8.6-8.9 m in front of the light. Moving a
  lamp or a tree is a placement change and not this round's; the price is the inverse square, measured above.

#### #144 round 1, the record as the working branch carried it at d930efa, kept verbatim (the heading above is round 2's)
### #144 MEASURED AND BLIND-REVIEWED; THE TERM SHIPS OFF AND A SPECIES ROUND IS OPEN (a slight preference for it in corridor, none at fivepoints, and a silhouette cost the reviewer measured) — a leaf a street lamp lit from behind read exactly 0; the corridor's dark ring is leaves IN FRONT of a globe with no light of its own, and fivepoints' lamp holds no light at all
**In five lines.** The corridor's "lamp hidden in the canopy" is lamp 284's INNER globe, the pavement twin,
which carries no light by design (#136/#140); the light is at the outer globe 3.2 m away. Every leaf pixel in
the reviewer's near ring stands in front of that globe (1,046 of 1,046) and 91% are turned away from the
emitter, so the lamp adds +0.004 to them against +0.23 to the far ring's lit leaves. A leaf turned from a lamp
read EXACTLY 0 in its light — three's `saturate(N.L)` — which is the physical defect, and the derived
transmission term (tau/rho 0.905, PROSPECT-D) removes it exactly and is gated; but it lifts the near and the
far ring alike, so it does not remove the ring RATIO. Fivepoints' lamp is the same lamp 284, 125 m out and
holding no LightPool slot: there is no light there to let through, and that half is the pool's.

**The subjects** (district geometry, night):
- corridor (665,398): lamp 284's inner globe, projected at (667.3, 403.2), 44.3 m out, between a sabal
  (tree key 3943230085, crown 2.25 m, leaves 3.24-7.38 m up) and a queen palm (4072454156, crown 3.37 m); the
  lamp's light holds pool slot 6. Its globes are 1.40 m (inner) and 2.19 m (outer) from the nearest sabal
  leaf VERTEX, an upper bound on the distance to the leaf (a frond has vertices only at its rails).
- fivepoints (745,453): the same lamp's OUTER globe at (746.1, 452.1), 125.0 m out, and it holds no slot —
  the ten go to lamps 8.6-51.2 m from that camera. It glows and lights nothing.
- across the district, nearest leaf vertex to each globe: 6 globes on 6 lamps within 1 m, 29 on 26 within
  2 m, 60 on 45 within 3 m, and 43 of those 60 are inner globes, which never carry light.

**The reviewer's numbers, on the build they reviewed.** #140's frames were never committed, so `baee14c`
(#140's AFTER build) was exported with `git archive` and shot again, traffic and crowd as `hero-shots` sets
them, clouds frozen: all pixels 3-20 px from the reviewer's point against 40-90 px, median linear luma.

                 near      far       ratio    the record
    fivepoints   0.00158   0.00391   0.405    0.0014-0.0016 against 0.0043   (0.35)
    corridor     0.0191    0.0133    1.44     0.007-0.009 against 0.013-0.014 (0.5-0.69)

Fivepoints reproduces, both figures, and at HEAD still reads 0.45-0.48 (0.39 over leaf pixels). At the corridor the FAR figure
reproduces to the third decimal and the NEAR one only as the ring's darkest quarter (p25 0.0094-0.0111):
every whole-ring statistic reads the near ring BRIGHTER in the displayed frame (1.44 about the reviewer's
point, 1.20 about the projected globe; at HEAD 1.20 and 0.98, and 1.63 over leaf pixels alone), because the
globe's own disc and bloom fill it — `canopy-lamp`'s page, with the lamp's light at 0, reads 0.457 there from
the glow alone. So at the corridor the dark ring is in the LINEAR scene radiance, not in the displayed ring.

**Isolated one term at a time** (corridor night, one page load, `tools/canopy-arms.mjs`: leaf pixels by a
geometry ID pass against the district's own depth; S = the scene target before the AO, linear; medians per
ring about the projected globe; a control arm at the end is equal to the first on all 11,677 sampled pixels):

    arm                                     near S   far S   S near/far   S*AO near/far
    base                                    0.1769   0.1993     0.888         0.945
    lamp 284's light off                    0.1633   0.1437     1.137         1.180
    every pool light off                    0.0253   0.0280     0.903         0.804
    AO off                                  0.1769   0.1993     0.888         0.888
    the fixture (heads, arms) hidden        0.1769   0.1993     0.888         0.945
    the globe card writing no depth         0.1769   0.1993     0.888         0.945
    leaf normals within 6 m turned to it    0.1795   0.2126     0.844         0.892
    a second light at the inner globe       0.1770   0.1989     0.890         0.954
    its one light at the globes' centroid   0.1760   0.1994     0.883         0.955
    transmission, the module's switch 'on'  0.2212   0.2454     0.901         0.888
    and a second light at the inner globe   0.2229   0.2487     0.896         0.908

- **The term that carries it is that lamp's own N.L.** Without its light the near ring reads 1.137 of the far,
  with it 0.888: it adds +0.0136 near and +0.056 far, because the near ring is 91% leaves turned away from it
  (957 of 1,046) and the far ring 76% (7,570 of 9,986), and a lit far leaf takes +0.23 (0.080 -> 0.310) where
  a turned near one takes +0.004 (0.166 -> 0.170). What lights the turned ones at all is the OTHER lamps.
- **Not #138's leak, and not the AO**: the AO is 0.492 in the near ring against 0.567 far, a factor on all of
  both, and the S*AO ratio is 0.945 with it against 0.888 without — the AO narrows this ring, it does not cut it.
- **Not the fixture and not the globe card**: hiding the heads and arms, or the globe writing no depth, moves
  the ratio by 0.0001-0.0002.
- **Not the normals**: turning every leaf normal within 6 m to face the lamp makes it worse (0.844), because
  the near leaves then turn away from the other lamps, which are what light them.
- **Not where the light is**: a light at the inner globe too (0.890, taking a far lamp's slot) or the one light
  at the globes' flux centroid (0.883) moves nothing, because the near-ring leaves stand in front of both
  globes and are turned away from both.
- **And not the transmission either, nor the transmission with a light at the inner globe** (0.901, 0.896):
  every lighting term at this lamp lifts the far ring at least as much as the near one, so the ratio stays in
  0.883-0.901 across all of them. The ring ratio is a statement about WHICH leaves each annulus holds — the
  near one is the leaves between the camera and the lamp — and no term of the lighting model owns it.
- **By distance from the light**, the reviewer's own sentence ("leaves within a metre of a street lamp glow"):
  the 110 leaf pixels within 3 m of the emitter are all lit, at S 3.09, eighteen times the far ring — those DO
  glow. It is the turned ones that do not: 3-5 m out 0.095 against 1.18 lit, 5-8 m 0.078 against 0.167.

**The fix, and why it is the physical term and not a constant.** A leaf is a thin scattering lamina: what it
does not absorb it sends out of both faces, so the face turned from a lamp sends tau E/pi where the lit face
sends rho E/pi. `src/streetfurniture.js` adds k x three's own Lambert at the irradiance the far face would
have had, after the POINT loop's RE_Direct only (the pool's lights cast no shadows, so the reflected and the
transmitted half are one unoccluded interaction; the sun reaches a leaf through a shadow map that has no light
through a leaf in it, so its half is left out and daylight cannot move), on the foliage column only (the weld
draws oak limbs' bark fringe with the same material), behind a switch whose 0 leaves the shader source
untouched. k = LEAF_TRANSMIT = 0.905 is tau/rho luminance-weighted for PROSPECT-D's own demonstration leaf
(0.912 at 3000 K, 0.907 at 5500 K), with its spectra, the anchor the model's authors print (R 0.13359835 at
550 nm against 0.13359667 here) and the re-derivation in `tools/leaf-optics.mjs`. What it does NOT know is the
species: thick evergreens read 0.24-0.45 in the same model, so the gate runs at that end too. Shipped value:
FOLIAGE_TRANSMIT_DEFAULT = 0, until the blind pair says otherwise.

In the district, through the module's own switch: the turned leaves 3-5 m from the emitter go 0.095 -> 0.322
(x3.4), 5-8 m 0.078 -> 0.308 (x4.0); the near ring +25%, the far +23% (a hand-written k 0.9 injection in the
probe agrees to the third decimal: 0.2212 / 0.2455).
The displayed frame (`hero-shots`, corridor night, one page load, leaf0 against leaf1): 113,645 pixels
brighter by more than 4/255 and 0 darker, max 88/255, 15.88% of the upper band; the leaf rings' median linear
luma near 0.01675 -> 0.02016 (+20%), far 0.01026 -> 0.01515 (+48%). At DUSK it is invisible: corridor max
1/255, fivepoints 0 pixels brighter — the dusk exposure is 1/1947 and a lamp's light on a leaf is nothing to it.

**Fivepoints** (one page load, the same instrument; lamp 284 holds no slot): S near/far 0.785 (display 0.39),
and with every pool light off 0.991 — so the ring there is the OTHER lamps lighting the far ring while the lamp
that glows in the near one lights nothing. The term cannot reach it: there is no light to let through. The
night pair (traffic off) moves 675 pixels by more than 4/255 on any channel, max 22/255, 0.07% of the facade
band and 0 of the upper, most of it one cluster just above the reviewer's lamp (x 720-759, y 320-439). Giving
lamp 284 a slot (taking the farthest lamp's) and its leaves the term, at the merge, where the base arm reads
the same to four places:

    arm                          near S    far S    S near/far   display near/far
    base                         0.0277    0.0352     0.785           0.387
    lamp 284 given a slot        0.0293    0.0364     0.804           0.421
    and the term                 0.0352    0.0469     0.751           0.455

So the slot moves the near ring by +6%: 94% of its leaves are turned away from that lamp too (1,057 of 1,128),
and the term then lifts the far ring's turned leaves as much as the near. Neither is the fivepoints fix, and a
pool decision taken for this ring would buy +0.034 of display ratio at the price of a nearer lamp's light.

**The gate: `tools/canopy-lamp.mjs` + `tools/canopy-lamp.html`** — the corridor's own lamp 284 and its two palms,
built by the module's builders and its own weld, lit by that lamp alone through the real LightPool and
PostStack, two cameras (the hero's and one 12 m out); 23 checks, 46.5 s at load 10, 67-75 s at load 20-25:
- the build before leaves every back-lit interior leaf pixel EXACTLY 0 (111 of 111 at the hero camera, 2,209 of
  2,209 at 12 m), and with the term every one is lit;
- fix over the thick leaf is k_fix / k_thick to 0.03% at p10 and p90, so k reaches the program as a uniform;
- THE LEVEL: two leaf cards, B the point reflection of A through the lamp, so every pixel of B sees the lamp at
  the distance and |N.L| of its twin on A, from behind; B over A against three's own GGX for A's specular reads
  0.9993 and 0.9999 of the expected (1,157 and 1,579 pairs): the back face sends exactly k x the diffuse the
  front would at the same irradiance;
- the lit face takes nothing (0 of 237 and 19 of 18,581 lit interior pixels move, under the 5% the gate allows
  for a back-lit sample MSAA mixes into a pixel), no opaque-material pixel moves (0 of 1,113 and 30,815), and no bark on the coverage material moves (a constructed card, 3,107 and 15,114
  back-lit pixels — these palms carry no fringe);
- off, on, off restores the frame (0 pixels), the define, and the GL shader's own source;
- under a sun with no point light compiled, 0 pixels move; with the lamp's light at 0, every leaf reads 0.
`--selftest`: 26 checks, every known-bad failing only the check it names, the count fixed. `tools/leaf-optics.mjs
--selftest` re-derives the constant (8 checks). `boot-check` (two checks): the page ships k 0 with no define, and
`setLeafTransmit('on')` lands the derived k and the define on the material the district draws its leaves with.

**Ten mutation rows, each run alone** on a committed tree (`--only`, a clone of c97af72), every one caught by
the check written for it:

    leaf-transmit-default-on    canopy-lamp  "the district builds the term OFF" (k 0.905)
    leaf-transmit-bark          canopy-lamp  the coverage material's bark (3,107 of 3,107 moved)
    leaf-transmit-both-faces    canopy-lamp  the face turned TO the lamp (237 of 237 moved)
    leaf-transmit-every-loop    canopy-lamp  the POINT loop only (2,833 pixels moved under the sun)
    leaf-transmit-no-lambert    canopy-lamp  the LEVEL (pi times)
    leaf-transmit-uniform-copy  canopy-lamp  linear in k (fix/thick 1.00000)
    leaf-transmit-k0-injects    canopy-lamp  bit for bit: 0 pixels moved and the program carries the term
    leaf-transmit-no-recompile  canopy-lamp  every back-lit leaf lit (0 of 111)
    leaf-transmit-tuned         leaf-optics --selftest (0.5 against 0.90523)
    leaf-host-switch [browser]  boot-check  setLeafTransmit('on') lands nothing (k 0, no define), against a
                                control boot-check green at HEAD in 1,741 s

and #145's `bark-rim-off`, which #144's fourth `foliageMaterial` parameter made stale (`mutation-sweep
--selftest` said so), repointed by intent and still caught by leaf-cover.

**The blind pair.** `docs/shots/g144-*` is the build (leaf0), `g144b-*` the candidate (leaf1), each pair off ONE
page load (`hero-shots`, `HERO_ARMS=leaf0,leaf1`, alternated, crowd 0, clouds frozen, at c97af72): corridor
night and dusk, fivepoints night (recaptured with `?traffic=0`: the first capture had the fleet in frame and
its pair moved 5,677 pixels DARKER, which the term cannot do; its frames are not kept, nor its fivepoints dusk
pair). Corridor night moves 113,645 pixels brighter and 0 darker; dusk is invisible (corridor max 1/255, the
traffic-on fivepoints dusk pair 0 pixels brighter). The build's corridor night frame is byte-identical to the
district probe's traffic-off frame, which is the registration check. Blind set: `node tools/blind-compare.mjs
g144 g144b --only night --force` (the fivepoints pair is near-null, which is the finding there) — two pairs in
`docs/shots/blind/`, the key in `docs/shots/blind-key-g144-g144b.json`, not read by the builder. Reviewed blind on
2026-11-29, below.

**The blind review (2026-11-29).** One fenced reviewer, the two night pairs, told only that two builds differ.
Decoded with `blind-compare --reveal g144 g144b`: corridor A = g144b, fivepoints B = g144b. Unprompted, it found
the change to be leaves only (sky, facades, road, cars and globes byte-identical; bark 0 of 40 pixels and 6 of 156
by one level), with nothing moved (every changed pixel of a pair has one sign), warm (the added light's R/G 1.875
in corridor, 1.880 at fivepoints), largest on the darkest leaves (x2.64 down to x1.05 in corridor) and falling
off from the lamps (+8.0e-3 display-linear 45-80 px from the globe at (973,297), +5.1e-3 at 80-130, +3.0e-3 at
130-200). Corridor: 286,332 pixels differ, 87,630 by more than 8 levels, max 132. Fivepoints: 6,636, max 22,
"not visible at 1x or at 5.5x". From the image content alone it worked out that corridor-A and fivepoints-B
were one build (direction, colour, structure and placement of the change agreeing).

    pair         preferred            strength
    corridor     the candidate        slight
    fivepoints   neither              (below visibility: 31 near-black crown tiles of 59 against 35)

For the term, in corridor: the centre crown's half away from the lamps no longer reads as flat black cards
beside lit ones (8x8 tiles near black, 11 of 239 in the build against 1 with the term; tile-to-tile jumps of
more than two stops 12.4% against 7.8%), and leaves beside lit bark go from about 80x darker than the bark to
about 24x. Against it, measured: dim canopy with no lamp near it in frame loses its silhouette — 450 px or more
from any lamp, 36.5% of the near-edge leaf pixels are brighter than the sky beside them against 7.8% in the
build (one card at 447..547, 137..217 reads 1.02x the sky against 0.38x), so the cards show as olive sheets;
the cards' texture reads harder (neighbour jumps over 16 levels +19% in the top canopy, +32% mid-left); and the
lit crown stands out less (21x the canopy median against 33x).

In BOTH arms: flat leaf cards with straight edges (#147's second bullet, by inspection only — its line fit
could not be validated against a control); near-black blotches (18.2% of the top canopy box 640..1350, 0..300
has every channel under 8 in the build, 12.7% with the term); leaves far darker than the branch they hang on;
and the two nearest, largest globes at (973,297) and (1103,298) barely lighting the leaves round them (8.3e-3
in the build, 1.6e-2 with the term, against 1.9e-2 to 5.0e-2 over the lower globes) — this entry's own
complaint, at two more lamps, with the caveat that one frame cannot place those leaves at the globes' depth.
Checked and not a defect: the leaves' khaki, which divided by the lamp light read off the asphalt beside them
is 0.66 : 1 : 0.65 — green leaves under orange light.

**So the term stays OFF and the next round is the species.** What the reviewer weighed is the thin
demonstration leaf's k 0.905; the street's trees are thick evergreens at 0.24-0.45 in the same model (below),
and the cost it measured — dim canopy far from a lamp lifted to the sky's level — scales with k. A slight
preference in one pair of two, with a measured cost, is not the bar #142 and #145 shipped at (4 of 4, 6 of 6).
Open: k per species, derived rather than picked; a second pair whose gate includes the reviewer's silhouette
count (near-edge leaf brighter than the sky beside it, far from lamps) and its near-black tile count; and
whether the two nearest corridor globes hold a LightPool slot at that camera, unmeasured.

**Gates.** mutation-sweep's offline list, run one by one: 62 of 62 at c97af72 in 456 s, and after
merging the working branch (#142 round 2) 66 of 66 at eb4d549 in 563 s. `boot-check` (port 8303): PASS, 128
checks in 1,634 s at c97af72 (load 22), and 131 checks in 1,716 s at the merge.

**Not measured, and why.**
- The species. k is the model's demonstration leaf; Sabal, Syagrus and Quercus virginiana are thick evergreens,
  0.24-0.45 in the same model. The gate runs at 0.244 too, so the direction does not rest on the choice, but
  the LEVEL a blind reviewer sees does.
- The hue. Light through a leaf is more saturated than light off it (blue transmits almost nothing); the term
  carries one scalar on the authored colour.
- The sun's transmitted half (left out by construction, see the fix) and any time of day but night: at dusk
  the term is below one 8-bit step.
- A bigger pool. Giving this one lamp a slot is measured above and buys almost nothing for its ring; a slot
  for every lamp in view is a per-fragment price (#142 read the pool's off the compiled shaders) and not this
  round's.
- The reviewer's corridor NEAR figure. Their far figure reproduces exactly and their near one only as the
  darkest quarter of the ring; the selection that gave 0.007-0.009 is not recoverable from the record.

#### The original record, kept verbatim

### #144 OPEN — a lamp inside a tree canopy leaves the leaves round it darker than the canopy further out
From #140's blind reviewer (2026-11-04), in BOTH arms. At corridor night the lamp hidden in the canopy at
(665,398): leaves 3-20 px from it read a median 0.007-0.009 linear, against 0.013-0.014 for the same canopy
40-90 px away. At fivepoints night, the lamp at (745,453): 0.0014-0.0016 against 0.0043. Leaves within a
metre of a street lamp glow in a photograph, so the gradient runs the wrong way. Not diagnosed. Candidates,
none measured: the leaf cards' material does not take the LightPool's lights, or takes them with normals
facing away; or the AO (whose broad darkening #141's review preferred) darkens the inner canopy and nothing
lifts it. #139 moved lamps out of palm crowns; which species these two canopies are is not checked.

### #145 FIXED AND PREFERRED BLIND 6 OF 6 (merged fc3b3d2) (A LEAF'S EDGE IS A PARTIAL PIXEL, THE TRUNKS ARE NOT LATTICES, A COVERED LEAF IS STILL LIT TO THE BLOOM; THE BARK'S TONE MEASURED AND NOT MOVED) — hard-edged foliage and pale trunks
Filed 2026-11-17 from the month's blind reviews, every one of which listed it among the things wrong in
BOTH builds, independently. The original record is kept verbatim under "#145 (as filed)".

**Measured first, on the BEFORE build (a2e0626), with the reviewers' own boxes.** `tools/leaf-edge.mjs` is
their statistic as an instrument: Otsu on log luma per box, every crossing walked outward to its own local
sky and leaf, an intermediate pixel inside a 15% deadband of that step's contrast. `hardFrac` is the share of
steps with no intermediate pixel, `midShare` the intermediate pixels of every pixel a step's run touches, and
the step count is always printed. The selftest runs synthetic canopies through linear HDR, ACES and the encode:
the alpha-tested known-bad reads hardFrac 1.000 at every exposure, a 4-sample resolve 0.424 (0.377 / 0.745 a
stop either way: the tone curve's shoulder pulls a mostly-sky pixel into the deadband, so two arms compare only
at one exposure, and every reading prints its sky level), and a box with no leaves is refused, not scored. On
the BEFORE corridor noon frame it reproduces the reviewers to the digit where they gave digits:

    corridor noon                            hardFrac  midShare               quoted
    canopy [640,240,760,320]                   0.892     0.049                "86% have no partial coverage"
    canopy xywh [470,130,330,110]              0.920     0.042 (230/5,498)    "3.8% of 5,983 are in-between"
    a signal mast against the sky (control)    0.543     0.214                polygon edges the 4 samples resolve
    a pole against the sky (control)           0.439     0.226                "12-17% at a pole or building edge"
    fivepoints noon [600,330,760,420]          0.730     0.155                "78%"
    fivepoints mast arm / lamp pole (controls) 0.450 / 0.313   0.143 / 0.236
    limb A xywh [292,328,10,8]     0.1951 linear, R:G:B 1.00:0.99:0.94      quoted 0.195, 1.00 : 0.99 : 0.94
    limb B xywh [262,350,8,8]      0.1704                                   quoted 0.170
    sunlit brick [100,282,80,14]   0.0913                                   quoted 0.091

So a leaf's edge is a step in a frame whose polygon edges are four times softer: the target is the frame's own
MSAA, not a number picked.

**Why it was a step on a 4-sample target.** src/post.js renders the scene into a 4-sample HDR target, so every
POLYGON edge resolves to a partial pixel. A leaf's outline is not a polygon edge: the stencil cuts it inside a
polygon, where the fragment shader runs once at the pixel centre and the alpha test keeps all four samples or
none. Alpha to coverage makes the alpha the sample mask instead, and three things in the vendored bundle decided
whether that is a fix or a new defect, each measured:

1. **The alpha is the coverage, so it cannot also be #114's tag.** three makes a coverage material non-OPAQUE
   (`opaque: transparent === false && blending === NormalBlending && alphaToCoverage === false`), so the
   `-(1 + share)` tag is never written, and a negative alpha would clamp to a mask of nothing anyway. Right for a
   leaf, which emits nothing; wrong for the signal lenses on the same material. So the coverage is NOT a flag on
   the shared material: `weldBucket` partitions each bucket by the stencil zone its triangles address, and the cut
   zones (oak stamps, both palm combs, the bark fringe) draw as a second group with `foliageMaterial`, a clone of
   `propMaterial`; every other triangle stays on `propMaterial`, in its own order.
2. **three cuts a coverage material's shadow at 0.5.** Its shadow cache copies `alphaTest =
   material.alphaToCoverage ? 0.5 : material.alphaTest`, onto a custom depth material as well, and 0.5 against
   0.42 moves 5,022 texels of the sun's map under one oak. `foliageDepthMaterial` writes ALPHA_TEST into its
   shader, and the map is the one-material build's byte for byte. In the district, without it (arm `depth05`),
   the dappled canopy shadow on the corridor road moves everywhere: 148,723 pixels change by more than 2 levels
   away from any edge, against 42,271 for the coverage alone, all of those inside the crowns.
3. **three's own coverage is not centred.** `smoothstep( alphaTest, alphaTest + fwidth( a ), a )` is 0 AT the
   test, so every cut edge moves half a pixel in: -9.68% of the oak's leaf on the gate page. COVERAGE_GLSL centres
   the ramp on the test: -0.17%. Measured once and refused: the ramp one pixel wide along the GRADIENT (`length`
   of the derivatives, where fwidth is their L1 sum), 3,598 partial pixels against fwidth's 4,188 at equal mass.

**And the measurement found one nobody had filed: the trunks were lattices.** The bark fringe is cut at every
vertex ray of a tube, on the argument that the silhouette is always on one. The rays that FACE the camera are cut
the same way and the back faces are culled, so the background showed through: on the gate page 22.3% of the oak
trunk's own span was uncovered, and in the corridor frame the reviewers' "torn, notched" ribbons were tubes with
a hole down their middle, one limb drawn as two strips. `BARK_RIM` fades the cut out where the tube's radial
normal looks at the camera (cosine 0.25 to 0.55; a front-facing ray of a three-sided limb is at worst 0.5), in
the colour pass only, so the sun's map is cut as before: 0.1% uncovered, and the silhouette keeps its fringe.

**The levers, one term at a time, on ONE page load a camera** (`tools/leaf-cover.mjs --district`, the arms switched
at runtime on the one coverage material; the `test` arm reproduces the BEFORE build's corridor frame to 75 pixels
of 1,440,000, 13 of them over 2 levels). hardFrac / midShare in the reviewers' boxes, and the leaf each box holds
(display-linear, the test arm's sky at 0 and leaf at 1):

    noon                         corridor A        corridor B        fivepoints        leaf held in A / B / fivepoints
    test (BEFORE)                0.892 / 0.049     0.920 / 0.042     0.730 / 0.155     0.6440 / 0.5230 / 0.6115
    centred                      0.579 / 0.168     0.498 / 0.184     0.531 / 0.221     0.6523 / 0.5293 / 0.6131
    rim (centred + rim, SHIPPED) 0.561 / 0.174     0.499 / 0.184     0.532 / 0.221     0.6555 / 0.5297 / 0.6132
    three (three's own ramp)     0.669 / 0.134     0.638 / 0.141     0.629 / 0.178     0.6016 / 0.4852 / 0.5905
    the frame's polygon edges    mast 0.543 / 0.214, pole 0.439 / 0.226 (corridor); mast arm 0.450 / 0.143,
                                 lamp pole 0.313 / 0.236 (fivepoints)

So the shipped arm's leaves read like the frame's own MSAA edges, and three's ramp would have bought a third less
of the edge for 3-7% of the crown. (The fivepoints controls are byte-identical in every arm; the corridor ones move
by a few hundredths, because a leaf stands in the corner of each box.)

**The price, in the units each gate reads.**

    draw calls     +17 at corridor noon (159 -> 176, the shadow pass included: the probe's `merged` arm, one
                   material and no groups, against the shipped one on the same page), +18 at fivepoints
                   (179 -> 197): a bucket with a cut zone in view draws two groups. The budget gate's p95 was
                   225-236 against a warn of 275.
    triangles      0: the same buffers in a different order. The gate page's one-material arm and its
                   alpha-tested split arm are byte-identical frames.
    the sun's map  0 texels on the gate page under every coverage arm (the custom depth material). In the
                   district the map's raw bytes differ between two runs of the SAME arm (test against test2:
                   499,048 texels), so the district's evidence is the frame, where every moved pixel is inside
                   a crown.
    shader         the cut group only: one fwidth and a divide for the ramp, a normalize and a dot for the
                   bark rim, a compare for the lit tag. Not timed: SwiftShader's frame time is not a result.
    AO             unchanged: the composite decodes a partial coverage, a bare 1 and the lit tag below all as
                   untagged, and the AO applies to an untagged texel as it did to an alpha-tested leaf (-1,
                   share 0).
    #114's tag     kept on every triangle outside the cut zones, which is what the split is for: the bench on
                   the gate page, welded into the same mesh, reads 1.000 tagged in every arm.

**And the first version bloomed at night, which only the dusk and night arms could see.** The coverage material is
not OPAQUE, so a leaf carried no tag, and the bright pass (#118) holds an untagged texel to the EMITTER's bar: 0.118
at night where a lit surface's is 1.331. Untagged leaf pixels over the emitter's bar: 18 at corridor dusk (worst
0.6846 against 0.314), 13,588 at corridor night (worst 13.39 exposed), 4 at fivepoints dusk, 1,100 at fivepoints
night, and the lamp-lit crown at corridor night (820,330) GLOWED where the alpha-tested build drew it crisp.

A coverage fragment cannot carry the negative tag, so a FULLY covered one writes src/post.js COVERAGE_LIT_TAG, 4,
and the bright pass reads it as lit, share 0, inside its own 0.01 band. Nothing else in the target can reach 4 (a
normal blend leaves the band at an opacity of 0.0034, an additive one at 0.01, and the clear's 1 needs three stacked
additive layers summing to exactly 3); it is exact in half float; and the composite needs nothing, -4 - 1 being
outside [0, 1]. On the gate page the tag sits on 0.675 of the crown's inner pixels where the untagged arm reads a
bare 1 on 0.677, and the GPU's bright target, read at bars of 0.001 and 1000 so no threshold arithmetic stands
between the decode and the reading, takes 0.00 of 112.10 from the 1,712 covered texels with the tag and 111.05 of
112.77 without it. The district, corridor night, one page load, the bright target summed over the frame:

    arm                              bloom energy     untagged leaf px over the emitter's bar
    test (alpha-tested, BEFORE)        19,914.08            -
    rim, with the lit tag (SHIPPED)    20,886.14  x1.049     3,984   (worst 19.71: a leaf edge over a lamp globe)
    notag (the first version)          23,420.89  x1.176    13,588   (reproduces the first run to the pixel)

**The residual is a PARTIAL leaf, and it is priced, not fixed.** Its alpha IS its coverage, so it cannot carry the
tag and keeps the emitter's bar, which is #118's rule for every untagged silhouette in the frame: a lit polygon's
edge against the night sky is untagged too. The coverage makes many more of them: on the gate page 2,785 of 4,497
interior leaf texels mix in a partial sample and hand on 88.49 of 157.48 at the extreme bars, against 1.97 of 258.97
for the alpha-tested build. At corridor night that is +4.9% of the frame's bloom, seen as a faint halo on the
lamp-lit crown's silhouette. Two levers were weighed and not taken: a second, depth-equal pass writing -1 into
every covered SAMPLE would tag a partial leaf over another leaf, but not one over the sky (the resolve mixes it with
the sky's +1, which #118 reads as untagged), at +1 draw call per cut bucket on top of the split's (the budget gate's
p95 would sit within ~10 of its 275 warn); and reading an untagged alpha in (0, 1) as lit would also re-bar
emitter silhouettes and normal-blended overlays across the whole frame, which is #118's decision, not #145's.

**The bark: measured, and its tone NOT moved.** The light, one term out at a time on the BEFORE build (the probe's
light arms, in exposed linear light off the scene target before the AO; the hemisphere light reads 0 at all five
boxes, being off at noon):

    corridor noon      total    sun (direct)     environment (sky + lit ground)   bounce
    limb A            0.1372    0.0607  44%       0.0707  52%                       0.0091   7%
    limb B            0.1227    0.0462  38%       0.0711  58%                       0.0087   7%
    limb R (shaded)   0.0985    0                 0.0951  97%
    sunlit brick      0.0904    0.0352  39%       0.0522  58%                       0.0044   5%

A limb under the crown takes as much direct sun as a sunlit wall and MORE of the sky: nothing tells the environment
term that a crown is over it, so the PMREM sky reaches a limb inside a canopy as it reaches an open wall, and the
limb in full shade (R) is 97% environment. That part of "pale" is not the albedo, and its lever is priced and not
built: the bark's IBL scaled by the crown's own sky view (about 0.45 under a closed crown) takes limb A from 0.1372
to about 0.098, the sun's term untouched; it needs an occlusion term per vertex that the tree builder does not
carry. Against a photograph, inside one frame each: a sunlit live oak trunk base (mly-688375340384481) reads 0.311
display-linear against 0.635 for the sunlit road beside it, x0.49, at R:G:B 1.00 : 0.68 : 0.47; the BEFORE corridor's
limb A reads 0.1951 against a sunlit road box xywh [700,560,60,30] at 0.2081, x0.94 (p50 against p50, x0.83), at
1.00 : 0.99 : 0.94. So the shipped bark is paler than that trunk by x1.7-1.9 and nearly neutral where it is brown.
One front-lit trunk is not a population (two boxes placed on a second panorama, mly-632026139822372, landed on sky
and wall), and half of the measured excess is the environment term, which a darker albedo would hide rather than
fix; so the vertex colour is left, and the measurement is here for the round that censuses trunks.

**Gates.** `tools/leaf-edge.mjs --selftest` (9 checks: the statistic, the known-bad alpha test at three exposures, a
box with no leaves refused); `tools/leaf-cover.mjs` (18 checks on a purpose-built page through the real PostStack:
the defect live, the fix, the centring, the split byte-identical, the sun's map, #114 on the bench, the lattice and
the rim, the tag on exactly the covered pixels, the GPU's bright pass reading it, and tools/bloom-math.mjs's copy of
the decode agreeing with the GPU) and its `--selftest` (28: each check against a known-bad summary); `leaf-mask`'s
split section; `bloom-source --selftest` (three more: the JS decode against the export); `boot-check`'s #145 arm
(the page ships centred, the rim, the lit tag; every cut bucket paired and casting through the foliage depth
material). Every entry of the gate list passes on this branch: the 45 offline entries (2026-11-18 01:34-01:36, at
nice 10 beside a capture), the 24 browser ones (02:48-02:51, `leaf-cover` PASS 18 in 16.1 s, `bloom-lit` PASS 14,
`mutation-sweep --selftest` PASS 19), and `boot-check` BOOT: PASS, 126 checks in 847 s on BOOT_PORT 8253
(2026-11-17 23:41, on the code at HEAD; nothing under src/, district/ or the gate has changed since). Not run:
`daynight-sweep` and the budget drive; the draw-call price is the deterministic +16..+18 below, against a budget p95
of 225-236 and a warn of 275.

**The mutation rows, each run alone on the committed tree** (`mutation-sweep --only`, 180-242 s a row, the tree clean
after every one):

    fol-a2c-off           caught by leaf-cover          the switch reads back unchanged and the frame does not move
    fol-uncentred         caught by leaf-cover          THE FIX (hardFrac 0.724 / 0.600) and the centring
    fol-depth-off         caught by leaf-cover          no custom depth material on the buckets, the sun's map moves
    fol-depth-uniform     INERT, recorded with its measurement: the sun's map stays byte-identical, because three
                          writes alphaTest onto the custom depth material per draw and each bucket's opaque group
                          (0.42) draws before its cut group; the literal is kept so the shadow does not lean on that
                          order (a bucket with no opaque triangles would be cut at 0.5)
    fol-split-none        caught by leaf-mask and leaf-cover
    fol-split-all         caught by leaf-mask and leaf-cover (13,656 of 13,656 non-tree triangles on the coverage)
    fol-zone-bark         caught by leaf-mask and leaf-cover
    bark-rim-off          caught by leaf-cover          the module ships the rim off
    bark-rim-column       caught by leaf-cover          the trunk 0.209 uncovered
    fol-lit-tag-off       caught by leaf-cover          the mechanism: a covered leaf left at a bare 1
    bright-lit-tag-off    caught by leaf-cover          THE LIT TAG REACHES THE BRIGHT PASS
    bloom-share-inverted  caught by bloom-lit and leaf-cover (repointed by intent onto the decode this change extended)

**The round's captures (2026-11-18).** `f145b` is a2e0626, served from a git archive of it on its own port; `f145`
is this branch. Corridor and fivepoints at noon, golden and dusk, `?traffic=0`, no pedestrians, clouds frozen, one
hero-shots job per framing; both tags' audits are committed (docs/f145b-audits.json, docs/f145-audits.json), and the
triangles are identical in all six pairs:

    draw calls          corridor noon/golden/dusk     fivepoints noon/golden/dusk
    f145b (BEFORE)        159 / 171 / 177               179 / 191 / 200
    f145  (AFTER)         176 / 188 / 193               197 / 209 / 218      +16..+18
    triangles             559,747 / 574,265 / 573,413   592,278 / 606,796 / 621,569   both arms

The reviewers' boxes on the captures themselves, hardFrac / midShare, BEFORE -> AFTER:

    corridor [640,240,760,320]          noon 0.892/0.049 -> 0.561/0.174   golden 0.916/0.034 -> 0.578/0.152
                                        dusk 0.912/0.038 -> 0.565/0.158
    corridor xywh [470,130,330,110]     noon 0.920/0.042 -> 0.499/0.184   golden 0.911/0.038 -> 0.491/0.188
                                        dusk 0.917/0.038 -> 0.517/0.175
    fivepoints [600,330,760,420]        noon 0.730/0.155 -> 0.532/0.221
    corridor mast / pole (controls)     noon 0.543/0.214 -> 0.505/0.224 and 0.439/0.226 -> 0.345/0.254 (a leaf in each)
    limb A, limb B, brick, sunlit road  byte-identical in both arms: the bark's tone is not moved

`blind-compare f145b f145` refused the three fivepoints pairs for low signal (1.31 to 2.03% of facade-band samples
over 4/255, the upper and ground bands 0%): the change is confined to leaf edges and limbs, and the arms are different
builds by their own audits (179 against 197 draw calls). Built with `--force`; the set is docs/shots/blind
(gitignored), and its key stays out of git until the review is back.

**Not measured.** FXAA over the MSAA (`msaa+fxaa`, which src/post.js keeps as an A/B): it would blur every edge in
the frame and not only the leaves'. The "1-3 px far objects appear or disappear" a reviewer added: a temporal
statement no single frame can measure. The night residual at fivepoints after the tag (its first-version count was
1,100 against corridor's 13,588). Whether the lamp-lit crown should glow at all: a photograph says leaves within a
metre of a street lamp do, and #118 says lit light blooms only over 1.331.

**PREFERRED BLIND, 6 OF 6 (2026-11-18), clear in the corridor and slight at fivepoints.** One reviewer, fenced
to the twelve frames with `png.mjs` and `crop.mjs`, told only that the arms are two builds of the same scene.
It found the trees to be the whole difference (every pixel more than 40 px from a strongly differing one within
3 levels; the corridor road band 0 of 176,000 px) and called the arm it rejected "see-through": its own
classifier, which compares each differing region with a ring both arms agree on and has a selftest that
swaps the arms, put 137-148 see-through regions (15,966-18,559 px) on f145b in the corridor against 6-11
(180-296 px) on f145, and 8-13 against 0-1 at fivepoints. In the same direction on every pair, f145 against
f145b: luma steps per scanline across the corridor trunks 0.79-4.82 against 1.81-6.67; leaf/sky edges with
no intermediate pixel 69.3-74.3% against 94.9-97.3% in the corridor; isolated sky pixels inside a canopy
16-88 against 43-148; and the ground at the trunk bases 2-6% darker, which is the contact the lattice let
through. It decoded the letters from the
pixels — five signatures, none disagreeing on any pair — and its six preferences are all f145. Its
fivepoints verdicts rest on 193-282 px of trunk a frame, 3-10 px wide, and it says so.

Found in BOTH arms, filed as #147: trunk silhouettes still torn on f145 (a base-left trunk edge jumping 3 px
or more between adjacent rows 12 times in 101, square bites 9 px deep at 1:1), one leaf card's quad outline
standing against the sky as a straight line at -27.1 degrees, 70% of a car roof's edges and 78-87% of the
poles' as hard steps (geometry, not foliage), and the trunks as long pale tubes with 9% fine texture. And a
dark AO ring round a wall sign, recorded under #138.

#### #145 (as filed)
- **Leaf edges are binary.** "86% of leaf/sky boundary pixels have no partial coverage" (corridor noon
  [640,240,760,320]) and "78%" (fivepoints noon [600,330,760,420]); "only 3.8% of 5,983 leaf/sky edge
  pixels are an in-between value" (corridor noon [470,130,330,110]) against 12-17% at a pole or building
  edge; "92-94% of sky-to-leaf steps have no intermediate pixel" in three corridor canopy boxes (#125's
  arch reviewer). One reviewer added that 1-3 px far objects "appear or disappear depending on which
  pixels they cover". The boxes are in two conventions as quoted: the first two are x0,y0,x1,y1 and the
  third is x,y,w,h (330 < 470 cannot be an x1).
- **Trunks and limbs are flat pale ribbons.** "Flat, pale, colourless strips about 30 px wide" at
  corridor noon from (20,520) to (480,180) and from (1170,150) to (1530,520); luma 0.195 and 0.170 at
  [292,328,10,8] and [262,350,8,8] (x,y,w,h), RGB about 1.00 : 0.99 : 0.94, "twice as bright as the
  sunlit brick wall [100,282,80,14] (0.091)". Another: "smooth untextured ribbons with torn, notched
  edges"; another: a limb box at 0.437, "brighter than the sunlit bonnet (0.345) and road (0.287)".
  (#125's batch reviewer: "the corridor's tree limbs as flat pale ribbons brighter than the sunlit
  bonnet".)

Unmeasured leads from reading the code: every static prop shares ONE material (`propMaterial()`,
src/streetfurniture.js) whose `alphaMap` stencil is cut at `alphaTest` 0.42, and src/post.js renders
the scene into a 4-sample MSAA target, so an alpha-tested cut-out edge is decided per PIXEL and gets no
partial coverage however many samples the target carries; three's `alphaToCoverage` would turn the test
into coverage. The bark's albedo is a vertex colour (`OAK_BARK`, sRGB 0x847f75-0x9a9488) whose comment
calls live oak bark "PALE", and nothing has measured it against a photographed trunk.

### #146 FIXED — a parked car crept 4.9 mm/s, and two of the world fence's checks only passed because of it

**Fixed.** `src/vehicle.js` holds a car that is under 2 cm/s (`REST_HOLD_MS`) with no throttle and every
wheel down: the planar velocity and the yaw rate are cleared before the integration, which is the only
place they become motion. Throttle in either direction releases it and the suspension's vertical motion
is untouched. `physics-test` §7b, four headings:

    parked 115 s, no input           hold on 0 m, 5e-13 rad      hold off 1.082 m, 6.0e-3 rad
    full throttle 2 s from parked    9.312 m/s                   9.307 m/s
    coasting down from 1.5 m/s       22.3219 m, held 0 steps     22.3220 m

The crawl is 9.4 mm/s at that gate's 60 Hz step against 4.9 at the game's 120 Hz substep, so it moves
with the step: it is what the integration leaves over, not a force anything in the car's model means.

**Taking it away failed two of `blocker-test`'s fence checks, and both were defects the crawl had been
covering.** Isolated one term at a time, the homing player's time home from each pose, 30 m out:

    pose          old player, crawl   old player, held   new player, crawl   new player, held
    tangential         142.5 s             never              10.6 s              10.6 s
    +1 deg out         129.5               never              17.6                17.6
    +6 deg out          76.3               never              15.0                15.0
    -6 deg out         139.1               never               9.9                 9.9
    +30 deg out         12.2               12.2               12.2                12.2
    dead outward         6.7                6.7                6.7                 6.7
    dead home            3.7                3.7                3.7                 3.7

- **The homing player steered AWAY from home going forward.** A positive steer turns a nose on +z
  toward +x (`src/vehicle.js` rotates each steered wheel about +y by the steer angle); the player's
  forward branch took the sign of `fx*hz - fz*hx`, which is the opposite. On the tangential pose it
  turned outward to +0.007 of dot, lost the throttle and stopped. It got home in two minutes only
  because the crawl at full lock rotated the parked car about 11.5 degrees, past `ahead < -0.2`, where
  the REVERSE branch (whose sign was right) backed it in. Same fence, same player, the crawl removed:
  never. So what recovered those four poses was the crawl, and the section's own record — "with the
  old code the four poses at and near tangential recovered from NONE of them inside 180 s" — was
  measured through a player that could not recover them by driving. (Whether the round that wrote it
  was also measuring the crawl, once its fix took the brake off a parked car, is the obvious reading
  and was not measured.) The player now does what the HUD says (`composeFence`'s verb, which is the
  fence's own `noseOut`) and steers the leading end home; with the crawl or without it the four poses
  read the same to 0.1 s.
- **The tangent was a point.** A settled car's own pitch and roll turn its nose by their product:
  measured over 24 headings, up to 5.0e-8 off the placed heading with the throttle held through
  touchdown. Any positive swing read as outward and forward was refused, at exactly the pose the gate
  says must not be ("the tangent itself is not refused, or a stationary car could never get moving" —
  which passed, because it hands the fence an exact (0, 1)). `FENCE_TANGENT` is a band of 1e-6, 20x
  the swing and 1/1000 of sin 0.06 degrees, the smallest outward nose the gate requires refused; both
  margins are checks now. A first version used 1e-9, sized off the quaternion's own noise (6.1e-17 on
  a nose built exactly tangential) rather than the suspension's, and the six tours that start at rest
  on the tangent still read an arc of 0 m. With the band they tour 133 m at the crawl, as before.
- **And the latch arm's subject went with the crawl.** It asserts the fence does not brake a parked
  car on its own rounding noise, and that the drift "is real, so the arm is not measuring nothing" —
  which now reads 0. It runs with the hold OFF (`restHoldMs = 0`), the worst case a regression in the
  hold would bring back, and a new check says the same car with the hold drifts exactly 0.

Rows, each run alone on the committed tree: `fence-dir` (repointed to the band's refusal) caught by
blocker-test on "driving home is allowed" and nine more; `fence-tangent-point` and `fence-tangent-quat`
by blocker-test on "the car did move in every one of these arms" (the six rest tours read 0 m), the
second also on the band's margin check; `rest-hold-off` by physics-test §7b and blocker-test's held-car
check; `rest-hold-throttle` by blocker-test, crash-test, roadpath-test, shunt-rate and playtest.
`fence-tangent-point` is NOT caught by the pose sweep any more, and that is the HUD-reading player
working: a nose read as out by 5e-8 says "reverse", and reverse is allowed. blocker-test 128 -> 131
checks, physics-test 22 -> 26; the 51-gate offline list green.

#### #146 (as filed, in #124's round)

A parked car on perfectly flat ground creeps 4.9 mm/s with no input, 0.546 m in 115 s at every yaw,
because the tyres resist motion only viscously and have no static friction. In the district at the
corridor camera's focus it crept 3.8 mm/s, and the sun's shadow box follows that focus.

### #147 OPEN — what #145's blind reviewer found wrong in BOTH arms: torn trunk silhouettes, a leaf card's outline against the sky, hard geometry edges

From #145's blind review (2026-11-18), present in the preferred build as well as the rejected one, corridor and
fivepoints at noon, golden and dusk. Coordinates are the 1600x900 hero frames; nothing here is diagnosed.

- **The trunk's silhouette is torn even with #145's rim.** The corridor's base-left trunk, rows 545-649 at noon:
  its right edge moves between columns 41 and 56, jumping 3 px or more between adjacent rows 12 times in 101
  (max 9 px). A notch on the right-hand upper trunk at about (1472-1482, 190-210) is byte-identical in both
  arms: square bites about 9 px deep, visible at 1:1, the red pilaster behind showing through. #145 took the
  lattice INSIDE the trunk from 22.3% uncovered to 0.1% (`leaf-cover`); the bark fringe's cut at the
  silhouette, where #145's rim does not reach (faces at a grazing angle to the camera), is what is left.
- **A leaf card reads as its quad.** Top-left of the corridor: one large flat card's lower-right boundary over
  columns 215-300 fits a single straight line at -27.1 to -27.2 degrees in all four arms tested, residuals
  2.1-2.8 px RMS. Edge-on cards also draw as 1 px dark strokes just under it.
- **Geometry edges are as hard as the leaves were.** 70.4% of a car roof's edges at corridor noon
  [150,590,480,630] are steps with no intermediate pixel (43.1% golden, 9.2% dusk), and 78.5-87.2% of the
  poles' against the sky at fivepoints [0,160,160,300] + [990,220,1040,300]; identical in both arms, so it is
  the resolve and not the foliage. #145 left FXAA over the MSAA unmeasured; this is the measurement it would be
  priced against.
  **Taken up as #150 (2026-11-29):** those figures are a fixed-byte-threshold statistic and reproduce exactly; the step
  is three's blit averaging linear light before the display chain, and a display-space resolve is built, ships off,
  and goes to blind review as g150 against g150b. **Answered (2026-11-30): the blind review preferred the SHIPPED
  linear resolve 8 of 8 - a ramp in display values is a dark rim in light - and the display resolve stays off;
  see #150.**
- **The trunks and limbs are long, straight, pale tubes.** The left limb crosses about 470 px of frame as one
  cylinder; the right upper trunk [1452,5,1474,60] has about 9% fine texture (high-pass RMS over mean, linear)
  and no bark structure. The reviewer had no reference photograph and recorded it as an observation; #145
  measured one photographed trunk at x0.49 of the sunlit road beside it against the shipped limb's x0.94, and
  did not move the tone on one sample.
- **Seen again by #36's blind reviewer (2026-11-18, frames at 54ae702, before #145):** the corridor's tree limbs
  as flat pale ribbons with torn ends, crossing the facades diagonally from about (1190,190) to (1520,530). Not
  measured; recorded as a further independent sighting.
- **Canopy pinholes, from #142 round 2's blind reviewer (2026-11-28, frames at 9672d00, which contains #145):**
  the corridor canopy shows 857 (golden) and 481 (dusk) isolated full-brightness single pixels - sky through a
  gap with no partial coverage at its edge - identical in both arms.
- **And from #123's blind reviewer (2026-11-29, #123's dusk and night pairs), in both arms:** sky-to-foliage
  transitions 0-1 px wide on 85.8% / 86.5% of corridor's box 100..1000 x 0..420 and 80.8% / 84.5% of fivepoints'
  440..870 x 330..420; 25 and 28 single-pixel sky specks inside the corridor canopy (321-755, 243-365); eleven
  isolated white single pixels at identical positions in both corridor-night arms, nine of them at the far end
  (785-832, 485-500); the corridor's limbs as straight untextured cylinders leaning 31-45 degrees (the reviewer's
  detail index 0.011, against a painted pillar's 0.014 and the brick pavement's 0.027); and a straight ~100 px
  leaf-card edge from about (210,160) to (300,115).
- **And from #144 round 2's blind reviewer (2026-11-29, corridor night, both arms):** the triangular leaf card
  near (1266..1344, 51..101) puts 60 of 65 sky-to-card transitions on one line at 31.2 degrees, 0.24 px RMS over
  about 91 px, and the top-left card (190..310, 50..140) is the same; THIN 1-PX LIGHT OUTLINES trace leaf shapes
  over darker foliage, e.g. (1213, 98) at 49,34,11 against neighbours of 1-8 (a 1-px ridge detector fires 91 times
  per 10k px in the overhead canopy and 72 top-left, against 26 on the road and 13 on a facade; it fires on road
  texture too), not filed before; and the left limb is an untapered pole, its centre -2.5 +/- 0.9 px off a straight
  line over 380 px, its width narrowing only with perspective, 36 -> 20 px. Not diagnosed.

### #148 FIXED — 23 street lamps had their pavement-side globe in a building; the fivepoints "lamp inside a building" that prompted the census is a specular glint

**The report is not a lamp.** Rebuilding the fivepoints hero camera offline exactly as `placeHeroCam` does
(it lands at (31.45, -156.82) against the capture log's (31.5, -156.8)) and projecting every placed lamp
head: none lands within 130 px of the glow at (1124..1158, 260..286); the nearest heads are at (991, 274)
and (1447, 329). A ray through the glow hits building 401's wall at z -151.83, 6.2-6.6 m up and 17 m out,
5.6-6.8 m from the head of the lamp at (53.4, -153.3), and the camera sits within 2.7 degrees of that lamp's
mirror direction off the wall, both rays at grazing incidence (76 and 73 degrees off the wall's normal). #142's builder
had measured the same pixel at 4,184 nits with the LightPool on and 202 with it off. So it is the lamp's
specular lobe on a facade at grazing incidence; whether that wall's material should return a lobe that
bright is a material question and is not settled here.

**But the census the report prompted found real ones.** The fixture carries two globes (LAMP_GLOBES): the
arm's own, 2.2 m out over the carriageway, and a pavement-side one 1.0 m BEHIND the post. The station
search refused a post that would stand in a building and never asked about the globes. Counted in 3-D —
each globe a sphere at its own height, in a wall when it is nearer a footprint than its radius and the
building rises past the sphere's bottom (the median building is 6.4 m, and a globe at 7.7 m over a lower
roof is not in it):

    globe                       in a wall    centre inside    wholly buried     of
    the arm's (2.2 m out)           1             0                 0          1,228
    pavement side (1.0 m back)     23            14                 9          1,228
    after the fix                   0             0                 0          1,222

The 2-D test without heights reads 22 centres inside for the pavement globe and one for the arm's, the
latter over a building lower than the globe, which is why the height is part of the rule. The search now
skips a candidate spot whose either globe would be in a wall, exactly as it skips one whose post would:
1,222 lamps (18 stations refused against 11, 6 fewer lamps), the street lit on both sides 84.9% against
85.2%, 39 edges lit on one side only against 36. `kerb-stand` counts it with its own predicate
(`globesInWalls`, written from the footprints rather than through the placer's `buildingClearance`), 29 -> 30
checks, the selftest 11 -> 16 with a buried globe, one nearer the wall than its radius, a clear one, the
arm's own and a roof under the globe. Row `lamp-globe-walls`; `lamp-yaw-along` repointed, because the
first cut computed the yaw twice and `mutation-sweep --selftest` caught the row matching both.

Not done: facade protrusions (cornices, sills, signage) are not in the footprint, so a globe can still
stand in front of one; nothing measured how close the nearest is.

#### #148 (as filed, from #142's blind reviewer, 2026-11-18)

"A lamp sits inside a building (fivepoints). At night a 704 px fully white glow at (1124..1158, 260..286),
the second-largest in the frame, straddles the corner of the brick building. At dusk neither arm shows a
globe there: A reads (133,100,99), which is wall and facade, whereas the frame's real globes read about
(159..194, 115..149, 90..117). This is the source of B's dusk hotspot. Of the 13 lamps in this frame, it is
the one with no visible head."

### #149 FIXED — a car the rest hold keeps still no longer turns its wheels (40d34e8)

**Measured first, offline.** A vehicle.js car on flat ground, held by #146's rest hold for 60 s: the body
moved 0.000 mm and the hold fired on every step, and the wheels turned anyway - at the game's 1/120 step
29.7 / 60.4 / 30.8 / 0.0 deg with no input and 29.7 / -121.3 / -88.6 / 237.7 deg with the brake on, the
wheels turning against each other; at 1/60 exactly twice those, so it is a per-step quantity and not
motion. The reading below was right: the wheel loop turns each wheel by the step's vLong, and the hold
then discards the velocity that vLong came from.

**The fix** restores, when the hold fires, the angle each wheel started the step from (`spinPrev`,
refreshed at the top of the wheel loop). It is exact and it is the same statement as clearing the
velocity: the car did not move. After it the same probe reads 0.00 deg on every wheel at both steps.

**Gates.** physics-test 7b, three checks: the held wheels move 0 rad free at four headings over 115 s and
braked over 60 s, with the hold asserted on every step (6900 of 6900, 3600 of 3600); a car driving away
from the hold turns every wheel through 0.994-0.996 of the distance it covers; and a car that coasts
until the hold takes it (64.8 s, 65.5 rad of turn on the way) keeps its angle exactly on that step - a
fixed 2 s wait after the coast was the first version, and it measured the coast's own last 117 mm of
viscous roll as a snap. Mutation rows `rest-hold-wheels` (the restore removed: caught by physics-test)
and `rest-hold-wheels-stale` (a stale starting angle, the wheels snapping back 65 rad: written, NOT yet
run - the session was paused before it). mutation-sweep --selftest PASS 19. Not run on this change: the
offline list and boot-check; CI's static gates and budget drive run on the push.

**Still open:** whether the reviewers' red car IS the player's car. If it is a traffic or parked car its
rims change for another reason, and this fix, while real, is not that one.

#### THE ORIGINAL RECORD, kept verbatim
### #149 OPEN — a stopped car's rims turn between two captures while its body does not

From #36's blind reviewer (2026-11-18), in both fivepoints pairs (noon and golden) and in both builds: the stopped
red car's two visible rims differ between two frames captured minutes apart off ONE page load - x492-513
y579-608 and x588-613 y580-612, 624 px at noon and 494 at golden, max |d| 20 levels - while 25 and 13 of its
12,607 body pixels differ, by 1 level. #142's round-1 reviewer saw the same car's "sub-pixel noise" in its night
control across two page loads, and round 2's builder measured 14 px of it. A real car standing still does not
turn its wheels.

Not diagnosed. Read and NOT measured: `src/vehicle.js` advances `w.spinAngle += (vLong / this.wheelRadius) * dt`
inside the wheel loop, BEFORE #146's rest hold clears the planar velocity, so a car the hold keeps still would
still turn its wheels by whatever velocity the step built up and the hold then discards. Only the player's car
runs that model - a grep of src/ for wheel rotation finds vehicle.js and nothing else - so the first thing to
check is whether the red car IS the player's car at that camera. If it is a traffic or parked car, its rims
change for another reason (a reflection or a light), and the reading above is wrong.

The check is offline and cheap: hold a vehicle.js car under the rest hold for a minute of sim, assert
`restHeld` counted, and read every wheel's `spinAngle` before and after.

### #150 MEASURED AND REFUSED BY BLIND REVIEW, 8 OF 8 FOR THE SHIPPED LINEAR RESOLVE (the display resolve ships OFF behind `setMsResolve`; merged 00e446b) — a camera averages light, and so does three's blit: the display-space resolve drew a dark rim round every silhouette and dimmed every distant lamp

**THE BLIND REVIEW (2026-11-30), its eight pairs decoded against the key afterwards.** One fenced reviewer,
sixteen frames and no repository: the shipped linear resolve `g150` against the display resolve `g150b`,
corridor and fivepoints at noon, golden, dusk and night. It found the change unaided and named its mechanism
from the pixels alone:
- Every pair differs only at pixels partly covered by two surfaces. Flat areas have at most 65 changed pixels
  a frame, a road box's strong texture edges 0 of 887, and the pure pixels either side of every edge are
  byte-identical.
- One arm is at least as bright as the other in every channel of every changed pixel: 1,018,274 channel values
  higher, 0 lower, over 392,131 changed pixels. Reproduced off the committed frames before quoting, to the unit.
  That is any channel at all; the builder's 25,589-58,179 a frame below counts something narrower.
- On clean mixed pixels (the middle of a 3-pixel line between two plateaus at least 40 levels apart), one arm's
  fraction of the way between its plateaus in sRGB values peaks sharply at 1/4, 1/2 and 3/4: it averages
  DISPLAY values. The other arm's fraction in LIGHT lands on 0.22-0.25, 0.47-0.51 and 0.75-0.77 by day, the
  coverage to 0.035: it averages light.
- It averages before the tone map. A night lamp core reads 248/244/233 where four display-range samples with
  the other arm's mean could not average above about 188.

Its instrument carries a selftest on synthetic frames of known coverage, with a known-bad case. Decoded, the
light-averaging arm is `g150`, the shipped build, in all eight pairs:

    pair               preferred  strength                     the reviewer's measurement
    corridor noon      SHIPPED    slight                       light emitted at 1/4, 1/2, 3/4 coverage 0.22/0.51/0.77
                                                               against 0.13/0.35/0.64; a 1-px lamp arm 1.70 px wide in
                                                               light against 1.90
    corridor golden    SHIPPED    slight, the largest by day   4,616 px differ by more than 32; a sunlit far-car rim
                                                               (732,550) 235/231/169 against 122/109/51 beside a
                                                               206-221 panel
    corridor dusk      SHIPPED    slight                       an edge staircase's four steps, in light: max/min 1.32
                                                               against 2.99
    corridor night     SHIPPED    clear at the distant lights  18 px near-white in the shipped arm only, 0 in the other
                                                               only; a red lens (812,497) 142/33/24 against 92/29/22,
                                                               its light over its surround x2.9, a green lens's x7.2
    fivepoints noon    SHIPPED    slight                       the gantry's top edge at 1/4 sky coverage emits 0.24-0.27
                                                               of the sky's light against 0.08-0.09
    fivepoints golden  SHIPPED    slight                       staircase max/min 1.19 against 2.29
    fivepoints dusk    SHIPPED    slight                       staircase max/min 1.26 against 2.70
    fivepoints night   SHIPPED    clear at the distant lights  6 px near-white in the shipped arm only; core over
                                                               surround in light 3.27 against 2.70

**So the premise was the statistic's, and the shipped resolve is the photographic one.** In the reviewer's
words: "A sensor pixel half covered by sky records half the sky's light; the lin-AA arm does that." The display
resolve does three things to the frame:
- it gives every dark-on-bright silhouette a dark rim, 0.1-0.16 px heavier per edge in emitted light;
- its error varies with coverage, so the steps of a slanted edge come out unequal (max/min 2.3-3.1 against
  1.2-1.3) and read as ropey;
- it turns sub-pixel lights into dull smudges.

This round had measured the first half of that already, and drew the opposite conclusion from it. The page's f is
the DISPLAYED fraction of the step, and the display resolve puts f on the coverage. That is a ramp in display
values, and a ramp in display values is not a ramp in light: it is the dark rim. The fixed-threshold figures #147
quoted (70.4% / 83.0% "hard") read the bright side's display level as much as the edge, as the record below shows.
The question the bullet raised was whether a partial pixel sits in the wrong place on its step. The review
answers no, so the display resolve ships off and stays off. What merges:
- the switch;
- `tools/aa-resolve`, the page that says the shipped resolve lands on its own chain's prediction to 0.14 of a
  2.5-level tolerance, which is now that gate's job;
- `tools/aa-district`;
- the arms and the rows.

**Measured in BOTH arms, and where each goes:**
- **Only four coverage levels a pixel.** A shallow edge holds each level for about 50 px and then jumps; the
  fivepoints gantry's top edge plateaus at x453-504 and x505-554 on y323, identically in both arms. That is the
  sample count. 8 samples cannot be measured on SwiftShader (below), and the model says they halve the floor.
- **An amber pixel on fivepoints' white parked car at (1102,611).** It is pure yellow (blue 1-11) in all eight
  fivepoints frames and reads as a lit lamp at every hour:

      hour     display arm   shipped
      noon     207/207/11    240/240/11    beside a panel at 133-148
      golden    24/17/8      245/249/8
      dusk     233/232/6     252/252/6
      night    105/128/1     193/210/1

  Reproduced to the unit. An encoded mean of 24 caps four display-range samples at a linear average of about
  48, so one sample in that pixel is far outside display range, possibly non-finite. Recorded under #120; not
  diagnosed.
- **Dense sub-pixel geometry at both vanishing points.** 20-38% of all changed (edge) pixels fall in a window
  covering 5.6% of the frame (1-px poles, signal arms, foliage), which would shimmer in motion in both arms.
- **Unmeasured impressions.** The corridor's trees read as smooth, straight, leaning cylinders (#147's fourth
  bullet). The foreground parked car's headlamps read as cartoon "eyes"; #125's cartoon headlamps were fixed,
  so this is a later sighting, not measured.

The reviewer's caveats:
- A still cannot show motion. In the shipped arm, a chain of sub-pixel very bright features becomes single hard
  white pixels (corridor night, 797-806 x 488-500), which may sparkle when the camera moves.
- The tone curve was inferred from the toe-and-shoulder pattern, not fitted.

It disclosed that CLAUDE.md was loaded into its context and that it saw no description of a resolve change in
it. The fence folder carried a neutral name this time.

#### #150, the record as it stood on wip/aa-150 at 00e446b before its blind review, kept verbatim
### #150 OPEN, BUILT AND NOT YET BLIND-REVIEWED (the display resolve ships OFF, behind `setMsResolve`; the pair is g150 against g150b) — a geometry edge reaches the display as a step because three's blit averages LINEAR light: a pixel a quarter covered by fivepoints' noon sky displays at 0.49 of the step, not 0.25

Split out of #147's third bullet (2026-11-29). #147 keeps the record as filed; this entry is the round. The blind
pair is g150 (the shipped linear resolve) against g150b (the display resolve); nothing below says which a reviewer
should prefer, and the set went out un-decoded.

**The reviewer's numbers are their definition's, and they reproduce to the digit.** #145's blind reviewer left
their scripts: the "geometry control" is `edgewidth2` at FIXED display-byte thresholds, an edge running from the
last pixel at or under 60 to the first at or over 110 within 5 px, "intermediate" if a pixel sits inside the middle
70% of the edge's own ends. On the f145 frames it gives 70.4 / 43.1 / 9.2% (the corridor roof [150,590,480,630], by
column) and 83.0 / 78.5 / 87.2% (the fivepoints poles, by row) at noon / golden / dusk, in both arms - exactly the
figures #147 quotes. A partial pixel the resolve put ABOVE 110 counts as "no intermediate pixel", so the statistic
reads the bright side's display level as much as the edge: the roof is 190 bytes at noon and under 110 at dusk,
which is most of why one roof reads 70% and then 9%. Through the composite's chain for a pole (1/26 of the sky)
against fivepoints' noon sky (193 bytes), the linear resolve puts a quarter-, half- and three-quarter-sky pixel at
105, 150 and 176 bytes, so two of the three read "hard"; a perfect display ramp puts them at 64, 109 and 153 and the
statistic would still call the last one hard. The same frames through `tools/aa-edges.mjs` (an edge between two
flat plateaus, its own ends, a 12% deadband) read 18.4 / 5.9 / 13.0% (roof) and 38.1-52.0% (poles), and through
`tools/leaf-edge.mjs` (display-linear, 15%) 26.4 / 8.8 / 15.8% and 25.3-48.4%. Three definitions, three sets of
numbers; what they share is the direction below.

**The mechanism, measured where the coverage is known: `tools/aa-resolve.html`.** The district cannot say what a
pixel's coverage was; this page draws its geometry three times - the frame through the real PostStack, a
white-on-black coverage mask into a plain 4-sample target, and an ID mask - so every edge pixel's displayed value
is read against its own coverage on this rasteriser's sample pattern. f is the displayed fraction of the step at
bright coverage c; a resolve the display reads as a ramp puts f on c (0.25 / 0.50 / 0.75):

    panel (exposed)           msaa, shipped         the chain predicts     msaa+fxaa             display resolve
    sky 0.05, 26:1 (dusk)     0.283 0.555 0.794     0.286 0.555 0.790      0.388 0.519 0.666     0.246 0.499 0.754
    sky 0.20, 26:1            0.398 0.664 0.856     0.401 0.666 0.857      0.430 0.562 0.725     0.247 0.498 0.748
    sky 0.39, 26:1 (noon)     0.492 0.749 0.901     0.494 0.751 0.903      0.451 0.597 0.771     0.255 0.512 0.768
    sky 1.5, 26:1 (shoulder)  0.754 0.910 0.970     0.754 0.910 0.969      0.493 0.669 0.867     0.331 0.652 0.885
    two lit surfaces, 4:1     0.412 0.682 0.866     0.416 0.685 0.869      0.389 0.583 0.789     0.259 0.522 0.774
    a lamp, 40 on 0.002       0.992 0.997 0.998     0.993 0.998 0.999      0.561 0.665 0.823     0.526 0.907 0.987
    leaf, alpha to coverage   0.491 0.749 0.902     0.494 0.751 0.903      0.478 0.553 0.696     0.254 0.512 0.769

The shipped resolve lands where the composite's own chain puts the coverage-weighted radiance, to 0.14 of a
2.5-level tolerance at every level of every panel: the samples, the mask and the blit are right, and the defect is
the order of operations. **And it does not start where the hypothesis put it.** The brief named ACES's shoulder;
the excess is already 0.033 at a dusk sky of 0.05 exposed, which is the sRGB encode's 0.41666 power alone. The
shoulder is the worst of it (0.754 at a quarter), not the start. A lamp at night is the extreme: a quarter-covered
pixel at 0.992 of the step - the edge has one displayed level.

**The district: same edges, same frame, every hour.** `tools/aa-district.mjs` captures each arm off one settled
page with an HDR sidecar (the msaa arm's exposed luma, and each pixel's class from the depth and #114/#145's alpha
tags), and its msaa and display frames are BYTE-IDENTICAL to all sixteen frames of the blind pair: these are the
reviewer's frames. An edge counts below only where aa-edges finds it in ALL FOUR arms, on the same scan line with
its centre within 2 px, so each row is one population. x is the linear contrast (p50, bright plateau over dark,
exposed). hard is aa-edges' hard fraction; f the mean displayed fraction of the step at the edge's transition
pixels, from its dark side - a ramp over a population of sub-pixel phases puts it at 0.5:

    framing    hour    class      n      x   hard: off  msaa  fxaa  disp    f: msaa  fxaa  disp
    corridor   noon    sky     3994    8.4        0.99  0.31  0.01  0.28       0.56  0.49  0.43
    corridor   noon    lit     1957    5.1        0.28  0.09  0.03  0.08       0.54  0.51  0.53
    corridor   noon    lamp     107    7.4        0.82  0.31  0.02  0.17       0.62  0.50  0.55
    corridor   noon    leaf     791    3.3        0.85  0.32  0.01  0.30       0.56  0.51  0.53
    corridor   golden  sky     5692    7.8        1.00  0.28  0.01  0.26       0.57  0.49  0.43
    corridor   golden  lit     1465    5.3        0.26  0.09  0.02  0.08       0.55  0.52  0.54
    corridor   golden  lamp      81    7.2        0.81  0.30  0.01  0.22       0.59  0.52  0.50
    corridor   dusk    sky     3814    8.3        0.99  0.24  0.01  0.24       0.48  0.48  0.37
    corridor   dusk    lit     1316    5.7        0.29  0.09  0.04  0.09       0.55  0.51  0.54
    corridor   dusk    lamp     143    4.9        0.87  0.24  0.01  0.21       0.55  0.48  0.47
    corridor   night   sky      545    4.9        0.95  0.24  0.01  0.23       0.55  0.49  0.46
    corridor   night   lit     1026    4.5        0.19  0.06  0.01  0.06       0.55  0.52  0.55
    corridor   night   lamp     254    5.7        0.70  0.20  0.02  0.19       0.40  0.44  0.37
    fivepoints noon    sky     2345   25.8        0.83  0.39  0.23  0.21       0.55  0.50  0.43
    fivepoints noon    lit     3996    5.0        0.33  0.12  0.07  0.11       0.55  0.52  0.54
    fivepoints golden  sky     1887   49.2        0.89  0.42  0.25  0.23       0.58  0.50  0.43
    fivepoints golden  lit     3157    5.5        0.33  0.14  0.08  0.13       0.54  0.51  0.53
    fivepoints golden  lamp      99   10.4        0.66  0.19  0.00  0.05       0.53  0.49  0.45
    fivepoints dusk    sky     1570   22.7        0.96  0.39  0.24  0.24       0.37  0.41  0.28
    fivepoints dusk    lit     3305    6.5        0.43  0.13  0.06  0.13       0.55  0.52  0.53
    fivepoints dusk    lamp     105    6.4        0.50  0.21  0.07  0.19       0.33  0.40  0.30
    fivepoints night   sky      207    7.3        0.95  0.31  0.17  0.30       0.49  0.45  0.41
    fivepoints night   lit     2613    6.7        0.24  0.07  0.02  0.07       0.54  0.51  0.53
    fivepoints night   lamp     523    4.2        0.55  0.18  0.10  0.17       0.49  0.49  0.48

    the reviewer's boxes, same edges         hard: off  msaa  fxaa  disp    f: msaa  fxaa  disp     their edgewidth2, msaa -> disp
    corridor   noon    roof     112               0.92  0.18  0.10  0.16       0.62  0.50  0.54     0.704 -> 0.513
    fivepoints noon    poles    402               0.90  0.52  0.20  0.25       0.51  0.49  0.40     0.802 -> 0.746
    fivepoints golden  poles    358               0.98  0.45  0.25  0.20       0.75  0.55  0.54     0.732 -> 0.566
    fivepoints dusk    poles    400               1.00  0.46  0.27  0.27       0.51  0.50  0.38     0.851 -> 0.616

(Leaves at fivepoints are under 100 edges at every hour, and no row is shown under 50.) What the table says:

- **'msaa' is not 'off'.** Off reads 0.83-1.00 hard against the sky; msaa 0.24-0.42. The resolve gave most edges a
  partial pixel. What it did not do is put it on the ramp, and the hard fraction cannot see that: it asks whether a
  pixel sits outside a 12% deadband, not where. f can, and the display resolve moves it 0.10-0.15 toward the dark
  side at every sky row, every hour, both framings.
- **FXAA over the MSAA is a blur and not a resolve.** It takes the hard fraction to 0.00-0.25 and f to 0.41-0.52
  because it widens every edge symmetrically, and it charges the texture it crosses: high-pass RMS over mean in the
  facade and lettering boxes falls to x0.62-0.88 of msaa's at every hour (corridor's brick x0.675-0.739, its TINSMITH
  DELI lettering x0.767-0.778; fivepoints' MARROW & VINE x0.79-0.80), where the display resolve reads x0.93-1.03. On
  the page its f is pulled toward the middle at every coverage rather than onto the ramp.
- **The fix moves GEOMETRY edges and leaves texture edges alone, by construction.** MSAA shades once per pixel per
  primitive, so a texture edge inside one surface has four agreeing samples and nothing to correct. The sky's
  edges move by 0.10-0.15 of f and the two-lit-surfaces class by 0.01: most of what aa-edges finds between two lit
  surfaces is painted (window frames, lettering, mortar), not geometry. And at night the "lamp" class in the district
  is lit signage and windows at x4-6, not the page's 20000:1 globe, so it barely moves.
- **The district's absolute f is not the page's.** Both arms sit under the page's prediction for their contrast (at
  fivepoints dusk the shipped sky edges read 0.37, which no resolve of two plateaus produces): the composite's
  depth-read terms act on edge pixels too, and the page has them off. So the arms' DIFFERENCE is the resolve's and
  the absolute is not. Not diagnosed; recorded below.

**8 samples: unmeasurable on this box, and three would not have said so.** SwiftShader's MAX_SAMPLES is 4 and
three clamps a target's request to it silently (vendor three: `Math.min(maxSamples, e.samples)`), while
`aaState().samples` reads the REQUEST back off the target - so an 8-sample arm here would print 8 and render 4.
Modelled instead (aa-edges' own scan over a synthetic edge through the same chain): 8 linear samples take an edge
against 0.39 from hardFrac 0.50 to 0.38 - the sampling floor halves - and leave the shoulder where it was (1.5
exposed: 0.75 to 0.63). More samples refine the coverage; they do not change where the display puts it.

**Karis's resolve, refused with its price.** The usual workaround writes c/(1+c) into the multisampled target and
inverts it after the blit. Its curve is not the display's: a quarter-sky pixel on the pole moves from 0.494 to 0.414
of the step at the noon sky (the display resolve: 0.257) and from 0.286 to 0.276 at the dusk sky (0.250); it helps a
lamp (0.993 to 0.712) and barely touches the edges the reviewer measured. And it puts every reader of the HDR target
- the bright pass, the AO, #114's alpha tags, every probe that reads `post.hdr` - on compressed values, and every
blended draw on a blend in the wrong space: an additive glow over a bright surface sums past the compression's
ceiling and decodes to infinity.

**The fix: resolve where the display sees it, beside the HDR rather than in it** (`src/msresolve.js`). A second
attachment on the 4-sample target carries, per sample, H(the surface's exposed luma), its linear luma, and how much
of that surface the blended draws over it left (1 if none), and the same blit resolves it. H IS the composite's own
display chain, encode(aces(x)), up to the knee x0 where x T'(x) is largest (0.168862 exposed, under the rolloff's
0.5), and its logarithmic continuation above: the same value and slope at the join, and a decode error that is the
same small fraction of x at every brightness half float holds. A pixel whose samples agree decodes to its own luma
within half rounding and is left alone (the snap, 0.734%, is the worst half-float round trip over the whole range,
derived and not picked); one whose samples disagree loses the difference between its linear luma and the luma whose
displayed value is the mean of its samples' displayed values. Every material in the scene gets one define through
two chunks three inlines into every non-raw fragment shader; a census that cannot vouch for a material (a
RawShaderMaterial, a custom or subtractive blend, a shader that never reaches the write) turns the whole thing off;
and with it off every shader, the target and the composite are the text they were: the default frame's SHA-256 is
byte-identical at d930efa and with the fix, and the corridor's noon off and msaa frames are byte-identical across
two capture sessions at two commits of it. Every pair in the blind set only DARKENS: 25,589-58,179 pixels a frame,
none brighter.

**Three defects the page found in the fix, and two rows that came back MISSED and were right.**

- *A ratio is read per texel.* Through a LINEAR filter the composite's fetch picks up 1e-5 of the neighbouring
  texel: invisible in a colour, but beside a lamp at 40 a uniform backdrop texel at 0.002 takes 5% on its mean luma
  and nothing on its mean H, and 32 backdrop pixels above the lamp disc went a level darker. NEAREST.
- *A GLSL ES 1.00 RawShaderMaterial is not drawn at all into a two-attachment target* - WebGL 2 refuses the draw,
  and the page's raw quad vanished from the frame. So a refusal takes the second attachment off the target, not
  just the correction, and the refused frame is the linear one byte for byte.
- *A blended draw has to ATTENUATE the second output, not leave it alone.* The first version wrote each blend's
  identity, so the second output kept the whole surface under a shop window, a road marking or a contact shadow,
  and the correction took that surface's whole difference off a pixel the overlay had mostly replaced. The page
  computed its blend strips and never asserted them; worked through the module, the identity version read 13 and
  61 display levels off the ramp under its normal (0.3) and multiply (0.5) strips where the linear resolve reads 8
  and 23 - worse than doing nothing - and up to 125 under grazing glass. Now a blended draw writes zero colour and
  the alpha that makes its own blend multiply the second output by what it leaves of the surface (1 - alpha for a
  normal blend, the colour's luma for three's premultiplied multiply, 1 for an additive one); the composite decodes
  the surface as (R/B, G/B) and takes the B-weighted share. Under the three strips the GPU lands on the module's
  prediction to 0.08 of the tolerance and nearer the ramp than the linear resolve under each: rms 0.192 -> 0.030
  (additive), 0.133 -> 0.091 (normal), 0.148 -> 0.072 (multiply). A pixel under an overlay is judged by its own snap,
  a first-order BOUND on three stacked attenuating blends' extra half roundings (6.92%; a sampled sweep reads 3.08% at
  worst, and the opaque 0.73% alone would scale such pixels by their rounding). **And the corridor's noon frame
  cannot tell the two versions apart: its display arm is byte-identical under both,** so no corrected pixel in it
  sits under an attenuating overlay (traffic is off in every capture here, so no moving car's contact shadow is in
  frame). The defect was real on the page and absent from the frame a reviewer sees; the version that ships is the
  one that is right where it would show.
- `ms-multiply-zero` (a multiply writing 0 where its "identity" was 1) came back MISSED because it is the same frame:
  three's premultiplied multiply is DST_COLOR, ONE_MINUS_SRC_ALPHA, and zero is an identity of it too. A mechanism
  is a claim about the call graph, and the blend function was one `grep` of the vendored build away.
- `ms-refusal-target` (a refused census keeping the second attachment) came back MISSED because the page only ever
  refused a material from a standing start, with no attachment to drop. The raw quad now arrives while the resolve
  is applied with two attachments, and the row is caught.

**What it costs a viewer.** A sub-pixel dark line on a bright ground gets its display-space weight: 410-1,011 pixels
a frame (1.1-3.1% of the pixels the fix moves) land more than 3 levels darker than every pixel around them was in
the shipped frame, nearly all at street level (rows 300-600: sign trim, awning edges, fascia lines). That is the box
filter being right, and at four samples it is also more visibly aliased: the corridor's CASSAVA sign trim reads as
a dotted line. #144 round 2's reviewer's isolated LIGHT pixels on leaf edges at corridor night are not the resolve's
- a pixel brighter than both its sides is no average of them - and the fix only dims them: (1213, 98) reads
49,34,11 in g150 and 45,31,10 in g150b, against neighbours of 5-10 in both.

**The price.** No draw call, no pass and no triangle: the audits read the same draw calls and triangles for both arms
at every hour of both framings (176/188/204/192 and 197/209/229/215 draws; the +11 passes at dusk and night are
#123's glare, in both arms), and FXAA is one more pass. Memory: the second attachment is RGBA half float (three
channels are needed and RGB16F is not colour-renderable in WebGL 2), 1600 x 900 x 4 samples x 8 B = 46.1 MB of
multisampled renderbuffer and 11.5 MB resolved, only while the resolve is on. Time, on SwiftShader, as a RELATIVE cost
between arms on one box and never a frame rate: the four arms alternated in one page load at fivepoints noon, four
rounds of three fence-timed `post.render()` each (`g150/probe/price.mjs`, a one-pixel readback as the fence):

    over msaa, per round     display x1.09 x0.73 x1.06 x1.14 (median x1.09)     off x0.86     fxaa x1.23, from x0.64 to x1.49

The display resolve is about +9% of a frame here (the x0.73 round is the msaa arm caught in a load spike), from the
second attachment's writes and blit and the composite's one extra fetch. A real GPU's figure is not measured.

**Gates.** `aa-resolve` (18 checks, the page, 5-14 s) and `aa-resolve --selftest` (36 checks, 2 s: the knee, both
snaps and the overlay bound against a sampled sweep, the chunk patch on a copy of the table and on the live one,
msRatioJS, and the verdict against 16 known-bads), `aa-district --selftest` (6), and `boot-check`'s arm over the
live district (on: applied, two attachments, nothing refused, every material carrying the define, the
composite's; off: none of it). On both gate lists. At the final commit (d0f4cd8, merged with #144 round 2): the
offline list 73 of 73 green in 457 s, `mutation-sweep --selftest` PASS (19), and `boot-check` on port 8343 PASS, 134
checks in 1,139 s, the arm over 42 materials, none refused. (A boot-check at 2f1b262 on a box at load 25 failed one
check, "frames keep coming 20 -> 20": it waits 6 s for a frame, and a frame took ~20 s there.)

**The mutation rows**, each alone on a committed tree (2f1b262, a54ec1f and 7020d9e differ only in tools and
prose; src/ is the same), and the check that failed in each catcher:

    ms-brighten              the correction's sign turned       aa-resolve: lands where H and H^-1 put it (47.6 tol)
    ms-snap-off              no snap                            aa-resolve: 4,378 plateau pixels moved; selftest
    ms-blend-identity        blended draws write the surface    aa-resolve: 15,842 plateau pixels moved
    ms-overlay-identity      a normal overlay writes identity   aa-resolve: the strips off the prediction; selftest
    ms-multiply-identity     a multiply writes identity         aa-resolve: the strips; selftest
    ms-attenuation-undivided the decode keeps a in it           aa-resolve: 14,521 plateau pixels moved; selftest
    ms-linear-filter         the ratio read through LINEAR      aa-resolve: 27 plateau pixels moved
    ms-refusal-target        a refusal keeps two attachments    aa-resolve: the refusal from an applied state
    ms-sync-leak             off leaves the define on           aa-resolve: nothing left behind (19 defined)
    ms-exposure-stale        H written at exposure 1            aa-resolve: lands where H and H^-1 put it (47.0)
    ms-composite-off         the composite never reads it       aa-resolve: lands where H and H^-1 put it (47.1)
    ms-chunk-seam            the write on dithering_fragment    aa-resolve: 126,288 plateau pixels; selftest (named)
    ms-census-raw            a raw material vouched for         INERT, measured (below)
    ms-host-switch           the host's switch reaches nothing  boot-check (--browser; its control at HEAD green)

Five rows also read "caught by glare-shape", with a non-zero exit and no FAIL line. That is #123's page.goto timing
out at its 30 s default at load 20-25: the same gate on the UNMUTATED capture tree failed the same way at 20:41
("Timeout 30000ms exceeded"), and nothing it compiles carries #150's define. It is the box, not those rows - and
ms-chunk-seam's first run had mission-test's wall-clock ratio (x2.13 against x2) for the same reason.

ms-chunk-seam's first run was also caught by `aa-resolve --selftest` only by THROWING: a copy of the chunk table came
out half patched and the second patch call threw inside a check's condition, before any FAIL line. The selftest
names the seam now ("it THREW: ... half patched") and reads the live table the module patched at import; re-run
alone at 7020d9e the row is two FAIL lines and no throw.

ms-census-raw is INERT and the census's own order says why: a RawShaderMaterial IS a ShaderMaterial, the page's raw
quad reaches neither colorspace_fragment nor msLumaWrite, and the next rule refuses it with its own reason, so every
consequence the page asserts holds either way. The rule decides only a raw shader that reaches the write itself,
which nothing draws and which could not compile with the define on; the row carries that measurement.

**The captures.** g150 (res0) and g150b (res1), corridor and fivepoints, noon / golden / dusk / night, hero-shots at
2f1b262 with clouds frozen, traffic and peds 0 and HERO_ALTERNATE; both arms of each hour off one page load, the
hours off four (two runs stopped at their two-hour background budget, so docs/g150-audits.json carries the complete
runs' audit records and the stopped runs' per-frame lines). proveArmsDiffer passed in all four, on aa
["msaa",4,false,"linear",1] against ["msaa",4,false,"display",2]. Draw calls and triangles are identical between the
arms at every hour. g150's fivepoints dusk came out byte-identical off two page loads, and g150's corridor dusk and
night and fivepoints night are byte-identical to #144 round 2's g144c, another session on another branch.
`blind-compare` refused all eight pairs at 1.01-2.64% in the best band - its 8% line is a facade threshold and this
change lives on geometry edges, 0.60-1.90% of a frame's pixels by more than 4/255 - so the set was built with
`--force`, as #123's, #136's and #140's were. The key (docs/shots/blind-key-g150-g150b.json) is not committed and
was not read.

**Not measured.** 8 samples (above). A real GPU's cost. A pixel under more than three stacked attenuating overlays.
An edge that is alpha rather than geometry: a transparent texture's own cut-out is not in the samples' coverage, so
the fix does not touch it (#145's leaves are alpha-to-coverage, and are). Frames with traffic on, where contact
shadows under moving cars would put corrected pixels under a multiply. Why the district's edge pixels sit 0.1-0.2 of
the step under the page's prediction in both arms (a depth-read term at an edge pixel reads one sample's depth;
not isolated). #147's other bullets.

### #151 OPEN — a lit window at night is a flat glowing panel with nothing behind it

From #123's blind reviewer (2026-11-29), in both arms of fivepoints night: the upper window in box 1285..1340 x
130..220 reads the reviewer's local-detail index at 0.006-0.0066, against 0.144-0.148 for the brick beside it and
0.093-0.096 for the pavement: a smooth gradient with nothing inside it. A lit window in a photograph shows what is
behind it (a ceiling, a blind, a frame, a lamp). Not diagnosed, and nothing here is measured beyond that box.
