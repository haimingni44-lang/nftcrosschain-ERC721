import { artifacts, deployScript } from "../rocketh/deploy.js";
import { developmentChains, networkConfig } from "../helper-hardhat-config.js";

export default deployScript(
  async ({ deploy, execute, get, name, namedAccounts, network, read, showMessage }) => {
    const { firstAccount } = namedAccounts;

    showMessage("NFTPoolBurnAndMint deploying...");

    let destinationChainRouter, linkTokenAddr;

    if(developmentChains.includes(name)) {
        const ccipSimulator = get("CCIPLocalSimulator");
        const ccipConfig = await read(ccipSimulator, {
        functionName: "configuration",
        });
        destinationChainRouter = ccipConfig[2];
        linkTokenAddr = ccipConfig[4];
    } else {
        destinationChainRouter = networkConfig[network.chain.id].router;
        linkTokenAddr = networkConfig[network.chain.id].linkToken;
    }

    const wnft = get("WrappedMyToken");

    const pool = await deploy("NFTPoolBurnAndMint", {
      account: firstAccount,
      artifact: artifacts.NFTPoolBurnAndMint,
      args: [destinationChainRouter, linkTokenAddr, wnft.address],
      gas: 5_500_000n,
    });

    await execute(wnft, {
      account: firstAccount,
      functionName: "transferOwnership",
      args: [pool.address],
      gas: 100_000n,
    });

    showMessage("NFTPoolBurnAndMint deployed successfully");
  },
  {
    tags: ["destinationchain", "all", "burn-mint"],
    dependencies: ["ccip", "wnft"],
  },
);
