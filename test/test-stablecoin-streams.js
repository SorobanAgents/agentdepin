import assert from 'node:assert/strict';
import { AgentDePinNode, STELLAR_STREAM_ASSETS } from '../dist/index.js';

const node = new AgentDePinNode();
const recipient = 'GBHRSZLBJNR32ERCZT6PE3HJVVQGXT5KWQXGL5SVEPJXUQUDXSDBCWVE';

const usdcCharger = node.registerDevice('ev_charger', recipient, 2500, 'watt_hour', 'USDC');
assert.strictEqual(usdcCharger.asset.code, 'USDC');
assert.strictEqual(usdcCharger.asset.contractId, STELLAR_STREAM_ASSETS.USDC.contractId);

node.pushTelemetryTick(usdcCharger.deviceId, 40, { kwh: 0.04 });
const usdcSettlement = node.settleDevice(usdcCharger.deviceId);
assert.strictEqual(usdcSettlement.success, true);
assert.strictEqual(usdcSettlement.assetCode, 'USDC');
assert.strictEqual(usdcSettlement.settledStroops, 100000);
assert.strictEqual(usdcSettlement.settledAmountFormatted, '0.010000 USDC');
assert.strictEqual(usdcSettlement.tokenContractId, STELLAR_STREAM_ASSETS.USDC.contractId);

const eurcSolar = node.registerDevice('solar_inverter', recipient, 1000, 'watt_hour', 'EURC');
assert.strictEqual(eurcSolar.asset.code, 'EURC');
node.pushTelemetryTick(eurcSolar.deviceId, 100, { inverterId: 'EU-SOLAR-1' });
const eurcSettlement = node.settleDevice(eurcSolar.deviceId);
assert.strictEqual(eurcSettlement.assetCode, 'EURC');
assert.strictEqual(eurcSettlement.settledAmountFormatted, '0.010000 EURC');
assert.strictEqual(eurcSettlement.tokenContractId, STELLAR_STREAM_ASSETS.EURC.contractId);

const xlmMeter = node.registerDevice('smart_meter', recipient, 100, 'watt_hour');
assert.strictEqual(xlmMeter.asset.code, 'XLM');
console.log('✅ USDC, EURC, and XLM SEP-41 multi-asset micro-streaming verified!');
