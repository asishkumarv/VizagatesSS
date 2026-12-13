import { MAX_ADDRESSES } from '../config/constants.js';

export function sanitizeAddresses(rawAddresses) {
  if (!Array.isArray(rawAddresses) || rawAddresses.length === 0) {
    return { error: 'At least one delivery address is required.' };
  }
  if (rawAddresses.length > MAX_ADDRESSES) {
    return { error: `You can add at most ${MAX_ADDRESSES} addresses.` };
  }

  const cleaned = rawAddresses.map((item, idx) => ({
    label: String(item?.label || (idx === 0 ? 'Home' : `Address ${idx + 1}`)).trim().slice(0, 60),
    address: String(item?.address || '').trim().slice(0, 500),
    locationLink: String(item?.locationLink || '').trim().slice(0, 500),
    preferredDateTime: String(item?.preferredDateTime || '').trim().slice(0, 200),
    notes: String(item?.notes || '').trim().slice(0, 400),
  }));

  if (!cleaned[0].address) {
    return { error: 'Primary address is required.' };
  }

  return { addresses: cleaned };
}
