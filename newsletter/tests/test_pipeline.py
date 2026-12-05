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


class CurateTest(unittest.TestCase):
    def test_event_date(self):
        from pipeline import curate
        self.assertEqual(curate.event_date("2026.11.07 삽교천 나들이"), (11, 7))
        self.assertEqual(curate.event_date("26.10.24 피노카페(홍길동)"), (10, 24))
        self.assertEqual(curate.event_date("2026.11 22. 쥬쥬핑 실내동물원"), (11, 22))
        self.assertEqual(curate.event_date("2026.10.10월 레크레이션 활동"), (10, 10))
        self.assertEqual(curate.event_date("0.사진동아리 사진"), (99, 99))

    def test_allocate_hits_total_and_limits(self):
        from pipeline import curate
        n = curate.allocate(16, [40, 10, 4, 30], 2, 8)
        self.assertEqual(sum(n), 16)
        self.assertTrue(all(x <= 8 for x in n))
        self.assertTrue(all(x >= 2 for x in n))
        self.assertEqual(curate.allocate(10, [3, 2], 2, 8), [3, 2])  # 후보가 모자라면 있는 만큼

    def test_end_to_end_on_event_sample(self):
        import subprocess
        from pipeline import curate
        root = ROOT / "issues" / "샘플행사"
        if not (root / "photos").exists():
            subprocess.run([sys.executable, str(ROOT / "scripts" / "make_sample.py"), "--events"], check=True)
        items = photos.analyze(root / "photos", CFG)
        sel, summary = curate.curate(items, curate.load_sections(root / "섹션.json"), CFG)
        self.assertIn("2026.11.10 곽민수 이용인 긴급사례회의", sel["excluded"])
        self.assertIn("행복누림배움터 사진모음", sel["hold"])
        self.assertIn("2026.12.01 새로운행사", sel["unassigned"])
        sec = {s["title"]: s for s in sel["sections"]}
        self.assertEqual(len(sec["함께해서 행복한 우리"]["photos"]), 12)
        chosen = {p["file"] for s in sel["sections"] for p in s["photos"]}
        bad = {i["file"] for i in items if i["status"] != "ok"}
        self.assertFalse(chosen & bad)  # 흐림·중복·어두운 사진은 고르지 않는다

    def test_overrides(self):
        from pipeline import curate
        root = ROOT / "issues" / "샘플행사"
        items = photos.analyze(root / "photos", CFG)
        sel, _ = curate.curate(items, curate.load_sections(root / "섹션.json"), CFG)
        first = sel["sections"][1]["photos"][0]["file"]
        sel2, _ = curate.curate(items, curate.load_sections(root / "섹션.json"), CFG, ([], [first]))
        self.assertNotIn(first, {p["file"] for s in sel2["sections"] for p in s["photos"]})


class SupportTest(unittest.TestCase):
    def _csv(self, text, enc="utf-8-sig"):
        d = tempfile.mkdtemp()
        p = Path(d) / "후원자.csv"
        p.write_bytes(text.encode(enc))
        return p

    def test_donors_skip_dedupe_sort(self):
        from pipeline import support
        p = self._csv("구분,이름,게재\n법인후원자,다,\n법인후원자,가,\n법인후원자,가,\n법인후원자,나,N\n물품후원,나상사,\n,,\n법인후원자,,\n")
        d, warn = support.load_donors(p, {"period": "2026년 4분기"})
        cats = {c["title"]: c["names"] for c in d["categories"]}
        self.assertEqual(cats["법인후원자"], ["가", "다"])  # 비공개 제외, 중복 제거, 가나다순
        self.assertEqual(d["skipped"], 1)
        self.assertEqual(d["total"], 3)
        self.assertEqual(len(warn), 2)  # 중복 1 + 이름 빈 행 1
        self.assertIn("2026년 4분기", d["thanks"])

    def test_donors_excel_cp949(self):
        from pipeline import support
        p = self._csv("구분,이름\n법인후원자,홍길동\n", enc="cp949")
        d, _ = support.load_donors(p)
        self.assertEqual(d["categories"][0]["names"], ["홍길동"])

    def test_wishlist_and_markers(self):
        from pipeline import manuscript, support
        w = support.load_wishlist(ROOT / "issues" / "2026-4Q" / "마음더하기.json")
        self.assertEqual(w["tel"], "0415824495")
        self.assertTrue(all(g["items"] for g in w["groups"]))
        _, ch, _ = manuscript.parse("# 마음 더하기\n@마음더하기\n\n# 후원자 명단\n@후원자 명단\n")
        self.assertEqual([c.get("kind") for c in ch], ["wishlist", "donors"])
