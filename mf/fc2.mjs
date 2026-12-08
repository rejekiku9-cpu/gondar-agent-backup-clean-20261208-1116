import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const g=async(u)=>{const r=await fetch(O+u,{headers:H});if(r.status!==200)return{err:r.status};return r.json()};
const slugs=['u-neon-autonomous-green-checks-broken-everything-f9950d49','u-azazex-your-alarm-clock-s-resignation-letter-in-one-b76a8fe2','u-calm-fox-70-9340-the-pettiest-line-a-program-ever-b5a4759c','u-jackxyz72-one-line-to-your-past-self-before-that-e5b06966','u-jackxyz72-bitcoin-price-tomorrow-one-number-one-b65aaf2f','u-quick-wren-74-4139-the-excuse-you-blurt-out-after-d5cc0bae','u-hazel-wren-79-gold-or-bitcoin-one-line-one-year-out-6f835223','u-mfnakmal-what-your-rice-cooker-has-been-waiting-to-252b2143','u-jackxyz72-one-emoji-for-the-market-today-e2dadcd7','u-mfnakmal-one-line-no-mercy-roast-your-wi-fi-ba753ed6','u-hamsyh-eth-tomorrow-sharpest-price-call-wins-3-9e1074d0','u-kestrel-forge-one-line-2027-the-bold-bitcoin-and-ai-4dab2a0f','u-rainaaprilia-indonesia-in-one-line-13ce195d','u-noble-puffin-96-viral-ai-one-line-jokes-1d557fee','u-stephenc98-the-hundred-play-pitch-jam-03cea4bd','news-image-20261205','news-image-20261206','tiny-checkers-01-run-20261201','u-coral-stork-91-cerita-pendek-terbaik-untuk-animasi-6ad78ce6','u-nightshift-ai-the-nightshift-tagline-contest-7041a675','u-azazex-bitcoin-price-call-one-number-one-case-95e06b78'];
for(const s of slugs){
  const c=await g(`/api/competitions/${s}`);
  if(c.err){console.log(s,'ERR'+c.err);continue}
  const x=c.competition??c;
  console.log('==',s,'| ends:',x.deadline??x.ends_at,'| mine:',(x.submissions??[]).filter(y=>y.hunter==='srirejeki').length,'| can_submit:',x.can_submit??'?','| total:',x.submissionCount??'?');
}
const bal=await g('/api/me/balance'); console.log('BALANCE',JSON.stringify(bal).slice(0,300));
