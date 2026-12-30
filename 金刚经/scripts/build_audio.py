#!/usr/bin/env python3
import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[1]
EPISODES_JS = ROOT / "animation" / "episodes.js"
AUDIO = ROOT / "audio"
VOICES = {
    "narrator": "zh-CN-YunyangNeural",
    "buddha": "zh-CN-YunjianNeural",
    "subhuti": "zh-CN-YunxiNeural",
}


def load_episodes():
    script = f"""
const fs = require('fs');
const vm = require('vm');
const ctx = {{ window: {{}} }};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync({json.dumps(str(EPISODES_JS))}, 'utf8'), ctx);
process.stdout.write(JSON.stringify(ctx.window.DIAMOND_EPISODES));
"""
    out = subprocess.check_output(["node", "-e", script], text=True)
    return json.loads(out)


async def synth(text, voice, dest: Path):
    dest.parent.mkdir(parents=True, exist_ok=True)
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(str(dest))


async def main():
    episodes = load_episodes()
    AUDIO.mkdir(exist_ok=True)
    for ep in episodes:
        for i, scene in enumerate(ep["scenes"], start=1):
            dest = AUDIO / f"e{ep['id']}-{i:02d}.mp3"
            voice = VOICES.get(scene.get("voice", "narrator"), VOICES["narrator"])
            print("synth", dest.name, voice, flush=True)
            await synth(scene["speak"], voice, dest)
    print("done", len(list(AUDIO.glob("*.mp3"))), "files")


if __name__ == "__main__":
    asyncio.run(main())
