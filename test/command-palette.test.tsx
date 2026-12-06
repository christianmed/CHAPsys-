import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { CommandPalette } from "@/components/shell/command-palette";

// Mock de useRouter
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe("CommandPalette (Horizonte 1 - TB-H1-04)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("no debe estar visible por defecto", () => {
    render(<CommandPalette usuarioRol="gerencial" />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("debe abrirse al presionar Ctrl + K o Cmd + K", () => {
    render(<CommandPalette usuarioRol="gerencial" />);

    // Disparar atajo de teclado Ctrl+K
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });

    expect(screen.getByRole("dialog")).toBeDefined();
    expect(screen.getByPlaceholderText(/escribe un comando o busca/i)).toBeDefined();
  });

  it("debe abrirse al recibir el evento personalizado 'open-command-palette'", () => {
    render(<CommandPalette usuarioRol="gerencial" />);

    fireEvent(window, new CustomEvent("open-command-palette"));

    expect(screen.getByRole("dialog")).toBeDefined();
  });

  it("debe cerrarse al presionar Escape", () => {
    render(<CommandPalette usuarioRol="gerencial" />);

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.getByRole("dialog")).toBeDefined();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("debe filtrar opciones según la búsqueda ingresada", () => {
    render(<CommandPalette usuarioRol="gerencial" />);

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });

    const input = screen.getByPlaceholderText(/escribe un comando o busca/i);
    fireEvent.change(input, { target: { value: "Taller" } });

    // Debe mostrar Tablero de Taller
    expect(screen.getByText("Tablero de Taller")).toBeDefined();
    // No debe mostrar Directorio de Clientes
    expect(screen.queryByText("Directorio de Clientes")).toBeNull();
  });

  it("debe ejecutar navegación al hacer click en un elemento", () => {
    render(<CommandPalette usuarioRol="gerencial" />);

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });

    const itemTaller = screen.getByText("Tablero de Taller");
    fireEvent.click(itemTaller);

    expect(mockPush).toHaveBeenCalledWith("/taller");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
