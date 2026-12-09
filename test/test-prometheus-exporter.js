import assert from 'node:assert/strict';
import { AgentDePinNode, DePinPrometheusExporter } from '../dist/index.js';

const node = new AgentDePinNode();
const d1 = node.registerDevice('solar_inverter', 'GBHRSZLBJNR32ERCZT6PE3HJVVQGXT5KWQXGL5SVEPJXUQUDXSDBCWVE', 500, 'watt_hour');
node.pushTelemetryTick(d1.deviceId, 40, { voltage: 230 });
node.settleDevice(d1.deviceId);

const exporter = new DePinPrometheusExporter(node, { labels: { network: 'stellar-mainnet' } });
const text = exporter.collectMetrics();

assert.ok(text.includes('agentdepin_devices_total{network="stellar-mainnet"} 1'), 'devices_total mismatch');
assert.ok(text.includes('agentdepin_units_metered_total{network="stellar-mainnet"} 40'), 'units_metered mismatch');
assert.ok(text.includes('agentdepin_settled_xlm_total{network="stellar-mainnet"} 0.002'), 'settled_xlm mismatch');
assert.ok(text.includes('# TYPE agentdepin_units_metered_total counter'), 'counter type missing');
console.log('PASS: test-prometheus-exporter (4 assertions)');
