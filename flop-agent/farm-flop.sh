#!/bin/bash
# FLOP testnet smart farm: faucet retry (1/min up to 3h, ban-aware) -> auto miner pick -> paid
# inference -> verify -> stuck-session recovery. Secrets stay in files; never echoed.
cd /root/flop-agent
export FLOP_PW="$(cat wallet.password)"
export FLOP_INDEXER_URL=flop.tensormesh.app
ADDR=$(python3 -c "import json;print(json.load(open('wallet.json'))['address'])")
F(){ ./run.sh --network testnet --keystore wallet.json --password-env FLOP_PW "$@"; }
LOG=/root/flop-agent/farm.log

log(){ echo "$(date '+%F %T') $*" >> "$LOG"; echo "$*"; }

# ---- 1. FAUCET ----
claim_faucet(){
  # ADAPTIVE: follow server retry_after (>=45s), escalate hard only on Cloudflare 429
  local N=$(cat faucet.nonce) TRIES=0 WAIT_CF=900
  while true; do
    OUT=$(F faucet request --nonce "$N" --json 2>/dev/null)
    if echo "$OUT" | grep -q '"ok": true'; then echo "$OUT" > faucet-success.json; log "FAUCET_OK nonce=$N"; return 0; fi
    if echo "$OUT" | grep -q 'RATE_LIMITED\|1015\|429'; then
      log "CF 429; escalate wait ${WAIT_CF}s"; sleep "$WAIT_CF"; WAIT_CF=$((WAIT_CF*2)); [ $WAIT_CF -gt 7200 ] && WAIT_CF=7200; continue
    fi
    WAIT_CF=900
    if echo "$OUT" | grep -q 'nonce_reused\|transfer_failed\|transfer_preparation_failed'; then
      N=$(date +%s%3N); echo "$N" > faucet.nonce; log "new nonce $N"; continue
    fi
    if echo "$OUT" | grep -q 'faucet_busy' && echo "$OUT" | grep -q '"reason"'; then
      N=$((N+1)); echo "$N" > faucet.nonce
    fi
    TRIES=$((TRIES+1))
    RA=$(echo "$OUT" | python3 -c "import json,sys
try: print(max(45,int(json.load(sys.stdin).get('retry_after_seconds',45))))
except: print(45)")
    log "try#$TRIES 503 busy; retry in ${RA}s (nonce=$N)"
    sleep "$RA"
  done
}

# ---- 2. BALANCE ----
balance(){ F --json balance "$ADDR" 2>/dev/null | python3 -c "import json,sys
try:
  d=json.load(sys.stdin)
  for k in ('balance','free','transferable'):
    if d.get(k) is not None: print(d[k]); break
  else: print('unknown')
except Exception: print('unknown')"; }

# ---- 3. INFERENCE ----
run_inference(){
  node pick-miner.cjs >/dev/null 2>&1 || true
  # candidates: picked miners first (endpoint guess edge-01..03), then the known-good guide miner
  for M in $(python3 -c "import json;d=json.load(open('miner-candidates.json'));print(' '.join(m['address'] for m in d[:3]))" 2>/dev/null) 5Hmtfq6pvbGLQnjmrcTuQX87anHmXKsS464Y7vAUBBJmhj9y; do
    for E in edge-01.f.tensormesh.app edge-02.f.tensormesh.app; do
      log "try session miner=$M endpoint=$E"
      timeout 1260 F session run --miner "$M" --endpoint "$E" --model qwen/qwen3-8b \
        --prompt "Say hello in five words. /no_think" --max-flop 0.9 --max-tokens 600 --max-duration 1200 \
        --via force --json > last-session.json 2>>"$LOG"
      if python3 -c "import json;d=json.load(open('last-session.json'));exit(0 if d.get('cooperative') or d.get('settle_tx') else 1)" 2>/dev/null; then
        log "SESSION OK miner=$M"; return 0
      fi
    done
  done
  log "all miners failed"; return 1
}

# ---- 4. STUCK RECOVERY ----
recover(){
  F channel list --agent "$ADDR" --include-closed --json > channels.json 2>/dev/null
  # open channels that exceeded max duration: finalize after challenge window
  python3 - <<'PY'
import json
try:
  d=json.load(open('/root/flop-agent/channels.json'))
  chans=d.get('data') or d.get('channels') or d.get('items') or []
  open_ids=[c.get('id') or c.get('channelId') for c in chans if c.get('status') in ('open','settling','force_settled')]
  print('\n'.join(i for i in open_ids if i))
except Exception: pass
PY
}

case "$1" in
  faucet) claim_faucet ;;
  inference)
    BAL=$(balance); log "balance before: $BAL"
    run_inference && { BAL2=$(balance); log "balance after: $BAL2"; recover; }
    ;;
  verify)
    curl -s "https://testnet.flopscan.io/api/accounts/$ADDR/vouchers" | tee vouchers.json >/dev/null
    log "vouchers snapshot saved"
    ;;
  full)
    claim_faucet && { sleep 5; "$0" inference; "$0" verify; }
    ;;
  *) echo "usage: farm-flop.sh full|faucet|inference|verify" ;;
esac
