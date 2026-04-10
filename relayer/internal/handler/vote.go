package handler

import (
	"context"
	"log"
	"math/big"

	"github.com/gofiber/fiber/v2"
	"github.com/pushkar-gr/bc/relayer/internal/blockchain"
	"github.com/pushkar-gr/bc/relayer/internal/config"
)

type VoteRequest struct {
	NullifierHash  string     `json:"nullifierHash"`
	CandidateIndex int        `json:"candidateIndex"`
	Proof          ProofData  `json:"proof"`
}

type ProofData struct {
	A []string     `json:"a"`
	B [][]string   `json:"b"`
	C []string     `json:"c"`
}

type VoteResponse struct {
	Success bool   `json:"success"`
	TxHash  string `json:"txHash,omitempty"`
	Error   string `json:"error,omitempty"`
}

func CastVote(c *fiber.Ctx, cfg *config.Config) error {
	var req VoteRequest
	if err := c.BodyParser(&req); err != nil {
		log.Printf("Failed to parse vote request: %v", err)
		return c.Status(400).JSON(VoteResponse{
			Success: false,
			Error:   "Invalid request body",
		})
	}

	client, err := blockchain.NewClient(cfg.RPCUrl, cfg.RelayerPrivateKey, cfg.ContractAddress)
	if err != nil {
		log.Printf("Failed to create blockchain client: %v", err)
		return c.Status(500).JSON(VoteResponse{
			Success: false,
			Error:   "Failed to connect to blockchain",
		})
	}
	defer client.Close()

	nullifierHash, err := blockchain.ParseHexToBigInt(req.NullifierHash)
	if err != nil {
		log.Printf("Failed to parse nullifier hash: %v", err)
		return c.Status(400).JSON(VoteResponse{
			Success: false,
			Error:   "Invalid nullifier hash",
		})
	}

	candidateIndex := big.NewInt(int64(req.CandidateIndex))

	if len(req.Proof.A) != 2 || len(req.Proof.B) != 2 || len(req.Proof.C) != 2 {
		return c.Status(400).JSON(VoteResponse{
			Success: false,
			Error:   "Invalid proof format",
		})
	}

	var a [2]*big.Int
	for i := 0; i < 2; i++ {
		val, err := blockchain.ParseHexToBigInt(req.Proof.A[i])
		if err != nil {
			log.Printf("Failed to parse proof.a[%d]: %v", i, err)
			return c.Status(400).JSON(VoteResponse{
				Success: false,
				Error:   "Invalid proof.a",
			})
		}
		a[i] = val
	}

	var b [2][2]*big.Int
	for i := 0; i < 2; i++ {
		if len(req.Proof.B[i]) != 2 {
			return c.Status(400).JSON(VoteResponse{
				Success: false,
				Error:   "Invalid proof.b format",
			})
		}
		for j := 0; j < 2; j++ {
			val, err := blockchain.ParseHexToBigInt(req.Proof.B[i][j])
			if err != nil {
				log.Printf("Failed to parse proof.b[%d][%d]: %v", i, j, err)
				return c.Status(400).JSON(VoteResponse{
					Success: false,
					Error:   "Invalid proof.b",
				})
			}
			b[i][j] = val
		}
	}

	var cProof [2]*big.Int
	for i := 0; i < 2; i++ {
		val, err := blockchain.ParseHexToBigInt(req.Proof.C[i])
		if err != nil {
			log.Printf("Failed to parse proof.c[%d]: %v", i, err)
			return c.Status(400).JSON(VoteResponse{
				Success: false,
				Error:   "Invalid proof.c",
			})
		}
		cProof[i] = val
	}

	ctx := context.Background()
	txHash, err := client.CastVote(ctx, nullifierHash, candidateIndex, a, b, cProof)
	if err != nil {
		log.Printf("Failed to cast vote: %v", err)
		return c.Status(500).JSON(VoteResponse{
			Success: false,
			Error:   "Failed to submit vote to blockchain",
		})
	}

	log.Printf("Vote cast successfully: %s", txHash)

	return c.JSON(VoteResponse{
		Success: true,
		TxHash:  txHash,
	})
}
