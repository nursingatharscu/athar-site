import { forward } from './_forward.js';

const s = (v, n) => String(v ?? '').slice(0, n);

export default function handler(req, res) {
  return forward(req, res, {
    envName: 'N8N_REGISTER_URL',
    pick: (b) => ({ email: s(b.email, 120), name: s(b.name, 60), year: Number(b.year), term: s(b.term, 40), hp: '' }),
  });
}
