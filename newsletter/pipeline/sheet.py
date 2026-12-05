"""행사별 사진표(선별 결과를 한눈에 보고, 클릭으로 바꾸는 HTML)."""
import html
import json

from . import photos as P

CSS = """body{font:15px/1.6 system-ui,'Noto Sans KR','Malgun Gothic',sans-serif;margin:0;background:#f5f4ef;color:#1b2430}
header{position:sticky;top:0;background:#1d3b63;color:#fff;padding:10px 16px;z-index:5}
header h1{font-size:18px;margin:0 0 4px}header a{color:#f2b705;margin-right:12px;font-size:13px;text-decoration:none}
main{max-width:1200px;margin:0 auto;padding:12px 16px 120px}
h2{color:#1d3b63;border-bottom:3px solid #f2b705;margin:30px 0 8px}
.ev{background:#fff;border:1px solid #dcdad0;border-radius:12px;padding:10px 12px;margin:10px 0}
.ev h3{margin:0 0 6px;font-size:15px}.ev h3 small{color:#5a6872;font-weight:400}
.grid{display:flex;flex-wrap:wrap;gap:6px}
.ph{position:relative;width:150px;cursor:pointer;border:3px solid transparent;border-radius:8px;overflow:hidden;background:#eee}
.ph img{display:block;width:100%;height:112px;object-fit:cover}
.ph .nm{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.55);color:#fff;font-size:10px;padding:1px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ph .bd{position:absolute;left:4px;top:4px;background:#b42318;color:#fff;font-size:11px;padding:0 6px;border-radius:8px}
.ph.sel{border-color:#1d6b4a}.ph.sel::after{content:'✓';position:absolute;right:4px;top:2px;background:#1d6b4a;color:#fff;border-radius:50%;width:22px;height:22px;text-align:center;font-weight:700}
.ph.out{opacity:.45}.ph.changed{border-style:dashed;border-color:#f2b705}
.note{background:#fff4e0;border:1px solid #f0c777;border-radius:10px;padding:8px 12px;margin:10px 0}
#ov{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:3px solid #1d3b63;padding:8px 16px;z-index:9}
#ov textarea{width:100%;height:64px;font:12px monospace}#ov button{font:inherit;padding:4px 14px}"""

JS = """const init=new Map();document.querySelectorAll('.ph').forEach(e=>init.set(e.dataset.f,e.classList.contains('sel')));
function upd(){const lines=[];document.querySelectorAll('.ph').forEach(e=>{const now=e.classList.contains('sel'),was=init.get(e.dataset.f);
e.classList.toggle('changed',now!==was);if(now!==was)lines.push((now?'+ ':'- ')+e.dataset.f)});
document.getElementById('txt').value=lines.join('\\n');document.getElementById('cnt').textContent=lines.length;
document.querySelectorAll('.cnt').forEach(c=>{c.textContent=c.closest('.sec').querySelectorAll('.ph.sel').length})}
document.querySelectorAll('.ph').forEach(e=>e.addEventListener('click',()=>{e.classList.toggle('sel');upd()}));
document.getElementById('copy').onclick=()=>{const t=document.getElementById('txt');t.select();document.execCommand('copy')};upd();"""


def build(issue_title, selection, items, summary):
    by_file = {i["file"]: i for i in items}
    chosen = {p["file"] for s in selection["sections"] for p in s["photos"]}
    byev = {}
    for it in items:
        byev.setdefault(it["event"], []).append(it)

    def card(it):
        sel = it["file"] in chosen
        bd = "" if it["status"] == "ok" else f"<span class='bd'>{html.escape(P.STATUS_TEXT[it['status']])}</span>"
        cls = "ph sel" if sel else ("ph out" if it["status"] != "ok" else "ph")
        tip = html.escape(f"{it['file']}\n선명도 {it['score']} · 밝기 {it['brightness']} · {it['w']}×{it['h']} {it['note']}", quote=True)
        return (f"<div class='{cls}' data-f='{html.escape(it['file'], quote=True)}' title='{tip}'>"
                f"<img loading='lazy' src='thumbs/{it['thumb']}'>{bd}<span class='nm'>{html.escape(it['file'].split('/')[-1])}</span></div>")

    nav, body = [], []
    for s in selection["sections"]:
        sid = f"s{len(nav)}"
        nav.append(f"<a href='#{sid}'>{html.escape(s['title'])}</a>")
        evs = [x for x in summary if x["section"] == s["title"]]
        body.append(f"<section class='sec' id='{sid}'><h2>{html.escape(s['title'])} "
                    f"<small>— 선택 <span class='cnt'></span>장 / 목표 {s['target']}장</small></h2>")
        if not evs:
            body.append("<p class='note'>이 섹션에 배정된 행사 폴더가 없습니다. 섹션.json 의 events 키워드를 확인하세요.</p>")
        for x in evs:
            its = sorted(byev[x["event"]], key=lambda i: i["file"])
            body.append(f"<div class='ev'><h3>{html.escape(x['event'])} <small>· 전체 {x['total']}장 · 사용 가능 {x['ok']}장 · 선택 {x['picked']}장</small></h3>"
                        f"<div class='grid'>{''.join(card(i) for i in its)}</div></div>")
        body.append("</section>")
    extra = []
    for key, label in (("unassigned", "어느 섹션에도 배정되지 않은 행사 폴더 (섹션.json 에 키워드를 추가하세요)"),
                       ("hold", "보류한 행사 폴더 (확인 후 hold 에서 빼세요)"),
                       ("excluded", "제외한 행사 폴더")):
        if selection[key]:
            extra.append(f"<p class='note'><b>{label}</b><br>{'<br>'.join(html.escape(e) for e in selection[key])}</p>")
    page = (f"<!doctype html><html lang='ko'><meta charset='utf-8'><title>사진표 — {html.escape(issue_title)}</title><style>{CSS}</style>"
            f"<header><h1>사진 선별표 — {html.escape(issue_title)}</h1>{''.join(nav)}</header><main>"
            f"<p>초록 ✓ = 자동 선택된 사진. 사진을 클릭하면 선택/해제가 바뀝니다(점선 테두리 = 바꾼 것). 아래 상자의 내용을 "
            f"<b>선별수정.txt</b> 에 붙여넣고 <code>python select.py</code> 를 다시 실행하면 반영됩니다.</p>"
            f"{''.join(extra)}{''.join(body)}</main>"
            f"<div id='ov'>바꾼 사진 <b id='cnt'>0</b>건 — 선별수정.txt 에 넣을 내용 <button id='copy'>복사</button>"
            f"<textarea id='txt' readonly></textarea></div><script>{JS}</script></html>")
    return page
