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
<div class=top><span>사회복지사 1급 | 사회복지법제론</span><span class=pg>${i} / 6</span></div>
<div class=part><b>${part}</b><h1>${title}</h1></div>
${body}
<div class=tip><small>🧠 시험 직전 암기</small>${tip}</div>
<div class=foot>빈출 핵심 50선 ${sub}</div></body></html>`;

const cards=[
wrap(1,'PART 1 · 1~12번','총론 · 사회보장기본법 · 사회복지사업법',`<div class=list>
${row('1','성문법 효력','헌법 → 법률 → 명령 → 자치법규. <mark>상위법·신법·특별법</mark> 우선 (특별법이 대통령령보다 항상 우선은 아님)')}
${row('2','시민권 발달(마셜)','18세기 시민권 → 19세기 정치권 → 20세기 사회권')}
${row('3','생존권','헌법상 인간다운 생활을 할 권리, <mark>사회권적 기본권</mark>')}
${row('4','시민법의 수정','소유권 절대→상대 / 계약자유→공정 / 과실책임→<mark>무과실책임</mark>')}
${row('5','사회보장 3대 체계','사회보험 · 공공부조 · 사회서비스')}
${row('6','사회보장기본계획','복지부장관 수립 → 위원회 심의 → <mark>5년마다</mark>')}
${row('7','사회보장위원회','<mark>국무총리 소속</mark>, 위원장은 국무총리')}
${row('8','사회복지사 자격취소','거짓·부정 취득, 자격증 대여·양도 시 취소 · 피성년후견인 등 결격')}
${row('9','사회복지법인','설립 <mark>시·도지사 허가</mark> / 정관변경 인가(경미한 사항 신고)')}
${row('10','시설 설치·평가','설치 <mark>신고(시장·군수·구청장)</mark> / 평가 <mark>3년마다</mark>')}
${row('11','지역사회보장계획','시·도, 시·군·구 단위 + 지역사회보장협의체')}
${row('12','사회복지사 처우','처우개선위원회 · 인권침해 신고·조치 의무')}
</div>`,'법인 = 허가 · 시설 = 신고 · 기본계획 = 5년','1/6'),

wrap(2,'PART 2 · 13~21번','5대 사회보험법 핵심 포인트',`<div class=list>
${row('13','국민연금','<mark>18세 이상 60세 미만</mark> 국민이 원칙. 노령·장애·유족연금, 반환일시금, 사망일시금')}
${row('14','연금 수급권 보호','<mark>양도·압류·담보 제공 불가</mark>, 연금액은 물가변동률로 조정')}
${row('15','국민건강보험','보험자 = 건보공단. 직장·지역가입자, 보험료 부과·징수와 급여 구분')}
${row('16','장기요양 대상·등급','<mark>65세 이상</mark> 또는 노인성 질병 65세 미만 · 6개월 이상 · 1~5등급·인지지원등급')}
${row('17','장기요양 급여','재가급여 · 시설급여 · 특별현금급여 → <mark>재가급여 우선</mark>')}
${row('18','고용보험 3대 사업','고용안정 · 직업능력개발 · 실업급여(육아휴직급여 등 모성보호)')}
${row('19','산재보험','업무상 재해 보상 · <mark>보험료 사업주 전액 부담</mark>')}
${row('20','보험자(수행기관)','연금→<mark>국민연금공단</mark> / 건강·장기요양→<mark>건보공단</mark> / 고용·산재→<mark>근로복지공단</mark>')}
${row('21','권리구제','원칙적으로 처분 안 날부터 <mark>90일 이내</mark> · 이의신청/심사청구 → 재심사청구')}
</div>`,'연금=연금공단 | 건강·장기요양=건보공단 | 고용·산재=근로복지공단 | 권리구제=90일','2/6'),

wrap(3,'PART 3 · 22~28번','공공부조 · 소득보장 개별법',`<div class=list>
${row('22','국민기초생활보장법','7대 급여: 생계·주거·의료·교육·해산·장제·자활 · 이의신청 <mark>90일</mark> · 신청주의(직권 가능)')}
${row('23','중위소득(4인)','6,929,885원 · 생계 32% · 의료 40% · 주거 48% · 교육 50%<br>생계급여액 = <mark>선정기준액 − 소득인정액</mark>')}
${row('24','의료급여','1종: 근로무능력가구 등 / 2종: 1종 외 · 보장기관 시장·군수·구청장')}
${row('25','긴급복지지원법','<mark>선지원 후처리</mark> · 단기지원 · 타법 우선 · 긴급지원심의위원회 사후 심사')}
${row('26','기초연금','<mark>65세 이상</mark>, 소득인정액 ≤ 선정기준액 · 국민연금과 구분')}
${row('27','장애인연금 vs 장애수당','연금: 18세 이상 <mark>중증</mark>(기초+부가급여) / 수당: 경증 · 18세 미만은 장애아동수당')}
${row('28','아동수당','2026 <mark>9세 미만</mark> → 2027 10세 미만 → 2030 13세 미만')}
</div>`,'기초생활=7대 급여 | 긴급복지=선지원 후처리 | 기초연금=65세 | 장애인연금=중증','3/6'),

wrap(4,'PART 4 · 29~41번','아동 · 가족 · 노인 · 장애인 · 정신건강',`<div class=list>
<div class=row><div class=grp style="background:#e0932b">아동<br>29~31</div><div class=d><b>아동</b>=<mark>18세 미만</mark> · 학대 신고의무자는 의심 시 <mark>즉시 신고</mark> · 영유아=<mark>6세 미만</mark> 취학 전 · 어린이집 7종</div></div>
<div class=row><div class=grp style="background:#c2486b">가족<br>32~34</div><div class=d>한부모 아동 18세 미만(취학 중 22세 미만) · 청소년 한부모=<mark>24세 이하</mark> · 다문화=국적만으로 판단 안 함 · 가정폭력=피해자 보호 + 가해자 처벌 구분</div></div>
<div class=row><div class=grp style="background:#3b9a5a">노인<br>35~36</div><div class=d>노인주거복지시설 vs 노인의료복지시설 구분 · 학대는 누구든 신고 가능, 신고의무자는 <mark>즉시 신고</mark> · 노인보호전문기관=상담·보호·예방교육</div></div>
<div class=row><div class=grp style="background:#3a78b8">장애인<br>37~39</div><div class=d>거주·지역사회재활·직업재활·의료재활시설 · 자립생활지원센터 · 활동지원급여=<mark>활동보조·방문목욕·방문간호</mark> · 교육권·고용지원 법률 구분</div></div>
<div class=row><div class=grp style="background:#7a56b0">정신<br>40~41</div><div class=d>입원 5유형: 자의·동의·보호의무자·행정·응급 · <mark>응급입원 3일 이내</mark> · 인권보호·최소 제한 원칙</div></div>
</div>`,'아동 18세 미만 | 영유아 6세 미만 | 청소년 한부모 24세 이하 | 응급입원 3일','4/6'),

wrap(5,'PART 5 · 42~50번','자원봉사 · 모금 · 근로 · 의료 · 권리구제',`<div class=list>
${row('42','자원봉사활동기본법','국가 기본계획 <mark>5년마다</mark> 수립 · 센터는 국가·지자체 설치')}
${row('43','사회복지공동모금회법','모금·배분의 공정성·투명성 · 복지부장관 지도·감독')}
${row('44','근로기준법','근로자 판단은 명칭보다 <mark>실질</mark>(지휘·감독, 근무시간·장소)')}
${row('45','최저임금법','최저임금 미만 약정은 <mark>그 부분 무효</mark>')}
${row('46','응급의료법','정당한 사유 없이 응급의료 <mark>거부·기피 금지</mark>')}
${row('47','감염병예방법','신고·역학조사·격리 · 기본권 제한은 <mark>최소 범위</mark>')}
${row('48','국민보호·공공책임','인간다운 생활과 사회권 보장')}
${row('49','행정심판 vs 행정소송','심판=행정기관 / 소송=법원 · 개별법상 이의신청·심사청구와 단계 구분')}
<table>
<tr><td>법인·시설</td><td>법인=<mark>시·도지사 허가</mark> / 시설=<mark>시장·군수·구청장 신고</mark></td></tr>
<tr><td>주기</td><td>사회보장기본계획·자원봉사 기본계획 = <mark>5년</mark></td></tr>
<tr><td>기간·연령</td><td>권리구제 <mark>90일</mark> / 아동 <mark>18세 미만</mark> / 노인 <mark>65세 이상</mark></td></tr>
</table>
</div>`,'국무총리 소속 · 5년 계획 · 90일 권리구제 · 18세 미만 아동 · 65세 이상 노인','5/6'),
wrap(6,'BONUS · 오답 함정','헷갈리는 문장 10선, 틀림! → 정답',`<div class=w><div class=q><div class=x>✗ <s>특별법은 대통령령보다 항상 우선한다</s></div><div class=o>✓ 효력은 헌법→법률→명령→자치법규. 항상 우선은 아님</div></div><div class=q><div class=x>✗ <s>사회보장위원회는 보건복지부장관 소속이다</s></div><div class=o>✓ 국무총리 소속 (위원장 = 국무총리)</div></div><div class=q><div class=x>✗ <s>사회복지법인 설립은 신고, 시설 설치는 허가</s></div><div class=o>✓ 법인 = 시·도지사 허가 / 시설 = 시장·군수·구청장 신고</div></div><div class=q><div class=x>✗ <s>국민연금 가입 대상은 18세 이상 65세 미만</s></div><div class=o>✓ 18세 이상 60세 미만 (65세는 노인·기초연금 기준)</div></div><div class=q><div class=x>✗ <s>산재보험료는 사업주와 근로자가 나눠 낸다</s></div><div class=o>✓ 사업주가 전액 부담</div></div><div class=q><div class=x>✗ <s>국민연금 심사청구는 처분일부터 60일 이내</s></div><div class=o>✓ 원칙적으로 처분 안 날부터 90일 이내</div></div><div class=q><div class=x>✗ <s>장애인연금은 경증장애인까지 지급한다</s></div><div class=o>✓ 18세 이상 중증장애인 (경증 중 일부는 장애수당)</div></div><div class=q><div class=x>✗ <s>긴급복지는 심사 후 지원, 이후 현장 확인</s></div><div class=o>✓ 선지원 후처리, 심의는 사후</div></div><div class=q><div class=x>✗ <s>최저임금 미만 약정은 근로계약 전체가 무효</s></div><div class=o>✓ 그 부분만 무효 (최저임금액으로 간주)</div></div><div class=q><div class=x>✗ <s>응급입원은 7일 이내, 아동은 20세 미만</s></div><div class=o>✓ 응급입원 3일 이내 / 아동 18세 미만 / 청소년 한부모 24세 이하</div></div></div>`,'소속·허가/신고·연령·기간, 이 4가지만 바꿔 놓는 오답이 가장 많다','6/6')
];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(let i=0;i<6;i++){
  fs.writeFileSync(`card${i+1}.html`,cards[i]);
  await p.goto('file://'+process.cwd()+`/card${i+1}.html`);
  await p.waitForTimeout(400);
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(i+1,'scrollHeight',h);
  await p.screenshot({path:`card${i+1}.png`});
 }
 await b.close();
})();
