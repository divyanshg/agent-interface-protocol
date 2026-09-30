import { createMemoryStorage } from "agent-interface-protocol/server";
import { createApplication } from "./server/application.ts";

const handle = createApplication(createMemoryStorage());

export const config = {
  runtime: "nodejs",
  matcher: [
    "/__aim/:path*",
    "/app/:path*",
    "/control-panel.toon",
    "/control-panel.json",
    "/store.toon",
    "/store.json",
    "/.well-known/agent-interface",
    "/sitemap.json",
    "/sitemap.toon",
    "/sitemap.xml",
    "/robots.txt",
  ],
};

export default async function middleware(request: Request): Promise<Response> {
  try {
    return await handle(request);
  } catch (error) {
    console.error("AIM middleware failed", { path: new URL(request.url).pathname, error });
    return new Response(JSON.stringify({
      ok: false,
      error: "Agent middleware failed while handling the request. Check Vercel Runtime Logs for the underlying exception.",
      code: "AIM_REQUEST_FAILED",
    }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
    });
  }
}
