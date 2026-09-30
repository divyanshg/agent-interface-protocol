import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useAgentAction, useAgentState } from "agent-interface-protocol/react";
import { addToCartAction, placeOrderAction, prepareCheckoutAction, searchProductsAction, updateCartAction, viewProductAction } from "./actions";
import { AnnouncementBar, ChatBubble, CookieBanner, Footer, Header, Hero, Icon, MegaNav, Newsletter, ProductArt, Section, Stars, TrustRow, UtilityBar } from "./chrome";
import { badges, colorHex, compareAtCents, money, questions, ratingHistogram, related, reviews, specifications } from "./content";
import { changeCart, initialShopState, matchingProducts, placeOrder, prepareCheckout, products, totalCents, type ShopState } from "./model";

type Product = (typeof products)[number];
const sorters: Record<string, (a: Product, b: Product) => number> = {
  featured: () => 0,
  "price-asc": (a, b) => a.variants[0].priceCents - b.variants[0].priceCents,
  "price-desc": (a, b) => b.variants[0].priceCents - a.variants[0].priceCents,
  rating: (a, b) => b.rating - a.rating,
  reviews: (a, b) => b.reviewCount - a.reviewCount,
};
const fromPrice = (product: Product) => Math.min(...product.variants.map((variant) => variant.priceCents));

export function Store() {
  const [state, setState] = useState(initialShopState);
  const current = useRef(state);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  // Purely presentational UI state; not part of the agent-visible store state.
  const [sort, setSort] = useState("featured");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [tab, setTab] = useState("overview");
  const [galleryColor, setGalleryColor] = useState<string>();
  const [promo, setPromo] = useState("");
  const catalog = products.map((product) => ({ ...product, variants: product.variants.map((variant) => ({ ...variant, stock: state.remaining[variant.id] })) }));
  useAgentState("store", { ...state, catalog, visibleProductIds: matchingProducts(state.query).map((product) => product.id), currency: "USD", cartTotalCents: totalCents(state.cart), shippingCents: 0, taxCents: 0, simulated: true, loginRequired: false });
  useAgentState("view", "store");

  function commit(next: ShopState) {
    current.current = next;
    flushSync(() => setState(next));
  }
  const search = useAgentAction<{ query: string }>(searchProductsAction, ({ query }) => {
    commit({ ...current.current, query });
    setQuery(query);
    return { productIds: matchingProducts(query).map((product) => product.id) };
  });
  const view = useAgentAction<{ productId: string }>(viewProductAction, ({ productId }) => {
    const product = products.find((candidate) => candidate.id === productId);
    if (!product) throw new Error("Unknown product.");
    commit({ ...current.current, selectedProductId: productId });
    setRecent((ids) => [productId, ...ids.filter((id) => id !== productId)].slice(0, 8));
    setGalleryColor(undefined);
    return { ...product, variants: product.variants.map((variant) => ({ ...variant, stock: current.current.remaining[variant.id] })) };
  });
  const add = useAgentAction<{ variantId: string; quantity: string }>(addToCartAction, ({ variantId, quantity }) => {
    commit(changeCart(current.current, variantId, quantity, true));
    return { cart: current.current.cart, totalCents: totalCents(current.current.cart) };
  });
  const update = useAgentAction<{ variantId: string; quantity: string }>(updateCartAction, ({ variantId, quantity }) => {
    commit(changeCart(current.current, variantId, quantity, false));
    return { cart: current.current.cart, totalCents: totalCents(current.current.cart) };
  });
  const prepare = useAgentAction(prepareCheckoutAction, () => {
    commit(prepareCheckout(current.current));
    return current.current.checkout;
  });
  const order = useAgentAction<{ checkoutId: string }>(placeOrderAction, ({ checkoutId }) => {
    const result = placeOrder(current.current, checkoutId);
    commit(result.state);
    return result.order;
  });

  function run(operation: () => unknown, success: string) {
    try { operation(); setError(""); setMessage(success); }
    catch (failure) { setMessage(""); setError(failure instanceof Error ? failure.message : String(failure)); }
  }
  const find = (term: string) => run(() => search({ query: term }), term ? `Showing results for “${term}”.` : "Showing all products.");
  const toggleWish = (id: string) => setWishlist((ids) => ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]);
  const quickAdd = (product: Product) => {
    const variant = product.variants.find((candidate) => state.remaining[candidate.id] > 0);
    if (variant) run(() => add({ variantId: variant.id, quantity: "1" }), `Added ${product.name} to cart.`);
  };

  const visible = [...matchingProducts(state.query)].sort(sorters[sort]);
  const selected = catalog.find((product) => product.id === state.selectedProductId);
  const cartCount = state.cart.reduce((sum, line) => sum + line.quantity, 0);
  const facets = (pick: (product: Product) => string[]) => Object.entries(products.flatMap((product) => [...new Set(pick(product))]).reduce<Record<string, number>>((counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }), {}));
  const productById = (id: string) => products.find((product) => product.id === id)!;

  const card = (product: Product, compact = false) => {
    const stock = product.variants.reduce((sum, variant) => sum + state.remaining[variant.id], 0);
    const compare = compareAtCents(product);
    return <article key={product.id} className={`shop-card${compact ? " shop-card--compact" : ""}${stock === 0 ? " is-soldout" : ""}`} data-product-id={product.id} data-analytics-id={`card-${product.id}`} data-category={product.category} data-brand={product.brand}>
      <div className="shop-card__media">
        <ProductArt product={product} size={compact ? 140 : 200} />
        <ul className="shop-card__badges">{badges(product).map((badge) => <li key={badge} className={`shop-tag shop-tag--${badge.toLowerCase().replace(/\s/g, "-")}`}>{badge}</li>)}</ul>
        <button className={`shop-card__wish${wishlist.includes(product.id) ? " is-active" : ""}`} aria-pressed={wishlist.includes(product.id)} aria-label={`${wishlist.includes(product.id) ? "Remove" : "Save"} ${product.name} ${wishlist.includes(product.id) ? "from" : "to"} wishlist`} onClick={() => toggleWish(product.id)}><Icon name="heart" size={18} /></button>
      </div>
      <div className="shop-card__body">
        <p className="shop-card__brand">{product.brand}</p>
        <h3 className="shop-card__title"><a href={`#product/${product.id}`} onClick={(event) => { event.preventDefault(); run(() => view({ productId: product.id }), "Product selected."); }}>{product.name}</a></h3>
        <Stars rating={product.rating} count={product.reviewCount} />
        <p className="shop-card__price"><span className="shop-price">From {money(fromPrice(product))}</span>{compare && <s className="shop-price--was" aria-label={`Was ${money(compare)}`}>{money(compare)}</s>}</p>
        {!compact && <>
          <ul className="shop-swatches" aria-label="Available colours">{[...new Set(product.variants.map((variant) => variant.color))].map((color) => <li key={color} className="shop-swatch" style={{ background: colorHex[color] }} title={color}><span className="shop-sr">{color}</span></li>)}</ul>
          <p className="shop-card__meta">{product.description}</p>
          <p className={`shop-stock${stock === 0 ? " shop-stock--out" : stock < 4 ? " shop-stock--low" : ""}`}>{stock === 0 ? "Out of stock" : stock < 4 ? `Only ${stock} left` : "In stock"} · <Icon name="truck" size={14} /> Free delivery Thu</p>
          <label className="shop-card__compare"><input type="checkbox" /> Compare</label>
        </>}
        <div className="shop-card__actions">
          <button className="shop-btn shop-btn--ghost" onClick={() => run(() => view({ productId: product.id }), "Product selected.")}>View {product.name}</button>
          {!compact && <button className="shop-btn shop-btn--primary" disabled={stock === 0} onClick={() => quickAdd(product)}>Quick add {product.name}</button>}
        </div>
      </div>
    </article>;
  };

  return <div className="shop">
    <a className="shop-skip" href="#shop-main">Skip to main content</a>
    <AnnouncementBar />
    <UtilityBar />
    <Header query={query} onQuery={setQuery} onSearch={() => find(query)} onCategory={find} cartCount={cartCount} cartTotal={money(totalCents(state.cart))} />
    <MegaNav onCategory={find} />
    <div className="shop-sandbox-note" role="note">Sandbox shopping store: fake products, USD prices, free shipping, no tax, no real payment or shipment. No login needed. Reloading resets this store, cart and orders. <a href="/control-panel">Approval demo</a></div>
    <div className="shop-toasts" aria-live="polite">
      {error && <p className="shop-toast shop-toast--error" role="alert">{error}</p>}
      {message && <p className="shop-toast" role="status">{message}</p>}
    </div>

    <main id="shop-main" className="shop-main">
      {!state.query && !selected && <><Hero onCategory={find} /><TrustRow /></>}
      <nav className="shop-breadcrumbs" aria-label="Breadcrumb"><ol>
        <li><a href="/store">Home</a></li><li><a href="#electronics">Electronics</a></li>
        {state.query && <li aria-current={selected ? undefined : "page"}>Search: “{state.query}”</li>}
        {selected && <><li><a href={`#${selected.category}`}>{selected.category}</a></li><li aria-current="page">{selected.name}</li></>}
      </ol></nav>

      {selected && <section className="shop-pdp" aria-labelledby="pdp-title">
        <div className="shop-pdp__gallery">
          <div className="shop-pdp__hero"><ProductArt product={selected} color={galleryColor} size={420} /></div>
          <ul className="shop-pdp__thumbs">{[0, 1, 2, 3, 4].map((angle) => <li key={angle}><button aria-label={`Show image ${angle + 1}`}><ProductArt product={selected} color={galleryColor} size={72} angle={angle} /></button></li>)}</ul>
        </div>
        <div className="shop-pdp__info">
          <p className="shop-card__brand"><a href={`#brand/${selected.brand}`}>Visit the {selected.brand} store</a></p>
          <h2 id="pdp-title">{selected.name}</h2>
          <p className="shop-pdp__sku">Model {specifications(selected)[1][1]} · SKU {selected.id.toUpperCase()}</p>
          <Stars rating={selected.rating} count={selected.reviewCount} /> <a href="#reviews" onClick={() => setTab("reviews")}>See all reviews</a> · <a href="#qa" onClick={() => setTab("qa")}>{questions.length} answered questions</a>
          <ul className="shop-card__badges shop-card__badges--inline">{badges(selected).map((badge) => <li key={badge} className="shop-tag">{badge}</li>)}</ul>
          <p className="shop-pdp__price"><span className="shop-price shop-price--lg">From {money(fromPrice(selected))}</span>{compareAtCents(selected) && <s className="shop-price--was">{money(compareAtCents(selected)!)}</s>}</p>
          <p className="shop-pdp__finance">or {money(Math.ceil(fromPrice(selected) / 12))}/mo for 12 months with Sandbox Pay Later. <a href="#financing">Learn more</a></p>
          <p>{selected.description}</p>
          <fieldset className="shop-pdp__colors"><legend>Colour: <strong>{galleryColor ?? selected.variants[0].color}</strong></legend>
            {[...new Set(selected.variants.map((variant) => variant.color))].map((color) => <label key={color} className="shop-swatch shop-swatch--lg" style={{ background: colorHex[color] }}><input type="radio" name="gallery-color" className="shop-sr" checked={(galleryColor ?? selected.variants[0].color) === color} onChange={() => setGalleryColor(color)} /><span className="shop-sr">{color}</span></label>)}
          </fieldset>
          <h3>Choose an option</h3>
          <div className="shop-pdp__variants">{selected.variants.map((variant) => <form key={variant.id} className={`shop-variant${variant.stock === 0 ? " is-soldout" : ""}`} data-variant-id={variant.id} onSubmit={(event) => {
            event.preventDefault();
            const quantity = String(new FormData(event.currentTarget).get("quantity"));
            run(() => add({ variantId: variant.id, quantity }), "Added to cart.");
          }}>
            <span className="shop-swatch" style={{ background: colorHex[variant.color] }} aria-hidden="true" />
            <p className="shop-variant__label"><strong>{variant.color} / {variant.option}</strong><span>{money(variant.priceCents)}</span><span className={`shop-stock${variant.stock === 0 ? " shop-stock--out" : variant.stock < 4 ? " shop-stock--low" : ""}`}>{variant.stock} in stock</span></p>
            <label className="shop-qty">Quantity for {variant.id} <input name="quantity" type="number" min="1" max={variant.stock || 1} step="1" defaultValue="1" required /></label>
            <button className="shop-btn shop-btn--primary" disabled={variant.stock === 0}>Add {variant.id}</button>
          </form>)}</div>
          <aside className="shop-pdp__delivery">
            <p><Icon name="truck" /> <strong>Free delivery</strong> Thursday, Oct 1 to <a href="#zip">update ZIP code</a></p>
            <p><Icon name="pin" /> <strong>Pickup</strong> ready in 1 hour at Sandbox Downtown — <a href="#stores">change store</a></p>
            <p><Icon name="refresh" /> <strong>30-day returns</strong> · <Icon name="shield" /> <strong>2-year warranty</strong></p>
            <label className="shop-pdp__protect"><input type="checkbox" /> Add 3-year protection plan for {money(Math.round(fromPrice(selected) * 0.12))} (not added to cart in sandbox)</label>
            <label className="shop-pdp__gift"><input type="checkbox" /> This is a gift — include a pretend gift receipt</label>
            <button className={`shop-btn shop-btn--ghost${wishlist.includes(selected.id) ? " is-active" : ""}`} onClick={() => toggleWish(selected.id)}><Icon name="heart" size={16} /> {wishlist.includes(selected.id) ? "Saved to wishlist" : "Add to wishlist"}</button>
          </aside>
        </div>

        <div className="shop-tabs">
          <div role="tablist" aria-label="Product information">{[["overview", "Overview"], ["specs", "Specifications"], ["reviews", `Reviews (${selected.reviewCount.toLocaleString()})`], ["qa", "Questions & answers"]].map(([id, label]) => <button key={id} role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`} className={tab === id ? "is-active" : ""} onClick={() => setTab(id)}>{label}</button>)}</div>
          <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" hidden={tab !== "overview"}>
            <h3>About this item</h3>
            <ul className="shop-bullets"><li>{selected.description}</li><li>Designed by {selected.brand} for everyday reliability and effortless setup.</li><li>Available in {selected.variants.length} configuration{selected.variants.length > 1 ? "s" : ""}: {selected.variants.map((variant) => `${variant.color} ${variant.option}`).join(", ")}.</li><li>Backed by a simulated 2-year warranty and 30-day returns.</li><li>Ships free in recyclable packaging (not really — it's a sandbox).</li></ul>
          </div>
          <div role="tabpanel" id="panel-specs" aria-labelledby="tab-specs" hidden={tab !== "specs"}>
            <table className="shop-specs"><caption className="shop-sr">Technical specifications</caption><tbody>{specifications(selected).map(([name, value]) => <tr key={name}><th scope="row">{name}</th><td>{value}</td></tr>)}</tbody></table>
          </div>
          <div role="tabpanel" id="panel-reviews" aria-labelledby="tab-reviews" hidden={tab !== "reviews"}>
            <div className="shop-reviews__summary"><p className="shop-reviews__score">{selected.rating.toFixed(1)}</p><Stars rating={selected.rating} count={selected.reviewCount} />
              <ol className="shop-histogram">{ratingHistogram(selected).map((count, index) => <li key={index}><span>{5 - index} star</span><meter min={0} max={selected.reviewCount} value={count} /><span>{Math.round(count / selected.reviewCount * 100)}%</span></li>)}</ol>
              <button className="shop-btn shop-btn--ghost">Write a review</button>
            </div>
            <label className="shop-reviews__sort">Sort reviews <select defaultValue="helpful"><option value="helpful">Most helpful</option><option value="recent">Most recent</option><option value="high">Highest rated</option><option value="low">Lowest rated</option></select></label>
            <ol className="shop-reviews">{reviews(selected).map((review) => <li key={review.id} className="shop-review">
              <header><span className="shop-avatar" aria-hidden="true">{review.author[0]}</span><strong>{review.author}</strong>{review.verified && <span className="shop-tag shop-tag--verified">Verified purchase</span>}</header>
              <Stars rating={review.stars} /> <strong>{review.title}</strong>
              <p className="shop-review__date">Reviewed on <time dateTime={review.date}>{review.date}</time></p>
              <p>{review.body}</p>
              <footer>{review.helpful} people found this helpful · <button className="shop-link">Helpful</button> · <button className="shop-link">Report</button></footer>
            </li>)}</ol>
            <nav className="shop-pagination" aria-label="Review pages"><button disabled>Previous</button>{[1, 2, 3, 4, 5].map((page) => <button key={page} aria-current={page === 1 ? "page" : undefined}>{page}</button>)}<span>…</span><button>{Math.ceil(selected.reviewCount / 6)}</button><button>Next</button></nav>
          </div>
          <div role="tabpanel" id="panel-qa" aria-labelledby="tab-qa" hidden={tab !== "qa"}>
            <form className="shop-qa__search" onSubmit={(event) => event.preventDefault()}><label><span className="shop-sr">Search questions</span><input placeholder="Have a question? Search for answers" /></label><button className="shop-btn shop-btn--ghost">Ask</button></form>
            <dl className="shop-qa">{questions.map((item) => <div key={item.q}><dt>Q: {item.q}</dt><dd>A: {item.a} <small>— Sandbox Store staff</small></dd></div>)}</dl>
          </div>
        </div>

        <Section title="Frequently bought together" className="shop-fbt">
          <div className="shop-fbt__row">{[selected, ...related(selected, 2)].map((product, index) => <div key={product.id} className="shop-fbt__item">{index > 0 && <span className="shop-fbt__plus">+</span>}<ProductArt product={product} size={100} /><label><input type="checkbox" defaultChecked /> {product.name} — {money(fromPrice(product))}</label></div>)}</div>
        </Section>
        <Section title="Customers also viewed"><div className="shop-carousel">{related(selected).map((product) => card(product, true))}</div></Section>
      </section>}

      <div className="shop-plp">
        <aside className="shop-filters" aria-label="Filters">
          <h2>Filter results</h2>
          <details open><summary>Department</summary><ul>{facets((product) => [product.category]).map(([value, count]) => <li key={value}><button className="shop-link" onClick={() => find(value)}>{value}</button> <span className="shop-count">({count})</span></li>)}</ul></details>
          <details open><summary>Brand</summary><ul>{facets((product) => [product.brand]).map(([value, count]) => <li key={value}><label><input type="checkbox" checked={state.query === value} onChange={() => find(state.query === value ? "" : value)} /> {value} <span className="shop-count">({count})</span></label></li>)}</ul></details>
          <details open><summary>Colour</summary><ul className="shop-filters__colors">{facets((product) => product.variants.map((variant) => variant.color)).map(([value, count]) => <li key={value}><button className="shop-swatch" style={{ background: colorHex[value] }} aria-label={`Filter by ${value} (${count})`} onClick={() => find(value)} /></li>)}</ul></details>
          <details><summary>Customer rating</summary><ul>{[4, 3, 2, 1].map((stars) => <li key={stars}><Stars rating={stars} /> &amp; up</li>)}</ul></details>
          <details><summary>Deals &amp; discounts</summary><ul>{["All discounts", "Today's deals", "Clearance", "Open box"].map((deal) => <li key={deal}><label><input type="checkbox" /> {deal}</label></li>)}</ul></details>
          <button className="shop-btn shop-btn--ghost" onClick={() => find("")}>Show all</button>
        </aside>

        <section className="shop-results" aria-labelledby="results-title">
          <div className="shop-results__toolbar">
            <h2 id="results-title">{state.query ? <>Results for “{state.query}”</> : "All products"} <span className="shop-count">{visible.length} item{visible.length === 1 ? "" : "s"}</span></h2>
            <label>Sort by <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="rating">Avg. customer review</option><option value="reviews">Most reviewed</option></select></label>
            <div className="shop-layout-toggle" role="group" aria-label="Layout"><button aria-pressed={layout === "grid"} onClick={() => setLayout("grid")}>Grid</button><button aria-pressed={layout === "list"} onClick={() => setLayout("list")}>List</button></div>
          </div>
          {state.query && <ul className="shop-chips"><li><button className="shop-chip" onClick={() => find("")}>“{state.query}” ×</button></li></ul>}
          {visible.length === 0 && <div className="shop-empty"><p>No products match.</p><p>Try checking your spelling or use more general terms.</p><button className="shop-btn shop-btn--primary" onClick={() => find("")}>Show all products</button></div>}
          <div className={`shop-grid shop-grid--${layout}`}>{visible.map((product) => card(product))}</div>
          {visible.length > 0 && <nav className="shop-pagination" aria-label="Result pages"><button disabled>Previous</button><button aria-current="page">1</button><button disabled>Next</button><span>Showing 1–{visible.length} of {visible.length}</span></nav>}
        </section>
      </div>

      <div className="shop-bag" id="cart">
        <Section title="Cart" className="shop-cart" action={<span className="shop-count">{cartCount} item{cartCount === 1 ? "" : "s"}</span>}>
          {!state.cart.length && <div className="shop-empty"><Icon name="cart" size={40} /><p>Your cart is empty.</p><p>Browse our departments or check out today's deals.</p></div>}
          <ul className="shop-cart__lines">{state.cart.map((line) => {
            const product = products.find((candidate) => candidate.variants.some((variant) => variant.id === line.variantId))!;
            const variant = product.variants.find((candidate) => candidate.id === line.variantId)!;
            return <li key={`${line.variantId}-${line.quantity}`} className="shop-cart__line" data-variant-id={line.variantId}>
              <ProductArt product={product} color={variant.color} size={96} />
              <form onSubmit={(event) => {
                event.preventDefault();
                const quantity = String(new FormData(event.currentTarget).get("quantity"));
                run(() => update({ variantId: line.variantId, quantity }), "Cart updated.");
              }}>
                <p className="shop-cart__name"><strong>{line.name}</strong><span>{money(line.unitPriceCents)} each — line total {money(line.unitPriceCents * line.quantity)}</span><span className="shop-stock">In stock · Ships free · Eligible for returns</span></p>
                <label className="shop-qty">Cart quantity for {line.variantId} <input name="quantity" type="number" min="0" max={state.remaining[line.variantId]} step="1" defaultValue={line.quantity} required /></label>
                <button className="shop-btn shop-btn--ghost">Update {line.variantId}</button>
                <button type="button" className="shop-link" onClick={() => run(() => update({ variantId: line.variantId, quantity: "0" }), "Item removed.")}>Remove {line.variantId}</button>
                <button type="button" className="shop-link" onClick={() => toggleWish(product.id)}>Save for later</button>
                <label className="shop-cart__gift"><input type="checkbox" /> Gift wrap (+$0.00)</label>
              </form>
            </li>;
          })}</ul>
        </Section>
        <aside className="shop-summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <dl><div><dt>Subtotal ({cartCount} items)</dt><dd>{money(totalCents(state.cart))}</dd></div><div><dt>Shipping</dt><dd>Free</dd></div><div><dt>Estimated tax</dt><dd>$0.00</dd></div><div className="shop-summary__total"><dt>Total</dt><dd>{money(totalCents(state.cart))} USD</dd></div></dl>
          <form className="shop-promo" onSubmit={(event) => { event.preventDefault(); setPromo("Promo codes can't be applied in the sandbox."); }}><label>Promo code <input placeholder="Enter code" /></label><button className="shop-btn shop-btn--ghost">Apply</button>{promo && <p className="shop-promo__msg">{promo}</p>}</form>
          <button className="shop-btn shop-btn--primary shop-btn--block" disabled={!state.cart.length} onClick={() => run(() => prepare({}), "Review your checkout before placing the order.")}>Prepare checkout</button>
          <p className="shop-summary__secure"><Icon name="shield" size={14} /> Secure sandbox checkout · No real payment</p>
          <div className="shop-footer__payments">{["Visa", "Mastercard", "Amex", "PayPal", "Sandbox Pay"].map((method) => <span key={method} className="shop-pay-chip">{method}</span>)}</div>
        </aside>
      </div>

      {state.checkout && <section className="shop-checkout" aria-labelledby="checkout-title">
        <ol className="shop-steps" aria-label="Checkout progress">{["Cart", "Shipping", "Payment", "Review"].map((step, index) => <li key={step} className={index === 3 ? "is-current" : "is-done"} aria-current={index === 3 ? "step" : undefined}>{step}</li>)}</ol>
        <h2 id="checkout-title">Checkout review</h2>
        <div className="shop-checkout__grid">
          <div>
            <fieldset disabled className="shop-checkout__block"><legend>Contact</legend><label>Email <input value="guest@sandbox.example" readOnly /></label><label>Phone <input value="+1 555 0100" readOnly /></label></fieldset>
            <fieldset disabled className="shop-checkout__block"><legend>Shipping address</legend>
              {[["Full name", "Sandbox Guest"], ["Address line 1", "1 Simulation Way"], ["Address line 2", "Suite 404"], ["City", "Mockville"], ["State", "CA"], ["ZIP code", "90000"], ["Country", "United States"]].map(([label, value]) => <label key={label}>{label} <input value={value} readOnly /></label>)}
            </fieldset>
            <fieldset className="shop-checkout__block"><legend>Delivery method</legend>
              <label><input type="radio" name="delivery" defaultChecked /> Standard (3–5 days) — Free</label>
              <label><input type="radio" name="delivery" disabled /> Express (1–2 days) — unavailable in sandbox</label>
              <label><input type="radio" name="delivery" disabled /> Same-day pickup — unavailable in sandbox</label>
            </fieldset>
            <fieldset className="shop-checkout__block"><legend>Payment</legend>
              <label><input type="radio" name="payment" defaultChecked /> Sandbox Pay (no real charge)</label>
              <label><input type="radio" name="payment" disabled /> Credit or debit card — disabled</label>
              <label><input type="radio" name="payment" disabled /> PayPal — disabled</label>
              <label><input type="checkbox" defaultChecked disabled /> Billing address same as shipping</label>
            </fieldset>
          </div>
          <div className="shop-checkout__items">
            <ul>{state.checkout.items.map((line) => <li key={line.variantId}>{line.quantity} × {line.name} — {money(line.quantity * line.unitPriceCents)}</li>)}</ul>
            <p>Total: {money(state.checkout.totalCents)} USD. Shipping and tax: $0.00.</p>
            <label className="shop-checkout__terms"><input type="checkbox" defaultChecked /> I agree to the sandbox <a href="#terms-of-use">terms</a> and <a href="#privacy-policy">privacy policy</a></label>
            <button className="shop-btn shop-btn--primary shop-btn--block" onClick={() => run(() => order({ checkoutId: state.checkout!.id }), "Simulated order placed.")}>Place simulated order</button>
          </div>
        </div>
      </section>}

      <Section title="Orders" className="shop-orders">
        {!state.orders.length && <p>No orders yet.</p>}
        {state.orders.map((receipt) => <article key={receipt.orderId} className="shop-order">
          <header><h3>Order {receipt.orderId}</h3><dl><div><dt>Status</dt><dd>{receipt.status}</dd></div><div><dt>Total</dt><dd>{money(receipt.totalCents)} USD</dd></div><div><dt>Ship to</dt><dd>Sandbox Guest</dd></div></dl></header>
          <ul>{receipt.items.map((line) => <li key={line.variantId}>{line.quantity} × {line.name}</li>)}</ul>
          <footer><button className="shop-btn shop-btn--ghost">Track package</button><button className="shop-btn shop-btn--ghost">Return items</button><button className="shop-btn shop-btn--ghost">View invoice</button><button className="shop-btn shop-btn--ghost">Buy it again</button></footer>
        </article>)}
      </Section>

      {recent.length > 0 && <Section title="Recently viewed"><div className="shop-carousel">{recent.map((id) => card(productById(id), true))}</div></Section>}
      {wishlist.length > 0 && <Section title="Your wishlist"><div className="shop-carousel">{wishlist.map((id) => card(productById(id), true))}</div></Section>}
      <Section title="Trending now" action={<a href="#trending">See all <Icon name="chevron" size={12} /></a>}><div className="shop-carousel">{[...products].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 8).map((product) => card(product, true))}</div></Section>
      <Section title="Top rated"><div className="shop-carousel">{[...products].sort((a, b) => b.rating - a.rating).slice(0, 8).map((product) => card(product, true))}</div></Section>
      <Newsletter />
    </main>
    <Footer />
    <CookieBanner />
    <ChatBubble />
  </div>;
}
