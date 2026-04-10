package handler

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"log"
	"strings"
	"sync"

	"github.com/ethereum/go-ethereum/crypto"
	"github.com/gofiber/fiber/v2"
	"github.com/pushkar-gr/bc/relayer/internal/blockchain"
	"github.com/pushkar-gr/bc/relayer/internal/config"
)

var (
	voterCommitments []string
	storedMerkleRoot string
	voterMutex       sync.Mutex
)

type AdminSetupRequest struct {
	Commitments []string `json:"commitments"`
}

type AdminSetupResponse struct {
	MerkleRoot  string   `json:"merkleRoot"`
	Commitments []string `json:"commitments"`
	TxHash      string   `json:"txHash,omitempty"`
	Error       string   `json:"error,omitempty"`
}

type VotersResponse struct {
	Commitments []string `json:"commitments"`
	MerkleRoot  string   `json:"merkleRoot"`
}

func AdminSetup(c *fiber.Ctx, cfg *config.Config) error {
	adminSecret := c.Get("X-Admin-Secret")
	if adminSecret != cfg.AdminSecret {
		return c.Status(401).JSON(fiber.Map{
			"error": "Unauthorized",
		})
	}

	var req AdminSetupRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(AdminSetupResponse{
			Error: "Invalid request body",
		})
	}

	if len(req.Commitments) == 0 {
		return c.Status(400).JSON(AdminSetupResponse{
			Error: "No commitments provided",
		})
	}

	voterMutex.Lock()
	voterCommitments = req.Commitments
	voterMutex.Unlock()

	merkleRoot := computeMerkleRoot(req.Commitments)
	merkleRootBigInt, err := blockchain.ParseHexToBigInt(merkleRoot)
	if err != nil {
		log.Printf("Failed to parse merkle root: %v", err)
		return c.Status(500).JSON(AdminSetupResponse{
			Error: "Failed to parse merkle root",
		})
	}

	client, err := blockchain.NewClient(cfg.RPCUrl, cfg.RelayerPrivateKey, cfg.ContractAddress)
	if err != nil {
		log.Printf("Failed to create blockchain client: %v", err)
		return c.Status(500).JSON(AdminSetupResponse{
			Error: "Failed to connect to blockchain",
		})
	}
	defer client.Close()

	ctx := context.Background()
	txHash, err := client.SetMerkleRoot(ctx, merkleRootBigInt)
	if err != nil {
		log.Printf("Failed to set merkle root on contract: %v", err)
		return c.Status(500).JSON(AdminSetupResponse{
			Error: "Failed to set merkle root on blockchain",
		})
	}

	voterMutex.Lock()
	storedMerkleRoot = merkleRoot
	voterMutex.Unlock()

	log.Printf("Merkle root set successfully: %s (tx: %s)", merkleRoot, txHash)

	return c.JSON(AdminSetupResponse{
		MerkleRoot:  merkleRoot,
		Commitments: req.Commitments,
		TxHash:      txHash,
	})
}

func GetVoters(c *fiber.Ctx, cfg *config.Config) error {
	adminSecret := c.Get("X-Admin-Secret")
	if adminSecret != cfg.AdminSecret {
		return c.Status(401).JSON(fiber.Map{
			"error": "Unauthorized",
		})
	}

	voterMutex.Lock()
	commitments := make([]string, len(voterCommitments))
	copy(commitments, voterCommitments)
	merkleRoot := storedMerkleRoot
	voterMutex.Unlock()

	return c.JSON(VotersResponse{
		Commitments: commitments,
		MerkleRoot:  merkleRoot,
	})
}

// computeMerkleRoot computes a simple keccak256-based binary Merkle tree
// NOTE: Production MUST use Poseidon hash for Semaphore compatibility
func computeMerkleRoot(commitments []string) string {
	if len(commitments) == 0 {
		return "0x" + strings.Repeat("0", 64)
	}

	leaves := make([][]byte, len(commitments))
	for i, commitment := range commitments {
		commitment = strings.TrimPrefix(commitment, "0x")
		bytes, err := hex.DecodeString(commitment)
		if err != nil {
			h := sha256.Sum256([]byte(commitment))
			leaves[i] = h[:]
		} else {
			if len(bytes) < 32 {
				padded := make([]byte, 32)
				copy(padded[32-len(bytes):], bytes)
				leaves[i] = padded
			} else {
				leaves[i] = bytes[:32]
			}
		}
	}

	if len(leaves) == 1 {
		return "0x" + hex.EncodeToString(leaves[0])
	}

	for len(leaves)&(len(leaves)-1) != 0 {
		leaves = append(leaves, make([]byte, 32))
	}

	for len(leaves) > 1 {
		var next [][]byte
		for i := 0; i < len(leaves); i += 2 {
			combined := append(leaves[i], leaves[i+1]...)
			hash := crypto.Keccak256(combined)
			next = append(next, hash)
		}
		leaves = next
	}

	return "0x" + hex.EncodeToString(leaves[0])
}
