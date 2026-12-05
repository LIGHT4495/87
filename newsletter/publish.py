#!/usr/bin/env python3
"""승인된 호를 발행용 폴더(site/)에 넣고 지난 호 서가·검색 인덱스를 갱신합니다.

    python publish.py 샘플호            # 승인 여부를 묻고 진행
    python publish.py 샘플호 --yes      # 확인 질문 생략

- 주소에 무작위 문자열을 붙여(예: /2026-12-3fa9c1b2e4/) 문자로 받은 분만 접근하도록 합니다.
- 모든 페이지에 noindex, robots.txt 는 전체 차단입니다(검색엔진 노출 방지).
- site/ 폴더를 GitHub Pages·Cloudflare Pages 등에 올리면 발행이 끝납니다.
"""
import argparse
import json
import re
import secrets
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def token(slugs, key):
    if key not in slugs:
        slugs[key] = secrets.token_hex(5)
    return slugs[key]


SHELF_HTML = """<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>{org} 소식지 서가</title>
<style>
body{{margin:0;background:#f5f4ef;color:#1b2430;font:18px/1.7 system-ui,'Noto Sans KR','Malgun Gothic',sans-serif;word-break:keep-all}}
main{{max-width:720px;margin:0 auto;padding:20px 16px 60px}}h1{{color:#1d3b63;font-size:1.5em}}
input{{width:100%;min-height:52px;font:inherit;padding:0 14px;border:2px solid #1d3b63;border-radius:12px}}
ul{{list-style:none;margin:18px 0;padding:0;display:grid;gap:12px}}
a.card{{display:flex;gap:12px;background:#fff;border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;border:1px solid #dcdad0}}
a.card img{{width:120px;height:100px;object-fit:cover;flex:none}}a.card div{{padding:10px 12px 10px 0}}
.t{{font-weight:700;color:#1d3b63}}.d{{color:#5a6872;font-size:.8em}}.hit{{font-size:.8em;color:#5a6872}}
</style></head><body><main>
<h1>{org} 소식지 서가</h1>
<input id="q" type="search" placeholder="찾을 말을 입력하세요 (예: 간식, 새해)" aria-label="소식지 검색">
<ul id="list"></ul><p id="none" hidden>찾는 소식이 없습니다.</p></main>
<script>
fetch('../archive.json').then(r=>r.json()).then(items=>{{
  const ul=document.getElementById('list'),none=document.getElementById('none'),q=document.getElementById('q');
  function esc(s){{return s.replace(/[&<>"]/g,c=>({{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}}[c]))}}
  function draw(){{
    const k=q.value.trim().toLowerCase();ul.innerHTML='';let n=0;
    for(const it of items){{
      const hay=(it.title+' '+it.subtitle+' '+it.text).toLowerCase();
      if(k&&!hay.includes(k))continue;n++;
      let hit='';if(k){{const i=it.text.toLowerCase().indexOf(k);if(i>=0)hit='…'+it.text.slice(Math.max(0,i-12),i+30)+'…'}}
      ul.insertAdjacentHTML('beforeend',`<li><a class="card" href="../${{it.path}}/">${{it.cover?`<img src="../${{it.path}}/${{it.cover}}" alt="">`:''}}<div><div class="t">${{esc(it.title)}}</div><div class="d">${{esc(it.date||it.issue)}}</div><div class="hit">${{esc(hit)}}</div></div></a></li>`);
    }}
    none.hidden=n>0;
  }}
  q.addEventListener('input',draw);draw();
}});
</script></body></html>
"""


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("issue")
    ap.add_argument("--dist", default=str(ROOT / "dist"))
    ap.add_argument("--site", default=str(ROOT / "site"))
    ap.add_argument("--yes", action="store_true")
    args = ap.parse_args()

    cfg = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
    dist = Path(args.dist) / args.issue
    web = dist / "web"
    if not (web / "index.html").exists():
        sys.exit(f"먼저 python build.py {args.issue} 로 만들어 주세요.")
    issue = json.loads((dist / "issue.json").read_text(encoding="utf-8"))

    if not args.yes and input("국장님·원장님 승인을 받으셨나요? 발행합니다 (y/N): ").strip().lower() != "y":
        sys.exit("발행을 취소했습니다.")

    site = Path(args.site)
    site.mkdir(parents=True, exist_ok=True)
    sp = ROOT / "slugs.json"  # site/ 밖에 둡니다(배포되지 않도록). 주소가 바뀌지 않게 저장소에 남기세요.
    slugs = json.loads(sp.read_text(encoding="utf-8")) if sp.exists() else {}
    path = f"{args.issue}-{token(slugs, args.issue)}"
    shelf = f"shelf-{token(slugs, '_shelf')}"
    sp.write_text(json.dumps(slugs, ensure_ascii=False, indent=2), encoding="utf-8")

    target = site / path
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(web, target, ignore=shutil.ignore_patterns("t_x_*"))

    base = cfg.get("site_base_url", "").rstrip("/")
    if base:  # 링크 미리보기(OG) 이미지는 절대주소여야 문자 앱에서 보입니다.
        for f in ("index.html", "book.html"):
            p = target / f
            p.write_text(re.sub(r'(property="og:image" content=")img/og\.jpg', rf"\g<1>{base}/{path}/img/og.jpg", p.read_text(encoding="utf-8")), encoding="utf-8")

    # 서가 인덱스
    ap_ = site / "archive.json"
    arch = [a for a in (json.loads(ap_.read_text(encoding="utf-8")) if ap_.exists() else []) if a["issue"] != issue["issue"]]
    text = " ".join(" ".join([c["title"]] + c["paragraphs"]) for c in issue["chapters"])
    arch.append({"issue": issue["issue"], "title": issue["title"], "subtitle": issue["subtitle"], "date": issue["date"],
                 "path": path, "cover": issue["cover"], "text": text})
    arch.sort(key=lambda a: a["issue"], reverse=True)
    ap_.write_text(json.dumps(arch, ensure_ascii=False), encoding="utf-8")
    (site / shelf).mkdir(exist_ok=True)
    (site / shelf / "index.html").write_text(SHELF_HTML.format(org=cfg["org"]), encoding="utf-8")

    (site / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
    (site / ".nojekyll").write_text("", encoding="utf-8")
    (site / "index.html").write_text(
        f'<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>{cfg["org"]}</title>'
        f'<p style="font:18px system-ui;padding:24px">{cfg["org"]} 소식지는 문자로 안내해 드린 주소에서 볼 수 있습니다.</p>', encoding="utf-8")

    url = f"{base}/{path}/" if base else f"https://(배포주소)/{path}/"
    shelf_url = f"{base}/{shelf}/" if base else f"https://(배포주소)/{shelf}/"
    msg = (f"[{cfg['org']}] {issue['title']} 소식을 전해드립니다.\n"
           f"{issue['subtitle'] or '이달의 따뜻한 소식을 전해드립니다.'}\n"
           f"▶ 소식지 보기: {url}\n(글씨 크기 조절·소리로 듣기·책 넘기기를 지원합니다)\n"
           f"지난 호 모아보기: {shelf_url}\n늘 함께해주셔서 감사합니다.")
    (dist / "문자문구.txt").write_text(msg, encoding="utf-8")

    print(f"발행 폴더 갱신: {target}")
    print(f"서가: {site / shelf}")
    print(f"문자 문구 초안: {dist / '문자문구.txt'}\n")
    print(msg)
    if not base:
        print("\n※ config.json 의 site_base_url 에 배포 주소를 넣고 다시 build → publish 하면 문자 링크 미리보기 이미지가 나옵니다.")


if __name__ == "__main__":
    main()
