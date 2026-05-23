// index.js — Server utama & REST API
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const config  = require('./config');
const { processPaymentRequest, getAgentStatus, getDecisionLog } = require('./agent');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// ============================================================
// API ROUTES
// ============================================================

/**
 * GET /api/health
 * Health check — pastikan server aktif
 */
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'OK',
    agent:  config.agentName,
    time:   new Date().toISOString(),
  });
});

/**
 * GET /api/status
 * Saldo treasury, info wallet, statistik, dan policy aktif
 *
 * Contoh response:
 * {
 *   "success": true,
 *   "data": {
 *     "name": "MyTrustlessAgent",
 *     "status": "ACTIVE",
 *     "demoMode": true,
 *     "treasury": { "balance": 25, "currency": "USDC", "blockchain": "Arc" },
 *     "policies": { "maxPerTransaction": 10, "dailySpendingLimit": 50, ... },
 *     "stats": { "totalDecisions": 3, "approved": 2, "rejected": 1 }
 *   }
 * }
 */
app.get('/api/status', async (_req, res) => {
  try {
    const data = await getAgentStatus();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/pay
 * Minta agent untuk memproses pembayaran USDC
 *
 * Body JSON:
 * {
 *   "amount":    2.5,
 *   "recipient": "0xAbC123...",
 *   "category":  "api_payment",
 *   "reason":    "Akses data harga crypto real-time"
 * }
 *
 * Response jika disetujui:
 * {
 *   "success": true,
 *   "data": {
 *     "action": "APPROVED_AND_EXECUTED",
 *     "result": { "txHash": "0x...", "state": "CONFIRMED", "explorerUrl": "..." }
 *   }
 * }
 *
 * Response jika ditolak:
 * {
 *   "success": false,
 *   "data": {
 *     "action": "REJECTED",
 *     "policyCheck": { "approved": false, "reason": "Melebihi batas harian" }
 *   }
 * }
 */
app.post('/api/pay', async (req, res) => {
  const { amount, recipient, category, reason } = req.body;

  // Validasi input dasar
  if (!amount || !recipient || !category || !reason) {
    return res.status(400).json({
      success: false,
      error:   'Field wajib: amount (number), recipient (string), category (string), reason (string)',
    });
  }
  if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
    return res.status(400).json({ success: false, error: 'amount harus angka positif' });
  }
  if (!recipient.startsWith('0x') || recipient.length !== 42) {
    return res.status(400).json({ success: false, error: 'recipient harus alamat Ethereum valid (0x... 42 karakter)' });
  }

  try {
    const decision = await processPaymentRequest({
      amount:    parseFloat(amount),
      recipient: recipient.trim(),
      category:  category.trim(),
      reason:    reason.trim(),
    });

    const ok = decision.action === 'APPROVED_AND_EXECUTED';
    res.status(ok ? 200 : 400).json({ success: ok, data: decision });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/decisions
 * Semua log keputusan agent (terbaru di atas)
 */
app.get('/api/decisions', (_req, res) => {
  const data = getDecisionLog();
  res.json({ success: true, data, total: data.length });
});

/**
 * GET /
 * Dashboard UI
 */
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ============================================================
// START SERVER
// ============================================================
app.listen(config.port, () => {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log(`║  🤖 ${config.agentName.padEnd(43)}║`);
  console.log('║  Trustless AI Agent — Arc × USDC                ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log(`\n  Dashboard : http://localhost:${config.port}`);
  console.log(`  API       : http://localhost:${config.port}/api/status`);
  console.log(`  Health    : http://localhost:${config.port}/api/health\n`);
});
