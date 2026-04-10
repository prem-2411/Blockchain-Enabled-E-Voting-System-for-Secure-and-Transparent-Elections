package config

import (
	"errors"
	"os"
)

type Config struct {
	RPCUrl            string
	RelayerPrivateKey string
	ContractAddress   string
	Port              string
	AdminSecret       string
}

func Load() (*Config, error) {
	cfg := &Config{
		RPCUrl:            getEnv("RPC_URL", "http://127.0.0.1:8545"),
		RelayerPrivateKey: os.Getenv("RELAYER_PRIVATE_KEY"),
		ContractAddress:   os.Getenv("CONTRACT_ADDRESS"),
		Port:              getEnv("PORT", "8080"),
		AdminSecret:       getEnv("ADMIN_SECRET", "change-me-in-production"),
	}

	if cfg.RelayerPrivateKey == "" {
		return nil, errors.New("RELAYER_PRIVATE_KEY is required")
	}

	if cfg.ContractAddress == "" {
		return nil, errors.New("CONTRACT_ADDRESS is required")
	}

	return cfg, nil
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
