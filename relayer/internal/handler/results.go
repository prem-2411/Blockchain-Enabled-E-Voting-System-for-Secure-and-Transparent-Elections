package handler

import (
	"context"
	"log"

	"github.com/gofiber/fiber/v2"
	"github.com/pushkar-gr/bc/relayer/internal/blockchain"
	"github.com/pushkar-gr/bc/relayer/internal/config"
)

type ResultsResponse struct {
	Candidates []string `json:"candidates"`
	Votes      []uint64 `json:"votes"`
}

func GetResults(c *fiber.Ctx, cfg *config.Config) error {
	client, err := blockchain.NewClient(cfg.RPCUrl, cfg.RelayerPrivateKey, cfg.ContractAddress)
	if err != nil {
		log.Printf("Failed to create blockchain client: %v", err)
		return c.Status(500).JSON(fiber.Map{
			"error": "Failed to connect to blockchain",
		})
	}
	defer client.Close()

	ctx := context.Background()

	candidates, err := client.GetCandidates(ctx)
	if err != nil {
		log.Printf("Failed to get candidates: %v", err)
		return c.Status(500).JSON(fiber.Map{
			"error": "Failed to get candidates",
		})
	}

	voteCounts, err := client.GetAllVoteCounts(ctx)
	if err != nil {
		log.Printf("Failed to get vote counts: %v", err)
		return c.Status(500).JSON(fiber.Map{
			"error": "Failed to get vote counts",
		})
	}

	votes := make([]uint64, len(voteCounts))
	for i, count := range voteCounts {
		votes[i] = count.Uint64()
	}

	return c.JSON(ResultsResponse{
		Candidates: candidates,
		Votes:      votes,
	})
}

func HealthCheck(c *fiber.Ctx) error {
	return c.JSON(fiber.Map{
		"status": "ok",
		"service": "zkbvs-relayer",
	})
}
