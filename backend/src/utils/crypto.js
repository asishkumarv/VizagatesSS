import crypto from 'crypto';

const KEY_HEX = process.env.DATA_ENCRYPTION_KEY || '';
const HASH_PEPPER = process.env.HASH_PEPPER || '';
const ASSIGNMENT_PEPPER = process.env.ASSIGNMENT_PEPPER || '';

function getEncryptionKey() {
  if (!/^[0-9a-fA-F]{64}$/.test(KEY_HEX)) {
    throw new Error('DATA_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).');
  }
  return Buffer.from(KEY_HEX, 'hex');
}

/**
 * Encrypts a UTF-8 string or JSON-serializable object with AES-256-GCM.
 * Returns "iv:authTag:ciphertext" in base64.
 */
export function encryptData(value, aad = '') {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  if (aad) {
    cipher.setAAD(Buffer.from(aad, 'utf8'));
  }
  const plaintext = typeof value === 'string' ? value : JSON.stringify(value);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypts a payload produced by encryptData.
 */
export function decryptData(payload, aad = '') {
  const key = getEncryptionKey();
  const parts = String(payload).split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'));
  if (aad) {
    decipher.setAAD(Buffer.from(aad, 'utf8'));
  }
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function encryptJson(obj, aad = '') {
  return encryptData(JSON.stringify(obj), aad);
}

export function decryptJson(payload, aad = '') {
  return JSON.parse(decryptData(payload, aad));
}

/**
 * Normalizes email or phone for deterministic blind-index lookup.
 */
export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  // Keep last 10 digits if country code was included, else all digits
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function blindHash(value) {
  if (!HASH_PEPPER) {
    throw new Error('HASH_PEPPER is required');
  }
  return crypto.createHmac('sha256', HASH_PEPPER).update(String(value)).digest('hex');
}

export function assignmentLookupHash(santaUserId) {
  if (!ASSIGNMENT_PEPPER) {
    throw new Error('ASSIGNMENT_PEPPER is required');
  }
  return crypto.createHmac('sha256', ASSIGNMENT_PEPPER).update(String(santaUserId)).digest('hex');
}

/**
 * Hashes a 4-digit PIN using scrypt with a random 16-byte salt.
 */
export function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(pin), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPin(pin, storedHash) {
  const [salt, expectedHex] = String(storedHash || '').split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(String(pin), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
