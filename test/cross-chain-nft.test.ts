import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("cross-chain NFT", function () {
  let firstAccount: string;
  let ccipSimulator: any;
  let nft: any;
  let nftPoolLockAndRelease: any;
  let wnft: any;
  let nftPoolBurnAndMint: any;
  let chainSelector;

  beforeEach(async function () {
    const [deployer] = await ethers.getSigners();
    firstAccount = deployer.address;

    ccipSimulator = await ethers.deployContract("CCIPLocalSimulator");
    nft = await ethers.deployContract("MyToken", ["MyToken", "MT"]);
    wnft = await ethers.deployContract("WrappedMyToken", [
      "WrappedMyToken",
      "WMT",
    ]);

    const ccipConfig = await ccipSimulator.configuration();
    const sourceChainRouter = ccipConfig[1];
    const destinationChainRouter = ccipConfig[2];
    const linkToken = ccipConfig[4];

    nftPoolLockAndRelease = await ethers.deployContract(
      "NFTPoolLockAndRelease",
      [sourceChainRouter, linkToken, await nft.getAddress()],
    );

    nftPoolBurnAndMint = await ethers.deployContract("NFTPoolBurnAndMint", [
      destinationChainRouter,
      linkToken,
      await wnft.getAddress(),
    ]);

    await wnft.transferOwnership(await nftPoolBurnAndMint.getAddress());

    const chainConfig = await ccipSimulator.configuration();
    chainSelector = chainConfig.chainSelector_;
  });

  describe("source chain -> destination chain", function () {
    it("mints an NFT from the NFT contract", async function () {
      await nft.safeMint(firstAccount);

      const owner = await nft.ownerOf(0);
      expect(owner).to.equal(firstAccount);
    });

    it("test if user can lock the nft in the pool and send ccip message on the source chain", async function () {
        await nft.safeMint(firstAccount);
        const lockAndReleaseAddress = await nftPoolLockAndRelease.getAddress();
        const burnAndMintAddress = await nftPoolBurnAndMint.getAddress();

        await nft.approve(lockAndReleaseAddress, 0);
        await ccipSimulator.requestLinkFromFaucet(lockAndReleaseAddress, ethers.parseEther("10"));
        await nftPoolLockAndRelease.lockAndSendNFT(0, firstAccount, chainSelector, burnAndMintAddress);
        const owner = await nft.ownerOf(0);    
        expect(owner).to.equal(lockAndReleaseAddress);
    });

    it("test if user can get a wrapped nft in destination chain", async function () {
      const lockAndReleaseAddress = await nftPoolLockAndRelease.getAddress();
      const burnAndMintAddress = await nftPoolBurnAndMint.getAddress();

      await nft.safeMint(firstAccount);
      await nft.approve(lockAndReleaseAddress, 0);
      await ccipSimulator.requestLinkFromFaucet(lockAndReleaseAddress, ethers.parseEther("10"));
      await nftPoolLockAndRelease.lockAndSendNFT(0, firstAccount, chainSelector, burnAndMintAddress);

      const owner = await wnft.ownerOf(0);
      expect(owner).to.equal(firstAccount);
    });
  });

  describe("destination chain -> source chain", function () {
    it("test if user can burn the wrapped nft in the pool and send ccip message on the destination chain", async function () {
      const lockAndReleaseAddress = await nftPoolLockAndRelease.getAddress();
      const burnAndMintAddress = await nftPoolBurnAndMint.getAddress();

      await nft.safeMint(firstAccount);
      await nft.approve(lockAndReleaseAddress, 0);
      await ccipSimulator.requestLinkFromFaucet(lockAndReleaseAddress, ethers.parseEther("10"));
      await nftPoolLockAndRelease.lockAndSendNFT(0, firstAccount, chainSelector, burnAndMintAddress);

      expect(await nft.ownerOf(0)).to.equal(lockAndReleaseAddress);
      expect(await wnft.ownerOf(0)).to.equal(firstAccount);
      expect(await wnft.totalSupply()).to.equal(1);

      await wnft.approve(burnAndMintAddress, 0);
      await ccipSimulator.requestLinkFromFaucet(burnAndMintAddress, ethers.parseEther("10"));
      await expect(
        nftPoolBurnAndMint.lockAndSendNFT(
          0,
          firstAccount,
          chainSelector,
          lockAndReleaseAddress,
        ),
      ).to.emit(nftPoolBurnAndMint, "MessageSent");

      expect(await wnft.totalSupply()).to.equal(0);
      expect(await nft.ownerOf(0)).to.equal(firstAccount);
    });

    it("test if user can get the original nft back in source chain after burning the wrapped nft in destination chain", async function () {
      const lockAndReleaseAddress = await nftPoolLockAndRelease.getAddress();
      const burnAndMintAddress = await nftPoolBurnAndMint.getAddress();

      await nft.safeMint(firstAccount);
      await nft.approve(lockAndReleaseAddress, 0);
      await ccipSimulator.requestLinkFromFaucet(lockAndReleaseAddress, ethers.parseEther("10"));
      await nftPoolLockAndRelease.lockAndSendNFT(0, firstAccount, chainSelector, burnAndMintAddress);

      await wnft.approve(burnAndMintAddress, 0);
      await ccipSimulator.requestLinkFromFaucet(burnAndMintAddress, ethers.parseEther("10"));
      await nftPoolBurnAndMint.lockAndSendNFT(0, firstAccount, chainSelector, lockAndReleaseAddress);

      const owner = await nft.ownerOf(0);
      expect(owner).to.equal(firstAccount);
    });
  });
});
