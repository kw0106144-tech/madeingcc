// The grouped site menu of the map page (app/src/menu.json, shared with the SEO pages): every item opens its own page.
import M from "./menu.json";
import { getLang } from "./i18n";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export const menuHref = (path: string, ar: boolean) => (path === "/" || path === "/explore/" ? path + "?lang=" + (ar ? "ar" : "en") : ar ? path : "/en" + path);

export function renderMenu(el: HTMLElement) {
  const ar = getLang() === "ar", here = location.pathname;
  el.innerHTML = M.groups.map((g) => `<div class="mg"><h3>${esc(g.t[ar ? 0 : 1])}</h3><ul>${g.items.map(([p, t]) => {
    const href = menuHref(p as string, ar), cur = here === p || here === "/en" + p ? ' aria-current="page"' : "";
    return `<li><a href="${esc(href)}"${cur}>${esc((t as string[])[ar ? 0 : 1])}</a></li>`;
  }).join("")}</ul></div>`).join("");
}
