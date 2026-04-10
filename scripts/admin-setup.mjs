/**
 * admin-setup.mjs
 *
 * Bootstraps the election by:
 *   1. Deriving Semaphore identity commitments from the registered voter IDs
 *      (using the same algorithm as the frontend, so the proofs will match).
 *   2. POSTing those commitments to the relayer's /admin/setup endpoint, which
 *      computes the Merkle root and writes it to the smart contract.
 *
 * Run via Docker Compose (see docker-compose.yml) or manually:
 *   node admin-setup.mjs
 */

import { Identity } from '@semaphore-protocol/identity';

// These voter IDs must match config.registeredVoterIds in frontend/lib/config.ts
const VOTER_IDS = [
  'student_001',
  'student_002',
  'student_003',
  'student_004',
  'student_005',
];

const RELAYER_URL = process.env.RELAYER_URL || 'http://relayer:8080';
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'change-me-in-production';

console.log('=== ZKBVS Admin Setup ===');
console.log(`Relayer: ${RELAYER_URL}`);
console.log(`Voters:  ${VOTER_IDS.length}`);

// Generate deterministic Semaphore identity commitments from voter IDs.
// The Identity constructor creates the same commitment for the same input string,
// so the frontend and this script always agree on the group membership.
const commitments = VOTER_IDS.map((id) => {
  const identity = new Identity(id);
  return '0x' + identity.commitment.toString(16);
});

console.log('\nGenerated identity commitments:');
VOTER_IDS.forEach((id, i) => console.log(`  ${id}: ${commitments[i]}`));

console.log('\nSending commitments to relayer...');

try {
  const response = await fetch(`${RELAYER_URL}/admin/setup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Secret': ADMIN_SECRET,
    },
    body: JSON.stringify({ commitments }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error('\n❌ Setup failed:', JSON.stringify(data, null, 2));
    process.exit(1);
  }

  console.log('\n✅ Election setup complete!');
  console.log(`   Merkle root: ${data.merkleRoot}`);
  console.log(`   Transaction: ${data.txHash}`);
  console.log('\nVoters can now cast ballots using IDs:', VOTER_IDS.join(', '));
} catch (err) {
  console.error('\n❌ Failed to reach relayer:', err.message);
  console.error('   Is the relayer running at', RELAYER_URL, '?');
  process.exit(1);
}
