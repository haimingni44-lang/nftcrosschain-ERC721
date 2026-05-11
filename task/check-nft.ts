import type { NewTaskActionFunction } from "hardhat/types/tasks";

import fs from "node:fs";
import path from "node:path";

interface CheckNftArgs {
  net: string;
  contract: string;
  tokenId: number;
  address?: string;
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

const checkNft: NewTaskActionFunction<CheckNftArgs> = async (
  { net, contract, tokenId, address },
  hre,
) => {
  const deployment = address ? undefined : readDeployment(net, contract);
  const contractAddress = address ?? deployment.address;
  const { ethers } = await (hre.network as any).create(net);
  const [deployer] = await ethers.getSigners();
  const nft = await ethers.getContractAt(contract, contractAddress, deployer);

  console.log(`network: ${net}`);
  console.log(`contract: ${contract}`);
  console.log(`address: ${contractAddress}`);
  console.log(`deployer: ${deployer.address}`);

  if (typeof nft.name === "function") {
    console.log(`name: ${await nft.name()}`);
  }

  if (typeof nft.symbol === "function") {
    console.log(`symbol: ${await nft.symbol()}`);
  }

  if (typeof nft.totalSupply === "function") {
    console.log(`totalSupply: ${(await nft.totalSupply()).toString()}`);
  }

  if (typeof nft.balanceOf === "function") {
    try {
      console.log(
        `balanceOf(deployer): ${(await nft.balanceOf(deployer.address)).toString()}`,
      );
    } catch {
      console.log("balanceOf(deployer): call reverted");
    }
  }

  try {
    console.log(`ownerOf(${tokenId}): ${await nft.ownerOf(tokenId)}`);
  } catch {
    console.log(`ownerOf(${tokenId}): token does not exist or call reverted`);
  }

  if (typeof nft.tokenURI === "function") {
    try {
      console.log(`tokenURI(${tokenId}): ${await nft.tokenURI(tokenId)}`);
    } catch {
      console.log(`tokenURI(${tokenId}): token does not exist or call reverted`);
    }
  }
};

export default checkNft;
