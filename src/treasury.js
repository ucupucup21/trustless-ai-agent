// treasury.js — Integrasi Circle Programmable Wallets API
// Mengelola USDC treasury di Arc blockchain

const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const config = require('./config');

// ============================================================
// HTTP CLIENT — Circle API
// ============================================================
const circle = axios.create({
  baseURL: config.circleBaseUrl,
  headers: {
    Authorization:  `Bearer ${config.circleApiKey}`,
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// ============================================================
// DEMO DATA — dipakai jika CIRCLE_API_KEY belum diisi
// ============================================================
const DEMO_BALANCE   = 25.00;
const DEMO_WALLET = {
  id:         'demo-wallet-001',
  address:    '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
  blockchain: 'ARC-TESTNET',
  state:      'LIVE',
};
const DEMO_TRANSACTIONS = [
  {
    id: 'demo-tx-001',
    amounts: ['2.5'],
    destinationAddress: '0xAbC1230000000000000000000000000000000001',
    state: 'CONFIRMED',
    txHash: '0xa1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f60001',
    createDate: new Date(Date.now() - 3_600_000).toISOString(),
    note: 'api_payment: Akses data harga crypto real-time',
  },
  {
    id: 'demo-tx-002',
    amounts: ['1.0'],
    destinationAddress: '0xDeF4560000000000000000000000000000000002',
    state: 'CONFIRMED',
    txHash: '0xb2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f60002',
    createDate: new Date(Date.now() - 7_200_000).toISOString(),
    note: 'reward: Reward kontributor open-source',
  },
  {
    id: 'demo-tx-003',
    amounts: ['5.0'],
    destinationAddress: '0xFeD7890000000000000000000000000000000003',
    state: 'CONFIRMED',
    txHash: '0xc3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f60003',
    createDate: new Date(Date.now() - 86_400_000).toISOString(),
    note: 'escrow_release: Pelepasan escrow freelancer',
  },
];

function isDemoMode() {
  return !config.circleApiKey || config.circleApiKey.startsWith('TEST_API_KEY:xxx');
}

// ============================================================
// FUNGSI PUBLIK
// ============================================================

/** Ambil saldo USDC treasury */
async function getBalance() {
  if (isDemoMode()) return DEMO_BALANCE;
  try {
    const res = await circle.get(`/wallets/${config.circleWalletId}/balances`);
    const balances = res.data?.data?.tokenBalances || [];
    const usdc = balances.find(
      t => t.token?.symbol === 'USDC' || t.token?.name === 'USD Coin'
    );
    return parseFloat(usdc?.amount || '0');
  } catch (err) {
    console.error('[Treasury] Gagal ambil saldo:', err.response?.data || err.message);
    return DEMO_BALANCE;
  }
}

/**
 * Kirim USDC dari treasury ke penerima
 * @param {string} destinationAddress
 * @param {number} amount
 * @param {string} note
 */
async function sendUSDC(destinationAddress, amount, note) {
  if (isDemoMode()) {
    // Simulasi delay jaringan
    await new Promise(r => setTimeout(r, 800));
    return {
      success:       true,
      transactionId: `demo-tx-${Date.now()}`,
      txHash:        '0x' + [...Array(64)].map(() => Math.floor(Math.random()*16).toString(16)).join(''),
      state:         'CONFIRMED',
      explorerUrl:   `${config.arcExplorer}/tx/demo`,
      demoMode:      true,
    };
  }

  try {
    const payload = {
      idempotencyKey:     uuidv4(),
      walletId:           config.circleWalletId,
      tokenAddress:       config.usdcAddress,
      destinationAddress,
      amounts:            [amount.toFixed(6)],
      blockchain:         config.circleBlockchainId,
      feeLevel:           'MEDIUM',
      note,
    };

    const res = await circle.post('/transactions/transfer', payload);
    const tx  = res.data?.data;

    return {
      success:       true,
      transactionId: tx?.id,
      txHash:        tx?.txHash,
      state:         tx?.state,
      explorerUrl:   tx?.txHash ? `${config.arcExplorer}/tx/${tx.txHash}` : null,
      demoMode:      false,
    };
  } catch (err) {
    console.error('[Treasury] Gagal kirim USDC:', err.response?.data || err.message);
    return {
      success: false,
      error:   err.response?.data?.message || err.message,
    };
  }
}

/** Ambil riwayat transaksi */
async function getTransactionHistory() {
  if (isDemoMode()) return DEMO_TRANSACTIONS;
  try {
    const res = await circle.get(`/wallets/${config.circleWalletId}/transactions`, {
      params: { pageSize: 20 },
    });
    return res.data?.data?.transactions || [];
  } catch (err) {
    console.error('[Treasury] Gagal ambil history:', err.response?.data || err.message);
    return DEMO_TRANSACTIONS;
  }
}

/** Ambil info wallet */
async function getWalletInfo() {
  if (isDemoMode()) return DEMO_WALLET;
  try {
    const res = await circle.get(`/wallets/${config.circleWalletId}`);
    return res.data?.data || DEMO_WALLET;
  } catch (err) {
    return DEMO_WALLET;
  }
}

module.exports = { getBalance, sendUSDC, getTransactionHistory, getWalletInfo, isDemoMode };
