export type InvitationStatus = "pending" | "accepted" | "rejected";

export interface GroupInvitation {
  id: string;
  group_id: string;
  invited_email: string;
  invited_by: string;
  status: InvitationStatus;
  token: string;
  created_at: string;
  responded_at: string | null;
}

export type GroupInvitationInsert = Pick<GroupInvitation, "group_id" | "invited_email" | "invited_by">;
