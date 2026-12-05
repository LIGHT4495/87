"""하나의 원천 데이터(issue.json)로 읽기 화면과 책 화면을 함께 만듭니다."""
import html
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TPL = ROOT / "templates"


def _json_for_html(obj):
    s = json.dumps(obj, ensure_ascii=False)
    return s.replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


def _fill(text, values):
    for k, v in values.items():
        text = text.replace("{{" + k + "}}", v)
    return text


def write_site(web_dir, issue, cfg):
    web = Path(web_dir)
    (web / "assets").mkdir(parents=True, exist_ok=True)
    for f in ("style.css", "common.js", "reader.js", "book.js"):
        shutil.copy(TPL / f, web / "assets" / f)
    shutil.copy(ROOT / "vendor" / "page-flip.browser.js", web / "assets" / "page-flip.browser.js")

    base = cfg.get("site_base_url", "").rstrip("/")
    og_base = (base + "/" if base else "")
    desc = issue.get("subtitle") or f"{cfg['org']} 소식지"
    values = {
        "TITLE": html.escape(issue["title"]),
        "ORG": html.escape(cfg["org"]),
        "DESC": html.escape(desc, quote=True),
        "OG_BASE": og_base,
        "DATA_JSON": _json_for_html(issue),
    }
    for src, dst in (("reader.html", "index.html"), ("book.html", "book.html")):
        (web / dst).write_text(_fill((TPL / src).read_text(encoding="utf-8"), values), encoding="utf-8")
