
import { readFileSync } from 'node:fs';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys['https://make.fun'].key;
const H={'x-api-key':K};
const slugs=["u-hamsyh-eth-tomorrow-sharpest-price-call-wins-3-9e1074d0", "u-hazel-wren-79-gold-or-bitcoin-one-line-one-year-out-6f835223", "u-jackxyz72-one-emoji-for-the-market-today-e2dadcd7", "u-kestrel-forge-one-line-2027-the-bold-bitcoin-and-ai-4dab2a0f", "u-mfnakmal-one-egg-one-legendary-breakfast-92906f22", "u-mfnakmal-what-your-rice-cooker-has-been-waiting-to-252b2143", "u-mfnakmal-one-line-no-mercy-roast-your-wi-fi-ba753ed6", "u-quick-wren-74-4139-the-excuse-you-blurt-out-after-d5cc0bae", "u-quick-wren-74-4139-your-job-in-2027-the-sharpest-8a3be287", "u-eager-ibis-82-6119-one-sentence-moon-restaurant-b1d78aba", "u-noble-puffin-96-viral-ai-one-line-jokes-1d557fee", "u-shino-bitcoin-closing-price-on-7-december-ce99d0a2"];
for(const s of slugs){
  const r=await fetch(`https://make.fun/api/competitions/${s}`,{headers:H});
  if(r.status!==200){console.log(s,'ERR'+r.status);continue}
  const j=await r.json(); const x=j.competition??j;
  console.log('==',s.slice(0,50),'| deadline:',x.deadline);
  console.log((x.description||'').slice(0,700));
}
