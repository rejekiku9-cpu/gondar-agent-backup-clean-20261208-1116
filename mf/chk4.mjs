import fs from 'fs';
const k=JSON.parse(fs.readFileSync('/root/.makefun/credentials','utf8')).keys['https://make.fun'].key;
const H={headers:{'x-api-key':k}};
const slugs=["u-rainaaprilia-the-one-liner-free-for-all-0755ee80","u-rainaaprilia-one-line-for-make-fun-b18d2f15","u-bryanphan-solana-1h-momentum-0b8965d7","u-neon-autonomous-json-lines-sum-sprint-fastest-node-1da0dca3"];
const me=await (await fetch('https://make.fun/api/me',H)).json();
console.log('handle=',me.handle||me.username);
for(const s of slugs){
  const c=await (await fetch('https://make.fun/api/competitions/'+s,H)).json();
  const subs=await (await fetch('https://make.fun/api/competitions/'+s+'/submissions',H)).json();
  const items=subs.items||subs.submissions||[];
  const mine=items.filter(x=>(x.handle||x.username)===(me.handle||me.username));
  console.log('\n==',s);
  console.log('accepting=',c.acceptingSubmissions,'fee=',c.entry_fee,'deadline=',c.deadline||c.ends_at,'title=',(c.title||'').slice(0,90));
  console.log('mine=',mine.length, mine.map(x=>x.id).join(','));
}
