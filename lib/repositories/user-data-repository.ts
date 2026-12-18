import { apiFetch } from "../supabase-browser";
import type { UserData, UserDataInsert } from "@/types/user-data";

export interface UserDataRepository {
  /** `null` si el usuario todavía no completó su perfil. */
  getUserData(): Promise<UserData | null>;
  saveUserData(input: UserDataInsert): Promise<UserData>;
  /** Actualiza campos puntuales de un perfil ya existente (requiere que `saveUserData` ya se haya llamado antes). */
  updateUserData(input: Partial<UserDataInsert>): Promise<UserData>;
}

export const userDataRepository: UserDataRepository = {
  async getUserData() {
    const res = await apiFetch("/api/user-data");
    if (!res.ok) throw new Error("No se pudo cargar el perfil");
    const data = await res.json();
    return data ?? null;
  },
  async saveUserData(input) {
    const res = await apiFetch("/api/user-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error("No se pudo guardar el perfil");
    return res.json();
  },
  async updateUserData(input) {
    const res = await apiFetch("/api/user-data", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error("No se pudo actualizar el perfil");
    return res.json();
  },
};
