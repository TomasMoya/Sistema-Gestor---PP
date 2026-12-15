export type GroupRole = "admin" | "member";

export interface Group {
  id: string;
  nombre: string;
  created_by: string;
  created_at: string;
}

export type GroupInsert = Pick<Group, "nombre" | "created_by">;

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: GroupRole;
  created_at: string;
}
