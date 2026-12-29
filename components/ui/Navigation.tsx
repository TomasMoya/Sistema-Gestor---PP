"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GroupFormSheet } from "@/components/groups/GroupFormSheet";
import { GroupSwitcherSheet } from "@/components/groups/GroupSwitcherSheet";
import { useGroupContext } from "@/components/groups/GroupProvider";
import { loadMapLibre } from "@/lib/mapa/maplibre";
import { groupsRepository, type CreateGroupInput } from "@/lib/repositories/groups-repository";
import { Icon } from "./Icon";

const DESTINATIONS = [
  { href: "/hoy", label: "Hoy", icon: "today" },
  { href: "/tareas", label: "Tareas", icon: "task_alt" },
  { href: "/finanzas", label: "Finanzas", icon: "account_balance_wallet" },
  { href: "/calendario", label: "Calendario", icon: "calendar_month" },
  { href: "/mapa", label: "Mapa", icon: "map" },
];

/** Adelanta la descarga de la librería del mapa cuando el usuario está por entrar (pasa el mouse, enfoca o toca). */
function preloadFor(href: string) {
  if (href !== "/mapa") return undefined;
  const preload = () => {
    // Si falla, la pantalla Mapa lo reintenta y muestra el error.
    loadMapLibre().catch(() => {});
  };
  return { onPointerEnter: preload, onFocus: preload, onTouchStart: preload };
}

/** Los destinos sin resaltar el activo: shell estático mientras `usePathname()` no se resuelve (p. ej. bajo una ruta dinámica como `/tareas/[id]`). */
function NavLinksFallback() {
  return (
    <>
      {DESTINATIONS.map((destination) => (
        <Link key={destination.href} href={destination.href}>
          <span className="gp-nav__pill">
            <Icon name={destination.icon} />
          </span>
          {destination.label}
        </Link>
      ))}
    </>
  );
}

function NavLinks() {
  const pathname = usePathname();
  return (
    <>
      {DESTINATIONS.map((destination) => {
        const active = pathname?.startsWith(destination.href) ?? false;
        return (
          <Link key={destination.href} href={destination.href} aria-current={active ? "page" : undefined} {...preloadFor(destination.href)}>
            <span className="gp-nav__pill">
              <Icon name={destination.icon} filled={active} />
            </span>
            {destination.label}
          </Link>
        );
      })}
    </>
  );
}

/**
 * Ícono "Grupos": abre la lista de contextos (personal + grupos del usuario) y, desde ahí, el
 * formulario para crear uno nuevo. Mismo tratamiento visual (`gp-nav__pill` + ícono + texto) que
 * los destinos de arriba; a diferencia de esos, no navega, solo cambia el contexto activo
 * (`GroupProvider`), que filtra Tareas/Finanzas/Calendario.
 */
function GroupsNavItem() {
  const { groups, activeGroupId, setActiveGroupId, refreshGroups } = useGroupContext();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  async function handleCreateGroup(input: CreateGroupInput) {
    const created = await groupsRepository.createGroup(input);
    await refreshGroups();
    setActiveGroupId(created.id);
    setCreating(false);
  }

  return (
    <>
      <button
        type="button"
        className="gp-nav__btn"
        data-active={activeGroupId !== null}
        aria-haspopup="dialog"
        onClick={() => setSwitcherOpen(true)}
      >
        <span className="gp-nav__pill">
          <Icon name="groups" filled={activeGroupId !== null} />
        </span>
        Grupos
      </button>

      {switcherOpen && (
        <GroupSwitcherSheet
          groups={groups}
          activeGroupId={activeGroupId}
          onClose={() => setSwitcherOpen(false)}
          onSelect={(id) => {
            setActiveGroupId(id);
            setSwitcherOpen(false);
          }}
          onCreate={() => {
            setSwitcherOpen(false);
            setCreating(true);
          }}
        />
      )}

      {creating && <GroupFormSheet onClose={() => setCreating(false)} onSubmit={handleCreateGroup} />}
    </>
  );
}

/** < 840px: barra inferior fija. */
export function NavigationBar() {
  return (
    <nav className="gp-navbar gp-screen__navbar" aria-label="Secciones">
      <Suspense fallback={<NavLinksFallback />}>
        <NavLinks />
      </Suspense>
      <GroupsNavItem />
    </nav>
  );
}

/** ≥ 840px: riel lateral de 88px. */
export function NavigationRail() {
  return (
    <nav className="gp-rail gp-screen__rail" aria-label="Secciones">
      <Suspense fallback={<NavLinksFallback />}>
        <NavLinks />
      </Suspense>
      <GroupsNavItem />
    </nav>
  );
}
