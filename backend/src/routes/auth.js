import express from 'express';
import { pool } from '../config/db.js';
import { GROUP_SIZE } from '../config/constants.js';
import {
  assignmentLookupHash,
  blindHash,
  encryptData,
  encryptJson,
  hashPin,
  normalizeEmail,
  normalizePhone,
  verifyPin,
} from '../utils/crypto.js';
import { createSecretSantaPairs } from '../utils/draw.js';
import { signAuthToken } from '../middleware/auth.js';
import { sanitizeAddresses } from '../utils/validation.js';

const router = express.Router();

router.post('/register', async (req, res) => {
  const { name, email, phone, altPhone, pin, addresses } = req.body || {};

  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  const cleanPhone = normalizePhone(phone);
  const cleanAltPhone = String(altPhone || '').trim();
  const cleanPin = String(pin || '').trim();

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (cleanPhone.length < 7) {
    return res.status(400).json({ error: 'Please enter a valid phone number.' });
  }
  if (!/^\d{4}$/.test(cleanPin)) {
    return res.status(400).json({ error: 'PIN must be exactly 4 digits.' });
  }

  const addrResult = sanitizeAddresses(addresses);
  if (addrResult.error) {
    return res.status(400).json({ error: addrResult.error });
  }

  const emailHash = blindHash(`email:${cleanEmail}`);
  const phoneHash = blindHash(`phone:${cleanPhone}`);
  const pinHash = hashPin(cleanPin);

  const profilePayload = {
    name: cleanName,
    email: cleanEmail,
    phone: String(phone).trim(),
    altPhone: cleanAltPhone,
    addresses: addrResult.addresses,
  };

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialize registration + 7th-person draw to prevent race conditions
    await client.query('SELECT pg_advisory_xact_lock(777777)');

    const countRes = await client.query('SELECT COUNT(*)::int AS count FROM users');
    if (countRes.rows[0].count >= GROUP_SIZE) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        error: `All ${GROUP_SIZE} places in the circle are already taken.`,
      });
    }

    const dupRes = await client.query(
      'SELECT id FROM users WHERE email_hash = $1 OR phone_hash = $2 LIMIT 1',
      [emailHash, phoneHash]
    );
    if (dupRes.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: 'An account with this email or phone number already exists. Please sign in instead.',
      });
    }

    const encryptedProfile = encryptJson(profilePayload);
    const insertRes = await client.query(
      `INSERT INTO users (email_hash, phone_hash, pin_hash, encrypted_profile)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [emailHash, phoneHash, pinHash, encryptedProfile]
    );
    const newUserId = insertRes.rows[0].id;

    // Check if the 7th friend just joined -> run automatic Secret Santa draw
    const allUsersRes = await client.query('SELECT id FROM users ORDER BY created_at ASC');
    let drawTriggered = false;
    if (allUsersRes.rows.length === GROUP_SIZE) {
      const existingAssignments = await client.query('SELECT COUNT(*)::int AS count FROM assignments');
      if (existingAssignments.rows[0].count === 0) {
        const userIds = allUsersRes.rows.map((r) => r.id);
        const pairs = createSecretSantaPairs(userIds);
        for (const { santaId, recipientId } of pairs) {
          const santaHash = assignmentLookupHash(santaId);
          const encryptedRecipient = encryptData(recipientId, santaId);
          await client.query(
            `INSERT INTO assignments (santa_lookup_hash, encrypted_recipient_id)
             VALUES ($1, $2)`,
            [santaHash, encryptedRecipient]
          );
        }
        drawTriggered = true;
      }
    }

    await client.query('COMMIT');
    const token = signAuthToken(newUserId);
    return res.status(201).json({
      token,
      drawTriggered,
      joinedCount: allUsersRes.rows.length,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Unable to create account right now.' });
  } finally {
    client.release();
  }
});

router.post('/login', async (req, res) => {
  const { emailOrPhone, pin } = req.body || {};
  const rawIdentifier = String(emailOrPhone || '').trim();
  const cleanPin = String(pin || '').trim();

  if (!rawIdentifier || !/^\d{4}$/.test(cleanPin)) {
    return res.status(400).json({ error: 'Enter your email or phone number and 4-digit PIN.' });
  }

  const emailHash = blindHash(`email:${normalizeEmail(rawIdentifier)}`);
  const phoneHash = blindHash(`phone:${normalizePhone(rawIdentifier)}`);

  try {
    const result = await pool.query(
      'SELECT id, pin_hash FROM users WHERE email_hash = $1 OR phone_hash = $2 LIMIT 1',
      [emailHash, phoneHash]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email/phone or PIN.' });
    }

    const user = result.rows[0];
    if (!verifyPin(cleanPin, user.pin_hash)) {
      return res.status(401).json({ error: 'Invalid email/phone or PIN.' });
    }

    const token = signAuthToken(user.id);
    return res.json({ token });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

export default router;
