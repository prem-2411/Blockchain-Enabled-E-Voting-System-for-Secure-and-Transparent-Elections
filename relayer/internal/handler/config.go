package handler

import (
	"github.com/gofiber/fiber/v2"
	"github.com/pushkar-gr/bc/relayer/internal/config"
)

// GetConfig returns the runtime contract address so the frontend can
// discover it without baking it in at build time.
func GetConfig(c *fiber.Ctx, cfg *config.Config) error {
	return c.JSON(fiber.Map{
		"contractAddress": cfg.ContractAddress,
	})
}
