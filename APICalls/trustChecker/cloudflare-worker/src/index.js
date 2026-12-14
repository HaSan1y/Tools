import { PRIVACY_POLICY } from './privacy-policy.js';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function normalizeDomain(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) return null;
  try {
    const candidate = /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
    return hostname && hostname.includes(".") ? hostname : null;
  } catch {
    return null;
  }
}

async function readStats(env, domain) {
  const row = await env.DB.prepare(
    "SELECT AVG(rating) AS communityRating, COUNT(*) AS votes FROM ratings WHERE domain = ?",
  ).bind(domain).first();
  const votes = Number(row?.votes || 0);
  return {
    communityRating: votes ? Number(row?.communityRating).toFixed(2) : null,
    votes,
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/privacy") {
      return new Response(PRIVACY_POLICY, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=3600",
          "x-content-type-options": "nosniff",
          "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
        },
      });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
        },
      });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true });
    }

    if (request.method !== "POST" || !["/check", "/rate"].includes(url.pathname)) {
      return json({ error: "Not found" }, 404);
    }

    let body;
    try {
      const raw = await request.text();
      if (raw.length > 16_384) return json({ error: "Request body too large" }, 413);
      body = JSON.parse(raw);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid JSON object");
    } catch {
      return json({ error: "Invalid JSON body" }, 400);
    }

    const domain = normalizeDomain(body.url);
    if (!domain) return json({ error: "Invalid url" }, 400);

    try {
      if (url.pathname === "/check") return json(await readStats(env, domain));

      const rating = body.rating;
      if (typeof rating !== "number" || !Number.isInteger(rating) || (rating !== 0 && rating !== 1)) {
        return json({ error: "Rating must be 0 or 1" }, 400);
      }

      await env.DB.prepare("INSERT INTO ratings (domain, rating) VALUES (?, ?)")
        .bind(domain, rating)
        .run();
      const stats = await readStats(env, domain);
      return json({ ok: true, ...stats, domain });
    } catch (error) {
      console.error("D1 request failed", error instanceof Error ? error.message : "unknown error");
      return json({ error: "Database request failed" }, 500);
    }
  },
};
