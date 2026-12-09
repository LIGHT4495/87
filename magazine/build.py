#!/usr/bin/env python3
"""사진 폴더 -> 웹 매거진 자동 생성기.

사용법:
    python3 build.py                      # issues/ -> site/
    python3 build.py --src issues --out site

폴더 구조:
    magazine.json                 (선택) {"title": "...", "tagline": "...", "footer": "..."}
    issues/
      2026-12/                    호 폴더 (폴더명 = 호 이름, 최신순 정렬)
        issue.txt                 (선택) 1줄: 제목 / 2줄: 부제 / 3줄~: 머리말
        cover.jpg                 (선택) 표지 사진. 없으면 첫 사진을 사용
        01-행사.jpg               본문 사진 (파일명 순서, 없으면 촬영일 순서)
        01-행사.txt               (선택) 1줄: 사진 제목 / 2줄~: 설명 글

의존성: Pillow (pip install pillow). 아이폰 HEIC는 pillow-heif가 있으면 함께 처리.
"""
from __future__ import annotations

import argparse
import html
import json
import re
import shutil
import sys
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

from PIL import ExifTags, Image, ImageOps

try:  # 선택 사항: 아이폰 HEIC 지원
    import pillow_heif  # type: ignore

    pillow_heif.register_heif_opener()
except ImportError:
    pass

IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}
LARGE = 1800  # 본문용 긴 변 최대 픽셀
THUMB = 700  # 목록/갤러리용 긴 변 최대 픽셀
QUALITY = 82


# ---------------------------------------------------------------- 데이터 모델
@dataclass
class Photo:
    src: Path
    name: str  # 출력 파일 기본 이름 (확장자 없음)
    title: str = ""
    body: str = ""
    taken: datetime | None = None
    size: tuple[int, int] = (0, 0)  # 대형 이미지의 (w, h)

    @property
    def has_text(self) -> bool:
        return bool(self.title or self.body)


@dataclass
class Issue:
    slug: str
    title: str = ""
    subtitle: str = ""
    intro: str = ""
    cover: Photo | None = None
    cover_pos: str = "center bottom"  # cover.txt 첫 줄에 "72% 30%"처럼 적으면 표지에서 그 지점이 중심이 됨
    photos: list[Photo] = field(default_factory=list)


# ---------------------------------------------------------------- 유틸
def esc(s: str) -> str:
    return html.escape(s, quote=True)


def paragraphs(text: str) -> str:
    """빈 줄로 나눈 글을 <p>로, 줄바꿈은 <br>로."""
    out = []
    for block in re.split(r"\n\s*\n", text.strip()):
        if block.strip():
            out.append("<p>" + "<br>".join(esc(l.strip()) for l in block.strip().splitlines()) + "</p>")
    return "\n".join(out)


def safe_name(s: str) -> str:
    """URL에 안전한 파일 이름 (한글은 유지, 공백/특수문자 제거)."""
    s = re.sub(r"[^\w\-]+", "-", s, flags=re.UNICODE).strip("-")
    return s or "photo"


def read_text(path: Path) -> str:
    for enc in ("utf-8-sig", "cp949"):
        try:
            return path.read_text(encoding=enc).strip()
        except UnicodeDecodeError:
            continue
    return path.read_text(encoding="utf-8", errors="replace").strip()


def exif_datetime(img: Image.Image) -> datetime | None:
    try:
        exif = img.getexif()
        ifd = exif.get_ifd(ExifTags.IFD.Exif)
        raw = ifd.get(36867) or exif.get(306)  # DateTimeOriginal / DateTime
        if raw:
            return datetime.strptime(str(raw), "%Y:%m:%d %H:%M:%S")
    except Exception:
        pass
    return None


def split_title_body(text: str) -> tuple[str, str]:
    lines = text.splitlines()
    if not lines:
        return "", ""
    return lines[0].strip(), "\n".join(lines[1:]).strip()


# ---------------------------------------------------------------- 이미지 처리
def save_resized(img: Image.Image, dest: Path, limit: int) -> tuple[int, int]:
    im = img.copy()
    im.thumbnail((limit, limit), Image.LANCZOS)
    if im.mode not in ("RGB", "L"):
        im = im.convert("RGB")
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "JPEG", quality=QUALITY, optimize=True, progressive=True)
    return im.size


def process_photo(p: Photo, out_dir: Path) -> None:
    with Image.open(p.src) as raw:
        p.taken = exif_datetime(raw)
        img = ImageOps.exif_transpose(raw)  # 회전 정보 반영, 메타데이터(GPS 등)는 저장하지 않음
        p.size = save_resized(img, out_dir / f"{p.name}.jpg", LARGE)
        save_resized(img, out_dir / f"{p.name}_s.jpg", THUMB)


# ---------------------------------------------------------------- 호(issue) 읽기
def load_issue(folder: Path) -> Issue:
    issue = Issue(slug=folder.name)
    meta = folder / "issue.txt"
    if meta.exists():
        text = read_text(meta)
        lines = text.splitlines()
        issue.title = lines[0].strip() if lines else ""
        issue.subtitle = lines[1].strip() if len(lines) > 1 else ""
        issue.intro = "\n".join(lines[2:]).strip()
    if not issue.title:
        issue.title = folder.name

    files = sorted(
        (f for f in folder.iterdir() if f.is_file() and f.suffix.lower() in IMAGE_EXT),
        key=lambda f: f.name.casefold(),
    )
    used: set[str] = set()
    for f in files:
        base = safe_name(f.stem)
        name, n = base, 2
        while name in used:
            name, n = f"{base}-{n}", n + 1
        used.add(name)
        photo = Photo(src=f, name=name)
        txt = f.with_suffix(".txt")
        if txt.exists():
            photo.title, photo.body = split_title_body(read_text(txt))
        if f.stem.casefold() in ("cover", "표지"):
            issue.cover = photo
            if re.fullmatch(r"\d{1,3}%\s+\d{1,3}%", photo.title):
                issue.cover_pos = photo.title
        else:
            issue.photos.append(photo)
    return issue


def order_photos(photos: list[Photo]) -> list[Photo]:
    """파일명 순서를 기본으로 하되, 파일명이 숫자로 시작하지 않으면 촬영일 순."""
    if photos and not all(re.match(r"\d", p.src.name) for p in photos):
        photos.sort(key=lambda p: (p.taken or datetime.max, p.src.name.casefold()))
    return photos


# ---------------------------------------------------------------- HTML
CSS = """
:root{--paper:#f8f1df;--paper2:#efe3c6;--card:#fffaf0;--ink:#3b3226;--green:#2f5d2a;--leaf:#6a9a45;--brown:#8a5a2b;--accent:#c0501f;--line:#cfa972;--mute:#7a6a55}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;color:var(--ink);line-height:1.85;counter-reset:pg;
 background:radial-gradient(ellipse at top,#fcf7e8,var(--paper) 60%,#f1e6c8);
 font-family:"Gowun Batang","Noto Serif KR","Nanum Myeongjo","Apple SD Gothic Neo","Malgun Gothic",serif;word-break:keep-all}
a{color:inherit}img{display:block;max-width:100%;height:auto}
.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
.masthead{background:var(--paper2);border-bottom:1px solid var(--line);padding:12px 0;text-align:center}
.masthead a{text-decoration:none;font-weight:700;letter-spacing:.12em;color:var(--green)}
.divider{display:flex;align-items:center;gap:12px;max-width:440px;margin:16px auto;color:var(--accent);font-size:.7rem}
.divider::before,.divider::after{content:"";flex:1;height:1px;background:var(--line)}
.cover{position:relative;min-height:92vh;text-align:center;color:var(--green);background:var(--paper2) center/cover no-repeat}
.cover::before{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(250,244,226,.94),rgba(250,244,226,.6) 30%,rgba(250,244,226,0) 58%)}
.cover::after{content:"";position:absolute;inset:14px;border:1px solid var(--accent);opacity:.65;pointer-events:none}
.cover .wrap{position:relative;z-index:1;padding-top:72px}
.cover h1{font-size:clamp(2.2rem,7vw,4.2rem);line-height:1.2;margin:0}
.cover .sub{font-size:clamp(1rem,2.4vw,1.3rem);margin:0;color:var(--accent)}
.cover .kicker{margin:6px 0 0;color:var(--brown);letter-spacing:.2em;font-size:.9rem}
.intro{width:calc(100% - 40px);max-width:720px;margin:64px auto;padding:36px 40px;text-align:center;font-size:1.1rem;
 background:rgba(255,252,242,.75);border:1px solid var(--line);outline:1px solid var(--line);outline-offset:6px}
.intro::before{content:"“";display:block;font-size:3rem;line-height:.6;color:var(--accent)}
.intro p{margin:0 0 .9em}
.spread{margin:72px auto}
.photo{margin:0}
.photo img{width:100%;background:var(--card);border:8px solid var(--card);outline:1px solid var(--line);box-shadow:0 8px 24px rgba(90,60,20,.18)}
.full{max-width:980px}
.full figcaption{max-width:720px;margin:26px auto 0;text-align:center}
.split{display:grid;grid-template-columns:1.25fr 1fr;gap:40px;align-items:center}
.split.rev{grid-template-columns:1fr 1.25fr}.split.rev .photo{order:2}
h2{font-size:1.65rem;line-height:1.35;margin:0 0 .6em;color:var(--green)}
.feature h2::before{counter-increment:pg;content:counter(pg,decimal-leading-zero);display:block;color:var(--accent);font-size:.95rem;letter-spacing:.25em;margin-bottom:4px}
.feature h2::after{content:"";display:block;width:56px;height:2px;background:var(--line);margin:12px 0 0}
.full h2::after{margin:12px auto 0}
.text p{margin:0 0 1em}
.gallery-title{text-align:center;color:var(--accent);letter-spacing:.3em;font-size:.85rem;margin-bottom:14px}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.gallery a{display:block;overflow:hidden;aspect-ratio:4/3;background:var(--card);border:6px solid var(--card);outline:1px solid var(--line);box-shadow:0 4px 12px rgba(90,60,20,.15)}
.gallery img{width:100%;height:100%;object-fit:cover;transition:transform .3s}
.gallery a:hover img{transform:scale(1.05)}
.issues{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:26px;margin:40px 0 64px}
.card{text-decoration:none;background:var(--card);padding:10px;border:1px solid var(--line);box-shadow:0 6px 18px rgba(90,60,20,.15);transition:transform .2s}
.card:hover{transform:translateY(-4px)}
.card img{width:100%;aspect-ratio:4/3;object-fit:cover}
.card .meta{padding:12px 8px 6px;text-align:center}.card .slug{color:var(--accent);font-size:.85rem;letter-spacing:.15em}
.card h3{margin:4px 0 0;font-size:1.2rem;color:var(--green)}
.hero{padding:56px 0 8px;text-align:center}.hero h1{margin:0;font-size:clamp(2rem,5vw,3.2rem);color:var(--green)}
.hero p{margin:6px 0 0;color:var(--accent)}
.pager{display:flex;justify-content:space-between;gap:12px;margin:56px auto;font-size:.95rem;color:var(--brown)}
footer{background:var(--paper2);border-top:1px solid var(--line);color:var(--green);padding:26px 0;text-align:center;font-size:.9rem}
#lb{position:fixed;inset:0;background:rgba(30,22,10,.92);display:none;align-items:center;justify-content:center;z-index:9;cursor:zoom-out}
#lb.on{display:flex}#lb img{max-width:96vw;max-height:94vh}
@media(max-width:760px){.split,.split.rev{grid-template-columns:1fr}.split.rev .photo{order:0}.cover{min-height:78vh}.intro{padding:28px 22px}}
@media print{.masthead,.pager,footer,#lb{display:none}.cover{min-height:auto;height:60vh}.spread{break-inside:avoid}}
"""

LIGHTBOX_JS = """
<div id="lb"><img alt=""></div>
<script>
(function(){var lb=document.getElementById('lb'),im=lb.querySelector('img');
document.addEventListener('click',function(e){var a=e.target.closest('[data-zoom]');
if(a){e.preventDefault();im.src=a.getAttribute('data-zoom');lb.classList.add('on');}
else if(lb.classList.contains('on')){lb.classList.remove('on');}});
document.addEventListener('keydown',function(e){if(e.key==='Escape')lb.classList.remove('on');});})();
</script>
"""


def page(title: str, body: str, css_href: str, cfg: dict, depth: int, js: bool = False) -> str:
    home = "../" * depth or "./"
    return f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap">
<link rel="stylesheet" href="{css_href}">
</head>
<body>
<header class="masthead"><div class="wrap"><a href="{home}">{esc(cfg['title'])}</a></div></header>
{body}
<footer><div class="wrap">{esc(cfg['footer'])}</div></footer>
{LIGHTBOX_JS if js else ''}
</body>
</html>
"""


def render_spreads(photos: list[Photo]) -> str:
    """글이 있는 사진은 큰 레이아웃, 글이 없는 연속 사진은 갤러리로 묶는다."""
    parts: list[str] = []
    gallery: list[Photo] = []
    feature_no = 0

    def flush() -> None:
        if not gallery:
            return
        items = "".join(
            f'<a href="{p.name}.jpg" data-zoom="{p.name}.jpg">'
            f'<img src="{p.name}_s.jpg" alt="{esc(p.title or p.name)}" loading="lazy"></a>'
            for p in gallery
        )
        parts.append(
            f'<section class="spread wrap"><div class="gallery-title">GALLERY</div>'
            f'<div class="gallery">{items}</div></section>'
        )
        gallery.clear()

    for p in photos:
        if not p.has_text:
            gallery.append(p)
            continue
        flush()
        w, h = p.size
        img = (
            f'<figure class="photo"><a href="{p.name}.jpg" data-zoom="{p.name}.jpg">'
            f'<img src="{p.name}.jpg" width="{w}" height="{h}" alt="{esc(p.title or p.name)}" loading="lazy"></a></figure>'
        )
        text = (f"<h2>{esc(p.title)}</h2>" if p.title else "") + paragraphs(p.body)
        kind = feature_no % 3  # 0: 와이드, 1: 좌사진, 2: 우사진
        if kind == 0 and w >= h:
            parts.append(
                f'<section class="spread wrap full feature">{img}<figcaption class="text">{text}</figcaption></section>'
            )
        else:
            rev = " rev" if kind == 2 else ""
            parts.append(
                f'<section class="spread wrap feature"><div class="split{rev}">{img}<div class="text">{text}</div></div></section>'
            )
        feature_no += 1
    flush()
    return "\n".join(parts)


def render_issue(issue: Issue, prev: Issue | None, nxt: Issue | None, cfg: dict) -> str:
    cover_photo = issue.cover or (issue.photos[0] if issue.photos else None)
    style = (
        f' style="background-image:url(\'{cover_photo.name}.jpg\');background-position:{esc(issue.cover_pos)}"'
        if cover_photo
        else ""
    )
    cover = (
        f'<section class="cover"{style}><div class="wrap">'
        f'<h1>{esc(issue.title)}</h1><div class="divider"><span>◆</span></div>'
        + (f'<p class="sub">{esc(issue.subtitle)}</p>' if issue.subtitle else "")
        + f'<p class="kicker">{esc(issue.slug)}</p></div></section>'
    )
    intro = f'<div class="intro">{paragraphs(issue.intro)}</div>' if issue.intro else ""
    # 표지 사진을 따로 지정하지 않았다면 첫 사진은 표지로만 쓰고 본문에서는 중복을 피하되, 글이 있으면 본문에도 둔다.
    body_photos = issue.photos
    if issue.cover is None and body_photos and not body_photos[0].has_text:
        body_photos = body_photos[1:]
    pager = '<nav class="pager wrap">' + (
        f'<a href="../{prev.slug}/">← {esc(prev.title)}</a>' if prev else "<span></span>"
    ) + (f'<a href="../{nxt.slug}/">{esc(nxt.title)} →</a>' if nxt else "<span></span>") + "</nav>"
    body = cover + intro + render_spreads(body_photos) + pager
    return page(f"{issue.title} - {cfg['title']}", body, "../style.css", cfg, depth=1, js=True)


def render_index(issues: list[Issue], cfg: dict) -> str:
    cards = []
    for i in issues:
        pic = i.cover or (i.photos[0] if i.photos else None)
        img = f'<img src="{i.slug}/{pic.name}_s.jpg" alt="" loading="lazy">' if pic else ""
        cards.append(
            f'<a class="card" href="{i.slug}/">{img}<div class="meta">'
            f'<div class="slug">{esc(i.slug)}</div><h3>{esc(i.title)}</h3></div></a>'
        )
    body = (
        f'<div class="wrap"><div class="hero"><h1>{esc(cfg["title"])}</h1>'
        + (f'<p>{esc(cfg["tagline"])}</p>' if cfg["tagline"] else "")
        + f'</div><div class="issues">{"".join(cards) or "<p>아직 발행된 호가 없습니다.</p>"}</div></div>'
    )
    return page(cfg["title"], body, "style.css", cfg, depth=0)


# ---------------------------------------------------------------- 메인
def load_config(path: Path) -> dict:
    cfg = {"title": "우리 매거진", "tagline": "", "footer": ""}
    if path.exists():
        cfg.update(json.loads(read_text(path)))
    if not cfg["footer"]:
        cfg["footer"] = f"© {datetime.now().year} {cfg['title']}"
    return cfg


def build(src: Path, out: Path, config: Path) -> int:
    if not src.is_dir():
        print(f"오류: 사진 폴더가 없습니다: {src}", file=sys.stderr)
        return 1
    cfg = load_config(config)
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    (out / "style.css").write_text(CSS.strip() + "\n", encoding="utf-8")
    (out / ".nojekyll").write_text("", encoding="utf-8")

    folders = sorted((d for d in src.iterdir() if d.is_dir() and not d.name.startswith(".")), reverse=True)
    issues = [load_issue(d) for d in folders]
    for issue in issues:
        folder_out = out / issue.slug
        for p in ([issue.cover] if issue.cover else []) + issue.photos:
            try:
                process_photo(p, folder_out)
            except Exception as e:  # 깨진 사진 하나가 전체 빌드를 막지 않도록
                print(f"경고: {p.src} 처리 실패 ({e})", file=sys.stderr)
                if p in issue.photos:
                    issue.photos.remove(p)
                else:
                    issue.cover = None
        order_photos(issue.photos)

    for idx, issue in enumerate(issues):
        nxt = issues[idx - 1] if idx > 0 else None  # 더 최신 호
        prev = issues[idx + 1] if idx + 1 < len(issues) else None  # 이전 호
        d = out / issue.slug
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(render_issue(issue, prev, nxt, cfg), encoding="utf-8")
        print(f"  {issue.slug}: 사진 {len(issue.photos)}장")

    (out / "index.html").write_text(render_index(issues, cfg), encoding="utf-8")
    print(f"완료: {len(issues)}개 호 -> {out}/")
    return 0


def main() -> int:
    here = Path(__file__).resolve().parent
    ap = argparse.ArgumentParser(description="사진 폴더로 웹 매거진을 만듭니다.")
    ap.add_argument("--src", type=Path, default=here / "issues", help="호 폴더들이 있는 곳 (기본: issues)")
    ap.add_argument("--out", type=Path, default=here / "site", help="결과물 폴더 (기본: site)")
    ap.add_argument("--config", type=Path, default=here / "magazine.json", help="사이트 설정 파일")
    a = ap.parse_args()
    return build(a.src, a.out, a.config)


if __name__ == "__main__":
    sys.exit(main())
