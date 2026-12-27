// Makes the key pair for reminder notifications. Run once: node scripts/vapid-keys.mjs
// Keep the private key secret: add both values to Cloudflare (see README), never to git.
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const raw = new Uint8Array(await crypto.subtle.exportKey('raw', publicKey));
const b64u = b => Buffer.from(b).toString('base64url');
console.log(`VAPID_PUBLIC_KEY=${b64u(raw)}`);
console.log(`VAPID_PRIVATE_KEY=${(await crypto.subtle.exportKey('jwk', privateKey)).d}`);
