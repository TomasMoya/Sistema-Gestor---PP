"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { AuthField } from "./AuthField";
import { AuthAlert } from "./AuthAlert";
import { AuthLayout } from "./AuthLayout";
import { AuthLegal } from "./AuthLegal";
import { OAuthButton } from "./OAuthButton";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(value: string): string | undefined {
  if (!value.trim()) return "Escribe tu correo electrónico.";
  if (!EMAIL_RE.test(value)) return "Revisa el formato del correo (por ejemplo, nombre@ejemplo.com).";
  return undefined;
}

function validatePassword(value: string): string | undefined {
  if (!value) return "Escribe tu contraseña.";
  return undefined;
}

interface BienvenidaScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  forgotPasswordHref: string;
  createAccountHref: string;
  termsHref: string;
  privacyHref: string;
}

/** Plantilla de la pantalla de acceso (§ PantallaBienvenida del handoff). */
export function BienvenidaScreen({
  onLogin,
  onGoogleSignIn,
  forgotPasswordHref,
  createAccountHref,
  termsHref,
  privacyHref,
}: BienvenidaScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const emailError = touchedEmail || submitted ? validateEmail(email) : undefined;
  const passwordError = touchedPassword || submitted ? validatePassword(password) : undefined;
  const busy = loading || googleLoading;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);

    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    if (eErr) {
      emailRef.current?.focus();
      return;
    }
    if (pErr) {
      passwordRef.current?.focus();
      return;
    }

    setGeneralError(null);
    setLoading(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setGeneralError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setGeneralError(null);
    setGoogleLoading(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setGeneralError(err instanceof Error ? err.message : "No se pudo continuar con Google.");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <AuthLayout formTitle="Te damos la bienvenida">
      <div className="gp-oauth">
        <OAuthButton provider="google" loading={googleLoading} disabled={busy} onClick={handleGoogle}>
          Continuar con Google
        </OAuthButton>
      </div>

      <div className="gp-divider" role="separator">
        o con tu correo
      </div>

      <form className="gp-auth__form" onSubmit={handleSubmit} noValidate>
        {generalError && <AuthAlert message={generalError} />}

        <AuthField
          ref={emailRef}
          id="email"
          label="Correo electrónico"
          icon="mail"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder="nombre@ejemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouchedEmail(true)}
          error={emailError}
          disabled={busy}
        />

        <AuthField
          ref={passwordRef}
          id="pass"
          label="Contraseña"
          icon="lock"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Tu contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setTouchedPassword(true)}
          error={passwordError}
          disabled={busy}
          topRight={
            <a className="gp-link" href={forgotPasswordHref}>
              ¿La olvidaste?
            </a>
          }
          trailing={
            <IconButton
              icon={showPassword ? "visibility_off" : "visibility"}
              ariaLabel={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={showPassword}
              disabled={busy}
              onClick={() => setShowPassword((v) => !v)}
            />
          }
        />

        <Button variant="filled" className="gp-btn--lg gp-btn--block" type="submit" loading={loading} disabled={googleLoading}>
          Iniciar sesión
        </Button>
      </form>

      <div className="gp-auth__signup">
        <p>¿Primera vez en Hoy?</p>
        <a
          className="gp-btn gp-btn--tonal gp-btn--lg gp-btn--block"
          href={createAccountHref}
          aria-disabled={busy || undefined}
          style={busy ? { opacity: 0.38, pointerEvents: "none" } : undefined}
          tabIndex={busy ? -1 : undefined}
        >
          Crear cuenta
        </a>
      </div>

      <AuthLegal termsHref={termsHref} privacyHref={privacyHref} />
    </AuthLayout>
  );
}
