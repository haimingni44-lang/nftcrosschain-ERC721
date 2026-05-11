import { artifacts, deployScript } from "../rocketh/deploy.js";

export default deployScript(
  async ({ deploy, namedAccounts, showMessage }) => {
    const { firstAccount } = namedAccounts;

    showMessage("Deploying wnft contract");
    await deploy("WrappedMyToken", {
      account: firstAccount,
      artifact: artifacts.WrappedMyToken,
      args: ["WrappedMyToken", "WMT"],
      gas: 5_500_000n,
    });
    showMessage("wnft contract deployed successfully");
  },
  { tags: ["destinationchain", "all", "wnft"] },
);
