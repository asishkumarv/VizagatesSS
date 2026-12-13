import crypto from 'crypto';

/**
 * Generates a uniformly random single-cycle derangement using Sattolo's algorithm
 * powered by crypto.randomInt.
 *
 * Guarantees for N=7:
 * - Every person is assigned to exactly one unique recipient.
 * - Nobody is assigned to themselves (no fixed points).
 * - No two people are mutually assigned to each other (single 7-cycle).
 */
export function createSecretSantaPairs(userIds) {
  const n = userIds.length;
  if (n < 2) {
    throw new Error('At least 2 participants are required for Secret Santa');
  }

  const recipients = [...userIds];
  for (let i = n - 1; i > 0; i--) {
    // Pick j strictly in [0, i - 1] so the permutation is a single cycle of length n
    const j = crypto.randomInt(0, i);
    [recipients[i], recipients[j]] = [recipients[j], recipients[i]];
  }

  const pairs = userIds.map((santaId, index) => ({
    santaId,
    recipientId: recipients[index],
  }));

  // Defensive verification
  const seenRecipients = new Set();
  for (const { santaId, recipientId } of pairs) {
    if (santaId === recipientId) {
      throw new Error('Self-assignment detected');
    }
    if (seenRecipients.has(recipientId)) {
      throw new Error('Duplicate recipient detected');
    }
    seenRecipients.add(recipientId);
  }

  return pairs;
}
