#!/usr/bin/env python3
"""
Fast real-browser WebGL2 QA script for 군대 RPG (army-rpg).
Verifies Desktop (1280x720) and Mobile (390x844, has_touch=True, is_mobile=True)
under GitHub Pages subpath (/army-rpg/) using SwiftShader ANGLE WebGL2,
Pillow non-blank RGB variance checks, real keyboard & CDP touch movement with
zero post-release drift, comic onomatopoeia, NPC interaction, and audio persistence.
"""

from __future__ import annotations

import functools
import http.server
import json
import math
import os
import posixpath
import socketserver
import sys
import threading
from pathlib import Path
from urllib.parse import unquote

from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
DIST_DIR = REPO_ROOT / "dist"
SHOT_DIR = REPO_ROOT / ".qa-screenshots"

SWIFTSHADER_ARGS = [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
]


class SubpathStaticHandler(http.server.SimpleHTTPRequestHandler):
    """Serves dist/ at both `/` and `/army-rpg/` to mirror GitHub Pages subpath loading."""

    def translate_path(self, path: str) -> str:
        clean = path.split("?", 1)[0].split("#", 1)[0]
        clean = posixpath.normpath(unquote(clean))
        if clean == "/army-rpg" or clean.startswith("/army-rpg/"):
            clean = clean[len("/army-rpg") :] or "/"
        parts = [p for p in clean.split("/") if p and p not in (".", "..")]
        target = DIST_DIR
        for part in parts:
            target = target / part
        return str(target)

    def log_message(self, format: str, *args) -> None:
        # Keep QA output clean and deterministic
        return


def start_local_server() -> tuple[socketserver.TCPServer, int]:
    socketserver.TCPServer.allow_reuse_address = True
    handler = functools.partial(SubpathStaticHandler, directory=str(DIST_DIR))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def assert_screenshot_non_blank(path: Path, min_stddev: float = 12.0) -> list[float]:
    img = Image.open(path).convert("RGB")
    stat = ImageStat.Stat(img)
    stddevs = [round(v, 2) for v in stat.stddev]
    for idx, val in enumerate(stddevs):
        if val <= min_stddev:
            raise AssertionError(
                f"Screenshot {path.name} channel {idx} stddev={val} <= {min_stddev} (likely blank/flat)"
            )
    return stddevs


def wait_rafs(page, count: int = 3) -> None:
    page.evaluate(
        """(n) => new Promise((resolve) => {
            let left = n;
            const step = () => {
                if (--left <= 0) resolve();
                else requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        })""",
        count,
    )


def run_desktop_suite(browser, base_url: str) -> dict:
    context = browser.new_context(viewport={"width": 1280, "height": 720})
    page = context.new_page()

    console_errors: list[str] = []
    page_errors: list[str] = []
    failed_requests: list[str] = []

    page.on(
        "console",
        lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
    )
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on(
        "response",
        lambda res: failed_requests.append(f"{res.status} {res.url}")
        if res.status >= 400
        else None,
    )
    page.on(
        "requestfailed",
        lambda req: failed_requests.append(f"FAILED {req.url} ({req.failure})"),
    )

    page.goto(f"{base_url}/army-rpg/?qa=1", wait_until="networkidle", timeout=30000)
    page.wait_for_function("() => Boolean(window.__GAME_QA__?.getState()?.ready)", timeout=20000)

    # Ensure GLBs & initial cel-shaded render have settled
    wait_rafs(page, 4)
    page.evaluate("() => window.__GAME_QA__.renderNow()")

    state = page.evaluate("() => window.__GAME_QA__.getState()")
    canvas_box = page.locator('[data-testid="game-canvas"]').bounding_box()
    assert canvas_box is not None, "Canvas bounding box missing"
    assert canvas_box["width"] >= 1270 and canvas_box["height"] >= 710, f"Canvas too small: {canvas_box}"
    assert state["gameId"] == "army-rpg", f"Unexpected gameId: {state['gameId']}"
    assert state["render"]["celShaded"] is True, "celShaded must be True"
    assert state["render"]["outlineCount"] > 0, f"outlineCount must be > 0, got {state['render']['outlineCount']}"
    assert state["render"]["drawCalls"] > 0, f"drawCalls must be > 0, got {state['render']['drawCalls']}"

    shot_title = SHOT_DIR / "01-title-desktop.png"
    page.screenshot(path=str(shot_title))
    std_title = assert_screenshot_non_blank(shot_title)

    # Title -> Play via real click
    page.locator('[data-testid="btn-start"]').click()
    page.wait_for_function("() => window.__GAME_QA__.getState().mode === 'play'", timeout=10000)
    assert page.locator('[data-testid="hud-root"]').is_visible(), "HUD not visible after start"
    assert page.locator('[data-testid="hud-rank"]').inner_text().strip() == "신병", "Expected rank 신병"
    assert not page.locator('[data-testid="title-screen"]').is_visible(), "Title still visible"

    wait_rafs(page, 4)
    shot_world = SHOT_DIR / "02-world-desktop.png"
    page.screenshot(path=str(shot_world))
    std_world = assert_screenshot_non_blank(shot_world)

    # Real keyboard movement (KeyW + KeyD) + zero post-release drift
    pos0 = page.evaluate("() => window.__GAME_QA__.getState().player")
    page.keyboard.down("KeyW")
    page.keyboard.down("KeyD")
    page.wait_for_function(
        """(p0) => {
            const p = window.__GAME_QA__.getState().player;
            return Math.hypot(p.x - p0.x, p.z - p0.z) > 0.5;
        }""",
        arg=pos0,
        timeout=15000,
    )
    page.keyboard.up("KeyW")
    page.keyboard.up("KeyD")
    wait_rafs(page, 1)
    pos_rel = page.evaluate("() => window.__GAME_QA__.getState().player")
    wait_rafs(page, 3)
    pos_after = page.evaluate("() => window.__GAME_QA__.getState().player")
    drift = math.hypot(pos_after["x"] - pos_rel["x"], pos_after["z"] - pos_rel["z"])
    assert drift < 0.05, f"Desktop post-release drift too high: {drift}"

    # Comic action (KeyJ bonk + KeyK shout) -> floating onomatopoeia
    page.keyboard.press("KeyJ")
    page.keyboard.press("KeyK")
    page.wait_for_function(
        "() => window.__GAME_QA__.getState().onomatopoeiaCount > 0",
        timeout=8000,
    )
    wait_rafs(page, 2)
    shot_action = SHOT_DIR / "03-action-comic-desktop.png"
    page.screenshot(path=str(shot_action))
    std_action = assert_screenshot_non_blank(shot_action)

    # NPC Interaction near parade ground buddy 최초심 (spawn (0,10) moved north-east toward (4.5,6.5))
    page.keyboard.press("KeyE")
    page.wait_for_selector("#dialogue-bubble:not(.hidden)", timeout=8000)
    dialogue_text = page.locator("#dialogue-text").inner_text().strip()
    assert len(dialogue_text) > 4, "Expected Korean dialogue text on interaction"
    wait_rafs(page, 2)
    shot_npc = SHOT_DIR / "04-npc-interact-desktop.png"
    page.screenshot(path=str(shot_npc))
    std_npc = assert_screenshot_non_blank(shot_npc)

    # Audio toggle & localStorage persistence
    muted_before = page.evaluate("() => window.__GAME_QA__.getState().audio.muted")
    page.locator('[data-testid="btn-audio-toggle"]').click()
    page.wait_for_function(
        "(prev) => window.__GAME_QA__.getState().audio.muted !== prev",
        arg=muted_before,
        timeout=5000,
    )
    muted_toggled = page.evaluate("() => window.__GAME_QA__.getState().audio.muted")
    page.reload(wait_until="networkidle", timeout=30000)
    page.wait_for_function("() => Boolean(window.__GAME_QA__?.getState()?.ready)", timeout=20000)
    muted_persisted = page.evaluate("() => window.__GAME_QA__.getState().audio.muted")
    assert muted_persisted == muted_toggled, (
        f"Audio mute did not persist across reload ({muted_toggled} vs {muted_persisted})"
    )

    assert len(console_errors) == 0, f"Desktop console errors: {console_errors}"
    assert len(page_errors) == 0, f"Desktop page errors: {page_errors}"
    assert len(failed_requests) == 0, f"Desktop failed HTTP requests: {failed_requests}"

    context.close()
    return {
        "renderer": state["render"]["renderer"],
        "outlineCount": state["render"]["outlineCount"],
        "drawCalls": state["render"]["drawCalls"],
        "desktopDrift": round(drift, 4),
        "dialogueSample": dialogue_text,
        "stddevs": {
            "01-title-desktop": std_title,
            "02-world-desktop": std_world,
            "03-action-comic-desktop": std_action,
            "04-npc-interact-desktop": std_npc,
        },
    }


def run_mobile_suite(browser, base_url: str) -> dict:
    context = browser.new_context(
        viewport={"width": 390, "height": 844},
        has_touch=True,
        is_mobile=True,
        device_scale_factor=2,
    )
    page = context.new_page()

    console_errors: list[str] = []
    page_errors: list[str] = []
    failed_requests: list[str] = []

    page.on(
        "console",
        lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
    )
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on(
        "response",
        lambda res: failed_requests.append(f"{res.status} {res.url}")
        if res.status >= 400
        else None,
    )
    page.on(
        "requestfailed",
        lambda req: failed_requests.append(f"FAILED {req.url} ({req.failure})"),
    )

    page.goto(f"{base_url}/army-rpg/?qa=1", wait_until="networkidle", timeout=30000)
    page.wait_for_function("() => Boolean(window.__GAME_QA__?.getState()?.ready)", timeout=20000)
    wait_rafs(page, 4)

    overflow_title = page.evaluate(
        "() => document.documentElement.scrollWidth > window.innerWidth"
    )
    assert not overflow_title, "Mobile title screen has horizontal overflow"

    shot_m_title = SHOT_DIR / "05-title-mobile.png"
    page.screenshot(path=str(shot_m_title))
    std_m_title = assert_screenshot_non_blank(shot_m_title)

    # Real tap to start play
    start_box = page.locator('[data-testid="btn-start"]').bounding_box()
    assert start_box is not None
    page.touchscreen.tap(
        start_box["x"] + start_box["width"] * 0.5,
        start_box["y"] + start_box["height"] * 0.5,
    )
    page.wait_for_function("() => window.__GAME_QA__.getState().mode === 'play'", timeout=10000)
    wait_rafs(page, 3)

    assert page.locator('[data-testid="touch-controls"]').is_visible(), "touch-controls hidden on mobile"
    assert page.locator('[data-testid="touch-joystick"]').is_visible(), "touch-joystick hidden on mobile"

    m_state = page.evaluate("() => window.__GAME_QA__.getState()")
    assert m_state["controls"]["mobileVisible"] is True, "controls.mobileVisible must be True"

    overflow_play = page.evaluate(
        "() => document.documentElement.scrollWidth > window.innerWidth"
    )
    assert not overflow_play, "Mobile gameplay HUD has horizontal overflow"

    # Verify elementFromPoint hits the joystick (knob has pointer-events: none!)
    joy_box = page.locator('[data-testid="touch-joystick"]').bounding_box()
    assert joy_box is not None
    jx = joy_box["x"] + joy_box["width"] * 0.5
    jy = joy_box["y"] + joy_box["height"] * 0.5

    hit_testid = page.evaluate(
        """([x, y]) => {
            const el = document.elementFromPoint(x, y);
            return el ? el.getAttribute('data-testid') : null;
        }""",
        [jx, jy],
    )
    assert hit_testid == "touch-joystick", f"Joystick obscured at center by: {hit_testid}"

    # Real CDP touch drag on virtual joystick
    cdp = context.new_cdp_session(page)
    p0 = page.evaluate("() => window.__GAME_QA__.getState().player")

    cdp.send(
        "Input.dispatchTouchEvent",
        {
            "type": "touchStart",
            "touchPoints": [{"x": jx, "y": jy, "id": 1}],
        },
    )
    cdp.send(
        "Input.dispatchTouchEvent",
        {
            "type": "touchMove",
            "touchPoints": [{"x": jx + 38, "y": jy - 28, "id": 1}],
        },
    )
    page.wait_for_function(
        """(p0) => {
            const p = window.__GAME_QA__.getState().player;
            return Math.hypot(p.x - p0.x, p.z - p0.z) > 0.5;
        }""",
        arg=p0,
        timeout=15000,
    )
    cdp.send(
        "Input.dispatchTouchEvent",
        {
            "type": "touchEnd",
            "touchPoints": [],
        },
    )

    wait_rafs(page, 1)
    p_rel = page.evaluate("() => window.__GAME_QA__.getState().player")
    wait_rafs(page, 3)
    after_state = page.evaluate("() => window.__GAME_QA__.getState()")
    p_after = after_state["player"]
    mobile_drift = math.hypot(p_after["x"] - p_rel["x"], p_after["z"] - p_rel["z"])
    assert mobile_drift < 0.05, f"Mobile post-release drift too high: {mobile_drift}"
    assert after_state["controls"]["moveX"] == 0 and after_state["controls"]["moveY"] == 0, (
        f"Mobile joystick axes did not reset: {after_state['controls']}"
    )

    # Tap mobile comic attack button -> triggers onomatopoeia
    atk_box = page.locator('[data-testid="touch-btn-attack"]').bounding_box()
    assert atk_box is not None
    page.touchscreen.tap(
        atk_box["x"] + atk_box["width"] * 0.5,
        atk_box["y"] + atk_box["height"] * 0.5,
    )
    page.wait_for_function(
        "() => window.__GAME_QA__.getState().onomatopoeiaCount > 0",
        timeout=8000,
    )
    wait_rafs(page, 2)

    shot_m_world = SHOT_DIR / "06-world-mobile.png"
    page.screenshot(path=str(shot_m_world))
    std_m_world = assert_screenshot_non_blank(shot_m_world)

    assert len(console_errors) == 0, f"Mobile console errors: {console_errors}"
    assert len(page_errors) == 0, f"Mobile page errors: {page_errors}"
    assert len(failed_requests) == 0, f"Mobile failed HTTP requests: {failed_requests}"

    context.close()
    return {
        "mobileDrift": round(mobile_drift, 4),
        "stddevs": {
            "05-title-mobile": std_m_title,
            "06-world-mobile": std_m_world,
        },
    }


def main() -> int:
    if not DIST_DIR.is_dir():
        print(f"ERROR: {DIST_DIR} does not exist. Run `npm run build` first.", file=sys.stderr)
        return 1

    SHOT_DIR.mkdir(parents=True, exist_ok=True)
    httpd, port = start_local_server()
    base_url = f"http://127.0.0.1:{port}"

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=SWIFTSHADER_ARGS)
            try:
                print("[qa] running desktop 1280x720 suite...", file=sys.stderr, flush=True)
                desktop_res = run_desktop_suite(browser, base_url)
                print("[qa] desktop suite PASS; running mobile 390x844 suite...", file=sys.stderr, flush=True)
                mobile_res = run_mobile_suite(browser, base_url)
                print("[qa] mobile suite PASS!", file=sys.stderr, flush=True)
            finally:
                browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    summary = {
        "status": "PASS",
        "desktop": desktop_res,
        "mobile": mobile_res,
        "screenshots": sorted(str(p.relative_to(REPO_ROOT)) for p in SHOT_DIR.glob("*.png")),
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
