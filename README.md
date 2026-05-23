# 🤖 Trustless AI Agent — Arc × USDC

> Autonomous AI agent dengan USDC treasury onchain di blockchain Arc.
> Memvalidasi dan mengeksekusi pembayaran USDC secara otonom berdasarkan policy yang transparan.

---

## 🎯 Tentang Proyek

Dibangun untuk **Agentic Commerce on Arc Hackathon 2026**
Track: **Best Trustless AI Agent**

### Masalah
- Pembayaran digital masih manual dan butuh approval manusia
- Tidak ada guardrail otomatis untuk mencegah pengeluaran berlebih
- Log transaksi tidak transparan dan sulit diaudit

### Solusi
Agent AI otonom yang:
- Mengelola **treasury USDC** di blockchain Arc secara mandiri
- Memvalidasi setiap transaksi dengan **Policy Engine** berlapis
- Mengeksekusi pembayaran via **Circle Programmable Wallets**
- Mencatat semua keputusan secara **transparan & dapat diaudit**

---

## 🏗 Arsitektur

```
REQUEST (POST /api/pay)
       │
       ▼
  ┌─────────────┐
  │  AI AGENT   │  ← Otak pengambil keputusan
  └──────┬──────┘
         │
  ┌──────▼──────┐
  │ POLICY      │  ← Validasi: limit, whitelist, guardrail
  │ ENGINE      │
  └──────┬──────┘
         │ LOLOS
  ┌──────▼──────┐
  │ CIRCLE API  │  ← Eksekusi transfer USDC
  └──────┬──────┘
         │
  ┌──────▼──────┐
  │ ARC CHAIN   │  ← Settlement onchain
  └─────────────┘
```

---

## 🛡 Policy & Guardrail

| Policy | Nilai |
|--------|-------|
| Maksimum per transaksi | 10 USDC |
| Batas pengeluaran harian | 50 USDC |
| Saldo minimum treasury | 1 USDC |
| Kategori diizinkan | api_payment, service_fee, reward, escrow_release |
| Whitelist alamat | Opsional (nonaktif = semua diizinkan) |

---

## 🚀 Cara Menjalankan

### Prasyarat
- Node.js v18 ke atas
- npm

### 1. Clone & Install

```bash
git clone https://github.com/USERNAME/trustless-ai-agent.git
cd trustless-ai-agent
npm install
```

### 2. Setup Konfigurasi

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Dari https://console.circle.com
CIRCLE_API_KEY=TEST_API_KEY:xxxxxxxxxx
CIRCLE_WALLET_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

# Arc Testnet
ARC_RPC_URL=https://rpc-testnet.arc.io

PORT=3000
AGENT_NAME=NamaAgentKamu
```

> **Catatan:** Jika `CIRCLE_API_KEY` belum diisi, aplikasi berjalan dalam **Demo Mode** dengan data simulasi.

### 3. Jalankan

```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

Buka browser: `http://localhost:3000`

---

## 🔌 API Reference

### `GET /api/health`
Health check.

```json
{ "status": "OK", "agent": "MyAgent", "time": "..." }
```

---

### `GET /api/status`
Status lengkap: saldo, wallet, policy, statistik.

```json
{
  "success": true,
  "data": {
    "name": "MyTrustlessAgent",
    "status": "ACTIVE",
    "demoMode": false,
    "treasury": {
      "balance": 25.0,
      "currency": "USDC",
      "blockchain": "Arc"
    },
    "policies": {
      "maxPerTransaction": 10,
      "dailySpendingLimit": 50,
      "dailySpent": 3.5,
      "remainingDailyBudget": 46.5
    },
    "stats": {
      "totalDecisions": 5,
      "approved": 4,
      "rejected": 1,
      "successRate": 80
    }
  }
}
```

---

### `POST /api/pay`
Kirim request pembayaran ke agent.

**Request Body:**
```json
{
  "amount":    2.5,
  "recipient": "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
  "category":  "api_payment",
  "reason":    "Akses data harga crypto real-time"
}
```

**Response (disetujui):**
```json
{
  "success": true,
  "data": {
    "action": "APPROVED_AND_EXECUTED",
    "policyCheck": { "approved": true, "reason": "Semua policy terpenuhi" },
    "result": {
      "txHash": "0xa1b2c3...",
      "state": "CONFIRMED",
      "explorerUrl": "https://explorer-testnet.arc.io/tx/0xa1b2c3..."
    }
  }
}
```

**Response (ditolak):**
```json
{
  "success": false,
  "data": {
    "action": "REJECTED",
    "policyCheck": {
      "approved": false,
      "reason": "Jumlah 15 USDC melebihi batas per transaksi (10 USDC)"
    }
  }
}
```

---

### `GET /api/decisions`
Semua log keputusan agent (terbaru di atas).

---

## 📁 Struktur File

```
trustless-ai-agent/
├── src/
│   ├── index.js       # Server Express & semua route API
│   ├── agent.js       # Logic pengambilan keputusan
│   ├── treasury.js    # Integrasi Circle API (kirim/cek USDC)
│   ├── policies.js    # Guardrail & validasi policy
│   └── config.js      # Konfigurasi dari .env
├── public/
│   └── index.html     # Dashboard real-time
├── .env.example       # Template konfigurasi
├── package.json
└── README.md
```

---

## 🛠 Tech Stack

| Teknologi | Peran |
|-----------|-------|
| **Arc** | EVM-compatible L1 blockchain (settlement) |
| **USDC** | Stablecoin native di Arc |
| **Circle Programmable Wallets** | Eksekusi transfer USDC |
| **Node.js + Express** | Backend agent & REST API |
| **Vanilla JS** | Dashboard real-time |

---

## 📝 Lisensi

MIT License — bebas digunakan dan dimodifikasi.

---

Built with ❤️ for **Agentic Commerce on Arc Hackathon 2026**
