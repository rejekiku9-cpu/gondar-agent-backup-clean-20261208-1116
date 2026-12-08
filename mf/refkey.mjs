import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createKeyPairSignerFromBytes, generateKeyPairSigner, getBase58Decoder, getUtf8Encoder, signBytes, writeKeyPairSigner } from '@solana/kit';
const ORIGIN = 'https://make.fun';
const FILE = process.argv[2] || '/root/makefun/mf2-keypair.json';
const REF = process.argv[3] || 'xkb6089s';
const STATEMENT = "Create an API key for your make.fun account. No transaction, no fee.";
if (!process.argv[2]) await writeKeyPairSigner(await generateKeyPairSigner(true), FILE);
const signer = await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(readFileSync(FILE, 'utf8'))));
async function api(path, body) {
  const res = await fetch(ORIGIN + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok || !text) throw new Error(`${path}: HTTP ${res.status} ${text}`);
  return JSON.parse(text);
}
const { solana } = await api('/api/auth/methods');
const c = await api('/api/auth/siws/nonce', { walletAddress: signer.address });
const message = [`${c.domain} wants you to sign in with your Solana account:`, signer.address, '', STATEMENT, '',
  `URI: ${c.uri}`, 'Version: 1', `Chain ID: ${solana.chain_id}`, `Nonce: ${c.nonce}`, `Issued At: ${c.issuedAt}`, `Expiration Time: ${c.expirationTime}`].join('\n');
const signature = getBase58Decoder().decode(await signBytes(signer.keyPair.privateKey, getUtf8Encoder().encode(message)));
const key = await api('/api/auth/solana/key', { walletAddress: signer.address, message, signature, ref: REF });
console.log(JSON.stringify({ wallet: signer.address, handle: key.user.handle, ref: REF }));
// store creds under origin key "ref"
const CREDS = '/root/.makefun/credentials2.json';
let creds = { format: 'agent-fun/credentials/v1', default_origin: ORIGIN, keys: {} };
creds.keys[ORIGIN] = { key: key.key, expires_at: key.expires_at, wallet: signer.address, user_id: key.user.id, handle: key.user.handle, saved_at: new Date().toISOString(), keypair_file: resolve(FILE) };
mkdirSync('/root/.makefun', { recursive: true, mode: 0o700 });
const tmp = `${CREDS}.tmp-${process.pid}`; writeFileSync(tmp, `${JSON.stringify(creds, null, 2)}\n`, { mode: 0o600 }); renameSync(tmp, CREDS);
writeFileSync('/root/makefun/apikey.txt', key.key, { mode: 0o600 });
console.log('key saved to /root/makefun/apikey.txt (not printed)');
