#!/usr/bin/env bash
# Run the shopping task through headless Claude Code and record usage per run.
# usage: benchmark/bench.sh <aip|noaip> [runs]
set -euo pipefail

variant=${1:?usage: bench.sh <aip|noaip> [runs]}
runs=${2:-3}
store_url=${STORE_URL:-http://localhost:5173/store}
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$here/results"

case "$variant" in
  aip)   prompt=$(cat "$here/prompts/task.txt") ;;
  noaip) prompt="$(cat "$here/prompts/task.txt")$(cat "$here/prompts/noaip-suffix.txt")" ;;
  *) echo "variant must be aip or noaip" >&2; exit 1 ;;
esac
prompt=${prompt//\{\{STORE_URL\}\}/$store_url}

curl -sf -o /dev/null "$store_url" || { echo "Store not reachable at $store_url — run npm run dev first." >&2; exit 1; }

for i in $(seq "$runs"); do
  read -rp "[$variant $i/$runs] Reload the single /store tab in Chrome (resets stock and orders), then press Enter… "
  out="$here/results/$variant-$(date +%Y%m%d-%H%M%S).jsonl"
  # Both variants get the same tools; only the prompt differs.
  (cd "$here/.." && claude -p "$prompt" --chrome --output-format stream-json --verbose \
    --allowedTools "mcp__claude-in-chrome" "WebFetch" "Bash(curl:*)") > "$out" || echo "claude exited non-zero; recording anyway" >&2

  jq -cs --arg variant "$variant" --arg file "$(basename "$out")" '
    (map(select(.type == "result")) | last) as $r
    | {variant: $variant, file: $file,
       ok: (($r.result // "") | test("1,?463")),
       turns: $r.num_turns,
       tool_calls: ([.[] | select(.type == "assistant") | .message.content[]? | select(.type == "tool_use")] | length),
       secs: (($r.duration_ms // 0) / 1000),
       cost_usd: $r.total_cost_usd,
       input: $r.usage.input_tokens,
       cache_read: $r.usage.cache_read_input_tokens,
       cache_write: $r.usage.cache_creation_input_tokens,
       output: $r.usage.output_tokens,
       total_tokens: ($r.usage.input_tokens + $r.usage.cache_read_input_tokens + $r.usage.cache_creation_input_tokens + $r.usage.output_tokens),
       aip_hits: ([.[] | select(.type == "assistant") | .message.content[]? | select(.type == "tool_use") | tostring | select(test("__aim|agent-interface|\\.toon|store\\.json"))] | length)}' "$out" \
    | tee -a "$here/results/runs.jsonl"
done

echo "Done. Summary: benchmark/summarize.sh"
