// Pick the least busy active miner from flopscan; returns JSON array of candidates (best first).
const fs = require('fs');
(async () => {
  const r = await fetch('https://testnet.flopscan.io/api/miners');
  const { data } = await r.json();
  const now = Date.now();
  const cands = data
    .filter(m => m.isActive && !m.blacklisted && (!m.strikes || Number(m.strikes) === 0))
    .map(m => ({
      address: m.address,
      idleSec: m.lastJob?.at ? Math.floor((now - m.lastJob.at) / 1000) : 1e9,
      cap: m.calibration?.capGflopsPerSec || m.capGflopsPerSec || 0,
      phase: m.calibration?.phase || '?'
    }))
    .filter(m => m.phase === 'Active')
    .sort((a, b) => (b.idleSec - a.idleSec) || (b.cap - a.cap))
    .slice(0, 5);
  fs.writeFileSync('/root/flop-agent/miner-candidates.json', JSON.stringify(cands, null, 1));
  console.log(JSON.stringify(cands));
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
