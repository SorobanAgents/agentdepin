import unittest
from metrology_pulse_daemon import MetrologyPulseCounter


class TestMetrologyPulseCounter(unittest.TestCase):
    def test_debounce_rejects_glitches(self):
        c = MetrologyPulseCounter(device_id=7, gpio_pin=17, pulses_per_wh=100, debounce_ms=10.0)
        self.assertTrue(c.handle_interrupt(100.0))
        self.assertFalse(c.handle_interrupt(104.0))
        self.assertFalse(c.handle_interrupt(109.9))
        self.assertTrue(c.handle_interrupt(110.0))
        self.assertEqual(c.pulse_count, 2)
        self.assertEqual(c.rejected_bounce_count, 2)

    def test_flush_generates_sha256_and_resets_counter(self):
        c = MetrologyPulseCounter(device_id=3, gpio_pin=27, pulses_per_wh=1000, debounce_ms=2.0)
        for i in range(50):
            c.handle_interrupt(1000.0 + i * 5.0)
        tick = c.flush_telemetry_tick({"ic": "ADE7758"})
        self.assertEqual(tick["pulses"], 50)
        self.assertAlmostEqual(tick["wattHours"], 0.05)
        self.assertEqual(len(tick["telemetryHash"]), 64)
        self.assertEqual(c.pulse_count, 0)


if __name__ == "__main__":
    unittest.main()
