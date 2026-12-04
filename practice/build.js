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
<div class=top><span>사회복지사 1급 | 사회복지실천론</span><span class=pg>${i} / 6</span></div>
<div class=part><b>${part}</b><h1>${title}</h1></div>
${body}
<div class=tip><small>🧠 시험 직전 암기</small>${tip}</div>
<div class=foot>핵심 정리 ${sub}</div></body></html>`;

const cards=[
wrap(1,'PART 1 · 개념과 역사','실천 개념 · 역사 · 전문직 · 역할',`<div class=list>
${row('1','실천의 초점','<mark>환경 속의 인간</mark>(PIE): 개인과 환경의 상호작용, 사회적 기능 향상')}
${row('2','자선조직협회(COS)','1869 영국 · <mark>우애방문원</mark> · 빈곤은 개인 책임 · 개별사회사업의 기원')}
${row('3','인보관운동','1884 토인비홀 · 1889 헐하우스(제인 애덤스) · <mark>환경 개선·사회개혁</mark> · 집단·지역사회 사업 기원')}
${row('4','리치몬드','『사회진단』(1917) · 과학적 자선 · 개별사회사업 체계화')}
${row('5','플렉스너(1915)','"사회사업은 전문직이 아니다" 비판 → 전문성 강화 계기')}
${row('6','그린우드 전문직 속성','체계적 이론 · 전문적 권위 · 공동체 승인 · 윤리강령 · 전문직 문화')}
${row('7','사회복지사 역할','중개자 · 옹호자 · 조정자 · 교육자 · 중재자 · 사례관리자 · 촉진자')}
${row('8','핵심 가치','인간 존엄성 · 사회정의 · 자기결정 · 비밀보장 · 개별화')}
</div>`,'COS=개인 책임·우애방문 | 인보관=환경·사회개혁 | 리치몬드=사회진단','1/6'),
wrap(2,'PART 2 · 윤리','윤리강령 · 윤리적 딜레마',`<div class=list>
${row('1','윤리강령 핵심가치','<mark>인간 존엄성 · 사회정의</mark> (한국사회복지사협회 윤리강령)')}
${row('2','윤리강령의 기능','행동 지침 · 클라이언트 보호 · 전문직 자율 규제 · 책임성')}
${row('3','윤리원칙 심사표(로웬버그·돌고프)','<mark>① 생명보호</mark> ② 평등 ③ 자율·자유 ④ 최소 손실 ⑤ 삶의 질 ⑥ 사생활·비밀보장 ⑦ 진실·완전공개')}
${row('4','비밀보장의 한계','자해·타해 위험 · <mark>아동학대 신고의무</mark> · 법적 요구 · 팀 접근 시 필요한 범위 공유')}
${row('5','자기결정권','존중이 원칙이나 <mark>자타 위해·법 위반·판단력 부족</mark> 시 제한 가능')}
${row('6','사전 동의','서비스 목적·절차·위험·비밀보장의 한계를 설명한 뒤 자발적 동의')}
${row('7','온정적 간섭주의','클라이언트 의사에 반한 개입 → 위기·비자발 상황에 한정, 최소화')}
${row('8','이중관계','클라이언트와 사적·금전 관계 금지 · 이해 충돌 회피')}
${row('9','윤리적 딜레마','두 가치·의무가 충돌 → 윤리강령·법·슈퍼비전·윤리위원회 활용')}
</div>`,'윤리 우선순위 1순위=생명보호 | 비밀보장은 절대적이 아니다','2/6'),
wrap(3,'PART 3 · 이론과 모델','체계 관점 · 개인 실천모델',`<div class=list>
${row('1','일반체계이론','경계 · 항상성 · 엔트로피 · 시너지 · 투입-전환-산출-피드백')}
${row('2','생태체계 관점','저먼·기터만 <mark>생활모델</mark>: 적합성·적응·스트레스·대처 / 브론펜브레너: 미시·중간·외·거시·시간체계')}
${row('3','강점·임파워먼트','병리 대신 <mark>강점·자원</mark> · 클라이언트와 협력 · 권한 부여')}
${row('4','심리사회모델','홀리스 · <mark>상황 속의 인간</mark> · 진단주의 · 지지·직접 영향')}
${row('5','과제중심모델','<mark>단기·구조화</mark> · 클라이언트가 인식한 문제 · 과제 수행(8~12회기)')}
${row('6','해결중심모델','문제보다 <mark>해결</mark> · 기적·예외·척도·대처 질문')}
${row('7','인지행동모델','엘리스 <mark>ABC</mark> · 비합리적 신념 논박 / 벡 인지 왜곡 수정')}
${row('8','위기개입모델','단기(약 6주 이내) · 균형 회복 · 현재 문제 초점')}
${row('9','클라이언트중심','로저스 · <mark>진실성·공감·무조건적 존중</mark>')}
</div>`,'과제중심=단기 | 해결중심=예외·기적 질문 | 로저스=진실성·공감·존중','3/6'),
wrap(4,'PART 4 · 과정과 기술','실천 과정 · 면접 · 사정 · 평가',`<div class=list>
${row('1','실천 과정','<mark>접수 → 자료수집·사정 → 계획·계약 → 개입 → 평가 → 종결</mark>')}
${row('2','접수(초기)','문제 확인 · 서비스 적격성 판단 · 라포 형성 · 의뢰')}
${row('3','사정','문제·욕구·<mark>강점</mark>·환경 파악 · 계속되는 과정 · 클라이언트 참여')}
${row('4','사정 도구','<mark>가계도</mark>(3세대 이상 가족구조) · <mark>생태도</mark>(환경과의 관계) · 소시오그램 · 사회관계망표')}
${row('5','면접 질문','개방형(정보 확대) vs 폐쇄형(단답) · 이중·유도·<mark>왜 질문</mark> 지양')}
${row('6','면접 기술','경청 · 공감 · 재진술 · 명료화 · 요약 · 초점화 · 직면 · 해석')}
${row('7','평가','과정평가 · 결과평가 · <mark>단일사례설계</mark>(기초선 A, 개입 B: AB·ABAB)')}
${row('8','종결','계획적 종결 · 감정 다루기 · 성과 유지 · <mark>사후관리</mark>')}
${row('9','기록','과정기록(상세·교육용) · 요약기록 · 문제중심기록(SOAP)')}
</div>`,'접수 → 사정 → 계획 → 개입 → 평가 → 종결 | 가계도=가족, 생태도=환경','4/6'),
wrap(5,'PART 5 · 가족 · 집단 · 사례관리','가족치료 · 집단 · 사례관리',`<div class=list>
${row('1','보웬 가족치료','<mark>다세대</mark> · 자아분화 · 삼각관계 · 가계도')}
${row('2','구조적(미누친)','<mark>경계·하위체계</mark> · 합류 · 재구조화')}
${row('3','경험적(사티어)','의사소통 5유형: 회유·비난·초이성·산만·<mark>일치형</mark>(목표)')}
${row('4','전략적·해결중심','헤일리 전략적: 역설적 지시 / 해결중심: 예외·기적질문')}
${row('5','집단 유형','치료집단(지지·교육·성장·치료·사회화) vs <mark>과업집단</mark>(위원회·팀·이사회)')}
${row('6','집단 발달','준비 → 초기(오리엔테이션) → 중간 → <mark>종결</mark> · 개방집단은 수시 가입')}
${row('7','얄롬 치료요인','희망 고취 · 보편성 · 정보 전달 · 이타심 · <mark>응집력</mark> · 정화 · 모방 · 실존적 요인')}
${row('8','집단 실천모델','사회목표모델(사회변화·민주시민) · 치료모델 · 상호작용모델')}
${row('9','사례관리','<mark>접수 → 사정 → 계획 → 실행·점검 → 평가</mark> · 연계·조정·옹호')}
</div>`,'보웬=다세대 | 미누친=구조·경계 | 사티어=일치형 | 사례관리=서비스 통합','5/6'),
wrap(6,'BONUS · 오답 함정','헷갈리는 문장 10선, 틀림! → 정답',`<div class=w><div class=q><div class=x>✗ <s>인보관운동은 빈곤을 개인 책임으로 보았다</s></div><div class=o>✓ 개인 책임으로 본 것은 COS(자선조직협회), 인보관은 환경 개선</div></div><div class=q><div class=x>✗ <s>윤리원칙 심사표의 1순위는 자율과 자유</s></div><div class=o>✓ 1순위는 생명보호 (자율·자유는 3순위)</div></div><div class=q><div class=x>✗ <s>비밀보장은 어떤 경우에도 절대적이다</s></div><div class=o>✓ 자해·타해 위험, 아동학대 신고의무 등은 예외</div></div><div class=q><div class=x>✗ <s>가계도는 클라이언트와 환경의 관계를 보여준다</s></div><div class=o>✓ 가계도=가족 3세대 구조 / 환경과의 관계는 생태도</div></div><div class=q><div class=x>✗ <s>과제중심모델은 장기·심층 치료 모델이다</s></div><div class=o>✓ 단기·구조화 모델 (약 8~12회기)</div></div><div class=q><div class=x>✗ <s>해결중심모델은 문제의 원인 분석을 우선한다</s></div><div class=o>✓ 문제보다 해결 구축, 예외·기적질문</div></div><div class=q><div class=x>✗ <s>구조적 가족치료의 대표는 보웬이다</s></div><div class=o>✓ 구조적=미누친, 보웬=다세대 가족치료</div></div><div class=q><div class=x>✗ <s>면접에서 폐쇄형 질문이 정보를 확장시킨다</s></div><div class=o>✓ 정보 확장은 개방형 질문, 폐쇄형은 단답</div></div><div class=q><div class=x>✗ <s>개방집단은 새 구성원이 들어올 수 없다</s></div><div class=o>✓ 신규 가입 불가는 폐쇄집단, 개방집단은 수시 가입</div></div><div class=q><div class=x>✗ <s>실천 과정은 접수 → 개입 → 사정 → 평가</s></div><div class=o>✓ 접수 → 사정 → 계획 → 개입 → 평가 → 종결</div></div></div>`,'인물(COS/인보관) · 순서(생명보호 1순위) · 도구(가계도/생태도) · 모델 이름, 이 4가지를 바꾼다','6/6')
];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(let i=0;i<6;i++){
  fs.writeFileSync(`practice${i+1}.html`,cards[i]);
  await p.goto('file://'+process.cwd()+`/practice${i+1}.html`);
  await p.waitForTimeout(400);
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(i+1,'scrollHeight',h);
  await p.screenshot({path:`practice${i+1}.png`});
 }
 await b.close();
})();
