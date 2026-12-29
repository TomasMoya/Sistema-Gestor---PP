import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds } from "@/lib/supabase-server";
import type { DbMapPoint } from "@/lib/mapa/map-items";

const PAGE_SIZE = 1000;

type PageResult = { data: unknown[] | null; error: { message: string } | null; count: number | null };

/**
 * Trae todas las filas de una consulta. Supabase corta cada respuesta en 1.000 sin avisar, así que la
 * primera página pide también el total y el resto se pide en paralelo.
 */
async function fetchAllRows<T>(fetchPage: (from: number, to: number) => PromiseLike<PageResult>): Promise<T[]> {
  const first = await fetchPage(0, PAGE_SIZE - 1);
  if (first.error) throw new Error(first.error.message);
  const rows = (first.data ?? []) as T[];
  const total = first.count ?? rows.length;
  // El tope del proyecto puede ser menor a 1.000: se avanza por lo que realmente vino.
  const size = rows.length;
  if (size === 0 || size >= total) return rows;

  const starts: number[] = [];
  for (let from = size; from < total; from += size) starts.push(from);
  const rest = await Promise.all(starts.map((from) => fetchPage(from, from + size - 1)));
  for (const page of rest) {
    if (page.error) throw new Error(page.error.message);
    rows.push(...((page.data ?? []) as T[]));
  }
  return rows;
}

/** Tareas y eventos con ubicación, solo con los campos que dibuja el mapa. El detalle se pide aparte al tocar un punto. */
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const groupId = request.nextUrl.searchParams.get("group_id");

  if (groupId) {
    const groupIds = await getUserGroupIds(supabase, user.id);
    if (!groupIds.includes(groupId)) {
      return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });
    }
  }

  const fetchTable = (table: "tasks" | "calendar_events", columns: string) =>
    fetchAllRows<DbMapPoint>((from, to) => {
      const query = supabase.from(table).select(columns, { count: "exact" }).eq("eliminado", false).not("latitud", "is", null);
      const scoped = groupId ? query.eq("group_id", groupId) : query.eq("user_id", user.id).is("group_id", null);
      return scoped.order("id").range(from, to);
    });

  try {
    const [tasks, events] = await Promise.all([
      fetchTable("tasks", "id,titulo,latitud,longitud,category_id,fecha:fecha_vencimiento,estado"),
      fetchTable("calendar_events", "id,titulo,latitud,longitud,category_id,fecha"),
    ]);
    return NextResponse.json({ tasks, events });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Error desconocido" }, { status: 500 });
  }
}
