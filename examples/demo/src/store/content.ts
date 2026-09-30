// Presentational storefront content. Deliberately NOT exposed through agent state:
// it is the kind of marketing/navigation noise a real store renders, which a
// DOM-scraping agent has to read through and an AIP agent never sees.
import { products } from "./model";

type Product = (typeof products)[number];

export const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const announcements = [
  "Free standard shipping on every sandbox order — no minimum",
  "Members save an extra 10% this weekend with code SANDBOX10*",
  "Holiday returns extended: return until January 31",
  "New: Studio Laptop 16 now in stock at select sandbox stores",
];

export const colorHex: Record<string, string> = {
  black: "#1f2023", white: "#f4f4f2", blue: "#2f6fd6", silver: "#c9ccd1", gray: "#7b7f86", graphite: "#43464b",
  gold: "#d4b26a", red: "#d23b3b", teal: "#1f9e95", pink: "#ef9fbf", space: "#2b2d33", clear: "#e7f2f7", multicolor: "#b36ae2",
};

const hues: Record<string, number> = { phones: 220, audio: 280, computers: 200, accessories: 30, wearables: 150, cameras: 10, gaming: 330, "smart home": 50 };
export const productHue = (product: Product) => hues[product.category] ?? 0;

function seed(text: string) {
  let hash = 0;
  for (const character of text) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return hash;
}

export function compareAtCents(product: Product) {
  const base = Math.min(...product.variants.map((variant) => variant.priceCents));
  return seed(product.id) % 3 === 0 ? Math.round(base * 1.2 / 100) * 100 - 1 : null;
}

export function badges(product: Product) {
  const list: string[] = [];
  if (compareAtCents(product)) list.push("Sale");
  if (product.reviewCount > 3000) list.push("Best seller");
  if (product.rating >= 4.7) list.push("Top rated");
  if (seed(product.id) % 5 === 1) list.push("New");
  if (product.variants.every((variant) => variant.stock === 0)) list.push("Sold out");
  return list;
}

export const navigation = [
  { label: "Phones", columns: [
    { title: "Shop by type", links: ["Flagship phones", "Budget phones", "Foldables", "Refurbished", "Unlocked phones", "5G phones"] },
    { title: "Brands", links: ["Nimbus", "Orbit", "Pixel", "Lumen", "All brands"] },
    { title: "Accessories", links: ["Cases", "Screen protectors", "Chargers", "Cables", "Mounts", "Wallets"] },
  ] },
  { label: "Audio", columns: [
    { title: "Headphones", links: ["Over-ear", "On-ear", "Earbuds", "Noise cancelling", "Sports", "Kids"] },
    { title: "Speakers", links: ["Portable", "Smart speakers", "Soundbars", "Party speakers", "Outdoor"] },
    { title: "Hi-Fi", links: ["Turntables", "Amplifiers", "DACs", "Cables & stands"] },
  ] },
  { label: "Computers", columns: [
    { title: "Laptops", links: ["Everyday", "Creator", "Gaming laptops", "2-in-1", "Chromebooks", "Business"] },
    { title: "Desktops & displays", links: ["Monitors", "All-in-ones", "Mini PCs", "Docks", "Webcams"] },
    { title: "Tablets", links: ["11-inch", "13-inch", "Kids tablets", "Stylus", "Keyboards"] },
  ] },
  { label: "Accessories", columns: [
    { title: "Power", links: ["Chargers", "Power banks", "Wireless chargers", "Cables", "Car chargers"] },
    { title: "Input", links: ["Keyboards", "Mice", "Trackpads", "Game controllers"] },
    { title: "Protection", links: ["Phone cases", "Laptop sleeves", "Tablet covers", "Screen protectors"] },
  ] },
  { label: "Wearables", columns: [
    { title: "Watches", links: ["Smartwatches", "Kids watches", "Watch bands", "Chargers"] },
    { title: "Fitness", links: ["Fitness bands", "Heart-rate monitors", "Smart scales", "Smart rings"] },
  ] },
  { label: "Cameras", columns: [
    { title: "Cameras", links: ["Mirrorless", "Action cameras", "Instant cameras", "Drones", "Camcorders"] },
    { title: "Accessories", links: ["Lenses", "Tripods", "Memory cards", "Bags", "Lighting"] },
  ] },
  { label: "Gaming", columns: [
    { title: "Consoles", links: ["Home consoles", "Handhelds", "VR headsets", "Retro"] },
    { title: "Accessories", links: ["Controllers", "Headsets", "Charging docks", "Storage"] },
    { title: "Games", links: ["New releases", "Pre-orders", "Top sellers", "Digital gift cards"] },
  ] },
  { label: "Smart home", columns: [
    { title: "Lighting", links: ["Smart bulbs", "Light strips", "Smart switches", "Outdoor lighting"] },
    { title: "Security", links: ["Doorbells", "Cameras", "Smart locks", "Sensors"] },
  ] },
  { label: "Deals", columns: [
    { title: "Offers", links: ["Today's deals", "Clearance", "Bundles", "Open box", "Student offers", "Trade-in"] },
  ] },
];

export const footerColumns = [
  { title: "Customer service", links: ["Help centre", "Track an order", "Returns & refunds", "Shipping information", "Contact us", "Product recalls", "Accessibility", "Price match"] },
  { title: "Orders & payment", links: ["Payment options", "Gift cards", "Financing", "Business accounts", "Tax exemption", "Order status", "Invoices"] },
  { title: "Services", links: ["Protection plans", "Repair & setup", "Trade-in", "Recycling", "In-home installation", "Tech support"] },
  { title: "About Sandbox Store", links: ["Our story", "Careers", "Press", "Investors", "Sustainability", "Affiliate program", "Store locator"] },
  { title: "Community", links: ["Blog", "Buying guides", "Reviews program", "Events", "Creators", "Forums"] },
];

export const trustPoints = [
  { title: "Free shipping", text: "On every sandbox order" },
  { title: "30-day returns", text: "Hassle-free, simulated" },
  { title: "2-year warranty", text: "On all electronics" },
  { title: "24/7 support", text: "Chat with a fake human" },
];

const reviewers = ["Alex P.", "Jordan K.", "Sam R.", "Taylor M.", "Morgan L.", "Riley S.", "Casey D.", "Jamie W."];
const reviewTitles = ["Exactly what I needed", "Great value", "Solid build quality", "Would buy again", "Good, not perfect", "Exceeded expectations", "Fast delivery", "Does the job"];
const reviewBodies = [
  "Setup took five minutes and it has worked flawlessly since. Battery life is better than advertised.",
  "Compared with a few alternatives and this one had the best balance of price and features.",
  "Feels premium in the hand. The finish picks up a few fingerprints but nothing a cloth won't fix.",
  "Arrived a day early and well packaged. Customer service answered my question within an hour.",
  "Mostly happy. The companion app could be better, but the hardware itself is excellent.",
  "Bought one for myself and then another as a gift. Both recipients love it.",
];

export function reviews(product: Product) {
  const start = seed(product.id);
  return Array.from({ length: 6 }, (_, index) => {
    const n = start + index * 7;
    return {
      id: `${product.id}-review-${index}`,
      author: reviewers[n % reviewers.length],
      title: reviewTitles[(n >> 3) % reviewTitles.length],
      body: reviewBodies[(n >> 5) % reviewBodies.length],
      stars: Math.max(2, 5 - ((n >> 2) % 3 === 0 ? (n % 3) : 0)),
      date: `2026-0${1 + (n % 8)}-${String(1 + (n % 27)).padStart(2, "0")}`,
      helpful: n % 120,
      verified: n % 4 !== 0,
    };
  });
}

export function ratingHistogram(product: Product) {
  const five = Math.round(product.reviewCount * (product.rating - 3) / 2 * 0.8);
  const four = Math.round((product.reviewCount - five) * 0.6);
  const three = Math.round((product.reviewCount - five - four) * 0.5);
  const two = Math.round((product.reviewCount - five - four - three) * 0.5);
  return [five, four, three, two, product.reviewCount - five - four - three - two];
}

export function specifications(product: Product) {
  return [
    ["Brand", product.brand], ["Model", `${product.brand.toUpperCase()}-${seed(product.id) % 9000 + 1000}`], ["Category", product.category],
    ["Colours", [...new Set(product.variants.map((variant) => variant.color))].join(", ")],
    ["Options", product.variants.map((variant) => variant.option).join(", ")],
    ["Weight", `${(seed(product.id) % 1800 + 40)} g`], ["Dimensions", `${seed(product.id) % 30 + 5} × ${seed(product.name) % 20 + 4} × ${seed(product.brand) % 5 + 1} cm`],
    ["Connectivity", "Bluetooth 5.3, USB-C"], ["Warranty", "2 years (simulated)"], ["In the box", "Device, USB-C cable, quick start guide"],
    ["Country of origin", "Sandboxia"], ["UPC", String(seed(product.id + product.brand)).padStart(12, "0")],
  ];
}

export const questions = [
  { q: "Does this ship internationally?", a: "Sandbox orders ship nowhere — everything is simulated." },
  { q: "Is there a student discount?", a: "Student pricing is shown at checkout for verified accounts (not in the sandbox)." },
  { q: "What is the return window?", a: "30 days from delivery, extended to January 31 for holiday purchases." },
  { q: "Does it come with a charger?", a: "A USB-C cable is included; power adapters are sold separately." },
];

export function related(product: Product, count = 6) {
  const same = products.filter((candidate) => candidate.id !== product.id && candidate.category === product.category);
  const others = products.filter((candidate) => candidate.id !== product.id && candidate.category !== product.category);
  return [...same, ...others].slice(0, count);
}
