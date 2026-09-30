import { useState, type ReactNode } from "react";
import { announcements, colorHex, footerColumns, navigation, productHue, trustPoints } from "./content";
import type { products } from "./model";

type Product = (typeof products)[number];
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const paths: Record<string, string> = {
  search: "M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.8 4.8-1.4 1.4-4.8-4.8A7.5 7.5 0 1 1 10.5 3Zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z",
  cart: "M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.4L21 8H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z",
  heart: "M12 20s-7-4.4-9-8.6C1.6 8.4 3.5 5 6.8 5c2 0 3.4 1.1 4.2 2.3h2C13.8 6.1 15.2 5 17.2 5c3.3 0 5.2 3.4 3.8 6.4C19 15.6 12 20 12 20Z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c0-4 3.6-6 8-6s8 2 8 6",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  truck: "M2 6h12v9H2zM14 9h4l3 3v3h-7M6 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  shield: "M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6l-8-3Zm-3 9 2 2 4-4",
  refresh: "M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15m0 5v-5h5",
  chat: "M4 5h16v11H8l-4 4V5Zm4 5h8M8 13h5",
  chevron: "m9 6 6 6-6 6",
  menu: "M4 6h16M4 12h16M4 18h16",
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3Z",
  gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7s-1-4-4-4-3 4 0 4m4 0s1-4 4-4 3 4 0 4",
  phone: "M7 3h10v18H7zM11 18h2",
  mail: "M3 5h18v14H3zm0 0 9 7 9-7",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-9 9h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z",
};

export function Icon({ name, size = 20, label }: { name: keyof typeof paths | string; size?: number; label?: string }) {
  return <svg className={`shop-icon shop-icon--${name}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden={label ? undefined : true} role={label ? "img" : undefined} aria-label={label} focusable="false"><path d={paths[name]} /></svg>;
}

export function Stars({ rating, count }: { rating: number; count?: number }) {
  return <span className="shop-stars" aria-label={`Rated ${rating} out of 5${count !== undefined ? ` from ${count.toLocaleString()} reviews` : ""}`} data-rating={rating}>
    {[1, 2, 3, 4, 5].map((index) => <svg key={index} className={`shop-star ${rating >= index ? "shop-star--full" : rating >= index - 0.5 ? "shop-star--half" : "shop-star--empty"}`} width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      <defs><linearGradient id={`half-${index}`}><stop offset="50%" stopColor="currentColor" /><stop offset="50%" stopColor="transparent" /></linearGradient></defs>
      <path d={paths.star} fill={rating >= index ? "currentColor" : rating >= index - 0.5 ? `url(#half-${index})` : "none"} stroke="currentColor" strokeWidth="1.5" />
    </svg>)}
    {count !== undefined && <span className="shop-stars__count">({count.toLocaleString()})</span>}
  </span>;
}

export function ProductArt({ product, color, size = 220, angle = 0 }: { product: Product; color?: string; size?: number; angle?: number }) {
  const hue = productHue(product) + angle * 12;
  const fill = colorHex[color ?? product.variants[0].color] ?? "#888";
  const id = `art-${product.id}-${color ?? "d"}-${angle}-${size}`;
  return <svg className="shop-art" width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={`${product.name} product image${angle ? ` view ${angle + 1}` : ""}`}>
    <defs>
      <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={`hsl(${hue} 70% 95%)`} /><stop offset="100%" stopColor={`hsl(${hue + 30} 60% 85%)`} /></linearGradient>
      <radialGradient id={`${id}-shine`} cx="0.3" cy="0.25" r="0.8"><stop offset="0%" stopColor="#fff" stopOpacity="0.7" /><stop offset="100%" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="6" floodOpacity="0.18" /></filter>
    </defs>
    <rect width="200" height="200" rx="16" fill={`url(#${id}-bg)`} />
    <g filter={`url(#${id}-shadow)`} transform={`rotate(${angle * 8} 100 100)`}>
      {product.category === "phones" && <><rect x="65" y="30" width="70" height="140" rx="14" fill={fill} /><rect x="71" y="40" width="58" height="116" rx="6" fill={`hsl(${hue} 50% 30%)`} /></>}
      {product.category === "audio" && <><path d="M50 110a50 50 0 0 1 100 0" stroke={fill} strokeWidth="12" fill="none" /><rect x="40" y="100" width="28" height="50" rx="10" fill={fill} /><rect x="132" y="100" width="28" height="50" rx="10" fill={fill} /></>}
      {product.category === "computers" && <><rect x="40" y="50" width="120" height="80" rx="6" fill={fill} /><rect x="47" y="57" width="106" height="66" rx="3" fill={`hsl(${hue} 50% 30%)`} /><rect x="28" y="132" width="144" height="10" rx="4" fill={fill} /></>}
      {product.category === "accessories" && <><rect x="60" y="60" width="80" height="80" rx="18" fill={fill} /><circle cx="100" cy="100" r="18" fill={`hsl(${hue} 50% 40%)`} /></>}
      {product.category === "wearables" && <><rect x="80" y="30" width="40" height="140" rx="12" fill={`hsl(${hue} 30% 40%)`} /><rect x="65" y="65" width="70" height="70" rx="18" fill={fill} /></>}
      {product.category === "cameras" && <><rect x="40" y="65" width="120" height="80" rx="10" fill={fill} /><circle cx="100" cy="105" r="28" fill={`hsl(${hue} 40% 25%)`} /><circle cx="100" cy="105" r="16" fill={`hsl(${hue} 60% 50%)`} /></>}
      {product.category === "gaming" && <><path d="M45 90q55-30 110 0l10 45q-10 20-30 0H65q-20 20-30 0Z" fill={fill} /><circle cx="130" cy="105" r="6" fill={`hsl(${hue} 70% 50%)`} /></>}
      {product.category === "smart home" && <><circle cx="100" cy="85" r="40" fill={fill} /><rect x="85" y="120" width="30" height="30" rx="4" fill={`hsl(${hue} 20% 60%)`} /></>}
    </g>
    <rect width="200" height="200" rx="16" fill={`url(#${id}-shine)`} />
  </svg>;
}

export function AnnouncementBar() {
  const [index, setIndex] = useState(0);
  return <div className="shop-announce" role="region" aria-label="Store announcements" data-analytics-region="announcement-bar">
    <button className="shop-announce__nav" aria-label="Previous announcement" onClick={() => setIndex((index + announcements.length - 1) % announcements.length)}>‹</button>
    <ul className="shop-announce__list">{announcements.map((text, position) => <li key={text} className={`shop-announce__item${position === index ? " is-active" : ""}`} aria-hidden={position !== index}><Icon name="gift" size={14} /> <span>{text}</span> <a href="#terms" className="shop-announce__link">Details</a></li>)}</ul>
    <button className="shop-announce__nav" aria-label="Next announcement" onClick={() => setIndex((index + 1) % announcements.length)}>›</button>
  </div>;
}

export function UtilityBar() {
  return <div className="shop-utility" data-analytics-region="utility-bar">
    <ul className="shop-utility__left">
      <li><a href="#stores"><Icon name="pin" size={14} /> Find a store</a></li>
      <li><a href="#track"><Icon name="truck" size={14} /> Track order</a></li>
      <li><a href="#help"><Icon name="chat" size={14} /> Help</a></li>
      <li><a href="#business">For business</a></li>
      <li><a href="#gift-cards">Gift cards</a></li>
    </ul>
    <ul className="shop-utility__right">
      <li><label className="shop-utility__select"><Icon name="globe" size={14} /><span className="shop-sr">Region</span><select defaultValue="us" aria-label="Region"><option value="us">United States</option><option value="ca">Canada (sandbox)</option><option value="uk">United Kingdom (sandbox)</option><option value="in">India (sandbox)</option></select></label></li>
      <li><label className="shop-utility__select"><span className="shop-sr">Currency</span><select defaultValue="usd" aria-label="Currency"><option value="usd">USD $</option></select></label></li>
      <li><a href="#app"><Icon name="phone" size={14} /> Get the app</a></li>
    </ul>
  </div>;
}

export function Header({ query, onQuery, onSearch, onCategory, cartCount, cartTotal }: { query: string; onQuery: (value: string) => void; onSearch: () => void; onCategory: (category: string) => void; cartCount: number; cartTotal: string }) {
  const [focused, setFocused] = useState(false);
  const suggestions = ["headphones", "laptop", "usb-c charger", "phone case", "smartwatch", "gaming console"].filter((term) => term.includes(query.toLowerCase()));
  return <header className="shop-header" data-analytics-region="header">
    <button className="shop-header__menu" aria-label="Open menu"><Icon name="menu" /></button>
    <a className="shop-logo" href="/store" aria-label="Sandbox Store home">
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="9" fill="#1b5cff" /><path d="M10 24c2 2 5 3 8 3 5 0 8-2 8-5.5S22 17 18 16s-7-2-7-5 3-4 6-4c2.5 0 5 1 6 2" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /></svg>
      <span className="shop-logo__text">Sandbox<strong>Store</strong></span>
    </a>
    <form className="shop-search" role="search" onSubmit={(event) => { event.preventDefault(); onSearch(); }}>
      <label className="shop-search__scope"><span className="shop-sr">Department</span><select aria-label="Search department" defaultValue="all" onChange={(event) => event.target.value !== "all" && onCategory(event.target.value)}>
        <option value="all">All departments</option>{navigation.slice(0, -1).map((item) => <option key={item.label} value={item.label.toLowerCase()}>{item.label}</option>)}
      </select></label>
      <label className="shop-search__field"><span className="shop-sr">Search products</span>
        <input type="search" name="q" autoComplete="off" placeholder="Search phones, laptops, headphones and more" value={query} onChange={(event) => onQuery(event.target.value)} onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 150)} aria-autocomplete="list" aria-controls="shop-search-suggestions" aria-expanded={focused && suggestions.length > 0} />
      </label>
      <button className="shop-search__submit" type="submit" aria-label="Search"><Icon name="search" /></button>
      <ul id="shop-search-suggestions" className={`shop-search__suggestions${focused && suggestions.length ? " is-open" : ""}`} role="listbox">
        {suggestions.map((term) => <li key={term} role="option" aria-selected="false"><button type="button" onMouseDown={() => { onQuery(term); }}><Icon name="search" size={14} /> {term}</button></li>)}
      </ul>
    </form>
    <nav className="shop-header__actions" aria-label="Account">
      <a href="#account" className="shop-header__action"><Icon name="user" /><span><small>Hello, guest</small>Account &amp; lists</span></a>
      <a href="#orders" className="shop-header__action"><span><small>Returns</small>&amp; orders</span></a>
      <a href="#wishlist" className="shop-header__action"><Icon name="heart" /><span className="shop-sr">Wishlist</span></a>
      <a href="#cart" className="shop-header__action shop-header__cart"><Icon name="cart" /><span className="shop-badge" aria-label={`${cartCount} items in cart`}>{cartCount}</span><span><small>Cart</small>{cartTotal}</span></a>
    </nav>
  </header>;
}

export function MegaNav({ onCategory }: { onCategory: (term: string) => void }) {
  return <nav className="shop-nav" aria-label="Departments" data-analytics-region="mega-nav">
    <ul className="shop-nav__list">{navigation.map((item) => <li key={item.label} className="shop-nav__item" data-nav-id={slug(item.label)}>
      <button className="shop-nav__trigger" aria-haspopup="true" onClick={() => onCategory(item.label === "Deals" ? "" : item.label.toLowerCase())}>{item.label} <Icon name="chevron" size={12} /></button>
      <div className="shop-nav__panel" role="menu">
        {item.columns.map((column) => <div className="shop-nav__column" key={column.title}>
          <h4 className="shop-nav__heading">{column.title}</h4>
          <ul>{column.links.map((link) => <li key={link} role="none"><a role="menuitem" href={`#${slug(item.label)}/${slug(link)}`} data-analytics-id={`nav-${slug(item.label)}-${slug(link)}`}>{link}</a></li>)}</ul>
        </div>)}
        <aside className="shop-nav__promo"><strong>{item.label} week</strong><p>Up to 20% off selected {item.label.toLowerCase()}. Sandbox pricing only.</p><a href="#deals">Shop the deal <Icon name="chevron" size={12} /></a></aside>
      </div>
    </li>)}</ul>
  </nav>;
}

export function Hero({ onCategory }: { onCategory: (term: string) => void }) {
  return <section className="shop-hero" aria-label="Featured promotions">
    <div className="shop-hero__main">
      <p className="shop-eyebrow">Autumn tech event</p>
      <h2>Upgrade everything. Pay nothing real.</h2>
      <p>Phones, laptops and audio from the brands you love — all simulated, all in stock-ish.</p>
      <div className="shop-hero__ctas"><button className="shop-btn shop-btn--primary" onClick={() => onCategory("phones")}>Shop phones</button><button className="shop-btn shop-btn--ghost" onClick={() => onCategory("audio")}>Explore audio</button></div>
      <ol className="shop-hero__dots" aria-label="Slides">{[1, 2, 3, 4].map((slide) => <li key={slide}><button aria-label={`Show slide ${slide}`} className={slide === 1 ? "is-active" : ""} /></li>)}</ol>
    </div>
    <div className="shop-hero__tiles">
      {[{ title: "Laptops for every desk", term: "computers" }, { title: "Wearables that keep up", term: "wearables" }, { title: "Level up your gaming", term: "gaming" }].map((tile) => <button key={tile.term} className={`shop-hero__tile shop-hero__tile--${tile.term}`} onClick={() => onCategory(tile.term)}><strong>{tile.title}</strong><span>Shop now <Icon name="chevron" size={12} /></span></button>)}
    </div>
  </section>;
}

export function TrustRow() {
  const icons = ["truck", "refresh", "shield", "chat"];
  return <ul className="shop-trust" aria-label="Store benefits">{trustPoints.map((point, index) => <li key={point.title} className="shop-trust__item"><Icon name={icons[index]} size={28} /><div><strong>{point.title}</strong><span>{point.text}</span></div></li>)}</ul>;
}

export function Section({ title, children, action, className = "" }: { title: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return <section className={`shop-section ${className}`} aria-labelledby={`section-${slug(title)}`}>
    <div className="shop-section__head"><h2 id={`section-${slug(title)}`}>{title}</h2>{action}</div>
    {children}
  </section>;
}

export function Newsletter() {
  const [done, setDone] = useState(false);
  return <section className="shop-newsletter" aria-label="Newsletter">
    <div><h2><Icon name="mail" /> Get sandbox deals first</h2><p>Weekly offers, new arrivals and buying guides. We never send anything — it's a sandbox.</p></div>
    {done ? <p role="status">Thanks! (Nothing was sent.)</p> : <form onSubmit={(event) => { event.preventDefault(); setDone(true); }}>
      <label><span className="shop-sr">Email address</span><input type="email" placeholder="you@example.com" required /></label>
      <label className="shop-newsletter__consent"><input type="checkbox" required /> I agree to receive pretend marketing emails</label>
      <button className="shop-btn shop-btn--primary">Subscribe</button>
    </form>}
  </section>;
}

export function Footer() {
  return <footer className="shop-footer" data-analytics-region="footer">
    <div className="shop-footer__columns">{footerColumns.map((column) => <div key={column.title} className="shop-footer__column">
      <h3>{column.title}</h3><ul>{column.links.map((link) => <li key={link}><a href={`#${slug(link)}`}>{link}</a></li>)}</ul>
    </div>)}
      <div className="shop-footer__column shop-footer__apps"><h3>Shop on the go</h3>
        <a href="#ios" className="shop-store-badge">Download on the<strong>App Store</strong></a>
        <a href="#android" className="shop-store-badge">Get it on<strong>Google Play</strong></a>
        <h3>Follow us</h3>
        <ul className="shop-social">{["Instagram", "YouTube", "TikTok", "X", "Facebook", "Pinterest"].map((network) => <li key={network}><a href={`#${slug(network)}`} aria-label={network}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /><text x="12" y="16" textAnchor="middle" fontSize="10" fill="#fff">{network[0]}</text></svg></a></li>)}</ul>
      </div>
    </div>
    <div className="shop-footer__payments" aria-label="Accepted payment methods">{["Visa", "Mastercard", "Amex", "Discover", "PayPal", "Apple Pay", "Google Pay", "Klarna", "Sandbox Pay"].map((method) => <span key={method} className="shop-pay-chip">{method}</span>)}</div>
    <div className="shop-footer__legal">
      <p>© 2026 Sandbox Store, Inc. All products, prices and orders on this site are fictional. No real payment or shipment occurs.</p>
      <ul>{["Terms of use", "Privacy policy", "Cookie preferences", "Do not sell my information", "Accessibility statement", "Site map", "Interest-based ads"].map((link) => <li key={link}><a href={`#${slug(link)}`}>{link}</a></li>)}</ul>
      <p id="terms" className="shop-footer__fine">*Promotional codes are illustrative and cannot be applied in the sandbox. Ratings and reviews are generated sample content. Stock levels reset when the page reloads.</p>
    </div>
  </footer>;
}

export function CookieBanner() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return <div className="shop-cookies" role="dialog" aria-label="Cookie consent" aria-modal="false">
    <p><strong>We value your privacy.</strong> We use pretend cookies to personalise pretend content and measure pretend ads. See our <a href="#cookie-preferences">cookie policy</a>.</p>
    <fieldset className="shop-cookies__prefs"><legend className="shop-sr">Cookie categories</legend>
      {["Strictly necessary", "Performance", "Functional", "Targeting"].map((kind, index) => <label key={kind}><input type="checkbox" defaultChecked={index < 2} disabled={index === 0} /> {kind}</label>)}
    </fieldset>
    <div className="shop-cookies__actions"><button className="shop-btn shop-btn--ghost" onClick={() => setOpen(false)}>Reject all</button><button className="shop-btn shop-btn--ghost" onClick={() => setOpen(false)}>Save preferences</button><button className="shop-btn shop-btn--primary" onClick={() => setOpen(false)}>Accept all</button></div>
  </div>;
}

export function ChatBubble() {
  const [open, setOpen] = useState(false);
  return <div className={`shop-chat${open ? " is-open" : ""}`}>
    {open && <div className="shop-chat__panel" role="dialog" aria-label="Live chat">
      <header><strong>Sandbox support</strong><button aria-label="Close chat" onClick={() => setOpen(false)}>×</button></header>
      <ol className="shop-chat__log"><li className="shop-chat__msg shop-chat__msg--agent">Hi! I'm a pretend assistant. How can I help today?</li></ol>
      <form onSubmit={(event) => event.preventDefault()}><label><span className="shop-sr">Message</span><input placeholder="Type a message…" /></label><button className="shop-btn shop-btn--primary">Send</button></form>
    </div>}
    <button className="shop-chat__toggle" aria-label={open ? "Close chat" : "Chat with us"} onClick={() => setOpen(!open)}><Icon name="chat" size={24} /></button>
  </div>;
}
