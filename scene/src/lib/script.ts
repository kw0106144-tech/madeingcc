// What Zayed says in the room, with the captions in both languages. The Arabic is word for word what he speaks in his clips
// (his own Anam voice); the times are the clips' own speech segments (ffmpeg silencedetect on the finished clips: the welcome and
// Saudi Arabia measured by hand, the four other countries by scripts/cues.py). The English lines are faithful translations for the
// English captions: he speaks Arabic. `focus` names the part of the screen his words are about (the scene lights it).
// The spoken figures are those of app/public/data/snapshot.json on the day the clip was made («حسب ما تعرضه المنصة اليوم»); the
// screens show the snapshot the room was built with.
import type { Code, L2 } from "./countries";

export type Focus = "table" | "countries" | "platform" | "factories" | "products" | "sectors" | "tenders" | "register" | "links";
export type ClipId = "home" | Exclude<Code, "BH">;
export interface Cue { t0: number; t1: number; text: L2; focus?: Focus }
export interface Clip { id: ClipId; src: string; duration: number; cues: Cue[] }

// his welcome: the «OPENING GREETING» of docs/zayed/system-prompt.md (Anam avatar video avv_eb1d5f7d-…, 1.2 s trimmed)
export const HOME: Clip = {
  id: "home", src: "/media/zayed/zayed-full-home.mp4", duration: 31.0,
  cues: [
    { t0: 0.3, t1: 3.6, text: ["مرحبا الساع، وحياكم الله في منصة صنع في الخليج.", "Hello and welcome to Made in GCC."] },
    { t0: 3.8, t1: 8.1, text: ["أنا زايد، سفيركم ومرشدكم الرقمي في منظومة صنع في الخليج.", "I am Zayed, your ambassador and digital guide to the Made in GCC ecosystem."] },
    { t0: 8.5, t1: 14.4, text: ["يسعدني أن أصحبكم في جولة نتعرف فيها على منصاتنا الوطنية في دول مجلس التعاون الخليجي،", "I am glad to take you on a tour of our national platforms in the GCC countries,"], focus: "countries" },
    { t0: 14.75, t1: 22.1, text: ["ونستكشف معاً كيف يمكن للمصانع والشركات والموردين والمستثمرين الاستفادة من خدماتها وفرصها.", "and to explore together how factories, companies, suppliers and investors can benefit from their services and opportunities."], focus: "table" },
    { t0: 22.5, t1: 30.8, text: ["خلونا نبدأ رحلتنا ونتعرف على منظومة تجمع الأسواق الخليجية وتفتح آفاقاً جديدة للأعمال والتجارة والاستثمار.", "Let's begin our journey and discover an ecosystem that brings the Gulf markets together and opens new horizons for business, trade and investment."], focus: "table" },
  ],
};

// Saudi Arabia (Anam avatar video avv_b743d3b9-…, 2026-12-04; cues: scripts/cues.py)
export const SAUDI: Clip = {
  id: "SA", src: "/media/zayed/zayed-full-saudi.mp4", duration: 47.9,
  cues: [
    //@cues SA
    { t0: 0.00, t1: 5.46, text: ["هذي المملكة العربية السعودية، ومنصّتها الوطنية «منصة صنع في السعودية»،", "This is the Kingdom of Saudi Arabia, and its national platform, Made in Saudi Gate,"], focus: "platform" },
    { t0: 5.95, t1: 8.15, text: ["على موقع madeinsaudigate.com.", "at madeinsaudigate.com."], focus: "links" },
    { t0: 9.09, t1: 12.60, text: ["المنصة تعرض دليل المصانع والشركات والمنتجات.", "The platform shows a directory of factories, companies and products."], focus: "factories" },
    { t0: 13.27, t1: 17.69, text: ["وحسب ما تعرضه المنصة اليوم: 713 مصنعاً،", "According to what the platform shows today: 713 factories,"], focus: "factories" },
    { t0: 18.03, t1: 22.58, text: ["و1,147 منتجاً، في 13 منطقة إدارية.", "1,147 products, in 13 administrative regions."], focus: "products" },
    { t0: 23.43, t1: 26.97, text: ["وللأعضاء فيها المناقصات وطلبات الأسعار والمشاريع:", "For members, it has tenders, requests for quotation and projects:"], focus: "tenders" },
    { t0: 27.67, t1: 36.51, text: ["اليوم 107 مناقصات مفتوحة، و39 طلب سعر، و119 مشروعاً، وتفاصيلها للأعضاء فقط.", "today 107 open tenders, 39 requests for quotation and 119 projects; their details are for members only."], focus: "tenders" },
    { t0: 37.00, t1: 42.96, text: ["وفي المنصة خمس باقات سنوية، ومن مساعديها فاطمة وفيصل يرافقونكم في التسجيل.", "The platform has five yearly packages, and its assistants Fatima and Faisal are with you through registration."], focus: "register" },
    { t0: 43.59, t1: 47.60, text: ["تفضلوا زوروا المنصة وسجّلوا شركتكم، وخلونا نكمل جولتنا.", "Visit the platform and register your company, and let's continue our tour."], focus: "links" },
  ],
};

// the four other countries (Anam avatar videos of 2026-12-04, ZAYED persona: scene/ASSETS.md); cues: scripts/cues.py
export const UAE: Clip = {
  id: "AE", src: "/media/zayed/zayed-full-uae.mp4", duration: 36.2,
  cues: [
    //@cues AE
    { t0: 0.00, t1: 6.18, text: ["وهذي دولة الإمارات العربية المتحدة، ومنصّتها الوطنية «منصة صنع في الإمارات»،", "And this is the United Arab Emirates, and its national platform, Made in UAE Gate,"], focus: "platform" },
    { t0: 6.59, t1: 9.25, text: ["على موقع madeinuaegate.ae.", "at madeinuaegate.ae."], focus: "links" },
    { t0: 10.03, t1: 17.02, text: ["وحسب ما تعرضه المنصة اليوم: 677 مصنعاً، و561 منتجاً.", "According to what the platform shows today: 677 factories and 561 products."], focus: "factories" },
    { t0: 17.75, t1: 26.74, text: ["وللأعضاء 43 مناقصة مفتوحة، و35 طلب سعر، و60 مشروعاً، وتفاصيلها للأعضاء فقط.", "For members: 43 open tenders, 35 requests for quotation and 60 projects; their details are for members only."], focus: "tenders" },
    { t0: 27.46, t1: 32.47, text: ["ومن مساعديها شيخة للتسجيل، وسلطان مستشار الأعمال للشركاء.", "Its assistants include Sheikha for registration, and Sultan, the business advisor of the partners."], focus: "register" },
    { t0: 33.15, t1: 36.20, text: ["تفضلوا سجّلوا شركتكم، وخلونا نكمل جولتنا.", "Please register your company, and let's continue our tour."], focus: "links" },
  ],
};
export const QATAR: Clip = {
  id: "QA", src: "/media/zayed/zayed-full-qatar.mp4", duration: 32.2,
  cues: [
    //@cues QA
    { t0: 0.00, t1: 4.24, text: ["وهذي دولة قطر، ومنصّتها الوطنية «منصة صنع في قطر»،", "And this is the State of Qatar, and its national platform, Made in Qatar Gate,"], focus: "platform" },
    { t0: 4.59, t1: 7.37, text: ["وموقعها اليوم madeinqatargate.pages.dev.", "today at madeinqatargate.pages.dev."], focus: "links" },
    { t0: 7.37, t1: 15.33, text: ["وحسب ما تعرضه المنصة اليوم: 551 مصنعاً، و300 منتج.", "According to what the platform shows today: 551 factories and 300 products."], focus: "factories" },
    { t0: 15.92, t1: 22.20, text: ["وللأعضاء 17 مناقصة مفتوحة، و14 مشروعاً، وتفاصيلها للأعضاء فقط.", "For members: 17 open tenders and 14 projects; their details are for members only."], focus: "tenders" },
    { t0: 22.83, t1: 27.43, text: ["وفي المنصة خمس باقات سنوية، ومن مساعديها مريم وجاسم.", "The platform has five yearly packages, and its assistants include Maryam and Jassim."], focus: "register" },
    { t0: 27.92, t1: 31.78, text: ["تفضلوا زوروا المنصة وسجّلوا شركتكم، وخلونا نكمل جولتنا.", "Visit the platform and register your company, and let's continue our tour."], focus: "links" },
  ],
};
export const KUWAIT: Clip = {
  id: "KW", src: "/media/zayed/zayed-full-kuwait.mp4", duration: 35.6,
  cues: [
    //@cues KW
    { t0: 0.00, t1: 4.55, text: ["وهذي دولة الكويت، ومنصّتها الوطنية «منصة صنع في الكويت»،", "And this is the State of Kuwait, and its national platform, Made in Kuwait Gate,"], focus: "platform" },
    { t0: 5.10, t1: 7.60, text: ["على موقع www.madeinkuwaitgate.com.", "at www.madeinkuwaitgate.com."], focus: "links" },
    { t0: 7.60, t1: 12.15, text: ["وحسب ما تعرضه المنصة اليوم: 696 مصنعاً في الدليل.", "According to what the platform shows today: 696 factories in the directory."], focus: "factories" },
    { t0: 12.54, t1: 25.31, text: ["وللأعضاء 178 مناقصة مفتوحة، و203 طلبات سعر، و20 مشروعاً، وتفاصيلها للأعضاء فقط.", "For members: 178 open tenders, 203 requests for quotation and 20 projects; their details are for members only."], focus: "tenders" },
    { t0: 25.99, t1: 30.57, text: ["وفي المنصة خمس باقات سنوية، ومن مساعديها دانة ومبارك.", "The platform has five yearly packages, and its assistants include Dana and Mubarak."], focus: "register" },
    { t0: 31.29, t1: 35.36, text: ["تفضلوا زوروا المنصة وسجّلوا شركتكم، وخلونا نكمل جولتنا.", "Visit the platform and register your company, and let's continue our tour."], focus: "links" },
  ],
};
export const OMAN: Clip = {
  id: "OM", src: "/media/zayed/zayed-full-oman.mp4", duration: 32.2,
  cues: [
    //@cues OM
    { t0: 0.00, t1: 4.31, text: ["وهذي سلطنة عُمان، ومنصّتها الوطنية «منصة صنع في عُمان»،", "And this is the Sultanate of Oman, and its national platform, Made in Oman Gate,"], focus: "platform" },
    { t0: 4.31, t1: 7.12, text: ["على موقع www.madeinomangate.com.", "at www.madeinomangate.com."], focus: "links" },
    { t0: 7.12, t1: 11.78, text: ["وحسب ما تعرضه المنصة اليوم: 711 مصنعاً في الدليل.", "According to what the platform shows today: 711 factories in the directory."], focus: "factories" },
    { t0: 12.14, t1: 22.29, text: ["وللأعضاء 185 مناقصة مفتوحة، و34 مشروعاً، وتفاصيلها للأعضاء فقط.", "For members: 185 open tenders and 34 projects; their details are for members only."], focus: "tenders" },
    { t0: 22.93, t1: 27.39, text: ["وفي المنصة خمس باقات سنوية، ومن مساعديها ريم وسالم.", "The platform has five yearly packages, and its assistants include Reem and Salem."], focus: "register" },
    { t0: 28.04, t1: 32.25, text: ["تفضلوا زوروا المنصة وسجّلوا شركتكم، وخلونا نكمل جولتنا.", "Visit the platform and register your company, and let's continue our tour."], focus: "links" },
  ],
};

export const CLIPS: Record<ClipId, Clip> = { home: HOME, SA: SAUDI, AE: UAE, QA: QATAR, KW: KUWAIT, OM: OMAN };
export const clipOf = (c: Code): Clip | null => (c === "BH" ? null : CLIPS[c]);

export function cueAt(clip: Clip, t: number): Cue | null {
  for (const c of clip.cues) if (t >= c.t0 - 0.1 && t <= c.t1 + 0.35) return c;
  return null;
}
