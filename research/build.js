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
<div class=top><span>사회복지사 1급 | 사회복지조사론</span><span class=pg>${i} / 6</span></div>
<div class=part><b>${part}</b><h1>${title}</h1></div>
${body}
<div class=tip><small>🧠 시험 직전 암기</small>${tip}</div>
<div class=foot>핵심 정리 ${sub}</div></body></html>`;

const cards=[
wrap(1,'PART 1 · 조사 논리','과학적 방법 · 연구 유형 · 변수',`<div class=list>
${row('1','연역법 vs 귀납법','연역: 이론 → 가설 → 관찰(양적) / 귀납: 관찰 → 패턴 → 이론(질적)')}
${row('2','연구 목적','<mark>탐색적</mark>(예비) · <mark>기술적</mark>(현상 기술) · <mark>설명적</mark>(인과관계)')}
${row('3','횡단 vs 종단','횡단: 한 시점 / 종단: 추세연구 · 코호트연구 · <mark>패널연구</mark>')}
${row('4','종단연구 구분','추세=동일 모집단 다른 표본 · 코호트=동일 경험 집단 · 패널=<mark>동일 표본 반복</mark>')}
${row('5','변수 종류','독립 · 종속 · 매개(경로) · 조절(관계 강도 변화) · 통제 · 외생 · 억제')}
${row('6','인과관계 조건','<mark>공변성 · 시간적 우선성 · 비허위성</mark>')}
${row('7','가설','영가설(귀무) vs 연구가설(대립) · 반증 가능성 · 검증 가능')}
${row('8','정의','개념적 정의(추상적 의미) vs <mark>조작적 정의</mark>(측정 가능하게)')}
${row('9','양적 vs 질적','양적: 객관·수치·일반화 / 질적: 주관·의미·심층')}
</div>`,'공변성 + 시간적 우선성 + 비허위성 | 패널=동일 표본','1/6'),
wrap(2,'PART 2 · 측정','측정 수준 · 타당도 · 신뢰도 · 척도',`<div class=list>
${row('1','측정 수준','<mark>명목 → 서열 → 등간 → 비율</mark> (비율이 가장 높은 수준)')}
${row('2','예시','명목: 성별·종교 / 서열: 학력·순위 / 등간: 섭씨온도·IQ / 비율: 소득·연령')}
${row('3','타당도','내용 · 기준(동시·예측) · 구성(수렴·판별) · 안면')}
${row('4','신뢰도','재검사(안정성) · <mark>크론바흐 알파</mark>(내적 일관성) · 반분법 · 동형검사 · 평정자 간')}
${row('5','타당도와 신뢰도','<mark>타당도 높으면 신뢰도 높음</mark>, 신뢰도 높아도 타당도는 낮을 수 있음')}
${row('6','측정 오류','체계적 오류(타당도 저해) vs 무작위 오류(신뢰도 저해)')}
${row('7','척도','리커트(총합평정) · 서스톤 · 보가더스(사회적 거리) · 거트만(누적) · 의미분화')}
${row('8','문항 작성','<mark>이중질문·유도질문 금지</mark> · 부정문 지양 · 범주 상호배타·포괄')}
</div>`,'섭씨온도=등간 | 소득·연령=비율 | 신뢰도 높다고 타당도 높은 것 아님','2/6'),
wrap(3,'PART 3 · 표집','확률표집 · 비확률표집 · 표본 크기',`<div class=list>
${row('1','확률 vs 비확률','확률: 무작위·일반화 가능 / 비확률: 확률을 알 수 없음·대표성 낮음')}
${row('2','확률표집','단순무작위 · <mark>체계적</mark>(k번째) · <mark>층화</mark> · <mark>집락</mark>')}
${row('3','층화 vs 집락','층화: 층 내 동질·층 간 이질 / 집락: 집락 내 이질·집락 간 동질')}
${row('4','비확률표집','편의 · 할당 · 유의(판단) · <mark>눈덩이</mark>(소재 파악 어려운 집단)')}
${row('5','표본 크기','표본↑ → 표집오차↓ · 모집단이 이질적일수록 표본↑')}
${row('6','표본 크기 결정','모집단 동질성 · 신뢰수준 · 허용오차 · 분석 변수 수')}
${row('7','용어','모집단 · 표집틀 · 표본 · 모수(모집단) vs 통계량(표본)')}
${row('8','오차','표집오차(표본 때문) vs 비표집오차(측정·응답 오류)')}
</div>`,'층화=층 내 동질 | 집락=집락 내 이질 | 눈덩이=비확률','3/6'),
wrap(4,'PART 4 · 조사 설계','실험설계 · 타당도 위협 · 질적조사',`<div class=list>
${row('1','실험설계 조건','독립변수 조작 · <mark>무작위 배정</mark> · 통제집단')}
${row('2','실험설계 유형','순수(통제집단 사전사후·솔로몬4집단) · 유사(비동일 통제집단·시계열) · 전(단일집단 사전사후)')}
${row('3','내적 타당도 위협','우연한 사건 · 성숙 · 검사 · 도구 · <mark>통계적 회귀</mark> · 선택 · 상실(탈락)')}
${row('4','외적 타당도 위협','대상 선정 편향 · <mark>호손 효과</mark>(반응성) · 검사 반응 · 다중 처치')}
${row('5','단일사례설계','AB · ABA · ABAB · 다중기초선 · 반복 측정')}
${row('6','조사 방법','우편(저비용·낮은 응답) · 면접(높은 응답·고비용) · 전화 · 온라인')}
${row('7','질적 조사','참여관찰 · 심층면접 · 사례연구 · 근거이론 · 현상학 · 문화기술지 · 포커스그룹')}
${row('8','질적 신뢰성','신빙성 · 전이성 · 의존성 · 확인가능성(링컨·구바) · <mark>삼각측량</mark>')}
</div>`,'순수실험=무작위+통제집단 | 호손=외적 | 성숙·회귀=내적','4/6'),
wrap(5,'PART 5 · 통계','기술통계 · 가설검정 · 분석 방법',`<div class=list>
${row('1','중심경향','평균 · 중위수 · 최빈수 (명목=최빈수 / 서열=중위수 / 등간·비율=평균)')}
${row('2','산포도','범위 · 분산 · <mark>표준편차</mark>(평균 중심 흩어진 정도)')}
${row('3','정규분포','좌우 대칭 · 평균=중위수=최빈수 · ±1SD 약 68% · ±2SD 약 95%')}
${row('4','가설검정 오류','<mark>1종</mark>: 참인 귀무가설 기각(α) / <mark>2종</mark>: 거짓인 귀무가설 채택(β)')}
${row('5','유의수준','p값 < α 이면 귀무가설 기각')}
${row('6','상관분석','피어슨 r(-1~+1) · 부호=방향 · 절댓값=강도 · 인과관계 아님')}
${row('7','검정 방법','t검정(두 집단 평균) · ANOVA(세 집단 이상) · 카이제곱(범주형 관계)')}
${row('8','회귀분석','독립변수가 종속변수를 설명 · 결정계수 R² · 다중회귀')}
</div>`,'1종=참인데 기각 | 2종=거짓인데 채택 | 상관≠인과','5/6'),
wrap(6,'BONUS · 오답 함정','헷갈리는 문장 10선, 틀림! → 정답',`<div class=w><div class=q><div class=x>✗ <s>섭씨온도는 비율척도이다</s></div><div class=o>✓ 섭씨온도는 등간척도(절대 영점 없음), 소득·연령이 비율척도</div></div><div class=q><div class=x>✗ <s>신뢰도가 높으면 타당도도 반드시 높다</s></div><div class=o>✓ 타당도가 높으면 신뢰도도 높지만 반대는 성립하지 않음</div></div><div class=q><div class=x>✗ <s>층화표집은 집락 내 이질·집락 간 동질이 이상적이다</s></div><div class=o>✓ 층화=층 내 동질·층 간 이질 / 집락=집락 내 이질</div></div><div class=q><div class=x>✗ <s>눈덩이표집은 확률표집이다</s></div><div class=o>✓ 눈덩이표집은 비확률표집</div></div><div class=q><div class=x>✗ <s>1종 오류는 거짓인 귀무가설을 채택하는 오류이다</s></div><div class=o>✓ 1종=참인 귀무가설 기각(α), 2종=거짓 귀무가설 채택(β)</div></div><div class=q><div class=x>✗ <s>표본 크기가 클수록 표집오차가 커진다</s></div><div class=o>✓ 표본이 클수록 표집오차는 감소</div></div><div class=q><div class=x>✗ <s>상관관계가 있으면 인과관계가 성립한다</s></div><div class=o>✓ 공변성+시간적 우선성+비허위성이 모두 필요</div></div><div class=q><div class=x>✗ <s>패널연구는 매번 다른 표본을 조사한다</s></div><div class=o>✓ 패널=동일 표본 반복 측정, 매번 다른 표본은 추세연구</div></div><div class=q><div class=x>✗ <s>조작적 정의는 개념의 추상적 의미를 풀이한 것이다</s></div><div class=o>✓ 조작적=측정 가능하게 정의, 개념적 정의=추상적 의미</div></div><div class=q><div class=x>✗ <s>이중질문은 응답의 정확도를 높인다</s></div><div class=o>✓ 이중질문(한 문항에 두 질문)은 피해야 함</div></div></div>`,'측정 수준(등간/비율) · 오류 종류(1종/2종) · 표집 유형 · 종단연구 구분, 이 4가지를 바꾼다','6/6')
];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(let i=0;i<6;i++){
  fs.writeFileSync(`research${i+1}.html`,cards[i]);
  await p.goto('file://'+process.cwd()+`/research${i+1}.html`);
  await p.waitForTimeout(400);
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(i+1,'scrollHeight',h);
  await p.screenshot({path:`research${i+1}.png`});
 }
 await b.close();
})();
