const K = (await import('node:fs')).readFileSync('/root/makefun/apikey.txt','utf8').trim();
const r = await fetch('https://make.fun/api/competitions', {headers:{'x-api-key':K}});
const j = await r.json();
const items = j.items ?? j.competitions ?? [];
const now = new Date();
for (const c of items) {
  const fee = c.entryFeeUsd ?? c.entry_fee_usd ?? null;
  const dl = c.deadline ?? c.ends_at ?? c.endsAt;
  const phase = c.phase ?? c.status;
  if (phase === 'resolved') continue;
  if (dl && new Date(dl) < now) continue;
  console.log(JSON.stringify({slug:c.slug, phase, fee, deadline:dl, title:c.title, prize:c.prizeUsd??c.prize_pool_usd??c.reward_usd, kind:c.harness?.kind??c.kind}));
}
