import type { Coins } from "@/lib/coins/coin";

export interface UserData {
  user_id: string;
  nombre: string;
  apellido: string;
  email: string;
  celular_codigo: string | null;
  celular_numero: string | null;
  pais: string;
  moneda: Coins;
  created_at: string;
  updated_at: string;
}

export type UserDataInsert = Pick<UserData, "nombre" | "apellido" | "email" | "pais" | "moneda"> & {
  celular_codigo?: string | null;
  celular_numero?: string | null;
};
