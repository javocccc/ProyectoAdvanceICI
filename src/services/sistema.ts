import { solicitarApi } from "./api";
export interface EstadoSistema { mantenimiento: boolean; mensaje: string; actualizadoEn?: string; actualizadoPor?: string }
export interface AccesoExpediente { id: string; fecha: string; usuario: string; usuarioId: string; expedienteId: string; accion: "Consulta de expediente" }
interface EstadoApi { mantenimiento: boolean; mensaje: string; actualizado: string }
export async function obtenerEstadoSistema(): Promise<EstadoSistema> {
  const estado = await solicitarApi<EstadoApi>("estado/");
  return { mantenimiento: estado.mantenimiento, mensaje: estado.mensaje, actualizadoEn: estado.actualizado };
}
export async function actualizarMantenimiento(mantenimiento: boolean, mensaje: string, _usuario: string): Promise<EstadoSistema> {
  const estado = await solicitarApi<EstadoApi>("estado/", { method: "PUT", body: JSON.stringify({ mantenimiento, mensaje: mensaje.trim() }) });
  return { mantenimiento: estado.mantenimiento, mensaje: estado.mensaje, actualizadoEn: estado.actualizado };
}
export async function registrarConsultaExpediente(expedienteId: string, _usuarioId: string, _usuarioEmail: string): Promise<void> {
  await solicitarApi(`expedientes/${expedienteId}/consulta/`, { method: "POST" });
}
export async function listarAccesosExpedientes(): Promise<AccesoExpediente[]> {
  const datos = await solicitarApi<{ id: number; fecha: string; usuario: string; usuario_id: number; expediente: number }[]>("consultas/");
  return datos.map((item) => ({ id: String(item.id), fecha: item.fecha, usuario: item.usuario,
    usuarioId: String(item.usuario_id), expedienteId: String(item.expediente), accion: "Consulta de expediente" }));
}
