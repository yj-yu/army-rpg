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


def verify_minimap_anti_flicker(page) -> dict[str, Any]:
    """Sample dedicated #army-tactical-radar across 10 consecutive RAF frames while stationary.
    Enforces:
      - Strictly ONE [data-testid='hud-minimap'] element (#army-tactical-radar)
      - Legacy #mini, #hint, #gk-time completely hidden (display === 'none')
      - ZERO stroboscopic alternation / pixel flicker across 10 consecutive frames!
    """
    report = page.evaluate(
        """() => new Promise((resolve) => {
            const minimaps = Array.from(document.querySelectorAll('[data-testid="hud-minimap"]'));
            const legacyMini = document.getElementById('mini');
            const legacyHint = document.getElementById('hint');
            const legacyClock = document.getElementById('gk-time');
            const isHidden = (el) => !el || el.hidden || getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden';
            const radar = minimaps[0];
            if (!radar || typeof radar.getContext !== 'function') {
                return resolve({ ok: false, reason: 'missing_radar', count: minimaps.length });
            }
            const ctx = radar.getContext('2d');
            const frames = [];
            let prev = null;
            let maxDelta = 0;
            const means = [];
            function sample() {
                const img = ctx.getImageData(0, 0, radar.width, radar.height).data;
                let sum = 0;
                for (let i = 0; i < img.length; i += 4) {
                    sum += (img[i] + img[i + 1] + img[i + 2]) / 3;
                }
                const mean = sum / (img.length / 4);
                means.push(Number(mean.toFixed(2)));
                if (prev) {
                    let diff = 0;
                    for (let i = 0; i < img.length; i += 4) {
                        diff += Math.abs(img[i] - prev[i]) + Math.abs(img[i + 1] - prev[i + 1]) + Math.abs(img[i + 2] - prev[i + 2]);
                    }
                    const meanDelta = diff / ((img.length / 4) * 3);
                    if (meanDelta > maxDelta) maxDelta = meanDelta;
                }
                prev = new Uint8ClampedArray(img);
                frames.push(mean);
                if (frames.length >= 10) {
                    const meanSpan = Math.max(...means) - Math.min(...means);
                    resolve({
                        ok: true,
                        count: minimaps.length,
                        radarId: radar.id,
                        legacyMiniHidden: isHidden(legacyMini),
                        legacyHintHidden: isHidden(legacyHint),
                        legacyClockHidden: isHidden(legacyClock),
                        sampledFrames: frames.length,
                        maxFrameDelta: Number(maxDelta.toFixed(4)),
                        meanLumaSpan: Number(meanSpan.toFixed(4)),
                        meanLuma: Number(means[0].toFixed(2)),
                    });
                } else {
                    requestAnimationFrame(sample);
                }
            }
            requestAnimationFrame(sample);
        })"""
    )
    assert report.get("ok") is True, f"Anti-flicker probe failed: {report}"
    assert report["count"] == 1, f"Expected strictly 1 hud-minimap, got {report['count']}"
    assert report["radarId"] == "army-tactical-radar", f"Expected #army-tactical-radar, got {report['radarId']}"
    assert report["legacyMiniHidden"] is True, f"Legacy #mini is not hidden: {report}"
    assert report["legacyHintHidden"] is True, f"Legacy #hint is not hidden: {report}"
    assert report["legacyClockHidden"] is True, f"Legacy #gk-time is not hidden: {report}"
    assert report["sampledFrames"] == 10, f"Expected 10 frames, got {report}"
    assert report["maxFrameDelta"] < 1.5, f"Minimap flicker detected across 10 frames: {report}"
    assert report["meanLumaSpan"] < 1.5, f"Minimap brightness alternation detected: {report}"
    assert report["meanLuma"] < 85.0, f"Radar appears overwritten by bright legacy minimap (luma={report['meanLuma']})"
    return report


def assert_unobstructed_viewport(page, selectors: list[str], min_clear_ratio: float = 0.85) -> float:
    ratio = page.evaluate(
        """(sels) => {
            const total = window.innerWidth * window.innerHeight;
            let used = 0;
            for (const sel of sels) {
                const el = document.querySelector(sel);
                if (!el) continue;
                const st = getComputedStyle(el);
                if (el.hidden || st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) used += r.width * r.height;
            }
            return Number((1 - used / total).toFixed(4));
        }""",
        selectors,
    )
    assert ratio >= min_clear_ratio, f"Live HUD covers too much viewport: clear_ratio={ratio:.3f} < {min_clear_ratio}"
    return ratio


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
    all_12_rooms = [
        "barracks", "px", "canteen", "gym",
        "hq", "guard_post", "supply_shed", "washroom",
        "ammo_depot", "parade_podium", "village_shop", "village_hall",
    ]
    for b_id in all_12_rooms:
        assert b_id in st["enterableBuildings"], f"Missing enterable building {b_id}: {st['enterableBuildings']}"

    log("desktop: minimap anti-flicker (10-frame), declutter & HUD overlap check")
    minimap_std = verify_minimap_non_blank(page)
    anti_flicker = verify_minimap_anti_flicker(page)
    log(f"desktop: anti-flicker={anti_flicker}")
    assert page.locator("#hint").is_hidden(), "#hint must be hidden from live gameplay HUD"
    assert page.locator("#mini").is_hidden(), "Legacy #mini must be hidden from live gameplay HUD"
    assert page.locator("#gk-time").is_hidden(), "Legacy #gk-time must be hidden from live gameplay HUD"
    assert page.locator("#army-hotbar").is_visible(), "Quick-Slot Hotbar #army-hotbar must be visible"
    desktop_hud_sels = [
        "#hud header",
        '[data-testid="hud-minimap"]',
        "#army-radar-sub",
        "#army-util-bar",
        '[data-testid="hud-quest"]',
        "#army-hotbar",
    ]
    assert_no_hud_overlap(page, desktop_hud_sels, "desktop-play")
    clear_ratio = assert_unobstructed_viewport(page, desktop_hud_sels, min_clear_ratio=0.85)
    log(f"desktop: clear 3D viewport ratio={clear_ratio * 100:.1f}%")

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

    log("desktop: enter/exit all 12 canonical interiors + capture barracks/hq/guard_post/village_shop")
    s3_stats = {}
    s7_stats = {}
    s8_stats = {}
    s9_stats = {}
    shot_map = {
        "barracks": ("03-barracks-interior-desktop.png", "s3"),
        "hq": ("07-hq-interior-desktop.png", "s7"),
        "guard_post": ("08-guard-post-desktop.png", "s8"),
        "village_shop": ("09-village-shop-desktop.png", "s9"),
    }
    for room_id in all_12_rooms:
        assert page.evaluate("(id) => window.__GAME_QA__.enterBuilding(id)", room_id) is True
        page.wait_for_timeout(120)
        ist = page.evaluate("() => window.__GAME_QA__.getState()")
        assert ist["insideBuilding"] is True and ist["interior"] == room_id, f"Enter {room_id} failed: {ist}"
        assert page.locator('[data-testid="interior-banner"]').is_visible(), f"interior-banner hidden in {room_id}"
        assert_no_hud_overlap(
            page,
            [
                "#hud header",
                '[data-testid="interior-banner"]',
                '[data-testid="hud-minimap"]',
                "#army-radar-sub",
                "#army-util-bar",
                '[data-testid="hud-quest"]',
                "#army-hotbar",
            ],
            f"desktop-interior-{room_id}",
        )
        if room_id in shot_map:
            fname, key = shot_map[room_id]
            log(f"desktop: shot ({fname})")
            st_shot = take_shot(page, SHOT_DIR / fname)
            if key == "s3":
                s3_stats = st_shot
            elif key == "s7":
                s7_stats = st_shot
            elif key == "s8":
                s8_stats = st_shot
            elif key == "s9":
                s9_stats = st_shot
        if room_id == "village_hall":
            page.locator('[data-testid="interior-banner"]').click()
        else:
            assert page.evaluate("() => window.__GAME_QA__.exitBuilding()") is True
        page.wait_for_timeout(100)
        ost = page.evaluate("() => window.__GAME_QA__.getState()")
        assert ost["insideBuilding"] is False and ost["interior"] is None, f"Exit {room_id} failed: {ost}"
        assert page.locator('[data-testid="interior-banner"]').is_hidden(), f"interior-banner still visible after exiting {room_id}"

    log("desktop: warp lake + shot4")
    assert page.evaluate("() => window.__GAME_QA__.warpTo('lake')") is True
    page.wait_for_timeout(160)
    shot4 = SHOT_DIR / "04-village-lake-desktop.png"
    s4_stats = take_shot(page, shot4)

    log("desktop: Like-a-Dragon cutscene + shot10 (10-cutscene-desktop.png)")
    assert page.evaluate("() => window.__GAME_QA__.warpTo('parade_ground')") is True
    page.wait_for_timeout(120)
    assert page.evaluate("() => window.__GAME_QA__.triggerCutscene('haengbogwan_entry')") is True
    page.wait_for_timeout(200)
    cst = page.evaluate("() => window.__GAME_QA__.getState()")
    assert cst["mode"] == "cutscene" and cst["activeCutscene"] == "haengbogwan_entry", f"Cutscene state mismatch: {cst}"
    assert page.locator('[data-testid="cutscene-overlay"]').is_visible()
    assert len(page.locator('[data-testid="cutscene-caption"]').inner_text().strip()) > 0
    s10_stats = take_shot(page, SHOT_DIR / "10-cutscene-desktop.png")
    page.locator('[data-testid="btn-cutscene-next"]').click()
    page.wait_for_timeout(120)
    assert page.evaluate("() => window.__GAME_QA__.getState().mode") == "cutscene"
    page.locator('[data-testid="btn-cutscene-skip"]').click()
    page.wait_for_timeout(120)
    after_cs = page.evaluate("() => window.__GAME_QA__.getState()")
    assert after_cs["mode"] == "play" and after_cs["activeCutscene"] is None, f"Cutscene skip failed: {after_cs}"

    log("desktop: slapstick action KeyJ/KeyK + shot11 (11-slapstick-desktop.png)")
    before_ono = page.evaluate("() => window.__GAME_QA__.getState().onomatopoeiaCount")
    page.keyboard.press("KeyJ")
    page.wait_for_timeout(140)
    # Wait for GPU idle before firing KeyK so the floating Korean callout & PBR shockwave ring appear live in the PNG
    page.evaluate(
        """() => new Promise((resolve) => {
            const deadline = performance.now() + 8000;
            function step() {
                const pbr = window.__g && window.__g.armyPBR;
                if (pbr && typeof pbr.isGpuIdle === 'function' && !pbr.isGpuIdle() && performance.now() < deadline) {
                    requestAnimationFrame(step);
                    return;
                }
                resolve(true);
            }
            requestAnimationFrame(step);
        })"""
    )
    page.keyboard.press("KeyK")
    page.wait_for_timeout(80)
    after_ono = page.evaluate("() => window.__GAME_QA__.getState().onomatopoeiaCount")
    assert after_ono > before_ono, f"Slapstick did not increment onomatopoeiaCount: {before_ono} -> {after_ono}"
    s11_stats = take_shot(page, SHOT_DIR / "11-slapstick-desktop.png")

    log("desktop: 5-tier rank progression & grantProgress check")
    for idx, rank_id in enumerate(["신병", "이등병", "일병", "상병", "말년병장"]):
        assert page.evaluate("([r, x]) => window.__GAME_QA__.grantProgress({ rank: r, xp: x })", [rank_id, (idx + 1) * 350]) is True
        rst = page.evaluate("() => window.__GAME_QA__.getState()")
        assert rank_id in rst["player"]["rankOrTitle"], f"Expected rank {rank_id}, got {rst['player']}"
        assert rank_id in page.locator('[data-testid="hud-rank"]').inner_text(), f"hud-rank missing {rank_id}"
    assert page.evaluate("() => window.__GAME_QA__.grantProgress({ rank: '일병', xp: 450 })") is True

    log("desktop: [1-4] Quick-Slot Hotbar + 6-Tab Online-Game System Menu + 3D Beacon + Fast Travel")
    before_mandu = page.evaluate("() => window.__g.armySystem.getState().inventory.px_mandu")
    before_hunger = page.evaluate("() => window.__g.armySystem.getState().needs.hunger")
    page.keyboard.press("Digit1")
    page.wait_for_timeout(150)
    after_mandu = page.evaluate("() => window.__g.armySystem.getState().inventory.px_mandu")
    after_hunger = page.evaluate("() => window.__g.armySystem.getState().needs.hunger")
    assert after_mandu == before_mandu - 1, f"Hotbar [1] did not consume PX mandu: {before_mandu} -> {after_mandu}"
    assert after_hunger < before_hunger, f"Hotbar [1] did not lower Private hunger: {before_hunger} -> {after_hunger}"

    # Open 6-Tab System Menu via btn-menu
    page.locator('[data-testid="btn-menu"]').click()
    page.wait_for_timeout(180)
    assert page.locator('[data-testid="system-menu"]').is_visible(), "6-Tab System Menu did not open on btn-menu click"
    # Verify Tab 1 (Character + Private Life Sim + Equipment) & capture screenshot 12
    assert "이병 병영 생활 지표" in page.locator("#army-sys-content").inner_text()
    s12_stats = take_shot(page, SHOT_DIR / "12-system-menu-desktop.png")
    page.locator('[data-equip="golden_shovel"]').click()
    page.wait_for_timeout(100)
    assert page.evaluate("() => window.__g.armySystem.getState().equipped.tool") == "golden_shovel"

    # Tab 2 (Inventory)
    page.locator("#army-tab-inventory").click()
    page.wait_for_timeout(100)
    page.locator('[data-item-id="matstar"]').click()
    page.wait_for_timeout(80)
    before_matstar = page.evaluate("() => window.__g.armySystem.getState().inventory.matstar")
    page.locator("#army-inv-action-btn").click()
    page.wait_for_timeout(100)
    assert page.evaluate("() => window.__g.armySystem.getState().inventory.matstar") == before_matstar - 1

    # Tab 3 (Quests + 3D Objective Waypoint Beacon)
    page.locator("#army-tab-quests").click()
    page.wait_for_timeout(100)
    page.locator('[data-track-id="obj_hq"]').click()
    page.wait_for_timeout(100)
    beacon_info = page.evaluate(
        """() => ({
            tracked: window.__g.armySystem.getTrackedObjective()?.id || null,
            beaconVisible: Boolean(window.__g.armySystem.getBeacon()?.visible),
            pbr: window.__GAME_QA__.getState().render
        })"""
    )
    assert beacon_info["tracked"] == "obj_hq" and beacon_info["beaconVisible"] is True, f"3D beacon failed: {beacon_info}"
    assert beacon_info["pbr"]["pbrRealistic"] is True and beacon_info["pbr"]["celShaded"] is False

    # Tab 4 (Interactive World Map + Fast Travel) & capture screenshot 13
    page.locator("#army-tab-worldmap").click()
    page.wait_for_timeout(150)
    assert page.locator("#army-worldmap-canvas").is_visible()
    s13_stats = take_shot(page, SHOT_DIR / "13-worldmap-menu-desktop.png")
    page.locator('[data-room-id="px"]').click()
    page.wait_for_timeout(80)
    page.locator("#army-fast-enter").click()
    page.wait_for_timeout(180)
    assert page.locator('[data-testid="system-menu"]').is_hidden(), "Fast Travel did not close System Menu"
    ft_state = page.evaluate("() => window.__GAME_QA__.getState()")
    assert ft_state["insideBuilding"] is True and ft_state["interior"] == "px", f"Fast Travel enter PX failed: {ft_state}"
    assert page.evaluate("() => window.__GAME_QA__.exitBuilding()") is True
    page.wait_for_timeout(100)

    # Re-open via Escape, inspect Tab 5 (Controls) & Tab 6 (Settings live exposure) and close via Escape
    page.keyboard.press("Escape")
    page.wait_for_timeout(140)
    assert page.locator('[data-testid="system-menu"]').is_visible(), "Escape did not open 6-Tab System Menu"
    page.locator("#army-tab-controls").click()
    page.wait_for_timeout(80)
    assert "WASD" in page.locator("#army-sys-content").inner_text() or "이동" in page.locator("#army-sys-content").inner_text()
    page.locator("#army-tab-settings").click()
    page.wait_for_timeout(80)
    page.evaluate(
        """() => {
            const el = document.getElementById('army-set-exp');
            el.value = '1.22';
            el.dispatchEvent(new Event('input', { bubbles: true }));
        }"""
    )
    page.wait_for_timeout(80)
    assert abs(page.evaluate("() => window.__g.armyPBR.getSettings().exposure") - 1.22) < 0.02
    page.keyboard.press("Escape")
    page.wait_for_timeout(140)
    assert page.locator('[data-testid="system-menu"]').is_hidden(), "Escape did not close 6-Tab System Menu"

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
        "anti_flicker": anti_flicker,
        "clear_viewport_ratio": clear_ratio,
        "wasd_moved_m": round(moved, 2),
        "wasd_drift_m": round(drift, 4),
        "audio_resume_guard": audio_guard,
        "screenshots": {
            "01-title-desktop.png": s1_stats,
            "02-parade-desktop.png": s2_stats,
            "03-barracks-interior-desktop.png": s3_stats,
            "04-village-lake-desktop.png": s4_stats,
            "07-hq-interior-desktop.png": s7_stats,
            "08-guard-post-desktop.png": s8_stats,
            "09-village-shop-desktop.png": s9_stats,
            "10-cutscene-desktop.png": s10_stats,
            "11-slapstick-desktop.png": s11_stats,
            "12-system-menu-desktop.png": s12_stats,
            "13-worldmap-menu-desktop.png": s13_stats,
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

    log("mobile: anti-flicker, hidden legacy HUD & HUD overlap check")
    assert page.locator("#hint").is_hidden(), "Mobile #hint must be hidden"
    assert page.locator("#mini").is_hidden(), "Mobile legacy #mini must be hidden"
    assert page.locator("#gk-time").is_hidden(), "Mobile legacy #gk-time must be hidden"
    assert page.locator("#army-hotbar").is_visible(), "Mobile #army-hotbar must be visible"
    assert_no_hud_overlap(
        page,
        [
            "#hud header",
            '[data-testid="hud-minimap"]',
            "#army-radar-sub",
            "#army-util-bar",
            '[data-testid="hud-quest"]',
            "#army-hotbar",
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

    log("mobile: open 6-Tab System Menu + shot14 (14-system-menu-mobile.png)")
    page.locator('[data-testid="btn-menu"]').click()
    page.wait_for_timeout(180)
    assert page.locator('[data-testid="system-menu"]').is_visible()
    s14_stats = take_shot(page, SHOT_DIR / "14-system-menu-mobile.png")
    page.locator("#army-sys-close").click()
    page.wait_for_timeout(120)
    assert page.locator('[data-testid="system-menu"]').is_hidden()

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
            "14-system-menu-mobile.png": s14_stats,
        },
    }



def run_avatar_recovery_qa(browser, base_url: str, mobile: bool) -> dict[str, Any]:
    """Exercise the shared avatar failure/retry through the actual Army wardrobe menu."""
    label = "mobile" if mobile else "desktop"
    options = {"viewport": {"width": 390, "height": 844}, "has_touch": True,
               "is_mobile": True, "device_scale_factor": 2} if mobile else {
                   "viewport": {"width": 1280, "height": 720}, "device_scale_factor": 1}
    ctx = browser.new_context(**options)
    page = ctx.new_page()
    page.set_default_timeout(45000)
    manifests = []
    page_errors = []
    page.on("pageerror", lambda error: page_errors.append(str(error)))
    attached = """() => {
    const k = window.__g, a = k?.avatar, p = k?.player;
    let o = a?.model;
    while (o && o !== p?.mesh) o = o.parent;
    return a?.status === "ready" && a.skinCount > 0 && o === p?.mesh &&
        p.mesh.visible && p.mesh.userData.figure.visible === false;
}"""
    fallback = """() => {
    const k = window.__g, p = k?.player;
    return k?.avatar?.status === "failed" && !k.avatar.model &&
        p?.mesh?.visible && p.mesh.userData.figure.visible === true;
}"""
    saved = """() => window.__g?.avatar?.status === "ready" &&
    window.__g.avatar.profile?.preset === "army-pt"
"""

    def intercept_manifest(route):
        manifests.append(route.request.url)
        if len(manifests) == 1:
            # Invalid JSON with HTTP 200 isolates the expected failure from network errors.
            route.fulfill(status=200, content_type="application/json", body="{")
        else:
            route.continue_()

    def press(selector):
        target = page.locator(selector)
        if mobile:
            target.tap()
        else:
            target.click()

    def open_wardrobe():
        press('[data-testid="btn-menu"]')
        press("#army-tab-character")
        press("#army-open-wardrobe")

    try:
        page.route("**/avatar-assets/manifest.json*", intercept_manifest)
        page.goto(f"{base_url}/army-rpg/?qa=1&gfx=low&weather=off", wait_until="domcontentloaded")
        wait_ready(page)
        press('[data-testid="btn-start"]')
        page.wait_for_function(fallback, timeout=45000)
        take_shot(page, SHOT_DIR / f"avatar-fallback-{label}.png")
        assert len(manifests) == 1, f"{label}: fallback retried without user input: {manifests}"

        open_wardrobe()
        page.wait_for_function(attached, timeout=90000)
        assert len(manifests) == 2 and manifests[0] == manifests[1], f"{label}: unexpected manifest retry: {manifests}"
        assert "?v=" in manifests[1], f"{label}: unversioned manifest: {manifests[1]}"
        take_shot(page, SHOT_DIR / f"avatar-recovered-{label}.png")

        open_wardrobe()
        dialog = page.locator("#avatar-wardrobe")
        dialog.wait_for(state="visible")
        preset = dialog.locator(".aw-chips").first.locator("button").filter(has_text="체육복").filter(has_not_text="B")
        if mobile:
            preset.tap()
        else:
            preset.click()
        page.wait_for_function(saved, timeout=60000)
        take_shot(page, SHOT_DIR / f"avatar-wardrobe-{label}.png")
        press("#avatar-wardrobe .aw-ok")
        dialog.wait_for(state="hidden")
        assert page.evaluate("() => JSON.parse(localStorage.getItem('army.avatar.v1')).preset") == "army-pt"
        assert len(manifests) == 2, f"{label}: unexpected additional manifest request"
        page.reload(wait_until="domcontentloaded")
        wait_ready(page)
        press('[data-testid="btn-start"]')
        page.wait_for_function(attached, timeout=90000)
        page.wait_for_function(saved, timeout=60000)
        assert len(manifests) == 3 and len(set(manifests)) == 1, f"{label}: reload changed asset version: {manifests}"
        assert not page_errors, f"{label}: unexpected page errors: {page_errors}"
        log(f"{label}: avatar recovery PASS (versioned manifest, attached player, Army PT preset persisted)")
        return {"manifest_requests": len(manifests), "preset": "army-pt", "skin_count": page.evaluate("() => window.__g.avatar.skinCount")}
    finally:
        ctx.close()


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
                recovery = {label: run_avatar_recovery_qa(browser, origin, label == 'mobile') for label in ('desktop', 'mobile')}
            finally:
                browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    summary = {"status": "PASS", "site": str(SITE_DIR), "screenshotsDir": str(SHOT_DIR), "desktop": desktop, "mobile": mobile, "avatarRecovery": recovery}
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
