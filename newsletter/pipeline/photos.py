"""사진 선별(1차 기계 필터) 및 웹용 이미지 생성.

외부 의존성은 Pillow, numpy 뿐입니다.
- 흐림: 라플라시안 분산(OpenCV 방식과 동일한 지표)
- 중복: dHash 해밍 거리
2차 AI 선별은 `ai_pick` 확장 지점에 연결하면 됩니다(README 참고).
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def _open(path):
    img = Image.open(path)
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


def analyze(photos_dir, cfg):
    """폴더의 모든 사진을 검사해 상태(ok/blurry/duplicate)를 붙입니다."""
    items = []
    for p in sorted(Path(photos_dir).iterdir()):
        if p.suffix.lower() not in EXTS:
            continue
        img = _open(p)
        items.append({
            "file": p.name, "path": str(p), "w": img.width, "h": img.height,
            "score": round(sharpness(img), 1), "hash": dhash(img),
            "status": "ok", "note": "",
        })
    for it in items:
        if it["score"] < cfg["blur_min_score"]:
            it["status"], it["note"] = "blurry", f"초점 흐림 의심(선명도 {it['score']} < {cfg['blur_min_score']})"
    # 중복: 선명한 쪽을 남긴다
    live = [it for it in items if it["status"] == "ok"]
    live.sort(key=lambda x: -x["score"])
    kept = []
    for it in live:
        twin = next((k for k in kept if hamming(k["hash"], it["hash"]) <= cfg["dup_max_distance"]), None)
        if twin:
            it["status"], it["note"] = "duplicate", f"{twin['file']} 와(과) 비슷한 사진"
        else:
            kept.append(it)
    return items


def select(chapters, analyzed, cfg):
    """원고가 지정한 사진은 항상 사용하고, 사진이 없는 챕터는 후보에서 채웁니다.

    반환: (경고 목록). chapters[*]['photos'] 의 'file' 은 실제 존재하는 파일명으로 정리됩니다.
    """
    by_name = {a["file"]: a for a in analyzed}
    warnings, used = [], set()
    for ch in chapters:
        keep = []
        for ph in ch["photos"]:
            a = by_name.get(ph["file"])
            if a is None:
                warnings.append(f"[{ch['title']}] 원고에 적힌 사진 '{ph['file']}' 이(가) 사진 폴더에 없습니다.")
                continue
            if a["status"] != "ok":
                warnings.append(f"[{ch['title']}] 지정하신 '{a['file']}': {a['note']} (그대로 사용합니다)")
            used.add(a["file"])
            keep.append(ph)
        ch["photos"] = keep

    pool = [a for a in analyzed if a["status"] == "ok" and a["file"] not in used]
    auto = []
    # 1) 사진이 없는 챕터에 한 장씩
    for ch in chapters:
        if not ch["photos"] and pool:
            a = pool.pop(0)
            ch["photos"].append({"caption": "", "file": a["file"], "auto": True})
            used.add(a["file"]); auto.append(a["file"])
    # 2) 목표 장수까지 라운드로빈으로 추가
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
                names[src] = f"p{n:02d}"
                img = _open(Path(photos_dir) / src)
                w, h = _save(img, out / f"{names[src]}.jpg", cfg["max_photo_px"])
                _save(img, out / f"t_{names[src]}.jpg", cfg["thumb_px"], q=75)
                names[src] = (names[src], w, h)
            base, w, h = names[src]
            ph.update(src=f"img/{base}.jpg", thumb=f"img/t_{base}.jpg", w=w, h=h)
            first = first or src
    cover_src = cover_file if cover_file and cover_file in names else first
    cover = None
    if cover_src:
        base = names[cover_src][0]
        cover = f"img/{base}.jpg"
        img = _open(Path(photos_dir) / cover_src)
        og = ImageOps.fit(img, (1200, 630), Image.LANCZOS)
        og.save(out / "og.jpg", "JPEG", quality=80, optimize=True)
    return cover, {k: v[0] for k, v in names.items()}
