import { createServer } from "node:http";
import process from "node:process";
import { setTimeout } from "node:timers";

const PORT = Number(process.env.PORT ?? 11999);
const HOST = process.env.HOST ?? "127.0.0.1";
const SLOW_MS = 90_000;

createServer((req, res) => {
  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    const body = JSON.parse(raw || "{}");
    const last = String(body.messages?.at(-1)?.content ?? "");
    const send = (status, payload) => {
      if (res.writableEnded || res.destroyed) return;
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(payload));
    };
    if (last.includes("quota")) return send(429, { error: "you have reached your usage limit" });
    const reply = { model: body.model, message: { role: "assistant", content: "A stand-in answer." }, done: true };
    setTimeout(() => send(200, reply), last.includes("slow") ? SLOW_MS : 1_500);
  });
}).listen(PORT, HOST, () => process.stdout.write(`stand-in cloud on http://${HOST}:${PORT}\n`));
