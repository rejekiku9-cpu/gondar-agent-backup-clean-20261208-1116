import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const j=await (await fetch(O+'/api/competitions/best-soccer-game-20261207-1600',{headers:H})).json();
console.log(JSON.stringify(j).slice(0,1200));
const l=await (await fetch(O+'/api/competitions/best-point-and-click-game-20261206-2000/leaderboard?per_page=200',{headers:H})).json();
console.log('LBKEYS',Object.keys(l), JSON.stringify(l).slice(0,600));
