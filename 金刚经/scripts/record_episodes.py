#!/usr/bin/env python3
import json
import os
import signal
import subprocess
import time
import urllib.request
from pathlib import Path

import websocket

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "audio"
OUT = Path("/opt/cursor/artifacts")
DURATIONS = json.loads((ROOT / "animation" / "durations.json").read_text())
PAD = 0.35
DISPLAY = os.environ.get("DISPLAY", ":1")

EPISODES = {
    1: ("diamond_sutra_ep1_qiyuan_qingwen", 8),
    2: ("diamond_sutra_ep2_xiangfu_qixin", 6),
    3: ("diamond_sutra_ep3_wuzhu_shengxin", 7),
    4: ("diamond_sutra_ep4_poxiang_jianzhen", 7),
    5: ("diamond_sutra_ep5_renru_wuwo", 8),
    6: ("diamond_sutra_ep6_menghuan_paoying", 8),
}


def episode_seconds(ep: int, scenes: int) -> float:
    total = 0.0
    for i in range(1, scenes + 1):
        total += DURATIONS[f"e{ep}-{i:02d}"] + PAD
    return total + 1.6


def build_audio(ep: int, scenes: int, dest: Path) -> None:
    parts = []
    list_file = dest.with_suffix(".txt")
    silence = dest.with_name(dest.stem + "_silence.wav")
    subprocess.check_call(
        [
            "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
            "-t", str(PAD), str(silence),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    lines = []
    for i in range(1, scenes + 1):
        mp3 = AUDIO / f"e{ep}-{i:02d}.mp3"
        wav = dest.with_name(f"{dest.stem}_{i:02d}.wav")
        subprocess.check_call(
            ["ffmpeg", "-y", "-i", str(mp3), "-ar", "24000", "-ac", "1", str(wav)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        lines.append(f"file '{wav}'")
        lines.append(f"file '{silence}'")
        parts.extend([wav, silence])
    list_file.write_text("\n".join(lines) + "\n", encoding="utf-8")
    subprocess.check_call(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(list_file), "-c:a", "aac", str(dest)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def record_episode(ep: int) -> Path:
    name, scenes = EPISODES[ep]
    duration = episode_seconds(ep, scenes)
    OUT.mkdir(parents=True, exist_ok=True)
    raw_video = Path(f"/tmp/{name}_raw.mp4")
    audio = Path(f"/tmp/{name}.m4a")
    final = OUT / f"{name}.mp4"
    url = f"http://127.0.0.1:8080/animation/index.html?ep={ep}&record=1"
    user_dir = Path(f"/tmp/chrome-diamond-ep{ep}")
    default_dir = user_dir / "Default"
    default_dir.mkdir(parents=True, exist_ok=True)
    (default_dir / "Preferences").write_text(
        json.dumps({"translate": {"enabled": False}, "intl": {"accept_languages": "zh-CN,zh"}}),
        encoding="utf-8",
    )
    debug_port = 9222 + ep
    chrome = subprocess.Popen(
        [
            "google-chrome",
            "--kiosk",
            "--no-first-run",
            "--disable-infobars",
            "--autoplay-policy=no-user-gesture-required",
            "--disable-features=Translate,TranslateUI",
            "--disable-translate",
            "--no-default-browser-check",
            f"--remote-debugging-port={debug_port}",
            f"--user-data-dir={user_dir}",
            "--lang=zh-CN",
            "--window-size=1920,1200",
            url,
        ],
        env={**os.environ, "DISPLAY": DISPLAY},
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    ws_url = None
    for _ in range(40):
        try:
            tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{debug_port}/json", timeout=1).read())
            pages = [t for t in tabs if t.get("type") == "page" and t.get("webSocketDebuggerUrl")]
            if pages:
                ws_url = pages[0]["webSocketDebuggerUrl"]
                break
        except Exception:
            time.sleep(0.25)
    if not ws_url:
        chrome.kill()
        raise RuntimeError("chrome page not ready")
    time.sleep(0.8)
    subprocess.call(["xdotool", "mousemove", "8", "8"], env={**os.environ, "DISPLAY": DISPLAY})
    subprocess.Popen(["unclutter", "-idle", "0", "-root"], env={**os.environ, "DISPLAY": DISPLAY}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ffmpeg = subprocess.Popen(
        [
            "ffmpeg", "-y",
            "-f", "x11grab",
            "-video_size", "1920x1200",
            "-framerate", "24",
            "-i", f"{DISPLAY}.0+0,0",
            "-t", f"{duration:.2f}",
            "-vf", "scale=1920:1080",
            "-c:v", "libx264",
            "-crf", "20",
            "-pix_fmt", "yuv420p",
            "-preset", "veryfast",
            str(raw_video),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(0.3)
    ws = websocket.create_connection(ws_url, timeout=5)
    ws.send(json.dumps({"id": 1, "method": "Runtime.evaluate", "params": {"expression": "window.__begin && window.__begin()"}}))
    ws.recv()
    ws.close()
    ffmpeg.wait()
    chrome.send_signal(signal.SIGTERM)
    try:
        chrome.wait(timeout=5)
    except subprocess.TimeoutExpired:
        chrome.kill()
    build_audio(ep, scenes, audio)
    subprocess.check_call(
        [
            "ffmpeg", "-y",
            "-i", str(raw_video),
            "-i", str(audio),
            "-c:v", "copy",
            "-c:a", "aac",
            "-shortest",
            str(final),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    print(final, "duration_target", round(duration, 1), flush=True)
    return final


def main():
    import sys
    eps = [int(x) for x in sys.argv[1:]] or list(EPISODES)
    for ep in eps:
        record_episode(ep)


if __name__ == "__main__":
    main()
