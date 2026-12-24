import type { AcademicYear, TermKey } from "@/lib/academic";

export type Subject = {
  id: string;
  name: string;
  academic_year: AcademicYear;
  term: TermKey;
  sort_order: number;
  created_at: string;
};

export type Summary = {
  id: string;
  subject_id: string;
  title: string;
  english_title: string;
  drive_url: string;
  category: string;
  keywords: string[];
  created_at: string;
};

export type Catalog = { updated_at: string; subjects: Subject[]; summaries: Summary[] };

export const CATALOG_URL = (import.meta.env.VITE_CATALOG_URL as string | undefined) || "/api/catalog";
const CACHE_KEY = "athar:catalog:v1";

export const DEFAULT_ABOUT = {
  title: "عن Mr Eslam",
  intro: "أؤمن إن المعرفة لما تتشارك، أثرها بيكبر.",
  story:
    "من هنا بدأت فكرة «أثر»: مساحة بسيطة تجمع تلخيصات مرتبة، وتسهّل على زملائي الوصول للمعلومة وقت ما يحتاجوها. أتمنى تكون المنصة خطوة تساعدنا نتعلم مع بعض، ونترك أثرًا طيبًا في رحلتنا العلمية.",
};

function isCatalog(value: unknown): value is Catalog {
  const v = value as Catalog | null;
  return !!v && Array.isArray(v.subjects) && Array.isArray(v.summaries);
}

export function readCachedCatalog(): Catalog | null {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(CACHE_KEY) ?? "null");
    return isCatalog(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function fetchCatalog(): Promise<Catalog> {
  const response = await fetch(CATALOG_URL, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`catalog ${response.status}`);
  const data: unknown = await response.json();
  if (!isCatalog(data)) throw new Error("catalog shape");
  const catalog: Catalog = {
    updated_at: data.updated_at,
    subjects: data.subjects,
    summaries: data.summaries.map((s) => ({ ...s, keywords: s.keywords ?? [], english_title: s.english_title ?? "", category: s.category ?? "" })),
  };
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(catalog));
  } catch {
    // Cache is optional.
  }
  return catalog;
}
