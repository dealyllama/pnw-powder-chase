# PNW Powder Chase — a blind-rebuild experiment

`#generated-content-danger-will-robinson`

**▶ [Play the game](https://dealyllama.github.io/pnw-powder-chase/)** — canvas ski game, desktop or mobile browser, no install.

**Controls:** ◀ ▶ carve · Brake slows & skids · Space jumps / pops out of rails.

## The experiment

Could a **local LLM** rebuild a working game **from a written spec alone** — without ever seeing the original source?

The builder was a ~2-bit-quantized mixture-of-experts (Qwen4-35B-A3B, UD-IQ2_S) served by an Unsloth Studio box on a home tailnet. It received a 27.6 KB contract (`SPEC.md`) and an empty directory. The original source was off-limits.

**Result: yes.** One build pass, syntax clean on the first gate, and a zero-install headless-browser harness scored it **10/10 — behaviorally identical to the original**: same scoring formula, same course generation, same carve physics, same persistence keys. Full writeup, fidelity evidence, and the fix-loop log (two bugs found in the *harness*, zero in the rebuild) live in [EXPERIMENT.md](EXPERIMENT.md).

## How this was made

**Synopsis.** One Hermes Agent session, 2026-12-29, one question: *can a fully local LLM stack
rebuild a working browser game from a written spec — without ever seeing the original source?*
The game is a static canvas ski title hosted on a ChatGPT app site. We mirrored it byte-for-byte
(SHA-256 pinned; kept local, not published), wrote a 27.6 KB contract spec from the verified
source, then dispatched a blind subagent — spec only, mirror off-limits — to rebuild it.
Result: **one build pass, 10/10 behavioral parity** against the original.

**Steps taken**

1. Mirror the live game; pin 16 files with SHA-256 (`tests/verify_mirror.sh`).
2. Write `SPEC.md` from the verified source: DOM ids, global JS API, verbatim data tables,
   physics constants, scoring formulas, localStorage keys, control mappings.
3. Dispatch a Hermes subagent under a blind constraint. It produced `index.html`, `game.js`
   (2,044 lines), `styles.css`, and its own syntax gate; `node --check` passed on the first run.
4. Build a zero-install behavior harness (`tests/rebuild_harness.mjs`): headless Chromium over
   raw CDP, no npm. Validated against the original first (10/10), then against the rebuild (10/10).
5. Two suspected gaps turned out to be *harness* bugs (an async poster race; a probe variable
   shadowing the global it measured) — fixed the harness, left the rebuild untouched.
6. Visual gate: identical-timestamp screenshots from both builds → home ✓, groomer ✓ (two minor
   sprite artifacts), Alaska ✗ (real rendering defect — see below).
7. Publish: clean public copy, mirror excluded, internal hostnames scrubbed, GitHub Pages.

**Numbers** (from the delegation record — not estimates)

| | |
|---|---|
| Model — builder **and** orchestrator | `unsloth/Qwen4-35B-A3B-GGUF:UD-IQ2_S` (Qwen4-35B-A3B MoE, ~2-bit quant) on a home tailnet box |
| Builder run | 3,377 s (~56 min) · 11 API calls · 1 build pass |
| Builder tokens | **1,085,766 input / 222,623 output** (~1.31M total; input is cumulative context re-sent per call) |
| Harness | Node 22 + Chromium 149 via raw CDP · zero dependencies · 10 behavior checks |
| Output | `game.js` 2,044 lines / 64 KB · `SPEC.md` 27.6 KB · harness ~17 KB |

## Known visual defects

Behavioral parity ≠ pixel parity. The harness tests logic; only screenshots expose rendering:

- **Alaska mode:** terrain never renders — the skier dangles on a drop line over a blank slope
  (verified at t=2.5s and t=7s). Game state advances correctly (distance ticks down, prompts
  change, the poster pipeline still produces its JPEG), so every behavioral check passes.
  The original at the same timestamp shows a rendered slope with the skier grounded.
- **Groomer mode:** detached tree trunks (canopy missing) along the left edge; one extra
  horizontal line across the mountain silhouette.

These are the first targets for the refinement loop below.

## Keep the loop going — prompts that work

The pattern that produced this result: **symptom → evidence → constrained fix → harness rerun.**
"10/10 or it's not done" is the contract that keeps the model honest.

1. **Fix a known defect:** *"Alaska mode renders a blank slope with the skier dangling on a drop
   line; the original shows a rendered slope with the skier grounded (frames attached). Make the
   terrain render and the skier land. Keep every global function name, scoring formula, and
   localStorage key stable. Rerun `node tests/rebuild_harness.mjs --target rebuild` — 10/10 before
   you're done."*
2. **Extend the evidence:** *"Capture home/groomer/Alaska frames from both builds at t=2.5s and
   t=7s and diff them. List every visible rendering difference, ranked by prominence. Fix the top
   three, then rerun the harness."*
3. **Grow the checks:** *"Add a harness check for [trick/rail/landing behavior]. Validate it
   against the original first — only add checks that pass on both builds."*
4. **Always constrain non-goals:** name what must *not* change (global API, scoring, persistence
   keys) in every prompt. The blind constraint is what makes the result interesting; stability
   constraints are what make iteration safe.

## Repo map

| Path | What it is |
|---|---|
| `docs/` | **the game** — served at the link above (was `rebuild/` during the experiment) |
| `SPEC.md` | the rebuild contract: DOM ids, global JS API, verbatim data tables, physics constants, scoring formulas |
| `prompts/` | the exact prompt the builder model received |
| `tests/rebuild_harness.mjs` | behavior harness — raw CDP against headless Chromium, zero npm installs |
| `tests/*_validation.json` | machine-readable 10/10 results (rebuild + original reference) |
| `tools/syntax_gate.sh` | the `node --check` gate the builder had to pass |
| `EXPERIMENT.md` | verdict, caveats, reproduce steps |

The original game is a ChatGPT-built static site (snapshotted 2026-12-29 for reference). A byte-faithful mirror of it is kept **locally only** and intentionally not published here; this repo carries the independent rebuild and everything needed to verify it.

## Run / verify locally

```bash
# play
python3 -m http.server 8080 --directory docs     # open http://localhost:8080

# re-run the behavior validation (Node 22 + a Chromium binary; the harness
# hardcodes its Chromium path near the top — point it at your own build)
node tests/rebuild_harness.mjs --target docs --port 8771
```
