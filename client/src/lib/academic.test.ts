import { describe, expect, it } from "vitest";
import { ACADEMIC_YEARS, getTermInfo, makeTermFavoriteId, parseTermFavoriteId } from "./academic";
import { toggleFavoriteInList, readFavorites, FAVORITES_STORAGE_KEY } from "./favorites";

describe("academic year catalog", () => {
  it("defines the requested two-term structure for all four years", () => {
    expect(ACADEMIC_YEARS.map((year) => year.terms.map((term) => term.label))).toEqual([
      ["الترم الأول", "الترم الثاني"],
      ["الترم الأول", "الترم الثاني"],
      ["ترم نسا", "ترم أطفال"],
      ["ترم نفسية وإدارة", "ترم مسنين وصحة مجتمع"],
    ]);
  });

  it("uses stable favorite routes only for valid year-term pairs", () => {
    const id = makeTermFavoriteId(4, "geriatrics-community");
    expect(parseTermFavoriteId(id)).toEqual({ year: 4, term: "geriatrics-community" });
    expect(parseTermFavoriteId("4:semester-1")).toBeNull();
    expect(getTermInfo(3, "women")?.label).toBe("ترم نسا");
  });
});

describe("local favorites", () => {
  it("adds and removes by both kind and id", () => {
    const term = { kind: "term" as const, id: "4:geriatrics-community" };
    const subject = { kind: "subject" as const, id: "same-id" };
    const withBoth = toggleFavoriteInList([subject], term);
    expect(withBoth).toEqual([subject, term]);
    expect(toggleFavoriteInList(withBoth, term)).toEqual([subject]);
  });

  it("reads only valid favorite entries and tolerates broken stored JSON", () => {
    const store = (value: string) => ({ getItem: (key: string) => key === FAVORITES_STORAGE_KEY ? value : null });
    expect(readFavorites(store('[{"kind":"summary","id":"one"},{"kind":"unknown","id":"x"}]'))).toEqual([
      { kind: "summary", id: "one" },
    ]);
    expect(readFavorites(store("not-json"))).toEqual([]);
  });
});
