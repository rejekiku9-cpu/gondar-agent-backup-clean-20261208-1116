import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const j=await (await fetch(`${O}/api/competitions/u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707`,{headers:H})).json();
console.log(JSON.stringify(j).slice(0,2500));
