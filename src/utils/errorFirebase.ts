/** Presenta el error de Django sin ocultar validaciones del servidor. */
export function mensajeErrorFirebase(error: unknown, _accion: "guardar" | "auditoria" | "acta" | "abrirActa" | "descargarActa" | "listado"): string {
  return error instanceof Error ? error.message : "No se pudo completar la operación. Intente nuevamente.";
}
