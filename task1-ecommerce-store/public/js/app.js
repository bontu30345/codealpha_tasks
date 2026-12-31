/* Icons and form fields, copied from the Canva design */
const ICONS = {
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  cart:'<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1"/><path d="M6.6 6.6C3.6 8.5 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  minus:'<path d="M5 12h14"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  box:'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  truck:'<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  return:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  list:'<path d="M4 6h16M4 12h16M4 18h10"/>'
};
function ic(n, s = 20) {
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
}
function field(name, label, type, ph, value = '', cls = '') {
  return `<div class="field ${cls}"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}" placeholder="${esc(ph)}" value="${esc(value)}"><div class="err" data-err="${name}"></div></div>`;
}
function pwField(name, label, extra = '') {
  return `<div class="field"><label for="${name}">${label}</label><div class="pw-wrap"><input id="${name}" name="${name}" type="password" ${extra}><button type="button" class="pw-toggle" data-act="toggle-pw" data-target="${name}" aria-label="Show password">${ic('eye', 18)}</button></div><div class="err" data-err="${name}"></div></div>`;
}
/* ---------- small helpers ---------- */
const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let currentUser = null;
let toastTimer;

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.style.display = "none"; }, 2600);
}

/* ---------- products from the database ---------- */
const CATS = ["Electronics", "Clothing", "Footwear", "Bags", "Accessories", "Home"];
let PRODUCTS = [];
let loadState = "loading"; // "loading", "ready" or "error"
let pdpFor = null, pdpQty = 1, sortBy = "featured";

const money = (n) => "$" + Number(n).toFixed(2);
const pid = (id) => PRODUCTS.find((p) => p.id === id);
const pmax = (p) => Math.max(1, Math.min(p.stock, 10));

async function loadProducts() {
  loadState = "loading";
  render();
  try {
    const { products } = await api("/api/products");
    PRODUCTS = products.map((p) => ({
      id: p.id, name: p.name, cat: p.category, desc: p.description, img: p.imageUrl,
      price: p.priceCents / 100, stock: p.stock, rating: p.rating, reviews: p.reviewCount,
      featured: p.featured,
    }));
    loadState = "ready";
  } catch {
    loadState = "error";
  }
  render();
}

/* ---------- shopping cart ---------- */
// Logged in: the cart lives in the database. Guest: the browser keeps only ids and quantities.
const GUEST_KEY = "nm_guest_cart";
let cart = { items: [], subtotalCents: 0, shippingCents: 0, totalCents: 0, freeShippingFromCents: 7500 };
let cartState = "loading";
let cartQueue = Promise.resolve();

function guestItems() {
  try {
    const saved = JSON.parse(localStorage.getItem(GUEST_KEY));
    return Array.isArray(saved)
      ? saved.filter((i) => typeof i?.id === "string" && Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 99)
      : [];
  } catch {
    return [];
  }
}

function saveGuest(items) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(items.map(({ id, quantity }) => ({ id, quantity }))));
  } catch {
    // Storage can be blocked. The cart then cannot be kept for guests.
  }
}

// One cart change at a time, so fast clicks cannot overtake each other.
function inTurn(task) {
  const result = cartQueue.then(task);
  cartQueue = result.catch(() => {});
  return result;
}

async function fetchCart() {
  if (currentUser) return api("/api/cart");
  return api("/api/cart/quote", { method: "POST", body: { items: guestItems() } });
}

async function loadCart() {
  try {
    if (currentUser && guestItems().length) {
      await api("/api/cart/merge", { method: "POST", body: { items: guestItems() } });
      saveGuest([]);
    }
    cart = await fetchCart();
    cartState = "ready";
  } catch {
    cartState = "error";
  }
  render();
}

const quantityOf = (id) => cart.items.find((i) => i.id === id)?.quantity ?? 0;

// quantity 0 removes the product. Call only from inside inTurn().
async function saveQuantity(id, quantity) {
  if (currentUser) {
    const path = "/api/cart/" + encodeURIComponent(id);
    cart = quantity > 0 ? await api(path, { method: "PUT", body: { quantity } }) : await api(path, { method: "DELETE" });
  } else {
    const items = guestItems().filter((i) => i.id !== id);
    if (quantity > 0) items.push({ id, quantity });
    saveGuest(items);
    cart = await fetchCart();
  }
  cartState = "ready";
}

async function cartProblem(problem) {
  if (problem.status === 401) {
    currentUser = null;
    toast("Please log in again");
    await loadCart();
    return;
  }
  toast(problem instanceof TypeError ? "Cannot reach the server. Is it running?" : problem.message);
}

// Returns true when something was added.
function addToCart(id, quantity) {
  return inTurn(async () => {
    const product = pid(id);
    if (!product) return false;
    if (product.stock === 0) { toast("Sorry, this one is sold out"); return false; }
    if (cartState !== "ready") await loadCart();
    if (cartState !== "ready") { toast("Your cart could not be loaded"); return false; }
    const current = quantityOf(id);
    const room = Math.min(product.stock, 99) - current;
    if (room <= 0) { toast(`You already have ${current} in your cart, which is the most available`); return false; }
    const add = Math.min(quantity, room);
    await saveQuantity(id, current + add);
    toast(add < quantity ? `Only ${room} more available, so we added those` : `Added ${product.name} to your cart`);
    renderBadge();
    return true;
  }).catch(async (problem) => { await cartProblem(problem); return false; });
}

function changeQuantity(id, quantity, message) {
  return inTurn(async () => {
    await saveQuantity(id, quantity);
    if (message) toast(message);
    render();
  }).catch(cartProblem);
}

function renderBadge() {
  const count = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const badge = $("#cart-count");
  badge.textContent = count;
  badge.style.display = count ? "" : "none";
}

function cartStatus() {
  return cartState === "loading"
    ? section('<p class="center muted" role="status">Loading your cart…</p>')
    : section(emptyState("cart", "Your cart could not be loaded", "Check that the server and database are running.", '<button class="btn" data-act="retry-cart">Try again</button>'));
}

/* ---------- shared page pieces (from the Canva design) ---------- */
function stars(r, n) {
  const s = [1,2,3,4,5].map(i => `<svg viewBox="0 0 24 24" class="${i <= Math.round(r) ? 'on' : ''}"><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z"/></svg>`).join('');
  return `<span class="rating"><span class="stars" role="img" aria-label="Rated ${r} out of 5">${s}</span><span class="meta">${r.toFixed(1)} (${n})</span></span>`;
}
function stepper(kind, id, qty, max) {
  return `<div class="stepper"><button type="button" aria-label="Decrease quantity" data-act="${kind}" data-id="${id}" data-delta="-1" ${qty <= 1 ? 'disabled' : ''}>${ic('minus', 16)}</button><output aria-live="polite">${qty}</output><button type="button" aria-label="Increase quantity" data-act="${kind}" data-id="${id}" data-delta="1" ${qty >= max ? 'disabled' : ''}>${ic('plus', 16)}</button></div>`;
}
function emptyState(icon, title, text, btn) {
  return `<div class="empty"><div class="empty-icon">${ic(icon, 34)}</div><h3>${title}</h3><p>${text}</p>${btn}</div>`;
}
const section = (inner, cls = '') => `<section class="section ${cls}"><div class="wrap">${inner}</div></section>`;
function notFound() {
  return section(emptyState('box', 'We couldn’t find that page', 'The product may no longer be listed.', '<a class="btn" href="#/shop">Back to shop</a>'));
}

function card(p) {
  const out = p.stock === 0;
  return `<article class="card">
    <a class="card-img" href="#/product/${p.id}" aria-label="${esc(p.name)}"><img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy"></a>
    <div class="card-body">
      <span class="meta">${p.cat}</span>
      <a class="card-name" href="#/product/${p.id}">${esc(p.name)}</a>
      ${stars(p.rating, p.reviews)}
      <div class="price-row"><span class="price">${money(p.price)}</span>${out ? '<span class="stock out">Sold out</span>' : ''}</div>
      <div class="card-actions">
        <button class="btn sm" data-act="add" data-id="${p.id}" ${out ? 'disabled' : ''}>${out ? 'Sold out' : 'Add to Cart'}</button>
        <a class="btn outline sm" href="#/product/${p.id}">View Details</a>
      </div>
    </div></article>`;
}
function catTile(c, big = false) {
  const first = PRODUCTS.find(p => p.cat === c);
  const n = PRODUCTS.filter(p => p.cat === c).length;
  return `<a class="cat" href="#/shop?cat=${encodeURIComponent(c)}"><img src="${esc(first.img)}" alt="${c} category"${big ? ' style="aspect-ratio:4/3"' : ''}><span class="cat-name">${c}</span><span class="meta">${n} product${n === 1 ? '' : 's'}</span></a>`;
}
function sortList(list) {
  const l = list.slice();
  if (sortBy === 'low') l.sort((a, b) => a.price - b.price);
  if (sortBy === 'high') l.sort((a, b) => b.price - a.price);
  if (sortBy === 'rating') l.sort((a, b) => b.rating - a.rating);
  return l;
}

/* ---------- orders ---------- */
const PRIVATE_PAGES = ["checkout", "confirm", "orders"];
let sessionChecked = false;
let returnTo = null; // where to go after logging in

const STEPS = ["Placed", "Processing", "Shipped", "Delivered"];
const fmtDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const fullAddress = (o) => [o.address, o.city, o.postal].filter(Boolean).join(", ");

function itemRow(item) {
  return `<div class="mini"><img src="${esc(item.imageUrl)}" alt=""><div><strong>${esc(item.name)}</strong><span class="meta">Qty ${item.quantity} × ${money(item.priceCents / 100)}</span></div><span>${money((item.priceCents * item.quantity) / 100)}</span></div>`;
}

function orderCard(o) {
  const at = { Processing: 1, Shipped: 2, Delivered: 3 }[o.status] ?? 0;
  const count = o.items.reduce((a, i) => a + i.quantity, 0);
  return `<article class="panel order">
    <div class="order-head">
      <div><span class="meta">Order number</span><strong>${o.number}</strong><span class="meta">Placed ${fmtDate(o.createdAt)}</span></div>
      <div class="right"><span class="pill ${o.status.toLowerCase()}">${o.status}</span><strong class="ord-total">${money(o.totalCents / 100)}</strong></div>
    </div>
    <div class="order-body">
      <div class="progress">${STEPS.map((s, i) => `<div class="${i <= at ? 'done' : ''}">${s}</div>`).join('')}</div>
      <div>${o.items.map(itemRow).join('')}</div>
      <p class="meta" style="margin:0">${count} ${count === 1 ? 'item' : 'items'} · Shipping to ${esc(fullAddress(o))}</p>
    </div>
  </article>`;
}

function confirmPage(o) {
    const first = o.name.split(' ')[0];
    return section(`
      <div class="narrow">
        <div class="confirm-head">
          <div class="success-icon">${ic('check', 30)}</div>
          <span class="eyebrow">Order confirmed</span>
          <h1>Thank you, ${esc(first)}!</h1>
          <p>Your order has been placed. We’ll keep you posted as it ships.</p>
        </div>
        <div class="panel">
          <div class="details">
            <div><span class="meta">Order number</span><strong>${o.number}</strong></div>
            <div><span class="meta">Order date</span><strong>${fmtDate(o.createdAt)}</strong></div>
            <div><span class="meta">Total amount</span><strong>${money(o.totalCents / 100)}</strong></div>
          </div>
          <div class="body-pad">
            <h3>Shipping address</h3>
            <p class="muted" style="margin:0">${esc(fullAddress(o))}</p>
            <h3 style="margin-top:22px">Ordered products</h3>
            ${o.items.map(itemRow).join('')}
            <div style="margin-top:12px">
              <div class="row"><span>Shipping fee</span><span>${o.shippingCents === 0 ? 'Free' : money(o.shippingCents / 100)}</span></div>
              <div class="row total"><span>Total</span><span>${money(o.totalCents / 100)}</span></div>
            </div>
          </div>
        </div>
        <div class="actions">
          <a class="btn" href="#/shop">Continue Shopping</a>
          <a class="btn outline" href="#/orders">View order history</a>
        </div>
      </div>`);
}

function ordersPage(orders) {
  const head = `<div class="page-head"><div><span class="eyebrow">Account</span><h1 class="pg-title">Order history</h1></div><a class="btn outline sm" href="#/shop">Continue Shopping</a></div>`;
  if (!orders.length) return section(head + emptyState("box", "No orders yet", "When you place an order, it will show up here with its status.", '<a class="btn" href="#/shop">Start shopping</a>'));
  return section(head + orders.map(orderCard).join(""));
}

// Orders are fetched each time the page is opened.
async function showOrders(name, id) {
  const hash = location.hash;
  let html;
  try {
    html = name === "confirm"
      ? confirmPage((await api("/api/orders/" + encodeURIComponent(id))).order)
      : ordersPage((await api("/api/orders")).orders);
  } catch (problem) {
    if (problem.status === 401) return cartProblem(problem);
    html = section(emptyState("box", problem.status === 404 ? "Order not found" : "Orders could not be loaded",
      "Check your order history, or try again.", '<a class="btn" href="#/shop">Continue Shopping</a>'));
  }
  // The visitor may have moved to another page while we were waiting.
  if (location.hash === hash && currentUser) $("#app").innerHTML = html;
}

async function placeOrder(form) {
  const button = form.querySelector('button[type="submit"]');
  const error = form.querySelector(".form-error");
  const value = (name) => form.elements[name].value.trim();
  error.textContent = "";
  button.disabled = true;
  try {
    const { orderId } = await inTurn(() => api("/api/orders", {
      method: "POST",
      body: {
        fullName: value("fullname"), email: value("email"), phone: value("phone"),
        address: value("address"), city: value("city"), postal: value("postal"),
        expectedTotalCents: cart.totalCents,
      },
    }));
    await inTurn(loadCart);
    loadProducts(); // stock has changed
    go("#/confirm/" + orderId);
  } catch (problem) {
    if (problem.status === 401) return cartProblem(problem);
    const message = problem instanceof TypeError ? "Cannot reach the server. Check your order history before trying again." : problem.message;
    if (problem.status === 409) { await inTurn(loadCart); toast(message); } else { error.textContent = message; }
  } finally {
    button.disabled = false;
  }
}

/* ---------- pages ---------- */
function comingSoon(title) {
  return `<section class="section"><div class="wrap"><div class="empty">
    <div class="empty-icon">${ic("box", 34)}</div><h3>${title}</h3>
    <p>This page is built in a later step.</p><a class="btn" href="#/home">Back to home</a>
  </div></div></section>`;
}

const VIEWS = {
  home() {
    const featured = PRODUCTS.filter((p) => p.featured);
    return `
    <section class="hero"><div class="wrap hero-grid">
      <div>
        <span class="eyebrow">New season arrivals</span>
        <h1 class="hero-title">Essentials for everyday life.</h1>
        <p>Tech, clothing and home pieces chosen for quality and fair prices. Free delivery on orders over $75.</p>
        <div class="hero-cta"><a class="btn" href="#/shop">Shop Now</a><a class="btn outline" href="#/categories">Browse categories</a></div>
      </div>
      <img class="hero-img" src="https://images.pexels.com/photos/7772548/pexels-photo-7772548.jpeg" alt="Black wireless headphones on a light studio background">
    </div></section>
    ${section(`<div class="section-head"><div><span class="eyebrow">Browse</span><h2>Shop by category</h2></div><a class="text-link" href="#/categories">View all ${ic('arrow', 16)}</a></div>
      <div class="cat-grid">${CATS.map(c => catTile(c)).join('')}</div>`)}
    ${section(`<div class="section-head"><div><span class="eyebrow">Picked for you</span><h2>Featured products</h2></div><a class="text-link" href="#/shop">Shop all ${ic('arrow', 16)}</a></div>
      <div class="grid">${featured.map(card).join('')}</div>`, 'gray')}
    <section class="trust"><div class="wrap trust-grid">
      <div class="trust-item"><span>${ic('truck', 20)}</span>Free delivery over $75</div>
      <div class="trust-item"><span>${ic('return', 20)}</span>30-day easy returns</div>
      <div class="trust-item"><span>${ic('shield', 20)}</span>Secure checkout</div>
    </div></section>`;
  },

  shop(r) {
    const q = (r.params.get('q') || '').trim();
    const cat = r.params.get('cat') || 'All';
    const ql = q.toLowerCase();
    const list = sortList(PRODUCTS.filter(p =>
      (cat === 'All' || p.cat === cat) &&
      (!ql || (p.name + ' ' + p.cat + ' ' + p.desc).toLowerCase().includes(ql))));
    const qParam = q ? '&q=' + encodeURIComponent(q) : '';
    const chips = ['All', ...CATS].map(c =>
      `<a class="chip ${c === cat ? 'on' : ''}" href="#/shop?cat=${encodeURIComponent(c)}${qParam}">${c}</a>`).join('');
    const title = q ? `Results for “${esc(q)}”` : (cat === 'All' ? 'All products' : esc(cat));
    const opts = [['featured','Featured'],['low','Price: low to high'],['high','Price: high to low'],['rating','Top rated']]
      .map(([v, l]) => `<option value="${v}" ${sortBy === v ? 'selected' : ''}>${l}</option>`).join('');
    return section(`
      <div class="page-head">
        <div><span class="eyebrow">Shop</span><h1 class="pg-title">${title}</h1><p class="meta" style="margin:6px 0 0">${list.length} product${list.length === 1 ? '' : 's'}</p></div>
        <label class="sort">Sort by<select id="sort" aria-label="Sort products">${opts}</select></label>
      </div>
      <div class="chips">${chips}</div>
      ${list.length ? `<div class="grid">${list.map(card).join('')}</div>`
        : emptyState('box', 'No products match that search', 'Try a different word or browse all products.', '<a class="btn" href="#/shop">Show all products</a>')}`);
  },

  categories() {
    return section(`
      <div class="page-head"><div><span class="eyebrow">Browse</span><h1 class="pg-title">Shop by category</h1></div></div>
      <div class="cat-grid">${CATS.map(c => catTile(c, true)).join('')}</div>`);
  },

  product(r) {
    const p = pid(r.arg); if (!p) return notFound();
    if (pdpFor !== p.id) { pdpFor = p.id; pdpQty = 1; }
    pdpQty = Math.min(Math.max(1, pdpQty), pmax(p));
    const out = p.stock === 0;
    const related = PRODUCTS.filter(x => x.id !== p.id && x.cat === p.cat)
      .concat(PRODUCTS.filter(x => x.id !== p.id && x.cat !== p.cat)).slice(0, 4);
    const avail = out ? `<span class="stock out">Out of stock</span>`
      : p.stock <= 10 ? `<span class="stock low">Only ${p.stock} left in stock</span>`
      : `<span class="stock in">In stock, ships in 1–2 days</span>`;
    return section(`
      <nav class="crumbs"><a href="#/home">Home</a> / <a href="#/shop?cat=${encodeURIComponent(p.cat)}">${p.cat}</a> / <span>${esc(p.name)}</span></nav>
      <div class="pdp">
        <div class="pdp-img"><img src="${esc(p.img)}" alt="${esc(p.name)}"></div>
        <div>
          <span class="eyebrow">${p.cat}</span>
          <h1 class="pdp-title">${esc(p.name)}</h1>
          <div class="pdp-rating">${stars(p.rating, p.reviews)}</div>
          <div class="price-big">${money(p.price)}</div>
          <p class="desc">${esc(p.desc)}</p>
          <div class="avail">${avail}</div>
          <div class="qty-row"><span class="qty-label">Quantity</span>${stepper('pdp', p.id, pdpQty, pmax(p))}</div>
          <div class="pdp-actions">
            <button class="btn" data-act="add-qty" data-id="${p.id}" ${out ? 'disabled' : ''}>${out ? 'Sold out' : 'Add to Cart'}</button>
            <button class="btn outline" data-act="buy" data-id="${p.id}" ${out ? 'disabled' : ''}>Buy Now</button>
          </div>
          <ul class="perks">
            <li>${ic('truck', 18)} Free delivery on orders over $75</li>
            <li>${ic('return', 18)} 30-day easy returns</li>
            <li>${ic('shield', 18)} Secure checkout</li>
          </ul>
        </div>
      </div>
      <div class="related"><div class="section-head"><h2>Related products</h2></div><div class="grid">${related.map(card).join('')}</div></div>`);
  },

  login: () => `<section class="section"><div class="wrap"><div class="auth">
      <h1>Welcome back</h1>
      <p class="sub">Log in to check out faster and track your orders.</p>
      <form id="login-form" novalidate>
        ${field("email", "Email address", "email", "you@example.com")}
        ${pwField("password", "Password", 'placeholder="Enter your password" autocomplete="current-password"')}
        <div class="opts">
          <label><input type="checkbox" name="remember"> Remember me</label>
          <a href="#/login" data-act="forgot">Forgot password?</a>
        </div>
        <div class="err form-error" role="alert"></div>
        <button class="btn block" type="submit">Log in</button>
      </form>
      <p class="auth-foot">New to Cartiva? <a href="#/register">Create an account</a></p>
    </div></div></section>`,

  register: () => `<section class="section"><div class="wrap"><div class="auth">
      <h1>Create your account</h1>
      <p class="sub">It takes less than a minute. Your orders will be saved here.</p>
      <form id="register-form" novalidate>
        ${field("fullname", "Full name", "text", "e.g. Amina Yusuf")}
        ${field("email", "Email address", "email", "you@example.com")}
        ${pwField("password", "Password", 'placeholder="At least 8 characters" autocomplete="new-password"')}
        ${pwField("confirm", "Confirm password", 'placeholder="Re-enter your password" autocomplete="new-password"')}
        <div class="err form-error" role="alert"></div>
        <button class="btn block" type="submit">Create Account</button>
      </form>
      <p class="auth-foot">Already have an account? <a href="#/login">Log in</a></p>
    </div></div></section>`,

  cart() {
    if (cartState !== "ready") return cartStatus();
    const lines = cart.items.map((i) => ({
      p: { id: i.id, name: i.name, cat: i.category, img: i.imageUrl, price: i.priceCents / 100, stock: Math.min(i.stock, 99) },
      qty: i.quantity, total: i.lineCents / 100,
    }));
    if (!lines.length) {
      return section(`
        <div class="page-head"><h1 class="pg-title">Shopping cart</h1></div>
        ${emptyState('cart', 'Your cart is empty', 'Looks like you haven’t added anything yet. Find something you’ll love.', '<a class="btn" href="#/shop">Continue Shopping</a>')}`);
    }
    const n = lines.reduce((a, l) => a + l.qty, 0);
    const sub = cart.subtotalCents / 100, ship = cart.shippingCents / 100;
    const toFree = (cart.freeShippingFromCents - cart.subtotalCents) / 100;
    return section(`
      <div class="page-head"><h1 class="pg-title">Shopping cart <span class="muted" style="font-size:18px;font-weight:500">(${n} ${n === 1 ? 'item' : 'items'})</span></h1></div>
      <div class="cart-grid">
        <div class="panel">${lines.map(l => `
          <div class="cart-item">
            <a href="#/product/${l.p.id}"><img src="${esc(l.p.img)}" alt="${esc(l.p.name)}"></a>
            <div class="ci-info">
              <a class="card-name" href="#/product/${l.p.id}">${esc(l.p.name)}</a>
              <span class="meta">${l.p.cat} · ${money(l.p.price)} each</span>
              <div class="ci-bottom">
                ${stepper('cart', l.p.id, l.qty, l.p.stock)}
                <div class="ci-right">
                  <span class="line-total">${money(l.total)}</span>
                  <button class="remove" data-act="remove" data-id="${l.p.id}">${ic('trash', 16)} Remove</button>
                </div>
              </div>
            </div>
          </div>`).join('')}
        </div>
        <aside class="panel summary">
          <h3>Order summary</h3>
          <div class="row"><span>Subtotal</span><span>${money(sub)}</span></div>
          <div class="row"><span>Shipping</span><span>${ship === 0 ? 'Free' : money(ship)}</span></div>
          ${ship > 0 ? `<p class="hint">Add ${money(toFree)} more for free shipping.</p>` : ''}
          <div class="row total"><span>Total</span><span>${money(cart.totalCents / 100)}</span></div>
          <a class="btn block" href="#/checkout">Proceed to Checkout</a>
          <a class="btn outline block" href="#/shop">Continue Shopping</a>
        </aside>
      </div>`);
  },

  checkout() {
    if (cartState !== "ready") return cartStatus();
    if (!cart.items.length) {
      return section(`<div class="page-head"><h1 class="pg-title">Checkout</h1></div>
        ${emptyState('cart', 'Nothing to check out yet', 'Add a product to your cart first.', '<a class="btn" href="#/shop">Continue Shopping</a>')}`);
    }
    const u = currentUser || {};
    const sub = cart.subtotalCents / 100, ship = cart.shippingCents / 100;
    return section(`
      <div class="page-head"><h1 class="pg-title">Checkout</h1><a class="text-link" href="#/cart">${ic('back', 16)} Back to cart</a></div>
      <form id="checkout-form" class="checkout-grid" novalidate>
        <div class="panel pad">
          <h3>Customer information</h3>
          <div class="form-grid">
            ${field('fullname', 'Full name', 'text', 'e.g. Amina Yusuf', u.name || '', 'full')}
            ${field('email', 'Email address', 'email', 'you@example.com', u.email || '')}
            ${field('phone', 'Phone number', 'tel', '+251 911 000 000')}
          </div>
          <h3 class="sec-gap">Shipping address</h3>
          <div class="form-grid">
            ${field('address', 'Street address', 'text', 'House number and street', '', 'full')}
            ${field('city', 'City', 'text', 'City')}
            ${field('postal', 'Postal code (optional)', 'text', '')}
          </div>
        </div>
        <aside class="panel summary">
          <h3>Order summary</h3>
          ${cart.items.map(i => `<div class="mini"><img src="${esc(i.imageUrl)}" alt=""><div><strong>${esc(i.name)}</strong><span class="meta">Qty ${i.quantity}</span></div><span>${money(i.lineCents / 100)}</span></div>`).join('')}
          <div style="margin-top:16px">
            <div class="row"><span>Subtotal</span><span>${money(sub)}</span></div>
            <div class="row"><span>Shipping fee</span><span>${ship === 0 ? 'Free' : money(ship)}</span></div>
            <div class="row total"><span>Final total</span><span>${money(cart.totalCents / 100)}</span></div>
          </div>
          <div class="err form-error" role="alert"></div>
          <button class="btn block" type="submit">Place Order</button>
          <p class="hint center">Demo store: no payment is taken.</p>
        </aside>
      </form>`);
  },

  confirm: () => section('<p class="center muted" role="status">Loading your order…</p>'),
  orders: () => section('<p class="center muted" role="status">Loading your orders…</p>'),
  about() {
    return section(`
      <div class="about-grid">
        <div>
          <span class="eyebrow">About Cartiva</span>
          <h1 style="margin-bottom:16px">Simple shopping, honestly made.</h1>
          <p>Cartiva is a small online store for everyday tech, clothing and home pieces. We pick fewer products, check them properly and price them fairly.</p>
          <p>Every order ships with clear tracking, and returns are easy for thirty days.</p>
        </div>
        <img src="https://images.pexels.com/photos/4884116/pexels-photo-4884116.jpeg" alt="Laptop on a clean white desk">
      </div>
      <div class="values">
        <div class="value"><h3>Curated, not crowded</h3><p>Every product is chosen for quality and usefulness, so you spend less time comparing.</p></div>
        <div class="value"><h3>Fair, clear pricing</h3><p>The price you see is the price you pay. Shipping is free on orders over $75.</p></div>
        <div class="value"><h3>Easy returns</h3><p>Changed your mind? Send items back within thirty days, no questions asked.</p></div>
      </div>`);
  },

  contact() {
    return section(`
      <div class="page-head"><div><span class="eyebrow">Contact</span><h1 class="pg-title">We’re happy to help</h1></div></div>
      <div class="contact-grid">
        <div class="info-list">
          <div><strong>Email</strong><span>hello@cartiva.example</span></div>
          <div><strong>Phone</strong><span>+251 11 000 0000</span></div>
          <div><strong>Opening hours</strong><span>Monday to Saturday, 8:00 to 18:00</span></div>
          <div><strong>Customer care</strong><span>Replies within one working day</span></div>
        </div>
        <form class="panel" id="contact-form" novalidate>
          <h3 style="margin-bottom:16px">Send us a message</h3>
          ${field('fullname', 'Your name', 'text', 'Full name')}
          ${field('email', 'Email address', 'email', 'you@example.com')}
          <div class="field"><label for="message">Message</label><textarea id="message" name="message" placeholder="How can we help?"></textarea><div class="err" data-err="message"></div></div>
          <button class="btn" type="submit">Send Message</button>
          <p class="hint" style="margin:12px 0 0">Demo form: messages are not delivered in this prototype.</p>
        </form>
      </div>`);
  }
};

/* ---------- routing + rendering ---------- */
function parseRoute() {
  const [path, qs = ""] = location.hash.replace(/^#\/?/, "").split("?");
  const [name = "", arg = ""] = path.split("/");
  return { name: name || "home", arg, params: new URLSearchParams(qs) };
}

// Pages that cannot be drawn until the products have arrived.
const NEEDS_PRODUCTS = ["home", "shop", "categories", "product"];

function productStatus() {
  return loadState === "loading"
    ? section('<p class="center muted" role="status">Loading products…</p>')
    : section(emptyState("box", "Products could not be loaded", "Check that the server and database are running.", '<button class="btn" data-act="retry">Try again</button>'));
}

function renderAuth() {
  $("#auth-slot").innerHTML = currentUser
    ? `<a class="btn outline sm" href="#/orders">${ic("user", 16)} ${esc(currentUser.name.split(" ")[0])}</a><button class="btn outline sm" data-act="logout">Log out</button>`
    : `<a class="btn outline sm" href="#/login">Login / Register</a>`;
}

function render() {
  const route = parseRoute();
  let name = Object.hasOwn(VIEWS, route.name) ? route.name : "home";
  // Someone already logged in does not need the login or register page.
  if (currentUser && (name === "login" || name === "register")) name = "home";
  if (name === "login" || name === "register") { /* keep returnTo */ } else returnTo = null;
  if (!currentUser && sessionChecked && PRIVATE_PAGES.includes(name)) { returnTo = location.hash; name = "login"; }
  $("#app").innerHTML = NEEDS_PRODUCTS.includes(name) && loadState !== "ready" ? productStatus() : VIEWS[name](route);
  document.querySelectorAll("nav.main a").forEach((a) => a.classList.toggle("active", a.dataset.nav === name));
  $("#nav").classList.remove("open");
  renderAuth();
  renderBadge();
  if (currentUser && (name === "orders" || name === "confirm")) showOrders(name, route.arg);
}

const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

/* ---------- form checks (the server checks everything again) ---------- */
const emailOk = (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Enter a valid email address");
const passwordOk = (v) => {
  if (v.length < 8) return "Use at least 8 characters";
  return new TextEncoder().encode(v).length > 72 ? "That password is too long" : "";
};

function setFieldErr(form, name, msg) {
  form.querySelector(`[data-err="${name}"]`).textContent = msg;
  form.elements[name].closest(".field").classList.toggle("invalid", Boolean(msg));
}

function validate(form, rules) {
  let ok = true;
  for (const [name, check] of Object.entries(rules)) {
    const msg = check(form.elements[name].value, form);
    setFieldErr(form, name, msg);
    if (msg) ok = false;
  }
  if (!ok) form.querySelector(".field.invalid input, .field.invalid textarea").focus();
  return ok;
}

async function send(form, path, body, welcome) {
  const button = form.querySelector('button[type="submit"]');
  const error = form.querySelector(".form-error");
  error.textContent = "";
  button.disabled = true;
  try {
    const { user } = await api(path, { method: "POST", body });
    currentUser = user;
    const next = returnTo || "#/home"; // read before the page is drawn again
    await inTurn(loadCart);
    toast(welcome(user));
    go(next);
  } catch (problem) {
    error.textContent = problem instanceof TypeError ? "Cannot reach the server. Is it running?" : problem.message;
  } finally {
    button.disabled = false;
  }
}

function onSubmit(form) {
  const value = (name) => form.elements[name].value;
  if (form.id === "checkout-form") {
    if (!validate(form, {
      fullname: (v) => (v.trim().length < 2 ? "Please enter your full name" : ""),
      email: emailOk,
      phone: (v) => (/^\+?[\d\s()-]{7,}$/.test(v.trim()) ? "" : "Enter a valid phone number"),
      address: (v) => (v.trim().length < 5 ? "Enter your street address" : ""),
      city: (v) => (v.trim().length < 2 ? "Enter your city" : ""),
    })) return;
    placeOrder(form);
  }
  if (form.id === "contact-form") {
    if (!validate(form, {
      fullname: (v) => (v.trim().length < 2 ? "Please enter your name" : ""),
      email: emailOk,
      message: (v) => (v.trim().length < 10 ? "Tell us a little more (10+ characters)" : ""),
    })) return;
    form.reset();
    toast("Demo form: your message was not sent");
  }
  if (form.id === "login-form") {
    if (!validate(form, { email: emailOk, password: (v) => (v ? "" : "Please enter your password") })) return;
    send(form, "/api/auth/login",
      { email: value("email").trim(), password: value("password"), remember: form.elements.remember.checked },
      () => "Welcome back!");
  }
  if (form.id === "register-form") {
    if (!validate(form, {
      fullname: (v) => (v.trim().length < 2 ? "Please enter your full name" : v.trim().length > 80 ? "Use 80 characters or fewer" : ""),
      email: emailOk,
      password: passwordOk,
      confirm: (v, f) => (v === f.elements.password.value ? "" : "Passwords do not match"),
    })) return;
    send(form, "/api/auth/register",
      { name: value("fullname").trim(), email: value("email").trim(), password: value("password") },
      (user) => `Account created. Welcome, ${user.name.split(" ")[0]}!`);
  }
}

/* ---------- events ---------- */
document.addEventListener("click", async (event) => {
  const target = event.target.closest("[data-act]");
  if (!target) return;
  const action = target.dataset.act;
  if (action === "add") {
    await addToCart(target.dataset.id, 1);
  } else if (action === "add-qty") {
    await addToCart(target.dataset.id, pdpQty);
  } else if (action === "buy") {
    if (await addToCart(target.dataset.id, pdpQty) || quantityOf(target.dataset.id)) go("#/checkout");
  } else if (action === "cart") {
    const next = quantityOf(target.dataset.id) + Number(target.dataset.delta);
    if (next >= 1) await changeQuantity(target.dataset.id, next);
  } else if (action === "remove") {
    await changeQuantity(target.dataset.id, 0, "Removed from your cart");
  } else if (action === "retry-cart") {
    await loadCart();
  } else if (action === "pdp") {
    const product = pid(target.dataset.id);
    pdpQty = Math.min(Math.max(1, pdpQty + Number(target.dataset.delta)), pmax(product));
    render();
  } else if (action === "retry") {
    loadProducts();
  } else if (action === "toggle-pw") {
    const input = document.getElementById(target.dataset.target);
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    target.innerHTML = ic(show ? "eyeoff" : "eye", 18);
    target.setAttribute("aria-label", show ? "Hide password" : "Show password");
  } else if (action === "forgot") {
    event.preventDefault();
    toast("Demo store: password reset emails are not available yet");
  } else if (action === "logout") {
    try {
      await api("/api/auth/logout", { method: "POST" });
      currentUser = null;
      await inTurn(loadCart);
      toast("You have logged out");
      go("#/home");
    } catch {
      toast("Could not log out. Please try again.");
    }
  } else if (action === "menu") {
    $("#nav").classList.toggle("open");
  }
});

document.addEventListener("submit", (event) => {
  event.preventDefault();
  if (event.target.id === "search-form") {
    const q = event.target.elements.q.value.trim();
    return go(q ? "#/shop?q=" + encodeURIComponent(q) : "#/shop");
  }
  onSubmit(event.target);
});

document.addEventListener("change", (event) => {
  if (event.target.id === "sort") { sortBy = event.target.value; render(); }
});

window.addEventListener("hashchange", () => { window.scrollTo(0, 0); render(); });

/* ---------- start ---------- */
document.querySelectorAll("[data-icon]").forEach((el) => {
  el.innerHTML = ic(el.dataset.icon, Number(el.dataset.size) || 20);
});

render();
(async () => {
  try {
    currentUser = (await api("/api/auth/me")).user;
  } catch {
    currentUser = null;
  }
  sessionChecked = true;
  await loadProducts();
  await loadCart();
})();
