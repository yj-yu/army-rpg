#!/usr/bin/env python3
"""Real-browser Photorealistic PBR + Sleek AAA HUD QA verification for Army RPG (_site/)."""
from __future__ import annotations

import base64
import functools
import http.server
import io
import json
import math
import sys
import threading
import time
from pathlib import Path
from typing import Any

from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
SITE_DIR = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else (REPO_ROOT / "_site")
SHOT_DIR = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else (REPO_ROOT / ".qa-screenshots")
T0 = time.time()


def log(msg: str) -> None:
    print(f"[QA {time.time() - T0:5.1f}s] {msg}", flush=True)

SWIFTSHADER_ARGS = [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--disable-dev-shm-usage",
    "--no-sandbox",
]


class DualMountHandler(http.server.SimpleHTTPRequestHandler):
    """Serve _site/ cleanly at both / and /army-rpg/ (matching GitHub Pages subpath)."""

    def translate_path(self, path: str) -> str:
        clean = path.split("?", 1)[0].split("#", 1)[0]
        if clean == "/army-rpg":
            clean = "/"
        elif clean.startswith("/army-rpg/"):
            clean = clean[len("/army-rpg"):]
        return super().translate_path(clean)

    def log_message(self, format: str, *args: Any) -> None:
        return


def start_server(root: Path) -> tuple[http.server.ThreadingHTTPServer, int]:
    handler = functools.partial(DualMountHandler, directory=str(root))
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def image_stddev(img: Image.Image) -> float:
    rgb = img.convert("RGB")
    stat = ImageStat.Stat(rgb)
    return sum(stat.stddev) / 3.0


def verify_screenshot(path: Path, min_std: float = 12.0) -> dict[str, float]:
    img = Image.open(path).convert("RGB")
    full_std = image_stddev(img)
    w, h = img.size
    center = img.crop((int(w * 0.2), int(h * 0.2), int(w * 0.8), int(h * 0.8)))
    center_std = image_stddev(center)
    assert full_std > min_std, f"{path.name}: full RGB stddev {full_std:.2f} <= {min_std}"
    assert center_std > min_std, f"{path.name}: center RGB stddev {center_std:.2f} <= {min_std}"
    return {"full_std": round(full_std, 2), "center_std": round(center_std, 2)}


def take_shot(page, path: Path, min_std: float = 12.0) -> dict[str, float]:
    """Wait for any in-flight SwiftShader frame, submit one fresh frame, then capture PNG cleanly."""
    t_shot = time.time()
    page.evaluate(
        """() => new Promise((resolve) => {
            const deadline = performance.now() + 12000;
            function step() {
                const pbr = window.__g && window.__g.armyPBR;
                if (pbr && typeof pbr.isGpuIdle === 'function' && !pbr.isGpuIdle() && performance.now() < deadline) {
                    requestAnimationFrame(step);
                    return;
                }
                if (window.__GAME_QA__ && typeof window.__GAME_QA__.renderNow === 'function') {
                    window.__GAME_QA__.renderNow();
                }
                requestAnimationFrame(() => resolve(true));
            }
            requestAnimationFrame(step);
        })"""
    )
    page.screenshot(path=str(path), type="png", timeout=45000)
    stats = verify_screenshot(path, min_std=min_std)
    log(f"shot {path.name} captured in {time.time() - t_shot:.2f}s (std={stats['full_std']}, center={stats['center_std']})")
    return stats


def verify_minimap_non_blank(page) -> float:
    data_url = page.evaluate(
        """() => {
            const c = document.querySelector('[data-testid="hud-minimap"]');
            return c ? c.toDataURL('image/png') : '';
        }"""
    )
    assert data_url.startswith("data:image/png;base64,"), "hud-minimap did not export PNG"
    raw = base64.b64decode(data_url.split(",", 1)[1])
    std = image_stddev(Image.open(io.BytesIO(raw)))
    assert std > 10.0, f"hud-minimap appears blank/flat (RGB stddev={std:.2f})"
    return round(std, 2)


def assert_no_hud_overlap(page, selectors: list[str], label: str) -> None:
    report = page.evaluate(
        """(sels) => {
            const rects = [];
            for (const sel of sels) {
                const el = document.querySelector(sel);
                if (!el) continue;
                const st = getComputedStyle(el);
                if (el.hidden || st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
                const r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) continue;
                rects.push({ sel, left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height });
            }
            const overlaps = [];
            for (let i = 0; i < rects.length; i++) {
                for (let j = i + 1; j < rects.length; j++) {
                    const a = rects[i], b = rects[j];
                    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                    const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                    if (ox > 1 && oy > 1) {
                        overlaps.push({ a: a.sel, b: b.sel, ox: Math.round(ox), oy: Math.round(oy) });
                    }
                }
            }
            const overflow = document.documentElement.scrollWidth > window.innerWidth;
            return { rects, overlaps, overflow, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
        }""",
        selectors,
    )
    assert not report["overflow"], (
        f"[{label}] horizontal overflow: scrollWidth={report['scrollWidth']} > innerWidth={report['innerWidth']}"
    )
    assert not report["overlaps"], f"[{label}] HUD element overlaps detected: {report['overlaps']}"


def wait_ready(page, timeout_s: float = 90.0) -> dict[str, Any]:
    deadline = time.time() + timeout_s
    last = None
    while time.time() < deadline:
        last = page.evaluate("() => window.__GAME_QA__ ? window.__GAME_QA__.getState() : null")
        if last and last.get("ready") is True:
            return last
        page.wait_for_timeout(300)
    raise AssertionError(f"Game did not become ready within {timeout_s}s; last state={last}")


def attach_error_collectors(page, origin: str) -> tuple[list[str], list[str], list[str]]:
    console_errors: list[str] = []
    page_errors: list[str] = []
    http_errors: list[str] = []

    def on_console(msg):
        if msg.type == "error":
            console_errors.append(msg.text)

    def on_pageerror(err):
        page_errors.append(str(err))

    def on_response(resp):
        if resp.url.startswith(origin) and resp.status >= 400:
            http_errors.append(f"{resp.status} {resp.url}")

    def on_requestfailed(req):
        if req.url.startswith(origin):
            http_errors.append(f"FAILED {req.url} ({req.failure})")

    page.on("console", on_console)
    page.on("pageerror", on_pageerror)
    page.on("response", on_response)
    page.on("requestfailed", on_requestfailed)
    return console_errors, page_errors, http_errors


def run_desktop_qa(browser, base_url: str, origin: str) -> dict[str, Any]:
    ctx = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
    page = ctx.new_page()
    page.set_default_timeout(45000)
    c_errs, p_errs, h_errs = attach_error_collectors(page, origin)

    log("desktop: goto /army-rpg/?qa=1&gfx=low&weather=off")
    page.goto(f"{base_url}/army-rpg/?qa=1&gfx=low&weather=off", wait_until="domcontentloaded", timeout=45000)
    log("desktop: wait_ready")
    st = wait_ready(page)
    assert st["gameId"] == "army-rpg"
    assert st["mode"] == "title", f"Expected title mode, got {st['mode']}"
    assert page.locator('[data-testid="title-screen"]').is_visible()
    assert page.locator('[data-testid="btn-start"]').is_visible()

    log("desktop: shot1 (01-title-desktop.png)")
    page.wait_for_timeout(250)
    shot1 = SHOT_DIR / "01-title-desktop.png"
    s1_stats = take_shot(page, shot1)

    log("desktop: click btn-start")
    page.locator('[data-testid="btn-start"]').click()
    page.wait_for_timeout(250)
    st = page.evaluate("() => window.__GAME_QA__.getState()")
    assert st["mode"] == "play", f"Expected play mode after btn-start, got {st['mode']}"
    assert page.locator('[data-testid="title-screen"]').is_hidden()
    assert page.locator('[data-testid="hud-root"]').is_visible()
    assert page.locator("#menu").is_hidden(), "Ops drawer #menu should be collapsed by default"

    for tid in ["game-canvas", "hud-rank", "hud-hp", "hud-minimap", "hud-quest", "btn-audio-toggle", "btn-menu"]:
        assert page.locator(f'[data-testid="{tid}"]').is_visible(), f"Desktop missing visible {tid}"

    # Verify Photorealistic PBR & Rigged Quaternius GLB Avatar telemetry (live non-hardcoded)
    rend = st["render"]
    log(f"desktop: render telemetry={rend}")
    assert rend["pbrRealistic"] is True, f"Expected pbrRealistic=True, got {rend}"
    assert rend["celShaded"] is False, f"Expected celShaded=False, got {rend}"
    assert rend["toneMapping"] == "ACESFilmic", f"Expected ACESFilmic, got {rend}"
    assert rend["riggedAvatarCount"] >= 1, f"Expected riggedAvatarCount >= 1, got {rend}"
    assert rend["drawCalls"] > 0, f"Expected drawCalls > 0, got {rend}"
    for b_id in ["barracks", "px", "canteen", "gym"]:
        assert b_id in st["enterableBuildings"], f"Missing enterable building {b_id}: {st['enterableBuildings']}"

    log("desktop: minimap & HUD overlap check")
    minimap_std = verify_minimap_non_blank(page)
    assert_no_hud_overlap(
        page,
        [
            "#hud header",
            '[data-testid="hud-minimap"]',
            "#army-util-bar",
            "#gk-time",
            '[data-testid="hud-quest"]',
            "#hint",
        ],
        "desktop-play",
    )

    log("desktop: prototype-key rejection")
    proto_ok = page.evaluate(
        """() => ({
            wProto: window.__GAME_QA__.warpTo('__proto__'),
            wCtor: window.__GAME_QA__.warpTo('constructor'),
            eCtor: window.__GAME_QA__.enterBuilding('constructor'),
            eToStr: window.__GAME_QA__.enterBuilding('toString'),
            eProto: window.__GAME_QA__.enterBuilding('__proto__'),
            eNull: window.__GAME_QA__.enterBuilding(null),
        })"""
    )
    assert all(v is False for v in proto_ok.values()), f"Prototype-key rejection failed: {proto_ok}"

    log("desktop: WASD movement + zero post-release drift")
    before = page.evaluate("() => window.__GAME_QA__.getState().player")
    page.keyboard.down("KeyW")
    page.wait_for_timeout(1400)
    page.keyboard.up("KeyW")
    page.wait_for_timeout(550)
    after = page.evaluate("() => window.__GAME_QA__.getState()")
    moved = math.hypot(after["player"]["x"] - before["x"], after["player"]["z"] - before["z"])
    log(f"desktop: WASD moved={moved:.2f}m")
    assert moved > 0.8, f"Desktop WASD failed to move player enough: moved={moved:.3f}m"
    assert abs(after["controls"]["moveX"]) < 0.01 and abs(after["controls"]["moveY"]) < 0.01, (
        f"Desktop post-release control vector non-zero: {after['controls']}"
    )
    page.wait_for_timeout(600)
    settled = page.evaluate("() => window.__GAME_QA__.getState().player")
    drift = math.hypot(settled["x"] - after["player"]["x"], settled["z"] - after["player"]["z"])
    assert drift < 0.08, f"Desktop post-release drift detected: {drift:.3f}m"

    log("desktop: warp parade_ground + shot2")
    assert page.evaluate("() => window.__GAME_QA__.warpTo('parade_ground')") is True
    page.wait_for_timeout(180)
    shot2 = SHOT_DIR / "02-parade-desktop.png"
    s2_stats = take_shot(page, shot2)

    log("desktop: enter/exit all 4 interiors")
    s3_stats = {}
    for room_id in ["barracks", "px", "canteen", "gym"]:
        log(f"desktop: enterBuilding({room_id})")
        assert page.evaluate("(id) => window.__GAME_QA__.enterBuilding(id)", room_id) is True
        page.wait_for_timeout(160)
        ist = page.evaluate("() => window.__GAME_QA__.getState()")
        assert ist["insideBuilding"] is True and ist["interior"] == room_id, f"Enter {room_id} failed: {ist}"
        assert page.locator('[data-testid="interior-banner"]').is_visible(), f"interior-banner hidden in {room_id}"
        assert_no_hud_overlap(
            page,
            [
                "#hud header",
                '[data-testid="interior-banner"]',
                '[data-testid="hud-minimap"]',
                "#army-util-bar",
                "#gk-time",
                '[data-testid="hud-quest"]',
            ],
            f"desktop-interior-{room_id}",
        )
        if room_id == "barracks":
            log("desktop: shot3 (03-barracks-interior-desktop.png)")
            shot3 = SHOT_DIR / "03-barracks-interior-desktop.png"
            s3_stats = take_shot(page, shot3)
        assert page.evaluate("() => window.__GAME_QA__.exitBuilding()") is True
        page.wait_for_timeout(140)
        ost = page.evaluate("() => window.__GAME_QA__.getState()")
        assert ost["insideBuilding"] is False and ost["interior"] is None, f"Exit {room_id} failed: {ost}"
        assert page.locator('[data-testid="interior-banner"]').is_hidden(), f"interior-banner still visible after exiting {room_id}"

    log("desktop: warp lake + shot4")
    assert page.evaluate("() => window.__GAME_QA__.warpTo('lake')") is True
    page.wait_for_timeout(180)
    shot4 = SHOT_DIR / "04-village-lake-desktop.png"
    s4_stats = take_shot(page, shot4)

    log("desktop: Ops drawer open & Escape close")
    page.locator('[data-testid="btn-menu"]').click()
    page.wait_for_timeout(120)
    assert page.locator("#menu").is_visible(), "Ops drawer #menu did not open on btn-menu click"
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    assert page.locator("#menu").is_hidden(), "Ops drawer #menu did not close on Escape"

    log("desktop: audio toggle & reload persistence")
    before_muted = page.evaluate("() => window.__GAME_QA__.getState().audio.muted")
    page.locator('[data-testid="btn-audio-toggle"]').click()
    page.wait_for_timeout(120)
    toggled_muted = page.evaluate("() => window.__GAME_QA__.getState().audio.muted")
    assert toggled_muted is (not before_muted), "Audio toggle button did not flip audio.muted"

    log("desktop: reload for persistence check")
    page.reload(wait_until="domcontentloaded", timeout=30000)
    wait_ready(page)
    page.locator('[data-testid="btn-start"]').click()
    page.wait_for_timeout(200)
    persisted_muted = page.evaluate("() => window.__GAME_QA__.getState().audio.muted")
    assert persisted_muted == toggled_muted, f"Audio mute did not persist: expected {toggled_muted}, got {persisted_muted}"
    # Verify hotkey M restores
    page.keyboard.press("KeyM")
    page.wait_for_timeout(120)
    restored_muted = page.evaluate("() => window.__GAME_QA__.getState().audio.muted")
    assert restored_muted == before_muted, "Hotkey M did not toggle audio.muted back"

    log("desktop: suspended AudioContext.resume() rejection guard")
    audio_guard = page.evaluate(
        """() => new Promise((resolve) => {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return resolve({ tested: false, resumeCalls: 0, unhandled: 0 });
            const origStateDesc = Object.getOwnPropertyDescriptor(AC.prototype, 'state');
            const origResumeDesc = Object.getOwnPropertyDescriptor(AC.prototype, 'resume');
            let resumeCalls = 0;
            let unhandled = 0;
            const onRej = () => { unhandled++; };
            window.addEventListener('unhandledrejection', onRej);
            try {
                Object.defineProperty(AC.prototype, 'state', {
                    configurable: true,
                    get() { return 'suspended'; },
                });
                AC.prototype.resume = function() {
                    resumeCalls++;
                    return Promise.reject(new DOMException('Suspended by policy', 'NotAllowedError'));
                };
                const btn = document.querySelector('[data-testid="btn-audio-toggle"]');
                if (btn) {
                    btn.click();
                    btn.click();
                }
                window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
            } finally {
                setTimeout(() => {
                    if (origStateDesc) Object.defineProperty(AC.prototype, 'state', origStateDesc);
                    else delete AC.prototype.state;
                    if (origResumeDesc) Object.defineProperty(AC.prototype, 'resume', origResumeDesc);
                    else delete AC.prototype.resume;
                    window.removeEventListener('unhandledrejection', onRej);
                    resolve({ tested: true, resumeCalls, unhandled });
                }, 80);
            }
        })"""
    )
    assert audio_guard["tested"] and audio_guard["resumeCalls"] >= 2 and audio_guard["unhandled"] == 0, (
        f"Suspended AudioContext.resume() rejection guard failed: {audio_guard}"
    )

    assert not c_errs, f"Desktop console.error(s): {c_errs}"
    assert not p_errs, f"Desktop pageerror(s): {p_errs}"
    assert not h_errs, f"Desktop HTTP/network error(s): {h_errs}"

    log("desktop: PASS")
    ctx.close()
    return {
        "render": rend,
        "minimap_std": minimap_std,
        "wasd_moved_m": round(moved, 2),
        "wasd_drift_m": round(drift, 4),
        "audio_resume_guard": audio_guard,
        "screenshots": {
            "01-title-desktop.png": s1_stats,
            "02-parade-desktop.png": s2_stats,
            "03-barracks-interior-desktop.png": s3_stats,
            "04-village-lake-desktop.png": s4_stats,
        },
    }


def run_mobile_qa(browser, base_url: str, origin: str) -> dict[str, Any]:
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844},
        has_touch=True,
        is_mobile=True,
        device_scale_factor=2,
    )
    page = ctx.new_page()
    page.set_default_timeout(45000)
    c_errs, p_errs, h_errs = attach_error_collectors(page, origin)

    log("mobile: goto /army-rpg/?qa=1&gfx=low&weather=off")
    page.goto(f"{base_url}/army-rpg/?qa=1&gfx=low&weather=off", wait_until="domcontentloaded", timeout=45000)
    log("mobile: wait_ready")
    st = wait_ready(page)
    assert st["mode"] == "title", f"Mobile expected title mode, got {st['mode']}"
    page.wait_for_timeout(220)
    log("mobile: shot5 (05-title-mobile.png)")
    shot5 = SHOT_DIR / "05-title-mobile.png"
    s5_stats = take_shot(page, shot5)

    log("mobile: click btn-start")
    page.locator('[data-testid="btn-start"]').click()
    page.wait_for_timeout(250)
    st = page.evaluate("() => window.__GAME_QA__.getState()")
    assert st["mode"] == "play"
    assert st["controls"]["mobileVisible"] is True, f"Mobile touch controls not visible: {st['controls']}"
    assert st["render"]["pbrRealistic"] is True and st["render"]["celShaded"] is False
    assert st["render"]["riggedAvatarCount"] >= 1

    for tid in [
        "touch-controls",
        "touch-joystick",
        "touch-btn-interact",
        "touch-btn-jump",
        "touch-btn-attack",
        "touch-btn-special",
    ]:
        assert page.locator(f'[data-testid="{tid}"]').is_visible(), f"Mobile missing visible {tid}"

    log("mobile: HUD overlap check")
    assert_no_hud_overlap(
        page,
        [
            "#hud header",
            '[data-testid="hud-minimap"]',
            "#army-util-bar",
            "#gk-time",
            '[data-testid="hud-quest"]',
            '[data-testid="touch-joystick"]',
            '[data-testid="touch-btn-interact"]',
            '[data-testid="touch-btn-jump"]',
            '[data-testid="touch-btn-attack"]',
            '[data-testid="touch-btn-special"]',
        ],
        "mobile-play",
    )

    log("mobile: CDP touch joystick movement + zero drift")
    stick_box = page.locator('[data-testid="touch-joystick"]').bounding_box()
    assert stick_box is not None
    cx = stick_box["x"] + stick_box["width"] / 2
    cy = stick_box["y"] + stick_box["height"] / 2

    before = page.evaluate("() => window.__GAME_QA__.getState().player")
    cdp = ctx.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": cx, "y": cy, "id": 1}]})
    for step in range(1, 13):
        ty = cy - 36 * (step / 12.0)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": cx, "y": ty, "id": 1}]})
        page.wait_for_timeout(120)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.evaluate("() => window.dispatchEvent(new Event('blur'))")
    page.wait_for_timeout(550)

    after = page.evaluate("() => window.__GAME_QA__.getState()")
    moved = math.hypot(after["player"]["x"] - before["x"], after["player"]["z"] - before["z"])
    log(f"mobile: touch moved={moved:.2f}m")
    assert moved > 0.6, f"Mobile touch joystick failed to move player enough: moved={moved:.3f}m"
    assert abs(after["controls"]["moveX"]) < 0.01 and abs(after["controls"]["moveY"]) < 0.01, (
        f"Mobile post-release control vector non-zero: {after['controls']}"
    )
    page.wait_for_timeout(600)
    settled = page.evaluate("() => window.__GAME_QA__.getState().player")
    drift = math.hypot(settled["x"] - after["player"]["x"], settled["z"] - after["player"]["z"])
    assert drift < 0.08, f"Mobile post-release drift detected: {drift:.3f}m"

    log("mobile: shot6 (06-gameplay-mobile.png)")
    shot6 = SHOT_DIR / "06-gameplay-mobile.png"
    s6_stats = take_shot(page, shot6)

    assert not c_errs, f"Mobile console.error(s): {c_errs}"
    assert not p_errs, f"Mobile pageerror(s): {p_errs}"
    assert not h_errs, f"Mobile HTTP/network error(s): {h_errs}"

    log("mobile: PASS")
    ctx.close()
    return {
        "render": st["render"],
        "touch_moved_m": round(moved, 2),
        "touch_drift_m": round(drift, 4),
        "screenshots": {
            "05-title-mobile.png": s5_stats,
            "06-gameplay-mobile.png": s6_stats,
        },
    }


def main() -> int:
    if not SITE_DIR.is_dir() or not (SITE_DIR / "index.html").is_file():
        print(f"ERROR: Staged site missing at {SITE_DIR}", file=sys.stderr)
        return 1
    SHOT_DIR.mkdir(parents=True, exist_ok=True)

    httpd, port = start_server(SITE_DIR)
    origin = f"http://127.0.0.1:{port}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=SWIFTSHADER_ARGS)
            try:
                desktop = run_desktop_qa(browser, origin, origin)
                mobile = run_mobile_qa(browser, origin, origin)
            finally:
                browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    summary = {"status": "PASS", "site": str(SITE_DIR), "screenshotsDir": str(SHOT_DIR), "desktop": desktop, "mobile": mobile}
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
