"""원고.md 파서.

형식:
    ---
    호: 2026-12
    제목: 등대의집 소식 12월호
    부제: ...
    발행일: 2026-12-05
    표지: 사진파일명.jpg      (선택)
    ---

    # 챕터 제목
    ![사진 설명](사진파일명.jpg)      (선택, 여러 장 가능)
    본문 문단 (빈 줄로 문단 구분)
    @마음더하기      ← 이 챕터를 '필요 물품' 페이지로 (마음더하기.json 사용)
    @후원자명단      ← 이 챕터를 후원자 명단 페이지로 (후원자.csv 사용)
"""
import re

PHOTO_RE = re.compile(r"^!\[(.*?)\]\((.+?)\)$")
KINDS = {"마음더하기": "wishlist", "후원자명단": "donors"}


def parse(text):
    meta, body = {}, text
    m = re.match(r"^﻿?---\s*\n(.*?)\n---\s*\n", text, re.S)
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip()
        body = text[m.end():]

    chapters, cur, buf, warnings = [], None, [], []

    def flush():
        if buf and cur is not None:
            cur["paragraphs"].append(" ".join(buf))
        buf.clear()

    for raw in body.splitlines():
        line = raw.strip()
        if line.startswith("# "):
            flush()
            cur = {"title": line[2:].strip(), "photos": [], "paragraphs": []}
            chapters.append(cur)
        elif cur is None:
            if line:
                warnings.append(f"첫 챕터 제목('# ') 앞의 글은 무시됩니다: {line[:20]}")
        elif not line:
            flush()
        elif line.startswith("@") and line[1:].replace(" ", "") in KINDS:
            flush()
            cur["kind"] = KINDS[line[1:].replace(" ", "")]
        else:
            pm = PHOTO_RE.match(line)
            if pm:
                flush()
                cur["photos"].append({"caption": pm.group(1).strip(), "file": pm.group(2).strip()})
            else:
                buf.append(line)
    flush()
    return meta, chapters, warnings
