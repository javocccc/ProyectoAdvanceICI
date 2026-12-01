import { beforeEach, describe, expect, it, vi } from "vitest";

const simulacion = vi.hoisted(() => ({ solicitarApi: vi.fn() }));
vi.mock("../src/services/api", () => ({ solicitarApi: simulacion.solicitarApi }));
import { recuperarClave } from "../src/services/recuperacionClave";

beforeEach(() => { simulacion.solicitarApi.mockReset(); });

describe("recuperación de contraseña", () => {
  it("solicita la recuperación a la API sin espacios exteriores", async () => {
    await recuperarClave("  persona@example.com  ");
    expect(simulacion.solicitarApi).toHaveBeenCalledExactlyOnceWith("auth/recuperar/", {
      method: "POST",
      body: JSON.stringify({ email: "persona@example.com" }),
    });
  });
  it.each(["", "persona", "sin@dominio", "a b@example.com", "a@b@c.cl", "a".repeat(250) + "@example.com"])("rechaza correo inválido %s antes de llamar a la API", async correo => {
    await expect(recuperarClave(correo)).rejects.toThrow("Ingrese un correo electrónico válido.");
    expect(simulacion.solicitarApi).not.toHaveBeenCalled();
  });
  it("propaga los errores de la API para informar el fallo", async () => {
    simulacion.solicitarApi.mockRejectedValue(new Error("No se pudo conectar con la API."));
    await expect(recuperarClave("persona@example.com")).rejects.toThrow("No se pudo conectar con la API.");
  });
});
