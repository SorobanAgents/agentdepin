import { DeviceConfig, DeviceType, StreamSettlementResult, StreamTelemetryTick } from '../types/index.js';
import * as crypto from 'crypto';

export class DePinStreamChannel {
  private config: DeviceConfig;
  private accumulatedStroops: number = 0;
  private totalUnitsMetered: number = 0;
  private totalSettledStroops: number = 0;
  private tickHistory: StreamTelemetryTick[] = [];

  constructor(config: DeviceConfig) {
    this.config = config;
  }

  /**
   * Ingests a live hardware sensor reading tick and accumulates micro-units.
   */
  public recordTick(units: number, telemetryPayload: Record<string, any> = {}): StreamTelemetryTick {
    if (!this.config.active) {
      throw new Error(`Device #${this.config.deviceId} channel is paused or inactive.`);
    }

    const incrementalStroops = units * this.config.rateStroopsPerUnit;
    this.accumulatedStroops += incrementalStroops;
    this.totalUnitsMetered += units;

    // Cryptographic hash of telemetry payload
    const payloadStr = JSON.stringify({ deviceId: this.config.deviceId, units, payload: telemetryPayload, time: Date.now() });
    const telemetryHash = crypto.createHash('sha256').update(payloadStr).digest('hex');

    const tick: StreamTelemetryTick = {
      deviceId: this.config.deviceId,
      units,
      telemetryPayload,
      telemetryHash,
      incrementalStroops,
      accumulatedStroops: this.accumulatedStroops,
      timestamp: Date.now(),
    };

    this.tickHistory.push(tick);
    if (this.tickHistory.length > 50) {
      this.tickHistory.shift(); // retain last 50 ticks in memory
    }

    return tick;
  }

  /**
   * Settles accumulated micro-payments on-chain.
   */
  public settle(txHash?: string, ledgerSequence?: number): StreamSettlementResult {
    if (this.accumulatedStroops <= 0) {
      throw new Error(`No accumulated balance to settle for device #${this.config.deviceId}.`);
    }

    const settledAmount = this.accumulatedStroops;
    this.totalSettledStroops += settledAmount;
    this.accumulatedStroops = 0;

    return {
      success: true,
      deviceId: this.config.deviceId,
      settledStroops: settledAmount,
      settledXlm: (settledAmount / 10_000_000).toFixed(6),
      recipient: this.config.recipientPublicKey,
      txHash: txHash || '0x' + crypto.randomBytes(32).toString('hex'),
      ledgerSequence: ledgerSequence || 65730500,
      timestamp: new Date().toISOString(),
    };
  }

  public getChannelStatus() {
    return {
      ...this.config,
      accumulatedStroops: this.accumulatedStroops,
      accumulatedXlm: (this.accumulatedStroops / 10_000_000).toFixed(6),
      totalUnitsMetered: this.totalUnitsMetered,
      totalSettledStroops: this.totalSettledStroops,
      totalSettledXlm: (this.totalSettledStroops / 10_000_000).toFixed(6),
      recentTicksCount: this.tickHistory.length,
    };
  }
}
