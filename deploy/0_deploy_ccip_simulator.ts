import { artifacts, deployScript } from "../rocketh/deploy.js";
import { developmentChains } from "../helper-hardhat-config.js";

export default deployScript(
  async ({ deploy, name, namedAccounts, showMessage }) => {
    if (developmentChains.includes(name)) {
        const { firstAccount } = namedAccounts;

        showMessage("Deploying CCIP Simulator contract");
        await deploy("CCIPLocalSimulator", {
            account: firstAccount,
            artifact: artifacts.CCIPLocalSimulator,
            args: [],
        });
        showMessage("CCIP Simulator contract deployed successfully");
    }
  },
  { tags: ["test", "all", "ccip"] },
);
