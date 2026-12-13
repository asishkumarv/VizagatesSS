import 'dotenv/config';
import assert from 'node:assert/strict';
import express from 'express';
import { initDatabase, pool } from '../src/config/db.js';
import authRoutes from '../src/routes/auth.js';
import circleRoutes from '../src/routes/circle.js';
import profileRoutes from '../src/routes/profile.js';

const app = express();
app.use(express.json());
app.get('/health', async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});
app.use('/api/auth', authRoutes);
app.use('/api/circle', circleRoutes);
app.use('/api/profile', profileRoutes);

async function req(baseUrl, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function runE2E() {
  await initDatabase();
  await pool.query('TRUNCATE TABLE assignments, users');

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const health = await req(baseUrl, '/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const tokens = [];
    for (let i = 1; i <= 7; i++) {
      const r = await req(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          name: `Friend ${i}`,
          email: `friend${i}@vizagates.test`,
          phone: `987654321${i}`,
          altPhone: `912345678${i}`,
          pin: `100${i}`,
          addresses: [
            {
              label: 'Home',
              address: `${i}01 Beach Road, Vizag`,
              locationLink: `https://maps.app.goo.gl/home${i}`,
              preferredDateTime: '24 Dec, 6-8 PM',
              notes: `Call Friend ${i}`,
            },
            {
              label: 'Work',
              address: `Tech Park ${i}, Vizag`,
              locationLink: `https://maps.app.goo.gl/work${i}`,
              preferredDateTime: '25 Dec, 11 AM',
              notes: 'Reception desk',
            },
          ],
        },
      });
      assert.equal(r.status, 201, `Register friend ${i} failed: ${JSON.stringify(r.data)}`);
      assert.equal(r.data.drawTriggered, i === 7);
      tokens.push(r.data.token);
    }

    // 8th friend must be blocked
    const eighth = await req(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Friend 8',
        email: 'friend8@vizagates.test',
        phone: '9876543218',
        pin: '1008',
        addresses: [{ label: 'Home', address: '801 Beach Rd' }],
      },
    });
    assert.equal(eighth.status, 403);

    // Inspect raw DB rows to ensure zero plaintext leaks
    const rawUsers = await pool.query('SELECT * FROM users');
    const rawAssign = await pool.query('SELECT * FROM assignments');
    const dbDump = JSON.stringify({ users: rawUsers.rows, assignments: rawAssign.rows });
    assert.ok(!dbDump.includes('Friend 1'), 'Name leaked in DB');
    assert.ok(!dbDump.includes('friend1@vizagates.test'), 'Email leaked in DB');
    assert.ok(!dbDump.includes('9876543211'), 'Phone leaked in DB');
    assert.ok(!dbDump.includes('Beach Road'), 'Address leaked in DB');

    // Verify each of the 7 friends got 1 unique recipient (not themselves)
    const assignedRecipients = [];
    for (let i = 0; i < 7; i++) {
      const dash = await req(baseUrl, '/api/circle/dashboard', { token: tokens[i] });
      assert.equal(dash.status, 200);
      assert.equal(dash.data.isDrawn, true);
      assert.ok(dash.data.assignment, 'Assignment missing');
      assert.notEqual(dash.data.assignment.name, `Friend ${i + 1}`, 'Assigned to self!');
      assert.equal(dash.data.assignment.addresses.length, 2);
      assignedRecipients.push(dash.data.assignment.name);
    }
    assert.equal(new Set(assignedRecipients).size, 7, 'Recipients are not unique!');

    // Verify login by phone and email
    const loginEmail = await req(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { emailOrPhone: 'friend1@vizagates.test', pin: '1001' },
    });
    assert.equal(loginEmail.status, 200);

    const loginPhone = await req(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { emailOrPhone: '9876543211', pin: '1001' },
    });
    assert.equal(loginPhone.status, 200);

    // Verify delivery update reflects for Santa
    const upd = await req(baseUrl, '/api/profile/delivery', {
      method: 'PUT',
      token: tokens[0],
      body: {
        phone: '9999999991',
        altPhone: '8888888881',
        addresses: [
          {
            label: 'Home',
            address: 'Updated Vizag Address',
            locationLink: 'https://maps.app.goo.gl/updated',
            preferredDateTime: '26 Dec, 5 PM',
            notes: 'Updated note',
          },
        ],
      },
    });
    assert.equal(upd.status, 200);

    // Find Friend 1's Santa and confirm they see the updated address
    let santaSawUpdate = false;
    for (let i = 1; i < 7; i++) {
      const dash = await req(baseUrl, '/api/circle/dashboard', { token: tokens[i] });
      if (dash.data.assignment.name === 'Friend 1') {
        assert.equal(dash.data.assignment.phone, '9999999991');
        assert.equal(dash.data.assignment.addresses[0].address, 'Updated Vizag Address');
        santaSawUpdate = true;
      }
    }
    assert.ok(santaSawUpdate, 'Santa did not see updated delivery details');

    console.log('E2E verification passed! Cleaning up test data...');
    await pool.query('TRUNCATE TABLE assignments, users');
    console.log('Database reset to 0 of 7 for production use.');
  } finally {
    server.close();
    await pool.end();
  }
}

runE2E().catch((err) => {
  console.error('E2E failed:', err);
  process.exit(1);
});
