import type { NewTaskActionFunction } from "hardhat/types/tasks";

import fs from "node:fs";
import path from "node:path";

interface CheckWnftArgs {
  net?: string;
  contract: string;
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

async function readOptional<T>(
  label: string,
  fn: () => Promise<T>,
  format: (value: T) => string = (value) => String(value),
) {
  try {
    console.log(`${label}: ${format(await fn())}`);
  } catch {
    console.log(`${label}: call reverted or returned empty data`);
  }
}

const checkWnft: NewTaskActionFunction<CheckWnftArgs> = async (
  { net, contract, address },
  hre,
) => {
  const networkName = net ?? hre.globalOptions.network ?? "amoy";
  const deployment = address
    ? undefined
    : readDeployment(networkName, contract);
  const contractAddress = address ?? deployment.address;

  const connection = await (hre.network as any).create(networkName);
  const { ethers, provider } = connection;
  const [deployer] = await ethers.getSigners();
  const wnft = await ethers.getContractAt(contract, contractAddress, deployer);
  const chainId = await provider.request({ method: "eth_chainId" });
  const blockNumber = await provider.request({ method: "eth_blockNumber" });
  const code = await provider.request({
    method: "eth_getCode",
    params: [contractAddress, "latest"],
  });

  console.log(`network: ${networkName}`);
  console.log(`chainId: ${Number(chainId)}`);
  console.log(`blockNumber: ${Number(blockNumber)}`);
  console.log(`contract: ${contract}`);
  console.log(`address: ${contractAddress}`);
  console.log(`deployer: ${deployer.address}`);
  console.log(`code size: ${(code.length - 2) / 2} bytes`);

  if (code === "0x") {
    const txHash = deployment?.transaction?.hash;

    if (txHash !== undefined) {
      const receipt = await provider.request({
        method: "eth_getTransactionReceipt",
        params: [txHash],
      });

      console.log(`deployment tx: ${txHash}`);
      console.log(`deployment status: ${receipt?.status ?? "unknown"}`);
      console.log(`deployment gasUsed: ${receipt?.gasUsed ?? "unknown"}`);
    }

    throw new Error(
      `${contractAddress} has no contract code on ${networkName}. The deployment file is stale or the contract was deployed on a different network. Redeploy WrappedMyToken and NFTPoolBurnAndMint on ${networkName}.`,
    );
  }

  await readOptional("name", () => wnft.name());

  if (typeof wnft.symbol === "function") {
    await readOptional("symbol", () => wnft.symbol());
  }

  let totalSupply = 0n;

  if (typeof wnft.totalSupply === "function") {
    try {
      totalSupply = await wnft.totalSupply();
    } catch {
      console.log("totalSupply: call reverted or returned empty data");
    }
  }

  console.log(`totalSupply: ${totalSupply.toString()}`);

  if (typeof wnft.balanceOf === "function") {
    await readOptional(
      "balanceOf(deployer)",
      () => wnft.balanceOf(deployer.address),
      (value) => value.toString(),
    );
  }

  for (let tokenIndex = 0n; tokenIndex < totalSupply; tokenIndex += 1n) {
    let tokenId = tokenIndex;

    if (typeof wnft.tokenByIndex === "function") {
      tokenId = await wnft.tokenByIndex(tokenIndex);
    }

    const owner = await wnft.ownerOf(tokenId);
    console.log(`tokenId ${tokenId.toString()}: ${owner}`);
  }
};

export default checkWnft;
