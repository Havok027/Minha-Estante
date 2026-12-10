import base64
import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

import media  # noqa: E402


class CustomMusicTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.folder = os.path.join(self.tmp, "music")

    def _src(self, name, data=b"ID3fake"):
        p = os.path.join(self.tmp, name)
        with open(p, "wb") as f:
            f.write(data)
        return p

    def test_import_info_and_chunks(self):
        self.assertIsNone(media.music_info(self.folder))
        info = media.import_music(self._src("Minha faixa.mp3", b"x" * 3000), self.folder)
        self.assertEqual(info, {"name": "Minha faixa.mp3", "size": 3000})
        self.assertEqual(media.music_info(self.folder)["name"], "Minha faixa.mp3")
        c = media.read_music_chunk(self.folder, 1000, 1500)
        self.assertEqual(c["size"], 3000)
        self.assertEqual(len(base64.b64decode(c["data"])), 1500)

    def test_replaces_previous_file(self):
        media.import_music(self._src("a.mp3"), self.folder)
        media.import_music(self._src("b.ogg"), self.folder)
        files = sorted(f for f in os.listdir(self.folder) if f.startswith("custom."))
        self.assertEqual(files, ["custom.name", "custom.ogg"])
        self.assertEqual(media.music_info(self.folder)["name"], "b.ogg")

    def test_rejects_bad_files(self):
        with self.assertRaises(ValueError):
            media.import_music(self._src("video.mp4"), self.folder)
        with self.assertRaises(ValueError):
            media.import_music(os.path.join(self.tmp, "nao_existe.mp3"), self.folder)
        with self.assertRaises(ValueError):
            media.import_music(self._src("vazio.mp3", b""), self.folder)
        with self.assertRaises(ValueError):
            media.read_music_chunk(self.folder, 0)

    def test_start_dir(self):
        self.assertEqual(media.music_start_dir(self.tmp), self.tmp)
        os.makedirs(os.path.join(self.tmp, "Music"))
        self.assertEqual(media.music_start_dir(self.tmp), os.path.join(self.tmp, "Music"))


if __name__ == "__main__":
    unittest.main()
