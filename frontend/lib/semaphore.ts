import { Identity } from '@semaphore-protocol/identity';
import { Group } from '@semaphore-protocol/group';
import { generateProof } from '@semaphore-protocol/proof';

export function createIdentity(secret: string): Identity {
  return new Identity(secret);
}

export async function generateVoteProof(
  identity: Identity,
  groupMembers: bigint[],
  candidateIndex: number,
  contractAddress: string
): Promise<{
  nullifierHash: string;
  candidateIndex: number;
  proof: {
    a: [string, string];
    b: [[string, string], [string, string]];
    c: [string, string];
  };
}> {
  const group = new Group();
  for (const member of groupMembers) {
    group.addMember(member);
  }

  const scope = BigInt(contractAddress);
  const message = BigInt(candidateIndex);

  const semProof = await generateProof(identity, group, message, scope);

  // In Semaphore v4, nullifier and points are NumericStrings (decimal strings)
  // Convert to BigInt for hex formatting
  const nullifier = BigInt(semProof.nullifier);

  return {
    nullifierHash: '0x' + nullifier.toString(16),
    candidateIndex,
    proof: {
      a: [
        '0x' + BigInt(semProof.points[0]).toString(16),
        '0x' + BigInt(semProof.points[1]).toString(16),
      ],
      b: [
        [
          '0x' + BigInt(semProof.points[2]).toString(16),
          '0x' + BigInt(semProof.points[3]).toString(16),
        ],
        [
          '0x' + BigInt(semProof.points[4]).toString(16),
          '0x' + BigInt(semProof.points[5]).toString(16),
        ],
      ],
      c: [
        '0x' + BigInt(semProof.points[6]).toString(16),
        '0x' + BigInt(semProof.points[7]).toString(16),
      ],
    },
  };
}
