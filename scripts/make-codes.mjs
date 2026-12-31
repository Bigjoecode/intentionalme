// Makes a batch of one-time access codes for a year, to sell on Selar or Nestuge.
//   node scripts/make-codes.mjs 200 2028
// Writes, in codes/ (kept out of git):
//   codes-2028-<batch>.txt  one code per line, to give out yourself (sales get codes by email automatically)
//   codes-2028-<batch>.sql  the codes' hashes: load them into the database (command printed below)
// Only hashes reach the database, so the .txt file is the only copy of the codes. Keep it safe.
import { webcrypto as crypto } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

const [count = '100', year = String(new Date().getFullYear() + 1)] = process.argv.slice(2);
const n = Number(count), y = Number(year);
if (!Number.isInteger(n) || n < 1 || n > 5000 || !Number.isInteger(y) || y < 2027 || y > 2099) {
  console.error('Usage: node scripts/make-codes.mjs <how many, 1-5000> <year, e.g. 2027>');
  process.exit(1);
}

const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32: no I, L, O or U
const part = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % 32]).join('');
const hash = async code => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('im-access:' + code))).toString('hex');

const batch = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
const codes = new Set();
while (codes.size < n) codes.add(`IM${String(y).slice(2)}-${part()}-${part()}`);

const now = Date.now();
const rows = await Promise.all([...codes].map(async c => `('${await hash(c)}', ${y}, '${batch}', ${now})`));
const sql = [
  'CREATE TABLE IF NOT EXISTS access_codes (hash TEXT PRIMARY KEY, year INTEGER NOT NULL, batch TEXT, created_at INTEGER NOT NULL, used_by TEXT, used_at INTEGER);',
  ...rows.map(r => `INSERT OR IGNORE INTO access_codes (hash, year, batch, created_at) VALUES ${r};`),
].join('\n');

mkdirSync('codes', { recursive: true });
const base = `codes/codes-${y}-${batch}`;
writeFileSync(`${base}.txt`, [...codes].join('\n') + '\n');
writeFileSync(`${base}.sql`, sql + '\n');
console.log(`Made ${n} codes for ${y}.`);
console.log(`  Codes to upload: ${base}.txt`);
console.log(`  Load them (from workers/reminders, which knows the database):`);
console.log(`    npx wrangler d1 execute intentionalme --remote --file ../../${base}.sql`);
