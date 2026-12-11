import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import hardware  # noqa: E402


def _w(root, rel, text):
    p = os.path.join(root, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w") as f:
        f.write(text)


class HardwareTest(unittest.TestCase):
    def test_clean_cpu(self):
        self.assertEqual(hardware.clean_cpu("AMD Ryzen(TM) Z1 Extreme w/ Radeon Graphics"), "AMD Ryzen Z1 Extreme")
        self.assertEqual(hardware.clean_cpu("Intel(R) Core(TM) i7-1260P CPU @ 2.10GHz"), "Intel Core i7-1260P")

    def test_ram_label(self):
        self.assertEqual(hardware.ram_label(15.1), "16GB RAM")
        self.assertEqual(hardware.ram_label(0), "")
        self.assertEqual(hardware.ram_label(30.5), "32GB RAM")

    def test_detect_legion(self):
        with tempfile.TemporaryDirectory() as r:
            _w(r, "proc/cpuinfo", "processor : 0\nmodel name\t: AMD Ryzen Z1 Extreme\n")
            _w(r, "proc/meminfo", "MemTotal:       15700000 kB\n")
            _w(r, "sys/class/dmi/id/product_name", "83L3\n")
            _w(r, "sys/class/dmi/id/product_version", "Legion Go S\n")
            self.assertEqual(hardware.detect(r), "AMD Ryzen Z1 Extreme · 16GB RAM · Legion Go S")

    def test_vram_carveout_somada(self):
        with tempfile.TemporaryDirectory() as r:
            _w(r, "proc/meminfo", "MemTotal:       8388608 kB\n")  # 8 GiB visíveis
            _w(r, "sys/class/drm/card0/device/mem_info_vram_total", str(8 * 2 ** 30))
            self.assertEqual(hardware.ram_text(r), "16GB RAM")

    def test_steam_deck_e_genericos(self):
        with tempfile.TemporaryDirectory() as r:
            _w(r, "sys/class/dmi/id/product_name", "Jupiter\n")
            self.assertEqual(hardware.device_name(r), "Steam Deck")
        with tempfile.TemporaryDirectory() as r:
            _w(r, "sys/class/dmi/id/product_name", "ROG Ally RC71L\n")
            _w(r, "sys/class/dmi/id/product_version", "1.0\n")
            self.assertEqual(hardware.device_name(r), "ROG Ally RC71L")

    def test_falha_segura(self):
        with tempfile.TemporaryDirectory() as r:
            self.assertEqual(hardware.detect(r), "")

    def test_main_async_e_fora_dos_videos(self):
        base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        main = open(os.path.join(base, "main.py"), encoding="utf8").read()
        self.assertIn("async def get_hardware", main)
        self.assertIn("asyncio.to_thread(hardware.detect)", main)


if __name__ == "__main__":
    unittest.main()
