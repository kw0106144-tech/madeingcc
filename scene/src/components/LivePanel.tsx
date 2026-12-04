"use client";
// The live call's holographic screen (HoloScreen, code "LIVE"): the Anam stream of Zayed in its gold frame, the call's state, and
// the AI note. Its controls (microphone, end) and the captions are in the room's own bar (Experience), always readable.
import { useEffect, useState } from "react";
import { tr } from "@/lib/i18n";
import { useRoom } from "@/lib/store";
import { LIVE_VIDEO_ID, useLive } from "./LiveCall";

export function LivePanel() {
  const lang = useRoom((s) => s.lang);
  const phase = useRoom((s) => s.live);
  const micDenied = useLive((s) => s.micDenied);
  const inCall = phase === "connecting" || phase === "live";
  // his still stays over the stream until its first frame plays (a black box never shows)
  const [playing, setPlaying] = useState(false);
  useEffect(() => { if (phase !== "live") setPlaying(false); }, [phase]);
  const state: Record<string, Parameters<typeof tr>[0]> = { soon: "liveSoon", connecting: "liveConnecting", live: "liveNow", ended: "liveEnded", error: "liveError", busy: "liveBusy" };
  return (
    <div className={"panel panel-live is-" + phase}>
      <div className="lv-media">
        {/* the stream (muted until the SDK starts it with his voice) */}
        <video id={LIVE_VIDEO_ID} autoPlay playsInline onPlaying={() => setPlaying(true)} />
        {!inCall || phase === "connecting" || !playing ? (
          <div className="lv-cover">
            <img src="/img/zayed-full.webp" alt="" className="lv-still" />
            {phase === "connecting" || (phase === "live" && !playing) ? <span className="spin" aria-hidden /> : null}
            {phase === "soon" ? <div className="soon">{tr("soon", lang)}</div> : null}
          </div>
        ) : null}
        {state[phase] ? <span className={"lv-state lv-" + phase} role="status"><i aria-hidden />{tr(state[phase], lang)}</span> : null}
      </div>
      <div className="lv-foot">
        {phase === "soon" ? <p className="lv-soon">{tr("liveSoonText", lang)}</p> : null}
        {micDenied ? <p className="lv-warn">{tr("liveMicDenied", lang)}</p> : null}
        <p className="lv-note">{tr("liveNote", lang)}</p>
      </div>
    </div>
  );
}
