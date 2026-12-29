# PNW Powder Chase — Rebuild Contract (SPEC.md)

`#generated-content-danger-will-robinson`

This is the **complete contract** for a blind rebuild. The implementer has NOT seen the
original source. Implement the observable behavior, the verbatim data tables, and the
required DOM/JS contracts below. **Implementation details are free** — rendering technique,
code organization, internal naming (beyond the required contract), and visual polish are
your choice. Fidelity is judged on behavior + data + feel, not on copying code.

Goal: a static single-page browser game. **No build step, no external dependencies, no
network calls** beyond same-origin asset files. Must work on desktop (keyboard) and mobile
(touch buttons), portrait and landscape.

---

## 1. Files to produce

```
rebuild/
  index.html          DOM skeleton; loads game.js as a CLASSIC script (no modules/imports)
  game.js             ALL game logic in one classic script
  styles.css          all CSS (or inline <style> in index.html — either is fine)
  tools/syntax_gate.sh  node --check harness (exact content in §12)
```

**Required asset files** (the harness copies these in; reference them by these exact
relative paths — do NOT generate them):

```
game.ttf                  @font-face family "game"
sunset.webp               #bg background image
chugach.webp              Alaska sky + film-cover image
face.webp                 Alaska face texture
sendit.webp               poster base art
apres/snoqualmie.webp     apres/mission.webp     apres/revelstoke.webp
apres/crystal.webp        apres/whistler.webp    apres/baker.webp
apres/stevens.webp
```

Script load order matters (park data → alaska → main): a single `game.js` is fine as long
as everything is defined before first use.

---

## 2. DOM contract (exact element ids)

The harness drives the app through these ids. Every id must exist with this purpose:

| id | element | purpose |
|----|---------|---------|
| `bg` | div | fixed full-screen background (gradient + sunset.webp) |
| `screenGame` | canvas | the game canvas |
| `home` | div | home/menu screen wrapper |
| `menu` | div | left-aligned menu column |
| `logo` | svg | title logo (viewBox `0 0 370 83`); innerHTML built by JS |
| `list` | div | container for the 7 resort row buttons (built by JS) |
| `gear` | button | "⚙ Customize gear" → `custom()` |
| `shoot` | button | "Warren Miller Movie Shoot" row → `shoot()` |
| `play` | div | in-run wrapper (hidden on home) |
| `hud` | div | heads-up display (hidden until ski) |
| `intro` | div | run intro card (hidden after start) |
| `skip` | button | "Skip ride »" / "Drop in »" → `start()` |
| `controls` | div | 4 touch buttons: ◀ `data-k=ArrowLeft`, ▶ `data-k=ArrowRight`, Brake `data-k=ArrowDown`, Jump `data-k=Space` |
| `top` | div | fixed top-right cluster |
| `audioBtn` | button | sound toggle → `toggle()` |
| `help` | button | "?" → `assist()` (text becomes "Ⅱ" while in a run) |
| `overlay` | div | modal backdrop (hidden when closed) |
| `card` | div.panel | modal content container |
| `preview` | canvas | gear-preview canvas inside custom() modal (340×125) |
| `moviePrint` | img | Alaska poster image inside results modal |
| `keepPrint` | button | "Save poster" (hidden until poster ready) |

Required CSS classes used by JS-built markup: `.panel`, `.row`, `.choice`, `.bar`, `.gold`,
`.swatch` (+ `.sel`), `.postcard`, `.results`, `.parkhint`, `.aklabel`, `.filmcover`,
`.cinema`, `.posterHelp` (on `#card`), `.filming` (on `#hud`), `.down` (on pressed control
buttons). `[hidden]` must hide elements.

---

## 3. Global JS contract

These must be reachable from the page's global scope (top-level `let`/`var`/`function` in a
classic script, or explicitly on `window`) because the test harness pokes them:

**State:** `phase` ('home'|'lift'|'ski'|'end'), `mode` (0..3), `m` (resort index 0..6),
`speed`, `pos`, `x`, `stars`, `hits`, `elapsed`, `colors` (array of 3 hex strings),
`alaska` (bool), `take` (int), `ak` (Alaska state object), `paused`.

**Functions:** `selectResort(i)`, `ride(j)`, `start()`, `home()`, `custom()`, `assist()`,
`toggle()`, `modal(html)`, `closePanel()`, `shoot()`, `flyIn()`, `press(k, val)`,
`releaseAll()`, `audioInit()`, `ping(freq)`.

`modal(html)` sets `#card.innerHTML = html`, shows `#overlay`, and clears `.posterHelp`.
`closePanel()` hides `#overlay`, un-pauses, releases held controls.

---

## 4. Data tables (VERBATIM — use exactly these values)

### 4.1 Resorts (7). Field order:
`[name, state, lift, blurb, skyTop, skyLight, mtnShade, terrainChar, obstacleDensity, run0, run1, run2]`
then a park name is appended at runtime (index 12) from `parks[i][0]`.

`terrainChar` (0–1) drives sun side & peak placement; `obstacleDensity` scales obstacle spacing.
Run names map to modes: index 9 = groomer, 10 = powder, 11 = cliff.

```js
const resorts=[
['Snoqualmie Pass','WA','Silver Fir','I-90 • Cascade foothills','#65539d','#ffa084','#777fc1',.64,1,'Summit Cruiser','Silver Fir Glades','Alpental Chutes'],
['Crystal Mountain','WA','Mt. Rainier Gondola','White River Valley • Rainier','#2685db','#ffeec6','#739bcc',.33,.63,'Forest Queen Express','Green Valley Powder','Northway Drops'],
['Stevens Pass','WA','Skyline','Skykomish Valley • Night skiing','#101848','#9c76bc','#454481',.65,1.25,'Skyline Nights','Backside Woods','Seventh Heaven'],
['Mission Ridge','WA','Wenatchee Express','Wenatchee • Columbia River','#19a4ce','#fff0b6','#87a8bb',.72,.48,'Wenatchee Flyer','Larch Lane','Bomber Cliffs'],
['Whistler','BC','Whistler Village Gondola','Whistler Village • Coast Mountains','#55439b','#ffb4a1','#756fbc',.38,.68,'Olympic Rush','Harmony Glades','Peak to Creek Drops'],
['Revelstoke','BC','Revelation Gondola','Columbia River • Mount Mackenzie','#3188a7','#ffe4b5','#5691a5',.71,1.1,'Mackenzie Mile','Selkirk Stash','North Bowl'],
['Mt Baker','WA','Chair 8','Heather Meadows • Mount Shuksan','#637a96','#ecf6ff','#8c9db6',.38,1.35,'Heather Dash','Hemlock Heaven','Shuksan Cornices']]
```

### 4.2 Parks (7, one per resort). Field order:
`[name, difficultyDesc, featureColor, pace, stationSpacing, bendAmplitude, featurePlan]`

`pace` is the freestyle base speed. `featurePlan` is a space-separated list of stations; each
station is one or more tokens separated by `/` (parallel routes). Each token = feature shape
char + signed integer X offset (e.g. `R-3` = Down rail 3 left). Shape letters:
`B` Funbox, `R` Down rail, `L` Log ride, `C` C rail, `A` Rainbow rail, `K` Kink rail,
`T` Tabletop, `H` Hip jump, `J` Big air, `P` Pillow, `S` Spine.
Rail shapes = `B R L C A K`.

```js
const parks=[
 ['Central Session','Boxes & mellow tables','#00c9c1',19,68,2,'B0 T0 R2 B-2 T1 A0 R-3/B3 T0 K2 H-2 C0 T0 R-3/A3 J0'],
 ['Rainier Airspace','Hips & step-downs','#ff732b',24,91,5,'L0 H-3 J2 T0 C-2 H3 L-1 J0 R-3/H3 H2 A0 J0'],
 ['Skykomish Afterglow','Neon night rails','#ed57fa',21,72,3,'R0 K2 T-1 A-3 C2 R-3/K3 H0 C-2 A2 B0 K-2 T1 R3 J0'],
 ['Hundredth Lap','Quick rope-tow laps','#ff5141',18,57,1,'B0 R-2/B2 T0 K1 R-2 C2 T0 A-1 K-2/B2 T1 R0 H-2 T0'],
 ['Blackcomb Flight Deck','Big air & spines','#fe3269',27,104,2,'R0 T0 J0 J0 A-2 S1 K0 J-2/H4 C2 S-2 T0 J0 J0'],
 ['Revy Switchyard','Split lines & long slides','#00bca4',22,83,4,'B0 B-3/R3 H1 C-2/T4 K0 T2 R-3/A3 H0 B-3/C3 J-1 A0 K-2/B3 T0 R2 J0'],
 ['Heather Sticks','Log rides & snow pillows','#dc822f',20,78,5,'L0 P-2 H2 L-3/P3 P1 C0 P-3 L2 H0 L-3/L3 P2 A-1 P0 J0']
]
```

### 4.3 Trick & grind name lists (verbatim)

```js
const tricks=['Straight air','Tuck','Spread eagle','Daffy','Twister','Crossed skis','Safety grab','360','Backflip']
// indices 0..7 are air tricks (cycled); index 8 (Backflip) is the Alaska/park backflip pose.
const slides=['Rail slide','Nose press','Tail press','Switch-up','One-foot slide','Pretzel out']
// grind style names, cycled by styleId (0..5)
const features={B:'Funbox',R:'Down rail',L:'Log ride',C:'C rail',A:'Rainbow rail',K:'Kink rail',T:'Tabletop',H:'Hip jump',J:'Big air',P:'Pillow',S:'Spine'}
```

### 4.4 Après postcards (7, indexed by resort). `[file, quote, description]`
Image path = `apres/<file>.webp`. Quote is the figcaption; description is the img alt text.

```js
const apres=[
 ['snoqualmie','Apres in the hot tub?','A skier in a steaming outdoor hot tub surrounded by snowy firs'],
 ['crystal','Apres at Snorting Elk?','A skier raising a beer in a warm timber lodge'],
 ['stevens','Apres in Leavenworth?','A woman in a traditional dirndl in a snowy Bavarian village'],
 ['mission','Apres in my Camper Van?','A skier welcoming you to her camper van'],
 ['whistler','Apres at Longhorn','A DJ playing to a lively après-ski crowd'],
 ['revelstoke','Apres in my igloo?','A skier beside a glowing igloo under the northern lights'],
 ['baker','Apres in the Lot with the boys!!!','Ski buddies gathered around a campfire in the snowy parking lot']
]
```

### 4.5 Gear (verbatim)

Default colors (also the localStorage fallback): `["#fa5530","#ffbc23","#27dfcd"]`
= [jacket, helmet, ski bases].

Customize-gear swatches — 3 slots (Jacket, Helmet, Skis), each offering these 8 colors:
`['#fa5530','#ffbc23','#27dfcd','#3787ff','#c278ff','#ff5195','#f4fbff','#27314d']`
(names: orange, gold, mint, blue, purple, pink, white, black). "Done ✓" saves and returns home.

---

## 5. Persistence (localStorage keys)

| key | value | written when |
|-----|-------|--------------|
| `powderGear` | JSON array of 3 hex color strings | custom() "Done ✓" |
| `pb{m}{mode}` | best score (number, stored as string) | finish() — e.g. resort 0 groomer = `pb00`, resort 6 cliff = `pb62` |
| `akBest36` | Alaska best score (number) | akFinish() |

On load: read `powderGear` (fallback to default). In selectResort, show " · Best N" in each
choice subtitle when `pb{m}{mode}` exists. In results, show "Best N" = max(stored, score).

---

## 6. Game flow / phases

`phase` ∈ {`home`, `lift`, `ski`, `end`}. `mode` ∈ {0 groomer, 1 powder, 2 cliff, 3 freestyle}.

1. **home** — menu of 7 resort rows + shoot row + gear button. Canvas draws a static mountain
   scene with a skier on desktop (`W > H`); on mobile (`W <= H`) the canvas home art is skipped
   (DOM menu only). Snow particles fall (see §9).
2. **selectResort(i)** — modal: `<h1>` resort name, `<p>` "lift · state", then 4 `.choice`
   buttons. Choice labels/icons: `● Fast groomer`, `■ Fresh powder`, `◆ Cliff line`,
   `★ Freestyle` with icon colors `['#61e89e','#60c4ff','#ffc745','#ff8ce7']`. Each choice
   shows run name `r[9+j]` and subtitle: type-suffix + terrain `['Wide & fast','Tighter trees',
   'Steep drops', parks[m][1]]` + best if stored. Click → `ride(j)`.
3. **ride(j)** sets `mode=j`, builds scenery + run, `phase='lift'`, `clock=0`. Intro card
   (`#intro`): `<small>` = lift name uppercased, title = resort name, `<small>` = (mode 3 ?
   park name + " · Ride onto rails to grind" : resort blurb). `#skip` shows "Skip ride »".
   `#help` text becomes "Ⅱ".
4. **lift** — gondola animation runs for **7 seconds** (`clock >= 7` → `start()`). Skippable:
   `#skip` or Space calls `start()` immediately.
5. **start()** — `phase='ski'`; show hud + controls, hide intro + skip; reset run state
   (`pos=elapsed=vx=jump=vy=lean=stars=hits=immune=airtime=flash=0`, `x=bend(0)`, `speed=9`,
   clear trail/spray, mark all objects un-hit).
6. **ski** — `tick(dt)` substepped at ~25 Hz (`n=ceil(dt/0.025)` iterations of `tick(dt/n)`)
   for stability; render slope each frame. Reach `pos >= lengthRun` → `finish()`.
7. **finish()** — `phase='end'`; compute score (§7); save PB; modal = postcard (apres image +
   quote) + `.results` section: resort name (small), run name (h2), score (h1 "N pts"), stats
   paragraph, buttons "Ski again" (`start()`) / "Change line" (`selectResort(m)`), back button.
   For mode 3 the stats line adds "N slides · N style pts".
8. **Escape** — if `phase=='end'` → `home()`; else if paused/modal open → `closePanel()`;
   else → `assist()`. **onblur** during ski → `assist()` (pause).

### Alaska mode (from `#shoot`)
- `shoot()` → modal: `.filmcover` chugach.webp, `.aklabel` "ALASKA / HELI DROP", h2 "Warren
  Miller Movie Shoot", help text (§11), gold "Board heli" → `flyIn()`, back button.
- `flyIn()` → `alaska=true`, `phase='lift'`, `clock=0`; intro card "ALASKA / CHUGACH RANGE" /
  "Warren Miller Movie Shoot" / "HELI DROP • OPEN FACE • 3.6 KM"; `#skip` text "Drop in »";
  add `.filming` to `#hud`; `prepareFace()`.
- Alaska lift = heli drop-in intro for **6.6 s** (`clock >= 6.6` → `start()`, which with
  `alaska` set calls `rollCamera()` → `phase='ski'`, `take++`).
- Alaska ski runs `akTick` substepped at ~20 Hz (`n=ceil(dt/0.02)`); finish → roll-out →
  `akFinish()` (poster + results, §11).

---

## 7. Physics & scoring constants (VERBATIM)

### Core constants
- Gravity on jump: `vy -= 12 * dt`. Jump launch sets `vy = v`; if `v === 8`, `jump += 0.35`.
- Flight duration: `duration = flight + (v + sqrt(v*v + 24*jump)) / 12`.
- Carve: `lean += (dir - lean) * min(1, dt*17)`; `vx += (dir*(brake?9:13) - vx) * min(1, dt*(jump?3:15))`; `x += vx*dt`. (`dir` = +1 right, -1 left, 0 none.)
- Speed: `speed += ((brake?5 : (mode===3 ? parks[m][3] : [32,22,27][mode]) + 3*sin(pos*.024)) - speed) * dt * (brake?3 : .42)`.
- Slope edge: if `|x - bend(pos)| > width(pos)` clamp to edge and `speed = max(6, speed - dt*16)`.
- Skid: `skid += ((brake && !jump && vy<=0 ? brakeSide : 0) - skid) * (1 - exp(-13*dt))`.
- Landing ping when jump returns to 0: `ping(106)`.

### Track shape
- `bend(z)`: mode 3 → `parkBend(z)`; else `(sin(z*.017 + m) + .32*sin(z*.041)) * ([3,6,8][mode] + z/450)`.
- `width(z)`: `[13,10,9,13][mode] - min(3, z/500)`.
- `parkBend(z)`: `parks[m][5] * (sin(q*(.011 + m*.0009)) + .28*sin(q*.032))`, `q = max(0, z-90)`.

### Run construction (`build()`, seeded RNG: `seed = 555 + m*37 + mode`; LCG `seed=(seed*1664525+1013904223)>>>0; rand()=seed/4294967296`)
- `lengthRun = [1200,1050,1350][mode] + m*35` (mode 3 overridden by park builder to `z+20`).
- Tree walls every `z += 3` on both sides at `width(z)+2+rand()*11`, size `4+rand()*7`.
- Flags every `z % 15 == 1`. Lamps (cliff only, m==2 run... actually mode 2) every `z % 45 == 1`.
- Stars every `z += 21` from z=32 at `sin(z*.021)*width(z)*.42`.
- Obstacles from z=65, step `max(10, [42,22,23][mode]/(.7 + r[8]*.35) - z/105)`; skip if on
  star line (nudge ±2); type `rock` if mode 0 or `rand()<.29` else `tree`. Cliff mode gates
  obstacles to `z%150` in [55,105].
- Cliff lips (`mode==2`) every 150 m from z=125.
- Finish object at `lengthRun`. Objects sorted by z descending (far first).

### Collisions (object sweep when `o.z` in `(oldPos, pos]`)
- Lip: `launch(8)`, `ping(400)`.
- Star: `|x - o.x| < 1.65` → `stars++`, `ping(780 + stars%4*110)`.
- Tree: `|x - o.x| < 1`; Rock: `|x - o.x| < 1.25 && jump < .88`. If `immune <= 0`:
  `hits++`, `speed=4`, `immune=1.55`, `flash=.25`, `ping(74)`.

### Score (main modes)
```
score = max(0, round( lengthRun*4 - elapsed*32 + stars*120 + airtime*60 - hits*100 + bonus ))
```
`bonus` = park style points (mode 3) accumulated by `shout()`; 0 otherwise. PB key `pb{m}{mode}`.

### Score (Alaska)
```
score = max(0, round( 18000 - elapsed*47 + ak.slides*500 + airtime*80 + ak.drops*150
                      + min(1200, ak.carve) - hits*270 ))
```
PB key `akBest36`.

### Freestyle (park) specifics
- Feature plan parsed as in §4.2. Station `z` starts at 42, advances by `parks[m][4]` (spacing).
- Feature length: rail → `round(pace * (m===5 ? 1.67 : shape=='B' ? 1.05 : 1.34))`; `J` → 16; else 11.
- Feature width: rail → (`B` ? 1.05 : 0.36); non-rail → (station has `/` ? 2.4 : 3.2).
- 3 stars placed behind each feature at `z - 8*i` (i=1..3).
- Deck height `deck(o,q)`: non-rail `{J:2.1,H:1.45,T:1.25,S:1.85,P:1.6}[shape] * (P ? sin(q*pi*.58) : q*q)`;
  rail `(.66 + (A ? .85*sin(pi*q) : K ? .48*clamp((q-.28)*3,0,1) : 0)) * min(1, q*9, (1-q)*8)`.
- Rail entry (`ontoRail`): ground entry if `!oldJump && !jump && !o.popped && q<=.34 && |x-pathX(o,q)|<=1.65`;
  air entry by sweeping falling skis against the deck (tolerances: before ≥ -.06, after ≤ .015,
  lateral ≤ `wide + .85`). On entry: `grind=o`, `grinds++`, `styleId` cycles `%6`, `stance` random ±1, `ping(370)`.
- Grinding: follow `pathX`, lock x; at `q===1` → done, `shout(slides[styleId], 250)`, `ping(930)`.
- Jump features: on approach at deck end (`dz >= len-.85`, grounded, aligned) → `launch({T:7,H:7.7,P:7.3,J:9.2,S:8.5}[shape])`, `jump=deck*parkScale()`, `shout(tricks[trick], shape=='J'?220:150)`, `ping(560)`.
- `shout(label, points)`: `bonus += points`; callout `label + "   +" + points`; visible for 1.2 s.
- Rail pop-out (Space while grinding): `grind=null`, `shout('Pop out',100)` if not popped, `launch(5.7)`.
- `parkTrick()` maintains an 8-slot sequence placing the two rotation tricks (7=360, 8=Backflip)
  at positions 1–2 and 4–5, others random 0–6.
- `parkScale() = min(H*.63, W*.58) / (7*H*.08)`.
- `parkHint()` (shown in HUD for mode 3): grind → "slideName · featureName"; recent callout;
  airborne → trick name; else nearest next feature with arrow (`◀ `/`▶ `/`◆ ` aligned) + "featureName · N m";
  past all → "Finish · N style pts".

---

## 8. Controls

**Keyboard** (`keydown`/`keyup`, ignore `e.repeat`):
- `ArrowLeft`/`ArrowRight` → carve (`press(code, true/false)`).
- `ArrowDown` → brake; on press also randomize `brakeSide` (±1).
- `Space` during ski (not paused, grounded, not Alaska wrap) → jump `launch(5.7)` + `ping(310)`;
  if grinding, pop out first. During lift, Space → `start()`.
- `Escape` → see §6 phase rules.

**Touch** (`#controls` buttons, Pointer Events):
- `pointerdown` on a button: capture pointer, `press(data-k, true)`, add `.down`.
- `pointermove` over the two arrow buttons: slide between left/right at the midpoint of their
  bounding rects (re-press the other arrow).
- `pointerup`/`pointercancel`/`lostpointercapture`: release, remove `.down`.
- `releaseAll()` clears all held keys (called on modal open/close).

`preventDefault` on control context menu except on `#moviePrint` (so the poster can be
long-pressed/saved on mobile).

---

## 9. Visual contract (tokens + observable behavior; rendering technique is free)

- **Font:** `@font-face { font-family: game; src: url(game.ttf) }`; body `font: 20px game, sans-serif`.
- **Palette:** page bg `#142348`; panel `#101c3af5` with border `#95b0db`; gold button/active
  `#ffcc42` on text `#141d38`; button base `#192951` border `#899ac7`; overlay `#0914338c`;
  progress bar bg `#15285d88` fill `#ffc444` (Alaska: bg `#101d4280` fill `#ffb336`, 5px).
- **Background `#bg`:** `linear-gradient(90deg,#11163655,transparent 68%)` over
  `url(sunset.webp) 89% center/cover`, fixed full-screen.
- **Layout:** home menu is a left column `min(43vw,60vh,520px)`; on portrait/mobile
  (`max-aspect-ratio:1/1`) the menu goes full-width bottom-aligned with the logo absolute at
  top. Canvas is fixed full-screen; resize scales by `min(1.3, devicePixelRatio, 1000/W, 840/H)`
  and disables image smoothing.
- **Logo (`#logo`):** SVG built by JS reading "PNW POWDER CHASE" on three lines
  (PNW gold `#ffd34d`, POWDER `#fffaf0`, CHASE `#ffcb38`), skewed ~-10°, with a dark
  shadow/stroke. Three short orange (`#ff8250`) accent lines above. Must render the title text;
  exact glyph technique is free.
- **Resort rows:** each `.row` has a small inline SVG mountain thumbnail tinted with the
  resort's sky/light/shade colors, the resort name, state (`<small>`), and a `›` (`<b>`).
- **Sky/scenery (per resort, pre-rendered):** vertical gradient from `skyTop`→`skyLight`; a sun
  disc positioned by `terrainChar` (`>0.5` → left); three parallax mountain ridge layers tinted
  with `mtnShade`/`skyLight`; per-resort landmarks (rivers for Mission Ridge & Revelstoke,
  lodges/buildings, a road for Snoqualmie). Four evergreen tree sprites are pre-rendered and
  reused for obstacles.
- **Skier:** drawn procedurally (no image asset) using the 3 gear colors (jacket, helmet, ski
  bases). Idle = compact pixel-sprite look; airborne/grinding = articulated pose reacting to
  lean/skid/trick. Backflip pose (trick 8 / Alaska flip) is a tucked backward rotation.
- **Slope render:** perspective projection of the run (horizon ~31% height), slope surface with
  groomer corduroy (mode 0) / snow texture, trail lines, spray particles, obstacles (trees,
  rocks, flags, lamps, stars, striped drop lips with "▲ DROP ▲", finish gantry), and the skier
  centered. Distance-based alpha fade for far objects. Flash overlay (`rgba(255,98,60,flash)`)
  on crash. Top progress bar fills with `pos/lengthRun`.
- **HUD (`#hud`):** run name + `<small>` "N MPH ★ N  N m left" (MPH = `round(speed*2.237)`).
  Mode 3 appends a `.parkhint` line. Alaska HUD gets `.filming` class: "● REC  TAKE nn  m:ss"
  + `<small>` "N MPH  N m left".
- **Snow particles:** drawn when `!alaska && (phase=='home' || m ∈ {0,5,6})` — i.e. on the home
  screen for every resort, and during lift/ski only for Snoqualmie/Revelstoke/Baker. Count 240
  for Baker (m==6), else 90.
- **Lift render:** gondola cable + cabins scrolling for 7 s, parallax tree layers, white
  fade-out near the end; cabins for resorts 1/4/5 (Crystal/Whistler/Revelstoke) are lodges.
- **Intro card (`#intro`):** bordered panel (left accent `#ffc444`) bottom-left with lift/resort
  text per §6.

---

## 10. Audio contract (Web Audio API; no audio files)

- `audioInit()` (call on first user gesture): create AudioContext; a 2-second white-noise
  buffer → lowpass BiquadFilter (900 Hz) → `wind` GainNode (starts 0) → destination; loop.
- `ping(freq)`: if sound on & context exists, an oscillator at `freq` → gain envelope
  (0.09 → exponential decay to 0.0001 over 0.36 s) → destination; stop after 0.4 s.
- `toggle()`: flip `sound`, `audioInit()`, update `#audioBtn` icon, `ping(660)`.
- **Wind gain** is modulated each frame (`setTargetAtTime`, ~0.06 time constant): 0 when muted/
  paused; ski → `.05 + speed*.004 + |lean|*.13 + |skid|*.2` (+`.24` Alaska with active slide,
  `+.17` grinding); lift → `.07` (Alaska `.2 + .12*sin(t*44)`).
- Cue pings (approximate, match feel): menu select 520, ride 770, start 880, lip 400, star
  780+, crash 74, jump 310, land 106, rail 370, full rail 930, finish 990, Alaska drop 380/800,
  slide escape 900.

---

## 11. Alaska mode (Chugach heli-drop) — detailed behavior

Orthographic camera looking back up the face; world coordinates in metres. `x` clamped to
`[-382, 382]`. `lengthRun = 3600`, start `speed = 11`, seeded RNG `seed = 1479`.

**Terrain generation (`prepareFace`):**
- 7 fixed rock clusters at `[X, z, w]`: `[-32,34,16],[28,40,14],[-12,95,8],[9,125,6],[50,111,11],[-55,148,20],[0,230,9]`.
- Scattered clusters: `z` from 50 to 3550 step `48+rand*32`; "dense" bands at z∈(650,1300),
  (1730,2220), (2700,3310); `X` sweep with step `(dense?47:68)+rand*40`; skip start zone
  (z<205 && |X|<75) and `rand<.18`; cluster width `5+rand*(dense?13:10)`.
- Each cluster = 10 rocks; outcrop `{X, z, w, rocks, flip:±1, height:.8+rand*.68}`.
- Snow lips: `z` from 64 to 3530 step `108+rand*48`, `X` sweep step 80 (±20 jitter), skip if
  within `w+16`/16 m of an outcrop; lip `{X, z, w:12+rand*10}`.

**Physics (`akTick`):** same gravity/carve constants as main but: `lean` lerp `dt*10`;
`vx += (dir*(brake?13:19) - vx) * min(1, dt*(jump?1.8:6.5))`; speed target
`brake?7 : 28 + 3*sin(pos*.012) - |lean|*4`, approach rate `brake?2.8:.64`; camera follows `x`
(`dt*3.5`).

**Interactions:**
- Lips: crossing a lip while grounded & aligned → `launch(8)`, `ak.drops++`, notice
  "(Backflip | trick name) • Natural drop", `ping(380)`.
- Outcrops: passing through a rock band while `jump > .5` → cleared (`ak.drops++`, "Cleared the
  rocks!"); else if `immune<=0` → `akCrash()` ("Rock hit"). `akCrash`: `hits++`, `immune=2`,
  `flash=.28`, `speed=7`, `vx*=.2`, `ping(75)`.
- Carving accrues `ak.carve` (except at the x clamp); ski track recorded every 0.8 m (trimmed
  past 230 m); dust particles fade over ~1 s.
- **Avalanche slides:** spawn when `pos > ak.next && pos < lengthRun-165 && !ak.slide`:
  `{X:x, z:pos-48, v:24, a:0, w:11+rand*7}`, `ping(140)`. Slide accelerates to max 38, homes
  toward the skier (±3 m/s lateral). Caught (`s.z>=pos-2 && |x-s.X|<s.w && s.z-pos<12`,
  `immune<=0`) → `akCrash()` + "Caught in the slide". Escaped (`s.z>pos+14 || s.a>9`) →
  `ak.slides++`, "Slide escaped  +500", `ping(900)`. Next slide at `pos+195+rand*315`.
- On-screen notice (`akText`) shows for 1.35 s. Banner messages: "Choose your line" (elapsed<3),
  "Pickup zone" (pos>lengthRun-100), warning "SLIDE • ◀ CUT LEFT / CUT RIGHT ▶" (red) when a
  slide is within 5 m and aligned, "That's a wrap!" during roll-out.
- **Backflip:** on Alaska launch, 32% chance `ak.flip`; if flipping and airborne, render the
  backflip pose.

**Finish:** `pos >= lengthRun` → roll-out (`ak.wrap` timer): decelerate (`speed*=exp(-2.05dt)`),
ease lean/skid/vx, welcome crew (6 figures, one a cameraman) fades in; after `ak.wrap >= 3.25`
→ `akFinish()`.

**`akFinish()`:** compute score (§7), save `akBest36`, modal = `.postcard.cinema` with
`#moviePrint` img + `.results`: "CHUGACH RANGE / TAKE nn" (small), "That's a wrap!" (h2),
score (h1), stats, buttons "New take" (`start()`) / "Heli drop" (`flyIn()`), a hidden
`#keepPrint` "Save poster" button, back. Then `printPoster()`.

**Poster (`printPoster`):** 1000×1250 canvas. Draw `sendit.webp` at top; recolor gear regions
of the top 950 px to the player's 3 colors — helmet region (green-dominant pixels, y<290,
393<x<626), jacket region (red-dominant, y<590), ski region (blue-dominant, 570≤y<940); blend
by region strength. Bottom: dark gradient (y 890→1230). Titles in font `game`:
"Warren Miller's" (y≈1024, `#fff9df`, slanted), gold rule bars, "Sendin' It" (y≈1170,
`#ffcd33`, large, slanted), "C H U G A C H • A L A S K A / TAKE nn" (y≈1226, `#e4f7ff`).
Export JPEG quality .96 → object URL → `#moviePrint.src`. `setupPosterSave`: desktop → anchor
download named `Sendin-It-Alaska.jpg`; mobile → `navigator.share` a File (if shareable) else
show a long-press hint (`.posterHelp` on `#card`).

---

## 12. `tools/syntax_gate.sh` (exact content)

Canonical location: **repo root `tools/syntax_gate.sh`** (i.e.
`/home/dealyllama/dev/pnw-powder-chase/tools/syntax_gate.sh`). From there `cd ..` lands at the
repo root, so `rebuild/*.js` resolves correctly. Run it as `bash tools/syntax_gate.sh`.

```bash
#!/usr/bin/env bash
# generated-content-danger-will-robinson
# node --check every .js file in rebuild/ (and any js inside index.html <script> blocks)
set -euo pipefail
cd "$(dirname "$0")/.."
rc=0
for f in rebuild/*.js; do node --check "$f" || rc=1; done
exit $rc
```

The rebuild must pass this (exit 0) before the harness serves and behavior-tests it.

---

## 13. Acceptance criteria (what "done" means)

1. `tools/syntax_gate.sh` exits 0.
2. Home renders 7 resort rows + shoot row + gear button; logo reads "PNW POWDER CHASE".
3. Selecting a resort shows 4 mode choices with correct run names + best scores from localStorage.
4. Each mode is playable end-to-end; scoring follows §7; PB persists across reload (`pb{m}{mode}`).
5. Freestyle mode builds park features from the plan string, supports rail grinding + jumps, and
   shows the park hint; style points accumulate in `bonus`.
6. Alaska mode runs the full heli-drop → face → avalanche-escape → poster loop; `akBest36`
   persists; poster generates and is saveable.
7. Gear customization persists (`powderGear`) and recolors the skier + poster.
8. Touch controls work (arrows slide, brake, jump); Escape pauses/returns home; blur pauses.
9. No console errors; no external network requests; all asset paths resolve.