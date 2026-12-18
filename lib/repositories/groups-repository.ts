import { apiFetch } from "../supabase-browser";
import type { Group, GroupRole } from "@/types/group";

export interface CreateGroupInput {
  nombre: string;
}

export interface GroupMemberInfo {
  user_id: string;
  role: GroupRole;
  nombre: string | null;
  apellido: string | null;
  email: string;
}

export interface GroupsRepository {
  listGroups(): Promise<Group[]>;
  createGroup(input: CreateGroupInput): Promise<Group>;
  listMembers(groupId: string): Promise<GroupMemberInfo[]>;
  /** Manda el mail de invitación (vía Resend) a ese correo para sumarse al grupo. */
  inviteMember(groupId: string, email: string): Promise<void>;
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

  async listMembers(groupId) {
    const res = await apiFetch(`/api/groups/${groupId}/members`);
    if (!res.ok) throw new Error("No se pudieron cargar los miembros");
    return res.json();
  },

  async inviteMember(groupId, email) {
    const res = await apiFetch(`/api/groups/${groupId}/invitations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error(data?.error ?? "No se pudo enviar la invitación");
    }
  },
};
