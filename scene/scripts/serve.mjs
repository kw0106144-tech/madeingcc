// A tiny static server for the export or the combined site (local checks only): node scripts/serve.mjs out 4321
// (node scripts/serve.mjs ../site-dist 4321 for the production folder of scripts/build-site.sh)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = process.argv[2] || "out", port = Number(process.argv[3] || 4321);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".woff2": "font/woff2", ".txt": "text/plain", ".ico": "image/x-icon" };
// the API is not here (no Pages Functions): /api/zayed/session answers 404 and the live screen says «قريباً»
createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
    let f = join(root, p);
    const s = await stat(f).catch(() => null);
    // a folder without its slash: redirect like Cloudflare Pages, so the page's relative links resolve (/explore → /explore/)
    if (s && s.isDirectory() && !p.endsWith("/")) { res.writeHead(308, { Location: p + "/" + (new URL(req.url, "http://x").search) }); return res.end(); }
    if (s && s.isDirectory()) f = join(f, "index.html");
    const buf = await readFile(f);
    const type = types[extname(f)] || "application/octet-stream";
    const range = req.headers.range;
    if (range && type === "video/mp4") {
      const m = /bytes=(\d*)-(\d*)/.exec(range); const a = Number(m[1] || 0), b = m[2] ? Number(m[2]) : buf.length - 1;
      res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${a}-${b}/${buf.length}`, "Accept-Ranges": "bytes", "Content-Length": b - a + 1 });
      return res.end(buf.subarray(a, b + 1));
    }
    res.writeHead(200, { "Content-Type": type, "Content-Length": buf.length, "Accept-Ranges": "bytes" }); res.end(buf);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(port, () => console.log(`serving ${root} on http://localhost:${port}`));
