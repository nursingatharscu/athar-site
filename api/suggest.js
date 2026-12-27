import { forward } from './_forward.js';

const s = (v, n) => String(v ?? '').slice(0, n);

export default function handler(req, res) {
  return forward(req, res, {
    envName: 'N8N_SUGGEST_URL',
    pick: (b) => ({
      title: s(b.title, 140), year: Number(b.year), term: s(b.term, 40), subject: s(b.subject, 80),
      category: s(b.category, 40), url: s(b.url, 500), hp: '',
    }),
  });
}
