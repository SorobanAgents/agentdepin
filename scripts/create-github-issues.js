const TOKEN = process.env.GITHUB_TOKEN || '';
const ORG = 'SorobanAgents';
const REPO = 'agentdepin';

const issues = [
  {
    title: "Implement Raspberry Pi Zero W GPIO hardware interrupt driver for metrology pulses",
    body: `### Overview\nBuild a lightweight Python / C daemon that captures hardware pulse interrupts from energy metrology ICs (e.g. ADE7758 / BL0937) and streams ticks directly to the AgentDePIN node.\n\n### Acceptance Criteria\n- Interrupt-driven pulse counter script with debouncing\n- Telemetry SHA-256 hash generation\n- Tested on Raspberry Pi OS\n\n### Labels\n\`iot\`, \`hardware-sdk\`, \`good first issue\``,
    labels: ["iot", "hardware-sdk", "good first issue"]
  },
  {
    title: "Add ESP32 Arduino / ESP-IDF lightweight C++ client library",
    body: `### Overview\nProvide a bare-metal C++ library for low-power ESP32 and ESP8266 microcontrollers to connect via WiFi / Cellular IoT (NB-IoT) and stream micro-payments to Stellar Soroban.\n\n### Acceptance Criteria\n- ESP-IDF and Arduino IDE compatible header\n- Minimal RAM footprint (< 16 KB)\n- Example sketch: \`EVCharger_Meter.ino\`\n\n### Labels\n\`iot\`, \`hardware-sdk\``,
    labels: ["iot", "hardware-sdk"]
  },
  {
    title: "Develop Soroban state-channel multi-sig dispute resolution for off-chain ticks",
    body: `### Overview\nTo prevent malicious hardware reporting false telemetry, implement a cooperative dispute resolution module in the Soroban smart contract with signed state-channel receipts.\n\n### Acceptance Criteria\n- Dual-signature verification (Hardware Device + Ingestion Gateway)\n- Challenge period window (50 ledgers)\n- Cargo unit tests in \`contracts/agentdepin_registry\`\n\n### Labels\n\`soroban-contract\`, \`security\``,
    labels: ["soroban-contract", "security"]
  },
  {
    title: "Support USDC and EURC stablecoin micro-streaming on Soroban Protocol 30",
    body: `### Overview\nEnable commercial energy providers to bill customers in regulated stablecoins (USDC and EURC on Stellar) to eliminate crypto volatility on physical utilities.\n\n### Acceptance Criteria\n- Integration with SEP-41 token interface\n- Multi-asset stream channel support in \`stream-channel.ts\`\n- Passing test suite for USDC streaming\n\n### Labels\n\`stellar-protocol-30\`, \`enhancement\``,
    labels: ["stellar-protocol-30", "enhancement"]
  },
  {
    title: "Implement MQTT / CoAP bridge daemon for industrial SCADA IoT gateways",
    body: `### Overview\nIndustrial smart meters commonly communicate via MQTT or CoAP over cellular. Build a plug-and-play broker adapter that translates standard telemetry topics into AgentDePIN stream ticks.\n\n### Acceptance Criteria\n- MQTT broker subscriber daemon\n- Configurable topic-to-channel mapping in YAML\n- Docker container definition\n\n### Labels\n\`iot\`, \`infrastructure\``,
    labels: ["iot", "infrastructure"]
  },
  {
    title: "Add zero-knowledge telemetry proof verification for confidential energy grids",
    body: `### Overview\nSolar micro-grids and military micro-grids require proof of clean generation without exposing physical coordinates or consumption patterns. Implement ZK-SNARK telemetry commitments.\n\n### Acceptance Criteria\n- Groth16 / Plonk proof verifier on Soroban\n- Public verification of energy production without revealing raw sensor data\n- Test vectors for solar inverter benchmarks\n\n### Labels\n\`security\`, \`enhancement\``,
    labels: ["security", "enhancement"]
  },
  {
    title: "Build Prometheus exporter for real-time DePIN fleet metrics and watt-hour aggregation",
    body: `### Overview\nProvide a Prometheus monitoring exporter that exposes active stream channels, kilowatt-hours metered, accumulated un-settled balance, and network latency.\n\n### Acceptance Criteria\n- \`/metrics\` endpoint matching Prometheus OpenMetrics format\n- Pre-built Grafana dashboard JSON template in \`dashboards/\`\n- Tested with 500+ simulated concurrent hardware streams\n\n### Labels\n\`infrastructure\`, \`good first issue\``,
    labels: ["infrastructure", "good first issue"]
  },
  {
    title: "Create LangChain and AutoGen Tool wrapper for DePIN hardware management",
    body: `### Overview\nEnable autonomous AI agents to negotiate energy trading, buy EV charging slots, and inspect solar grid telemetry through standard LLM tool interfaces.\n\n### Acceptance Criteria\n- Python / TypeScript tools conforming to LangChain Tool interface\n- Example script: \`autonomous_ev_charging_agent.py\`\n- Published documentation in \`examples/langchain\`\n\n### Labels\n\`ai-agents\`, \`ecosystem\``,
    labels: ["ai-agents", "ecosystem"]
  },
  {
    title: "Support automated dynamic pricing curves based on grid peak-load demand",
    body: `### Overview\nImplement automated surge-pricing and peak-demand discount algorithms in the Soroban smart contract to incentivize battery discharge during grid stress.\n\n### Acceptance Criteria\n- Dynamic rate multiplier based on current grid load inputs\n- Soroban contract unit test verifying price adjustments\n- Simulator dApp slider demonstrating dynamic tariff shifts\n\n### Labels\n\`enhancement\`, \`defi\``,
    labels: ["enhancement", "defi"]
  },
  {
    title: "Interactive dApp: Add hardware WebUSB / WebSerial direct sensor connection in browser",
    body: `### Overview\nAllow developers to plug physical Arduino / ESP32 development boards directly into Chrome/Edge via WebSerial/WebUSB and view live hardware ticks in the GitHub Pages dApp.\n\n### Acceptance Criteria\n- \`navigator.serial\` connection button in \`docs/index.html\`\n- Real-time serial baud 115200 parser\n- Zero dead elements with fallback mock simulation\n\n### Labels\n\`documentation\`, \`good first issue\``,
    labels: ["documentation", "good first issue"]
  }
];

async function main() {
  console.log(`Creating 10 zero-points issues for ${ORG}/${REPO}...`);
  for (let i = 0; i < issues.length; i++) {
    const item = issues[i];
    const res = await fetch(`https://api.github.com/repos/${ORG}/${REPO}/issues`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TOKEN}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
        'User-Agent': 'SparkyPunk-Agent'
      },
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (res.status === 201) {
      console.log(`✅ [${i + 1}/10] Created Issue #${data.number}: ${data.title}`);
    } else {
      console.error(`❌ Failed to create issue ${i + 1}:`, data);
    }
    // Rate limit buffer
    await new Promise(r => setTimeout(r, 600));
  }
  console.log('🎉 All 10 zero-points issues created successfully on GitHub!');
}

main().catch(console.error);
