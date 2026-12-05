"""승인용 미리보기 묶음(zip) 생성: 웹진 + 점검 리포트 + 사진 동의 체크리스트."""
import html
import shutil
import zipfile
from pathlib import Path

CSS = """body{font:16px/1.7 system-ui,'Noto Sans KR','Malgun Gothic',sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#1b2430}
h1{color:#1d3b63}h2{color:#1d3b63;border-bottom:2px solid #f2b705;padding-bottom:4px;margin-top:32px}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:6px 8px;text-align:left;vertical-align:middle}
th{background:#eef2f8}.ok{color:#1d6b4a;font-weight:700}.warn{color:#8a5a00;font-weight:700}.err{color:#b42318;font-weight:700}
img.t{width:110px;border-radius:6px}.shots img{width:230px;margin:4px;border:1px solid #ddd;border-radius:8px}
.box{display:inline-block;width:20px;height:20px;border:2px solid #1d3b63;border-radius:4px}
@media print{.shots{display:none}}"""

from . import photos as _P
STATUS = {k: (v, "ok" if k == "ok" else "warn") for k, v in _P.STATUS_TEXT.items()}


def _page(title, body):
    return f"<!doctype html><html lang='ko'><meta charset='utf-8'><title>{html.escape(title)}</title><style>{CSS}</style><body>{body}</body></html>"


def report_html(issue_title, analyzed, warnings, check, out_dir):
    errs = [p for p in check.get("problems", []) if p["level"] == "error"]
    warns = [p for p in check.get("problems", []) if p["level"] == "warn"]
    if check.get("skipped"):
        verdict = f"<p class='warn'>자동 화면 점검: 건너뜀 — {html.escape(check['reason'])}</p>"
    elif errs:
        verdict = f"<p class='err'>자동 화면 점검: 오류 {len(errs)}건 — 발행 전에 확인이 필요합니다.</p>"
    else:
        s = check.get("stats", {})
        verdict = f"<p class='ok'>자동 화면 점검: 이상 없음 (읽기 {s.get('steps', '?')}화면, 책 {s.get('bookPages', '?')}쪽, 모바일·데스크톱, 글자 최대 크기까지 확인)</p>"
    rows = "".join(
        f"<tr><td><img class='t' src='{html.escape(a['_thumb'])}'></td><td>{html.escape(a['file'])}</td><td>{a['score']}</td>"
        f"<td class='{STATUS[a['status']][1]}'>{STATUS[a['status']][0]}</td>"
        f"<td>{'원고 지정' if a.get('used') and not a.get('auto') else ('자동 배정' if a.get('auto') else '미사용')}</td>"
        f"<td>{html.escape(a['note'])}</td></tr>" for a in analyzed)
    prob = "".join(f"<li class='{'err' if p['level']=='error' else 'warn'}'>{html.escape(p['where'])} — {html.escape(p['msg'])}</li>" for p in errs + warns)
    wl = "".join(f"<li class='warn'>{html.escape(w)}</li>" for w in warnings)
    shots = "".join(f"<figure style='display:inline-block;margin:0'><img src='{html.escape(s['file'])}'><figcaption>{html.escape(s['label'])}</figcaption></figure>" for s in check.get("shots", []))
    body = f"""<h1>점검 리포트 — {html.escape(issue_title)}</h1>{verdict}
<h2>확인이 필요한 항목</h2><ul>{wl}{prob or ''}</ul>{'' if (wl or prob) else '<p class="ok">없음</p>'}
<h2>사진 선별 결과</h2><table><tr><th>사진</th><th>파일</th><th>선명도</th><th>판정</th><th>사용</th><th>비고</th></tr>{rows}</table>
<h2>화면 미리보기(자동 캡처)</h2><div class='shots'>{shots or '없음'}</div>"""
    return _page("점검 리포트", body)


def checklist_html(issue_title, analyzed, donor_total=0):
    rows = "".join(
        f"<tr><td><img class='t' src='{html.escape(a['_thumb'])}'></td><td>{html.escape(a['file'])}</td>"
        f"<td>{html.escape(a.get('_where', ''))}</td><td><span class='box'></span></td><td><span class='box'></span></td><td></td></tr>"
        for a in analyzed if a.get("used"))
    donors = (f"<h2>후원자 명단 확인</h2><p>명단에 {donor_total}분(곳)이 실려 있습니다. "
              "<span class='box'></span> 게재 동의 확인 &nbsp; <span class='box'></span> 오탈자·이름 표기 확인 &nbsp; "
              "<span class='box'></span> 비공개 요청자 제외 확인</p>") if donor_total else ""
    body = f"""<h1>사진 사용 동의 확인표 — {html.escape(issue_title)}</h1>
<p>얼굴이 식별되는 사진은 당사자(또는 보호자)의 사진 게재 동의를 확인한 뒤 체크해 주세요. 동의가 없는 사진은 원고에서 빼거나 교체합니다.</p>
<table><tr><th>사진</th><th>파일</th><th>들어간 곳</th><th>얼굴 있음</th><th>동의 확인</th><th>메모</th></tr>{rows}</table>
{donors}<p>확인자: ____________ &nbsp; 확인일: ____________</p>"""
    return _page("사진 동의 확인표", body)


READ_ME = """등대의집 소식지 미리보기
========================

1. '웹진' 폴더의 index.html 을 더블클릭하면 읽기 화면이 열립니다. (인터넷 연결 불필요)
   - 위쪽 '책으로 보기' 버튼으로 책 넘김 화면을 볼 수 있습니다.
2. '점검리포트.html' : 자동 점검 결과와 사진 선별 결과입니다.
3. '사진동의_체크리스트.html' : 얼굴이 나온 사진의 동의 여부를 확인하는 표입니다. 인쇄해서 쓰셔도 됩니다.

승인이 끝나면 담당자에게 '발행해 주세요'라고 알려주세요.
"""


def make_zip(issue_id, dist_dir, web_dir, report, checklist, shots_dir):
    dist_dir = Path(dist_dir)
    root = f"미리보기_{issue_id}"
    zpath = dist_dir / f"{root}.zip"
    if zpath.exists():
        zpath.unlink()
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for f in Path(web_dir).rglob("*"):
            if f.is_file():
                z.write(f, f"{root}/웹진/{f.relative_to(web_dir).as_posix()}")
        z.writestr(f"{root}/점검리포트.html", report)
        z.writestr(f"{root}/사진동의_체크리스트.html", checklist)
        z.writestr(f"{root}/여기부터_읽어주세요.txt", READ_ME)
        sd = Path(shots_dir)
        if sd.exists():
            for f in sd.rglob("*"):
                if f.is_file():
                    z.write(f, f"{root}/shots/{f.name}")
        # 리포트/체크리스트가 참조하는 썸네일
        for f in (Path(web_dir) / "img").glob("t_*.jpg"):
            z.write(f, f"{root}/img/{f.name}")
    return zpath
