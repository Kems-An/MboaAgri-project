/**
 * MboaAgri web server (Node/Express).
 *
 *  - Development (`npm run dev`): serves the React app through Vite's dev middleware (with HMR)
 *    and proxies every /api request to the FastAPI backend.
 *  - Production (`npm run build && npm start`): serves the built files from dist/ and proxies /api
 *    to the backend, so the browser only ever talks to one origin.
 *
 * The backend is the FastAPI application in ./backend (see README). Its address is set with
 * API_PROXY_TARGET (default http://127.0.0.1:8000).
 */
import "dotenv/config";
import express from "express";
import http from "node:http";
import https from "node:https";
import path from "node:path";

const PORT = Number(process.env.PORT || 3000);
const TARGET = new URL(process.env.API_PROXY_TARGET || "http://127.0.0.1:8000");

function proxyApi(req: express.Request, res: express.Response) {
  const client = TARGET.protocol === "https:" ? https : http;
  const upstream = client.request(
    {
      protocol: TARGET.protocol,
      hostname: TARGET.hostname,
      port: TARGET.port || (TARGET.protocol === "https:" ? 443 : 80),
      method: req.method,
      path: req.originalUrl,
      headers: { ...req.headers, host: TARGET.host },
    },
    (up) => {
      res.writeHead(up.statusCode || 502, up.headers);
      up.pipe(res);
    },
  );
  upstream.on("error", () => {
    if (!res.headersSent) {
      res.status(502).json({
        detail: `Cannot reach the MboaAgri API at ${TARGET.origin}. Start the backend (see README).`,
        code: "network_error",
      });
    }
  });
  req.pipe(upstream);
}

async function start() {
  const app = express();
  app.disable("x-powered-by");
  app.use("/api", proxyApi);

  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite");
    const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    // Run from the project root (npm start); bundled CJS output has no import.meta.
    const dist = path.resolve(process.cwd(), process.env.DIST_DIR || "dist");
    app.use(express.static(dist));
    app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MboaAgri web  → http://localhost:${PORT}`);
    console.log(`API proxy     → ${TARGET.origin}  (set API_PROXY_TARGET to change)`);
  });
}

start();
