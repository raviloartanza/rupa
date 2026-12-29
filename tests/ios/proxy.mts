// The build served once more with something of it changed, for what a walk in Safari must take
// from a page before its scripts run, which WebDriver cannot (tests/ios).
import { createServer } from "node:http";

/** Serves what `from` serves on `port` of this machine, each answer's body as `change` gives it. */
export function served(from: string, port: number, change: (url: string, kind: string, body: Buffer) => Buffer | string) {
  const server = createServer(async (request, reply) => {
    const headers = Object.entries(request.headers).filter(([name]) => !["host", "connection", "accept-encoding"].includes(name));
    const made = await fetch(from + request.url, { headers: headers as [string, string][], redirect: "manual" }).catch(() => null);
    // The server behind may not be listening yet: said as that, and asked again.
    if (!made) return void reply.writeHead(502).end();
    const body = change(request.url!, made.headers.get("content-type") ?? "", Buffer.from(await made.arrayBuffer()));
    reply.statusCode = made.status;
    made.headers.forEach((value, name) => ["content-encoding", "content-length", "transfer-encoding", "connection"].includes(name) || reply.setHeader(name, value));
    reply.end(body);
  });
  server.listen(port, "127.0.0.1");
  return server;
}

/** A page with this at its head's end, where React passes over what it did not render. */
export const atHead = (page: Buffer, added: string) => page.toString().replace("</head>", `${added}</head>`);
