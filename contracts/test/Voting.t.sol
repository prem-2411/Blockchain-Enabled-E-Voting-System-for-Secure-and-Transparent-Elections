// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import "forge-std/Test.sol";
import "../src/Voting.sol";
import "../src/SemaphoreVerifier.sol";

contract VotingTest is Test {
    Voting public voting;
    SemaphoreVerifier public verifier;
    
    address public admin = address(1);
    uint256 public startTime;
    uint256 public endTime;
    
    function setUp() public {
        vm.startPrank(admin);
        
        verifier = new SemaphoreVerifier();
        
        string[] memory candidates = new string[](3);
        candidates[0] = "Alice";
        candidates[1] = "Bob";
        candidates[2] = "Charlie";
        
        startTime = block.timestamp;
        endTime = block.timestamp + 7 days;
        
        voting = new Voting(
            address(verifier),
            candidates,
            startTime,
            endTime,
            20
        );
        
        voting.setMerkleRoot(12345);
        
        vm.stopPrank();
    }
    
    function testDeployment() public view {
        assertEq(voting.admin(), admin);
        assertEq(voting.merkleRoot(), 12345);
        assertEq(voting.merkleTreeDepth(), 20);
        assertTrue(voting.merkleRootSet());
    }
    
    function testGetCandidates() public view {
        string[] memory candidates = voting.getCandidates();
        assertEq(candidates.length, 3);
        assertEq(candidates[0], "Alice");
        assertEq(candidates[1], "Bob");
        assertEq(candidates[2], "Charlie");
    }
    
    function testCastVote() public {
        uint256 nullifierHash = 999;
        uint256 candidateIndex = 0;
        uint256[2] memory a = [uint256(1), uint256(2)];
        uint256[2][2] memory b = [[uint256(3), uint256(4)], [uint256(5), uint256(6)]];
        uint256[2] memory c = [uint256(7), uint256(8)];
        
        vm.expectEmit(true, false, false, true);
        emit Voting.VoteCast(nullifierHash, candidateIndex);
        
        voting.castVote(nullifierHash, candidateIndex, a, b, c);
        
        assertEq(voting.getVoteCount(0), 1);
        assertTrue(voting.isNullifierUsed(nullifierHash));
    }
    
    function testCannotDoubleVote() public {
        uint256 nullifierHash = 999;
        uint256 candidateIndex = 0;
        uint256[2] memory a = [uint256(1), uint256(2)];
        uint256[2][2] memory b = [[uint256(3), uint256(4)], [uint256(5), uint256(6)]];
        uint256[2] memory c = [uint256(7), uint256(8)];
        
        voting.castVote(nullifierHash, candidateIndex, a, b, c);
        
        vm.expectRevert("Already voted");
        voting.castVote(nullifierHash, candidateIndex, a, b, c);
    }
    
    function testCannotVoteForInvalidCandidate() public {
        uint256 nullifierHash = 999;
        uint256 candidateIndex = 10; // Invalid
        uint256[2] memory a = [uint256(1), uint256(2)];
        uint256[2][2] memory b = [[uint256(3), uint256(4)], [uint256(5), uint256(6)]];
        uint256[2] memory c = [uint256(7), uint256(8)];
        
        vm.expectRevert("Invalid candidate");
        voting.castVote(nullifierHash, candidateIndex, a, b, c);
    }
    
    function testCannotVoteBeforeStart() public {
        vm.startPrank(admin);
        
        string[] memory candidates = new string[](2);
        candidates[0] = "A";
        candidates[1] = "B";
        
        Voting futureVoting = new Voting(
            address(verifier),
            candidates,
            block.timestamp + 1 days,
            block.timestamp + 2 days,
            20
        );
        
        futureVoting.setMerkleRoot(12345);
        vm.stopPrank();
        
        uint256 nullifierHash = 999;
        uint256[2] memory a = [uint256(1), uint256(2)];
        uint256[2][2] memory b = [[uint256(3), uint256(4)], [uint256(5), uint256(6)]];
        uint256[2] memory c = [uint256(7), uint256(8)];
        
        vm.expectRevert("Voting not started");
        futureVoting.castVote(nullifierHash, 0, a, b, c);
    }
    
    function testCannotVoteAfterEnd() public {
        vm.warp(endTime + 1);
        
        uint256 nullifierHash = 999;
        uint256[2] memory a = [uint256(1), uint256(2)];
        uint256[2][2] memory b = [[uint256(3), uint256(4)], [uint256(5), uint256(6)]];
        uint256[2] memory c = [uint256(7), uint256(8)];
        
        vm.expectRevert("Voting ended");
        voting.castVote(nullifierHash, 0, a, b, c);
    }
    
    function testMerkleRootCanOnlyBeSetOnce() public {
        vm.startPrank(admin);
        
        string[] memory candidates = new string[](2);
        candidates[0] = "A";
        candidates[1] = "B";
        
        Voting newVoting = new Voting(
            address(verifier),
            candidates,
            block.timestamp,
            block.timestamp + 1 days,
            20
        );
        
        newVoting.setMerkleRoot(123);
        
        vm.expectRevert("Merkle root already set");
        newVoting.setMerkleRoot(456);
        
        vm.stopPrank();
    }
    
    function testGetAllVoteCounts() public {
        uint256[2] memory a = [uint256(1), uint256(2)];
        uint256[2][2] memory b = [[uint256(3), uint256(4)], [uint256(5), uint256(6)]];
        uint256[2] memory c = [uint256(7), uint256(8)];
        
        voting.castVote(100, 0, a, b, c);
        voting.castVote(101, 1, a, b, c);
        voting.castVote(102, 1, a, b, c);
        
        uint256[] memory counts = voting.getAllVoteCounts();
        assertEq(counts[0], 1);
        assertEq(counts[1], 2);
        assertEq(counts[2], 0);
    }
}
