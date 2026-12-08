import { readFileSync } from 'node:fs';
import { createKeyPairSignerFromBytes } from '@solana/kit';
const K = JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys['https://make.fun'].key;
const signer = await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(readFileSync('/root/makefun/makefun-keypair.json','utf8'))));
console.log('wallet:', signer.address);
const r = await fetch('https://make.fun/api/claims', { headers: { 'x-api-key': K } });
const t = await r.text();
console.log(r.status, t.slice(0,2000));
