import type { Plugin } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { discoveryPaths } from "./server/discovery.ts";

export interface AgentInterfacePluginOptions {
  /** Fetch-style handler for the bridge (and any app routes), e.g. a `createBridge` result. */
  handle: (request: Request) => Promise<Response>;
  /** Extra paths to route to `handle`, such as `/control-panel.toon`. `/__aim/*` and discovery paths are always routed. */
  match?: (path: string) => boolean;
  /** Public HTTPS origin when served through a tunnel or proxy; enables exact host checks. */
  publicOrigin?: string;
}

/** Mounts an AIP handler into `vite dev` and `vite preview`. */
export function agentInterfacePlugin({ handle, match = () => false, publicOrigin }: AgentInterfacePluginOptions): Plugin {
  const publicHost = publicOrigin ? new URL(publicOrigin).host : undefined;
  const middleware = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = req.url?.split("?")[0] ?? "/";
    if (!path.startsWith("/__aim/") && !discoveryPaths.includes(path) && !match(path)) {
      next();
      return;
    }
    try {
      const host = req.headers.host ?? "localhost";
      if (publicHost && host !== publicHost && !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)) {
        res.writeHead(403, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ ok: false, error: "Host is not allowed" }));
        return;
      }
      const origin = publicOrigin && host === publicHost ? publicOrigin : `http://${host}`;
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += Buffer.byteLength(chunk);
        if (size > 65536) {
          res.writeHead(413, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "Request body exceeds 64 KiB" }));
          return;
        }
        chunks.push(Buffer.from(chunk));
      }
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
      }
      const response = await handle(new Request(new URL(req.url ?? "/", origin), {
        method: req.method,
        headers,
        ...(chunks.length ? { body: Buffer.concat(chunks).toString() } : {}),
      }));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    } catch {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "Failed to handle bridge request" }));
    }
  };
  return {
    name: "agent-interface",
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
