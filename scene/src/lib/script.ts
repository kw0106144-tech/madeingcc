// What Zayed says in the room, with the captions in both languages. The Arabic is word for word what he speaks in his clips
// (his own Anam voice); the times are the clips' own speech segments (ffmpeg silencedetect on the renders, minus the trimmed
// silence of scripts/zayed-fullbody.py TRIM). The English lines are translations for the English captions: he speaks Arabic.
// `focus` names the part of the room his words are about (the scene lights it while he says them).
import type { L2 } from "./countries";

export type Focus = "table" | "countries" | "platform" | "factories" | "products" | "sectors" | "tenders" | "register" | "links";
export interface Cue { t0: number; t1: number; text: L2; focus?: Focus }
export interface Clip { id: "home" | "saudi"; src: string; duration: number; cues: Cue[] }

// his welcome: the «OPENING GREETING» of docs/zayed/system-prompt.md (Anam avatar video avv_eb1d5f7d-…, 1.2 s trimmed)
export const HOME: Clip = {
  id: "home", src: "media/zayed/zayed-full-home.mp4", duration: 31.0,
  cues: [
    { t0: 0.3, t1: 3.6, text: ["مرحبا الساع، وحياكم الله في منصة صنع في الخليج.", "Hello and welcome to Made in GCC."] },
    { t0: 3.8, t1: 8.1, text: ["أنا زايد، سفيركم ومرشدكم الرقمي في منظومة صنع في الخليج.", "I am Zayed, your ambassador and digital guide to the Made in GCC ecosystem."] },
    { t0: 8.5, t1: 14.4, text: ["يسعدني أن أصحبكم في جولة نتعرف فيها على منصاتنا الوطنية في دول مجلس التعاون الخليجي،", "I am glad to take you on a tour of our national platforms in the GCC countries,"], focus: "countries" },
    { t0: 14.75, t1: 22.1, text: ["ونستكشف معاً كيف يمكن للمصانع والشركات والموردين والمستثمرين الاستفادة من خدماتها وفرصها.", "and to explore together how factories, companies, suppliers and investors can benefit from their services and opportunities."], focus: "table" },
    { t0: 22.5, t1: 30.8, text: ["خلونا نبدأ رحلتنا ونتعرف على منظومة تجمع الأسواق الخليجية وتفتح آفاقاً جديدة للأعمال والتجارة والاستثمار.", "Let's begin our journey and discover an ecosystem that brings the Gulf markets together and opens new horizons for business, trade and investment."], focus: "table" },
  ],
};

// his presentation of Saudi Arabia (Anam avatar video avv_e58790d4-…, ZAYED persona, 0.9 s trimmed). The figures are those of
// app/public/data/snapshot.json of 2026-12-03 («حسب ما تعرضه المنصة اليوم»); the screen shows the snapshot it was built with.
export const SAUDI: Clip = {
  id: "saudi", src: "media/zayed/zayed-full-saudi.mp4", duration: 45.9,
  cues: [
    { t0: 0.18, t1: 5.9, text: ["هذي المملكة العربية السعودية، ومنصّتها الوطنية «منصة صنع في السعودية»،", "This is the Kingdom of Saudi Arabia, and its national platform, Made in Saudi Gate,"], focus: "platform" },
    { t0: 6.17, t1: 8.6, text: ["على موقع madeinsaudigate.com.", "at madeinsaudigate.com."], focus: "links" },
    { t0: 9.27, t1: 12.9, text: ["المنصة تعرض دليل المصانع والشركات والمنتجات.", "The platform shows a directory of factories, companies and products."], focus: "factories" },
    { t0: 13.44, t1: 17.8, text: ["وحسب ما تعرضه المنصة اليوم: 713 مصنعاً،", "According to what the platform shows today: 713 factories,"], focus: "factories" },
    { t0: 18.0, t1: 22.4, text: ["و1,147 منتجاً، في 13 منطقة إدارية.", "1,147 products, in 13 administrative regions."], focus: "products" },
    { t0: 22.91, t1: 26.7, text: ["وللأعضاء فيها المناقصات وطلبات الأسعار والمشاريع:", "For members, it has tenders, requests for quotation and projects:"], focus: "tenders" },
    { t0: 27.0, t1: 34.9, text: ["اليوم 81 مناقصة مفتوحة، و17 طلب سعر، و109 مشاريع، وتفاصيلها للأعضاء فقط.", "today 81 open tenders, 17 requests for quotation and 109 projects; their details are for members only."], focus: "tenders" },
    { t0: 35.4, t1: 41.2, text: ["وفي المنصة خمس باقات سنوية، ومن مساعديها فاطمة وفيصل يرافقونكم في التسجيل.", "The platform has five yearly packages, and its assistants Fatima and Faisal are with you through registration."], focus: "register" },
    { t0: 41.59, t1: 45.7, text: ["تفضلوا زوروا المنصة وسجّلوا شركتكم، وخلونا نكمل جولتنا.", "Visit the platform and register your company, and let's continue our tour."], focus: "links" },
  ],
};

export function cueAt(clip: Clip, t: number): Cue | null {
  for (const c of clip.cues) if (t >= c.t0 - 0.1 && t <= c.t1 + 0.35) return c;
  return null;
}
