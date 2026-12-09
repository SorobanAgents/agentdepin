#!/usr/bin/env python3
"""Interrupt-driven Raspberry Pi Zero W GPIO pulse counter for ADE7758/BL0937 metrology ICs."""
import hashlib
import json
import time
from dataclasses import dataclass, field
from typing import Dict, Any, List, Optional


@dataclass
class MetrologyPulseCounter:
    device_id: int
    gpio_pin: int = 17
    pulses_per_wh: int = 3200
    debounce_ms: float = 5.0
    _last_pulse_ms: Optional[float] = field(default=None, init=False)
    pulse_count: int = field(default=0, init=False)
    rejected_bounce_count: int = field(default=0, init=False)

    def handle_interrupt(self, timestamp_ms: Optional[float] = None) -> bool:
        now_ms = timestamp_ms if timestamp_ms is not None else time.monotonic() * 1000.0
        if self._last_pulse_ms is not None and (now_ms - self._last_pulse_ms) < self.debounce_ms:
            self.rejected_bounce_count += 1
            return False
        self._last_pulse_ms = now_ms
        self.pulse_count += 1
        return True

    def flush_telemetry_tick(self, metadata: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        pulses = self.pulse_count
        self.pulse_count = 0
        watt_hours = round(pulses / max(self.pulses_per_wh, 1), 6)
        payload = {
            "deviceId": self.device_id,
            "gpioPin": self.gpio_pin,
            "pulses": pulses,
            "wattHours": watt_hours,
            "metadata": metadata or {},
        }
        canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"))
        payload["telemetryHash"] = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
        return payload


if __name__ == "__main__":
    counter = MetrologyPulseCounter(device_id=1, gpio_pin=17, pulses_per_wh=100)
    for i in range(5):
        counter.handle_interrupt(timestamp_ms=1000.0 + i * 20.0)
    print(json.dumps(counter.flush_telemetry_tick({"ic": "BL0937"}), indent=2))
