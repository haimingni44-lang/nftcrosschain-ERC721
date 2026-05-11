import { artifacts, deployScript } from "../rocketh/deploy.js";
import { developmentChains, networkConfig } from "../helper-hardhat-config.js";

export default deployScript(
  async ({ deploy, get, name, namedAccounts, network, read, showMessage }) => {
    const { firstAccount } = namedAccounts;

    showMessage("NFTPoolLockAndRelease deploying...");
    let sourceChainRouter, linkTokenAddr;

    if(developmentChains.includes(name)) {
        const ccipSimulator = get("CCIPLocalSimulator");
        const ccipConfig = await read(ccipSimulator, {
        functionName: "configuration",
        });
        sourceChainRouter = ccipConfig[1];
        linkTokenAddr = ccipConfig[4];
    } else {
        sourceChainRouter = networkConfig[network.chain.id].router;
        linkTokenAddr = networkConfig[network.chain.id].linkToken;
    }


    const nft = get("MyToken");

    await deploy("NFTPoolLockAndRelease", {
      account: firstAccount,
      artifact: artifacts.NFTPoolLockAndRelease,
      args: [sourceChainRouter, linkTokenAddr, nft.address],
    });

    showMessage("NFTPoolLockAndRelease deployed successfully");
  },
  {
    tags: ["sourcechain", "all", "lock-release"],
    dependencies: ["ccip", "nft"],
  },
);
