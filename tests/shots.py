#!/usr/bin/env python3
"""Take the 4 entry screenshots as real renders of the game (headless
Chrome, file://, 1280x720) and write them as JPEGs into screenshots/."""
import glob, os, subprocess, sys
from PIL import Image

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = [
    ("start", "1-start-line-hero.jpg"),
    ("boost", "2-turbo-bubble-boost.jpg"),
    ("circuits", "3-circuit-menu.jpg"),
    ("podium", "4-podium-champions.jpg"),
]
candidates = sorted(glob.glob(os.path.expanduser(
    "~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell")))
chrome = candidates[-1] if candidates else "chromium"
raw_dir = os.path.join(REPO, "..", "shots-raw")
os.makedirs(raw_dir, exist_ok=True)
os.makedirs(os.path.join(REPO, "screenshots"), exist_ok=True)
only = sys.argv[1:] or [s for s, _ in SHOTS]
for shot, out_name in SHOTS:
    if shot not in only:
        continue
    raw = os.path.join(raw_dir, shot + ".png")
    url = "file://" + os.path.join(REPO, "game", "index.html") + "?shot=" + shot
    subprocess.run([chrome, "--headless", "--no-sandbox", "--enable-unsafe-swiftshader",
                    "--window-size=1280,720", "--hide-scrollbars",
                    "--virtual-time-budget=5000", "--screenshot=" + raw, url],
                   check=True, capture_output=True, timeout=120)
    img = Image.open(raw).convert("RGB")
    assert img.size == (1280, 720), img.size
    out = os.path.join(REPO, "screenshots", out_name)
    for quality in (86, 80, 74, 68):
        img.save(out, "JPEG", quality=quality)
        if os.path.getsize(out) <= 250 * 1024:
            break
    print(out_name, os.path.getsize(out), "bytes")
