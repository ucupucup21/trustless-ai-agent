// policies.js — Guardrail & Policy Engine
// Setiap transaksi WAJIB lolos semua cek di sini sebelum dieksekusi

// ============================================================
// KONFIGURASI POLICY (ubah sesuai kebutuhan)
// ============================================================
const POLICIES = {
  maxPerTransaction:  10,     // Maks USDC per 1 transaksi
  dailySpendingLimit: 50,     // Maks total pengeluaran per hari
  minimumBalance:     1,      // Saldo minimum yang harus selalu ada di treasury
  allowedCategories: [
    'api_payment',     // Bayar akses API eksternal
    'service_fee',     // Biaya layanan
    'reward',          // Reward kontributor/user
    'escrow_release',  // Pelepasan dana escrow
  ],
  // Kosongkan array ini agar semua alamat diizinkan.
  // Isi dengan alamat 0x... untuk mengaktifkan whitelist.
  allowedRecipients: [],
};

// ============================================================
// STATE HARIAN (in-memory — reset tiap hari)
// ============================================================
let dailySpent    = 0;
let lastResetDate = new Date().toDateString();

function resetIfNewDay() {
  const today = new Date().toDateString();
  if (today !== lastResetDate) {
    dailySpent    = 0;
    lastResetDate = today;
  }
}

// ============================================================
// FUNGSI UTAMA
// ============================================================

/**
 * Validasi apakah request transaksi boleh dieksekusi.
 * @param {{ amount: number, recipient: string, category: string }} req
 * @param {number} currentBalance - Saldo treasury saat ini
 * @returns {{ approved: boolean, reason: string }}
 */
function validateTransaction(req, currentBalance) {
  resetIfNewDay();
  const { amount, recipient, category } = req;

  if (isNaN(amount) || amount <= 0)
    return { approved: false, reason: 'Jumlah harus lebih dari 0' };

  if (amount > POLICIES.maxPerTransaction)
    return {
      approved: false,
      reason: `Jumlah ${amount} USDC melebihi batas per transaksi (${POLICIES.maxPerTransaction} USDC)`,
    };

  if (dailySpent + amount > POLICIES.dailySpendingLimit)
    return {
      approved: false,
      reason: `Batas harian akan terlampaui. Sudah terpakai: ${dailySpent} USDC, limit: ${POLICIES.dailySpendingLimit} USDC`,
    };

  if (!POLICIES.allowedCategories.includes(category))
    return {
      approved: false,
      reason: `Kategori '${category}' tidak diizinkan. Kategori valid: ${POLICIES.allowedCategories.join(', ')}`,
    };

  if (currentBalance - amount < POLICIES.minimumBalance)
    return {
      approved: false,
      reason: `Saldo tidak cukup. Saldo saat ini: ${currentBalance} USDC, minimum wajib tersisa: ${POLICIES.minimumBalance} USDC`,
    };

  if (
    POLICIES.allowedRecipients.length > 0 &&
    !POLICIES.allowedRecipients.includes(recipient)
  )
    return {
      approved: false,
      reason: `Alamat penerima '${recipient}' tidak ada dalam whitelist`,
    };

  return { approved: true, reason: 'Semua policy terpenuhi' };
}

/** Catat pengeluaran setelah transaksi berhasil */
function recordSpending(amount) {
  resetIfNewDay();
  dailySpent += amount;
}

/** Ambil snapshot status policy saat ini */
function getPolicyStatus() {
  resetIfNewDay();
  return {
    maxPerTransaction:    POLICIES.maxPerTransaction,
    dailySpendingLimit:   POLICIES.dailySpendingLimit,
    dailySpent:           parseFloat(dailySpent.toFixed(4)),
    remainingDailyBudget: parseFloat((POLICIES.dailySpendingLimit - dailySpent).toFixed(4)),
    minimumBalance:       POLICIES.minimumBalance,
    allowedCategories:    POLICIES.allowedCategories,
    whitelistActive:      POLICIES.allowedRecipients.length > 0,
  };
}

module.exports = { validateTransaction, recordSpending, getPolicyStatus };
