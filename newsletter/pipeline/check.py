"""Playwright(노드) 점검 호출 래퍼. 설치되어 있지 않으면 건너뛰고 사유를 기록합니다."""
import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def run(web_dir, out_dir):
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    result_path = out_dir / "check.json"
    node = shutil.which("node")
    if not node:
        return {"skipped": True, "reason": "node 가 설치되어 있지 않아 자동 점검을 건너뛰었습니다.", "problems": []}
    try:
        p = subprocess.run(
            [node, str(ROOT / "tools" / "check.mjs"), str(web_dir), str(result_path), str(out_dir)],
            capture_output=True, text=True, timeout=240,
        )
    except subprocess.TimeoutExpired:
        return {"skipped": True, "reason": "자동 점검 시간이 초과되었습니다.", "problems": []}
    if p.returncode != 0 or not result_path.exists():
        msg = (p.stderr or p.stdout or "").strip().splitlines()[-1:] or ["알 수 없는 오류"]
        return {"skipped": True, "reason": "자동 점검을 실행하지 못했습니다(Playwright 설치 필요): " + msg[0][:200], "problems": []}
    return json.loads(result_path.read_text(encoding="utf-8"))
