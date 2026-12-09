import json
import unittest
from mqtt_scada_bridge import ScadaMqttBridge, TopicChannelMapping


class TestScadaMqttBridge(unittest.TestCase):
    def test_topic_routing_and_stroops_accumulation(self):
        bridge = ScadaMqttBridge([
            TopicChannelMapping("scada/ev/charger-01/telemetry", device_id=1, unit_field="watt_hours", rate_stroops_per_unit=500),
        ])
        t1 = bridge.ingest_message("scada/ev/charger-01/telemetry", json.dumps({"watt_hours": 10, "v": 240}).encode())
        t2 = bridge.ingest_message("scada/ev/charger-01/telemetry", json.dumps({"watt_hours": 5, "v": 240}).encode())
        self.assertEqual(t1["incrementalStroops"], 5000)
        self.assertEqual(t2["accumulatedStroops"], 7500)
        self.assertEqual(len(t2["telemetryHash"]), 64)
        self.assertIsNone(bridge.ingest_message("scada/unknown/topic", b"{}"))


if __name__ == "__main__":
    unittest.main()
