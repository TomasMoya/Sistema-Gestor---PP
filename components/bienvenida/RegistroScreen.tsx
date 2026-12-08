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
const MIN_PASSWORD_LENGTH = 6;

function validateEmail(value: string): string | undefined {
  if (!value.trim()) return "Escribe tu correo electrónico.";
  if (!EMAIL_RE.test(value)) return "Revisa el formato del correo (por ejemplo, nombre@ejemplo.com).";
  return undefined;
}

function validatePassword(value: string): string | undefined {
  if (!value) return "Escribe tu contraseña.";
  if (value.length < MIN_PASSWORD_LENGTH) return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  return undefined;
}

interface RegistroScreenProps {
  onSignUp: (email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>;
  onGoogleSignIn: () => Promise<void>;
  loginHref: string;
  termsHref: string;
  privacyHref: string;
}

/** Pantalla de registro (correo + contraseña), hermana de PantallaBienvenida: mismo panel de marca y mismos componentes. */
export function RegistroScreen({ onSignUp, onGoogleSignIn, loginHref, termsHref, privacyHref }: RegistroScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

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
      const { needsEmailConfirmation } = await onSignUp(email, password);
      if (needsEmailConfirmation) setConfirmationEmail(email);
    } catch (err) {
      setGeneralError(err instanceof Error ? err.message : "No se pudo crear la cuenta.");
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

  if (confirmationEmail) {
    return (
      <AuthLayout formTitle="Revisá tu correo">
        <AuthAlert variant="success" message={`Te enviamos un correo a ${confirmationEmail} para confirmar tu cuenta.`} />
        <a className="gp-btn gp-btn--tonal gp-btn--lg gp-btn--block" href={loginHref}>
          Volver a iniciar sesión
        </a>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout formTitle="Creá tu cuenta">
      <div className="gp-oauth">
        <OAuthButton provider="google" loading={googleLoading} disabled={busy} onClick={handleGoogle}>
          Registrarse con Google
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
          autoComplete="new-password"
          placeholder="Creá una contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setTouchedPassword(true)}
          error={passwordError}
          disabled={busy}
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
          Crear cuenta
        </Button>
      </form>

      <div className="gp-auth__signup">
        <p>¿Ya tenés cuenta?</p>
        <a
          className="gp-btn gp-btn--tonal gp-btn--lg gp-btn--block"
          href={loginHref}
          aria-disabled={busy || undefined}
          style={busy ? { opacity: 0.38, pointerEvents: "none" } : undefined}
          tabIndex={busy ? -1 : undefined}
        >
          Iniciar sesión
        </a>
      </div>

      <AuthLegal termsHref={termsHref} privacyHref={privacyHref} />
    </AuthLayout>
  );
}
