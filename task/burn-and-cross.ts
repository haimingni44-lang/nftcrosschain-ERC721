import type { NewTaskActionFunction } from "hardhat/types/tasks";

import fs from "node:fs";
import path from "node:path";

import { networkConfig } from "../helper-hardhat-config.js";

const LINK_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
];

interface BurnAndCrossArgs {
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

const burnAndCross: NewTaskActionFunction<BurnAndCrossArgs> = async (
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
  const { ethers, provider } = connection;
  const [deployer] = await ethers.getSigners();

  const chainId = Number(connection.networkConfig.chainId);
  const sourceConfig = networkConfig[chainId];

  if (!sourceConfig) {
    throw new Error(`No networkConfig entry for chain id ${chainId}`);
  }

  const sourceWnft = readDeployment(net, "WrappedMyToken");
  const sourcePool = readDeployment(net, "NFTPoolBurnAndMint");
  const destinationPool = receiver
    ? undefined
    : readDeployment(destNet, "NFTPoolLockAndRelease");

  const destinationReceiver = receiver ?? destinationPool.address;
  const destinationChainSelector =
    chainSelector ?? sourceConfig.companionChainSelector;
  const destinationOwner = newOwner ?? deployer.address;

  const sourcePoolCode = await provider.request({
    method: "eth_getCode",
    params: [sourcePool.address, "latest"],
  });

  if (sourcePoolCode === "0x") {
    throw new Error(
      `${sourcePool.address} has no contract code on ${net}. Redeploy NFTPoolBurnAndMint before running burn-and-cross.`,
    );
  }

  const linkToken = await ethers.getContractAt(
    LINK_ABI,
    sourceConfig.linkToken,
    deployer,
  );
  const wnft = await ethers.getContractAt(
    "WrappedMyToken",
    sourceWnft.address,
    deployer,
  );
  const nftPoolBurnAndMint = await ethers.getContractAt(
    "NFTPoolBurnAndMint",
    sourcePool.address,
    deployer,
  );

  const deployedRouter = await nftPoolBurnAndMint.getRouter();

  if (deployedRouter.toLowerCase() !== sourceConfig.router.toLowerCase()) {
    throw new Error(
      `NFTPoolBurnAndMint was deployed with router ${deployedRouter}, but ${net} config uses ${sourceConfig.router}. Redeploy the destination pool before running burn-and-cross again.`,
    );
  }

  console.log(`source network: ${net}`);
  console.log(`destination network: ${destNet}`);
  console.log(`source WNFT: ${sourceWnft.address}`);
  console.log(`source pool: ${sourcePool.address}`);
  console.log(`source LINK: ${sourceConfig.linkToken}`);
  console.log(`destination receiver: ${destinationReceiver}`);
  console.log(`destination owner: ${destinationOwner}`);
  console.log(`destination chain selector: ${destinationChainSelector}`);
  console.log(`tokenId: ${tokenId}`);

  let tokenOwner: string;

  try {
    tokenOwner = await wnft.ownerOf(tokenId);
  } catch {
    throw new Error(
      `Wrapped tokenId ${tokenId} does not exist on ${net}. Run "npx hardhat check-wnft --network ${net}" and burn only a tokenId that exists.`,
    );
  }

  console.log(`wrapped token owner: ${tokenOwner}`);

  if (tokenOwner.toLowerCase() !== deployer.address.toLowerCase()) {
    throw new Error(
      `Wrapped tokenId ${tokenId} is owned by ${tokenOwner}, not ${deployer.address}. Use the owner wallet or choose another tokenId.`,
    );
  }

  const linkAmountWei = ethers.parseEther(linkAmount);

  if (linkAmountWei > 0n) {
    const deployerLinkBalance = await linkToken.balanceOf(deployer.address);
    console.log(`wallet LINK balance: ${ethers.formatEther(deployerLinkBalance)}`);

    if (deployerLinkBalance < linkAmountWei) {
      throw new Error(
        `Not enough LINK on ${net}: wallet ${deployer.address} has ${ethers.formatEther(
          deployerLinkBalance,
        )} LINK, but this task wants to transfer ${linkAmount} LINK. Get ${net} LINK from the Chainlink faucet or rerun with --link-amount 0 if the pool is already funded.`,
      );
    }

    console.log(`funding source pool with ${linkAmount} LINK...`);
    const transferTx = await linkToken.transfer(sourcePool.address, linkAmountWei);
    console.log(`LINK transfer tx: ${transferTx.hash}`);
    await transferTx.wait(confirmations);
  }

  const linkBalance = await linkToken.balanceOf(sourcePool.address);
  console.log(`source pool LINK balance: ${ethers.formatEther(linkBalance)}`);

  console.log("approving source pool to burn wrapped NFT...");
  const approveTx = await wnft.approve(sourcePool.address, tokenId);
  console.log(`approve tx: ${approveTx.hash}`);
  await approveTx.wait(confirmations);

  console.log("burning wrapped NFT and sending CCIP message...");
  const burnAndSendTx = await nftPoolBurnAndMint.lockAndSendNFT(
    tokenId,
    destinationOwner,
    destinationChainSelector,
    destinationReceiver,
  );

  console.log(`CCIP tx: ${burnAndSendTx.hash}`);
  await burnAndSendTx.wait(confirmations);

  console.log("burn-and-cross sent successfully");
};

export default burnAndCross;
