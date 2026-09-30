// Static comparison: what one "read the page" costs vs one manifest read.
// Run: npx vitest run benchmark/page-size.test.tsx
import { test } from "vitest";

(globalThis as { window?: unknown }).window = { location: { pathname: "/store" } };

test("store page vs AIP manifest size", async () => {
  const { createElement } = await import("react");
  const { renderToString } = await import("react-dom/server");
  const { encode } = await import("@toon-format/toon");
  const { Store } = await import("../src/store/Store");
  const { storeActions } = await import("../src/store/actions");
  const { initialShopState, matchingProducts, products } = await import("../src/store/model");

  const html = renderToString(createElement(Store));
  const state = initialShopState();
  const catalog = products.map((product) => ({ ...product, variants: product.variants.map((variant) => ({ ...variant, stock: state.remaining[variant.id] })) }));
  const manifest = encode({ state: { store: { ...state, catalog, visibleProductIds: matchingProducts("").map((product) => product.id) } }, actions: storeActions });
  // ponytail: ~4 chars/token estimate; use the token-counting API if you need exact numbers.
  const row = (label: string, bytes: number, elements: number) => `${label.padEnd(22)} ${String(bytes).padStart(8)} bytes  ~${String(Math.round(bytes / 4)).padStart(6)} tokens  ${elements} elements\n`;
  process.stdout.write("\n" + row("Rendered HTML", html.length, (html.match(/<[a-z]/g) ?? []).length) + row("AIP manifest (TOON)", manifest.length, 0));
});
