import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deps  # noqa: E402


class DepsTest(unittest.TestCase):
    def test_setup_without_vendor_returns_false(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertFalse(deps.setup(d))

    def test_setup_adds_vendor_to_path_once(self):
        with tempfile.TemporaryDirectory() as d:
            vendor = os.path.join(d, "py_modules", "vendor")
            os.makedirs(vendor)
            try:
                self.assertTrue(deps.setup(d))
                self.assertTrue(deps.setup(d))
                self.assertEqual(sys.path.count(vendor), 1)
            finally:
                while vendor in sys.path:
                    sys.path.remove(vendor)


if __name__ == "__main__":
    unittest.main()
