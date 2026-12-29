"""Generate original cinematic night-forest ambient backgrounds.

The site's "白子诩 · 实验场" skin switches between four moods. Each mood gets a
1920x1200 JPEG drawn entirely from code (Pillow + numpy) -- no stock photos, no
network assets. The imagery is deliberately abstract: a deep, quiet forest
clearing on the left for light typography, with a soft golden / emerald / cyan /
ember glow, out-of-focus bokeh, drifting fireflies, light shafts in fog, dark
tree and fern silhouettes, vignette and fine film grain toward the right.

Run with the system Python that ships Pillow + numpy (the Homebrew ``python3``
on the original dev machine has neither, so the explicit path matters):

    /usr/bin/python3 scripts/generate_ambient.py

Every theme is seeded, so repeated runs reproduce the same files. Output:

    public/assets/ambient-nightfall.jpg  (default: deep green-black + warm gold)
    public/assets/ambient-moss.jpg       (moss green + emerald / lime)
    public/assets/ambient-tide.jpg       (deep sea blue + cyan)
    public/assets/ambient-ember.jpg      (dark red-black + ember orange)

Each JPEG is saved at quality 88 and automatically steps down within 82-88 if
an image ever exceeds its 450 KB budget, keeping the composition identical.
"""
from __future__ import annotations

import argparse
import io
import math
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "assets"
W, H = 1920, 1200

# Pixel grids (0..1 normalised for geometry, pixel coordinates for sprites).
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
XN = XX / (W - 1)
YN = YY / (H - 1)
LUM = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)


# --------------------------------------------------------------------------
# Small numeric helpers
# --------------------------------------------------------------------------
def hex_rgb(value: str) -> np.ndarray:
    value = value.lstrip("#")
    return np.array([int(value[i : i + 2], 16) / 255.0 for i in (0, 2, 4)], dtype=np.float32)


def smoothstep(edge0: float, edge1: float, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def gaussian_blur(arr: np.ndarray, sigma: float) -> np.ndarray:
    """Exact gaussian blur through FFT (Pillow cannot blur float images)."""
    if sigma <= 0.05:
        return arr
    squeeze = arr.ndim == 2
    data = arr[..., None] if squeeze else arr
    h, w, c = data.shape
    pad = int(math.ceil(sigma * 3.0))
    padded = np.pad(data, ((pad, pad), (pad, pad), (0, 0)), mode="reflect")
    ph, pw = padded.shape[:2]
    fy = np.fft.fftfreq(ph)[:, None]
    fx = np.fft.rfftfreq(pw)[None, :]
    kernel = np.exp(-2.0 * (np.pi**2) * (sigma**2) * (fx**2 + fy**2)).astype(np.float32)
    out = np.empty_like(padded)
    for i in range(c):
        out[..., i] = np.fft.irfft2(np.fft.rfft2(padded[..., i]) * kernel, s=(ph, pw))
    out = out[pad : pad + h, pad : pad + w]
    return out[..., 0] if squeeze else out


def fbm(
    rng: np.random.Generator,
    base=(3, 4),
    octaves: int = 5,
    persistence: float = 0.55,
    lacunarity: float = 2.0,
    size=(W, H),
) -> np.ndarray:
    """Smooth fractal value noise in 0..1, built by bicubic-upsampling grids."""
    w, h = size
    field = np.zeros((h, w), dtype=np.float32)
    amp, total = 1.0, 0.0
    cols, rows = float(base[0]), float(base[1])
    for _ in range(octaves):
        grid = rng.random((max(2, int(round(rows))), max(2, int(round(cols))))).astype(np.float32)
        up = np.asarray(
            Image.fromarray(grid).resize((w, h), Image.Resampling.BICUBIC), dtype=np.float32
        )
        field += up * amp
        total += amp
        amp *= persistence
        cols *= lacunarity
        rows *= lacunarity
    field /= total
    lo, hi = float(field.min()), float(field.max())
    return (field - lo) / (hi - lo + 1e-8)


def uv_noise(rng: np.random.Generator, u, v, su: float, sv: float, grid: int = 32) -> np.ndarray:
    """Tileable value noise sampled in beam-local (u, v) space for filament streaks."""
    g = rng.random((grid, grid)).astype(np.float32)
    fu = np.mod(u * su, 1.0) * grid
    fv = np.mod(v * sv, 1.0) * grid
    iu = np.floor(fu).astype(np.int32)
    iv = np.floor(fv).astype(np.int32)
    tu = fu - iu
    tv = fv - iv
    tu = tu * tu * (3.0 - 2.0 * tu)
    tv = tv * tv * (3.0 - 2.0 * tv)
    iu1 = np.mod(iu + 1, grid)
    iv1 = np.mod(iv + 1, grid)
    iu = np.mod(iu, grid)
    iv = np.mod(iv, grid)
    n00, n10 = g[iv, iu], g[iv, iu1]
    n01, n11 = g[iv1, iu], g[iv1, iu1]
    return (n00 * (1 - tu) + n10 * tu) * (1 - tv) + (n01 * (1 - tu) + n11 * tu) * tv


def warped_glow(
    rng: np.random.Generator,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    power: float = 1.0,
    warp: float = 0.06,
) -> np.ndarray:
    """Elliptical gaussian light with organic, noise-warped falloff."""
    wx = fbm(rng, base=(2, 3), octaves=4) - 0.5
    wy = fbm(rng, base=(2, 3), octaves=4) - 0.5
    gx = XN + wx * warp * 2.0
    gy = YN + wy * warp * 2.0
    d = ((gx - cx) / rx) ** 2 + ((gy - cy) / ry) ** 2
    return np.exp(-d * power)


def soft_clip(img: np.ndarray, knee: float = 0.68) -> np.ndarray:
    """Linear below the knee, exponential highlight shoulder above it."""
    if knee >= 1.0:
        return np.clip(img, 0.0, 1.0)
    over = np.maximum(img - knee, 0.0)
    return np.where(img <= knee, img, knee + (1.0 - knee) * (1.0 - np.exp(-over / (1.0 - knee))))


# --------------------------------------------------------------------------
# Base + glows
# --------------------------------------------------------------------------
def add_base(img: np.ndarray, rng: np.random.Generator, pal: dict) -> None:
    shadow, deep = pal["shadow"], pal["deep"]
    grad = np.clip(0.22 * XN + 0.78 * YN, 0.0, 1.0)
    img[:] = shadow + (deep - shadow) * grad[..., None]
    # Slow colour clouds so the dark never reads as a flat fill.
    cloud = fbm(rng, base=(2, 3), octaves=4, persistence=0.58)
    img += cloud[..., None] * deep * 0.35
    img += (deep * 0.20) * (1.0 - smoothstep(0.0, 0.55, YN))[..., None]


def add_glows(img: np.ndarray, rng: np.random.Generator, pal: dict, glows) -> None:
    haze = 0.58 + 0.42 * fbm(rng, base=(2, 3), octaves=5, persistence=0.55)
    for cx, cy, rx, ry, strength, power, color_key, warp in glows:
        m = warped_glow(rng, cx, cy, rx, ry, power, warp) * haze
        img += m[..., None] * pal[color_key] * strength


# --------------------------------------------------------------------------
# Light shafts
# --------------------------------------------------------------------------
def add_beams(img: np.ndarray, rng: np.random.Generator, pal: dict, cfg: dict) -> None:
    if not cfg:
        return
    ox, oy = cfg["origin"][0] * W, cfg["origin"][1] * H
    ang = math.radians(cfg["angle"])
    dx, dy = -math.cos(ang), math.sin(ang)
    u = (XX - ox) * dx + (YY - oy) * dy
    v = -(XX - ox) * dy + (YY - oy) * dx

    # Broad, slow filaments along the beam direction. Kept low-contrast and
    # blurred afterwards so shafts read as fog-lit volumes, never as hatching.
    n1 = uv_noise(rng, u, v, 1.0 / 520.0, 1.0 / 150.0)
    n2 = uv_noise(rng, u, v, 1.0 / 230.0, 1.0 / 64.0)
    breakup = np.clip(0.5 + 1.0 * (0.68 * n1 + 0.32 * n2 - 0.5), 0.0, 1.0)

    layer = np.zeros((H, W), dtype=np.float32)
    lo, hi = cfg["offsets"]
    count = cfg["count"]
    bias = cfg.get("bias", 1.4)
    for i in range(count):
        r = rng.random()
        off = lo + (hi - lo) * (r**bias) + rng.uniform(-0.4, 0.4) * (hi - lo) / count
        width = rng.uniform(*cfg["width"])
        strength = rng.uniform(*cfg["strength"])
        curve = rng.uniform(*cfg["curve"])
        decay = rng.uniform(*cfg["decay"])
        vv = v - off - curve * (u / 1000.0) ** 2
        across = np.exp(-0.5 * (vv / width) ** 2)
        along = smoothstep(0.0, cfg.get("fade_in", 150.0), u) * np.exp(-np.maximum(u, 0.0) / decay)
        layer += strength * across * along

    bmin = cfg.get("breakup", 0.35)
    layer *= bmin + (1.0 - bmin) * breakup
    blur = cfg.get("blur", 10.0)
    if blur > 0:
        layer = gaussian_blur(layer, blur)
    l0, l1, lmin = cfg.get("left_fade", (0.12, 0.60, 0.14))
    layer *= lmin + (1.0 - lmin) * smoothstep(l0, l1, XN)
    img += layer[..., None] * pal[cfg.get("color", "glow")] * cfg.get("gain", 1.0)


# --------------------------------------------------------------------------
# Trunks, branches, canopy, fronds (dark silhouettes with rim light)
# --------------------------------------------------------------------------
def trunk_mask(tr: dict) -> np.ndarray:
    n = 56
    ts = np.linspace(-0.10, 1.12, n)
    top, base = tr["top"], tr["base"]
    phase = tr.get("phase", 0.0)
    cx = (
        top + (base - top) * ts + tr.get("sway", 0.0) * 0.014 * np.sin(ts * math.pi * 1.6 + phase)
    ) * W
    w = tr["top_w"] + (tr["base_w"] - tr["top_w"]) * ts
    w = w * (1.0 + 0.10 * np.sin(ts * 3.7 + phase * 1.9) + 0.05 * np.sin(ts * 9.1 + phase * 0.7))
    # Root flare near the forest floor makes the silhouette read as a trunk.
    w = w * (1.0 + tr.get("flare", 0.0) * smoothstep(0.70, 1.08, ts))
    w = np.maximum(w, 2.0)
    ys = ts * H
    left = list(zip(cx - w / 2.0, ys))
    right = list(zip(cx + w / 2.0, ys))
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).polygon(left + right[::-1], fill=255)
    im = im.filter(ImageFilter.GaussianBlur(tr.get("blur", 8.0)))
    return np.asarray(im, dtype=np.float32) / 255.0


def edge_light(mask: np.ndarray, side: str, shift: int, glow_map: np.ndarray) -> np.ndarray:
    """Bright rim on the edge of a silhouette facing the light, gated by glow_map."""
    if side == "left":
        edge = np.clip(mask - np.roll(mask, shift, axis=1), 0.0, 1.0)
    else:
        edge = np.clip(mask - np.roll(mask, -shift, axis=1), 0.0, 1.0)
    edge = gaussian_blur(edge, max(1.2, shift * 0.6))
    return edge * np.clip(glow_map, 0.0, 1.0)


def add_trunks(
    img: np.ndarray, rng: np.random.Generator, pal: dict, trunks, glow_map: np.ndarray
) -> None:
    for tr in trunks or []:
        m = trunk_mask(tr)
        img *= (1.0 - tr.get("shade", 0.8) * m)[..., None]
        rim = tr.get("rim", 0.0)
        if rim > 0:
            edge = edge_light(m, tr.get("rim_side", "right"), tr.get("rim_shift", 8), glow_map)
            img += edge[..., None] * pal[tr.get("rim_color", "glow")] * rim


def _bezier(p0, p1, p2, t: float):
    it = 1.0 - t
    return (
        it * it * p0[0] + 2.0 * it * t * p1[0] + t * t * p2[0],
        it * it * p0[1] + 2.0 * it * t * p1[1] + t * t * p2[1],
    )


def _pointed_leaf(d: ImageDraw.ImageDraw, p, dvec, length: float, width: float) -> None:
    perp = np.array([-dvec[1], dvec[0]], dtype=np.float32)
    tip = p + dvec * length
    a = p + dvec * (length * 0.36) + perp * width
    b = p + dvec * (length * 0.66) + perp * (width * 0.72)
    c = p + dvec * (length * 0.66) - perp * (width * 0.72)
    e = p + dvec * (length * 0.36) - perp * width
    d.polygon([tuple(p), tuple(a), tuple(b), tuple(tip), tuple(c), tuple(e)], fill=255)


def branch_mask(grp: dict) -> np.ndarray:
    """A curved bough with paired pointed leaves -- out-of-focus canopy silhouettes."""
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    base = tuple(np.array(grp["base"], dtype=np.float32) * [W, H])
    ctrl = tuple(np.array(grp["ctrl"], dtype=np.float32) * [W, H])
    tip = tuple(np.array(grp["tip"], dtype=np.float32) * [W, H])
    ts = np.linspace(0.0, 1.0, 52)
    pts = [_bezier(base, ctrl, tip, float(t)) for t in ts]
    w0, w1 = grp.get("width", (28.0, 6.0))
    for i in range(len(ts) - 1):
        w = max(1, int(round(w0 + (w1 - w0) * ts[i])))
        d.line([pts[i], pts[i + 1]], fill=255, width=w)

    leaves = grp.get("leaves", 14)
    lmin, lmax = grp.get("leaf_len", (70.0, 120.0))
    phase = grp.get("phase", 0.0)
    ang = math.radians(grp.get("angle", 54.0))
    leaf_w = grp.get("leaf_width", 0.20)
    for k in range(leaves):
        t = 0.10 + 0.88 * (k + 0.5) / leaves
        p = np.array(_bezier(base, ctrl, tip, t), dtype=np.float32)
        pn = np.array(_bezier(base, ctrl, tip, min(1.0, t + 0.015)), dtype=np.float32)
        tang = pn - p
        tang /= np.linalg.norm(tang) + 1e-6
        length = (lmin + (lmax - lmin) * (0.30 + 0.70 * (1.0 - t))) * (
            0.86 + 0.14 * math.sin(k * 2.1 + phase)
        )
        for side in (-1, 1):
            a = side * ang * (0.85 + 0.22 * math.sin(k * 1.6 + phase + side))
            dvec = np.array(
                [
                    tang[0] * math.cos(a) - tang[1] * math.sin(a),
                    tang[0] * math.sin(a) + tang[1] * math.cos(a),
                ],
                dtype=np.float32,
            )
            _pointed_leaf(d, p + tang * (length * 0.06), dvec, length, length * leaf_w)
    im = im.filter(ImageFilter.GaussianBlur(grp.get("blur", 4.5)))
    return np.asarray(im, dtype=np.float32) / 255.0


def add_branches(img: np.ndarray, pal: dict, branches, glow_map: np.ndarray) -> None:
    for grp in branches or []:
        m = branch_mask(grp)
        img *= (1.0 - grp.get("shade", 0.9) * m)[..., None]
        rim = grp.get("rim", 0.0)
        if rim > 0:
            edge = edge_light(m, grp.get("rim_side", "right"), grp.get("rim_shift", 6), glow_map)
            img += edge[..., None] * pal[grp.get("rim_color", "glow")] * rim


def add_canopy(img: np.ndarray, rng: np.random.Generator, cfg: dict) -> None:
    """Soft, out-of-focus leaf masses hanging from the top and the side corners."""
    if not cfg:
        return
    f1 = fbm(rng, base=(3, 2), octaves=5, persistence=0.60)
    f2 = fbm(rng, base=(9, 6), octaves=4, persistence=0.55)
    f3 = fbm(rng, base=(20, 12), octaves=3, persistence=0.5)
    n = 0.58 * f1 + 0.27 * f2 + 0.15 * f3
    top0, top1 = cfg["top"]
    top = 1.0 - smoothstep(top0, top1, YN)
    left0, left1 = cfg["left"]
    left = 1.0 - smoothstep(left0, left1, XN)
    right0, right1 = cfg["right"]
    right = smoothstep(right0, right1, XN)
    side = np.maximum(left, right * cfg.get("right_weight", 0.85))
    tb = cfg.get("top_base", 0.55)
    w = np.clip(top * (tb + (1.0 - tb) * side), 0.0, 1.0)
    if cfg.get("bottom"):
        b0, b1 = cfg["bottom"]
        bot = smoothstep(b0, b1, YN)
        w = np.maximum(w, bot * np.maximum(left, right * 0.9) * cfg.get("bottom_weight", 0.8))
    t0, t1 = cfg["threshold"]
    mask = smoothstep(t0, t1, n * 0.82 + 0.28 * w) * w
    img *= (1.0 - cfg.get("strength", 0.9) * mask)[..., None]


def frond_mask(grp: dict) -> np.ndarray:
    """One fern frond: a curved tapered stem with paired pointed leaflets."""
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    p0 = tuple(np.array(grp["base"], dtype=np.float32) * [W, H])
    p1 = tuple(np.array(grp["ctrl"], dtype=np.float32) * [W, H])
    p2 = tuple(np.array(grp["tip"], dtype=np.float32) * [W, H])
    ts = np.linspace(0.0, 1.0, 56)
    pts = [_bezier(p0, p1, p2, float(t)) for t in ts]
    stem_w = grp.get("stem_w", 6.0)
    for i in range(len(ts) - 1):
        w = max(1, int(round(stem_w * (1.0 - 0.85 * ts[i]))))
        d.line([pts[i], pts[i + 1]], fill=255, width=w)

    n = grp.get("leaflets", 16)
    leaf_len = grp.get("leaf_len", 150.0)
    ang = math.radians(grp.get("angle", 58.0))
    phase = grp.get("phase", 0.0)
    for k in range(n):
        t = 0.13 + 0.83 * (k + 0.5) / n
        p = np.array(_bezier(p0, p1, p2, t), dtype=np.float32)
        pn = np.array(_bezier(p0, p1, p2, min(1.0, t + 0.012)), dtype=np.float32)
        tang = pn - p
        tang /= np.linalg.norm(tang) + 1e-6
        shape = math.sin(math.pi * min(1.0, max(0.0, (t - 0.04) / 1.0))) ** 0.72
        length = leaf_len * (0.20 + 0.80 * shape) * (0.92 + 0.08 * math.sin(k * 2.3 + phase))
        for side in (-1, 1):
            a = side * ang * (0.92 + 0.12 * math.sin(k * 1.7 + phase + side))
            dvec = np.array(
                [
                    tang[0] * math.cos(a) - tang[1] * math.sin(a),
                    tang[0] * math.sin(a) + tang[1] * math.cos(a),
                ],
                dtype=np.float32,
            )
            tip = p + dvec * length
            perp = np.array([-dvec[1], dvec[0]], dtype=np.float32)
            mid = p + dvec * length * 0.42
            w = max(2.0, length * 0.135)
            d.polygon(
                [tuple(p), tuple(mid + perp * w), tuple(tip), tuple(mid - perp * w)], fill=255
            )
    im = im.filter(ImageFilter.GaussianBlur(grp.get("blur", 2.6)))
    return np.asarray(im, dtype=np.float32) / 255.0


def add_fronds(img: np.ndarray, pal: dict, fronds, glow_map: np.ndarray) -> None:
    for grp in fronds or []:
        m = frond_mask(grp)
        img *= (1.0 - grp.get("shade", 0.92) * m)[..., None]
        rim = grp.get("rim", 0.0)
        if rim > 0:
            edge = edge_light(m, grp.get("rim_side", "right"), grp.get("rim_shift", 5), glow_map)
            img += edge[..., None] * pal[grp.get("rim_color", "glow")] * rim


# --------------------------------------------------------------------------
# Bokeh discs
# --------------------------------------------------------------------------
def add_bokeh(
    buf: np.ndarray,
    cx: float,
    cy: float,
    radius: float,
    color: np.ndarray,
    alpha: float,
    ring: float = 0.5,
    edge: float = 0.22,
) -> None:
    rmax = radius * 1.02
    x0, x1 = max(0, int(cx - rmax)), min(W, int(cx + rmax) + 1)
    y0, y1 = max(0, int(cy - rmax)), min(H, int(cy + rmax) + 1)
    if x1 <= x0 or y1 <= y0:
        return
    dx = np.arange(x0, x1, dtype=np.float32)[None, :] - cx
    dy = np.arange(y0, y1, dtype=np.float32)[:, None] - cy
    r = np.sqrt(dx * dx + dy * dy) / (radius + 1e-6)
    disc = np.clip((1.0 - r) / max(edge, 0.03), 0.0, 1.0)
    disc = disc * disc * (3.0 - 2.0 * disc)
    body = 0.52 + 0.48 * np.clip(r, 0.0, 1.0) ** 2.2
    rim = np.exp(-((r - 0.87) / 0.10) ** 2) * ring
    profile = np.clip(disc * body + disc * rim * 0.55, 0.0, 1.5)
    buf[y0:y1, x0:x1] += profile[..., None] * (color * alpha)


def add_bokeh_clusters(
    img: np.ndarray, rng: np.random.Generator, pal: dict, clusters, phase: str
) -> None:
    for c in clusters or []:
        if c.get("phase", "mid") != phase:
            continue
        colors = [pal["bokeh"][i] for i in c["colors"]]
        for _ in range(c["count"]):
            cx = (c["center"][0] + rng.normal(0.0, c["spread"][0])) * W
            cy = (c["center"][1] + rng.normal(0.0, c["spread"][1])) * H
            r = rng.uniform(*c["radius"])
            a = rng.uniform(*c["alpha"]) * (c["radius"][0] / max(r, 1.0)) ** 0.25
            color = colors[int(rng.integers(len(colors)))]
            color = color * rng.uniform(0.82, 1.12)
            add_bokeh(img, cx, cy, r, color, a, ring=c.get("ring", 0.5), edge=c.get("edge", 0.22))


# --------------------------------------------------------------------------
# Sparkles: fireflies, plankton, embers
# --------------------------------------------------------------------------
def _bezier_arr(trail, t):
    t = np.asarray(t, dtype=np.float32)
    if len(trail) == 3:
        p0, p1, p2 = [np.array(p, dtype=np.float32) for p in trail]
        it = 1.0 - t
        return (
            it * it * p0[0] + 2 * it * t * p1[0] + t * t * p2[0],
            it * it * p0[1] + 2 * it * t * p1[1] + t * t * p2[1],
        )
    p0, p1 = [np.array(p, dtype=np.float32) for p in trail]
    return p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t


def _sample_spark_positions(rng, n: int, cfg: dict):
    xs = np.empty(n, dtype=np.float32)
    ys = np.empty(n, dtype=np.float32)
    nt = int(round(n * cfg.get("trail_fraction", 0.42)))
    if nt:
        ts = rng.beta(1.25, 1.25, nt)
        bx, by = _bezier_arr(cfg["trail"], ts)
        spx, spy = cfg.get("trail_spread", (0.06, 0.10))
        xs[:nt] = bx + rng.normal(0.0, spx, nt)
        ys[:nt] = by + rng.normal(0.0, spy, nt)
    rest = n - nt
    if rest > 0:
        sc = cfg.get("scatter", {"center": (0.8, 0.55), "spread": (0.15, 0.2)})
        xs[nt:] = sc["center"][0] + rng.normal(0.0, sc["spread"][0], rest)
        ys[nt:] = sc["center"][1] + rng.normal(0.0, sc["spread"][1], rest)
    return np.clip(xs, 0.025, 0.985), np.clip(ys, 0.03, 0.985)


def add_spark(
    buf: np.ndarray,
    cx: float,
    cy: float,
    sx: float,
    sy: float,
    color: np.ndarray,
    core_color: np.ndarray,
    core_strength: float,
    halo_strength: float,
    hsx: float,
    hsy: float,
    white: float,
    streak: float = 0.0,
) -> None:
    rx = max(hsx * 3.0, sx * 3.0, 3.5)
    ry = max(hsy * 3.0, sy * 3.0, 3.5)
    x0, x1 = max(0, int(cx - rx)), min(W, int(cx + rx) + 1)
    y0, y1 = max(0, int(cy - ry)), min(H, int(cy + ry) + 1)
    if x1 <= x0 or y1 <= y0:
        return
    dx = np.arange(x0, x1, dtype=np.float32)[None, :] - cx
    dy = np.arange(y0, y1, dtype=np.float32)[:, None] - cy
    core = np.exp(-0.5 * ((dx / sx) ** 2 + (dy / sy) ** 2)) * core_strength
    prof = core
    if halo_strength > 0:
        prof = prof + np.exp(-0.5 * ((dx / hsx) ** 2 + (dy / hsy) ** 2)) * halo_strength
    rgb = prof[..., None] * color + (core * white)[..., None] * core_color
    if streak > 0:
        an = (
            np.exp(-0.5 * ((dx / (sx * 9.0 + 8.0)) ** 2 + (dy / max(0.8, sy * 0.7)) ** 2))
            * core_strength
            * streak
        )
        rgb = rgb + an[..., None] * color
    buf[y0:y1, x0:x1] += rgb


def add_sparks(img: np.ndarray, rng: np.random.Generator, pal: dict, cfg: dict) -> None:
    if not cfg:
        return
    mode = cfg.get("mode", "firefly")
    color_main = pal[cfg.get("color", "spark")]
    color_core = pal[cfg.get("core_color", "spark_core")]
    color_alt = pal[cfg["alt_color"]] if cfg.get("alt_color") else None
    alt_frac = cfg.get("alt_fraction", 0.2)
    for tier in cfg["tiers"]:
        n = tier["count"]
        xs, ys = _sample_spark_positions(rng, n, {**cfg, **tier.get("mix", {})})
        for i in range(n):
            sigma = rng.uniform(*tier["sigma"])
            core = rng.uniform(*tier["core"]) * rng.uniform(0.72, 1.15)
            halo = rng.uniform(*tier["halo"])
            hs = rng.uniform(*tier["halo_scale"]) * sigma
            white = rng.uniform(*tier.get("white", (0.2, 0.5)))
            elong = rng.uniform(*tier.get("elong", (1.0, 1.0)))
            color = (
                color_alt if (color_alt is not None and rng.random() < alt_frac) else color_main
            )
            streak = cfg.get("streak", 0.0) if rng.random() < 0.4 else 0.0
            add_spark(
                img,
                float(xs[i] * W),
                float(ys[i] * H),
                sigma,
                sigma * elong,
                color,
                color_core,
                core,
                halo,
                hs,
                hs * elong,
                white,
                streak=0.0 if mode == "ember" else streak,
            )


# --------------------------------------------------------------------------
# Dust motes
# --------------------------------------------------------------------------
def add_dust(
    img: np.ndarray,
    rng: np.random.Generator,
    pal: dict,
    cfg: dict,
    glow_map: np.ndarray,
) -> None:
    if not cfg:
        return
    count = cfg["count"]
    w = np.clip(glow_map, 0.0, 1.0) ** 1.35 + cfg.get("base", 0.10)
    lmin = cfg.get("left_min", 0.16)
    w *= lmin + (1.0 - lmin) * smoothstep(0.10, 0.55, XN)
    p = w.ravel().astype(np.float64)
    p /= p.sum()
    idx = rng.choice(W * H, size=count, replace=True, p=p)
    ys, xs = np.divmod(idx, W)
    color = pal[cfg.get("color", "spark")]
    core_color = pal[cfg.get("core_color", "spark_core")]
    r_lo, r_hi = cfg.get("radius", (0.6, 1.7))
    a_lo, a_hi = cfg.get("alpha", (0.03, 0.2))
    for i in range(count):
        radius = rng.uniform(r_lo, r_hi)
        alpha = rng.uniform(a_lo, a_hi)
        if rng.random() < 0.12:
            alpha *= 2.0
            radius *= 1.6
        add_spark(
            img,
            float(xs[i]),
            float(ys[i]),
            radius,
            radius,
            color,
            core_color,
            alpha,
            alpha * 0.45,
            radius * 2.6,
            radius * 2.6,
            white=0.12,
        )


# --------------------------------------------------------------------------
# Mist, reflections, bloom
# --------------------------------------------------------------------------
def add_mist(img: np.ndarray, rng: np.random.Generator, pal: dict, cfg: dict) -> None:
    if not cfg:
        return
    fy, sy = cfg.get("ground_y", 0.92), cfg.get("ground_sy", 0.12)
    noise = fbm(rng, base=tuple(cfg.get("ground_freq", (3, 2))), octaves=5, persistence=0.58)
    band = np.exp(-0.5 * ((YN - fy) / sy) ** 2) * (0.30 + 0.95 * noise)
    gl = cfg.get("ground_left", 0.2)
    band *= gl + (1.0 - gl) * smoothstep(0.02, 0.58, XN)
    img += band[..., None] * pal[cfg.get("ground_color", "mist")] * cfg.get("ground_strength", 0.1)

    for v in cfg.get("veils", []):
        base = tuple(v.get("freq", (3, 2)))
        nz = fbm(rng, base=base, octaves=5, persistence=0.58)
        m = warped_glow(
            rng, v["cx"], v["cy"], v["rx"], v["ry"], v.get("power", 1.2), v.get("warp", 0.07)
        )
        m *= 0.38 + 0.80 * nz
        lf = v.get("left_min", 0.18)
        m *= lf + (1.0 - lf) * smoothstep(0.05, 0.60, XN)
        img += m[..., None] * pal[v.get("color", "mist")] * v.get("strength", 0.08)


def add_reflections(img: np.ndarray, rng: np.random.Generator, pal: dict, cfg: dict | None) -> None:
    if not cfg:
        return
    y_top, y_bot = cfg["y_top"], cfg["y_bot"]
    env = smoothstep(y_top, y_top + cfg.get("fade_in", 0.07), YN) * (
        1.0 - smoothstep(y_bot - 0.20, y_bot, YN)
    )
    rip = fbm(rng, base=(3, 7), octaves=4, persistence=0.55)
    layer = np.zeros((H, W), dtype=np.float32)
    for _ in range(cfg.get("count", 8)):
        xc = cfg["cx"] + rng.normal(0.0, cfg.get("spread", 0.09))
        w = rng.uniform(*cfg.get("width", (0.006, 0.02))) * (1.0 + 0.5 * rng.random())
        st = rng.uniform(*cfg.get("strength", (0.05, 0.14)))
        xs = (XN - xc) / w
        layer += st * np.exp(-0.5 * xs * xs)
    rmin = cfg.get("ripple_min", 0.32)
    layer *= env * (rmin + (1.0 - rmin) * rip)
    layer *= 0.25 + 0.75 * smoothstep(0.20, 0.60, XN)
    img += layer[..., None] * pal[cfg.get("color", "glow")] * cfg.get("gain", 1.0)


def add_bloom(img: np.ndarray, cfg: dict | None) -> None:
    if not cfg:
        return
    threshold = cfg.get("threshold", 0.30)
    hi = np.clip((img - threshold) / (1.0 - threshold), 0.0, 1.0)
    h2, w2 = H // 2, W // 2
    small = hi[: h2 * 2, : w2 * 2].reshape(h2, 2, w2, 2, 3).mean(axis=(1, 3))
    blurred = gaussian_blur(small, cfg.get("sigma", 28.0) * 0.5)
    up = np.empty((H, W, 3), dtype=np.float32)
    for c in range(3):
        up[..., c] = np.asarray(
            Image.fromarray(blurred[..., c]).resize((W, H), Image.Resampling.BILINEAR),
            dtype=np.float32,
        )
    img += up * cfg.get("strength", 0.22)


# --------------------------------------------------------------------------
# Grade, vignette, grain, output
# --------------------------------------------------------------------------
def finish(img: np.ndarray, rng: np.random.Generator, pal: dict, cfg: dict) -> np.ndarray:
    grade = cfg["grade"]
    img = soft_clip(img, grade.get("knee", 0.68))

    lum = (img * LUM).sum(axis=2, keepdims=True)
    sat = grade.get("saturation", 1.0)
    img = lum + (img - lum) * sat

    lift = grade.get("lift", 0.0)
    if lift:
        img = img + pal["deep"] * ((1.0 - np.clip(lum, 0.0, 1.0)) ** 2.2) * lift

    cx, cy = grade["vignette_center"]
    rx, ry = grade["vignette_radius"]
    r = np.sqrt(((XN - cx) / rx) ** 2 + ((YN - cy) / ry) ** 2)
    img *= (
        1.0 - grade.get("vignette", 0.6) * smoothstep(grade.get("vignette_start", 0.32), 1.15, r)
    )[..., None]

    # Left side stays quiet so light text always reads; bottom softens for meta rows.
    l0, l1 = grade.get("left_span", (0.0, 0.60))
    lmin = grade.get("left_min", 0.52)
    img *= (lmin + (1.0 - lmin) * smoothstep(l0, l1, XN))[..., None]
    bd = grade.get("bottom_dark", 0.0)
    if bd:
        img *= (1.0 - bd * smoothstep(grade.get("bottom_start", 0.74), 1.0, YN))[..., None]
    td = grade.get("top_dark", 0.0)
    if td:
        img *= (1.0 - td * (1.0 - smoothstep(0.0, 0.22, YN)))[..., None]

    # Fine film grain: mostly luma, a whisper of chroma; weighted toward shadows.
    sig = grade.get("grain", 0.011)
    if sig > 0:
        lm = np.clip(lum[..., 0], 0.0, 1.0)
        wgt = 0.68 + 0.48 * (1.0 - lm)
        img += (rng.normal(0.0, 1.0, (H, W)).astype(np.float32) * wgt * sig)[..., None]
        chroma = grade.get("grain_chroma", 0.0)
        if chroma > 0:
            img += rng.normal(0.0, 1.0, (H, W, 3)).astype(np.float32) * (sig * chroma)

    img = np.clip(img, 0.0, 1.0)
    return (img * 255.0 + 0.5).astype(np.uint8)


def render_theme(theme: dict) -> tuple[np.ndarray, dict]:
    rng = np.random.default_rng(theme["seed"])
    pal = {}
    for k, v in theme["palette"].items():
        pal[k] = [hex_rgb(c) for c in v] if isinstance(v, list) else hex_rgb(v)
    cfg = theme["composition"]

    img = np.empty((H, W, 3), dtype=np.float32)
    add_base(img, rng, pal)
    add_glows(img, rng, pal, cfg["glows"])
    add_bokeh_clusters(img, rng, pal, cfg.get("bokeh"), "far")
    add_beams(img, rng, pal, cfg.get("beams"))

    # Light map used to gate rim lights and weight dust; frozen before silhouettes.
    glow_map = np.clip((img * LUM).sum(axis=2) / 0.62, 0.0, 1.0)
    glow_map = gaussian_blur(glow_map, 6.0)

    add_trunks(img, rng, pal, cfg.get("trunks"), glow_map)
    add_branches(img, pal, cfg.get("branches"), glow_map)
    add_canopy(img, rng, cfg.get("canopy"))
    add_mist(img, rng, pal, cfg.get("mist"))
    add_reflections(img, rng, pal, cfg.get("reflections"))
    add_bokeh_clusters(img, rng, pal, cfg.get("bokeh"), "mid")
    add_sparks(img, rng, pal, cfg.get("sparks"))
    add_fronds(img, pal, cfg.get("fronds"), glow_map)
    add_bokeh_clusters(img, rng, pal, cfg.get("bokeh"), "near")
    add_dust(img, rng, pal, cfg.get("dust"), glow_map)
    add_bloom(img, cfg.get("bloom"))

    out = finish(img, rng, pal, cfg)

    arr = out.astype(np.float32) / 255.0
    lum = (arr * LUM).sum(axis=2)
    left = lum[int(0.16 * H) : int(0.86 * H), int(0.04 * W) : int(0.46 * W)]
    stats = {
        "mean": float(lum.mean()),
        "left_mean": float(left.mean()),
        "left_p95": float(np.percentile(left, 95)),
        "peak": float(lum.max()),
        "hot_fraction": float((lum > 0.55).mean()),
    }
    return out, stats


def save_jpeg(img: np.ndarray, path: Path, quality: int, max_bytes: int) -> tuple[int, int]:
    """Highest quality in [82, quality] whose optimised progressive JPEG fits the budget."""
    best = None
    for q in range(quality, 81, -1):
        buf = io.BytesIO()
        Image.fromarray(img).save(
            buf,
            format="JPEG",
            quality=q,
            optimize=True,
            progressive=True,
            subsampling=2,
        )
        data = buf.getvalue()
        best = (q, data)
        if len(data) <= max_bytes:
            break
    assert best is not None
    q, data = best
    path.write_bytes(data)
    return q, len(data)


# --------------------------------------------------------------------------
# Theme building blocks
# --------------------------------------------------------------------------
def _trunk(
    top, base, top_w, base_w, blur, shade, rim=0.0, shift=8, side="right",
    sway=1.2, phase=0.0, flare=1.3,
):
    return {
        "top": top, "base": base, "top_w": top_w, "base_w": base_w, "blur": blur,
        "shade": shade, "rim": rim, "rim_shift": shift, "rim_side": side,
        "sway": sway, "phase": phase, "flare": flare,
    }


def _branch(
    base, ctrl, tip, width=(30, 6), leaves=14, leaf_len=(70, 120), angle=54.0,
    leaf_width=0.17, blur=4.5, shade=0.92, rim=0.3, shift=6, side="right", phase=0.0,
):
    return {
        "base": base, "ctrl": ctrl, "tip": tip, "width": width, "leaves": leaves,
        "leaf_len": leaf_len, "angle": angle, "leaf_width": leaf_width, "blur": blur,
        "shade": shade, "rim": rim, "rim_shift": shift, "rim_side": side, "phase": phase,
    }


def _frond(
    base, ctrl, tip, leaf_len=150, leaflets=16, angle=58.0, stem_w=6.0, blur=2.8,
    shade=0.93, rim=0.15, shift=5, side="right", phase=0.0,
):
    return {
        "base": base, "ctrl": ctrl, "tip": tip, "leaf_len": leaf_len,
        "leaflets": leaflets, "angle": angle, "stem_w": stem_w, "blur": blur,
        "shade": shade, "rim": rim, "rim_shift": shift, "rim_side": side, "phase": phase,
    }


def _bokeh(
    phase, center, spread, count, radius, alpha, ring=0.5, edge=0.24,
    colors=(0, 1, 2, 4, 3),
):
    return {
        "phase": phase, "center": center, "spread": spread, "count": count,
        "radius": radius, "alpha": alpha, "ring": ring, "edge": edge, "colors": colors,
    }


# --------------------------------------------------------------------------
# Themes
# --------------------------------------------------------------------------
THEMES: dict[str, dict] = {
    "nightfall": {
        "title": "nightfall — deep green-black forest, warm amber fireflies",
        "seed": 1201,
        "palette": {
            "shadow": "#020604",
            "deep": "#071711",
            "glow": "#ffb35a",
            "core": "#ffe2ad",
            "ambient": "#2a7354",
            "mist": "#3a6450",
            "warm_mist": "#a5672c",
            "bokeh": ["#ffc073", "#ffd998", "#e29442", "#9ad6a6", "#ffe9bd"],
            "spark": "#ffcf7c",
            "spark_core": "#fff5dc",
            "spark_alt": "#c8f5b0",
            "leaf": "#010402",
        },
        "composition": {
            # (cx, cy, rx, ry, strength, power, color, warp)
            "glows": [
                (0.770, 0.420, 0.300, 0.345, 0.42, 1.15, "glow", 0.055),
                (0.785, 0.405, 0.102, 0.120, 0.40, 1.42, "core", 0.04),
                (0.620, 0.840, 0.420, 0.180, 0.13, 1.50, "ambient", 0.07),
                (0.280, 0.550, 0.300, 0.360, 0.045, 1.60, "ambient", 0.08),
                (0.840, 0.760, 0.180, 0.200, 0.10, 1.50, "glow", 0.06),
            ],
            "beams": {
                "origin": (1.06, -0.20),
                "angle": 37.0,
                "count": 10,
                "offsets": (-800, 180),
                "bias": 1.45,
                "width": (36, 130),
                "strength": (0.34, 0.80),
                "decay": (560, 900),
                "curve": (-45, 45),
                "color": "glow",
                "gain": 1.02,
                "breakup": 0.38,
                "blur": 9.5,
                "left_fade": (0.10, 0.58, 0.12),
                "fade_in": 160.0,
            },
            "trunks": [
                _trunk(0.640, 0.655, 16, 30, 9.0, 0.42, rim=0.20, shift=5, sway=0.8, phase=1.1, flare=0.6),
                _trunk(0.700, 0.690, 24, 42, 10.0, 0.50, rim=0.25, shift=6, sway=1.0, phase=2.4, flare=0.6),
                _trunk(0.890, 0.875, 34, 58, 11.0, 0.55, rim=0.30, shift=6, sway=1.2, phase=3.7, flare=0.8),
                _trunk(0.285, 0.300, 20, 34, 13.0, 0.32, rim=0.12, shift=5, sway=0.8, phase=0.5, flare=0.6),
                _trunk(0.565, 0.590, 38, 72, 4.5, 0.93, rim=1.05, shift=8, sway=1.6, phase=4.2, flare=1.6),
                _trunk(0.455, 0.470, 24, 46, 7.0, 0.62, rim=0.40, shift=6, sway=1.2, phase=1.9, flare=1.0),
                _trunk(0.030, 0.070, 105, 190, 17.0, 0.93, rim=0.30, shift=14, sway=1.6, phase=0.6, flare=1.4),
                _trunk(0.968, 0.952, 90, 160, 17.0, 0.92, rim=0.45, shift=14, side="left", sway=1.8, phase=2.8, flare=1.4),
            ],
            "branches": [
                _branch((-0.03, 0.03), (0.10, 0.10), (0.37, 0.13), width=(34, 7), leaves=15, leaf_len=(75, 130), blur=4.5, shade=0.93, rim=0.15, phase=0.4),
                _branch((1.04, 0.05), (0.92, 0.10), (0.76, 0.17), width=(28, 6), leaves=12, leaf_len=(65, 110), blur=5.0, shade=0.92, rim=0.45, side="left", phase=1.8),
                _branch((0.572, 0.40), (0.625, 0.335), (0.695, 0.305), width=(18, 4), leaves=10, leaf_len=(55, 95), blur=5.0, shade=0.90, rim=0.75, shift=5, phase=0.9),
                _branch((0.645, -0.02), (0.655, 0.08), (0.690, 0.19), width=(12, 3), leaves=8, leaf_len=(45, 75), blur=5.5, shade=0.82, rim=0.50, shift=4, phase=2.6),
            ],
            "canopy": {
                "strength": 0.92,
                "top": (0.0, 0.30),
                "left": (0.0, 0.35),
                "right": (0.82, 1.0),
                "right_weight": 0.85,
                "top_base": 0.50,
                "threshold": (0.50, 0.72),
                "bottom": (0.87, 1.0),
                "bottom_weight": 0.60,
            },
            "fronds": [
                _frond((0.015, 1.03), (0.055, 0.88), (0.17, 0.76), leaf_len=150, leaflets=17, angle=58, stem_w=6, blur=2.4, shade=0.94, rim=0.22, phase=0.4),
                _frond((0.03, 1.05), (0.08, 0.94), (0.28, 0.87), leaf_len=170, leaflets=18, angle=62, stem_w=6, blur=3.2, shade=0.92, rim=0.14, phase=1.7),
                _frond((-0.01, 1.06), (0.04, 0.97), (0.20, 0.98), leaf_len=160, leaflets=15, angle=64, stem_w=7, blur=3.8, shade=0.90, rim=0.08, phase=2.9),
                _frond((0.99, 1.04), (0.93, 0.90), (0.80, 0.83), leaf_len=130, leaflets=14, angle=58, stem_w=6, blur=3.6, shade=0.90, rim=0.35, side="left", phase=0.9),
                _frond((0.88, 1.06), (0.84, 0.97), (0.74, 0.92), leaf_len=105, leaflets=12, angle=60, stem_w=5, blur=4.0, shade=0.88, rim=0.22, side="left", phase=2.2),
            ],
            "bokeh": [
                _bokeh("far", (0.79, 0.38), (0.15, 0.16), 36, (5, 18), (0.035, 0.10), ring=0.45, edge=0.35),
                _bokeh("mid", (0.83, 0.31), (0.12, 0.14), 26, (18, 62), (0.055, 0.15), ring=0.60, edge=0.20),
                _bokeh("mid", (0.68, 0.56), (0.12, 0.15), 14, (10, 36), (0.035, 0.09), ring=0.50, edge=0.25, colors=(0, 1, 2, 4)),
                _bokeh("mid", (0.82, 0.80), (0.12, 0.09), 10, (12, 44), (0.035, 0.09), ring=0.50, edge=0.24, colors=(0, 1, 2, 4)),
                _bokeh("near", (0.93, 0.10), (0.07, 0.08), 5, (85, 160), (0.030, 0.065), ring=0.20, edge=0.60, colors=(0, 2, 4)),
                _bokeh("near", (0.88, 0.86), (0.08, 0.07), 5, (60, 120), (0.022, 0.050), ring=0.20, edge=0.55, colors=(1, 2, 3)),
                _bokeh("near", (0.32, 0.22), (0.10, 0.08), 3, (70, 130), (0.012, 0.028), ring=0.20, edge=0.60, colors=(3, 0)),
            ],
            "sparks": {
                "mode": "firefly",
                "trail": [(0.965, 0.83), (0.885, 0.56), (0.70, 0.385)],
                "trail_fraction": 0.44,
                "trail_spread": (0.05, 0.10),
                "scatter": {"center": (0.82, 0.52), "spread": (0.14, 0.20)},
                "color": "spark",
                "core_color": "spark_core",
                "alt_color": "spark_alt",
                "alt_fraction": 0.18,
                "streak": 0.10,
                "tiers": [
                    {"count": 10, "sigma": (3.2, 6.2), "core": (1.1, 2.3), "halo": (0.10, 0.24), "halo_scale": (4.5, 7.0), "white": (0.35, 0.65)},
                    {"count": 22, "sigma": (1.7, 3.2), "core": (0.55, 1.2), "halo": (0.06, 0.13), "halo_scale": (3.5, 5.0), "white": (0.25, 0.45)},
                    {"count": 28, "sigma": (0.8, 1.6), "core": (0.25, 0.7), "halo": (0.02, 0.06), "halo_scale": (3.0, 4.0), "white": (0.10, 0.30)},
                ],
            },
            "dust": {"count": 650, "radius": (0.55, 1.6), "alpha": (0.025, 0.18), "base": 0.10, "left_min": 0.15},
            "mist": {
                "ground_y": 0.93,
                "ground_sy": 0.12,
                "ground_strength": 0.085,
                "ground_color": "mist",
                "ground_left": 0.15,
                "veils": [
                    {"cx": 0.77, "cy": 0.46, "rx": 0.34, "ry": 0.30, "strength": 0.065, "color": "warm_mist", "warp": 0.06},
                    {"cx": 0.64, "cy": 0.70, "rx": 0.42, "ry": 0.18, "strength": 0.045, "color": "mist", "warp": 0.08},
                    {"cx": 0.82, "cy": 0.28, "rx": 0.16, "ry": 0.12, "strength": 0.05, "color": "warm_mist", "warp": 0.05},
                ],
            },
            "bloom": {"threshold": 0.28, "strength": 0.24, "sigma": 30.0},
            "grade": {
                "knee": 0.68,
                "saturation": 1.05,
                "lift": 0.14,
                "vignette": 0.64,
                "vignette_center": (0.58, 0.46),
                "vignette_radius": (0.74, 0.66),
                "vignette_start": 0.32,
                "left_min": 0.50,
                "left_span": (0.0, 0.62),
                "bottom_dark": 0.20,
                "bottom_start": 0.74,
                "top_dark": 0.10,
                "grain": 0.0140,
                "grain_chroma": 0.32,
                "quality": 88,
                "max_kb": 450,
            },
        },
    },
    "moss": {
        "title": "moss — deep moss green forest, emerald and lime glow",
        "seed": 2202,
        "palette": {
            "shadow": "#020703",
            "deep": "#06140b",
            "glow": "#a6e26c",
            "core": "#e9ffbe",
            "ambient": "#2bbf7a",
            "mist": "#356e4d",
            "warm_mist": "#7fa64a",
            "bokeh": ["#b9f06e", "#7fe6a2", "#e9ffbd", "#3fd08e", "#ffd98a"],
            "spark": "#d4ff96",
            "spark_core": "#f8ffe4",
            "spark_alt": "#6cffc0",
            "leaf": "#010402",
        },
        "composition": {
            "glows": [
                (0.735, 0.520, 0.305, 0.355, 0.40, 1.15, "glow", 0.06),
                (0.745, 0.500, 0.102, 0.126, 0.37, 1.42, "core", 0.05),
                (0.700, 0.940, 0.400, 0.140, 0.19, 1.50, "ambient", 0.07),
                (0.875, 0.185, 0.085, 0.080, 0.28, 1.70, "core", 0.04),
                (0.620, 0.160, 0.090, 0.070, 0.20, 1.70, "glow", 0.04),
                (0.320, 0.700, 0.300, 0.280, 0.055, 1.60, "ambient", 0.08),
            ],
            "beams": {
                "origin": (1.06, -0.22),
                "angle": 48.0,
                "count": 11,
                "offsets": (-770, 260),
                "bias": 1.35,
                "width": (38, 136),
                "strength": (0.34, 0.78),
                "decay": (520, 860),
                "curve": (-50, 50),
                "color": "glow",
                "gain": 0.98,
                "breakup": 0.38,
                "blur": 9.5,
                "left_fade": (0.10, 0.58, 0.12),
                "fade_in": 150.0,
            },
            "trunks": [
                _trunk(0.665, 0.675, 18, 32, 9.0, 0.42, rim=0.20, shift=5, sway=0.8, phase=1.0, flare=0.6),
                _trunk(0.590, 0.600, 20, 36, 11.0, 0.38, rim=0.15, shift=5, sway=0.9, phase=2.2, flare=0.6),
                _trunk(0.830, 0.815, 26, 48, 11.0, 0.50, rim=0.28, shift=6, sway=1.1, phase=3.3, flare=0.8),
                _trunk(0.300, 0.310, 20, 34, 13.0, 0.30, rim=0.10, shift=5, sway=0.8, phase=0.4, flare=0.6),
                _trunk(0.630, 0.610, 56, 96, 4.0, 0.94, rim=1.00, shift=9, sway=2.0, phase=5.1, flare=1.8),
                _trunk(0.475, 0.490, 28, 52, 6.5, 0.68, rim=0.45, shift=6, sway=1.2, phase=1.4, flare=1.1),
                _trunk(0.035, 0.075, 100, 180, 16.0, 0.93, rim=0.28, shift=14, sway=1.5, phase=0.5, flare=1.4),
                _trunk(0.965, 0.945, 95, 170, 16.0, 0.92, rim=0.48, shift=14, side="left", sway=1.8, phase=2.5, flare=1.4),
            ],
            "branches": [
                _branch((-0.03, 0.04), (0.10, 0.11), (0.36, 0.16), width=(32, 7), leaves=16, leaf_len=(75, 130), blur=4.5, shade=0.93, rim=0.15, phase=0.3),
                _branch((1.04, 0.04), (0.90, 0.11), (0.74, 0.20), width=(30, 6), leaves=13, leaf_len=(70, 115), blur=5.0, shade=0.92, rim=0.45, side="left", phase=1.6),
                _branch((0.620, 0.42), (0.680, 0.35), (0.755, 0.32), width=(20, 4), leaves=11, leaf_len=(55, 95), blur=5.0, shade=0.90, rim=0.85, shift=5, phase=0.9),
                _branch((0.760, 0.03), (0.775, 0.14), (0.820, 0.25), width=(16, 4), leaves=9, leaf_len=(50, 85), blur=5.5, shade=0.84, rim=0.55, shift=4, phase=2.1),
            ],
            "canopy": {
                "strength": 0.92,
                "top": (0.0, 0.32),
                "left": (0.0, 0.33),
                "right": (0.82, 1.0),
                "right_weight": 0.95,
                "top_base": 0.48,
                "threshold": (0.49, 0.71),
                "bottom": (0.84, 1.0),
                "bottom_weight": 0.85,
            },
            "fronds": [
                _frond((0.010, 1.03), (0.060, 0.85), (0.23, 0.70), leaf_len=170, leaflets=18, angle=58, stem_w=6, blur=2.4, shade=0.94, rim=0.24, phase=0.3),
                _frond((0.045, 1.05), (0.110, 0.93), (0.36, 0.85), leaf_len=185, leaflets=19, angle=62, stem_w=6, blur=3.3, shade=0.92, rim=0.14, phase=1.5),
                _frond((0.000, 1.07), (0.040, 0.98), (0.25, 0.96), leaf_len=170, leaflets=16, angle=64, stem_w=7, blur=3.9, shade=0.90, rim=0.08, phase=2.7),
                _frond((1.000, 1.03), (0.910, 0.86), (0.75, 0.75), leaf_len=155, leaflets=16, angle=58, stem_w=6, blur=3.4, shade=0.91, rim=0.40, side="left", phase=0.8),
                _frond((0.800, 1.06), (0.740, 0.96), (0.61, 0.90), leaf_len=135, leaflets=14, angle=60, stem_w=6, blur=4.2, shade=0.86, rim=0.15, side="left", phase=1.9),
                _frond((0.580, 1.08), (0.540, 1.00), (0.44, 0.96), leaf_len=120, leaflets=13, angle=62, stem_w=5, blur=4.4, shade=0.84, rim=0.10, side="left", phase=2.4),
            ],
            "bokeh": [
                _bokeh("far", (0.74, 0.50), (0.20, 0.22), 34, (4, 16), (0.030, 0.08), ring=0.45, edge=0.35),
                _bokeh("mid", (0.85, 0.22), (0.11, 0.11), 34, (8, 44), (0.050, 0.14), ring=0.55, edge=0.22),
                _bokeh("mid", (0.74, 0.50), (0.12, 0.14), 28, (12, 52), (0.045, 0.12), ring=0.55, edge=0.22),
                _bokeh("mid", (0.72, 0.86), (0.16, 0.06), 18, (5, 18), (0.035, 0.09), ring=0.45, edge=0.30, colors=(1, 3, 2)),
                _bokeh("near", (0.94, 0.10), (0.06, 0.07), 4, (85, 150), (0.025, 0.055), ring=0.18, edge=0.60, colors=(0, 1, 2)),
                _bokeh("near", (0.86, 0.88), (0.09, 0.07), 5, (60, 115), (0.022, 0.048), ring=0.20, edge=0.55, colors=(1, 3, 0)),
                _bokeh("near", (0.30, 0.20), (0.10, 0.08), 3, (70, 120), (0.012, 0.026), ring=0.20, edge=0.60, colors=(1, 0)),
            ],
            "sparks": {
                "mode": "firefly",
                "trail": [(0.80, 0.96), (0.77, 0.72), (0.66, 0.50)],
                "trail_fraction": 0.38,
                "trail_spread": (0.055, 0.10),
                "scatter": {"center": (0.76, 0.58), "spread": (0.15, 0.20)},
                "color": "spark",
                "core_color": "spark_core",
                "alt_color": "spark_alt",
                "alt_fraction": 0.30,
                "streak": 0.08,
                "tiers": [
                    {"count": 9, "sigma": (3.0, 5.5), "core": (0.9, 1.9), "halo": (0.10, 0.22), "halo_scale": (4.5, 6.5), "white": (0.30, 0.55)},
                    {"count": 22, "sigma": (1.6, 3.0), "core": (0.50, 1.1), "halo": (0.05, 0.12), "halo_scale": (3.5, 5.0), "white": (0.22, 0.42)},
                    {"count": 32, "sigma": (0.7, 1.5), "core": (0.22, 0.65), "halo": (0.02, 0.06), "halo_scale": (3.0, 4.0), "white": (0.10, 0.28)},
                ],
            },
            "dust": {"count": 720, "radius": (0.55, 1.6), "alpha": (0.028, 0.19), "base": 0.10, "left_min": 0.15},
            "mist": {
                "ground_y": 0.91,
                "ground_sy": 0.13,
                "ground_strength": 0.115,
                "ground_color": "mist",
                "ground_left": 0.17,
                "veils": [
                    {"cx": 0.74, "cy": 0.56, "rx": 0.36, "ry": 0.30, "strength": 0.085, "color": "warm_mist", "warp": 0.07},
                    {"cx": 0.64, "cy": 0.76, "rx": 0.45, "ry": 0.18, "strength": 0.070, "color": "mist", "warp": 0.08},
                    {"cx": 0.85, "cy": 0.24, "rx": 0.16, "ry": 0.12, "strength": 0.055, "color": "mist", "warp": 0.06},
                ],
            },
            "bloom": {"threshold": 0.27, "strength": 0.25, "sigma": 30.0},
            "grade": {
                "knee": 0.68,
                "saturation": 1.03,
                "lift": 0.13,
                "vignette": 0.62,
                "vignette_center": (0.58, 0.48),
                "vignette_radius": (0.74, 0.66),
                "vignette_start": 0.32,
                "left_min": 0.51,
                "left_span": (0.0, 0.62),
                "bottom_dark": 0.16,
                "bottom_start": 0.75,
                "top_dark": 0.10,
                "grain": 0.0135,
                "grain_chroma": 0.30,
                "quality": 88,
                "max_kb": 450,
            },
        },
    },
    "tide": {
        "title": "tide — deep sea blue, cyan moonlight through mist",
        "seed": 3203,
        "palette": {
            "shadow": "#01050e",
            "deep": "#051227",
            "glow": "#5ac8ff",
            "core": "#d4f5ff",
            "ambient": "#1c57c8",
            "mist": "#21507a",
            "warm_mist": "#3476a8",
            "bokeh": ["#6fd8ff", "#3aa3ff", "#b5efff", "#2c6de0", "#9fd0ff"],
            "spark": "#8fe6ff",
            "spark_core": "#e8fcff",
            "spark_alt": "#c2d6ff",
            "leaf": "#01040a",
        },
        "composition": {
            "glows": [
                (0.780, 0.350, 0.305, 0.320, 0.385, 1.15, "glow", 0.055),
                (0.790, 0.340, 0.096, 0.100, 0.345, 1.45, "core", 0.04),
                (0.725, 0.770, 0.300, 0.170, 0.155, 1.45, "glow", 0.06),
                (0.280, 0.550, 0.300, 0.360, 0.05, 1.60, "ambient", 0.08),
                (0.380, 0.120, 0.340, 0.180, 0.05, 1.60, "ambient", 0.07),
            ],
            "beams": {
                "origin": (1.07, -0.14),
                "angle": 24.0,
                "count": 10,
                "offsets": (-830, 270),
                "bias": 1.50,
                "width": (42, 146),
                "strength": (0.31, 0.68),
                "decay": (680, 1050),
                "curve": (-40, 40),
                "color": "glow",
                "gain": 0.90,
                "breakup": 0.36,
                "blur": 11.0,
                "left_fade": (0.10, 0.62, 0.12),
                "fade_in": 170.0,
            },
            "trunks": [
                _trunk(0.680, 0.670, 20, 34, 10.0, 0.42, rim=0.20, shift=5, sway=0.7, phase=1.5, flare=0.6),
                _trunk(0.615, 0.630, 16, 28, 11.0, 0.36, rim=0.15, shift=5, sway=0.8, phase=2.8, flare=0.6),
                _trunk(0.865, 0.855, 26, 44, 11.0, 0.50, rim=0.28, shift=6, sway=1.0, phase=3.9, flare=0.8),
                _trunk(0.300, 0.290, 18, 30, 13.0, 0.30, rim=0.10, shift=5, sway=0.7, phase=0.4, flare=0.5),
                _trunk(0.585, 0.545, 44, 78, 4.5, 0.93, rim=1.00, shift=8, sway=2.0, phase=4.8, flare=1.6),
                _trunk(0.455, 0.465, 26, 48, 7.0, 0.62, rim=0.40, shift=6, sway=1.0, phase=1.7, flare=1.0),
                _trunk(0.070, 0.045, 80, 140, 15.0, 0.92, rim=0.25, shift=13, sway=1.3, phase=0.5, flare=1.3),
                _trunk(0.960, 0.935, 78, 140, 16.0, 0.90, rim=0.42, shift=13, side="left", sway=1.7, phase=2.4, flare=1.3),
            ],
            "branches": [
                _branch((-0.03, 0.08), (0.08, 0.14), (0.28, 0.20), width=(26, 6), leaves=13, leaf_len=(65, 110), blur=5.0, shade=0.91, rim=0.12, phase=0.6),
                _branch((0.560, 0.35), (0.630, 0.30), (0.700, 0.28), width=(16, 4), leaves=10, leaf_len=(50, 85), blur=5.0, shade=0.90, rim=0.70, shift=5, phase=1.3),
                _branch((1.04, 0.06), (0.94, 0.11), (0.82, 0.19), width=(24, 5), leaves=10, leaf_len=(60, 95), blur=5.5, shade=0.90, rim=0.42, side="left", phase=2.4),
            ],
            "canopy": {
                "strength": 0.84,
                "top": (0.0, 0.26),
                "left": (0.0, 0.30),
                "right": (0.86, 1.0),
                "right_weight": 0.70,
                "top_base": 0.48,
                "threshold": (0.54, 0.76),
                "bottom": (0.90, 1.0),
                "bottom_weight": 0.35,
            },
            "fronds": [
                _frond((0.02, 1.04), (0.05, 0.88), (0.20, 0.76), leaf_len=130, leaflets=15, angle=58, stem_w=6, blur=3.2, shade=0.92, rim=0.12, phase=0.5),
                _frond((0.05, 1.06), (0.10, 0.96), (0.30, 0.88), leaf_len=150, leaflets=16, angle=62, stem_w=6, blur=4.0, shade=0.90, rim=0.06, phase=1.6),
                _frond((0.99, 1.04), (0.95, 0.92), (0.86, 0.86), leaf_len=100, leaflets=12, angle=58, stem_w=5, blur=4.2, shade=0.86, rim=0.30, side="left", phase=2.4),
                _frond((0.88, 1.06), (0.84, 0.98), (0.76, 0.93), leaf_len=85, leaflets=11, angle=60, stem_w=5, blur=4.4, shade=0.84, rim=0.18, side="left", phase=0.8),
            ],
            "bokeh": [
                _bokeh("far", (0.77, 0.42), (0.20, 0.20), 36, (4, 14), (0.030, 0.08), ring=0.45, edge=0.35),
                _bokeh("mid", (0.82, 0.34), (0.11, 0.13), 26, (12, 46), (0.045, 0.12), ring=0.55, edge=0.22),
                _bokeh("mid", (0.73, 0.74), (0.14, 0.10), 20, (6, 28), (0.030, 0.08), ring=0.50, edge=0.28, colors=(0, 2, 1, 4)),
                _bokeh("near", (0.93, 0.10), (0.07, 0.08), 5, (75, 150), (0.022, 0.055), ring=0.18, edge=0.60, colors=(0, 2, 4)),
                _bokeh("near", (0.965, 0.60), (0.04, 0.11), 4, (50, 105), (0.020, 0.042), ring=0.20, edge=0.55, colors=(0, 1, 4)),
                _bokeh("near", (0.31, 0.20), (0.10, 0.08), 3, (70, 125), (0.012, 0.026), ring=0.20, edge=0.60, colors=(0, 2)),
            ],
            "sparks": {
                "mode": "firefly",
                "trail": [(0.970, 0.74), (0.86, 0.62), (0.60, 0.42)],
                "trail_fraction": 0.44,
                "trail_spread": (0.05, 0.085),
                "scatter": {"center": (0.76, 0.55), "spread": (0.15, 0.18)},
                "color": "spark",
                "core_color": "spark_core",
                "alt_color": "spark_alt",
                "alt_fraction": 0.22,
                "streak": 0.12,
                "tiers": [
                    {"count": 7, "sigma": (2.6, 4.8), "core": (0.8, 1.7), "halo": (0.08, 0.20), "halo_scale": (4.5, 6.5), "white": (0.35, 0.60)},
                    {"count": 24, "sigma": (1.3, 2.6), "core": (0.45, 1.0), "halo": (0.05, 0.11), "halo_scale": (3.5, 5.0), "white": (0.22, 0.42)},
                    {"count": 48, "sigma": (0.6, 1.3), "core": (0.22, 0.60), "halo": (0.02, 0.05), "halo_scale": (3.0, 4.0), "white": (0.10, 0.28)},
                ],
            },
            "dust": {"count": 650, "radius": (0.5, 1.5), "alpha": (0.028, 0.17), "base": 0.10, "left_min": 0.15},
            "mist": {
                "ground_y": 0.88,
                "ground_sy": 0.11,
                "ground_strength": 0.095,
                "ground_color": "mist",
                "ground_left": 0.17,
                "veils": [
                    {"cx": 0.76, "cy": 0.45, "rx": 0.38, "ry": 0.26, "strength": 0.070, "color": "mist", "warp": 0.07},
                    {"cx": 0.55, "cy": 0.68, "rx": 0.44, "ry": 0.15, "strength": 0.055, "color": "mist", "warp": 0.09},
                    {"cx": 0.80, "cy": 0.21, "rx": 0.20, "ry": 0.13, "strength": 0.048, "color": "warm_mist", "warp": 0.06},
                ],
            },
            "reflections": {
                "cx": 0.755,
                "y_top": 0.50,
                "y_bot": 0.96,
                "spread": 0.095,
                "count": 10,
                "width": (0.005, 0.018),
                "strength": (0.055, 0.15),
                "color": "glow",
                "gain": 0.95,
                "ripple_min": 0.28,
                "fade_in": 0.06,
            },
            "bloom": {"threshold": 0.29, "strength": 0.27, "sigma": 32.0},
            "grade": {
                "knee": 0.68,
                "saturation": 1.03,
                "lift": 0.11,
                "vignette": 0.66,
                "vignette_center": (0.58, 0.45),
                "vignette_radius": (0.74, 0.65),
                "vignette_start": 0.32,
                "left_min": 0.52,
                "left_span": (0.0, 0.62),
                "bottom_dark": 0.18,
                "bottom_start": 0.74,
                "top_dark": 0.10,
                "grain": 0.0135,
                "grain_chroma": 0.30,
                "quality": 88,
                "max_kb": 450,
            },
        },
    },
    "ember": {
        "title": "ember — dark red-black, rising embers and warm smoke",
        "seed": 4204,
        "palette": {
            "shadow": "#0a0202",
            "deep": "#1a0705",
            "glow": "#ff7434",
            "core": "#ffd09a",
            "ambient": "#b8231a",
            "mist": "#552117",
            "warm_mist": "#a84a22",
            "bokeh": ["#ff8a45", "#ffb56b", "#e8402a", "#ffd39a", "#c93a20"],
            "spark": "#ff8c48",
            "spark_core": "#ffe2b8",
            "spark_alt": "#ff5a36",
            "leaf": "#060201",
        },
        "composition": {
            "glows": [
                (0.760, 0.580, 0.318, 0.338, 0.46, 1.15, "glow", 0.06),
                (0.770, 0.565, 0.112, 0.126, 0.44, 1.40, "core", 0.05),
                (0.690, 0.720, 0.440, 0.340, 0.22, 1.40, "ambient", 0.07),
                (0.830, 0.240, 0.220, 0.200, 0.08, 1.60, "ambient", 0.06),
                (0.340, 0.800, 0.300, 0.220, 0.055, 1.60, "ambient", 0.08),
                (0.860, 0.930, 0.200, 0.100, 0.16, 1.50, "glow", 0.06),
            ],
            "beams": {
                "origin": (1.08, -0.14),
                "angle": 40.0,
                "count": 10,
                "offsets": (-820, 220),
                "bias": 1.45,
                "width": (38, 136),
                "strength": (0.36, 0.82),
                "decay": (580, 920),
                "curve": (-50, 50),
                "color": "glow",
                "gain": 1.04,
                "breakup": 0.38,
                "blur": 10.0,
                "left_fade": (0.10, 0.60, 0.12),
                "fade_in": 150.0,
            },
            "trunks": [
                _trunk(0.675, 0.665, 18, 32, 10.0, 0.45, rim=0.22, shift=5, sway=0.8, phase=1.3, flare=0.6),
                _trunk(0.610, 0.625, 16, 28, 11.0, 0.40, rim=0.18, shift=5, sway=0.9, phase=2.7, flare=0.6),
                _trunk(0.875, 0.860, 28, 48, 11.0, 0.52, rim=0.32, shift=6, sway=1.1, phase=3.8, flare=0.8),
                _trunk(0.290, 0.300, 18, 30, 13.0, 0.32, rim=0.12, shift=5, sway=0.8, phase=0.5, flare=0.5),
                _trunk(0.570, 0.600, 42, 78, 4.5, 0.94, rim=1.05, shift=8, sway=1.7, phase=4.4, flare=1.6),
                _trunk(0.460, 0.475, 26, 48, 6.5, 0.64, rim=0.42, shift=6, sway=1.1, phase=1.6, flare=1.0),
                _trunk(0.040, 0.075, 95, 175, 16.0, 0.93, rim=0.30, shift=14, sway=1.5, phase=0.6, flare=1.4),
                _trunk(0.960, 0.945, 88, 160, 16.0, 0.92, rim=0.46, shift=14, side="left", sway=1.8, phase=2.5, flare=1.4),
            ],
            "branches": [
                _branch((-0.03, 0.035), (0.10, 0.10), (0.36, 0.15), width=(32, 7), leaves=15, leaf_len=(75, 125), blur=4.5, shade=0.93, rim=0.18, phase=0.4),
                _branch((1.04, 0.05), (0.92, 0.10), (0.77, 0.18), width=(28, 6), leaves=12, leaf_len=(65, 110), blur=5.0, shade=0.92, rim=0.45, side="left", phase=2.0),
                _branch((0.580, 0.40), (0.640, 0.34), (0.705, 0.31), width=(18, 4), leaves=10, leaf_len=(55, 92), blur=5.0, shade=0.90, rim=0.80, shift=5, phase=0.9),
                _branch((0.660, -0.02), (0.675, 0.08), (0.720, 0.18), width=(12, 3), leaves=8, leaf_len=(45, 75), blur=5.5, shade=0.82, rim=0.45, shift=4, phase=2.7),
            ],
            "canopy": {
                "strength": 0.92,
                "top": (0.0, 0.30),
                "left": (0.0, 0.35),
                "right": (0.82, 1.0),
                "right_weight": 0.90,
                "top_base": 0.52,
                "threshold": (0.50, 0.72),
                "bottom": (0.85, 1.0),
                "bottom_weight": 0.75,
            },
            "fronds": [
                _frond((0.015, 1.03), (0.060, 0.87), (0.19, 0.75), leaf_len=145, leaflets=16, angle=58, stem_w=6, blur=2.8, shade=0.94, rim=0.22, phase=0.4),
                _frond((0.040, 1.05), (0.090, 0.95), (0.30, 0.88), leaf_len=165, leaflets=17, angle=62, stem_w=6, blur=3.6, shade=0.92, rim=0.12, phase=1.7),
                _frond((-0.01, 1.06), (0.04, 0.97), (0.22, 0.97), leaf_len=160, leaflets=15, angle=64, stem_w=7, blur=4.0, shade=0.90, rim=0.07, phase=2.9),
                _frond((1.000, 1.03), (0.920, 0.88), (0.79, 0.80), leaf_len=130, leaflets=14, angle=58, stem_w=6, blur=3.4, shade=0.92, rim=0.50, side="left", phase=0.9),
                _frond((0.86, 1.06), (0.81, 0.97), (0.71, 0.92), leaf_len=110, leaflets=12, angle=60, stem_w=5, blur=3.8, shade=0.86, rim=0.28, side="left", phase=2.1),
            ],
            "bokeh": [
                _bokeh("far", (0.76, 0.57), (0.20, 0.20), 32, (5, 16), (0.035, 0.09), ring=0.45, edge=0.35, colors=(0, 1, 3, 2, 4)),
                _bokeh("mid", (0.79, 0.55), (0.12, 0.13), 28, (14, 58), (0.055, 0.14), ring=0.55, edge=0.22, colors=(0, 1, 3, 2, 4)),
                _bokeh("mid", (0.84, 0.80), (0.11, 0.10), 20, (10, 46), (0.045, 0.12), ring=0.50, edge=0.24, colors=(0, 1, 2, 4)),
                _bokeh("near", (0.90, 0.88), (0.08, 0.07), 5, (65, 125), (0.028, 0.060), ring=0.20, edge=0.55, colors=(0, 1, 2)),
                _bokeh("near", (0.93, 0.11), (0.07, 0.08), 4, (75, 145), (0.020, 0.050), ring=0.18, edge=0.60, colors=(0, 2, 1)),
                _bokeh("near", (0.31, 0.21), (0.10, 0.08), 3, (70, 120), (0.012, 0.026), ring=0.20, edge=0.60, colors=(0, 2)),
            ],
            "sparks": {
                "mode": "ember",
                "trail": [(0.845, 1.03), (0.81, 0.80), (0.69, 0.51)],
                "trail_fraction": 0.55,
                "trail_spread": (0.065, 0.11),
                "scatter": {"center": (0.84, 0.82), "spread": (0.13, 0.16)},
                "color": "spark",
                "core_color": "spark_core",
                "alt_color": "spark_alt",
                "alt_fraction": 0.34,
                "tiers": [
                    {"count": 12, "sigma": (2.4, 4.8), "core": (1.1, 2.3), "halo": (0.10, 0.22), "halo_scale": (4.5, 7.0), "white": (0.30, 0.55), "elong": (2.4, 4.4)},
                    {"count": 26, "sigma": (1.3, 2.6), "core": (0.50, 1.1), "halo": (0.05, 0.12), "halo_scale": (3.5, 5.0), "white": (0.20, 0.40), "elong": (2.0, 3.6)},
                    {"count": 34, "sigma": (0.6, 1.3), "core": (0.25, 0.65), "halo": (0.02, 0.06), "halo_scale": (3.0, 4.0), "white": (0.10, 0.28), "elong": (1.8, 3.0)},
                ],
            },
            "dust": {"count": 680, "radius": (0.55, 1.5), "alpha": (0.032, 0.18), "base": 0.10, "left_min": 0.15},
            "mist": {
                "ground_y": 0.93,
                "ground_sy": 0.13,
                "ground_strength": 0.10,
                "ground_color": "mist",
                "ground_left": 0.15,
                "veils": [
                    {"cx": 0.78, "cy": 0.55, "rx": 0.28, "ry": 0.38, "strength": 0.070, "color": "warm_mist", "warp": 0.08, "freq": (5, 2)},
                    {"cx": 0.82, "cy": 0.33, "rx": 0.25, "ry": 0.28, "strength": 0.055, "color": "mist", "warp": 0.08, "freq": (5, 2)},
                ],
            },
            "bloom": {"threshold": 0.27, "strength": 0.28, "sigma": 30.0},
            "grade": {
                "knee": 0.68,
                "saturation": 1.06,
                "lift": 0.12,
                "vignette": 0.65,
                "vignette_center": (0.58, 0.47),
                "vignette_radius": (0.74, 0.66),
                "vignette_start": 0.32,
                "left_min": 0.53,
                "left_span": (0.0, 0.62),
                "bottom_dark": 0.16,
                "bottom_start": 0.75,
                "top_dark": 0.10,
                "grain": 0.0140,
                "grain_chroma": 0.30,
                "quality": 88,
                "max_kb": 450,
            },
        },
    },
}


# --------------------------------------------------------------------------
# Entry point
# --------------------------------------------------------------------------
def main() -> None:
    parser = argparse.ArgumentParser(description="Generate original ambient backgrounds")
    parser.add_argument("--only", default="", help="comma separated theme keys (default: all four)")
    parser.add_argument("--max-kb", type=int, default=0, help="override per-image size budget in KB")
    args = parser.parse_args()

    keys = [k.strip() for k in args.only.split(",") if k.strip()] or list(THEMES)
    unknown = [k for k in keys if k not in THEMES]
    if unknown:
        parser.error(f"unknown theme(s): {', '.join(unknown)}; choose from {', '.join(THEMES)}")

    OUT.mkdir(parents=True, exist_ok=True)
    for key in keys:
        theme = THEMES[key]
        t0 = time.time()
        img, stats = render_theme(theme)
        grade = theme["composition"]["grade"]
        max_kb = args.max_kb or grade["max_kb"]
        path = OUT / f"ambient-{key}.jpg"
        q, nbytes = save_jpeg(img, path, grade["quality"], max_kb * 1024)
        print(
            f"{path.relative_to(ROOT)}  {W}x{H}  q={q}  {nbytes / 1024:.1f}KB  "
            f"mean={stats['mean']:.3f}  left_mean={stats['left_mean']:.3f}  "
            f"left_p95={stats['left_p95']:.3f}  peak={stats['peak']:.3f}  "
            f"hot={stats['hot_fraction'] * 100:.1f}%  [{time.time() - t0:.1f}s]"
        )
        print(f"  {theme['title']}")


if __name__ == "__main__":
    main()
