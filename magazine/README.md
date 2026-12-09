# 사진 → 웹 매거진 자동 생성기

사진을 `issues/YYYY-MM/` 폴더에 넣고 올리면 매거진 페이지가 만들어집니다.

## 폴더 구조
```
magazine.json          사이트 제목·부제·푸터
build.py               생성기 (Pillow 필요)
issues/
  2026-12/             호 폴더 (폴더명 = 호 이름, 최신 호가 위)
    issue.txt          1줄 제목 / 2줄 부제 / 3줄~ 머리말 (선택)
    cover.jpg          표지 사진 (없으면 첫 사진)
    cover.txt          (선택) 표지에서 보여줄 중심 위치 예: 72% 30%
    01-행사.jpg        본문 사진
    01-행사.txt        1줄 사진 제목 / 2줄~ 설명 (선택)
```

- 글(.txt)이 있는 사진은 와이드/좌우 분할 레이아웃으로 크게, 글이 없는 연속 사진은 갤러리로 묶입니다.
- 파일명이 숫자로 시작하면 파일명 순서, 아니면 촬영일(EXIF) 순서입니다.
- 사진은 자동 축소·회전 보정되며 GPS 등 메타데이터는 결과물에 남지 않습니다.
- 갤러리 사진은 클릭하면 확대됩니다. 인쇄(PDF 저장)용 스타일도 포함되어 있습니다.

## 실행
```
pip install pillow          # 아이폰 HEIC는 pillow-heif도
python3 build.py            # issues/ -> site/
```

## 자동 배포
`workflow/magazine.yml`을 매거진 저장소의 `.github/workflows/`에 복사하고,
Settings → Pages → Source를 **GitHub Actions**로 설정하면 `issues/`에 사진을 올릴 때마다 자동 게시됩니다.
