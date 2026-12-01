import { File } from "node:buffer";
import { beforeEach, describe, expect, it, vi } from "vitest";

const simulacion = vi.hoisted(() => ({
  obtenerExpediente: vi.fn(),
  solicitarApi: vi.fn(),
}));
vi.mock("../src/services/api", () => ({ solicitarApi: simulacion.solicitarApi }));
vi.mock("../src/services/expedientes", async importOriginal => ({
  ...await importOriginal<typeof import("../src/services/expedientes")>(),
  obtenerExpediente: simulacion.obtenerExpediente,
}));
import { subirActa, validarActa } from "../src/services/actas";

const archivo = (nombre: string, tipo = "") => new File(["contenido de prueba"], nombre, { type: tipo }) as unknown as globalThis.File;

beforeEach(() => {
  simulacion.obtenerExpediente.mockReset().mockResolvedValue({ acta: null });
  simulacion.solicitarApi.mockReset().mockImplementation((_ruta, opciones) => {
    const archivo = (opciones.body as FormData).get("archivo") as File;
    return Promise.resolve({
      id: 42,
      nombre_original: archivo.name,
      fecha_carga: "2026-01-01T00:00:00Z",
    });
  });
});

describe("actas de cualquier formato", () => {
  it.each(["acta.pdf", "acta.docx", "acta.xlsx", "foto.png", "datos.zip", "archivo.xyz", "sin-extension"])("acepta %s sin exigir MIME ni cabecera PDF", async nombre => {
    expect(await validarActa(archivo(nombre))).toBeNull();
  });
  it("rechaza archivos vacíos y exactamente 10 MB", async () => {
    expect(await validarActa(new File([], "vacio.txt") as unknown as globalThis.File)).toContain("vacío");
    expect(await validarActa({ name: "grande.zip", size: 10 * 1024 * 1024 } as globalThis.File)).toContain("menos de 10 MB");
    expect(await validarActa({ name: "limite.zip", size: 10 * 1024 * 1024 - 1 } as globalThis.File)).toBeNull();
  });
  it.each(["", "   ", "../acta.docx", "carpeta\\acta.txt", "acta\u0000.txt", "a".repeat(201)])("rechaza nombre inválido %s", async nombre => {
    expect(await validarActa({ name: nombre, size: 1 } as globalThis.File)).not.toBeNull();
  });
  it("valida nuevamente al subir y envía el archivo a la API", async () => {
    await expect(subirActa("ficha", new File([], "vacio.txt") as unknown as globalThis.File, vi.fn())).rejects.toThrow("vacío");
    const acta = await subirActa("ficha", archivo("acta.docx"), vi.fn());
    expect(acta).toMatchObject({ nombre: "acta.docx", ruta: "django/42" });
    expect(simulacion.solicitarApi).toHaveBeenCalledExactlyOnceWith("actas/", {
      method: "POST",
      body: expect.any(FormData),
    });
    const formulario = simulacion.solicitarApi.mock.calls[0][1].body as FormData;
    expect(formulario.get("expediente")).toBe("ficha");
    expect((formulario.get("archivo") as File).name).toBe("acta.docx");
  });
  it.each([["Acta.DOCX", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"], ["sin-extension", ""]])("conserva el nombre y el MIME al subir %s", async (nombre, tipo) => {
    const progreso = vi.fn();
    const acta = await subirActa("ficha", archivo(nombre, tipo), progreso);
    expect(acta.nombre).toBe(nombre);
    expect(acta.ruta).toBe("django/42");
    expect((simulacion.solicitarApi.mock.calls[0][1].body as FormData).get("archivo")).toMatchObject({
      name: nombre,
      type: tipo,
    });
    expect(progreso).toHaveBeenCalledWith(100);
  });
});
