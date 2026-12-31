// أدوات مشتركة لدوال التسجيل والاقتراحات: حد محاولات + تمرير آمن إلى n8n.
const hits = new Map();

export function tooMany(ip, max = 8, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

export async function forward(req, res, { envName, pick, max = 8 }) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false });
    return;
  }
  const target = process.env[envName];
  if (!target) {
    res.status(500).json({ ok: false, error: 'not configured' });
    return;
  }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (tooMany(ip, max)) {
    res.status(429).json({ ok: false, error: 'rate' });
    return;
  }
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body && typeof body === 'object' ? body : {};
  // حقل مخفي: لو اتملى فهو بوت. نرد بنجاح شكلي من غير ما نمرر أي حاجة.
  if (String(body.hp || '').length > 0) {
    res.status(200).json({ ok: true });
    return;
  }
  try {
    const upstream = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pick(body)),
    });
    const data = await upstream.json().catch(() => ({ ok: false }));
    res.status(upstream.ok ? 200 : upstream.status === 400 ? 400 : 502).json(data);
  } catch {
    res.status(502).json({ ok: false, error: 'unavailable' });
  }
}
