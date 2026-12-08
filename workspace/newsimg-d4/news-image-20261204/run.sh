#!/bin/bash
set -u
D=/root/workspace/newsimg-d4/news-image-20261204
R=$D/repo
LOG=$D/run.log
for s in $(tmux ls -F '#S' 2>/dev/null | grep -E '^fb'); do tmux kill-session -t "$s" 2>/dev/null; done
tmux new-session -d -s "fb-newsimage1204" -x 220 -y 50 "CODEBUFF_TRACE=1 freebuff --cwd $R --trust-agents 2>&1 | tee $D/fb-session.log"
sleep 25
for i in 1 2 3 4 5 6; do
  P=$(tmux capture-pane -t "fb-newsimage1204" -p 2>/dev/null)
  echo "$P" | grep -q "Enter: take over" && { tmux send-keys -t "fb-newsimage1204" Enter; sleep 8; } || break
done
tmux send-keys -t "fb-newsimage1204" "$(cat $D/task-prompt.txt)" Enter
sleep 60
SHA=$(cd $R && git rev-parse HEAD)
echo "sha=$SHA"
T=$(find /root/.config/manicode/projects -name "trace.jsonl" -mmin -60 2>/dev/null | xargs ls -t 2>/dev/null | head -1)
echo "trace=$T"
KIT=$(ls -d $D/*-kit | head -1)
cd $R
node "$KIT/cli/makefun.mjs" bundle --repo "$R" --out "$D/transcripts.tar.gz" \
  --harness freebuff --harness-version 0.2.38 --provider deepseek --model DeepSeek-V4.1-Flash --effort default \
  --system-prompt /root/mf/system-prompt.txt \
  --prompt-file $D/task-prompt.txt --prompt-origin scheduled --prompt-via "scheduled cron job" \
  --redact "dean santoso" --redact "nugrohieandre" \
  --notes "cron scheduled run; build in freebuff recorded session" --mcp none --instructions none --session "$T" >> $LOG 2>&1 \
  || { echo "BUNDLE FAILED"; tail -8 $LOG; exit 1; }
node "$KIT/cli/makefun.mjs" check --kit "$KIT" --repo "$R" --transcripts "$D/transcripts.tar.gz" >> $LOG 2>&1 \
  || { echo "CHECK FAILED"; grep -E "FAIL|not ready" $LOG | tail -5; exit 1; }
KP=/root/workspace/keypair-backup/makefun-primary-5YfW.json
node "$KIT/cli/makefun.mjs" submit --competition news-image-20261204 --source "$R" --commit "$SHA" \
  --title "The World Ledger — 4 December 2026" --bundle "$D/transcripts.tar.gz" --keypair "$KP" > $D/submit.out 2>&1 \
  || { echo "SUBMIT FAILED"; tail -25 $D/submit.out; exit 1; }
grep -oE "claim code [A-Z0-9-]+|submission [0-9a-f-]{36}|passed its checks" $D/submit.out
echo "=== DONE"
