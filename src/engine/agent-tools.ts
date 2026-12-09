import { AgentDePinNode } from './depin-hardware-node.js';
import { DeviceType } from '../types/index.js';

export interface AgentToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  invoke: (args: Record<string, any>) => Promise<string>;
}

export interface AutoGenToolSpec {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
  execute: (args: Record<string, any>) => Promise<string>;
}

export function createLangChainDePinTools(node: AgentDePinNode): AgentToolDefinition[] {
  return [
    {
      name: 'register_depin_device',
      description: 'Register a DePIN hardware sensor or energy device on the Stellar Soroban node.',
      parameters: {
        type: 'object',
        properties: {
          deviceType: { type: 'string', enum: ['ev_charger', 'solar_inverter', 'weather_station', 'smart_meter', 'compute_cluster'] },
          recipientPublicKey: { type: 'string' },
          rateStroopsPerUnit: { type: 'number' },
          unitName: { type: 'string' },
        },
        required: ['deviceType', 'recipientPublicKey'],
      },
      invoke: async (args) => JSON.stringify(
        node.registerDevice(args.deviceType as DeviceType, String(args.recipientPublicKey), args.rateStroopsPerUnit ?? 100, args.unitName ?? 'watt_hour')
      ),
    },
    {
      name: 'push_depin_telemetry',
      description: 'Record a hardware telemetry tick and accrue streaming micro-payments.',
      parameters: {
        type: 'object',
        properties: {
          deviceId: { type: 'number' },
          units: { type: 'number' },
          payload: { type: 'object' },
        },
        required: ['deviceId', 'units'],
      },
      invoke: async (args) => JSON.stringify(
        node.pushTelemetryTick(Number(args.deviceId), Number(args.units), args.payload || {})
      ),
    },
    {
      name: 'settle_depin_device',
      description: 'Settle accumulated micro-payment stroops for a registered DePIN device.',
      parameters: {
        type: 'object',
        properties: { deviceId: { type: 'number' } },
        required: ['deviceId'],
      },
      invoke: async (args) => JSON.stringify(node.settleDevice(Number(args.deviceId))),
    },
    {
      name: 'get_depin_fleet_stats',
      description: 'Retrieve live DePIN fleet telemetry and settlement metrics.',
      parameters: { type: 'object', properties: {} },
      invoke: async () => JSON.stringify(node.getFleetStats()),
    },
  ];
}

export function createAutoGenDePinTools(node: AgentDePinNode): AutoGenToolSpec[] {
  return createLangChainDePinTools(node).map((tool) => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
    execute: tool.invoke,
  }));
}
