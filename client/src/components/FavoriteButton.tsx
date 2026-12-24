import { Star } from "lucide-react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import type { FavoriteKind } from "@/lib/favorites";

export default function FavoriteButton({ kind, id, label }: { kind: FavoriteKind; id: string; label: string }) {
  const { isFavorite, toggleFavorite } = useWorkspace();
  const active = isFavorite(kind, id);
  return (
    <button
      className={`favorite-button${active ? " is-favorite" : ""}`}
      type="button"
      aria-pressed={active}
      aria-label={active ? `إزالة ${label} من المفضلة` : `إضافة ${label} إلى المفضلة`}
      title={active ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
      onClick={() => toggleFavorite(kind, id)}
    >
      <Star size={17} fill={active ? "currentColor" : "none"} />
    </button>
  );
}
