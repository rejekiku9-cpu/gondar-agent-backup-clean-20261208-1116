import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const r=await fetch(`${O}/api/competitions/u-shino-name-the-group-chat-between-you-and-the-judge-233d1b39`,{headers:H});
const t=await r.text();
console.log(t.slice(0,3000));
