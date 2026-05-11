import { artifacts, deployScript } from "../rocketh/deploy.js";

export default deployScript(
  async ({ deploy, namedAccounts, showMessage }) => {
    const { firstAccount } = namedAccounts;

    showMessage("Deploying nft contract");
    await deploy("MyToken", {
      account: firstAccount,
      artifact: artifacts.MyToken,
      args: ["MyToken", "MT"],
    });
    showMessage("nft contract deployed successfully");
  },
  { tags: ["sourcechain", "all", "nft"] },
);
