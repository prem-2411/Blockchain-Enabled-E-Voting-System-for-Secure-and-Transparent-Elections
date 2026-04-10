FROM ghcr.io/foundry-rs/foundry:latest

# Switch to root user to install system packages
USER root

# Install git (needed for forge install)
RUN apt-get update && apt-get install -y git

WORKDIR /app/contracts

# Copy contract source files
COPY foundry.toml ./
COPY src/ ./src/
COPY test/ ./test/
COPY script/ ./script/
COPY abi/ ./abi/

# Initialize git repo and install forge-std dependency
# Removed the deprecated --no-commit flag
RUN git init . \
    && git config user.email "docker@zkbvs.local" \
    && git config user.name "ZKBVS Docker" \
    && forge install foundry-rs/forge-std

COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

ENTRYPOINT ["/docker-entrypoint.sh"]
