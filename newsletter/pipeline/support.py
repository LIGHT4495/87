"""마음 더하기(필요 물품)와 후원자 명단 데이터 로더.

마음더하기.json
{
  "intro": "등대의집에서 필요한 물품입니다.",
  "groups": [{"icon": "🧴", "title": "위생·생활용품", "items": ["성인용 기저귀", ...]}],
  "note": "식품은 유통기한이 넉넉한 제품으로 부탁드립니다.",
  "contact": "후원문의: 041)582-4495 (후원관련 2번)",
  "tel": "0415824495",
  "donors": {"title": "후원자 명단", "period": "2026년 4분기", "thanks": "(선택) 감사 문구", "sort": true}
}

후원자.csv  (엑셀에서 'CSV UTF-8' 또는 일반 'CSV'로 저장해도 됩니다)
구분,이름,게재
법인후원자,홍길동,
시설후원자,홍길동,
물품후원,○○상사,
법인후원자,김비공개,N        ← 게재 칸이 N/아니오/비공개면 명단에서 뺍니다
"""
import csv
import io
import json
from pathlib import Path

NO = {"n", "no", "x", "아니오", "비공개", "미게재", "거부"}


def load_wishlist(path):
    d = json.loads(Path(path).read_text(encoding="utf-8"))
    groups = []
    for g in d.get("groups", []):
        items = [str(i).strip() for i in g.get("items", []) if str(i).strip()]
        if items:
            groups.append({"icon": g.get("icon", ""), "title": g.get("title", ""), "items": items})
    return {
        "title": d.get("title", "마음 더하기"), "intro": d.get("intro", ""), "groups": groups,
        "note": d.get("note", ""), "contact": d.get("contact", ""),
        "tel": "".join(ch for ch in str(d.get("tel", "")) if ch.isdigit()),
        "donors": d.get("donors", {}),
    }


def _read_text(path):
    raw = Path(path).read_bytes()
    for enc in ("utf-8-sig", "cp949"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def load_donors(path, opts=None):
    """CSV → {title, period, thanks, categories[{title,names}], total, skipped}, 경고 목록."""
    opts = opts or {}
    rows = list(csv.reader(io.StringIO(_read_text(path))))
    if rows and rows[0] and rows[0][0].strip().lstrip("﻿") in ("구분", "분류", "category"):
        rows = rows[1:]
    cats, order, skipped, warnings = {}, [], 0, []
    for n, r in enumerate(rows, 2):
        r = [c.strip() for c in r] + ["", "", ""]
        cat, name, ok = r[0], r[1], r[2]
        if not cat and not name:
            continue
        if not cat or not name:
            warnings.append(f"후원자.csv {n}행: 구분 또는 이름이 비어 있어 건너뜁니다 ({cat or '?'} / {name or '?'}).")
            continue
        if ok.lower() in NO:
            skipped += 1
            continue
        if cat not in cats:
            cats[cat] = []
            order.append(cat)
        if name in cats[cat]:
            warnings.append(f"후원자.csv {n}행: '{cat}'에 '{name}'이(가) 중복되어 한 번만 싣습니다.")
            continue
        cats[cat].append(name)
    if opts.get("sort", True):
        for c in cats.values():
            c.sort()
    total = len({n for c in cats.values() for n in c})
    period = opts.get("period", "")
    thanks = opts.get("thanks") or (f"{period} 동안 " if period else "") + f"마음을 나누어 주신 {total}분(곳)께 깊이 감사드립니다."
    return {
        "title": opts.get("title", "후원자 명단"), "period": period, "thanks": thanks,
        "categories": [{"title": c, "names": cats[c]} for c in order], "total": total, "skipped": skipped,
    }, warnings
