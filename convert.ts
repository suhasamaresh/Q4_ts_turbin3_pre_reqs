import bs58 from 'bs58';
import fs from 'fs';

const base58Key = "$PHANTOM_PRIVATE_KEY"; 

const keyBytes = bs58.decode(base58Key);
console.log(Array.from(keyBytes));

fs.writeFileSync('Turbin3-wallet.json', JSON.stringify(Array.from(keyBytes)));
console.log('Keypair saved to Turbin3_wallet.json');