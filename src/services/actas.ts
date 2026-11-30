import type { Acta } from "../types/expediente";
import { solicitarApi } from "./api";
import { adaptarActa, obtenerExpediente } from "./expedientes";
import type { ActaApi } from "./expedientes";

export async function validarActa(archivo: File): Promise<string | null> {
  if (!archivo.name.trim() || [".", ".."].includes(archivo.name) || archivo.name.length > 200 || /[\/\\\x00-\x1f\x7f]/.test(archivo.name))
    return "El nombre debe tener entre 1 y 200 caracteres y no incluir carpetas ni caracteres de control.";
  if (archivo.size === 0) return "El archivo está vacío.";
  if (archivo.size >= 10 * 1024 * 1024) return "El archivo debe pesar menos de 10 MB.";
  return null;
}
function idActa(acta: Acta): string {
  if (!/^django\/\d+$/.test(acta.ruta)) throw new Error("El archivo no pertenece al backend Django.");
  return acta.ruta.split("/")[1];
}
/** Django guarda archivo y relación juntos; reemplazar usa PATCH sobre la misma acta. */
export async function subirActa(expedienteId: string, archivo: File, alProgresar: (porcentaje: number) => void): Promise<Acta> {
  const error = await validarActa(archivo);
  if (error) throw new Error(error);
  const expediente = await obtenerExpediente(expedienteId);
  if (!expediente) throw new Error("No existe el expediente.");
  const cuerpo = new FormData(); cuerpo.append("expediente", expedienteId); cuerpo.append("archivo", archivo);
  alProgresar(0);
  const actual = expediente.acta;
  const datos = await solicitarApi<ActaApi>(actual ? `actas/${idActa(actual)}/` : "actas/", {
    method: actual ? "PATCH" : "POST", body: cuerpo,
  });
  alProgresar(100);
  return adaptarActa(datos);
}
/** La descarga mantiene autorización y el servidor devuelve el archivo como adjunto. */
export async function blobActa(acta: Acta): Promise<Blob> {
  return solicitarApi<Blob>(`actas/${idActa(acta)}/descargar/`, {}, "blob");
}
export async function borrarActa(acta: Acta): Promise<void> {
  await solicitarApi<void>(`actas/${idActa(acta)}/`, { method: "DELETE" });
}
