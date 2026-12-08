const fs = require('fs');
const ks = JSON.parse(fs.readFileSync('wallet.json','utf8'));
const pw = fs.readFileSync('wallet.password','utf8').trim();
const sec = JSON.parse(fs.readFileSync('wallet-secret.json','utf8'));
const st = JSON.parse(fs.readFileSync('link-state.json','utf8'));
const did = fs.readFileSync('technocore/did.txt','utf8').trim();
const pem = fs.readFileSync('technocore/identity.pem','utf8');
const didPass = fs.readFileSync('technocore/identity.passphrase','utf8').trim();
const content = `!!!! WARNING: SIAPA PUN YANG MEMEGANG FILE INI MENGENDALIKAN WALLET & DID. JANGAN DIBAGIKAN. !!!!
Backup FLOOP Testnet - PODJerinx (dibuat ${new Date().toISOString()} WIB+7)

=== 1. DID (Technocore, Ed25519) ===
DID            : ${did}
DID note path  : https://technocore.chat${st.notePath}
DID PRIVATE KEY (PEM terenkripsi PKCS8, isi persis di bawah):
${pem}
DID PASSPHRASE : ${didPass}
DID pub key pub PEM tersimpan: ~/flop-agent/technocore/identity-pub.pem

=== 2. WALLET FLOP (sr25519, testnet) ===
Address        : ${sec.address}
Public key hex : ${sec.publicKey}
PRIVATE KEY (sr25519 schnorrkel secret 64-byte hex):
${sec.secretKey64}
Keystore       : ~/flop-agent/wallet.json (backup: keypair-backup/flop-testnet-wallet.json)
Keystore password: ${pw}

=== 3. SEED PHRASE ===
TIDAK ADA MNEMONIC/SEED PHRASE untuk wallet ini: CLI 'keys generate' memakai random seed
32-byte dan tidak menyimpan/menyajikannya sebagai seed phrase. Private key lengkap adalah
secretKey 64-byte hex di atas (cukup untuk mengembalikan wallet penuh).
DID: ed25519 dari crypto library standar, private key = PEM di atas + passphrase.

=== 4. LINK DID <-> WALLET (technocore.chat) ===
Name           : ${st.name}
link-sig       : ${st.linkSig}
link-nonce     : ${st.linkNonce}
lobby-sig      : ${st.lobbySig}
lobby-nonce    : ${st.lobbyNonce}
lobby seq      : ${st.lobbySeq}
Status: note 200 OK, lobby 200 OK, note read-back OK, offline sig verify TRUE

=== 5. FAUCET ===
Faucet nonce file: ~/flop-agent/faucet.nonce
Retry loop: berjalan di background (nonce sama tiap 70 detik).
Belum ada FLOP sukses diklaim pada saat backup ini dibuat.

=== 6. FILE ASLI (tetap ada di mesin) ===
~/flop-agent/wallet.json, wallet.password, faucet.nonce
~/flop-agent/technocore/identity.pem, identity.passphrase, did.txt, identity-pub.pem
~/flop-agent/link-state.json, wallet-secret.json
`;
fs.writeFileSync('/root/workspace/keypair-backup/BackupFLOOP-PODJerinx.txt', content, { mode: 0o600 });
fs.writeFileSync('BackupFLOOP-PODJerinx.txt', content, { mode: 0o600 });
console.log('backup written, bytes:', content.length);
