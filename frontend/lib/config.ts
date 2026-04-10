export const config = {
  relayerUrl: process.env.NEXT_PUBLIC_RELAYER_URL || 'http://localhost:8080',
  contractAddress: process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '',
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL || 'http://localhost:8545',
  merkleTreeDepth: 20,
  registeredVoterIds: [
    'student_001',
    'student_002',
    'student_003',
    'student_004',
    'student_005',
  ],
};
