#!/bin/bash
# Slow faucet retry: Cloudflare banned our IP (429/1015). Start 15-min waits, grow on 429.
cd /root/flop-agent
export FLOP_PW="$(cat wallet.password)"
export FLOP_INDEXER_URL=flop.tensormesh.app
N=$(cat faucet.nonce)
WAIT=900
while true; do
  sleep $WAIT
  OUT=$(./run.sh --network testnet --keystore wallet.json --password-env FLOP_PW faucet request --nonce "$N" --json 2>/dev/null)
  if echo "$OUT" | grep -q '"ok": true'; then echo "$OUT" > faucet-success.json; echo "FAUCET_OK"; break; fi
  if echo "$OUT" | grep -q 'RATE_LIMITED\|1015'; then WAIT=$(( WAIT < 3600 ? WAIT + 900 : 3600 )); echo "$(date '+%T') 429 ban, wait=${WAIT}s"; continue; fi
  WAIT=600
  echo "$(date '+%T') retry $N done, wait=600s"
done
