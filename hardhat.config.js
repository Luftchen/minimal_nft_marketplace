require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// PRIVATE_KEYを正規化する関数（空白、改行、コメントを削除）
function getPrivateKey() {
  if (!process.env.PRIVATE_KEY) {
    return [];
  }
  
  // 空白と改行を削除
  let privateKey = process.env.PRIVATE_KEY.trim();
  
  // コメント（#以降）を削除
  const commentIndex = privateKey.indexOf('#');
  if (commentIndex !== -1) {
    privateKey = privateKey.substring(0, commentIndex).trim();
  }
  
  // すべての空白文字を削除
  privateKey = privateKey.replace(/\s+/g, '');
  
  // バリデーション: 0xで始まり、66文字である必要がある
  if (!privateKey.startsWith('0x')) {
    return [];
  }
  
  if (privateKey.length !== 66) {
    return [];
  }
  
  // 16進数文字のみかチェック
  const hexPattern = /^0x[0-9a-fA-F]{64}$/;
  if (!hexPattern.test(privateKey)) {
    return [];
  }
  
  return [privateKey];
}

/** @type {import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhat: {
      chainId: 1337,
    },
    polygon: {
      url: process.env.POLYGON_RPC_URL || "https://polygon-rpc.com",
      accounts: getPrivateKey(),
      chainId: 137,
    },
    amoy: {
      url: process.env.AMOY_RPC_URL || "https://rpc-amoy.polygon.technology/",
      accounts: getPrivateKey(),
      chainId: 80002,
    },
    mumbai: {
      url: process.env.MUMBAI_RPC_URL || "https://rpc-mumbai.maticvigil.com",
      accounts: getPrivateKey(),
      chainId: 80001,
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};

