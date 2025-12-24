const hre = require("hardhat");

async function main() {
  const signers = await hre.ethers.getSigners();
  
  if (signers.length === 0 || !signers[0]) {
    console.error("エラー: デプロイ用のアカウントが見つかりません。");
    console.error("PRIVATE_KEY環境変数が正しく設定されているか確認してください。");
    console.error("PRIVATE_KEYは0xで始まる66文字の形式である必要があります。");
    process.exit(1);
  }
  
  const deployer = signers[0];
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  // Deploy LazyNFT
  const LazyNFT = await hre.ethers.getContractFactory("LazyNFT");
  const baseURI = "https://api.example.com/metadata/";
  const lazyNFT = await LazyNFT.deploy(baseURI);
  await lazyNFT.waitForDeployment();
  const lazyNFTAddress = await lazyNFT.getAddress();
  console.log("LazyNFT deployed to:", lazyNFTAddress);

  // Deploy Marketplace
  const Marketplace = await hre.ethers.getContractFactory("Marketplace");
  const platformFeeRecipient = deployer.address; // Change this to your fee recipient
  const platformFeePercentage = 250; // 2.5% in basis points
  const marketplace = await Marketplace.deploy(platformFeeRecipient, platformFeePercentage);
  await marketplace.waitForDeployment();
  const marketplaceAddress = await marketplace.getAddress();
  console.log("Marketplace deployed to:", marketplaceAddress);

  console.log("\n=== Deployment Summary ===");
  console.log("LazyNFT Address:", lazyNFTAddress);
  console.log("Marketplace Address:", marketplaceAddress);
  console.log("Platform Fee Percentage:", platformFeePercentage, "(2.5%)");
  console.log("Platform Fee Recipient:", platformFeeRecipient);
  console.log("\nPlease update your .env file with these addresses:");
  console.log(`NEXT_PUBLIC_NFT_CONTRACT_ADDRESS=${lazyNFTAddress}`);
  console.log(`NEXT_PUBLIC_MARKETPLACE_CONTRACT_ADDRESS=${marketplaceAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

