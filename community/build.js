const {chromium}=require('playwright');
const fs=require('fs');
const css=`
${[400,700,900].map(w=>['korean','latin'].map(s=>`@font-face{font-family:NS;font-weight:${w};src:url(noto-sans-kr-${s}-${w}-normal.woff2) format('woff2');unicode-range:${s=='korean'?'U+1100-11FF,U+3130-318F,U+AC00-D7AF,U+3000-303F,U+FF00-FFEF':'U+0000-00FF,U+2000-206F,U+2190-21FF,U+25A0-25FF,U+2600-26FF,U+2713'}}`).join('\n')).join('\n')}
*{box-sizing:border-box;margin:0;padding:0;word-break:keep-all}
.grp+.d{font-size:30px;line-height:1.5}
body{font-family:NS,sans-serif;width:1080px;height:1920px;background:#fbf8ec;color:#1f2d1f;padding:50px 56px 30px;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:26px;color:#2e6b3a}
.pg{background:#2e6b3a;color:#fff;border-radius:30px;padding:6px 22px}
.part{margin-top:26px;background:#1f5a2f;color:#fff;border-radius:22px;padding:18px 28px}
.part b{display:block;font-size:30px;font-weight:700;color:#cfe9b0}
.part h1{font-size:43px;font-weight:900;line-height:1.25;margin-top:4px}
.list{margin-top:20px;display:flex;flex-direction:column;gap:10px;flex:1}
.row{display:flex;gap:18px;align-items:center;background:#fff;border:3px solid #cfe3c3;border-radius:20px;padding:10px 20px;flex:1}
.n{flex:none;width:58px;height:58px;border-radius:50%;background:#2e6b3a;color:#fff;font-weight:900;font-size:26px;display:flex;align-items:center;justify-content:center;margin-top:2px}
.t{font-size:31px;font-weight:900;color:#1f5a2f;line-height:1.2}
.d{font-size:26px;font-weight:400;line-height:1.38;margin-top:4px;color:#2b3a2b}
mark{background:#ffe97a;padding:0 5px;border-radius:5px;font-weight:700;color:#111}
.tip{margin-top:20px;background:#fff3c4;border:3px dashed #e0a800;border-radius:20px;padding:16px 24px;font-size:28px;line-height:1.4;font-weight:700}
.tip small{display:block;font-size:24px;color:#8a6200;margin-bottom:4px}
.foot{margin-top:18px;text-align:center;font-size:22px;color:#6a8a6a}
.grp{flex:none;width:130px;border-radius:16px;color:#fff;font-weight:900;font-size:27px;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.3;align-self:stretch}

.w{flex:1;display:flex;flex-direction:column;gap:10px;margin-top:20px}
.q{flex:1;display:flex;flex-direction:column;justify-content:center;background:#fff;border:3px solid #cfe3c3;border-radius:20px;padding:8px 22px 8px 22px;gap:4px}
.x{font-size:26px;color:#b3261e;font-weight:700;line-height:1.3}
.x s{text-decoration-thickness:2px;text-decoration-color:#b3261e;color:#7a4a47;font-weight:400}
.o{font-size:28px;color:#1d5e2e;font-weight:900;line-height:1.3}
table{width:100%;border-collapse:collapse;font-size:27px;margin-top:6px}
td{border:2px solid #cfe3c3;padding:10px 14px;line-height:1.35}
td:first-child{background:#eaf5e0;font-weight:900;width:150px;color:#1f5a2f}
`;
const row=(n,t,d)=>`<div class=row><div class=n>${n}</div><div><div class=t>${t}</div><div class=d>${d}</div></div></div>`;
const wrap=(i,part,title,body,tip,sub)=>`<html><head><meta charset=utf-8><style>${css}</style></head><body>
<div class=top><span>사회복지사 1급 | 지역사회복지론</span><span class=pg>${i} / 6</span></div>
<div class=part><b>${part}</b><h1>${title}</h1></div>
${body}
<div class=tip><small>🧠 시험 직전 암기</small>${tip}</div>
<div class=foot>핵심 정리 ${sub}</div></body></html>`;

const cards=[
wrap(1,'PART 1 · 개념과 이념','지역사회 · 지역사회복지 개념',`<div class=list>
${row('1','퇴니스','<mark>게마인샤프트</mark>(공동사회, 정서적 유대) vs <mark>게젤샤프트</mark>(이익사회, 계약·목적)')}
${row('2','지역사회 구분','지리적(<mark>지역성</mark>) 공동체 vs 기능적(공동 관심·직업·민족) 공동체')}
${row('3','지역사회 5대 기능','생산·분배·소비 · 사회화 · 사회통제 · 사회통합 · 상부상조')}
${row('4','힐러리의 구성요소','지리적 영역 · <mark>사회적 상호작용</mark> · 공동의 유대감')}
${row('5','지역사회복지 개념','지역사회 대상 · 주민 참여 · 지역 자원 활용 · 지역사회보호 · 조직 · 개발')}
${row('6','이념','정상화 · 탈시설화 · 주민참여 · 사회통합 · 네트워크 · 임파워먼트')}
${row('7','지역사회보호','시설 중심 → <mark>재가·지역사회</mark> 중심 보호')}
${row('8','사회적 자본','퍼트넘: <mark>신뢰·규범·네트워크</mark> · 결속형 vs 연결형')}
${row('9','지역사회 임파워먼트','주민 역량 강화 · 의식화 · 조직화 · 자원 통제력 확대')}
</div>`,'게마인샤프트=공동사회 | 게젤샤프트=이익사회 | 탈시설·재가 중심','1/6'),
wrap(2,'PART 2 · 역사','영국 · 미국 · 한국의 발달',`<div class=list>
${row('1','영국 ①','1869 COS · 1884 <mark>토인비홀</mark>(인보관)')}
${row('2','영국 ②','1968 <mark>시봄 보고서</mark>(지방정부 사회서비스 통합) · 1982 바클레이 보고서')}
${row('3','영국 ③','1988 <mark>그리피스 보고서</mark> → 1990 국민보건서비스·지역사회보호법(케어 매니지먼트)')}
${row('4','미국','1877 버팔로 COS · 1886 근린길드 · 1889 헐하우스 · 1939 <mark>레인 보고서</mark>(지역사회조직 방법화)')}
${row('5','한국 인보관','1921 <mark>태화여자관</mark>(서울)')}
${row('6','한국 제도 ①','1983 사회복지사업법 개정 → <mark>사회복지관</mark> 법적 근거 · 1989 국고보조')}
${row('7','한국 제도 ②','1997 법 제정 → 1998 <mark>사회복지공동모금회</mark> 설립')}
${row('8','한국 제도 ③','2003 사회복지사업법 개정 → <mark>지역사회복지계획·협의체</mark> 도입(2005 시행)')}
${row('9','한국 제도 ④','2015 시행 사회보장급여법 → <mark>지역사회보장계획(4년)</mark>·협의체')}
</div>`,'시봄 1968 → 바클레이 1982 → 그리피스 1988 | 레인 1939 | 태화 1921','2/6'),
wrap(3,'PART 3 · 실천모델','로스만 · 웨일&겜비 · 테일러&로버츠',`<div class=list>
${row('1','로스만 3모델','<mark>지역사회개발 · 사회계획 · 사회행동</mark>')}
${row('2','지역사회개발','주민 참여·자조·합의 · <mark>과정 목표</mark> · 전문가=조력자·촉진자')}
${row('3','사회계획','전문가 주도 · 기술적 문제 해결 · <mark>과업 목표</mark> · 전문가=분석가·계획가')}
${row('4','사회행동','불이익 집단 · 갈등·대결 · <mark>권력 재분배</mark> · 전문가=옹호자·행동가(알린스키)')}
${row('5','웨일·겜비 8모델','이웃·지역공동체조직 · 기능적 공동체조직 · 지역사회개발 · 사회계획 · 프로그램개발·연계 · 정치·사회행동 · 연합 · 사회운동')}
${row('6','테일러·로버츠 5모델','프로그램 개발·조정 · 계획 · 지역사회 연계 · 지역사회 개발 · 정치적 역량강화')}
${row('7','모델 비교 요령','개발=합의·주민 / 계획=전문가·기술 / 행동=갈등·불이익 집단')}
</div>`,'개발=합의·과정 | 계획=전문가·과업 | 행동=갈등·권력 재분배','3/6'),
wrap(4,'PART 4 · 기술과 사정','욕구조사 · 실천 기술 · 사회적 경제',`<div class=list>
${row('1','실천 기술','조직화 · 연계(네트워크) · 자원 개발·동원 · 옹호 · 교육 · 사회행동')}
${row('2','델파이 · 명목집단','<mark>델파이</mark>: 전문가 반복 설문(익명) / <mark>명목집단</mark>: 구조화된 대면 소집단')}
${row('3','주요정보제공자','지역 사정에 밝은 사람의 의견 · 빠르고 저비용 · 주관 편향')}
${row('4','지역사회 포럼','주민 공개 의견 수렴(공청회) · 참여 유도 · 대표성 한계')}
${row('5','서베이 · 사회지표','표본조사(대표성) · 2차 자료인 사회지표(통계) 분석')}
${row('6','사회적 경제','사회적 기업 · 협동조합 · 마을기업 · 자활기업')}
${row('7','사회복지관 3대 기능','<mark>사례관리 · 서비스제공 · 지역조직화</mark>')}
${row('8','협의체·네트워크','협의·조정·자원 연계 · 민관 협력 · 통합서비스')}
</div>`,'델파이=익명 반복 설문 | 명목집단=대면 구조화 | 관=3대 기능','4/6'),
wrap(5,'PART 5 · 한국 제도','지역사회복지 관련 제도',`<div class=list>
${row('1','지역사회보장계획','<mark>4년</mark> 주기 · 시장·군수·구청장, 시·도지사 수립 · 연도별 시행계획')}
${row('2','지역사회보장협의체','시·도 · 시·군·구 · <mark>읍·면·동</mark> 단위 · 민관 협력 · 계획 심의')}
${row('3','사회복지관','지역주민 종합복지서비스 · 3대 기능(사례관리·서비스제공·지역조직화)')}
${row('4','사회복지공동모금회','모금·배분 · 배분의 공정성·투명성 · 복지부장관 지도·감독')}
${row('5','자원봉사센터','자원봉사 연계·조정·교육 · 국가·지자체 설치, 민간 위탁 가능')}
${row('6','지역자활센터','자활사업(국민기초생활보장법) · 자활기업 지원')}
${row('7','재가복지','재가노인복지 · 방문 서비스 · 탈시설')}
${row('8','지역사회 케어','주거·의료·돌봄 연계 · 지역사회 통합돌봄')}
</div>`,'지역사회보장계획=4년 (사회보장기본계획=5년) | 협의체=읍·면·동까지','5/6'),
wrap(6,'BONUS · 오답 함정','헷갈리는 문장 10선, 틀림! → 정답',`<div class=w><div class=q><div class=x>✗ <s>지역사회복지는 시설 수용 중심 보호를 지향한다</s></div><div class=o>✓ 탈시설·재가·지역사회 중심 보호 지향</div></div><div class=q><div class=x>✗ <s>퇴니스의 게젤샤프트는 공동사회이다</s></div><div class=o>✓ 게마인샤프트=공동사회, 게젤샤프트=이익사회</div></div><div class=q><div class=x>✗ <s>사회행동모델은 합의와 협력을 중시한다</s></div><div class=o>✓ 갈등·대결 전략, 불이익 집단의 권력 재분배</div></div><div class=q><div class=x>✗ <s>사회계획모델은 주민이 주도하는 과정 중심이다</s></div><div class=o>✓ 전문가 주도의 기술적 문제 해결, 과업 목표</div></div><div class=q><div class=x>✗ <s>델파이기법은 한자리 대면 토론으로 합의한다</s></div><div class=o>✓ 델파이=전문가 반복 설문(익명) / 대면 구조화는 명목집단</div></div><div class=q><div class=x>✗ <s>지역사회보장계획은 5년마다 수립한다</s></div><div class=o>✓ 4년마다 (사회보장기본계획이 5년)</div></div><div class=q><div class=x>✗ <s>시봄 보고서는 1988년에 나왔다</s></div><div class=o>✓ 시봄 1968 · 바클레이 1982 · 그리피스 1988</div></div><div class=q><div class=x>✗ <s>레인 보고서는 한국 사회복지관의 근거이다</s></div><div class=o>✓ 1939 미국, 지역사회조직을 사회사업 방법으로 인정</div></div><div class=q><div class=x>✗ <s>한국 최초의 인보관은 1983년 사회복지관이다</s></div><div class=o>✓ 1921 태화여자관 / 1983은 사회복지관 법적 근거</div></div><div class=q><div class=x>✗ <s>사회적 자본은 물적 자본과 같은 개념이다</s></div><div class=o>✓ 신뢰·규범·네트워크 등 관계 자산 (퍼트넘)</div></div></div>`,'연도 · 계획 주기(4년/5년) · 모델 이름 · 주체(전문가/주민), 이 4가지를 바꾼다','6/6')
];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(let i=0;i<6;i++){
  fs.writeFileSync(`community${i+1}.html`,cards[i]);
  await p.goto('file://'+process.cwd()+`/community${i+1}.html`);
  await p.waitForTimeout(400);
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(i+1,'scrollHeight',h);
  await p.screenshot({path:`community${i+1}.png`});
 }
 await b.close();
})();
