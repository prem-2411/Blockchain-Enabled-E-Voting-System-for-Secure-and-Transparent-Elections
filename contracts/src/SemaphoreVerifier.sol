// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import "./interfaces/ISemaphoreVerifier.sol";

// For production, replace with the real Semaphore Groth16 verifier:
// npm install @semaphore-protocol/contracts
// Copy: node_modules/@semaphore-protocol/contracts/contracts/base/SemaphoreVerifier.sol

/**
 * @title SemaphoreVerifier (Mock)
 * @notice This is a MOCK verifier for local development ONLY.
 */
contract SemaphoreVerifier is ISemaphoreVerifier {
    function verifyProof(
        uint256[2] memory,
        uint256[2][2] memory,
        uint256[2] memory,
        uint256[4] memory
    ) external pure override returns (bool) {
        return true; // Mock: always valid. Replace with real Groth16 verifier.
    }
}
