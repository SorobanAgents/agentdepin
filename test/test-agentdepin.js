import assert from 'node:assert';
import { AgentDePinNode, DePinStreamChannel } from '../dist/index.js';

console.log('🧪 Starting AgentDePIN Comprehensive Hardware SDK Test Suite...');

const node = new AgentDePinNode('GBHM5SCH2R5W5S63HVMQCXOFGCEXPSE2KL4GYRJY7GRTL4MYDB6M2CKY');
const recipient = 'GBHRSZLBJNR32ERCZT6PE3HJVVQGXT5KWQXGL5SVEPJXUQUDXSDBCWVE';

// 1. Test Device Registration
console.log('Test 1: Registering DePIN Hardware Devices...');
const evCharger = node.registerDevice('ev_charger', recipient, 500, 'watt_hour'); // 500 stroops (0.00005 XLM) / watt-hour
assert.strictEqual(evCharger.deviceId, 1);
assert.strictEqual(evCharger.deviceType, 'ev_charger');
assert.strictEqual(evCharger.rateStroopsPerUnit, 500);

const solarInverter = node.registerDevice('solar_inverter', recipient, 200, 'watt_hour'); // 200 stroops / watt-hour
assert.strictEqual(solarInverter.deviceId, 2);
console.log('✅ Devices registered: EV Charger (#1) & Solar Inverter (#2)');

// 2. Test High-Frequency Telemetry Ingestion (Streaming Ticks)
console.log('Test 2: Ingesting Real-Time Hardware Sensor Ticks...');
const tick1 = node.pushTelemetryTick(1, 10, { voltage: 240, amperes: 32, kwhTotal: 4.8 });
assert.strictEqual(tick1.units, 10);
assert.strictEqual(tick1.incrementalStroops, 5000); // 10 * 500
assert.strictEqual(tick1.accumulatedStroops, 5000);
assert.ok(tick1.telemetryHash.length === 64);

const tick2 = node.pushTelemetryTick(1, 15, { voltage: 240, amperes: 32, kwhTotal: 8.4 });
assert.strictEqual(tick2.accumulatedStroops, 12500); // 5000 + 7500
console.log(`✅ Telemetry ticks recorded! Accumulated: ${tick2.accumulatedStroops} stroops (Hash: ${tick2.telemetryHash.slice(0, 16)}...)`);

// 3. Test On-Chain Batch Settlement
console.log('Test 3: Settling Accumulated Micro-Payments...');
const settleResult = node.settleDevice(1);
assert.strictEqual(settleResult.success, true);
assert.strictEqual(settleResult.deviceId, 1);
assert.strictEqual(settleResult.settledStroops, 12500);
assert.strictEqual(settleResult.recipient, recipient);

const postSettleStatus = node.getDeviceStatus(1);
assert.strictEqual(postSettleStatus.accumulatedStroops, 0);
assert.strictEqual(postSettleStatus.totalSettledStroops, 12500);
console.log(`✅ Settlement finalized: ${settleResult.settledXlm} XLM dispatched to ${settleResult.recipient}`);

// 4. Test Global DePIN Fleet Metrics
console.log('Test 4: Evaluating Global DePIN Fleet Metrics...');
const stats = node.getFleetStats();
assert.strictEqual(stats.totalDevices, 2);
assert.strictEqual(stats.activeStreams, 2);
assert.strictEqual(stats.totalUnitsMetered, 25);
console.log(`✅ Fleet stats verified: Devices: ${stats.totalDevices} | Units Metered: ${stats.totalUnitsMetered} | Efficiency: ${stats.gasEfficiencyPct}`);

console.log('🎉 All AgentDePIN SDK tests passed with 100% precision!');
