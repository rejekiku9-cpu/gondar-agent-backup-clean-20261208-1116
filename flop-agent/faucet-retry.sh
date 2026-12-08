#!/bin/bash
cd /root/flop-agent
export FLOP_PW="$(cat wallet.password)"
export FLOP_INDEXER_URL=flop.tensormesh.app
N=$(cat faucet.nonce)
while true; do
  OUT=$(./run.sh --network testnet --keystore wallet.json --password-env FLOP_PW faucet request --nonce "$N" --json 2>/dev/null)
  echo "$OUT" | grep -q '"ok": true' && { echo "$OUT" > faucet-success.json; echo "FAUCET_OK"; break; }
  echo "$OUT" | grep -q '"ok": false' && REASON=$(echo "$OUT" | grep -o '"reason": "[^"]*"' | head -1)
  sleep 70
done
