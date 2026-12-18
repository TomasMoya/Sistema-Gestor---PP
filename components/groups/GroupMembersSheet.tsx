"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { Sheet } from "@/components/ui/Sheet";
import { groupsRepository, type GroupMemberInfo } from "@/lib/repositories/groups-repository";

interface GroupMembersSheetProps {
  groupId: string;
  groupName: string;
  onClose: () => void;
  onInvite: () => void;
}

function memberLabel(member: GroupMemberInfo): string {
  if (member.nombre) return `${member.nombre} ${member.apellido ?? ""}`.trim();
  return member.email;
}

/** Modal simple con los miembros del grupo activo y, al final, el botón para invitar a alguien más. */
export function GroupMembersSheet({ groupId, groupName, onClose, onInvite }: GroupMembersSheetProps) {
  const [members, setMembers] = useState<GroupMemberInfo[] | null>(null);
  const [error, setError] = useState(false);

  async function load() {
    setError(false);
    setMembers(null);
    try {
      setMembers(await groupsRepository.listMembers(groupId));
    } catch {
      setError(true);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  return (
    <Sheet title={`Miembros de ${groupName}`} onClose={onClose}>
      {error && <ErrorState onRetry={load} />}
      {!error && members === null && <Skeleton count={3} />}
      {!error && members && (
        <ul className="gp-list" aria-label="Miembros del grupo" style={{ marginBottom: "var(--space-4)" }}>
          {members.map((member) => (
            <li key={member.user_id} className="gp-item">
              <span className="gp-item__lead" aria-hidden="true">
                <Icon name="person" />
              </span>
              <div className="gp-item__body">
                <div className="gp-item__title">{memberLabel(member)}</div>
                <div className="gp-item__meta">{member.role === "admin" ? "Admin" : "Miembro"}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button variant="tonal" icon="person_add" onClick={onInvite}>
        Invitar a alguien más
      </Button>
    </Sheet>
  );
}
