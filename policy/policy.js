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
<div class=top><span>사회복지사 1급 | 사회복지정책론</span><span class=pg>${i} / 6</span></div>
<div class=part><b>${part}</b><h1>${title}</h1></div>
${body}
<div class=tip><small>🧠 시험 직전 암기</small>${tip}</div>
<div class=foot>핵심 정리 ${sub}</div></body></html>`;

const cards=[
wrap(1,'PART 1 · 개념과 가치','정책 개념 · 가치 · 이념',`<div class=list>
${row('1','티트머스 3모형','<mark>잔여적</mark>(시장·가족 실패 시) · <mark>산업적 업적수행</mark>(기여·성과 비례) · <mark>제도적 재분배</mark>(보편적 욕구)')}
${row('2','윌렌스키·르보','<mark>잔여적 vs 제도적</mark> 2분법 (산업화가 진행될수록 제도적 복지)')}
${row('3','평등의 유형','수평적 = <mark>같은 조건 같은 대우</mark> / 수직적 = <mark>다른 조건 다른 대우</mark> · 결과·기회·비례적 평등')}
${row('4','효율','<mark>파레토 효율</mark>: 누구도 손해 없이는 더 개선 불가 · 배분적 효율 vs 생산적 효율')}
${row('5','자유','소극적 자유(간섭 없음, 신자유주의·하이에크) vs 적극적 자유(능력·기회, 사회권)')}
${row('6','롤스 정의론','<mark>무지의 베일</mark> · 1원칙 평등한 자유 · 2원칙 <mark>차등의 원칙</mark>(최소수혜자 최대이익) + 기회균등')}
${row('7','보편주의 vs 선별주의','보편: 인구학적 기준, 낙인 적음 / 선별: <mark>자산조사</mark>, 표적 효율 · 낙인·누락')}
${row('8','복지다원주의','국가·시장·가족·자원(비공식) 부문의 혼합 = 복지혼합')}
${row('9','이념','신자유주의(최소국가) · 페이비언(점진적) · 마르크스주의 · 제3의 길(기든스, 사회투자)')}
</div>`,'티트머스=3모형 | 윌렌스키·르보=2모형 | 롤스=차등원칙 | 파레토=손해 없는 개선','1/6'),
wrap(2,'PART 2 · 서구 복지국가 발달','구빈법에서 베버리지까지',`<div class=list>
${row('1','엘리자베스 구빈법(1601)','빈민 3분류: 노동능력 빈민 · 노동무능력 빈민 · 요보호 아동 · 교구 책임')}
${row('2','정주법(1662)','빈민의 <mark>거주 이전 제한</mark> (교구 간 이동 억제)')}
${row('3','작업장 테스트법(1722) · 길버트법(1782)','작업장 입소 조건 구호 → 길버트법은 <mark>원외구호 허용</mark>')}
${row('4','스핀햄랜드법(1795)','빵 가격·가족 수에 따른 <mark>임금 보조</mark> → 저임금 고착')}
${row('5','신구빈법(1834)','<mark>열등처우 원칙</mark> · 작업장 활용 · 전국 통일 행정 · 원외구호 제한')}
${row('6','비스마르크 사회보험','질병(1883) → 산재(1884) → 노령·폐질(1889), <mark>채찍과 당근</mark>')}
${row('7','베버리지 보고서(1942)','<mark>5대 악</mark> 궁핍·질병·무지·불결·나태 · 국민최저선 · <mark>균일 기여·균일 급여</mark>')}
${row('8','미국 사회보장법(1935)','뉴딜 정책의 산물, 노령·실업보험 + 공공부조')}
${row('9','복지국가 위기','1970년대 오일쇼크·재정위기 → 신자유주의(대처·레이건) → 제3의 길(블레어)')}
</div>`,'1601 구빈법 → 1662 정주법 → 1782 길버트법 → 1795 스핀햄랜드 → 1834 신구빈법','2/6'),
wrap(3,'PART 3 · 복지국가 이론','복지국가 유형 · 이론 · 한국의 발달',`<div class=list>
${row('1','에스핑앤더슨 3유형','<mark>자유주의</mark>(미국, 탈상품화↓) · <mark>보수주의</mark>(독일, 지위 유지) · <mark>사민주의</mark>(스웨덴, 탈상품화↑)')}
${row('2','탈상품화','시장 참여 없이도 생활을 유지할 수 있는 정도 → <mark>사민주의가 가장 높음</mark>')}
${row('3','산업화론(수렴이론)','산업화 → 욕구 증가 → 복지 확대 (정치·이념과 무관)')}
${row('4','사회민주주의론','<mark>노동자 계급의 권력자원</mark>(노조·좌파정당)이 강할수록 복지 확대')}
${row('5','독점자본주의론','자본축적·정당성 유지를 위한 국가의 복지 (마르크스주의)')}
${row('6','이익집단·국가중심·확산','이익집단 압력 / 관료·국가 구조 중시 / 국가 간 모방·학습(확산)')}
${row('7','한국의 발달 ①','공무원연금(1960) → 군인연금(1963) → <mark>산재보험(1964)</mark>')}
${row('8','한국의 발달 ②','의료보험(1977) → 국민연금(1988) → 고용보험(1995)')}
${row('9','한국의 발달 ③','국민기초생활보장(2000) → 노인장기요양(2008) → 기초연금(2014) → 아동수당(2018)')}
</div>`,'탈상품화 최고=사민주의 | 한국 사회보험 순서: 산재 → 의료 → 연금 → 고용','3/6'),
wrap(4,'PART 4 · 급여 · 재원 · 전달체계','길버트&스펙트 4차원',`<div class=list>
${row('1','분석틀','<mark>할당 · 급여 · 전달 · 재정</mark> (길버트&스펙트)')}
${row('2','할당 원칙','귀속적 욕구(인구학적) · 보상 · 진단적 구분 · <mark>자산조사</mark>')}
${row('3','현금급여','<mark>선택권↑</mark>·낙인↓·행정비용↓ / 용도 외 사용 우려')}
${row('4','현물·증서(바우처)','현물: 목적 달성·규모의 경제, 선택↓ / <mark>바우처</mark>: 용도 통제 + 선택권')}
${row('5','조세','<mark>누진세</mark>(소득↑ 세율↑) 재분배 효과↑ · 역진세 · 조세지출(EITC)')}
${row('6','사회보험료','기여에 따른 권리성 · 소득 상한선이 있으면 <mark>역진적</mark>일 수 있음')}
${row('7','이용료·기부금','이용료: 남용 방지, 형평성↓ / 기부금: 불안정, 자발성')}
${row('8','전달체계 원칙','전문성·적절성·포괄성·통합성·지속성·책임성·접근성')}
${row('9','공공 vs 민간','공공: 책임성·형평 / 민간: 효율·다양성, 위탁 시 <mark>크림 스키밍</mark> 우려')}
</div>`,'할당·급여·전달·재정 | 현금=선택 | 바우처=통제+선택 | 누진세=재분배','4/6'),
wrap(5,'PART 5 · 소득 · 의료보장','빈곤 · 연금 · 의료',`<div class=list>
${row('1','소득보장 3유형','사회보험(기여·권리) / 공공부조(<mark>자산조사</mark>·조세) / 사회수당(무기여·무자산조사)')}
${row('2','절대적 빈곤','라운트리 <mark>전물량방식</mark> · 엥겔(반물량)방식 / 상대적 빈곤: 타운젠드, 중위소득 50%')}
${row('3','불평등 지표','<mark>지니계수</mark> 0~1(클수록 불평등) · 로렌츠 곡선 · 5분위 배율 · 빈곤율 · 빈곤갭')}
${row('4','연금 재정 방식','<mark>부과방식</mark>: 세대 간 재분배, 인구 노령화에 취약 / <mark>적립방식</mark>: 세대 내, 인플레 취약')}
${row('5','연금 급여 방식','확정급여 DB(급여 확정) vs 확정기여 DC(<mark>운용 위험 = 가입자</mark>) · 소득대체율')}
${row('6','의료보장 유형','NHS(조세, 영국) · 사회보험(독일·한국) · 민간보험(미국)')}
${row('7','의료 시장 문제','<mark>도덕적 해이 · 역선택</mark> → 본인부담(정률·정액)으로 통제')}
${row('8','진료비 지불제도','<mark>행위별</mark>(과잉진료) · <mark>포괄수가제</mark>(진료비 억제) · 인두제 · 총액계약제')}
</div>`,'지니계수 클수록 불평등 | DC=가입자 위험 | 행위별=과잉진료 | 포괄수가=억제','5/6'),
wrap(6,'BONUS · 오답 함정','헷갈리는 문장 10선, 틀림! → 정답',`<div class=w><div class=q><div class=x>✗ <s>티트머스 모형은 2가지</s></div><div class=o>✓ 티트머스 3모형 / 윌렌스키·르보가 2모형</div></div><div class=q><div class=x>✗ <s>파레토 효율은 최대 다수의 최대 행복</s></div><div class=o>✓ 누구도 손해 없이는 개선 불가 (최대 행복은 공리주의)</div></div><div class=q><div class=x>✗ <s>롤스 차등원칙은 가장 부유한 계층 이익 극대화</s></div><div class=o>✓ 최소수혜자의 이익 극대화</div></div><div class=q><div class=x>✗ <s>신구빈법(1834)은 원외구호를 확대했다</s></div><div class=o>✓ 열등처우 원칙, 작업장 활용, 원외구호 제한</div></div><div class=q><div class=x>✗ <s>베버리지는 소득비례 기여·급여를 제안했다</s></div><div class=o>✓ 균일 기여 · 균일 급여, 국민최저선</div></div><div class=q><div class=x>✗ <s>탈상품화는 자유주의 복지국가가 가장 높다</s></div><div class=o>✓ 사민주의가 가장 높음, 자유주의는 낮음</div></div><div class=q><div class=x>✗ <s>지니계수가 클수록 소득이 평등하다</s></div><div class=o>✓ 클수록 불평등 (0=완전평등, 1=완전불평등)</div></div><div class=q><div class=x>✗ <s>현금급여는 용도 통제가 가장 쉽다</s></div><div class=o>✓ 현물·바우처가 용도 통제에 유리, 현금은 선택권</div></div><div class=q><div class=x>✗ <s>확정기여형(DC)의 운용 위험은 사용자 부담</s></div><div class=o>✓ 운용 위험은 가입자 부담</div></div><div class=q><div class=x>✗ <s>행위별수가제는 진료비를 억제한다</s></div><div class=o>✓ 과잉진료 우려, 억제는 포괄수가제</div></div></div>`,'모형 수 · 숫자(연도) · 방향(클수록·높을수록) · 주체(가입자/사용자), 이 4가지를 바꾼다','6/6')
];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(let i=0;i<6;i++){
  fs.writeFileSync(`policy${i+1}.html`,cards[i]);
  await p.goto('file://'+process.cwd()+`/policy${i+1}.html`);
  await p.waitForTimeout(400);
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(i+1,'scrollHeight',h);
  await p.screenshot({path:`policy${i+1}.png`});
 }
 await b.close();
})();
