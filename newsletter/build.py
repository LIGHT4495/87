#!/usr/bin/env python3
"""소식지 한 호를 만듭니다.

    python build.py 샘플호                # issues/샘플호 → dist/샘플호/
    python build.py 2026-12 --no-check   # 자동 화면 점검 생략

결과:
    dist/<호>/web/                 웹진(읽기 + 책 화면, file:// 로도 열림)
    dist/<호>/미리보기_<호>.zip    국장님·원장님 승인용 묶음
"""
import argparse
import json
import shutil
import sys
from pathlib import Path

from pipeline import check as checker
from pipeline import manuscript, package, photos, render

ROOT = Path(__file__).resolve().parent


def log(msg):
    print(msg, flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("issue", help="issues/ 아래 폴더 이름")
    ap.add_argument("--issues-dir", default=str(ROOT / "issues"))
    ap.add_argument("--out", default=str(ROOT / "dist"))
    ap.add_argument("--no-check", action="store_true", help="자동 화면 점검(Playwright) 생략")
    args = ap.parse_args()

    cfg = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
    src = Path(args.issues_dir) / args.issue
    ms = src / "원고.md"
    pdir = src / "photos"
    if not ms.exists() or not pdir.is_dir():
        sys.exit(f"'{src}' 안에 원고.md 와 photos/ 폴더가 필요합니다.")

    dist = Path(args.out) / args.issue
    web = dist / "web"
    if dist.exists():
        shutil.rmtree(dist)
    web.mkdir(parents=True)

    log("① 자료 읽기")
    meta, chapters, warnings = manuscript.parse(ms.read_text(encoding="utf-8"))
    if not chapters:
        sys.exit("원고.md 에 챕터('# 제목')가 없습니다.")
    log(f"   챕터 {len(chapters)}개")

    log("② 사진 선별")
    analyzed = photos.analyze(pdir, cfg)
    warnings += photos.select(chapters, analyzed, cfg)
    cover, names = photos.export(chapters, analyzed, pdir, web / "img", cfg, meta.get("표지"))
    where = {}
    for i, ch in enumerate(chapters, 1):
        for ph in ch["photos"]:
            where[ph["file"]] = f"{i}. {ch['title']}"
    for a in analyzed:
        a["_where"] = where.get(a["file"], "")
        a["_thumb"] = f"img/t_{names[a['file']]}.jpg" if a["file"] in names else ""
        if a["_thumb"] == "":
            # 사용하지 않은 사진도 리포트에 보이도록 작은 썸네일 생성
            from PIL import Image
            im = photos._open(a["path"])
            tn = f"img/t_x_{Path(a['file']).stem}.jpg"
            photos._save(im, web / tn, cfg["thumb_px"], q=70)
            a["_thumb"] = tn
    used = sum(1 for a in analyzed if a["used"])
    log(f"   후보 {len(analyzed)}장 → 제외 {sum(1 for a in analyzed if a['status'] != 'ok')}장, 사용 {used}장")

    log("③ 챕터 구성 · 이중 화면 생성")
    audio_dir = src / "audio"
    for i, ch in enumerate(chapters, 1):
        f = audio_dir / f"{i:02d}.mp3"
        if f.exists():
            (web / "audio").mkdir(exist_ok=True)
            shutil.copy(f, web / "audio" / f.name)
            ch["audio"] = f"audio/{f.name}"
    bgm = next(iter(sorted(src.glob("*.mp3"))), None)
    if bgm:
        (web / "audio").mkdir(exist_ok=True)
        shutil.copy(bgm, web / "audio" / "bgm.mp3")
    issue = {
        "issue": meta.get("호", args.issue), "issueLabel": meta.get("호", args.issue),
        "title": meta.get("제목", f"{cfg['org']} 소식"), "subtitle": meta.get("부제", ""),
        "date": meta.get("발행일", ""), "org": meta.get("발행처", cfg["org"]),
        "cover": cover, "bgm": "audio/bgm.mp3" if bgm else "", "chapters": chapters,
    }
    (dist / "issue.json").write_text(json.dumps(issue, ensure_ascii=False, indent=2), encoding="utf-8")
    render.write_site(web, issue, cfg)
    log(f"   {web / 'index.html'}")

    log("④ 음성 내레이션")
    n_audio = sum(1 for c in chapters if c.get("audio"))
    log(f"   챕터 음성 {n_audio}/{len(chapters)}개 (없으면 읽기 화면은 기기 음성으로 대체)")

    if args.no_check:
        check = {"skipped": True, "reason": "--no-check 옵션으로 건너뜀", "problems": [], "shots": []}
        log("⑤ 자동 점검 생략")
    else:
        log("⑤ 자동 화면 점검(Playwright)")
        check = checker.run(web, dist / "_check")
        if check.get("skipped"):
            log("   건너뜀: " + check["reason"])
        else:
            errs = [p for p in check["problems"] if p["level"] == "error"]
            log(f"   오류 {len(errs)}건 / 경고 {len(check['problems']) - len(errs)}건")
            for p in check["problems"]:
                log(f"   - [{p['level']}] {p['where']}: {p['msg']}")

    report = package.report_html(issue["title"], analyzed, warnings, check, dist)
    checklist = package.checklist_html(issue["title"], analyzed)
    z = package.make_zip(args.issue, dist, web, report, checklist, dist / "_check" / "shots")
    (dist / "점검리포트.html").write_text(report, encoding="utf-8")
    log(f"\n완료: {z}")
    if warnings:
        log("확인 필요:\n  - " + "\n  - ".join(warnings))
    errs = [p for p in check.get("problems", []) if p["level"] == "error"]
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()
