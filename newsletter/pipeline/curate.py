"""행사 폴더 → 섹션 배치 → 행사별 대표 사진 선별.

섹션.json 형식:
{
  "sections": [{"title": "동아리활동", "target": 16, "events": ["음악동아리", "드라이브"]}, ...],
  "exclude": ["긴급사례회의"],     # 소식지에 쓰지 않을 행사(폴더 이름에 포함된 말)
  "hold":    ["스페셜데이"]        # 확인이 필요해 이번엔 보류할 행사
}
행사 폴더 이름에 키워드가 '포함'되면 그 섹션으로 갑니다(공백 무시). 키워드가 그 행사의 표기명이 됩니다.
"""
import json
import math
import re
from pathlib import Path

from . import photos as P

DATE_RE = re.compile(r"(?:20)?\d{2}\.\s*(\d{1,2})[.\s]\s*(\d{1,2})")


def event_date(name):
    m = DATE_RE.search(name)
    return (int(m.group(1)), int(m.group(2))) if m else (99, 99)


def date_text(name):
    d = event_date(name)
    return f"{d[0]}.{d[1]}" if d[0] != 99 else ""


def _norm(s):
    return re.sub(r"\s+", "", s)


def _hit(name, keywords):
    n = _norm(name)
    return next((k for k in keywords if _norm(k) in n), None)


def load_sections(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def load_overrides(path):
    inc, exc = [], []
    p = Path(path)
    if p.exists():
        for raw in p.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if line[0] in "+-" and len(line) > 1:
                (inc if line[0] == "+" else exc).append(line[1:].strip())
    return inc, exc


def _resolve(spec, items):
    """경로 또는 파일명으로 사진을 찾습니다."""
    spec = spec.replace("\\", "/")
    for it in items:
        if it["file"] == spec:
            return it
    hits = [it for it in items if Path(it["file"]).name == spec]
    return hits[0] if len(hits) == 1 else None


def _quality(it, p90):
    s = min(1.0, it["score"] / p90) if p90 > 0 else 0.0
    e = 1 - min(abs(it["brightness"] - 128) / 128, 1) * 0.5
    return s * e


def pick(cands, n, forced=()):
    """품질 + 다양성(이미 고른 사진과 달라 보이는 것)을 함께 보고 n 장을 고릅니다."""
    chosen = list(forced)
    pool = [c for c in cands if c not in chosen]
    scores = sorted(c["score"] for c in cands) or [0]
    p90 = scores[int(0.9 * (len(scores) - 1))]
    while len(chosen) < n and pool:
        def val(c):
            md = min([P.hamming(c["hash"], x["hash"]) for x in chosen] or [32])
            return 0.5 * _quality(c, p90) + 0.5 * min(md, 32) / 32
        best = max(pool, key=val)
        chosen.append(best)
        pool.remove(best)
    return chosen


def allocate(total, caps, min_each, max_each):
    """섹션 목표 장수를 행사별 후보 수의 제곱근에 비례해 나눕니다."""
    k = len(caps)
    if not k:
        return []
    w = [math.sqrt(c) for c in caps]
    sw = sum(w) or 1
    n = [min(c, max_each, max(min_each if c else 0, round(total * wi / sw))) for c, wi in zip(caps, w)]
    while sum(n) > total:
        i = max(range(k), key=lambda j: n[j])
        if n[i] <= 1:
            break
        n[i] -= 1
    while sum(n) < total:
        room = [(min(caps[j], max_each) - n[j], j) for j in range(k)]
        room = [r for r in room if r[0] > 0]
        if not room:
            break
        n[max(room)[1]] += 1
    return n


def curate(items, sections_cfg, cfg, overrides=None):
    """분석된 사진들로 섹션별 선별 결과를 만듭니다."""
    inc_specs, exc_specs = overrides or ([], [])
    forced_ex = {i["file"] for s in exc_specs if (i := _resolve(s, items))}
    forced_in = [i for s in inc_specs if (i := _resolve(s, items))]

    events = {}
    for it in items:
        events.setdefault(it["event"], []).append(it)

    secs = sections_cfg["sections"]
    assign = {s["title"]: [] for s in secs}
    excluded, hold, unassigned = [], [], []
    for ev in sorted(events, key=lambda e: (event_date(e), e)):
        if _hit(ev, sections_cfg.get("exclude", [])):
            excluded.append(ev); continue
        if _hit(ev, sections_cfg.get("hold", [])):
            hold.append(ev); continue
        placed = False
        for s in secs:
            kw = _hit(ev, s.get("events", []))
            if kw:
                assign[s["title"]].append((ev, kw)); placed = True; break
        if not placed:
            unassigned.append(ev)

    out_sections, summary = [], []
    for s in secs:
        evs = assign[s["title"]]
        target = s.get("target", cfg["default_section_target"])
        pools = []
        for ev, kw in evs:
            cand = [i for i in events[ev] if i["status"] == "ok" and i["file"] not in forced_ex]
            pools.append(cand)
        counts = allocate(target, [len(c) for c in pools], cfg["min_per_event"], cfg["max_per_event"])
        photos = []
        for (ev, kw), cand, n in zip(evs, pools, counts):
            forced = [i for i in forced_in if i["event"] == ev]
            for f in forced:
                if f not in cand:
                    cand = cand + [f]
            ch = sorted(pick(cand, max(n, len(forced)), forced), key=lambda x: x["file"])
            for it in ch:
                it["chosen"] = True
                photos.append({"file": it["file"], "event": kw, "date": date_text(ev)})
            summary.append({"section": s["title"], "event": ev, "label": kw, "total": len(events[ev]),
                            "ok": len(cand), "picked": len(ch)})
        out_sections.append({"title": s["title"], "target": target, "photos": photos})
    return {"sections": out_sections, "excluded": excluded, "hold": hold, "unassigned": unassigned}, summary
