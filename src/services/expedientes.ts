import type { Acta, Expediente, NuevoExpediente, RegistroAuditoria } from "../types/expediente";
import { ErrorApi, solicitarApi } from "./api";
import type { PaginaApi } from "./api";

export const TAMANO_PAGINA = 20;
export type FiltroExpedientes = "todos" | Expediente["colegiatura"];
export type CursorExpedientes = number | null;
export interface PaginaExpedientes { expedientes: Expediente[]; total: number; siguienteCursor: CursorExpedientes }
export interface ResumenExpedientes { total: number; pendientesColegiatura: number; pendientesActa: number; recientes: Expediente[] }
export interface ActaApi { id: number; nombre_original: string; fecha_carga: string }
export interface ExpedienteApi {
  id: number; nombre: string; rut: string; anio_egreso: number; semestre_egreso: number;
  fecha_examen: string; nota_examen: string | null; profesor_guia: string; informante_1: string;
  informante_2: string; informante_adicional: string; colegiatura: Expediente["colegiatura"];
  fecha_colegiatura: string | null; creado_por: string; fecha_creacion: string; estudiante: { id: number } | null;
  acta: ActaApi | null;
  historial_colegiatura: { estado_anterior: Expediente["colegiatura"]; estado_nuevo: Expediente["colegiatura"]; fecha: string; usuario: string; observacion: string }[];
}
export function adaptarActa(acta: ActaApi): Acta {
  return { nombre: acta.nombre_original, ruta: `django/${acta.id}`, fechaCarga: acta.fecha_carga };
}
/** El adaptador traduce snake_case de Django sin cambiar los formularios de EVA1. */
export function adaptarExpediente(datos: ExpedienteApi): Expediente {
  return {
    id: String(datos.id), nombre: datos.nombre, rut: datos.rut, anioEgreso: datos.anio_egreso,
    semestreEgreso: datos.semestre_egreso, fechaExamen: datos.fecha_examen,
    notaExamen: datos.nota_examen == null ? undefined : Number(datos.nota_examen),
    comision: { guia: datos.profesor_guia, informante1: datos.informante_1,
      informante2: datos.informante_2, informanteAdicional: datos.informante_adicional },
    colegiatura: datos.colegiatura, fechaColegiatura: datos.fecha_colegiatura ?? undefined,
    fechaCreacion: datos.fecha_creacion, creadoPor: datos.creado_por,
    estudianteUid: datos.estudiante == null ? undefined : String(datos.estudiante.id),
    acta: datos.acta ? adaptarActa(datos.acta) : null,
    historialColegiatura: (datos.historial_colegiatura ?? []).map((cambio) => ({
      estadoAnterior: cambio.estado_anterior, estadoNuevo: cambio.estado_nuevo,
      fecha: cambio.fecha, usuario: cambio.usuario, observacion: cambio.observacion,
    })),
  };
}
function datosEscritura(datos: Partial<NuevoExpediente>): Record<string, unknown> {
  const campos: Record<string, unknown> = {};
  if (datos.nombre !== undefined) campos.nombre = datos.nombre;
  if (datos.rut !== undefined) campos.rut = datos.rut;
  if (datos.anioEgreso !== undefined) campos.anio_egreso = datos.anioEgreso;
  if (datos.semestreEgreso !== undefined) campos.semestre_egreso = datos.semestreEgreso;
  if (datos.fechaExamen !== undefined) campos.fecha_examen = datos.fechaExamen;
  if (datos.notaExamen !== undefined) campos.nota_examen = datos.notaExamen;
  if (datos.comision) Object.assign(campos, {
    profesor_guia: datos.comision.guia, informante_1: datos.comision.informante1,
    informante_2: datos.comision.informante2, informante_adicional: datos.comision.informanteAdicional ?? "",
  });
  return campos;
}
export async function obtenerPaginaExpedientes(busqueda: string, filtro: FiltroExpedientes, cursor: CursorExpedientes = null): Promise<PaginaExpedientes> {
  const pagina = cursor ?? 1;
  const parametros = new URLSearchParams({ page: String(pagina), ordering: "-fecha_creacion" });
  if (busqueda.trim()) parametros.set("search", busqueda.trim());
  if (filtro !== "todos") parametros.set("colegiatura", filtro);
  const datos = await solicitarApi<PaginaApi<ExpedienteApi>>(`expedientes/?${parametros}`);
  return { expedientes: datos.results.map(adaptarExpediente), total: datos.count, siguienteCursor: datos.next ? pagina + 1 : null };
}
export async function obtenerExpediente(id: string): Promise<Expediente | null> {
  try { return adaptarExpediente(await solicitarApi<ExpedienteApi>(`expedientes/${encodeURIComponent(id)}/`)); }
  catch (error) { if (error instanceof ErrorApi && error.status === 404) return null; throw error; }
}
export async function buscarExpedientePorRut(rut: string): Promise<Expediente | null> {
  const pagina = await obtenerPaginaExpedientes(rut, "todos");
  const normalizar = (valor: string) => valor.replace(/[.\-\s]/g, "").toUpperCase();
  return pagina.expedientes.find((item) => normalizar(item.rut) === normalizar(rut)) ?? null;
}
export async function obtenerResumenExpedientes(): Promise<ResumenExpedientes> {
  const [datos, pagina] = await Promise.all([
    solicitarApi<{ total: number; pendientes_colegiatura: number; pendientes_acta: number }>("resumen/"),
    obtenerPaginaExpedientes("", "todos"),
  ]);
  return { total: datos.total, pendientesColegiatura: datos.pendientes_colegiatura,
    pendientesActa: datos.pendientes_acta, recientes: pagina.expedientes.slice(0, 5) };
}
export async function listarAuditoriaExpediente(id: string): Promise<RegistroAuditoria[]> {
  const datos = await solicitarApi<(Omit<RegistroAuditoria, "id"> & { id: number })[]>(`expedientes/${id}/auditoria/`);
  return datos.map((registro) => ({ ...registro, id: String(registro.id) }));
}
export async function crearExpediente(nuevo: NuevoExpediente, _usuario: string): Promise<Expediente> {
  // creado_por lo decide Django usando el token, nunca el correo enviado por React.
  return adaptarExpediente(await solicitarApi<ExpedienteApi>("expedientes/", { method: "POST", body: JSON.stringify(datosEscritura(nuevo)) }));
}
export async function actualizarExpediente(id: string, cambios: Partial<Expediente>, _usuario: string, observacionColegiatura?: string): Promise<Partial<Expediente>> {
  const campos = datosEscritura(cambios);
  if (Object.keys(campos).length && cambios.colegiatura !== undefined)
    throw new Error("Guarde los datos académicos y la colegiatura por separado.");
  if (Object.keys(campos).length) await solicitarApi(`expedientes/${id}/`, { method: "PATCH", body: JSON.stringify(campos) });
  if (cambios.colegiatura !== undefined) await solicitarApi(`expedientes/${id}/colegiatura/`, {
    method: "POST", body: JSON.stringify({ estado_nuevo: cambios.colegiatura, observacion: observacionColegiatura ?? "" }),
  });
  const actualizado = await obtenerExpediente(id);
  if (!actualizado) throw new Error("No se encontró el expediente actualizado.");
  return actualizado;
}
