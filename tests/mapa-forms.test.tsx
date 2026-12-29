import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EventFormSheet } from "@/components/calendario/EventFormSheet";
import { MapPanel } from "@/components/mapa/MapPanel";
import { ColorWheel } from "@/components/ui/ColorWheel";
import { geocodeRepository } from "@/lib/repositories/geocode-repository";

vi.mock("@/lib/repositories/geocode-repository", () => ({ geocodeRepository: { search: vi.fn() } }));
// MapLibre necesita WebGL, que jsdom no tiene.
vi.mock("@/components/mapa/LocationMiniMap", () => ({ default: () => <div data-testid="minimapa" /> }));

function renderEventForm() {
  const onSubmit = vi.fn();
  render(<EventFormSheet categories={[]} onClose={() => {}} onSubmit={onSubmit} onCreateCategory={vi.fn()} />);
  return onSubmit;
}

describe("EventFormSheet — fecha y ubicación", () => {
  beforeEach(() => {
    vi.mocked(geocodeRepository.search).mockResolvedValue([{ label: "Obelisco, Buenos Aires", detail: "Obelisco, …", lat: -34.6, lng: -58.38, approximate: false }]);
  });

  it("sin fecha ni ubicación no guarda y explica por qué", async () => {
    const onSubmit = renderEventForm();
    await userEvent.type(screen.getByLabelText("Título"), "Entrevista");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toMatch(/fecha, una ubicación o ambas/);
  });

  it("Enter en la ubicación busca (no guarda) y se guarda con ambas", async () => {
    const onSubmit = renderEventForm();
    await userEvent.type(screen.getByLabelText("Título"), "Entrevista");
    fireEvent.change(screen.getByLabelText(/^Fecha/), { target: { value: "2026-12-30" } });
    await userEvent.type(screen.getByLabelText("Ubicación (opcional)"), "obelisco{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole("button", { name: /Obelisco/ }));
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ date: "2026-12-30", location: { label: "Obelisco, Buenos Aires", lat: -34.6, lng: -58.38 } }),
    );
  });

  it("con texto sin punto elegido avisa en vez de perderlo", async () => {
    const onSubmit = renderEventForm();
    await userEvent.type(screen.getByLabelText("Título"), "Entrevista");
    fireEvent.change(screen.getByLabelText(/^Fecha/), { target: { value: "2026-12-30" } });
    await userEvent.type(screen.getByLabelText("Ubicación (opcional)"), "obelisco");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toMatch(/Elegí un resultado/);
  });

  it("no tiene violaciones de accesibilidad", async () => {
    renderEventForm();
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("ColorWheel", () => {
  it("se maneja con teclado y con código, y es accesible", async () => {
    const onChange = vi.fn();
    const { container } = render(<ColorWheel value="#ff0000" onChange={onChange} />);
    screen.getByRole("slider", { name: "Tono y saturación" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("#ff1500");

    const code = screen.getByLabelText("Código");
    await userEvent.clear(code);
    await userEvent.type(code, "#4F5F8A");
    expect(onChange).toHaveBeenLastCalledWith("#4f5f8a");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("bajar la claridad a cero no pierde el tono elegido", () => {
    const onChange = vi.fn();
    render(<ColorWheel value="#0000ff" onChange={onChange} />);
    const brightness = screen.getByLabelText("Claridad");
    fireEvent.change(brightness, { target: { value: "0" } });
    expect(onChange).toHaveBeenLastCalledWith("#000000");
    fireEvent.change(brightness, { target: { value: "100" } });
    expect(onChange).toHaveBeenLastCalledWith("#0000ff");
  });
});

describe("MapPanel", () => {
  it("dibuja pocos lugares por categoría, permite ver más y es accesible", async () => {
    const points = Array.from({ length: 30 }, (_, i) => ({ key: `task:${i}`, id: `${i}`, kind: "task" as const, title: `Lugar ${i}`, lat: 0, lng: 0, done: false }));
    const noop = () => {};
    const { container } = render(
      <MapPanel
        groups={[{ key: "c1", name: "Trabajo", color: "#a04a2c", points }]}
        hidden={new Set()}
        onToggleGroup={noop}
        onFocusPoint={noop}
        onOpenPoint={noop}
      />,
    );
    expect(screen.getAllByRole("button", { name: /^Ver detalle/ })).toHaveLength(5);
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.click(screen.getByRole("button", { name: "Ver más (25)" }));
    expect(screen.getAllByRole("button", { name: /^Ver detalle/ })).toHaveLength(30);
  });
});
