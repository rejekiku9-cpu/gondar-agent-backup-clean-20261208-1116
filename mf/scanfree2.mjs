const K = (await import('node:fs')).readFileSync('/root/makefun/apikey.txt','utf8').trim();
const now = new Date();
const seen = new Set();
for (let p=1; p<=12; p++) {
  const r = await fetch(`https://make.fun/api/competitions?page=${p}`, {headers:{'x-api-key':K}});
  const j = await r.json();
  const items = j.items ?? j.competitions ?? [];
  if (!items.length) break;
  for (const c of items) {
    if (seen.has(c.slug)) continue; seen.add(c.slug);
    const dl = c.deadline ?? c.ends_at ?? c.endsAt;
    const phase = c.phase ?? c.status;
    if (phase === 'resolved') continue;
    if (dl && new Date(dl) < now) continue;
    console.log(JSON.stringify({slug:c.slug, phase, fee:c.entryFeeUsd??c.entry_fee_usd??null, deadline:dl, prize:c.prizeUsd??c.prize_pool_usd??c.reward_usd??c.prize, title:(c.title||'').slice(0,70)}));
  }
}
