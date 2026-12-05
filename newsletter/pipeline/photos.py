"""사진 분석(1차 기계 필터)과 웹용 이미지 생성.

외부 의존성은 Pillow, numpy 뿐입니다.
- 흐림: 라플라시안 분산(OpenCV 방식과 동일한 지표)
- 중복: dHash 해밍 거리 (같은 행사 폴더 안에서만 비교)
- 노출: 평균 밝기, 해상도: 짧은 변
JPEG 는 draft 모드로 축소 디코딩해 수 MB 짜리 카카오톡 원본도 빠르게 읽습니다.
"""
import statistics
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

EXTS = {".jpg", ".jpeg", ".png", ".webp"}
STATUS_TEXT = {"ok": "사용 가능", "blurry": "흐림 의심", "duplicate": "비슷한 사진", "dark": "너무 어두움",
               "bright": "너무 밝음", "small": "해상도 낮음"}


def _open(path, max_px=None):
    img = Image.open(path)
    if max_px and img.format == "JPEG":
        img.draft("RGB", (max_px, max_px))
    img = ImageOps.exif_transpose(img)
    return img.convert("RGB")


def sharpness(img):
    g = img.convert("L")
    g.thumbnail((640, 640))
    a = np.asarray(g, dtype=np.float32)
    lap = -4 * a[1:-1, 1:-1] + a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:]
    return float(lap.var())


def dhash(img):
    g = img.convert("L").resize((9, 8), Image.LANCZOS)
    a = np.asarray(g, dtype=np.int16)
    bits = (a[:, 1:] > a[:, :-1]).flatten()
    return int("".join("1" if b else "0" for b in bits), 2)


def hamming(a, b):
    return bin(a ^ b).count("1")


def analyze_file(args):
    """사진 한 장의 지표를 계산합니다(프로세스 풀에서 실행)."""
    path, rel, thumb_path, thumb_px = args
    with Image.open(path) as im:
        orig_w, orig_h = im.size
    img = _open(path, 1024)
    g = img.convert("L")
    g.thumbnail((200, 200))
    if thumb_path:
        t = img.copy()
        t.thumbnail((thumb_px, thumb_px), Image.LANCZOS)
        t.save(thumb_path, "JPEG", quality=70)
    return {
        "file": rel, "path": str(path), "w": orig_w, "h": orig_h,
        "event": Path(rel).parent.name if Path(rel).parent.name else "",
        "score": round(sharpness(img), 1), "hash": dhash(img),
        "brightness": round(float(np.asarray(g, dtype=np.float32).mean()), 1),
        "status": "ok", "note": "",
    }


def mark(items, cfg):
    """흐림·어두움·해상도·중복을 판정합니다. 중복은 같은 행사 폴더 안에서만 비교합니다."""
    groups = {}
    for it in items:
        groups.setdefault(it["event"], []).append(it)
    rel = cfg.get("blur_relative", 0.35)
    for grp in groups.values():
        med = statistics.median(i["score"] for i in grp)
        for it in grp:
            it["status"], it["note"] = "ok", ""
            if min(it["w"], it["h"]) < cfg.get("min_side_px", 600):
                it["status"], it["note"] = "small", f"해상도 낮음({it['w']}×{it['h']})"
            elif it["brightness"] < cfg.get("dark_max", 35):
                it["status"], it["note"] = "dark", f"너무 어두움(밝기 {it['brightness']})"
            elif it["brightness"] > cfg.get("bright_min", 225):
                it["status"], it["note"] = "bright", f"너무 밝음(밝기 {it['brightness']})"
            elif it["score"] < cfg["blur_min_score"] or (len(grp) >= 5 and it["score"] < rel * med):
                it["status"], it["note"] = "blurry", f"초점 흐림 의심(선명도 {it['score']}, 폴더 중앙값 {med:.0f})"
        live = sorted((i for i in grp if i["status"] == "ok"), key=lambda x: -x["score"])
        kept = []
        for it in live:
            twin = next((k for k in kept if hamming(k["hash"], it["hash"]) <= cfg["dup_max_distance"]), None)
            if twin:
                it["status"], it["note"] = "duplicate", f"{Path(twin['file']).name} 와(과) 비슷한 사진"
            else:
                kept.append(it)
    return items


def list_images(photos_dir):
    root = Path(photos_dir)
    return [p for p in sorted(root.rglob("*")) if p.is_file() and p.suffix.lower() in EXTS]


def analyze(photos_dir, cfg, only=None, workers=1, thumb_dir=None, progress=None):
    """폴더(하위 행사 폴더 포함)의 사진을 검사해 상태를 붙입니다. only: 상대경로 집합."""
    root = Path(photos_dir)
    jobs = []
    for i, p in enumerate(list_images(root)):
        rel = p.relative_to(root).as_posix()
        if only is not None and rel not in only:
            continue
        tp = None
        if thumb_dir:
            Path(thumb_dir).mkdir(parents=True, exist_ok=True)
            tp = str(Path(thumb_dir) / f"{len(jobs):05d}.jpg")
        jobs.append((str(p), rel, tp, cfg.get("sheet_thumb_px", 240)))
    if workers and workers > 1 and len(jobs) > 8:
        with ProcessPoolExecutor(max_workers=workers) as ex:
            items = []
            for n, it in enumerate(ex.map(analyze_file, jobs, chunksize=4), 1):
                items.append(it)
                if progress and n % 25 == 0:
                    progress(n, len(jobs))
    else:
        items = []
        for n, j in enumerate(jobs, 1):
            items.append(analyze_file(j))
            if progress and n % 25 == 0:
                progress(n, len(jobs))
    for it, j in zip(items, jobs):
        it["thumb"] = Path(j[2]).name if j[2] else ""
    return mark(items, cfg)


def select(chapters, analyzed, cfg, auto_fill=True):
    """원고가 지정한 사진은 항상 사용합니다. auto_fill 이면 사진 없는 챕터를 후보에서 채웁니다.

    반환: 경고 목록. chapters[*]['photos'] 의 'file' 은 실제 존재하는 파일로 정리됩니다.
    """
    by_name = {a["file"]: a for a in analyzed}
    warnings, used = [], set()
    for ch in chapters:
        keep = []
        for ph in ch["photos"]:
            a = by_name.get(ph["file"])
            if a is None:
                warnings.append(f"[{ch['title']}] 사진 '{ph['file']}' 이(가) 사진 폴더에 없습니다.")
                continue
            if a["status"] != "ok" and not ph.get("event"):  # 자동 선별분은 이미 걸러졌으므로 직접 지정한 것만 알림
                warnings.append(f"[{ch['title']}] 지정하신 '{a['file']}': {a['note'] or a['status']} (그대로 사용합니다)")
            used.add(a["file"])
            keep.append(ph)
        ch["photos"] = keep

    auto = []
    if auto_fill:
        pool = [a for a in analyzed if a["status"] == "ok" and a["file"] not in used]
        for ch in chapters:
            if not ch["photos"] and pool:
                a = pool.pop(0)
                ch["photos"].append({"caption": "", "file": a["file"], "auto": True})
                used.add(a["file"]); auto.append(a["file"])
        total = sum(len(c["photos"]) for c in chapters)
        i = 0
        while pool and total < cfg["photos_per_issue_target"] and chapters and i < 100:
            ch = chapters[i % len(chapters)]
            if len(ch["photos"]) < cfg["max_photos_per_chapter"]:
                a = pool.pop(0)
                ch["photos"].append({"caption": "", "file": a["file"], "auto": True})
                used.add(a["file"]); auto.append(a["file"]); total += 1
            i += 1
    for a in analyzed:
        a["used"] = a["file"] in used
        a["auto"] = a["file"] in auto
    return warnings


def _save(img, path, max_px, q=82):
    im = img.copy()
    im.thumbnail((max_px, max_px), Image.LANCZOS)
    im.save(path, "JPEG", quality=q, optimize=True, progressive=True)
    return im.size


def export(chapters, analyzed, photos_dir, out_img_dir, cfg, cover_file=None):
    """웹용 이미지(p01.jpg…), 썸네일, 링크 미리보기(og.jpg)를 만듭니다."""
    out = Path(out_img_dir)
    out.mkdir(parents=True, exist_ok=True)
    names, n, first = {}, 0, None
    for ch in chapters:
        for ph in ch["photos"]:
            src = ph["file"]
            if src not in names:
                n += 1
                base = f"p{n:03d}"
                img = _open(Path(photos_dir) / src, cfg["max_photo_px"] * 2)
                w, h = _save(img, out / f"{base}.jpg", cfg["max_photo_px"])
                _save(img, out / f"t_{base}.jpg", cfg["thumb_px"], q=75)
                names[src] = (base, w, h)
            base, w, h = names[src]
            ph.update(src=f"img/{base}.jpg", thumb=f"img/t_{base}.jpg", w=w, h=h)
            first = first or src
    cover_src = cover_file if cover_file and cover_file in names else first
    cover = None
    if cover_src:
        base = names[cover_src][0]
        cover = f"img/{base}.jpg"
        img = _open(Path(photos_dir) / cover_src, 2400)
        og = ImageOps.fit(img, (1200, 630), Image.LANCZOS)
        og.save(out / "og.jpg", "JPEG", quality=80, optimize=True)
    return cover, {k: v[0] for k, v in names.items()}
