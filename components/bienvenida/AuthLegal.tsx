export function AuthLegal({ termsHref, privacyHref }: { termsHref: string; privacyHref: string }) {
  return (
    <p className="gp-auth__legal">
      Al continuar, aceptas los <a href={termsHref}>Términos de servicio</a> y la <a href={privacyHref}>Política de privacidad</a>.
    </p>
  );
}
