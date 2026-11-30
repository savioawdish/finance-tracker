'use strict';

const API_KEY = 'FT-Savio2026';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS });
    }

    // Auth check
    const auth = request.headers.get('Authorization') || '';
    if (auth !== `Bearer ${API_KEY}`) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const url = new URL(request.url);
    // path: /api/2026-11
    const month = url.pathname.replace(/^\/api\//, '');

    if (!month.match(/^\d{4}-\d{2}$/)) {
      return json({ error: 'Invalid month — use YYYY-MM' }, 400);
    }

    if (request.method === 'GET') {
      const row = await env.DB.prepare(
        'SELECT payload FROM data WHERE month = ?'
      ).bind(month).first();
      return json(row ? JSON.parse(row.payload) : null);
    }

    if (request.method === 'PUT') {
      const body = await request.text();
      // Validate JSON
      try { JSON.parse(body); } catch { return json({ error: 'Invalid JSON' }, 400); }
      await env.DB.prepare(
        'INSERT OR REPLACE INTO data (month, payload) VALUES (?, ?)'
      ).bind(month, body).run();
      return json({ ok: true });
    }

    return json({ error: 'Method not allowed' }, 405);
  },
};
