import express from 'express';
import { pool } from '../config/db.js';
import { GROUP_SIZE } from '../config/constants.js';
import { requireAuth } from '../middleware/auth.js';
import { assignmentLookupHash, decryptData, decryptJson } from '../utils/crypto.js';

const router = express.Router();

// Public status for landing & auth pages
router.get('/status', async (_req, res) => {
  try {
    const usersRes = await pool.query('SELECT COUNT(*)::int AS count FROM users');
    const assignRes = await pool.query('SELECT COUNT(*)::int AS count FROM assignments');
    return res.json({
      joinedCount: usersRes.rows[0].count,
      totalNeeded: GROUP_SIZE,
      isDrawn: assignRes.rows[0].count >= GROUP_SIZE,
    });
  } catch (err) {
    console.error('Status error:', err);
    return res.status(500).json({ error: 'Failed to load circle status.' });
  }
});

// Authenticated dashboard: shows circle members, user's own details, and ONLY their assigned recipient
router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const usersRes = await pool.query(
      'SELECT id, encrypted_profile, created_at FROM users ORDER BY created_at ASC'
    );
    const assignCountRes = await pool.query('SELECT COUNT(*)::int AS count FROM assignments');
    const isDrawn = assignCountRes.rows[0].count >= GROUP_SIZE;

    let me = null;
    const circleMembers = [];

    for (const row of usersRes.rows) {
      const profile = decryptJson(row.encrypted_profile);
      const isMe = row.id === req.userId;
      circleMembers.push({
        id: row.id,
        name: profile.name,
        isMe,
      });
      if (isMe) {
        me = {
          id: row.id,
          ...profile,
        };
      }
    }

    if (!me) {
      return res.status(401).json({ error: 'User no longer exists.' });
    }

    let assignment = null;
    if (isDrawn) {
      const santaHash = assignmentLookupHash(req.userId);
      const assignRes = await pool.query(
        'SELECT encrypted_recipient_id FROM assignments WHERE santa_lookup_hash = $1 LIMIT 1',
        [santaHash]
      );
      if (assignRes.rows.length > 0) {
        const recipientId = decryptData(assignRes.rows[0].encrypted_recipient_id, req.userId);
        const recRes = await pool.query(
          'SELECT encrypted_profile FROM users WHERE id = $1 LIMIT 1',
          [recipientId]
        );
        if (recRes.rows.length > 0) {
          const recProfile = decryptJson(recRes.rows[0].encrypted_profile);
          assignment = {
            name: recProfile.name,
            phone: recProfile.phone,
            altPhone: recProfile.altPhone || '',
            addresses: recProfile.addresses || [],
          };
        }
      }
    }

    return res.json({
      joinedCount: usersRes.rows.length,
      totalNeeded: GROUP_SIZE,
      isDrawn,
      me,
      circleMembers,
      assignment,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ error: 'Failed to load dashboard.' });
  }
});

export default router;
