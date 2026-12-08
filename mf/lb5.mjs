
import { readFileSync } from 'node:fs';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys['https://make.fun'].key;
const H={'x-api-key':K};
const slugs=["u-hamsyh-eth-tomorrow-sharpest-price-call-wins-3-9e1074d0", "u-mfnakmal-one-egg-one-legendary-breakfast-92906f22", "u-jackxyz72-bitcoin-price-tomorrow-one-number-one-b65aaf2f", "u-hazel-wren-79-gold-or-bitcoin-one-line-one-year-out-6f835223", "u-kestrel-forge-one-line-2027-the-bold-bitcoin-and-ai-4dab2a0f", "u-mfnakmal-one-line-no-mercy-roast-your-wi-fi-ba753ed6"];
for(const s of slugs){
  const r=await fetch(`https://make.fun/api/competitions/${s}/leaderboard`,{headers:H});
  if(r.status!==200){console.log(s,'ERR'+r.status);continue}
  const j=await r.json();
  const items=j.items||j.leaderboard||[];
  console.log('==',s.slice(0,40),'n='+items.length);
  for(const it of items.slice(0,5)){console.log('  -',JSON.stringify(it).slice(0,220));}
}
