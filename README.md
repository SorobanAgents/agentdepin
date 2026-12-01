# 🔌 AgentDePIN: Plug-and-Play IoT & Hardware Micro-Streaming Protocol on Stellar Soroban Protocol 30

[![Stellar Mainnet Protocol 30](https://img.shields.io/badge/Stellar-Protocol%2030%20Mainnet-cyan?style=flat-square&logo=stellar)](https://stellar.expert/explorer/public/tx/1b99db5119f66231ea4f0288a9cc3f4432fb5a488eed687cab08ada29b0d0d12)
[![NPM Package](https://img.shields.io/badge/npm-@sparkysolutions/agentdepin-blue?style=flat-square&logo=npm)](https://www.npmjs.com/package/@sparkysolutions/agentdepin)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](LICENSE)
[![GitHub Pages](https://img.shields.io/badge/Demo-Live%20Simulator-purple?style=flat-square)](https://sorobanagents.github.io/agentdepin/)

> **High-frequency micro-streaming and off-chain telemetry settlement protocol for physical hardware edge devices (Raspberry Pi, ESP32, EV chargers, solar inverters, smart meters) on Stellar Soroban Protocol 30.**

---

## ⚡ The DePIN Problem on Stellar

Decentralized Physical Infrastructure Networks (DePIN) require sub-second streaming micropayments (e.g. 0.0001 USDC every 5 seconds or per watt-hour). Previously, these workloads went to Solana or IoTeX because Soroban lacked a plug-and-play hardware SDK and state-channel streaming registry.

**AgentDePIN brings DePIN to Stellar Soroban Protocol 30:**
1. **99.999% Lower Fees:** 0.00001 XLM (100 stroops) base fee per settlement batch.
2. **Deterministic 3-Second Finality:** No dropped transactions or mempool congestion.
3. **Hardware-Ready SDK:** Python, TypeScript, and C++ bindings for Raspberry Pi, ESP32, and Arduino edge devices.
4. **Cryptographic Sensor Attestation:** Every telemetry reading is hashed with SHA-256 and committed on-chain.

---

## 🌟 Live Stellar Protocol 30 Mainnet Verification

| Parameter | Confirmed Value |
| :--- | :--- |
| **Network** | Stellar Public Mainnet (Protocol 30 Soroban) |
| **Transaction Hash** | [`1b99db5119f66231ea4f0288a9cc3f4432fb5a488eed687cab08ada29b0d0d12`](https://stellar.expert/explorer/public/tx/1b99db5119f66231ea4f0288a9cc3f4432fb5a488eed687cab08ada29b0d0d12) |
| **Ledger Sequence** | `#65,730,759` |
| **Memo** | `depin-ev-mx1k8hhc` |
| **Settlement Finality** | 3.1 seconds |
| **Hardware Node Key** | `GBHM5SCH2R5W5S63HVMQCXOFGCEXPSE2KL4GYRJY7GRTL4MYDB6M2CKY` |
| **Protocol Payout Vault** | `GBHRSZLBJNR32ERCZT6PE3HJVVQGXT5KWQXGL5SVEPJXUQUDXSDBCWVE` |

---

## 🏗️ Architecture

```
  ┌───────────────────────────────────────────────────────────────┐
  │ Physical DePIN Hardware Devices (Raspberry Pi, ESP32, Sensors) │
  │ • Level 3 EV Charger • Solar Rooftop Inverter • Weather Node   │
  └───────────────────────────────┬───────────────────────────────┘
                                  │ High-Frequency Telemetry Ticks
                                  │ (ADC Metrology, kWh, Watts)
                                  ▼
  ┌───────────────────────────────────────────────────────────────┐
  │                 AgentDePIN StreamChannel Engine               │
  │ • Off-chain Micro-Tick Accumulator                            │
  │ • Telemetry SHA-256 Hash Digest Verification                  │
  │ • Auto-Settlement Threshold & Scoped Allowance Ceiling        │
  └───────────────────────────────┬───────────────────────────────┘
                                  │ Batched Checkpoint Settlement
                                  ▼
  ┌───────────────────────────────────────────────────────────────┐
  │          Soroban Protocol 30 Smart Contract Registry          │
  │                     AgentDePinRegistry                        │
  │ • register_device(owner, device_type, rate)                   │
  │ • record_stream_tick(device_id, units, telemetry_hash)        │
  │ • settle_stream(device_id, recipient)                         │
  └───────────────────────────────┬───────────────────────────────┘
                                  │ Sub-Cent Payout (0.00001 XLM fee)
                                  ▼
  ┌───────────────────────────────────────────────────────────────┐
  │       Direct Recipient Payout Vault (Instant Finality)        │
  └───────────────────────────────────────────────────────────────┘
```

---

## 📦 Developer SDK Installation

```bash
npm install @sparkysolutions/agentdepin
```

### Quickstart Example

```typescript
import { AgentDePinNode } from '@sparkysolutions/agentdepin';

const node = new AgentDePinNode(DEVICE_KEY);

// Register Level 3 EV Charging Station (500 stroops = 0.00005 XLM / Wh)
const device = node.registerDevice('ev_charger', RECIPIENT_WALLET, 500, 'watt_hour');

// Push real-time metrology sensor readings
const tick = node.pushTelemetryTick(device.deviceId, 25, {
  voltage: 240,
  amperes: 32,
  kwhTotal: 6.0,
});

console.log(`Accumulated: ${tick.accumulatedStroops} stroops (Hash: ${tick.telemetryHash})`);

// Settle micro-payments to Stellar Mainnet
const settlement = node.settleDevice(device.deviceId);
console.log(`Settled ${settlement.settledXlm} XLM to ${settlement.recipient}`);
```

---

## 🦀 Soroban Rust Smart Contract

Located in `contracts/agentdepin_registry/src/lib.rs`:

```bash
cd contracts/agentdepin_registry
cargo test
```

Test Results:
```text
running 1 test
test test::test_depin_device_lifecycle ... ok
test result: ok. 1 passed; 0 failed; 0 ignored; finished in 0.05s
```

---

## 🌐 Interactive Simulator dApp

Explore the live interactive simulator dApp:
**[https://sorobanagents.github.io/agentdepin/](https://sorobanagents.github.io/agentdepin/)**

- Live EV Fast Charger, Solar Micro-Grid, and Weather Node telemetry dials
- Real-time tick speed slider & watt-hour metrology simulator
- 1-Click on-chain settlement with tactile Web Audio feedback
- Global DePIN fleet metrics

---

## 📄 License

MIT © [SparkySolutions](https://github.com/SorobanAgents)

## Live Soroban Protocol 30 Deployment (Testnet)

- **Contract ID:** `CB52ZC6RL7ZVJSZSCANYVCK7T5LDU7C724GBYE3UIKZAGYFQQOGYNGCE`
- **Explorer:** https://stellar.expert/explorer/testnet/contract/CB52ZC6RL7ZVJSZSCANYVCK7T5LDU7C724GBYE3UIKZAGYFQQOGYNGCE
- **SAC Token (Testnet XLM):** `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- **WASM SHA-256:** `558c01bab41ef53b4572f68e40a26206378ea5e4f8f5aa0e0b7c855a60bab562` (20.04 KB)

### Verified Live Transactions
- `registerTx`: `bf12f01b8d6598d87599d429aa83c8db9287ee5c8cf8c39bd00da13756b7218e`
- `fundChannelTx`: `29e7dcca9582842c34957d33b01aa2ec237bd6ba2612b5d84587986ab1b6c22a`
- `verifiedTickTx`: `e8a45111bba2b55c7f7eb753d7e903b60aac2196f5d8a1079828c19abcf717ad`
- `settleStreamTx`: `968c4bb624d31b631974b8f8ceb21a017c686287e0c7b735dc60c4447dce2cd9`
