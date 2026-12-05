import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from pipeline import manuscript, photos  # noqa: E402

CFG = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))


class ManuscriptTest(unittest.TestCase):
    def test_parse(self):
        meta, ch, warn = manuscript.parse("---\n호: 2026-12\n제목: 테스트\n---\n\n# 하나\n![설명](a.jpg)\n첫 줄\n이어진 줄\n\n둘째 문단\n\n# 둘\n본문\n")
        self.assertEqual(meta["호"], "2026-12")
        self.assertEqual([c["title"] for c in ch], ["하나", "둘"])
        self.assertEqual(ch[0]["photos"], [{"caption": "설명", "file": "a.jpg"}])
        self.assertEqual(ch[0]["paragraphs"], ["첫 줄 이어진 줄", "둘째 문단"])

    def test_text_before_first_chapter_warns(self):
        _, ch, warn = manuscript.parse("머리말\n# 제목\n내용")
        self.assertEqual(len(ch), 1)
        self.assertTrue(warn)


class PhotoTest(unittest.TestCase):
    def setUp(self):
        sys.path.insert(0, str(ROOT / "scripts"))
        self.sample = ROOT / "issues" / "샘플호" / "photos"
        if not self.sample.exists():
            import subprocess
            subprocess.run([sys.executable, str(ROOT / "scripts" / "make_sample.py")], check=True)

    def test_blur_and_duplicate_detected(self):
        res = {a["file"]: a for a in photos.analyze(self.sample, CFG)}
        self.assertEqual(res["IMG_011_흔들림.jpg"]["status"], "blurry")
        dups = {a["file"] for a in res.values() if a["status"] == "duplicate"}
        self.assertTrue({"IMG_005.jpg", "IMG_012_연사.jpg"} & dups)
        self.assertEqual(res["IMG_001.jpg"]["status"], "ok")

    def test_select_fills_empty_chapter_and_flags_missing(self):
        analyzed = photos.analyze(self.sample, CFG)
        chapters = [{"title": "a", "photos": [{"caption": "", "file": "없는파일.jpg"}], "paragraphs": []}]
        warns = photos.select(chapters, analyzed, CFG)
        self.assertTrue(any("없는파일" in w for w in warns))
        self.assertTrue(chapters[0]["photos"])  # 자동 배정


if __name__ == "__main__":
    unittest.main()
