// agent.js — Otak AI Agent
// Menerima request, menjalankan validasi policy, dan mengeksekusi transaksi

const { validateTransaction, recordSpending, getPolicyStatus } = require('./policies');
const { getBalance, sendUSDC, getTransactionHistory, getWalletInfo, isDemoMode } = require('./treasury');
const config = require('./config');

// ============================================================
// DECISION LOG (in-memory)
// ============================================================
const decisionLog = [];

// ============================================================
// FUNGSI UTAMA
// ============================================================

/**
 * Proses satu permintaan pembayaran.
 * Alur: cek saldo → validasi policy → eksekusi → catat log
 *
 * @param {{ amount: number, recipient: string, category: string, reason: string }} request
 * @returns {Promise<object>} objek keputusan lengkap
 */
async function processPaymentRequest(request) {
  const timestamp = new Date().toISOString();
  const { amount, recipient, category, reason } = request;

  console.log(`\n╔══ [Agent] Request masuk ══════════════════════════`);
  console.log(`║  Jumlah    : ${amount} USDC`);
  console.log(`║  Penerima  : ${recipient}`);
  console.log(`║  Kategori  : ${category}`);
  console.log(`║  Alasan    : ${reason}`);
  console.log(`╚═══════════════════════════════════════════════════`);

  // ── Langkah 1: Ambil saldo treasury ──
  const balance = await getBalance();
  console.log(`[Agent] Saldo treasury : ${balance} USDC`);

  // ── Langkah 2: Validasi policy ──
  const policyCheck = validateTransaction(request, balance);
  console.log(`[Agent] Policy check   : ${policyCheck.approved ? '✅ DISETUJUI' : '❌ DITOLAK'}`);
  console.log(`[Agent] Alasan         : ${policyCheck.reason}`);

  const decision = {
    id:           `decision-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    request:      { amount, recipient, category, reason },
    balanceAtTime: balance,
    policyCheck,
    action:       null,
    result:       null,
  };

  // ── Langkah 3: Jika ditolak, selesai di sini ──
  if (!policyCheck.approved) {
    decision.action = 'REJECTED';
    decision.result = { success: false, message: policyCheck.reason };
    decisionLog.push(decision);
    return decision;
  }

  // ── Langkah 4: Eksekusi transfer USDC ──
  console.log(`[Agent] Mengeksekusi transfer...`);
  const txResult = await sendUSDC(
    recipient,
    amount,
    `${category}: ${reason}`
  );

  if (txResult.success) {
    recordSpending(amount);
    decision.action = 'APPROVED_AND_EXECUTED';
    decision.result = txResult;
    console.log(`[Agent] ✅ Berhasil! TxHash: ${txResult.txHash}`);
    if (txResult.explorerUrl) console.log(`[Agent] 🔗 Explorer: ${txResult.explorerUrl}`);
  } else {
    decision.action = 'EXECUTION_FAILED';
    decision.result = txResult;
    console.log(`[Agent] ❌ Eksekusi gagal: ${txResult.error}`);
  }

  decisionLog.push(decision);
  return decision;
}

/**
 * Ambil status lengkap agent (untuk endpoint /api/status)
 */
async function getAgentStatus() {
  const [balance, walletInfo, txHistory] = await Promise.all([
    getBalance(),
    getWalletInfo(),
    getTransactionHistory(),
  ]);

  const approved = decisionLog.filter(d => d.action === 'APPROVED_AND_EXECUTED').length;
  const rejected = decisionLog.filter(d => d.action === 'REJECTED').length;

  return {
    name:     config.agentName,
    status:   'ACTIVE',
    demoMode: isDemoMode(),
    wallet:   walletInfo,
    treasury: {
      balance,
      currency:    'USDC',
      blockchain:  'Arc',
      explorerUrl: config.arcExplorer,
    },
    policies:   getPolicyStatus(),
    stats: {
      totalDecisions: decisionLog.length,
      approved,
      rejected,
      successRate: decisionLog.length
        ? Math.round((approved / decisionLog.length) * 100)
        : 0,
    },
    recentTransactions: txHistory.slice(0, 5),
    lastActivity: decisionLog.length
      ? decisionLog[decisionLog.length - 1].timestamp
      : null,
  };
}

/** Ambil semua log keputusan (terbaru di atas) */
function getDecisionLog() {
  return [...decisionLog].reverse();
}

module.exports = { processPaymentRequest, getAgentStatus, getDecisionLog };
