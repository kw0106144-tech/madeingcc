// What the guide "says": the subtitles bar (always, aria-live) and the speech bubble above the guide's head, revealed word by word
// in sync. With the voice switched on, the browser's own speech synthesis reads the line and its word-boundary events drive the
// subtitles; otherwise (or without boundary events) a reading-speed timer does.
import { getLang } from "./i18n";

export interface Line { ar: string; en: string }

export class Narrator {
  private token = 0;
  voice = false;
  constructor(private subs: HTMLElement, private bubble: HTMLElement) {}

  private render(words: string[], upto: number) {
    const html = words.map((w, i) => `<span class="w${i < upto ? " said" : ""}">${esc(w)}</span>`).join(" ");
    this.subs.innerHTML = html;
    (this.bubble.firstElementChild as HTMLElement).innerHTML = html;
  }

  /** speaks one line; resolves after it has been shown in full and held for a moment (or at once when cancelled) */
  say(line: Line, hold = 1600): Promise<void> {
    const my = ++this.token, lang = getLang(), text = lang === "ar" ? line.ar : line.en;
    const words = text.split(/\s+/).filter(Boolean);
    this.subs.classList.add("on");
    this.bubble.dataset.on = "1";
    this.render(words, 0);
    const synth = this.voice && "speechSynthesis" in window ? window.speechSynthesis : null;
    if (synth) synth.cancel();
    return new Promise((resolve) => {
      let shown = 0, boundary = false;
      const finish = () => {
        if (my !== this.token) return resolve();
        this.render(words, words.length);
        setTimeout(() => resolve(), hold);
      };
      const step = () => {
        if (my !== this.token) return resolve();
        if (boundary) return;
        shown++; this.render(words, shown);
        if (shown >= words.length) finish(); else setTimeout(step, msPerWord(words[shown - 1], lang));
      };
      if (synth) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === "ar" ? "ar-SA" : "en-GB"; u.rate = lang === "ar" ? 0.95 : 1;
        const v = synth.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang));
        if (v) u.voice = v;
        let ci = 0;
        u.onboundary = (e) => {
          if (my !== this.token || e.name === "sentence") return;
          boundary = true;
          // the word index of the boundary's character position
          ci = e.charIndex; const n = text.slice(0, ci).split(/\s+/).filter(Boolean).length + 1;
          shown = Math.min(words.length, n); this.render(words, shown);
        };
        u.onend = () => finish();
        u.onerror = () => { boundary = false; step(); };
        synth.speak(u);
        setTimeout(() => { if (!boundary && shown === 0) step(); }, 700); // no boundary events from this voice: the timer leads
      } else setTimeout(step, 250);
    });
  }

  /** hides the subtitles (after a line, or when cancelled) */
  clear() {
    this.token++;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    this.subs.classList.remove("on");
    delete this.bubble.dataset.on;
  }
  get speaking() { return this.subs.classList.contains("on"); }
}

function msPerWord(w: string, lang: string) { return (lang === "ar" ? 330 : 290) + Math.min(260, w.length * 18); }
function esc(s: string) { return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!); }
