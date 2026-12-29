#!/usr/bin/env python3
"""Generate crisp, colorful Pocket Arcade PNG icons using Python stdlib only."""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS_DIR = os.path.join(ROOT, "icons")


def make_chunk(chunk_type: bytes, data: bytes) -> bytes:
    chunk = chunk_type + data
    crc = zlib.crc32(chunk) & 0xFFFFFFFF
    return struct.pack(">I", len(data)) + chunk + struct.pack(">I", crc)


def write_png(path: str, width: int, height: int, rgba_bytes: bytes) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)  # filter type: None
        raw.extend(rgba_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), level=6)
    png = b"\x89PNG\r\n\x1a\n" + make_chunk(b"IHDR", ihdr) + make_chunk(b"IDAT", idat) + make_chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else (hi if v > hi else v)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def blend(dst, r: float, g: float, b: float, a: float):
    a = clamp(a)
    if a <= 0.0:
        return dst
    dr, dg, db, da = dst
    out_a = a + da * (1.0 - a)
    if out_a <= 0.0:
        return (0.0, 0.0, 0.0, 0.0)
    out_r = (r * a + dr * da * (1.0 - a)) / out_a
    out_g = (g * a + dg * da * (1.0 - a)) / out_a
    out_b = (b * a + db * da * (1.0 - a)) / out_a
    return (out_r, out_g, out_b, out_a)


def sd_rounded_rect(px: float, py: float, cx: float, cy: float, hw: float, hh: float, r: float) -> float:
    dx = abs(px - cx) - (hw - r)
    dy = abs(py - cy) - (hh - r)
    qx = max(dx, 0.0)
    qy = max(dy, 0.0)
    return math.hypot(qx, qy) + min(max(dx, dy), 0.0) - r


def sd_star(px: float, py: float, cx: float, cy: float, r_outer: float, r_inner: float, points: int = 5) -> float:
    # Signed distance approximation using radial polygon check + edge distance
    x = px - cx
    y = py - cy
    angle = math.atan2(y, x) + math.pi / 2.0
    sector = math.pi / points
    # Fold into [0, sector]
    a = abs(((angle + sector) % (2.0 * sector)) - sector)
    # Segment from outer vertex (0, r_outer) to inner vertex (r_inner*sin(sector), r_inner*cos(sector))
    vx1, vy1 = 0.0, r_outer
    vx2, vy2 = r_inner * math.sin(sector), r_inner * math.cos(sector)
    px_f = math.hypot(x, y) * math.sin(a)
    py_f = math.hypot(x, y) * math.cos(a)

    ex, ey = vx2 - vx1, vy2 - vy1
    wx, wy = px_f - vx1, py_f - vy1
    t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey))
    cx_e, cy_e = vx1 + ex * t, vy1 + ey * t
    dist = math.hypot(px_f - cx_e, py_f - cy_e)
    # Cross product determines inside vs outside
    cross = ex * wy - ey * wx
    return -dist if cross > 0 else dist


def render_icon(size: int, opaque: bool = True) -> bytes:
    buf = bytearray(size * size * 4)
    cx = cy = size * 0.5
    aa = max(1.2, size * 0.008)

    # Corner sparkle dots (normalized coords)
    sparkles = [
        (0.20, 0.22, 0.032, (254, 240, 138)),
        (0.81, 0.20, 0.026, (249, 168, 212)),
        (0.18, 0.78, 0.028, (125, 211, 252)),
        (0.82, 0.77, 0.034, (167, 243, 208)),
    ]

    for y in range(size):
        ny = (y + 0.5) / size
        for x in range(size):
            nx = (x + 0.5) / size

            # Rich indigo -> violet -> magenta diagonal gradient
            grad = clamp(nx * 0.5 + ny * 0.5)
            br = lerp(49.0, 109.0, grad)
            bg = lerp(46.0, 40.0, grad)
            bb = lerp(129.0, 217.0, grad)

            # Soft glowing radial aura behind the star
            rd = math.hypot(nx - 0.5, ny - 0.48)
            glow = math.exp(-rd * rd * 9.5) * 0.42
            br = lerp(br, 244.0, glow)
            bg = lerp(bg, 114.0, glow)
            bb = lerp(bb, 182.0, glow)

            if opaque:
                col = (br, bg, bb, 1.0)
            else:
                d_bg = sd_rounded_rect(nx, ny, 0.5, 0.5, 0.48, 0.48, 0.16)
                a_bg = clamp(0.5 - d_bg * size / aa)
                col = (br, bg, bb, a_bg)

            # Glossy rounded badge border ring
            d_ring = sd_rounded_rect(nx, ny, 0.5, 0.5, 0.43, 0.43, 0.13)
            if abs(d_ring) < 0.022:
                a_ring = clamp(1.0 - abs(d_ring) / 0.016) * 0.25
                col = blend(col, 255.0, 255.0, 255.0, a_ring)

            # Subtle joystick/arcade pill bar at bottom
            d_bar = sd_rounded_rect(nx, ny, 0.5, 0.785, 0.24, 0.055, 0.055)
            if d_bar < 0.02:
                a_bar = clamp(0.5 - d_bar * size / aa)
                col = blend(col, 30.0, 27.0, 75.0, a_bar * 0.72)

            # Three colorful arcade dots inside the pill
            for dx, drgb in [
                (0.36, (251, 113, 133)),
                (0.50, (250, 204, 21)),
                (0.64, (56, 189, 248)),
            ]:
                dd = math.hypot(nx - dx, ny - 0.785) - 0.032
                if dd < 0.01:
                    col = blend(col, drgb[0], drgb[1], drgb[2], clamp(0.5 - dd * size / aa))

            # Sparkle stars in corners
            for sx, sy, sr, srgb in sparkles:
                sd = math.hypot(nx - sx, ny - sy) - sr
                if sd < 0.02:
                    col = blend(col, srgb[0], srgb[1], srgb[2], clamp(0.5 - sd * size / aa) * 0.9)

            # Main center star drop shadow
            d_sh = sd_star(nx, ny, 0.5, 0.485, 0.29, 0.135, 5)
            if d_sh < 0.03:
                col = blend(col, 15.0, 10.0, 40.0, clamp(0.5 - d_sh * size / (aa * 3.0)) * 0.42)

            # Main center chunky gold star
            d_st = sd_star(nx, ny, 0.5, 0.46, 0.285, 0.13, 5)
            if d_st < 0.015:
                a_st = clamp(0.5 - d_st * size / aa)
                # Vertical warm gold gradient
                t_st = clamp((ny - 0.2) / 0.55)
                sr = lerp(254.0, 245.0, t_st)
                sg = lerp(240.0, 158.0, t_st)
                sb = lerp(138.0, 11.0, t_st)
                col = blend(col, sr, sg, sb, a_st)

            # Soft white star inner highlight
            d_hi = sd_star(nx, ny, 0.5, 0.445, 0.16, 0.075, 5)
            if d_hi < 0.015 and ny < 0.47:
                a_hi = clamp(0.5 - d_hi * size / aa) * 0.35
                col = blend(col, 255.0, 255.0, 255.0, a_hi)

            # Cute happy eyes & smile on the star
            for ex in (0.445, 0.555):
                de = math.hypot(nx - ex, ny - 0.455) - 0.019
                if de < 0.01:
                    col = blend(col, 67.0, 20.0, 7.0, clamp(0.5 - de * size / aa))
                dg = math.hypot(nx - (ex - 0.006), ny - 0.449) - 0.007
                if dg < 0.01:
                    col = blend(col, 255.0, 255.0, 255.0, clamp(0.5 - dg * size / aa))

            # Rosy cheeks
            for chx in (0.41, 0.59):
                dch = math.hypot(nx - chx, ny - 0.485) - 0.022
                if dch < 0.01:
                    col = blend(col, 251.0, 113.0, 133.0, clamp(0.5 - dch * size / aa) * 0.55)

            # Smile arc
            sx_m = nx - 0.5
            sy_m = ny - 0.478
            if sy_m > 0.0 and abs(sx_m) < 0.045:
                d_smile = abs(math.hypot(sx_m, sy_m) - 0.036) - 0.0075
                if d_smile < 0.01:
                    col = blend(col, 67.0, 20.0, 7.0, clamp(0.5 - d_smile * size / aa))

            idx = (y * size + x) * 4
            buf[idx] = int(clamp(col[0], 0, 255))
            buf[idx + 1] = int(clamp(col[1], 0, 255))
            buf[idx + 2] = int(clamp(col[2], 0, 255))
            buf[idx + 3] = int(clamp(col[3] * 255.0, 0, 255))

    return bytes(buf)


def main() -> None:
    targets = [
        (os.path.join(ICONS_DIR, "icon-192.png"), 192, True),
        (os.path.join(ICONS_DIR, "icon-512.png"), 512, True),
        (os.path.join(ICONS_DIR, "apple-touch-icon.png"), 180, True),
    ]

    # Android launcher icons (mipmap-*)
    res_dir = os.path.join(ROOT, "android", "app", "src", "main", "res")
    android_densities = [
        ("mipmap-mdpi", 48),
        ("mipmap-hdpi", 72),
        ("mipmap-xhdpi", 96),
        ("mipmap-xxhdpi", 144),
        ("mipmap-xxxhdpi", 192),
    ]
    for folder, size in android_densities:
        targets.append((os.path.join(res_dir, folder, "ic_launcher.png"), size, True))
        targets.append((os.path.join(res_dir, folder, "ic_launcher_round.png"), size, False))

    # Amazon Appstore icons
    store_dir = os.path.join(ROOT, "store-assets")
    targets.append((os.path.join(store_dir, "amazon-icon-512.png"), 512, True))
    targets.append((os.path.join(store_dir, "amazon-icon-114.png"), 114, True))

    for path, size, opaque in targets:
        data = render_icon(size, opaque=opaque)
        write_png(path, size, size, data)
        print(f"Generated {path} ({size}x{size}, {os.path.getsize(path)} bytes)")


if __name__ == "__main__":
    main()
