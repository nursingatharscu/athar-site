export type AcademicYear = 1 | 2 | 3 | 4;

export type TermKey =
  | "semester-1"
  | "semester-2"
  | "women"
  | "children"
  | "psychology-management"
  | "geriatrics-community";

export type TermInfo = { key: TermKey; label: string };
export type AcademicYearInfo = {
  number: AcademicYear;
  label: string;
  terms: readonly TermInfo[];
};

const STANDARD_TERMS: readonly TermInfo[] = [
  { key: "semester-1", label: "الترم الأول" },
  { key: "semester-2", label: "الترم الثاني" },
];

export const ACADEMIC_YEARS: readonly AcademicYearInfo[] = [
  { number: 1, label: "السنة الأولى", terms: STANDARD_TERMS },
  { number: 2, label: "السنة الثانية", terms: STANDARD_TERMS },
  {
    number: 3,
    label: "السنة الثالثة",
    terms: [
      { key: "women", label: "ترم نسا" },
      { key: "children", label: "ترم أطفال" },
    ],
  },
  {
    number: 4,
    label: "السنة الرابعة",
    terms: [
      { key: "psychology-management", label: "ترم نفسية وإدارة" },
      { key: "geriatrics-community", label: "ترم مسنين وصحة مجتمع" },
    ],
  },
] as const;

export function getAcademicYear(year: number) {
  return ACADEMIC_YEARS.find((item) => item.number === year);
}

export function getTermsForYear(year: number): readonly TermInfo[] {
  return getAcademicYear(year)?.terms ?? [];
}

export function getTermInfo(year: number, term: string) {
  return getTermsForYear(year).find((item) => item.key === term);
}

export function isAcademicYear(value: number): value is AcademicYear {
  return ACADEMIC_YEARS.some((item) => item.number === value);
}

export function isTermForYear(year: number, term: string): term is TermKey {
  return getTermsForYear(year).some((item) => item.key === term);
}

export function makeTermFavoriteId(year: number, term: string) {
  return `${year}:${term}`;
}

export function parseTermFavoriteId(id: string): { year: number; term: string } | null {
  const separator = id.indexOf(":");
  if (separator < 1) return null;
  const year = Number(id.slice(0, separator));
  const term = id.slice(separator + 1);
  return isAcademicYear(year) && isTermForYear(year, term) ? { year, term } : null;
}
