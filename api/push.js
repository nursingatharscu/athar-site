import { forward } from './_forward.js';

const s = (v, n) => String(v ?? '').slice(0, n);

// اشتراك المتصفح في الإشعارات (أو إلغاؤه) ← n8n
export default function handler(req, res) {
  return forward(req, res, {
    envName: 'N8N_PUSH_URL',
    max: 40,
    pick: (b) => {
      const sub = b.subscription && typeof b.subscription === 'object' ? b.subscription : {};
      const keys = sub.keys || {};
      return {
        action: b.action === 'unsubscribe' ? 'unsubscribe' : 'subscribe',
        endpoint: s(sub.endpoint || b.endpoint, 700),
        p256dh: s(keys.p256dh, 200),
        auth: s(keys.auth, 80),
        term: s(b.term, 60),
        favs: Array.isArray(b.favs) ? b.favs.slice(0, 40).map((x) => s(x, 40)).join(',') : '',
        hp: '',
      };
    },
  });
}
