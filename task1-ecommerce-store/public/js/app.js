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

/* ---------- pages ---------- */
function comingSoon(title) {
  return `<section class="section"><div class="wrap"><div class="empty">
    <div class="empty-icon">${ic("box", 34)}</div><h3>${title}</h3>
    <p>This page is built in a later step.</p><a class="btn" href="#/home">Back to home</a>
  </div></div></section>`;
}

const VIEWS = {
  home: () => `<section class="hero"><div class="wrap hero-grid">
      <div>
        <span class="eyebrow">New season arrivals</span>
        <h1 class="hero-title">Essentials for everyday life.</h1>
        <p>Everyday tech, clothing and home pieces, chosen for quality and fair prices.</p>
        <div class="hero-cta"><a class="btn" href="#/shop">Shop now</a></div>
      </div>
      <img class="hero-img" src="https://images.pexels.com/photos/7772548/pexels-photo-7772548.jpeg" alt="">
    </div></section>`,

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
      <p class="auth-foot">New to NovaMart? <a href="#/register">Create an account</a></p>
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

  shop: () => comingSoon("Shop"),
  product: () => comingSoon("Product details"),
  categories: () => comingSoon("Categories"),
  cart: () => comingSoon("Your cart"),
  orders: () => comingSoon("Order history"),
  about: () => comingSoon("About us"),
  contact: () => comingSoon("Contact"),
};

/* ---------- routing + rendering ---------- */
const routeName = () => location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "home";

function renderAuth() {
  $("#auth-slot").innerHTML = currentUser
    ? `<a class="btn outline sm" href="#/orders">${ic("user", 16)} ${esc(currentUser.name.split(" ")[0])}</a><button class="btn outline sm" data-act="logout">Log out</button>`
    : `<a class="btn outline sm" href="#/login">Login / Register</a>`;
}

function render() {
  let name = Object.hasOwn(VIEWS, routeName()) ? routeName() : "home";
  // Someone already logged in does not need the login or register page.
  if (currentUser && (name === "login" || name === "register")) name = "home";
  $("#app").innerHTML = VIEWS[name]();
  document.querySelectorAll("nav.main a").forEach((a) => a.classList.toggle("active", a.dataset.nav === name));
  $("#nav").classList.remove("open");
  renderAuth();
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
  if (!ok) form.querySelector(".field.invalid input").focus();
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
    toast(welcome(user));
    go("#/home");
  } catch (problem) {
    error.textContent = problem instanceof TypeError ? "Cannot reach the server. Is it running?" : problem.message;
  } finally {
    button.disabled = false;
  }
}

function onSubmit(form) {
  const value = (name) => form.elements[name].value;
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
  if (action === "toggle-pw") {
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
  if (event.target.id === "search-form") return go("#/shop");
  onSubmit(event.target);
});

window.addEventListener("hashchange", () => { window.scrollTo(0, 0); render(); });

/* ---------- start ---------- */
document.querySelectorAll("[data-icon]").forEach((el) => {
  el.innerHTML = ic(el.dataset.icon, Number(el.dataset.size) || 20);
});

(async () => {
  try {
    currentUser = (await api("/api/auth/me")).user;
  } catch {
    currentUser = null;
  }
  render();
})();
