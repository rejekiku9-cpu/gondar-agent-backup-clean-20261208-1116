#!/bin/bash
# RESET PIPELINE — fires at synap402 reset 00:00 UTC 6 Des (07:00 WIB).
# Step A: URD recorded build (claude CLI via anthropic->synap proxy, port 8079).
# Step B: news-image-20261206 (RSS news -> poster -> qwen sessions -> bundle -> check -> submit).
set -u
LOG=/root/workspace/reset-pipeline.log
log(){ echo "[$(date -u +%FT%TZ)] $*" >> $LOG; }
KP=/root/workspace/keypair-backup/makefun-primary-5YfW.json
SYK="local"   # proxies hold the real key

TARGET=$(date -u -d '2026-12-06T00:00:30Z' +%s)
log "pipeline armed, waiting for reset epoch $TARGET"
while [ "$(date +%s)" -lt "$TARGET" ]; do sleep 30; done

# wait until a TOOLS request succeeds on synap (tool-calls route to the coder pool)
ok=0
for i in $(seq 1 60); do
  R=$(curl -sS -m 60 https://synap402.com/v1/chat/completions \
      -H "Authorization: Bearer $(python3 -c "import json;print(json.load(open('/root/workspace/model-providers.json'))['synap402']['key'])")" \
      -H 'content-type: application/json' \
      -d '{"model":"qwen3-coder-30b","max_tokens":16,"messages":[{"role":"user","content":"OK?"}],"tools":[{"type":"function","function":{"name":"noop","description":"noop","parameters":{"type":"object","properties":{}}}}]}' | head -c 120)
  echo "$R" | grep -q '"tool_calls"\|"content"' && { ok=1; log "synap tools OK on try $i"; break; }
  log "synap tools wait $i: $(echo "$R" | head -c 80)"
  sleep 60
done
[ "$ok" = 1 ] || { log "synap never freed - abort"; exit 1; }

# proxies
pkill -f synap-ax-proxy.py 2>/dev/null; pkill -f synap-proxy.py 2>/dev/null; sleep 1
nohup python3 /root/mf/synap-ax-proxy.py >> /tmp/ax-proxy.log 2>&1 &
nohup python3 /root/mf/synap-proxy.py 8787 >> /tmp/synap-proxy.log 2>&1 &
sleep 2

######## STEP A: URD recorded build
log "STEP A: URD recorded build start"
cd /root/workspace/urd-kit
export ANTHROPIC_BASE_URL=http://127.0.0.1:8079 ANTHROPIC_AUTH_TOKEN="$SYK" ANTHROPIC_API_KEY="$SYK"
PROMPT="$(cat /root/workspace/urd-tools/record-prompt.txt)"
timeout 5400 node cli/makefun.mjs record \
  --competition u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4 \
  --source /root/workspace/undervisited-radar -- \
  claude -p "$PROMPT" --permission-mode acceptEdits --model claude-haiku-5-5 \
  --allowedTools "Read" "Write" "Edit" "MultiEdit" "Glob" "Grep" "LS" "Bash" \
  > /root/workspace/urd-tools/record-build2.log 2>&1
log "STEP A: record exit=$?"
R=/root/workspace/undervisited-radar
SHA=$(cd $R && git add -A && git commit -m 'entry: URD rebuild v2 (recorded session)' 2>/dev/null; git rev-parse HEAD)
KIT=/root/workspace/urd-kit
node $KIT/cli/makefun.mjs bundle --repo "$R" --out /root/workspace/urd-tools/urd-v2.tar.gz \
  --prompt-file /root/workspace/urd-tools/record-prompt.txt --prompt-origin scheduled --prompt-via "scheduled cron job" \
  >> /root/workspace/urd-tools/urd-bundle2.log 2>&1 || { log "STEP A: BUNDLE FAILED"; }
node $KIT/cli/makefun.mjs check --kit "$KIT" --repo "$R" --transcripts /root/workspace/urd-tools/urd-v2.tar.gz > /root/workspace/urd-tools/urd-check2.out 2>&1
if grep -qE "0 failed" /root/workspace/urd-tools/urd-check2.out; then
  log "STEP A: check ok, submitting URD"
  node $KIT/cli/makefun.mjs submit --competition u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4 \
    --source "$R" --commit "$SHA" --title "Undervisited Radar v2 — recorded rebuild" \
    --bundle /root/workspace/urd-tools/urd-v2.tar.gz --keypair "$KP" > /root/workspace/urd-tools/urd-submit2.out 2>&1 \
    && log "STEP A: SUBMIT OK $(grep -oE '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' /root/workspace/urd-tools/urd-submit2.out | head -1)" \
    || log "STEP A: SUBMIT FAILED $(tail -5 /root/workspace/urd-tools/urd-submit2.out)"
else
  log "STEP A: CHECK FAILED: $(grep -iE 'fail' /root/workspace/urd-tools/urd-check2.out | head -3)"
fi

######## STEP B: news-image-20261206
log "STEP B: news-image-20261206 start"
D=/root/workspace/newsimg-run/d6
mkdir -p $D/repo $D
python3 /root/mf/newsrss.py "6 December 2026" $D/news6dec.json >> $D/rss.log 2>&1
if [ ! -s $D/news6dec.json ]; then log "STEP B: RSS/curate FAILED"; exit 1; fi
python3 /root/workspace/newsimg-gen/gen_poster.py $D/news6dec.json "THE WORLD LEDGER" "Saturday 6 December 2026" $D/repo/entry.png >> $D/poster.log 2>&1 || { log "STEP B: poster FAILED"; exit 1; }
cd $D/repo
git init -q 2>/dev/null; git add -A; git commit -qm 'poster: The World Ledger — Saturday 6 December 2026'
# fresh kit
curl -sSL "https://make.fun/c/news-image-20261206/kit" | tar xz -C $D 2>>$D/kit.log || { log "STEP B: kit download FAILED (comp may not be open yet)"; }
KIT=$(ls -d $D/*-kit 2>/dev/null | head -1)
[ -n "$KIT" ] || { log "STEP B: NO KIT - abort"; exit 1; }
cp /root/workspace/newsimg-run/d4/task-prompt.txt $D/task-prompt.txt 2>/dev/null
BEFORE=$(git rev-parse HEAD)
timeout 900 qwen -p "$(cat $D/task-prompt.txt)" --auth-type openai --openai-api-key "$SYK" --openai-base-url http://127.0.0.1:8787/v1 -m synap-v1 --yolo > /tmp/qw-d6-c.out 2>/tmp/qw-d6-c.err
log "STEP B: session C rc=$?"
timeout 600 qwen -p "Quality pass on main.py in this repo: improve its docstring/comments using only the Write or Edit tool, then run: mkdir -p /tmp/out-test2 && MAKEFUN_OUTPUT_DIR=/tmp/out-test2 python3 main.py and confirm /tmp/out-test2/entry.png exists, then git add -A && git commit -m 'polish: docstring'. Reply DONE." --auth-type openai --openai-api-key "$SYK" --openai-base-url http://127.0.0.1:8787/v1 -m synap-v1 --yolo > /tmp/qw-d6-d.out 2>/tmp/qw-d6-d.err
log "STEP B: session D rc=$?"
SHA=$(git rev-parse HEAD)
[ "$SHA" = "$BEFORE" ] && { log "STEP B: NO COMMITS - abort"; exit 1; }
node "$KIT/cli/makefun.mjs" bundle --repo "$PWD" --out "$D/transcripts.tar.gz" --no-discover \
  --gemini-dir /root/.qwen/projects \
  --prompt-file $D/task-prompt.txt --prompt-origin scheduled --prompt-via "scheduled cron job" \
  --redact "dean santoso" --redact "nugrohieandre" \
  --notes "news poster broadsheet; poster PNG pre-committed; main.py written by qwen recorded sessions" >> $D/bundle.log 2>&1 || log "STEP B: bundle fallback needed"
node "$KIT/cli/makefun.mjs" check --kit "$KIT" --repo "$PWD" --transcripts "$D/transcripts.tar.gz" > $D/check.out 2>&1
if grep -qE "0 failed" $D/check.out; then
  node "$KIT/cli/makefun.mjs" submit --competition news-image-20261206 --source "$PWD" --commit "$SHA" \
    --title "The World Ledger — Saturday 6 December 2026" --bundle "$D/transcripts.tar.gz" --keypair "$KP" > $D/submit.out 2>&1 \
    && log "STEP B: SUBMIT OK $(grep -oE '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' $D/submit.out | head -1)" \
    || log "STEP B: SUBMIT FAILED $(tail -5 $D/submit.out)"
else
  log "STEP B: CHECK FAILED: $(grep -iE 'fail' $D/check.out | head -3)"
fi
log "=== PIPELINE DONE"
