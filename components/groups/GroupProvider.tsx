"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { groupsRepository } from "@/lib/repositories/groups-repository";
import { setActiveGroupScope } from "@/lib/supabase-browser";
import type { Group } from "@/types/group";

const STORAGE_KEY = "gp-active-group-id";

interface GroupContextValue {
  groups: Group[];
  /** `null` = contexto personal. */
  activeGroupId: string | null;
  activeGroup: Group | null;
  setActiveGroupId: (id: string | null) => void;
  refreshGroups: () => Promise<void>;
  loading: boolean;
}

const GroupContext = createContext<GroupContextValue | null>(null);

/**
 * Contexto activo del switcher "Grupos" del rail/barra de navegación: personal o un grupo de
 * gestión. `apiFetch` (ver `lib/supabase-browser.ts`) lee el grupo activo para scopear cada
 * llamada a `/api/*` sola, así que alcanza con que cada pantalla re-ejecute su carga cuando
 * `activeGroupId` cambia (no hace falta pasarlo a mano por cada repositorio).
 */
export function GroupProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [activeGroupId, setActiveGroupIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshGroups = useCallback(async () => {
    const list = await groupsRepository.listGroups();
    setGroups(list);
  }, []);

  useEffect(() => {
    // Lee localStorage solo tras montar (mismo patrón que `ThemeToggle`): el primer render del
    // cliente debe coincidir con el del servidor, que no conoce el grupo activo guardado.
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveGroupIdState(stored);
      setActiveGroupScope(stored);
    }
    refreshGroups().finally(() => setLoading(false));
  }, [refreshGroups]);

  // Si el grupo activo guardado ya no existe (se eliminó o se dejó de pertenecer), vuelve a Personal.
  useEffect(() => {
    if (loading || !activeGroupId) return;
    if (!groups.some((g) => g.id === activeGroupId)) {
      setActiveGroupId(null);
    }
  }, [loading, activeGroupId, groups]);

  function setActiveGroupId(id: string | null) {
    setActiveGroupIdState(id);
    setActiveGroupScope(id);
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  }

  const activeGroup = activeGroupId ? (groups.find((g) => g.id === activeGroupId) ?? null) : null;

  return (
    <GroupContext.Provider value={{ groups, activeGroupId, activeGroup, setActiveGroupId, refreshGroups, loading }}>
      {children}
    </GroupContext.Provider>
  );
}

export function useGroupContext(): GroupContextValue {
  const ctx = useContext(GroupContext);
  if (!ctx) throw new Error("useGroupContext debe usarse dentro de GroupProvider");
  return ctx;
}
