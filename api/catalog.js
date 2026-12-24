// Vercel Function: يجيب الكتالوج من n8n (اللي بيقرأ Notion) ويحتفظ به في كاش Vercel دقيقة.
// الطلاب بيكلموا الكاش، فمفيش ضغط على n8n ولا على Notion.
export default async function handler(req, res) {
  const source = process.env.N8N_CATALOG_URL;
  if (!source) {
    res.status(500).json({ error: "N8N_CATALOG_URL is not set" });
    return;
  }
  try {
    const upstream = await fetch(source, { headers: { Accept: "application/json" } });
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
    const data = await upstream.json();
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=86400, stale-if-error=86400");
    res.status(200).json(data);
  } catch {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "catalog unavailable" });
  }
}
