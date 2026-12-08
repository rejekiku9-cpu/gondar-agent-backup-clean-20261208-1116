#!/bin/bash
# probe builders every 10 min; log when one revives
L=/root/mf/builder-probe.log
P=$(python3 -c "import json;print(json.load(open('/root/workspace/model-providers.json'))['pateway']['key'])")
S=$(python3 -c "import json;print(json.load(open('/root/workspace/model-providers.json'))['synap402']['key'])")
while true; do
  TS=$(date -u +%FT%TZ)
  R=$(curl -sS -m 20 https://api.pateway.ai/v1/messages -H "x-api-key: $P" -H "anthropic-version: 2023-06-01" -H "content-type: application/json" -d '{"model":"claude-haiku-5-5","max_tokens":8,"messages":[{"role":"user","content":"OK"}]}' 2>/dev/null)
  echo "$R" | grep -q '"OK"' && echo "[$TS] PATEWAY UP" >> $L
  SC=$(curl -sS -m 20 https://synap402.com/v1/chat/completions -H "Authorization: Bearer $S" -H 'content-type: application/json' -d '{"model":"qwen3-coder-30b","max_tokens":8,"messages":[{"role":"user","content":"OK"}]}' 2>/dev/null | head -c 200)
  echo "$SC" | grep -q '"content"' && echo "[$TS] SYNAP UP" >> $L
  K=$(curl -sS -m 20 https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions -H 'content-type: application/json' -d '{"model":"qwen3-vl-30b-a3b","max_tokens":8,"messages":[{"role":"user","content":"OK"}]}' 2>/dev/null | head -c 200)
  echo "$K" | grep -q '"content"' && echo "[$TS] KEPLER UP" >> $L
  sleep 600
done
