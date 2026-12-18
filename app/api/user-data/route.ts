import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/supabase-server";
import type { UserDataInsert } from "@/types/user-data";

type UserDataPatch = Partial<UserDataInsert>;

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.from("user_data").select("*").eq("user_id", user.id).maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body: UserDataInsert = await request.json();

  if (!body.nombre || !body.apellido || !body.email || !body.pais || !body.moneda) {
    return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("user_data")
    .upsert(
      {
        user_id: user.id,
        nombre: body.nombre,
        apellido: body.apellido,
        email: body.email,
        celular_codigo: body.celular_codigo ?? null,
        celular_numero: body.celular_numero ?? null,
        pais: body.pais,
        moneda: body.moneda,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

/** Actualiza campos puntuales del perfil ya existente (p. ej. la moneda base desde Finanzas). */
export async function PATCH(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body: UserDataPatch = await request.json();

  // Whitelist de columnas reales de user_data: nunca spreadear el body entero, porque `apiFetch`
  // le agrega `group_id` cuando hay un grupo activo (esta tabla no tiene esa columna, no es
  // group-scoped) y eso rompería el update con un error de Postgres.
  const fields: Partial<UserDataInsert> = {};
  if (body.nombre !== undefined) fields.nombre = body.nombre;
  if (body.apellido !== undefined) fields.apellido = body.apellido;
  if (body.email !== undefined) fields.email = body.email;
  if (body.celular_codigo !== undefined) fields.celular_codigo = body.celular_codigo;
  if (body.celular_numero !== undefined) fields.celular_numero = body.celular_numero;
  if (body.pais !== undefined) fields.pais = body.pais;
  if (body.moneda !== undefined) fields.moneda = body.moneda;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("user_data")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "El perfil todavía no existe" }, { status: 404 });
  }

  return NextResponse.json(data);
}
