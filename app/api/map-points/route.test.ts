// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds } from "@/lib/supabase-server";

vi.mock("@/lib/supabase-server", () => ({
  getAuthenticatedUser: vi.fn(),
  getSupabaseServerClient: vi.fn(),
  getUserGroupIds: vi.fn(),
}));

/** Cliente falso que corta cada respuesta en `maxRows`, como hace Supabase. */
function fakeSupabase(tables: Record<string, number>, maxRows: number) {
  const filters: string[] = [];
  const client = {
    from(table: string) {
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => (filters.push(`${table}.${column}=${value}`), query),
        not: () => query,
        is: (column: string, value: unknown) => (filters.push(`${table}.${column} is ${value}`), query),
        order: () => query,
        range: async (from: number, to: number) => {
          const total = tables[table];
          const end = Math.min(to + 1, from + maxRows, total);
          return { data: Array.from({ length: Math.max(0, end - from) }, (_, i) => ({ id: `${table}-${from + i}` })), error: null, count: total };
        },
      };
      return query;
    },
  };
  vi.mocked(getSupabaseServerClient).mockReturnValue(client as never);
  return filters;
}

const request = (query = "") => new NextRequest(`http://localhost/api/map-points${query}`);

describe("GET /api/map-points", () => {
  beforeEach(() => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "u1" } as never);
    vi.mocked(getUserGroupIds).mockResolvedValue(["g1"]);
  });

  it.each([1000, 400])("trae todos los puntos aunque Supabase corte en %i filas", async (maxRows) => {
    fakeSupabase({ tasks: 2350, calendar_events: 3 }, maxRows);
    const body = await (await GET(request())).json();
    expect(new Set(body.tasks.map((row: { id: string }) => row.id)).size).toBe(2350);
    expect(body.tasks).toHaveLength(2350);
    expect(body.events).toHaveLength(3);
  });

  it("en personal filtra por usuario y excluye lo compartido", async () => {
    const filters = fakeSupabase({ tasks: 0, calendar_events: 0 }, 1000);
    await GET(request());
    for (const table of ["tasks", "calendar_events"]) {
      expect(filters).toEqual(expect.arrayContaining([`${table}.user_id=u1`, `${table}.group_id is null`, `${table}.eliminado=false`]));
    }
  });

  it("rechaza sin sesión y grupos ajenos", async () => {
    fakeSupabase({ tasks: 1, calendar_events: 1 }, 1000);
    expect((await GET(request("?group_id=otro"))).status).toBe(403);
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);
    expect((await GET(request())).status).toBe(401);
  });
});
