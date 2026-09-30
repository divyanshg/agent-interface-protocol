# AIP vs. browser-only benchmark

The same shopping task, run by headless Claude Code in two ways:

- **`aip`**: the task alone. The agent chooses how to do it (the workspace `CLAUDE.md` tells it to prefer AIP).
- **`noaip`**: the task plus an instruction not to use AIP, so it has to drive the store through the browser.

Both variants get the same tools (`claude-in-chrome`, `WebFetch`, `curl`). Only the prompt differs.

## Prerequisites

- Claude Code with the Claude in Chrome extension connected (`claude --chrome` must work).
- `jq` installed.
- The dev server running: `npm run dev`.
- Exactly **one** Chrome tab open on `/store`. The AIP run executes actions in that tab.

## Run

```sh
benchmark/bench.sh noaip 5   # browser-only runs
benchmark/bench.sh aip 5     # AIP-allowed runs
benchmark/summarize.sh       # median per variant
```

Before each run, the script pauses. Reload the `/store` tab then (that resets stock and orders) and press Enter. If your store isn't on `http://localhost:5173/store`, set `STORE_URL=... benchmark/bench.sh ...`.

For the static page-size comparison (no agent involved):

```sh
npx vitest run benchmark/page-size.test.tsx
```

## Output

- `results/<variant>-<time>.jsonl`: the full transcript of each run.
- `results/runs.jsonl`: one summary line per run: tokens (input, cache read, cache write, output, total), cost, seconds, turns, tool calls, `ok` and `aip_hits`.

`summarize.sh` counts only valid runs:

- **`ok`**: the agent's final answer states the expected total of $1,463. This only checks the reply text. For stronger verification, look at the Orders section in the tab.
- **`aip_hits`**: must be 0 for `noaip`. Any `noaip` run whose tool calls touched `/__aim`, `agent-interface`, `.toon` or `store.json` is excluded.

## Expected correct result

After the laptop downgrade, the order should hold:

- Everyday Laptop, silver 256GB
- Clarity 27 Monitor
- Clack keyboard, white, brown switches
- Glide mouse, white
- 2 × braided USB-C cable
- Boom Mini Speaker, black (the blue headphones are out of stock)

The first checkout comes to $1,663 and the final one to **$1,463**.

## Fairness notes

- Run 3–5 times per variant and report medians. Single agent runs vary a lot.
- Use the same model and settings for both variants. Don't cap turns, or the long browser runs get cut off.
- Mention in the write-up that the `aip` result depends on the `CLAUDE.md` hint. For a "no hint" baseline, run from a directory without it.
- Add `results/` to your report, not to git (it's already in `.gitignore`).
