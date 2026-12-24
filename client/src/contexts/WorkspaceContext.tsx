import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchCatalog, readCachedCatalog, Subject, Summary } from "@/lib/catalog";
import { readFavorites, toggleFavoriteInList, FAVORITES_STORAGE_KEY } from "@/lib/favorites";
import type { Favorite, FavoriteKind } from "@/lib/favorites";

interface WorkspaceValue {
  subjects: Subject[];
  summaries: Summary[];
  favorites: Favorite[];
  isFavorite: (kind: FavoriteKind, id: string) => boolean;
  toggleFavorite: (kind: FavoriteKind, id: string) => void;
  loading: boolean;
  loadError: string;
  refresh: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const cached = useMemo(() => readCachedCatalog(), []);
  const [subjects, setSubjects] = useState<Subject[]>(cached?.subjects ?? []);
  const [summaries, setSummaries] = useState<Summary[]>(cached?.summaries ?? []);
  const [favorites, setFavorites] = useState<Favorite[]>(() => readFavorites());
  const [loading, setLoading] = useState(!cached);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Favorites stay usable for this session when browser storage is unavailable.
    }
  }, [favorites]);

  const refresh = useCallback(async () => {
    setLoadError("");
    try {
      const catalog = await fetchCatalog();
      setSubjects(catalog.subjects);
      setSummaries(catalog.summaries);
    } catch {
      // Keep showing the last cached copy if there is one.
      if (!readCachedCatalog()) setLoadError("تعذّر تحميل المحتوى الآن. أعد المحاولة بعد قليل.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 120_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const value = useMemo<WorkspaceValue>(() => ({
    subjects,
    summaries,
    favorites,
    isFavorite: (kind, id) => favorites.some((item) => item.kind === kind && item.id === id),
    toggleFavorite: (kind, id) => setFavorites((current) => toggleFavoriteInList(current, { kind, id })),
    loading,
    loadError,
    refresh,
  }), [subjects, summaries, favorites, loading, loadError, refresh]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return context;
}
