import assert from 'node:assert/strict';
import { AgentDePinNode, createLangChainDePinTools, createAutoGenDePinTools } from '../dist/index.js';

const node = new AgentDePinNode();
const lcTools = createLangChainDePinTools(node);
const agTools = createAutoGenDePinTools(node);

assert.equal(lcTools.length, 4);
assert.equal(agTools.length, 4);

const reg = JSON.parse(await lcTools[0].invoke({
  deviceType: 'ev_charger',
  recipientPublicKey: 'GBHRSZLBJNR32ERCZT6PE3HJVVQGXT5KWQXGL5SVEPJXUQUDXSDBCWVE',
  rateStroopsPerUnit: 250,
}));
assert.equal(reg.deviceId, 1);

const tick = JSON.parse(await agTools[1].execute({ deviceId: 1, units: 10 }));
assert.equal(tick.incrementalStroops, 2500);

const stats = JSON.parse(await lcTools[3].invoke({}));
assert.equal(stats.totalUnitsMetered, 10);
console.log('PASS: test-agent-tools (5 assertions)');
