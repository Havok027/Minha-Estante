import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402


class MusicSourceSettingTest(unittest.TestCase):
    def test_setting_allowed(self):
        self.assertIn("video_music_src", db.ALLOWED_SETTINGS)


if __name__ == "__main__":
    unittest.main()
