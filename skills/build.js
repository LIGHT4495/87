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
<div class=top><span>사회복지사 1급 | 사회복지실천기술론</span><span class=pg>${i} / 6</span></div>
<div class=part><b>${part}</b><h1>${title}</h1></div>
${body}
<div class=tip><small>🧠 시험 직전 암기</small>${tip}</div>
<div class=foot>핵심 정리 ${sub}</div></body></html>`;

const cards=[
wrap(1,'PART 1 · 관계와 면접','관계 형성 · 의사소통 · 면접 기술',`<div class=list>
${row('1','비에스텍 7원칙','<mark>개별화 · 의도적 감정표현 · 통제된 정서적 관여 · 수용 · 비심판적 태도 · 자기결정 · 비밀보장</mark>')}
${row('2','전문적 관계','목적 지향 · 시간 제한 · 계약 · 클라이언트 중심 · 라포 형성')}
${row('3','전이 vs 역전이','<mark>전이</mark>: 클라이언트 → 사회복지사 감정 / <mark>역전이</mark>: 사회복지사 → 클라이언트 감정')}
${row('4','비자발적 클라이언트','저항은 자연스러운 반응 · 수용·공감·역할 명확화·선택권 제공')}
${row('5','의사소통','언어·비언어 · 이중 메시지 · 일치성')}
${row('6','면접 기술 ①','<mark>재진술 · 반영 · 명료화 · 요약 · 초점화</mark>')}
${row('7','면접 기술 ②','<mark>직면</mark>(모순 지적, 비난 아님) · 해석 · 환기 · 격려 · 침묵 활용')}
${row('8','질문 기술','개방형 · 폐쇄형 · 이중 질문 지양 · 유도 질문 지양 · 왜 질문 주의')}
</div>`,'비에스텍 7원칙 | 전이=클→사 | 역전이=사→클 | 직면≠비난','1/6'),
wrap(2,'PART 2 · 사정과 계획','접수 · 사정 · 목표 · 계약 · 평가',`<div class=list>
${row('1','접수','문제 확인 · 서비스 안내 · 의뢰 · 라포 · 동의서')}
${row('2','자료수집','면접 · 관찰 · 심리검사 · 부수적 정보(가족·타 전문가, 동의 필요)')}
${row('3','사정','다차원(생물·심리·사회) · 강점 · 문제 · 욕구 · 환경')}
${row('4','사정 도구','<mark>가계도</mark>(가족 구조) · <mark>생태도</mark>(환경 관계) · 소시오그램 · 사회관계망표')}
${row('5','목표 설정','구체적 · 측정 가능 · 달성 가능 · 현실적 · 기한 · 클라이언트 참여')}
${row('6','계약','문제 · 목표 · 방법 · 기간 · 역할 · 필요 시 수정 가능')}
${row('7','개입','직접 개입(개별·가족·집단) vs 간접 개입(환경 조정·옹호·자원 연결)')}
${row('8','평가','단일사례설계 · 목표달성척도 · 만족도 조사 · 과정평가')}
${row('9','종결','계획적 종결 · 조기 종결 · 의뢰 · <mark>사후관리</mark>')}
</div>`,'접수 → 사정 → 목표·계약 → 개입 → 평가 → 종결 | 가계도=가족 · 생태도=환경','2/6'),
wrap(3,'PART 3 · 집단과 가족','집단 · 가족 실천 기술',`<div class=list>
${row('1','집단 유형','치료집단(지지·교육·성장·치료·사회화) vs <mark>과업집단</mark>')}
${row('2','집단 사정','의사소통 유형 · 응집력 · 규범 · 역할 · 하위집단 · 소시오그램')}
${row('3','집단 발달(갈란드 등)','친밀 전 단계 → 권력과 통제 → 친밀 → 차별화 → 분리·종결')}
${row('4','집단 기술','참여 유도 · 격려 · 연결 · 갈등 중재 · 규범 설정')}
${row('5','문제 구성원','독점자 · 침묵자 · 희생양 · 하위집단 다루기')}
${row('6','가족 사정','가계도 · 생태도 · 경계 · 규칙 · 의사소통 · 가족 생활주기')}
${row('7','가족치료 기법','<mark>재명명(재규정)</mark> · 재구조화 · 역설적 개입 · 순환질문 · 가족조각')}
${row('8','가족 교육','심리교육 · 부모 훈련 · 의사소통 훈련')}
</div>`,'집단: 치료 vs 과업 | 가족: 재명명 · 재구조화 · 역설적 개입','3/6'),
wrap(4,'PART 4 · 개입 기법','위기 · 인지행동 · 해결중심 · 이야기 · 동기강화',`<div class=list>
${row('1','위기개입','단기 · 현재 문제 · 균형 회복 · 안전 확보 · 자살 위험 직접 질문')}
${row('2','인지행동 기법','<mark>인지 재구성</mark> · 소크라테스식 질문 · 체계적 둔감화 · 이완훈련')}
${row('3','행동수정','토큰경제 · 타임아웃 · 행동계약 · 모델링 · 소거')}
${row('4','해결중심 질문','기적 · 예외 · 척도 · 대처 · 관계성 질문')}
${row('5','이야기치료','화이트·엡스턴 · <mark>문제의 외재화</mark> · 독특한 결과 · 대안 이야기')}
${row('6','동기강화상담','OARS: 열린 질문 · 인정 · 반영 · 요약 · 양가감정 다루기')}
${row('7','임파워먼트','<mark>대화 → 발견 → 발전</mark> · 강점 · 권리 의식')}
${row('8','역할극','행동 연습 · 관점 전환 · 안전한 환경에서 시도')}
</div>`,'인지 재구성=신념 수정 | 행동수정=강화 조작 | 이야기치료=외재화','4/6'),
wrap(5,'PART 5 · 사례관리','사례관리 · 기록 · 슈퍼비전',`<div class=list>
${row('1','사례관리 목적','복합 욕구 · 서비스 연계 · 중복·단절 방지 · 지속성')}
${row('2','사례관리 과정','접수 → 사정 → 계획 → 실행 → 점검 → 평가·종결')}
${row('3','사례관리자 역할','중개자 · 조정자 · 옹호자 · 평가자 · 교육자')}
${row('4','사례회의','통합사례회의 · 슈퍼비전 · 서비스 조정')}
${row('5','옹호','사례(개인) 옹호 vs 대의(집단) 옹호')}
${row('6','의뢰','시기 · 절차 · 동의 · 사후 확인')}
${row('7','기록','과정기록 · 요약기록 · 문제중심기록(<mark>SOAP</mark>) · 비밀 관리')}
${row('8','슈퍼비전','행정적 · 교육적 · 지지적 기능')}
</div>`,'사례관리=연계·조정·옹호·점검 | 기록=SOAP','5/6'),
wrap(6,'BONUS · 오답 함정','헷갈리는 문장 10선, 틀림! → 정답',`<div class=w><div class=q><div class=x>✗ <s>비에스텍 7원칙에는 비밀보장이 포함되지 않는다</s></div><div class=o>✓ 7원칙에 비밀보장 포함 (개별화·의도적 감정표현·통제된 정서적 관여 등)</div></div><div class=q><div class=x>✗ <s>전이는 사회복지사가 클라이언트에게 갖는 감정이다</s></div><div class=o>✓ 전이=클라이언트→사회복지사, 역전이=사회복지사→클라이언트</div></div><div class=q><div class=x>✗ <s>직면은 클라이언트를 비난하는 기법이다</s></div><div class=o>✓ 직면=모순·불일치를 지적하되 비난·공격이 아님</div></div><div class=q><div class=x>✗ <s>비자발적 클라이언트의 저항은 즉시 종결 사유이다</s></div><div class=o>✓ 저항은 자연스러운 반응, 수용과 역할 설명으로 접근</div></div><div class=q><div class=x>✗ <s>가계도는 클라이언트와 환경 체계 간 관계를 나타낸다</s></div><div class=o>✓ 가계도=가족 구조·관계(3세대 이상), 환경 관계는 생태도</div></div><div class=q><div class=x>✗ <s>폐쇄집단은 새 구성원을 수시로 받는다</s></div><div class=o>✓ 수시 가입=개방집단, 폐쇄집단=구성원 고정</div></div><div class=q><div class=x>✗ <s>위기개입은 장기적인 성격 변화를 목표로 한다</s></div><div class=o>✓ 단기·현재 문제 초점·균형 회복</div></div><div class=q><div class=x>✗ <s>인지 재구성은 행동의 결과를 조작하는 기법이다</s></div><div class=o>✓ 인지 재구성=비합리적 신념 수정, 강화 조작은 행동수정</div></div><div class=q><div class=x>✗ <s>이야기치료의 핵심은 문제를 내면화하는 것이다</s></div><div class=o>✓ 문제의 외재화 (사람과 문제를 분리)</div></div><div class=q><div class=x>✗ <s>사례관리는 하나의 서비스만 직접 제공하는 것이 원칙이다</s></div><div class=o>✓ 복합 욕구를 연계·조정·옹호로 통합 지원</div></div></div>`,'전이/역전이 방향 · 도구(가계도/생태도) · 집단 유형(개방/폐쇄) · 기법 이름, 이 4가지를 바꾼다','6/6')
];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(let i=0;i<6;i++){
  fs.writeFileSync(`skills${i+1}.html`,cards[i]);
  await p.goto('file://'+process.cwd()+`/skills${i+1}.html`);
  await p.waitForTimeout(400);
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(i+1,'scrollHeight',h);
  await p.screenshot({path:`skills${i+1}.png`});
 }
 await b.close();
})();
