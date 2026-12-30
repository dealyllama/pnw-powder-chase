# PNW Powder Chase — a blind-rebuild experiment

`#generated-content-danger-will-robinson`

**▶ [Play the game](https://dealyllama.github.io/pnw-powder-chase/)** — canvas ski game, desktop or mobile browser, no install.

**Controls:** ◀ ▶ carve · Brake slows & skids · Space jumps / pops out of rails.

## The experiment

Could a **local LLM** rebuild a working game **from a written spec alone** — without ever seeing the original source?

The builder was a ~2-bit-quantized mixture-of-experts (Qwen4-35B-A3B, UD-IQ2_S) served by an Unsloth Studio box on a home tailnet. It received a 27.6 KB contract (`SPEC.md`) and an empty directory. The original source was off-limits.

**Result: yes.** One build pass, syntax clean on the first gate, and a zero-install headless-browser harness scored it **10/10 — behaviorally identical to the original**: same scoring formula, same course generation, same carve physics, same persistence keys. Full writeup, fidelity evidence, and the fix-loop log (two bugs found in the *harness*, zero in the rebuild) live in [EXPERIMENT.md](EXPERIMENT.md).

## Repo map

| Path | What it is |
|---|---|
| `rebuild/` | **the game** — the same build that's live at the link above |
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
python3 -m http.server 8080 --directory rebuild     # open http://localhost:8080

# re-run the behavior validation (Node 22 + a Chromium binary; the harness
# hardcodes its Chromium path near the top — point it at your own build)
node tests/rebuild_harness.mjs --target rebuild --port 8771
```
