"use client";
// The content of the screens. Only real data: every number is a number of app/public/data/snapshot.json (through
// public/data/scene-data.json) and the screen names its source and dates; an item the data has nothing for is a link to the
// platform, without a number. Tenders, RFQs and projects: counts only, never an issuer, a value or a reference (members only).
import { byCode, L, TENDERS_GATE, type Code } from "@/lib/countries";
import { fmtDate, fmtNum, shown, type SceneData } from "@/lib/data";
import { tr } from "@/lib/i18n";
import { useRoom } from "@/lib/store";
import type { Focus } from "@/lib/script";

function Ext({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<span className="ext" aria-hidden>↗</span></a>;
}

function Tile({ focus, cur, title, children, wide, opt }: { focus: Focus | Focus[]; cur: Focus | null; title: string; children: React.ReactNode; wide?: boolean; opt?: boolean }) {
  const on = !!cur && (Array.isArray(focus) ? focus.includes(cur) : focus === cur);
  return (
    <section className={"tile" + (on ? " is-focus" : "") + (wide ? " is-wide" : "") + (opt ? " is-opt" : "")}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

export function CountryPanel({ code, data, compact }: { code: Code; data: SceneData | null; compact?: boolean }) {
  const lang = useRoom((s) => s.lang);
  const focus = useRoom((s) => (s.speaking === code ? s.focus : null));
  const c = byCode(code);
  const d = data?.countries[code];
  const k = d?.counts, links = d?.links || {};
  const home = links.home || c.url!;
  const name = (ar?: string, en?: string) => (lang === "ar" ? ar : en) || "";
  const rfqsOk = shown(k?.open_rfqs), tendOk = shown(k?.open_tenders);
  return (
    <div className={"panel panel-full" + (compact ? " is-compact" : "")}>
      <header className={"ph" + (focus === "platform" || focus === "register" ? " is-focus" : "")}>
        <img className="flag" src={`/flags/${code.toLowerCase()}.svg`} alt="" width={72} height={54} />
        <div className="ph-names">
          <div className="kicker">{tr("nationalPlatform", lang)}</div>
          <h2>{L(c.official, lang)}</h2>
          <div className="platform">
            <strong>{L(c.platform!, lang)}</strong>
            <span className="site">{c.site}</span>
          </div>
        </div>
        <div className="ph-cta">
          <Ext className="btn btn-gold" href={home}>{tr("visit", lang)}</Ext>
          <Ext className="btn" href={links.register || home}>{tr("register", lang)}</Ext>
        </div>
      </header>

      <div className="grid">
        <Tile focus="factories" cur={focus} title={tr("factories", lang)}>
          {shown(k?.factories) ? <div className="big"><b>{fmtNum(k!.factories)}</b><span>{tr("factoriesUnit", lang)}</span></div> : null}
          {d?.sample_factories?.length ? (
            <ul className="samples" aria-label={tr("samples", lang)}>
              {d.sample_factories.slice(0, 2).map((f) => <li key={f.url}><Ext href={f.url}>{name(f.name_ar, f.name_en)}</Ext></li>)}
            </ul>
          ) : null}
          <Ext className="more" href={links.factories || home}>{tr("visit", lang)}</Ext>
        </Tile>

        <Tile focus="products" cur={focus} title={tr("products", lang)}>
          {shown(k?.products) ? <div className="big"><b>{fmtNum(k!.products)}</b><span>{tr("productsUnit", lang)}</span></div> : <p className="txt">{tr("productsLink", lang)}</p>}
          <Ext className="more" href={links.market || home}>{tr("market", lang)}</Ext>
        </Tile>

        <Tile focus="tenders" cur={focus} title={tr("tenders", lang)}>
          <div className="pair">
            {tendOk ? <div className="big"><b>{fmtNum(k!.open_tenders)}</b><span>{tr("openTenders", lang)}</span></div> : <Ext className="lnk" href={links.tenders || home}>{tr("tendersLink", lang)}</Ext>}
            {rfqsOk ? <div className="big sm"><b>{fmtNum(k!.open_rfqs)}</b><span>{tr("openRfqs", lang)}</span></div> : <Ext className="lnk" href={links.rfqs || home}>{tr("rfqsLink", lang)}</Ext>}
          </div>
          <div className="lock"><span aria-hidden>🔒</span> {tr("membersOnly", lang)}</div>
          {tendOk && rfqsOk ? <Ext className="more" href={links.tenders || home}>{tr("visit", lang)}</Ext> : null}
        </Tile>

        <Tile focus="tenders" cur={focus} title={tr("projects", lang)}>
          <div className="pair">
            {shown(k?.projects) ? <div className="big"><b>{fmtNum(k!.projects)}</b><span>{tr("projectsUnit", lang)}</span></div> : null}
            {shown(k?.zones) ? <div className="big sm"><b>{fmtNum(k!.zones)}</b><span>{tr("zonesUnit", lang)}</span></div> : null}
          </div>
          <Ext className="more" href={links.projects || home}>{tr("visit", lang)}</Ext>
        </Tile>

        <Tile focus="sectors" cur={focus} title={tr("sectors", lang)} wide>
          <div className="note">{tr("sectorsNote", lang)}</div>
          <ul className="bars">
            {(d?.top_sectors || []).slice(0, 5).map((s, i, arr) => (
              <li key={s.en + i}>
                <span className="bl">{lang === "ar" ? s.ar : s.en}</span>
                <span className="bb"><i style={{ width: `${Math.round((s.count / arr[0].count) * 100)}%` }} /></span>
                <span className="bn">{fmtNum(s.count)}</span>
              </li>
            ))}
          </ul>
        </Tile>

        <Tile focus="register" cur={focus} title={tr("suppliers", lang)} opt>
          <p className="txt">{tr("suppliersText", lang)}</p>
          <div className="links-row">
            <Ext href={links.register || home}>{tr("register", lang)}</Ext>
            <Ext href={links.rfqs || home}>{lang === "ar" ? "طلبات الأسعار" : "RFQs"}</Ext>
          </div>
        </Tile>

        <Tile focus="links" cur={focus} title={tr("export", lang)} opt>
          <p className="txt">{tr("exportText", lang)}</p>
          <Ext className="more" href={home}>{c.site}</Ext>
        </Tile>
      </div>

      <footer className={"pf" + (focus === "links" ? " is-focus" : "")}>
        <div className="links-row">
          <span className="pf-k">{tr("links", lang)}</span>
          <Ext href={home}>{L(c.platform!, lang)}</Ext>
          <Ext href={links.register || home}>{tr("register", lang)}</Ext>
          <Ext href={TENDERS_GATE.url}>{L(TENDERS_GATE.name, lang)} · {TENDERS_GATE.site}</Ext>
        </div>
        {d?.source ? (
          <div className="pf-src">
            {tr("todayShows", lang)} · {tr("source", lang)}: <Ext href={d.source.url}>{lang === "ar" ? d.source.name_ar : d.source.name_en}</Ext> · {tr("dataUpdated", lang)} {fmtDate(d.source.data_updated, lang)} · {tr("counted", lang)} {fmtDate(d.today, lang)}
            {shown(k?.regions) ? <> · {fmtNum(k!.regions)} {L(c.regionUnit, lang)}</> : null}
          </div>
        ) : null}
      </footer>
    </div>
  );
}

export function SimplePanel({ code }: { code: Code }) {
  const lang = useRoom((s) => s.lang);
  const c = byCode(code);
  return (
    <div className="panel panel-simple">
      <header className="ph">
        <img className="flag" src={`/flags/${code.toLowerCase()}.svg`} alt="" width={64} height={48} />
        <div className="ph-names">
          <div className="kicker">{tr("nationalPlatform", lang)}</div>
          <h2>{L(c.official, lang)}</h2>
        </div>
      </header>
      {c.platform && c.url ? (
        <div className="simple-body">
          <div className="platform"><strong>{L(c.platform, lang)}</strong></div>
          <Ext className="btn btn-gold" href={c.url}>{c.site}</Ext>
        </div>
      ) : (
        <div className="simple-body">
          <div className="soon">{tr("soon", lang)}</div>
          <p className="note">{tr("soonText", lang)}</p>
        </div>
      )}
    </div>
  );
}
