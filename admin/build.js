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
<div class=top><span>사회복지사 1급 | 사회복지행정론</span><span class=pg>${i} / 6</span></div>
<div class=part><b>${part}</b><h1>${title}</h1></div>
${body}
<div class=tip><small>🧠 시험 직전 암기</small>${tip}</div>
<div class=foot>핵심 정리 ${sub}</div></body></html>`;

const cards=[
wrap(1,'PART 1 · 이론과 동기','조직이론 · 동기 · 리더십',`<div class=list>
${row('1','사회복지행정','인간봉사조직의 목표 달성을 위한 <mark>관리·서비스 전달</mark> 과정')}
${row('2','인간봉사조직 특성','도덕적 가치 개입 · 대상이 인간 · 모호한 목표 · 환경 의존 · 효과성 측정 곤란')}
${row('3','과학적 관리론','<mark>테일러</mark> · 시간·동작 연구 · 분업 · 능률')}
${row('4','관료제','<mark>베버</mark> · 분업 · 위계 · 규칙·절차 · 비인격성 · 문서화')}
${row('5','인간관계론','<mark>메이요</mark> · 호손 실험 · 비공식 조직 · 사기')}
${row('6','체계·상황 이론','체계: 투입-전환-산출-피드백 / 상황: 환경에 따라 최선의 방법이 다름')}
${row('7','동기이론','매슬로 · 허츠버그(위생요인·동기요인) · 맥그리거 X·Y · 애덤스 공정성 · 브룸 기대')}
${row('8','허츠버그','<mark>위생요인</mark>(임금·작업조건): 불만 예방 / <mark>동기요인</mark>(성취·인정·성장): 만족 유발')}
${row('9','리더십','특성론 → 행동론 → 상황론(피들러·허시&블랜차드) · 변혁적 vs 거래적')}
</div>`,'테일러=능률 | 메이요=인간관계 | 허츠버그: 임금=위생요인','1/6'),
wrap(2,'PART 2 · 기획과 의사결정','구조 · 의사결정 · 기획 기법',`<div class=list>
${row('1','조직 구조','공식·비공식 · 부서화(기능별·제품별·고객별·지역별) · 매트릭스 · 팀')}
${row('2','기계적 vs 유기적','기계적: 위계·표준화 / 유기적: 수평·유연·참여')}
${row('3','의사결정 모형','<mark>합리모형</mark> · <mark>만족모형</mark>(사이먼) · <mark>점증모형</mark>(린드블롬) · 혼합모형(에치오니) · 최적모형')}
${row('4','집단 의사결정','브레인스토밍 · 델파이 · 명목집단 · 변증법적 토의')}
${row('5','기획 과정','목표 설정 → 대안 탐색 → 결정 → 집행 → 평가')}
${row('6','기획 기법','간트차트(일정 막대) · <mark>PERT</mark>(불확실·비정형 사업 소요시간)')}
${row('7','MBO','목표관리 · 참여적 목표 설정 · 성과 평가')}
${row('8','TQM','고객 중심 · 지속적 개선 · 전 구성원 참여')}
${row('9','조직 변화','변화 저항 극복: 참여·의사소통·교육 · 레윈: 해빙 → 변화 → 재동결')}
</div>`,'합리=모든 대안 | 만족=제한된 합리성 | 점증=소폭 개선 | PERT=불확실 사업','2/6'),
wrap(3,'PART 3 · 인사와 재정','인적자원 · 슈퍼비전 · 예산',`<div class=list>
${row('1','인적자원관리','모집 → 선발 → 오리엔테이션 → 교육훈련 → 평가 → 보상')}
${row('2','슈퍼비전 기능','<mark>행정적 · 교육적 · 지지적</mark>')}
${row('3','직무분석','직무기술서(직무 내용) · 직무명세서(자격 요건)')}
${row('4','근무성적평정 오류','<mark>후광효과</mark> · 관대화 · 중심화 · 최근 효과 · 대비 오류')}
${row('5','소진(burnout)','정서적 고갈 · 비인간화 · 성취감 저하 → 슈퍼비전·사회적 지지')}
${row('6','예산 유형','<mark>품목별</mark>(통제) · <mark>성과주의</mark> · 계획예산(PPBS) · <mark>영기준</mark>(ZBB)')}
${row('7','예산 과정','편성 → 심의·확정 → 집행 → 결산·평가')}
${row('8','재원','후원금 · 이용료 · 보조금 · 법인 전입금')}
${row('9','회계','사회복지 시설·법인은 복식부기 · 회계 투명성')}
</div>`,'품목별=통제 | 성과주의=성과 | 영기준=매년 처음부터 | 후광=한 특성이 전체에 영향','3/6'),
wrap(4,'PART 4 · 평가와 마케팅','프로그램 평가 · BSC · 서비스 질',`<div class=list>
${row('1','마케팅 4P','상품 · 가격 · 유통(장소) · 촉진')}
${row('2','평가 구분','<mark>형성평가</mark>(과정 개선) vs <mark>총괄평가</mark>(효과·효율)')}
${row('3','평가 기준','노력 · 성과 · 효율성 · 효과성 · 공평성')}
${row('4','논리모델','투입 → 활동 → 산출 → 결과')}
${row('5','균형성과표(BSC)','<mark>재무 · 고객 · 내부 프로세스 · 학습과 성장</mark> 4관점')}
${row('6','SERVQUAL','유형성 · 신뢰성 · 반응성 · 확신성 · 공감성')}
${row('7','정보관리','사회복지정보시스템 · 개인정보 보호 · 비밀보장')}
${row('8','책임성','재정적 · 법적 · 전문적 책임 → 평가·감사')}
</div>`,'BSC 4관점 | SERVQUAL 5차원 | 형성=과정 개선 | 총괄=결과','4/6'),
wrap(5,'PART 5 · 환경과 운영','조직 환경 · 거버넌스 · 협력',`<div class=list>
${row('1','SWOT','강점 · 약점 · 기회 · 위협')}
${row('2','조직 환경','일반 환경(경제·정치·사회·문화) vs 과업 환경(클라이언트·재정 제공자·경쟁)')}
${row('3','자원의존이론','필요한 자원을 외부에 의존 → 환경과 관계 조정이 성과 좌우')}
${row('4','제도이론','동형화: 강압적 · 모방적 · 규범적')}
${row('5','이사회','사회복지법인 이사 7명 이상 · 감사 2명 · 법인 의사결정기구')}
${row('6','시설 운영위원회','시설 운영의 투명성 · 지역사회 참여')}
${row('7','공공·민간 협력','민간위탁 · 바우처 · 계약 · 보조금 · 연계')}
${row('8','전달체계 개선','통합 · 조정 · 연계 · 접근성 · 읍·면·동 복지허브')}
</div>`,'SWOT 4요소 | 일반환경 vs 과업환경 | 동형화 3유형','5/6'),
wrap(6,'BONUS · 오답 함정','헷갈리는 문장 10선, 틀림! → 정답',`<div class=w><div class=q><div class=x>✗ <s>테일러의 과학적 관리론은 인간관계와 비공식 조직을 강조한다</s></div><div class=o>✓ 인간관계·비공식 조직은 메이요, 테일러는 시간·동작·분업</div></div><div class=q><div class=x>✗ <s>허츠버그 이론에서 임금은 동기요인이다</s></div><div class=o>✓ 임금·작업조건은 위생요인, 성취·인정은 동기요인</div></div><div class=q><div class=x>✗ <s>맥그리거 Y이론은 통제와 강제를 강조한다</s></div><div class=o>✓ 통제·강제=X이론, Y이론=자율·책임</div></div><div class=q><div class=x>✗ <s>점증모형은 모든 대안을 합리적으로 검토한다</s></div><div class=o>✓ 모든 대안 검토는 합리모형, 점증모형=현재의 소폭 개선</div></div><div class=q><div class=x>✗ <s>PERT는 반복적이고 정형화된 업무에 적합하다</s></div><div class=o>✓ PERT는 불확실·비정형 사업의 소요시간 계획</div></div><div class=q><div class=x>✗ <s>영기준예산은 전년도 예산을 기준으로 증감한다</s></div><div class=o>✓ 영기준=매년 처음부터 정당성 검토, 전년 기준은 점증주의</div></div><div class=q><div class=x>✗ <s>품목별 예산은 사업의 성과 측정에 가장 적합하다</s></div><div class=o>✓ 품목별=지출 항목 통제, 성과 측정은 성과주의예산</div></div><div class=q><div class=x>✗ <s>후광효과는 모든 평정을 중간 점수로 주는 오류이다</s></div><div class=o>✓ 후광=한 특성이 전체 평가에 영향, 모두 중간은 중심화</div></div><div class=q><div class=x>✗ <s>균형성과표(BSC)는 재무 관점만 평가한다</s></div><div class=o>✓ BSC=재무·고객·내부 프로세스·학습과 성장 4관점</div></div><div class=q><div class=x>✗ <s>SERVQUAL의 차원에 경제성이 포함된다</s></div><div class=o>✓ 유형성·신뢰성·반응성·확신성·공감성 5차원</div></div></div>`,'이론가-이론 짝 · 요인(위생/동기) · 예산 유형 · 평가 틀(BSC), 이 4가지를 바꾼다','6/6')
];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(let i=0;i<6;i++){
  fs.writeFileSync(`admin${i+1}.html`,cards[i]);
  await p.goto('file://'+process.cwd()+`/admin${i+1}.html`);
  await p.waitForTimeout(400);
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(i+1,'scrollHeight',h);
  await p.screenshot({path:`admin${i+1}.png`});
 }
 await b.close();
})();
