# Zayed full body, head to toe, for the 3D presentation room (scene/).
#
# There is no rigged 3D model of Zayed. His full-body figure is built from two of the owner's own sources:
#   - his full-body picture docs/scene-refs/ref2-zayed-full-body.jpg (white kandura, ghutra with black agal, beard, sandals),
#     cut out head to toe (rembg u2net_human_seg, feathered, edge colours taken from inside him);
#   - his talking head: the renders of his Anam avatar «ZAYED» (avatar 5e5a5f0b-9bba-47e6-b18f-0e4e9b478e4d, persona
#     f1d379df-763d-413f-8cb3-656b81ea4d62, his own voice). The avatar was made from the same picture, so its rest pose (the idle
#     video) matches the picture's head almost exactly: the script finds the scale and offset by template matching the idle video's
#     first frame against the picture (normalised cross-correlation of the face, agal to beard), then lays every frame of a clip
#     over the picture's head and shoulders with that one transform. Above the seam (the collar) only the video is shown (his head
#     moves, talks, blinks); below it only the picture; the band between is cross-faded (white cloth on white cloth). The video's
#     colours are matched to the picture in that band (per-channel gain).
#   - the outline in the seam band (2026-12-04): the video's shoulders are a little narrower on one side and wider on the other than
#     the picture's, which made a notch at his right shoulder and a ghost at his left arm. In the band (and a short ramp above it)
#     every row of the video is now stretched sideways so that its left and right edges land on the picture's edges, and the
#     band's alpha is the picture's: one outline, no double edge. The picture (an up-scale of ref2) gets a light unsharp mask.
#
# Clips (sources are Anam's signed downloads, kept out of the repository; see scene/ASSETS.md):
#   idle   = the avatar's idle video (idling_video.mp4, 1152 x 768, 17.24 s, no sound): a seamless loop (cross-faded end → start)
#   home   = his welcome, Anam avatar video avv_eb1d5f7d-1920-4801-ba32-4019a731543d (the «OPENING GREETING»), with sound
#   saudi  = his presentation of Saudi Arabia, avatar video avv_e58790d4-2e4e-40d1-8c27-37995ae6329e, with sound
#   uae, qatar, kuwait, oman = his presentations of the four other countries (avatar videos of 2026-12-04, scene/ASSETS.md)
#   (saudi, uae, kuwait, oman re-rendered on 2026-12-04 with that day's counts; their TRIM measured again)
#
# Output (--out = scene/public):
#   media/zayed/zayed-full-<clip>.mp4  side-by-side packing: colour on the LEFT half, alpha as grey on the RIGHT half, H.264
#   img/zayed-full.webp                the still (the idle loop's first frame, RGBA): before the clip plays / reduced motion
#   img/zayed-full-small.webp          a small copy (no-WebGL fallback)
#
# Run by hand from scene/ (ffmpeg, numpy, OpenCV, Pillow, rembg + onnxruntime):
#   python3 -I scripts/zayed-fullbody.py --picture ../docs/scene-refs/ref2-zayed-full-body.jpg --idle idling_video.mp4 \
#       --clip home=welcome.mp4 --clip saudi=saudi.mp4 --clip uae=uae.mp4 ... --work <scratch dir> --out public
# The rembg masks are cached in --work as PNG (one per frame; --masks <dir> adds another cache to read), so a second run only
# re-composites. --masks-only computes the masks and stops. Look at --work/fb-preview-*.png afterwards.
import argparse, os, subprocess, sys
import numpy as np
import cv2
from PIL import Image

SW, SH = 1152, 768                        # Anam's frame
FPS = 25
# his figure in the picture (pixels of ref2, 1320 x 1928): x 434-784, y 613-1703 (rembg bbox) with a margin
FIG = (414, 596, 806, 1716)               # x0, y0, x1, y1
OH = 1600                                 # output height (colour half); the width follows, rounded to 16 (1408 before 2026-12-04)
SEAM = (772, 812)
FEET_Y = 1662                             # picture y below which only the sandals and his feet are kept (no floor)                         # picture y: only the video above SEAM[0], only the picture below SEAM[1]
# the talking clips: (start, end) seconds of the Anam render that are kept (its silence before and after the speech is cut;
# measured with ffmpeg silencedetect -32 dB). The captions' times in src/lib/script.ts are relative to the start.
TRIM = {"home": (1.2, 32.2), "saudi": (0.9, 48.8), "uae": (1.0, 37.2), "qatar": (0.85, 33.1), "kuwait": (1.1, 36.75), "oman": (0.9, 33.15)}
CLIPS = ("home", "saudi", "uae", "qatar", "kuwait", "oman")
LOOP_XFADE = 12


def run_frames(path, t0=None, t1=None):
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


_sess = {}
def rembg_mask(img, model="u2net_human_seg"):
    from rembg import new_session, remove
    if model not in _sess: _sess[model] = new_session(model)
    return np.array(remove(Image.fromarray(img), session=_sess[model], only_mask=True), np.uint8)


def clip_masks(name, fr, work, reuse, keep=True):
    """the rembg mask of every frame, cached as .npy in work (keep=False: return the file paths, not the masks)"""
    out = []
    for i, f in enumerate(fr):
        cands = [os.path.join(work, "%s-%04d.png" % (name, i))]
        if reuse: cands.insert(0, os.path.join(reuse, "%s-%04d.png" % (name, i)))
        hit = next((c for c in cands if os.path.exists(c)), None)
        if hit is None:
            Image.fromarray(rembg_mask(f)).save(cands[-1], compress_level=6); hit = cands[-1]
            if i % 50 == 0: print(name, i, file=sys.stderr, flush=True)
        out.append(load_mask(hit) if keep else hit)
    return out


def load_mask(fn):
    return np.array(Image.open(fn), np.uint8)


def refine_one(win, mid, first=False):
    m = np.median(np.stack(win), axis=0) if mid else (win[0] if first else win[-1])
    m = m.astype(np.float32) / 255.0
    m = np.clip((m - 0.12) / 0.8, 0, 1)
    m = cv2.erode(m, np.ones((3, 3), np.uint8))
    return cv2.GaussianBlur(m, (0, 0), 1.2)


def refine(ms):
    """temporal median of 3 (no flicker), the office halo cut, one pixel in, a soft feather"""
    res = []
    for i in range(len(ms)):
        m = np.median(np.stack(ms[max(0, i - 1):i + 2]), axis=0) if 0 < i < len(ms) - 1 else ms[i]
        m = m.astype(np.float32) / 255.0
        m = np.clip((m - 0.12) / 0.8, 0, 1)
        m = cv2.erode(m, np.ones((3, 3), np.uint8))
        res.append(cv2.GaussianBlur(m, (0, 0), 1.2))
    return res


def decontaminate(c, a, r=4.0):
    """edge colours from inside him, not from the background behind"""
    c = c.astype(np.float32)
    core = (a > 0.92).astype(np.float32)
    w = cv2.GaussianBlur(core, (0, 0), r) + 1e-4
    ext = cv2.GaussianBlur(c * core[..., None], (0, 0), r) / w[..., None]
    k = np.clip((0.92 - a) / 0.6, 0, 1)[..., None] * (w[..., None] > 0.02)
    return c * (1 - k) + ext * k


def find_head(picture_gray, idle0_gray):
    """scale s and offset (tx, ty): picture = s * video + t (template match of the face, agal to beard)"""
    tpl0 = idle0_gray[80:470, 400:740]
    best = None
    for s in np.arange(0.30, 0.40, 0.0025):
        t = cv2.resize(tpl0, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        r = cv2.matchTemplate(picture_gray[540:860, 450:820], t, cv2.TM_CCOEFF_NORMED)
        _, mx, _, loc = cv2.minMaxLoc(r)
        if best is None or mx > best[0]: best = (mx, s, loc)
    mx, s, loc = best
    return s, 450 + loc[0] - 400 * s, 540 + loc[1] - 80 * s, mx


def smooth(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


class Composer:
    def __init__(self, picture, idle0, work):
        pic = np.array(Image.open(picture).convert("RGB"))
        self.U = OH / (FIG[3] - FIG[1])
        self.OW = int(round((FIG[2] - FIG[0]) * self.U / 16) * 16)
        mfn = os.path.join(work, "picture-mask.png")
        if os.path.exists(mfn): pm = load_mask(mfn)
        else:
            crop = pic[FIG[1] - 40:FIG[3] + 20, FIG[0] - 40:FIG[2] + 40]
            m = rembg_mask(crop)
            pm = np.zeros(pic.shape[:2], np.uint8); pm[FIG[1] - 40:FIG[3] + 20, FIG[0] - 40:FIG[2] + 40] = m
            Image.fromarray(pm).save(mfn)
        s, tx, ty, score = find_head(cv2.cvtColor(pic, cv2.COLOR_RGB2GRAY), cv2.cvtColor(idle0, cv2.COLOR_RGB2GRAY))
        print("head match: scale %.4f offset %.1f %.1f score %.3f" % (s, tx, ty, score), file=sys.stderr)
        if score < 0.85: sys.exit("the idle video's face does not match the picture well enough (score %.3f)" % score)
        self.s, self.tx, self.ty = s, tx, ty
        U, OW = self.U, self.OW
        # the picture in output space (Lanczos up-scale), its alpha refined and its edge colours decontaminated
        A = np.float32([[U, 0, -FIG[0] * U], [0, U, -FIG[1] * U]])
        pa = pm.astype(np.float32) / 255.0
        pa = np.clip((pa - 0.1) / 0.8, 0, 1); pa = cv2.erode(pa, np.ones((3, 3), np.uint8))
        # the floor between and around his sandals (the hem's grey shadow on the marble) is not him: below the hem only the dark
        # sandals and the warm skin of his feet stay
        pf = pic.astype(np.float32); lum = pf.mean(2); chroma = pf.max(2) - pf.min(2)
        yy = np.arange(pic.shape[0])[:, None]
        floor = (yy >= FEET_Y) & (chroma < 22) & (lum >= 50) & ~((lum > 122) & (yy < FEET_Y + 14))
        pa = pa * (1 - cv2.GaussianBlur(floor.astype(np.float32), (0, 0), 1.2))
        pa = cv2.GaussianBlur(pa, (0, 0), 0.9)
        pc = decontaminate(pic, pa, 3.0)
        pc = cv2.warpAffine(pc, A, (OW, OH), flags=cv2.INTER_LANCZOS4)
        # a light unsharp mask on the up-scaled picture (his kandura's folds, the sandals)
        blur = cv2.GaussianBlur(pc, (0, 0), 1.6)
        self.pc = np.clip(pc + 0.55 * (pc - blur), 0, 255)
        # the up-scale widens the cut-out's soft edge: tightened back to ~1.5 px (the video's own edge is that sharp)
        self.pa = np.clip((cv2.warpAffine(pa, A, (OW, OH), flags=cv2.INTER_LINEAR) - 0.5) * 2.0 + 0.5, 0, 1)
        # the video → output transform
        self.V = np.float32([[s * U, 0, (tx - FIG[0]) * U], [0, s * U, (ty - FIG[1]) * U]])
        y = (np.arange(OH, dtype=np.float32) / U) + FIG[1]          # picture y of every output row
        self.hw = (1 - smooth((y - SEAM[0]) / (SEAM[1] - SEAM[0])))[:, None]   # 1 = video, 0 = picture
        # the rows whose outline is matched to the picture's: a ramp of RAMP picture px above the band, then the band itself
        RAMP = 46
        self.r0 = int((SEAM[0] - RAMP - FIG[1]) * U); self.rs = int((SEAM[0] - FIG[1]) * U); self.r1 = int((SEAM[1] - FIG[1]) * U) + 2
        self.pedge = [self.edges(self.pa[r]) for r in range(OH)]
        # where the video frame ends (its bottom and side edges fade, so no hard edge is ever visible)
        vy1 = (ty + SH * s - FIG[1]) * U
        if vy1 < (SEAM[1] - FIG[1]) * U + 6: sys.exit("the video ends above the seam")
        self.gain = None

    @staticmethod
    def edges(row, th=0.5):
        on = np.nonzero(row > th)[0]
        if len(on) < 8: return None
        # sub-pixel edges (linear between the last pixel under and the first over the threshold)
        l, r = on[0], on[-1]
        lf = l - (row[l] - th) / max(1e-3, row[l] - row[l - 1]) if l > 0 else float(l)
        rf = r + (row[r] - th) / max(1e-3, row[r] - row[r + 1]) if r < len(row) - 1 else float(r)
        return float(lf), float(rf)

    def match_outline(self, vc, va):
        """stretch the video's rows r0..r1 sideways so that its edges land on the picture's (smoothly over the ramp)"""
        OW = self.OW
        rows = range(self.r0, min(self.r1, OH))
        ve = [self.edges(va[r]) for r in rows]
        dl = np.array([(p[0] - v[0]) if (p and v) else np.nan for p, v in zip((self.pedge[r] for r in rows), ve)])
        dr = np.array([(p[1] - v[1]) if (p and v) else np.nan for p, v in zip((self.pedge[r] for r in rows), ve)])
        if np.all(np.isnan(dl)) or np.all(np.isnan(dr)): return vc, va
        # smooth along the rows (an outline has no steps); missing rows take their neighbours' values
        idx = np.arange(len(dl))
        for d in (dl, dr):
            ok = ~np.isnan(d); d[~ok] = np.interp(idx[~ok], idx[ok], d[ok])
        k = max(3, int(9 * self.U)) | 1
        dl = cv2.GaussianBlur(dl.reshape(-1, 1).astype(np.float32), (1, k), 0).ravel()
        dr = cv2.GaussianBlur(dr.reshape(-1, 1).astype(np.float32), (1, k), 0).ravel()
        mx = np.zeros((OH, OW), np.float32) + np.arange(OW, dtype=np.float32)[None, :]
        my = np.zeros((OH, OW), np.float32) + np.arange(OH, dtype=np.float32)[:, None]
        xs = np.arange(OW, dtype=np.float32)
        for i, r in enumerate(rows):
            w = smooth((r - self.r0) / max(1, self.rs - self.r0))        # 0 at the ramp's top, 1 from the band on
            pe = self.pedge[r]
            if not pe or ve[i] is None: continue
            pl, pr = pe
            vl, vr = pl - dl[i] * w, pr - dr[i] * w                       # where the edges of the video are taken from
            # destination x → source x: pl→vl, pr→vr linearly; outside the edges shifted by the same amount
            src = np.where(xs < pl, xs - pl + vl, np.where(xs > pr, xs - pr + vr, vl + (xs - pl) * (vr - vl) / max(1.0, pr - pl)))
            mx[r] = src
        vc2 = cv2.remap(vc.astype(np.float32), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        va2 = cv2.remap(va.astype(np.float32), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        return vc2, va2

    def frame(self, f, a):
        U, OW = self.U, self.OW
        vc = cv2.warpAffine(decontaminate(f, a), self.V, (OW, OH), flags=cv2.INTER_AREA if self.s * U < 1 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        va = np.clip(cv2.warpAffine(a, self.V, (OW, OH), flags=cv2.INTER_LINEAR, borderValue=0), 0, 1)
        vc, va = self.match_outline(vc, va)
        if self.gain is None:
            # colour match in the seam band where both are him
            band = (self.hw[:, 0] > 0.05) & (self.hw[:, 0] < 0.98)
            sel = np.zeros((OH, OW), bool); sel[band] = True
            sel &= (va > 0.95) & (self.pa > 0.95)
            # and the face/ghutra: the rows just above the seam, compared with the picture's own pixels
            up = np.zeros((OH, OW), bool); up[int((SEAM[0] - 110 - FIG[1]) * U):int((SEAM[0] - FIG[1]) * U)] = True
            up &= (va > 0.95) & (self.pa > 0.95)
            m = sel | up
            g = (self.pc[m].mean(0) + 1) / (vc[m].mean(0) + 1)
            self.gain = np.clip(g, 0.8, 1.25).astype(np.float32)
            print("colour gain", np.round(self.gain, 3), "pixels", int(m.sum()), file=sys.stderr)
        vc = vc * self.gain
        hw = self.hw
        # alpha: the video above the seam, the picture's outline from the band down (its colours cross-faded inside him)
        wa_v = va * hw
        wa_p = self.pa * (1 - hw)
        al = np.clip(wa_v + wa_p, 0, 1)
        al[self.rs:] = self.pa[self.rs:]                     # from the band down: the picture's outline only
        col = (vc * wa_v[..., None] + self.pc * wa_p[..., None]) / np.maximum(wa_v + wa_p, 1e-4)[..., None]
        # band pixels the video does not cover but the picture does: the picture's colour
        col = np.where(((wa_v + wa_p) < 1e-3)[..., None], self.pc, col)
        col = col * (al[..., None] > 0.004)
        return np.clip(col, 0, 255).astype(np.uint8), al


def pack(col, al):
    bot = np.repeat(np.clip(al * 255 + 0.5, 0, 255).astype(np.uint8)[..., None], 3, axis=2)
    return np.concatenate([col, bot], axis=1)


def encode(out, packed, w, h, audio=None, crf=24):
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (w * 2, h), "-r", str(FPS), "-i", "-"]
    if audio: cmd += ["-ss", str(audio[1]), "-t", str(audio[2] - audio[1]), "-i", audio[0], "-map", "0:v", "-map", "1:a:0", "-c:a", "aac", "-b:a", "48k", "-ac", "1", "-ar", "24000", "-shortest"]
    else: cmd += ["-an"]
    cmd += ["-vf", "scale=out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-preset", "veryslow", "-crf", str(crf), "-profile:v", "high",
            "-tune", "film", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-g", "100",
            "-x264-params", "aq-mode=3:deblock=-1,-1", "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for fr in packed: p.stdin.write(fr.tobytes())
    p.stdin.close()
    if p.wait() != 0: sys.exit("ffmpeg failed for " + out)


def preview(path, items):
    tiles = []
    for col, al in items:
        bg = np.zeros_like(col, np.float32); bg[:] = (40, 30, 22)
        tiles.append((col * al[..., None] + bg * (1 - al[..., None])).astype(np.uint8))
    Image.fromarray(np.concatenate(tiles, axis=1)).save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--picture", required=True); ap.add_argument("--idle", required=True)
    ap.add_argument("--clip", action="append", default=[], help="NAME=PATH of a talking clip (" + ", ".join(CLIPS) + ")")
    ap.add_argument("--work", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--masks", help="another directory of cached masks to read")
    ap.add_argument("--only", help="comma list of the clips to build (idle and/or clip names); default all given")
    ap.add_argument("--crf", type=int, default=25)
    ap.add_argument("--masks-only", action="store_true", help="compute (and cache) the masks of the given clips and stop")
    ap.add_argument("--preview-only", action="store_true", help="write the previews of a few frames and stop")
    o = ap.parse_args()
    clips = {}
    for c in o.clip:
        name, _, path = c.partition("=")
        if name not in TRIM or not TRIM[name] or not path: sys.exit("unknown clip or no TRIM: " + c)
        clips[name] = path
    os.makedirs(o.work, exist_ok=True)
    media = os.path.join(o.out, "media", "zayed"); os.makedirs(media, exist_ok=True)
    os.makedirs(os.path.join(o.out, "img"), exist_ok=True)
    only = set((o.only or ",".join(["idle"] + list(clips))).split(","))

    if o.masks_only:
        for name, src in clips.items():
            if name in only: n = len(clip_masks(name, run_frames(src, *TRIM[name]), o.work, o.masks, keep=False)); print(name, n, "masks", file=sys.stderr)
        return

    fi = list(run_frames(o.idle))
    C = Composer(o.picture, fi[0], o.work)
    print("output colour half %d x %d (upscale of the picture %.3f, of the video %.3f)" % (C.OW, OH, C.U, C.s * C.U), file=sys.stderr)

    mi = refine(clip_masks("idle", fi, o.work, o.masks))
    C.frame(fi[0], mi[0])   # the colour gain: measured once, on the idle loop's first frame, the same for every clip
    if o.preview_only:
        items = [C.frame(fi[i], mi[i]) for i in (0, len(fi) // 2)]
        for name, src in clips.items():
            if name not in only: continue
            fr = list(run_frames(src, *TRIM[name]))[:260]
            mh = refine(clip_masks(name, fr, o.work, o.masks))
            items += [C.frame(fr[i], mh[i]) for i in (60, 200)]
        preview(os.path.join(o.work, "fb-preview.png"), items)
        return

    if "idle" in only:
        n, F = len(fi), LOOP_XFADE
        out = []
        for i in range(n - F):
            if i < F:
                w = (i + 1) / (F + 1)
                f = (fi[n - F + i] * (1 - w) + fi[i] * w).astype(np.uint8); a = mi[n - F + i] * (1 - w) + mi[i] * w
            else: f, a = fi[i], mi[i]
            out.append(C.frame(f, a))
        encode(os.path.join(media, "zayed-full-idle.mp4"), [pack(*x) for x in out], C.OW, OH, crf=o.crf - 1)
        col, al = out[0]
        rgba = Image.fromarray(np.dstack([col, np.clip(al * 255 + 0.5, 0, 255).astype(np.uint8)]), "RGBA")
        rgba.save(os.path.join(o.out, "img", "zayed-full.webp"), quality=88, method=6)
        rgba.resize((C.OW // 4, OH // 4), Image.LANCZOS).save(os.path.join(o.out, "img", "zayed-full-small.webp"), quality=80, method=6)
        preview(os.path.join(o.work, "fb-preview-idle.png"), [out[0], out[len(out) // 2]])
        del out
    for name, src in clips.items():
        if name not in only: continue
        # streamed (a long clip does not fit in memory): the masks first (cached on disk), then frame by frame
        ms = clip_masks(name, run_frames(src, *TRIM[name]), o.work, o.masks, keep=False)
        n = len(ms); picks = {n // 5: None, n // 2: None, 4 * n // 5: None}
        def gen():
            for i, f in enumerate(run_frames(src, *TRIM[name])):
                if i >= n: break
                win = [load_mask(ms[j]) for j in range(max(0, i - 1), min(n, i + 2))]
                a = refine_one(win, 0 < i < n - 1, i == 0)
                col, al = C.frame(f, a)
                if i in picks: picks[i] = (col, al)
                yield pack(col, al)
        encode(os.path.join(media, "zayed-full-%s.mp4" % name), gen(), C.OW, OH, audio=(src, TRIM[name][0], TRIM[name][1]), crf=o.crf)
        preview(os.path.join(o.work, "fb-preview-%s.png" % name), [v for v in picks.values() if v is not None])
    for f in sorted(os.listdir(media)): print(f, os.path.getsize(os.path.join(media, f)))


if __name__ == "__main__":
    main()
