import type { CSSProperties, ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";

interface AuthLayoutProps {
  /** Título corto que acompaña al formulario solo en escritorio (p. ej. "Te damos la bienvenida" / "Creá tu cuenta"); en móvil se ve el titular de marca. */
  formTitle: string;
  children: ReactNode;
}

/** Estructura compartida de las pantallas de acceso/registro (§ PantallaBienvenida del handoff): panel de marca + formulario, sin nav ni FAB. */
export function AuthLayout({ formTitle, children }: AuthLayoutProps) {
  return (
    <div className="gp-auth">
      <div className="gp-auth__wrap">
        <aside className="gp-auth__brand" aria-hidden="true">
          <div className="gp-auth__pills">
            <i style={{ "--w": "82%", "--c": "var(--primary)" } as CSSProperties} />
            <i style={{ "--w": "56%", "--c": "var(--type-payment)" } as CSSProperties} />
            <i style={{ "--w": "38%", "--c": "var(--success)" } as CSSProperties} />
            <i style={{ "--w": "22%", "--c": "var(--accent-soft)" } as CSSProperties} />
          </div>
          <div className="gp-auth__brand-inner">
            <Logo />
            <div>
              <h1>Organiza todo tu viaje en un solo lugar.</h1>
              <p className="lead">Tus tareas, tus finanzas y tu calendario, con claridad.</p>
            </div>
            <ul className="gp-feats">
              <li>
                <Icon name="task_alt" />
                <div>
                  <b>Tareas</b>
                  <span className="t">Prioridades, recordatorios y seguimiento</span>
                </div>
              </li>
              <li>
                <Icon name="account_balance_wallet" />
                <div>
                  <b>Finanzas</b>
                  <span className="t">Gastos, ingresos y presupuesto del mes</span>
                </div>
              </li>
              <li>
                <Icon name="calendar_month" />
                <div>
                  <b>Calendario</b>
                  <span className="t">Eventos, pagos y tareas en un mismo mes</span>
                </div>
              </li>
            </ul>
          </div>
        </aside>

        <main className="gp-auth__main">
          <div className="gp-auth__panel">
            <header className="gp-auth__intro">
              <Logo />
              <div>
                <h1 className="gp-auth__title gp-auth__title--compact">Organiza tu día y tu dinero en un solo lugar.</h1>
                <h2 className="gp-auth__title gp-auth__title--wide">{formTitle}</h2>
                <p className="gp-auth__lead">Tus tareas y tus finanzas, con claridad.</p>
              </div>
            </header>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
