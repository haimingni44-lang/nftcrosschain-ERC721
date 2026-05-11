import type { NewTaskActionFunction } from "hardhat/types/tasks";

import fs from "node:fs";
import path from "node:path";

interface MintNftArgs {
  net: string;
  contract: string;
  to?: string;
  confirmations: number;
}

const mintNft: NewTaskActionFunction<MintNftArgs> = async (
  { net, contract, to, confirmations },
  hre,
) => {
  const deploymentPath = path.join(
    process.cwd(),
    "deployments",
    net,
    `${contract}.json`,
  );
  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));

  const { ethers } = await (hre.network as any).create(net);
  const [deployer] = await ethers.getSigners();
  const recipient = to ?? deployer.address;
  const nft = await ethers.getContractAt(contract, deployment.address, deployer);

  console.log(`network: ${net}`);
  console.log(`contract: ${contract}`);
  console.log(`address: ${deployment.address}`);
  console.log(`minting to: ${recipient}`);

  const tx = await nft.safeMint(recipient);
  console.log(`tx: ${tx.hash}`);
  await tx.wait(confirmations);

  console.log("NFT minted successfully");
};

export default mintNft;
