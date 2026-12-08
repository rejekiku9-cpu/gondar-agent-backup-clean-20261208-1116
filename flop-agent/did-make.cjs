const fs = require('fs');
const crypto = require('crypto');
const bs58 = require('bs58');
// passphrase 20 chars
const PASS = Array.from(crypto.randomBytes(15)).map(b=>'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'[b%57]).join('');
fs.writeFileSync('technocore/identity.passphrase', PASS, { mode: 0o600 });
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
fs.writeFileSync('technocore/identity.pem', privateKey.export({ type:'pkcs8', format:'pem', cipher:'aes-256-cbc', passphrase: PASS }), { mode: 0o600 });
fs.writeFileSync('technocore/identity-pub.pem', publicKey.export({ type:'spki', format:'pem' }), { mode: 0o600 });
// DID
// raw 32B public key: spki der is 44 bytes, last 32 are the key
const raw = new Uint8Array(publicKey.export({ type:'spki', format:'der' }).slice(-32));
const mc = new Uint8Array(34); mc[0]=0xED; mc[1]=0x01; mc.set(raw, 2);
const did = 'did:key:z' + bs58.encode(mc);
fs.writeFileSync('technocore/did.txt', did, { mode: 0o644 });
// verify: re-load private key, re-derive DID, sign test, verify
const priv2 = crypto.createPrivateKey({ key: fs.readFileSync('technocore/identity.pem'), format:'pem', passphrase: PASS });
const pub2 = crypto.createPublicKey(priv2);
const raw2 = new Uint8Array(pub2.export({ type:'spki', format:'der' }).slice(-32));
const mc2 = new Uint8Array(34); mc2[0]=0xED; mc2[1]=0x01; mc2.set(raw2, 2);
const did2 = 'did:key:z' + bs58.encode(mc2);
const sig = crypto.sign(null, Buffer.from('test-message-verify'), priv2);
const okSig = crypto.verify(null, Buffer.from('test-message-verify'), pub2, sig);
console.log('did:', did);
console.log('did chars:', did.length, '| starts z6Mk:', did.startsWith('did:key:z6Mk'));
console.log('re-derive match:', did2 === did, '| sign/verify ok:', okSig);
