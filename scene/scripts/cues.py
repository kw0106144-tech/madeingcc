# The caption times of Zayed's country clips (all five; Saudi Arabia's since its 2026-12-04 render) (scene/src/lib/script.ts). Run from scene/ after scripts/zayed-fullbody.py:
#   python3 -I scripts/cues.py public/media/zayed
# Each clip's speech segments are measured on the finished (trimmed) clip with ffmpeg silencedetect (-32 dB, 0.3 s). The script's
# text is split into caption lines (CHUNKS below, the Arabic word for word what he says); each line gets a share of the speech time
# in proportion to its spoken length (digits counted as the words he says for them), and every boundary is moved to the nearest
# pause. Prints the cue arrays for script.ts; with --write src/lib/script.ts it puts them there itself (the lines after each
# «//@cues XX» marker, up to the array's end, and the clip's duration), so it can be run again after a new render.
import json, re, subprocess, sys

CHUNKS = {
    "SA": [
        ("هذي المملكة العربية السعودية، ومنصّتها الوطنية «منصة صنع في السعودية»،", "This is the Kingdom of Saudi Arabia, and its national platform, Made in Saudi Gate,", "platform"),
        ("على موقع madeinsaudigate.com.", "at madeinsaudigate.com.", "links"),
        ("المنصة تعرض دليل المصانع والشركات والمنتجات.", "The platform shows a directory of factories, companies and products.", "factories"),
        ("وحسب ما تعرضه المنصة اليوم: 713 مصنعاً،", "According to what the platform shows today: 713 factories,", "factories"),
        ("و1,147 منتجاً، في 13 منطقة إدارية.", "1,147 products, in 13 administrative regions.", "products"),
        ("وللأعضاء فيها المناقصات وطلبات الأسعار والمشاريع:", "For members, it has tenders, requests for quotation and projects:", "tenders"),
        ("اليوم 107 مناقصات مفتوحة، و39 طلب سعر، و119 مشروعاً، وتفاصيلها للأعضاء فقط.", "today 107 open tenders, 39 requests for quotation and 119 projects; their details are for members only.", "tenders"),
        ("وفي المنصة خمس باقات سنوية، ومن مساعديها فاطمة وفيصل يرافقونكم في التسجيل.", "The platform has five yearly packages, and its assistants Fatima and Faisal are with you through registration.", "register"),
        ("تفضلوا زوروا المنصة وسجّلوا شركتكم، وخلونا نكمل جولتنا.", "Visit the platform and register your company, and let's continue our tour.", "links"),
    ],
    "AE": [
        ("وهذي دولة الإمارات العربية المتحدة، ومنصّتها الوطنية «منصة صنع في الإمارات»،", "And this is the United Arab Emirates, and its national platform, Made in UAE Gate,", "platform"),
        ("على موقع madeinuaegate.ae.", "at madeinuaegate.ae.", "links"),
        ("وحسب ما تعرضه المنصة اليوم: 677 مصنعاً، و561 منتجاً.", "According to what the platform shows today: 677 factories and 561 products.", "factories"),
        ("وللأعضاء 43 مناقصة مفتوحة، و35 طلب سعر، و60 مشروعاً، وتفاصيلها للأعضاء فقط.", "For members: 43 open tenders, 35 requests for quotation and 60 projects; their details are for members only.", "tenders"),
        ("ومن مساعديها شيخة للتسجيل، وسلطان مستشار الأعمال للشركاء.", "Its assistants include Sheikha for registration, and Sultan, the business advisor of the partners.", "register"),
        ("تفضلوا سجّلوا شركتكم، وخلونا نكمل جولتنا.", "Please register your company, and let's continue our tour.", "links"),
    ],
    "QA": [
        ("وهذي دولة قطر، ومنصّتها الوطنية «منصة صنع في قطر»،", "And this is the State of Qatar, and its national platform, Made in Qatar Gate,", "platform"),
        ("وموقعها اليوم madeinqatargate.pages.dev.", "today at madeinqatargate.pages.dev.", "links"),
        ("وحسب ما تعرضه المنصة اليوم: 551 مصنعاً، و300 منتج.", "According to what the platform shows today: 551 factories and 300 products.", "factories"),
        ("وللأعضاء 17 مناقصة مفتوحة، و14 مشروعاً، وتفاصيلها للأعضاء فقط.", "For members: 17 open tenders and 14 projects; their details are for members only.", "tenders"),
        ("وفي المنصة خمس باقات سنوية، ومن مساعديها مريم وجاسم.", "The platform has five yearly packages, and its assistants include Maryam and Jassim.", "register"),
        ("تفضلوا زوروا المنصة وسجّلوا شركتكم، وخلونا نكمل جولتنا.", "Visit the platform and register your company, and let's continue our tour.", "links"),
    ],
    "KW": [
        ("وهذي دولة الكويت، ومنصّتها الوطنية «منصة صنع في الكويت»،", "And this is the State of Kuwait, and its national platform, Made in Kuwait Gate,", "platform"),
        ("على موقع www.madeinkuwaitgate.com.", "at www.madeinkuwaitgate.com.", "links"),
        ("وحسب ما تعرضه المنصة اليوم: 696 مصنعاً في الدليل.", "According to what the platform shows today: 696 factories in the directory.", "factories"),
        ("وللأعضاء 178 مناقصة مفتوحة، و203 طلبات سعر، و20 مشروعاً، وتفاصيلها للأعضاء فقط.", "For members: 178 open tenders, 203 requests for quotation and 20 projects; their details are for members only.", "tenders"),
        ("وفي المنصة خمس باقات سنوية، ومن مساعديها دانة ومبارك.", "The platform has five yearly packages, and its assistants include Dana and Mubarak.", "register"),
        ("تفضلوا زوروا المنصة وسجّلوا شركتكم، وخلونا نكمل جولتنا.", "Visit the platform and register your company, and let's continue our tour.", "links"),
    ],
    "OM": [
        ("وهذي سلطنة عُمان، ومنصّتها الوطنية «منصة صنع في عُمان»،", "And this is the Sultanate of Oman, and its national platform, Made in Oman Gate,", "platform"),
        ("على موقع www.madeinomangate.com.", "at www.madeinomangate.com.", "links"),
        ("وحسب ما تعرضه المنصة اليوم: 711 مصنعاً في الدليل.", "According to what the platform shows today: 711 factories in the directory.", "factories"),
        ("وللأعضاء 185 مناقصة مفتوحة، و34 مشروعاً، وتفاصيلها للأعضاء فقط.", "For members: 185 open tenders and 34 projects; their details are for members only.", "tenders"),
        ("وفي المنصة خمس باقات سنوية، ومن مساعديها ريم وسالم.", "The platform has five yearly packages, and its assistants include Reem and Salem.", "register"),
        ("تفضلوا زوروا المنصة وسجّلوا شركتكم، وخلونا نكمل جولتنا.", "Visit the platform and register your company, and let's continue our tour.", "links"),
    ],
}
FILES = {"SA": "zayed-full-saudi.mp4", "AE": "zayed-full-uae.mp4", "QA": "zayed-full-qatar.mp4", "KW": "zayed-full-kuwait.mp4", "OM": "zayed-full-oman.mp4"}
# what a number sounds like, roughly (letters of its Arabic words)
DIG = {1: 5, 2: 6, 3: 6}


def spoken(t):
    n = 0
    for tok in re.findall(r"\d[\d,]*|[A-Za-z.]+|[؀-ۿ]+", t):
        if tok[0].isdigit(): d = len(tok.replace(",", "")); n += {1: 5, 2: 11, 3: 18, 4: 24}.get(d, 24)
        elif tok[0].isascii(): n += len(tok.replace(".", "")) * 0.9 + tok.count(".") * 3
        else: n += len(tok) + 1
    return n


def segments(path):
    out = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", "silencedetect=noise=-32dB:d=0.3", "-f", "null", "-"], capture_output=True, text=True).stderr
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], capture_output=True, text=True).stdout)
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]; en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
    sil = list(zip(st, en + [dur] * (len(st) - len(en))))
    speech, t = [], 0.0
    for a, b in sil:
        if a > t + 0.05: speech.append((t, a))
        t = b
    if t < dur - 0.05: speech.append((t, dur))
    return speech, dur


def main():
    d = sys.argv[1]
    write = sys.argv[sys.argv.index("--write") + 1] if "--write" in sys.argv else None
    src = open(write, encoding="utf-8").read() if write else None
    for code, chunks in CHUNKS.items():
        path = f"{d}/{FILES[code]}"
        try: open(path, "rb").close()
        except OSError: print("// %s: no %s yet" % (code, path)); continue
        sp, dur = segments(path)
        total = sum(b - a for a, b in sp)
        w = [spoken(c[0]) for c in chunks]; W = sum(w)
        def at(frac):  # real time at a fraction of the speech time
            need = frac * total
            for a, b in sp:
                if need <= b - a: return a + need
                need -= b - a
            return sp[-1][1]
        gaps = [(sp[i][1] + sp[i + 1][0]) / 2 for i in range(len(sp) - 1)]
        cuts, acc = [], 0
        for x in w[:-1]:
            acc += x; t = at(acc / W)
            g = min(gaps, key=lambda g: abs(g - t)) if gaps else t
            cuts.append(g if abs(g - t) < 1.6 and g not in cuts else t)
        bounds = [0.0] + cuts + [dur]
        lines = []
        for i, (ar, en, f) in enumerate(chunks):
            lo, hi = bounds[i], bounds[i + 1]
            inside = [(max(a, lo), min(b, hi)) for a, b in sp if b > lo and a < hi]
            t0, t1 = (inside[0][0], inside[-1][1]) if inside else (lo, hi)
            lines.append('    { t0: %.2f, t1: %.2f, text: [%s, %s], focus: "%s" },' % (t0, t1, json.dumps(ar, ensure_ascii=False), json.dumps(en), f))
        print("// %s  %s  %.1f s, speech %s" % (code, FILES[code], dur, " ".join("%.2f-%.2f" % s for s in sp)))
        print("\n".join(lines))
        if src is not None:
            m = re.search(r"(duration: )[\d.]+(,\n  cues: \[\n    //@cues %s\n)(.*?)(\n  \],)" % code, src, re.S)
            if not m: sys.exit("no //@cues %s marker in %s" % (code, write))
            src = src[:m.start()] + m.group(1) + "%.1f" % dur + m.group(2) + "\n".join(lines) + m.group(4) + src[m.end():]
    if src is not None:
        open(write, "w", encoding="utf-8").write(src); print("written:", write)


if __name__ == "__main__":
    main()
