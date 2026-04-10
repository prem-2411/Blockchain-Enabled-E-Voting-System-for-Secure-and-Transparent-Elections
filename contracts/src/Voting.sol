// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import "./interfaces/ISemaphoreVerifier.sol";

contract Voting {
    // --- Events ---
    event VoteCast(uint256 indexed nullifierHash, uint256 candidateIndex);
    event MerkleRootSet(uint256 merkleRoot);

    // --- State ---
    address public admin;
    ISemaphoreVerifier public verifier;

    string[] public candidates;
    mapping(uint256 => uint256) public voteCounts; // candidateIndex => count
    
    uint256 public merkleRoot;
    uint256 public merkleTreeDepth;
    
    mapping(uint256 => bool) public nullifierHashes; // prevent double voting
    
    uint256 public startTime;
    uint256 public endTime;
    
    bool public merkleRootSet;

    // --- Modifiers ---
    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }
    
    modifier votingActive() {
        require(block.timestamp >= startTime, "Voting not started");
        require(block.timestamp <= endTime, "Voting ended");
        _;
    }

    // --- Constructor ---
    constructor(
        address _verifier,
        string[] memory _candidates,
        uint256 _startTime,
        uint256 _endTime,
        uint256 _merkleTreeDepth
    ) {
        require(_candidates.length > 0, "No candidates");
        require(_startTime < _endTime, "Invalid time range");
        require(_merkleTreeDepth > 0 && _merkleTreeDepth <= 32, "Invalid depth");
        
        admin = msg.sender;
        verifier = ISemaphoreVerifier(_verifier);
        candidates = _candidates;
        startTime = _startTime;
        endTime = _endTime;
        merkleTreeDepth = _merkleTreeDepth;
    }

    // --- Admin Functions ---
    function setMerkleRoot(uint256 _merkleRoot) external onlyAdmin {
        require(!merkleRootSet, "Merkle root already set");
        merkleRoot = _merkleRoot;
        merkleRootSet = true;
        emit MerkleRootSet(_merkleRoot);
    }

    // --- Voter Functions ---
    function castVote(
        uint256 _nullifierHash,
        uint256 _candidateIndex,
        uint256[2] memory _a,
        uint256[2][2] memory _b,
        uint256[2] memory _c
    ) external votingActive {
        require(merkleRootSet, "Merkle root not set");
        require(_candidateIndex < candidates.length, "Invalid candidate");
        require(!nullifierHashes[_nullifierHash], "Already voted");

        uint256[4] memory publicInputs = [
            merkleRoot,
            _nullifierHash,
            _candidateIndex,
            uint256(uint160(address(this)))
        ];

        require(
            verifier.verifyProof(_a, _b, _c, publicInputs),
            "Invalid ZK proof"
        );

        nullifierHashes[_nullifierHash] = true;
        voteCounts[_candidateIndex] += 1;

        emit VoteCast(_nullifierHash, _candidateIndex);
    }

    // --- View Functions ---
    function getCandidates() external view returns (string[] memory) {
        return candidates;
    }

    function getCandidateCount() external view returns (uint256) {
        return candidates.length;
    }

    function getVoteCount(uint256 candidateIndex) external view returns (uint256) {
        return voteCounts[candidateIndex];
    }

    function getAllVoteCounts() external view returns (uint256[] memory) {
        uint256[] memory counts = new uint256[](candidates.length);
        for (uint256 i = 0; i < candidates.length; i++) {
            counts[i] = voteCounts[i];
        }
        return counts;
    }

    function isNullifierUsed(uint256 nullifierHash) external view returns (bool) {
        return nullifierHashes[nullifierHash];
    }

    function getElectionInfo() external view returns (
        string[] memory,
        uint256,
        uint256,
        uint256,
        bool
    ) {
        return (candidates, startTime, endTime, merkleRoot, merkleRootSet);
    }
}
