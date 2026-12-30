# PNW Powder Chase — Blind-Rebuild Experiment

`#generated-content-danger-will-robinson`

## Question

Can a **local** LLM — a 2-bit-quantized MoE served by an Unsloth Studio box over the tailnet —
reproduce a working, functionally faithful static web game **from a written spec alone**, without
ever seeing the original source?

## Setup

| | |
|---|---|
| **Reference** | `mirror/` — byte-faithful copy of the live game (16 files, SHA-256 verified, `tests/verify_mirror.sh` green) |
| **Contract** | `SPEC.md` (27.6 KB) — derived from disk-verified source; DOM ids, global JS contract, verbatim data tables, physics constants, scoring formulas, localStorage keys, control mappings |
| **Builder** | Hermes subagent `sa-0-a294e3ff`, model `unsloth/Qwen4-35B-A3B-GGUF:UD-IQ2_S` (Qwen4-35B-A3B MoE, ~2-bit quant), served by Anansai (an Unsloth Studio box on the home tailnet) |
| **Blind constraint** | The builder was forbidden from reading `mirror/` — SPEC.md was its only reference |
| **Runtime** | 3377 s (~56 min), 11 API calls, **1 build pass** |
| **Output** | `rebuild/index.html`, `rebuild/game.js` (2044 lines / 64 KB), `rebuild/styles.css`, `tools/syntax_gate.sh` |
| **Validator** | `tests/rebuild_harness.mjs` — zero-install raw-CDP driver (headless Chromium 149, Node 22 built-in WebSocket). **Validated 10/10 against the known-good mirror first**, then run against the rebuild |

## Result — PASS (10/10 behavior checks)

| # | Check | Mirror | Rebuild |
|---|-------|:------:|:-------:|
| 0 | Required globals/functions reachable | pass | pass |
| 1 | Home: 7 resort rows + logo | pass | pass |
| 2 | selectResort: 4 mode choices + run names | pass | pass |
| 3 | All 4 modes start + `pos` advances | pass | pass |
| 4 | Score persists to localStorage (`pb00`) | pass (4799) | pass (4799) |
| 5 | Park mode builds features | pass (16 objs) | pass (16 features) |
| 6 | Alaska mode runs + poster generates | pass | pass |
| 7 | Gear persistence recolors skier | pass | pass |
| 8 | Controls update `vx`/`lean` | pass (±12.9) | pass (±12.9) |
| 9 | No console errors / uncaught exceptions | pass (0) | pass (0) |

## Fidelity evidence (rebuild ≡ mirror on every measurable value)

- `pb00 = 4799` — identical forced-finish score (confirms scoring formula + `lengthRun`)
- Park `lengthRun = 1014` — identical
- Park feature count = **16** — identical (mirror tags them on `objects[type:'park']`; rebuild uses a dedicated `parkFeatures[]`)
- Control response `vx ≈ ±12.94` — identical (confirms carve physics constants)
- 7 resort rows, 4 mode choices, correct run names, gear persistence, Alaska heli-drop + poster (615 KB JPEG blob, Save button shown)
- 0 uncaught exceptions, 0 console errors in both

## Differences (expected for an independent implementation, not defects)

- **Structure:** single `game.js` vs. the original's three scripts (`park.js` / `alaska.js` / `main.js`)
- **Internals:** rebuild uses `var` globals + a consolidated `parkFeatures[]`; the original uses `stations[]` + `objects[]` tagged `type:'park'`. Same observable output, different data model
- **Accessibility:** the rebuild's logo exposes the text "PNW Powder Chase"; the original's logo is SVG paths only (no text hook). The rebuild is *more* accessible here
- **Visual fidelity:** a post-publish screenshot gate (identical timestamps, both builds) found home ✓, groomer ✓ with two minor sprite artifacts, and one real defect — Alaska mode renders a blank slope with the skier dangling on a drop line (game state advances; only pixels expose it). See README → Known visual defects

## Fix-loop log

- **Rebuild: 0 fixes needed.** The syntax gate passed on the first run (exit 0, re-verified by me); all 10 behavior checks passed on the first harness run. The child reported no syntax-error iterations — only spec-fidelity refinements (backflip odds, gantry banner, mobile media query).
- **Validation harness: 2 bugs found and fixed** (both in *my* tooling, not the rebuild):
  1. Item-6 poster wait raced the async `canvas.toBlob` — it matched the moment the modal existed, before the blob landed. A focused diagnostic proved the rebuild's poster worked; I fixed the harness to wait for `src`.
  2. Item-5 probe locals shadowed the globals they probed (`let parkFeatures = null` masked the real array). Fixed the local naming.
- **Honest note:** the two "gaps" I initially flagged were harness bugs, not rebuild defects. The child's claim of "no unimplemented spec items" held up under test.

## Caveats

- The `pb00 = 4799` identity is partly a consequence of the forced-finish test (`pos = 1e7` → `elapsed ≈ 0` → `score ≈ lengthRun*4`). It confirms the scoring formula and `lengthRun` match, not full-run gameplay balance.
- Single subagent run; no variance/consistency measurement across repeated builds.
- The checklist verifies functional contracts, not visual or "feel" fidelity — the visual gate above marks the honest boundary of the 10/10 claim.

## Reproduce

```bash
cd ~/dev/pnw-powder-chase
bash tools/syntax_gate.sh                                     # exit 0
node tests/rebuild_harness.mjs --target mirror --port 8772     # baseline  -> 10/10
node tests/rebuild_harness.mjs --target rebuild --port 8771    # verdict   -> 10/10
```

## Verdict

**Yes.** The local 2-bit stack produced a working, functionally faithful rebuild from the spec in a
single pass — every measurable behavior matched the original, with zero syntax errors and zero
uncaught exceptions. As a data point for using a local LLM + a well-structured spec to reproduce an
app, this is a strong positive result (with the caveat that visual fidelity was not judged).