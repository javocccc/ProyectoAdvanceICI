import { describe, expect, it } from "vitest";
import escribirExcel from "write-excel-file/universal";
import { readSheet } from "read-excel-file/universal";
import { crearPlantillaCuentas, interpretarArchivoCuentas } from "../src/utils/cuentasExcel";

describe("plantilla e importación Excel", () => {
  it("descarga un XLSX real con nombre, email y rut en tres celdas", async () => {
    const plantilla = await crearPlantillaCuentas();
    expect(plantilla.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    expect(await readSheet(await plantilla.arrayBuffer(), 1)).toEqual([["nombre", "email", "rut"]]);
  });

  it("lee el Excel completado y conserva nombres con comas y tildes", async () => {
    const blob = await escribirExcel([
      ["nombre", "email", "rut"],
      ["María Pérez, Soto", "MARIA@example.test", null],
    ]).toBlob();
    const filas = await interpretarArchivoCuentas(new File([blob], "estudiantes.xlsx"), [], []);
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ nombre: "María Pérez, Soto", email: "maria@example.test", expedienteId: "", errores: [] });
  });

  it.each([",", ";"])("conserva la lectura del CSV con separador %s", async (separador) => {
    const texto = `\uFEFFnombre${separador}email${separador}rut\r\nAna Soto${separador}ana@example.test${separador}\r\n`;
    const filas = await interpretarArchivoCuentas(new File([texto], "estudiantes.csv"), [], []);
    expect(filas[0]).toMatchObject({ nombre: "Ana Soto", email: "ana@example.test", errores: [] });
  });

  it("rechaza encabezados incorrectos y archivos que no son XLSX válidos", async () => {
    const blob = await escribirExcel([["nombre,email,rut"]]).toBlob();
    await expect(interpretarArchivoCuentas(new File([blob], "mal.xlsx"), [], [])).rejects.toThrow("primera fila");
    await expect(interpretarArchivoCuentas(new File(["no es Excel"], "mal.xlsx"), [], [])).rejects.toThrow("No se pudo leer el Excel");
  });

  it("rechaza datos en columnas adicionales y lotes sobre el límite", async () => {
    const extra = await escribirExcel([["nombre", "email", "rut", "otra"]]).toBlob();
    await expect(interpretarArchivoCuentas(new File([extra], "extra.xlsx"), [], [])).rejects.toThrow("tres columnas");
    const muchas = await escribirExcel([["nombre", "email", "rut"], ...Array.from({ length: 201 }, () => ["Ana Soto", "ana@example.test", null])]).toBlob();
    await expect(interpretarArchivoCuentas(new File([muchas], "muchas.xlsx"), [], [])).rejects.toThrow("200 cuentas");
  });
});
