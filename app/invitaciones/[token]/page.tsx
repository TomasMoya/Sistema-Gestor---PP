"use client";

import { Suspense, use } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { InvitationScreen } from "@/components/invitaciones/InvitationScreen";

function InvitacionInner({ params }: Pick<PageProps<"/invitaciones/[token]">, "params">) {
  const { token } = use(params);
  return <InvitationScreen token={token} />;
}

export default function InvitacionPage({ params }: PageProps<"/invitaciones/[token]">) {
  return (
    <Suspense fallback={<Skeleton variant="card" count={1} />}>
      <InvitacionInner params={params} />
    </Suspense>
  );
}
