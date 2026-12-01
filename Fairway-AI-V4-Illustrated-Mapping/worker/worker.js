// Fairway AI: tiny GolfCore proxy for a Cloudflare Worker (free plan).
// The GolfCore API key lives ONLY in the Worker secret GOLFCORE_KEY. It is never sent to the browser.
// Settings the Worker needs (Cloudflare dashboard, Settings, Variables and Secrets):
//   GOLFCORE_KEY   (type: Secret)  your free GolfCore API key
//   ALLOWED_ORIGIN (type: Text)    your site, e.g. https://yourname.github.io   (no trailing slash, no path)
const UPSTREAM = 'https://api.golfcore.org';
const PATHS = /^\/v1\/(courses(\/[a-z0-9-]{1,120})?|usage|status)$/;
const PASS = ['Content-Type', 'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset', 'Retry-After'];

export default {
  async fetch(request, env) {
    const allow = String(env.ALLOWED_ORIGIN || '').trim().replace(/\/+$/, '');
    const cors = (h) => {
      h.set('Access-Control-Allow-Origin', allow);
      h.set('Vary', 'Origin');
      h.set('Access-Control-Expose-Headers', 'X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After');
      return h;
    };
    const json = (obj, status) => new Response(JSON.stringify(obj), { status, headers: cors(new Headers({ 'Content-Type': 'application/json' })) });

    if (!env.GOLFCORE_KEY || !allow) return json({ error: 'worker_not_configured' }, 500);
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') {
      if (origin !== allow) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors(new Headers({ 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': 'Accept', 'Access-Control-Max-Age': '86400' })) });
    }
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
    if (origin !== allow) return json({ error: 'origin_not_allowed' }, 403);
    const url = new URL(request.url);
    if (!PATHS.test(url.pathname)) return json({ error: 'path_not_allowed' }, 404);

    let up;
    try {
      up = await fetch(UPSTREAM + url.pathname + url.search, { headers: { Accept: 'application/json', Authorization: 'Bearer ' + env.GOLFCORE_KEY } });
    } catch (e) {
      return json({ error: 'upstream_unreachable' }, 502);
    }
    const h = new Headers();
    PASS.forEach((n) => { const v = up.headers.get(n); if (v) h.set(n, v); });
    return new Response(up.body, { status: up.status, headers: cors(h) });
  },
};
