// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../src/AgentSessionVault.sol";

interface VmDeploy {
    function envUint(string calldata name) external returns (uint256);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

contract DeploySessionVault {
    VmDeploy constant vm = VmDeploy(address(uint160(uint256(keccak256("hevm cheat code")))));

    // Official QDay Aevum Testnet (Chain 44005) addresses
    address constant TUSD8_QDAY           = 0x456569838f1d43009A91ebA4263147Afd7233483;
    address constant HANUM_ERC8004        = 0x5533628fE8bFa8A6227C69cca8F7E96e578709c9;
    address constant OFFICIAL_AEVUM_8004  = 0xF45E7f39Caba1d2055f613970575a7e7069636Be;

    function run() external returns (AgentSessionVault vault) {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        vm.startBroadcast(deployerKey);
        vault = new AgentSessionVault(TUSD8_QDAY, HANUM_ERC8004, OFFICIAL_AEVUM_8004);
        vm.stopBroadcast();
    }
}
