import type { HardhatPlugin } from "hardhat/types/plugins";

import { task } from "hardhat/config";
import { ArgumentType } from "hardhat/types/arguments";

const localTasksPlugin: HardhatPlugin = {
  id: "crosschain-nft-tasks",
  tasks: [
    task("check-nft", "Check an NFT deployment owner/tokenURI/totalSupply")
      .addOption({
        name: "net",
        description: "Network name to read from, e.g. sepolia or amoy",
        defaultValue: "sepolia",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "contract",
        description: "Deployment/contract name",
        defaultValue: "MyToken",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "tokenId",
        description: "Token id to check",
        defaultValue: 0,
        type: ArgumentType.INT,
      })
      .addOption({
        name: "address",
        description: "Override contract address",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .setAction(() => import("./check-nft.js"))
      .build(),
    task("check-wnft", "Check all WrappedMyToken NFTs on a network")
      .addOption({
        name: "net",
        description: "Network name to read from; defaults to --network or amoy",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .addOption({
        name: "contract",
        description: "Deployment/contract name",
        defaultValue: "WrappedMyToken",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "address",
        description: "Override contract address",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .setAction(() => import("./check-wnft.js"))
      .build(),
    task("mint-nft", "Mint a MyToken NFT to the configured deployer")
      .addOption({
        name: "net",
        description: "Network name to mint on, e.g. sepolia",
        defaultValue: "sepolia",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "contract",
        description: "Deployment/contract name",
        defaultValue: "MyToken",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "to",
        description: "Recipient address; defaults to the deployer",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .addOption({
        name: "confirmations",
        description: "Number of confirmations to wait for",
        defaultValue: 1,
        type: ArgumentType.INT,
      })
      .setAction(() => import("./mint-nft.js"))
      .build(),
    task("lock-and-cross", "Lock a source NFT and send it through CCIP")
      .addOption({
        name: "net",
        description: "Source network name, e.g. sepolia",
        defaultValue: "sepolia",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "destNet",
        description: "Destination network name, e.g. amoy",
        defaultValue: "amoy",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "tokenId",
        description: "Token id to lock and cross",
        defaultValue: 0,
        type: ArgumentType.INT,
      })
      .addOption({
        name: "receiver",
        description: "Destination pool address; defaults to NFTPoolBurnAndMint deployment",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .addOption({
        name: "newOwner",
        description: "Owner of the wrapped NFT on destination; defaults to deployer",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .addOption({
        name: "chainSelector",
        description: "Destination CCIP chain selector; defaults from helper config",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .addOption({
        name: "linkAmount",
        description: "LINK amount to transfer to the source pool before sending",
        defaultValue: "1",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "confirmations",
        description: "Number of confirmations to wait for",
        defaultValue: 1,
        type: ArgumentType.INT,
      })
      .setAction(() => import("./lock-and-cross.js"))
      .build(),
    task("burn-and-cross", "Burn a wrapped NFT and send it back through CCIP")
      .addOption({
        name: "net",
        description: "Source network name, e.g. amoy",
        defaultValue: "amoy",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "destNet",
        description: "Destination network name, e.g. sepolia",
        defaultValue: "sepolia",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "tokenId",
        description: "Wrapped token id to burn and cross",
        defaultValue: 0,
        type: ArgumentType.INT,
      })
      .addOption({
        name: "receiver",
        description: "Destination pool address; defaults to NFTPoolLockAndRelease deployment",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .addOption({
        name: "newOwner",
        description: "Owner of the released NFT on destination; defaults to deployer",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .addOption({
        name: "chainSelector",
        description: "Destination CCIP chain selector; defaults from helper config",
        defaultValue: undefined,
        type: ArgumentType.STRING_WITHOUT_DEFAULT,
      })
      .addOption({
        name: "linkAmount",
        description: "LINK amount to transfer to the source pool before sending",
        defaultValue: "1",
        type: ArgumentType.STRING,
      })
      .addOption({
        name: "confirmations",
        description: "Number of confirmations to wait for",
        defaultValue: 1,
        type: ArgumentType.INT,
      })
      .setAction(() => import("./burn-and-cross.js"))
      .build(),
  ],
  npmPackage: "crosschain-nft",
};

export default localTasksPlugin;
