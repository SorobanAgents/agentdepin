export interface PricingCurveConfig {
  baseRateStroops: number;
  peakThreshold: number; // 0..1 grid load factor
  maxSurgeMultiplier: number; // e.g. 3.0
  offPeakDiscountFactor: number; // e.g. 0.8
  minRateStroops?: number;
  maxRateStroops?: number;
}

export interface DynamicPriceQuote {
  loadFactor: number;
  regime: 'OFF_PEAK' | 'NORMAL' | 'PEAK_SURGE';
  multiplier: number;
  rateStroopsPerUnit: number;
}

export class DynamicPricingEngine {
  private cfg: PricingCurveConfig;

  constructor(config: Partial<PricingCurveConfig> = {}) {
    this.cfg = {
      baseRateStroops: config.baseRateStroops ?? 100,
      peakThreshold: config.peakThreshold ?? 0.75,
      maxSurgeMultiplier: config.maxSurgeMultiplier ?? 3.0,
      offPeakDiscountFactor: config.offPeakDiscountFactor ?? 0.8,
      minRateStroops: config.minRateStroops ?? 10,
      maxRateStroops: config.maxRateStroops ?? 10000,
    };
  }

  public quoteRate(loadFactor: number): DynamicPriceQuote {
    if (!Number.isFinite(loadFactor) || loadFactor < 0 || loadFactor > 1) {
      throw new Error(`loadFactor must be within [0, 1], got ${loadFactor}`);
    }
    let regime: 'OFF_PEAK' | 'NORMAL' | 'PEAK_SURGE' = 'NORMAL';
    let multiplier = 1.0;

    if (loadFactor < 0.3) {
      regime = 'OFF_PEAK';
      multiplier = this.cfg.offPeakDiscountFactor;
    } else if (loadFactor >= this.cfg.peakThreshold) {
      regime = 'PEAK_SURGE';
      const excessRatio = (loadFactor - this.cfg.peakThreshold) / Math.max(0.0001, 1 - this.cfg.peakThreshold);
      multiplier = 1 + Math.pow(excessRatio, 2) * (this.cfg.maxSurgeMultiplier - 1);
    }

    const raw = Math.round(this.cfg.baseRateStroops * multiplier);
    const clamped = Math.max(this.cfg.minRateStroops!, Math.min(this.cfg.maxRateStroops!, raw));
    return {
      loadFactor,
      regime,
      multiplier: Number(multiplier.toFixed(4)),
      rateStroopsPerUnit: clamped,
    };
  }
}
