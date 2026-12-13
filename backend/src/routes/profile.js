import express from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { blindHash, decryptJson, encryptJson, normalizePhone } from '../utils/crypto.js';
import { sanitizeAddresses } from '../utils/validation.js';

const router = express.Router();

router.put('/delivery', requireAuth, async (req, res) => {
  const { phone, altPhone, addresses } = req.body || {};

  const cleanPhone = normalizePhone(phone);
  if (cleanPhone.length < 7) {
    return res.status(400).json({ error: 'Please enter a valid primary phone number.' });
  }

  const addrResult = sanitizeAddresses(addresses);
  if (addrResult.error) {
    return res.status(400).json({ error: addrResult.error });
  }

  const newPhoneHash = blindHash(`phone:${cleanPhone}`);

  try {
    const existingRes = await pool.query(
      'SELECT id, phone_hash, encrypted_profile FROM users WHERE id = $1 LIMIT 1',
      [req.userId]
    );
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const row = existingRes.rows[0];
    if (newPhoneHash !== row.phone_hash) {
      const dupRes = await pool.query(
        'SELECT id FROM users WHERE phone_hash = $1 AND id <> $2 LIMIT 1',
        [newPhoneHash, req.userId]
      );
      if (dupRes.rows.length > 0) {
        return res.status(409).json({ error: 'Another friend is already using this phone number.' });
      }
    }

    const currentProfile = decryptJson(row.encrypted_profile);
    const updatedProfile = {
      ...currentProfile,
      phone: String(phone).trim(),
      altPhone: String(altPhone || '').trim(),
      addresses: addrResult.addresses,
    };

    const encryptedProfile = encryptJson(updatedProfile);
    await pool.query(
      `UPDATE users
       SET phone_hash = $1, encrypted_profile = $2, updated_at = NOW()
       WHERE id = $3`,
      [newPhoneHash, encryptedProfile, req.userId]
    );

    return res.json({
      message: 'Delivery details saved.',
      profile: updatedProfile,
    });
  } catch (err) {
    console.error('Update delivery error:', err);
    return res.status(500).json({ error: 'Failed to save delivery details.' });
  }
});

export default router;
