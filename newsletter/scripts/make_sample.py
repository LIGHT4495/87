"""연습용 샘플 호를 만듭니다(합성 사진·가상 원고). 실제 사진은 올리지 마세요.

    python scripts/make_sample.py        # issues/2099-01-샘플 생성
"""
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "issues" / "샘플호"
PH = OUT / "photos"
PH.mkdir(parents=True, exist_ok=True)

PALETTES = [((29, 59, 99), (242, 183, 5)), ((60, 120, 90), (250, 235, 190)), ((150, 70, 60), (255, 220, 170)),
            ((70, 90, 150), (230, 240, 255)), ((110, 80, 140), (255, 230, 120)), ((40, 100, 130), (255, 200, 150)),
            ((130, 110, 50), (200, 230, 240)), ((90, 50, 70), (250, 190, 190))]


def scene(seed, size=(1600, 1067)):
    rnd = random.Random(seed)
    a, b = PALETTES[seed % len(PALETTES)]
    img = Image.new("RGB", size, a)
    d = ImageDraw.Draw(img)
    for y in range(size[1]):  # 세로 그라데이션
        t = y / size[1]
        d.line([(0, y), (size[0], y)], fill=tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3)))
    for _ in range(14):  # 선명한 도형(디테일)
        x, y = rnd.randint(0, size[0]), rnd.randint(0, size[1])
        r = rnd.randint(40, 220)
        c = tuple(rnd.randint(20, 255) for _ in range(3))
        if rnd.random() < .5:
            d.ellipse([x - r, y - r, x + r, y + r], fill=c, outline=(255, 255, 255), width=4)
        else:
            d.rectangle([x - r, y - r // 2, x + r, y + r // 2], fill=c, outline=(0, 0, 0), width=4)
    for _ in range(2500):  # 질감
        x, y = rnd.randint(0, size[0] - 1), rnd.randint(0, size[1] - 1)
        d.point((x, y), fill=(rnd.randint(0, 255),) * 3)
    return img


for i in range(1, 11):
    scene(i).save(PH / f"IMG_{i:03d}.jpg", quality=90)
scene(3).filter(ImageFilter.GaussianBlur(14)).save(PH / "IMG_011_흔들림.jpg", quality=90)  # 흐린 사진
scene(5).save(PH / "IMG_012_연사.jpg", quality=84)  # IMG_005 와 중복

(OUT / "원고.md").write_text("""---
호: 2099-01
제목: 샘플 소식지 1월호
부제: 연습용 샘플입니다 — 가상의 내용이에요
발행일: 2099-01-05
발행처: 등대의집
---

# 새해를 여는 아침
![새해 첫 모임](IMG_001.jpg)
이 글은 자동 제작 파이프라인을 연습하기 위한 샘플 원고입니다. 실제 행사와 관련이 없는 가상의 내용입니다.

새해 아침, 모두가 모여 따뜻한 차를 나누며 올해의 바람을 이야기했다는 설정입니다. 문단이 여러 개일 때 책 화면에서 쪽이 알맞게 나뉘는지 확인할 수 있습니다.

# 함께 만든 겨울 간식
![간식 만들기](IMG_002.jpg)
![정리하는 모습](IMG_004.jpg)
자원봉사자 선생님들과 함께 간식을 만들었다는 가상의 이야기입니다. 글이 길어지면 자동으로 다음 쪽으로 넘어가야 하므로, 일부러 조금 길게 적어 봅니다. 한 해 동안 보내주신 응원 덕분에 마음이 든든합니다. 책 화면에서는 글이 쪽 밖으로 넘치지 않도록 문장 단위로 나누어 담습니다. 읽기 화면에서는 글자 크기를 키워도 줄바꿈이 자연스럽게 이어집니다.

두 번째 문단입니다. 같은 챕터에 사진이 두 장일 때 책 화면의 사진 쪽 구성을 확인하는 용도입니다.

# 마음을 전하는 편지
사진을 지정하지 않은 챕터입니다. 이런 경우 선별 단계에서 남은 좋은 사진을 자동으로 한 장 배정합니다.

후원자·자원봉사자·보호자 여러분께 드리는 감사 인사를 이곳에 적게 됩니다.
""", encoding="utf-8")
print("샘플 생성:", OUT)
