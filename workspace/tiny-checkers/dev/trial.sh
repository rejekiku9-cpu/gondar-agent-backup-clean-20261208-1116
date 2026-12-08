#!/bin/bash
# usage: trial.sh <port> <logfile> [extra env]
set -u
PORT=$1; LOG=$2; shift 2
ROOT=/root/workspace/tiny-checkers
cd "$ROOT"
# kill any stale local-env servers and engines from earlier runs (explicit PIDs)
for p in $(pgrep -f 'node env-fixed.mjs' 2>/dev/null); do kill "$p" 2>/dev/null; done
for p in $(pgrep -f 'python3 engine.py' 2>/dev/null); do kill "$p" 2>/dev/null; done
sleep 1
rm -rf "state-$PORT"; mkdir -p "state-$PORT"
MAKEFUN_ENV_DATA_DIR=$ROOT/envdata MAKEFUN_STATE_DIR=$ROOT/state-$PORT MAKEFUN_ENV_PORT=$PORT node env-fixed.mjs >"env-$PORT.log" 2>&1 &
SRV=$!
sleep 2
cd dev
ENG=${ENG:-engine.py}
env MAKEFUN_ENV_URL=http://127.0.0.1:$PORT "$@" timeout 900 python3 $ENG > "$LOG" 2>&1
RC=$?
kill $SRV 2>/dev/null
echo "EXIT=$RC"
grep -a -E '^game |^done:|^Traceback|^HTTP ' "$LOG" | tail -30
grep -a '^mv' "$LOG" | grep -o '[0-9.]*s$' | sed 's/s//' | python3 -c "import sys; v=[float(x) for x in sys.stdin]; print('moves',len(v),'think_s',round(sum(v),1),'max',max(v) if v else 0)"
