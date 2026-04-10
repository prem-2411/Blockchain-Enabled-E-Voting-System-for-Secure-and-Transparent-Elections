#!/bin/sh
set -e

DEPLOYMENT_FILE="/deployment/addresses.json"

echo "=== ZKBVS Relayer ==="
echo "Waiting for contract deployment..."

# Wait until the deployer has written the addresses file
until [ -f "${DEPLOYMENT_FILE}" ]; do
  echo "Deployment not ready yet, waiting 2s..."
  sleep 2
done

# Parse contract address from JSON using shell builtins
CONTRACT_ADDRESS=$(grep -o '"CONTRACT_ADDRESS":"[^"]*"' "${DEPLOYMENT_FILE}" | cut -d'"' -f4)

if [ -z "${CONTRACT_ADDRESS}" ]; then
  echo "ERROR: CONTRACT_ADDRESS not found in ${DEPLOYMENT_FILE}"
  cat "${DEPLOYMENT_FILE}"
  exit 1
fi

export CONTRACT_ADDRESS="${CONTRACT_ADDRESS}"
echo "Contract address: ${CONTRACT_ADDRESS}"
echo "Starting relayer on port ${PORT:-8080}..."

exec /app/relayer
