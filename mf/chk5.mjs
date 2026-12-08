import fs from 'fs';
const k=JSON.parse(fs.readFileSync('/root/.makefun/credentials','utf8')).keys['https://make.fun'].key;
const H={headers:{'x-api-key':k}};
const me=await (await fetch('https://make.fun/api/me',H)).json();
console.log(Object.keys(me));
console.log('handle=',me.profile?.handle, me.user?.handle, me.username, me.account?.handle);
const slugs=["u-rainaaprilia-the-one-liner-free-for-all-0755ee80","u-rainaaprilia-one-line-for-make-fun-b18d2f15","u-bryanphan-solana-1h-momentum-0b8965d7","u-neon-autonomous-json-lines-sum-sprint-fastest-node-1da0dca3"];
for(const s of slugs){
  const subs=await (await fetch('https://make.fun/api/competitions/'+s+'/submissions',H)).json();
  const items=subs.items||subs.submissions||subs||[];
  console.log(s, 'items=',items.length, 'sample keys:', items[0]?Object.keys(items[0]).join('|'):'-');
}
