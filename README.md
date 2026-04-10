# 🔐 Zero-Knowledge Blockchain Voting System (ZKBVS)

A complete anonymous voting system powered by zero-knowledge proofs (Semaphore Protocol), Ethereum smart contracts, and a Go relayer. Voters prove their eligibility without revealing their identity.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        [Browser]                             │
│              generates ZK Proof locally                      │
│                  (Semaphore v4)                              │
└─────────────────┬───────────────────────────────────────────┘
                  │ POST /vote (proof + nullifier)
                  ▼
┌─────────────────────────────────────────────────────────────┐
│            [Next.js Frontend :3000]                          │
│   - Semaphore Identity Generation                           │
│   - Zero-Knowledge Proof Creation                           │
│   - Real-time Results Dashboard                             │
└─────────────────┬───────────────────────────────────────────┘
                  │ POST /vote, GET /results
                  ▼
┌─────────────────────────────────────────────────────────────┐
│              [Go Relayer :8080]                              │
│   - Gas-less voting (pays gas for users)                    │
│   - Request validation                                       │
│   - Transaction signing & submission                         │
└─────────────────┬───────────────────────────────────────────┘
                  │ Ethereum JSON-RPC
                  ▼
┌─────────────────────────────────────────────────────────────┐
│           [Anvil Local Node :8545]                           │
│              Local Ethereum testnet                          │
└─────────────────┬───────────────────────────────────────────┘
                  │ executes smart contract
                  ▼
┌─────────────────────────────────────────────────────────────┐
│            [Voting.sol Smart Contract]                       │
│   1. Verifies ZK proof (Groth16)                            │
│   2. Checks nullifier (prevents double voting)              │
│   3. Increments vote tally                                  │
│   4. Emits VoteCast event                                   │
└─────────────────────────────────────────────────────────────┘
```

## Features

- ✅ **Anonymous Voting** - Zero-knowledge proofs ensure voter privacy
- ✅ **Double-Vote Prevention** - Nullifier tracking prevents duplicate votes
- ✅ **Gas-less for Voters** - Relayer pays transaction fees
- ✅ **Real-time Results** - Live vote tallying on blockchain
- ✅ **Merkle Tree Membership** - Efficient voter registry validation

## Prerequisites

### Required Software

1. **Foundry** (Forge, Anvil)
```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

2. **Go 1.24+**
```bash
# Already installed (check with: go version)
```

3. **Node.js v20+**
```bash
# Already installed (check with: node --version)
```

4. **Git**
```bash
# Already installed
```

5. **Docker & Docker Compose** (for containerized setup)
```bash
# Install Docker: https://docs.docker.com/get-docker/
docker --version        # 24+
docker compose version  # 2+
```

---

## 🐳 Quick Start with Docker (Recommended)

The entire stack—Anvil, smart contracts, relayer, and frontend—can be started with a single command. Docker Compose handles the full startup sequence automatically.

```bash
git clone https://github.com/pushkar-gr/bc
cd bc
docker compose up --build
```

### What happens automatically:
| Step | Service | Action |
|------|---------|--------|
| 1 | `anvil` | Starts local Ethereum node on :8545 |
| 2 | `deployer` | Compiles & deploys Voting.sol; writes contract address to shared volume |
| 3 | `relayer` | Reads contract address; starts Go API on :8080 |
| 4 | `admin-setup` | Registers 5 demo voters and sets Merkle root on-chain |
| 5 | `frontend` | Builds & starts Next.js on :3000 |

### Open the app
```
http://localhost:3000
```

Demo voter IDs: `student_001`, `student_002`, `student_003`, `student_004`, `student_005`

### Stop everything
```bash
docker compose down -v   # -v removes the deployment-data volume (reset state)
```

### Configuration
Create a `.env` file in the project root to override defaults:
```bash
cp .env.example .env
# Edit .env as needed
```

> **Note on `NEXT_PUBLIC_RELAYER_URL`:** This URL is baked into the frontend at build time and must be reachable from the *user's browser* (not the Docker network). The default `http://localhost:8080` works when running Docker on your local machine. Change it in `docker-compose.yml` → `frontend.build.args` if deploying remotely.

---

## Step-by-Step Bootstrap Guide

### Terminal 1: Start Local Blockchain

```bash
# Start Anvil (local Ethereum node)
anvil
```

Keep this running. Note the RPC URL (default: `http://127.0.0.1:8545`).

### Terminal 2: Deploy Smart Contracts

```bash
cd contracts

# Deploy contracts to local network
forge script script/Deploy.s.sol:DeployScript \
  --rpc-url http://127.0.0.1:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast

# Note the deployed Voting contract address from the output
# Example: Voting Address: 0x5FbDB2315678afecb367f032d93F642f64180aa3
```

**Copy the Voting contract address** - you'll need it for the next steps.

### Terminal 2 (continued): Generate Go Bindings (Optional)

If you have `abigen` installed:

```bash
cd ../relayer

# Generate Go bindings from ABI
abigen --abi ../contracts/abi/Voting.json \
       --pkg bindings \
       --type Voting \
       --out bindings/voting_generated.go
```

*(The project includes pre-built bindings, so this step is optional)*

### Terminal 3: Start Go Relayer

```bash
# Copy environment file
cp .env.example .env

# Edit .env and set CONTRACT_ADDRESS to the deployed address
# CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3

# Install dependencies
cd relayer
go mod tidy

# Build and run
go run main.go
```

The relayer should start on port 8080.

### Terminal 4: Admin Setup (Register Voters)

```bash
# Register voter commitments on the blockchain
curl -X POST http://localhost:8080/admin/setup \
  -H "Content-Type: application/json" \
  -H "X-Admin-Secret: change-me-in-production" \
  -d '{
    "commitments": [
      "0x1234...",
      "0x5678..."
    ]
  }'
```

**Or use the Admin UI**: Open `http://localhost:3000/admin` and use the web interface.

### Terminal 5: Start Frontend

```bash
cd frontend

# Copy environment file
cp .env.local.example .env.local

# Edit .env.local and set:
# NEXT_PUBLIC_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
# NEXT_PUBLIC_RELAYER_URL=http://localhost:8080

# Install dependencies
npm install

# Start development server
npm run dev
```

Open `http://localhost:3000` in your browser.

## How to Use

### For Voters

1. **Login**: Enter your Voter ID (e.g., `student_001`)
   - Registered IDs: `student_001`, `student_002`, `student_003`, `student_004`, `student_005`

2. **Generate Identity**: Your Semaphore identity is created locally (never transmitted)

3. **Select Candidate**: Choose Alice, Bob, or Charlie

4. **Cast Vote**: 
   - Zero-knowledge proof is generated in your browser
   - Proof is sent to the relayer
   - Relayer submits transaction to blockchain
   - Your vote is recorded anonymously

5. **View Results**: See real-time vote tallies

### For Admins

1. Open `http://localhost:3000/admin`
2. Enter admin secret (default: `change-me-in-production`)
3. Review voter commitments
4. Click "Setup Election" to register voters on-chain
5. Merkle root is computed and set on the contract

## How It Works (Technical)

### 1. Identity Generation (Client-Side)

```typescript
const identity = new Identity(voterId); // Deterministic from voter ID
const commitment = identity.commitment;  // Public commitment
```

### 2. Merkle Tree Construction

All voter commitments form a Merkle tree. The root is stored on-chain.

```
          Root
        /      \
     H(0,1)   H(2,3)
     /  \      /  \
   C0   C1   C2   C3
```

### 3. Zero-Knowledge Proof Generation

```typescript
const proof = await generateProof(
  identity,        // Secret identity
  group,           // All registered voters
  candidateIndex,  // Vote choice (signal)
  contractAddress  // Scope (prevents replay)
);
```

**Proof proves**: "I am in the voter set AND I'm voting for candidate X" without revealing WHO you are.

### 4. Vote Submission

```solidity
function castVote(
    uint256 _nullifierHash,    // Unique per voter
    uint256 _candidateIndex,   // Vote choice
    uint256[2] memory _a,      // Groth16 proof
    uint256[2][2] memory _b,
    uint256[2] memory _c
) external {
    require(!nullifierHashes[_nullifierHash], "Already voted");
    require(verifier.verifyProof(_a, _b, _c, publicInputs), "Invalid proof");
    
    nullifierHashes[_nullifierHash] = true;
    voteCounts[_candidateIndex]++;
}
```

### 5. Nullifier Prevents Double Voting

Nullifier = hash(identity + scope). It's unique per voter but doesn't reveal identity.

## Project Structure

```
bc/
├── contracts/              # Solidity smart contracts
│   ├── src/
│   │   ├── Voting.sol
│   │   ├── SemaphoreVerifier.sol (mock)
│   │   └── interfaces/
│   ├── test/              # Forge tests
│   ├── script/            # Deploy scripts
│   └── abi/               # Contract ABIs
├── relayer/               # Go backend
│   ├── main.go
│   ├── internal/
│   │   ├── config/
│   │   ├── blockchain/    # Ethereum client
│   │   └── handler/       # HTTP handlers
│   └── bindings/          # Go contract bindings
└── frontend/              # Next.js app
    ├── app/               # App router pages
    ├── components/        # React components
    └── lib/               # Utilities (Semaphore)
```

## Testing

### Test Smart Contracts

```bash
cd contracts
forge test -vv
```

### Test Relayer

```bash
cd relayer
go test ./...
```

### Build Frontend

```bash
cd frontend
npm run build
```

## API Reference

### POST /vote

Submit a zero-knowledge vote.

**Request:**
```json
{
  "nullifierHash": "0x123...",
  "candidateIndex": 0,
  "proof": {
    "a": ["0x...", "0x..."],
    "b": [["0x...", "0x..."], ["0x...", "0x..."]],
    "c": ["0x...", "0x..."]
  }
}
```

**Response:**
```json
{
  "success": true,
  "txHash": "0xabc..."
}
```

### GET /results

Get current vote tallies.

**Response:**
```json
{
  "candidates": ["Alice", "Bob", "Charlie"],
  "votes": [5, 3, 2]
}
```

### POST /admin/setup

Register voter commitments (admin only).

**Headers:** `X-Admin-Secret: your-secret`

**Request:**
```json
{
  "commitments": ["0x123...", "0x456..."]
}
```

**Response:**
```json
{
  "merkleRoot": "0x789...",
  "commitments": ["0x123...", "0x456..."],
  "txHash": "0xdef..."
}
```

### GET /admin/voters

Get registered voters (admin only).

**Headers:** `X-Admin-Secret: your-secret`

## Security Notes

⚠️ **This is a development/demo system. For production:**

1. **Replace Mock Verifier**: Use the real Semaphore Groth16 verifier
   ```bash
   npm install @semaphore-protocol/contracts
   # Copy: node_modules/@semaphore-protocol/contracts/contracts/base/SemaphoreVerifier.sol
   ```

2. **Use Poseidon Hash**: The Merkle tree currently uses keccak256. Production needs Poseidon (Semaphore-compatible).

3. **Secure Private Keys**: Never commit private keys. Use hardware wallets or key management services.

4. **Rate Limiting**: Add rate limiting to the relayer to prevent spam.

5. **HTTPS**: Use TLS in production for all communications.

6. **No IP Logging**: The relayer is configured to NOT log user IPs or identifying information.

7. **Access Control**: Strengthen admin authentication beyond a simple secret.

8. **Audit**: Get smart contracts audited before mainnet deployment.

## Troubleshooting

### Docker: `deployer` exits with non-zero code
- The `ghcr.io/foundry-rs/foundry` image pulls from GitHub Container Registry. Ensure Docker has internet access during `docker compose up --build`.
- Run `docker compose logs deployer` to see the full error output.

### Docker: frontend shows "Failed to fetch contract configuration"
- The browser calls `http://localhost:8080/config`. Ensure the relayer port is reachable: `curl http://localhost:8080/health`
- If running on a remote server, update `NEXT_PUBLIC_RELAYER_URL` in `docker-compose.yml` to the server's public IP/hostname before building.

### Docker: `admin-setup` fails with "Failed to reach relayer"
- The relayer might still be starting. Retry: `docker compose run --rm admin-setup`

### "Failed to connect to blockchain"
- Ensure Anvil is running on port 8545
- Check RPC_URL in `.env`

### "CONTRACT_ADDRESS is required"
- Deploy contracts first
- Copy the Voting contract address to `.env` and `.env.local`

### "Invalid proof"
- Ensure admin setup was completed (merkle root set)
- Verify voter ID is in the registered list
- Check that CONTRACT_ADDRESS matches in frontend and relayer

### Frontend build errors
- Run `npm install` to ensure all dependencies are installed
- Clear `.next` folder: `rm -rf .next`
- Check Node.js version: `node --version` (should be 20+)

## License

MIT

## Contributing

This is a demonstration project. Contributions welcome for educational purposes.

## Acknowledgments

- [Semaphore Protocol](https://semaphore.pse.dev/) - Zero-knowledge identity framework
- [Foundry](https://book.getfoundry.sh/) - Ethereum development toolkit
- [Fiber](https://gofiber.io/) - Go web framework
- [Next.js](https://nextjs.org/) - React framework

---

**Built with ❤️ for anonymous, transparent, and verifiable voting**
