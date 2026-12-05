const {chromium}=require('playwright');const fs=require('fs');
const ff=[400,700,900].map(w=>['korean','latin'].map(s=>`@font-face{font-family:NS;font-weight:${w};src:url(noto-sans-kr-${s}-${w}-normal.woff2) format('woff2');unicode-range:${s=='korean'?'U+1100-11FF,U+3130-318F,U+AC00-D7AF,U+3000-303F,U+FF00-FFEF':'U+0000-00FF,U+2000-206F,U+2190-21FF,U+25A0-25FF,U+2600-26FF,U+2713'}}`).join('\n')).join('\n');
const boxes=[
['사회복지법제론','#1f5a2f',['권리구제 <b>90일</b> · 시설평가 <b>3년</b>','사회보장기본계획 <b>5년</b> · 지역사회보장계획 <b>4년</b>','아동 <b>18세 미만</b> · 노인 <b>65세 이상</b>','청소년 한부모 <b>24세 이하</b> · 응급입원 <b>3일</b>','국민연금 <b>18세 이상 60세 미만</b>','법인=<b>허가</b> · 시설=<b>신고</b>']],
['사회복지정책론','#3a78b8',['구빈법 <b>1601</b> · 정주법 <b>1662</b>','길버트법 <b>1782</b> · 스핀햄랜드 <b>1795</b>','신구빈법 <b>1834</b> · 베버리지 <b>1942</b>','비스마르크 질병 <b>1883</b> · 산재 <b>1884</b> · 노령 <b>1889</b>','한국: 산재 <b>1964</b> · 의료 <b>1977</b> · 연금 <b>1988</b>','고용 <b>1995</b> · 기초생활 <b>2000</b> · 장기요양 <b>2008</b> · 기초연금 <b>2014</b> · 아동수당 <b>2018</b>']],
['인간행동과사회환경','#7a56b0',['피아제 <b>0~2 · 2~7 · 7~11 · 11~</b>세','에릭슨 <b>8단계</b> · 프로이트 <b>5단계</b>','매슬로 <b>5욕구</b> · 퀴블러로스 <b>5단계</b>','브론펜브레너 <b>5체계</b>','콜버그 <b>3수준</b>(전인습·인습·후인습)','터너 <b>XO</b> · 클라인펠터 <b>XXY</b> · 다운 <b>21번</b>']],
['사회복지조사론','#c2486b',['측정 <b>4수준</b>: 명목·서열·등간·비율','정규분포 ±1SD <b>68%</b> · ±2SD <b>95%</b>','1종 오류 <b>α</b>(참인데 기각) · 2종 <b>β</b>','인과관계 <b>3조건</b>: 공변성·시간·비허위','섭씨온도=<b>등간</b> · 소득·연령=<b>비율</b>']],
['사회복지실천론','#e0932b',['COS <b>1869</b> · 토인비홀 <b>1884</b> · 헐하우스 <b>1889</b>','플렉스너 <b>1915</b> · 리치몬드 사회진단 <b>1917</b>','윤리원칙 심사표 <b>7단계</b> (1순위 생명보호)','과제중심 <b>8~12회기</b> · 위기개입 약 <b>6주</b>','사티어 의사소통 <b>5유형</b> · 집단 발달 <b>4단계</b>']],
['사회복지실천기술론','#3b9a5a',['비에스텍 <b>7원칙</b>','사례관리 <b>6단계</b>(접수~평가·종결)','임파워먼트 <b>3단계</b>(대화·발견·발전)','집단 발달(갈란드) <b>5단계</b>','SMART 목표 <b>5요소</b>','동기강화상담 OARS <b>4기술</b>']],
['지역사회복지론','#2e8b8b',['태화여자관 <b>1921</b> · 레인보고서 <b>1939</b>','시봄 <b>1968</b> · 바클레이 <b>1982</b> · 그리피스 <b>1988</b>','사회복지관 법적 근거 <b>1983</b> · 모금회 <b>1998</b>','지역사회복지계획 <b>2005</b> · 보장계획 <b>2015</b>(4년)','로스만 <b>3모델</b> · 웨일&겜비 <b>8모델</b> · 테일러&로버츠 <b>5모델</b>']],
['사회복지행정론','#b3541e',['BSC <b>4관점</b> · SERVQUAL <b>5차원</b>','마케팅 <b>4P</b> · SWOT <b>4요소</b>','법인 이사 <b>7명 이상</b> · 감사 <b>2명</b>','슈퍼비전 <b>3기능</b>(행정·교육·지지)','예산: 품목별·성과·PPBS·영기준 <b>4유형</b>']],
];
const css=`${ff}
*{box-sizing:border-box;margin:0;padding:0;word-break:keep-all}
body{font-family:NS,sans-serif;width:1080px;height:1920px;background:#fbf8ec;color:#1f2d1f;padding:46px 40px 28px;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;font-weight:700;font-size:26px;color:#2e6b3a}
.hd{margin-top:18px;background:#1f5a2f;color:#fff;border-radius:22px;padding:18px 28px}
.hd b{display:block;font-size:28px;color:#cfe9b0}.hd h1{font-size:46px;font-weight:900;line-height:1.25}
.g{margin-top:16px;flex:1;display:grid;grid-template-columns:1fr 1fr;gap:12px}
.bx{background:#fff;border:3px solid #cfe3c3;border-radius:18px;overflow:hidden;display:flex;flex-direction:column}
.bt{color:#fff;font-weight:900;font-size:27px;padding:8px 16px}
.bd{padding:8px 14px;display:flex;flex-direction:column;justify-content:space-evenly;flex:1}
.bd div{font-size:22px;line-height:1.32;font-weight:400}
.bd b{font-weight:900;background:#ffe97a;padding:0 4px;border-radius:4px;color:#111}
.tip{margin-top:12px;background:#fff3c4;border:3px dashed #e0a800;border-radius:18px;padding:12px 22px;font-size:25px;font-weight:700;line-height:1.4}
.foot{margin-top:10px;text-align:center;font-size:21px;color:#6a8a6a}`;
const html=`<html><head><meta charset=utf-8><style>${css}</style></head><body>
<div class=top><span>사회복지사 1급 | 8과목</span><span>시험 직전 한 장</span></div>
<div class=hd><b>FINAL · 숫자 · 연도 총정리</b><h1>헷갈리는 숫자만 한 장에</h1></div>
<div class=g>${boxes.map(([t,c,l])=>`<div class=bx><div class=bt style="background:${c}">${t}</div><div class=bd>${l.map(x=>`<div>• ${x}</div>`).join('')}</div></div>`).join('')}</div>
<div class=tip>🧠 90일 · 5년 · 4년 · 18세 · 65세 · 24세 · 3일 — 이 숫자와 연도 순서만 틀리지 않아도 오답이 크게 줄어든다</div>
<div class=foot>핵심 정리 · 사회복지사 1급 총정리</div></body></html>`;
(async()=>{fs.writeFileSync('summary.html',html);const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+process.cwd()+'/summary.html');await p.waitForTimeout(400);console.log(await p.evaluate(()=>document.documentElement.scrollHeight));await p.screenshot({path:'summary.png'});await b.close()})();
