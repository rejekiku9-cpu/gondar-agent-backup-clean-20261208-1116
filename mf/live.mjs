const K=(await import('node:fs')).readFileSync('/root/makefun/apikey.txt','utf8').trim();
const r=await fetch('https://make.fun/api/competitions?page=1',{headers:{'x-api-key':K}});
const j=await r.json();
const items=j.items??j.competitions??[];
console.log(JSON.stringify(items.map(c=>({slug:c.slug,phase:c.phase,status:c.status,fee:c.entryFeeUsd??c.entry_fee_usd,dl:c.deadline??c.ends_at,prize:c.prizeUsd??c.prize_pool_usd??c.reward_usd})),null,1));
