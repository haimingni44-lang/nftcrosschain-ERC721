import hardhatToolboxMochaEthersPlugin from "@nomicfoundation/hardhat-toolbox-mocha-ethers";
import hardhatDeployPlugin from "hardhat-deploy";
import envEnc from "@chainlink/env-enc";
import { configVariable, defineConfig } from "hardhat/config";
import localTasksPlugin from "./task/index.js";

envEnc.config();

export default defineConfig({
  plugins: [hardhatToolboxMochaEthersPlugin, hardhatDeployPlugin, localTasksPlugin],
  solidity: {
    profiles: {
      default: {
        version: "0.8.28",
      },
      production: {
        version: "0.8.28",
        settings: {
          optimizer: {
            enabled: true,
            runs: 200,
          },
        },
      },
    },
  },
  namedAccounts: {
    firstAccount: {
      default: 0,
    },
  },
  networks: {
    hardhatMainnet: {
      type: "edr-simulated",
      chainType: "l1",
    },
    hardhatOp: {
      type: "edr-simulated",
      chainType: "op",
    },
    sepolia: {
      type: "http",
      chainType: "l1",
      chainId: 11155111,
      url: configVariable("SEPOLIA_RPC_URL"),
      accounts: [configVariable("PRIVATE_KEY")],
      companionNetworks: {
        destinationChain:"amoy"
      }
    },
    amoy: {
      type: "http",
      chainType: "l1",
      chainId: 80002,
      url: configVariable("AMOY_RPC_URL"),
      accounts: [configVariable("PRIVATE_KEY")],
      companionNetworks: {
        destinationChain:"sepolia"
      }
    },
  },
});
