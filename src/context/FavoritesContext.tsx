import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { backend } from "../lib/backend";

interface FavoritesValue {
  favorites: ReadonlySet<string>;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
}

const FavoritesContext = createContext<FavoritesValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const notify = useToast();
  const userId = user?.id ?? null;
  const [ids, setIds] = useState<Set<string>>(() => new Set());
  const idsRef = useRef(ids);

  useEffect(() => {
    idsRef.current = ids;
  }, [ids]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    backend
      .listFavorites()
      .then((list) => {
        if (!cancelled) setIds(new Set(list));
      })
      .catch(() => {
        // Non-fatal: library still works if favorites fail to load.
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const toggleFavorite = useCallback(
    (id: string) => {
      const wasFavorite = idsRef.current.has(id);
      const nextFavorite = !wasFavorite;

      setIds((prev) => {
        const next = new Set(prev);
        if (nextFavorite) next.add(id);
        else next.delete(id);
        return next;
      });

      backend.setFavorite(id, nextFavorite).catch(() => {
        // Roll back if the backend request failed.
        setIds((prev) => {
          const reverted = new Set(prev);
          if (wasFavorite) reverted.add(id);
          else reverted.delete(id);
          return reverted;
        });
        notify("Couldn't update favorite.");
      });
    },
    [notify]
  );

  const value = useMemo<FavoritesValue>(
    () => ({
      favorites: ids,
      isFavorite: (id) => ids.has(id),
      toggleFavorite,
    }),
    [ids, toggleFavorite]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used inside <FavoritesProvider>");
  return ctx;
}
