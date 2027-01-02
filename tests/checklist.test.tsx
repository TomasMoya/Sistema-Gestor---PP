import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CalendarEventRow } from "@/components/calendario/CalendarEventRow";
import { EventDetailContent } from "@/components/calendario/EventDetailContent";
import { ChecklistDraftField } from "@/components/checklist/ChecklistDraftField";
import { ChecklistSheet } from "@/components/checklist/ChecklistSheet";
import { TaskDetailContent } from "@/components/tareas/TaskDetailContent";
import { TaskFormSheet } from "@/components/tareas/TaskFormSheet";
import { checklistRepository } from "@/lib/repositories/checklist-repository";

// MapLibre necesita WebGL, que jsdom no tiene (lo usa el campo de ubicación del formulario).
vi.mock("@/components/mapa/LocationMiniMap", () => ({ default: () => <div data-testid="minimapa" /> }));
vi.mock("@/lib/repositories/checklist-repository", () => ({
  checklistRepository: {
    listItems: vi.fn(),
    addItems: vi.fn(),
    setDone: vi.fn(),
    renameItem: vi.fn(),
    deleteItem: vi.fn(),
  },
}));

const repo = vi.mocked(checklistRepository);
const PARENT = { type: "event" as const, id: "e1" };

function renderSheet(readOnly = false) {
  return render(<ChecklistSheet parent={PARENT} parentTitle="Vuelo a Madrid" readOnly={readOnly} onClose={() => {}} />);
}

describe("ChecklistSheet", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    repo.listItems.mockResolvedValue([
      { id: "i1", text: "Preparar la valija", done: true },
      { id: "i2", text: "Llevar documentación", done: false },
    ]);
  });

  it("tilda de forma optimista y no muestra contador de progreso", async () => {
    repo.setDone.mockResolvedValue({ id: "i2", text: "Llevar documentación", done: true });
    renderSheet();
    const box = await screen.findByRole("checkbox", { name: /Llevar documentación/ });
    expect(box.getAttribute("aria-checked")).toBe("false");
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.queryByText(/de 2|Falta/)).toBeNull();

    await userEvent.click(box);
    expect(screen.getByRole("checkbox", { name: /Llevar documentación/ }).getAttribute("aria-checked")).toBe("true");
    expect(repo.setDone).toHaveBeenCalledWith("i2", true);
  });

  it("si falla al tildar, vuelve atrás y avisa", async () => {
    repo.setDone.mockRejectedValue(new Error("x"));
    renderSheet();
    await userEvent.click(await screen.findByRole("checkbox", { name: /Llevar documentación/ }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/No se pudo guardar/));
    expect(screen.getByRole("checkbox", { name: /Llevar documentación/ }).getAttribute("aria-checked")).toBe("false");
  });

  it("agrega un ítem con Enter y lo suma al final", async () => {
    repo.addItems.mockResolvedValue([{ id: "i3", text: "Cambiar dinero", done: false }]);
    renderSheet();
    await screen.findByText("Preparar la valija");
    await userEvent.type(screen.getByLabelText("Nuevo ítem de la checklist"), "Cambiar dinero{Enter}");
    expect(repo.addItems).toHaveBeenCalledWith(PARENT, ["Cambiar dinero"]);
    expect(await screen.findByText("Cambiar dinero")).toBeTruthy();
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });

  it("elimina un ítem", async () => {
    repo.deleteItem.mockResolvedValue();
    renderSheet();
    await userEvent.click(await screen.findByRole("button", { name: "Eliminar: Preparar la valija" }));
    expect(repo.deleteItem).toHaveBeenCalledWith("i1");
    expect(screen.queryByText("Preparar la valija")).toBeNull();
  });

  it("en solo lectura no hay casillas, borrar ni agregar", async () => {
    renderSheet(true);
    expect(await screen.findByText("Preparar la valija")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /Eliminar/ })).toBeNull();
    expect(screen.queryByLabelText("Nuevo ítem de la checklist")).toBeNull();
    expect(screen.getByRole("img", { name: "Hecho" })).toBeTruthy();
  });

  it("no tiene violaciones de accesibilidad (editable y solo lectura)", async () => {
    const { unmount } = renderSheet();
    await screen.findByText("Preparar la valija");
    expect(await axe(document.body)).toHaveNoViolations();
    unmount();
    renderSheet(true);
    await screen.findByText("Preparar la valija");
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

function DraftHarness() {
  const [items, setItems] = useState<string[]>([]);
  return (
    <>
      <ChecklistDraftField id="test" items={items} onChange={setItems} />
      <output data-testid="items">{items.join("|")}</output>
    </>
  );
}

describe("ChecklistDraftField", () => {
  it("arranca plegado; se despliega, agrega y quita ítems", async () => {
    render(<DraftHarness />);
    await userEvent.click(screen.getByRole("button", { name: "Agregar checklist" }));
    const input = screen.getByLabelText("Nuevo ítem de la checklist");
    await userEvent.type(input, "Llevar documentación{Enter}");
    await userEvent.type(input, "  {Enter}");
    await userEvent.type(input, "Llevar dinero");
    await userEvent.click(screen.getByRole("button", { name: "Agregar ítem" }));
    expect(screen.getByTestId("items").textContent).toBe("Llevar documentación|Llevar dinero");

    await userEvent.click(screen.getByRole("button", { name: "Quitar: Llevar documentación" }));
    expect(screen.getByTestId("items").textContent).toBe("Llevar dinero");
  });

  it("Enter dentro de un formulario no lo envía", async () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <DraftHarness />
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Agregar checklist" }));
    await userEvent.type(screen.getByLabelText("Nuevo ítem de la checklist"), "Valija{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId("items").textContent).toBe("Valija");
  });
});

describe("integración en formularios, detalles y Calendario", () => {
  it("TaskFormSheet al crear manda los ítems de la checklist; al editar no la muestra", async () => {
    const onSubmit = vi.fn();
    const { unmount } = render(
      <TaskFormSheet categories={[]} onClose={() => {}} onSubmit={onSubmit} onCreateCategory={vi.fn()} />,
    );
    await userEvent.type(screen.getByLabelText("Título"), "Ir al banco");
    await userEvent.click(screen.getByRole("button", { name: "Agregar checklist" }));
    await userEvent.type(screen.getByLabelText("Nuevo ítem de la checklist"), "Llevar documentación{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: "Ir al banco", checklist: ["Llevar documentación"] }));
    unmount();

    render(
      <TaskFormSheet
        categories={[]}
        initial={{ title: "Ir al banco", priority: "medium" }}
        onClose={() => {}}
        onSubmit={vi.fn()}
        onCreateCategory={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: "Agregar checklist" })).toBeNull();
  });

  it("TaskDetailContent en solo lectura muestra solo «Checklist»", async () => {
    const onChecklist = vi.fn();
    render(
      <TaskDetailContent
        task={{ id: "t1", title: "Ir al banco", priority: "medium", done: false }}
        today={new Date(2027, 0, 2)}
        readOnly
        onChecklist={onChecklist}
      />,
    );
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Checklist" }));
    expect(onChecklist).toHaveBeenCalled();
  });

  it("EventDetailContent muestra «Checklist» junto a Editar", () => {
    render(
      <EventDetailContent event={{ id: "e1", title: "Vuelo a Madrid", date: "2027-01-15" }} onEdit={() => {}} onChecklist={() => {}} />,
    );
    expect(screen.getByRole("button", { name: "Editar" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Checklist" })).toBeTruthy();
  });

  it("el menú ⋮ de un evento en Calendario tiene «Checklist»", async () => {
    const onChecklist = vi.fn();
    render(
      <ul>
        <CalendarEventRow title="Vuelo a Madrid" done={false} onEdit={() => {}} onDelete={() => {}} onChecklist={onChecklist} />
      </ul>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Más opciones: Vuelo a Madrid" }));
    await userEvent.click(screen.getByRole("menuitem", { name: /Checklist/ }));
    expect(onChecklist).toHaveBeenCalled();
  });
});
