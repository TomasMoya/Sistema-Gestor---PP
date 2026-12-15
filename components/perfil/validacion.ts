const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_DIGIT_RE = /\d/;
const MIN_NAME_LENGTH = 3;
const EMAIL_MIN_LOCAL_LENGTH = 3;
/** 6-15 dígitos: rango estándar de un número de teléfono en E.164 (sin "+" ni prefijo de país). */
const PHONE_RE = /^\d{6,15}$/;

export function validateNombre(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Escribe tu nombre.";
  if (HAS_DIGIT_RE.test(trimmed)) return "El nombre no puede contener números.";
  if (trimmed.length < MIN_NAME_LENGTH) return `Debe tener al menos ${MIN_NAME_LENGTH} caracteres.`;
  return undefined;
}

export function validateApellido(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Escribe tu apellido.";
  if (HAS_DIGIT_RE.test(trimmed)) return "El apellido no puede contener números.";
  if (trimmed.length < MIN_NAME_LENGTH) return `Debe tener al menos ${MIN_NAME_LENGTH} caracteres.`;
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Escribe tu correo.";
  const at = trimmed.indexOf("@");
  if (at === -1) return "Falta la @. Ejemplo: nombre@correo.com";
  if (at < EMAIL_MIN_LOCAL_LENGTH) return "El correo debe tener al menos 3 caracteres antes de la @.";
  if (!EMAIL_RE.test(trimmed)) return "Revisa el correo. Ejemplo: nombre@correo.com";
  return undefined;
}

export function validateCelular(value: string): string | undefined {
  if (!value.trim()) return undefined;
  const digits = value.replace(/\D/g, "");
  if (!PHONE_RE.test(digits)) return "Revisa el número. Escríbelo sin el 0 ni el 15.";
  return undefined;
}

export function validatePais(value: string): string | undefined {
  if (!value) return "Selecciona tu país de origen.";
  return undefined;
}

export function validateMoneda(value: string): string | undefined {
  if (!value) return "Debes elegir tu moneda base.";
  return undefined;
}
