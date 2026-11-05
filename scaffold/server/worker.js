// Scaffold Design Check backend. Paste this whole file into a Cloudflare Worker.
// Holds the Anthropic API key and the shared records, so neither is in the public website.
// Settings needed (see SETUP.md): D1 binding "DB", secrets ANTHROPIC_API_KEY, ADMIN_CODE, TEAM_CODE.

const ALLOWED_ORIGIN = "https://crisostom2124.github.io";
const MODELS = { read: "claude-opus-5-5", compare: "claude-sonnet-5-5" }; // read = P.E. design, compare = site photos
const MAX_TOKENS = 12000;
const MAX_AI_BYTES = 30 * 1024 * 1024;
const MAX_DOC_BYTES = 1900000; // D1 allows 2 MB per value
const COLLECTIONS = ["designs", "checks"];

let tableReady = false;
async function ensureTable(db) {
  if (tableReady) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS docs (coll TEXT NOT NULL, id TEXT NOT NULL, summary TEXT, body TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY (coll, id))").run();
  tableReady = true;
}
function cors(req) {
  const origin = req.headers.get("Origin") || "";
  const allowed = origin === ALLOWED_ORIGIN || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    "Access-Control-Allow-Origin": allowed ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    "Access-Control-Allow-Headers": "content-type,x-access-code,x-summary",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}
function sameText(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function roleOf(req, env) {
  const code = req.headers.get("x-access-code") || "";
  if (sameText(code, env.ADMIN_CODE)) return "admin";
  if (sameText(code, env.TEAM_CODE)) return "team";
  return null;
}
export default {
  async fetch(req, env) {
    const headers = cors(req);
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...headers, "content-type": "application/json" } });
    const raw = (text) => new Response(text, { headers: { ...headers, "content-type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean);

    // Setup check: says what is configured, never the values.
    if (parts[0] === "health") return json({ ok: true, database: !!env.DB, apiKey: !!env.ANTHROPIC_API_KEY, adminCode: !!env.ADMIN_CODE, teamCode: !!env.TEAM_CODE });

    const role = roleOf(req, env);
    if (!role) return json({ error: "bad_code" }, 401);
    if (parts[0] === "login") return json({ role });

    if (parts[0] === "ai" && req.method === "POST") {
      const task = url.searchParams.get("task");
      if (!MODELS[task]) return json({ error: "bad_task" }, 400);
      if (task === "read" && role !== "admin") return json({ error: "admin_only" }, 403);
      if (!env.ANTHROPIC_API_KEY) return json({ error: "no_api_key" }, 500);
      if (Number(req.headers.get("content-length") || 0) > MAX_AI_BYTES) return json({ error: "too_large" }, 413);
      // The page sends the rest of the request after the opening brace. It is not parsed here, which keeps CPU use inside the free plan.
      const prefix = `{"model":${JSON.stringify(MODELS[task])},"max_tokens":${MAX_TOKENS},`;
      const upstream = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
        body: new Blob([prefix, await req.arrayBuffer()]),
      });
      return new Response(upstream.body, { status: upstream.status, headers: { ...headers, "content-type": "application/json" } });
    }

    if (parts[0] === "docs" && COLLECTIONS.includes(parts[1])) {
      if (!env.DB) return json({ error: "no_database" }, 500);
      await ensureTable(env.DB);
      const coll = parts[1], id = parts[2];
      if (id && !/^[A-Za-z0-9_-]{1,64}$/.test(id)) return json({ error: "bad_id" }, 400);

      if (req.method === "GET" && !id) {
        if (coll === "designs") {
          const { results } = await env.DB.prepare("SELECT id, body FROM docs WHERE coll = 'designs' ORDER BY updated DESC").all();
          return raw("[" + results.map(r => `{"id":${JSON.stringify(r.id)},"doc":${r.body}}`).join(",") + "]");
        }
        const { results } = await env.DB.prepare("SELECT id, summary FROM docs WHERE coll = 'checks' ORDER BY updated DESC LIMIT 300").all();
        return raw("[" + results.map(r => `{"id":${JSON.stringify(r.id)},"doc":${r.summary || "{}"}}`).join(",") + "]");
      }
      if (req.method === "GET") {
        const row = await env.DB.prepare("SELECT body FROM docs WHERE coll = ? AND id = ?").bind(coll, id).first();
        return row ? raw(row.body) : json({ error: "not_found" }, 404);
      }
      if (req.method === "PUT" && id) {
        if (coll === "designs" && role !== "admin") return json({ error: "admin_only" }, 403);
        const body = await req.text();
        if (body.length > MAX_DOC_BYTES) return json({ error: "too_large" }, 413);
        if (body[0] !== "{") return json({ error: "bad_body" }, 400);
        const now = new Date().toISOString();
        if (coll === "checks") {
          // Signed checks are permanent: they can be added, never changed.
          const summary = decodeURIComponent(req.headers.get("x-summary") || "{}");
          const r = await env.DB.prepare("INSERT OR IGNORE INTO docs (coll, id, summary, body, updated) VALUES ('checks', ?, ?, ?, ?)").bind(id, summary, body, now).run();
          if (!r.meta.changes) return json({ error: "exists" }, 409);
        } else {
          await env.DB.prepare("INSERT INTO docs (coll, id, summary, body, updated) VALUES ('designs', ?, NULL, ?, ?) ON CONFLICT (coll, id) DO UPDATE SET body = excluded.body, updated = excluded.updated").bind(id, body, now).run();
        }
        return json({ ok: true });
      }
    }
    return json({ error: "not_found" }, 404);
  },
};
