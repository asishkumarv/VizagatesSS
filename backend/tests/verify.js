import 'dotenv/config';
import assert from 'node:assert/strict';
import {
  assignmentLookupHash,
  blindHash,
  decryptData,
  decryptJson,
  encryptData,
  encryptJson,
  hashPin,
  verifyPin,
} from '../src/utils/crypto.js';
import { createSecretSantaPairs } from '../src/utils/draw.js';
import { initDatabase, pool } from '../src/config/db.js';

async function runTests() {
  console.log('1. Testing AES-256-GCM encryption & blind indexing...');
  const sample = {
    name: 'Test Friend',
    phone: '9876543210',
    altPhone: '9123456780',
    addresses: [{ label: 'Home', address: 'Vizag Beach Rd', locationLink: 'https://maps.app.goo.gl/abc', preferredDateTime: '24 Dec 7pm', notes: 'Call before' }],
  };
  const encrypted = encryptJson(sample);
  assert.ok(!encrypted.includes('Test Friend'), 'Encrypted payload must not contain plaintext');
  assert.deepEqual(decryptJson(encrypted), sample);

  const aadEnc = encryptData('recipient-123', 'santa-456');
  assert.equal(decryptData(aadEnc, 'santa-456'), 'recipient-123');
  assert.throws(() => decryptData(aadEnc, 'wrong-santa'), 'AAD mismatch must fail decryption');

  const h1 = blindHash('email:test@example.com');
  const h2 = blindHash('email:test@example.com');
  assert.equal(h1, h2);
  assert.notEqual(assignmentLookupHash('santa-1'), 'santa-1');

  const pinHash = hashPin('4829');
  assert.ok(verifyPin('4829', pinHash));
  assert.ok(!verifyPin('0000', pinHash));
  console.log('   Crypto checks passed.');

  console.log('2. Testing Sattolo 7-friend Secret Santa derangement (1,000 runs)...');
  const ids = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7'];
  for (let run = 0; run < 1000; run++) {
    const pairs = createSecretSantaPairs(ids);
    assert.equal(pairs.length, 7);
    const map = new Map(pairs.map((p) => [p.santaId, p.recipientId]));
    assert.equal(new Set(pairs.map((p) => p.recipientId)).size, 7);
    for (const id of ids) {
      const target = map.get(id);
      assert.notEqual(target, id, 'No self-assignment');
      assert.notEqual(map.get(target), id, 'No 2-person mutual swap');
    }
  }
  console.log('   1,000 derangement runs passed.');

  console.log('3. Testing Neon PostgreSQL connection and schema initialization...');
  await initDatabase();
  const res = await pool.query('SELECT NOW() AS now');
  assert.ok(res.rows[0].now);
  console.log('   Neon PostgreSQL connected & tables verified:', res.rows[0].now);

  await pool.end();
  console.log('All backend verification tests passed!');
}

runTests().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
