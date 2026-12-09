import { AgentDePinNode } from './depin-hardware-node.js';

export interface PrometheusMetricOptions {
  prefix?: string;
  labels?: Record<string, string>;
}

function escapeLabelValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/"/g, '\\"');
}

function formatLabels(labels?: Record<string, string>): string {
  if (!labels || Object.keys(labels).length === 0) return '';
  const pairs = Object.entries(labels).map(([k, v]) => `${k}="${escapeLabelValue(v)}"`);
  return `{${pairs.join(',')}}`;
}

export class DePinPrometheusExporter {
  private node: AgentDePinNode;
  private prefix: string;
  private defaultLabels: Record<string, string>;

  constructor(node: AgentDePinNode, options: PrometheusMetricOptions = {}) {
    this.node = node;
    this.prefix = options.prefix || 'agentdepin';
    this.defaultLabels = options.labels || {};
  }

  public collectMetrics(): string {
    const stats = this.node.getFleetStats();
    const lbl = formatLabels(this.defaultLabels);
    const lines: string[] = [
      `# HELP ${this.prefix}_devices_total Total registered DePIN hardware devices`,
      `# TYPE ${this.prefix}_devices_total gauge`,
      `${this.prefix}_devices_total${lbl} ${stats.totalDevices}`,
      `# HELP ${this.prefix}_active_streams Current number of active telemetry micro-streams`,
      `# TYPE ${this.prefix}_active_streams gauge`,
      `${this.prefix}_active_streams${lbl} ${stats.activeStreams}`,
      `# HELP ${this.prefix}_units_metered_total Total metered hardware units (e.g. watt-hours)`,
      `# TYPE ${this.prefix}_units_metered_total counter`,
      `${this.prefix}_units_metered_total${lbl} ${stats.totalUnitsMetered}`,
      `# HELP ${this.prefix}_streamed_xlm_total Cumulative XLM streamed across all devices`,
      `# TYPE ${this.prefix}_streamed_xlm_total counter`,
      `${this.prefix}_streamed_xlm_total${lbl} ${Number(stats.totalStreamedXlm)}`,
      `# HELP ${this.prefix}_settled_xlm_total Cumulative XLM settled on-chain`,
      `# TYPE ${this.prefix}_settled_xlm_total counter`,
      `${this.prefix}_settled_xlm_total${lbl} ${Number(stats.totalSettledXlm)}`,
      `# HELP ${this.prefix}_average_latency_ms Average telemetry settlement latency in milliseconds`,
      `# TYPE ${this.prefix}_average_latency_ms gauge`,
      `${this.prefix}_average_latency_ms${lbl} ${stats.averageLatencyMs}`,
    ];
    return lines.join('\n') + '\n';
  }
}
