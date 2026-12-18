"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { Sheet } from "@/components/ui/Sheet";
import { userDataRepository } from "@/lib/repositories/user-data-repository";
import { CURRENCY_NAMES } from "@/lib/paises/countries";
import type { UserData } from "@/types/user-data";

interface ProfileSheetProps {
  onClose: () => void;
}

/** Modal simple de solo lectura con los datos del perfil (botón "Perfil" de Hoy en contexto personal). */
export function ProfileSheet({ onClose }: ProfileSheetProps) {
  const [profile, setProfile] = useState<UserData | null | undefined>(undefined);

  useEffect(() => {
    userDataRepository.getUserData().then(setProfile);
  }, []);

  return (
    <Sheet title="Perfil" onClose={onClose}>
      {profile === undefined && <Skeleton count={3} />}
      {profile === null && <p className="gp-item__meta">No se encontró el perfil.</p>}
      {profile && (
        <dl className="gp-facts">
          <dt>
            <Icon name="person" />
            Nombre
          </dt>
          <dd>
            {profile.nombre} {profile.apellido}
          </dd>
          <dt>
            <Icon name="mail" />
            Correo
          </dt>
          <dd>{profile.email}</dd>
          <dt>
            <Icon name="currency_exchange" />
            Moneda base
          </dt>
          <dd>{CURRENCY_NAMES[profile.moneda] ?? profile.moneda}</dd>
        </dl>
      )}
    </Sheet>
  );
}
