"use client";
// Without WebGL 2 (an old browser, a disabled GPU) or after the GPU context is lost, the room is never a blank page: its poster
// (a still of the room with Zayed at the table, scene/public/img/room-poster*.webp, Arabic and English), and the countries' screens as plain HTML: the
// same panels the holographic screens show (ScreenPanels), from the same snapshot data, and Bahrain «قريباً».
import { useEffect, useState } from "react";
import { useRoom } from "@/lib/store";
import { tr, EXPLORE } from "@/lib/i18n";
import { TOUR, hasPlatform } from "@/lib/countries";
import type { SceneData } from "@/lib/data";
import { CountryPanel, SimplePanel } from "./ScreenPanels";
import { SCREEN } from "./HoloScreen";

export function Fallback({ data, phone, lost }: { data: SceneData | null; phone: boolean; lost: boolean }) {
  const lang = useRoom((s) => s.lang);
  const R = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const sfx = lang === "en" ? "-en" : "";   // the map's names are in the poster's language
  const [vw, setVw] = useState(1440);
  useEffect(() => { const f = () => setVw(window.innerWidth); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return (
    <div className="nogl">
      <picture className="nogl-bg">
        <source media="(max-aspect-ratio: 9/10)" srcSet={`/img/room-poster-phone${sfx}.webp`} />
        <img src={`/img/room-poster${sfx}.webp`} alt={R("posterAlt")} />
      </picture>
      <div className="nogl-in">
        <section className="nogl-hero">
          <h1>{R("enterTitle")}</h1>
          <p>{R("enterSub")}</p>
          <p className="nogl-why">{lost ? R("glLost") : R("noWebgl")}</p>
          <div className="nogl-cta">
            {lost ? <button className="btn btn-gold" onClick={() => location.reload()}>{R("glRetry")}</button> : null}
            <a className={"btn" + (lost ? "" : " btn-gold")} href={EXPLORE + "?lang=" + lang}>{R("navExplore")}</a>
          </div>
        </section>
        <div className="nogl-cards">
          {TOUR.map((c) => {
            const full = hasPlatform(c), sz = phone ? (full ? SCREEN.fullPhone : SCREEN.simplePhone) : full ? SCREEN.full : SCREEN.simple;
            const zoom = Math.min(1, (vw - 20) / sz.px[0]);
            return (
              <div key={c} className={"holo is-on nogl-card" + (phone ? " is-phone" : "")} style={{ width: sz.px[0], height: full ? sz.px[1] : "auto", zoom }} dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
                {full ? <CountryPanel code={c} data={data} compact={phone} /> : <SimplePanel code={c} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
