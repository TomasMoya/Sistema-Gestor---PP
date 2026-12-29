"use client";

import { useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { AuthField } from "@/components/bienvenida/AuthField";
import { AuthAlert } from "@/components/bienvenida/AuthAlert";
import { FieldSelect } from "./FieldSelect";
import { COUNTRY_OPTIONS, CURRENCY_NAMES } from "@/lib/paises/countries";
import { COIN_OPTIONS, type Coins } from "@/lib/coins/coin";
import { validateApellido, validateCelular, validateEmail, validateMoneda, validateNombre, validatePais } from "./validacion";

export interface RegistroUsuario {
  nombre: string;
  apellido: string;
  email: string;
  celular: { codigo: string; numero: string } | null;
  pais: string;
  moneda: Coins;
}

interface CompletarPerfilScreenProps {
  onSubmit: (data: RegistroUsuario) => Promise<void>;
  onLogout: () => void;
  /** Email ya confirmado de la cuenta (Supabase Auth); precarga el campo para no pedirlo de nuevo. */
  defaultEmail?: string;
}

const DEFAULT_CELULAR_CODIGO = "54";

/** Pantalla "Completa tu perfil": aparece una sola vez, después del primer login, cuando falta el onboarding. */
export function CompletarPerfilScreen({ onSubmit, onLogout, defaultEmail }: CompletarPerfilScreenProps) {
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [celularCodigo, setCelularCodigo] = useState(DEFAULT_CELULAR_CODIGO);
  const [celularNumero, setCelularNumero] = useState("");
  const [pais, setPais] = useState("");
  const [moneda, setMoneda] = useState<Coins | "">("");

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const nombreRef = useRef<HTMLInputElement>(null);
  const apellidoRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const celularRef = useRef<HTMLInputElement>(null);
  const paisRef = useRef<HTMLSelectElement>(null);
  const monedaRef = useRef<HTMLSelectElement>(null);

  const show = (field: string) => touched[field] || submitted;

  const nombreError = show("nombre") ? validateNombre(nombre) : undefined;
  const apellidoError = show("apellido") ? validateApellido(apellido) : undefined;
  const emailError = show("email") ? validateEmail(email) : undefined;
  const celularError = show("celular") ? validateCelular(celularNumero) : undefined;
  const paisError = show("pais") ? validatePais(pais) : undefined;
  const monedaError = show("moneda") ? validateMoneda(moneda) : undefined;

  function markTouched(field: string) {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);

    const errors = {
      nombre: validateNombre(nombre),
      apellido: validateApellido(apellido),
      email: validateEmail(email),
      celular: validateCelular(celularNumero),
      pais: validatePais(pais),
      moneda: validateMoneda(moneda),
    };

    const firstInvalid = (
      [
        [errors.nombre, nombreRef],
        [errors.apellido, apellidoRef],
        [errors.email, emailRef],
        [errors.celular, celularRef],
        [errors.pais, paisRef],
        [errors.moneda, monedaRef],
      ] as const
    ).find(([error]) => error);

    if (firstInvalid) {
      firstInvalid[1].current?.focus();
      return;
    }

    setServerError(null);
    setSaving(true);
    try {
      await onSubmit({
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        email: email.trim().toLowerCase(),
        celular: celularNumero.trim() ? { codigo: celularCodigo, numero: celularNumero.replace(/\D/g, "") } : null,
        pais,
        moneda: moneda as Coins,
      });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "No se pudo guardar tu perfil. Intenta de nuevo.");
      setSaving(false);
    }
  }

  return (
    <div className="gp-auth gp-perfil">
      <div className="gp-perfil__shell">
        <div className="gp-perfil__logo">
          <Logo />
        </div>

        <div className="gp-perfil__card">
          <header className="gp-perfil__header">
            <p className="label-md gp-perfil__overline">Último paso</p>
            <h1 className="headline gp-perfil__title">Completa tu perfil</h1>
            <p className="body-lg gp-perfil__subtitle">Necesitamos estos datos para preparar tu cuenta.</p>
            <p className="body-md gp-perfil__note">Todos los campos son obligatorios, salvo el celular.</p>
          </header>

          {serverError && <AuthAlert message={serverError} />}

          <form className="gp-perfil__form" onSubmit={handleSubmit} noValidate>
            <div className="gp-perfil__row">
              <AuthField
                ref={nombreRef}
                id="perfil-nombre"
                label="Nombre"
                autoComplete="given-name"
                placeholder="Ej.: María"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                onBlur={() => markTouched("nombre")}
                error={nombreError}
                disabled={saving}
                required
              />
              <AuthField
                ref={apellidoRef}
                id="perfil-apellido"
                label="Apellido"
                autoComplete="family-name"
                placeholder="Ej.: López"
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                onBlur={() => markTouched("apellido")}
                error={apellidoError}
                disabled={saving}
                required
              />
            </div>

            <AuthField
              ref={emailRef}
              id="perfil-email"
              label="Email"
              icon="mail"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="nombre@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => markTouched("email")}
              error={emailError}
              disabled={saving}
              required
            />

            <div className={cn("gp-field", celularError && "is-error")}>
              <label className="gp-field__label" htmlFor="perfil-celular-numero">
                Celular <span className="gp-field__optional">(opcional)</span>
              </label>
              <div className="gp-perfil__phone">
                <div className="gp-select-field gp-select-field--compact">
                  <div className="gp-select-field__box">
                    <select
                      id="perfil-celular-codigo"
                      aria-label="Código de país"
                      value={celularCodigo}
                      onChange={(e) => setCelularCodigo(e.target.value)}
                      disabled={saving}
                    >
                      {COUNTRY_OPTIONS.map((option) => (
                        <option key={option.code} value={option.telefono}>
                          {`+${option.telefono} ${option.code}`}
                        </option>
                      ))}
                    </select>
                    <Icon name="expand_more" className="gp-select-field__chevron" />
                  </div>
                </div>
                <div className="gp-field__box">
                  <input
                    ref={celularRef}
                    id="perfil-celular-numero"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    placeholder="11 2345 6789"
                    value={celularNumero}
                    onChange={(e) => setCelularNumero(e.target.value)}
                    onBlur={() => markTouched("celular")}
                    aria-invalid={!!celularError}
                    aria-describedby={celularError ? "perfil-celular-error perfil-celular-ayuda" : "perfil-celular-ayuda"}
                    disabled={saving}
                  />
                </div>
              </div>
              {celularError && (
                <p className="gp-field__error" id="perfil-celular-error">
                  <Icon name="error" />
                  {celularError}
                </p>
              )}
              <p className="gp-field__hint" id="perfil-celular-ayuda">
                Sin el 0 ni el 15.
              </p>
            </div>

            <FieldSelect
              ref={paisRef}
              id="perfil-pais"
              label="País de origen"
              value={pais}
              onChange={(e) => setPais(e.target.value)}
              onBlur={() => markTouched("pais")}
              error={paisError}
              disabled={saving}
              required
            >
              <option value="" disabled>
                Selecciona un país
              </option>
              {COUNTRY_OPTIONS.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.nombre}
                </option>
              ))}
            </FieldSelect>

            <FieldSelect
              ref={monedaRef}
              id="perfil-moneda"
              label="Moneda base"
              value={moneda}
              onChange={(e) => setMoneda(e.target.value as Coins)}
              onBlur={() => markTouched("moneda")}
              error={monedaError}
              hint="Esta será la moneda en la que figurará tu total, pero en cada registro podrás elegir la moneda que quieras."
              hintId="perfil-moneda-ayuda"
              disabled={saving}
              required
            >
              <option value="" disabled>
                Elige tu moneda base
              </option>
              {COIN_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {`${option} · ${CURRENCY_NAMES[option]}`}
                </option>
              ))}
            </FieldSelect>

            <div className="gp-perfil__actions">
              <Button variant="text" onClick={onLogout} disabled={saving}>
                Cerrar sesión
              </Button>
              <Button variant="filled" type="submit" disabled={saving} aria-busy={saving}>
                {saving ? "Guardando…" : "Continuar"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
