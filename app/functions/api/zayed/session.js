// /api/zayed/session: Zayed's live call (Anam). GET = available or not, POST = one short-lived session token.
// The logic and its settings are in ../../_lib/zayed.js; README «Live Zayed» explains the deployment.
import { createZayed } from "../../_lib/zayed.js";

const zayed = createZayed();   // one per isolate: its in-memory rate limit lives as long as the isolate

export const onRequestGet = (ctx) => zayed.get(ctx);
export const onRequestPost = (ctx) => zayed.post(ctx);
