import * as webpush from 'web-push';

// مفتاح عام (ليس سرياً). المفتاح الخاص في متغير VAPID_PRIVATE_KEY على Vercel.
const PUBLIC_KEY = 'BLUrRczcQKKNqp3KhHYSerVPljKlwU2XP7hUdK7z5uIf2E49P-ZuPRea9O59z6bpzyxjC2UUIwmOWOSkFAK0khM';
const SUBJECT = 'mailto:eslam.ashraf.elsaid@gmail.com';
const s = (v, n) => String(v ?? '').slice(0, n);

// يستدعيه n8n فقط (بسر مشترك) ليرسل الإشعارات ويرجّع الاشتراكات المنتهية.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false });
    return;
  }
  const secret = process.env.PUSH_SEND_SECRET;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!secret || !privateKey) {
    res.status(500).json({ ok: false, error: 'not configured' });
    return;
  }
  if (req.headers['x-push-secret'] !== secret) {
    res.status(401).json({ ok: false });
    return;
  }
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body && typeof body === 'object' ? body : {};
  const subs = Array.isArray(body.subscriptions) ? body.subscriptions.slice(0, 150) : [];
  const p = body.payload || {};
  const payload = JSON.stringify({ title: s(p.title, 80), body: s(p.body, 160), url: s(p.url, 300), tag: s(p.tag, 60) });

  webpush.setVapidDetails(SUBJECT, PUBLIC_KEY, privateKey);
  const expired = [];
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < subs.length; i += 15) {
    await Promise.all(subs.slice(i, i + 15).map(async (x) => {
      try {
        await webpush.sendNotification(
          { endpoint: s(x.endpoint, 700), keys: { p256dh: s(x.p256dh, 200), auth: s(x.auth, 80) } },
          payload,
          { TTL: 60 * 60 * 24, urgency: 'normal', timeout: 8000 },
        );
        sent += 1;
      } catch (error) {
        if (error && (error.statusCode === 404 || error.statusCode === 410)) expired.push(x.endpoint);
        else failed += 1;
      }
    }));
  }
  res.status(200).json({ ok: true, sent, failed, expired });
}
