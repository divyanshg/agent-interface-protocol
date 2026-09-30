import { encode } from "@toon-format/toon";
import { PROTOCOL_VERSION } from "../protocol.ts";

export interface AgentPage {
  url: string;
  title: string;
  description: string;
  login_required: boolean;
}

export interface DiscoveryOptions {
  title: string;
  pages: AgentPage[];
  sessionGuidance?: string;
}

export const discoveryPaths = ["/.well-known/agent-interface", "/sitemap.json", "/sitemap.toon", "/sitemap.xml", "/robots.txt"];

function escapeXml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]!);
}

const defaultGuidance = "Public manifests describe actions only. Open the chosen page; its browser bridge connects automatically. Copy the displayed session instructions to delegate actions. Keep one tab open per session. Switching pages can take up to 15 seconds to reconnect.";

/** Serves the public discovery documents for a site's agent-enabled pages. Returns undefined for other paths. */
export function createDiscovery({ title, pages, sessionGuidance = defaultGuidance }: DiscoveryOptions) {
  return function discoveryResponse(request: Request): Response | undefined {
    const url = new URL(request.url);
    if (!discoveryPaths.includes(url.pathname)) return undefined;
    if (!["GET", "HEAD"].includes(request.method)) return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    const absolute = (path: string) => new URL(path, url.origin).href;
    const site = {
      protocol: "AIP", version: PROTOCOL_VERSION, title,
      scope: "public_discovery_only",
      home: absolute("/"),
      sitemap: { toon: absolute("/sitemap.toon"), json: absolute("/sitemap.json"), xml: absolute("/sitemap.xml") },
      session_guidance: sessionGuidance,
      pages: pages.map((page) => ({ ...page, url: absolute(page.url), manifest: absolute(`${page.url}.toon`), json: absolute(`${page.url}.json`), browser_connection_required: true })),
    };
    let contentType = "application/json; charset=utf-8";
    let body = JSON.stringify(site);
    if (url.pathname === "/sitemap.toon") {
      contentType = "text/plain; charset=utf-8";
      body = encode(site);
    } else if (url.pathname === "/sitemap.xml") {
      contentType = "application/xml; charset=utf-8";
      body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["/", ...pages.map((page) => page.url)].map((path) => `  <url><loc>${escapeXml(absolute(path))}</loc></url>`).join("\n")}\n</urlset>\n`;
    } else if (url.pathname === "/robots.txt") {
      contentType = "text/plain; charset=utf-8";
      body = `User-agent: *\nAllow: /\nDisallow: /__aim/\nSitemap: ${absolute("/sitemap.xml")}\n`;
    }
    return new Response(request.method === "HEAD" ? null : body, { headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=60" } });
  };
}
