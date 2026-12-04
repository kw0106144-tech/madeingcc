"use client";
// The room runs in the browser only (WebGL, video, audio): loaded lazily, after the page shell.
import dynamic from "next/dynamic";

const Experience = dynamic(() => import("./Experience"), { ssr: false, loading: () => <div className="boot"><span>صنع في الخليج · Made in GCC</span></div> });

export default function ClientRoot() {
  return <Experience />;
}
