export type FavoriteKind = "term" | "subject" | "summary";
export type Favorite = { kind: FavoriteKind; id: string };

export const FAVORITES_STORAGE_KEY = "athar:favorites:v1";

export function toggleFavoriteInList(favorites: Favorite[], favorite: Favorite): Favorite[] {
  const exists = favorites.some((item) => item.kind === favorite.kind && item.id === favorite.id);
  return exists
    ? favorites.filter((item) => item.kind !== favorite.kind || item.id !== favorite.id)
    : [...favorites, favorite];
}

export function readFavorites(storage?: Pick<Storage, "getItem"> | null): Favorite[] {
  let target: Pick<Storage, "getItem"> | null;
  try {
    target = storage === undefined ? (typeof window !== "undefined" ? window.localStorage : null) : storage;
  } catch {
    return [];
  }
  if (!target) return [];
  try {
    const value: unknown = JSON.parse(target.getItem(FAVORITES_STORAGE_KEY) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter(
      (item): item is Favorite =>
        item !== null &&
        typeof item === "object" &&
        (item.kind === "term" || item.kind === "subject" || item.kind === "summary") &&
        typeof item.id === "string",
    );
  } catch {
    return [];
  }
}
