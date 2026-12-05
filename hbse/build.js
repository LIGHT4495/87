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
<div class=top><span>사회복지사 1급 | 인간행동과사회환경</span><span class=pg>${i} / 6</span></div>
<div class=part><b>${part}</b><h1>${title}</h1></div>
${body}
<div class=tip><small>🧠 시험 직전 암기</small>${tip}</div>
<div class=foot>핵심 정리 ${sub}</div></body></html>`;

const cards=[
wrap(1,'PART 1 · 정신분석 계열','프로이트 · 융 · 아들러 · 에릭슨',`<div class=list>
${row('1','프로이트 성격 구조','<mark>원초아</mark>(쾌락 원리) · <mark>자아</mark>(현실 원리) · <mark>초자아</mark>(도덕) · 의식·전의식·무의식')}
${row('2','심리성적 5단계','<mark>구강기</mark> → 항문기 → 남근기 → 잠복기 → 생식기')}
${row('3','방어기제','억압 · 부정 · 투사 · <mark>반동형성</mark> · 합리화 · 퇴행 · 승화 · 전위 · 동일시')}
${row('4','융','집단무의식 · 원형(페르소나·그림자·아니마/아니무스·자기) · 개성화')}
${row('5','아들러','열등감 보상 · 우월성 추구 · <mark>사회적 관심</mark> · 출생순위 · 생활양식')}
${row('6','에릭슨 ①','신뢰 vs 불신(영아) · 자율성 vs 수치심(유아) · 주도성 vs 죄책감(학령전) · 근면성 vs 열등감(학령기)')}
${row('7','에릭슨 ②','<mark>정체감 vs 역할혼미</mark>(청소년) · 친밀감 vs 고립(성인초기) · 생산성 vs 침체(중년) · 자아통합 vs 절망(노년)')}
${row('8','프로이트 vs 에릭슨','프로이트=리비도·아동기 중심 / <mark>에릭슨=사회적 관계·평생 발달</mark>')}
</div>`,'원초아=쾌락 | 자아=현실 | 초자아=도덕 | 청소년=정체감 vs 역할혼미','1/6'),
wrap(2,'PART 2 · 인지 · 학습 · 인본주의','피아제 · 콜버그 · 행동주의 · 매슬로',`<div class=list>
${row('1','피아제 4단계','<mark>감각운동기(0~2) → 전조작기(2~7) → 구체적 조작기(7~11) → 형식적 조작기(11~)</mark>')}
${row('2','피아제 개념','도식 · <mark>동화</mark>(기존 틀로 흡수) · <mark>조절</mark>(틀 수정) · 평형')}
${row('3','단계별 특징','대상영속성(감각운동) · 자아중심성·물활론(전조작) · 보존(구체적 조작) · 추상적 사고(형식적)')}
${row('4','콜버그 도덕성','<mark>전인습</mark>(처벌·보상) → <mark>인습</mark>(착한 아이·법과 질서) → <mark>후인습</mark>(사회계약·보편윤리)')}
${row('5','고전적 조건형성','파블로프 · 무조건자극·조건자극 · 자극 대치')}
${row('6','조작적 조건형성','스키너 · <mark>강화</mark>(정적·부적) · 처벌 · 강화 계획(고정·변동)')}
${row('7','사회학습이론','반두라 · 관찰·모방 · <mark>대리강화</mark> · 자기효능감')}
${row('8','인본주의','매슬로 5욕구(생리·안전·소속과 애정·존경·자아실현) · 로저스(자기개념)')}
</div>`,'피아제 보존=구체적 조작기 | 동화=흡수 · 조절=수정 | 부적강화≠처벌','2/6'),
wrap(3,'PART 3 · 생애주기 ①','태아기에서 청소년기까지',`<div class=list>
${row('1','태아기','유전·임신 중 위험요인(약물·음주·감염) · 다운증후군(21번 삼염색체) · 터너(XO) · 클라인펠터(XXY)')}
${row('2','영아기','반사(빨기·모로·파악) · 감각운동기 · 대상영속성 · <mark>애착</mark>(볼비·에인스워스)')}
${row('3','애착 유형','안정 · 회피 · 저항(양가) · 혼란 (에인스워스 낯선 상황 실험)')}
${row('4','유아기','자율성 vs 수치심 · 배변훈련(항문기) · 상징적 사고 시작')}
${row('5','학령전기','주도성 vs 죄책감 · 남근기(오이디푸스·엘렉트라) · 물활론·자아중심성')}
${row('6','학령기','근면성 vs 열등감 · 구체적 조작(보존·분류·서열) · 잠복기')}
${row('7','청소년기','정체감 vs 역할혼미 · 형식적 조작 · 마르시아 정체감 <mark>성취·유예·유실·혼란</mark> · 상상적 청중')}
${row('8','신체 발달 원칙','머리→발(두미) · 중심→말초(근원) · 전체→부분 · 결정적 시기')}
</div>`,'터너=XO 여성 | 클라인펠터=XXY 남성 | 다운=21번 삼염색체','3/6'),
wrap(4,'PART 4 · 생애주기 ②','성인기 · 노년기 · 죽음',`<div class=list>
${row('1','성인 초기','친밀감 vs 고립 · 직업·결혼·부모됨 · 레빈슨 인생 구조(안정기·전환기)')}
${row('2','중년기','생산성 vs 침체 · 갱년기 · 융의 개성화 · 중년 위기')}
${row('3','지능','<mark>결정성 지능</mark>: 경험 기반, 노년까지 유지·증가 / <mark>유동성 지능</mark>: 청년기 이후 감소')}
${row('4','노년기','자아통합 vs 절망 · 생애 회상 · 신체·감각 노화 · 은퇴와 역할 상실')}
${row('5','노화 이론','<mark>활동이론</mark>(활동 유지가 만족) · <mark>이탈이론</mark>(상호 철회) · 지속성이론(과거 패턴 유지)')}
${row('6','죽음 5단계(퀴블러로스)','<mark>부정 → 분노 → 타협 → 우울 → 수용</mark>')}
${row('7','노년기 위험','치매 · 우울 · 빈곤 · 고독 · 만성질환')}
</div>`,'활동이론=활동 | 이탈이론=철회 | 퀴블러로스=부정-분노-타협-우울-수용','4/6'),
wrap(5,'PART 5 · 사회환경','체계 · 가족 · 집단 · 조직 · 사회이론',`<div class=list>
${row('1','생태체계','브론펜브레너: <mark>미시 · 중간 · 외 · 거시 · 시간체계</mark>')}
${row('2','집단','1차 집단(쿨리: 친밀) vs 2차 집단 · 내집단·외집단 · 준거집단')}
${row('3','조직 이론','테일러 <mark>과학적 관리론</mark> · 베버 관료제 · 메이요 <mark>인간관계론</mark>(호손 실험)')}
${row('4','관료제 특징','분업 · 위계 · 규칙·절차 · 비인격성 · 문서화')}
${row('5','기능론','파슨스 · 사회는 상호의존적 체계 · 균형과 안정')}
${row('6','갈등론','마르크스 · 계급 갈등 · 사회변동의 동력 · 불평등 설명')}
${row('7','상징적 상호작용론','미드 · 쿨리 <mark>거울자아</mark> · 상징·의미 해석 · 미시적')}
${row('8','사회계층','마르크스(계급) vs 베버(계급·지위·권력 다차원)')}
${row('9','문화','문화상대주의 · 하위문화 · 문화 지체(오그번)')}
</div>`,'미시~시간체계 5개 | 기능론=안정 | 갈등론=변동 | 상호작용론=의미','5/6'),
wrap(6,'BONUS · 오답 함정','헷갈리는 문장 10선, 틀림! → 정답',`<div class=w><div class=q><div class=x>✗ <s>프로이트는 사회적 관계 중심의 평생 발달을 강조했다</s></div><div class=o>✓ 사회적 관계·평생 발달은 에릭슨, 프로이트는 리비도와 아동기</div></div><div class=q><div class=x>✗ <s>피아제의 보존개념은 전조작기에 완성된다</s></div><div class=o>✓ 보존은 구체적 조작기(7~11세), 전조작기는 자아중심성</div></div><div class=q><div class=x>✗ <s>동화는 기존 도식을 수정하는 것이다</s></div><div class=o>✓ 동화=기존 틀로 흡수, 조절=틀 수정</div></div><div class=q><div class=x>✗ <s>부적강화는 처벌과 같은 개념이다</s></div><div class=o>✓ 부적강화=혐오자극 제거로 행동 증가 / 처벌=행동 감소</div></div><div class=q><div class=x>✗ <s>에릭슨의 청소년기 과업은 친밀감 대 고립이다</s></div><div class=o>✓ 청소년기=정체감 대 역할혼미, 친밀감 대 고립은 성인 초기</div></div><div class=q><div class=x>✗ <s>콜버그의 후인습 수준은 처벌 회피가 동기이다</s></div><div class=o>✓ 처벌 회피는 전인습, 후인습=사회계약·보편적 윤리</div></div><div class=q><div class=x>✗ <s>활동이론은 노인의 사회적 철회가 자연스럽다고 본다</s></div><div class=o>✓ 철회는 이탈이론, 활동이론=활동 유지가 만족</div></div><div class=q><div class=x>✗ <s>유동성 지능은 노년기까지 계속 증가한다</s></div><div class=o>✓ 결정성 지능이 유지·증가, 유동성 지능은 청년기 이후 감소</div></div><div class=q><div class=x>✗ <s>터너 증후군은 XXY 염색체를 가진다</s></div><div class=o>✓ 터너=XO(여성), 클라인펠터=XXY(남성)</div></div><div class=q><div class=x>✗ <s>매슬로 욕구의 최상위는 안전 욕구이다</s></div><div class=o>✓ 최상위는 자아실현 (생리→안전→소속·애정→존경→자아실현)</div></div></div>`,'이론가 이름 · 단계 순서 · 단계 연령 · 개념 정의(동화/조절), 이 4가지를 바꾼다','6/6')
];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(let i=0;i<6;i++){
  fs.writeFileSync(`hbse${i+1}.html`,cards[i]);
  await p.goto('file://'+process.cwd()+`/hbse${i+1}.html`);
  await p.waitForTimeout(400);
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(i+1,'scrollHeight',h);
  await p.screenshot({path:`hbse${i+1}.png`});
 }
 await b.close();
})();
