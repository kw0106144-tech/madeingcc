// /api/register: a registration on Made in GCC's own packages (the page /register/). POST only → 201 {ref, invoice} ·
// 400 a bad field · 405 another method · 429 too many · 503 {code: "db_off"} without the D1 binding DB or its schema (app/schema.sql).
// The logic is in ../_lib/register.js.
import { handle } from "../_lib/register.js";

export const onRequest = (ctx) => handle(ctx);
