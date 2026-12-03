import type { CuentaApp } from "../services/cuentas";
import type { Expediente } from "../types/expediente";
import { ENCABEZADO_CUENTAS, interpretarCuentasCsv, MAX_BYTES_CUENTAS, MAX_FILAS_CUENTAS } from "./importarCuentas";

/** Las columnas reales de XLSX no dependen del separador regional de Excel. */
export async function crearPlantillaCuentas(): Promise<Blob> {
  const { default: escribirExcel } = await import("write-excel-file/universal");
  return escribirExcel([
    ENCABEZADO_CUENTAS.split(",").map((value) => ({ value, type: String, fontWeight: "bold", backgroundColor: "#132F67", textColor: "#FFFFFF" })),
  ], { sheet: "Estudiantes", columns: [{ width: 32 }, { width: 42 }, { width: 20 }], stickyRowsCount: 1 }).toBlob();
}

export async function interpretarArchivoCuentas(archivo: File, cuentas: CuentaApp[], expedientes: Expediente[]) {
  if (!/\.(csv|xlsx)$/i.test(archivo.name)) throw new Error("Seleccione un archivo Excel .xlsx o CSV UTF-8 .csv.");
  if (archivo.size > MAX_BYTES_CUENTAS) throw new Error("El archivo supera 1 MB. Divídalo en lotes de hasta 200 cuentas.");
  if (/\.csv$/i.test(archivo.name)) return interpretarCuentasCsv(await archivo.text(), cuentas, expedientes);

  const { readSheet } = await import("read-excel-file/universal");
  let filas;
  try {
    filas = await readSheet(await archivo.arrayBuffer(), 1);
  } catch {
    throw new Error("No se pudo leer el Excel. Use la plantilla .xlsx y guarde el archivo antes de importarlo.");
  }
  if (filas.length > MAX_FILAS_CUENTAS + 1) throw new Error(`Se permiten hasta ${MAX_FILAS_CUENTAS} cuentas por archivo.`);
  const contenido = filas.map((fila, indice) => {
    if (fila.slice(3).some((valor) => valor !== null && valor !== "")) throw new Error(`Use exactamente tres columnas en la fila ${indice + 1}: nombre, email y rut.`);
    return [0, 1, 2].map((columna) => {
      const valor = fila[columna];
      if (valor instanceof Date || typeof valor === "boolean") throw new Error(`Use texto en las celdas de la fila ${indice + 1}.`);
      return `"${String(valor ?? "").replace(/"/g, '""')}"`;
    }).join(",");
  }).join("\r\n");
  // Excel y CSV comparten la validación de correos, RUT, duplicados y vínculos.
  return interpretarCuentasCsv(contenido, cuentas, expedientes);
}
