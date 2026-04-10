package main

import (
	"log"
	"os"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/joho/godotenv"
	"github.com/pushkar-gr/bc/relayer/internal/config"
	"github.com/pushkar-gr/bc/relayer/internal/handler"
)

func main() {
	// Load environment variables
	if err := godotenv.Load("../.env"); err != nil {
		log.Println("No .env file found, using system environment variables")
	}

	// Load configuration
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}

	// Create Fiber app
	app := fiber.New(fiber.Config{
		DisableStartupMessage: false,
	})

	// CORS middleware
	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowHeaders: "Origin, Content-Type, Accept, X-Admin-Secret",
		AllowMethods: "GET, POST, OPTIONS",
	}))

	// Routes
	app.Get("/health", handler.HealthCheck)
	app.Get("/config", func(c *fiber.Ctx) error {
		return handler.GetConfig(c, cfg)
	})
	app.Post("/vote", func(c *fiber.Ctx) error {
		return handler.CastVote(c, cfg)
	})
	app.Get("/results", func(c *fiber.Ctx) error {
		return handler.GetResults(c, cfg)
	})
	app.Post("/admin/setup", func(c *fiber.Ctx) error {
		return handler.AdminSetup(c, cfg)
	})
	app.Get("/admin/voters", func(c *fiber.Ctx) error {
		return handler.GetVoters(c, cfg)
	})

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Starting ZKBVS Relayer on port %s", port)
	log.Fatal(app.Listen(":" + port))
}
