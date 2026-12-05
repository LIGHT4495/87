#!/usr/bin/env python3
"""행사 폴더별로 사진을 걸러 섹션별 대표 사진을 고릅니다.

    python select.py 2026-4Q                  # issues/2026-4Q/photos/<행사 폴더>/… 를 분석
    python select.py 2026-4Q --workers 4      # 컴퓨터 코어 수만큼 병렬 처리

입력  issues/<호>/photos/<행사 폴더>/*.jpg      (드라이브 사진첩을 그대로 내려받아 넣으세요)
      issues/<호>/섹션.json                     (행사 → 섹션 배치, 섹션별 목표 장수)
      issues/<호>/선별수정.txt                  (선택: 사진표에서 바꾼 내용, '+ 경로' / '- 경로')
출력  issues/<호>/selection.json                (build.py 가 읽는 선별 결과)
      dist/<호>/선별/사진표.html                (국장님·원장님과 함께 볼 사진표)
"""
import argparse
import json
import os
import shutil
import sys
from pathlib import Path

from pipeline import curate, photos, sheet

ROOT = Path(__file__).resolve().parent


def main():
    for stream in (sys.stdout, sys.stderr):  # 윈도우 콘솔에서도 한글이 깨지지 않게
        try:
            stream.reconfigure(errors="replace")
        except Exception:
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("issue")
    ap.add_argument("--issues-dir", default=str(ROOT / "issues"))
    ap.add_argument("--out", default=str(ROOT / "dist"))
    ap.add_argument("--photos", help="사진 폴더 위치(기본: issues/<호>/photos). 10월·11월 사진첩을 한 폴더에 모아 지정")
    ap.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) - 1))
    args = ap.parse_args()

    cfg = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
    src = Path(args.issues_dir) / args.issue
    pdir, scfg = (Path(args.photos) if args.photos else src / "photos"), src / "섹션.json"
    if not pdir.is_dir() or not scfg.exists():
        sys.exit(f"'{src}' 안에 photos/ 폴더(행사 폴더들)와 섹션.json 이 필요합니다.")

    out = Path(args.out) / args.issue / "선별"
    if out.exists():
        shutil.rmtree(out)
    n_files = len(photos.list_images(pdir))
    print(f"사진 {n_files}장 분석 중… (병렬 {args.workers})", flush=True)
    items = photos.analyze(pdir, cfg, workers=args.workers, thumb_dir=out / "thumbs",
                           progress=lambda a, b: print(f"  {a}/{b}", flush=True))
    sections = curate.load_sections(scfg)
    selection, summary = curate.curate(items, sections, cfg, curate.load_overrides(src / "선별수정.txt"))
    selection["issue"] = args.issue

    (src / "selection.json").write_text(json.dumps(selection, ensure_ascii=False, indent=2), encoding="utf-8")
    (out / "사진표.html").write_text(sheet.build(args.issue, selection, items, summary), encoding="utf-8")

    print("\n섹션별 선별 결과")
    for s in selection["sections"]:
        print(f"■ {s['title']}  {len(s['photos'])}장 / 목표 {s['target']}장")
        for x in (y for y in summary if y["section"] == s["title"]):
            print(f"   - {x['event']}: 전체 {x['total']} → 사용 가능 {x['ok']} → 선택 {x['picked']}")
    bad = {}
    for it in items:
        if it["status"] != "ok":
            bad[it["status"]] = bad.get(it["status"], 0) + 1
    print("\n걸러낸 사진: " + (", ".join(f"{photos.STATUS_TEXT[k]} {v}장" for k, v in bad.items()) or "없음"))
    for key, label in (("unassigned", "섹션 미배정 행사"), ("hold", "보류 행사"), ("excluded", "제외 행사")):
        if selection[key]:
            print(f"{label}: " + " / ".join(selection[key]))
    print(f"\n사진표: {out / '사진표.html'}\n선별 결과: {src / 'selection.json'}")


if __name__ == "__main__":
    main()
