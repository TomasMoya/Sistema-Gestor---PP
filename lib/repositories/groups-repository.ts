import { apiFetch } from "../supabase-browser";
import type { Group } from "@/types/group";

export interface CreateGroupInput {
  nombre: string;
}

export interface GroupsRepository {
  listGroups(): Promise<Group[]>;
  createGroup(input: CreateGroupInput): Promise<Group>;
}

export const groupsRepository: GroupsRepository = {
  async listGroups() {
    const res = await apiFetch("/api/groups");
    if (!res.ok) throw new Error("No se pudieron cargar los grupos");
    return res.json();
  },

  async createGroup(input) {
    const res = await apiFetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error("No se pudo crear el grupo");
    return res.json();
  },
};
