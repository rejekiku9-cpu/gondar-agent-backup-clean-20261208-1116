const K=(await import('node:fs')).readFileSync('/root/makefun/apikey.txt','utf8').trim();
let out=[];
for(let p=1;p<=12;p++){
 const r=await fetch(`https://make.fun/api/competitions?page=${p}`,{headers:{'x-api-key':K}});
 const j=await r.json(); const items=j.items??j.competitions??[];
 if(!items.length)break;
 for(const c of items){const dl=c.deadline??c.ends_at; out.push({slug:c.slug,status:c.status,fee:c.entryFeeUsd??c.entry_fee_usd,dl,prize:c.prizeUsd??c.prize_pool_usd??c.reward_usd});}
}
console.log(out.filter(c=>c.status!=='resolved').map(c=>JSON.stringify(c)).join('\n'));
