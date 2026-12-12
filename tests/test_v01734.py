import json
import os
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class RepositoryTest(unittest.TestCase):
    def test_package_declares_repository(self):
        with open(os.path.join(ROOT, "package.json"), encoding="utf-8") as f:
            pkg = json.load(f)
        self.assertEqual(pkg["repository"]["url"], "https://github.com/Havok027/Minha-Estante")


if __name__ == "__main__":
    unittest.main()
