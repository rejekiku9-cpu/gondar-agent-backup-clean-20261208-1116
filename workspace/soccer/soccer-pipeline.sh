#!/bin/bash
# SOCCER PIPELINE per PLAN.txt (user instruction 7 Des)
# opens 23:00 WIB 7 Des (16:00Z) -> fresh init + recorded freebuff port + bundle/check/screenshots
# SUBMIT EXACTLY 09:00 WIB (01:00Z) 8 Dec 2026. Deadline 23:00 WIB 8 Des.
set -u
SLUG="best-soccer-game-20261207-1600"
BASE=/root/workspace/soccer
D=$BASE/pipeline; mkdir -p $D
LOG=$D/pipeline.log
log(){ echo "[$(date -u +%FT%TZ)] $*" >> $LOG; }
KP=/root/workspace/keypair-backup/makefun-primary-5YfW.json
KIT=$BASE/best-soccer-game-20261207-1600-kit
R=$BASE/repo

# ---- wait until comp opens (16:00:30Z = 23:00:30 WIB) ----
T_OPEN=$(date -u -d '2026-12-07T16:00:30Z' +%s)
log "pipeline armed; waiting for open epoch $T_OPEN"
while [ "$(date +%s)" -lt "$T_OPEN" ]; do sleep 60; done
log "OPEN reached; downloading kit"
rm -rf "$KIT"; cd $BASE && curl -sSL "https://make.fun/c/$SLUG/kit" | tar xz || { log "KIT FAIL"; exit 1; }
log "kit ready; fresh init repo"
rm -rf "$R"; mkdir -p "$R"; cd "$R"
node $KIT/cli/makefun.mjs init --license MIT --keypair $KP >> $LOG 2>&1 || { log "INIT FAIL"; exit 1; }
log "init ok (root commit freshness.json); launching freebuff recorded port"

# ---- recorded freebuff build: port draft into repo ----
cat > $D/port-prompt.txt <<'PROMPT'
You are porting a finished draft game into this make.fun competition repo (slug best-soccer-game-20261207-1600).

Source draft (read-only reference): /root/workspace/soccer/build/game/ (index.html, src/*.js, test/headless.mjs).
Read its README.md and PLAYTEST.md for design notes first.

Using your file tools (write_file/edit — never heredoc/cat):
1. Copy the game into this repo: index.html at repo root, all src modules under src/, test under test/. Keep the code vanilla canvas 2D, zero external assets/libraries, zero network calls.
2. Improve while porting: (a) sharper screen-shake + goal celebration flash, (b) CPU difficulty ramps per half, (c) a one-line "HOW TO PLAY" overlay on the boot screen listing controls.
3. Run: node test/headless.mjs — must reach fulltime with states kickoff→play→goal→halftime→fulltime and no exceptions. Fix until it passes.
4. Commit each stage: git add -A && git commit -m 'port game', then at least 2 more real revisions ('tuning', 'polish'). At least 3 commits total.
5. Reply tersely with the final commit hash and the headless test result.
PROMPT

B=$(git rev-parse HEAD)
tmux -L mfsc kill-session -t fbsc 2>/dev/null
tmux -L mfsc new-session -d -s fbsc -x 220 -y 50 "CODEBUFF_TRACE=1 freebuff --cwd $R --trust-agents 2>&1 | tee $D/fb-session.log"
sleep 25
for i in 1 2 3 4 5 6; do P=$(tmux -L mfsc capture-pane -t fbsc -p 2>/dev/null); echo "$P" | grep -q "Enter: take over" && { tmux -L mfsc send-keys -t fbsc Enter; sleep 8; } || break; done
tmux -L mfsc send-keys -t fbsc "$(cat $D/port-prompt.txt)" Enter
# wait for commits (up to 90 min)
for i in $(seq 1 360); do sleep 15; [ "$(git rev-parse HEAD)" != "$B" ] && break; done
sleep 10
log "commits after port: $(git log --oneline | head -5 | tr '\n' ' ')"
tmux -L mfsc send-keys -t fbsc "Quality pass: run node test/headless.mjs once more, fix anything broken using Edit, then git commit -am 'final polish'. Do not change gameplay text." Enter
sleep 240
SHA=$(git rev-parse HEAD); log "SHA=$SHA"
[ "$SHA" = "$B" ] && { log "NO COMMIT - ABORT"; exit 3; }

# ---- trace ----
T=$(find /root/.config/manicode/projects/repo/chats -name trace.jsonl -mmin -180 2>/dev/null | xargs ls -t 2>/dev/null | head -1)
log "trace=$T"

# ---- bundle + check ----
node $KIT/cli/makefun.mjs bundle --repo $R --out $D/transcripts.tar.gz --harness freebuff --harness-version 0.2.38 --provider deepseek --model DeepSeek-V4.1-Flash --effort default --system-prompt /root/mf/system-prompt.txt --prompt-file $D/port-prompt.txt --prompt-origin scheduled --prompt-via "scheduled cron job" --redact "dean santoso" --redact "nugrohieandre" --notes "soccer game; freebuff recorded port of reviewed draft" --mcp none --instructions none --session "$T" --no-discover >> $LOG 2>&1 || { log "BUNDLE FAIL"; exit 4; }
node $KIT/cli/makefun.mjs check --kit $KIT --repo $R --transcripts $D/transcripts.tar.gz > $D/check.out 2>&1
log "check: $(tail -2 $D/check.out | tr '\n' ' ')"
grep -qE "[1-9][0-9]* failed" $D/check.out && { log "CHECK FAILED"; exit 5; }

# ---- screenshots (headless smoke) ----
cd $R/game 2>/dev/null || cd $R
python3 -m http.server 8125 >/dev/null 2>&1 &
HPID=$!; sleep 3
node -e "
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:720}});
  const errs=[]; p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto('http://127.0.0.1:8125', {waitUntil:'load'});
  await p.waitForTimeout(4000);
  await p.screenshot({path:'/root/workspace/soccer/pipeline/shot-boot.png'});
  await p.keyboard.press('Enter'); await p.waitForTimeout(6000);
  await p.screenshot({path:'/root/workspace/soccer/pipeline/shot-play.png'});
  console.log('console errors:', errs.length);
  await b.close();
})();" > $D/shots.log 2>&1
kill $HPID 2>/dev/null
log "screenshots done: $(cat $D/shots.log)"
touch $D/BUILD_READY
log "BUILD READY — waiting for submit window 01:00Z (09:00 WIB)"

# ---- submit EXACTLY 09:00 WIB 8 Des ----
T_SUB=$(date -u -d '2026-12-08T01:00:05Z' +%s)
while [ "$(date +%s)" -lt "$T_SUB" ]; do sleep 30; done
# kit freshness refresh: download fresh kit and submit with it
rm -rf "$BASE/.kit-fresh"; mkdir -p "$BASE/.kit-fresh"; cd $BASE && curl -sSL "https://make.fun/c/$SLUG/kit" | tar xz -C "$BASE/.kit-fresh" || { log "KIT FRESH FAIL - using old kit"; }
KITSUB=$(ls -d $BASE/.kit-fresh/*-kit 2>/dev/null | head -1); [ -z "$KITSUB" ] && KITSUB=$KIT
log "submitting with kit $KITSUB"
node $KITSUB/cli/makefun.mjs submit --competition $SLUG --source $R --commit $SHA --title "SHAOLIN DERBY" --bundle $D/transcripts.tar.gz --keypair $KP > $D/submit.out 2>&1 || { log "SUBMIT FAIL: $(tail -10 $D/submit.out)"; exit 6; }
grep -oE "claim code [A-Z0-9-]+|submission [0-9a-f-]{36}|passed its checks" $D/submit.out >> $LOG
grep -oE '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' $D/submit.out | head -1 > $D/uuid-soccer.txt
touch $D/.done
log "SOCCER DONE uuid=$(cat $D/uuid-soccer.txt)"
