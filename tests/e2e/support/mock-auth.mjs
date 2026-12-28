// Local stand-in for Supabase Auth (GoTrue) and the listing-photo Storage
// bucket, for the end-to-end tests only.
// Speaks the endpoints the site uses, keeps state in memory, and exposes
// /__* control routes so tests can reset it, read what it was asked, and
// simulate an outage. Never used outside tests.
import http from "node:http";
import { createHash, randomBytes } from "node:crypto";

const PORT = Number(process.env.MOCK_AUTH_PORT || 54329);
const SHORT_SESSION_SECONDS = 15; // inside supabase-js's refresh margin, so every request refreshes

const seedUsers = () => ({
  "agent@test.local": { id: "u_agent", password: "Correct horse battery 1", confirmed: true },
  "unlinked@test.local": { id: "u_unlinked", password: "Unlinked account pass 3", confirmed: true },
  "shortlived@test.local": { id: "u_short", password: "Short lived session 4", short: true, confirmed: true },
  // Invited, has not chosen a password yet
  "newagent@test.local": { id: "u_new", password: null, confirmed: true },
  // UAE broker (agent a_uae), for the listing editor tests
  "uae@test.local": { id: "u_uae", password: "Marina views 2br agent", confirmed: true },
  "saudi@test.local": { id: "u_saudi", password: "Malqa villa with a garden", confirmed: true },
  "thai@test.local": { id: "u_thai", password: "Thong Lo condo high floor", confirmed: true },
  // Site admin (ADMIN_EMAILS in the test config), no agent profile
  "admin@test.local": { id: "u_admin", password: "Admin reviews licences 7", confirmed: true },
});

/** Passwords the breached-password stand-in reports as leaked. */
const BREACHED = ["Password12345!", "Correct horse battery staple", "Iloveyou123456"];
const sha1 = (s) => createHash("sha1").update(s).digest("hex").toUpperCase();
const seedLinks = () => ({
  "invite-ok": { type: "invite", email: "newagent@test.local" },
  "recovery-ok": { type: "recovery", email: "agent@test.local" },
});

let users, links, accessTokens, refreshTokens, log, mode, objects;
function reset() {
  objects = new Map(); // storage key -> { data: Buffer, type, owner }
  // Prices outlive a reset, as in Stripe (the site keeps their ids in memory)
  emails = [];
  pushes = [];
  stripe = { n: stripe?.n ?? 0, customers: new Map(), prices: stripe?.prices ?? [], sessions: new Map(), subscriptions: new Map(), charges: new Map(), calls: [] };
  users = seedUsers();
  links = seedLinks();
  accessTokens = new Map(); // token -> { email, sessionId }
  refreshTokens = new Map(); // token -> { email, sessionId }
  log = [];
  mode = "normal";
}
let stripe, emails, pushes;
reset();

/** Stripe sends form-encoded bodies with bracket keys (metadata[agentId]=...): turn them into nested objects. */
function formBody(text) {
  const out = {};
  for (const [k, v] of new URLSearchParams(text)) {
    const parts = k.replace(/\]/g, "").split("[");
    let o = out;
    parts.forEach((p, i) => {
      if (i === parts.length - 1) o[p] = v;
      else o = o[p] ??= {};
    });
  }
  return out;
}
const sid = (prefix) => `${prefix}_test_${++stripe.n}`;

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const userJson = (email) => ({
  id: users[email].id, aud: "authenticated", role: "authenticated", email,
  email_confirmed_at: users[email].confirmed ? "2026-01-01T00:00:00Z" : null, app_metadata: { provider: "email" },
  user_metadata: users[email].metadata ?? {}, identities: [{ identity_id: `i_${users[email].id}`, provider: "email" }],
  created_at: "2026-01-01T00:00:00Z", updated_at: new Date().toISOString(),
});
let signupCount = 0;

function issue(email, sessionId = randomBytes(8).toString("hex")) {
  const ttl = users[email].short ? SHORT_SESSION_SECONDS : 3600;
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const at = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: users[email].id, email, exp, iat: exp - ttl, aud: "authenticated", role: "authenticated", session_id: sessionId })}.${randomBytes(16).toString("base64url")}`;
  const rt = randomBytes(24).toString("base64url");
  accessTokens.set(at, { email, sessionId });
  refreshTokens.set(rt, { email, sessionId });
  return { access_token: at, token_type: "bearer", expires_in: ttl, expires_at: exp, refresh_token: rt, user: userJson(email) };
}

/** Signs the user out everywhere, like Supabase's default (global) sign-out. */
function revokeUser(email) {
  for (const m of [accessTokens, refreshTokens]) for (const [k, v] of m) if (v.email === email) m.delete(k);
}

const server = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const raw = Buffer.concat(chunks);
    const body = raw.toString("utf8");
    const url = new URL(req.url, "http://mock");
    const send = (status, json) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(json === undefined ? "" : JSON.stringify(json));
    };
    let data = {};
    try { data = body ? JSON.parse(body) : {}; } catch { /* not JSON */ }

    // ── Control routes for tests ──────────────────────────────────────────
    if (url.pathname === "/__health") return send(200, { ok: true });
    if (url.pathname === "/__reset") { reset(); return send(200, { ok: true }); }
    if (url.pathname === "/__log") return send(200, log);
    if (url.pathname === "/__mode") { mode = data.mode ?? "normal"; return send(200, { mode }); }
    if (url.pathname === "/__password") return send(200, { password: users[data.email]?.password ?? null });
    if (url.pathname === "/__user") return send(200, users[data.email] ? { ...userJson(data.email), confirmed: users[data.email].confirmed } : null);
    if (url.pathname === "/__links") {
      const found = Object.entries(links).filter(([, l]) => l.email === data.email).map(([token, l]) => ({ token, type: l.type }));
      return send(200, found);
    }
    // Have I Been Pwned "range" API stand-in: suffixes for the 5-character SHA-1 prefix, padded
    if (url.pathname.startsWith("/pwned/range/")) {
      const prefix = url.pathname.split("/").pop().toUpperCase();
      log.push({ method: req.method, path: "/pwned/range", grant: null, prefix, at: Date.now() });
      if (mode === "down" || mode === "pwned-down") return send(503, {});
      const lines = BREACHED.map(sha1).filter((h) => h.startsWith(prefix)).map((h) => `${h.slice(5)}:42`);
      for (let i = 0; i < 3; i++) lines.push(`${randomBytes(18).toString("hex").slice(0, 35).toUpperCase()}:0`);
      res.writeHead(200, { "content-type": "text/plain" });
      return res.end(lines.join("\r\n"));
    }

    // ── Storage stand-in: the "listing-photos" bucket ─────────────────────
    // Applies the same rule as prisma/sql/storage-policies.sql: a signed-in user
    // may only write or delete under a first folder named after their own user id.
    if (url.pathname === "/__storage") {
      return send(200, [...objects].map(([key, o]) => ({ key, type: o.type, bytes: o.data.length, owner: o.owner, base64: data.withData ? o.data.toString("base64") : undefined })));
    }
    const PUBLIC = "/storage/v1/object/public/listing-photos/";
    const OBJECT = "/storage/v1/object/listing-photos";
    if (url.pathname.startsWith(PUBLIC) && req.method === "GET") {
      const o = objects.get(decodeURIComponent(url.pathname.slice(PUBLIC.length)));
      if (!o) return send(404, { statusCode: "404", error: "not_found", message: "Object not found" });
      res.writeHead(200, { "content-type": o.type, "cache-control": "public, max-age=31536000" });
      return res.end(o.data);
    }
    if (url.pathname.startsWith(OBJECT)) {
      const s = accessTokens.get((req.headers.authorization ?? "").replace(/^Bearer /, ""));
      const owner = s ? users[s.email].id : null;
      const deny = () => send(403, { statusCode: "403", error: "Unauthorized", message: "new row violates row-level security policy" });
      if (req.method === "POST" || req.method === "PUT") {
        const key = decodeURIComponent(url.pathname.slice(OBJECT.length + 1));
        if (!owner || key.split("/")[0] !== owner) return deny();
        if (objects.has(key)) return send(409, { statusCode: "409", error: "Duplicate", message: "The resource already exists" });
        objects.set(key, { data: raw, type: req.headers["content-type"] ?? "application/octet-stream", owner });
        log.push({ method: req.method, path: "/storage/upload", key, at: Date.now() });
        return send(200, { Key: `listing-photos/${key}`, Id: randomBytes(8).toString("hex") });
      }
      if (req.method === "DELETE") {
        if (!owner) return deny();
        const removed = (data.prefixes ?? []).filter((k) => k.split("/")[0] === owner && objects.delete(k));
        return send(200, removed.map((name) => ({ name })));
      }
    }

    // ── Expo push stand-in: POST /--/api/v2/push/send ─────────────────────
    // Tokens containing "Gone" answer DeviceNotRegistered, like an uninstalled app.
    if (url.pathname === "/__push") return send(200, pushes);
    if (url.pathname === "/--/api/v2/push/send" && req.method === "POST") {
      const list = Array.isArray(data) ? data : [data];
      pushes.push(...list.map((m) => ({ ...m, at: Date.now() })));
      return send(200, { data: list.map((m) => (String(m.to).includes("Gone") ? { status: "error", message: "not registered", details: { error: "DeviceNotRegistered" } } : { status: "ok", id: `tk_${pushes.length}` })) });
    }

    // ── Resend stand-in: POST /emails ──────────────────────────────────────
    if (url.pathname === "/__emails") return send(200, emails);
    if (url.pathname === "/emails" && req.method === "POST") {
      if (req.headers.authorization !== "Bearer re_test_e2e") return send(401, { name: "validation_error", message: "API key is invalid" });
      emails.push({ ...data, at: Date.now() });
      return send(200, { id: `em_${emails.length}` });
    }

    // ── Stripe stand-in: the few /v1 endpoints the site uses ──────────────
    if (url.pathname === "/__stripe") return send(200, { calls: stripe.calls, sessions: [...stripe.sessions.values()], subscriptions: [...stripe.subscriptions.values()] });
    // What Stripe does when the agent pays on Checkout: a subscription with the session's subscription_data
    if (url.pathname === "/__stripe/complete") {
      const cs = stripe.sessions.get(data.session);
      if (!cs) return send(404, {});
      const price = stripe.prices.find((p) => p.id === cs.line_items["0"].price);
      const now = Math.floor(Date.now() / 1000);
      const sub = {
        id: sid("sub"), object: "subscription", customer: cs.customer, status: data.status ?? "active", cancel_at: null,
        metadata: cs.subscription_data?.metadata ?? {},
        items: { object: "list", data: [{ id: sid("si"), price, current_period_end: now + (price.recurring.interval === "year" ? 365 : 30) * 86400 }] },
      };
      stripe.subscriptions.set(sub.id, sub);
      cs.subscription = sub.id;
      cs.status = "complete";
      return send(200, sub);
    }
    // A subscription made outside the site's checkout (e.g. an agent charged twice)
    if (url.pathname === "/__stripe/subscription/create") {
      const price = stripe.prices[0];
      const sub = {
        id: sid("sub"), object: "subscription", customer: data.customer, status: "active", cancel_at: null, metadata: data.metadata ?? {},
        items: { object: "list", data: [{ id: sid("si"), price, current_period_end: Math.floor(Date.now() / 1000) + 30 * 86400 }] },
      };
      stripe.subscriptions.set(sub.id, sub);
      return send(200, sub);
    }
    if (url.pathname === "/__stripe/charge") {
      const c = { id: sid("ch"), object: "charge", customer: data.customer, amount: data.amount ?? 249900, amount_refunded: 0, currency: data.currency ?? "php" };
      stripe.charges.set(c.id, c);
      return send(200, c);
    }
    if (url.pathname === "/__stripe/subscription") {
      const sub = stripe.subscriptions.get(data.id);
      if (!sub) return send(404, {});
      Object.assign(sub, data.changes ?? {});
      return send(200, sub);
    }
    if (url.pathname.startsWith("/__stripe/pages/")) {
      res.writeHead(200, { "content-type": "text/html" });
      return res.end(`<!doctype html><title>Stripe test page</title><h1>Stripe test page</h1><p>${url.pathname}</p>`);
    }
    if (url.pathname.startsWith("/v1/")) {
      if (!/^Bearer sk_test_/.test(req.headers.authorization ?? "")) return send(401, { error: { type: "invalid_request_error", message: "Invalid API Key provided" } });
      const f = req.method === "GET" ? formBody(url.search.slice(1)) : formBody(body);
      stripe.calls.push({ method: req.method, path: url.pathname, body: f, idempotencyKey: req.headers["idempotency-key"] ?? null });
      const self = `http://127.0.0.1:${PORT}`;
      if (url.pathname === "/v1/customers" && req.method === "POST") {
        const c = { id: sid("cus"), object: "customer", email: f.email, name: f.name, metadata: f.metadata ?? {} };
        stripe.customers.set(c.id, c);
        return send(200, c);
      }
      if (url.pathname === "/v1/prices" && req.method === "GET") {
        const keys = Object.values(f.lookup_keys ?? {});
        return send(200, { object: "list", data: stripe.prices.filter((p) => keys.includes(p.lookup_key)), has_more: false });
      }
      if (url.pathname === "/v1/prices" && req.method === "POST") {
        const p = { id: sid("price"), object: "price", currency: f.currency, unit_amount: Number(f.unit_amount), lookup_key: f.lookup_key, recurring: { interval: f.recurring.interval }, metadata: f.metadata ?? {}, active: true };
        stripe.prices.push(p);
        return send(200, p);
      }
      const csPath = url.pathname.match(/^\/v1\/checkout\/sessions\/([^/]+)(\/expire)?$/);
      if (csPath) {
        const cs = stripe.sessions.get(csPath[1]);
        if (!cs) return send(404, { error: { type: "invalid_request_error", message: "No such checkout.session" } });
        if (csPath[2] && req.method === "POST") {
          if (cs.status !== "open") return send(400, { error: { type: "invalid_request_error", message: "Only open sessions can be expired" } });
          cs.status = "expired";
        }
        return send(200, cs);
      }
      if (url.pathname === "/v1/subscriptions" && req.method === "GET") {
        return send(200, { object: "list", data: [...stripe.subscriptions.values()], has_more: false, url: "/v1/subscriptions" });
      }
      if (url.pathname.startsWith("/v1/charges/") && req.method === "GET") {
        const c = stripe.charges.get(url.pathname.split("/").pop());
        return c ? send(200, c) : send(404, { error: { type: "invalid_request_error", message: "No such charge" } });
      }
      if (url.pathname === "/v1/checkout/sessions" && req.method === "POST") {
        const cs = { ...f, id: sid("cs"), object: "checkout.session", subscription: null, status: "open" };
        cs.url = `${self}/__stripe/pages/checkout/${cs.id}`;
        stripe.sessions.set(cs.id, cs);
        return send(200, cs);
      }
      if (url.pathname.startsWith("/v1/subscriptions/") && req.method === "GET") {
        const sub = stripe.subscriptions.get(url.pathname.split("/").pop());
        return sub ? send(200, sub) : send(404, { error: { type: "invalid_request_error", message: "No such subscription" } });
      }
      if (url.pathname === "/v1/billing_portal/sessions" && req.method === "POST") {
        return send(200, { id: sid("bps"), object: "billing_portal.session", customer: f.customer, return_url: f.return_url, url: `${self}/__stripe/pages/portal/${f.customer}` });
      }
      return send(404, { error: { type: "invalid_request_error", message: `not mocked: ${req.method} ${url.pathname}` } });
    }

    if (!url.pathname.startsWith("/auth/v1/")) return send(404, { msg: "not found" });
    const grant = url.searchParams.get("grant_type");
    log.push({ method: req.method, path: url.pathname, grant, email: (data.email ?? "").toLowerCase() || undefined, at: Date.now() });

    if (mode === "hang") return; // never answers
    if (mode === "down") return send(503, { code: 503, error_code: "unexpected_failure", msg: "Service Unavailable" });

    const bearer = (req.headers.authorization ?? "").replace(/^Bearer /, "");

    if (url.pathname === "/auth/v1/token" && grant === "password") {
      const u = users[(data.email ?? "").toLowerCase()];
      if (u && u.password && u.password === data.password && !u.confirmed) {
        return send(400, { code: 400, error_code: "email_not_confirmed", msg: "Email not confirmed" });
      }
      if (u && u.password && u.password === data.password) return send(200, issue(data.email.toLowerCase()));
      return send(400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
    }
    if (url.pathname === "/auth/v1/token" && grant === "refresh_token") {
      const s = refreshTokens.get(data.refresh_token);
      if (!s) return send(400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token: Refresh Token Not Found" });
      refreshTokens.delete(data.refresh_token); // rotation: each refresh token works once
      return send(200, issue(s.email, s.sessionId));
    }
    if (url.pathname === "/auth/v1/user" && req.method === "GET") {
      const s = accessTokens.get(bearer);
      return s ? send(200, userJson(s.email)) : send(403, { code: 403, error_code: "bad_jwt", msg: "invalid JWT: unable to parse or verify signature" });
    }
    if (url.pathname === "/auth/v1/user" && req.method === "PUT") {
      const s = accessTokens.get(bearer);
      if (!s) return send(401, { code: 401, error_code: "no_authorization", msg: "This endpoint requires a valid Bearer token" });
      if (typeof data.password === "string") {
        if (data.password.length < 6) return send(422, { code: 422, error_code: "weak_password", msg: "Password should be at least 6 characters." });
        if (data.password === users[s.email].password) return send(422, { code: 422, error_code: "same_password", msg: "New password should be different from the old password." });
        users[s.email].password = data.password;
      }
      return send(200, userJson(s.email));
    }
    if (url.pathname === "/auth/v1/logout") {
      const s = accessTokens.get(bearer);
      if (s) revokeUser(s.email);
      res.writeHead(204);
      return res.end();
    }
    if (url.pathname === "/auth/v1/verify" && req.method === "POST") {
      const link = links[data.token_hash];
      const typeMatches = link && (link.type === data.type || (link.type === "signup" && (data.type === "email" || data.type === "signup")));
      if (!typeMatches) return send(403, { code: 403, error_code: "otp_expired", msg: "Email link is invalid or has expired" });
      delete links[data.token_hash]; // one-time
      users[link.email].confirmed = true;
      return send(200, issue(link.email));
    }
    // OAuth server: "auth-ok" is a request of the CRM, which the user confirms once
    const oauth = /^\/auth\/v1\/oauth\/authorizations\/([\w-]+)(\/consent)?$/.exec(url.pathname);
    if (oauth) {
      const s = accessTokens.get(bearer);
      if (!s) return send(401, { code: 401, error_code: "no_authorization", msg: "This endpoint requires a valid Bearer token" });
      if (oauth[1] !== "auth-ok") return send(404, { code: 404, error_code: "oauth_authorization_not_found", msg: "authorization not found" });
      const done = (answer) => send(200, { redirect_url: `${process.env.MOCK_SITE_URL}/api/health?${answer}` });
      if (oauth[2]) {
        if (data.action === "approve") users[s.email].consented = true;
        return done(data.action === "approve" ? "code=allowed" : "error=access_denied");
      }
      if (users[s.email].consented) return done("code=allowed");
      return send(200, { authorization_id: oauth[1], redirect_uri: process.env.MOCK_SITE_URL, client: { id: "crm", name: "The CRM", uri: "", logo_uri: "" }, user: { id: users[s.email].id, email: s.email }, scope: "openid email profile" });
    }
    if (url.pathname === "/auth/v1/recover") return send(200, {});
    // Sign-up with "Confirm email" on, as in the real project
    if (url.pathname === "/auth/v1/signup") {
      const email = (data.email ?? "").toLowerCase();
      if (typeof data.password !== "string" || data.password.length < 6) {
        return send(422, { code: 422, error_code: "weak_password", msg: "Password should be at least 6 characters." });
      }
      const existing = users[email];
      if (existing?.confirmed) {
        // Real Supabase hides that the account exists: a fake user with no identities, no email sent
        return send(200, { id: randomBytes(8).toString("hex"), aud: "authenticated", role: "authenticated", email, identities: [], user_metadata: {}, created_at: new Date().toISOString() });
      }
      if (!existing) users[email] = { id: `u_signup_${++signupCount}`, password: data.password, confirmed: false, metadata: data.data ?? {} };
      links[`confirm-${randomBytes(6).toString("hex")}`] = { type: "signup", email };
      return send(200, userJson(email));
    }
    send(404, { msg: `not mocked: ${req.method} ${url.pathname}` });
  });
});

server.listen(PORT, "127.0.0.1", () => console.log(`mock auth on ${PORT}`));
