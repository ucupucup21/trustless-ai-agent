// config.js — Konfigurasi utama aplikasi
require('dotenv').config();

module.exports = {
  // Circle
  circleApiKey:      process.env.CIRCLE_API_KEY     || '',
  circleWalletId:    process.env.CIRCLE_WALLET_ID   || '',
  circleEntitySecret:process.env.CIRCLE_ENTITY_SECRET || '',
  circleBaseUrl:     'https://api.circle.com/v1/w3s',

  // Arc Testnet (EVM-compatible L1)
  arcRpcUrl:         process.env.ARC_RPC_URL    || 'https://rpc-testnet.arc.io',
  arcChainId:        process.env.ARC_CHAIN_ID   || '1313161555',
  arcExplorer:       process.env.ARC_EXPLORER   || 'https://explorer-testnet.arc.io',

  // USDC Contract Address di Arc Testnet
  usdcAddress:       '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',

  // Circle Blockchain ID untuk Arc Testnet
  circleBlockchainId: 'ARC-TESTNET',

  // Server
  port:      process.env.PORT        || 3000,
  agentName: process.env.AGENT_NAME  || 'TrustlessAgent',
};
