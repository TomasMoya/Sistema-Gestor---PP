import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";

interface AuthAlertProps {
  message: string;
  variant?: "danger" | "success";
}

/** Aviso sobre el formulario (§6 del handoff de Bienvenida): error general por defecto, o confirmación tras registrarse. */
export function AuthAlert({ message, variant = "danger" }: AuthAlertProps) {
  return (
    <div className={cn("gp-alert", variant === "success" && "gp-alert--success")} role={variant === "danger" ? "alert" : "status"}>
      <Icon name={variant === "success" ? "mark_email_read" : "error"} />
      <p>{message}</p>
    </div>
  );
}
