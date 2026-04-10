// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import "forge-std/Script.sol";
import "../src/Voting.sol";
import "../src/SemaphoreVerifier.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        
        vm.startBroadcast(deployerPrivateKey);
        
        // Deploy verifier
        SemaphoreVerifier verifier = new SemaphoreVerifier();
        console.log("SemaphoreVerifier deployed at:", address(verifier));
        
        // Setup candidates
        string[] memory candidates = new string[](3);
        candidates[0] = "Alice";
        candidates[1] = "Bob";
        candidates[2] = "Charlie";
        
        // Deploy voting contract
        Voting voting = new Voting(
            address(verifier),
            candidates,
            block.timestamp,
            block.timestamp + 7 days,
            20
        );
        console.log("Voting contract deployed at:", address(voting));
        
        vm.stopBroadcast();
        
        // Write deployed addresses to file for Docker coordination and CI
        string memory json = string(
            abi.encodePacked(
                '{"CONTRACT_ADDRESS":"',
                vm.toString(address(voting)),
                '","VERIFIER_ADDRESS":"',
                vm.toString(address(verifier)),
                '"}'
            )
        );
        vm.writeFile("addresses.json", json);
        
        console.log("\n=== DEPLOYMENT COMPLETE ===");
        console.log("Verifier Address:", address(verifier));
        console.log("Voting Address:", address(voting));
        console.log("Candidates: Alice, Bob, Charlie");
        console.log("Start Time:", block.timestamp);
        console.log("End Time:", block.timestamp + 7 days);
        console.log("Merkle Tree Depth: 20");
        console.log("Addresses written to: addresses.json");
    }
}
