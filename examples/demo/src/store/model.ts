const v = (id: string, color: string, option: string, priceCents: number, stock: number) => ({ id, color, option, priceCents, stock });
export const products = [
  { id: "phone", name: "Pocket Phone", brand: "Nimbus", category: "phones", rating: 4.5, reviewCount: 1284, description: "An everyday phone with two storage sizes.", variants: [v("phone-black-128", "black", "128GB", 49900, 5), v("phone-black-256", "black", "256GB", 59900, 3), v("phone-white-256", "white", "256GB", 59900, 2)] },
  { id: "phone-pro", name: "Pocket Phone Pro", brand: "Nimbus", category: "phones", rating: 4.7, reviewCount: 862, description: "Triple camera, 120Hz display and all-day battery.", variants: [v("phone-pro-graphite-256", "graphite", "256GB", 89900, 4), v("phone-pro-graphite-512", "graphite", "512GB", 104900, 1), v("phone-pro-gold-256", "gold", "256GB", 89900, 0)] },
  { id: "phone-lite", name: "Lite Phone SE", brand: "Orbit", category: "phones", rating: 4.1, reviewCount: 530, description: "A compact budget phone with a headphone jack.", variants: [v("phone-lite-blue-64", "blue", "64GB", 24900, 8), v("phone-lite-red-64", "red", "64GB", 24900, 6)] },
  { id: "headphones", name: "Quiet Headphones", brand: "Hush", category: "audio", rating: 4.6, reviewCount: 2210, description: "Over-ear wireless headphones.", variants: [v("headphones-black", "black", "wireless", 12900, 4), v("headphones-blue", "blue", "wireless", 12900, 0)] },
  { id: "earbuds", name: "Airy Earbuds", brand: "Hush", category: "audio", rating: 4.3, reviewCount: 3102, description: "True wireless earbuds with active noise cancelling.", variants: [v("earbuds-white", "white", "ANC", 7900, 12), v("earbuds-black", "black", "ANC", 7900, 9)] },
  { id: "speaker", name: "Boom Mini Speaker", brand: "Tidal", category: "audio", rating: 4.4, reviewCount: 745, description: "Waterproof portable Bluetooth speaker.", variants: [v("speaker-teal", "teal", "portable", 5900, 7), v("speaker-black", "black", "portable", 5900, 3)] },
  { id: "soundbar", name: "Cinema Soundbar", brand: "Tidal", category: "audio", rating: 4.2, reviewCount: 318, description: "Dolby Atmos soundbar with wireless subwoofer.", variants: [v("soundbar-black", "black", "3.1 channel", 34900, 2)] },
  { id: "laptop", name: "Everyday Laptop", brand: "Vertex", category: "computers", rating: 4.4, reviewCount: 967, description: "A lightweight 13-inch laptop.", variants: [v("laptop-silver-256", "silver", "256GB", 79900, 2), v("laptop-gray-512", "gray", "512GB", 99900, 2)] },
  { id: "laptop-pro", name: "Studio Laptop 16", brand: "Vertex", category: "computers", rating: 4.8, reviewCount: 412, description: "A 16-inch creator laptop with a dedicated GPU.", variants: [v("laptop-pro-space-1tb", "space", "1TB", 229900, 1), v("laptop-pro-silver-1tb", "silver", "1TB", 229900, 2)] },
  { id: "tablet", name: "Canvas Tablet", brand: "Orbit", category: "computers", rating: 4.5, reviewCount: 1520, description: "An 11-inch tablet with stylus support.", variants: [v("tablet-gray-128", "gray", "128GB", 44900, 5), v("tablet-pink-128", "pink", "128GB", 44900, 3)] },
  { id: "monitor", name: "Clarity 27 Monitor", brand: "Vertex", category: "computers", rating: 4.3, reviewCount: 604, description: "27-inch 4K USB-C monitor.", variants: [v("monitor-black-27", "black", "27-inch", 39900, 4)] },
  { id: "keyboard", name: "Clack Mechanical Keyboard", brand: "Keystone", category: "accessories", rating: 4.6, reviewCount: 1893, description: "Hot-swappable wireless mechanical keyboard.", variants: [v("keyboard-white-brown", "white", "brown switches", 11900, 6), v("keyboard-black-red", "black", "red switches", 11900, 4)] },
  { id: "mouse", name: "Glide Wireless Mouse", brand: "Keystone", category: "accessories", rating: 4.2, reviewCount: 2764, description: "Ergonomic rechargeable mouse.", variants: [v("mouse-black", "black", "wireless", 4900, 15), v("mouse-white", "white", "wireless", 4900, 11)] },
  { id: "charger", name: "USB-C Charger", brand: "Volt", category: "accessories", rating: 4.7, reviewCount: 4410, description: "A compact 30W charging adapter.", variants: [v("charger-white", "white", "30W", 2500, 10)] },
  { id: "power-bank", name: "Volt Power Bank", brand: "Volt", category: "accessories", rating: 4.4, reviewCount: 1377, description: "10,000mAh power bank with fast charging.", variants: [v("power-bank-black", "black", "10000mAh", 3900, 9), v("power-bank-white", "white", "10000mAh", 3900, 0)] },
  { id: "cable", name: "Braided USB-C Cable", brand: "Volt", category: "accessories", rating: 4.8, reviewCount: 5220, description: "2 metre braided 100W cable.", variants: [v("cable-black-2m", "black", "2m", 1900, 25)] },
  { id: "phone-case", name: "Armor Phone Case", brand: "Shell", category: "accessories", rating: 4.0, reviewCount: 980, description: "Drop-tested case for Pocket Phone.", variants: [v("phone-case-clear", "clear", "Pocket Phone", 2900, 14), v("phone-case-black", "black", "Pocket Phone", 2900, 8)] },
  { id: "watch", name: "Pulse Smartwatch", brand: "Nimbus", category: "wearables", rating: 4.3, reviewCount: 1105, description: "Health tracking smartwatch with GPS.", variants: [v("watch-black-41", "black", "41mm", 24900, 5), v("watch-silver-45", "silver", "45mm", 27900, 3)] },
  { id: "fitness-band", name: "Stride Fitness Band", brand: "Orbit", category: "wearables", rating: 3.9, reviewCount: 689, description: "Slim step and sleep tracker.", variants: [v("fitness-band-black", "black", "standard", 6900, 10)] },
  { id: "camera", name: "Snap Mirrorless Camera", brand: "Lumen", category: "cameras", rating: 4.7, reviewCount: 287, description: "24MP mirrorless camera with kit lens.", variants: [v("camera-black-kit", "black", "kit lens", 89900, 2)] },
  { id: "action-cam", name: "Trail Action Camera", brand: "Lumen", category: "cameras", rating: 4.4, reviewCount: 822, description: "4K waterproof action camera.", variants: [v("action-cam-black", "black", "4K", 29900, 4)] },
  { id: "console", name: "Arcade Game Console", brand: "Pixel", category: "gaming", rating: 4.8, reviewCount: 3390, description: "Home console with 1TB storage.", variants: [v("console-white-1tb", "white", "1TB", 49900, 3), v("console-black-1tb", "black", "1TB", 49900, 0)] },
  { id: "controller", name: "Arcade Controller", brand: "Pixel", category: "gaming", rating: 4.5, reviewCount: 1998, description: "Wireless controller with haptic triggers.", variants: [v("controller-white", "white", "wireless", 6900, 9), v("controller-red", "red", "wireless", 7400, 5)] },
  { id: "smart-bulb", name: "Glow Smart Bulb 4-pack", brand: "Halo", category: "smart home", rating: 4.1, reviewCount: 1432, description: "Colour smart bulbs that work with voice assistants.", variants: [v("smart-bulb-4pack", "multicolor", "4-pack", 4900, 20)] },
];

export interface CartLine { variantId: string; name: string; quantity: number; unitPriceCents: number }
export interface Checkout { id: string; items: CartLine[]; totalCents: number; currency: string }
export interface Order extends Checkout { orderId: string; status: "placed" }
export interface ShopState {
  query: string;
  selectedProductId: string | null;
  cart: CartLine[];
  checkout: Checkout | null;
  orders: Order[];
  remaining: Record<string, number>;
}

export function initialShopState(): ShopState {
  return { query: "", selectedProductId: null, cart: [], checkout: null, orders: [], remaining: Object.fromEntries(products.flatMap((product) => product.variants.map((variant) => [variant.id, variant.stock]))) };
}

export function matchingProducts(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return products.filter((product) => words.every((word) => `${product.name} ${product.brand} ${product.category} ${product.description} ${product.variants.map((variant) => `${variant.color} ${variant.option}`).join(" ")}`.toLowerCase().includes(word)));
}

export function totalCents(cart: CartLine[]) {
  return cart.reduce((total, line) => total + line.unitPriceCents * line.quantity, 0);
}

export function changeCart(state: ShopState, variantId: string, rawQuantity: string, additive: boolean): ShopState {
  if (!/^\d+$/.test(rawQuantity) || !Number.isSafeInteger(Number(rawQuantity))) throw new Error("Quantity must be a whole number.");
  const quantity = Number(rawQuantity);
  if (additive && quantity === 0) throw new Error("Add at least one item.");
  const product = products.find((candidate) => candidate.variants.some((variant) => variant.id === variantId));
  const variant = product?.variants.find((candidate) => candidate.id === variantId);
  if (!product || !variant) throw new Error("Unknown variant.");
  const existing = state.cart.find((line) => line.variantId === variantId);
  if (!additive && !existing) throw new Error("Variant is not in the cart.");
  const nextQuantity = quantity + (additive ? existing?.quantity ?? 0 : 0);
  if (nextQuantity > state.remaining[variantId]) throw new Error("Not enough stock.");
  const cart = state.cart.filter((line) => line.variantId !== variantId);
  if (nextQuantity) cart.push({ variantId, name: `${product.name} / ${variant.color} / ${variant.option}`, quantity: nextQuantity, unitPriceCents: variant.priceCents });
  return { ...state, cart, checkout: null };
}

export function prepareCheckout(state: ShopState): ShopState {
  if (!state.cart.length) throw new Error("The cart is empty.");
  return { ...state, checkout: { id: crypto.randomUUID(), items: state.cart.map((line) => ({ ...line })), totalCents: totalCents(state.cart), currency: "USD" } };
}

export function placeOrder(state: ShopState, checkoutId: string): { state: ShopState; order: Order } {
  const existing = state.orders.find((order) => order.id === checkoutId);
  if (existing) return { state, order: existing };
  if (!state.checkout || state.checkout.id !== checkoutId) throw new Error("Checkout is missing or stale. Prepare checkout again.");
  const remaining = { ...state.remaining };
  for (const line of state.checkout.items) {
    if (remaining[line.variantId] < line.quantity) throw new Error("Stock changed. Review the cart.");
    remaining[line.variantId] -= line.quantity;
  }
  const order: Order = { ...state.checkout, orderId: crypto.randomUUID(), status: "placed" };
  return { state: { ...state, cart: [], checkout: null, remaining, orders: [...state.orders, order] }, order };
}
