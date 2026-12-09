export type DeviceType = 
  | 'ev_charger' 
  | 'solar_inverter' 
  | 'weather_station' 
  | 'smart_meter' 
  | 'compute_cluster';

export type StreamAssetCode = 'XLM' | 'USDC' | 'EURC';

export interface Sep41AssetDescriptor {
  code: StreamAssetCode;
  contractId: string;
  issuer?: string;
  decimals: number;
}

export interface DeviceConfig {
  deviceId: number;
  deviceType: DeviceType;
  ownerPublicKey: string;
  recipientPublicKey: string;
  rateStroopsPerUnit: number;
  unitName: string; // 'watt_hour', 'second', 'kwh', 'sensor_reading'
  active: boolean;
  asset?: Sep41AssetDescriptor;
}

export interface StreamTelemetryTick {
  deviceId: number;
  units: number;
  telemetryPayload: Record<string, any>;
  telemetryHash: string;
  incrementalStroops: number;
  accumulatedStroops: number;
  timestamp: number;
}

export interface StreamSettlementResult {
  success: boolean;
  deviceId: number;
  settledStroops: number;
  settledXlm: string;
  assetCode?: StreamAssetCode;
  settledAmountFormatted?: string;
  tokenContractId?: string;
  recipient: string;
  txHash?: string;
  ledgerSequence?: number;
  timestamp: string;
}

export interface DePinFleetStats {
  totalDevices: number;
  activeStreams: number;
  totalUnitsMetered: number;
  totalStreamedXlm: string;
  totalSettledXlm: string;
  gasEfficiencyPct: string;
  averageLatencyMs: number;
}
