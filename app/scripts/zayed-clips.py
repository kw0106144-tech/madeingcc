# Zayed's moving figure: his two page clips, cut out of the office and packed as "colour over alpha" H.264, like Reem's and
# Sheikha's on the national platforms (madeinomangate data/reem-live.js, madeinuaegate data/sheikha-live.js).
#
# Sources (the platform's own renders of the owner's Anam avatar «ZAYED» 5e5a5f0b-9bba-47e6-b18f-0e4e9b478e4d, persona
# f1d379df-763d-413f-8cb3-656b81ea4d62; his voice is the persona's own, untouched):
#   idle  = the avatar's idle video (anam_avatar_get → idleVideoUrl, idling_video.mp4, 1152 x 768, 17.24 s, no sound)
#   home  = his welcome: Anam avatar video avv_eb1d5f7d-1920-4801-ba32-4019a731543d (personaId only, the four paragraphs of
#           «OPENING GREETING» in docs/zayed/system-prompt.md, 1152 x 768, 34.2 s with AAC sound)
# The download links expire after an hour: fetch them again with the Anam tools (anam_avatar_get / anam_avatar_video_get).
#
# Output (public/media/zayed/):
#   zayed-cut-idle.mp4  580 x 988: the top half is the colour, the bottom half the alpha as grey; muted, loops seamlessly
#                       (its last half second cross-fades into its first frames)
#   zayed-cut-home.mp4  the same packing, his welcome with its sound (mono AAC), the silence at both ends trimmed
#   ../../img/zayed-cut.webp  the idle loop's first frame with transparency (reduced motion, no video, before the clip plays)
#   ../../img/zayed-mask.webp the live call's soft mask: where he is in any frame of the clips (the Anam stream has the same framing)
#
# Run by hand, from app/ (needs ffmpeg, numpy, OpenCV, Pillow and rembg with onnxruntime: pip install rembg onnxruntime):
#   python3 -I scripts/zayed-clips.py --idle <idling_video.mp4> --home <welcome.mp4> --work <scratch dir> --out public
# The masks are cached in --work (one .npy per frame), so a second run only re-packs. Look at --work/preview-*.png afterwards.
import argparse, json, os, subprocess, sys
import numpy as np
import cv2
from PIL import Image

SW, SH = 1152, 768                 # Anam's frame
CROP = (132, 0, 1032, 768)         # x0, y0, x1, y1 in the source: his whole figure in both clips (--bbox: x 132-1033, y 37-767)
OW = 580                           # packed width; the colour half is OW x OH
OH = round(OW * (CROP[3] - CROP[1]) / (CROP[2] - CROP[0]) / 2) * 2
FPS = 25
HOME_TRIM = (1.2, 32.2)            # seconds of the welcome kept (the render starts and ends with silence)
LOOP_XFADE = 12                    # frames of the idle loop's cross-fade


def frames(path, t0=None, t1=None):
    cmd = ["ffmpeg", "-v", "error"]
    if t0 is not None: cmd += ["-ss", str(t0)]
    cmd += ["-i", path]
    if t1 is not None: cmd += ["-t", str(t1 - (t0 or 0))]
    cmd += ["-map", "0:v:0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n = SW * SH * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).reshape(SH, SW, 3)
    p.wait()


def masks(name, fr, work):
    from rembg import new_session, remove
    sess = None
    out = []
    for i, f in enumerate(fr):
        fn = os.path.join(work, "%s-%04d.npy" % (name, i))
        if os.path.exists(fn):
            out.append(np.load(fn)); continue
        if sess is None: sess = new_session("u2net_human_seg")
        m = np.array(remove(Image.fromarray(f), session=sess, only_mask=True), np.uint8)
        np.save(fn, m); out.append(m)
        if i % 50 == 0: print(name, i, file=sys.stderr, flush=True)
    return out


def refine(ms):
    """temporal median of 3 (no flicker), a soft feathered edge, the faint office halo cut away"""
    res = []
    for i in range(len(ms)):
        m = np.median(np.stack(ms[max(0, i - 1):i + 2]), axis=0) if 0 < i < len(ms) - 1 else ms[i]
        m = m.astype(np.float32) / 255.0
        m = np.clip((m - 0.12) / 0.8, 0, 1)                      # the halo of the office
        m = cv2.erode(m, np.ones((3, 3), np.uint8))               # one pixel in: no office colour on the rim
        m = cv2.GaussianBlur(m, (0, 0), 1.4)                      # soft feather
        res.append(m)
    return res


def decontaminate(f, a):
    """edge colours from inside him, not from the office behind (mask-weighted blur where the alpha is partial)"""
    c = f.astype(np.float32)
    core = (a > 0.92).astype(np.float32)
    w = cv2.GaussianBlur(core, (0, 0), 4.0) + 1e-4
    ext = cv2.GaussianBlur(c * core[..., None], (0, 0), 4.0) / w[..., None]
    k = np.clip((0.92 - a) / 0.6, 0, 1)[..., None] * (w[..., None] > 0.02)
    return c * (1 - k) + ext * k


def bottom_fade(h):
    """his bust dissolves into the hologram's floor light over the last 16 % (he stands on the light, not on a cut edge)"""
    y = np.arange(h, dtype=np.float32) / (h - 1)
    r = np.clip((1.0 - y) / 0.16, 0, 1)
    return (r * r * (3 - 2 * r))[:, None]


def side_fade(w):
    """the tips of his shoulders soften at the crop's sides"""
    x = np.arange(w, dtype=np.float32) / (w - 1)
    r = np.clip(np.minimum(x, 1 - x) / 0.035, 0, 1)
    return (r * r * (3 - 2 * r))[None, :]


def pack(f, a):
    x0, y0, x1, y1 = CROP
    col = decontaminate(f, a)[y0:y1, x0:x1]
    al = a[y0:y1, x0:x1] * bottom_fade(y1 - y0) * side_fade(x1 - x0)
    col = cv2.resize(col, (OW, OH), interpolation=cv2.INTER_AREA)
    al = cv2.resize(al, (OW, OH), interpolation=cv2.INTER_AREA)
    col = col * (al[..., None] > 0.004)                           # nothing but black where he is not (smaller file)
    top = np.clip(col, 0, 255).astype(np.uint8)
    bot = np.repeat(np.clip(al * 255 + 0.5, 0, 255).astype(np.uint8)[..., None], 3, axis=2)
    return np.concatenate([top, bot], axis=0), top, al


def encode(out, packed, audio=None, crf=27):
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (OW, OH * 2), "-r", str(FPS), "-i", "-"]
    if audio: cmd += ["-ss", str(audio[1]), "-t", str(audio[2] - audio[1]), "-i", audio[0], "-map", "0:v", "-map", "1:a:0", "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-shortest"]
    else: cmd += ["-an"]
    cmd += ["-vf", "scale=out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-preset", "slower", "-crf", str(crf), "-profile:v", "high",
            "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-g", "50",
            "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for fr in packed: p.stdin.write(fr.tobytes())
    p.stdin.close()
    if p.wait() != 0: sys.exit("ffmpeg failed for " + out)


def preview(path, tops, als, idx):
    tiles = []
    for i in idx:
        bg = np.zeros_like(tops[i], np.float32); bg[:] = (255, 0, 255)
        a = als[i][..., None]
        tiles.append((tops[i] * a + bg * (1 - a)).astype(np.uint8))
    Image.fromarray(np.concatenate(tiles, axis=1)).save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--idle", required=True); ap.add_argument("--home", required=True)
    ap.add_argument("--work", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--bbox", action="store_true", help="print the union of his masks (to set CROP) and stop")
    o = ap.parse_args()
    os.makedirs(o.work, exist_ok=True)
    media = os.path.join(o.out, "media", "zayed"); os.makedirs(media, exist_ok=True)
    os.makedirs(os.path.join(o.out, "img"), exist_ok=True)

    fi = list(frames(o.idle))
    fh = list(frames(o.home, *HOME_TRIM))
    mi = masks("idle", fi, o.work)
    mh = masks("home", fh, o.work)
    if o.bbox:
        u = np.max(np.stack(mi + mh), axis=0) > 40
        ys, xs = np.where(u); print(json.dumps({"x0": int(xs.min()), "x1": int(xs.max()), "y0": int(ys.min()), "y1": int(ys.max())})); return

    # the idle loop: frames and masks cross-faded so its end runs into its start without a jump
    ai = refine(mi)
    n, F = len(fi), LOOP_XFADE
    fi2, ai2 = [], []
    for i in range(n - F):
        if i < F:
            w = (i + 1) / (F + 1)
            fi2.append((fi[n - F + i] * (1 - w) + fi[i] * w).astype(np.uint8)); ai2.append(ai[n - F + i] * (1 - w) + ai[i] * w)
        else:
            fi2.append(fi[i]); ai2.append(ai[i])
    pi = [pack(f, a) for f, a in zip(fi2, ai2)]
    encode(os.path.join(media, "zayed-cut-idle.mp4"), [p[0] for p in pi], crf=27)
    preview(os.path.join(o.work, "preview-idle.png"), [p[1] for p in pi], [p[2] for p in pi], [0, len(pi) // 2, len(pi) - 1])

    # the still: the loop's first frame with transparency
    top, al = pi[0][1], pi[0][2]
    rgba = np.dstack([top, np.clip(al * 255 + 0.5, 0, 255).astype(np.uint8)])
    Image.fromarray(rgba, "RGBA").save(os.path.join(o.out, "img", "zayed-cut.webp"), quality=86, method=6)

    ah = refine(mh)
    ph = [pack(f, a) for f, a in zip(fh, ah)]
    encode(os.path.join(media, "zayed-cut-home.mp4"), [p[0] for p in ph], audio=(o.home, HOME_TRIM[0], HOME_TRIM[1]), crf=28)
    preview(os.path.join(o.work, "preview-home.png"), [p[1] for p in ph], [p[2] for p in ph], [0, len(ph) // 3, 2 * len(ph) // 3, len(ph) - 1])
    # the live call's mask (img/zayed-mask.webp): where he is in any frame of both clips, widened and soft, so the office of the Anam
    # stream fades away around him at the same framing (the page lays it over the whole 3:2 stream)
    acc = np.zeros((SH, SW), np.float32)
    for m in mi + mh: acc = np.maximum(acc, m.astype(np.float32) / 255.0)
    acc = cv2.dilate(acc, np.ones((15, 15), np.uint8))
    acc = cv2.GaussianBlur(acc, (0, 0), 9) * bottom_fade(SH)
    ma = cv2.resize(acc, (SW // 2, SH // 2), interpolation=cv2.INTER_AREA)
    rgba = np.zeros((SH // 2, SW // 2, 4), np.uint8); rgba[..., :3] = 255; rgba[..., 3] = np.clip(ma * 255 + 0.5, 0, 255).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(os.path.join(o.out, "img", "zayed-mask.webp"), quality=80, method=6)
    for f in ("zayed-cut-idle.mp4", "zayed-cut-home.mp4"): print(f, os.path.getsize(os.path.join(media, f)))
    print("zayed-cut.webp", os.path.getsize(os.path.join(o.out, "img", "zayed-cut.webp")), "colour half", OW, "x", OH)


if __name__ == "__main__":
    main()
