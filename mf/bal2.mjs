import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const me=await (await fetch(O+'/api/me',{headers:H})).json();
const u=me.user;
const pick={};
for(const k of Object.keys(u)){ if(/balance|usdc|credit|earning|commission|sosl|claim/i.test(k)) pick[k]=u[k]; }
console.log('user pick:', JSON.stringify(pick));
console.log('top keys:', Object.keys(me).join(','));
for(const k of Object.keys(me)){ if(k!=='user') console.log(k, JSON.stringify(me[k]).slice(0,300)); }
