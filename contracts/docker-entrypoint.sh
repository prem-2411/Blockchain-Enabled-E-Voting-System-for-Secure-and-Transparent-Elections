#!/bin/sh
set -e

RPC_URL="${RPC_URL:-http://anvil:8545}"

echo "=== ZKBVS Contract Deployer ==="
echo "Waiting for Anvil node at ${RPC_URL}..."

# Poll until Anvil responds
until cast block-number --rpc-url "${RPC_URL}" >/dev/null 2>&1; do
  echo "Anvil not ready yet, retrying in 2s..."
  sleep 2
done

echo "Anvil is ready!"

echo "Compiling and deploying contracts..."
forge script script/Deploy.s.sol \
  --rpc-url "${RPC_URL}" \
  --broadcast \
  --private-key "${PRIVATE_KEY}"

echo "Copying addresses to shared deployment volume..."
cp addresses.json /deployment/addresses.json

echo ""
echo "=== Deployment complete! ==="
cat /deployment/addresses.json
