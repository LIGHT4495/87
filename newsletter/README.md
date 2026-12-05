# 등대의집 소식지 자동 제작

사진 폴더와 원고 한 장으로 **읽기 화면 + 책 넘김 화면**을 함께 만들고, 승인용 압축 파일까지 한 번에 내놓는 파이프라인입니다.

```
issues/2026-12/            ← 호별 자료 폴더 (Drive에서 내려받아 넣기)
  원고.md                   원고 (형식은 아래)
  photos/<행사 폴더>/       행사 사진 (또는 photos/ 바로 아래에 사진 — 단일 폴더형)
  섹션.json                 행사 → 섹션 배치 (select.py 사용 시)
  audio/01.mp3 …            (선택) 챕터별 내레이션. 없으면 기기 음성으로 대체
  배경음악.mp3              (선택) 폴더 바로 아래의 mp3 한 개

python select.py 2026-12    → 행사별 사진 선별 + 사진표.html   (사진이 많을 때)
python build.py 2026-12     → dist/2026-12/미리보기_2026-12.zip   (국장님·원장님 승인용)
python publish.py 2026-12   → site/ (승인 후 발행용 폴더) + 문자문구.txt
```

## 4분기 소식지 작업 순서 (행사 폴더형)

한 쪽에 사진 6~8장이 들어가는 지난호(등대매거진 87호) 방식입니다. 행사 폴더 단위로 사진을 걸러 섹션에 배분합니다.

**0. 준비 (한 번)**
```
pip install -r requirements.txt      # 파이썬 3.10 이상. 윈도우는 py -m pip install -r requirements.txt
```
10월·11월 사진첩의 행사 폴더들을 `issues/2026-4Q/photos/` 아래에 모읍니다. 폴더 구조는 `photos/<행사 폴더>/사진들` 이면 됩니다.
(`photos/10월/…`, `photos/11월/…` 처럼 한 단계 더 있어도 됩니다.) Drive for desktop 으로 동기화한 폴더라면 `--photos 폴더경로`로 바로 가리켜도 됩니다.

**1. 사진 선별**
```
python select.py 2026-4Q
```
행사 폴더마다 흐림·너무 어두움/밝음·낮은 해상도·비슷한 연사를 걸러 내고, 섹션별 목표 장수에 맞춰 행사별로 장수를 배분한 뒤
**품질 + 다양성**(이미 고른 사진과 달라 보이는 것 우선)으로 대표 사진을 고릅니다.
- 결과: `dist/2026-4Q/선별/사진표.html` (행사별 썸네일, 초록 ✓ = 선택), `issues/2026-4Q/selection.json`
- 1,000장 규모도 1~2분 안팎입니다(JPEG 축소 디코딩 + 병렬 처리).

**2. 사진표 확인 → 수정**
사진표.html 에서 사진을 클릭하면 선택/해제가 바뀌고, 아래 상자에 `선별수정.txt` 내용이 만들어집니다.
그 내용을 `issues/2026-4Q/선별수정.txt` 에 붙여넣고 `python select.py 2026-4Q` 를 다시 실행하면 반영됩니다(해제한 사진 자리는 다음 후보가 채웁니다).

**3. 섹션 배치 조정 (`issues/2026-4Q/섹션.json`)**
행사 폴더 이름에 키워드가 포함되면 그 섹션으로 갑니다. `exclude` = 쓰지 않을 행사, `hold` = 확인 후 결정할 행사, 사진표 맨 위에 "미배정 행사"가 뜨면 키워드를 추가하세요.

**4. 원고 다듬기 (`issues/2026-4Q/원고.md`)** — `# 섹션 제목`이 섹션.json 의 title 과 같아야 사진이 연결됩니다. 첫 문단이 90자 이하면 책 화면의 사진 쪽 머리말이 됩니다.

**5. 제작**
```
python build.py 2026-4Q      →  dist/2026-4Q/미리보기_2026-4Q.zip
```
책 화면은 한 쪽에 사진 최대 8장(섹션 사진이 많으면 여러 쪽으로 균등 분할)을 격자로 배치하고, 읽기 화면은 2열 사진 격자에 누르면 크게 보입니다.

연습: `python scripts/make_sample.py --events && python select.py 샘플행사 && python build.py 샘플행사`

## 처음 써보기 (단일 폴더형 샘플)

```bash
pip install -r requirements.txt
python scripts/make_sample.py     # 가상 사진·원고로 연습 호 생성
python build.py 샘플호
# dist/샘플호/미리보기_샘플호.zip 을 풀어 웹진/index.html 을 열어 보세요
```

자동 화면 점검(⑤)은 Node의 Playwright가 필요합니다. 없으면 이 단계만 건너뛰고 나머지는 동작합니다.
`npm i -g playwright && npx playwright install chromium` (또는 `--no-check`)

## 원고.md 형식

```
---
호: 2026-12
제목: 등대의집 소식 12월호
부제: 함께해주셔서 따뜻한 겨울입니다
발행일: 2026-12-05
표지: IMG_0123.jpg        (선택, 없으면 첫 사진)
---

# 챕터 제목
![사진 설명](IMG_0123.jpg)      ← 사진 지정은 선택. 여러 장 가능
본문 문단. 빈 줄로 문단을 나눕니다.
```

- 사진을 지정하지 않은 챕터는 남은 좋은 사진을 자동 배정합니다.
- 책 화면은 글이 길면 쪽을 자동으로 나눕니다(쪽 밖으로 넘치지 않음).

## 5단계와 파일 대응

| 단계 | 하는 일 | 코드 |
|---|---|---|
| ① 자료 수집 | `issues/<호>/` 읽기, 원고 파싱 | `pipeline/manuscript.py` |
| ② 사진 선별 | 흐림(라플라시안)·노출·해상도·중복(dHash) 판정 → 행사별 장수 배분 → 품질+다양성 선택 → 웹용 리사이즈 | `pipeline/photos.py`, `pipeline/curate.py`, `select.py` |
| ③ 이중 화면 | issue.json 하나로 읽기·책 화면 렌더 | `pipeline/render.py`, `templates/` |
| ④ 음성 | `audio/NN.mp3` 연결, 없으면 브라우저 한국어 음성 | `templates/reader.js` |
| ⑤ 점검·승인·발행 | Playwright 점검 → zip → `publish.py` | `tools/check.mjs`, `pipeline/package.py`, `publish.py` |

자동 점검 항목: 모바일·데스크톱 가로 넘침, 글자 최대 크기(5단계)까지의 줄바꿈, 깨진 이미지, 콘솔 오류, 책 화면 쪽 밖 글 넘침, 끝까지 넘겨지는지.

## 개인정보·공개 범위

- **얼굴이 담긴 사진은 저장소에 올리지 않습니다** (`.gitignore`가 `issues/*/photos/`, `dist/`, `site/` 제외).
- 승인 zip의 `사진동의_체크리스트.html`로 얼굴 사진의 동의 여부를 확인한 뒤 발행합니다.
- 발행 주소에 무작위 문자열이 붙고(`/2026-12-3fa9c1b2e4/`), 모든 페이지가 `noindex`, `robots.txt`는 전체 차단입니다.
- `slugs.json`(호별 주소 조각)은 첫 발행 때 생기며, 주소가 바뀌지 않도록 저장소에 남겨 두세요.

## 다음 단계로 붙일 곳 (확장 지점)

- **AI 사진 선별**: `photos.select()` 안에서 후보 사진을 멀티모달 AI에 보내 챕터별 대표 사진과 문구 초안을 받도록 교체.
- **TTS 자동 생성**: `build.py` ④에서 챕터 문장을 TTS API로 보내 `audio/NN.mp3`를 만들도록 추가(Google Cloud TTS 등).
- **Drive 연동**: 폴더 내려받기(rclone 또는 Drive API)를 `build.py` ① 앞에 추가.
- **자동 배포**: `site/`를 Cloudflare Pages / GitHub Pages 워크플로로 업로드.
- `config.json`의 `site_base_url`에 배포 주소를 넣으면 문자 링크 미리보기(OG) 이미지가 절대주소로 들어갑니다.
