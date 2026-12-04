// /register/ and /en/register/: registration on Made in GCC's own packages, built like Made in UAE Gate's /register (its
// register.part.py): the plans grid, the "company data only" row, and a six-step form (company data → activity and sectors →
// documents, declared only → registration officer, signature, stamp and consent → summary and payment → done), sent to
// POST /api/register (app/functions/api/register.js), which issues the request number and the invoice (fee from the server's own plan
// table, VAT 5 %, AED). No files and no card data leave the page; the team e-mails the invoice and the payment details.
// The packages: the five of the membership page (seo/countries.mjs PACKAGES, seo/content.mjs membership: 4,000 · 10,000 · 25,000 ·
// 50,000 · 100,000 AED a year, VAT not included); their markets and audience lines are those Made in UAE Gate states for the same
// packages (its config/plans.json), without anything that is the UAE platform's own. Nothing else is promised.
// The page script is ES5 (check the built pages' inline scripts with acorn --ecma5); its strings are written per language at build time.
import { PACKAGES, IDENTITY } from "./countries.mjs";
import { pathOf } from "./meta.mjs";
import { esc, L, num } from "./layout.mjs";

const AR = (lang) => lang === "ar";
export const VAT_RATE = 0.05;
/* key, yearly fee (AED), product limit (-1 = unlimited), audience, markets, exporters directory — in PACKAGES order */
export const GCC_PLANS = [
  { key: "profile", fee: 4000, limit: 0, for: ["ملف الشركة في الدليل، بدون منتجات", "The company's profile in the directory, without products"], markets: [], exporters: false },
  { key: "basic", fee: 10000, limit: 20, for: ["للمصانع والشركات الصغيرة والمتوسطة", "For small and medium factories and companies"], markets: [["الأسواق الخليجية", "GCC markets"], ["الدول العربية", "Arab countries"]], exporters: false },
  { key: "premium", fee: 25000, limit: 80, for: ["للمصانع ذات الحضور الأقوى في الأسواق الخليجية والعربية", "For factories with a stronger presence in the GCC and Arab markets"], markets: [["الخليج والدول العربية", "GCC and Arab countries"], ["أفريقيا وآسيا وأوروبا", "Africa, Asia and Europe"]], exporters: false },
  { key: "partner", fee: 50000, limit: 200, for: ["للشركات الكبرى المستعدة للتوسع إقليمياً", "For large companies ready to expand regionally"], markets: [["الخليج والدول العربية", "GCC and Arab countries"], ["آسيا وأوروبا ودول العالم", "Asia, Europe and the world"]], exporters: true },
  { key: "strategic", fee: 100000, limit: -1, for: ["للشركات القابضة والمصدّرين الكبار", "For holding companies and major exporters"], markets: [["الخليج والدول العربية", "GCC and Arab countries"], ["كل الأسواق: آسيا وأوروبا وأفريقيا", "Every market: Asia, Europe and Africa"]], exporters: true },
].map((p, i) => ({ ...p, ar: PACKAGES[i].ar, en: PACKAGES[i].en, prod: PACKAGES[i].prod }));
/* the six GCC countries of the form (never another) */
export const FORM_COUNTRIES = [["AE", "الإمارات", "United Arab Emirates"], ["SA", "السعودية", "Saudi Arabia"], ["KW", "الكويت", "Kuwait"], ["BH", "البحرين", "Bahrain"], ["QA", "قطر", "Qatar"], ["OM", "عُمان", "Oman"]];
const SECTORS = [["steel", "الحديد والمعادن", "Steel and metals"], ["building", "مواد البناء", "Building materials"], ["plastic", "البلاستيك والتغليف", "Plastics and packaging"], ["food", "الأغذية", "Food"], ["paper", "الورق", "Paper"], ["chem", "الكيماويات", "Chemicals"], ["oil", "النفط والغاز", "Oil and gas"], ["wood", "الأخشاب", "Wood"], ["other", "أخرى", "Other"]];
const DOCS = [["cr", "صورة السجل التجاري أو الرخصة التجارية", "A copy of the commercial registration or trade licence", 1], ["lic", "الرخصة الصناعية (إن وجدت)", "The industrial licence (if any)", 0], ["tax", "شهادة التسجيل الضريبي (إن وجدت)", "The tax registration certificate (if any)", 0], ["quality", "شهادات الجودة (إن وجدت)", "Quality certificates (if any)", 0], ["logo", "شعار الشركة", "The company logo", 1], ["profile", "الملف التعريفي للشركة (اختياري)", "The company profile (optional)", 0]];
const fee = (n) => num(n);
const unit = (lang) => (AR(lang) ? "درهم سنوياً · غير شامل ضريبة القيمة المضافة" : "AED a year · VAT not included");

export const REGISTER_CSS = `
.plans{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:18px 0 0;align-items:stretch}
.plan{position:relative;display:flex;flex-direction:column;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px 16px;transition:transform .25s ease,box-shadow .25s ease}
.plan:hover{transform:translateY(-4px);box-shadow:0 22px 40px -24px rgba(0,0,0,.7)}
.plan.pop{border:2px solid var(--gold)}
.plan.top{background:linear-gradient(180deg,rgba(217,163,94,.2),rgba(217,163,94,.05));border:2px solid var(--gold)}
.plan .no{font-size:13px;font-weight:800;color:var(--gold)}
.plan h3{margin:0;font-size:19px;color:#fff6ec}
.plan .for{font-size:14px;color:var(--ink3);line-height:1.55}
.pr{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.pr b{font-size:30px;line-height:1.1;color:var(--gold);font-weight:800}.pr span{font-size:13px;color:var(--ink3)}
.scope{display:flex;flex-wrap:wrap;gap:5px}.scope span{background:rgba(217,163,94,.12);border-radius:8px;padding:2px 8px;font-size:13px;font-weight:700;color:var(--cream2)}
.plan ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:14.5px;flex:1;color:var(--ink2)}
.plan li{display:flex;gap:8px;align-items:flex-start;line-height:1.55}.plan li::before{content:"✓";color:var(--gold);font-weight:800}.plan li.inh{font-weight:700;color:var(--cream)}.plan li.inh::before{content:"+"}
button.btn{font:inherit;font-weight:700;cursor:pointer;justify-content:center}.plan .btn{width:100%}
.btn:disabled{opacity:.55;cursor:progress}
.profileonly{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;background:var(--card);border:1px dashed var(--line);border-radius:18px;padding:18px 20px;margin-top:14px}
.profileonly .no{font-size:13px;font-weight:800;color:var(--gold)}.profileonly h3{margin:2px 0 4px}.profileonly p{margin:0;font-size:15px}.profileonly .pr b{font-size:26px}
.wiz{display:grid;grid-template-columns:240px minmax(0,1fr);gap:20px;align-items:start;margin-top:14px;scroll-margin-top:80px}
.steps{list-style:none;margin:0;padding:12px;display:flex;flex-direction:column;gap:4px;background:var(--card);border:1px solid var(--line);border-radius:16px;position:sticky;top:84px}
.steps li{display:flex;gap:10px;align-items:center;padding:8px;border-radius:10px;color:var(--ink3);font-weight:700;font-size:14.5px}
.steps .n{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:rgba(247,237,229,.08);font-size:13px;flex:none;transition:all .3s ease}
.steps li.on{color:var(--cream);background:rgba(217,163,94,.14)}.steps li.on .n{background:var(--gold);color:#1a1008}.steps li.done .n{background:var(--amber);color:#1a1008}
.regf{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:14px;min-width:0}
.pbar{height:6px;border-radius:99px;background:rgba(247,237,229,.08);overflow:hidden}.pbar b{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--amber),var(--gold));transition:width .5s cubic-bezier(.2,.8,.2,1)}
.regf h2{margin:0;font-size:22px}
.stp{display:none;flex-direction:column;gap:12px}.stp.on{display:flex;animation:regIn .4s cubic-bezier(.2,.8,.2,1)}
@keyframes regIn{from{opacity:.2;transform:translateY(12px)}to{opacity:1;transform:none}}
.chosen{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 14px;background:rgba(217,163,94,.1);border:1px solid var(--line);border-radius:12px;padding:10px 14px;font-size:15px}
.fgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.f{display:flex;flex-direction:column;gap:5px;font-size:14.5px;font-weight:700;color:var(--cream)}.f.full{grid-column:1/-1}.f small{font-weight:400;color:var(--ink3)}
.f input,.f select,.f textarea{font:inherit;font-weight:400;font-size:16px;color:var(--cream);background:rgba(11,7,5,.55);border:1px solid var(--line);border-radius:10px;padding:10px 12px;width:100%;min-width:0}
.f textarea{min-height:120px;resize:vertical}.f select option{color:#1a1008;background:#f7ede5}
.f input:focus,.f select:focus,.f textarea:focus{outline:2px solid var(--gold);outline-offset:1px;border-color:var(--gold)}
.f input[aria-invalid=true],.f select[aria-invalid=true],.f textarea[aria-invalid=true]{border-color:#e07a5f}
.checks{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:8px}
.ck{display:flex;align-items:flex-start;gap:9px;border:1px solid var(--line);border-radius:10px;padding:9px 11px;cursor:pointer;font-size:15px;color:var(--ink2);font-weight:400;line-height:1.5}
.ck input{margin-top:4px;accent-color:#d9a35e;width:17px;height:17px;flex:none}.ck b{color:var(--gold);font-weight:700}
.sig{display:block;width:100%;height:150px;border:1px dashed var(--gold);border-radius:12px;background:#fbf5ee;touch-action:none;cursor:crosshair}
.sighead{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:14.5px;font-weight:700;color:var(--cream)}
.btn-sm{padding:5px 12px;font-size:13.5px;margin:0}
.navb{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.err{color:#f2a48f;font-size:15px;font-weight:700;min-height:1px}.err a{color:#fff6ec}
.sumbox{background:rgba(11,7,5,.5);border:1px solid var(--line);border-radius:14px;padding:14px;display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0;font-size:15.5px}
.sumbox dt{color:var(--ink3)}.sumbox dd{margin:0;font-weight:700;text-align:end;color:var(--cream);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.sumbox .tot{font-size:19px;color:var(--gold)}.sumbox bdi,.wiz a.ltr,#form + .note a.ltr{white-space:nowrap}
.paybox{background:rgba(217,163,94,.08);border:1px solid var(--line);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:6px}.paybox p{margin:0;font-size:15px}
.paying{display:flex;flex-direction:column;align-items:center;gap:12px;padding:24px}
.spin{width:48px;height:48px;border-radius:50%;border:5px solid rgba(247,237,229,.12);border-top-color:var(--gold);animation:regSp 1s linear infinite}
@keyframes regSp{to{transform:rotate(360deg)}}
.donebox{text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 6px}
.donebox .ic{width:78px;height:78px;border-radius:50%;background:linear-gradient(180deg,#ecc58c,var(--gold) 55%,var(--amber));color:#1a1008;display:grid;place-items:center;font-size:38px;font-weight:800;animation:regPop .6s cubic-bezier(.3,1.6,.6,1)}
@keyframes regPop{from{transform:scale(0)}to{transform:scale(1)}}
.donebox h2{font-size:22px}
@media (prefers-reduced-motion:reduce){.plan,.stp.on,.donebox .ic,.pbar b{animation:none;transition:none}}
@media (max-width:1000px){.plans{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:900px){.wiz{grid-template-columns:minmax(0,1fr)}.steps{position:static;flex-direction:row;overflow-x:auto;padding:8px}.steps li{white-space:nowrap;font-size:13.5px;padding:6px 8px}}
@media (max-width:600px){.plans{grid-template-columns:minmax(0,1fr)}.fgrid{grid-template-columns:minmax(0,1fr)}.regf{padding:14px}.navb .btn{flex:1;justify-content:center}}
`;

function planCard(p, i, lang) {
  const a = AR(lang), prev = i > 1 ? GCC_PLANS[i - 1] : null;
  const items = [L(p.prod, lang)];
  if (p.exporters) items.push(a ? "الإدراج في دليل المصدّرين" : "A listing in the exporters directory");
  return `<div class="plan${p.key === "partner" ? " pop" : ""}${p.key === "strategic" ? " top" : ""}">
<span class="no">0${i}</span><h3>${esc(a ? p.ar : p.en)}</h3><span class="for">${esc(L(p.for, lang))}</span>
<div class="pr"><b>${fee(p.fee)}</b><span>${unit(lang)}</span></div>
<div class="scope">${p.markets.map((m) => `<span>${esc(L(m, lang))}</span>`).join("")}</div>
<ul>${prev ? `<li class="inh">${a ? `كل ما في ${esc(prev.ar)}، وأيضاً:` : `Everything in ${esc(prev.en)}, plus:`}</li>` : ""}${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
<button type="button" class="btn${p.key === "partner" || p.key === "strategic" ? " btn-gold" : ""}" data-plan="${p.key}">${a ? "سجّل الآن" : "Register now"}</button>
</div>`;
}

const field = (id, label, { req, type = "text", ltr, mode, ph, full, extra = "", hint, auto } = {}) =>
  `<label class="f${full ? " full" : ""}">${label}${req ? " *" : ""}${hint ? ` <small>${hint}</small>` : ""}<input id="${id}" type="${type}"${req ? " required" : ""}${ltr ? ' dir="ltr"' : ""}${mode ? ` inputmode="${mode}"` : ""}${ph ? ` placeholder="${esc(ph)}"` : ""}${auto ? ` autocomplete="${auto}"` : ""}${extra}></label>`;

export function registerBody(ctx) {
  const { reg, lang } = ctx, a = AR(lang), P = (k) => pathOf(reg.find((x) => x.key === k), lang);
  const t = (ar, en) => (a ? ar : en);
  const steps = [t("بيانات الشركة", "Company details"), t("النشاط والقطاعات", "Activity and sectors"), t("المستندات", "Documents"), t("مسؤول التسجيل والتوقيع", "Officer and signature"), t("الملخص والدفع", "Summary and payment"), t("تم الإرسال", "Done")];
  const mail = `<a class="ltr" href="mailto:${IDENTITY.email}">${IDENTITY.email}</a>`;
  const tels = IDENTITY.phones.map((x) => `<a class="ltr" href="tel:${x.replace(/\s+/g, "")}">${x}</a>`).join(" · ");
  return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${t("اختر باقتك، واملأ استمارة التسجيل في ست خطوات، وأرسل الطلب: يصدر رقم الطلب وملخص الفاتورة فوراً، ويرسل لك فريق المنصة الفاتورة وبيانات الدفع على بريدك الإلكتروني.", "Choose your package, fill in the registration form in six steps and send it: your request number and the invoice summary are issued at once, and the platform's team e-mails you the invoice and the payment details.")}</p>
<p>${t("هذه باقات صنع في الخليج نفسها. للتسجيل في منصة دولتك الوطنية بباقاتها وعملتها:", "These are Made in GCC's own packages. To register on your country's national platform, with its packages and currency:")} <a href="${P("membership")}">${t("المنصات الوطنية وصفحات التسجيل", "the national platforms and their registration pages")}</a>.</p>
<section id="plans">
<h2>${t("اختر الباقة المناسبة لمنشأتك وأسواقك", "Choose the package that fits your company and its markets")}</h2>
<p>${t("مدة التسجيل عام واحد. الرسوم بالدرهم الإماراتي، وتضاف إليها ضريبة القيمة المضافة 5% في الفاتورة.", "Registration is for one year. Fees are in UAE dirhams (AED); 5% VAT is added on the invoice.")}</p>
<div class="plans">${GCC_PLANS.slice(1).map((p, i) => planCard(p, i + 1, lang)).join("")}</div>
<div class="profileonly"><div><span class="no">05</span><h3>${esc(a ? GCC_PLANS[0].ar : GCC_PLANS[0].en)}</h3><p>${esc(L(GCC_PLANS[0].for, lang))}.</p></div>
<div class="pr"><b>${fee(GCC_PLANS[0].fee)}</b><span>${unit(lang)}</span></div><button type="button" class="btn" data-plan="profile">${t("سجّل الآن", "Register now")}</button></div>
</section>
<section class="wiz" id="form" aria-labelledby="stTitle">
<ol class="steps" id="steps">${steps.map((s, i) => `<li data-s="${i + 1}"><span class="n">${i + 1}</span>${s}</li>`).join("")}</ol>
<form class="regf" id="regF" novalidate>
<div class="pbar" aria-hidden="true"><b id="pbar"></b></div>
<h2 id="stTitle">${t("استمارة التسجيل", "Registration form")}</h2>
<div class="chosen" id="chosen"></div>
<noscript><p>${t("تحتاج الاستمارة إلى تفعيل JavaScript في المتصفح. يمكنك التسجيل أيضاً بمراسلتنا على", "The form needs JavaScript in your browser. You can also register by writing to")} ${mail} ${t("أو الاتصال على", "or calling")} ${tels}.</p></noscript>

<div class="stp" data-s="1"><div class="fgrid">
${field("r-name", t("اسم الشركة", "Company name"), { req: 1, auto: "organization" })}
${field("r-mgr", t("اسم المدير", "Manager's name"), { req: 1 })}
${field("r-tel", t("رقم الهاتف", "Telephone"), { req: 1, type: "tel", ltr: 1, mode: "tel", ph: "+971 4 000 0000", auto: "tel" })}
${field("r-pob", t("ص.ب", "P.O. Box"), { ltr: 1, mode: "numeric" })}
<label class="f">${t("الدولة", "Country")} *<select id="r-country" required><option value="">${t("اختر الدولة", "Choose the country")}</option>${FORM_COUNTRIES.map(([c, ar, en]) => `<option value="${c}">${a ? ar : en}</option>`).join("")}</select></label>
${field("r-city", t("المدينة", "City"), { req: 1, auto: "address-level2" })}
${field("r-addr", t("العنوان", "Address"), { req: 1, full: 1, ph: t("المنطقة الصناعية أو الحرة، الشارع، المبنى", "Industrial or free zone, street, building") })}
${field("r-cr", t("رقم السجل التجاري / الرخصة", "Commercial registration / licence number"), { req: 1, ltr: 1 })}
${field("r-lic", t("الرخصة الصناعية", "Industrial licence"), { ltr: 1, hint: t("(إن وجدت)", "(if any)") })}
${field("r-tax", t("الرقم الضريبي", "Tax number"), { ltr: 1, hint: t("(اختياري)", "(optional)") })}
${field("r-web", t("الموقع الإلكتروني", "Website"), { ltr: 1, ph: "www.company.com", mode: "url" })}
${field("r-mail", t("البريد الإلكتروني", "E-mail"), { req: 1, type: "email", ltr: 1, full: 1, ph: "info@company.com", auto: "email", hint: t("(تصله الفاتورة وبيانات الدفع)", "(the invoice and the payment details are sent here)") })}
</div></div>

<div class="stp" data-s="2">
${field("r-act", t("النشاط", "Activity"), { req: 1, ph: t("مثال: تصنيع أنابيب ووصلات بلاستيكية", "Example: manufacturing plastic pipes and fittings") })}
<label class="f">${t("المنتجات", "Products")} *<textarea id="r-prod" required placeholder="${t("اكتب أهم المنتجات، كل منتج في سطر", "List your main products, one per line")}"></textarea><small id="prodHint"></small></label>
<div class="f"><span>${t("القطاعات", "Sectors")} * <small>${t("(قطاع واحد على الأقل)", "(at least one)")}</small></span><div class="checks" id="cats">${SECTORS.map(([k, ar, en]) => `<label class="ck"><input type="checkbox" name="cat" value="${k}"> ${a ? ar : en}</label>`).join("")}</div></div>
</div>

<div class="stp" data-s="3">
<p>${t("لا تُرفع الملفات في هذه الاستمارة. حدّد المستندات المتوفرة لديك، وسيطلبها منك فريق المنصة بالبريد الإلكتروني لإتمام التسجيل.", "No files are uploaded in this form. Tick the documents you have, and the platform's team will ask you for them by e-mail to complete the registration.")}</p>
<div class="checks" id="docs">${DOCS.map(([k, ar, en, req]) => `<label class="ck"><input type="checkbox" name="doc" value="${k}"${req ? ' data-req="1"' : ""}> <span>${a ? ar : en}${req ? " <b>*</b>" : ""}</span></label>`).join("")}</div>
</div>

<div class="stp" data-s="4"><div class="fgrid">
${field("o-name", t("اسم مسؤول التسجيل", "Registration officer's name"), { req: 1, auto: "name" })}
${field("o-mob", t("رقم المتحرك", "Mobile number"), { req: 1, type: "tel", ltr: 1, mode: "tel", ph: "+971 50 000 0000" })}
${field("o-mail", t("البريد الإلكتروني", "E-mail"), { req: 1, type: "email", ltr: 1, full: 1 })}
<div class="f full"><div class="sighead"><span>${t("التوقيع", "Signature")} * <small>${t("(وقّع بإصبعك أو بالفأرة)", "(sign with your finger or the mouse)")}</small></span><button type="button" class="btn btn-sm" id="sigClr">${t("مسح", "Clear")}</button></div><canvas class="sig" id="sig" role="img" aria-label="${t("مساحة التوقيع", "Signature area")}"></canvas></div>
<label class="ck full" style="grid-column:1/-1"><input type="checkbox" id="o-stamp"> <span>${t("أتعهّد بختم استمارة التسجيل بختم الشركة وإرسالها مع المستندات عند طلبها", "I will stamp the registration form with the company stamp and send it with the documents when they are requested")} <b>*</b></span></label>
<label class="ck full" style="grid-column:1/-1"><input type="checkbox" id="o-terms"> <span>${t("أقرّ بصحة البيانات، وأوافق على أن يتواصل معي فريق صنع في الخليج بالبريد والهاتف لإتمام التسجيل وإصدار الفاتورة. مدة التسجيل عام واحد.", "I confirm that the data is correct, and I agree that the Made in GCC team contacts me by e-mail and phone to complete the registration and issue the invoice. Registration is for one year.")} <b>*</b></span></label>
</div></div>

<div class="stp" data-s="5">
<dl class="sumbox" id="sum"></dl>
<div class="paybox"><b>${t("الدفع", "Payment")}</b><p>${t("بعد إرسال الطلب يصدر رقم الطلب ورقم الفاتورة برسوم الباقة وضريبة القيمة المضافة 5%، ويرسل لك فريق المنصة الفاتورة وبيانات الدفع على بريدك الإلكتروني.", "Once you send the request, your request number and invoice number are issued with the package fee and 5% VAT, and the platform's team e-mails you the invoice and the payment details.")}</p><p class="note">${t("لا تُدخل بيانات بطاقة في هذه الاستمارة، ولا تشارك كلمات المرور أو رموز التحقق.", "Do not enter card details in this form, and never share passwords or verification codes.")}</p></div>
</div>

<div class="stp" data-s="6" id="doneStep"></div>

<p class="err" id="err" role="alert" aria-live="polite"></p>
<div class="navb" id="navb"><button class="btn" type="button" id="prev">${t("→ السابق", "← Back")}</button><button class="btn btn-gold" type="button" id="next">${t("التالي ←", "Next →")}</button></div>
</form>
</section>
<p class="note">${t("للاستفسار عن التسجيل:", "Questions about registration:")} ${mail} · ${tels}</p>`;
}

/** the page script (ES5), with this language's strings */
export function registerJs(lang) {
  const a = AR(lang), t = (ar, en) => (a ? ar : en);
  const S = {
    lang, steps: [t("بيانات الشركة", "Company details"), t("النشاط والمنتجات والقطاعات", "Activity, products and sectors"), t("المستندات المتوفرة لديك", "The documents you have"), t("مسؤول التسجيل والتوقيع والختم", "Registration officer, signature and stamp"), t("ملخص الطلب والدفع", "Request summary and payment"), t("تم استلام الطلب", "Request received")],
    chosen: t("الباقة المختارة:", "Chosen package:"), change: t("تغيير الباقة ↑", "Change the package ↑"), unit: t("درهم سنوياً", "AED a year"),
    next: t("التالي ←", "Next →"), send: t("إرسال الطلب وإصدار الفاتورة ←", "Send and issue the invoice →"),
    hint0: t("باقة تسجيل بيانات الشركة فقط لا تشمل إدراج منتجات؛ اكتب منتجاتك للتعريف بنشاطك.", "The company-data-only package lists no products; write your products to describe your activity."),
    hintInf: t("منتجات بلا حد في باقتك.", "Unlimited products in your package."), hintN: t("يمكنك إدراج حتى {n} منتج في باقتك.", "You can list up to {n} products in your package."),
    complete: t("أكمل: ", "Please complete: "), sep: t("، ", ", "), oneCat: t("اختر قطاعاً واحداً على الأقل", "choose at least one sector"),
    tooMany: t("عدد المنتجات ({c}) أكبر من حد باقتك ({n})", "{c} products is more than your package allows ({n})"),
    reqDocs: t("المستندات المطلوبة (السجل التجاري أو الرخصة، والشعار)", "the required documents (registration or licence, and the logo)"),
    signature: t("التوقيع", "the signature"), stamp: t("التعهّد بختم الاستمارة", "the stamp declaration"), terms: t("الإقرار والموافقة", "the declaration and consent"),
    badMail: t("البريد الإلكتروني غير صحيح", "the e-mail address is not valid"), badTel: t("رقم الهاتف غير صحيح", "the phone number is not valid"),
    sPlan: t("الباقة", "Package"), sCompany: t("الشركة", "Company"), sCountry: t("الدولة", "Country"), sPeriod: t("مدة التسجيل", "Registration period"), year: t("سنة واحدة", "One year"),
    sFee: t("رسوم التسجيل", "Registration fee"), sVat: t("ضريبة القيمة المضافة 5%", "VAT 5%"), sTotal: t("الإجمالي", "Total"),
    aed: t("{v} درهم", "AED {v}"), sending: t("جارٍ إرسال الطلب وإصدار الفاتورة…", "Sending your request and issuing the invoice…"),
    gotTitle: t("تم استلام طلب تسجيل {c}", "We received the registration of {c}"), refNo: t("رقم الطلب", "Request number"), invNo: t("رقم الفاتورة", "Invoice number"),
    emailNote: t("يرسل لك فريق المنصة الفاتورة وبيانات الدفع على بريدك الإلكتروني {e}. احتفظ برقم الطلب للمتابعة.", "The platform's team will e-mail you the invoice and the payment details at {e}. Keep your request number for follow-up."),
    ask: t("للاستفسار:", "Questions:"), home: t("الرئيسية", "Home"), membership: t("العضوية والمنصات الوطنية", "Membership and the national platforms"),
    offline: t("تعذّر الاتصال بخادم المنصة. تحقق من الاتصال وحاول مرة أخرى؛ لم يُرسل الطلب.", "We could not reach the platform's server. Check your connection and try again; the request was not sent."),
    rate: t("طلبات كثيرة خلال وقت قصير، حاول بعد قليل.", "Too many requests in a short time, please try again shortly."),
    dbOff: t("التسجيل عبر الموقع غير متاح الآن، ولم يُرسل الطلب. راسلنا على {m} أو اتصل على {t} وسنكمل تسجيلك.", "Online registration is not available right now, and the request was not sent. Write to us at {m} or call {t} and we will complete your registration."),
    dup: t("أعد تحميل الصفحة وأرسل الاستمارة من جديد.", "Reload the page and send the form again."), fail: t("تعذّر إرسال الطلب، حاول مرة أخرى.", "The request could not be sent, please try again."),
    mail: IDENTITY.email, phones: IDENTITY.phones, home_url: a ? "/" : "/en/", membership_url: a ? "/membership/" : "/en/membership/",
  };
  const PL = GCC_PLANS.map((p) => [p.key, a ? p.ar : p.en, p.fee, p.limit]);
  const CO = {}; for (const [c, ar, en] of FORM_COUNTRIES) CO[c] = a ? ar : en;
  const data = JSON.stringify({ S, PL, CO }).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `<script>(function(){
var D=${data},S=D.S,PL=D.PL,CO=D.CO,d=document;
function $(s){return d.querySelector(s);}
function $$(s){return Array.prototype.slice.call(d.querySelectorAll(s));}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function fmt(n){var s=String(Math.round(n*100)/100).split("."),i=s[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g,",");return s[1]?i+"."+(s[1].length<2?s[1]+"0":s[1]):i;}
function money(v){return S.aed.replace("{v}",fmt(v));}
function contacts(){var m='<a class="ltr" href="mailto:'+S.mail+'">'+S.mail+'</a>',t=[];for(var i=0;i<S.phones.length;i++)t.push('<a class="ltr" href="tel:'+S.phones[i].replace(/\\s+/g,"")+'">'+S.phones[i]+'</a>');return{m:m,t:t.join(" · ")};}
var plan="partner",st=1,signed=false;
function P(){for(var i=0;i<PL.length;i++)if(PL[i][0]===plan)return PL[i];return PL[3];}
function drawPick(){var p=P();$("#chosen").innerHTML='<span>'+S.chosen+' <b>'+esc(p[1])+'</b> · <b>'+fmt(p[2])+'</b> '+S.unit+'</span><a href="#plans">'+S.change+'</a>';var l=p[3];$("#prodHint").textContent=l===0?S.hint0:l<0?S.hintInf:S.hintN.replace("{n}",l);}
function fv(id){var e=$("#"+id);return e?String(e.value||"").replace(/^\\s+|\\s+$/g,""):"";}
/* the signature pad */
var sig=$("#sig"),sx=null,drawing=false;
function sigInit(){var r=sig.getBoundingClientRect(),k=window.devicePixelRatio||1;if(!r.width)return;sig.width=r.width*k;sig.height=r.height*k;sx=sig.getContext("2d");sx.scale(k,k);sx.lineWidth=2.2;sx.lineCap="round";sx.lineJoin="round";sx.strokeStyle="#1a1008";}
function pt(e){var r=sig.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];}
if(window.PointerEvent){
sig.addEventListener("pointerdown",function(e){if(!sx)sigInit();if(!sx)return;drawing=true;var p=pt(e);sx.beginPath();sx.moveTo(p[0],p[1]);try{sig.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();});
sig.addEventListener("pointermove",function(e){if(!drawing)return;var p=pt(e);sx.lineTo(p[0],p[1]);sx.stroke();signed=true;e.preventDefault();});
sig.addEventListener("pointerup",function(){drawing=false;});sig.addEventListener("pointercancel",function(){drawing=false;});
}else{
sig.addEventListener("mousedown",function(e){if(!sx)sigInit();if(!sx)return;drawing=true;var p=pt(e);sx.beginPath();sx.moveTo(p[0],p[1]);});
sig.addEventListener("mousemove",function(e){if(!drawing)return;var p=pt(e);sx.lineTo(p[0],p[1]);sx.stroke();signed=true;});
d.addEventListener("mouseup",function(){drawing=false;});
sig.addEventListener("touchstart",function(e){if(!sx)sigInit();if(!sx)return;drawing=true;var p=pt(e.touches[0]);sx.beginPath();sx.moveTo(p[0],p[1]);e.preventDefault();});
sig.addEventListener("touchmove",function(e){if(!drawing)return;var p=pt(e.touches[0]);sx.lineTo(p[0],p[1]);sx.stroke();signed=true;e.preventDefault();});
sig.addEventListener("touchend",function(){drawing=false;});
}
$("#sigClr").onclick=function(){sigInit();signed=false;};
function go(n,noScroll){
st=n;
$$(".stp").forEach(function(s){var on=+s.getAttribute("data-s")===n;if(on)s.className="stp on";else s.className="stp";});
$$("#steps li").forEach(function(l){var k=+l.getAttribute("data-s");l.className=k===n?"on":k<n?"done":"";l.querySelector(".n").textContent=k<n?"✓":String(k);if(k===n)l.setAttribute("aria-current","step");else l.removeAttribute("aria-current");});
var ol=$("#steps"),on=ol.querySelector("li.on");if(on&&ol.scrollWidth>ol.clientWidth&&on.getBoundingClientRect){var dx=on.getBoundingClientRect().left-ol.getBoundingClientRect().left-8;if(S.lang==="ar")dx=on.getBoundingClientRect().right-ol.getBoundingClientRect().right+8;ol.scrollLeft+=dx;}
$("#pbar").style.width=((n-1)/5*100)+"%";$("#stTitle").textContent=S.steps[n-1];$("#err").textContent="";
$("#prev").style.visibility=n>1&&n<6?"visible":"hidden";
$("#next").textContent=n===5?S.send:S.next;
$("#navb").style.display=n===6?"none":"flex";$("#chosen").style.display=n===6?"none":"flex";
if(n===4&&!sx)setTimeout(sigInit,60);
if(n===5){var f=P()[2],v=Math.round(f*5)/100;$("#sum").innerHTML='<dt>'+S.sPlan+'</dt><dd>'+esc(P()[1])+'</dd><dt>'+S.sCompany+'</dt><dd>'+esc(fv("r-name"))+'</dd><dt>'+S.sCountry+'</dt><dd>'+esc(CO[fv("r-country")]||"—")+' · '+esc(fv("r-city"))+'</dd><dt>'+S.sPeriod+'</dt><dd>'+S.year+'</dd><dt>'+S.sFee+'</dt><dd>'+money(f)+'</dd><dt>'+S.sVat+'</dt><dd>'+money(v)+'</dd><dt><b>'+S.sTotal+'</b></dt><dd class="tot">'+money(f+v)+'</dd>';}
if(!noScroll){var fm=$("#form");if(fm.scrollIntoView){try{fm.scrollIntoView({behavior:"smooth",block:"start"});}catch(x){fm.scrollIntoView(true);}}}
}
function lbl(i){var l=i.parentNode;while(l&&l.tagName!=="LABEL")l=l.parentNode;return l?String(l.firstChild.textContent||"").replace("*","").replace(/^\\s+|\\s+$/g,""):"";}
function valid(n){
var bad=[];
$$('.stp[data-s="'+n+'"] [required]').forEach(function(i){var ok=!!String(i.value).replace(/\\s/g,"")&&(!i.checkValidity||i.checkValidity());i.setAttribute("aria-invalid",ok?"false":"true");if(!ok)bad.push(lbl(i));});
if(n===1){if(fv("r-mail")&&!/^[^\\s@]+@[^\\s@]+\\.[A-Za-z]{2,}$/.test(fv("r-mail")))bad.push(S.badMail);if(fv("r-tel")&&!/^[+]?[\\d\\s().-]{7,24}$/.test(fv("r-tel")))bad.push(S.badTel);}
if(n===2){if(!$$('input[name="cat"]:checked').length)bad.push(S.oneCat);var c=$("#r-prod").value.split("\\n").filter(function(x){return x.replace(/\\s/g,"");}).length,l=P()[3];if(l>0&&c>l)bad.push(S.tooMany.replace("{c}",c).replace("{n}",l));}
if(n===3){var miss=$$('input[name="doc"][data-req]').filter(function(x){return !x.checked;}).length;if(miss)bad.push(S.reqDocs);}
if(n===4){if(fv("o-mail")&&!/^[^\\s@]+@[^\\s@]+\\.[A-Za-z]{2,}$/.test(fv("o-mail")))bad.push(S.badMail);if(!signed)bad.push(S.signature);if(!$("#o-stamp").checked)bad.push(S.stamp);if(!$("#o-terms").checked)bad.push(S.terms);}
$("#err").textContent=bad.length?S.complete+bad.join(S.sep):"";
return !bad.length;
}
var IDEM=(function(){var a=[],s="",i,C="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_";try{var u=new Uint8Array(20);(window.crypto||window.msCrypto).getRandomValues(u);for(i=0;i<20;i++)a.push(u[i]);}catch(e){for(i=0;i<20;i++)a.push(Math.floor(Math.random()*256));}for(i=0;i<a.length;i++)s+=C.charAt(a[i]%64);return "r"+s;})();
var FIELD_STEP={company:1,manager:1,tel:1,pob:1,country:1,city:1,address:1,cr_no:1,industrial_licence:1,tax_no:1,website:1,email:1,activity:2,products:2,categories:2,docs:3,officer_name:4,officer_mobile:4,officer_email:4,signed:4,stamp:4,terms:4};
function checked(name){return $$('input[name="'+name+'"]:checked').map(function(c){return c.value;});}
function payload(){return{plan:plan,lang:S.lang,idem:IDEM,fields:{company:fv("r-name"),manager:fv("r-mgr"),tel:fv("r-tel"),pob:fv("r-pob"),country:fv("r-country"),city:fv("r-city"),address:fv("r-addr"),cr_no:fv("r-cr"),industrial_licence:fv("r-lic"),tax_no:fv("r-tax"),website:fv("r-web"),email:fv("r-mail"),activity:fv("r-act"),products:String($("#r-prod").value||""),categories:checked("cat"),docs:checked("doc"),officer_name:fv("o-name"),officer_mobile:fv("o-mob"),officer_email:fv("o-mail"),signed:!!signed,stamp:!!$("#o-stamp").checked,terms:!!$("#o-terms").checked}};}
function half(s){var p=String(s||"").split(" / ");return p.length>1?(S.lang==="en"?p.slice(1).join(" / "):p[0]):String(s||"");}
function send(body,ok,ko){
var x;try{x=new XMLHttpRequest();}catch(e){ko({code:"offline"});return;}
var done=false;
x.open("POST","/api/register",true);x.setRequestHeader("Content-Type","application/json");x.setRequestHeader("Accept","application/json");x.timeout=25000;
x.onreadystatechange=function(){if(x.readyState!==4||done)return;done=true;var j=null;try{j=JSON.parse(x.responseText);}catch(e){}if(!j||typeof j!=="object"){ko({code:x.status===503?"db_off":"offline"});return;}if(x.status>=200&&x.status<300&&j.ref)ok(j);else ko({code:j.code||"http_"+x.status,error:j.error||"",field:j.field||""});};
x.ontimeout=function(){if(done)return;done=true;ko({code:"offline"});};
x.send(JSON.stringify(body));
}
function finish(r){
var inv=r.invoice||{},c=contacts();
$("#doneStep").innerHTML='<div class="donebox"><span class="ic" aria-hidden="true">✓</span><h2>'+esc(S.gotTitle.replace("{c}",fv("r-name")))+'</h2><p>'+S.refNo+': <b><bdi dir="ltr">'+esc(r.ref)+'</bdi></b></p></div>'
+(inv.no?'<dl class="sumbox"><dt>'+S.invNo+'</dt><dd><bdi dir="ltr">'+esc(inv.no)+'</bdi></dd><dt>'+S.sPlan+'</dt><dd>'+esc(P()[1])+'</dd><dt>'+S.sPeriod+'</dt><dd>'+S.year+'</dd><dt>'+S.sFee+'</dt><dd>'+money(inv.net)+'</dd><dt>'+S.sVat+'</dt><dd>'+money(inv.vat)+'</dd><dt><b>'+S.sTotal+'</b></dt><dd class="tot">'+money(inv.total)+'</dd></dl>':'')
+'<div class="paybox"><p>'+esc(S.emailNote).replace("{e}",'<bdi dir="ltr">'+esc(fv("r-mail"))+'</bdi>')+'</p><p class="note">'+S.ask+' '+c.m+' · '+c.t+'</p></div>'
+'<div class="cta"><a class="btn btn-gold" href="'+S.home_url+'">'+S.home+'</a><a class="btn" href="'+S.membership_url+'">'+S.membership+'</a></div>';
go(6);
}
function submit(){
var nx=$("#next");nx.disabled=true;$("#err").textContent="";
$(".stp.on").insertAdjacentHTML("beforeend",'<div class="paying" id="paying"><span class="spin"></span><b>'+S.sending+'</b></div>');
function unpaying(){var p=$("#paying");if(p&&p.parentNode)p.parentNode.removeChild(p);nx.disabled=false;}
send(payload(),function(r){unpaying();finish(r);},function(e){
unpaying();
if(e.code==="db_off"){var c=contacts();$("#err").innerHTML=esc(S.dbOff).replace("{m}",c.m).replace("{t}",c.t);return;}
var m=e.code==="offline"?S.offline:e.code==="rate_limited"?S.rate:e.code==="duplicate_key"?S.dup:half(e.error)||S.fail;
if(e.field&&FIELD_STEP[e.field]&&FIELD_STEP[e.field]!==st)go(FIELD_STEP[e.field]);
$("#err").textContent=m;
});
}
$("#next").onclick=function(){if(!valid(st))return;if(st<5){go(st+1);return;}if($("#next").disabled)return;submit();};
$("#prev").onclick=function(){if(st>1)go(st-1);};
d.addEventListener("click",function(e){var b=e.target;while(b&&b.nodeType===1&&!b.getAttribute("data-plan"))b=b.parentNode;if(!b||b.nodeType!==1)return;plan=b.getAttribute("data-plan");drawPick();if(st===6)return;go(st===5?5:st);},false);
var h=(location.hash||"").slice(1);
for(var i=0;i<PL.length;i++)if(PL[i][0]===h)plan=h;
drawPick();go(1,true);
if(h&&h!=="plans"){setTimeout(function(){var f=$("#form");if(f&&f.scrollIntoView)f.scrollIntoView(true);},200);}
})();</script>`;
}
