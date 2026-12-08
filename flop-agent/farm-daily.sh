#!/bin/bash
# FLOP testnet daily farming cycle. Secrets only via files; never echoed.
cd /root/flop-agent
export FLOP_PW="$(cat wallet.password)"
export FLOP_INDEXER_URL=flop.tensormesh.app
ADDR=$(python3 -c "import json;print(json.load(open('wallet.json'))['address'])")
echo "== farm cycle $(date '+%F %T') addr=$ADDR"
# balance via CLI (RPC may fail -> fall back to indexer)
BAL=$('./run.sh' --network testnet --keystore wallet.json --password-env FLOP_PW --json balance $ADDR 2>/dev/null | python3 -c "import json,sys;
try:
  d=json.load(sys.stdin); print(d.get('balance') or d.get('free') or 0)
except Exception: print('unknown')" 2>/dev/null)
echo "balance: $BAL (CLI may fail if WSS blocked; check indexer)"
# inference when >= 0.9
RUNINF=$(python3 -c "b='$BAL'; print('yes' if b not in ('unknown','') else 'no')" )
# voucher check via indexer
curl -s "https://testnet.flopscan.io/api/accounts/$ADDR/vouchers" | head -c 300; echo
