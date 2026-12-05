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
from pipeline import manuscript, package, photos, render, support

ROOT = Path(__file__).resolve().parent


def log(msg):
    print(msg, flush=True)


def main():
    for stream in (sys.stdout, sys.stderr):  # 윈도우 콘솔에서도 한글이 깨지지 않게
        try:
            stream.reconfigure(errors="replace")
        except Exception:
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("issue", help="issues/ 아래 폴더 이름")
    ap.add_argument("--issues-dir", default=str(ROOT / "issues"))
    ap.add_argument("--out", default=str(ROOT / "dist"))
    ap.add_argument("--photos", help="사진 폴더 위치(기본: issues/<호>/photos). 10월·11월 사진첩을 한 폴더에 모아 지정")
    ap.add_argument("--no-check", action="store_true", help="자동 화면 점검(Playwright) 생략")
    args = ap.parse_args()

    cfg = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
    src = Path(args.issues_dir) / args.issue
    ms = src / "원고.md"
    pdir = Path(args.photos) if args.photos else src / "photos"
    if not ms.exists() or not pdir.is_dir():
        sys.exit(f"'{src}' 안에 원고.md 와 photos/ 폴더가 필요합니다.")

    dist = Path(args.out) / args.issue
    web = dist / "web"
    if dist.exists():  # 선별 폴더(사진표)는 select.py 의 산출물이므로 남겨 둡니다.
        for child in dist.iterdir():
            if child.name != "선별":
                shutil.rmtree(child) if child.is_dir() else child.unlink()
    web.mkdir(parents=True)

    log("① 자료 읽기")
    meta, chapters, warnings = manuscript.parse(ms.read_text(encoding="utf-8"))
    if not chapters:
        sys.exit("원고.md 에 챕터('# 제목')가 없습니다.")
    log(f"   챕터 {len(chapters)}개")

    log("① -2 마음 더하기 · 후원자 명단")
    wl = dn = None
    donor_total = 0
    if (src / "마음더하기.json").exists():
        wl = support.load_wishlist(src / "마음더하기.json")
    if (src / "후원자.csv").exists():
        dn, w = support.load_donors(src / "후원자.csv", (wl or {}).get("donors", {}))
        warnings += w
        donor_total = dn["total"]
        log(f"   후원자 {dn['total']}분(곳), 구분 {len(dn['categories'])}개, 게재 제외 {dn['skipped']}건")
    for kind, data, default_title in (("wishlist", wl, "마음 더하기"), ("donors", dn, "마음 더하기 · 후원자 명단")):
        marked = [c for c in chapters if c.get("kind") == kind]
        if data is None:
            for c in marked:
                warnings.append(f"[{c['title']}] 에 필요한 {'마음더하기.json' if kind == 'wishlist' else '후원자.csv'} 파일이 없어 빈 페이지가 됩니다.")
                chapters.remove(c)
            continue
        ch = marked[0] if marked else {"title": data.get("title") or default_title, "photos": [], "paragraphs": [], "kind": kind}
        if not marked:
            ch["title"] = default_title
            chapters.append(ch)
        ch["kind"] = kind
        ch[kind] = data
        if not ch["paragraphs"]:
            ch["paragraphs"] = [data["intro"] if kind == "wishlist" else data["thanks"]]
        log(f"   {ch['title']}: {'필요 물품 ' + str(len(data['groups'])) + '묶음' if kind == 'wishlist' else '명단 ' + str(data['total']) + '명'}")

    log("② 사진 선별")
    sel = {}
    sel_path = src / "selection.json"
    if sel_path.exists():
        sel = json.loads(sel_path.read_text(encoding="utf-8"))
        by_title = {c["title"]: c for c in chapters}
        for sec in sel.get("sections", []):
            ch = by_title.get(sec["title"])
            if ch is None:
                warnings.append(f"선별 결과에 있는 섹션 '{sec['title']}' 이(가) 원고.md 에 없어 맨 끝에 추가했습니다.")
                ch = {"title": sec["title"], "photos": [], "paragraphs": []}
                chapters.append(ch)
            ch["photos"] = ch["photos"] + [{"caption": "", "file": p["file"], "event": p["event"], "date": p.get("date", "")}
                                          for p in sec["photos"]]
        log(f"   선별 결과 사용: {sel_path.name} (python select.py 로 만든 파일)")
    needed = {ph["file"] for c in chapters for ph in c["photos"]}
    analyzed = photos.analyze(pdir, cfg, only=needed)
    warnings += photos.select(chapters, analyzed, cfg, auto_fill=not sel)
    cover, names = photos.export(chapters, analyzed, pdir, web / "img", cfg, meta.get("표지"))
    where = {}
    for i, ch in enumerate(chapters, 1):
        for ph in ch["photos"]:
            where[ph["file"]] = f"{i}. {ch['title']}"
    for a in analyzed:
        a["_where"] = where.get(a["file"], "")
        a["_thumb"] = f"img/t_{names[a['file']]}.jpg" if a["file"] in names else ""
    used = sum(1 for a in analyzed if a["used"])
    log(f"   사용 사진 {used}장 (원고에 직접 지정했거나 선별 결과에서 가져온 사진)")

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
    checklist = package.checklist_html(issue["title"], analyzed, donor_total)
    z = package.make_zip(args.issue, dist, web, report, checklist, dist / "_check" / "shots")
    (dist / "점검리포트.html").write_text(report, encoding="utf-8")
    log(f"\n완료: {z}")
    if warnings:
        log("확인 필요:\n  - " + "\n  - ".join(warnings))
    errs = [p for p in check.get("problems", []) if p["level"] == "error"]
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()
