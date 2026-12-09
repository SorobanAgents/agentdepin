import assert from 'node:assert/strict';
import { DynamicPricingEngine } from '../dist/index.js';

const engine = new DynamicPricingEngine({ baseRateStroops: 100, peakThreshold: 0.75, maxSurgeMultiplier: 3.0 });
const offPeak = engine.quoteRate(0.2);
const normal = engine.quoteRate(0.5);
const peak = engine.quoteRate(1.0);

assert.equal(offPeak.regime, 'OFF_PEAK');
assert.equal(offPeak.rateStroopsPerUnit, 80);
assert.equal(normal.regime, 'NORMAL');
assert.equal(normal.rateStroopsPerUnit, 100);
assert.equal(peak.regime, 'PEAK_SURGE');
assert.equal(peak.rateStroopsPerUnit, 300);
assert.throws(() => engine.quoteRate(1.5));
console.log('PASS: test-dynamic-pricing (7 assertions)');
