import http from "http";
import { logger } from "../utils/logger.js";

export function startHealthServer({ port, getStatus }) {
  const server = http.createServer((req, res) => {
    if (req.url === "/health" || req.url === "/") {
      const status = getStatus();
      const httpCode = status.ready ? 200 : 503;
      res.writeHead(httpCode, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(status));
      return;
    }
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  server.listen(port, () => {
    logger.info("Health server listening", { port });
  });

  return server;
}
