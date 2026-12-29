// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { getAuthenticatedUser } from "@/lib/supabase-server";

vi.mock("@/lib/supabase-server", () => ({ getAuthenticatedUser: vi.fn() }));

const search = (q: string) => GET(new NextRequest(`http://localhost/api/geocode?q=${encodeURIComponent(q)}`));
const PLACE = {
  lat: "-34.6037",
  lon: "-58.3816",
  name: "",
  display_name: "1234, Avenida Corrientes, San Nicolás, Buenos Aires, Argentina",
  address: { road: "Avenida Corrientes", house_number: "1234", city: "Buenos Aires", country: "Argentina" },
};

describe("GET /api/geocode", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset().mockImplementation(async () => Response.json([PLACE]));
    vi.stubGlobal("fetch", fetchMock);
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "usuario-123", email: "alguien@ejemplo.com" } as never);
  });

  it("arma un nombre corto, cachea y no manda datos del usuario", async () => {
    expect(await (await search("Corrientes 1234")).json()).toEqual([
      { label: "Avenida Corrientes 1234, Buenos Aires, Argentina", detail: PLACE.display_name, lat: -34.6037, lng: -58.3816, approximate: false },
    ]);
    await search("  corrientes   1234 ");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(fetchMock.mock.calls)).not.toMatch(/usuario-123|alguien/);
  });

  it("espacia los pedidos simultáneos al menos un segundo", async () => {
    const times: number[] = [];
    fetchMock.mockImplementation(async () => (times.push(Date.now()), Response.json([])));
    await Promise.all([search("lugar uno"), search("lugar dos")]);
    expect(times[1] - times[0]).toBeGreaterThanOrEqual(1000);
  });

  const STREET = { ...PLACE, name: "Avenida Corrientes", address: { road: "Avenida Corrientes", city: "Buenos Aires", postcode: "C1045AAP" } };

  it("si la búsqueda libre pierde la altura, la busca por campos", async () => {
    const house = { ...PLACE, address: { ...PLACE.address, house_number: "1300" } };
    fetchMock.mockImplementationOnce(async () => Response.json([STREET])).mockImplementationOnce(async () => Response.json([house]));
    const [result] = await (await search("Avenida Corrientes 1300, Buenos Aires")).json();
    expect(result).toMatchObject({ label: "Avenida Corrientes 1300, Buenos Aires, Argentina", approximate: false });
    const params = new URL(fetchMock.mock.calls[1][0]).searchParams;
    expect([params.get("street"), params.get("city"), params.get("q")]).toEqual(["1300 Avenida Corrientes", "Buenos Aires", null]);
  });

  it("si la altura no existe lo marca, y no repite tramos de la misma calle", async () => {
    const segment = (postcode: string) => ({ ...STREET, display_name: `Avenida Corrientes, Balvanera, ${postcode}, Argentina`, address: { ...STREET.address, postcode } });
    fetchMock.mockImplementation(async () => Response.json([segment("C1045AAP"), segment("C1045AAC")]));
    const results = await (await search("Avenida Corrientes 99999, Buenos Aires")).json();
    expect(results).toHaveLength(1);
    expect(results[0].approximate).toBe(true);
  });

  it("un número que es parte del nombre no cuenta como altura faltante", async () => {
    fetchMock.mockImplementation(async () => Response.json([{ ...PLACE, name: "Ruta Nacional 40", address: { road: "Ruta Nacional 40" } }]));
    expect((await (await search("Ruta 40")).json())[0].approximate).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("no guarda en caché un fallo del buscador", async () => {
    fetchMock.mockImplementationOnce(async () => new Response("", { status: 503 }));
    expect((await search("lugar tres")).status).toBe(502);
    expect((await search("lugar tres")).status).toBe(200);
  });

  it("rechaza sin sesión y búsquedas demasiado cortas", async () => {
    expect((await search("ab")).status).toBe(400);
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);
    expect((await search("Corrientes 1234")).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
