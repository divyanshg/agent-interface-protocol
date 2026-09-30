#!/usr/bin/env bash
# Median per variant across all recorded runs. Runs that failed or (for noaip) touched AIP are excluded.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)

jq -rs '
  def median: sort | if length == 0 then null elif length % 2 == 1 then .[length / 2 | floor] else (.[length / 2 - 1] + .[length / 2]) / 2 end;
  def valid: .ok and (.variant == "aip" or .aip_hits == 0);
  group_by(.variant)[] as $g
  | ($g | map(select(valid))) as $v
  | "\($g[0].variant): \($v | length)/\($g | length) valid runs"
    + ($g | map(select(.variant == "noaip" and .aip_hits > 0)) | length | if . > 0 then " (\(.) touched AIP, excluded)" else "" end),
    (["total_tokens", "cost_usd", "secs", "turns", "tool_calls"][] as $k
     | "  median \($k): \($v | map(.[$k]) | median)")' "$here/results/runs.jsonl"
