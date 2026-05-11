import type { NewTaskActionFunction } from "hardhat/types/tasks";

import fs from "node:fs";
import path from "node:path";

import { networkConfig } from "../helper-hardhat-config.js";

const LINK_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
];

interface LockAndCrossArgs {
  net: string;
  destNet: string;
  tokenId: number;
  receiver?: string;
  newOwner?: string;
  chainSelector?: string;
  linkAmount: string;
  confirmations: number;
}

function readDeployment(net: string, contract: string) {
  const deploymentPath = path.join(
    process.cwd(),
    "deployments",
    net,
    `${contract}.json`,
  );

  if (!fs.existsSync(deploymentPath)) {
    throw new Error(`Deployment not found: ${deploymentPath}`);
  }

  return JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
}

const lockAndCross: NewTaskActionFunction<LockAndCrossArgs> = async (
  {
    net,
    destNet,
    tokenId,
    receiver,
    newOwner,
    chainSelector,
    linkAmount,
    confirmations,
  },
  hre,
) => {
  const connection = await (hre.network as any).create(net);
  const { ethers } = connection;
  const [deployer] = await ethers.getSigners();

  const chainId = Number(connection.networkConfig.chainId);
  const sourceConfig = networkConfig[chainId];

  if (!sourceConfig) {
    throw new Error(`No networkConfig entry for chain id ${chainId}`);
  }

  const sourceNft = readDeployment(net, "MyToken");
  const sourcePool = readDeployment(net, "NFTPoolLockAndRelease");
  const destinationPool = receiver
    ? undefined
    : readDeployment(destNet, "NFTPoolBurnAndMint");

  const destinationReceiver = receiver ?? destinationPool.address;
  const destinationChainSelector =
    chainSelector ?? sourceConfig.companionChainSelector;
  const destinationOwner = newOwner ?? deployer.address;

  const linkToken = await ethers.getContractAt(
    LINK_ABI,
    sourceConfig.linkToken,
    deployer,
  );
  const nft = await ethers.getContractAt("MyToken", sourceNft.address, deployer);
  const nftPoolLockAndRelease = await ethers.getContractAt(
    "NFTPoolLockAndRelease",
    sourcePool.address,
    deployer,
  );

  const deployedRouter = await nftPoolLockAndRelease.getRouter();

  if (deployedRouter.toLowerCase() !== sourceConfig.router.toLowerCase()) {
    throw new Error(
      `NFTPoolLockAndRelease was deployed with router ${deployedRouter}, but ${net} config now uses ${sourceConfig.router}. Redeploy the source pool before running lock-and-cross again.`,
    );
  }

  console.log(`source network: ${net}`);
  console.log(`destination network: ${destNet}`);
  console.log(`source NFT: ${sourceNft.address}`);
  console.log(`source pool: ${sourcePool.address}`);
  console.log(`destination receiver: ${destinationReceiver}`);
  console.log(`destination owner: ${destinationOwner}`);
  console.log(`destination chain selector: ${destinationChainSelector}`);
  console.log(`tokenId: ${tokenId}`);

  const linkAmountWei = ethers.parseEther(linkAmount);

  if (linkAmountWei > 0n) {
    const deployerLinkBalance = await linkToken.balanceOf(deployer.address);

    if (deployerLinkBalance < linkAmountWei) {
      throw new Error(
        `Not enough LINK on ${net}: wallet ${deployer.address} has ${ethers.formatEther(
          deployerLinkBalance,
        )} LINK, but this task wants to transfer ${linkAmount} LINK. Get Sepolia LINK from the Chainlink faucet or rerun with --link-amount 0 if the pool is already funded.`,
      );
    }

    console.log(`funding source pool with ${linkAmount} LINK...`);
    const transferTx = await linkToken.transfer(sourcePool.address, linkAmountWei);
    console.log(`LINK transfer tx: ${transferTx.hash}`);
    await transferTx.wait(confirmations);
  }

  const linkBalance = await linkToken.balanceOf(sourcePool.address);
  console.log(`source pool LINK balance: ${ethers.formatEther(linkBalance)}`);

  console.log("approving source pool to transfer NFT...");
  const approveTx = await nft.approve(sourcePool.address, tokenId);
  console.log(`approve tx: ${approveTx.hash}`);
  await approveTx.wait(confirmations);

  console.log("locking NFT and sending CCIP message...");
  const lockAndSendTx = await nftPoolLockAndRelease.lockAndSendNFT(
    tokenId,
    destinationOwner,
    destinationChainSelector,
    destinationReceiver,
  );

  console.log(`CCIP tx: ${lockAndSendTx.hash}`);
  await lockAndSendTx.wait(confirmations);

  console.log("lock-and-cross sent successfully");
};

export default lockAndCross;
