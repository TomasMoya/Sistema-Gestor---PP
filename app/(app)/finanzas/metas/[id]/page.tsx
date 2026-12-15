"use client";

import { Suspense, use } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { GoalDetailScreen } from "@/components/metas/GoalDetailScreen";

function MetaDetailInner({ params }: Pick<PageProps<"/finanzas/metas/[id]">, "params">) {
  const { id } = use(params);
  return <GoalDetailScreen id={id} />;
}

export default function MetaDetailPage({ params }: PageProps<"/finanzas/metas/[id]">) {
  return (
    <Suspense fallback={<Skeleton variant="card" count={1} />}>
      <MetaDetailInner params={params} />
    </Suspense>
  );
}
