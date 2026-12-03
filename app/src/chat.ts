// The AI assistant (text first). It searches ONLY the snapshot of the national platforms (public-source companies with their own
// page, and today's open tenders / RFQs) with Arabic/English keyword and synonym matching. It never invents: no match → it says so
// and offers the national platforms. It never opens links that users paste.
import { COUNTRIES, byCode, type Code } from "./countries";
import { isLive, isOpen, loadJSON, type Snapshot, type SearchIndex, type LiveCountry } from "./data";
import { t, tx, getLang, fmtNum, fmtDate } from "./i18n";
import { esc, oppCard, platformName } from "./panel";

export function norm(s: string): string {
  return String(s || "").toLowerCase()
    .replace(/[ً-ْٰـ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();
}
const N = (a: string[]) => a.map(norm);

const COUNTRY_WORDS: Record<Code, string[]> = {
  SA: N(["سعودي", "السعودية", "المملكة العربية", "ksa", "saudi", "riyadh", "الرياض", "جدة", "jeddah", "الدمام", "dammam"]),
  AE: N(["امارات", "إماراتي", "دبي", "أبوظبي", "ابو ظبي", "الشارقة", "uae", "emirates", "dubai", "abu dhabi", "sharjah"]),
  QA: N(["قطر", "qatar", "doha", "الدوحة"]),
  KW: N(["كويت", "kuwait"]),
  BH: N(["بحرين", "bahrain", "manama", "المنامة"]),
  OM: N(["عمان", "عُمان", "سلطنة", "oman", "muscat", "مسقط"]),
};
type Intent = "tenders" | "rfq" | "factories" | "projects";
const INTENT_WORDS: Record<Intent, string[]> = {
  rfq: N(["عرض سعر", "عروض سعر", "عروض اسعار", "عروض الأسعار", "طلبات الأسعار", "طلب تسعير", "rfq", "rfqs", "quotation", "request for quote"]),
  tenders: N(["مناقص", "منافس", "عطاء", "tender", "bid"]),
  projects: N(["مشروع", "مشاريع", "project"]),
  factories: N(["مصنع", "مصانع", "شركه", "شركات", "مورد", "منشأ", "منتج", "صنع في", "manufactur", "factor", "compan", "supplier", "producer", "maker", "made in", "industr"]),
};
const TOPICS: string[][] = [
  ["كابل", "كيبل", "أسلاك", "cable", "wire"],
  ["كهرب", "electr", "power", "طاقه"],
  ["بناء", "انشاء", "إنشاءات", "مقاول", "تشييد", "طرق", "construct", "building", "civil", "contracting", "road"],
  ["غذا", "اغذي", "طعام", "مشروب", "ألبان", "تمور", "food", "beverage", "dairy", "dates"],
  ["دواء", "ادوي", "أدوية", "صيدل", "طبي", "مستشفى", "pharma", "medic", "drug", "health"],
  ["بلاستيك", "تغليف", "plastic", "packag", "pvc", "hdpe"],
  ["حديد", "صلب", "فولاذ", "معادن", "معدني", "steel", "iron", "metal"],
  ["المنيوم", "ألومنيوم", "alumin"],
  ["اسمنت", "أسمنت", "خرسان", "طابوق", "cement", "concrete", "block"],
  ["كيماو", "كيميا", "بتروكيم", "chemic", "petrochem", "polymer"],
  ["مياه", "تحليه", "صرف", "water", "desal"],
  ["نفط", "بترول", "غاز", "oil", "gas", "petrol"],
  ["أثاث", "اثاث", "furnit"],
  ["تقني", "معلومات", "حاسب", "برمج", "شبكات", "software", "comput", "network", "it equipment", "data centre"],
  ["سيار", "مركبات", "قطع غيار", "automo", "vehicle", "spare part"],
  ["زجاج", "glass"],
  ["نسيج", "ملابس", "أقمشة", "textil", "garment", "cloth"],
  ["ورق", "طباع", "paper", "print"],
  ["معدات", "آلات", "ماكين", "equipment", "machin"],
  ["تكييف", "تبريد", "hvac", "air condition", "cooling", "refrig"],
  ["صيان", "نظاف", "maintenan", "clean"],
  ["أمن", "حراس", "security"],
  ["دهان", "طلاء", "paint", "coating"],
].map(N);
const STOP = new Set(N(["في", "من", "عن", "على", "الى", "إلى", "و", "ما", "ماذا", "هل", "اريد", "أريد", "ابحث", "أبحث", "اعرض", "اعطني", "لي", "كل", "او", "أو", "مع", "هي", "هو", "اللي", "ايش", "وش", "عايز", "عاوز", "the", "in", "of", "for", "and", "a", "an", "show", "me", "find", "list", "any", "all", "what", "are", "is", "there", "please", "i", "want", "need", "looking", "search", "give", "with", "to", "on", "at", "open", "مفتوح", "مفتوحه", "current", "latest", "today", "اليوم", "دوله", "دول", "country", "countries", "gcc", "الخليج", "خليج"]));
const COUNT_RX = /(^| )(كم|عدد|how many|number of|count)( |$)/;
const URL_RX = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|org|net|ae|sa|qa|om|kw|bh|io|gov|info|link|ly|me)\b)/i;
const ID_RX = /((من|مين|منو|مين اللي)\s*(صنع|صمم|طور|برمج|عمل|سوي|انشا|بنا|بني|اسس)|المطور|مطورك|صانعك|who\s+(made|built|created|developed|designed|programmed|is behind)|your\s+(developer|creator|maker)|developer of|elhouseni|الحسيني)/;
const HELLO_RX = /^(مرحبا|اهلا|السلام عليكم|السلام|هلا|hello|hi|hey|good (morning|evening))( .*)?$/;

interface Hit { type: "company" | "opp"; code: Code; score: number; rec: string[] }

export class Assistant {
  private index: SearchIndex | null = null;
  private loading: Promise<SearchIndex> | null = null;
  constructor(private log: HTMLElement, private snap: Snapshot) {}

  greet() { this.bot(`<p>${esc(t("chatGreeting"))}</p><p class="note">${esc(t("chatIntro"))}</p>`); }
  private bot(html: string) { const d = document.createElement("div"); d.className = "msg bot"; d.innerHTML = html; this.log.appendChild(d); this.log.scrollTop = this.log.scrollHeight; return d; }
  private me(text: string) { const d = document.createElement("div"); d.className = "msg me"; d.textContent = text; this.log.appendChild(d); this.log.scrollTop = this.log.scrollHeight; }
  private loadIndex() {
    if (this.index) return Promise.resolve(this.index);
    if (!this.loading) this.loading = loadJSON<SearchIndex>(new URL("data/search-index.json", document.baseURI).href).then((x) => (this.index = x)).catch((e) => { this.loading = null; throw e; });
    return this.loading;
  }

  async ask(raw: string) {
    raw = raw.trim(); if (!raw) return;
    this.me(raw);
    if (URL_RX.test(raw)) { this.bot(`<p>🔒 ${esc(t("chatNoLinks"))}</p>`); return; }
    const q = norm(raw);
    if (ID_RX.test(q)) { this.bot(`<p>${esc(t("chatIdentity"))}</p>`); return; }
    const countries = (Object.keys(COUNTRY_WORDS) as Code[]).filter((c) => COUNTRY_WORDS[c].some((w) => has(q, w)));
    const intents = (Object.keys(INTENT_WORDS) as Intent[]).filter((k) => INTENT_WORDS[k].some((w) => has(q, w)));
    const groups = TOPICS.filter((g) => g.some((w) => has(q, w)));
    const consumed = [...countries.flatMap((c) => COUNTRY_WORDS[c]), ...Object.values(INTENT_WORDS).flat(), ...groups.flat()];
    const free = q.split(" ").map(stripAl).filter((w) => w.length >= 3 && !STOP.has(w) && !consumed.some((c) => w.includes(c) || c.includes(w)) && !/^(كم|عدد|how|many|number)$/.test(w));
    if (HELLO_RX.test(q) && !countries.length && !intents.length && !groups.length && free.length <= 1) { this.greet(); return; }

    const wait = this.bot(`<p class="note">${esc(t("chatThinking"))}</p>`);
    const reply = (html: string) => { wait.innerHTML = html; this.log.scrollTop = this.log.scrollHeight; };

    if (countries.includes("BH") && countries.length === 1) { reply(`<p>${esc(t("chatBahrain"))}</p>`); return; }
    const live = countries.filter((c) => isLive(this.snap.countries[c]));
    // counts / overview questions: «كم مصنع في عمان؟», «projects in Kuwait», a country alone
    if (live.length && ((COUNT_RX.test(q) && !groups.length) || intents.includes("projects") || (!intents.length && !groups.length && !free.length))) {
      reply(live.map((c) => this.countsHtml(c)).join("") + this.linksHtml(live, intents)); return;
    }

    let idx: SearchIndex;
    try { idx = await this.loadIndex(); } catch { reply(`<p>${esc(t("chatLoadFail"))}</p>`); return; }
    const scope = (live.length ? live : (COUNTRIES.map((c) => c.code).filter((c) => isLive(this.snap.countries[c])) as Code[]));
    const wantCo = !intents.length || intents.includes("factories");
    const wantOpp = !intents.length || intents.includes("tenders") || intents.includes("rfq");
    const kinds = intents.includes("tenders") && !intents.includes("rfq") ? ["tender"] : intents.includes("rfq") && !intents.includes("tenders") ? ["rfq"] : ["tender", "rfq"];
    if (!groups.length && !free.length && !live.length) { reply(`<p>${esc(t("chatNone"))}</p>` + this.linksHtml(scope, intents)); return; }
    const hits: Hit[] = [];
    for (const c of scope) {
      const ci = idx.countries[c]; if (!ci) continue;
      if (wantCo) for (const r of ci.companies) { const s = score(norm(r.slice(0, 8).join(" ")), norm(r[2] + " " + r[3]), groups, free); if (s >= 0) hits.push({ type: "company", code: c, score: s, rec: r.map(String) }); }
      if (wantOpp) for (const r of ci.opportunities) {
        if (!kinds.includes(r[0]) || !isOpen(c, r[8])) continue;
        const s = score(norm(r.slice(1, 7).join(" ")), norm(r[3] + " " + r[4]), groups, free); if (s >= 0) hits.push({ type: "opp", code: c, score: s, rec: r.map(String) });
      }
    }
    if (!hits.length) { reply(`<p>${esc(t("chatNone"))}</p>` + this.linksHtml(scope, intents)); return; }
    hits.sort((a, b) => b.score - a.score || (a.type === "opp" && b.type === "opp" ? (a.rec[8] < b.rec[8] ? -1 : 1) : 0));
    const top = hits.slice(0, 5), only = live.length === 1 ? live[0] : null;
    const cname = only ? byCode(only).short[getLang() === "ar" ? 0 : 1] : "";
    reply(`<p>${esc(t("chatFound", { n: fmtNum(hits.length), c: only ? t("chatFoundIn", { c: cname }) : "" }))}</p><div class="cards">${top.map((h) => this.card(h, idx)).join("")}</div>` +
      this.linksHtml([...new Set(top.map((h) => h.code))], intents, true));
  }

  private card(h: Hit, idx: SearchIndex) {
    const d = this.snap.countries[h.code] as LiveCountry, site = idx.countries[h.code]!.site, ar = getLang() === "ar";
    const country = byCode(h.code).short[ar ? 0 : 1], r = h.rec;
    if (h.type === "opp") {
      return oppCard(h.code, { kind: r[0], title_ar: r[1], title_en: r[2], sector_ar: r[3], sector_en: r[4], city_ar: r[5] ? r[5] + " · " + byCode(h.code).short[0] : byCode(h.code).short[0], city_en: (r[6] || "") + (r[6] ? " · " : "") + byCode(h.code).short[1], closing: r[8], url: site + r[9] }, platformName(d));
    }
    const prods = ar ? r[6] : r[7] || r[6];
    return `<a class="card" href="${esc(site + r[8])}" target="_blank" rel="noopener noreferrer"><h4>${esc(tx(r[0], r[1]))}</h4>
      <div class="meta"><span>🌍 ${esc(country)}</span><span>🏷️ ${esc(tx(r[2], r[3]))}</span><span>📍 ${esc(tx(r[4], r[5]))}</span></div>
      ${prods ? `<p class="desc">${esc(prods)}</p>` : ""}<span class="lbl">${esc(t("publicSource"))}</span>
      <div class="meta" style="margin-top:6px"><span>${esc(t("source", { p: platformName(d), d: fmtDate(d.source.data_updated) }))}</span></div><span class="go">${esc(t("openOn", { p: platformName(d) }))}</span></a>`;
  }

  private countsHtml(c: Code) {
    const d = this.snap.countries[c] as LiveCountry, k = d.counts;
    return `<p><b>${esc(byCode(c).official[getLang() === "ar" ? 0 : 1])}</b><br>${esc(t("chatCounts", { p: platformName(d), d: fmtDate(d.today), f: fmtNum(k.factories), t: fmtNum(k.open_tenders), r: fmtNum(k.open_rfqs), j: fmtNum(k.projects) }))}</p>`;
  }
  private linksHtml(codes: Code[], intents: Intent[], more = false) {
    const out: string[] = [];
    for (const c of codes) {
      const d = this.snap.countries[c]; if (!isLive(d)) continue;
      const href = intents.includes("rfq") ? d.links.rfqs : intents.includes("tenders") ? d.links.tenders : intents.includes("projects") ? d.links.projects : intents.includes("factories") ? d.links.factories : d.links.home;
      out.push(`<a class="btn" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(more ? t("chatMore", { p: platformName(d) }) + " ↗" : t("visitPlatform", { p: platformName(d) }))}</a>`);
    }
    return out.length ? `<div class="links">${out.join("")}</div>` : "";
  }
}

function has(q: string, w: string) { return w.length <= 3 && /^[a-z]+$/.test(w) ? new RegExp("(^| )" + w + "( |s |s$|$)").test(q) : q.includes(w); }
function stripAl(w: string) { return w.replace(/^(وال|بال|فال|كال|لل|ال)(?=..)/, ""); }
/* -1 = not a match; otherwise the relevance. Every topic group the question names must match (any of its words); free words add to
   the score, and are required when the question names no topic */
function score(text: string, sector: string, groups: string[][], free: string[]): number {
  let s = 0;
  for (const g of groups) {
    const inSec = g.some((w) => sector.includes(w)), inAll = inSec || g.some((w) => text.includes(w));
    if (!inAll) return -1;
    s += inSec ? 3 : 2;
  }
  let f = 0; for (const w of free) if (text.includes(w)) f++;
  if (!groups.length && free.length && !f) return -1;
  return s + f;
}
