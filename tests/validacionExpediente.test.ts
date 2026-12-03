import { describe, expect, it } from "vitest";
import {
  validarCamposRegistro,
  type CamposRegistro,
} from "../src/utils/validacionExpediente";

const camposValidos: CamposRegistro = {
  nombre: "Estudiante de Prueba",
  rut: "12.345.678-5",
  anio: "2025",
  semestre: "1",
  fechaExamen: "2025-11-20",
  nota: "6,2",
  guia: "Profesora Guía",
  informante1: "Primer Informante",
  informante2: "Segundo Informante",
  informanteAdicional: "",
};

describe("validarCamposRegistro", () => {
  it("acepta datos completos válidos y notas con coma decimal", () => {
    expect(validarCamposRegistro(camposValidos, 2026)).toEqual({});
  });

  it("acepta los extremos de 2008 a 2100 y rechaza años fuera del rango", () => {
    expect(
      validarCamposRegistro({ ...camposValidos, anio: "2008" }, 2026),
    ).not.toHaveProperty("anio");
    expect(
      validarCamposRegistro({ ...camposValidos, anio: "2100" }, 2026),
    ).not.toHaveProperty("anio");
    expect(
      validarCamposRegistro({ ...camposValidos, anio: "2007" }, 2026),
    ).toHaveProperty("anio");
    expect(
      validarCamposRegistro({ ...camposValidos, anio: "2101" }, 2026),
    ).toHaveProperty("anio");
  });

  it.each(["2008-01-01", "2100-12-31", "2008-02-29"])("acepta fecha de examen %s", (fechaExamen) => {
    expect(validarCamposRegistro({ ...camposValidos, fechaExamen })).not.toHaveProperty("fechaExamen");
  });

  it.each(["2007-12-31", "2101-01-01", "2100-02-29", "2026-02-30", "fecha", "2026-1-1"])("rechaza fecha de examen %s", (fechaExamen) => {
    expect(validarCamposRegistro({ ...camposValidos, fechaExamen })).toHaveProperty("fechaExamen");
  });

  it("rechaza RUT con dígito verificador incorrecto", () => {
    expect(
      validarCamposRegistro({ ...camposValidos, rut: "12.345.678-9" }, 2026),
    ).toHaveProperty("rut");
  });

  it("rechaza RUT sin el formato único con puntos y guion", () => {
    expect(validarCamposRegistro({ ...camposValidos, rut: "12345678-5" })).toHaveProperty("rut");
  });

  it.each(["0,9", "7,1", "6.1", "texto"])("rechaza nota inválida %s", (nota) => {
    expect(
      validarCamposRegistro({ ...camposValidos, nota }, 2026),
    ).toHaveProperty("nota");
  });

  it("detecta docentes repetidos ignorando tildes, mayúsculas y espacios", () => {
    const errores = validarCamposRegistro(
      {
        ...camposValidos,
        guia: "  María   Pérez ",
        informante1: "maria perez",
      },
      2026,
    );
    expect(errores.guia).toBe("Este docente ya figura en la comisión.");
    expect(errores.informante1).toBe(
      "Este docente ya figura en la comisión.",
    );
  });
});
