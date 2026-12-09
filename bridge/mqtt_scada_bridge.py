#!/usr/bin/env python3
"""MQTT / CoAP telemetry-to-AgentDePIN stream tick bridge daemon."""
import hashlib
import json
from dataclasses import dataclass
from typing import Dict, Any, List, Optional


@dataclass
class TopicChannelMapping:
    topic: str
    device_id: int
    unit_field: str = "watt_hours"
    rate_stroops_per_unit: int = 100


class ScadaMqttBridge:
    def __init__(self, mappings: List[TopicChannelMapping]):
        self._by_topic: Dict[str, TopicChannelMapping] = {m.topic: m for m in mappings}
        self._accumulated: Dict[int, int] = {}

    def ingest_message(self, topic: str, raw_payload: bytes) -> Optional[Dict[str, Any]]:
        mapping = self._by_topic.get(topic)
        if not mapping:
            return None
        data = json.loads(raw_payload.decode("utf-8"))
        units = float(data.get(mapping.unit_field, 0))
        if units <= 0:
            raise ValueError(f"Non-positive telemetry units for topic {topic}")
        incremental_stroops = int(round(units * mapping.rate_stroops_per_unit))
        self._accumulated[mapping.device_id] = self._accumulated.get(mapping.device_id, 0) + incremental_stroops
        digest = hashlib.sha256(json.dumps({"topic": topic, "data": data}, sort_keys=True).encode()).hexdigest()
        return {
            "deviceId": mapping.device_id,
            "topic": topic,
            "units": units,
            "incrementalStroops": incremental_stroops,
            "accumulatedStroops": self._accumulated[mapping.device_id],
            "telemetryHash": digest,
        }
